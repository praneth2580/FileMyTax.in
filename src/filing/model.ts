export type Regime = 'old' | 'new';
export type FilingStatus = 'Draft' | 'Filed' | 'Verified' | 'Processed' | 'Refund Issued';
export type IncomeSource = 'salary' | 'other' | 'smallLtcg' | 'houses' | 'capitalGains' | 'presumptive' | 'business';
export type ItrForm = 'ITR-1' | 'ITR-2' | 'ITR-3' | 'ITR-4';

export interface Taxpayer {
    id: string;
    firstName: string;
    middleName: string;
    lastName: string;
    pan: string;
    dob: string;
    residentialStatus: 'RES' | 'NRI' | 'RNOR';
    sources: IncomeSource[];
}

export interface Loan { lender: string; accountNo: string; date: string; amount: number; outstanding: number; interest: number }
export interface Investment { description: string; reference: string; amount: number }
export interface Insurance { who: 'self' | 'parents'; insurer: string; policyNo: string; amount: number }
export interface Donation {
    name: string; pan: string; address: string; city: string; state: string; pin: string;
    rate: '100' | '50'; cash: number; other: number; transactionRef: string; ifsc: string;
}
export interface SalaryTds { tan: string; name: string; income: number; tds: number }
export interface OtherTds extends SalaryTds { section: string }
export interface TaxPayment { bsr: string; date: string; challan: string; amount: number }

export interface ReturnData {
    /** Optional subjects the user said apply to them. See journey/topics.ts. */
    topics: string[];
    eligible: boolean;
    contact: {
        flat: string; area: string; city: string; state: string; pin: string;
        email: string; mobile: string; fatherName: string;
    };
    salary: {
        employerCategory: string; salary: number; perquisites: number; profitsInLieu: number;
        basicAndDa: number; hraReceived: number; rentPaid: number; metro: boolean;
        professionalTax: number; employerNps: number;
    };
    house: {
        type: 'none' | 'self' | 'let'; rent: number; municipalTax: number;
        flat: string; city: string; state: string; pin: string; loans: Loan[];
    };
    other: {
        savingsInterest: number; depositInterest: number; refundInterest: number;
        familyPension: number; anyOther: number; dividends: number[];
    };
    ltcg: { sale: number; cost: number };
    deductions: {
        investments: Investment[]; ownNps: number; pran: string;
        insurance: Insurance[]; selfSenior: boolean; parentsSenior: boolean;
        checkupSelf: number; checkupParents: number; medicalSelf: number; medicalParents: number;
        donations: Donation[];
    };
    taxes: { salaryTds: SalaryTds[]; otherTds: OtherTds[]; payments: TaxPayment[] };
    regime: Regime;
    declared: boolean;
}

export interface DocFile { id: string; name: string; category: string; addedOn: string }

export interface TaxReturn {
    data: ReturnData;
    /** Ids of the questions the user has answered or passed. */
    done: string[];
    status: FilingStatus;
    /** Set once the user marks the return as filed; freezes date-based fees. A draft that has it is a correction. */
    filedOn: string | null;
    updatedAt: string | null;
    documents: DocFile[];
}

export const emptyReturnData = (): ReturnData => ({
    topics: [],
    eligible: false,
    contact: { flat: '', area: '', city: '', state: '', pin: '', email: '', mobile: '', fatherName: '' },
    salary: {
        employerCategory: '', salary: 0, perquisites: 0, profitsInLieu: 0, basicAndDa: 0,
        hraReceived: 0, rentPaid: 0, metro: false, professionalTax: 0, employerNps: 0,
    },
    house: { type: 'none', rent: 0, municipalTax: 0, flat: '', city: '', state: '', pin: '', loans: [] },
    other: { savingsInterest: 0, depositInterest: 0, refundInterest: 0, familyPension: 0, anyOther: 0, dividends: [0, 0, 0, 0, 0] },
    ltcg: { sale: 0, cost: 0 },
    deductions: {
        investments: [], ownNps: 0, pran: '', insurance: [], selfSenior: false, parentsSenior: false,
        checkupSelf: 0, checkupParents: 0, medicalSelf: 0, medicalParents: 0, donations: [],
    },
    taxes: { salaryTds: [], otherTds: [], payments: [] },
    regime: 'new',
    declared: false,
});

export const emptyReturn = (): TaxReturn => ({
    data: emptyReturnData(), done: [], status: 'Draft', filedOn: null, updatedAt: null, documents: [],
});

export const fullName = (t: Taxpayer) => [t.firstName, t.middleName, t.lastName].filter(Boolean).join(' ');

export const maskPan = (pan: string) => `${pan.slice(0, 2)}XXXXXX${pan.slice(-2)}`;

/** Suggests a form from the profile. Only ITR-1 can be completed in the app so far. */
export const recommendForm = (t: Pick<Taxpayer, 'sources' | 'residentialStatus'>): ItrForm => {
    const has = (s: IncomeSource) => t.sources.includes(s);
    if (has('business')) return 'ITR-3';
    const needsDetailed = has('capitalGains') || has('houses') || t.residentialStatus !== 'RES';
    if (has('presumptive')) return needsDetailed ? 'ITR-3' : 'ITR-4';
    return needsDetailed ? 'ITR-2' : 'ITR-1';
};
