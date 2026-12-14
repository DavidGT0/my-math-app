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
import { onBackWhileOpen } from '../components/backHandlers';
import { STAGE_COPY as T, JOURNEY_COPY as J, CLOSET_COPY as C } from '../copy';

const CORRECT_PAUSE_MS = 600;
const REVEAL_PAUSE_MS = 1800;
// A wrong tile shakes for this long before its slot empties.
const LEAVE_MS = 450;
const pickPhrase = (list) => list[Math.floor(Math.random() * list.length)];

// One stage of 8 questions. It cannot be failed: a miss is retried, two misses show the answer
// and the question comes back later. Leaving in the middle saves nothing.
export default function Stage({ profile, place, onComplete, onExit }) {
    const [stage, setStageState] = useState(() => startStage(planStage(profile.brain)));
    // Read by answer handlers, so a burst of keys sees the latest question and pause.
    const stageRef = useRef(stage);
    const pausedRef = useRef(false);
    const setStage = useCallback((value) => { stageRef.current = value; setStageState(value); }, []);
    // While a pause runs, the question stays on screen with its answer, and input is locked.
    const [pause, setPause] = useState(null);
    const [typed, setTypedState] = useState('');
    // Read by key handlers, so keys arriving faster than a re-render still add up.
    const typedRef = useRef('');
    const setTyped = useCallback((value) => { typedRef.current = value; setTypedState(value); }, []);
    // Wrong tiles still shaking before they leave: [{ qid, value }].
    const [leaving, setLeaving] = useState([]);
    // All questions are answered; only the last pause is left before the summary.
    const [completed, setCompleted] = useState(false);
    // What this stage paid, computed from the profile as it was before recording.
    const [reward, setReward] = useState(null);
    const [feedback, setFeedback] = useState({ text: T.start, type: '', id: 0 });
    const timerRef = useRef(null);
    const leaveTimersRef = useRef([]);
    const reportedRef = useRef(false);
    // What ends the running pause early (only used after the last answer).
    const endPauseRef = useRef(null);

    useEffect(() => () => {
        clearTimeout(timerRef.current);
        leaveTimersRef.current.forEach(clearTimeout);
    }, []);

    const question = pause ? pause.question : currentQuestion(stage);
    const finished = !pause && isStageDone(stage);

    const submit = useCallback((value) => {
        const stage = stageRef.current;
        const question = currentQuestion(stage);
        if (pausedRef.current || !question) return;
        const { state: next, event, comesBack } = stageAnswer(stage, value);
        setTyped('');
        const say = (text, type) => setFeedback((f) => ({ text, type, id: f.id + 1 }));

        if (isStageDone(next) && !reportedRef.current) {
            reportedRef.current = true;
            setCompleted(true);
            const summary = stageResults(next);
            if (place) setReward(stageReward(profile, { ...place, stars: summary.stars }));
            onComplete(summary);
        }
        const isCorrect = event === 'correct';
        if (!isCorrect && question.mode !== 'pad') {
            const gone = { qid: question.id, value };
            setLeaving((l) => [...l, gone]);
            leaveTimersRef.current.push(setTimeout(() => setLeaving((l) => l.filter((x) => x !== gone)), LEAVE_MS));
        }
        if (event === 'wrong') {
            say(pickPhrase(T.wrong), 'error');
            setStage(next);
            return;
        }
        const revealText = (comesBack ? T.reveal : T.revealFinal).replace('{answer}', question.answer);
        say(isCorrect ? pickPhrase(T.correct) : revealText, isCorrect ? 'success' : 'reveal');
        // During a reveal the second wrong tile leaves too; only the others stay.
        const remaining = isCorrect ? stage.remainingChoices : stage.remainingChoices?.filter((c) => c !== value);
        pausedRef.current = true;
        setPause({ question, remaining });
        const endPause = () => {
            clearTimeout(timerRef.current);
            endPauseRef.current = null;
            pausedRef.current = false;
            setStage(next);
            setPause(null);
        };
        endPauseRef.current = endPause;
        timerRef.current = setTimeout(endPause, isCorrect ? CORRECT_PAUSE_MS : REVEAL_PAUSE_MS);
    }, [onComplete, place, profile, setTyped, setStage]);

    const pressKey = useCallback((key) => {
        if (pausedRef.current) return;
        if (key === 'ok') {
            if (typedRef.current !== '') submit(Number(typedRef.current));
            return;
        }
        setTyped(applyKey(typedRef.current, key));
    }, [submit, setTyped]);

    // After the last answer, ✕ or the back button skips the pause and shows the summary,
    // so the stars and the chest are always seen.
    const showSummaryNow = useCallback(() => endPauseRef.current?.(), []);
    const lastPause = completed && Boolean(pause);
    useEffect(() => (lastPause ? onBackWhileOpen(showSummaryNow) : undefined), [lastPause, showSummaryNow]);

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
        const lines = [reward?.gained > 0, reward?.chestBonus > 0, reward?.worldComplete, reward?.grew, reward?.special].filter(Boolean).length;
        return (
            // With three reward lines or more (the end of a world), everything gets smaller so it all fits.
            <div className={`screen stage-summary${lines >= 3 ? ' many' : ''}`}>
                <div className="summary-stars">
                    {[1, 2, 3].map((n) => <span key={n} className={n <= stars ? 'star' : 'star faded'}>⭐</span>)}
                </div>
                <Character id={profile.character} size={140} {...lookOf(profile)} />
                <h1 className="screen-title">{T.doneTitle}</h1>
                {reward?.gained > 0 && <div className="reward-line">{J.gained.replace('{n}', reward.gained)}</div>}
                {reward?.chestBonus > 0 && <div className="reward-line chest-line">{J.chest.replace('{n}', reward.chestBonus)}</div>}
                {reward?.worldComplete && <div className="reward-line">{J.worldDone}</div>}
                {reward?.grew && <div className="reward-line">{C.grew}</div>}
                {reward?.special && <div className="reward-line chest-line">{C.special}</div>}
                <button type="button" className="sticker-btn primary big summary-continue" onClick={onExit}>{T.continue}</button>
            </div>
        );
    }

    const slot = pause ? question.answer : (typed || '?');
    const remaining = pause ? pause.remaining : stage.remainingChoices;
    // A wrong pad answer shakes the card; a wrong tile shakes by itself.
    const cardMotion = feedback.type === 'error' && padMode ? 'shake' : feedback.type === 'success' ? 'pop' : '';
    const leavingHere = leaving.filter((l) => l.qid === question.id).map((l) => l.value);

    return (
        <div className="screen stage">
            <div className="stage-top">
                <button type="button" className="sticker-btn small" aria-label={T.exitAria} onClick={lastPause ? showSummaryNow : onExit}>✕</button>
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
                        choices={question.choices.map((c) => (remaining?.includes(c) || leavingHere.includes(c) ? c : null))}
                        leaving={leavingHere}
                        onPick={submit}
                        disabled={Boolean(pause)}
                    />
                )}
        </div>
    );
}
