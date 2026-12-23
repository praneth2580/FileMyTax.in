import { useEffect, useRef, useState } from 'react';

/** Rolls from the previous number to the new one. */
export const useCountUp = (value: number, ms = 700) => {
    const [shown, setShown] = useState(value);
    const from = useRef(value);

    useEffect(() => {
        const start = from.current;
        if (start === value) return;
        const instant = matchMedia('(prefers-reduced-motion: reduce)').matches;
        let began = 0;
        let frame = requestAnimationFrame(function tick(now) {
            began ||= now;
            const t = instant ? 1 : Math.min(1, (now - began) / ms);
            const next = t === 1 ? value : Math.round(start + (value - start) * (1 - (1 - t) ** 4));
            from.current = next;
            setShown(next);
            if (t < 1) frame = requestAnimationFrame(tick);
        });
        return () => cancelAnimationFrame(frame);
    }, [value, ms]);

    return shown;
};
