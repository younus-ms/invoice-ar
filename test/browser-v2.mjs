/* Browser pass for the two v2 editions.
   server: real server + real login + real API, screenshots and PDF.
   file:   File System Access API driven through a contract-compatible fake
           handle (the OS file picker cannot be automated), plus the iOS
           manual save/open path driven end to end. */
'use strict';

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import puppeteer from 'puppeteer-core';

const require = createRequire(import.meta.url);
const Core = require('../src/core.js');

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.join(HERE, '..');
const SHOTS = path.join(ROOT, 'build', 'shots-v2');
fs.mkdirSync(SHOTS, { recursive: true });

const CHROME = '/usr/bin/google-chrome';
const PORT = 4400 + Math.floor(Math.random() * 300);
const BASE = 'http://127.0.0.1:' + PORT;
const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'invoice-v2-'));

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail || '' });
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  :: ' + detail : ''));
}

/* ---------------- demo document ---------------- */
const logoSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="260" height="120">' +
  '<rect width="260" height="120" rx="16" fill="#0f766e"/>' +
  '<text x="92" y="58" font-family="Noto Sans Arabic" font-size="28" font-weight="700" fill="#ffffff">النور</text>' +
  '<text x="92" y="86" font-family="Noto Sans Arabic" font-size="15" fill="#ccfbf1">للتصميم والطباعة</text></svg>';
const LOGO = 'data:image/svg+xml;base64,' + Buffer.from(logoSvg).toString('base64');

function mkInvoice(o) {
  const lines = o.lines.map((l) => ({
    desc: l.desc, qty: l.qty, price: l.price, unit: '',
    qtyMilli: Core.parseQty(l.qty), unitCents: Core.parseAmount(l.price),
    totalCents: Core.lineTotalCents(Core.parseQty(l.qty), Core.parseAmount(l.price))
  }));
  const totals = Core.computeTotals(
    lines.map((l) => ({ qtyMilli: l.qtyMilli, unitCents: l.unitCents })),
    { discount: o.discount || { type: 'percent', valueBp: 0 }, vat: { enabled: true, rateBp: 1400 } }
  );
  return {
    id: 'demo-' + o.number, number: o.number, seq: o.seq,
    issueDate: o.issueDate, dueDate: o.dueDate, client: o.client, lines,
    discount: { type: 'percent', value: '', bp: 0, cents: totals.discount },
    vat: { enabled: true, rate: '14', rateBp: 1400, cents: totals.vat },
    totals: { subtotal: totals.subtotal, discount: totals.discount, taxable: totals.taxable, vat: totals.vat, total: totals.total },
    notes: o.notes || '', terms: o.terms || '',
    status: o.status, paidCents: o.status === 'paid' ? totals.total : (o.paidCents || 0),
    createdAt: Date.now(), updatedAt: Date.now()
  };
}

const C1 = { name: 'شركة الأمل للتجارة', phone: '0100 555 8899', email: 'accounts@alamal.com', address: '٥ شارع الجمهورية، وسط البلد، القاهرة', taxId: '٢١٣-٤٥٦-٧٨٩' };
const C2 = { name: 'مطعم بيت الكشري', phone: '0111 222 3344', email: '', address: '٢٢ شارع الهرم، الجيزة', taxId: '' };
const C3 = { name: 'د. هالة منصور', phone: '0122 777 1234', email: 'hala@clinic.eg', address: 'برج النيل، المعادي', taxId: '' };

