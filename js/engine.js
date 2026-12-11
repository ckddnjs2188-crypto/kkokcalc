/* 계산기 엔진: 계산기 정의(js/calcs/*.js)를 받아 입력칸을 만들고, 입력할 때마다 결과를 보여줍니다. */
(function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  var E = { specs: {} };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmtMoney(n) { return n === '' || n == null ? '' : Number(n).toLocaleString('ko-KR'); }

  /** 계산기 등록 */
  E.register = function (list) { list.forEach(function (s) { E.specs[s.slug] = s; }); return list; };

  /* ---------------- 입력칸 HTML (빌드 시 사용) ---------------- */
  function fieldHtml(f) {
    var id = esc(f.id), lab = '<label for="' + id + '">' + f.label + '</label>', hint = f.hint ? '<span class="hint">' + f.hint + '</span>' : '';
    var when = f.when ? ' data-when="' + esc(f.when) + '"' : '';
    var inner;
    switch (f.type) {
      case 'year':
        inner = '<label for="' + id + '">' + (f.label || '기준 연도') + '</label><select id="' + id + '" data-year></select>';
        break;
      case 'money':
        inner = lab + '<div class="unit" data-unit="' + esc(f.unit || '원') + '"><input id="' + id + '" type="text" inputmode="numeric" data-money' + (f.wage ? ' data-wage' : '') + ' value="' + esc(fmtMoney(f.value)) + '"' + (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '') + ' autocomplete="off"></div>';
        break;
      case 'number':
        inner = lab + '<div class="unit" data-unit="' + esc(f.unit || '') + '"><input id="' + id + '" type="number" inputmode="decimal"' +
          (f.min !== undefined ? ' min="' + f.min + '"' : ' min="0"') + (f.max !== undefined ? ' max="' + f.max + '"' : '') + ' step="' + (f.step || 'any') + '" value="' + esc(f.value) + '"' + (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '') + '></div>';
        break;
      case 'select':
        inner = lab + '<select id="' + id + '">' + f.options.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(f.value) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>';
        break;
      case 'seg':
        inner = '<span class="label" id="' + id + 'L">' + f.label + '</span><div class="seg" role="radiogroup" aria-labelledby="' + id + 'L">' +
          f.options.map(function (o) { return '<label><input type="radio" name="' + id + '" value="' + esc(o[0]) + '"' + (String(o[0]) === String(f.value) ? ' checked' : '') + '> ' + o[1] + '</label>'; }).join('') + '</div>';
        break;
      case 'check':
        return '<div class="field"' + when + '><label class="check"><input type="checkbox" id="' + id + '"' + (f.value ? ' checked' : '') + '> ' + f.label + '</label>' + hint + '</div>';
      case 'date':
        inner = lab + '<input id="' + id + '" type="date"' + (f.value ? ' data-default="' + esc(f.value) + '"' : '') + '>';
        break;
      case 'time':
        inner = lab + '<input id="' + id + '" type="time" value="' + esc(f.value || '') + '">';
        break;
      default:
        inner = lab + '<input id="' + id + '" type="text" value="' + esc(f.value || '') + '">';
    }
    return '<div class="field"' + when + '>' + inner + hint + '</div>';
  }
  E.formHtml = function (spec) {
    var out = [], row = [];
    function flush() { if (row.length) { out.push(row.length > 1 ? '<div class="row">' + row.join('') + '</div>' : row[0]); row = []; } }
    spec.inputs.forEach(function (f) {
      if (f.type === 'html') { flush(); out.push(f.html); return; }
      var h = fieldHtml(f);
      if (f.half) { row.push(h); if (row.length === 2) flush(); } else { flush(); out.push(h); }
    });
    flush();
    return '<form id="f" class="card calc" novalidate>\n' + out.join('\n') + '\n<div id="out" class="result" aria-live="polite"></div>\n</form>';
  };

  /* ---------------- 결과 HTML ---------------- */
  function linesHtml(lines) {
    return '<ul class="lines">' + lines.filter(Boolean).map(function (l) {
      return '<li' + (l[2] === 'total' ? ' class="total"' : '') + '><span>' + l[0] + '</span><b>' + l[1] + '</b></li>';
    }).join('') + '</ul>';
  }
  E.resultHtml = function (r) {
    var h = '';
    if (r.title) h += '<p class="result-title">' + r.title + '</p>';
    if (r.big) h += '<div class="big">' + r.big + '</div>';
    if (r.badge) h += '<span class="badge ' + (r.badge[0] || '') + '">' + r.badge[1] + '</span>';
    if (r.text) h += '<p style="margin:4px 0 0">' + r.text + '</p>';
    if (r.lines && r.lines.length) h += linesHtml(r.lines);
    if (r.groups && r.groups.length) {
      var g = r.groups.map(function (g) {
        return '<div class="sub">' + (g.title ? '<h3 style="margin:0 0 4px;font-size:15px">' + g.title + '</h3>' : '') + (g.big ? '<div class="net" style="font-size:22px;font-weight:800">' + g.big + '</div>' : '') +
          (g.text ? '<p class="note" style="margin:2px 0 0">' + g.text + '</p>' : '') + (g.lines ? linesHtml(g.lines) : '') + '</div>';
      }).join('');
      h += r.groups.length === 2 && !r.stack ? '<div class="compare" style="margin-top:10px">' + g + '</div>' : g;
    }
    if (r.html) h += r.html;
    (r.alerts || []).filter(Boolean).forEach(function (a) { h += '<div class="alert ' + a[0] + '">' + a[1] + '</div>'; });
    (r.notes || []).filter(Boolean).forEach(function (n) { h += '<p class="note">' + n + '</p>'; });
    return h;
  };

  /* ---------------- 값 읽기 (기본값 → 테스트용) ---------------- */
  E.defaults = function (spec) {
    var v = {};
    spec.inputs.forEach(function (f) {
      if (!f.id) return;
      if (f.type === 'money' || f.type === 'number') v[f.id] = f.value === '' || f.value == null ? NaN : Number(f.value);
      else if (f.type === 'check') v[f.id] = !!f.value;
      else if (f.type === 'year') v[f.id] = f.value || 2026;
      else v[f.id] = f.value == null ? '' : String(f.value);
    });
    return v;
  };
  E.run = function (spec, H, input) {
    var v = E.defaults(spec);
    Object.keys(input || {}).forEach(function (k) { v[k] = input[k]; });
    return spec.run(v, H);
  };

  /* ---------------- 브라우저에서 동작 ---------------- */
  function relDate(s) {
    var t = new Date(), m = /^today(?:([+-]\d+)([dmy]))?$/.exec(s);
    if (!m) return s;
    if (m[1]) {
      var n = +m[1];
      if (m[2] === 'd') t.setDate(t.getDate() + n);
      if (m[2] === 'm') t.setMonth(t.getMonth() + n);
      if (m[2] === 'y') t.setFullYear(t.getFullYear() + n);
    }
    var z = function (x) { return (x < 10 ? '0' : '') + x; };
    return t.getFullYear() + '-' + z(t.getMonth() + 1) + '-' + z(t.getDate());
  }
  E.mount = function (slug) {
    var spec = E.specs[slug], H = root.H, U = root.UI, doc = document;
    var form = doc.getElementById('f'), out = doc.getElementById('out');
    spec.inputs.forEach(function (f) {
      var el = f.id && doc.getElementById(f.id);
      if (f.type === 'date' && el && !el.value && f.value) el.value = relDate(f.value);
      if (f.type === 'year' && el) U.fillYear(el, function () { U.syncWage(el, form.querySelectorAll('[data-wage]')); });
    });
    U.moneyInputs(form);
    function read() {
      var v = {};
      spec.inputs.forEach(function (f) {
        if (!f.id || f.type === 'html') return;
        if (f.type === 'seg') { var c = form.querySelector('input[name="' + f.id + '"]:checked'); v[f.id] = c ? c.value : ''; return; }
        var el = doc.getElementById(f.id);
        if (f.type === 'money' || f.type === 'number') v[f.id] = U.val(el);
        else if (f.type === 'check') v[f.id] = el.checked;
        else if (f.type === 'year') v[f.id] = +el.value;
        else v[f.id] = el.value;
      });
      return v;
    }
    function applyWhen(v) {
      form.querySelectorAll('[data-when]').forEach(function (el) {
        var w = el.getAttribute('data-when'), m = /^(\w+)(!?=)(.*)$/.exec(w), cur = String(v[m[1]]);
        var vals = m[3].split('|'), hit = vals.indexOf(cur) >= 0;
        el.hidden = m[2] === '=' ? !hit : hit;
      });
    }
    U.live(form, function () {
      var v = read();
      applyWhen(v);
      var r = spec.run(v, H);
      if (!r) return U.hide(out);
      if (r.error) return U.hide(out, r.error);
      U.show(out, E.resultHtml(r), r.tone);
    });
  };

  if (isNode) module.exports = E; else root.Engine = E;
})(this);
