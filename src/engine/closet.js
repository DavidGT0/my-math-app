// The closet: items to dress the character (one per slot), bought with stars,
// and how big the character has grown from the stars collected over all time.
import { isWorldComplete } from './journey';

export const SLOTS = ['head', 'face', 'neck'];

export const ITEMS = [
  { id: 'partyHat', slot: 'head', price: 10 },
  { id: 'cap', slot: 'head', price: 15 },
  { id: 'flower', slot: 'head', price: 15 },
  { id: 'beanie', slot: 'head', price: 20 },
  { id: 'crown', slot: 'head', price: 60 },
  { id: 'sunglasses', slot: 'face', price: 20 },
  { id: 'roundGlasses', slot: 'face', price: 15 },
  { id: 'heartGlasses', slot: 'face', price: 30 },
  { id: 'bowTie', slot: 'neck', price: 10 },
  { id: 'scarf', slot: 'neck', price: 15 },
  { id: 'necklace', slot: 'neck', price: 25 },
  { id: 'medal', slot: 'neck', price: 40 },
  // Never sold: each one is the prize for finishing its world.
  { id: 'leafCrown', slot: 'head', world: 'forest' },
  { id: 'shellNecklace', slot: 'neck', world: 'sea' },
  { id: 'starGlasses', slot: 'face', world: 'space' },
];

export const GROWTH_AT = { medium: 30, large: 100 };

export function itemById(id) {
  return ITEMS.find((i) => i.id === id);
}

/** Growth uses all-time stars, so spending in the closet never shrinks the character. */
export function growthOf(total) {
  if (total >= GROWTH_AT.large) return 'large';
  if (total >= GROWTH_AT.medium) return 'medium';
  return 'small';
}

export function createCloset() {
  return { owned: [], worn: { head: null, face: null, neck: null } };
}

export function isUnlocked(closet, journey, id) {
  const item = itemById(id);
  if (!item) return false;
  return item.world ? isWorldComplete(journey, item.world) : closet.owned.includes(id);
}

export function normalizeCloset(raw) {
  const closet = createCloset();
  if (!raw || typeof raw !== 'object') return closet;
  if (Array.isArray(raw.owned)) {
    closet.owned = [...new Set(raw.owned.filter((id) => itemById(id) && !itemById(id).world))];
  }
  const worn = raw.worn && typeof raw.worn === 'object' ? raw.worn : {};
  for (const slot of SLOTS) {
    const item = itemById(worn[slot]);
    if (item && item.slot === slot && (item.world || closet.owned.includes(item.id))) closet.worn[slot] = item.id;
  }
  return closet;
}

/** The worn items that may be shown right now (a special only once its world is finished). */
export function wornItems(closet, journey) {
  const out = {};
  for (const slot of SLOTS) {
    const id = closet.worn[slot];
    out[slot] = id && isUnlocked(closet, journey, id) ? id : null;
  }
  return out;
}

/** How a player's character looks right now: its growth and the items to draw. */
export function lookOf(profile) {
  return { growth: growthOf(profile.stars.total), worn: wornItems(profile.closet, profile.journey) };
}
