

const router = require('express').Router();
const { z } = require('zod');
const db = require('../db');
const { auth, allow } = require('../middleware/auth');

router.post('/', auth, allow('customer'), (req, res) => {
  const p = z.object({
    orderId: z.number().int().positive(),
    message: z.string().min(10).max(3000)
  }).safeParse(req.body);

  if (!p.success) {
    return res.status(400).json({ error: 'Dados inválidos.' });
  }

  const order = db.prepare(
    'SELECT id FROM orders WHERE id = ? AND customer_id = ?'
  ).get(p.data.orderId, req.user.id);

  if (!order) {
    return res.status(404).json({ error: 'Pedido não encontrado.' });
  }

  const result = db.prepare(
    'INSERT INTO complaints(order_id, customer_id, message) VALUES(?, ?, ?)'
  ).run(order.id, req.user.id, p.data.message);

  res.status(201).json({
    id: result.lastInsertRowid,
    status: 'open'
  });
});

router.get('/', auth, (req, res) => {
  const rows = req.user.role === 'admin'
    ? db.prepare('SELECT * FROM complaints ORDER BY created_at DESC').all()
    : db.prepare('SELECT * FROM complaints WHERE customer_id = ? ORDER BY created_at DESC').all(req.user.id);

  res.json({ complaints: rows });
});

router.patch('/:id', auth, allow('admin'), (req, res) => {
  const status = req.body.status;

  if (!['in_review', 'resolved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Status inválido.' });
  }

  const result = db.prepare(
    'UPDATE complaints SET status = ? WHERE id = ?'
  ).run(status, Number(req.params.id));

  if (!result.changes) {
    return res.status(404).json({ error: 'Reclamação não encontrada.' });
  }

  res.json({ message: 'Reclamação atualizada.' });
});

module.exports = router;
