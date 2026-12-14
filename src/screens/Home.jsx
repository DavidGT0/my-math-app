import Character from '../art/Character';
import { PROFILE_COPY as T, JOURNEY_COPY as J } from '../copy';

export default function Home({ profile, onJourney, onFreePractice, onSwitchPlayer }) {
    return (
        <div className="screen home">
            <div className="home-top">
                <button className="sticker-btn small" onClick={onSwitchPlayer}>{T.switchPlayer}</button>
                <span className="star-counter" aria-label={J.starsAria}>⭐ {profile.stars.balance}</span>
            </div>
            <div className="home-hero">
                <Character id={profile.character} size={160} />
                <h1 className="screen-title">{profile.name}</h1>
            </div>
            <button className="sticker-btn big journey-btn" onClick={onJourney}>{J.journey}</button>
            <button className="sticker-btn primary big" onClick={onFreePractice}>{T.freePractice}</button>
        </div>
    );
}
