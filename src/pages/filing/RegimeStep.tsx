import { rupees } from '../../filing/dates';
import type { Regime } from '../../filing/model';
import type { StepProps } from './shared';

const NAMES: Record<Regime, string> = { old: 'Old Regime', new: 'New Regime' };

const RegimeStep = ({ data, update, both, regime, isLate, rules }: StepProps) => {
    // On a tie, suggest the new regime: it is the default and needs no paperwork.
    const best: Regime = both.old.taxLiability < both.new.taxLiability ? 'old' : 'new';
    const savings = Math.abs(both.old.taxLiability - both.new.taxLiability);

    const column = (r: Regime) => {
        const c = both[r];
        const blocked = r === 'old' && isLate;
        const rows: [string, number][] = [
            ['Salary after exemptions', c.netSalary],
            ['Standard deduction', -c.standardDeduction],
            ['Professional tax', -c.professionalTax],
            ['House property', c.house.setOff],
            ['Other income', c.otherIncome],
            ['Deductions', -c.totalDeductions],
        ];
        return (
            <div className={`regime-col ${regime === r ? 'selected' : ''}`} key={r}>
                <div className="regime-title">
                    {NAMES[r]}
                    {best === r && !isLate && <span className="badge badge-success">Lower tax</span>}
                </div>
                <div className="regime-details">
                    {rows.map(([label, amount]) => <div className="regime-row" key={label}><span>{label}</span><span>{rupees(amount || 0)}</span></div>)}
                    <div className="regime-row highlight"><span>Taxable income</span><span>{rupees(c.taxableIncome)}</span></div>
                    <div className="regime-row"><span>Tax on slabs</span><span>{rupees(c.slabTax)}</span></div>
                    <div className="regime-row"><span>Rebate (87A)</span><span>{rupees(-c.rebate || 0)}</span></div>
                    <div className="regime-row"><span>Surcharge and cess</span><span>{rupees(c.surcharge + c.cess)}</span></div>
                    <div className="regime-row tax-row"><span>Tax</span><span className="tax-val">{rupees(c.taxLiability)}</span></div>
                </div>
                <button type="button" className={`btn ${regime === r ? 'btn-primary' : 'btn-secondary'} w-full`} disabled={blocked}
                    onClick={() => update({ ...data, regime: r, declared: false })}>
                    {blocked ? 'Not available after the due date' : regime === r ? '✓ Selected' : `Select ${NAMES[r]}`}
                </button>
            </div>
        );
    };

    return (
        <>
            <h3>Tax Regime</h3>
            <p className="step-desc">Tax under both regimes for {rules.label}, before late fees and interest.</p>
            {isLate && <div className="notice warn">The due date has passed, so only the new regime can be used for this return.</div>}
            <div className="regime-comparison">{column('old')}{column('new')}</div>
            {!isLate && (
                <div className="savings-banner">
                    {savings === 0 ? 'Both regimes give the same tax.' : <>The <strong>{NAMES[best]}</strong> saves you <strong>{rupees(savings)}</strong>.</>}
                </div>
            )}
        </>
    );
};

export default RegimeStep;
