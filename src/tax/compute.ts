import type { Regime, ReturnData } from '../filing/model';
import type { YearRules } from './rules';
import type { Bands } from './rules/types';

export interface Computation {
    regime: Regime;
    grossSalary: number;
    hraExemption: number;
    netSalary: number;
    standardDeduction: number;
    professionalTax: number;
    salaryIncome: number;
    house: { netAnnualValue: number; repairs: number; interest: number; income: number; setOff: number };
    dividends: number;
    familyPensionDeduction: number;
    otherIncome: number;
    ltcg: number;
    grossTotalIncome: number;
    /** Each deduction after its own limit and the gross total income cap. */
    deductions: { s80C: number; s80CCD1B: number; s80CCD2: number; s80D: number; s80G: number; s80TTA: number; s80TTB: number; other: number };
    totalDeductions: number;
    taxableIncome: number;
    slabTax: number;
    rebate: number;
    surcharge: number;
    cess: number;
    taxLiability: number;
    interest: { s234A: number; s234B: number; s234C: number };
    lateFee: number;
    totalPayable: number;
    tds: number;
    advanceTax: number;
    selfAssessmentTax: number;
    taxesPaid: number;
    /** Positive: still to pay. Negative: refund. Rounded to the nearest 10 rupees. */
    balance: number;
}

const sum = <T>(rows: T[], pick: (r: T) => number) => rows.reduce((total, r) => total + pick(r), 0);
const roundTo10 = (n: number) => Math.round(n / 10) * 10;
/** Interest is charged on amounts rounded down to a multiple of 100. */
const floorTo100 = (n: number) => Math.floor(Math.max(0, n) / 100) * 100;

export const slabTax = (income: number, bands: Bands): number => {
    let tax = 0;
    let lower = 0;
    for (const [upper, rate] of bands) {
        if (income <= lower) break;
        tax += (Math.min(income, upper) - lower) * rate;
        lower = upper;
    }
    return Math.round(tax);
};

export const surchargeOn = (income: number, tax: number, surchargeBands: Bands, slabs: Bands): number => {
    const index = surchargeBands.findIndex(([upper]) => income <= upper);
    const rate = surchargeBands[index][1];
    if (rate === 0) return 0;
    // Marginal relief: crossing a threshold can't cost more than the income above it.
    const [threshold, rateBelow] = surchargeBands[index - 1];
    const ceiling = slabTax(threshold, slabs) * (1 + rateBelow) + (income - threshold);
    return Math.round(Math.max(0, Math.min(tax * (1 + rate), ceiling) - tax));
};

export const ageBand = (dob: string, rules: YearRules) =>
    !dob ? 'regular'
        : dob <= rules.superSeniorBornOnOrBefore ? 'superSenior'
            : dob <= rules.seniorBornOnOrBefore ? 'senior' : 'regular';

const isGovernment = (category: string) => category === 'CGOV' || category === 'SGOV';
export const isPensioner = (category: string) => category.startsWith('PE');

/** Calendar months, counting a part month as a full one. */
const monthsBetween = (from: string, to: string) => {
    if (to < from) return 0;
    const [fy, fm] = from.split('-').map(Number);
    const [ty, tm] = to.split('-').map(Number);
    return (ty - fy) * 12 + tm - fm + 1;
};

const nextDay = (iso: string) => new Date(Date.parse(iso) + 86400000).toISOString().slice(0, 10);

export const hraExemption = (s: ReturnData['salary']) =>
    Math.round(Math.max(0, Math.min(s.hraReceived, s.rentPaid - s.basicAndDa * 0.1, s.basicAndDa * (s.metro ? 0.5 : 0.4))));

/** Cash gifts above the limit to one donee don't count; 50% donations count at half. */
export const eligibleDonations = (donations: ReturnData['deductions']['donations'], cashLimit: number) =>
    donations.map(d => {
        const key = d.pan || d.name;
        const cashToDonee = sum(donations.filter(o => (o.pan || o.name) === key), o => o.cash);
        const counted = d.other + (cashToDonee > cashLimit ? 0 : d.cash);
        return Math.round(counted * (d.rate === '100' ? 1 : 0.5));
    });

