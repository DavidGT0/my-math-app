// Where closet items sit and how far each drawing reaches, so a test can prove that
// every item stays inside the 100×100 character canvas and inside its closet tile.

// [x, y, scale] per slot, on the 100×100 canvas.
export const ANCHORS = {
    cat: { head: [50, 27, 1], face: [50, 43, 1], neck: [50, 68, 1] },
    dino: { head: [52, 33, 0.9], face: [65, 58, 0.8], neck: [60, 81, 0.85] },
    robot: { head: [50, 28, 1], face: [50, 42, 1.1], neck: [50, 67, 1] },
    owl: { head: [50, 27, 1], face: [50, 45, 1.3], neck: [50, 66, 1] },
};

export const GROWTH_SCALE = { small: 0.78, medium: 0.9, large: 1 };

// The drawing grows and shrinks around this point (the character's feet).
export const GROWTH_ORIGIN = [50, 95];

// Closet tile picture boxes: [minX, minY, width, height] per slot.
export const ICON_BOX = { head: [-24, -30, 55, 40], face: [-22, -20, 44, 40], neck: [-22, -14, 44, 40] };

// [minX, minY, maxX, maxY] of each item drawing around (0, 0), strokes included.
export const ITEM_BOUNDS = {
    partyHat: [-12.5, -26, 12.5, 1.5],
    cap: [-18.5, -22, 30.5, 4.5],
    flower: [-3.5, -20.5, 21.5, 4.5],
    beanie: [-19.5, -26.5, 19.5, 2.5],
    crown: [-16.5, -21.5, 16.5, 1.5],
    leafCrown: [-22.2, -21.5, 22.2, 2.5],
    sunglasses: [-19.5, -7.5, 19.5, 6.5],
    roundGlasses: [-18.5, -8.5, 18.5, 8.5],
    heartGlasses: [-20.5, -8.5, 20.5, 6.5],
    starGlasses: [-20.5, -10.5, 20.5, 8.8],
    bowTie: [-14.5, -8.5, 14.5, 8.5],
    scarf: [-20.5, -6.5, 20.5, 16.5],
    necklace: [-16, -6, 16, 6.2],
    medal: [-10.5, -8.5, 10.5, 19.5],
    shellNecklace: [-16, -6, 16, 13.5],
};
