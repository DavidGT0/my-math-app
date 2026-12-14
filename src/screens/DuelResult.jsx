import Character from '../art/Character';
import { lookOf } from '../engine/closet';
import { DUEL_COPY as D } from '../copy';

// The winner panel, shown in both halves. Its buttons sit where the tiles were, so they stay
// locked for a moment: the winning tap's own click (and the other child's fast taps) must not press them.
export default function DuelResult({ winner, ready, onAgain, onExit }) {
    return (
        <div className="duel-result">
            <Character id={winner.character} size={80} {...lookOf(winner)} />
            <div className="duel-trophy">{D.trophyFor.replace('{name}', winner.name)}</div>
            <div className="duel-result-buttons">
                <button type="button" className="sticker-btn primary" disabled={!ready} onClick={onAgain}>{D.again}</button>
                <button type="button" className="sticker-btn" disabled={!ready} onClick={onExit}>{D.home}</button>
            </div>
        </div>
    );
}
