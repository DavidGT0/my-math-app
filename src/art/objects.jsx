// Small sticker-style pictures for story puzzles, drawn on a 40×40 canvas.
const INK = '#2f2f2f';
const line = { stroke: INK, strokeWidth: 2.5, strokeLinejoin: 'round', strokeLinecap: 'round' };

const DRAW = {
    fish: () => (
        <>
            <path d="M28 20 L37 12 L37 28 Z" fill="#ff9f43" {...line} />
            <ellipse cx="18" cy="20" rx="13" ry="9" fill="#ff9f43" {...line} />
            <circle cx="11" cy="18" r="2" fill={INK} />
        </>
    ),
    apple: () => (
        <>
            <path d="M20 12 Q22 5 27 4" fill="none" {...line} />
            <path d="M20 12 Q8 6 7 20 Q8 34 20 34 Q32 34 33 20 Q32 6 20 12 Z" fill="#ff6b6b" {...line} />
            <path d="M23 9 Q28 6 31 9 Q27 12 23 9 Z" fill="#6ab04c" {...line} />
        </>
    ),
    ball: () => (
        <>
            <circle cx="20" cy="20" r="14" fill="#4ecdc4" {...line} />
            <path d="M6 20 H34 M20 6 Q12 20 20 34 M20 6 Q28 20 20 34" fill="none" {...line} />
        </>
    ),
    star: () => (
        <path d="M20 4 L24.5 14.5 L36 15.5 L27 23 L30 34.5 L20 28 L10 34.5 L13 23 L4 15.5 L15.5 14.5 Z" fill="#ffe66d" {...line} />
    ),
    cookie: () => (
        <>
            <circle cx="20" cy="20" r="14" fill="#d9a066" {...line} />
            <circle cx="14" cy="15" r="2.2" fill={INK} />
            <circle cx="24" cy="13" r="2" fill={INK} />
            <circle cx="25" cy="24" r="2.2" fill={INK} />
            <circle cx="15" cy="26" r="2" fill={INK} />
        </>
    ),
    flower: () => (
        <>
            {[0, 72, 144, 216, 288].map((a) => (
                <circle key={a} cx={20 + 8 * Math.cos((a * Math.PI) / 180)} cy={18 + 8 * Math.sin((a * Math.PI) / 180)} r="6" fill="#ff8fab" {...line} />
            ))}
            <circle cx="20" cy="18" r="5" fill="#ffe66d" {...line} />
        </>
    ),
};

export default function StoryObject({ id, size = 26, faded = false }) {
    const Draw = DRAW[id] ?? DRAW.star;
    return (
        <svg viewBox="0 0 40 40" width={size} height={size} className={`story-object${faded ? ' faded' : ''}`} aria-hidden="true">
            <Draw />
            {faded && <path d="M8 8 L32 32 M32 8 L8 32" stroke="#c0392b" strokeWidth="3.5" strokeLinecap="round" />}
        </svg>
    );
}
