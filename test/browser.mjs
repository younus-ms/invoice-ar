/* Browser pass: drive the real UI, assert behaviour, capture screenshots,
   and render the A4 invoice to PDF for visual inspection. */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import puppeteer from 'puppeteer-core';

const require = createRequire(import.meta.url);
const Core = require('../src/core.js');

const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.resolve(here, '..');
const pwaDir = path.join(root, 'dist', 'pwa');
const shotsDir = path.join(root, 'build', 'shots');
const buildDir = path.join(root, 'build');
fs.mkdirSync(shotsDir, { recursive: true });

const CHROME = '/usr/bin/google-chrome';
const PORT = 8123;
const BASE = 'http://127.0.0.1:' + PORT + '/index.html';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json'
};

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  let file = path.join(pwaDir, url === '/' ? '/index.html' : url);
  if (!file.startsWith(pwaDir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end('not found'); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

/* ---------------- demo data ---------------- */
const logoSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="260" height="120">' +
  '<rect width="260" height="120" rx="16" fill="#0f766e"/>' +
  '<circle cx="52" cy="60" r="26" fill="#ffffff" opacity="0.9"/>' +
  '<text x="52" y="72" font-family="Noto Sans Arabic" font-size="34" font-weight="700" fill="#0f766e" text-anchor="middle">ن</text>' +
  '<text x="92" y="56" font-family="Noto Sans Arabic" font-size="28" font-weight="700" fill="#ffffff">النور</text>' +
  '<text x="92" y="84" font-family="Noto Sans Arabic" font-size="15" fill="#ccfbf1">للتصميم والطباعة</text>' +
  '</svg>';
const LOGO = 'data:image/svg+xml;base64,' + Buffer.from(logoSvg).toString('base64');

function mkInvoice(o) {
  const lines = o.lines.map((l) => ({
    desc: l.desc, qty: l.qty, price: l.price, unit: l.unit || '',
    qtyMilli: Core.parseQty(l.qty), unitCents: Core.parseAmount(l.price),
    totalCents: Core.lineTotalCents(Core.parseQty(l.qty), Core.parseAmount(l.price))
  }));
  const totals = Core.computeTotals(
    lines.map((l) => ({ qtyMilli: l.qtyMilli, unitCents: l.unitCents })),
    { discount: o.discount || { type: 'percent', valueBp: 0 }, vat: { enabled: o.vatEnabled !== false, rateBp: 1400 } }
  );
  return {
    id: 'demo-' + o.number, number: o.number, seq: o.seq,
    issueDate: o.issueDate, dueDate: o.dueDate,
    client: o.client,
    lines,
    discount: { type: (o.discount && o.discount.type) || 'percent', value: (o.discountValue || ''), bp: (o.discount && o.discount.valueBp) || 0, cents: totals.discount },
    vat: { enabled: o.vatEnabled !== false, rate: '14', rateBp: 1400, cents: totals.vat },
    totals: { subtotal: totals.subtotal, discount: totals.discount, taxable: totals.taxable, vat: totals.vat, total: totals.total },
    notes: o.notes || '', terms: o.terms || '',
    status: o.status, paidCents: o.status === 'paid' ? totals.total : (o.paidCents || 0),
    createdAt: o.createdAt || Date.now(), updatedAt: Date.now()
  };
}

const C1 = { name: 'شركة الأمل للتجارة', phone: '0100 555 8899', email: 'accounts@alamal.com', address: '٥ شارع الجمهورية، وسط البلد، القاهرة', taxId: '٢١٣-٤٥٦-٧٨٩' };
const C2 = { name: 'مطعم بيت الكشري', phone: '0111 222 3344', email: '', address: '٢٢ شارع الهرم، الجيزة', taxId: '' };
const C3 = { name: 'د. هالة منصور', phone: '0122 777 1234', email: 'hala@clinic.eg', address: 'برج النيل، المعادي', taxId: '' };

const DEMO = {
  version: 1,
  settings: {
    lang: 'ar', theme: 'light',
    business: {
      name: 'استوديو النور للتصميم', phone: '0100 123 4567', email: 'hello@alnoor.studio',
      address: '١٢ شارع التحرير، الدقي، الجيزة', taxId: '٥٤٢-١٢٣-٩٨٧', logo: LOGO
    },
    vat: { enabled: true, rateBp: 1400 },
    numbering: { prefix: 'INV-', next: 7, padding: 4, resetYearly: false, year: 2026 },
    termsDays: 30,
    defaultTerms: 'السداد خلال ٣٠ يومًا من تاريخ الفاتورة. التحويل البنكي أو المحفظة الإلكترونية.',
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
    { id: 'i3', desc: 'ساعة استشارة تصميم', unitCents: 75000, unit: 'ساعة', createdAt: 3 },
    { id: 'i4', desc: 'طباعة ١٠٠٠ كارت', unitCents: 280000, unit: 'دفعة', createdAt: 4 }
  ],
  invoices: [
    mkInvoice({
      number: 'INV-0006', seq: 6, issueDate: '2026-12-10', dueDate: '2027-01-09', client: C1,
      lines: [
        { desc: 'تصميم هوية بصرية كاملة (شعار + دليل استخدام)', qty: '1', price: '8500' },
        { desc: 'طباعة ١٠٠٠ كارت شخصي', qty: '2', price: '2800' }
      ],
      discount: { type: 'percent', valueBp: 500 }, discountValue: '5',
      status: 'unpaid', notes: 'يشمل التسليم ملفات المصدر.', terms: 'السداد خلال ٣٠ يومًا من تاريخ الفاتورة.'
    }),
    mkInvoice({
      number: 'INV-0005', seq: 5, issueDate: '2026-12-06', dueDate: '2026-12-20', client: C2,
      lines: [
        { desc: 'تصميم قائمة طعام جديدة', qty: '1', price: '3200' },
        { desc: 'تصوير أطباق (ساعة)', qty: '4.5', price: '450' }
      ],
      status: 'paid'
    }),
    mkInvoice({
      number: 'INV-0004', seq: 4, issueDate: '2026-11-28', dueDate: '2026-12-12', client: C3,
      lines: [{ desc: 'تصميم صفحة هبوط لعيادة', qty: '2', price: '3200' }],
      discount: { type: 'amount', valueCents: 50000 }, discountValue: '500',
      status: 'partial', paidCents: 300000
    }),
    mkInvoice({
      number: 'INV-0003', seq: 3, issueDate: '2026-11-20', dueDate: '2026-12-04', client: C1,
      lines: [
        { desc: 'استشارات تصميم (٣ ساعات)', qty: '3', price: '750' },
        { desc: 'تعديلات إضافية', qty: '1', price: '600' }
      ],
      status: 'paid'
    }),
    mkInvoice({
      number: 'INV-0002', seq: 2, issueDate: '2026-11-12', dueDate: '2026-11-26', client: C2,
      lines: [{ desc: 'لوحة إعلانية للمطعم', qty: '1', price: '4800' }],
      vatEnabled: false, status: 'unpaid'
    }),
    mkInvoice({
      number: 'INV-0001', seq: 1, issueDate: '2026-11-03', dueDate: '2026-11-17', client: C3,
      lines: [{ desc: 'تصميم بطاقة مواعيد العيادة', qty: '500', price: '6.5' }],
      status: 'paid'
    })
  ]
};

/* ---------------- harness ---------------- */
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail || '' });
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  :: ' + detail : ''));
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none', '--lang=ar']
});

