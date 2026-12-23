import { useEffect, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { reopenReturn, resetReturn } from '../store/slices/returnsSlice';
import Confirm from './Confirm';

/** Unlocks a filed return and goes straight to the answers. */
export const Reopen = ({ returnId, className = 'button' }: { returnId: string; className?: string }) => {
    const [asking, setAsking] = useState(false);
    const dialog = useRef<HTMLDialogElement>(null);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    useEffect(() => { if (asking) dialog.current?.showModal(); }, [asking]);

    const open = (correcting: boolean) => {
        dispatch(reopenReturn({ key: returnId, correcting }));
        navigate('/return/check');
    };
    return (
        <>
            <button type="button" className={className} onClick={() => setAsking(true)}>Change my answers</button>
            {asking && (
                <dialog ref={dialog} onClose={() => setAsking(false)} aria-labelledby="reopen-title">
                    <h2 id="reopen-title">Did you submit it on the income tax portal?</h2>
                    <p>Either way, your answers are still here and you can change any of them.</p>
                    <div className="dialog-choices">
                        <button type="button" className="button" onClick={() => open(false)}>No, not yet</button>
                        <button type="button" className="button" onClick={() => open(true)}>Yes, and I need to correct it</button>
                        <button type="button" className="text-button" onClick={() => dialog.current?.close()}>Cancel</button>
                    </div>
                </dialog>
            )}
        </>
    );
};

/** Clears this year's answers and begins at the first question. */
export const StartOver = ({ returnId }: { returnId: string }) => {
    const [asking, setAsking] = useState(false);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    return (
        <>
            <button type="button" className="text-button" onClick={() => setAsking(true)}>Start over</button>
            {asking && (
                <Confirm title="Start this return over?" detail="All your answers for this year will be cleared, and this can't be undone. Your name, PAN, papers list and plan stay."
                    action="Clear my answers" onClose={() => setAsking(false)}
                    onConfirm={() => { dispatch(resetReturn({ key: returnId })); navigate('/return'); }} />
            )}
        </>
    );
};
