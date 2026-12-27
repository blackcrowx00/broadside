// The tavern's three newer games (docs/RULES.md, section 7): Bones, Three Kegs and
// the Bounty Wager. Pure, like tavern.js, which sends their commands here. Every
// draw comes from the tavern stream (TAV-6, TAV-7).
import { rand, randInt } from './rng.js';
import { gameInfo, take, pay } from './tavern.js';

const stakeOk = (s, id, stake) => {
  const g = gameInfo(s, id);
  if (!g.open) return `${s.data[id].name} can't be played: ${g.reason}`;
  return Number.isInteger(stake) && stake >= g.min && stake <= g.max ? null : `the stake must be ${g.min} to ${g.max} gold`;
};

// --- Bones (DICE rules) ---------------------------------------------------------
// t.bones: { stake, dice (seat 0 is the player), bid { count, face, by } or null, turn,
// said (what happened since the player's last move), show (a call's result, until "next") }.

const seats = s => s.data.bones.regulars.length + 1;
const diceLeft = b => b.dice.reduce((n, d) => n + d.length, 0);
const higher = (a, b) => !b || a.count > b.count || (a.count === b.count && a.face > b.face);

// DICE-4: the chance that a bid is true for someone who sees only `own`: every other die shows the face 1 time in 6.
export function bidChance(own, total, bid, faces = 6) {
  const need = bid.count - own.filter(d => d === bid.face).length, n = total - own.length;
  if (need <= 0) return 1;
  let sum = 0;
  for (let k = need; k <= n; k++) { let c = 1; for (let j = 0; j < k; j++) c = c * (n - j) / (j + 1); sum += c * (1 / faces) ** k * (1 - 1 / faces) ** (n - k); }
  return sum;
}
// The lowest raise on each face (DICE-2), likeliest first.
export function raises(own, total, bid, faces = 6) {
  const out = [];
  for (let face = 1; face <= faces; face++) {
    const count = !bid ? 1 : face > bid.face ? bid.count : bid.count + 1;
    if (count <= total) out.push({ count, face, chance: bidChance(own, total, { count, face }, faces) });
  }
  return out.sort((a, b) => b.chance - a.chance || b.count - a.count || b.face - a.face);
}
// What a seat does that goes by the odds: null to call, or its bid. Used by the regulars and by the test's careful player.
export function bonesMove(own, total, bid, trust, faces = 6) {
  const up = raises(own, total, bid, faces);
  if (!bid) { // open with the face it holds most of, as high as is still likelier than not
    const face = up[0].face; let count = 1;
    while (count < total && bidChance(own, total, { count: count + 1, face }, faces) >= 0.5) count++;
    return { count, face };
  }
  const doubt = 1 - bidChance(own, total, bid, faces);
  return !up.length || doubt > up[0].chance * trust ? null : { count: up[0].count, face: up[0].face };
}

function roll(s, b, first) {
  const d = s.data.bones;
  b.dice = b.dice.map(x => x.map(() => 1 + randInt(s.rng.tavern, d.faces)).sort((x, y) => x - y));
  b.bid = null; b.show = null; b.turn = first; b.said = [];
}
function nextSeat(b, i) { do i = (i + 1) % b.dice.length; while (!b.dice[i].length); return i; }

function call(s, b, by) { // DICE-3
  const bid = b.bid, real = b.dice.flat().filter(d => d === bid.face).length, loser = real >= bid.count ? by : bid.by;
  b.said.push({ seat: by, call: true });
  b.show = { bid, by, real, loser, dice: b.dice.map(x => [...x]) };
}
// The regulars play until it's the player's turn or somebody has called.
function regulars(s, b) {
  const d = s.data.bones;
  while (!b.show && b.turn !== 0) {
    const i = b.turn, own = b.dice[i], total = diceLeft(b), r = d.regulars[i - 1];
    let bid = bonesMove(own, total, b.bid, r.trust, d.faces);
    if (bid && rand(s.rng.tavern) * 100 < r.bluffPct) { const up = raises(own, total, b.bid, d.faces); if (up.length) { const x = up[randInt(s.rng.tavern, up.length)]; bid = { count: x.count, face: x.face }; } }
    if (!bid) { call(s, b, i); return; }
    b.bid = { ...bid, by: i }; b.said.push({ seat: i, bid: { ...bid } }); b.turn = nextSeat(b, i);
  }
}
function bonesStake(s, stake) {
  const error = stakeOk(s, 'bones', stake); if (error) return { error };
  const d = s.data.bones, t = s.tavern;
  take(s, stake); t.plays++; t.played.bones = (t.played.bones || 0) + 1; t.last = null;
  t.bones = { stake, dice: Array.from({ length: seats(s) }, () => new Array(d.dice).fill(1)), bid: null, turn: 0, said: [], show: null };
  roll(s, t.bones, 0);
  return { ok: true };
}
function bonesBid(s, arg) {
  const b = s.tavern.bones; if (!b || b.show) return { error: 'not your turn' };
  const { count, face } = arg || {};
  if (!Number.isInteger(count) || !Number.isInteger(face) || face < 1 || face > s.data.bones.faces || count < 1 || count > diceLeft(b) || !higher({ count, face }, b.bid)) return { error: 'the bid must be higher' };
  b.said = []; b.bid = { count, face, by: 0 }; b.turn = nextSeat(b, 0); regulars(s, b);
  return { ok: true };
}
function bonesCall(s) {
  const b = s.tavern.bones; if (!b || b.show || !b.bid) return { error: 'nothing to call' };
  b.said = []; call(s, b, 0);
  return { ok: true };
}
function bonesNext(s) { // DICE-3: the loser gives up a die and opens the next round
  const t = s.tavern, b = t.bones; if (!b || !b.show) return { error: 'the round is still on' };
  const i = b.show.loser; b.dice[i].pop();
  if (!b.dice[0].length) return bonesOver(s, 0, 'lost');
  if (b.dice.filter(x => x.length).length === 1) return bonesOver(s, b.stake * b.dice.length, 'won');
  roll(s, b, b.dice[i].length ? i : nextSeat(b, i)); regulars(s, b);
  return { ok: true };
}
// DICE-5: walking away costs a die, then pays the player's share of the pot: its dice out of all the dice left, in
// whole gold. For free it would pay to leave every bad round, and every game one is behind in.
export function bonesShare(s) {
  const b = s.tavern.bones, called = b.show ? 1 : 0, mine = b.dice[0].length - (called && b.show.loser === 0 ? 1 : 0) - 1;
  return mine > 0 ? Math.floor(b.stake * b.dice.length * mine / (diceLeft(b) - called - 1)) : 0;
}
function bonesOver(s, paid, how) {
  const t = s.tavern; pay(s, paid);
  t.last = { game: 'bones', stake: t.bones.stake, paid, how }; t.bones = null;
  return { ok: true, paid };
}
const bonesWalk = s => (s.tavern.bones ? bonesOver(s, bonesShare(s), 'walked') : { error: 'no game of Bones is on' });