const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

async function gotoFresh(hash) {
  await page.goto(BASE + (hash || ''), { waitUntil: 'networkidle0' });
  await page.evaluate((s) => {
    localStorage.setItem('invoice-ar.v1', JSON.stringify(s));
  }, DEMO);
  await page.reload({ waitUntil: 'networkidle0' });
}

async function shot(name, opts) {
  const p = path.join(shotsDir, name);
  await page.screenshot(Object.assign({ path: p }, opts || {}));
  return p;
}

async function setInput(sel, value) {
  await page.focus(sel);
  await page.keyboard.down('Control');
  await page.keyboard.press('KeyA');
  await page.keyboard.up('Control');
  await page.keyboard.press('Backspace');
  await page.type(sel, value);
}

/* ================= 1. Arabic phone list ================= */
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await gotoFresh();
check('invoice list renders 6 rows', (await page.$$('.inv-row')).length === 6,
  String((await page.$$('.inv-row')).length));
const dir0 = await page.evaluate(() => document.documentElement.dir);
check('Arabic UI is RTL', dir0 === 'rtl', dir0);
const statsTxt = await page.$eval('.stats', (el) => el.innerText);
check('stats show money with currency', /ج\.م/.test(statsTxt), statsTxt.replace(/\n/g, ' | '));
await shot('01-invoices-ar-phone.png', { fullPage: true });

/* ================= 2. Arabic desktop list ================= */
await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 2 });
await shot('02-invoices-ar-desktop.png', { fullPage: true });

