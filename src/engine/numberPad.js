// Pure key handling for the custom number pad.
export const MAX_DIGITS = 5;

export function applyKey(value, key) {
    if (key === 'del') return value.slice(0, -1);
    if (!/^[0-9]$/.test(key)) return value;
    if (value === '0') return key;
    if (value.length >= MAX_DIGITS) return value;
    return value + key;
}
