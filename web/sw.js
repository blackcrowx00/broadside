// Service worker: keeps a copy of every game file on the phone so Broadside
// opens and plays with no internet. Bump VERSION (here, in version.js and in
// package.json) for every release; a test checks they match and that FILES
// lists every file under web/. `node tools/update-sw.js` rewrites FILES.

const VERSION = '1.4.43';
const CACHE = `broadside-${VERSION}`;

const FILES = [
  './',
  'art/bits.js',
  'art/bits.png',
  'art/foes.js',
  'art/foes.png',
  'art/icons/icon-180.png',
  'art/icons/icon-192.png',
  'art/icons/icon-512.png',
  'art/icons/maskable-512.png',
  'art/island/green-foam.png',
  'art/island/green-ground.png',
  'art/island/green-things.png',
  'art/island.js',
  'art/menu.js',
  'art/menu.png',
  'art/palettes.js',
  'art/people.js',
  'art/people.png',
  'art/port/cove-ground.png',
  'art/port/cove-moves.png',
  'art/port/cove-things.png',
  'art/port/lantern-ground.png',
  'art/port/lantern-moves.png',
  'art/port/lantern-things.png',
  'art/port/sunny-ground.png',
  'art/port/sunny-moves.png',
  'art/port/sunny-things.png',
  'art/port.js',
  'art/portships.bin',
  'art/portships.js',
  'art/ships.bin',
  'art/ships.js',
  'art/sprites/boss.js',
  'art/sprites/effects.js',
  'art/sprites/enemies.js',
  'art/sprites/flags.js',
  'art/sprites/foot.js',
  'art/sprites/icons.js',
  'art/sprites/pickups.js',
  'art/sprites/player.js',
  'art/sprites/port.js',
  'art/sprites/sinking.js',
  'art/sprites/tiles.js',
  'art/sprites/weapons.js',
  'cloud-config.js',
  'data/account.js',
  'data/badges.js',
  'data/bounty.js',
  'data/captain.js',
  'data/captains.js',
  'data/cat.js',
  'data/cave.js',
  'data/crew.js',
  'data/enemies.js',
  'data/fittings.js',
  'data/flotsam.js',
  'data/hazards.js',
  'data/hud.js',
  'data/hulls.js',
  'data/index.js',
  'data/input.js',
  'data/island.js',
  'data/levelup.js',
  'data/logbook.js',
  'data/looks.js',
  'data/meta.js',
  'data/opensea.js',
  'data/ports.js',
  'data/rarity.js',
  'data/run.js',
  'data/ship.js',
  'data/shop.js',
  'data/sim.js',
  'data/sound.js',
  'data/tavern.js',
  'data/tempest.js',
  'data/terrain.js',
  'data/treasure.js',
  'data/waves.js',
  'data/weapons.js',
  'data/whirl.js',
  'data/xp.js',
  'engine/admiral.js',
  'engine/arms.js',
  'engine/ashore.js',
  'engine/attacks.js',
  'engine/bot.js',
  'engine/bounty.js',
  'engine/captain.js',
  'engine/captains.js',
  'engine/cat.js',
  'engine/cave.js',
  'engine/cavebot.js',
  'engine/cavegen.js',
  'engine/cavepuzzle.js',
  'engine/cavesites.js',
  'engine/cavespots.js',
  'engine/cavetrip.js',
  'engine/davy.js',
  'engine/fittings.js',
  'engine/fort.js',
  'engine/games.js',
  'engine/gear.js',
  'engine/grid.js',
  'engine/hazards.js',
  'engine/hulls.js',
  'engine/island.js',
  'engine/kraken.js',
  'engine/leviathan.js',
  'engine/logbook.js',
  'engine/mermaid.js',
  'engine/opensea.js',
  'engine/ports.js',
  'engine/poseidon.js',
  'engine/rarity.js',
  'engine/rng.js',
  'engine/runsave.js',
  'engine/shipyard.js',
  'engine/sim.js',
  'engine/skeleton.js',
  'engine/squid.js',
  'engine/strikes.js',
  'engine/tavern.js',
  'engine/tempest.js',
  'engine/terrain.js',
  'engine/treasure.js',
  'engine/walk.js',
  'engine/whirl.js',
  'fonts/letters-OFL.txt',
  'fonts/letters.woff2',
  'index.html',
  'js/account-ui.js',
  'js/account.js',
  'js/backups.js',
  'js/badges.js',
  'js/captains-ui.js',
  'js/captains.js',
  'js/cat.js',
  'js/cave-render.js',
  'js/cave-ui.js',
  'js/cave.js',
  'js/chest.js',
  'js/cloud.js',
  'js/combos.js',
  'js/fittings-ui.js',
  'js/fittings.js',
  'js/flow.js',
  'js/foe-pics.js',
  'js/foot-art.js',
  'js/foot-view.js',
  'js/forms.js',
  'js/fullscreen.js',
  'js/gamepad-ui.js',
  'js/gamepad.js',
  'js/games-ui.js',
  'js/google.js',
  'js/hauls-ui.js',
  'js/hold.js',
  'js/hud.js',
  'js/hurt.js',
  'js/icons.js',
  'js/input.js',
  'js/island-ui.js',
  'js/keys.js',
  'js/logbook-ui.js',
  'js/logbook.js',
  'js/looks.js',
  'js/loop.js',
  'js/main.js',
  'js/menu-art.js',
  'js/midrun.js',
  'js/motion.js',
  'js/museum.js',
  'js/pad.js',
  'js/patterns.js',
  'js/picker.js',
  'js/playtest.js',
  'js/port-ui.js',
  'js/ports.js',
  'js/progress.js',
  'js/relight.js',
  'js/render.js',
  'js/results.js',
  'js/retry.js',
  'js/save.js',
  'js/savecode.js',
  'js/sea-art.js',
  'js/seas.js',
  'js/ship-pics.js',
  'js/ship-sprites.js',
  'js/ships-ui.js',
  'js/ships.js',
  'js/shipyard-ui.js',
  'js/shipyard.js',
  'js/sound.js',
  'js/sprites.js',
  'js/strength.js',
  'js/synth.js',
  'js/tap.js',
  'js/tavern-ui.js',
  'js/tavern.js',
  'js/tempest-ui.js',
  'js/terrain-art.js',
  'js/update.js',
  'js/view.js',
  'js/voyage.js',
  'js/walk-draw.js',
  'js/water.js',
  'js/wheel.js',
  'manifest.webmanifest',
  'styles.css',
  'version.js',
];