/* ================= 3. invoice view + PDF ================= */
await page.click('.inv-row');
await page.waitForSelector('#sheet');
const wordsTxt = await page.$eval('.words-line', (el) => el.innerText);
check('sheet shows Arabic amount in words', wordsTxt.indexOf('فقط') === 0 && wordsTxt.indexOf('لا غير') > 0, wordsTxt);
const sheetTxt = await page.$eval('#sheet', (el) => el.innerText);
check('sheet has invoice number', sheetTxt.includes('INV-0006'));
check('sheet shows VAT line', /ضريبة القيمة المضافة 14%/.test(sheetTxt), 'vat row');
await shot('03-invoice-view-ar-desktop.png', { fullPage: true });

await page.pdf({
  path: path.join(buildDir, 'invoice-ar-sample.pdf'),
  format: 'A4', printBackground: true, preferCSSPageSize: true
});
check('A4 PDF written', fs.existsSync(path.join(buildDir, 'invoice-ar-sample.pdf')),
  (fs.statSync(path.join(buildDir, 'invoice-ar-sample.pdf')).size / 1024).toFixed(0) + ' KB');

/* ================= 4. new invoice through the UI ================= */
await page.goto(BASE + '#/invoices', { waitUntil: 'networkidle0' });
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.click('[data-action="new-invoice"]');
await page.waitForSelector('#client-name');
await page.type('#client-name', 'عميل تجربة آلي');
await page.type('input[data-field="line.0.desc"]', 'خدمة تصميم شاملة');
await setInput('input[data-field="line.0.qty"]', '3');
await setInput('input[data-field="line.0.price"]', '1250');
await setInput('input[data-field="discount.value"]', '10');
const totalsTxt = await page.$eval('#totals-host', (el) => el.innerText);
check('live totals: subtotal 3,750.00', totalsTxt.includes('3,750.00'), totalsTxt.replace(/\n/g, ' | '));
check('live totals: discount 375.00', totalsTxt.includes('375.00'));
check('live totals: VAT 472.50', totalsTxt.includes('472.50'));
check('live totals: total 3,847.50', totalsTxt.includes('3,847.50'));
check('live words update', /ثلاثة آلاف وثمانمئة/.test(totalsTxt), totalsTxt.split('\n').pop());
await shot('04-editor-ar-phone.png', { fullPage: true });

await page.click('[data-action="save-invoice"]');
await page.waitForFunction(() => location.hash.indexOf('#/invoice/') === 0);
const saved = await page.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('invoice-ar.v1'));
  return s.invoices.find((i) => i.client.name === 'عميل تجربة آلي');
});
check('invoice saved to storage', !!saved);
check('saved total is exact (384750 cents)', saved && saved.totals.total === 384750, saved && String(saved.totals.total));
check('saved VAT is exact (47250 cents)', saved && saved.totals.vat === 47250, saved && String(saved.totals.vat));
check('new client remembered', await page.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('invoice-ar.v1'));
  return s.clients.some((c) => c.name === 'عميل تجربة آلي');
}));
check('numbering advanced', await page.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('invoice-ar.v1'));
  return s.settings.numbering.next >= 8;
}));

/* ================= 5. status change ================= */
await page.click('.chip[data-status="paid"]');
await page.waitForFunction(() => document.querySelector('.chip[data-status="paid"].active') !== null);
const paidState = await page.evaluate(() => {
  const id = location.hash.split('/').pop();
  const s = JSON.parse(localStorage.getItem('invoice-ar.v1'));
  const inv = s.invoices.find((i) => i.id === id);
  return { status: inv.status, paid: inv.paidCents, total: inv.totals.total };
});
check('status set to paid and paid amount equals total',
  paidState.status === 'paid' && paidState.paid === paidState.total, JSON.stringify(paidState));

/* ================= 6. search and filters ================= */
await page.goto(BASE + '#/invoices', { waitUntil: 'networkidle0' });
await page.type('#q', 'الأمل');
await page.waitForFunction(() => document.querySelectorAll('.inv-row').length === 2);
check('search narrows the list to 2 invoices', (await page.$$('.inv-row')).length === 2);
await page.$eval('#q', (el) => { el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })); });
await page.click('.chip[data-filter="unpaid"]');
await page.waitForFunction(() => document.querySelectorAll('.inv-row').length === 2);
check('filter shows only unpaid', (await page.$$('.inv-row')).length === 2);
await page.click('.chip[data-filter="all"]');

