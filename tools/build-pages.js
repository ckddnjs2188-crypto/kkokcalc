/* =====================================================================
 * 페이지 생성 스크립트
 * 사용법 (Node.js 설치 필요):  node tools/build-pages.js
 *  - data/rates.js 를 고친 뒤 실행하면 제목·설명글·예시표의 연도와 금액이 새 숫자로 바뀝니다.
 *  - 도메인을 정했다면 아래 SITE 값을 바꾸고 실행하세요 (sitemap·canonical·공유 이미지 주소가 바뀜).
 *  - 계산기 화면 자체는 이 스크립트 없이도 rates.js 숫자를 바로 사용합니다.
 *  ⚠️ 실행하면 *.html, sitemap.xml, robots.txt 가 다시 만들어집니다.
 *     HTML 파일에 직접 넣은 인증 태그·애드센스 코드는 지워지니, 그 코드는 이 파일의 head() 안에도 넣어 두세요.
 * ===================================================================== */
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..');
const C = require(path.join(OUT, 'js/calc-core.js'));
const R = C.RATES;
const SITE = 'https://calc.saidalab.com'; // 사이트 도메인 (끝에 / 없이)
const SITE_NAME = '꼭맞는 계산기'; // ← 사이트 이름 (바꾸면 모든 페이지에 반영)
// ▼ 아래 3개는 받으면 따옴표 안에 값만 넣으세요. 이 스크립트를 실행하면 모든 페이지에 자동으로 들어갑니다.
const GOOGLE_VERIFY = '';   // 구글 서치콘솔 content="..." 안의 값
const NAVER_VERIFY = '8bbb292170e5b5730df7a58e2984593def7dae96';    // 네이버 서치어드바이저 content="..." 안의 값
const ADSENSE_CLIENT = '';  // 애드센스 게시자 ID, 예: 'ca-pub-1234567890123456'
const CONTACT_EMAIL = 'kkokcalc@gmail.com'; // 문의 페이지에 공개되는 이메일 (사이트 전용 메일)
const GA_ID = 'G-9NY88MDB8Z'; // 구글 애널리틱스 측정 ID (방문자 통계, 운영자만 봄)
// 사이트에 보여줄 두 해 (rates.js 에 두 해 모두 있어야 함)
const Y1 = 2026, Y2 = 2027;
const W1 = R.years[Y1].minimumWage, W2 = R.years[Y2].minimumWage;
const won = n => Math.round(n).toLocaleString('ko-KR') + '원';
const comma = n => Math.round(n).toLocaleString('ko-KR');
const today = R.lastChecked;

const CALCS = [
  { slug: 'juhyu-split', name: '쪼개기 알바 주휴수당 판별기', short: '주 15시간 근처, 여러 곳에서 일할 때 주휴수당 대상인지 4주 평균으로 확인', tag: '판별' },
  { slug: 'juhyu', name: '주휴수당 계산기', short: '시급과 근무시간만 넣으면 주휴수당과 한 달 환산액', tag: '계산' },
  { slug: 'night-pay', name: '편의점 야간알바 수당 계산기', short: '밤 10시~아침 6시 야간수당, 5인 미만 사업장 구분', tag: '계산' },
  { slug: 'severance-check', name: '알바 퇴직금 판별기', short: '1년·주 15시간 기준으로 퇴직금 대상인지, 대략 얼마인지', tag: '판별' },
  { slug: 'tax-vs-insurance', name: '3.3% vs 4대보험 실수령액 비교', short: '같은 월급, 3.3% 떼일 때와 4대보험 가입 시 손에 쥐는 돈 비교', tag: '비교' },
  { slug: 'monthly-to-hourly', name: '월급→시급 환산 · 최저임금 위반 체크', short: '내 월급을 시급으로 바꿔 최저임금보다 적은지 확인', tag: '체크' },
  { slug: 'annual-leave', name: '1년 미만 알바 연차 계산기', short: '입사 1년이 안 됐을 때 생기는 연차 개수와 발생일', tag: '계산' }
];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = h => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const url = slug => slug === 'index' ? SITE + '/' : SITE + '/' + slug;

/* 분야(카테고리). hub = 분야 모음 페이지 주소, consult = 각 페이지 안내문에 넣을 상담처 */
const CATS = [
  { id: 'work', hub: 'alba-calculators', name: '알바·근로', icon: '💼', desc: '주휴수당, 야간수당, 퇴직금, 연차, 실업급여, 육아휴직까지 일하는 사람을 위한 계산기', consult: '<a href="tel:1350">고용노동부 고객상담센터 ☎ 1350</a>' },
  { id: 'side', hub: 'side-job-calculators', name: '부업·프리랜서', icon: '🛵', desc: '3.3% 종합소득세 환급, 직장인 N잡 건강보험료, 강사료 기타소득·사업소득 세금', consult: '<a href="tel:126">국세상담센터 ☎ 126</a>(세금), 국민건강보험공단 ☎ 1577-1000(보험료)' },
  { id: 'military', hub: 'military-calculators', name: '군대', icon: '🎖️', desc: '병사 월급 총액, 장병내일준비적금, 전역할 때 모이는 돈, 사회복무요원 소집해제일', consult: '<a href="tel:15889090">병무청 민원상담 ☎ 1588-9090</a> 또는 소속 부대' },
  { id: 'study', hub: 'student-calculators', name: '학생·수험', icon: '📚', desc: '고등학교 내신 등급 (9등급제·5등급제)', consult: '재학 중인 학교 또는 관할 교육청' },
  { id: 'baby', hub: 'baby-calculators', name: '임신·육아', icon: '👶', desc: '출산휴가 급여, 부부 육아휴직(6+6), 부모급여·아동수당 총액, 어린이집 vs 가정양육, 아기 성장 백분위', consult: '<a href="tel:129">보건복지상담센터 ☎ 129</a> 또는 담당 의사' },
  { id: 'biz', hub: 'business-calculators', name: '자영업', icon: '🏪', desc: '간이과세자 부가세, 직원 인건비, 카드수수료, 노란우산공제 절세', consult: '<a href="tel:126">국세상담센터 ☎ 126</a> 또는 <a href="tel:15330100">소상공인시장진흥공단 ☎ 1533-0100</a>' },
  { id: 'home', hub: 'housing-calculators', name: '집·이사', icon: '🏠', desc: '복비(중개보수), 청약 가점, 전세 vs 월세, 전세대출 이자, 생애최초 취득세, 깡통전세 위험도', consult: '공인중개사·법무사 또는 <a href="tel:15669009">주택도시기금 ☎ 1566-9009</a>' },
  { id: 'car', hub: 'car-calculators', name: '차·교통', icon: '🚗', desc: '자동차세 연납 할인, 과속 과태료·범칙금', consult: '관할 시·군·구청(자동차세) 또는 경찰청 민원콜센터 ☎ 182' },
  { id: 'life', hub: 'life-calculators', name: '건강·생활', icon: '🏃', desc: '위고비·마운자로 증량 일정과 비용', consult: '건강 관련 판단은 의사·약사와 상담하세요' },
  { id: 'wedding', hub: 'wedding-calculators', name: '결혼·경조사', icon: '💍', desc: '축의금·조의금, 결혼 비용, 신혼부부 대출, 기념일', consult: '대출은 <a href="tel:15669009">주택도시기금 ☎ 1566-9009</a> 또는 취급 은행' },
  { id: 'pet', hub: 'pet-calculators', name: '반려동물', icon: '🐶', desc: '강아지 나이 환산, 고양이 사료량, 양육비, 펫보험, 중성화 시기', consult: '건강 관련 판단은 동물병원 수의사와 상담하세요' }
];
CALCS.forEach(c => { c.cat = 'work'; });
const catOf = id => CATS.find(c => c.id === id);
/* 계산기 정의 불러오기 (js/calcs/*.js) */
const H = require(path.join(OUT, 'js/helpers.js'));
const Engine = require(path.join(OUT, 'js/engine.js'));
/* ▼ 공개할 계산기 목록 (검증을 마친 것만). 여기 없는 계산기는 페이지를 만들지 않고, 목록·사이트맵에도 넣지 않습니다.
 *   js/calcs/*.js 에 정의만 있고 여기 없는 계산기는 '보류' 상태입니다. 검증 후 slug 를 추가하면 공개됩니다. */
const PUBLISH = new Set([
  // 알바·근로 (CALCS 7개 + 아래 8개)
  'juhyu-split', 'juhyu', 'night-pay', 'severance-check', 'tax-vs-insurance', 'monthly-to-hourly', 'annual-leave',
  'extra-shift-juhyu', 'probation-pay', 'holiday-pay', 'alba-unemployment-check', 'unemployment-benefit', 'parental-leave-pay', 'small-business-pay', 'daily-worker-tax',
  // 부업·프리랜서
  'freelancer-tax-refund', 'njob-health-insurance', 'lecture-fee-tax',
  // 군대
  'soldier-pay-total', 'soldier-savings', 'discharge-money', 'social-service-date',
  // 임신·육아
  'maternity-leave-pay', 'dual-parental-leave', 'child-benefit-total', 'daycare-vs-home', 'baby-growth-percentile',
  // 자영업
  'simple-vat', 'employee-cost', 'card-fee', 'yellow-umbrella-tax',
  // 차·교통
  'car-tax-prepay', 'speeding-fine',
  // 집
  'first-home-acq-tax', 'jeonse-ratio-risk', 'brokerage-fee', 'subscription-score', 'jeonse-vs-wolse', 'jeonse-loan-interest', 'real-housing-cost',
  // 학생
  'school-grade',
  // 건강·생활
  'glp1-schedule-cost'
]);
const SPECS = [];
fs.readdirSync(path.join(OUT, 'js/calcs')).filter(f => f.endsWith('.js')).sort().forEach(f => {
  require(path.join(OUT, 'js/calcs', f)).forEach(s => { s.file = f; if (PUBLISH.has(s.slug)) SPECS.push(s); });
});
CALCS.forEach(c => { if (!PUBLISH.has(c.slug)) throw new Error('CALCS 에 있지만 PUBLISH 에 없음: ' + c.slug); });
PUBLISH.forEach(slug => { if (!CALCS.some(c => c.slug === slug) && !SPECS.some(s => s.slug === slug)) throw new Error('PUBLISH 에 있지만 정의가 없음: ' + slug); });
const ALL = [...CALCS, ...SPECS.map(s => ({ slug: s.slug, name: s.name, short: s.short, cat: s.cat, tag: s.tag || '' }))];
// 공개 계산기가 하나도 없는 분야는 숨김
for (let i = CATS.length - 1; i >= 0; i--) if (!ALL.some(c => c.cat === CATS[i].id)) CATS.splice(i, 1);
const write = (file, html) => fs.writeFileSync(path.join(OUT, file), html.replace(/알바생 계산기 모음/g, SITE_NAME));

