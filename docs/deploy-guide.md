# 部署指南

本文档用于将当前项目部署到线上服务器，作为正式演示站或生产站运行。

## 1. 服务器基础要求

服务器需要安装：

- Node.js 22 或更新版本，项目使用 `node:sqlite`，需要较新的 Node.js 运行时。
- npm。
- Git，或者支持上传项目压缩包。
- PM2，用于常驻运行 Node.js 服务。
- Nginx，用于反向代理和静态文件访问。

检查版本：

```bash
node -v
npm -v
```

安装 PM2：

```bash
npm install -g pm2
```

## 2. 上传或拉取 GitHub 项目

方式一：在服务器上拉取代码：

```bash
git clone <your-repository-url> my-app
cd my-app
```

方式二：上传项目压缩包到服务器后解压，并进入项目根目录。

## 3. 配置环境变量

复制模板：

```bash
cp .env.example .env
```

生产环境至少检查：

```env
NODE_ENV=production
PORT=3000
DATABASE_PATH=database/app.sqlite
JWT_SECRET=replace-with-a-long-random-secret
CLIENT_ORIGIN=https://your-domain.com
VITE_API_BASE_URL=/api
```

说明：

- `PORT` 是后端生产端口，可通过环境变量修改。
- `DATABASE_PATH` 是 SQLite 数据库文件路径，默认 `database/app.sqlite`，相对项目根目录解析。
- `JWT_SECRET` 必须换成生产专用随机密钥，不要使用示例值。
- `CLIENT_ORIGIN` 填写前端实际访问域名，例如 `https://example.com`。
- 同域名部署时，`VITE_API_BASE_URL` 保持 `/api`。

## 4. 安装依赖

在项目根目录执行：

```bash
npm install
```

## 5. 初始化数据库

首次部署执行：

```bash
npm run seed
```

默认 SQLite 文件：

```text
database/app.sqlite
```

该文件保存在服务器磁盘中，服务重启不会丢失。生产使用后请定期备份，不要删除 `database/app.sqlite`，不要把真实数据库提交到 Git。

## 6. 构建前端

执行：

```bash
npm run build
```

构建产物：

```text
client/dist
```

后端 `npm run start` 可以托管该目录；Nginx 也可以直接把该目录作为站点根目录。

## 7. 启动后端

临时启动检查：

```bash
npm run start
```

健康检查：

```text
http://服务器IP或域名/api/health
```

## 8. 使用 PM2 常驻运行

项目根目录已有 `ecosystem.config.cjs`。启动：

```bash
pm2 start ecosystem.config.cjs --env production
pm2 save
pm2 startup
```

查看状态和日志：

```bash
pm2 status
pm2 logs my-app-server
```

重启：

```bash
pm2 restart my-app-server
```

## 9. 使用 Nginx 反向代理

示例配置，按实际域名和项目路径调整：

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

修改后检查并重载：

```bash
nginx -t
systemctl reload nginx
```

## 10. 默认访问地址

前台地址：

```text
http://服务器IP或域名/
```

后台地址：

```text
http://服务器IP或域名/admin/login
```

后端健康检查：

```text
http://服务器IP或域名/api/health
```

## 11. 默认测试账号

后台：

- 账号：`admin`
- 密码：`admin123`

前台：

- 手机号：`13541090051`
- 密码：`Aa112211`

上线后请立即修改默认账号密码。

## 12. SQLite 数据备份与恢复

备份：

```bash
mkdir -p backups
cp database/app.sqlite backups/app-$(date +%F-%H%M%S).sqlite
```

恢复：

```bash
pm2 stop my-app-server
cp backups/app-YYYY-MM-DD-HHMMSS.sqlite database/app.sqlite
pm2 start my-app-server
```

建议把备份同步到服务器外部存储，避免磁盘故障导致数据丢失。

## 13. 常见问题处理

### 13.1 前端页面打开空白

确认已经执行：

```bash
npm run build
```

并确认 `client/dist/index.html` 存在。

### 13.2 `/api/health` 无法访问

检查后端进程和端口：

```bash
pm2 status
pm2 logs my-app-server
```

确认 `.env` 中 `PORT` 与 Nginx `proxy_pass` 端口一致。

### 13.3 登录接口跨域失败

检查 `.env` 中 `CLIENT_ORIGIN` 是否填写浏览器实际访问的域名。修改 `.env` 后重启后端：

```bash
pm2 restart my-app-server
```

### 13.4 默认账号不存在

在项目根目录执行：

```bash
npm run seed
```

### 13.5 数据库重启后数据不见

确认 `DATABASE_PATH` 指向持久磁盘路径，默认是项目根目录下的 `database/app.sqlite`。不要把数据库放在临时目录，不要在部署时删除 `database/` 目录。

### 13.6 修改域名后前端仍请求旧地址

修改 `.env` 中前端构建变量后，需要重新构建：

```bash
npm run build
pm2 restart my-app-server
```
