// The tavern (docs/RULES.md, section 7): High Tide and the Wheel of the Four
// Winds. Pure, like sim.js. The functions that say the odds (tideSide, tideView,
// wheelSlices) are the ones the results use, so the odds shown are always the
// real odds (TAV-5). Every draw comes from the tavern stream (TAV-6, TAV-7),
// and gold moves only through take() and pay(), never as gold earned at sea (TAV-9).
import { randInt } from './rng.js';
import { drawItems, upgradePool, applyUpgrade } from './sim.js';
import { GAME_COMMANDS, settleGames } from './games.js'; // Bones, Three Kegs and the Bounty Wager

// The player's commands, all sent through sim.js's command():
//   highTideStake (arg: whole gold), highTideGuess ('higher' | 'lower'),
//   highTideCashOut, wheelSpin, wheelPick (card 0 up), tavernLeave.
export const TAVERN_COMMANDS = ['highTideStake', 'highTideGuess', 'highTideCashOut', 'wheelSpin', 'wheelPick', 'tavernLeave',
  // Bones, Three Kegs, the Bounty Wager (games.js): stakes in whole gold; bonesBid takes { count, face }, kegsPick a keg 0 to 2.
  'bonesStake', 'bonesBid', 'bonesCall', 'bonesNext', 'bonesWalk', 'kegsStake', 'kegsPick', 'wagerStake'];

// One port's tavern (TAV-3). `high`: the High Tide play going on. `picker`: a
// Free Upgrade waiting for its pick (WHL-3). `last`: the last result, for the screens.
export const newTavern = () => ({ plays: 0, spins: 0, played: {}, bones: null, kegs: null, high: null, picker: null, last: null });

// --- Gold (TAV-9, TAV-11) ----------------------------------------------------

export function take(s, n) {
  if (s.data.tavern.familyMode) return; // TAV-11: fun chips; gold never changes
  s.ship.gold -= n; s.tavernNet -= n;
}
export function pay(s, n) {
  if (s.data.tavern.familyMode) return;
  s.ship.gold += n; s.tavernNet += n;
}

// --- Stakes (TAV-3, TAV-4) -----------------------------------------------------

// TAV-4: floor(gold × maxStakeShare). The inner rounding only removes floating-point dust.
export const maxStake = s => Math.floor(Math.round(s.ship.gold * s.data.tavern.maxStakeShare * 1e4) / 1e4);
export const playsLeft = s => Math.max(0, s.data.tavern.playsPerPort - (s.tavern ? s.tavern.plays : 0));

// Can this game be played now? { open, reason, min, max, needGold }, where reason is
// 'closed', 'busy' (another play isn't finished), 'plays', 'spins' or 'gold'.
export function gameInfo(s, id) {
  const d = s.data, t = s.tavern, wheel = id === 'wheel';
  const min = wheel ? Math.max(d.wheel.fee, d.tavern.minStake) : d.tavern.minStake;
  const max = d[id] && d[id].maxStake ? Math.min(d[id].maxStake, maxStake(s)) : maxStake(s); // WAGE-1
  const reason = !t || !d.tavern.games.includes(id) ? 'closed'
    : t.high || t.picker || t.bones || t.kegs ? 'busy'
      : playsLeft(s) <= 0 ? 'plays'
        : wheel && t.spins >= d.wheel.spinsPerPort ? 'spins'
          : d[id].playsPerPort && (t.played[id] || 0) >= d[id].playsPerPort ? 'once' // KEG-1, WAGE-1
          : min > max ? 'gold' : null;
  return { open: !reason, reason, min, max, needGold: Math.ceil(Math.round(min / d.tavern.maxStakeShare * 1e4) / 1e4) };
}

// --- High Tide (HT rules) ------------------------------------------------------

