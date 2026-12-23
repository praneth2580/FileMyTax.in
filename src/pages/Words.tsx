import { useState } from 'react';
import { Field, TextInput } from '../ui/fields';
import { GLOSSARY } from '../ui/glossary';
import './Words.css';

const SORTED = [...GLOSSARY].sort((a, b) => a.names[0].localeCompare(b.names[0], 'en', { numeric: true }));

const Words = () => {
    const [query, setQuery] = useState('');
    const q = query.trim().toLowerCase();
    const found = SORTED.filter(m => [...m.names, m.full ?? '', m.means].some(t => t.toLowerCase().includes(q)));
    return (
        <div className="page">
            <div>
                <h1>Tax words in plain English</h1>
                <p className="lede">You can also tap any word with a dotted line under it, wherever you see one.</p>
            </div>
            <Field label="Find a word"><TextInput value={query} onChange={setQuery} autoComplete="off" /></Field>
            {found.length === 0 && <p role="status">I don't have that word yet. Try a shorter one, such as "rent" or "PF".</p>}
            <dl className="words">
                {found.map(m => (
                    <div key={m.names[0]}>
                        <dt>{m.names[0]}{m.full && m.full !== m.names[0] && <small>{m.full}</small>}</dt>
                        <dd>{m.means}</dd>
                    </div>
                ))}
            </dl>
        </div>
    );
};

export default Words;
