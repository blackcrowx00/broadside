// No sign covers who walks there (ISLE-10, PORT-12) in Chromium: every spot the pirate can get to on the start island and in each port,
// the cat on each of them too, on a small phone, an ordinary one and an iPad. Part of `--only island` and `--only port`.
// The game's own loop is held and called by hand, one picture a spot. Where a sign (or the dockhands' words) hangs over a figure, every dot of the figure
// must be on the layer above the signs; and at the worst spot of each sign real pictures with and without the signs are compared.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { newPage } from './browser-kit.js';
import { DATA } from '../web/data/index.js';

const SCREENS = [[568, 320, 2], [844, 390, 3], [1180, 820, 2]], STEP = 4; // CSS px and dots a px; and a spot every so many game px
const sleep = ms => new Promise(r => setTimeout(r, ms));

// In the page: takes over the loop, and leaves window.__spots with what the checks below use.
const hold = async ([where, step]) => {
  await new Promise(done => { window.requestAnimationFrame = f => { window.__loop = f; done(); return 0; }; });
  document.head.insertAdjacentHTML('beforeend', '<style>* { pointer-events: auto !important; } .nosigns .islesign, .nosigns #portsay { visibility: hidden !important; }</style>'); // so that elementsFromPoint sees the signs
  const [{ FOOT, pirateLook }, { catSits }, { createSpriteBank }, { pixelScale, coverScale }, { SIZE }, { pickedCaptain }] = await Promise.all(['foot-art', '../engine/cat', 'sprites', 'view', '../art/port', '../engine/captains'].map(f => import(`./js/${f}.js`)));
  const G = window.__game, s = where === 'island' ? G.island : G.port.place, { map, me, cat, data } = s, { px } = map, bank = createSpriteBank(), T = performance.now(), dpr = devicePixelRatio;
  const v = where === 'island' ? pixelScale(innerWidth, innerHeight, dpr, data.foot.viewWPx, data.foot.viewHPx) : coverScale(innerWidth, innerHeight, dpr, ...SIZE), k = v.scale / dpr;
  const along = (at, size, land) => Math.round(land <= size ? (land - size) / 2 : Math.min(Math.max(at - size / 2, 0), land - size));
  const free = (x, y) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([a, b]) => map.block[Math.floor((y + b * me.r) / px) * map.w + Math.floor((x + a * me.r) / px)] === 0);
  const from = [Math.round(me.x), Math.round(me.y)], spots = [from], seen = new Set([from.join()]); // all the ground there is a way to
  for (let i = 0; i < spots.length; i++) for (const [a, b] of [[step, 0], [-step, 0], [0, step], [0, -step]]) { const p = [spots[i][0] + a, spots[i][1] + b]; if (!seen.has(p.join()) && free(...p)) { seen.add(p.join()); spots.push(p); } }
  const dots = new Map(); // the whole dots of a sprite's frame, as [x, y] in it
  const solid = (spr, frame, flip) => {
    const key = `${frame} ${flip}`; if (!dots.has(spr)) dots.set(spr, {}); const have = dots.get(spr); if (have[key]) return have[key];
    const c = bank.get(spr.frames[frame], flip), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, out = [];
    for (let i = 3; i < d.length; i += 4) if (d[i] > 250) out.push([(i >> 2) % c.width, Math.floor((i >> 2) / c.width)]);
    return have[key] = out;
  };
  // The two figures as they are drawn just now: their dots on the screen, in game px.
  const figures = () => {
    const cx = along(me.x, v.bufW, map.w * px), cy = along(me.y, v.bufH, map.h * px), [spr, flip] = pirateLook(me.face, pickedCaptain(data, G.save)), cos = Math.cos(cat.face), sin = Math.sin(cat.face);
    const pet = catSits(data, cat) ? FOOT.catSit : Math.abs(cos) >= Math.abs(sin) * 0.9 ? FOOT.catEast : sin < 0 ? FOOT.catNorth : FOOT.catSouth;
    return [['pirate', me, spr, flip], ['cat', cat, pet, pet === FOOT.catEast && cos < 0]].map(([name, o, spr, flip]) => {
      const frame = o === me && me.moving ? Math.floor(s.tick / data.sim.tickHz * 8) % 4 : o === me ? 0 : spr === FOOT.catSit ? (s.tick / data.sim.tickHz % 3 < 0.4 ? 1 : 0) : cat.moving ? Math.floor(s.tick / data.sim.tickHz * spr.fps) % spr.frames.length : 0;
      const left = Math.round(o.x - cx) - (flip ? spr.w - 1 - spr.anchor[0] : spr.anchor[0]), top = Math.round(o.y + 4 - cy) - spr.anchor[1];
      return { name, left, top, w: spr.w, h: spr.h, at: solid(spr, frame, flip).map(([x, y]) => [left + x, top + y]) };
    });
  };
  const layer = document.getElementById(where === 'island' ? 'islefront' : 'portfront');
  // Which signs hang over a figure, with how many of its dots, and how many of those the player doesn't see.
  const look = () => {
    const out = [];
    for (const f of figures()) {
      const box = [f.left * k, f.top * k, (f.left + f.w) * k, (f.top + f.h) * k]; let d = null;
      for (const e of document.querySelectorAll('.islesign, #portsay span')) {
        const r = e.getBoundingClientRect(), low = r.bottom + 2; // and its shadow
        if (!r.width || r.left >= box[2] || r.right <= box[0] || r.top >= box[3] || low <= box[1]) continue;
        const under = f.at.filter(([x, y]) => x >= 0 && y >= 0 && (x + 0.5) * k < innerWidth && (y + 0.5) * k < innerHeight && (x + 0.5) * k > r.left && (x + 0.5) * k < r.right && (y + 0.5) * k > r.top && (y + 0.5) * k < low); if (!under.length) continue;
        const [mx, my] = under[0].map(q => (q + 0.5) * k), stack = document.elementsFromPoint(mx, my), up = stack.indexOf(layer), sign = stack.indexOf(e), above = up >= 0 && (sign < 0 || up < sign);
        if (above) { const b = layer.getBoundingClientRect(); if (Math.abs(b.left) > 0.01 || Math.abs(b.top) > 0.01 || Math.abs(b.width / layer.width - k) > 0.01) return [{ figure: 'the layer', sign: 'lies wrong', under: 1, hidden: 1 }]; d ||= layer.getContext('2d').getImageData(f.left, f.top, f.w, f.h).data; }
        out.push({ figure: f.name, sign: e.dataset.sign || e.id || 'board', under: under.length, hidden: above ? under.filter(([x, y]) => d[((y - f.top) * f.w + x - f.left) * 4 + 3] < 250).length : under.length });
      }
    }
    return out;
  };
  const draw = () => window.__loop(T);
  const put = (i, j = i) => { [me.x, me.y] = spots[i]; [cat.x, cat.y] = spots[j]; me.moving = i % 3 === 0; me.face = (i % 4) * Math.PI / 2; cat.face = (j % 5) * Math.PI / 2; cat.still = j % 5 === 4 ? 1e4 : 0; cat.moving = j % 3 === 1 && !cat.still; s.tick = i * 5; draw(); };
  draw(); window.__spots = { spots, put, look, figures, draw, k, s };
  return spots.length;
};
// Every spot: { met: how often a sign hung over a figure, hidden: the spots where some of it wasn't seen, worst: per sign and figure }.
const sweep = () => {
  const { spots, put, look } = window.__spots, n = spots.length, worst = {}, hidden = []; let met = 0;
  for (let i = 0; i < n; i++) { const j = (i + 7) % n; put(i, j); for (const o of look()) { met++; const id = `${o.figure} ${o.sign}`; if (!worst[id] || o.under > worst[id].under) worst[id] = { ...o, i, j }; if (o.hidden) hidden.push(`${o.figure} at ${spots[o.figure === 'cat' ? j : i].map(q => (q / 16).toFixed(1)).join()} under ${o.sign}`); } }
  return { met, hidden: hidden.length, some: hidden.slice(0, 3), worst };
};
// ISLE-7: and on the way in at every door, until the dark takes them.
const doorways = async () => {
  const { s, look, draw } = window.__spots, { ashoreEnter, ashoreStep, ashoreLeave } = await import('./engine/ashore.js'), bad = []; let n = 0;
  for (const [id, p] of Object.entries(s.land.places)) if (p.door) { [s.me.x, s.me.y] = p.at.map(q => q * s.map.px); ashoreEnter(s, id); while (s.enter && s.enter.t / (s.land.enterSec * s.data.sim.tickHz) < 0.7) { ashoreStep(s, {}); if (s.enter) { draw(); n++; bad.push(...look().filter(o => o.hidden && o.figure === 'pirate').map(o => `${id}: ${o.sign}`)); } } s.enter = null; ashoreLeave(s); }
  return [n, bad];
};
// Walking past a sign with a key held, a sixtieth of a second at a time: down the pier, or the quay to the dockhands' words, and up again.
const stroll = async where => {
  const { s, look } = window.__spots, bad = []; let T = performance.now() + 1000, met = 0, frames = 0; const press = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));
  [s.me.x, s.me.y] = (where === 'island' ? [13, 10] : [2.8, 12]).map(q => q * s.map.px); window.__loop(T);
  for (const code of ['ArrowDown', 'ArrowUp']) { press('keydown', code); for (let i = 0; i < 90; i++) { window.__loop(T += 1000 / 60); frames++; for (const o of look()) { met++; if (o.hidden) bad.push(`${o.figure} under ${o.sign} in frame ${frames}`); } } press('keyup', code); }
  return [frames, met, bad];
};
// Two pictures of the same moment, with the signs and without: the most that a dot of the figure differs, in levels of 256.
async function compare(page, { figure, i, j }) {
  await page.evaluate(([i, j]) => window.__spots.put(i, j), [i, j]);
  const shot = async () => (await page.screenshot()).toString('base64'), a = await shot(); await page.evaluate(() => document.body.classList.add('nosigns')); const b = await shot(); await page.evaluate(() => document.body.classList.remove('nosigns'));
  return page.evaluate(async ([figure, a, b]) => {
    const read = async t => { const i = new Image(); i.src = `data:image/png;base64,${t}`; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g; };
    const [p, q] = [await read(a), await read(b)], dot = window.__spots.k * devicePixelRatio, f = window.__spots.figures().find(o => o.name === figure); let most = 0;
    for (const [x, y] of f.at) { const X = Math.round(x * dot), Y = Math.round(y * dot); if (X < 0 || Y < 0 || X + dot > p.canvas.width || Y + dot > p.canvas.height) continue; const [m, n] = [p, q].map(g => g.getImageData(X, Y, dot, dot).data); for (let i = 0; i < m.length; i++) most = Math.max(most, Math.abs(m[i] - n[i])); }
    return most;
  }, [figure, a, b]);
}

