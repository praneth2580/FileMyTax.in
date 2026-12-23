import { describe, expect, it } from 'vitest';
import { reminders, toCalendar } from './calendar';
import { advise, emptyPlan, monthlyGross, monthsLeft, splitError, typicalSplit, type Plan } from './plan';

const TODAY = '2026-12-23';
const plan = (change: Partial<Plan>): Plan => ({ ...emptyPlan(), ...change });
const ask = (change: Partial<Plan>) => advise(plan(change), '1990-01-01', TODAY);
const step = (change: Partial<Plan>, id: string) => ask(change).steps.find(s => s.id === id);

describe('pay split', () => {
    it('takes employer PF and gratuity out of a CTC', () => {
        const p = plan({ pay: 600000 });
        expect(typicalSplit(p)).toEqual({ basic: 25000, hra: 10000, employerPf: 3000, gratuity: 1203, ownPf: 3000 });
        expect(monthlyGross(p)).toBe(45797);
    });
    it('uses a payslip figure as it is', () => expect(monthlyGross(plan({ payKind: 'monthly', pay: 50000 }))).toBe(50000));
    it('rejects parts bigger than the whole', () => {
        const split = { basic: 40000, hra: 20000, employerPf: 0, gratuity: 0, ownPf: 0 };
        expect(splitError(plan({ payKind: 'monthly', pay: 50000, split }))).toBeTruthy();
        expect(splitError(plan({ payKind: 'monthly', pay: 60000, split }))).toBeUndefined();
    });
});

describe('ways to keep tax from building up', () => {
    const steps = (change: Partial<Plan>) => ask(change).steps.map(s => s.id);

    it('prices a food card in the new regime', () => {
        // 52,800 off a taxable 23,25,000, in the 25% layer, plus cess.
        expect(step({ payKind: 'monthly', pay: 200000 }, 'meal')).toMatchObject({ saving: 13728, monthly: 4400 });
    });
    it('prices all the steps together, not as a simple sum', () => {
        const a = ask({ payKind: 'monthly', pay: 112500 });
        expect(a.steps.reduce((t, s) => t + (s.saving ?? 0), 0)).toBeGreaterThan(a.tax);
        expect(a.lowestTax).toBe(0);
    });
    it('counts rent without HRA under 80GG limits', () => {
        const split = { basic: 50000, hra: 0, employerPf: 0, gratuity: 0, ownPf: 0 };
        const base = { payKind: 'monthly', pay: 100000, home: 'rent', city: 'Pune', split } as const;
        expect(ask({ ...base, rent: 30000 }).other.rent).toBe(60000);
        expect(ask({ ...base, rent: 8000 }).other.rent).toBe(0);
        // The two rent claims can't be used together.
        expect(ask({ ...base, rent: 30000, split: { ...split, hra: 10000 } }).other.rent).toBe(0);
    });
    it('takes education loan interest and disability off in the old regime only', () => {
        const pay = { payKind: 'monthly', pay: 150000 } as const;
        const before = ask(pay);
        const after = ask({ ...pay, situations: ['education', 'disabledSelf'], educationInterest: 100000, severeSelf: true });
        expect(before.both.old.taxableIncome - after.both.old.taxableIncome).toBe(225000);
        expect(after.both.new.taxLiability).toBe(before.both.new.taxLiability);
        // Amounts left behind by an unticked choice must not count.
        expect(ask({ ...pay, educationInterest: 100000, bankInterest: 500000 }).both).toEqual(before.both);
    });
    it('suggests Form 121 only when no tax is due, and advance tax only when enough is', () => {
        const interest = { situations: ['interest' as const], bankInterest: 200000 };
        expect(steps({ pay: 600000, ...interest })).toContain('form121');
        const high = steps({ payKind: 'monthly', pay: 200000, ...interest });
        expect(high).toContain('advance');
        expect(high).not.toContain('form121');
    });
    it('makes a valid calendar without dates that have passed', () => {
        const dates = reminders(ask({ payKind: 'monthly', pay: 200000 }), '2027-03-20');
        expect(dates.every(d => d.date >= '2027-03-20')).toBe(true);
        const ics = toCalendar(dates);
        expect(ics).toMatch(/^BEGIN:VCALENDAR\r\nVERSION:2\.0\r\n/);
        expect(ics).toContain('DTSTART;VALUE=DATE:20270701');
        expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(dates.length);
    });
});

describe('advice', () => {
    it('tells someone with no tax to do nothing but file on time', () => {
        const a = ask({ pay: 600000, home: 'rent', rent: 15000, city: 'Pune' });
        expect(a.tax).toBe(0);
        expect(a.steps.map(s => s.id)).toEqual(['ontime']);
    });

    it('finds that employer NPS clears the tax on 13.5 lakh', () => {
        // Taxable 12,75,000: 71,250 + 4% cess. Taking 94,500 off brings it under the 12 lakh rebate limit.
        const nps = step({ payKind: 'monthly', pay: 112500 }, 'nps');
        expect(nps).toMatchObject({ saving: 74100, monthly: 7875 });
        expect(nps?.thisYear).toBeLessThan(74100);
    });

    it('does not suggest buying 80C products when they cannot help', () => {
        const a = ask({ payKind: 'monthly', pay: 150000 });
        expect(a.best).toBe('new');
        expect(a.claimsUseless).toBe(true);
        expect(a.steps.some(s => s.id === 'claims')).toBe(false);
    });

    it('picks the old regime for high rent and a full set of claims', () => {
        const a = ask({
            payKind: 'monthly', pay: 125000, home: 'rent', rent: 45000, city: 'Mumbai', invested: 100000, ownNps: 50000, health: 25000,
            split: { basic: 62500, hra: 31250, employerPf: 0, gratuity: 0, ownPf: 7500 },
        });
        expect(a.both.old.hraExemption).toBe(375000);
        expect(a.best).toBe('old');
        expect(a.steps[0].id).toBe('tell');
        // Only 10% of basic pay counts in the old regime, so don't suggest the new regime's 14%.
        expect(a.steps.find(s => s.id === 'nps')).toMatchObject({ regime: 'old', share: 0.1, monthly: 6250 });
    });

    it('gives Bengaluru the higher rent limit', () => {
        const rent = { payKind: 'monthly', pay: 200000, home: 'rent', rent: 90000, split: { basic: 100000, hra: 60000, employerPf: 0, gratuity: 0, ownPf: 0 } } as const;
        expect(ask({ ...rent, city: 'Bengaluru' }).both.old.hraExemption).toBe(600000);
        expect(ask({ ...rent, city: 'other' }).both.old.hraExemption).toBe(480000);
    });
});

it('counts the pay months left', () => {
    expect(['2026-04-10', '2026-12-23', '2027-02-01', '2027-03-05', '2027-04-01'].map(monthsLeft)).toEqual([11, 3, 1, 0, 0]);
});
