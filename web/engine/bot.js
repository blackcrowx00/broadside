// A simple autopilot (from the Lab prototype): steer away from nearby foes and
// enemy cannonballs, toward the nearest pickup (and the nearest flotsam crate
// when hurt), and keep circling so the ship
// never parks. In the level-up picker it picks a card (botPick); a chest
// reveal it closes at once (the reward is already applied, CHEST-3). In a
// Storm Front it sails for the Port Buoy; in port it repairs if the hull is low,
// buys what it can afford (a seeded pick) and casts off (botPort); against Fort
// Barnacle it dodges what shows on the water and circles close by (steerFort). Pure, so Node tests, `npm run simulate`
// and the browser's ?auto=1 all use the same code.
import { queryCircle } from './grid.js';
import { MOVE, bossIndex, offerInfo, wrapAngle } from './sim.js';
import { marketHere } from './opensea.js';
import { treasureAfloat } from './treasure.js';
import { bossRushing } from './fort.js';
import { hullBase } from './hulls.js';
import { whirlOpen } from './whirl.js';
import { under } from './attacks.js';
import { makeRng, streamSeed, rand } from './rng.js';

// How much the bot likes each kind of card (a simple rule, not game data).
const LIKES = { newWeapon: 4, weaponLevel: 3, newCrew: 2, crewLevel: 2, patchHull: 1, goldPouch: 1, cursed: 2 };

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

// Bot tuning (how it sails, not game data).
const BOT = { buoyPull: 3, fortRangePx: 75, fortOffPx: 40, seeSec: 0.3, shotLook: 4, repairBelow: 0.6, cratePull: 1.5, treasureHull: 0.6, weedSeePx: 20, weedPush: 0.4, rockSeePx: 8, bombPush: 1.5, whirlHull: 0.5, whirlPull: 3, arenaRangePx: 62, songNearPx: 45, tornadoOffPx: 40, wavePush: 4, waveOffPx: 10 };

// A seeded number in [0, 1) for the bot's own choices (never the game's streams).
const botRand = (s, salt) => rand(makeRng(streamSeed((s.seed ^ Math.imul(salt, 0x9e3779b1)) >>> 0, 'bot')));

// In port: repair while the hull is low, then buy affordable offers one at a
// time (weighted by kind, seeded), then Cast Off (PORT-3). Every command spends
// gold or leaves, so the port always ends.
export function botPort(s) {
  const p = s.ship, d = s.data;
  if (p.hull < p.maxHull * BOT.repairBelow && p.gold >= d.shop.repairPrice) return { cmd: 'repair' };
  const can = [];
  for (let k = 0; k < d.shop.offers; k++) { const o = offerInfo(s, k); if (o && o.canBuy) can.push(k); }
  if (!can.length) return { cmd: 'castOff' };
  const w = can.map(k => LIKES[s.shop.offers[k].kind] || 1), total = w.reduce((a, b) => a + b, 0);
  let roll = botRand(s, s.ports * 1000 + p.gold + 7) * total, j = 0;
  while (j < can.length - 1 && (roll -= w[j]) >= 0) j++;
  return { cmd: 'buy', arg: can[j] };
}

export function botInput(s) {
  if (s.mode === 'port') return { mx: 0, my: 0, ...botPort(s) };
  const out = steer(s);
  if (s.mode === 'levelUp') Object.assign(out, botPick(s));
  else if (s.mode === 'chest') out.cmd = 'closeChest';
  else if (s.mode === 'treasure') out.cmd = s.ship.hull > s.ship.maxHull * BOT.treasureHull ? 'treasureTake' : 'treasureLeave';
  return out;
}

