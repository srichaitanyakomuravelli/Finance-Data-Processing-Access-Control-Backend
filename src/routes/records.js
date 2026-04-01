import { Router } from 'express';
import db from '../db/database.js';
import { requireRole } from '../middleware/rbac.js';
import { createRecordSchema, updateRecordSchema, recordFilterSchema } from '../validators/recordValidator.js';

const router = Router();

// GET /api/records — viewer, analyst, admin
router.get('/', (req, res) => {
  const result = recordFilterSchema.safeParse(req.query);
  if (!result.success) {
    return res.status(400).json({ error: 'Invalid query params', details: result.error.flatten() });
  }

  const { type, category, from, to, page, limit } = result.data;
  const conditions = ['r.is_deleted = 0'];
  const params = [];

  if (type) { conditions.push('r.type = ?'); params.push(type); }
  if (category) { conditions.push('r.category LIKE ?'); params.push(`%${category}%`); }
  if (from) { conditions.push('r.date >= ?'); params.push(from); }
  if (to) { conditions.push('r.date <= ?'); params.push(to); }

  const where = conditions.join(' AND ');
  const offset = (page - 1) * limit;

  const total = db.prepare(`
    SELECT COUNT(*) as count FROM financial_records r WHERE ${where}
  `).get(...params).count;

  const records = db.prepare(`
    SELECT r.*, u.name as created_by_name
    FROM financial_records r
    JOIN users u ON r.created_by = u.id
    WHERE ${where}
    ORDER BY r.date DESC, r.created_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset);

  res.json({
    records,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
  });
});

// GET /api/records/:id — all roles
router.get('/:id', (req, res) => {
  const record = db.prepare(`
    SELECT r.*, u.name as created_by_name
    FROM financial_records r
    JOIN users u ON r.created_by = u.id
    WHERE r.id = ? AND r.is_deleted = 0
  `).get(req.params.id);

  if (!record) return res.status(404).json({ error: 'Record not found' });
  res.json({ record });
});

// POST /api/records — analyst, admin
router.post('/', requireRole('analyst'), (req, res) => {
  const result = createRecordSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: 'Validation failed', details: result.error.flatten() });
  }

  const { amount, type, category, date, notes } = result.data;
  const info = db.prepare(`
    INSERT INTO financial_records (amount, type, category, date, notes, created_by)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(amount, type, category, date, notes ?? null, req.user.id);

  res.status(201).json({ message: 'Record created', recordId: info.lastInsertRowid });
});

// PATCH /api/records/:id — admin only
router.patch('/:id', requireRole('admin'), (req, res) => {
  const result = updateRecordSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: 'Validation failed', details: result.error.flatten() });
  }

  const record = db.prepare('SELECT id FROM financial_records WHERE id = ? AND is_deleted = 0').get(req.params.id);
  if (!record) return res.status(404).json({ error: 'Record not found' });

  const fields = Object.entries(result.data).map(([k]) => `${k} = ?`).join(', ');
  const values = [...Object.values(result.data), req.params.id];

  db.prepare(`UPDATE financial_records SET ${fields}, updated_at = datetime('now') WHERE id = ?`).run(...values);
  res.json({ message: 'Record updated' });
});

// DELETE /api/records/:id — admin only (soft delete)
router.delete('/:id', requireRole('admin'), (req, res) => {
  const info = db.prepare(`
    UPDATE financial_records SET is_deleted = 1, updated_at = datetime('now')
    WHERE id = ? AND is_deleted = 0
  `).run(req.params.id);

  if (info.changes === 0) return res.status(404).json({ error: 'Record not found' });
  res.json({ message: 'Record deleted' });
});

export default router;