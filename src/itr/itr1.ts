import type { Computation } from '../tax/compute';
import { eligibleDonations, healthDeduction } from '../tax/compute';
import type { YearRules } from '../tax/rules';
import { fullName, type Donation, type ReturnData, type Taxpayer } from '../filing/model';

/** Asked for at export time and never saved. */
export interface PrivateDetails {
    aadhaar: string;
    bankName: string;
    ifsc: string;
    accountNo: string;
    accountType: string;
}

interface Args {
    taxpayer: Taxpayer;
    data: ReturnData;
    c: Computation;
    rules: YearRules;
    filedOn: string;
    priv: PrivateDetails;
    /** Issued by the department to registered software providers. Without it the file is a draft. */
    softwareId?: string;
}

const INDIA = '91';
const sum = <T>(rows: T[], pick: (r: T) => number) => rows.reduce((t, r) => t + pick(r), 0);
const when = <T>(ok: boolean, value: T) => (ok ? value : undefined);

const donationBlock = (rows: { d: Donation; eligible: number }[]) => rows.map(({ d, eligible }) => ({
    DoneeWithPanName: d.name,
    DoneePAN: d.pan,
    AddressDetail: { AddrDetail: d.address, CityOrTownOrDistrict: d.city, StateCode: d.state, PinCode: Number(d.pin) },
    DonationAmtCash: d.cash,
    DonationAmtOtherMode: d.other,
    TransactionRefNum: d.transactionRef || undefined,
    IFSCCode: d.ifsc || undefined,
    DonationAmt: d.cash + d.other,
    EligibleDonationAmt: eligible,
}));

