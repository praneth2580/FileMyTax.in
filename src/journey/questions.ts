import { EMPLOYER_CATEGORIES } from '../filing/codes';
import { rupees } from '../filing/dates';
import { recommendForm } from '../filing/model';
import type { Issue } from '../filing/validation';
import * as B from './bodies';
import Regime from './Regime';
import { chosenTopics, hasTopic, TOPICS, type TopicGroup } from './topics';
import type { Ctx, Question, State } from './types';

const topic = (id: string) => ({ data }: State) => hasTopic(data, id);
const hasJob = ({ taxpayer, data }: State) => taxpayer.sources.includes('salary') || data.salary.salary > 0;
const onTime = ({ isLate }: State) => !isLate;
const both = (...tests: ((s: State) => boolean)[]) => (s: State) => tests.every(t => t(s));

const listTopics = (group: TopicGroup) => ({ data }: Ctx) => {
    const options = TOPICS[group] as Record<string, { option: [string, string, string?] }>;
    return chosenTopics(data, group).map(id => options[id].option[1]).join(', ') || 'None';
};
const count = (n: number, amount: number) => `${rupees(amount)}${n > 1 ? ` in ${n} entries` : ''}`;
const sum = <T>(rows: T[], pick: (r: T) => number) => rows.reduce((t, r) => t + pick(r), 0);

