// The tavern's newer games: Bones (DICE rules), Three Kegs (KEG) and the Bounty Wager (WAGE).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, command, spawnFoe, fingerprint } from '../../web/engine/sim.js';
import { gameInfo, newTavern, tavernCommand } from '../../web/engine/tavern.js';
import { bidChance, raises, bonesMove, bonesShare, wagerElite, wagerEnd, wagerHull } from '../../web/engine/games.js';
import { bonesResult, bidWords, gameOverWords, wagerNotice } from '../../web/js/games-ui.js';
import { inPort } from './tavern-kit.js';
import { IDLE } from './helpers.js';

const B = DATA.bones, K = DATA.kegs, W = DATA.wager;
const port = (gold = 500, seed = 3) => { const s = inPort(null, { seed }); s.ship.gold = gold; return s; };
const table = (dice, bid = null) => { const s = port(); assert.ok(command(s, 'bonesStake', 10).ok); Object.assign(s.tavern.bones, { dice, bid, turn: 0 }); return s; };

test('DICE-1 the stake is taken, three seats get three dice each, the pot is all three stakes, and it counts as a play', () => {
  const s = port(); assert.ok(command(s, 'bonesStake', 101).error); assert.ok(command(s, 'bonesStake', 4).error); assert.ok(command(s, 'bonesStake', 10).ok);
  assert.equal(s.ship.gold, 490); assert.equal(s.tavern.plays, 1); assert.deepEqual(s.tavern.bones.dice.map(d => d.length), [B.dice, B.dice, B.dice]);
  assert.ok(s.tavern.bones.dice.flat().every(d => d >= 1 && d <= B.faces)); assert.equal(gameInfo(s, 'highTide').reason, 'busy'); assert.equal(s.tavern.bones.turn, 0, 'the player opens');
});

test('DICE-2 a bid must be higher: more dice, or as many of a higher number; never more than the dice there are', () => {
  const s = table([[1, 2, 3], [4, 4, 4], [5, 5, 5]], { count: 3, face: 4, by: 2 });
  for (const bad of [null, { count: 3, face: 4 }, { count: 3, face: 3 }, { count: 2, face: 6 }, { count: 10, face: 1 }, { count: 4, face: 7 }, { count: 4, face: 0 }, { count: 3.5, face: 5 }]) assert.ok(command(s, 'bonesBid', bad).error, JSON.stringify(bad));
  assert.ok(command(s, 'bonesBid', { count: 3, face: 5 }).ok);
  assert.ok(raises([1, 2, 3], 9, { count: 3, face: 4 }).every(r => r.count > 3 || r.face > 4)); assert.deepEqual(raises([6], 2, { count: 2, face: 6 }), [], 'nothing above two 6s with two dice');
});

test('DICE-3 a call shows every die; whoever was wrong loses one; out of dice is out; the last with dice wins the pot', () => {
  const good = table([[1, 2, 3], [4, 4, 1], [5, 5, 4]], { count: 3, face: 4, by: 2 });
  assert.ok(command(good, 'bonesCall').ok); let x = good.tavern.bones.show; assert.deepEqual([x.real, x.loser, x.by], [3, 0, 0], 'the bid was good: the caller loses');
  assert.match(bonesResult(DATA, good.tavern.bones), /You called .*Barnacle Ben’s three 4s\. There are three, so the bid was good\. You lose a die/);
  assert.ok(command(good, 'bonesBid', { count: 4, face: 6 }).error, 'not while the dice are up'); command(good, 'bonesNext'); assert.equal(good.tavern.bones.dice[0].length, 2);
  const bad = table([[1, 2, 3], [4, 6, 1], [5]], { count: 3, face: 4, by: 2 }); command(bad, 'bonesCall'); assert.equal(bad.tavern.bones.show.loser, 2); command(bad, 'bonesNext'); assert.equal(bad.tavern.bones.dice[2].length, 0, 'out');
  const last = table([[1], [], [5]], { count: 2, face: 4, by: 2 }), gold = last.ship.gold; command(last, 'bonesCall'); command(last, 'bonesNext'); assert.equal(last.tavern.bones, null); assert.equal(last.ship.gold, gold + 30); assert.match(gameOverWords(DATA, last.tavern.last), /pot of 30 gold is yours/);
  const lost = table([[1], [4], [5]], { count: 1, face: 4, by: 2 }), had = lost.ship.gold; command(lost, 'bonesCall'); command(lost, 'bonesNext'); assert.equal(lost.tavern.bones, null); assert.equal(lost.ship.gold, had);
  assert.ok(command(port(), 'bonesCall').error);
});

