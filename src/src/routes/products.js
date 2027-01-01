

const router = require('express').Router();
const { z } = require('zod');
const db = require('../db');
const { auth, allow } = require('../middleware/auth');

const schema = z.object({
  title: z.string().min(2).max(160),
  description: z.string().max(5000).optional(),
  category: z.string().max(80).optional(),
  imageUrl: z.string().url().max(1000)
    .refine(v => /^https?:\/\//i.test(v), 'A imagem deve usar HTTPS ou HTTP.')
    .optional(),
  priceCents: z.number().int().min(1).max(100000000),
  stock: z.number().int().nonnegative()
});

router.get('/', (req, res) => {
  const q = String(req.query.q || '').slice(0, 100);
  const category = String(req.query.category || '').slice(0, 80);

  const rows = db.prepare(`
    SELECT p.id, p.title, p.description, p.category,
    p.image_url AS imageUrl, p.price_cents AS priceCents,
    p.stock, s.store_name AS sellerName
    FROM products p
    JOIN seller_profiles s ON s.user_id = p.seller_id
    WHERE p.status = 'active' AND s.status = 'approved'
    AND (? = '' OR p.title LIKE '%' || ? || '%' OR p.description LIKE '%' || ? || '%')
    AND (? = '' OR p.category = ?)
    ORDER BY p.created_at DESC LIMIT 100
  `).all(q, q, q, category, category);

  res.json({ products: rows });
});

router.post('/', auth, allow('seller'), (req, res) => {
  const p = schema.safeParse(req.body);

  if (!p.success) {
    return res.status(400).json({
      error: 'Dados inválidos.',
      details: p.error.flatten()
    });
  }

  const profile = db.prepare(
    'SELECT status FROM seller_profiles WHERE user_id = ?'
  ).get(req.user.id);

  if (!profile || profile.status !== 'approved') {
    return res.status(403).json({
      error: 'A loja precisa ser aprovada antes de anunciar.'
    });
  }

  const d = p.data;

  const r = db.prepare(`
    INSERT INTO products
    (seller_id, title, description, category, image_url, price_cents, stock, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    req.user.id,
    d.title,
    d.description || '',
    d.category || '',
    d.imageUrl || null,
    d.priceCents,
    d.stock,
    'active'
  );

  res.status(201).json({
    id: r.lastInsertRowid,
    message: 'Produto cadastrado.'
  });
});

router.patch('/:id', auth, allow('seller', 'admin'), (req, res) => {
  const id = Number(req.params.id);
  const product = db.prepare(
    'SELECT * FROM products WHERE id = ?'
  ).get(id);

  if (!product) {
    return res.status(404).json({ error: 'Produto não encontrado.' });
  }

  if (req.user.role !== 'admin' && product.seller_id !== req.user.id) {
    return res.status(403).json({
      error: 'Você não é dono deste produto.'
    });
  }

  const p = schema.partial().safeParse(req.body);

  if (!p.success || !Object.keys(p.data || {}).length) {
    return res.status(400).json({
      error: 'Nenhuma alteração válida.'
    });
  }

  const map = {
    title: 'title',
    description: 'description',
    category: 'category',
    imageUrl: 'image_url',
    priceCents: 'price_cents',
    stock: 'stock'
  };

  const sets = [];
  const vals = [];

  for (const [k, v] of Object.entries(p.data)) {
    sets.push(`${map[k]} = ?`);
    vals.push(v);
  }

  sets.push('updated_at = CURRENT_TIMESTAMP');
  vals.push(id);

  db.prepare(
    `UPDATE products SET ${sets.join(', ')} WHERE id = ?`
  ).run(...vals);

  res.json({ message: 'Produto atualizado.' });
});

module.exports = router;
