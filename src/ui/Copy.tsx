import { useState } from 'react';
import { Check, Copy as CopyIcon } from 'lucide-react';

/** Copies plain digits or text, and says so. */
const Copy = ({ value, label }: { value: string; label: string }) => {
    const [copied, setCopied] = useState(false);
    const copy = () => navigator.clipboard.writeText(value).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    }, () => setCopied(false));
    return (
        <button type="button" className="icon-button" aria-label={copied ? `${label} copied` : `Copy ${label}`} onClick={copy}>
            {copied ? <Check size={18} strokeWidth={3} /> : <CopyIcon size={18} />}
        </button>
    );
};

export default Copy;
