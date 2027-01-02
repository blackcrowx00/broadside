// Walking is even (MOVE-13, ISLE-11) in Chromium: on the start island, in a port and in a cave. Part of `--only island`, `port` and `cave`.
// The game's own loop is held and called by hand, with the times an iPhone gives: whole milliseconds, a little late now and then. What counts is
// where things land on the screen from one picture to the next: the land, the pirate (by his shadow) and the signs.
import { newPage } from './browser-kit.js';

const SCREENS = [[844, 390, 3], [1180, 820, 2], [1366, 1024, 2]], sleep = ms => new Promise(r => setTimeout(r, ms));

// In the page: walks a second each way, and gives for every picture the ticks it ran and how far the land, the pirate and a sign moved.
const walk = async where => {
  await new Promise(done => { window.requestAnimationFrame = f => { window.__loop = f; done(); return 0; }; });
  const G = window.__game, s = where === 'island' ? G.island : where === 'port' ? G.port.place : G.cave, P = CanvasRenderingContext2D.prototype, rect = P.fillRect, image = P.drawImage, dpr = devicePixelRatio, screen = document.getElementById('game');
  let feet = [], buffer = null, size = 1; // the first shadow 12 wide after the land is the cat's or the pirate's: his is 3 high
  P.fillRect = function (x, y, w, h) { if (w === 12 && h === 3) feet.push([x + 6, y]); return rect.call(this, x, y, w, h); };
  P.drawImage = function (im, ...a) { if (this.canvas === screen) { buffer = im; size = a[6] / a[2]; } return image.call(this, im, ...a); };
  // The signs that hang over their places. One that waits at the screen's edge in a port, or had to make way for another, isn't where the land would have it.
  const all = [...document.querySelectorAll(`#${where === 'island' ? 'isle' : 'port'}signs .islesign`)], out = [], high = e => e.getBoundingClientRect().top;
  const shown = () => all.map(e => { const m = !e.hidden && !e.dataset.away && /translate\((-?[\d.]+)px, (-?[\d.]+)px/.exec(e.style.transform); return m && [m[1] * dpr, where === 'port' && high(e) < 90 ? null : m[2] * dpr]; });
  let T = Math.ceil(performance.now() + 50), n = 0; const go = () => { T += 1000 / 60; feet = []; window.__loop(Math.floor(T + 0.4 + [0, 0.7, 0.2, 1.1, 0.5][n++ % 5])); };
  // Where the land goes by: in a port that is only a little way, about its middle, as nearly all of it shows at once.
  const { map } = s, free = (x, y) => map.block[Math.floor(y / map.px) * map.w + Math.floor(x / map.px)] === 0, W = map.w * map.px, rows = Array.from({ length: map.h }, (_, i) => (i + 0.5) * map.px).filter(y => [-64, -48, -32, -16, 0, 16, 32, 48, 64].every(d => free(W / 2 + d, y)));
  const middle = where === 'island' ? [14 * 16, 8 * 16] : where === 'port' ? [W / 2, rows.sort((p, q) => Math.abs(p - map.h * map.px / 2) - Math.abs(q - map.h * map.px / 2))[0]] : [s.me.x, s.me.y];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0.8, 0.6]]) {
    if (where !== 'cave') [s.me.x, s.me.y] = middle; G.pad.active = false; go(); go(); G.pad.active = true; G.pad.id = 7; G.pad.cx = G.pad.cy = 200; G.pad.kx = 200 + 48 * dx; G.pad.ky = 200 + 48 * dy; go();
    let was = null;
    for (let i = 0; i < 50; i++) {
      const tick = s.tick, from = [s.me.x, s.me.y]; go(); if (G.flow.mode !== where) return { stopped: G.flow.mode };
      // His own shadow is the one nearest to where he is; the land is then where he is less where he is shown.
      const at = feet.filter(f => f.every(Number.isFinite)).sort((p, q) => Math.hypot(p[0] - buffer.width / 2, p[1] - buffer.height / 2) - Math.hypot(q[0] - buffer.width / 2, q[1] - buffer.height / 2))[0], land = at && [Math.round(s.me.x) - at[0], Math.round(s.me.y) - at[1]], now = { at, land, signs: where === 'cave' ? [] : shown() };
      if (was && at && was.at) out.push({ way: [dx, dy], ticks: s.tick - tick, went: Math.hypot(s.me.x - from[0], s.me.y - from[1]), me: [0, 1].map(a => at[a] - was.at[a]), land: [0, 1].map(a => land[a] - was.land[a]), off: now.signs.flatMap((p, k) => (p && was.signs[k] ? [0, 1].filter(a => p[a] !== null && was.signs[k][a] !== null).map(a => Math.abs(p[a] - was.signs[k][a] + (land[a] - was.land[a]) * size)) : [])) });
      was = now;
    }
  }
  return { size, out };
};

