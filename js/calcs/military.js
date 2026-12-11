/* 군대·병역 계산기 */
(function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  var BRANCH = { id: 'branch', type: 'select', label: '군 구분', value: 'army', options: [['army', '육군 (18개월)'], ['marine', '해병대 (18개월)'], ['navy', '해군 (20개월)'], ['airforce', '공군 (21개월)']] };
  var BNAME = { army: '육군', marine: '해병대', navy: '해군', airforce: '공군', social: '사회복무요원' };
  // 병 계급별 복무 개월: 이병 2, 일병 6, 상병 6, 나머지 병장 (진급 심사·누락은 반영 안 함)
  function rankAt(i) { return i < 2 ? 'pvt' : i < 8 ? 'pfc' : i < 14 ? 'cpl' : 'sgt'; }
  var RANKNAME = { pvt: '이병', pfc: '일병', cpl: '상병', sgt: '병장' };
  function payOf(H, y) { var p = H.ext.military.payByYear; return p[y] || p[Math.max.apply(null, Object.keys(p).map(Number).filter(function (k) { return k <= y; }).concat([Math.min.apply(null, Object.keys(p).map(Number))]))]; }
  function payPlan(H, start, months) {
    var tot = 0, byRank = { pvt: 0, pfc: 0, cpl: 0, sgt: 0 }, cnt = { pvt: 0, pfc: 0, cpl: 0, sgt: 0 };
    for (var i = 0; i < months; i++) { var y = H.addMonths(start, i).getUTCFullYear(), rk = rankAt(i), p = payOf(H, y)[rk]; tot += p; byRank[rk] += p; cnt[rk]++; }
    return { total: tot, byRank: byRank, cnt: cnt };
  }
  function savings(m, n, rate) { var principal = m * n, interest = Math.round(m * rate / 12 * n * (n + 1) / 2); return { principal: principal, interest: interest, match: principal }; }
  var list = [
  /* ---------------------------------------------------------------- */
  {
    slug: 'discharge-date', cat: 'military', name: '전역일 계산기',
    short: '입대일과 군별 복무기간으로 전역일, 남은 날, 복무 진행률 계산',
    desc: '군대 전역일 계산기. 입대일과 육군·해병대·해군·공군을 고르면 전역일, 지금까지 복무한 날, 남은 날, 진행률(%)과 예상 진급일을 바로 계산합니다.',
    lead: '입대일만 넣으면 <strong>전역일과 남은 날</strong>, 복무 진행률을 계산해요.',
    inputs: [{ id: 'start', type: 'date', label: '입대일', value: 'today-6m' }, BRANCH, { id: 'now', type: 'date', label: '기준일 (보통 오늘)', value: 'today' }],
    run: function (v, H) {
      var s = H.d(v.start), now = H.d(v.now) || H.today(); if (!s) return null;
      var m = H.ext.military.serviceMonths[v.branch], end = H.periodEnd(s, m), total = H.days(s, end) + 1;
      var done = H.clamp(H.days(s, now), 0, total), left = Math.max(0, H.days(now, end)), first = H.d(s.getUTCFullYear() + '-' + (s.getUTCMonth() + 1) + '-1');
      var promo = [['일병', 2], ['상병', 8], ['병장', 14]].map(function (p) { var d = H.addMonths(first, p[1]); return [p[0] + ' 진급 (예상)', H.kdate(d)]; });
      return {
        tone: 'ok', title: BNAME[v.branch] + ' ' + m + '개월 · 전역일', big: H.kdate(end) + ' (' + H.wd(end) + ')',
        text: left > 0 ? '전역까지 <b>' + H.comma(left) + '일</b> 남았어요 · 진행률 <b>' + H.pct(done / total) + '</b>' : '<b>전역했어요!</b> 수고하셨습니다.',
        html: '<div class="bar" style="background:#e5e7eb;border-radius:8px;height:12px;margin:10px 0;overflow:hidden"><div style="height:100%;width:' + Math.round(done / total * 100) + '%;background:#2563eb"></div></div>',
        lines: [['총 복무일', H.comma(total) + '일'], ['복무한 날', H.comma(done) + '일'], ['남은 날', H.comma(left) + '일']].concat(promo),
        notes: ['진급일은 이병 2개월·일병 6개월·상병 6개월 기준 예상일이에요. 2025년부터 진급 심사로 늦어질 수 있어요. 전역일은 복무기간 단축·연장(영창 대체 징계, 병가 초과 등)이 있으면 달라져요.'],
        values: { end: H.iso(end), total: total, done: done, left: left }
      };
    },
    tests: [{ in: { start: '2025-01-06', branch: 'army', now: '2026-01-06' }, out: { end: '2026-07-05', total: 546, done: 365, left: 180 } },
      { in: { start: '2025-03-10', branch: 'airforce', now: '2025-03-10' }, out: { end: '2026-12-09' } }],
    article: function () { return '<h2>군별 복무기간</h2><div class="table-scroll"><table><thead><tr><th>구분</th><th class="num">복무기간</th></tr></thead><tbody><tr><td>육군·해병대</td><td class="num">18개월</td></tr><tr><td>해군</td><td class="num">20개월</td></tr><tr><td>공군</td><td class="num">21개월</td></tr><tr><td>사회복무요원</td><td class="num">21개월</td></tr></tbody></table></div><h2>전역일 계산법</h2><p>전역일은 입대일로부터 복무기간(개월)이 지난 날의 <strong>전날</strong>이에요. 예를 들어 2025년 1월 6일에 육군으로 입대하면 18개월 뒤인 2026년 7월 6일의 전날, <strong>2026년 7월 5일</strong>이 전역일이에요. 해당 날짜가 없는 달(예: 31일)은 그 달 말일이 기준이에요.</p><h2>진급 기준</h2><p>병 계급은 보통 이병 2개월 → 일병 6개월 → 상병 6개월 → 병장으로 진급해요. 진급은 입대한 달을 기준으로 매월 1일에 이루어지고, 진급 심사에서 떨어지면 늦어질 수 있어요.</p><h2>말년휴가와 전역</h2><p>남은 휴가를 전역 직전에 몰아서 쓰면 실제 부대를 떠나는 날은 더 빨라지지만, 서류상 전역일은 바뀌지 않아요.</p>'; },
    faqs: [
      { q: '전역일이 주말이면 앞당겨지나요?', a: '<p>전역일은 주말·공휴일과 관계없이 정해진 날짜예요. 다만 부대 사정으로 전역 행사를 전 평일에 하기도 해요.</p>' },
      { q: '복무기간이 더 줄어들 예정인가요?', a: '<p>현재(2026년) 기준 육군 18개월이에요. 단축 여부는 병역법 개정이 있어야 해서 공식 발표를 확인하세요.</p>' },
      { q: '남은 휴가 계산도 할 수 있나요?', a: '<p><a href="military-leave-left.html">군 휴가 남은 일수 계산기</a>에서 연가·포상·위로휴가를 넣어 계산해 보세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'social-service-date', cat: 'military', name: '사회복무요원 소집해제일 계산기',
    short: '복무 시작일로 사회복무요원 소집해제일과 남은 근무일 계산',
    desc: '사회복무요원(공익) 소집해제일 계산기. 복무 시작일과 연장 일수를 넣으면 21개월 복무 후 소집해제일, 남은 날, 진행률을 계산합니다.',
    lead: '공익 복무 시작일을 넣으면 <strong>소집해제일</strong>을 계산해요.',
    inputs: [{ id: 'start', type: 'date', label: '복무 시작일 (소집일)', value: 'today-6m' },
      { id: 'extra', type: 'number', label: '복무 연장 일수 (병가 초과·경고 등)', unit: '일', value: 0 },
      { id: 'now', type: 'date', label: '기준일 (보통 오늘)', value: 'today' }],
    run: function (v, H) {
      var s = H.d(v.start), now = H.d(v.now) || H.today(); if (!s) return null;
      var ext = H.clamp(Math.round(v.extra || 0), 0, 3650), end = H.addDays(H.periodEnd(s, 21), ext), total = H.days(s, end) + 1, done = H.clamp(H.days(s, now), 0, total), left = Math.max(0, H.days(now, end));
      return {
        tone: 'ok', title: '소집해제일', big: H.kdate(end) + ' (' + H.wd(end) + ')',
        text: left > 0 ? '소집해제까지 <b>' + H.comma(left) + '일</b> · 진행률 <b>' + H.pct(done / total) + '</b>' : '<b>소집해제!</b> 수고하셨습니다.',
        lines: [['총 복무일', H.comma(total) + '일'], ['지난 날', H.comma(done) + '일'], ['남은 날', H.comma(left) + '일'], ext ? ['연장된 날', H.comma(ext) + '일'] : null],
        values: { end: H.iso(end), left: left }
      };
    },
    tests: [{ in: { start: '2025-03-04', extra: 0, now: '2026-03-04' }, out: { end: '2026-12-03', left: 274 } }, { in: { start: '2025-03-04', extra: 5, now: '2026-03-04' }, out: { end: '2026-12-08' } }],
    article: function () { return '<h2>사회복무요원 복무기간</h2><p>사회복무요원은 <strong>21개월</strong> 복무해요. 소집해제일은 소집일로부터 21개월이 지난 날의 전날이에요. 예: 2025년 3월 4일 소집 → 2026년 12월 3일 소집해제.</p><h2>복무기간이 늘어나는 경우</h2><ul><li>정해진 병가 일수를 넘겨 쉰 경우 초과 일수만큼 연장</li><li>무단결근·지각 등으로 경고 처분을 받으면 1회마다 복무기간 연장</li><li>복무를 중단했다가 재복무하는 경우</li></ul><h2>연가와 병가</h2><p>사회복무요원은 복무기간 중 연가 28일(21개월 기준)과 병가 30일을 쓸 수 있어요. 연가는 남겨도 소집해제가 앞당겨지지 않으니 계획적으로 쓰세요.</p>'; },
    faqs: [
      { q: '연가를 다 안 쓰면 일찍 끝나나요?', a: '<p>아니요. 소집해제일은 고정이고, 남은 연가는 소집해제 직전에 몰아 쓰는 방식으로 활용해요.</p>' },
      { q: '병가는 며칠까지 쓸 수 있나요?', a: '<p>복무기간 중 30일 이내가 기본이에요. 넘기면 초과 일수만큼 복무가 연장될 수 있어요.</p>' },
      { q: '사회복무요원 월급은 얼마예요?', a: '<p>사회복무요원 보수는 같은 복무기간 현역병 봉급 기준으로 지급돼요. <a href="soldier-pay-total.html">군인 월급 총액 계산기</a>를 참고하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'soldier-savings', cat: 'military', name: '장병내일준비적금 만기금액 계산기',
    short: '월 납입액·복무 개월·금리로 장병적금 원금·이자·정부 매칭지원금 합계 계산',
    desc: '장병내일준비적금 만기금액 계산기. 월 최대 55만원 납입, 정부 매칭지원금 100%, 은행 금리(비과세)를 반영해 전역할 때 받는 금액을 계산합니다.',
    lead: '장병내일준비적금에 매달 얼마씩 넣으면 <strong>전역할 때 얼마</strong>를 받는지 계산해요.',
    inputs: [{ id: 'm', type: 'money', label: '월 납입액 (최대 55만 원)', value: 550000 },
      { id: 'n', type: 'number', label: '납입 개월 수', unit: '개월', value: 18, half: true, max: 24 },
      { id: 'rate', type: 'number', label: '은행 금리 (연)', unit: '%', value: 5, step: 0.1, half: true }],
    run: function (v, H) {
      if (!H.pos(v.m, v.n)) return null;
      var M = H.ext.military, m = Math.min(v.m, M.savingsMonthlyMax), n = Math.round(v.n), s = savings(m, n, (v.rate || 0) / 100), match = Math.round(s.principal * M.savingsMatchRate);
      var total = s.principal + s.interest + match;
      return {
        tone: 'ok', title: '전역할 때 받는 돈', big: H.won(total), text: '<b>' + H.man(total) + '</b>',
        lines: [['내가 넣은 원금', H.won(s.principal)], ['은행 이자 (비과세)', H.won(s.interest)], ['정부 매칭지원금 (' + H.pct(M.savingsMatchRate, 0) + ')', H.won(match)], ['합계', H.won(total), 'total']],
        alerts: [v.m > M.savingsMonthlyMax ? ['warn', '월 납입 한도는 ' + H.won(M.savingsMonthlyMax) + '이에요. 한도까지만 계산했어요.'] : null],
        notes: ['은행별 한도(보통 1곳 최대 30만 원, 2곳 합산 55만 원)와 금리, 우대금리 조건이 달라요. 매칭지원금은 만기까지 유지해야 받을 수 있어요.'],
        values: { total: total, interest: s.interest }
      };
    },
    tests: [{ in: { m: 550000, n: 18, rate: 5 }, out: { total: 20191875, interest: 391875 } }, { in: { m: 700000, n: 18, rate: 5 }, out: { total: 20191875 } }],
    article: function (H) { return '<h2>장병내일준비적금이란?</h2><p>현역병·사회복무요원 등이 복무 중 가입할 수 있는 적금이에요. 은행 이자에 <strong>비과세</strong> 혜택이 있고, 만기가 되면 정부가 내가 넣은 원금만큼 <strong>매칭지원금(100%)</strong>을 더 줘요. 월 납입 한도는 ' + H.won(H.ext.military.savingsMonthlyMax) + '(은행 2곳 합산)이에요.</p><h2>계산 방법</h2><p class="formula">원금 = 월 납입액 × 개월 수<br>이자(단리) = 월 납입액 × 연이율 ÷ 12 × n(n+1)/2<br>받는 돈 = 원금 + 이자 + 매칭지원금(원금 × 100%)</p><h2>예시</h2><p>월 55만 원씩 18개월이면 원금 990만 원, 이자(5%) 약 39만 원, 매칭지원금 990만 원으로 <strong>약 2,019만 원</strong>을 받아요.</p><h2>팁</h2><ul><li>입대 직후 바로 가입해야 납입 개월 수가 길어져요.</li><li>중도 해지하면 매칭지원금을 받지 못할 수 있어요.</li></ul>'; },
    faqs: [
      { q: '매칭지원금은 언제 들어오나요?', a: '<p>적금 만기(전역 시점) 후 원금·이자와 함께 지급돼요. 지급 시기는 은행·병무청 절차에 따라 조금 늦어질 수 있어요.</p>' },
      { q: '이자에 세금이 붙나요?', a: '<p>장병내일준비적금 이자는 비과세라 세금 없이 그대로 받아요.</p>' },
      { q: '중간에 납입액을 바꿀 수 있나요?', a: '<p>자유적립식이라 한도 안에서 금액을 바꿀 수 있지만, 늦게 넣은 돈은 이자가 적게 붙어요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'soldier-pay-total', cat: 'military', name: '군인 월급 복무기간 총액 계산기',
    short: '입대월과 군 구분으로 이병~병장 월급을 더해 복무기간 동안 받는 총 봉급 계산',
    desc: '병사 월급 총액 계산기. 2026년 이병 75만·일병 90만·상병 120만·병장 150만원 봉급을 입대 시점과 복무기간에 맞춰 더해 전역까지 받는 총액을 계산합니다.',
    lead: '입대일을 넣으면 이병부터 병장까지 <strong>전역할 때까지 받는 월급 합계</strong>를 계산해요.',
    inputs: [{ id: 'start', type: 'date', label: '입대일', value: 'today' }, BRANCH],
    run: function (v, H) {
      var s = H.d(v.start); if (!s) return null;
      var n = H.ext.military.serviceMonths[v.branch], p = payPlan(H, s, n), y0 = payOf(H, s.getUTCFullYear());
      return {
        tone: 'ok', title: BNAME[v.branch] + ' ' + n + '개월 동안 받는 봉급', big: H.won(p.total), text: '<b>' + H.man(p.total) + '</b> · 한 달 평균 ' + H.won(p.total / n),
        lines: ['pvt', 'pfc', 'cpl', 'sgt'].map(function (k) { return [RANKNAME[k] + ' ' + p.cnt[k] + '개월 (월 ' + H.won(y0[k]) + ')', H.won(p.byRank[k])]; }),
        notes: ['계급별 기간은 이병 2·일병 6·상병 6개월, 나머지 병장 기준이에요. 입대한 달·전역한 달은 일할 계산돼서 실제와 조금 달라요. 2027년 이후 봉급은 확정 전이라 2026년 금액으로 계산했어요.', '장병내일준비적금 매칭지원금까지 더하면 → <a href="discharge-money.html">전역할 때 모이는 돈 계산기</a>'],
        values: { total: p.total }
      };
    },
    tests: [{ in: { start: '2026-01-01', branch: 'army' }, out: { total: 20100000 } }, { in: { start: '2026-01-01', branch: 'airforce' }, out: { total: 24600000 } }],
    article: function (H) { var p = H.ext.military.payByYear[H.Y1]; return '<h2>' + H.Y1 + '년 병사 봉급</h2><div class="table-scroll"><table><thead><tr><th>계급</th><th class="num">월 봉급</th></tr></thead><tbody><tr><td>이병</td><td class="num">' + H.won(p.pvt) + '</td></tr><tr><td>일병</td><td class="num">' + H.won(p.pfc) + '</td></tr><tr><td>상병</td><td class="num">' + H.won(p.cpl) + '</td></tr><tr><td>병장</td><td class="num">' + H.won(p.sgt) + '</td></tr></tbody></table></div><p>여기에 장병내일준비적금 정부 매칭지원금(월 최대 55만 원 납입분의 100%)이 따로 있어 병장 기준 실질 월 소득은 200만 원이 넘어요.</p><h2>계산 방법</h2><p class="formula">총 봉급 = 이병 월급 × 2 + 일병 월급 × 6 + 상병 월급 × 6 + 병장 월급 × (남은 개월)</p><h2>예시</h2><p>육군 18개월이면 75만×2 + 90만×6 + 120만×6 + 150만×4 = <strong>2,010만 원</strong>이에요. 공군 21개월이면 병장 기간이 7개월로 늘어 2,460만 원이에요.</p>'; },
    faqs: [
      { q: '월급날은 언제예요?', a: '<p>병사 봉급은 보통 매월 10일에 나라사랑카드(급여 계좌)로 들어와요.</p>' },
      { q: '월급에서 세금을 떼나요?', a: '<p>병사 봉급은 비과세라 떼는 세금이 없어요.</p>' },
      { q: '진급이 누락되면요?', a: '<p>진급 심사에 떨어지면 그 기간 동안 낮은 계급 봉급을 받아서 총액이 줄어요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'military-leave-left', cat: 'military', name: '군 휴가 남은 일수 계산기',
    short: '연가·포상·위로휴가에서 쓴 날을 빼고 남은 휴가와 말년휴가 출발일 계산',
    desc: '군대 휴가 남은 일수 계산기. 군별 연가 일수에 포상휴가·위로휴가를 더하고 사용한 휴가를 빼서 남은 휴가와 말년휴가 출발 예정일을 계산합니다.',
    lead: '받은 휴가와 쓴 휴가를 넣으면 <strong>남은 휴가</strong>와 <strong>말년휴가 출발일</strong>을 계산해요.',
    inputs: [BRANCH,
      { id: 'reward', type: 'number', label: '포상휴가 받은 일수', unit: '일', value: 0, half: true },
      { id: 'comfort', type: 'number', label: '위로·보상휴가 일수', unit: '일', value: 0, half: true },
      { id: 'used', type: 'number', label: '이미 쓴 휴가', unit: '일', value: 0, half: true },
      { id: 'plan', type: 'number', label: '앞으로 쓸 예정 (정기 등)', unit: '일', value: 0, half: true },
      { id: 'end', type: 'date', label: '전역일 (말년휴가 계산용, 선택)', value: '' }],
    run: function (v, H) {
      var base = H.ext.military.leaveDays[v.branch], total = base + (v.reward || 0) + (v.comfort || 0), left = total - (v.used || 0) - (v.plan || 0);
      var end = H.d(v.end), out = end && left > 0 ? H.addDays(end, -left + 1) : null;
      return {
        tone: left >= 0 ? 'ok' : 'bad', title: '남은 휴가', big: H.comma(left) + '일',
        text: out ? '남은 휴가를 말년휴가로 몰아 쓰면 <b>' + H.kdate(out) + ' (' + H.wd(out) + ')</b>에 출발해서 그대로 전역해요.' : '',
        lines: [['기본 연가 (' + BNAME[v.branch] + ')', base + '일'], ['포상휴가', (v.reward || 0) + '일'], ['위로·보상휴가', (v.comfort || 0) + '일'], ['받은 휴가 합계', total + '일', 'total'], ['쓴 휴가 + 예정', ((v.used || 0) + (v.plan || 0)) + '일']],
        notes: ['연가 일수는 군별 기본값이에요. 휴가 출발일·복귀일 계산(이동일 포함 여부)과 주말 포함 규정은 부대 지침에 따라 달라요.'],
        values: { left: left }
      };
    },
    tests: [{ in: { branch: 'army', reward: 5, comfort: 4, used: 10, plan: 0 }, out: { left: 23 } }, { in: { branch: 'airforce', reward: 0, comfort: 0, used: 0, plan: 0, end: '2026-07-05' }, out: { left: 28 } }],
    article: function (H) { var L = H.ext.military.leaveDays; return '<h2>병사 휴가 종류</h2><ul><li><strong>연가</strong>: 복무기간에 따라 정해진 기본 휴가 (육군·해병대 ' + L.army + '일, 해군 ' + L.navy + '일, 공군 ' + L.airforce + '일)</li><li><strong>포상휴가</strong>: 훈련·대회 성적, 모범 장병 등으로 받는 휴가</li><li><strong>위로휴가</strong>: 입대 후 첫 휴가, 가족 경조사, 재해 등 사유로 받는 휴가</li><li><strong>보상휴가</strong>: 주말·휴일 근무 등에 대한 대체 휴가</li></ul><h2>계산 방법</h2><p class="formula">남은 휴가 = 연가 + 포상휴가 + 위로·보상휴가 − 쓴 휴가</p><h2>말년휴가</h2><p>남은 휴가를 전역 직전에 몰아서 쓰는 것을 말년휴가라고 해요. 휴가 중 전역일이 되면 부대로 돌아가지 않고 전역 처리되는 경우가 많아요. 예: 전역일 7월 5일, 남은 휴가 10일 → 6월 26일 출발.</p>'; },
    faqs: [
      { q: '휴가에 주말도 포함되나요?', a: '<p>병사 휴가는 보통 출발일부터 복귀일까지 달력 날짜로 세서 주말·공휴일도 휴가 일수에 포함돼요.</p>' },
      { q: '포상휴가는 유효기간이 있나요?', a: '<p>대부분 전역 전까지 쓰면 되지만, 부대별로 사용 기한을 두기도 해요. 행정반에 확인하세요.</p>' },
      { q: '전역일 계산도 같이 하고 싶어요', a: '<p><a href="discharge-date.html">전역일 계산기</a>에서 입대일로 전역일을 먼저 확인하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'discharge-money', cat: 'military', name: '전역할 때 모이는 돈 계산기',
    short: '봉급·장병적금·매칭지원금·생활비를 합쳐 전역할 때 모을 수 있는 목돈 계산',
    desc: '전역 목돈 계산기. 복무기간 봉급 총액에서 생활비를 빼고 장병내일준비적금 원금·이자·정부 매칭지원금을 더해 전역 시 모이는 돈을 계산합니다.',
    lead: '복무 중 월급을 아껴 쓰면 <strong>전역할 때 얼마를 모을 수 있는지</strong> 계산해요.',
    inputs: [{ id: 'start', type: 'date', label: '입대일', value: 'today' }, BRANCH,
      { id: 'dep', type: 'money', label: '장병적금 월 납입액', value: 550000, half: true },
      { id: 'spend', type: 'money', label: '한 달 생활비 (PX·휴가비 등)', value: 300000, half: true },
      { id: 'rate', type: 'number', label: '적금 금리 (연)', unit: '%', value: 5, step: 0.1 }],
    run: function (v, H) {
      var s = H.d(v.start); if (!s) return null;
      var M = H.ext.military, n = M.serviceMonths[v.branch], pay = payPlan(H, s, n).total, dep = Math.min(v.dep || 0, M.savingsMonthlyMax);
      var sv = savings(dep, n, (v.rate || 0) / 100), cash = pay - sv.principal - (v.spend || 0) * n, total = cash + sv.principal + sv.interest + sv.match;
      return {
        tone: total > 0 ? 'ok' : 'bad', title: '전역할 때 모이는 돈', big: H.won(total), text: '<b>' + H.man(total) + '</b>',
        lines: [['복무기간 봉급 합계', H.won(pay)], ['생활비 (' + n + '개월)', '−' + H.won((v.spend || 0) * n)], ['통장에 남는 돈', H.won(cash)], ['장병적금 원금 + 이자', H.won(sv.principal + sv.interest)], ['정부 매칭지원금', H.won(sv.match)]],
        alerts: [cash < 0 ? ['warn', '월급보다 적금+생활비가 많아요. 납입액이나 생활비를 줄여 보세요.'] : null],
        values: { total: total }
      };
    },
    tests: [{ in: { start: '2026-01-01', branch: 'army', dep: 550000, spend: 300000, rate: 5 }, out: { total: 24991875 } }],
    article: function () { return '<h2>전역 목돈의 3가지 재료</h2><ol><li><strong>봉급</strong>: 이병~병장까지 받는 월급 (2026년 병장 150만 원)</li><li><strong>장병내일준비적금</strong>: 월 최대 55만 원, 비과세 이자</li><li><strong>정부 매칭지원금</strong>: 적금 원금의 100%를 만기 때 추가 지급</li></ol><p class="formula">모이는 돈 = 봉급 합계 − 생활비 + 적금 이자 + 매칭지원금</p><h2>예시</h2><p>2026년 1월 육군 입대, 적금 월 55만 원, 생활비 월 30만 원이면 봉급 2,010만 원 − 생활비 540만 원 + 이자 39만 원 + 매칭 990만 원 = <strong>약 2,500만 원</strong>을 모을 수 있어요.</p><h2>더 모으는 팁</h2><ul><li>입대하자마자 적금을 한도까지 가입하세요. 매칭지원금이 가장 큰 혜택이에요.</li><li>이병 때는 월급(75만 원)이 적어 55만 원 납입 후 생활비가 빠듯할 수 있어요.</li></ul>'; },
    faqs: [
      { q: '이병 월급으로 55만 원 적금이 가능해요?', a: '<p>이병 월급 75만 원에서 55만 원을 넣으면 20만 원으로 생활해야 해요. 처음엔 적게 넣고 진급 후 늘리는 방법도 있어요.</p>' },
      { q: '매칭지원금도 세금이 없나요?', a: '<p>매칭지원금은 정부 지원금으로 세금을 떼지 않아요.</p>' },
      { q: '사회복무요원도 받을 수 있나요?', a: '<p>사회복무요원도 장병내일준비적금과 매칭지원금 대상이에요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'reserve-training', cat: 'military', name: '예비군 연차·훈련 종류 계산기',
    short: '전역 연도로 올해 예비군 몇 년차인지, 어떤 훈련을 받는지 확인',
    desc: '예비군 연차 계산기. 전역일을 넣으면 올해 예비군 몇 년차인지, 동원훈련·기본훈련·작계훈련 등 어떤 훈련 대상인지, 예비군이 끝나는 해를 알려줍니다.',
    lead: '전역일만 넣으면 <strong>올해 예비군 몇 년차</strong>이고 어떤 훈련 대상인지 알려줘요.',
    inputs: [{ id: 'end', type: 'date', label: '전역일', value: 'today-1y' }, { id: 'year', type: 'number', label: '확인할 연도', unit: '년', value: 2026, min: 2000, max: 2100 }],
    run: function (v, H) {
      var e = H.d(v.end); if (!e || !H.ok(v.year)) return null;
      var n = v.year - e.getUTCFullYear(), last = e.getUTCFullYear() + 8;
      var kind = n < 1 ? '아직 예비군 전이에요 (전역한 해는 훈련 대상이 아니에요)' : n <= 4 ? '동원훈련 대상 (동원지정자: 2박3일 입영 / 미지정자: 동원미참훈련 + 작계훈련)' : n <= 6 ? '기본훈련 + 작계훈련 대상' : n <= 8 ? '소집점검(비상소집) 대상 — 훈련은 거의 없어요' : '예비군이 끝났어요 (이후 만 40세까지 민방위)';
      return {
        tone: n >= 1 && n <= 8 ? 'ok' : '', title: v.year + '년 예비군 연차', big: n >= 1 && n <= 8 ? n + '년차' : (n < 1 ? '해당 없음' : '종료'),
        text: kind,
        lines: [['예비군 1년차', (e.getUTCFullYear() + 1) + '년'], ['동원훈련 기간 (1~4년차)', (e.getUTCFullYear() + 1) + '~' + (e.getUTCFullYear() + 4) + '년'], ['예비군 마지막 해 (8년차)', last + '년']],
        notes: ['훈련 종류·시간은 국방부가 해마다 정하는 예비군 훈련 계획에 따라 바뀌고, 직장·학생 예비군 등 편성에 따라 달라요. 정확한 일정은 예비군 홈페이지·통지서를 확인하세요.'],
        values: { n: n }
      };
    },
    tests: [{ in: { end: '2024-07-05', year: 2026 }, out: { n: 2 } }, { in: { end: '2018-07-05', year: 2026 }, out: { n: 8 } }],
    article: function () { return '<h2>예비군 연차 세는 법</h2><p>예비군은 <strong>전역한 다음 해 1월 1일부터 1년차</strong>로 세고, 8년차까지 예비군으로 편성돼요. 예를 들어 2024년에 전역했다면 2025년이 1년차, 2032년이 8년차예요. 그 뒤에는 만 40세까지 민방위 대원이 돼요.</p><h2>연차별 훈련 (일반적인 기준)</h2><div class="table-scroll"><table><thead><tr><th>연차</th><th>주요 훈련</th></tr></thead><tbody><tr><td>1~4년차</td><td>동원지정자: 동원훈련(2박3일 입영)<br>미지정자: 동원미참훈련, 작계훈련</td></tr><tr><td>5~6년차</td><td>기본훈련, 작계훈련</td></tr><tr><td>7~8년차</td><td>비상소집(소집점검) 위주</td></tr></tbody></table></div><h2>보상비</h2><p>동원훈련에는 훈련 보상비와 교통비·식비가 지급돼요. 금액은 해마다 국방 예산에 따라 올라가니 통지서를 확인하세요.</p>'; },
    faqs: [
      { q: '학생 예비군은 달라요?', a: '<p>대학(원)생 예비군은 학생 예비군으로 편성돼 기본훈련(보통 하루 8시간)만 받는 경우가 많아요.</p>' },
      { q: '훈련을 미루거나 빠질 수 있나요?', a: '<p>시험·출장·질병 등 사유가 있으면 증빙을 내고 연기할 수 있어요. 무단 불참하면 고발될 수 있어요.</p>' },
      { q: '예비군 끝나면 바로 민방위인가요?', a: '<p>네, 예비군 8년차가 끝나면 민방위 대원으로 편성돼 만 40세가 되는 해 12월 31일까지 이어져요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'return-to-school', cat: 'military', name: '전역 후 복학 시기 계산기',
    short: '전역일과 학교 복학 기준으로 가장 빨리 복학할 수 있는 학기 계산',
    desc: '전역 후 복학 시기 계산기. 전역일, 말년휴가 일수, 학교의 전역예정자 복학 허용 기준(개강 후 몇 주 이내)을 넣어 가장 빠른 복학 학기와 쉬는 기간을 계산합니다.',
    lead: '전역일을 넣으면 <strong>가장 빨리 복학할 수 있는 학기</strong>를 알려줘요.',
    inputs: [{ id: 'end', type: 'date', label: '전역일', value: 'today+6m' },
      { id: 'weeks', type: 'number', label: '학교 기준: 개강 후 몇 주 안에 전역하면 복학 허용?', unit: '주', value: 4, hint: '학교 학칙마다 달라요 (예: 학기 1/4선 = 약 4주)' },
      { id: 'leave', type: 'number', label: '말년휴가로 먼저 나올 수 있는 일수', unit: '일', value: 0, hint: '휴가 중 복학을 허용하는 학교만 해당' },
      { id: 's1', type: 'text', label: '1학기 개강일 (월-일)', value: '03-02', half: true },
      { id: 's2', type: 'text', label: '2학기 개강일 (월-일)', value: '09-01', half: true }],
    run: function (v, H) {
      var e = H.d(v.end); if (!e) return null;
      var eff = H.addDays(e, -Math.max(0, v.leave || 0)), w = Math.max(0, v.weeks || 0), y = eff.getUTCFullYear(), pick = null;
      for (var yy = y - 1; yy <= y + 1 && !pick; yy++) {
        [[1, v.s1], [2, v.s2]].forEach(function (t) {
          if (pick) return; var S = H.d(yy + '-' + t[1]); if (!S) return;
          if (H.days(S, eff) <= w * 7 && H.days(eff, H.addDays(S, w * 7)) >= 0 && H.days(S, eff) > -200) pick = { year: yy, sem: t[0], start: S };
        });
      }
      if (!pick) return { error: '개강일을 03-02 같은 형식으로 넣어 주세요.' };
      var gap = H.days(e, pick.start);
      return {
        tone: 'ok', title: '가장 빠른 복학', big: pick.year + '년 ' + pick.sem + '학기',
        text: '개강일 ' + H.kdate(pick.start) + ' · ' + (gap > 0 ? '전역 후 <b>' + gap + '일</b> 쉬고 복학' : '개강 후 <b>' + (-gap) + '일</b> 지나 합류 (학교 승인 필요)'),
        lines: [['전역일', H.kdate(e)], v.leave ? ['말년휴가 출발 기준일', H.kdate(eff)] : null, ['복학 신청 기간 (보통)', '개강 1~2개월 전']],
        notes: ['개강 후 전역하는 경우 출석 인정·수강신청 방법은 학교마다 달라요. 학사 공지의 "전역예정자 복학" 안내를 꼭 확인하세요.'],
        values: { pick: pick.year + '-' + pick.sem }
      };
    },
    tests: [{ in: { end: '2026-07-05', weeks: 4, leave: 0, s1: '03-02', s2: '09-01' }, out: { pick: '2026-2' } },
      { in: { end: '2026-10-10', weeks: 4, leave: 0, s1: '03-02', s2: '09-01' }, out: { pick: '2027-1' } },
      { in: { end: '2026-10-10', weeks: 4, leave: 20, s1: '03-02', s2: '09-01' }, out: { pick: '2026-2' } }],
    article: function () { return '<h2>전역예정자 복학 제도</h2><p>많은 대학이 <strong>개강 후 일정 기간(예: 학기 1/4선, 약 4주) 안에 전역하는 학생</strong>의 복학을 허용해요. 남은 휴가를 써서 전역 전에 미리 나와 수업을 듣게 해 주는 학교도 있어요. 이 기준을 잘 이용하면 반년을 아낄 수 있어요.</p><h2>계산 방법</h2><ol><li>전역일(또는 말년휴가 출발일)을 기준일로 잡아요.</li><li>그 기준일이 "개강일 + 허용 주수" 안에 들어가는 가장 빠른 학기를 찾아요.</li></ol><h2>예시</h2><ul><li>7월 5일 전역 → 그해 2학기(9월) 복학, 약 2달 쉼</li><li>10월 10일 전역, 허용 4주 → 2학기는 지나 다음 해 1학기</li><li>10월 10일 전역이지만 말년휴가 20일 → 9월 20일 기준으로 2학기 복학 가능(학교 허용 시)</li></ul>'; },
    faqs: [
      { q: '복학 신청은 언제 하나요?', a: '<p>보통 학기 시작 1~2개월 전에 복학 신청 기간이 있어요. 전역예정자는 전역예정증명서를 제출해요.</p>' },
      { q: '수강신청도 미리 할 수 있나요?', a: '<p>복학 신청을 마치면 재학생과 같은 기간에 수강신청을 할 수 있는 학교가 많아요.</p>' },
      { q: '학자금 대출은 언제 신청해요?', a: '<p>복학 학기 기준으로 한국장학재단에서 신청해요. <a href="student-loan-repay.html">학자금 대출 상환 계산기</a>도 참고하세요.</p>' }
    ]
  }
  ];
  if (isNode) module.exports = list; else root.Engine.register(list);
})(this);
