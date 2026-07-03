import express from 'express';

export function createProductsRouter(db) {
  const router = express.Router();
  router.get('/', (_req, res) => {
    const products = db.prepare(`SELECT id, name, price, commission, category, shop_name, shop_name AS shop, image, is_recommended, is_recommended AS recommend, status, sort_order, description
      FROM products WHERE status = 'enabled' AND deleted_at IS NULL ORDER BY sort_order, id`).all();
    res.json({ ok: true, data: products });
  });
  return router;
}
