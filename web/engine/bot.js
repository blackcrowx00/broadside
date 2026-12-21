// A simple autopilot (from the Lab prototype): steer away from nearby foes and
// enemy cannonballs, toward the nearest pickup, and keep circling so the ship
// never parks. In the level-up picker it picks a card (botPick); a chest
// reveal it closes at once (the reward is already applied, CHEST-3). Pure, so Node
// tests, `npm run simulate` and the browser's ?auto=1 all use the same code.
import { queryCircle } from './grid.js';
import { makeRng, streamSeed, rand } from './rng.js';

// How much the bot likes each kind of card (a simple rule, not game data).
const LIKES = { newWeapon: 4, weaponLevel: 3, newCrew: 2, crewLevel: 2, patchHull: 1, goldPouch: 1 };

// A seeded pick: weighted by kind (Patch Hull is liked more when the hull is
// below half), drawn from the bot's own generator, seeded by the run seed and
// the picker's number. It never draws from the game's streams, so a bot run
// gets the same sea and loot as a player who picked the same cards.
export function botPick(s) {
  if (s.mode !== 'levelUp' || !s.picker) return null;
  const cards = s.picker.cards, p = s.ship;
  const w = cards.map(c => (c.kind === 'patchHull' && p.hull < p.maxHull / 2 ? 3 : LIKES[c.kind] || 1));
  const total = w.reduce((a, b) => a + b, 0);
  let roll = rand(makeRng(streamSeed((s.seed ^ Math.imul(s.picker.id, 0x9e3779b1)) >>> 0, 'bot'))) * total;
  let arg = 0;
  while (arg < cards.length - 1 && (roll -= w[arg]) >= 0) arg++;
  return { cmd: 'pick', arg };
}

export function botInput(s) {
  const out = steer(s);
  if (s.mode === 'levelUp') Object.assign(out, botPick(s));
  else if (s.mode === 'chest') out.cmd = 'closeChest';
  return out;
}

function steer(s) {
  const p = s.ship, f = s.foes, out = s.scratch;
  let fx = 0, fy = 0;
  const n = queryCircle(s.grid, f.x, f.y, f.r, p.x, p.y, 90, out, out.length);
  for (let k = 0; k < n; k++) {
    const i = out[k], dx = p.x - f.x[i], dy = p.y - f.y[i], d2 = dx * dx + dy * dy + 1;
    fx += (dx / d2) * 40; fy += (dy / d2) * 40;
  }
  const fs = s.foeShots;
  for (let i = 0; i < fs.n; i++) {
    const dx = p.x - fs.x[i], dy = p.y - fs.y[i], d2 = dx * dx + dy * dy + 1;
    if (d2 < 60 * 60) { fx += (dx / d2) * 30; fy += (dy / d2) * 30; }
  }
  let best = -1, bd = 160 * 160, pool = null;
  for (const pl of [s.chests, s.packs, s.gems, s.coins]) {
    for (let i = 0; i < pl.n; i++) {
      const dx = pl.x[i] - p.x, dy = pl.y[i] - p.y, d2 = dx * dx + dy * dy;
      if (d2 < bd) { bd = d2; best = i; pool = pl; }
    }
  }
  if (pool) {
    const dx = pool.x[best] - p.x, dy = pool.y[best] - p.y, d = Math.sqrt(bd) || 1;
    fx += (dx / d) * 0.6; fy += (dy / d) * 0.6;
  }
  const a = s.tick / 240; // slow circle
  fx += Math.cos(a) * 0.5; fy += Math.sin(a) * 0.5;
  const len = Math.hypot(fx, fy) || 1;
  return { mx: fx / len, my: fy / len };
}
