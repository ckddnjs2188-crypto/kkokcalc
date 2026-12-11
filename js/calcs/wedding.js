/* 결혼·경조사 계산기 */
(function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  function tbl(head, rows) { return '<div class="table-scroll"><table><thead><tr>' + head.map(function (h, i) { return '<th' + (i ? ' class="num"' : '') + '>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td' + (i ? ' class="num"' : '') + '>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; }
  var TIERS = [30000, 50000, 70000, 100000, 150000, 200000, 300000, 500000, 1000000];
  function up(x) { for (var i = 0; i < TIERS.length; i++) if (TIERS[i] >= x) return TIERS[i]; return Math.ceil(x / 100000) * 100000; }
  var REL = [['acq', '얼굴만 아는 지인·SNS 친구', 50000], ['work', '회사 동료', 50000], ['close', '친한 동료·친구', 100000], ['best', '절친·가까운 선후배', 200000], ['family', '가까운 친척·가족', 300000]];
  // 정책대출 (참고값 — 해마다 바뀜) [이름, 부부합산 소득 상한, 맞벌이 소득 상한, 집값(보증금) 상한 수도권, 비수도권, 한도 수도권, 비수도권, 담보·보증금 비율]
  var BUY = [['디딤돌 신혼부부 (생애최초)', 85000000, 85000000, 600000000, 600000000, 400000000, 400000000, 0.8], ['신생아 특례 구입', 130000000, 200000000, 900000000, 900000000, 500000000, 500000000, 0.8]];
  var JEON = [['버팀목 신혼부부 전세', 75000000, 75000000, 400000000, 300000000, 300000000, 200000000, 0.8], ['신생아 특례 버팀목 전세', 130000000, 200000000, 500000000, 400000000, 300000000, 300000000, 0.8]];
  var list = [
  /* ---------------------------------------------------------------- */
  {
    slug: 'wedding-gift-amount', cat: 'wedding', name: '축의금 적정 금액 계산기',
    short: '관계·참석 여부·식대·동반 인원으로 결혼식 축의금 적정 금액 추천',
    desc: '축의금 얼마 계산기. 신랑·신부와의 관계, 결혼식 참석 여부, 예식장 식대, 동반 인원을 넣으면 요즘 기준 축의금 적정 금액을 추천합니다.',
    lead: '축의금 <strong>얼마 내야 할지</strong> 고민될 때, 관계와 식대로 적정 금액을 추천해요.',
    inputs: [{ id: 'rel', type: 'select', label: '관계', value: 'work', options: REL.map(function (r) { return [r[0], r[1]]; }) },
      { id: 'go', type: 'seg', label: '결혼식 참석', value: 'yes', options: [['yes', '참석 (식사)'], ['no', '불참 (송금만)']] },
      { id: 'meal', type: 'money', label: '1인 식대 (모르면 그대로)', value: 70000, when: 'go=yes', half: true }, { id: 'ppl', type: 'number', label: '나 포함 참석 인원', unit: '명', value: 1, min: 1, when: 'go=yes', half: true },
      { id: 'got', type: 'money', label: '내 결혼식 때 받은 금액 (있으면)', value: '' }],
    run: function (v, H) {
      var base = REL.filter(function (r) { return r[0] === v.rel; })[0][2], rec = base, why = '관계 기준 금액이에요.';
      if (v.go === 'yes') { var meal = (v.meal || 0) * (v.ppl || 1); if (meal >= rec) { rec = up(meal + 1); why = '식대(' + H.won(meal) + ')보다 적으면 실례로 느낄 수 있어 한 단계 올렸어요.'; } }
      else if (v.rel !== 'family') { rec = base; why = '불참이면 관계 기준 금액을 송금하는 경우가 많아요.'; }
      if (H.pos(v.got) && v.got > rec) { rec = up(v.got); why = '받은 만큼(또는 그 이상) 돌려주는 게 관례예요.'; }
      return {
        tone: 'ok', title: '추천 축의금', big: H.won(rec), text: why,
        notes: ['어디까지나 흔한 관례를 정리한 참고값이에요. 형편에 맞게 정하고, 정성이 가장 중요해요. 축의금은 3·5·7·10만 원처럼 끊어서 내는 경우가 많아요.'],
        values: { rec: rec }
      };
    },
    tests: [{ in: { rel: 'work', go: 'yes', meal: 70000, ppl: 1 }, out: { rec: 100000 } }, { in: { rel: 'close', go: 'yes', meal: 60000, ppl: 1 }, out: { rec: 100000 } }, { in: { rel: 'close', go: 'yes', meal: 70000, ppl: 2 }, out: { rec: 150000 } }, { in: { rel: 'work', go: 'no' }, out: { rec: 50000 } }, { in: { rel: 'work', go: 'no', got: 100000 }, out: { rec: 100000 } }],
    article: function () { return '<h2>요즘 축의금 기준 (관례)</h2>' + tbl(['관계', '불참', '참석'], [['지인·SNS 친구', '3만~5만 원', '5만~10만 원'], ['회사 동료', '5만 원', '10만 원'], ['친한 동료·친구', '10만 원', '10만~15만 원'], ['절친·가까운 선후배', '20만 원', '20만 원 이상'], ['가까운 친척', '30만 원 이상', '30만 원 이상']]) + '<h2>식대를 고려하는 이유</h2><p>예식장 식대가 1인 6만~8만 원 이상으로 오르면서, 참석해 식사한다면 5만 원은 적다는 인식이 많아졌어요. 그래서 <strong>참석하면 10만 원</strong>이 흔한 기준이 됐어요. 둘이 가면 식대 2인분 이상을 생각하세요.</p><h2>받은 만큼 돌려주기</h2><p>내 결혼식 때 받은 금액이 있다면 그 이상으로 돌려주는 게 일반적이에요. 그 사이 물가가 올랐다면 조금 더 내기도 해요.</p>'; },
    faqs: [
      { q: '짝수 금액은 안 되나요?', a: '<p>예전에는 홀수(3·5·7만 원)를 선호했지만 요즘은 10만·20만 원도 자연스럽게 내요.</p>' },
      { q: '모바일 송금도 괜찮나요?', a: '<p>불참할 때는 모바일 청첩장의 계좌로 송금하는 경우가 많아요. 짧은 축하 메시지를 함께 보내세요.</p>' },
      { q: '부의금은 얼마가 적당해요?', a: '<p><a href="condolence-amount.html">조의금 적정 금액 계산기</a>를 참고하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'wedding-total-cost', cat: 'wedding', name: '결혼 비용 총액 계산기',
    short: '예식장·스드메·예물·예단·신혼여행·혼수 비용을 더하고 축의금을 빼서 실제 결혼 비용 계산',
    desc: '결혼 비용 계산기. 예식장 대관과 식대(보증 인원), 스튜디오·드레스·메이크업, 예물·예단, 신혼여행, 혼수 비용을 더하고 예상 축의금을 빼서 실제 부담하는 결혼 비용을 계산합니다(집 제외).',
    lead: '결혼 준비에 <strong>총 얼마</strong>가 들고, 축의금을 빼면 <strong>실제로 얼마</strong>가 나가는지 계산해요.',
    inputs: [{ id: 'hall', type: 'money', label: '예식장 대관료', value: 3000000, half: true }, { id: 'meal', type: 'money', label: '1인 식대', value: 70000, half: true },
      { id: 'guests', type: 'number', label: '보증 인원 (하객 수)', unit: '명', value: 250, half: true }, { id: 'sdm', type: 'money', label: '스드메 (스튜디오·드레스·메이크업)', value: 4000000, half: true },
      { id: 'ring', type: 'money', label: '예물 (반지 등)', value: 3000000, half: true }, { id: 'yedan', type: 'money', label: '예단·예물 교환 (생략 시 0)', value: 0, half: true },
      { id: 'trip', type: 'money', label: '신혼여행', value: 6000000, half: true }, { id: 'goods', type: 'money', label: '혼수 (가전·가구)', value: 10000000, half: true },
      { id: 'etc', type: 'money', label: '기타 (청첩장·본식 스냅·한복 등)', value: 2000000 },
      { id: 'gift', type: 'money', label: '예상 축의금 합계', value: 20000000 }],
    run: function (v, H) {
      var meal = (v.meal || 0) * (v.guests || 0), cost = (v.hall || 0) + meal + H.sum([v.sdm, v.ring, v.yedan, v.trip, v.goods, v.etc]), net = cost - (v.gift || 0);
      if (!H.pos(cost)) return null;
      return {
        tone: 'ok', title: '결혼 비용 합계 (집 제외)', big: H.won(cost), text: '<b>' + H.man(cost) + '</b> · 축의금 빼면 실제 부담 <b>' + H.man(net) + '</b>',
        lines: [['예식장 (대관 + 식대 ' + (v.guests || 0) + '명)', H.won((v.hall || 0) + meal)], ['스드메', H.won(v.sdm || 0)], ['예물·예단', H.won((v.ring || 0) + (v.yedan || 0))], ['신혼여행', H.won(v.trip || 0)], ['혼수', H.won(v.goods || 0)], ['기타', H.won(v.etc || 0)], ['예상 축의금', '−' + H.won(v.gift || 0)]],
        notes: ['스드메는 기본 가격 외에 원본·수정·드레스 피팅비 같은 추가금이 붙는 경우가 많아요. 계약 전 추가금 목록을 꼭 받아 두세요. 신혼집 마련 비용은 빠져 있어요.'],
        values: { cost: cost, net: net }
      };
    },
    tests: [{ in: { hall: 3000000, meal: 70000, guests: 250, sdm: 4000000, ring: 3000000, yedan: 0, trip: 6000000, goods: 10000000, etc: 2000000, gift: 20000000 }, out: { cost: 45500000, net: 25500000 } }],
    article: function () { return '<h2>결혼 비용 항목</h2><ul><li><strong>예식장</strong>: 대관료 + 식대 × 보증 인원 — 가장 큰 비용</li><li><strong>스드메</strong>: 스튜디오 촬영·드레스·메이크업 패키지 + 추가금</li><li><strong>예물·예단</strong>: 요즘은 생략하거나 간소화하는 경우가 많아요</li><li><strong>신혼여행</strong>, <strong>혼수</strong>(가전·가구)</li></ul><p class="formula">실제 부담 = 예식장 + 스드메 + 예물·예단 + 신혼여행 + 혼수 + 기타 − 축의금</p><h2>예시</h2><p>하객 250명(식대 7만 원)이면 식대만 1,750만 원이에요. 위 기본값으로 총 4,550만 원, 축의금 2,000만 원을 빼면 실제 부담은 약 2,550만 원이에요.</p><h2>줄이는 방법</h2><ul><li>보증 인원을 현실적으로 잡기 (적게 오면 그대로 손해)</li><li>비수기·평일·오전 예식 할인</li><li>스몰웨딩, 공공 예식장 활용</li></ul>'; },
    faqs: [
      { q: '축의금은 누구 돈이에요?', a: '<p>보통 각자 부모님 손님 축의금은 부모님께, 본인 손님 축의금은 부부가 갖는 경우가 많지만 집안마다 달라요. 미리 상의하세요.</p>' },
      { q: '결혼하면 받는 혜택이 있나요?', a: '<p>결혼세액공제(혼인신고 시 1인 50만 원, 2024~2026년 혼인신고), 신혼부부 정책대출 등이 있어요. <a href="newlywed-loan-limit.html">신혼부부 대출 한도 계산기</a>를 확인하세요.</p>' },
      { q: '축의금 적정 금액은?', a: '<p><a href="wedding-gift-amount.html">축의금 적정 금액 계산기</a>를 참고하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'condolence-amount', cat: 'wedding', name: '조의금(부의금) 적정 금액 계산기',
    short: '고인·상주와의 관계로 장례식 조의금 적정 금액과 봉투 쓰는 법 안내',
    desc: '부의금 얼마 계산기. 상주(유족)와의 관계와 친밀도, 조문 여부를 넣으면 흔히 내는 조의금 적정 금액(3·5·10만원 등)을 추천하고 봉투 쓰는 법을 알려줍니다.',
    lead: '장례식 <strong>조의금 얼마</strong> 내야 할지 관계에 맞게 추천해요.',
    inputs: [{ id: 'rel', type: 'select', label: '상주와의 관계', value: 'work', options: [['acq', '아는 사이·거래처'], ['work', '회사 동료·선후배'], ['close', '친한 친구·가까운 동료'], ['best', '절친·은사'], ['family', '친척']] },
      { id: 'go', type: 'seg', label: '조문', value: 'yes', options: [['yes', '직접 조문'], ['no', '못 가고 송금']] }],
    run: function (v, H) {
      var a = { acq: 30000, work: 50000, close: 100000, best: 100000, family: 200000 }[v.rel] || 50000;
      return {
        tone: 'ok', title: '추천 조의금', big: H.won(a), text: v.rel === 'best' ? '아주 가까운 사이면 20만 원 이상 내기도 해요.' : v.go === 'no' ? '못 가더라도 같은 금액을 보내고 위로 문자를 함께 보내세요.' : '',
        notes: ['조의금은 3·5·7·10만 원처럼 홀수 단위(10만 원 이상은 10만 원 단위)로 내는 관례가 있어요. 회사·모임에서 함께 내는 경우 따로 낼지 확인하세요.'],
        values: { amt: a }
      };
    },
    tests: [{ in: { rel: 'work', go: 'yes' }, out: { amt: 50000 } }, { in: { rel: 'close', go: 'no' }, out: { amt: 100000 } }],
    article: function () { return '<h2>조의금 관례 (참고)</h2>' + tbl(['관계', '금액'], [['아는 사이·거래처', '3만~5만 원'], ['회사 동료·선후배', '5만 원'], ['친한 친구·가까운 동료', '10만 원'], ['절친·은사', '10만~20만 원'], ['친척', '20만 원 이상']]) + '<h2>봉투 쓰는 법</h2><ul><li>앞면: 賻儀(부의), 謹弔(근조), 追慕(추모) 중 하나</li><li>뒷면 왼쪽 아래: 이름 (필요하면 회사·소속)</li><li>새 지폐보다는 깨끗한 일반 지폐를 써요</li></ul><h2>못 갈 때</h2><p>계좌로 보내고 "삼가 고인의 명복을 빕니다" 같은 짧은 위로 메시지를 함께 보내요.</p>'; },
    faqs: [
      { q: '4만 원은 안 되나요?', a: '<p>숫자 4를 피하는 관례가 있어서 3만 원이나 5만 원을 많이 내요.</p>' },
      { q: '종교가 다르면 봉투 문구를 바꿔야 하나요?', a: '<p>기독교는 "謹弔(근조)"·"召天(소천)", 천주교는 "仙逝(선종)" 등을 쓰기도 하지만 "賻儀"는 어디서나 무난해요.</p>' },
      { q: '축의금도 계산할 수 있나요?', a: '<p><a href="wedding-gift-amount.html">축의금 적정 금액 계산기</a>를 이용하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'newlywed-loan-limit', cat: 'wedding', name: '신혼부부 정책대출 한도 계산기',
    short: '부부합산 소득·집값(전세금)·지역으로 디딤돌·버팀목·신생아 특례대출 자격과 최대 한도 추정',
    desc: '신혼부부 대출 한도 계산기. 집 구입(디딤돌 신혼·신생아 특례)과 전세(버팀목 신혼·신생아 특례)별로 부부합산 소득, 순자산, 주택가격·보증금, 수도권 여부를 넣어 자격과 최대 대출 한도를 추정합니다.',
    lead: '신혼부부 <strong>정책대출 자격</strong>과 <strong>최대 한도</strong>를 대략 확인해요. 신청 전 주택도시기금에서 꼭 다시 확인하세요.',
    inputs: [{ id: 'purpose', type: 'seg', label: '대출 목적', value: 'jeonse', options: [['jeonse', '전세'], ['buy', '집 구입']] },
      { id: 'inc', type: 'money', label: '부부합산 연소득 (세전)', value: 70000000, half: true }, { id: 'asset', type: 'money', label: '부부합산 순자산', value: 200000000, half: true },
      { id: 'price', type: 'money', label: '주택가격 또는 전세 보증금', value: 300000000 },
      { id: 'capital', type: 'seg', label: '지역', value: 'yes', options: [['yes', '수도권'], ['no', '비수도권']] },
      { id: 'dual', type: 'check', label: '맞벌이' }, { id: 'baby', type: 'check', label: '최근 2년 안에 출산(입양)' }],
    run: function (v, H) {
      if (!H.pos(v.inc, v.price)) return null;
      var buy = v.purpose === 'buy', tab = buy ? BUY : JEON, cap = v.capital === 'yes', assetLim = buy ? 511000000 : 345000000, out = [];
      tab.forEach(function (p, i) {
        if (i === 1 && !v.baby) return out.push([p[0], '출산 요건 없음']);
        var incLim = v.dual ? p[2] : p[1], why = [];
        if (v.inc > incLim) why.push('소득 ' + H.man(incLim) + ' 초과');
        if (H.ok(v.asset) && v.asset > assetLim) why.push('순자산 ' + H.man(assetLim) + ' 초과');
        if (v.price > (cap ? p[3] : p[4])) why.push((buy ? '집값 ' : '보증금 ') + H.man(cap ? p[3] : p[4]) + ' 초과');
        out.push([p[0], why.length ? '<span style="color:#b91c1c">대상 아님</span> (' + why.join(', ') + ')' : '<b>최대 ' + H.man(Math.min(cap ? p[5] : p[6], v.price * p[7])) + '</b>']);
      });
      var best = 0; tab.forEach(function (p, i) { if (i === 1 && !v.baby) return; var incLim = v.dual ? p[2] : p[1]; if (v.inc <= incLim && !(H.ok(v.asset) && v.asset > assetLim) && v.price <= (cap ? p[3] : p[4])) best = Math.max(best, Math.min(cap ? p[5] : p[6], v.price * p[7])); });
      return {
        tone: best ? 'ok' : 'bad', title: (buy ? '구입' : '전세') + ' 정책대출 최대 한도 (추정)', big: best ? H.won(best) : '대상 상품 없음',
        lines: out,
        notes: ['2026년 무렵 알려진 기준(블로그·보도 정리)으로 만든 참고값이에요. 소득·자산·한도·금리는 자주 바뀌고, 실제 한도는 DSR·LTV·보증 심사·생애최초 여부에 따라 줄어들 수 있어요. 신청 전 주택도시기금(기금e든든)에서 반드시 확인하세요.'],
        values: { best: best }
      };
    },
    tests: [{ in: { purpose: 'jeonse', inc: 70000000, asset: 200000000, price: 300000000, capital: 'yes', dual: false, baby: false }, out: { best: 240000000 } },
      { in: { purpose: 'buy', inc: 70000000, asset: 200000000, price: 500000000, capital: 'yes', dual: false, baby: false }, out: { best: 400000000 } },
      { in: { purpose: 'buy', inc: 150000000, asset: 300000000, price: 800000000, capital: 'yes', dual: true, baby: true }, out: { best: 500000000 } },
      { in: { purpose: 'jeonse', inc: 90000000, asset: 100000000, price: 300000000, capital: 'yes', dual: false, baby: false }, out: { best: 0 } }],
    article: function () { return '<h2>신혼부부가 많이 쓰는 정책대출 (참고값)</h2>' + tbl(['상품', '소득 (부부합산)', '집값·보증금', '최대 한도'], [['디딤돌 신혼 (구입)', '8,500만 원 이하', '6억 원 이하', '4억 원 (생애최초)'], ['신생아 특례 (구입)', '1.3억 (맞벌이 2억) 이하', '9억 원 이하', '5억 원'], ['버팀목 신혼 (전세)', '7,500만 원 이하', '수도권 4억·지방 3억 이하', '수도권 3억·지방 2억'], ['신생아 특례 (전세)', '1.3억 (맞벌이 2억) 이하', '수도권 5억·지방 4억 이하', '3억 원']]) + '<p>순자산 기준(2026년 구입 5.11억, 전세 3.45억 원 이하)도 함께 봐요. 한도는 주택가격(보증금)의 80% 안에서 정해져요.</p><h2>신혼부부 기준</h2><p>보통 혼인신고 7년 이내 또는 3개월 안에 결혼 예정인 예비 신혼부부가 대상이에요. 무주택 세대주여야 해요.</p><h2>계산 예시</h2><p>수도권 전세 3억 원, 소득 7,000만 원이면 버팀목 신혼 대상으로 보증금의 80%인 <strong>2.4억 원</strong>까지 가능(추정)해요.</p>'; },
    faqs: [
      { q: '정확한 한도는 어디서 확인해요?', a: '<p>주택도시기금 누리집의 "대출 자격 확인"과 취급 은행 상담에서 확인할 수 있어요.</p>' },
      { q: '금리는 얼마예요?', a: '<p>소득 구간·대출 기간·우대 조건에 따라 연 1~3%대로 정해져요. 이자 부담은 <a href="jeonse-loan-interest.html">전세대출 이자 계산기</a>로 계산해 보세요.</p>' },
      { q: '결혼 비용도 계산할 수 있나요?', a: '<p><a href="wedding-total-cost.html">결혼 비용 총액 계산기</a>를 이용하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'anniversary', cat: 'wedding', name: '기념일 계산기 (100일·1주년)',
    short: '사귄 날·결혼한 날로 오늘이 며칠째인지, 100일·200일·1주년 등 다가오는 기념일 날짜 계산',
    desc: '기념일 계산기. 연애 시작일이나 결혼기념일을 넣으면 오늘이 며칠째인지(D+), 100일·200일·300일·500일·1000일과 1주년·2주년 날짜와 요일을 계산합니다.',
    lead: '처음 만난 날을 넣으면 <strong>오늘이 며칠째</strong>인지, <strong>다가오는 기념일</strong>이 언제인지 알려줘요.',
    inputs: [{ id: 'start', type: 'date', label: '시작한 날 (사귄 날·결혼한 날)', value: 'today-50d' }, { id: 'now', type: 'date', label: '기준일 (보통 오늘)', value: 'today' }],
    run: function (v, H) {
      var s = H.d(v.start), n = H.d(v.now) || H.today(); if (!s) return null;
      var d = H.days(s, n) + 1, ev = [];
      [100, 200, 300, 500, 1000, 2000, 3000].forEach(function (k) { ev.push([k + '일', H.addDays(s, k - 1)]); });
      for (var y = 1; y <= 10; y++) ev.push([y + '주년', H.addMonths(s, y * 12)]);
      ev.sort(function (a, b) { return a[1] - b[1]; });
      var up = ev.filter(function (e) { return e[1] >= n; }).slice(0, 6);
      return {
        tone: 'ok', title: H.kdate(s) + '부터', big: d >= 1 ? d + '일째' : 'D' + (d - 1), text: up.length ? '다음 기념일: <b>' + up[0][0] + '</b> ' + H.kdate(up[0][1]) + ' (' + H.wd(up[0][1]) + ') · <b>D-' + H.days(n, up[0][1]) + '</b>' : '',
        lines: up.map(function (e) { return [e[0], H.kdate(e[1]) + ' (' + H.wd(e[1]) + ')']; }),
        notes: ['사귄 날을 1일로 세는 방식이에요(100일 = 시작일 + 99일). 주년은 같은 날짜로 계산해요.'],
        values: { d: d, d100: H.iso(H.addDays(s, 99)) }
      };
    },
    tests: [{ in: { start: '2026-01-01', now: '2026-01-01' }, out: { d: 1, d100: '2026-04-10' } }, { in: { start: '2026-01-01', now: '2026-04-10' }, out: { d: 100 } }],
    article: function () { return '<h2>기념일 세는 법</h2><p>연애 기념일은 보통 <strong>사귄 날을 1일</strong>로 세요. 그래서 100일은 시작일로부터 99일 뒤예요.</p><p class="formula">N일 기념일 = 시작일 + (N − 1)일<br>오늘 며칠째 = 오늘 − 시작일 + 1</p><h2>예시</h2><p>2026년 1월 1일에 사귀기 시작했다면 100일은 4월 10일, 200일은 7월 19일, 1주년은 2027년 1월 1일이에요.</p><h2>결혼기념일 이름</h2><ul><li>1주년 지혼식 · 5주년 목혼식 · 10주년 석혼식</li><li>25주년 은혼식 · 50주년 금혼식</li></ul>'; },
    faqs: [
      { q: '시작한 날을 0일로 세면요?', a: '<p>그 경우 결과에서 하루씩 빼면 돼요. 커플끼리 정한 방식으로 세세요.</p>' },
      { q: '음력 기념일도 계산되나요?', a: '<p>이 계산기는 양력 기준이에요.</p>' },
      { q: '결혼 준비 비용도 궁금해요', a: '<p><a href="wedding-total-cost.html">결혼 비용 총액 계산기</a>를 이용하세요.</p>' }
    ]
  }
  ];
  if (isNode) module.exports = list; else root.Engine.register(list);
})(this);
