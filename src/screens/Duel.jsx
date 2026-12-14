import { useEffect, useRef, useState } from 'react';
import Character from '../art/Character';
import ChoiceTiles from '../components/ChoiceTiles';
import { lookOf } from '../engine/closet';
import { DUEL_TARGET, WRONG_HOLD_MS, createDuel, duelAnswer } from '../engine/duel';
import { DUEL_COPY as D } from '../copy';

// Read only when a tile is tapped.
const clock = () => Date.now();

// Two players on one phone. players[0] sits at the bottom, players[1] at the top (turned around).
// Each half answers on its own; a wrong tap holds only that half for a second.
export default function Duel({ players, onWin, onAgain, onExit }) {
    const brains = players.map((p) => p.brain);
    const [duel, setDuel] = useState(() => createDuel(brains));
    // The latest duel, so two taps between renders still build on each other.
    const duelRef = useRef(duel);
    const [held, setHeld] = useState([false, false]);
    const timers = useRef([null, null]);

    useEffect(() => () => timers.current.forEach(clearTimeout), []);

    const answer = (index, value) => {
        const { duel: next, event } = duelAnswer(duelRef.current, index, value, clock(), brains);
        if (event === 'ignored') return;
        duelRef.current = next;
        setDuel(next);
        if (event === 'wrong') {
            setHeld((h) => h.map((v, i) => (i === index ? true : v)));
            clearTimeout(timers.current[index]);
            timers.current[index] = setTimeout(
                () => setHeld((h) => h.map((v, i) => (i === index ? false : v))),
                WRONG_HOLD_MS,
            );
        }
        if (event === 'win') onWin(index);
    };

    const winner = duel.winner === null ? null : players[duel.winner];

    const half = (index, side) => {
        const p = players[index];
        const me = duel.players[index];
        const q = me.question;
        return (
            <div className={`duel-half ${side}`}>
                <div className="duel-head">
                    <Character id={p.character} size={40} {...lookOf(p)} />
                    <span className="duel-name">{p.name}</span>
                    <span className="duel-score" aria-label={`${me.score}/${DUEL_TARGET}`}>
                        {Array.from({ length: DUEL_TARGET }, (_, i) => (
                            <span key={i} className={`duel-dot${i < me.score ? ' filled' : ''}`} />
                        ))}
                    </span>
                </div>
                {winner ? (
                    <div className="duel-result">
                        <Character id={winner.character} size={80} {...lookOf(winner)} />
                        <div className="duel-trophy">{D.trophyFor.replace('{name}', winner.name)}</div>
                        <div className="duel-result-buttons">
                            <button type="button" className="sticker-btn primary" onClick={onAgain}>{D.again}</button>
                            <button type="button" className="sticker-btn" onClick={onExit}>{D.home}</button>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="exercise-display duel-card" dir="ltr">
                            {q.a} {q.op} {q.b} = <span className="answer-slot">?</span>
                        </div>
                        <div className="duel-tiles">
                            <ChoiceTiles choices={q.choices} onPointerPick={(v) => answer(index, v)} disabled={held[index]} />
                            {held[index] && <div className="duel-wait">{D.wait}</div>}
                        </div>
                    </>
                )}
            </div>
        );
    };

    return (
        <div className="screen duel">
            {half(1, 'top')}
            <div className="duel-middle">
                <button type="button" className="sticker-btn small" aria-label={D.exitAria} onClick={onExit}>✕</button>
            </div>
            {half(0, 'bottom')}
        </div>
    );
}
