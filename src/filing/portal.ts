import type { Computation } from '../tax/compute';
import type { ReturnData } from './model';

const APP = 'https://eportal.incometax.gov.in/iec/foservices/#/';

/** Direct addresses, as published on the income tax portal's own home page (checked December 2026). Nothing past sign-in can be linked. */
export const PORTAL = {
    home: 'https://www.incometax.gov.in/iec/foportal/',
    signIn: `${APP}login`,
    register: `${APP}register-home`,
    pay: `${APP}tin/pre-login/e-pay-tax-prelogin/user-details`,
    paymentStatus: `${APP}tin/pre-login/know-payment-status/payment-information`,
    verify: `${APP}pre-login/eVerifyReturn-bl`,
    linkAadhaar: `${APP}pre-login/bl-link-aadhaar-landing`,
    calculator: `${APP}TaxCalc/calculator`,
    itr1Help: 'https://www.incometax.gov.in/iec/foportal/help/how-to-file-itr1-form-sahaj',
    verifyHelp: 'https://www.incometax.gov.in/iec/foportal/help/how-to-e-verify-your-e-filing-return',
};

export interface FigureGroup { section: string; rows: [label: string, amount: number][] }

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

/** The person's own figures, under the section headings the portal's ITR-1 uses. */
export const portalFigures = (d: ReturnData, c: Computation): FigureGroup[] => {
    const isOld = c.regime === 'old';
    const { salary: s, house: h, other: o, taxes: t } = d;
    const groups: FigureGroup[] = [
        {
            section: 'Gross Total Income', rows: [
                ['Salary, section 17(1)', s.salary], ['Perks, section 17(2)', s.perquisites], ['Extra payouts, section 17(3)', s.profitsInLieu],
                ['Exempt HRA, section 10(13A)', c.hraExemption], ['Professional tax, section 16(iii)', c.professionalTax],
                ['Rent received', h.type === 'let' ? h.rent : 0], ['Municipal tax paid', h.type === 'let' ? h.municipalTax : 0],
                ['Home loan interest', c.house.interest],
                ['Interest from savings accounts', o.savingsInterest], ['Interest from deposits', o.depositInterest], ['Interest on tax refund', o.refundInterest],
                ['Family pension', o.familyPension], ['Dividends', c.dividends], ['Any other income', o.anyOther],
                ['Share sales, section 112A', d.ltcg.sale], ['Cost of those shares', d.ltcg.cost],
            ],
        },
        {
            section: 'Total Deductions', rows: [
                ['80CCD(2), employer\'s NPS', c.deductions.s80CCD2],
                ...(isOld ? [
                    ['80C', c.deductions.s80C], ['80CCD(1B)', c.deductions.s80CCD1B], ['80D', c.deductions.s80D], ['80G', c.deductions.s80G],
                    ['80TTA', c.deductions.s80TTA], ['80TTB', c.deductions.s80TTB],
                ] as [string, number][] : []),
            ],
        },
        {
            section: 'Tax Paid', rows: [
                ['TDS from salary', sum(t.salaryTds.map(r => r.tds))], ['TDS from others', sum(t.otherTds.map(r => r.tds))],
                ['Tax you paid yourself', sum(t.payments.map(r => r.amount))],
            ],
        },
    ];
    return groups.map(g => ({ ...g, rows: g.rows.filter(([, amount]) => amount > 0) })).filter(g => g.rows.length > 0);
};
