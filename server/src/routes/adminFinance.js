import express from 'express';
import { requireRole } from './helpers.js';

function listTransactions(db, req, type) {
  const where = ['t.type = ?']; const params = [type];
  if (req.query.status) { where.push('t.status = ?'); params.push(req.query.status); }
  if (req.query.phone) { where.push('m.phone LIKE ?'); params.push(`%${req.query.phone}%`); }
  return db.prepare(`SELECT t.*, m.phone member_phone, m.nickname member_nickname FROM transactions t LEFT JOIN members m ON m.id=t.member_id WHERE ${where.join(' AND ')} ORDER BY t.created_at DESC, t.id DESC`).all(...params);
}

export function createAdminFinanceRouter(db) {
  const router = express.Router();
  router.use(requireRole('admin'));
  router.get('/recharges', (req, res) => res.json({ ok: true, data: listTransactions(db, req, 'recharge') }));
  router.get('/withdraws', (req, res) => res.json({ ok: true, data: listTransactions(db, req, 'withdraw') }));
  router.get('/transactions/:id', (req, res) => {
    const row = db.prepare(`SELECT t.*, m.phone member_phone, m.nickname member_nickname, m.balance member_balance FROM transactions t LEFT JOIN members m ON m.id=t.member_id WHERE t.id=?`).get(req.params.id);
    if (!row) return res.status(404).json({ ok: false, message: '流水不存在' });
    res.json({ ok: true, data: row });
  });
  router.patch('/transactions/:id/status', (req, res) => {
    const { status, review_note = '' } = req.body || {};
    if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ ok: false, message: '状态无效' });
    const txrow = db.prepare('SELECT * FROM transactions WHERE id=?').get(req.params.id);
    if (!txrow) return res.status(404).json({ ok: false, message: '流水不存在' });
    if (txrow.status !== 'pending') return res.status(400).json({ ok: false, message: '已审核记录不能重复审核' });
    let updated;
    try {
      db.exec('BEGIN IMMEDIATE');
      const member = db.prepare('SELECT id, balance FROM members WHERE id=?').get(txrow.member_id);
      const before = Number(member.balance || 0);
      let after = before;
      if (status === 'approved') {
        if (txrow.type === 'recharge') after = before + Number(txrow.amount);
        if (txrow.type === 'withdraw') {
          if (before < Number(txrow.amount)) throw new Error('会员余额不足，不能提现通过');
          after = before - Number(txrow.amount);
        }
        if (after !== before) db.prepare('UPDATE members SET balance=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(after, txrow.member_id);
      }
      db.prepare(`UPDATE transactions SET status=?, review_note=?, reviewed_at=CURRENT_TIMESTAMP, balance_before=?, balance_after=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(status, String(review_note || ''), before, after, req.params.id);
      updated = db.prepare('SELECT * FROM transactions WHERE id=?').get(req.params.id);
      db.exec('COMMIT');
    } catch (err) {
      try { db.exec('ROLLBACK'); } catch {}
      return res.status(400).json({ ok: false, message: err instanceof Error ? err.message : '审核失败' });
    }
    res.json({ ok: true, data: updated });
  });
  return router;
}
