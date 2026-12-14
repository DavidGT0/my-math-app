// Four big answer tiles in a 2×2 grid. A rejected choice (null) leaves an empty slot,
// so the other tiles stay where they were.
// With onPointerPick, a tile answers the moment a finger touches it (two players can tap at once);
// a click from the keyboard (detail 0) still answers, a click after a touch does not answer twice.
// Tiles in `leaving` were answered wrong: they shake, cannot be picked, and their slot empties soon.
export default function ChoiceTiles({ choices, onPick, onPointerPick, disabled = false, leaving = [] }) {
    const handlers = (value) => (onPointerPick
        ? {
            onPointerDown: (e) => {
                // Only a finger, a pen or the main mouse button answers (not a right or middle click).
                if (e.button !== 0) return;
                e.preventDefault();
                onPointerPick(value);
            },
            onClick: (e) => { if (e.detail === 0) onPointerPick(value); },
        }
        : { onClick: () => onPick(value) });
    return (
        <div className="choice-tiles" dir="ltr">
            {choices.map((value, slot) => (value === null
                ? <div key={`empty-${slot}`} className="choice-slot-empty" />
                : (
                    <button
                        type="button"
                        key={`${slot}-${value}`}
                        className={`choice-tile slot-${slot}${leaving.includes(value) ? ' leaving' : ''}`}
                        disabled={disabled || leaving.includes(value)}
                        {...handlers(value)}
                    >
                        {value}
                    </button>
                )))}
        </div>
    );
}
