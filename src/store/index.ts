import { combineReducers, configureStore } from '@reduxjs/toolkit';
import plans from './slices/plansSlice';
import returns from './slices/returnsSlice';
import settings from './slices/settingsSlice';
import taxpayers from './slices/taxpayersSlice';
import { loadState, saveState } from './storage';

const reducer = combineReducers({ taxpayers, returns, settings, plans });
export type RootState = ReturnType<typeof reducer>;

export const createStore = () => {
    const store = configureStore({ reducer, preloadedState: loadState() });
    let saved = store.getState();
    store.subscribe(() => {
        const state = store.getState();
        if (state !== saved) saveState(saved = state);
    });
    return store;
};

export const store = createStore();
