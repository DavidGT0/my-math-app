// All user-facing text of the adventure screens. Wording works for boys and girls alike:
// the "we" form, nouns and infinitives, never "נסה"/"לחץ"/"אתה" (spec section 2, checked by copy.test.js).

export const PROFILE_COPY = {
    pickerTitle: 'מי משחק?',
    welcome: 'ברוכים הבאים! 🎈',
    createTitle: 'נכיר! 🎈',
    editTitle: 'עריכה ✏️',
    nameLabel: 'השם:',
    namePlaceholder: 'שם או כינוי',
    gradeLabel: 'כיתה:',
    characterLabel: 'דמות:',
    grades: ["א'", "ב'", "ג'", "ד'", "ה'", "ו'"],
    save: 'שמירה',
    cancel: 'ביטול',
    delete: 'מחיקה 🗑️',
    deleteConfirm: 'למחוק את {name}? כל ההתקדמות תימחק.',
    deleteConfirmLabel: 'מחיקה',
    editAria: 'עריכה',
    addAria: 'הוספה',
    switchPlayer: '👥 מי משחק?',
    freePractice: '🎯 תרגול חופשי',
    errors: {
        'name-empty': 'צריך שם 🙂',
        'name-too-long': 'עד 12 אותיות',
        'name-taken': 'השם הזה כבר קיים',
        other: 'משהו השתבש',
    },
};

export const FREE_PRACTICE_COPY = {
    title: 'חשבון בכיף! 🎈',
    best: 'שיא נוכחי: ⭐',
    timerLabel: 'טיימר:',
    timerOn: 'פעיל',
    timerOff: 'כבוי',
    start: 'קדימה לשחק! 🚀',
    ready: 'יאללה, נתחיל! 🚀',
    correct: 'כל הכבוד! 🏆',
    wrong: 'ננסה שוב! 💪',
    stop: 'סיום 🛑',
    homeAria: 'הביתה',
    deleteAria: 'מחיקה',
    checkAria: 'בדיקה',
};

export const STAGE_COPY = {
    exitAria: 'יציאה',
    correct: ['הצלחנו! 🎉', 'יש! ⭐', 'איזה יופי! 💪', 'מעולה! 🌟'],
    wrong: ['כמעט! ננסה שוב? 🙂', 'עוד ניסיון קטן 💪'],
    reveal: 'התשובה היא {answer}. נחזור אליה עוד מעט 💡',
    revealFinal: 'התשובה היא {answer} 💡',
    start: 'יאללה, נתחיל! 🚀',
    doneTitle: 'איזה יופי, סיימנו! 🎉',
    continue: 'המשך',
    deleteAria: 'מחיקה',
    checkAria: 'בדיקה',
};

export const JOURNEY_COPY = {
    journey: '🗺️ מסע',
    pickWorld: 'לאן נצא היום?',
    worlds: { forest: '🌳 יער', sea: '🌊 ים', space: '🚀 חלל' },
    stagesDone: '{done} / 30 שלבים',
    backAria: 'חזרה',
    starsAria: 'כוכבים',
    gained: '\u200E+{n} ⭐',
    chest: '🎁 מצאנו אוצר! \u200E+5 ⭐',
    worldDone: 'סיימנו את כל העולם! 🏆',
    worldDoneBadge: '🏆',
};
