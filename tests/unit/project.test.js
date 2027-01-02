// Project checks: offline, service worker, version, no payments, data matches the rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DATA } from '../../web/data/index.js';
import { PALETTES, SLOTS } from '../../web/art/palettes.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const WEB = join(ROOT, 'web');
function walk(dir) {
  const out = [];
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) out.push(...walk(p)); else out.push(p);
  }
  return out;
}
const webFiles = walk(WEB).map(p => relative(WEB, p).split('\\').join('/')).sort();
const textFiles = webFiles.filter(f => /\.(js|html|css|json|webmanifest|svg|txt)$/.test(f));

test('offline: no http:// or https:// anywhere in web/, but for the three of the accounts in cloud.js (ACCT-7)', () => {
  for (const f of textFiles) {
    const src = readFileSync(join(WEB, f), 'utf8');
    if (f === 'js/cloud.js') { assert.deepEqual(src.match(/https?:\/\/[^/']+/gi), ['https://identitytoolkit.googleapis.com', 'https://securetoken.googleapis.com', 'https://firestore.googleapis.com']); continue; }
    assert.ok(!/https?:\/\//i.test(src), `${f} has a remote URL`);
  }
});

test('offline: web/sw.js pre-caches every file under web/', () => {
  const sw = readFileSync(join(WEB, 'sw.js'), 'utf8');
  const list = JSON.parse(sw.match(/const FILES = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"').replace(/,\s*\]/, ']'));
  const expected = webFiles.filter(f => f !== 'sw.js');
  assert.deepEqual([...list].filter(f => f !== './').sort(), expected, 'FILES must list every file in web/ (except sw.js itself)');
  assert.ok(list.includes('./'), 'and the start page');
  assert.equal(new Set(list).size, list.length, 'no repeats');
});

test('version: 1.4.40 in package.json, web/version.js and web/sw.js', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  const v = readFileSync(join(WEB, 'version.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
  const sw = readFileSync(join(WEB, 'sw.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
  assert.equal(pkg.version, '1.4.40');
  assert.equal(v, pkg.version);
  assert.equal(sw, pkg.version);
});

test('no runtime dependencies; Playwright is a pinned dev dependency only', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.dependencies, undefined);
  for (const v of Object.values(pkg.devDependencies || {})) assert.match(v, /^\d+\.\d+\.\d+$/, 'pinned');
});

test('GOLD-4 web/ has no purchases, ads or payment code', () => {
  // (Only the sail pattern's own two words get by: "stripes" and "stripesAtSailmaker", LOOK-1.)
  const banned = /PaymentRequest|ApplePaySession|apple-pay|google-pay|paypal|stripe(?!s(?:\b|AtSailmaker))|in-app purchase|itms-apps|apps\.apple\.com|play\.google\.com|adsbygoogle|admob/i;
  for (const w of ['stripe', 'Stripe(', 'js.stripe', 'stripeSession', 'stripeSecretKey', 'stripeSubscription', 'stripes_key']) assert.ok(banned.test(w), `${w} is caught`);
  for (const w of ['stripes', 'stripesAtSailmaker']) assert.ok(!banned.test(w), w);
  for (const f of textFiles) {
    if (f.startsWith('art/sprites/')) continue; // pixel grids, no code
    assert.ok(!banned.test(readFileSync(join(WEB, f), 'utf8')), f);
  }
});

test('phone: the page is sideways only, fits the safe areas, and its buttons are at least 44 px', () => {
  const html = readFileSync(join(WEB, 'index.html'), 'utf8');
  const css = readFileSync(join(WEB, 'styles.css'), 'utf8');
  const manifest = JSON.parse(readFileSync(join(WEB, 'manifest.webmanifest'), 'utf8'));
  assert.match(html, /viewport-fit=cover/);
  assert.match(css, /env\(safe-area-inset-left/);
  assert.match(css, /env\(safe-area-inset-right/);
  assert.match(css, /min-height:\s*44px/);
  assert.match(css, /min-width:\s*44px/);
  assert.equal(manifest.orientation, 'landscape');
  assert.match(html, /id="rotate"/, 'has the turn-your-phone screen');
  assert.match(html, /id="pausebtn"/);
});

// Read the "Starting values" table in docs/RULES.md and check every key whose
// file exists against web/data, so a number can't drift from Skua's table.
function startingValues() {
  const md = readFileSync(join(ROOT, 'docs', 'RULES.md'), 'utf8');
  const table = md.slice(md.indexOf('## Starting values'));
  const rows = [];
  for (const line of table.split('\n')) {
    const m = line.match(/^\| `([^|]+)` \| ([^|]+) \| `([^`]+)` \|$/);
    if (!m) continue;
    const keys = m[1].split(/`,\s*`/);
    rows.push({ keys, value: m[2].trim(), file: m[3] });
  }
  return rows;
}
function parseValues(text, n) {
  // A JSON-ish array, a quoted string, or n plain numbers separated by commas.
  const arr = text.match(/^\[[^\]]*\]/);
  if (arr && n === 1) { try { return [JSON.parse(arr[0])]; } catch { return null; } }
  const str = text.match(/^"([^"]+)"/);
  if (str && n === 1) return [str[1]];
  const bool = text.match(/^(true|false)\b/);
  if (bool && n === 1) return [bool[1] === 'true'];
  const nums = text.split(/\s*\(/)[0].split(/,\s*/);
  if (nums.length !== n || !nums.every(x => /^-?\d+(\.\d+)?$/.test(x))) return null;
  return nums.map(Number);
}
// The rows of the RULES.md table whose header line starts with `head`, as cells.
function tableUnder(head) {
  const md = readFileSync(join(ROOT, 'docs', 'RULES.md'), 'utf8'), at = md.indexOf(head);
  assert.ok(at >= 0, head);
  return md.slice(at).split('\n\n')[0].split('\n').slice(2).map(l => l.split('|').slice(1, -1).map(c => c.trim()));
}
const get = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), DATA);

test('data: web/data matches the RULES.md "Starting values" for every simple key in the files built so far', () => {
  let checked = 0;
  const built = new Set(readdirSync(join(WEB, 'data')).map(f => `web/data/${f}`));
  for (const row of startingValues()) {
    if (!built.has(row.file)) continue;
    const vals = parseValues(row.value, row.keys.length);
    if (!vals) continue;
    row.keys.forEach((k, i) => {
      if (k.includes('*')) return;
      assert.deepEqual(get(k), vals[i], `${k} in ${row.file}`);
      checked++;
    });
  }
  assert.ok(checked >= 60, `checked ${checked} keys`);
  // The foe table (section 4), every number in it.
  const foes = tableUnder('| Foe | HP |');
  const names = { 'Great White': 'greatWhite', 'Old Snapper': 'oldSnapper', 'Queen Jelly': 'queenJelly', 'Rowboat Raider': 'raider', Shark: 'shark', 'Fire Ship': 'fireShip', 'Sea Horse': 'seaHorse', Crab: 'crab', Tuna: 'tuna', Squid: 'squid', Mermaid: 'mermaid', 'Pirate Sloop': 'sloop', 'Ghost Ship': 'ghostShip', 'Thieving Gull': 'gull', 'Moon Jelly': 'moonJelly', 'Little Jelly': 'littleJelly', 'War Drummer': 'drummer', 'Bomb Barge': 'barge', 'Snapper Turtle': 'turtle', 'Crab Nest': 'crabNest', Whale: 'whale', 'Sea Serpent': 'seaSerpent' };
  const seen = [];
  for (const [name, hp, speed, touch, r, cover, gem, coin, first] of foes) {
    const plain = name.replace(/ \(.*/, ''), num = x => Number(/^\d+/.exec(x)[0]);
    if (plain === 'Fort Barnacle') {
      const b = DATA.boss;
      assert.deepEqual([b.hp, b.speedPxPerSec, b.touchDamage, b.radiusPx, b.coverRadiusPx], [hp, speed, touch, r, cover].map(num), name);
      continue;
    }
    const f = DATA.foes[names[plain]], c = coin === 'none' ? [0, 0] : /^(\d+)%, (\d+) gold/.exec(coin).slice(1).map(Number);
    assert.deepEqual([f.hp, f.speedPxPerSec, f.touchDamage, f.radiusPx, f.coverRadiusPx, f.gem, Math.round(f.coinChance * 100), f.coinValue, f.firstLeg],
      [num(hp), speed.startsWith('none') ? 0 : num(speed), num(touch), num(r), num(cover), gem.split(',')[0], ...c, num(first)], name);
    seen.push(names[plain]);
  }
  assert.deepEqual(seen.sort(), Object.keys(DATA.foes).sort(), 'every foe has its row');
  // The hull table (section 10).
  const hulls = tableUnder('| Hull (key, sprite) |').map(([name, price, hull, speed, turn, r]) => [/`(\w+)`/.exec(name)[1], price === 'free' ? 0 : Number(price), Number(hull), Number(speed), parseInt(turn, 10), Number(r)]);
  assert.deepEqual(Object.entries(DATA.hulls).map(([id, h]) => [id, h.price, h.hull, h.speedPxPerSec, h.turnDegPerSec, h.radiusPx]), hulls);
  // Leg 1's wave table (section 4; legs 2 and 3: WAVE-10 below).
  const leg1 = tableUnder('| Minute | Spawn rate');
  assert.deepEqual(leg1.map(r => Number(r[1])), DATA.waves.leg1.ratePerMin);
  assert.deepEqual(leg1.map(r => Object.fromEntries(r[2].split(', ').map(x => /^(.+) (\d+)%$/.exec(x)).map(([, n, w]) => [names[n] || names[`Rowboat ${n}`], Number(w)]))), DATA.waves.leg1.mixPerMin);
});

test('GUN-2 data check: every weapon row in the Starting values table matches web/data/weapons.js, number by number', () => {
  let rows = 0;
  for (const row of startingValues()) {
    const m = row.keys[0].match(/^weapons\.(\w+)$/);
    if (!m || !DATA.weapons[m[1]] || !DATA.weapons[m[1]].kind) continue;
    const pairs = [...row.value.split(', levels as in')[0].matchAll(/(\w+) (\[[^\]]*\]|-?\d+(?:\.\d+)?)/g)];
    assert.ok(pairs.length >= 5, row.value);
    for (const [, k, v] of pairs) assert.deepEqual(DATA.weapons[m[1]][k], JSON.parse(v), `${m[1]}.${k}`);
    rows++;
  }
  assert.equal(rows, Object.keys(DATA.weapons).filter(k => DATA.weapons[k].kind).length, 'every weapon has its row');
});

test('EVO-1 data check: the evo.recipes row in the Starting values table matches web/data/weapons.js, in order, and every evolution\'s numbers have their row there', () => {
  const rows = startingValues();
  const row = rows.find(r => r.keys[0] === 'evo.recipes');
  const recipes = [...row.value.matchAll(/(\w+) \+ (\w+) = (\w+)/g)].map(([, weapon, crew, becomes]) => ({ weapon, crew, becomes }));
  assert.deepEqual(DATA.evo.recipes, recipes);
  const unions = rows.find(r => r.keys[0] === 'evo.unions');
  assert.deepEqual(DATA.evo.unions, [...unions.value.matchAll(/(\w+) \+ (\w+) = (\w+)/g)].map(([, weapon, other, becomes]) => ({ weapon, with: other, becomes }))); // UNI-1
  const listed = new Set(rows.flatMap(r => r.keys));
  for (const { becomes } of DATA.evo.unions) for (const k of Object.keys(DATA.evo[becomes])) if (k !== 'name') assert.ok(listed.has(`evo.${becomes}.${k}`), `${becomes}.${k}`);
  for (const { weapon, crew, becomes } of recipes) {
    assert.ok(DATA.weapons[weapon].kind && DATA.crew[crew].name && DATA.evo[becomes].name, becomes);
    for (const k of Object.keys(DATA.evo[becomes])) if (k !== 'name') assert.ok(listed.has(`evo.${becomes}.${k}`), `${becomes}.${k}`);
  }
});

test('GUN-5 data check: limits.shotHitMemory is at least the highest pierce a weapon can reach', () => {
  for (const id of Object.keys(DATA.weapons)) {
    const w = DATA.weapons[id];
    if (!w.pierce) continue;
    const most = w.pierce + w.levels.reduce((a, l) => a + (l.pierce || 0), 0);
    assert.ok(most <= DATA.limits.shotHitMemory, `${id} pierces ${most}`);
  }
});

test('FOE-2 data check: crowd.maxPushPx × sim.tickHz stays below ship.speedPxPerSec', () => {
  assert.ok(DATA.crowd.maxPushPx * DATA.sim.tickHz < DATA.ship.speedPxPerSec);
});

test('HULL-4 data check: for every hull the push limit stays below its speed (FOE-2) and its radius plus a crate\'s stays below flotsam.minDistPx (HEAL-3)', () => {
  assert.equal(Object.keys(DATA.hulls).length, 9);
  for (const [id, h] of Object.entries(DATA.hulls)) {
    assert.ok(DATA.crowd.maxPushPx * DATA.sim.tickHz < h.speedPxPerSec, `${id}: speed ${h.speedPxPerSec}`);
    assert.ok(h.radiusPx + DATA.flotsam.radiusPx < DATA.flotsam.minDistPx, `${id}: radius ${h.radiusPx}`);
    assert.ok((h.pushCutPct || 0) >= 0 && (h.pushCutPct || 0) < 100, `${id}: HULL-13`);
    assert.ok(h.speedPxPerSec >= 70 && h.radiusPx <= 9, `${id}: slow or wide enough that a boss attack has no way out`);
  }
});

test('HULL-1 HULL-3 data check: the starting weapons match RULES.md, the Sloop has the ship.* values, and every hull has its sprite', async () => {
  const row = startingValues().find(r => r.keys[0] === 'hulls.*.startWeapons');
  const want = Object.fromEntries(row.value.split('; ').map(p => p.split(': ')).map(([id, l]) => [id, l === 'none' ? [] : l.split(', ').map(w => ({ id: w.split(' ')[0], level: Number(w.split(' ')[1]) }))]));
  assert.deepEqual(Object.fromEntries(Object.entries(DATA.hulls).map(([id, h]) => [id, h.startWeapons])), want);
  const { hull, speedPxPerSec, turnDegPerSec, radiusPx } = DATA.ship, s = DATA.hulls.sloop;
  assert.deepEqual([s.hull, s.speedPxPerSec, s.turnDegPerSec, s.radiusPx, s.startWeapons], [hull, speedPxPerSec, turnDegPerSec, radiusPx, [{ id: DATA.run.startWeapon, level: 1 }]]);
  const player = await import('../../web/art/sprites/player.js');
  for (const id of Object.keys(DATA.hulls)) assert.equal(player[id].dirs, 16, id);
});

test('SHIP-2 SHIP-3 SHIP-4 data check: ship levels match RULES.md, and every ship has a level 5 of its own', () => {
  const row = k => startingValues().find(r => r.keys[0] === k).value;
  assert.deepEqual(DATA.hullLevels.costs, JSON.parse(row('hullLevels.costs')));
  assert.deepEqual(DATA.hullLevels.gives, row('hullLevels.gives').split('; ').map(p => p.split(' ')).map(([k, v]) => ({ [k]: Number(v) })));
  assert.equal(DATA.hullLevels.gives.length, DATA.hullLevels.costs.length - 1);
  const guns = Object.fromEntries(row('hulls.*.top.weapon').split('; ').map(p => p.split(': ')));
  for (const [id, h] of Object.entries(DATA.hulls)) {
    assert.equal(h.top.weapon, guns[id], id);
    assert.equal(Object.keys(h.top).length, 1, id);
    if (h.top.weapon) assert.ok(h.startWeapons.some(w => w.id === h.top.weapon && w.level < DATA.weapons.maxLevel), id);
  }
});

test('LOOK-3 data check: the paint names cover exactly the drawn dyes, and the defaults match RULES.md', async () => {
  const { SAIL_DYES, TRIM_DYES } = await import('../../web/art/sprites/player.js');
  assert.deepEqual(Object.keys(DATA.look.sails), Object.keys(SAIL_DYES));
  assert.deepEqual(Object.keys(DATA.look.trims), Object.keys(TRIM_DYES));
  const names = [...Object.values(DATA.look.sails), ...Object.values(DATA.look.trims)];
  assert.ok(names.every(n => /^[A-Z]/.test(n)));
  const row = startingValues().find(r => r.keys[0] === 'look.paint');
  assert.deepEqual(DATA.look.paint, Object.fromEntries([...row.value.matchAll(/(\w+) "(\w+)"/g)].map(m => [m[1], m[2]])));
});

test('WAVE-9 data check: no leg\'s own table, elite, swarm or tuna brings a foe before its firstLeg', () => {
  for (let leg = 1; leg <= DATA.run.legs; leg++) {
    const W = DATA.waves[`leg${leg}`];
    for (const m of W.mixPerMin) for (const k of Object.keys(m)) assert.ok(DATA.foes[k].firstLeg <= leg, `${k} on leg ${leg}`);
    for (const id of W.elites) assert.ok(DATA.foes[id].firstLeg <= leg, `leg ${leg}'s elite ${id}`);
    if (W.swarm) assert.ok(DATA.foes[W.swarm.foe].firstLeg <= leg, `leg ${leg}'s swarm`);
  }
  assert.equal(DATA.foes.tuna.firstLeg, 1);
});

test('WAVE-10 data check: every leg has a complete table (a rate and weights adding up to 100 for each minute), and legs 2 and 3 match the tables in RULES.md', () => {
  for (let leg = 1; leg <= DATA.run.legs; leg++) {
    const W = DATA.waves[`leg${leg}`], minutes = Math.ceil(DATA.leg.durationSec[leg - 1] / 60);
    assert.equal(W.ratePerMin.length, minutes);
    assert.equal(W.mixPerMin.length, minutes);
    for (const m of W.mixPerMin) assert.equal(Object.values(m).reduce((a, b) => a + b, 0), 100, `leg ${leg}`);
    assert.ok(W.elites.length > 1 && W.elites.every(id => DATA.foes[id].elite)); // WAVE-14
  }
  const md = readFileSync(join(ROOT, 'docs', 'RULES.md'), 'utf8');
  const ids = { Raider: 'raider', Shark: 'shark', 'Sea Horse': 'seaHorse', Crab: 'crab', 'Fire Ship': 'fireShip', Squid: 'squid', Mermaid: 'mermaid', 'Pirate Sloop': 'sloop', Whale: 'whale', 'Moon Jelly': 'moonJelly', 'Ghost Ship': 'ghostShip', 'War Drummer': 'drummer', 'Bomb Barge': 'barge', 'Snapper Turtle': 'turtle' };
  for (const leg of [2, 3]) {
    const W = DATA.waves[`leg${leg}`], minutes = Math.ceil(DATA.leg.durationSec[leg - 1] / 60);
    const lines = md.slice(md.indexOf(`**Leg ${leg}, the `)).split('\n').filter(l => l.startsWith('|')).slice(0, 2 + minutes).map(l => l.split('|').slice(1, -1).map(c => c.trim()));
    const foes = lines[0].slice(3).map(h => ids[h]);
    assert.ok(foes.length >= 7 && foes.every(Boolean), `leg ${leg}'s columns: ${lines[0]}`);
    lines.slice(2).forEach((row, m) => {
      assert.equal(W.ratePerMin[m], Number(row[1]), `leg ${leg} minute ${m} rate`);
      assert.ok(Math.abs(W.ratePerMin[m] * DATA.leg.rateMult[leg - 1] - Number(row[2])) < 0.006, `leg ${leg} minute ${m} real rate`);
      const want = {};
      row.slice(3).forEach((c, i) => { if (c) want[foes[i]] = Number(c); });
      assert.deepEqual(W.mixPerMin[m], want, `leg ${leg} minute ${m} mix`);
    });
  }
});

test('WAVE-13 data check: the swarms match RULES.md, and every swarm time falls inside a surge and before the leg ends', () => {
  let rows = 0;
  for (const row of startingValues()) {
    const m = row.keys[0].match(/^waves\.leg(\d)\.swarm$/);
    if (!m) continue;
    const v = row.value.match(/^foe (\w+), count (\d+), gapPx (\d+), atSec (\[[^\]]*\])/);
    assert.deepEqual(DATA.waves[`leg${m[1]}`].swarm, { foe: v[1], count: Number(v[2]), gapPx: Number(v[3]), atSec: JSON.parse(v[4]) }, row.keys[0]);
    rows++;
  }
  assert.equal(rows, 2, 'both swarms are in the Starting values table');
  const { surgeSec, lullSec } = DATA.wave;
  for (let leg = 1; leg <= DATA.run.legs; leg++) for (const t of DATA.waves[`leg${leg}`].swarm?.atSec || []) {
    assert.ok(t > 0 && t < DATA.leg.durationSec[leg - 1] && t % (surgeSec + lullSec) < surgeSec, `leg ${leg}: ${t} s`);
  }
});

test('RUN-11 data check: leg.palette names a palette of web/art/palettes.js for each leg: sunny, moonlit, dusk', () => {
  assert.deepEqual(DATA.leg.palette, ['sunny', 'moonlit', 'dusk']);
  assert.equal(DATA.leg.palette.length, DATA.run.legs);
  for (const name of DATA.leg.palette) assert.equal(PALETTES[name].colors.length, SLOTS.length, name);
});

test('art: every foe has a sprite in web/art/sprites, using the foe-to-sprite ids in art/README.md', async () => {
  const enemies = await import('../../web/art/sprites/enemies.js');
  for (const [id, f] of Object.entries(DATA.foes)) assert.ok(enemies[f.sprite]?.frames, `${id} -> ${f.sprite}`);
  assert.equal(DATA.foes.sloop.sprite, 'pirateSloop', 'art/README.md: foes.sloop -> pirateSloop');
  const player = await import('../../web/art/sprites/player.js');
  assert.equal(player.sloop.dirs, 16);
});

test('no two rules share an ID', () => {
  const ids = readFileSync(join(ROOT, 'docs', 'RULES.md'), 'utf8').split('\n').map(l => (/^\s*- \*\*([A-Z]+-\d+)\*\*/.exec(l) || [])[1]).filter(Boolean);
  assert.ok(ids.length > 300); assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
});
