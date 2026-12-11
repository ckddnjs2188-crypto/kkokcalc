/* 주휴수당 계산기 */
(function () {
  var U = UI, C = Calc, $ = U.$;
  U.fillYear($('year'), function () { U.syncWage($('year'), [$('wage')]); });
  U.live($('f'), function () {
    var wage = U.val('wage'), daily = U.val('daily'), days = +$('days').value;
    if (!(wage > 0) || !(daily > 0)) return U.hide($('out'));
    var weekly = daily * days;
    var r = C.weeklyHolidayPay({ weeklyHours: weekly, wage: wage, perfectAttendance: $('attend').checked });
    var min = C.yearRates(+$('year').value).minimumWage;
    var html = '<p class="result-title">1주 ' + U.h(weekly) + ' 근무 기준</p>';
    if (!r.eligible) {
      html += '<div class="big">주휴수당 0원</div><p style="margin:0">1주 근무시간이 15시간 미만이라 주휴수당 대상이 아니에요. ' +
        '15시간이 되려면 주 ' + U.h(15 - weekly) + '이 더 필요해요.</p>';
      html += '<p class="note">주마다 근무시간이 다르다면 4주 평균으로 판단해요 → <a href="juhyu-split.html">쪼개기 알바 판별기</a></p>';
      return U.show($('out'), html, 'bad');
    }
    if (!r.attend) {
      html += '<div class="big">이번 주 주휴수당 0원</div><p style="margin:0">결근한 주에는 주휴수당이 생기지 않아요. 개근한 주에는 ' + U.won(r.holidayHours * wage) + '을 받아요.</p>';
      return U.show($('out'), html, 'bad');
    }
    html += '<div class="big">1주 ' + U.won(r.weeklyPay) + '</div>';
    html += '<ul class="lines">' +
      '<li><span>주휴시간</span><b>' + U.h(r.holidayHours) + '</b></li>' +
      '<li><span>한 달 주휴수당 (×4.345주)</span><b>' + U.won(r.monthlyPay) + '</b></li>' +
      '<li><span>1주 근무 임금</span><b>' + U.won(r.weeklyBasePay) + '</b></li>' +
      '<li class="total"><span>주휴 포함 1주 합계</span><b>' + U.won(r.weeklyTotal) + '</b></li>' +
      '<li><span>주휴 포함 실질 시급</span><b>' + U.won(r.effectiveHourly) + '</b></li></ul>';
    if (r.over40) html += '<div class="alert warn">40시간을 넘는 시간은 연장근로라 주휴 계산에서 빠져요. 5인 이상 사업장이면 연장수당 50%가 따로 붙어요.</div>';
    if (wage < min) html += '<div class="alert warn">입력한 시급이 ' + $('year').value + '년 최저시급(' + U.won(min) + ')보다 낮아요. 최저임금 위반일 수 있어요.</div>';
    U.show($('out'), html, 'ok');
  });
})();
