import { emptyReturnData, type Regime, type ReturnData } from '../filing/model';
import { compute, isPensioner, type Computation } from '../tax/compute';
import { ay2027_28 as rules, HRA_HALF_CITIES } from '../tax/rules/ay2027_28';

export { rules as planRules };

/** Rupees a month, the way a payslip shows them. */
export interface Split { basic: number; hra: number; employerPf: number; gratuity: number; ownPf: number }

export interface Plan {
    payKind: 'ctc' | 'monthly';
    /** Yearly for a CTC, monthly for a payslip. */
    pay: number;
    /** Null while we're using a typical split. */
    split: Split | null;
    home: '' | 'rent' | 'parents' | 'own' | 'free';
    /** Rupees a month. */
    rent: number;
    city: string;
    loanInterest: number;
    loanPrincipal: number;
    invested: number;
    health: number;
    parentsHealth: number;
    parentsSenior: boolean;
    ownNps: number;
}

export const emptyPlan = (): Plan => ({
    payKind: 'ctc', pay: 0, split: null, home: '', rent: 0, city: '', loanInterest: 0, loanPrincipal: 0,
    invested: 0, health: 0, parentsHealth: 0, parentsSenior: false, ownNps: 0,
});

/** A common way to split pay: half is basic, 40% of that is HRA, 12% PF from each side, 4.81% gratuity. */
export const typicalSplit = ({ payKind, pay }: Pick<Plan, 'payKind' | 'pay'>): Split => {
    const basic = Math.round((payKind === 'ctc' ? pay / 12 : pay) / 2);
    const ctc = payKind === 'ctc';
    const pf = Math.round(basic * 0.12);
    return { basic, hra: Math.round(basic * 0.4), employerPf: ctc ? pf : 0, gratuity: ctc ? Math.round(basic * 0.0481) : 0, ownPf: pf };
};

export const splitOf = (p: Plan) => p.split ?? typicalSplit(p);

/** Monthly pay before tax, without what the employer sets aside. */
export const monthlyGross = (p: Plan) => {
    if (p.payKind === 'monthly') return p.pay;
    const s = splitOf(p);
    return Math.max(0, Math.round(p.pay / 12) - s.employerPf - s.gratuity);
};

export const splitError = (p: Plan) => {
    const s = splitOf(p);
    return s.basic === 0 ? 'Enter your basic pay.'
        : s.basic + s.hra > monthlyGross(p) ? 'Basic and HRA add up to more than your monthly pay. Check the amounts.' : undefined;
};

/** What a plan would look like as a return. */
export const toReturn = (p: Plan, employerCategory = 'OTH'): ReturnData => {
    const s = splitOf(p);
    const d = emptyReturnData();
    Object.assign(d.salary, {
        employerCategory: !employerCategory || isPensioner(employerCategory) ? 'OTH' : employerCategory,
        salary: monthlyGross(p) * 12, basicAndDa: s.basic * 12, hraReceived: s.hra * 12,
        rentPaid: p.home === 'rent' ? p.rent * 12 : 0, metro: HRA_HALF_CITIES.includes(p.city),
    });
    if (p.home === 'own') {
        d.house.type = 'self';
        d.house.loans = [{ lender: '', accountNo: '', date: '', amount: 0, outstanding: 0, interest: p.loanInterest }];
    }
    const savings = s.ownPf * 12 + p.invested + (p.home === 'own' ? p.loanPrincipal : 0);
    d.deductions.investments = [{ description: '', reference: '', amount: savings }];
    d.deductions.ownNps = p.ownNps;
    d.deductions.parentsSenior = p.parentsSenior;
    d.deductions.insurance = [
        { who: 'self', insurer: '', policyNo: '', amount: p.health }, { who: 'parents', insurer: '', policyNo: '', amount: p.parentsHealth },
    ];
    return d;
};

export interface Step {
    id: 'nps' | 'hra' | 'parents' | 'claims' | 'tell' | 'ontime';
    /** Rupees of tax over a full year. */
    saving?: number;
    /** Rupees that would have to be put aside to get there. */
    cost?: number;
    /** A monthly figure the step talks about. */
    monthly?: number;
    /** For NPS: the regime the saving is in, and the share of basic pay it allows. */
    regime?: Regime;
    share?: number;
    /** What starting next month would still save by 31 March. */
    thisYear?: number;
}

