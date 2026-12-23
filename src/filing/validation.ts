import type { Computation } from '../tax/compute';
import type { YearRules } from '../tax/rules';
import { ACCOUNT_NO, BSR, EMAIL, IFSC, MOBILE, PAN, PIN, TAN } from './codes';
import { recommendForm, type ReturnData, type Taxpayer } from './model';

export interface Issue { step: number; field: string; message: string }

/** Issue.step is an index into this list. */
export const CHAPTERS = ['You', 'Money in', 'Savings', 'Tax paid', 'Your choice', 'Check'];

export const validateTaxpayer = (t: Omit<Taxpayer, 'id'>, others: Taxpayer[], rules: YearRules): Record<string, string> => {
    const errors: Record<string, string> = {};
    if (!PAN.test(t.pan)) errors.pan = 'Enter a valid PAN, for example ABCPE1234F.';
    else if (t.pan[3] !== 'P') errors.pan = 'This is not an individual\'s PAN (the 4th letter should be P).';
    else if (others.some(o => o.pan === t.pan)) errors.pan = 'A taxpayer with this PAN already exists.';
    if (!t.lastName.trim()) errors.lastName = 'Enter the surname. If the PAN has a single name, enter it here.';
    if (!t.dob) errors.dob = 'Enter the date of birth.';
    else if (t.dob > rules.fyEnd || t.dob < '1900-01-01') errors.dob = 'Check the date of birth.';
    if (t.sources.length === 0) errors.sources = 'Select at least one income source.';
    return errors;
};

