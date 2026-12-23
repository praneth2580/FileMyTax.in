import { Link, Navigate } from 'react-router-dom';
import { rupees } from '../filing/dates';
import { useJourney } from '../journey/useJourney';
import { savingIdeas, type Idea } from '../tax/ideas';
import { PORTAL } from '../filing/portal';
import { Explain } from '../ui/Explain';
import { lateCharges } from '../ui/words';
import { PortalLink } from './FilingGuide';
import './PayLess.css';

const PayLess = () => {
    const journey = useJourney();
    if (!journey) return <Navigate to="/" replace />;
    const { taxpayer, ret, rules, filedOn, computation: c } = journey;
    const hasJob = taxpayer.sources.includes('salary') || ret.data.salary.salary > 0;
    const { now, next } = savingIdeas({ data: ret.data, dob: taxpayer.dob, rules, filedOn, hasJob });
    const draft = ret.status === 'Draft';
    const extra = lateCharges(c);

    const list = (ideas: Idea[]) => (
        <ul className="ideas">
            {ideas.map(i => (
                <li key={i.id}>
                    <div>
                        <h3>{i.title}</h3>
                        <p><Explain>{i.detail}</Explain></p>
                        {i.portal && <p><PortalLink to={PORTAL.signIn}>Sign in to the portal</PortalLink>, then tap <b>e-File</b>, <b>Income Tax Returns</b>, <b>View Form 26AS</b>.</p>}
                        {i.question && <Link className="text-button" to={`/return/${i.question}?review`}>{i.action}</Link>}
                    </div>
                    {i.saving && <p className="idea-saving"><span>could save</span> {rupees(i.saving)}</p>}
                </li>
            ))}
        </ul>
    );

    return (
        <div className="page">
            <div>
                <h1>Ways to pay less, legally</h1>
                <p className="lede">
                    {c.taxLiability === 0
                        ? <>Your tax is already ₹0. <Explain>{extra ? `What's left is ${extra}. It goes to the government and is the same wherever you file.` : 'There\'s nothing left to bring down this year.'}</Explain></>
                        : <Explain>{`Your tax is ${rupees(c.taxLiability)}${extra && `, plus ${extra}`}. Here's what could bring it down.`}</Explain>}
                </p>
            </div>
            {draft && <section><h2>Check on this return</h2>{list(now)}</section>}
            {hasJob && (
                <section className="plan-invite">
                    <h2>Plan this year while there's time</h2>
                    <p>Tell me your pay, rent and savings, and I'll show you what each part does for your tax. It takes five short questions.</p>
                    <Link className="button" to="/plan">Plan this year</Link>
                </section>
            )}
            <section><h2>For next year</h2>{list(next)}</section>
            <p className="callout">Only claim what really happened and what you can prove. Made-up rent, donations or investments can bring a penalty much bigger than the tax you'd save.</p>
        </div>
    );
};

export default PayLess;
