import { Rows } from '../../components/fields';
import { TDS_SECTIONS } from '../../filing/codes';
import { rupees } from '../../filing/dates';
import type { StepProps } from './shared';

const TaxesPaidStep = ({ data, patch, err, computation: c, today }: StepProps) => {
    const t = data.taxes;
    const set = (change: Partial<typeof t>) => patch('taxes', change);
    return (
        <>
            <h3>Taxes Paid</h3>
            <p className="step-desc">Copy these from Form 26AS or AIS so your refund or balance comes out right.</p>

            <h4 className="sub-heading">Tax deducted from salary (Form 16)</h4>
            <Rows rows={t.salaryTds} error={err('salaryTds')} addLabel="Add employer" onChange={salaryTds => set({ salaryTds })}
                blank={{ tan: '', name: '', income: 0, tds: 0 }}
                columns={[
                    { key: 'name', label: 'Employer', kind: 'text', maxLength: 125 },
                    { key: 'tan', label: 'TAN', kind: 'text', maxLength: 10, upper: true },
                    { key: 'income', label: 'Taxable salary', kind: 'money' },
                    { key: 'tds', label: 'Tax deducted', kind: 'money' },
                ]} />

            <h4 className="sub-heading">Tax deducted by banks and others (Form 16A)</h4>
            <Rows rows={t.otherTds} error={err('otherTds')} addLabel="Add deductor" onChange={otherTds => set({ otherTds })}
                blank={{ tan: '', name: '', section: '94A', income: 0, tds: 0 }}
                columns={[
                    { key: 'name', label: 'Bank / company', kind: 'text', maxLength: 125 },
                    { key: 'tan', label: 'TAN', kind: 'text', maxLength: 10, upper: true },
                    { key: 'section', label: 'Section', kind: 'select', options: TDS_SECTIONS },
                    { key: 'income', label: 'Income', kind: 'money' },
                    { key: 'tds', label: 'Tax deducted', kind: 'money' },
                ]} />

            <h4 className="sub-heading">Tax you paid yourself (advance or self-assessment)</h4>
            <Rows rows={t.payments} error={err('payments')} addLabel="Add payment" onChange={payments => set({ payments })}
                blank={{ bsr: '', date: '', challan: '', amount: 0 }}
                columns={[
                    { key: 'bsr', label: 'BSR code', kind: 'text', maxLength: 7, upper: true },
                    { key: 'date', label: 'Date paid', kind: 'date', max: today },
                    { key: 'challan', label: 'Challan no.', kind: 'text', maxLength: 5 },
                    { key: 'amount', label: 'Amount', kind: 'money' },
                ]} />

            <div className="savings-banner">Total tax already paid: <strong>{rupees(c.taxesPaid)}</strong></div>
        </>
    );
};

export default TaxesPaidStep;