// Steer round rocks and islands (TERR-4), and a little away from seaweed (TERR-3).
function steer(s) {
  const out = steerFreely(s), p = s.ship, R = hullBase(s.data, s.hull).radiusPx;
  let { mx, my } = out;
  if (s.stats.ghost) return out; // HULL-12
  for (const w of s.terrain.all) {
    if (w.kind !== 'seaweed') continue;
    const dx = w.x - p.x, dy = w.y - p.y, d = Math.hypot(dx, dy) || 1;
    if (d < w.r + BOT.weedSeePx && mx * dx + my * dy > 0) { mx -= dx / d * BOT.weedPush; my -= dy / d * BOT.weedPush; }
  }
  const spikes = [];
  if (s.wild) for (let i = 0; i < s.foes.n; i++) if (s.foes.mv[i] === MOVE.spikes) spikes.push({ x: s.foes.x[i], y: s.foes.y[i], r: s.foes.r[i] + 2 }); // WILD-5
  for (const b of [...s.terrain.all, ...spikes]) {
    if (b.kind === 'seaweed') continue;
    const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1, into = (mx * dx + my * dy) / d;
    if (d > b.r + R + BOT.rockSeePx || into <= 0) continue;
    const side = dx * my - dy * mx >= 0 ? 1 : -1;
    mx = -dy / d * side; my = dx / d * side;
  }
  const len = Math.hypot(mx, my) || 1;
  return { mx: mx / len, my: my / len };
}

// In a whirlpool's arena: get out of whatever is about to land, the shortest way; otherwise circle the
// nearest thing that can be hit at a close cannon range, away from the storm round the edge.
function steerArena(s) {
  const p = s.ship, f = s.foes, A = s.arena, R = hullBase(s.data, s.hull).radiusPx + 3, warns = s.warns.filter(w => w.dmg > 0 || w.shape === 'lane');
  if (A.mind.phase === 'ram') for (let i = 0; i < f.n; i++) if (f.uid[i] === A.uid) warns.push({ shape: 'lane', x: f.x[i], y: f.y[i], a: A.mind.a, len: 2 * A.r, wide: 2 * f.r[i] }); // ADM-7
  const bad = (x, y) => warns.some(w => under(w, x, y, R)) || Math.hypot(x - A.x, y - A.y) > A.r - R;
  const clear = (x, y) => { for (let i = 0; i < f.n; i++) if (Math.hypot(f.x[i] - x, f.y[i] - y) < f.r[i] + R) return false; return true; };
  const song = warns.find(w => w.shape === 'arc' && w.spread > Math.PI); // MERM-3: to the middle of the quiet slice, and wait there
  if (song) {
    const a = song.a + Math.PI, d = Math.max(BOT.songNearPx, Math.hypot(p.x - song.x, p.y - song.y)), dx = song.x + Math.cos(a) * d - p.x, dy = song.y + Math.sin(a) * d - p.y, far = Math.hypot(dx, dy);
    return far < 8 ? { mx: 0, my: 0 } : { mx: dx / far, my: dy / far };
  }
  const sides = warns.filter(w => w.shape === 'lane' && w.wide > A.r); // POS-3: into the open lane between the two, the same way
  if (sides.length === 2) {
    const c = Math.cos(sides[0].a), n = Math.sin(sides[0].a), off = -n * ((sides[0].x + sides[1].x) / 2 - p.x) + c * ((sides[0].y + sides[1].y) / 2 - p.y);
    let along = 0;
    for (let k = 0; k <= 8 && !along; k++) for (const w of [k * 12, -k * 12]) { const x = p.x - n * off + c * w, y = p.y + c * off + n * w; if (Math.hypot(x - A.x, y - A.y) < A.r - R && clear(x, y)) { along = w || 1e-3; break; } }
    const dx = -n * off + c * along, dy = c * off + n * along, far = Math.hypot(dx, dy);
    return far < 6 ? { mx: 0, my: 0 } : { mx: dx / far, my: dy / far };
  }
  if (bad(p.x, p.y) || !clear(p.x, p.y)) for (let go = 10; go <= 80; go += 10) for (let k = 0; k < 16; k++) {
    const a = k * Math.PI / 8, mx = Math.cos(a), my = Math.sin(a), x = p.x + mx * go, y = p.y + my * go;
    if (!bad(x, y) && clear(x, y)) return { mx, my };
  }
  let t = -1, bd = Infinity;
  for (let i = 0; i < f.n; i++) { if (f.act[i]) continue; const d = Math.hypot(f.x[i] - p.x, f.y[i] - p.y); if (d < bd) { bd = d; t = i; } }
  const tx = t < 0 ? A.x : f.x[t], ty = t < 0 ? A.y : f.y[t], dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1;
  const radial = Math.max(-1, Math.min(1, (d - BOT.arenaRangePx) / 20));
  let mx = dx / d * radial - dy / d * 0.6, my = dy / d * radial + dx / d * 0.6;
  if (bad(p.x + mx * 14, p.y + my * 14)) { mx = dx / d * radial + dy / d * 0.6; my = dy / d * radial - dx / d * 0.6; }
  if (bad(p.x + mx * 14, p.y + my * 14)) return { mx: 0, my: 0 };
  const len = Math.hypot(mx, my) || 1;
  return { mx: mx / len, my: my / len };
}