function head({ slug, title, desc, jsonld }) {
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url(slug)}">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="favicon.svg" type="image/svg+xml">

<!-- Open Graph (카카오톡·페이스북 등에 링크 공유 시 보이는 정보) -->
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE_NAME}">
<meta property="og:locale" content="ko_KR">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url(slug)}">
<meta property="og:image" content="${SITE}/og-image.png">
<meta name="twitter:card" content="summary_large_image">

${GOOGLE_VERIFY && slug === 'index' ? `<meta name="google-site-verification" content="${esc(GOOGLE_VERIFY)}">\n` : ''}${NAVER_VERIFY && slug === 'index' ? `<meta name="naver-site-verification" content="${esc(NAVER_VERIFY)}">\n` : ''}${ADSENSE_CLIENT ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(ADSENSE_CLIENT)}" crossorigin="anonymous"></script>\n` : ''}<!-- ▼ [구글 서치콘솔 인증] 서치콘솔에서 받은 메타태그 한 줄(<meta name="google-site-verification" ...>)을 이 줄 바로 아래에 붙여넣으세요. index.html 에만 넣으면 됩니다. -->

<!-- ▼ [네이버 서치어드바이저 인증] 네이버에서 받은 메타태그 한 줄(<meta name="naver-site-verification" ...>)을 이 줄 바로 아래에 붙여넣으세요. index.html 에만 넣으면 됩니다. -->

