// Four big answer tiles in a 2×2 grid. A rejected choice (null) leaves an empty slot,
// so the other tiles stay where they were.
export default function ChoiceTiles({ choices, onPick, disabled = false }) {
    return (
        <div className="choice-tiles" dir="ltr">
            {choices.map((value, slot) => (value === null
                ? <div key={`empty-${slot}`} className="choice-slot-empty" />
                : (
                    <button
                        type="button"
                        key={`${slot}-${value}`}
                        className={`choice-tile slot-${slot}`}
                        disabled={disabled}
                        onClick={() => onPick(value)}
                    >
                        {value}
                    </button>
                )))}
        </div>
    );
}
