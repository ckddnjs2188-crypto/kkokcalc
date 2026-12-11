/* 자동차·교통 계산기 */
(function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  function tbl(head, rows) { return '<div class="table-scroll"><table><thead><tr>' + head.map(function (h, i) { return '<th' + (i ? ' class="num"' : '') + '>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td' + (i ? ' class="num"' : '') + '>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; }
  /** 비영업용 승용차 자동차세 (교육세 포함, 연세액) */
  function carTax(H, kind, cc, age) {
    var base = kind === 'ev' ? 100000 : Math.round(cc * (cc <= 1000 ? 80 : cc <= 1600 ? 140 : 200));
    var cut = kind === 'ev' ? 0 : Math.min(0.5, Math.max(0, age - 2) * 0.05), tax = H.floor10(base * (1 - cut));
    return { tax: tax, edu: H.floor10(tax * 0.3), cut: cut };
  }
  var list = [
  /* ---------------------------------------------------------------- */
  {
    slug: 'car-monthly-cost', cat: 'car', name: '자동차 한 달 유지비 계산기',
    short: '기름값·보험료·자동차세·정비·주차비·할부금을 더해 차 한 대 월 유지비 계산',
    desc: '자동차 유지비 계산기. 월 주행거리와 연비로 기름값을 구하고 보험료, 자동차세, 정비·소모품, 주차비, 할부금을 더해 한 달·1년 자동차 유지비와 1km당 비용을 계산합니다.',
    lead: '차 한 대를 굴리는 데 <strong>한 달에 진짜 얼마</strong>가 드는지 계산해요.',
    inputs: [{ id: 'km', type: 'number', label: '월 주행거리', unit: 'km', value: 1000, half: true }, { id: 'eff', type: 'number', label: '연비', unit: 'km/L', value: 12, step: 0.1, half: true },
      { id: 'oil', type: 'money', label: '기름값 (1L)', value: 1700, half: true }, { id: 'ins', type: 'money', label: '자동차보험 (연)', value: 1200000, half: true },
      { id: 'tax', type: 'money', label: '자동차세 (연)', value: 500000, half: true }, { id: 'mnt', type: 'money', label: '정비·소모품 (월)', value: 50000, half: true },
      { id: 'park', type: 'money', label: '주차·통행료 (월)', value: 100000, half: true }, { id: 'loan', type: 'money', label: '할부금 (월)', value: 0, half: true }],
    run: function (v, H) {
      var fuel = H.pos(v.eff) ? (v.km || 0) / v.eff * (v.oil || 0) : 0, tot = fuel + (v.ins || 0) / 12 + (v.tax || 0) / 12 + H.sum([v.mnt, v.park, v.loan]);
      if (!H.pos(tot)) return null;
      return {
        tone: 'ok', title: '한 달 유지비', big: H.won(tot), text: '1년 <b>' + H.man(tot * 12) + '</b>' + (H.pos(v.km) ? ' · 1km당 <b>' + H.won(tot / v.km) + '</b>' : ''),
        lines: [['기름값', H.won(fuel)], ['보험료 (월 환산)', H.won((v.ins || 0) / 12)], ['자동차세 (월 환산)', H.won((v.tax || 0) / 12)], ['정비·소모품', H.won(v.mnt || 0)], ['주차·통행료', H.won(v.park || 0)], ['할부금', H.won(v.loan || 0)]],
        notes: ['차값이 해마다 떨어지는 감가상각은 빠져 있어요 → <a href="used-car-depreciation.html">중고차 감가 계산기</a>. 자동차세는 <a href="car-tax-prepay.html">자동차세 계산기</a>로 확인하세요.'],
        values: { total: Math.round(tot) }
      };
    },
    tests: [{ in: { km: 1000, eff: 12, oil: 1700, ins: 1200000, tax: 500000, mnt: 50000, park: 100000, loan: 0 }, out: { total: 433333 } }],
    article: function () { return '<h2>자동차 유지비 항목</h2><ul><li><strong>연료비</strong>: 주행거리 ÷ 연비 × 기름값</li><li><strong>보험료</strong>: 나이·경력·차종에 따라 연 50만~200만 원 이상</li><li><strong>자동차세</strong>: 배기량 기준, 연 2회(6월·12월) 또는 연납</li><li><strong>정비·소모품</strong>: 엔진오일, 타이어, 브레이크 패드 등</li><li><strong>주차·통행료</strong>, <strong>할부금</strong></li></ul><h2>예시</h2><p>월 1,000km, 연비 12, 1,700원이면 기름값 약 14.2만 원. 보험 월 10만, 세금 월 4.2만, 정비 5만, 주차 10만 원을 더하면 <strong>월 약 43만 원</strong>이에요.</p><h2>차가 꼭 필요할까?</h2><p>대중교통·카셰어링 비용과 비교해 보세요. 출퇴근을 대중교통으로 하면 <a href="transit-refund.html">K-패스 환급</a>도 받을 수 있어요.</p>'; },
    faqs: [
      { q: '정비비는 얼마로 잡아야 해요?', a: '<p>신차는 월 2~3만 원, 5년 이상 된 차는 타이어·배터리 교체 등으로 월 5~10만 원 정도로 잡는 게 안전해요.</p>' },
      { q: '보험료를 줄이려면?', a: '<p>운전자 범위 한정, 마일리지 특약, 블랙박스 할인 등을 확인하세요.</p>' },
      { q: '전기차로 바꾸면 얼마나 아껴요?', a: '<p><a href="ev-vs-gas.html">전기차 vs 내연기관 비교 계산기</a>를 이용하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'ev-vs-gas', cat: 'car', name: '전기차 vs 내연기관차 비용 비교',
    short: '연간 주행거리로 연료비·충전비·자동차세를 비교하고 차값 차이 회수 기간 계산',
    desc: '전기차 내연기관 비교 계산기. 연간 주행거리, 연비와 기름값, 전비와 충전 요금, 자동차세(전기차 13만원), 보조금 반영 후 차값 차이를 넣어 1년 절약액과 차값 차이 회수 기간을 계산합니다.',
    lead: '전기차가 <strong>1년에 얼마나 아끼는지</strong>, 더 비싼 차값을 <strong>몇 년 만에 회수</strong>하는지 계산해요.',
    inputs: [{ id: 'km', type: 'number', label: '1년 주행거리', unit: 'km', value: 15000 },
      { id: 'eff', type: 'number', label: '내연기관 연비', unit: 'km/L', value: 12, step: 0.1, half: true }, { id: 'oil', type: 'money', label: '기름값 (1L)', value: 1700, half: true },
      { id: 'ee', type: 'number', label: '전기차 전비', unit: 'km/kWh', value: 5, step: 0.1, half: true }, { id: 'kwh', type: 'money', label: '충전 요금 (1kWh)', value: 300, half: true, hint: '집 완속은 더 싸고 급속은 더 비싸요' },
      { id: 'gtax', type: 'money', label: '내연기관 자동차세 (연)', value: 520000, half: true }, { id: 'diff', type: 'money', label: '차값 차이 (보조금 반영 후)', value: 10000000, half: true }],
    run: function (v, H) {
      if (!H.pos(v.km, v.eff, v.ee)) return null;
      var g = v.km / v.eff * (v.oil || 0), e = v.km / v.ee * (v.kwh || 0), save = g - e + (v.gtax || 0) - 130000, pay = save > 0 && H.pos(v.diff) ? v.diff / save : 0;
      return {
        tone: save > 0 ? 'ok' : 'bad', title: '전기차로 1년 아끼는 돈', big: H.won(save), text: pay ? '차값 차이 회수까지 약 <b>' + H.round(pay, 1) + '년</b>' : '',
        groups: [{ title: '내연기관', big: H.won(g + (v.gtax || 0)), lines: [['연료비', H.won(g)], ['자동차세', H.won(v.gtax || 0)]] }, { title: '전기차', big: H.won(e + 130000), lines: [['충전비', H.won(e)], ['자동차세', H.won(130000)]] }],
        notes: ['보험료는 전기차가 조금 비싼 경우가 많고, 배터리 보증기간 이후 교체 비용과 중고 시세도 고려하세요. 충전 요금은 충전기·요금제·시간대마다 달라요.'],
        values: { save: Math.round(save), pay: H.round(pay, 2) }
      };
    },
    tests: [{ in: { km: 15000, eff: 12, oil: 1700, ee: 5, kwh: 300, gtax: 520000, diff: 10000000 }, out: { save: 1615000, pay: 6.19 } }],
    article: function () { return '<h2>비교 방법</h2><p class="formula">내연기관 연료비 = 주행거리 ÷ 연비 × 기름값<br>전기차 충전비 = 주행거리 ÷ 전비 × kWh당 요금<br>회수 기간 = 차값 차이 ÷ 1년 절약액</p><h2>예시</h2><p>연 1.5만 km: 휘발유(12km/L, 1,700원) 212.5만 원 vs 전기(5km/kWh, 300원) 90만 원. 자동차세도 52만 원 vs 13만 원이라 1년에 약 <strong>161.5만 원</strong>을 아껴요. 차값이 1,000만 원 비싸면 약 6.2년 걸려 회수해요.</p><h2>전기차 자동차세</h2><p>전기차는 배기량이 없어 정액 10만 원(+지방교육세 3만 원) = 연 13만 원이에요.</p><h2>주행거리가 짧으면?</h2><p>1년 1만 km 이하로 적게 타면 연료비 차이가 작아 회수 기간이 길어져요.</p>'; },
    faqs: [
      { q: '전기차 보조금은 얼마예요?', a: '<p>국비 + 지자체 보조금으로 차종·지역마다 다르고 해마다 바뀌어요. 무공해차 통합누리집에서 확인하세요.</p>' },
      { q: '급속 충전만 하면요?', a: '<p>급속 충전 요금(kWh당 300~400원대)을 넣으면 절약액이 줄어요. 집 완속 충전이 가능하면 가장 유리해요.</p>' },
      { q: '하이브리드랑 비교하려면?', a: '<p>내연기관 연비 칸에 하이브리드 연비(예: 18km/L)를 넣고 차값 차이를 바꿔 넣으세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'rent-vs-installment-lease', cat: 'car', name: '장기렌트 vs 할부 vs 리스 비교',
    short: '같은 차를 몇 년 탈 때 할부 구매·장기렌트·리스 총비용을 한 번에 비교',
    desc: '장기렌트 리스 할부 비교 계산기. 차값, 할부 금리, 기간, 렌트·리스 월 납입금, 보험료·자동차세, 기간 종료 후 중고 시세를 넣어 할부·장기렌트·운용리스 총비용을 비교합니다.',
    lead: '같은 차를 탈 때 <strong>할부·장기렌트·리스</strong> 중 무엇이 총비용이 적은지 비교해요.',
    inputs: [{ id: 'price', type: 'money', label: '차값', value: 30000000, half: true }, { id: 'yrs', type: 'number', label: '이용 기간', unit: '년', value: 4, half: true },
      { type: 'html', html: '<h3 class="sub-h">할부 구매</h3>' },
      { id: 'down', type: 'money', label: '선수금', value: 0, half: true }, { id: 'rate', type: 'number', label: '할부 금리', unit: '%', value: 5, step: 0.1, half: true },
      { id: 'ins', type: 'money', label: '보험료 (연)', value: 1000000, half: true }, { id: 'tax', type: 'money', label: '자동차세 (연)', value: 520000, half: true },
      { id: 'resale', type: 'number', label: '기간 끝 중고 시세 (차값 대비)', unit: '%', value: 50 },
      { type: 'html', html: '<h3 class="sub-h">장기렌트 · 리스</h3>' },
      { id: 'rent', type: 'money', label: '장기렌트 월 대여료 (보험·세금 포함)', value: 600000 },
      { id: 'lease', type: 'money', label: '리스 월 납입금 (보험 별도)', value: 450000 }],
    run: function (v, H) {
      if (!H.pos(v.price, v.yrs)) return null;
      var n = Math.round(v.yrs * 12), loan = Math.max(0, v.price - (v.down || 0)), m = loan ? H.pmt(loan, (v.rate || 0) / 100, n) : 0;
      var keep = ((v.ins || 0) + (v.tax || 0)) * v.yrs, resale = v.price * (v.resale || 0) / 100;
      var buy = (v.down || 0) + m * n + keep - resale, rent = (v.rent || 0) * n, lease = (v.lease || 0) * n + (v.ins || 0) * v.yrs;
      var arr = [['할부 구매', buy], ['장기렌트', rent], ['리스 (반납)', lease]].sort(function (a, b) { return a[1] - b[1]; });
      return {
        tone: 'ok', title: v.yrs + '년 총비용 비교', big: arr[0][0] + ' 가장 저렴', text: '다음 순위보다 <b>' + H.won(arr[1][1] - arr[0][1]) + '</b> 적어요',
        lines: [['할부 구매 (중고로 팔면)', H.won(buy)], ['└ 월 할부금', H.won(m)], ['장기렌트', H.won(rent)], ['리스 (기간 끝 반납, 보험 포함)', H.won(lease)]],
        notes: ['할부는 기간이 끝나도 차가 내 것이라 중고 시세만큼 비용이 줄어요. 렌트는 보험·세금이 포함되고 사고 이력·보험 경력 관리가 달라요. 리스·렌트 계약의 주행거리 제한, 중도해지 위약금, 보증금도 확인하세요.'],
        values: { buy: Math.round(buy), rent: rent, lease: lease }
      };
    },
    tests: [{ in: { price: 30000000, yrs: 4, down: 0, rate: 5, ins: 1000000, tax: 520000, resale: 50, rent: 600000, lease: 450000 }, out: { buy: 24242183, rent: 28800000, lease: 25600000 } }],
    article: function () { return '<h2>세 가지 방식 차이</h2>' + tbl(['', '할부', '장기렌트', '운용리스'], [['차 소유', '내 차', '렌터카 회사', '리스사'], ['번호판', '일반', '"하·허·호"', '일반'], ['보험·세금', '내가 따로', '대여료에 포함', '세금 포함, 보험 별도가 많음'], ['기간 끝', '내 차로 계속', '반납·인수', '반납·인수']]) + '<h2>계산 방법</h2><p class="formula">할부 총비용 = 선수금 + 할부금 합계 + 보험·세금 − 중고 시세<br>렌트 총비용 = 월 대여료 × 개월<br>리스 총비용 = 월 납입금 × 개월 + 보험료</p><h2>예시</h2><p>3,000만 원 차를 4년: 할부(5%) 약 2,424만 원(중고 50% 회수), 렌트 2,880만 원, 리스 2,560만 원이에요. 오래 탈수록 할부 구매가 유리해지는 경우가 많아요.</p>'; },
    faqs: [
      { q: '사업자는 렌트·리스가 유리한가요?', a: '<p>사업용으로 쓰면 대여료·리스료를 경비로 처리할 수 있어요(업무용 승용차 비용 한도 있음). 세무 상담을 받아보세요.</p>' },
      { q: '사회초년생은 렌트가 나은가요?', a: '<p>보험료가 비싼 초보 운전자는 보험료가 포함된 렌트가 싸 보일 수 있어요. 다만 렌트는 내 보험 경력이 쌓이지 않아요.</p>' },
      { q: '유지비 전체를 보고 싶어요', a: '<p><a href="car-monthly-cost.html">자동차 한 달 유지비 계산기</a>를 이용하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'highway-trip-cost', cat: 'car', name: '자동차 여행 경비 계산기 (기름값·통행료)',
    short: '거리·연비·기름값·통행료·주차비로 왕복 자동차 여행 경비와 1인당 비용, 기차와 비교',
    desc: '고속도로 여행 경비 계산기. 편도 거리, 연비, 기름값, 편도 통행료, 주차비, 인원을 넣어 왕복 자동차 여행 경비와 1인당 비용을 계산하고 KTX 등 대중교통 요금과 비교합니다.',
    lead: '차로 여행 가면 <strong>왕복 얼마</strong>가 드는지, <strong>기차보다 싼지</strong> 계산해요.',
    inputs: [{ id: 'km', type: 'number', label: '편도 거리', unit: 'km', value: 300, half: true }, { id: 'eff', type: 'number', label: '연비', unit: 'km/L', value: 12, step: 0.1, half: true },
      { id: 'oil', type: 'money', label: '기름값 (1L)', value: 1700, half: true }, { id: 'toll', type: 'money', label: '편도 통행료', value: 15000, half: true, hint: '한국도로공사 통행료 조회' },
      { id: 'park', type: 'money', label: '주차비 (전체)', value: 20000, half: true }, { id: 'ppl', type: 'number', label: '인원', unit: '명', value: 3, min: 1, half: true },
      { id: 'train', type: 'money', label: '비교: 기차 편도 1인 요금 (선택)', value: 50000 }],
    run: function (v, H) {
      if (!H.pos(v.km, v.eff)) return null;
      var fuel = v.km * 2 / v.eff * (v.oil || 0), tot = fuel + (v.toll || 0) * 2 + (v.park || 0), p = Math.max(1, v.ppl || 1), tr = H.pos(v.train) ? v.train * 2 * p : 0;
      return {
        tone: 'ok', title: '왕복 자동차 경비', big: H.won(tot), text: '1인당 <b>' + H.won(tot / p) + '</b>' + (tr ? ' · 기차 왕복 ' + p + '명 <b>' + H.won(tr) + '</b> → ' + (tot < tr ? '차가 ' + H.won(tr - tot) + ' 저렴' : '기차가 ' + H.won(tot - tr) + ' 저렴') : ''),
        lines: [['기름값 (왕복 ' + v.km * 2 + 'km)', H.won(fuel)], ['통행료 (왕복)', H.won((v.toll || 0) * 2)], ['주차비', H.won(v.park || 0)]],
        notes: ['명절 통행료 면제, 경차·전기차 통행료 할인이 있으면 줄여서 넣으세요. 운전 피로와 시간도 함께 생각하세요.'],
        values: { total: Math.round(tot), per: Math.round(tot / p) }
      };
    },
    tests: [{ in: { km: 300, eff: 12, oil: 1700, toll: 15000, park: 20000, ppl: 3, train: 50000 }, out: { total: 135000, per: 45000 } }],
    article: function () { return '<h2>계산 방법</h2><p class="formula">기름값 = 편도 거리 × 2 ÷ 연비 × 기름값<br>총 경비 = 기름값 + 통행료 × 2 + 주차비<br>1인당 = 총 경비 ÷ 인원</p><h2>예시</h2><p>편도 300km, 연비 12, 1,700원이면 기름값 8.5만 원, 통행료 왕복 3만, 주차 2만 원 → <strong>13.5만 원</strong>, 3명이면 1인당 4.5만 원이에요. 기차 편도 5만 원이면 3명 왕복 30만 원이라 차가 훨씬 싸요.</p><h2>통행료 할인</h2><ul><li>경차 50%, 전기·수소차 할인(기간 한정)</li><li>출퇴근 시간대 할인(일부 구간)</li><li>설·추석 연휴 기간 면제(시행 시)</li></ul>'; },
    faqs: [
      { q: '통행료는 어디서 확인해요?', a: '<p>한국도로공사 고속도로 통행료 조회나 지도 앱 길찾기에서 출발·도착 요금소를 넣으면 나와요.</p>' },
      { q: '실제 연비는 공인 연비보다 낮나요?', a: '<p>고속도로는 공인 연비와 비슷하거나 높지만, 막히면 크게 떨어져요. 계기판 평균 연비를 넣으면 정확해요.</p>' },
      { q: '평소 차 유지비도 궁금해요', a: '<p><a href="car-monthly-cost.html">자동차 한 달 유지비 계산기</a>를 이용하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'car-tax-prepay', cat: 'car', name: '자동차세 연납 할인 계산기',
    short: '배기량·차령으로 1년 자동차세를 구하고 1·3·6·9월 연납 할인액 계산',
    desc: '자동차세 계산기. 비영업용 승용차 배기량(cc당 80·140·200원), 지방교육세 30%, 차령 경감(3년차부터 5%씩, 최대 50%)으로 연 자동차세를 계산하고, 1월·3월·6월·9월 연납 신청 시 할인액을 계산합니다. 전기차 13만원.',
    lead: '내 차 <strong>자동차세</strong>와 <strong>연납하면 얼마 아끼는지</strong> 계산해요.',
    inputs: [{ id: 'year', type: 'year' }, { id: 'kind', type: 'seg', label: '차 종류', value: 'gas', options: [['gas', '휘발유·경유·하이브리드'], ['ev', '전기·수소차']] },
      { id: 'cc', type: 'number', label: '배기량', unit: 'cc', value: 1998, when: 'kind=gas', half: true }, { id: 'reg', type: 'number', label: '최초 등록 연도', unit: '년', value: 2026, min: 1990, max: 2100, when: 'kind=gas', half: true },
      { id: 'mon', type: 'select', label: '연납 신청 달', value: 1, options: [[1, '1월 (가장 많이 할인)'], [3, '3월'], [6, '6월'], [9, '9월']] }],
    run: function (v, H) {
      var y = +v.year, age = v.kind === 'ev' ? 1 : y - (v.reg || y) + 1; if (v.kind === 'gas' && !H.pos(v.cc)) return null;
      var t = carTax(H, v.kind, v.cc || 0, age), annual = t.tax + t.edu, C = H.ext.carTax, rate = C.prepayDiscountByYear[y] || C.prepayDiscountByYear[H.Y1];
      var leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0, yd = leap ? 366 : 365, days = { 1: 334 + (leap ? 1 : 0), 3: 275, 6: 184, 9: 92 }[+v.mon], disc = H.floor10(annual * rate * days / yd);
      return {
        tone: 'ok', title: y + '년 자동차세 (교육세 포함)', big: H.won(annual), text: (+v.mon) + '월 연납하면 <b>' + H.won(disc) + '</b> 할인 → <b>' + H.won(annual - disc) + '</b>',
        lines: [['자동차세', H.won(t.tax)], ['지방교육세 (30%)', H.won(t.edu)], v.kind === 'gas' ? ['차령 ' + age + '년차 경감', H.pct(t.cut, 0)] : null, ['6월분 / 12월분 (나눠 낼 때)', H.won(annual / 2) + ' 씩']],
        alerts: [C.prepayConfirmed[y] === false ? ['info', y + '년 연납 할인율은 확정 전이라 ' + H.pct(rate, 0) + '로 계산했어요.'] : null],
        notes: ['연납 할인은 신청 달 다음 기간부터 12월 31일까지 일수에 할인율을 곱해 계산해요(' + (+v.mon) + '월 신청 시 실제 약 ' + H.pct(rate * days / yd, 2) + '). 위택스·지자체에서 신청해요. 다음 해부터는 신청 없이 1월에 자동 고지돼요.'],
        values: { annual: annual, disc: disc }
      };
    },
    tests: [{ in: { year: 2026, kind: 'gas', cc: 1998, reg: 2026, mon: '1' }, out: { annual: 519480, disc: 23760 } }, { in: { year: 2026, kind: 'gas', cc: 1998, reg: 2020, mon: '1' }, out: { annual: 389610 } }, { in: { year: 2026, kind: 'ev', mon: '1' }, out: { annual: 130000 } }, { in: { year: 2026, kind: 'gas', cc: 998, reg: 2010, mon: '1' }, out: { annual: 51890 } }],
    article: function () { return '<h2>비영업용 승용차 자동차세</h2>' + tbl(['배기량', 'cc당 세액'], [['1,000cc 이하', '80원'], ['1,600cc 이하', '140원'], ['1,600cc 초과', '200원'], ['전기·수소차', '정액 10만 원']]) + '<p>여기에 <strong>지방교육세 30%</strong>가 붙어요. 차를 산 지 3년차부터 해마다 5%씩, 최대 50%(12년차)까지 줄어요.</p><p class="formula">자동차세 = 배기량 × cc당 세액 × (1 − 차령 경감률) × 1.3</p><h2>연납 할인</h2><p>1년 치를 미리 내면 할인해 줘요. 할인율 5%는 신청 달 이후 남은 기간에만 적용돼서 1월 신청이 가장 많이 할인돼요(실질 약 4.6%).</p><h2>예시</h2><p>2,000cc 신차(1,998cc): 399,600원 + 교육세 119,880원 = 연 519,480원. 1월 연납하면 약 23,760원 할인돼요.</p>'; },
    faqs: [
      { q: '연납 신청은 어디서 하나요?', a: '<p>위택스(서울은 이택스), 지자체 세무과, ARS로 신청할 수 있어요. 한 번 신청하면 다음 해부터 1월에 연납 고지서가 와요.</p>' },
      { q: '연납 후 차를 팔면요?', a: '<p>판 날 이후 기간의 세금은 일할 계산해 돌려받아요(환급 신청).</p>' },
      { q: '경차는 얼마예요?', a: '<p>1,000cc 이하라 cc당 80원이에요. 998cc 신차면 연 약 10.4만 원(교육세 포함)이에요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'used-car-depreciation', cat: 'car', name: '중고차 감가 계산기',
    short: '신차 가격과 연식으로 해마다 떨어지는 차값(감가)과 예상 중고 시세 계산',
    desc: '중고차 감가상각 계산기. 신차 가격, 경과 연수, 첫해 감가율과 이후 연 감가율을 넣어 예상 중고 시세와 지금까지 떨어진 금액, 1년 평균 감가액을 계산합니다.',
    lead: '내 차가 <strong>지금 얼마쯤</strong>인지, <strong>1년에 얼마씩</strong> 값이 떨어지는지 계산해요.',
    inputs: [{ id: 'price', type: 'money', label: '신차 가격', value: 30000000 }, { id: 'yrs', type: 'number', label: '경과 연수', unit: '년', value: 5, max: 20 },
      { id: 'd1', type: 'number', label: '첫해 감가율', unit: '%', value: 20, half: true }, { id: 'd2', type: 'number', label: '이후 연 감가율', unit: '%', value: 10, half: true }],
    run: function (v, H) {
      if (!H.pos(v.price) || !H.ok(v.yrs)) return null;
      var n = Math.max(0, Math.round(v.yrs)), val = n ? v.price * (1 - (v.d1 || 0) / 100) * Math.pow(1 - (v.d2 || 0) / 100, n - 1) : v.price;
      var rows = []; for (var i = 1; i <= Math.min(n, 10); i++) rows.push([i + '년 후', H.won(v.price * (1 - (v.d1 || 0) / 100) * Math.pow(1 - (v.d2 || 0) / 100, i - 1))]);
      return {
        tone: 'ok', title: n + '년 후 예상 시세', big: H.won(val), text: '신차 대비 <b>' + H.pct(val / v.price) + '</b> · 1년 평균 <b>' + H.won(n ? (v.price - val) / n : 0) + '</b>씩 떨어졌어요',
        lines: rows,
        notes: ['인기 차종·색상·주행거리·사고 이력에 따라 실제 시세는 크게 달라요. 정확한 시세는 중고차 시세 조회 서비스나 매입 견적으로 확인하세요.'],
        values: { value: Math.round(val) }
      };
    },
    tests: [{ in: { price: 30000000, yrs: 5, d1: 20, d2: 10 }, out: { value: 15746400 } }],
    article: function () { return '<h2>자동차 감가 패턴</h2><p>새 차는 출고하자마자 가치가 크게 떨어지고(첫해 15~25%), 그 뒤로는 해마다 약 10% 안팎씩 떨어지는 게 일반적이에요.</p><p class="formula">n년 후 시세 = 신차 가격 × (1 − 첫해 감가율) × (1 − 연 감가율)<sup>n−1</sup></p><h2>예시</h2><p>3,000만 원 신차: 1년 후 2,400만, 3년 후 약 1,944만, 5년 후 약 <strong>1,575만 원</strong>이에요. 5년 동안 1년에 약 285만 원씩 떨어진 셈이에요.</p><h2>감가가 적은 차</h2><ul><li>수요가 많은 인기 차종·무난한 색상</li><li>주행거리가 짧고 무사고</li><li>정기 점검 이력이 있는 차</li></ul>'; },
    faqs: [
      { q: '감가도 유지비인가요?', a: '<p>현금이 나가지는 않지만 팔 때 손해로 돌아오는 비용이에요. 월 유지비에 감가를 더하면 차의 진짜 비용이 보여요.</p>' },
      { q: '전기차 감가는 더 큰가요?', a: '<p>배터리 상태와 신차 보조금·가격 인하 영향으로 감가가 큰 편이었어요. 차종마다 차이가 커요.</p>' },
      { q: '할부·렌트와 비교하려면?', a: '<p><a href="rent-vs-installment-lease.html">장기렌트 vs 할부 vs 리스 비교</a>에서 중고 시세를 넣어 비교하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'transit-refund', cat: 'car', name: 'K-패스 교통비 환급 계산기',
    short: '월 대중교통 이용 횟수·평균 요금·대상(일반·청년·저소득)으로 K-패스 환급액 계산',
    desc: 'K-패스 환급 계산기. 한 달 대중교통 이용 횟수(15~60회), 평균 요금, 대상(일반 20%, 청년 30%, 저소득 53.3%)을 넣어 매달 돌려받는 교통비와 1년 환급액을 계산합니다.',
    lead: '대중교통을 타면 <strong>K-패스로 매달 얼마를 돌려받는지</strong> 계산해요.',
    inputs: [{ id: 'n', type: 'number', label: '한 달 이용 횟수', unit: '회', value: 44, half: true }, { id: 'fare', type: 'money', label: '평균 요금 (1회)', value: 1550, half: true },
      { id: 'who', type: 'select', label: '대상', value: 30, options: [[20, '일반 (20%)'], [30, '청년 만 19~34세 (30%)'], [53.3, '저소득층 (53.3%)']] }],
    run: function (v, H) {
      if (!H.ok(v.n) || !H.pos(v.fare)) return null;
      var used = v.n < 15 ? 0 : Math.min(60, v.n), ref = Math.round(used * v.fare * (+v.who) / 100);
      return {
        tone: used ? 'ok' : 'bad', title: '한 달 환급액', big: H.won(ref), text: used ? '1년 <b>' + H.won(ref * 12) + '</b> · 실제 교통비 <b>' + H.won(v.n * v.fare - ref) + '</b>' : '<b>월 15회 이상</b> 타야 환급돼요.',
        lines: [['환급 대상 횟수 (15~60회)', used + '회'], ['한 달 교통비', H.won(v.n * v.fare)], ['환급률', (+v.who) + '%']],
        notes: ['K-패스는 월 15회 이상 이용 시 최대 60회까지 이용 요금의 일정 비율을 다음 달에 돌려줘요. 다자녀·어르신 등 추가 대상과 지자체별 추가 혜택(경기 The 경기패스·인천 I-패스 등), 2026년 정액형 도입 등 세부 기준은 K-패스 누리집에서 확인하세요. 서울은 기후동행카드(정액권)와 비교해 보세요.'],
        values: { refund: ref }
      };
    },
    tests: [{ in: { n: 44, fare: 1550, who: '30' }, out: { refund: 20460 } }, { in: { n: 10, fare: 1550, who: '20' }, out: { refund: 0 } }, { in: { n: 80, fare: 1500, who: '20' }, out: { refund: 18000 } }],
    article: function () { return '<h2>K-패스란?</h2><p>버스·지하철·광역버스 등 대중교통을 <strong>한 달 15회 이상</strong> 타면 이용 요금의 일부를 다음 달에 돌려주는 교통카드예요(최대 월 60회).</p>' + tbl(['대상', '환급률'], [['일반', '20%'], ['청년 (만 19~34세)', '30%'], ['저소득층', '53.3%']]) + '<p class="formula">환급액 = 이용 요금 합계(15~60회) × 환급률</p><h2>예시</h2><p>청년이 1,550원 요금으로 한 달 44회(출퇴근 22일) 타면 68,200원 중 30%인 <strong>20,460원</strong>을 돌려받아요. 1년이면 약 24.5만 원이에요.</p><h2>신청 방법</h2><p>K-패스 카드(카드사 발급)를 만들고 K-패스 누리집·앱에서 회원가입·카드 등록을 해야 환급돼요.</p>'; },
    faqs: [
      { q: '기후동행카드와 뭐가 나아요?', a: '<p>서울 안에서 많이 타면 정액권인 기후동행카드가, 경기·인천을 오가거나 적게 타면 K-패스가 유리한 경우가 많아요. 내 월 교통비로 비교하세요.</p>' },
      { q: '환급은 언제 들어와요?', a: '<p>이용한 다음 달에 카드 결제 금액 차감(체크카드는 계좌 입금 등) 방식으로 돌려받아요. 카드사마다 달라요.</p>' },
      { q: '자동차랑 비교하면요?', a: '<p><a href="car-monthly-cost.html">자동차 한 달 유지비 계산기</a>로 차를 굴리는 비용과 비교해 보세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'speeding-fine', cat: 'car', name: '과속 과태료·범칙금·벌점 계산기',
    short: '제한속도와 내 속도로 승용차 과속 과태료(카메라)·범칙금(현장 단속)·벌점 계산, 어린이보호구역 포함',
    desc: '과속 과태료 계산기. 제한속도와 주행 속도를 넣으면 승용차 기준 무인카메라 과태료, 현장 단속 범칙금, 벌점을 도로교통법 기준으로 계산합니다. 어린이보호구역(오전 8시~오후 8시) 가중도 반영합니다.',
    lead: '과속 단속에 걸렸다면 <strong>과태료·범칙금·벌점</strong>이 얼마인지 계산해요.',
    inputs: [{ id: 'limit', type: 'number', label: '제한속도', unit: 'km/h', value: 100, half: true }, { id: 'speed', type: 'number', label: '내 속도 (단속 속도)', unit: 'km/h', value: 125, half: true },
      { id: 'school', type: 'check', label: '어린이보호구역 (오전 8시~오후 8시)' }],
    run: function (v, H) {
      if (!H.pos(v.limit, v.speed)) return null;
      var ex = v.speed - v.limit; if (ex <= 0) return { tone: 'ok', title: '과속 아님', big: '0원', values: { fine: 0, ticket: 0, pts: 0 } };
      var i = ex <= 20 ? 0 : ex <= 40 ? 1 : ex <= 60 ? 2 : ex <= 80 ? 3 : ex <= 100 ? 4 : 5;
      var fine = v.school ? [70000, 100000, 130000, 160000, 160000, 160000][i] : [40000, 70000, 100000, 130000, 130000, 130000][i];
      var tk = v.school ? [60000, 90000, 120000, 150000, null, null][i] : [30000, 60000, 90000, 120000, null, null][i];
      var pts = v.school ? null : [0, 15, 30, 60, 80, 100][i];
      return {
        tone: i >= 4 ? 'bad' : '', title: '제한속도보다 ' + ex + 'km/h 초과',
        groups: [{ title: '무인카메라 (차 주인에게 과태료)', big: H.won(fine), text: '벌점 없음 · 의견진술 기한 안에 내면 20% 감경 → ' + H.won(fine * 0.8) }, { title: '현장 단속 (운전자 범칙금)', big: tk ? H.won(tk) : '형사처벌 대상', text: pts === null ? '벌점: 일반 도로 벌점이 <b>2배로 가중</b>돼요. 정확한 점수는 경찰청(☎ 182)에서 확인하세요.' : '벌점 <b>' + pts + '점</b>' + (pts >= 40 ? ' → 면허 정지 (40점 이상)' : '') }],
        alerts: [i === 4 ? ['warn', '80km/h 초과~100km/h 이하는 30만 원 이하 벌금 또는 구류 대상이에요.'] : i === 5 ? ['warn', '100km/h 초과는 100만 원 이하 벌금 또는 구류, 3회 이상이면 1년 이하 징역 등 처벌이 강화돼요.'] : null],
        notes: ['승용차 기준이에요. 승합차·화물차는 금액이 달라요. 실제 단속 속도는 측정 오차를 고려해 정해져요.'],
        values: { fine: fine, ticket: tk || 0, pts: pts === null ? -1 : pts }
      };
    },
    tests: [{ in: { limit: 100, speed: 125, school: false }, out: { fine: 70000, ticket: 60000, pts: 15 } }, { in: { limit: 30, speed: 55, school: true }, out: { fine: 100000, ticket: 90000, pts: -1 } }, { in: { limit: 30, speed: 50, school: true }, out: { fine: 70000, ticket: 60000 } }, { in: { limit: 30, speed: 95, school: true }, out: { fine: 160000, ticket: 150000 } }, { in: { limit: 100, speed: 115, school: false }, out: { fine: 40000, pts: 0 } }],
    article: function () { return '<h2>승용차 과속 과태료·범칙금 (도로교통법)</h2>' + tbl(['초과 속도', '과태료 (카메라)', '범칙금 (현장)', '벌점'], [['20km/h 이하', '4만 원', '3만 원', '-'], ['20~40km/h', '7만 원', '6만 원', '15점'], ['40~60km/h', '10만 원', '9만 원', '30점'], ['60~80km/h', '13만 원', '12만 원', '60점'], ['80~100km/h', '13만 원', '형사처벌', '80점'], ['100km/h 초과', '13만 원', '형사처벌', '100점']]) + '<h2>어린이보호구역 (08~20시)</h2>' + tbl(['초과 속도', '과태료 (카메라)', '범칙금 (현장)'], [['20km/h 이하', '7만 원', '6만 원'], ['20~40km/h', '10만 원', '9만 원'], ['40~60km/h', '13만 원', '12만 원'], ['60km/h 초과', '16만 원', '15만 원 (80km/h 초과는 형사처벌)']]) + '<p>현장 단속 벌점은 일반 도로 벌점의 2배로 가중돼요. 자료마다 표기가 달라 이 계산기는 점수를 표시하지 않아요. 정확한 점수는 경찰청 민원콜센터(☎ 182)에서 확인하세요. 과태료(카메라)에는 벌점이 없어요.</p>' + '<h2>과태료와 범칙금 차이</h2><p><strong>과태료</strong>는 무인카메라에 찍혀 차 주인에게 부과되고 벌점이 없어요. <strong>범칙금</strong>은 경찰이 현장에서 운전자에게 발부하고 벌점이 함께 붙어요. 그래서 과태료가 조금 더 비싸요.</p>'; },
    faqs: [
      { q: '과태료를 늦게 내면요?', a: '<p>납부 기한이 지나면 가산금이 붙고, 오래 체납하면 차량 압류 등이 될 수 있어요.</p>' },
      { q: '벌점은 언제 사라지나요?', a: '<p>처분 벌점은 1년이 지나면 소멸해요. 1년간 누적 40점 이상이면 면허 정지, 121점 이상이면 취소예요.</p>' },
      { q: '사전 납부 감경이 뭐예요?', a: '<p>과태료 사전통지서를 받고 의견 진술 기간 안에 내면 20% 깎아 줘요.</p>' }
    ]
  }
  ];
  if (isNode) module.exports = list; else root.Engine.register(list);
})(this);
