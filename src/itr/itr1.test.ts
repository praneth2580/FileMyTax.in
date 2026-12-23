import Ajv from 'ajv-draft-04';
import { describe, expect, it } from 'vitest';
import { emptyReturnData, type Taxpayer } from '../filing/model';
import { validateReturn, validateTaxpayer } from '../filing/validation';
import { compute } from '../tax/compute';
import { ay2026_27 as rules } from '../tax/rules/ay2026_27';
import schema from './fixtures/ITR-1_2026_Main_V1.1.json';
import { buildItr1 } from './itr1';

const validate = new Ajv({ strict: false, allErrors: true }).compile(schema);
const schemaErrors = (json: unknown) => {
    validate(JSON.parse(JSON.stringify(json)));
    return (validate.errors ?? []).map(e => `${e.instancePath} ${e.message}`);
};

const taxpayer: Taxpayer = {
    id: '1', firstName: 'Test', middleName: '', lastName: 'Person', pan: 'AAAPA1111A',
    dob: '1990-01-01', residentialStatus: 'RES', sources: ['salary', 'other', 'smallLtcg'],
};
const priv = { aadhaar: '123412341234', bankName: 'Test Bank', ifsc: 'TEST0123456', accountNo: '00012345', accountType: 'SB' };

/** Uses every section the app supports. */
const fullReturn = () => {
    const d = emptyReturnData();
    d.eligible = d.declared = true;
    d.contact = { flat: '1A', area: 'Area', city: 'Pune', state: '19', pin: '411001', email: 'a@example.com', mobile: '9999999999', fatherName: 'Parent Person' };
    Object.assign(d.salary, {
        employerCategory: 'OTH', salary: 1500000, perquisites: 10000, basicAndDa: 700000, hraReceived: 300000,
        rentPaid: 300000, metro: true, professionalTax: 2500, employerNps: 60000,
    });
    d.house = {
        type: 'let', rent: 240000, municipalTax: 10000, flat: '2B', city: 'Pune', state: '19', pin: '411002',
        loans: [{ lender: 'Test Bank', accountNo: 'HL-1020', date: '2020-05-01', amount: 3000000, outstanding: 2500000, interest: 220000 }],
    };
    d.other = { savingsInterest: 12000, depositInterest: 40000, refundInterest: 500, familyPension: 30000, anyOther: 1000, dividends: [100, 200, 300, 400, 500] };
    d.ltcg = { sale: 200000, cost: 120000 };
    d.deductions = {
        investments: [{ description: 'PPF', reference: 'PPF-1', amount: 160000 }], ownNps: 50000, pran: '123456789012',
        insurance: [{ who: 'self', insurer: 'Ins', policyNo: 'P1', amount: 20000 }, { who: 'parents', insurer: 'Ins', policyNo: 'P2', amount: 30000 }],
        selfSenior: false, parentsSenior: true, checkupSelf: 3000, checkupParents: 4000, medicalSelf: 0, medicalParents: 0,
        donations: [
            { name: 'Fund', pan: 'AAATF1111F', address: 'Road', city: 'Delhi', state: '09', pin: '110001', rate: '100', cash: 0, other: 5000, transactionRef: 'UTR1', ifsc: 'TEST0123456' },
            { name: 'Trust', pan: 'AAATT1111T', address: 'Road', city: 'Delhi', state: '09', pin: '110001', rate: '50', cash: 1000, other: 0, transactionRef: '', ifsc: '' },
        ],
    };
    d.taxes = {
        salaryTds: [{ tan: 'MUMA12345B', name: 'Employer', income: 1400000, tds: 90000 }],
        otherTds: [{ tan: 'PNEA12345B', name: 'Test Bank', income: 40000, tds: 4000, section: '94A' }],
        payments: [{ bsr: '0510308', date: '2026-03-10', challan: '123', amount: 5000 }, { bsr: '0510308', date: '2026-07-10', challan: '124', amount: 2000 }],
    };
    return d;
};
const build = (data = fullReturn(), regime: 'old' | 'new' = 'old', filedOn = '2026-07-15', softwareId?: string) => {
    const c = compute(data, taxpayer.dob, regime, rules, filedOn);
    return { c, itr: buildItr1({ taxpayer, data, c, rules, filedOn, priv, softwareId }) };
};

