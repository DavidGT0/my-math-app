import Character from '../art/Character';
import { PROFILE_COPY as T, STAGE_COPY } from '../copy';

export default function Home({ profile, onFreePractice, onSwitchPlayer, onStage }) {
    return (
        <div className="screen home">
            <div className="home-top">
                <button className="sticker-btn small" onClick={onSwitchPlayer}>{T.switchPlayer}</button>
            </div>
            <div className="home-hero">
                <Character id={profile.character} size={160} />
                <h1 className="screen-title">{profile.name}</h1>
            </div>
            <button className="sticker-btn big stage-btn" onClick={onStage}>{STAGE_COPY.tempButton}</button>
            <button className="sticker-btn primary big" onClick={onFreePractice}>{T.freePractice}</button>
        </div>
    );
}
