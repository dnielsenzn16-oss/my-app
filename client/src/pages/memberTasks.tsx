import { FormEvent, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';

export type Task = {
  id: number;
  order_no: string;
  amount: number;
  commission: number;
  status: 'assigned' | 'submitted' | 'approved' | 'rejected' | 'pending';
  submit_note?: string;
  created_at: string;
  submitted_at?: string;
  reviewed_at?: string;
  product_name?: string;
  product_image?: string;
  product_price?: number;
  product_shop?: string;
};

export const statusText: Record<string, string> = {
  assigned: '已派单',
  submitted: '已提交',
  approved: '已完成',
  rejected: '已驳回',
  pending: '待处理',
};

export function money(value: number | string | undefined) {
  return `RMB ${Number(value || 0).toFixed(2)}`;
}

export function TaskCard({ task }: { task: Task }) {
  return (
    <article className="task-card">
      <img className="task-image" src={task.product_image || '/uploads/products/placeholder.png'} alt={task.product_name || '任务商品'} />
      <div className="task-content">
        <div className="task-card-head">
          <h3>{task.product_name || '未命名商品'}</h3>
          <span className={`status-pill ${task.status}`}>{statusText[task.status] || task.status}</span>
        </div>
        <p className="muted">订单号：{task.order_no}</p>
        <div className="task-metrics"><strong>{money(task.amount)}</strong><strong>佣金 {money(task.commission)}</strong></div>
        <p className="muted">创建时间：{task.created_at}</p>
        <Link className="button-link" to={`/tasks/${task.id}`}>查看详情</Link>
      </div>
    </article>
  );
}

export function BottomNav() {
  const location = useLocation();
  const items = [['首页', '/home'], ['任务', '/tasks'], ['客服', '/customer-service'], ['我的', '/profile']] as const;
  return <nav className="bottom-nav">{items.map(([label, to]) => <Link key={to} className={location.pathname === to || (to === '/tasks' && location.pathname.startsWith('/tasks/')) ? 'active' : ''} to={to}>{label}</Link>)}</nav>;
}

export function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    setError('');
    api(`/member/tasks${status ? `?status=${status}` : ''}`, {}, 'member').then((data) => setTasks(data.data)).catch((err) => setError(err.message));
  }, [status]);
  return (
    <main className="member-shell with-bottom-nav">
      <header className="member-header"><h1>我的任务</h1><Link className="button-link secondary-link" to="/home">返回首页</Link></header>
      <section className="card compact-card">
        <label>状态筛选<select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">全部</option><option value="assigned">已派单 assigned</option><option value="submitted">已提交 submitted</option><option value="approved">已完成 approved</option><option value="rejected">已驳回 rejected</option></select></label>
      </section>
      {error && <p className="error">{error}</p>}
      <section className="task-list">{tasks.length ? tasks.map((task) => <TaskCard key={task.id} task={task} />) : <div className="empty-state">暂无任务</div>}</section>
      <BottomNav />
    </main>
  );
}

export function TaskDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState<Task | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  async function load() { const data = await api(`/member/tasks/${id}`, {}, 'member'); setTask(data.data); setNote(data.data.submit_note || ''); }
  useEffect(() => { load().catch((err) => setError(err.message)); }, [id]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true); setError('');
    try { const data = await api(`/member/tasks/${id}/submit`, { method: 'POST', body: JSON.stringify({ submit_note: note }) }, 'member'); setTask(data.data); }
    catch (err) { setError(err instanceof Error ? err.message : '提交失败'); }
    finally { setLoading(false); }
  }
  if (!task) return <main className="member-shell">{error || '加载中...'}</main>;
  return (
    <main className="member-shell with-bottom-nav">
      <header className="member-header"><h1>任务详情</h1><button className="secondary" onClick={() => navigate('/tasks')}>返回任务</button></header>
      <section className="detail-hero card">
        <img className="detail-image" src={task.product_image || '/uploads/products/placeholder.png'} alt={task.product_name || '任务商品'} />
        <div><p className="eyebrow">商品信息</p><h2>{task.product_name || '未命名商品'}</h2><p>店铺：{task.product_shop || '-'}</p><p>商品价格/任务金额：{money(task.amount)}</p><p>佣金：{money(task.commission)}</p></div>
      </section>
      <section className="card info-list"><p><b>订单号：</b>{task.order_no}</p><p><b>当前状态：</b>{statusText[task.status] || task.status}</p><p><b>创建时间：</b>{task.created_at}</p><p><b>提交时间：</b>{task.submitted_at || '-'}</p><p><b>审核时间：</b>{task.reviewed_at || '-'}</p><p><b>提交说明：</b>{task.submit_note || '-'}</p></section>
      <section className="card">
        {task.status === 'assigned' && <form className="submit-form" onSubmit={submit}><label>提交说明<textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="填写任务完成说明" /></label>{error && <p className="error">{error}</p>}<button disabled={loading}>{loading ? '提交中...' : '提交任务'}</button></form>}
        {task.status === 'submitted' && <button disabled>等待审核</button>}
        {task.status === 'approved' && <button disabled>已完成</button>}
        {task.status === 'rejected' && <button disabled>已驳回</button>}
      </section>
      <BottomNav />
    </main>
  );
}
