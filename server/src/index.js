import http from 'node:http';
import dotenv from 'dotenv';
import { Server } from 'socket.io';
import { createApp } from './app.js';
import { getCurrentUser } from './auth.js';

dotenv.config();

const port = Number(process.env.PORT || 3000);
const clientOrigin = process.env.CLIENT_ORIGIN || process.env.CLIENT_URL || '';
const allowedOrigins = clientOrigin.split(',').map((origin) => origin.trim()).filter(Boolean);
const httpServer = http.createServer();
const io = new Server(httpServer, { cors: { origin: allowedOrigins.length ? allowedOrigins : false, credentials: true } });
const app = createApp(io);
httpServer.on('request', app);

io.use((socket, next) => {
  const token = socket.handshake.auth?.token || socket.handshake.query?.token;
  const req = { get: (name) => (String(name).toLowerCase() === 'authorization' && token ? `Bearer ${token}` : '') };
  const currentUser = getCurrentUser(req, app.locals.db);
  if (!currentUser) return next(new Error('未登录'));
  socket.currentUser = currentUser;
  next();
});

io.on('connection', (socket) => {
  const { session, user } = socket.currentUser;
  if (session.role === 'admin') socket.join('admin');
  if (session.role === 'member') socket.join(`member:${user.id}`);
  socket.emit('connected', { ok: true, role: session.role, userId: user.id, message: 'Socket.IO 已连接' });
});

httpServer.listen(port, () => {
  console.log(`API server listening on port ${port}`);
});