<!-- ▼ [구글 애드센스] 애드센스에서 받은 <script async src="https://pagead2.googlesyndication.com/..."></script> 코드를 이 줄 바로 아래에 붙여넣으세요 (모든 페이지) -->
${GA_ID ? `<!-- 구글 애널리틱스 (방문자 통계) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(GA_ID)}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${esc(GA_ID)}');</script>
` : ''}
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="css/style.css">
${jsonld.map(j => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head>
<body>
<header class="site-header"><div class="wrap">
  <a class="logo" href="index.html">${esc(SITE_NAME).replace(/^꼭/, '<span class="logo-accent">꼭</span>')}</a>
  <a class="header-link" href="index.html#q">계산기 찾기</a>
</div></header>
`;
}

function footer(scripts) {
  return `<footer class="site-footer"><div class="wrap">
  <nav aria-label="사이트 정보">
    <a href="index.html">홈</a><a href="about.html">사이트 소개</a><a href="privacy.html">개인정보처리방침</a><a href="contact.html">문의</a>
  </nav>
  <p>기준 숫자(최저임금·보험료율 등) 마지막 확인일: <span id="lastChecked">${today}</span></p>
  <details><summary>기준 및 출처 보기</summary><ul id="sourceList">${R.sources.map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener nofollow">${esc(s.label)}</a></li>`).join('')}</ul></details>
  <p>이 사이트의 모든 계산 결과는 참고용이며 법적 효력이 없습니다. 노동 관련 상담: 고용노동부 고객상담센터 ☎ 1350</p>
  <p>© ${SITE_NAME}</p>
</div></footer>
${scripts}
</body>
</html>
`;
}

const disclaimer = (cat = 'work', consult) => `<div class="disclaimer" role="note"><strong>꼭 읽어주세요.</strong> 이 결과는 입력한 값으로 계산한 <strong>참고용</strong>이며 법적 효력이 없습니다. 실제 계약 내용, 기관의 최종 결정, 개인 상황에 따라 달라질 수 있어요. 정확한 확인은 ${consult || catOf(cat).consult}에 문의하세요.</div>`;
const ad = n => `<div class="ad-slot"><!-- [애드센스 광고 자리 ${n}] 승인 후 '광고 단위' 코드를 이 줄 아래에 붙여넣으세요 --></div>`;

function faqHtml(faqs) {
  return `<section class="faq"><h2>자주 묻는 질문</h2>
${faqs.map(f => `<details><summary>${f.q}</summary><div>${f.a}</div></details>`).join('\n')}
</section>`;
}
function faqLd(faqs) {
  return { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(f => ({ '@type': 'Question', name: strip(f.q), acceptedAnswer: { '@type': 'Answer', text: strip(f.a) } })) };
}
function crumbLd(name, slug, cat) {
  const items = [{ '@type': 'ListItem', position: 1, name: '홈', item: SITE + '/' }];
  if (cat) items.push({ '@type': 'ListItem', position: 2, name: catOf(cat).name, item: url(catOf(cat).hub) });
  items.push({ '@type': 'ListItem', position: items.length + 1, name, item: url(slug) });
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items };
}
function appLd(name, desc, slug) {
  return { '@context': 'https://schema.org', '@type': 'WebApplication', name, description: desc, url: url(slug), applicationCategory: 'UtilitiesApplication', operatingSystem: 'All', inLanguage: 'ko', offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' } };
}
/* 계산기 검색용 다른 이름 (사람들이 흔히 쓰는 말). 메인 화면 검색창이 이름·설명·분야와 함께 찾습니다. */
const SEARCH_ALIAS = {
  'brokerage-fee': '복비 중개수수료 부동산수수료',
  'unemployment-benefit': '구직급여 실업수당 퇴사',
  'soldier-pay-total': '병사 월급 병사월급 군인월급 병장월급 군월급 봉급',
  'soldier-savings': '병사 적금 군적금 장병적금',
  'discharge-money': '병사 전역 모이는돈',
  'severance-check': '퇴직금',
  'parental-leave-pay': '육휴 육아휴직급여 월급 매달',
  'glp1-schedule-cost': '위고비 마운자로 비만주사 다이어트주사 용량 증량 펜 가격 비용 터제파타이드 세마글루티드',
  'maternity-leave-pay': '출산휴가 출산전후휴가 산휴 출산급여 배우자 아빠 출산',
  'car-tax-prepay': '자동차세 연납 세금',
  'speeding-fine': '딱지 과태료 범칙금 속도위반',
  'simple-vat': '부가세 부가가치세 세금',
  'freelancer-tax-refund': '3.3 환급 종소세 종합소득세 프리랜서 세금',
  'lecture-fee-tax': '강사료 기타소득 사업소득 세금',
  'first-home-acq-tax': '취득세 집 살때 세금',
  'tax-vs-insurance': '3.3 4대보험 세금 실수령',
  'subscription-score': '청약 가점',
  'school-grade': '내신 등급'
};
const card = c => `<li data-k="${esc([c.name, c.short, catOf(c.cat).name, c.tag || '', SEARCH_ALIAS[c.slug] || ''].join(' '))}"><a href="${c.slug}.html"><span class="t">${c.name}</span><span class="d">${c.short}</span></a></li>`;
function related(slug, cat = 'work') {
  const k = catOf(cat), same = ALL.filter(c => c.cat === cat && c.slug !== slug);
  const others = CATS.filter(c => c.id !== cat).map(c => `<a class="chip" href="${c.hub}.html">${c.name}</a>`).join('');
  return `<section><h2>${k.name} 계산기 더 보기</h2><ul class="calc-list">
${same.map(card).join('\n')}
</ul><p style="margin-top:14px"><a href="${k.hub}.html">${k.name} 계산기 전체 보기 →</a></p>
<h2>다른 분야</h2><div class="chips">${others}</div></section>`;
}
const crumbs = (name, cat) => `<nav class="breadcrumb" aria-label="현재 위치"><a href="index.html">홈</a> › <a href="${catOf(cat).hub}.html">${catOf(cat).name}</a> › ${name}</nav>`;

function calcPage(p) {
  const c = CALCS.find(x => x.slug === p.slug);
  const html = head({ slug: p.slug, title: p.title, desc: p.desc, jsonld: [appLd(c.name, p.desc, p.slug), crumbLd(c.name, p.slug, 'work'), faqLd(p.faqs)] }) +
`<main class="wrap">
  ${crumbs(c.name, 'work')}
  <h1>${p.h1}</h1>
  <p class="lead">${p.lead}</p>
${p.form}
  ${disclaimer('work')}
  ${ad(1)}
  <article class="guide">
${p.article}
${faqHtml(p.faqs)}
  </article>
  ${ad(2)}
  ${related(p.slug, 'work')}
</main>
` + footer(`<script src="data/rates.js"></script>
<script src="js/calc-core.js"></script>
<script src="js/ui.js"></script>
<script src="js/page-${p.slug}.js"></script>`);
  write(p.slug + '.html', html);
}

/* 엔진 기반 계산기 페이지 */
function enginePage(s) {
  const k = catOf(s.cat);
  const title = s.title || `${s.name} – ${s.short} | ${SITE_NAME}`;
  const faqs = typeof s.faqs === 'function' ? s.faqs(H) : s.faqs;
  const extra = (s.scripts || []).map(x => `<script src="${x}"></script>`).join('\n');
  const html = head({ slug: s.slug, title, desc: s.desc, jsonld: [appLd(s.name, s.desc, s.slug), crumbLd(s.name, s.slug, s.cat), faqLd(faqs)] }) +
`<main class="wrap">
  ${crumbs(s.name, s.cat)}
  <h1>${s.h1 || s.name}</h1>
  <p class="lead">${s.lead}</p>
${Engine.formHtml(s)}
  ${disclaimer(s.cat, s.consult)}
  ${ad(1)}
  <article class="guide">
${s.article(H)}
${faqHtml(faqs)}
  </article>
  ${ad(2)}
  ${related(s.slug, s.cat)}
</main>
` + footer(`<script src="data/rates.js"></script>
${extra}
<script src="js/calc-core.js"></script>
<script src="js/ui.js"></script>
<script src="js/helpers.js"></script>
<script src="js/engine.js"></script>
<script src="js/calcs/${s.file}"></script>
<script>Engine.mount(${JSON.stringify(s.slug)});</script>`);
  write(s.slug + '.html', html);
}

/* 분야 모음 페이지 */
function hubPage(k) {
  const items = ALL.filter(c => c.cat === k.id);
  const title = `${k.name} 계산기 ${items.length}개 모음 | ${SITE_NAME}`;
  const desc = `${k.desc}. ${k.name} 관련 계산기 ${items.length}개를 무료로 이용하세요.`;
  const html = head({ slug: k.hub, title, desc, jsonld: [crumbLd(k.name + ' 계산기', k.hub),
    { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: items.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, url: url(c.slug) })) }] }) +
`<main class="wrap">
  <nav class="breadcrumb" aria-label="현재 위치"><a href="index.html">홈</a> › ${k.name}</nav>
  <h1>${k.name} 계산기</h1>
  <p class="lead">${k.desc}. 입력하면 결과가 바로 나와요.</p>
  <ul class="calc-list">
${items.map(card).join('\n')}
  </ul>
  ${ad(1)}
  <h2>다른 분야</h2><div class="chips">${CATS.filter(c => c.id !== k.id).map(c => `<a class="chip" href="${c.hub}.html">${c.name}</a>`).join('')}</div>
</main>
` + footer('<script src="data/rates.js"></script>\n<script src="js/ui.js"></script>');
  write(k.hub + '.html', html);
}

function plainPage({ slug, title, desc, h1, body }) {
  const html = head({ slug, title, desc, jsonld: [crumbLd(h1, slug)] }) +
`<main class="wrap guide">
  <nav class="breadcrumb" aria-label="현재 위치"><a href="index.html">홈</a> › ${h1}</nav>
  <h1>${h1}</h1>
${body}
</main>
` + footer('<script src="data/rates.js"></script>\n<script src="js/ui.js"></script>');
  write(slug + '.html', html);
}

/* ============================== 공통 폼 조각 ============================== */
const yearField = `<div class="field"><label for="year">기준 연도</label><select id="year"></select></div>`;
const wageField = (id = 'wage') => `<div class="field"><label for="${id}">시급</label><div class="unit" data-unit="원"><input id="${id}" type="text" inputmode="numeric" data-money value="${comma(W1)}" autocomplete="off"></div><span class="hint">연도를 바꾸면 그 해 최저시급으로 자동 입력돼요. 내 시급이 다르면 고쳐 쓰세요.</span></div>`;
const result = `<div id="out" class="result" aria-live="polite"></div>`;

/* 주휴수당 예시표 */
function juhyuTable(wage) {
  const rows = [15, 20, 25, 30, 40].map(h => {
    const r = C.weeklyHolidayPay({ weeklyHours: h, wage });
    return `<tr><td>주 ${h}시간</td><td class="num">${r.holidayHours}시간</td><td class="num">${won(r.weeklyPay)}</td><td class="num">${won(r.monthlyPay)}</td></tr>`;
  }).join('');
  return `<div class="table-scroll"><table><thead><tr><th>1주 근무</th><th class="num">주휴시간</th><th class="num">주휴수당(1주)</th><th class="num">한 달 환산</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function minMonthlyTable() {
  const rows = [15, 20, 25, 30, 40].map(h => {
    const mh = C.monthlyHoursFor(h);
    return `<tr><td>주 ${h}시간</td><td class="num">${mh}시간</td><td class="num">${won(mh * W1)}</td><td class="num">${won(mh * W2)}</td></tr>`;
  }).join('');
  return `<div class="table-scroll"><table><thead><tr><th>1주 소정근로</th><th class="num">월 기준시간</th><th class="num">${Y1}년 최저 월급</th><th class="num">${Y2}년 최저 월급</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

/* ============================== 1. 쪼개기 판별기 ============================== */
const ex1 = C.splitJobCheck([{ weeks: [20, 10, 20, 10], wage: W1 }]).workplaces[0];
calcPage({
  slug: 'juhyu-split',
  title: '쪼개기 알바 주휴수당 판별기 – 주 15시간 미만 여러 곳 근무 확인 | 알바생 계산기 모음',
  desc: '알바를 여러 곳에서 주 15시간 근처로 하고 있다면? 사업장별 4주 평균 근무시간으로 주휴수당 대상인지 바로 판별해 드립니다. ' + Y1 + '·' + Y2 + '년 최저시급 반영.',
  h1: '쪼개기 알바 주휴수당 판별기',
  lead: '여러 곳에서 짧게 일하거나, 주마다 근무시간이 다를 때 <strong>주휴수당을 받을 수 있는지</strong> 사업장별로 확인해요. 계약서에 적힌(약속한) 주별 근무시간을 넣어 보세요.',
  form: `<form id="f" class="card calc" novalidate>
  ${yearField}
  <div id="wps"></div>
  <button type="button" class="btn" id="addWp">+ 일하는 곳 추가</button>
  ${result}
</form>`,
  article: `<h2>'쪼개기 알바'가 뭔가요?</h2>
<p>주휴수당, 연차, 퇴직금은 모두 <strong>1주 소정근로시간 15시간</strong>을 기준으로 생깁니다. 그래서 일부 사업장은 한 사람의 근무를 주 14시간 이하로 짧게 나누고, 남은 시간은 다른 사람에게 맡기는 방식을 씁니다. 이것을 흔히 '쪼개기 계약'이라고 부릅니다. 알바생 입장에서는 생활비를 맞추려고 두세 군데를 동시에 다니게 되는데, 이 경우 <strong>각 사업장마다 따로</strong> 15시간 여부를 따집니다.</p>

<h2>판단 기준 4가지</h2>
<ol>
<li><strong>사업장별로 따로 봅니다.</strong> 편의점 14시간 + 카페 14시간 = 28시간이어도, 사업주가 다르면 합산하지 않아 두 곳 모두 주휴수당 대상이 아닙니다.</li>
<li><strong>4주 평균으로 봅니다.</strong> 근로기준법 제18조 제3항은 "4주 동안(4주 미만 근무라면 그 기간)을 평균하여 1주 소정근로시간이 15시간 미만"인 근로자에게 주휴·연차를 적용하지 않는다고 정합니다. 그래서 어떤 주는 10시간, 어떤 주는 20시간이라면 평균을 내 봐야 합니다.</li>
<li><strong>'소정근로시간' 기준입니다.</strong> 소정근로시간은 근로계약서 등으로 미리 정한 근무시간이에요. 갑자기 대타로 더 일한 시간(연장근로)은 원칙적으로 들어가지 않습니다.</li>
<li><strong>15시간 '이상'이면 됩니다.</strong> 딱 15시간도 대상입니다. 그 주 약속된 근무일을 모두 나갔다면(개근) 주휴수당이 생깁니다.</li>
</ol>
<p class="formula">주휴시간 = 4주 평균 1주 소정근로시간 ÷ 40 × 8 (최대 8시간)<br>주휴수당 = 주휴시간 × 시급</p>

<h2>예시로 보기</h2>
<h3>예시 1) 편의점 주 14시간 + 카페 주 12시간</h3>
<p>합치면 26시간이지만 사업장이 달라 각각 15시간 미만입니다. 두 곳 모두 주휴수당 대상이 아니에요. 다만 두 가게의 사장님이 같은 사람(같은 사업자)이라면 합산될 여지가 있으니 상담을 받아 보세요.</p>
<h3>예시 2) 격주로 20시간·10시간 (${Y1}년 최저시급 ${comma(W1)}원)</h3>
<p>4주 합계 60시간, 평균 15시간이라 <strong>주휴수당 대상</strong>입니다. 주휴시간은 15 ÷ 40 × 8 = ${ex1.holidayHours}시간, 1주 주휴수당은 ${ex1.holidayHours} × ${comma(W1)} = <strong>${won(ex1.weeklyPay)}</strong>입니다(개근한 주 기준).</p>
<h3>예시 3) 매주 14시간 30분</h3>
<p>4주 평균이 15시간에 30분 모자라 대상이 아닙니다. 이런 계약은 주휴수당·연차·퇴직금이 모두 생기지 않으니, 계약할 때 근무시간을 꼭 확인하세요.</p>`,
  faqs: [
    { q: '두 군데 근무시간을 합치면 15시간이 넘는데 주휴수당을 받을 수 있나요?', a: '<p>원칙적으로는 어렵습니다. 주휴수당은 근로계약을 맺은 사업주(사업장)별로 판단하기 때문에, 서로 다른 사장님의 가게라면 합산하지 않아요. 다만 같은 사업주가 운영하는 여러 매장에서 일하는 경우에는 합산될 수 있으니 1350에 상담해 보세요.</p>' },
    { q: '어떤 주는 14시간, 어떤 주는 16시간이에요. 주휴수당은요?', a: '<p>법은 4주 평균으로 15시간 이상인지 봅니다(근로기준법 제18조 제3항). 평균이 15시간 이상이면 대상이고, 주휴시간도 평균 시간을 기준으로 계산합니다. 다만 실제 사업장에서는 주 단위로 계산하는 경우도 있어 분쟁이 생기면 고용노동부 상담을 권합니다.</p>' },
    { q: '계약서에는 주 14시간인데 실제로는 매주 15시간 넘게 일했어요.', a: '<p>소정근로시간은 계약서가 기준이지만, 실제로 꾸준히 더 일했다면 실제 근무 형태를 근거로 다르게 판단될 수 있습니다. 출퇴근 기록, 근무표 사진, 문자 등을 꼭 남겨 두세요.</p>' },
    { q: '이번 주에 하루 결근했어요. 주휴수당이 없어지나요?', a: '<p>주휴수당은 그 주에 약속한 근무일을 모두 나왔을 때(개근) 생깁니다. 결근한 주에는 주휴수당이 생기지 않지만, 다른 주의 주휴수당에는 영향이 없습니다. 지각·조퇴는 결근이 아니라서 개근으로 봅니다.</p>' },
    { q: '주 15시간 미만이면 연차나 퇴직금도 없나요?', a: '<p>네. 4주 평균 주 15시간 미만이면 주휴수당뿐 아니라 연차휴가와 퇴직금도 법 적용에서 빠집니다. 그래서 15시간 기준이 알바생에게 특히 중요해요. <a href="severance-check.html">퇴직금 판별기</a>와 <a href="annual-leave.html">연차 계산기</a>도 확인해 보세요.</p>' },
    { q: '5인 미만 가게도 주휴수당을 줘야 하나요?', a: '<p>네. 주휴수당은 상시 근로자 수와 관계없이 1인 사업장에도 적용됩니다. 5인 미만 사업장에서 빠지는 것은 야간·연장·휴일 가산수당과 연차휴가 등입니다.</p>' }
  ]
});

/* ============================== 2. 주휴수당 계산기 ============================== */
const ex2 = C.weeklyHolidayPay({ weeklyHours: 20, wage: W1 });
const ex2b = C.weeklyHolidayPay({ weeklyHours: 20, wage: W2 });
calcPage({
  slug: 'juhyu',
  title: `주휴수당 계산기 ${Y1}·${Y2} – 알바 주휴수당 자동 계산 | 알바생 계산기 모음`,
  desc: `시급과 하루 근무시간, 주 근무일만 입력하면 주휴수당과 한 달 환산액을 바로 계산합니다. ${Y1}년 최저시급 ${comma(W1)}원, ${Y2}년 ${comma(W2)}원 반영.`,
  h1: '주휴수당 계산기',
  lead: '시급과 근무시간을 넣으면 <strong>이번 주 주휴수당</strong>과 <strong>한 달 기준 금액</strong>을 바로 보여드려요.',
  form: `<form id="f" class="card calc" novalidate>
  ${yearField}
  ${wageField()}
  <div class="row">
    <div class="field"><label for="daily">하루 근무시간</label><div class="unit" data-unit="시간"><input id="daily" type="number" inputmode="decimal" min="0" max="24" step="0.5" value="5"></div><span class="hint">쉬는 시간 빼고</span></div>
    <div class="field"><label for="days">1주 근무일</label><select id="days">${[1,2,3,4,5,6,7].map(d => `<option value="${d}"${d === 4 ? ' selected' : ''}>주 ${d}일</option>`).join('')}</select></div>
  </div>
  <label class="check"><input type="checkbox" id="attend" checked> 이번 주 약속한 날 모두 출근했어요 (개근)</label>
  <p class="note">주마다 근무시간이 다르다면 <a href="juhyu-split.html">쪼개기 알바 판별기</a>로 4주 평균을 확인하세요.</p>
  ${result}
</form>`,
  article: `<h2>주휴수당이란?</h2>
<p>주휴수당은 1주 동안 약속한 날을 모두 일한 근로자에게 주는 <strong>유급 휴일(쉬는 날)의 임금</strong>입니다. 쉬는 날인데도 하루치 임금을 주는 것이라 '주휴수당'이라고 불러요. 근로기준법 제55조에 근거하며, 정규직뿐 아니라 알바·단시간 근로자도 조건을 채우면 똑같이 받습니다.</p>

<h2>받을 수 있는 조건</h2>
<ul>
<li><strong>1주 소정근로시간 15시간 이상</strong> (4주 평균 기준)</li>
<li><strong>그 주에 약속한 근무일 개근</strong> (지각·조퇴는 결근이 아님)</li>
<li>사업장 규모는 상관없음 (1인 가게도 적용)</li>
</ul>

<h2>계산 방법</h2>
<p class="formula">주휴수당 = (1주 소정근로시간 ÷ 40 × 8) × 시급<br>※ 1주 40시간 이상이면 최대 8시간분</p>
<p>한 달 금액은 1주 금액에 '한 달 평균 주 수'인 약 4.345주(365일 ÷ 7일 ÷ 12개월)를 곱해 계산합니다.</p>

<h2>예시</h2>
<p>하루 5시간, 주 4일(주 20시간) 근무, ${Y1}년 최저시급 ${comma(W1)}원이라면 주휴시간은 20 ÷ 40 × 8 = ${ex2.holidayHours}시간, 1주 주휴수당은 <strong>${won(ex2.weeklyPay)}</strong>, 한 달 약 <strong>${won(ex2.monthlyPay)}</strong>입니다. ${Y2}년(시급 ${comma(W2)}원)에는 1주 ${won(ex2b.weeklyPay)}가 됩니다.</p>
<h3>${Y1}년 최저시급(${comma(W1)}원) 기준 주휴수당 표</h3>
${juhyuTable(W1)}
<h3>${Y2}년 최저시급(${comma(W2)}원) 기준 주휴수당 표</h3>
${juhyuTable(W2)}`,
  faqs: [
    { q: '시급에 주휴수당이 포함돼 있다는 계약은 괜찮은가요?', a: '<p>계약서에 기본 시급과 주휴수당이 명확히 나뉘어 적혀 있고, 주휴수당을 뺀 기본 시급이 최저임금 이상이라면 인정될 수 있습니다. 반대로 "주휴 포함 시급 ' + comma(W1) + '원"처럼 합친 금액이 최저시급 수준이라면 사실상 최저임금 위반일 수 있으니 상담을 받아 보세요.</p>' },
    { q: '마지막 주(그만두는 주)에도 주휴수당을 받나요?', a: '<p>고용노동부는 주휴수당을 "그 주를 개근하고 다음 주에도 근로관계가 이어지는 경우"에 주는 것으로 해석합니다. 그래서 금요일까지 일하고 그만두면 마지막 주 주휴수당이 생기지 않을 수 있어요. 퇴사일을 정할 때 참고하세요.</p>' },
    { q: '주 40시간 넘게 일하면 주휴수당도 늘어나나요?', a: '<p>아니요. 주휴시간은 최대 8시간입니다. 40시간을 넘는 시간은 연장근로로, 5인 이상 사업장이라면 50% 가산수당이 따로 붙습니다. <a href="night-pay.html">야간·연장 수당 계산기</a>를 이용해 보세요.</p>' },
    { q: '주휴수당은 언제 받나요?', a: '<p>보통 월급(또는 주급)에 함께 포함해 지급합니다. 급여명세서에 \'주휴수당\' 항목이 있는지 확인하세요. 2021년 11월부터 근로자에게 임금명세서를 주는 것이 의무입니다.</p>' },
    { q: '주휴수당을 안 주면 어떻게 하나요?', a: '<p>먼저 사업주에게 요청해 보고, 해결되지 않으면 고용노동부에 임금체불 진정을 낼 수 있습니다. 임금채권의 소멸시효는 3년이므로 지난 주휴수당도 청구할 수 있어요. 근무표와 급여 입금 내역을 모아 두세요.</p>' }
  ]
});

/* ============================== 3. 야간수당 ============================== */
const ex3 = C.shiftPay({ start: '22:00', end: '07:00', breakMin: 60, nightBreakMin: 60, wage: W1, daysPerWeek: 5, fivePlus: true });
const ex3b = C.shiftPay({ start: '22:00', end: '07:00', breakMin: 60, nightBreakMin: 60, wage: W1, daysPerWeek: 5, fivePlus: false });
calcPage({
  slug: 'night-pay',
  title: `편의점 야간알바 수당 계산기 ${Y1}·${Y2} – 5인 미만 구분 | 알바생 계산기 모음`,
  desc: '편의점 야간 알바 출퇴근 시간을 넣으면 밤 10시~아침 6시 야간수당, 8시간 초과 연장수당, 주휴수당까지 주급·월급을 계산합니다. 5인 미만 사업장 여부도 구분해요.',
  h1: '편의점 야간알바 수당 계산기',
  lead: '출근·퇴근 시간을 넣으면 <strong>야간수당(밤 10시~아침 6시)</strong>, 연장수당, 주휴수당까지 한 번에 계산해요. 가게 직원 수(5인 이상/미만)에 따라 결과가 달라집니다.',
  form: `<form id="f" class="card calc" novalidate>
  ${yearField}
  ${wageField()}
  <div class="row">
    <div class="field"><label for="start">출근 시간</label><input id="start" type="time" value="22:00"></div>
    <div class="field"><label for="end">퇴근 시간</label><input id="end" type="time" value="08:00"><span class="hint">자정 넘기면 다음 날로 자동 계산</span></div>
  </div>
  <div class="row">
    <div class="field"><label for="brk">하루 휴게시간</label><div class="unit" data-unit="분"><input id="brk" type="number" inputmode="numeric" min="0" step="10" value="60"></div></div>
    <div class="field"><label for="nbrk">그중 밤 10시~아침 6시 사이</label><div class="unit" data-unit="분"><input id="nbrk" type="number" inputmode="numeric" min="0" step="10" value="60"></div></div>
  </div>
  <div class="field"><label for="days">1주 근무일</label><select id="days">${[1,2,3,4,5,6,7].map(d => `<option value="${d}"${d === 5 ? ' selected' : ''}>주 ${d}일</option>`).join('')}</select></div>
  <div class="field"><span class="label" id="sizeLabel">가게 직원 수 (사장님 가족 제외, 알바 포함)</span>
    <div class="seg" role="radiogroup" aria-labelledby="sizeLabel">
      <label><input type="radio" name="size" value="5plus"> 5인 이상</label>
      <label><input type="radio" name="size" value="under5"> 5인 미만</label>
      <label><input type="radio" name="size" value="unknown" checked> 잘 모름</label>
    </div>
  </div>
  ${result}
</form>`,
  article: `<h2>야간수당 기준</h2>
<p>근로기준법 제56조에 따라 <strong>밤 10시(22시)부터 다음 날 아침 6시까지</strong> 일한 시간에는 통상임금의 <strong>50%를 더</strong> 줘야 합니다. 시급 ${comma(W1)}원이라면 야간 1시간마다 ${comma(W1 * 0.5)}원이 추가돼 ${comma(W1 * 1.5)}원이 되는 셈이에요. 하루 8시간 또는 주 40시간을 넘게 일한 시간(연장근로)에도 50%가 더 붙고, 연장과 야간이 겹치면 두 가산이 모두 붙습니다.</p>

<h2>5인 미만 사업장은 왜 다른가요?</h2>
<p>야간·연장·휴일 가산수당은 <strong>상시 근로자 5인 이상</strong> 사업장에만 적용됩니다(근로기준법 제11조, 시행령 별표1). 그래서 직원이 적은 편의점에서는 밤에 일해도 가산수당 없이 기본 시급만 받는 경우가 많아요. 다만 <strong>주휴수당과 최저임금은 5인 미만이어도 반드시</strong> 지켜야 합니다.</p>
<h3>'상시 근로자 수'는 어떻게 세나요?</h3>
<ul>
<li>한 달 동안 일한 사람 수를 날마다 더해서, 가게가 문을 연 날 수로 나눈 평균입니다(시행령 제7조의2).</li>
<li><strong>알바·단시간 근로자도 모두 포함</strong>합니다. 주말 알바, 오전 알바도 1명으로 셉니다.</li>
<li>사장님 본인과 함께 사는 가족(동거 친족)만 일하는 경우는 제외합니다.</li>
</ul>
<p>24시간 편의점은 시간대별 알바를 모두 합치면 5명이 넘는 경우가 꽤 있습니다. 근무표에 이름이 몇 명 있는지 세어 보세요.</p>

<h2>예시: 밤 10시~아침 7시, 휴게 1시간, 주 5일 (시급 ${comma(W1)}원)</h2>
<p>하루 실근로 8시간 중 야간근로는 7시간입니다(새벽 휴게 1시간 제외).</p>
<div class="table-scroll"><table><thead><tr><th>항목 (1주)</th><th class="num">5인 이상</th><th class="num">5인 미만</th></tr></thead><tbody>
<tr><td>기본급 (40시간)</td><td class="num">${won(ex3.basePay)}</td><td class="num">${won(ex3b.basePay)}</td></tr>
<tr><td>야간가산 (35시간 × 50%)</td><td class="num">${won(ex3.nightPremium)}</td><td class="num">0원</td></tr>
<tr><td>주휴수당 (8시간)</td><td class="num">${won(ex3.holidayPay)}</td><td class="num">${won(ex3b.holidayPay)}</td></tr>
<tr><td><b>1주 합계</b></td><td class="num"><b>${won(ex3.weeklyTotal)}</b></td><td class="num"><b>${won(ex3b.weeklyTotal)}</b></td></tr>
<tr><td>한 달 환산(×4.345주)</td><td class="num">${won(ex3.monthlyTotal)}</td><td class="num">${won(ex3b.monthlyTotal)}</td></tr>
</tbody></table></div>

<h2>휴게시간도 확인하세요</h2>
<p>근로시간이 4시간이면 30분 이상, 8시간이면 1시간 이상의 휴게시간을 근무 도중에 줘야 합니다(근로기준법 제54조). 휴게시간은 임금 계산에서 빠지지만, 손님이 오면 바로 응대해야 하는 '대기 시간'이라면 근로시간으로 볼 수 있어요.</p>`,
  faqs: [
    { q: '편의점 야간 알바는 무조건 야간수당을 받나요?', a: '<p>아니요. 상시 근로자 5인 이상인 편의점에서만 받습니다. 5인 미만이라면 야간에도 기본 시급만 받는 것이 법 위반은 아니에요. 다만 최저시급과 주휴수당은 꼭 받아야 합니다.</p>' },
    { q: '사장님이 "우리는 5인 미만"이라고 하는데 확인할 방법이 있나요?', a: '<p>근무표에 있는 알바 인원을 세어 보거나, 4대보험 가입 인원을 확인하는 방법이 있습니다. 시간대별 알바를 모두 합해 한 달 평균 5명 이상이면 5인 이상 사업장이에요. 애매하면 1350 상담을 받아 보세요.</p>' },
    { q: '휴게시간에도 야간수당이 붙나요?', a: '<p>실제로 쉴 수 있었던 휴게시간은 근로시간이 아니라서 임금과 야간수당이 모두 붙지 않습니다. 하지만 계산대를 지키며 손님을 받아야 했다면 휴게시간이 아니라 근로시간으로 볼 수 있습니다.</p>' },
    { q: '야간수당과 연장수당이 겹치면 어떻게 되나요?', a: '<p>5인 이상 사업장이라면 각각 50%씩 더해져, 야간이면서 연장인 1시간은 시급의 200%가 됩니다. 이 계산기는 겹치는 경우도 자동으로 반영합니다.</p>' },
    { q: '시급을 처음부터 야간수당 포함으로 높게 정했다면요?', a: '<p>근로계약서에 기본 시급과 야간수당이 나뉘어 명확히 적혀 있고, 실제 금액이 법정 기준 이상이면 문제없을 수 있습니다. 계약서 내용을 확인해 보세요.</p>' }
  ]
});

/* ============================== 4. 퇴직금 판별기 ============================== */
calcPage({
  slug: 'severance-check',
  title: '알바 퇴직금 판별기 – 1년·주 15시간 기준 퇴직금 받을 수 있을까? | 알바생 계산기 모음',
  desc: '입사일, 마지막 근무일, 주 근무시간만 넣으면 알바 퇴직금 대상인지 바로 알려드려요. 1년에서 며칠 모자란지, 예상 퇴직금은 얼마인지도 계산합니다.',
  h1: '알바 퇴직금 받을 수 있을까? 판별기',
  lead: '알바도 <strong>1년 이상, 주 15시간 이상</strong> 일했다면 퇴직금을 받을 수 있어요. 날짜를 넣어 대상인지, 며칠이 모자란지 확인해 보세요.',
  form: `<form id="f" class="card calc" novalidate>
  <div class="row">
    <div class="field"><label for="start">입사일 (첫 근무일)</label><input id="start" type="date"></div>
    <div class="field"><label for="last">마지막 근무일</label><input id="last" type="date"><span class="hint">예정일도 괜찮아요</span></div>
  </div>
  <div class="field"><label for="hours">평균 1주 근무시간</label><div class="unit" data-unit="시간"><input id="hours" type="number" inputmode="decimal" min="0" max="68" step="0.5" value="20"></div><span class="hint">계약서상 근무시간, 4주 평균 기준</span></div>
  <div class="field"><label for="pay">퇴직 전 3개월 동안 받은 임금 총액 <span class="hint" style="display:inline">(선택)</span></label><div class="unit" data-unit="원"><input id="pay" type="text" inputmode="numeric" data-money placeholder="예: 3,000,000"></div><span class="hint">세금 떼기 전 금액, 주휴·야간수당 포함. 넣으면 예상 퇴직금도 계산해요.</span></div>
  ${result}
</form>`,
  article: `<h2>알바 퇴직금 조건</h2>
<p>근로자퇴직급여 보장법 제4조에 따라 아래 두 가지를 모두 채우면 정규직·계약직·알바 구분 없이 퇴직금을 받습니다. <strong>5인 미만 사업장도 적용</strong>돼요.</p>
<ol>
<li><strong>계속근로기간 1년 이상</strong> — 입사일부터 마지막 근무일까지 1년이 꽉 차야 합니다. 예) 2025년 3월 1일 입사 → 2026년 2월 28일까지 근무하면 1년.</li>
<li><strong>4주 평균 1주 소정근로시간 15시간 이상</strong></li>
</ol>

