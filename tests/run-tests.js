/* 계산 로직 자동 테스트
 * 실행:  node tests/run-tests.js
 * 기대값은 손으로 직접 계산한 숫자입니다. rates.js 를 바꾸면 일부 기대값도 함께 바꿔야 할 수 있습니다.
 */
var C = require('../js/calc-core.js');
var pass = 0, fail = 0;
function eq(name, actual, expected) {
  var ok = typeof expected === 'number' ? Math.abs(actual - expected) < 1e-6 : actual === expected;
  if (ok) { pass++; } else { fail++; console.log('✗ ' + name + '\n    기대: ' + expected + '\n    실제: ' + actual); }
}
var W26 = C.RATES.years[2026].minimumWage; // 10320
var W27 = C.RATES.years[2027].minimumWage; // 10700

// ---------- rates.js 기본값 ----------
eq('2026 최저임금', W26, 10320);
eq('2027 최저임금', W27, 10700);
eq('2026 월 환산 = 시급×209', C.RATES.years[2026].minimumWageMonthly, W26 * 209);
eq('2027 월 환산 = 시급×209', C.RATES.years[2027].minimumWageMonthly, W27 * 209);
eq('기본 연도 2026-12', C.defaultYear(new Date(2026, 11, 4)), 2026);
eq('기본 연도 2027-01', C.defaultYear(new Date(2027, 0, 2)), 2027);
eq('기본 연도 범위 밖(미래)', C.defaultYear(new Date(2030, 0, 1)), 2027);

// ---------- 공통 주휴시간 ----------
eq('주휴시간 40h', C.weeklyHolidayHours(40), 8);
eq('주휴시간 20h', C.weeklyHolidayHours(20), 4);
eq('주휴시간 15h (경계 포함)', C.weeklyHolidayHours(15), 3);
eq('주휴시간 14.5h', C.weeklyHolidayHours(14.5), 0);
eq('주휴시간 50h (최대 8)', C.weeklyHolidayHours(50), 8);

// ---------- 1. 쪼개기 판별기 ----------
var s1 = C.splitJobCheck([{ weeks: [14, 14, 14, 14], wage: W26 }, { weeks: [14, 14, 14, 14], wage: W26 }]);
eq('쪼개기: A 미해당', s1.workplaces[0].eligible, false);
eq('쪼개기: 합산 평균 28', s1.combinedAvg, 28);
eq('쪼개기: 쪼개기 패턴 감지', s1.splitPattern, true);
eq('쪼개기: 15시간까지 부족분(4주 4시간)', s1.workplaces[0].hoursToEligible, 4);
var s2 = C.splitJobCheck([{ weeks: [20, 10, 20, 10], wage: W26 }]);
eq('격주 20/10: 4주 평균 15 → 해당', s2.workplaces[0].eligible, true);
eq('격주 20/10: 주휴 3시간', s2.workplaces[0].holidayHours, 3);
eq('격주 20/10: 주당 주휴수당', s2.workplaces[0].weeklyPay, 30960);
eq('격주 20/10: 10시간 주 표시', s2.workplaces[0].weeks[1].below15, true);
eq('격주 20/10: 4주 합계', s2.workplaces[0].periodPay, 123840);
var s3 = C.splitJobCheck([{ weeks: [16, 16, 16, 16], wage: 11000, perfectAttendance: false }]);
eq('결근 시 대상이지만 수당 0', s3.workplaces[0].eligible && s3.workplaces[0].weeklyPay === 0, true);
var s4 = C.splitJobCheck([{ weeks: [14, 14], wage: W26 }]);
eq('2주만 근무: 그 기간 평균', s4.workplaces[0].avg, 14);
eq('단일 사업장은 쪼개기 패턴 아님', s4.splitPattern, false);

