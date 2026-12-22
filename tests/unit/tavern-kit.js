// Shared by the tavern tests: a run in port, and TAV-13's named strategies with
// their exact returns (every deal listed) and their bot runs (the real engine).
import { DATA } from '../../web/data/index.js';
import { step, command, applyUpgrade, upgradePool, recomputeStats } from '../../web/engine/sim.js';
import { newTavern, tideSide, tideView, potOf, wheelSlices } from '../../web/engine/tavern.js';
import { makeRng, rand } from '../../web/engine/rng.js';
import { run, IDLE } from './helpers.js';

// A short run taken to its first port.
export function inPort(patch, opts) {
  const s = run(d => { d.leg.durationSec = 1; if (patch) patch(d); }, opts);
  toPort(s);
  return s;
}
export function toPort(s) {
  for (let k = 0; k < 1000 && s.phase === 'waves'; k++) step(s, IDLE);
  s.ship.x = s.storm.bx; s.ship.y = s.storm.by;
  step(s, IDLE);
  if (s.mode !== 'port') throw new Error(`not in port: ${s.mode}`);
}
// Buy every upgrade there is, until the pool is empty (the hull is left as it is).
export function maxOut(s) {
  const hull = s.ship.hull;
  for (let k = 0; k < 200 && upgradePool(s).length; k++) applyUpgrade(s, upgradePool(s)[0].item);
  if (upgradePool(s).length) throw new Error('the pool is not empty');
  s.ship.hull = Math.min(hull, s.ship.maxHull);
}

// --- High Tide's named strategies (TAV-13) ---
// side(higher, lower) -> 'higher' | 'lower'; an even split goes Higher (Long-k's reading too).
const safe = (hi, lo) => (hi.win >= lo.win ? 'higher' : 'lower');
const long = (hi, lo) => (!hi.win ? 'lower' : !lo.win ? 'higher' : hi.win <= lo.win ? 'higher' : 'lower');
export const STRATEGIES = {};
for (let k = 0; k <= DATA.highTide.maxGuesses; k++) STRATEGIES[`Safe-${k}`] = { side: safe, stop: k };
for (let k = 1; k <= DATA.highTide.maxGuesses; k++) STRATEGIES[`Long-${k}`] = { side: long, stop: k };
STRATEGIES.Random = { random: true };

// Every ordered way to deal `n` cards from the deck.
export function eachDeal(top, n, visit) {
  const deal = [], used = new Uint8Array(top + 1);
  (function go() {
    if (deal.length === n) { visit(deal); return; }
    for (let v = 1; v <= top; v++) if (!used[v]) { used[v] = 1; deal.push(v); go(); deal.pop(); used[v] = 0; }
  })();
}

// The exact return for a stake: { deals, ret, mean, sd }, by listing every deal.
// A pot is summed exactly (BigInt); its fair rounding pays the exact pot on average (HT-6).
// Random's choices are listed too, each with its exact weight.
export function exactTide(strategy, stake, data = DATA) {
  const max = data.highTide.maxGuesses, den = 100 ** max, W = 2 ** max; // weights in 1 ÷ W
  let deals = 0, sum = 0n, m2 = 0, weight = 0;
  eachDeal(data.highTide.topCard, max + 1, deal => {
    deals++;
    const cash = (num, right, w) => {
      sum += BigInt(stake) * BigInt(num) * BigInt(100 ** (max - right)) * BigInt(w);
      const { whole, part, den: dn } = potOf(stake, num, 100 ** right);
      m2 += w * (whole * whole + (part / dn) * (2 * whole + 1)); // E[paid²]
    };
    const play = (stop, num, right, w) => {
      if (right === stop) { cash(num, right, w); return; }
      const seen = deal.slice(0, right + 1), hi = tideSide(data, seen, 'higher'), lo = tideSide(data, seen, 'lower');
      const sides = !strategy.random ? [strategy.side(hi, lo)] : [hi.win && 'higher', lo.win && 'lower'].filter(Boolean);
      for (const dir of sides) {
        const up = deal[right + 1] > deal[right];
        if (up === (dir === 'higher')) play(stop, num * (up ? hi : lo).pay, right + 1, w / sides.length);
      }
    };
    if (strategy.random) for (let k = 0; k <= max; k++) { play(k, 1, 0, W); weight += W; }
    else { play(strategy.stop, 1, 0, W); weight += W; }
  });
  const ret = Number(sum * 10n ** 15n / (BigInt(den) * BigInt(weight) * BigInt(stake))) / 1e15;
  const mean = ret * stake;
  return { deals, ret, mean, sd: Math.sqrt(Math.max(0, m2 / weight - mean * mean)) };
}