export async function checkEven({ browser, base, ok, where }) {
  for (const [w, h, dots] of SCREENS) {
    const { context, page } = await newPage(browser, dots, { width: w, height: h }), name = `${where}, ${w} × ${h}`;
    await page.addInitScript(() => { if (!localStorage.getItem('broadside.save')) localStorage.setItem('broadside.save', JSON.stringify({ version: 3, captainXp: 8830 })); });
    await page.goto(where === 'island' ? base : where === 'port' ? `${base}?port=sunny&seed=3` : `${base}?cave=2&seed=4&god=1`);
    if (where === 'island') { await page.tap('#ashore'); await page.waitForSelector('#isleback:not([hidden])'); }
    else if (where === 'port') {
      await page.evaluate(() => document.querySelector('#title [data-leg]').click()); await page.waitForFunction(() => window.__game.flow.mode === 'play'); await page.evaluate(() => { const s = window.__game.sim; s.god = true; s.toPort = true; });
      await page.waitForSelector('#quicklist', { state: 'visible', timeout: 15000 });
    } else { await page.waitForFunction(() => window.__game.cave); await page.evaluate(() => { window.__game.cave.foes.length = 0; }); }
    await sleep(1500);
    const r = await page.evaluate(walk, where), all = r.out || [], went = all.filter(o => o.went > 0), worst = f => Math.max(0, ...all.map(o => Math.max(...f(o).map(Math.abs))));
    const ticks = [...new Set(all.map(o => o.ticks))].sort(), by = all.filter(o => o.land[0] || o.land[1]).length;
    ok(all.length > 100 && went.length > 40 && ticks.join() === '1', `MOVE-13 ${name}: every one of ${all.length} pictures is one tick further${r.stopped ? `. NOT: it went to ${r.stopped}` : ` (${ticks})`}`);
    // Where the land stops at the screen's edge he goes on alone. But he never goes back on the screen, against the way he walks: that is the shaking.
    const shook = all.filter(o => [0, 1].some(a => o.me[a] * o.way[a] < 0)), jump = Math.max(worst(o => o.me), worst(o => o.land));
    const fits = where === 'port' && w < 900; // on a phone nearly the whole port shows at once, and its land stands still
    ok(all.length > 100 && (by > 10 || fits) && !shook.length && jump <= 2, `ISLE-11 ${name}: the land goes by (in ${by} pictures) and the pirate never shakes on the screen, and neither moves by more than ${jump} of its pixels at once${shook.length ? `. NOT: in ${shook.length} of ${all.length} he went back a pixel` : ''}`);
    if (where !== 'cave') { const offs = all.flatMap(o => o.off), off = Math.max(0, ...offs); ok(offs.length > 200 && off < 0.01, `ISLE-11 ${name}: the signs go by as far as the land, to the dot (off by up to ${off.toFixed(2)} dots)`); }
    ok(!page.errors.length, `${name}: no page errors ${page.errors.join(' | ')}`);
    await context.close();
  }
}
