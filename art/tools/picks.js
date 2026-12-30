// Builds the owner's page to pick sounds, music, a port scene and a font from: node art/tools/picks.js <folder>
// Writes index.html, the port scenes (art/review/sketches/port.js) and screenshots of the real game in each font.
// Only the page: add --no-port --no-shots. Then check its tunes: node art/tools/tunecheck.js <folder>
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
import { startServer } from '../../tools/serve.js';
import { newPage } from '../../tools/browser-kit.js';
import { sound as S } from '../../web/data/sound.js';
import { FX, AGAIN, TUNES } from '../review/sketches/sounds.js';
import { withCrew, load } from '../review/sketches/crew.js';
import { withGrit } from '../review/sketches/grit.js';

const out = process.argv[2]; if (!out) throw new Error('say which folder to write to'); fs.mkdirSync(out, { recursive: true });
const root = path.join(import.meta.dirname, '..'), b64 = f => fs.readFileSync(path.join(root, 'review/fonts', f)).toString('base64');
const face = (name, file, more = '') => `@font-face{font-family:${name};src:url(data:font/woff2;base64,${b64(file)})${more}}`;

// ---------- sounds: the game's own synth, with the crew's voice and the bits of wood and water ----------
const synth = withGrit(withCrew(fs.readFileSync(path.join(root, '../web/js/synth.js'), 'utf8'))), { makeFx, startTune, tuneSec } = await load(synth);
// Loudness: the loudest 60 ms (a tune: the whole), with the lows cut as a phone's speaker does. Each option is brought to today's.
const thin = a => { const o = new Float32Array(a.length), k = Math.exp(-2 * Math.PI * 500 / S.rate); for (let i = 1; i < a.length; i++) o[i] = k * (o[i - 1] + a[i] - a[i - 1]); return o; };
const loud = (raw, n) => { const a = thin(raw); let top = 0; for (let i = 0; i < a.length; i += n >> 1) { let q = 0; const e = Math.min(a.length, i + n); for (let j = i; j < e; j++) q += a[j] * a[j]; top = Math.max(top, q / n); } return Math.sqrt(top); };
const fx = layers => makeFx({ ...S, loudest: 9, fx: { x: { layers } } }, 'x'), tune = t => startTune({ ...S, loudest: 9, tunes: { x: t } }, 'x').work(1e9), peak = a => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
const round = v => Math.round(v * 1000) / 1000, N = Math.round(S.rate * 0.06), report = [];
const same = (name, goal, a, n) => { const k = Math.min(goal / loud(a, n), S.loudest / peak(a)); report.push(`${name} x${k.toFixed(2)}${k * loud(a, n) < goal * 0.7 ? ' (stays quieter)' : ''}`); return k; };
const L = 'ABCDEFGHIJ', today = a => { const p = peak(a); return p > S.loudest ? S.loudest / p : 1; };
const sounds = Object.entries(FX).map(([k, [n, t, ...o]]) => { const a = fx(S.fx[k].layers), goal = loud(a, N) * today(a); const [why, ...again] = AGAIN[k] || [];
  return { k, n, t, ...(why && { why, again: again.map(([name, text]) => ({ name, text })) }), o: [S.fx[k].layers, ...[...o, ...again.map(v => v[2])].map((l, i) => { const m = same(`${k} ${L[i + 1]}`, goal, fx(l), N); return l.map(x => ({ ...x, vol: round(x.vol * m) })); })] }; });
const NOW = { port: 'harbour' }; // the port has no tune of its own yet
const tunes = Object.entries(TUNES).map(([k, [n, t, ...o]]) => { const now = S.tunes[NOW[k] || k], a = tune(now), goal = loud(a, a.length) * today(a); return { k, n, o: [[now, 'As now', t], ...o.map(([name, text, d], i) => { const w = tune(d), m = same(`${k} ${L[i + 1]}`, goal, w, w.length); return [{ ...d, parts: Object.fromEntries(Object.entries(d.parts).map(([p, vs]) => [p, vs.map(v => ({ ...v, vol: round(v.vol * m) }))])) }, name, text]; })].map(([d, name, text]) => ({ d, name, text, sec: Math.round(tuneSec(d)) })) }; });
console.log(report.join(', '));

// ---------- the port scenes ----------
if (!process.argv.includes('--no-port')) execFileSync('node', [path.join(root, 'review/sketches/port.js'), out], { stdio: 'inherit' });

