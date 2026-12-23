import { rupees } from '../filing/dates';
import type { Computation } from '../tax/compute';
const plural = (n: number, unit: string) => (n ? `${n.toLocaleString('en-IN')} ${unit}` : '');

/** Reads an amount back the way people say it, to catch a missing or extra zero. */
export const spokenAmount = (n: number) => [
    plural(Math.floor(n / 1e7), 'crore'),
    plural(Math.floor((n % 1e7) / 1e5), 'lakh'),
    plural(Math.floor((n % 1e5) / 1e3), 'thousand'),
    n % 1e3 ? String(n % 1e3) : '',
].filter(Boolean).join(' ');

export const greeting = (hour = new Date().getHours()) =>
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

/** What makes up the bill beyond the tax itself, or '' when there is nothing extra. */
export const lateCharges = (c: Pick<Computation, 'lateFee' | 'interest'>) => {
    const interest = c.interest.s234A + c.interest.s234B + c.interest.s234C;
    return [
        c.lateFee > 0 && `a ${rupees(c.lateFee)} late filing fee (section 234F)`,
        interest > 0 && `${rupees(interest)} interest for paying tax late`,
    ].filter(Boolean).join(' and ');
};

/** True when the tax is settled and only the late filing fee is left to pay. */
export const onlyLateFee = (c: Pick<Computation, 'lateFee' | 'balance'>) => c.balance > 0 && c.balance <= c.lateFee;
