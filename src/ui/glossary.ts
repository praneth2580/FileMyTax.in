export interface Meaning {
    /** How the word is spelled in the app. The first one is the title. */
    names: string[];
    /** The full form, when the word is an abbreviation. */
    full?: string;
    means: string;
}

/** Plain meanings. Any text passed through <Explain> links these words by itself. */
export const GLOSSARY: Meaning[] = [
    // Salary
    { names: ['CTC', 'LPA'], full: 'Cost to company', means: 'Everything your employer spends on you in a year. It often includes their PF payment, gratuity and insurance, so it\'s usually more than the salary you\'re taxed on.' },
    { names: ['Gross salary'], means: 'Your pay before tax and PF are cut. It leaves out what your employer puts into PF or sets aside for gratuity.' },
    { names: ['Basic salary', 'Basic + DA'], means: 'The fixed core of your pay, before allowances. It\'s the first line on most payslips.' },
    { names: ['DA'], full: 'Dearness allowance', means: 'Extra pay to keep up with prices, mostly in government jobs. If your payslip doesn\'t show it, count it as zero.' },
    { names: ['HRA'], full: 'House rent allowance', means: 'The part of your salary meant for rent. Some of it can be tax free in the old regime if you really pay rent.' },
    { names: ['Gratuity'], means: 'A thank-you payment from your employer, usually after five years of service. You don\'t count it until you\'re paid it.' },
    { names: ['Perks', 'Perquisites'], means: 'Benefits other than cash, such as a company car or house. The tax department puts a value on them.' },
    { names: ['Professional tax'], means: 'A small tax some states take from your salary, at most ₹2,500 a year.' },
    { names: ['Standard deduction'], means: 'A flat amount taken off everyone\'s salary or pension before tax. You don\'t need any proof, and I apply it for you.' },
    { names: ['Form 16'], means: 'A certificate from your employer showing your salary and the tax cut from it. It usually comes in June.' },
    { names: ['Form 16A'], means: 'Like Form 16, but from a bank or company that cut tax on interest or other income.' },
    // Paying and filing
    { names: ['ITR'], full: 'Income tax return', means: 'The form that tells the tax department what you earned and what tax you paid.' },
    { names: ['ITR-1'], means: 'The simplest return, also called Sahaj. It suits residents with a salary or pension, up to one house and interest, and income up to ₹50 lakh.' },
    { names: ['ITR-U', 'Updated return'], means: 'A way to file or correct a return after the last date has passed. It costs extra tax and can\'t be used to claim a refund.' },
    { names: ['AY', 'Assessment year'], full: 'Assessment year', means: 'The year you file in. It comes right after the year you earned the money, so April 2025 to March 2026 is AY 2026-27.' },
    { names: ['FY', 'Financial year'], full: 'Financial year', means: 'The year you earned the money, from 1 April to 31 March.' },
    { names: ['PAN'], full: 'Permanent account number', means: 'Your 10-character tax ID, such as ABCPE1234F.' },
    { names: ['TAN'], full: 'Tax deduction account number', means: 'The ID of whoever cut tax from your money, such as your employer or bank. It\'s on Form 16.' },
    { names: ['TDS', 'Tax cut at source'], full: 'Tax deducted at source', means: 'Tax your employer or bank takes out and pays to the government in your name. It counts towards your bill, and any extra comes back to you.' },
    { names: ['Form 26AS', '26AS'], means: 'The government\'s record of tax already paid in your name. You can see it on the income tax portal.' },
    { names: ['AIS'], full: 'Annual information statement', means: 'A list of income and big transactions that banks and companies reported about you. You can see it on the income tax portal.' },
    { names: ['Advance tax'], means: 'Tax you pay in parts during the year. It\'s needed when you\'ll owe ₹10,000 or more after TDS.' },
    { names: ['Self-assessment tax'], means: 'Whatever tax is still left, which you pay yourself just before filing.' },
    { names: ['Challan', 'Challan number'], means: 'The receipt for a tax payment, with its own number.' },
    { names: ['BSR code'], means: 'A 7-digit code for the bank branch that took your tax payment. It\'s printed on the challan.' },
    { names: ['IFSC'], means: 'The 11-character code for your bank branch, printed on cheques and shown in your bank app.' },
    { names: ['Aadhaar OTP'], means: 'A one-time code sent to the mobile number linked to your Aadhaar.' },
    // How the tax is worked out
    { names: ['New regime'], means: 'The default way to be taxed. The rates are lower, but most deductions don\'t count.' },
    { names: ['Old regime'], means: 'The older way to be taxed. The rates are higher, but rent, PF, insurance and similar claims bring your tax down. You must file on time to choose it.' },
    { names: ['Regime'], means: 'One of two sets of tax rules, new or old. You\'re taxed under one of them, and I compare both.' },
    { names: ['Deductions', 'Deduction'], means: 'Amounts the law lets you take off your income before tax is worked out.' },
    { names: ['Gross total income'], means: 'All your income added up, before deductions.' },
    { names: ['Taxable income', 'Taxable salary', 'Taxed on'], means: 'What\'s left after deductions. Your tax is worked out on this amount.' },
    { names: ['Slab rates', 'Slab'], means: 'Income is taxed in layers, and each layer has its own rate. A higher rate only applies to the part inside that layer.' },
    { names: ['Rebate', '87A'], means: 'A discount that brings the tax down to zero when your income is below a limit.' },
    { names: ['Cess'], means: 'An extra 4% on top of your tax, for health and education.' },
    { names: ['Surcharge'], means: 'Extra tax for people earning more than ₹50 lakh.' },
    { names: ['234F', 'Late filing fee', 'Late fee'], means: 'A government fee for filing after the due date. It\'s ₹1,000 if your taxable income is up to ₹5 lakh and ₹5,000 above that, even when your tax is zero. It\'s the same wherever you file.' },
    { names: ['234A'], means: 'Interest for each month your return is late, charged on tax you still owe.' },
    { names: ['234B'], means: 'Interest charged when you paid too little advance tax by 31 March.' },
    { names: ['234C'], means: 'Interest charged when an advance tax instalment was late or too small.' },
    // Savings
    { names: ['PF', 'EPF'], full: 'Provident fund', means: 'Retirement savings cut from your salary each month. Your employer usually adds the same amount.' },
    { names: ['PPF'], full: 'Public provident fund', means: 'A 15-year government savings account that you open yourself at a bank or post office.' },
    { names: ['ELSS'], full: 'Equity-linked savings scheme', means: 'A mutual fund that counts under 80C and is locked in for three years.' },
    { names: ['LIC'], full: 'Life Insurance Corporation', means: 'India\'s largest life insurer. Premiums for any life insurer can count here.' },
    { names: ['NPS'], full: 'National Pension System', means: 'A government-backed pension account. Money your employer puts in lowers tax in both regimes.' },
    { names: ['PRAN'], full: 'Permanent retirement account number', means: 'Your 12-digit NPS account number.' },
    { names: ['80C'], means: 'Lets you take up to ₹1.5 lakh off your income for PF, PPF, ELSS, life insurance, school fees and home loan principal. Old regime only.' },
    { names: ['80CCD(1B)'], means: 'Lets you take off up to ₹50,000 more for money you put into NPS yourself. Old regime only.' },
    { names: ['80CCD(2)'], means: 'Lets you take off what your employer puts into your NPS, up to a share of your basic salary. Works in both regimes.' },
    { names: ['80D'], means: 'Lets you take off health insurance and check-up costs, up to a limit. Old regime only.' },
    { names: ['80G'], means: 'Lets you take off half or all of what you gave to approved charities. Old regime only.' },
    { names: ['80TTA'], means: 'Makes up to ₹10,000 of savings account interest tax free if you\'re under 60. Old regime only.' },
    { names: ['80TTB'], means: 'Makes up to ₹50,000 of bank interest tax free if you\'re 60 or older. Old regime only.' },
    { names: ['Home loan principal'], means: 'The part of your EMI that pays back the loan itself. The rest is interest.' },
    { names: ['Form 121'], means: 'A form you give your bank to say you won\'t owe any tax this year, so it shouldn\'t cut TDS from your interest. It replaced Forms 15G and 15H.' },
    { names: ['Food card'], means: 'A prepaid card from your employer for food. Up to a limit per meal, that money isn\'t taxed.' },
    { names: ['FD'], full: 'Fixed deposit', means: 'Money you lock in a bank for a set time to earn interest.' },
    { names: ['EMI'], full: 'Equated monthly instalment', means: 'The fixed amount you pay on a loan each month. Part is interest and part pays back the loan.' },
    { names: ['Certified disability'], means: 'A disability of 40% or more, with a certificate from a government hospital or medical board. It can lower tax in the old regime.' },
    // Other income
    { names: ['Dividends', 'Dividend'], means: 'A share of profit that a company or mutual fund pays you.' },
    { names: ['Family pension'], means: 'A pension paid to the family after an employee has died.' },
    { names: ['Municipal tax'], means: 'The yearly property tax you pay the city for your house.' },
    { names: ['ESOPs'], full: 'Employee stock options', means: 'Shares in the company, offered to its employees.' },
    { names: ['Unlisted company'], means: 'A company whose shares aren\'t traded on a stock exchange.' },
    { names: ['194N'], means: 'The rule for tax cut when you withdraw a very large amount of cash.' },
    { names: ['Presumptive tax', '44ADA', '44AD', '44AE'], means: 'A simpler way to tax small businesses and freelancers. You pay on a fixed share of what you received and don\'t need full accounts.' },
    { names: ['F&O'], full: 'Futures and options', means: 'A kind of share market trading that the tax department treats as a business.' },
    { names: ['Resident but not ordinarily resident'], means: 'A middle status for people who have recently come back after years abroad.' },
];

const byName = new Map(GLOSSARY.flatMap(m => m.names.map(n => [n.toLowerCase(), m] as const)));
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Longest first, so "Form 26AS" wins over "26AS" and "PPF" is never read as "PF".
const pattern = new RegExp(`(?<![\\w-])(${[...byName.keys()].sort((a, b) => b.length - a.length).map(escape).join('|')})(?![\\w])`, 'gi');

/** Splits text into plain strings and known words. Each word is marked only the first time. */
export const findMeanings = (text: string): (string | { word: string; meaning: Meaning })[] => {
    const seen = new Set<Meaning>();
    return text.split(pattern).map((part, i) => {
        const meaning = i % 2 ? byName.get(part.toLowerCase()) : undefined;
        if (!meaning || seen.has(meaning)) return part;
        seen.add(meaning);
        return { word: part, meaning };
    });
};

export const meaningsIn = (text: string): Meaning[] => findMeanings(text).flatMap(p => (typeof p === 'string' ? [] : [p.meaning]));