const DEMO = {
  version: 1,
  settings: {
    lang: 'ar', theme: 'light',
    business: { name: 'استوديو النور للتصميم', phone: '0100 123 4567', email: 'hello@alnoor.studio', address: '١٢ شارع التحرير، الدقي، الجيزة', taxId: '٥٤٢-١٢٣-٩٨٧', logo: LOGO },
    vat: { enabled: true, rateBp: 1400 },
    numbering: { prefix: 'INV-', next: 7, padding: 4, resetYearly: false, year: 2026 },
    termsDays: 30,
    defaultTerms: 'السداد خلال ٣٠ يومًا من تاريخ الفاتورة.',
    defaultNotes: ''
  },
  clients: [
    Object.assign({ id: 'c1', createdAt: 1 }, C1),
    Object.assign({ id: 'c2', createdAt: 2 }, C2),
    Object.assign({ id: 'c3', createdAt: 3 }, C3)
  ],
  items: [
    { id: 'i1', desc: 'تصميم هوية بصرية كاملة', unitCents: 850000, unit: 'مشروع', createdAt: 1 },
    { id: 'i2', desc: 'تصميم صفحة ويب', unitCents: 320000, unit: 'صفحة', createdAt: 2 },
    { id: 'i3', desc: 'ساعة استشارة تصميم', unitCents: 75000, unit: 'ساعة', createdAt: 3 }
  ],
  invoices: [
    mkInvoice({
      number: 'INV-0006', seq: 6, issueDate: '2026-12-10', dueDate: '2027-01-09', client: C1,
      lines: [
        { desc: 'تصميم هوية بصرية كاملة (شعار + دليل استخدام)', qty: '1', price: '8500' },
        { desc: 'طباعة ١٠٠٠ كارت شخصي', qty: '2', price: '2800' }
      ],
      discount: { type: 'percent', valueBp: 500 },
      status: 'unpaid', notes: 'يشمل التسليم ملفات المصدر.', terms: 'السداد خلال ٣٠ يومًا من تاريخ الفاتورة.'
    }),
    mkInvoice({
      number: 'INV-0005', seq: 5, issueDate: '2026-12-06', dueDate: '2026-12-20', client: C2,
      lines: [{ desc: 'تصميم قائمة طعام جديدة', qty: '1', price: '3200' }, { desc: 'تصوير أطباق (ساعة)', qty: '4.5', price: '450' }],
      status: 'paid'
    }),
    mkInvoice({
      number: 'INV-0004', seq: 4, issueDate: '2026-11-28', dueDate: '2026-12-12', client: C3,
      lines: [{ desc: 'تصميم صفحة هبوط لعيادة', qty: '2', price: '3200' }],
      status: 'partial', paidCents: 300000
    })
  ]
};

/* ---------------- server helpers ---------------- */
function apiFetch(pathname, opts) {
  opts = opts || {};
  const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
  return fetch(BASE + pathname, {
    method: opts.method || 'GET', headers, body: opts.body === undefined ? undefined : JSON.stringify(opts.body)
  }).then(async (res) => ({ status: res.status, body: await res.json().catch(() => null), headers: res.headers }));
}

