/* API tests for the فاتورة server edition.
   Runs the real server against a throwaway database. */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const SERVER_DIR = path.join(__dirname, '..', 'server');
const PORT = 4300 + Math.floor(Math.random() * 400);
const BASE = 'http://127.0.0.1:' + PORT;
const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'invoice-srv-'));

const EMPTY = { version: 1, settings: { lang: 'ar' }, clients: [], items: [], invoices: [] };

function cli(args) {
  return execFileSync(process.execPath, [path.join(SERVER_DIR, 'server.js')].concat(args), {
    env: Object.assign({}, process.env, { DATA_DIR }),
    encoding: 'utf8'
  });
}

function startServer(extraEnv) {
  const child = spawn(process.execPath, [path.join(SERVER_DIR, 'server.js')], {
    env: Object.assign({}, process.env, { DATA_DIR, PORT: String(PORT) }, extraEnv || {}),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  child.stdout.resume();
  child.stderr.resume();
  return child;
}

async function waitForServer(tries) {
  for (let i = 0; i < (tries || 60); i++) {
    try {
      const res = await fetch(BASE + '/api/health');
      if (res.ok) return true;
    } catch (e) { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('server did not start');
}

function jar() {
  return { cookie: '' };
}

function api(pathname, opts) {
  opts = opts || {};
  const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
  if (opts.cookie) headers.Cookie = opts.cookie;
  return fetch(BASE + pathname, {
    method: opts.method || 'GET',
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    redirect: 'manual'
  }).then(async (res) => {
    const text = await res.text();
    let body = null;
    try { body = text ? JSON.parse(text) : null; } catch (e) { body = text; }
    return { status: res.status, body, headers: res.headers };
  });
}

async function login(email, password) {
  const res = await api('/api/login', { method: 'POST', body: { email, password } });
  const setCookie = res.headers.get('set-cookie') || '';
  const match = setCookie.match(/sid=[^;]*/);
  return { res, cookie: match ? match[0] : '' };
}

let server;

test.before(async () => {
  cli(['adduser', 'owner@example.com', '--password', 'owner-pass-123']);
  cli(['adduser', 'second@example.com', '--password', 'second-pass-123']);
  server = startServer();
  await waitForServer();
});

test.after(() => {
  if (server) server.kill('SIGTERM');
  fs.rmSync(DATA_DIR, { recursive: true, force: true });
});

/* ---------------- basics ---------------- */
test('health endpoint answers without a session', async () => {
  const res = await api('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
});

test('the UI is served with security headers', async () => {
  const res = await fetch(BASE + '/');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/html/);
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  assert.match(res.headers.get('content-security-policy') || '', /default-src 'self'/);
  const html = await res.text();
  assert.match(html, /__EDITION__="server"/);
});

test('static assets are served and traversal is refused', async () => {
  const js = await fetch(BASE + '/app.js');
  assert.equal(js.status, 200);
  assert.match(js.headers.get('content-type'), /javascript/);
  const traversal = await fetch(BASE + '/../server.js');
  assert.ok(traversal.status === 403 || traversal.status === 404, 'traversal status ' + traversal.status);
});

/* ---------------- authentication ---------------- */
test('state requires a session', async () => {
  const res = await api('/api/state');
  assert.equal(res.status, 401);
});

test('wrong password is rejected and unknown users look the same', async () => {
  const bad = await login('owner@example.com', 'nope-nope-nope');
  assert.equal(bad.res.status, 401);
  assert.equal(bad.cookie, '');
  const unknown = await login('ghost@example.com', 'nope-nope-nope');
  assert.equal(unknown.res.status, 401);
  assert.equal(unknown.res.body.error, 'wrong email or password');
});

test('SQL-injection style email does not log in and does not break the server', async () => {
  const res = await api('/api/login', { method: 'POST', body: { email: "' OR 1=1 --", password: 'x' } });
  assert.equal(res.status, 401);
  const health = await api('/api/health');
  assert.equal(health.status, 200);
});

test('login sets an HttpOnly session cookie and /api/me returns the user', async () => {
  const { res, cookie } = await login('owner@example.com', 'owner-pass-123');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('set-cookie'), /HttpOnly/);
  assert.match(res.headers.get('set-cookie'), /SameSite=Strict/);
  assert.match(cookie, /^sid=/);
  const me = await api('/api/me', { cookie });
  assert.equal(me.status, 200);
  assert.equal(me.body.email, 'owner@example.com');
});

test('failed logins are rate limited', async () => {
  let last = 0;
  for (let i = 0; i < 12; i++) {
    const res = await api('/api/login', { method: 'POST', body: { email: 'limited@example.com', password: 'bad-' + i } });
    last = res.status;
  }
  assert.equal(last, 429);
});

/* ---------------- document API ---------------- */
test('state round-trips and the revision advances', async () => {
  const { cookie } = await login('owner@example.com', 'owner-pass-123');
  const first = await api('/api/state', { cookie });
  assert.equal(first.status, 200);
  assert.equal(first.body.rev, 1);
  assert.equal(Array.isArray(first.body.state.invoices), true);

  const doc = JSON.parse(JSON.stringify(EMPTY));
  doc.clients.push({ id: 'c1', name: 'عميل الاختبار' });
  doc.invoices.push({ id: 'i1', number: 'INV-0001', totals: { total: 12345 } });

  const put = await api('/api/state', { method: 'PUT', cookie, body: { rev: first.body.rev, state: doc } });
  assert.equal(put.status, 200);
  assert.equal(put.body.rev, 2);

  const again = await api('/api/state', { cookie });
  assert.equal(again.body.rev, 2);
  assert.equal(again.body.state.clients[0].name, 'عميل الاختبار');
  assert.equal(again.body.state.invoices[0].totals.total, 12345);
});

test('a stale revision is rejected with 409 and the current revision', async () => {
  const { cookie } = await login('owner@example.com', 'owner-pass-123');
  const current = await api('/api/state', { cookie });
  const stale = current.body.rev - 1;
  const res = await api('/api/state', { method: 'PUT', cookie, body: { rev: stale, state: EMPTY } });
  assert.equal(res.status, 409);
  assert.equal(res.body.rev, current.body.rev);
});

test('malformed documents are refused', async () => {
  const { cookie } = await login('owner@example.com', 'owner-pass-123');
  const current = await api('/api/state', { cookie });
  const bad = await api('/api/state', {
    method: 'PUT', cookie, body: { rev: current.body.rev, state: { settings: {}, clients: [], items: [] } }
  });
  assert.equal(bad.status, 400);
  assert.match(bad.body.error, /invoices/);

  const notObject = await api('/api/state', { method: 'PUT', cookie, body: { rev: current.body.rev, state: [] } });
  assert.equal(notObject.status, 400);
});

test('cross-site and non-JSON writes are refused', async () => {
  const { cookie } = await login('owner@example.com', 'owner-pass-123');
  const current = await api('/api/state', { cookie });
  const crossSite = await api('/api/state', {
    method: 'PUT', cookie, headers: { Origin: 'http://evil.example' },
    body: { rev: current.body.rev, state: EMPTY }
  });
  assert.equal(crossSite.status, 403);

  const formPost = await fetch(BASE + '/api/state', {
    method: 'PUT', headers: { Cookie: cookie, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'a=1'
  });
  assert.equal(formPost.status, 415);
});

/* ---------------- isolation between users ---------------- */
test('users cannot see or touch each other\'s data', async () => {
  const owner = await login('owner@example.com', 'owner-pass-123');
  const other = await login('second@example.com', 'second-pass-123');
  assert.notEqual(owner.cookie, other.cookie);

  const ownerState = await api('/api/state', { cookie: owner.cookie });
  const otherState = await api('/api/state', { cookie: other.cookie });
  assert.equal(otherState.status, 200);
  assert.equal(otherState.body.state.clients.length, 0, 'second user starts empty');

  const otherDoc = JSON.parse(JSON.stringify(EMPTY));
  otherDoc.clients.push({ id: 'x', name: 'بيانات المستخدم الثاني' });
  const put = await api('/api/state', { method: 'PUT', cookie: other.cookie, body: { rev: otherState.body.rev, state: otherDoc } });
  assert.equal(put.status, 200);

  const ownerAfter = await api('/api/state', { cookie: owner.cookie });
  assert.equal(ownerAfter.body.rev, ownerState.body.rev, 'owner revision untouched');
  assert.equal(ownerAfter.body.state.clients.some((c) => c.name === 'بيانات المستخدم الثاني'), false);

  // and the second user's revision cannot be used to write as the owner
  const crossed = await api('/api/state', { method: 'PUT', cookie: owner.cookie, body: { rev: put.body.rev, state: EMPTY } });
  assert.ok(crossed.status === 409 || crossed.status === 200);
  if (crossed.status === 200) {
    const ownerNow = await api('/api/state', { cookie: owner.cookie });
    assert.equal(ownerNow.body.state.clients.length, 0);
  }
});

/* ---------------- sessions ---------------- */
test('logout ends the session', async () => {
  const { cookie } = await login('owner@example.com', 'owner-pass-123');
  const out = await api('/api/logout', { method: 'POST', cookie });
  assert.equal(out.status, 200);
  const after = await api('/api/state', { cookie });
  assert.equal(after.status, 401);
});

test('an expired session is refused and removed', async () => {
  const { cookie } = await login('owner@example.com', 'owner-pass-123');
  const token = cookie.replace('sid=', '');
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(path.join(DATA_DIR, 'invoices.db'));
  db.prepare('UPDATE sessions SET expires_at = ? WHERE token = ?').run(new Date(Date.now() - 1000).toISOString(), token);
  db.close();

  const res = await api('/api/state', { cookie });
  assert.equal(res.status, 401);

  const db2 = new DatabaseSync(path.join(DATA_DIR, 'invoices.db'));
  const row = db2.prepare('SELECT COUNT(*) AS n FROM sessions WHERE token = ?').get(token);
  db2.close();
  assert.equal(row.n, 0, 'expired session row deleted');
});

test('changing the password ends every existing session', async () => {
  const { cookie } = await login('second@example.com', 'second-pass-123');
  assert.equal((await api('/api/me', { cookie })).status, 200);
  cli(['passwd', 'second@example.com', '--password', 'brand-new-pass-456']);
  const after = await api('/api/me', { cookie });
  assert.equal(after.status, 401);
  const relogin = await login('second@example.com', 'brand-new-pass-456');
  assert.equal(relogin.res.status, 200);
});

/* ---------------- backup ---------------- */
test('backup writes a usable database copy', async () => {
  const { cookie } = await login('owner@example.com', 'owner-pass-123');
  const res = await api('/api/backup', { method: 'POST', cookie });
  assert.equal(res.status, 200);
  assert.match(res.body.file, /^invoices-.*\.db$/);

  const file = path.join(DATA_DIR, 'backups', res.body.file);
  assert.ok(fs.existsSync(file), 'backup file exists');
  assert.ok(fs.statSync(file).size > 0);

  const { DatabaseSync } = require('node:sqlite');
  const copy = new DatabaseSync(file);
  const users = copy.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  const docs = copy.prepare('SELECT COUNT(*) AS n FROM docs').get().n;
  copy.close();
  assert.ok(users >= 2, 'backup contains users');
  assert.ok(docs >= 2, 'backup contains documents');
});

/* ---------------- size limits ---------------- */
test('an oversized document is refused', async () => {
  const { cookie } = await login('owner@example.com', 'owner-pass-123');
  const current = await api('/api/state', { cookie });
  const huge = JSON.parse(JSON.stringify(EMPTY));
  for (let i = 0; i < 40; i++) huge.invoices.push({ id: 'i' + i, blob: 'x'.repeat(200000) });
  const res = await api('/api/state', { method: 'PUT', cookie, body: { rev: current.body.rev, state: huge } });
  assert.ok(res.status === 413 || res.status === 400, 'got ' + res.status);
});