/** Builds the ITR-1 file in the department's AY 2026-27 schema (Main V1.1). */
export const buildItr1 = ({ taxpayer: t, data, c, rules, filedOn, priv, softwareId }: Args) => {
    const { contact, salary: s, house, other: o, deductions: d, taxes } = data;
    const isOld = c.regime === 'old';
    const ded = c.deductions;
    const health = healthDeduction(d, rules);
    const hasHra = c.hraExemption > 0;
    const investments = sum(d.investments, i => i.amount);

    const loans = house.loans.filter(l => l.interest > 0);
    const reportsLoans = c.house.interest > 0 && loans.length > 0;
    const ownHouse = house.type === 'self';

    const eligible = eligibleDonations(d.donations, rules.limits.donationCash);
    const donations = d.donations.map((row, i) => ({ d: row, eligible: eligible[i] }));
    const at100 = donations.filter(x => x.d.rate === '100');
    const at50 = donations.filter(x => x.d.rate === '50');
    const cash = (rows: typeof donations) => sum(rows, x => x.d.cash);
    const nonCash = (rows: typeof donations) => sum(rows, x => x.d.other);
    const counted = (rows: typeof donations) => sum(rows, x => x.eligible);

    const otherRows = [
        ['SAV', o.savingsInterest], ['IFD', o.depositInterest], ['TAX', o.refundInterest],
        ['FAP', o.familyPension], ['DIV', c.dividends], ['OTH', o.anyOther],
    ] as [string, number][];
    const [upto15Of6, upto15Of9, upto15Of12, upto15Of3, upto31Of3] = o.dividends;

    const deductionBlock = (v: typeof ded, total: number) => ({
        Section80C: v.s80C, Section80CCC: 0, Section80CCDEmployeeOrSE: 0, Section80CCD1B: v.s80CCD1B,
        Section80CCDEmployer: v.s80CCD2, Section80D: v.s80D, Section80DD: 0, Section80DDB: 0, Section80E: 0,
        Section80EE: 0, Section80EEA: 0, Section80EEB: 0, Section80G: v.s80G, Section80GG: 0, Section80GGA: 0,
        Section80GGC: 0, Section80U: 0, Section80TTA: v.s80TTA, Section80TTB: v.s80TTB, AnyOthSec80CCH: 0,
        TotalChapVIADeductions: total,
    });
    // What the user claimed, before limits.
    const claimed = {
        ...ded,
        s80C: isOld ? investments : 0,
        s80CCD1B: isOld ? d.ownNps : 0,
        s80CCD2: ded.s80CCD2 > 0 ? s.employerNps : 0,
    };

    const insuranceDetails = (who: 'self' | 'parents') => {
        const rows = d.insurance.filter(i => i.who === who);
        return when(rows.length > 0, {
            Sch80DInsDtls: rows.map(i => ({ InsurerName: i.insurer, PolicyNo: i.policyNo, HealthInsAmt: i.amount })),
            TotalPayments: sum(rows, i => i.amount),
        });
    };

    return {
        ITR: {
            ITR1: {
                CreationInfo: {
                    SWVersionNo: '1.0',
                    SWCreatedBy: softwareId,
                    JSONCreatedBy: softwareId,
                    JSONCreationDate: filedOn,
                    IntermediaryCity: 'Delhi',
                    Digest: '-',
                },
                Form_ITR1: {
                    FormName: 'ITR-1',
                    Description: 'Resident individuals: salary, one house property, other sources',
                    AssessmentYear: rules.id.slice(0, 4),
                    SchemaVer: 'Ver1.0',
                    FormVer: 'Ver1.0',
                },
                PersonalInfo: {
                    AssesseeName: {
                        FirstName: t.firstName || undefined,
                        MiddleName: t.middleName || undefined,
                        SurNameOrOrgName: t.lastName,
                    },
                    PAN: t.pan,
                    Address: {
                        ResidenceNo: contact.flat,
                        LocalityOrArea: contact.area,
                        CityOrTownOrDistrict: contact.city,
                        StateCode: contact.state,
                        CountryCode: INDIA,
                        PinCode: Number(contact.pin),
                        CountryCodeMobile: Number(INDIA),
                        MobileNo: Number(contact.mobile),
                        EmailAddress: contact.email,
                    },
                    SecondaryAdd: 'Y', // secondary address is the same as the primary one
                    DOB: t.dob,
                    EmployerCategory: c.grossSalary > 0 ? s.employerCategory : 'NA',
                    AadhaarCardNo: priv.aadhaar || undefined,
                },
                FilingStatus: {
                    ReturnFileSec: filedOn > rules.dueDate ? 12 : 11,
                    OptOutNewTaxRegime: isOld ? 'Y' : 'N',
                    AsseseeRepFlg: 'N',
                    ItrFilingDueDate: rules.dueDate,
                },
                ITR1_IncomeDeductions: {
                    GrossSalary: c.grossSalary,
                    Salary: s.salary,
                    PerquisitesValue: s.perquisites,
                    ProfitsInSalary: s.profitsInLieu,
                    AllwncExemptUs10: {
                        AllwncExemptUs10Dtls: when(hasHra, [{ SalNatureDesc: '10(13A)', SalOthAmount: c.hraExemption }]),
                        TotalAllwncExemptUs10: c.hraExemption,
                    },
                    NetSalary: c.netSalary,
                    DeductionUs16: c.standardDeduction + c.professionalTax,
                    DeductionUs16ia: c.standardDeduction,
                    EntertainmentAlw16ii: 0,
                    ProfessionalTaxUs16iii: c.professionalTax,
                    IncomeFromSal: c.salaryIncome,
                    PropertyDetails: when(house.type !== 'none', [{
                        HPSNo: 1,
                        AddressDetailWithZipCode: {
                            AddrDetail: ownHouse ? contact.flat : house.flat,
                            CityOrTownOrDistrict: ownHouse ? contact.city : house.city,
                            StateCode: ownHouse ? contact.state : house.state,
                            CountryCode: INDIA,
                            PinCode: Number(ownHouse ? contact.pin : house.pin),
                        },
                        PropertyOwner: 'SE',
                        PropCoOwnedFlg: 'NO',
                        AsseseeShareProperty: 100,
                        ifLetOut: ownHouse ? 'S' : 'L',
                        Rentdetails: {
                            AnnualLetableValue: ownHouse ? 0 : house.rent,
                            RentNotRealized: 0,
                            LocalTaxes: ownHouse ? 0 : house.municipalTax,
                            TotalUnrealizedAndTax: ownHouse ? 0 : house.municipalTax,
                            BalanceALV: c.house.netAnnualValue,
                            AnnualOfPropOwned: c.house.netAnnualValue,
                            ThirtyPercentOfBalance: c.house.repairs,
                            IntOnBorwCap: c.house.interest,
                            Section24B: when(reportsLoans, {
                                Section24BDtls: loans.map(l => ({
                                    LoanTknFrom: 'B',
                                    BankOrInstnName: l.lender,
                                    LoanAccNoOfBankOrInstnRefNo: l.accountNo,
                                    DateofLoan: l.date,
                                    TotalLoanAmt: l.amount,
                                    LoanOutstndngAmt: l.outstanding,
                                    InterestUs24B: l.interest,
                                })),
                                TotalInterestUs24B: sum(loans, l => l.interest),
                            }),
                            TotalDeduct: c.house.repairs + c.house.interest,
                            ArrearsUnrealizedRentRcvd: 0,
                            IncomeOfHP: c.house.income,
                        },
                    }]),
                    TotalIncomeChargeableUnHP: c.house.income,
                    IncomeOthSrc: c.otherIncome,
                    OthersInc: {
                        OthersIncDtlsOthSrc: otherRows.filter(([, amount]) => amount > 0).map(([code, amount]) => ({
                            OthSrcNatureDesc: code,
                            OthSrcOthNatOfInc: when(code === 'OTH', 'Other income'),
                            OthSrcOthAmount: amount,
                            DividendInc: when(code === 'DIV', {
                                DateRange: {
                                    Upto15Of6: upto15Of6, Upto15Of9: upto15Of9, Up16Of9To15Of12: upto15Of12,
                                    Up16Of12To15Of3: upto15Of3, Up16Of3To31Of3: upto31Of3,
                                },
                            }),
                        })),
                    },
                    DeductionUs57iia: c.familyPensionDeduction,
                    GrossTotIncome: c.grossTotalIncome,
                    GrossTotIncomeIncLTCG112A: c.grossTotalIncome + c.ltcg,
                    UsrDeductUndChapVIA: {
                        ...deductionBlock(claimed, sum(Object.values(claimed), n => n)),
                        PRANDtls: when(ded.s80CCD1B > 0, [{ PRANNum: d.pran }]),
                    },
                    DeductUndChapVIA: deductionBlock(ded, c.totalDeductions),
                    TotalIncome: c.taxableIncome,
                },
                ITR1_TaxComputation: {
                    TotalTaxPayable: c.slabTax,
                    Rebate87A: c.rebate,
                    TaxPayableOnRebate: c.slabTax - c.rebate,
                    EducationCess: c.cess,
                    GrossTaxLiability: c.taxLiability,
                    Section89: 0,
                    NetTaxLiability: c.taxLiability,
                    TotalIntrstPay: c.totalPayable - c.taxLiability,
                    IntrstPay: {
                        IntrstPayUs234A: c.interest.s234A,
                        IntrstPayUs234B: c.interest.s234B,
                        IntrstPayUs234C: c.interest.s234C,
                        LateFilingFee234F: c.lateFee,
                    },
                    TotTaxPlusIntrstPay: c.totalPayable,
                },
                TaxPaid: {
                    TaxesPaid: {
                        AdvanceTax: c.advanceTax, TDS: c.tds, TCS: 0,
                        SelfAssessmentTax: c.selfAssessmentTax, TotalTaxesPaid: c.taxesPaid,
                    },
                    BalTaxPayable: Math.max(0, c.balance),
                },
                Refund: {
                    RefundDue: Math.max(0, -c.balance),
                    BankAccountDtls: {
                        AddtnlBankDetails: [{
                            IFSCCode: priv.ifsc, BankName: priv.bankName, BankAccountNo: priv.accountNo,
                            AccountType: priv.accountType, UseForRefund: 'true',
                        }],
                    },
                },
                Schedule80G: when(isOld && donations.length > 0, {
                    Don100Percent: when(at100.length > 0, {
                        DoneeWithPan: donationBlock(at100),
                        TotDon100PercentCash: cash(at100),
                        TotDon100PercentOtherMode: nonCash(at100),
                        TotDon100Percent: cash(at100) + nonCash(at100),
                        TotEligibleDon100Percent: counted(at100),
                    }),
                    Don50PercentNoApprReqd: when(at50.length > 0, {
                        DoneeWithPan: donationBlock(at50),
                        TotDon50PercentNoApprReqdCash: cash(at50),
                        TotDon50PercentNoApprReqdOtherMode: nonCash(at50),
                        TotDon50PercentNoApprReqd: cash(at50) + nonCash(at50),
                        TotEligibleDon50Percent: counted(at50),
                    }),
                    TotalDonationsUs80GCash: cash(donations),
                    TotalDonationsUs80GOtherMode: nonCash(donations),
                    TotalDonationsUs80G: cash(donations) + nonCash(donations),
                    TotalEligibleDonationsUs80G: counted(donations),
                }),
                Schedule80D: when(ded.s80D > 0, {
                    Sec80DSelfFamSrCtznHealth: {
                        SeniorCitizenFlag: health.self === 0 ? 'S' : d.selfSenior ? 'Y' : 'N',
                        ...(health.self === 0 ? {} : d.selfSenior ? {
                            SelfAndFamilySeniorCitizen: health.self,
                            HlthInsPremSlfFamSrCtzn: health.premiumSelf,
                            Sec80DSelfFamSrCtznHIDtls: insuranceDetails('self'),
                            PrevHlthChckUpSlfFamSrCtzn: health.checkupSelf,
                            MedicalExpSlfFamSrCtzn: d.medicalSelf,
                        } : {
                            SelfAndFamily: health.self,
                            HealthInsPremSlfFam: health.premiumSelf,
                            Sec80DSelfFamHIDtls: insuranceDetails('self'),
                            PrevHlthChckUpSlfFam: health.checkupSelf,
                        }),
                        ParentsSeniorCitizenFlag: health.parents === 0 ? 'P' : d.parentsSenior ? 'Y' : 'N',
                        ...(health.parents === 0 ? {} : d.parentsSenior ? {
                            ParentsSeniorCitizen: health.parents,
                            HlthInsPremParentsSrCtzn: health.premiumParents,
                            Sec80DParentsSrCtznHIDtls: insuranceDetails('parents'),
                            PrevHlthChckUpParentsSrCtzn: health.checkupParents,
                            MedicalExpParentsSrCtzn: d.medicalParents,
                        } : {
                            Parents: health.parents,
                            HlthInsPremParents: health.premiumParents,
                            Sec80DParentsHIDtls: insuranceDetails('parents'),
                            PrevHlthChckUpParents: health.checkupParents,
                        }),
                        EligibleAmountOfDedn: ded.s80D,
                    },
                }),
                Schedule80C: when(ded.s80C > 0, {
                    Schedule80CDtls: d.investments.map(i => ({ Amount: i.amount, IdentificationNo: i.reference })),
                    TotalAmt: investments,
                }),
                ScheduleEA10_13A: when(hasHra, {
                    Placeofwork: s.metro ? '1' : '2',
                    ActlHRARecv: s.hraReceived,
                    ActlRentPaid: s.rentPaid,
                    DtlsSalUsSec171: s.salary,
                    BasicSalary: s.basicAndDa,
                    DearnessAllwnc: 0,
                    ActlRentPaid10Per: Math.round(Math.max(0, s.rentPaid - s.basicAndDa * 0.1)),
                    Sal40Or50Per: Math.round(s.basicAndDa * (s.metro ? 0.5 : 0.4)),
                    EligbleExmpAllwncUs13A: c.hraExemption,
                }),
                TDSonSalaries: {
                    TDSonSalary: when(taxes.salaryTds.length > 0, taxes.salaryTds.map(r => ({
                        EmployerOrDeductorOrCollectDetl: { TAN: r.tan, EmployerOrDeductorOrCollecterName: r.name },
                        IncChrgSal: r.income,
                        TotalTDSSal: r.tds,
                    }))),
                    TotalTDSonSalaries: sum(taxes.salaryTds, r => r.tds),
                },
                TDSonOthThanSals: {
                    TDSonOthThanSal: when(taxes.otherTds.length > 0, taxes.otherTds.map(r => ({
                        EmployerOrDeductorOrCollectDetl: { TAN: r.tan, EmployerOrDeductorOrCollecterName: r.name },
                        TDSSection: r.section,
                        AmtForTaxDeduct: r.income,
                        DeductedYr: rules.fyStart.slice(0, 4),
                        TotTDSOnAmtPaid: r.tds,
                        ClaimOutOfTotTDSOnAmtPaid: r.tds,
                    }))),
                    TotalTDSonOthThanSals: sum(taxes.otherTds, r => r.tds),
                },
                TaxPayments: when(taxes.payments.length > 0, {
                    TaxPayment: taxes.payments.map(p => ({
                        BSRCode: p.bsr, DateDep: p.date, SrlNoOfChaln: Number(p.challan), Amt: p.amount,
                    })),
                    TotalTaxPayments: sum(taxes.payments, p => p.amount),
                }),
                LTCG112A: when(c.ltcg > 0, {
                    TotSaleCnsdrn: data.ltcg.sale, TotCstAcqisn: data.ltcg.cost, LongCap112A: c.ltcg,
                }),
                Verification: {
                    Declaration: { AssesseeVerName: fullName(t), FatherName: contact.fatherName, AssesseeVerPAN: t.pan },
                    Capacity: 'S',
                    Place: contact.city,
                },
            },
        },
    };
};
