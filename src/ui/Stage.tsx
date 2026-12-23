import type { ReactNode } from 'react';
import Rosette from './Rosette';
import { useCountUp } from './useCountUp';
import './Stage.css';

interface Props {
    children: ReactNode;
    progress: number[];
    seed: string;
    /** Positive: to pay. Negative: refund. Left out before there is anything to show. */
    balance?: number;
    /** Tax already paid hasn't been asked about yet, so the figure isn't a bill. */
    partial?: boolean;
    /** Shrinks the seal on phones, to leave room for the question. */
    compact?: boolean;
}

/** The assistant on one side, the seal with the live figure on the other. */
const Stage = ({ children, progress, seed, balance, partial, compact }: Props) => {
    const shown = useCountUp(balance ?? 0);
    const refund = (balance ?? 0) < 0;
    return (
        <div className={`stage ${compact ? 'compact' : ''}`}>
            <div className="stage-talk">{children}</div>
            <div className="seal">
                <Rosette progress={progress} seed={seed} />
                {balance !== undefined && (
                    <p className={`seal-figure ${refund ? 'refund' : ''}`}>
                        <span className="seal-amount">₹{Math.abs(shown).toLocaleString('en-IN')}</span>
                        <span className="seal-label">{refund ? 'coming back to you' : partial ? 'to pay so far' : 'to pay'}</span>
                    </p>
                )}
            </div>
        </div>
    );
};

export default Stage;
