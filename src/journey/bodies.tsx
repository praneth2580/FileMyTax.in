import { Link } from 'react-router-dom';
import { EMPLOYER_CATEGORIES, STATES, TDS_SECTIONS } from '../filing/codes';
import { rupees } from '../filing/dates';
import type { ReturnData } from '../filing/model';
import { Explain } from '../ui/Explain';
import { BigMoney, Choices, Field, MoneyInput, Rows, SelectInput, TextInput, Toggle } from '../ui/fields';
import { chosenTopics, toggleTopic, topicOptions, type TopicGroup } from './topics';
import type { Ctx } from './types';

const EXCLUSIONS = [
    'I was a company director, or held shares of an unlisted company',
    'I have income, assets or signing power on an account outside India',
    'Tax was cut on cash I withdrew (194N), or put off on my ESOPs',
    'I have losses from earlier years to adjust',
    'I had lottery, betting, online gaming or crypto income, or farm income above ₹5,000',
];

export const Fit = ({ data, answer, update }: Ctx) => (
    <>
        <ul className="plain-list">{EXCLUSIONS.map(e => <li key={e}><Explain>{e}</Explain></li>)}</ul>
        <Choices chosen={data.eligible ? ['none'] : data.topics.includes('unfit') ? ['some'] : []}
            options={[['none', 'None of these'], ['some', 'At least one applies']]}
            onPick={v => {
                const topics = data.topics.filter(t => t !== 'unfit');
                if (v === 'none') answer({ ...data, topics, eligible: true });
                else update({ ...data, eligible: false, declared: false, topics: [...topics, 'unfit'] });
            }} />
        {data.topics.includes('unfit') && (
            <p className="callout">You'll need ITR-2 or ITR-3, which I can't prepare yet. You can file those on the income tax portal, or with a tax professional.</p>
        )}
    </>
);

export const WrongForm = () => (
    <p className="callout">
        I can only prepare ITR-1 today. If that doesn't sound right, <Link to="/people">check the income types in this profile</Link>.
    </p>
);

export const Contact = ({ data: { contact: c }, patch, err }: Ctx) => (
    <div className="field-grid">
        <Field label="Mobile number" error={err('mobile')}><TextInput type="tel" inputMode="tel" value={c.mobile} maxLength={10} onChange={mobile => patch('contact', { mobile })} /></Field>
        <Field label="Email" error={err('email')}><TextInput type="email" inputMode="email" value={c.email} maxLength={125} onChange={email => patch('contact', { email })} /></Field>
    </div>
);

export const Address = ({ data: { contact: c }, patch, err }: Ctx) => (
    <div className="field-grid">
        <Field label="Flat or house number" error={err('flat')}><TextInput value={c.flat} maxLength={50} onChange={flat => patch('contact', { flat })} /></Field>
        <Field label="Area" error={err('area')}><TextInput value={c.area} maxLength={50} onChange={area => patch('contact', { area })} /></Field>
        <Field label="City" error={err('city')}><TextInput value={c.city} maxLength={50} onChange={city => patch('contact', { city })} /></Field>
        <Field label="PIN code" error={err('pin')}><TextInput value={c.pin} inputMode="numeric" maxLength={6} onChange={pin => patch('contact', { pin })} /></Field>
        <Field label="State" error={err('state')} wide><SelectInput value={c.state} options={STATES} placeholder="Choose a state" onChange={state => patch('contact', { state })} /></Field>
    </div>
);

export const Father = ({ data: { contact: c }, patch, err }: Ctx) => (
    <div className="big-text">
        <Field label="Father's full name" error={err('fatherName')}><TextInput value={c.fatherName} maxLength={125} onChange={fatherName => patch('contact', { fatherName })} /></Field>
    </div>
);

export const Employer = ({ data, answer }: Ctx) => (
    <Choices options={EMPLOYER_CATEGORIES} chosen={[data.salary.employerCategory]}
        onPick={employerCategory => answer({ ...data, salary: { ...data.salary, employerCategory } })} />
);

