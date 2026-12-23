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
