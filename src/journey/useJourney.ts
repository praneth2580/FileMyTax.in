import { useActiveReturn } from '../filing/useActiveReturn';
import { chapterProgress, nextQuestion, visibleQuestions } from './questions';

/** Where the active person is in the conversation. Null when nobody has been added. */
export const useJourney = () => {
    const active = useActiveReturn();
    const { taxpayer, ret, isLate } = active;
    if (!taxpayer) return null;
    const state = { taxpayer, data: ret.data, isLate };
    return {
        ...active, taxpayer, state,
        visible: visibleQuestions(state),
        progress: chapterProgress(state, ret.done),
        next: nextQuestion(state, ret.done),
        name: taxpayer.firstName || taxpayer.lastName,
    };
};
