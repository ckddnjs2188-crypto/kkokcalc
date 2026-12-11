/* 육아·출산 계산기 */
(function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  function tbl(head, rows) { return '<div class="table-scroll"><table><thead><tr>' + head.map(function (h, i) { return '<th' + (i ? ' class="num"' : '') + '>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td' + (i ? ' class="num"' : '') + '>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; }
  function wk(days) { return Math.floor(days / 7) + '주 ' + (days % 7) + '일'; }
  function leaveMonth(H, w, i) { // 일반 육아휴직 급여 i번째 달(0부터)
    var P = H.ext.parentalLeave, t = i < 3 ? P.months1to3 : i < 6 ? P.months4to6 : P.months7plus;
    return Math.max(P.min, Math.min(w * t.rate, t.max));
  }
  function sixMonth(H, w, i) { var P = H.ext.parentalLeave; return i < 6 ? Math.max(P.min, Math.min(w, P.sixPlusSixMax[i])) : leaveMonth(H, w, i); }
  var list = [
  /* ---------------------------------------------------------------- */
  {
    slug: 'due-date', cat: 'baby', name: '출산 예정일 계산기',
    short: '마지막 생리 시작일과 생리 주기로 출산 예정일과 지금 임신 주수 계산',
    desc: '출산 예정일 계산기. 마지막 생리 시작일(LMP)과 평소 생리 주기를 넣으면 네겔레 법칙(+280일)으로 출산 예정일, 현재 임신 주수, 임신 초기·중기·후기 날짜를 계산합니다.',
    lead: '마지막 생리 시작일만 넣으면 <strong>출산 예정일</strong>과 <strong>지금 몇 주</strong>인지 알려줘요.',
    inputs: [{ id: 'lmp', type: 'date', label: '마지막 생리 시작일', value: 'today-2m' },
      { id: 'cycle', type: 'number', label: '평소 생리 주기', unit: '일', value: 28, min: 20, max: 45, half: true },
      { id: 'now', type: 'date', label: '기준일 (보통 오늘)', value: 'today', half: true }],
    run: function (v, H) {
      var l = H.d(v.lmp), now = H.d(v.now) || H.today(); if (!l) return null;
      var adj = H.ok(v.cycle) ? v.cycle - 28 : 0, due = H.addDays(l, 280 + adj), ga = H.days(l, now) - adj;
      return {
        tone: 'ok', title: '출산 예정일', big: H.kdate(due) + ' (' + H.wd(due) + ')',
        text: ga >= 0 && ga <= 300 ? '오늘 기준 <b>임신 ' + wk(ga) + '</b> · 출산까지 <b>' + H.days(now, due) + '일</b>' : '',
        lines: [['임신 중기 시작 (14주)', H.kdate(H.addDays(l, 98 + adj))], ['임신 후기 시작 (28주)', H.kdate(H.addDays(l, 196 + adj))], ['만삭 (37주)', H.kdate(H.addDays(l, 259 + adj))]],
        notes: ['예정일에 실제로 태어나는 아기는 5% 정도예요. 초음파로 잰 아기 크기에 따라 병원에서 예정일을 조정할 수 있으니 병원 예정일을 우선하세요.'],
        values: { due: H.iso(due), ga: ga }
      };
    },
    tests: [{ in: { lmp: '2026-01-01', cycle: 28, now: '2026-03-01' }, out: { due: '2026-10-08', ga: 59 } }, { in: { lmp: '2026-01-01', cycle: 35, now: '2026-03-01' }, out: { due: '2026-10-15' } }],
    article: function () { return '<h2>네겔레 법칙</h2><p>출산 예정일은 보통 <strong>마지막 생리 시작일 + 280일(40주)</strong>로 계산해요. 생리 주기가 28일보다 길거나 짧으면 그 차이만큼 예정일을 옮겨요.</p><p class="formula">출산 예정일 = 마지막 생리 시작일 + 280일 + (생리 주기 − 28일)</p><h2>예시</h2><p>마지막 생리가 2026년 1월 1일, 주기 28일이면 출산 예정일은 <strong>2026년 10월 8일</strong>이에요.</p><h2>임신 시기 구분</h2>' + tbl(['시기', '주수'], [['초기', '0~13주'], ['중기', '14~27주'], ['후기', '28주~출산'], ['만삭', '37주 이후']]) + '<p>임신 주수는 수정일이 아니라 마지막 생리 시작일부터 세기 때문에, 수정은 보통 2주차 무렵에 이루어져요.</p>'; },
    faqs: [
      { q: '병원 예정일과 달라요', a: '<p>초기 초음파(아기 머리엉덩이길이)로 잰 예정일이 더 정확해서 병원은 그 날짜를 써요. 병원 예정일을 기준으로 하세요.</p>' },
      { q: '생리 주기가 불규칙하면요?', a: '<p>마지막 생리일 계산이 부정확할 수 있어요. 초음파 예정일을 따르세요.</p>' },
      { q: '임신 주수만 알고 싶어요', a: '<p><a href="pregnancy-week.html">임신 주수 계산기</a>에 예정일을 넣으면 오늘 몇 주 며칠인지 알려줘요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'pregnancy-week', cat: 'baby', name: '임신 주수 계산기',
    short: '출산 예정일로 오늘 임신 몇 주 며칠인지, 출산까지 남은 날 계산',
    desc: '임신 주수 계산기. 병원에서 받은 출산 예정일을 넣으면 오늘 기준 임신 몇 주 며칠인지, 임신 몇 개월인지, 출산까지 며칠 남았는지 계산합니다.',
    lead: '출산 예정일을 넣으면 <strong>오늘 임신 몇 주 며칠</strong>인지 알려줘요.',
    inputs: [{ id: 'due', type: 'date', label: '출산 예정일', value: 'today+5m' }, { id: 'now', type: 'date', label: '기준일 (보통 오늘)', value: 'today' }],
    run: function (v, H) {
      var due = H.d(v.due), now = H.d(v.now) || H.today(); if (!due) return null;
      var ga = 280 - H.days(now, due); if (ga < 0 || ga > 300) return { error: '예정일을 다시 확인해 주세요. 지금 기준으로 임신 기간(0~42주) 밖이에요.' };
      var w = Math.floor(ga / 7), tri = w < 14 ? '초기' : w < 28 ? '중기' : '후기';
      return {
        tone: 'ok', title: '오늘은', big: '임신 ' + wk(ga), text: '임신 <b>' + tri + '</b> · 약 <b>' + Math.min(10, Math.floor(ga / 28) + 1) + '개월</b>째 · 출산까지 <b>' + Math.max(0, H.days(now, due)) + '일</b>',
        lines: [['마지막 생리 시작일 (추정)', H.kdate(H.addDays(due, -280))], ['진행률', H.pct(Math.min(1, ga / 280))]],
        values: { ga: ga, week: w }
      };
    },
    tests: [{ in: { due: '2026-10-08', now: '2026-05-01' }, out: { ga: 120, week: 17 } }],
    article: function () { return '<h2>계산 방법</h2><p class="formula">임신 일수 = 280일 − (출산 예정일 − 오늘)<br>임신 주수 = 임신 일수 ÷ 7 (나머지는 일)</p><p>예: 예정일 10월 8일, 오늘 5월 1일 → 남은 날 160일 → 임신 120일 = <strong>17주 1일</strong>이에요.</p><h2>임신 개월 수 세는 법</h2><p>임신 개월은 4주(28일)를 한 달로 세서 40주 = 10개월이에요. 그래서 달력 개월 수와 조금 달라요.</p><h2>주수별 주요 검사 (일반적)</h2>' + tbl(['주수', '검사'], [['11~13주', '1차 기형아(목투명대) 검사'], ['15~20주', '2차 기형아(쿼드) 검사'], ['20~24주', '정밀 초음파'], ['24~28주', '임신성 당뇨 검사']]); },
    faqs: [
      { q: '임신 확인서는 언제 받나요?', a: '<p>병원에서 임신이 확인되면 받을 수 있어요. 국민행복카드(임신·출산 진료비 지원) 신청에 필요해요.</p>' },
      { q: '출산휴가는 몇 주부터 쓸 수 있나요?', a: '<p>출산전후휴가 90일(다태아 120일) 중 출산 후 45일 이상이 보장되도록 나눠 써요. 출산 전에는 최대 44일까지 쓸 수 있어요.</p>' },
      { q: '받을 수 있는 지원금도 궁금해요', a: '<p><a href="birth-support-total.html">출산 지원금 합계 계산기</a>를 확인하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'child-benefit-total', cat: 'baby', name: '부모급여·아동수당 총액 계산기',
    short: '아이 한 명이 자라는 동안 받는 첫만남이용권·부모급여·아동수당·양육수당 합계',
    desc: '부모급여·아동수당 총액 계산기. 첫만남이용권(첫째 200만·둘째 이상 300만원), 부모급여(0세 월 100만·1세 월 50만원), 아동수당(월 10만원), 가정양육수당을 더해 아이 1명이 받는 현금 지원 총액을 계산합니다.',
    lead: '아이 한 명이 클 때까지 받는 <strong>나라 현금 지원</strong>을 다 더해 봐요.',
    inputs: [{ id: 'order', type: 'seg', label: '출생 순서', value: '1', options: [['1', '첫째'], ['2', '둘째 이상']] },
      { id: 'age', type: 'select', label: '아동수당 지급 나이', value: 9, options: [[9, '만 9세 미만 (2026년 현행)'], [13, '만 13세 미만 (2030년까지 확대 계획)']] },
      { id: 'home', type: 'check', label: '24개월 이후 어린이집·유치원 안 보내고 집에서 키움 (가정양육수당)' },
      { id: 'region', type: 'select', label: '사는 지역 (2026년 아동수당 지역별 금액)', value: 'metro', options: [['metro', '수도권 (월 10만 원)'], ['nonmetro', '비수도권 (월 10.5만 원)'], ['decline', '인구감소지역 우대 (월 11만 원)'], ['special', '인구감소지역 특별 (월 12만 원)']] }],
    run: function (v, H) {
      var C = H.ext.childSupport, first = v.order === '1' ? C.firstMeeting1 : C.firstMeeting2, pb = C.parentBenefit0 * 12 + C.parentBenefit1 * 12;
      var am = +v.age * 12, perMonth = C.childAllowanceByRegion[v.region] || C.childAllowance, allow = perMonth * am, home = v.home ? C.homeCare * (86 - 24) : 0, total = first + pb + allow + home;
      return {
        tone: 'ok', title: '아이 1명 현금 지원 합계', big: H.won(total), text: '<b>' + H.man(total) + '</b>',
        lines: [['첫만남이용권', H.won(first)], ['부모급여 (0세 ' + H.man(C.parentBenefit0) + ' × 12 + 1세 ' + H.man(C.parentBenefit1) + ' × 12)', H.won(pb)], ['아동수당 (월 ' + H.man(perMonth) + ' × ' + am + '개월)', H.won(allow)], v.home ? ['가정양육수당 (24~86개월, 62개월)', H.won(home)] : null],
        notes: ['어린이집을 이용하면 부모급여 중 보육료만큼은 바우처로 바뀌어 현금이 줄어요 → <a href="daycare-vs-home.html">어린이집 vs 가정양육 비교</a>. 2027년 7월 이후 출생아는 지원 체계 개편이 예정돼 있어요(확정 전).', '지역별 아동수당 금액은 2026년 기준이에요. 앞으로 금액이 바뀌면 총액도 달라져요. 이사하면 새 주소지 금액으로 바뀌어요.'],
        values: { total: total }
      };
    },
    tests: [{ in: { order: '1', age: '9', home: false, region: 'metro' }, out: { total: 30800000 } }, { in: { order: '2', age: '13', home: true, region: 'metro' }, out: { total: 42800000 } },
      { in: { order: '1', age: '9', home: false, region: 'nonmetro' }, out: { total: 31340000 } }, { in: { order: '1', age: '9', home: false, region: 'special' }, out: { total: 32960000 } }],
    article: function (H) { var C = H.ext.childSupport; return '<h2>' + H.Y1 + '년 아이 1명이 받는 현금 지원</h2>' + tbl(['지원', '금액', '기간'], [['첫만남이용권', '첫째 ' + H.man(C.firstMeeting1) + ' · 둘째 이상 ' + H.man(C.firstMeeting2), '출생 시 1회 (바우처)'], ['부모급여', '월 ' + H.man(C.parentBenefit0), '0~11개월'], ['부모급여', '월 ' + H.man(C.parentBenefit1), '12~23개월'], ['아동수당', '월 ' + H.man(C.childAllowanceByRegion.metro) + '(수도권) ~ ' + H.man(C.childAllowanceByRegion.special) + '(인구감소지역 특별)', '만 ' + C.childAllowanceAgeByYear[H.Y1] + '세 미만'], ['가정양육수당', '월 ' + H.man(C.homeCare), '24~86개월 (어린이집·유치원 미이용)']]) + '<h2>예시 (첫째, 현행 기준)</h2><p>첫만남이용권 200만 원 + 부모급여 1,800만 원 + 아동수당 1,080만 원(수도권 월 10만 원 × 108개월) = <strong>3,080만 원</strong>이에요. 비수도권이면 아동수당이 월 10.5만 원이라 3,134만 원이에요.</p><h2>아동수당 확대</h2><p>아동수당 지급 나이는 2026년 만 9세 미만에서 해마다 1세씩 늘려 2030년 만 13세 미만까지 확대하는 계획이에요. 확대되면 아이 1명당 최대 400만 원 정도가 늘어요.</p>'; },
    faqs: [
      { q: '신청은 어디서 하나요?', a: '<p>출생신고 때 주민센터에서 "행복출산 원스톱 서비스"로 한 번에 신청하거나, 복지로·정부24에서 온라인으로 신청할 수 있어요.</p>' },
      { q: '늦게 신청하면 못 받나요?', a: '<p>부모급여·아동수당은 출생일 포함 60일 안에 신청해야 출생월부터 소급해서 받아요.</p>' },
      { q: '부모 소득에 따라 달라지나요?', a: '<p>부모급여·아동수당·첫만남이용권은 소득과 관계없이 모든 아이가 받아요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'birth-support-total', cat: 'baby', name: '출산 첫해 지원금 합계 계산기',
    short: '출산 후 1년 동안 받는 첫만남이용권·부모급여·아동수당·지자체 지원금·육아휴직 급여 합계',
    desc: '출산 지원금 합계 계산기. 첫만남이용권, 부모급여 0세, 아동수당, 우리 지역 출산지원금, 육아휴직 급여를 더해 아이가 태어난 첫해에 받는 돈을 계산합니다.',
    lead: '아이가 태어난 <strong>첫 1년</strong> 동안 받을 수 있는 돈을 한 번에 더해요.',
    inputs: [{ id: 'order', type: 'seg', label: '출생 순서', value: '1', options: [['1', '첫째'], ['2', '둘째 이상']] },
      { id: 'local', type: 'money', label: '우리 지자체 출산지원금 (첫해 받는 금액)', value: 0, hint: '시·군·구청 누리집에서 확인 (지역마다 0원~수백만 원)' },
      { id: 'wage', type: 'money', label: '육아휴직할 부모의 월 통상임금 (없으면 0)', value: 0, half: true },
      { id: 'lm', type: 'number', label: '첫해 육아휴직 개월', unit: '개월', value: 0, max: 12, half: true }],
    run: function (v, H) {
      var C = H.ext.childSupport, first = v.order === '1' ? C.firstMeeting1 : C.firstMeeting2, pb = C.parentBenefit0 * 12, ca = C.childAllowance * 12, leave = 0;
      for (var i = 0; i < Math.min(12, Math.round(v.lm || 0)); i++) if (H.pos(v.wage)) leave += leaveMonth(H, v.wage, i);
      var total = first + pb + ca + (v.local || 0) + leave;
      return {
        tone: 'ok', title: '첫해 받는 돈 (추정)', big: H.won(total), text: '<b>' + H.man(total) + '</b>',
        lines: [['첫만남이용권', H.won(first)], ['부모급여 0세 (12개월)', H.won(pb)], ['아동수당 (12개월)', H.won(ca)], ['지자체 출산지원금', H.won(v.local || 0)], leave ? ['육아휴직 급여 (' + Math.round(v.lm) + '개월)', H.won(leave)] : null],
        notes: ['어린이집을 이용하면 부모급여 일부가 보육료 바우처로 바뀌어요. 출산전후휴가 급여(고용보험)·배우자 출산휴가 급여, 산모·신생아 건강관리 등 서비스 지원은 빠져 있어요.'],
        values: { total: total, leave: leave }
      };
    },
    tests: [{ in: { order: '1', local: 0, wage: 0, lm: 0 }, out: { total: 15200000 } }, { in: { order: '1', local: 0, wage: 3000000, lm: 12 }, out: { leave: 23100000 } }],
    article: function () { return '<h2>첫해에 받을 수 있는 돈</h2><ul><li><strong>첫만남이용권</strong>: 첫째 200만 원, 둘째 이상 300만 원 (국민행복카드 바우처)</li><li><strong>부모급여</strong>: 0세 월 100만 원</li><li><strong>아동수당</strong>: 월 10만 원</li><li><strong>지자체 출산지원금</strong>: 지역마다 달라요</li><li><strong>육아휴직 급여</strong>: 1~3개월 월 최대 250만, 4~6개월 200만, 7개월 이후 160만 원</li></ul><h2>예시</h2><p>첫째, 지자체 지원 없음, 육아휴직 안 하면 200만 + 1,200만 + 120만 = <strong>1,520만 원</strong>이에요. 월급 300만 원인 부모가 12개월 육아휴직하면 휴직 급여 2,250만 원이 더해져요.</p><h2>신청 팁</h2><p>출생신고 때 "행복출산 원스톱 서비스"로 대부분 한 번에 신청할 수 있어요. 육아휴직 급여는 휴직 시작 후 고용24에서 신청해요.</p>'; },
    faqs: [
      { q: '육아휴직 급여는 어떻게 계산돼요?', a: '<p>통상임금의 100%(1~6개월), 80%(7개월~)를 상한 안에서 받아요. <a href="parental-leave-pay.html">육아휴직 급여 계산기</a>에서 자세히 볼 수 있어요.</p>' },
      { q: '부부가 같이 휴직하면 더 받나요?', a: '<p>6+6 부모육아휴직제로 첫 6개월 상한이 올라가요. <a href="dual-parental-leave.html">부부 육아휴직 계산기</a>를 확인하세요.</p>' },
      { q: '지자체 지원금은 어디서 봐요?', a: '<p>시·군·구청 누리집이나 복지로 "우리 지역 복지서비스"에서 확인할 수 있어요. 거주 기간 조건이 있는 곳이 많아요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'formula-amount', cat: 'baby', name: '분유 양 계산기',
    short: '아기 몸무게와 개월 수로 하루 분유량과 1회 수유량 계산',
    desc: '분유 수유량 계산기. 아기 몸무게(kg)와 개월 수를 넣으면 체중 1kg당 하루 150ml 기준 하루 분유량과 수유 횟수별 1회 수유량을 계산합니다.',
    lead: '아기 몸무게와 개월 수로 <strong>하루 분유량</strong>과 <strong>1회 수유량</strong>을 계산해요.',
    inputs: [{ id: 'kg', type: 'number', label: '아기 몸무게', unit: 'kg', value: 5, step: 0.1, half: true }, { id: 'm', type: 'number', label: '개월 수', unit: '개월', value: 2, max: 12, half: true }],
    run: function (v, H) {
      if (!H.pos(v.kg) || !H.ok(v.m)) return null;
      var m = v.m, daily = m < 6 ? Math.min(v.kg * 150, 1000) : Math.min(v.kg * 120, 800), feeds = m < 1 ? 8 : m < 3 ? 7 : m < 6 ? 5 : 4, per = Math.round(daily / feeds / 10) * 10;
      return {
        tone: 'ok', title: '하루 분유량 (대략)', big: H.comma(daily) + 'ml',
        text: '하루 <b>' + feeds + '회</b> 먹이면 1회 약 <b>' + per + 'ml</b>',
        lines: [['계산 기준', (m < 6 ? '체중 × 150ml (최대 1,000ml)' : '이유식 병행, 체중 × 120ml (최대 800ml)')], ['수유 간격 (대략)', Math.round(24 / feeds * 10) / 10 + '시간']],
        notes: ['아기마다 먹는 양은 차이가 커요. 몸무게가 잘 늘고 소변(하루 6회 이상)을 잘 보면 충분히 먹는 거예요. 분유통에 적힌 제조사 기준과 소아과 상담을 우선하세요.'],
        values: { daily: daily, per: per }
      };
    },
    tests: [{ in: { kg: 5, m: 2 }, out: { daily: 750, per: 110 } }, { in: { kg: 8, m: 7 }, out: { daily: 800, per: 200 } }],
    article: function () { return '<h2>분유량 계산 기준</h2><p>생후 6개월까지는 보통 <strong>체중 1kg당 하루 150ml</strong> 정도를 먹어요. 하루 1,000ml를 넘지 않는 게 일반적인 권장이에요. 6개월 이후에는 이유식을 시작해서 분유량이 줄어요.</p><p class="formula">하루 분유량 = 몸무게(kg) × 150ml<br>1회 수유량 = 하루 분유량 ÷ 수유 횟수</p><h2>개월별 수유 횟수 (대략)</h2>' + tbl(['월령', '하루 수유 횟수'], [['0~1개월', '8회 이상'], ['1~3개월', '6~7회'], ['3~6개월', '5회'], ['6~12개월', '3~4회 + 이유식']]) + '<h2>예시</h2><p>2개월, 5kg이면 하루 750ml, 7회 수유로 1회 약 110ml예요.</p>'; },
    faqs: [
      { q: '정해진 양보다 많이 먹어요', a: '<p>아기가 배고파하는 신호를 보이면 조금 더 줘도 괜찮아요. 다만 자주 토하거나 체중이 너무 빨리 늘면 소아과와 상담하세요.</p>' },
      { q: '모유와 섞어 먹이면요?', a: '<p>혼합 수유는 모유 먹는 양을 알기 어려워요. 하루 분유량에서 모유 수유 횟수만큼 줄여 보세요.</p>' },
      { q: '우리 아기 성장이 정상인지 궁금해요', a: '<p><a href="baby-growth-percentile.html">아기 성장 백분위 계산기</a>에서 WHO 기준으로 확인할 수 있어요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'corrected-age', cat: 'baby', name: '이른둥이 교정 나이 계산기',
    short: '출생일과 출생 당시 임신 주수로 미숙아(이른둥이)의 교정 나이 계산',
    desc: '이른둥이 교정 연령 계산기. 출생일과 태어날 때 임신 주수를 넣으면 실제 나이에서 일찍 태어난 기간을 빼 교정 나이(개월·일)를 계산합니다. 발달 평가와 예방접종 참고용입니다.',
    lead: '일찍 태어난 아기는 <strong>교정 나이</strong>로 발달을 봐요. 출생일과 출생 주수를 넣으세요.',
    inputs: [{ id: 'birth', type: 'date', label: '출생일', value: 'today-3m' },
      { id: 'gw', type: 'number', label: '태어날 때 임신 주수', unit: '주', value: 32, min: 22, max: 40, half: true }, { id: 'gd', type: 'number', label: '+ 일', unit: '일', value: 0, max: 6, half: true },
      { id: 'now', type: 'date', label: '기준일 (보통 오늘)', value: 'today' }],
    run: function (v, H) {
      var b = H.d(v.birth), now = H.d(v.now) || H.today(); if (!b || !H.ok(v.gw)) return null;
      var early = Math.max(0, 280 - (v.gw * 7 + (v.gd || 0))), real = H.days(b, now), corr = real - early, cd = H.addDays(b, early);
      function age(from) { var m = H.monthsBetween(from, now), r = H.days(H.addMonths(from, m), now); return m + '개월 ' + r + '일'; }
      return {
        tone: 'ok', title: '교정 나이', big: corr < 0 ? '예정일 전 (' + (-corr) + '일 남음)' : age(cd),
        lines: [['실제 나이', age(b) + ' (' + real + '일)'], ['일찍 태어난 기간', wk(early)], ['원래 출산 예정일', H.kdate(cd)]],
        notes: ['교정 나이는 보통 만 2세(24개월)까지 발달·성장 평가에 써요. 예방접종은 교정 나이가 아니라 실제 나이 기준으로 맞혀요.'],
        values: { corr: corr }
      };
    },
    tests: [{ in: { birth: '2026-01-01', gw: 32, gd: 0, now: '2026-05-01' }, out: { corr: 64 } }],
    article: function () { return '<h2>교정 나이란?</h2><p>37주 전에 태어난 이른둥이는 엄마 배 속에 있었어야 할 기간만큼 발달이 늦게 보이는 게 자연스러워요. 그래서 <strong>실제 나이에서 일찍 태어난 기간을 뺀 교정 나이</strong>로 발달을 평가해요.</p><p class="formula">교정 나이 = 실제 나이 − (40주 − 출생 시 임신 주수)</p><h2>예시</h2><p>32주에 태어나 지금 생후 120일이면 일찍 태어난 기간 8주(56일)를 빼 교정 나이 64일, 약 <strong>2개월</strong>이에요.</p><h2>언제까지 쓰나요?</h2><p>대부분 만 2세까지 교정 나이를 쓰고, 그 이후에는 실제 나이로 봐요. 매우 일찍 태어난 경우 의사가 더 오래 쓰기도 해요.</p>'; },
    faqs: [
      { q: '예방접종도 교정 나이로 하나요?', a: '<p>아니요. 예방접종은 실제 나이(출생일) 기준으로 맞히는 게 원칙이에요.</p>' },
      { q: '이른둥이 지원이 있나요?', a: '<p>미숙아 의료비 지원, 영유아 건강검진 교정 나이 적용 등이 있어요. 보건소에 문의하세요.</p>' },
      { q: '성장 백분위도 교정 나이로 보나요?', a: '<p>네, 만 2세까지는 교정 나이로 성장 곡선에 표시해요. <a href="baby-growth-percentile.html">성장 백분위 계산기</a>에 교정 개월 수를 넣으세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'daycare-vs-home', cat: 'baby', name: '어린이집 vs 가정양육 지원금 비교',
    short: '아이 나이별로 어린이집 보낼 때와 집에서 키울 때 받는 현금·부담 비용 비교',
    desc: '어린이집 vs 가정양육 비교 계산기. 0세는 부모급여 100만원 중 보육료 차액, 1세는 보육료 바우처, 2세 이상은 가정양육수당 10만원 기준으로 어린이집 이용 시와 집에서 키울 때 받는 현금과 부담 비용을 비교합니다.',
    lead: '아이를 <strong>어린이집에 보낼 때</strong>와 <strong>집에서 키울 때</strong> 손에 쥐는 돈이 어떻게 다른지 비교해요.',
    inputs: [{ id: 'm', type: 'number', label: '아이 개월 수', unit: '개월', value: 6, max: 86 },
      { id: 'extra', type: 'money', label: '어린이집 추가 부담 (특별활동비·필요경비, 월)', value: 50000 }],
    run: function (v, H) {
      if (!H.ok(v.m) || v.m < 0) return null;
      var C = H.ext.childSupport, m = v.m, home, care, vou = 0, cls;
      if (m < 12) { home = C.parentBenefit0; vou = C.daycareVoucher[0]; care = Math.max(0, C.parentBenefit0 - vou); cls = '0세반'; }
      else if (m < 24) { home = C.parentBenefit1; vou = C.daycareVoucher[1]; care = Math.max(0, C.parentBenefit1 - vou); cls = '1세반'; }
      else { home = C.homeCare; vou = m < 36 ? C.daycareVoucher[2] : 0; care = 0; cls = m < 36 ? '2세반' : '3~5세 누리과정'; }
      var careNet = care - (v.extra || 0);
      return {
        title: m + '개월 · 매달 받는 현금 비교',
        groups: [{ title: '집에서 키울 때', big: H.won(home), text: m < 24 ? '부모급여 전액 현금' : '가정양육수당' }, { title: '어린이집 보낼 때', big: H.won(careNet), text: (vou ? '보육료 ' + H.won(vou) + '는 어린이집으로 (바우처)' : '누리과정 지원금이 어린이집으로') + (v.extra ? ' · 추가 부담 ' + H.won(v.extra) + ' 차감' : ''), lines: [['현금으로 받는 차액', H.won(care)], ['반', cls]] }],
        notes: ['아동수당(월 10만 원)은 어디서 키우든 똑같이 받아서 비교에서 뺐어요. 맞벌이라면 어린이집 이용으로 일을 계속할 수 있는 효과(소득)도 함께 생각하세요. 보육료 단가는 2026년 기준이에요.'],
        values: { home: home, care: careNet }
      };
    },
    tests: [{ in: { m: 6, extra: 50000 }, out: { home: 1000000, care: 366000 } }, { in: { m: 18, extra: 0 }, out: { home: 500000, care: 0 } }, { in: { m: 30, extra: 50000 }, out: { home: 100000, care: -50000 } }],
    article: function (H) { var C = H.ext.childSupport; return '<h2>나이별 지원 방식</h2>' + tbl(['나이', '집에서 키우면', '어린이집 보내면'], [['0세 (0~11개월)', '부모급여 월 ' + H.man(C.parentBenefit0), '보육료 ' + H.man(C.daycareVoucher[0]) + ' 바우처 + 차액 ' + H.man(C.parentBenefit0 - C.daycareVoucher[0]) + ' 현금'], ['1세 (12~23개월)', '부모급여 월 ' + H.man(C.parentBenefit1), '보육료 ' + H.man(C.daycareVoucher[1]) + ' 바우처 (현금 없음)'], ['2세 이상', '가정양육수당 월 ' + H.man(C.homeCare), '보육료·누리과정 지원 (현금 없음)']]) + '<h2>예시</h2><p>6개월 아기: 집에서 키우면 월 100만 원, 어린이집에 보내면 보육료 58.4만 원은 어린이집으로 가고 41.6만 원을 현금으로 받아요. 특별활동비 등 5만 원을 내면 실제로 남는 건 36.6만 원이에요.</p><h2>무엇이 유리할까?</h2><p>현금만 보면 집에서 키우는 게 많지만, 부모가 일을 계속해서 버는 소득과 아이의 적응, 돌봄 여건을 함께 따져야 해요.</p>'; },
    faqs: [
      { q: '어린이집을 중간에 옮기면요?', a: '<p>보육료 바우처는 다니는 어린이집으로 지급돼요. 복지로에서 변경 신청하면 돼요.</p>' },
      { q: '종일반과 맞춤반은 차이가 있나요?', a: '<p>2025년 이후 0~2세 보육료는 기본보육 기준으로 지원되고, 어린이집 이용 시간에 따라 제도가 달라질 수 있어요. 어린이집에 확인하세요.</p>' },
      { q: '아이 한 명이 받는 지원 총액은요?', a: '<p><a href="child-benefit-total.html">부모급여·아동수당 총액 계산기</a>에서 확인하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'dual-parental-leave', cat: 'baby', name: '부부 육아휴직 급여 계산기 (6+6)', consult: '<a href="tel:1350">고용노동부 고객상담센터 ☎ 1350</a>',
    short: '엄마·아빠가 함께 육아휴직하면 받는 6+6 부모육아휴직제 급여와 일반 육아휴직 비교',
    desc: '6+6 부모육아휴직제 계산기. 부부가 모두 생후 18개월 안에 육아휴직하면 첫 6개월 통상임금 100%(월 250만~450만원 상한)를 받는 급여를 계산하고 일반 육아휴직과 비교합니다.',
    lead: '부부가 같이 육아휴직하면 <strong>첫 6개월 상한이 크게 올라가요</strong>. 얼마나 더 받는지 비교해 보세요.',
    inputs: [{ id: 'wa', type: 'money', label: '엄마 월 통상임금', value: 3000000, half: true }, { id: 'ma', type: 'number', label: '엄마 휴직 개월', unit: '개월', value: 6, max: 18, half: true },
      { id: 'wb', type: 'money', label: '아빠 월 통상임금', value: 4000000, half: true }, { id: 'mb', type: 'number', label: '아빠 휴직 개월', unit: '개월', value: 6, max: 18, half: true }],
    run: function (v, H) {
      if (!H.pos(v.wa, v.wb) || !H.ok(v.ma, v.mb)) return null;
      var both = v.ma >= 1 && v.mb >= 1;
      function tot(w, n, six) { var s = 0, k = H.clamp(Math.round(n), 0, 18); for (var i = 0; i < k; i++) s += six ? sixMonth(H, w, i) : leaveMonth(H, w, i); return s; }
      var a6 = tot(v.wa, v.ma, both), b6 = tot(v.wb, v.mb, both), a = tot(v.wa, v.ma, false), b = tot(v.wb, v.mb, false);
      return {
        tone: 'ok', title: both ? '6+6 적용 시 부부 합계' : '한 명만 휴직 (6+6 적용 안 됨)', big: H.won(a6 + b6), text: both ? '일반 육아휴직보다 <b>' + H.won(a6 + b6 - a - b) + '</b> 더 받아요' : '',
        groups: [{ title: '엄마', big: H.won(a6), lines: [['일반 기준이면', H.won(a)]] }, { title: '아빠', big: H.won(b6), lines: [['일반 기준이면', H.won(b)]] }],
        notes: ['6+6은 자녀 생후 18개월 안에 부모 모두 육아휴직을 쓸 때 각자 첫 6개월에 적용돼요(상한 1·2개월 250만, 3개월 300만, 4개월 350만, 5개월 400만, 6개월 450만 원). 동시에 쓰든 순서대로 쓰든 가능해요. 한부모는 별도 기준이 있어요.'],
        values: { six: a6 + b6, normal: a + b }
      };
    },
    tests: [{ in: { wa: 3000000, ma: 6, wb: 4000000, mb: 6 }, out: { six: 36500000, normal: 27000000 } }, { in: { wa: 3000000, ma: 12, wb: 4000000, mb: 0 }, out: { six: 23100000 } }],
    article: function (H) { var P = H.ext.parentalLeave; return '<h2>6+6 부모육아휴직제란?</h2><p>자녀가 생후 18개월이 되기 전에 <strong>부모 모두 육아휴직</strong>을 하면, 각자 첫 6개월 동안 통상임금의 100%를 높은 상한까지 받는 제도예요.</p>' + tbl(['개월', '6+6 상한 (각자)', '일반 상한'], P.sixPlusSixMax.map(function (x, i) { return [(i + 1) + '개월', H.won(x), H.won(i < 3 ? P.months1to3.max : P.months4to6.max)]; })) + '<p>7개월째부터는 일반 기준(통상임금 80%, 상한 160만 원)이에요.</p><h2>예시</h2><p>엄마 월 300만 원, 아빠 월 400만 원, 각자 6개월 휴직이면 6+6으로 엄마 1,700만 + 아빠 1,950만 = <strong>3,650만 원</strong>, 일반 기준(2,700만 원)보다 950만 원 더 받아요.</p>'; },
    faqs: [
      { q: '꼭 동시에 써야 하나요?', a: '<p>아니요. 생후 18개월 안이면 같이 쓰든 차례로 쓰든 둘 다 적용돼요.</p>' },
      { q: '육아휴직은 최대 몇 개월이에요?', a: '<p>1인당 1년이 기본이고, 부모가 각각 3개월 이상 쓰면(또는 한부모 등) 1년 6개월까지 늘어나요.</p>' },
      { q: '사후지급금은 없어졌나요?', a: '<p>2025년부터 급여의 25%를 복직 후 주던 사후지급금이 없어지고 휴직 중에 전액 받아요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'maternity-leave-pay', cat: 'baby', name: '출산휴가 급여 계산기', consult: '<a href="tel:1350">고용노동부 고객상담센터 ☎ 1350</a>',
    short: '월 통상임금으로 출산휴가 90일(쌍둥이 120일) 동안 회사와 고용보험에서 받는 돈 계산',
    desc: '출산휴가 급여 계산기. 출산전후휴가 90일(미숙아 100일, 쌍둥이 이상 120일) 동안 처음 60일은 회사가 통상임금 전액, 마지막 30일은 고용보험이 월 최대 220만원을 주는 기준으로 총액과 기간별 금액을 계산합니다.',
    lead: '월 통상임금과 <strong>지금 몇 개월째인지</strong> 넣으면 <strong>이번 달 받는 돈</strong>과 출산휴가 전체 총액을 보여드려요.',
    inputs: [
      { id: 'wage', type: 'money', label: '월 통상임금 (세전)', value: 3000000 },
      { id: 'kind', type: 'seg', label: '출산 경우', value: 'one', options: [['one', '한 명 (90일)'], ['multi', '쌍둥이 이상 (120일)'], ['preemie', '미숙아 (100일)']] },
      { id: 'now', type: 'number', label: '이번 달은 출산휴가 몇 개월째인가요?', unit: '개월째', value: 1, max: 4, min: 1 }],
    run: function (v, H) {
      if (!H.pos(v.wage)) return null;
      var M = H.ext.maternityLeave, K = M.kinds[v.kind] || M.kinds.one, last = K.days - K.first;
      // 30일씩 나눠 달마다 받는 돈: 회사 몫(처음 기간, 통상임금 전액) + 고용보험 몫(나머지, 30일에 상한까지)
      var blocks = [], emp = 0, gov = 0, nb = Math.ceil(K.days / 30);
      // 누적 금액의 차이로 달마다 금액을 구해, 달별 금액을 더하면 공식 총액(90일 660만 원 상한 등)과 정확히 같게 함
      var cumE = function (d) { return H.floor(v.wage * Math.min(d, K.first) / 30); }, cumG = function (d) { return H.floor10(Math.min(v.wage, M.cap30) * Math.max(0, d - K.first) / 30); };
      for (var i = 0; i < nb; i++) {
        var s = i * 30, e = Math.min(s + 30, K.days);
        var be = cumE(e) - cumE(s), bg = cumG(e) - cumG(s);
        blocks.push({ from: s + 1, to: e, emp: be, gov: bg, sum: be + bg }); emp += be; gov += bg;
      }
      var total = emp + gov, now = H.clamp(Math.round(H.pos(v.now) ? v.now : 1), 1, nb), cur = blocks[now - 1];
      var who = function (b) { return b.emp && b.gov ? '회사 ' + H.man(b.emp) + ' + 고용보험 ' + H.man(b.gov) : b.emp ? '회사가 통상임금 전액' : '고용보험 (최대 ' + H.man(M.cap30) + ')'; };
      return {
        tone: 'ok', title: now + '개월째(' + cur.from + '~' + cur.to + '일) 받는 돈', big: H.won(cur.sum),
        text: who(cur) + '<br>출산휴가 ' + K.days + '일 총액 <b>' + H.won(total) + '</b>',
        html: '<div class="schedule">' + blocks.map(function (b, i) { return '<div' + (i + 1 === now ? ' class="on"' : '') + '>' + (i + 1) + '개월째 · ' + H.man(b.sum) + (i + 1 === now ? ' ◀' : '') + '</div>'; }).join('') + '</div>',
        notes: ['중소기업 등 우선지원대상기업이면 처음 ' + K.first + '일도 고용보험이 30일에 최대 ' + H.man(M.cap30) + '까지 주고, 모자라는 금액은 회사가 채워요. 어느 쪽이든 내가 받는 총액은 같아요.',
          '고용보험 급여를 받으려면 휴가가 끝나는 날까지 고용보험 가입 기간(피보험단위기간)이 ' + M.insuredDays + '일 이상이어야 해요. 시간당 통상임금이 최저시급보다 낮으면 최저시급으로 계산해요.',
          '회사 몫은 보통 평소 월급날에 받고, 고용보험 몫은 고용24에서 신청한 뒤 들어와요. ' + '정확한 금액은 고용24의 "출산전후휴가 급여 모의계산"이나 고용노동부 고객상담센터(☎1350)에서 확인하세요.'],
        values: { total: total, emp: emp, gov: gov, cur: cur.sum, now: now }
      };
    },
    tests: [{ in: { wage: 3000000, kind: 'one' }, out: { total: 8200000, emp: 6000000, gov: 2200000 } }, { in: { wage: 2000000, kind: 'one' }, out: { total: 6000000 } },
      { in: { wage: 3000000, kind: 'multi' }, out: { emp: 7500000, gov: 3300000, total: 10800000 } }, { in: { wage: 3000000, kind: 'preemie' }, out: { gov: 2933330, total: 8933330 } },
      { in: { wage: 2000000, kind: 'preemie' }, out: { gov: 2666660 } },
      { in: { wage: 3000000, kind: 'one', now: 3 }, out: { cur: 2200000 } }, { in: { wage: 3000000, kind: 'multi', now: 3 }, out: { cur: 2600000 } },
      { in: { wage: 3000000, kind: 'preemie', now: 4 }, out: { cur: 733330 } }, { in: { wage: 3000000, kind: 'one', now: 4 }, out: { now: 3, cur: 2200000 } }],
    article: function (H) {
      var M = H.ext.maternityLeave;
      return '<h2>출산휴가 급여, 누가 얼마를 주나요?</h2><p>출산전후휴가는 90일이에요(쌍둥이 이상 120일, 미숙아를 낳으면 100일). 처음 60일(쌍둥이 이상 75일)은 <strong>회사가 통상임금 전액</strong>을 주는 유급휴가이고, 나머지 기간은 <strong>고용보험</strong>에서 통상임금을 주되 30일에 ' + H.won(M.cap30) + '까지만 줘요.</p>' +
        tbl(['경우', '전체 기간', '회사 (통상임금 전액)', '고용보험 (상한)'], [['한 명', '90일', '처음 60일', '마지막 30일 (최대 ' + H.man(M.cap30) + ')'], ['쌍둥이 이상', '120일', '처음 75일', '마지막 45일 (최대 ' + H.man(M.cap30 * 1.5) + ')'], ['미숙아', '100일', '처음 60일', '마지막 40일']]) +
        '<p>중소기업 등 우선지원대상기업이면 처음 60일도 고용보험이 30일에 최대 ' + H.man(M.cap30) + '까지 지원하고 회사가 차액을 줘요. 받는 사람 입장에서 총액은 같아요.</p>' +
        '<h2>예시</h2><p>월 통상임금 300만 원, 한 명 출산이면 300만×2 + 220만 = <strong>820만 원</strong>이에요. 월 200만 원이면 상한에 안 걸려서 200만×3 = 600만 원이에요.</p>' +
        '<h2>배우자(아빠) 출산휴가</h2><p>배우자 출산휴가는 ' + M.spouseDays + '일이에요. 우선지원대상기업에 다니면 고용보험에서 ' + M.spouseDays + '일분 통상임금을 최대 ' + H.won(M.spouseCap) + '까지 줘요.</p>' +
        '<h2>고용보험 가입 기간이 모자라면</h2><p>가입 기간 180일을 못 채웠거나 프리랜서·1인 사업자라서 출산휴가 급여를 못 받으면, "고용보험 미적용자 출산급여"로 총 ' + H.man(M.uninsured) + '을 받을 수 있어요(조건이 있어요). 고용24에서 신청해요.</p>';
    },
    faqs: [
      { q: '출산휴가 끝나고 육아휴직하면 매달 얼마 받나요?', a: '<p>육아휴직 급여는 1~3개월 월 최대 250만 원, 4~6개월 200만 원, 7개월부터 160만 원이에요. <a href="parental-leave-pay.html">육아휴직 급여 계산기</a>에서 달마다 받는 금액을 계산해 보세요. 부부가 함께 쓰면 <a href="dual-parental-leave.html">6+6 계산기</a>를 보세요.</p>' },
      { q: '출산휴가는 언제부터 쓸 수 있나요?', a: '<p>출산 전후로 나눠 쓰는데, 출산 뒤에 45일(쌍둥이 이상 60일) 이상이 남아야 해요.</p>' },
      { q: '출산휴가 급여에 세금이 붙나요?', a: '<p>고용보험에서 받는 출산전후휴가 급여는 비과세예요. 회사가 주는 처음 60일분은 평소 월급처럼 세금과 4대보험이 붙을 수 있어요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'baby-growth-percentile', cat: 'baby', name: '아기 성장 백분위 계산기 (WHO)',
    short: '0~36개월 아기의 키·몸무게를 WHO 성장 기준으로 백분위(상위 몇 %) 계산',
    desc: '아기 키·몸무게 백분위 계산기. 성별, 개월 수, 몸무게, 키를 넣으면 WHO 아동 성장 기준(LMS 방법)으로 백분위와 같은 나이 아기 100명 중 몇 번째인지 계산합니다. 0~36개월.',
    lead: '우리 아기 키·몸무게가 <strong>같은 개월 수 아기 100명 중 몇 번째</strong>인지 WHO 기준으로 알려줘요.',
    scripts: ['data/who-growth.js'],
    inputs: [{ id: 'sex', type: 'seg', label: '성별', value: 'boys', options: [['boys', '남아'], ['girls', '여아']] },
      { id: 'm', type: 'number', label: '개월 수 (만, 0~36)', unit: '개월', value: 12, max: 36, step: 1 },
      { id: 'kg', type: 'number', label: '몸무게', unit: 'kg', value: 9.6, step: 0.01, half: true }, { id: 'cm', type: 'number', label: '키', unit: 'cm', value: 75.7, step: 0.1, half: true }],
    run: function (v, H) {
      var W = isNode ? require('../../data/who-growth.js') : root.WHO_GROWTH, m = Math.round(v.m);
      if (!H.ok(m) || m < 0 || m > 36) return null;
      function pc(key, x) { if (!H.pos(x)) return null; var t = W[key + '_' + v.sex][m], L = t[0], M = t[1], S = t[2], z = L ? (Math.pow(x / M, L) - 1) / (L * S) : Math.log(x / M) / S; return { z: z, p: H.normCdf(z) * 100, M: M }; }
      var w = pc('wfa', v.kg), h = pc('lhfa', v.cm); if (!w && !h) return null;
      function show(r) { return r ? H.round(r.p, 1) + ' 백분위' : '-'; }
      var warn = [w, h].some(function (r) { return r && (r.p < 3 || r.p > 97); });
      return {
        tone: warn ? 'bad' : 'ok', title: (v.sex === 'boys' ? '남아' : '여아') + ' ' + m + '개월',
        groups: [{ title: '몸무게 ' + (v.kg || '-') + 'kg', big: show(w), text: w ? '100명 중 작은 쪽부터 ' + Math.max(1, Math.round(w.p)) + '번째 · 중앙값 ' + w.M + 'kg' : '' }, { title: '키 ' + (v.cm || '-') + 'cm', big: show(h), text: h ? '100명 중 작은 쪽부터 ' + Math.max(1, Math.round(h.p)) + '번째 · 중앙값 ' + h.M + 'cm' : '' }],
        alerts: [warn ? ['warn', '3 백분위 미만이거나 97 백분위 초과예요. 한 번 잰 값만으로 판단하지 말고 영유아 건강검진에서 소아과 의사와 상담하세요.'] : null],
        notes: ['세계보건기구(WHO) 아동 성장 기준(2006)을 썼어요. 우리나라 소아청소년 성장도표도 0~35개월은 WHO 기준을 써요. 24개월 미만은 누워서 잰 키(신장) 기준이에요. 이른둥이는 교정 개월 수를 넣으세요.'],
        values: { wp: w ? H.round(w.p, 1) : null, hp: h ? H.round(h.p, 1) : null }
      };
    },
    tests: [{ in: { sex: 'boys', m: 12, kg: 9.6479, cm: 75.7 }, out: { wp: 50 } }, { in: { sex: 'girls', m: 24, kg: 11.5, cm: 85.7153 }, out: { hp: 50 } }],
    article: function () { return '<h2>백분위란?</h2><p>같은 나이·성별 아기 100명을 작은 순서로 세웠을 때 몇 번째인지예요. <strong>50 백분위</strong>면 딱 가운데, 90 백분위면 100명 중 큰 쪽에서 10번째예요.</p><h2>계산 방법 (WHO LMS)</h2><p class="formula">z = ((측정값 ÷ M)<sup>L</sup> − 1) ÷ (L × S)<br>백분위 = 표준정규분포에서 z의 누적확률</p><p>L·M·S는 WHO가 나이·성별마다 발표한 값이에요(M = 중앙값).</p><h2>언제 상담하나요?</h2><ul><li>3 백분위 미만 또는 97 백분위 초과</li><li>성장 곡선에서 백분위 선을 2개 이상 가로질러 갑자기 오르내릴 때</li></ul><p>한 번의 숫자보다 <strong>꾸준히 자기 곡선을 따라 자라는지</strong>가 더 중요해요.</p>'; },
    faqs: [
      { q: '백분위가 낮으면 문제인가요?', a: '<p>부모 체격을 닮아 작거나 큰 아이도 많아요. 자기 곡선을 따라 꾸준히 자라면 대부분 정상이에요.</p>' },
      { q: '영유아 건강검진은 언제 받나요?', a: '<p>생후 14일부터 71개월까지 총 8회(구강검진 별도) 국가 영유아 건강검진을 무료로 받을 수 있어요.</p>' },
      { q: '키와 몸무게 백분위가 많이 차이 나요.', a: '<p>한 번 잰 값보다 영유아 건강검진에서 여러 번 잰 값이 같은 곡선을 따라가는지가 더 중요해요. 갑자기 백분위 선을 두 칸 이상 넘나들면 소아청소년과 의사와 상담하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'first-birthday-budget', cat: 'baby', name: '돌잔치 예산 계산기',
    short: '하객 수·식대·대관·사진·답례품과 예상 축하금으로 돌잔치 총비용과 실부담 계산',
    desc: '돌잔치 비용 계산기. 하객 수와 1인 식대, 대관·패키지, 스냅사진, 의상, 돌상, 답례품 비용과 예상 축하금을 넣어 돌잔치 총비용과 실제 부담액을 계산합니다.',
    lead: '돌잔치에 <strong>총 얼마</strong>가 들고, 축하금을 빼면 <strong>실제로 얼마를 내는지</strong> 계산해요.',
    inputs: [{ id: 'guests', type: 'number', label: '하객 수 (아이 제외)', unit: '명', value: 50, half: true }, { id: 'meal', type: 'money', label: '1인 식대', value: 50000, half: true },
      { id: 'venue', type: 'money', label: '대관·패키지', value: 500000, half: true }, { id: 'photo', type: 'money', label: '사진·영상', value: 500000, half: true },
      { id: 'dress', type: 'money', label: '한복·의상 (가족)', value: 200000, half: true }, { id: 'table', type: 'money', label: '돌상·장식', value: 300000, half: true },
      { id: 'gift', type: 'money', label: '답례품 (1개)', value: 5000, half: true }, { id: 'giftN', type: 'number', label: '답례품 개수', unit: '개', value: 50, half: true },
      { id: 'hh', type: 'number', label: '축하금 줄 가구 수', unit: '가구', value: 30, half: true }, { id: 'avg', type: 'money', label: '가구당 평균 축하금', value: 100000, half: true }],
    run: function (v, H) {
      var cost = (v.guests || 0) * (v.meal || 0) + H.sum([v.venue, v.photo, v.dress, v.table]) + (v.gift || 0) * (v.giftN || 0), inc = (v.hh || 0) * (v.avg || 0), net = cost - inc;
      if (!H.ok(cost)) return null;
      return {
        tone: net <= 0 ? 'ok' : '', title: '돌잔치 총비용', big: H.won(cost),
        text: net > 0 ? '축하금을 빼면 실제 부담 <b>' + H.won(net) + '</b>' : '축하금이 비용보다 <b>' + H.won(-net) + '</b> 많아요',
        lines: [['식대 (' + (v.guests || 0) + '명)', H.won((v.guests || 0) * (v.meal || 0))], ['대관·사진·의상·돌상', H.won(H.sum([v.venue, v.photo, v.dress, v.table]))], ['답례품', H.won((v.gift || 0) * (v.giftN || 0))], ['예상 축하금', H.won(inc)]],
        notes: ['식당은 보통 최소 보증 인원이 있어요. 오지 않은 인원도 식대를 낼 수 있으니 계약서를 확인하세요.'],
        values: { cost: cost, net: net }
      };
    },
    tests: [{ in: { guests: 50, meal: 50000, venue: 500000, photo: 500000, dress: 200000, table: 300000, gift: 5000, giftN: 50, hh: 30, avg: 100000 }, out: { cost: 4250000, net: 1250000 } }],
    article: function () { return '<h2>돌잔치 비용 항목</h2><ul><li><strong>식대</strong>: 가장 큰 비용. 하객 수 × 1인 식대 (보증 인원 확인)</li><li><strong>대관·패키지</strong>: 돌잔치 전문 식당은 돌상·사회·음향을 묶은 패키지가 많아요</li><li><strong>사진·영상</strong>: 스냅, 성장 영상</li><li><strong>의상</strong>: 아이 돌복, 부모 한복·드레스 대여</li><li><strong>답례품</strong>: 하객(가구) 수만큼</li></ul><p class="formula">실제 부담 = 총비용 − 축하금</p><h2>예시</h2><p>하객 50명, 식대 5만 원이면 식대만 250만 원, 나머지 포함 총 425만 원이에요. 30가구에서 평균 10만 원을 받으면 실제 부담은 125만 원이에요.</p><h2>요즘 트렌드</h2><p>가족끼리 식사와 스튜디오 촬영만 하는 "가족 돌잔치"도 많아요. 하객이 줄면 식대·답례품이 크게 줄어요.</p>'; },
    faqs: [
      { q: '돌잔치 축하금은 보통 얼마예요?', a: '<p>관계에 따라 다르지만 지인 5만~10만 원, 가까운 가족은 금반지 등 선물로 하는 경우가 많아요.</p>' },
      { q: '보증 인원이 뭐예요?', a: '<p>식당과 계약한 최소 식사 인원이에요. 실제 하객이 적어도 보증 인원만큼 식대를 내요.</p>' },
      { q: '결혼식 축의금도 계산할 수 있나요?', a: '<p><a href="wedding-gift-amount.html">축의금 적정 금액 계산기</a>를 참고하세요.</p>' }
    ]
  }
  ];
  if (isNode) module.exports = list; else root.Engine.register(list);
})(this);
