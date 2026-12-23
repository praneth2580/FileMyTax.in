import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { YEARS } from '../../tax/rules';

export interface SettingsState { assessmentYear: string }

const settingsSlice = createSlice({
    name: 'settings',
    initialState: { assessmentYear: YEARS[0].id } as SettingsState,
    reducers: {
        setAssessmentYear: (state, { payload }: PayloadAction<string>) => { state.assessmentYear = payload; },
    },
});

export const { setAssessmentYear } = settingsSlice.actions;
export default settingsSlice.reducer;