test('DICE-4 TAV-5 the chance shown is the real one, from the dice the player can see', () => {
  assert.equal(bidChance([4, 4, 1], 9, { count: 2, face: 4 }), 1); assert.ok(Math.abs(bidChance([1], 2, { count: 1, face: 5 }) - 1 / 6) < 1e-12); assert.equal(bidChance([1, 2], 3, { count: 2, face: 5 }), 0);
  // Against every way the other dice can fall.
  for (const bid of [{ count: 2, face: 3 }, { count: 3, face: 3 }, { count: 4, face: 6 }]) { let hit = 0; for (let n = 0; n < 6 ** 4; n++) { let c = [3, 6].filter(d => d === bid.face).length; for (let k = 0, v = n; k < 4; k++, v = Math.floor(v / 6)) if (v % 6 + 1 === bid.face) c++; if (c >= bid.count) hit++; } assert.ok(Math.abs(hit / 6 ** 4 - bidChance([3, 6], 6, bid)) < 1e-12); }
  assert.equal(bidWords({ count: 1, face: 5 }), 'one 5'); assert.equal(bidWords({ count: 3, face: 4 }), 'three 4s');
});

test('DICE-5 leaving costs a die and pays the share of the pot the player\'s dice are of all dice, in whole gold; Cast Off does the same', () => {
  const even = table([[1, 2, 3], [1, 2, 3], [1, 2, 3]]); assert.equal(bonesShare(even), 7, 'a die for leaving: 2 of 8');
  const up = table([[1, 2, 3], [1], [1, 2]]), gold = up.ship.gold; assert.equal(bonesShare(up), 12, '2 of 5'); assert.ok(command(up, 'tavernLeave').ok); assert.equal(up.ship.gold, gold + 12); assert.equal(up.tavern.bones, null);
  const down = table([[1], [1, 2], [1, 2]], { count: 2, face: 1, by: 2 }); command(down, 'bonesCall'); assert.equal(down.tavern.bones.show.loser, 0); assert.equal(bonesShare(down), 0, 'a die lost in the call no longer counts');
  const off = table([[1, 2, 3], [1], [1, 2]]), had = off.ship.gold; command(off, 'castOff'); assert.equal(off.ship.gold, had + 12); assert.equal(off.tavernNet, 2);
});

test('DICE-6 DICE-7 TAV-8 the regulars always end their turns, and someone who goes by the chances gets 1.00 to 1.15 of the stake back on average (seeded)', () => {
  const data = structuredClone(DATA), n = 30000; data.tavern.playsPerPort = 1e9;
  const s = { data, tavern: newTavern(), ship: { gold: 1e9, hull: 1, maxHull: 1 }, tavernNet: 0, leg: 1, rng: { tavern: { s: 7 } } }; let paid = 0;
  for (let k = 0; k < n; k++) {
    assert.ok(tavernCommand(s, 'bonesStake', 10).ok);
    for (let turns = 0; s.tavern.bones; turns++) { assert.ok(turns < 200); const b = s.tavern.bones; if (b.show) { tavernCommand(s, 'bonesNext'); continue; } const m = bonesMove(b.dice[0], b.dice.flat().length, b.bid, 1); assert.ok(tavernCommand(s, m ? 'bonesBid' : 'bonesCall', m).ok); }
    paid += s.tavern.last.paid;
  }
  const back = paid / n / 10; assert.ok(back >= DATA.tavern.minReturn && back <= DATA.tavern.maxReturn, `${back}`);
});

