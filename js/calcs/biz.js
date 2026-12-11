/* 자영업·창업 계산기 */
(function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  function tbl(head, rows) { return '<div class="table-scroll"><table><thead><tr>' + head.map(function (h, i) { return '<th' + (i ? ' class="num"' : '') + '>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td' + (i ? ' class="num"' : '') + '>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; }
  var VAT_RATES = [[15, '15% 소매업·음식점업·재생용 재료수집'], [20, '20% 제조업·농림어업·소화물 전문 운송'], [25, '25% 숙박업'], [30, '30% 건설·운수·정보통신·그 밖 서비스업'], [40, '40% 금융보험 관련·전문 과학기술·사업시설관리·부동산임대']];
  function cardCredit(H, year) { var c = H.ext.cardSalesCredit; return c.byYear[year] || c.after; }
  function simpleVat(H, sales, rate, buy, card, year) {
    if (sales < 48000000) return { tax: 0, exempt: true, base: 0, buyCr: 0, cardCr: 0 };
    var cc = cardCredit(H, year || H.Y1);
    var base = Math.round(sales * rate / 100 * 0.1), buyCr = Math.round(buy * 0.005), cardCr = Math.min(cc.limit, Math.round(card * cc.rate));
    return { tax: Math.max(0, base - buyCr - cardCr), base: base, buyCr: buyCr, cardCr: cardCr, exempt: false };
  }
  var list = [
  /* ---------------------------------------------------------------- */
  {
    slug: 'cafe-cost-ratio', cat: 'biz', name: '카페 메뉴 원가율 계산기',
    short: '원두·우유·컵·시럽 비용으로 커피 한 잔 원가율과 목표 원가율 판매가 계산',
    desc: '카페 원가율 계산기. 원두 사용량과 kg당 가격, 우유·컵·시럽 등 재료비를 넣으면 음료 한 잔 원가, 원가율(부가세 제외 기준), 목표 원가율에 맞는 판매가를 계산합니다.',
    lead: '커피 한 잔에 <strong>재료비가 얼마</strong> 들고, 판매가 대비 <strong>원가율</strong>이 몇 %인지 계산해요.',
    inputs: [{ id: 'price', type: 'money', label: '판매가', value: 4500 },
      { id: 'g', type: 'number', label: '원두 사용량 (1잔)', unit: 'g', value: 18, half: true }, { id: 'kg', type: 'money', label: '원두 가격 (1kg)', value: 25000, half: true },
      { id: 'milk', type: 'money', label: '우유·크림 (1잔)', value: 0, half: true }, { id: 'cup', type: 'money', label: '컵·뚜껑·홀더·빨대', value: 150, half: true },
      { id: 'etc', type: 'money', label: '시럽·얼음·물 등', value: 50, half: true }, { id: 'goal', type: 'number', label: '목표 원가율', unit: '%', value: 25, half: true },
      { id: 'vat', type: 'check', label: '판매가에서 부가세(10%)를 빼고 계산 (일반과세자)', value: true }],
    run: function (v, H) {
      if (!H.pos(v.price)) return null;
      var bean = Math.round((v.g || 0) * (v.kg || 0) / 1000), cost = bean + H.sum([v.milk, v.cup, v.etc]), net = v.vat ? v.price / 1.1 : v.price, ratio = cost / net;
      var target = H.pos(v.goal) ? Math.ceil(cost / (v.goal / 100) * (v.vat ? 1.1 : 1) / 100) * 100 : 0;
      return {
        tone: ratio <= 0.35 ? 'ok' : 'bad', title: '1잔 원가율', big: H.pct(ratio), text: '재료비 <b>' + H.won(cost) + '</b> · 1잔 팔면 재료비 빼고 <b>' + H.won(net - cost) + '</b>',
        lines: [['원두 (' + (v.g || 0) + 'g)', H.won(bean)], ['우유·컵·기타', H.won(H.sum([v.milk, v.cup, v.etc]))], v.vat ? ['부가세 뺀 판매가', H.won(net)] : null, target ? ['원가율 ' + v.goal + '% 맞추려면 판매가', H.won(target), 'total'] : null],
        notes: ['원가율에는 재료비만 들어가요. 임대료·인건비·카드수수료·배달수수료는 따로예요 → <a href="restaurant-bep.html">손익분기점 계산기</a>'],
        values: { cost: cost, ratio: H.round(ratio * 100, 1) }
      };
    },
    tests: [{ in: { price: 4500, g: 18, kg: 25000, milk: 0, cup: 150, etc: 50, goal: 25, vat: true }, out: { cost: 650, ratio: 15.9 } }, { in: { price: 4500, g: 18, kg: 25000, milk: 0, cup: 150, etc: 50, vat: false }, out: { ratio: 14.4 } }],
    article: function () { return '<h2>원가율이란?</h2><p>판매가 중 재료비가 차지하는 비율이에요. 카페 음료는 보통 <strong>20~35%</strong>, 식당 음식은 30~40% 정도를 목표로 해요.</p><p class="formula">원가율 = 1잔 재료비 ÷ 판매가(부가세 제외) × 100</p><h2>예시 (아메리카노)</h2><p>원두 18g(kg당 2.5만 원) 450원 + 컵·뚜껑 150원 + 기타 50원 = 650원. 판매가 4,500원(부가세 빼면 4,091원)이면 원가율 <strong>15.9%</strong>예요.</p><h2>라떼는 원가율이 높아요</h2><p>우유 200ml가 400~500원이라 라떼는 아메리카노보다 원가율이 높아요. 메뉴별로 계산해서 가격 차이를 정하세요.</p>'; },
    faqs: [
      { q: '부가세는 왜 빼고 계산해요?', a: '<p>일반과세자는 판매가의 1/11이 부가세로 나가요. 실제 내 매출은 부가세를 뺀 금액이라 그 기준으로 원가율을 봐야 정확해요.</p>' },
      { q: '원가율이 낮으면 무조건 좋은가요?', a: '<p>원가율이 낮아도 판매량이 적으면 고정비를 못 채워요. 원가율과 판매량을 함께 보세요.</p>' },
      { q: '배달 판매는요?', a: '<p>배달앱 수수료가 붙어서 실제 남는 돈이 크게 줄어요. <a href="delivery-app-net.html">배달앱 정산 계산기</a>로 확인하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'delivery-app-net', cat: 'biz', name: '배달앱 주문 1건 정산 계산기',
    short: '배달앱 중개수수료·결제수수료·배달비 부담·부가세를 빼고 주문 1건에 남는 돈',
    desc: '배달앱 수수료 계산기. 주문 금액, 중개이용료율, 결제수수료, 사장님 부담 배달비, 부가세, 음식 원가를 넣어 배달 주문 1건에 실제로 남는 돈을 계산합니다.',
    lead: '배달 주문 1건에서 <strong>수수료와 배달비를 빼면</strong> 얼마가 남는지 계산해요. 내 계약 조건 값을 넣으세요.',
    inputs: [{ id: 'order', type: 'money', label: '주문 금액 (메뉴)', value: 20000 },
      { id: 'com', type: 'number', label: '중개이용료', unit: '%', value: 7.8, step: 0.1, half: true, hint: '매출 구간·앱마다 다름' }, { id: 'pay', type: 'number', label: '결제수수료', unit: '%', value: 3, step: 0.1, half: true },
      { id: 'deliv', type: 'money', label: '사장님 부담 배달비', value: 2900, half: true }, { id: 'disc', type: 'money', label: '사장님 부담 할인·쿠폰', value: 0, half: true },
      { id: 'food', type: 'number', label: '음식 원가율', unit: '%', value: 35, half: true }, { id: 'pack', type: 'money', label: '포장 용기', value: 500, half: true }],
    run: function (v, H) {
      if (!H.pos(v.order)) return null;
      var com = Math.round(v.order * (v.com || 0) / 100), pay = Math.round(v.order * (v.pay || 0) / 100), fees = com + pay + (v.deliv || 0), vat = Math.round(fees * 0.1);
      var food = Math.round(v.order * (v.food || 0) / 100), net = v.order - fees - vat - (v.disc || 0) - food - (v.pack || 0);
      return {
        tone: net > 0 ? 'ok' : 'bad', title: '주문 1건에 남는 돈', big: H.won(net), text: '주문 금액의 <b>' + H.pct(net / v.order) + '</b> · 앱·배달에 나가는 돈 <b>' + H.pct((fees + vat) / v.order) + '</b>',
        lines: [['중개이용료', '−' + H.won(com)], ['결제수수료', '−' + H.won(pay)], ['배달비 (사장님 부담)', '−' + H.won(v.deliv || 0)], ['수수료 부가세 (10%)', '−' + H.won(vat)], ['할인·쿠폰', '−' + H.won(v.disc || 0)], ['음식 원가 + 포장', '−' + H.won(food + (v.pack || 0))]],
        notes: ['임대료·인건비 같은 고정비와 매출 부가세는 빠진 금액이에요. 수수료율은 앱의 정산 내역서에 찍힌 실제 비율로 넣으세요. 수수료 부가세는 매입세액으로 공제받을 수 있어요(일반과세자).'],
        values: { net: net }
      };
    },
    tests: [{ in: { order: 20000, com: 7.8, pay: 3, deliv: 2900, disc: 0, food: 35, pack: 500 }, out: { net: 6934 } }],
    article: function () { return '<h2>배달앱 비용 구조</h2><ul><li><strong>중개이용료</strong>: 주문 금액의 일정 %. 배달앱들이 2025년부터 매출 규모에 따라 수수료를 차등하는 상생 요금제를 운영해요.</li><li><strong>결제수수료</strong>: 고객이 앱으로 결제한 금액의 약 3% 안팎</li><li><strong>배달비</strong>: 앱 배달(플랫폼 배달)은 가게 부담분이 정해져 있고, 가게 배달은 대행사 비용을 직접 부담</li><li><strong>부가세</strong>: 위 수수료·배달비에 10%가 붙어요</li></ul><p class="formula">남는 돈 = 주문 금액 − 수수료 − 배달비 − 수수료 부가세 − 할인 − 원가 − 포장</p><h2>예시</h2><p>2만 원 주문, 중개 7.8%·결제 3%·배달비 2,900원이면 앱·배달 비용이 5,566원(27.8%), 원가 35%와 포장비를 빼면 <strong>6,934원</strong>이 남아요.</p>'; },
    faqs: [
      { q: '배달 메뉴 가격을 매장보다 비싸게 해도 되나요?', a: '<p>가능해요. 다만 앱에 매장 가격과 다르다는 점을 안내하는 게 좋아요. 이중가격 표시 기준을 확인하세요.</p>' },
      { q: '포장 주문은 수수료가 없나요?', a: '<p>앱마다 포장 주문 수수료 정책이 달라요. 무료였다가 유료로 바뀐 경우도 있으니 최신 약관을 보세요.</p>' },
      { q: '배달 창업 비용도 계산할 수 있나요?', a: '<p><a href="delivery-startup-cost.html">배달전문점 창업비용 계산기</a>를 이용하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'restaurant-bep', cat: 'biz', name: '식당 손익분기점 계산기',
    short: '고정비와 변동비율로 한 달·하루 손익분기 매출과 필요한 손님 수 계산',
    desc: '식당·카페 손익분기점 계산기. 임대료, 인건비, 관리비 등 월 고정비와 원가·수수료 같은 변동비율, 객단가, 영업일수를 넣으면 손익분기 매출과 하루에 필요한 손님 수를 계산합니다.',
    lead: '적자를 면하려면 <strong>한 달 매출이 얼마</strong>여야 하고, <strong>하루 손님이 몇 명</strong> 와야 하는지 계산해요.',
    inputs: [{ id: 'rent', type: 'money', label: '월 임대료·관리비', value: 3000000, half: true }, { id: 'labor', type: 'money', label: '월 인건비 (본인 제외)', value: 5000000, half: true },
      { id: 'fixed', type: 'money', label: '그 밖 고정비 (전기·가스·통신·대출이자)', value: 2000000, half: true }, { id: 'own', type: 'money', label: '내가 가져갈 월급 (목표)', value: 0, half: true },
      { id: 'var', type: 'number', label: '변동비율 (원가 + 카드·배달수수료)', unit: '%', value: 40, half: true }, { id: 'ticket', type: 'money', label: '객단가 (손님 1명당)', value: 12000, half: true },
      { id: 'days', type: 'number', label: '월 영업일', unit: '일', value: 26 }],
    run: function (v, H) {
      var F = H.sum([v.rent, v.labor, v.fixed, v.own]), r = (v.var || 0) / 100; if (!H.pos(F) || r >= 1) return null;
      var bep = F / (1 - r), day = H.pos(v.days) ? bep / v.days : 0, ppl = H.pos(v.ticket) && day ? Math.ceil(day / v.ticket) : 0;
      return {
        tone: 'ok', title: '손익분기 월 매출', big: H.won(Math.ceil(bep)), text: '하루 <b>' + H.won(Math.ceil(day)) + '</b>' + (ppl ? ' · 하루 손님 <b>' + ppl + '명</b>' : ''),
        lines: [['월 고정비 합계', H.won(F)], ['매출 1원당 남는 비율 (공헌이익률)', H.pct(1 - r)]],
        notes: ['부가세(일반과세자는 매출의 1/11)와 종합소득세는 빠져 있어요. 부가세 포함 매출로 보면 손익분기 매출은 약 10% 더 높아요.'],
        values: { bep: Math.round(bep), ppl: ppl }
      };
    },
    tests: [{ in: { rent: 3000000, labor: 5000000, fixed: 2000000, own: 0, var: 40, ticket: 12000, days: 26 }, out: { bep: 16666667, ppl: 54 } }],
    article: function () { return '<h2>손익분기점이란?</h2><p>번 돈과 쓴 돈이 같아지는 매출이에요. 이보다 많이 팔면 이익, 적게 팔면 적자예요.</p><p class="formula">손익분기 매출 = 월 고정비 ÷ (1 − 변동비율)</p><ul><li><strong>고정비</strong>: 매출과 상관없이 나가는 돈 (임대료, 인건비, 대출이자)</li><li><strong>변동비</strong>: 팔수록 늘어나는 돈 (식재료, 포장재, 카드·배달 수수료)</li></ul><h2>예시</h2><p>고정비 1,000만 원, 변동비율 40%면 손익분기 매출은 1,000만 ÷ 0.6 = <strong>약 1,667만 원</strong>. 26일 영업이면 하루 64만 원, 객단가 1.2만 원이면 하루 54명이 와야 해요.</p><h2>사장님 월급도 넣으세요</h2><p>본인 인건비를 0으로 두면 "적자는 아니지만 내 월급은 없는" 상태가 손익분기점이 돼요. 목표 월급을 넣어 진짜 필요한 매출을 확인하세요.</p>'; },
    faqs: [
      { q: '변동비율은 어떻게 구해요?', a: '<p>한 달 식재료비 + 포장비 + 카드수수료 + 배달수수료를 그달 매출로 나누면 돼요.</p>' },
      { q: '손익분기를 낮추려면?', a: '<p>고정비(임대료·인건비)를 줄이거나, 원가율을 낮추거나, 객단가를 올리는 방법이 있어요.</p>' },
      { q: '메뉴 원가율은 어떻게 계산해요?', a: '<p><a href="cafe-cost-ratio.html">카페 메뉴 원가율 계산기</a>를 참고하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'cvs-owner-profit', cat: 'biz', name: '편의점 점주 순수익 계산기',
    short: '매출·매익률·가맹 배분율·인건비·임대료로 편의점 점주 월 순수익 계산',
    desc: '편의점 창업 수익 계산기. 월 매출, 매출이익률, 본사 가맹수수료(배분율), 아르바이트 인건비, 임대료, 전기·기타 비용, 본사 지원금을 넣어 점주 월 순수익을 계산합니다.',
    lead: '편의점 매출에서 <strong>본사 몫과 비용을 빼면</strong> 점주에게 얼마가 남는지 계산해요.',
    inputs: [{ id: 'sales', type: 'money', label: '월 매출', value: 50000000 },
      { id: 'margin', type: 'number', label: '매출이익률 (매익률)', unit: '%', value: 30, step: 0.1, half: true }, { id: 'roy', type: 'number', label: '본사 가맹수수료 (매익 대비)', unit: '%', value: 35, half: true },
      { id: 'labor', type: 'money', label: '알바 인건비 (월)', value: 4500000, half: true }, { id: 'rent', type: 'money', label: '임대료 (점주 부담분)', value: 0, half: true },
      { id: 'etc', type: 'money', label: '전기·폐기·카드수수료 등', value: 500000, half: true }, { id: 'sup', type: 'money', label: '본사 지원금 (월)', value: 0, half: true }],
    run: function (v, H) {
      if (!H.pos(v.sales)) return null;
      var gp = v.sales * (v.margin || 0) / 100, roy = gp * (v.roy || 0) / 100, net = gp - roy - H.sum([v.labor, v.rent, v.etc]) + (v.sup || 0);
      return {
        tone: net > 0 ? 'ok' : 'bad', title: '점주 월 순수익', big: H.won(net),
        lines: [['매출이익 (매출 × ' + (v.margin || 0) + '%)', H.won(gp)], ['본사 가맹수수료', '−' + H.won(roy)], ['인건비', '−' + H.won(v.labor || 0)], ['임대료', '−' + H.won(v.rent || 0)], ['전기·기타', '−' + H.won(v.etc || 0)], ['본사 지원금', '+' + H.won(v.sup || 0)]],
        notes: ['가맹 유형(점주가 임차하는지, 본사가 임차하는지)에 따라 배분율이 크게 달라요. 정보공개서의 평균 매출과 계약 조건을 꼭 확인하세요. 점주 본인의 근무시간도 함께 생각하세요.'],
        values: { net: Math.round(net) }
      };
    },
    tests: [{ in: { sales: 50000000, margin: 30, roy: 35, labor: 4500000, rent: 0, etc: 500000, sup: 0 }, out: { net: 4750000 } }],
    article: function () { return '<h2>편의점 수익 구조</h2><p>편의점은 상품을 팔아 남는 <strong>매출이익(매익)</strong>을 본사와 점주가 나눠요. 점주가 매장을 직접 임차하면 점주 몫이 크고, 본사가 임차하면 본사 몫(가맹수수료)이 커요.</p><p class="formula">점주 순수익 = 매출 × 매익률 × (1 − 본사 배분율) − 인건비 − 임대료 − 기타 + 지원금</p><h2>예시</h2><p>월 매출 5,000만 원, 매익률 30%면 매출이익 1,500만 원. 본사 35%(525만 원)를 빼고 인건비 450만 원, 기타 50만 원을 빼면 <strong>475만 원</strong>이 남아요.</p><h2>체크 포인트</h2><ul><li>야간 영업 여부에 따라 인건비가 크게 달라요 (주휴수당 포함)</li><li>폐기 손실, 재고 손실(로스)도 비용이에요</li><li>점주가 직접 일하는 시간을 시급으로 환산해 보세요</li></ul>'; },
    faqs: [
      { q: '매익률은 보통 얼마예요?', a: '<p>상품 구성에 따라 다르지만 담배 비중이 높으면 매익률이 낮아요(담배 마진이 작음). 정보공개서나 본사 상담 자료를 확인하세요.</p>' },
      { q: '알바 인건비는 어떻게 계산해요?', a: '<p>시급 × 근무시간에 주휴수당과 야간수당(5인 이상)을 더해요. <a href="employee-cost.html">직원 1명 고용 비용 계산기</a>를 참고하세요.</p>' },
      { q: '무인 매장과 비교하면요?', a: '<p><a href="unmanned-store-profit.html">무인매장 수익 계산기</a>로 비교해 보세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'unmanned-store-profit', cat: 'biz', name: '무인매장 수익 계산기',
    short: '무인 아이스크림·밀키트·카페 매장의 매출·마진·분실률·고정비로 월 수익과 투자 회수 기간 계산',
    desc: '무인매장 수익 계산기. 월 매출, 마진율, 분실(도난)률, 카드수수료, 임대료, 전기료, 키오스크·보안 비용, 초기 투자금을 넣어 월 순수익과 투자금 회수 기간을 계산합니다.',
    lead: '무인매장의 <strong>월 순수익</strong>과 <strong>투자금 회수 기간</strong>을 계산해요.',
    inputs: [{ id: 'sales', type: 'money', label: '월 매출', value: 10000000, half: true }, { id: 'margin', type: 'number', label: '마진율 (매출 − 매입)', unit: '%', value: 35, half: true },
      { id: 'loss', type: 'number', label: '분실·도난률 (매출 대비)', unit: '%', value: 2, step: 0.1, half: true }, { id: 'card', type: 'number', label: '카드수수료', unit: '%', value: 1, step: 0.01, half: true },
      { id: 'rent', type: 'money', label: '임대료·관리비', value: 1500000, half: true }, { id: 'elec', type: 'money', label: '전기료 (냉동고 등)', value: 300000, half: true },
      { id: 'kiosk', type: 'money', label: '키오스크 렌탈·프로그램', value: 150000, half: true }, { id: 'sec', type: 'money', label: 'CCTV·보안·청소', value: 50000, half: true },
      { id: 'invest', type: 'money', label: '초기 투자금 (보증금 제외)', value: 30000000 }],
    run: function (v, H) {
      if (!H.pos(v.sales)) return null;
      var gp = v.sales * (v.margin || 0) / 100, loss = v.sales * (v.loss || 0) / 100, card = v.sales * (v.card || 0) / 100, fixed = H.sum([v.rent, v.elec, v.kiosk, v.sec]), net = gp - loss - card - fixed;
      var pay = net > 0 && H.pos(v.invest) ? Math.ceil(v.invest / net) : 0;
      return {
        tone: net > 0 ? 'ok' : 'bad', title: '월 순수익', big: H.won(net), text: pay ? '투자금 회수까지 약 <b>' + pay + '개월</b>' : (net <= 0 ? '적자예요' : ''),
        lines: [['매출이익', H.won(gp)], ['분실·도난', '−' + H.won(loss)], ['카드수수료', '−' + H.won(card)], ['고정비', '−' + H.won(fixed)]],
        notes: ['무인매장도 정기적인 재고 보충·청소에 사람 시간이 들어요. 내 시간을 인건비로 넣어 보면 실제 수익이 더 정확해요.'],
        values: { net: Math.round(net), pay: pay }
      };
    },
    tests: [{ in: { sales: 10000000, margin: 35, loss: 2, card: 1, rent: 1500000, elec: 300000, kiosk: 150000, sec: 50000, invest: 30000000 }, out: { net: 1200000, pay: 25 } }],
    article: function () { return '<h2>무인매장 비용 구조</h2><p>무인매장은 인건비가 거의 없는 대신 <strong>임대료·전기료(냉동고)·키오스크 렌탈</strong> 같은 고정비와 <strong>도난·분실 손실</strong>이 있어요.</p><p class="formula">월 순수익 = 매출 × 마진율 − 분실 손실 − 카드수수료 − 고정비<br>회수 기간 = 초기 투자금 ÷ 월 순수익</p><h2>예시</h2><p>매출 1,000만 원, 마진 35%면 350만 원. 분실 2%(20만), 카드 1%(10만), 고정비 200만 원을 빼면 <strong>월 120만 원</strong>. 투자금 3,000만 원 회수에 약 25개월이 걸려요.</p><h2>주의할 점</h2><ul><li>주변에 같은 업종 무인매장이 생기면 매출이 빠르게 줄 수 있어요.</li><li>여름·겨울 매출 차이가 큰 아이템(아이스크림 등)은 연평균으로 계산하세요.</li></ul>'; },
    faqs: [
      { q: '분실률은 보통 얼마예요?', a: '<p>입지와 보안 수준에 따라 1~5%까지 차이가 나요. CCTV와 결제 확인 시스템으로 줄일 수 있어요.</p>' },
      { q: '카드수수료율은 얼마예요?', a: '<p>연 매출에 따라 영세·중소 가맹점 우대수수료가 적용돼요. <a href="card-fee.html">카드수수료 계산기</a>로 확인하세요.</p>' },
      { q: '세금은요?', a: '<p>연 매출이 1억 400만 원 미만이면 간이과세자가 될 수 있어요. <a href="simple-vat.html">간이과세 부가세 계산기</a>를 참고하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'employee-cost', cat: 'biz', name: '직원 1명 고용 총비용 계산기',
    short: '월급에 사업주 4대보험·퇴직금 적립까지 더해 직원 1명 고용에 드는 진짜 비용',
    desc: '인건비 계산기. 직원 월급(세전)을 넣으면 사업주가 내는 국민연금, 건강·장기요양보험, 고용보험(고용안정 포함), 산재보험과 퇴직금 적립분을 더해 한 달·1년 실제 인건비를 계산합니다.',
    lead: '월급만 생각하면 안 돼요. <strong>사업주 4대보험과 퇴직금</strong>까지 더한 진짜 인건비를 계산해요.',
    inputs: [{ id: 'year', type: 'year' }, { id: 'pay', type: 'money', label: '직원 월급 (세전, 비과세 제외)', value: 2500000 },
      { id: 'ia', type: 'number', label: '산재보험료율 (업종별)', unit: '%', value: 1.47, step: 0.01, hint: '평균값이에요. 근로복지공단 업종별 요율을 확인하세요' },
      { id: 'sev', type: 'check', label: '퇴직금 적립 포함 (1년 이상 근무 예정)', value: true }],
    run: function (v, H) {
      if (!H.pos(v.pay)) return null;
      var r = H.yr(v.year), base = H.clamp(v.pay, r.pensionBaseMin, r.pensionBaseMax);
      var pen = H.floor10(base * r.pensionWorker), hl = H.floor10(v.pay * r.healthWorker), ltc = H.floor10(hl * r.ltcRatioOfHealth);
      var emp = H.floor10(v.pay * r.employmentWorker) + H.floor10(v.pay * H.ext.employmentStability), ia = H.floor10(v.pay * (v.ia || 0) / 100);
      var ins = pen + hl + ltc + emp + ia, sev = v.sev ? Math.round(v.pay / 12) : 0, tot = v.pay + ins + sev;
      return {
        tone: 'ok', title: '한 달 실제 인건비', big: H.won(tot), alerts: [!r.confirmed && r.note ? ['warn', r.note] : null], text: '월급의 <b>' + H.pct(tot / v.pay) + '</b> · 1년 <b>' + H.man(tot * 12) + '</b>',
        lines: [['월급', H.won(v.pay)], ['국민연금 (사업주)', H.won(pen)], ['건강보험 (사업주)', H.won(hl)], ['장기요양 (사업주)', H.won(ltc)], ['고용보험 (실업급여 + 고용안정)', H.won(emp)], ['산재보험', H.won(ia)], v.sev ? ['퇴직금 적립 (월급 ÷ 12)', H.won(sev)] : null],
        notes: ['고용안정·직업능력개발 0.25%는 150인 미만 기업 기준이에요. 두루누리 사회보험 지원(10인 미만, 월 보수 270만 원 미만 신규 가입자)을 받으면 연금·고용보험 일부를 지원받을 수 있어요. 주휴수당·연장수당은 월급에 포함해서 넣으세요.'],
        values: { total: tot, ins: ins }
      };
    },
    tests: [{ in: { year: 2026, pay: 2500000, ia: 1.47, sev: true }, out: { ins: 285920, total: 2994253 } }],
    article: function (H) { var r = H.yr(H.Y1); return '<h2>사업주가 내는 4대보험 (' + H.Y1 + '년)</h2>' + tbl(['보험', '사업주 부담'], [['국민연금', H.pct(r.pensionWorker, 2)], ['건강보험', H.pct(r.healthWorker, 3)], ['장기요양보험', '건강보험료의 ' + H.pct(r.ltcRatioOfHealth, 2)], ['고용보험 (실업급여)', H.pct(r.employmentWorker, 2)], ['고용안정·직업능력개발', '0.25~0.85% (규모별)'], ['산재보험', '업종별 (평균 ' + H.pct(H.ext.industrialAccidentAvg, 2) + ')']]) + '<h2>퇴직금</h2><p>1년 이상, 주 15시간 이상 일한 직원에게는 퇴직금(1년에 30일분 평균임금)을 줘야 해요. 매달 월급의 1/12 정도를 따로 모아 두는 게 안전해요.</p><h2>예시</h2><p>월급 250만 원이면 사업주 4대보험 약 28.6만 원 + 퇴직금 적립 20.8만 원 = 월 <strong>약 299만 원</strong>이 실제 인건비예요(월급의 약 120%).</p>'; },
    faqs: [
      { q: '알바도 4대보험을 내야 하나요?', a: '<p>월 60시간(주 15시간) 이상 일하면 원칙적으로 4대보험 대상이에요. 산재보험은 1시간만 일해도 적용돼요.</p>' },
      { q: '두루누리 지원은 얼마예요?', a: '<p>요건을 채운 신규 가입 근로자와 사업주의 국민연금·고용보험료 80%를 최대 36개월 지원해요.</p>' },
      { q: '직원 입장에서 실수령액은요?', a: '<p><a href="tax-vs-insurance.html">4대보험 vs 3.3% 실수령액 계산기</a>를 참고하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'simple-vat', cat: 'biz', name: '간이과세자 부가세 계산기',
    short: '연 매출과 업종 부가가치율로 간이과세자 부가가치세 납부액 계산 (4,800만 원 미만 면제)',
    desc: '간이과세자 부가세 계산기. 연 공급대가(매출), 업종별 부가가치율(15~40%), 세금계산서 매입액, 카드·현금영수증 매출을 넣어 간이과세자 부가가치세와 납부면제 여부를 계산합니다.',
    lead: '간이과세자는 <strong>1년에 한 번(1월)</strong> 부가세를 신고해요. 낼 세금을 미리 계산해 보세요.',
    inputs: [{ id: 'year', type: 'year', label: '매출이 생긴 연도' }, { id: 'sales', type: 'money', label: '1년 매출 (부가세 포함 공급대가)', value: 60000000 },
      { id: 'rate', type: 'select', label: '업종 부가가치율', value: 15, options: VAT_RATES },
      { id: 'buy', type: 'money', label: '세금계산서·카드로 받은 매입액 (부가세 포함)', value: 30000000 },
      { id: 'card', type: 'money', label: '카드·현금영수증 매출', value: 50000000 }],
    run: function (v, H) {
      if (!H.ok(v.sales)) return null;
      var t = simpleVat(H, v.sales, +v.rate, v.buy || 0, v.card || 0, v.year), cc = cardCredit(H, v.year);
      return {
        tone: 'ok', title: '낼 부가세 (1년)', big: H.won(t.tax),
        text: t.exempt ? '연 매출 4,800만 원 미만이라 <b>납부 면제</b>예요 (신고는 해야 해요).' : v.sales >= 104000000 ? '<b>연 매출 1억 400만 원 이상이면 다음 해 7월부터 일반과세자로 바뀌어요.</b>' : '',
        lines: t.exempt ? [] : [['매출 × ' + v.rate + '% × 10%', H.won(t.base)], ['매입세액공제 (매입액 × 0.5%)', '−' + H.won(t.buyCr)], ['신용카드 매출 세액공제 (' + H.pct(cc.rate, 1) + ', 한도 ' + H.man(cc.limit) + ')', '−' + H.won(t.cardCr)]],
        alerts: [!cc.confirmed ? ['warn', cc.note] : null],
        notes: ['간이과세자는 공제가 세액보다 커도 환급되지 않아요. 부동산임대업·과세유흥업은 간이과세 기준이 4,800만 원이에요. 신용카드 매출 세액공제 1.3%(연 1,000만 원 한도)는 2026년 12월 31일까지 생긴 매출에 적용되는 특례예요.'],
        values: { tax: t.tax }
      };
    },
    tests: [{ in: { year: 2026, sales: 60000000, rate: '15', buy: 30000000, card: 50000000 }, out: { tax: 100000 } }, { in: { year: 2026, sales: 40000000, rate: '15', buy: 0, card: 0 }, out: { tax: 0 } }, { in: { year: 2026, sales: 100000000, rate: '30', buy: 20000000, card: 0 }, out: { tax: 2900000 } },
      { in: { year: 2027, sales: 60000000, rate: '15', buy: 30000000, card: 50000000 }, out: { tax: 250000 } }, { in: { year: 2026, sales: 100000000, rate: '15', buy: 0, card: 90000000 }, out: { tax: 330000 } }],
    article: function () { return '<h2>간이과세자 부가세 공식</h2><p class="formula">납부세액 = 매출(공급대가) × 업종별 부가가치율 × 10% − 매입액 × 0.5% − 카드매출 × 1.3%(2026년 매출까지 특례, 연 1,000만 원 한도)</p><p>2027년 매출부터는 특례가 연장되지 않으면 원래 기준(1%, 연 500만 원 한도)으로 돌아가요. 연장 여부는 세법 개정 결과를 확인하세요.</p><h2>업종별 부가가치율</h2>' + tbl(['업종', '부가가치율'], VAT_RATES.map(function (r) { return [r[1].replace(/^\d+% /, ''), r[0] + '%']; })) + '<h2>예시</h2><p>음식점 연 매출 6,000만 원: 6,000만 × 15% × 10% = 90만 원. 매입 3,000만 원 × 0.5% = 15만 원, 카드매출 5,000만 원 × 1.3% = 65만 원 공제 → <strong>10만 원</strong> 납부.</p><h2>간이과세 기준</h2><ul><li>연 매출 1억 400만 원 미만 개인사업자 (2024년 7월부터)</li><li>연 매출 4,800만 원 미만: 부가세 납부 면제</li><li>연 매출 4,800만 원 이상: 세금계산서 발급 의무</li></ul>'; },
    faqs: [
      { q: '간이과세자 신고는 언제 해요?', a: '<p>1년 치(1~12월)를 다음 해 1월 25일까지 신고·납부해요. 7월에 예정부과(직전 세액의 절반)가 나올 수 있어요.</p>' },
      { q: '면제면 신고 안 해도 되나요?', a: '<p>납부만 면제되고 신고는 해야 해요. 홈택스에서 간단히 할 수 있어요.</p>' },
      { q: '간이과세자는 언제 신고하나요?', a: '<p>1년 치(1~12월)를 다음 해 1월 25일까지 신고·납부해요. 7월에는 직전 연도 납부세액의 절반이 예정고지될 수 있어요(고지액 50만 원 미만이면 생략).</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'simple-vs-general', cat: 'biz', name: '간이과세 vs 일반과세 비교 계산기',
    short: '같은 매출·매입으로 간이과세자와 일반과세자의 연간 부가세를 나란히 비교',
    desc: '간이과세자 일반과세자 비교 계산기. 연 매출, 매입액, 업종 부가가치율, 카드매출을 넣어 간이과세자와 일반과세자일 때 1년 부가세를 비교하고 어느 쪽이 유리한지 알려줍니다.',
    lead: '사업자등록 전에 <strong>간이과세자와 일반과세자 중 어느 쪽이 유리한지</strong> 비교해요.',
    inputs: [{ id: 'sales', type: 'money', label: '1년 예상 매출 (부가세 포함)', value: 60000000 },
      { id: 'rate', type: 'select', label: '업종 부가가치율 (간이)', value: 15, options: VAT_RATES },
      { id: 'buy', type: 'money', label: '1년 매입액 (세금계산서·카드, 부가세 포함)', value: 30000000, hint: '인테리어·장비 등 초기 투자가 크면 일반과세자가 환급받을 수 있어요' },
      { id: 'card', type: 'money', label: '카드·현금영수증 매출', value: 50000000 }],
    run: function (v, H) {
      if (!H.ok(v.sales)) return null;
      var s = simpleVat(H, v.sales, +v.rate, v.buy || 0, v.card || 0).tax;
      var g = Math.round(v.sales / 11) - Math.round((v.buy || 0) / 11) - Math.min(10000000, Math.round((v.card || 0) * 0.013));
      var better = s <= g ? '간이과세자' : '일반과세자';
      return {
        tone: 'ok', title: '1년 부가세 비교', badge: ['', better + '가 ' + H.won(Math.abs(g - s)) + ' 유리'],
        groups: [{ title: '간이과세자', big: H.won(s), text: '환급 없음 · 세금계산서 발급 제한(4,800만 원 미만)' }, { title: '일반과세자', big: H.won(g), text: g < 0 ? '<b>' + H.won(-g) + ' 환급</b>' : '매출 부가세 − 매입 부가세' }],
        alerts: [v.sales >= 104000000 ? ['warn', '연 매출 1억 400만 원 이상이면 간이과세자가 될 수 없어요.'] : null],
        notes: ['일반과세자 신용카드 세액공제(1.3%)는 연 매출 10억 원 이하 개인사업자만 받을 수 있어요. 거래처가 세금계산서를 원하는 사업(B2B)이면 일반과세자가 필요할 수 있어요.'],
        values: { simple: s, general: g }
      };
    },
    tests: [{ in: { sales: 60000000, rate: '15', buy: 30000000, card: 50000000 }, out: { simple: 100000, general: 2077272 } }],
    article: function () { return '<h2>두 과세유형의 차이</h2>' + tbl(['', '간이과세자', '일반과세자'], [['대상', '연 매출 1억 400만 원 미만', '제한 없음'], ['세금 계산', '매출 × 부가가치율 × 10%', '매출 세액 − 매입 세액'], ['환급', '안 됨', '매입이 많으면 환급'], ['신고', '1년 1회', '1년 2회 (1월·7월)'], ['세금계산서', '4,800만 원 미만은 발급 불가', '발급']]) + '<h2>언제 일반과세자가 유리할까?</h2><ul><li>창업 초기 인테리어·설비 투자가 커서 매입 부가세를 환급받을 수 있을 때</li><li>거래처가 사업자라서 세금계산서가 꼭 필요할 때</li></ul><h2>예시</h2><p>음식점, 매출 6,000만 원, 매입 3,000만 원이면 간이 10만 원, 일반 약 208만 원으로 간이과세자가 훨씬 유리해요.</p>'; },
    faqs: [
      { q: '처음에 간이로 했다가 바꿀 수 있나요?', a: '<p>간이과세 포기 신고로 일반과세자가 될 수 있어요. 다만 포기 후 3년간 간이과세로 돌아오기 어려워요.</p>' },
      { q: '간이과세가 안 되는 업종도 있나요?', a: '<p>광업, 제조업(일부 제외), 도매업, 전문직 사업서비스, 부동산매매업 등은 간이과세 배제 업종이에요.</p>' },
      { q: '카드수수료도 계산하고 싶어요', a: '<p><a href="card-fee.html">카드수수료 계산기</a>를 이용하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'card-fee', cat: 'biz', name: '카드수수료 계산기 (가맹점 우대수수료)',
    short: '연 매출 구간별 영세·중소가맹점 우대수수료율로 한 달·1년 카드수수료 계산',
    desc: '가맹점 카드수수료 계산기. 연 매출로 영세·중소가맹점 우대수수료율(신용 0.4~1.45%, 체크 0.15~1.15%)을 찾아 월 카드매출에 대한 카드수수료와 1년 수수료를 계산합니다.',
    lead: '연 매출에 맞는 <strong>우대수수료율</strong>로 카드수수료가 얼마 나가는지 계산해요.',
    inputs: [{ id: 'annual', type: 'money', label: '연 매출 (작년 기준)', value: 200000000 },
      { id: 'month', type: 'money', label: '월 카드 매출', value: 15000000, half: true }, { id: 'check', type: 'number', label: '그중 체크카드 비율', unit: '%', value: 30, half: true },
      { id: 'gen', type: 'number', label: '30억 원 초과 시 일반 수수료율', unit: '%', value: 2, step: 0.01 }],
    run: function (v, H) {
      if (!H.pos(v.annual, v.month)) return null;
      var T = H.ext.cardFee, cr = (v.gen || 0) / 100, ck = cr, tier = '일반가맹점';
      for (var i = 0; i < T.length; i++) if (v.annual <= T[i][0]) { cr = T[i][1]; ck = T[i][2]; tier = (i ? H.man(T[i - 1][0]).replace('원', '') + ' 초과 ~ ' : '') + H.man(T[i][0]).replace('원', '') + ' 이하'; break; }
      var c = v.month * (100 - (v.check || 0)) / 100, k = v.month - c, fee = Math.round(c * cr + k * ck);
      return {
        tone: 'ok', title: '한 달 카드수수료', big: H.won(fee), text: '1년 <b>' + H.won(fee * 12) + '</b> · 실질 수수료율 ' + H.pct(fee / v.month, 2),
        lines: [['매출 구간', tier], ['신용카드 수수료율', H.pct(cr, 2)], ['체크카드 수수료율', H.pct(ck, 2)]],
        notes: ['2026년 2월 14일부터 적용된 우대수수료율이에요(3년마다 재산정). 신규 가맹점은 처음에 일반 수수료를 냈다가 매출이 확인되면 차액을 돌려받아요. 간편결제(페이) 수수료는 별도 기준이에요.'],
        values: { fee: fee }
      };
    },
    tests: [{ in: { annual: 200000000, month: 15000000, check: 30, gen: 2 }, out: { fee: 48750 } }, { in: { annual: 4000000000, month: 10000000, check: 0, gen: 2 }, out: { fee: 200000 } }],
    article: function (H) { var T = H.ext.cardFee; return '<h2>가맹점 우대수수료율</h2>' + tbl(['연 매출', '신용카드', '체크카드'], T.map(function (t, i) { return [(i ? H.man(T[i - 1][0]) + ' 초과 ~ ' : '') + H.man(t[0]) + ' 이하', H.pct(t[1], 2), H.pct(t[2], 2)]; })) + '<p>연 매출 30억 원을 넘으면 일반가맹점으로, 카드사와 계약한 수수료율(보통 2% 안팎)을 내요.</p><h2>계산 방법</h2><p class="formula">카드수수료 = 신용카드 매출 × 신용 수수료율 + 체크카드 매출 × 체크 수수료율</p><h2>예시</h2><p>연 매출 2억 원(영세가맹점), 월 카드매출 1,500만 원 중 체크 30%면 1,050만 × 0.4% + 450만 × 0.15% = <strong>월 48,750원</strong>이에요.</p>'; },
    faqs: [
      { q: '연 매출은 언제 기준이에요?', a: '<p>매년 상·하반기에 직전 기간 매출로 가맹점 구간이 다시 정해져요. 여신금융협회에서 내 가맹점 구간을 조회할 수 있어요.</p>' },
      { q: '카드수수료도 부가세 공제가 되나요?', a: '<p>카드수수료는 부가세가 붙지 않는 금융 용역이라 매입세액 공제는 없어요. 대신 신용카드 매출세액 공제(1.3%)를 받을 수 있어요.</p>' },
      { q: '신용카드 매출세액공제는 뭐예요?', a: '<p>카드·현금영수증 매출의 1.3%를 부가세에서 빼 주는 제도예요(연 1,000만 원 한도). <a href="simple-vat.html">간이과세 부가세 계산기</a>에 반영돼 있어요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'policy-loan-interest', cat: 'biz', name: '소상공인 정책자금 이자 계산기',
    short: '정책자금 대출금·금리·거치기간·원금균등 상환으로 월 상환액과 총이자 계산',
    desc: '소상공인 정책자금 대출 이자 계산기. 대출금, 금리, 거치기간, 상환기간을 넣으면 거치 중 월 이자와 거치 후 원금균등분할상환 월 납부액, 총이자를 계산합니다.',
    lead: '정책자금 대출을 받으면 <strong>매달 얼마</strong>를 내고 <strong>총이자가 얼마</strong>인지 계산해요.',
    inputs: [{ id: 'amt', type: 'money', label: '대출금', value: 50000000 },
      { id: 'rate', type: 'number', label: '금리 (연)', unit: '%', value: 3, step: 0.01, half: true }, { id: 'grace', type: 'number', label: '거치기간', unit: '년', value: 2, half: true },
      { id: 'yrs', type: 'number', label: '상환기간 (거치 후)', unit: '년', value: 3, half: true },
      { id: 'how', type: 'select', label: '상환 방식', value: 'principal', half: true, options: [['principal', '원금균등분할'], ['pmt', '원리금균등분할']] }],
    run: function (v, H) {
      if (!H.pos(v.amt, v.yrs) || !H.ok(v.rate)) return null;
      var r = v.rate / 100, n = Math.round(v.yrs * 12), g = Math.round((v.grace || 0) * 12), gi = v.amt * r / 12;
      var first, last, ri;
      if (v.how === 'pmt') { first = last = H.pmt(v.amt, r, n); ri = first * n - v.amt; }
      else { first = v.amt / n + gi; last = v.amt / n * (1 + r / 12); ri = gi * (n + 1) / 2; }
      var total = Math.round(gi * g + ri);
      return {
        tone: 'ok', title: '총이자', big: H.won(total),
        text: g ? '거치 ' + g + '개월 동안 월 이자 <b>' + H.won(gi) + '</b>' : '',
        lines: [['상환 첫 달 납부액', H.won(first)], v.how === 'pmt' ? null : ['상환 마지막 달 납부액', H.won(last)], ['총 갚는 돈', H.won(v.amt + total), 'total']],
        notes: ['정책자금 금리는 분기마다 바뀌는 변동금리(정책자금 기준금리 + 가산)인 경우가 많아요. 소상공인시장진흥공단 공고의 실제 금리와 상환 조건을 확인하세요.'],
        values: { total: total, first: Math.round(first) }
      };
    },
    tests: [{ in: { amt: 50000000, rate: 3, grace: 2, yrs: 3, how: 'principal' }, out: { total: 5312500, first: 1513889 } }],
    article: function () { return '<h2>거치기간과 상환기간</h2><p>정책자금은 보통 <strong>거치기간</strong>(이자만 냄) 뒤에 <strong>상환기간</strong> 동안 원금을 나눠 갚아요. 예: "2년 거치 3년 분할상환" = 처음 2년은 이자만, 이후 3년(36개월) 동안 원금 + 이자.</p><h2>원금균등 vs 원리금균등</h2><ul><li><strong>원금균등</strong>: 매달 같은 원금 + 남은 원금의 이자. 처음에 많이 내고 점점 줄어요. 총이자가 적어요.</li><li><strong>원리금균등</strong>: 매달 같은 금액을 내요.</li></ul><p class="formula">원금균등 총이자 = 월이율 × 대출금 × (개월 + 1) ÷ 2</p><h2>예시</h2><p>5,000만 원, 3%, 2년 거치 3년 원금균등: 거치 중 월 12.5만 원(2년 300만 원), 상환 첫 달 약 151만 원, 총이자 <strong>약 531만 원</strong>이에요.</p>'; },
    faqs: [
      { q: '거치기간이 길면 좋은가요?', a: '<p>당장 부담은 적지만 원금이 줄지 않아 총이자가 늘어요. 여유가 생기면 중도상환을 검토하세요.</p>' },
      { q: '중도상환 수수료가 있나요?', a: '<p>정책자금은 중도상환 수수료가 없거나 낮은 경우가 많지만 상품마다 달라요.</p>' },
      { q: '노란우산공제도 함께 알아보고 싶어요', a: '<p><a href="yellow-umbrella-tax.html">노란우산공제 절세 계산기</a>를 확인하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'delivery-startup-cost', cat: 'biz', name: '배달전문점 창업비용 계산기',
    short: '보증금·인테리어·주방설비·가맹비·운영자금을 더한 창업비용과 투자 회수 기간',
    desc: '배달전문점 창업비용 계산기. 보증금, 권리금, 인테리어, 주방설비, 초도물품, 가맹비·교육비, 초기 운영자금을 더해 총 창업비용을 구하고 예상 월 순이익으로 투자 회수 기간을 계산합니다.',
    lead: '배달전문점을 여는 데 <strong>총 얼마</strong>가 필요하고 <strong>몇 달 만에 회수</strong>하는지 계산해요.',
    inputs: [{ id: 'dep', type: 'money', label: '보증금', value: 10000000, half: true }, { id: 'prem', type: 'money', label: '권리금', value: 0, half: true },
      { id: 'int', type: 'money', label: '인테리어·간판', value: 15000000, half: true }, { id: 'kit', type: 'money', label: '주방설비·집기', value: 10000000, half: true },
      { id: 'init', type: 'money', label: '초도물품·포장재', value: 3000000, half: true }, { id: 'fr', type: 'money', label: '가맹비·교육비 (개인 창업 0)', value: 5000000, half: true },
      { id: 'monthly', type: 'money', label: '월 고정비 (운영자금용)', value: 4000000, half: true }, { id: 'reserve', type: 'number', label: '운영자금 준비 개월', unit: '개월', value: 3, half: true },
      { id: 'profit', type: 'money', label: '예상 월 순이익', value: 3000000 }],
    run: function (v, H) {
      var res = (v.monthly || 0) * (v.reserve || 0), total = H.sum([v.dep, v.prem, v.int, v.kit, v.init, v.fr]) + res;
      if (!H.ok(total)) return null;
      var sunk = total - (v.dep || 0) - res, pay = H.pos(v.profit) ? Math.ceil(sunk / v.profit) : 0;
      return {
        tone: 'ok', title: '총 창업비용', big: H.won(total), text: '<b>' + H.man(total) + '</b>' + (pay ? ' · 투자금(보증금·운영자금 제외) 회수 약 <b>' + pay + '개월</b>' : ''),
        lines: [['보증금 (돌려받는 돈)', H.won(v.dep || 0)], ['권리금', H.won(v.prem || 0)], ['인테리어·설비·물품', H.won(H.sum([v.int, v.kit, v.init]))], ['가맹비·교육비', H.won(v.fr || 0)], ['운영자금 (' + (v.reserve || 0) + '개월)', H.won(res)]],
        notes: ['인테리어·설비 매입 부가세는 일반과세자로 등록하면 환급받을 수 있어요 → <a href="simple-vs-general.html">간이 vs 일반과세 비교</a>'],
        values: { total: total, pay: pay }
      };
    },
    tests: [{ in: { dep: 10000000, prem: 0, int: 15000000, kit: 10000000, init: 3000000, fr: 5000000, monthly: 4000000, reserve: 3, profit: 3000000 }, out: { total: 55000000, pay: 11 } }],
    article: function () { return '<h2>창업비용 항목</h2><ul><li><strong>보증금</strong>: 나중에 돌려받는 돈 (회수 계산에서 제외)</li><li><strong>권리금</strong>: 기존 가게의 자리·시설 값</li><li><strong>인테리어·주방설비</strong>: 배달전문점은 홀이 없어 매장형보다 적게 들어요</li><li><strong>가맹비·교육비</strong>: 프랜차이즈라면 가맹비, 교육비, 보증금 등</li><li><strong>운영자금</strong>: 매출이 자리 잡을 때까지 버틸 2~3개월 치 고정비</li></ul><p class="formula">회수 기간 = (총비용 − 보증금 − 운영자금) ÷ 월 순이익</p><h2>예시</h2><p>보증금 1,000만, 인테리어 1,500만, 설비 1,000만, 물품 300만, 가맹 500만, 운영자금 1,200만 원이면 총 5,500만 원. 월 300만 원 벌면 투자금 3,300만 원을 <strong>약 11개월</strong>에 회수해요.</p>'; },
    faqs: [
      { q: '공유주방으로 시작하면요?', a: '<p>보증금·인테리어가 거의 없고 월 이용료를 내요. 초기 비용은 줄지만 월 고정비가 늘 수 있어요.</p>' },
      { q: '정책자금을 받을 수 있나요?', a: '<p>소상공인 정책자금(창업 초기 자금 등)을 신청할 수 있어요. <a href="policy-loan-interest.html">정책자금 이자 계산기</a>를 참고하세요.</p>' },
      { q: '월 순이익은 어떻게 예상해요?', a: '<p><a href="delivery-app-net.html">배달앱 주문 1건 정산 계산기</a>로 1건 이익을 구한 뒤 하루 주문 수 × 영업일을 곱하고 고정비를 빼세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'yellow-umbrella-tax', cat: 'biz', name: '노란우산공제 절세 계산기',
    short: '사업소득금액과 연 납입액으로 노란우산공제 소득공제 한도와 줄어드는 세금 계산',
    desc: '노란우산공제 소득공제 계산기. 사업소득금액 구간별 공제 한도(4천만원 이하 600만원, 1억원 이하 400만원, 초과 200만원)와 종합소득세율로 노란우산 납입액만큼 줄어드는 세금을 계산합니다.',
    lead: '노란우산공제에 넣은 돈만큼 <strong>종합소득세가 얼마나 줄어드는지</strong> 계산해요.',
    inputs: [{ id: 'inc', type: 'money', label: '사업소득금액 (매출 − 경비)', value: 30000000 },
      { id: 'other', type: 'money', label: '다른 소득공제 합계 (인적공제 등)', value: 1500000 },
      { id: 'pay', type: 'money', label: '노란우산 연 납입액', value: 3000000, hint: '월 5만 원 이상 (월 납입 한도는 노란우산 홈페이지에서 확인)' }],
    run: function (v, H) {
      if (!H.pos(v.inc) || !H.ok(v.pay)) return null;
      var lim = 0, T = H.ext.yellowUmbrella; for (var i = 0; i < T.length; i++) if (v.inc <= T[i][0]) { lim = T[i][1]; break; }
      var ded = Math.min(v.pay, lim), base = Math.max(0, v.inc - (v.other || 0)), save = Math.round((H.incomeTax(base) - H.incomeTax(Math.max(0, base - ded))) * 1.1);
      return {
        tone: 'ok', title: '줄어드는 세금 (지방소득세 포함)', big: H.won(save), text: '공제 한도 <b>' + H.won(lim) + '</b> · 공제 금액 <b>' + H.won(ded) + '</b> · 납입액 대비 <b>' + H.pct(v.pay ? save / v.pay : 0) + '</b> 절세',
        alerts: [v.pay > lim ? ['info', '한도(' + H.won(lim) + ')를 넘는 ' + H.won(v.pay - lim) + '은 소득공제를 못 받아요.'] : null],
        notes: ['부동산임대업 소득은 공제 대상에서 빠져요. 폐업·노령 등 정해진 사유 없이 중도 해지하면 그동안 공제받은 부분이 기타소득으로 과세돼요. 법인 대표는 총급여 8,000만 원 이하인 해에만 소득공제를 받을 수 있어요(2025년부터). 4,000만~1억 원 구간 한도는 400만 원으로 계산했어요(중소기업중앙회 안내 기준).'],
        values: { save: save, ded: ded }
      };
    },
    tests: [{ in: { inc: 30000000, other: 1500000, pay: 3000000 }, out: { save: 495000, ded: 3000000 } }, { in: { inc: 80000000, other: 1500000, pay: 6000000 }, out: { ded: 4000000 } }],
    article: function (H) { var T = H.ext.yellowUmbrella; return '<h2>노란우산공제란?</h2><p>소기업·소상공인 대표가 폐업·노령에 대비해 돈을 모으는 공제 제도(중소기업중앙회 운영)예요. 납입액을 <strong>소득공제</strong>해 주고, 압류가 금지돼 폐업 때도 지킬 수 있어요.</p><h2>소득공제 한도 (2025년 납입분부터)</h2>' + tbl(['사업소득금액', '연 공제 한도'], [['4,000만 원 이하', H.won(T[0][1])], ['4,000만~1억 원', H.won(T[1][1])], ['1억 원 초과', H.won(T[2][1])]]) + '<h2>예시</h2><p>사업소득금액 3,000만 원(과세표준 2,850만 원, 세율 15%)인 사장님이 연 300만 원을 넣으면 소득세 45만 원 + 지방소득세 4.5만 원 = <strong>약 49.5만 원</strong>이 줄어요.</p>'; },
    faqs: [
      { q: '월 얼마씩 넣을 수 있어요?', a: '<p>월 5만 원부터 100만 원까지 1만 원 단위로 정할 수 있어요.</p>' },
      { q: '해지하면 손해인가요?', a: '<p>폐업·사망·노령(60세 이상, 10년 이상 납입) 등 사유가 아니면 공제받은 금액에 기타소득세가 붙어 손해일 수 있어요.</p>' },
      { q: '종합소득세 환급도 계산할 수 있나요?', a: '<p><a href="freelancer-tax-refund.html">종합소득세 환급 예상기</a>를 참고하세요.</p>' }
    ]
  }
  ];
  if (isNode) module.exports = list; else root.Engine.register(list);
})(this);
