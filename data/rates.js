/* =====================================================================
 * 알바생 계산기 모음 — 기준 숫자 모음 파일 (매년 이 파일만 고치면 됩니다)
 * ---------------------------------------------------------------------
 * ✅ 매년 해야 할 일 (보통 8월~12월 사이)
 *   1) 다음 연도 최저임금이 고시되면 (매년 8월 5일 전후) → years 에 새 연도 추가
 *   2) 건강보험료율(보통 8~9월), 장기요양보험료율(보통 10~11월),
 *      고용보험료율, 국민연금 기준소득월액(매년 7월 변경)을 확인해 반영
 *   3) confirmed: false 로 표시된 값은 "아직 확정 전" 이므로 확정되면 true 로 변경
 *   4) 맨 아래 lastChecked 날짜를 고친 날로 변경
 *
 * ⚠️ 퍼센트는 소수로 적습니다. 예) 9.5%  → 0.095 ,  0.9% → 0.009
 * ===================================================================== */
(function (root) {
  var RATES = {
    lastChecked: '2026-12-11',

    /* 연도별 숫자 */
    years: {
      2026: {
        minimumWage: 10320, // 시간급 (원)
        minimumWageMonthly: 2156880, // 주 40시간·월 209시간 기준
        minimumWageSource: '고용노동부 고시 제2025-47호 (2025.8.5. 고시)',

        // 4대보험 '근로자 부담' 요율 (사업주도 같은 만큼 추가 부담)
        pensionWorker: 0.0475, // 국민연금 총 9.5% 의 절반
        pensionBaseMin: 410000, // 기준소득월액 하한 (2026.7.~2027.6.)  *2026.1.~6. 은 400,000
        pensionBaseMax: 6590000, // 기준소득월액 상한 (2026.7.~2027.6.)  *2026.1.~6. 은 6,370,000
        healthWorker: 0.03595, // 건강보험 총 7.19% 의 절반
        ltcRatioOfHealth: 0.1314, // 장기요양보험료 = 건강보험료 × 13.14% (소득 대비 0.9448%)
        employmentWorker: 0.009, // 고용보험(실업급여) 총 1.8% 의 절반
        confirmed: true,
        note: ''
      },
      2027: {
        minimumWage: 10700,
        minimumWageMonthly: 2236300,
        minimumWageSource: '고용노동부 고시 제2026-60호 (2026.8.5. 고시)',

        pensionWorker: 0.05, // 국민연금 총 10.0% 의 절반 (국민연금법 개정, 매년 0.5%p 인상)
        pensionBaseMin: 410000, // 2027.6.까지 적용. 2027.7.부터 바뀌면 수정
        pensionBaseMax: 6590000,
        healthWorker: 0.03595, // 건강보험 7.19% 동결 (2026.9.8. 건강보험정책심의위원회)
        ltcRatioOfHealth: 0.139, // 건강보험료 대비 13.90% (소득 대비 0.9994%, 2026.10.30. 장기요양위원회)
        employmentWorker: 0.01, // ⚠️ 정부 개편안: 1.8% → 2.0% (근로자 0.9% → 1.0%). 시행령 확정 전
        employmentMinMonthlyPay: 800000, // 고용보험 적용 기준: 월 보수 80만 원 이상 (2027.1.1. 시행, 고용보험법 개정 2026.3. 공포)
        confirmed: false,
        note: '2027년 고용보험료율(근로자 1.0%)은 정부 개편안 기준이며, 시행령 확정 전입니다.'
      }
    },

    /* 법에서 정한 기준 (법이 바뀌지 않는 한 그대로) */
    law: {
      weeklyHoursThreshold: 15, // 주휴·연차·퇴직금: 4주 평균 1주 소정근로시간 15시간 이상
      fullTimeWeeklyHours: 40, // 법정 1주 근로시간
      dailyHoursLimit: 8, // 법정 1일 근로시간 (초과분 = 연장근로)
      nightStartHour: 22, // 야간근로: 오후 10시 ~ 오전 6시
      nightEndHour: 6,
      premiumRate: 0.5, // 연장·야간 가산 50% (상시 5인 이상 사업장)
      severanceMinYears: 1, // 퇴직금: 계속근로 1년 이상
      leaveMaxUnderOneYear: 11, // 1년 미만: 1개월 개근 시 1일, 최대 11일
      leaveAfterOneYear: 15, // 1년간 80% 이상 출근 시 15일
      businessIncomeTax: 0.03, // 3.3% = 사업소득세 3% + 지방소득세 0.3%
      localTaxRatio: 0.1, // 지방소득세 = 소득세의 10%
      insuranceMonthlyHoursThreshold: 60, // 월 60시간 미만 단시간 근로자는 4대보험(산재 제외) 원칙적 적용 제외
      laborConsultPhone: '1350'
    },

    /* ===== 그 밖의 기준 숫자 (계산기별) =====
     * byYear: 연도별로 다른 값 / 나머지는 연도와 무관한 현재 기준
     * confirmed: false 인 값은 화면에 '확정 전' 안내가 함께 나옵니다. */
    ext: {
      // 실업급여(구직급여)
      unemployment: {
        byYear: {
          2026: { dailyMax: 68100, dailyMinRate: 0.8, confirmed: true, note: '' }, // 하한 = 최저시급×80%×8시간
          2027: { dailyMax: 68100, dailyMinRate: 0.8, confirmed: false, note: '2027년 상한액은 아직 확정 전이라 2026년 상한(68,100원)으로 계산했어요. 정부는 상한을 하한의 일정 비율로 연동하는 개편을 추진 중이에요.' }
        },
        replaceRate: 0.6, // 평균임금의 60%
        // 소정급여일수 [피보험기간 1년 미만, 1~3년, 3~5년, 5~10년, 10년 이상]
        days: { under50: [120, 150, 180, 210, 240], over50: [120, 180, 210, 240, 270] }
      },
      // 육아휴직 급여 (2025.1. 개편, 2026 동일)
      parentalLeave: {
        months1to3: { rate: 1.0, max: 2500000 },
        months4to6: { rate: 1.0, max: 2000000 },
        months7plus: { rate: 0.8, max: 1600000 },
        min: 700000,
        sixPlusSixMax: [2500000, 2500000, 3000000, 3500000, 4000000, 4500000] // 6+6 부모육아휴직제 1~6개월 상한
      },
      // 비만 치료 주사 용법 (식약처 의약품안전나라 허가사항, 2026-12-11 확인). 펜 1개 = 4회(주 1회 × 4주) 투여용
      glp1: {
        penWeeks: 4,
        wegovy: { steps: [0.25, 0.5, 1, 1.7, 2.4], weeksPerStep: 4, missedDays: 5 }, // 4주마다 증량, 유지 2.4mg, 잊으면 5일 이내 투여
        mounjaro: { start: 2.5, step: 2.5, maint: 5, max: 15, weeksPerStep: 4, missedDays: 4 } // 2.5mg 4주 → 5mg 유지, 필요하면 최소 4주 뒤 2.5mg씩, 최대 15mg
      },
      // 출산전후휴가 급여 (출산전후휴가 급여등 상한액 고시, 찾기 쉬운 생활법령 2026-11-15 기준 확인)
      maternityLeave: {
        cap30: 2200000, // 고용보험이 주는 급여 30일당 상한 (90일 660만, 100일 7,333,330, 120일 880만)
        // 전체 휴가일수 / 회사가 통상임금을 주는 처음 기간(유급) / 고용보험이 주는 마지막 기간
        kinds: { one: { days: 90, first: 60 }, preemie: { days: 100, first: 60 }, multi: { days: 120, first: 75 } },
        insuredDays: 180, // 피보험단위기간 180일 이상
        spouseDays: 20, spouseCap: 1684210, // 배우자 출산휴가 20일, 우선지원대상기업 급여 상한
        uninsured: 1500000 // 고용보험 미적용자 출산급여 총액
      },
      // 아동·출산 지원 (2027.7. 이후 출생아는 '아이맞이지원금·아동기본수당' 개편 예정)
      childSupport: {
        parentBenefit0: 1000000, // 부모급여 0세(0~11개월) 월
        parentBenefit1: 500000, // 부모급여 1세(12~23개월) 월
        childAllowance: 100000, // 아동수당 월 (수도권 기준, 비수도권·인구감소지역은 더 많음)
        childAllowanceByRegion: { metro: 100000, nonmetro: 105000, decline: 110000, special: 120000 }, // 2026 지역별 아동수당 (수도권/비수도권/인구감소 우대/특별, 1월분부터 소급)
        childAllowanceAgeByYear: { 2026: 9, 2027: 10 }, // 이 나이 '미만'까지 지급 (2030년 13세 미만까지 매년 1세씩 확대)
        firstMeeting1: 2000000, // 첫만남이용권 첫째
        firstMeeting2: 3000000, // 둘째 이상
        homeCare: 100000, // 가정양육수당 (24~86개월 미만, 어린이집 미이용 시) 월
        daycareVoucher: { 0: 584000, 1: 515000, 2: 426000 }, // 0~2세반 부모보육료 월 (2026 기준단가, 인천시 보육료 안내 확인)
        note: '2027년 7월 1일 이후 출생아는 첫만남이용권·부모급여·아동수당이 아이맞이지원금·아동기본수당으로 바뀌는 정부안이 발표됐어요(국회 확정 전).'
      },
      // 병사 봉급·적금
      military: {
        payByYear: {
          2026: { pvt: 750000, pfc: 900000, cpl: 1200000, sgt: 1500000, confirmed: true },
          2027: { pvt: 750000, pfc: 900000, cpl: 1200000, sgt: 1500000, confirmed: false }
        },
        savingsMonthlyMax: 550000, // 장병내일준비적금 월 납입 한도 (매칭 대상)
        savingsMatchRate: 1.0, // 정부 매칭지원금 = 납입원금의 100%
        savingsInterest: 0.05, // 은행 기본금리 예시 (은행·가입시기마다 다름)
        serviceMonths: { army: 18, marine: 18, navy: 20, airforce: 21, social: 21 },
        leaveDays: { army: 24, marine: 24, navy: 27, airforce: 28 } // 연가 (복무기간별 기본)
      },
      // 국가장학금 (2026학년도 I유형, 연간). 2027년 1학기부터 5구간(가~마) 체계로 개편 예정
      scholarship: {
        medianIncome2026: { 1: 2564238, 2: 4199292, 3: 5359036, 4: 6494738, 5: 7556719, 6: 8555952 },
        brackets: [0.3, 0.5, 0.7, 0.9, 1.0, 1.3, 1.5, 2.0, 3.0], // 1~9구간 상한 (기준중위소득 대비)
        amount: { '1-3': 6000000, '4-6': 4400000, '7-8': 3600000, '9': 1000000 },
        multiChild12: { '1-3': 6100000, '4-6': 5050000, '7-8': 4650000, '9': 1350000 }
      },
      studentLoanRate: 0.017, // 2026년 2학기 학자금대출 금리
      cardFee: [ // 2026.2.14.~ 우대수수료율 [연매출 상한, 신용, 체크]
        [300000000, 0.004, 0.0015], [500000000, 0.01, 0.0075], [1000000000, 0.0115, 0.009], [3000000000, 0.0145, 0.0115]
      ],
      // 신용카드 매출세액공제 (간이과세자 등). 1.3%·1,000만 원은 2026.12.31.까지 특례 (부가가치세법 제46조)
      cardSalesCredit: { byYear: { 2026: { rate: 0.013, limit: 10000000, confirmed: true } }, after: { rate: 0.01, limit: 5000000, confirmed: false, note: '2027년 매출부터는 1.3% 특례가 끝나 원래 기준(1%, 연 500만 원 한도)으로 계산했어요. 특례 연장이 확정되면 바뀔 수 있어요.' } },
      carTax: { prepayDiscountByYear: { 2026: 0.05, 2027: 0.05 }, prepayConfirmed: { 2026: true, 2027: false } },
      yellowUmbrella: [[40000000, 6000000], [100000000, 4000000], [Infinity, 2000000]], // 사업소득금액 구간별 소득공제 한도 (2025 납입분~)
      // 종합소득세 기본세율 (2023년 귀속~) [과세표준 상한, 세율, 누진공제]
      incomeTaxBrackets: [[14000000, 0.06, 0], [50000000, 0.15, 1260000], [88000000, 0.24, 5760000], [150000000, 0.35, 15440000], [300000000, 0.38, 19940000], [500000000, 0.40, 25940000], [1000000000, 0.42, 35940000], [Infinity, 0.45, 65940000]],
      industrialAccidentAvg: 0.0147, // 2026 평균 산재보험료율 (업종마다 다름)
      employmentStability: 0.0025, // 고용안정·직업능력개발 (150인 미만 사업주)
      healthExtraIncomeThreshold: 20000000, // 보수 외 소득 연 2천만원 초과 시 소득월액보험료
      dailyWorkerTax: { exempt: 150000, rate: 0.06, credit: 0.55, minTax: 1000 }, // 일용근로소득 원천징수
      // 집·주거
      housing: {
        // 주택 중개보수 상한 (공인중개사법 시행규칙 별표1, 2021.10.19.~) [거래금액 미만, 상한요율, 한도액]. 실제 요율은 이 범위에서 시·도 조례로 정함
        brokerageSale: [[50000000, 0.006, 250000], [200000000, 0.005, 800000], [900000000, 0.004, 0], [1200000000, 0.005, 0], [1500000000, 0.006, 0], [Infinity, 0.007, 0]],
        brokerageRent: [[50000000, 0.005, 200000], [100000000, 0.004, 300000], [600000000, 0.003, 0], [1200000000, 0.004, 0], [1500000000, 0.005, 0], [Infinity, 0.006, 0]],
        wolseMultiplier: 100, wolseMultiplierSmall: 70, wolseSmallLimit: 50000000, // 월세 거래금액 = 보증금 + 월세×100 (5천만 원 미만이면 ×70)
        officetelSale: 0.005, officetelRent: 0.004, // 주거용 오피스텔(전용 85㎡ 이하, 부엌·화장실 등 갖춤)
        // 계약 중·갱신 때 보증금→월세 전환율 상한 = min(10%, 한국은행 기준금리 + 2%p) (주택임대차보호법 제7조의2, 시행령 제9조)
        conversionCapMax: 0.1, conversionCapSpread: 0.02,
        hugPublicPriceRatio: 1.26, // HUG 전세보증: 공시가격 × 140% × 담보인정비율 90% (2023.5.~)
        // 청약 가점 (주택공급에 관한 규칙 별표1). 배우자 통장 점수는 2024.3.25.~
        subscription: { homeMax: 32, famMax: 35, acctMax: 17, spouseAcct: [[12, 1], [24, 2], [Infinity, 3]] }
      }
    },

    /* 확인한 출처 (사이트 하단 '기준 및 출처'에 표시됨) */
    sources: [
      { label: '위고비프리필드펜 허가사항 용법·용량 (식약처 의약품안전나라)', url: 'https://nedrug.mfds.go.kr/pbp/CCBBB01/getItemDetail?itemSeq=202301384' },
      { label: '마운자로퀵펜주 허가사항 용법·용량 (식약처 의약품안전나라)', url: 'https://nedrug.mfds.go.kr/pbp/CCBBB01/getItemDetail?itemSeq=202502333' },
      { label: '출산전후휴가 급여 상한·하한, 배우자 출산휴가 급여 (찾기 쉬운 생활법령, 2026-11-15 기준)', url: 'https://www.easylaw.go.kr/CSP/csp1/lifeLawDetail/getLifeLawDetail.do?csmfldSeq=1379&itrfldNo=3&itritmNo=1&itrrlNo=3' },
      { label: '2026년 0~2세 부모보육료 기준단가 (인천광역시)', url: 'https://www.incheon.go.kr/earlychild/EC030301' },
      { label: '2027년 최저임금 시간급 10,700원 고시 (고용노동부)', url: 'https://www.moel.go.kr/news/enews/report/enewsView.do?news_seq=19744' },
      { label: '연도별 최저임금 결정현황 (최저임금위원회)', url: 'https://www.minimumwage.go.kr/minWage/policy/decisionMain.do' },
      { label: '2026년 최저임금 시간급 10,320원 (복지로)', url: 'https://www.bokjiro.go.kr/ssis-tbu/cms/pc/news/news/1308402_1114.html' },
      { label: '국민연금 보험료율 연도별 인상 경로 (보건복지부 연금개혁 Q&A)', url: 'https://www.mohw.go.kr/menu.es?mid=a10714060000' },
      { label: '2027년 장기요양보험료율 0.9994% (대한민국 정책브리핑)', url: 'https://www.korea.kr/news/policyNewsView.do?newsId=148974757' },
      { label: '근로기준법 (국가법령정보센터)', url: 'https://www.law.go.kr/법령/근로기준법' },
      { label: '근로자퇴직급여 보장법 (국가법령정보센터)', url: 'https://www.law.go.kr/법령/근로자퇴직급여보장법' },
      { label: '2026년 영세·중소가맹점 우대수수료율 (금융위원회)', url: 'https://fsc.go.kr/no010101/86274' },
      { label: '국가장학금 학자금 지원구간 (한국장학재단)', url: 'https://www.kosaf.go.kr/ko/tuition.do?pg=tuition04_09_07' },
      { label: '아동수당 9세 미만 확대 (복지로)', url: 'https://www.bokjiro.go.kr/ssis-tbu/cms/pc/news/news/1309692_1114.html' },
      { label: '2027년 출생아 지원 개편안 (복지로)', url: 'https://www.bokjiro.go.kr/ssis-tbu/cms/pc/news/news/1310283_1114.html' },
      { label: '2027년 국방예산 정부안 (정책브리핑)', url: 'https://www.korea.kr/news/policyNewsView.do?newsId=148971231' },
      { label: 'WHO 아동 성장 기준 (Child Growth Standards)', url: 'https://www.who.int/tools/child-growth-standards/standards' },
      { label: '도로교통법 (국가법령정보센터)', url: 'https://www.law.go.kr/법령/도로교통법' },
      { label: '고용보험법 시행규칙 (국가법령정보센터)', url: 'https://www.law.go.kr/법령/고용보험법시행규칙' },
      { label: '2026년 7월~ 국민연금 기준소득월액 상한 659만·하한 41만 (세계일보)', url: 'https://www.segye.com/newsView/20260111508142' },
      { label: '2026년 실업급여 상한 하루 68,100원 (다음뉴스)', url: 'https://v.daum.net/v/y9hcyWxpgW' },
      { label: '고용보험 가입 기준 월 보수 80만 원, 2027.1.1. 시행 (뉴시스)', url: 'https://www.newsis.com/view/NISX20260710_0003703799' },
      { label: '2026년 육아휴직 급여 상한 250·200·160만 원 (다음뉴스)', url: 'https://v.daum.net/v/4seWpisAMJ' },
      { label: '노란우산공제 소득공제 한도 개정 (KB Think 세무 칼럼)', url: 'https://kbthink.com/main/economy/expert-column/tax-column/2025/tax-column-250218.html' },
      { label: '해고예고 예외 "계속근로 3개월 미만"으로 개정 (정책브리핑)', url: 'https://m.korea.kr/news/policyNewsView.do?newsId=148859239' },
      { label: '간이과세 기준 1억 400만 원·납부면제 4,800만 원 (삼쩜삼 안내)', url: 'https://help.3o3.co.kr/hc/ko/articles/10940502744217' },
      { label: '공인중개사법 시행규칙 (국가법령정보센터)', url: 'https://www.law.go.kr/법령/공인중개사법시행규칙' },
      { label: '주택임대차보호법 시행령 (국가법령정보센터)', url: 'https://www.law.go.kr/법령/주택임대차보호법시행령' },
      { label: '주택공급에 관한 규칙 (국가법령정보센터)', url: 'https://www.law.go.kr/법령/주택공급에관한규칙' },
      { label: '청약 배우자 통장기간 합산·미성년 인정 5년 (정책브리핑)', url: 'https://m.korea.kr/news/policyNewsView.do?newsId=148923945' },
      { label: '배우자 청약통장 가입기간 점수표 (하나은행)', url: 'https://www.kebhana.com/cont/houd/houd01/houd0104/index.jsp' },
      { label: '2026년 청년월세 지원 신청 안내 (복지로)', url: 'https://www.bokjiro.go.kr/ssis-tbu/cms/pc/customer/notice/1309500_1141.html' }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RATES;
  else root.RATES = RATES;
})(this);
