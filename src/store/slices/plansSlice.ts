import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Plan } from '../../plan/plan';
import { clearAll, deleteTaxpayer } from './taxpayersSlice';

/** One plan for the current year per person, keyed by their id. */
const plansSlice = createSlice({
    name: 'plans',
    initialState: {} as Record<string, Plan>,
    reducers: {
        savePlan: (state, { payload }: PayloadAction<{ id: string; plan: Plan }>) => { state[payload.id] = payload.plan; },
    },
    extraReducers: builder => {
        builder.addCase(deleteTaxpayer, (state, { payload }) => { delete state[payload]; }).addCase(clearAll, () => ({}));
    },
});

export const { savePlan } = plansSlice.actions;
export default plansSlice.reducer;