export interface Advice {
    both: Record<Regime, Computation>;
    best: Regime;
    tax: number;
    /** What the old regime takes off for rent, home loan, PF and the rest. */
    oldClaims: number;
    /** Even full 80C, health cover and NPS can't make the old regime cheaper. */
    claimsUseless: boolean;
    steps: Step[];
}

/** Whole months from next month to 31 March. */
export const monthsLeft = (today: string) => {
    if (today < rules.fyStart) return 12;
    if (today > rules.fyEnd) return 0;
    const month = Number(today.slice(5, 7));
    return month <= 3 ? 3 - month : 15 - month;
};

export const advise = (p: Plan, dob: string, today: string, employerCategory?: string): Advice => {
    const base = toReturn(p, employerCategory);
    const run = (d: ReturnData, regime: Regime) => compute(d, dob, regime, rules, rules.dueDate);
    const lowest = (d: ReturnData) => Math.min(run(d, 'new').taxLiability, run(d, 'old').taxLiability);
    const edit = (change: (d: ReturnData) => void) => { const d = structuredClone(base); change(d); return d; };

    const both = { new: run(base, 'new'), old: run(base, 'old') };
    // On a tie the new regime wins: it needs no proofs.
    const best: Regime = both.old.taxLiability < both.new.taxLiability ? 'old' : 'new';
    const tax = both[best].taxLiability;
    const { limits } = rules;
    const s = splitOf(p);
    const steps: Step[] = [];
    let claimsUseless = false;

    if (tax > 0) {
        // Employer PF and NPS together are only tax free up to 7.5 lakh a year.
        const room = Math.max(0, 750000 - s.employerPf * 12);
        const kind = base.salary.employerCategory === 'CGOV' || base.salary.employerCategory === 'SGOV' ? 'government' : 'other';
        const withNps = (amount: number) => edit(d => { d.salary.employerNps = amount; });
        // Each regime counts a different share of basic pay, so never suggest more than the winning one allows.
        const [nps] = (['new', 'old'] as const).map(regime => {
            const share = rules[regime].employerNpsRate[kind];
            const amount = Math.min(Math.round(s.basic * 12 * share), room);
            return { regime, share, amount, saving: tax - run(withNps(amount), regime).taxLiability };
        }).sort((a, b) => b.saving - a.saving);
        if (nps.saving > 0) steps.push({
            id: 'nps', saving: nps.saving, monthly: Math.round(nps.amount / 12), regime: nps.regime, share: nps.share,
            thisYear: tax - lowest(withNps(Math.round(nps.amount * monthsLeft(today) / 12))),
        });

        const hra = Math.min(Math.round(s.basic * (base.salary.metro ? 0.5 : 0.4)), monthlyGross(p) - s.basic);
        if (p.home === 'rent' && s.hra === 0 && hra > 0) {
            const saving = tax - lowest(edit(d => { d.salary.hraReceived = hra * 12; }));
            if (saving > 0) steps.push({ id: 'hra', saving, monthly: hra });
        }
        if (p.home === 'parents' && s.hra > 0) {
            const rent = s.hra + Math.round(s.basic * 0.1);
            const saving = tax - lowest(edit(d => { d.salary.rentPaid = rent * 12; }));
            if (saving > 0) steps.push({ id: 'parents', saving, monthly: rent });
        }

        const used = both.old.deductions;
        const cost = Math.max(0, limits.section80C - base.deductions.investments[0].amount)
            + Math.max(0, limits.section80CCD1B - p.ownNps) + Math.max(0, limits.section80D - p.health);
        const saving = tax - lowest(edit(d => {
            d.deductions.investments[0].amount = Math.max(d.deductions.investments[0].amount, limits.section80C);
            d.deductions.ownNps = Math.max(p.ownNps, limits.section80CCD1B);
            d.deductions.insurance[0].amount = Math.max(p.health, limits.section80D);
        }));
        if (saving > 0) steps.push({ id: 'claims', saving, cost });
        else claimsUseless = used.s80C + used.s80D + used.s80CCD1B < limits.section80C + limits.section80CCD1B + limits.section80D;
        steps.sort((a, b) => (b.saving ?? 0) - (a.saving ?? 0));
    }
    if (best === 'old') steps.unshift({ id: 'tell' });
    steps.push({ id: 'ontime' });

    const oldClaims = both.old.hraExemption + both.old.totalDeductions + both.old.house.interest;
    return { both, best, tax, oldClaims, claimsUseless, steps };
};
