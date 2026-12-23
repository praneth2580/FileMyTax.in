import { expect, it } from 'vitest';
import { emptyReturnData } from '../../filing/model';
import reducer, { addDocuments, markDone, reopenReturn, resetReturn, setStatus, updateReturn, type ReturnsState } from './returnsSlice';

const key = 'a:2026-27';
const data = { ...emptyReturnData(), eligible: true };
const filed = (): ReturnsState => [
    updateReturn({ key, data, now: 'x' }), markDone({ key, question: 'fit' }),
    addDocuments({ key, files: [{ id: '1', name: 'f.pdf', category: 'AIS', addedOn: '2026-07-01' }] }),
    setStatus({ key, status: 'Filed', today: '2026-07-20' }),
].reduce(reducer, {} as ReturnsState);

it('reopens a return marked by mistake with its answers intact', () => {
    const s = reducer(filed(), reopenReturn({ key, correcting: false }))[key];
    expect(s).toMatchObject({ status: 'Draft', filedOn: null, data: { eligible: true }, done: ['fit'] });
});

it('keeps the first filing date through a correction, so no late fee appears', () => {
    let s = reducer(filed(), reopenReturn({ key, correcting: true }));
    expect(s[key]).toMatchObject({ status: 'Draft', filedOn: '2026-07-20' });
    s = reducer(s, setStatus({ key, status: 'Filed', today: '2026-12-23' }));
    expect(s[key].filedOn).toBe('2026-07-20');
});

it('starts over without losing the papers list', () => {
    const s = reducer(reducer(filed(), reopenReturn({ key, correcting: false })), resetReturn({ key }))[key];
    expect(s).toMatchObject({ status: 'Draft', done: [], data: { eligible: false } });
    expect(s.documents).toHaveLength(1);
});
