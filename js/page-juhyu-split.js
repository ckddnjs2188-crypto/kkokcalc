/* 쪼개기 알바 주휴수당 판별기 */
(function () {
  var U = UI, C = Calc, $ = U.$;
  var wps = $('wps'), year = $('year');
  var defaults = [
    { name: '편의점', weeks: [14, 14, 14, 14] },
    { name: '카페', weeks: [12, 12, 12, 12] }
  ];
  function wpHtml(d, i) {
    var wk = d.weeks.map(function (h, k) {
      return '<div><div class="mini-label">' + (k + 1) + '주차</div><div class="unit" data-unit="h"><input type="number" inputmode="decimal" min="0" max="68" step="0.5" class="wk" aria-label="' + (k + 1) + '주차 근무시간" value="' + h + '"></div></div>';
    }).join('');
    return '<div class="workplace" data-i="' + i + '">' +
      '<div class="workplace-head"><input type="text" class="nm" aria-label="일하는 곳 이름" value="' + U.esc(d.name) + '">' +
      '<button type="button" class="btn-text rm">삭제</button></div>' +
      '<div class="field"><span class="label">주별 약속된 근무시간 <span class="hint" style="display:inline">(최근 4주)</span></span><div class="row-4">' + wk + '</div></div>' +
      '<div class="field"><label>시급</label><div class="unit" data-unit="원"><input type="text" inputmode="numeric" data-money class="wage" aria-label="시급" value="' + U.comma(C.yearRates(+year.value).minimumWage) + '"></div></div>' +
      '<label class="check"><input type="checkbox" class="att" checked> 약속한 날 모두 출근 (개근)</label>' +
      '</div>';
  }
  function add(d) {
    var n = wps.children.length;
    if (n >= 4) return;
    wps.insertAdjacentHTML('beforeend', wpHtml(d || { name: '일하는 곳 ' + (n + 1), weeks: [15, 15, 15, 15] }, n));
    U.moneyInputs(wps);
    $('addWp').hidden = wps.children.length >= 4;
  }
  U.fillYear(year, function () { U.syncWage(year, wps.querySelectorAll('.wage')); });
  defaults.forEach(add);
  $('addWp').addEventListener('click', function () { add(); calc(); });
  wps.addEventListener('click', function (e) {
    if (e.target.classList.contains('rm') && wps.children.length > 1) {
      e.target.closest('.workplace').remove();
      $('addWp').hidden = false;
      calc();
    }
  });

  function calc() {
    var list = [].map.call(wps.children, function (el) {
      return {
        name: el.querySelector('.nm').value.trim(),
        weeks: [].map.call(el.querySelectorAll('.wk'), function (i) { return i.value === '' ? NaN : Number(i.value); }).filter(function (h) { return !isNaN(h); }),
        wage: U.val(el.querySelector('.wage')) || 0,
        perfectAttendance: el.querySelector('.att').checked
      };
    });
    var res = C.splitJobCheck(list);
    var anyOK = res.workplaces.some(function (w) { return w.eligible; });
    var html = '<p class="result-title">판별 결과</p>';
    html += '<div class="big">' + (anyOK ? '주휴수당 받는 곳이 있어요' : '주휴수당 대상이 아니에요') + '</div>';
    res.workplaces.forEach(function (w) {
      html += '<div class="sub"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b>' + U.esc(w.name) + '</b>' +
        (w.eligible ? '<span class="badge ok">대상</span>' : '<span class="badge bad">대상 아님</span>') + '</div>';
      html += '<ul class="lines"><li><span>4주 평균 1주 근무</span><b>' + U.h(w.avg) + '</b></li>';
      if (w.eligible) {
        html += '<li><span>1주 주휴시간</span><b>' + U.h(w.holidayHours) + '</b></li>';
        html += '<li><span>1주 주휴수당</span><b>' + (w.attend ? U.won(w.weeklyPay) : '결근한 주는 0원') + '</b></li>';
        if (w.attend) html += '<li><span>' + w.weeks.length + '주 합계 (모두 개근 시)</span><b>' + U.won(w.periodPay) + '</b></li>';
      } else {
        html += '<li><span>15시간까지 모자란 시간</span><b>' + w.weeks.length + '주 합계 ' + U.h(w.hoursToEligible) + '</b></li>';
      }
      html += '</ul><div class="chips">' + w.weeks.map(function (k, i) {
        return '<span class="chip' + (k.below15 ? ' low' : '') + '">' + (i + 1) + '주 ' + k.hours + 'h</span>';
      }).join('') + '</div>';
      if (w.eligible && w.weeks.some(function (k) { return k.below15; })) {
        html += '<p class="note">15시간 미만인 주가 있지만 4주 평균이 15시간 이상이라 대상이에요.</p>';
      }
      html += '</div>';
    });
    if (res.splitPattern) {
      html += '<div class="alert warn"><b>전형적인 \'쪼개기\' 패턴이에요.</b> 모두 합치면 주 ' + U.h(res.combinedAvg) + '이지만, 주휴수당은 사업장(사업주)별로 따로 판단해서 합산되지 않아요. 두 곳의 사장님이 같은 사람이라면 합산될 수 있으니 1350에 상담해 보세요.</div>';
    }
    U.show($('out'), html, anyOK ? 'ok' : 'bad');
  }
  U.live($('f'), calc);
})();