// ---------- 2. 주휴수당 ----------
var h1 = C.weeklyHolidayPay({ weeklyHours: 20, wage: W26 });
eq('주 20h 주휴수당', h1.weeklyPay, 41280);
eq('주 20h 월 환산 (×365/84)', h1.monthlyPay, Math.round(41280 * 365 / 84));
eq('주 20h 주급 합계', h1.weeklyTotal, 20 * W26 + 41280);
var h2 = C.weeklyHolidayPay({ weeklyHours: 40, wage: W27 });
eq('주 40h 2027 주휴수당', h2.weeklyPay, 85600);
eq('주휴 포함 실질 시급 40h = 시급×1.2', h2.effectiveHourly, W27 * 1.2);
eq('주 14h → 0원', C.weeklyHolidayPay({ weeklyHours: 14, wage: W26 }).weeklyPay, 0);
eq('결근 → 0원', C.weeklyHolidayPay({ weeklyHours: 30, wage: W26, perfectAttendance: false }).weeklyPay, 0);

// ---------- 3. 야간 근무 ----------
eq('야간 겹침 01~05시', C._nightOverlap(60, 300), 240);
eq('야간 겹침 23~익일06시', C._nightOverlap(23 * 60, 30 * 60), 420);
eq('야간 겹침 09~18시 없음', C._nightOverlap(9 * 60, 18 * 60), 0);
eq('야간 겹침 18~익일10시', C._nightOverlap(18 * 60, 34 * 60), 480);
var n1 = C.shiftPay({ start: '22:00', end: '07:00', breakMin: 60, nightBreakMin: 60, wage: W26, daysPerWeek: 5, fivePlus: true });
eq('22~07 실근로 480분', n1.dailyWorkMin, 480);
eq('22~07 야간 420분', n1.dailyNightMin, 420);
eq('22~07 기본급(주)', n1.basePay, 412800);
eq('22~07 야간가산(주)', n1.nightPremium, 180600);
eq('22~07 연장 없음', n1.overtimePremium, 0);
eq('22~07 주휴수당', n1.holidayPay, 82560);
eq('22~07 주급 합계', n1.weeklyTotal, 675960);
var n2 = C.shiftPay({ start: '22:00', end: '07:00', breakMin: 60, nightBreakMin: 60, wage: W26, daysPerWeek: 5, fivePlus: false });
eq('5인 미만: 야간가산 0', n2.nightPremium, 0);
eq('5인 미만: 5인 이상이었다면 금액 안내', n2.nightPremiumIfFivePlus, 180600);
eq('5인 미만: 주휴수당은 지급', n2.holidayPay, 82560);
eq('5인 미만 주급', n2.weeklyTotal, 495360);
var n3 = C.shiftPay({ start: '20:00', end: '08:00', breakMin: 60, nightBreakMin: 60, wage: 12000, daysPerWeek: 4, fivePlus: true });
eq('12시간 근무 하루 연장 180분', n3.dailyOvertimeMin, 180);
eq('주 연장 720분 (일 기준이 더 큼)', n3.weeklyOvertimeMin, 720);
eq('연장가산', n3.overtimePremium, 72000);
eq('소정근로 32시간', n3.contractedWeeklyHours, 32);
eq('주휴 6.4시간 × 12000', n3.holidayPay, 76800);
var n4 = C.shiftPay({ start: '18:00', end: '02:00', breakMin: 0, nightBreakMin: 0, wage: W26, daysPerWeek: 6, fivePlus: true });
eq('18~02 야간 240분', n4.dailyNightMin, 240);
eq('18~02 주 48시간 → 주 연장 480분', n4.weeklyOvertimeMin, 480);
eq('18~02 휴게 부족 경고(8시간 근무 → 60분)', n4.breakWarning, 60);

