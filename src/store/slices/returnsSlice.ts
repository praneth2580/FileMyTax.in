import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { emptyReturn, type DocFile, type FilingStatus, type ReturnData, type TaxReturn } from '../../filing/model';
import { clearAll, deleteTaxpayer } from './taxpayersSlice';

/** Returns keyed by `${taxpayerId}:${assessmentYear}`. */
export type ReturnsState = Record<string, TaxReturn>;

export const returnKey = (taxpayerId: string, year: string) => `${taxpayerId}:${year}`;

type Keyed<T> = PayloadAction<{ key: string } & T>;
const open = (state: ReturnsState, key: string) => (state[key] ??= emptyReturn());

const returnsSlice = createSlice({
    name: 'returns',
    initialState: {} as ReturnsState,
    reducers: {
        updateReturn: (state, { payload }: Keyed<{ data: ReturnData; now: string }>) => {
            const ret = open(state, payload.key);
            if (ret.status !== 'Draft') return;
            ret.data = payload.data;
            ret.updatedAt = payload.now;
        },
        markDone: (state, { payload }: Keyed<{ question: string }>) => {
            const { done } = open(state, payload.key);
            if (!done.includes(payload.question)) done.push(payload.question);
        },
        setStatus: (state, { payload }: Keyed<{ status: Exclude<FilingStatus, 'Draft'>; today: string }>) => {
            const ret = open(state, payload.key);
            ret.status = payload.status;
            ret.filedOn ??= payload.today;
        },
        /** Unlocks a filed return. A correction keeps the first filing date, so it isn't charged as if it were filed today. */
        reopenReturn: (state, { payload }: Keyed<{ correcting: boolean }>) => {
            const ret = open(state, payload.key);
            ret.status = 'Draft';
            if (!payload.correcting) ret.filedOn = null;
            // The filing guide starts again from its first step.
            ret.done = ret.done.filter(id => !id.startsWith('file-'));
        },
        /** Clears the answers but keeps the list of papers and, for a correction, the first filing date. */
        resetReturn: (state, { payload }: Keyed<object>) => {
            const { documents, filedOn } = open(state, payload.key);
            state[payload.key] = { ...emptyReturn(), documents, filedOn };
        },
        addDocuments: (state, { payload }: Keyed<{ files: DocFile[] }>) => { open(state, payload.key).documents.push(...payload.files); },
        removeDocument: (state, { payload }: Keyed<{ id: string }>) => {
            const ret = open(state, payload.key);
            ret.documents = ret.documents.filter(d => d.id !== payload.id);
        },
    },
    extraReducers: builder => {
        builder
            .addCase(deleteTaxpayer, (state, { payload }) => {
                for (const key of Object.keys(state)) if (key.startsWith(`${payload}:`)) delete state[key];
            })
            .addCase(clearAll, () => ({}));
    },
});

export const { updateReturn, markDone, setStatus, reopenReturn, resetReturn, addDocuments, removeDocument } = returnsSlice.actions;
export default returnsSlice.reducer;
