import { CheckInput, Field, MoneyInput, ReadOnlyInput, Rows, SelectInput, TextInput } from '../../components/fields';
import { EMPLOYER_CATEGORIES, STATES } from '../../filing/codes';
import { rupees } from '../../filing/dates';
import type { StepProps } from './shared';

const DIVIDEND_PERIODS = ['Up to 15 Jun', '16 Jun - 15 Sep', '16 Sep - 15 Dec', '16 Dec - 15 Mar', '16 Mar - 31 Mar'];

const IncomeStep = ({ data, patch, err, both, rules, regime }: StepProps) => {
    const { salary: s, house: h, other: o, ltcg } = data;
    const salary = (change: Partial<typeof s>) => patch('salary', change);
    const house = (change: Partial<typeof h>) => patch('house', change);
    const other = (change: Partial<typeof o>) => patch('other', change);
    const money = (label: string, value: number, onChange: (n: number) => void, field?: string, note?: string) =>
        <Field label={label} error={field && err(field)} note={note}><MoneyInput value={value} onChange={onChange} /></Field>;

    return (
        <>
            <h3>Income Details</h3>
            <p className="step-desc">Enter amounts in rupees for {rules.label}. Your Form 16 and AIS have most of these.</p>
            {err('income') && <div className="issue-box">{err('income')}</div>}

            <details className="accordion" open>
                <summary className="accordion-header">A. Salary or pension</summary>
                <div className="accordion-body form-grid">
                    <Field label="Type of employer" error={err('employerCategory')}>
                        <SelectInput value={s.employerCategory} options={EMPLOYER_CATEGORIES} placeholder="Select" onChange={employerCategory => salary({ employerCategory })} />
                    </Field>
                    {money('Salary, section 17(1)', s.salary, salary17 => salary({ salary: salary17 }), 'salary', 'Form 16 Part B, before any exemptions')}
                    {money('Perquisites, section 17(2)', s.perquisites, perquisites => salary({ perquisites }))}
                    {money('Profits in lieu of salary, section 17(3)', s.profitsInLieu, profitsInLieu => salary({ profitsInLieu }))}
                    {money('Basic salary + DA for the year', s.basicAndDa, basicAndDa => salary({ basicAndDa }), 'basicAndDa', 'Used for HRA and employer NPS limits')}
                    {money('Employer\'s NPS contribution', s.employerNps, employerNps => salary({ employerNps }), undefined, 'Also include it in the salary above')}
                    {money('HRA received', s.hraReceived, hraReceived => salary({ hraReceived }), 'hraReceived')}
                    {money('Rent you paid', s.rentPaid, rentPaid => salary({ rentPaid }))}
                    {money('Professional tax', s.professionalTax, professionalTax => salary({ professionalTax }))}
                    <Field label="Standard deduction (automatic)">
                        <ReadOnlyInput value={`${rupees(rules.new.standardDeduction)} new / ${rupees(rules.old.standardDeduction)} old regime`} />
                    </Field>
                    <div className="full-width">
                        <CheckInput checked={s.metro} onChange={metro => salary({ metro })}>I live in Delhi, Mumbai, Kolkata or Chennai (higher HRA limit)</CheckInput>
                        {s.hraReceived > 0 && <p className="field-help">HRA exemption: {rupees(both.old.hraExemption)}, old regime only.</p>}
                    </div>
                </div>
            </details>

            <details className="accordion">
                <summary className="accordion-header">B. House property</summary>
                <div className="accordion-body">
                    <Field label="Your house">
                        <SelectInput value={h.type} onChange={type => house({ type: type as typeof h.type })}
                            options={[['none', 'No house, or nothing to report'], ['self', 'I live in it'], ['let', 'Rented out']]} />
                    </Field>
                    {h.type === 'let' && (
                        <div className="form-grid">
                            {money('Rent for the year', h.rent, rent => house({ rent }), 'rent')}
                            {money('Municipal tax you paid', h.municipalTax, municipalTax => house({ municipalTax }))}
                            <Field label="Flat / house number" error={err('houseAddress')}><TextInput value={h.flat} maxLength={50} onChange={flat => house({ flat })} /></Field>
                            <Field label="City"><TextInput value={h.city} maxLength={50} onChange={city => house({ city })} /></Field>
                            <Field label="State"><SelectInput value={h.state} options={STATES} placeholder="Select state" onChange={state => house({ state })} /></Field>
                            <Field label="PIN code"><TextInput value={h.pin} maxLength={6} onChange={pin => house({ pin })} /></Field>
                        </div>
                    )}
                    {h.type !== 'none' && (
                        <>
                            <h4 className="sub-heading">Home loan interest</h4>
                            {h.type === 'self' && <p className="step-desc">Up to {rupees(rules.limits.selfOccupiedInterest)}, old regime only. Assumes the loan bought or built the house after 1 April 1999.</p>}
                            <Rows rows={h.loans} error={err('loans')} addLabel="Add home loan" onChange={loans => house({ loans })}
                                blank={{ lender: '', accountNo: '', date: '', amount: 0, outstanding: 0, interest: 0 }}
                                columns={[
                                    { key: 'lender', label: 'Bank', kind: 'text', maxLength: 125 },
                                    { key: 'accountNo', label: 'Loan account no.', kind: 'text', maxLength: 20 },
                                    { key: 'date', label: 'Loan date', kind: 'date' },
                                    { key: 'amount', label: 'Loan amount', kind: 'money' },
                                    { key: 'outstanding', label: 'Outstanding on 31 Mar', kind: 'money' },
                                    { key: 'interest', label: 'Interest this year', kind: 'money' },
                                ]} />
                        </>
                    )}
                </div>
            </details>

            <details className="accordion">
                <summary className="accordion-header">C. Interest, dividends and other income</summary>
                <div className="accordion-body form-grid">
                    {money('Savings account interest', o.savingsInterest, savingsInterest => other({ savingsInterest }))}
                    {money('FD / RD / post office interest', o.depositInterest, depositInterest => other({ depositInterest }))}
                    {money('Interest on income tax refund', o.refundInterest, refundInterest => other({ refundInterest }))}
                    {money('Family pension', o.familyPension, familyPension => other({ familyPension }), undefined, 'The standard one-third deduction is automatic')}
                    {money('Any other income', o.anyOther, anyOther => other({ anyOther }))}
                    <div className="full-width">
                        <h4 className="sub-heading">Dividends, by date received</h4>
                        <div className="row-grid">
                            {DIVIDEND_PERIODS.map((label, i) => (
                                <Field key={label} label={label}>
                                    <MoneyInput value={o.dividends[i]} onChange={n => other({ dividends: o.dividends.map((v, j) => (j === i ? n : v)) })} />
                                </Field>
                            ))}
                        </div>
                    </div>
                </div>
            </details>

            <details className="accordion">
                <summary className="accordion-header">D. Long-term gains on listed shares and equity funds</summary>
                <div className="accordion-body">
                    <p className="step-desc">Gains up to {rupees(rules.limits.ltcg112A)} (section 112A) are tax free and can go in ITR-1. Short-term or larger gains need ITR-2.</p>
                    <div className="form-grid">
                        {money('Total sale value', ltcg.sale, sale => patch('ltcg', { sale }), 'ltcg')}
                        {money('Total cost', ltcg.cost, cost => patch('ltcg', { cost }))}
                    </div>
                </div>
            </details>

            <div className="savings-banner">Gross total income: <strong>{rupees(both[regime].grossTotalIncome)}</strong> ({regime} regime)</div>
        </>
    );
};

export default IncomeStep;
