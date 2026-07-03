import { dbPath, getDatabase, hashPassword, initializeDatabase } from '../src/db.js';

const db = getDatabase();
initializeDatabase(db);

const upsertSetting = db.prepare(`
  INSERT INTO settings (key, value) VALUES (?, ?)
  ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
`);
[
  ['site_name', '推广任务平台'],
  ['announcement', '欢迎使用平台，请按规则完成任务'],
  ['customer_service_status', 'online'],
  ['task_enabled', 'true'],
  ['trade_required_balance', '0'],
  ['promotion_wait_seconds', '60'],
  ['default_member_level', 'basic'],
  ['withdraw_time', '09:00-18:00'],
  ['arrival_method', 'bank,digital_rmb,wechat,alipay'],
  ['auto_dispatch_enabled', 'false'],
].forEach((row) => upsertSetting.run(...row));

const adminHash = hashPassword('admin123');
db.prepare(`
  INSERT INTO admin_users (username, password_hash) VALUES (?, ?)
  ON CONFLICT(username) DO UPDATE SET password_hash = excluded.password_hash, updated_at = CURRENT_TIMESTAMP
`).run('admin', adminHash);

const levelStmt = db.prepare(`
  INSERT INTO member_levels (id, name, recharge_amount, min_balance, reward_amount, task_count, commission_rate, sort, sort_order, status)
  VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?, 'enabled')
  ON CONFLICT(id) DO UPDATE SET name=excluded.name, min_balance=excluded.min_balance, commission_rate=excluded.commission_rate, sort_order=excluded.sort_order, status='enabled', updated_at=CURRENT_TIMESTAMP
`);
[
  [1, '普通会员', 0, 0, 3, 0.03, 1, 1],
  [2, '高级会员', 500, 500, 5, 0.05, 2, 2],
  [3, 'VIP会员', 1000, 1000, 8, 0.08, 3, 3],
].forEach((row) => levelStmt.run(...row));

const memberStmt = db.prepare(`
  INSERT INTO members (username, phone, password_hash, nickname, invite_code, balance, credit, level_id, status)
  VALUES (?, ?, ?, ?, ?, ?, ?, 1, 'active')
  ON CONFLICT(phone) DO UPDATE SET password_hash = excluded.password_hash, nickname=excluded.nickname, status = 'active', updated_at = CURRENT_TIMESTAMP
`);
[
  ['测试会员0051', '13541090051', '会员0051', 'INV0051', 1000, 100],
  ['测试会员0001', '13800000001', '会员0001', 'INV0001', 800, 100],
  ['测试会员0002', '13800000002', '会员0002', 'INV0002', 500, 100],
].forEach(([username, phone, nickname, inviteCode, balance, credit]) => memberStmt.run(username, phone, hashPassword('Aa112211'), nickname, inviteCode, balance, credit));

db.prepare('DELETE FROM tasks').run();
db.prepare('DELETE FROM orders').run();
db.prepare(`DELETE FROM products WHERE name LIKE '演示%'`).run();
const productStmt = db.prepare(`
  INSERT INTO products (name, price, commission, category, stock, shop, shop_name, image, recommend, is_recommended, status, sort, sort_order, description, deleted_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
`);
[
  ['演示无线耳机', 129.9, 6.5, '数码', 100, '示例数码店', '/uploads/products/demo-1.png', 1, 'enabled', 1, '高性价比无线耳机'],
  ['演示保温杯', 59.9, 3.0, '家居', 200, '示例家居店', '/uploads/products/demo-2.png', 1, 'enabled', 2, '便携保温杯'],
  ['演示双肩包', 199.0, 9.9, '箱包', 80, '示例箱包店', '/uploads/products/demo-3.png', 0, 'enabled', 3, '日常通勤双肩包'],
  ['演示护眼台灯', 239.0, 12.0, '照明', 60, '示例照明店', '/uploads/products/demo-4.png', 1, 'enabled', 4, '学习办公护眼台灯'],
  ['演示运动水壶', 39.9, 2.0, '运动', 180, '示例运动店', '/uploads/products/demo-5.png', 0, 'enabled', 5, '大容量运动水壶'],
  ['演示蓝牙音箱', 169.0, 8.5, '数码', 90, '示例数码店', '/uploads/products/demo-6.png', 0, 'enabled', 6, '便携蓝牙音箱'],
  ['演示午休抱枕', 49.0, 2.5, '家居', 160, '示例家居店', '/uploads/products/demo-7.png', 0, 'enabled', 7, '办公室午休抱枕'],
  ['演示键盘鼠标套装', 139.0, 7.0, '数码', 70, '示例办公店', '/uploads/products/demo-8.png', 0, 'disabled', 8, '办公键鼠套装'],
  ['演示高端空气净化器', 699.0, 35.0, '家电', 30, '示例家电店', '/uploads/products/demo-9.png', 0, 'enabled', 9, '大空间空气净化器'],
  ['演示智能扫地机器人', 1299.0, 65.0, '家电', 20, '示例家电店', '/uploads/products/demo-10.png', 0, 'enabled', 10, '智能路径规划扫地机器人'],
].forEach(([name, price, commission, category, stock, shop, image, recommend, status, sort, description]) => productStmt.run(name, price, commission, category, stock, shop, shop, image, recommend, recommend, status, sort, sort, description));

