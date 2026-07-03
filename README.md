# My App

## 一、项目说明

My App 是一个前后端分离的任务平台示例项目，包含前台会员端、后台管理端、Express API、Socket.IO 实时通信和 SQLite 数据库。当前部署方案适用于普通 VPS、宝塔面板、Ubuntu 服务器，也支持用 Nginx 代理前端静态文件和后端 API。

> 安全提醒：上线后必须修改后台默认密码，必须修改 `JWT_SECRET`，不要提交真实 `.env`，并定期备份 SQLite 数据库。

## 二、技术栈

- 前端：React + Vite + TypeScript + Tailwind CSS
- 后端：Node.js + Express + Socket.IO
- 数据库：SQLite
- 包管理：npm workspaces
- 生产进程管理：PM2

## 三、环境变量

首次部署前复制环境变量模板：

```bash
cp .env.example .env
```

必须检查这些变量：

```env
NODE_ENV=production
PORT=3000
DATABASE_PATH=database/app.sqlite
JWT_SECRET=generate-a-long-random-secret
CLIENT_ORIGIN=https://example.com
VITE_API_BASE_URL=/api
```

说明：

- `NODE_ENV`：生产环境填写 `production`。
- `PORT`：后端监听端口，可按服务器需要修改，例如 `3000`、`3001`。
- `DATABASE_PATH`：SQLite 数据库文件路径，默认 `database/app.sqlite`，相对项目根目录解析。
- `JWT_SECRET`：登录令牌签名密钥，生产环境必须改成足够长的随机字符串，不要使用模板值。
- `CLIENT_ORIGIN`：允许访问 API 的前端域名，生产环境填写实际域名，例如 `https://example.com`。多个域名用英文逗号分隔。
- `VITE_API_BASE_URL`：前端构建时使用的 API 地址；同域名部署推荐 `/api`。

## 四、本地启动

本地开发使用 Vite 开发服务器和 Express API：

```bash
npm install
npm run seed
npm run dev
```

本地默认地址：

- 前台地址：<http://127.0.0.1:5173>
- 前台登录页：<http://127.0.0.1:5173/login>
- 后台地址：<http://127.0.0.1:5173/admin/login>
- API 健康检查：<http://127.0.0.1:3000/api/health>

## 五、生产构建与启动

生产部署前按顺序执行：

```bash
npm install
npm run seed
npm run build
npm run start
```

命令说明：

- `npm run dev`：本地开发，同时启动 Vite 前端和 Express/Socket.IO 后端。
- `npm run build`：构建前端静态文件，输出到 `client/dist`。
- `npm run start`：生产环境启动后端，后端会提供 `/api` 接口并可直接托管 `client/dist` 静态文件。
- `npm run seed`：初始化 SQLite 数据库和默认演示数据。

生产默认访问地址：

- 前台地址：`http://服务器IP或域名/`
- 后台地址：`http://服务器IP或域名/admin/login`
- 后端健康检查：`http://服务器IP或域名/api/health`


## 六、线上演示部署（Render / Railway）

当前项目可以部署到 Render 或 Railway 的 Node.js Web Service。生产构建后，Express 会托管 `client/dist`，因此前台、后台、`/api` 和 Socket.IO 可以共用同一个演示域名。详细步骤见 [`docs/online-demo-deploy.md`](docs/online-demo-deploy.md)。

平台配置建议：

- Build Command：`npm install && npm run build`
- Start Command：`npm run seed && npm run start`
- 前台访问：`https://你的演示域名/`
- 后台访问：`https://你的演示域名/admin/login`
- 健康检查：`https://你的演示域名/api/health`

必须填写环境变量：

```env
NODE_ENV=production
PORT=平台分配或要求的端口
DATABASE_PATH=database/app.sqlite
CLIENT_ORIGIN=https://你的演示域名
JWT_SECRET=使用平台生成的随机长字符串
VITE_API_BASE_URL=/api
```

SQLite 免费平台注意事项：默认文件系统可能不是持久存储。需要保留演示数据时，请使用 Render Persistent Disk 或 Railway Volume，并把 `DATABASE_PATH` 指向持久磁盘路径，例如 `/data/app.sqlite`。

## 七、SQLite 数据库路径与持久化

默认数据库路径：

```text
database/app.sqlite
```

路径由 `.env` 的 `DATABASE_PATH` 控制，并相对项目根目录解析。只要服务器上的项目目录和 `database/app.sqlite` 文件不被删除，执行 `npm run start` 或 PM2 重启不会清空数据库。`npm run seed` 会写入或补齐演示数据，生产环境正式使用后不要随意重置数据库文件。

建议备份：

```bash
mkdir -p backups
cp database/app.sqlite backups/app-$(date +%F-%H%M%S).sqlite
```

`.gitignore` 已忽略真实 SQLite 数据库和运行时文件，不要提交生产数据库。

## 八、默认测试账号

后台：

- 账号：`admin`
- 密码：`admin123`

前台：

- 手机号：`13541090051`
- 密码：`Aa112211`

上线后请立即修改默认账号密码，尤其是后台管理员密码。

## 九、PM2 常驻运行

项目提供 `ecosystem.config.cjs`。安装 PM2：

```bash
npm install -g pm2
```

启动服务：

```bash
pm2 start ecosystem.config.cjs --env production
pm2 save
pm2 startup
```

查看日志：

```bash
pm2 logs my-app-server
```

## 十、Nginx 反向代理示例

以下示例假设：

- 域名：`example.com`
- 项目目录：`/www/wwwroot/my-app`
- 前端静态文件：`/www/wwwroot/my-app/client/dist`
- 后端监听：`127.0.0.1:3000`

```nginx
server {
    listen 80;
    server_name example.com;

    root /www/wwwroot/my-app/client/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:3000/api/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /socket.io/ {
        proxy_pass http://127.0.0.1:3000/socket.io/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

如果使用 HTTPS，请同步把 `.env` 中的 `CLIENT_ORIGIN` 改成 HTTPS 域名。

## 十、演示数据说明

运行 `npm run seed` 后，SQLite 数据库会包含以下演示内容：

- 后台测试账号 `admin / admin123`。
- 前台测试账号 `13541090051 / Aa112211`。
- 演示商品、任务记录、资金流水和客服消息。
- 系统设置包含公告、客服状态和自动抢单配置。

## 十一、部署文档

完整部署流程、PM2、Nginx、默认地址、默认测试账号和常见问题见：

- [`docs/deploy-guide.md`](docs/deploy-guide.md)

## 十二、常见问题

### 1. `npm run start` 后前端打不开？

请先确认已经执行 `npm run build`，并且 `client/dist/index.html` 存在。也可以让 Nginx 直接提供 `client/dist`。

### 2. API 跨域失败？

检查 `.env` 中的 `CLIENT_ORIGIN` 是否与浏览器访问域名一致。多个域名可用英文逗号分隔。同域名 Nginx 反向代理部署通常使用实际站点域名。

### 3. 生产环境 API 地址不对？

如果使用同域名部署，推荐：

```env
VITE_API_BASE_URL=/api
```

修改前端构建变量后需要重新运行 `npm run build`。

### 4. 数据库没有默认账号？

运行：

```bash
npm run seed
```

然后使用 README 中的默认账号登录，并在上线后立即修改默认密码。

### 5. 可以提交 `.env` 或生产数据库吗？

不可以。真实 `.env`、`database/*.sqlite`、SQLite 临时文件都不应提交到 Git。
