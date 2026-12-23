import { rupees } from '../filing/dates';
import { Explain } from '../ui/Explain';
import { monthlyGross, splitOf, type Plan } from './plan';

/** A month's pay drawn as one strip, with what each part does for tax. */
const SplitBar = ({ plan }: { plan: Plan }) => {
    const s = splitOf(plan);
    const parts: [name: string, amount: number, note: string][] = [
        ['Basic', s.basic, 'Taxed in full. Your PF, HRA and NPS limits all depend on it.'],
        ['HRA', s.hra, 'For rent. Part of it can be tax free, but only in the old regime and only if you pay rent.'],
        ['Other allowances', Math.max(0, monthlyGross(plan) - s.basic - s.hra), 'Taxed in full. This is the part you can ask to move into NPS.'],
        ['Employer\'s PF', s.employerPf, 'Not taxed. It goes straight to your PF account.'],
        ['Gratuity', s.gratuity, 'Not taxed now. You get it when you leave, usually after five years.'],
    ];
    const shown = parts.map((p, i) => [...p, i] as const).filter(([, amount]) => amount > 0);
    return (
        <div className="split">
            <div className="split-bar" aria-hidden="true">{shown.map(([name, amount, , i]) => <span key={name} className={`part-${i}`} style={{ flexGrow: amount }} />)}</div>
            <ul>
                {shown.map(([name, amount, note, i]) => (
                    <li key={name}>
                        <span className={`split-key part-${i}`} aria-hidden="true" />
                        <div><strong>{name}</strong><p><Explain>{note}</Explain></p></div>
                        <strong className="split-amount">{rupees(amount)}</strong>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default SplitBar;
