import type { ReactNode } from 'react';
import { rupees } from '../filing/dates';
import type { Computation } from '../tax/compute';
import Rosette from './Rosette';
import { useCountUp } from './useCountUp';
import { onlyLateFee } from './words';
import './Stage.css';

interface Props {
    children: ReactNode;
    progress: number[];
    seed: string;
    /** Left out before there is anything to show. */
    bill?: Computation;
    /** Tax already paid hasn't been asked about yet, so the figure isn't a bill. */
    partial?: boolean;
    /** Replaces the usual wording under the figure. */
    label?: string;
    /** Shrinks the seal on phones, to leave room for the question. */
    compact?: boolean;
}

/** The assistant on one side, the seal with the live figure on the other. */
const Stage = ({ children, progress, seed, bill, partial, label, compact }: Props) => {
    const shown = useCountUp(bill?.balance ?? 0);
    const refund = (bill?.balance ?? 0) < 0;
    const fee = bill?.lateFee ?? 0;
    const feeOnly = bill !== undefined && onlyLateFee(bill);
    return (
        <div className={`stage ${compact ? 'compact' : ''}`}>
            <div className="stage-talk">{children}</div>
            <div className="seal">
                <Rosette progress={progress} seed={seed} />
                {bill && (
                    <p className={`seal-figure ${refund ? 'refund' : ''}`}>
                        <span className="seal-amount">₹{Math.abs(shown).toLocaleString('en-IN')}</span>
                        <span className="seal-label">{label ?? (refund ? 'coming back to you' : feeOnly ? 'late fee, not tax' : partial ? 'to pay so far' : 'to pay')}</span>
                        {feeOnly ? bill.taxLiability === 0 && <span className="seal-note">Your tax is ₹0</span>
                            : fee > 0 && <span className="seal-note">{refund ? 'after' : 'includes'} {rupees(fee)} late fee</span>}
                    </p>
                )}
            </div>
        </div>
    );
};

export default Stage;
