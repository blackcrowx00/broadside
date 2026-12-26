// Service worker: keeps a copy of every game file on the phone so Broadside
// opens and plays with no internet. Bump VERSION (here, in version.js and in
// package.json) for every release; a test checks they match and that FILES
// lists every file under web/. `node tools/update-sw.js` rewrites FILES.

const VERSION = '1.4.8';
const CACHE = `broadside-${VERSION}`;

const FILES = [
  './',
  'art/icons/icon-180.png',
  'art/icons/icon-192.png',
  'art/icons/icon-512.png',
  'art/icons/maskable-512.png',
  'art/palettes.js',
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
  'index.html',
  'js/backups.js',
  'js/badges.js',
  'js/captains-ui.js',
  'js/captains.js',
  'js/cat.js',
  'js/cave-render.js',
  'js/cave-ui.js',
  'js/cave.js',
  'js/chest.js',
  'js/fittings-ui.js',
  'js/fittings.js',
  'js/flow.js',
  'js/foot-view.js',
  'js/forms.js',
  'js/fullscreen.js',
  'js/gamepad-ui.js',
  'js/gamepad.js',
  'js/games-ui.js',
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
  'js/midrun.js',
  'js/motion.js',
  'js/museum.js',
  'js/pad.js',
  'js/patterns.js',
  'js/picker.js',
  'js/playtest.js',
  'js/progress.js',
  'js/render.js',
  'js/results.js',
  'js/save.js',
  'js/savecode.js',
  'js/seas.js',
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
  'js/water.js',
  'js/wheel.js',
  'manifest.webmanifest',
  'styles.css',
  'version.js',
];

// SAFE-1: while a run is in progress the page names its own version here (web/js/hold.js), and the phone goes on
// opening that version, whatever newer ones have arrived, until the run is over.
const HOLD = 'hold-broadside';
async function held() {
  const note = await caches.match('./held', { cacheName: HOLD }), name = note ? `broadside-${await note.text()}` : '';
  return name && await caches.has(name) ? name : '';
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
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  event.respondWith((async () => {
    const cacheName = await held() || CACHE, hit = await caches.match(req, { ignoreSearch: true, cacheName });
    if (hit) return hit;
    return (req.mode === 'navigate' && await caches.match('./', { cacheName })) || fetch(req);
  })());
});
