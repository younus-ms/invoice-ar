/* SQLite layer for the فاتورة server edition.
   Uses the built-in node:sqlite (Node 22.5+), no external packages. */
'use strict';

const { DatabaseSync } = require('node:sqlite');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const SCRYPT_KEYLEN = 64;
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

function openDb(dbPath) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA foreign_keys = ON');
  db.exec('PRAGMA busy_timeout = 5000');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      email      TEXT NOT NULL UNIQUE,
      salt       TEXT NOT NULL,
      hash       TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token      TEXT PRIMARY KEY,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
    CREATE TABLE IF NOT EXISTS docs (
      user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      rev        INTEGER NOT NULL DEFAULT 1,
      json       TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS events (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      ts         TEXT NOT NULL,
      user_id    INTEGER,
      action     TEXT NOT NULL,
      detail     TEXT
    );
  `);
  return db;
}

/* ---------------- passwords ---------------- */
function hashPassword(password, salt) {
  const useSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), useSalt, SCRYPT_KEYLEN, SCRYPT_PARAMS).toString('hex');
  return { salt: useSalt, hash };
}

function verifyPassword(password, salt, expectedHex) {
  const actual = crypto.scryptSync(String(password), salt, SCRYPT_KEYLEN, SCRYPT_PARAMS);
  const expected = Buffer.from(String(expectedHex), 'hex');
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

/* ---------------- users ---------------- */
function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function createUser(db, email, password) {
  const mail = normalizeEmail(email);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) throw new Error('invalid email');
  if (!password || String(password).length < 8) throw new Error('password must be at least 8 characters');
  const { salt, hash } = hashPassword(password);
  const now = new Date().toISOString();
  try {
    db.prepare('INSERT INTO users (email, salt, hash, created_at) VALUES (?, ?, ?, ?)').run(mail, salt, hash, now);
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) throw new Error('user already exists');
    throw e;
  }
  const user = db.prepare('SELECT id, email FROM users WHERE email = ?').get(mail);
  const empty = { version: 1, settings: {}, clients: [], items: [], invoices: [] };
  db.prepare('INSERT INTO docs (user_id, rev, json, updated_at) VALUES (?, 1, ?, ?)')
    .run(user.id, JSON.stringify(empty), now);
  return user;
}

function setPassword(db, email, password) {
  const mail = normalizeEmail(email);
  const user = db.prepare('SELECT id FROM users WHERE email = ?').get(mail);
  if (!user) throw new Error('no such user');
  if (!password || String(password).length < 8) throw new Error('password must be at least 8 characters');
  const { salt, hash } = hashPassword(password);
  db.prepare('UPDATE users SET salt = ?, hash = ? WHERE id = ?').run(salt, hash, user.id);
  // a password change ends every existing session
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
  return true;
}

function listUsers(db) {
  return db.prepare('SELECT id, email, created_at FROM users ORDER BY id').all();
}

function findUserByEmail(db, email) {
  return db.prepare('SELECT id, email, salt, hash FROM users WHERE email = ?').get(normalizeEmail(email));
}

function countUsers(db) {
  return db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
}

/* ---------------- sessions ---------------- */
function createSession(db, userId, days) {
  const token = crypto.randomBytes(32).toString('base64url');
  const now = new Date();
  const expires = new Date(now.getTime() + (days || 7) * 24 * 3600 * 1000);
  db.prepare('INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .run(token, userId, now.toISOString(), expires.toISOString());
  return { token, expiresAt: expires };
}

function getSession(db, token) {
  if (!token) return null;
  const row = db.prepare(
    'SELECT s.token, s.user_id, s.expires_at, u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?'
  ).get(token);
  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }
  return { userId: row.user_id, email: row.email, expiresAt: row.expires_at };
}

function deleteSession(db, token) {
  if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

function purgeExpiredSessions(db) {
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date().toISOString());
}

/* ---------------- documents ---------------- */
function getDoc(db, userId) {
  const row = db.prepare('SELECT rev, json, updated_at FROM docs WHERE user_id = ?').get(userId);
  if (!row) return { rev: 0, state: null, updatedAt: null };
  return { rev: row.rev, state: JSON.parse(row.json), updatedAt: row.updated_at };
}

function putDoc(db, userId, rev, state) {
  const current = db.prepare('SELECT rev FROM docs WHERE user_id = ?').get(userId);
  const currentRev = current ? current.rev : 0;
  if (Number(rev) !== currentRev) {
    const err = new Error('conflict');
    err.code = 'CONFLICT';
    err.currentRev = currentRev;
    throw err;
  }
  const now = new Date().toISOString();
  db.prepare('UPDATE docs SET rev = ?, json = ?, updated_at = ? WHERE user_id = ?')
    .run(currentRev + 1, JSON.stringify(state), now, userId);
  return currentRev + 1;
}

function logEvent(db, userId, action, detail) {
  try {
    db.prepare('INSERT INTO events (ts, user_id, action, detail) VALUES (?, ?, ?, ?)')
      .run(new Date().toISOString(), userId || null, action, detail ? String(detail).slice(0, 500) : null);
  } catch (e) { /* logging must never break a request */ }
}

/* ---------------- backup ---------------- */
function backup(db, dbPath, backupDir) {
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').replace('T', '_').slice(0, 19);
  const target = path.join(backupDir, 'invoices-' + stamp + '.db');
  // VACUUM INTO writes a consistent, single-file copy while the server runs
  db.exec("VACUUM INTO '" + target.replace(/'/g, "''") + "'");
  const bytes = fs.statSync(target).size;
  return { file: target, bytes };
}

module.exports = {
  openDb,
  hashPassword,
  verifyPassword,
  createUser,
  setPassword,
  listUsers,
  findUserByEmail,
  countUsers,
  createSession,
  getSession,
  deleteSession,
  purgeExpiredSessions,
  getDoc,
  putDoc,
  logEvent,
  backup,
  normalizeEmail
};
