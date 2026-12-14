// Closet items in the sticker style, each drawn around (0, 0):
// head items stand on (0, 0) and rise up to about 24 units; face items are centered
// between the eyes; neck items are centered on the neck.
import { itemById } from '../engine/closet';

const INK = '#2f2f2f';
const line = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' };

const heart = (cx) => `M${cx} 5 L${cx - 7} -2 Q${cx - 9} -7 ${cx - 4} -7 Q${cx - 1} -7 ${cx} -3 Q${cx + 1} -7 ${cx + 4} -7 Q${cx + 9} -7 ${cx + 7} -2 Z`;
const star = (cx, r) => {
    const pts = Array.from({ length: 10 }, (_, k) => {
        const a = (Math.PI / 5) * k - Math.PI / 2;
        const rr = k % 2 === 0 ? r : r * 0.45;
        return `${(cx + rr * Math.cos(a)).toFixed(1)},${(rr * Math.sin(a)).toFixed(1)}`;
    });
    return pts.join(' ');
};

const DRAW = {
    partyHat: () => (
        <>
            <path d="M-11 0 L0 -20 L11 0 Z" fill="#ff6b6b" {...line} />
            <path d="M-6 -9 L6 -9 M-8.5 -4 L8.5 -4" stroke="#ffe66d" strokeWidth="2.5" />
            <circle cx="0" cy="-21" r="3.5" fill="#ffe66d" {...line} />
        </>
    ),
    cap: () => (
        <>
            <path d="M-17 0 Q-17 -18 0 -18 Q17 -18 17 0 Z" fill="#4ecdc4" {...line} />
            <path d="M12 -1 L29 -1 Q29 3 12 3 Z" fill="#4ecdc4" {...line} />
            <circle cx="0" cy="-18" r="2.5" fill="#ffe66d" {...line} />
        </>
    ),
    flower: () => (
        <g transform="translate(9 -8)">
            {[0, 72, 144, 216, 288].map((a) => (
                <circle key={a} cx={6 * Math.cos((a * Math.PI) / 180)} cy={6 * Math.sin((a * Math.PI) / 180)} r="5" fill="#ff8fab" {...line} />
            ))}
            <circle cx="0" cy="0" r="4" fill="#ffe66d" {...line} />
        </g>
    ),
    beanie: () => (
        <>
            <path d="M-17 0 Q-17 -20 0 -20 Q17 -20 17 0 Z" fill="#ff6b6b" {...line} />
            <rect x="-18" y="-6" width="36" height="7" rx="3" fill="#fff" {...line} />
            <circle cx="0" cy="-21" r="4" fill="#fff" {...line} />
        </>
    ),
    crown: () => (
        <>
            <path d="M-15 0 L-15 -16 L-7 -8 L0 -20 L7 -8 L15 -16 L15 0 Z" fill="#ffe66d" {...line} />
            <circle cx="-8" cy="-4" r="2" fill="#ff6b6b" />
            <circle cx="0" cy="-5" r="2.5" fill="#4ecdc4" />
            <circle cx="8" cy="-4" r="2" fill="#ff6b6b" />
        </>
    ),
    leafCrown: () => (
        <>
            {[[-14, -5, -50], [-7, -10, -20], [0, -12, 0], [7, -10, 20], [14, -5, 50]].map(([x, y, r]) => (
                <ellipse key={x} cx={x} cy={y} rx="4" ry="8" transform={`rotate(${r} ${x} ${y})`} fill="#6ab04c" {...line} />
            ))}
            <path d="M-17 0 Q0 -5 17 0" fill="none" stroke="#a0522d" strokeWidth="4" strokeLinecap="round" />
        </>
    ),
    sunglasses: () => (
        <>
            <path d="M-3 -2 L3 -2" {...line} />
            <rect x="-18" y="-6" width="15" height="11" rx="4" fill={INK} {...line} />
            <rect x="3" y="-6" width="15" height="11" rx="4" fill={INK} {...line} />
            <path d="M-15 -3 L-10 -3" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
            <path d="M6 -3 L11 -3" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        </>
    ),
    roundGlasses: () => (
        <>
            <path d="M-3 -1 Q0 -4 3 -1" fill="none" {...line} />
            <circle cx="-10" cy="0" r="7" fill="#fff" fillOpacity=".25" {...line} />
            <circle cx="10" cy="0" r="7" fill="#fff" fillOpacity=".25" {...line} />
        </>
    ),
    heartGlasses: () => (
        <>
            <path d="M-3 -2 L3 -2" {...line} />
            <path d={heart(-10)} fill="#ff6b6b" {...line} />
            <path d={heart(10)} fill="#ff6b6b" {...line} />
        </>
    ),
    starGlasses: () => (
        <>
            <path d="M-3 -1 L3 -1" {...line} />
            <polygon points={star(-10, 9)} fill="#ffe66d" {...line} />
            <polygon points={star(10, 9)} fill="#ffe66d" {...line} />
        </>
    ),
    bowTie: () => (
        <>
            <path d="M0 0 L-13 -7 L-13 7 Z" fill="#ff6b6b" {...line} />
            <path d="M0 0 L13 -7 L13 7 Z" fill="#ff6b6b" {...line} />
            <circle cx="0" cy="0" r="3.5" fill="#ffe66d" {...line} />
        </>
    ),
    scarf: () => (
        <>
            <rect x="6" y="0" width="8" height="15" rx="3" fill="#4ecdc4" {...line} />
            <rect x="-19" y="-5" width="38" height="10" rx="5" fill="#4ecdc4" {...line} />
            <path d="M-10 -5 L-10 5 M0 -5 L0 5 M10 -5 L10 5" stroke="#fff" strokeWidth="2" />
        </>
    ),
    necklace: () => (
        <>
            <path d="M-15 -5 Q0 9 15 -5" fill="none" stroke={INK} strokeWidth="2" />
            {[-11, -5.5, 0, 5.5, 11].map((x) => (
                <circle key={x} cx={x} cy={x === 0 ? 2.2 : Math.abs(x) > 6 ? -1.2 : 1.2} r="3" fill="#b39ddb" {...line} strokeWidth="2" />
            ))}
        </>
    ),
    medal: () => (
        <>
            <path d="M-8 -6 L0 6 L8 -6" fill="none" stroke="#ff6b6b" strokeWidth="5" strokeLinejoin="round" />
            <circle cx="0" cy="11" r="7" fill="#ffe66d" {...line} />
            <path d="M0 7 L1.5 10 L4.5 10.5 L2 12.5 L2.8 15.5 L0 14 L-2.8 15.5 L-2 12.5 L-4.5 10.5 L-1.5 10 Z" fill="#ff9f43" />
        </>
    ),
    shellNecklace: () => (
        <>
            <path d="M-15 -5 Q0 6 15 -5" fill="none" stroke={INK} strokeWidth="2" />
            <path d="M-8 4 Q0 -4 8 4 L4 12 L-4 12 Z" fill="#ffb8c6" {...line} />
            <path d="M0 -0.5 L0 11 M-4 2 L-2 11 M4 2 L2 11" stroke={INK} strokeWidth="1.5" />
        </>
    ),
};

/** One item's drawing (SVG elements, no root), for use inside the character's SVG. */
export function ItemDrawing({ id }) {
    const Draw = DRAW[id];
    if (!Draw) return null;
    return <g className={`item item-${id}`}><Draw /></g>;
}

const ICON_BOX = { head: '-22 -30 44 40', face: '-22 -20 44 40', neck: '-22 -14 44 40' };

/** A standalone picture of one item, for closet tiles. */
export function ItemIcon({ id, size = 48 }) {
    const item = itemById(id);
    if (!item) return null;
    return (
        <svg viewBox={ICON_BOX[item.slot]} width={size} height={size * (40 / 44)} aria-hidden="true">
            <ItemDrawing id={id} />
        </svg>
    );
}