export const Salary = ({ data, patch, err }: Ctx) => (
    <>
        <BigMoney label="Gross salary for the year" value={data.salary.salary} error={err('income')} onChange={salary => patch('salary', { salary })} />
        <p className="callout">
            <Explain>Only know your CTC or LPA? Don't enter that. It often includes your employer's PF payment and gratuity, so your real figure is usually lower and so is your tax.</Explain>
        </p>
    </>
);

const topicPicker = (group: TopicGroup) => {
    const Picker = ({ data, update }: Ctx) => (
        <Choices many options={topicOptions(group)} chosen={chosenTopics(data, group)}
            onPick={id => update({ ...toggleTopic(data, id), declared: false })} />
    );
    return Picker;
};
export const JobTopics = topicPicker('job');
export const IncomeTopics = topicPicker('income');
export const SavingsTopics = topicPicker('savings');
export const PaidTopics = topicPicker('paid');

const Basic = ({ data: { salary: s }, patch, err }: Ctx) => (
    <Field label="Basic salary + DA for the year" error={err('basicAndDa')} note="On your payslip, times 12"><MoneyInput value={s.basicAndDa} onChange={basicAndDa => patch('salary', { basicAndDa })} /></Field>
);

export const Rent = (c: Ctx) => {
    const { data: { salary: s }, patch, err, both, isLate } = c;
    return (
        <>
            <div className="field-grid">
                <Field label="Rent you paid in the year"><MoneyInput value={s.rentPaid} onChange={rentPaid => patch('salary', { rentPaid })} /></Field>
                <Field label="HRA you received in the year" error={err('hraReceived')}><MoneyInput value={s.hraReceived} onChange={hraReceived => patch('salary', { hraReceived })} /></Field>
                <Basic {...c} />
            </div>
            <Toggle checked={s.metro} onChange={metro => patch('salary', { metro })}>I live in Delhi, Mumbai, Kolkata or Chennai</Toggle>
            {both.old.hraExemption > 0 && (
                <p className="callout good">
                    {rupees(both.old.hraExemption)} of your HRA is tax free under the old regime.{isLate && ' It can\'t be used now, because the due date has passed.'}
                </p>
            )}
        </>
    );
};

export const Perks = ({ data: { salary: s }, patch }: Ctx) => (
    <div className="field-grid">
        <Field label="Value of perks" note="Form 16, section 17(2)"><MoneyInput value={s.perquisites} onChange={perquisites => patch('salary', { perquisites })} /></Field>
        <Field label="Extra payouts" note="Form 16, section 17(3)"><MoneyInput value={s.profitsInLieu} onChange={profitsInLieu => patch('salary', { profitsInLieu })} /></Field>
    </div>
);

export const ProfessionalTax = ({ data, patch }: Ctx) => (
    <BigMoney label="Professional tax for the year" value={data.salary.professionalTax} onChange={professionalTax => patch('salary', { professionalTax })} />
);

export const EmployerNps = (c: Ctx) => (
    <div className="field-grid">
        <Field label="Your employer's NPS contribution"><MoneyInput value={c.data.salary.employerNps} onChange={employerNps => c.patch('salary', { employerNps })} /></Field>
        <Basic {...c} />
    </div>
);

export const Interest = ({ data: { other: o }, patch }: Ctx) => (
    <div className="field-grid">
        <Field label="Savings accounts"><MoneyInput value={o.savingsInterest} onChange={savingsInterest => patch('other', { savingsInterest })} /></Field>
        <Field label="Fixed, recurring and post office deposits"><MoneyInput value={o.depositInterest} onChange={depositInterest => patch('other', { depositInterest })} /></Field>
        <Field label="Interest on last year's tax refund"><MoneyInput value={o.refundInterest} onChange={refundInterest => patch('other', { refundInterest })} /></Field>
    </div>
);

