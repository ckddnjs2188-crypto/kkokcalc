/* 모든 계산기(js/calcs/*.js) 자동 검사
 * 실행: node tests/run-spec-tests.js
 * - 각 계산기의 tests(손으로 계산한 정답)를 확인하고
 * - 기본값으로 실행했을 때 오류 없이 결과가 나오는지 확인합니다. */
var fs = require('fs'), path = require('path');
var H = require('../js/helpers.js'), E = require('../js/engine.js');
var dir = path.join(__dirname, '../js/calcs');
var pass = 0, fail = 0, count = 0, slugs = {};
function same(a, b) { return typeof b === 'number' ? Math.abs(a - b) < 0.51 : a === b; }
fs.readdirSync(dir).filter(function (f) { return f.endsWith('.js'); }).sort().forEach(function (f) {
  require(path.join(dir, f)).forEach(function (s) {
    count++;
    if (slugs[s.slug]) { fail++; console.log('✗ 중복 slug', s.slug); }
    slugs[s.slug] = 1;
    ['name', 'short', 'desc', 'lead', 'inputs', 'run', 'article', 'faqs'].forEach(function (k) { if (!s[k]) { fail++; console.log('✗ ' + s.slug + ' 에 ' + k + ' 없음'); } });
    try {
      var r = E.run(s, H, { year: 2026 });
      if (r && !r.error) E.resultHtml(r); pass++;
    } catch (e) { fail++; console.log('✗ ' + s.slug + ' 기본값 실행 오류: ' + e.message); }
    try { s.article(H); s.faqs.length; } catch (e) { fail++; console.log('✗ ' + s.slug + ' 설명글 오류: ' + e.message); }
    (s.tests || []).forEach(function (t, i) {
      var r;
      try { r = E.run(s, H, Object.assign({ year: 2026 }, t.in)); } catch (e) { fail++; console.log('✗ ' + s.slug + ' #' + (i + 1) + ' 오류: ' + e.message); return; }
      Object.keys(t.out).forEach(function (k) {
        var a = r && r.values ? r.values[k] : undefined;
        if (same(a, t.out[k])) pass++; else { fail++; console.log('✗ ' + s.slug + ' #' + (i + 1) + ' ' + k + ' 기대 ' + t.out[k] + ' / 실제 ' + a); }
      });
    });
  });
});
console.log('\n계산기 ' + count + '개 · 통과 ' + pass + '개 / 실패 ' + fail + '개');
process.exit(fail ? 1 : 0);