test('KEG-1 KEG-2 KEG-3 one game a port; the swaps decide where the coin ends; the right keg pays double, a wrong one or leaving nothing', () => {
  const ends = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const s = port(500, seed); assert.ok(command(s, 'kegsStake', 20).ok); const g = s.tavern.kegs; assert.equal(g.swaps.length, K.swaps[0]);
    const row = [0, 1, 2].map(k => k === g.at); for (const [a, b] of g.swaps) { assert.notEqual(a, b); [row[a], row[b]] = [row[b], row[a]]; } assert.ok(row[g.end], 'following the swaps finds it'); ends.add(g.end);
    assert.ok(command(s, 'kegsPick', 3).error); const pick = seed % 2 ? g.end : (g.end + 1) % 3; assert.equal(command(s, 'kegsPick', pick).won, !!(seed % 2)); assert.equal(s.ship.gold, seed % 2 ? 520 : 480);
    assert.equal(gameInfo(s, 'kegs').reason, 'once'); assert.ok(command(s, 'kegsStake', 20).error); assert.ok(gameInfo(s, 'bones').open);
  }
  assert.equal(ends.size, 3);
  const s = port(); command(s, 'kegsStake', 20); command(s, 'tavernLeave'); assert.equal(s.ship.gold, 480); assert.equal(s.tavern.kegs, null);
  const t = port(); t.leg = 2; command(t, 'kegsStake', 20); assert.equal(t.tavern.kegs.swaps.length, K.swaps[1]); assert.ok(K.swapSec[1] < K.swapSec[0]);
});

const atSea = () => { const s = port(500); s.data = structuredClone(s.data); s.data.leg.durationSec = [...DATA.leg.durationSec]; assert.ok(command(s, 'wagerStake', 31).error, 'at most wager.maxStake'); assert.ok(command(s, 'wagerStake', 30).ok); assert.equal(gameInfo(s, 'wager').reason, 'once'); s.guns[0].timer = 1e12; command(s, 'castOff'); s.waves = true; s.ship.hull = s.ship.maxHull; s.pendingElites = 1; s.legTick = 5 * s.data.sim.tickHz; step(s, IDLE); return s; };
const elite = s => [...s.foes.uid.subarray(0, s.foes.n)].indexOf(s.wager.uid);

test('WAGE-1 WAGE-2 WAGE-3 WAGE-4 the bet is on the next leg\'s first elite: sunk with half the hull or more pays double in tavern gold', () => {
  const s = atSea(); assert.equal(s.wager.state, 'on'); assert.ok(s.defs[s.foes.type[elite(s)]].elite); assert.match(wagerNotice(DATA, s).text, /50% or more to win 60 gold/);
  const earned = s.goldEarned, gold = s.ship.gold; s.ship.hull = s.ship.maxHull * W.hullShare; s.foes.hp[elite(s)] = 0; step(s, IDLE);
  assert.equal(s.wager.state, 'won'); assert.equal(s.ship.gold, gold + 60); assert.equal(s.goldEarned, earned, 'TAV-9 not gold earned at sea'); assert.equal(s.tavernNet, 30); assert.equal(wagerNotice(DATA, s).title, 'Bet won!');
});

test('WAGE-2 WAGE-3 it is lost once the hull is under half while the elite is there, if the storm takes it, or when the leg ends', () => {
  const low = atSea(); low.ship.hull = low.ship.maxHull * 0.49; low.god = true; step(low, IDLE); assert.equal(low.wager.state, 'lost'); low.ship.hull = low.ship.maxHull; const g = low.ship.gold; low.foes.hp[elite(low)] = 0; step(low, IDLE); assert.equal(low.ship.gold, g, 'healing later doesn\'t save it');
  const storm = atSea(); storm.foes.gone[elite(storm)] = 2; step(storm, IDLE); assert.equal(storm.wager.state, 'lost');
  const early = port(500); command(early, 'wagerStake', 20); command(early, 'castOff'); early.ship.hull = 1; early.god = true; step(early, IDLE); assert.equal(early.wager.state, 'set', 'before it comes, the hull doesn\'t count'); assert.equal(wagerNotice(DATA, early), null); command(early, 'quit'); assert.equal(early.wager.state, 'lost');
  const other = atSea(); spawnFoe(other, 'seaSerpent', 300, 0); other.foes.hp[other.foes.n - 1] = 0; step(other, IDLE); assert.equal(other.wager.state, 'on', 'another elite doesn\'t count');
});

