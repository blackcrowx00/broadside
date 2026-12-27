// Full screen and moving progress (FULL and CODE rules) in Chromium: the button where the browser can go full screen, the steps
// where it can't (as on an iPhone), no button in the Home Screen game, a code carried from one game to another, and the fit on small phones.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { newPage } from './browser-kit.js';
import { setSail } from './set-sail.js';

const RICH = { version: 3, captainXp: 8830, hull: 'galleon', hulls: ['junkyardRaft', 'sloop', 'galleon'], doubloons: 1234 };
// As on an iPhone: no full screen for anything but videos.
const noFull = () => { for (const k of ['requestFullscreen', 'webkitRequestFullscreen', 'webkitRequestFullScreen']) delete Element.prototype[k]; };

export async function checkFull({ browser, base, ok, shotsDir }) {
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });
  const open = async ({ init, size = { width: 852, height: 393 }, safe } = {}) => {
    const { context, page } = await newPage(browser, 2, size);
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(base).origin });
    if (init) await page.addInitScript(init);
    if (safe) await page.addInitScript(css => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.append(s); }), `:root { --safe-l: ${safe[0]}px; --safe-r: ${safe[0]}px; --safe-b: ${safe[1]}px; }`);
    await page.goto(base); await page.waitForFunction(() => window.__game);
    return { context, page };
  };
  const mode = page => page.evaluate(() => window.__game.flow.mode);
  const clean = (page, what) => ok(!page.errors.length && !page.remote.length, `${what}: no errors, nothing off the phone ${page.errors.join(' ')}`);

  { // FULL-2: a browser that can
    const { context, page } = await open();
    ok(await page.textContent('#fullbtn') === 'Full screen', 'the title has a Full screen button');
    await page.tap('#fullbtn'); await page.waitForFunction(() => document.fullscreenElement);
    await page.waitForFunction(() => document.getElementById('fullbtn').textContent === 'Leave full screen');
    ok(await mode(page) === 'title', 'it goes full screen at once, and the button now leaves it');
    await page.tap('#fullbtn'); await page.waitForFunction(() => !document.fullscreenElement && document.getElementById('fullbtn').textContent === 'Full screen');
    ok(true, 'and back again');
    clean(page, 'full screen'); await context.close();
  }
  { // FULL-2: it says it can, and then can't
    const { context, page } = await open({ init: () => { Element.prototype.requestFullscreen = () => Promise.reject(new TypeError('no')); } });
    await page.tap('#fullbtn'); await page.waitForSelector('#full:not([hidden])');
    ok(true, 'a browser that refuses gets the steps');
    clean(page, 'refused'); await context.close();
  }
  { // FULL-1: opened from the Home Screen
    const { context, page } = await open({ init: () => Object.defineProperty(navigator, 'standalone', { value: true }) });
    ok(await page.isHidden('#fullbtn') && await page.isVisible('#accountbtn'), 'the Home Screen game has no Full screen button, but can still move progress');
    await context.close();
  }

  // An iPhone's browser, and the Home Screen game beside it: two games with a save each.
  const from = await open({ init: noFull }), to = await open({ init: () => Object.defineProperty(navigator, 'standalone', { value: true }) }), a = from.page, b = to.page;
  await a.evaluate(s => localStorage.setItem('broadside.save', JSON.stringify(s)), RICH); await a.reload(); await a.waitForFunction(() => window.__game);
  await a.tap('#fullbtn'); await a.waitForSelector('#full:not([hidden])');
  ok(/Add to Home Screen/.test(await a.textContent('#full ol')), 'where the browser can\'t, the button shows the steps');
  if (shotsDir) await a.screenshot({ path: join(shotsDir, 'full-steps.png') });
  await a.tap('#fullmove'); await a.waitForSelector('#move:not([hidden])');
  ok(await a.textContent('#movehere') === 'Here now: Level 20, 1234 doubloons, 3 ships.', 'the steps lead on to Move progress, which says what is here');
  await a.tap('#movecopy'); await a.waitForFunction(() => /^Copied/.test(document.getElementById('movemsg').textContent));
  const code = await a.evaluate(() => navigator.clipboard.readText());
  await a.tap('#moveback'); ok(await mode(a) === 'full', 'Back goes to the steps'); await a.tap('#fullback'); ok(await mode(a) === 'title', 'and then the title');

  await b.tap('#accountbtn'); await b.tap('#movebtn'); await b.waitForSelector('#move:not([hidden])');
  ok(await b.isDisabled('#moveuse'), 'no code, nothing to use');
  await b.locator('#movecode').pressSequentially('Pip p w');
  ok(await b.inputValue('#movecode') === 'Pip p w' && /isn't a Broadside code/.test(await b.textContent('#movemsg')) && await b.isDisabled('#moveuse'), 'letters can be typed, and a wrong code says so');
  await b.evaluate(c => navigator.clipboard.writeText(c), code);
  await b.tap('#movepaste'); await b.waitForFunction(() => !document.getElementById('moveuse').disabled);
  ok(/^This code: Level 20, 1234 doubloons, 3 ships\./.test(await b.textContent('#movemsg')) && await b.evaluate(() => window.__game.save.doubloons) === 0, 'Paste says what the code holds, and changes nothing yet');
  if (shotsDir) await b.screenshot({ path: join(shotsDir, 'move-progress.png') });
  await b.tap('#moveuse');
  ok(await b.textContent('#movemsg') === 'Done. Your progress is here.' && await b.isDisabled('#moveuse'), 'Use this code moves it');
  await b.tap('#moveback'); await b.tap('#accountback');
  const there = () => b.evaluate(() => [window.__game.flow.mode, document.getElementById('bank').textContent, document.getElementById('titlerank').textContent.slice(0, 8), window.__game.save.hull].join());
  ok(await there() === 'title,1234 doubloons banked,Level 20,galleon', 'the title shows it at once');
  await b.reload(); await b.waitForFunction(() => window.__game);
  ok(await there() === 'title,1234 doubloons banked,Level 20,galleon', 'and it is still there after closing the game');
  ok(await a.evaluate(() => window.__game.save.doubloons) === 1234, 'the first game keeps its own');

  // No clipboard: by hand.
  await b.evaluate(() => { navigator.clipboard.writeText = navigator.clipboard.readText = () => Promise.reject(new Error('no')); });
  await b.tap('#accountbtn'); await b.tap('#movebtn'); await b.tap('#movecopy'); await b.waitForFunction(() => /^BROADSIDE1/.test(document.getElementById('movecode').value));
  ok(await b.evaluate(() => { const t = document.getElementById('movecode'); return document.activeElement === t && t.selectionEnd - t.selectionStart === t.value.length; }), 'without a clipboard the code is shown, picked out to copy by hand');
  await b.fill('#movecode', code); ok(await b.isEnabled('#moveuse'), 'and one put in by hand works too');
  await b.tap('#moveback'); await b.tap('#accountback');
  // SAFE-3: what a code replaced is put back, and the other way round
  { const now = () => b.textContent('#backupshere'), was = await b.evaluate(() => localStorage.getItem('broadside.save'));
    await b.evaluate(() => localStorage.setItem('broadside.save.before-code', JSON.stringify({ version: 3, doubloons: 77, captainXp: 0 })));
    await b.tap('#accountbtn'); await b.tap('#movebtn'); await b.tap('#movebackups'); const first = await now(), btn = b.locator('#backuplist button').first();
    await btn.tap(); ok(await b.evaluate(() => localStorage.getItem('broadside.save')) === was && /Sure/.test(await btn.textContent()), 'SAFE-3 one tap only asks');
    await btn.tap(); const then = await now(); ok(then !== first && /Done/.test(await b.textContent('#backupsmsg')), `SAFE-3 a second puts it back (${first} ${then})`);
    await btn.tap(); await btn.tap(); ok(await now() === first, 'SAFE-3 and it can be undone');
    await b.tap('#backupsback'); ok(await b.textContent('#movehere') === first, 'SAFE-3 "Move progress" says what is here now'); await b.tap('#moveback'); await b.tap('#accountback'); }
  // CODE-5: playtest mode
  await b.tap('#version'); await b.tap('#testrich'); await b.tap('#testback'); await b.tap('#accountbtn'); await b.tap('#movebtn');
  ok(await b.isDisabled('#movecopy') && await b.isDisabled('#movepaste') && await b.isDisabled('#movecode') && await b.isDisabled('#moveuse') && /Playtest mode is on/.test(await b.textContent('#movehere')), 'nothing moves while playtest mode is on');
  clean(a, 'the browser'); clean(b, 'the Home Screen game');
  await from.context.close(); await to.context.close();

  // The fit: small phones with the browser's bars, and the notch.
  for (const [name, size, safe] of [['iPhone SE with bars', { width: 667, height: 300 }, [0, 0]], ['iPhone SE', { width: 667, height: 375 }, [0, 0]], ['iPhone 15', { width: 852, height: 393 }, [59, 21]], ['iPhone 15 with bars', { width: 734, height: 316 }, [0, 0]]]) {
    const { context, page } = await open({ init: noFull, size, safe });
    await page.evaluate(() => { // SAFE-3: as full as the list gets, with long numbers
      const raw = JSON.stringify({ version: 3, doubloons: 1234567, captainXp: 8830, hulls: ['junkyardRaft', 'sloop', 'frigate', 'galleon'], hull: 'galleon' });
      localStorage.setItem('broadside.save', raw); localStorage.setItem('broadside.save.before-code', raw);
      localStorage.setItem('broadside.save.backups', JSON.stringify(['1.14.10', '1.14.9', '1.14.8'].map(v => ({ v, day: '2026-12-26', raw }))));
    }); await page.reload(); await page.waitForFunction(() => window.__game);
    for (const [id, tap] of [['title', null], ['full', '#fullbtn'], ['move', '#fullmove'], ['backups', '#movebackups']]) {
      if (tap) { await page.tap(tap); await page.waitForSelector(`#${id}:not([hidden])`); }
      if (id === 'move') await page.fill('#movecode', code);
      if (id === 'backups') { ok(await page.locator('#backuplist button').count() === 4, `SAFE-3 ${name}: four earlier saves`); await page.tap('#backuplist button'); if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/backups-${size.width}x${size.height}.png` }); }
      const bad = await page.evaluate(([id, [side, foot]]) => {
        const els = [...document.querySelectorAll(`#${id} :is(h1, h2, p, li, button, textarea, .titlehead)`)].filter(e => e.getClientRects().length && e.textContent + (e.value || '') !== '');
        const box = els.map(e => [e.id || e.tagName, e.getBoundingClientRect(), e]), out = [];
        for (const [n, r, e] of box) {
          if (r.left < side - 0.5 || r.right > innerWidth - side + 0.5 || r.top < -0.5 || r.bottom > innerHeight - foot + 0.5) out.push(`${n} is off the screen`);
          if (e.tagName === 'BUTTON' && (r.width < 44 || r.height < 44)) out.push(`${n} is under 44 px`);
          for (const [m, q, o] of box) if (o !== e && !e.contains(o) && !o.contains(e) && (e.tagName === 'BUTTON') && r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1) out.push(`${n} covers ${m}`);
        }
        return out;
      }, [id, safe]);
      ok(!bad.length, `${name}: ${id} fits ${bad.join(', ')}`);
    }
    await context.close();
  }
  // FULL-5: a phone that gives a wrong size while the game opens (or later) and never says it changed.
  const late = async (what, url, go) => {
    const context = await browser.newContext({ viewport: { width: 932, height: 430 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }), page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { // only what the page is told is wrong, as on the phone: the screen itself is fine
      window.__tall = 873;
      const d = Object.getOwnPropertyDescriptor(Element.prototype, 'clientHeight'), i = Object.getOwnPropertyDescriptor(window, 'innerHeight');
      Object.defineProperty(Element.prototype, 'clientHeight', { get() { return this.id === 'game' && window.__tall ? window.__tall : d.get.call(this); } });
      Object.defineProperty(window, 'innerHeight', { configurable: true, get() { return window.__tall || i.get.call(window); } });
      const draw = CanvasRenderingContext2D.prototype.drawImage; // the last picture copied to the screen: how wide and tall
      CanvasRenderingContext2D.prototype.drawImage = function (im, ...a) { if (this.canvas.id === 'game' && a.length === 8) window.__copied = [a[6], a[7]]; return draw.call(this, im, ...a); };
    });
    await page.goto(base + url); await page.waitForFunction(() => window.__game); await page.waitForTimeout(150);
    const seen = () => page.evaluate(() => { const c = document.getElementById('game'); return { canvas: [c.width, c.height], copied: window.__copied }; });
    const fits = v => v.canvas[0] === 2796 && v.canvas[1] === 1290 && v.copied[0] >= 2796 && v.copied[0] < 2830 && v.copied[1] >= 1290 && v.copied[1] < 1320;
    const wrong = await seen(); await page.evaluate(() => { window.__tall = 0; }); await go(page); await page.waitForTimeout(150);
    const first = await seen(); ok(!fits(wrong) && fits(first), `FULL-5 ${what}: a wrong size at the start is put right (${wrong.copied}, then ${first.copied})`);
    await page.evaluate(() => { window.__tall = 700; }); await page.waitForTimeout(100); await page.evaluate(() => { window.__tall = 0; }); await page.waitForTimeout(100);
    const again = await seen(); ok(fits(again) && !errors.length, `FULL-5 ${what}: and so is one that comes later (${again.copied}) ${errors.join(' | ')}`); await context.close();
  };
  const ashore = async page => { await page.tap('#ashore'); await page.waitForSelector('#isleback:not([hidden])'); };
  await Promise.all([
    late('at sea', '', async page => { await setSail(page); await page.waitForFunction(() => window.__game.flow.mode === 'play'); }),
    late('on the island', '', ashore),
    late('at sea from the island', '', async page => { // the owner's way in, 2026-12-24
      await ashore(page); await page.evaluate(() => { const s = window.__game.island; [s.me.x, s.me.y] = s.data.island.places.sail.at.map(v => v * 16); });
      await page.waitForSelector('#isledo:not([hidden])'); await page.tap('#isledo'); await page.tap('#saillegs'); await page.waitForFunction(() => window.__game.flow.mode === 'play');
    }),
    late('in the cave', '?cave=2&seed=4&god=1', page => page.waitForFunction(() => window.__game.cave)),
  ]);
}