// ---------- 4. 퇴직금 ----------
var r1 = C.severanceCheck({ startDate: '2025-03-01', lastWorkDate: '2026-02-28', avgWeeklyHours: 15 });
eq('딱 1년 근무 → 기간 충족', r1.periodOK, true);
eq('딱 1년 근무 → 365일', r1.totalDays, 365);
eq('딱 1년 + 15h → 대상', r1.eligible, true);
var r2 = C.severanceCheck({ startDate: '2025-03-01', lastWorkDate: '2026-02-27', avgWeeklyHours: 40 });
eq('하루 모자람 → 미대상', r2.eligible, false);
eq('하루 모자람 → 부족 1일', r2.daysShort, 1);
eq('하루 모자람 → 1년 되는 날', r2.oneYearLastDay, '2026-02-28');
var r3 = C.severanceCheck({ startDate: '2025-01-01', lastWorkDate: '2026-06-30', avgWeeklyHours: 14.9 });
eq('14.9h → 시간 미충족', r3.hoursOK, false);
var r4 = C.severanceCheck({ startDate: '2025-03-01', lastWorkDate: '2026-02-28', avgWeeklyHours: 20, last3MonthsPay: 3000000 });
eq('평균임금 산정일수 (12·1·2월 = 90일)', r4.avgDays, 90);
eq('퇴직금 = 3백만/90×30×365/365', r4.amount, 1000000);
var r5 = C.severanceCheck({ startDate: '2024-02-29', lastWorkDate: '2025-02-28', avgWeeklyHours: 20 });
eq('윤일 입사 → 2/28 까지면 1년', r5.periodOK, true);
var r6 = C.severanceCheck({ startDate: '2025-01-01', lastWorkDate: '2026-12-31', avgWeeklyHours: 20, last3MonthsPay: 3680000 });
eq('2년 근무 일수', r6.totalDays, 730);
eq('2년 근무 퇴직금 (92일)', r6.amount, Math.round(3680000 / 92 * 30 * 730 / 365));

// ---------- 5. 3.3% vs 4대보험 ----------
var p1 = C.netPayCompare({ gross: 1000000, year: 2026 });
eq('3.3% 소득세', p1.freelancer.incomeTax, 30000);
eq('3.3% 지방세', p1.freelancer.localTax, 3000);
eq('3.3% 실수령', p1.freelancer.net, 967000);
eq('국민연금 2026', p1.employee.pension, 47500);
eq('건강보험 2026', p1.employee.health, 35950);
eq('장기요양 2026 (35950×13.14% 절사)', p1.employee.ltc, 4720);
eq('고용보험 2026', p1.employee.employment, 9000);
eq('4대보험 실수령 2026', p1.employee.net, 902830);
var p2 = C.netPayCompare({ gross: 3000000, year: 2026 });
eq('300만 건강보험 107,850 (공단 예시와 일치)', p2.employee.health, 107850);
eq('300만 장기요양 14,170', p2.employee.ltc, 14170);
eq('300만 국민연금 142,500', p2.employee.pension, 142500);
var p3 = C.netPayCompare({ gross: 1000000, year: 2027 });
eq('국민연금 2027 (5%)', p3.employee.pension, 50000);
eq('장기요양 2027 (13.90%)', p3.employee.ltc, 4990);
eq('고용보험 2027 (1.0% 정부안)', p3.employee.employment, 10000);
eq('2027 미확정 표시', p3.confirmed, false);
var p4 = C.netPayCompare({ gross: 300000, year: 2026, monthlyHours: 100 });
eq('국민연금 하한 41만 적용', p4.employee.pension, Math.floor(410000 * 0.0475 / 10) * 10);
var p5 = C.netPayCompare({ gross: 600000, year: 2026, monthlyHours: 50 });
eq('월 60시간 미만 → 4대보험 0', p5.employee.total, 0);
var p6 = C.netPayCompare({ gross: 2000000, year: 2026, age60plus: true });
eq('60세 이상 → 국민연금 0', p6.employee.pension, 0);
var p7 = C.netPayCompare({ gross: 9000000, year: 2026 });
eq('국민연금 상한 659만', p7.employee.pension, Math.floor(6590000 * 0.0475 / 10) * 10);

