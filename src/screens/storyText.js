import { CHARACTERS } from '../art/characters';
import { PUZZLE_COPY as P } from '../copy';

/** The story sentence for a story question, about the player's character. */
export function storyText(question, characterId) {
    const name = (CHARACTERS.find((c) => c.id === characterId) ?? CHARACTERS[0]).label;
    const template = P.stories[question.op][question.template] ?? P.stories[question.op][0];
    return template
        .replaceAll('{to}', `ל${name}`)
        .replaceAll('{the}', `ה${name}`)
        .replaceAll('{a}', question.a)
        .replaceAll('{b}', question.b)
        .replaceAll('{things}', P.objects[question.object]);
}
