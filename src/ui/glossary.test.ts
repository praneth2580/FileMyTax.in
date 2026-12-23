import { expect, it } from 'vitest';
import { GLOSSARY, meaningsIn } from './glossary';

const titles = (text: string) => meaningsIn(text).map(m => m.names[0]);

it('finds whole words only, and the longest match', () => {
    expect(titles('PPF and ELSS')).toEqual(['PPF', 'ELSS']);
    expect(titles('80CCD(1B) your NPS')).toEqual(['80CCD(1B)', 'NPS']);
    expect(titles('Check Form 26AS for ITR-1')).toEqual(['Form 26AS', 'ITR-1']);
    expect(titles('the late filing fee (section 234F)')).toEqual(['234F']);
    expect(titles('A company day in a plain span')).toEqual([]);
});

it('has no word defined twice', () => {
    const names = GLOSSARY.flatMap(m => m.names.map(n => n.toLowerCase()));
    expect(new Set(names).size).toBe(names.length);
});
