/* 1년 미만 연차 계산기 */
(function () {
  var U = UI, C = Calc, $ = U.$;
  var t = new Date();
  if (!$('ref').value) $('ref').value = U.dateStr(t);
  if (!$('start').value) $('start').value = U.dateStr(new Date(t.getFullYear(), t.getMonth() - 5, 1));
  function md(d) { var p = d.split('-'); return p[0].slice(2) + '.' + (+p[1]) + '.' + (+p[2]); }
  U.live($('f'), function () {
    var weekly = U.val('weekly');
    if (isNaN(weekly)) return U.hide($('out'));
    var r = C.annualLeaveUnderOneYear({ startDate: $('start').value, refDate: $('ref').value, weeklyHours: weekly,
      fivePlus: U.checked('size') === '5plus', absentMonths: U.val('absent') || 0 });
    if (r.error) return U.hide($('out'), r.error);
    var html = '<p class="result-title">기준일까지 생긴 연차 (1년 미만분)</p>';
    if (r.reason === 'five') {
      html += '<div class="big">0일</div><p style="margin:0">상시 근로자 5인 미만 사업장은 현재 법으로 연차휴가가 적용되지 않아요.</p>';
      return U.show($('out'), html, 'bad');
    }
    if (r.reason === 'hours') {
      html += '<div class="big">0일</div><p style="margin:0">4주 평균 1주 근무시간이 15시간 미만이면 연차가 생기지 않아요.</p>';
      return U.show($('out'), html, 'bad');
    }
    html += '<div class="big">' + r.days + '일 <span style="font-size:18px;font-weight:700">(' + U.h(r.totalHours) + ')</span></div>';
    html += '<ul class="lines"><li><span>연차 1일 = </span><b>' + U.h(r.hoursPerDay) + '</b></li>' +
      '<li><span>1년 미만 최대</span><b>11일</b></li></ul>';
    html += '<div class="schedule">' + r.schedule.map(function (s) {
      return '<div class="' + (s.earned ? 'on' : '') + '">' + (s.earned ? '✔ ' : '') + s.month + '개월 개근 → ' + md(s.date) + '</div>';
    }).join('') + '</div>';
    if (+U.val('absent') > 0) html += '<p class="note">결근한 달 ' + Math.min(U.val('absent'), 11) + '개월만큼 뺐어요.</p>';
    html += r.reachedOneYear ?
      '<div class="alert info">1년을 채우고 ' + md(r.oneYearDate) + '에도 근로관계가 이어졌다면, 1년간 80% 이상 출근 시 <b>15일</b>이 추가로 생겨요.</div>' :
      '<p class="note">' + md(r.oneYearDate) + '(1년 다음 날)에도 계속 일하고 있으면 15일이 추가로 생겨요.</p>';
    U.show($('out'), html, r.days > 0 ? 'ok' : null);
  });
})();
