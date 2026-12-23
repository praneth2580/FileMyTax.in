import type { RootState } from '.';

/** Bump the version when the saved shape changes, and add a migration. */
const KEY = 'filemytax:v1';

/**
 * Drafts stay in this browser, unencrypted. Aadhaar and bank details are deliberately
 * not part of the store: the Submit page asks for them each time.
 */
export const loadState = (): RootState | undefined => {
    try {
        const raw = localStorage.getItem(KEY);
        const state = raw ? JSON.parse(raw) as RootState : undefined;
        if (!state?.taxpayers || !state.returns || !state.settings) return undefined;
        // Drafts saved before the question-by-question version lack these lists.
        for (const ret of Object.values(state.returns)) {
            ret.done ??= [];
            ret.data.topics ??= [];
        }
        state.plans ??= {};
        return state;
    } catch {
        return undefined;
    }
};

export const saveState = (state: RootState) => {
    try {
        localStorage.setItem(KEY, JSON.stringify(state));
    } catch (error) {
        console.error('Could not save your draft in this browser.', error);
    }
};
