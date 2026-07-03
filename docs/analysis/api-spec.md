# 接口设计

> 接口路径为开发建议，来源于离线业务规格推导。鉴权、分页、错误码需按实际框架实现。

## 1. 通用约定

- 后台接口前缀：`/api/admin`。
- 前台接口前缀：`/api/app`。
- 金额字段统一返回字符串或 decimal，展示为 `RMB 0.00`。
- 列表接口统一支持 `page`、`pageSize`。
- 所有余额变更接口必须服务端事务处理，并写入 `ledgers`。

## 2. 后台接口

### 2.1 登录与首页

| 方法 | 路径 | 用途 |
|---|---|---|
| POST | `/api/admin/auth/login` | 后台登录【页面待确认】。 |
| GET | `/api/admin/dashboard/stats` | 获取首页统计。 |

### 2.2 系统设置

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/api/admin/settings` | 获取配置列表。 |
| PUT | `/api/admin/settings` | 批量保存网站名称、交易所需余额、等待时长、默认会员等级、提现时间、到账方式。 |

### 2.3 文本与 Banner

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/api/admin/text-pages` | 文本列表。 |
| POST | `/api/admin/text-pages` | 新增文本。 |
| PUT | `/api/admin/text-pages/{id}` | 编辑文本。 |
| DELETE | `/api/admin/text-pages/{id}` | 删除文本。 |
| PATCH | `/api/admin/text-pages/{id}/status` | 启用/禁用文本。 |
| GET | `/api/admin/banners` | Banner 列表。 |
| POST | `/api/admin/banners` | 新增 Banner。 |
| PUT | `/api/admin/banners/{id}` | 编辑 Banner。 |
| DELETE | `/api/admin/banners/{id}` | 删除 Banner。 |
| PATCH | `/api/admin/banners/{id}/status` | 启用/禁用 Banner。 |
| POST | `/api/admin/uploads` | 图片上传。 |

### 2.4 会员

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/api/admin/users` | 会员列表查询。 |
| GET | `/api/admin/users/{id}` | 会员详情。 |
| PUT | `/api/admin/users/{id}` | 保存会员资料、余额资料、提现资料。 |
| POST | `/api/admin/users/{id}/bonus` | 发放奖励金并写资金明细。 |
| POST | `/api/admin/users/{id}/reset-password` | 重置登录密码【待确认】。 |
| POST | `/api/admin/users/{id}/popup` | 保存单用户弹窗。 |
| GET | `/api/admin/member-levels` | 会员等级列表。 |
| PUT | `/api/admin/member-levels/{id}` | 编辑会员等级。 |

### 2.5 商品与派单

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/api/admin/products` | 商品列表。 |
| POST | `/api/admin/products` | 新增商品。 |
| PUT | `/api/admin/products/{id}` | 编辑商品。 |
| DELETE | `/api/admin/products/{id}` | 删除商品。 |
| PATCH | `/api/admin/products/{id}/recommend` | 推荐/取消推荐。 |
| GET | `/api/admin/manual-orders/search-user` | 按手机号查询派单会员。 |
| GET | `/api/admin/manual-orders/products` | 获取可派单商品，默认过滤 500 元以内。 |
| POST | `/api/admin/manual-orders/assign` | 手动派单。 |
| POST | `/api/admin/manual-orders/clear-demo` | 清空演示订单；生产禁用【待确认】。 |