export const healthDeduction = (d: ReturnData['deductions'], rules: YearRules) => {
    const { section80D, section80DSenior, preventiveCheckup } = rules.limits;
    const checkupSelf = Math.min(d.checkupSelf, preventiveCheckup);
    const checkupParents = Math.min(d.checkupParents, preventiveCheckup - checkupSelf);
    const premium = (who: 'self' | 'parents') => sum(d.insurance.filter(i => i.who === who), i => i.amount);
    const part = (who: 'self' | 'parents', checkup: number, medical: number, senior: boolean) =>
        Math.min(premium(who) + checkup + (senior ? medical : 0), senior ? section80DSenior : section80D);
    return {
        checkupSelf,
        checkupParents,
        premiumSelf: premium('self'),
        premiumParents: premium('parents'),
        self: part('self', checkupSelf, d.medicalSelf, d.selfSenior),
        parents: part('parents', checkupParents, d.medicalParents, d.parentsSenior),
    };
};

/**
 * Interest for late filing (234A) and for short or late advance tax (234B, 234C).
 * Assumes any self-assessment tax is paid in the month of filing, which is the usual case.
 */
const interestDue = (
    tax: number, tds: number, payments: ReturnData['taxes']['payments'], senior: boolean, filedOn: string, rules: YearRules,
) => {
    const paidBy = (date: string) => sum(payments.filter(p => p.date && p.date <= date), p => p.amount);
    const assessed = tax - tds;
    const s234A = floorTo100(assessed - paidBy(rules.dueDate)) * 0.01 * monthsBetween(nextDay(rules.dueDate), filedOn);

    // Resident seniors without business income don't have to pay advance tax.
    if (senior || assessed < rules.advanceTaxThreshold) return { s234A: Math.round(s234A), s234B: 0, s234C: 0 };

    const advance = paidBy(rules.fyEnd);
    const s234B = advance < assessed * 0.9
        ? floorTo100(assessed - advance) * 0.01 * monthsBetween(nextDay(rules.fyEnd), filedOn) : 0;

    const start = Number(rules.fyStart.slice(0, 4));
    const instalments: [string, number, number, number][] = [
        // date, share due, share that avoids interest, months charged
        [`${start}-06-15`, 0.15, 0.12, 3],
        [`${start}-09-15`, 0.45, 0.36, 3],
        [`${start}-12-15`, 0.75, 0.75, 3],
        [`${start + 1}-03-15`, 1, 1, 1],
    ];
    const s234C = sum(instalments, ([date, due, safe, months]) =>
        paidBy(date) >= assessed * safe ? 0 : floorTo100(assessed * due - paidBy(date)) * 0.01 * months);
    return { s234A: Math.round(s234A), s234B: Math.round(s234B), s234C: Math.round(s234C) };
};