test('DICE-1 TAV-3 the dice lie in order, both ends of the stake are taken, and every game counts as a play', () => {
  for (const stake of [DATA.tavern.minStake, gameInfo(port(), 'bones').max]) assert.ok(command(port(), 'bonesStake', stake).ok, `${stake}`);
  for (let seed = 1; seed <= 10; seed++) { const s = port(500, seed); command(s, 'bonesStake', 10); for (const d of s.tavern.bones.dice) assert.deepEqual(d, [...d].sort((a, b) => a - b)); }
  const s = port(); for (let k = 1; k <= 2; k++) { command(s, 'bonesStake', 10); assert.equal(s.tavern.played.bones, k); command(s, 'bonesWalk'); } assert.equal(s.tavern.plays, 2);
  command(s, 'kegsStake', 10); assert.equal(s.tavern.plays, 3); command(s, 'kegsPick', 0); if (gameInfo(s, 'wager').open) { command(s, 'wagerStake', 10); assert.equal(s.tavern.plays, 4); }
  const w = port(); command(w, 'wagerStake', 10); assert.equal(w.tavern.plays, 1); assert.deepEqual([w.wager.leg, w.wager.state], [w.leg + 1, 'set']);
});

test('DICE-2 DICE-6 the raises come likeliest first, then more dice, then the higher number; a regular calls by its trust', () => {
  const all = raises([2, 2, 5], 5, { count: 1, face: 3 }); assert.equal(all.length, 6);
  for (let k = 1; k < all.length; k++) { const a = all[k - 1], b = all[k]; assert.ok(a.chance > b.chance || (a.chance === b.chance && (a.count > b.count || (a.count === b.count && a.face > b.face))), `${JSON.stringify([a, b])}`); }
  assert.deepEqual(all.slice(0, 2).map(r => [r.count, r.face]), [[2, 2], [1, 5]], 'both are certain: more dice first'); assert.equal(all[0].chance, 1);
  assert.deepEqual(raises([1, 2], 2, null).map(r => r.face), [2, 1, 6, 5, 4, 3]); assert.equal(raises([1], 2, { count: 1, face: 6 }).length, 6, 'all the dice there are may be bid');
  // One unseen die; the bid is likelier false (5/6) than the best raise (1) at trust 0.5, not at trust 1.
  const bid = { count: 1, face: 6 }; assert.equal(bonesMove([2, 2], 3, bid, 0.5), null); assert.deepEqual(bonesMove([2, 2], 3, bid, 1), { count: 2, face: 2 });
  assert.deepEqual(bonesMove([4, 4, 1], 3, null, 1), { count: 2, face: 4 }, 'it opens with what it holds most of');
});

test('DICE-3 DICE-5 what was said is told; a second call, a next with no call and leaving after someone else lost a die', () => {
  const s = table([[1, 2, 3], [4, 6, 1], [5]], { count: 3, face: 4, by: 2 }); assert.ok(command(s, 'bonesNext').error); assert.ok(command(port(), 'bonesNext').error);
  assert.ok(command(s, 'bonesCall').ok); assert.deepEqual(s.tavern.bones.said, [{ seat: 0, call: true }]); assert.ok(command(s, 'bonesCall').error, 'called already');
  assert.equal(bonesShare(s), 12, 'Ben has lost one of the seven dice and leaving costs one: 2 of 5'); assert.ok(command(s, 'bonesNext').ok);
});

