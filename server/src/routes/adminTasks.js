import express from 'express';
import { nextOrderNo, requireRole } from './helpers.js';

const taskSelect = `
  SELECT t.*, m.phone AS member_phone, m.nickname AS member_nickname,
         p.name AS product_name, p.image AS product_image, p.status AS product_status
  FROM tasks t
  LEFT JOIN members m ON m.id = t.member_id
  LEFT JOIN products p ON p.id = t.product_id
`;

export function createAdminTasksRouter(db) {
  const router = express.Router();
  router.use(requireRole('admin'));

  router.get('/', (req, res) => {
    const { phone, orderNo, status } = req.query;
    const where = [];
    const params = [];
    if (phone) { where.push('m.phone LIKE ?'); params.push(`%${phone}%`); }
    if (orderNo) { where.push('t.order_no LIKE ?'); params.push(`%${orderNo}%`); }
    if (status) { where.push('t.status = ?'); params.push(status); }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const rows = db.prepare(`${taskSelect} ${whereSql} ORDER BY t.id DESC`).all(...params);
    res.json({ ok: true, data: rows });
  });

  router.get('/:id', (req, res) => {
    const row = db.prepare(`${taskSelect} WHERE t.id = ?`).get(req.params.id);
    if (!row) return res.status(404).json({ ok: false, message: '任务不存在' });
    res.json({ ok: true, data: row });
  });

  router.post('/assign', (req, res) => {
    const { member_id, memberId, product_id, productId, amount, commission, remark = '', status = 'assigned' } = req.body || {};
    const mid = member_id ?? memberId;
    const pid = product_id ?? productId;
    if (!['pending', 'assigned', 'submitted', 'approved', 'rejected'].includes(status)) return res.status(400).json({ ok: false, message: '状态无效' });
    const member = db.prepare('SELECT * FROM members WHERE id = ?').get(mid);
    const product = db.prepare('SELECT * FROM products WHERE id = ? AND deleted_at IS NULL').get(pid);
    if (!member || member.status !== 'active') return res.status(400).json({ ok: false, message: '只能选择正常状态会员' });
    if (!product || product.status !== 'enabled') return res.status(400).json({ ok: false, message: '只能选择启用且未删除商品' });
    if (Number(product.price || 0) > 500) return res.status(400).json({ ok: false, message: '商品金额超过 500，不能派单' });
    const orderNo = nextOrderNo('TASK');
    const taskAmount = Number(amount ?? product.price ?? 0);
    const taskCommission = Number(commission ?? product.commission ?? (taskAmount * 0.03).toFixed(2));
    if (!Number.isFinite(taskAmount) || taskAmount <= 0) return res.status(400).json({ ok: false, message: '任务金额必须大于 0' });
    if (taskAmount > 500) return res.status(400).json({ ok: false, message: '派单商品金额不能超过 500' });
    if (!Number.isFinite(taskCommission) || taskCommission < 0) return res.status(400).json({ ok: false, message: '佣金金额无效' });
    let id;
    db.exec('BEGIN');
    try {
      const balanceBefore = Number(member.balance || 0);
      const balanceAfter = Number((balanceBefore - taskAmount).toFixed(2));
      const task = db.prepare(`INSERT INTO tasks (member_id, product_id, order_no, amount, commission, status, submit_note) VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .run(mid, pid, orderNo, taskAmount, taskCommission, status, remark);
      db.prepare(`INSERT INTO orders (member_id, product_id, task_id, order_no, amount, commission, status) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(mid, pid, task.lastInsertRowid, orderNo, taskAmount, taskCommission, status);
      db.prepare('UPDATE members SET balance = ?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(balanceAfter, mid);
      db.prepare(`INSERT INTO transactions (member_id,type,amount,status,note,related_id,balance_before,balance_after) VALUES (?,'task_payment',?,'approved','手动派单扣款',?,?,?)`)
        .run(mid, -taskAmount, task.lastInsertRowid, balanceBefore, balanceAfter);
      id = task.lastInsertRowid;
      db.exec('COMMIT');
    } catch (error) { db.exec('ROLLBACK'); throw error; }
    res.status(201).json({ ok: true, data: db.prepare(`${taskSelect} WHERE t.id = ?`).get(id) });
  });

  router.patch('/:id/status', (req, res) => {
    const { status } = req.body || {};
    if (!['pending', 'assigned', 'submitted', 'approved', 'rejected'].includes(status)) return res.status(400).json({ ok: false, message: '状态无效' });
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
    if (!task) return res.status(404).json({ ok: false, message: '任务不存在' });
    if (task.status === 'approved') return res.status(400).json({ ok: false, message: '已完成任务不能重复审核' });
    if (['approved', 'rejected'].includes(status) && task.status !== 'submitted') return res.status(400).json({ ok: false, message: '只能审核已提交任务' });
    db.exec('BEGIN');
    try {
      db.prepare(`UPDATE tasks SET status=?, reviewed_at=CASE WHEN ? IN ('approved','rejected') THEN CURRENT_TIMESTAMP ELSE reviewed_at END, updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(status, status, req.params.id);
      db.prepare('UPDATE orders SET status=?, updated_at=CURRENT_TIMESTAMP WHERE task_id=?').run(status, req.params.id);
      if (status === 'approved') {
        const member = db.prepare('SELECT balance FROM members WHERE id=?').get(task.member_id);
        const balanceBefore = Number(member?.balance || 0);
        const balanceAfter = Number((balanceBefore + Number(task.commission || 0)).toFixed(2));
        db.prepare('UPDATE members SET balance = ?, total_commission = total_commission + ?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(balanceAfter, task.commission, task.member_id);
        db.prepare(`INSERT INTO transactions (member_id,type,amount,status,note,related_id,balance_before,balance_after) VALUES (?,'commission',?,'approved','任务佣金审核通过',?,?,?)`).run(task.member_id, task.commission, req.params.id, balanceBefore, balanceAfter);
      }
      db.exec('COMMIT');
    } catch (error) { db.exec('ROLLBACK'); throw error; }
    res.json({ ok: true, data: db.prepare(`${taskSelect} WHERE t.id=?`).get(req.params.id) });
  });
  return router;
}
