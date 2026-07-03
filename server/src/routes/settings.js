import express from 'express';
import { requireRole } from './helpers.js';

export function createSettingsRouter(db) {
  const router = express.Router();
  router.get('/app/home', requireRole('member'), (req, res) => {
    const settings = Object.fromEntries(db.prepare('SELECT key, value FROM settings').all().map((x) => [x.key, x.value]));
    const memberId = req.currentUser.user.id;
    const member = req.currentUser.user;
    const currentTask = db.prepare(`
      SELECT t.*, p.name product_name, p.image product_image, p.price product_price, p.shop product_shop
      FROM tasks t
      LEFT JOIN products p ON p.id=t.product_id
      WHERE t.member_id=? AND t.status IN ('assigned','submitted')
      ORDER BY t.id DESC LIMIT 1
    `).get(memberId);
    const taskStats = Object.fromEntries(db.prepare('SELECT status, COUNT(*) count FROM tasks WHERE member_id=? GROUP BY status').all(memberId).map((x) => [x.status, x.count]));
    const data = {
      member: { id: member.id, username: member.username, phone: member.phone, nickname: member.nickname, balance: member.balance, total_commission: member.total_commission, credit: member.credit },
      user: { id: member.id, username: member.username, phone: member.phone, nickname: member.nickname, balance: member.balance, total_commission: member.total_commission, credit: member.credit },
      balance: member.balance,
      total_commission: member.total_commission,
      task_stats: taskStats,
      currentTask,
      settings,
      announcement: settings.announcement || '',
      customer_service_status: settings.customer_service_status || 'online',
      task_enabled: String(settings.task_enabled ?? 'true') === 'true',
      auto_dispatch_enabled: String(settings.auto_dispatch_enabled ?? 'false') === 'true',
    };
    res.json({ ok: true, data });
  });
  router.get('/admin/settings', requireRole('admin'), (_req, res) => {
    res.json({ ok: true, data: db.prepare('SELECT key, value, updated_at FROM settings ORDER BY key').all() });
  });
  router.put('/admin/settings', requireRole('admin'), (req, res) => {
    const entries = Array.isArray(req.body?.settings) ? req.body.settings : Object.entries(req.body || {}).map(([key, value]) => ({ key, value }));
    const upsert = db.prepare(`INSERT INTO settings (key,value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=CURRENT_TIMESTAMP`);
    db.exec('BEGIN');
    try {
      entries.forEach(({ key, value }) => key && upsert.run(key, String(value ?? '')));
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
    res.json({ ok: true, data: db.prepare('SELECT key, value, updated_at FROM settings ORDER BY key').all() });
  });
  return router;
}
