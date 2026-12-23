import { useState } from 'react';
import { CheckCircle2, Circle, Download, Info } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { Field, SelectInput, TextInput } from '../components/fields';
import NoTaxpayer from '../components/NoTaxpayer';
import { AADHAAR, ACCOUNT_NO, ACCOUNT_TYPES, IFSC } from '../filing/codes';
import { formatDate, rupees } from '../filing/dates';
import type { FilingStatus } from '../filing/model';
import { useActiveReturn } from '../filing/useActiveReturn';
import { buildItr1, type PrivateDetails } from '../itr/itr1';
import { setStatus } from '../store/slices/returnsSlice';
import './SubmitTrack.css';

const STAGES: FilingStatus[] = ['Draft', 'Filed', 'Verified', 'Processed', 'Refund Issued'];
/** Issued when registering as a software provider with the income tax department. */
const SOFTWARE_ID: string | undefined = import.meta.env.VITE_ITR_SOFTWARE_ID || undefined;

const download = (name: string, content: unknown) => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(content)], { type: 'application/json' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: name });
    link.click();
    URL.revokeObjectURL(url);
};

const SubmitTrack = () => {
    const { taxpayer, ret, returnId: key, rules, issues, computation: c, today, filedOn } = useActiveReturn();
    const dispatch = useDispatch();
    // Kept in memory only: these must never reach the saved store.
    const [priv, setPriv] = useState<PrivateDetails>({ aadhaar: '', bankName: '', ifsc: '', accountNo: '', accountType: 'SB' });
    const [showErrors, setShowErrors] = useState(false);

    if (!taxpayer) return <NoTaxpayer />;

    const set = (change: Partial<PrivateDetails>) => setPriv({ ...priv, ...change });
    const isDraft = ret.status === 'Draft';
    const checklist = [
        { label: issues.length ? `Return complete (${issues.length} left to fix)` : 'Return complete, with no errors', done: issues.length === 0 },
        { label: c.balance > 0 ? `Tax paid (${rupees(c.balance)} still to pay)` : 'No tax left to pay', done: c.balance <= 0 },
        { label: `Within the filing window (closes ${formatDate(rules.belatedDeadline)})`, done: today <= rules.belatedDeadline },
    ];
    const ready = checklist.every(i => i.done);

    const problems: Partial<Record<keyof PrivateDetails, string>> = {
        aadhaar: AADHAAR.test(priv.aadhaar) ? undefined : 'Enter the 12-digit Aadhaar number.',
        bankName: priv.bankName.trim() ? undefined : 'Enter the bank name.',
        ifsc: IFSC.test(priv.ifsc) ? undefined : 'Enter an 11-character IFSC.',
        accountNo: ACCOUNT_NO.test(priv.accountNo) ? undefined : 'Enter a valid account number.',
    };
    const err = (field: keyof PrivateDetails) => (showErrors ? problems[field] : undefined);

    const handleDownload = () => {
        const invalid = Object.values(problems).some(Boolean);
        setShowErrors(invalid);
        if (invalid) return;
        const json = buildItr1({ taxpayer, data: ret.data, c, rules, filedOn, priv, softwareId: SOFTWARE_ID });
        download(`${SOFTWARE_ID ? '' : 'DRAFT-'}ITR1-AY${rules.id}.json`, json);
    };

    return (
        <div className="submit-container">
            <div className="submit-header">
                <h2>Submit & Track</h2>
                <p className="text-muted">Returns are filed on the income tax portal. This page gets yours ready and tracks it afterwards.</p>
            </div>

            {isDraft && (
                <>
                    <div className="card checklist-card">
                        <h3>Before you file</h3>
                        <ul className="checklist">
                            {checklist.map(item => (
                                <li key={item.label} className={`checklist-item ${item.done ? 'done' : 'pending'}`}>
                                    {item.done ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                                    <span>{item.label}</span>
                                </li>
                            ))}
                        </ul>
                        {issues.length > 0 && <div className="checklist-warning"><Info size={16} /><Link to="/start-filing">Finish your return</Link></div>}
                        {issues.length === 0 && c.balance > 0 && (
                            <div className="checklist-warning">
                                <Info size={16} />
                                <span>Pay with e-Pay Tax on the portal (self-assessment tax), then add the challan under <Link to="/start-filing">Taxes Paid</Link>.</span>
                            </div>
                        )}
                    </div>

                    <div className="card">
                        <h3>Download the return</h3>
                        <p className="text-muted mb-3">Aadhaar and bank details go only into the downloaded file. They are not saved here.</p>
                        {!SOFTWARE_ID && (
                            <div className="notice warn">
                                This file is a draft: the portal won't accept it until this app has a software ID from the income tax department.
                                For now, use it with the Tax Summary as a reference while you file online on the portal.
                            </div>
                        )}
                        <fieldset className="form-section" disabled={!ready}>
                            <div className="private-grid">
                                <Field label="Aadhaar number" error={err('aadhaar')}><TextInput value={priv.aadhaar} maxLength={12} autoComplete="off" onChange={aadhaar => set({ aadhaar })} /></Field>
                                <Field label="Bank name" error={err('bankName')}><TextInput value={priv.bankName} maxLength={125} autoComplete="off" onChange={bankName => set({ bankName })} /></Field>
                                <Field label="IFSC" error={err('ifsc')}><TextInput value={priv.ifsc} upper maxLength={11} autoComplete="off" onChange={ifsc => set({ ifsc })} /></Field>
                                <Field label="Account number (for refunds)" error={err('accountNo')}><TextInput value={priv.accountNo} maxLength={20} autoComplete="off" onChange={accountNo => set({ accountNo })} /></Field>
                                <Field label="Account type"><SelectInput value={priv.accountType} options={ACCOUNT_TYPES} onChange={accountType => set({ accountType })} /></Field>
                            </div>
                            <button className="btn btn-primary" onClick={handleDownload}><Download size={18} /> Download {SOFTWARE_ID ? 'ITR-1 JSON' : 'draft JSON'}</button>
                        </fieldset>
                    </div>
                </>
            )}

            <div className="card verification-card">
                <h3>After filing: verify within 30 days</h3>
                <p className="text-muted mb-3">A return that isn't verified doesn't count as filed. On the portal, choose one of:</p>
                <div className="verification-options">
                    {[
                        ['Aadhaar OTP', 'The quickest way. Your mobile number must be linked to Aadhaar.'],
                        ['Net banking', 'Log in to your bank and open the income tax portal from there.'],
                        ['Signed ITR-V by post', 'Print, sign and send it to CPC, Bengaluru so that it arrives within 30 days.'],
                    ].map(([title, desc]) => (
                        <div className="verification-option" key={title}>
                            <div className="vo-content"><span className="vo-title">{title}</span><span className="vo-desc">{desc}</span></div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="card timeline-card">
                <h3>Filing Timeline</h3>
                <div className="timeline">
                    {STAGES.map((stage, i) => (
                        <div key={stage} className={`tl-step ${i <= STAGES.indexOf(ret.status) ? 'completed' : ''} ${stage === ret.status ? 'current' : ''}`}>
                            <div className="tl-dot"></div>
                            <span className="tl-label">{stage}</span>
                        </div>
                    ))}
                </div>
                <Field label="Update the status" note="This app can't see the portal, so update this yourself. Marking a return as filed locks it; choose Draft to unlock.">
                    <SelectInput value={ret.status} options={STAGES.map(s => [s, s])} onChange={s => dispatch(setStatus({ key, status: s as FilingStatus, today }))} />
                </Field>
            </div>
        </div>
    );
};

export default SubmitTrack;
