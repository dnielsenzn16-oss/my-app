# 商品与会员数据字段规格

> 来源：离线模板和 notes。`reference/data/` 当前未提供商品/会员样例文件，因此具体枚举值和图片路径均为【待确认】。

## 1. 商品数据字段清单

| 字段 | 类型 | 必填 | 说明 |
|---|---:|---:|---|
| id | integer/string | 是 | 商品唯一 ID。 |
| name | string | 是 | 商品名称。 |
| image | string | 是 | 商品图片路径；仅使用合法自有或授权图片。 |
| price | decimal | 是 | 商品价格，派单商品按规则限制 500 元以内。 |
| shop | string | 是 | 店铺名称。 |
| recommend | boolean | 否 | 是否推荐，用于前台推荐展示。 |
| status | enum | 是 | 商品状态：enabled/disabled/deleted【枚举待确认】。 |
| sort | integer | 否 | 排序值【待确认】。 |
| created_at | datetime | 是 | 创建时间。 |
| updated_at | datetime | 是 | 更新时间。 |

## 2. 商品相关后台字段

- 查询条件：商品 ID、商品名称、店铺名称、价格范围、推荐状态、商品状态【部分待确认】。
- 列表列：ID、图片、名称、价格、店铺名称、是否推荐、状态、操作。
- 新增/编辑字段：图片、名称、价格、店铺名称、是否推荐、状态、排序【排序待确认】。

## 3. 商品相关前台字段

- 首页/推荐：商品图片、商品名称、商品价格、店铺名称【展示位置待确认】。
- 开始推广/任务详情：商品图片、商品名称、商品价格、店铺名称、订单号、佣金、倒计时、任务状态。

## 4. 会员数据字段清单

| 字段 | 类型 | 必填 | 说明 |
|---|---:|---:|---|
| id | integer/string | 是 | 会员唯一 ID。 |
| username | string | 是 | 用户名。 |
| phone | string | 是 | 手机号/登录账号。 |
| password_hash | string | 是 | 登录密码哈希；不得存明文。 |
| balance | decimal | 是 | 账户余额，可因派单扣为负数。 |
| credit | integer | 是 | 信用分。 |
| level_id | integer/string | 是 | 会员等级 ID。 |
| real_name | string | 否 | 提现姓名。 |
| bank_name | string | 否 | 银行名称。 |
| bank_card | string | 否 | 银行卡号。 |
| digital_rmb_code | string | 否 | 数字人民币编号。 |
| wechat_qr | string | 否 | 微信收款码图片路径。 |
| alipay_qr | string | 否 | 支付宝收款码图片路径。 |
| withdraw_bound | boolean | 是 | 是否已绑定提现资料。 |
| pay_password_hash | string | 否 | 提现密码哈希【模板仅提到提现密码，字段为推导】。 |
| status | enum | 是 | 正常/禁用【待确认】。 |
| created_at | datetime | 是 | 注册/创建时间。 |
| updated_at | datetime | 是 | 更新时间。 |

## 5. 会员等级字段

| 字段 | 类型 | 说明 |
|---|---:|---|
| id | integer/string | 等级 ID。 |
| name | string | 等级名称。 |
| recharge_amount | decimal | 升级或等级充值条件。 |
| reward_amount | decimal | 奖励金。 |
| task_count | integer | 单数/任务数量。 |
| commission_rate | decimal | 佣金比例。 |
| sort | integer | 排序。 |
| status | enum | 启用/禁用。 |
