import express from 'express';
import { requireRole } from './helpers.js';

function scalar(db, sql, ...params) {
  const row = db.prepare(sql).get(...params);
  return Number(Object.values(row || { value: 0 })[0] || 0);
}

export function createAdminDashboardRouter(db) {
  const router = express.Router();
  router.use(requireRole('admin'));
  router.get('/stats', (_req, res) => {
    const today = new Date().toISOString().slice(0, 10);
    const data = {
      memberTotal: scalar(db, 'SELECT COUNT(*) value FROM members'),
      productTotal: scalar(db, 'SELECT COUNT(*) value FROM products'),
      todayTaskCount: scalar(db, "SELECT COUNT(*) value FROM tasks WHERE date(created_at)=date(?)", today),
      pendingTaskCount: scalar(db, "SELECT COUNT(*) value FROM tasks WHERE status IN ('pending','submitted')"),
      pendingRechargeCount: scalar(db, "SELECT COUNT(*) value FROM transactions WHERE type='recharge' AND status='pending'"),
      pendingWithdrawCount: scalar(db, "SELECT COUNT(*) value FROM transactions WHERE type='withdraw' AND status='pending'"),
      todayRechargeAmount: scalar(db, "SELECT COALESCE(SUM(amount),0) value FROM transactions WHERE type='recharge' AND status='approved' AND date(COALESCE(reviewed_at, updated_at, created_at))=date(?)", today),
      todayWithdrawAmount: scalar(db, "SELECT COALESCE(SUM(amount),0) value FROM transactions WHERE type='withdraw' AND status='approved' AND date(COALESCE(reviewed_at, updated_at, created_at))=date(?)", today),
      todayCommissionAmount: scalar(db, "SELECT COALESCE(SUM(commission),0) value FROM tasks WHERE status='approved' AND date(COALESCE(reviewed_at, updated_at, created_at))=date(?)", today),
      unreadCustomerMessageCount: scalar(db, "SELECT COUNT(*) value FROM messages WHERE sender_type='member' AND is_read=0"),
    };
    res.json({ ok: true, data });
  });
  return router;
}
