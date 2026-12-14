import Character from '../art/Character';
import { lookOf } from '../engine/closet';
import { PROFILE_COPY as T, JOURNEY_COPY as J, CLOSET_COPY as C, DUEL_COPY as D } from '../copy';

const HERO_SIZE = { small: 120, medium: 150, large: 180 };

export default function Home({ profile, onJourney, onCloset, onFreePractice, onSwitchPlayer, onDuel, canDuel = false }) {
    const look = lookOf(profile);
    const trophies = profile.trophies ?? 0;
    return (
        <div className="screen home">
            <div className="home-top">
                <button className="sticker-btn small" onClick={onSwitchPlayer}>{T.switchPlayer}</button>
                <span className="home-counters">
                    {trophies > 0 && (
                        <span className="star-counter trophy-counter" role="img" aria-label={D.trophiesAria.replace('{n}', trophies)}>🏆 {trophies}</span>
                    )}
                    <span className="star-counter" role="img" aria-label={J.starsAria.replace('{n}', profile.stars.balance)}>⭐ {profile.stars.balance}</span>
                </span>
            </div>
            <div className="home-hero">
                <Character id={profile.character} size={HERO_SIZE[look.growth]} {...look} />
                <h1 className="screen-title">{profile.name}</h1>
            </div>
            <button className="sticker-btn big journey-btn" onClick={onJourney}>{J.journey}</button>
            {/* With a duel, the closet and the duel share a row so the big character still fits. */}
            <div className={canDuel ? 'home-row' : 'home-single'}>
                <button className="sticker-btn big closet-btn" onClick={onCloset}>{C.closet}</button>
                {canDuel && <button className="sticker-btn big duel-btn" onClick={onDuel}>{D.duel}</button>}
            </div>
            <button className="sticker-btn primary big" onClick={onFreePractice}>{T.freePractice}</button>
        </div>
    );
}
