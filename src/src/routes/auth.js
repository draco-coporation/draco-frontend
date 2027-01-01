
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const db = require('../db');
const { auth } = require('../middleware/auth');
const rateLimit = require('express-rate-limit');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas tentativas. Aguarde 15 minutos e tente novamente.' }
});

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().max(180),
  password: z.string().min(10).max(100),
  role: z.enum(['customer', 'seller']).default('customer'),
  phone: z.string().max(30).optional(),
  storeName: z.string().min(2).max(100).optional()
});

router.post('/register', authLimiter, (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Dados inválidos.',
      details: parsed.error.flatten()
    });
  }

  const d = parsed.data;

  if (d.role === 'seller' && !d.storeName) {
    return res.status(400).json({ error: 'Informe o nome da loja.' });
  }

  try {
    const hash = bcrypt.hashSync(d.password, 12);
    const info = db.prepare(
      'INSERT INTO users(name,email,password_hash,role,phone) VALUES(?,?,?,?,?)'
    ).run(d.name, d.email.toLowerCase(), hash, d.role, d.phone || null);

    if (d.role === 'seller') {
      db.prepare(
        'INSERT INTO seller_profiles(user_id,store_name) VALUES(?,?)'
      ).run(info.lastInsertRowid, d.storeName);
    }

    return res.status(201).json({
      id: info.lastInsertRowid,
      name: d.name,
      email: d.email,
      role: d.role,
      message: d.role === 'seller'
        ? 'Cadastro recebido; loja aguardando aprovação.'
        : 'Cadastro realizado.'
    });
  } catch (e) {
    if (String(e.code).includes('SQLITE_CONSTRAINT')) {
      return res.status(409).json({ error: 'Este e-mail já está cadastrado.' });
    }
    throw e;
  }
});

router.post('/login', authLimiter, (req, res) => {
  const schema = z.object({
    email: z.string().email(),
    password: z.string().min(1)
  });

  const p = schema.safeParse(req.body);

  if (!p.success) {
    return res.status(400).json({ error: 'Informe e-mail e senha.' });
  }

  const user = db.prepare(
    'SELECT * FROM users WHERE email=?'
  ).get(p.data.email.toLowerCase());

  if (!user || !bcrypt.compareSync(p.data.password, user.password_hash)) {
    return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
  }

  const token = jwt.sign(
    {},
    process.env.JWT_SECRET,
    {
      subject: String(user.id),
      expiresIn: process.env.JWT_EXPIRES_IN || '12h'
    }
  );

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  });
});

router.get('/me', auth, (req, res) => res.json({ user: req.user }));

module.exports = router;