test('KEG-2 KEG-3 only the three kegs can be picked', () => {
  const s = port(); command(s, 'kegsStake', 20); for (const k of [-1, 3, 0.5, null]) assert.ok(command(s, 'kegsPick', k).error, `${k}`); assert.ok(command(s, 'tavernLeave').ok); assert.deepEqual([s.tavern.last.pick, s.tavern.last.won, s.tavern.last.paid], [-1, false, 0]);
});

test('WAGE-2 WAGE-3 a bet that is lost stays lost when another elite comes, and one still open is lost as the leg ends', () => {
  const s = atSea(); s.wager.state = 'lost'; wagerElite(s, 99); assert.equal(s.wager.state, 'lost'); wagerElite({ wager: null }, 1);
  const z = port(); command(z, 'wagerStake', 10); wagerElite(z, 0); assert.deepEqual([z.wager.state, z.wager.uid], ['on', 0]);
  wagerEnd(z); assert.equal(z.wager.state, 'on', 'the leg before the bet\'s ends'); z.leg++; wagerEnd(z); assert.equal(z.wager.state, 'lost'); z.wager.state = 'won'; wagerEnd(z); assert.equal(z.wager.state, 'won');
});

test('DICE-5 DICE-7 TAV-8 leaving never pays: someone who goes by the chances and walks out of a bad round, or when behind, gets back less than the most the tavern allows (seeded)', () => {
  const data = structuredClone(DATA), n = 12000; data.tavern.playsPerPort = 1e9;
  const back = (mid, between) => {
    const s = { data, tavern: newTavern(), ship: { gold: 1e9, hull: 1, maxHull: 1 }, tavernNet: 0, leg: 1, rng: { tavern: { s: 11 } } }; let paid = 0;
    for (let k = 0; k < n; k++) {
      tavernCommand(s, 'bonesStake', 10);
      while (s.tavern.bones) {
        const b = s.tavern.bones, own = b.dice[0], all = b.dice.flat().length;
        if (b.show) { tavernCommand(s, between(b) ? 'bonesWalk' : 'bonesNext'); continue; }
        const up = raises(own, all, b.bid), best = Math.max(up.length ? up[0].chance : 0, b.bid ? 1 - bidChance(own, all, b.bid) : 0);
        if (best < mid) { tavernCommand(s, 'bonesWalk'); continue; }
        const m = bonesMove(own, all, b.bid, 1); tavernCommand(s, m ? 'bonesBid' : 'bonesCall', m);
      }
      paid += s.tavern.last.paid;
    }
    return paid / n / 10;
  };
  const never = () => false, stay = back(0, never), after = (b, i) => b.dice[i].length - (b.show.loser === i ? 1 : 0), seen = {};
  for (const mid of [0.5, 0.6, 0.7, 0.8]) seen[mid] = back(mid, never);
  seen.behind = back(0, b => after(b, 0) < Math.max(after(b, 1), after(b, 2))); seen.ahead = back(0, b => after(b, 0) > Math.max(after(b, 1), after(b, 2))); seen.both = back(0.6, b => after(b, 0) < Math.max(after(b, 1), after(b, 2)));
  for (const k in seen) assert.ok(seen[k] <= DATA.tavern.maxReturn && seen[k] <= stay + 0.02, `${k}: ${seen[k]}, staying ${stay}`);
});

test('WAGE-2 WHIRL-9 a fight in a whirlpool can\'t lose the bet: the elite isn\'t there; the bet is part of the fingerprint', () => {
  const s = atSea(), sea = s.arena; s.arena = { x: 0, y: 0 }; s.ship.hull = s.ship.maxHull * 0.4; wagerHull(s); assert.equal(s.wager.state, 'on'); s.arena = sea; wagerHull(s); assert.equal(s.wager.state, 'lost');
  const p = port(); command(p, 'wagerStake', 10); const h = fingerprint(p); p.wager.stake = 11; assert.notEqual(fingerprint(p), h); p.wager.stake = 10; assert.equal(fingerprint(p), h); p.wager.state = 'on'; assert.notEqual(fingerprint(p), h);
});
