import { emptyReturnData, type ReturnData } from '../filing/model';
import type { Option } from '../ui/fields';

/**
 * Subjects that only some people need. Asking "which of these apply?" first
 * means nobody sees a question that isn't about them.
 */
interface Topic {
    option: Option;
    has: (d: ReturnData) => boolean;
    /** Removes the amounts, so unticking a topic can't leave hidden income or deductions behind. */
    clear: (d: ReturnData, blank: ReturnData) => ReturnData;
}

const T = <G extends Record<string, Topic>>(g: G) => g;

export const TOPICS = {
    job: T({
        rent: {
            option: ['rent', 'I paid rent and got HRA'],
            has: d => d.salary.hraReceived > 0 || d.salary.rentPaid > 0,
            clear: d => ({ ...d, salary: { ...d.salary, hraReceived: 0, rentPaid: 0, metro: false } }),
        },
        perks: {
            option: ['perks', 'Perks or extra payouts', 'Company car, housing, joining or leaving payment'],
            has: d => d.salary.perquisites > 0 || d.salary.profitsInLieu > 0,
            clear: d => ({ ...d, salary: { ...d.salary, perquisites: 0, profitsInLieu: 0 } }),
        },
        ptax: {
            option: ['ptax', 'Professional tax was cut'],
            has: d => d.salary.professionalTax > 0,
            clear: d => ({ ...d, salary: { ...d.salary, professionalTax: 0 } }),
        },
        enps: {
            option: ['enps', 'My employer pays into NPS for me'],
            has: d => d.salary.employerNps > 0,
            clear: d => ({ ...d, salary: { ...d.salary, employerNps: 0 } }),
        },
    }),
    income: T({
        interest: {
            option: ['interest', 'Bank interest', 'Savings, fixed deposits, post office'],
            has: d => d.other.savingsInterest + d.other.depositInterest + d.other.refundInterest > 0,
            clear: d => ({ ...d, other: { ...d.other, savingsInterest: 0, depositInterest: 0, refundInterest: 0 } }),
        },
        dividends: {
            option: ['dividends', 'Dividends', 'From shares or mutual funds'],
            has: d => d.other.dividends.some(n => n > 0),
            clear: (d, b) => ({ ...d, other: { ...d.other, dividends: b.other.dividends } }),
        },
        house: {
            option: ['house', 'A house I own', 'With a home loan, or rented out'],
            has: d => d.house.type !== 'none',
            clear: (d, b) => ({ ...d, house: b.house }),
        },
        shares: {
            option: ['shares', 'Shares or equity funds sold after a year', 'Profit up to ₹1.25 lakh'],
            has: d => d.ltcg.sale > 0 || d.ltcg.cost > 0,
            clear: (d, b) => ({ ...d, ltcg: b.ltcg }),
        },
        pension: {
            option: ['pension', 'Family pension', 'Received after a family member passed away'],
            has: d => d.other.familyPension > 0,
            clear: d => ({ ...d, other: { ...d.other, familyPension: 0 } }),
        },
        more: {
            option: ['more', 'Something else'],
            has: d => d.other.anyOther > 0,
            clear: d => ({ ...d, other: { ...d.other, anyOther: 0 } }),
        },
    }),
    savings: T({
        invest: {
            option: ['invest', 'PF, PPF, ELSS, LIC', 'Also school fees and home loan principal'],
            has: d => d.deductions.investments.length > 0,
            clear: d => ({ ...d, deductions: { ...d.deductions, investments: [] } }),
        },
        health: {
            option: ['health', 'Health insurance or check-ups', 'For you, your family or parents'],
            has: ({ deductions: d }) => d.insurance.length > 0 || d.checkupSelf + d.checkupParents + d.medicalSelf + d.medicalParents > 0,
            clear: d => ({
                ...d, deductions: {
                    ...d.deductions, insurance: [], selfSenior: false, parentsSenior: false,
                    checkupSelf: 0, checkupParents: 0, medicalSelf: 0, medicalParents: 0,
                },
            }),
        },
        nps: {
            option: ['nps', 'My own NPS payments'],
            has: d => d.deductions.ownNps > 0,
            clear: d => ({ ...d, deductions: { ...d.deductions, ownNps: 0, pran: '' } }),
        },
        donate: {
            option: ['donate', 'Donations'],
            has: d => d.deductions.donations.length > 0,
            clear: d => ({ ...d, deductions: { ...d.deductions, donations: [] } }),
        },
    }),
    paid: T({
        jobTds: {
            option: ['jobTds', 'My employer cut tax from my salary'],
            has: d => d.taxes.salaryTds.length > 0,
            clear: d => ({ ...d, taxes: { ...d.taxes, salaryTds: [] } }),
        },
        bankTds: {
            option: ['bankTds', 'A bank or company cut tax', 'On interest or dividends'],
            has: d => d.taxes.otherTds.length > 0,
            clear: d => ({ ...d, taxes: { ...d.taxes, otherTds: [] } }),
        },
        selfPaid: {
            option: ['selfPaid', 'I paid some tax myself', 'Advance tax or self-assessment tax'],
            has: d => d.taxes.payments.length > 0,
            clear: d => ({ ...d, taxes: { ...d.taxes, payments: [] } }),
        },
    }),
};

export type TopicGroup = keyof typeof TOPICS;
const ALL: Record<string, Topic> = Object.assign({}, ...Object.values(TOPICS));

export const hasTopic = (d: ReturnData, id: string) => d.topics.includes(id) || ALL[id].has(d);

export const chosenTopics = (d: ReturnData, group: TopicGroup) => Object.keys(TOPICS[group]).filter(id => hasTopic(d, id));

export const toggleTopic = (d: ReturnData, id: string): ReturnData =>
    hasTopic(d, id)
        ? { ...ALL[id].clear(d, emptyReturnData()), topics: d.topics.filter(t => t !== id) }
        : { ...d, topics: [...d.topics, id] };

export const topicOptions = (group: TopicGroup): Option[] => Object.values(TOPICS[group] as Record<string, Topic>).map(t => t.option);
