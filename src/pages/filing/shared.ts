import type { useActiveReturn } from '../../filing/useActiveReturn';
import type { ReturnData, Taxpayer } from '../../filing/model';

type Active = ReturnType<typeof useActiveReturn>;

export type StepProps = Omit<Active, 'taxpayer'> & {
    taxpayer: Taxpayer;
    data: ReturnData;
    /** Merges changes into one section of the return. */
    patch: <K extends 'contact' | 'salary' | 'house' | 'other' | 'ltcg' | 'deductions' | 'taxes'>(section: K, change: Partial<ReturnData[K]>) => void;
    /** Message for a field, once the user has tried to move on. */
    err: (field: string) => string | undefined;
    goTo: (step: number) => void;
};
