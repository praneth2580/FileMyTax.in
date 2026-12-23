import { describe, expect, it } from 'vitest';
import { emptyReturnData, type ReturnData } from '../filing/model';
import { compute, slabTax, surchargeOn } from './compute';
import { ay2026_27 as rules } from './rules/ay2026_27';

const ON_TIME = '2026-07-15';
const ADULT = '1990-05-10';
const make = (edit: (d: ReturnData) => void) => { const d = emptyReturnData(); edit(d); return d; };
const withTaxable = (income: number) => make(d => { d.other.anyOther = income; });

describe('new regime', () => {
    // Table in the Finance Minister's 2025-26 budget speech: income, slab tax, rebate, tax after rebate.
    it.each([
        [800000, 20000, 20000, 0],
        [900000, 30000, 30000, 0],
        [1000000, 40000, 40000, 0],
        [1100000, 50000, 50000, 0],
        [1200000, 60000, 60000, 0],
        [1600000, 120000, 0, 120000],
        [2000000, 200000, 0, 200000],
        [2400000, 300000, 0, 300000],
        [5000000, 1080000, 0, 1080000],
    ])('matches the official table at %i', (income, tax, rebate, final) => {
        const c = compute(withTaxable(income), ADULT, 'new', rules, ON_TIME);
        expect([c.slabTax, c.rebate, c.slabTax - c.rebate]).toEqual([tax, rebate, final]);
    });

    it('gives salaried people no tax up to 12.75 lakh', () => {
        const c = compute(make(d => { d.salary.salary = 1275000; }), ADULT, 'new', rules, ON_TIME);
        expect(c.taxableIncome).toBe(1200000);
        expect(c.taxLiability).toBe(0);
    });

    it('applies marginal relief up to the 12,70,590 limit in CBDT validation rule 191', () => {
        const at = (n: number) => compute(withTaxable(n), ADULT, 'new', rules, ON_TIME);
        expect(at(1210000).slabTax - at(1210000).rebate).toBe(10000);
        expect(at(1270580).rebate).toBeGreaterThan(0);
        expect(at(1270600).rebate).toBe(0);
    });

    it('ignores HRA, professional tax, 80C and self-occupied loan interest', () => {
        const c = compute(make(d => {
            Object.assign(d.salary, { salary: 1500000, basicAndDa: 700000, hraReceived: 200000, rentPaid: 240000, professionalTax: 2500 });
            d.deductions.investments = [{ description: 'PPF', reference: '1', amount: 150000 }];
            d.house = { ...d.house, type: 'self', loans: [{ lender: 'A', accountNo: '1', date: '2020-01-01', amount: 1, outstanding: 1, interest: 200000 }] };
        }), ADULT, 'new', rules, ON_TIME);
        expect(c.taxableIncome).toBe(1425000);
    });
});

