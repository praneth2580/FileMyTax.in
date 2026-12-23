import { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '../store';
import { returnKey, updateReturn } from '../store/slices/returnsSlice';
import { compute } from '../tax/compute';
import { getRules } from '../tax/rules';
import { todayIso } from './dates';
import { emptyReturn, type Regime, type ReturnData } from './model';
import { validateReturn } from './validation';

const BLANK = emptyReturn();

/** The selected taxpayer's return for the selected year, with its tax worked out. */
export const useActiveReturn = () => {
    const dispatch = useDispatch();
    const { list, activeId } = useSelector((s: RootState) => s.taxpayers);
    const rules = getRules(useSelector((s: RootState) => s.settings.assessmentYear));
    const taxpayer = list.find(t => t.id === activeId) ?? null;
    const key = returnKey(activeId ?? '', rules.id);
    const saved = useSelector((s: RootState) => s.returns[key]);
    const ret = saved ?? BLANK;
    const today = todayIso();
    const filedOn = ret.filedOn ?? today;
    // The old regime can't be chosen after the due date.
    const isLate = filedOn > rules.dueDate;
    const correcting = ret.status === 'Draft' && ret.filedOn !== null;
    const regime: Regime = isLate ? 'new' : ret.data.regime;
    const dob = taxpayer?.dob ?? '';

    const both = useMemo(() => ({
        old: compute(ret.data, dob, 'old', rules, filedOn),
        new: compute(ret.data, dob, 'new', rules, filedOn),
    }), [ret.data, dob, rules, filedOn]);

    const issues = useMemo(
        () => (taxpayer ? validateReturn(taxpayer, ret.data, both[regime], rules, today) : []),
        [taxpayer, ret.data, both, regime, rules, today],
    );

    const update = (data: ReturnData) => dispatch(updateReturn({ key, data, now: new Date().toISOString() }));

    return { taxpayer, rules, returnId: key, ret, started: Boolean(saved?.updatedAt), today, filedOn, isLate, correcting, regime, both, computation: both[regime], issues, update };
};