// SAFE-1: while a run is in progress the page names its own version here (web/js/hold.js), and the phone goes on
// opening that version, whatever newer ones have arrived, until the run is over.
// A held version that doesn't start is let go: each opening is counted, the page clears the count once it has started,
// and after TRIES openings without that the newest version opens. If anything here fails, nothing is held.
const HOLD = 'hold-broadside', TRIES = 3;
const note = async name => { const r = await caches.match(name, { cacheName: HOLD }); return r ? r.text() : ''; };
// The page never waits long for a note to be kept.
const jot = (file, text) => Promise.race([caches.open(HOLD).then(c => (text ? c.put(file, new Response(text)) : c.delete(file))).catch(() => {}), new Promise(done => setTimeout(done, 500))]);
const whole = async name => !!(await caches.match('./version.js', { cacheName: name })); // SAFE-10: it is the last file to come
async function held(opening) {
  try {
    const v = await note('./held'), name = `broadside-${v}`;
    if (!v || !(await caches.has(name))) return '';
    let tries = Number(await note('./tries')) || 0;
    if (opening && tries <= TRIES) await (await caches.open(HOLD)).put('./tries', new Response(String(++tries)));
    return tries > TRIES ? '' : name;
  } catch { return ''; }
}

// SAFE-10: the files come a few at a time and are kept one by one, so a download that breaks off (a phone stops it when
// the game goes away) goes on where it stopped the next time. version.js comes last: it makes the version whole, and it
// shows that the site still gives this version and hasn't moved on halfway. The site's files may say that the browser can
// use them again for some minutes; ours say no, or a page loaded anew would get the old version's from its memory.
const AT_ONCE = 8, FILE_MS = 90000;
async function bring(file) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), FILE_MS);
  try {
    const r = await fetch(new Request(file, { cache: 'reload', signal: stop.signal }));
    if (!r.ok || r.redirected) throw new Error(`no ${file}`);
    const body = await r.arrayBuffer();
    return { body, keep: new Response(body, { headers: { 'Content-Type': r.headers.get('Content-Type') || '', 'Cache-Control': 'no-cache' } }) };
  } finally { clearTimeout(timer); }
}
async function ours() { const { body, keep } = await bring('version.js'); return (await new Response(body).text()).includes(`'${VERSION}'`) ? keep : null; }
// When this worker takes over, a page that is still loading can lose the files it is waiting for. So the last file is kept only
// when no page has been opened for QUIET ms: at once if none is open, or on the first visit; after four times it isn't put off again.
const QUIET = 3000, pause = ms => new Promise(done => setTimeout(done, ms));
const pages = async () => (self.registration.active ? Promise.race([self.clients.matchAll({ includeUncontrolled: true }).then(all => all.map(c => c.id).sort().join()), pause(QUIET).then(() => '')]) : '');
async function calm(seen, still) {
  for (let k = 0; k < 4; k++) {
    const now = await pages(); if (!now) return;
    if (now !== seen) { seen = now; still = pause(QUIET); }
    await still; if (await pages() === seen) return;
  }
}
// The versions here besides this one, and those of them that are whole.
async function others() {
  const old = (await caches.keys()).filter(k => k.startsWith('broadside-') && k !== CACHE), all = [];
  for (const k of old) if (await whole(k)) all.push(k);
  return { old, all };
}
const number = v => v.split('.').reduce((n, part) => n * 1000 + (Number(part) || 0), 0);
async function arrive() {
  const seen = await pages().catch(() => ''), still = pause(QUIET);
  if (!(await ours())) throw new Error('not out yet');
  const anew = await whole(CACHE), cache = await caches.open(CACHE), rest = FILES.filter(f => f !== 'version.js'); // anew: this version once more, changed
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    try { while (rest.length) { const f = rest.shift(); if (anew || !(await cache.match(f))) await cache.put(f, (await bring(f).catch(() => bring(f))).keep); } }
    catch (e) { rest.length = 0; throw e; } // the others stop too
  }));
  const last = await ours();
  if (!last) { await caches.delete(CACHE); throw new Error('the site moved on'); }
  await calm(seen, still).catch(() => {});
  // SAFE-9: if a version with a higher number is here, the site went back to this one. The page doesn't offer the other then (hold.js).
  await jot('./back', (await others()).all.some(k => number(k.slice(10)) > number(VERSION)) ? VERSION : '');
  await cache.put('version.js', last);
}
self.addEventListener('install', event => { event.waitUntil(arrive().then(() => self.skipWaiting())); });