### 2.6 订单与任务

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/api/admin/orders` | 订单列表。 |
| GET | `/api/admin/orders/{id}` | 订单详情。 |
| PATCH | `/api/admin/orders/{id}/status` | 修改订单状态【是否开放待确认】。 |
| GET | `/api/admin/tasks` | 任务列表。 |
| POST | `/api/admin/tasks` | 新增任务。 |
| PUT | `/api/admin/tasks/{id}` | 编辑任务。 |
| DELETE | `/api/admin/tasks/{id}` | 删除任务。 |
| PATCH | `/api/admin/tasks/{id}/status` | 启用/禁用任务。 |

### 2.7 充值提现

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/api/admin/recharges` | 充值申请列表。 |
| POST | `/api/admin/recharges/{id}/approve` | 充值审核通过。 |
| POST | `/api/admin/recharges/{id}/reject` | 充值驳回。 |
| GET | `/api/admin/withdraws` | 提现申请列表。 |
| POST | `/api/admin/withdraws/{id}/approve` | 提现审核通过。 |
| POST | `/api/admin/withdraws/{id}/reject` | 提现驳回。 |
| GET | `/api/admin/withdraws/{id}/receipt` | 查看提现收款资料/收款码。 |

### 2.8 客服与弹窗

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/api/admin/customer-services` | 客服列表。 |
| POST | `/api/admin/customer-services` | 新增客服。 |
| PUT | `/api/admin/customer-services/{id}` | 编辑客服。 |
| DELETE | `/api/admin/customer-services/{id}` | 删除客服。 |
| PATCH | `/api/admin/customer-services/{id}/status` | 启用/禁用客服。 |
| GET | `/api/admin/popups` | 弹窗列表。 |
| POST | `/api/admin/popups/global` | 保存公开弹窗并发布版本。 |
| POST | `/api/admin/popups/preview` | 预览弹窗。 |

## 3. 前台接口

### 3.1 认证与首页

| 方法 | 路径 | 用途 |
|---|---|---|
| POST | `/api/app/auth/login` | 前台登录。 |
| POST | `/api/app/auth/logout` | 退出登录【待确认】。 |
| GET | `/api/app/home` | 首页数据：Banner、文本入口、客服入口、用户概要。 |
| GET | `/api/app/popups/unread` | 获取未读弹窗。 |
| POST | `/api/app/popups/{id}/read` | 标记弹窗已读。 |
| GET | `/api/app/popups/read-history` | 弹窗记录。 |

### 3.2 推广任务

| 方法 | 路径 | 用途 |
|---|---|---|
| POST | `/api/app/promotion/start` | 点击开始推广，返回等待状态或当前订单。 |
| GET | `/api/app/promotion/current` | 获取当前派单/推广状态。 |
| GET | `/api/app/orders/{id}` | 任务详情。 |
| POST | `/api/app/orders/{id}/submit` | 提交任务。 |

### 3.3 充值提现和资金记录

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/api/app/recharge/options` | 充值配置/说明【待确认】。 |
| POST | `/api/app/recharges` | 提交充值申请。 |
| GET | `/api/app/withdraw/profile` | 获取提现绑定资料。 |
| PUT | `/api/app/withdraw/profile` | 保存提现绑定资料。 |
| POST | `/api/app/withdraws` | 提交提现申请。 |
| GET | `/api/app/ledgers` | 资金记录。 |

### 3.4 客服与个人中心

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/api/app/customer-service` | 获取启用客服入口。 |
| GET | `/api/app/me` | 个人中心数据。 |
| PUT | `/api/app/me/withdraw-profile` | 编辑收款资料【是否前台可编辑待确认】。 |

## 4. 关键请求体示例

### 手动派单

```json
{
  "userId": 1001,
  "productId": 2001,
  "promoMinutes": 5
}
```

### 前台提现资料绑定

```json
{
  "realName": "张三",
  "bankName": "中国银行",
  "bankCard": "6222********1234",
  "digitalRmbCode": "DRMB-001",
  "wechatQr": "/uploads/wechat/xxx.png",
  "alipayQr": "/uploads/alipay/xxx.png"
}
```

### 资金明细响应

```json
{
  "items": [
    {
      "type": "commission",
      "amount": "10.00",
      "balance": "110.00",
      "remark": "推广佣金",
      "createdAt": "2026-07-03T00:00:00Z"
    }
  ]
}
```
