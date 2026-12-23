import type { ComponentType } from 'react';
import type { useActiveReturn } from '../filing/useActiveReturn';
import type { ReturnData, Taxpayer } from '../filing/model';

type Section = 'contact' | 'salary' | 'house' | 'other' | 'ltcg' | 'deductions' | 'taxes';

export type Ctx = Omit<ReturnType<typeof useActiveReturn>, 'taxpayer'> & {
    taxpayer: Taxpayer;
    data: ReturnData;
    /** Merges changes into one section of the return. */
    patch: <K extends Section>(section: K, change: Partial<ReturnData[K]>) => void;
    /** Saves the answer and moves straight to the next question. */
    answer: (data: ReturnData) => void;
    /** Message for a field, once the user has tried to move on. */
    err: (field: string) => string | undefined;
};

export type State = Pick<Ctx, 'taxpayer' | 'data' | 'isLate'>;

export interface Question {
    id: string;
    /** Index into CHAPTERS. */
    chapter: number;
    ask: (s: State) => string;
    /** One plain sentence under the question. */
    help?: string;
    /** Where to find the answer, shown on request. */
    where?: string;
    Body: ComponentType<Ctx>;
    when?: (s: State) => boolean;
    /** Validation fields this question must satisfy before moving on. */
    covers?: string[];
    /** Short form of the answer for the review. */
    said?: (c: Ctx) => string;
    /** The body moves on by itself, so there is no Continue button. */
    picks?: boolean;
}