// Old versions go, but not the held one, nor the one the game is open in now, nor the last whole one before this: a page may still be open in it, and set sail.
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const { old, all } = await others(), keep = [await held(), await opened(), all[all.length - 1]];
    await Promise.all(old.filter(k => !keep.includes(k)).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

// SAFE-10: an update may come in while the game is open. The page goes on with the files of the version it was opened in,
// also after the phone has stopped this worker and started it again. `page` is that version's cache once this worker has
// opened a page ('' if it isn't one of the cache's), and only that sets it. Until then the note tells: written at each
// opening, and by the page itself once it has started (hold.js), as no worker opens the first one on a phone.
const INTERNET = 'internet';
let page = null, guessed = null;
async function opened() {
  if (page != null) return page;
  const name = await note('./page').catch(() => INTERNET) || await guess(), here = !!name && await whole(name).catch(() => false);
  return page != null ? page : here ? name : ''; // the game may have been opened anew while this looked
}
// No note at all: the page is of 1.4.35 or before, which never says what it is, and may be only half loaded (the browser asks
// this worker for the rest even before it tells it to activate). It is the version of its run, or else the last whole one:
// those are what the worker before this one gave.
function guess() {
  if (!guessed) guessed = (async () => { const run = await held(), { all } = await others(), name = all.includes(run) ? run : all[all.length - 1]; if (name && page == null) await jot('./page', name); return name || ''; })().catch(() => '');
  return guessed;
}
function opens(name) { page = name; return jot('./page', name || INTERNET); }

// Cache first (the files are versioned by CACHE); the start page for any page visit. Gives the file, or null, and the version it is from.
async function saved(req) {
  const nav = req.mode === 'navigate', mine = nav ? '' : await opened(), name = mine || await held(nav);
  const find = async cacheName => await caches.match(req, { ignoreSearch: true, cacheName }) || (nav && await caches.match('./', { cacheName })) || null;
  if (name) { const [hit, good] = await Promise.all([find(name), mine || whole(name)]); if (good) return [hit, name]; }
  return [await find(CACHE), CACHE];
}
// SAFE-6: now and then the browser's cache stops answering, and the page would stay blank for good. So a page that has
// had no answer after SLOW ms comes from the internet if that is quicker. `stuck` says where the last page came from, and
// only the answer that was used sets it: all its files come from there too, so they are of one version. A file the
// internet doesn't give fails, and the page loads itself again. With no internet the page goes on waiting for the cache.
// Known limit: if the phone stops this worker between a page and its files, `stuck` is forgotten.
const SLOW = 4000;
let stuck = false;
const online = async what => { const r = await fetch(what, { cache: 'no-cache' }); if (!r.ok || r.redirected) throw new Error('no good'); return r; };
async function openPage(req) {
  const copy = saved(req).catch(() => [null, '']);
  if (await Promise.race([copy.then(() => true), new Promise(done => setTimeout(done, SLOW, false))])) { stuck = false; const [hit, name] = await copy; await opens(hit ? name : ''); return hit || fetch(req); }
  const cached = copy.then(([hit, name]) => { if (!hit) throw new Error('none'); return [hit, name, false]; });
  const [answer, name, line] = await Promise.any([cached, online(req.url).then(r => [r, '', true])]);
  stuck = line;
  await opens(name);
  return answer;
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return; // accounts (ACCT rules) go straight to the internet
  event.respondWith(req.mode === 'navigate' ? openPage(req) : stuck ? online(req) : saved(req).then(([hit]) => hit || fetch(req)));
});
