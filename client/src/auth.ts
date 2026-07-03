export type Role = 'member' | 'admin';

export type User = {
  id: number;
  username: string;
  phone?: string;
  balance?: number;
  credit?: number;
  nickname?: string;
  total_commission?: number;
  role: Role;
};

export function getToken(role: Role) {
  return localStorage.getItem(`${role}_token`) || '';
}

export function setToken(role: Role, token: string) {
  localStorage.setItem(`${role}_token`, token);
}

export function clearToken(role: Role) {
  localStorage.removeItem(`${role}_token`);
}
