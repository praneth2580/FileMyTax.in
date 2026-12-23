/** Codes from the department's ITR-1 schema for AY 2026-27. */
export const STATES: [string, string][] = [
    ['01', 'Andaman and Nicobar Islands'], ['02', 'Andhra Pradesh'], ['03', 'Arunachal Pradesh'], ['04', 'Assam'],
    ['05', 'Bihar'], ['06', 'Chandigarh'], ['33', 'Chhattisgarh'], ['07', 'Dadra and Nagar Haveli'], ['08', 'Daman and Diu'],
    ['09', 'Delhi'], ['10', 'Goa'], ['11', 'Gujarat'], ['12', 'Haryana'], ['13', 'Himachal Pradesh'],
    ['14', 'Jammu and Kashmir'], ['35', 'Jharkhand'], ['15', 'Karnataka'], ['16', 'Kerala'], ['37', 'Ladakh'],
    ['17', 'Lakshadweep'], ['18', 'Madhya Pradesh'], ['19', 'Maharashtra'], ['20', 'Manipur'], ['21', 'Meghalaya'],
    ['22', 'Mizoram'], ['23', 'Nagaland'], ['24', 'Odisha'], ['25', 'Puducherry'], ['26', 'Punjab'], ['27', 'Rajasthan'],
    ['28', 'Sikkim'], ['29', 'Tamil Nadu'], ['36', 'Telangana'], ['30', 'Tripura'], ['31', 'Uttar Pradesh'],
    ['34', 'Uttarakhand'], ['32', 'West Bengal'],
];

export const EMPLOYER_CATEGORIES: [string, string][] = [
    ['OTH', 'Private sector / others'], ['CGOV', 'Central Government'], ['SGOV', 'State Government'],
    ['PSU', 'Public sector undertaking'], ['PE', 'Pensioner - Central Government'], ['PESG', 'Pensioner - State Government'],
    ['PEPS', 'Pensioner - Public sector'], ['PEO', 'Pensioner - Others'],
];

export const TDS_SECTIONS: [string, string][] = [
    ['94A', '194A - Interest on deposits'], ['193', '193 - Interest on securities'], ['194', '194 - Dividends'],
];

export const ACCOUNT_TYPES: [string, string][] = [
    ['SB', 'Savings'], ['CA', 'Current'], ['CC', 'Cash credit'], ['OD', 'Overdraft'], ['OTH', 'Other'],
];

export const PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
export const TAN = /^(HYD|VPN|BBN|BPL|JBP|CHE|CMB|MRI|DEL|CAL|MRT|AHM|BRD|RKT|SRT|BLR|AGR|KNP|CHN|TVD|ALD|LKN|MUM|NGP|AMR|JLD|PTL|RTK|KLP|NSK|PNE|PTN|RCH|JDH|JPR|SHL)[A-Z][0-9]{5}[A-Z]$/;
export const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/;
export const PIN = /^[1-9][0-9]{5}$/;
export const MOBILE = /^[1-9][0-9]{9}$/;
export const EMAIL = /^[\w.-]+@[\w-]+(\.[\w-]+)+$/;
export const AADHAAR = /^[0-9]{12}$/;
export const BSR = /^[0-9]{3}[0-9A-Z]{4}$/;
/** Account numbers must contain a non-zero digit. */
export const ACCOUNT_NO = /^(?=.*[1-9])[A-Za-z0-9](?:[/-]?[A-Za-z0-9]){0,19}$/;
