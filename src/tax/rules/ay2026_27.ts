import type { YearRules } from './types';

/**
 * AY 2026-27 (income earned 1 Apr 2025 - 31 Mar 2026), Income-tax Act 1961.
 *
 * Sources:
 * - Slabs, 87A, surcharge, cess: incometax.gov.in "Salaried Individuals for AY 2026-27"
 * - Standard deduction, limits, age cut-offs, regime restrictions:
 *   CBDT e-Filing ITR-1 Validation Rules AY 2026-27 (rules 1-16, 48, 54, 112-115, 120, 127-136, 151-173, 191, 214-216)
 * - Late fee (234F) and belated deadline: incometaxindia.gov.in FAQs
 */
export const ay2026_27: YearRules = {
    id: '2026-27',
    label: 'AY 2026-27 (FY 2025-26)',
    fyStart: '2025-04-01',
    fyEnd: '2026-03-31',
    dueDate: '2026-07-31',
    belatedDeadline: '2026-12-31',
    seniorBornOnOrBefore: '1966-04-01',
    superSeniorBornOnOrBefore: '1946-04-01',
    cessRate: 0.04,
    new: {
        slabs: {
            regular: [[400000, 0], [800000, 0.05], [1200000, 0.1], [1600000, 0.15], [2000000, 0.2], [2400000, 0.25], [Infinity, 0.3]],
        },
        rebate: { incomeLimit: 1200000, max: 60000, marginalRelief: true },
        surcharge: [[5000000, 0], [10000000, 0.1], [20000000, 0.15], [Infinity, 0.25]],
        standardDeduction: 75000,
        familyPensionMax: 25000,
        employerNpsRate: { government: 0.14, other: 0.14 },
    },
    old: {
        slabs: {
            regular: [[250000, 0], [500000, 0.05], [1000000, 0.2], [Infinity, 0.3]],
            senior: [[300000, 0], [500000, 0.05], [1000000, 0.2], [Infinity, 0.3]],
            superSenior: [[500000, 0], [1000000, 0.2], [Infinity, 0.3]],
        },
        rebate: { incomeLimit: 500000, max: 12500, marginalRelief: false },
        surcharge: [[5000000, 0], [10000000, 0.1], [20000000, 0.15], [50000000, 0.25], [Infinity, 0.37]],
        standardDeduction: 50000,
        familyPensionMax: 15000,
        employerNpsRate: { government: 0.14, other: 0.1 },
    },
    limits: {
        professionalTax: 5000,
        selfOccupiedInterest: 200000,
        housePropertyLossSetOff: 200000,
        section80C: 150000,
        section80CCD1B: 50000,
        section80D: 25000,
        section80DSenior: 50000,
        preventiveCheckup: 5000,
        section80TTA: 10000,
        section80TTB: 50000,
        donationCash: 2000,
        ltcg112A: 125000,
        itr1TotalIncome: 5000000,
    },
    lateFee: { smallIncomeLimit: 500000, small: 1000, regular: 5000 },
    advanceTaxThreshold: 10000,
};
