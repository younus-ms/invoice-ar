const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/core.js');

/* ---------------- rounding ---------------- */
test('divRoundHalfUp rounds halves away from zero', () => {
  assert.equal(C.divRoundHalfUp(5, 2), 3);
  assert.equal(C.divRoundHalfUp(4, 2), 2);
  assert.equal(C.divRoundHalfUp(-5, 2), -3);
  assert.equal(C.divRoundHalfUp(1, 3), 0);
  assert.equal(C.divRoundHalfUp(2, 3), 1);
  assert.equal(C.divRoundHalfUp(149, 100), 1);
  assert.equal(C.divRoundHalfUp(150, 100), 2);
  assert.throws(() => C.divRoundHalfUp(1, 0));
  assert.throws(() => C.divRoundHalfUp(1.5, 2));
});

/* ---------------- amount parsing ---------------- */
test('parseAmount accepts the formats a shop types', () => {
  assert.equal(C.parseAmount('1,234.56'), 123456);
  assert.equal(C.parseAmount('1234'), 123400);
  assert.equal(C.parseAmount('0'), 0);
  assert.equal(C.parseAmount('.5'), 50);
  assert.equal(C.parseAmount('1.005'), 101);      // third decimal rounds half up
  assert.equal(C.parseAmount('1.004'), 100);
  assert.equal(C.parseAmount('12,5'), 1250);      // comma as decimal separator
  assert.equal(C.parseAmount('1,234'), 123400);   // comma as thousands separator
  assert.equal(C.parseAmount('١٢٣٤'), 123400);     // Arabic-Indic digits
  assert.equal(C.parseAmount(' 1 234.50 '), 123450);
  assert.equal(C.parseAmount('-12.50'), -1250);
  assert.equal(C.parseAmount('(12.50)'), -1250);
  assert.equal(C.parseAmount('ج.م 99.99'), 9999);
  assert.equal(C.parseAmount(''), null);
  assert.equal(C.parseAmount('   '), null);
  assert.equal(C.parseAmount('abc'), null);
  assert.equal(C.parseAmount(null), null);
});

test('parseAmount never uses floating point drift', () => {
  // 0.1 + 0.2 style inputs must land on exact cents
  assert.equal(C.parseAmount('0.07'), 7);
  assert.equal(C.parseAmount('19.99'), 1999);
  assert.equal(C.parseAmount('1234567.89'), 123456789);
  for (let i = 0; i < 500; i++) {
    const s = (i / 100).toFixed(2);
    assert.equal(C.parseAmount(s), i, 'round trip ' + s);
  }
});

test('parseQty handles decimals and Arabic digits', () => {
  assert.equal(C.parseQty('1'), 1000);
  assert.equal(C.parseQty('2.5'), 2500);
  assert.equal(C.parseQty('0.333'), 333);
  assert.equal(C.parseQty('١٢'), 12000);
  assert.equal(C.parseQty(''), null);
  assert.equal(C.parseQty('x'), null);
});

/* ---------------- totals ---------------- */
test('line totals round half up per line', () => {
  assert.equal(C.lineTotalCents(2500, 10000), 25000);   // 2.5 x 100.00
  assert.equal(C.lineTotalCents(3000, 333), 999);       // 3 x 3.33
  assert.equal(C.lineTotalCents(3, 333), 1);            // 0.003 x 3.33 = 0.9999 -> 1
  assert.equal(C.lineTotalCents(1000, 0), 0);
});

test('computeTotals: no discount, 14% VAT', () => {
  const t = C.computeTotals([{ qtyMilli: 1000, unitCents: 100000 }], { vat: { enabled: true, rateBp: 1400 } });
  assert.deepEqual(t, { lineTotals: [100000], subtotal: 100000, discount: 0, taxable: 100000, vat: 14000, total: 114000 });
});

test('computeTotals: VAT rounded half up to the piastre', () => {
  const t = C.computeTotals([{ qtyMilli: 1000, unitCents: 333 }], { vat: { enabled: true, rateBp: 1400 } });
  assert.equal(t.taxable, 333);
  assert.equal(t.vat, 47);   // 46.62 -> 47
  assert.equal(t.total, 380);
});