// --- Three Kegs (KEG rules) --------------------------------------------------------
// t.kegs: { stake, at (the coin's keg at the start), swaps: [[a, b], ...], end (its keg at the end) }.
function kegsStake(s, stake) {
  const error = stakeOk(s, 'kegs', stake); if (error) return { error };
  const d = s.data.kegs, t = s.tavern, n = d.swaps[Math.min(s.leg, d.swaps.length) - 1];
  take(s, stake); t.plays++; t.played.kegs = (t.played.kegs || 0) + 1; t.last = null;
  const at = randInt(s.rng.tavern, 3), swaps = []; let end = at;
  for (let k = 0; k < n; k++) { const skip = randInt(s.rng.tavern, 3), [a, b] = [0, 1, 2].filter(x => x !== skip); swaps.push([a, b]); end = end === a ? b : end === b ? a : end; }
  t.kegs = { stake, at, swaps, end };
  return { ok: true };
}
function kegsPick(s, k) {
  const t = s.tavern, g = t.kegs; if (!g) return { error: 'no kegs to pick' };
  if (!Number.isInteger(k) || k < 0 || k > 2) return { error: 'no such keg' };
  const won = k === g.end, paid = won ? g.stake * s.data.kegs.pays : 0; pay(s, paid);
  t.last = { game: 'kegs', stake: g.stake, pick: k, end: g.end, paid, won }; t.kegs = null;
  return { ok: true, won };
}

// --- The Bounty Wager (WAGE rules) ----------------------------------------------------
// s.wager: { stake, leg, state: 'set' (waits for the elite), 'on' (it's here), 'won' or 'lost', uid }.
function wagerStake(s, stake) {
  const error = stakeOk(s, 'wager', stake); if (error) return { error };
  const t = s.tavern; take(s, stake); t.plays++; t.played.wager = 1;
  s.wager = { stake, leg: s.openSea ? s.leg : s.leg + 1, state: 'set', uid: -1 };
  t.last = { game: 'wager', stake, paid: 0 };
  return { ok: true };
}
export function wagerElite(s, uid) { const w = s.wager; if (w && w.state === 'set' && uid >= 0) { w.state = 'on'; w.uid = uid; } } // WAGE-2: the leg's first elite
export function wagerHull(s) { const w = s.wager; if (w && w.state === 'on' && !s.arena && s.ship.hull < s.ship.maxHull * s.data.wager.hullShare) w.state = 'lost'; }
export function wagerSunk(s, uid, byShip) { // WAGE-3: tavern gold, never sea gold (TAV-9)
  const w = s.wager; if (!w || w.state !== 'on' || w.uid !== uid) return;
  w.state = byShip ? 'won' : 'lost'; if (byShip) pay(s, w.stake * s.data.wager.pays);
}
export function wagerEnd(s) { const w = s.wager; if (w && (w.state === 'set' || w.state === 'on') && w.leg <= s.leg) w.state = 'lost'; }

export const mixWager = (s, mix) => { const w = s.wager; mix(w ? w.stake : -1); if (w) { mix(w.leg); mix(['set', 'on', 'won', 'lost'].indexOf(w.state)); mix(w.uid); } };

export const GAME_COMMANDS = { bonesStake, bonesBid, bonesCall, bonesNext, bonesWalk, kegsStake, kegsPick, wagerStake };
// Leaving, casting off or the run's end: Bones pays the share, kegs not picked are lost (KEG-3).
export function settleGames(s) {
  const t = s.tavern;
  if (t.bones) return bonesWalk(s);
  if (t.kegs) { t.last = { game: 'kegs', stake: t.kegs.stake, pick: -1, end: t.kegs.end, paid: 0, won: false }; t.kegs = null; }
  return { ok: true };
}
