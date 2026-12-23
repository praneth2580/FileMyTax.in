import type { ReactNode } from 'react';
import { CheckInput, Field, MoneyInput, Rows, TextInput } from '../../components/fields';
import { STATES } from '../../filing/codes';
import { rupees } from '../../filing/dates';
import type { StepProps } from './shared';

const Section = ({ title, limit, used, children }: { title: string; limit?: number; used: number; children: ReactNode }) => (
    <div className="deduction-section">
        <div className="deduction-header">
            <span>{title}</span>
            {limit !== undefined && <span className="limit-badge">Limit: {rupees(limit)}</span>}
        </div>
        {children}
        {limit !== undefined && <div className="limit-bar"><div className="limit-fill" style={{ width: `${Math.min(100, (used / limit) * 100)}%` }} /></div>}
        <div className="limit-info">
            <span>Allowed: {rupees(used)}</span>
            {limit !== undefined && <span>Remaining: {rupees(Math.max(0, limit - used))}</span>}
        </div>
    </div>
);

const DeductionsStep = ({ data, patch, err, both, rules, isLate }: StepProps) => {
    const d = data.deductions;
    const set = (change: Partial<typeof d>) => patch('deductions', change);
    const allowed = both.old.deductions;
    const { limits } = rules;
    const healthLimit = (d.selfSenior ? limits.section80DSenior : limits.section80D) + (d.parentsSenior ? limits.section80DSenior : limits.section80D);

    if (isLate) return (
        <>
            <h3>Deductions</h3>
            <div className="notice">
                The due date has passed, so this return must use the new regime. 80C, 80D, HRA and similar deductions don't apply.
                {both.new.deductions.s80CCD2 > 0 && <> Your employer's NPS contribution is still deducted: <strong>{rupees(both.new.deductions.s80CCD2)}</strong>.</>}
            </div>
        </>
    );

    return (
        <>
            <h3>Deductions</h3>
            <p className="step-desc">These count only in the old regime. Enter them to get a fair comparison, or skip this step if you'll use the new regime.</p>

            <Section title="Section 80C: PF, PPF, ELSS, life insurance, tuition, home loan principal" limit={limits.section80C} used={allowed.s80C}>
                <Rows rows={d.investments} error={err('investments')} addLabel="Add investment" onChange={investments => set({ investments })}
                    blank={{ description: '', reference: '', amount: 0 }}
                    columns={[
                        { key: 'description', label: 'What is it?', kind: 'text', maxLength: 50 },
                        { key: 'reference', label: 'Policy / account / receipt no.', kind: 'text', maxLength: 50 },
                        { key: 'amount', label: 'Amount', kind: 'money' },
                    ]} />
            </Section>

            <Section title="NPS, your own contribution: 80CCD(1B)" limit={limits.section80CCD1B} used={allowed.s80CCD1B}>
                <div className="form-grid">
                    <Field label="Amount"><MoneyInput value={d.ownNps} onChange={ownNps => set({ ownNps })} /></Field>
                    <Field label="PRAN" error={err('pran')}><TextInput value={d.pran} maxLength={12} onChange={pran => set({ pran })} /></Field>
                </div>
            </Section>

            <Section title="Section 80D: health insurance and check-ups" limit={healthLimit} used={allowed.s80D}>
                <CheckInput checked={d.selfSenior} onChange={selfSenior => set({ selfSenior })}>I or my spouse is 60 or older</CheckInput>
                <CheckInput checked={d.parentsSenior} onChange={parentsSenior => set({ parentsSenior })}>One of my parents is 60 or older</CheckInput>
                <Rows rows={d.insurance} error={err('insurance')} addLabel="Add health policy" onChange={insurance => set({ insurance })}
                    blank={{ who: 'self', insurer: '', policyNo: '', amount: 0 }}
                    columns={[
                        { key: 'who', label: 'Covers', kind: 'select', options: [['self', 'Self, spouse, children'], ['parents', 'Parents']] },
                        { key: 'insurer', label: 'Insurer', kind: 'text', maxLength: 125 },
                        { key: 'policyNo', label: 'Policy no.', kind: 'text', maxLength: 75 },
                        { key: 'amount', label: 'Premium', kind: 'money' },
                    ]} />
                <div className="form-grid">
                    <Field label="Preventive check-ups, own family" note={`Up to ${rupees(limits.preventiveCheckup)} in all`}><MoneyInput value={d.checkupSelf} onChange={checkupSelf => set({ checkupSelf })} /></Field>
                    <Field label="Preventive check-ups, parents"><MoneyInput value={d.checkupParents} onChange={checkupParents => set({ checkupParents })} /></Field>
                    {d.selfSenior && <Field label="Medical bills, uninsured senior (self/spouse)"><MoneyInput value={d.medicalSelf} onChange={medicalSelf => set({ medicalSelf })} /></Field>}
                    {d.parentsSenior && <Field label="Medical bills, uninsured senior parents"><MoneyInput value={d.medicalParents} onChange={medicalParents => set({ medicalParents })} /></Field>}
                </div>
            </Section>

            <Section title="Section 80G: donations" used={allowed.s80G}>
                <p className="step-desc">Covers funds that qualify for 100% or 50% without an income-based limit. Cash gifts above {rupees(limits.donationCash)} to one organisation don't count.</p>
                <Rows rows={d.donations} error={err('donations')} addLabel="Add donation" onChange={donations => set({ donations })}
                    blank={{ name: '', pan: '', address: '', city: '', state: '', pin: '', rate: '50', cash: 0, other: 0, transactionRef: '', ifsc: '' }}
                    columns={[
                        { key: 'name', label: 'Organisation', kind: 'text', maxLength: 125 },
                        { key: 'pan', label: 'Its PAN', kind: 'text', maxLength: 10, upper: true },
                        { key: 'rate', label: 'Deduction rate', kind: 'select', options: [['50', '50%'], ['100', '100%']] },
                        { key: 'cash', label: 'Cash', kind: 'money' },
                        { key: 'other', label: 'UPI / cheque / transfer', kind: 'money' },
                        { key: 'transactionRef', label: 'Payment reference', kind: 'text', maxLength: 50 },
                        { key: 'ifsc', label: 'IFSC', kind: 'text', maxLength: 11, upper: true },
                        { key: 'address', label: 'Address', kind: 'text', maxLength: 200 },
                        { key: 'city', label: 'City', kind: 'text', maxLength: 50 },
                        { key: 'state', label: 'State', kind: 'select', options: STATES },
                        { key: 'pin', label: 'PIN code', kind: 'text', maxLength: 6 },
                    ]} />
            </Section>

            <div className="notice">
                Added automatically from your income: bank interest {rupees(allowed.s80TTA + allowed.s80TTB)} (80TTA/80TTB) and employer NPS {rupees(allowed.s80CCD2)} (80CCD(2)).
            </div>
        </>
    );
};

export default DeductionsStep;
