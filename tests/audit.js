/* =====================================================================
 * 전수 검사 (20단계)
 * 실행: node tools/build-pages.js && node tests/audit.js
 *   - 브라우저 검사(11~14단계)는 Playwright 가 설치된 환경에서만 실행돼요. 없으면 '건너뜀'으로 표시합니다.
 *   - 문제가 하나라도 있으면 종료 코드 1
 * ===================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
// 사이트 도메인은 tools/build-pages.js 의 SITE 값을 그대로 읽어서 검사
const SITE_URL = require('fs').readFileSync(path.join(ROOT, 'tools/build-pages.js'), 'utf8').match(/^const SITE = '([^']+)'/m)[1];
const SITE_RE = SITE_URL.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const H = require('../js/helpers.js');
const E = require('../js/engine.js');
const C = require('../js/calc-core.js');
const R = C.RATES;

/* ---------- 공개 목록을 빌드 스크립트에서 읽기 ---------- */
const buildSrc = fs.readFileSync(path.join(ROOT, 'tools/build-pages.js'), 'utf8');
const PUBLISH = [...buildSrc.match(/const PUBLISH = new Set\(\[([\s\S]*?)\]\);/)[1].matchAll(/'([a-z0-9-]+)'/g)].map(m => m[1]);
const LEGACY = ['juhyu-split', 'juhyu', 'night-pay', 'severance-check', 'tax-vs-insurance', 'monthly-to-hourly', 'annual-leave'];
const SPECS = {};
const ALLSPECS = {};
fs.readdirSync(path.join(ROOT, 'js/calcs')).filter(f => f.endsWith('.js')).forEach(f => require(path.join(ROOT, 'js/calcs', f)).forEach(s => { ALLSPECS[s.slug] = s; if (PUBLISH.includes(s.slug)) SPECS[s.slug] = s; }));
const UNPUBLISHED = Object.keys(ALLSPECS).filter(s => !PUBLISH.includes(s));
const HTML = fs.readdirSync(ROOT).filter(f => f.endsWith('.html'));

/* ---------- 결과 기록 ---------- */
const rounds = [];
let cur = null;
function round(n, title, fn) { cur = { n, title, checks: 0, issues: [], note: '' }; rounds.push(cur); const t0 = Date.now(); if (process.env.TIMING) fs.writeSync(2, 'start ' + n + '\n'); const r = fn(); if (process.env.TIMING) fs.writeSync(2, 'round ' + n + ' ' + (Date.now() - t0) + 'ms\n'); return r; }
function ok(cond, msg) { cur.checks++; if (!cond) cur.issues.push(msg); return cond; }
function near(a, b, tol, msg) { return ok(typeof a === 'number' && Math.abs(a - b) <= (tol == null ? 0.5 : tol), msg + ` (기대 ${b} / 실제 ${a})`); }

/* ---------- 난수 (고정 시드 → 매번 같은 입력) ---------- */
let seed = Number(process.env.SEED) || 20261204;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = a => a[Math.floor(rnd() * a.length)];
const iso = d => d.toISOString().slice(0, 10);
const rdate = (y0, y1) => iso(new Date(Date.UTC(ri(y0, y1), ri(0, 11), ri(1, 31))));
const run = (slug, inp) => E.run(SPECS[slug], H, Object.assign({ year: 2026 }, inp));

/* ---------- 법령 기준 독립 구현 (계산기 코드를 쓰지 않고 다시 작성) ---------- */
const WPM = 365 / 12 / 7; // 1개월 평균 주 수
const MW = { 2026: 10320, 2027: 10700 };
const f10 = n => Math.floor(n / 10 + 1e-9) * 10;
// 민법 기간 계산: 시작일 포함(초일 산입) n개월의 마지막 날
function civilEnd(startIso, months) {
  const [y, m, d] = startIso.split('-').map(Number);
  const tm = m - 1 + months, ty = y + Math.floor(tm / 12), tmm = ((tm % 12) + 12) % 12;
  const dim = new Date(Date.UTC(ty, tmm + 1, 0)).getUTCDate();
  if (d <= dim) return new Date(Date.UTC(ty, tmm, d - 1)); // 같은 날짜의 전날
  return new Date(Date.UTC(ty, tmm, dim)); // 해당 날짜가 없으면 그 달 말일
}
const addD = (d, n) => new Date(d.getTime() + n * 86400000);
const diffD = (a, b) => Math.round((b - a) / 86400000);
function incomeTaxRef(base) {
  const T = [[14e6, .06, 0], [5e7, .15, 126e4], [8.8e7, .24, 576e4], [1.5e8, .35, 1544e4], [3e8, .38, 1994e4], [5e8, .40, 2594e4], [1e9, .42, 3594e4], [Infinity, .45, 6594e4]];
  for (const [lim, r, d] of T) if (base <= lim) return Math.max(0, base * r - d);
}
function weeklyHolRef(h) { return h < 15 ? 0 : Math.min(h, 40) / 40 * 8; }
function nightMinRef(s, e) { let n = 0; for (let t = s; t < e; t++) { const h = Math.floor(((t % 1440) + 1440) % 1440 / 60); if (h >= 22 || h < 6) n++; } return n; }
function leaveRef(w, i) { const caps = [2.5e6, 2.5e6, 2.5e6, 2e6, 2e6, 2e6]; const v = i < 6 ? Math.min(w, caps[i]) : Math.min(w * 0.8, 1.6e6); return Math.max(7e5, v); }
function sixRef(w, i) { const caps = [2.5e6, 2.5e6, 3e6, 3.5e6, 4e6, 4.5e6]; return i < 6 ? Math.max(7e5, Math.min(w, caps[i])) : leaveRef(w, i); }
const PAY26 = { pvt: 75e4, pfc: 90e4, cpl: 120e4, sgt: 150e4 };
const SERVICE = { army: 18, marine: 18, navy: 20, airforce: 21 };
function soldierPayRef(months) { let t = 0; for (let i = 0; i < months; i++) t += PAY26[i < 2 ? 'pvt' : i < 8 ? 'pfc' : i < 14 ? 'cpl' : 'sgt']; return t; }

/* ===================================================================== */
round(1, '계산기별 정답 테스트 (손계산 정답)', () => {
  let out = '';
  try { out = execFileSync('node', [path.join(ROOT, 'tests/run-spec-tests.js')], { encoding: 'utf8' }); ok(true, ''); }
  catch (e) { out = e.stdout || ''; ok(false, 'run-spec-tests 실패:\n' + out.split('\n').filter(l => l.startsWith('✗')).join('\n')); }
  const m = /통과 (\d+)개 \/ 실패 (\d+)개/.exec(out); cur.note = m ? `정답 ${m[1]}개 통과` : '';
  PUBLISH.filter(s => SPECS[s]).forEach(s => ok((SPECS[s].tests || []).length >= 1, s + ': 정답 테스트가 없음'));
});

round(2, '기존 7개 계산기 핵심 테스트', () => {
  let out = '';
  try { out = execFileSync('node', [path.join(ROOT, 'tests/run-tests.js')], { encoding: 'utf8' }); ok(true, ''); }
  catch (e) { out = e.stdout || ''; ok(false, 'run-tests 실패'); }
  const m = /통과 (\d+)개 \/ 실패 (\d+)개/.exec(out); cur.note = m ? `${m[1]}개 통과` : '';
});

