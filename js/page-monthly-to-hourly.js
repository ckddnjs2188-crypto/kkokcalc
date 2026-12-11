/* 월급 → 시급 환산 + 최저임금 위반 체크 */
(function () {
  var U = UI, C = Calc, $ = U.$;
  U.fillYear($('year'));
  U.live($('f'), function () {
    var pay = U.val('pay'), weekly = U.val('weekly');
    if (!(pay > 0) || !(weekly > 0)) return U.hide($('out'));
    var y = +$('year').value;
    var r = C.monthlyToHourly({ monthlyPay: pay, weeklyHours: weekly, year: y });
    if (r.error) return U.hide($('out'), r.error);
    var html = '<p class="result-title">' + y + '년 최저시급 ' + U.won(r.minimumWage) + '과 비교</p>';
    html += '<div class="big">환산 시급 ' + U.won(Math.floor(r.hourly)) + '</div>';
    html += r.violation ? '<span class="badge bad">최저임금 미달</span>' : '<span class="badge ok">최저임금 이상</span>';
    html += '<ul class="lines">' +
      '<li><span>월 기준시간 (주휴 포함)</span><b>' + r.monthlyHours + '시간</b></li>' +
      '<li><span>' + y + '년 최저 월급 (이 근무시간 기준)</span><b>' + U.won(r.minimumMonthly) + '</b></li>' +
      '<li><span>내 월급</span><b>' + U.won(pay) + '</b></li>' +
      (r.violation ? '<li class="total"><span>한 달 부족한 금액</span><b>' + U.won(r.shortfall) + '</b></li>' :
        '<li class="total"><span>최저 월급보다</span><b>' + U.won(pay - r.minimumMonthly) + ' 많음</b></li>') + '</ul>';
    if (r.violation) html += '<div class="alert warn">월급이 최저임금보다 적어요. 연장·야간수당을 빼고 넣었는지 확인한 뒤, 맞다면 사업주에게 차액을 요구하거나 1350에 상담하세요. 수습 감액(90%)은 1년 이상 계약 + 단순노무가 아닌 업무에서 3개월까지만 가능해요.</div>';
    if (r.over40) html += '<div class="alert info">1주 소정근로시간은 최대 40시간까지만 계산했어요. 40시간을 넘는 시간은 연장근로라 최저임금 계산에서 빠져요.</div>';
    U.show($('out'), html, r.violation ? 'bad' : 'ok');
  });
})();
