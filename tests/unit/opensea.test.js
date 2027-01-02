// The Open Sea and its Floating Market (OSEA rules).
import { BIT_PICS } from '../../web/art/bits.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { createRun, step, command, fingerprint, results, spawnFoe, dropChest, dropGem, dropCoin, running, foeMult } from '../../web/engine/sim.js';
import { openSeaData } from '../../web/engine/opensea.js';
import { runSec } from '../../web/engine/rarity.js';
import { packRun, unpackRun } from '../../web/engine/runsave.js';
import { addOpenRun, cleanOpenRuns } from '../../web/engine/logbook.js';
import { botInput } from '../../web/engine/bot.js';
import { bankRun, loadSave } from '../../web/js/save.js';
import { createFlow, flowEvent } from '../../web/js/flow.js';
import { openSeaNotice, tideWords, whirlNotice, wildNotice } from '../../web/js/hud.js';
import { resultText } from '../../web/js/results.js';
import { keptWords } from '../../web/js/midrun.js';
import { logPage, PAGES } from '../../web/js/logbook.js';
import { legToPrepare } from '../../web/js/seas.js';

const O = DATA.openSea, IDS = Object.keys(O.strengths), D = openSeaData(DATA), HZ = DATA.sim.tickHz, STILL = { mx: 0, my: 0 };
const quiet = () => { const d = structuredClone(DATA); d.xp.first = 1e9; d.hazards.enabled = false; for (const w of Object.values(d.openSea.change.waves)) { w.ratePerMin = w.ratePerMin.map(() => 0); w.elitesAtSec = []; delete w.swarm; } return d; };
const sea = (o = {}, d = quiet()) => createRun(d, { seed: 5, openSea: true, god: true, noBounty: true, ...o });
const go = (s, sec) => { for (let k = 0; k < sec * HZ; k++) { step(s, STILL); s.ev.n = 0; } return s; };
const at = (s, sec) => { s.legTick = Math.round(sec * HZ) - 1; step(s, STILL); s.ev.n = 0; return s; };
const atMarket = (s = sea()) => { at(s, O.market.atSec); s.ship.x = s.market.x; s.ship.y = s.market.y; step(s, STILL); return s; };

test('OSEA-1 Set sail asks which voyage, from the title and the island, and goes back where it came from', () => {
  for (const from of ['title', 'island']) {
    const f = createFlow(); f.mode = from;
    assert.equal(flowEvent(f, 'sail'), 'sail'); assert.equal(flowEvent(f, 'sailBack'), from);
    flowEvent(f, 'sail'); assert.equal(flowEvent(f, 'start'), 'play'); assert.equal(flowEvent(f, 'sail'), 'play', 'never during a run');
    flowEvent(f, 'runOver'); assert.equal(flowEvent(f, 'home'), from);
    flowEvent(f, 'kept'); assert.equal(flowEvent(f, 'sail'), 'sail', 'a waiting run was ended: now the choice'); assert.equal(flowEvent(f, 'sailBack'), from);
  }
});

test('OSEA-2 only the numbers under openSea.change and the strength\'s own differ, and a run of three legs has none of them', () => {
  for (const id of IDS) {
    const { leg, xp, evo, boss, shop, whirl, waves, meta, foes, ...same } = openSeaData(DATA, id);
    for (const k of Object.keys(same)) assert.equal(same[k], DATA[k], k);
    for (const f of Object.keys(DATA.foes)) { const { firstLeg, ...now } = foes[f], { firstLeg: then, ...was } = DATA.foes[f]; assert.deepEqual(now, was, f); assert.equal(firstLeg, O.change.foes[f] ? 1 : then); }
    assert.deepEqual(Object.keys(O.strengths[id].change).sort(), ['boss', 'leg', 'meta']);
  }
  assert.deepEqual(Object.keys(O.change).sort(), ['evo', 'foes', 'leg', 'shop', 'waves', 'whirl', 'xp']); assert.deepEqual(Object.keys(O.change.foes).sort(), ['barge', 'sloop']);
  assert.equal(D.xp.first, DATA.xp.first); assert.equal(D.whirl.fightSec, DATA.whirl.fightSec); assert.deepEqual(D.leg.palette, DATA.leg.palette);
  const s = createRun(DATA, { seed: 5 }); assert.deepEqual(s.data.leg, DATA.leg); assert.equal(s.openSea, false); assert.equal(s.market, null);
  const calm = createRun(DATA, { seed: 5, openSea: true }), rough = createRun(DATA, { seed: 5, openSea: true, storm: 8 });
  assert.ok(rough.data.leg.hpMult[1] > calm.data.leg.hpMult[1] || rough.data.leg.rateMult[1] > calm.data.leg.rateMult[1], 'the Storm level counts here too');
});

