import { Printer } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { formatDate, rupees } from '../filing/dates';
import { fullName, maskPan } from '../filing/model';
import { useJourney } from '../journey/useJourney';
import { Explain } from '../ui/Explain';
import { onlyLateFee } from '../ui/words';
import './Summary.css';

type Line = [label: string, amount: number];

const Summary = () => {
    const journey = useJourney();
    if (!journey) return <Navigate to="/" replace />;
    const { taxpayer, rules, regime, computation: c, filedOn } = journey;
    const d = c.deductions;
    const late = c.totalPayable - c.taxLiability;

    const block = (title: string, total: Line, lines: Line[]) => (
        <section>
            <h2>{title}</h2>
            <dl>
                {lines.filter(([, amount]) => amount !== 0).map(([label, amount]) => <div key={label}><dt><Explain>{label}</Explain></dt><dd>{rupees(amount)}</dd></div>)}
                <div className="total"><dt><Explain>{total[0]}</Explain></dt><dd>{rupees(total[1])}</dd></div>
            </dl>
        </section>
    );

    return (
        <div className="page">
            <div>
                <h1>How your tax is worked out</h1>
                <p className="lede">{fullName(taxpayer)}, PAN {maskPan(taxpayer.pan)}. <Explain>{`${rules.label}, ${regime} regime`}</Explain>, as of {formatDate(filedOn)}.</p>
            </div>
            <article className="slip">
                {block('What came in', ['Gross total income', c.grossTotalIncome], [
                    ['Salary before exemptions', c.grossSalary], ['HRA that is tax free', -c.hraExemption], ['Standard deduction', -c.standardDeduction],
                    ['Professional tax', -c.professionalTax], ['House', c.house.setOff], ['Interest, dividends and other income', c.otherIncome],
                ])}
                {block('What you saved', ['Taxed on (rounded to ₹10)', c.taxableIncome], [
                    ['80C investments', -d.s80C], ['80CCD(1B) your NPS', -d.s80CCD1B], ['80CCD(2) employer\'s NPS', -d.s80CCD2], ['80D health', -d.s80D],
                    ['80G donations', -d.s80G], ['80TTA savings interest', -d.s80TTA], ['80TTB senior citizens\' interest', -d.s80TTB],
                ])}
                {block('The tax', ['Your tax', c.taxLiability], [
                    ['Tax at slab rates', c.slabTax], ['87A rebate', -c.rebate], ['Surcharge', c.surcharge], ['Health and education cess, 4%', c.cess],
                ])}
                {late > 0 && block('Charges for being late, not tax', ['Total charges', late], [
                    ['234A interest, filing late', c.interest.s234A], ['234B interest, advance tax short', c.interest.s234B],
                    ['234C interest, instalments late', c.interest.s234C], ['234F late filing fee', c.lateFee],
                ])}
                {block('Already paid', ['Total paid', c.taxesPaid], [['Tax cut at source (TDS)', c.tds], ['Advance tax', c.advanceTax], ['Self-assessment tax', c.selfAssessmentTax]])}
                <p className={`slip-result ${c.balance < 0 ? 'refund' : ''}`}>
                    <span>{c.balance < 0 ? 'Coming back to you' : onlyLateFee(c) ? 'Late fee to pay' : 'Left to pay'}</span><strong>{rupees(Math.abs(c.balance))}</strong>
                </p>
            </article>
            <p>These figures are estimates and haven't been reviewed by a tax professional. The income tax portal's figure is final.</p>
            <div className="actions no-print"><button className="button" onClick={() => window.print()}><Printer size={20} /> Print or save as PDF</button></div>
        </div>
    );
};

export default Summary;
