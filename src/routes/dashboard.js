import { Router } from 'express';
import db from '../db/database.js';

const router = Router();

// GET /api/dashboard/summary — all roles
router.get('/summary', (req, res) => {
  const totals = db.prepare(`
    SELECT
      COALESCE(SUM(CASE WHEN type='income'  THEN amount ELSE 0 END), 0) AS total_income,
      COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS total_expenses,
      COALESCE(SUM(CASE WHEN type='income'  THEN amount ELSE -amount END), 0) AS net_balance,
      COUNT(*) AS total_records
    FROM financial_records WHERE is_deleted = 0
  `).get();

  res.json({ summary: totals });
});

// GET /api/dashboard/by-category — analyst, admin
router.get('/by-category', (req, res) => {
  const rows = db.prepare(`
    SELECT category, type,
           COUNT(*) AS count,
           SUM(amount) AS total
    FROM financial_records
    WHERE is_deleted = 0
    GROUP BY category, type
    ORDER BY total DESC
  `).all();

  res.json({ by_category: rows });
});

// GET /api/dashboard/monthly-trends — analyst, admin
router.get('/monthly-trends', (req, res) => {
  const rows = db.prepare(`
    SELECT
      strftime('%Y-%m', date) AS month,
      SUM(CASE WHEN type='income'  THEN amount ELSE 0 END) AS income,
      SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) AS expenses,
      SUM(CASE WHEN type='income'  THEN amount ELSE -amount END) AS net
    FROM financial_records
    WHERE is_deleted = 0
    GROUP BY month
    ORDER BY month DESC
    LIMIT 12
  `).all();

  res.json({ monthly_trends: rows });
});

// GET /api/dashboard/recent — all roles
router.get('/recent', (req, res) => {
  const records = db.prepare(`
    SELECT r.id, r.amount, r.type, r.category, r.date, r.notes, u.name as created_by_name
    FROM financial_records r
    JOIN users u ON r.created_by = u.id
    WHERE r.is_deleted = 0
    ORDER BY r.created_at DESC
    LIMIT 10
  `).all();

  res.json({ recent: records });
});

export default router;