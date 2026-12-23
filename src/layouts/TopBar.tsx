import type { ChangeEvent } from 'react';
import { UserCircle } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { fullName, maskPan } from '../filing/model';
import type { RootState } from '../store';
import { setActiveTaxpayer } from '../store/slices/taxpayersSlice';
import './TopBar.css';

const ADD_NEW = 'add_new';

const TopBar = () => {
    const { list, activeId } = useSelector((s: RootState) => s.taxpayers);
    const dispatch = useDispatch();
    const navigate = useNavigate();

    // Drafts save as you type, so switching never loses anything.
    const handleChange = (e: ChangeEvent<HTMLSelectElement>) => {
        if (e.target.value === ADD_NEW) navigate('/taxpayers?add=1');
        else dispatch(setActiveTaxpayer(e.target.value));
    };

    return (
        <header className="top-bar">
            <div className="top-bar-left">
                <div className="logo">
                    <img src={`${import.meta.env.BASE_URL}logo.png`} width="50" alt="FileMyTax.in" className="logo-img" />
                </div>
            </div>

            <div className="top-bar-center">
                <h2>FileMyTax.in</h2>
            </div>

            <div className="top-bar-right">
                <div className="control-group profile-group">
                    <UserCircle size={20} className="profile-icon" />
                    <select className="topbar-select" aria-label="Active taxpayer" value={activeId ?? ''} onChange={handleChange}>
                        {list.length === 0 && <option value="">No taxpayer yet</option>}
                        {list.map(t => <option key={t.id} value={t.id}>{fullName(t)} ({maskPan(t.pan)})</option>)}
                        <option value={ADD_NEW}>+ Add Taxpayer</option>
                    </select>
                </div>
            </div>
        </header>
    );
};

export default TopBar;
