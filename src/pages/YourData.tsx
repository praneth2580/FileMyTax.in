import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { store, type RootState } from '../store';
import { setAssessmentYear } from '../store/slices/settingsSlice';
import { clearAll } from '../store/slices/taxpayersSlice';
import { YEARS } from '../tax/rules';
import Confirm from '../ui/Confirm';
import { downloadJson } from '../ui/download';
import { Field, SelectInput } from '../ui/fields';

const YourData = () => {
    const [erasing, setErasing] = useState(false);
    const year = useSelector((s: RootState) => s.settings.assessmentYear);
    const dispatch = useDispatch();
    const navigate = useNavigate();

    return (
        <div className="page">
            <div>
                <h1>Your data stays with you</h1>
                <p className="lede">Everything is saved in this browser and sent nowhere. It isn't encrypted, so avoid shared computers. I never save Aadhaar or bank details.</p>
            </div>
            {YEARS.length > 1 && (
                <Field label="Year"><SelectInput value={year} options={YEARS.map(y => [y.id, y.label])} onChange={v => dispatch(setAssessmentYear(v))} /></Field>
            )}
            <section>
                <h2>Take a copy</h2>
                <p>One file with everyone's details and answers. It includes full PANs, so keep it somewhere safe.</p>
                <button className="text-button" onClick={() => downloadJson('filemytax-backup.json', store.getState())}>Download a copy</button>
            </section>
            <section>
                <h2>Start clean</h2>
                <p>Erase every person and every return from this browser.</p>
                <button className="text-button" onClick={() => setErasing(true)}>Erase everything</button>
            </section>
            {erasing && (
                <Confirm title="Erase everything?" detail="All people and all returns in this browser will be gone. This can't be undone, so take a copy first if you might need it."
                    action="Erase everything" onConfirm={() => { dispatch(clearAll()); navigate('/'); }} onClose={() => setErasing(false)} />
            )}
        </div>
    );
};

export default YourData;