/** `otherOldDeductions` is for the planner: old regime claims, such as 80E, that the return doesn't ask about yet. */
export const compute = (data: ReturnData, dob: string, regime: Regime, rules: YearRules, filedOn: string, otherOldDeductions = 0): Computation => {
    const r = rules[regime];
    const isOld = regime === 'old';
    const { salary: s, house: h, other: o, deductions: d, taxes } = data;
    const band = ageBand(dob, rules);
    const senior = band !== 'regular';
    const slabs = r.slabs[band] ?? r.slabs.regular;

    // Salary
    const grossSalary = s.salary + s.perquisites + s.profitsInLieu;
    const hra = isOld ? hraExemption(s) : 0;
    const netSalary = Math.max(0, grossSalary - hra);
    const standardDeduction = Math.min(r.standardDeduction, netSalary);
    const professionalTax = isOld
        ? Math.min(s.professionalTax, rules.limits.professionalTax, netSalary - standardDeduction) : 0;
    const salaryIncome = netSalary - standardDeduction - professionalTax;

    // House property
    const loanInterest = sum(h.loans, l => l.interest);
    const netAnnualValue = h.type === 'let' ? Math.max(0, h.rent - h.municipalTax) : 0;
    const repairs = Math.round(netAnnualValue * 0.3);
    const houseInterest = h.type === 'let' ? loanInterest
        : h.type === 'self' && isOld ? Math.min(loanInterest, rules.limits.selfOccupiedInterest) : 0;
    const houseIncome = netAnnualValue - repairs - houseInterest;
    // A loss reduces other income only in the old regime, and only up to the limit.
    const setOff = houseIncome >= 0 ? houseIncome : isOld ? Math.max(houseIncome, -rules.limits.housePropertyLossSetOff) : 0;

    // Other sources
    const dividends = sum(o.dividends, n => n);
    const familyPensionDeduction = Math.min(Math.round(o.familyPension / 3), r.familyPensionMax);
    const otherIncome = o.savingsInterest + o.depositInterest + o.refundInterest + o.familyPension + o.anyOther
        + dividends - familyPensionDeduction;

    // Listed-share gains up to the 112A limit are tax free and reported separately.
    const ltcg = Math.max(0, data.ltcg.sale - data.ltcg.cost);
    const grossTotalIncome = Math.max(0, salaryIncome + setOff + otherIncome);

    // Deductions
    const npsRate = r.employerNpsRate[isGovernment(s.employerCategory) ? 'government' : 'other'];
    const health = healthDeduction(d, rules);
    const claims = {
        s80C: isOld ? Math.min(sum(d.investments, i => i.amount), rules.limits.section80C) : 0,
        s80CCD1B: isOld ? Math.min(d.ownNps, rules.limits.section80CCD1B) : 0,
        s80CCD2: isPensioner(s.employerCategory) ? 0 : Math.min(s.employerNps, Math.round(s.basicAndDa * npsRate)),
        s80D: isOld ? health.self + health.parents : 0,
        s80G: isOld ? sum(eligibleDonations(d.donations, rules.limits.donationCash), n => n) : 0,
        s80TTA: isOld && !senior ? Math.min(o.savingsInterest, rules.limits.section80TTA) : 0,
        s80TTB: isOld && senior ? Math.min(o.savingsInterest + o.depositInterest, rules.limits.section80TTB) : 0,
        other: isOld ? otherOldDeductions : 0,
    };
    let room = grossTotalIncome;
    const deductions = { ...claims };
    for (const key of Object.keys(claims) as (keyof typeof claims)[]) {
        deductions[key] = Math.min(claims[key], room);
        room -= deductions[key];
    }
    const totalDeductions = grossTotalIncome - room;
    const taxableIncome = roundTo10(room);

    // Tax
    const tax = slabTax(taxableIncome, slabs);
    // The old regime tests the rebate limit including 112A gains, the new regime without them.
    const rebateIncome = taxableIncome + (isOld ? ltcg : 0);
    const { incomeLimit, max, marginalRelief } = r.rebate;
    const rebate = rebateIncome <= incomeLimit ? Math.min(tax, max)
        : marginalRelief ? Math.max(0, tax - (taxableIncome - incomeLimit)) : 0;
    const afterRebate = tax - rebate;
    const surcharge = surchargeOn(taxableIncome, afterRebate, r.surcharge, slabs);
    const cess = Math.round((afterRebate + surcharge) * rules.cessRate);
    const taxLiability = afterRebate + surcharge + cess;

    // Paid so far, late fee and interest
    const tds = sum(taxes.salaryTds, t => t.tds) + sum(taxes.otherTds, t => t.tds);
    const advanceTax = sum(taxes.payments.filter(p => p.date && p.date <= rules.fyEnd), p => p.amount);
    const selfAssessmentTax = sum(taxes.payments, p => p.amount) - advanceTax;
    const interest = interestDue(taxLiability, tds, taxes.payments, senior, filedOn, rules);
    const mustFile = grossTotalIncome + ltcg > slabs[0][0];
    const lateFee = filedOn > rules.dueDate && mustFile
        ? (taxableIncome <= rules.lateFee.smallIncomeLimit ? rules.lateFee.small : rules.lateFee.regular) : 0;
    const totalPayable = taxLiability + interest.s234A + interest.s234B + interest.s234C + lateFee;
    const taxesPaid = tds + advanceTax + selfAssessmentTax;

    return {
        regime, grossSalary, hraExemption: hra, netSalary, standardDeduction, professionalTax, salaryIncome,
        house: { netAnnualValue, repairs, interest: houseInterest, income: houseIncome, setOff },
        dividends, familyPensionDeduction, otherIncome, ltcg, grossTotalIncome, deductions, totalDeductions,
        taxableIncome, slabTax: tax, rebate, surcharge, cess, taxLiability, interest, lateFee, totalPayable,
        tds, advanceTax, selfAssessmentTax, taxesPaid, balance: roundTo10(totalPayable - taxesPaid),
    };
};