describe('old regime', () => {
    it('applies slabs by age', () => {
        const tax = (dob: string) => compute(withTaxable(1000000), dob, 'old', rules, ON_TIME).slabTax;
        expect([tax(ADULT), tax('1966-04-01'), tax('1946-04-01')]).toEqual([112500, 110000, 100000]);
        expect(tax('1966-04-02')).toBe(112500);
    });

    it('rebates tax up to 5 lakh and nothing above it', () => {
        expect(compute(withTaxable(500000), ADULT, 'old', rules, ON_TIME).taxLiability).toBe(0);
        expect(compute(withTaxable(500010), ADULT, 'old', rules, ON_TIME).rebate).toBe(0);
    });

    it('computes a full salaried return', () => {
        const c = compute(make(d => {
            Object.assign(d.salary, { salary: 1200000, basicAndDa: 600000, hraReceived: 240000, rentPaid: 240000, metro: true, professionalTax: 2400 });
            d.other.savingsInterest = 15000;
            d.deductions.investments = [{ description: 'PPF', reference: '1', amount: 200000 }];
            d.deductions.ownNps = 60000;
            d.deductions.insurance = [
                { who: 'self', insurer: 'A', policyNo: '1', amount: 30000 },
                { who: 'parents', insurer: 'A', policyNo: '2', amount: 40000 },
            ];
            d.deductions.parentsSenior = true;
        }), ADULT, 'old', rules, ON_TIME);
        expect(c.hraExemption).toBe(180000); // rent 2,40,000 less 10% of basic
        expect(c.salaryIncome).toBe(967600);
        expect(c.deductions).toMatchObject({ s80C: 150000, s80CCD1B: 50000, s80D: 65000, s80TTA: 10000 });
        expect(c.taxableIncome).toBe(707600);
        expect(c.slabTax).toBe(54020);
        expect(c.cess).toBe(2161);
    });

    it('caps house loss set-off and deductions at income', () => {
        const loan = { lender: 'A', accountNo: '1', date: '2020-01-01', amount: 1, outstanding: 1, interest: 500000 };
        const data = make(d => {
            d.other.anyOther = 300000;
            d.house = { ...d.house, type: 'let', rent: 100000, loans: [loan] };
            d.deductions.investments = [{ description: 'PPF', reference: '1', amount: 150000 }];
        });
        const old = compute(data, ADULT, 'old', rules, ON_TIME);
        expect(old.house).toMatchObject({ income: -430000, setOff: -200000 });
        expect(old.totalDeductions).toBe(100000);
        expect(compute(data, ADULT, 'new', rules, ON_TIME).house.setOff).toBe(0);
    });

    it('drops cash donations above 2,000 and halves 50% donations', () => {
        const base = { name: 'X', address: '', city: '', state: '', pin: '', transactionRef: '', ifsc: '' };
        const c = compute(make(d => {
            d.other.anyOther = 900000;
            d.deductions.donations = [
                { ...base, pan: 'AAAAA1111A', rate: '100', cash: 5000, other: 0 },
                { ...base, pan: 'BBBBB1111B', rate: '50', cash: 0, other: 10000 },
            ];
        }), ADULT, 'old', rules, ON_TIME);
        expect(c.deductions.s80G).toBe(5000);
    });
});

describe('surcharge', () => {
    it('limits surcharge just above 50 lakh', () => {
        const bands = rules.new.slabs.regular;
        const tax = slabTax(5010000, bands);
        expect(tax + surchargeOn(5010000, tax, rules.new.surcharge, bands)).toBe(1080000 + 10000);
    });
});

describe('late filing', () => {
    const salaried = (tds: number) => make(d => {
        d.salary.salary = 2075000;
        d.taxes.salaryTds = [{ tan: 'MUMA12345B', name: 'A', income: 2075000, tds }];
    });

    it('charges only the late fee when tax is already covered', () => {
        const c = compute(salaried(208000), ADULT, 'new', rules, '2026-12-23');
        expect(c.lateFee).toBe(5000);
        expect(c.interest).toEqual({ s234A: 0, s234B: 0, s234C: 0 });
        expect(c.balance).toBe(5000);
    });

    it('charges the smaller fee up to 5 lakh and none below the exemption limit', () => {
        expect(compute(withTaxable(450000), ADULT, 'new', rules, '2026-12-23').lateFee).toBe(1000);
        expect(compute(withTaxable(400000), ADULT, 'new', rules, '2026-12-23').lateFee).toBe(0);
    });

    it('adds interest on unpaid tax', () => {
        // Tax 2,08,000 less TDS 1,08,000 leaves 1,00,000 unpaid; filed in December.
        const { interest } = compute(salaried(108000), ADULT, 'new', rules, '2026-12-23');
        expect(interest.s234A).toBe(5000);  // Aug-Dec: 5 months
        expect(interest.s234B).toBe(9000);  // Apr-Dec: 9 months
        expect(interest.s234C).toBe(5050);  // 450 + 1350 + 2250 + 1000
    });

    it('does not charge advance-tax interest to seniors', () => {
        const { interest } = compute(salaried(108000), '1960-01-01', 'new', rules, ON_TIME);
        expect(interest).toEqual({ s234A: 0, s234B: 0, s234C: 0 });
    });
});
