import { createContext, useContext, useId, type ReactNode } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { Explain, LabelHelp, Meanings } from './Explain';
import { spokenAmount } from './words';
import './fields.css';

export type Option = [value: string, label: string, detail?: string];

/** Links the control inside a Field to its label. */
const FieldId = createContext<string | undefined>(undefined);

interface FieldProps { label: string; error?: string; note?: ReactNode; wide?: boolean; children: ReactNode }

export const Field = ({ label, error, note, wide, children }: FieldProps) => {
    const id = useId();
    return (
        <div className={`field ${wide ? 'wide' : ''} ${error ? 'bad' : ''}`}>
            <div className="field-label"><label htmlFor={id}>{label}</label><LabelHelp text={label} /></div>
            <FieldId value={id}>{children}</FieldId>
            {error ? <span className="field-error">{error}</span> : note && <span className="field-note">{typeof note === 'string' ? <Explain>{note}</Explain> : note}</span>}
        </div>
    );
};

interface TextProps {
    value: string; onChange: (v: string) => void; type?: string; placeholder?: string; maxLength?: number;
    upper?: boolean; max?: string; autoComplete?: string; inputMode?: 'numeric' | 'email' | 'tel';
}

export const TextInput = ({ value, onChange, upper, type = 'text', ...rest }: TextProps) => (
    <input id={useContext(FieldId)} className="input" type={type} value={value} {...rest}
        onChange={e => onChange(upper ? e.target.value.toUpperCase().replace(/\s/g, '') : e.target.value)} />
);

/** Whole rupees; empty means zero. */
export const MoneyInput = ({ value, onChange }: { value: number; onChange: (v: number) => void }) => (
    <span className="money">
        <span aria-hidden="true">₹</span>
        <input id={useContext(FieldId)} className="input" type="text" inputMode="numeric" placeholder="0" autoComplete="off"
            value={value ? value.toLocaleString('en-IN') : ''}
            onChange={e => onChange(Number(e.target.value.replace(/\D/g, '').slice(0, 11)))} />
    </span>
);

/** The single, oversized amount that a question is about. */
export const BigMoney = ({ label, value, error, onChange }: { label: string; value: number; error?: string; onChange: (v: number) => void }) => (
    <div className="big-money">
        <Field label={label} error={error} note={value > 0 ? spokenAmount(value) : 'Leave it empty if there is none'}>
            <MoneyInput value={value} onChange={onChange} />
        </Field>
    </div>
);

export const SelectInput = ({ value, onChange, options, placeholder }: {
    value: string; onChange: (v: string) => void; options: Option[]; placeholder?: string;
}) => (
    <select id={useContext(FieldId)} className="input" value={value} onChange={e => onChange(e.target.value)}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
    </select>
);

export const Toggle = ({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) => (
    <label className="toggle">
        <input type="checkbox" role="switch" checked={checked} onChange={e => onChange(e.target.checked)} />
        <span>{children}</span>
    </label>
);

/** Tappable answers. Pass several values when more than one can apply. */
export const Choices = ({ options, chosen, onPick, many }: {
    options: Option[]; chosen: string[]; onPick: (value: string) => void; many?: boolean;
}) => (
    <>
        <div className={`choices ${many ? 'many' : ''}`} role="group">
            {options.map(([value, label, detail]) => {
                const on = chosen.includes(value);
                return (
                    <button type="button" key={value} className="choice" aria-pressed={on} onClick={() => onPick(value)}>
                        <span className="tick" aria-hidden="true">{on && <Check size={14} strokeWidth={3} />}</span>
                        <span><strong>{label}</strong>{detail && <small>{detail}</small>}</span>
                    </button>
                );
            })}
        </div>
        <Meanings of={options.map(([, label, detail]) => `${label}. ${detail ?? ''}`).join(' ')} />
    </>
);

export type Column<T> = { key: keyof T & string; label: string } & (
    | { kind: 'text'; maxLength?: number; upper?: boolean }
    | { kind: 'money' }
    | { kind: 'date'; max?: string }
    | { kind: 'select'; options: Option[] }
);

interface RowsProps<T> { rows: T[]; blank: NoInfer<T>; columns: Column<T>[]; addLabel: string; onChange: (rows: T[]) => void }

/** A list the user can add to, such as several banks or insurance policies. */
export const Rows = <T extends object>({ rows, blank, columns, addLabel, onChange }: RowsProps<T>) => {
    // Start with one empty entry on screen; it is only saved once something is typed.
    const visible = rows.length ? rows : [blank];
    const set = (index: number, key: string, value: string | number) =>
        onChange(visible.map((r, i) => (i === index ? { ...r, [key]: value } : r)));

    const input = (row: T, index: number, col: Column<T>) => {
        const value = row[col.key];
        const change = (v: string | number) => set(index, col.key, v);
        switch (col.kind) {
            case 'money': return <MoneyInput value={value as number} onChange={change} />;
            case 'select': return <SelectInput value={value as string} onChange={change} options={col.options} placeholder="Choose" />;
            case 'date': return <TextInput type="date" value={value as string} onChange={change} max={col.max} />;
            case 'text': return <TextInput value={value as string} onChange={change} maxLength={col.maxLength} upper={col.upper} />;
        }
    };

    return (
        <div className="entries">
            {visible.map((row, i) => (
                <div className="entry" key={i}>
                    <div className="field-grid">
                        {columns.map(col => <Field key={col.key} label={col.label}>{input(row, i, col)}</Field>)}
                    </div>
                    {rows.length > 0 && (
                        <button type="button" className="icon-button" aria-label={`Remove entry ${i + 1}`} onClick={() => onChange(rows.filter((_, j) => j !== i))}>
                            <X size={18} />
                        </button>
                    )}
                </div>
            ))}
            {rows.length > 0 && (
                <button type="button" className="text-button" onClick={() => onChange([...rows, blank])}><Plus size={18} /> {addLabel}</button>
            )}
        </div>
    );
};