// ---------- 6. 월급 → 시급 ----------
eq('주 40h → 월 209시간', C.monthlyHoursFor(40), 209);
eq('주 15h → 월 78시간', C.monthlyHoursFor(15), 78);
eq('주 20h → 월 104시간', C.monthlyHoursFor(20), 104);
eq('주 14h → 주휴 없이 61시간', C.monthlyHoursFor(14), 61);
var m1 = C.monthlyToHourly({ monthlyPay: 2156880, weeklyHours: 40, year: 2026 });
eq('2026 최저 월급 = 위반 아님', m1.violation, false);
eq('2026 최저 월급 시급', m1.hourly, 10320);
var m2 = C.monthlyToHourly({ monthlyPay: 2000000, weeklyHours: 40, year: 2026 });
eq('200만/209 → 위반', m2.violation, true);
eq('200만 부족분', m2.shortfall, 156880);
var m3 = C.monthlyToHourly({ monthlyPay: 2156880, weeklyHours: 40, year: 2027 });
eq('2026 최저월급은 2027년엔 위반', m3.violation, true);
eq('2027 부족분', m3.shortfall, 2236300 - 2156880);

// ---------- 7. 1년 미만 연차 ----------
var a1 = C.annualLeaveUnderOneYear({ startDate: '2026-01-01', refDate: '2026-06-15', weeklyHours: 40, fivePlus: true });
eq('5개월 반 → 5일', a1.days, 5);
eq('하루 8시간', a1.hoursPerDay, 8);
eq('첫 연차 발생일 2/1', a1.schedule[0].date, '2026-02-01');
var a2 = C.annualLeaveUnderOneYear({ startDate: '2026-01-01', refDate: '2026-06-15', weeklyHours: 20, fivePlus: true });
eq('주 20h → 하루 4시간', a2.hoursPerDay, 4);
eq('주 20h → 총 20시간', a2.totalHours, 20);
eq('5인 미만 → 0일', C.annualLeaveUnderOneYear({ startDate: '2026-01-01', refDate: '2026-06-15', weeklyHours: 40, fivePlus: false }).days, 0);
eq('주 14h → 0일', C.annualLeaveUnderOneYear({ startDate: '2026-01-01', refDate: '2026-06-15', weeklyHours: 14, fivePlus: true }).days, 0);
var a3 = C.annualLeaveUnderOneYear({ startDate: '2026-01-01', refDate: '2027-03-01', weeklyHours: 40, fivePlus: true });
eq('1년 넘어도 1년 미만분은 최대 11일', a3.days, 11);
eq('1년 도달 표시', a3.reachedOneYear, true);
eq('1년 다음날 2027-01-01', a3.oneYearDate, '2027-01-01');
var a4 = C.annualLeaveUnderOneYear({ startDate: '2026-01-01', refDate: '2026-06-15', weeklyHours: 40, fivePlus: true, absentMonths: 2 });
eq('결근한 달 2개 → 3일', a4.days, 3);
var a5 = C.annualLeaveUnderOneYear({ startDate: '2026-01-31', refDate: '2026-02-28', weeklyHours: 40, fivePlus: true });
eq('1/31 입사 → 2/28 은 아직 0일', a5.days, 0);
eq('1/31 입사 → 첫 연차 3/1', a5.schedule[0].date, '2026-03-01');
var a6 = C.annualLeaveUnderOneYear({ startDate: '2026-03-15', refDate: '2026-04-15', weeklyHours: 40, fivePlus: true });
eq('3/15 입사 → 4/15 1일', a6.days, 1);

// 2027년 고용보험 '월 보수 80만 원' 기준
var q1 = C.netPayCompare({ gross: 900000, year: 2027, monthlyHours: 50 });
eq('2027 월 50시간·90만 → 연금·건강 0', q1.employee.pension + q1.employee.health, 0);
eq('2027 월 50시간·90만 → 고용보험 1.0%', q1.employee.employment, 9000);
var q2 = C.netPayCompare({ gross: 700000, year: 2027, monthlyHours: 100 });
eq('2027 월 70만 → 고용보험 0', q2.employee.employment, 0);
eq('2027 월 70만·100시간 → 건강보험은 적용', q2.employee.health, 25160);
var q3 = C.netPayCompare({ gross: 900000, year: 2026, monthlyHours: 50 });
eq('2026 월 50시간 → 고용보험 0 (현행)', q3.employee.employment, 0);

console.log('\n통과 ' + pass + '개 / 실패 ' + fail + '개');
process.exit(fail ? 1 : 0);
