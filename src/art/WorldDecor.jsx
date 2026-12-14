// Background decorations for each world's path, in the sticker style.
const INK = '#2f2f2f';
const line = { stroke: INK, strokeWidth: 4, strokeLinejoin: 'round' };

const Tree = () => (
    <svg width="54" height="70" viewBox="0 0 54 70" aria-hidden="true">
        <rect x="21" y="42" width="12" height="24" rx="3" fill="#a0522d" {...line} />
        <circle cx="27" cy="27" r="22" fill="#6ab04c" {...line} />
    </svg>
);
const Bush = () => (
    <svg width="60" height="36" viewBox="0 0 60 36" aria-hidden="true">
        <path d="M6 32 Q4 14 20 16 Q26 2 40 12 Q56 10 54 32 Z" fill="#78c25a" {...line} />
    </svg>
);
const Fish = () => (
    <svg width="60" height="36" viewBox="0 0 60 36" aria-hidden="true">
        <path d="M44 18 L58 6 L58 30 Z" fill="#ff9f43" {...line} />
        <ellipse cx="26" cy="18" rx="22" ry="13" fill="#ff9f43" {...line} />
        <circle cx="15" cy="15" r="3" fill={INK} />
    </svg>
);
const Weed = () => (
    <svg width="34" height="70" viewBox="0 0 34 70" aria-hidden="true">
        <path d="M17 68 Q4 50 15 36 Q26 22 13 4" fill="none" stroke="#2e8b57" strokeWidth="8" strokeLinecap="round" />
    </svg>
);
const Planet = () => (
    <svg width="70" height="50" viewBox="0 0 70 50" aria-hidden="true">
        <circle cx="35" cy="25" r="17" fill="#ff6b6b" {...line} />
        <ellipse cx="35" cy="27" rx="32" ry="8" fill="none" stroke="#ffe66d" strokeWidth="5" />
    </svg>
);
const Star = () => (
    <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
        <path d="M20 3 L25 15 L38 15 L27 23 L31 36 L20 28 L9 36 L13 23 L2 15 L15 15 Z" fill="#ffe66d" {...line} />
    </svg>
);

const PIECES = { forest: [Tree, Bush], sea: [Fish, Weed], space: [Planet, Star] };
const SPACING = 170;

export default function WorldDecor({ worldId, height }) {
    const [A, B] = PIECES[worldId] ?? PIECES.forest;
    const count = Math.floor((height - 80) / SPACING);
    return (
        <div className="world-decor" aria-hidden="true">
            {Array.from({ length: count }, (_, k) => {
                const Piece = k % 2 === 0 ? A : B;
                const side = k % 2 === 0 ? { left: '4%' } : { right: '4%' };
                return (
                    <div key={k} className="decor-piece" style={{ bottom: 90 + k * SPACING, ...side }}>
                        <Piece />
                    </div>
                );
            })}
        </div>
    );
}
