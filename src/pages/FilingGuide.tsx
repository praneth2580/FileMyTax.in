import { useEffect, useState, type ReactNode } from 'react';
import { Check, ExternalLink } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { rupees } from '../filing/dates';
import type { ReturnData } from '../filing/model';
import { PORTAL, portalFigures } from '../filing/portal';
import { markDone } from '../store/slices/returnsSlice';
import type { Computation } from '../tax/compute';
import Copy from '../ui/Copy';
import { Explain } from '../ui/Explain';
import { lateCharges, onlyLateFee } from '../ui/words';

export const PortalLink = ({ to, children, button }: { to: string; children: ReactNode; button?: boolean }) => (
    <a href={to} target="_blank" rel="noreferrer" className={button ? 'button' : 'portal-link'}>
        {children} <ExternalLink size={button ? 20 : 16} aria-hidden="true" /><span className="sr-only">(opens in a new tab)</span>
    </a>
);

interface Props {
    returnId: string; data: ReturnData; c: Computation; year: string; done: string[];
    isLate: boolean; correcting: boolean; onFiled: () => void;
}

interface GuideStep { id: string; title: string; body: ReactNode; next?: string }

/** Every tap on the portal, with the person's own figures. Follows the department's ITR-1 user manual. */
const FilingGuide = ({ returnId, data, c, year, done, isLate, correcting, onFiled }: Props) => {
    const dispatch = useDispatch();
    const [chosen, setChosen] = useState<string | null>(null);
    // Steps above collapse when one opens, so bring the new one back into view.
    useEffect(() => { if (chosen) document.getElementById(`${chosen}-head`)?.focus(); }, [chosen]);
    const extra = lateCharges(c);
    const section = correcting ? '139(5), revised return' : isLate ? '139(4), belated return' : '139(1), filed on or before the due date';

    const steps: GuideStep[] = [
        {
            id: 'file-ready', title: 'Get these ready', next: 'I have these',
            body: (
                <>
                    <ul className="plain-list">
                        <li><Explain>Your PAN, which is your user ID on the portal, and your portal password</Explain></li>
                        <li>The phone with your Aadhaar-linked number, for the OTP</li>
                        <li><Explain>Your bank account number and IFSC</Explain></li>
                        {data.salary.salary > 0 && <li><Explain>Form 16, to compare the figures</Explain></li>}
                        {correcting && <li>The acknowledgement number and date of the return you sent before</li>}
                    </ul>
                    <p>Never used the portal? <PortalLink to={PORTAL.register}>Create your account</PortalLink></p>
                    <p>Not sure your PAN and Aadhaar are linked? <PortalLink to={PORTAL.linkAadhaar}>Check or link them</PortalLink></p>
                </>
            ),
        },
        {
            id: 'file-signin', title: 'Sign in', next: 'I\'m signed in',
            body: (
                <>
                    <PortalLink to={PORTAL.signIn} button>Open the sign-in page</PortalLink>
                    <p>It opens in a new tab, so you can keep this one beside it. The portal doesn't allow links past this page, so from here I'll tell you exactly what to tap.</p>
                </>
            ),
        },
        {
            id: 'file-start', title: 'Start the return', next: 'It\'s open',
            body: (
                <ol className="taps">
                    <li>In the top menu, tap <b>e-File</b>, then <b>Income Tax Returns</b>, then <b>File Income Tax Return</b>.</li>
                    <li>Choose assessment year <b>{year}</b> and mode <b>Online</b>, then <b>Continue</b>.</li>
                    <li>Tap <b>Start New Filing</b>. If you began earlier, tap <b>Resume Filing</b>.</li>
                    <li>Choose <b>Individual</b>, then <b>Continue</b>.</li>
                    <li>Choose <b>ITR-1</b>, then <b>Proceed</b>, then <b>Let's Get Started</b>.</li>
                    <li>It asks why you're filing. Most people pick <b>taxable income is more than the basic exemption limit</b>. Then <b>Continue</b>.</li>
                </ol>
            ),
        },
        {
            id: 'file-personal', title: 'Check your personal details', next: 'Confirmed',
            body: (
                <ol className="taps">
                    <li>Open <b>Personal Information</b>. Your name, PAN and address are already there.</li>
                    <li>For the filing section, choose <b>{section}</b>.{correcting && ' Enter the acknowledgement number and date of your first return.'}</li>
                    <li>When it asks if you want to opt out of the new tax regime, choose <b>{c.regime === 'new' ? 'No' : 'Yes'}</b>.</li>
                    <li>Check your bank account{c.balance < 0 && '. Your refund goes there, so it must be pre-validated'}.</li>
                    <li>Tap <b>Confirm</b> at the bottom.</li>
                </ol>
            ),
        },
        {
            id: 'file-figures', title: 'Match these figures', next: 'They match',
            body: (
                <>
                    <p>The portal fills in most of this for you. Open each section, compare it with my list, change what's wrong, and tap <b>Confirm</b> in each one.</p>
                    {portalFigures(data, c).map(g => (
                        <div key={g.section} className="figures">
                            <h3>{g.section}</h3>
                            <dl>{g.rows.map(([label, amount]) => (
                                <div key={label}><dt><Explain>{label}</Explain></dt><dd>{rupees(amount)}<Copy value={String(amount)} label={label} /></dd></div>
                            ))}</dl>
                        </div>
                    ))}
                    <p className="callout">If the portal shows income or tax that isn't in my list, don't delete it. Your bank or employer probably reported it. If it's yours, <Link to="/return/check">add it to your answers</Link> so both match.</p>
                </>
            ),
        },
        {
            id: 'file-compare', title: 'Compare the final amount', next: c.balance > 0 ? 'Same amount' : 'It matches',
            body: (
                <>
                    <p>Open <b>Total Tax Liability</b>. It should be close to this:</p>
                    <dl className="figures">
                        <div><dt><Explain>Taxable income</Explain></dt><dd>{rupees(c.taxableIncome)}</dd></div>
                        <div><dt>Tax</dt><dd>{rupees(c.taxLiability)}</dd></div>
                        {extra && <div><dt><Explain>Late fee and interest</Explain></dt><dd>{rupees(c.totalPayable - c.taxLiability)}</dd></div>}
                        <div><dt>Already paid</dt><dd>{rupees(c.taxesPaid)}</dd></div>
                        <div className="total"><dt>{c.balance < 0 ? 'Refund' : 'Left to pay'}</dt><dd>{rupees(Math.abs(c.balance))}</dd></div>
                    </dl>
                    <p className="callout">If the portal shows something quite different, don't submit yet. Go back to the figures and find what differs. The portal's calculation is the one that counts.</p>
                </>
            ),
        },
        ...(c.balance > 0 ? [{
            id: 'file-pay', title: `Pay ${onlyLateFee(c) ? `the ${rupees(c.balance)} late fee` : rupees(c.balance)}`, next: 'I\'ve paid',
            body: (
                <>
                    <p><Explain>{`Your tax is ${rupees(c.taxLiability)}${extra && `, plus ${extra}`}.${c.taxesPaid > 0 ? ` You've already paid ${rupees(c.taxesPaid)}.` : ''} All of this goes to the government, and it's the same wherever you file.`}</Explain></p>
                    <ol className="taps">
                        <li>At the bottom of the same page, tap <b>Pay Now</b>, then <b>Continue</b>.</li>
                        <li>Pay by UPI, card or net banking.</li>
                        <li>When it says the payment worked, tap <b>Back to Return Filing</b>.</li>
                    </ol>
                    <details className="where">
                        <summary>Pay without signing in instead</summary>
                        <ol className="taps">
                            <li><PortalLink to={PORTAL.pay}>Open the payment page</PortalLink> and enter your PAN and mobile number. You'll get an OTP.</li>
                            <li>Choose <b>Income Tax</b>, assessment year <b>{year}</b>, and <b>Self-Assessment Tax (300)</b>.{c.lateFee > 0 && ' The late fee is paid here too, even though it isn\'t tax.'}</li>
                            <li>Pay {rupees(c.balance)} <Copy value={String(c.balance)} label="amount to pay" /> and save the receipt. You'll need its BSR code, date and challan number.</li>
                            <li><Link to="/return/paid?review">Add the payment to your answers</Link>, then enter it under <b>Tax Paid</b> on the portal.</li>
                        </ol>
                        <p>Money gone but no receipt? <PortalLink to={PORTAL.paymentStatus}>Check the payment</PortalLink></p>
                    </details>
                    <p><Link to="/pay-less">See legal ways to pay less</Link></p>
                </>
            ),
        }] : []),
        {
            id: 'file-submit', title: 'Submit it', next: 'Submitted',
            body: (
                <ol className="taps">
                    <li>Tap <b>Preview Return</b>.</li>
                    <li>Tick the declaration, then tap <b>Proceed to Validation</b>. Leave the "TRP" boxes empty.</li>
                    <li>If it lists errors, tap each one to fix it. Otherwise read the preview once.</li>
                    <li>Tap <b>Proceed to Verification</b>.</li>
                </ol>
            ),
        },
        {
            id: 'file-verify', title: 'Verify it, or it doesn\'t count',
            body: (
                <>
                    <ol className="taps">
                        <li>Choose <b>e-Verify Now</b>, then <b>Continue</b>.</li>
                        <li>Choose <b>OTP on mobile number registered with Aadhaar</b>, then <b>Continue</b>.</li>
                        <li>Tick the box to agree, then tap <b>Generate Aadhaar OTP</b>.</li>
                        <li>Enter the 6 digits and tap <b>Validate</b>.</li>
                        <li>Save the acknowledgement number it shows you.</li>
                    </ol>
                    <p>No OTP today? Submit anyway and verify within 30 days. I'll keep the direct link ready for you.</p>
                    <button type="button" className="button" onClick={onFiled}>I've filed it</button>
                </>
            ),
        },
    ];

    const current = chosen ?? steps.find(s => !done.includes(s.id))?.id ?? steps[steps.length - 1].id;
    return (
        <>
            <ol className="guide">
                {steps.map(({ id, title, body, next }, i) => {
                    const open = id === current;
                    const ticked = done.includes(id);
                    return (
                        <li key={id} className={open ? 'open' : ''}>
                            <h2>
                                <button type="button" id={`${id}-head`} aria-expanded={open} aria-controls={`${id}-body`} onClick={() => setChosen(id)}>
                                    <span className={`guide-dot ${ticked ? 'ticked' : ''}`}>{ticked ? <Check size={18} strokeWidth={3} aria-label="Done" /> : i + 1}</span>{title}
                                </button>
                            </h2>
                            {open && (
                                <div className="guide-body" id={`${id}-body`}>
                                    {body}
                                    {next && (
                                        <button type="button" className={id === 'file-signin' ? 'text-button' : 'button'}
                                            onClick={() => { dispatch(markDone({ key: returnId, question: id })); setChosen(steps[i + 1].id); }}>{next}</button>
                                    )}
                                </div>
                            )}
                        </li>
                    );
                })}
            </ol>
            <p>Stuck on a screen? <PortalLink to={PORTAL.itr1Help}>The department's own ITR-1 guide</PortalLink></p>
        </>
    );
};

export default FilingGuide;
