import express from 'express';
import { clearSession, login, publicUser } from '../auth.js';

export function createAuthRouter(db) {
  const router = express.Router();

  router.post('/admin/login', login(db, 'admin_users', 'admin', 'username'));
  router.post('/member/login', login(db, 'members', 'member', 'phone'));
  router.post('/logout', (req, res) => {
    clearSession(req);
    res.json({ ok: true });
  });
  router.get('/me', (req, res) => {
    if (!req.currentUser) return res.status(401).json({ ok: false, message: '未登录' });
    return res.json({ ok: true, user: publicUser(req.currentUser.user, req.currentUser.session.role) });
  });

  return router;
}
