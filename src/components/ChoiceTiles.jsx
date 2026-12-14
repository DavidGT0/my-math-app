// Four big answer tiles in a 2×2 grid.
// With onPointerPick, a tile answers the moment a finger touches it (two players can tap at once);
// a click from the keyboard (detail 0) still answers, a click after a touch does not answer twice.
export default function ChoiceTiles({ choices, onPick, onPointerPick, disabled = false }) {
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
            {choices.map((value, slot) => (
                // Keyed by the value, so a new set of answers pops in as new tiles.
                <button
                    type="button"
                    key={`${slot}-${value}`}
                    className={`choice-tile slot-${slot}`}
                    disabled={disabled}
                    {...handlers(value)}
                >
                    {value}
                </button>
            ))}
        </div>
    );
}
