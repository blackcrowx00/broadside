// The sail patterns a ship's badge earns (BDG-3): which sail pixels take the trim colour.
// (x, y) are the ship drawing's own pixels, so a pattern stays put on the sails.
const mod = (a, n) => ((a % n) + n) % n;
export const PATTERNS = {
  slashes: (x, y) => mod(x + y, 6) < 2,
  patches: (x, y) => mod((x >> 2) * 7 + (y >> 2) * 5, 9) < 3,
  hoops: (x, y) => mod(y, 5) < 2,
  checks: (x, y) => mod(Math.floor(x / 3) + Math.floor(y / 3), 2) === 0,
  waves: (x, y) => mod(y + Math.abs(mod(x, 8) - 4), 6) < 2,
  dots: (x, y) => mod(x + (mod(y, 8) < 4 ? 0 : 3), 6) < 2 && mod(y, 4) < 2,
  net: (x, y) => mod(x + y, 6) === 0 || mod(x - y, 6) === 0,
  diamonds: (x, y) => Math.abs(mod(x, 8) - 4) + Math.abs(mod(y, 8) - 4) <= 2,
  stars: (x, y) => { const k = Math.floor(mod(y, 12) / 6) * 4, u = mod(x + k, 8) - 3, v = mod(y, 6) - 2; return Math.abs(u) + Math.abs(v) <= 1; },
  chevrons: (x, y) => mod(y - Math.abs(mod(x, 10) - 5), 6) < 2,
  pinstripes: (x, y) => mod(x, 3) === 0,
  mist: (x, y) => mod(x + y, 2) === 0 && mod(y, 6) < 4,
};
// Sail codes to the trim's, dark to light.
export const TO_TRIM = { c: 'p', s: 'P', S: 'P', E: 'l' };
// CPT-9: golden sails, the whole cloth in gold with a bright sheen across it. None of these codes is a dye's, so sail paint leaves them be.
const GOLD = { c: 'y', s: 'Y', S: 'u', E: 'F' }, SHEEN = { c: 'Y', s: 'u', S: 'F', E: 'F' };
export const goldCloth = (c, x, y) => (mod(x + 2 * y, 13) < 4 ? SHEEN : GOLD)[c];
