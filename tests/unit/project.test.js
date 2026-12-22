// Project checks: offline, service worker, version, no payments, data matches the rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DATA } from '../../web/data/index.js';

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

test('offline: no http:// or https:// anywhere in web/', () => {
  for (const f of textFiles) {
    const src = readFileSync(join(WEB, f), 'utf8');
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

test('version: 0.2.2 in package.json, web/version.js and web/sw.js', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  const v = readFileSync(join(WEB, 'version.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
  const sw = readFileSync(join(WEB, 'sw.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
  assert.equal(pkg.version, '0.2.2');
  assert.equal(v, pkg.version);
  assert.equal(sw, pkg.version);
});

test('no runtime dependencies; Playwright is a pinned dev dependency only', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.dependencies, undefined);
  for (const v of Object.values(pkg.devDependencies || {})) assert.match(v, /^\d+\.\d+\.\d+$/, 'pinned');
});

test('GOLD-4 web/ has no purchases, ads or payment code', () => {
  const banned = /PaymentRequest|ApplePaySession|apple-pay|google-pay|paypal|stripe|in-app purchase|itms-apps|apps\.apple\.com|play\.google\.com|adsbygoogle|admob/i;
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
  const nums = text.split(/\s*\(/)[0].split(/,\s*/);
  if (nums.length !== n || !nums.every(x => /^-?\d+(\.\d+)?$/.test(x))) return null;
  return nums.map(Number);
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
  // The foe table (section 4).
  const t = { raider: [10, 40, 5, 6, 8], shark: [6, 70, 4, 5, 8], fireShip: [30, 28, 15, 8, 10], seaHorse: [5, 55, 3, 4, 6], crab: [24, 25, 6, 6, 8], tuna: [20, 60, 0, 7, 9], squid: [30, 0, 12, 7, 10], mermaid: [35, 45, 12, 6, 9], sloop: [50, 35, 10, 9, 12], whale: [250, 18, 20, 18, 22], seaSerpent: [400, 45, 12, 14, 16] };
  for (const [id, [hp, sp, td, r, cr]] of Object.entries(t)) {
    const f = DATA.foes[id];
    assert.deepEqual([f.hp, id === 'squid' ? 0 : f.speedPxPerSec, f.touchDamage, f.radiusPx, f.coverRadiusPx], [hp, sp, td, r, cr], id);
  }
});

test('FOE-2 data check: crowd.maxPushPx × sim.tickHz stays below ship.speedPxPerSec', () => {
  assert.ok(DATA.crowd.maxPushPx * DATA.sim.tickHz < DATA.ship.speedPxPerSec);
});

test('WAVE-9 data check: no leg\'s table, newcomers or tuna bring a foe before its firstLeg', () => {
  for (let leg = 1; leg <= DATA.run.legs; leg++) {
    const mixes = DATA.waves.leg1.mixPerMin.map(m => ({ ...m }));
    for (const m of mixes) for (const [k, w] of Object.entries(DATA.waves.newcomers[leg - 1] || {})) m[k] = (m[k] || 0) + w;
    for (const m of mixes) for (const k of Object.keys(m)) assert.ok(DATA.foes[k].firstLeg <= leg, `${k} on leg ${leg}`);
  }
  assert.equal(DATA.foes.tuna.firstLeg, 1);
  assert.equal(DATA.foes[DATA.waves.leg1.elite].firstLeg, 1);
});

test('art: every foe has a sprite in web/art/sprites, using the foe-to-sprite ids in art/README.md', async () => {
  const enemies = await import('../../web/art/sprites/enemies.js');
  for (const [id, f] of Object.entries(DATA.foes)) assert.ok(enemies[f.sprite]?.frames, `${id} -> ${f.sprite}`);
  assert.equal(DATA.foes.sloop.sprite, 'pirateSloop', 'art/README.md: foes.sloop -> pirateSloop');
  const player = await import('../../web/art/sprites/player.js');
  assert.equal(player.sloop.dirs, 16);
});