/** Everything that would stop the return from being accepted, tagged with the chapter that fixes it. */
export const validateReturn = (taxpayer: Taxpayer, data: ReturnData, c: Computation, rules: YearRules, today: string): Issue[] => {
    const issues: Issue[] = [];
    const need = (ok: unknown, step: number, field: string, message: string) => {
        if (!ok) issues.push({ step, field, message });
    };
    const { contact, salary: s, house, other, ltcg, deductions: d, taxes } = data;
    const isOld = c.regime === 'old';

    // 0. Personal
    const form = recommendForm(taxpayer);
    need(form === 'ITR-1', 0, 'form', `This profile needs ${form}, which the app can't prepare yet.`);
    need(data.eligible, 0, 'eligible', 'Confirm that none of the ITR-1 exclusions apply.');
    need(contact.flat.trim(), 0, 'flat', 'Enter the flat or house number.');
    need(contact.area.trim(), 0, 'area', 'Enter the area or locality.');
    need(contact.city.trim(), 0, 'city', 'Enter the city or district.');
    need(contact.state, 0, 'state', 'Select the state.');
    need(PIN.test(contact.pin), 0, 'pin', 'Enter a 6-digit PIN code.');
    need(EMAIL.test(contact.email), 0, 'email', 'Enter a valid email address.');
    need(MOBILE.test(contact.mobile), 0, 'mobile', 'Enter a 10-digit mobile number.');
    need(contact.fatherName.trim(), 0, 'fatherName', 'Enter the father\'s name.');

    // 1. Income
    need(c.grossTotalIncome + c.ltcg > 0, 1, 'income', 'Enter at least one source of income.');
    if (c.grossSalary > 0) need(s.employerCategory, 1, 'employerCategory', 'Select the type of employer.');
    need(s.basicAndDa + s.hraReceived <= s.salary, 1, 'basicAndDa', 'Basic + DA and HRA together can\'t exceed the salary.');
    if (s.hraReceived > 0 && s.rentPaid > 0) need(s.basicAndDa > 0, 1, 'basicAndDa', 'Enter basic + DA to work out the HRA exemption.');
    if (s.employerNps > 0) need(s.basicAndDa > 0, 1, 'basicAndDa', 'Enter basic + DA to work out the employer NPS limit.');
    need(c.hraExemption <= s.salary / 3, 1, 'hraReceived', 'The portal rejects an HRA exemption above one third of salary. Check these amounts.');
    if (house.type === 'let') {
        need(house.rent > 0, 1, 'rent', 'Enter the rent received for a let-out house.');
        need(house.flat.trim() && house.city.trim() && house.state && PIN.test(house.pin), 1, 'houseAddress', 'Complete the address of the let-out house.');
    }
    if (house.type !== 'none') house.loans.forEach((l, i) =>
        need(l.lender.trim() && ACCOUNT_NO.test(l.accountNo) && l.date && l.amount > 0, 1, 'loans',
            `Home loan ${i + 1}: enter the lender, account number, loan date and loan amount.`));
    need(c.house.income >= -rules.limits.housePropertyLossSetOff, 1, 'loans',
        'This house loss is large enough to carry forward, which needs ITR-2.');
    need(ltcg.sale - ltcg.cost <= rules.limits.ltcg112A, 1, 'ltcg', 'Long-term gains above ₹1,25,000 need ITR-2.');
    need(ltcg.cost <= ltcg.sale, 1, 'ltcg', 'A loss on shares needs ITR-2.');
    need(c.taxableIncome <= rules.limits.itr1TotalIncome, 1, 'income', 'Total income above ₹50 lakh needs ITR-2.');

    // 2. Deductions (only reported in the old regime)
    if (isOld) {
        d.investments.forEach((r, i) => need(r.amount > 0 && r.reference.trim(), 2, 'investments',
            `80C entry ${i + 1}: enter the amount and the policy, account or receipt number.`));
        d.insurance.forEach((r, i) => need(r.amount > 0 && r.insurer.trim() && r.policyNo.trim(), 2, 'insurance',
            `Health policy ${i + 1}: enter the insurer, policy number and premium.`));
        if (d.ownNps > 0) need(/^[0-9]{12}$/.test(d.pran), 2, 'pran', 'Enter the 12-digit PRAN for your NPS account.');
        d.donations.forEach((r, i) => {
            need(r.name.trim() && PAN.test(r.pan) && r.address.trim() && r.city.trim() && r.state && PIN.test(r.pin), 2, 'donations',
                `Donation ${i + 1}: enter the organisation's name, PAN and full address.`);
            need(r.pan !== taxpayer.pan, 2, 'donations', `Donation ${i + 1}: the PAN can't be the taxpayer's own.`);
            need((r.cash > 0) !== (r.other > 0), 2, 'donations', `Donation ${i + 1}: enter either a cash or a non-cash amount.`);
            if (r.other > 0) need(r.transactionRef.trim() && IFSC.test(r.ifsc), 2, 'donations',
                `Donation ${i + 1}: enter the payment reference and the bank's IFSC.`);
            need(!d.donations.some((o, j) => j < i && o.pan === r.pan && o.rate !== r.rate), 2, 'donations',
                `Donation ${i + 1}: the same organisation can't appear under both rates.`);
        });
    }

    // 3. Taxes paid
    taxes.salaryTds.forEach((r, i) => need(TAN.test(r.tan) && r.name.trim(), 3, 'salaryTds',
        `Salary TDS ${i + 1}: enter the employer's name and a valid TAN.`));
    taxes.otherTds.forEach((r, i) => {
        need(TAN.test(r.tan) && r.name.trim(), 3, 'otherTds', `Other TDS ${i + 1}: enter the deductor's name and a valid TAN.`);
        need(r.tds <= r.income, 3, 'otherTds', `Other TDS ${i + 1}: tax can't exceed the income it was deducted from.`);
    });
    if (taxes.salaryTds.some(r => r.tds > 0)) need(c.grossSalary > 0, 3, 'salaryTds', 'You entered salary TDS but no salary income.');
    if (taxes.otherTds.some(r => r.tds > 0)) need(other.savingsInterest + other.depositInterest + other.anyOther + c.dividends > 0, 3, 'otherTds',
        'You entered other TDS but no matching income.');
    taxes.payments.forEach((r, i) => {
        need(BSR.test(r.bsr) && /^[0-9]{1,5}$/.test(r.challan) && r.amount > 0, 3, 'payments',
            `Tax payment ${i + 1}: enter the 7-character BSR code, challan number and amount.`);
        need(r.date >= rules.fyStart && r.date <= today, 3, 'payments', `Tax payment ${i + 1}: check the payment date.`);
    });

    // 5. Review
    need(data.declared, 5, 'declared', 'Accept the declaration.');
    return issues;
};
