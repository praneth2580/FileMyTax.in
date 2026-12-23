import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Taxpayer } from '../../filing/model';

export interface TaxpayersState { list: Taxpayer[]; activeId: string | null }

const initialState: TaxpayersState = { list: [], activeId: null };

const taxpayersSlice = createSlice({
    name: 'taxpayers',
    initialState,
    reducers: {
        /** Adds a new taxpayer, or updates the one with the same id. */
        saveTaxpayer: (state, { payload }: PayloadAction<Taxpayer>) => {
            const index = state.list.findIndex(t => t.id === payload.id);
            if (index >= 0) state.list[index] = payload;
            else {
                state.list.push(payload);
                state.activeId = payload.id;
            }
        },
        setActiveTaxpayer: (state, { payload }: PayloadAction<string>) => {
            if (state.list.some(t => t.id === payload)) state.activeId = payload;
        },
        deleteTaxpayer: (state, { payload }: PayloadAction<string>) => {
            state.list = state.list.filter(t => t.id !== payload);
            if (state.activeId === payload) state.activeId = state.list[0]?.id ?? null;
        },
        clearAll: () => initialState,
    },
});

export const { saveTaxpayer, setActiveTaxpayer, deleteTaxpayer, clearAll } = taxpayersSlice.actions;
export default taxpayersSlice.reducer;
