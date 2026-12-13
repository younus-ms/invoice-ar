/* ============================================================
   invoice-ar core: money math, Arabic/English amount in words.
   Pure functions, no DOM. Loaded as a classic script in the
   browser (defines window.Core) and via require() in tests.
   All money is integer minor units (piastres = 1/100 EGP).
   ============================================================ */
var Core = (function () {
  'use strict';

  /* ---------- integer rounding ---------- */

  // Round n/d to an integer, halves away from zero. Integer math only.
  function divRoundHalfUp(n, d) {
    if (!Number.isInteger(n) || !Number.isInteger(d)) throw new TypeError('divRoundHalfUp needs integers');
    if (d <= 0) throw new RangeError('divRoundHalfUp divisor must be > 0');
    var neg = n < 0;
    var a = Math.abs(n);
    var q = Math.floor(a / d);
    var r = a - q * d;
    if (r * 2 >= d) q += 1;
    return neg ? -q : q;
  }

  /* ---------- parsing ---------- */

  function toAsciiDigits(s) {
    return String(s)
      .replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) - 0x06F0); });
  }

  // Parse a user-typed amount into integer minor units. Returns null when unusable.
  // Accepts: "1,234.56", "1234", "1234,5", " 1 234.5 ", Arabic-Indic digits,
  // "(12.50)" and "-12.50". More than 2 decimals rounds half up.
  function parseAmount(input) {
    if (input === null || input === undefined) return null;
    var s = toAsciiDigits(input).trim();
    if (!s) return null;
    s = s.replace(/[\s\u00A0\u2009\u202F]/g, '');
    var neg = false;
    if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
    if (s.charAt(0) === '-') { neg = true; s = s.slice(1); }
    else if (s.charAt(0) === '+') s = s.slice(1);
    s = s.replace(/[^0-9.,]/g, '');
    if (!s || !/[0-9]/.test(s)) return null;
    var lastDot = s.lastIndexOf('.');
    var lastComma = s.lastIndexOf(',');
    var decIdx = Math.max(lastDot, lastComma);
    var intPart, fracPart;
    if (decIdx === -1) {
      intPart = s; fracPart = '';
    } else {
      var after = s.length - decIdx - 1;
      var sepCount = (s.match(/[.,]/g) || []).length;
      // A dot is a decimal separator. A comma is decimal only with 1-2
      // digits after it; otherwise it groups thousands (1,234).
      var isDecimal = s.charAt(decIdx) === '.' ? true : after <= 2;
      if (sepCount > 1 && after > 2) isDecimal = false;
      if (isDecimal) {
        intPart = s.slice(0, decIdx).replace(/[.,]/g, '');
        fracPart = s.slice(decIdx + 1);
      } else {
        intPart = s.replace(/[.,]/g, '');
        fracPart = '';
      }
    }
    if (intPart === '') intPart = '0';
    if (!/^[0-9]+$/.test(intPart)) return null;
    if (fracPart && !/^[0-9]+$/.test(fracPart)) return null;
    var cents = Number(intPart) * 100;
    if (fracPart) {
      var two = (fracPart + '00').slice(0, 2);
      cents += Number(two);
      if (fracPart.length > 2 && Number(fracPart.charAt(2)) >= 5) cents += 1;
    }
    if (!Number.isSafeInteger(cents) || cents > 1e15) return null;
    return neg ? -cents : cents;
  }

  // Parse a quantity into thousandths (3 decimals), same conventions.
  function parseQty(input) {
    if (input === null || input === undefined) return null;
    var s = toAsciiDigits(input).trim();
    if (!s) return null;
    s = s.replace(/[\s\u00A0\u2009\u202F]/g, '');
    var neg = false;
    if (s.charAt(0) === '-') { neg = true; s = s.slice(1); }
    s = s.replace(/[^0-9.,]/g, '');
    if (!s || !/[0-9]/.test(s)) return null;
    var decIdx = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
    var intPart, fracPart;
    if (decIdx === -1) { intPart = s; fracPart = ''; }
    else {
      var afterQ = s.length - decIdx - 1;
      var sepsQ = (s.match(/[.,]/g) || []).length;
      var decQ = s.charAt(decIdx) === '.' ? true : afterQ <= 3;
      if (sepsQ > 1 && afterQ > 3) decQ = false;
      if (decQ) { intPart = s.slice(0, decIdx).replace(/[.,]/g, ''); fracPart = s.slice(decIdx + 1); }
      else { intPart = s.replace(/[.,]/g, ''); fracPart = ''; }
    }
    if (intPart === '') intPart = '0';
    if (!/^[0-9]+$/.test(intPart)) return null;
    if (fracPart && !/^[0-9]+$/.test(fracPart)) return null;
    var milli = Number(intPart) * 1000;
    if (fracPart) {
      var three = (fracPart + '000').slice(0, 3);
      milli += Number(three);
      if (fracPart.length > 3 && Number(fracPart.charAt(3)) >= 5) milli += 1;
    }
    if (!Number.isSafeInteger(milli) || milli > 1e15) return null;
    return neg ? -milli : milli;
  }

  /* ---------- formatting ---------- */

  function formatCents(cents, opts) {
    opts = opts || {};
    var digits = opts.decimals === 0 ? 0 : 2;
    var neg = cents < 0;
    var a = Math.abs(Math.round(cents));
    var whole = Math.floor(a / 100);
    var frac = a % 100;
    var th = opts.thousands === undefined ? ',' : String(opts.thousands);
    var s = th ? String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, th) : String(whole);
    if (digits === 2) s += '.' + (frac < 10 ? '0' + frac : String(frac));
    return (neg ? '-' : '') + s;
  }

  function formatQty(milli) {
    if (!Number.isFinite(milli)) return '';
    var whole = Math.floor(Math.abs(milli) / 1000);
    var frac = Math.abs(milli) % 1000;
    var s = String(whole);
    if (frac) {
      var f = ('00' + frac).slice(-3).replace(/0+$/, '');
      s += '.' + f;
    }
    return (milli < 0 ? '-' : '') + s;
  }

  /* ---------- totals ---------- */

  function lineTotalCents(qtyMilli, unitCents) {
    return divRoundHalfUp(qtyMilli * unitCents, 1000);
  }

  // lines: [{qtyMilli, unitCents}]
  // opts: {discount: {type:'percent'|'amount', valueBp?, valueCents?}, vat:{enabled, rateBp}}
  function computeTotals(lines, opts) {
    opts = opts || {};
    var lineTotals = [];
    var subtotal = 0;
    for (var i = 0; i < lines.length; i++) {
      var t = lineTotalCents(lines[i].qtyMilli || 0, lines[i].unitCents || 0);
      lineTotals.push(t);
      subtotal += t;
    }
    var discount = 0;
    var d = opts.discount;
    if (d && d.type === 'percent') {
      var bp = Math.round(d.valueBp || 0);
      if (bp < 0) bp = 0;
      if (bp > 10000) bp = 10000;
      discount = divRoundHalfUp(subtotal * bp, 10000);
    } else if (d && d.type === 'amount') {
      discount = Math.round(d.valueCents || 0);
    }
    if (discount < 0) discount = 0;
    if (discount > subtotal) discount = subtotal;
    var taxable = subtotal - discount;
    var vat = 0;
    if (opts.vat && opts.vat.enabled) {
      var rate = Math.round(opts.vat.rateBp || 0);
      if (rate < 0) rate = 0;
      vat = divRoundHalfUp(taxable * rate, 10000);
    }
    return {
      lineTotals: lineTotals,
      subtotal: subtotal,
      discount: discount,
      taxable: taxable,
      vat: vat,
      total: taxable + vat
    };
  }

  /* ---------- Arabic integers ---------- */

  var AR_ONES = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
  var AR_TEENS = ['عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر',
    'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
  var AR_TENS = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
  var AR_HUNDREDS = ['', 'مئة', 'مئتان', 'ثلاثمئة', 'أربعمئة', 'خمسمئة', 'ستمئة', 'سبعمئة', 'ثمانمئة', 'تسعمئة'];

  var AR_SCALES = [
    { one: 'ألف', two: 'ألفان', twoConstruct: 'ألفا', few: 'آلاف', many: 'ألفاً' },
    { one: 'مليون', two: 'مليونان', twoConstruct: 'مليونا', few: 'ملايين', many: 'مليوناً' },
    { one: 'مليار', two: 'ملياران', twoConstruct: 'مليارا', few: 'مليارات', many: 'ملياراً' },
    { one: 'ترليون', two: 'ترليونان', twoConstruct: 'ترليونا', few: 'ترليونات', many: 'ترليوناً' }
  ];

  // 1..999 -> words, masculine forms.
  // construct: the word is followed by a counted noun (مئتا ألف / مئتا جنيه).
  function groupToWordsAr(g, opts) {
    opts = opts || {};
    var out = [];
    var h = Math.floor(g / 100);
    var r = g % 100;
    if (h) out.push(h === 2 && r === 0 && opts.construct ? 'مئتا' : AR_HUNDREDS[h]);
    if (r) {
      if (r < 10) out.push(AR_ONES[r]);
      else if (r < 20) out.push(AR_TEENS[r - 10]);
      else {
        var u = r % 10;
        var t = Math.floor(r / 10);
        if (u) out.push(AR_ONES[u] + ' و' + AR_TENS[t]);
        else out.push(AR_TENS[t]);
      }
    }
    return out.join(' و');
  }

  // Integer to Arabic words.
  // construct:true is the idafa form used when a counted noun follows
  // (ألفا جنيه / مليونا جنيه / أحد عشر ألف جنيه / مئتا جنيه).
  function intToWordsAr(n, opts) {
    opts = opts || {};
    var construct = !!opts.construct;
    n = Math.round(Math.abs(n));
    if (n === 0) return 'صفر';
    if (n >= 1e15) return String(n);
    var parts = [];
    var idx = 0;
    var rest = n;
    var lowest = true;
    while (rest > 0) {
      var g = rest % 1000;
      rest = Math.floor(rest / 1000);
      if (g === 0) { idx++; continue; }
      var isLowest = lowest;
      lowest = false;
      if (idx === 0) {
        parts.unshift(groupToWordsAr(g, { construct: construct && isLowest }));
      } else {
        var sc = AR_SCALES[idx - 1];
        if (g === 1) parts.unshift(sc.one);
        else if (g === 2) parts.unshift(construct && isLowest ? sc.twoConstruct : sc.two);
        else if (g <= 10) parts.unshift(groupToWordsAr(g) + ' ' + sc.few);
        else if (g <= 99) parts.unshift(groupToWordsAr(g) + ' ' + (construct && isLowest ? sc.one : sc.many));
        else parts.unshift(groupToWordsAr(g) + ' ' + sc.one);
      }
      idx++;
    }
    return parts.join(' و');
  }

  // Currency units used in words.
  var AR_EGP = {
    one: 'جنيه', two: 'جنيهان', few: 'جنيهات', many: 'جنيهًا',
    adjOne: 'مصري', adjTwo: 'مصريان', adjFew: 'مصرية', adjMany: 'مصريًا',
    name: 'جنيه مصري'
  };
  var AR_PIASTRE = {
    one: 'قرش', two: 'قرشان', few: 'قروش', many: 'قرشًا',
    adjOne: '', adjTwo: '', adjFew: '', adjMany: '',
    name: 'قرش'
  };

  // Arabic counted-noun agreement: 1 واحد, 2 dual, 3-10 plural, 11-99
  // singular accusative (tamyiz), 100+ singular nominative.
  function unitPhraseAr(n, u) {
    if (n === 1) return u.one + (u.adjOne ? ' ' + u.adjOne : '') + ' واحد';
    if (n === 2) return u.two + (u.adjTwo ? ' ' + u.adjTwo : '');
    if (n >= 3 && n <= 10) return intToWordsAr(n) + ' ' + u.few + (u.adjFew ? ' ' + u.adjFew : '');
    if (n <= 99) return intToWordsAr(n) + ' ' + u.many + (u.adjMany ? ' ' + u.adjMany : '');
    return intToWordsAr(n, { construct: true }) + ' ' + u.name;
  }

  // cents -> "فقط ثلاثة آلاف وخمسمئة جنيه مصري وستون قرشًا لا غير"
  function moneyToWordsAr(cents, opts) {
    opts = opts || {};
    var major = opts.major || AR_EGP;
    var minor = opts.minor || AR_PIASTRE;
    var prefix = opts.prefix === undefined ? 'فقط ' : opts.prefix;
    var suffix = opts.suffix === undefined ? ' لا غير' : opts.suffix;
    var total = Math.abs(Math.round(cents));
    var pounds = Math.floor(total / 100);
    var piastres = total % 100;
    var segs = [];
    if (pounds > 0) segs.push(unitPhraseAr(pounds, major));
    if (piastres > 0) segs.push(unitPhraseAr(piastres, minor));
    if (!segs.length) return prefix + 'صفر ' + major.name + suffix;
    return prefix + segs.join(' و') + suffix;
  }

  /* ---------- English integers ---------- */

  var EN_ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
    'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  var EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  var EN_SCALES = ['', 'thousand', 'million', 'billion', 'trillion'];

  function enGroup(g) {
    var out = [];
    var h = Math.floor(g / 100);
    var r = g % 100;
    if (h) out.push(EN_ONES[h] + ' hundred');
    if (r) {
      if (r < 20) out.push(EN_ONES[r]);
      else {
        var u = r % 10;
        out.push(EN_TENS[Math.floor(r / 10)] + (u ? '-' + EN_ONES[u] : ''));
      }
    }
    return out.join(' ');
  }

  function intToWordsEn(n) {
    n = Math.round(Math.abs(n));
    if (n === 0) return 'zero';
    if (n >= 1e15) return String(n);
    var parts = [];
    var idx = 0;
    var rest = n;
    while (rest > 0) {
      var g = rest % 1000;
      rest = Math.floor(rest / 1000);
      if (g) {
        var w = enGroup(g);
        if (EN_SCALES[idx]) w += ' ' + EN_SCALES[idx];
        parts.unshift(w);
      }
      idx++;
    }
    return parts.join(' ');
  }

  var EN_EGP = { major: 'Egyptian pound', majorPlural: 'Egyptian pounds', minor: 'piastre', minorPlural: 'piastres' };

  function moneyToWordsEn(cents, opts) {
    opts = opts || {};
    var u = {
      major: opts.major || EN_EGP.major,
      majorPlural: opts.majorPlural || EN_EGP.majorPlural,
      minor: opts.minor || EN_EGP.minor,
      minorPlural: opts.minorPlural || EN_EGP.minorPlural
    };
    var total = Math.abs(Math.round(cents));
    var pounds = Math.floor(total / 100);
    var piastres = total % 100;
    var segs = [];
    if (pounds > 0) segs.push(intToWordsEn(pounds) + ' ' + (pounds === 1 ? u.major : u.majorPlural));
    if (piastres > 0) segs.push(intToWordsEn(piastres) + ' ' + (piastres === 1 ? u.minor : u.minorPlural));
    var s = segs.length ? segs.join(' and ') : 'zero ' + u.majorPlural;
    s = s.charAt(0).toUpperCase() + s.slice(1);
    return s + ' only';
  }

  /* ---------- CSV ---------- */

  function csvCell(v) {
    var s = v === null || v === undefined ? '' : String(v);
    if (/^[=+\-@]/.test(s)) s = "'" + s; // formula-injection guard
    if (/[",\r\n;]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function toCsv(rows) {
    return rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n';
  }

  return {
    divRoundHalfUp: divRoundHalfUp,
    toAsciiDigits: toAsciiDigits,
    parseAmount: parseAmount,
    parseQty: parseQty,
    formatCents: formatCents,
    formatQty: formatQty,
    lineTotalCents: lineTotalCents,
    computeTotals: computeTotals,
    intToWordsAr: intToWordsAr,
    moneyToWordsAr: moneyToWordsAr,
    intToWordsEn: intToWordsEn,
    moneyToWordsEn: moneyToWordsEn,
    csvCell: csvCell,
    toCsv: toCsv,
    AR_EGP: AR_EGP,
    AR_PIASTRE: AR_PIASTRE
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Core;
