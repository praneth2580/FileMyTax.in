/** Each entry is [upper limit of the band, rate inside the band]. */
export type Bands = [number, number][];

export interface RegimeRules {
    slabs: { regular: Bands; senior?: Bands; superSenior?: Bands };
    rebate: { incomeLimit: number; max: number; marginalRelief: boolean };
    /** Unlike slabs, the surcharge rate applies to the whole tax. */
    surcharge: Bands;
    standardDeduction: number;
    familyPensionMax: number;
    employerNpsRate: { government: number; other: number };
}

export interface YearRules {
    id: string;
    label: string;
    fyStart: string;
    fyEnd: string;
    dueDate: string;
    belatedDeadline: string;
    seniorBornOnOrBefore: string;
    superSeniorBornOnOrBefore: string;
    cessRate: number;
    new: RegimeRules;
    old: RegimeRules;
    limits: {
        professionalTax: number;
        selfOccupiedInterest: number;
        housePropertyLossSetOff: number;
        section80C: number;
        section80CCD1B: number;
        section80D: number;
        section80DSenior: number;
        preventiveCheckup: number;
        section80TTA: number;
        section80TTB: number;
        donationCash: number;
        ltcg112A: number;
        itr1TotalIncome: number;
    };
    lateFee: { smallIncomeLimit: number; small: number; regular: number };
    advanceTaxThreshold: number;
}
