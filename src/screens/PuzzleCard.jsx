import StoryObject from '../art/objects';
import { PUZZLE_COPY as P } from '../copy';
import { storyText } from './storyText';

const PICTURE_MAX = 10;

function StoryPictures({ question }) {
    const { op, a, b, object } = question;
    if ((op !== '+' && op !== '-') || a > PICTURE_MAX || b > PICTURE_MAX) return null;
    const row = (count, fadedFrom = Infinity) => Array.from({ length: count }, (_, i) => (
        <StoryObject key={i} id={object} faded={i >= fadedFrom} />
    ));
    return (
        <div className="story-pictures" dir="ltr" aria-hidden="true">
            {op === '+'
                ? <><span className="story-group">{row(a)}</span><span className="story-plus">+</span><span className="story-group">{row(b)}</span></>
                : <span className="story-group">{row(a, a - b)}</span>}
        </div>
    );
}

// A puzzle question: the missing number, what comes next, or a short story.
export default function PuzzleCard({ question, slot, sizeClass = '', characterId }) {
    const answer = <span className="answer-slot">{slot}</span>;
    let body;
    if (question.kind === 'missing') {
        const { op, a, b, result, hide } = question;
        body = (
            <div className={`exercise-display stage-card ${sizeClass}`} dir="ltr">
                {hide === 'a' ? answer : a} {op} {hide === 'b' ? answer : b} = {result}
            </div>
        );
    } else if (question.kind === 'sequence') {
        body = (
            <div className={`sequence-row ${sizeClass}`} dir="ltr">
                {question.terms.map((t, i) => <span key={i} className="seq-chip">{t}</span>)}
                <span className="seq-chip answer-chip">{answer}</span>
            </div>
        );
    } else {
        body = (
            <div className="story-card">
                <p className="story-text">{storyText(question, characterId)}</p>
                <StoryPictures question={question} />
                <div className="story-answer" dir="ltr">= {answer}</div>
            </div>
        );
    }
    return (
        <div className="puzzle-card">
            <div className="puzzle-prompt">{P.prompts[question.kind]}</div>
            {body}
        </div>
    );
}
