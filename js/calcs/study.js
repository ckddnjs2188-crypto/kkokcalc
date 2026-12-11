/* 학생·시험 계산기 */
(function (root) {
  var isNode = typeof module !== 'undefined' && module.exports;
  function tbl(head, rows) { return '<div class="table-scroll"><table><thead><tr>' + head.map(function (h, i) { return '<th' + (i ? ' class="num"' : '') + '>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td' + (i ? ' class="num"' : '') + '>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; }
  var list = [
  /* ---------------------------------------------------------------- */
  {
    slug: 'gpa-convert', cat: 'study', name: '학점 변환기 (4.5 ↔ 4.3 ↔ 4.0 ↔ 100점)',
    short: '4.5 만점 학점을 4.3·4.0 만점과 100점 만점으로 비례 환산',
    desc: '학점 변환기. 4.5 만점 학점을 4.3 만점, 4.0 만점, 100점 만점으로(또는 반대로) 비례 환산합니다. 취업·대학원 지원서의 학점 환산에 쓰세요.',
    lead: '내 학점을 <strong>다른 만점 기준</strong>으로 바꿔 보세요. 지원서 학점 환산 칸에 쓸 수 있어요.',
    inputs: [{ id: 'gpa', type: 'number', label: '내 학점', value: 3.8, step: 0.01, half: true },
      { id: 'from', type: 'select', label: '만점 기준', value: 4.5, half: true, options: [[4.5, '4.5 만점'], [4.3, '4.3 만점'], [4.0, '4.0 만점'], [100, '100점 만점']] }],
    run: function (v, H) {
      var from = +v.from; if (!H.ok(v.gpa) || v.gpa < 0) return null;
      if (v.gpa > from) return { error: '학점이 만점(' + from + ')보다 클 수 없어요.' };
      var r = v.gpa / from, f = function (m) { return H.round(r * m, m === 100 ? 2 : 2); };
      return {
        tone: 'ok', title: v.gpa + ' / ' + from + ' 환산 결과', big: f(4.5) + ' / 4.5',
        lines: [['4.5 만점', f(4.5)], ['4.3 만점', f(4.3)], ['4.0 만점', f(4.0)], ['100점 만점', f(100)], ['만점 대비', H.pct(r)]],
        notes: ['단순 비례 환산이에요. 학교·기업마다 자체 환산표(예: 4.5 → 100점 변환 공식)가 있으면 그 기준이 우선이에요. 성적증명서에 학교 공식 100점 환산 점수가 있으면 그 값을 쓰세요.'],
        values: { g43: f(4.3), g40: f(4.0), g100: f(100) }
      };
    },
    tests: [{ in: { gpa: 3.8, from: '4.5' }, out: { g43: 3.63, g40: 3.38, g100: 84.44 } }, { in: { gpa: 4.0, from: '4.3' }, out: { g100: 93.02 } }],
    article: function () { return '<h2>비례 환산 공식</h2><p class="formula">환산 학점 = 내 학점 ÷ 내 만점 × 바꿀 만점</p><p>예: 4.5 만점에 3.8 → 4.3 만점으로는 3.8 ÷ 4.5 × 4.3 = <strong>3.63</strong>, 100점 만점으로는 <strong>84.44점</strong>이에요.</p><h2>학교마다 기준이 달라요</h2><p>4.3 만점(A+ = 4.3)과 4.5 만점(A+ = 4.5)은 등급 간격이 달라서 비례 환산이 정확히 같은 성적을 뜻하지는 않아요. 그래서 많은 기업과 대학원은 "학교에서 발급한 100점 환산 점수"나 자체 환산표를 써요.</p>' + tbl(['등급', '4.5 만점', '4.3 만점'], [['A+', '4.5', '4.3'], ['A0', '4.0', '4.0'], ['A-', '-', '3.7'], ['B+', '3.5', '3.3'], ['B0', '3.0', '3.0']]) + '<h2>지원서 작성 팁</h2><p>환산 칸이 있으면 회사가 요구한 기준으로 적고, 원래 학점과 만점도 함께 적는 게 안전해요.</p>'; },
    faqs: [
      { q: '4.5 만점 3.5는 4.3으로 몇 점이에요?', a: '<p>비례 환산하면 3.5 ÷ 4.5 × 4.3 ≈ 3.34예요.</p>' },
      { q: '100점 환산은 학교마다 왜 달라요?', a: '<p>학교마다 "4.5 → 100점" 공식이 다르기 때문이에요(예: 학점 × 20 + 10 등). 성적증명서의 공식 환산 점수를 확인하세요.</p>' },
      { q: '졸업 학점이 아직 안 나왔어요', a: '<p>목표 학점을 위해 남은 학기에 몇 점을 받아야 하는지는 <a href="target-gpa.html">목표 학점 계산기</a>로 확인해 보세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'target-gpa', cat: 'study', name: '목표 학점 계산기',
    short: '지금 학점과 이수 학점으로 목표 졸업 학점을 위해 남은 학기에 받아야 할 평점 계산',
    desc: '목표 학점 계산기. 현재 평점과 이수 학점, 목표 학점, 남은 학점을 넣으면 앞으로 받아야 할 평균 학점과 재수강 효과를 계산합니다.',
    lead: '목표 졸업 학점을 넣으면 <strong>남은 학기에 몇 점을 받아야 하는지</strong> 알려줘요.',
    inputs: [{ id: 'cur', type: 'number', label: '현재 평점', value: 3.2, step: 0.01, half: true },
      { id: 'done', type: 'number', label: '이수한 학점', unit: '학점', value: 90, half: true },
      { id: 'goal', type: 'number', label: '목표 평점', value: 3.5, step: 0.01, half: true },
      { id: 'left', type: 'number', label: '남은 학점', unit: '학점', value: 40, half: true },
      { id: 'max', type: 'select', label: '만점', value: 4.5, options: [[4.5, '4.5 만점'], [4.3, '4.3 만점'], [4.0, '4.0 만점']] }],
    run: function (v, H) {
      if (!H.ok(v.cur, v.goal) || !H.pos(v.done, v.left)) return null;
      var need = (v.goal * (v.done + v.left) - v.cur * v.done) / v.left, max = +v.max, best = (v.cur * v.done + max * v.left) / (v.done + v.left);
      return {
        tone: need <= max ? 'ok' : 'bad', title: '앞으로 받아야 할 평균', big: need <= 0 ? '이미 달성!' : H.round(need, 2) + ' / ' + max,
        text: need > max ? '남은 학점을 모두 A+로 받아도 최대 <b>' + H.round(best, 2) + '</b>까지만 올라요. 재수강이나 학점 추가를 고려하세요.' : '',
        lines: [['남은 학점 전부 만점이면', H.round(best, 2)], ['지금 평점 유지하면', H.round(v.cur, 2)]],
        notes: ['재수강하면 이전 성적이 지워지거나(대체) 최고 등급이 제한(예: A0)되는 등 학교마다 규정이 달라요. P/F 과목은 평점 계산에서 빠져요.'],
        values: { need: H.round(need, 3) }
      };
    },
    tests: [{ in: { cur: 3.2, done: 90, goal: 3.5, left: 40, max: '4.5' }, out: { need: 4.175 } }, { in: { cur: 3.0, done: 120, goal: 3.8, left: 10, max: '4.5' }, out: { need: 13.4 } }],
    article: function () { return '<h2>계산 공식</h2><p class="formula">필요 평점 = (목표 평점 × 전체 학점 − 현재 평점 × 이수 학점) ÷ 남은 학점</p><h2>예시</h2><p>지금 3.2(90학점), 남은 40학점으로 졸업 때 3.5를 원하면 (3.5 × 130 − 3.2 × 90) ÷ 40 = <strong>4.175</strong>가 필요해요. 거의 A+ 수준이라 쉽지 않아요.</p><h2>학점은 뒤로 갈수록 잘 안 움직여요</h2><p>이수 학점이 많아질수록 한 학기 성적이 전체 평점에 미치는 영향이 작아져요. 1~2학년 때 관리가 중요한 이유예요. 이미 많이 들었다면 <strong>재수강</strong>으로 낮은 과목을 바꾸는 게 효과적일 수 있어요.</p>'; },
    faqs: [
      { q: '재수강하면 학점이 얼마나 오르나요?', a: '<p>예: 3학점 C+(2.5)를 A0(4.0)로 바꾸면 120학점 기준 평점이 약 0.04 올라요. 학교의 재수강 최고 등급 제한을 확인하세요.</p>' },
      { q: 'F 과목은 평점에 포함되나요?', a: '<p>대부분 F는 0점으로 평점에 포함돼요. 재수강으로 지울 수 있는지 학칙을 확인하세요.</p>' },
      { q: '다른 만점 기준으로 바꾸고 싶어요', a: '<p><a href="gpa-convert.html">학점 변환기</a>를 이용하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'toeic-convert', cat: 'study', name: '토익 점수 CEFR 레벨 환산기',
    short: '토익(LC·RC) 점수를 ETS 공식 기준의 CEFR 레벨(A1~C1)로 환산',
    desc: '토익 점수 CEFR 환산기. TOEIC Listening·Reading 점수를 ETS가 발표한 CEFR 매핑 기준으로 A1~C1 레벨로 바꾸고, 총점 구간별 영어 수준을 알려줍니다.',
    lead: '토익 LC·RC 점수를 국제 기준인 <strong>CEFR 레벨</strong>로 바꿔 줘요.',
    inputs: [{ id: 'lc', type: 'number', label: 'LC (듣기)', unit: '점', value: 450, max: 495, step: 5, half: true }, { id: 'rc', type: 'number', label: 'RC (읽기)', unit: '점', value: 400, max: 495, step: 5, half: true }],
    run: function (v, H) {
      if (!H.ok(v.lc, v.rc)) return null;
      function lv(s, cut) { var n = ['C1', 'B2', 'B1', 'A2', 'A1']; for (var i = 0; i < cut.length; i++) if (s >= cut[i]) return n[i]; return 'A1 미만'; }
      var L = lv(v.lc, [490, 400, 275, 110, 60]), R = lv(v.rc, [455, 385, 275, 115, 60]), T = v.lc + v.rc, TL = lv(T, [945, 785, 550, 225, 120]);
      var desc = { C1: '복잡한 글·대화를 이해하고 유창하게 쓰는 수준', B2: '업무 회의·보고서를 상당히 이해하는 수준', B1: '익숙한 업무·일상 주제를 이해하는 수준', A2: '간단한 일상 표현을 이해하는 수준', A1: '아주 기초적인 표현을 아는 수준' };
      return {
        tone: 'ok', title: '토익 ' + T + '점 · 총점 기준 CEFR', big: TL, text: desc[TL] || '',
        lines: [['LC ' + v.lc + '점', L], ['RC ' + v.rc + '점', R]],
        notes: ['ETS(토익 주관사)가 발표한 영역별 최소 점수 기준이에요. 총점 기준은 영역 기준의 합으로 만든 참고값이에요. 말하기·쓰기 레벨은 토익스피킹·라이팅으로 따로 확인해요.'],
        values: { total: TL, lc: L, rc: R }
      };
    },
    tests: [{ in: { lc: 450, rc: 400 }, out: { total: 'B2', lc: 'B2', rc: 'B2' } }, { in: { lc: 350, rc: 300 }, out: { total: 'B1', lc: 'B1', rc: 'B1' } }],
    article: function () { return '<h2>CEFR란?</h2><p>CEFR(유럽 언어 공통 기준)은 외국어 실력을 A1(입문)부터 C2(원어민 수준)까지 6단계로 나눈 국제 기준이에요. 해외 대학·기업이나 비자 서류에서 많이 써요.</p><h2>토익 영역별 CEFR 최소 점수 (ETS 기준)</h2>' + tbl(['CEFR', 'LC', 'RC'], [['C1', '490', '455'], ['B2', '400', '385'], ['B1', '275', '275'], ['A2', '110', '115'], ['A1', '60', '60']]) + '<h2>예시</h2><p>LC 450, RC 400이면 두 영역 모두 B2예요. 총점 850점은 대체로 B2 수준이라고 볼 수 있어요.</p><h2>국내에서 자주 보는 기준</h2><ul><li>대기업 서류 지원: 보통 700~800점 이상을 요구하거나 우대</li><li>공무원 시험 영어 대체: 시험·직렬마다 기준 점수가 달라서 공고 확인</li></ul>'; },
    faqs: [
      { q: '토익 900점이면 C1인가요?', a: '<p>총점 기준으로는 B2 상위예요. LC 490·RC 455 이상이어야 영역별로 C1이에요.</p>' },
      { q: '토익 점수 유효기간은요?', a: '<p>토익 성적은 시험일로부터 2년간 유효해요.</p>' },
      { q: '토익으로 C2를 받을 수 있나요?', a: '<p>토익 LR은 C1까지만 매핑돼요. C2 수준 증명은 다른 시험이 필요해요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'gongmuwon-bonus', cat: 'study', name: '공무원 시험 가산점 계산기',
    short: '취업지원대상자·의사상자 가점을 과목별로 더해 공무원 필기 환산 점수 계산',
    desc: '공무원 시험 가산점 계산기. 과목별 점수에 취업지원대상자(10%·5%), 의사상자(5%·3%), 기술직 자격증 가산점을 과락 기준(40%)에 맞춰 더해 총점과 평균을 계산합니다.',
    lead: '과목 점수와 가산점 종류를 넣으면 <strong>가산점이 반영된 총점·평균</strong>을 계산해요.',
    inputs: [
      { id: 's1', type: 'number', label: '1과목', unit: '점', value: 80, max: 100, half: true }, { id: 's2', type: 'number', label: '2과목', unit: '점', value: 70, max: 100, half: true },
      { id: 's3', type: 'number', label: '3과목', unit: '점', value: 90, max: 100, half: true }, { id: 's4', type: 'number', label: '4과목', unit: '점', value: 60, max: 100, half: true },
      { id: 's5', type: 'number', label: '5과목 (없으면 비우기)', unit: '점', value: 75, max: 100 },
      { id: 'b', type: 'select', label: '보훈·의사상자 가점', value: 0, options: [[0, '없음'], [10, '취업지원대상자 10%'], [5, '취업지원대상자 5% / 의사상자 5%'], [3, '의사상자 3%']] },
      { id: 'lic', type: 'select', label: '기술직 자격증 가산점', value: 0, options: [[0, '없음 (행정직은 폐지)'], [3, '3% (산업기사 등)'], [5, '5% (기사 이상 등)']] }],
    run: function (v, H) {
      var sc = [v.s1, v.s2, v.s3, v.s4, v.s5].filter(function (s) { return H.ok(s); }); if (!sc.length) return null;
      var bp = +v.b + +v.lic, fail = sc.some(function (s) { return s < 40; });
      var add = sc.map(function (s) { return s >= 40 ? bp : 0; }), raw = H.sum(sc), tot = raw + H.sum(add);
      return {
        tone: fail ? 'bad' : 'ok', title: '가산점 반영 총점 (' + sc.length + '과목)', big: H.round(tot, 2) + '점', text: '평균 <b>' + H.round(tot / sc.length, 2) + '점</b> (가산 전 평균 ' + H.round(raw / sc.length, 2) + '점)',
        lines: sc.map(function (s, i) { return [(i + 1) + '과목', s + (add[i] ? ' + ' + add[i] : '') + '점']; }),
        alerts: [fail ? ['warn', '40점 미만 과목이 있어 과락이에요. 과락 과목에는 가산점이 붙지 않고 불합격 처리돼요.'] : null],
        notes: ['가산점은 각 과목 만점(100점)의 일정 비율을 그 과목 점수에 더해요. 취업지원대상자 가점 합격자는 선발예정인원의 30%로 제한되는 등 세부 규정이 있으니 시험 공고를 확인하세요.'],
        values: { total: tot }
      };
    },
    tests: [{ in: { s1: 80, s2: 70, s3: 90, s4: 60, s5: 75, b: '10', lic: '0' }, out: { total: 425 } }, { in: { s1: 80, s2: 30, s3: 90, s4: 60, s5: 75, b: '5', lic: '0' }, out: { total: 355 } }],
    article: function () { return '<h2>공무원 시험 가산점 종류</h2>' + tbl(['구분', '가산 비율'], [['취업지원대상자 (국가유공자 등)', '과목별 만점의 10% 또는 5%'], ['의사상자 등', '과목별 만점의 5% 또는 3%'], ['기술직 자격증 (직렬별 지정)', '3~5%'], ['행정직 자격증 (정보처리 등)', '2017년 폐지']]) + '<h2>계산 규칙</h2><ul><li>가산점은 <strong>각 과목 40% 이상</strong> 득점한 경우에만 그 과목에 더해요(과락이면 가산 없이 불합격).</li><li>취업지원대상자와 의사상자 가점은 중복되면 유리한 1개만 적용돼요.</li><li>자격증 가산점은 기술직 등 해당 직렬에서 정해진 자격증만 인정돼요.</li></ul><h2>예시</h2><p>5과목 80·70·90·60·75점(평균 75점)에 취업지원 10% → 각 과목 +10점 → 총점 425점, <strong>평균 85점</strong>이에요.</p>'; },
    faqs: [
      { q: '행정직은 자격증 가산점이 없나요?', a: '<p>2017년부터 행정직(일반행정 등)의 자격증 가산점은 폐지됐어요. 기술직은 직렬에 따라 남아 있어요.</p>' },
      { q: '가산점은 면접에도 반영되나요?', a: '<p>가산점은 필기시험 점수에 더해져 필기 합격 여부를 결정할 때 반영돼요.</p>' },
      { q: '가산점 서류는 언제 내요?', a: '<p>보통 원서 접수 때 가산점 대상 여부를 표시하고 필기시험 전후로 증빙을 제출해요. 공고의 기한을 꼭 지키세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'dday-study', cat: 'study', name: '시험 D-day 공부 계획 계산기',
    short: '시험일까지 남은 날과 쉬는 날을 빼고 하루에 공부할 분량 계산',
    desc: '시험 디데이 공부량 계산기. 시험일, 공부할 전체 분량(쪽·강의 수), 주당 쉬는 날, 복습 회독 수를 넣으면 D-day와 하루 공부량을 계산합니다.',
    lead: '시험까지 남은 날로 <strong>하루에 몇 쪽(몇 강)</strong>씩 해야 하는지 계산해요.',
    inputs: [{ id: 'exam', type: 'date', label: '시험일', value: 'today+60d' }, { id: 'now', type: 'date', label: '시작일 (보통 오늘)', value: 'today' },
      { id: 'amt', type: 'number', label: '공부할 전체 분량', unit: '쪽·강', value: 1000, half: true },
      { id: 'rounds', type: 'number', label: '목표 회독 수', unit: '회', value: 1, min: 1, half: true },
      { id: 'rest', type: 'number', label: '1주에 쉬는 날', unit: '일', value: 1, max: 6, half: true },
      { id: 'review', type: 'number', label: '시험 직전 총정리 기간', unit: '일', value: 0, half: true }],
    run: function (v, H) {
      var e = H.d(v.exam), n = H.d(v.now) || H.today(); if (!e) return null;
      var left = H.days(n, e); if (left <= 0) return { error: left === 0 ? '오늘이 시험일이에요. 화이팅!' : '시험일이 지났어요.' };
      var avail = Math.max(0, left - (v.review || 0)), study = Math.round(avail * (7 - (v.rest || 0)) / 7);
      var per = study > 0 && H.pos(v.amt) ? Math.ceil(v.amt * (v.rounds || 1) / study) : 0;
      return {
        tone: study > 0 ? 'ok' : 'bad', title: 'D-' + left, big: per ? '하루 ' + H.comma(per) + '쪽·강' : '공부일이 부족해요',
        lines: [['시험일', H.kdate(e) + ' (' + H.wd(e) + ')'], ['남은 날', left + '일'], ['실제 공부하는 날', study + '일'], ['총 분량 × 회독', H.comma((v.amt || 0) * (v.rounds || 1))]],
        values: { left: left, study: study, per: per }
      };
    },
    tests: [{ in: { exam: '2026-03-01', now: '2026-01-01', amt: 1000, rounds: 1, rest: 1, review: 0 }, out: { left: 59, study: 51, per: 20 } }],
    article: function () { return '<h2>계산 방법</h2><p class="formula">남은 날 = 시험일 − 오늘<br>공부하는 날 = (남은 날 − 총정리 기간) × (7 − 쉬는 날) ÷ 7<br>하루 분량 = 전체 분량 × 회독 수 ÷ 공부하는 날</p><h2>예시</h2><p>1월 1일부터 3월 1일 시험(D-59)까지 1,000쪽을 1회독, 주 1일 휴식이면 공부일 51일 → <strong>하루 20쪽</strong>이에요.</p><h2>계획 세우는 팁</h2><ul><li>2회독 이상은 두 번째부터 속도가 빨라지니, 1회독 분량을 넉넉히 잡으세요.</li><li>시험 직전 1~2주는 총정리·기출 회독 기간으로 따로 빼두세요.</li><li>계획이 밀리면 이 계산기로 다시 나눠서 하루 분량을 조정하세요.</li></ul>'; },
    faqs: [
      { q: 'D-day는 시험 당일을 포함하나요?', a: '<p>D-1은 시험 전날, D-day는 시험 당일이에요. 이 계산기는 오늘부터 시험 전날까지를 공부 가능한 날로 봐요.</p>' },
      { q: '인강 시간으로 계산하고 싶어요', a: '<p>분량에 강의 수를 넣으면 하루 몇 강인지 나와요. 배속을 쓰면 분량은 같지만 시간은 줄어요.</p>' },
      { q: '자격증 비용도 계산할 수 있나요?', a: '<p><a href="license-cost.html">자격증 취득 비용 계산기</a>를 이용하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'hanguksa-grade', cat: 'study', name: '한국사능력검정 급수 계산기',
    short: '한국사능력검정시험 점수로 심화(1~3급)·기본(4~6급) 급수 판정',
    desc: '한국사능력검정시험 급수 계산기. 심화·기본 시험 점수를 넣으면 1~6급 중 몇 급인지, 다음 급수까지 몇 점이 필요한지 알려줍니다.',
    lead: '한능검 점수를 넣으면 <strong>몇 급</strong>인지 바로 알려줘요.',
    inputs: [{ id: 'type', type: 'seg', label: '시험 종류', value: 'adv', options: [['adv', '심화'], ['basic', '기본']] }, { id: 'score', type: 'number', label: '내 점수 (100점 만점)', unit: '점', value: 75, max: 100 }],
    run: function (v, H) {
      if (!H.ok(v.score)) return null;
      var g = v.type === 'adv' ? ['1급', '2급', '3급'] : ['4급', '5급', '6급'], s = v.score, i = s >= 80 ? 0 : s >= 70 ? 1 : s >= 60 ? 2 : 3, next = [null, 80, 70, 60][i];
      return {
        tone: i < 3 ? 'ok' : 'bad', title: (v.type === 'adv' ? '심화' : '기본') + ' ' + s + '점', big: i < 3 ? g[i] : '불합격',
        text: next ? (i < 3 ? g[i - 1] : g[2]) + '까지 <b>' + (next - s) + '점</b> 더 필요해요' : '최고 급수예요!',
        lines: g.map(function (x, k) { return [x, [80, 70, 60][k] + '점 이상']; }),
        values: { grade: i < 3 ? g[i] : '불합격' }
      };
    },
    tests: [{ in: { type: 'adv', score: 75 }, out: { grade: '2급' } }, { in: { type: 'basic', score: 82 }, out: { grade: '4급' } }, { in: { type: 'adv', score: 55 }, out: { grade: '불합격' } }],
    article: function () { return '<h2>한국사능력검정시험 급수 기준</h2>' + tbl(['시험', '80점 이상', '70~79점', '60~69점'], [['심화', '1급', '2급', '3급'], ['기본', '4급', '5급', '6급']]) + '<p>심화는 50문항(1~3점 배점) 100점 만점이고, 60점 미만이면 급수가 나오지 않아요.</p><h2>어디에 쓰이나요?</h2><ul><li>공무원·공공기관 채용 시험의 한국사 과목 대체 또는 가산점</li><li>교원임용시험 응시 자격(심화 3급 이상)</li><li>일부 기업·군 간부 선발 가산점</li></ul><p>요구 급수는 시험마다 다르니 공고를 확인하세요. 한능검 성적은 유효기간이 없지만 채용기관이 기간을 제한하기도 해요.</p>'; },
    faqs: [
      { q: '몇 문제 틀리면 1급이에요?', a: '<p>문항마다 배점(1~3점)이 달라서 틀린 문제 수만으로는 정확히 알 수 없어요. 대략 2점짜리 기준 10문제 이내로 틀리면 1급 가능성이 높아요.</p>' },
      { q: '성적 유효기간이 있나요?', a: '<p>시험 자체에는 유효기간이 없어요. 다만 공무원 시험 등에서는 인정 기간을 따로 정할 수 있어요.</p>' },
      { q: '시험은 1년에 몇 번 있어요?', a: '<p>보통 1년에 6회 안팎 시행돼요. 국사편찬위원회 한국사능력검정시험 홈페이지에서 일정을 확인하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'license-cost', cat: 'study', name: '자격증 취득 비용 계산기',
    short: '필기·실기 응시료, 재응시 횟수, 교재·강의·발급비를 더해 자격증 총비용 계산',
    desc: '자격증 취득 비용 계산기. 필기·실기 응시료와 예상 응시 횟수, 교재비, 인강·학원비, 자격증 발급비를 넣어 합격까지 드는 총비용을 계산합니다.',
    lead: '자격증 하나 따는 데 <strong>총 얼마</strong>가 드는지 계산해요. 떨어질 경우까지 넣어 보세요.',
    inputs: [{ id: 'w', type: 'money', label: '필기 응시료', value: 19400, half: true, hint: '예: 정보처리기사 (Q-net 확인)' }, { id: 'wn', type: 'number', label: '필기 응시 횟수', unit: '회', value: 1, half: true },
      { id: 'p', type: 'money', label: '실기 응시료', value: 22600, half: true }, { id: 'pn', type: 'number', label: '실기 응시 횟수', unit: '회', value: 2, half: true },
      { id: 'book', type: 'money', label: '교재비', value: 30000, half: true }, { id: 'course', type: 'money', label: '인강·학원비', value: 100000, half: true },
      { id: 'issue', type: 'money', label: '자격증 발급비', value: 3100, half: true }, { id: 'refund', type: 'money', label: '국비·회사 지원 (환급)', value: 0, half: true }],
    run: function (v, H) {
      var exam = (v.w || 0) * (v.wn || 0) + (v.p || 0) * (v.pn || 0), total = exam + H.sum([v.book, v.course, v.issue]) - (v.refund || 0);
      if (!H.ok(total)) return null;
      return {
        tone: 'ok', title: '총 취득 비용', big: H.won(total),
        lines: [['응시료 합계', H.won(exam)], ['교재·강의', H.won((v.book || 0) + (v.course || 0))], ['발급비', H.won(v.issue || 0)], ['지원·환급', '−' + H.won(v.refund || 0)]],
        notes: ['응시료는 종목·연도마다 바뀌어요. 큐넷(Q-net) 등 시행기관 공고를 확인하세요. 국민내일배움카드로 강의비를 지원받을 수 있는 과정도 있어요.'],
        values: { total: total }
      };
    },
    tests: [{ in: { w: 19400, wn: 1, p: 22600, pn: 2, book: 30000, course: 100000, issue: 3100, refund: 0 }, out: { total: 197700 } }],
    article: function () { return '<h2>자격증 비용 항목</h2><ul><li><strong>응시료</strong>: 필기·실기 각각 내요. 떨어지면 다시 내야 하니 재응시 가능성도 넣어 보세요.</li><li><strong>교재·강의</strong>: 독학이면 교재비만, 인강·학원이면 수강료가 커져요.</li><li><strong>발급비</strong>: 합격 후 자격증(수첩형·카드형) 발급 수수료와 우편료</li></ul><p class="formula">총비용 = 필기 응시료 × 횟수 + 실기 응시료 × 횟수 + 교재 + 강의 + 발급비 − 지원금</p><h2>비용 줄이는 법</h2><ul><li>국민내일배움카드로 훈련 과정 수강료 일부 지원</li><li>회사 자격증 취득 지원금·합격 축하금 확인</li><li>필기 합격 후 2년간 필기 면제(국가기술자격) — 실기에 집중</li></ul>'; },
    faqs: [
      { q: '필기 합격하면 몇 번까지 실기를 볼 수 있어요?', a: '<p>국가기술자격은 필기 합격자 발표일로부터 2년간 필기가 면제돼 그 기간 안에 실기를 여러 번 볼 수 있어요.</p>' },
      { q: '응시료는 어디서 확인하나요?', a: '<p>국가기술자격은 큐넷(Q-net) 종목별 시험정보에서 확인할 수 있어요.</p>' },
      { q: '자격증 공부 계획도 세우고 싶어요', a: '<p><a href="dday-study.html">시험 D-day 공부 계획 계산기</a>로 하루 공부량을 계산해 보세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'scholarship-bracket', cat: 'study', name: '국가장학금 소득구간 계산기',
    short: '가구원 수와 월 소득인정액으로 국가장학금 1~9구간과 연간 지원금 추정',
    desc: '국가장학금 소득구간 계산기. 가구원 수와 월 소득인정액(소득 + 재산 환산)을 넣으면 2026년 기준중위소득 대비 비율로 1~9구간과 국가장학금 I유형 연간 지원 금액을 추정합니다.',
    lead: '우리 집 <strong>소득구간</strong>과 받을 수 있는 <strong>국가장학금</strong>을 미리 추정해요.',
    inputs: [{ id: 'size', type: 'select', label: '가구원 수', value: 4, options: [[1, '1인'], [2, '2인'], [3, '3인'], [4, '4인'], [5, '5인'], [6, '6인 이상']] },
      { id: 'inc', type: 'money', label: '월 소득인정액 (추정)', value: 4000000, hint: '월 소득 + 재산(집·차·예금)을 소득으로 환산한 금액. 재산이 많으면 크게 올라가요' },
      { id: 'multi', type: 'seg', label: '다자녀 가구 (자녀 2명 이상)', value: 'no', options: [['no', '아니요'], ['12', '첫째·둘째'], ['3', '셋째 이상']] }],
    run: function (v, H) {
      var S = H.ext.scholarship, med = S.medianIncome2026[+v.size]; if (!H.ok(v.inc) || v.inc < 0) return null;
      var r = v.inc / med, b = 10; for (var i = 0; i < S.brackets.length; i++) if (r <= S.brackets[i] + 1e-12) { b = i + 1; break; }
      var key = b <= 3 ? '1-3' : b <= 6 ? '4-6' : b <= 8 ? '7-8' : b === 9 ? '9' : null;
      var amt = !key ? 0 : v.multi === '3' ? -1 : v.multi === '12' ? S.multiChild12[key] : S.amount[key];
      return {
        tone: b <= 9 ? 'ok' : 'bad', title: '예상 소득구간', big: b <= 9 ? b + '구간' : '지원 구간 밖 (10구간)',
        text: '기준중위소득의 <b>' + H.pct(r) + '</b> · 국가장학금 I유형 연간 <b>' + (amt < 0 ? '등록금 전액' : H.won(amt)) + '</b>' + (amt > 0 ? ' (학기당 ' + H.won(amt / 2) + ')' : ''),
        lines: [[v.size + '인 가구 기준중위소득 (월)', H.won(med)], ['내 소득인정액', H.won(v.inc)]],
        notes: ['기초생활수급자·차상위 가구는 등록금 전액 지원이에요. 실제 구간은 한국장학재단이 금융·재산 조회로 정하는 "소득인정액"으로 결정되고 신청한 학기마다 달라질 수 있어요. 2027학년도부터 구간 체계 개편이 예정돼 있어요.'],
        values: { bracket: b, amount: amt }
      };
    },
    tests: [{ in: { size: '4', inc: 4000000, multi: 'no' }, out: { bracket: 3, amount: 6000000 } }, { in: { size: '4', inc: 6494738, multi: 'no' }, out: { bracket: 5, amount: 4400000 } }, { in: { size: '1', inc: 9000000, multi: 'no' }, out: { bracket: 10, amount: 0 } }],
    article: function (H) { var S = H.ext.scholarship; return '<h2>소득구간이란?</h2><p>한국장학재단은 가구의 <strong>소득인정액</strong>(월 소득 + 재산을 소득으로 환산한 금액)을 가구원 수별 기준중위소득과 비교해 1~10구간으로 나눠요. 9구간(중위소득 300%) 이하면 국가장학금 I유형을 받을 수 있어요.</p><h2>2026학년도 구간별 지원 금액 (연간)</h2>' + tbl(['구간', '기본', '다자녀 첫째·둘째'], [['기초·차상위', '등록금 전액', '등록금 전액'], ['1~3구간', H.won(S.amount['1-3']), H.won(S.multiChild12['1-3'])], ['4~6구간', H.won(S.amount['4-6']), H.won(S.multiChild12['4-6'])], ['7~8구간', H.won(S.amount['7-8']), H.won(S.multiChild12['7-8'])], ['9구간', H.won(S.amount['9']), H.won(S.multiChild12['9'])]]) + '<p>다자녀 가구의 셋째 이상은 9구간 이하면 등록금 전액을 지원해요. 등록금보다 많이 받을 수는 없어요.</p><h2>구간 기준 (기준중위소득 대비)</h2><p>1구간 30% 이하, 2구간 50%, 3구간 70%, 4구간 90%, 5구간 100%, 6구간 130%, 7구간 150%, 8구간 200%, 9구간 300% 이하</p>'; },
    faqs: [
      { q: '소득인정액은 어떻게 알 수 있나요?', a: '<p>국가장학금을 신청하면 한국장학재단이 소득·재산을 조회해 알려줘요. 신청 전에는 정확히 알기 어려워 이 계산기는 추정용이에요.</p>' },
      { q: '부모님 집이 있으면 구간이 많이 올라가나요?', a: '<p>재산은 일정 기본 공제 후 소득으로 환산돼서 더해져요. 부채는 빼 주지만, 재산이 크면 구간이 크게 오를 수 있어요.</p>' },
      { q: '성적 기준도 있나요?', a: '<p>직전 학기 12학점 이상 이수, 100점 만점 80점 이상(C학점 경고제 등 예외 있음)이 기본 성적 기준이에요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'student-loan-repay', cat: 'study', name: '학자금 대출 상환 계산기',
    short: '대출금·금리·거치기간·상환기간으로 학자금 대출 월 상환액과 총이자 계산',
    desc: '학자금 대출 상환 계산기. 한국장학재단 일반상환 학자금대출의 대출금, 금리(2026년 1.7%), 거치기간, 상환기간을 넣으면 거치 중 월 이자와 상환기간 월 납부액, 총이자를 계산합니다.',
    lead: '학자금 대출을 <strong>매달 얼마씩 갚아야 하는지</strong> 계산해요.',
    inputs: [{ id: 'amt', type: 'money', label: '대출 잔액', value: 10000000 },
      { id: 'rate', type: 'number', label: '금리 (연)', unit: '%', value: 1.7, step: 0.01, half: true },
      { id: 'grace', type: 'number', label: '거치기간 (이자만 냄)', unit: '년', value: 0, max: 10, half: true },
      { id: 'yrs', type: 'number', label: '상환기간', unit: '년', value: 10, max: 20 }],
    run: function (v, H) {
      if (!H.pos(v.amt, v.yrs) || !H.ok(v.rate)) return null;
      var r = v.rate / 100, n = Math.round(v.yrs * 12), m = H.pmt(v.amt, r, n), gi = Math.round(v.amt * r / 12), g = Math.round((v.grace || 0) * 12);
      var interest = Math.round(m * n - v.amt) + gi * g;
      return {
        tone: 'ok', title: '상환기간 월 납부액 (원리금균등)', big: H.won(m),
        text: g ? '거치기간 ' + g + '개월 동안은 월 <b>' + H.won(gi) + '</b> (이자만)' : '',
        lines: [['총 상환 개월', (g + n) + '개월'], ['총이자', H.won(interest)], ['총 갚는 돈', H.won(v.amt + interest), 'total']],
        notes: ['취업 후 상환 학자금대출(ICL)은 소득이 상환기준소득을 넘을 때부터 소득에 따라 원천징수 방식으로 갚아서 계산이 달라요. 실제 금리는 대출 받은 학기의 금리를 확인하세요.'],
        values: { monthly: Math.round(m), interest: interest }
      };
    },
    tests: [{ in: { amt: 10000000, rate: 1.7, grace: 0, yrs: 10 }, out: { monthly: 90676, interest: 881136 } }, { in: { amt: 10000000, rate: 1.7, grace: 1, yrs: 10 }, out: { interest: 1051140 } }],
    article: function (H) { return '<h2>학자금 대출 종류</h2><ul><li><strong>일반상환 학자금대출</strong>: 거치기간(최대 10년) 동안 이자만 내고, 상환기간(최대 10년)에 원리금을 나눠 갚아요.</li><li><strong>취업 후 상환 학자금대출</strong>: 취업 등으로 소득이 생기면 그때부터 소득에 비례해 갚아요.</li></ul><p>' + H.Y1 + '년 학자금대출 금리는 연 ' + H.pct(H.ext.studentLoanRate, 1) + '예요(고정금리).</p><h2>계산 방법 (원리금균등)</h2><p class="formula">월 납부액 = 대출금 × 월이율 ÷ (1 − (1 + 월이율)<sup>−개월수</sup>)</p><h2>예시</h2><p>1,000만 원, 1.7%, 10년 상환이면 월 <strong>약 90,676원</strong>, 총이자 약 88만 원이에요. 거치기간 1년을 두면 그동안 월 14,166원씩 이자를 내요.</p>'; },
    faqs: [
      { q: '중도상환 수수료가 있나요?', a: '<p>한국장학재단 학자금대출은 중도상환 수수료 없이 언제든 갚을 수 있어요.</p>' },
      { q: '연체하면 어떻게 되나요?', a: '<p>연체이자가 붙고, 오래 연체하면 신용정보에 등록될 수 있어요. 어려우면 상환 유예 제도를 알아보세요.</p>' },
      { q: '국가장학금도 받을 수 있나요?', a: '<p><a href="scholarship-bracket.html">국가장학금 소득구간 계산기</a>로 받을 수 있는 금액을 먼저 확인하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'school-grade', cat: 'study', name: '내신 등급 계산기 (9등급·5등급)',
    short: '석차와 수강자 수로 내신 9등급제·5등급제 등급과 백분위 계산',
    desc: '고등학교 내신 등급 계산기. 과목 석차, 동석차 수, 수강자 수를 넣으면 9등급제(누적 4·11·23·40·60·77·89·96%)와 2025년 고1부터 적용되는 5등급제(10·34·66·90%) 등급을 계산합니다.',
    lead: '석차와 수강자 수를 넣으면 <strong>9등급제·5등급제 내신 등급</strong>을 계산해요.',
    inputs: [{ id: 'rank', type: 'number', label: '내 석차', unit: '등', value: 12, min: 1, half: true }, { id: 'n', type: 'number', label: '수강자 수', unit: '명', value: 300, min: 1, half: true },
      { id: 'ties', type: 'number', label: '동석차 인원 (나 포함, 없으면 1)', unit: '명', value: 1, min: 1 }],
    run: function (v, H) {
      if (!H.pos(v.rank, v.n)) return null;
      if (v.rank > v.n) return { error: '석차가 수강자 수보다 클 수 없어요.' };
      var mid = v.rank + ((v.ties || 1) - 1) / 2, p = mid / v.n * 100;
      function g(cuts) { for (var i = 0; i < cuts.length; i++) if (p <= cuts[i] + 1e-9) return i + 1; return cuts.length + 1; }
      var g9 = g([4, 11, 23, 40, 60, 77, 89, 96]), g5 = g([10, 34, 66, 90]);
      return {
        tone: 'ok', title: '상위 ' + H.round(p, 2) + '%', big: '9등급제 ' + g9 + '등급 · 5등급제 ' + g5 + '등급',
        lines: [['9등급제 1등급 인원 (4%)', Math.floor(v.n * 0.04 + 1e-9) + '명까지'], ['5등급제 1등급 인원 (10%)', Math.floor(v.n * 0.1 + 1e-9) + '명까지'], (v.ties || 1) > 1 ? ['동석차 반영 중간석차', H.round(mid, 1) + '등'] : null],
        notes: ['2025년 고1(2028학년도 대입)부터 5등급제, 그 이전 학년은 9등급제가 적용돼요. 동석차가 있으면 중간석차(석차 + (동석차 수 − 1) ÷ 2)로 백분율을 계산해요.'],
        values: { g9: g9, g5: g5 }
      };
    },
    tests: [{ in: { rank: 12, n: 300, ties: 1 }, out: { g9: 1, g5: 1 } }, { in: { rank: 13, n: 300, ties: 1 }, out: { g9: 2 } }, { in: { rank: 30, n: 300, ties: 3 }, out: { g9: 2, g5: 2 } }],
    article: function () { return '<h2>9등급제 누적 비율</h2>' + tbl(['등급', '누적 비율'], [['1', '4% 이하'], ['2', '11%'], ['3', '23%'], ['4', '40%'], ['5', '60%'], ['6', '77%'], ['7', '89%'], ['8', '96%'], ['9', '100%']]) + '<h2>5등급제 누적 비율 (2025년 고1부터)</h2>' + tbl(['등급', '누적 비율'], [['1', '10% 이하'], ['2', '34%'], ['3', '66%'], ['4', '90%'], ['5', '100%']]) + '<h2>계산 방법</h2><p class="formula">석차 백분율 = (석차 + (동석차 수 − 1) ÷ 2) ÷ 수강자 수 × 100</p><p>예: 300명 중 12등이면 4%로 9등급제 1등급, 13등이면 4.33%로 2등급이에요.</p>'; },
    faqs: [
      { q: '수강자가 적으면 1등급이 없을 수도 있나요?', a: '<p>네. 9등급제에서 수강자 24명이면 4%가 0.96명이라 1등급이 0명이 될 수 있어요.</p>' },
      { q: '5등급제는 누구에게 적용돼요?', a: '<p>2025년 고등학교 1학년부터(2028학년도 대입) 적용돼요.</p>' },
      { q: '석차는 어디서 확인하나요?', a: '<p>학기말 성적통지표나 학교생활기록부에 과목별 석차(동석차 수)와 수강자 수가 나와요. 실제 등급은 학교가 산출한 값이 기준이에요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'retake-cost', cat: 'study', name: '재수 비용 계산기',
    short: '재수학원·생활비·교재·모의고사와 그동안 못 번 돈까지 재수 1년 총비용 계산',
    desc: '재수 비용 계산기. 재수종합반·기숙학원·독학재수 학원비, 생활비, 교재·인강, 모의고사 응시료와 기회비용(그 시간에 알바했다면 번 돈)을 더해 재수 1년 총비용을 계산합니다.',
    lead: '재수 1년에 드는 <strong>진짜 비용</strong>을 계산해요. 못 번 돈(기회비용)까지 볼 수 있어요.',
    inputs: [{ id: 'fee', type: 'money', label: '월 학원비', value: 1500000, half: true }, { id: 'months', type: 'number', label: '기간', unit: '개월', value: 10, half: true },
      { id: 'live', type: 'money', label: '월 생활비 (식비·교통·용돈)', value: 500000, half: true }, { id: 'book', type: 'money', label: '교재·인강 (총)', value: 1000000, half: true },
      { id: 'mock', type: 'money', label: '사설 모의고사 (총)', value: 300000 },
      { id: 'opp', type: 'check', label: '기회비용 포함 (그 시간에 최저시급 알바를 했다면)' },
      { id: 'hours', type: 'number', label: '알바했다면 월 근무시간', unit: '시간', value: 209, when: 'opp=true' }],
    run: function (v, H) {
      var m = v.months || 0, cost = (v.fee || 0) * m + (v.live || 0) * m + (v.book || 0) + (v.mock || 0), opp = v.opp ? Math.round(H.minWage(H.Y1) * (v.hours || 0) * m) : 0;
      if (!H.ok(cost)) return null;
      return {
        title: '재수 1년 비용', big: H.won(cost + opp), text: '<b>' + H.man(cost + opp) + '</b>' + (opp ? ' (기회비용 ' + H.man(opp) + ' 포함)' : ''),
        lines: [['학원비', H.won((v.fee || 0) * m)], ['생활비', H.won((v.live || 0) * m)], ['교재·인강', H.won(v.book || 0)], ['모의고사', H.won(v.mock || 0)], opp ? ['기회비용 (최저시급 ' + H.won(H.minWage(H.Y1)) + ')', H.won(opp)] : null],
        values: { total: cost + opp }
      };
    },
    tests: [{ in: { fee: 1500000, months: 10, live: 500000, book: 1000000, mock: 300000, opp: false }, out: { total: 21300000 } }, { in: { fee: 1500000, months: 10, live: 500000, book: 1000000, mock: 300000, opp: true, hours: 209 }, out: { total: 42868800 } }],
    article: function () { return '<h2>재수 방식별 학원비 (대략)</h2>' + tbl(['방식', '월 비용 (대략)'], [['독학재수 (관리형 독서실+인강)', '50만~100만 원'], ['재수종합반', '150만~250만 원'], ['기숙학원', '300만~400만 원 이상']]) + '<p>지역·학원마다 차이가 크니 상담 때 받은 금액을 넣으세요.</p><h2>기회비용이란?</h2><p>재수하는 동안 일을 했다면 벌 수 있었던 돈이에요. 2026년 최저시급(10,320원)으로 월 209시간 일하면 월 약 215만 원이라, 10개월이면 약 2,157만 원이에요.</p><h2>계산 공식</h2><p class="formula">재수 비용 = (학원비 + 생활비) × 개월 + 교재·인강 + 모의고사 (+ 기회비용)</p>'; },
    faqs: [
      { q: '재수학원비도 교육비 공제가 되나요?', a: '<p>입시학원비는 연말정산 교육비 공제 대상이 아니에요(취학 전 아동 학원비만 가능).</p>' },
      { q: '반수 비용은 어떻게 계산해요?', a: '<p>기간을 5~6개월로 줄이고, 대학 등록금(휴학 여부)을 따로 더해 보세요.</p>' },
      { q: '내신 등급도 계산할 수 있나요?', a: '<p><a href="school-grade.html">내신 등급 계산기</a>를 이용하세요.</p>' }
    ]
  },
  /* ---------------------------------------------------------------- */
  {
    slug: 'suneung-percentile', cat: 'study', name: '수능 표준점수 → 백분위·등급 추정기',
    short: '수능 국어·수학·탐구 표준점수를 정규분포로 백분위·등급으로 추정',
    desc: '수능 표준점수 백분위 계산기. 국어·수학(평균 100, 표준편차 20)과 탐구(평균 50, 표준편차 10) 표준점수를 정규분포로 근사해 백분위와 등급을 추정합니다.',
    lead: '수능 <strong>표준점수</strong>를 넣으면 대략의 <strong>백분위·등급</strong>을 알려줘요.',
    inputs: [{ id: 'type', type: 'seg', label: '영역', value: 'ks', options: [['ks', '국어·수학'], ['tam', '사회·과학탐구']] }, { id: 'sc', type: 'number', label: '표준점수', unit: '점', value: 130 }],
    run: function (v, H) {
      if (!H.ok(v.sc)) return null;
      var m = v.type === 'ks' ? 100 : 50, s = v.type === 'ks' ? 20 : 10, z = (v.sc - m) / s, p = H.normCdf(z) * 100, top = 100 - p;
      var cuts = [4, 11, 23, 40, 60, 77, 89, 96], g = 9; for (var i = 0; i < cuts.length; i++) if (top <= cuts[i]) { g = i + 1; break; }
      return {
        tone: 'ok', title: '추정 백분위', big: H.round(p, 1), text: '상위 약 <b>' + H.round(top, 1) + '%</b> · 추정 <b>' + g + '등급</b>',
        lines: [['표준점수 기준', '평균 ' + m + ' · 표준편차 ' + s], ['z 점수', H.round(z, 2)]],
        notes: ['표준점수는 정의상 평균 ' + m + '·표준편차 ' + s + '로 맞춰지지만, 실제 점수 분포는 정규분포와 달라요(특히 최상위권). 정확한 백분위·등급컷은 성적표와 평가원 채점 결과를 확인하세요.'],
        values: { pct: H.round(p, 1), grade: g }
      };
    },
    tests: [{ in: { type: 'ks', sc: 140 }, out: { pct: 97.7, grade: 1 } }, { in: { type: 'tam', sc: 50 }, out: { pct: 50, grade: 5 } }],
    article: function () { return '<h2>표준점수란?</h2><p>표준점수는 시험이 어렵든 쉽든 비교할 수 있게, 내 원점수가 평균에서 얼마나 떨어져 있는지를 바꾼 점수예요.</p><p class="formula">국어·수학 표준점수 = 20 × (원점수 − 평균) ÷ 표준편차 + 100<br>탐구 표준점수 = 10 × (원점수 − 평균) ÷ 표준편차 + 50</p><h2>백분위 추정</h2><p>점수가 정규분포를 따른다고 보면, 표준점수 140(국어)은 평균보다 표준편차 2배 위(z = 2)라 백분위 약 97.7이에요. 실제 백분위는 같은 점수 이하 학생 비율로 계산돼 조금 다를 수 있어요.</p><h2>등급 비율 (9등급)</h2><p>1등급 4%, 2등급 11%, 3등급 23%, 4등급 40%, 5등급 60%, 6등급 77%, 7등급 89%, 8등급 96%까지 (누적). 영어·한국사는 절대평가예요.</p>'; },
    faqs: [
      { q: '시험이 어려우면 표준점수가 올라가나요?', a: '<p>네. 평균이 낮고 점수가 넓게 퍼지면 같은 원점수라도 표준점수 최고점이 높아져요.</p>' },
      { q: '영어도 계산할 수 있나요?', a: '<p>영어는 절대평가라 원점수 90점 이상 1등급, 80점 이상 2등급처럼 10점 단위로 등급이 정해져요.</p>' },
      { q: '왜 실제와 다를 수 있나요?', a: '<p>실제 점수 분포가 정규분포가 아니고, 동점자가 많은 구간이 있기 때문이에요. 이 계산기는 대략적인 위치를 보는 용도예요.</p>' }
    ]
  }
  ];
  if (isNode) module.exports = list; else root.Engine.register(list);
})(this);
