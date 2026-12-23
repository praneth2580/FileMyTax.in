import { useEffect, useRef } from 'react';
import './Rosette.css';

/** Ink colours borrowed from Indian banknotes: 2000, 10, 200, 50, 100 and the Ashoka navy. */
const INKS = ['#b01f68', '#8c4a28', '#d98200', '#0a7f92', '#6552b5', '#0b3a70'];
const TAU = Math.PI * 2;
const STRANDS = 9;

/** Small stable numbers from a string, so each person gets their own pattern. */
const hash = (text: string) => [...text].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);

const drawRing = (ctx: CanvasRenderingContext2D, radius: number, ring: number, seed: number, progress: number) => {
    const petals = 9 + ((seed >>> (ring * 4)) % 8) + ring * 3;
    const inner = 0.45 + ring * 0.0865;
    const width = 0.117;
    const points = petals * 14;

    const strands = (share: number, alpha: number) => {
        const last = Math.round(points * share);
        if (last < 1) return;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        for (let s = 0; s < STRANDS; s++) {
            // Two sets of waves running against each other make the lace.
            const phase = (s / STRANDS) * TAU;
            const mirror = s % 2 ? -1 : 1;
            for (let i = 0; i <= last; i++) {
                const angle = (i / points) * TAU;
                const wave = 0.5 + 0.5 * Math.sin(petals * angle * mirror + phase) * (0.75 + 0.25 * Math.sin(3 * angle + ring));
                const r = radius * (inner + width * wave);
                const x = r * Math.cos(angle - Math.PI / 2);
                const y = r * Math.sin(angle - Math.PI / 2);
                if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
        }
        ctx.stroke();
    };

    ctx.strokeStyle = INKS[ring];
    if (progress < 1) strands(1, 0.2);
    strands(progress, 0.95);
};

/** What was last drawn for each person, so moving between screens continues the drawing instead of restarting it. */
const drawn = new Map<string, number[]>();

interface Props {
    /** How complete each chapter is, 0 to 1. One ring per chapter. */
    progress: number[];
    seed: string;
}

/** The engraved seal. It draws itself as the return fills in. */
const Rosette = ({ progress, seed }: Props) => {
    const box = useRef<HTMLDivElement>(null);
    const target = progress.join();

    useEffect(() => {
        const element = box.current;
        if (!element) return;
        const layers = [...element.querySelectorAll('canvas')];
        const goal = target.split(',').map(Number);
        const number = hash(seed);
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const shown = drawn.get(seed) ?? goal.map(() => 0);
        drawn.set(seed, shown);
        let frame = 0;

        const paint = () => {
            const size = element.clientWidth;
            const scale = Math.min(devicePixelRatio || 1, 2);
            layers.forEach((canvas, layer) => {
                if (canvas.width !== Math.round(size * scale)) canvas.width = canvas.height = Math.round(size * scale);
                const ctx = canvas.getContext('2d');
                if (!ctx) return;
                ctx.setTransform(scale, 0, 0, scale, (size * scale) / 2, (size * scale) / 2);
                ctx.clearRect(-size, -size, size * 2, size * 2);
                ctx.lineWidth = Math.max(0.6, size / 560);
                goal.forEach((_, ring) => {
                    if (ring % 2 === layer) drawRing(ctx, size / 2, ring, number, shown[ring]);
                });
            });
        };
        const step = () => {
            let moving = false;
            goal.forEach((g, i) => {
                const gap = g - shown[i];
                if (still || Math.abs(gap) < 0.004) shown[i] = g;
                else { shown[i] += gap * 0.07; moving = true; }
            });
            paint();
            if (moving) frame = requestAnimationFrame(step);
        };
        const observer = new ResizeObserver(() => { cancelAnimationFrame(frame); step(); });
        observer.observe(element);
        return () => { cancelAnimationFrame(frame); observer.disconnect(); };
    }, [target, seed]);

    return <div className="rosette" ref={box} aria-hidden="true"><canvas /><canvas /></div>;
};

export default Rosette;