// `plays` plays through the real engine, a fresh port's tavern every playsPerPort plays.
export function botTide(strategy, stake, plays, seed) {
  const s = inPort(null, { seed }), own = makeRng(seed ^ 0x5bd1e995);
  const per = DATA.tavern.playsPerPort, max = DATA.highTide.maxGuesses, gold = Math.ceil(stake / DATA.tavern.maxStakeShare);
  let paid = 0;
  for (let n = 0; n < plays; n++) {
    if (n % per === 0) s.tavern = newTavern();
    s.ship.gold = gold;
    if (command(s, 'highTideStake', stake).error) throw new Error('the stake was refused');
    const stop = strategy.random ? Math.floor(rand(own) * (max + 1)) : strategy.stop;
    while (s.tavern.high && s.tavern.high.right < stop) {
      const v = tideView(s);
      const dir = !strategy.random ? strategy.side(v.higher, v.lower) : v.higher.off ? 'lower' : v.lower.off ? 'higher' : rand(own) < 0.5 ? 'higher' : 'lower';
      command(s, 'highTideGuess', dir);
    }
    if (s.tavern.high) command(s, 'highTideCashOut');
    paid += s.ship.gold - (gold - stake);
  }
  return paid / plays;
}

// --- The Wheel's states (TAV-13) ---
export const WHEEL_STATES = {
  'below full hull with upgrades left in the pool': { hull: 40, empty: false, gold: 15.75 },
  'full hull with upgrades left': { hull: Infinity, empty: false, gold: 16.5 },
  'full hull with an empty pool': { hull: Infinity, empty: true, gold: 17 },
};
export function wheelState(st, seed = 1) {
  const s = inPort(null, { seed });
  if (st.empty) maxOut(s);
  s.ship.hull = Math.min(st.hull, s.ship.maxHull);
  return s;
}
export function exactWheel(s) {
  let mean = 0, m2 = 0;
  for (const x of wheelSlices(s)) { const g = x.prize.gold || 0; mean += x.weight * g; m2 += x.weight * g * g; }
  const total = wheelSlices(s)[0].total;
  return { mean: mean / total, sd: Math.sqrt(m2 / total - (mean / total) ** 2) };
}
export function botWheel(st, plays, seed) {
  const s = wheelState(st, seed), fee = DATA.wheel.fee, gold = Math.ceil(fee / DATA.tavern.maxStakeShare);
  const hull = s.ship.hull, weapons = structuredClone(s.weapons), crew = structuredClone(s.crew), rerolls = s.rerolls;
  let paid = 0;
  for (let n = 0; n < plays; n++) {
    s.tavern = newTavern();
    s.ship.gold = gold; s.ship.hull = hull;
    if (command(s, 'wheelSpin').error) throw new Error('the spin was refused');
    if (s.tavern.picker) { // take a card, then put the ship back as it was
      if (command(s, 'wheelPick', n % s.tavern.picker.cards.length).error) throw new Error('the pick was refused');
      s.weapons = structuredClone(weapons); s.crew = structuredClone(crew); s.rerolls = rerolls;
      recomputeStats(s);
    }
    paid += s.ship.gold - (gold - fee);
  }
  return paid / plays;
}

export function checkBot(assert, label, got, exact, plays) {
  const se = exact.sd / Math.sqrt(plays), off = Math.abs(got - exact.mean);
  assert.ok(off <= DATA.tavern.botToleranceSE * se + 1e-9, `${label}: bot ${got}, exact ${exact.mean}, ${(off / se).toFixed(2)} standard errors off`);
}