export async function checkSigns({ browser, base, ok, shotsDir, where }) {
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });
  const rule = where === 'island' ? 'ISLE-10' : 'PORT-12';
  for (const [w, h, dots] of SCREENS) for (const id of where === 'island' ? ['island'] : DATA.ports.deck) {
    const { context, page } = await newPage(browser, dots, { width: w, height: h }), size = `${id}, ${w} × ${h}`;
    await page.addInitScript(s => { if (!localStorage.getItem('broadside.save')) localStorage.setItem('broadside.save', JSON.stringify(s)); }, { version: 3, captainXp: 100, hull: 'sloop', hulls: ['sloop'], doubloons: 321 }); // too new for the cave, so its board hangs too (CAVE-20)
    await page.goto(where === 'island' ? base : `${base}?port=${id}&seed=3`);
    if (where === 'island') { await page.tap('#ashore'); await page.waitForSelector('#isleback:not([hidden])'); }
    else {
      await page.evaluate(() => document.querySelector('#title [data-leg]').click()); await page.waitForFunction(() => window.__game.flow.mode === 'play'); await page.evaluate(() => { const s = window.__game.sim; s.god = true; s.toPort = true; });
      await page.waitForSelector('#quicklist', { state: 'visible', timeout: 15000 }); await page.evaluate(() => { document.querySelector('[data-sign="bottle"]').hidden = false; const p = document.getElementById('portpaid'); p.hidden = false; p.textContent = 'High Tide: cashed out 120 gold.'; }); // a test run has no bottle and won nothing: that sign and those words can be there all the same
    }
    await sleep(1500);
    const n = await page.evaluate(hold, [where, STEP]), r = await page.evaluate(sweep), [steps, bad] = await page.evaluate(doorways);
    ok(!r.hidden && n > 300, `${rule} ${size}: no sign covers the pirate or the cat at any of ${n} spots, though one hangs over them ${r.met} times${r.hidden ? `: NOT at ${r.hidden}, such as ${r.some.join('; ')}` : ''}`);
    ok(!bad.length && steps > 10, `${rule} ${size}: nor on the way in at a door (${steps} pictures) ${[...new Set(bad)].join(', ')}`);
    const [frames, met, seen] = await page.evaluate(stroll, where); ok(!seen.length && met > 0, `${rule} ${size}: walking past a sign, it covers neither in any of ${frames} frames (over them ${met} times) ${seen.slice(0, 3).join(', ')}`);
    const most = []; for (const [what, o] of Object.entries(r.worst)) { const d = await compare(page, o); if (d > 3) most.push(`${what} ${d}`); if (shotsDir && o.figure === 'pirate') { await page.evaluate(([i, j]) => window.__spots.put(i, j), [o.i, o.j]); await page.screenshot({ path: join(shotsDir, `sign-${id}-${o.sign}-${w}.png`) }); } }
    ok(!most.length, `${rule} ${size}: at the worst spot of each sign (${Object.keys(r.worst).join(', ') || 'none'}) the pictures with and without the signs show the same figure ${most.join(', ')}`);
    ok(!page.errors.length, `${size}: no page errors ${page.errors.join(' | ')}`);
    await context.close();
  }
}