round(3, '독립 재구현과 무작위 입력 교차검증', () => {
  const N = 300;
  for (let k = 0; k < N; k++) {
    const y = pick([2026, 2027]), wage = pick([MW[y], ri(9000, 30000)]);
    // 주휴수당
    const h = ri(0, 120) / 2, jr = C.weeklyHolidayPay({ weeklyHours: h, wage });
    near(jr.weeklyPay, Math.round(weeklyHolRef(h) * wage), 0, `juhyu h=${h} w=${wage}`);
    // 쪼개기
    const wps = [0, 1].map(() => ({ weeks: [ri(0, 40), ri(0, 40), ri(0, 40), ri(0, 40)], wage }));
    const sj = C.splitJobCheck(wps);
    wps.forEach((w, i) => { const avg = w.weeks.reduce((a, b) => a + b, 0) / 4; ok(sj.workplaces[i].eligible === (avg >= 15), `juhyu-split 평균 ${avg}`); near(sj.workplaces[i].weeklyPay, avg >= 15 ? Math.round(weeklyHolRef(avg) * wage) : 0, 0, 'juhyu-split 금액'); });
    // 야간
    const st = ri(0, 47) * 30, en = ri(0, 47) * 30, days = ri(1, 7), five = rnd() < .5;
    const sp = C.shiftPay({ start: `${Math.floor(st / 60)}:${String(st % 60).padStart(2, '0')}`, end: `${Math.floor(en / 60)}:${String(en % 60).padStart(2, '0')}`, breakMin: 0, nightBreakMin: 0, wage, daysPerWeek: days, fivePlus: five });
    const e2 = en <= st ? en + 1440 : en, nm = nightMinRef(st, e2);
    near(sp.dailyNightMin, nm, 0, `night-pay 야간분 ${st}-${en}`);
    near(sp.nightPremium, five ? Math.round(nm * days * wage / 60 * 0.5) : 0, 0, 'night-pay 야간수당');
    // 월급→시급
    const wh = ri(1, 40), mp = ri(50, 400) * 10000, mh = C.monthlyToHourly({ monthlyPay: mp, weeklyHours: wh, year: y });
    const hrs = Math.round((wh + weeklyHolRef(wh)) * WPM);
    near(mh.monthlyHours, hrs, 0, `monthly-to-hourly 시간 wh=${wh}`); ok(mh.violation === (mp / hrs < MW[y]), 'monthly-to-hourly 위반 판정');
    // 3.3% vs 4대보험
    const g = ri(10, 600) * 10000, mhh = ri(20, 200), np = C.netPayCompare({ gross: g, year: y, monthlyHours: mhh });
    const rr = R.years[y], exc = mhh < 60, empExc = y >= 2027 ? g < 800000 : exc;
    near(np.freelancer.total, f10(g * .03) + f10(f10(g * .03) * .1), 0, '3.3% 세금');
    near(np.employee.pension, exc ? 0 : f10(Math.min(Math.max(Math.floor(g / 1000) * 1000, rr.pensionBaseMin), rr.pensionBaseMax) * rr.pensionWorker), 0, `연금 g=${g}`);
    near(np.employee.employment, empExc ? 0 : f10(g * rr.employmentWorker), 0, `고용보험 g=${g} y=${y} h=${mhh}`);
    // 퇴직금
    const sd = rdate(2023, 2026), ld = iso(addD(new Date(sd), ri(200, 800))), wk = ri(5, 40), p3 = ri(300, 1000) * 10000;
    const sv = C.severanceCheck({ startDate: sd, lastWorkDate: ld, avgWeeklyHours: wk, last3MonthsPay: p3 });
    const elig = new Date(ld) >= civilEnd(sd, 12) && wk >= 15;
    ok(sv.eligible === elig, `severance ${sd}~${ld} ${wk}h`);
    if (sv.amount != null) { const ret = addD(new Date(ld), 1), from = new Date(Date.UTC(ret.getUTCFullYear(), ret.getUTCMonth() - 3, ret.getUTCDate())); const fixFrom = from.getUTCDate() === ret.getUTCDate() ? from : new Date(Date.UTC(ret.getUTCFullYear(), ret.getUTCMonth() - 2, 0)); const ad = diffD(fixFrom, ret); near(sv.estimatedAmount, Math.round(p3 / ad * 30 * (diffD(new Date(sd), new Date(ld)) + 1) / 365), 1, `severance 금액 ${sd}~${ld}`); }
    // 1년 미만 연차
    const as = rdate(2025, 2026), ar = iso(addD(new Date(as), ri(0, 420))), al = C.annualLeaveUnderOneYear({ startDate: as, refDate: ar, weeklyHours: 40, fivePlus: true });
    let cnt = 0; for (let m = 1; m <= 11; m++) if (addD(civilEnd(as, m), 1) <= new Date(ar)) cnt++;
    near(al.days, cnt, 0, `annual-leave ${as}→${ar}`);
  }
  for (let k = 0; k < N; k++) {
    const y = pick([2026, 2027]), wage = ri(9000, 30000);
    // 대타
    const base = ri(0, 80) / 2, extra = ri(0, 40) / 2, ex = run('extra-shift-juhyu', { year: y, wage, base, extra }).values;
    near(ex.now, Math.round(weeklyHolRef(base) * wage), 0, 'extra-shift now'); near(ex.ifContract, Math.round(weeklyHolRef(base + extra) * wage), 0, 'extra-shift ifContract');
    // 휴일
    const hh = ri(1, 32) / 2, kind = pick(['hol', 'sat', 'work']), size = pick(['5plus', 'under5']), hp = run('holiday-pay', { year: y, wage, hours: hh, kind, size }).values;
    let prem = 0; if (size === '5plus') prem = kind === 'hol' ? Math.min(hh, 8) * wage * .5 + Math.max(0, hh - 8) * wage : Math.max(0, hh - 8) * wage * .5;
    near(hp.total, Math.round(hh * wage + prem), 0, `holiday-pay ${kind} ${size} ${hh}`);
    // 5인 미만
    const ot = ri(0, 20), nt = ri(0, 20), hol = ri(0, 16), hol8 = ri(0, 8), sb = run('small-business-pay', { year: y, wage, ot, night: nt, hol, hol8 }).values;
    near(sb.total, Math.round((ot + nt) * WPM * wage * .5 + hol * wage * .5 + hol8 * wage), 0, 'small-business-pay');
    // 수습
    const ct = pick(['long', 'short']), job = pick(['simple', 'other']), mo = ri(1, 12), pr = run('probation-pay', { year: y, contract: ct, job, month: mo }).values;
    const can = ct === 'long' && job === 'other' && mo <= 3; ok(pr.can === can, 'probation 판정'); near(pr.min, can ? Math.ceil(MW[y] * .9) : MW[y], 0, 'probation 최소시급');
    // 실업급여
    const pay = ri(50, 800) * 10000, dh = pick([2, 4, 6, 8]), yrs = ri(0, 4), age = pick(['u50', 'o50']), ub = run('unemployment-benefit', { year: y, pay, dh, yrs: String(yrs), age }).values;
    const mn = Math.floor(MW[y] * .8 * dh), raw = Math.floor(pay * 12 / 365 * .6), daily = Math.min(Math.max(raw, mn), Math.max(68100, mn));
    const dd = (age === 'o50' ? [120, 180, 210, 240, 270] : [120, 150, 180, 210, 240])[yrs];
    near(ub.daily, daily, 0, `unemployment daily pay=${pay} dh=${dh} y=${y}`); near(ub.total, daily * dd, 0, 'unemployment total');
    // 육아휴직
    const pw = ri(50, 800) * 10000, pm = ri(1, 18), six = pick(['y', 'n']), pl = run('parental-leave-pay', { wage: pw, months: pm, six }).values;
    let pt = 0; for (let i = 0; i < pm; i++) pt += six === 'y' ? sixRef(pw, i) : leaveRef(pw, i);
    near(pl.total, pt, 0, `parental-leave w=${pw} m=${pm} six=${six}`);
    { const nw = ri(1, 20), pc = run('parental-leave-pay', { wage: pw, months: pm, six, now: nw }).values, ni = Math.min(nw, pm) - 1;
      near(pc.cur, six === 'y' ? sixRef(pw, ni) : leaveRef(pw, ni), 0, `parental-leave 이번 달 w=${pw} m=${pm} now=${nw}`); near(pc.total, pt, 0, 'parental-leave now 바꿔도 총액 같음'); }
    // 출산휴가 급여 (처음 60·75일 회사 통상임금 전액, 나머지 고용보험 30일당 220만 상한)
    const mw = ri(50, 800) * 10000 + pick([0, 3333, 7777]), mk = pick(['one', 'multi', 'preemie']), ml = run('maternity-leave-pay', { wage: mw, kind: mk }).values;
    const [mDays, mFirst] = { one: [90, 60], multi: [120, 75], preemie: [100, 60] }[mk], mGov = Math.floor(Math.min(mw, 22e5) * (mDays - mFirst) / 30 / 10 + 1e-9) * 10;
    near(ml.emp, Math.floor(mw * mFirst / 30 + 1e-9), 0, `maternity emp w=${mw} ${mk}`); near(ml.gov, mGov, 0, `maternity gov w=${mw} ${mk}`); near(ml.total, ml.emp + ml.gov, 0, 'maternity total');
    { const mn = ri(1, 4), mc = run('maternity-leave-pay', { wage: mw, kind: mk, now: mn }).values, bi = Math.min(mn, Math.ceil(mDays / 30)) - 1, s = bi * 30, e = Math.min(s + 30, mDays);
      const cE = d => Math.floor(mw * Math.min(d, mFirst) / 30 + 1e-9), cG = d => Math.floor(Math.min(mw, 22e5) * Math.max(0, d - mFirst) / 30 / 10 + 1e-9) * 10;
      near(mc.cur, cE(e) - cE(s) + cG(e) - cG(s), 0, `maternity 이번 달 w=${mw} ${mk} now=${mn}`); }
    // 위고비·마운자로 증량 일정 (허가사항: 4주마다 한 단계, 펜 1개 = 4주분)
    { const drug = pick(['wegovy', 'mounjaro']), tg = pick(['5', '7.5', '10', '12.5', '15']), wk = ri(1, 156), q1 = pick([0, ri(10, 60) * 10000]), q2 = pick([0, ri(10, 80) * 10000]);
      const sd = new Date(Date.UTC(ri(2026, 2028), ri(0, 11), ri(1, 28))), sIso = sd.toISOString().slice(0, 10), gv = run('glp1-schedule-cost', { drug, target: tg, start: sIso, weeks: wk, p1: q1, p2: q2 }).values;
      const nSteps = drug === 'wegovy' ? 5 : (Number(tg) - 2.5) / 2.5 + 1, nPens = Math.ceil(wk / 4), nTit = Math.min(nSteps - 1, nPens), c1 = q1 || q2, c2 = q2 || c1;
      near(gv.steps, nSteps, 0, `glp1 단계 ${drug} ${tg}`); near(gv.pens, nPens, 0, `glp1 펜 ${wk}주`); near(gv.tit, nTit, 0, 'glp1 증량 펜');
      near(gv.cost, nTit * c1 + (nPens - nTit) * c2, 0, `glp1 비용 ${q1}/${q2}`);
      ok(gv.reach === new Date(sd.getTime() + (nSteps - 1) * 28 * 864e5).toISOString().slice(0, 10), `glp1 유지 도달일 ${sIso} ${drug} ${tg} → ${gv.reach}`); }
    // 부부 6+6
    const wa = ri(50, 800) * 10000, wb = ri(50, 800) * 10000, ma = ri(0, 18), mb = ri(0, 18), dp = run('dual-parental-leave', { wa, ma, wb, mb }).values;
    const both = ma > 0 && mb > 0; let s6 = 0; for (let i = 0; i < ma; i++) s6 += both ? sixRef(wa, i) : leaveRef(wa, i); for (let i = 0; i < mb; i++) s6 += both ? sixRef(wb, i) : leaveRef(wb, i);
    near(dp.six, s6, 0, `dual-parental ${wa}/${ma} ${wb}/${mb}`);
    // 일용직
    const dpay = ri(10, 40) * 10000 + pick([0, 1000, 5000]), ddays = ri(1, 31), paid = pick(['daily', 'bulk']), dw = run('daily-worker-tax', { year: y, pay: dpay, days: ddays, paid, emp: true }).values;
    let dtax = Math.floor(Math.max(0, dpay - 150000) * .06 * .45 + 1e-9); if (paid === 'daily' ? dtax < 1000 : dtax * ddays < 1000) dtax = 0;
    near(dw.tax, dtax, 0, `daily-worker tax pay=${dpay} ${paid} ${ddays}`); near(dw.emp, f10(dpay * R.years[y].employmentWorker), 0, 'daily-worker 고용보험');
    // 프리랜서 환급
    const inc = ri(100, 8000) * 10000, exp = pick([64.1, 50, 70.2, 30]), ppl = ri(1, 4), fr = run('freelancer-tax-refund', { income: inc, exp, people: ppl, pension: 0 }).values;
    const fb = Math.max(0, Math.round(inc * (1 - exp / 100)) - 1.5e6 * ppl), det = Math.max(0, Math.round(incomeTaxRef(fb)) - 70000);
    near(fr.refund, f10(inc * .03) + f10(f10(inc * .03) * .1) - det - f10(det * .1), 0, `freelancer inc=${inc}`);
    // N잡 건보
    const biz = ri(0, 8000) * 10000, fin = ri(0, 2000) * 10000, half = ri(0, 4000) * 10000, nj = run('njob-health-insurance', { year: y, biz, fin, etc: 0, half }).values;
    const tot = biz + (fin > 1e7 ? fin : 0) + half / 2, ov = Math.max(0, tot - 2e7), hl = f10(ov / 12 * .0719), lt = f10(hl * R.years[y].ltcRatioOfHealth);
    near(nj.monthly, hl + lt, 0, `njob biz=${biz} fin=${fin}`);
    // 강사료
    const fee = ri(5, 300) * 10000, lf = run('lecture-fee-tax', { fee, n: 1 }).values, oa = fee * .4;
    near(lf.otherTax, oa <= 50000 ? 0 : f10(oa * .2) + f10(f10(oa * .2) * .1), 0, `lecture other fee=${fee}`);
    near(lf.bizTax, f10(fee * .03) + f10(f10(fee * .03) * .1), 0, 'lecture biz');
    // 장병적금
    const sm = ri(1, 70) * 10000, sn = ri(1, 24), srt = ri(0, 100) / 10, ss = run('soldier-savings', { m: sm, n: sn, rate: srt }).values;
    const smm = Math.min(sm, 550000); let si = 0; for (let k2 = 1; k2 <= sn; k2++) si += smm * srt / 100 * k2 / 12;
    near(ss.interest, Math.round(si), 1, 'soldier-savings 이자'); near(ss.total, smm * sn * 2 + Math.round(si), 1, 'soldier-savings 합계');
    // 병사 봉급 (2026년 입대, 2027 봉급은 2026과 같게 가정된 상태)
    const br = pick(Object.keys(SERVICE)), sdt = `2026-${String(ri(1, 12)).padStart(2, '0')}-${String(ri(1, 28)).padStart(2, '0')}`;
    near(run('soldier-pay-total', { start: sdt, branch: br }).values.total, soldierPayRef(SERVICE[br]), 0, `soldier-pay ${br}`);
    const dep = ri(0, 55) * 10000, spd = ri(0, 60) * 10000, drt = ri(0, 60) / 10, dm = run('discharge-money', { start: sdt, branch: br, dep, spend: spd, rate: drt }).values;
    let di = 0; for (let k2 = 1; k2 <= SERVICE[br]; k2++) di += dep * drt / 100 * k2 / 12;
    near(dm.total, soldierPayRef(SERVICE[br]) - spd * SERVICE[br] + dep * SERVICE[br] + Math.round(di), 1, 'discharge-money');
    // 아동 지원 총액
    const ord = pick(['1', '2']), ag = pick(['9', '13']), hm = rnd() < .5, rg = pick(['metro', 'nonmetro', 'decline', 'special']), cb = run('child-benefit-total', { order: ord, age: ag, home: hm, region: rg }).values;
    near(cb.total, (ord === '1' ? 2e6 : 3e6) + 18e6 + { metro: 1e5, nonmetro: 1.05e5, decline: 1.1e5, special: 1.2e5 }[rg] * ag * 12 + (hm ? 1e5 * 62 : 0), 0, 'child-benefit');
    // 어린이집 vs 가정
    const am = ri(0, 86), ext = ri(0, 20) * 10000, dc = run('daycare-vs-home', { m: am, extra: ext }).values;
    const homeRef = am < 12 ? 1e6 : am < 24 ? 5e5 : 1e5, careRef = (am < 12 ? 1e6 - 584000 : am < 24 ? 0 : 0) - ext;
    near(dc.home, homeRef, 0, 'daycare home'); near(dc.care, careRef, 0, `daycare care m=${am}`);
    // 간이과세
    const sales = ri(1000, 12000) * 10000, vr = pick([15, 20, 25, 30, 40]), buy = ri(0, 5000) * 10000, cardS = ri(0, 12000) * 10000, vy = pick([2026, 2027]), sv2 = run('simple-vat', { year: vy, sales, rate: String(vr), buy, card: cardS }).values;
    const cc = vy === 2026 ? [.013, 1e7] : [.01, 5e6];
    near(sv2.tax, sales < 4.8e7 ? 0 : Math.max(0, Math.round(sales * vr / 1000) - Math.round(buy * .005) - Math.min(cc[1], Math.round(cardS * cc[0]))), 0, `simple-vat ${sales} ${vy}`);
    // 인건비
    const ep = ri(50, 800) * 10000, ia = pick([0.7, 1.47, 3.5]), ec = run('employee-cost', { year: y, pay: ep, ia, sev: true }).values, rr = R.years[y];
    const eh = f10(ep * rr.healthWorker), ins = f10(Math.min(Math.max(ep, rr.pensionBaseMin), rr.pensionBaseMax) * rr.pensionWorker) + eh + f10(eh * rr.ltcRatioOfHealth) + f10(ep * rr.employmentWorker) + f10(ep * .0025) + f10(ep * ia / 100);
    near(ec.ins, ins, 0, `employee-cost ins pay=${ep}`); near(ec.total, ep + ins + Math.round(ep / 12), 0, 'employee-cost total');
    // 카드수수료
    const an = ri(1, 400) * 1e7, ms = ri(1, 100) * 1e6, ck = ri(0, 100), cf = run('card-fee', { annual: an, month: ms, check: ck, gen: 2 }).values;
    const tier = [[3e8, .004, .0015], [5e8, .01, .0075], [1e9, .0115, .009], [3e9, .0145, .0115]].find(t => an <= t[0]) || [0, .02, .02];
    near(cf.fee, Math.round(ms * (100 - ck) / 100 * tier[1] + (ms - ms * (100 - ck) / 100) * tier[2]), 0, `card-fee an=${an}`);
    // 노란우산
    const yi = ri(100, 20000) * 10000, yo = ri(0, 500) * 10000, yp = ri(0, 1200) * 10000, yu = run('yellow-umbrella-tax', { inc: yi, other: yo, pay: yp }).values;
    const lim = yi <= 4e7 ? 6e6 : yi <= 1e8 ? 4e6 : 2e6, ded = Math.min(yp, lim), yb = Math.max(0, yi - yo);
    near(yu.ded, ded, 0, 'yellow ded'); near(yu.save, Math.round((incomeTaxRef(yb) - incomeTaxRef(Math.max(0, yb - ded))) * 1.1), 1, `yellow save inc=${yi}`);
    // 자동차세
    const cy = pick([2026, 2027, 2028]), kd = pick(['gas', 'ev']), ccv = ri(800, 5000), reg = ri(2000, cy), mon = pick([1, 3, 6, 9]), ct2 = run('car-tax-prepay', { year: cy, kind: kd, cc: ccv, reg, mon: String(mon) }).values;
    const ageC = cy - reg + 1, baseT = kd === 'ev' ? 1e5 : Math.round(ccv * (ccv <= 1000 ? 80 : ccv <= 1600 ? 140 : 200)), cut = kd === 'ev' ? 0 : Math.min(.5, Math.max(0, ageC - 2) * .05), tx = f10(baseT * (1 - cut)), ann = tx + f10(tx * .3);
    const leap = cy % 4 === 0, yd = leap ? 366 : 365, dys = { 1: leap ? 335 : 334, 3: 275, 6: 184, 9: 92 }[mon];
    near(ct2.annual, ann, 0, `car-tax ${kd} ${ccv}cc ${reg}`); near(ct2.disc, f10(ann * .05 * dys / yd), 0, `car-tax 할인 ${cy}/${mon}`);
    // 과속
    const lm = pick([30, 50, 60, 80, 100, 110]), spd2 = lm + ri(-10, 120), sch = rnd() < .5, sf = run('speeding-fine', { limit: lm, speed: spd2, school: sch }).values, exv = spd2 - lm;
    if (exv <= 0) near(sf.fine, 0, 0, 'speeding 0');
    else { const bi = exv <= 20 ? 0 : exv <= 40 ? 1 : exv <= 60 ? 2 : exv <= 80 ? 3 : exv <= 100 ? 4 : 5;
      near(sf.fine, (sch ? [7, 10, 13, 16, 16, 16] : [4, 7, 10, 13, 13, 13])[bi] * 1e4, 0, `speeding 과태료 ${exv} ${sch}`);
      near(sf.ticket, (sch ? [6, 9, 12, 15, 0, 0] : [3, 6, 9, 12, 0, 0])[bi] * 1e4, 0, `speeding 범칙금 ${exv} ${sch}`);
      near(sf.pts, sch ? -1 : [0, 15, 30, 60, 80, 100][bi], 0, `speeding 벌점 ${exv}`); }
    // 취득세
    const hp2 = ri(5, 200) * 1e7, big = pick(['small', 'big']), fst = rnd() < .5, kd2 = pick(['normal', 'small', 'decline']), fh = run('first-home-acq-tax', { price: hp2, big, first: fst, kind: kd2 }).values;
    const rate = hp2 <= 6e8 ? 1 : hp2 > 9e8 ? 3 : Math.round((hp2 / 1e8 * 2 / 3 - 3) * 100) / 100, acq = Math.floor(hp2 * rate / 100 + 1e-6);
    const cutF = fst && hp2 <= 12e8 ? Math.min(acq, kd2 === 'normal' ? 2e6 : 3e6) : 0;
    near(fh.acq, acq, 1, `acq-tax ${hp2}`); near(fh.total, acq - cutF + Math.floor(acq * .1) + (big === 'big' ? Math.floor(hp2 * .002) : 0), 1, `acq-tax total ${hp2}`);
    // 전세가율
    const jp = ri(10, 200) * 1e7, jd = ri(1, 150) * 1e7, jpr = ri(0, 50) * 1e7, jr2 = run('jeonse-ratio-risk', { price: jp, dep: jd, prior: jpr }).values;
    near(jr2.ratio, Math.round((jd + jpr) / jp * 1000) / 10, 0.051, 'jeonse ratio');
    // 중개보수 (시행규칙 별표1, 손으로 다시 적은 표)
    const bt = pick(['sale', 'jeonse', 'wolse']), bp = ri(1, 3000) * 1e6, bdp = ri(0, 1500) * 1e6, bmo = ri(0, 300) * 1e4, bv = rnd() < .5;
    const bf = run('brokerage-fee', { type: bt, price: bp, dep: bdp, mon: bmo, vat: bv });
    let bamt = bt === 'sale' ? bp : bdp + (bt === 'wolse' ? bmo * 100 : 0); if (bt === 'wolse' && bamt < 5e7) bamt = bdp + bmo * 70;
    if (bamt > 0) {
      const bT = bt === 'sale' ? [[5e7, 6, 25e4], [2e8, 5, 8e5], [9e8, 4, 0], [12e8, 5, 0], [15e8, 6, 0], [Infinity, 7, 0]] : [[5e7, 5, 2e5], [1e8, 4, 3e5], [6e8, 3, 0], [12e8, 4, 0], [15e8, 5, 0], [Infinity, 6, 0]];
      const brow = bT.find(t => bamt < t[0]), braw = Math.floor(bamt * brow[1] / 1000), bfee = brow[2] ? Math.min(braw, brow[2]) : braw;
      near(bf.values.fee, bv ? Math.round(bfee * 1.1) : bfee, 0, `brokerage ${bt} ${bamt}`); near(bf.values.amt, bamt, 0, 'brokerage 환산금액');
    } else ok(bf === null, 'brokerage 0원 → 결과 없음');
    // 청약 가점 (주택공급규칙 별표1)
    const zs = rnd() < .25, hy = ri(0, 40) / 2, fm = ri(0, 9), ac = ri(0, 240), spm = pick([0, 0, ri(1, 11), ri(12, 23), ri(24, 200)]);
    const scs = run('subscription-score', { st: zs ? 'zero' : 'none', home: hy, fam: fm, acct: ac, sp: spm }).values;
    const sa = zs ? 0 : Math.min(32, 2 + 2 * Math.floor(hy)), sbb = Math.min(35, 5 + 5 * fm), sown = ac < 6 ? 1 : ac < 12 ? 2 : Math.min(17, 2 + Math.floor(ac / 12));
    const ssp = spm === 0 ? 0 : spm < 12 ? 1 : spm < 24 ? 2 : 3;
    near(scs.total, sa + sbb + Math.min(17, sown + ssp), 0, `subscription home=${hy} fam=${fm} acct=${ac} sp=${spm} zero=${zs}`);
    // 전세 vs 월세
    const wj = ri(5, 100) * 1e7, wjl = ri(0, 80) * 1e6 * (wj / 1e8), wjr = ri(0, 800) / 100, wwd = ri(0, 50) * 1e6, ww = ri(0, 300) * 1e4, wdr = ri(0, 600) / 100, wbase = pick([null, ri(0, 40) / 4]);
    const vw = run('jeonse-vs-wolse', { j: wj, jl: wjl, jr: wjr, wd: wwd, w: ww, dr: wdr, base: wbase === null ? '' : wbase }).values;
    const wown = Math.max(0, wj - wjl);
    near(vw.jm, Math.round(wjl * wjr / 1200 + wown * wdr / 1200), 1, `jeonse-vs-wolse 전세 ${wj}`); near(vw.wm, Math.round(ww + wwd * wdr / 1200), 1, 'jeonse-vs-wolse 월세');
    if (wbase !== null && wj > wwd) { const wcap = Math.min(10, wbase + 2); near(vw.cap, wcap, 0.001, `전환율 상한 기준금리 ${wbase}`); near(vw.capRent, Math.floor((wj - wwd) * wcap / 1200), 1, '상한 월세'); }
    // 전세대출 이자
    const la = ri(1, 50) * 1e7, lr = ri(0, 900) / 100, ln = ri(1, 120), lc = run('jeonse-loan-interest', { amt: la, rate: lr, months: ln, cmp: 2 }).values;
    near(lc.monthly, Math.round(la * lr / 1200), 1, 'loan monthly'); near(lc.total, Math.round(la * lr / 1200 * ln), 1, `loan total ${ln}개월`);
    // 실제 주거비
    const hr = [ri(0, 150), ri(0, 30), ri(0, 30), ri(0, 100), ri(0, 30)].map(x => x * 1e4), hd = ri(0, 100) * 1e6, hdr = ri(0, 60) / 10;
    const rh = run('real-housing-cost', { rent: hr[0], mt: hr[1], util: hr[2], loan: hr[3], move: hr[4], dep: hd, dr: hdr });
    const rht = hr.reduce((a, b) => a + b, 0) + hd * hdr / 1200; if (rht > 0) near(rh.values.total, Math.round(rht), 1, 'real-housing-cost'); else ok(rh === null, 'real-housing 0 → null');
    // 내신
    const n = ri(1, 500), rk = ri(1, n), ti = ri(1, Math.min(10, n - rk + 1)), sg = run('school-grade', { rank: rk, n, ties: ti }).values, p = (rk + (ti - 1) / 2) / n * 100;
    const g9 = [4, 11, 23, 40, 60, 77, 89, 96].findIndex(c => p <= c + 1e-9), g5 = [10, 34, 66, 90].findIndex(c => p <= c + 1e-9);
    near(sg.g9, g9 < 0 ? 9 : g9 + 1, 0, `school-grade 9 r=${rk}/${n}`); near(sg.g5, g5 < 0 ? 5 : g5 + 1, 0, 'school-grade 5');
    // 소집해제
    const ss2 = rdate(2024, 2026), xt = ri(0, 30), sd2 = run('social-service-date', { start: ss2, extra: xt, now: ss2 }).values;
    ok(sd2.end === iso(addD(civilEnd(ss2, 21), xt)), `social-service ${ss2}+${xt}: ${sd2.end}`);
    // 알바 실업급여
    const am2 = ri(1, 18), adays = ri(1, 6), ahrs = ri(1, 60), why = pick(['end', 'fire', 'just', 'self']), au = run('alba-unemployment-check', { months: am2, days: String(adays), hours: ahrs, why }).values;
    const unit = Math.round(am2 * WPM * (adays + (ahrs >= 15 ? 1 : 0)));
    near(au.unit, unit, 0, 'alba-unemployment unit'); ok(au.ok === (unit >= 180 && why !== 'self' && (ahrs * WPM >= 60 || am2 >= 3)), 'alba-unemployment 판정');
  }
  // WHO 성장 기준: 공식 표의 중앙값(M)과 비교
  const W = require('../data/who-growth.js');
  const MED = { wfa_boys: { 0: 3.3464, 12: 9.6479, 24: 12.1515, 36: 14.3429 }, wfa_girls: { 0: 3.2322, 12: 8.9481, 24: 11.4775, 36: 13.8503 }, lhfa_boys: { 0: 49.8842, 12: 75.7488, 36: 96.0835 }, lhfa_girls: { 0: 49.1477, 12: 74.0153, 36: 95.0515 } };
  Object.keys(MED).forEach(k => Object.keys(MED[k]).forEach(m => near(W[k][m][1], MED[k][m], 0.0005, `WHO ${k} ${m}개월 중앙값`)));
  ok([86.4153, 85.7153].some(v => Math.abs(W.lhfa_girls[24][1] - v) < 0.001), 'WHO 여아 24개월 키 중앙값');
  ok([87.8161, 87.1161].some(v => Math.abs(W.lhfa_boys[24][1] - v) < 0.001), 'WHO 남아 24개월 키 중앙값');
  for (let k = 0; k < 200; k++) { const sx = pick(['boys', 'girls']), m = ri(0, 36), t = W['wfa_' + sx][m], z = (rnd() - .5) * 6; const x = t[0] ? t[1] * Math.pow(1 + t[0] * t[2] * z, 1 / t[0]) : t[1] * Math.exp(t[2] * z);
    const r2 = run('baby-growth-percentile', { sex: sx, m, kg: x, cm: NaN }).values; near(r2.wp, Math.round(normCdfRef(z) * 1000) / 10, 0.11, `growth z=${z.toFixed(2)}`); }
  cur.note = `무작위 입력 ${N * 2}세트 + WHO 표 대조`;
});
function normCdfRef(z) { // 수치적분 (계산기의 근사식과 독립)
  let s = 0; const n = 20000, a = -10; const h = (z - a) / n;
  for (let i = 0; i <= n; i++) { const x = a + i * h, f = Math.exp(-x * x / 2); s += (i === 0 || i === n) ? f : (i % 2 ? 4 * f : 2 * f); }
  return s * h / 3 / Math.sqrt(2 * Math.PI);
}

