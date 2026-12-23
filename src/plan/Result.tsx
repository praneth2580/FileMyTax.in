import { useState } from 'react';
import { Copy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { rupees } from '../filing/dates';
import { Explain } from '../ui/Explain';
import { monthsLeft, splitOf, type Advice, type Plan, type Step } from './plan';

const HrMessage = ({ step }: { step: Step }) => {
    const [copied, setCopied] = useState(false);
    const text = `Hi, does our company offer employer contributions to NPS? If so, I'd like ${rupees(step.monthly!)} a month of my current salary to go into my NPS account as the employer's contribution, within the limit of ${Math.round(step.share! * 100)}% of basic pay in the ${step.regime} tax regime. Could you tell me what you need from me and when it can start?`;
    return (
        <details className="where">
            <summary>What to write to HR</summary>
            <p>{text}</p>
            <button type="button" className="text-button" onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => setCopied(false))}>
                <Copy size={18} /> {copied ? 'Copied' : 'Copy message'}
            </button>
        </details>
    );
};

const Result = ({ plan, advice, today }: { plan: Plan; advice: Advice; today: string }) => {
    const { both, best, tax, oldClaims, claimsUseless, steps } = advice;
    const s = splitOf(plan);
    const left = monthsLeft(today);
    const gap = both.old.taxLiability - both.new.taxLiability;

    const words = (step: Step): [title: string, detail: string] => {
        switch (step.id) {
            case 'nps': return ['Ask your employer to pay into NPS for you',
                `Move ${rupees(step.monthly!)} a month of your salary into NPS as your employer's share, and that part isn't taxed. ${left > 0 && step.thisYear ? `Starting next month still saves about ${rupees(step.thisYear)} by 31 March. ` : ''}Your take-home pay drops, and most of the money stays locked until you're 60, so only do it if you can spare it.`];
            case 'hra': return ['Ask HR to show part of your pay as HRA',
                `You pay rent, but your salary has no HRA, so none of the rent counts. With ${rupees(step.monthly!)} a month as HRA, the old regime would cost you less.`];
            case 'parents': return ['Paying your parents rent can count',
                `If you really pay them, for example ${rupees(step.monthly!)} a month by bank transfer with a rent agreement, it counts as rent in the old regime. They must own the home and add the rent to their own income, which could mean tax for them. Don't show rent you don't pay.`];
            case 'claims': return ['Fill up your old regime savings',
                `This takes up to ${rupees(step.cost!)} more in all: PF, PPF or ELSS under 80C, health insurance under 80D, and your own NPS. Only put money where you'd want it anyway. You need to pay by 31 March.`];
            case 'tell': return ['Tell HR you want the old regime',
                'Employers cut tax using the new regime unless you ask. Send your rent receipts and other proofs when they ask, often in January. Then choose the old regime when you file, and file on time.'];
            case 'ontime': return ['File your return by 31 July 2027',
                tax === 0 ? 'Filing on time costs nothing and avoids a late fee of up to ₹5,000. If any TDS was cut during the year, this is how you get it back.'
                    : 'It avoids a late fee of up to ₹5,000, and keeps the old regime open to you.'];
        }
    };

    const claimNames = [both.old.hraExemption > 0 && 'rent', both.old.house.interest > 0 && 'home loan', both.old.deductions.s80C > 0 && 'PF and savings', both.old.deductions.s80D > 0 && 'health cover', both.old.deductions.s80CCD1B > 0 && 'NPS']
        .filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1');

    return (
        <>
            <p className="lede">
                <Explain>{tax === 0
                    ? `On this salary, you'll owe no tax in the ${best} regime. Don't let anyone sell you a policy to "save tax", because there's none to save.`
                    : `That's on your salary for April 2026 to March 2027, in the ${best} regime.${steps.some(x => x.saving) ? ' Here\'s what could bring it down.' : ''}`}</Explain>
            </p>
            <ol className="plan-steps">
                {steps.map(step => {
                    const [title, detail] = words(step);
                    return (
                        <li key={step.id}>
                            <h2>{title}</h2>
                            {step.saving && <p className="plan-saving">Saves up to {rupees(step.saving)} in a full year</p>}
                            <p><Explain>{detail}</Explain></p>
                            {step.id === 'nps' && <HrMessage step={step} />}
                        </li>
                    );
                })}
            </ol>
            {steps.filter(x => x.saving).length > 1 && <p>These savings overlap, so they won't add up to the full total.</p>}

            <section className="plan-why">
                <h2>What about rent, PF and insurance?</h2>
                <p><Explain>{oldClaims === 0 ? 'They only count in the old regime, and you don\'t have any so far.'
                    : `They only count in the old regime. Your ${claimNames} would take ${rupees(oldClaims)} off your income there.`}</Explain></p>
                <div className="plan-compare">
                    {(['new', 'old'] as const).map(r => (
                        <p key={r} className={r === best ? 'chosen' : ''}><span>{r === 'new' ? 'New regime' : 'Old regime'}</span><strong>{rupees(both[r].taxLiability)}</strong></p>
                    ))}
                </div>
                <p>
                    {gap > 0 ? `Even so, the new regime costs you ${rupees(gap)} less, because its rates are lower.`
                        : gap < 0 ? `For you, that's enough to beat the new regime by ${rupees(-gap)}.` : 'Both cost you the same, and the new regime needs no proofs.'}
                    {claimsUseless && ' Buying more insurance or tax-saving funds wouldn\'t change that.'}
                </p>
                {plan.home === 'parents' && !steps.some(x => x.id === 'parents') && <p>Paying your parents rent wouldn't lower your tax either, so there's no reason to set that up.</p>}
                {plan.home === 'rent' && s.hra > 0 && both.old.hraExemption === 0 && <p>Your rent doesn't count even there, because it has to be more than a tenth of your basic pay.</p>}
            </section>

            <p className="callout">
                This is an estimate on salary alone, using published rules that no tax professional has checked here. {plan.split ? '' : 'It also uses a typical pay split, so add your payslip figures for a closer answer. '}
                Interest, rent or gains you earn would add to it.
            </p>
            <div className="actions">
                <Link className="button" to="/">Done</Link>
                <Link to="/plan/pay">Change my answers</Link>
            </div>
        </>
    );
};

export default Result;
