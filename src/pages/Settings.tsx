import { useState } from 'react';
import { AlertTriangle, Calendar, Download, Trash2 } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { TextInput } from '../components/fields';
import { fullName } from '../filing/model';
import type { RootState } from '../store';
import { store } from '../store';
import { setAssessmentYear } from '../store/slices/settingsSlice';
import { clearAll, deleteTaxpayer } from '../store/slices/taxpayersSlice';
import { YEARS } from '../tax/rules';
import './Settings.css';

const exportAll = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(store.getState(), null, 2)], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: 'filemytax-backup.json' }).click();
    URL.revokeObjectURL(url);
};

const Settings = () => {
    const dispatch = useDispatch();
    const year = useSelector((s: RootState) => s.settings.assessmentYear);
    const { list, activeId } = useSelector((s: RootState) => s.taxpayers);
    const active = list.find(t => t.id === activeId);
    const [target, setTarget] = useState<'taxpayer' | 'everything' | null>(null);
    const [confirmText, setConfirmText] = useState('');

    const close = () => { setTarget(null); setConfirmText(''); };
    const confirmDelete = () => {
        if (target === 'everything') dispatch(clearAll());
        else if (activeId) dispatch(deleteTaxpayer(activeId));
        close();
    };

    return (
        <div className="settings-container">
            <div className="settings-header">
                <h2>Settings</h2>
                <p className="text-muted">Everything is saved in this browser only, without encryption. Don't use a shared computer.</p>
            </div>

            <div className="card settings-section">
                <div className="section-title"><Calendar size={20} /><h3>Assessment Year</h3></div>
                <select aria-label="Assessment year" value={year} onChange={e => dispatch(setAssessmentYear(e.target.value))}>
                    {YEARS.map(y => <option key={y.id} value={y.id}>{y.label}</option>)}
                </select>
            </div>

            <div className="card settings-section">
                <div className="section-title"><Download size={20} /><h3>Data Export</h3></div>
                <p className="text-muted mb-3">Download your taxpayers and returns as one JSON file. It contains full PANs, so store it safely.</p>
                <button className="btn btn-secondary" onClick={exportAll}><Download size={16} /> Export All Data</button>
            </div>

            <div className="card settings-section danger-zone">
                <div className="section-title"><AlertTriangle size={20} /><h3>Danger Zone</h3></div>
                <div className="danger-actions">
                    {active && (
                        <div className="danger-item">
                            <div>
                                <h4>Delete Current Taxpayer</h4>
                                <p className="text-muted">Permanently remove {fullName(active)} and all their returns.</p>
                            </div>
                            <button className="btn btn-danger" onClick={() => setTarget('taxpayer')}><Trash2 size={16} /> Delete Taxpayer</button>
                        </div>
                    )}
                    <div className="danger-item">
                        <div>
                            <h4>Delete All Data</h4>
                            <p className="text-muted">Permanently erase every taxpayer and return from this browser.</p>
                        </div>
                        <button className="btn btn-danger" onClick={() => setTarget('everything')}><Trash2 size={16} /> Delete Everything</button>
                    </div>
                </div>
            </div>

            {target && (
                <div className="modal-overlay" onClick={close}>
                    <div className="modal" role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
                        <div className="modal-header"><AlertTriangle size={24} color="var(--error)" /><h3>Confirm Deletion</h3></div>
                        <p className="modal-body">
                            This deletes {target === 'everything' ? 'all taxpayers and returns' : active && fullName(active)} and can't be undone. Type <strong>DELETE</strong> to confirm.
                        </p>
                        <TextInput value={confirmText} placeholder="Type DELETE" onChange={setConfirmText} />
                        <div className="modal-actions" style={{ marginTop: '1rem' }}>
                            <button className="btn btn-secondary" onClick={close}>Cancel</button>
                            <button className="btn btn-danger" disabled={confirmText !== 'DELETE'} onClick={confirmDelete}>Confirm Delete</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Settings;
