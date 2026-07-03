export function requireRole(role) {
  return (req, res, next) => {
    if (!req.currentUser) return res.status(401).json({ ok: false, message: '未登录' });
    if (req.currentUser.session.role !== role) return res.status(403).json({ ok: false, message: '没有权限' });
    return next();
  };
}

export function now() {
  return new Date().toISOString();
}

export function nextOrderNo(prefix = 'T') {
  return `${prefix}${Date.now()}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
}

export function parsePagination(query) {
  const page = Math.max(Number(query.page || 1), 1);
  const pageSize = Math.min(Math.max(Number(query.pageSize || 20), 1), 100);
  return { page, pageSize, offset: (page - 1) * pageSize };
}

export function okList(res, items, pageInfo) {
  return res.json({ ok: true, data: items, items, ...pageInfo });
}
