import { FormEvent, useEffect, useState } from 'react';
import { api } from '../api';
import { AdminLayout } from './adminLayout';

type SettingsForm = { site_name:string; announcement:string; customer_service_status:'online'|'offline'; task_enabled:boolean; auto_dispatch_enabled:boolean };
const defaults: SettingsForm = { site_name:'推广任务平台', announcement:'欢迎使用平台，请按规则完成任务', customer_service_status:'online', task_enabled:true, auto_dispatch_enabled:false };


export function AdminSettings() {
  const [form, setForm] = useState<SettingsForm>(defaults);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  async function load() {
    setError('');
    const res = await api('/admin/settings', {}, 'admin');
    const map = Object.fromEntries((res.data || []).map((x:{key:string; value:string}) => [x.key, x.value]));
    setForm({
      site_name: String(map.site_name || defaults.site_name),
      announcement: String(map.announcement || defaults.announcement),
      customer_service_status: (map.customer_service_status === 'offline' ? 'offline' : 'online'),
      task_enabled: String(map.task_enabled ?? 'true') === 'true',
      auto_dispatch_enabled: String(map.auto_dispatch_enabled ?? 'false') === 'true',
    });
  }
  useEffect(() => { load().catch((e) => setError(e.message)); }, []);
  async function submit(e: FormEvent) {
    e.preventDefault(); setLoading(true); setMessage(''); setError('');
    try {
      await api('/admin/settings', { method:'PUT', body: JSON.stringify({ site_name: form.site_name, announcement: form.announcement, customer_service_status: form.customer_service_status, task_enabled: String(form.task_enabled), auto_dispatch_enabled: String(form.auto_dispatch_enabled) }) }, 'admin');
      setMessage('系统设置已保存，刷新页面后仍会保留。');
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : '保存失败'); }
    finally { setLoading(false); }
  }
  return <AdminLayout title="系统设置" eyebrow="Task011"><form className="card admin-card settings-form" onSubmit={submit}>
    {message && <p className="success">{message}</p>}{error && <p className="error">{error}</p>}
    <section className="settings-section"><h2>基础设置</h2><div className="settings-grid">
      <label>平台名称 site_name<input required value={form.site_name} onChange={(e) => setForm({...form, site_name:e.target.value})} /></label>
      <label>客服状态 customer_service_status<select value={form.customer_service_status} onChange={(e) => setForm({...form, customer_service_status:e.target.value as 'online'|'offline'})}><option value="online">online 在线</option><option value="offline">offline 离线</option></select></label>
      <label className="wide">首页公告 announcement<textarea required value={form.announcement} onChange={(e) => setForm({...form, announcement:e.target.value})} /></label>
      <label className="switch-row"><input type="checkbox" checked={form.task_enabled} onChange={(e) => setForm({...form, task_enabled:e.target.checked})} />任务功能开关 task_enabled（关闭后前台不创建新任务）</label>
      <label className="switch-row"><input type="checkbox" checked={form.auto_dispatch_enabled} onChange={(e) => setForm({...form, auto_dispatch_enabled:e.target.checked})} />自动抢单开关 auto_dispatch_enabled（默认关闭）</label>
    </div></section>
    <button disabled={loading} type="submit">{loading ? '保存中...' : '保存设置'}</button>
  </form></AdminLayout>;
}
