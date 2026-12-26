import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { openDb } from './lib/db.js';
import { mailer } from './lib/mail.js';
import { services } from './src/content.js';

const ROOT = fileURLToPath(new URL('./public', import.meta.url)), INSIDE = fileURLToPath(new URL('./private', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };
// Old addresses keep working, so search rankings and bookmarks carry over.
const MOVED = { '/aboutus.html': '/about.html', '/vision_mission.html': '/about.html', '/management_desk.html': '/about.html', '/contactus.html': '/contact.html', '/enquiry_from.html': '/contact.html#enquiry', '/terms_condtions.html': '/terms.html', '/index.html': '/' };
for (const s of services) if (s.old !== `${s.slug}.html`) MOVED['/' + s.old] = `/${s.slug}.html`;

export const STATUSES = ['New', 'In progress', 'Quoted', 'Closed'];
const DETAILS = ['office', 'service', 'origin', 'destination', 'commodity', 'ready_date', 'weight', 'volume', 'incoterm', 'packages', 'un_number', 'hazard_class', 'largest_piece', 'heaviest_piece', 'temperature', 'storage_period', 'source'];
const HEADERS = {
  'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'SAMEORIGIN',
  'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",
};
class Bad extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const str = (v, max) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max);
const isDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));

function limiter(max, windowMs) {
  const hits = new Map();
  setInterval(() => { const t = Date.now(); for (const [k, v] of hits) if (v.until < t) hits.delete(k); }, windowMs).unref();
  return ip => { const t = Date.now(); let h = hits.get(ip); if (!h || h.until < t) hits.set(ip, h = { n: 0, until: t + windowMs }); return ++h.n <= max; };
}

