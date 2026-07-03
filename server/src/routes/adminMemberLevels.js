import express from 'express';
import { requireRole } from './helpers.js';

function normalize(input) {
  return {
    name: String(input.name || '').trim(),
    min_balance: Number(input.min_balance || 0),
    commission_rate: Number(input.commission_rate || 0),
    status: input.status === 'disabled' ? 'disabled' : 'enabled',
    sort_order: Number.parseInt(input.sort_order ?? input.sort ?? 0, 10) || 0,
  };
}

export function createAdminMemberLevelsRouter(db) {
  const router = express.Router();
  router.use(requireRole('admin'));

  router.get('/', (_req, res) => {
    const rows = db.prepare(`SELECT id, name, min_balance, commission_rate, status, sort_order, created_at, updated_at FROM member_levels ORDER BY sort_order ASC, id ASC`).all();
    res.json({ ok: true, data: rows });
  });

  router.post('/', (req, res) => {
    const row = normalize(req.body || {});
    if (!row.name) return res.status(400).json({ ok: false, message: '等级名称不能为空' });
    const result = db.prepare(`INSERT INTO member_levels (name, min_balance, commission_rate, status, sort_order) VALUES (?, ?, ?, ?, ?)`).run(row.name, row.min_balance, row.commission_rate, row.status, row.sort_order);
    res.status(201).json({ ok: true, data: db.prepare('SELECT * FROM member_levels WHERE id = ?').get(result.lastInsertRowid) });
  });

  router.put('/:id', (req, res) => {
    const row = normalize(req.body || {});
    if (!row.name) return res.status(400).json({ ok: false, message: '等级名称不能为空' });
    const result = db.prepare(`UPDATE member_levels SET name=?, min_balance=?, commission_rate=?, status=?, sort_order=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(row.name, row.min_balance, row.commission_rate, row.status, row.sort_order, req.params.id);
    if (!result.changes) return res.status(404).json({ ok: false, message: '会员等级不存在' });
    res.json({ ok: true, data: db.prepare('SELECT * FROM member_levels WHERE id = ?').get(req.params.id) });
  });

  router.patch('/:id/status', (req, res) => {
    const { status } = req.body || {};
    if (!['enabled', 'disabled'].includes(status)) return res.status(400).json({ ok: false, message: '状态无效' });
    const result = db.prepare('UPDATE member_levels SET status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(status, req.params.id);
    if (!result.changes) return res.status(404).json({ ok: false, message: '会员等级不存在' });
    res.json({ ok: true });
  });

  router.delete('/:id', (req, res) => {
    const used = db.prepare('SELECT COUNT(*) AS count FROM members WHERE level_id=?').get(req.params.id).count;
    if (used) return res.status(400).json({ ok: false, message: '该等级已有会员使用，不能删除' });
    const result = db.prepare('DELETE FROM member_levels WHERE id=?').run(req.params.id);
    if (!result.changes) return res.status(404).json({ ok: false, message: '会员等级不存在' });
    res.json({ ok: true });
  });
  return router;
}
