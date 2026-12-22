// Screenshots of the review page's Content section, for the pull request (Heron).
//   node art/tools/shots-content.js [folder]
// Phone sideways (852 x 393 CSS px at 2x); the animations are held at set moments.
// Uses the preinstalled Chromium. Exits with an error if the page logs one.
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const dir = process.argv[2] || join(ROOT, 'art/review/shots');
await mkdir(dir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer(async (q, r) => { // the page needs both art/ and web/, so serve the repo root (this computer only)
  try {
    let p = normalize(decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
    const body = await readFile(join(ROOT, p));
    r.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream' }); r.end(body);
  } catch { r.writeHead(404); r.end(); }
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const browser = await chromium.launch(), errors = [];
async function open(width, height) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errors.push(m.text()); });
  await page.goto(`http://127.0.0.1:${server.address().port}/art/review/`);
  await page.waitForFunction(() => window.__content);
  await page.evaluate(() => document.fonts.ready);
  return page;
}
const page = await open(852, 393);
const shot = (sel, name) => page.locator(sel).screenshot({ path: join(dir, `content-${name}.png`) });
await shot('#content-icons', 'icons');
for (const [sea, t] of [['sunny', 2.12], ['moonlit', 2.65], ['dusk', 4.5]]) {
  await page.evaluate(k => window.__content.at(k), t);
  await shot(`#content-sea-${sea}`, sea);
}
await page.evaluate(() => window.__content.at(3.1)); await shot('#content-sea-moonlit', 'moonlit-bolt');
await page.evaluate(() => window.__content.at(2.3)); await shot('#content-body', 'sprites');
await shot('#content-dark', 'dark-seas');
const small = await open(393, 852);
await small.evaluate(() => { window.__content.at(2.12); document.getElementById('content').scrollIntoView(); });
await small.screenshot({ path: join(dir, 'content-phone-upright.png') });
const wide = await small.evaluate(() => document.documentElement.scrollWidth);
await browser.close(); server.close();
if (errors.length || wide > 393) { console.error(errors, 'page width', wide); process.exit(1); }
console.log('content shots in', dir);
