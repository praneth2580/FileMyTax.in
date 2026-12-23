import { UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';

const NoTaxpayer = () => (
    <div className="card" style={{ textAlign: 'center', maxWidth: 480, margin: '2rem auto' }}>
        <h3>Add a taxpayer to begin</h3>
        <p style={{ color: 'var(--text-muted)', margin: '0.5rem 0 1rem' }}>
            You need a profile with a name, PAN and date of birth before you can prepare a return.
        </p>
        <Link to="/taxpayers?add=1" className="btn btn-primary" style={{ color: 'white' }}><UserPlus size={18} /> Add Taxpayer</Link>
    </div>
);

export default NoTaxpayer;