describe('ITR-1 export', () => {
    it.each(['old', 'new'] as const)('matches the official schema (%s regime)', regime => {
        expect(schemaErrors(build(fullReturn(), regime, '2026-07-15', 'SW00000000').itr)).toEqual([]);
    });

    it('matches the schema for a minimal late return', () => {
        const d = emptyReturnData();
        d.contact = fullReturn().contact;
        d.other.depositInterest = 500000;
        const { itr } = build(d, 'new', '2026-12-23', 'SW00000000');
        expect(schemaErrors(itr)).toEqual([]);
        expect(itr.ITR.ITR1.FilingStatus.ReturnFileSec).toBe(12);
    });

    it('is missing only the software ID when none is configured', () => {
        expect(schemaErrors(build().itr)).toEqual([
            "/ITR/ITR1/CreationInfo must have required property 'SWCreatedBy'",
            "/ITR/ITR1/CreationInfo must have required property 'JSONCreatedBy'",
        ]);
    });

    it('has totals that agree with each other', () => {
        const { ITR1 } = build().itr.ITR;
        const inc = ITR1.ITR1_IncomeDeductions;
        expect(inc.IncomeFromSal + inc.TotalIncomeChargeableUnHP + inc.IncomeOthSrc).toBe(inc.GrossTotIncome);
        expect(Math.abs(inc.GrossTotIncome - inc.DeductUndChapVIA.TotalChapVIADeductions - inc.TotalIncome)).toBeLessThanOrEqual(5);
        const p = ITR1.TaxPaid.TaxesPaid;
        expect(p.TDS + p.AdvanceTax + p.SelfAssessmentTax).toBe(p.TotalTaxesPaid);
    });

    it('leaves old-regime schedules out of a new-regime return', () => {
        const { ITR1 } = build(fullReturn(), 'new').itr.ITR;
        expect([ITR1.Schedule80C, ITR1.Schedule80D, ITR1.Schedule80G, ITR1.ScheduleEA10_13A]).toEqual([undefined, undefined, undefined, undefined]);
    });
});

describe('validation', () => {
    const issues = (edit: (d: ReturnType<typeof fullReturn>) => void, who = taxpayer) => {
        const d = fullReturn(); edit(d);
        return validateReturn(who, d, compute(d, who.dob, 'old', rules, '2026-07-15'), rules, '2026-07-15').map(i => i.field);
    };
    it('accepts a complete return', () => expect(issues(() => {})).toEqual([]));
    it('flags bad or missing fields', () => {
        expect(issues(d => { d.contact.pin = '12'; d.taxes.salaryTds[0].tan = 'X'; d.declared = false; })).toEqual(['pin', 'salaryTds', 'declared']);
        expect(issues(d => { d.ltcg.sale = 400000; })).toContain('ltcg');
    });
    it('blocks profiles that need another form', () => {
        expect(issues(() => {}, { ...taxpayer, sources: ['salary', 'capitalGains'] })).toContain('form');
    });
    it('checks PAN format, holder type and duplicates', () => {
        const pan = (p: string, others: Taxpayer[] = []) => validateTaxpayer({ ...taxpayer, pan: p }, others, rules).pan;
        expect(pan('ABC')).toMatch(/valid PAN/);
        expect(pan('AAACA1111A')).toMatch(/individual/);
        expect(pan(taxpayer.pan, [taxpayer])).toMatch(/already exists/);
        expect(pan(taxpayer.pan)).toBeUndefined();
    });
});