// One guess's odds: `seen` is every card turned so far, the face card last.
// win of left cards win; pay is the factor in whole hundredths (HT-4), 0 when the side is off.
export function tideSide(data, seen, dir) {
  const h = data.highTide, face = seen[seen.length - 1], up = dir === 'higher';
  let win = up ? h.topCard - face : face - 1;
  for (const c of seen) if (up ? c > face : c < face) win--;
  const left = h.topCard - seen.length;
  return { win, left, pay: win > 0 ? Math.floor(Math.round(h.returnTarget * 1e4) * left / (win * 100)) : 0 };
}

// HT-5: the exact pot, stake × num ÷ den, as { whole, part, den } (whole + part ÷ den gold).
// Large stakes go through BigInt, so nothing is ever rounded.
export function potOf(stake, num, den) {
  const p = stake * num;
  if (p <= Number.MAX_SAFE_INTEGER) { const part = p % den; return { whole: (p - part) / den, part, den }; }
  const P = BigInt(stake) * BigInt(num), D = BigInt(den);
  return { whole: Number(P / D), part: Number(P % D), den };
}

// Everything the High Tide screen shows (HT-3, HT-6), or null when no play is on.
export function tideView(s) {
  const h = s.tavern && s.tavern.high;
  if (!h) return null;
  const seen = h.deck.slice(0, h.at);
  const side = dir => { const o = tideSide(s.data, seen, dir); return { ...o, off: o.win <= 0, pot: potOf(h.stake, h.num * o.pay, h.den * 100) }; };
  return { stake: h.stake, seen, face: seen[seen.length - 1], right: h.right, pot: potOf(h.stake, h.num, h.den), higher: side('higher'), lower: side('lower') };
}

function tideStake(s, stake) {
  const g = gameInfo(s, 'highTide'), t = s.tavern;
  if (!g.open) return { error: `High Tide can't be played: ${g.reason}` };
  if (!Number.isInteger(stake) || stake < g.min || stake > g.max) return { error: `the stake must be ${g.min} to ${g.max} gold` };
  take(s, stake);
  t.plays++; // TAV-3: a play counts when its stake is placed
  // HT-1, TAV-6: the whole deck is shuffled now; the guesses only turn the cards.
  const deck = [];
  for (let v = 1; v <= s.data.highTide.topCard; v++) deck.push(v);
  for (let i = deck.length - 1; i > 0; i--) { const j = randInt(s.rng.tavern, i + 1), v = deck[i]; deck[i] = deck[j]; deck[j] = v; }
  t.high = { stake, deck, at: 1, num: 1, den: 1, right: 0 };
  t.last = null;
  return { ok: true };
}

function tideGuess(s, dir) {
  const t = s.tavern, h = t.high;
  if (!h) return { error: 'no High Tide play is on' };
  if (dir !== 'higher' && dir !== 'lower') return { error: 'guess higher or lower' };
  const seen = h.deck.slice(0, h.at), o = tideSide(s.data, seen, dir);
  if (o.win <= 0) return { error: 'no winning cards left on that side' }; // HT-3
  const face = seen[seen.length - 1], next = h.deck[h.at++];
  if (dir === 'higher' ? next < face : next > face) { // HT-5: the pot is lost
    t.last = { game: 'highTide', stake: h.stake, seen: [...seen, next], guess: dir, right: h.right, lost: true, paid: 0 };
    t.high = null;
    return { ok: true, won: false, paid: 0 };
  }
  h.num *= o.pay; h.den *= 100; h.right++;
  if (h.right >= s.data.highTide.maxGuesses) return { won: true, ...tideCashOut(s) }; // HT-6
  return { ok: true, won: true };
}

// HT-6: fair rounding: the whole part, plus 1 with a chance of exactly part ÷ den.
function tideCashOut(s) {
  const t = s.tavern, h = t.high;
  if (!h) return { error: 'no High Tide play is on' };
  const pot = potOf(h.stake, h.num, h.den);
  const paid = pot.whole + (pot.part > 0 && randInt(s.rng.tavern, pot.den) < pot.part ? 1 : 0);
  pay(s, paid);
  t.last = { game: 'highTide', stake: h.stake, seen: h.deck.slice(0, h.at), guess: null, right: h.right, lost: false, paid };
  t.high = null;
  return { ok: true, paid };
}

