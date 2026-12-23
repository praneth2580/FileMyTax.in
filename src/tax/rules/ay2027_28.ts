import { ay2026_27 } from './ay2026_27';
import type { YearRules } from './types';

/**
 * Income earned 1 Apr 2026 - 31 Mar 2027 ("tax year 2026-27", Income-tax Act 2025).
 * For planning only: there is no return for it yet, so it isn't listed in YEARS.
 *
 * Budget 2026 left slabs, rebate, standard deduction and deduction limits as they were. This, and the
 * wider list of HRA cities in the Income-tax Rules 2026, comes from press and professional summaries;
 * check it against the official text before using this file for filing. The due date is the usual one.
 */
export const ay2027_28: YearRules = {
    ...ay2026_27,
    id: '2027-28',
    label: 'April 2026 to March 2027',
    fyStart: '2026-04-01',
    fyEnd: '2027-03-31',
    dueDate: '2027-07-31',
    belatedDeadline: '2027-12-31',
    seniorBornOnOrBefore: '1967-04-01',
    superSeniorBornOnOrBefore: '1947-04-01',
};

/** Limits only the planner uses so far. The education loan deduction has no upper limit. */
export const PLAN_LIMITS = {
    disability: 75000,
    severeDisability: 125000,
    rentWithoutHra: 60000,
    /** Tax free per meal on an employer's food card, in both regimes from this year. */
    meal: 200,
};

/** Rent up to half of basic pay can count in these cities, and 40% elsewhere. */
export const HRA_HALF_CITIES = ['Ahmedabad', 'Bengaluru', 'Chennai', 'Delhi', 'Hyderabad', 'Kolkata', 'Mumbai', 'Pune'];