<h2>퇴직금 계산 방법</h2>
<p class="formula">1일 평균임금 = 퇴직 전 3개월 임금 총액 ÷ 그 3개월의 날짜 수(89~92일)<br>퇴직금 = 1일 평균임금 × 30일 × (재직일수 ÷ 365)</p>
<p>임금 총액에는 기본급뿐 아니라 주휴수당, 야간·연장수당 등 정기적으로 받은 돈이 들어갑니다. 계산한 평균임금이 통상임금보다 낮으면 통상임금을 기준으로 합니다.</p>

<h2>예시</h2>
<p>2025년 3월 1일 입사, 2026년 2월 28일 퇴사(365일), 퇴직 전 3개월(12·1·2월, 90일) 임금 총액 300만 원이라면 1일 평균임금은 300만 ÷ 90 = 약 33,333원, 퇴직금은 33,333 × 30 × 365/365 = <strong>약 100만 원</strong>입니다.</p>

<h2>퇴직금은 언제 받나요?</h2>
<p>퇴직한 날부터 <strong>14일 이내</strong>에 지급해야 합니다(같은 법 제9조). 당사자끼리 합의하면 기한을 늦출 수 있지만, 이유 없이 주지 않으면 고용노동부에 진정할 수 있어요. 2026년 현재 '1년 미만 근무자 퇴직금'을 도입하는 법 개정 논의가 있지만 아직 확정되지 않았습니다. 바뀌면 이 계산기도 업데이트하겠습니다.</p>`,
  faqs: [
    { q: '딱 1년 채우고 그만두면 퇴직금을 받나요?', a: '<p>네. 입사일로부터 1년이 되는 날 전날까지 근무하면 1년을 채운 것입니다. 예를 들어 2025년 3월 1일 입사자는 2026년 2월 28일까지 일하면 됩니다. 하루라도 모자라면 대상이 아니니 마지막 근무일을 꼭 확인하세요.</p>' },
    { q: '5인 미만 가게 알바도 퇴직금을 받나요?', a: '<p>네. 2010년 12월부터 단계적으로 확대되어 지금은 1인 사업장을 포함한 모든 사업장에 퇴직금 제도가 적용됩니다.</p>' },
    { q: '3.3%를 떼고 받았는데 퇴직금을 받을 수 있나요?', a: '<p>3.3%를 뗐다는 것만으로 근로자가 아니게 되는 것은 아닙니다. 사장님의 지시를 받아 정해진 시간·장소에서 일했다면 실질적인 근로자로 인정되어 퇴직금을 받을 수 있어요. 자세한 내용은 <a href="tax-vs-insurance.html">3.3% vs 4대보험 비교</a> 페이지를 참고하세요.</p>' },
    { q: '11개월씩 계약을 반복했어요. 퇴직금이 없나요?', a: '<p>계약서를 나눠 썼더라도 중간 공백 없이(또는 짧은 공백만 두고) 계속 일했다면 전체 기간을 합쳐 계속근로기간으로 볼 수 있습니다. 퇴직금을 피하려는 \'11개월 쪼개기 계약\'은 인정되지 않는 경우가 많으니 상담을 받아 보세요.</p>' },
    { q: '중간에 주 15시간 미만으로 일한 기간이 있어요.', a: '<p>15시간 미만이었던 기간은 계속근로기간 계산에서 빠질 수 있습니다. 그 기간을 뺀 나머지가 1년 이상인지에 따라 결과가 달라지니, 기간별 근무시간을 정리해 1350에 상담해 보세요.</p>' }
  ]
});

/* ============================== 5. 3.3% vs 4대보험 ============================== */
const ex5 = C.netPayCompare({ gross: 1500000, year: Y1, monthlyHours: 120 });
const r1 = R.years[Y1], r2 = R.years[Y2];
const pct = v => (Math.round(v * 100000) / 1000) + '%';
calcPage({
  slug: 'tax-vs-insurance',
  title: `3.3% vs 4대보험 실수령액 비교 계산기 ${Y1}·${Y2} | 알바생 계산기 모음`,
  desc: `같은 월급이라도 3.3% 떼일 때와 4대보험에 가입했을 때 실수령액이 얼마나 다를까? ${Y1}년 국민연금 4.75%, 건강보험 3.595% 등 최신 요율로 비교합니다.`,
  h1: '3.3% vs 4대보험 실수령액 비교',
  lead: '세전 월급을 넣으면 <strong>3.3% 원천징수</strong>와 <strong>4대보험 가입</strong> 때 손에 쥐는 돈을 나란히 비교해 드려요.',
  form: `<form id="f" class="card calc" novalidate>
  ${yearField}
  <div class="field"><label for="gross">세전 월급</label><div class="unit" data-unit="원"><input id="gross" type="text" inputmode="numeric" data-money value="1,500,000"></div></div>
  <div class="field"><label for="mh">한 달 근무시간 (대략)</label><div class="unit" data-unit="시간"><input id="mh" type="number" inputmode="numeric" min="0" max="300" value="120"></div><span class="hint">1주 근무시간 × 4.3 정도. 월 60시간 미만이면 4대보험 적용이 원칙적으로 빠져요.</span></div>
  <label class="check"><input type="checkbox" id="age60"> 만 60세 이상이에요 (국민연금 제외)</label>
  ${result}
