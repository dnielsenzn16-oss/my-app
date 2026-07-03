import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { clearToken, User } from '../auth';
import { BottomNav, money, Task, TaskCard } from './memberTasks';

export function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [task, setTask] = useState<Task | null>(null);
  const [home, setHome] = useState<any>(null);
  const [banners, setBanners] = useState<any[]>([]);
  const [popups, setPopups] = useState<any[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function loadHome() {
    const data = await api('/app/home', {}, 'member');
    setHome(data.data);
    setUser(data.data.member || data.data.user);
    setTask(data.data.currentTask || null);
    const [bannerRes, popupRes] = await Promise.all([api('/app/banners', {}, 'member'), api('/app/popups', {}, 'member')]);
    setBanners(bannerRes.data || []);
    setPopups(popupRes.data || []);
  }

  useEffect(() => { loadHome().catch((err) => setError(err.message)); }, []);

  async function startPromotion() {
    setLoading(true); setError(''); setMessage('');
    try {
      const data = await api('/member/tasks/start', { method: 'POST' }, 'member');
      setMessage(data.message || (data.taskEnabled === false ? '任务暂未开放' : data.autoDispatchEnabled === false ? '暂无可领取任务，请等待派单' : '已为你查询任务'));
      setTask(data.data || null);
      await loadHome();
    } catch (err) { setError(err instanceof Error ? err.message : '开始推广失败'); }
    finally { setLoading(false); }
  }

  async function closePopup(id: number) {
    await api(`/app/popups/${id}/read`, { method: 'POST' }, 'member');
    setPopups((items) => items.filter((item) => item.id !== id));
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' }, 'member').catch(() => null);
    clearToken('member');
    navigate('/login', { replace: true });
  }

  return (
    <main className="member-shell with-bottom-nav">
      <section className="home-hero">
        <p className="eyebrow">会员中心</p>
        <h1>{home?.settings?.site_name || '首页'}</h1>
        <p>当前会员：{user?.nickname || user?.username || '-'}{user?.phone ? `（${user.phone}）` : ''}</p>
        <div className="balance-row"><span>当前余额<br /><b>{money(user?.balance)}</b></span><span>累计佣金<br /><b>{money(user?.total_commission)}</b></span></div>
      </section>

      {banners.length > 0 && <section className="home-banners">{banners.map((banner) => banner.link ? <Link key={banner.id} to={banner.link}><img src={banner.image} alt={banner.title} /><b>{banner.title}</b></Link> : <div key={banner.id}><img src={banner.image} alt={banner.title} /><b>{banner.title}</b></div>)}</section>}

      <section className="home-info-grid">
        <div><b>首页公告</b><p>{home?.announcement || home?.settings?.announcement || '-'}</p></div>
        <div><b>任务状态</b><p>任务功能：{home?.task_enabled ? '开启' : '关闭'} · 自动抢单：{home?.auto_dispatch_enabled ? '开启' : '关闭'}</p></div>
        <div><b>客服状态</b><p>{home?.customer_service_status === 'offline' ? 'offline 离线' : 'online 在线'}</p></div>
      </section>

      <section className="action-grid">
        <button onClick={startPromotion} disabled={loading}>{loading ? '处理中...' : '开始推广'}</button>
        <Link className="button-link" to="/tasks">我的任务</Link>
        <Link className="button-link" to="/recharge">充值</Link>
        <Link className="button-link" to="/withdraw">提现</Link>
        <Link className="button-link" to="/customer-service">在线客服</Link>
        <Link className="button-link" to="/profile">个人中心</Link>
      </section>

      {message && <div className="notice">{message}</div>}
      {error && <p className="error">{error}</p>}
      <section className="task-list">
        {task ? <TaskCard task={task} /> : <div className="empty-state">暂无可领取任务，请等待派单</div>}
      </section>
      <button className="secondary full-width" onClick={logout}>退出登录</button>
      <BottomNav />
      {popups[0] && <div className="modal-backdrop"><div className="modal popup-modal"><button className="close" onClick={() => closePopup(popups[0].id)}>×</button><h2>{popups[0].title}</h2>{popups[0].image && <img className="popup-image" src={popups[0].image} alt={popups[0].title} />}<p>{popups[0].content}</p><button onClick={() => closePopup(popups[0].id)}>我知道了</button></div></div>}
    </main>
  );
}
