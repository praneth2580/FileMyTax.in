import { CheckInput } from '../../components/fields';
import { rupees } from '../../filing/dates';
import { STEPS } from '../../filing/validation';
import type { StepProps } from './shared';

const ReviewStep = ({ data, update, computation: c, regime, issues, goTo }: StepProps) => {
    const pending = issues.filter(i => i.field !== 'declared');
    const section = (title: string, step: number, rows: [string, string][], total: [string, string]) => (
        <div className="review-section">
            <div className="review-header">
                <h4>{title}</h4>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => goTo(step)}>Edit</button>
            </div>
            <div className="review-grid">
                {rows.map(([label, value]) => <div className="review-item" key={label}><span>{label}</span><span>{value}</span></div>)}
                <div className="review-item total"><span>{total[0]}</span><span>{total[1]}</span></div>
            </div>
        </div>
    );
    const interest = c.interest.s234A + c.interest.s234B + c.interest.s234C;

    return (
        <>
            <h3>Review & Confirm</h3>
            <p className="step-desc">Check everything before you prepare the return.</p>

            {pending.length > 0 && (
                <div className="issue-box">
                    <strong>{pending.length} thing{pending.length > 1 ? 's' : ''} to fix</strong>
                    <ul>{pending.map((i, n) => (
                        <li key={n}><button type="button" className="link-btn" onClick={() => goTo(i.step)}>{STEPS[i.step]}: {i.message}</button></li>
                    ))}</ul>
                </div>
            )}

            {section('Income', 1, [
                ['Salary', rupees(c.salaryIncome)],
                ['House property', rupees(c.house.setOff)],
                ['Other sources', rupees(c.otherIncome)],
                ...(c.ltcg > 0 ? [['Tax-free long-term gains (reported only)', rupees(c.ltcg)] as [string, string]] : []),
            ], ['Gross total income', rupees(c.grossTotalIncome)])}

            {section('Tax', 4, [
                ['Regime', regime === 'old' ? 'Old' : 'New'],
                ['Deductions', rupees(c.totalDeductions)],
                ['Taxable income', rupees(c.taxableIncome)],
                ['Tax, including cess', rupees(c.taxLiability)],
                ['Interest for late or short payment', rupees(interest)],
                ['Late filing fee', rupees(c.lateFee)],
            ], ['Total', rupees(c.totalPayable)])}

            {section('Taxes paid', 3, [['TDS', rupees(c.tds)], ['Paid by you', rupees(c.advanceTax + c.selfAssessmentTax)]],
                [c.balance < 0 ? 'Refund due' : 'Still to pay', rupees(Math.abs(c.balance))])}

            <div className="declaration-box">
                <CheckInput checked={data.declared} onChange={declared => update({ ...data, declared })}>
                    I declare that the information provided is correct and complete to the best of my knowledge and belief.
                </CheckInput>
            </div>
        </>
    );
};

export default ReviewStep;
