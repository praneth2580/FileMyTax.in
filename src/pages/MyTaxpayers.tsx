import { useState } from 'react';
import { CheckCircle2, Edit2, Trash2, UserPlus } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { Field, SelectInput, TextInput } from '../components/fields';
import { fullName, maskPan, recommendForm, type IncomeSource, type Taxpayer } from '../filing/model';
import { validateTaxpayer } from '../filing/validation';
import type { RootState } from '../store';
import { returnKey } from '../store/slices/returnsSlice';
import { deleteTaxpayer, saveTaxpayer, setActiveTaxpayer } from '../store/slices/taxpayersSlice';
import { getRules } from '../tax/rules';
import './MyTaxpayers.css';

const SOURCES: [IncomeSource, string, string][] = [
    ['salary', 'Salary / Pension', 'Income from an employer or a pension'],
    ['other', 'Interest & Dividends', 'Bank interest, dividends, family pension'],
    ['smallLtcg', 'Small long-term share gains', 'Listed shares or equity funds, up to ₹1.25 lakh'],
    ['houses', 'More than one house', 'Two or more house properties'],
    ['capitalGains', 'Other Capital Gains', 'Short-term gains, property, gold, or larger gains'],
    ['presumptive', 'Small business or freelance', 'Presumptive income under 44AD, 44ADA or 44AE'],
    ['business', 'Business with full accounts', 'Regular books, or F&O and intraday trading'],
];

type Draft = Omit<Taxpayer, 'id'>;
const BLANK: Draft = { firstName: '', middleName: '', lastName: '', pan: '', dob: '', residentialStatus: 'RES', sources: ['salary', 'other'] };

const TaxpayerForm = ({ existing, others, onDone }: { existing?: Taxpayer; others: Taxpayer[]; onDone: () => void }) => {
    const dispatch = useDispatch();
    const rules = getRules(useSelector((s: RootState) => s.settings.assessmentYear));
    const [draft, setDraft] = useState<Draft>(existing ?? BLANK);
    const [step, setStep] = useState(1);
    const [showErrors, setShowErrors] = useState(false);

    const { sources: sourceError, ...identityErrors } = validateTaxpayer(draft, others, rules);
    const errors: Record<string, string> = showErrors ? identityErrors : {};
    const set = (change: Partial<Draft>) => setDraft({ ...draft, ...change });
    const form = recommendForm(draft);

    const next = () => {
        const ok = Object.keys(identityErrors).length === 0;
        setShowErrors(!ok);
        if (ok) setStep(2);
    };
    const save = () => {
        const clean = { ...draft, firstName: draft.firstName.trim(), middleName: draft.middleName.trim(), lastName: draft.lastName.trim() };
        dispatch(saveTaxpayer({ ...clean, id: existing?.id ?? crypto.randomUUID() }));
        onDone();
    };
    const toggle = (source: IncomeSource) => set({
        sources: draft.sources.includes(source) ? draft.sources.filter(s => s !== source) : [...draft.sources, source],
    });

    return (
        <div className="card add-flow-card">
            <div className="card-header pb-0">
                <h3>{step === 1 ? 'Step 1: Identity Details' : 'Step 2: Income Types'}</h3>
                <div className="step-indicator">
                    <span className="step-dot active"></span>
                    <span className="step-line"></span>
                    <span className={`step-dot ${step === 2 ? 'active' : ''}`}></span>
                </div>
            </div>
            <div className="add-flow-content">
                {step === 1 ? (
                    <div className="grid-2-col">
                        <Field label="PAN *" error={errors.pan}><TextInput value={draft.pan} upper maxLength={10} onChange={pan => set({ pan })} /></Field>
                        <Field label="Date of birth *" error={errors.dob}><TextInput type="date" value={draft.dob} onChange={dob => set({ dob })} /></Field>
                        <Field label="First name (as on PAN)"><TextInput value={draft.firstName} maxLength={25} onChange={firstName => set({ firstName })} /></Field>
                        <Field label="Middle name"><TextInput value={draft.middleName} maxLength={25} onChange={middleName => set({ middleName })} /></Field>
                        <Field label="Surname (as on PAN) *" error={errors.lastName}><TextInput value={draft.lastName} maxLength={75} onChange={lastName => set({ lastName })} /></Field>
                        <Field label="Residential status">
                            <SelectInput value={draft.residentialStatus} onChange={v => set({ residentialStatus: v as Draft['residentialStatus'] })}
                                options={[['RES', 'Resident'], ['NRI', 'Non-Resident (NRI)'], ['RNOR', 'Resident but Not Ordinarily Resident']]} />
                        </Field>
                    </div>
                ) : (
                    <div className="income-selection">
                        <p className="text-muted mb-4">Select everything that applies. This decides which ITR form you need.</p>
                        <div className="grid-2-col">
                            {SOURCES.map(([id, title, desc]) => (
                                <label className="checkbox-card" key={id}>
                                    <input type="checkbox" checked={draft.sources.includes(id)} onChange={() => toggle(id)} />
                                    <div className="cc-content">
                                        <span className="cc-title">{title}</span>
                                        <span className="cc-desc">{desc}</span>
                                    </div>
                                </label>
                            ))}
                        </div>
                        {sourceError && <span className="field-error">{sourceError}</span>}
                        <div className="recommended-badge mt-4">
                            <CheckCircle2 color="var(--success)" size={18} />
                            <span>You need: <strong>{form}</strong>{form !== 'ITR-1' && '. Only ITR-1 can be completed here for now.'}</span>
                        </div>
                    </div>
                )}
            </div>
            <div className="add-flow-footer">
                <button className="btn btn-secondary" onClick={() => (step === 1 ? onDone() : setStep(1))}>{step === 1 ? 'Cancel' : 'Back'}</button>
                {step === 1
                    ? <button className="btn btn-primary" onClick={next}>Next Step</button>
                    : <button className="btn btn-primary" disabled={Boolean(sourceError)} onClick={save}>Save Taxpayer</button>}
            </div>
        </div>
    );
};

