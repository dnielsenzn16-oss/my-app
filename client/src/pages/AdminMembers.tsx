import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { AdminLayout } from './adminLayout';

type MemberStatus = 'active' | 'disabled';
type Member = { id:number; phone:string; nickname:string; invite_code:string; level_id:number | null; level_name:string; status:MemberStatus; balance:number; frozen_balance:number; total_commission:number; credit_score:number; created_at:string; updated_at:string };
type TaskStats = { total:number; pending:number; submitted:number; completed:number; rejected:number };
type RecentTask = { id:number; order_no:string; product_name:string; amount:number; commission:number; status:string; created_at:string };
type RecentTransaction = { id:number; type:string; amount:number; status:string; note:string; created_at:string };
type RecentMessage = { id:number; sender_type:string; content:string; is_read:number; created_at:string };
type MemberDetail = { member: Member & { username:string; credit:number; real_name:string; remark:string; withdraw_info:string }; taskStats: TaskStats; recentTasks: RecentTask[]; recentTransactions: RecentTransaction[]; recentMessages: RecentMessage[] };
type LevelOption = { id:number; name:string; status:string };

const money = (v: number | string) => `RMB ${Number(v || 0).toFixed(2)}`;
const dateText = (v: string) => new Date(v).toLocaleString();
const statusText = (s: string) => s === 'active' ? '启用' : s === 'disabled' ? '禁用' : s;