/* ================= 7. English + dark ================= */
await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 2 });
await page.click('[data-action="toggle-lang"]');
await page.waitForFunction(() => document.documentElement.dir === 'ltr');
check('English switch sets LTR', (await page.evaluate(() => document.documentElement.dir)) === 'ltr');
const enTxt = await page.$eval('.tabs', (el) => el.innerText);
check('English labels render', /Invoices/.test(enTxt), enTxt.replace(/\n/g, ' '));
await shot('05-invoices-en-desktop.png', { fullPage: true });

await page.goto(BASE + '#/invoice/demo-INV-0006', { waitUntil: 'networkidle0' });
await page.waitForSelector('#sheet');
const enWords = await page.$eval('.words-line', (el) => el.innerText);
check('English amount in words on sheet', /Egyptian pounds/.test(enWords), enWords);
await shot('06-invoice-view-en-desktop.png', { fullPage: true });

await page.click('[data-action="toggle-theme"]');
await page.waitForFunction(() => document.documentElement.getAttribute('data-theme') === 'dark');
check('dark theme applies', true);
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto(BASE + '#/invoices', { waitUntil: 'networkidle0' });
await shot('07-invoices-en-dark-phone.png', { fullPage: true });

/* back to Arabic light */
await page.click('[data-action="toggle-lang"]');
await page.waitForFunction(() => document.documentElement.dir === 'rtl');
await page.click('[data-action="toggle-theme"]');
await page.waitForFunction(() => document.documentElement.getAttribute('data-theme') === 'light');

/* ================= 8. other screens ================= */
await page.goto(BASE + '#/clients', { waitUntil: 'networkidle0' });
check('clients screen lists clients', (await page.$$('.inv-row')).length >= 3);
await shot('08-clients-ar-phone.png', { fullPage: true });

await page.goto(BASE + '#/items', { waitUntil: 'networkidle0' });
check('items screen lists catalogue', (await page.$$('.inv-row')).length >= 4);
await shot('09-items-ar-phone.png', { fullPage: true });

await page.goto(BASE + '#/settings', { waitUntil: 'networkidle0' });
const setTxt = await page.$eval('#app', (el) => el.innerText);
check('settings warns about browser data', /مسح بيانات المتصفح/.test(setTxt));
check('settings has backup and CSV export', /JSON/.test(setTxt) && /CSV/.test(setTxt));
await shot('10-settings-ar-phone.png', { fullPage: true });

/* ================= 9. client picker modal ================= */
await page.goto(BASE + '#/new', { waitUntil: 'networkidle0' });
await page.click('[data-action="pick-client"]');
await page.waitForSelector('.modal');
check('client picker opens with saved clients', (await page.$$('.pick-item')).length >= 3);
await shot('11-client-picker-ar-phone.png');
await page.click('.pick-item');
await page.waitForFunction(() => !document.querySelector('.modal'));
const pickedName = await page.$eval('#client-name', (el) => el.value);
check('picking a client fills the invoice', pickedName.length > 3, pickedName);

/* ================= 10. offline (service worker) ================= */
await page.goto(BASE, { waitUntil: 'networkidle0' });
const swReady = await page.evaluate(async () => {
  if (!('serviceWorker' in navigator)) return 'unsupported';
  const reg = await navigator.serviceWorker.ready;
  return reg && reg.active ? 'active' : 'pending';
});
check('service worker active', swReady === 'active', swReady);
await page.reload({ waitUntil: 'networkidle0' });
await page.setOfflineMode(true);
let offlineOk = false;
try {
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 15000 });
  offlineOk = await page.evaluate(() => !!document.querySelector('#app .stats'));
} catch (e) {
  offlineOk = false;
}
check('app boots with the network offline', offlineOk);
await page.setOfflineMode(false);

/* ================= 11. single-file build ================= */
const single = await browser.newPage();
const singleErrors = [];
single.on('pageerror', (e) => singleErrors.push(e.message));
await single.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await single.goto('file://' + path.join(root, 'dist', 'invoice.html'), { waitUntil: 'load' });
check('single-file build loads from file://', await single.$('#app .stats') !== null);
await single.click('[data-action="new-invoice"]');
await single.waitForSelector('#client-name');
await single.type('#client-name', 'اختبار الملف الواحد');
await single.type('input[data-field="line.0.desc"]', 'بند');
await setInput2(single, 'input[data-field="line.0.price"]', '99.99');
const singleTotals = await single.$eval('#totals-host', (el) => el.innerText);
check('single file computes 99.99 + 14% = 113.99', singleTotals.includes('113.99'), singleTotals.replace(/\n/g, ' | '));
await single.click('[data-action="save-invoice"]');
await single.waitForFunction(() => location.hash.indexOf('#/invoice/') === 0);
const singleSaved = await single.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('invoice-ar.v1'));
  return s && s.invoices.length;
});
check('single file persists to localStorage', singleSaved === 1, String(singleSaved));
await single.close();

