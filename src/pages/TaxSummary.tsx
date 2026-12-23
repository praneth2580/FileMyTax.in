import { Download } from 'lucide-react';
import NoTaxpayer from '../components/NoTaxpayer';
import { formatDate, rupees } from '../filing/dates';
import { fullName, maskPan } from '../filing/model';
import { useActiveReturn } from '../filing/useActiveReturn';
import './TaxSummary.css';

type Line = [label: string, amount: number];

const TaxSummary = () => {
    const { taxpayer, rules, regime, computation: c, filedOn } = useActiveReturn();
    if (!taxpayer) return <NoTaxpayer />;

    const ded = c.deductions;
    const row = ([label, amount]: Line, kind = '') => (
        <div className={`comp-row ${kind}`} key={label}>
            <span className="comp-label">{label}</span>
            <span className="comp-value">{rupees(amount)}</span>
        </div>
    );
    /** Sub-lines, leaving out the ones that are zero. */
    const details = (lines: Line[]) => lines.filter(([, amount]) => amount !== 0).map(line => row(line, 'sub'));

    return (
        <div className="summary-container">
            <div className="summary-header">
                <div>
                    <h2>Tax Summary</h2>
                    <p className="text-muted">
                        {fullName(taxpayer)} · {maskPan(taxpayer.pan)} · {rules.label} · {regime === 'old' ? 'Old' : 'New'} regime · as of {formatDate(filedOn)}
                    </p>
                </div>
                <button className="btn btn-secondary no-print" onClick={() => window.print()}><Download size={16} /> Save as PDF</button>
            </div>

            <div className="computation-sheet card">
                {row(['A. Gross total income', c.grossTotalIncome])}
                {details([
                    ['Salary before exemptions', c.grossSalary], ['Less: HRA exemption', -c.hraExemption],
                    ['Less: standard deduction', -c.standardDeduction], ['Less: professional tax', -c.professionalTax],
                    ['House property', c.house.setOff], ['Other sources', c.otherIncome],
                ])}
                <div className="comp-divider"></div>
                {row(['B. Deductions', c.totalDeductions], 'deduction')}
                {details([
                    ['80C', ded.s80C], ['80CCD(1B) own NPS', ded.s80CCD1B], ['80CCD(2) employer NPS', ded.s80CCD2], ['80D', ded.s80D],
                    ['80G', ded.s80G], ['80TTA', ded.s80TTA], ['80TTB', ded.s80TTB],
                ])}
                <div className="comp-divider"></div>
                {row(['C. Taxable income (A - B, rounded to ₹10)', c.taxableIncome])}
                <div className="comp-divider"></div>
                {row(['D. Tax', c.taxLiability])}
                {details([['Tax on slabs', c.slabTax], ['Less: rebate (87A)', -c.rebate], ['Surcharge', c.surcharge], ['Health and education cess (4%)', c.cess]])}
                {row(['E. Interest and late fee', c.totalPayable - c.taxLiability])}
                {details([['234A: filing late', c.interest.s234A], ['234B: advance tax short', c.interest.s234B], ['234C: instalments late', c.interest.s234C], ['234F: late filing fee', c.lateFee]])}
                <div className="comp-divider"></div>
                {row(['F. Taxes already paid', c.taxesPaid])}
                {details([['TDS', c.tds], ['Advance tax', c.advanceTax], ['Self-assessment tax', c.selfAssessmentTax]])}
                <div className="comp-divider thick"></div>
                <div className={`comp-row final ${c.balance < 0 ? 'refund' : 'payable'}`}>
                    <span className="comp-label">{c.balance < 0 ? 'G. Refund due' : 'G. Tax to pay'} (rounded to ₹10)</span>
                    <span className="comp-value final-value">{rupees(Math.abs(c.balance))}</span>
                </div>
            </div>
            <p className="text-muted">Interest is an estimate. The income tax portal's figure is final.</p>
        </div>
    );
};

export default TaxSummary;