test('computeTotals: percent discount applies before VAT', () => {
  const t = C.computeTotals([{ qtyMilli: 1000, unitCents: 1000000 }], {
    discount: { type: 'percent', valueBp: 1000 }, vat: { enabled: true, rateBp: 1400 }
  });
  assert.equal(t.subtotal, 1000000);
  assert.equal(t.discount, 100000);
  assert.equal(t.taxable, 900000);
  assert.equal(t.vat, 126000);
  assert.equal(t.total, 1026000);
});

test('computeTotals: amount discount, and discount cannot exceed subtotal', () => {
  const a = C.computeTotals([{ qtyMilli: 1000, unitCents: 50000 }], { discount: { type: 'amount', valueCents: 20000 }, vat: { enabled: false } });
  assert.equal(a.discount, 20000);
  assert.equal(a.taxable, 30000);
  assert.equal(a.vat, 0);
  assert.equal(a.total, 30000);

  const b = C.computeTotals([{ qtyMilli: 1000, unitCents: 50000 }], { discount: { type: 'amount', valueCents: 999999 }, vat: { enabled: false } });
  assert.equal(b.discount, 50000);
  assert.equal(b.total, 0);
});

test('computeTotals: percent discount clamps at 100%', () => {
  const t = C.computeTotals([{ qtyMilli: 1000, unitCents: 10000 }], { discount: { type: 'percent', valueBp: 20000 }, vat: { enabled: true, rateBp: 1400 } });
  assert.equal(t.discount, 10000);
  assert.equal(t.total, 0);
});

test('computeTotals: many fractional lines stay exact', () => {
  const lines = [
    { qtyMilli: 1500, unitCents: 12999 },  // 1.5 x 129.99 = 194.985 -> 194.99
    { qtyMilli: 2000, unitCents: 4550 },   // 91.00
    { qtyMilli: 250, unitCents: 80000 }    // 0.25 x 800 = 200.00
  ];
  const t = C.computeTotals(lines, { discount: { type: 'percent', valueBp: 500 }, vat: { enabled: true, rateBp: 1400 } });
  assert.deepEqual(t.lineTotals, [19499, 9100, 20000]);
  assert.equal(t.subtotal, 48599);
  assert.equal(t.discount, 2430);          // 2429.95 -> 2430
  assert.equal(t.taxable, 46169);
  assert.equal(t.vat, 6464);               // 6463.66 -> 6464
  assert.equal(t.total, 52633);
});

test('computeTotals: million-pound invoice is exact', () => {
  const t = C.computeTotals([{ qtyMilli: 1000, unitCents: 100000000 }], { vat: { enabled: true, rateBp: 1400 } });
  assert.equal(t.subtotal, 100000000);
  assert.equal(t.vat, 14000000);
  assert.equal(t.total, 114000000);
  assert.equal(C.formatCents(t.total), '1,140,000.00');
});

test('computeTotals: empty invoice is zero, never NaN', () => {
  const t = C.computeTotals([], { vat: { enabled: true, rateBp: 1400 } });
  assert.deepEqual(t, { lineTotals: [], subtotal: 0, discount: 0, taxable: 0, vat: 0, total: 0 });
});

/* ---------------- formatting ---------------- */
test('formatCents groups thousands and pads piastres', () => {
  assert.equal(C.formatCents(0), '0.00');
  assert.equal(C.formatCents(5), '0.05');
  assert.equal(C.formatCents(100), '1.00');
  assert.equal(C.formatCents(123456789), '1,234,567.89');
  assert.equal(C.formatCents(-123456), '-1,234.56');
  assert.equal(C.formatCents(123456, { thousands: '' }), '1234.56');
});

test('formatQty trims trailing zeros', () => {
  assert.equal(C.formatQty(1000), '1');
  assert.equal(C.formatQty(2500), '2.5');
  assert.equal(C.formatQty(2333), '2.333');
  assert.equal(C.formatQty(0), '0');
});

/* ---------------- Arabic words ---------------- */
const ar = (cents) => C.moneyToWordsAr(cents).replace(/^فقط /, '').replace(/ لا غير$/, '');

