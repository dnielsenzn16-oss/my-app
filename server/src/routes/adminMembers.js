import express from 'express';
import { requireRole } from './helpers.js';

function toPositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function buildMemberWhere(query) {
  const { phone, nickname, status } = query;
  const where = [];
  const params = [];
  if (phone) { where.push('m.phone LIKE ?'); params.push(`%${phone}%`); }
  if (nickname) { where.push('m.nickname LIKE ?'); params.push(`%${nickname}%`); }
  if (status) { where.push('m.status = ?'); params.push(status); }
  return { whereSql: where.length ? `WHERE ${where.join(' AND ')}` : '', params };
}

export function createAdminMembersRouter(db) {
  const router = express.Router();
  router.use(requireRole('admin'));

  router.get('/', (req, res) => {
    const page = toPositiveInt(req.query.page, 1);
    const pageSize = Math.min(toPositiveInt(req.query.pageSize, 10), 100);
    const offset = (page - 1) * pageSize;
    const { whereSql, params } = buildMemberWhere(req.query);
    const total = db.prepare(`SELECT COUNT(*) AS total FROM members m ${whereSql}`).get(...params).total;
    const items = db.prepare(`
      SELECT m.id, m.phone, m.nickname, m.invite_code, m.level_id, COALESCE(l.name, '未分级') AS level_name,
             m.status, m.balance, m.frozen_balance, m.total_commission, m.credit_score, m.created_at, m.updated_at
      FROM members m
      LEFT JOIN member_levels l ON l.id = m.level_id
      ${whereSql}
      ORDER BY m.id DESC
      LIMIT ? OFFSET ?
    `).all(...params, pageSize, offset);
    res.json({ ok: true, data: { items, total, page, pageSize } });
  });

  router.get('/:id', (req, res) => {
    const member = db.prepare(`
      SELECT m.id, m.username, m.phone, m.nickname, m.invite_code, m.level_id, COALESCE(l.name, '未分级') AS level_name,
             m.status, m.balance, m.frozen_balance, m.total_commission, m.credit, m.credit_score, m.real_name, m.remark, m.withdraw_info, m.created_at, m.updated_at
      FROM members m
      LEFT JOIN member_levels l ON l.id = m.level_id
      WHERE m.id = ?
    `).get(req.params.id);
    if (!member) return res.status(404).json({ ok: false, message: '会员不存在' });

    const statusRows = db.prepare('SELECT status, COUNT(*) AS count FROM tasks WHERE member_id = ? GROUP BY status').all(req.params.id);
    const statusCounts = Object.fromEntries(statusRows.map((row) => [row.status, row.count]));
    const taskStats = {
      total: db.prepare('SELECT COUNT(*) AS count FROM tasks WHERE member_id = ?').get(req.params.id).count,
      pending: (statusCounts.pending || 0) + (statusCounts.assigned || 0),
      submitted: statusCounts.submitted || 0,
      completed: (statusCounts.completed || 0) + (statusCounts.approved || 0),
      rejected: statusCounts.rejected || 0,
    };
    const recentTasks = db.prepare(`
      SELECT t.id, t.order_no, t.amount, t.commission, t.status, t.created_at, p.name AS product_name
      FROM tasks t LEFT JOIN products p ON p.id = t.product_id
      WHERE t.member_id = ? ORDER BY t.created_at DESC, t.id DESC LIMIT 5
    `).all(req.params.id);
    const recentTransactions = db.prepare(`
      SELECT id, type, amount, status, note, related_id, created_at
      FROM transactions WHERE member_id = ? ORDER BY created_at DESC, id DESC LIMIT 5
    `).all(req.params.id);
    const recentMessages = db.prepare(`
      SELECT id, sender_type, content, is_read, created_at
      FROM messages WHERE member_id = ? ORDER BY created_at DESC, id DESC LIMIT 5
    `).all(req.params.id);
    return res.json({ ok: true, data: { member, taskStats, recentTasks, recentTransactions, recentMessages } });
  });


  router.put('/:id', (req, res) => {
    const { nickname = '', real_name = '', level_id = null, remark = '', withdraw_info = '' } = req.body || {};
    const levelId = level_id === '' || level_id === null ? null : Number(level_id);
    if (levelId !== null) {
      const level = db.prepare('SELECT id FROM member_levels WHERE id = ?').get(levelId);
      if (!level) return res.status(400).json({ ok: false, message: '会员等级不存在' });
    }
    const result = db.prepare(`
      UPDATE members SET nickname=?, real_name=?, level_id=?, remark=?, withdraw_info=?, updated_at=CURRENT_TIMESTAMP WHERE id=?
    `).run(String(nickname), String(real_name), levelId, String(remark), String(withdraw_info), req.params.id);
    if (!result.changes) return res.status(404).json({ ok: false, message: '会员不存在' });
    return res.json({ ok: true });
  });

  router.post('/:id/adjust-balance', (req, res) => {
    const amount = Number(req.body?.amount);
    if (!Number.isFinite(amount) || amount === 0) return res.status(400).json({ ok: false, message: '调整金额必须为非零数字' });
    const member = db.prepare('SELECT id, balance FROM members WHERE id=?').get(req.params.id);
    if (!member) return res.status(404).json({ ok: false, message: '会员不存在' });
    const before = Number(member.balance || 0);
    const after = before + amount;
    try {
      db.exec('BEGIN');
      db.prepare('UPDATE members SET balance=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(after, member.id);
      db.prepare(`INSERT INTO transactions (member_id,type,amount,status,note,related_id,balance_before,balance_after) VALUES (?,'adjustment',?,'approved','后台余额调整',?,?,?)`).run(member.id, amount, member.id, before, after);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
    return res.json({ ok: true, data: { balance: after } });
  });

  router.post('/:id/adjust-credit', (req, res) => {
    const creditScore = Number.parseInt(req.body?.credit_score ?? req.body?.credit, 10);
    if (!Number.isFinite(creditScore)) return res.status(400).json({ ok: false, message: '信用分无效' });
    const result = db.prepare('UPDATE members SET credit_score=?, credit=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(creditScore, creditScore, req.params.id);
    if (!result.changes) return res.status(404).json({ ok: false, message: '会员不存在' });
    return res.json({ ok: true, data: { credit_score: creditScore } });
  });

  router.patch('/:id/status', (req, res) => {
    const { status } = req.body || {};
    if (!['active', 'disabled'].includes(status)) return res.status(400).json({ ok: false, message: '状态无效' });
    const result = db.prepare('UPDATE members SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, req.params.id);
    if (!result.changes) return res.status(404).json({ ok: false, message: '会员不存在' });
    return res.json({ ok: true });
  });
  return router;
}
