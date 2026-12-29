// Service worker: keeps a copy of every game file on the phone so Broadside
// opens and plays with no internet. Bump VERSION (here, in version.js and in
// package.json) for every release; a test checks they match and that FILES
// lists every file under web/. `node tools/update-sw.js` rewrites FILES.

const VERSION = '1.4.32';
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
  'fonts/pirata-one-OFL.txt',
  'fonts/pirata-one.woff2',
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
  'js/synth.js',
  'js/tap.js',
  'js/tavern-ui.js',
  'js/tavern.js',
  'js/tempest-ui.js',
  'js/terrain-art.js',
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
async function held(opening) {
  try {
    const v = await note('./held'), name = `broadside-${v}`;
    if (!v || !(await caches.has(name))) return '';
    let tries = Number(await note('./tries')) || 0;
    if (opening && tries <= TRIES) await (await caches.open(HOLD)).put('./tries', new Response(String(++tries)));
    return tries > TRIES ? '' : name;
  } catch { return ''; }
}

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

// Old versions go, but not the held one, nor the last one before this: a page may still be open in it, and set sail.
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = await held(), old = (await caches.keys()).filter(k => k.startsWith('broadside-') && k !== CACHE);
    await Promise.all(old.slice(0, -1).filter(k => k !== keep).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

// Cache first (the files are versioned by CACHE); the start page for any page visit.
async function saved(req) {
  const cacheName = await held(req.mode === 'navigate') || CACHE, hit = await caches.match(req, { ignoreSearch: true, cacheName });
  return hit || (req.mode === 'navigate' && await caches.match('./', { cacheName })) || null;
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
  const copy = saved(req).catch(() => null);
  if (await Promise.race([copy.then(() => true), new Promise(done => setTimeout(done, SLOW, false))])) { stuck = false; return await copy || fetch(req); }
  const cached = copy.then(r => { if (!r) throw new Error('none'); return [r, false]; });
  const [page, line] = await Promise.any([cached, online(req.url).then(r => [r, true])]);
  stuck = line;
  return page;
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return; // accounts (ACCT rules) go straight to the internet
  event.respondWith(req.mode === 'navigate' ? openPage(req) : stuck ? online(req) : saved(req).then(hit => hit || fetch(req)));
});