test('OSEA-3 the tide turns at 10:00 and 20:00 without a stop, and what is there stays', () => {
  const s = sea(); s.ship.x = 500; s.ship.y = 300;
  for (const tide of [2, 3]) {
    s.legTick = 600 * HZ - 2; step(s, STILL); s.ship.vx = 0;
    spawnFoe(s, 'raider', s.ship.x + 220, s.ship.y); const uid = s.foes.uid[s.foes.n - 1], n = s.foes.n, x = s.ship.x, near = s.terrain.grid.slice(), mode = s.mode;
    step(s, STILL); s.ev.n = 0;
    assert.deepEqual([s.leg, s.legTick, s.mode, s.phase, mode], [tide, 0, 'sea', 'waves', 'sea']); assert.equal(s.storm, null); assert.equal(s.ports, 0);
    assert.ok(s.foes.n >= n && s.foes.uid.subarray(0, s.foes.n).includes(uid), 'the foes stay'); assert.ok(Math.abs(s.ship.x - x) < 2); assert.deepEqual(s.terrain.grid, near, 'the islands near stay');
    const b = openSeaNotice(DATA, s); assert.equal(b.title, `Tides are changing: ${O.tides[tide - 1]}`);
    at(s, 30); assert.equal(openSeaNotice(DATA, s), null, 'and then it is said');
  }
  assert.deepEqual(D.leg.durationSec, [600, 600, 600]); assert.equal(O.tides.length, D.leg.palette.length);
  assert.equal(legToPrepare('play', 1, 1, true, false), 1); assert.equal(legToPrepare('play', 1, 1, true, true), 2, 'the next colours are painted ahead'); assert.equal(legToPrepare('port', 1, 1, true, false), 1); assert.equal(legToPrepare('sail', 3, 1), 1);
});

test('OSEA-4 foes grow tougher by the minute and by the tide, and levels take more XP', () => {
  for (const strength of IDS) {
    const s = sea({ strength }), { leg } = O.strengths[strength].change; let last = 0;
    for (const tide of [1, 2, 3]) for (const min of [0, 5, 9.9]) {
      s.leg = tide; s.legTick = Math.round(min * 60 * HZ); const m = foeMult(s);
      assert.ok(Math.abs(m - leg.hpMult[tide - 1] * (1 + leg.hpGrowPerMin[tide - 1] * min)) < 1e-9);
      if (min || tide === 1) assert.ok(m > last); last = m;
      spawnFoe(s, 'raider', 900, 0); const i = s.foes.n - 1; assert.ok(Math.abs(s.foes.hp[i] - DATA.foes.raider.hp * m) < 1e-9); assert.equal(s.foes.full[i], s.foes.hp[i]);
    }
  }
  assert.ok(D.xp.curve > DATA.xp.curve);
  for (const S of IDS.map(id => openSeaData(DATA, id))) {
    for (const w of Object.values(S.waves)) { assert.equal(w.ratePerMin.length, 10); assert.equal(w.mixPerMin.length, 10); for (const m of w.mixPerMin) assert.equal(Object.values(m).reduce((a, b) => a + b), 100); }
    for (const [i, w] of [S.waves.leg1, S.waves.leg2, S.waves.leg3].entries()) for (const m of w.mixPerMin) for (const f of Object.keys(m)) assert.ok(S.foes[f].firstLeg <= i + 1, f);
  }
  const legs = createRun(DATA, { seed: 1, leg: 2 }); legs.legTick = 9999; assert.equal(foeMult(legs), DATA.leg.hpMult[1], 'on the legs only by the leg (RUN-4)');
});

test('OSEA-5 two whirlpools a tide, in their windows, each boss tougher than the last', () => {
  const s = sea(); const seen = [];
  for (const tide of [1, 2, 3]) {
    for (const [a, b] of D.whirl.windows) {
      step(s, STILL); assert.ok(s.whirl && s.whirl.at >= a * HZ - 1 && s.whirl.at <= b * HZ + 1, `tide ${tide}: ${s.whirl && s.whirl.at / HZ}`);
      s.legTick = s.whirl.at; step(s, STILL); assert.ok(s.whirl.open); s.ship.x = s.whirl.x; s.ship.y = s.whirl.y;
      for (let k = 0; k < 5 * HZ && !s.arena; k++) { step(s, STILL); s.ev.n = 0; } assert.ok(s.arena); seen.push(s.arena.maxHp);
      for (let k = 0; k < (DATA.whirl.fightSec + 20) * HZ && s.arena; k++) { step(s, STILL); s.ev.n = 0; } assert.equal(s.arena, null); assert.equal(s.mode, 'sea');
    }
    step(s, STILL); assert.equal(s.whirl, null, 'and no third'); if (tide < 3) at(s, 600);
  }
  assert.equal(seen.length, 6); for (let k = 1; k < 6; k++) assert.ok(seen[k] / D.whirl.bossHp[k] > 0.2 && D.whirl.bossHp[k] > D.whirl.bossHp[k - 1]);
});

