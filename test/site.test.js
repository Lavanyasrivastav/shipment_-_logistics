import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { openDb } from '../lib/db.js';
import { createApp } from '../server.js';

const PW = 'test-only-password', sent = [], seeded = [];
let srv, base, db, cookie;
before(async () => { db = openDb(':memory:'); srv = createApp({ db, env: { ADMIN_PASSWORD: PW }, sendMail: async (e, ref) => { sent.push([e, ref]); throw new Error('mail server down'); } }); await new Promise(r => srv.listen(0, r)); base = `http://127.0.0.1:${srv.address().port}`; });
after(() => { srv.close(); srv.closeAllConnections(); db.close(); });
const call = (p, method = 'GET', body, h = {}) => fetch(base + p, { method, redirect: 'manual', headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}), ...h }, body: body && JSON.stringify(body) });
const person = { name: 'A Test', email: 'a@example.com', phone: '9800000000' };

test('every internal link and anchor resolves', () => {
  const dir = new URL('../public/', import.meta.url), files = readdirSync(dir).filter(f => f.endsWith('.html') && f !== 'login.html');
  for (const f of files) for (const [, h] of readFileSync(new URL(f, dir), 'utf8').matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|tel:)/.test(h)) continue;
    const [p, hash] = h.split('#'), target = p.split('?')[0] || f;
    assert.ok(existsSync(new URL(target, dir)), `${f} -> ${h}`);
    if (hash) assert.match(readFileSync(new URL(target, dir), 'utf8'), new RegExp(`id="${hash}"`), `${f} -> ${h}`);
  }
});
test('old addresses redirect to pages that exist', async () => {
  for (const o of ['aboutus', 'vision_mission', 'management_desk', 'sea_freight', 'air_freight', 'hazardous_cargo', 'project_cargo_odc', 'custom_clearance', 'warehousing_distribution', 'contactus', 'enquiry_from', 'terms_condtions']) {
    const r = await call(`/${o}.html`); assert.equal(r.status, 301, o); assert.equal((await call(r.headers.get('location'))).status, 200, o);
  }
  for (const s of ['freight-forwarding', 'value-added-services']) assert.equal((await call(`/${s}.html`)).status, 200);
});
test('files outside public are not served', async () => { for (const p of ['/..%2fserver.js', '/%2e%2e/package.json', '/data/jaguar.db', '/%00', '/%E0%A4%A']) assert.equal((await call(p)).status, 404, p); });
test('enquiry is saved even when email fails, and bad input is refused', async () => {
  const r = await call('/api/enquiry', 'POST', { ...person, type: 'enquiry', message: '=HYPERLINK("x")', office: 'Delhi' });
  assert.equal(r.status, 201); assert.match((await r.json()).ref, /^E-/); assert.equal(sent.length, 1); assert.equal(db.enquiries().length, 1);
  assert.equal((await call('/api/enquiry', 'POST', { ...person, email: 'nope', message: 'x' })).status, 400);
  assert.equal((await call('/api/enquiry', 'POST', { ...person, type: 'quote' })).status, 400);
  assert.equal((await call('/api/enquiry', 'POST', { ...person, message: 'spam', website: 'x' })).status, 200);
  assert.equal(db.enquiries().length, 1);
});
test('dashboard needs a sign-in', async () => {
  for (const p of ['data', 'enquiries.csv']) assert.equal((await call('/api/admin/' + p)).status, 401);
  assert.equal((await call('/api/admin/login', 'POST', { password: 'wrong' })).status, 401);
  const r = await call('/api/admin/login', 'POST', { password: PW }); assert.equal(r.status, 200);
  cookie = r.headers.get('set-cookie').split(';')[0]; assert.equal((await call('/api/admin/data')).status, 200);
  assert.match(await (await call('/api/admin/enquiries.csv')).text(), /"'=HYPERLINK/);
});
test('shipment appears in tracking without customer name, newest update first', async () => {
  const { ref } = await (await call('/api/admin/shipments', 'POST', { mode: 'Air', origin: 'Mumbai', destination: 'Dubai', customer: 'Secret Ltd' })).json();
  await call(`/api/admin/shipments/${ref}/events`, 'POST', { date: '2026-01-02', status: 'Departed' });
  await call(`/api/admin/shipments/${ref}/events`, 'POST', { date: '2026-01-01', status: 'Collected' });
  const t = await (await call('/api/track?ref=' + ref.toLowerCase())).text(); assert.doesNotMatch(t, /Secret/); assert.equal(JSON.parse(t).events[0].status, 'Departed');
  assert.equal((await call('/api/track?ref=NOPE')).status, 404);
  assert.equal((await call('/api/admin/shipments/' + ref, 'DELETE')).status, 200); assert.equal((await call('/api/track?ref=' + ref)).status, 404);
});
test('sign-out ends the session, and guessing is limited', async () => {
  await call('/api/admin/logout', 'POST'); assert.equal((await call('/api/admin/data')).status, 401);
  let last; for (let i = 0; i < 9; i++) last = await call('/api/admin/login', 'POST', { password: 'x' }); assert.equal(last.status, 429);
});
test('dashboard stays locked with no password set', async () => {
  const s = createApp({ db, env: {}, sendMail: null }); await new Promise(r => s.listen(0, r));
  const r = await fetch(`http://127.0.0.1:${s.address().port}/api/admin/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"password":""}' }); assert.equal(r.status, 503); s.close(); s.closeAllConnections();
});
test('internal screens are only served after login', async () => {
  cookie = ''; for (const p of ['/dashboard', '/admin', '/demo/']) assert.equal((await call(p)).status, 302, p);
  assert.equal((await call('/dashboard')).headers.get('location'), '/login.html');
  for (const p of ['/dashboard/app.js', '/dashboard/data.js', '/dashboard/index.html']) assert.equal((await call(p)).status, 401, p);
  for (const p of ['/private/app.js', '/app.js', '/x/../private/data.js']) assert.equal((await call(p)).status, 404, p);
  assert.equal((await call('/api/admin/workspace', 'PUT', { version: 0, state: {} })).status, 401);
});
test('one site: enquiry source, pipeline saving and restart', async () => {
  const start = async demo => { const d = openDb(':memory:'), s = createApp({ db: d, env: { ADMIN_PASSWORD: PW }, sendMail: null, demo }); await new Promise(r => s.listen(0, r)); const at = `http://127.0.0.1:${s.address().port}`; let c = '';
    const go = (p, method = 'GET', b) => fetch(at + p, { method, redirect: 'manual', headers: { ...(b ? { 'content-type': 'application/json' } : {}), cookie: c }, body: b && JSON.stringify(b) });
    c = (await go('/api/admin/login', 'POST', { password: PW })).headers.get('set-cookie').split(';')[0]; return { go, stop: () => { s.close(); s.closeAllConnections(); d.close(); } }; };
  const live = await start(null), demo = await start({ seed: () => seeded.push(1) });
  assert.equal((await live.go('/dashboard')).status, 200); assert.equal((await live.go('/dashboard/app.js')).status, 200); assert.equal((await live.go('/dashboard/../../server.js')).status, 404);
  await live.go('/api/enquiry', 'POST', { ...person, type: 'quote', service: 'air-freight', origin: 'Pune', destination: 'Dubai', commodity: 'Valves', source: 'google-ads' });
  const data = async x => (await x.go('/api/admin/data')).json(), save = (version, state) => live.go('/api/admin/workspace', 'PUT', { version, state });
  assert.equal((await data(live)).enquiries[0].details.source, 'google-ads');
  assert.equal((await save(0, { a: 1 })).status, 200); assert.equal((await save(1, { a: 2 })).status, 200);
  assert.equal((await save(1, { a: 3 })).status, 409); assert.equal((await save(0, { a: 3 })).status, 409);
  assert.deepEqual((await data(live)).workspace, { version: 2, state: { a: 2 } });
  assert.equal((await live.go('/api/admin/reset', 'POST')).status, 404); assert.equal((await data(live)).enquiries.length, 1);
  assert.equal((await demo.go('/api/admin/reset', 'POST')).status, 200); assert.equal(seeded.length, 1);
  assert.match(await (await demo.go('/')).text(), /demobar/); assert.doesNotMatch(await (await live.go('/')).text(), /demobar/);
  live.stop(); demo.stop();
});
