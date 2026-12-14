import { useEffect, useRef } from 'react';
import Character from '../art/Character';
import { lookOf } from '../engine/closet';
import WorldDecor from '../art/WorldDecor';
import { STAGES_PER_WORLD, chestsAfter, isWorldComplete, stageStatus, worldStars } from '../engine/journey';
import { JOURNEY_COPY as J } from '../copy';
import { hopStart } from './pathHop';

const FIRST_BOTTOM = 60;
const STEP = 110;
const LEFTS = [50, 72, 50, 28];
const AREA_HEIGHT = FIRST_BOTTOM + (STAGES_PER_WORLD - 1) * STEP + 140;

const bottomOf = (i) => FIRST_BOTTOM + i * STEP;
const leftOf = (i) => LEFTS[i % LEFTS.length];

// One world: a long path scrolled upward, stage 1 at the bottom.
export default function WorldPath({ profile, worldId, hopFrom, onPlay, onBack }) {
    const { journey } = profile;
    const path = journey[worldId];
    const focusIndex = Math.min(path.length, STAGES_PER_WORLD - 1);
    const focusRef = useRef(null);
    const from = hopStart(hopFrom, focusIndex);
    const heroStyle = (i) => ({
        bottom: bottomOf(i) + 30,
        left: `${leftOf(i)}%`,
        ...(from === null ? {} : { '--from-bottom': `${bottomOf(from) + 30}px`, '--from-left': `${leftOf(from)}%` }),
    });

    // Open the path at the stage the player is on.
    useEffect(() => {
        focusRef.current?.scrollIntoView({ block: 'center' });
    }, []);

    const points = Array.from({ length: STAGES_PER_WORLD }, (_, i) => `${leftOf(i)},${AREA_HEIGHT - bottomOf(i)}`).join(' ');

    return (
        <div className={`screen world-path ${worldId}`}>
            <div className="journey-top">
                <button type="button" className="sticker-btn small" aria-label={J.backAria} onClick={onBack}>→</button>
                <h1 className="screen-title">{J.worlds[worldId]}</h1>
                <span className="star-counter" role="img" aria-label={J.starsAria.replace('{n}', worldStars(journey, worldId))}>⭐ {worldStars(journey, worldId)}</span>
            </div>
            <div className="path-scroll">
                <div className="path-area" style={{ height: AREA_HEIGHT }}>
                    <WorldDecor worldId={worldId} height={AREA_HEIGHT} />
                    <svg className="path-line" viewBox={`0 0 100 ${AREA_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
                        <polyline points={points} fill="none" stroke="#fff" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                    </svg>
                    {Array.from({ length: STAGES_PER_WORLD }, (_, i) => {
                        const status = stageStatus(journey, worldId, i);
                        const style = { bottom: bottomOf(i), left: `${leftOf(i)}%` };
                        const ref = i === focusIndex ? focusRef : undefined;
                        const chest = chestsAfter(i) && (
                            <div
                                key={`chest-${i}`}
                                aria-hidden="true"
                                className={`chest ${status === 'done' ? 'open' : 'closed'}`}
                                style={{ bottom: bottomOf(i) + STEP / 2, left: `${(leftOf(i) + leftOf(i + 1)) / 2}%` }}
                            >
                                {status === 'done' ? '✨' : '🎁'}
                            </div>
                        );
                        if (status === 'locked') {
                            return [
                                <div key={i} ref={ref} className="stage-node locked" style={style} role="img" aria-label={J.stageLockedAria.replace('{n}', i + 1)}>🔒</div>,
                                chest,
                            ];
                        }
                        return [
                            <button
                                type="button"
                                key={i}
                                ref={ref}
                                className={`stage-node ${status}`}
                                style={style}
                                aria-label={status === 'done'
                                    ? J.stageDoneAria.replace('{n}', i + 1).replace('{stars}', path[i])
                                    : J.stageAria.replace('{n}', i + 1)}
                                onClick={() => onPlay(i)}
                            >
                                {i + 1}
                                {status === 'done' && <span className="node-stars">{'⭐'.repeat(path[i])}</span>}
                            </button>,
                            status === 'current' && (
                                <div key="hero" className={`path-hero${from === null ? '' : ' arriving'}`} style={heroStyle(i)}>
                                    <Character id={profile.character} size={64} {...lookOf(profile)} />
                                </div>
                            ),
                            chest,
                        ];
                    })}
                    {isWorldComplete(journey, worldId) && (
                        <div className="path-hero" style={{ bottom: bottomOf(STAGES_PER_WORLD - 1) + 30, left: `${leftOf(STAGES_PER_WORLD - 1)}%` }}>
                            <Character id={profile.character} size={64} {...lookOf(profile)} />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