test('OSEA-5 only a sunk whirlpool boss\'s chest gives a final form, one a boss; other chests give ordinary upgrades', () => {
  const ready = s => { s.weapons.length = 0; s.crew.length = 0; for (const e of DATA.evo.recipes.slice(0, 2)) { s.weapons.push({ id: e.weapon, level: 6 }); s.crew.push({ id: e.crew, level: 1 }); } return s; };
  const open = s => { const n = s.weapons.filter(w => w.from).length; dropChest(s, s.ship.x, s.ship.y); for (let k = 0; k < 3 * HZ && s.mode === 'sea'; k++) step(s, STILL); assert.equal(s.mode, 'chest'); for (let k = 0; k < 9 && s.mode === 'chest'; k++) command(s, 'closeChest'); return s.weapons.filter(w => w.from).length - n; };
  const s = ready(sea({ leg: 3 })); assert.equal(open(s), 0, 'an elite\'s chest');
  s.legTick = s.whirl.at; step(s, STILL); s.ship.x = s.whirl.x; s.ship.y = s.whirl.y; for (let k = 0; k < 5 * HZ && !s.arena; k++) step(s, STILL);

  s.arena.over = { result: 'win', at: s.tick + 1e6 }; assert.equal(open(s), 1); assert.equal(open(s), 0, 'one a boss');
  assert.match(whirlNotice(DATA, Object.assign(at(sea(), 0), { whirl: { open: true } })).text, /final form/);
});

const each = [1, 2, 3];
test('OSEA-6 the Floating Market comes once a tide at its time, near the ship and clear of rocks, with a banner', () => {
  for (const leg of each) for (const seed of [1, 2, 3, 4]) {
    const s = sea({ leg, seed }); assert.equal(s.market.state, 'waits'); at(s, O.market.atSec - 1); assert.equal(s.market.state, 'waits');
    at(s, O.market.atSec); assert.equal(s.market.state, 'here'); const d = Math.hypot(s.market.x - s.ship.x, s.market.y - s.ship.y); assert.ok(d >= O.market.distPx - 60 && d < O.market.distPx + 120, `${d}`);
    for (const b of s.terrain.all.filter(q => q.kind !== 'seaweed')) assert.ok(Math.hypot(b.x - s.market.x, b.y - s.market.y) >= b.r + O.market.touchPx - 1, 'the whole dock is clear');
    assert.match(openSeaNotice(DATA, s).title, /Floating Market/);
  }
  assert.equal(createRun(DATA, { seed: 1 }).market, null, 'none on the legs');
});

test('OSEA-7 it leaves after staySec, and missing it changes nothing', () => {
  const s = sea(); at(s, O.market.atSec); const gold = s.ship.gold; go(s, O.market.staySec - 1); assert.equal(s.market.state, 'here'); go(s, 1.1);
  assert.equal(s.market.state, 'gone'); assert.equal(s.mode, 'sea'); assert.equal(s.ports, 0); assert.equal(s.ship.gold, gold); at(s, 600); assert.equal(s.market.state, 'waits', 'the next tide has its own');
});

test('OSEA-8 sailing up to it opens a port: a repair, the Shipwright and the tavern, once a tide', () => {
  const s = sea(); s.ship.hull = 10; atMarket(s); assert.equal(s.mode, 'port'); assert.ok(s.ship.hull > 10); assert.equal(s.shop.offers.length, DATA.shop.offers); assert.ok(s.tavern); assert.equal(s.ports, 1);
  assert.ok(command(s, 'castOff').ok); s.ship.x = s.market.x; s.ship.y = s.market.y; go(s, 1); assert.equal(s.mode, 'sea', 'only once');
});

test('OSEA-9 Cast Off goes back to the same sea and moment, foes pushed away, and safe for a moment', () => {
  const s = sea(); at(s, O.market.atSec); s.ship.x = s.market.x; s.ship.y = s.market.y; spawnFoe(s, 'raider', s.ship.x + 40, s.ship.y); step(s, STILL); assert.equal(s.mode, 'port');
  const was = [s.leg, s.legTick, s.tick], x = s.ship.x, n = s.foes.n; s.ship.gold = 100; assert.ok(command(s, 'castOff').ok);
  assert.deepEqual([s.leg, s.legTick, s.tick], was); assert.equal(s.mode, 'sea'); assert.equal(s.ship.x, x); assert.equal(s.foes.n, n); assert.ok(n > 0);
  for (let i = 0; i < n; i++) assert.ok(Math.hypot(s.foes.x[i] - s.ship.x, s.foes.y[i] - s.ship.y) >= DATA.whirl.clearPx - 1); assert.ok(s.safeUntil >= s.tick + DATA.whirl.safeSec * HZ - 1);
});

