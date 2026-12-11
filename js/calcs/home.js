/* 집·주거 계산기 */
(function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  function tbl(head, rows) { return '<div class="table-scroll"><table><thead><tr>' + head.map(function (h, i) { return '<th' + (i ? ' class="num"' : '') + '>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td' + (i ? ' class="num"' : '') + '>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; }
  var E8 = 1e8, M = 1e4;
  // 주택 중개보수 상한표는 data/rates.js (ext.housing.brokerageSale / brokerageRent)
  function fee(tab, amt) { for (var i = 0; i < tab.length; i++) if (amt < tab[i][0]) { var f = Math.floor(amt * tab[i][1] + 1e-6); return { rate: tab[i][1], fee: tab[i][2] ? Math.min(f, tab[i][2]) : f, cap: tab[i][2] }; } }
  function rateTable(tab) { return tbl(['거래금액', '상한요율', '한도액'], tab.map(function (t, i) { return [rangeLabel(tab, i), (t[1] * 100).toFixed(1) + '%', t[2] ? (t[2] / M) + '만 원' : '-']; })); }
  function rangeLabel(tab, i) { return (i ? (tab[i - 1][0] / E8 >= 1 ? tab[i - 1][0] / E8 + '억' : tab[i - 1][0] / M + '만') + ' 이상 ' : '') + (tab[i][0] === Infinity ? '' : (tab[i][0] / E8 >= 1 ? tab[i][0] / E8 + '억' : tab[i][0] / M + '만') + ' 미만'); }
  var list = [
  /* ---------------------------------------------------------------- */
  {
    slug: 'jeonse-vs-wolse', cat: 'home', name: '전세 vs 월세 비교 계산기',
    short: '전세대출 이자·보증금 기회비용과 월세를 한 달 비용으로 바꿔 비교',
    desc: '전세 월세 비교 계산기. 전세는 대출이자와 내 돈의 예금이자(기회비용), 월세는 월세와 보증금 기회비용으로 한 달 실제 주거비를 계산해 어느 쪽이 싼지 비교합니다.',
    lead: '전세와 월세 중 <strong>한 달에 실제로 덜 나가는 쪽</strong>이 어디인지 비교해요.',
    inputs: [{ type: 'html', html: '<h3 class="sub-h">전세</h3>' },
      { id: 'j', type: 'money', label: '전세 보증금', value: 200000000 },
      { id: 'jl', type: 'money', label: '그중 전세대출', value: 160000000, half: true }, { id: 'jr', type: 'number', label: '대출 금리', unit: '%', value: 4, step: 0.01, half: true },
      { type: 'html', html: '<h3 class="sub-h">월세</h3>' },
      { id: 'wd', type: 'money', label: '월세 보증금', value: 10000000, half: true }, { id: 'w', type: 'money', label: '월세', value: 700000, half: true },
      { id: 'dr', type: 'number', label: '내 돈 예금 금리 (기회비용)', unit: '%', value: 3, step: 0.01 },
      { id: 'base', type: 'number', label: '한국은행 기준금리 (선택)', unit: '%', value: '', step: 0.25, placeholder: '예: 3.25', hint: '기준금리는 자주 바뀌어요. 한국은행 누리집에서 지금 금리를 확인해 넣으면 법정 전환율 상한도 보여줘요' }],
    run: function (v, H) {
      if (!H.pos(v.j) || !H.ok(v.w) || v.w < 0) return null;
      var X = H.ext.housing, jl = Math.max(0, v.jl || 0), wd = Math.max(0, v.wd || 0);
      var own = Math.max(0, v.j - jl), jm = (jl * (v.jr || 0) + own * (v.dr || 0)) / 1200, wm = v.w + wd * (v.dr || 0) / 1200;
      var gap = v.j - wd, conv = gap > 0 ? v.w * 12 / gap : 0;
      var cap = H.ok(v.base) && v.base >= 0 ? Math.min(X.conversionCapMax, (v.base * 100 + X.conversionCapSpread * 10000) / 10000) : null;
      var capRent = cap !== null && gap > 0 ? Math.floor(gap * cap / 12 + 1e-6) : null;
      return {
        tone: 'ok', title: '한 달 비용 비교', badge: ['', (jm <= wm ? '전세' : '월세') + '가 월 ' + H.won(Math.abs(wm - jm)) + ' 저렴'],
        groups: [{ title: '전세', big: H.won(jm), lines: [['대출이자 (월)', H.won((v.jl || 0) * (v.jr || 0) / 1200)], ['내 돈 ' + H.man(own) + ' 기회비용', H.won(own * (v.dr || 0) / 1200)]] },
          { title: '월세', big: H.won(wm), lines: [['월세', H.won(v.w)], ['보증금 기회비용', H.won((v.wd || 0) * (v.dr || 0) / 1200)]] }],
        lines: [['이 집의 전월세 전환율', gap > 0 ? H.pct(conv, 2) : '-'], cap !== null ? ['법정 전환율 상한 (계약 중·갱신 때)', H.pct(cap, 2)] : null, capRent !== null ? ['상한으로 바꾸면 월세 최대', H.won(capRent)] : null],
        alerts: [cap !== null && gap > 0 && conv > cap + 1e-12 ? ['info', '이 집의 전환율이 법정 상한보다 높아요. 상한은 계약 기간 중이나 갱신할 때 보증금을 월세로 바꾸는 경우에 적용되고, 새로 맺는 계약에는 적용되지 않아요.'] : null],
        notes: ['전세는 보증금을 못 돌려받을 위험(전세사기·역전세)이 있어요 → <a href="jeonse-ratio-risk.html">전세가율 위험도 계산기</a>. 월세는 연말정산 월세 세액공제(무주택 세대주, 총급여 8,000만 원 이하 등 요건)로 일부 돌려받을 수 있어요.'],
        values: { jm: Math.round(jm), wm: Math.round(wm), conv: H.round(conv * 100, 2), cap: cap === null ? -1 : H.round(cap * 100, 2), capRent: capRent === null ? -1 : capRent }
      };
    },
    tests: [{ in: { j: 200000000, jl: 160000000, jr: 4, wd: 10000000, w: 700000, dr: 3 }, out: { jm: 633333, wm: 725000, conv: 4.42, cap: -1 } },
      { in: { j: 200000000, jl: 160000000, jr: 4, wd: 10000000, w: 700000, dr: 3, base: 3 }, out: { cap: 5, capRent: 791666 } },
      { in: { j: 300000000, jl: 0, jr: 0, wd: 100000000, w: 500000, dr: 2, base: 9 }, out: { cap: 10, capRent: 1666666, conv: 3, jm: 500000, wm: 666667 } }],
    article: function () { return '<h2>비교 방법</h2><p>전세는 월세가 없지만 <strong>대출이자</strong>와 보증금으로 묶인 <strong>내 돈의 이자(기회비용)</strong>가 사실상 비용이에요. 월세도 보증금 기회비용이 있어요. 이걸 한 달 비용으로 바꿔 비교해요.</p><p class="formula">전세 월 비용 = (대출금 × 대출금리 + 내 돈 × 예금금리) ÷ 12<br>월세 월 비용 = 월세 + 보증금 × 예금금리 ÷ 12</p><h2>예시</h2><p>전세 2억(대출 1.6억, 4%) → 이자 53.3만 + 기회비용 10만 = 월 63.3만 원. 월세 1,000만/70만 → 70만 + 2.5만 = 월 72.5만 원. 이 경우 전세가 월 9만 원 정도 싸요.</p><h2>전월세 전환율</h2><p>전세를 월세로 바꿀 때 쓰는 비율이에요.</p><p class="formula">전월세 전환율 = (월세 × 12) ÷ (전세금 − 월세 보증금)</p><p>주택임대차보호법은 <strong>계약 기간 중이나 갱신할 때</strong> 보증금을 월세로 바꾸는 경우 전환율 상한을 두고 있어요. 상한은 <strong>연 10%</strong>와 <strong>한국은행 기준금리 + 2%p</strong> 중 낮은 쪽이에요. 예를 들어 기준금리가 3%면 상한은 5%예요. 새로 맺는 계약은 집주인과 협의해 정해요.</p><p>기준금리는 자주 바뀌어서 이 계산기에 넣어 두지 않았어요. 한국은행 누리집에서 지금 금리를 확인해 넣으세요.</p>'; },
    faqs: [
      { q: '버팀목 같은 정책대출이면요?', a: '<p>정책대출은 소득·보증금·우대 조건에 따라 금리가 달라요. 내가 받을 수 있는 금리를 주택도시기금 누리집에서 확인해 넣으세요. 금리가 낮을수록 전세가 유리해져요. <a href="jeonse-loan-interest.html">전세대출 이자 계산기</a>로 금리별 이자를 비교할 수 있어요.</p>' },
      { q: '월세 세액공제는 얼마예요?', a: '<p>무주택 세대주(요건을 갖춘 세대원 포함)이고 총급여 8,000만 원 이하(종합소득금액 7,000만 원 이하)면, 1년 월세(1,000만 원 한도)의 15%를 세금에서 빼 줘요. 총급여 5,500만 원 이하(종합소득금액 4,500만 원 이하)면 17%예요. 전입신고 등 요건이 있으니 국세청 ☎126에서 확인하세요.</p>' },
      { q: '중개보수도 계산할 수 있나요?', a: '<p><a href="brokerage-fee.html">부동산 중개보수 계산기</a>를 이용하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'brokerage-fee', cat: 'home', name: '부동산 중개보수(복비) 계산기',
    short: '주택 매매·전세·월세 거래금액별 법정 중개보수 상한 계산 (2021.10 개정 요율)',
    desc: '부동산 복비 계산기. 주택 매매, 전세, 월세 거래금액을 넣으면 2021년 10월 개정된 중개보수 상한요율과 한도액으로 최대 중개보수와 부가세 포함 금액을 계산합니다. 월세는 보증금 + 월세×100(5천만원 미만이면 ×70)으로 환산합니다.',
    lead: '집을 사거나 빌릴 때 공인중개사에게 내는 <strong>복비 상한</strong>을 계산해요.',
    inputs: [{ id: 'type', type: 'seg', label: '거래 종류', value: 'jeonse', options: [['sale', '매매'], ['jeonse', '전세'], ['wolse', '월세']] },
      { id: 'price', type: 'money', label: '매매가', value: 500000000, when: 'type=sale' },
      { id: 'dep', type: 'money', label: '보증금', value: 300000000, when: 'type!=sale' },
      { id: 'mon', type: 'money', label: '월세', value: 500000, when: 'type=wolse' },
      { id: 'vat', type: 'check', label: '부가세 10% 포함 (일반과세자 중개사무소)' }],
    run: function (v, H) {
      var amt, tab;
      var X = H.ext.housing;
      if (v.type === 'sale') { if (!H.pos(v.price)) return null; amt = v.price; tab = X.brokerageSale; }
      else {
        if (!H.ok(v.dep) || v.dep < 0) return null; tab = X.brokerageRent; var mon = v.type === 'wolse' ? Math.max(0, v.mon || 0) : 0;
        amt = v.dep + mon * X.wolseMultiplier; if (v.type === 'wolse' && amt < X.wolseSmallLimit) amt = v.dep + mon * X.wolseMultiplierSmall;
      }
      if (!H.pos(amt)) return null;
      var f = fee(tab, amt), tot = v.vat ? Math.round(f.fee * 11 / 10) : f.fee;
      return {
        tone: 'ok', title: '중개보수 상한', big: H.won(tot),
        lines: [v.type === 'wolse' ? ['환산 거래금액', H.won(amt)] : ['거래금액', H.won(amt)], ['상한요율', H.pct(f.rate, 1)], f.cap ? ['한도액', H.won(f.cap)] : null, v.vat ? ['부가세', H.won(tot - f.fee)] : null],
        notes: ['법은 "상한"만 정해요. 실제 보수는 이 금액 안에서 중개사와 협의해서 정해요. 지역별 요율은 이 상한 안에서 시·도 조례로 정하니, 지자체 누리집 요율표도 확인하세요.', '오피스텔·상가·토지는 기준이 달라요. 주거용 오피스텔(전용 85㎡ 이하, 부엌·화장실 등을 갖춘 곳)은 매매 0.5%, 임대차 0.4% 이내예요.'],
        values: { fee: tot, amt: amt }
      };
    },
    tests: [{ in: { type: 'sale', price: 500000000, vat: false }, out: { fee: 2000000 } }, { in: { type: 'jeonse', dep: 300000000, vat: false }, out: { fee: 900000 } },
      { in: { type: 'wolse', dep: 10000000, mon: 500000, vat: false }, out: { amt: 60000000, fee: 240000 } }, { in: { type: 'wolse', dep: 5000000, mon: 300000, vat: false }, out: { amt: 26000000, fee: 130000 } },
      { in: { type: 'sale', price: 100000000, vat: true }, out: { fee: 550000 } }, { in: { type: 'sale', price: 40000000, vat: false }, out: { fee: 240000 } }, { in: { type: 'sale', price: 45000000, vat: false }, out: { fee: 250000 } },
      { in: { type: 'sale', price: 900000000, vat: false }, out: { fee: 4500000 } }, { in: { type: 'sale', price: 1500000000, vat: false }, out: { fee: 10500000 } },
      { in: { type: 'jeonse', dep: 50000000, vat: false }, out: { fee: 200000 } }, { in: { type: 'jeonse', dep: 49000000, vat: false }, out: { fee: 200000 } }, { in: { type: 'jeonse', dep: 600000000, vat: false }, out: { fee: 2400000 } }],
    article: function (H) { var X = H.ext.housing; return '<h2>주택 매매 중개보수 상한</h2>' + rateTable(X.brokerageSale) + '<h2>주택 임대차(전세·월세) 중개보수 상한</h2>' + rateTable(X.brokerageRent) + '<p>2021년 10월 19일부터 적용된 기준이에요(공인중개사법 시행규칙). 표의 요율은 "최대"이고, 실제 요율은 이 안에서 시·도 조례로 정하고 중개사와 협의해요.</p><h2>월세 거래금액 환산</h2><p class="formula">거래금액 = 보증금 + 월세 × 100<br>(이 금액이 5,000만 원 미만이면 보증금 + 월세 × 70)</p><p>예: 보증금 1,000만 원, 월세 50만 원 → 6,000만 원 × 0.4% = <strong>24만 원</strong>.</p><h2>예시</h2><p>5억 원 아파트 매매: 5억 × 0.4% = <strong>200만 원</strong>. 3억 원 전세: 3억 × 0.3% = <strong>90만 원</strong>.</p>'; },
    faqs: [
      { q: '복비는 누가 내요?', a: '<p>매매는 사는 사람과 파는 사람이, 임대차는 집주인과 세입자가 각각 중개사에게 내요.</p>' },
      { q: '부가세를 따로 내야 하나요?', a: '<p>일반과세자 중개사무소는 중개보수에 부가세 10%를 더 받을 수 있어요. 간이과세자는 대부분 별도 부가세가 없어요(사무소에 확인).</p>' },
      { q: '언제 내요?', a: '<p>보통 잔금을 치르는 날 내요. 영수증(현금영수증)을 꼭 받으세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'studio-moving-cost', cat: 'home', name: '원룸 이사비용 계산기',
    short: '용달·반포장·포장이사 기본요금에 거리·계단·사다리차·청소비를 더한 원룸 이사비 추정',
    desc: '원룸 이사비용 계산기. 이사 방식(용달·반포장·포장), 이동 거리, 엘리베이터 없는 층수, 사다리차, 추가 인원, 입주청소비를 넣어 1인 가구 원룸 이사 비용을 추정합니다.',
    lead: '원룸 이사에 <strong>대략 얼마</strong>가 드는지 계산해요. 견적을 받으면 기본요금을 바꿔 넣으세요.',
    inputs: [{ id: 'type', type: 'select', label: '이사 방식', value: 'half', options: [['truck', '일반 용달 (짐 싣기만, 1톤)'], ['half', '반포장 (포장은 직접)'], ['full', '포장이사 (전부 맡김)']] },
      { id: 'base', type: 'money', label: '기본요금 (비워두면 방식별 예시값)', value: '', placeholder: '예: 300,000' },
      { id: 'km', type: 'number', label: '이동 거리', unit: 'km', value: 15, half: true }, { id: 'stairs', type: 'number', label: '엘리베이터 없는 층수 (출발+도착)', unit: '층', value: 0, half: true },
      { id: 'ladder', type: 'check', label: '사다리차 이용' }, { id: 'extra', type: 'number', label: '추가 인원', unit: '명', value: 0, half: true },
      { id: 'clean', type: 'money', label: '입주청소', value: 0, half: true }],
    run: function (v, H) {
      var def = { truck: 80000, half: 300000, full: 500000 }[v.type], base = H.pos(v.base) ? v.base : def;
      var dist = Math.max(0, (v.km || 0) - 20) * 2000, st = (v.stairs || 0) * 10000, lad = v.ladder ? 120000 : 0, ex = (v.extra || 0) * 120000;
      var tot = base + dist + st + lad + ex + (v.clean || 0);
      return {
        tone: 'ok', title: '예상 이사비용', big: H.won(tot),
        lines: [['기본요금' + (H.pos(v.base) ? '' : ' (예시)'), H.won(base)], ['장거리 추가 (20km 초과 km당 2,000원)', H.won(dist)], ['계단 추가 (층당 1만 원)', H.won(st)], ['사다리차', H.won(lad)], ['추가 인원 (1명 12만 원)', H.won(ex)], ['입주청소', H.won(v.clean || 0)]],
        notes: ['기본요금과 추가 요금은 시세 예시예요. 손 없는 날·주말·월말은 비싸져요. 2~3곳 견적을 받아 비교하고, 계약서에 추가 요금 조건을 적어 두세요.'],
        values: { total: tot }
      };
    },
    tests: [{ in: { type: 'half', km: 15, stairs: 0, ladder: false, extra: 0, clean: 0 }, out: { total: 300000 } }, { in: { type: 'half', km: 40, stairs: 4, ladder: false, extra: 0, clean: 0 }, out: { total: 380000 } }],
    article: function () { return '<h2>원룸 이사 방식</h2>' + tbl(['방식', '하는 일', '예시 비용'], [['일반 용달', '트럭과 기사만, 짐은 직접', '8만 원~'], ['반포장', '큰 짐 운반·배치, 작은 짐 포장은 직접', '25만~40만 원'], ['포장이사', '포장·운반·정리까지 전부', '40만~70만 원']]) + '<h2>비용이 늘어나는 경우</h2><ul><li>엘리베이터 없는 3층 이상, 사다리차 필요</li><li>장거리 이사 (시·도 간)</li><li>손 없는 날, 금·토요일, 월말 성수기</li><li>냉장고·세탁기 등 큰 가전, 침대 분해·조립</li></ul><h2>아끼는 방법</h2><p>짐이 적다면 용달 + 직접 포장이 가장 싸요. 평일·월 중순으로 날짜를 잡고, 버릴 짐을 미리 정리하세요.</p>'; },
    faqs: [
      { q: '이사 견적은 어떻게 받아요?', a: '<p>이사 비교 앱이나 업체에 짐 사진·목록을 보내 견적을 받아요. 방문 견적이 가장 정확해요.</p>' },
      { q: '파손되면 보상받을 수 있나요?', a: '<p>허가 업체는 적재물배상보험에 가입돼 있어요. 계약서에 파손 보상 조건을 적고 이사 직후 확인하세요.</p>' },
      { q: '복비도 계산하고 싶어요', a: '<p><a href="brokerage-fee.html">중개보수 계산기</a>를 이용하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'subscription-score', cat: 'home', name: '청약 가점 계산기',
    short: '무주택기간·부양가족 수·청약통장 가입기간으로 청약 가점(84점 만점) 계산',
    desc: '아파트 청약 가점 계산기. 무주택기간(32점), 부양가족 수(35점), 청약통장 가입기간(17점)을 넣어 청약 가점제 점수(84점 만점)를 계산합니다.',
    lead: '아파트 민영주택 청약 <strong>가점(84점 만점)</strong>을 계산해요.',
    inputs: [{ id: 'st', type: 'select', label: '무주택 상태', value: 'none', options: [['none', '무주택 (만 30세 이상이거나 기혼)'], ['zero', '집이 있음(분양권 포함) 또는 만 30세 미만 미혼']] },
      { id: 'home', type: 'number', label: '무주택기간', unit: '년', value: 5, step: 0.5, when: 'st=none', hint: '만 30세(그 전에 결혼했으면 혼인신고일)부터 세요. 집을 판 적이 있으면 판 날과 비교해 늦은 날부터' },
      { id: 'fam', type: 'number', label: '부양가족 수 (본인 제외)', unit: '명', value: 3, half: true }, { id: 'acct', type: 'number', label: '내 청약통장 가입기간', unit: '개월', value: 60, half: true },
      { id: 'sp', type: 'number', label: '배우자 청약통장 가입기간 (없으면 0)', unit: '개월', value: 0, hint: '2024년 3월 25일부터 배우자 통장 기간도 최대 3점까지 더해요' }],
    run: function (v, H) {
      var S = H.ext.housing.subscription, zero = v.st === 'zero';
      if (!H.ok(v.fam, v.acct) || (!zero && !H.ok(v.home)) || v.fam < 0 || v.acct < 0) return null;
      var a = zero ? 0 : Math.min(S.homeMax, 2 + 2 * Math.floor(Math.max(0, v.home) + 1e-9)), b = Math.min(S.famMax, 5 + 5 * Math.floor(v.fam + 1e-9)), y = v.acct / 12;
      var own = v.acct < 6 ? 1 : y < 1 ? 2 : Math.min(S.acctMax, 2 + Math.floor(y + 1e-9)), sm = H.ok(v.sp) ? Math.max(0, v.sp) : 0, spPt = 0;
      if (sm > 0) for (var i = 0; i < S.spouseAcct.length; i++) if (sm < S.spouseAcct[i][0]) { spPt = S.spouseAcct[i][1]; break; }
      var c = Math.min(S.acctMax, own + spPt), tot = a + b + c;
      return {
        tone: 'ok', title: '청약 가점', big: tot + '점 / 84점',
        lines: [['무주택기간 (최대 32점)', a + '점'], ['부양가족 (최대 35점)', b + '점'], ['청약통장 가입기간 (최대 17점)', c + '점'], spPt ? ['내 통장 + 배우자 통장', own + '점 + ' + spPt + '점'] : null],
        alerts: [zero ? ['info', '집이 있는 세대(분양권 포함)와 만 30세 미만 미혼인 사람은 무주택기간이 0점이에요. 유주택 세대가 가점제로 신청할 수 있는지는 모집공고문을 확인하세요.'] : null],
        notes: ['부양가족은 같은 주민등록표에 있는 배우자·직계존속(3년 이상)·미혼 자녀 등 요건이 있어요. 30세 이상 미혼 자녀의 등재 기간 요건을 1년에서 3년으로 늘리는 개정이 추진되고 있으니, 신청 전 모집공고와 청약홈에서 꼭 확인하세요.'],
        values: { total: tot, a: a, b: b, c: c }
      };
    },
    tests: [{ in: { st: 'none', home: 5, fam: 3, acct: 60 }, out: { total: 39 } }, { in: { st: 'none', home: 20, fam: 7, acct: 200 }, out: { total: 84 } }, { in: { st: 'none', home: 0.5, fam: 0, acct: 3 }, out: { total: 8 } },
      { in: { st: 'zero', home: 5, fam: 3, acct: 60 }, out: { total: 27, a: 0 } }, { in: { st: 'none', home: 5, fam: 3, acct: 60, sp: 30 }, out: { total: 42, c: 10 } },
      { in: { st: 'none', home: 5, fam: 3, acct: 60, sp: 11 }, out: { c: 8 } }, { in: { st: 'none', home: 5, fam: 3, acct: 60, sp: 12 }, out: { c: 9 } }, { in: { st: 'none', home: 5, fam: 3, acct: 170, sp: 60 }, out: { c: 17 } }],
    article: function () { return '<h2>청약 가점 3가지 항목</h2>' + tbl(['항목', '점수'], [['무주택기간', '1년 미만 2점, 1년마다 +2점, 15년 이상 32점'], ['부양가족 수', '0명 5점, 1명마다 +5점, 6명 이상 35점'], ['청약통장 가입기간', '6개월 미만 1점, 6개월~1년 2점, 1년마다 +1점, 15년 이상 17점']]) + '<h2>배우자 청약통장 점수</h2><p>2024년 3월 25일부터 배우자 통장 가입기간도 점수에 더해요. 배우자 통장이 <strong>1년 미만 1점, 1~2년 2점, 2년 이상 3점</strong>이고, 내 통장 점수와 합쳐도 17점을 넘을 수 없어요.</p><h2>무주택기간 0점인 경우</h2><p>집(분양권 포함)이 있는 세대와 만 30세 미만 미혼인 사람은 무주택기간이 0점이에요. 만 30세 전에 결혼했다면 혼인신고일부터 세요.</p><h2>예시</h2><p>무주택 5년(12점) + 부양가족 3명(20점) + 통장 5년(7점) = <strong>39점</strong>이에요.</p><h2>가점이 낮다면?</h2><p>민영주택은 면적별로 가점제와 추첨제 비율이 달라요. 85㎡ 초과나 추첨 물량, 신혼부부·생애최초 특별공급을 노려보세요.</p>'; },
    faqs: [
      { q: '청약통장 기간은 언제부터 세요?', a: '<p>청약통장 가입일부터 입주자모집공고일까지예요. 미성년자 때 가입한 기간은 최대 5년까지 인정돼요. 다만 2023년 이전의 미성년 기간은 2년까지만 인정되는 등 계산이 복잡하니, 청약홈 가점 계산기로 꼭 확인하세요.</p>' },
      { q: '부모님도 부양가족이 되나요?', a: '<p>3년 이상 같은 주민등록표에 있는 직계존속은 부양가족으로 인정돼요(본인이 세대주여야 해요).</p>' },
      { q: '당첨되면 취득세는 얼마예요?', a: '<p>처음 집을 사는 거라면 <a href="first-home-acq-tax.html">생애최초 주택 취득세 계산기</a>로 감면까지 계산해 보세요. 문의: 국토교통부 콜센터 ☎1599-0001, 청약홈(한국부동산원).</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'jeonse-ratio-risk', cat: 'home', name: '전세가율 위험도 계산기 (깡통전세 체크)',
    short: '매매가·전세보증금·선순위 대출로 전세가율과 깡통전세 위험, 보증보험 가입 가능성 확인',
    desc: '깡통전세 위험도 계산기. 매매 시세, 전세 보증금, 집에 잡힌 근저당(선순위 채권)을 넣어 전세가율과 위험 단계를 계산하고, 공시가격 기준 전세보증보험(HUG) 가입 가능 한도를 확인합니다.',
    lead: '계약하기 전에 <strong>깡통전세 위험</strong>이 있는지 확인해요. 등기부등본의 근저당 금액도 넣으세요.',
    inputs: [{ id: 'price', type: 'money', label: '매매 시세', value: 300000000 }, { id: 'dep', type: 'money', label: '전세 보증금', value: 210000000 },
      { id: 'prior', type: 'money', label: '선순위 채권 (근저당 채권최고액 등)', value: 0, hint: '등기부등본 을구에서 확인' },
      { id: 'pub', type: 'money', label: '공시가격 (보증보험 확인용, 선택)', value: '', placeholder: '부동산공시가격알리미에서 조회' }],
    run: function (v, H) {
      if (!H.pos(v.price) || !H.ok(v.dep)) return null;
      var r = (v.dep + (v.prior || 0)) / v.price, lv = r < 0.7 ? ['ok', '비교적 안전'] : r < 0.8 ? ['', '주의'] : ['bad', '위험 (깡통전세 우려)'];
      var hug = H.pos(v.pub) ? Math.floor(v.pub * Math.round(H.ext.housing.hugPublicPriceRatio * 100) / 100 + 1e-6) : 0;
      return {
        tone: lv[0], title: '전세가율 (선순위 포함)', big: H.pct(r), badge: [lv[0] === 'bad' ? 'bad' : '', lv[1]],
        lines: [['보증금 + 선순위 채권', H.won(v.dep + (v.prior || 0))], ['집값이 이만큼 떨어지면 보증금 손실', H.pct(Math.max(0, 1 - r))], hug ? ['보증보험 가입 가능 보증금 (공시가 × 126%)', H.won(Math.max(0, hug - (v.prior || 0)))] : null],
        alerts: [hug && v.dep + (v.prior || 0) > hug ? ['warn', '보증금 + 선순위 채권이 공시가격의 126%를 넘어 HUG 전세보증보험 가입이 어려울 수 있어요.'] : null],
        notes: ['70%/80%는 흔히 쓰는 참고 기준이에요. 경매로 넘어가면 시세보다 낮게 팔리는 경우가 많아 실제 위험은 더 클 수 있어요. 집주인 세금 체납, 다가구주택의 다른 세입자 보증금도 확인하세요.', '보증보험 가입 가능 여부는 공시가격 말고도 주택 종류, 선순위 채권, 신청 시기(보통 계약 기간의 절반이 지나기 전) 등에 따라 달라요. 계약 전에 보증기관에 꼭 확인하세요.'],
        values: { ratio: H.round((v.dep + (v.prior || 0)) * 100 / v.price, 1) }
      };
    },
    tests: [{ in: { price: 300000000, dep: 210000000, prior: 0 }, out: { ratio: 70 } }, { in: { price: 300000000, dep: 200000000, prior: 60000000 }, out: { ratio: 86.7 } }],
    article: function () { return '<h2>전세가율이란?</h2><p>집값 대비 전세 보증금 비율이에요. 집에 이미 대출(근저당)이 있으면 그 금액도 더해서 봐야 해요. 이 비율이 높을수록 집값이 조금만 떨어져도 보증금을 다 돌려받지 못할 수 있어요(깡통전세).</p><p class="formula">전세가율 = (전세 보증금 + 선순위 채권) ÷ 매매 시세 × 100</p><h2>참고 기준</h2>' + tbl(['전세가율', '판단'], [['70% 미만', '비교적 안전'], ['70~80%', '주의'], ['80% 이상', '위험']]) + '<h2>전세보증보험 가입 기준</h2><p>HUG 전세보증금반환보증은 보증금이 주택가격의 일정 비율 이하여야 해요. 공시가격 기준이면 공시가격 × 140% × 90% = <strong>공시가격의 126%</strong>까지예요(2023년 5월~).</p><h2>계약 전 체크리스트</h2><ul><li>등기부등본(소유자·근저당) 확인 — 잔금일에 다시 확인</li><li>집주인 국세·지방세 완납 증명</li><li>전입신고 + 확정일자 즉시 받기</li></ul>'; },
    faqs: [
      { q: '매매 시세는 어디서 봐요?', a: '<p>국토교통부 실거래가 공개시스템에서 같은 단지·비슷한 면적의 최근 거래가를 확인하세요. 빌라는 시세가 불분명해 더 조심해야 해요.</p>' },
      { q: '근저당 채권최고액은 실제 대출보다 크던데요?', a: '<p>은행은 대출금의 120~130%를 채권최고액으로 잡아요. 보수적으로 채권최고액을 넣는 게 안전해요.</p>' },
      { q: '전세보증보험은 어디서 가입하나요?', a: '<p>주택도시보증공사(HUG), 한국주택금융공사(HF), SGI서울보증에서 가입할 수 있어요. 가입 요건과 한도가 기관마다 달라 계약 전에 미리 확인하는 게 안전해요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'real-housing-cost', cat: 'home', name: '한 달 실제 주거비 계산기',
    short: '월세·관리비·공과금·보증금 기회비용·대출이자·교통비까지 더한 진짜 주거비',
    desc: '월 주거비 계산기. 월세, 관리비, 전기·가스·수도 요금, 보증금 기회비용, 대출이자, 출퇴근 교통비를 더해 한 달 실제 주거비와 소득 대비 비율을 계산합니다.',
    lead: '월세만 보면 안 돼요. <strong>관리비·공과금·교통비</strong>까지 더한 진짜 주거비를 계산해요.',
    inputs: [{ id: 'rent', type: 'money', label: '월세', value: 500000, half: true }, { id: 'mt', type: 'money', label: '관리비', value: 100000, half: true },
      { id: 'util', type: 'money', label: '전기·가스·수도·인터넷', value: 80000, half: true }, { id: 'loan', type: 'money', label: '대출이자 (월)', value: 0, half: true },
      { id: 'dep', type: 'money', label: '보증금', value: 10000000, half: true }, { id: 'dr', type: 'number', label: '예금 금리 (기회비용)', unit: '%', value: 3, step: 0.1, half: true },
      { id: 'move', type: 'money', label: '출퇴근 교통비 (월)', value: 60000, half: true }, { id: 'income', type: 'money', label: '월 소득 (세후, 선택)', value: '', half: true }],
    run: function (v, H) {
      var nn = function (x) { return H.ok(x) ? Math.max(0, x) : 0; };
      var opp = nn(v.dep) * nn(v.dr) / 1200, tot = H.sum([nn(v.rent), nn(v.mt), nn(v.util), nn(v.loan), nn(v.move)]) + opp; if (!H.pos(tot)) return null;
      return {
        tone: H.pos(v.income) && tot / v.income > 0.3 ? 'bad' : 'ok', title: '한 달 실제 주거비', big: H.won(tot),
        text: H.pos(v.income) ? '소득의 <b>' + H.pct(tot / v.income) + '</b>' + (tot / v.income > 0.3 ? ' — 30%를 넘으면 부담이 큰 편이에요' : '') : '1년이면 <b>' + H.man(tot * 12) + '</b>',
        lines: [['월세 + 관리비', H.won(nn(v.rent) + nn(v.mt))], ['공과금', H.won(nn(v.util))], ['보증금 기회비용', H.won(opp)], ['대출이자', H.won(nn(v.loan))], ['교통비', H.won(nn(v.move))]],
        values: { total: Math.round(tot) }
      };
    },
    tests: [{ in: { rent: 500000, mt: 100000, util: 80000, loan: 0, dep: 10000000, dr: 3, move: 60000 }, out: { total: 765000 } }],
    article: function () { return '<h2>주거비에 들어가는 것</h2><ul><li>월세·관리비 (관리비에 포함된 항목 확인)</li><li>전기·가스·수도·인터넷 — 겨울 난방비가 커요</li><li>보증금 기회비용 — 보증금을 예금했으면 받을 이자</li><li>대출이자 — 전세·보증금 대출</li><li>교통비 — 싼 집이 멀면 교통비·시간이 늘어요</li></ul><p class="formula">실제 주거비 = 월세 + 관리비 + 공과금 + 대출이자 + 보증금 × 금리 ÷ 12 + 교통비</p><h2>예시</h2><p>월세 50만 + 관리비 10만 + 공과금 8만 + 기회비용 2.5만 + 교통비 6만 = <strong>76.5만 원</strong>이에요. 월세보다 50% 이상 많아요.</p><h2>적정 주거비</h2><p>흔히 소득의 30% 이하를 권장해요. 세후 250만 원이라면 75만 원 이하예요.</p>'; },
    faqs: [
      { q: '관리비에 뭐가 포함돼요?', a: '<p>원룸은 보통 공용 전기·청소·인터넷·수도가 포함되기도 해요. 계약 전에 포함 항목을 꼭 물어보세요.</p>' },
      { q: '청년 월세 지원이 있나요?', a: '<p>부모와 따로 사는 만 19~34세 무주택 청년에게 월 최대 20만 원씩 최대 24개월 주는 청년월세 지원이 있어요. 소득·재산 요건이 있고 정해진 모집 기간에 복지로에서 신청해요. 모집 일정은 복지로·지자체 공고를 확인하세요. 지자체별 청년 월세 지원도 따로 있어요.</p>' },
      { q: '전세가 나을까요?', a: '<p><a href="jeonse-vs-wolse.html">전세 vs 월세 비교 계산기</a>로 확인하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'jeonse-loan-interest', cat: 'home', name: '전세대출 이자 계산기',
    short: '전세자금대출 금액·금리로 월 이자와 계약기간 총이자, 다른 금리와 차이 계산',
    desc: '전세대출 이자 계산기. 전세자금대출 금액과 금리(만기일시상환)로 월 이자와 2년 계약기간 총이자를 계산하고, 버팀목 등 다른 금리와 비교해 얼마나 아끼는지 보여줍니다.',
    lead: '전세대출을 받으면 <strong>매달 이자가 얼마</strong>인지, 다른 대출과 비교하면 얼마나 차이 나는지 계산해요.',
    inputs: [{ id: 'amt', type: 'money', label: '대출 금액', value: 150000000 },
      { id: 'rate', type: 'number', label: '금리 (연)', unit: '%', value: 3.5, step: 0.01, half: true }, { id: 'months', type: 'number', label: '기간', unit: '개월', value: 24, half: true },
      { id: 'cmp', type: 'number', label: '비교할 금리 (예시값, 직접 입력)', unit: '%', value: 2.3, step: 0.01, hint: '정책대출(버팀목 등) 금리는 소득·보증금·우대 조건마다 달라요. 주택도시기금 누리집에서 내 금리를 확인해 넣으세요' }],
    run: function (v, H) {
      if (!H.pos(v.amt) || !H.ok(v.rate) || v.rate < 0) return null;
      var m = v.amt * v.rate / 1200, n = H.pos(v.months) ? Math.min(600, Math.round(v.months)) : 24, c = H.ok(v.cmp) && v.cmp >= 0 ? v.amt * v.cmp / 1200 : null;
      return {
        tone: 'ok', title: '월 이자 (만기일시상환)', big: H.won(m), text: n + '개월 총이자 <b>' + H.won(m * n) + '</b>',
        lines: c !== null ? [['비교 금리 ' + v.cmp + '% 월 이자', H.won(c)], ['월 차이', H.won(m - c)], [n + '개월 차이', H.won((m - c) * n), 'total']] : [],
        notes: ['전세대출은 보통 만기에 원금을 한 번에 갚고 매달 이자만 내요. 변동금리는 금리가 바뀌면 이자도 바뀌어요. 보증료(HF·HUG·SGI)가 따로 들 수 있어요.'],
        values: { monthly: Math.round(m), total: Math.round(m * n) }
      };
    },
    tests: [{ in: { amt: 150000000, rate: 3.5, months: 24, cmp: 2.3 }, out: { monthly: 437500, total: 10500000 } }],
    article: function () { return '<h2>전세대출 이자 계산</h2><p class="formula">월 이자 = 대출금 × 연 금리 ÷ 12</p><p>예: 1억 5천만 원, 연 3.5%면 월 437,500원, 2년이면 1,050만 원이에요.</p><h2>전세대출 종류</h2><ul><li><strong>버팀목 전세자금대출</strong>(주택도시기금): 무주택 세대주, 소득·자산 기준, 낮은 금리</li><li><strong>청년·신혼부부 전용 버팀목</strong>: 나이·혼인 요건에 따라 더 낮은 금리</li><li><strong>은행 전세대출</strong>(보증기관 보증): 소득 기준이 없거나 완화, 금리가 상대적으로 높음</li></ul><p>정책대출 금리는 소득·보증금·우대 조건에 따라 달라지고 수시로 바뀌어서, 이 계산기는 금리를 직접 넣게 했어요. 주택도시기금 누리집이나 은행에서 내 금리를 확인하세요(주택도시기금 ☎1566-9009).</p>'; },
    faqs: [
      { q: '전세대출 이자도 소득공제 되나요?', a: '<p>무주택 세대주 근로자는 주택임차차입금 원리금 상환액의 40%를 연 400만 원 한도로 소득공제 받을 수 있어요(요건 충족 시).</p>' },
      { q: '중간에 갚아도 되나요?', a: '<p>대부분 중도상환이 가능하고, 정책대출은 수수료가 없거나 낮아요. 은행 대출은 약관을 확인하세요.</p>' },
      { q: '전세와 월세 중 뭐가 나아요?', a: '<p>대출이자와 보증금 기회비용까지 넣어 <a href="jeonse-vs-wolse.html">전세 vs 월세 비교 계산기</a>로 비교해 보세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'first-home-acq-tax', cat: 'home', name: '생애최초 주택 취득세 계산기',
    short: '집값과 면적으로 1주택 취득세·지방교육세·농특세와 생애최초 감면(최대 200만 원) 계산',
    desc: '주택 취득세 계산기. 1주택 매매가와 전용면적을 넣으면 취득세(1~3%), 지방교육세, 농어촌특별세를 계산하고 생애최초 주택 구입 감면(최대 200만원)을 반영한 납부액을 보여줍니다.',
    lead: '집을 살 때 내는 <strong>취득세</strong>와 <strong>생애최초 감면</strong>을 계산해요.',
    inputs: [{ id: 'price', type: 'money', label: '매매가 (취득가액)', value: 500000000 },
      { id: 'big', type: 'seg', label: '전용면적', value: 'small', options: [['small', '85㎡ 이하'], ['big', '85㎡ 초과']] },
      { id: 'first', type: 'check', label: '생애최초 주택 구입 (본인·배우자 모두 집을 가진 적 없음)', value: true },
      { id: 'kind', type: 'select', label: '감면 한도 구분', value: 'normal', when: 'first=true', options: [['normal', '일반 (최대 200만 원)'], ['small', '소형주택: 아파트 아님·전용 60㎡ 이하·수도권 6억(그 외 3억) 이하 (최대 300만 원)'], ['decline', '인구감소지역 주택 (최대 300만 원)']] }],
    run: function (v, H) {
      if (!H.pos(v.price)) return null;
      var p = v.price, rate = p <= 6 * E8 ? 1 : p > 9 * E8 ? 3 : H.round(p / E8 * 2 / 3 - 3, 2);
      var acq = Math.floor(p * rate / 100 + 1e-6), edu = Math.floor(acq * 0.1 + 1e-6), farm = v.big === 'big' ? Math.floor(p * 0.002 + 1e-6) : 0;
      var capCut = v.kind === 'small' || v.kind === 'decline' ? 3000000 : 2000000, cut = v.first && p <= 12 * E8 ? Math.min(acq, capCut) : 0, tot = acq - cut + edu + farm;
      return {
        tone: 'ok', title: '낼 세금 합계', big: H.won(tot),
        lines: [['취득세 (' + rate + '%)', H.won(acq)], cut ? ['생애최초 감면', '−' + H.won(cut)] : null, ['지방교육세 (취득세의 10%)', H.won(edu)], ['농어촌특별세 (85㎡ 초과 0.2%)', H.won(farm)]],
        alerts: [v.first && p > 12 * E8 ? ['info', '생애최초 감면은 취득가액 12억 원 이하 주택만 받을 수 있어요.'] : null],
        notes: ['1세대 1주택(무주택자가 1채 구입) 기준이에요. 다주택·조정대상지역·법인은 세율이 크게 달라요. 생애최초 감면은 3개월 안에 전입하고 3년 이상 실거주해야 유지돼요. 생애최초 감면은 2028년 12월 31일까지 취득하는 주택에 적용돼요(지방세특례제한법 제36조의3). 감면은 취득세에만 적용하고 지방교육세는 감면 전 취득세 기준으로 계산했어요.'],
        values: { total: tot, acq: acq }
      };
    },
    tests: [{ in: { price: 500000000, big: 'small', first: true }, out: { total: 3500000 } }, { in: { price: 500000000, big: 'small', first: false }, out: { total: 5500000 } }, { in: { price: 750000000, big: 'small', first: false }, out: { acq: 15000000, total: 16500000 } }, { in: { price: 1000000000, big: 'big', first: true }, out: { total: 33000000 + 2000000 - 2000000 } },
      { in: { price: 200000000, big: 'small', first: true, kind: 'small' }, out: { acq: 2000000, total: 200000 } }, { in: { price: 400000000, big: 'small', first: true, kind: 'decline' }, out: { total: 1400000 } }],
    article: function () { return '<h2>1주택 취득세율</h2>' + tbl(['취득가액', '취득세', '지방교육세', '농특세 (85㎡ 초과)'], [['6억 원 이하', '1%', '0.1%', '0.2%'], ['6억~9억 원', '1.01~2.99% (구간 비례)', '취득세의 10%', '0.2%'], ['9억 원 초과', '3%', '0.3%', '0.2%']]) + '<p class="formula">6억~9억 원 세율(%) = 취득가액(억 원) × 2/3 − 3</p><h2>생애최초 주택 감면</h2><p>본인과 배우자 모두 주택을 가진 적이 없고, 취득가액 12억 원 이하 주택을 사면 취득세를 <strong>최대 200만 원</strong> 감면해 줘요(소득 기준 없음). 아파트가 아닌 전용 60㎡ 이하 소형주택(수도권 6억·그 외 3억 원 이하)과 인구감소지역 주택은 <strong>최대 300만 원</strong>까지 감면돼요. 2028년 12월 31일까지 취득한 주택이 대상이에요.</p><h2>예시</h2><p>5억 원 아파트(85㎡ 이하) 생애최초: 취득세 500만 원 − 감면 200만 원 + 지방교육세 50만 원 = <strong>350만 원</strong>.</p>'; },
    faqs: [
      { q: '취득세는 언제 내요?', a: '<p>잔금일(취득일)로부터 60일 안에 신고·납부해야 해요. 보통 법무사가 등기할 때 함께 처리해요.</p>' },
      { q: '분양권·오피스텔도 같나요?', a: '<p>주거용 오피스텔은 취득 당시 주택이 아니라 4.6%(지방교육세·농특세 포함)가 적용돼요.</p>' },
      { q: '생애최초 감면을 받았는데 나중에 추징될 수 있나요?', a: '<p>취득일부터 3개월 안에 전입하지 않거나, 3년 안에 팔거나 임대하는 등 실거주 요건을 어기면 감면받은 세금이 추징돼요.</p>' }
    ]
  }
  ];
  if (isNode) module.exports = list; else root.Engine.register(list);
})(this);