</form>`,
  article: `<h2>3.3%는 무엇인가요?</h2>
<p>3.3%는 <strong>사업소득세 3% + 지방소득세 0.3%</strong>입니다. 원래는 프리랜서(개인사업자처럼 독립적으로 일하는 사람)에게 돈을 줄 때 떼는 세금이에요. 4대보험이 없으니 당장 손에 쥐는 돈은 많아 보이지만, 실업급여·국민연금·건강보험 직장가입 혜택이 없습니다. 다음 해 5월 종합소득세 신고 때 소득이 적으면 낸 세금 일부를 돌려받을 수 있어요.</p>

<h2>${Y1}년 4대보험 근로자 부담 요율</h2>
<div class="table-scroll"><table><thead><tr><th>항목</th><th class="num">${Y1}년</th><th class="num">${Y2}년</th></tr></thead><tbody>
<tr><td>국민연금</td><td class="num">${pct(r1.pensionWorker)}</td><td class="num">${pct(r2.pensionWorker)}</td></tr>
<tr><td>건강보험</td><td class="num">${pct(r1.healthWorker)}</td><td class="num">${pct(r2.healthWorker)}</td></tr>
<tr><td>장기요양보험</td><td class="num">건강보험료의 ${pct(r1.ltcRatioOfHealth)}</td><td class="num">건강보험료의 ${pct(r2.ltcRatioOfHealth)}</td></tr>
<tr><td>고용보험</td><td class="num">${pct(r1.employmentWorker)}</td><td class="num">${pct(r2.employmentWorker)}*</td></tr>
<tr><td>산재보험</td><td class="num">사업주 전액 부담</td><td class="num">사업주 전액 부담</td></tr>
</tbody></table></div>
<p class="note">* ${r2.note} 사업주도 국민연금·건강보험·장기요양·고용보험을 근로자와 같은 금액(고용보험은 더 많이) 부담합니다. 국민연금은 기준소득월액 하한 ${comma(r1.pensionBaseMin)}원·상한 ${comma(r1.pensionBaseMax)}원(${Y1}년 7월~${Y2}년 6월)을 적용합니다.</p>

