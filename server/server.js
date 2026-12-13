#!/usr/bin/env node
/* فاتورة — server edition.
   Node + SQLite, no external packages. Serves the invoice UI and a JSON API.

   Start:   node server/server.js            (or start.sh / start-windows.bat)
   Users:   node server/server.js adduser you@example.com
   Backup:  node server/server.js backup
*/
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const readline = require('node:readline');
const dbm = require('./db.js');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, 'invoices.db');
const BACKUP_DIR = process.env.BACKUP_DIR || path.join(DATA_DIR, 'backups');
const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || '127.0.0.1';
const SESSION_DAYS = Number(process.env.SESSION_DAYS || 7);
const MAX_BODY = 6 * 1024 * 1024;

/* ================= CLI ================= */
function askPassword(prompt) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl.question(prompt, (answer) => { rl.close(); resolve(answer); });
  });
}

async function cli(argv) {
  const cmd = argv[0];
  const db = dbm.openDb(DB_PATH);
  const flag = (name) => {
    const i = argv.indexOf('--' + name);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  try {
    if (cmd === 'adduser') {
      const email = argv[1];
      if (!email) { console.error('usage: adduser <email> [--password X]'); process.exit(2); }
      const password = flag('password') || await askPassword('password for ' + email + ': ');
      const user = dbm.createUser(db, email, password);
      console.log('created user', user.email);
      return;
    }
    if (cmd === 'passwd') {
      const email = argv[1];
      if (!email) { console.error('usage: passwd <email> [--password X]'); process.exit(2); }
      const password = flag('password') || await askPassword('new password for ' + email + ': ');
      dbm.setPassword(db, email, password);
      console.log('password changed for', dbm.normalizeEmail(email));
      return;
    }
    if (cmd === 'users') {
      const rows = dbm.listUsers(db);
      if (!rows.length) console.log('no users yet — run: node server/server.js adduser you@example.com');
      rows.forEach((u) => console.log(u.id, u.email, u.created_at));
      return;
    }
    if (cmd === 'backup') {
      const out = dbm.backup(db, DB_PATH, BACKUP_DIR);
      console.log('backup written:', out.file, '(' + out.bytes + ' bytes)');
      return;
    }
    console.log('commands: adduser <email> | passwd <email> | users | backup');
    console.log('no command given, so nothing else ran.');
  } finally {
    db.close();
  }
}

/* ================= helpers ================= */
function send(res, status, body, headers) {
  const payload = typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(status, Object.assign({
    'Content-Type': typeof body === 'string' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer'
  }, headers || {}));
  res.end(payload);
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let tooLarge = false;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        if (!tooLarge) {
          tooLarge = true;
          // keep draining so the client can still read the 413 answer
          reject(Object.assign(new Error('too large'), { status: 413 }));
        }
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => { if (!tooLarge) resolve(Buffer.concat(chunks).toString('utf8')); });
    req.on('error', reject);
  });
}

function parseCookies(header) {
  const out = {};
  String(header || '').split(';').forEach((part) => {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}

function validateState(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return 'state must be an object';
  if (!s.settings || typeof s.settings !== 'object' || Array.isArray(s.settings)) return 'settings must be an object';
  for (const key of ['clients', 'items', 'invoices']) {
    if (!Array.isArray(s[key])) return key + ' must be an array';
    if (s[key].length > 20000) return key + ' has too many rows';
  }
  if (JSON.stringify(s).length > MAX_BODY) return 'document too large';
  return null;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon'
};

function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath.split('?')[0]);
  if (rel === '/' || rel === '') rel = '/index.html';
  const file = path.join(PUBLIC_DIR, path.normalize(rel).replace(/^([/\\])+/, ''));
  if (!file.startsWith(PUBLIC_DIR)) { send(res, 403, 'forbidden'); return; }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { send(res, 404, 'not found'); return; }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
    });
    fs.createReadStream(file).pipe(res);
  });
}

