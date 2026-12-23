import type { CSSProperties } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Play } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import NoTaxpayer from '../components/NoTaxpayer';
import { formatDate, formatDateTime } from '../filing/dates';
import { recommendForm } from '../filing/model';
import { useActiveReturn } from '../filing/useActiveReturn';
import { STEPS } from '../filing/validation';
import { setStep } from '../store/slices/returnsSlice';
import { setAssessmentYear } from '../store/slices/settingsSlice';
import { YEARS } from '../tax/rules';
import './Dashboard.css';

const Dashboard = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { taxpayer, rules, returnId, ret, started, today, isLate, regime, computation: c, issues } = useActiveReturn();

    if (!taxpayer) return <NoTaxpayer />;

    const isDraft = ret.status === 'Draft';
    const pendingSteps = [...new Set(issues.map(i => i.step))];
    const progress = Math.round(((STEPS.length - pendingSteps.length) / STEPS.length) * 100);
    const openStep = (step: number) => {
        dispatch(setStep({ key: returnId, step }));
        navigate('/start-filing');
    };

    return (
        <div className="dashboard-container">
            <div className="dashboard-header">
                <div className="fy-selector">
                    <label htmlFor="ay-select" className="fy-label">Assessment Year</label>
                    <select id="ay-select" className="fy-select" value={rules.id} onChange={e => dispatch(setAssessmentYear(e.target.value))}>
                        {YEARS.map(y => <option key={y.id} value={y.id}>{y.label}</option>)}
                    </select>
                </div>
            </div>

            {isDraft && isLate && (
                <div className="empty-state-banner">
                    <AlertCircle size={24} />
                    <div>
                        <h3>{today > rules.belatedDeadline ? 'Filing for this year has closed' : `Last date to file late: ${formatDate(rules.belatedDeadline)}`}</h3>
                        <p>
                            The due date was {formatDate(rules.dueDate)}.{' '}
                            {today > rules.belatedDeadline
                                ? 'Only an updated return (ITR-U) on the income tax portal is possible now.'
                                : 'Late returns must use the new regime, and a late fee may apply.'}
                        </p>
                    </div>
                </div>
            )}

            <div className="dashboard-grid">
                <div className="card status-card">
                    <div className="card-header">
                        <h3>Filing Status</h3>
                        <span className={`badge badge-${isDraft ? 'warning' : 'success'}`}>{started ? ret.status : 'Not started'}</span>
                    </div>
                    <div className="status-details">
                        <div className="detail-item">
                            <span className="detail-label">ITR Form</span>
                            <span className="detail-value">{recommendForm(taxpayer)}</span>
                        </div>
                        <div className="detail-item">
                            <span className="detail-label">Last Updated</span>
                            <span className="detail-value">{ret.updatedAt ? formatDateTime(ret.updatedAt) : '-'}</span>
                        </div>
                    </div>
                    {isDraft && started && (
                        <div className="progress-bar-container">
                            <div className="progress-bar" style={{ '--progress': `${progress}%` } as CSSProperties}></div>
                            <span className="progress-text">{progress}% Complete</span>
                        </div>
                    )}
                </div>

                <div className="card snapshot-card">
                    <div className="card-header">
                        <h3>Tax Snapshot</h3>
                        <span className="regime-badge">{regime === 'old' ? 'Old' : 'New'} Regime</span>
                    </div>
                    <div className="snapshot-content">
                        <div className={`tax-amount ${c.balance < 0 ? 'text-success' : 'text-warning'}`}>
                            <span className="currency">₹</span>
                            {Math.abs(c.balance).toLocaleString('en-IN')}
                        </div>
                        <div className="tax-label">{c.balance < 0 ? 'Estimated Refund' : 'Estimated Tax to Pay'}</div>
                    </div>
                    <button className="btn btn-secondary w-full" onClick={() => openStep(4)}>Compare Regimes</button>
                </div>

                <div className="card actions-card">
                    <div className="card-header"><h3>Pending Actions</h3></div>
                    <ul className="action-list">
                        {isDraft && pendingSteps.map(step => {
                            const list = issues.filter(i => i.step === step);
                            return (
                                <li key={step}>
                                    <button className="action-item" onClick={() => openStep(step)}>
                                        <span className="action-icon warning-icon"><AlertCircle size={18} /></span>
                                        <span className="action-text">{STEPS[step]}: {list.length === 1 ? list[0].message : `${list.length} items to complete`}</span>
                                        <ArrowRight size={16} className="chevron" />
                                    </button>
                                </li>
                            );
                        })}
                        {(!isDraft || pendingSteps.length === 0) && (
                            <li>
                                <button className="action-item" onClick={() => navigate('/submit')}>
                                    <span className="action-icon success-icon"><CheckCircle2 size={18} /></span>
                                    <span className="action-text">{isDraft ? 'Ready to submit' : 'Track your return'}</span>
                                    <ArrowRight size={16} className="chevron" />
                                </button>
                            </li>
                        )}
                    </ul>
                </div>
            </div>

            {isDraft && (
                <div className="sticky-mobile-cta">
                    <button className="btn btn-primary cta-button" onClick={() => navigate('/start-filing')}>
                        <Play size={18} /> {started ? 'Resume Filing' : 'Start Filing'}
                    </button>
                </div>
            )}
        </div>
    );
};

export default Dashboard;
