import express from 'express';
import { requireRole } from './helpers.js';

const messageSelect = `
  SELECT msg.*, m.phone AS member_phone, m.nickname AS member_nickname
  FROM messages msg
  LEFT JOIN members m ON m.id = msg.member_id
`;

export function createAdminMessagesRouter(db, io) {
  const router = express.Router();
  router.use(requireRole('admin'));

  router.get('/', (req, res) => {
    const search = String(req.query.search || '').trim();
    const params = [];
    let memberFilter = '';
    if (search) {
      memberFilter = 'WHERE m.phone LIKE ? OR m.nickname LIKE ? OR m.username LIKE ?';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    const data = db.prepare(`
      SELECT
        m.id AS member_id,
        m.phone AS member_phone,
        m.nickname AS member_nickname,
        m.username AS member_username,
        last_msg.content AS last_content,
        last_msg.sender_type AS last_sender_type,
        last_msg.created_at AS last_message_time,
        COALESCE(unread.unread_count, 0) AS unread_count
      FROM members m
      JOIN (
        SELECT member_id, MAX(id) AS last_id FROM messages GROUP BY member_id
      ) lm ON lm.member_id = m.id
      JOIN messages last_msg ON last_msg.id = lm.last_id
      LEFT JOIN (
        SELECT member_id, COUNT(*) AS unread_count
        FROM messages
        WHERE sender_type = 'member' AND is_read = 0
        GROUP BY member_id
      ) unread ON unread.member_id = m.id
      ${memberFilter}
      ORDER BY last_msg.created_at DESC, last_msg.id DESC
    `).all(...params);
    res.json({ ok: true, data });
  });

  router.get('/:memberId', (req, res) => {
    const memberId = Number(req.params.memberId);
    const member = db.prepare('SELECT id, phone, nickname, username FROM members WHERE id = ?').get(memberId);
    if (!member) return res.status(404).json({ ok: false, message: '会员不存在' });
    const messages = db.prepare(`${messageSelect} WHERE msg.member_id = ? ORDER BY msg.created_at ASC, msg.id ASC`).all(memberId);
    res.json({ ok: true, data: { member, messages } });
  });

  router.post('/reply', (req, res) => {
    const memberId = Number(req.body?.member_id ?? req.body?.memberId);
    const content = String(req.body?.content || '').trim();
    if (!memberId || !content) return res.status(400).json({ ok: false, message: '会员和内容必填' });
    if (content.length > 1000) return res.status(400).json({ ok: false, message: '内容不能超过 1000 字' });
    const member = db.prepare('SELECT id FROM members WHERE id = ?').get(memberId);
    if (!member) return res.status(404).json({ ok: false, message: '会员不存在' });

    const result = db.prepare(`INSERT INTO messages (member_id, sender_type, content, is_read) VALUES (?, 'admin', ?, 0)`).run(memberId, content);
    const message = db.prepare(`${messageSelect} WHERE msg.id = ?`).get(result.lastInsertRowid);
    io?.to(`member:${memberId}`).emit('new_admin_reply', message);
    res.status(201).json({ ok: true, data: message });
  });

  router.patch('/:memberId/read', (req, res) => {
    const memberId = Number(req.params.memberId);
    const result = db.prepare("UPDATE messages SET is_read = 1 WHERE member_id = ? AND sender_type = 'member' AND is_read = 0").run(memberId);
    res.json({ ok: true, data: { changed: result.changes } });
  });

  return router;
}
