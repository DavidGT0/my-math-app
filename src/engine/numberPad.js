// Pure key handling for the custom number pad.
export const MAX_DIGITS = 5;

const PHYSICAL_KEYS = { Backspace: 'del', Enter: 'ok' };

/**
 * Turns a physical keyboard key into a number-pad key. Blocks the browser's default for handled keys,
 * so Enter does not also "click" a pad button that still has focus from a mouse click.
 * @returns {boolean} whether the key was handled
 */
export function handlePhysicalKey(event, onKey) {
    const padKey = /^[0-9]$/.test(event.key) ? event.key : PHYSICAL_KEYS[event.key];
    if (!padKey) return false;
    event.preventDefault();
    onKey(padKey);
    return true;
}

export function applyKey(value, key) {
    if (key === 'del') return value.slice(0, -1);
    if (!/^[0-9]$/.test(key)) return value;
    if (value === '0') return key;
    if (value.length >= MAX_DIGITS) return value;
    return value + key;
}
