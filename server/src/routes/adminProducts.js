import express from 'express';
import { requireRole } from './helpers.js';

const fields = `id, name, image, price, commission, category, shop_name, stock, status,
  is_recommended, sort_order, description, created_at, updated_at, deleted_at`;
const activeWhere = 'deleted_at IS NULL';

function boolToInt(value) {
  return value === true || value === 1 || value === '1' || value === 'true' ? 1 : 0;
}

function normalizeBody(body = {}, old = {}) {
  return {
    name: body.name ?? old.name,
    image: body.image ?? old.image ?? '',
    price: Number(body.price ?? old.price ?? 0),
    commission: Number(body.commission ?? old.commission ?? 0),
    category: body.category ?? old.category ?? '',
    shop_name: body.shop_name ?? old.shop_name ?? old.shop ?? '',
    stock: Number(body.stock ?? old.stock ?? 0),
    status: body.status ?? old.status ?? 'enabled',
    is_recommended: boolToInt(body.is_recommended ?? old.is_recommended ?? old.recommend ?? 0),
    sort_order: Number(body.sort_order ?? old.sort_order ?? 0),
    description: body.description ?? old.description ?? '',
  };
}

export function createAdminProductsRouter(db) {
  const router = express.Router();
  router.use(requireRole('admin'));

  router.get('/', (req, res) => {
    const { status, keyword, category, shopName, recommended, minPrice, maxPrice } = req.query;
    const page = Math.max(1, Number(req.query.page || 1));
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize || 10)));
    const where = [activeWhere];
    const params = [];
    if (status) { where.push('status = ?'); params.push(status); }
    if (keyword) { where.push('name LIKE ?'); params.push(`%${keyword}%`); }
    if (shopName) { where.push('shop_name LIKE ?'); params.push(`%${shopName}%`); }
    if (category) { where.push('category = ?'); params.push(category); }
    if (recommended !== undefined && recommended !== '') { where.push('is_recommended = ?'); params.push(boolToInt(recommended)); }
    if (minPrice !== undefined && minPrice !== '') { where.push('price >= ?'); params.push(Number(minPrice)); }
    if (maxPrice !== undefined && maxPrice !== '') { where.push('price <= ?'); params.push(Number(maxPrice)); }
    const whereSql = `WHERE ${where.join(' AND ')}`;
    const total = db.prepare(`SELECT COUNT(*) AS count FROM products ${whereSql}`).get(...params).count;
    const items = db.prepare(`SELECT ${fields} FROM products ${whereSql} ORDER BY sort_order, id DESC LIMIT ? OFFSET ?`).all(...params, pageSize, (page - 1) * pageSize);
    res.json({ ok: true, data: { items, total, page, pageSize } });
  });

  router.post('/', (req, res) => {
    const item = normalizeBody(req.body || {});
    if (!item.name) return res.status(400).json({ ok: false, message: '商品名称必填' });
    if (!['enabled', 'disabled'].includes(item.status)) return res.status(400).json({ ok: false, message: '状态无效' });
    const result = db.prepare(`INSERT INTO products (name, image, price, commission, category, shop_name, shop, stock, status, is_recommended, recommend, sort_order, sort, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(item.name, item.image, item.price, item.commission, item.category, item.shop_name, item.shop_name, item.stock, item.status, item.is_recommended, item.is_recommended, item.sort_order, item.sort_order, item.description);
    res.status(201).json({ ok: true, data: db.prepare(`SELECT ${fields} FROM products WHERE id = ?`).get(result.lastInsertRowid) });
  });

  router.get('/:id', (req, res) => {
    const item = db.prepare(`SELECT ${fields} FROM products WHERE id = ? AND ${activeWhere}`).get(req.params.id);
    if (!item) return res.status(404).json({ ok: false, message: '商品不存在' });
    res.json({ ok: true, data: item });
  });

  router.put('/:id', (req, res) => {
    const old = db.prepare('SELECT * FROM products WHERE id = ? AND deleted_at IS NULL').get(req.params.id);
    if (!old) return res.status(404).json({ ok: false, message: '商品不存在' });
    const item = normalizeBody(req.body || {}, old);
    if (!item.name) return res.status(400).json({ ok: false, message: '商品名称必填' });
    if (!['enabled', 'disabled'].includes(item.status)) return res.status(400).json({ ok: false, message: '状态无效' });
    db.prepare(`UPDATE products SET name=?, image=?, price=?, commission=?, category=?, shop_name=?, shop=?, stock=?, status=?, is_recommended=?, recommend=?, sort_order=?, sort=?, description=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`)
      .run(item.name, item.image, item.price, item.commission, item.category, item.shop_name, item.shop_name, item.stock, item.status, item.is_recommended, item.is_recommended, item.sort_order, item.sort_order, item.description, req.params.id);
    res.json({ ok: true, data: db.prepare(`SELECT ${fields} FROM products WHERE id = ?`).get(req.params.id) });
  });

  router.patch('/:id/status', (req, res) => {
    const { status } = req.body || {};
    if (!['enabled', 'disabled'].includes(status)) return res.status(400).json({ ok: false, message: '状态无效' });
    const result = db.prepare('UPDATE products SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND deleted_at IS NULL').run(status, req.params.id);
    if (!result.changes) return res.status(404).json({ ok: false, message: '商品不存在' });
    res.json({ ok: true });
  });

  router.patch('/:id/recommend', (req, res) => {
    const old = db.prepare('SELECT is_recommended FROM products WHERE id = ? AND deleted_at IS NULL').get(req.params.id);
    if (!old) return res.status(404).json({ ok: false, message: '商品不存在' });
    const next = req.body?.is_recommended === undefined ? (old.is_recommended ? 0 : 1) : boolToInt(req.body.is_recommended);
    db.prepare('UPDATE products SET is_recommended = ?, recommend = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(next, next, req.params.id);
    res.json({ ok: true, data: db.prepare(`SELECT ${fields} FROM products WHERE id = ?`).get(req.params.id) });
  });

  router.delete('/:id', (req, res) => {
    const old = db.prepare('SELECT id FROM products WHERE id = ? AND deleted_at IS NULL').get(req.params.id);
    if (!old) return res.status(404).json({ ok: false, message: '商品不存在' });
    db.prepare("UPDATE products SET deleted_at = CURRENT_TIMESTAMP, status = 'disabled', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(req.params.id);
    res.json({ ok: true });
  });
  return router;
}
