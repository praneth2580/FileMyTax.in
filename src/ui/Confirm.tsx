import { useEffect, useRef } from 'react';

interface Props { title: string; detail: string; action: string; onConfirm: () => void; onClose: () => void }

/** Asks before something that can't be undone. Render it only while it is needed. */
const Confirm = ({ title, detail, action, onConfirm, onClose }: Props) => {
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => { dialog.current?.showModal(); }, []);
    return (
        <dialog ref={dialog} onClose={onClose} aria-labelledby="confirm-title">
            <h2 id="confirm-title">{title}</h2>
            <p>{detail}</p>
            <div className="actions">
                <button className="button danger" onClick={() => { onConfirm(); onClose(); }}>{action}</button>
                <button className="text-button" autoFocus onClick={() => dialog.current?.close()}>Keep it</button>
            </div>
        </dialog>
    );
};

export default Confirm;
