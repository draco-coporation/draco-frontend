

const router = require('express').Router();
const { z } = require('zod');
const db = require('../db');
const { auth, allow } = require('../middleware/auth');

const { createPaymentIntent } = require('../services/paymentProvider');
const { getCommissionRate, normalizeItems, calculateLine } = require('../services/orderPricing');
const { canTransitionOrderStatus } = require('../services/orderStatus');

const commission = getCommissionRate();

router.post('/', auth, allow('customer'), (req, res) => {
  const p = z.object({
    items: z.array(z.object({
      productId: z.number().int().positive().safe(),
      quantity: z.number().int().min(1).max(50).safe()
    })).min(1).max(30),
    shippingName: z.string().min(2).max(120),
    shippingPostcode: z.string().min(5).max(12),
    shippingAddress: z.string().min(5).max(300)
  }).safeParse(req.body);

  if (!p.success) {
    return res.status(400).json({
      error: 'Dados do pedido inválidos.',
      details: p.error.flatten()
    });
  }

  try {
    const normalizedItems = normalizeItems(p.data.items);

    const result = db.transaction(() => {
      let subtotal = 0;
      const lines = [];

      for (const item of normalizedItems) {
        const product = db.prepare(`
          SELECT p.*, s.status AS seller_status
          FROM products p
          JOIN seller_profiles s ON s.user_id = p.seller_id
          WHERE p.id = ? AND p.status = 'active'
        `).get(item.productId);

        if (!product || product.seller_status !== 'approved') {
          throw new Error(`Produto ${item.productId} indisponível.`);
        }

        if (product.stock < item.quantity) {
          throw new Error(`Estoque insuficiente para ${product.title}.`);
        }

        const pricing = calculateLine(
          product.price_cents,
          item.quantity,
          commission
        );

        subtotal += pricing.amountCents;

        if (!Number.isSafeInteger(subtotal)) {
          throw new Error('Valor total do pedido excede o limite permitido.');
        }

        lines.push({ product, item, ...pricing });
      }

      const commissionCents = lines.reduce(
        (sum, line) => sum + line.platformFeeCents, 0
      );

      const order = db.prepare(`
        INSERT INTO orders
        (customer_id, subtotal_cents, commission_cents, total_cents,
         shipping_name, shipping_postcode, shipping_address)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        req.user.id,
        subtotal,
        commissionCents,
        subtotal,
        p.data.shippingName,
        p.data.shippingPostcode,
        p.data.shippingAddress
      );

      const insert = db.prepare(`
        INSERT INTO order_items
        (order_id, product_id, seller_id, title_snapshot, unit_price_cents,
         quantity, seller_amount_cents, platform_fee_cents)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const l of lines) {
        insert.run(
          order.lastInsertRowid,
          l.product.id,
          l.product.seller_id,
          l.product.title,
          l.product.price_cents,
          l.item.quantity,
          l.sellerAmountCents,
          l.platformFeeCents
        );
      }

      db.prepare(`
        INSERT INTO payments(order_id, status, amount_cents)
        VALUES (?, 'not_configured', ?)
      `).run(order.lastInsertRowid, subtotal);

      return {
        id: order.lastInsertRowid,
        subtotalCents: subtotal,
        commissionCents,
        totalCents: subtotal,
        status: 'pending_payment'
      };
    })();

    res.status(201).json({
      ...result,
      payment: 'Não configurado: pedido de teste registrado sem cobrança e sem reserva de estoque.'
    });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.get('/mine', auth, (req, res) => {
  const orders = req.user.role === 'admin'
    ? db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 100').all()
    : db.prepare('SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC').all(req.user.id);

  res.json({ orders });
});

router.post('/:id/payment-intent', auth, async (req, res) => {
  const order = db.prepare(
    'SELECT * FROM orders WHERE id = ?'
  ).get(Number(req.params.id));

  if (!order) {
    return res.status(404).json({ error: 'Pedido não encontrado.' });
  }

  if (order.customer_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Acesso negado.' });
  }

  try {
    const intent = await createPaymentIntent(order);
    res.json(intent);
  } catch (e) {
    res.status(503).json({
      error: 'Pagamento ainda não configurado.',
      detail: e.message
    });
  }
});

router.patch('/:id/status', auth, allow('admin'), (req, res) => {
  const p = z.object({
    status: z.enum(['processing', 'shipped', 'delivered', 'cancelled'])
  }).safeParse(req.body);

  if (!p.success) {
    return res.status(400).json({
      error: 'Status inválido. Pagamento e estorno só podem ser confirmados pelo provedor de pagamento.'
    });
  }

  const id = Number(req.params.id);
  const order = db.prepare(
    'SELECT id, status FROM orders WHERE id = ?'
  ).get(id);

  if (!order) {
    return res.status(404).json({ error: 'Pedido não encontrado.' });
  }

  if (!canTransitionOrderStatus(order.status, p.data.status)) {
    return res.status(409).json({
      error: `Transição não permitida: ${order.status} → ${p.data.status}.`
    });
  }

  db.prepare('UPDATE orders SET status = ? WHERE id = ?')
    .run(p.data.status, id);

  res.json({
    message: 'Status atualizado.',
    status: p.data.status
  });
});

module.exports = router;
