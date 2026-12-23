import { describe, expect, it } from 'vitest';
import { emptyReturnData, type ReturnData } from '../filing/model';
import { savingIdeas } from './ideas';
import { ay2026_27 as rules } from './rules/ay2026_27';

const ideas = (filedOn: string, edit: (d: ReturnData) => void) => {
    const data = emptyReturnData();
    data.salary.employerCategory = 'OTH';
    edit(data);
    return savingIdeas({ data, dob: '1990-01-01', rules, filedOn, hasJob: true });
};
const find = (list: { id: string; saving?: number }[], id: string) => list.find(i => i.id === id);

describe('saving ideas', () => {
    it('spots a late 6 lakh salary that is just over the smaller late fee', () => {
        const { now, next } = ideas('2026-12-23', d => { d.salary.salary = 600000; });
        expect(find(now, 'ctc')).toMatchObject({ saving: 4000, detail: expect.stringContaining('₹25,000 above') });
        expect(find(next, 'on-time')?.saving).toBe(5000);
        // No tax is due, so nothing should promise a tax saving.
        expect(find(now, 'enps')).toBeUndefined();
        expect(find(next, 'ask-nps')).toBeUndefined();
    });

    it('does not offer old regime claims after the due date', () => {
        const { now } = ideas('2026-12-23', d => { d.salary.salary = 2000000; });
        expect(now.map(i => i.id)).not.toEqual(expect.arrayContaining(['claims']));
        expect(find(now, 'hra')).toBeUndefined();
        expect(find(now, 'ctc')?.saving).toBeUndefined();
    });

    it('offers claims on time only when they beat the new regime', () => {
        expect(find(ideas('2026-07-10', d => { d.salary.salary = 2000000; }).now, 'claims')).toBeUndefined();
        const rent = (d: ReturnData) => Object.assign(d.salary, { salary: 2000000, basicAndDa: 1000000, hraReceived: 500000, rentPaid: 600000, metro: true });
        expect(find(ideas('2026-07-10', rent).now, 'claims')?.saving).toBeGreaterThan(0);
    });

    it('puts a price on employer NPS', () => {
        const { next } = ideas('2026-07-10', d => { Object.assign(d.salary, { salary: 2075000, basicAndDa: 1000000 }); });
        // 1,40,000 off a taxable 20,00,000, all in the 20% layer, plus cess.
        expect(find(next, 'ask-nps')?.saving).toBe(29120);
    });
});
