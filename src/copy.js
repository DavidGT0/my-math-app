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
    timerAria: 'טיימר',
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
    stagesDone: '{done} / {total} שלבים',
    backAria: 'חזרה',
    starsAria: 'כוכבים: {n}',
    stageAria: 'שלב {n}',
    stageDoneAria: 'שלב {n}, ⭐ {stars}',
    stageLockedAria: 'שלב {n}, נעול',
    gained: '\u200E+{n} ⭐',
    chest: '🎁 מצאנו אוצר! \u200E+{n} ⭐',
    worldDone: 'סיימנו את כל העולם! 🏆',
    worldDoneBadge: '🏆',
};

export const CLOSET_COPY = {
    closet: '👕 ארון',
    title: 'הארון שלנו',
    slots: { head: 'על הראש', face: 'על הפנים', neck: 'על הצוואר' },
    buyConfirm: 'לקנות ב-{price} ⭐?',
    buy: 'לקנות',
    cancel: 'ביטול',
    needMore: 'עוד {n} ⭐ ונוכל לקנות!',
    specialLocked: 'פריט מיוחד: מסיימים את עולם {world}',
    worlds: { forest: 'היער', sea: 'הים', space: 'החלל' },
    grew: 'הדמות שלנו גדלה! 🌱',
    special: 'קיבלנו פריט מיוחד לארון! 🎁',
    stateWorn: 'עלינו עכשיו',
    stateOwned: 'שלנו',
    stateLocked: 'נעול',
    statePrice: '{price} ⭐',
    itemLabels: {
        partyHat: 'כובע מסיבה',
        cap: 'כובע מצחייה',
        flower: 'פרח',
        beanie: 'כובע צמר',
        crown: 'כתר',
        sunglasses: 'משקפי שמש',
        roundGlasses: 'משקפיים עגולים',
        heartGlasses: 'משקפי לבבות',
        bowTie: 'פפיון',
        scarf: 'צעיף',
        necklace: 'שרשרת',
        medal: 'מדליה',
        leafCrown: 'זר עלים',
        shellNecklace: 'שרשרת צדפים',
        starGlasses: 'משקפי כוכבים',
    },
};

// Stories are told about the player's character in the third person (spec section 2).
// {to} = "ל" + the character's name, {the} = "ה" + the name. All four names are masculine nouns.
export const PUZZLE_COPY = {
    prompts: { missing: 'איזה מספר חסר?', sequence: 'מה המספר הבא?', story: 'סיפור קטן 📖' },
    objects: { fish: 'דגים', apple: 'תפוחים', ball: 'כדורים', star: 'כוכבים', cookie: 'עוגיות', flower: 'פרחים' },
    stories: {
        '+': [
            '{to} היו {a} {things}, וקיבל עוד {b}. כמה {things} יש לו עכשיו?',
            '{the} מצא {a} {things} בבוקר ועוד {b} בערב. כמה {things} מצא בסך הכול?',
            '{to} היו {a} {things} בקופסה. חבר הכניס לקופסה עוד {b}. כמה {things} יש בקופסה?',
            '{the} אסף {a} {things}, ואחר כך אסף עוד {b}. כמה {things} אסף?',
            'על השולחן של {the} היו {a} {things}, והוא הוסיף עוד {b}. כמה {things} יש על השולחן?',
        ],
        '-': [
            '{to} היו {a} {things}. הוא נתן {b} לחבר. כמה {things} נשארו לו?',
            '{to} היו {a} {things}. {b} {things} נפלו ואבדו. כמה {things} נשארו?',
            '{the} אסף {a} {things} ונתן {b} לחברים. כמה {things} נשארו לו?',
            'בקופסה של {the} היו {a} {things}. הוא הוציא {b}. כמה {things} נשארו בקופסה?',
            '{the} ראה {a} {things} על השולחן. {b} {things} נלקחו. כמה {things} נשארו על השולחן?',
        ],
        '×': [
            '{to} יש {a} קופסאות, ובכל קופסה {b} {things}. כמה {things} יש לו בסך הכול?',
            '{the} סידר {a} שורות, ובכל שורה {b} {things}. כמה {things} סידר?',
            '{the} קיבל {b} {things} בכל יום, במשך {a} ימים. כמה {things} קיבל?',
        ],
        '÷': [
            '{the} חילק {a} {things} שווה בשווה ל-{b} חברים. כמה {things} קיבל כל חבר?',
            '{the} סידר {a} {things} באופן שווה ב-{b} קופסאות. כמה {things} יש בכל קופסה?',
            '{the} רוצה לשים {a} {things} ב-{b} שורות שוות. כמה {things} יהיו בכל שורה?',
        ],
    },
};

export const DUEL_COPY = {
    duel: '⚔️ דו-קרב',
    pickOpponent: 'עם מי נשחק?',
    firstTo: '10 תשובות נכונות ראשונות = גביע! 🏆',
    wait: 'רגע... 🙂',
    trophyFor: '🏆 הגביע של {name}!',
    again: 'עוד סיבוב',
    home: 'הביתה',
    exitAria: 'יציאה',
    backAria: 'חזרה',
    trophiesAria: 'גביעים: {n}',
};
