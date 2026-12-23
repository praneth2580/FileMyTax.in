import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronLeft } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { recommendForm, type IncomeSource, type Taxpayer } from '../filing/model';
import { validateTaxpayer } from '../filing/validation';
import '../journey/Journey.css';
import type { RootState } from '../store';
import { saveTaxpayer } from '../store/slices/taxpayersSlice';
import { getRules } from '../tax/rules';
import { Choices, Field, TextInput, type Option } from '../ui/fields';
import Stage from '../ui/Stage';

const SOURCES: (Option & [IncomeSource, ...unknown[]])[] = [
    ['salary', 'A job or a pension'],
    ['other', 'Interest or dividends'],
    ['smallLtcg', 'Shares or funds held over a year', 'Total profit up to ₹1.25 lakh'],
    ['capitalGains', 'Other sales at a profit', 'Property, gold, short-term shares, bigger gains'],
    ['houses', 'More than one house'],
    ['presumptive', 'Freelancing or a small business', 'On presumptive tax: 44AD, 44ADA, 44AE'],
    ['business', 'A business with full accounts', 'Also F&O or intraday trading'],
];

type Draft = Omit<Taxpayer, 'id'>;
const BLANK: Draft = { firstName: '', middleName: '', lastName: '', pan: '', dob: '', residentialStatus: 'RES', sources: [] };
const FIELDS: string[][] = [['lastName'], ['pan', 'dob'], [], ['sources']];

const MeetForm = ({ existing }: { existing?: Taxpayer }) => {
    const { list } = useSelector((s: RootState) => s.taxpayers);
    const rules = getRules(useSelector((s: RootState) => s.settings.assessmentYear));
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [draft, setDraft] = useState<Draft>(existing ?? BLANK);
    const [step, setStep] = useState(0);
    const [tried, setTried] = useState(false);
    const heading = useRef<HTMLHeadingElement>(null);

    useEffect(() => { if (step > 0) heading.current?.focus({ preventScroll: true }); }, [step]);

    const errors = validateTaxpayer(draft, list.filter(t => t.id !== existing?.id), rules);
    const blocked = FIELDS[step].some(f => errors[f]);
    const err = (field: string) => (tried ? errors[field] : undefined);
    const set = (change: Partial<Draft>) => setDraft({ ...draft, ...change });
    const go = (to: number) => { setTried(false); setStep(to); };
    const isFirstVisit = !existing && list.length === 0;
    const form = recommendForm(draft);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (blocked) return setTried(true);
        if (step < 3) return go(step + 1);
        const trim = (s: string) => s.trim();
        dispatch(saveTaxpayer({
            ...draft, firstName: trim(draft.firstName), middleName: trim(draft.middleName), lastName: trim(draft.lastName),
            id: existing?.id ?? crypto.randomUUID(),
        }));
        navigate(existing ? '/people' : '/return');
    };
    const toggle = (id: string) => {
        const source = id as IncomeSource;
        set({ sources: draft.sources.includes(source) ? draft.sources.filter(s => s !== source) : [...draft.sources, source] });
    };

    const name = draft.firstName.trim() || draft.lastName.trim();
    const titles = [
        isFirstVisit ? 'Let\'s get your tax return done' : existing ? 'What name is on the PAN card?' : 'Who are we helping next?',
        existing ? 'Check the PAN and birthday' : isFirstVisit ? `Nice to meet you, ${name}` : `Let's look after ${name}`,
        'Where did they live last year?',
        'Where does the money come from?',
    ];
    if (isFirstVisit) {
        titles[2] = 'Did you live in India last year?';
        titles[3] = 'Where does your money come from?';
    }
    const helps = [
        isFirstVisit ? 'I\'ll ask simple questions, do the maths as you go, and show you what you owe or get back. What\'s your name, as on your PAN card?' : 'Use the name as it is on the PAN card.',
        isFirstVisit ? 'Your PAN and date of birth tell me which rules apply to you.' : 'These decide which rules apply.',
        'From April 2025 to March 2026. "Resident" fits most people who were in India for 182 days or more.',
        'Pick all that fit. This tells me which form is needed.',
    ];

    return (
        <Stage progress={isFirstVisit && step === 0 ? [1, 1, 1, 1, 1, 1] : [step / 5, 0, 0, 0, 0, 0]} seed={existing?.id ?? 'someone new'} compact={!(isFirstVisit && step === 0)}>
            {step > 0 && <button type="button" className="text-button back" onClick={() => go(step - 1)}><ChevronLeft size={20} /> Back</button>}
            <form className="question" key={step} onSubmit={submit} noValidate>
                <h1 ref={heading} tabIndex={-1}>{titles[step]}</h1>
                <p className="lede">{helps[step]}</p>
                {step === 0 && (
                    <div className="field-grid">
                        <Field label="First name"><TextInput value={draft.firstName} maxLength={25} autoComplete="given-name" onChange={firstName => set({ firstName })} /></Field>
                        {(existing?.middleName || !isFirstVisit) && <Field label="Middle name, if any"><TextInput value={draft.middleName} maxLength={25} onChange={middleName => set({ middleName })} /></Field>}
                        <Field label="Surname" error={err('lastName')}><TextInput value={draft.lastName} maxLength={75} autoComplete="family-name" onChange={lastName => set({ lastName })} /></Field>
                    </div>
                )}
                {step === 1 && (
                    <div className="field-grid">
                        <Field label="PAN" error={err('pan')}><TextInput value={draft.pan} upper maxLength={10} placeholder="ABCPE1234F" autoComplete="off" onChange={pan => set({ pan })} /></Field>
                        <Field label="Date of birth" error={err('dob')}><TextInput type="date" value={draft.dob} autoComplete="bday" onChange={dob => set({ dob })} /></Field>
                        {isFirstVisit && <Field label="Middle name, if it's on the PAN card" wide><TextInput value={draft.middleName} maxLength={25} onChange={middleName => set({ middleName })} /></Field>}
                    </div>
                )}
                {step === 2 && (
                    <Choices chosen={[draft.residentialStatus]} onPick={v => set({ residentialStatus: v as Draft['residentialStatus'] })}
                        options={[['RES', 'Resident', 'Lived mostly in India'], ['NRI', 'Non-resident', 'Lived mostly abroad'], ['RNOR', 'Just moved back', 'Resident but not ordinarily resident']]} />
                )}
                {step === 3 && (
                    <>
                        <Choices many options={SOURCES} chosen={draft.sources} onPick={toggle} />
                        {err('sources') && <p className="callout stop" role="alert">Pick at least one to continue.</p>}
                        {draft.sources.length > 0 && (form === 'ITR-1'
                            ? <p className="callout good">ITR-1 is the right form, and I can prepare all of it.</p>
                            : <p className="callout stop">This needs {form}, which I can't prepare yet. For now I can only complete ITR-1.</p>)}
                    </>
                )}
                <div className="actions"><button className="button">{step < 3 ? 'Continue' : existing ? 'Save changes' : 'Start my return'}</button></div>
                {isFirstVisit && step === 0 && <p>Your answers stay in this browser. Nothing is sent anywhere.</p>}
            </form>
        </Stage>
    );
};

const Meet = () => {
    const { id } = useParams();
    const existing = useSelector((s: RootState) => s.taxpayers.list.find(t => t.id === id));
    if (id && !existing) return <Navigate to="/people" replace />;
    return <MeetForm key={id ?? 'new'} existing={existing} />;
};

export default Meet;
