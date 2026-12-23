import type { RefObject } from 'react';
import { useNavigate } from 'react-router-dom';
import { rupees } from '../filing/dates';
import { CHAPTERS } from '../filing/validation';
import { Toggle } from '../ui/fields';
import { StartOver } from '../ui/Reopen';
import { questionFor } from './questions';
import type { Ctx, Question } from './types';

/** Everything the user said, in one place, before they sign off. */
const Check = ({ ctx, questions, heading }: { ctx: Ctx; questions: Question[]; heading: RefObject<HTMLHeadingElement | null> }) => {
    const navigate = useNavigate();
    const { data, issues, update, computation: c } = ctx;
    const open = (id: string) => navigate(`/return/${id}?review`);
    const pending = issues.filter(i => i.field !== 'declared');
    const extra = c.totalPayable - c.taxLiability;

    return (
        <div className="question">
            <h1 ref={heading} tabIndex={-1}>{pending.length ? 'Almost there. A few things need fixing' : 'Here\'s everything you told me'}</h1>
            {pending.length > 0 ? (
                <div className="callout stop fixes">
                    {pending.map((i, n) => <button type="button" key={n} className="text-button" onClick={() => open(questionFor(i))}>{i.message}</button>)}
                </div>
            ) : (
                <p className="lede">
                    Your tax is {rupees(c.taxLiability)}{extra > 0 && `, plus ${rupees(extra)} for filing or paying late`}. You've already paid {rupees(c.taxesPaid)}. Tap any answer to change it.
                </p>
            )}

            <div className="answers">
                {CHAPTERS.slice(0, 5).map((label, chapter) => {
                    const rows = questions.filter(q => q.chapter === chapter && q.said);
                    return rows.length > 0 && (
                        <section key={label}>
                            <h2>{label}</h2>
                            {rows.map(q => (
                                <button type="button" className="said" key={q.id} onClick={() => open(q.id)}>
                                    <span>{q.ask(ctx)}</span><strong>{q.said?.(ctx) || 'Not answered'}</strong>
                                </button>
                            ))}
                        </section>
                    );
                })}
            </div>

            <Toggle checked={data.declared} onChange={declared => update({ ...data, declared })}>
                I declare that this is correct and complete to the best of my knowledge and belief
            </Toggle>
            <div className="actions">
                <button type="button" className="button" disabled={issues.length > 0} onClick={() => navigate('/finish')}>{ctx.correcting ? 'Get ready to correct it' : 'Get ready to file'}</button>
                <StartOver returnId={ctx.returnId} />
            </div>
        </div>
    );
};

export default Check;
