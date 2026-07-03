import express from 'express';
import { requireRole } from './helpers.js';

const statusValues = ['enabled', 'disabled'];
const activeWhere = "status = 'enabled'";
function cleanStatus(status = 'enabled') { return statusValues.includes(status) ? status : 'enabled'; }
function requireMember(req, res, next) { if (!req.currentUser) return res.status(401).json({ ok:false, message:'未登录' }); if (req.currentUser.session.role !== 'member') return res.status(403).json({ ok:false, message:'没有权限' }); next(); }

export function createAdminContentRouter(db) {
  const router = express.Router();
  router.use(requireRole('admin'));

  router.get('/banners', (_req, res) => res.json({ ok:true, data: db.prepare('SELECT * FROM banners ORDER BY sort_order ASC, id DESC').all() }));
  router.post('/banners', (req, res) => {
    const { title, image, link = '', sort_order = 0, status = 'enabled' } = req.body || {};
    if (!title || !image) return res.status(400).json({ ok:false, message:'标题和图片必填' });
    const r = db.prepare('INSERT INTO banners (title,image,link,sort_order,status) VALUES (?,?,?,?,?)').run(title, image, link, Number(sort_order)||0, cleanStatus(status));
    res.status(201).json({ ok:true, data: db.prepare('SELECT * FROM banners WHERE id=?').get(r.lastInsertRowid) });
  });
  router.put('/banners/:id', (req, res) => {
    const old = db.prepare('SELECT * FROM banners WHERE id=?').get(req.params.id); if (!old) return res.status(404).json({ ok:false, message:'Banner不存在' });
    const b = req.body || {}; if ((b.title ?? old.title) === '' || (b.image ?? old.image) === '') return res.status(400).json({ ok:false, message:'标题和图片必填' });
    db.prepare('UPDATE banners SET title=?, image=?, link=?, sort_order=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(b.title ?? old.title, b.image ?? old.image, b.link ?? old.link, Number(b.sort_order ?? old.sort_order)||0, cleanStatus(b.status ?? old.status), req.params.id);
    res.json({ ok:true, data: db.prepare('SELECT * FROM banners WHERE id=?').get(req.params.id) });
  });
  router.patch('/banners/:id/status', (req, res) => { const s = cleanStatus(req.body?.status); const r = db.prepare('UPDATE banners SET status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(s, req.params.id); if (!r.changes) return res.status(404).json({ ok:false, message:'Banner不存在' }); res.json({ ok:true }); });
  router.delete('/banners/:id', (req, res) => { const r = db.prepare('DELETE FROM banners WHERE id=?').run(req.params.id); if (!r.changes) return res.status(404).json({ ok:false, message:'Banner不存在' }); res.json({ ok:true }); });

  router.get('/popups', (_req, res) => res.json({ ok:true, data: db.prepare('SELECT * FROM popups ORDER BY id DESC').all() }));
  router.post('/popups', (req, res) => {
    const { title, content, image = '', target = 'home', status = 'enabled', start_at = '', end_at = '' } = req.body || {};
    if (!title || !content) return res.status(400).json({ ok:false, message:'标题和内容必填' });
    const r = db.prepare('INSERT INTO popups (title,content,image,target,status,start_at,end_at) VALUES (?,?,?,?,?,?,?)').run(title, content, image, target, cleanStatus(status), start_at, end_at);
    res.status(201).json({ ok:true, data: db.prepare('SELECT * FROM popups WHERE id=?').get(r.lastInsertRowid) });
  });
  router.put('/popups/:id', (req, res) => {
    const old = db.prepare('SELECT * FROM popups WHERE id=?').get(req.params.id); if (!old) return res.status(404).json({ ok:false, message:'弹窗不存在' }); const b=req.body||{};
    if ((b.title ?? old.title) === '' || (b.content ?? old.content) === '') return res.status(400).json({ ok:false, message:'标题和内容必填' });
    db.prepare('UPDATE popups SET title=?, content=?, image=?, target=?, status=?, start_at=?, end_at=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(b.title??old.title,b.content??old.content,b.image??old.image,b.target??old.target,cleanStatus(b.status??old.status),b.start_at??old.start_at,b.end_at??old.end_at,req.params.id);
    res.json({ ok:true, data: db.prepare('SELECT * FROM popups WHERE id=?').get(req.params.id) });
  });
  router.patch('/popups/:id/status', (req, res) => { const r=db.prepare('UPDATE popups SET status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(cleanStatus(req.body?.status), req.params.id); if(!r.changes) return res.status(404).json({ok:false,message:'弹窗不存在'}); res.json({ok:true}); });
  router.delete('/popups/:id', (req,res)=>{ db.prepare('DELETE FROM popup_reads WHERE popup_id=?').run(req.params.id); const r=db.prepare('DELETE FROM popups WHERE id=?').run(req.params.id); if(!r.changes) return res.status(404).json({ok:false,message:'弹窗不存在'}); res.json({ok:true}); });

  router.get('/text-pages', (_req,res)=>res.json({ok:true,data:db.prepare('SELECT * FROM text_pages ORDER BY id DESC').all()}));
  router.post('/text-pages',(req,res)=>{ const {slug,title,content,status='enabled'}=req.body||{}; if(!slug||!title||!content) return res.status(400).json({ok:false,message:'标识、标题和内容必填'}); try { const r=db.prepare('INSERT INTO text_pages (slug,title,content,status) VALUES (?,?,?,?)').run(slug,title,content,cleanStatus(status)); res.status(201).json({ok:true,data:db.prepare('SELECT * FROM text_pages WHERE id=?').get(r.lastInsertRowid)}); } catch { res.status(400).json({ok:false,message:'标识已存在'}); } });
  router.put('/text-pages/:id',(req,res)=>{ const old=db.prepare('SELECT * FROM text_pages WHERE id=?').get(req.params.id); if(!old) return res.status(404).json({ok:false,message:'文本页不存在'}); const b=req.body||{}; try { db.prepare('UPDATE text_pages SET slug=?, title=?, content=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(b.slug??old.slug,b.title??old.title,b.content??old.content,cleanStatus(b.status??old.status),req.params.id); res.json({ok:true,data:db.prepare('SELECT * FROM text_pages WHERE id=?').get(req.params.id)}); } catch { res.status(400).json({ok:false,message:'标识已存在'}); } });
  router.patch('/text-pages/:id/status',(req,res)=>{ const r=db.prepare('UPDATE text_pages SET status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(cleanStatus(req.body?.status),req.params.id); if(!r.changes) return res.status(404).json({ok:false,message:'文本页不存在'}); res.json({ok:true}); });
  router.delete('/text-pages/:id',(req,res)=>{ const r=db.prepare('DELETE FROM text_pages WHERE id=?').run(req.params.id); if(!r.changes) return res.status(404).json({ok:false,message:'文本页不存在'}); res.json({ok:true}); });
  return router;
}

export function createAppContentRouter(db) {
  const router = express.Router();
  router.get('/banners', requireMember, (_req,res)=>res.json({ok:true,data:db.prepare(`SELECT id,title,image,link,sort_order FROM banners WHERE ${activeWhere} ORDER BY sort_order ASC, id DESC`).all()}));
  router.get('/popups', requireMember, (req,res)=>{ const memberId=req.currentUser.user.id; const now=new Date().toISOString(); const items=db.prepare(`SELECT id,title,content,image,target FROM popups WHERE ${activeWhere} AND (start_at IS NULL OR start_at='' OR start_at<=?) AND (end_at IS NULL OR end_at='' OR end_at>=?) AND id NOT IN (SELECT popup_id FROM popup_reads WHERE member_id=?) ORDER BY id DESC`).all(now,now,memberId); res.json({ok:true,data:items}); });
  router.post('/popups/:id/read', requireMember, (req,res)=>{ const popup=db.prepare('SELECT id FROM popups WHERE id=?').get(req.params.id); if(!popup) return res.status(404).json({ok:false,message:'弹窗不存在'}); db.prepare('INSERT OR IGNORE INTO popup_reads (popup_id, member_id) VALUES (?,?)').run(req.params.id, req.currentUser.user.id); res.json({ok:true}); });
  router.get('/pages/:slug', (req,res)=>{ const page=db.prepare("SELECT slug,title,content,updated_at FROM text_pages WHERE slug=? AND status='enabled'").get(req.params.slug); if(!page) return res.status(404).json({ok:false,message:'文本页不存在'}); res.json({ok:true,data:page}); });
  return router;
}