export function AdminMembers() {
  const navigate = useNavigate();
  const [items, setItems] = useState<Member[]>([]);
  const [total, setTotal] = useState(0);
  const [phone, setPhone] = useState('');
  const [nickname, setNickname] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  async function loadMembers(nextPage = page) {
    setLoading(true); setError('');
    const params = new URLSearchParams({ page: String(nextPage), pageSize: String(pageSize) });
    if (phone) params.set('phone', phone);
    if (nickname) params.set('nickname', nickname);
    if (status) params.set('status', status);
    try {
      const res = await api(`/admin/members?${params}`, {}, 'admin');
      setItems(res.data.items || []); setTotal(res.data.total || 0); setPage(nextPage);
    } catch (err) { setError(err instanceof Error ? err.message : '会员列表加载失败'); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadMembers(1); }, [pageSize]);
  async function toggle(member: Member) {
    const next = member.status === 'active' ? 'disabled' : 'active';
    try { await api(`/admin/members/${member.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: next }) }, 'admin'); await loadMembers(page); }
    catch (err) { setError(err instanceof Error ? err.message : '状态更新失败'); }
  }

  return <AdminLayout title="会员管理" eyebrow="Task006"><section className="card admin-card">
    <div className="toolbar member-toolbar"><input placeholder="按手机号搜索" value={phone} onChange={(e) => setPhone(e.target.value)} /><input placeholder="按昵称搜索" value={nickname} onChange={(e) => setNickname(e.target.value)} /><select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">全部状态</option><option value="active">启用</option><option value="disabled">禁用</option></select><button onClick={() => loadMembers(1)}>搜索</button></div>
    {error && <p className="error">{error}</p>}
    <div className="table-wrap"><table><thead><tr><th>会员ID</th><th>手机号</th><th>昵称</th><th>等级</th><th>余额</th><th>冻结余额</th><th>累计佣金</th><th>状态</th><th>注册时间</th><th>操作按钮</th></tr></thead><tbody>{items.map((m) => <tr key={m.id}><td>{m.id}</td><td>{m.phone}</td><td>{m.nickname}</td><td>{m.level_name}</td><td>{money(m.balance)}</td><td>{money(m.frozen_balance)}</td><td>{money(m.total_commission)}</td><td><span className={`status ${m.status === 'active' ? 'enabled' : 'disabled'}`}>{statusText(m.status)}</span></td><td>{dateText(m.created_at)}</td><td className="actions"><button onClick={() => navigate(`/admin/members/${m.id}`)}>查看详情</button><button onClick={() => toggle(m)}>{m.status === 'active' ? '禁用' : '启用'}</button></td></tr>)}</tbody></table>{!loading && !items.length && <p className="empty">暂无会员数据</p>}{loading && <p className="empty">正在读取 SQLite 会员数据...</p>}</div>
    <div className="pagination"><span>共 {total} 条，第 {page}/{totalPages} 页</span><select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}><option value={5}>5 条/页</option><option value={10}>10 条/页</option><option value={20}>20 条/页</option></select><button disabled={page <= 1} onClick={() => loadMembers(page - 1)}>上一页</button><button disabled={page >= totalPages} onClick={() => loadMembers(page + 1)}>下一页</button></div>
  </section></AdminLayout>;
}

export function AdminMemberDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<MemberDetail | null>(null);
  const [levels, setLevels] = useState<LevelOption[]>([]);
  const [form, setForm] = useState({ nickname:'', real_name:'', level_id:'', remark:'', withdraw_info:'' });
  const [balanceAmount, setBalanceAmount] = useState('');
  const [creditScore, setCreditScore] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  async function load(){
    setError('');
    const [detailRes, levelRes] = await Promise.all([api(`/admin/members/${id}`, {}, 'admin'), api('/admin/member-levels', {}, 'admin')]);
    setDetail(detailRes.data); setLevels(levelRes.data || []);
    const m = detailRes.data.member;
    setForm({ nickname:m.nickname || '', real_name:m.real_name || '', level_id:m.level_id ? String(m.level_id) : '', remark:m.remark || '', withdraw_info:m.withdraw_info || '' });
    setCreditScore(String(m.credit_score ?? m.credit ?? 100));
  }
  useEffect(() => { load().catch((err) => setError(err instanceof Error ? err.message : '会员详情加载失败')); }, [id]);
  async function saveProfile(){ try{ setError(''); setMessage(''); await api(`/admin/members/${id}`, { method:'PUT', body:JSON.stringify(form) }, 'admin'); setMessage('会员资料已保存'); await load(); }catch(err){ setError(err instanceof Error ? err.message : '保存失败'); } }
  async function toggleStatus(){ if(!detail) return; const next=detail.member.status==='active'?'disabled':'active'; try{ setError(''); setMessage(''); await api(`/admin/members/${id}/status`, { method:'PATCH', body:JSON.stringify({status:next}) }, 'admin'); setMessage('会员状态已更新'); await load(); }catch(err){ setError(err instanceof Error ? err.message : '状态更新失败'); } }
  async function adjustBalance(){ try{ setError(''); setMessage(''); await api(`/admin/members/${id}/adjust-balance`, { method:'POST', body:JSON.stringify({amount:Number(balanceAmount)}) }, 'admin'); setBalanceAmount(''); setMessage('余额已调整，资金流水已写入'); await load(); }catch(err){ setError(err instanceof Error ? err.message : '余额调整失败'); } }
  async function adjustCredit(){ try{ setError(''); setMessage(''); await api(`/admin/members/${id}/adjust-credit`, { method:'POST', body:JSON.stringify({credit_score:Number(creditScore)}) }, 'admin'); setMessage('信用分已调整'); await load(); }catch(err){ setError(err instanceof Error ? err.message : '信用分调整失败'); } }
  const m = detail?.member;
  return <AdminLayout title="会员详情" eyebrow="Task017"><section className="card admin-card detail-page"><button className="secondary" onClick={() => navigate('/admin/members')}>返回会员列表</button>{message && <p className="success">{message}</p>}{error && <p className="error">{error}</p>}{!detail && !error && <p className="empty">正在读取 SQLite 会员详情...</p>}{detail && m && <>
    <div className="detail-grid"><div><h2>基础信息</h2><p>会员ID：{m.id}</p><p>手机号：{m.phone}</p><p>昵称：{m.nickname || '-'}</p><p>真实姓名：{m.real_name || '-'}</p><p>邀请码：{m.invite_code}</p><p>等级：{m.level_name}</p><p>状态：{statusText(m.status)}</p><p>注册时间：{dateText(m.created_at)}</p><p>备注：{m.remark || '-'}</p></div><div><h2>资金信息</h2><p>当前余额：{money(m.balance)}</p><p>冻结余额：{money(m.frozen_balance)}</p><p>累计佣金：{money(m.total_commission)}</p><p>信用分：{m.credit_score ?? m.credit}</p><p>提现资料：{m.withdraw_info || '-'}</p></div><div><h2>任务统计</h2><p>总任务数：{detail.taskStats.total}</p><p>待处理任务：{detail.taskStats.pending}</p><p>已提交任务：{detail.taskStats.submitted}</p><p>已完成任务：{detail.taskStats.completed}</p><p>已驳回任务：{detail.taskStats.rejected}</p></div></div>
    <div className="detail-grid"><div><h2>编辑基础资料</h2><label>昵称<input value={form.nickname} onChange={e=>setForm({...form,nickname:e.target.value})}/></label><label>真实姓名<input value={form.real_name} onChange={e=>setForm({...form,real_name:e.target.value})}/></label><label>会员等级<select value={form.level_id} onChange={e=>setForm({...form,level_id:e.target.value})}><option value="">未分级</option>{levels.map(l=><option key={l.id} value={l.id}>{l.name}{l.status==='disabled'?'（禁用）':''}</option>)}</select></label><label>提现资料<textarea value={form.withdraw_info} onChange={e=>setForm({...form,withdraw_info:e.target.value})}/></label><label>备注<textarea value={form.remark} onChange={e=>setForm({...form,remark:e.target.value})}/></label><button onClick={saveProfile}>保存资料/备注</button></div><div><h2>会员状态</h2><button onClick={toggleStatus}>{m.status === 'active' ? '禁用会员' : '启用会员'}</button><h2>调整余额</h2><input type="number" step="0.01" placeholder="正数增加，负数扣减" value={balanceAmount} onChange={e=>setBalanceAmount(e.target.value)}/><button disabled={!balanceAmount || Number(balanceAmount) === 0} onClick={adjustBalance}>提交余额调整</button><h2>调整信用分</h2><input type="number" value={creditScore} onChange={e=>setCreditScore(e.target.value)}/><button onClick={adjustCredit}>保存信用分</button></div></div>
    <Related title="最近任务" headers={['任务号','商品','金额','佣金','状态','时间']} rows={detail.recentTasks.map((t) => [t.order_no, t.product_name || '-', money(t.amount), money(t.commission), t.status, dateText(t.created_at)])} />
    <Related title="最近资金流水" headers={['类型','金额','状态','备注','时间']} rows={detail.recentTransactions.map((t) => [t.type, money(t.amount), t.status, t.note || '-', dateText(t.created_at)])} />
    <Related title="最近客服消息" headers={['发送方','内容','已读','时间']} rows={detail.recentMessages.map((msg) => [msg.sender_type === 'admin' ? '客服' : '会员', msg.content, msg.is_read ? '已读' : '未读', dateText(msg.created_at)])} />
  </>}</section></AdminLayout>;
}

function Related({ title, headers, rows }: { title:string; headers:string[]; rows:string[][] }) {
  return <div className="related-block"><h2>{title}</h2><div className="table-wrap"><table><thead><tr>{headers.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((row, idx) => <tr key={idx}>{row.map((cell, i) => <td key={i}>{cell}</td>)}</tr>)}</tbody></table>{!rows.length && <p className="empty">暂无数据</p>}</div></div>;
}