db.prepare("DELETE FROM transactions WHERE note LIKE '演示%' OR note IN ('充值申请','提现申请')").run();
db.prepare("DELETE FROM messages WHERE content LIKE '演示%'").run();

const members = db.prepare('SELECT id FROM members ORDER BY id LIMIT 3').all();
const products = db.prepare('SELECT id, price, commission FROM products ORDER BY sort_order LIMIT 3').all();
const taskStmt = db.prepare(`INSERT INTO tasks (member_id, product_id, order_no, amount, commission, status, submit_note) VALUES (?, ?, ?, ?, ?, ?, ?)`);
const orderStmt = db.prepare(`INSERT INTO orders (member_id, product_id, task_id, order_no, amount, commission, status) VALUES (?, ?, ?, ?, ?, ?, ?)`);
['assigned', 'submitted', 'approved'].forEach((status, index) => {
  const orderNo = `DEMO-TASK-${index + 1}`;
  const task = taskStmt.run(members[index].id, products[index].id, orderNo, products[index].price, products[index].commission, status, index ? '演示提交备注' : '');
  orderStmt.run(members[index].id, products[index].id, task.lastInsertRowid, orderNo, products[index].price, products[index].commission, status);
});
const txStmt = db.prepare(`INSERT INTO transactions (member_id, type, amount, status, note, related_id) VALUES (?, ?, ?, ?, ?, ?)`);
txStmt.run(members[0].id, 'recharge', 300, 'pending', '演示充值申请', null);
txStmt.run(members[1].id, 'withdraw', 100, 'approved', '演示提现申请', null);
txStmt.run(members[2].id, 'commission', 12, 'approved', '演示任务佣金', 3);
const msgStmt = db.prepare(`INSERT INTO messages (member_id, sender_type, content, is_read) VALUES (?, ?, ?, ?)`);
msgStmt.run(members[0].id, 'member', '演示会员咨询充值到账时间', 0);
msgStmt.run(members[0].id, 'admin', '演示客服回复：请耐心等待审核。', 0);
msgStmt.run(members[1].id, 'member', '演示会员咨询任务提交方式', 1);


const bannerSeed = db.prepare(`
  INSERT INTO banners (title, image, link, sort_order, status)
  VALUES (?, ?, ?, ?, 'enabled')
`);
db.prepare('DELETE FROM banners').run();
[
  ['新人福利', '/uploads/banners/banner-1.png', '/pages/help', 1],
  ['任务规则', '/uploads/banners/banner-2.png', '/pages/rules', 2],
  ['平台介绍', '/uploads/banners/banner-3.png', '/pages/about', 3],
].forEach((row) => bannerSeed.run(...row));

db.prepare('DELETE FROM popup_reads').run();
db.prepare('DELETE FROM popups').run();
const popupSeed = db.prepare(`INSERT INTO popups (title, content, image, target, status, start_at, end_at) VALUES (?, ?, ?, ?, 'enabled', ?, ?)`);
popupSeed.run('欢迎回来', '请认真阅读平台规则后再开始推广。', '', 'home', '', '');
popupSeed.run('安全提醒', '请勿向任何人泄露账号密码和验证码。', '', 'home', '', '');

const pageSeed = db.prepare(`
  INSERT INTO text_pages (slug, title, content, status)
  VALUES (?, ?, ?, 'enabled')
  ON CONFLICT(slug) DO UPDATE SET title=excluded.title, content=excluded.content, status='enabled', updated_at=CURRENT_TIMESTAMP
`);
[
  ['about', '关于我们', '这里是平台介绍文本，可在后台文本管理中编辑。'],
  ['rules', '平台规则', '请按照任务要求完成推广，遵守平台规则。'],
  ['help', '帮助中心', '如遇问题请联系在线客服或查看常见问题说明。'],
].forEach((row) => pageSeed.run(...row));

console.log(`SQLite database initialized and seeded at ${dbPath}`);
db.close();
