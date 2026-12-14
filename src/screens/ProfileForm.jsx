import { useState } from 'react';
import Character from '../art/Character';
import { CHARACTERS } from '../art/characters';
import ConfirmDialog from '../components/ConfirmDialog';
import { GRADES, limitName } from '../engine/state';
import { PROFILE_COPY as T } from '../copy';

// A full name stays as it is when more is typed (even in the middle); a long paste into
// an empty field is cut to the limit.
const nextName = (old, typed) => {
    const cut = limitName(typed);
    return cut === typed || old === '' ? cut : old;
};

export default function ProfileForm({ mode, initial, isFirstProfile = false, onSubmit, onDelete, onCancel }) {
    const [name, setName] = useState(initial?.name ?? '');
    const [grade, setGrade] = useState(initial?.grade ?? 1);
    const [character, setCharacter] = useState(initial?.character ?? 'cat');
    const [error, setError] = useState(null);
    const [confirming, setConfirming] = useState(false);

    const submit = (e) => {
        e.preventDefault();
        setError(onSubmit({ name, grade, character }));
    };

    return (
        <form className="screen profile-form" onSubmit={submit}>
            {mode === 'create' && isFirstProfile && <h1 className="screen-title">{T.welcome}</h1>}
            <h2 className="screen-subtitle">{mode === 'create' ? T.createTitle : T.editTitle}</h2>

            <label className="form-field">
                <span className="form-label">{T.nameLabel}</span>
                <input
                    className="name-input"
                    value={name}
                    placeholder={T.namePlaceholder}
                    onChange={(e) => { setName((old) => nextName(old, e.target.value)); setError(null); }}
                />
            </label>
            {error && <p className="form-error">{T.errors[error] ?? T.errors.other}</p>}

            <div className="form-field">
                <span className="form-label">{T.gradeLabel}</span>
                <div className="choice-row">
                    {GRADES.map((g, i) => (
                        <button
                            type="button"
                            key={g}
                            className={`kid-btn ${grade === g ? 'active' : ''}`}
                            onClick={() => setGrade(g)}
                        >
                            {T.grades[i]}
                        </button>
                    ))}
                </div>
            </div>

            <div className="form-field">
                <span className="form-label">{T.characterLabel}</span>
                <div className="character-grid">
                    {CHARACTERS.map((c) => (
                        <button
                            type="button"
                            key={c.id}
                            className={`char-tile ${character === c.id ? 'active' : ''}`}
                            aria-pressed={character === c.id}
                            onClick={() => setCharacter(c.id)}
                        >
                            <Character id={c.id} size={52} />
                            <span>{c.label}</span>
                        </button>
                    ))}
                </div>
            </div>

            <div className="form-buttons">
                <button type="submit" className="sticker-btn primary big">{T.save}</button>
                {onCancel && <button type="button" className="sticker-btn" onClick={onCancel}>{T.cancel}</button>}
            </div>
            {mode === 'edit' && onDelete && (
                <button type="button" className="sticker-btn danger small" onClick={() => setConfirming(true)}>
                    {T.delete}
                </button>
            )}

            {confirming && (
                <ConfirmDialog
                    text={T.deleteConfirm.replace('{name}', initial?.name ?? '')}
                    confirmLabel={T.deleteConfirmLabel}
                    cancelLabel={T.cancel}
                    onConfirm={onDelete}
                    onCancel={() => setConfirming(false)}
                />
            )}
        </form>
    );
}
