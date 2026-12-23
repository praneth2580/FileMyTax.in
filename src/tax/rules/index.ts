import { ay2026_27 } from './ay2026_27';
import type { YearRules } from './types';

/** Newest first. To support another year, add its rules file here. */
export const YEARS: YearRules[] = [ay2026_27];

export const getRules = (id: string): YearRules => YEARS.find(y => y.id === id) ?? YEARS[0];

export type { YearRules } from './types';
