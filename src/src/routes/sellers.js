

const router = require('express').Router();
const db = require('../db');
const { auth, allow } = require('../middleware/auth');

router.get('/me', auth, allow('seller'), (req, res) => {
  const profile = db.prepare(
    'SELECT * FROM seller_profiles WHERE user_id = ?'
  ).get(req.user.id);

  res.json({ profile });
});

router.get('/', auth, allow('admin'), (req, res) => {
  const sellers = db.prepare(`
    SELECT s.*, u.name, u.email
    FROM seller_profiles s
    JOIN users u ON u.id = s.user_id
    ORDER BY s.created_at DESC
  `).all();

  res.json({ sellers });
});

router.patch('/:userId/status', auth, allow('admin'), (req, res) => {
  const status = req.body.status;

  if (!['approved', 'suspended', 'pending'].includes(status)) {
    return res.status(400).json({ error: 'Status inválido.' });
  }

  const result = db.prepare(
    'UPDATE seller_profiles SET status = ? WHERE user_id = ?'
  ).run(status, Number(req.params.userId));

  if (!result.changes) {
    return res.status(404).json({ error: 'Vendedor não encontrado.' });
  }

  res.json({ message: 'Situação da loja atualizada.' });
});

module.exports = router;
