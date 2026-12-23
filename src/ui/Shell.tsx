import { useEffect, useRef } from 'react';
import { BookOpen, CalendarCheck, Database, FileText, PiggyBank, Plus, ReceiptText, Users } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { fullName, maskPan } from '../filing/model';
import type { RootState } from '../store';
import { setActiveTaxpayer } from '../store/slices/taxpayersSlice';
import './Shell.css';

/** Just a logo and one menu: everything else is the page itself. */
const Shell = () => {
    const { list, activeId } = useSelector((s: RootState) => s.taxpayers);
    const active = list.find(t => t.id === activeId);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const menu = useRef<HTMLDivElement>(null);
    const first = (t: typeof list[number]) => t.firstName || t.lastName;

    useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
    const close = () => menu.current?.hidePopover();

    return (
        <>
            <header className="top no-print">
                <Link to="/" className="brand"><img src={`${import.meta.env.BASE_URL}mark.png`} alt="" width="38" height="38" /> FileMyTax.in</Link>
                {active && (
                    <>
                        <button className="me" popoverTarget="menu"><span className="avatar">{first(active)[0]}</span> {first(active)}</button>
                        <div id="menu" popover="auto" ref={menu} className="menu">
                            {list.map(t => (
                                <button key={t.id} aria-current={t.id === activeId} onClick={() => { dispatch(setActiveTaxpayer(t.id)); close(); navigate('/'); }}>
                                    <span className="avatar">{first(t)[0]}</span><span>{fullName(t)}<small>{maskPan(t.pan)}</small></span>
                                </button>
                            ))}
                            <Link to="/new" onClick={close}><Plus size={20} /> Add a family member</Link>
                            <hr />
                            <Link to="/plan" onClick={close}><CalendarCheck size={20} /> Plan this year</Link>
                            <Link to="/summary" onClick={close}><ReceiptText size={20} /> Tax working</Link>
                            <Link to="/pay-less" onClick={close}><PiggyBank size={20} /> Ways to pay less</Link>
                            <Link to="/words" onClick={close}><BookOpen size={20} /> Tax words explained</Link>
                            <Link to="/papers" onClick={close}><FileText size={20} /> Papers to keep</Link>
                            <Link to="/people" onClick={close}><Users size={20} /> People</Link>
                            <Link to="/data" onClick={close}><Database size={20} /> Your data</Link>
                        </div>
                    </>
                )}
            </header>
            <main><Outlet /></main>
        </>
    );
};

export default Shell;
