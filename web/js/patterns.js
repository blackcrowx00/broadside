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
  mist: (x, y) => mod(x + y, 2) === 0 && mod(y, 6) < 4,
};
// Sail codes to the trim's, dark to light.
export const TO_TRIM = { c: 'p', s: 'P', S: 'P', E: 'l' };
