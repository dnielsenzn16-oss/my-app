import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api } from '../api';
import { Role } from '../auth';

export function ProtectedRoute({ role, children }: { role: Role; children: React.ReactNode }) {
  const [status, setStatus] = useState<'loading' | 'ok' | 'deny'>('loading');
  useEffect(() => {
    api('/auth/me', {}, role).then(() => setStatus('ok')).catch(() => setStatus('deny'));
  }, [role]);
  if (status === 'loading') return <main className="page-center">校验登录状态...</main>;
  if (status === 'deny') return <Navigate to={role === 'admin' ? '/admin/login' : '/login'} replace />;
  return <>{children}</>;
}
