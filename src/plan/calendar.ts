import type { Advice } from './plan';

export interface Reminder { date: string; title: string }

/** The dates that cost money when missed. */
export const reminders = ({ best, tax, steps }: Advice, today: string): Reminder[] => {
    const list: (Reminder | false)[] = [
        best === 'old' && { date: '2027-01-10', title: 'Send HR your rent receipts and other proofs' },
        steps.some(s => s.id === 'advance') && { date: '2027-03-10', title: 'Pay advance tax by 15 March' },
        tax > 0 && { date: '2027-03-20', title: 'Last days to make tax-saving payments, before 31 March' },
        { date: '2027-07-01', title: 'File your income tax return this month' },
        { date: '2027-07-24', title: 'One week left to file on time, by 31 July' },
    ];
    return list.filter(r => r !== false).filter(r => r.date >= today);
};

const compact = (iso: string) => iso.replace(/-/g, '');
const nextDay = (iso: string) => new Date(Date.parse(iso) + 86400000).toISOString().slice(0, 10);

/** An iCalendar file of all-day events, each with an alert that morning. */
export const toCalendar = (list: Reminder[]) => [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FileMyTax.in//Tax dates//EN',
    ...list.flatMap(({ date, title }) => [
        'BEGIN:VEVENT', `UID:${compact(date)}@filemytax.in`, `DTSTAMP:${compact(date)}T000000Z`,
        `DTSTART;VALUE=DATE:${compact(date)}`, `DTEND;VALUE=DATE:${compact(nextDay(date))}`,
        `SUMMARY:${title.replace(/([,;\\])/g, '\\$1')}`,
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT9H', 'DESCRIPTION:Tax reminder', 'END:VALARM', 'END:VEVENT',
    ]),
    'END:VCALENDAR', '',
].join('\r\n');
