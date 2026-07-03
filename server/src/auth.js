import crypto from 'node:crypto';
import { verifyPassword } from './db.js';

const sessions = new Map();

export function publicUser(user, role) {
  return role === 'admin'
    ? { id: user.id, username: user.username, role: 'admin' }
    : { id: user.id, username: user.username, phone: user.phone, nickname: user.nickname, balance: user.balance, total_commission: user.total_commission, credit: user.credit, role: 'member' };
}

export function readBearer(req) {
  const header = req.get('authorization') || '';
  return header.startsWith('Bearer ') ? header.slice(7) : '';
}

export function createSession(role, user) {
  const sessionSecret = process.env.JWT_SECRET || process.env.TOKEN_SECRET || '';
  const randomToken = crypto.randomBytes(32).toString('hex');
  const token = sessionSecret
    ? crypto.createHmac('sha256', sessionSecret).update(randomToken).digest('hex')
    : randomToken;
  sessions.set(token, { role, userId: user.id, createdAt: Date.now() });
  return token;
}

export function getCurrentUser(req, db) {
  const token = readBearer(req);
  const session = sessions.get(token);
  if (!session) return null;
  const table = session.role === 'admin' ? 'admin_users' : 'members';
  const user = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(session.userId);
  return user ? { token, session, user } : null;
}

export function clearSession(req) {
  const token = readBearer(req);
  if (token) sessions.delete(token);
}

export function login(db, table, role, identityField) {
  return (req, res) => {
    const { username, phone, password } = req.body || {};
    const identity = role === 'admin' ? username : phone;
    if (!identity || !password) return res.status(400).json({ ok: false, message: '请输入账号和密码' });
    const user = db.prepare(`SELECT * FROM ${table} WHERE ${identityField} = ?`).get(identity);
    if (!user || !verifyPassword(password, user.password_hash) || user.status === 'disabled') {
      return res.status(401).json({ ok: false, message: '账号或密码错误' });
    }
    const token = createSession(role, user);
    return res.json({ ok: true, token, user: publicUser(user, role) });
  };
}