// --- The Wheel of the Four Winds (WHL rules) ------------------------------------

// What a slice gives right now: { gold }, { hull } or { upgrade } (WHL-3, WHL-4).
function slicePrize(s, slice) {
  const w = s.data.wheel;
  if (slice.hull) return s.ship.hull >= s.ship.maxHull ? { gold: w.patchFullHullGold } : { hull: slice.hull };
  if (slice.upgrade) return upgradePool(s).some(x => x.weight > 0) ? { upgrade: true } : { gold: w.emptyUpgradeGold };
  return { gold: slice.gold || 0 };
}

// The slices as shown before the spin and as drawn by it: chance = weight ÷ total (WHL-2).
export function wheelSlices(s) {
  const slices = s.data.wheel.slices;
  const total = slices.reduce((a, x) => a + x.weight, 0);
  return slices.map(x => ({ id: x.id, name: x.name, weight: x.weight, total, prize: slicePrize(s, x) }));
}

function wheelSpin(s) {
  const g = gameInfo(s, 'wheel'), t = s.tavern, d = s.data;
  if (!g.open) return { error: `the Wheel can't be spun: ${g.reason}` };
  const slices = wheelSlices(s); // hull and pool as they are when the wheel is spun (WHL-4)
  take(s, d.wheel.fee);
  t.plays++; t.spins++;
  let roll = randInt(s.rng.tavern, slices[0].total), k = 0;
  while (roll >= slices[k].weight) roll -= slices[k++].weight;
  const { id, prize } = slices[k];
  t.last = { game: 'wheel', index: k, id, prize, paid: prize.gold || 0, hull: 0, item: null };
  if (prize.gold) pay(s, prize.gold);
  if (d.tavern.familyMode) return { ok: true, id }; // TAV-11: just for fun, nothing changes
  if (prize.hull) {
    const before = s.ship.hull;
    s.ship.hull = Math.min(s.ship.maxHull, before + prize.hull);
    t.last.hull = s.ship.hull - before;
  }
  if (prize.upgrade) t.picker = { cards: drawItems(s, d.levelUp.cards, [], s.rng.tavern) }; // WHL-3
  return { ok: true, id };
}

function wheelPick(s, k) {
  const t = s.tavern;
  if (!t.picker) return { error: 'no Free Upgrade to pick' };
  const item = Number.isInteger(k) ? t.picker.cards[k] : null;
  if (!item) return { error: 'no such card' };
  const r = applyUpgrade(s, item);
  if (r.error) return r;
  t.picker = null;
  if (t.last) t.last.item = item;
  return { ok: true };
}

// --- Leaving (TAV-10, PORT-4) ----------------------------------------------------

// Leave cashes out an unfinished High Tide play (exactly HT-6's Cash Out). A Free
// Upgrade not picked yet waits in the tavern until Cast Off.
function tavernLeave(s) {
  return s.tavern.high ? tideCashOut(s) : settleGames(s);
}

// Cast Off, or the run's end: cash out High Tide, and give the first Free Upgrade
// card if none was picked, so nothing won is lost by leaving.
export function settleTavern(s) {
  if (!s.tavern) return;
  if (s.tavern.high) tideCashOut(s);
  settleGames(s);
  if (s.tavern.picker) wheelPick(s, 0);
}

export function tavernCommand(s, cmd, arg) {
  switch (cmd) {
    case 'highTideStake': return tideStake(s, arg);
    case 'highTideGuess': return tideGuess(s, arg);
    case 'highTideCashOut': return tideCashOut(s);
    case 'wheelSpin': return wheelSpin(s);
    case 'wheelPick': return wheelPick(s, arg);
    case 'tavernLeave': return tavernLeave(s);
  }
  if (GAME_COMMANDS[cmd]) return GAME_COMMANDS[cmd](s, arg);
  return { error: 'unknown command' };
}
