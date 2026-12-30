const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required for legacy authentication.');
const { body, validationResult } = require('express-validator');
const { db, nextId } = require('../db/database');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

function generateToken(userId) {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function safeUser(user) {
  const { password_hash, jira_token, ...safe } = user;
  return safe;
}

// POST /api/auth/register
router.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('name').trim().notEmpty().withMessage('Name is required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0].msg });
      }

      const { email, password, name } = req.body;

      const existing = db.get('users').find({ email: email.toLowerCase() }).value();
      if (existing) {
        return res.status(409).json({ error: 'Email already registered' });
      }

      const password_hash = await bcrypt.hash(password, 10);
      const now = new Date().toISOString();
      const id = nextId('users');

      const user = {
        id,
        email: email.toLowerCase(),
        name: name.trim(),
        password_hash,
        jira_domain: null,
        jira_email: null,
        jira_token: null,
        created_at: now,
      };

      db.get('users').push(user).write();

      const token = generateToken(id);
      return res.status(201).json({
        message: 'Registration successful',
        data: { token, user: safeUser(user) },
      });
    } catch (err) {
      console.error('Register error:', err);
      return res.status(500).json({ error: 'Registration failed' });
    }
  }
);

// POST /api/auth/login
router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password').notEmpty().withMessage('Password required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0].msg });
      }

      const { email, password } = req.body;

      const user = db.get('users').find({ email: email.toLowerCase() }).value();
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const valid = await bcrypt.compare(password, user.password_hash);
      if (!valid) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const token = generateToken(user.id);
      return res.json({
        message: 'Login successful',
        data: { token, user: safeUser(user) },
      });
    } catch (err) {
      console.error('Login error:', err);
      return res.status(500).json({ error: 'Login failed' });
    }
  }
);

// GET /api/auth/me (protected)
router.get('/me', authMiddleware, (req, res) => {
  try {
    const user = db.get('users').find({ id: req.user.id }).value();
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json({ data: safeUser(user) });
  } catch (err) {
    console.error('Me error:', err);
    return res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

module.exports = router;
