// A sticker-style yes/no dialog (window.confirm looks out of place on Android).
export default function ConfirmDialog({ text, confirmLabel, cancelLabel = 'ביטול', confirmKind = 'danger', onConfirm, onCancel }) {
    return (
        <div className="dialog-backdrop" role="dialog" aria-modal="true">
            <div className="dialog">
                <p className="dialog-text">{text}</p>
                <div className="dialog-buttons">
                    <button type="button" className={`sticker-btn ${confirmKind}`} onClick={onConfirm}>{confirmLabel}</button>
                    <button type="button" className="sticker-btn" onClick={onCancel}>{cancelLabel}</button>
                </div>
            </div>
        </div>
    );
}
