import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db/database.js';
import { requireRole } from '../middleware/rbac.js';
import { updateUserSchema } from '../validators/userValidator.js';
import { registerSchema } from '../validators/authValidator.js';

const router = Router();

// GET /api/users — admin only
router.get('/', requireRole('admin'), (req, res) => {
  const users = db.prepare(`
    SELECT id, name, email, role, status, created_at FROM users ORDER BY created_at DESC
  `).all();
  res.json({ users });
});

// GET /api/users/:id — admin only
router.get('/:id', requireRole('admin'), (req, res) => {
  const user = db.prepare(`
    SELECT id, name, email, role, status, created_at FROM users WHERE id = ?
  `).get(req.params.id);

  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user });
});

// POST /api/users — admin only (create user)
router.post('/', requireRole('admin'), (req, res) => {
  const result = registerSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: 'Validation failed', details: result.error.flatten() });
  }

  const { name, email, password, role = 'viewer' } = result.data;
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return res.status(409).json({ error: 'Email already registered' });

  const hash = bcrypt.hashSync(password, 10);
  const info = db.prepare(`
    INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)
  `).run(name, email, hash, role);

  res.status(201).json({ message: 'User created', userId: info.lastInsertRowid });
});

// PATCH /api/users/:id — admin only (update role/status/name)
router.patch('/:id', requireRole('admin'), (req, res) => {
  const result = updateUserSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: 'Validation failed', details: result.error.flatten() });
  }

  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  // Prevent admin from deactivating themselves
  if (Number(req.params.id) === req.user.id && result.data.status === 'inactive') {
    return res.status(400).json({ error: 'Cannot deactivate your own account' });
  }

  const fields = Object.entries(result.data).map(([k]) => `${k} = ?`).join(', ');
  const values = [...Object.values(result.data), req.params.id];

  db.prepare(`UPDATE users SET ${fields}, updated_at = datetime('now') WHERE id = ?`).run(...values);
  res.json({ message: 'User updated' });
});

// DELETE /api/users/:id — admin only (hard delete)
router.delete('/:id', requireRole('admin'), (req, res) => {
  if (Number(req.params.id) === req.user.id) {
    return res.status(400).json({ error: 'Cannot delete your own account' });
  }

  const info = db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'User not found' });
  res.json({ message: 'User deleted' });
});

export default router;