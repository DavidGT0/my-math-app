// Sticker-style characters, drawn as inline SVG on a 100×100 canvas.
import { CHARACTERS } from './characters';
import { ItemDrawing } from './items';

const INK = '#2f2f2f';
const line = { stroke: INK, strokeWidth: 4, strokeLinejoin: 'round' };


const Cat = () => (
    <>
        <g {...line}>
            <ellipse cx="50" cy="76" rx="24" ry="17" fill="#ffe66d" />
            <path d="M29 40 L30 14 L47 29 Z" fill="#ffe66d" />
            <path d="M71 40 L70 14 L53 29 Z" fill="#ffe66d" />
            <circle cx="50" cy="45" r="24" fill="#ffe66d" />
        </g>
        <circle cx="41" cy="43" r="4" fill={INK} />
        <circle cx="59" cy="43" r="4" fill={INK} />
        <circle cx="35" cy="52" r="4" fill="#ff6b6b" opacity=".55" />
        <circle cx="65" cy="52" r="4" fill="#ff6b6b" opacity=".55" />
        <path d="M45 52 Q50 57 55 52" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
);

const Dino = () => (
    <>
        <path d="M30 44 L36 30 L42 42 L49 27 L55 41 L62 30 L66 44" fill="#ff6b6b" {...line} />
        <g {...line}>
            <path d="M28 72 L8 82 L30 84 Z" fill="#7bd389" />
            <ellipse cx="52" cy="66" rx="28" ry="25" fill="#7bd389" />
            <rect x="36" y="84" width="10" height="10" rx="3" fill="#7bd389" />
            <rect x="58" y="84" width="10" height="10" rx="3" fill="#7bd389" />
        </g>
        <circle cx="58" cy="58" r="4.5" fill={INK} />
        <circle cx="72" cy="58" r="4.5" fill={INK} />
        <path d="M58 70 Q65 76 72 70" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
);

const Robot = () => (
    <>
        <g {...line}>
            <line x1="50" y1="26" x2="50" y2="12" />
            <circle cx="50" cy="10" r="5" fill="#ff6b6b" />
            <rect x="34" y="66" width="32" height="24" rx="6" fill="#fff" />
            <rect x="26" y="26" width="48" height="40" rx="10" fill="#4ecdc4" />
            <rect x="34" y="36" width="12" height="12" rx="3" fill="#fff" />
            <rect x="54" y="36" width="12" height="12" rx="3" fill="#fff" />
        </g>
        <circle cx="40" cy="42" r="3" fill={INK} />
        <circle cx="60" cy="42" r="3" fill={INK} />
        <path d="M40 56 H60" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <circle cx="50" cy="78" r="4" fill="#ffe66d" stroke={INK} strokeWidth="3" />
    </>
);

const Owl = () => (
    <>
        <g {...line}>
            <path d="M24 34 L22 12 L40 24 Z" fill="#b39ddb" />
            <path d="M76 34 L78 12 L60 24 Z" fill="#b39ddb" />
            <ellipse cx="50" cy="58" rx="30" ry="34" fill="#b39ddb" />
            <path d="M22 56 Q12 70 24 82 Z" fill="#9575cd" />
            <path d="M78 56 Q88 70 76 82 Z" fill="#9575cd" />
            <ellipse cx="50" cy="72" rx="16" ry="15" fill="#ede7f6" />
            <circle cx="38" cy="44" r="11" fill="#fff" />
            <circle cx="62" cy="44" r="11" fill="#fff" />
            <path d="M45 54 L55 54 L50 62 Z" fill="#ffa94d" strokeWidth="3" />
            <path d="M40 92 L40 86 M46 92 L46 86 M54 92 L54 86 M60 92 L60 86" strokeWidth="3" strokeLinecap="round" />
        </g>
        <circle cx="39" cy="45" r="5" fill={INK} />
        <circle cx="61" cy="45" r="5" fill={INK} />
        <circle cx="41" cy="43" r="1.6" fill="#fff" />
        <circle cx="63" cy="43" r="1.6" fill="#fff" />
    </>
);

const DRAWINGS = { cat: Cat, dino: Dino, robot: Robot, owl: Owl };

// Where items sit on each character: [x, y, scale] per slot (on the 100×100 canvas).
const ANCHORS = {
    cat: { head: [50, 25, 1], face: [50, 43, 1], neck: [50, 68, 1] },
    dino: { head: [52, 33, 0.9], face: [65, 58, 0.8], neck: [60, 84, 0.9] },
    robot: { head: [50, 28, 1], face: [50, 42, 1.1], neck: [50, 67, 1] },
    owl: { head: [50, 27, 1], face: [50, 45, 1.3], neck: [50, 66, 1] },
};
const SLOTS_IN_ORDER = ['neck', 'face', 'head'];
const GROWTH_SCALE = { small: 0.78, medium: 0.9, large: 1 };

export default function Character({ id, size = 96, growth = 'large', worn = {} }) {
    const meta = CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
    const Drawing = DRAWINGS[meta.id];
    const anchors = ANCHORS[meta.id];
    const scale = GROWTH_SCALE[growth] ?? 1;
    return (
        <svg
            viewBox="0 0 100 100"
            width={size}
            height={size}
            role="img"
            aria-label={meta.label}
            className="character"
        >
            <g transform={`translate(50 95) scale(${scale}) translate(-50 -95)`}>
                <Drawing />
                {SLOTS_IN_ORDER.map((slot) => {
                    if (!worn[slot]) return null;
                    const [x, y, s] = anchors[slot];
                    return (
                        <g key={slot} transform={`translate(${x} ${y}) scale(${s})`}>
                            <ItemDrawing id={worn[slot]} />
                        </g>
                    );
                })}
            </g>
        </svg>
    );
}