<h2>예시: 세전 150만 원 (${Y1}년)</h2>
<ul>
<li>3.3%: 소득세 ${won(ex5.freelancer.incomeTax)} + 지방소득세 ${won(ex5.freelancer.localTax)} → 실수령 <strong>${won(ex5.freelancer.net)}</strong></li>
<li>4대보험: 국민연금 ${won(ex5.employee.pension)} + 건강 ${won(ex5.employee.health)} + 장기요양 ${won(ex5.employee.ltc)} + 고용 ${won(ex5.employee.employment)} → 실수령 <strong>${won(ex5.employee.net)}</strong></li>
</ul>
<p>당장은 3.3%가 ${won(ex5.freelancer.net - ex5.employee.net)} 더 많지만, 국민연금은 나중에 연금으로 돌아오고, 고용보험에 가입해야 그만둘 때 실업급여를 받을 수 있다는 점도 함께 생각해야 합니다.</p>

<h2>이 계산에 빠진 것</h2>
<p>4대보험 가입 근로자는 <strong>근로소득세·지방소득세</strong>도 매달 떼는데, 부양가족 수에 따라 달라서 이 비교에서는 뺐습니다. 알바 수준의 급여에서는 0원이거나 소액이며, 연말정산으로 다시 정산됩니다.</p>`,
  faqs: [
    { q: '알바인데 3.3%를 떼요. 이게 맞나요?', a: '<p>사장님이 근무 시간·장소를 정하고 업무를 지시한다면 근로자입니다. 근로자라면 원칙적으로 근로소득으로 신고하고 4대보험에 가입해야 해요. 3.3%를 떼더라도 근로자라면 주휴수당·퇴직금·최저임금은 그대로 적용되니 걱정하지 마세요.</p>' },
    { q: '3.3% 뗀 돈은 돌려받을 수 있나요?', a: '<p>다음 해 5월 종합소득세 신고 때 1년 소득과 공제를 정산해서, 낸 세금이 더 많으면 환급받을 수 있습니다. 소득이 적은 알바생은 대부분 일부 또는 전액 환급 대상이에요. 홈택스나 손택스에서 신고할 수 있습니다.</p>' },
    { q: '월 60시간 미만이면 4대보험이 없나요?', a: '<p>한 달 소정근로시간이 60시간 미만인 단시간 근로자는 국민연금·건강보험·고용보험 적용이 원칙적으로 빠집니다(산재보험은 적용). 다만 3개월 이상 계속 일하는 경우 등 예외가 있어요. <strong>2027년 1월부터 고용보험은</strong> 근로시간 대신 <strong>월 보수 80만 원 이상</strong>이면 적용돼요(국민연금·건강보험 기준은 그대로). 정확한 건 각 공단에 확인하세요.</p>' },
    { q: '4대보험에 가입하면 실업급여를 받을 수 있나요?', a: '<p>고용보험에 가입한 기간이 이직 전 18개월 동안 180일 이상이고, 회사 사정 등 비자발적인 이유로 그만둔 경우 실업급여를 신청할 수 있습니다. 3.3%로 일했다면 원칙적으로 고용보험 가입 이력이 없어 불리할 수 있어요.</p>' },
    { q: '4대보험료는 왜 원 단위가 딱 떨어지지 않나요?', a: '<p>공단은 보험료를 계산한 뒤 10원 미만을 버립니다. 국민연금은 월급에서 1,000원 미만을 버린 금액(기준소득월액)에 요율을 곱합니다. 이 계산기도 같은 방식으로 계산합니다.</p>' }
  ]
});

/* ============================== 6. 월급 → 시급 ============================== */
calcPage({
  slug: 'monthly-to-hourly',
  title: `월급 시급 환산 계산기 · 최저임금 위반 체크 ${Y1}·${Y2} | 알바생 계산기 모음`,
  desc: `내 월급을 주휴시간 포함 월 기준시간으로 나눠 시급으로 환산하고, ${Y1}년(${comma(W1)}원)·${Y2}년(${comma(W2)}원) 최저임금보다 적은지 바로 확인합니다.`,
  h1: '월급 → 시급 환산 · 최저임금 위반 체크',
  lead: '월급과 1주 근무시간을 넣으면 <strong>시급으로 환산</strong>하고 <strong>최저임금보다 적은지</strong> 확인해 드려요.',
  form: `<form id="f" class="card calc" novalidate>
  ${yearField}
  <div class="field"><label for="pay">월급 (세전)</label><div class="unit" data-unit="원"><input id="pay" type="text" inputmode="numeric" data-money value="2,000,000"></div><span class="hint">연장·야간·휴일 수당은 빼고, 매달 받는 기본급·수당·식대 등은 포함</span></div>
  <div class="field"><label for="weekly">1주 소정근로시간</label><div class="unit" data-unit="시간"><input id="weekly" type="number" inputmode="decimal" min="1" max="68" step="0.5" value="40"></div><span class="hint">계약서상 근무시간 (쉬는 시간 제외). 하루 8시간×5일 = 40시간</span></div>
  ${result}
</form>`,
  article: `<h2>월급을 시급으로 바꾸는 방법</h2>
<p>월급제 근로자의 최저임금 위반 여부는 월급을 '월 기준시간'으로 나눠 확인합니다. 월 기준시간에는 실제 일하는 시간뿐 아니라 <strong>유급 주휴시간</strong>도 들어가요.</p>
<p class="formula">월 기준시간 = (1주 소정근로시간 + 주휴시간) × 4.345주<br>환산 시급 = 월급 ÷ 월 기준시간</p>
<p>주 40시간이면 (40 + 8) × 4.345 ≈ <strong>209시간</strong>이 됩니다. 그래서 ${Y1}년 최저 월급은 ${comma(W1)} × 209 = <strong>${won(R.years[Y1].minimumWageMonthly)}</strong>, ${Y2}년은 ${comma(W2)} × 209 = <strong>${won(R.years[Y2].minimumWageMonthly)}</strong>입니다.</p>

<h2>근무시간별 최저 월급표</h2>
${minMonthlyTable()}
<p class="note">주 15시간 미만은 주휴시간이 없어 월 기준시간이 줄어듭니다. 월 기준시간은 소수점 첫째 자리에서 반올림했습니다.</p>

<h2>최저임금에 들어가는 돈, 안 들어가는 돈</h2>
<ul>
<li><strong>들어가는 것:</strong> 기본급, 매달 고정으로 주는 직무·자격수당, 매달 주는 정기상여금, 현금으로 주는 식대·교통비 등 복리후생비 (2024년부터 전액 산입)</li>
<li><strong>안 들어가는 것:</strong> 연장·야간·휴일근로 수당, 연차수당, 현물로 주는 식사 등</li>
</ul>

