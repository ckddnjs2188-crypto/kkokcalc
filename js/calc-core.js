/* =====================================================================
 * 계산 로직 (화면과 분리되어 있어 tests/run-tests.js 로 자동 검사합니다)
 * 숫자 기준은 전부 data/rates.js 에서 가져옵니다.
 * ===================================================================== */
(function (root) {
  var RATES = (typeof module !== 'undefined' && module.exports) ? require('../data/rates.js') : root.RATES;
  var LAW = RATES.law;
  var WEEKS_PER_MONTH = 365 / 7 / 12; // ≈ 4.345주

  function yearRates(year) {
    var r = RATES.years[year];
    if (!r) throw new Error('rates.js 에 ' + year + '년 기준이 없습니다');
    return r;
  }
  function availableYears() {
    return Object.keys(RATES.years).map(Number).sort();
  }
  /** 오늘 날짜 기준 기본 연도 (rates.js 에 있는 연도 중) */
  function defaultYear(today) {
    var y = (today || new Date()).getFullYear();
    var ys = availableYears();
    if (ys.indexOf(y) >= 0) return y;
    return y > ys[ys.length - 1] ? ys[ys.length - 1] : ys[0];
  }
  function floor10(n) { return Math.floor(n / 10 + 1e-9) * 10; }
  function round(n) { return Math.round(n); }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }

  /* ---------------- 날짜 도우미 (시간대 문제 없게 UTC 로 계산) ---------------- */
  function parseDate(s) {
    if (s instanceof Date) return new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate()));
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  }
  function fmtDate(d) { return d.toISOString().slice(0, 10); }
  function addDays(d, n) { return new Date(d.getTime() + n * 86400000); }
  /** n개월 뒤 같은 날 (없는 날이면 그 달 말일) */
  function addMonths(d, n) {
    var y = d.getUTCFullYear(), m = d.getUTCMonth() + n, day = d.getUTCDate();
    var last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m, Math.min(day, last)));
  }
  function daysBetween(a, b) { return Math.round((b - a) / 86400000); }
  /** start 부터 n개월 기간의 마지막 날 (민법 제160조: 해당일 전날, 해당일이 없으면 그 달 말일) */
  function periodEnd(start, n) {
    var t = addMonths(start, n);
    return t.getUTCDate() !== start.getUTCDate() ? t : addDays(t, -1);
  }

  /* =========================================================
   * 공통: 주휴시간 = 4주 평균 1주 소정근로시간 ÷ 40 × 8 (최대 8시간)
   * 근거: 근로기준법 제18조③, 제55조, 시행령 제30조, 시행령 별표2
   * ========================================================= */
  function weeklyHolidayHours(avgWeeklyHours) {
    var h = num(avgWeeklyHours);
    if (h < LAW.weeklyHoursThreshold) return 0;
    return Math.min(h, LAW.fullTimeWeeklyHours) / LAW.fullTimeWeeklyHours * 8;
  }

  /* =========================================================
   * 1. 쪼개기 알바 주휴수당 판별기
   * workplaces: [{ name, weeks:[주별 소정근로시간...], wage, perfectAttendance }]
   * ========================================================= */
  function splitJobCheck(workplaces) {
    var results = (workplaces || []).map(function (wp, i) {
      var weeks = (wp.weeks || []).map(num).filter(function (h) { return h >= 0; });
      var n = weeks.length;
      var sum = weeks.reduce(function (a, b) { return a + b; }, 0);
      var avg = n ? sum / n : 0;
      var eligible = n > 0 && avg >= LAW.weeklyHoursThreshold;
      var hhours = eligible ? weeklyHolidayHours(avg) : 0;
      var wage = num(wp.wage);
      var attend = wp.perfectAttendance !== false;
      var weeklyPay = eligible && attend ? round(hhours * wage) : 0;
      return {
        name: wp.name || ('사업장 ' + (i + 1)),
        weeks: weeks.map(function (h) { return { hours: h, below15: h < LAW.weeklyHoursThreshold }; }),
        avg: avg,
        eligible: eligible,
        holidayHours: hhours,
        weeklyPay: weeklyPay,
        periodPay: weeklyPay * n,
        attend: attend,
        hoursToEligible: eligible ? 0 : Math.max(0, LAW.weeklyHoursThreshold * n - sum)
      };
    });
    var combinedAvg = results.reduce(function (a, r) { return a + r.avg; }, 0);
    return {
      workplaces: results,
      combinedAvg: combinedAvg,
      // 사업장을 합치면 15시간 이상인데 각각은 미만인 경우 (전형적인 '쪼개기')
      splitPattern: results.length > 1 && combinedAvg >= LAW.weeklyHoursThreshold &&
        results.every(function (r) { return !r.eligible; })
    };
  }

  /* =========================================================
   * 2. 주휴수당 계산기
   * ========================================================= */
  function weeklyHolidayPay(opt) {
    var weekly = num(opt.weeklyHours), wage = num(opt.wage);
    var attend = opt.perfectAttendance !== false;
    var hhours = weeklyHolidayHours(weekly);
    var pay = attend ? round(hhours * wage) : 0;
    var basePay = round(Math.min(weekly, LAW.fullTimeWeeklyHours) * wage);
    return {
      eligible: weekly >= LAW.weeklyHoursThreshold,
      attend: attend,
      holidayHours: hhours,
      weeklyPay: pay,
      monthlyPay: round(pay * WEEKS_PER_MONTH),
      weeklyBasePay: basePay,
      weeklyTotal: basePay + pay,
      effectiveHourly: weekly > 0 ? (basePay + pay) / Math.min(weekly, LAW.fullTimeWeeklyHours) : 0,
      over40: weekly > LAW.fullTimeWeeklyHours
    };
  }

  /* =========================================================
   * 3. 편의점(야간) 알바 수당 계산기
   * opt: { start:'22:00', end:'07:00', breakMin, nightBreakMin, wage, daysPerWeek, fivePlus }
   * ========================================================= */
  function toMin(t) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(t || ''));
    if (!m) return null;
    return (+m[1]) * 60 + (+m[2]);
  }
  /** 근무 구간 [s,e) (분, e는 최대 48시간) 과 야간(22~06시) 겹치는 분 */
  function nightOverlap(s, e) {
    var total = 0;
    // 전날 22시~당일 6시, 당일 22시~다음날 6시, 다음날 22시~ 모두 확인
    for (var d = -1; d <= 1; d++) {
      var ns = d * 1440 + LAW.nightStartHour * 60;
      var ne = ns + (24 - LAW.nightStartHour + LAW.nightEndHour) * 60;
      total += Math.max(0, Math.min(e, ne) - Math.max(s, ns));
    }
    return total;
  }
  function shiftPay(opt) {
    var s = toMin(opt.start), e = toMin(opt.end);
    if (s === null || e === null) return { error: '출근·퇴근 시간을 입력해 주세요' };
    if (e <= s) e += 1440; // 자정을 넘기는 근무
    var span = e - s;
    var breakMin = Math.min(Math.max(num(opt.breakMin), 0), span);
    var nightRaw = nightOverlap(s, e);
    var nightBreak = Math.min(Math.max(num(opt.nightBreakMin), 0), breakMin, nightRaw);
    var work = span - breakMin; // 하루 실근로(분)
    var night = nightRaw - nightBreak; // 하루 야간근로(분)
    var days = Math.min(Math.max(Math.round(num(opt.daysPerWeek)), 1), 7);
    var wage = num(opt.wage);

    var dailyOT = Math.max(0, work - LAW.dailyHoursLimit * 60);
    var weekWork = work * days;
    var weekOT = Math.max(dailyOT * days, weekWork - LAW.fullTimeWeeklyHours * 60);

    var five = !!opt.fivePlus;
    var base = round(weekWork * wage / 60);
    var nightPremium = five ? round(night * days * wage * LAW.premiumRate / 60) : 0;
    var otPremium = five ? round(weekOT * wage * LAW.premiumRate / 60) : 0;

    // 주휴수당: 소정근로시간(1일 8시간·주 40시간 이내 부분) 기준
    var contracted = Math.min(Math.min(work, LAW.dailyHoursLimit * 60) * days, LAW.fullTimeWeeklyHours * 60) / 60;
    var hol = weeklyHolidayPay({ weeklyHours: contracted, wage: wage });

    var weekTotal = base + nightPremium + otPremium + hol.weeklyPay;

    // 휴게시간 법정 기준(근로기준법 제54조): 4시간 이상 30분, 8시간 이상 1시간
    var needBreak = work >= 480 ? 60 : (work >= 240 ? 30 : 0);
    return {
      dailyWorkMin: work,
      dailyNightMin: night,
      dailyOvertimeMin: dailyOT,
      weeklyWorkMin: weekWork,
      weeklyOvertimeMin: weekOT,
      basePay: base,
      nightPremium: nightPremium,
      nightPremiumIfFivePlus: round(night * days * wage * LAW.premiumRate / 60),
      overtimePremium: otPremium,
      overtimePremiumIfFivePlus: round(weekOT * wage * LAW.premiumRate / 60),
      holidayPay: hol.weeklyPay,
      contractedWeeklyHours: contracted,
      weeklyTotal: weekTotal,
      monthlyTotal: round(weekTotal * WEEKS_PER_MONTH),
      fivePlus: five,
      breakWarning: breakMin < needBreak ? needBreak : 0
    };
  }

  /* =========================================================
   * 4. 퇴직금 판별기
   * opt: { startDate, lastWorkDate, avgWeeklyHours, last3MonthsPay }
   * ========================================================= */
  function severanceCheck(opt) {
    var start = parseDate(opt.startDate), last = parseDate(opt.lastWorkDate);
    if (!start || !last) return { error: '입사일과 마지막 근무일을 입력해 주세요' };
    if (last < start) return { error: '마지막 근무일이 입사일보다 빠릅니다' };
    var hours = num(opt.avgWeeklyHours);
    var oneYearLastDay = periodEnd(start, 12 * LAW.severanceMinYears); // 이 날까지 일하면 1년
    var periodOK = last >= oneYearLastDay;
    var hoursOK = hours >= LAW.weeklyHoursThreshold;
    var totalDays = daysBetween(start, last) + 1;
    var retireDate = addDays(last, 1); // 퇴직일 = 마지막 근무 다음 날

    var res = {
      periodOK: periodOK,
      hoursOK: hoursOK,
      eligible: periodOK && hoursOK,
      totalDays: totalDays,
      oneYearLastDay: fmtDate(oneYearLastDay),
      retireDate: fmtDate(retireDate),
      daysShort: periodOK ? 0 : daysBetween(last, oneYearLastDay),
      amount: null
    };
    var pay = num(opt.last3MonthsPay);
    if (pay > 0) {
      var from = addMonths(retireDate, -3);
      var avgDays = daysBetween(from, retireDate); // 퇴직 전 3개월 달력 일수 (89~92일)
      var dailyAvg = pay / avgDays;
      res.avgDays = avgDays;
      res.dailyAvgWage = dailyAvg;
      res.estimatedAmount = round(dailyAvg * 30 * totalDays / 365);
      res.amount = res.eligible ? res.estimatedAmount : 0;
    }
    return res;
  }

  /* =========================================================
   * 5. 3.3% vs 4대보험 실수령액 비교
   * opt: { gross, year, monthlyHours, age60plus }
   * ========================================================= */
  function netPayCompare(opt) {
    var r = yearRates(opt.year);
    var gross = Math.max(0, Math.floor(num(opt.gross)));

    var incomeTax = floor10(gross * LAW.businessIncomeTax);
    var localTax = floor10(incomeTax * LAW.localTaxRatio);
    var freelancer = { incomeTax: incomeTax, localTax: localTax, total: incomeTax + localTax, net: gross - incomeTax - localTax };

    var monthlyHours = opt.monthlyHours === undefined || opt.monthlyHours === '' ? 999 : num(opt.monthlyHours);
    var excluded = monthlyHours < LAW.insuranceMonthlyHoursThreshold;
    // 고용보험: 2027.1.1.부터 '월 보수 80만 원 이상'이면 근로시간과 관계없이 적용 (고용보험법 개정)
    var empMin = r.employmentMinMonthlyPay;
    var empExcluded = empMin ? gross < empMin : excluded;
    var pension = 0, health = 0, ltc = 0, emp = 0;
    if (!empExcluded && gross > 0) emp = floor10(gross * r.employmentWorker);
    if (!excluded && gross > 0) {
      if (!opt.age60plus) {
        var base = Math.floor(gross / 1000) * 1000;
        base = Math.min(Math.max(base, r.pensionBaseMin), r.pensionBaseMax);
        pension = floor10(base * r.pensionWorker);
      }
      health = floor10(gross * r.healthWorker);
      ltc = floor10(health * r.ltcRatioOfHealth);
    }
    var insTotal = pension + health + ltc + emp;
    var employee = { pension: pension, health: health, ltc: ltc, employment: emp, total: insTotal, net: gross - insTotal, excluded: excluded, empExcluded: empExcluded, empMin: empMin || 0 };
    return {
      gross: gross,
      freelancer: freelancer,
      employee: employee,
      diff: employee.net - freelancer.net, // + 면 4대보험 쪽 실수령이 많음
      confirmed: r.confirmed,
      note: r.note
    };
  }

  /* =========================================================
   * 6. 월급 → 시급 환산 + 최저임금 위반 체크
   * opt: { monthlyPay, weeklyHours, year }
   * ========================================================= */
  function monthlyHoursFor(weeklyHours) {
    var w = Math.min(num(weeklyHours), LAW.fullTimeWeeklyHours);
    return Math.round((w + weeklyHolidayHours(w)) * WEEKS_PER_MONTH); // 주 40시간 → 209시간
  }
  function monthlyToHourly(opt) {
    var r = yearRates(opt.year);
    var pay = num(opt.monthlyPay);
    var hours = monthlyHoursFor(opt.weeklyHours);
    if (!hours) return { error: '주 근무시간을 입력해 주세요' };
    var hourly = pay / hours;
    var minMonthly = r.minimumWage * hours;
    return {
      monthlyHours: hours,
      hourly: hourly,
      minimumWage: r.minimumWage,
      violation: hourly < r.minimumWage,
      minimumMonthly: minMonthly,
      shortfall: Math.max(0, minMonthly - pay),
      over40: num(opt.weeklyHours) > LAW.fullTimeWeeklyHours
    };
  }

  /* =========================================================
   * 7. 1년 미만 연차 계산기
   * opt: { startDate, refDate, weeklyHours, fivePlus, absentMonths }
   * ========================================================= */
  function annualLeaveUnderOneYear(opt) {
    var start = parseDate(opt.startDate), ref = parseDate(opt.refDate);
    if (!start || !ref) return { error: '입사일과 기준일을 입력해 주세요' };
    if (ref < start) return { error: '기준일이 입사일보다 빠릅니다' };
    var weekly = num(opt.weeklyHours);
    var res = { days: 0, hoursPerDay: 0, totalHours: 0, schedule: [], reason: '' };
    if (!opt.fivePlus) { res.reason = 'five'; return res; }
    if (weekly < LAW.weeklyHoursThreshold) { res.reason = 'hours'; return res; }

    var earnedMonths = 0;
    for (var m = 1; m <= LAW.leaveMaxUnderOneYear; m++) {
      var d = addDays(periodEnd(start, m), 1); // m개월째 개근을 마친 다음 날 연차 1일 발생
      res.schedule.push({ month: m, date: fmtDate(d), earned: d <= ref });
      if (d <= ref) earnedMonths++;
    }
    var absent = Math.min(Math.max(Math.round(num(opt.absentMonths)), 0), earnedMonths);
    res.days = earnedMonths - absent;
    res.hoursPerDay = Math.min(weekly, LAW.fullTimeWeeklyHours) / LAW.fullTimeWeeklyHours * 8;
    res.totalHours = res.days * res.hoursPerDay;
    var oneYearNext = addDays(periodEnd(start, 12), 1);
    res.oneYearDate = fmtDate(oneYearNext); // 1년 근로 후 이 날 근로관계가 있으면 15일 추가
    res.reachedOneYear = ref >= oneYearNext;
    return res;
  }

  var api = {
    RATES: RATES,
    WEEKS_PER_MONTH: WEEKS_PER_MONTH,
    yearRates: yearRates,
    availableYears: availableYears,
    defaultYear: defaultYear,
    weeklyHolidayHours: weeklyHolidayHours,
    splitJobCheck: splitJobCheck,
    weeklyHolidayPay: weeklyHolidayPay,
    shiftPay: shiftPay,
    severanceCheck: severanceCheck,
    netPayCompare: netPayCompare,
    monthlyHoursFor: monthlyHoursFor,
    monthlyToHourly: monthlyToHourly,
    annualLeaveUnderOneYear: annualLeaveUnderOneYear,
    _nightOverlap: nightOverlap,
    _addMonths: addMonths,
    _periodEnd: periodEnd,
    _parseDate: parseDate
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Calc = api;
})(this);
