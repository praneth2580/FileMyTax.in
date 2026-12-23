import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronLeft } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { rupees } from '../filing/dates';
import '../journey/Journey.css';
import { useJourney } from '../journey/useJourney';
import type { RootState } from '../store';
import { savePlan } from '../store/slices/plansSlice';
import { HRA_HALF_CITIES } from '../tax/rules/ay2027_28';
import { Explain } from '../ui/Explain';
import { BigMoney, Choices, Field, MoneyInput, SelectInput, Toggle, type Option } from '../ui/fields';
import Stage from '../ui/Stage';
import { advise, emptyPlan, monthlyGross, planRules, splitError, splitOf, type Plan, type Situation, type Split } from './plan';
import Result from './Result';
import SplitBar from './SplitBar';
import './Planner.css';

const STEPS = ['pay', 'split', 'home', 'savings', 'extras', 'result'] as const;
type StepId = typeof STEPS[number];

const SITUATIONS: Option[] = [
    ['education', 'I\'m paying off an education loan'],
    ['interest', 'I earn bank or FD interest'],
    ['shares', 'I own shares or mutual funds'],
    ['disabledSelf', 'I have a certified disability'],
    ['disabledFamily', 'I support a family member with one'],
];

const Conversation = ({ journey, step }: { journey: NonNullable<ReturnType<typeof useJourney>>; step: StepId }) => {
    const { taxpayer, today, ret } = journey;
    // Plans saved by an earlier version may lack newer answers.
    const plan: Plan = { ...emptyPlan(), ...useSelector((s: RootState) => s.plans[taxpayer.id]) };
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [editing, setEditing] = useState(plan.split !== null);
    const [tried, setTried] = useState(false);
    const heading = useRef<HTMLHeadingElement>(null);
    useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);

    const index = STEPS.indexOf(step);
    if (index > 0 && plan.pay === 0) return <Navigate to="/plan/pay" replace />;

    const set = (change: Partial<Plan>) => dispatch(savePlan({ id: taxpayer.id, plan: { ...plan, ...change } }));
    const split = splitOf(plan);
    const setSplit = (change: Partial<Split>) => set({ split: { ...split, ...change } });
    const advice = advise(plan, taxpayer.dob, today, ret.data.salary.employerCategory);
    const { tax } = advice;

    const errors: Record<StepId, string | undefined> = {
        pay: plan.pay > 0 ? undefined : 'Enter your pay to continue.',
        split: splitError(plan),
        home: !plan.home ? 'Pick the one that fits.'
            : plan.home === 'rent' && !plan.rent ? 'Enter your rent.'
                : plan.home === 'rent' && !plan.city ? 'Choose your city.' : undefined,
        savings: undefined, extras: undefined, result: undefined,
    };
    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (errors[step]) setTried(true);
        else navigate(`/plan/${STEPS[index + 1]}`);
    };

    const titles: Record<StepId, string> = {
        pay: 'What does your job pay?',
        split: 'Here\'s where your pay goes',
        home: 'Where do you live?',
        savings: 'What do you already pay for?',
        extras: 'Does any of this fit you?',
        result: tax === 0 ? 'You\'re on track for ₹0 tax' : `You're heading for ${rupees(tax)} in tax`,
    };
    const helps: Record<StepId, string> = {
        pay: 'Your offer letter shows your CTC. Your payslip shows your monthly pay. Either one works.',
        split: plan.split ? 'This is one month, from your payslip figures.' : 'This is one month, using the way companies usually split it. Yours may differ.',
        home: 'Rent and home loans are the two biggest things that can lower tax in the old regime.',
        savings: 'Fill in only what you pay in a year. Leave the rest empty, and don\'t worry about tax rules. I\'ll sort out what counts.',
        extras: 'People often miss these. Pick all that fit, or just continue.',
        result: '',
    };

    return (
        <Stage progress={STEPS.map((_, i) => (i < index || step === 'result' ? 1 : 0))} seed={taxpayer.id} compact
            bill={plan.pay > 0 ? { ...advice.both[advice.best], balance: tax } : undefined} label="tax for the year">
            <button type="button" className="text-button back" onClick={() => navigate(index ? `/plan/${STEPS[index - 1]}` : '/')}><ChevronLeft size={20} /> Back</button>
            <form className="question" onSubmit={submit} noValidate>
                <h1 ref={heading} tabIndex={-1}>{titles[step]}</h1>
                {helps[step] && <p className="lede"><Explain>{helps[step]}</Explain></p>}

                {step === 'pay' && (
                    <>
                        <Choices chosen={[plan.payKind]} options={[['ctc', 'I know my yearly CTC'], ['monthly', 'I have my payslip']]}
                            onPick={v => { if (v !== plan.payKind) set({ payKind: v as Plan['payKind'], pay: 0, split: null }); }} />
                        <BigMoney label={plan.payKind === 'ctc' ? 'CTC for the year' : 'Monthly pay before anything is cut'} value={plan.pay} onChange={pay => set({ pay, split: null })} />
                    </>
                )}

                {step === 'split' && (
                    <>
                        <SplitBar plan={plan} />
                        {editing ? (
                            <div className="field-grid">
                                <Field label="Basic + DA a month"><MoneyInput value={split.basic} onChange={basic => setSplit({ basic })} /></Field>
                                <Field label="HRA a month"><MoneyInput value={split.hra} onChange={hra => setSplit({ hra })} /></Field>
                                <Field label="PF cut from your pay a month"><MoneyInput value={split.ownPf} onChange={ownPf => setSplit({ ownPf })} /></Field>
                                {plan.payKind === 'ctc' && (
                                    <>
                                        <Field label="Employer's PF a month"><MoneyInput value={split.employerPf} onChange={employerPf => setSplit({ employerPf })} /></Field>
                                        <Field label="Gratuity a month" note="In your offer letter. Leave empty if it isn't part of your CTC"><MoneyInput value={split.gratuity} onChange={gratuity => setSplit({ gratuity })} /></Field>
                                    </>
                                )}
                            </div>
                        ) : (
                            <div className="actions"><button type="button" className="text-button" onClick={() => setEditing(true)}>I have my payslip, let me correct this</button></div>
                        )}
                        <p className="callout good">Before tax, that's {rupees(monthlyGross(plan))} a month, or {rupees(monthlyGross(plan) * 12)} a year. This is the figure tax is based on{plan.payKind === 'ctc' && ', not your CTC'}.</p>
                    </>
                )}

                {step === 'home' && (
                    <>
                        <Choices chosen={[plan.home]} onPick={home => set({ home: home as Plan['home'] })} options={[
                            ['rent', 'I pay rent'], ['parents', 'With my parents'], ['own', 'In a home I own'], ['free', 'Somewhere else, rent free'],
                        ]} />
                        {plan.home === 'rent' && (
                            <>
                                <div className="field-grid">
                                    <Field label="Rent a month"><MoneyInput value={plan.rent} onChange={rent => set({ rent })} /></Field>
                                    <Field label="City"><SelectInput value={plan.city} placeholder="Choose" onChange={city => set({ city })} options={[...HRA_HALF_CITIES.map(c => [c, c] as [string, string]), ['other', 'Anywhere else']]} /></Field>
                                </div>
                                <p className="callout"><Explain>Keep your rent receipts and pay by bank transfer. If the rent is over ₹1 lakh a year, HR will also ask for your landlord's PAN.</Explain></p>
                            </>
                        )}
                        {plan.home === 'parents' && <p className="callout">If you really pay them rent, it can count too. I'll tell you at the end if that's worth it.</p>}
                        {plan.home === 'own' && (
                            <>
                                <div className="field-grid">
                                    <Field label="Home loan interest this year"><MoneyInput value={plan.loanInterest} onChange={loanInterest => set({ loanInterest })} /></Field>
                                    <Field label="Home loan principal this year"><MoneyInput value={plan.loanPrincipal} onChange={loanPrincipal => set({ loanPrincipal })} /></Field>
                                </div>
                                <p className="callout">No loan? Leave both empty. Otherwise your bank app shows both in its interest certificate.</p>
                            </>
                        )}
                    </>
                )}

                {step === 'savings' && (
                    <>
                        {split.ownPf > 0 && <p className="callout good"><Explain>{`I've already counted ${rupees(split.ownPf * 12)} a year of PF from your salary.`}</Explain></p>}
                        <div className="field-grid">
                            <Field label="Life insurance, PPF, ELSS, school tuition fees" wide note="Add them all up"><MoneyInput value={plan.invested} onChange={invested => set({ invested })} /></Field>
                            <Field label="Health insurance for you, spouse, children"><MoneyInput value={plan.health} onChange={health => set({ health })} /></Field>
                            <Field label="Health insurance for your parents"><MoneyInput value={plan.parentsHealth} onChange={parentsHealth => set({ parentsHealth })} /></Field>
                            <Field label="NPS you pay yourself"><MoneyInput value={plan.ownNps} onChange={ownNps => set({ ownNps })} /></Field>
                        </div>
                        {plan.parentsHealth > 0 && <Toggle checked={plan.parentsSenior} onChange={parentsSenior => set({ parentsSenior })}>One of my parents is 60 or older</Toggle>}
                    </>
                )}

                {step === 'extras' && (
                    <>
                        <Choices many options={SITUATIONS} chosen={plan.situations} onPick={v => {
                            const id = v as Situation;
                            set({ situations: plan.situations.includes(id) ? plan.situations.filter(x => x !== id) : [...plan.situations, id] });
                        }} />
                        {(plan.situations.includes('education') || plan.situations.includes('interest')) && (
                            <div className="field-grid">
                                {plan.situations.includes('education') && <Field label="Education loan interest you pay in a year" note="Only the interest, not the full EMI"><MoneyInput value={plan.educationInterest} onChange={educationInterest => set({ educationInterest })} /></Field>}
                                {plan.situations.includes('interest') && <Field label="Bank and FD interest in a year"><MoneyInput value={plan.bankInterest} onChange={bankInterest => set({ bankInterest })} /></Field>}
                            </div>
                        )}
                        {plan.situations.includes('disabledSelf') && <Toggle checked={plan.severeSelf} onChange={severeSelf => set({ severeSelf })}>My certificate says 80% or more</Toggle>}
                        {plan.situations.includes('disabledFamily') && <Toggle checked={plan.severeFamily} onChange={severeFamily => set({ severeFamily })}>My family member's certificate says 80% or more</Toggle>}
                    </>
                )}

                {step === 'result' && <Result plan={plan} advice={advice} today={today} />}

                {tried && errors[step] && <p className="callout stop" role="alert">{errors[step]}</p>}
                {step !== 'result' && <div className="actions"><button className="button">{step === 'extras' ? 'Show my plan' : 'Continue'}</button></div>}
            </form>
        </Stage>
    );
};

const Planner = () => {
    const journey = useJourney();
    const { step } = useParams();
    if (!journey) return <Navigate to="/" replace />;
    const { taxpayer, today } = journey;
    if (today > planRules.fyEnd || taxpayer.residentialStatus !== 'RES') {
        return (
            <div className="page">
                <h1>I can't plan this one yet</h1>
                <p className="lede">{today > planRules.fyEnd ? 'My planning rules only cover income up to March 2027.' : 'The planner only covers people who are resident in India for tax.'}</p>
                <Link to="/">Go back home</Link>
            </div>
        );
    }
    const id = STEPS.find(s => s === step);
    if (!id) return <Navigate to="/plan/pay" replace />;
    return <Conversation key={`${taxpayer.id}/${id}`} journey={journey} step={id} />;
};

export default Planner;
