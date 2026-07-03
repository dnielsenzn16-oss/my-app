import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { createSocket } from '../socket';

type Message = { id:number; member_id:number; sender_type:'member'|'admin'; content:string; is_read:number; created_at:string };
const dateText = (v:string) => new Date(v).toLocaleString();

export function CustomerServicePage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [content, setContent] = useState('');
  const [status, setStatus] = useState('正在连接客服...');
  const [serviceStatus, setServiceStatus] = useState('online');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  async function load() { const [msgRes, homeRes] = await Promise.all([api('/member/messages', {}, 'member'), api('/app/home', {}, 'member')]); setMessages(msgRes.data || []); setServiceStatus(homeRes.data?.customer_service_status || 'online'); }
  useEffect(() => { load().catch(e => setError(e.message)); const conn = createSocket('member', { connected: () => setStatus('客服在线，实时通道已连接'), new_admin_reply: (msg) => setMessages(prev => prev.some(m => m.id === (msg as Message).id) ? prev : [...prev, msg as Message]) }); setStatus('客服在线，接口消息可用'); return () => conn.close(); }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);
  async function submit(e:FormEvent){ e.preventDefault(); const text=content.trim(); if(!text) return setError('请输入消息内容'); setError(''); setNotice(''); setContent(''); try{ const res=await api('/member/messages',{method:'POST',body:JSON.stringify({content:text})},'member'); setMessages(prev=>prev.some(m=>m.id===res.data.id)?prev:[...prev,res.data]); setNotice('发送成功'); }catch(err){ setContent(text); setError(err instanceof Error?err.message:'发送失败'); }}
  return <div className="member-shell with-bottom-nav service-page"><header className="member-header"><div><p className="eyebrow">在线客服</p><h1>会员联系客服</h1><p className="muted">当前客服状态：{serviceStatus === 'offline' ? 'offline 离线' : 'online 在线'} · {status}</p></div><Link className="button-link secondary-link" to="/home">返回首页</Link></header>{error&&<p className="error">{error}</p>}{notice&&<p className="success">{notice}</p>}<section className="chat-card"><div className="chat-list">{!messages.length&&<div className="empty-state">暂无聊天记录，请输入问题联系在线客服。</div>}{messages.map(msg=><div key={msg.id} className={`chat-bubble ${msg.sender_type==='member'?'mine':'theirs'}`}><strong>{msg.sender_type==='member'?'会员':'客服'}</strong><p>{msg.content}</p><span>{dateText(msg.created_at)} · {msg.is_read?'已读':'未读'}</span></div>)}<div ref={endRef}/></div><form className="chat-input" onSubmit={submit}><input value={content} maxLength={1000} onChange={e=>setContent(e.target.value)} placeholder="请输入要咨询的问题"/><button type="submit">发送</button></form></section><nav className="bottom-nav"><Link to="/home">首页</Link><Link to="/tasks">任务</Link><Link to="/customer-service">客服</Link><Link to="/profile">我的</Link></nav></div>;
}
