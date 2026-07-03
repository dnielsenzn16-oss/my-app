# 数据库表设计

> 来源：离线模板中的数据关系建议，并补充必要业务字段。字段类型以关系型数据库为例，可按实际技术栈调整。

## 1. users 会员表

| 字段 | 类型 | 约束 | 说明 |
|---|---|---|---|
| id | bigint | PK | 会员 ID。 |
| username | varchar(64) | not null | 用户名。 |
| phone | varchar(32) | unique, not null | 手机号/登录账号。 |
| password_hash | varchar(255) | not null | 登录密码哈希。 |
| pay_password_hash | varchar(255) | null | 提现密码哈希【待确认】。 |
| balance | decimal(18,2) | default 0 | 账户余额，允许负数。 |
| credit | int | default 100 | 信用分。 |
| level_id | bigint | FK | 会员等级。 |
| real_name | varchar(64) | null | 提现姓名。 |
| bank_name | varchar(128) | null | 银行名称。 |
| bank_card | varchar(64) | null | 银行卡号。 |
| digital_rmb_code | varchar(128) | null | 数字人民币编号。 |
| wechat_qr | varchar(255) | null | 微信收款码图片路径。 |
| alipay_qr | varchar(255) | null | 支付宝收款码图片路径。 |
| withdraw_bound | boolean | default false | 是否绑定提现资料。 |
| status | varchar(32) | default 'active' | active/disabled【待确认】。 |
| created_at | datetime | not null | 创建时间。 |
| updated_at | datetime | not null | 更新时间。 |

## 2. member_levels 会员等级表

| 字段 | 类型 | 说明 |
|---|---|---|
| id | bigint PK | 等级 ID。 |
| name | varchar(64) | 等级名称。 |
| recharge_amount | decimal(18,2) | 升级/充值条件。 |
| reward_amount | decimal(18,2) | 奖励金。 |
| task_count | int | 单数。 |
| commission_rate | decimal(8,4) | 佣金比例。 |
| sort | int | 排序。 |
| status | varchar(32) | enabled/disabled。 |
| created_at / updated_at | datetime | 时间戳。 |

## 3. products 商品表

| 字段 | 类型 | 说明 |
|---|---|---|
| id | bigint PK | 商品 ID。 |
| name | varchar(255) | 商品名称。 |
| price | decimal(18,2) | 商品价格。 |
| shop | varchar(255) | 店铺名称。 |
| image | varchar(255) | 商品图片路径。 |
| recommend | boolean | 是否推荐。 |
| status | varchar(32) | enabled/disabled/deleted。 |
| sort | int | 排序【待确认】。 |
| created_at / updated_at | datetime | 时间戳。 |

## 4. assigned_orders 推广订单/派单表

| 字段 | 类型 | 说明 |
|---|---|---|
| id | bigint PK | 派单 ID。 |
| order_no | varchar(64) unique | 订单号。 |
| user_id | bigint FK | 会员 ID。 |
| product_id | bigint FK | 商品 ID。 |
| amount | decimal(18,2) | 商品金额。 |
| commission | decimal(18,2) | 推广佣金。 |
| balance_after | decimal(18,2) | 扣减后余额。 |
| status | varchar(32) | pending/promoting/submitted/completed/cancelled/expired【待确认】。 |
| promo_until | datetime | 倒计时截止时间。 |
| submitted_at | datetime null | 用户提交时间。 |
| submit_payload | json/text null | 提交内容【待确认】。 |
| created_at / updated_at | datetime | 时间戳。 |

## 5. tasks 任务配置表

| 字段 | 类型 | 说明 |
|---|---|---|
| id | bigint PK | 任务 ID。 |
| task_no | varchar(64) | 任务编号。 |
| title | varchar(255) | 任务标题。 |
| level_id | bigint null | 适用等级。 |
| commission | decimal(18,2) | 固定佣金【若按比例则可为空，待确认】。 |
| status | varchar(32) | enabled/disabled。 |
| created_at / updated_at | datetime | 时间戳。 |

## 6. recharges 充值表

| 字段 | 类型 | 说明 |
|---|---|---|
| id | bigint PK | 充值 ID。 |
| user_id | bigint FK | 会员 ID。 |
| amount | decimal(18,2) | 充值金额。 |
| reward | decimal(18,2) | 奖励金。 |
| status | varchar(32) | pending/approved/rejected。 |
| proof_image | varchar(255) null | 支付凭证【待确认】。 |
| remark | varchar(255) null | 备注/驳回原因【待确认】。 |
| reviewed_at | datetime null | 审核时间。 |
| created_at / updated_at | datetime | 时间戳。 |

