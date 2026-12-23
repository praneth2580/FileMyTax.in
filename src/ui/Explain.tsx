import { useId, type ReactNode, type SyntheticEvent } from 'react';
import { CircleHelp } from 'lucide-react';
import { findMeanings, meaningsIn, type Meaning } from './glossary';
import './Explain.css';

/** A word that opens its plain meaning when tapped. */
const Term = ({ meaning, children, icon }: { meaning: Meaning; children: ReactNode; icon?: boolean }) => {
    const id = useId();
    const place = (e: SyntheticEvent<HTMLElement>) => {
        const box = e.currentTarget;
        const word = document.getElementById(`${id}-word`);
        if (!word || !box.matches(':popover-open')) return;
        const at = word.getBoundingClientRect();
        const below = at.bottom + box.offsetHeight + 16 < innerHeight;
        box.style.top = `${scrollY + (below ? at.bottom + 8 : Math.max(8, at.top - box.offsetHeight - 8))}px`;
        box.style.left = `${Math.max(16, Math.min(at.left, document.documentElement.clientWidth - box.offsetWidth - 16))}px`;
    };
    return (
        <>
            <button type="button" id={`${id}-word`} popoverTarget={id} className={icon ? 'term-icon' : 'term'} aria-label={icon ? `Meaning of ${meaning.names[0]}` : undefined}>
                {children}
            </button>
            <span id={id} popover="auto" className="meaning" onToggle={place}>
                <strong>{meaning.names[0]}</strong>
                {meaning.full && meaning.full !== meaning.names[0] && <em>{meaning.full}</em>}
                <span>{meaning.means}</span>
            </span>
        </>
    );
};

/** Text in which every known tax word can be tapped. Don't use it inside a button, link or label. */
export const Explain = ({ children }: { children: string }) => (
    <>{findMeanings(children).map((p, i) => (typeof p === 'string' ? p : <Term key={i} meaning={p.meaning}>{p.word}</Term>))}</>
);

/** Help buttons to sit beside a label. */
export const LabelHelp = ({ text }: { text: string }) => (
    <>{meaningsIn(text).map(m => <Term key={m.names[0]} meaning={m} icon><CircleHelp size={18} aria-hidden="true" /></Term>)}</>
);

/** The tax words used in headings and buttons, which can't hold a tappable word themselves. */
export const Meanings = ({ of }: { of: string }) => {
    const found = meaningsIn(of);
    return found.length > 0 && (
        <p className="meanings">What do these mean? {found.map(m => <Term key={m.names[0]} meaning={m}>{m.names[0]}</Term>)}</p>
    );
};
