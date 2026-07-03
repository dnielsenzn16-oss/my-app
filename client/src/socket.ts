import { getToken, Role } from './auth';

const apiBase = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_BASE || '/api';
const API_ORIGIN = new URL(apiBase, window.location.origin).origin;

export function createSocket(role: Role, handlers: Record<string, (payload: unknown) => void>) {
  let socket: WebSocket | null = null;
  let closed = false;
  try {
    const url = new URL(API_ORIGIN.replace(/^http/, 'ws'));
    url.pathname = '/socket.io/';
    url.search = `EIO=4&transport=websocket&token=${encodeURIComponent(getToken(role))}`;
    socket = new WebSocket(url);
    socket.onmessage = (event) => {
      const raw = String(event.data || '');
      if (raw.startsWith('0')) return socket?.send('40');
      if (raw === '2') return socket?.send('3');
      if (raw === '40') return;
      if (!raw.startsWith('42')) return;
      const [name, payload] = JSON.parse(raw.slice(2)) as [string, unknown];
      handlers[name]?.(payload);
    };
  } catch {
    socket = null;
  }
  return { close: () => { closed = true; if (socket && socket.readyState < 2) socket.close(); }, get closed() { return closed; } };
}