async function waitFor(url, tries) {
  for (let i = 0; i < (tries || 60); i++) {
    try { const r = await fetch(url); if (r.ok) return true; } catch (e) {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('server did not start');
}

(async () => {
  /* ================= 1. server edition ================= */
  execFileSync(process.execPath, [path.join(ROOT, 'server', 'server.js'), 'adduser', 'owner@example.com', '--password', 'owner-pass-123'],
    { env: Object.assign({}, process.env, { DATA_DIR }), stdio: 'ignore' });

  const serverProc = spawn(process.execPath, [path.join(ROOT, 'server', 'server.js')], {
    env: Object.assign({}, process.env, { DATA_DIR, PORT: String(PORT) }), stdio: 'ignore'
  });
  await waitFor(BASE + '/api/health');

  // seed the owner's document through the real API
  const login = await apiFetch('/api/login', { method: 'POST', body: { email: 'owner@example.com', password: 'owner-pass-123' } });
  const cookie = (login.headers.get('set-cookie') || '').match(/sid=[^;]*/)[0];
  const state0 = await apiFetch('/api/state', { headers: { Cookie: cookie } });
  const seeded = await apiFetch('/api/state', { method: 'PUT', headers: { Cookie: cookie }, body: { rev: state0.body.rev, state: DEMO } });
  check('seeded the server document through the API', seeded.status === 200, 'rev ' + (seeded.body && seeded.body.rev));

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  global.__browser = browser;
  global.__serverProc = serverProc;
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  await page.goto(BASE + '/', { waitUntil: 'networkidle0' });
  check('server edition shows the login gate first', await page.$('#login-email') !== null);
  await page.screenshot({ path: path.join(SHOTS, 'v2-server-01-login.png') });

  await page.type('#login-email', 'owner@example.com');
  await page.type('#login-password', 'wrong-password');
  await page.click('[data-action="do-login"]');
  await page.waitForFunction(() => (document.getElementById('login-error') || {}).textContent !== '');
  check('wrong password shows an error and stays on the gate', await page.$('#login-email') !== null);

  await page.evaluate(() => { document.getElementById('login-password').value = ''; });
  await page.type('#login-password', 'owner-pass-123');
  await page.click('[data-action="do-login"]');
  await page.waitForSelector('.inv-row', { timeout: 15000 });
  check('login opens the invoice list', (await page.$$('.inv-row')).length === 3, String((await page.$$('.inv-row')).length));
  const bar = await page.$eval('#store-bar', (el) => el.innerText);
  check('storage bar names the signed-in user', bar.includes('owner@example.com'), bar);
  await page.screenshot({ path: path.join(SHOTS, 'v2-server-02-list.png'), fullPage: true });

  // create an invoice through the UI and confirm the server stored it
  await page.click('[data-action="new-invoice"]');
  await page.waitForSelector('#client-name');
  await page.type('#client-name', 'عميل من الواجهة');
  await page.type('input[data-field="line.0.desc"]', 'خدمة تصميم');
  await page.focus('input[data-field="line.0.qty"]');
  await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control');
  await page.type('input[data-field="line.0.qty"]', '3');
  await page.focus('input[data-field="line.0.price"]');
  await page.type('input[data-field="line.0.price"]', '1250');
  const totals = await page.$eval('#totals-host', (el) => el.innerText);
  check('live totals match hand calculation', totals.includes('3,750.00') && totals.includes('525.00') && totals.includes('4,275.00'), totals.replace(/\n/g, ' | '));
  await page.click('[data-action="save-invoice"]');
  await page.waitForFunction(() => location.hash.indexOf('#/invoice/') === 0);

  await new Promise((r) => setTimeout(r, 600));
  const stored = await apiFetch('/api/state', { headers: { Cookie: cookie } });
  const saved = stored.body.state.invoices.find((i) => i.client && i.client.name === 'عميل من الواجهة');
  check('the API stored the invoice created in the UI', !!saved && saved.totals.total === 427500,
    saved ? String(saved.totals.total) : 'missing');
  check('server revision advanced', stored.body.rev > seeded.body.rev, seeded.body.rev + ' -> ' + stored.body.rev);

  await page.reload({ waitUntil: 'networkidle0' });
  await page.waitForSelector('#sheet', { timeout: 20000 });
  const afterReload = await page.$eval('#sheet', (el) => el.innerText);
  check('the invoice survives a page reload', afterReload.includes('عميل من الواجهة'), afterReload.slice(0, 60));

  await page.goto(BASE + '/#/invoice/demo-INV-0006', { waitUntil: 'networkidle0' });
  await page.waitForSelector('#sheet');
  await page.setViewport({ width: 1280, height: 1000, deviceScaleFactor: 2 });
  await page.screenshot({ path: path.join(SHOTS, 'v2-server-03-invoice.png'), fullPage: true });
  await page.pdf({ path: path.join(ROOT, 'build', 'v2-server-invoice.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
  check('server edition PDF written', fs.existsSync(path.join(ROOT, 'build', 'v2-server-invoice.pdf')));

  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.goto(BASE + '/#/settings', { waitUntil: 'networkidle0' });
  const settingsText = await page.$eval('#app', (el) => el.innerText);
  check('settings names the server database as the store', /قاعدة بيانات الخادم/.test(settingsText));
  await page.screenshot({ path: path.join(SHOTS, 'v2-server-04-settings.png'), fullPage: true });

  await page.click('[data-action="logout"]');
  await page.waitForSelector('#login-email', { timeout: 15000 });
  check('sign out returns to the login gate', await page.$('#login-email') !== null);
  check('no page errors on the server edition', errors.length === 0, errors.slice(0, 3).join(' | '));

  /* ================= 2. local-file edition: File System Access API ================= */
  const fileServer = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    const file = path.join(ROOT, 'dist', 'file', url === '/' ? 'index.html' : url);
    if (!file.startsWith(path.join(ROOT, 'dist', 'file')) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); res.end('not found'); return;
    }
    const ext = path.extname(file);
    const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.png': 'image/png' }[ext] || 'text/plain';
    res.writeHead(200, { 'Content-Type': mime });
    fs.createReadStream(file).pipe(res);
  });
  const FILE_PORT = PORT + 1;
  await new Promise((r) => fileServer.listen(FILE_PORT, '127.0.0.1', r));
  const FILE_BASE = 'http://127.0.0.1:' + FILE_PORT + '/';

  const filePage = await browser.newPage();
  const fileErrors = [];
  filePage.on('pageerror', (e) => fileErrors.push(e.message));
  await filePage.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  // a fake FileSystemFileHandle: plain own properties (so IndexedDB can clone
  // it) with the real methods on the prototype, backed by localStorage.
  await filePage.evaluateOnNewDocument(() => {
    const DISK = 'fake-fsa-disk';
    function FakeHandle(name) { this.__fake = true; this.name = name; this.kind = 'file'; }
    FakeHandle.prototype.queryPermission = function () { return Promise.resolve('granted'); };
    FakeHandle.prototype.requestPermission = function () { return Promise.resolve('granted'); };
    FakeHandle.prototype.getFile = function () {
      return Promise.resolve(new File([localStorage.getItem(DISK) || ''], this.name, { type: 'application/json' }));
    };
    FakeHandle.prototype.createWritable = function () {
      let buf = '';
      return Promise.resolve({
        write: (t) => { buf += t; return Promise.resolve(); },
        close: () => { localStorage.setItem(DISK, buf); return Promise.resolve(); }
      });
    };
    window.showSaveFilePicker = () => Promise.resolve(new FakeHandle('فواتير.json'));
    window.showOpenFilePicker = () => Promise.resolve([new FakeHandle('فواتير.json')]);
    window.__fakeDisk = () => localStorage.getItem(DISK);

    // IndexedDB drops prototypes, so rebuild the handle when it comes back
    const originalGet = IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get = function (key) {
      const req = originalGet.call(this, key);
      req.addEventListener('success', () => {
        const v = req.result;
        if (v && v.__fake && typeof v.queryPermission !== 'function') {
          Object.defineProperty(req, 'result', { value: new FakeHandle(v.name), configurable: true });
        }
      });
      return req;
    };
  });

  await filePage.goto('' + FILE_BASE + '', { waitUntil: 'networkidle0' });
  check('file edition asks for a data file first', await filePage.$('[data-action="pick-new-file"]') !== null);
  await filePage.screenshot({ path: path.join(SHOTS, 'v2-file-01-pick.png') });

  await filePage.click('[data-action="pick-new-file"]');
  await filePage.waitForSelector('[data-action="new-invoice"]', { timeout: 15000 });
  check('picking a file opens the app', true);
  const barText = await filePage.$eval('#store-bar', (el) => el.innerText);
  check('storage bar shows the chosen file and auto-save', /فواتير\.json/.test(barText) && /حفظ تلقائي/.test(barText), barText);

  await filePage.click('[data-action="new-invoice"]');
  await filePage.waitForSelector('#client-name');
  await filePage.type('#client-name', 'عميل الملف المحلي');
  await filePage.type('input[data-field="line.0.desc"]', 'بند تجربة');
  await filePage.focus('input[data-field="line.0.price"]');
  await filePage.type('input[data-field="line.0.price"]', '99.99');
  await filePage.click('[data-action="save-invoice"]');
  await filePage.waitForFunction(() => location.hash.indexOf('#/invoice/') === 0);
  await new Promise((r) => setTimeout(r, 900));   // let the debounced write land

  const disk = await filePage.evaluate(() => window.__fakeDisk());
  let parsed = null;
  try { parsed = JSON.parse(disk || 'null'); } catch (e) { parsed = null; }
  check('auto-save wrote the document into the chosen file', !!parsed && parsed.invoices.length === 1,
    parsed ? parsed.invoices.length + ' invoice(s)' : 'no file content');
  check('the file holds exact money values', !!parsed && parsed.invoices[0].totals.total === 11399,
    parsed ? String(parsed.invoices[0].totals.total) : '');

  await filePage.reload({ waitUntil: 'networkidle0' });
  await filePage.waitForSelector('#sheet', { timeout: 20000 });
  const reopened = await filePage.$eval('#sheet', (el) => el.innerText);
  check('reloading reopens the same file and shows the invoice', reopened.includes('عميل الملف المحلي'), reopened.slice(0, 50));
  await filePage.evaluate(() => { location.hash = '#/invoices'; });
  await filePage.waitForSelector('.inv-row', { timeout: 10000 });
  check('the reopened file lists the invoice', (await filePage.$$('.inv-row')).length === 1);
  await filePage.screenshot({ path: path.join(SHOTS, 'v2-file-02-list.png'), fullPage: true });

  /* ================= 3. local-file edition: iOS manual save/open ================= */
  const manualPage = await browser.newPage();
  const manualErrors = [];
  manualPage.on('pageerror', (e) => manualErrors.push(e.message));
  await manualPage.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await manualPage.evaluateOnNewDocument(() => {
    // Safari on iOS: no File System Access API at all
    delete window.showSaveFilePicker;
    delete window.showOpenFilePicker;
    // keep the exact bytes the app hands to the browser for the save
    const origCreate = URL.createObjectURL.bind(URL);
    URL.createObjectURL = function (blob) {
      if (blob && blob.type === 'application/json') {
        blob.text().then((t) => { window.__lastSavedJson = t; });
      }
      return origCreate(blob);
    };
  });
  await manualPage.goto('' + FILE_BASE + '', { waitUntil: 'networkidle0' });
  check('iOS-style browser gets the manual mode gate', await manualPage.$('[data-action="start-empty"]') !== null);
  const manualNote = await manualPage.$eval('.notice', (el) => el.innerText);
  check('manual gate explains there is no automatic saving', /لا يوجد حفظ تلقائي/.test(manualNote));
  await manualPage.screenshot({ path: path.join(SHOTS, 'v2-file-03-manual-gate.png') });

  await manualPage.click('[data-action="start-empty"]');
  await manualPage.waitForSelector('[data-action="new-invoice"]', { timeout: 15000 });
  const manualBar = await manualPage.$eval('#store-bar', (el) => el.innerText);
  check('manual mode warns before anything is saved', /لم تُحفظ/.test(manualBar), manualBar);

  await manualPage.click('[data-action="new-invoice"]');
  await manualPage.waitForSelector('#client-name');
  await manualPage.type('#client-name', 'عميل سفاري');
  await manualPage.type('input[data-field="line.0.desc"]', 'خدمة');
  await manualPage.focus('input[data-field="line.0.price"]');
  await manualPage.type('input[data-field="line.0.price"]', '500');
  await manualPage.click('[data-action="save-invoice"]');
  await manualPage.waitForFunction(() => location.hash.indexOf('#/invoice/') === 0);
  const afterSaveBar = await manualPage.$eval('#store-bar', (el) => el.innerText);
  check('manual mode still reports unsaved changes after saving an invoice', /لم تُحفظ/.test(afterSaveBar), afterSaveBar);

  // press the manual save button and capture the downloaded file
  const downloadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'invoice-dl-'));
  const browserCdp = await browser.target().createCDPSession();
  await browserCdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadDir, eventsEnabled: true });
  await manualPage.click('[data-action="manual-save"]');
  let downloaded = null;
  for (let i = 0; i < 60; i++) {
    const files = fs.readdirSync(downloadDir).filter((f) => f.endsWith('.json'));
    if (files.length) { downloaded = path.join(downloadDir, files[0]); break; }
    await new Promise((r) => setTimeout(r, 150));
  }
  const capturedText = await manualPage.evaluate(() => window.__lastSavedJson || '');
  const savedPath = downloaded || (capturedText ? path.join(downloadDir, 'فواتير.json') : null);
  if (!downloaded && capturedText) fs.writeFileSync(savedPath, capturedText, 'utf8');
  check('manual save hands the browser a JSON file to store', !!savedPath,
    downloaded ? 'download: ' + path.basename(downloaded) : (capturedText ? 'captured ' + capturedText.length + ' bytes' : 'nothing'));
  const savedDoc = savedPath ? JSON.parse(fs.readFileSync(savedPath, 'utf8')) : null;
  check('the saved file contains the invoice with exact totals',
    !!savedDoc && savedDoc.invoices[0].totals.total === 57000,
    savedDoc ? String(savedDoc.invoices[0].totals.total) : 'none');
  const savedBar = await manualPage.$eval('#store-bar', (el) => el.innerText);
  check('bar reports saved after the manual save', /محفوظ/.test(savedBar), savedBar);

  // reopen that file in a fresh page, the way the user would next time
  const reopenPage = await browser.newPage();
  await reopenPage.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await reopenPage.evaluateOnNewDocument(() => { delete window.showSaveFilePicker; delete window.showOpenFilePicker; });
  await reopenPage.goto('' + FILE_BASE + '', { waitUntil: 'networkidle0' });
  // headless Chrome will not attach files to a hidden input through CDP, so the
  // test hands the page a real File object the way the picker would.
  const savedText = fs.readFileSync(savedPath, 'utf8');
  await reopenPage.waitForSelector('#manual-file', { timeout: 15000 });
  await reopenPage.evaluate((text) => {
    const file = new File([text], 'فواتير.json', { type: 'application/json' });
    const dt = new DataTransfer();
    dt.items.add(file);
    const el = document.getElementById('manual-file');
    el.files = dt.files;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, savedText);
  await reopenPage.waitForSelector('.inv-row', { timeout: 15000 });
  const reopenedManual = await reopenPage.$$eval('.inv-row', (rows) => rows.map((r) => r.innerText).join(' '));
  check('opening the saved file brings the invoice back', reopenedManual.includes('عميل سفاري'), reopenedManual.slice(0, 80));
  await reopenPage.screenshot({ path: path.join(SHOTS, 'v2-file-04-manual-reopened.png'), fullPage: true });

  check('no page errors in the file edition', fileErrors.length === 0, fileErrors.slice(0, 3).join(' | '));
  check('no page errors in manual mode', manualErrors.length === 0, manualErrors.slice(0, 3).join(' | '));

  await browser.close();
  serverProc.kill('SIGTERM');
  fileServer.close();
  fs.rmSync(DATA_DIR, { recursive: true, force: true });

  const failed = results.filter((r) => !r.ok);
  console.log('\n' + (results.length - failed.length) + '/' + results.length + ' checks passed');
  fs.writeFileSync(path.join(ROOT, 'build', 'browser-v2-report.json'), JSON.stringify(results, null, 2));
  if (failed.length) process.exitCode = 1;
})().catch(async (err) => {
  console.error('FAILED:', err && err.stack ? err.stack : err);
  try { if (global.__browser) await global.__browser.close(); } catch (e) {}
  try { if (global.__serverProc) global.__serverProc.kill('SIGTERM'); } catch (e) {}
  process.exit(1);
});
