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
