import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { User } from '../auth';
import { AdminLayout } from './adminLayout';
import { money } from './memberTasks';

type Stats = {
  memberTotal: number;
  productTotal: number;
  todayTaskCount: number;
  pendingTaskCount: number;
  pendingRechargeCount: number;
  pendingWithdrawCount: number;
  todayRechargeAmount: number;
  todayWithdrawAmount: number;
  todayCommissionAmount: number;
  unreadCustomerMessageCount: number;
};

const cards: Array<[keyof Stats, string, 'number' | 'money']> = [
  ['memberTotal', '会员总数', 'number'],
  ['productTotal', '商品总数', 'number'],
  ['todayTaskCount', '今日任务数', 'number'],
  ['pendingTaskCount', '待审核任务数', 'number'],
  ['pendingRechargeCount', '充值待审核数量', 'number'],
  ['pendingWithdrawCount', '提现待审核数量', 'number'],
  ['todayRechargeAmount', '今日充值金额', 'money'],
  ['todayWithdrawAmount', '今日提现金额', 'money'],
  ['todayCommissionAmount', '今日佣金金额', 'money'],
  ['unreadCustomerMessageCount', '未读客服消息数量', 'number'],
];

const quickLinks = [
  ['会员管理', '/admin/members'],
  ['商品管理', '/admin/products'],
  ['手动派单 / 任务管理', '/admin/tasks'],
  ['充值审核', '/admin/recharges'],
  ['提现审核', '/admin/withdraws'],
  ['客服消息', '/admin/messages'],
  ['系统设置', '/admin/settings'],
] as const;

export function AdminDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    Promise.all([api('/auth/me', {}, 'admin'), api('/admin/dashboard/stats', {}, 'admin')])
      .then(([me, stat]) => { setUser(me.user); setStats(stat.data); })
      .catch((err) => setError(err instanceof Error ? err.message : '后台首页加载失败'));
  }, []);
  return <AdminLayout title="后台首页">
    <section className="card admin-card">
      <p>当前登录：{user?.username || '-'}</p>
      {error && <p className="error">{error}</p>}
      {!stats && !error && <p className="empty">正在从 SQLite 读取真实统计数据...</p>}
      {stats && <div className="dashboard-grid">{cards.map(([key, label, type]) => <article className="stat-card" key={key}><span>{label}</span><strong>{type === 'money' ? money(stats[key]) : stats[key]}</strong></article>)}</div>}
    </section>
    <section className="card admin-card"><h2>快捷入口</h2><div className="quick-grid">{quickLinks.map(([label, to]) => <Link className="button-link" key={to} to={to}>{label}</Link>)}</div></section>
  </AdminLayout>;
}
