import { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { clearToken } from '../auth';

const menu = [
  ['后台首页', '/admin/dashboard'],
  ['会员管理', '/admin/members'],
  ['会员等级', '/admin/member-levels'],
  ['商品管理', '/admin/products'],
  ['任务管理', '/admin/tasks'],
  ['充值审核', '/admin/recharges'],
  ['提现审核', '/admin/withdraws'],
  ['客服消息', '/admin/messages'],
  ['Banner 管理', '/admin/banners'],
  ['弹窗管理', '/admin/popups'],
  ['文本管理', '/admin/text-pages'],
  ['系统设置', '/admin/settings'],
] as const;

export function AdminLayout({ title, eyebrow = 'Task013', children }: { title: string; eyebrow?: string; children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  async function logout() {
    await api('/auth/logout', { method: 'POST' }, 'admin').catch(() => null);
    clearToken('admin');
    navigate('/admin/login', { replace: true });
  }
  return <div className="admin-layout">
    <aside className="admin-sidebar"><h2>管理后台</h2>{menu.map(([label, path]) => <button key={path} className={location.pathname === path || (path === '/admin/members' && location.pathname.startsWith('/admin/members/')) ? 'active' : ''} onClick={() => navigate(path)}>{label}</button>)}</aside>
    <main className="admin-main"><header className="admin-topbar"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1></div><button onClick={logout}>退出登录</button></header>{children}</main>
  </div>;
}
