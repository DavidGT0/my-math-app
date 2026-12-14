import Character from '../art/Character';
import { lookOf } from '../engine/closet';
import { PROFILE_COPY as T, JOURNEY_COPY as J, CLOSET_COPY as C } from '../copy';

const HERO_SIZE = { small: 120, medium: 150, large: 180 };

export default function Home({ profile, onJourney, onCloset, onFreePractice, onSwitchPlayer }) {
    const look = lookOf(profile);
    return (
        <div className="screen home">
            <div className="home-top">
                <button className="sticker-btn small" onClick={onSwitchPlayer}>{T.switchPlayer}</button>
                <span className="star-counter" aria-label={J.starsAria}>⭐ {profile.stars.balance}</span>
            </div>
            <div className="home-hero">
                <Character id={profile.character} size={HERO_SIZE[look.growth]} {...look} />
                <h1 className="screen-title">{profile.name}</h1>
            </div>
            <button className="sticker-btn big journey-btn" onClick={onJourney}>{J.journey}</button>
            <button className="sticker-btn big closet-btn" onClick={onCloset}>{C.closet}</button>
            <button className="sticker-btn primary big" onClick={onFreePractice}>{T.freePractice}</button>
        </div>
    );
}
