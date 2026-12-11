/* 화면 공통 도우미 (모든 페이지에서 사용) */
(function (root) {
  var U = {};
  U.$ = function (id) { return document.getElementById(id); };
  U.won = function (n) { return Math.round(n).toLocaleString('ko-KR') + '원'; };
  U.comma = function (n) { return Math.round(n).toLocaleString('ko-KR'); };
  U.h = function (h) { var r = Math.round(h * 100) / 100; return r.toLocaleString('ko-KR') + '시간'; };
  U.hm = function (min) {
    min = Math.round(min);
    var h = Math.floor(min / 60), m = min % 60;
    return (h ? h + '시간' : '') + (m ? (h ? ' ' : '') + m + '분' : (h ? '' : '0분'));
  };
  U.esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  };
  /** 입력칸 값을 숫자로 (쉼표 제거) */
  U.val = function (id) {
    var el = typeof id === 'string' ? U.$(id) : id;
    var v = String(el.value).replace(/[^\d.]/g, '');
    return v === '' ? NaN : Number(v);
  };
  U.dateStr = function (d) {
    var z = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
  };
  U.checked = function (name) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : null;
  };

  /** 금액 입력칸: 입력하면 자동으로 쉼표 */
  U.moneyInputs = function (scope) {
    (scope || document).querySelectorAll('input[data-money]').forEach(function (el) {
      if (el._money) return;
      el._money = true;
      var fmt = function () {
        var digits = el.value.replace(/[^\d]/g, '');
        el.value = digits ? Number(digits).toLocaleString('ko-KR') : '';
      };
      el.addEventListener('input', fmt);
      fmt();
    });
  };

  /** 연도 선택칸 채우기 (rates.js 에 있는 연도) */
  U.fillYear = function (sel, onChange) {
    var C = root.Calc;
    C.availableYears().forEach(function (y) {
      var r = C.yearRates(y);
      var o = document.createElement('option');
      o.value = y;
      o.textContent = y + '년 (최저시급 ' + U.comma(r.minimumWage) + '원' + (r.confirmed ? '' : ' · 일부 요율 확정 전') + ')';
      sel.appendChild(o);
    });
    sel.value = C.defaultYear();
    if (onChange) sel.addEventListener('change', onChange);
  };
  /** 시급 칸이 비었거나 최저시급 값이면 선택 연도 최저시급으로 맞춤 */
  U.syncWage = function (yearSel, wageInputs) {
    var C = root.Calc, mins = C.availableYears().map(function (y) { return C.yearRates(y).minimumWage; });
    var w = C.yearRates(+yearSel.value).minimumWage;
    wageInputs.forEach(function (el) {
      var cur = U.val(el);
      if (isNaN(cur) || mins.indexOf(cur) >= 0) el.value = U.comma(w);
    });
  };

  /** 입력할 때마다 즉시 계산 */
  U.live = function (form, fn) {
    var run = function () { try { fn(); } catch (e) { if (root.console) console.error(e); } };
    form.addEventListener('input', run);
    form.addEventListener('change', run);
    form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    run();
  };

  /** 결과 박스 표시 */
  U.show = function (box, html, tone) {
    box.hidden = false;
    box.className = 'result' + (tone ? ' ' + tone : '');
    box.innerHTML = html;
  };
  U.hide = function (box, msg) {
    box.hidden = false;
    box.className = 'result';
    box.innerHTML = '<p class="note" style="margin:0">' + (msg || '값을 입력하면 결과가 바로 나타납니다.') + '</p>';
  };

  /** 푸터: 기준 확인일 + 출처 목록 */
  document.addEventListener('DOMContentLoaded', function () {
    var R = root.RATES;
    if (!R) return;
    var lc = document.getElementById('lastChecked');
    if (lc) lc.textContent = R.lastChecked;
    var ul = document.getElementById('sourceList');
    if (ul) {
      ul.innerHTML = R.sources.map(function (s) {
        return '<li><a href="' + U.esc(s.url) + '" target="_blank" rel="noopener nofollow">' + U.esc(s.label) + '</a></li>';
      }).join('');
    }
    U.moneyInputs();
  });

  root.UI = U;
})(this);
