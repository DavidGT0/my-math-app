import { WORLD_IDS, STAGES_PER_WORLD, isWorldComplete, worldStars } from '../engine/journey';
import { JOURNEY_COPY as J } from '../copy';

// All three worlds are open from the start; each keeps its own progress.
export default function WorldPicker({ profile, onPick, onBack }) {
    const { journey } = profile;
    return (
        <div className="screen world-picker">
            <div className="journey-top">
                <button type="button" className="sticker-btn small" aria-label={J.backAria} onClick={onBack}>→</button>
                <h1 className="screen-title">{J.pickWorld}</h1>
            </div>
            {WORLD_IDS.map((id) => (
                <button type="button" key={id} className={`world-card ${id}`} onClick={() => onPick(id)}>
                    <span className="world-name">{J.worlds[id]}</span>
                    <span className="world-info">
                        <span>⭐ {worldStars(journey, id)}</span>
                        <span>{J.stagesDone.replace('{done}', Math.min(journey[id].length, STAGES_PER_WORLD)).replace('{total}', STAGES_PER_WORLD)}</span>
                        {isWorldComplete(journey, id) && <span>{J.worldDoneBadge}</span>}
                    </span>
                </button>
            ))}
        </div>
    );
}
