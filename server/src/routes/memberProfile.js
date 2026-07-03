import express from 'express';
import { publicUser } from '../auth.js';
import { requireRole } from './helpers.js';

export function createMemberProfileRouter(db) {
  const router = express.Router();
  router.use(requireRole('member'));

  router.get('/profile', (req, res) => {
    res.json({ ok: true, data: publicUser(req.currentUser.user, 'member') });
  });

  router.get('/home', (req, res) => {
    const settings = Object.fromEntries(db.prepare('SELECT key, value FROM settings').all().map((row) => [row.key, row.value]));
    const currentTask = db.prepare(`
      SELECT t.*, p.name product_name, p.image product_image, p.price product_price, p.shop product_shop
      FROM tasks t
      LEFT JOIN products p ON p.id=t.product_id
      WHERE t.member_id=? AND t.status IN ('assigned','submitted')
      ORDER BY t.id DESC LIMIT 1
    `).get(req.currentUser.user.id);
    res.json({ ok: true, data: { user: publicUser(req.currentUser.user, 'member'), settings, currentTask } });
  });

  return router;
}