export function createApp({ db, env = process.env, sendMail = mailer(env), demo = null }) {
  const password = env.ADMIN_PASSWORD || '';
  const sessions = new Map();
  const okForm = limiter(8, 10 * 60e3), okTrack = limiter(40, 10 * 60e3), okLogin = limiter(8, 15 * 60e3);
  const digest = s => createHash('sha256').update(s).digest();
  const ipOf = req => (env.TRUST_PROXY === '1' && req.headers['x-forwarded-for']?.split(',').pop().trim()) || req.socket.remoteAddress;
  const sid = req => /(?:^|;\s*)jsid=([\w-]+)/.exec(req.headers.cookie || '')?.[1];
  const authed = req => { const u = sessions.get(sid(req)); return !!u && u > Date.now(); };

  const send = (res, code, body, h = {}) => { const j = typeof body === 'object' && !Buffer.isBuffer(body); res.writeHead(code, { ...HEADERS, 'content-type': j ? 'application/json' : 'text/plain; charset=utf-8', ...(j ? { 'cache-control': 'no-store' } : {}), ...h }); res.end(j ? JSON.stringify(body) : body); };
  async function json(req, max = 32768) {
    // Requiring JSON also blocks cross-site form posts.
    if (!/^application\/json/.test(req.headers['content-type'] || '')) throw new Bad(415, 'Send JSON.');
    let size = 0; const parts = [];
    for await (const c of req) { if ((size += c.length) > max) throw new Bad(413, 'That is too long to send.'); parts.push(c); }
    try { const b = JSON.parse(Buffer.concat(parts)); if (b && typeof b === 'object') return b; } catch { /* falls through */ }
    throw new Bad(400, 'We could not read that request.');
  }
  const shipmentBody = b => {
    const s = { mode: str(b.mode, 40), origin: str(b.origin, 120), destination: str(b.destination, 120), eta: str(b.eta, 10), customer: str(b.customer, 160) };
    if (!s.mode || !s.origin || !s.destination) throw new Bad(400, 'Mode, origin and destination are required.');
    if (s.eta && !isDate(s.eta)) throw new Bad(400, 'The arrival date is not valid.');
    return s;
  };

  async function api(req, res, url) {
    const p = url.pathname.slice(5), m = req.method;
    if (p === 'enquiry' && m === 'POST') {
      if (!okForm(ipOf(req))) throw new Bad(429, 'Too many requests from this connection. Please wait ten minutes or call us.');
      const b = await json(req);
      if (b.website) return send(res, 200, { ref: 'E-RECEIVED' }); // honeypot: bots think it worked
      const e = { type: b.type === 'quote' ? 'quote' : 'enquiry', name: str(b.name, 120), company: str(b.company, 160), email: str(b.email, 200), phone: str(b.phone, 40), message: str(b.message, 4000), details: {} };
      for (const k of DETAILS) { const v = str(b[k], 200); if (v) e.details[k] = v; }
      if (!e.name) throw new Bad(400, 'Please fill in your name.');
      if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(e.email)) throw new Bad(400, 'That email address looks incomplete.');
      if ((e.phone.match(/\d/g) || []).length < 7) throw new Bad(400, 'That phone number looks too short.');
      if (e.type === 'enquiry' && !e.message) throw new Bad(400, 'Please tell us what you would like to know.');
      if (e.type === 'quote' && !(e.details.service && e.details.origin && e.details.destination && e.details.commodity)) throw new Bad(400, 'Please give the service, route and commodity.');
      const ref = db.addEnquiry(e);
      if (sendMail) Promise.resolve(sendMail(e, ref)).catch(x => console.error(`Email for ${ref} failed: ${x.message}. It is saved in the dashboard.`));
      return send(res, 201, { ref });
    }
    if (p === 'track' && m === 'GET') {
      if (!okTrack(ipOf(req))) throw new Bad(429, 'Too many lookups. Please wait ten minutes or call us.');
      const s = db.shipment(str(url.searchParams.get('ref'), 40));
      if (!s) throw new Bad(404, 'No shipment with that reference.');
      return send(res, 200, { ref: s.ref, mode: s.mode, origin: s.origin, destination: s.destination, eta: s.eta, events: s.events.map(({ id, ...e }) => e) });
    }
    if (!p.startsWith('admin/')) throw new Bad(404, 'Not found.');
    const secure = env.NODE_ENV === 'production' ? '; Secure' : '';
    if (p === 'admin/login' && m === 'POST') {
      if (!password) throw new Bad(503, 'Set ADMIN_PASSWORD on the server to turn on the dashboard.');
      if (!okLogin(ipOf(req))) throw new Bad(429, 'Too many attempts. Wait 15 minutes.');
      const b = await json(req);
      if (!timingSafeEqual(digest(str(b.password, 500)), digest(password))) throw new Bad(401, 'That password is not right.');
      const id = randomBytes(32).toString('base64url'); sessions.set(id, Date.now() + 8 * 3600e3);
      return send(res, 200, { ok: true }, { 'set-cookie': `jsid=${id}; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800${secure}` });
    }
    if (!authed(req)) throw new Bad(401, 'Please sign in.');
    if (p === 'admin/logout' && m === 'POST') { sessions.delete(sid(req)); return send(res, 200, { ok: true }, { 'set-cookie': 'jsid=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0' }); }
    if (p === 'admin/data' && m === 'GET') return send(res, 200, { enquiries: db.enquiries(), shipments: db.shipments(), statuses: STATUSES, email: !!sendMail, demo: !!demo, workspace: db.workspace() });
    if (p === 'admin/workspace' && m === 'PUT') {
      const b = await json(req, 1e6); if (!Number.isInteger(b.version) || !b.state || typeof b.state !== 'object') throw new Bad(400, 'We could not read that request.');
      if (!db.saveWorkspace(b.version, b.state)) throw new Bad(409, 'Someone else changed this at the same time. The latest version is loaded, so please repeat your last step.');
      return send(res, 200, { version: b.version + 1 });
    }
    if (p === 'admin/reset' && m === 'POST' && demo) { db.wipe(); demo.seed(db); return send(res, 200, { ok: true }); }
    if (p === 'admin/enquiries.csv' && m === 'GET') {
      const cols = ['ref', 'created_at', 'type', 'status', 'name', 'company', 'email', 'phone', 'message', 'note'];
      // A leading quote stops spreadsheets from running a visitor's text as a formula.
      const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
      const csv = [[...cols, ...DETAILS].join(','), ...db.enquiries().map(e => [...cols.map(c => cell(e[c])), ...DETAILS.map(d => cell(e.details[d]))].join(','))].join('\r\n');
      return send(res, 200, '\ufeff' + csv, { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="enquiries.csv"', 'cache-control': 'no-store' });
    }
    let x;
    if ((x = /^admin\/enquiries\/(\d+)$/.exec(p))) {
      if (m === 'PATCH') { const b = await json(req); if (!STATUSES.includes(b.status)) throw new Bad(400, 'Unknown status.'); if (!db.updateEnquiry(+x[1], b.status, str(b.note, 4000))) throw new Bad(404, 'Not found.'); return send(res, 200, { ok: true }); }
      if (m === 'DELETE') { if (!db.deleteEnquiry(+x[1])) throw new Bad(404, 'Not found.'); return send(res, 200, { ok: true }); }
    }
    if (p === 'admin/shipments' && m === 'POST') {
      const b = await json(req), s = shipmentBody(b); s.ref = str(b.ref, 40).toUpperCase();
      if (s.ref && !/^[A-Z0-9][A-Z0-9/-]{4,39}$/.test(s.ref)) throw new Bad(400, 'References need at least 5 letters or digits.');
      if (s.ref && db.shipment(s.ref)) throw new Bad(409, 'That reference is already in use.');
      return send(res, 201, { ref: db.addShipment(s) });
    }
    if ((x = /^admin\/shipments\/([^/]+)(\/events(?:\/(\d+))?)?$/.exec(p))) {
      const ref = decodeURIComponent(x[1]); if (!db.shipment(ref)) throw new Bad(404, 'Not found.');
      if (!x[2] && m === 'PUT') { db.updateShipment(ref, shipmentBody(await json(req))); return send(res, 200, { ok: true }); }
      if (!x[2] && m === 'DELETE') { db.deleteShipment(ref); return send(res, 200, { ok: true }); }
      if (x[2] && !x[3] && m === 'POST') {
        const b = await json(req), e = { date: str(b.date, 10), status: str(b.status, 120), location: str(b.location, 120), note: str(b.note, 500) };
        if (!isDate(e.date) || !e.status) throw new Bad(400, 'An update needs a date and a status.');
        db.addEvent(ref, e); return send(res, 201, { ok: true });
      }
      if (x[3] && m === 'DELETE') { db.deleteEvent(ref, +x[3]); return send(res, 200, { ok: true }); }
    }
    throw new Bad(404, 'Not found.');
  }

  async function page(req, res, url) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
    const at = url.pathname.replace(/\/$/, '');
    if (at === '/admin' || at === '/demo') return send(res, 302, '', { location: '/dashboard' });
    if (at === '/login.html' && authed(req)) return send(res, 302, '', { location: '/dashboard' });
    if (at === '/dashboard' || at.startsWith('/dashboard/')) {
      // Internal screens live outside public/ and need a login
      if (!authed(req)) return at === '/dashboard' ? send(res, 302, '', { location: '/login.html' }) : send(res, 401, 'Please log in.');
      const name = at === '/dashboard' ? 'index.html' : at.slice(11);
      if (!['index.html', 'app.js', 'data.js', 'dashboard.css'].includes(name)) return send(res, 404, 'Not found');
      return send(res, 200, await readFile(join(INSIDE, name)), { 'content-type': TYPES[extname(name)], 'cache-control': 'no-store' });
    }
    if (Object.hasOwn(MOVED, url.pathname)) return send(res, 301, '', { location: MOVED[url.pathname] });
    let p; try { p = decodeURIComponent(url.pathname); } catch { p = '/bad-address'; }
    if (p === '/') p = '/index.html'; else if (!extname(p)) p += '.html';
    const file = normalize(join(ROOT, p)), type = TYPES[extname(file)];
    try {
      if (!type || !file.startsWith(ROOT + sep) || p.includes('\0')) throw 0;
      let body = await readFile(file);
      if (demo && type === TYPES['.html'] && p !== '/login.html') body = Buffer.from(String(body).replace('<header class="top">', '<div class="demobar">Demo site with made-up data. Nothing is emailed, paid or booked.</div>\n<header class="top">'));
      send(res, 200, body, { 'content-type': type, 'cache-control': url.searchParams.has('v') || type === 'font/woff2' ? 'public, max-age=31536000, immutable' : 'no-cache' });
    } catch { send(res, 404, await readFile(join(ROOT, '404.html')), { 'content-type': TYPES['.html'] }); }
  }

  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x');
      await (url.pathname.startsWith('/api/') ? api(req, res, url) : page(req, res, url));
    } catch (e) {
      if (!(e instanceof Bad)) console.error(e);
      if (!res.headersSent) send(res, e instanceof Bad ? e.code : 500, { error: e instanceof Bad ? e.message : 'Something went wrong on our side.' });
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const db = openDb(process.env.DB_FILE || 'data/jaguar.db'), port = process.env.PORT || 3000;
  createApp({ db }).listen(port, () => {
    console.log(`Site:  http://localhost:${port}\nLogin: http://localhost:${port}/dashboard`);
    if (!process.env.ADMIN_PASSWORD) console.log('ADMIN_PASSWORD is not set, so the dashboard is locked. See .env.example.');
    if (!process.env.SMTP_HOST) console.log('SMTP is not set. Enquiries are saved but not emailed.');
  });
}