<h2>수습기간이라 90%만 준다는데요?</h2>
<p>1년 이상 근로계약을 맺은 경우에만, 수습 시작 후 3개월 동안 최저임금의 90%까지 줄 수 있습니다. 편의점·음식점 서빙·주방보조처럼 '단순노무 업무'는 수습이어도 감액이 안 돼요. 1년 미만 계약이라면 첫날부터 100%입니다.</p>`,
  faqs: [
    { q: '월급이 최저임금보다 적으면 어떻게 하나요?', a: '<p>부족한 금액은 체불임금이므로 사업주에게 차액을 요구할 수 있고, 해결되지 않으면 고용노동부에 진정할 수 있습니다. 최저임금 위반은 3년 이하 징역 또는 2천만 원 이하 벌금 대상입니다.</p>' },
    { q: '왜 209시간인가요? 실제로는 한 달에 174시간 일하는데요.', a: '<p>174시간은 실제 일하는 시간(40시간 × 4.345주)이고, 여기에 쉬어도 임금을 받는 주휴시간(8시간 × 4.345주 ≈ 35시간)을 더하면 약 209시간이 됩니다. 월급에는 주휴수당이 포함돼 있으므로 209시간으로 나눠야 정확해요.</p>' },
    { q: '연장근로를 많이 해서 월급이 많은데도 위반일 수 있나요?', a: '<p>네. 연장·야간수당은 최저임금 계산에서 빠지기 때문에, 그 수당을 뺀 나머지 월급이 최저 월급보다 적으면 위반입니다. 이 계산기에는 연장·야간수당을 뺀 금액을 넣어 주세요.</p>' },
    { q: '5인 미만 사업장도 최저임금을 지켜야 하나요?', a: '<p>네. 최저임금은 근로자를 1명이라도 쓰는 모든 사업장에 적용됩니다.</p>' },
    { q: `${Y2}년이 되면 월급을 올려야 하나요?`, a: `<p>${Y2}년 1월 1일부터 최저시급이 ${comma(W2)}원으로 오르므로, 주 40시간 기준 월급이 ${won(R.years[Y2].minimumWageMonthly)}보다 적으면 1월분 월급부터 올려야 합니다. 위 계산기에서 연도를 ${Y2}년으로 바꿔 확인해 보세요.</p>` }
  ]
});

/* ============================== 7. 1년 미만 연차 ============================== */
calcPage({
  slug: 'annual-leave',
  title: '1년 미만 알바 연차 계산기 – 월 단위 연차 개수와 발생일 | 알바생 계산기 모음',
  desc: '입사 1년이 안 된 알바·계약직도 1개월 개근하면 연차 1일이 생깁니다. 입사일만 넣으면 지금까지 생긴 연차 개수, 하루 몇 시간인지, 다음 발생일을 계산해요.',
  h1: '1년 미만 알바 연차 계산기',
  lead: '입사 1년 미만이어도 <strong>한 달 개근할 때마다 연차 1일</strong>이 생겨요(최대 11일). 단시간 알바는 근무시간에 비례해 하루 연차 시간이 정해집니다.',
  form: `<form id="f" class="card calc" novalidate>
  <div class="row">
    <div class="field"><label for="start">입사일</label><input id="start" type="date"></div>
    <div class="field"><label for="ref">기준일</label><input id="ref" type="date"><span class="hint">오늘 또는 퇴사일</span></div>
  </div>
  <div class="row">
    <div class="field"><label for="weekly">1주 소정근로시간</label><div class="unit" data-unit="시간"><input id="weekly" type="number" inputmode="decimal" min="0" max="68" step="0.5" value="20"></div></div>
    <div class="field"><label for="absent">결근이 있었던 달 수</label><div class="unit" data-unit="개월"><input id="absent" type="number" inputmode="numeric" min="0" max="11" value="0"></div></div>
  </div>
  <div class="field"><span class="label" id="sizeLabel">가게 직원 수 (알바 포함)</span>
    <div class="seg" role="radiogroup" aria-labelledby="sizeLabel">
      <label><input type="radio" name="size" value="5plus" checked> 5인 이상</label>
      <label><input type="radio" name="size" value="under5"> 5인 미만</label>
    </div>
  </div>
  ${result}
</form>`,
  article: `<h2>1년 미만 연차 기준</h2>
<p>근로기준법 제60조 제2항에 따라 계속근로기간이 1년 미만인 근로자는 <strong>1개월 개근할 때마다 1일의 유급휴가</strong>를 받습니다. 최대 11일까지 생겨요. 입사 1년 후 그해 80% 이상 출근했다면 15일이 추가로 생깁니다(제60조 제1항).</p>
<ul>
<li>상시 근로자 <strong>5인 이상</strong> 사업장에만 적용 (5인 미만은 연차 규정 미적용)</li>
<li>4주 평균 <strong>1주 15시간 이상</strong> 근무해야 적용</li>
<li>알바·계약직·수습도 똑같이 적용</li>
</ul>

<h2>단시간 알바의 연차 '시간'</h2>
<p>주 40시간 미만으로 일하면 연차 1일이 8시간이 아니라 근무시간에 비례합니다(근로기준법 시행령 별표2).</p>
<p class="formula">연차 1일의 시간 = 8시간 × (1주 소정근로시간 ÷ 40시간)</p>
<p>예) 주 20시간 알바 → 연차 1일 = 4시간. 5개월 개근했다면 5일 × 4시간 = 20시간의 유급휴가가 있는 셈이에요.</p>

<h2>예시</h2>
<p>2026년 1월 1일 입사, 주 20시간, 5인 이상 편의점이라면 2월 1일, 3월 1일, 4월 1일 … 이렇게 매달 1일씩 연차가 생겨 2026년 12월 1일에 11일째가 생깁니다. 결근한 달이 있으면 그 달의 연차는 생기지 않아요.</p>

<h2>안 쓴 연차는요?</h2>
<p>퇴사할 때 남은 연차는 <strong>연차수당</strong>(1일분 통상임금 × 남은 일수)으로 받을 수 있습니다. 1년 미만 기간에 생긴 연차는 입사일부터 1년 안에 써야 하며, 회사가 법에 정한 절차로 사용을 권유(사용촉진)했는데도 안 썼다면 수당이 없어질 수 있어요.</p>`,
  faqs: [
    { q: '1년 계약직이 딱 1년 일하고 그만두면 연차가 26일인가요?', a: '<p>아니요. 대법원(2021다227100)은 1년 기간제 근로자에게는 최대 11일만 인정된다고 판단했습니다. 15일 연차는 1년을 근무한 다음 날에도 근로관계가 이어져야 생겨요. 그래서 1년 + 하루 이상 일해야 15일이 추가됩니다.</p>' },
    { q: '5인 미만 가게 알바는 연차가 없나요?', a: '<p>현재 법으로는 상시 근로자 5인 미만 사업장에 연차휴가 규정이 적용되지 않습니다. 5인 미만 사업장까지 확대하는 법 개정이 논의되고 있지만 2026년 12월 현재 확정되지 않았습니다.</p>' },
    { q: '지각이나 조퇴를 하면 개근이 아닌가요?', a: '<p>지각·조퇴는 결근이 아니므로 개근으로 봅니다. 다만 회사 규칙에서 지각 3회를 결근 1일로 정해 두는 경우가 있는데, 이것이 연차 계산에 그대로 적용되는지는 논란이 있으니 상담을 받아 보세요.</p>' },
    { q: '연차를 쓰면 그날 임금을 받나요?', a: '<p>네. 연차는 \'유급\'휴가라서 쉬어도 평소 하루 근무시간만큼 임금을 받습니다. 주 20시간 알바라면 연차 1일에 4시간분 임금을 받아요.</p>' },
    { q: '연차를 쓰겠다고 했는데 사장님이 안 된대요.', a: '<p>연차는 근로자가 원하는 날에 쓰는 것이 원칙입니다. 다만 그 날 쉬면 사업 운영에 큰 지장이 있는 경우에만 사업주가 날짜를 바꿀 수 있어요. 미리 여유 있게 요청하는 것이 좋습니다.</p>' }
  ]
});

/* ============================== 메인 ============================== */
{
  const total = ALL.length;
  const desc = `알바 주휴수당·실업급여부터 병사 월급, 육아휴직 6+6, 간이과세 부가세, 복비·청약 가점까지. 공식 기준으로 검증한 계산기 ${total}개. ${Y1}년 최저시급 ${comma(W1)}원·${Y2}년 ${comma(W2)}원 반영.`;
  const faqs = [
    { q: `${Y1}년, ${Y2}년 최저시급은 얼마인가요?`, a: `<p>${Y1}년 최저시급은 ${comma(W1)}원(월 ${won(R.years[Y1].minimumWageMonthly)}), ${Y2}년은 ${comma(W2)}원(월 ${won(R.years[Y2].minimumWageMonthly)})입니다. 월급은 주 40시간·월 209시간 기준입니다.</p>` },
    { q: '계산 결과를 그대로 믿어도 되나요?', a: '<p>공식 기준으로 계산하지만 참고용이며 법적 효력은 없습니다. 중요한 결정 전에는 각 페이지에 안내된 공식 기관에 확인하세요.</p>' },
    { q: '입력한 정보가 저장되나요?', a: '<p>아니요. 모든 계산은 내 브라우저 안에서만 이뤄지고, 입력한 숫자는 어디에도 전송·저장되지 않습니다.</p>' }
  ];
  const html = head({ slug: 'index', title: `${SITE_NAME} – 알바·부업·군대·육아·자영업 생활 계산기 ${total}개`, desc,
    jsonld: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: SITE + '/', inLanguage: 'ko' }, faqLd(faqs)] }) +
`<main class="wrap">
  <section class="hero">
    <h1>내 상황에 꼭 맞는<br>생활 계산기 ${total}개</h1>
    <p class="lead">"주 14시간 알바 두 곳이면 주휴수당은?", "이병 때 적금 넣으면 전역할 때 얼마?"처럼 <strong>딱 내 상황</strong>에 맞춘 계산기만 모았어요. 입력하면 결과가 바로 나와요.</p>
  </section>
  <div class="calc-search" role="search">
    <label for="q" class="sr-only">계산기 찾기</label>
    <input id="q" type="search" placeholder="계산기 찾기 (예: 주휴수당, 복비, 병사 월급)" autocomplete="off" enterkeyhint="search">
    <p id="q-status" class="q-status" aria-live="polite" hidden></p>
  </div>
  <nav class="cat-grid" id="list" aria-label="분야">
${CATS.map(c => `    <a href="#${c.id}"><span class="t">${c.name}</span><span class="n">${ALL.filter(x => x.cat === c.id).length}개</span></a>`).join('\n')}
  </nav>
