import type { ChangeEvent } from 'react';
import { Check, X } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { Navigate } from 'react-router-dom';
import { useJourney } from '../journey/useJourney';
import { addDocuments, removeDocument } from '../store/slices/returnsSlice';
import { LabelHelp } from '../ui/Explain';
import './Papers.css';

const KINDS: [category: string, why: string][] = [
    ['Form 16', 'From your employer, usually in June'],
    ['26AS', 'Tax paid in your name, from the income tax portal'],
    ['AIS', 'Income reported about you, from the income tax portal'],
    ['Investment Proofs', 'Receipts for insurance, PPF, rent, donations'],
];

const Papers = () => {
    const journey = useJourney();
    const dispatch = useDispatch();
    if (!journey) return <Navigate to="/" replace />;
    const { ret, returnId: key, today } = journey;

    const add = (category: string) => (e: ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files ?? []);
        dispatch(addDocuments({ key, files: files.map(f => ({ id: crypto.randomUUID(), name: f.name, category, addedOn: today })) }));
        e.target.value = '';
    };

    return (
        <div className="page">
            <div>
                <h1>Papers to keep</h1>
                <p className="lede">You don't send these with your return, but keep them in case the tax department asks. I only note the file names here. The files stay with you.</p>
            </div>
            <ul className="papers">
                {KINDS.map(([kind, why]) => {
                    const files = ret.documents.filter(d => d.category === kind);
                    return (
                        <li key={kind}>
                            <span className={`paper-dot ${files.length ? 'have' : ''}`}>{files.length > 0 && <Check size={16} strokeWidth={3} />}</span>
                            <div>
                                <h2>{kind === 'Investment Proofs' ? 'Proofs and receipts' : kind} <LabelHelp text={kind} /></h2>
                                <p>{why}</p>
                                {files.map(f => (
                                    <p className="paper-file" key={f.id}>
                                        {f.name}
                                        <button className="icon-button" aria-label={`Remove ${f.name}`} onClick={() => dispatch(removeDocument({ key, id: f.id }))}><X size={16} /></button>
                                    </p>
                                ))}
                            </div>
                            <label className="text-button">I have it<input type="file" multiple accept=".pdf,.jpg,.jpeg,.png" onChange={add(kind)} aria-label={`Note the file name for ${kind}`} /></label>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};

export default Papers;
