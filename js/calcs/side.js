/* 부업·프리랜서 계산기 */
(function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  function tax33(H, amt) { var it = H.floor10(amt * 0.03); return it + H.floor10(it * 0.1); }
  var list = [
  /* ---------------------------------------------------------------- */
  {
    slug: 'freelancer-tax-refund', cat: 'side', name: '프리랜서·3.3% 종합소득세 환급 예상기',
    short: '1년간 3.3% 떼인 수입으로 5월 종합소득세 신고 때 돌려받을 금액 추정',
    desc: '3.3% 프리랜서·알바 종합소득세 환급 예상 계산기. 연 수입, 단순경비율, 부양가족을 넣으면 5월 신고 때 환급액 또는 추가 납부액을 추정합니다.',
    lead: '1년 동안 3.3%를 떼고 받았다면 <strong>5월 종합소득세 신고</strong> 때 일부를 돌려받을 수 있어요.',
    inputs: [
      { id: 'income', type: 'money', label: '1년간 3.3% 떼기 전 총수입', value: 20000000 },
      { id: 'exp', type: 'number', label: '경비율 (단순경비율)', unit: '%', value: 64.1, step: 0.1, max: 100, hint: '64.1%는 940909(기타 자영업) 예시예요. 경비율은 업종코드·귀속연도마다 달라지니 홈택스 "업종코드·경비율 조회"로 꼭 확인하세요' },
      { id: 'people', type: 'number', label: '기본공제 인원 (본인 포함)', unit: '명', value: 1, min: 1, max: 10, half: true },
      { id: 'pension', type: 'money', label: '낸 국민연금 (지역가입)', value: 0, half: true }],
    run: function (v, H) {
      if (!H.pos(v.income) || !H.ok(v.exp)) return null;
      var incomeAmt = Math.round(v.income * (1 - v.exp / 100));
      var base = Math.max(0, incomeAmt - 1500000 * (v.people || 1) - (v.pension || 0));
      var calc = Math.round(H.incomeTax(base)), det = Math.max(0, calc - 70000), local = H.floor10(det * 0.1);
      var paid = H.floor10(v.income * 0.03), paidLocal = H.floor10(paid * 0.1);
      var refund = (paid + paidLocal) - (det + local);
      return {
        tone: refund >= 0 ? 'ok' : 'bad', title: refund >= 0 ? '예상 환급액' : '예상 추가 납부액', big: H.won(Math.abs(refund)),
        lines: [['총수입 − 필요경비(' + v.exp + '%)', H.won(incomeAmt)], ['과세표준 (인적공제 등 차감)', H.won(base)], ['결정세액 (표준세액공제 7만 원 차감)', H.won(det + local)], ['이미 떼인 3.3%', H.won(paid + paidLocal)]],
        alerts: [v.income > 40000000 ? ['warn', '인적용역 사업자는 수입 4,000만 원을 넘는 부분에 더 낮은 경비율(초과율)이 적용돼요. 이 계산기는 한 가지 경비율로 계산해 실제보다 환급액이 많게 나올 수 있어요.'] : null],
        notes: ['단순경비율은 직전 연도 수입이 일정 금액 미만(인적용역 등 서비스업 3,600만 원)이거나 그해 새로 시작한 경우에만 쓸 수 있어요. 수입이 많으면 기준경비율·장부 신고로 세금이 달라져요. 다른 소득(근로소득 등)이 있으면 합산돼서 결과가 달라집니다.'],
        values: { refund: refund, det: det + local }
      };
    },
    tests: [{ in: { income: 20000000, exp: 64.1, people: 1, pension: 0 }, out: { refund: 362120 } }, { in: { income: 5000000, exp: 64.1, people: 1 }, out: { refund: 165000 } }],
    article: function () { return '<h2>3.3%는 "미리 낸 세금"이에요</h2><p>프리랜서나 3.3%로 받은 알바 수입은 사업소득이라, 돈을 줄 때 3%(+지방소득세 0.3%)를 미리 떼서 냅니다. 다음 해 5월에 1년 소득을 정산(종합소득세 신고)해서 실제 세금보다 많이 냈으면 <strong>돌려받고</strong>, 적게 냈으면 더 냅니다.</p><h2>계산 순서</h2><ol><li>소득금액 = 총수입 − 필요경비(총수입 × 경비율)</li><li>과세표준 = 소득금액 − 기본공제(1인당 150만 원) − 국민연금 납부액 등</li><li>산출세액 = 과세표준 × 세율(6~45%) − 누진공제</li><li>결정세액 = 산출세액 − 표준세액공제(7만 원)</li><li>환급액 = 이미 떼인 3.3% − (결정세액 × 1.1)</li></ol><h2>예시</h2><p>연 2,000만 원, 경비율 64.1%, 공제 1명이면 소득금액 718만 원, 과세표준 568만 원, 세금 약 29.8만 원입니다. 이미 66만 원을 냈으니 <strong>약 36만 원 환급</strong>이에요.</p><h2>종합소득세 세율 (2023년 귀속~)</h2><div class="table-scroll"><table><thead><tr><th>과세표준</th><th class="num">세율</th></tr></thead><tbody><tr><td>1,400만 원 이하</td><td class="num">6%</td></tr><tr><td>1,400만~5,000만 원</td><td class="num">15%</td></tr><tr><td>5,000만~8,800만 원</td><td class="num">24%</td></tr><tr><td>8,800만~1.5억 원</td><td class="num">35%</td></tr><tr><td>1.5억 원 초과</td><td class="num">38~45%</td></tr></tbody></table></div>'; },
    faqs: [
      { q: '언제, 어디서 신고하나요?', a: '<p>매년 5월 1일~31일에 홈택스(PC)나 손택스(모바일)에서 신고해요. 소득이 적은 사람은 국세청이 미리 계산해 둔 "모두채움" 신고서로 간단히 할 수 있어요.</p>' },
      { q: '알바 3.3%도 신고해야 하나요?', a: '<p>환급받으려면 신고해야 해요. 신고하지 않으면 미리 낸 3.3%를 그대로 국가에 낸 셈이 됩니다. 지난 5년 치는 경정청구로 돌려받을 수 있어요.</p>' },
      { q: '부모님 밑에 피부양자로 있는데 괜찮나요?', a: '<p>사업자등록이 없다면 사업소득금액(수입 − 경비)이 연 500만 원을 넘을 때(사업자등록이 있으면 사업소득이 조금이라도 있을 때) 건강보험 피부양자에서 빠질 수 있고, 연 100만 원을 넘으면 부모님 연말정산 기본공제 대상에서도 빠져요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'rider-profit', cat: 'side', name: '배달 라이더 순수익 계산기',
    short: '배달 수입에서 기름값·보험·오토바이 비용·3.3%를 빼고 실제 시급 계산',
    desc: '배달 라이더 순수익 계산기. 한 달 배달료에서 연료비, 유상운송 보험료, 오토바이 렌트·할부, 통신비, 3.3% 세금을 빼서 실제 월수입과 시급을 계산합니다.',
    lead: '배달 수입에서 <strong>비용을 다 빼면</strong> 실제로 얼마가 남는지, 시간당 얼마인지 계산해요.',
    inputs: [
      { id: 'gross', type: 'money', label: '한 달 배달 수입 (정산 전 총액)', value: 3000000 },
      { id: 'hours', type: 'number', label: '한 달 일한 시간 (대기 포함)', unit: '시간', value: 200, half: true },
      { id: 'feeP', type: 'number', label: '대행사·플랫폼 수수료', unit: '%', value: 0, step: 0.1, half: true },
      { id: 'fuel', type: 'money', label: '기름값·충전비 (월)', value: 200000, half: true },
      { id: 'ins', type: 'money', label: '유상운송 보험료 (월)', value: 150000, half: true },
      { id: 'bike', type: 'money', label: '오토바이 렌트·할부·정비 (월)', value: 200000, half: true },
      { id: 'etc', type: 'money', label: '통신비·장비 등 (월)', value: 50000, half: true },
      { id: 'social', type: 'money', label: '정산 시 떼는 고용·산재보험 (월)', value: 30000, hint: '정산서에 찍힌 금액을 넣으세요' },
      { id: 't33', type: 'check', label: '3.3% 원천징수 됨', value: true }],
    run: function (v, H) {
      if (!H.pos(v.gross)) return null;
      var fee = Math.round(v.gross * (v.feeP || 0) / 100), afterFee = v.gross - fee, tax = v.t33 ? tax33(H, afterFee) : 0;
      var cost = H.sum([v.fuel, v.ins, v.bike, v.etc, v.social]), net = afterFee - tax - cost;
      return {
        tone: net > 0 ? 'ok' : 'bad', title: '한 달 순수익', big: H.won(net),
        text: H.pos(v.hours) ? '시간당 <b>' + H.won(net / v.hours) + '</b> (최저시급의 ' + H.pct(net / v.hours / H.minWage(H.Y1), 0) + ')' : '',
        lines: [['총 배달 수입', H.won(v.gross)], ['수수료', '−' + H.won(fee)], ['3.3% 세금', '−' + H.won(tax)], ['운행 비용 합계', '−' + H.won(cost)], ['비용 비율', H.pct((v.gross - net) / v.gross)]],
        notes: ['3.3%는 다음 해 5월 종합소득세 신고 때 기름값·보험료 등을 경비로 넣어 일부 돌려받을 수 있어요 → <a href="freelancer-tax-refund.html">환급 예상기</a>'],
        values: { net: net, hourly: H.pos(v.hours) ? Math.round(net / v.hours) : 0 }
      };
    },
    tests: [{ in: { gross: 3000000, hours: 200, feeP: 0, fuel: 200000, ins: 150000, bike: 200000, etc: 50000, social: 30000, t33: true }, out: { net: 2271000, hourly: 11355 } }],
    article: function () { return '<h2>라이더 수입 구조</h2><p>배달 라이더는 대부분 개인사업자(노무제공자)로 일해서 수입에서 3.3%를 떼고 받고, 오토바이·기름값·보험료를 직접 냅니다. 그래서 "한 달 400 벌었다"와 "실제로 남은 돈"은 크게 다를 수 있어요.</p><h2>빼야 하는 비용</h2><ul><li><strong>연료비</strong>: 하루 운행거리 ÷ 연비 × 기름값</li><li><strong>유상운송 보험</strong>: 배달용 이륜차는 유상운송 특약이 필요하고 나이·경력에 따라 큰 차이</li><li><strong>오토바이</strong>: 리스·렌트비 또는 할부금, 타이어·오일 등 정비</li><li><strong>고용·산재보험</strong>: 2021~2023년부터 라이더도 노무제공자로 고용보험·산재보험에 가입해 정산 때 일부를 떼요</li></ul><h2>계산 방법</h2><p class="formula">순수익 = 배달 수입 − 수수료 − 3.3% − 운행 비용<br>실제 시급 = 순수익 ÷ 일한 시간(대기 포함)</p><h2>예시</h2><p>월 300만 원, 200시간, 비용 63만 원이면 순수익 약 227만 원, 시간당 약 11,355원이에요.</p>'; },
    faqs: [
      { q: '라이더도 실업급여를 받을 수 있나요?', a: '<p>노무제공자 고용보험에 가입돼 있으면 일정 요건을 채웠을 때 구직급여를 받을 수 있어요. 기여기간 12개월 이상 등 요건이 근로자와 조금 달라요.</p>' },
      { q: '기름값도 세금 신고 때 경비가 되나요?', a: '<p>장부를 쓰거나 기준경비율로 신고하면 실제 쓴 비용을 경비로 넣을 수 있어요. 단순경비율 신고는 정해진 비율만 경비로 인정돼요.</p>' },
      { q: '시간당 수입은 대기시간도 넣어야 하나요?', a: '<p>콜을 기다리는 시간도 일에 쓴 시간이라 포함하는 게 현실적이에요. 대기를 빼면 시급이 실제보다 높게 보여요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'daeri-profit', cat: 'side', name: '대리운전 순수익 계산기',
    short: '대리운전 콜 수입에서 업체 수수료·프로그램비·보험·교통비를 빼고 순수익 계산',
    desc: '대리운전 기사 순수익 계산기. 평균 요금과 콜 수, 업체 수수료(보통 20%), 프로그램 사용료, 보험료, 이동 교통비, 3.3%를 빼서 실제 수입과 시급을 계산합니다.',
    lead: '대리운전 콜 수입에서 <strong>업체 수수료와 숨은 비용</strong>을 빼면 실제로 얼마가 남는지 계산해요.',
    inputs: [
      { id: 'fare', type: 'money', label: '평균 콜 요금', value: 25000, half: true },
      { id: 'calls', type: 'number', label: '한 달 콜 수', unit: '콜', value: 100, half: true },
      { id: 'feeP', type: 'number', label: '업체 수수료', unit: '%', value: 20, step: 0.5, half: true },
      { id: 'hours', type: 'number', label: '한 달 일한 시간', unit: '시간', value: 150, half: true },
      { id: 'prog', type: 'money', label: '프로그램(앱) 사용료 (월)', value: 30000, half: true },
      { id: 'ins', type: 'money', label: '대리운전 보험료 (월)', value: 100000, half: true },
      { id: 'move', type: 'money', label: '이동 교통비 (택시·버스·킥보드, 월)', value: 200000 },
      { id: 't33', type: 'check', label: '3.3% 원천징수 됨', value: true }],
    run: function (v, H) {
      if (!H.pos(v.fare, v.calls)) return null;
      var gross = v.fare * v.calls, fee = Math.round(gross * (v.feeP || 0) / 100), after = gross - fee, tax = v.t33 ? tax33(H, after) : 0;
      var cost = H.sum([v.prog, v.ins, v.move]), net = after - tax - cost;
      return {
        tone: net > 0 ? 'ok' : 'bad', title: '한 달 순수익', big: H.won(net),
        text: (H.pos(v.hours) ? '시간당 <b>' + H.won(net / v.hours) + '</b> · ' : '') + '콜당 <b>' + H.won(net / v.calls) + '</b>',
        lines: [['총 콜 요금', H.won(gross)], ['업체 수수료', '−' + H.won(fee)], ['3.3% 세금', '−' + H.won(tax)], ['프로그램·보험·교통비', '−' + H.won(cost)]],
        values: { net: net }
      };
    },
    tests: [{ in: { fare: 25000, calls: 100, feeP: 20, prog: 30000, ins: 100000, move: 200000, t33: true }, out: { net: 1604000 } }],
    article: function () { return '<h2>대리운전 수입이 줄어드는 이유</h2><p>대리운전 요금은 손님이 내는 금액이지만, 기사가 실제로 받는 돈은 여기서 <strong>업체 수수료(보통 20% 안팎)</strong>, 콜 프로그램 사용료, 대리운전 보험료를 떼고 남은 금액이에요. 손님을 내려준 뒤 다음 콜 장소까지 이동하는 교통비도 기사 부담입니다.</p><h2>계산 방법</h2><p class="formula">순수익 = 콜 요금 합계 − 업체 수수료 − 3.3% − 프로그램비 − 보험료 − 이동 교통비</p><h2>예시</h2><p>평균 25,000원 × 100콜 = 250만 원 → 수수료 20% 50만 원 → 3.3% 6.6만 원 → 비용 33만 원 → <strong>순수익 약 160만 원</strong>입니다.</p><h2>보험과 산재</h2><p>대리운전 기사도 노무제공자로 산재보험·고용보험 적용 대상이에요. 업체를 통해 가입되는지, 보험료가 중복으로 빠지지 않는지 정산 내역을 확인하세요.</p>'; },
    faqs: [
      { q: '여러 업체 프로그램을 같이 쓰면요?', a: '<p>프로그램마다 사용료와 보험료가 따로 나갈 수 있어요. 모든 업체 비용을 합쳐서 넣으세요.</p>' },
      { q: '3.3%는 어디에 떼나요?', a: '<p>보통 업체가 기사에게 지급하는 금액(수수료를 뺀 금액)에서 떼요. 정산서를 확인하세요.</p>' },
      { q: '세금 신고 때 교통비도 경비가 되나요?', a: '<p>장부를 써서 신고하면 업무용 교통비·보험료·프로그램비를 경비로 넣을 수 있어요. 영수증과 결제 내역을 모아 두세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'coupang-flex-hourly', cat: 'side', name: '쿠팡플렉스 시급 환산기',
    short: '박스 단가·개수·걸린 시간·기름값으로 쿠팡플렉스 실제 시급 계산',
    desc: '쿠팡플렉스 시급 환산기. 건당 단가, 배송 개수, 캠프 대기부터 배송 완료까지 걸린 시간, 주행거리와 기름값, 3.3%를 넣으면 실제 시급을 계산합니다.',
    lead: '단가 × 개수만 보면 안 돼요. <strong>대기시간과 기름값</strong>까지 넣어 실제 시급을 계산해 보세요.',
    inputs: [
      { id: 'unit', type: 'money', label: '건당 단가', value: 1000, half: true },
      { id: 'boxes', type: 'number', label: '배송 개수', unit: '개', value: 100, half: true },
      { id: 'hours', type: 'number', label: '총 걸린 시간 (대기·이동 포함)', unit: '시간', value: 4, step: 0.25, half: true },
      { id: 'km', type: 'number', label: '왕복 주행거리', unit: 'km', value: 40, half: true },
      { id: 'eff', type: 'number', label: '내 차 연비', unit: 'km/L', value: 12, step: 0.1, half: true },
      { id: 'oil', type: 'money', label: '기름값 (1L)', value: 1700, half: true },
      { id: 't33', type: 'check', label: '3.3% 원천징수 됨', value: true }],
    run: function (v, H) {
      if (!H.pos(v.unit, v.boxes, v.hours)) return null;
      var gross = v.unit * v.boxes, fuel = H.pos(v.eff) ? Math.round((v.km || 0) / v.eff * (v.oil || 0)) : 0, tax = v.t33 ? tax33(H, gross) : 0, net = gross - fuel - tax;
      var hourly = net / v.hours, mw = H.minWage(H.Y1);
      return {
        tone: hourly >= mw ? 'ok' : 'bad', title: '실제 시급', big: H.won(hourly),
        text: '최저시급(' + H.won(mw) + ')의 ' + H.pct(hourly / mw, 0),
        lines: [['배송 수입', H.won(gross)], ['기름값', '−' + H.won(fuel)], ['3.3%', '−' + H.won(tax)], ['순수입', H.won(net), 'total'], ['박스 1개당 순수입', H.won(net / v.boxes)]],
        notes: ['차량 감가상각·보험료·타이어 마모는 빠져 있어요. 1km당 약 100~200원의 숨은 차량비를 더 생각하세요.'],
        values: { net: net, hourly: Math.round(hourly) }
      };
    },
    tests: [{ in: { unit: 1000, boxes: 100, hours: 4, km: 40, eff: 12, oil: 1700, t33: true }, out: { net: 91033, hourly: 22758 } }],
    article: function () { return '<h2>쿠팡플렉스 시급 계산법</h2><p>쿠팡플렉스는 자기 차로 배송하는 일이라 수입은 <strong>단가 × 배송 개수</strong>지만, 캠프에서 물건을 받는 대기 시간, 이동 시간, 기름값, 3.3% 세금까지 빼야 실제 시급이 나와요.</p><p class="formula">실제 시급 = (단가 × 개수 − 기름값 − 3.3%) ÷ (대기 + 배송 + 이동 시간)</p><h2>예시</h2><p>건당 1,000원 × 100개 = 10만 원, 40km 주행(연비 12, 1,700원)에 기름값 약 5,700원, 3.3% 3,300원 → 순수입 약 91,000원. 4시간 걸렸다면 <strong>시급 약 22,800원</strong>이에요.</p><h2>시급을 올리는 법</h2><ul><li>아파트 단지처럼 밀집 지역 웨이브를 고르면 시간당 개수가 늘어요.</li><li>대기시간이 긴 캠프·시간대는 단가가 높아도 시급이 낮을 수 있어요.</li><li>프레시백 회수 등 추가 업무 시간도 꼭 포함해 계산하세요.</li></ul>'; },
    faqs: [
      { q: '단가는 왜 매번 달라요?', a: '<p>지역·시간대·물량·날씨에 따라 단가가 바뀌어요. 같은 지역이라도 웨이브마다 계산해 보는 게 좋아요.</p>' },
      { q: '차량 보험은 따로 들어야 하나요?', a: '<p>자가용으로 유상 배송을 하면 일반 자동차보험으로 사고 보상이 안 될 수 있어요. 유상운송 특약 등을 확인하세요.</p>' },
      { q: '3.3% 뗀 돈은 돌려받나요?', a: '<p>다음 해 5월 종합소득세 신고 때 정산해요. 소득이 적으면 대부분 환급돼요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'smartstore-margin', cat: 'side', name: '스마트스토어 마진 계산기',
    short: '판매가·원가·배송비·수수료·광고비·부가세를 넣어 상품 1개당 순마진 계산',
    desc: '네이버 스마트스토어 마진 계산기. 판매가, 원가, 고객 배송비와 실제 택배비, 포장비, 결제·판매 수수료, 광고비, 부가세까지 반영해 1개당 순이익과 마진율을 계산합니다.',
    lead: '팔 때마다 <strong>실제로 남는 돈</strong>을 계산해요. 수수료율은 내 판매관리 화면에 나온 값을 넣으세요.',
    inputs: [
      { id: 'price', type: 'money', label: '판매가', value: 20000, half: true },
      { id: 'cost', type: 'money', label: '상품 원가 (매입가)', value: 8000, half: true },
      { id: 'shipIn', type: 'money', label: '고객이 낸 배송비', value: 3000, half: true },
      { id: 'ship', type: 'money', label: '실제 택배비', value: 3200, half: true },
      { id: 'pack', type: 'money', label: '포장비', value: 300, half: true },
      { id: 'ad', type: 'money', label: '1개 팔 때 광고비', value: 0, half: true },
      { id: 'feeP', type: 'number', label: '결제+판매 수수료 합계', unit: '%', value: 5.5, step: 0.01, hint: '유입경로·결제수단에 따라 달라요. 스마트스토어센터 정산 내역의 실제 비율을 넣으세요' },
      { id: 'vat', type: 'check', label: '일반과세자라 부가세를 계산할게요' }],
    run: function (v, H) {
      if (!H.pos(v.price)) return null;
      var revenue = v.price + (v.shipIn || 0), fee = Math.round(revenue * (v.feeP || 0) / 100);
      var spend = H.sum([v.cost, v.ship, v.pack, fee, v.ad]), vat = v.vat ? Math.max(0, Math.round((revenue - (spend - (v.ad || 0))) / 11)) : 0;
      var profit = revenue - spend - vat;
      return {
        tone: profit > 0 ? 'ok' : 'bad', title: '1개 팔면 남는 돈', big: H.won(profit), text: '마진율 <b>' + H.pct(profit / revenue) + '</b> (결제금액 대비)',
        lines: [['결제금액 (상품+배송비)', H.won(revenue)], ['원가', '−' + H.won(v.cost || 0)], ['택배·포장', '−' + H.won((v.ship || 0) + (v.pack || 0))], ['수수료', '−' + H.won(fee)], ['광고비', '−' + H.won(v.ad || 0)], v.vat ? ['부가세 (대략)', '−' + H.won(vat)] : null],
        notes: ['부가세는 (매출 − 매입·비용) ÷ 11로 대략 계산했어요. 간이과세자는 훨씬 적어요 → <a href="simple-vat.html">간이과세 부가세 계산기</a>. 반품·교환 비용은 빠져 있어요.'],
        values: { profit: profit }
      };
    },
    tests: [{ in: { price: 20000, cost: 8000, shipIn: 3000, ship: 3200, pack: 300, ad: 0, feeP: 5.5, vat: false }, out: { profit: 10235 } }, { in: { price: 20000, cost: 8000, shipIn: 3000, ship: 3200, pack: 300, ad: 0, feeP: 5.5, vat: true }, out: { profit: 9305 } }],
    article: function () { return '<h2>스마트스토어 마진 구조</h2><p>스마트스토어에서 상품이 팔리면 결제금액(상품가+배송비)에서 <strong>네이버페이 결제수수료</strong>와 <strong>판매수수료</strong>(2025년 6월부터 유입수수료 대신 부과, 유입경로에 따라 다름)를 뗀 금액이 정산돼요. 여기서 원가, 택배비, 포장비, 광고비를 빼야 진짜 이익입니다.</p><p class="formula">1개당 이익 = 결제금액 − 수수료 − 원가 − 택배비 − 포장비 − 광고비 − 부가세</p><h2>예시</h2><p>판매가 2만 원 + 배송비 3천 원, 원가 8천 원, 택배 3,200원, 포장 300원, 수수료 5.5%면 1개당 약 <strong>10,235원</strong>이 남아요(부가세 전).</p><h2>마진을 지키는 팁</h2><ul><li>수수료율은 정산 내역에서 실제 비율로 확인하세요. 결제수단·유입경로마다 달라요.</li><li>광고(검색광고·쇼핑광고)를 쓰면 1개 팔 때 든 광고비를 꼭 넣어 계산하세요.</li><li>무료배송이면 고객 배송비를 0원으로 넣으면 돼요.</li></ul>'; },
    faqs: [
      { q: '수수료율은 어디서 확인하나요?', a: '<p>스마트스토어센터 정산관리 메뉴에서 주문별로 결제수수료·판매수수료가 얼마나 빠졌는지 볼 수 있어요. 최근 정산 몇 건의 평균 비율을 넣으면 정확해요.</p>' },
      { q: '부가세는 꼭 계산해야 하나요?', a: '<p>일반과세자라면 매출의 약 1/11이 부가세라 마진에 큰 영향을 줘요. 간이과세자나 면세 상품이면 체크를 끄세요.</p>' },
      { q: '광고비는 어떻게 1개당으로 나누나요?', a: '<p>한 달 광고비 ÷ 그 광고로 팔린 개수로 계산해요. 광고 리포트의 "전환당 비용"을 참고하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'rocket-growth-margin', cat: 'side', name: '쿠팡 로켓그로스 마진 계산기',
    short: '판매수수료·입출고 배송비·보관비·반품까지 넣어 로켓그로스 1개당 마진 계산',
    desc: '쿠팡 로켓그로스 마진 계산기. 판매가, 원가, 카테고리 판매수수료, 입출고·배송비, 보관비, 반품률, 광고비를 넣어 상품 1개당 순이익과 마진율을 계산합니다.',
    lead: '로켓그로스는 <strong>풀필먼트 비용</strong>이 추가돼요. 쿠팡 Wing의 요금 계산 결과를 넣어 1개당 이익을 확인하세요.',
    inputs: [
      { id: 'price', type: 'money', label: '판매가', value: 20000, half: true },
      { id: 'cost', type: 'money', label: '원가 (입고 운송비 포함)', value: 7000, half: true },
      { id: 'feeP', type: 'number', label: '판매수수료 (카테고리별)', unit: '%', value: 10.8, step: 0.1, half: true },
      { id: 'ful', type: 'money', label: '입출고·배송비 (1개)', value: 3000, half: true },
      { id: 'store', type: 'money', label: '보관비 (1개당 평균)', value: 200, half: true },
      { id: 'ad', type: 'money', label: '1개당 광고비', value: 1000, half: true },
      { id: 'ret', type: 'number', label: '반품률', unit: '%', value: 3, step: 0.5, half: true },
      { id: 'retCost', type: 'money', label: '반품 1건 손실', value: 5000, half: true },
      { id: 'vat', type: 'check', label: '일반과세자라 부가세를 계산할게요' }],
    run: function (v, H) {
      if (!H.pos(v.price)) return null;
      var fee = Math.round(v.price * (v.feeP || 0) / 100), retLoss = Math.round((v.ret || 0) / 100 * (v.retCost || 0));
      var spend = H.sum([v.cost, fee, v.ful, v.store, v.ad, retLoss]), vat = v.vat ? Math.max(0, Math.round((v.price - H.sum([v.cost, fee, v.ful, v.store])) / 11)) : 0;
      var profit = v.price - spend - vat;
      return {
        tone: profit > 0 ? 'ok' : 'bad', title: '1개 팔면 남는 돈', big: H.won(profit), text: '마진율 <b>' + H.pct(profit / v.price) + '</b>',
        lines: [['판매수수료', '−' + H.won(fee)], ['입출고·배송·보관', '−' + H.won((v.ful || 0) + (v.store || 0))], ['광고비', '−' + H.won(v.ad || 0)], ['반품 손실 (평균)', '−' + H.won(retLoss)], v.vat ? ['부가세 (대략)', '−' + H.won(vat)] : null],
        notes: ['로켓그로스 요금은 상품 크기·무게·판매가 구간에 따라 달라요. 쿠팡 Wing의 요금 안내·계산기로 확인한 값을 넣어 주세요. 장기 보관 시 보관비가 크게 늘어요.'],
        values: { profit: profit }
      };
    },
    tests: [{ in: { price: 20000, cost: 7000, feeP: 10.8, ful: 3000, store: 200, ad: 1000, ret: 3, retCost: 5000, vat: false }, out: { profit: 6490 } }],
    article: function () { return '<h2>로켓그로스 비용 항목</h2><ul><li><strong>판매수수료</strong>: 카테고리별 비율(대략 4~11% 안팎)</li><li><strong>입출고·배송비</strong>: 상품 크기·무게·판매가 구간에 따라 정해지는 풀필먼트 요금</li><li><strong>보관비</strong>: 창고에 머문 기간과 부피에 따라 부과 (일정 기간 무료 후 증가)</li><li><strong>반품 회수·재입고비</strong>와 광고비</li></ul><p class="formula">1개당 이익 = 판매가 − 원가 − 판매수수료 − 입출고·배송비 − 보관비 − 광고비 − 반품 손실 − 부가세</p><h2>예시</h2><p>판매가 2만 원, 원가 7천 원, 수수료 10.8%, 풀필먼트 3천 원, 보관 200원, 광고 1천 원, 반품률 3%(건당 5천 원 손실)면 1개당 약 <strong>6,490원</strong>이 남아요.</p><h2>체크 포인트</h2><p>재고 회전이 느리면 보관비가 이익을 갉아먹어요. 판매 속도에 맞춰 입고 수량을 조절하고, 광고는 "1개당 광고비"로 환산해서 마진 안에 들어오는지 확인하세요.</p>'; },
    faqs: [
      { q: '판매수수료는 어디서 보나요?', a: '<p>쿠팡 Wing의 카테고리별 판매수수료 안내에서 확인할 수 있어요.</p>' },
      { q: '로켓그로스와 판매자배송 중 뭐가 나아요?', a: '<p>판매자배송의 택배비·포장비·인건비와 로켓그로스 풀필먼트 비용을 같은 기준으로 비교해 보세요. 로켓 배지로 판매량이 늘어나는 효과도 고려해야 해요.</p>' },
      { q: '부가세 계산이 왜 대략인가요?', a: '<p>실제 부가세는 세금계산서를 받은 매입만 공제돼요. 증빙 여부에 따라 달라서 근사값으로 보여드려요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'talent-market-net', cat: 'side', name: '재능마켓 판매자 실수령액 계산기',
    short: '크몽·숨고 등 재능마켓 판매 금액에서 수수료와 3.3%를 뺀 실수령액 계산',
    desc: '크몽·숨고 등 재능마켓 판매자 실수령액 계산기. 판매 금액, 플랫폼 수수료율, 3.3% 원천징수를 넣어 실제로 통장에 들어오는 금액을 계산합니다.',
    lead: '재능마켓 판매 금액에서 <strong>플랫폼 수수료와 세금</strong>을 빼면 실제로 얼마를 받는지 계산해요.',
    inputs: [
      { id: 'price', type: 'money', label: '판매(거래) 금액', value: 100000 },
      { id: 'feeP', type: 'number', label: '플랫폼 수수료 (부가세 포함)', unit: '%', value: 20, step: 0.1, hint: '플랫폼·금액 구간마다 달라요. 판매자 센터의 수수료 안내를 확인하세요' },
      { id: 'credit', type: 'money', label: '견적·광고 크레딧 비용 (건당)', value: 0 },
      { id: 'who', type: 'seg', label: '판매자 유형', value: 'person', options: [['person', '개인 (3.3% 원천징수)'], ['biz', '사업자 (원천징수 없음)']] }],
    run: function (v, H) {
      if (!H.pos(v.price)) return null;
      var fee = Math.round(v.price * (v.feeP || 0) / 100), settle = v.price - fee, tax = v.who === 'person' ? tax33(H, settle) : 0, net = settle - tax - (v.credit || 0);
      return {
        tone: 'ok', title: '실수령액', big: H.won(net), text: '판매 금액의 ' + H.pct(net / v.price),
        lines: [['플랫폼 수수료', '−' + H.won(fee)], ['정산 금액', H.won(settle)], ['3.3% 원천징수', '−' + H.won(tax)], ['크레딧·광고', '−' + H.won(v.credit || 0)]],
        notes: ['개인 판매자의 3.3%는 다음 해 5월 종합소득세 신고 때 정산돼요. 사업자는 부가세 신고도 해야 해요.'],
        values: { net: net }
      };
    },
    tests: [{ in: { price: 100000, feeP: 20, credit: 0, who: 'person' }, out: { net: 77360 } }, { in: { price: 100000, feeP: 20, who: 'biz' }, out: { net: 80000 } }],
    article: function () { return '<h2>재능마켓 수수료 구조</h2><p>재능마켓은 판매가 일어날 때 판매 금액의 일정 비율을 수수료로 가져가요. 플랫폼에 따라 금액 구간별로 수수료율이 다르거나, 견적을 보낼 때마다 크레딧(이용권)을 사는 방식이기도 합니다. 개인 판매자는 정산 금액에서 3.3%를 원천징수해요.</p><p class="formula">실수령액 = 판매 금액 − 플랫폼 수수료 − 3.3% − 견적·광고비</p><h2>예시</h2><p>10만 원짜리 작업, 수수료 20%라면 정산 8만 원 → 3.3% 2,640원 → <strong>실수령 77,360원</strong>이에요.</p><h2>가격 정할 때 팁</h2><p>원하는 실수령액에서 거꾸로 계산하세요. 실수령 10만 원을 원한다면 수수료 20% 기준 약 12.9만 원으로 판매가를 정해야 해요.</p>'; },
    faqs: [
      { q: '수수료에 부가세가 포함돼 있나요?', a: '<p>플랫폼마다 표기가 달라요. "부가세 별도"라면 수수료율에 1.1을 곱해서 넣으세요.</p>' },
      { q: '사업자등록을 해야 하나요?', a: '<p>계속·반복적으로 판매하면 사업자등록 대상일 수 있어요. 개인으로 3.3%를 떼고 받다가 수입이 커지면 세무 상담을 받아보세요.</p>' },
      { q: '취소·환불되면 수수료는요?', a: '<p>대부분 환불된 거래는 수수료도 함께 취소되지만, 부분 환불이나 작업 진행 후 취소는 정책이 달라요. 이용약관을 확인하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'youtube-income-tax', cat: 'side', name: '유튜브 수익 원화 환산·세금 계산기',
    short: '달러 수익을 원화로 바꾸고 미국 원천징수·한국 종합소득세를 대략 계산',
    desc: '소규모 유튜버를 위한 유튜브 수익 원화 환산·세금 계산기. 월 달러 수익, 환율, 미국 시청 비율, 미국 원천징수율을 넣어 실수령액과 다음 해 종합소득세를 추정합니다.',
    lead: '애드센스 달러 수익을 <strong>원화</strong>로 바꾸고, <strong>미국 세금 + 한국 세금</strong>을 대략 계산해요.',
    inputs: [
      { id: 'usd', type: 'number', label: '월 유튜브 수익', unit: '달러', value: 1000, half: true },
      { id: 'fx', type: 'money', label: '환율 (1달러)', value: 1400, half: true },
      { id: 'us', type: 'number', label: '미국 시청자 수익 비율', unit: '%', value: 10, half: true, hint: 'YouTube 스튜디오 수익 지역 참고' },
      { id: 'wh', type: 'select', label: '미국 원천징수율', value: 10, half: true, options: [[10, '10% (세금정보 W-8BEN 제출, 조약 적용)'], [24, '24% (세금정보 미제출)'], [30, '30% (조약 미적용)']] },
      { id: 'exp', type: 'number', label: '필요경비율 (장비·편집비 등)', unit: '%', value: 60, hint: '실제 경비 또는 내 업종코드 경비율로 바꿔 넣으세요' }],
    run: function (v, H) {
      if (!H.pos(v.usd, v.fx)) return null;
      var month = v.usd * v.fx, usTax = month * (v.us || 0) / 100 * (+v.wh) / 100, monthNet = month - usTax;
      var annual = month * 12, incomeAmt = annual * (1 - (v.exp || 0) / 100), base = Math.max(0, incomeAmt - 1500000);
      var kor = Math.max(0, Math.round(H.incomeTax(base)) - 70000 - Math.round(usTax * 12)), local = H.floor10(kor * 0.1);
      return {
        title: '한 달 받는 돈 (미국 세금 뺀 후)', big: H.won(monthNet),
        lines: [['월 수익 (원화)', H.won(month)], ['미국 원천징수 (월)', '−' + H.won(usTax)], ['연 수익', H.won(annual)], ['다음 해 한국 종합소득세 (추정)', H.won(kor + local), 'total']],
        notes: ['한국 세금 = 소득금액(수익 − 경비)에 세율 적용 − 표준세액공제 − 미국에 낸 세금(외국납부세액공제)으로 단순 추정했어요. 다른 소득이 있으면 합산되고, 수익이 커지면 부가세(해외 용역 영세율)·사업자등록도 확인해야 해요.'],
        values: { monthNet: Math.round(monthNet), korTax: kor + local }
      };
    },
    tests: [{ in: { usd: 1000, fx: 1400, us: 10, wh: '10', exp: 60 }, out: { monthNet: 1386000, korTax: 82720 } }],
    article: function () { return '<h2>유튜브 수익에 붙는 세금 2가지</h2><ol><li><strong>미국 세금</strong>: 미국 시청자에게서 나온 수익에만 구글이 원천징수해요. 애드센스에 미국 세금 정보(W-8BEN)를 제출하면 한미 조세조약에 따라 낮은 세율이 적용되고, 제출하지 않으면 높은 세율로 떼일 수 있어요.</li><li><strong>한국 종합소득세</strong>: 1년 수익 전체가 사업소득(또는 기타소득)으로 다음 해 5월에 신고 대상이에요. 미국에 낸 세금은 외국납부세액공제로 한국 세금에서 빼 줘요.</li></ol><h2>계산 방법</h2><p class="formula">원화 수익 = 달러 수익 × 환율<br>미국 세금 = 원화 수익 × 미국 비율 × 원천징수율<br>한국 세금 ≈ (연 수익 − 경비 − 공제) × 세율 − 7만 원 − 미국 세금</p><h2>예시</h2><p>월 $1,000, 환율 1,400원, 미국 비율 10%, 세율 10%면 미국 세금은 월 14,000원, 실수령 약 138.6만 원이에요. 경비율 60%로 보면 다음 해 한국 세금은 약 8만 원 수준이에요.</p>'; },
    faqs: [
      { q: '유튜버도 사업자등록을 해야 하나요?', a: '<p>계속·반복적으로 수익을 내면 1인 미디어 창작자 업종으로 사업자등록 대상이에요. 장비를 사고 직원을 쓰는 등 규모가 있으면 과세사업자로 등록하는 게 일반적이에요.</p>' },
      { q: '환율은 언제 기준인가요?', a: '<p>구글이 송금한 날 은행에서 원화로 바꾼 금액이 실제 수입이에요. 계산기에는 대략의 평균 환율을 넣으세요.</p>' },
      { q: '부모님 건강보험 피부양자인데 괜찮나요?', a: '<p>사업소득금액이 연 500만 원을 넘으면(사업자등록 시 1원이라도) 피부양자에서 빠질 수 있어요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'njob-health-insurance', cat: 'side', name: 'N잡러 건강보험료 추가 부과 계산기',
    short: '직장인이 부업 소득으로 연 2천만원을 넘기면 추가로 내는 소득월액 건강보험료 계산',
    desc: '직장인 부업 건강보험료 계산기. 회사 월급 외에 사업·임대·이자·배당·기타소득이 연 2,000만원을 넘으면 내는 소득월액보험료(보수 외 소득 건강보험료)를 계산합니다.',
    lead: '직장인이 회사 월급 말고 <strong>다른 소득이 연 2,000만 원</strong>을 넘으면 건강보험료를 더 내요.',
    inputs: [{ id: 'year', type: 'year' },
      { id: 'biz', type: 'money', label: '사업소득금액 (수입 − 경비)', value: 30000000, hint: '부업·프리랜서·유튜브·임대 등 (연)' },
      { id: 'fin', type: 'money', label: '이자·배당 소득 (연)', value: 0, half: true },
      { id: 'etc', type: 'money', label: '기타소득금액 (연)', value: 0, half: true },
      { id: 'half', type: 'money', label: '연금·다른 회사 근로소득 (연)', value: 0, hint: '50%만 반영돼요' }],
    run: function (v, H) {
      var r = H.yr(v.year), fin = (v.fin || 0) > 10000000 ? v.fin : 0;
      var total = (v.biz || 0) + fin + (v.etc || 0) + 0.5 * (v.half || 0), th = H.ext.healthExtraIncomeThreshold;
      if (!H.ok(total)) return null;
      var over = Math.max(0, total - th), health = H.floor10(over / 12 * r.healthWorker * 2), ltc = H.floor10(health * r.ltcRatioOfHealth);
      return {
        tone: over > 0 ? 'bad' : 'ok', title: '매달 추가로 내는 건강보험료', big: H.won(health + ltc),
        lines: [['반영되는 보수 외 소득', H.won(total)], ['2,000만 원 초과분', H.won(over)], ['건강보험료 (' + H.pct(r.healthWorker * 2, 2) + ')', H.won(health)], ['장기요양보험료', H.won(ltc)], ['1년 합계', H.won((health + ltc) * 12), 'total']],
        notes: ['소득월액보험료는 회사가 반을 내주지 않아 본인이 전액 내요. 보통 전년도 소득을 기준으로 11월부터 부과돼요. 이자·배당 합계가 1,000만 원 이하면 반영하지 않았어요.', '공제 기준(연 2,000만 원)을 1,000만 원으로 낮추는 개편안이 발표된 적이 있지만, 이 계산기는 현재 시행 중인 2,000만 원 기준으로 계산해요.'],
        values: { monthly: health + ltc }
      };
    },
    tests: [{ in: { year: 2026, biz: 30000000 }, out: { monthly: 67780 } }, { in: { year: 2026, biz: 15000000, fin: 8000000 }, out: { monthly: 0 } }],
    article: function (H) { return '<h2>소득월액보험료란?</h2><p>직장가입자는 월급(보수)에 대해 건강보험료를 회사와 반씩 내요. 그런데 월급 외에 다른 소득(보수 외 소득)이 <strong>연 2,000만 원을 넘으면</strong> 그 초과분에 대해 건강보험료를 추가로 내는데, 이것이 <strong>소득월액보험료</strong>예요. 회사 부담분이 없어서 요율 ' + H.pct(H.yr(H.Y1).healthWorker * 2, 2) + ' 전체를 본인이 냅니다.</p><h2>반영되는 소득</h2><ul><li>사업소득(부업·프리랜서·임대) — 수입이 아니라 경비를 뺀 소득금액</li><li>이자·배당 소득 — 합계 1,000만 원 초과 시</li><li>기타소득금액</li><li>연금소득·근로소득 — 50%만 반영</li></ul><p class="formula">월 보험료 = (보수 외 소득 − 2,000만 원) ÷ 12 × 건강보험료율 + 장기요양보험료</p><h2>예시</h2><p>부업 사업소득금액 3,000만 원이면 초과분 1,000만 원 ÷ 12 × 7.19% ≈ 월 59,910원 + 장기요양 7,870원 = <strong>월 약 6.8만 원</strong>이에요.</p>'; },
    faqs: [
      { q: '언제부터 부과되나요?', a: '<p>종합소득세 신고 자료가 건강보험공단에 넘어간 뒤, 보통 그해 11월부터 다음 해 10월까지 매달 부과돼요.</p>' },
      { q: '회사에 부업 사실이 알려지나요?', a: '<p>소득월액보험료는 본인에게 따로 고지되고 회사 급여에서 떼지 않아요. 다만 회사의 겸업 규정은 별도로 확인하세요.</p>' },
      { q: '사업 소득이 줄었으면요?', a: '<p>폐업하거나 소득이 줄었다면 공단에 증빙을 내고 조정 신청을 할 수 있어요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'lecture-fee-tax', cat: 'side', name: '강사료 기타소득 vs 사업소득 비교 계산기',
    short: '외부 강의료를 기타소득(8.8%)으로 받을 때와 사업소득(3.3%)으로 받을 때 비교',
    desc: '외부 강사료 세금 계산기. 일시적 강연은 기타소득(필요경비 60%, 원천징수 8.8%), 반복 강의는 사업소득(3.3%). 강의료별 원천징수액과 연간 합계를 비교합니다.',
    lead: '강의료는 <strong>일시적이면 기타소득(8.8%)</strong>, <strong>반복적이면 사업소득(3.3%)</strong>으로 떼요. 두 경우를 비교해 보세요.',
    inputs: [
      { id: 'fee', type: 'money', label: '1회 강의료 (세전)', value: 300000, half: true },
      { id: 'n', type: 'number', label: '1년 강의 횟수', unit: '회', value: 5, half: true }],
    run: function (v, H) {
      if (!H.pos(v.fee)) return null;
      var n = H.ok(v.n) && v.n > 0 ? v.n : 1, otherAmt = v.fee * 0.4;
      var oTax = otherAmt <= 50000 ? 0 : H.floor10(otherAmt * 0.2) + H.floor10(H.floor10(otherAmt * 0.2) * 0.1);
      var bTax = tax33(H, v.fee), annualOther = otherAmt * n;
      return {
        title: '1회 강의료 ' + H.won(v.fee) + ' 기준',
        groups: [{ title: '기타소득 (일시적 강연)', big: H.won(v.fee - oTax), lines: [['원천징수 (8.8%)', H.won(oTax)], ['연 ' + n + '회 원천징수', H.won(oTax * n)], ['연 기타소득금액', H.won(annualOther)]] },
          { title: '사업소득 (반복 강의)', big: H.won(v.fee - bTax), lines: [['원천징수 (3.3%)', H.won(bTax)], ['연 ' + n + '회 원천징수', H.won(bTax * n)]] }],
        alerts: [otherAmt <= 50000 ? ['info', '기타소득금액이 건당 5만 원 이하(강의료 12만 5천 원 이하)라 과세최저한으로 세금이 0원이에요.'] : null,
          annualOther <= 3000000 ? ['info', '연 기타소득금액이 300만 원 이하라 원천징수로 끝내는 분리과세를 선택할 수 있어요.'] : ['warn', '연 기타소득금액이 300만 원을 넘어 다음 해 5월 종합소득세 신고(합산)를 해야 해요.']],
        notes: ['어느 쪽으로 떼는지는 강의를 "계속·반복"하는지로 정해져요. 세금 총액은 다음 해 종합소득세 정산 결과에 따라 달라질 수 있어요.'],
        values: { otherTax: oTax, bizTax: bTax }
      };
    },
    tests: [{ in: { fee: 300000, n: 5 }, out: { otherTax: 26400, bizTax: 9900 } }, { in: { fee: 125000, n: 1 }, out: { otherTax: 0 } }],
    article: function () { return '<h2>기타소득과 사업소득의 차이</h2><div class="table-scroll"><table><thead><tr><th></th><th>기타소득</th><th>사업소득</th></tr></thead><tbody><tr><td>언제?</td><td>일시적·우발적 강연, 심사, 자문</td><td>강의를 계속·반복적으로 하는 강사</td></tr><tr><td>필요경비</td><td>60% 인정</td><td>장부 또는 경비율</td></tr><tr><td>원천징수</td><td>8.8% (소득금액의 22%)</td><td>3.3%</td></tr><tr><td>세금 없는 경우</td><td>기타소득금액 건당 5만 원 이하</td><td>없음</td></tr></tbody></table></div><p class="formula">기타소득 원천징수 = 강의료 × (1 − 60%) × 22% = 강의료 × 8.8%</p><h2>분리과세 선택</h2><p>1년 기타소득금액(강의료의 40%)이 300만 원 이하면 원천징수로 끝내거나 종합소득세에 합산해 신고하는 것 중 유리한 쪽을 고를 수 있어요. 다른 소득이 적다면 합산 신고로 일부를 돌려받기도 해요.</p><h2>예시</h2><p>강의료 30만 원: 기타소득이면 26,400원, 사업소득이면 9,900원을 떼요. 기타소득은 당장 더 떼는 대신 경비 60%가 인정돼 최종 세금은 비슷하거나 적을 수 있어요.</p>'; },
    faqs: [
      { q: '어느 쪽으로 할지 제가 정할 수 있나요?', a: '<p>원칙적으로 강의의 성격(일시적이냐 반복적이냐)으로 정해져요. 같은 기관에서 정기적으로 강의하면 사업소득, 한두 번 초청 강연이면 기타소득이 보통이에요.</p>' },
      { q: '강의료 12만 원이면 세금이 없나요?', a: '<p>기타소득으로 받으면 기타소득금액이 4.8만 원(5만 원 이하)이라 원천징수가 없어요. 사업소득이면 3.3%를 떼요.</p>' },
      { q: '직장인이 외부 강의를 하면요?', a: '<p>기타소득금액이 연 300만 원 이하면 분리과세로 끝낼 수 있어요. 넘으면 근로소득과 합산해 5월에 신고해야 해요.</p>' }
    ]
  }
  ];
  if (isNode) module.exports = list; else root.Engine.register(list);
})(this);