test('OSEA-10 at 30:00 Fort Barnacle comes, and sinking it wins', () => {
  for (const strength of IDS) { const s = sea({ leg: 3, strength }); at(s, 600); assert.equal(s.phase, 'boss'); assert.equal(s.data.boss.hp, O.strengths[strength].change.boss.hp); }
  const s = sea({ leg: 3 }); at(s, 600);
  for (let k = 0; k < 40 * HZ && !(s.foes.n && s.boss && s.boss.maxHp && s.tick > s.boss.stageAt + 20 * HZ); k++) { step(s, STILL); s.ev.n = 0; }
  assert.equal(s.boss.maxHp, O.strengths[IDS[0]].change.boss.hp); for (let k = 0; k < 60 * HZ && running(s); k++) { for (let i = 0; i < s.foes.n; i++) s.foes.hp[i] = Math.min(s.foes.hp[i], 0.01); s.ship.x = s.foes.n ? s.foes.x[0] - 60 : s.ship.x; s.ship.y = s.foes.n ? s.foes.y[0] : s.ship.y; step(s, STILL); s.ev.n = 0; }
  assert.equal(s.ending, 'victory'); const r = results(s); assert.equal(r.legsDone, 3); assert.ok(r.openSea);
});

test('OSEA-11 the clock counts the whole voyage, and the results say how long it lasted', () => {
  const s = sea({ leg: 2, god: false }); at(s, 452); assert.equal(Math.floor(runSec(s)), 1052); s.ship.gold = s.goldEarned = 300; command(s, 'quit'); const r = results(s);
  assert.equal(r.lastedSec, Math.floor(runSec(s))); assert.equal(r.legsDone, 1); assert.match(resultText(DATA, r).line, /^Left after 17:3\d of the Open Sea, Gentle · level/);
  assert.match(resultText(DATA, { ...r, ending: 'victory', win: true, timeAtSeaSec: 2700 }).line, / · 17:3\d at sea/, 'a win says the same time as the clock'); assert.match(keptWords(DATA, r), /^Open Sea, Gentle · level 1 · 17:3\d at sea/);
  for (const id of IDS) { const e = sea({ leg: 2, strength: id }), per = O.strengths[id].change.meta.goldPerDoubloon; e.ship.gold = e.goldEarned = 300; command(e, 'quit'); assert.equal(results(e).doubloons, Math.floor(300 / per)); assert.ok(per >= DATA.meta.goldPerDoubloon, 'never more than on Three Legs'); }
});

test('OSEA-12 the log keeps its best runs on their own page: on one strength wins, then the Storm level, then who lasted longest', () => {
  const r = o => ({ ...results(createRun(DATA, { seed: 1, openSea: true })), ending: 'sunk', ...o }), day = '2026-12-27'; let list;
  for (const o of [{ lastedSec: 700 }, { lastedSec: 1500 }, { lastedSec: 900, storm: 2 }, { lastedSec: 1890, win: true, ending: 'victory' }]) list = addOpenRun(DATA, list, r(o), day);
  assert.deepEqual(list.map(x => x.sec), [1890, 900, 1500, 700]); assert.deepEqual(cleanOpenRuns(DATA, JSON.parse(JSON.stringify(list))), list); assert.deepEqual(cleanOpenRuns(DATA, 'junk'), []);
  for (let k = 0; k < 20; k++) list = addOpenRun(DATA, list, r({ lastedSec: 100 + k }), day); assert.equal(list.length, DATA.logbook.bestRuns);
  assert.ok(PAGES.open); assert.deepEqual(logPage(DATA, { openRuns: list }, 'open').map(e => e.title.split(' · ')[0]).slice(0, 2), ['1. Fort Barnacle sunk', '2. Lasted 15:00']);
  const kept = new Map(), st = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => { kept.set(k, v); }, removeItem: k => { kept.delete(k); } }, legs = { ...results(createRun(DATA, { seed: 1 })), ending: 'sunk' };
  bankRun(st, DATA, 5, { run: r({ lastedSec: 700 }), day }); bankRun(st, DATA, 5, { run: legs, day });
  const s = loadSave(st, DATA); assert.deepEqual([s.seaRuns.length, s.log.best.length], [1, 1]); assert.equal(s.log.ships[legs.hull].runs, 2, 'the rest of the log counts both');
  assert.deepEqual(Object.keys(s.log).sort(), ['best', 'foes', 'have', 'ships'], 'nothing new inside `log`: a game from before 1.4.13 would drop it');
});

