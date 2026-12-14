import { useCallback, useEffect, useRef, useState } from 'react';
import Character from '../art/Character';
import { lookOf } from '../engine/closet';
import NumberPad from '../components/NumberPad';
import { generateExercise, isCorrect, OPERATORS, RANGES, ROUND_SECONDS } from '../engine/freePractice';
import { applyKey, handlePhysicalKey } from '../engine/numberPad';
import { FREE_PRACTICE_COPY as T } from '../copy';

// Today's game (pick an operation and range, beat the clock), now inside the adventure app.
export default function FreePractice({ profile, onRoundEnd, onExit }) {
    const [difficulty, setDifficulty] = useState(10);
    const [operator, setOperator] = useState('+');
    const [nums, setNumsState] = useState({ n1: 0, n2: 0 });
    // Read by check, so a second answer in a burst of keys is checked against the new exercise.
    const numsRef = useRef(nums);
    const setNums = useCallback((value) => { numsRef.current = value; setNumsState(value); }, []);
    const [score, setScore] = useState(0);
    const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
    const [gameStarted, setGameStarted] = useState(false);
    const [useTimer, setUseTimer] = useState(true);
    const [answer, setAnswerState] = useState('');
    // Read by key handlers, so keys arriving faster than a re-render still add up.
    const answerRef = useRef('');
    const setAnswer = useCallback((value) => { answerRef.current = value; setAnswerState(value); }, []);
    const [feedback, setFeedback] = useState({ text: '', type: '' });

    const startGame = () => {
        setScore(0);
        setTimeLeft(ROUND_SECONDS);
        setAnswer('');
        setFeedback({ text: '', type: '' });
        setNums(generateExercise(difficulty, operator));
        setGameStarted(true);
    };

    // The latest round values, so a timer callback started earlier still reports the final score.
    const roundRef = useRef({ score, useTimer, onRoundEnd });
    useEffect(() => { roundRef.current = { score, useTimer, onRoundEnd }; });

    const endRound = useCallback(() => {
        const { score: finalScore, useTimer: timed, onRoundEnd: report } = roundRef.current;
        setGameStarted(false);
        report({ score: finalScore, timed });
    }, []);

    // Count down by the real clock while a timed round runs, and end the round at zero.
    useEffect(() => {
        if (!gameStarted || !useTimer) return undefined;
        const endsAt = Date.now() + ROUND_SECONDS * 1000;
        const timer = setInterval(() => {
            const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
            setTimeLeft(left);
            if (left === 0) {
                clearInterval(timer);
                endRound();
            }
        }, 250);
        return () => clearInterval(timer);
    }, [gameStarted, useTimer, endRound]);

    const check = useCallback(() => {
        const typed = answerRef.current;
        if (typed === '') return;
        const { n1, n2 } = numsRef.current;
        if (isCorrect(n1, n2, operator, typed)) {
            setScore((s) => s + 1);
            setNums(generateExercise(difficulty, operator));
            setFeedback({ text: T.correct, type: 'success' });
        } else {
            setFeedback({ text: T.wrong, type: 'error' });
        }
        setAnswer('');
    }, [operator, difficulty, setAnswer, setNums]);

    const pressKey = useCallback((key) => {
        if (key === 'ok') { check(); return; }
        setAnswer(applyKey(answerRef.current, key));
        setFeedback({ text: '', type: '' });
    }, [check, setAnswer]);

    // A physical keyboard also works (website on a computer).
    useEffect(() => {
        if (!gameStarted) return undefined;
        const onKeyDown = (e) => handlePhysicalKey(e, pressKey);
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [gameStarted, pressKey]);

    if (!gameStarted) {
        return (
            <div className="screen free-practice">
                <div className="fp-top">
                    <button className="sticker-btn small" aria-label={T.homeAria} onClick={onExit}>🏠</button>
                    <div className="pet">
                        <Character id={profile.character} size={56} {...lookOf(profile)} />
                        <span className="bubble">{T.ready}</span>
                    </div>
                </div>
                <h1 className="game-title">{T.title}</h1>

                {useTimer && <div className="best-score-badge">{T.best} {profile.freePracticeBest}</div>}

                <div className="section-box box-red">
                    {OPERATORS.map((op) => (
                        <button key={op} className={`kid-btn ${operator === op ? 'active' : ''}`} onClick={() => setOperator(op)}>{op}</button>
                    ))}
                </div>

                <div className="section-box box-blue">
                    {RANGES.map((d) => (
                        <button key={d} className={`kid-btn ${difficulty === d ? 'active' : ''}`} onClick={() => setDifficulty(d)}>{d}</button>
                    ))}
                </div>

                <div className="section-box box-yellow">
                    <span className="label-text">{T.timerLabel}</span>
                    <button
                        type="button"
                        role="switch"
                        aria-checked={useTimer}
                        aria-label={T.timerAria}
                        className={`switch ${useTimer ? 'on' : 'off'}`}
                        onClick={() => setUseTimer(!useTimer)}
                    >
                        <span className="handle"></span>
                    </button>
                    <span className="timer-text">{useTimer ? T.timerOn : T.timerOff}</span>
                </div>

                <button className="start-btn-big" onClick={startGame}>{T.start}</button>
            </div>
        );
    }

    return (
        <div className="screen free-practice playing">
            <div className="stats-container">
                <div className="stat-bubble">⭐ {score}</div>
                {useTimer && <div className="stat-bubble timer-bubble">⏱️ {timeLeft}</div>}
            </div>

            <div className="exercise-display" dir="ltr">
                {nums.n1} {operator} {nums.n2} = <span className="answer-slot">{answer || '?'}</span>
            </div>

            <div className="pet">
                <Character id={profile.character} size={56} {...lookOf(profile)} />
                {feedback.text && <span className={`bubble ${feedback.type}`}>{feedback.text}</span>}
            </div>

            <NumberPad onKey={pressKey} deleteLabel={T.deleteAria} okLabel={T.checkAria} />

            <button className="stop-btn-big" onClick={endRound}>{T.stop}</button>
        </div>
    );
}