const PERIODS = ['1 April to 15 June', '16 June to 15 September', '16 September to 15 December', '16 December to 15 March', '16 to 31 March'];

export const Dividends = ({ data: { other: o }, patch }: Ctx) => (
    <div className="field-grid">
        {PERIODS.map((label, i) => (
            <Field key={label} label={label}>
                <MoneyInput value={o.dividends[i]} onChange={n => patch('other', { dividends: o.dividends.map((v, j) => (j === i ? n : v)) })} />
            </Field>
        ))}
    </div>
);

export const Pension = ({ data, patch }: Ctx) => (
    <BigMoney label="Family pension for the year" value={data.other.familyPension} onChange={familyPension => patch('other', { familyPension })} />
);

export const MoreIncome = ({ data, patch }: Ctx) => (
    <BigMoney label="Any other income for the year" value={data.other.anyOther} onChange={anyOther => patch('other', { anyOther })} />
);

export const HouseUse = ({ data, answer }: Ctx) => (
    <Choices chosen={[data.house.type]} options={[['self', 'I live in it'], ['let', 'I rent it out']]}
        onPick={type => answer({ ...data, house: { ...data.house, type: type as ReturnData['house']['type'] } })} />
);

export const HouseRent = ({ data: { house: h }, patch, err }: Ctx) => (
    <div className="field-grid">
        <Field label="Rent you received in the year" error={err('rent')}><MoneyInput value={h.rent} onChange={rent => patch('house', { rent })} /></Field>
        <Field label="Municipal tax you paid"><MoneyInput value={h.municipalTax} onChange={municipalTax => patch('house', { municipalTax })} /></Field>
        <Field label="Flat or house number" error={err('houseAddress')}><TextInput value={h.flat} maxLength={50} onChange={flat => patch('house', { flat })} /></Field>
        <Field label="City"><TextInput value={h.city} maxLength={50} onChange={city => patch('house', { city })} /></Field>
        <Field label="PIN code"><TextInput value={h.pin} inputMode="numeric" maxLength={6} onChange={pin => patch('house', { pin })} /></Field>
        <Field label="State"><SelectInput value={h.state} options={STATES} placeholder="Choose a state" onChange={state => patch('house', { state })} /></Field>
    </div>
);