// Fort Barnacle (BOSS rules): try each way to sail, and keep the one that meets the least harm in the
// next moments; with nothing to dodge, circle the fort at a close cannon range. Like a person, it only
// reacts to a warning BOT.seeSec after it shows, and sees shots only when they are near in time.
function steerFort(s) {
  const p = s.ship, f = s.foes, fs = s.foeShots, B = s.boss, A = B.arena, hz = s.data.sim.tickHz, R = hullBase(s.data, s.hull).radiusPx, b = bossIndex(s);
  if (b < 0) return { mx: 0, my: 0 };
  const bx = f.x[b], by = f.y[b], dx = bx - p.x, dy = by - p.y, d = Math.hypot(dx, dy) || 1, sp = s.stats.speedPxPerSec;
  const warns = s.warns.filter(w => w.age >= BOT.seeSec * hz && (w.shape === 'lane' || w.shape === 'circle'));
  if (bossRushing(s)) warns.push({ shape: 'lane', x: bx, y: by, a: B.a, len: 2 * A.r, wide: 2 * f.r[b], age: 0, ticks: 1 });
  const gap = s.warns.find(w => w.shape === 'gap' && w.age >= BOT.seeSec * hz);
  // Which way round: with a spiral's turn, or toward the gap; else always the same way.
  let way = 1;
  if (B.attack === 'spiral' && B.phase !== 'rest') way = B.dir;
  if (gap) way = wrapAngle(gap.a - Math.atan2(-dy, -dx)) >= 0 ? 1 : -1;
  const there = gap && Math.abs(wrapAngle(gap.a - Math.atan2(-dy, -dx))) < 0.12;
  const radial = Math.max(-1, Math.min(1, (d - BOT.fortRangePx) / 20)), round = there ? 0 : 1;
  let px = dx / d * radial + dy / d * way * round, py = dy / d * radial - dx / d * way * round;
  const off = Math.hypot(bx - A.x, by - A.y);
  if (off > BOT.fortOffPx && !gap) { // the fort is near the ring: sail to and fro on its open side, never behind it
    const a = Math.atan2(A.y - by, A.x - bx) + Math.sin(s.tick / 100) * 0.9;
    px = bx + Math.cos(a) * BOT.fortRangePx - p.x; py = by + Math.sin(a) * BOT.fortRangePx - p.y;
  }
  const pl = Math.hypot(px, py) || 1;
  let best = null, least = Infinity;
  for (let k = -1; k <= 16; k++) {
    const mx = k < 0 ? px / pl : k === 16 ? 0 : Math.cos(k * Math.PI / 8), my = k < 0 ? py / pl : k === 16 ? 0 : Math.sin(k * Math.PI / 8);
    let cost = -0.4 * (mx * px + my * py) / pl;
    for (let j = 1; j <= 6; j++) {
      const t = j * 0.12;
      let x = p.x + mx * sp * t, y = p.y + my * sp * t;
      const o = Math.hypot(x - A.x, y - A.y), most = A.r - R;
      if (o > most) { cost += 0.3; x = A.x + (x - A.x) / o * most; y = A.y + (y - A.y) / o * most; }
      for (const w of warns) if (under(w, x, y, R + 2)) cost += j === 6 ? 6 : w.ticks - w.age < t * hz ? 3 : 0.5;
      if (Math.hypot(x - bx, y - by) < f.r[b] + R + 4 && B.phase !== 'daze') cost += 2;
      if (j <= BOT.shotLook) for (let i = 0; i < fs.n; i++) if (Math.hypot(fs.x[i] + fs.vx[i] * t - x, fs.y[i] + fs.vy[i] * t - y) < fs.r[i] + R + 2) cost += 4;
      if (j <= 3) for (let i = 0; i < f.n; i++) if (i !== b && Math.hypot(f.x[i] - x, f.y[i] - y) < f.r[i] + R + 2) cost += 1;
    }
    if (cost < least) { least = cost; best = { mx, my }; }
  }
  return best;
}

