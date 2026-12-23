import { Check } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { formatDate, rupees } from '../filing/dates';
import { CHAPTERS } from '../filing/validation';
import { useJourney } from '../journey/useJourney';
import { Explain } from '../ui/Explain';
import { Reopen, StartOver } from '../ui/Reopen';
import Stage from '../ui/Stage';
import { greeting } from '../ui/words';
import Meet from './Meet';
import './Home.css';

const Home = () => {
    const navigate = useNavigate();
    const journey = useJourney();
    if (!journey) return <Meet />;

    const { returnId, correcting, taxpayer, name, ret, rules, today, filedOn, isLate, computation: c, progress, next, state, visible, issues } = journey;
    const filed = ret.status !== 'Draft';
    const closed = today > rules.belatedDeadline;
    const fresh = ret.done.length === 0;
    const ready = !next && issues.length === 0;

    const headline = filed ? `All filed, ${name}`
        : ready ? `Your return is ready, ${name}`
            : fresh ? `${greeting()}, ${name}. Shall we start?`
                : `${greeting()}, ${name}. Let's carry on`;
    const line = filed ? 'Your answers are saved. You can still open and change them.'
        : ready && correcting ? 'Your correction adds up. Next, send it on the income tax portal.'
            : ready ? 'Everything adds up. The last part happens on the income tax portal, and I\'ll take you through it.'
            : fresh ? `I'll ask about ${visible.length} short questions and skip whatever doesn't apply to you.`
                : next ? `We stopped at "${next.ask(state)}"` : 'You\'ve answered everything. Look it over once and sign off.';

    return (
        <Stage progress={progress} seed={taxpayer.id} bill={fresh && !filed ? undefined : c} partial={progress[3] < 1}>
            <div className="home">
                <h1>{headline}</h1>
                <p className="lede">{line}</p>
                <div className="actions">
                    <Link className="button" to={filed || ready ? '/finish' : '/return'}>
                        {filed ? 'Track my return' : ready ? 'Take me through filing' : fresh ? 'Start' : next ? 'Continue' : 'Review my answers'}
                    </Link>
                    {filed && <Reopen returnId={returnId} className="text-button" />}
                    {ready && !filed && <Link to="/return/check">Change my answers</Link>}
                    {!fresh && <><Link to="/summary">See how it's worked out</Link><Link to="/pay-less">Ways to pay less</Link></>}
                </div>
                <p>Want to pay less next time? <Link to="/plan">Plan this year's tax</Link></p>
                {correcting ? (
                    <p className="callout">You're correcting a return you filed on {formatDate(filedOn)}. What you sent before stands until you send this one.</p>
                ) : !filed && (closed ? (
                    <p className="callout stop">Filing for this year closed on {formatDate(rules.belatedDeadline)}. <Explain>Only an updated return on the income tax portal is possible now.</Explain></p>
                ) : isLate ? (
                    <p className="callout">The due date has passed, but you can still file until {formatDate(rules.belatedDeadline)}. <Explain>{c.lateFee > 0 ? `That adds a ${rupees(c.lateFee)} late fee, which is separate from your tax.` : 'A late fee may apply.'}</Explain></p>
                ) : <p className="callout good">You have until {formatDate(rules.dueDate)} to file on time.</p>)}
                {!filed && !fresh && !ready && (
                    <ol className="path">
                        {CHAPTERS.map((label, i) => {
                            const done = progress[i] === 1;
                            const target = i === 5 ? 'check' : visible.find(q => q.chapter === i && !ret.done.includes(q.id))?.id ?? visible.find(q => q.chapter === i)?.id;
                            return (
                                <li key={label}>
                                    <button disabled={progress[i] === 0} className={done ? 'done' : ''} onClick={() => navigate(`/return/${target}`)}>
                                        <span className="path-dot">{done && <Check size={14} strokeWidth={3} />}</span>{label}
                                    </button>
                                </li>
                            );
                        })}
                    </ol>
                )}
                {!filed && !fresh && <div className="actions"><StartOver returnId={returnId} /></div>}
            </div>
        </Stage>
    );
};

export default Home;
