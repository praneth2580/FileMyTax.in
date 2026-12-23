import { expect, it } from 'vitest';
import { compute } from '../tax/compute';
import { ay2026_27 as rules } from '../tax/rules/ay2026_27';
import { emptyReturnData } from './model';
import { portalFigures } from './portal';

it('lists only what the person has, and old regime claims only in the old regime', () => {
    const d = emptyReturnData();
    Object.assign(d.salary, { salary: 1500000, basicAndDa: 700000, hraReceived: 200000, rentPaid: 240000 });
    d.deductions.investments = [{ description: 'PPF', reference: '1', amount: 200000 }];
    d.taxes.salaryTds = [{ tan: 'MUMA12345B', name: 'A', income: 1, tds: 90000 }];
    const show = (regime: 'old' | 'new') => Object.fromEntries(portalFigures(d, compute(d, '1990-01-01', regime, rules, '2026-07-10')).flatMap(g => g.rows));
    expect(show('new')).toEqual({ 'Salary, section 17(1)': 1500000, 'TDS from salary': 90000 });
    expect(show('old')).toEqual({ 'Salary, section 17(1)': 1500000, 'Exempt HRA, section 10(13A)': 170000, '80C': 150000, 'TDS from salary': 90000 });
});
