import { getToken, Role } from './auth';

const API_BASE = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_BASE || '/api';

export async function api(path: string, options: RequestInit = {}, role?: Role) {
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  if (role) headers.set('Authorization', `Bearer ${getToken(role)}`);
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || '请求失败');
  return data;
}