${CATS.map((c, i) => `  <section id="${c.id}" class="cat-section"><div class="section-head"><h2>${c.name}</h2><a class="more" href="${c.hub}.html">전체 보기</a></div>${c.id === 'work' ? `
  <p class="wage-line">최저시급 <strong>${Y1}년 ${comma(W1)}원</strong>(월 ${won(R.years[Y1].minimumWageMonthly)}) · <strong>${Y2}년 ${comma(W2)}원</strong>(월 ${won(R.years[Y2].minimumWageMonthly)})</p>` : ''}<ul class="calc-list">
${ALL.filter(x => x.cat === c.id).map(card).join('\n')}
  </ul></section>${i === 1 ? '\n  ' + ad(1) : ''}`).join('\n')}
  <article class="guide" id="site-guide">
    <h2>이 사이트의 계산 기준</h2>
    <p>최저임금·보험료율·지원금처럼 해마다 바뀌는 숫자는 고용노동부, 보건복지부, 국세청, 금융위원회 등 공식 발표를 확인해 반영하고, 법이 정한 계산식은 법령 원문을 기준으로 합니다. 확정 전인 숫자는 계산기 화면에 따로 표시해요. 마지막 확인일과 출처는 페이지 맨 아래에 있습니다.</p>
    ${faqHtml(faqs)}
  </article>
</main>
` + footer('<script src="data/rates.js"></script>\n<script src="js/ui.js"></script>');
  write('index.html', html);
}

/* ============================== 소개 / 개인정보 / 문의 ============================== */
plainPage({ slug: 'about', title: `사이트 소개 | ${SITE_NAME}`, desc: `${SITE_NAME}는 특정한 사람의 특정한 상황에 꼭 맞는 무료 생활 계산기 모음입니다.`, h1: '사이트 소개', body: `
<p><strong>${SITE_NAME}</strong>는 "특정한 사람의 특정한 상황"에 꼭 맞는 계산기를 모은 무료 사이트입니다.</p>
<h2>만든 이유</h2>
<p>큰 계산기 사이트는 누구나 쓰는 일반적인 계산을 다룹니다. 하지만 실제로 궁금한 건 "두 군데에서 14시간씩 알바하면 주휴수당은?", "부부가 같이 육아휴직하면 얼마?", "이병 때부터 적금 넣으면 전역할 때 얼마?"처럼 훨씬 구체적인 질문이에요. 이 사이트는 이런 질문 하나하나에 맞춘 계산기를 만들어 분야별로 모았습니다.</p>
<h2>분야</h2>
<ul>${CATS.map(c => `<li><a href="${c.hub}.html">${c.name}</a> — ${c.desc}</li>`).join('')}</ul>
<h2>계산 기준과 업데이트</h2>
<p>최저임금, 4대보험 요율, 실업급여·육아휴직 급여, 병사 봉급, 카드 우대수수료율 등 해마다 바뀌는 숫자는 공식 발표를 확인해 업데이트합니다. 각 페이지 맨 아래에 마지막 확인일과 출처를 표시하며, 아직 확정되지 않은 숫자는 계산 결과에 함께 안내합니다.</p>
<h2>안내</h2>
<p>모든 계산 결과는 참고용이며 법적 효력이 없습니다. 실제 권리 관계와 금액은 계약서, 기관의 결정, 개인 상황에 따라 달라질 수 있으니 각 페이지에 안내된 공식 기관에 확인해 주세요.</p>
<p>입력한 숫자는 사용자의 브라우저 안에서만 계산되며, 서버로 전송되거나 저장되지 않습니다.</p>
<p>오류 제보나 추가했으면 하는 계산기가 있다면 <a href="contact.html">문의 페이지</a>로 알려 주세요.</p>` });

plainPage({ slug: 'privacy', title: '개인정보처리방침 | 알바생 계산기 모음', desc: '알바생 계산기 모음의 개인정보처리방침입니다. 계산에 입력한 숫자는 브라우저 안에서만 쓰이고 서버로 전송·저장되지 않습니다.', h1: '개인정보처리방침', body: `
<p>알바생 계산기 모음(이하 '사이트')은 이용자의 개인정보를 중요하게 생각하며, 「개인정보 보호법」 등 관련 법령을 지킵니다.</p>
<h2>1. 수집하는 개인정보</h2>
<p>사이트는 회원가입, 로그인 기능이 없으며 이용자의 이름, 연락처 등 개인정보를 직접 수집하지 않습니다. 계산기에 입력한 숫자(시급, 근무시간, 날짜 등)는 이용자의 브라우저 안에서만 계산되며 서버로 전송되거나 저장되지 않습니다.</p>
<h2>2. 문의 시 받는 정보</h2>
<p>이용자가 이메일로 문의하는 경우, 답변을 위해 이메일 주소와 문의 내용을 받습니다. 이 정보는 답변 목적으로만 사용하며, 답변 완료 후 1년 이내에 삭제합니다.</p>
<h2>3. 쿠키와 광고</h2>
<p>사이트는 Google 애드센스를 포함한 제3자 광고 서비스를 이용할 수 있습니다.</p>
<ul>
<li>Google을 포함한 제3자 공급업체는 쿠키를 사용하여 이용자가 이 사이트나 다른 웹사이트를 방문한 기록을 바탕으로 광고를 게재합니다.</li>
<li>Google은 광고 쿠키를 사용하여 이용자의 사이트 방문 기록에 따라 Google 및 파트너가 광고를 게재할 수 있습니다.</li>
<li>이용자는 <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener">Google 광고 설정</a>에서 맞춤 광고를 사용하지 않도록 설정할 수 있습니다. 또한 <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener">www.aboutads.info</a>에서 제3자 공급업체의 맞춤 광고용 쿠키를 거부할 수 있습니다.</li>
<li>Google의 데이터 사용 방식은 <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener">Google 파트너 사이트 정책</a>에서 확인할 수 있습니다.</li>
</ul>
<h2>4. 방문 통계</h2>
<p>사이트는 서비스 개선을 위해 Google 애널리틱스를 사용합니다. Google 애널리틱스는 쿠키를 이용해 방문 페이지, 머문 시간, 접속 기기·지역(대략) 같은 이용 기록을 모으며, 사이트 운영자는 이를 개인을 알아볼 수 없는 통계 형태로만 봅니다. 계산기에 입력한 숫자는 수집하지 않습니다.</p>
<p>Google 애널리틱스 수집을 원하지 않으면 <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener">Google 애널리틱스 차단 부가기능</a>을 설치하거나 브라우저에서 쿠키를 거부할 수 있습니다. Google의 데이터 처리 방식은 <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener">Google 파트너 사이트 정책</a>에서 확인할 수 있습니다.</p>
<p>이 밖에 Google 서치콘솔, 네이버 서치어드바이저, 호스팅 서비스의 익명 방문 통계를 이용할 수 있습니다.</p>
<h2>5. 쿠키 거부 방법</h2>
<p>이용자는 브라우저 설정에서 쿠키 저장을 거부하거나 삭제할 수 있습니다. 쿠키를 거부해도 계산기는 정상적으로 이용할 수 있습니다.</p>
<h2>6. 문의처</h2>
<p>개인정보 관련 문의는 <a href="contact.html">문의 페이지</a>의 이메일로 연락해 주세요.</p>
<h2>7. 시행일</h2>
<p>이 방침은 ${today}부터 적용됩니다.</p>` });

plainPage({ slug: 'contact', title: '문의 | 알바생 계산기 모음', desc: '알바생 계산기 모음에 오류 제보, 계산기 추가 요청, 제휴 문의를 보내 주세요.', h1: '문의하기', body: `
<p>계산 결과의 오류, 추가했으면 하는 계산기, 기타 의견을 보내 주세요. 확인 후 답변드리겠습니다.</p>
<div class="card">
  <p style="margin:0 0 4px"><strong>이메일</strong></p>
  <p style="margin:0;font-size:18px"><a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></p>
</div>
<h2>문의 전에 확인해 주세요</h2>
<ul>
<li>개인적인 노동 분쟁 상담(체불, 해고 등)은 답변드리기 어렵습니다. <a href="tel:1350">고용노동부 고객상담센터 ☎ 1350</a>을 이용해 주세요.</li>
<li>계산 오류를 알려 주실 때는 어떤 계산기에 어떤 값을 넣었는지 함께 적어 주시면 빨리 고칠 수 있습니다.</li>
</ul>` });

/* ============================== 404 ============================== */
write('404.html', head({ slug: '404', title: '페이지를 찾을 수 없어요 | 알바생 계산기 모음', desc: '요청하신 페이지가 없습니다.', jsonld: [] }).replace(`<link rel="canonical" href="${SITE}/404">\n`, '<meta name="robots" content="noindex">\n') +
`<main class="wrap"><h1>페이지를 찾을 수 없어요</h1><p class="lead">주소가 바뀌었거나 없는 페이지예요. 아래 계산기 중에서 찾아보세요.</p>
<ul class="calc-list">${CATS.map(c => `<li><a href="${c.hub}.html"><span class="t">${c.name}</span><span class="d">${c.desc}</span></a></li>`).join('')}</ul></main>
` + footer(''));

/* ============================== sitemap / robots ============================== */
SPECS.forEach(enginePage);
CATS.forEach(hubPage);
const pages = ['index', ...CATS.map(c => c.hub), ...ALL.map(c => c.slug), 'about', 'privacy', 'contact'];
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(p => `  <url><loc>${url(p)}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *
Allow: /

Sitemap: ${SITE}/sitemap.xml
`);
console.log('built', pages.length + 1, 'pages (계산기 ' + ALL.length + '개)');

/* ============================== 공개하지 않는 계산기의 옛 페이지 삭제 ============================== */
{
  const keep = new Set([...pages.map(p => p + '.html'), '404.html']);
  fs.readdirSync(OUT).filter(f => f.endsWith('.html') && !keep.has(f)).forEach(f => { fs.unlinkSync(path.join(OUT, f)); console.log('삭제(비공개):', f); });
}

/* ============================== 내부 링크 검사 ============================== */
{
  const exists = new Set(fs.readdirSync(OUT).filter(f => f.endsWith('.html')));
  const bad = [];
  exists.forEach(f => {
    const html = fs.readFileSync(path.join(OUT, f), 'utf8');
    (html.match(/href="([a-z0-9-]+\.html)(#[^"]*)?"/g) || []).forEach(m => {
      const t = m.slice(6).split(/[#"]/)[0];
      if (!exists.has(t)) bad.push(f + ' → ' + t);
    });
  });
  if (bad.length) { console.error('깨진 내부 링크:\n' + [...new Set(bad)].join('\n')); process.exitCode = 1; }
  else console.log('내부 링크 검사 통과');
}
