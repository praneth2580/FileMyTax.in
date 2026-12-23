import { Link } from 'react-router-dom';
import { rupees } from '../filing/dates';
import type { Regime as RegimeId } from '../filing/model';
import { Explain } from '../ui/Explain';
import { lateCharges } from '../ui/words';
import type { Ctx } from './types';

const NAMES: Record<RegimeId, string> = { new: 'New regime', old: 'Old regime' };
const ABOUT: Record<RegimeId, string> = { new: 'Lower rates, almost no deductions.', old: 'Higher rates, but your savings count.' };

/** The two regimes as a pair of notes to choose between. */
const Regime = ({ data, answer, both, regime, isLate, computation }: Ctx) => {
    // On a tie, suggest the new regime: it is the default.
    const best: RegimeId = both.old.taxLiability < both.new.taxLiability ? 'old' : 'new';
    const gap = Math.abs(both.old.taxLiability - both.new.taxLiability);
    const lines: [string, (r: RegimeId) => number][] = [
        ['Income after exemptions', r => both[r].grossTotalIncome],
        ['Deductions', r => both[r].totalDeductions],
        ['Taxed on', r => both[r].taxableIncome],
        ['Tax at slab rates', r => both[r].slabTax],
        ['Rebate', r => both[r].rebate],
        ['Surcharge and cess', r => both[r].surcharge + both[r].cess],
        ['Your tax', r => both[r].taxLiability],
    ];

    const extra = lateCharges(computation);

    return (
        <>
            <div className="notes">
                {(['new', 'old'] as const).map(r => (
                    <button type="button" key={r} className={`note note-${r}`} aria-pressed={regime === r} disabled={r === 'old' && isLate}
                        onClick={() => answer({ ...data, regime: r })}>
                        <span className="note-name">{NAMES[r]}</span>
                        <span className="note-tax">{rupees(both[r].taxLiability)}</span>
                        <span className="note-about">
                            {r === 'old' && isLate ? 'Closed after the due date' : ABOUT[r]}
                            {!isLate && r === best && gap > 0 && <strong> Saves you {rupees(gap)}.</strong>}
                        </span>
                    </button>
                ))}
            </div>
            {extra && <p className="callout"><Explain>{`On top of this tax there's ${extra}.${computation.lateFee > 0 ? ' The fee applies even when your tax is ₹0, because the due date has passed.' : ''}`}</Explain></p>}
            <Link to="/pay-less">See legal ways to pay less</Link>
            <details className="where">
                <summary>Show me the working</summary>
                <table className="working">
                    <thead><tr><th></th><th>New</th><th>Old</th></tr></thead>
                    <tbody>{lines.map(([label, get]) => <tr key={label}><th><Explain>{label}</Explain></th><td>{rupees(get('new'))}</td><td>{rupees(get('old'))}</td></tr>)}</tbody>
                </table>
            </details>
        </>
    );
};

export default Regime;