/** The whole conversation, in order. */
export const QUESTIONS: Question[] = [
    // You
    {
        id: 'form', chapter: 0, ask: ({ taxpayer }) => `You'll need ${recommendForm(taxpayer)} this year`, covers: ['form'],
        when: ({ taxpayer }) => recommendForm(taxpayer) !== 'ITR-1', Body: B.WrongForm,
    },
    {
        id: 'fit', chapter: 0, ask: () => 'Do any of these sound like you?', help: 'They decide whether the simplest form, ITR-1, will work for you.',
        Body: B.Fit, covers: ['eligible'], picks: true, said: ({ data }) => (data.eligible ? 'None apply' : 'Not confirmed'),
    },
    {
        id: 'contact', chapter: 0, ask: () => 'How can the tax department reach you?', help: 'They send your refund and verification updates here.',
        Body: B.Contact, covers: ['mobile', 'email'], said: ({ data: { contact: c } }) => [c.mobile, c.email].filter(Boolean).join(', '),
    },
    {
        id: 'address', chapter: 0, ask: () => 'Where do you live?', Body: B.Address, covers: ['flat', 'area', 'city', 'state', 'pin'],
        said: ({ data: { contact: c } }) => [c.flat, c.area, c.city, c.pin].filter(Boolean).join(', '),
    },
    {
        id: 'father', chapter: 0, ask: () => 'What is your father\'s name?', help: 'The return\'s declaration still asks for it.',
        Body: B.Father, covers: ['fatherName'], said: ({ data }) => data.contact.fatherName,
    },

    // Money in
    {
        id: 'employer', chapter: 1, ask: () => 'Who do you work for, or get your pension from?', when: hasJob, Body: B.Employer, covers: ['employerCategory'], picks: true,
        said: ({ data }) => EMPLOYER_CATEGORIES.find(([v]) => v === data.salary.employerCategory)?.[1] ?? '',
    },
    {
        id: 'salary', chapter: 1, ask: () => 'What did you earn from your job?', when: hasJob, Body: B.Salary,
        help: 'The full amount from April 2025 to March 2026, before anything was taken out.',
        where: 'In Form 16, Part B, look for "Salary as per provisions contained in section 17(1)". If you changed jobs, add the figures from each Form 16.',
        said: ({ data }) => rupees(data.salary.salary),
    },
    { id: 'job-more', chapter: 1, ask: () => 'Does any of this apply to your job?', help: 'Pick all that fit.', when: hasJob, Body: B.JobTopics, said: listTopics('job') },
    {
        id: 'rent', chapter: 1, ask: () => 'Tell me about your rent', when: both(hasJob, topic('rent')), Body: B.Rent, covers: ['basicAndDa', 'hraReceived'],
        where: 'HRA and basic salary are on your payslips. Use your rent receipts or agreement for the rent.',
        said: ({ data: { salary: s } }) => `${rupees(s.rentPaid)} rent, ${rupees(s.hraReceived)} HRA`,
    },
    {
        id: 'perks', chapter: 1, ask: () => 'What were your perks and payouts worth?', when: both(hasJob, topic('perks')), Body: B.Perks,
        said: ({ data: { salary: s } }) => rupees(s.perquisites + s.profitsInLieu),
    },
    {
        id: 'ptax', chapter: 1, ask: () => 'How much professional tax was cut?', when: both(hasJob, topic('ptax')), Body: B.ProfessionalTax,
        help: 'A small state tax, usually ₹200 a month.', said: ({ data }) => rupees(data.salary.professionalTax),
    },
    {
        id: 'enps', chapter: 1, ask: () => 'What did your employer put into your NPS?', when: both(hasJob, topic('enps')), Body: B.EmployerNps, covers: ['basicAndDa'],
        help: 'This lowers your tax in both regimes. It should already be part of the salary you entered.', said: ({ data }) => rupees(data.salary.employerNps),
    },
    {
        id: 'income', chapter: 1, ask: s => (hasJob(s) ? 'Did money come from anywhere else?' : 'Where did your money come from?'),
        help: 'Pick all that fit. Small amounts count, because banks report them.', Body: B.IncomeTopics, said: listTopics('income'),
        where: 'Your AIS on the income tax portal lists almost everything reported against your PAN.',
    },
    {
        id: 'interest', chapter: 1, ask: () => 'How much interest did you get?', when: topic('interest'), Body: B.Interest,
        where: 'Download the interest certificate from your bank\'s app, or check your AIS.',
        said: ({ data: { other: o } }) => rupees(o.savingsInterest + o.depositInterest + o.refundInterest),
    },
    {
        id: 'dividends', chapter: 1, ask: () => 'What dividends came in, and when?', when: topic('dividends'), Body: B.Dividends,
        help: 'The return asks for them by date.', said: ({ computation: c }) => rupees(c.dividends),
    },
    { id: 'house', chapter: 1, ask: () => 'How do you use your house?', when: topic('house'), Body: B.HouseUse, picks: true, said: ({ data }) => (data.house.type === 'let' ? 'Rented out' : data.house.type === 'self' ? 'I live in it' : '') },
    {
        id: 'house-rent', chapter: 1, ask: () => 'What rent did it earn?', when: ({ data }) => data.house.type === 'let', Body: B.HouseRent, covers: ['rent', 'houseAddress'],
        help: 'I\'ll take off 30% for repairs automatically.', said: ({ data }) => rupees(data.house.rent),
    },
    {
        id: 'loan', chapter: 1, ask: () => 'Is there a home loan on it?', when: ({ data }) => data.house.type !== 'none', Body: B.HomeLoan, covers: ['loans'],
        help: 'If not, just continue.', where: 'Your bank\'s interest certificate for 2025-26 has all of this.',
        said: ({ data }) => (data.house.loans.length ? `${rupees(sum(data.house.loans, l => l.interest))} interest` : 'No loan'),
    },
    {
        id: 'shares', chapter: 1, ask: () => 'How did your share sales go?', when: topic('shares'), Body: B.Shares, covers: ['ltcg'],
        help: 'Only listed shares and equity funds you held for more than a year.', where: 'Your broker or fund app has a "capital gains" or "tax P&L" report.',
        said: ({ computation: c }) => `${rupees(c.ltcg)} profit`,
    },
    {
        id: 'pension', chapter: 1, ask: () => 'How much family pension did you get?', when: topic('pension'), Body: B.Pension,
        help: 'I\'ll take off the standard one-third deduction for you.', said: ({ data }) => rupees(data.other.familyPension),
    },
    { id: 'other', chapter: 1, ask: () => 'How much was the rest?', when: topic('more'), Body: B.MoreIncome, said: ({ data }) => rupees(data.other.anyOther) },

    // Savings
    { id: 'no-savings', chapter: 2, ask: () => 'No savings to claim this time', when: ({ isLate }) => isLate, Body: B.NoSavings },
    {
        id: 'savings', chapter: 2, ask: () => 'Where did you put money aside?', help: 'These lower your tax only in the old regime. I\'ll compare both for you.',
        when: onTime, Body: B.SavingsTopics, said: listTopics('savings'),
    },
    {
        id: 'invest', chapter: 2, ask: () => 'What did you invest or pay for?', when: both(onTime, topic('invest')), Body: B.Investments, covers: ['investments'],
        help: 'PF, PPF, ELSS, life insurance, tuition fees, home loan principal.', said: ({ data: { deductions: d } }) => count(d.investments.length, sum(d.investments, i => i.amount)),
    },
    { id: 'health', chapter: 2, ask: () => 'What did you spend on health cover?', when: both(onTime, topic('health')), Body: B.Health, covers: ['insurance'], said: ({ both: b }) => `${rupees(b.old.deductions.s80D)} counts` },
    { id: 'nps', chapter: 2, ask: () => 'How much did you put into NPS yourself?', when: both(onTime, topic('nps')), Body: B.OwnNps, covers: ['pran'], said: ({ data }) => rupees(data.deductions.ownNps) },
    { id: 'donate', chapter: 2, ask: () => 'Who did you donate to?', when: both(onTime, topic('donate')), Body: B.Donations, covers: ['donations'], help: 'Keep the 80G receipt handy.', said: ({ data: { deductions: d } }) => count(d.donations.length, sum(d.donations, x => x.cash + x.other)) },

    // Tax paid
    {
        id: 'paid', chapter: 3, ask: () => 'Has any tax been paid already?', help: 'This is where refunds come from.', Body: B.PaidTopics, said: listTopics('paid'),
        where: 'Form 26AS on the income tax portal shows every rupee of tax paid in your name.',
    },
    {
        id: 'job-tds', chapter: 3, ask: () => 'How much did your employer cut?', when: topic('jobTds'), Body: B.SalaryTds, covers: ['salaryTds'],
        where: 'Form 16, Part A, has the total tax and your employer\'s TAN.', said: ({ data: { taxes: t } }) => count(t.salaryTds.length, sum(t.salaryTds, r => r.tds)),
    },
    {
        id: 'bank-tds', chapter: 3, ask: () => 'Who else cut tax, and how much?', when: topic('bankTds'), Body: B.OtherTds, covers: ['otherTds'],
        where: 'Form 16A from the bank, or Form 26AS.', said: ({ data: { taxes: t } }) => count(t.otherTds.length, sum(t.otherTds, r => r.tds)),
    },
    {
        id: 'self-paid', chapter: 3, ask: () => 'What did you pay yourself?', when: topic('selfPaid'), Body: B.SelfPaid, covers: ['payments'],
        where: 'The challan receipt has the BSR code, date and challan number.', said: ({ data: { taxes: t } }) => count(t.payments.length, sum(t.payments, r => r.amount)),
    },

    // Your choice
    {
        id: 'regime', chapter: 4, ask: ({ isLate }) => (isLate ? 'You\'ll be on the new regime' : 'Which way would you like to be taxed?'),
        help: 'Tax before any late fee or interest. Tap one to choose it.', Body: Regime, picks: true, said: ({ regime }) => (regime === 'old' ? 'Old regime' : 'New regime'),
    },
];

export const visibleQuestions = (s: State) => QUESTIONS.filter(q => !q.when || q.when(s));

/** The question to open to fix a problem. */
export const questionFor = (issue: Issue): string =>
    issue.field === 'income' ? 'income' : QUESTIONS.find(q => q.covers?.includes(issue.field))?.id ?? 'check';

/** How complete each chapter is, 0 to 1. The last one is the declaration. */
export const chapterProgress = (s: State, done: string[]): number[] => {
    const visible = visibleQuestions(s);
    const parts = [0, 1, 2, 3, 4].map(chapter => {
        const own = visible.filter(q => q.chapter === chapter);
        return own.filter(q => done.includes(q.id)).length / own.length;
    });
    return [...parts, s.data.declared ? 1 : 0];
};

export const nextQuestion = (s: State, done: string[]) => visibleQuestions(s).find(q => !done.includes(q.id));