function steerFreely(s) {
  if (s.arena) return steerArena(s);
  if (s.boss) return steerFort(s);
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
  for (let i = 0; i < s.bombs.n; i++) { // out of a bomb's ring (FOE-22)
    const b = s.bombs, dx = p.x - b.x[i], dy = p.y - b.y[i], d = Math.hypot(dx, dy) || 1;
    if (d < b.r[i] + 20) { fx += dx / d * BOT.bombPush; fy += dy / d * BOT.bombPush; }
  }
  const q = s.wild && s.wild.wave;
  if (q) { // WILD-2: out of a rogue wave's path, by the nearer side, until it has passed
    const c = Math.cos(q.a), n = Math.sin(q.a), dx = p.x - q.x, dy = p.y - q.y, along = dx * c + dy * n, across = dy * c - dx * n;
    if (along > q.at - 20 && along < q.len + 20 && Math.abs(across) < q.wide / 2 + hullBase(s.data, s.hull).radiusPx + BOT.waveOffPx) { const side = across >= 0 ? 1 : -1; fx -= n * side * BOT.wavePush; fy += c * side * BOT.wavePush; }
  }
  const tw = s.wild && s.wild.twister;
  if (tw) { // WILD-9: well clear of a tornado
    const dx = p.x - tw.x, dy = p.y - tw.y, d = Math.hypot(dx, dy) || 1;
    if (d < s.data.hazards.tornado.corePx + BOT.tornadoOffPx) { fx += dx / d * BOT.wavePush; fy += dy / d * BOT.wavePush; }
  }
  if (whirlOpen(s)) { // sail in with a sound hull, else stay clear of it (WHIRL-7)
    const dx = s.whirl.x - p.x, dy = s.whirl.y - p.y, d = Math.hypot(dx, dy) || 1, go = p.hull > p.maxHull * BOT.whirlHull;
    if (go || d < s.data.whirl.pullPx + 10) { const k = BOT.whirlPull * (go ? 1 : -1); fx += dx / d * k; fy += dy / d * k; }
  }
  if (s.phase === 'storm' && s.storm) { // sail for the Port Buoy, ahead of the wall
    const dx = s.storm.bx - p.x, dy = s.storm.by - p.y, d = Math.hypot(dx, dy) || 1;
    fx += (dx / d) * BOT.buoyPull; fy += (dy / d) * BOT.buoyPull;
    const len = Math.hypot(fx, fy) || 1;
    return { mx: fx / len, my: fy / len };
  }
  // Hurt by at least half a pack: head for the nearest flotsam crate (HEAL-5), however far.
  const c = s.crates;
  if (c.n && p.maxHull - p.hull >= s.data.healthPack.hull / 2) {
    let ci = 0, cd = Infinity;
    for (let i = 0; i < c.n; i++) { const d2 = (c.x[i] - p.x) ** 2 + (c.y[i] - p.y) ** 2; if (d2 < cd) { cd = d2; ci = i; } }
    const dx = c.x[ci] - p.x, dy = c.y[ci] - p.y, d = Math.sqrt(cd) || 1;
    fx += (dx / d) * BOT.cratePull; fy += (dy / d) * BOT.cratePull;
  }
  if (marketHere(s)) { const dx = s.market.x - p.x, dy = s.market.y - p.y, d = Math.hypot(dx, dy) || 1; fx += dx / d * BOT.whirlPull; fy += dy / d * BOT.whirlPull; } // OSEA-8
  if (treasureAfloat(s) && p.hull > p.maxHull * BOT.treasureHull) { const dx = s.treasure.x - p.x, dy = s.treasure.y - p.y, d = Math.hypot(dx, dy) || 1; fx += dx / d * BOT.cratePull; fy += dy / d * BOT.cratePull; } // TREA-3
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
