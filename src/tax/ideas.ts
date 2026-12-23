import { rupees } from '../filing/dates';
import type { ReturnData } from '../filing/model';
import { compute, isPensioner } from './compute';
import type { YearRules } from './rules';

export interface Idea {
    id: string;
    title: string;
    detail: string;
    /** Rupees, worked out by the same engine as the return. */
    saving?: number;
    /** The question to open to act on it. */
    question?: string;
    action?: string;
    /** Needs something that only the income tax portal shows. */
    portal?: boolean;
}

interface Input { data: ReturnData; dob: string; rules: YearRules; filedOn: string; hasJob: boolean }

/** Lawful ways to pay less: things to check on this return, and habits for the next one. */
export const savingIdeas = ({ data, dob, rules, filedOn, hasJob }: Input): { now: Idea[]; next: Idea[] } => {
    const late = filedOn > rules.dueDate;
    const run = (d: ReturnData, regime: 'old' | 'new') => compute(d, dob, regime, rules, filedOn);
    const cheapest = (d: ReturnData) => (late ? run(d, 'new') : [run(d, 'new'), run(d, 'old')].sort((a, b) => a.totalPayable - b.totalPayable)[0]);
    const c = cheapest(data);
    const { limits, lateFee } = rules;
    const works = hasJob && !isPensioner(data.salary.employerCategory);
    const now: Idea[] = [];
    const next: Idea[] = [];

    if (works) {
        const over = c.taxableIncome - lateFee.smallIncomeLimit;
        const feeCouldDrop = c.lateFee === lateFee.regular && over > 0 && over <= 100000;
        now.push({
            id: 'ctc', title: 'Make sure you didn\'t enter your CTC',
            detail: 'Your CTC often includes your employer\'s PF payment and gratuity, which don\'t belong in the salary you enter. Use the section 17(1) figure in Form 16 instead.'
                + (feeCouldDrop ? ` You're only ${rupees(over)} above the ${rupees(lateFee.smallIncomeLimit)} line. If your real taxable income is at or below it, the late fee drops from ${rupees(lateFee.regular)} to ${rupees(lateFee.small)}.` : ''),
            saving: feeCouldDrop ? lateFee.regular - lateFee.small : undefined, question: 'salary', action: 'Check my salary',
        });
    }

    if (!late) {
        const picked = run(data, data.regime).totalPayable - c.totalPayable;
        if (picked > 0) now.push({
            id: 'regime', title: `Switch to the ${c.regime} regime`, detail: 'With the same answers, it costs you less.',
            saving: picked, question: 'regime', action: 'Compare the two',
        });

        const filled = structuredClone(data);
        filled.deductions.investments = [{ description: '', reference: '', amount: limits.section80C }];
        filled.deductions.ownNps = limits.section80CCD1B;
        filled.deductions.insurance.push({ who: 'self', insurer: '', policyNo: '', amount: limits.section80DSenior });
        const more = c.totalPayable - cheapest(filled).totalPayable;
        if (more > 0) now.push({
            id: 'claims', title: 'Add everything you already paid for',
            detail: 'PF, life insurance, school fees, health insurance and your own NPS all count in the old regime, if you paid them by 31 March. The saving shown is the most you\'d get with 80C, 80D and 80CCD(1B) claimed in full.',
            saving: more, question: 'savings', action: 'Add my savings',
        });
        if (hasJob && data.salary.rentPaid === 0 && c.taxLiability > 0) now.push({
            id: 'hra', title: 'Did you pay rent?', detail: 'If your salary includes HRA, part of it can be tax free in the old regime. You\'ll need rent receipts.',
            question: 'job-more', action: 'Add my rent',
        });
    }

    if (works && data.salary.employerNps === 0 && c.taxLiability > 0) now.push({
        id: 'enps', title: 'Look for employer NPS on your payslip', detail: 'If your employer paid into NPS for you last year, that lowers your tax in both regimes.',
        question: 'job-more', action: 'Add employer NPS',
    });
    if (c.tds === 0) now.push({
        id: 'tds', title: 'Look for tax you\'ve already paid', detail: 'Your employer or bank may have cut TDS. Form 26AS on the income tax portal lists it all. It comes off your bill, and any extra comes back to you.',
        question: 'paid', action: 'Add tax already paid', portal: true,
    });
    if (late && c.totalPayable > c.taxesPaid && c.interest.s234A + c.interest.s234B > 0) now.push({
        id: 'soon', title: 'Pay and file this month', detail: 'Interest is added for every month, or part of a month, that the tax stays unpaid.',
    });

    next.push({
        id: 'on-time', title: 'File by the due date', detail: 'It\'s usually 31 July. Filing on time means no late fee, and you can choose the old regime if it suits you better.',
        saving: c.lateFee || undefined,
    });
    if (works && data.salary.employerNps === 0 && c.taxLiability > 0) {
        const share = Math.round(data.salary.basicAndDa * rules.new.employerNpsRate.other);
        const withNps = { ...data, salary: { ...data.salary, employerNps: share } };
        next.push({
            id: 'ask-nps', title: 'Ask your employer to pay part of your salary into NPS',
            detail: 'Up to 14% of your basic salary can go in untaxed in the new regime. The money is mostly locked in until you retire, so only do this if you can spare it.',
            saving: run(data, 'new').taxLiability - run(withNps, 'new').taxLiability || undefined,
        });
    }
    if (late) next.push({
        id: 'proofs', title: 'Keep proofs through the year', detail: 'Rent receipts, insurance and PF only help in the old regime, and only if you file on time. With them ready, I can compare both for you.',
    });
    return { now, next };
};
