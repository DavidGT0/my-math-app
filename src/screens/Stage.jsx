import { useCallback, useEffect, useRef, useState } from 'react';
import Character from '../art/Character';
import { lookOf } from '../engine/closet';
import ChoiceTiles from '../components/ChoiceTiles';
import PuzzleCard from './PuzzleCard';
import NumberPad from '../components/NumberPad';
import { planStage, STAGE_SIZE } from '../engine/brain';
import { startStage, stageAnswer, currentQuestion, isStageDone, stageResults, questionSize } from '../engine/stage';
import { applyKey, handlePhysicalKey } from '../engine/numberPad';
import { stageReward } from '../engine/state';
import { STAGE_COPY as T, JOURNEY_COPY as J, CLOSET_COPY as C } from '../copy';

const CORRECT_PAUSE_MS = 600;
const REVEAL_PAUSE_MS = 1800;
const pickPhrase = (list) => list[Math.floor(Math.random() * list.length)];

// One stage of 8 questions. It cannot be failed: a miss is retried, two misses show the answer
// and the question comes back later. Leaving in the middle saves nothing.
export default function Stage({ profile, place, onComplete, onExit }) {
    const [stage, setStage] = useState(() => startStage(planStage(profile.brain)));
    // While a pause runs, the question stays on screen with its answer, and input is locked.
    const [pause, setPause] = useState(null);
    const [typed, setTyped] = useState('');
    // What this stage paid, computed from the profile as it was before recording.
    const [reward, setReward] = useState(null);
    const [feedback, setFeedback] = useState({ text: T.start, type: '', id: 0 });
    const timerRef = useRef(null);
    const reportedRef = useRef(false);

    useEffect(() => () => clearTimeout(timerRef.current), []);

    const question = pause ? pause.question : currentQuestion(stage);
    const finished = !pause && isStageDone(stage);

    const submit = useCallback((value) => {
        if (pause || !question) return;
        const { state: next, event, comesBack } = stageAnswer(stage, value);
        setTyped('');
        const say = (text, type) => setFeedback((f) => ({ text, type, id: f.id + 1 }));

        if (isStageDone(next) && !reportedRef.current) {
            reportedRef.current = true;
            const summary = stageResults(next);
            if (place) setReward(stageReward(profile, { ...place, stars: summary.stars }));
            onComplete(summary);
        }
        if (event === 'wrong') {
            say(pickPhrase(T.wrong), 'error');
            setStage(next);
            return;
        }
        const isCorrect = event === 'correct';
        const revealText = (comesBack ? T.reveal : T.revealFinal).replace('{answer}', question.answer);
        say(isCorrect ? pickPhrase(T.correct) : revealText, isCorrect ? 'success' : 'reveal');
        setPause({ question, remaining: stage.remainingChoices });
        timerRef.current = setTimeout(() => {
            setStage(next);
            setPause(null);
        }, isCorrect ? CORRECT_PAUSE_MS : REVEAL_PAUSE_MS);
    }, [pause, question, stage, onComplete, place, profile]);

    const pressKey = useCallback((key) => {
        if (pause) return;
        if (key === 'ok') {
            if (typed !== '') submit(Number(typed));
            return;
        }
        setTyped((t) => applyKey(t, key));
    }, [pause, typed, submit]);

    const padMode = question?.mode === 'pad';

    // A physical keyboard also works in pad mode (website on a computer).
    useEffect(() => {
        if (!padMode || finished) return undefined;
        const onKeyDown = (e) => handlePhysicalKey(e, pressKey);
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [padMode, finished, pressKey]);

    if (finished) {
        const { stars } = stageResults(stage);
        return (
            <div className="screen stage-summary">
                <div className="summary-stars">
                    {[1, 2, 3].map((n) => <span key={n} className={n <= stars ? 'star' : 'star faded'}>⭐</span>)}
                </div>
                <Character id={profile.character} size={140} {...lookOf(profile)} />
                <h1 className="screen-title">{T.doneTitle}</h1>
                {reward?.gained > 0 && <div className="reward-line">{J.gained.replace('{n}', reward.gained)}</div>}
                {reward?.chestBonus > 0 && <div className="reward-line chest-line">{J.chest}</div>}
                {reward?.worldComplete && <div className="reward-line">{J.worldDone}</div>}
                {reward?.grew && <div className="reward-line">{C.grew}</div>}
                {reward?.special && <div className="reward-line chest-line">{C.special}</div>}
                <button type="button" className="sticker-btn primary big summary-continue" onClick={onExit}>{T.continue}</button>
            </div>
        );
    }

    const slot = pause ? question.answer : (typed || '?');
    const remaining = pause ? pause.remaining : stage.remainingChoices;
    const cardMotion = feedback.type === 'error' ? 'shake' : feedback.type === 'success' ? 'pop' : '';

    return (
        <div className="screen stage">
            <div className="stage-top">
                <button type="button" className="sticker-btn small" aria-label={T.exitAria} onClick={onExit}>✕</button>
                <div className="progress">
                    {Array.from({ length: STAGE_SIZE }, (_, i) => (
                        <span key={i} className={`seg ${i < stage.done ? 'filled' : ''}`} />
                    ))}
                </div>
            </div>

            {question.kind && question.kind !== 'exercise'
                ? (
                    <div key={feedback.id} className={`puzzle-wrap ${cardMotion}`}>
                        <PuzzleCard question={question} slot={slot} sizeClass={questionSize(question, typed.length)} characterId={profile.character} />
                    </div>
                )
                : (
                    <div key={feedback.id} className={`exercise-display stage-card ${questionSize(question, typed.length)} ${cardMotion}`} dir="ltr">
                        {question.a} {question.op} {question.b} = <span className="answer-slot">{slot}</span>
                    </div>
                )}

            <div className="pet stage-pet">
                {/* Keyed by the feedback, so the character jumps again on every right answer. */}
                <span key={feedback.id} className={`pet-body${feedback.type === 'success' ? ' cheer' : ''}`}>
                    <Character id={profile.character} size={110} {...lookOf(profile)} />
                </span>
                <span className={`bubble ${feedback.type}`}>{feedback.text}</span>
            </div>

            {padMode
                ? <NumberPad onKey={pressKey} disabled={Boolean(pause)} deleteLabel={T.deleteAria} okLabel={T.checkAria} />
                : (
                    <ChoiceTiles
                        choices={question.choices.map((c) => (remaining?.includes(c) ? c : null))}
                        onPick={submit}
                        disabled={Boolean(pause)}
                    />
                )}
        </div>
    );
}
