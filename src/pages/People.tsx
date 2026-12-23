import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { fullName, maskPan, recommendForm, type Taxpayer } from '../filing/model';
import type { RootState } from '../store';
import { returnKey } from '../store/slices/returnsSlice';
import { deleteTaxpayer, setActiveTaxpayer } from '../store/slices/taxpayersSlice';
import Confirm from '../ui/Confirm';
import './People.css';

const People = () => {
    const { list } = useSelector((s: RootState) => s.taxpayers);
    const returns = useSelector((s: RootState) => s.returns);
    const year = useSelector((s: RootState) => s.settings.assessmentYear);
    const [removing, setRemoving] = useState<Taxpayer | null>(null);
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const status = (t: Taxpayer) => {
        const ret = returns[returnKey(t.id, year)];
        return !ret?.done.length ? 'Not started' : ret.status === 'Draft' ? 'In progress' : ret.status;
    };
    const open = (t: Taxpayer) => { dispatch(setActiveTaxpayer(t.id)); navigate('/'); };

    return (
        <div className="page">
            <div>
                <h1>The people you help</h1>
                <p className="lede">Each person has their own return and their own seal.</p>
            </div>
            <ul className="people">
                {list.map(t => (
                    <li key={t.id}>
                        <span className="avatar">{(t.firstName || t.lastName)[0]}</span>
                        <div>
                            <h2>{fullName(t)}</h2>
                            <p>PAN {maskPan(t.pan)}, {recommendForm(t)}. {status(t)}.</p>
                            <div className="actions">
                                <button className="text-button" onClick={() => open(t)}>Open return</button>
                                <Link className="text-button" to={`/people/${t.id}`}>Edit details</Link>
                                <button className="text-button" onClick={() => setRemoving(t)}>Remove</button>
                            </div>
                        </div>
                    </li>
                ))}
            </ul>
            <div className="actions"><Link className="button" to="/new">Add someone</Link></div>
            {removing && (
                <Confirm title={`Remove ${fullName(removing)}?`} detail="Their details and every return you've prepared for them will be erased from this browser. This can't be undone."
                    action="Remove" onConfirm={() => dispatch(deleteTaxpayer(removing.id))} onClose={() => setRemoving(null)} />
            )}
        </div>
    );
};

export default People;
