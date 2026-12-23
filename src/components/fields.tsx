import { createContext, useContext, useId, type ReactNode } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import './fields.css';

type Option = [value: string, label: string];

/** Links the control inside a Field to its label. */
const FieldId = createContext<string | undefined>(undefined);

interface FieldProps { label: string; error?: string; note?: string; wide?: boolean; children: ReactNode }

export const Field = ({ label, error, note, wide, children }: FieldProps) => {
    const id = useId();
    return (
        <div className={`form-group ${wide ? 'full-width' : ''} ${error ? 'has-error' : ''}`}>
            <label htmlFor={id}>{label}</label>
            <FieldId value={id}>{children}</FieldId>
            {note && <span className="field-help">{note}</span>}
            {error && <span className="field-error" role="alert">{error}</span>}
        </div>
    );
};

export const ReadOnlyInput = ({ value }: { value: string }) => (
    <input id={useContext(FieldId)} value={value} disabled className="disabled-input" />
);

interface TextProps {
    value: string; onChange: (v: string) => void; type?: string; placeholder?: string;
    maxLength?: number; upper?: boolean; max?: string; autoComplete?: string;
}

export const TextInput = ({ value, onChange, upper, type = 'text', ...rest }: TextProps) => (
    <input id={useContext(FieldId)} type={type} value={value} onChange={e => onChange(upper ? e.target.value.toUpperCase().replace(/\s/g, '') : e.target.value)} {...rest} />
);

/** Whole rupees only; empty means zero. */
export const MoneyInput = ({ value, onChange }: { value: number; onChange: (v: number) => void }) => (
    <input id={useContext(FieldId)} type="text" inputMode="numeric" placeholder="0" value={value ? value.toLocaleString('en-IN') : ''}
        onChange={e => onChange(Number(e.target.value.replace(/\D/g, '').slice(0, 12)))} />
);

export const SelectInput = ({ value, onChange, options, placeholder }: {
    value: string; onChange: (v: string) => void; options: Option[]; placeholder?: string;
}) => (
    <select id={useContext(FieldId)} value={value} onChange={e => onChange(e.target.value)}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
    </select>
);

export const CheckInput = ({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) => (
    <label className="check-row">
        <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
        <span>{children}</span>
    </label>
);

export type Column<T> = { key: keyof T & string; label: string } & (
    | { kind: 'text'; maxLength?: number; upper?: boolean }
    | { kind: 'money' }
    | { kind: 'date'; max?: string }
    | { kind: 'select'; options: Option[] }
);

interface RowsProps<T> { rows: T[]; blank: NoInfer<T>; columns: Column<T>[]; addLabel: string; error?: string; onChange: (rows: T[]) => void }

/** An editable list, for example several TDS entries or insurance policies. */
export const Rows = <T extends object>({ rows, blank, columns, addLabel, error, onChange }: RowsProps<T>) => {
    const set = (index: number, key: string, value: string | number) =>
        onChange(rows.map((r, i) => (i === index ? { ...r, [key]: value } : r)));

    const input = (row: T, index: number, col: Column<T>) => {
        const value = row[col.key];
        const change = (v: string | number) => set(index, col.key, v);
        switch (col.kind) {
            case 'money': return <MoneyInput value={value as number} onChange={change} />;
            case 'select': return <SelectInput value={value as string} onChange={change} options={col.options} placeholder="Select" />;
            case 'date': return <TextInput type="date" value={value as string} onChange={change} max={col.max} />;
            case 'text': return <TextInput value={value as string} onChange={change} maxLength={col.maxLength} upper={col.upper} />;
        }
    };

    return (
        <div className="rows">
            {rows.map((row, i) => (
                <div className="row-card" key={i}>
                    <div className="row-grid">
                        {columns.map(col => <Field key={col.key} label={col.label}>{input(row, i, col)}</Field>)}
                    </div>
                    <button type="button" className="icon-btn text-error" aria-label={`Remove entry ${i + 1}`}
                        onClick={() => onChange(rows.filter((_, j) => j !== i))}>
                        <Trash2 size={16} />
                    </button>
                </div>
            ))}
            {error && <span className="field-error" role="alert">{error}</span>}
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onChange([...rows, blank])}>
                <Plus size={14} /> {addLabel}
            </button>
        </div>
    );
};
