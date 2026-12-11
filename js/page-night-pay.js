/* 편의점 야간알바 수당 계산기 */
(function () {
  var U = UI, C = Calc, $ = U.$;
  U.fillYear($('year'), function () { U.syncWage($('year'), [$('wage')]); });
  U.live($('f'), function () {
    var wage = U.val('wage');
    if (!(wage > 0) || !$('start').value || !$('end').value) return U.hide($('out'));
    var size = U.checked('size');
    var r = C.shiftPay({ start: $('start').value, end: $('end').value, breakMin: U.val('brk') || 0, nightBreakMin: U.val('nbrk') || 0,
      wage: wage, daysPerWeek: +$('days').value, fivePlus: size === '5plus' });
    if (r.error) return U.hide($('out'), r.error);
    if (r.dailyWorkMin <= 0) return U.hide($('out'), '휴게시간이 근무시간보다 길어요. 시간을 확인해 주세요.');
    var title = size === '5plus' ? '5인 이상 사업장 기준' : (size === 'under5' ? '5인 미만 사업장 기준' : '5인 미만 기준 (가산수당 없이 계산)');
    var html = '<p class="result-title">' + title + '</p>';
    html += '<div class="big">1주 ' + U.won(r.weeklyTotal) + '</div><p style="margin:0">한 달 약 <b>' + U.won(r.monthlyTotal) + '</b> (4.345주 기준)</p>';
    html += '<div class="sub"><ul class="lines">' +
      '<li><span>하루 실근로 / 그중 야간</span><b>' + U.hm(r.dailyWorkMin) + ' / ' + U.hm(r.dailyNightMin) + '</b></li>' +
      '<li><span>기본급 (주 ' + U.hm(r.weeklyWorkMin) + ')</span><b>' + U.won(r.basePay) + '</b></li>' +
      '<li><span>야간수당 (+50%)</span><b>' + U.won(r.nightPremium) + '</b></li>' +
      '<li><span>연장수당 (+50%, 주 ' + U.hm(r.weeklyOvertimeMin) + ')</span><b>' + U.won(r.overtimePremium) + '</b></li>' +
      '<li><span>주휴수당' + (r.holidayPay ? '' : ' (주 15시간 미만)') + '</span><b>' + U.won(r.holidayPay) + '</b></li>' +
      '<li class="total"><span>1주 합계</span><b>' + U.won(r.weeklyTotal) + '</b></li></ul></div>';
    if (size !== '5plus') {
      var extra = r.nightPremiumIfFivePlus + r.overtimePremiumIfFivePlus;
      if (extra > 0) html += '<div class="alert info">만약 <b>5인 이상</b> 사업장이라면 야간·연장수당으로 1주 <b>' + U.won(extra) + '</b>(한 달 약 ' + U.won(extra * C.WEEKS_PER_MONTH) + ')을 더 받아야 해요. 5인 미만이어도 주휴수당과 최저임금은 꼭 받아야 해요.</div>';
    }
    if (r.breakWarning) html += '<div class="alert warn">하루 ' + U.hm(r.dailyWorkMin) + ' 일하면 휴게시간을 최소 ' + r.breakWarning + '분 줘야 해요 (근로기준법 제54조).</div>';
    var min = C.yearRates(+$('year').value).minimumWage;
    if (wage < min) html += '<div class="alert warn">입력한 시급이 최저시급(' + U.won(min) + ')보다 낮아요.</div>';
    U.show($('out'), html);
  });
})();
