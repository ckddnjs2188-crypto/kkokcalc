/* 생활·건강 계산기 */
(function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  function tbl(head, rows) { return '<div class="table-scroll"><table><thead><tr>' + head.map(function (h, i) { return '<th' + (i ? ' class="num"' : '') + '>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td' + (i ? ' class="num"' : '') + '>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; }
  function hms(sec) { sec = Math.round(sec); var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60, z = function (x) { return (x < 10 ? '0' : '') + x; }; return (h ? h + ':' + z(m) : m) + ':' + z(s); }
  function tm(min) { min = ((Math.round(min) % 1440) + 1440) % 1440; var h = Math.floor(min / 60), m = min % 60; return (h < 12 ? '오전 ' : '오후 ') + ((h % 12) || 12) + ':' + (m < 10 ? '0' : '') + m; }
  // 술 1개 기준 [이름, 용량 ml, 도수 %, 알코올 외 열량 kcal]
  var DRINKS = { soju: ['소주 1병 (360ml)', 360, 16, 0], beer: ['맥주 1캔 (500ml)', 500, 4.5, 60], mak: ['막걸리 1병 (750ml)', 750, 6, 150], wine: ['와인 1잔 (150ml)', 150, 12, 15], whisky: ['양주 1잔 (30ml)', 30, 40, 0] };
  var CAF = { ame: ['아메리카노 (톨 355ml)', 150], shot: ['에스프레소 1샷', 75], mix: ['믹스커피 1봉', 60], energy: ['에너지음료 1캔', 80], cola: ['콜라 1캔 (355ml)', 30], tea: ['녹차 1잔', 20] };
  var list = [
  {
    slug: 'glp1-schedule-cost', cat: 'life', name: '위고비·마운자로 증량 일정·비용 계산기', consult: '처방한 의사 또는 약사',
    short: '첫 주사 날짜로 4주마다 바뀌는 용량 날짜, 필요한 펜 개수와 총비용 계산',
    desc: '위고비·마운자로 증량 일정 계산기. 식약처 허가사항의 4주 단위 증량 순서(위고비 0.25→2.4mg, 마운자로 2.5→최대 15mg)로 용량이 바뀌는 날짜, 유지 용량 도달일, 필요한 펜 개수와 내가 넣은 가격으로 총비용을 계산합니다.',
    lead: '첫 주사 날짜를 넣으면 <strong>용량이 바뀌는 날짜</strong>와 <strong>펜 개수·총비용</strong>을 보여드려요. 실제 용량은 꼭 처방을 따르세요.',
    inputs: [
      { id: 'drug', type: 'seg', label: '약 이름', value: 'wegovy', options: [['wegovy', '위고비'], ['mounjaro', '마운자로']] },
      { id: 'start', type: 'date', label: '첫 주사 날짜', value: 'today' },
      { id: 'target', type: 'select', label: '의사가 정한 유지 용량 (마운자로)', value: '5', when: 'drug=mounjaro', options: [['5', '5mg (기본 유지 용량)'], ['7.5', '7.5mg'], ['10', '10mg'], ['12.5', '12.5mg'], ['15', '15mg (최대)']] },
      { id: 'weeks', type: 'number', label: '총 맞을 기간', unit: '주', value: 52, min: 1, max: 156 },
      { id: 'p1', type: 'money', label: '증량 기간 펜 1개(4주분) 가격', value: '', half: true },
      { id: 'p2', type: 'money', label: '유지 용량 펜 1개(4주분) 가격', value: '', half: true, hint: '비급여라 병원·약국마다 가격이 달라요. 가격을 넣으면 비용도 계산해요.' }],
    run: function (v, H) {
      var G = H.ext.glp1, s = H.d(v.start);
      if (!s || !H.pos(v.weeks)) return null;
      var doses = [], wps, name;
      if (v.drug === 'mounjaro') {
        var M = G.mounjaro, t = H.clamp(Number(v.target) || M.maint, M.maint, M.max); wps = M.weeksPerStep; name = '마운자로';
        for (var d = M.start; d <= t + 1e-9; d = H.round(d + M.step, 2)) doses.push(d);
      } else { doses = G.wegovy.steps.slice(); wps = G.wegovy.weeksPerStep; name = '위고비'; }
      var W = H.clamp(Math.round(v.weeks), 1, 156), pens = Math.ceil(W / G.penWeeks), tit = Math.min((doses.length - 1) * wps / G.penWeeks, pens), last = doses[doses.length - 1];
      var reach = H.addDays(s, (doses.length - 1) * wps * 7);
      var rows = doses.map(function (d, i) {
        var a = H.addDays(s, i * wps * 7), isLast = i === doses.length - 1;
        return [(i * wps + 1) + (isLast ? '주~' : '~' + ((i + 1) * wps) + '주'), d + 'mg' + (isLast ? ' (유지)' : ''), H.kdate(a) + (isLast ? '부터' : ' ~ ' + H.kdate(H.addDays(a, wps * 7 - 1)))];
      });
      var p1 = H.pos(v.p1) ? v.p1 : (H.pos(v.p2) ? v.p2 : 0), p2 = H.pos(v.p2) ? v.p2 : p1, cost = tit * p1 + (pens - tit) * p2;
      var groups = [{ title: '필요한 펜 (펜 1개 = 4주분)', big: pens + '개', lines: [['증량 기간', tit + '개'], ['유지 용량', (pens - tit) + '개']] }];
      if (cost > 0) groups.push({ title: W + '주 총비용', big: H.won(cost), lines: [['4주 평균', H.won(cost / (W / G.penWeeks))]] });
      var now = H.days(s, H.today()), today = '';
      if (now >= 0 && now < W * 7) { var wk = Math.floor(now / 7) + 1; today = '<br>오늘은 <b>' + wk + '주차</b>, 일정대로라면 ' + doses[Math.min(Math.floor((wk - 1) / wps), doses.length - 1)] + 'mg 주간이에요.'; }
      return {
        tone: 'ok', title: name + ' 유지 용량 ' + last + 'mg 시작일', big: H.kdate(reach),
        text: '허가사항의 가장 빠른 증량 일정 기준이에요. 부작용이 있으면 증량을 미루거나 줄일 수 있어요.' + today,
        html: '<div class="table-scroll"><table><thead><tr><th>기간</th><th>용량</th><th>날짜</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>'; }).join('') + '</tbody></table></div>',
        groups: groups,
        notes: ['용량을 언제 올릴지, 유지 용량을 얼마로 할지는 몸 상태와 부작용을 보고 의사가 정해요. 이 표는 일정과 비용을 미리 계산해 보는 용도예요.'],
        values: { reach: H.iso(reach), steps: doses.length, pens: pens, tit: tit, cost: cost }
      };
    },
    tests: [{ in: { drug: 'wegovy', start: '2027-01-04', weeks: 52, p1: 300000, p2: 400000 }, out: { reach: '2027-04-26', steps: 5, pens: 13, tit: 4, cost: 4800000 } },
      { in: { drug: 'mounjaro', start: '2027-01-04', target: '10', weeks: 52 }, out: { reach: '2027-03-29', steps: 4, tit: 3 } },
      { in: { drug: 'mounjaro', start: '2027-01-04', target: '15', weeks: 12 }, out: { steps: 6, pens: 3, tit: 3 } },
      { in: { drug: 'mounjaro', start: '2027-01-04', weeks: 10, p1: 200000 }, out: { steps: 2, pens: 3, tit: 1, cost: 600000 } }],
    article: function (H) {
      var G = H.ext.glp1, M = G.mounjaro, mj = []; for (var d = M.start; d <= M.max + 1e-9; d = H.round(d + M.step, 2)) mj.push(d);
      return '<h2>용량은 몸무게로 정하지 않아요</h2><p>식약처 허가사항을 보면 두 약 모두 <strong>몸무게와 상관없이 같은 작은 용량으로 시작</strong>해서, 위장관 부작용을 줄이려고 4주 단위로 단계적으로 올려요. 어디까지 올릴지는 효과와 부작용을 보고 의사가 정해요.</p>' +
        '<h2>위고비 증량 순서</h2>' + tbl(['주차', '주 1회 용량'], G.wegovy.steps.map(function (x, i) { return [i < G.wegovy.steps.length - 1 ? (i * 4 + 1) + '~' + (i * 4 + 4) + '주차' : '유지', x + 'mg']; })) +
        '<p>16주 동안 단계적으로 올려 유지 용량 2.4mg에 도달하고, 2.4mg을 넘겨 맞는 것은 권장되지 않아요. 위장관 증상이 심하면 증량을 미루거나 이전 용량으로 낮출 수 있어요.</p>' +
        '<h2>마운자로 증량 순서</h2><p>2.5mg으로 4주 시작한 뒤 5mg으로 올려 유지해요. 더 필요하면 지금 용량을 최소 4주 맞은 뒤 2.5mg씩 올리고, 최대는 15mg이에요(' + mj.join(' → ') + 'mg). 2.5mg은 시작용이라 유지 용량이 아니에요.</p>' +
        '<h2>펜 1개는 4주분</h2><p>두 약 모두 펜 1개에 주 1회씩 4번 맞을 양이 들어 있어요. 그래서 52주(1년)를 맞으면 펜이 13개 필요해요. 가격은 비급여라 병원·약국마다 달라서, 이 계산기는 직접 넣은 가격으로 계산해요.</p>' +
        '<h2>주사를 잊었을 때 (허가사항)</h2><p>위고비는 잊은 날로부터 ' + G.wegovy.missedDays + '일 이내면 생각난 때 바로 맞고, 넘었으면 건너뛰고 원래 날에 맞아요. 마운자로는 ' + M.missedDays + '일(96시간) 이내면 바로 맞고, 넘었으면 건너뛰어요. 주사 요일은 바꿀 수 있지만 두 주사 사이가 최소 3일(72시간)은 되어야 해요. 여러 번 빠졌다면 의사·약사와 상의하세요.</p>';
    },
    faqs: [
      { q: '제 몸무게면 몇 mg 맞아야 하나요?', a: '<p>허가사항에 몸무게별 용량은 없어요. 모두 시작 용량부터 단계적으로 올리고, 유지 용량은 효과와 부작용을 보고 의사가 정해요.</p>' },
      { q: '마운자로는 누가 처방받을 수 있나요?', a: '<p>체중 관리 목적이면 허가사항상 처음 체질량지수(BMI)가 30 이상인 성인, 또는 고혈압·이상지질혈증 같은 체중 관련 질환이 있으면서 BMI 27 이상인 성인이에요. 처방 여부는 의사가 판단해요.</p>' },
      { q: '왜 가격이 안 나와 있나요?', a: '<p>비급여 약이라 병원과 약국마다 가격이 달라요. 확인하지 못한 가격을 보여 드리면 틀릴 수 있어서, 처방받은 곳의 가격을 직접 넣도록 했어요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'quit-smoking', cat: 'life', name: '금연 절약 계산기',
    short: '금연한 날부터 아낀 담뱃값과 안 피운 개비 수, 1년·10년 절약액 계산',
    desc: '금연 계산기. 하루 흡연량, 담배 한 갑 가격, 금연 시작일을 넣으면 지금까지 아낀 돈과 안 피운 담배 개비 수, 앞으로 1년·10년 동안 아낄 돈을 계산합니다.',
    lead: '담배를 끊은 날부터 <strong>아낀 돈</strong>이 얼마나 쌓였는지 계산해요.',
    inputs: [{ id: 'per', type: 'number', label: '하루에 피우던 개비', unit: '개비', value: 20, half: true }, { id: 'price', type: 'money', label: '한 갑 가격 (20개비)', value: 4500, half: true },
      { id: 'quit', type: 'date', label: '금연 시작일', value: 'today-30d', half: true }, { id: 'now', type: 'date', label: '기준일 (보통 오늘)', value: 'today', half: true }],
    run: function (v, H) {
      var q = H.d(v.quit), n = H.d(v.now) || H.today(); if (!q || !H.pos(v.per, v.price)) return null;
      var d = Math.max(0, H.days(q, n)), day = v.per / 20 * v.price, saved = day * d;
      var ms = [[1, '혈중 일산화탄소 수치 정상화'], [14, '혈액순환·폐 기능 개선 시작'], [90, '기침·숨참 감소'], [365, '관상동맥질환 위험 흡연자의 절반으로'], [3650, '폐암 사망 위험 흡연자의 절반 수준']];
      var next = ms.filter(function (m) { return m[0] > d; })[0];
      return {
        tone: 'ok', title: '금연 ' + d + '일째 · 아낀 돈', big: H.won(saved), text: '안 피운 담배 <b>' + H.comma(v.per * d) + '개비</b>' + (next ? ' · 다음 목표: ' + next[0] + '일 (' + next[1] + ')' : ''),
        lines: [['하루', H.won(day)], ['한 달 (30일)', H.won(day * 30)], ['1년', H.won(day * 365)], ['10년', H.won(day * 3650), 'total']],
        notes: ['건강 변화는 일반적인 연구 결과를 요약한 거예요. 보건소 금연클리닉에서 상담·금연 보조제를 무료로 지원받을 수 있어요(금연상담전화 1544-9030).'],
        values: { saved: Math.round(saved), year: Math.round(day * 365) }
      };
    },
    tests: [{ in: { per: 20, price: 4500, quit: '2026-01-01', now: '2026-04-11' }, out: { saved: 450000, year: 1642500 } }],
    article: function () { return '<h2>계산 방법</h2><p class="formula">하루 담뱃값 = 하루 개비 ÷ 20 × 한 갑 가격<br>아낀 돈 = 하루 담뱃값 × 금연 일수</p><h2>예시</h2><p>하루 한 갑(4,500원)을 피우던 사람이 100일 금연하면 <strong>45만 원</strong>, 1년이면 약 164만 원, 10년이면 약 1,643만 원을 아껴요.</p><h2>금연 후 몸의 변화 (일반적인 연구 결과)</h2>' + tbl(['금연 후', '변화'], [['20분', '혈압·맥박 정상으로'], ['12시간', '혈중 일산화탄소 정상화'], ['2주~3개월', '혈액순환·폐 기능 개선'], ['1년', '관상동맥질환 위험 절반'], ['10년', '폐암 사망 위험 절반']]) + '<h2>금연 지원</h2><p>보건소 금연클리닉(무료 상담·보조제), 금연상담전화 1544-9030, 건강보험 금연치료 지원 프로그램을 이용할 수 있어요.</p>'; },
    faqs: [
      { q: '전자담배도 계산할 수 있나요?', a: '<p>한 갑 가격에 액상·기기 비용을 하루 환산해서 넣으면 돼요. 궐련형은 한 갑 가격 그대로 넣으세요.</p>' },
      { q: '아낀 돈을 모으려면?', a: '<p>매일 담뱃값만큼 자동이체 적금을 걸어 두면 눈에 보여서 동기부여가 돼요.</p>' },
      { q: '술값도 계산할 수 있나요?', a: '<p><a href="alcohol-calories.html">술 칼로리 계산기</a>에서 열량과 함께 확인하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'alcohol-calories', cat: 'life', name: '술 칼로리·알코올 양 계산기',
    short: '소주·맥주·막걸리·와인 마신 양으로 총 칼로리, 순수 알코올 g, 밥 공기·걷기 환산',
    desc: '술 칼로리 계산기. 소주, 맥주, 막걸리, 와인, 양주 마신 양을 넣으면 총 열량(kcal), 순수 알코올 양(g), 밥 몇 공기인지, 몇 분 걸어야 빠지는지 계산합니다.',
    lead: '오늘 마신 술의 <strong>칼로리</strong>와 <strong>알코올 양</strong>을 계산해요.',
    inputs: Object.keys(DRINKS).map(function (k, i) { return { id: k, type: 'number', label: DRINKS[k][0], unit: k === 'soju' || k === 'mak' ? '병' : k === 'beer' ? '캔' : '잔', value: k === 'soju' ? 1 : k === 'beer' ? 1 : 0, step: 0.5, half: true }; }),
    run: function (v, H) {
      var g = 0, kcal = 0, rows = [];
      Object.keys(DRINKS).forEach(function (k) { var d = DRINKS[k], n = v[k] || 0; if (n <= 0) return; var al = d[1] * d[2] / 100 * 0.789 * n, c = al * 7 + d[3] * n; g += al; kcal += c; rows.push([d[0] + ' × ' + n, H.comma(c) + 'kcal']); });
      if (!kcal) return null;
      return {
        tone: g > 60 ? 'bad' : 'ok', title: '총 열량', big: H.comma(kcal) + 'kcal', text: '순수 알코올 <b>' + H.comma(g) + 'g</b> · 밥 <b>' + H.round(kcal / 300, 1) + '공기</b> · 걸어서 빼려면 약 <b>' + H.comma(kcal / 4) + '분</b>',
        lines: rows,
        notes: ['알코올 1g = 7kcal로 계산하고 맥주·막걸리·와인은 당분 열량을 대략 더했어요. 안주 열량은 빠져 있어요. 보건복지부는 한 번에 남자 소주 7잔(여자 5잔) 이상을 고위험 음주로 봐요.'],
        values: { kcal: Math.round(kcal), g: H.round(g, 1) }
      };
    },
    tests: [{ in: { soju: 1, beer: 1, mak: 0, wine: 0, whisky: 0 }, out: { kcal: 502, g: 63.2 } }],
    article: function () { return '<h2>술 칼로리 계산법</h2><p class="formula">순수 알코올(g) = 용량(ml) × 도수(%) ÷ 100 × 0.789<br>열량 = 알코올(g) × 7kcal + 당분 열량</p><h2>술 종류별 대략 열량</h2>' + tbl(['술', '알코올', '열량'], Object.keys(DRINKS).map(function (k) { var d = DRINKS[k], al = d[1] * d[2] / 100 * 0.789; return [d[0], Math.round(al) + 'g', Math.round(al * 7 + d[3]) + 'kcal']; })) + '<h2>알코올 칼로리는 "빈 칼로리"</h2><p>알코올은 영양소 없이 열량만 있어요. 몸이 알코올을 먼저 태우느라 같이 먹은 안주의 지방이 쌓이기 쉬워요.</p>'; },
    faqs: [
      { q: '소주 1병은 밥 몇 공기예요?', a: '<p>소주 1병(360ml, 16%)은 약 320kcal로 밥 한 공기(약 300kcal)와 비슷해요.</p>' },
      { q: '제로 소주는 칼로리가 0인가요?', a: '<p>"제로"는 당이 없다는 뜻이고 알코올 열량은 그대로예요.</p>' },
      { q: '술 깨는 데 얼마나 걸려요?', a: '<p>몸무게와 체질에 따라 다르지만 알코올은 시간당 체중 1kg당 약 0.1g 정도 분해돼요. 다음 날 운전은 조심하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'pt-price', cat: 'life', name: 'PT 회당 가격 계산기',
    short: 'PT 패키지 가격·횟수·헬스장 이용료로 실제 1회당 비용 계산',
    desc: '헬스 PT 가격 계산기. PT 패키지 총액, 횟수, 헬스장 회원권 비용과 기간을 넣어 PT 1회당 실제 비용을 계산하고 할인 패키지를 비교합니다.',
    lead: 'PT 등록 전에 <strong>1회당 진짜 가격</strong>을 계산해요. 헬스장 이용료까지 포함해요.',
    inputs: [{ id: 'total', type: 'money', label: 'PT 패키지 총액', value: 1500000, half: true }, { id: 'n', type: 'number', label: 'PT 횟수', unit: '회', value: 20, half: true },
      { id: 'gym', type: 'money', label: '헬스장 이용료 (월)', value: 50000, half: true }, { id: 'months', type: 'number', label: 'PT 받는 기간', unit: '개월', value: 3, half: true },
      { id: 'total2', type: 'money', label: '비교: 다른 패키지 총액 (선택)', value: '', half: true }, { id: 'n2', type: 'number', label: '비교 패키지 횟수', unit: '회', value: '', half: true }],
    run: function (v, H) {
      if (!H.pos(v.total, v.n)) return null;
      var per = v.total / v.n, all = (v.total + (v.gym || 0) * (v.months || 0)) / v.n, p2 = H.pos(v.total2, v.n2) ? v.total2 / v.n2 : 0;
      return {
        tone: 'ok', title: 'PT 1회당', big: H.won(per), text: '헬스장 이용료 포함 1회당 <b>' + H.won(all) + '</b>',
        lines: [['총 지출 (' + (v.months || 0) + '개월)', H.won(v.total + (v.gym || 0) * (v.months || 0))], p2 ? ['비교 패키지 1회당', H.won(p2)] : null, p2 ? ['회당 차이', H.won(Math.abs(per - p2)) + (per < p2 ? ' (지금 패키지가 저렴)' : ' (비교 패키지가 저렴)')] : null],
        notes: ['횟수가 많은 패키지는 회당 가격이 싸지만 다 못 받으면 오히려 손해예요. 중도 환불 규정(이용 횟수 정가 기준 공제·위약금)을 꼭 확인하세요.'],
        values: { per: Math.round(per), all: Math.round(all) }
      };
    },
    tests: [{ in: { total: 1500000, n: 20, gym: 50000, months: 3 }, out: { per: 75000, all: 82500 } }],
    article: function () { return '<h2>계산 방법</h2><p class="formula">PT 1회당 = 패키지 총액 ÷ 횟수<br>실제 1회당 = (패키지 + 헬스장 이용료 × 기간) ÷ 횟수</p><h2>예시</h2><p>20회 150만 원이면 회당 7.5만 원. 3개월 헬스장 이용료(월 5만 원)를 더하면 실제 회당 <strong>8.25만 원</strong>이에요.</p><h2>환불 규정 체크</h2><p>공정거래위원회 소비자분쟁해결기준은 체육시설 중도 해지 시 이용 일수(횟수)만큼과 총액의 10% 위약금을 뺀 금액을 환불하도록 해요. 다만 "할인 전 정가" 기준으로 이용분을 공제하는 계약이 많아 실제 환불액이 적을 수 있어요.</p>'; },
    faqs: [
      { q: 'PT 가격에 부가세가 포함돼 있나요?', a: '<p>개인 대상 가격은 보통 부가세 포함이에요. 견적서에 "VAT 별도"라고 적혀 있으면 10%를 더하세요.</p>' },
      { q: '몇 회가 적당해요?', a: '<p>운동 습관을 만드는 데 보통 10~20회를 추천해요. 처음엔 짧게 등록해 트레이너와 맞는지 확인하세요.</p>' },
      { q: '구독료 전체를 보고 싶어요', a: '<p><a href="subscription-total.html">구독료 합계 계산기</a>에 헬스장 이용료도 넣어 보세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'running-pace', cat: 'life', name: '러닝 페이스 계산기',
    short: '달린 거리와 시간으로 1km 페이스·시속을 구하고 5K·10K·하프·풀 예상 기록 계산',
    desc: '러닝 페이스 계산기. 달린 거리와 기록을 넣으면 1km당 페이스(분:초)와 시속을 계산하고, 리겔 공식으로 5km·10km·하프마라톤·풀마라톤 예상 기록을 알려줍니다.',
    lead: '달린 거리와 시간으로 <strong>페이스</strong>와 <strong>대회 예상 기록</strong>을 계산해요.',
    inputs: [{ id: 'km', type: 'number', label: '거리', unit: 'km', value: 10, step: 0.01 },
      { id: 'h', type: 'number', label: '시간', unit: '시간', value: 0, half: true }, { id: 'm', type: 'number', label: '분', unit: '분', value: 60, half: true }, { id: 's', type: 'number', label: '초', unit: '초', value: 0 }],
    run: function (v, H) {
      var t = (v.h || 0) * 3600 + (v.m || 0) * 60 + (v.s || 0); if (!H.pos(v.km, t)) return null;
      var pace = t / v.km, pred = [[5, '5km'], [10, '10km'], [21.0975, '하프 (21.1km)'], [42.195, '풀 (42.195km)']].map(function (d) { return [d[1] + ' 예상', hms(t * Math.pow(d[0] / v.km, 1.06))]; });
      return {
        tone: 'ok', title: '1km 페이스', big: hms(pace) + ' /km', text: '시속 <b>' + H.round(v.km / t * 3600, 2) + 'km</b>',
        lines: pred,
        notes: ['예상 기록은 리겔(Riegel) 공식 T₂ = T₁ × (D₂/D₁)<sup>1.06</sup>으로 계산했어요. 장거리는 훈련량이 부족하면 예상보다 느려질 수 있어요.'],
        values: { pace: Math.round(pace), half: Math.round(t * Math.pow(21.0975 / v.km, 1.06)) }
      };
    },
    tests: [{ in: { km: 10, h: 0, m: 60, s: 0 }, out: { pace: 360, half: 7943 } }, { in: { km: 5, h: 0, m: 25, s: 0 }, out: { pace: 300 } }],
    article: function () { return '<h2>페이스란?</h2><p>1km를 달리는 데 걸린 시간이에요. 러너들은 시속보다 페이스(분:초/km)를 더 많이 써요.</p><p class="formula">페이스 = 총 시간 ÷ 거리<br>시속 = 거리 ÷ 시간</p><h2>예시</h2><p>10km를 60분에 달리면 페이스 6:00/km, 시속 10km예요. 리겔 공식으로 하프는 약 2시간 12분, 풀은 약 4시간 36분이 예상돼요.</p><h2>페이스별 기록표</h2>' + tbl(['페이스', '5km', '10km', '하프'], [[5, 0], [5, 30], [6, 0], [6, 30], [7, 0]].map(function (p) { var s = p[0] * 60 + p[1]; return [p[0] + ':' + (p[1] ? p[1] : '00'), hms(s * 5), hms(s * 10), hms(s * 21.0975)]; })); },
    faqs: [
      { q: '초보에게 좋은 페이스는?', a: '<p>대화할 수 있을 정도로 편한 속도(보통 7:00~8:00/km)부터 시작해 거리를 늘리는 게 좋아요.</p>' },
      { q: '풀마라톤 예상 기록이 너무 빨라요', a: '<p>리겔 공식은 충분히 훈련한 사람 기준이에요. 30km 이상 장거리 훈련이 없으면 예상보다 많이 느려질 수 있어요.</p>' },
      { q: '달리기로 몇 kcal를 태워요?', a: '<p>대략 체중(kg) × 거리(km) kcal예요. 60kg이 10km 달리면 약 600kcal.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'sleep-cycle', cat: 'life', name: '수면 사이클 계산기',
    short: '일어날 시간으로 90분 수면 주기에 맞춘 잠들 시간, 지금 자면 일어날 시간 계산',
    desc: '수면 주기 계산기. 일어나야 할 시간을 넣으면 90분 수면 사이클과 잠드는 데 걸리는 시간을 반영해 개운하게 일어날 수 있는 취침 시간을, 지금 잔다면 좋은 기상 시간을 계산합니다.',
    lead: '수면 주기(약 90분)가 끝날 때 일어나면 덜 피곤해요. <strong>몇 시에 자야 할지</strong> 계산해요.',
    inputs: [{ id: 'mode', type: 'seg', label: '무엇을 계산할까요?', value: 'wake', options: [['wake', '이 시간에 일어나려면'], ['sleep', '이 시간에 자면']] },
      { id: 't', type: 'time', label: '시각', value: '07:00' }, { id: 'fall', type: 'number', label: '잠드는 데 걸리는 시간', unit: '분', value: 15 }],
    run: function (v, H) {
      var m = /^(\d{1,2}):(\d{2})/.exec(v.t || ''); if (!m) return null;
      var base = +m[1] * 60 + +m[2], f = v.fall || 0, opts = [6, 5, 4, 3].map(function (c) { var t = v.mode === 'wake' ? base - c * 90 - f : base + f + c * 90; return [c + '주기 (' + c * 1.5 + '시간 수면)', tm(t), c === 6 || c === 5 ? 'total' : '']; });
      return {
        tone: 'ok', title: v.mode === 'wake' ? tm(base) + '에 일어나려면 이때 잠자리에' : tm(base) + '에 누우면 이때 일어나기', big: opts[1][1] + ' 또는 ' + opts[0][1],
        lines: opts,
        notes: ['수면 주기는 사람마다 70~120분으로 달라요. 성인 권장 수면은 하루 7~9시간(5~6주기)이에요.'],
        values: { c6: opts[0][1], c5: opts[1][1] }
      };
    },
    tests: [{ in: { mode: 'wake', t: '07:00', fall: 15 }, out: { c6: '오후 9:45', c5: '오후 11:15' } }, { in: { mode: 'sleep', t: '23:00', fall: 15 }, out: { c5: '오전 6:45' } }],
    article: function () { return '<h2>수면 주기란?</h2><p>잠은 얕은 잠 → 깊은 잠 → 렘수면이 약 <strong>90분</strong> 주기로 반복돼요. 깊은 잠 중간에 깨면 몽롱하고, 주기가 끝나는 얕은 잠일 때 깨면 상대적으로 개운해요.</p><p class="formula">잘 시간 = 일어날 시간 − 90분 × 주기 수 − 잠드는 시간</p><h2>예시</h2><p>오전 7시에 일어나야 하고 잠드는 데 15분 걸리면 오후 9:45(6주기, 9시간) 또는 오후 11:15(5주기, 7.5시간)에 누우면 좋아요.</p><h2>잘 자는 습관</h2><ul><li>매일 같은 시간에 일어나기</li><li>자기 전 1시간 스마트폰 줄이기</li><li>오후 늦게 카페인 피하기 → <a href="caffeine.html">카페인 계산기</a></li></ul>'; },
    faqs: [
      { q: '꼭 90분 단위로 자야 하나요?', a: '<p>주기 길이는 사람마다, 밤마다 달라요. 참고용으로 쓰고, 총 수면 시간을 충분히 확보하는 게 더 중요해요.</p>' },
      { q: '낮잠은 얼마나 자요?', a: '<p>깊은 잠에 들기 전인 20분 이내 짧은 낮잠이 좋아요.</p>' },
      { q: '교대 근무라 수면이 불규칙해요', a: '<p>근무 끝나는 시간 기준으로 같은 방식으로 계산해 보세요. 야간 근무 수당은 <a href="night-pay.html">야간수당 계산기</a>에서 확인할 수 있어요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'caffeine', cat: 'life', name: '하루 카페인 섭취량 계산기',
    short: '커피·에너지음료·콜라·차 마신 양으로 하루 카페인 합계와 권고량 대비 비율, 잘 때 남은 양 계산',
    desc: '카페인 계산기. 아메리카노, 에스프레소, 믹스커피, 에너지음료, 콜라, 녹차 마신 양을 넣으면 하루 카페인 섭취량과 식약처 최대 권고량(성인 400mg, 임산부 300mg, 청소년 체중 kg당 2.5mg) 대비 비율, 잠잘 때 몸에 남은 카페인을 계산합니다.',
    lead: '오늘 마신 음료의 <strong>카페인 합계</strong>가 권고량을 넘었는지 확인해요.',
    inputs: [{ id: 'who', type: 'select', label: '대상', value: 'adult', options: [['adult', '성인 (400mg)'], ['preg', '임산부 (300mg)'], ['teen', '어린이·청소년 (체중 × 2.5mg)']] },
      { id: 'kg', type: 'number', label: '몸무게', unit: 'kg', value: 50, when: 'who=teen' }].concat(Object.keys(CAF).map(function (k) { return { id: k, type: 'number', label: CAF[k][0] + ' (약 ' + CAF[k][1] + 'mg)', unit: '개', value: k === 'ame' ? 2 : 0, step: 0.5, half: true }; })).concat([{ id: 'hrs', type: 'number', label: '마지막으로 마신 뒤 잘 때까지', unit: '시간', value: 8 }]),
    run: function (v, H) {
      var mg = 0; Object.keys(CAF).forEach(function (k) { mg += (v[k] || 0) * CAF[k][1]; }); if (!mg) return null;
      var lim = v.who === 'preg' ? 300 : v.who === 'teen' ? (v.kg || 0) * 2.5 : 400, r = lim ? mg / lim : 0, left = mg * Math.pow(0.5, (v.hrs || 0) / 5);
      return {
        tone: r > 1 ? 'bad' : 'ok', title: '오늘 카페인', big: H.comma(mg) + 'mg', text: '하루 최대 권고량 ' + H.comma(lim) + 'mg의 <b>' + H.pct(r, 0) + '</b>',
        lines: [['잘 때 몸에 남은 카페인 (반감기 5시간)', '약 ' + H.comma(left) + 'mg']],
        notes: ['제품·매장·크기마다 카페인 양이 크게 달라요. 정확한 값은 제품 표시를 확인하세요. 카페인 반감기는 사람마다 3~7시간 정도로 달라요.'],
        values: { mg: mg, pct: H.round(r * 100, 0) }
      };
    },
    tests: [{ in: { who: 'adult', ame: 2, shot: 0, mix: 0, energy: 1, cola: 0, tea: 0, hrs: 10 }, out: { mg: 380, pct: 95 } }, { in: { who: 'teen', kg: 40, ame: 1, energy: 0 }, out: { pct: 150 } }],
    article: function () { return '<h2>카페인 하루 최대 권고량 (식품의약품안전처)</h2>' + tbl(['대상', '권고량'], [['성인', '400mg 이하'], ['임산부', '300mg 이하'], ['어린이·청소년', '체중 1kg당 2.5mg 이하']]) + '<h2>음료별 대략 카페인</h2>' + tbl(['음료', '카페인'], Object.keys(CAF).map(function (k) { return [CAF[k][0], '약 ' + CAF[k][1] + 'mg']; })) + '<h2>잠과 카페인</h2><p>카페인은 반감기가 약 5시간이라 오후 3시에 마신 커피 150mg은 밤 8시에 75mg, 새벽 1시에도 약 38mg이 남아 있어요. 잠이 안 온다면 오후 카페인을 줄여 보세요.</p>'; },
    faqs: [
      { q: '디카페인 커피는 카페인이 0인가요?', a: '<p>대부분의 카페인을 제거했지만 1잔에 수 mg 정도는 남아 있어요.</p>' },
      { q: '청소년이 에너지음료를 마셔도 되나요?', a: '<p>체중 50kg 청소년의 권고량은 125mg이라 에너지음료 1~2캔이면 넘을 수 있어요. 고카페인 표시를 확인하세요.</p>' },
      { q: '몇 시에 자야 할지 궁금해요', a: '<p><a href="sleep-cycle.html">수면 사이클 계산기</a>를 이용하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'subscription-total', cat: 'life', name: '구독료 합계 계산기',
    short: 'OTT·음악·쇼핑·배달 멤버십·클라우드 구독료를 더해 한 달·1년·10년 지출과 투자했다면 모였을 돈 계산',
    desc: '구독료 계산기. 영상 OTT, 음악 스트리밍, 쇼핑·배달 멤버십, 클라우드·앱 구독 등 매달 나가는 구독료를 더해 한 달·1년·10년 지출과, 그 돈을 연 4%로 모았다면 얼마가 되는지 계산합니다.',
    lead: '매달 조금씩 나가는 <strong>구독료를 다 더하면</strong> 얼마인지 계산해요.',
    inputs: [{ id: 'ott', type: 'money', label: '영상 OTT (합계)', value: 13500, half: true }, { id: 'music', type: 'money', label: '음악 스트리밍', value: 10900, half: true },
      { id: 'shop', type: 'money', label: '쇼핑 멤버십', value: 7890, half: true }, { id: 'food', type: 'money', label: '배달 멤버십', value: 3990, half: true },
      { id: 'cloud', type: 'money', label: '클라우드·앱·AI 구독', value: 2900, half: true }, { id: 'etc', type: 'money', label: '기타 (헬스장·신문·게임 등)', value: 0, half: true },
      { id: 'rate', type: 'number', label: '모았다면 연 수익률', unit: '%', value: 4, step: 0.1 }],
    run: function (v, H) {
      var m = H.sum([v.ott, v.music, v.shop, v.food, v.cloud, v.etc]); if (!H.pos(m)) return null;
      var r = (v.rate || 0) / 1200, n = 120, fv = r ? m * (Math.pow(1 + r, n) - 1) / r : m * n;
      return {
        tone: 'ok', title: '한 달 구독료', big: H.won(m), text: '1년 <b>' + H.won(m * 12) + '</b> · 10년 <b>' + H.man(m * 120) + '</b>',
        lines: [['10년 동안 매달 모았다면 (연 ' + (v.rate || 0) + '%)', H.won(fv), 'total']],
        notes: ['한 달에 한 번도 안 쓴 구독부터 정리해 보세요. 연간 결제·가족 공유 요금제로 바꾸면 더 아낄 수 있어요.'],
        values: { m: m, y: m * 12 }
      };
    },
    tests: [{ in: { ott: 13500, music: 10900, shop: 7890, food: 3990, cloud: 2900, etc: 0, rate: 4 }, out: { m: 39180, y: 470160 } }],
    article: function () { return '<h2>구독료는 "작은 고정비"</h2><p>하나하나는 몇천 원이지만 여러 개가 쌓이면 한 달 수만 원, 1년이면 수십만 원이 돼요. 자동결제라 잊고 지나가기 쉬워요.</p><p class="formula">10년 뒤 모인 돈 = 월 구독료 × ((1 + 월수익률)<sup>120</sup> − 1) ÷ 월수익률</p><h2>예시</h2><p>월 39,180원이면 1년 47만 원, 10년 470만 원. 같은 돈을 연 4%로 모았다면 약 577만 원이 돼요.</p><h2>구독 정리 체크리스트</h2><ul><li>카드 명세서에서 정기결제 항목 모두 찾기</li><li>최근 한 달 안 쓴 서비스 해지</li><li>통신사·카드 혜택으로 무료 제공되는 구독 확인</li></ul>'; },
    faqs: [
      { q: '구독을 쉽게 찾는 방법은?', a: '<p>카드사 앱·은행 앱의 "정기결제 관리" 메뉴나 앱스토어·구글플레이 구독 목록에서 한 번에 볼 수 있어요.</p>' },
      { q: '해지했는데 돈이 또 나갔어요', a: '<p>결제일 직전에 해지하면 이번 달 결제가 이미 진행됐을 수 있어요. 남은 기간 환불 규정을 확인하세요.</p>' },
      { q: '자동차 유지비도 계산할 수 있나요?', a: '<p><a href="car-monthly-cost.html">자동차 한 달 유지비 계산기</a>를 이용하세요.</p>' }
    ]
  }
  ];
  if (isNode) module.exports = list; else root.Engine.register(list);
})(this);