## 7. withdraws 提现表

| 字段 | 类型 | 说明 |
|---|---|---|
| id | bigint PK | 提现 ID。 |
| user_id | bigint FK | 会员 ID。 |
| amount | decimal(18,2) | 提现金额。 |
| method | varchar(32) | 到账方式：bank/digital_rmb/wechat/alipay【待确认】。 |
| status | varchar(32) | pending/approved/rejected。 |
| real_name_snapshot | varchar(64) | 提现时姓名快照。 |
| bank_name_snapshot | varchar(128) | 银行名称快照。 |
| bank_card_snapshot | varchar(64) | 银行卡号快照。 |
| digital_rmb_code_snapshot | varchar(128) | 数字人民币编号快照。 |
| wechat_qr_snapshot | varchar(255) | 微信码快照。 |
| alipay_qr_snapshot | varchar(255) | 支付宝码快照。 |
| remark | varchar(255) null | 审核备注/驳回原因【待确认】。 |
| reviewed_at | datetime null | 审核时间。 |
| created_at / updated_at | datetime | 时间戳。 |

## 8. ledgers 账户明细表

| 字段 | 类型 | 说明 |
|---|---|---|
| id | bigint PK | 明细 ID。 |
| user_id | bigint FK | 会员 ID。 |
| type | varchar(32) | recharge/recharge_reward/withdraw/order_debit/commission/bonus/adjustment。 |
| amount | decimal(18,2) | 正数为入账，负数为出账。 |
| balance | decimal(18,2) | 变动后余额。 |
| related_type | varchar(64) null | 关联对象类型。 |
| related_id | bigint null | 关联对象 ID。 |
| remark | varchar(255) | 备注。 |
| created_at | datetime | 创建时间。 |

## 9. settings 系统设置表

| 字段 | 类型 | 说明 |
|---|---|---|
| id | bigint PK | 配置 ID。 |
| key | varchar(128) unique | 配置键。 |
| value | text | 配置值。 |
| type | varchar(32) | string/number/json/boolean。 |
| updated_at | datetime | 更新时间。 |

## 10. text_pages 文本管理表

| 字段 | 类型 | 说明 |
|---|---|---|
| id | bigint PK | 文本 ID。 |
| title | varchar(255) | 标题。 |
| type | varchar(64) | company/platform/rule/qualification【待确认】。 |
| content | text | 内容。 |
| status | varchar(32) | enabled/disabled。 |
| created_at / updated_at | datetime | 时间戳。 |

## 11. banners 表

| 字段 | 类型 | 说明 |
|---|---|---|
| id | bigint PK | Banner ID。 |
| image | varchar(255) | 图片路径。 |
| title | varchar(255) | 标题。 |
| sort | int | 排序。 |
| status | varchar(32) | enabled/disabled。 |
| created_at / updated_at | datetime | 时间戳。 |

## 12. popups 弹窗表

| 字段 | 类型 | 说明 |
|---|---|---|
| id | bigint PK | 弹窗 ID。 |
| scope | varchar(16) | global/user。 |
| user_id | bigint null | 单用户弹窗目标用户。 |
| title | varchar(255) | 弹窗标题。 |
| body | text | 普通正文。 |
| red_body | text | 红色字体内容。 |
| small_body | text | 小字体说明。 |
| version | int | 版本号。 |
| status | varchar(32) | enabled/disabled。 |
| created_at / updated_at | datetime | 时间戳。 |

## 13. popup_reads 弹窗已读表

| 字段 | 类型 | 说明 |
|---|---|---|
| id | bigint PK | 已读 ID。 |
| popup_id | bigint FK | 弹窗 ID。 |
| user_id | bigint FK | 用户 ID。 |
| read_at | datetime | 已读时间。 |

## 14. customer_services 客服表

| 字段 | 类型 | 说明 |
|---|---|---|
| id | bigint PK | 客服 ID。 |
| name | varchar(128) | 客服名称。 |
| link | varchar(512) | 客服链接。 |
| work_time | varchar(128) | 工作时间。 |
| status | varchar(32) | enabled/disabled。 |
| created_at / updated_at | datetime | 时间戳。 |

## 15. 索引建议

- `users.phone` 唯一索引。
- `assigned_orders.user_id,status,created_at` 复合索引。
- `ledgers.user_id,created_at` 复合索引。
- `recharges.user_id,status,created_at` 复合索引。
- `withdraws.user_id,status,created_at` 复合索引。
- `popup_reads.user_id,popup_id` 唯一索引。
