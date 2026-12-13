// A big on-screen number pad, so the phone keyboard never covers the game.
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'];

export default function NumberPad({ onKey, disabled = false, deleteLabel = 'מחיקה', okLabel = 'בדיקה' }) {
    return (
        <div className="number-pad" dir="ltr">
            {KEYS.map((key) => (
                <button
                    type="button"
                    key={key}
                    className={`pad-key ${key === 'del' ? 'del' : ''} ${key === 'ok' ? 'ok' : ''}`}
                    aria-label={key === 'del' ? deleteLabel : key === 'ok' ? okLabel : undefined}
                    disabled={disabled}
                    onClick={() => onKey(key)}
                >
                    {key === 'del' ? '⌫' : key === 'ok' ? '✓' : key}
                </button>
            ))}
        </div>
    );
}
