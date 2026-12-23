import { useState } from 'react';
import { Check, Download } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { Link, Navigate } from 'react-router-dom';
import { AADHAAR, ACCOUNT_NO, ACCOUNT_TYPES, IFSC } from '../filing/codes';
import { formatDate } from '../filing/dates';
import type { FilingStatus } from '../filing/model';
import { PORTAL } from '../filing/portal';
import { buildItr1, type PrivateDetails } from '../itr/itr1';
import { useJourney } from '../journey/useJourney';
import { setStatus } from '../store/slices/returnsSlice';
import { Field, SelectInput, TextInput } from '../ui/fields';
import { Reopen } from '../ui/Reopen';
import Stage from '../ui/Stage';
import { Explain } from '../ui/Explain';
import { downloadJson } from '../ui/download';
import FilingGuide, { PortalLink } from './FilingGuide';
import './Finish.css';

/** Issued when registering as a software provider with the income tax department. */
const SOFTWARE_ID: string | undefined = import.meta.env.VITE_ITR_SOFTWARE_ID || undefined;

const Finish = () => {
    const journey = useJourney();
    const dispatch = useDispatch();
    // Kept in memory only: these must never reach the saved store.
    const [priv, setPriv] = useState<PrivateDetails>({ aadhaar: '', bankName: '', ifsc: '', accountNo: '', accountType: 'SB' });
    const [tried, setTried] = useState(false);
    if (!journey) return <Navigate to="/" replace />;

    const { taxpayer, name, ret, returnId: key, rules, issues, computation: c, today, filedOn, progress, correcting, isLate } = journey;
    const mark = (status: Exclude<FilingStatus, 'Draft'>) => dispatch(setStatus({ key, status, today }));
    const draft = ret.status === 'Draft';

    if (draft && issues.length > 0) return <Navigate to="/return" replace />;
    if (draft && !correcting && today > rules.belatedDeadline) return <Navigate to="/" replace />;

    if (!draft) {
        const stages: [Exclude<FilingStatus, 'Draft'>, string][] = [
            ['Filed', 'I filed it'], ['Verified', 'I verified it'], ['Processed', 'The department processed it'],
            ...(c.balance < 0 ? [['Refund Issued', 'My refund arrived'] as [Exclude<FilingStatus, 'Draft'>, string]] : []),
        ];
        const at = stages.findIndex(([s]) => s === ret.status);
        const words: Record<string, [string, string]> = {
            Filed: [`Nicely done, ${name}`, 'One thing left: verify it on the portal within 30 days, or it won\'t count as filed. Aadhaar OTP is the quickest way.'],
            Verified: ['Now it\'s their turn', 'The tax department checks your return next. You\'ll hear by email and SMS.'],
            Processed: ['Your return is processed', c.balance < 0 ? 'Your refund goes to the bank account you gave on the portal.' : 'You\'re done for this year.'],
            'Refund Issued': [`That's a wrap, ${name}`, 'Your refund is in and your return is complete. See you next year.'],
        };
        return (
            <Stage progress={[1, 1, 1, 1, 1, 1]} seed={taxpayer.id} bill={c}>
                <div className="finish">
                    <h1>{words[ret.status][0]}</h1>
                    <p className="lede"><Explain>{words[ret.status][1]}</Explain></p>
                    {ret.status === 'Filed' && (
                        <>
                            <PortalLink to={PORTAL.verify} button>Verify my return</PortalLink>
                            <ol className="taps">
                                <li>Enter your PAN, choose assessment year <b>{rules.id}</b>, then enter your acknowledgement number and mobile number.</li>
                                <li>Choose <b>OTP on mobile number registered with Aadhaar</b> and enter the code.</li>
                                <li>Come back and tap "I verified it" below. If you already verified while filing, tap it now.</li>
                            </ol>
                            <p>Need another way, such as net banking? <PortalLink to={PORTAL.verifyHelp}>See every option</PortalLink></p>
                        </>
                    )}
                    {(ret.status === 'Verified' || (ret.status === 'Processed' && c.balance < 0)) && (
                        <>
                            <PortalLink to={PORTAL.signIn} button>Check on my return</PortalLink>
                            <p>After signing in, tap <b>e-File</b>, then <b>Income Tax Returns</b>, then <b>View Filed Returns</b>. The status{c.balance < 0 && ' and your refund'} will be next to {rules.id}.</p>
                        </>
                    )}
                    <ol className="track">
                        {stages.map(([status, label], i) => (
                            <li key={status}>
                                <button className={i <= at ? 'done' : ''} aria-current={i === at ? 'step' : undefined} onClick={() => mark(status)}>
                                    <span className="track-dot">{i <= at && <Check size={16} strokeWidth={3} />}</span>{label}
                                </button>
                            </li>
                        ))}
                    </ol>
                    <p>I can't see the portal, so tap each step when it happens.</p>
                    <div className="actions"><Reopen returnId={key} className="text-button" /></div>
                </div>
            </Stage>
        );
    }

    const problems: Partial<Record<keyof PrivateDetails, string>> = {
        aadhaar: AADHAAR.test(priv.aadhaar) ? undefined : 'Enter the 12-digit Aadhaar number.',
        bankName: priv.bankName.trim() ? undefined : 'Enter the bank name.',
        ifsc: IFSC.test(priv.ifsc) ? undefined : 'Enter an 11-character IFSC.',
        accountNo: ACCOUNT_NO.test(priv.accountNo) ? undefined : 'Enter a valid account number.',
    };
    const err = (field: keyof PrivateDetails) => (tried ? problems[field] : undefined);
    const set = (change: Partial<PrivateDetails>) => setPriv({ ...priv, ...change });
    const save = () => {
        const invalid = Object.values(problems).some(Boolean);
        setTried(invalid);
        if (!invalid) downloadJson(`${SOFTWARE_ID ? '' : 'DRAFT-'}ITR1-AY${rules.id}.json`,
            buildItr1({ taxpayer, data: ret.data, c, rules, filedOn, priv, softwareId: SOFTWARE_ID }));
    };

    return (
        <Stage progress={progress} seed={taxpayer.id} bill={c}>
            <div className="finish">
                <h1>{correcting ? 'Now, send the correction' : 'Let\'s file it together'}</h1>
                <p className="lede">
                    {correcting ? 'You do this on the income tax portal, as a revised return. The portal shows the last date and any fee for it.' : `You file on the income tax portal, by ${formatDate(isLate ? rules.belatedDeadline : rules.dueDate)}. I'll go through every tap with you.`} My figures are estimates that no tax professional has reviewed, so check them against the portal's before you submit.
                </p>
                <div className="actions"><Link to="/return/check">Change my answers</Link></div>
                <FilingGuide key={key} returnId={key} data={ret.data} c={c} year={rules.id} done={ret.done} isLate={isLate} correcting={correcting} onFiled={() => mark('Filed')} />
                {!correcting && <details className="where">
                    <summary>Download the return as a file</summary>
                    <div className="file-form">
                        <p>
                            {SOFTWARE_ID ? 'Upload this file on the portal instead of typing.' : 'This is a draft copy. The portal won\'t accept it until this app is registered with the tax department.'}
                            {' '}Your Aadhaar and bank details go only into the file. I don't keep them.
                        </p>
                        <div className="field-grid">
                            <Field label="Aadhaar number" error={err('aadhaar')}><TextInput value={priv.aadhaar} inputMode="numeric" maxLength={12} autoComplete="off" onChange={aadhaar => set({ aadhaar })} /></Field>
                            <Field label="Bank name" error={err('bankName')}><TextInput value={priv.bankName} maxLength={125} autoComplete="off" onChange={bankName => set({ bankName })} /></Field>
                            <Field label="Account number" error={err('accountNo')}><TextInput value={priv.accountNo} maxLength={20} autoComplete="off" onChange={accountNo => set({ accountNo })} /></Field>
                            <Field label="IFSC" error={err('ifsc')}><TextInput value={priv.ifsc} upper maxLength={11} autoComplete="off" onChange={ifsc => set({ ifsc })} /></Field>
                            <Field label="Account type"><SelectInput value={priv.accountType} options={ACCOUNT_TYPES as [string, string][]} onChange={accountType => set({ accountType })} /></Field>
                        </div>
                        <button className="button" onClick={save} disabled={c.balance > 0}><Download size={20} /> {SOFTWARE_ID ? 'Download return' : 'Download draft'}</button>
                        {c.balance > 0 && <p>You can download it once the tax is paid and added.</p>}
                    </div>
                </details>}
            </div>
        </Stage>
    );
};

export default Finish;
