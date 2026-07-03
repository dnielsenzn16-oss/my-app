import express from 'express';
import { nextOrderNo, requireRole } from './helpers.js';

const memberTaskSelect = `
  SELECT t.*, p.name product_name, p.image product_image, p.price product_price, p.shop product_shop
  FROM tasks t
  LEFT JOIN products p ON p.id=t.product_id
`;

function createTaskForMember(db, memberId, product) {
  const orderNo = nextOrderNo('TASK');
  const amount = Number(product.price || 0);
  const commission = Number(product.commission || (amount * 0.03).toFixed(2));
  const task = db.prepare(`INSERT INTO tasks (member_id, product_id, order_no, amount, commission, status) VALUES (?, ?, ?, ?, ?, 'assigned')`).run(memberId, product.id, orderNo, amount, commission);
  db.prepare(`INSERT INTO orders (member_id, product_id, task_id, order_no, amount, commission, status) VALUES (?, ?, ?, ?, ?, ?, 'assigned')`).run(memberId, product.id, task.lastInsertRowid, orderNo, amount, commission);
  return task.lastInsertRowid;
}

export function createMemberTasksRouter(db) {
  const router = express.Router();
  router.use(requireRole('member'));
  router.post('/start', (req, res) => {
    const memberId = req.currentUser.user.id;
    const settings = Object.fromEntries(db.prepare("SELECT key, value FROM settings WHERE key IN ('auto_dispatch_enabled','task_enabled')").all().map((x) => [x.key, x.value]));
    const taskEnabled = String(settings.task_enabled ?? 'true') === 'true';
    const autoDispatchEnabled = String(settings.auto_dispatch_enabled || 'false') === 'true';
    if (!taskEnabled) return res.json({ ok: true, taskEnabled: false, autoDispatchEnabled, message: '任务暂未开放' });
    const existing = db.prepare(`${memberTaskSelect} WHERE t.member_id=? AND t.status IN ('assigned','submitted') ORDER BY t.id DESC LIMIT 1`).get(memberId);
    if (existing) return res.json({ ok: true, data: existing, autoDispatchEnabled, message: '当前已有进行中任务' });
    if (!autoDispatchEnabled) return res.json({ ok: true, autoDispatchEnabled: false, message: '暂无可领取任务，请等待派单' });
    const product = db.prepare("SELECT * FROM products WHERE status='enabled' AND deleted_at IS NULL AND price <= 500 ORDER BY sort_order, id LIMIT 1").get();
    if (!product) return res.json({ ok: true, autoDispatchEnabled: true, message: '暂无可领取任务，请等待派单' });
    let id;
    db.exec('BEGIN');
    try { id = createTaskForMember(db, memberId, product); db.exec('COMMIT'); }
    catch (error) { db.exec('ROLLBACK'); throw error; }
    res.status(201).json({ ok: true, autoDispatchEnabled: true, data: db.prepare(`${memberTaskSelect} WHERE t.id=?`).get(id), message: '已为你领取新任务' });
  });
  router.get('/', (req, res) => {
    const { status } = req.query;
    const params = [req.currentUser.user.id];
    let where = 'WHERE t.member_id=?';
    if (status && ['assigned', 'submitted', 'approved', 'rejected'].includes(status)) {
      where += ' AND t.status=?';
      params.push(status);
    }
    const rows = db.prepare(`${memberTaskSelect} ${where} ORDER BY t.id DESC`).all(...params);
    res.json({ ok: true, data: rows });
  });
  router.get('/:id', (req, res) => {
    const row = db.prepare(`${memberTaskSelect} WHERE t.id=? AND t.member_id=?`).get(req.params.id, req.currentUser.user.id);
    if (!row) return res.status(404).json({ ok: false, message: '任务不存在' });
    res.json({ ok: true, data: row });
  });
  router.post('/:id/submit', (req, res) => {
    const { submit_note = '' } = req.body || {};
    const result = db.prepare(`UPDATE tasks SET status='submitted', submit_note=?, submitted_at=CURRENT_TIMESTAMP, updated_at=CURRENT_TIMESTAMP WHERE id=? AND member_id=? AND status='assigned'`).run(submit_note, req.params.id, req.currentUser.user.id);
    if (!result.changes) return res.status(400).json({ ok: false, message: '只能提交已派单状态的任务' });
    db.prepare(`UPDATE orders SET status='submitted', updated_at=CURRENT_TIMESTAMP WHERE task_id=?`).run(req.params.id);
    res.json({ ok: true, data: db.prepare(`${memberTaskSelect} WHERE t.id=? AND t.member_id=?`).get(req.params.id, req.currentUser.user.id) });
  });
  return router;
}
