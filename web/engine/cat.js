// The Ship's Cat (CAT rules). Pure: how it follows the pirate about the island, and what it owns and wears.
//
// The save's `cat` is { own: [thingId], hat, bow }, there only once something is bought.
import { blocked } from './walk.js';

const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const createCat = me => ({ x: me.x - 16, y: me.y + 3, face: 0, moving: false, still: 0, trail: [] });
export const catSits = (data, c) => c.still >= data.cat.sitSec * data.sim.tickHz;

// CAT-1: one tick. It walks where the pirate walked, so never through anything; if nothing is between them, straight to them.
export function catStep(s) {
  const { cat: c, me, data } = s, K = data.cat, last = c.trail[c.trail.length - 1] || c;
  if (far(last, me) >= 4) c.trail.push({ x: me.x, y: me.y });
  if (clear(s.map, c, me)) c.trail = [{ x: me.x, y: me.y }];
  let left = 0, at = c; for (const p of c.trail) { left += far(at, p); at = p; }
  c.moving = left > (c.moving ? K.gapPx : K.startPx);
  if (!c.moving) { c.still++; return; }
  c.still = 0;
  let go = data.foot.speedPxPerSec * K.speedTimes / data.sim.tickHz;
  while (go > 0 && c.trail.length) {
    const p = c.trail[0], d = far(c, p);
    if (d > 0.01) c.face = Math.atan2(p.y - c.y, p.x - c.x);
    if (d <= go) { c.x = p.x; c.y = p.y; c.trail.shift(); go -= d; } else { c.x += (p.x - c.x) * go / d; c.y += (p.y - c.y) * go / d; go = 0; }
  }
}
function clear(map, a, b) {
  const n = Math.ceil(far(a, b) / 2);
  for (let k = 0; k <= n; k++) { const x = a.x + (b.x - a.x) * k / (n || 1), y = a.y + (b.y - a.y) * k / (n || 1); for (const [i, j] of [[4, 4], [-4, 4], [4, -4], [-4, -4]]) if (blocked(map, x + i, y + j)) return false; }
  return true;
}

// CAT-3, CAT-4: the save's record made safe. A newer game's things are kept.
export function cleanCat(data, v) {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {}, own = [...new Set((Array.isArray(o.own) ? o.own : []).filter(id => typeof id === 'string' && id))];
  const on = kind => (own.includes(o[kind]) && has(data, o[kind]) && data.cat.things[o[kind]].kind === kind ? o[kind] : '');
  return { own, hat: on('hat'), bow: on('bow') };
}
const has = (data, id) => typeof id === 'string' && Object.hasOwn(data.cat.things, id);

// Buy a thing, once; it goes on at once. { bank, cost } or { error }: 'unknown', 'owned' or 'short'.
export function buyThing(data, bank, id) {
  if (!has(data, id)) return { error: 'unknown' };
  const c = cleanCat(data, bank.cat), { price, kind } = data.cat.things[id];
  if (c.own.includes(id)) return { error: 'owned' };
  if (bank.doubloons < price) return { error: 'short', short: price - bank.doubloons };
  return { bank: { ...bank, doubloons: bank.doubloons - price, cat: { ...c, own: [...c.own, id], [kind]: id } }, cost: price };
}
// Put an owned thing on, in place of the other hat or bow, or take it off. { bank, on } or { error }.
export function wearThing(data, bank, id) {
  if (!has(data, id)) return { error: 'unknown' };
  const c = cleanCat(data, bank.cat), { kind } = data.cat.things[id], on = c[kind] !== id;
  if (!c.own.includes(id)) return { error: 'notOwned' };
  return { bank: { ...bank, cat: { ...c, [kind]: on ? id : '' } }, on };
}
