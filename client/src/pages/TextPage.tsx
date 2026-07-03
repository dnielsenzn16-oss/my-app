import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';

export function TextPage() {
  const { slug = '' } = useParams(); const [page,setPage]=useState<any>(null); const [error,setError]=useState('');
  useEffect(()=>{ api(`/app/pages/${slug}`).then(r=>setPage(r.data)).catch(e=>setError(e instanceof Error?e.message:'文本页加载失败')); },[slug]);
  return <main className="member-shell"><section className="card text-page"><Link to="/home">返回首页</Link>{error&&<p className="error">{error}</p>}{page&&<><p className="eyebrow">文本页</p><h1>{page.title}</h1><article>{page.content}</article><p className="muted">更新时间：{new Date(page.updated_at).toLocaleString()}</p></>}</section></main>;
}
