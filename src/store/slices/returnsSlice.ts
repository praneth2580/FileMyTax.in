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
        setStatus: (state, { payload }: Keyed<{ status: FilingStatus; today: string }>) => {
            const ret = open(state, payload.key);
            ret.status = payload.status;
            ret.filedOn = payload.status === 'Draft' ? null : ret.filedOn ?? payload.today;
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

export const { updateReturn, markDone, setStatus, addDocuments, removeDocument } = returnsSlice.actions;
export default returnsSlice.reducer;