/* ================= server ================= */
function createServer(db) {
  const attempts = new Map();   // "ip|email" -> { count, resetAt }

  // Only failed attempts count, and a success clears the record, so a normal
  // working day of logins can never lock the owner out.
  function rateBlocked(ip, email) {
    const rec = attempts.get(ip + '|' + email);
    if (!rec) return false;
    if (rec.resetAt < Date.now()) { attempts.delete(ip + '|' + email); return false; }
    return rec.count >= 10;
  }
  function rateFail(ip, email) {
    const key = ip + '|' + email;
    const now = Date.now();
    const rec = attempts.get(key);
    if (!rec || rec.resetAt < now) attempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    else rec.count += 1;
  }
  function rateClear(ip, email) { attempts.delete(ip + '|' + email); }

  function sameOrigin(req) {
    const origin = req.headers.origin;
    if (!origin) return true;                       // same-origin fetch may omit it
    try {
      const u = new URL(origin);
      return u.host === req.headers.host;
    } catch (e) { return false; }
  }

  function sessionOf(req) {
    const cookies = parseCookies(req.headers.cookie);
    return cookies.sid ? dbm.getSession(db, cookies.sid) : null;
  }

  function cookieFor(req, token, maxAgeSeconds) {
    const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
    return 'sid=' + token + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=' + maxAgeSeconds + secure;
  }

  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
    const p = url.pathname;
    const method = req.method || 'GET';

    try {
      /* ---- static ---- */
      if (method === 'GET' && !p.startsWith('/api/')) { serveStatic(req, res, p); return; }

      if (!p.startsWith('/api/')) { send(res, 405, { error: 'method not allowed' }); return; }

      /* ---- state-changing requests must be same-origin JSON ---- */
      if (method !== 'GET' && method !== 'HEAD') {
        if (!sameOrigin(req)) { send(res, 403, { error: 'bad origin' }); return; }
        const ct = String(req.headers['content-type'] || '');
        if (method !== 'POST' || p !== '/api/logout') {
          if (!ct.includes('application/json')) { send(res, 415, { error: 'expected application/json' }); return; }
        }
      }

      if (p === '/api/health') { send(res, 200, { ok: true, users: dbm.countUsers(db) }); return; }

      if (p === '/api/login' && method === 'POST') {
        const body = JSON.parse((await readBody(req, 64 * 1024)) || '{}');
        const email = dbm.normalizeEmail(body.email);
        const password = String(body.password || '');
        const ip = req.socket.remoteAddress || '';
        if (rateBlocked(ip, email)) { send(res, 429, { error: 'too many attempts, try again later' }); return; }
        const user = dbm.findUserByEmail(db, email);
        // run the hash even for unknown users so timing does not reveal accounts
        const ok = user
          ? dbm.verifyPassword(password, user.salt, user.hash)
          : dbm.verifyPassword(password, 'x', '00'.repeat(64)) && false;
        if (!ok) {
          rateFail(ip, email);
          dbm.logEvent(db, user ? user.id : null, 'login.failed', email);
          send(res, 401, { error: 'wrong email or password' });
          return;
        }
        rateClear(ip, email);
        const session = dbm.createSession(db, user.id, SESSION_DAYS);
        dbm.logEvent(db, user.id, 'login.ok', email);
        send(res, 200, { email: user.email, expiresAt: session.expiresAt },
          { 'Set-Cookie': cookieFor(req, session.token, SESSION_DAYS * 24 * 3600) });
        return;
      }

      if (p === '/api/logout' && method === 'POST') {
        const cookies = parseCookies(req.headers.cookie);
        if (cookies.sid) { dbm.deleteSession(db, cookies.sid); }
        send(res, 200, { ok: true }, { 'Set-Cookie': cookieFor(req, '', 0) });
        return;
      }

      /* ---- everything below needs a live session ---- */
      const session = sessionOf(req);
      if (!session) { send(res, 401, { error: 'not signed in' }); return; }

      if (p === '/api/me' && method === 'GET') {
        send(res, 200, { email: session.email, expiresAt: session.expiresAt });
        return;
      }

      if (p === '/api/state' && method === 'GET') {
        const doc = dbm.getDoc(db, session.userId);
        send(res, 200, { rev: doc.rev, state: doc.state, email: session.email, updatedAt: doc.updatedAt });
        return;
      }

      if (p === '/api/state' && method === 'PUT') {
        const raw = await readBody(req, MAX_BODY);
        let body;
        try { body = JSON.parse(raw); } catch (e) { send(res, 400, { error: 'invalid JSON' }); return; }
        const problem = validateState(body.state);
        if (problem) { send(res, 400, { error: problem }); return; }
        try {
          const rev = dbm.putDoc(db, session.userId, body.rev, body.state);
          send(res, 200, { rev });
        } catch (e) {
          if (e.code === 'CONFLICT') { send(res, 409, { error: 'conflict', rev: e.currentRev }); return; }
          throw e;
        }
        return;
      }

      if (p === '/api/backup' && method === 'POST') {
        const out = dbm.backup(db, DB_PATH, BACKUP_DIR);
        dbm.logEvent(db, session.userId, 'backup', out.file);
        send(res, 200, { file: path.basename(out.file), bytes: out.bytes });
        return;
      }

      send(res, 404, { error: 'no such endpoint' });
    } catch (err) {
      const status = err.status || 500;
      if (status >= 500) console.error('request failed:', err);
      send(res, status, { error: status >= 500 ? 'server error' : err.message });
    }
  });
}

/* ================= entry point ================= */
async function main() {
  const args = process.argv.slice(2);
  if (args.length) { await cli(args); return; }

  const db = dbm.openDb(DB_PATH);
  dbm.purgeExpiredSessions(db);

  // first run convenience: create a user from the environment if there are none
  if (dbm.countUsers(db) === 0 && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    dbm.createUser(db, process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
    console.log('created first user from ADMIN_EMAIL:', dbm.normalizeEmail(process.env.ADMIN_EMAIL));
  }

  const server = createServer(db);
  server.listen(PORT, HOST, () => {
    console.log('');
    console.log('  فاتورة — server edition');
    console.log('  http://' + (HOST === '0.0.0.0' ? 'localhost' : HOST) + ':' + PORT);
    console.log('  database:', DB_PATH);
    if (dbm.countUsers(db) === 0) {
      console.log('');
      console.log('  No users yet. Create one with:');
      console.log('    node server/server.js adduser you@example.com');
    }
    console.log('');
  });

  const shutdown = () => {
    server.close(() => { try { db.close(); } catch (e) {} process.exit(0); });
    setTimeout(() => process.exit(0), 2000).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  // drop expired sessions once an hour
  setInterval(() => { try { dbm.purgeExpiredSessions(db); } catch (e) {} }, 3600 * 1000).unref();
}

main().catch((err) => { console.error(err); process.exit(1); });
