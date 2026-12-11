/* 3.3% vs 4대보험 실수령액 비교 */
(function () {
  var U = UI, C = Calc, $ = U.$;
  U.fillYear($('year'));
  U.live($('f'), function () {
    var gross = U.val('gross');
    if (!(gross > 0)) return U.hide($('out'));
    var mh = U.val('mh');
    var r = C.netPayCompare({ gross: gross, year: +$('year').value, monthlyHours: isNaN(mh) ? '' : mh, age60plus: $('age60').checked });
    var f = r.freelancer, e = r.employee;
    var html = '<p class="result-title">세전 ' + U.won(r.gross) + ' 기준 실수령액</p>';
    var winner = r.diff > 0 ? '4대보험' : (r.diff < 0 ? '3.3%' : null);
    html += '<div class="big">' + (winner ? winner + ' 쪽이 월 ' + U.won(Math.abs(r.diff)) + ' 더 받아요' : '실수령액이 같아요') + '</div>';
    html += '<div class="compare">' +
      '<div class="sub"><h3>3.3% 떼일 때</h3><div class="net">' + U.won(f.net) + '</div><ul class="lines">' +
      '<li><span>소득세 3%</span><b>' + U.won(f.incomeTax) + '</b></li>' +
      '<li><span>지방소득세 0.3%</span><b>' + U.won(f.localTax) + '</b></li>' +
      '<li class="total"><span>공제 합계</span><b>' + U.won(f.total) + '</b></li></ul></div>' +
      '<div class="sub"><h3>4대보험 가입 시</h3><div class="net">' + U.won(e.net) + '</div><ul class="lines">' +
      '<li><span>국민연금</span><b>' + U.won(e.pension) + '</b></li>' +
      '<li><span>건강보험</span><b>' + U.won(e.health) + '</b></li>' +
      '<li><span>장기요양</span><b>' + U.won(e.ltc) + '</b></li>' +
      '<li><span>고용보험</span><b>' + U.won(e.employment) + '</b></li>' +
      '<li class="total"><span>공제 합계</span><b>' + U.won(e.total) + '</b></li></ul></div></div>';
    if (e.excluded && e.empMin && !e.empExcluded) html += '<div class="alert info">한 달 근무시간이 60시간 미만이면 국민연금·건강보험은 원칙적으로 적용되지 않아 0원으로 계산했어요. 고용보험은 2027년부터 월 보수 ' + U.won(e.empMin) + ' 이상이면 근로시간과 관계없이 적용돼요.</div>';
    else if (e.excluded && e.empMin) html += '<div class="alert info">한 달 근무시간이 60시간 미만이면 국민연금·건강보험은 원칙적으로 적용되지 않고, 고용보험은 월 보수 ' + U.won(e.empMin) + ' 미만이라 적용되지 않아 공제액을 0원으로 계산했어요.</div>';
    else if (e.excluded) html += '<div class="alert info">한 달 근무시간이 60시간 미만이면 국민연금·건강보험·고용보험이 원칙적으로 적용되지 않아 공제액을 0원으로 계산했어요.</div>';
    else if (e.empMin && e.empExcluded) html += '<div class="alert info">2027년부터 고용보험은 월 보수 ' + U.won(e.empMin) + ' 이상일 때 적용돼요. 입력한 월급이 그보다 적어 고용보험을 0원으로 계산했어요.</div>';
    html += '<p class="note">4대보험 쪽 근로소득세는 부양가족 수에 따라 달라 제외했어요. 3.3%는 다음 해 5월 종합소득세 신고로 일부 환급받을 수 있어요. 4대보험은 실업급여·연금 등 혜택이 있어요.</p>';
    if (!r.confirmed && r.note) html += '<div class="alert warn">' + U.esc(r.note) + '</div>';
    U.show($('out'), html);
  });
})();
