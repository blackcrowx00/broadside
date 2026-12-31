// No sign covers who walks there (ISLE-10, PORT-12) in Chromium: every spot the pirate can get to on the start island and in each port,
// the cat on each of them too, on a small phone, an ordinary one and an iPad. Part of `--only island` and `--only port`.
// The game's own loop is held and called by hand, one picture a spot. Where a sign (or the dockhands' words) hangs over a figure, every dot of the figure
// that can be seen must be on the layer above the signs, and no other: a dot that a crate hides would be a hole in the sign. What can be seen is found
// by drawing the figures in two loud colours: those dots differ. And at the worst spots of each sign real pictures are compared.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { newPage } from './browser-kit.js';
import { DATA } from '../web/data/index.js';

const SCREENS = [[568, 320, 2], [844, 390, 3], [1180, 820, 2]], STEP = 4; // CSS px and dots a px; and a spot every so many game px
const sleep = ms => new Promise(r => setTimeout(r, ms));

// In the page: takes over the loop, and leaves window.__spots with what the checks below use.
const hold = async ([where, step]) => {
  await new Promise(done => { window.requestAnimationFrame = f => { window.__loop = f; done(); return 0; }; });
  document.head.insertAdjacentHTML('beforeend', '<style>* { pointer-events: auto !important; } .nosigns .islesign, .nosigns #portsay, .nolayer .infront { visibility: hidden !important; }</style>'); // so that elementsFromPoint sees the signs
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
  const layer = document.getElementById(where === 'island' ? 'islefront' : 'portfront'), screen = document.getElementById('game'), small = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  // The figures in one flat colour, in place of their own.
  const loud = new Map(), flat = (spr, rgb) => {
    if (!loud.has(spr)) loud.set(spr, {}); const have = loud.get(spr);
    return have[rgb] ||= { ...spr, frames: spr.frames.map(({ data, sw, x, y, w, h }) => { const out = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) out.set([...rgb, data[((y + Math.floor(i / w)) * sw + x + i % w) * 4 + 3]], i * 4); return { data: out, sw: w, x: 0, y: 0, w, h }; }) };
  };
  const shot = (f, rgb, names) => {
    const was = names.map(n => FOOT[n]); names.forEach((n, i) => { FOOT[n] = flat(was[i], rgb); }); window.__loop(window.__spots.T); names.forEach((n, i) => { FOOT[n] = was[i]; });
    small.canvas.width = f.w; small.canvas.height = f.h; small.imageSmoothingEnabled = false; small.drawImage(screen, f.left * v.scale, f.top * v.scale, f.w * v.scale, f.h * v.scale, 0, 0, f.w, f.h); return small.getImageData(0, 0, f.w, f.h).data;
  };
  // For every dot of a figure's box, row by row: can one of the two be seen there?
  const visible = f => {
    const names = Object.keys(FOOT).filter(n => [pirateLook(me.face, pickedCaptain(data, G.save))[0], FOOT.catSit, FOOT.catEast, FOOT.catNorth, FOOT.catSouth].includes(FOOT[n]));
    const [p, q] = [[255, 0, 255], [0, 255, 0]].map(c => shot(f, c, names)); window.__loop(window.__spots.T);
    return Array.from({ length: f.w * f.h }, (_, i) => Math.max(...[0, 1, 2].map(c => Math.abs(p[i * 4 + c] - q[i * 4 + c]))) > 60);
  };
  const misplaced = () => { const b = layer?.getBoundingClientRect(), wide = layer?.width * k; return !layer ? 'there is no layer over the signs' : getComputedStyle(layer).visibility !== 'hidden' && (Math.abs(b.left) > 0.01 || Math.abs(b.top) > 0.01 || Math.abs(b.width - wide) > 0.01 * layer.width) ? `the layer lies at ${b.left.toFixed(1)}, ${b.top.toFixed(1)} and is ${b.width.toFixed(1)} wide, not at 0, 0 and ${wide.toFixed(1)} wide` : ''; };
  // Which signs hang over a figure, with how many of its dots; how many of those can be seen but aren't on the layer (hidden); and how many
  // dots of the layer show no figure (holes).
  const look = () => {
    const out = [], on = [...document.querySelectorAll('.islesign, #portsay span')].map(e => [e, e.getBoundingClientRect()]).filter(([, r]) => r.width);
    for (const f of figures()) {
      let d = null, can = null;
      for (const [e, r] of on) {
        const at = ([x, y]) => x >= 0 && y >= 0 && (x + 0.5) * k < innerWidth && (y + 0.5) * k < innerHeight && (x + 0.5) * k > r.left && (x + 0.5) * k < r.right && (y + 0.5) * k > r.top && (y + 0.5) * k < r.bottom + 2; // and its shadow
        const under = f.at.filter(at); if (!under.length) continue;
        const [mx, my] = under[0].map(q => (q + 0.5) * k), stack = document.elementsFromPoint(mx, my), up = stack.indexOf(layer), sign = stack.indexOf(e), above = up >= 0 && (sign < 0 || up < sign);
        d ||= above ? layer.getContext('2d').getImageData(f.left, f.top, f.w, f.h).data : new Uint8Array(f.w * f.h * 4); can ||= visible(f);
        const i = ([x, y]) => (y - f.top) * f.w + x - f.left; let holes = 0;
        can.forEach((yes, n) => { if (!yes && d[n * 4 + 3] > 8 && at([f.left + n % f.w, f.top + Math.floor(n / f.w)])) holes++; });
        out.push({ figure: f.name, sign: e.dataset.sign || e.id || 'board', under: under.length, behind: under.filter(q => !can[i(q)]).length, hidden: under.filter(q => can[i(q)] && d[i(q) * 4 + 3] < 250).length, holes });
      }
    }
    return out;
  };
  const draw = () => window.__loop(window.__spots.T);
  const put = (i, j = i) => { [me.x, me.y] = spots[i]; [cat.x, cat.y] = spots[j]; me.moving = i % 3 === 0; me.face = (i % 4) * Math.PI / 2; cat.face = (j % 5) * Math.PI / 2; cat.still = j % 5 === 4 ? 1e4 : 0; cat.moving = j % 3 === 1 && !cat.still; s.tick = i * 5; draw(); };
  window.__spots = { spots, put, look, visible, figures, misplaced, draw, k, s, T }; draw(); // T: the time the loop is given
  return spots.length;
};
// Every spot: { met: how often a sign hung over a figure, behind: how often something hid part of the figure there, hidden and holes: how often that went
// wrong, some: a few of those, wrong: if the layer lies in the wrong place, worst: per sign and figure, where most of it is under the sign and where most of it is behind something }.
const sweep = () => {
  const { spots, put, look, misplaced } = window.__spots, n = spots.length, worst = {}, sum = { met: 0, behind: 0, hidden: 0, holes: 0 }, some = []; let wrong = '';
  for (let i = 0; i < n; i++) {
    const j = (i + 7) % n; put(i, j);
    for (const o of look()) {
      sum.met++; for (const what of ['behind', 'hidden', 'holes']) if (o[what]) sum[what]++;
      for (const by of ['under', 'behind']) { const id = `${o.figure} ${o.sign}${by === 'behind' ? ', half hidden' : ''}`; if (o[by] && !(worst[id]?.[by] >= o[by])) worst[id] = { ...o, i, j }; }
      if (o.hidden || o.holes) some.push(`${o.figure} at ${spots[o.figure === 'cat' ? j : i].map(q => (q / 16).toFixed(1)).join()}, ${o.sign}: ${o.hidden} dots unseen, ${o.holes} of a hole`);
    }
    wrong ||= misplaced();
  }
  return { ...sum, some: some.slice(0, 3), wrong, worst };
};
// ISLE-7: and on the way in at every door, until the dark takes them.
const doorways = async () => {
  const { s, look, draw } = window.__spots, { ashoreEnter, ashoreStep, ashoreLeave } = await import('./engine/ashore.js'), bad = []; let n = 0;
  for (const [id, p] of Object.entries(s.land.places)) if (p.door) { [s.me.x, s.me.y] = p.at.map(q => q * s.map.px); ashoreEnter(s, id); while (s.enter && s.enter.t / (s.land.enterSec * s.data.sim.tickHz) < 0.7) { ashoreStep(s, {}); if (s.enter) { draw(); n++; bad.push(...look().filter(o => (o.hidden || o.holes) && o.figure === 'pirate').map(o => `${id}: ${o.sign}`)); } } s.enter = null; ashoreLeave(s); }
  return [n, bad];
};
// Walking past a sign with a key held, a sixtieth of a second at a time: down the pier, or the quay to the dockhands' words, and up again.
const stroll = async where => {
  const { s, look } = window.__spots, bad = []; let met = 0, frames = 0; const press = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));
  [s.me.x, s.me.y] = (where === 'island' ? [13, 10] : [2.8, 12]).map(q => q * s.map.px); window.__loop(window.__spots.T += 1000);
  for (const code of ['ArrowDown', 'ArrowUp']) { press('keydown', code); for (let i = 0; i < 90; i++) { window.__loop(window.__spots.T += 1000 / 60); frames++; for (const o of look()) { met++; if (o.hidden || o.holes) bad.push(`${o.figure} and ${o.sign} in frame ${frames}`); } } press('keyup', code); }
  return [frames, met, bad];
};
// Three pictures of the same moment: as it is, without the signs, and without the layer. A dot of the figure that can be seen must be as if there were no
// sign, any other as if there were no layer. The most that one of either kind differs, in levels of 256: the first by its worst pixel, the other by the
// average of the dot, as the browser smooths a letter's edge a little differently (one pixel of 49, by 7) once the layer above it is hidden.
async function compare(page, { figure, i, j }) {
  await page.evaluate(([i, j]) => window.__spots.put(i, j), [i, j]);
  const shots = []; for (const how of ['', 'nosigns', 'nolayer']) { await page.evaluate(c => { document.body.classList.remove('nosigns', 'nolayer'); if (c) document.body.classList.add(c); }, how); shots.push((await page.screenshot()).toString('base64')); }
  await page.evaluate(() => document.body.classList.remove('nolayer'));
  return page.evaluate(async ([figure, shots]) => {
    const read = async t => { const i = new Image(); i.src = `data:image/png;base64,${t}`; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g; };
    const [now, bare, under] = await Promise.all(shots.map(read)), dot = window.__spots.k * devicePixelRatio, f = window.__spots.figures().find(o => o.name === figure), can = window.__spots.visible(f), most = [0, 0];
    for (const [x, y] of f.at) { const X = Math.round(x * dot), Y = Math.round(y * dot); if (X < 0 || Y < 0 || X + dot > now.canvas.width || Y + dot > now.canvas.height) continue; const yes = can[(y - f.top) * f.w + x - f.left], [m, n] = [now, yes ? bare : under].map(g => g.getImageData(X, Y, dot, dot).data); let worst = 0, sum = 0; for (let i = 0; i < m.length; i++) { const d = Math.abs(m[i] - n[i]); worst = Math.max(worst, d); sum += d; } if (yes) most[0] = Math.max(most[0], worst); else most[1] = Math.max(most[1], sum / (dot * dot * 3)); }
    return most;
  }, [figure, shots]);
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
    const taps = await page.evaluate(async ([where, near]) => { // with taps as they are in the game: a thumb on the pirate before a sign goes to the sea, not to the layer
      const s = where === 'island' ? window.__game.island : window.__game.port.place, layer = document.querySelector(where === 'island' ? '#islefront' : '#portfront'), was = [s.me.x, s.me.y], wait = async () => { for (let i = 0; i < 3; i++) await new Promise(r => requestAnimationFrame(r)); }; [s.me.x, s.me.y] = near.map(q => q * s.map.px); await wait();
      if (!layer) return 'there is no layer'; if (getComputedStyle(layer).visibility === 'hidden') return 'the layer is empty beside a sign'; const b = layer.getBoundingClientRect(); let on = 0; for (let x = 5; x < innerWidth; x += 20) for (let y = 5; y < innerHeight; y += 20) if (x < b.right && y < b.bottom && document.elementsFromPoint(x, y).includes(layer)) on++; [s.me.x, s.me.y] = was; await wait(); return on ? `it takes them at ${on} places` : '';
    }, [where, where === 'island' ? [13, 11.9] : [2.8, 14.4]]);
    ok(!taps, `${rule} ${size}: the layer over the signs takes no taps${taps && `. NOT: ${taps}`}`);
    const n = await page.evaluate(hold, [where, STEP]), r = await page.evaluate(sweep), [steps, bad] = await page.evaluate(doorways);
    ok(!r.wrong, `${rule} ${size}: the layer lies on the picture, dot on dot${r.wrong && `. NOT: ${r.wrong}`}`);
    ok(!r.hidden && !r.holes && n > 300, `${rule} ${size}: ${n} spots, and ${r.met} times a sign hangs over the pirate or the cat, ${r.behind} of them with something before them: it never covers what can be seen of them, and never has a hole where they can't${r.hidden || r.holes ? `. NOT: ${r.hidden} times covered, ${r.holes} times a hole, such as ${r.some.join('; ')}` : ''}`);
    ok(!bad.length && steps > 10, `${rule} ${size}: nor on the way in at a door (${steps} pictures) ${[...new Set(bad)].join(', ')}`);
    const [frames, met, seen] = await page.evaluate(stroll, where); ok(!seen.length && met > 0, `${rule} ${size}: walking past a sign, it covers neither and stays whole in all of ${frames} frames (over them ${met} times) ${seen.slice(0, 3).join(', ')}`);
    const most = []; for (const [what, o] of Object.entries(r.worst)) { const [a, b] = await compare(page, o); if (a > 3) most.push(`${what}: covered, by ${a.toFixed(0)}`); if (b > 3) most.push(`${what}: a hole, by ${b.toFixed(0)}`); if (shotsDir && o.figure === 'pirate') { await page.evaluate(([i, j]) => window.__spots.put(i, j), [o.i, o.j]); await page.screenshot({ path: join(shotsDir, `sign-${id}-${o.sign}${/half/.test(what) ? '-behind' : ''}-${w}.png`) }); } }
    ok(!most.length, `${rule} ${size}: at the worst spots of each sign (${Object.keys(r.worst).join('; ') || 'none'}) real pictures show the figure before the sign and the sign whole ${most.join(', ')}`);
    ok(!page.errors.length, `${size}: no page errors ${page.errors.join(' | ')}`);
    await context.close();
  }
}
