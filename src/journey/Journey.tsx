import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronLeft } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CHAPTERS } from '../filing/validation';
import type { ReturnData } from '../filing/model';
import { markDone } from '../store/slices/returnsSlice';
import { Explain, Meanings } from '../ui/Explain';
import Stage from '../ui/Stage';
import Check from './Check';
import { nextQuestion, visibleQuestions } from './questions';
import type { Ctx } from './types';
import { useJourney } from './useJourney';
import './Journey.css';

const Conversation = ({ journey, id }: { journey: NonNullable<ReturnType<typeof useJourney>>; id: string }) => {
    const { taxpayer, ret, returnId, state, visible, progress, issues, update, computation } = journey;
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const reviewing = params.has('review');
    const [tried, setTried] = useState(false);
    const heading = useRef<HTMLHeadingElement>(null);

    // Put the cursor where the answer goes. On touch screens that would pop up the keyboard, so read the question first.
    useEffect(() => {
        const input = matchMedia('(pointer: fine)').matches && heading.current?.closest('form')?.querySelector<HTMLElement>('input:not([type=checkbox]), select');
        (input || heading.current)?.focus({ preventScroll: true });
    }, []);

    const index = visible.findIndex(q => q.id === id);
    const isCheck = id === 'check';
    if (index < 0 && !isCheck) return <Navigate to="/return" replace />;
    const question = visible[index];
    const chapter = isCheck ? 5 : question.chapter;
    const open = isCheck ? [] : issues.filter(i => question.covers?.includes(i.field));

    const go = (data: ReturnData) => {
        dispatch(markDone({ key: returnId, question: id }));
        const after = { ...state, data };
        const list = visibleQuestions(after);
        // From the review, only stop at questions that this answer has opened up.
        const next = reviewing
            ? nextQuestion(after, [...ret.done, id])
            : list[list.findIndex(q => q.id === id) + 1];
        navigate(next ? `/return/${next.id}${reviewing ? '?review' : ''}` : '/return/check');
    };
    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (open.length) setTried(true);
        else go(ret.data);
    };

    const ctx: Ctx = {
        ...journey, taxpayer, data: ret.data,
        patch: (section, change) => update({ ...ret.data, declared: false, [section]: { ...ret.data[section], ...change } }),
        answer: data => {
            const saved = { ...data, declared: false };
            update(saved);
            go(saved);
        },
        err: field => (tried ? open.find(i => i.field === field)?.message : undefined),
    };
    const previous = isCheck ? visible[visible.length - 1] : visible[index - 1];
    const back = previous ? `/return/${previous.id}` : '/';

    return (
        <>
            <nav className="chapters no-print" aria-label="Chapters">
                {CHAPTERS.map((label, i) => {
                    const target = i === 5 ? 'check' : visible.find(q => q.chapter === i)?.id;
                    return (
                        <button key={label} type="button" aria-current={i === chapter ? 'step' : undefined} disabled={progress[i] === 0 && i !== chapter}
                            onClick={() => navigate(`/return/${target}`)}>
                            <span className="chapter-bar"><span style={{ width: `${progress[i] * 100}%` }} /></span>
                            <span className="chapter-name">{label}</span>
                        </button>
                    );
                })}
            </nav>
            <Stage progress={progress} seed={taxpayer.id} balance={computation.balance} partial={progress[3] < 1} compact>
                <button type="button" className="text-button back" onClick={() => navigate(reviewing ? '/return/check' : back)}>
                    <ChevronLeft size={20} /> {reviewing ? 'Back to your answers' : 'Back'}
                </button>
                {isCheck ? <Check ctx={ctx} questions={visible} heading={heading} /> : (
                    <form className="question" onSubmit={submit} noValidate>
                        <h1 ref={heading} tabIndex={-1}>{question.ask(state)}</h1>
                        {question.help && <p className="lede"><Explain>{question.help}</Explain></p>}
                        <Meanings of={question.ask(state)} />
                        <question.Body {...ctx} />
                        {question.where && <details className="where"><summary>Where do I find this?</summary><p><Explain>{question.where}</Explain></p></details>}
                        {tried && open.length > 0 && (
                            <div className="callout stop" role="alert">{open.map((i, n) => <p key={n}><Explain>{i.message}</Explain></p>)}</div>
                        )}
                        {(!question.picks || (ret.done.includes(id) && open.length === 0)) && question.id !== 'form' && (
                            <div className="actions"><button className="button">Continue</button></div>
                        )}
                    </form>
                )}
            </Stage>
        </>
    );
};

const Journey = () => {
    const journey = useJourney();
    const { id } = useParams();
    if (!journey) return <Navigate to="/" replace />;
    if (journey.ret.status !== 'Draft') return <Navigate to="/finish" replace />;
    if (!id) return <Navigate to={`/return/${journey.next?.id ?? 'check'}`} replace />;
    // A fresh component per question restarts the entrance, the focus and the error state.
    return <Conversation key={`${journey.returnId}/${id}`} journey={journey} id={id} />;
};

export default Journey;