const MyTaxpayers = () => {
    const dispatch = useDispatch();
    const { list, activeId } = useSelector((s: RootState) => s.taxpayers);
    const returns = useSelector((s: RootState) => s.returns);
    const year = useSelector((s: RootState) => s.settings.assessmentYear);
    // The open form lives in the URL so other pages can link straight to it.
    const [params, setParams] = useSearchParams();
    const editing = list.find(t => t.id === params.get('edit'));
    const formOpen = params.has('add') || Boolean(editing);

    const statusOf = (t: Taxpayer) => returns[returnKey(t.id, year)]?.status ?? 'Draft';
    const badge = (t: Taxpayer) => (
        <span className={`badge badge-${statusOf(t) === 'Draft' ? 'warning' : 'success'}`}>{statusOf(t)}</span>
    );
    const remove = (t: Taxpayer) => {
        if (window.prompt(`This deletes ${fullName(t)} and all their returns. Type DELETE to confirm.`) === 'DELETE') dispatch(deleteTaxpayer(t.id));
    };
    const actions = (t: Taxpayer) => (
        <>
            <button className="icon-btn text-muted" aria-label={`Edit ${fullName(t)}`} onClick={() => setParams({ edit: t.id })}><Edit2 size={16} /></button>
            <button className="icon-btn text-error" aria-label={`Delete ${fullName(t)}`} onClick={() => remove(t)}><Trash2 size={16} /></button>
        </>
    );

    return (
        <div className="taxpayer-container">
            <div className="taxpayer-header">
                <div>
                    <h2>My Taxpayers</h2>
                    <p className="text-muted">Prepare returns for yourself and your family.</p>
                </div>
                {!formOpen && <button className="btn btn-primary" onClick={() => setParams({ add: '1' })}><UserPlus size={18} /> Add Taxpayer</button>}
            </div>

            {formOpen ? (
                <TaxpayerForm key={editing?.id ?? 'new'} existing={editing} others={list.filter(t => t.id !== editing?.id)} onDone={() => setParams({})} />
            ) : list.length === 0 ? (
                <div className="card text-muted">No taxpayers yet. Add one to start a return.</div>
            ) : (
                <div className="taxpayer-list">
                    <div className="desktop-table card p-0">
                        <table className="w-full text-left">
                            <thead>
                                <tr><th>Name</th><th>PAN</th><th>Form</th><th>Status (AY {year})</th><th className="text-right">Actions</th></tr>
                            </thead>
                            <tbody>
                                {list.map(t => (
                                    <tr key={t.id} className={t.id === activeId ? 'active-row' : ''}>
                                        <td className="font-medium">
                                            {fullName(t)}
                                            {t.id === activeId && <span className="badge badge-neutral ml-2">Active</span>}
                                        </td>
                                        <td className="text-muted">{maskPan(t.pan)}</td>
                                        <td><span className="badge badge-neutral">{recommendForm(t)}</span></td>
                                        <td>{badge(t)}</td>
                                        <td className="text-right table-actions">
                                            {t.id !== activeId && <button className="btn btn-secondary btn-sm" onClick={() => dispatch(setActiveTaxpayer(t.id))}>Switch</button>}
                                            {actions(t)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="mobile-cards">
                        {list.map(t => (
                            <div key={t.id} className={`card tp-card ${t.id === activeId ? 'active-card' : ''}`}>
                                <div className="tp-card-header">
                                    <div>
                                        <h4>{fullName(t)}</h4>
                                        <span className="text-muted text-sm">{maskPan(t.pan)} · {recommendForm(t)}</span>
                                    </div>
                                    {badge(t)}
                                </div>
                                <div className="tp-card-actions border-t mt-3 pt-3">
                                    {t.id !== activeId
                                        ? <button className="btn btn-secondary w-full" onClick={() => dispatch(setActiveTaxpayer(t.id))}>Switch Profile</button>
                                        : <span className="text-sm font-medium w-full">Active profile</span>}
                                    <div className="icon-actions">{actions(t)}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default MyTaxpayers;
