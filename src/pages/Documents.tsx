import { useState, type ChangeEvent, type DragEvent } from 'react';
import { File, FileText, Trash2, Upload } from 'lucide-react';
import { useDispatch } from 'react-redux';
import NoTaxpayer from '../components/NoTaxpayer';
import { formatDate } from '../filing/dates';
import { useActiveReturn } from '../filing/useActiveReturn';
import { addDocuments, removeDocument } from '../store/slices/returnsSlice';
import './Documents.css';

const CATEGORIES = ['Form 16', '26AS', 'AIS', 'Investment Proofs'];

const Documents = () => {
    const { taxpayer, returnId: key, ret, today } = useActiveReturn();
    const dispatch = useDispatch();
    const [category, setCategory] = useState(CATEGORIES[0]);
    const [dragOver, setDragOver] = useState(false);

    if (!taxpayer) return <NoTaxpayer />;

    const add = (files: FileList) => dispatch(addDocuments({
        key, files: Array.from(files).map(f => ({ id: crypto.randomUUID(), name: f.name, category, addedOn: today })),
    }));
    const handleDrop = (e: DragEvent) => {
        e.preventDefault();
        setDragOver(false);
        add(e.dataTransfer.files);
    };
    const handleInput = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) add(e.target.files);
        e.target.value = '';
    };
    const docs = ret.documents.filter(d => d.category === category);

    return (
        <div className="docs-container">
            <div className="docs-header">
                <h2>Documents</h2>
                <p className="text-muted">
                    A checklist of the papers behind this return. Only file names are listed: nothing is uploaded or stored, so keep the originals.
                </p>
            </div>

            <div className="doc-tabs">
                {CATEGORIES.map(c => (
                    <button key={c} className={`doc-tab ${category === c ? 'active' : ''}`} onClick={() => setCategory(c)}><FileText size={16} /> {c}</button>
                ))}
            </div>

            <div className={`upload-zone ${dragOver ? 'drag-over' : ''}`} onDrop={handleDrop}
                onDragOver={e => { e.preventDefault(); setDragOver(true); }} onDragLeave={() => setDragOver(false)}>
                <div className="upload-inner">
                    <Upload size={40} className="upload-icon" />
                    <h3>Drop {category} files here</h3>
                    <label className="btn btn-primary upload-btn">
                        <File size={16} /> Choose Files
                        <input type="file" accept=".pdf,.jpg,.jpeg,.png" multiple hidden onChange={handleInput} />
                    </label>
                </div>
            </div>

            <div className="card doc-list-card">
                {docs.length === 0 ? (
                    <div className="empty-docs">
                        <FileText size={32} color="var(--text-muted)" />
                        <p className="text-muted">Nothing listed under {category} yet.</p>
                    </div>
                ) : (
                    <div className="doc-list">
                        {docs.map(doc => (
                            <div key={doc.id} className="doc-item">
                                <div className="doc-info">
                                    <FileText size={20} className="doc-file-icon" />
                                    <div>
                                        <span className="doc-name">{doc.name}</span>
                                        <span className="doc-date">Added {formatDate(doc.addedOn)}</span>
                                    </div>
                                </div>
                                <button className="btn btn-secondary btn-sm" aria-label={`Remove ${doc.name}`} onClick={() => dispatch(removeDocument({ key, id: doc.id }))}><Trash2 size={14} /></button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Documents;
