# 演示检查清单

本文用于快速启动并检查当前演示站，重点确认前台、后台、API、SQLite 数据和 Socket.IO 基础连接可用；不访问任何目标站。

## 启动和访问地址

在项目根目录执行：

```bash
npm install
npm run seed
npm run dev
```

默认访问地址：

- 前台：<http://localhost:5173>
- 后台：<http://localhost:5173/admin/login>
- 后端健康检查：<http://localhost:3000/api/health>

测试账号：

- 后台：`admin / admin123`
- 前台：`13541090051 / Aa112211`

## 1. 前台登录

1. 打开 <http://localhost:5173/login>。
2. 输入手机号 `13541090051` 和密码 `Aa112211`。
3. 登录成功后进入首页，也可手动访问 <http://localhost:5173/home>。

## 2. 后台登录

1. 打开 <http://localhost:5173/admin/login>。
2. 输入账号 `admin` 和密码 `admin123`。
3. 登录成功后进入后台首页，也可手动访问 <http://localhost:5173/admin/dashboard>。

## 3. 商品管理

1. 登录后台。
2. 打开商品管理：<http://localhost:5173/admin/products>。
3. 确认商品列表正常展示。
4. 新增或编辑一个演示商品，保存后确认列表数据更新。

## 4. 会员管理

1. 登录后台。
2. 打开会员管理：<http://localhost:5173/admin/members>。
3. 确认会员列表正常展示，并能看到前台测试账号 `13541090051`。
4. 查看会员余额、状态等基础信息是否正常。

## 5. 手动派单

1. 登录后台。
2. 进入任务管理：<http://localhost:5173/admin/tasks>。
3. 点击「手动派单」。
4. 选择前台测试会员和一个启用商品。
5. 确认任务金额、佣金和初始状态，点击「提交派单」。
6. 在任务列表中确认新增任务出现，状态通常为「已派单」。

## 6. 前台开始推广

1. 登录前台。
2. 进入首页：<http://localhost:5173/home>。
3. 点击首页中的「开始推广」入口。
4. 如果已有后台手动派单，进入「我的任务」查看待处理任务。
5. 如页面提示暂无任务，可先按上一节在后台手动派单。

## 7. 前台提交任务

1. 登录前台。
2. 进入我的任务：<http://localhost:5173/tasks>。
3. 打开一个状态为「已派单」的任务详情。
4. 填写提交说明，例如：`演示任务已完成`。
5. 点击「提交任务」。
6. 确认任务状态变为「已提交」或按钮显示「等待审核」。

## 8. 后台审核任务

1. 登录后台。
2. 进入任务管理：<http://localhost:5173/admin/tasks>。
3. 找到前台刚提交的任务。
4. 点击「审核通过」或选择状态为「已完成」。
5. 返回前台任务详情，刷新后确认任务状态变更。

## 9. 充值提现

### 前台提交充值

1. 登录前台。
2. 打开充值页：<http://localhost:5173/recharge>。
3. 输入金额和必要说明后提交。
4. 到后台充值审核查看记录：<http://localhost:5173/admin/recharges>。

### 前台提交提现

1. 登录前台。
2. 打开提现页：<http://localhost:5173/withdraw>。
3. 输入金额和收款信息后提交。
4. 到后台提现审核查看记录：<http://localhost:5173/admin/withdraws>。

### 查看资金记录

- 前台资金记录：<http://localhost:5173/wallet>
- 后台充值审核：<http://localhost:5173/admin/recharges>
- 后台提现审核：<http://localhost:5173/admin/withdraws>

## 10. 在线客服

1. 登录前台。
2. 打开在线客服：<http://localhost:5173/customer-service>。
3. 发送一条演示消息。
4. 登录后台，打开客服消息：<http://localhost:5173/admin/messages>。
5. 查看消息列表并回复。
6. 回到前台在线客服页面，确认可以看到后台回复。

## 11. 系统设置

1. 登录后台。
2. 打开系统设置：<http://localhost:5173/admin/settings>。
3. 检查公告、客服状态、自动抢单等配置项是否能正常展示。
4. 修改一个演示配置并保存。
5. 刷新页面确认配置仍然存在。

## 常见问题和排查方式

### 端口被占用

- 前端默认端口：`5173`
- 后端默认端口：`3000`

如端口被占用，请停止占用端口的进程，或在 `.env` 中修改后端 `PORT`。

### 数据库没有演示账号或演示数据

重新运行：

```bash
npm run seed
```

运行后会初始化 SQLite 数据库，并写入管理员、会员、商品、任务、资金流水、客服消息和系统设置。

### API 请求失败

1. 确认 `npm run dev` 已启动后端。
2. 打开 <http://localhost:3000/api/health> 检查 API 是否可访问。
3. 检查 `.env` 中的 `CLIENT_ORIGIN` 是否包含前端地址 `http://localhost:5173`。

### Socket.IO 报错

1. 确认后端服务正常运行。
2. 确认登录后再进入需要实时通信的页面。
3. 如果使用 Nginx，确认 `/socket.io/` 已配置 WebSocket Upgrade 代理。

### 前台或后台空白

1. 先运行 `npm run build` 检查前端 TypeScript 和 Vite 构建是否通过。
2. 清理浏览器缓存后重试。
3. 打开浏览器开发者工具查看是否有 API 地址或登录 token 相关错误。
