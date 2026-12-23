import { Link } from 'react-router-dom';
import { CheckInput, Field, ReadOnlyInput, SelectInput, TextInput } from '../../components/fields';
import { STATES } from '../../filing/codes';
import { fullName, maskPan, recommendForm } from '../../filing/model';
import type { StepProps } from './shared';

const EXCLUSIONS = [
    'Director in a company, or held unlisted shares at any time in the year',
    'Income or assets outside India, or signing authority on a foreign account',
    'Tax deducted on cash withdrawals (section 194N), or tax deferred on employee stock options',
    'Losses brought forward from earlier years',
    'Farm income above ₹5,000, or lottery, betting, online gaming or crypto income',
];

const PersonalStep = ({ taxpayer, data, patch, update, err }: StepProps) => {
    const { contact } = data;
    const set = (change: Partial<typeof contact>) => patch('contact', change);
    const form = recommendForm(taxpayer);

    return (
        <>
            <h3>Personal Details</h3>
            <p className="step-desc">Check your profile and add your contact details.</p>

            {form !== 'ITR-1' && (
                <div className="notice warn">
                    Based on the income types in this profile you need <strong>{form}</strong>, which isn't available here yet.
                    Only ITR-1 can be completed for now. <Link to="/taxpayers">Check the profile</Link>
                </div>
            )}

            <div className="form-grid">
                <Field label="Name"><ReadOnlyInput value={fullName(taxpayer)} /></Field>
                <Field label="PAN"><ReadOnlyInput value={maskPan(taxpayer.pan)} /></Field>
                <Field label="Father's name *" error={err('fatherName')}><TextInput value={contact.fatherName} maxLength={125} onChange={fatherName => set({ fatherName })} /></Field>
                <Field label="Mobile *" error={err('mobile')}><TextInput type="tel" value={contact.mobile} maxLength={10} onChange={mobile => set({ mobile })} /></Field>
                <Field label="Email *" error={err('email')} wide><TextInput type="email" value={contact.email} maxLength={125} onChange={email => set({ email })} /></Field>
                <Field label="Flat / house number *" error={err('flat')}><TextInput value={contact.flat} maxLength={50} onChange={flat => set({ flat })} /></Field>
                <Field label="Area / locality *" error={err('area')}><TextInput value={contact.area} maxLength={50} onChange={area => set({ area })} /></Field>
                <Field label="City / district *" error={err('city')}><TextInput value={contact.city} maxLength={50} onChange={city => set({ city })} /></Field>
                <Field label="State *" error={err('state')}><SelectInput value={contact.state} options={STATES} placeholder="Select state" onChange={state => set({ state })} /></Field>
                <Field label="PIN code *" error={err('pin')}><TextInput value={contact.pin} maxLength={6} onChange={pin => set({ pin })} /></Field>
            </div>

            <h4 className="sub-heading">Can you use ITR-1?</h4>
            <p className="step-desc">You can't use ITR-1 if any of these apply to you:</p>
            <ul className="exclusions">{EXCLUSIONS.map(e => <li key={e}>{e}</li>)}</ul>
            <CheckInput checked={data.eligible} onChange={eligible => update({ ...data, eligible, declared: false })}>None of these apply to me *</CheckInput>
            {err('eligible') && <span className="field-error" role="alert">{err('eligible')}</span>}
            <p className="field-help">Aadhaar and bank details are asked for only when you download the return. They are never saved.</p>
        </>
    );
};

export default PersonalStep;
