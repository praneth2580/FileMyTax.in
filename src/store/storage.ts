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
        return state?.taxpayers && state.returns && state.settings ? state : undefined;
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
