# 线上演示部署指南（Render / Railway）

本项目适合部署到 Render 或 Railway 的 Node.js Web Service：前端由 `npm run build` 生成到 `client/dist`，生产启动时由 Express 同域托管静态页面、`/api` 接口和 Socket.IO。

## 部署前检查

在本地或平台构建环境中按顺序确认：

```bash
npm install
npm run seed
npm run build
npm run start
```

启动成功后，同一个服务域名可访问：

- 前台首页：`https://你的演示域名/`
- 前台登录页：`https://你的演示域名/login`
- 后台登录页：`https://你的演示域名/admin/login`
- 健康检查：`https://你的演示域名/api/health`

## 环境变量

| 变量 | 示例 | 说明 |
| --- | --- | --- |
| `NODE_ENV` | `production` | 生产环境标识。 |
| `PORT` | Render 可填 `10000`，Railway 可不填或填平台分配值 | 后端监听端口，代码会读取环境变量。 |
| `DATABASE_PATH` | `database/app.sqlite` | SQLite 文件路径；也可填写持久磁盘路径，例如 `/data/app.sqlite`。 |
| `CLIENT_ORIGIN` | `https://你的演示域名` | 允许浏览器访问 API 和 Socket.IO 的前端来源；多个域名用英文逗号分隔。 |
| `JWT_SECRET` | 平台生成的随机长字符串 | 登录令牌签名密钥，不能使用示例值，不能提交到 Git。 |
| `VITE_API_BASE_URL` | `/api` | 前端构建时使用的 API 前缀；同域部署使用 `/api`。 |

## Render 部署步骤

1. 将当前分支推送到 Git 仓库。
2. 在 Render 创建 **New Web Service**，连接该仓库。
3. Runtime 选择 **Node**。
4. Build Command 填写：

   ```bash
   npm install && npm run build
   ```

5. Start Command 填写：

   ```bash
   npm run seed && npm run start
   ```

6. Environment Variables 填写上表变量。首次创建时还不知道 Render 域名，可以先填写 Render 生成后的域名，再重新部署一次；`CLIENT_ORIGIN` 必须与最终访问域名一致。
7. 如需更稳定保存 SQLite，在 Render 添加 Persistent Disk，并将 `DATABASE_PATH` 改为磁盘内路径，例如 `/data/app.sqlite`。
8. 部署完成后访问 Render 提供的服务域名：
   - 前台：`https://你的-render域名/`
   - 后台：`https://你的-render域名/admin/login`
   - 健康检查：`https://你的-render域名/api/health`

项目已提供 `render.yaml`，也可以在 Render 使用 Blueprint 导入；导入后仍需要确认 `CLIENT_ORIGIN` 和 `JWT_SECRET`。

## Railway 部署步骤

1. 将当前分支推送到 Git 仓库。
2. 在 Railway 创建项目并选择 **Deploy from GitHub repo**。
3. Railway/Nixpacks 会识别 Node 项目；项目也提供 `railway.json`。
4. Build Command 填写：

   ```bash
   npm install && npm run build
   ```

5. Start Command 填写：

   ```bash
   npm run seed && npm run start
   ```

6. Variables 填写上表变量。Railway 通常会注入 `PORT`，如手动填写需与平台要求一致。
7. 生成公开域名后，把 `CLIENT_ORIGIN` 设置为该公开域名并重新部署。
8. 如需持久化 SQLite，请挂载 Railway Volume，并将 `DATABASE_PATH` 指向 Volume 路径，例如 `/data/app.sqlite`。
9. 部署完成后访问 Railway 提供的服务域名：
   - 前台：`https://你的-railway域名/`
   - 后台：`https://你的-railway域名/admin/login`
   - 健康检查：`https://你的-railway域名/api/health`

## 如何初始化 seed 数据

演示数据通过以下命令写入 SQLite：

```bash
npm run seed
```

为了让首次部署自动具备演示账号，Render/Railway 的 Start Command 使用：

```bash
npm run seed && npm run start
```

如果已经正式使用并产生真实数据，继续运行 seed 会补齐或重置部分演示数据；正式环境应先备份数据库，再决定是否执行。

## 测试账号

后台：

- 账号：`admin`
- 密码：`admin123`

前台：

- 手机号：`13541090051`
- 密码：`Aa112211`

上线演示完成后请修改后台默认密码，并保管好 `JWT_SECRET`。

## SQLite 在免费平台上的注意事项

- 免费平台的默认文件系统可能是临时磁盘，服务重建、迁移或休眠恢复后，`database/app.sqlite` 可能丢失。
- 需要长期保留数据时，必须使用 Render Persistent Disk 或 Railway Volume，并把 `DATABASE_PATH` 设置到持久磁盘路径。
- SQLite 适合低并发演示和小规模验证，不适合高并发生产场景。
- 不要把真实数据库文件提交到 Git；部署前后应定期备份 SQLite 文件。
