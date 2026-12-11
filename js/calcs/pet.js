/* 반려동물 계산기 */
(function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  function tbl(head, rows) { return '<div class="table-scroll"><table><thead><tr>' + head.map(function (h, i) { return '<th' + (i ? ' class="num"' : '') + '>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td' + (i ? ' class="num"' : '') + '>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; }
  var STEP = { small: 4, medium: 5, large: 6 };
  function dogTable(age, size) { if (age <= 0) return 0; if (age <= 1) return 15 * age; if (age <= 2) return 15 + 9 * (age - 1); return 24 + STEP[size] * (age - 2); }
  var FACT = [[1.2, '중성화한 성묘'], [1.4, '중성화 안 한 성묘'], [1.0, '살찌기 쉬운 성묘·실내 생활'], [0.8, '다이어트 중 (목표 체중 기준)'], [2.5, '아기 고양이 (4~12개월)']];
  var list = [
  /* ---------------------------------------------------------------- */
  {
    slug: 'dog-age', cat: 'pet', name: '강아지 나이 사람 나이 환산기',
    short: '강아지 나이를 크기별 표와 DNA 연구 공식(16·ln(나이)+31)으로 사람 나이로 환산',
    desc: '강아지 사람 나이 계산기. 강아지 나이와 크기(소형·중형·대형)를 넣으면 수의사들이 쓰는 크기별 환산표와 2019년 DNA 메틸화 연구 공식(16 × ln(나이) + 31)으로 사람 나이를 계산합니다.',
    lead: '우리 강아지가 <strong>사람으로 치면 몇 살</strong>인지 두 가지 방법으로 계산해요.',
    inputs: [{ id: 'age', type: 'number', label: '강아지 나이', unit: '살', value: 3, step: 0.5, max: 25 },
      { id: 'size', type: 'seg', label: '크기 (다 자란 몸무게)', value: 'small', options: [['small', '소형 (~10kg)'], ['medium', '중형 (10~25kg)'], ['large', '대형 (25kg~)']] }],
    run: function (v, H) {
      if (!H.pos(v.age)) return null;
      var t = dogTable(v.age, v.size), ln = v.age >= 1 ? 16 * Math.log(v.age) + 31 : null;
      return {
        tone: 'ok', title: v.age + '살 강아지는 사람 나이로', big: '약 ' + Math.round(t) + '세', text: '크기별 환산표 기준' + (ln ? ' · DNA 연구 공식으로는 <b>약 ' + Math.round(ln) + '세</b>' : ''),
        lines: [['첫 1년', '사람 15세'], ['2살까지', '사람 24세'], ['그 뒤 1년마다', '+' + STEP[v.size] + '세 (' + { small: '소형', medium: '중형', large: '대형' }[v.size] + ')']],
        notes: ['DNA 공식(UC 샌디에이고 2019, 래브라도 연구)은 1살 이상에 써요. 어린 강아지가 빨리 자라는 걸 잘 반영하지만 견종 차이는 반영하지 못해요. 크기별 표는 대형견이 더 빨리 늙는 점을 반영한 대략값이에요.'],
        values: { table: Math.round(t), ln: ln ? H.round(ln, 1) : null }
      };
    },
    tests: [{ in: { age: 3, size: 'small' }, out: { table: 28, ln: 48.6 } }, { in: { age: 10, size: 'large' }, out: { table: 72 } }, { in: { age: 1, size: 'medium' }, out: { table: 15, ln: 31 } }],
    article: function () { return '<h2>"강아지 1년 = 사람 7년"은 틀려요</h2><p>강아지는 첫 1~2년 동안 아주 빨리 자라고, 그 뒤로는 천천히 나이 들어요. 또 대형견일수록 더 빨리 늙어요.</p><h2>크기별 환산표 (대략)</h2>' + tbl(['강아지 나이', '소형', '중형', '대형'], [1, 2, 5, 8, 10, 12, 15].map(function (a) { return [a + '살', Math.round(dogTable(a, 'small')) + '세', Math.round(dogTable(a, 'medium')) + '세', Math.round(dogTable(a, 'large')) + '세']; })) + '<h2>DNA 연구 공식</h2><p class="formula">사람 나이 = 16 × ln(강아지 나이) + 31</p><p>2019년 미국 UC 샌디에이고 연구팀이 DNA 메틸화(노화 시계)를 비교해 만든 공식이에요. 1살 강아지 = 31세, 4살 ≈ 53세로, 어릴 때 빠르게 나이 드는 걸 보여줘요.</p>'; },
    faqs: [
      { q: '몇 살부터 노견인가요?', a: '<p>보통 소형견 10살, 중형견 8살, 대형견 6~7살부터 노령으로 보고 건강검진 횟수를 늘려요.</p>' },
      { q: '고양이도 계산할 수 있나요?', a: '<p>고양이는 첫해 15세, 2살 24세, 이후 1년마다 약 4세씩 더하는 방식이 흔해요(소형견 표와 비슷).</p>' },
      { q: '1년 양육비가 궁금해요', a: '<p><a href="pet-yearly-cost.html">반려동물 1년 양육비 계산기</a>를 이용하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'cat-food', cat: 'pet', name: '고양이 사료 급여량 계산기',
    short: '체중과 생활 상태로 하루 필요 칼로리(RER×계수)와 사료 그램 수 계산',
    desc: '고양이 사료량 계산기. 체중(kg)으로 기초 에너지 요구량(RER = 70 × 체중^0.75)을 구하고 중성화·나이·다이어트 계수를 곱해 하루 필요 칼로리와 사료 칼로리(kcal/kg)에 맞는 하루 급여량(g)을 계산합니다.',
    lead: '우리 고양이 <strong>하루 사료 몇 g</strong>을 줘야 하는지 계산해요.',
    inputs: [{ id: 'kg', type: 'number', label: '체중', unit: 'kg', value: 4, step: 0.1, half: true }, { id: 'f', type: 'select', label: '상태', value: 1.2, half: true, options: FACT },
      { id: 'kcal', type: 'number', label: '사료 열량 (포장지 표시)', unit: 'kcal/kg', value: 3800 }, { id: 'meals', type: 'number', label: '하루 급여 횟수', unit: '회', value: 2, min: 1 },
      { id: 'snack', type: 'number', label: '간식 열량 (하루)', unit: 'kcal', value: 0 }],
    run: function (v, H) {
      if (!H.pos(v.kg, v.kcal)) return null;
      var rer = 70 * Math.pow(v.kg, 0.75), der = rer * (+v.f), food = Math.max(0, der - (v.snack || 0)), g = food / v.kcal * 1000;
      return {
        tone: 'ok', title: '하루 사료량', big: '약 ' + H.round(g, 0) + 'g', text: '하루 필요 열량 <b>' + Math.round(der) + 'kcal</b> · ' + (v.meals || 1) + '번에 나누면 1회 <b>' + H.round(g / (v.meals || 1), 0) + 'g</b>',
        lines: [['기초 에너지 (RER)', Math.round(rer) + 'kcal'], ['상태 계수', (+v.f) + ' 배'], v.snack ? ['간식 열량 빼기', '−' + v.snack + 'kcal'] : null],
        notes: ['간식은 하루 열량의 10% 이내가 좋아요. 개체 차이가 크니 2~4주마다 체중을 재서 양을 조절하고, 질환이 있으면 수의사와 상담하세요.'],
        values: { der: Math.round(der), g: H.round(g, 1) }
      };
    },
    tests: [{ in: { kg: 4, f: '1.2', kcal: 3800, meals: 2, snack: 0 }, out: { der: 238, g: 62.5 } }],
    article: function () { return '<h2>계산 방법</h2><p class="formula">RER(기초 에너지) = 70 × 체중(kg)<sup>0.75</sup><br>하루 필요 열량 = RER × 상태 계수<br>사료량(g) = 필요 열량 ÷ 사료 열량(kcal/kg) × 1,000</p><h2>상태 계수</h2>' + tbl(['상태', '계수'], FACT.map(function (f) { return [f[1], f[0] + '']; })) + '<h2>예시</h2><p>중성화한 4kg 성묘: RER 약 198kcal × 1.2 = 238kcal. 사료가 3,800kcal/kg이면 하루 <strong>약 62g</strong>, 2번 나눠 31g씩이에요.</p><h2>습식 사료를 섞으면?</h2><p>습식 캔의 열량(kcal)을 간식 칸에 넣으면 그만큼 건사료를 줄인 양이 나와요.</p>'; },
    faqs: [
      { q: '포장지 급여량과 달라요', a: '<p>포장지 표는 활동량이 많은 기준이라 실내 중성화 고양이에게는 많을 수 있어요. 체중 변화를 보며 조절하세요.</p>' },
      { q: '비만인지 어떻게 알아요?', a: '<p>위에서 봤을 때 허리 라인이 안 보이고 갈비뼈가 잘 만져지지 않으면 과체중일 수 있어요. 목표 체중으로 계산해 다이어트 계수를 쓰세요.</p>' },
      { q: '물은 얼마나 마셔야 해요?', a: '<p>하루 체중 1kg당 약 40~60ml가 권장돼요. 4kg이면 160~240ml(습식 사료 수분 포함).</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'pet-yearly-cost', cat: 'pet', name: '반려동물 1년 양육비 계산기',
    short: '사료·간식·모래·미용·예방접종·검진·보험료로 강아지·고양이 1년·평생 양육비 계산',
    desc: '반려동물 양육비 계산기. 사료, 간식, 배변패드·모래, 미용, 예방접종·심장사상충 약, 건강검진, 펫보험료, 기타 용품비를 넣어 1년 양육비와 남은 수명 동안의 평생 양육비를 계산합니다.',
    lead: '강아지·고양이 한 마리 키우는 데 <strong>1년에 얼마</strong>가 드는지 계산해요.',
    inputs: [{ id: 'food', type: 'money', label: '사료 (월)', value: 50000, half: true }, { id: 'snack', type: 'money', label: '간식 (월)', value: 20000, half: true },
      { id: 'pad', type: 'money', label: '배변패드·모래 (월)', value: 20000, half: true }, { id: 'groom', type: 'money', label: '미용 (월 평균)', value: 30000, half: true },
      { id: 'ins', type: 'money', label: '펫보험 (월)', value: 0, half: true }, { id: 'med', type: 'money', label: '예방약·심장사상충 (월)', value: 15000, half: true },
      { id: 'vac', type: 'money', label: '예방접종·건강검진 (연)', value: 300000, half: true }, { id: 'etc', type: 'money', label: '장난감·용품·기타 (연)', value: 200000, half: true },
      { id: 'years', type: 'number', label: '앞으로 함께할 기간 (예상)', unit: '년', value: 12 }],
    run: function (v, H) {
      var m = H.sum([v.food, v.snack, v.pad, v.groom, v.ins, v.med]), y = m * 12 + H.sum([v.vac, v.etc]); if (!H.pos(y)) return null;
      return {
        tone: 'ok', title: '1년 양육비', big: H.won(y), text: '한 달 평균 <b>' + H.won(y / 12) + '</b> · ' + (v.years || 0) + '년이면 <b>' + H.man(y * (v.years || 0)) + '</b>',
        lines: [['매달 드는 비용 × 12', H.won(m * 12)], ['1년에 한두 번 드는 비용', H.won(H.sum([v.vac, v.etc]))]],
        notes: ['큰 병이나 수술(수십만~수백만 원), 노령기 의료비는 빠져 있어요. 비상금을 따로 모으거나 펫보험을 검토하세요 → <a href="pet-insurance.html">펫보험 손익 계산기</a>'],
        values: { y: y }
      };
    },
    tests: [{ in: { food: 50000, snack: 20000, pad: 20000, groom: 30000, ins: 0, med: 15000, vac: 300000, etc: 200000, years: 12 }, out: { y: 2120000 } }],
    article: function () { return '<h2>양육비 항목</h2><ul><li><strong>매달</strong>: 사료, 간식, 배변패드·모래, 미용, 예방약, 보험료</li><li><strong>1년에 한두 번</strong>: 예방접종, 건강검진, 장난감·용품 교체</li><li><strong>예상 못 한 비용</strong>: 질병·수술·응급 진료</li></ul><h2>예시</h2><p>위 기본값 기준 1년 <strong>약 212만 원</strong>, 12년이면 약 2,544만 원이에요. 노령기에는 의료비가 크게 늘어요.</p><h2>입양 전 체크</h2><p>처음에는 입양비·중성화 수술·기본 용품(이동장·방석·화장실 등) 비용이 추가로 들어요. 동물등록(강아지 의무)도 잊지 마세요.</p>'; },
    faqs: [
      { q: '고양이가 강아지보다 덜 드나요?', a: '<p>미용·산책 용품이 적어 보통 조금 덜 들지만, 모래·스크래쳐 등 고양이만의 비용이 있어요.</p>' },
      { q: '동물병원비는 왜 병원마다 달라요?', a: '<p>동물병원 진료비는 자율 가격이라 차이가 커요. 2024년부터 주요 진료비 게시가 의무화돼 미리 비교할 수 있어요.</p>' },
      { q: '사료량이 궁금해요', a: '<p>고양이는 <a href="cat-food.html">고양이 사료 급여량 계산기</a>로 계산해 보세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'pet-insurance', cat: 'pet', name: '펫보험 손익 계산기',
    short: '월 보험료와 예상 병원비·보장 비율·자기부담금으로 펫보험이 이득인지 계산',
    desc: '펫보험 계산기. 월 보험료, 1년 예상 병원비와 진료 횟수, 보장 비율(50~90%), 1회 자기부담금, 연간 보장 한도를 넣어 1년 동안 받는 보험금과 낸 보험료를 비교합니다.',
    lead: '펫보험이 <strong>내 경우에 이득인지</strong> 예상 병원비로 계산해요.',
    inputs: [{ id: 'prem', type: 'money', label: '월 보험료', value: 40000, half: true }, { id: 'bill', type: 'money', label: '1년 예상 병원비', value: 1000000, half: true },
      { id: 'visits', type: 'number', label: '진료 횟수 (연)', unit: '회', value: 5, half: true }, { id: 'ratio', type: 'number', label: '보장 비율', unit: '%', value: 70, half: true },
      { id: 'ded', type: 'money', label: '1회 자기부담금', value: 10000, half: true }, { id: 'cap', type: 'money', label: '연간 보장 한도', value: 5000000, half: true }],
    run: function (v, H) {
      if (!H.ok(v.bill, v.prem)) return null;
      var pay = Math.min(v.cap || Infinity, Math.max(0, v.bill - (v.ded || 0) * (v.visits || 0)) * (v.ratio || 0) / 100), cost = v.prem * 12, net = pay - cost;
      var be = (v.ratio || 0) ? cost / ((v.ratio || 0) / 100) + (v.ded || 0) * (v.visits || 0) : 0;
      return {
        tone: net >= 0 ? 'ok' : 'bad', title: net >= 0 ? '보험이 이득' : '보험료가 더 많아요', big: (net >= 0 ? '+' : '−') + H.won(Math.abs(net)),
        lines: [['1년 보험료', H.won(cost)], ['받을 보험금 (예상)', H.won(pay)], ['본전이 되는 1년 병원비', H.won(be), 'total']],
        notes: ['보험은 평균 손익보다 "큰 병·수술비 대비"가 목적이에요. 슬개골·피부병 등 보장 제외 질환, 가입 나이 제한, 갱신 시 보험료 인상을 꼭 확인하세요.'],
        values: { pay: Math.round(pay), net: Math.round(net) }
      };
    },
    tests: [{ in: { prem: 40000, bill: 1000000, visits: 5, ratio: 70, ded: 10000, cap: 5000000 }, out: { pay: 665000, net: 185000 } }],
    article: function () { return '<h2>계산 방법</h2><p class="formula">보험금 = (병원비 − 자기부담금 × 진료 횟수) × 보장 비율 (연간 한도 안)<br>손익 = 보험금 − 1년 보험료</p><h2>예시</h2><p>월 4만 원(연 48만 원), 1년 병원비 100만 원(5회), 보장 70%, 자기부담 1만 원이면 보험금 66.5만 원으로 18.5만 원 이득이에요. 병원비가 약 74만 원 이하라면 보험료가 더 많아요.</p><h2>가입 전 확인할 것</h2><ul><li>보장 제외 질환 (선천성·기왕증·슬개골 탈구 등)</li><li>가입 가능 나이와 갱신 주기·인상률</li><li>1일·1회·연간 보장 한도</li></ul>'; },
    faqs: [
      { q: '어릴 때 가입하는 게 좋나요?', a: '<p>나이가 들면 가입이 거절되거나 보험료가 비싸져요. 건강할 때 가입하면 보장 범위가 넓어요.</p>' },
      { q: '보험료를 적금으로 모으는 게 낫지 않나요?', a: '<p>평소 병원비만 보면 적금이 나을 수 있지만, 수백만 원짜리 수술이 갑자기 생기면 보험이 큰 도움이 돼요. 비상금 규모에 따라 정하세요.</p>' },
      { q: '1년 양육비 전체가 궁금해요', a: '<p><a href="pet-yearly-cost.html">반려동물 1년 양육비 계산기</a>를 이용하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'dog-neuter-timing', cat: 'pet', name: '강아지 중성화 시기 계산기',
    short: '생일과 다 자란 크기로 강아지 중성화 수술 권장 시기(날짜 범위) 계산',
    desc: '강아지 중성화 시기 계산기. 강아지 생일과 성견 크기(소형·중형·대형)를 넣으면 일반적으로 권장되는 중성화 수술 시기(소형 6~9개월, 중형 6~12개월, 대형 12~18개월)를 날짜로 계산합니다.',
    lead: '우리 강아지 <strong>중성화 수술 언제</strong> 하면 좋을지 날짜로 알려줘요.',
    inputs: [{ id: 'birth', type: 'date', label: '강아지 생일', value: 'today-3m' },
      { id: 'size', type: 'seg', label: '다 자랐을 때 크기', value: 'small', options: [['small', '소형 (~10kg)'], ['medium', '중형 (10~25kg)'], ['large', '대형 (25kg~)']] },
      { id: 'now', type: 'date', label: '기준일 (보통 오늘)', value: 'today' }],
    run: function (v, H) {
      var b = H.d(v.birth), n = H.d(v.now) || H.today(); if (!b) return null;
      var r = { small: [6, 9], medium: [6, 12], large: [12, 18] }[v.size], a = H.addMonths(b, r[0]), z = H.addMonths(b, r[1]);
      var st = n < a ? 'D-' + H.days(n, a) + ' (아직 이르지만 미리 병원 상담을 받아 보세요)' : n <= z ? '<b>지금이 권장 시기예요</b>' : '권장 시기가 지났지만 성견도 수술할 수 있어요. 수의사와 상담하세요.';
      return {
        tone: 'ok', title: '권장 시기 (' + r[0] + '~' + r[1] + '개월)', big: H.kdate(a) + ' ~ ' + H.kdate(z), text: st,
        lines: [['지금 나이', H.monthsBetween(b, n) + '개월']],
        notes: ['최근 연구는 대형견은 성장판이 닫힌 뒤(12~18개월) 수술하는 게 관절 질환 위험을 줄일 수 있다고 봐요. 암컷은 첫 발정 전후 시기에 따라 유선종양 예방 효과가 달라져요. 견종·건강 상태에 따라 수의사와 결정하세요.'],
        values: { from: H.iso(a), to: H.iso(z) }
      };
    },
    tests: [{ in: { birth: '2026-01-01', size: 'small', now: '2026-03-01' }, out: { from: '2026-07-01', to: '2026-10-01' } }, { in: { birth: '2026-01-31', size: 'large', now: '2026-03-01' }, out: { from: '2027-01-31', to: '2027-07-31' } }],
    article: function () { return '<h2>크기별 권장 시기 (일반적인 기준)</h2>' + tbl(['크기', '권장 시기'], [['소형견 (~10kg)', '생후 6~9개월'], ['중형견 (10~25kg)', '생후 6~12개월'], ['대형견 (25kg~)', '생후 12~18개월 (성장판이 닫힌 뒤)']]) + '<h2>중성화의 장점</h2><ul><li>암컷: 자궁축농증 예방, 유선종양 위험 감소 (첫 발정 전 수술 시 효과 큼)</li><li>수컷: 고환 질환·전립선 질환 예방, 마킹·공격성 감소에 도움</li></ul><h2>수술 전후 체크</h2><p>수술 전 혈액검사와 금식(보통 8~12시간), 수술 후 넥카라·핥음 방지, 10일 전후 실밥 제거가 일반적이에요. 수술 뒤에는 필요 열량이 줄어 살찌기 쉬우니 사료량을 조절하세요.</p>'; },
    faqs: [
      { q: '수술비는 얼마예요?', a: '<p>병원·체중·성별에 따라 다르지만 수컷이 암컷보다 저렴해요. 지자체 중성화 지원 사업이 있는지도 확인해 보세요.</p>' },
      { q: '발정 중에도 할 수 있나요?', a: '<p>발정 중에는 출혈 위험이 커서 보통 끝나고 2~3개월 뒤를 권해요.</p>' },
      { q: '사람 나이로 몇 살일 때예요?', a: '<p><a href="dog-age.html">강아지 나이 환산기</a>로 확인해 보세요.</p>' }
    ]
  }
  ];
  if (isNode) module.exports = list; else root.Engine.register(list);
})(this);