export const HomeLoan = ({ data: { house: h }, patch, isLate }: Ctx) => (
    <>
        <Rows rows={h.loans} addLabel="Add another loan" onChange={loans => patch('house', { loans })}
            blank={{ lender: '', accountNo: '', date: '', amount: 0, outstanding: 0, interest: 0 }}
            columns={[
                { key: 'interest', label: 'Interest paid this year', kind: 'money' }, { key: 'lender', label: 'Bank', kind: 'text', maxLength: 125 },
                { key: 'accountNo', label: 'Loan account number', kind: 'text', maxLength: 20 }, { key: 'date', label: 'Date of loan', kind: 'date' },
                { key: 'amount', label: 'Loan amount', kind: 'money' }, { key: 'outstanding', label: 'Still owed on 31 March', kind: 'money' },
            ]} />
        {h.type === 'self' && isLate && <p className="callout">Interest on a home you live in doesn't lower tax in the new regime, so you can skip this.</p>}
    </>
);

export const Shares = ({ data: { ltcg }, patch, err, computation: c }: Ctx) => (
    <>
        <div className="field-grid">
            <Field label="What you sold them for" error={err('ltcg')}><MoneyInput value={ltcg.sale} onChange={sale => patch('ltcg', { sale })} /></Field>
            <Field label="What they cost you"><MoneyInput value={ltcg.cost} onChange={cost => patch('ltcg', { cost })} /></Field>
        </div>
        {c.ltcg > 0 && c.ltcg <= 125000 && <p className="callout good">Your profit of {rupees(c.ltcg)} is tax free.</p>}
    </>
);

export const NoSavings = () => (
    <p className="callout"><Explain>Your PF, insurance, rent and similar claims only work in the old regime, and that closed on the due date. I'll skip those questions.</Explain></p>
);

/** Shows how much of a capped deduction has been used. */
const Allowed = ({ amount, limit }: { amount: number; limit: number }) => (
    <div className="allowed">
        <div className="allowed-bar"><span style={{ width: `${Math.min(100, (amount / limit) * 100)}%` }} /></div>
        <p>{amount >= limit ? `You've reached the full ${rupees(limit)}.` : `${rupees(amount)} counts so far, out of a possible ${rupees(limit)}.`}</p>
    </div>
);

export const Investments = ({ data: { deductions: d }, patch, both, rules }: Ctx) => (
    <>
        <Rows rows={d.investments} addLabel="Add another" onChange={investments => patch('deductions', { investments })}
            blank={{ description: '', reference: '', amount: 0 }}
            columns={[
                { key: 'description', label: 'What is it?', kind: 'text', maxLength: 50 }, { key: 'amount', label: 'Amount', kind: 'money' },
                { key: 'reference', label: 'Account, policy or receipt number', kind: 'text', maxLength: 50 },
            ]} />
        <Allowed amount={both.old.deductions.s80C} limit={rules.limits.section80C} />
    </>
);

export const OwnNps = ({ data: { deductions: d }, patch, err, both, rules }: Ctx) => (
    <>
        <div className="field-grid">
            <Field label="Amount you put in"><MoneyInput value={d.ownNps} onChange={ownNps => patch('deductions', { ownNps })} /></Field>
            <Field label="Your PRAN" error={err('pran')} note="12 digits, on your NPS card"><TextInput value={d.pran} inputMode="numeric" maxLength={12} onChange={pran => patch('deductions', { pran })} /></Field>
        </div>
        <Allowed amount={both.old.deductions.s80CCD1B} limit={rules.limits.section80CCD1B} />
    </>
);

export const Health = ({ data: { deductions: d }, patch, both, rules: { limits } }: Ctx) => {
    const set = (change: Partial<typeof d>) => patch('deductions', change);
    const limit = (d.selfSenior ? limits.section80DSenior : limits.section80D) + (d.parentsSenior ? limits.section80DSenior : limits.section80D);
    return (
        <>
            <Toggle checked={d.selfSenior} onChange={selfSenior => set({ selfSenior })}>I or my spouse is 60 or older</Toggle>
            <Toggle checked={d.parentsSenior} onChange={parentsSenior => set({ parentsSenior })}>One of my parents is 60 or older</Toggle>
            <Rows rows={d.insurance} addLabel="Add another policy" onChange={insurance => set({ insurance })}
                blank={{ who: 'self', insurer: '', policyNo: '', amount: 0 }}
                columns={[
                    { key: 'who', label: 'Who does it cover?', kind: 'select', options: [['self', 'Me, spouse, children'], ['parents', 'My parents']] },
                    { key: 'amount', label: 'Premium paid', kind: 'money' }, { key: 'insurer', label: 'Insurance company', kind: 'text', maxLength: 125 },
                    { key: 'policyNo', label: 'Policy number', kind: 'text', maxLength: 75 },
                ]} />
            <div className="field-grid">
                <Field label="Health check-ups, my family" note={`Up to ${rupees(limits.preventiveCheckup)} in all`}><MoneyInput value={d.checkupSelf} onChange={checkupSelf => set({ checkupSelf })} /></Field>
                <Field label="Health check-ups, my parents"><MoneyInput value={d.checkupParents} onChange={checkupParents => set({ checkupParents })} /></Field>
                {d.selfSenior && <Field label="Medical bills, uninsured senior (me or spouse)"><MoneyInput value={d.medicalSelf} onChange={medicalSelf => set({ medicalSelf })} /></Field>}
                {d.parentsSenior && <Field label="Medical bills, uninsured senior parents"><MoneyInput value={d.medicalParents} onChange={medicalParents => set({ medicalParents })} /></Field>}
            </div>
            <Allowed amount={both.old.deductions.s80D} limit={limit} />
        </>
    );
};

export const Donations = ({ data: { deductions: d }, patch, both, rules }: Ctx) => (
    <>
        <Rows rows={d.donations} addLabel="Add another donation" onChange={donations => patch('deductions', { donations })}
            blank={{ name: '', pan: '', address: '', city: '', state: '', pin: '', rate: '50', cash: 0, other: 0, transactionRef: '', ifsc: '' }}
            columns={[
                { key: 'name', label: 'Organisation', kind: 'text', maxLength: 125 }, { key: 'pan', label: 'Its PAN', kind: 'text', maxLength: 10, upper: true },
                { key: 'rate', label: 'Deduction rate, on the receipt', kind: 'select', options: [['50', '50%'], ['100', '100%']] },
                { key: 'other', label: 'Paid by UPI, card, cheque', kind: 'money' }, { key: 'transactionRef', label: 'Payment reference', kind: 'text', maxLength: 50 },
                { key: 'ifsc', label: 'Your bank\'s IFSC', kind: 'text', maxLength: 11, upper: true }, { key: 'cash', label: 'Paid in cash', kind: 'money' },
                { key: 'address', label: 'Organisation\'s address', kind: 'text', maxLength: 200 }, { key: 'city', label: 'City', kind: 'text', maxLength: 50 },
                { key: 'state', label: 'State', kind: 'select', options: STATES }, { key: 'pin', label: 'PIN code', kind: 'text', maxLength: 6 },
            ]} />
        <p className="callout">
            {rupees(both.old.deductions.s80G)} counts so far. Cash above {rupees(rules.limits.donationCash)} to one organisation doesn't count, and I don't cover funds with an income-based limit yet.
        </p>
    </>
);

export const SalaryTds = ({ data: { taxes: t }, patch }: Ctx) => (
    <Rows rows={t.salaryTds} addLabel="Add another employer" onChange={salaryTds => patch('taxes', { salaryTds })}
        blank={{ tan: '', name: '', income: 0, tds: 0 }}
        columns={[
            { key: 'tds', label: 'Tax cut from your salary', kind: 'money' }, { key: 'income', label: 'Taxable salary', kind: 'money' },
            { key: 'name', label: 'Employer', kind: 'text', maxLength: 125 }, { key: 'tan', label: 'Employer\'s TAN', kind: 'text', maxLength: 10, upper: true },
        ]} />
);

export const OtherTds = ({ data: { taxes: t }, patch }: Ctx) => (
    <Rows rows={t.otherTds} addLabel="Add another" onChange={otherTds => patch('taxes', { otherTds })}
        blank={{ tan: '', name: '', section: '94A', income: 0, tds: 0 }}
        columns={[
            { key: 'tds', label: 'Tax they cut', kind: 'money' }, { key: 'income', label: 'Income it was cut from', kind: 'money' },
            { key: 'name', label: 'Bank or company', kind: 'text', maxLength: 125 }, { key: 'tan', label: 'Their TAN', kind: 'text', maxLength: 10, upper: true },
            { key: 'section', label: 'What for?', kind: 'select', options: TDS_SECTIONS },
        ]} />
);

export const SelfPaid = ({ data: { taxes: t }, patch, today }: Ctx) => (
    <Rows rows={t.payments} addLabel="Add another payment" onChange={payments => patch('taxes', { payments })}
        blank={{ bsr: '', date: '', challan: '', amount: 0 }}
        columns={[
            { key: 'amount', label: 'Amount', kind: 'money' }, { key: 'date', label: 'Date paid', kind: 'date', max: today },
            { key: 'bsr', label: 'BSR code', kind: 'text', maxLength: 7, upper: true }, { key: 'challan', label: 'Challan number', kind: 'text', maxLength: 5 },
        ]} />
);