test('Arabic integers use the right forms', () => {
  assert.equal(C.intToWordsAr(0), 'صفر');
  assert.equal(C.intToWordsAr(1), 'واحد');
  assert.equal(C.intToWordsAr(11), 'أحد عشر');
  assert.equal(C.intToWordsAr(12), 'اثنا عشر');
  assert.equal(C.intToWordsAr(21), 'واحد وعشرون');
  assert.equal(C.intToWordsAr(100), 'مئة');
  assert.equal(C.intToWordsAr(200), 'مئتان');
  assert.equal(C.intToWordsAr(202), 'مئتان واثنان');
  assert.equal(C.intToWordsAr(1000), 'ألف');
  assert.equal(C.intToWordsAr(2000), 'ألفان');
  assert.equal(C.intToWordsAr(3000), 'ثلاثة آلاف');
  assert.equal(C.intToWordsAr(11000), 'أحد عشر ألفاً');
  assert.equal(C.intToWordsAr(100000), 'مئة ألف');
  assert.equal(C.intToWordsAr(1000000), 'مليون');
  assert.equal(C.intToWordsAr(2000000), 'مليونان');
  assert.equal(C.intToWordsAr(1234), 'ألف ومئتان وأربعة وثلاثون');
});

test('Arabic construct (idafa) forms before the currency noun', () => {
  assert.equal(ar(200000), 'ألفا جنيه مصري');                 // 2000 EGP
  assert.equal(ar(20000), 'مئتا جنيه مصري');                  // 200 EGP
  assert.equal(ar(1100000), 'أحد عشر ألف جنيه مصري');          // 11000 EGP
  assert.equal(ar(200000000), 'مليونا جنيه مصري');             // 2,000,000 EGP
});

test('Arabic currency agreement for pounds and piastres', () => {
  assert.equal(ar(0), 'صفر جنيه مصري');
  assert.equal(ar(100), 'جنيه مصري واحد');
  assert.equal(ar(200), 'جنيهان مصريان');
  assert.equal(ar(300), 'ثلاثة جنيهات مصرية');
  assert.equal(ar(1100), 'أحد عشر جنيهًا مصريًا');
  assert.equal(ar(2000), 'عشرون جنيهًا مصريًا');
  assert.equal(ar(10000), 'مئة جنيه مصري');
  assert.equal(ar(300000), 'ثلاثة آلاف جنيه مصري');
  assert.equal(ar(50), 'خمسون قرشًا');
  assert.equal(ar(150), 'جنيه مصري واحد وخمسون قرشًا');
  assert.equal(ar(123456), 'ألف ومئتان وأربعة وثلاثون جنيه مصري وستة وخمسون قرشًا');
});

test('Arabic words: full sentence wrapper', () => {
  assert.equal(C.moneyToWordsAr(300000), 'فقط ثلاثة آلاف جنيه مصري لا غير');
});

/* ---------------- English words ---------------- */
test('English amount in words', () => {
  assert.equal(C.moneyToWordsEn(0), 'Zero Egyptian pounds only');
  assert.equal(C.moneyToWordsEn(100), 'One Egyptian pound only');
  assert.equal(C.moneyToWordsEn(200), 'Two Egyptian pounds only');
  assert.equal(C.moneyToWordsEn(123456), 'One thousand two hundred thirty-four Egyptian pounds and fifty-six piastres only');
  assert.equal(C.moneyToWordsEn(100050), 'One thousand Egyptian pounds and fifty piastres only');
});

/* ---------------- CSV ---------------- */
test('CSV escapes quotes, commas and formula injection', () => {
  assert.equal(C.csvCell('plain'), 'plain');
  assert.equal(C.csvCell('a,b'), '"a,b"');
  assert.equal(C.csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(C.csvCell('=SUM(A1)'), "'=SUM(A1)");
  assert.equal(C.csvCell(null), '');
  const csv = C.toCsv([['a', 'b'], ['1', 'x,y']]);
  assert.equal(csv, 'a,b\r\n1,"x,y"\r\n');
});