test('OSEA-13 a sea full of gems left behind still gets a new one where the foe sank, and no XP is lost; coins too', () => {
  for (const [pool, drop, max] of [['gems', dropGem, DATA.gems.max], ['coins', dropCoin, DATA.coins.max]]) {
    const s = sea(), total = () => [...s[pool].val.subarray(0, s[pool].n)].reduce((a, b) => a + b, 0), g = s[pool];
    for (let i = 0; i < max; i++) drop(s, 3000 + i, 0, 1);
    for (let k = 1; k <= 30; k++) { drop(s, 100 + k, 50, 5); assert.equal(g.n, max); assert.ok(Math.abs(g.x[g.n - 1] - 100 - k) < 1e-9 && g.val[g.n - 1] === 5, 'it lies where it fell'); assert.equal(total(), max + 5 * k); }
    drop(s, 90000, 0, 7); assert.equal(g.n, max); assert.equal(total(), max + 157, 'one further off than all the rest joins the nearest');
  }
});

test('OSEA-13 it is the gem furthest from the ship that goes, into the gem nearest to it; every other one stays as it was', () => {
  for (const [pool, drop, max] of [['gems', dropGem, DATA.gems.max], ['coins', dropCoin, DATA.coins.max]]) {
    const s = sea(), g = s[pool]; s.ship.x = 700; s.ship.y = 400; // not at 0, 0: the distance is from the ship
    for (let i = 0; i < max; i++) { // number 120 lies furthest, 77 is nearest to it, 40 lies by the ship
      const [x, y] = i === 120 ? [-9000, 400] : i === 77 ? [-8900, 400] : i === 40 ? [705, 400] : [2000 + i * 3, 400];
      drop(s, x, y, i + 1);
    }
    const list = () => [...Array(g.n).keys()].map(i => `${g.x[i]},${g.y[i]},${g.val[i]}`).sort(), want = list().filter(t => !t.startsWith('-9000,') && !t.startsWith('-8900,'));
    drop(s, 760, 410, 5);
    assert.deepEqual(list(), [...want, `-8900,400,${78 + 121}`, '760,410,5'].sort(), pool);
  }
});

test('OSEA-4 the spawn rate never falls when the tide turns', () => {
  for (const [a, b] of [['leg1', 'leg2'], ['leg2', 'leg3']]) assert.ok(D.waves[b].ratePerMin[0] >= D.waves[a].ratePerMin.at(-1));
});

// Up to the banner of swarm `nth`, with nothing else at sea.
const W = O.swarms, swarmAt = (nth, s = sea()) => { const sec = nth * W.everySec; s.guns.length = 0; s.leg = Math.floor(sec / 600) + 1; return at(s, sec - (s.leg - 1) * 600); };
const sinkOne = s => { const f = s.foes, i = [...Array(f.n).keys()].find(k => s.swarm.uids.includes(f.uid[k])); const at = [f.x[i], f.y[i]]; f.hp[i] = 0; step(s, STILL); return at; };

test('OSEA-14 nine swarms, every 3 minutes, more each time; from all sides over comeSec after the warning; none on Three Legs', () => {
  assert.equal(W.list.length, 9); W.list.forEach((w, k) => { assert.ok(w.count >= 30 && w.count <= 40 && (!k || w.count > W.list[k - 1].count)); assert.ok(DATA.foes[w.foe].firstLeg <= Math.floor((k + 1) * W.everySec / 600) + 1, w.foe); });
  for (const w of Object.values(D.waves)) assert.equal(w.swarm || null, null, 'these take the place of WAVE-13\'s');
  W.list.forEach(({ foe, count }, k) => {
    const s = swarmAt(k + 1), of = () => s.count.byType[foe] || 0; s.whirl = null; s.whirlNth = 9; assert.equal(s.swarm.nth, k + 1);
    go(s, W.warnSec - 0.1); assert.equal(of(), 0, 'the warning first');
    const sides = new Set(), seen = new Set(); let half = 0;
    for (let t = 0; t < (W.comeSec + 0.2) * HZ; t++) { step(s, STILL); s.ev.n = 0; if (t === W.comeSec * HZ / 2) half = of(); for (let i = 0; i < s.foes.n; i++) if (!seen.has(s.foes.uid[i])) { seen.add(s.foes.uid[i]); const dx = s.foes.x[i] - s.ship.x, dy = s.foes.y[i] - s.ship.y; sides.add(Math.abs(dx) / 2 > Math.abs(dy) ? dx > 0 : `${dy > 0}`); } }
    assert.equal(of(), count); assert.ok(Math.abs(half - count / 2) <= 2, 'evenly'); assert.equal(sides.size, 4, 'from every side');
  });
  const legs = createRun(quiet(), { seed: 5, god: true, noBounty: true }); go(at(legs, W.everySec), 1); assert.equal(legs.swarm, null);
});

test('OSEA-14 a swarm waits for room on the screen', () => {
  const d = quiet(); d.caps.maxAlive = [10, 10, 10]; d.foes.shark.speedPxPerSec = 0; d.foes.tuna.everySec = d.foes.crabNest.everySec = 0; const s = go(swarmAt(1, sea({}, d)), W.warnSec + W.comeSec); assert.equal(s.swarm.uids.length, 10);
  s.foes.n = 0; go(s, 0.1); assert.equal(s.swarm.uids.length, 20, 'the rest take their turn');
});

