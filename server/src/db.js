import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '../..');
const dbPath = process.env.DATABASE_PATH
  ? path.resolve(projectRoot, process.env.DATABASE_PATH)
  : path.resolve(projectRoot, 'database/app.sqlite');

export function getDatabase() {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  return new DatabaseSync(dbPath);
}

function ensureColumns(db, table, columns) {
  const existing = new Set(db.prepare(`PRAGMA table_info(${table})`).all().map((column) => column.name));
  columns.forEach(({ name, definition }) => {
    if (!existing.has(name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${definition}`);
  });
}

export function initializeDatabase(db) {
  db.exec(`
CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS member_levels (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  recharge_amount REAL NOT NULL DEFAULT 0,
  reward_amount REAL NOT NULL DEFAULT 0,
  task_count INTEGER NOT NULL DEFAULT 0,
  commission_rate REAL NOT NULL DEFAULT 0,
  sort INTEGER NOT NULL DEFAULT 0,
  min_balance REAL NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'enabled',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  nickname TEXT NOT NULL DEFAULT '',
  invite_code TEXT NOT NULL DEFAULT '',
  balance REAL NOT NULL DEFAULT 0,
  frozen_balance REAL NOT NULL DEFAULT 0,
  total_commission REAL NOT NULL DEFAULT 0,
  credit INTEGER NOT NULL DEFAULT 100,
  real_name TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT '',
  credit_score INTEGER NOT NULL DEFAULT 100,
  withdraw_info TEXT NOT NULL DEFAULT '',
  level_id INTEGER,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (level_id) REFERENCES member_levels(id)
);
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  price REAL NOT NULL DEFAULT 0,
  commission REAL NOT NULL DEFAULT 0,
  category TEXT NOT NULL DEFAULT '',
  stock INTEGER NOT NULL DEFAULT 0,
  shop TEXT NOT NULL DEFAULT '',
  shop_name TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  recommend INTEGER NOT NULL DEFAULT 0,
  is_recommended INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'enabled',
  sort INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  description TEXT NOT NULL DEFAULT '',
  deleted_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  order_no TEXT NOT NULL UNIQUE,
  amount REAL NOT NULL DEFAULT 0,
  commission REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  submit_note TEXT,
  submitted_at TEXT,
  reviewed_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (member_id) REFERENCES members(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  task_id INTEGER,
  order_no TEXT NOT NULL UNIQUE,
  amount REAL NOT NULL DEFAULT 0,
  commission REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL,
  type TEXT NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  note TEXT,
  related_id INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at TEXT,
  review_note TEXT,
  payment_info TEXT,
  balance_before REAL,
  balance_after REAL
);
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL,
  sender_type TEXT NOT NULL,
  content TEXT NOT NULL,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL UNIQUE,
  value TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS banners (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  image TEXT NOT NULL,
  link TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'enabled',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS popups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  image TEXT NOT NULL DEFAULT '',
  target TEXT NOT NULL DEFAULT 'home',
  status TEXT NOT NULL DEFAULT 'enabled',
  start_at TEXT,
  end_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS popup_reads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  popup_id INTEGER NOT NULL,
  member_id INTEGER NOT NULL,
  read_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(popup_id, member_id),
  FOREIGN KEY (popup_id) REFERENCES popups(id),
  FOREIGN KEY (member_id) REFERENCES members(id)
);
CREATE TABLE IF NOT EXISTS text_pages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'enabled',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`);
  ensureColumns(db, 'member_levels', [
    { name: 'min_balance', definition: 'REAL NOT NULL DEFAULT 0' },
    { name: 'sort_order', definition: 'INTEGER NOT NULL DEFAULT 0' },
  ]);
  db.exec('UPDATE member_levels SET min_balance = recharge_amount WHERE min_balance = 0 AND recharge_amount > 0');
  db.exec('UPDATE member_levels SET sort_order = sort WHERE sort_order = 0 AND sort > 0');
  ensureColumns(db, 'members', [
    { name: 'nickname', definition: "TEXT NOT NULL DEFAULT ''" },
    { name: 'invite_code', definition: "TEXT NOT NULL DEFAULT ''" },
    { name: 'frozen_balance', definition: 'REAL NOT NULL DEFAULT 0' },
    { name: 'total_commission', definition: 'REAL NOT NULL DEFAULT 0' },
    { name: 'real_name', definition: "TEXT NOT NULL DEFAULT ''" },
    { name: 'remark', definition: "TEXT NOT NULL DEFAULT ''" },
    { name: 'credit_score', definition: 'INTEGER NOT NULL DEFAULT 100' },
    { name: 'withdraw_info', definition: "TEXT NOT NULL DEFAULT ''" },
  ]);
  ensureColumns(db, 'products', [
    { name: 'commission', definition: 'REAL NOT NULL DEFAULT 0' },
    { name: 'category', definition: "TEXT NOT NULL DEFAULT ''" },
    { name: 'stock', definition: 'INTEGER NOT NULL DEFAULT 0' },
    { name: 'sort_order', definition: 'INTEGER NOT NULL DEFAULT 0' },
    { name: 'shop_name', definition: "TEXT NOT NULL DEFAULT ''" },
    { name: 'is_recommended', definition: 'INTEGER NOT NULL DEFAULT 0' },
    { name: 'description', definition: "TEXT NOT NULL DEFAULT ''" },
    { name: 'deleted_at', definition: 'TEXT' },
  ]);
  db.exec("UPDATE products SET shop_name = shop WHERE (shop_name IS NULL OR shop_name = '') AND shop IS NOT NULL");
  db.exec('UPDATE products SET is_recommended = recommend WHERE is_recommended = 0 AND recommend = 1');
  ensureColumns(db, 'transactions', [
    { name: 'reviewed_at', definition: 'TEXT' },
    { name: 'review_note', definition: 'TEXT' },
    { name: 'payment_info', definition: 'TEXT' },
    { name: 'balance_before', definition: 'REAL' },
    { name: 'balance_after', definition: 'REAL' },
  ]);
}

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
  return `pbkdf2$${salt}$${hash}`;
}

export function verifyPassword(password, storedHash) {
  const [method, salt, hash] = String(storedHash || '').split('$');
  if (method !== 'pbkdf2' || !salt || !hash) return false;
  const candidate = hashPassword(password, salt).split('$')[2];
  return crypto.timingSafeEqual(Buffer.from(candidate, 'hex'), Buffer.from(hash, 'hex'));
}

export { dbPath };