/* ---------- 이상한 입력 ---------- */
const WEIRD_NUM = [NaN, 0, -1, -1e9, 1e15, 0.0001, 1.5, 999999999];
const BAD_TEXT = /NaN|Infinity|undefined|\[object|null(?![가-힣])/;
function sample(f) {
  if (f.type === 'money' || f.type === 'number') return pick(WEIRD_NUM.concat([f.value === '' ? NaN : Number(f.value)]));
  if (f.type === 'check') return rnd() < .5;
  if (f.type === 'year') return pick([2026, 2027]);
  if (f.type === 'date') return pick(['', '2026-02-29', '2024-02-29', '2026-01-31', '2026-12-31', '1990-01-01', '2100-06-15', rdate(2020, 2030)]);
  if (f.type === 'time') return pick(['', '00:00', '23:59', '12:30']);
  if (f.options) return String(pick(f.options)[0]);
  return '';
}
const runOutputs = {}; // 8·10·16단계에서 재사용
round(4, '이상한 입력(빈칸·0·음수·아주 큰 수·윤일)에도 오류·NaN 없음', () => {
  Object.values(SPECS).forEach(s => {
    runOutputs[s.slug] = [];
    for (let k = 0; k < 400; k++) {
      const inp = {}; s.inputs.forEach(f => { if (f.id && f.type !== 'html') inp[f.id] = sample(f); });
      let r, html = '';
      try { r = E.run(s, H, inp); if (r && !r.error) html = E.resultHtml(r); }
      catch (e) { ok(false, `${s.slug} 예외: ${e.message} 입력=${JSON.stringify(inp)}`); continue; }
      ok(true, '');
      if (html) { runOutputs[s.slug].push(html); ok(!BAD_TEXT.test(html.replace(/<[^>]+>/g, ' ')), `${s.slug} 결과에 NaN/undefined: ${JSON.stringify(inp)} → ${html.replace(/<[^>]+>/g, ' ').match(/.{0,40}(NaN|Infinity|undefined|\[object|null).{0,20}/)?.[0]}`); }
    }
  });
  // 기존 7개
  for (let k = 0; k < 300; k++) {
    const g = pick(WEIRD_NUM), h = pick(WEIRD_NUM), w = pick(WEIRD_NUM), d1 = pick(['', '2026-02-29', '2024-02-29', '2026-01-31']), d2 = pick(['', '2026-03-01', '2023-01-01']);
    const results = [C.weeklyHolidayPay({ weeklyHours: h, wage: w }), C.monthlyToHourly({ monthlyPay: g, weeklyHours: h, year: 2026 }), C.netPayCompare({ gross: g, year: pick([2026, 2027]), monthlyHours: h }),
      C.severanceCheck({ startDate: d1, lastWorkDate: d2, avgWeeklyHours: h, last3MonthsPay: g }), C.annualLeaveUnderOneYear({ startDate: d1, refDate: d2, weeklyHours: h, fivePlus: true }),
      C.splitJobCheck([{ weeks: [h, h, w, 0], wage: w }]), C.shiftPay({ start: pick(['', '22:00', '00:00']), end: pick(['', '06:00', '23:59']), breakMin: h, nightBreakMin: h, wage: w, daysPerWeek: h, fivePlus: true })];
    results.forEach((r, i) => ok(!/NaN|Infinity/.test(JSON.stringify(r, (k2, v) => typeof v === 'number' && !isFinite(v) ? 'NaN' : v)), `기존 계산기 #${i} NaN: g=${g} h=${h} w=${w} d=${d1},${d2}`));
  }
});

round(5, '경계값 (법정 기준선 바로 위·아래)', () => {
  near(C.weeklyHolidayPay({ weeklyHours: 14.5, wage: 10320 }).weeklyPay, 0, 0, '주 14.5시간 → 주휴 0');
  near(C.weeklyHolidayPay({ weeklyHours: 15, wage: 10320 }).weeklyPay, 30960, 0, '주 15시간 → 주휴 3시간');
  near(C.weeklyHolidayPay({ weeklyHours: 45, wage: 10320 }).weeklyPay, 82560, 0, '주 45시간 → 주휴 8시간 상한');
  ok(C.netPayCompare({ gross: 2e6, year: 2026, monthlyHours: 59 }).employee.excluded === true, '월 59시간 → 4대보험 제외');
  ok(C.netPayCompare({ gross: 2e6, year: 2026, monthlyHours: 60 }).employee.excluded === false, '월 60시간 → 적용');
  near(C.netPayCompare({ gross: 799999, year: 2027, monthlyHours: 30 }).employee.employment, 0, 0, '2027 월 79.9만 → 고용보험 0');
  near(C.netPayCompare({ gross: 800000, year: 2027, monthlyHours: 30 }).employee.employment, 8000, 0, '2027 월 80만 → 고용보험 적용');
  ok(C.severanceCheck({ startDate: '2025-03-01', lastWorkDate: '2026-02-27', avgWeeklyHours: 20 }).eligible === false, '퇴직금 1년 하루 전');
  ok(C.severanceCheck({ startDate: '2025-03-01', lastWorkDate: '2026-02-28', avgWeeklyHours: 20 }).eligible === true, '퇴직금 딱 1년');
  near(run('simple-vat', { sales: 47999999, rate: '15', buy: 0, card: 0 }).values.tax, 0, 0, '간이 4,800만 미만 면제');
  ok(run('simple-vat', { sales: 48000000, rate: '15', buy: 0, card: 0 }).values.tax > 0, '간이 4,800만 이상 납부');
  ok(/1억 400만/.test(run('simple-vat', { sales: 104000000, rate: '15', buy: 0, card: 0 }).text || ''), '1억 400만 이상 → 일반과세 전환 안내');
  ok(!/1억 400만/.test(run('simple-vat', { sales: 103999999, rate: '15', buy: 0, card: 0 }).text || ''), '1억 400만 미만 → 안내 없음');
  near(run('simple-vat', { year: 2026, sales: 2e9, rate: '15', buy: 0, card: 2e9 }).values.tax, 3e7 - 1e7, 0, '카드 세액공제 1,000만 한도');
  near(run('first-home-acq-tax', { price: 6e8, big: 'small', first: false }).values.acq, 6e6, 0, '취득세 6억 = 1%');
  near(run('first-home-acq-tax', { price: 600000001, big: 'small', first: false }).values.acq, Math.floor(600000001 * 0.01), 1, '취득세 6억 초과 직후 ≈1%');
  near(run('first-home-acq-tax', { price: 9e8, big: 'small', first: false }).values.acq, 27e6, 0, '취득세 9억 = 3%');
  near(run('first-home-acq-tax', { price: 12e8, big: 'small', first: true }).values.total, 36e6 - 2e6 + 3.6e6, 0, '12억 → 생애최초 감면');
  near(run('first-home-acq-tax', { price: 12e8 + 1, big: 'small', first: true }).values.total, Math.floor((12e8 + 1) * .03) + Math.floor(Math.floor((12e8 + 1) * .03) * .1), 1, '12억 초과 → 감면 없음');
  near(run('daily-worker-tax', { pay: 150000 }).values.tax, 0, 0, '일당 15만 → 0');
  near(run('daily-worker-tax', { pay: 187037, paid: 'daily' }).values.tax, 0, 0, '일 세액 999원 → 소액부징수');
  near(run('daily-worker-tax', { pay: 187038, paid: 'daily' }).values.tax, 1000, 0, '일 세액 1,000원 → 징수');
  near(run('lecture-fee-tax', { fee: 125000 }).values.otherTax, 0, 0, '강사료 12.5만 → 과세최저한');
  ok(run('lecture-fee-tax', { fee: 125010 }).values.otherTax > 0, '강사료 12.5만 초과 → 원천징수');
  near(run('yellow-umbrella-tax', { inc: 4e7, other: 0, pay: 9e6 }).values.ded, 6e6, 0, '노란우산 4천만 → 600만');
  near(run('yellow-umbrella-tax', { inc: 40000001, other: 0, pay: 9e6 }).values.ded, 4e6, 0, '노란우산 4천만 초과 → 400만');
  near(run('yellow-umbrella-tax', { inc: 1e8 + 1, other: 0, pay: 9e6 }).values.ded, 2e6, 0, '노란우산 1억 초과 → 200만');
  near(run('card-fee', { annual: 3e8, month: 1e6, check: 0 }).values.fee, 4000, 0, '카드 3억 이하 0.4%');
  near(run('card-fee', { annual: 3e8 + 1, month: 1e6, check: 0 }).values.fee, 10000, 0, '카드 3억 초과 1.0%');
  near(run('unemployment-benefit', { year: 2026, pay: 1e8, dh: 8, yrs: '1' }).values.daily, 68100, 0, '실업급여 상한');
  near(run('unemployment-benefit', { year: 2026, pay: 1e5, dh: 8, yrs: '1' }).values.daily, 66048, 0, '실업급여 하한 (8시간)');
  near(run('unemployment-benefit', { year: 2027, pay: 1e8, dh: 8, yrs: '1' }).values.daily, 68480, 0, '2027 하한이 상한보다 크면 하한');
  near(run('speeding-fine', { limit: 100, speed: 120 }).values.fine, 40000, 0, '과속 20km 이하');
  near(run('speeding-fine', { limit: 100, speed: 121 }).values.fine, 70000, 0, '과속 20km 초과');
  near(run('speeding-fine', { limit: 30, speed: 90, school: true }).values.fine, 130000, 0, '스쿨존 60km 이하');
  near(run('speeding-fine', { limit: 30, speed: 91, school: true }).values.fine, 160000, 0, '스쿨존 60km 초과');
  near(run('school-grade', { rank: 4, n: 100, ties: 1 }).values.g9, 1, 0, '석차 4% → 1등급');
  near(run('school-grade', { rank: 5, n: 100, ties: 1 }).values.g9, 2, 0, '석차 5% → 2등급');
  near(run('school-grade', { rank: 10, n: 100, ties: 1 }).values.g5, 1, 0, '5등급제 10% → 1등급');
  near(run('school-grade', { rank: 11, n: 100, ties: 1 }).values.g5, 2, 0, '5등급제 11% → 2등급');
  ok(run('probation-pay', { contract: 'long', job: 'other', month: 3 }).values.can === true, '수습 3개월째 감액 가능');
  ok(run('probation-pay', { contract: 'long', job: 'other', month: 4 }).values.can === false, '수습 4개월째 감액 불가');
  near(run('car-tax-prepay', { year: 2026, kind: 'gas', cc: 1000, reg: 2026, mon: '1' }).values.annual, 104000, 0, '1000cc = cc당 80원');
  near(run('car-tax-prepay', { year: 2026, kind: 'gas', cc: 1001, reg: 2026, mon: '1' }).values.annual, f10(1001 * 140) + f10(f10(1001 * 140) * .3), 0, '1001cc = cc당 140원');
  near(run('car-tax-prepay', { year: 2026, kind: 'gas', cc: 2000, reg: 2014, mon: '1' }).values.annual, 260000, 0, '차령 13년 → 50% 상한');
  near(run('car-tax-prepay', { year: 2026, kind: 'gas', cc: 2000, reg: 2025, mon: '1' }).values.annual, 520000, 0, '차령 2년 → 경감 없음');
  near(run('parental-leave-pay', { wage: 5e5, months: 1 }).values.m1, 7e5, 0, '육아휴직 하한 70만');
  const bk = (t, a, b) => run('brokerage-fee', Object.assign({ type: t, vat: false }, a)).values[b || 'fee'];
  near(bk('sale', { price: 41666666 }), 249999, 0, '매매 0.6% 한도 직전'); near(bk('sale', { price: 49999999 }), 25e4, 0, '매매 5천만 미만 한도 25만'); near(bk('sale', { price: 5e7 }), 25e4, 0, '매매 5천만 0.5%');
  near(bk('sale', { price: 2e8 - 1 }), 8e5, 0, '매매 2억 미만 한도 80만'); near(bk('sale', { price: 2e8 }), 8e5, 0, '매매 2억 0.4%');
  near(bk('sale', { price: 9e8 - 1e4 }), Math.floor((9e8 - 1e4) * .004), 0, '매매 9억 미만 0.4%'); near(bk('sale', { price: 9e8 }), 45e5, 0, '매매 9억 0.5%');
  near(bk('sale', { price: 12e8 }), 72e5, 0, '매매 12억 0.6%'); near(bk('sale', { price: 15e8 }), 105e5, 0, '매매 15억 0.7%');
  near(bk('jeonse', { dep: 1e8 - 1e4 }), 3e5, 0, '임대 1억 미만 한도 30만'); near(bk('jeonse', { dep: 1e8 }), 3e5, 0, '임대 1억 0.3%');
  near(bk('jeonse', { dep: 6e8 }), 24e5, 0, '임대 6억 0.4%'); near(bk('jeonse', { dep: 15e8 }), 9e6, 0, '임대 15억 0.6%');
  near(bk('wolse', { dep: 0, mon: 499999 }, 'amt'), 499999 * 70, 0, '월세 환산 5천 미만 ×70'); near(bk('wolse', { dep: 0, mon: 5e5 }, 'amt'), 5e7, 0, '월세 환산 5천 ×100');
  near(bk('wolse', { dep: 15e6, mon: 5e5 }, 'amt'), 65e6, 0, '월세 1,500만/50만 → 6,500만');
  const sc = (o) => run('subscription-score', Object.assign({ st: 'none', home: 0, fam: 0, acct: 0, sp: 0 }, o)).values;
  near(sc({ home: 0.99 }).a, 2, 0, '무주택 1년 미만 2점'); near(sc({ home: 1 }).a, 4, 0, '무주택 1년 4점'); near(sc({ home: 15 }).a, 32, 0, '무주택 15년 32점'); near(sc({ st: 'zero', home: 15 }).a, 0, 0, '유주택 0점');
  near(sc({ fam: 6 }).b, 35, 0, '부양 6명 35점'); near(sc({ acct: 5 }).c, 1, 0, '통장 6개월 미만 1점'); near(sc({ acct: 6 }).c, 2, 0, '통장 6개월 2점'); near(sc({ acct: 12 }).c, 3, 0, '통장 1년 3점'); near(sc({ acct: 180 }).c, 17, 0, '통장 15년 17점');
  near(sc({ acct: 12, sp: 23 }).c, 5, 0, '배우자 1~2년 2점'); near(sc({ acct: 12, sp: 24 }).c, 6, 0, '배우자 2년 3점'); near(sc({ acct: 168, sp: 24 }).c, 17, 0, '합산 17점 상한');
  near(run('jeonse-vs-wolse', { j: 2e8, jl: 0, jr: 0, wd: 0, w: 5e5, dr: 0, base: 8 }).values.cap, 10, 0, '전환율 상한 10% 캡'); near(run('jeonse-vs-wolse', { j: 2e8, jl: 0, jr: 0, wd: 0, w: 5e5, dr: 0, base: 2.5 }).values.cap, 4.5, 0, '기준금리 2.5 → 4.5%');
  near(run('alba-unemployment-check', { months: 18, days: '1', hours: 4, why: 'end' }).values.unit, Math.round(18 * WPM), 0, '주 15시간 미만 주휴 없음');
});

round(6, '단조성 (입력이 커지면 결과가 줄지 않아야 함)', () => {
  const mono = (slug, key, field, fixed, vals) => { let prev = -Infinity; vals.forEach(x => { const rr = run(slug, Object.assign({}, fixed, { [field]: x })); if (!rr || !rr.values) return; const v = rr.values[key]; ok(v >= prev - 1e-9, `${slug}: ${field}=${x} 에서 ${key} 감소 (${prev} → ${v})`); prev = v; }); };
  const steps = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
  mono('first-home-acq-tax', 'total', 'price', { big: 'small', first: false }, steps(1e8, 20e8, 400));
  mono('first-home-acq-tax', 'total', 'price', { big: 'small', first: true }, steps(1e8, 11.9e8, 300));
  mono('unemployment-benefit', 'total', 'pay', { dh: 8, yrs: '2' }, steps(5e5, 1e7, 200));
  mono('parental-leave-pay', 'total', 'wage', { months: 12 }, steps(3e5, 8e6, 200));
  mono('maternity-leave-pay', 'total', 'wage', { kind: 'preemie' }, steps(3e5, 8e6, 200));
  mono('employee-cost', 'total', 'pay', { ia: 1.47, sev: true }, steps(3e5, 1e7, 200));
  mono('card-fee', 'fee', 'month', { annual: 2e8, check: 30 }, steps(0, 5e7, 100));
  mono('daily-worker-tax', 'tax', 'pay', { paid: 'daily' }, steps(1e5, 1e6, 300));
  mono('freelancer-tax-refund', 'det', 'income', { exp: 64.1, people: 1 }, steps(1e6, 2e8, 300));
  mono('njob-health-insurance', 'monthly', 'biz', {}, steps(0, 2e8, 200));
  mono('car-tax-prepay', 'annual', 'cc', { kind: 'gas', reg: 2026, mon: '1' }, steps(500, 5000, 300));
  mono('simple-vat', 'tax', 'sales', { rate: '20', buy: 0, card: 0 }, steps(4.8e7, 1.04e8, 100));
  mono('yellow-umbrella-tax', 'save', 'pay', { inc: 3e7, other: 15e5 }, steps(0, 1e7, 100));
  mono('soldier-savings', 'total', 'm', { n: 18, rate: 5 }, steps(1e4, 55e4, 60));
  mono('jeonse-ratio-risk', 'ratio', 'dep', { price: 3e8, prior: 0 }, steps(0, 4e8, 100));
  mono('brokerage-fee', 'fee', 'dep', { type: 'jeonse', vat: false }, steps(1e6, 2e9, 600)); mono('brokerage-fee', 'amt', 'mon', { type: 'wolse', dep: 1e7, vat: false }, steps(0, 3e6, 300));
  mono('subscription-score', 'total', 'acct', { st: 'none', home: 3, fam: 2, sp: 30 }, steps(0, 240, 241)); mono('subscription-score', 'total', 'home', { st: 'none', fam: 2, acct: 60 }, steps(0, 20, 81));
  mono('jeonse-loan-interest', 'total', 'rate', { amt: 1e8, months: 24 }, steps(0, 10, 101)); mono('real-housing-cost', 'total', 'rent', { dep: 1e7, dr: 3 }, steps(0, 2e6, 101));
  mono('speeding-fine', 'fine', 'speed', { limit: 50, school: true }, steps(51, 200, 150));
  // 주휴: 시간이 늘면 줄지 않음
  let p = -1; for (let h = 0; h <= 60; h += 0.5) { const v = C.weeklyHolidayPay({ weeklyHours: h, wage: 10320 }).weeklyPay; ok(v >= p, `주휴 h=${h} 감소`); p = v; }
});

/* ---------- 빌드 결과 읽기 ---------- */
const pageText = {};
HTML.forEach(f => { pageText[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });
const strip = h => h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&amp;/g, ' ').replace(/\s+/g, ' ');

round(7, '설명글·FAQ 숫자가 기준 숫자와 일치', () => {
  const all = Object.keys(pageText).map(f => [f, strip(pageText[f])]);
  // 낡거나 틀린 숫자가 남아 있으면 안 됨
  const STALE = [['9,860원', '2024년 최저시급'], ['10,030원', '2025년 최저시급'], ['1577-0100', '틀린 소상공인 콜센터 번호'], ['총급여 7,000만', '노란우산 법인대표 옛 기준'], ['3.545%', '2025년 건보료율'], ['12.95%', '2025년 장기요양'], ['66,000원', '2025년 실업급여 상한'], ['월 5만~100만', '노란우산 옛 납입 안내'], ['수습 시작 후 3개월 이내라면 해고예고', '2019년 개정 전 해고예고 예외']];
  all.forEach(([f, t]) => STALE.forEach(([s, why]) => ok(!t.includes(s), `${f}: '${s}' (${why})`)));
  const has = (f, s, why) => ok(strip(pageText[f] || '').includes(s), `${f}: '${s}' 없음 (${why})`);
  has('index.html', '10,320원', '2026 최저시급'); has('index.html', '10,700원', '2027 최저시급');
  has('unemployment-benefit.html', '68,100원', '실업급여 상한'); has('unemployment-benefit.html', '66,048원', '2026 하한(8시간)');
  has('glp1-schedule-cost.html', '0.25mg', '위고비 시작 용량'); has('glp1-schedule-cost.html', '15mg', '마운자로 최대'); has('glp1-schedule-cost.html', '의사가 정해요', '처방 안내');
  has('maternity-leave-pay.html', '2,200,000원', '출산휴가 급여 상한'); has('maternity-leave-pay.html', '1,684,210원', '배우자 출산휴가 상한');
  has('parental-leave-pay.html', '2,500,000원', '육아휴직 1~3개월 상한'); has('parental-leave-pay.html', '1,600,000원', '7개월~ 상한');
  has('card-fee.html', '0.4%', '영세 신용'); ok(!strip(pageText['speeding-fine.html']).includes('120점'), 'speeding-fine: 미확인 스쿨존 벌점(120점) 표시'); has('card-fee.html', '1.45%', '30억 이하 신용');
  has('yellow-umbrella-tax.html', '6,000,000원', '4천만 이하 한도');
  has('child-benefit-total.html', '3,080만 원', '예시 총액');
  has('speeding-fine.html', '16만 원', '스쿨존 60km 초과 과태료');
  has('tax-vs-insurance.html', '월 보수 80만 원 이상', '2027 고용보험 기준');
  has('daily-worker-tax.html', '2.7%', '일용직 실효세율');
  has('first-home-acq-tax.html', '최대 300만 원', '소형·인구감소지역 감면');
  has('simple-vat.html', '2026년 매출까지 특례', '카드 세액공제 특례 기한');
  has('brokerage-fee.html', '2021년 10월 19일', '중개보수 개정 시행일'); has('brokerage-fee.html', '시·도 조례', '조례 안내');
  has('subscription-score.html', '2024년 3월 25일', '배우자 통장 합산 시행일'); has('subscription-score.html', '2년 이상 3점', '배우자 통장 점수');
  has('jeonse-vs-wolse.html', '한국은행 기준금리 + 2%p', '전환율 상한'); has('jeonse-vs-wolse.html', '연 10%', '전환율 상한 10%');
  ok(!strip(pageText['jeonse-vs-wolse.html']).includes('연 2%대'), 'jeonse-vs-wolse: 확인 안 된 정책대출 금리 표시');
  // 설명글의 예시 숫자를 계산기로 다시 계산
  const ex = [['freelancer-tax-refund', { income: 2e7, exp: 64.1, people: 1 }, 'refund', 362120, '약 36만 원 환급'], ['parental-leave-pay', { wage: 3e6, months: 12, six: 'n' }, 'total', 23.1e6, '2,310만 원'],
    ['dual-parental-leave', { wa: 3e6, ma: 6, wb: 4e6, mb: 6 }, 'six', 36.5e6, '3,650만 원'], ['maternity-leave-pay', { wage: 3e6, kind: 'one' }, 'total', 8.2e6, '820만 원'], ['maternity-leave-pay', { wage: 2e6, kind: 'one' }, 'total', 6e6, '600만 원'], ['first-home-acq-tax', { price: 5e8, big: 'small', first: true }, 'total', 3.5e6, '350만 원'],
    ['card-fee', { annual: 2e8, month: 1.5e7, check: 30 }, 'fee', 48750, '48,750원'], ['simple-vat', { sales: 6e7, rate: '15', buy: 3e7, card: 5e7 }, 'tax', 1e5, '10만 원'],
    ['yellow-umbrella-tax', { inc: 3e7, other: 15e5, pay: 3e6 }, 'save', 495000, '49.5만 원'], ['employee-cost', { pay: 2.5e6, ia: 1.47, sev: true }, 'total', 2994253, '299만 원'],
    ['njob-health-insurance', { biz: 3e7 }, 'monthly', 67780, '6.8만 원'], ['child-benefit-total', { order: '1', age: '9', region: 'metro' }, 'total', 30.8e6, '3,080만 원'],
    ['child-benefit-total', { order: '1', age: '9', region: 'nonmetro' }, 'total', 31.34e6, '3,134만 원'], ['daycare-vs-home', { m: 6, extra: 50000 }, 'care', 366000, '36.6만 원'],
    ['lecture-fee-tax', { fee: 3e5 }, 'otherTax', 26400, '26,400원'], ['daily-worker-tax', { pay: 2e5 }, 'tax', 1350, '1,350원'],
    ['brokerage-fee', { type: 'wolse', dep: 1e7, mon: 5e5 }, 'fee', 24e4, '24만 원'], ['brokerage-fee', { type: 'sale', price: 5e8 }, 'fee', 2e6, '200만 원'], ['brokerage-fee', { type: 'jeonse', dep: 3e8 }, 'fee', 9e5, '90만 원'],
    ['subscription-score', { st: 'none', home: 5, fam: 3, acct: 60 }, 'total', 39, '39점'], ['jeonse-vs-wolse', { j: 2e8, jl: 1.6e8, jr: 4, wd: 1e7, w: 7e5, dr: 3 }, 'jm', 633333, '63.3만'],
    ['jeonse-loan-interest', { amt: 1.5e8, rate: 3.5, months: 24 }, 'monthly', 437500, '437,500원'], ['real-housing-cost', { rent: 5e5, mt: 1e5, util: 8e4, loan: 0, dep: 1e7, dr: 3, move: 6e4 }, 'total', 765000, '76.5만 원']];
  ex.forEach(([slug, inp, key, val, txt]) => { near(run(slug, inp).values[key], val, 0.5, `${slug} 설명글 예시`); has(slug + '.html', txt, '설명글 예시 문구'); });
});

round(8, '내부 링크 (정적 HTML + 계산 결과 안의 링크)', () => {
  const exists = new Set(HTML);
  Object.keys(pageText).forEach(f => (pageText[f].match(/href="([^"#:]+\.html)(#[^"]*)?"/g) || []).forEach(m => { const t = m.slice(6).split(/[#"]/)[0]; ok(exists.has(t), `${f} → ${t} 없음`); }));
  Object.keys(runOutputs).forEach(slug => { const seen = new Set(); runOutputs[slug].forEach(h => (h.match(/href="([^"#:]+\.html)/g) || []).forEach(m => seen.add(m.slice(6)))); seen.forEach(t => ok(exists.has(t), `${slug} 계산 결과 → ${t} 없음`)); });
  // 각 페이지의 #id 앵커
  Object.keys(pageText).forEach(f => (pageText[f].match(/href="(?:index\.html)?#([a-z0-9-]+)"/g) || []).forEach(m => { const id = m.match(/#([a-z0-9-]+)/)[1]; const target = m.includes('index.html') ? pageText['index.html'] : pageText[f]; ok(target.includes(`id="${id}"`), `${f} → #${id} 없음`); }));
});

round(9, 'HTML 구조 (주석·JSON-LD·h1·title·설명·canonical·OG·id 중복)', () => {
  Object.keys(pageText).forEach(f => {
    const h = pageText[f], slug = f.replace('.html', '');
    ok((h.match(/<!--/g) || []).length === (h.match(/-->/g) || []).length, `${f} 주석 열기/닫기 수 다름`);
    (h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g) || []).forEach(j => { try { JSON.parse(j.replace(/^<script[^>]*>|<\/script>$/g, '')); ok(true, ''); } catch (e) { ok(false, `${f} JSON-LD 오류`); } });
    ok((h.match(/<h1[\s>]/g) || []).length === 1, `${f} h1 이 1개가 아님`);
    const title = (h.match(/<title>([^<]*)<\/title>/) || [])[1] || '', desc = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
    ok(title.length >= 10 && title.length <= 90, `${f} title 길이 ${title.length}`);
    ok(f === '404.html' || (desc.length >= 40 && desc.length <= 200), `${f} description 길이 ${desc.length}`);
    ok(/<html lang="ko">/.test(h), `${f} lang=ko 없음`); ok(/name="viewport"/.test(h), `${f} viewport 없음`);
    if (f !== '404.html') { ok(h.includes(`<link rel="canonical" href="${SITE_URL}/${slug === 'index' ? '' : slug}">`), `${f} canonical 이상`); ok(/property="og:title"/.test(h) && /property="og:image"/.test(h), `${f} OG 없음`); }
    else ok(/name="robots" content="noindex"/.test(h), '404 noindex 없음');
    const ids = (h.match(/\sid="([^"]+)"/g) || []).map(x => x.slice(5, -1)); ok(ids.length === new Set(ids).size, `${f} id 중복: ${ids.filter((x, i) => ids.indexOf(x) !== i).join(',')}`);
    if (PUBLISH.includes(slug)) { ok(/참고용/.test(h) && /법적 효력이 없/.test(h), `${f} 안내문(참고용·법적 효력 없음) 없음`); ok(/FAQPage/.test(h), `${f} FAQ JSON-LD 없음`); ok(/<section class="faq">/.test(h), `${f} FAQ 없음`); ok(/class="ad-slot"/.test(h), `${f} 광고 자리 없음`); }
    ok(!/<a [^>]*href=""/.test(h), `${f} 빈 링크`);
  });
});

round(10, '사이트맵·공개 목록 일치, 비공개 계산기 노출 없음', () => {
  const sm = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8'), locs = [...sm.matchAll(new RegExp('<loc>' + SITE_RE + '/([^<]*)</loc>', 'g'))].map(m => m[1] || 'index');
  const expectPages = new Set(HTML.filter(f => f !== '404.html').map(f => f.replace('.html', '')));
  ok(locs.length === expectPages.size, `사이트맵 ${locs.length}개 / 페이지 ${expectPages.size}개`);
  locs.forEach(l => ok(expectPages.has(l), `사이트맵에 있는데 파일 없음: ${l}`));
  PUBLISH.forEach(s => ok(HTML.includes(s + '.html'), `공개 계산기 페이지 없음: ${s}`) && ok(locs.includes(s), `사이트맵에 없음: ${s}`));
  UNPUBLISHED.forEach(s => { ok(!HTML.includes(s + '.html'), `비공개인데 페이지 있음: ${s}`); Object.keys(pageText).forEach(f => ok(!pageText[f].includes(`href="${s}.html"`), `${f} 가 비공개 ${s} 로 링크`)); });
  const idx = strip(pageText['index.html']); ok(idx.includes(`계산기 ${PUBLISH.length}개`), `메인 계산기 개수가 ${PUBLISH.length}개가 아님`);
  ok(new RegExp('Sitemap: ' + SITE_RE + '/sitemap\\.xml').test(fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8')), 'robots.txt 사이트맵 줄');
  ['wedding', 'pet'].forEach(c => ok(!HTML.includes(c + '-calculators.html'), `빈 분야 페이지 남음: ${c}`)); ok(HTML.includes('life-calculators.html'), '건강·생활 분야 페이지 없음');
});

/* ---------- 브라우저 (11~14단계) ---------- */
let pw = null; if (!process.env.NO_BROWSER) { try { pw = require('playwright'); } catch (e) { /* 없음 */ } }
const browserRounds = async () => {
  if (!pw) { [11, 12, 13, 14].forEach(n => round(n, '브라우저 검사', () => { cur.note = '건너뜀: Playwright 없음'; })); return; }
  const b = await pw.chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 740 } });
  const res = {};
  for (const f of HTML) {
    const p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    p.on('requestfailed', r => { if (r.url().startsWith('file:')) errs.push('파일 없음: ' + r.url()); });
    await p.goto('file://' + path.join(ROOT, f)); await p.waitForTimeout(120);
    const info = await p.evaluate(() => {
      const out = document.getElementById('out'), form = document.getElementById('f');
      const unlabeled = [...document.querySelectorAll('input, select, textarea')].filter(el => el.type !== 'hidden' && !(el.id && document.querySelector(`label[for="${el.id}"]`)) && !el.closest('label') && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby') && !(el.closest('[role="radiogroup"]') && el.closest('[role="radiogroup"]').getAttribute('aria-labelledby'))).map(el => el.id || el.name);
      const wide = [...document.querySelectorAll('body *')].filter(el => { const r = el.getBoundingClientRect(); return r.right > document.documentElement.clientWidth + 1 && getComputedStyle(el).position !== 'fixed' && !el.closest('.table-scroll'); }).map(el => el.tagName + '.' + el.className).slice(0, 3);
      return { hasForm: !!form, outText: out ? out.innerText : null, scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth, unlabeled, wide, body: document.body.innerText };
    });
    // 12단계: 값을 바꾸면 결과가 바뀌고, 모두 지워도 오류가 없어야
    let changed = null, clearedOk = true, clearedText = '';
    if (info.hasForm) {
      const before = info.outText;
      const nums = await p.$$('#f input[type="number"]:not([hidden]), #f input[inputmode="numeric"], #f input[inputmode="decimal"]');
      // 보이는 숫자칸을 하나씩 바꿔 보며 결과가 바뀌는지 확인 (값에 따라 결과가 같을 수 있어 최대 4칸까지)
      let tried = 0; changed = null;
      for (const n of nums) { if (tried >= 4 || changed) break; if (!(await n.isVisible())) continue; tried++;
        const old = await n.inputValue(); await n.fill(''); await n.type('987654'); await p.waitForTimeout(60);
        const after = await p.$eval('#out', o => o.innerText).catch(() => ''); changed = after !== before; await n.fill(old); await n.dispatchEvent('input'); await p.waitForTimeout(30); }
      for (const n of await p.$$('#f input:not([type="radio"]):not([type="checkbox"])')) { if (await n.isVisible()) { await n.fill('').catch(() => {}); await n.dispatchEvent('input').catch(() => {}); } }
      await p.waitForTimeout(80); clearedText = await p.evaluate(() => document.body.innerText);
      clearedOk = !errs.length;
    }
    res[f] = { errs, info, changed, clearedOk, clearedText };
    await p.close();
  }
  // 메인 화면 계산기 검색: 검색어마다 보이는 계산기 이름을 모음
  const search = {};
  { const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto('file://' + path.join(ROOT, 'index.html')); await p.waitForTimeout(120);
    const total = await p.$$eval('.cat-section li[data-k]', els => els.length);
    for (const q of ['주휴', '주휴 수당', '복비', '병사 월급', '월급 병사', '3.3', 'ㅋㅋ없는말', '']) {
      await p.fill('#q', q); await p.dispatchEvent('#q', 'input'); await p.waitForTimeout(30);
      search[q] = await p.evaluate(() => ({ names: [...document.querySelectorAll('.cat-section li[data-k]')].filter(li => li.offsetParent).map(li => li.querySelector('.t').textContent),
        status: document.getElementById('q-status').hidden ? '' : document.getElementById('q-status').textContent, gridShown: !!document.getElementById('list').offsetParent,
        scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth })); }
    search._total = total; search._errs = errs; await p.close(); }
  await b.close();
  round(11, '브라우저: 오류 없이 열리고 결과가 나옴 (모바일 360px)', () => {
    // 메인 계산기 검색
    const s = search, all = s[''].names.length;
    ok(!s._errs.length, `메인 검색 오류: ${s._errs.join(' | ')}`);
    ok(all === s._total && s[''].gridShown && !s[''].status, '검색어를 지우면 계산기 전체와 분야 칸이 다시 보여야 함');
    ok(s['주휴'].names.length >= 2 && s['주휴'].names.length < all, `"주휴" 검색 결과 이상: ${s['주휴'].names.join(',')}`);
    ok(s['주휴 수당'].names.some(n => n === '주휴수당 계산기'), '"주휴 수당"(띄어쓰기)으로 주휴수당 계산기를 못 찾음');
    ok(s['복비'].names.some(n => /중개보수|복비/.test(n)), '"복비"로 중개보수 계산기를 못 찾음');
    ok(s['병사 월급'].names.length >= 1 && s['월급 병사'].names.length === s['병사 월급'].names.length, '"병사 월급"/"월급 병사" 결과가 다름');
    ok(s['3.3'].names.length >= 1, '"3.3" 검색 결과 없음');
    ok(s['ㅋㅋ없는말'].names.length === 0 && /없어요/.test(s['ㅋㅋ없는말'].status) && !s['ㅋㅋ없는말'].gridShown, '없는 검색어일 때 안내 문구가 안 나옴');
    ok(/주휴/.test(s['주휴'].status) && !s['주휴'].gridShown, '검색 중 개수 안내/분야 칸 숨김 이상');
    ok(Object.keys(s).filter(k => !k.startsWith('_')).every(k => s[k].scrollW <= s[k].clientW), '검색 중 가로 넘침');
    HTML.forEach(f => { const r = res[f]; ok(!r.errs.length, `${f} 콘솔 오류: ${r.errs.join(' | ').slice(0, 200)}`); if (r.info.hasForm) ok(r.info.outText && r.info.outText.trim().length > 3, `${f} 기본값으로 결과가 안 나옴`); ok(!r.info.body.includes('-->'), `${f} 주석이 화면에 보임`); });
  });
  round(12, '브라우저: 입력을 바꾸면 즉시 다시 계산, 모두 지워도 오류 없음', () => {
    HTML.forEach(f => { const r = res[f]; if (!r.info.hasForm) return; if (r.changed !== null) ok(r.changed, `${f} 값을 바꿔도 결과가 그대로`); ok(r.clearedOk, `${f} 빈칸일 때 오류`); ok(!BAD_TEXT.test(r.clearedText), `${f} 빈칸일 때 NaN/undefined 표시`); });
  });
  round(13, '브라우저: 360px 화면에서 가로 넘침 없음', () => {
    HTML.forEach(f => { const r = res[f]; ok(r.info.scrollW <= r.info.clientW, `${f} 가로 스크롤 생김 (${r.info.scrollW}px): ${r.info.wide.join(', ')}`); });
  });
  round(14, '브라우저: 모든 입력칸에 이름표(label)', () => {
    HTML.forEach(f => ok(!res[f].info.unlabeled.length, `${f} 이름표 없는 입력칸: ${res[f].info.unlabeled.join(',')}`));
  });
};

const tailRounds = () => {
  round(15, '출처 링크 형식과 접속', () => {
    const urls = R.sources.map(s => s.url);
    urls.forEach(u => ok(/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\/\S+$/.test(u), `출처 주소 형식 이상: ${u}`));
    ok(new Set(urls).size === urls.length, '출처 주소 중복');
    let reach = 0, blocked = 0;
    urls.forEach(u => { try { const code = execFileSync('curl', ['-s', '-o', '/dev/null', '-w', '%{http_code}', '-m', '8', '-L', encodeURI(u)], { encoding: 'utf8' }); if (/^[23]/.test(code)) reach++; else blocked++; } catch (e) { blocked++; } });
    cur.note = `출처 ${urls.length}개 · 이 검사 환경에서 접속 확인 ${reach}개 / 접속 불가(네트워크 제한) ${blocked}개`;
  });
  round(16, '화면 글자에 NaN·undefined·null·[object 없음 (모든 페이지 + 계산 결과)', () => {
    Object.keys(pageText).forEach(f => { const t = strip(pageText[f]); ok(!BAD_TEXT.test(t), `${f}: ${(t.match(/.{0,30}(NaN|Infinity|undefined|\[object|null).{0,20}/) || [''])[0]}`); });
    Object.values(SPECS).forEach(s => { const a = strip(s.article(H) + s.faqs.map(x => x.q + x.a).join(' ')); ok(!BAD_TEXT.test(a), `${s.slug} 설명글에 이상한 글자`); });
  });
  round(17, '개인정보·옛 이름·자리표시 실수 없음', () => {
    const SITE_EMAIL = 'kkokcalc@gmail.com'; // 공개해도 되는 유일한 이메일 (사이트 전용, 운영자가 정함 2026-12)
    const files = HTML.concat(['sitemap.xml', 'robots.txt', 'GUIDE.md', 'data/rates.js', 'js/ui.js', 'js/engine.js', 'js/helpers.js', 'js/calc-core.js', 'tools/build-pages.js'], fs.readdirSync(path.join(ROOT, 'js/calcs')).map(f => 'js/calcs/' + f));
    files.forEach(f => { const t = fs.readFileSync(path.join(ROOT, f), 'utf8');
      ok(!/serveone|hcw\d|@[a-z0-9-]+\.co\.kr/i.test(t), `${f}: 개인 이메일/회사 도메인`);
      const emails = (t.replace(/@context|@type|@media|@import|@keyframes/g, '').match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/g) || []);
      emails.forEach(e => ok(e === SITE_EMAIL || /@example\.com$/.test(e), `${f}: 허용하지 않은 이메일 주소 ${e}`));
      if (f.endsWith('.html')) { ok(!/알바생 계산기 모음/.test(t), `${f}: 옛 사이트 이름`); ok(!/TODO|lorem|\$\{/.test(t), `${f}: TODO/템플릿 문자열`); } });
    ok(strip(pageText['contact.html']).includes(SITE_EMAIL), '문의 페이지에 사이트 전용 이메일');
    ok(!/contact@example\.com/.test(pageText['contact.html']), '문의 페이지에 자리표시 이메일이 남아 있음');
  });
  round(18, '날짜 경계 (말일·윤년·연말)', () => {
    const starts = ['2024-01-31', '2024-02-29', '2025-02-28', '2025-03-31', '2025-08-31', '2025-12-31', '2026-01-01', '2026-01-31', '2027-11-30'];
    starts.forEach(s => {
      ok(run('social-service-date', { start: s, extra: 0, now: s }).values.end === iso(civilEnd(s, 21)), `소집해제 ${s}`);
      ok(C.severanceCheck({ startDate: s, lastWorkDate: iso(civilEnd(s, 12)), avgWeeklyHours: 20 }).eligible === true, `퇴직금 ${s} 1년 마지막날`);
      ok(C.severanceCheck({ startDate: s, lastWorkDate: iso(addD(civilEnd(s, 12), -1)), avgWeeklyHours: 20 }).eligible === false, `퇴직금 ${s} 하루 모자람`);
      const al = C.annualLeaveUnderOneYear({ startDate: s, refDate: iso(addD(civilEnd(s, 1), 1)), weeklyHours: 40, fivePlus: true }); ok(al.days === 1, `연차 ${s} 첫 발생일`);
      const al0 = C.annualLeaveUnderOneYear({ startDate: s, refDate: iso(civilEnd(s, 1)), weeklyHours: 40, fivePlus: true }); ok(al0.days === 0, `연차 ${s} 발생 전날`);
    });
    ok(iso(civilEnd('2024-02-29', 12)) === '2025-02-28', '윤일 시작 1년 → 2025-02-28');
    near(run('car-tax-prepay', { year: 2028, kind: 'gas', cc: 2000, reg: 2028, mon: '1' }).values.disc, f10(520000 * .05 * 335 / 366), 0, '2028 윤년 연납 할인');
    const sp = C.shiftPay({ start: '22:00', end: '06:00', breakMin: 0, nightBreakMin: 0, wage: 10000, daysPerWeek: 5, fivePlus: true }); near(sp.dailyNightMin, 480, 0, '자정 넘는 야간 8시간');
  });
  round(19, '연도 전환 2026 → 2027 (확정 전 숫자는 안내 표시)', () => {
    Object.values(SPECS).filter(s => s.inputs.some(f => f.type === 'year')).forEach(s => {
      [2026, 2027].forEach(y => { let r; try { r = E.run(s, H, { year: y }); ok(true, ''); } catch (e) { ok(false, `${s.slug} ${y} 오류`); return; }
        if (!r || r.error) return;
        const html = E.resultHtml(r);
        if (y === 2027 && /employmentWorker|H\.yr\(/.test(s.run.toString()) && R.years[2027].confirmed === false && /employmentWorker|r\.employment|employee/.test(s.run.toString())) ok(html.includes('확정 전'), `${s.slug} 2027 확정 전 안내 없음`);
      });
    });
    ok(/확정 전/.test(E.resultHtml(run('unemployment-benefit', { year: 2027 }))), '실업급여 2027 확정 전 안내');
    ok(/1%, 연 500만/.test(E.resultHtml(run('simple-vat', { year: 2027 }))), '간이과세 2027 카드공제 안내');
    ok(/확정 전/.test(E.resultHtml(run('car-tax-prepay', { year: 2027 }))), '자동차세 2027 할인율 확정 전 안내');
    ok(C.netPayCompare({ gross: 2e6, year: 2027 }).confirmed === false, '3.3% 비교 2027 확정 전 표시');
    near(C.monthlyToHourly({ monthlyPay: 2236300, weeklyHours: 40, year: 2027 }).shortfall, 0, 0, '2027 최저 월급 = 2,236,300원');
    near(C.monthlyToHourly({ monthlyPay: 2156880, weeklyHours: 40, year: 2026 }).shortfall, 0, 0, '2026 최저 월급 = 2,156,880원');
  });
  round(20, '검증한 공식 기준 숫자 고정 확인 (출처 확인값과 rates.js 대조)', () => {
    const y6 = R.years[2026], y7 = R.years[2027], X = R.ext;
    const facts = [
      [y6.minimumWage, 10320, '2026 최저시급 (고용노동부 고시)'], [y7.minimumWage, 10700, '2027 최저시급 (고용노동부 고시)'],
      [y6.minimumWageMonthly, 10320 * 209, '2026 최저 월급 209시간'], [y7.minimumWageMonthly, 10700 * 209, '2027 최저 월급 209시간'],
      [y6.pensionWorker, .0475, '국민연금 9.5%의 절반'], [y7.pensionWorker, .05, '국민연금 2027 10%의 절반'],
      [y6.pensionBaseMin, 410000, '기준소득월액 하한 (2026.7.~)'], [y6.pensionBaseMax, 6590000, '기준소득월액 상한 (2026.7.~)'],
      [y6.healthWorker, .03595, '건강보험 7.19%의 절반'], [y7.healthWorker, .03595, '2027 건보 동결'],
      [y6.ltcRatioOfHealth, .1314, '2026 장기요양 13.14%'], [y7.ltcRatioOfHealth, .139, '2027 장기요양 13.90%'],
      [y6.employmentWorker, .009, '고용보험 근로자 0.9%'], [y7.employmentMinMonthlyPay, 800000, '2027 고용보험 월 보수 80만'],
      [X.unemployment.byYear[2026].dailyMax, 68100, '2026 실업급여 상한'], [X.unemployment.replaceRate, .6, '평균임금 60%'],
      [X.parentalLeave.months1to3.max, 2500000, '육아휴직 1~3개월 상한'], [X.parentalLeave.months4to6.max, 2000000, '4~6개월 상한'], [X.parentalLeave.months7plus.max, 1600000, '7개월~ 상한'], [X.parentalLeave.min, 700000, '하한'],
      [X.glp1.penWeeks, 4, '펜 1개 4회(4주) 투여용'], [X.glp1.wegovy.steps[0], 0.25, '위고비 1단계'], [X.glp1.wegovy.steps[1], 0.5, '2단계'], [X.glp1.wegovy.steps[2], 1, '3단계'], [X.glp1.wegovy.steps[3], 1.7, '4단계'], [X.glp1.wegovy.steps[4], 2.4, '유지 2.4mg'], [X.glp1.wegovy.steps.length, 5, '위고비 5단계'], [X.glp1.wegovy.weeksPerStep, 4, '위고비 4주마다'], [X.glp1.wegovy.missedDays, 5, '위고비 잊으면 5일'], [X.glp1.mounjaro.start, 2.5, '마운자로 시작 2.5mg'], [X.glp1.mounjaro.maint, 5, '마운자로 유지 5mg'], [X.glp1.mounjaro.step, 2.5, '2.5mg씩 증량'], [X.glp1.mounjaro.max, 15, '최대 15mg'], [X.glp1.mounjaro.missedDays, 4, '마운자로 잊으면 4일'],
      [X.maternityLeave.cap30, 2200000, '출산휴가 급여 30일 상한 220만'], [X.maternityLeave.kinds.one.days, 90, '출산휴가 90일'], [X.maternityLeave.kinds.one.first, 60, '처음 60일 유급'], [X.maternityLeave.kinds.multi.days, 120, '다태아 120일'], [X.maternityLeave.kinds.multi.first, 75, '다태아 75일 유급'], [X.maternityLeave.kinds.preemie.days, 100, '미숙아 100일'], [X.maternityLeave.spouseDays, 20, '배우자 출산휴가 20일'], [X.maternityLeave.spouseCap, 1684210, '배우자 출산휴가 급여 상한'], [X.maternityLeave.uninsured, 1500000, '미적용자 출산급여 150만'], [X.maternityLeave.insuredDays, 180, '피보험단위기간 180일'],
      [X.childSupport.parentBenefit0, 1000000, '부모급여 0세'], [X.childSupport.parentBenefit1, 500000, '부모급여 1세'], [X.childSupport.firstMeeting1, 2000000, '첫만남 첫째'], [X.childSupport.firstMeeting2, 3000000, '첫만남 둘째 이상'],
      [X.childSupport.childAllowanceByRegion.metro, 100000, '아동수당 수도권'], [X.childSupport.childAllowanceByRegion.nonmetro, 105000, '아동수당 비수도권'], [X.childSupport.childAllowanceByRegion.decline, 110000, '인구감소 우대'], [X.childSupport.childAllowanceByRegion.special, 120000, '인구감소 특별'],
      [X.childSupport.childAllowanceAgeByYear[2026], 9, '아동수당 9세 미만'], [X.childSupport.daycareVoucher[0], 584000, '0세반 보육료'],
      [X.military.payByYear[2026].pvt, 750000, '이병'], [X.military.payByYear[2026].pfc, 900000, '일병'], [X.military.payByYear[2026].cpl, 1200000, '상병'], [X.military.payByYear[2026].sgt, 1500000, '병장'],
      [X.military.savingsMonthlyMax, 550000, '장병적금 월 55만'], [X.military.savingsMatchRate, 1, '매칭 100%'], [X.military.serviceMonths.social, 21, '사회복무 21개월'],
      [X.cardFee[0][1], .004, '영세 신용 0.40%'], [X.cardFee[0][2], .0015, '영세 체크 0.15%'], [X.cardFee[3][1], .0145, '10~30억 신용 1.45%'], [X.cardFee[3][2], .0115, '10~30억 체크 1.15%'],
      [X.cardSalesCredit.byYear[2026].rate, .013, '카드 세액공제 1.3% (2026년까지)'], [X.cardSalesCredit.byYear[2026].limit, 1e7, '한도 1,000만'],
      [X.carTax.prepayDiscountByYear[2026], .05, '2026 연납 5%'], [X.yellowUmbrella[0][1], 6e6, '노란우산 600만'], [X.yellowUmbrella[1][1], 4e6, '노란우산 400만'], [X.yellowUmbrella[2][1], 2e6, '노란우산 200만'],
      [X.dailyWorkerTax.exempt, 150000, '일용 근로소득공제 15만'], [X.dailyWorkerTax.credit, .55, '일용 세액공제 55%'], [X.healthExtraIncomeThreshold, 2e7, '보수 외 소득 2천만'], [X.industrialAccidentAvg, .0147, '2026 평균 산재'],
      [X.housing.brokerageSale[0][1], .006, '매매 5천 미만 0.6%'], [X.housing.brokerageSale[0][2], 25e4, '한도 25만'], [X.housing.brokerageSale[1][2], 8e5, '한도 80만'], [X.housing.brokerageSale[2][1], .004, '2~9억 0.4%'], [X.housing.brokerageSale[3][1], .005, '9~12억 0.5%'], [X.housing.brokerageSale[4][1], .006, '12~15억 0.6%'], [X.housing.brokerageSale[5][1], .007, '15억~ 0.7%'],
      [X.housing.brokerageRent[0][1], .005, '임대 5천 미만 0.5%'], [X.housing.brokerageRent[0][2], 2e5, '한도 20만'], [X.housing.brokerageRent[1][2], 3e5, '한도 30만'], [X.housing.brokerageRent[2][1], .003, '1~6억 0.3%'], [X.housing.brokerageRent[3][1], .004, '6~12억 0.4%'], [X.housing.brokerageRent[4][1], .005, '12~15억 0.5%'], [X.housing.brokerageRent[5][1], .006, '15억~ 0.6%'],
      [X.housing.wolseMultiplier, 100, '월세×100'], [X.housing.wolseMultiplierSmall, 70, '5천 미만 ×70'], [X.housing.conversionCapMax, .1, '전환율 10%'], [X.housing.conversionCapSpread, .02, '기준금리+2%p'], [X.housing.hugPublicPriceRatio, 1.26, 'HUG 공시가 126%'],
      [X.housing.subscription.homeMax, 32, '무주택 32점'], [X.housing.subscription.famMax, 35, '부양 35점'], [X.housing.subscription.acctMax, 17, '통장 17점'], [X.housing.subscription.spouseAcct[2][1], 3, '배우자 최대 3점']
    ];
    facts.forEach(([a, b, why]) => near(a, b, 1e-9, why));
    ok(X.carTax.prepayConfirmed[2027] === false, '2027 연납 할인율은 미확정 표시'); ok(y7.confirmed === false, '2027 고용보험료율 미확정 표시');
    ok(X.unemployment.byYear[2027].confirmed === false, '2027 실업급여 상한 미확정 표시'); ok(X.military.payByYear[2027].confirmed === false, '2027 병사 봉급 미확정 표시');
    cur.note = `검증값 ${facts.length}개 대조`;
  });
};

(async () => {
  await browserRounds();
  tailRounds();
  rounds.sort((a, b) => a.n - b.n);
  let total = 0;
  rounds.forEach(r => { total += r.issues.length; console.log(`${r.issues.length ? '✗' : '✓'} ${String(r.n).padStart(2)}. ${r.title} — 확인 ${r.checks}건, 문제 ${r.issues.length}건${r.note ? ' · ' + r.note : ''}`); r.issues.slice(0, process.env.FULL ? 1e9 : 15).forEach(i => console.log('     · ' + i)); if (r.issues.length > 15) console.log(`     · … 외 ${r.issues.length - 15}건`); });
  console.log(`\n전체 ${rounds.length}단계 · 확인 ${rounds.reduce((a, r) => a + r.checks, 0)}건 · 문제 ${total}건`);
  process.exitCode = total ? 1 : 0;
})();
