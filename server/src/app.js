import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import { getDatabase, initializeDatabase } from './db.js';
import { attachCurrentUser } from './middleware/auth.js';
import { createAuthRouter } from './routes/auth.js';
import { createHealthRouter } from './routes/health.js';
import { createProductsRouter } from './routes/products.js';
import { createAdminMembersRouter } from './routes/adminMembers.js';
import { createAdminMemberLevelsRouter } from './routes/adminMemberLevels.js';
import { createAdminProductsRouter } from './routes/adminProducts.js';
import { createAdminTasksRouter } from './routes/adminTasks.js';
import { createAdminFinanceRouter } from './routes/adminFinance.js';
import { createAdminMessagesRouter } from './routes/adminMessages.js';
import { createAdminDashboardRouter } from './routes/adminDashboard.js';
import { createMemberTasksRouter } from './routes/memberTasks.js';
import { createMemberFinanceRouter } from './routes/memberFinance.js';
import { createMemberMessagesRouter } from './routes/memberMessages.js';
import { createMemberProfileRouter } from './routes/memberProfile.js';
import { createSettingsRouter } from './routes/settings.js';
import { createAdminContentRouter, createAppContentRouter } from './routes/content.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '../..');

export function createApp(io) {
  const clientOrigin = process.env.CLIENT_ORIGIN || process.env.CLIENT_URL || '';
  const allowedOrigins = clientOrigin.split(',').map((origin) => origin.trim()).filter(Boolean);
  const clientDistPath = path.join(projectRoot, 'client/dist');
  const db = getDatabase();
  initializeDatabase(db);

  const app = express();
  app.locals.db = db;
  app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : false, credentials: true }));
  app.use(express.json());
  app.use('/uploads', express.static(path.join(projectRoot, 'public/uploads')));
  app.use(express.static(clientDistPath));

  const apiRouter = express.Router();
  apiRouter.use(attachCurrentUser(db));
  apiRouter.use('/health', createHealthRouter());
  apiRouter.use('/auth', createAuthRouter(db));
  apiRouter.use('/products', createProductsRouter(db));
  apiRouter.use(createSettingsRouter(db));
  apiRouter.use('/admin/dashboard', createAdminDashboardRouter(db));
  apiRouter.use('/admin/member-levels', createAdminMemberLevelsRouter(db));
  apiRouter.use('/admin/members', createAdminMembersRouter(db));
  apiRouter.use('/admin/products', createAdminProductsRouter(db));
  apiRouter.use('/admin/tasks', createAdminTasksRouter(db));
  apiRouter.use('/admin', createAdminFinanceRouter(db));
  apiRouter.use('/admin/messages', createAdminMessagesRouter(db, io));
  apiRouter.use('/admin', createAdminContentRouter(db));
  apiRouter.use('/member/tasks', createMemberTasksRouter(db));
  apiRouter.use('/member', createMemberFinanceRouter(db));
  apiRouter.use('/member/messages', createMemberMessagesRouter(db, io));
  apiRouter.use('/member', createMemberProfileRouter(db));
  apiRouter.use('/app', createAppContentRouter(db));
  apiRouter.use('/app', createMemberProfileRouter(db));

  app.use('/api', apiRouter);
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next();
    const indexPath = path.join(clientDistPath, 'index.html');
    return res.sendFile(indexPath, (error) => {
      if (error) next();
    });
  });
  app.use((_req, res) => res.status(404).json({ ok: false, message: 'Not found' }));

  return app;
}