test('OSEA-15 the banner names the swarm and how many to sink, and the count stands where the tide\'s name does', () => {
  const s = swarmAt(1), need = Math.ceil(W.beatShare * W.list[0].count), n = openSeaNotice(DATA, s);
  s.whirl = null; s.whirlNth = 9; // sharks that can't sink would push the still ship into one, and the voyage's clock stands still in its arena
  assert.equal(n.title, 'Swarm! Sharks!'); assert.ok(n.text.includes(String(need))); assert.equal(tideWords(DATA, s), `Swarm 0/${need}`);
  go(s, W.warnSec + 2); s.foes.hp.fill(1e6, 0, s.foes.n); sinkOne(s); assert.equal(tideWords(DATA, s), `Swarm 1/${need}`); assert.equal(openSeaNotice(DATA, s), null, 'said once, so the market\'s can come');
  go(s, W.beatSec); assert.equal(tideWords(DATA, s), 'Sunny');
});

test('OSEA-16 sinking enough of them in time floats one ordinary chest up where the last sank; too late, none; other foes don\'t count', () => {
  const need = Math.ceil(W.beatShare * W.list[0].count), ready = () => { const d = quiet(); d.foes.shark.speedPxPerSec = 0; return go(swarmAt(1, sea({}, d)), W.warnSec + W.comeSec); };
  const s = ready();
  spawnFoe(s, 'shark', s.ship.x + 150, s.ship.y); s.foes.hp[s.foes.n - 1] = 0; step(s, STILL); assert.equal(s.swarm.sunk, 0, 'not one of the swarm');
  for (let k = 1; k < need; k++) sinkOne(s); assert.equal(s.chests.n, 0);
  const [x, y] = sinkOne(s); assert.deepEqual([s.chests.n, s.swarm.state, openSeaNotice(DATA, s).title], [1, 'beaten', 'Swarm beaten!']); assert.ok(Math.hypot(s.chests.x[0] - x, s.chests.y[0] - y) < 60);
  s.foes.hp[0] = 0; step(s, STILL); assert.equal(s.chests.n, 1, 'one chest a swarm');
  const late = ready(); for (let k = 1; k < need; k++) sinkOne(late); go(late, W.beatSec); assert.equal(late.swarm.state, 'gone'); assert.ok(late.foes.n > 0, 'those left stay'); late.foes.hp[0] = 0; step(late, STILL); assert.equal(late.chests.n, 0);
});

// A swarm all come, one short of beaten, its sharks still.
const almost = (nth = 1, o = {}) => { const d = quiet(); for (const w of W.list) d.foes[w.foe].speedPxPerSec = 0; const s = go(swarmAt(nth, sea(o, d)), W.warnSec + W.comeSec); while (s.swarm.sunk < Math.ceil(W.beatShare * W.list[nth - 1].count) - 1) sinkOne(s); return s; };

test('OSEA-16 beaten within beatSec of the banner, to the tick; a share that isn\'t whole is rounded up', () => {
  for (const [short, state] of [[1, 'beaten'], [0, 'gone']]) { const s = almost(); s.legTick = s.swarm.at + W.beatSec * HZ - short - 1; sinkOne(s); assert.equal(s.swarm.state, state); assert.equal(s.chests.n, short); }
  assert.deepEqual([W.beatSec, W.beatShare], [50, 0.8]); assert.ok(openSeaNotice(DATA, swarmAt(2)).text.includes('Sink 25 '), '80% of 31 is 24.8');
});

test('OSEA-16 for each one a whirlpool swallows another comes, so a whirlpool left alone never costs the chest', () => {
  const d = quiet(); d.foes.shark.speedPxPerSec = 0; const s = go(swarmAt(1, sea({}, d)), W.warnSec + W.comeSec), need = Math.ceil(W.beatShare * W.list[0].count), n = W.list[0].count;
  for (let k = 0; k < 10; k++) s.foes.gone[[...Array(s.foes.n).keys()].find(i => s.swarm.uids.includes(s.foes.uid[i]) && !s.foes.gone[i])] = 2; // as WHIRL-5 marks them
  step(s, STILL); assert.equal(s.swarm.uids.length, n - 10); assert.equal(s.swarm.sunk, 0, 'not sunk'); step(s, STILL); assert.equal(s.swarm.uids.length, n);
  for (let k = 0; k < need; k++) sinkOne(s); assert.equal(s.swarm.state, 'beaten');
});

