import express from 'express';
import { requireRole } from './helpers.js';

const messageSelect = `
  SELECT msg.*, m.phone AS member_phone, m.nickname AS member_nickname
  FROM messages msg
  LEFT JOIN members m ON m.id = msg.member_id
`;

export function createMemberMessagesRouter(db, io) {
  const router = express.Router();
  router.use(requireRole('member'));

  router.get('/', (req, res) => {
    const data = db.prepare(`${messageSelect} WHERE msg.member_id = ? ORDER BY msg.created_at ASC, msg.id ASC`).all(req.currentUser.user.id);
    res.json({ ok: true, data });
  });

  router.post('/', (req, res) => {
    const content = String(req.body?.content || '').trim();
    if (!content) return res.status(400).json({ ok: false, message: '内容必填' });
    if (content.length > 1000) return res.status(400).json({ ok: false, message: '内容不能超过 1000 字' });

    const result = db.prepare(`INSERT INTO messages (member_id, sender_type, content, is_read) VALUES (?, 'member', ?, 0)`).run(req.currentUser.user.id, content);
    const message = db.prepare(`${messageSelect} WHERE msg.id = ?`).get(result.lastInsertRowid);
    io?.to('admin').emit('new_member_message', message);
    res.status(201).json({ ok: true, data: message });
  });

  return router;
}
