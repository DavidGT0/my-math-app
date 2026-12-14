import Character from '../art/Character';
import { lookOf } from '../engine/closet';
import { MAX_PROFILES } from '../engine/state';
import { PROFILE_COPY as T } from '../copy';

export default function ProfilePicker({ profiles, onPick, onAdd, onEdit }) {
    return (
        <div className="screen">
            <h1 className="screen-title">{T.pickerTitle}</h1>
            <div className="profile-grid">
                {profiles.map((p) => (
                    <div key={p.id} className="profile-card">
                        <button className="profile-pick" onClick={() => onPick(p.id)}>
                            <Character id={p.character} size={76} {...lookOf(p)} />
                            <span className="profile-name">{p.name}</span>
                        </button>
                        <button className="edit-btn" aria-label={T.editAria} onClick={() => onEdit(p.id)}>✏️</button>
                    </div>
                ))}
                {profiles.length < MAX_PROFILES && (
                    <button className="profile-card add-card" aria-label={T.addAria} onClick={onAdd}>➕</button>
                )}
            </div>
        </div>
    );
}
