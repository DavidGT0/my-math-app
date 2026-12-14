import Character from '../art/Character';
import { lookOf } from '../engine/closet';
import { DUEL_COPY as D } from '../copy';

// Picks who plays against the player who opened the duel.
export default function DuelSetup({ others, onPick, onBack }) {
    return (
        <div className="screen duel-setup">
            <div className="journey-top">
                <button type="button" className="sticker-btn small" aria-label={D.backAria} onClick={onBack}>→</button>
                <h1 className="screen-title">{D.duel}</h1>
            </div>
            <p className="screen-subtitle">{D.pickOpponent}</p>
            <p className="duel-rule">{D.firstTo}</p>
            <div className="profile-grid">
                {others.map((p) => (
                    <div key={p.id} className="profile-card">
                        <button type="button" className="profile-pick" onClick={() => onPick(p.id)}>
                            <Character id={p.character} size={76} {...lookOf(p)} />
                            <span className="profile-name">{p.name}</span>
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}
