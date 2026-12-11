/* 알바·근로 계산기 */
(function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  var Y = { id: 'year', type: 'year' };
  var WAGE = { id: 'wage', type: 'money', label: '시급', value: 10320, wage: true, hint: '연도를 바꾸면 그 해 최저시급으로 바뀌어요' };
  var SIZE = { id: 'size', type: 'seg', label: '사업장 직원 수 (알바 포함)', value: 'under5', options: [['5plus', '5인 이상'], ['under5', '5인 미만']] };
  var mk = function (ok) { return ok ? '✔' : '✘'; };

  var list = [
  /* ---------------------------------------------------------------- */
  {
    slug: 'juhyu-eligibility', cat: 'work', name: '주휴수당 받을 수 있는지 판별기',
    short: '주 15시간·개근·다음 주 근무 3가지 조건으로 주휴수당 대상인지 바로 확인',
    desc: '알바 주휴수당 받을 수 있을까? 주 15시간 이상, 개근, 다음 주 근로 예정 3가지 조건을 체크하면 대상 여부와 금액을 알려드려요.',
    lead: '주휴수당은 <strong>3가지 조건</strong>을 모두 채우면 받아요. 내 상황을 골라 보세요.',
    inputs: [Y, WAGE,
      { id: 'hours', type: 'number', label: '1주 약속된 근무시간 (4주 평균)', unit: '시간', value: 16, step: 0.5, max: 68 },
      { id: 'attend', type: 'seg', label: '이번 주 약속한 날 모두 출근했나요?', value: 'y', options: [['y', '네, 개근'], ['n', '결근 있음']] },
      { id: 'next', type: 'seg', label: '다음 주에도 계속 일하나요?', value: 'y', options: [['y', '네'], ['n', '이번 주가 마지막'], ['u', '모름']] },
      { id: 'tax', type: 'check', label: '월급에서 3.3%를 떼고 받아요' }],
    run: function (v, H) {
      if (!H.ok(v.hours)) return null;
      var c1 = v.hours >= 15, c2 = v.attend === 'y', c3 = v.next !== 'n';
      var ok = c1 && c2 && c3, hh = H.C.weeklyHolidayHours(v.hours), pay = ok && H.pos(v.wage) ? Math.round(hh * v.wage) : 0;
      return {
        tone: ok ? 'ok' : 'bad', title: '판별 결과',
        big: ok ? '주휴수당 대상이에요' : '이번 주는 주휴수당이 없어요',
        lines: [[mk(c1) + ' 주 15시간 이상', H.hr(v.hours)], [mk(c2) + ' 그 주 개근', c2 ? '개근' : '결근 있음'], [mk(c3) + ' 다음 주 근로 예정', v.next === 'y' ? '예정' : (v.next === 'n' ? '마지막 주' : '모름')],
          ok ? ['1주 주휴수당', H.won(pay) + ' (' + H.hr(hh) + ')', 'total'] : null],
        alerts: [v.next === 'u' && c1 && c2 ? ['info', '다음 주 근무가 정해져 있으면 받을 수 있어요. 고용노동부는 마지막 주(그 다음 주 근로 예정이 없는 주)에는 주휴수당이 생기지 않는다고 해석해요.'] : null,
          v.tax ? ['warn', '3.3%를 떼더라도 사장님 지시를 받으며 정해진 시간에 일한다면 근로자라서 주휴수당을 받을 수 있어요.'] : null,
          !c1 ? ['info', '주마다 시간이 다르면 4주 평균으로 봐요 → <a href="juhyu-split.html">쪼개기 알바 판별기</a>'] : null],
        values: { eligible: ok, pay: pay }
      };
    },
    tests: [{ in: { hours: 15, attend: 'y', next: 'y', wage: 10320 }, out: { eligible: true, pay: 30960 } },
      { in: { hours: 14.5, attend: 'y', next: 'y' }, out: { eligible: false } },
      { in: { hours: 20, attend: 'y', next: 'n' }, out: { eligible: false } },
      { in: { hours: 20, attend: 'n', next: 'y' }, out: { eligible: false } }],
    article: function (H) { return '<h2>주휴수당 3가지 조건</h2><ol><li><strong>1주 소정근로시간 15시간 이상</strong> — 근로계약서 등으로 약속한 시간이 기준이며, 4주 평균으로 판단합니다(근로기준법 제18조 제3항).</li><li><strong>그 주 소정근로일 개근</strong> — 약속한 날을 모두 나와야 해요. 지각·조퇴는 결근이 아닙니다.</li><li><strong>다음 주에도 근로관계 유지</strong> — 고용노동부는 2021년부터 "1주를 개근하고 그 다음 날에도 근로가 예정된 경우" 주휴수당이 생긴다고 해석합니다.</li></ol><p>사업장 규모와는 상관없어서 <strong>1인 가게 알바도</strong> 받을 수 있어요.</p><h2>금액은 얼마?</h2><p class="formula">주휴수당 = (1주 소정근로시간 ÷ 40 × 8) × 시급</p><p>예) 주 20시간, ' + H.Y1 + '년 최저시급 ' + H.comma(H.minWage(H.Y1)) + '원 → 4시간 × ' + H.comma(H.minWage(H.Y1)) + ' = ' + H.won(4 * H.minWage(H.Y1)) + '</p><h2>헷갈리는 경우</h2><ul><li><strong>대타로 15시간을 넘긴 주</strong>: 약속된 시간(소정근로시간)이 15시간 미만이면 원칙적으로 대상이 아니에요. <a href="extra-shift-juhyu.html">대타·추가근무 계산기</a>를 참고하세요.</li><li><strong>여러 곳에서 일하는 경우</strong>: 사업장별로 따로 판단합니다.</li></ul>'; },
    faqs: [
      { q: '수습기간에도 주휴수당을 받나요?', a: '<p>네. 수습 중이어도 조건(주 15시간·개근)을 채우면 주휴수당을 받습니다.</p>' },
      { q: '사장님이 쉬라고 해서 못 나간 날은 결근인가요?', a: '<p>사업주 사정으로 쉬게 한 날은 결근이 아니므로 개근으로 봅니다. 오히려 5인 이상 사업장이면 휴업수당(평균임금 70%) 대상일 수 있어요.</p>' },
      { q: '그만두는 마지막 주 주휴수당은요?', a: '<p>고용노동부 해석으로는 마지막 주를 개근했더라도 그 다음 주에 근로가 예정되어 있지 않으면 주휴수당이 생기지 않습니다. 예를 들어 월~금 근무자가 금요일까지 일하고 퇴사하면 마지막 주 주휴수당이 없을 수 있어요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'restaurant-break-pay', cat: 'work', name: '식당 알바 휴게시간 빼고 실급여 계산기',
    short: '브레이크타임·식사시간을 뺀 실제 근로시간으로 주급·월급 계산',
    desc: '식당 알바 출퇴근 시간과 브레이크타임을 넣으면 휴게시간을 뺀 실제 근로시간, 주휴수당, 주급·월급을 계산해요. 대기시간이 근로시간인지도 확인하세요.',
    lead: '출퇴근 시간과 <strong>휴게시간(브레이크타임·식사시간)</strong>을 넣으면 실제로 받을 돈을 계산해요.',
    inputs: [Y, WAGE,
      { id: 'start', type: 'time', label: '출근', value: '11:00', half: true }, { id: 'end', type: 'time', label: '퇴근', value: '21:00', half: true },
      { id: 'brk', type: 'number', label: '하루 휴게시간 합계', unit: '분', value: 90, step: 10, half: true },
      { id: 'days', type: 'select', label: '1주 근무일', value: 5, half: true, options: [[1, '주 1일'], [2, '주 2일'], [3, '주 3일'], [4, '주 4일'], [5, '주 5일'], [6, '주 6일']] },
      SIZE,
      { id: 'wait', type: 'check', label: '휴게시간에도 손님 응대·대기를 해야 했어요' }],
    run: function (v, H) {
      if (!H.pos(v.wage)) return null;
      var r = H.C.shiftPay({ start: v.start, end: v.end, breakMin: v.wait ? 0 : (v.brk || 0), nightBreakMin: 0, wage: v.wage, daysPerWeek: +v.days, fivePlus: v.size === '5plus' });
      if (r.error) return { error: r.error };
      var withBrk = H.C.shiftPay({ start: v.start, end: v.end, breakMin: 0, nightBreakMin: 0, wage: v.wage, daysPerWeek: +v.days, fivePlus: v.size === '5plus' });
      return {
        title: '1주 기준', big: H.won(r.weeklyTotal), text: '한 달 약 <b>' + H.won(r.monthlyTotal) + '</b> (4.345주)',
        lines: [['하루 실근로시간', H.hm(r.dailyWorkMin)], ['기본급 (주 ' + H.hm(r.weeklyWorkMin) + ')', H.won(r.basePay)],
          ['야간·연장 가산', H.won(r.nightPremium + r.overtimePremium)], ['주휴수당', H.won(r.holidayPay)], ['1주 합계', H.won(r.weeklyTotal), 'total']],
        alerts: [v.wait ? ['info', '휴게시간에도 대기·응대를 했다면 근로시간으로 봐서 휴게시간을 0분으로 계산했어요.'] : (v.brk > 0 ? ['info', '휴게시간 ' + v.brk + '분이 근로시간이었다면 1주 <b>' + H.won(withBrk.weeklyTotal - r.weeklyTotal) + '</b>을 더 받아요.'] : null),
          r.breakWarning && !v.wait ? ['warn', '하루 ' + H.hm(r.dailyWorkMin) + ' 일하면 휴게시간을 최소 ' + r.breakWarning + '분 줘야 해요(근로기준법 제54조).'] : null],
        values: { weekly: r.weeklyTotal, workMin: r.dailyWorkMin }
      };
    },
    tests: [{ in: { start: '11:00', end: '21:00', brk: 90, days: '5', size: 'under5', wage: 10320 }, out: { workMin: 510, weekly: 521160 } },
      { in: { start: '11:00', end: '21:00', brk: 90, days: '5', size: '5plus', wage: 10320 }, out: { weekly: 534060 } },
      { in: { start: '11:00', end: '21:00', brk: 90, days: '5', size: 'under5', wage: 10320, wait: true }, out: { workMin: 600 } }],
    article: function () { return '<h2>휴게시간은 왜 급여에서 빠지나요?</h2><p>근로기준법 제54조에 따라 휴게시간은 근로자가 <strong>자유롭게 쓸 수 있는 시간</strong>이라 임금을 주지 않아도 됩니다. 대신 4시간 일하면 30분 이상, 8시간 일하면 1시간 이상을 <strong>근무 도중에</strong> 줘야 해요.</p><h2>브레이크타임인데 일했다면?</h2><p>식당 브레이크타임에 재료 손질, 청소, 전화 응대를 했거나 손님이 오면 바로 받아야 했다면 그 시간은 <strong>대기시간 = 근로시간</strong>입니다(근로기준법 제50조 제3항). 계산기의 체크박스를 켜면 이 경우를 계산해요.</p><h2>계산 방법</h2><p class="formula">하루 실근로 = 퇴근 − 출근 − 휴게시간<br>주급 = 실근로 × 시급 + 주휴수당 (+ 5인 이상이면 연장·야간 가산)</p><h2>예시</h2><p>11시~21시, 휴게 90분, 주 5일이면 하루 8시간 30분 근무입니다. 하루 8시간을 넘는 30분은 연장근로라 5인 이상 식당이면 50%가 더 붙어요.</p>'; },
    faqs: [
      { q: '식사시간도 휴게시간인가요?', a: '<p>밥을 먹으며 자유롭게 쉴 수 있었다면 휴게시간입니다. 하지만 손님이 오면 바로 일어나야 했다면 근로시간으로 볼 수 있어요.</p>' },
      { q: '휴게시간을 근무 끝에 몰아서 주는 건 괜찮나요?', a: '<p>안 됩니다. 휴게시간은 근로시간 도중에 줘야 하며, 퇴근 시간을 앞당기는 방식은 휴게시간으로 인정되지 않아요.</p>' },
      { q: '5인 미만 식당도 휴게시간 규정이 적용되나요?', a: '<p>네. 휴게시간(제54조)은 5인 미만 사업장에도 적용됩니다. 연장·야간 가산수당만 적용되지 않아요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'daily-worker-tax', cat: 'work', name: '건설 일용직 일당 세금 계산기',
    short: '일당에서 떼는 소득세(15만원 공제·2.7%)와 고용보험, 실수령액 계산',
    desc: '건설현장 일용직 일당 세금 계산기. 일당 15만원 비과세 후 6% 세율과 55% 세액공제를 적용한 소득세, 지방소득세, 고용보험료와 실수령액을 계산합니다.',
    lead: '일용직은 <strong>하루 15만 원까지 세금이 없고</strong>, 넘는 부분만 아주 낮은 세율로 떼요. 일당을 넣어 보세요.',
    inputs: [Y,
      { id: 'pay', type: 'money', label: '일당 (세전)', value: 200000, half: true },
      { id: 'days', type: 'number', label: '한 달 일한 날', unit: '일', value: 20, max: 31, half: true },
      { id: 'paid', type: 'seg', label: '일당 받는 방식', value: 'daily', options: [['daily', '그날그날 받음'], ['bulk', '며칠치를 모아서 받음']] },
      { id: 'emp', type: 'check', label: '고용보험 적용 (일용직도 원칙적으로 가입, 0.9%)', value: true },
      { id: 'ins', type: 'check', label: '국민연금·건강보험 적용 (같은 현장에서 1개월 이상, 월 8일 이상 근무 시)' }],
    run: function (v, H) {
      if (!H.pos(v.pay)) return null;
      var t = H.ext.dailyWorkerTax, r = H.yr(v.year), days = H.ok(v.days) ? v.days : 0;
      var taxable = Math.max(0, v.pay - t.exempt);
      var tax = H.floor(taxable * t.rate * (1 - t.credit));
      var bulk = v.paid === 'bulk' && days > 0;
      if (!bulk && tax < t.minTax) tax = 0;
      if (bulk && tax * days < t.minTax) tax = 0;
      var local = H.floor(tax * 0.1);
      var emp = v.emp ? H.floor10(v.pay * r.employmentWorker) : 0;
      var month = v.pay * days, pension = 0, health = 0, ltc = 0;
      if (v.ins && days > 0) {
        var base = H.clamp(Math.floor(month / 1000) * 1000, r.pensionBaseMin, r.pensionBaseMax);
        pension = H.floor10(base * r.pensionWorker); health = H.floor10(month * r.healthWorker); ltc = H.floor10(health * r.ltcRatioOfHealth);
      }
      var dayNet = v.pay - tax - local - emp, monthNet = dayNet * days - pension - health - ltc;
      return {
        title: '하루 실수령액', big: H.won(dayNet),
        lines: [['소득세', H.won(tax)], ['지방소득세', H.won(local)], ['고용보험', H.won(emp)], ['하루 공제 합계', H.won(tax + local + emp), 'total']],
        groups: days ? [{ title: '한 달 (' + days + '일)', big: H.won(monthNet), lines: [['세전 합계', H.won(month)], v.ins ? ['국민연금·건강·장기요양', H.won(pension + health + ltc)] : null, ['세금·보험 합계', H.won(month - monthNet)]] }] : null,
        alerts: [!r.confirmed && r.note ? ['warn', r.note] : null, bulk && tax > 0 && tax < t.minTax ? ['info', '그날그날 받으면 하루 세액이 1,000원 미만이라 0원이지만, <b>며칠치를 모아 한 번에 받으면</b> 합친 세액이 1,000원 이상이라 떼요. 소액부징수는 <b>지급할 때마다</b> 원천징수할 세액을 기준으로 봐요.'] : null],
        notes: ['소득세 = (일당 − 15만 원) × 6% × (1 − 55%) = 15만 원 초과분의 2.7%. 한 번에 지급할 때 떼는 세액이 1,000원 미만이면 떼지 않아요(소액부징수).', '일용근로소득은 원천징수로 납세가 끝나서(분리과세) 종합소득세 신고를 따로 하지 않아도 돼요.'],
        values: { tax: tax, local: local, emp: emp, dayNet: dayNet }
      };
    },
    tests: [{ in: { pay: 200000, days: 20, emp: true }, out: { tax: 1350, local: 135, emp: 1800, dayNet: 196715 } },
      { in: { pay: 180000, emp: false }, out: { tax: 0, dayNet: 180000 } },
      { in: { pay: 180000, days: 20, paid: 'bulk', emp: false }, out: { tax: 810, local: 81 } },
      { in: { pay: 151000, days: 30, paid: 'bulk', emp: false }, out: { tax: 0 } },
      { in: { pay: 152000, days: 30, paid: 'bulk', emp: false }, out: { tax: 54 } },
      { in: { pay: 151000, days: 30, paid: 'daily', emp: false }, out: { tax: 0 } },
      { in: { pay: 150000 }, out: { tax: 0 } }],
    article: function () { return '<h2>일용직 소득세 계산법</h2><p>일용근로자(같은 사업주에게 3개월 미만 고용, 건설공사는 1년 미만)의 급여는 일용근로소득으로, 다음처럼 계산해 떼고 끝납니다(소득세법 제47조, 제59조).</p><ol><li>일당에서 <strong>근로소득공제 15만 원</strong>을 뺍니다.</li><li>남은 금액에 <strong>세율 6%</strong>를 곱합니다.</li><li>계산된 세액의 <strong>55%를 세액공제</strong>합니다.</li><li>지방소득세는 소득세의 10%입니다.</li></ol><p class="formula">일 소득세 = (일당 − 150,000) × 2.7%</p><h2>예시</h2><ul><li>일당 20만 원 → (5만 원 × 2.7%) = 1,350원 + 지방소득세 135원</li><li>일당 18만 원 → 810원 → 그날 받으면 1,000원 미만이라 0원 (며칠치를 모아 받으면 합계로 판단해 떼요)</li><li>일당 25만 원 → 2,700원 + 270원</li></ul><h2>4대보험</h2><p>일용직도 <strong>고용보험</strong>은 근무일수와 관계없이 원칙적으로 가입합니다(근로자 0.9%). 국민연금·건강보험은 같은 사업장에서 1개월 이상 일하면서 월 8일 이상(또는 월 60시간 이상) 일하면 가입 대상이에요.</p>'; },
    faqs: [
      { q: '일당 15만 원 이하면 세금이 아예 없나요?', a: '<p>네. 일당이 15만 원 이하면 소득세와 지방소득세가 0원입니다. 고용보험료(0.9%)는 따로 떼일 수 있어요.</p>' },
      { q: '일용직도 실업급여를 받을 수 있나요?', a: '<p>고용보험에 가입돼 있다면 가능합니다. 이직 전 18개월 중 피보험단위기간 180일 이상, 신청 전 1개월간 근로일수 10일 미만 등 일용직 요건을 채워야 해요. <a href="alba-unemployment-check.html">실업급여 판별기</a>도 참고하세요.</p>' },
      { q: '연말정산이나 종합소득세 신고를 해야 하나요?', a: '<p>일용근로소득은 원천징수로 끝나는 분리과세 소득이라 따로 신고하지 않아도 됩니다.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'unused-leave-pay', cat: 'work', name: '퇴사 시 미사용 연차수당 계산기',
    short: '퇴사할 때 남은 연차를 돈으로 받으면 얼마인지 시급·월급 기준으로 계산',
    desc: '퇴사할 때 못 쓴 연차는 연차수당으로 받을 수 있어요. 시급제·월급제 모두 남은 연차 일수만 넣으면 미사용 연차수당을 계산합니다.',
    lead: '퇴사하면서 <strong>못 쓴 연차</strong>는 돈(연차수당)으로 받을 수 있어요.',
    inputs: [Y,
      { id: 'mode', type: 'seg', label: '급여 형태', value: 'hourly', options: [['hourly', '시급제'], ['monthly', '월급제']] },
      { id: 'wage', type: 'money', label: '시급 (통상시급)', value: 10320, wage: true, when: 'mode=hourly' },
      { id: 'monthly', type: 'money', label: '월 통상임금 (기본급+고정수당)', value: 2500000, when: 'mode=monthly' },
      { id: 'weekly', type: 'number', label: '1주 소정근로시간', unit: '시간', value: 40, when: 'mode=monthly', hint: '월 기준시간 계산에 사용 (40시간 → 209시간)' },
      { id: 'daily', type: 'number', label: '하루 소정근로시간 (연차 1일의 시간)', unit: '시간', value: 8, step: 0.5, max: 8, half: true },
      { id: 'left', type: 'number', label: '남은 연차', unit: '일', value: 5, step: 0.5, half: true }],
    run: function (v, H) {
      var hourly = v.mode === 'monthly' ? (H.pos(v.monthly, v.weekly) ? v.monthly / H.C.monthlyHoursFor(v.weekly) : NaN) : v.wage;
      if (!H.pos(hourly, v.daily) || !H.ok(v.left)) return null;
      var pay = Math.round(hourly * v.daily * v.left);
      return {
        tone: 'ok', title: '미사용 연차수당 (세전)', big: H.won(pay),
        lines: [['통상시급', H.won(hourly)], ['연차 1일 = ', H.hr(v.daily) + ' × ' + H.won(hourly) + ' = ' + H.won(hourly * v.daily)], ['남은 연차', v.left + '일']],
        notes: ['퇴직일로부터 14일 이내에 다른 임금·퇴직금과 함께 받아야 해요. 미사용 연차수당은 퇴직 전 3개월 임금이 아니라 퇴직금 평균임금 계산에 일부 반영될 수 있어요.'],
        values: { pay: pay }
      };
    },
    tests: [{ in: { mode: 'hourly', wage: 10320, daily: 8, left: 5 }, out: { pay: 412800 } },
      { in: { mode: 'monthly', monthly: 2500000, weekly: 40, daily: 8, left: 3 }, out: { pay: Math.round(2500000 / 209 * 24) } },
      { in: { mode: 'hourly', wage: 12000, daily: 4, left: 2.5 }, out: { pay: 120000 } }],
    article: function () { return '<h2>연차수당은 언제 받나요?</h2><p>연차휴가를 쓰지 못한 채 <strong>퇴사</strong>하거나, 1년이 지나 연차가 소멸되면 남은 일수만큼 <strong>연차휴가 미사용수당</strong>을 받을 수 있습니다(근로기준법 제60조, 대법원 판례). 퇴사 때는 회사가 사용촉진을 했더라도 퇴직으로 못 쓴 연차는 수당으로 정산하는 것이 원칙이에요.</p><h2>계산 방법</h2><p class="formula">연차수당 = 통상시급 × 하루 소정근로시간 × 남은 연차 일수</p><p>월급제라면 통상시급 = 월 통상임금 ÷ 월 기준시간(주 40시간이면 209시간)입니다.</p><h2>예시</h2><ul><li>시급 10,320원, 하루 8시간, 남은 연차 5일 → 412,800원</li><li>월급 250만 원(주 40시간), 남은 연차 3일 → 250만 ÷ 209 × 8 × 3 ≈ 287,081원</li><li>주 20시간 알바(연차 1일 = 4시간), 남은 연차 2.5일, 시급 12,000원 → 120,000원</li></ul><h2>주의</h2><ul><li>상시 5인 미만 사업장은 연차 규정 자체가 적용되지 않아요.</li><li>1년 미만 근무 중 생긴 연차(월 1일씩)도 퇴사 시 남아 있으면 수당 대상입니다.</li></ul>'; },
    faqs: [
      { q: '회사가 연차 사용을 권유했는데 안 썼어요. 그래도 받나요?', a: '<p>회사가 법에 정한 절차(서면 사용촉진)를 거쳤는데도 쓰지 않았다면 재직 중 소멸한 연차는 수당이 없을 수 있습니다. 하지만 퇴사로 인해 못 쓴 연차는 대체로 수당으로 정산해요. 애매하면 1350에 상담하세요.</p>' },
      { q: '통상임금에 식대도 들어가나요?', a: '<p>매달 고정적으로 모든 직원에게 주는 식대·직책수당 등은 통상임금에 들어갈 수 있어요. 2024년 대법원 판결로 재직 조건이 붙은 정기상여금도 통상임금에 포함될 수 있습니다.</p>' },
      { q: '연차 반차(0.5일)도 계산되나요?', a: '<p>네. 남은 연차에 2.5일처럼 소수점으로 넣으면 됩니다.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'small-business-pay', cat: 'work', name: '5인 미만 사업장 수당 계산기',
    short: '5인 미만이라 못 받는 연장·야간·휴일 가산수당이 한 달에 얼마인지 비교',
    desc: '5인 미만 사업장은 연장·야간·휴일 가산수당이 없어요. 내 근무 형태로 5인 이상이었다면 받았을 금액과 비교하고, 5인 미만에도 적용되는 권리를 확인하세요.',
    lead: '5인 미만 사업장에서는 <strong>가산수당(50%)</strong>이 없어요. 5인 이상이었다면 한 달에 얼마를 더 받는지 비교해 보세요.',
    inputs: [Y, WAGE,
      { id: 'ot', type: 'number', label: '1주 연장근로 (하루 8시간·주 40시간 초과)', unit: '시간', value: 5, step: 0.5, half: true },
      { id: 'night', type: 'number', label: '1주 야간근로 (22시~6시)', unit: '시간', value: 0, step: 0.5, half: true },
      { id: 'hol', type: 'number', label: '한 달 휴일근로 (8시간 이내분)', unit: '시간', value: 0, step: 0.5, half: true },
      { id: 'hol8', type: 'number', label: '한 달 휴일근로 (8시간 초과분)', unit: '시간', value: 0, step: 0.5, half: true }],
    run: function (v, H) {
      if (!H.pos(v.wage)) return null;
      var w = H.C.WEEKS_PER_MONTH, half = v.wage * 0.5;
      var ot = (v.ot || 0) * w * half, night = (v.night || 0) * w * half, hol = (v.hol || 0) * half + (v.hol8 || 0) * v.wage;
      var total = Math.round(ot + night + hol);
      return {
        title: '5인 이상이었다면 한 달에 더 받는 돈', big: H.won(total),
        lines: [['연장근로 가산 (50%)', H.won(ot)], ['야간근로 가산 (50%)', H.won(night)], ['휴일근로 가산 (8h 이내 50%, 초과 100%)', H.won(hol)]],
        html: '<div class="sub"><b>5인 미만에도 꼭 적용되는 것</b><div class="chips"><span class="chip">최저임금</span><span class="chip">주휴수당</span><span class="chip">퇴직금</span><span class="chip">휴게시간</span><span class="chip">출산휴가·육아휴직</span><span class="chip">해고 예고(30일)</span><span class="chip">근로계약서 작성</span><span class="chip">4대보험</span></div>' +
          '<b style="display:block;margin-top:10px">5인 미만에는 적용 안 되는 것</b><div class="chips"><span class="chip low">연장·야간·휴일 가산수당</span><span class="chip low">연차휴가</span><span class="chip low">부당해고 구제신청</span><span class="chip low">주 52시간 상한</span><span class="chip low">휴업수당</span><span class="chip low">공휴일 유급휴일</span></div></div>',
        notes: ['연장·야간·휴일이 겹치면 각각 가산돼요. 5인 미만 사업장에 근로기준법을 더 넓게 적용하는 방안은 논의 단계이며, 이 계산기는 현재 시행 중인 법 기준이에요.'],
        values: { total: total }
      };
    },
    tests: [{ in: { wage: 10000, ot: 5, night: 10, hol: 8, hol8: 0 }, out: { total: Math.round(15 * 365 / 84 * 5000 + 40000) } },
      { in: { wage: 10000, ot: 0, night: 0, hol: 0, hol8: 2 }, out: { total: 20000 } }],
    article: function () { return '<h2>5인 미만 사업장이란?</h2><p>상시 근로자 수가 5명 미만인 사업장입니다. 한 달 동안 일한 사람(알바·단시간 포함)의 연인원을 가동일수로 나눠 계산해요(근로기준법 시행령 제7조의2). 사장님과 함께 사는 가족만 일하는 곳은 아예 근로기준법이 적용되지 않습니다.</p><h2>무엇이 다른가요?</h2><p>근로기준법 시행령 별표1에 따라 5인 미만 사업장에는 일부 규정만 적용됩니다. 가장 큰 차이는 <strong>가산수당</strong>이에요. 5인 이상이면 연장·야간·휴일근로에 통상임금의 50%(휴일 8시간 초과는 100%)를 더 줘야 하지만, 5인 미만은 일한 시간만큼 기본 시급만 주면 됩니다.</p><h2>계산 방법</h2><p class="formula">월 가산수당 = (주 연장시간 + 주 야간시간) × 4.345주 × 시급 × 50% + 휴일근로 가산</p><h2>그래도 지켜야 하는 것</h2><p>최저임금, 주휴수당, 퇴직금, 휴게시간, 근로계약서 작성, 임금명세서 교부, 출산전후휴가는 5인 미만에도 똑같이 적용돼요.</p>'; },
    faqs: [
      { q: '알바도 직원 수에 포함되나요?', a: '<p>네. 상시 근로자 수에는 정규직뿐 아니라 알바·단시간 근로자·일용직도 모두 포함됩니다.</p>' },
      { q: '지점이 여러 개면 어떻게 세나요?', a: '<p>같은 사업주(법인)의 여러 지점은 하나의 사업으로 보아 합산될 수 있어요. 독립된 사업자라면 따로 셉니다.</p>' },
      { q: '5인 미만이면 공휴일에 일해도 수당이 없나요?', a: '<p>가산수당(50%)은 없고, 일한 시간만큼의 기본 시급만 받습니다. 공휴일 유급휴일 규정도 5인 이상 사업장에만 적용돼요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'quit-unemployment-check', cat: 'work', name: '자발적 퇴사 실업급여 예외 판별기',
    short: '내가 그만둬도 실업급여를 받을 수 있는 정당한 이직사유에 해당하는지 체크',
    desc: '자진퇴사도 임금체불, 통근 왕복 3시간, 직장 내 괴롭힘, 질병 등 정당한 이직사유가 있으면 실업급여를 받을 수 있어요. 고용보험법 시행규칙 별표2 기준으로 체크해 보세요.',
    lead: '원칙적으로 스스로 그만두면 실업급여가 없지만, <strong>법이 정한 정당한 사유</strong>가 있으면 받을 수 있어요. 해당하는 것을 모두 체크하세요.',
    inputs: [
      { id: 'base', type: 'check', label: '[기본] 이직 전 18개월 동안 고용보험 피보험단위기간이 180일 이상이에요', value: true },
      { type: 'html', html: '<p class="label" style="font-weight:700;margin:6px 0">해당하는 사유를 체크하세요</p>' },
      { id: 'r1', type: 'check', label: '임금이 2개월 이상 밀렸거나 늦게 나왔어요 (이직 전 1년 이내)' },
      { id: 'r2', type: 'check', label: '최저임금보다 적게 받은 달이 2개월 이상이에요' },
      { id: 'r3', type: 'check', label: '채용 때 들은 것보다 임금·근로시간 등 조건이 2개월 이상 나빠졌어요' },
      { id: 'r4', type: 'check', label: '법정 한도를 넘는 연장근로를 한 달이 2개월 이상이에요 (주 52시간 초과 등)' },
      { id: 'r5', type: 'check', label: '직장 내 괴롭힘·성희롱을 당했어요' },
      { id: 'r6', type: 'check', label: '회사 이전·전근·배우자와 동거를 위한 이사 등으로 통근이 왕복 3시간 이상이 됐어요' },
      { id: 'r7', type: 'check', label: '내 질병·부상·임신·출산·육아로 일하기 어려운데 회사가 휴직·휴가를 안 줬어요' },
      { id: 'r8', type: 'check', label: '부모·동거가족의 질병으로 30일 이상 간호가 필요한데 휴가·휴직이 안 됐어요' },
      { id: 'r9', type: 'check', label: '회사가 폐업·도산할 게 확실하거나 대량 감원이 예정됐어요' },
      { id: 'r10', type: 'check', label: '회사의 경영상 이유로 권고사직·희망퇴직을 받아들였어요' },
      { id: 'r11', type: 'check', label: '휴업으로 평균임금의 70% 미만을 받은 달이 2개월 이상이에요' },
      { id: 'r12', type: 'check', label: '성별·종교 등을 이유로 불합리한 차별을 받았어요' }],
    run: function (v, H) {
      var labels = ['임금체불', '최저임금 미달', '근로조건 저하', '연장근로 한도 위반', '직장 내 괴롭힘·성희롱', '통근 곤란', '본인 질병·임신·육아', '가족 간호', '폐업·도산 예정', '권고사직·희망퇴직', '휴업수당 미달', '차별대우'];
      var hit = labels.filter(function (l, i) { return v['r' + (i + 1)]; });
      var ok = hit.length > 0 && v.base;
      return {
        tone: ok ? 'ok' : (hit.length ? '' : 'bad'), title: '판별 결과',
        big: hit.length ? (v.base ? '실업급여 받을 가능성이 있어요' : '사유는 있지만 가입기간 확인이 필요해요') : '정당한 이직사유가 없어요',
        html: hit.length ? '<div class="chips">' + hit.map(function (h) { return '<span class="chip">' + h + '</span>'; }).join('') + '</div>' : '',
        alerts: [hit.length ? ['info', '고용센터는 <b>증빙 자료</b>로 판단해요. 급여명세서·통장 입금 내역(체불), 진단서·회사의 휴직 거절 증거(질병), 출퇴근 경로 자료(통근), 신고·상담 기록(괴롭힘)을 준비하세요. 사업주가 이직확인서에 적은 사유도 중요해요.'] : ['warn', '개인 사정(이직·학업·단순 불만)으로 스스로 그만두면 원칙적으로 실업급여를 받을 수 없어요.'],
          !v.base ? ['warn', '실업급여는 이직 전 18개월 동안 피보험단위기간(유급 근무일)이 180일 이상이어야 해요. <a href="alba-unemployment-check.html">알바 실업급여 판별기</a>로 확인해 보세요.'] : null],
        notes: ['기준: 고용보험법 시행규칙 별표2(수급자격이 제한되지 않는 정당한 이직 사유). 최종 판단은 관할 고용센터가 합니다.'],
        values: { possible: ok, count: hit.length }
      };
    },
    tests: [{ in: {}, out: { possible: false, count: 0 } }, { in: { r1: true }, out: { possible: true } }, { in: { r6: true, base: false }, out: { possible: false, count: 1 } }],
    article: function () { return '<h2>자진퇴사 = 실업급여 불가? 예외가 있어요</h2><p>고용보험법 제58조는 자기 사정으로 그만둔 경우 실업급여를 제한하지만, 시행규칙 <strong>별표2</strong>에 정한 사유로 어쩔 수 없이 그만둔 경우에는 받을 수 있도록 합니다. 대표적인 사유는 다음과 같아요.</p><ul><li>이직 전 1년 이내에 <strong>2개월 이상</strong> 임금 체불·지연 지급, 최저임금 미달, 법정 연장근로 한도 초과</li><li>채용 시 제시된 근로조건보다 낮아진 상태가 2개월 이상 계속</li><li>직장 내 괴롭힘, 성희롱·성폭력</li><li>사업장 이전, 전근, 배우자 근무지 이동 등으로 <strong>통근 왕복 3시간 이상</strong></li><li>본인 질병·부상, 임신·출산·육아, 가족 간호가 필요한데 휴직이 허용되지 않은 경우</li><li>폐업·도산 확실, 대량 감원 예정, 경영상 이유의 권고사직</li></ul><h2>기본 조건도 채워야 해요</h2><p>정당한 사유가 있어도 <strong>이직 전 18개월 중 피보험단위기간 180일 이상</strong>, 일할 의사와 능력, 적극적인 재취업 활동이라는 기본 요건을 함께 갖춰야 합니다.</p><h2>준비할 것</h2><p>사유를 증명할 서류가 가장 중요해요. 급여명세서, 통장 내역, 진단서, 회사의 휴직 거절 문자, 이전 공지, 상담·신고 기록 등을 모아 두세요.</p>'; },
    faqs: [
      { q: '통근 3시간은 어떻게 계산하나요?', a: '<p>통상의 교통수단(주로 대중교통)으로 집과 회사를 왕복하는 데 3시간 이상 걸리는지로 판단합니다. 단, 회사 이전이나 배우자 따라 이사 등 피할 수 없는 사정으로 그렇게 된 경우여야 해요.</p>' },
      { q: '회사가 이직확인서에 "개인 사정"이라고 쓰면요?', a: '<p>실제 사유와 다르게 적혔다면 고용센터에 증빙을 내고 사실관계를 다툴 수 있습니다. 사업주가 거짓으로 적는 것은 과태료 대상이에요.</p>' },
      { q: '계약기간이 끝나서 나왔는데 이것도 자진퇴사인가요?', a: '<p>계약기간 만료로 그만둔 것은 비자발적 이직으로 보아 실업급여를 받을 수 있어요. 다만 회사가 재계약을 제안했는데 본인이 거절했다면 자발적 이직으로 볼 수 있습니다.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'unemployment-benefit', cat: 'work', name: '실업급여 남은 일수·총액 계산기',
    short: '나이·가입기간·월급으로 실업급여 하루 금액, 받는 기간, 총액과 남은 금액 계산',
    desc: '실업급여(구직급여) 1일 금액, 소정급여일수, 총 수령액을 계산합니다. 2026년 상한액 68,100원, 하한액(최저임금 80%) 반영. 이미 받은 일수를 넣으면 남은 금액도 알려드려요.',
    lead: '월급·나이·가입기간을 넣으면 실업급여 <strong>하루 금액, 받는 기간, 총액</strong>을 계산해요.',
    inputs: [{ id: 'year', type: 'year', label: '퇴사 연도' },
      { id: 'pay', type: 'money', label: '퇴사 전 3개월 월평균 급여 (세전)', value: 2500000 },
      { id: 'dh', type: 'number', label: '하루 소정근로시간', unit: '시간', value: 8, step: 0.5, max: 8, half: true, hint: '하한액 계산용' },
      { id: 'yrs', type: 'select', label: '고용보험 가입기간', value: 1, half: true, options: [[0, '1년 미만'], [1, '1~3년'], [2, '3~5년'], [3, '5~10년'], [4, '10년 이상']] },
      { id: 'age', type: 'seg', label: '퇴사 당시 나이', value: 'u50', options: [['u50', '50세 미만'], ['o50', '50세 이상·장애인']] },
      { id: 'used', type: 'number', label: '이미 받은 일수 (선택)', unit: '일', value: 0 }],
    run: function (v, H) {
      if (!H.pos(v.pay, v.dh)) return null;
      var U = H.ext.unemployment, y = U.byYear[v.year] || U.byYear[2026];
      var avg = v.pay * 12 / 365;
      var min = Math.floor(H.minWage(v.year) * y.dailyMinRate * Math.min(v.dh, 8));
      var raw = Math.floor(avg * U.replaceRate);
      var daily = Math.min(Math.max(raw, min), Math.max(y.dailyMax, min));
      var days = (v.age === 'o50' ? U.days.over50 : U.days.under50)[+v.yrs];
      var used = H.clamp(Math.round(v.used || 0), 0, days), left = days - used;
      return {
        tone: 'ok', title: '실업급여 총액 (' + days + '일)', big: H.won(daily * days),
        lines: [['하루 실업급여', H.won(daily) + (daily === min ? ' (하한액)' : (daily === y.dailyMax ? ' (상한액)' : ''))], ['1일 평균임금(추정) × 60%', H.won(avg) + ' × 60% = ' + H.won(raw)],
          ['받는 기간 (소정급여일수)', days + '일'], ['4주(28일)마다 약', H.won(daily * 28)], used ? ['남은 일수 / 남은 금액', left + '일 / ' + H.won(daily * left), 'total'] : null],
        alerts: [!y.confirmed ? ['warn', y.note] : null],
        notes: ['평균임금은 월급×12÷365로 추정했어요. 실제로는 이직 전 3개월 임금 총액 ÷ 그 기간 일수(상여금·연차수당 일부 포함)로 계산합니다. 하한액 = 최저시급 × 80% × 1일 소정근로시간.'],
        values: { daily: daily, days: days, total: daily * days, left: left }
      };
    },
    tests: [{ in: { year: 2026, pay: 3000000, dh: 8, yrs: '1', age: 'u50' }, out: { daily: 66048, days: 150, total: 9907200 } },
      { in: { year: 2026, pay: 5000000, dh: 8, yrs: '4', age: 'o50' }, out: { daily: 68100, days: 270 } },
      { in: { year: 2026, pay: 2000000, dh: 4, yrs: '0', age: 'u50', used: 30 }, out: { daily: 39452, days: 120, left: 90 } }],
    article: function (H) { var U = H.ext.unemployment; return '<h2>실업급여(구직급여) 하루 금액</h2><p class="formula">하루 실업급여 = 퇴직 전 평균임금 × 60%<br>단, 상한액 ' + H.won(U.byYear[2026].dailyMax) + ' / 하한액 = 최저시급 × 80% × 1일 소정근로시간</p><p>' + H.Y1 + '년 하한액은 하루 8시간 기준 ' + H.won(H.minWage(H.Y1) * 0.8 * 8) + '이에요. 그래서 월급이 적은 알바·단시간 근로자는 대부분 하한액을 받아요.</p><h2>받는 기간 (소정급여일수)</h2><div class="table-scroll"><table><thead><tr><th>고용보험 가입기간</th><th class="num">50세 미만</th><th class="num">50세 이상·장애인</th></tr></thead><tbody>' + ['1년 미만', '1~3년', '3~5년', '5~10년', '10년 이상'].map(function (l, i) { return '<tr><td>' + l + '</td><td class="num">' + U.days.under50[i] + '일</td><td class="num">' + U.days.over50[i] + '일</td></tr>'; }).join('') + '</tbody></table></div><h2>예시</h2><p>월급 300만 원, 가입 2년, 35세라면 평균임금 약 98,630원의 60%는 59,178원으로 하한액보다 적어 하한액 ' + H.won(Math.floor(H.minWage(H.Y1) * 0.8 * 8)) + '을 150일 동안 받아 총 ' + H.won(Math.floor(H.minWage(H.Y1) * 0.8 * 8) * 150) + '입니다.</p><h2>' + H.Y2 + '년에는?</h2><p>' + H.Y2 + '년 최저시급(' + H.won(H.minWage(H.Y2)) + ')으로 계산한 하한액은 하루 ' + H.won(Math.floor(H.minWage(H.Y2) * 0.8 * 8)) + '(8시간)로, 현재 상한액 ' + H.won(U.byYear[2026].dailyMax) + '보다 많아요. 이렇게 되면 하한액을 받습니다. 정부는 주 6일 기준 지급·상한액 연동 등 개편을 추진하고 있지만 법 개정 전이라, 이 계산기는 현행 기준으로 계산해요.</p>'; },
    faqs: [
      { q: '퇴사하고 언제까지 신청해야 하나요?', a: '<p>실업급여는 퇴사 다음 날부터 12개월 안에 받아야 하고, 그 기간이 지나면 남은 일수가 있어도 못 받아요. 퇴사 후 바로 고용24에서 구직 신청을 하세요.</p>' },
      { q: '실업급여 받는 중에 알바해도 되나요?', a: '<p>일한 사실을 반드시 신고해야 합니다. 일한 날은 지급되지 않거나 감액되며, 신고하지 않으면 부정수급으로 반환·추가징수될 수 있어요.</p>' },
      { q: '하루 4시간 알바였는데 하한액은요?', a: '<p>하한액은 1일 소정근로시간에 비례해요. 하루 4시간이면 최저시급 × 80% × 4시간입니다.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'parental-leave-pay', cat: 'work', name: '육아휴직 급여 계산기',
    short: '월 통상임금과 휴직 개월 수로 매달 받는 육아휴직 급여와 총액 계산 (6+6 포함)',
    desc: '육아휴직 급여 계산기. 1~3개월 월 최대 250만원, 4~6개월 200만원, 7개월부터 160만원 상한과 6+6 부모육아휴직제(최대 450만원)를 반영해 월별 금액과 총액을 계산합니다.',
    lead: '통상임금과 <strong>지금 몇 개월째인지</strong> 넣으면 <strong>이번 달 받는 육아휴직 급여</strong>와 달마다 받는 돈, 총액을 보여드려요.',
    inputs: [
      { id: 'wage', type: 'money', label: '월 통상임금 (세전)', value: 3000000 },
      { id: 'months', type: 'number', label: '육아휴직 기간', unit: '개월', value: 12, max: 18, min: 1 },
      { id: 'now', type: 'number', label: '이번 달은 몇 개월째인가요?', unit: '개월째', value: 1, max: 18, min: 1 },
      { id: 'six', type: 'seg', label: '6+6 부모육아휴직제 (생후 18개월 내 부모 모두 사용)', value: 'n', options: [['n', '해당 없음'], ['y', '해당 (두 번째 사용자 포함)']] }],
    run: function (v, H) {
      if (!H.pos(v.wage, v.months)) return null;
      var P = H.ext.parentalLeave, n = H.clamp(Math.round(v.months), 1, 18), rows = [], total = 0;
      var now = H.clamp(Math.round(H.pos(v.now) ? v.now : 1), 1, n);
      for (var i = 1; i <= n; i++) {
        var amt;
        if (v.six === 'y' && i <= 6) amt = Math.min(v.wage, P.sixPlusSixMax[i - 1]);
        else if (i <= 3) amt = Math.min(v.wage * P.months1to3.rate, P.months1to3.max);
        else if (i <= 6) amt = Math.min(v.wage * P.months4to6.rate, P.months4to6.max);
        else amt = Math.min(v.wage * P.months7plus.rate, P.months7plus.max);
        amt = Math.max(amt, P.min); rows.push(amt); total += amt;
      }
      return {
        tone: 'ok', title: now + '개월째에 받는 돈', big: H.won(rows[now - 1]),
        text: n + '개월 총액 <b>' + H.won(total) + '</b> · 월평균 ' + H.won(total / n),
        html: '<div class="schedule">' + rows.map(function (a, i) { return '<div' + (i + 1 === now ? ' class="on"' : '') + '>' + (i + 1) + '개월째 · ' + H.man(a) + (i + 1 === now ? ' ◀' : '') + '</div>'; }).join('') + '</div>',
        notes: ['2025년부터 사후지급금(25%)이 폐지되어 매달 전액을 받아요. 6+6은 두 번째로 휴직하는 부모가 사용할 때 첫 번째 부모의 첫 6개월분도 소급해 상향 지급돼요. 육아휴직은 부모 각각 최대 1년 6개월(부모 모두 3개월 이상 사용 등 요건)까지 가능해요.'],
        values: { total: total, m1: rows[0], cur: rows[now - 1], now: now }
      };
    },
    tests: [{ in: { wage: 3000000, months: 12, six: 'n' }, out: { total: 23100000 } }, { in: { wage: 3000000, months: 12, six: 'y' }, out: { total: 26600000 } },
      { in: { wage: 6000000, months: 6, six: 'y' }, out: { total: 20000000 } }, { in: { wage: 600000, months: 1 }, out: { m1: 700000 } },
      { in: { wage: 3000000, months: 12, now: 4, six: 'n' }, out: { cur: 2000000 } }, { in: { wage: 3000000, months: 12, now: 8, six: 'n' }, out: { cur: 1600000 } }, { in: { wage: 4000000, months: 12, now: 5, six: 'y' }, out: { cur: 4000000 } }, { in: { wage: 3000000, months: 6, now: 10 }, out: { now: 6, cur: 2000000 } }],
    article: function (H) { var P = H.ext.parentalLeave; return '<h2>육아휴직 급여 기준 (2025년 개편 이후)</h2><div class="table-scroll"><table><thead><tr><th>기간</th><th>지급률</th><th class="num">월 상한</th></tr></thead><tbody><tr><td>1~3개월</td><td>통상임금 100%</td><td class="num">' + H.won(P.months1to3.max) + '</td></tr><tr><td>4~6개월</td><td>통상임금 100%</td><td class="num">' + H.won(P.months4to6.max) + '</td></tr><tr><td>7개월~</td><td>통상임금 80%</td><td class="num">' + H.won(P.months7plus.max) + '</td></tr></tbody></table></div><p>모든 달의 하한은 ' + H.won(P.min) + '입니다.</p><h2>6+6 부모육아휴직제</h2><p>자녀가 생후 18개월 이내일 때 부모가 모두 육아휴직을 쓰면, 각자 첫 6개월 동안 통상임금 100%를 다음 상한까지 받습니다.</p><p>' + P.sixPlusSixMax.map(function (m, i) { return (i + 1) + '개월 ' + H.man(m); }).join(' · ') + '</p><h2>예시</h2><p>통상임금 300만 원으로 12개월 쉬면 250만×3 + 200만×3 + 160만×6 = <strong>2,310만 원</strong>입니다.</p>'; },
    faqs: [
      { q: '통상임금이 뭔가요?', a: '<p>매달 정기적·일률적으로 받는 기본급과 고정수당입니다. 연장근로수당처럼 매달 달라지는 돈은 빠져요.</p>' },
      { q: '육아휴직 급여에 세금이 붙나요?', a: '<p>육아휴직 급여는 비과세라 세금을 떼지 않아요. 건강보험료는 휴직 기간 동안 경감됩니다.</p>' },
      { q: '알바·계약직도 받을 수 있나요?', a: '<p>육아휴직 시작 전 고용보험 피보험단위기간이 180일 이상이면 받을 수 있어요. 계약기간 중 육아휴직을 써야 합니다.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'shift-hourly', cat: 'work', name: '교대근무 시급 환산기 (4조2교대 등)',
    short: '4조2교대·3조2교대·4조3교대 근무 패턴으로 월급을 실제 근무시간 시급으로 환산',
    desc: '공장·병원 교대근무자의 월급을 실제 근무시간 기준 시급으로 환산합니다. 4조2교대, 3조2교대, 4조3교대의 주평균 근무시간과 월 근무시간을 자동 계산해요.',
    lead: '교대 패턴과 월급을 넣으면 <strong>실제로 일한 시간당 얼마</strong>를 받는지 계산해요.',
    inputs: [
      { id: 'pay', type: 'money', label: '월 실수령 또는 세전 월급', value: 3500000 },
      { id: 'pat', type: 'select', label: '근무 형태', value: '42', options: [['42', '4조 2교대 (12시간, 4일 중 2일 근무)'], ['32', '3조 2교대 (12시간, 3일 중 2일 근무)'], ['43', '4조 3교대 (8시간, 4일 중 3일 근무)'], ['5d', '주 5일 주간 (8시간)'], ['custom', '직접 입력']] },
      { id: 'brk', type: 'number', label: '근무 1회당 휴게시간', unit: '분', value: 60, step: 10, when: 'pat!=custom' },
      { id: 'wk', type: 'number', label: '1주 평균 실근무시간', unit: '시간', value: 42, when: 'pat=custom' }],
    run: function (v, H) {
      if (!H.pos(v.pay)) return null;
      var P = { '42': [12, 3.5], '32': [12, 14 / 3], '43': [8, 5.25], '5d': [9, 5] }, weekly;
      if (v.pat === 'custom') weekly = v.wk; else { var p = P[v.pat]; weekly = (p[0] - (v.brk || 0) / 60) * p[1]; }
      if (!H.pos(weekly)) return null;
      var monthH = weekly * H.C.WEEKS_PER_MONTH, hourly = v.pay / monthH;
      return {
        title: '실근무 1시간당', big: H.won(hourly),
        lines: [['1주 평균 실근무', H.hr(weekly)], ['한 달 평균 실근무', H.hr(monthH)], ['주 40시간 초과분(주평균)', H.hr(Math.max(0, weekly - 40))]],
        notes: ['교대근무 월급에는 보통 야간·연장·휴일 가산수당이 포함돼 있어 이 값은 "실제 시간당 수입"이에요. 최저임금 위반 여부는 가산수당을 뺀 기본급으로 따로 확인해야 해요 → <a href="monthly-to-hourly.html">월급→시급 최저임금 체크</a>'],
        values: { weekly: H.round(weekly, 4), hourly: Math.round(hourly) }
      };
    },
    tests: [{ in: { pay: 3000000, pat: '42', brk: 60 }, out: { weekly: 38.5, hourly: Math.round(3000000 / (38.5 * 365 / 84)) } },
      { in: { pay: 3000000, pat: '43', brk: 0 }, out: { weekly: 42 } }, { in: { pay: 2000000, pat: 'custom', wk: 40 }, out: { hourly: Math.round(2000000 / (40 * 365 / 84)) } }],
    article: function () { return '<h2>교대 형태별 근무시간</h2><div class="table-scroll"><table><thead><tr><th>형태</th><th>1회 근무</th><th class="num">주평균 근무 횟수</th><th class="num">주평균 시간(휴게 포함)</th></tr></thead><tbody><tr><td>4조 2교대</td><td>12시간</td><td class="num">3.5회</td><td class="num">42시간</td></tr><tr><td>3조 2교대</td><td>12시간</td><td class="num">4.67회</td><td class="num">56시간</td></tr><tr><td>4조 3교대</td><td>8시간</td><td class="num">5.25회</td><td class="num">42시간</td></tr></tbody></table></div><p>실제 근무시간은 여기서 휴게시간을 뺀 값입니다. 한 달은 평균 4.345주로 계산해요.</p><h2>계산 방법</h2><p class="formula">실근무 시급 = 월급 ÷ (주평균 실근무시간 × 4.345)</p><h2>예시</h2><p>4조 2교대(휴게 1시간)라면 주평균 11시간 × 3.5회 = 38.5시간, 한 달 약 167시간입니다. 월급 300만 원이면 시간당 약 17,900원이에요.</p><h2>교대근무와 가산수당</h2><p>5인 이상 사업장의 야간근로(22~6시)에는 50%, 하루 8시간을 넘는 근무에는 연장 50%가 붙어요. 12시간 교대는 매 근무마다 연장근로가 생기므로 급여명세서에 연장·야간수당이 제대로 들어 있는지 확인하세요.</p>'; },
    faqs: [
      { q: '4조2교대가 주 40시간을 넘지 않나요?', a: '<p>주평균 42시간(휴게 포함)이라 휴게를 빼면 대체로 40시간 안팎입니다. 다만 하루 12시간 근무는 8시간 초과분이 연장근로라 가산수당 대상이에요.</p>' },
      { q: '세후 월급을 넣어도 되나요?', a: '<p>네. 세후를 넣으면 "손에 쥐는 시간당 수입"이, 세전을 넣으면 세전 시급이 나옵니다.</p>' },
      { q: '탄력적 근로시간제를 쓰면 다른가요?', a: '<p>탄력적 근로시간제를 합의했다면 특정 주에 40시간을 넘어도 평균 40시간 이내면 연장근로가 아닐 수 있어요. 근로계약서와 노사합의를 확인하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'extra-shift-juhyu', cat: 'work', name: '대타·추가근무 주휴수당 변화 계산기',
    short: '이번 주 대타를 뛰면 주휴수당이 생기는지, 계약시간을 늘리면 얼마가 달라지는지 계산',
    desc: '주 15시간 미만 알바가 대타·추가근무로 15시간을 넘기면 주휴수당이 생길까요? 소정근로시간 기준으로 판별하고, 계약시간을 늘렸을 때 주휴수당 차이를 계산합니다.',
    lead: '대타로 15시간을 넘겨도 <strong>계약된 시간</strong>이 15시간 미만이면 원칙적으로 주휴수당이 생기지 않아요. 직접 비교해 보세요.',
    inputs: [Y, WAGE,
      { id: 'base', type: 'number', label: '계약된 1주 근무시간', unit: '시간', value: 12, step: 0.5, half: true },
      { id: 'extra', type: 'number', label: '이번 주 대타·추가근무', unit: '시간', value: 4, step: 0.5, half: true },
      { id: 'regular', type: 'check', label: '대타·추가근무가 거의 매주 반복돼요' }],
    run: function (v, H) {
      if (!H.pos(v.wage) || !H.ok(v.base, v.extra)) return null;
      var hh = H.C.weeklyHolidayHours, now = Math.round(hh(v.base) * v.wage), ifc = Math.round(hh(v.base + v.extra) * v.wage), extraPay = Math.round(v.extra * v.wage);
      return {
        title: '이번 주 추가로 받는 돈', big: H.won(extraPay), text: '추가근무 ' + H.hr(v.extra) + ' × ' + H.won(v.wage),
        lines: [['지금 계약 기준 주휴수당', H.won(now) + (v.base < 15 ? ' (15시간 미만)' : '')], ['대타 포함 총 근무', H.hr(v.base + v.extra)], ['계약을 주 ' + H.comma(v.base + v.extra, 1) + '시간으로 바꾸면 주휴', H.won(ifc), 'total'], ['→ 한 달 차이', H.won((ifc - now) * H.C.WEEKS_PER_MONTH)]],
        alerts: [v.regular && v.base + v.extra >= 15 && v.base < 15 ? ['warn', '추가근무가 <b>매주 반복</b>된다면 실제 근무를 기준으로 소정근로시간이 15시간 이상이라고 볼 여지가 있어요. 근무표·문자를 남겨 두고 1350에 상담해 보세요.'] : null,
          v.base + v.extra > 40 ? ['info', '주 40시간을 넘는 시간은 연장근로라 5인 이상 사업장이면 50% 가산수당이 붙어요.'] : null],
        values: { now: now, ifContract: ifc, extraPay: extraPay }
      };
    },
    tests: [{ in: { wage: 10320, base: 12, extra: 4 }, out: { now: 0, ifContract: 33024, extraPay: 41280 } }, { in: { wage: 10000, base: 20, extra: 5 }, out: { now: 40000, ifContract: 50000 } }],
    article: function () { return '<h2>주휴수당은 "약속한 시간" 기준</h2><p>주휴수당의 15시간 기준은 실제 일한 시간이 아니라 <strong>소정근로시간</strong>(근로계약으로 미리 정한 시간)으로 판단합니다. 그래서 계약이 주 12시간인 알바가 이번 주 대타로 4시간을 더 일해 16시간이 됐더라도, 원칙적으로 주휴수당은 생기지 않아요. 대신 추가로 일한 시간의 시급은 당연히 받아야 합니다.</p><h2>예외: 대타가 사실상 고정이라면</h2><p>"대타"라는 이름이지만 매주 같은 시간에 반복된다면 실제로는 근무시간이 늘어난 것이라 볼 수 있습니다. 고용노동부도 소정근로시간을 실제 근무 형태에 따라 판단할 수 있다고 보고 있어요. 근무표, 카톡, 출퇴근 기록을 남겨 두세요.</p><h2>계약시간을 늘리면?</h2><p class="formula">주휴수당 = (1주 소정근로시간 ÷ 40 × 8) × 시급</p><p>주 12시간 → 16시간으로 계약을 바꾸면 주휴시간 3.2시간이 생겨, 최저시급 기준 한 달 약 14만 원을 더 받아요.</p>'; },
    faqs: [
      { q: '대타 시간에도 야간·연장수당이 붙나요?', a: '<p>5인 이상 사업장이라면 대타 시간이 밤 10시~아침 6시이거나, 하루 8시간·주 40시간을 넘기면 가산수당이 붙어요.</p>' },
      { q: '대타 때문에 4주 평균이 15시간을 넘었어요.', a: '<p>4주 평균도 소정근로시간 기준이라, 일시적인 대타로는 원칙적으로 바뀌지 않아요. 다만 반복된다면 실제 근로 형태로 판단될 수 있습니다.</p>' },
      { q: '사장님이 대타를 시키면 꼭 해야 하나요?', a: '<p>소정근로시간 외 근무는 근로자와 합의가 있어야 해요. 거절했다고 불이익을 주는 것은 부당할 수 있습니다.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'alba-unemployment-check', cat: 'work', name: '알바 실업급여 받을 수 있을까 판별기',
    short: '알바 근무기간·주 근무일·퇴사 이유로 실업급여 조건(180일)을 채웠는지 확인',
    desc: '알바도 실업급여를 받을 수 있을까? 최근 18개월 근무 개월 수, 주 근무일과 시간, 퇴사 이유를 넣으면 피보험단위기간 180일 충족 여부를 계산해 드려요.',
    lead: '알바도 고용보험에 가입돼 있었다면 실업급여를 받을 수 있어요. 핵심은 <strong>유급 근무일 180일</strong>과 <strong>퇴사 이유</strong>예요.',
    inputs: [
      { id: 'months', type: 'number', label: '최근 18개월 중 일한 개월 수', unit: '개월', value: 10, max: 18, half: true },
      { id: 'days', type: 'select', label: '1주 근무일', value: 4, half: true, options: [[1, '주 1일'], [2, '주 2일'], [3, '주 3일'], [4, '주 4일'], [5, '주 5일'], [6, '주 6일']] },
      { id: 'hours', type: 'number', label: '1주 근무시간', unit: '시간', value: 20, step: 0.5 },
      { id: 'why', type: 'select', label: '그만둔 이유', value: 'end', options: [['end', '계약기간 만료'], ['fire', '해고·권고사직·폐업'], ['just', '자진퇴사 (임금체불·괴롭힘 등 정당한 사유)'], ['self', '자진퇴사 (개인 사정)']] },
      { id: 'tax', type: 'check', label: '고용보험 대신 3.3%를 떼고 받았어요' }],
    run: function (v, H) {
      if (!H.pos(v.months, v.hours)) return null;
      var paidPerWeek = +v.days + (v.hours >= 15 ? 1 : 0);
      var unit = Math.round(v.months * H.C.WEEKS_PER_MONTH * paidPerWeek);
      var covered = v.hours * H.C.WEEKS_PER_MONTH >= 60 || v.months >= 3;
      var c1 = unit >= 180, c2 = v.why !== 'self', ok = c1 && c2 && covered;
      return {
        tone: ok ? 'ok' : 'bad', title: '판별 결과', big: ok ? '조건을 채운 것으로 보여요' : '아직 조건이 부족해요',
        lines: [[mk(c1) + ' 피보험단위기간 (추정)', unit + '일 / 180일'], [mk(c2) + ' 퇴사 이유', { end: '계약만료 (비자발)', fire: '해고·권고사직 (비자발)', just: '정당한 사유 있는 자진퇴사', self: '개인 사정 (불인정)' }[v.why]], [mk(covered) + ' 고용보험 적용 대상', covered ? '적용' : '월 60시간 미만']],
        alerts: [!c1 ? ['info', '180일까지 약 <b>' + (180 - unit) + '일</b>(약 ' + Math.ceil((180 - unit) / paidPerWeek) + '주) 더 일해야 해요.'] : null,
          v.why === 'just' ? ['info', '정당한 사유(임금체불, 직장 내 괴롭힘, 통근 곤란 등)는 고용보험법 시행규칙 별표2에 정해져 있고, 체불 확인서·진정 기록 같은 증빙이 필요해요. 고용센터(☎ 1350)에 먼저 확인하세요.'] : null,
          v.tax ? ['warn', '3.3%로 일했어도 실제로 근로자였다면 근로복지공단에 <b>고용보험 피보험자격 확인청구</b>를 해서 가입 기간을 인정받을 수 있어요(최대 3년 전까지).'] : null],
        notes: ['피보험단위기간 = 보수를 받은 날(근무일 + 유급 주휴일) 수예요. 주 15시간 이상이면 주휴일 1일이 더해져요. 최근 18개월 기준이며 여러 곳 근무 기간은 합산돼요.',
          v.hours < 15 && +v.days <= 2 ? '주 15시간 미만이면서 주 2일 이하로 일한 초단시간 근로자는 180일을 따지는 기간이 이직 전 24개월로 늘어나는 특례가 있어요(고용보험법 제40조). 이 계산기는 18개월 기준으로 단순화했어요.' : null,
          '2027년 1월 1일부터 고용보험 가입 기준이 "월 60시간 이상 근로"에서 "월 보수 80만 원 이상"으로 바뀌어요(고용보험법 개정, 2026.3. 공포). 여러 곳 보수를 합쳐 80만 원 이상이면 본인 신청으로 가입할 수도 있어요.'],
        values: { unit: unit, ok: ok }
      };
    },
    tests: [{ in: { months: 8, days: '3', hours: 15, why: 'end' }, out: { unit: 139, ok: false } }, { in: { months: 12, days: '5', hours: 25, why: 'end' }, out: { unit: 313, ok: true } }, { in: { months: 12, days: '5', hours: 25, why: 'self' }, out: { ok: false } }],
    article: function () { return '<h2>알바 실업급여 조건</h2><ol><li><strong>이직 전 18개월 동안 피보험단위기간 180일 이상</strong> — 달력 날짜가 아니라 <strong>임금을 받은 날</strong>(근무일 + 유급휴일) 수예요. 주 3일 일하면 1년을 일해도 약 156~208일이라 생각보다 오래 걸려요.</li><li><strong>비자발적 퇴사</strong> — 계약만료, 해고, 권고사직, 폐업 또는 정당한 사유가 있는 자진퇴사</li><li>일할 의사와 능력이 있고 적극적으로 구직활동</li></ol><h2>단시간 알바의 고용보험</h2><p>2026년까지는 한 달 소정근로시간이 60시간 미만(대략 주 15시간 미만)이면 원칙적으로 고용보험 적용 제외지만, 생업을 목적으로 <strong>3개월 이상 계속 일하면</strong> 적용됩니다. <strong>2027년 1월부터는</strong> 근로시간 대신 <strong>월 보수 80만 원 이상</strong>이면 가입 대상이 돼요. 여러 곳에서 일했다면 각 사업장의 피보험단위기간을 합산해요.</p><h2>예시</h2><p>주 4일, 주 20시간으로 10개월 일했다면 한 주에 유급일 5일(근무 4 + 주휴 1) × 약 43주 = 약 217일 → 조건 충족입니다. 주 3일·15시간 미만이면 주휴일이 없어 주 3일 × 43주 = 약 130일이에요.</p>'; },
    faqs: [
      { q: '사장님이 고용보험을 안 들어줬어요.', a: '<p>근로자라면 사업주에게 가입 의무가 있어요. 근로복지공단에 피보험자격 확인청구를 하면 최대 3년 전까지 소급해 인정받을 수 있습니다.</p>' },
      { q: '여러 알바를 그만둔 시기가 다르면요?', a: '<p>마지막으로 그만둔 곳의 퇴사 사유가 기준이 됩니다. 나머지 사업장의 피보험단위기간은 18개월 안이라면 합산돼요.</p>' },
      { q: '실업급여 금액은 얼마인가요?', a: '<p>알바는 대부분 하한액을 받아요. <a href="unemployment-benefit.html">실업급여 총액 계산기</a>로 확인해 보세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'holiday-pay', cat: 'work', name: '주말·공휴일 알바 휴일수당 계산기',
    short: '주휴일·공휴일에 일하면 받는 휴일근로수당(1.5배·2배)을 5인 이상/미만으로 계산',
    desc: '주말·공휴일 알바 휴일수당 계산기. 5인 이상 사업장은 휴일근로 8시간 이내 1.5배, 초과 2배. 토요일 근무와 공휴일 근무의 차이까지 쉽게 정리했어요.',
    lead: '쉬는 날(휴일)에 일하면 5인 이상 사업장은 <strong>1.5배</strong>(8시간 넘으면 2배)를 받아요.',
    inputs: [Y, WAGE,
      { id: 'hours', type: 'number', label: '휴일에 일한 시간', unit: '시간', value: 8, step: 0.5, max: 24 },
      { id: 'kind', type: 'seg', label: '어떤 날인가요?', value: 'hol', options: [['hol', '주휴일·공휴일·약정휴일'], ['sat', '토요일 (원래 쉬는 무급휴무일)'], ['work', '원래 근무하는 날 (주말 알바)']] },
      SIZE],
    run: function (v, H) {
      if (!H.pos(v.wage, v.hours)) return null;
      var five = v.size === '5plus', base = v.hours * v.wage, prem = 0;
      if (v.kind === 'hol' && five) prem = Math.min(v.hours, 8) * v.wage * 0.5 + Math.max(0, v.hours - 8) * v.wage;
      else if (five && v.hours > 8) prem = (v.hours - 8) * v.wage * 0.5;
      var total = Math.round(base + prem);
      return {
        title: '그날 받는 돈', big: H.won(total), text: '시급의 평균 ' + H.comma(total / base, 2) + '배',
        lines: [['기본 임금', H.won(base)], [v.kind === 'hol' ? '휴일근로 가산' : '연장근로 가산 (8시간 초과분)', H.won(prem)]],
        alerts: [!five ? ['info', '5인 미만 사업장은 휴일·연장 가산수당이 없어 일한 시간만큼 기본 시급만 받아요.'] : null,
          five && v.kind === 'hol' ? ['info', '1주 소정근로시간이 15시간 미만인 초단시간 알바에게는 주휴일·공휴일 유급휴일 규정이 적용되지 않아요(근로기준법 제18조 제3항). 회사가 따로 정한 약정휴일이 아니라면 휴일가산 대상인지 확인이 필요해요.'] : null,
          v.kind === 'sat' ? ['info', '토요일이 휴일이 아니라 "무급휴무일"이면 휴일가산은 없고, 그 주 근무가 40시간을 넘는 부분만 연장근로(50%)예요.'] : null,
          v.kind === 'work' ? ['info', '주말 알바처럼 원래 근무일로 약속된 토·일은 휴일이 아니라 평일과 같은 근무일이에요. 대신 다른 날이 주휴일이 됩니다.'] : null],
        values: { total: total }
      };
    },
    tests: [{ in: { wage: 10000, hours: 10, kind: 'hol', size: '5plus' }, out: { total: 160000 } }, { in: { wage: 10000, hours: 10, kind: 'hol', size: 'under5' }, out: { total: 100000 } },
      { in: { wage: 10000, hours: 10, kind: 'work', size: '5plus' }, out: { total: 110000 } }],
    article: function () { return '<h2>휴일근로수당 기준</h2><p>근로기준법 제56조 제2항에 따라 5인 이상 사업장에서 <strong>휴일</strong>에 일하면 다음을 더 줘야 합니다.</p><ul><li>8시간 이내: 통상임금의 <strong>50% 가산</strong> (총 1.5배)</li><li>8시간 초과: 통상임금의 <strong>100% 가산</strong> (총 2배)</li></ul><h2>"휴일"은 어떤 날?</h2><ul><li><strong>주휴일</strong>: 1주 개근 시 주는 유급휴일 (보통 일요일)</li><li><strong>공휴일</strong>: 2022년부터 5인 이상 사업장은 관공서 공휴일(설·추석·대체공휴일 등)이 유급휴일</li><li><strong>약정휴일</strong>: 회사 규칙으로 정한 휴일 (창립기념일 등)</li></ul><p>주 5일 근무자의 토요일은 보통 "무급휴무일"이라 휴일근로가 아니에요. 그날 일하면 주 40시간 초과분만 연장근로(50%)가 됩니다.</p><h2>주말 알바는?</h2><p>토·일만 일하기로 계약한 알바에게 토·일은 근무일이에요. 휴일가산이 아니라 평일과 똑같이 계산하고, 하루 8시간을 넘는 부분만 연장근로입니다.</p>'; },
    faqs: [
      { q: '공휴일에 쉬면 시급 알바도 돈을 받나요?', a: '<p>5인 이상 사업장이고 그 공휴일이 원래 근무일이었다면, 쉬어도 하루 소정근로시간만큼 유급휴일 임금을 받아요. 일했다면 휴일근로수당까지 더 받습니다.</p>' },
      { q: '설날에 일했는데 1.5배가 맞나요?', a: '<p>5인 이상 사업장에서 설 연휴(공휴일)에 일했다면 휴일근로로 1.5배(8시간 초과 2배)가 맞습니다.</p>' },
      { q: '휴일 대신 다른 날 쉬게 해주면요?', a: '<p>근로자대표와 서면 합의로 휴일을 다른 날로 바꾸면(휴일대체) 원래 휴일은 근무일이 되어 가산수당이 없어요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'probation-pay', cat: 'work', name: '수습기간 90% 감액 가능 여부 판별기',
    short: '수습이라 최저임금 90%만 준다는데 합법인지 계약기간·업무로 판별',
    desc: '수습기간에 최저임금의 90%만 줘도 될까? 1년 이상 근로계약, 수습 3개월 이내, 단순노무 업무가 아닐 때만 가능해요. 편의점·서빙 알바는 감액 불가인지 확인하세요.',
    lead: '수습이라고 무조건 90%를 줄 수 있는 게 아니에요. <strong>3가지 조건</strong>을 확인해 보세요.',
    inputs: [Y,
      { id: 'contract', type: 'seg', label: '근로계약 기간', value: 'short', options: [['long', '1년 이상 또는 기간 정함 없음'], ['short', '1년 미만']] },
      { id: 'job', type: 'seg', label: '하는 일', value: 'simple', options: [['simple', '단순노무 (편의점·서빙·주방보조·청소·배달·포장 등)'], ['other', '그 외 업무']] },
      { id: 'month', type: 'number', label: '수습 시작 후 몇 개월째?', unit: '개월째', value: 1, min: 1, max: 12, half: true },
      { id: 'wage', type: 'money', label: '받는(받기로 한) 시급', value: 9288, half: true }],
    run: function (v, H) {
      if (!H.ok(v.month) || v.month < 1) return null;
      var mw = H.minWage(v.year), c1 = v.contract === 'long', c2 = v.job === 'other', c3 = v.month <= 3;
      var can = c1 && c2 && c3, min = can ? Math.ceil(mw * 0.9) : mw, bad = H.ok(v.wage) && v.wage < min;
      return {
        tone: can ? 'ok' : 'bad', title: v.year + '년 최저시급 ' + H.won(mw) + ' 기준',
        big: can ? '90% 감액 가능' : '감액 불가 (100% 지급)',
        lines: [[mk(c1) + ' 1년 이상 근로계약', c1 ? '충족' : '1년 미만'], [mk(c2) + ' 단순노무가 아닌 업무', c2 ? '충족' : '단순노무'], [mk(c3) + ' 수습 시작 3개월 이내', H.comma(v.month, 1) + '개월째'], ['최소 시급', H.won(min), 'total']],
        alerts: [bad ? ['warn', '받는 시급(' + H.won(v.wage) + ')이 최소 시급보다 <b>' + H.won(min - v.wage) + '</b> 적어요. 최저임금 위반이에요.'] : null],
        values: { can: can, min: min }
      };
    },
    tests: [{ in: { year: 2026, contract: 'long', job: 'other', month: 2, wage: 9288 }, out: { can: true, min: 9288 } }, { in: { year: 2026, contract: 'long', job: 'simple', month: 2 }, out: { can: false, min: 10320 } }, { in: { year: 2026, contract: 'short', job: 'other', month: 1 }, out: { can: false } }, { in: { year: 2026, contract: 'long', job: 'other', month: 4 }, out: { can: false } }],
    article: function (H) { return '<h2>수습 감액이 가능한 조건 (최저임금법 제5조 제2항)</h2><ol><li><strong>1년 이상</strong> 기간을 정한 근로계약 (기간을 정하지 않은 계약 포함)</li><li><strong>수습 시작일부터 3개월 이내</strong></li><li><strong>단순노무업무가 아닐 것</strong> — 고용노동부 고시로 한국표준직업분류의 단순노무 종사자(대분류 9)는 수습이어도 감액할 수 없어요. 편의점·주유소·패스트푸드 등 매장 단순 업무, 주방보조, 청소, 배달, 포장, 주차관리 등이 대표적이에요. 직업분류는 실제로 하는 일로 판단하니 애매하면 1350에 확인하세요.</li></ol><p>세 조건을 모두 채워야 최저임금의 90%까지 줄 수 있어요. ' + H.Y1 + '년 기준 90%는 ' + H.won(Math.ceil(H.minWage(H.Y1) * 0.9)) + ', ' + H.Y2 + '년은 ' + H.won(Math.ceil(H.minWage(H.Y2) * 0.9)) + '입니다.</p><h2>대부분의 알바는 감액 불가</h2><p>알바는 1년 미만 계약이 많고 업무도 단순노무인 경우가 많아, 첫날부터 최저임금 100%를 받아야 하는 경우가 대부분이에요.</p>'; },
    faqs: [
      { q: '계약서에 "수습 3개월, 90% 지급"이라고 썼어요.', a: '<p>계약서에 적었더라도 법 조건을 채우지 못하면 무효예요. 차액을 청구할 수 있습니다.</p>' },
      { q: '카페 바리스타도 단순노무인가요?', a: '<p>직업분류상 바리스타는 단순노무가 아닌 "음료 조리사"로 분류될 수 있어요. 실제 하는 일을 기준으로 판단하니 애매하면 1350에 확인하세요.</p>' },
      { q: '수습기간에 해고하면 해고예고 안 해도 되나요?', a: '<p>2019년 법 개정으로 "수습 중"이라는 예외는 없어졌고, <strong>계속 일한 기간이 3개월 미만</strong>일 때만 해고예고(30일 전 통보 또는 30일분 통상임금)가 적용되지 않아요(근로기준법 제26조). 수습이어도 3개월 이상 일했다면 해고예고가 필요하고, 5인 이상 사업장은 해고에 정당한 이유도 있어야 합니다.</p>' }
    ]
  }
  ];
  if (isNode) module.exports = list; else root.Engine.register(list);
})(this);