test('OSEA-16 its clock stands still in a boss\'s arena, and it goes on after', () => {
  const s = almost(), left = () => s.swarm.at + W.beatSec * HZ - s.legTick;
  s.whirl = { at: s.legTick, a: 0, boss: 'kraken', open: true, x: s.ship.x, y: s.ship.y, until: s.legTick + 600, hoard: { gems: [], coins: [], packs: 0, chests: 0, crates: 0 } };
  const before = left(); step(s, STILL); assert.ok(s.arena); let ticks = 0; while (s.arena && ticks++ < (DATA.whirl.fightSec + 30) * HZ) { step(s, STILL); s.ev.n = 0; }
  assert.equal(s.arena, null); assert.ok(ticks > W.beatSec * HZ, 'longer than the swarm has'); assert.ok(before - left() <= 1, `${before - left()} ticks`); assert.equal(s.swarm.state, 'on'); sinkOne(s); assert.equal(s.swarm.state, 'beaten');
});

test('OSEA-16 its chest gives ordinary upgrades, even with a final form ready', () => {
  const s = almost(4); s.weapons.length = 0; s.crew.length = 0; for (const e of DATA.evo.recipes.slice(0, 2)) { s.weapons.push({ id: e.weapon, level: 6 }); s.crew.push({ id: e.crew, level: 1 }); }
  sinkOne(s); assert.equal(s.chests.n, 1); s.ship.x = s.chests.x[0]; s.ship.y = s.chests.y[0]; for (let k = 0; k < 3 * HZ && s.mode === 'sea'; k++) step(s, STILL); assert.equal(s.mode, 'chest'); assert.equal(s.reveals[0].kind, 'upgrade');
});

test('OSEA-14 the ordinary foes keep coming while a swarm is on, and none outlasts its tide', () => {
  const s = sea({}, structuredClone(DATA)); swarmAt(1, s); const n = s.count.byType.raider || 0; go(s, 15); assert.ok(s.count.byType.raider > n + 5);
  const t = almost(3); at(t, 600); assert.equal(t.leg, 2); assert.equal(t.swarm, null);
});

test('OSEA-16 a swarm half beaten is still half beaten in a run taken up again', () => {
  const s = go(swarmAt(2), W.warnSec + 8); s.foes.hp.fill(1e6, 0, s.foes.n); sinkOne(s); const t = unpackRun(s.data === DATA ? DATA : quiet(), JSON.parse(JSON.stringify(packRun(s))));
  assert.deepEqual(t.swarm, s.swarm); go(s, 20); go(t, 20); assert.equal(fingerprint(t), fingerprint(s));
});

test('OSEA-8 LOOK-13 the market opens just past the ends of its piers, on every side, and not before', () => {
  const T = O.market.touchPx, { w, h, anchor: [ax, ay] } = BIT_PICS.marketShip;
  for (const [ux, uy, reach] of [[1, 0, w - ax], [-1, 0, ax], [0, 1, h - ay], [0, -1, ay]]) {
    assert.ok(T >= reach, `the ship's middle stops outside the dock: ${T} and ${reach}`); assert.ok(T <= reach + 14, 'yet close enough to touch it');
    const s = sea(); at(s, O.market.atSec); s.foes.n = 0; s.ship.x = s.market.x + ux * (T + 4); s.ship.y = s.market.y + uy * (T + 4); step(s, STILL); assert.equal(s.mode, 'sea');
    s.ship.x = s.market.x + ux * (T - 1); s.ship.y = s.market.y + uy * (T - 1); step(s, STILL); assert.equal(s.mode, 'port');
  }
});

test('OSEA-9 a wager made at the market lasts over the turn of the tide, until the next market', () => {
  const s = atMarket(); s.ship.gold = 100; assert.ok(command(s, 'wagerStake', 20).ok); assert.ok(command(s, 'castOff').ok); assert.equal(s.wager.leg, 1);
  at(s, 600); assert.equal(s.leg, 2); assert.equal(s.wager.state, 'set'); assert.equal(s.ship.gold, 80);
  at(s, O.market.atSec); s.ship.x = s.market.x; s.ship.y = s.market.y; step(s, STILL); assert.equal(s.mode, 'port'); assert.ok(!s.wager || s.wager.state === 'lost');
});

test('OSEA-3 MID-1 an Open Sea run put away and taken up again plays on exactly alike, over a tide and at the market', () => {
  for (const start of [580, 325]) {
    const a = createRun(DATA, { seed: 3, openSea: true, god: true }); a.ship.x = 700; a.legTick = start * HZ; a.whirl = null; a.whirlNth = 2; let b = unpackRun(DATA, JSON.parse(JSON.stringify(packRun(a)))); const seen = new Set();
    for (let k = 0; k < 70 * HZ; k++) {
      const bot = botInput(a), m = a.market, i = m.state === 'here' && a.mode === 'sea' ? { mx: Math.sign(m.x - a.ship.x), my: Math.sign(m.y - a.ship.y) } : bot; step(a, i); step(b, i); a.ev.n = b.ev.n = 0; seen.add(a.mode); if (k % 300 === 0) { assert.equal(fingerprint(b), fingerprint(a), `${start}+${k}`); b = unpackRun(DATA, JSON.parse(JSON.stringify(packRun(b)))); }
    }
    assert.ok(start === 580 ? a.leg === 2 : seen.has('port')); assert.deepEqual(b.terrain.grid, a.terrain.grid);
  }
});