// ---------- fonts: the real game, wearing each ----------
const FONTS = [
  ['A', 'Today\'s font', 'The phone\'s own font. Easy to read, but it doesn\'t match the pixel art.'],
  ['B', 'Pixelify Sans', 'Soft, friendly pixels. Made to be read in sentences too.', ['pixelify-sans-latin-700-normal.woff2'], 100],
  ['C', 'Jersey 15', 'Tall pixels like the numbers on a sports shirt. Narrow, so long words fit.', ['jersey-15-latin-400-normal.woff2'], 122],
  ['D', 'Press Start 2P', 'The classic arcade look. Very wide, so best for titles.', ['../press-start-2p-latin-400-normal.woff2'], 66],
  ['E', 'Silkscreen', 'Small, neat pixels. It only has capital letters.', ['silkscreen-latin-700-normal.woff2'], 82],
  ['F', 'Pirata One', 'Old pirate map lettering. Not pixels.', ['pirata-one-latin-400-normal.woff2'], 118],
  ['G', 'OpenDyslexic', 'Heavy at the bottom, to be easier to read. The font of this page. Not pixels.', ['../opendyslexic-latin-400-normal.woff2'], 88],
];
const server = await startServer(0), port = server.address ? server.address().port : server.port, browser = await chromium.launch();
const wear = async (page, [, , , file, size], all) => {
  await page.evaluate(() => document.getElementById('try')?.remove()); if (!file) return;
  const css = `${face('Try', `options/${file[0]}`, `;size-adjust:${size}%;font-weight:100 900`)} ${all ? 'body *' : '.screen h1,.screen h2'}{font-family:Try,system-ui,sans-serif!important}`;
  await page.evaluate(async c => { const s = document.createElement('style'); s.id = 'try'; s.textContent = c; document.head.append(s); await document.fonts.load('700 20px Try'); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }, css);
};
const shot = (page, name, more) => page.screenshot({ path: path.join(out, name), type: 'jpeg', quality: 84, ...more });
const shoot = async (page, name) => { for (const f of FONTS) for (const all of f[3] ? [0, 1] : [0]) { await wear(page, f, all); await shot(page, `font-${name}-${f[0].toLowerCase()}${all ? '-all' : ''}.jpg`); } };
const until = (page, mode, tick) => page.evaluate(async ([mode, tick]) => { const { step } = await import('./engine/sim.js'), { botInput } = await import('./engine/bot.js'), s = window.__game.sim; for (let i = 0; i < 30000 && !(s.mode === mode && s.legTick >= tick); i++) { step(s, botInput(s)); s.ev.n = 0; } if (s.mode !== mode) throw new Error(`never at ${mode}`); }, [mode, tick]);
const sail = async (mode, tick) => { const { page } = await newPage(browser); await page.goto(`http://localhost:${port}/?seed=11&god=1`); await page.click('#title [data-leg="1"]'); await page.waitForTimeout(200); if (await page.evaluate(() => window.__game.flow.mode) === 'sail') await page.click('#saillegs'); await until(page, mode, tick); return page; };
if (!process.argv.includes('--no-shots')) await Promise.all([
  (async () => { const { page } = await newPage(browser); await page.goto(`http://localhost:${port}/`); await page.waitForTimeout(400); await shoot(page, 'title'); })(),
  (async () => { const page = await sail('levelUp', 5400); await page.waitForSelector('#levelup:not([hidden])', { timeout: 6000 }); await page.waitForTimeout(700); await shoot(page, 'level'); })(),
  (async () => { // the port's own title and buttons, cut out, to lie over the scenes
    const page = await sail('port', 0); await page.waitForSelector('#port:not([hidden])', { timeout: 6000 }); await page.waitForTimeout(400); await shot(page, 'port-now.jpg');
    await page.addStyleTag({ content: 'html,body,#port{background:transparent!important}#game,#hud,#pad{visibility:hidden!important}#port h2{padding:4px 20px 8px;background:#5a2c22;border:3px solid #1f1220;border-radius:4px;box-shadow:inset 0 0 0 2px #bd6d36,0 4px 0 #1f1220}' }); // a wooden sign, or the title is lost against a bright sky
    await shot(page, 'port-ui.png', { type: 'png', quality: undefined, omitBackground: true });
  })(),
]);
await browser.close(); server.close();

fs.writeFileSync(path.join(out, 'index.html'), fs.readFileSync(path.join(root, 'review/picks.html'), 'utf8')
  .replace('/*FONTS*/', () => face('OD', 'opendyslexic-latin-400-normal.woff2') + face('PS', 'press-start-2p-latin-400-normal.woff2'))
  .replace('/*SYNTH*/', () => synth.replace(/^export /gm, ''))
  .replace('/*DATA*/', () => `const SET=${JSON.stringify({ rate: S.rate, loudest: S.loudest, fxVol: S.fxVol, musicVol: S.musicVol })},SOUNDS=${JSON.stringify(sounds)},TUNES=${JSON.stringify(tunes)},FONTS=${JSON.stringify(FONTS.map(([id, n, t]) => ({ id, n, t })))};`));
console.log(`${sounds.length} sounds, ${tunes.length} tunes, ${FONTS.length} fonts`);
