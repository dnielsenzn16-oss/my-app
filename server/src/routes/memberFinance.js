import express from 'express';
import { requireRole } from './helpers.js';

export function createMemberFinanceRouter(db) {
  const router = express.Router();
  router.use(requireRole('member'));
  router.get('/wallet', (req, res) => {
    const member = db.prepare('SELECT id, balance, frozen_balance, total_commission FROM members WHERE id=?').get(req.currentUser.user.id);
    const transactions = db.prepare('SELECT * FROM transactions WHERE member_id=? ORDER BY created_at DESC, id DESC LIMIT 100').all(req.currentUser.user.id);
    res.json({ ok: true, data: { ...member, transactions } });
  });
  router.post('/recharges', (req, res) => {
    const amount = Number(req.body?.amount || 0);
    if (amount <= 0) return res.status(400).json({ ok: false, message: '金额必须大于 0' });
    const note = String(req.body?.note || '充值申请').trim();
    const r = db.prepare(`INSERT INTO transactions (member_id,type,amount,status,note,balance_before,balance_after) VALUES (?,'recharge',?,'pending',?,?,?)`).run(req.currentUser.user.id, amount, note, req.currentUser.user.balance, req.currentUser.user.balance);
    res.status(201).json({ ok: true, data: db.prepare('SELECT * FROM transactions WHERE id=?').get(r.lastInsertRowid) });
  });
  router.post('/withdraws', (req, res) => {
    const amount = Number(req.body?.amount || 0);
    const member = db.prepare('SELECT id, balance FROM members WHERE id=?').get(req.currentUser.user.id);
    if (amount <= 0) return res.status(400).json({ ok: false, message: '金额必须大于 0' });
    if (amount > Number(member.balance)) return res.status(400).json({ ok: false, message: '余额不足，不能提现' });
    const note = String(req.body?.note || '提现申请').trim();
    const paymentInfo = String(req.body?.payment_info || '').trim();
    const r = db.prepare(`INSERT INTO transactions (member_id,type,amount,status,note,payment_info,balance_before,balance_after) VALUES (?,'withdraw',?,'pending',?,?,?,?)`).run(member.id, amount, note, paymentInfo, member.balance, member.balance);
    res.status(201).json({ ok: true, data: db.prepare('SELECT * FROM transactions WHERE id=?').get(r.lastInsertRowid) });
  });
  return router;
}
