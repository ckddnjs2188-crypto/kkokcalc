/* 모든 계산기가 함께 쓰는 도우미 (브라우저 + 테스트 공용) */
(function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  var R = isNode ? require('../data/rates.js') : root.RATES;
  var C = isNode ? require('./calc-core.js') : root.Calc;
  var H = { R: R, C: C, law: R.law, ext: R.ext };

  /* ---------- 숫자 ---------- */
  H.ok = function () { for (var i = 0; i < arguments.length; i++) { var n = arguments[i]; if (typeof n !== 'number' || !isFinite(n)) return false; } return true; };
  H.pos = function () { for (var i = 0; i < arguments.length; i++) { var n = arguments[i]; if (typeof n !== 'number' || !isFinite(n) || n <= 0) return false; } return true; };
  H.round = function (n, d) { var p = Math.pow(10, d || 0), x = n * p; return Math.round(x + (x >= 0 ? 1e-7 : -1e-7)) / p; }; // 부동소수 오차(63.749999…)로 반올림이 내려가는 것 방지
  H.floor10 = function (n) { return Math.floor(n / 10 + 1e-9) * 10; };
  H.floor = function (n) { return Math.floor(n + 1e-9); };
  H.clamp = function (n, a, b) { return Math.min(Math.max(n, a), b); };
  H.comma = function (n, d) { return (+H.round(n, d || 0)).toLocaleString('ko-KR', { maximumFractionDigits: d || 0 }); };
  H.won = function (n) { return H.comma(n) + '원'; };
  H.man = function (n) { // 12,345,678 → 1,234만 5,678원
    n = Math.round(n); var neg = n < 0; n = Math.abs(n);
    var eok = Math.floor(n / 1e8), man = Math.floor((n % 1e8) / 1e4), rest = n % 1e4, s = '';
    if (eok) s += H.comma(eok) + '억 ';
    if (man) s += H.comma(man) + '만 ';
    if (rest || !s) s += H.comma(rest);
    return (neg ? '-' : '') + s.trim() + '원';
  };
  H.pct = function (r, d) { return H.comma(r * 100, d === undefined ? 1 : d) + '%'; };
  H.hr = function (h) { return H.comma(h, 2) + '시간'; };
  H.hm = function (min) { min = Math.round(min); var h = Math.floor(min / 60), m = min % 60; return (h ? h + '시간' : '') + (m ? (h ? ' ' : '') + m + '분' : (h ? '' : '0분')); };
  H.esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  H.sum = function (arr) { return arr.reduce(function (a, b) { return a + (H.ok(b) ? b : 0); }, 0); };
  /** 원리금균등 월 상환액 */
  H.pmt = function (principal, yearRate, months) {
    var r = yearRate / 12;
    return r === 0 ? principal / months : principal * r / (1 - Math.pow(1 + r, -months));
  };
  /** 종합소득세 산출세액 (기본세율) */
  H.incomeTax = function (taxBase) {
    if (taxBase <= 0) return 0;
    var b = R.ext.incomeTaxBrackets;
    for (var i = 0; i < b.length; i++) if (taxBase <= b[i][0]) return Math.max(0, taxBase * b[i][1] - b[i][2]);
    return 0;
  };
  H.marginalRate = function (taxBase) {
    var b = R.ext.incomeTaxBrackets;
    for (var i = 0; i < b.length; i++) if (taxBase <= b[i][0]) return b[i][1];
    return 0.45;
  };
  /** 표준정규분포 누적확률 */
  H.normCdf = function (z) {
    var t = 1 / (1 + 0.2316419 * Math.abs(z));
    var d = 0.3989422804014327 * Math.exp(-z * z / 2);
    var p = d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return z > 0 ? 1 - p : p;
  };

  /* ---------- 날짜 (UTC 기준, 'YYYY-MM-DD') ---------- */
  H.d = function (s) {
    if (s instanceof Date) return new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate()));
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s || ''));
    return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
  };
  H.iso = function (d) { return d.toISOString().slice(0, 10); };
  H.addDays = function (d, n) { return new Date(d.getTime() + n * 86400000); };
  H.addMonths = function (d, n) {
    var y = d.getUTCFullYear(), m = d.getUTCMonth() + n, day = d.getUTCDate();
    var last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m, Math.min(day, last)));
  };
  H.days = function (a, b) { return Math.round((b - a) / 86400000); };
  /** 민법식 기간 만료일: start 부터 n개월 (해당일 전날, 해당일 없으면 말일) */
  H.periodEnd = function (start, n) {
    var t = H.addMonths(start, n);
    return t.getUTCDate() !== start.getUTCDate() ? t : H.addDays(t, -1);
  };
  /** 만 나이(개월) */
  H.monthsBetween = function (a, b) {
    var m = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());
    if (b.getUTCDate() < a.getUTCDate()) m--;
    return m;
  };
  H.kdate = function (d) { if (typeof d === 'string') d = H.d(d); return d.getUTCFullYear() + '년 ' + (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일'; };
  H.wd = function (d) { return '일월화수목금토'.charAt(d.getUTCDay()); };
  H.today = function () { var t = new Date(); return new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate())); };
  H.yr = function (y) { return C.yearRates(y); };
  H.minWage = function (y) { return C.yearRates(y).minimumWage; };
  H.Y1 = C.availableYears()[0];
  H.Y2 = C.availableYears()[C.availableYears().length - 1];

  if (isNode) module.exports = H; else root.H = H;
})(this);
