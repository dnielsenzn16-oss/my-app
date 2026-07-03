import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Role, setToken } from '../auth';

export function LoginPage({ role }: { role: Role }) {
  const [account, setAccount] = useState(role === 'admin' ? 'admin' : '13541090051');
  const [password, setPassword] = useState(role === 'admin' ? 'admin123' : 'Aa112211');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      const body = role === 'admin' ? { username: account, password } : { phone: account, password };
      const data = await api(`/auth/${role}/login`, { method: 'POST', body: JSON.stringify(body) });
      setToken(role, data.token);
      navigate(role === 'admin' ? '/admin/dashboard' : '/home', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败');
    }
  }
  return (
    <main className="page-center">
      <form className="card login-card" onSubmit={submit}>
        <p className="eyebrow">{role === 'admin' ? '后台管理' : '会员前台'}</p>
        <h1>{role === 'admin' ? '管理员登录' : '会员登录'}</h1>
        <label>{role === 'admin' ? '用户名' : '手机号'}<input value={account} onChange={(e) => setAccount(e.target.value)} /></label>
        <label>密码<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {error && <p className="error">{error}</p>}
        <button type="submit">登录</button>
        <Link to={role === 'admin' ? '/login' : '/admin/login'}>{role === 'admin' ? '去会员登录' : '去后台登录'}</Link>
      </form>
    </main>
  );
}