async function setInput2(p, sel, value) {
  await p.focus(sel);
  await p.keyboard.down('Control');
  await p.keyboard.press('KeyA');
  await p.keyboard.up('Control');
  await p.keyboard.press('Backspace');
  await p.type(sel, value);
}

/* ================= 12. full screen matrix: ar/en x phone/desktop ================= */
const SCREENS = [
  ['/invoices', 'invoices'], ['/clients', 'clients'], ['/items', 'items'],
  ['/settings', 'settings'], ['/invoice/demo-INV-0006', 'invoice'], ['/new', 'editor']
];
const VIEWPORTS = [
  { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true, tag: 'phone' },
  { width: 1280, height: 900, deviceScaleFactor: 2, tag: 'desktop' }
];
let overflow = [];
for (const lang of ['ar', 'en']) {
  for (const vp of VIEWPORTS) {
    await page.setViewport(vp);
    for (const [route, name] of SCREENS) {
      await page.evaluate((l) => window.__app.setLang(l), lang);
      await page.goto(BASE + '#' + route, { waitUntil: 'networkidle0' });
      await new Promise((r) => setTimeout(r, 120));
      const bad = await page.evaluate(() => {
        const d = document.documentElement;
        return d.scrollWidth - d.clientWidth;
      });
      if (bad > 1) overflow.push(lang + '/' + vp.tag + '/' + name + ' (+' + bad + 'px)');
      const full = vp.tag === 'phone' ? (name === 'editor' || name === 'settings') : true;
      await page.screenshot({ path: path.join(shotsDir, 'm-' + lang + '-' + vp.tag + '-' + name + '.png'), fullPage: full });
    }
  }
}
check('no horizontal overflow on any screen (ar/en x phone/desktop)', overflow.length === 0, overflow.join(', '));
await page.evaluate(() => window.__app.setLang('ar'));

/* ================= 12. print stress test: many rows, long text ================= */
const longDesc = 'تصميم وتنفيذ حملة إعلانية متكاملة لمنصة التواصل الاجتماعي تشمل التخطيط والتصميم والكتابة الإعلانية وإدارة الحملة لمدة شهر كامل مع تقارير أداء أسبوعية مفصلة ومراجعة نهائية مع فريق التسويق لدى العميل';
const stressLines = [];
for (let i = 1; i <= 26; i++) {
  stressLines.push({ desc: i === 3 ? longDesc : 'بند خدمة رقم ' + i + ' — وصف تفصيلي للخدمة المقدمة', qty: String(i % 5 + 1), price: String(100 + i * 7) + '.50' });
}
const stressInv = mkInvoice({
  number: 'INV-0100', seq: 100, issueDate: '2026-12-12', dueDate: '2027-01-11',
  client: Object.assign({}, C1, { name: 'شركة الأمل للتجارة والتوريدات العمومية والمقاولات' }),
  lines: stressLines, status: 'partial', paidCents: 100000,
  notes: longDesc, terms: longDesc
});
const stressState = JSON.parse(JSON.stringify(DEMO));
stressState.invoices = [stressInv];
stressState.settings.numbering.next = 101;
await page.evaluate((st) => localStorage.setItem('invoice-ar.v1', JSON.stringify(st)), stressState);
await page.setViewport({ width: 1280, height: 1000, deviceScaleFactor: 2 });
await page.goto(BASE + '#/invoice/' + stressInv.id, { waitUntil: 'networkidle0' });
await page.reload({ waitUntil: 'networkidle0' });
await page.waitForSelector('#sheet');
await page.pdf({ path: path.join(buildDir, 'invoice-ar-stress.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
check('stress PDF written', fs.existsSync(path.join(buildDir, 'invoice-ar-stress.pdf')),
  (fs.statSync(path.join(buildDir, 'invoice-ar-stress.pdf')).size / 1024).toFixed(0) + ' KB');
await shot('12-invoice-stress-desktop.png', { fullPage: true });

/* ================= summary ================= */
check('no page errors', errors.length === 0, errors.slice(0, 4).join(' || '));
check('no page errors in single file', singleErrors.length === 0, singleErrors.slice(0, 4).join(' || '));

await browser.close();
server.close();

const failed = results.filter((r) => !r.ok);
console.log('\n' + (results.length - failed.length) + '/' + results.length + ' checks passed');
fs.writeFileSync(path.join(buildDir, 'browser-report.json'), JSON.stringify(results, null, 2));
if (failed.length) process.exitCode = 1;