// --- The rogue wave and the spiky rocks ---------------------------------------
const wildData = () => { const d = quiet(); d.hazards.enabled = true; return d; }, wildSea = (o = {}) => sea(o, wildData());
// Every rogue wave and every set of spiky rocks of a voyage, in seconds of the voyage.
const wildTimes = o => {
  const s = wildSea(o), waves = [], rocks = [], twists = [];
  for (let tide = 1; tide <= 3; tide++) {
    const t0 = (tide - 1) * 600;
    waves.push(...s.wild.waves.map(q => t0 + q.at / HZ)); rocks.push(...s.wild.rocks.map(q => t0 + q.at / HZ)); twists.push(...s.wild.twists.map(q => t0 + q.at / HZ));
    if (tide < 3) { s.wild.waves = []; s.wild.rocks = []; s.wild.twists = []; at(s, 600); assert.equal(s.leg, tide + 1); }
  }
  return { waves, rocks, twists };
};

test('OSEA-17 a rogue wave every 5 to 7 minutes of the voyage, at random, the first no sooner than 5:00, at every captain level', () => {
  assert.deepEqual(O.wild.waveGapSec, [300, 420]);
  const gaps = [];
  for (let seed = 1; seed <= 80; seed++) {
    const { waves } = wildTimes({ seed }), W = DATA.hazards.wave;
    assert.ok(waves.length >= 4 && waves.length <= 5, `${waves.length}`);
    [0, ...waves].forEach((t, k, all) => { if (k) { const g = t - all[k - 1]; gaps.push(g); assert.ok(g > 299.9 && g < 420.1, `${g}`); } });
    assert.ok(waves.at(-1) + W.warnSec + (W.lengthPx + W.thickPx) / W.speedPxPerSec <= 1800.1, 'over before the last fight');
  }
  assert.ok(Math.min(...gaps) < 315 && Math.max(...gaps) > 405, 'the whole range is used');
});

test('OSEA-17 the wave comes at its time with a banner of its own each time, and rolls on over the turn of the tide', () => {
  const s = wildSea(), first = s.wild.waves[0].at / HZ; at(s, first - 1); assert.equal(s.wild.wave, null);
  go(s, 1.1); assert.ok(s.wild.wave); const key = wildNotice(s).key; assert.match(wildNotice(s).title, /Rogue wave/);
  s.wild.wave = null; s.wild.waves = [{ at: 599 * HZ, a: 0 }]; at(s, 599); go(s, 0.1); assert.notEqual(wildNotice(s).key, key);
  const q = s.wild.wave, own = wildNotice(s).key; go(s, 2); assert.equal(s.leg, 2); assert.equal(s.wild.wave, q); assert.equal(wildNotice(s).key, own, 'and is told of once');
  go(s, 8); assert.equal(s.wild.wave, null);
});

test('OSEA-18 no spiky rocks before the first turn of the tide, then as often as WILD-4 says, at every captain level', () => {
  assert.equal(O.wild.rocksFromTide, 2);
  for (let seed = 1; seed <= 20; seed++) {
    const { rocks } = wildTimes({ seed }), R = DATA.hazards.rocks;
    assert.ok(rocks[0] >= 600 + R.fromSec - 0.1 && rocks[0] <= 600 + R.fromSec + R.jitterSec + 0.1, `${rocks[0]}`);
    assert.ok(rocks.length >= 26, `${rocks.length}`);
  }
});

test('OSEA-19 tornadoes from 15:00 of the voyage on, then as often as WILD-8 says, and gone before the last fight', () => {
  assert.equal(O.wild.tornadoFromSec, 900);
  const N = DATA.hazards.tornado, takes = N.formSec + N.staySec;
  for (let seed = 1; seed <= 40; seed++) {
    const { twists } = wildTimes({ seed });
    assert.ok(twists[0] >= 899.9 && twists[0] <= 900 + N.jitterSec + 0.1, `${twists[0]}`);
    assert.ok(twists.filter(x => x < 1200).length >= 2 && twists.filter(x => x > 1200).length >= 4, `${twists}`);
    twists.forEach((x, k) => { if (k) assert.ok(x - twists[k - 1] > takes, 'one at a time'); });
    assert.ok(twists.at(-1) + takes <= 1800.1);
  }
});

test('OSEA-17 MID-1 a voyage put away keeps its next rogue wave', () => {
  const s = wildSea(), t = unpackRun(wildData(), JSON.parse(JSON.stringify(packRun(s))));
  assert.deepEqual(t.wild, s.wild); at(s, 600); at(t, 600); assert.deepEqual(t.wild, s.wild); assert.equal(fingerprint(t), fingerprint(s));
});
