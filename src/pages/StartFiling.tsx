import { useState, type ComponentType } from 'react';
import { Check, ChevronLeft, ChevronRight, Save } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import NoTaxpayer from '../components/NoTaxpayer';
import { formatDateTime } from '../filing/dates';
import { useActiveReturn } from '../filing/useActiveReturn';
import { STEPS } from '../filing/validation';
import { setStep } from '../store/slices/returnsSlice';
import DeductionsStep from './filing/DeductionsStep';
import IncomeStep from './filing/IncomeStep';
import PersonalStep from './filing/PersonalStep';
import RegimeStep from './filing/RegimeStep';
import ReviewStep from './filing/ReviewStep';
import TaxesPaidStep from './filing/TaxesPaidStep';
import type { StepProps } from './filing/shared';
import './StartFiling.css';

const PAGES: ComponentType<StepProps>[] = [PersonalStep, IncomeStep, DeductionsStep, TaxesPaidStep, RegimeStep, ReviewStep];

const StartFiling = () => {
    const active = useActiveReturn();
    const { taxpayer, ret, returnId, issues, update } = active;
    const dispatch = useDispatch();
    const navigate = useNavigate();
    /** The step whose errors are showing, because the user tried to move past it. */
    const [checked, setChecked] = useState<number | null>(null);

    if (!taxpayer) return <NoTaxpayer />;

    const step = ret.step;
    const Page = PAGES[step];
    const isLast = step === STEPS.length - 1;
    const locked = ret.status !== 'Draft';
    const stepIssues = issues.filter(i => i.step === step);

    const goTo = (next: number) => {
        // Coming from the review list, show what needs fixing straight away.
        setChecked(isLast && next < step ? next : null);
        dispatch(setStep({ key: returnId, step: next }));
        window.scrollTo(0, 0);
    };
    const next = () => {
        if (stepIssues.length > 0 && !locked) setChecked(step);
        else goTo(step + 1);
    };

    const patch: StepProps['patch'] = (section, change) =>
        update({ ...ret.data, declared: false, [section]: { ...ret.data[section], ...change } });
    const err = (field: string) => (checked === step ? stepIssues.find(i => i.field === field)?.message : undefined);

    return (
        <div className="filing-container">
            <div className="wizard-progress">
                {STEPS.map((label, i) => (
                    <button type="button" key={label} disabled={i > step} onClick={() => goTo(i)}
                        className={`progress-step ${i < step ? 'completed' : ''} ${i === step ? 'current' : ''}`}>
                        <span className="step-circle">{i < step ? <Check size={14} /> : i + 1}</span>
                        <span className="step-label">{label}</span>
                    </button>
                ))}
            </div>

            <div className="card wizard-card">
                {locked && (
                    <div className="notice">
                        This return is marked as {ret.status.toLowerCase()}, so it can't be edited. <Link to="/submit">Change its status</Link>
                    </div>
                )}
                {checked === step && !isLast && stepIssues.length > 0 && (
                    <div className="issue-box" role="alert">
                        <strong>Please fix these before continuing:</strong>
                        <ul>{stepIssues.map((i, n) => <li key={n}>{i.message}</li>)}</ul>
                    </div>
                )}
                <fieldset className="form-section step-content" disabled={locked}>
                    <Page {...active} taxpayer={taxpayer} data={ret.data} patch={patch} err={err} goTo={goTo} />
                </fieldset>
            </div>

            <div className="wizard-footer">
                <button className="btn btn-secondary" onClick={() => navigate('/')}>
                    <Save size={16} /> Continue Later
                </button>
                {ret.updatedAt && <span className="field-help">Saved in this browser, {formatDateTime(ret.updatedAt)}</span>}
                <div className="wizard-nav-btns">
                    {step > 0 && <button className="btn btn-secondary" onClick={() => goTo(step - 1)}><ChevronLeft size={16} /> Previous</button>}
                    {isLast
                        ? <button className="btn btn-primary" disabled={issues.length > 0} onClick={() => navigate('/submit')}><Check size={16} /> Continue to Submit</button>
                        : <button className="btn btn-primary" onClick={next}>Next <ChevronRight size={16} /></button>}
                </div>
            </div>
        </div>
    );
};

export default StartFiling;
