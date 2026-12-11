/* 알바 퇴직금 판별기 */
(function () {
  var U = UI, C = Calc, $ = U.$;
  var t = new Date(), s = new Date(t.getFullYear() - 1, t.getMonth(), t.getDate() + 3);
  if (!$('start').value) $('start').value = U.dateStr(s);
  if (!$('last').value) $('last').value = U.dateStr(t);
  function fmt(d) { var p = d.split('-'); return p[0] + '년 ' + (+p[1]) + '월 ' + (+p[2]) + '일'; }
  U.live($('f'), function () {
    var hours = U.val('hours');
    if (isNaN(hours)) return U.hide($('out'));
    var r = C.severanceCheck({ startDate: $('start').value, lastWorkDate: $('last').value, avgWeeklyHours: hours, last3MonthsPay: U.val('pay') || 0 });
    if (r.error) return U.hide($('out'), r.error);
    var html = '<p class="result-title">판별 결과</p>';
    html += '<div class="big">' + (r.eligible ? '퇴직금 대상이에요' : '퇴직금 대상이 아니에요') + '</div>';
    html += '<ul class="lines">' +
      '<li><span>근무 기간 (1년 이상)</span><b>' + (r.periodOK ? '✔ ' : '✘ ') + U.comma(r.totalDays) + '일</b></li>' +
      '<li><span>1주 평균 근무 (15시간 이상)</span><b>' + (r.hoursOK ? '✔ ' : '✘ ') + U.h(hours) + '</b></li>' +
      '<li><span>1년이 되는 마지막 근무일</span><b>' + fmt(r.oneYearLastDay) + '</b></li></ul>';
    if (!r.periodOK) html += '<div class="alert warn">1년까지 <b>' + r.daysShort + '일</b> 모자라요. ' + fmt(r.oneYearLastDay) + '까지 근무하면 기간 조건을 채워요.</div>';
    if (!r.hoursOK) html += '<div class="alert warn">4주 평균 1주 근무시간이 15시간 미만이면 퇴직금 대상이 아니에요. 중간에 15시간 이상이었던 기간이 1년 이상이면 달라질 수 있어요.</div>';
    if (r.estimatedAmount != null) {
      html += '<div class="sub"><b>' + (r.eligible ? '예상 퇴직금' : '조건을 채웠다면 받을 퇴직금(참고)') + '</b><div class="big" style="font-size:26px">' + U.won(r.estimatedAmount) + '</div>' +
        '<p class="note" style="margin:0">1일 평균임금 ' + U.won(r.dailyAvgWage) + ' (3개월 ' + r.avgDays + '일 기준) × 30일 × ' + U.comma(r.totalDays) + '/365</p></div>';
    } else if (r.eligible) {
      html += '<p class="note">퇴직 전 3개월 임금 총액을 넣으면 예상 퇴직금도 계산해 드려요.</p>';
    }
    if (r.eligible) html += '<p class="note">퇴직일(' + fmt(r.retireDate) + ')부터 14일 이내에 받아야 해요.</p>';
    U.show($('out'), html, r.eligible ? 'ok' : 'bad');
  });
})();
