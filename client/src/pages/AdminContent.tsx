import { FormEvent, useEffect, useState } from 'react';
import { api } from '../api';
import { AdminLayout } from './adminLayout';

type Status = 'enabled' | 'disabled';
type Kind = 'banners' | 'popups' | 'text-pages';
type Item = Record<string, any> & { id:number; status:Status; created_at:string };
const configs = {
  banners: { title:'Banner 管理', add:'新增 Banner', fields:[['title','标题'],['image','图片路径'],['link','链接'],['sort_order','排序','number']] },
  popups: { title:'弹窗管理', add:'新增弹窗', fields:[['title','标题'],['content','内容','textarea'],['image','图片路径'],['target','目标'],['start_at','开始时间'],['end_at','结束时间']] },
  'text-pages': { title:'文本管理', add:'新增文本页', fields:[['slug','标识'],['title','标题'],['content','内容','textarea']] },
} as const;
const empty = { banners:{title:'',image:'',link:'',sort_order:0,status:'enabled'}, popups:{title:'',content:'',image:'',target:'home',status:'enabled',start_at:'',end_at:''}, 'text-pages':{slug:'',title:'',content:'',status:'enabled'} } as const;

function AdminContentPage({ kind }: { kind: Kind }) {
  const cfg = configs[kind];
  const [items, setItems] = useState<Item[]>([]); const [error,setError]=useState(''); const [modal,setModal]=useState<null|'create'|'edit'>(null); const [current,setCurrent]=useState<Item|null>(null); const [form,setForm]=useState<any>(empty[kind]); const [saving,setSaving]=useState(false);
  async function load(){ try { const r=await api(`/admin/${kind}`,{},'admin'); setItems(r.data||[]); } catch(e){ setError(e instanceof Error?e.message:'加载失败'); } }
  useEffect(()=>{ load(); },[kind]);
  function openCreate(){ setCurrent(null); setForm(empty[kind]); setModal('create'); setError(''); }
  function openEdit(item:Item){ setCurrent(item); setForm({...empty[kind],...item}); setModal('edit'); setError(''); }
  async function submit(e:FormEvent){ e.preventDefault(); setSaving(true); setError(''); try { await api(modal==='edit'&&current?`/admin/${kind}/${current.id}`:`/admin/${kind}`, { method: modal==='edit'?'PUT':'POST', body: JSON.stringify(form) }, 'admin'); setModal(null); await load(); } catch(e){ setError(e instanceof Error?e.message:'保存失败'); } finally { setSaving(false); } }
  async function toggle(item:Item){ await api(`/admin/${kind}/${item.id}/status`, { method:'PATCH', body:JSON.stringify({status:item.status==='enabled'?'disabled':'enabled'}) }, 'admin'); await load(); }
  async function remove(item:Item){ if(!confirm(`确认删除「${item.title || item.slug}」？`)) return; await api(`/admin/${kind}/${item.id}`, { method:'DELETE' }, 'admin'); await load(); }
  return <AdminLayout title={cfg.title} eyebrow="Task016"><section className="card admin-card"><div className="toolbar simple-toolbar"><button onClick={openCreate}>{cfg.add}</button></div>{error&&<p className="error">{error}</p>}<div className="table-wrap"><table><thead><tr>{kind==='banners'&&<th>图片</th>}<th>标题</th>{kind==='text-pages'&&<th>标识</th>}{kind==='banners'&&<th>链接</th>}{kind==='popups'&&<th>内容</th>}<th>状态</th><th>排序/目标</th><th>创建时间</th><th>操作</th></tr></thead><tbody>{items.map(item=><tr key={item.id}>{kind==='banners'&&<td><img className="product-thumb" src={item.image} alt={item.title}/></td>}<td>{item.title}</td>{kind==='text-pages'&&<td>{item.slug}</td>}{kind==='banners'&&<td>{item.link||'-'}</td>}{kind==='popups'&&<td className="content-cell">{item.content}</td>}<td><span className={`status ${item.status}`}>{item.status==='enabled'?'启用':'禁用'}</span></td><td>{kind==='banners'?item.sort_order:(item.target||'-')}</td><td>{new Date(item.created_at).toLocaleString()}</td><td className="actions"><button onClick={()=>openEdit(item)}>编辑</button><button onClick={()=>toggle(item)}>{item.status==='enabled'?'禁用':'启用'}</button><button className="danger" onClick={()=>remove(item)}>删除</button></td></tr>)}</tbody></table>{!items.length&&<p className="empty">暂无数据</p>}</div></section>{modal&&<div className="modal-backdrop"><div className="modal"><button className="close" onClick={()=>setModal(null)}>×</button><form onSubmit={submit} className="product-form"><h2>{modal==='edit'?'编辑':'新增'}</h2>{cfg.fields.map(([name,label,type])=><label key={name}>{label}{type==='textarea'?<textarea required={['title','content'].includes(name)} value={form[name]??''} onChange={e=>setForm({...form,[name]:e.target.value})}/>:<input required={['title','image','slug'].includes(name)} type={type==='number'?'number':'text'} value={form[name]??''} onChange={e=>setForm({...form,[name]:type==='number'?Number(e.target.value):e.target.value})}/>}</label>)}<label>状态<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option value="enabled">启用</option><option value="disabled">禁用</option></select></label><button type="submit" disabled={saving}>{saving?'保存中...':'保存'}</button></form></div></div>}</AdminLayout>;
}
export const AdminBanners=()=> <AdminContentPage kind="banners" />;
export const AdminPopups=()=> <AdminContentPage kind="popups" />;
export const AdminTextPages=()=> <AdminContentPage kind="text-pages" />;
