// Service worker: keeps a copy of every game file on the phone so Broadside
// opens and plays with no internet. Bump VERSION (here, in version.js and in
// package.json) for every release; a test checks they match and that FILES
// lists every file under web/. `node tools/update-sw.js` rewrites FILES.

const VERSION = '1.2.0';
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
  'data/looks.js',
  'data/meta.js',
  'data/rarity.js',
  'data/run.js',
  'data/ship.js',
  'data/shop.js',
  'data/sim.js',
  'data/sound.js',
  'data/tavern.js',
  'data/terrain.js',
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
  'engine/mermaid.js',
  'engine/poseidon.js',
  'engine/rarity.js',
  'engine/rng.js',
  'engine/shipyard.js',
  'engine/sim.js',
  'engine/skeleton.js',
  'engine/squid.js',
  'engine/strikes.js',
  'engine/tavern.js',
  'engine/terrain.js',
  'engine/walk.js',
  'engine/whirl.js',
  'index.html',
  'js/badges.js',
  'js/cave-render.js',
  'js/cave-ui.js',
  'js/cave.js',
  'js/chest.js',
  'js/fittings-ui.js',
  'js/fittings.js',
  'js/flow.js',
  'js/foot-view.js',
  'js/fullscreen.js',
  'js/games-ui.js',
  'js/hauls-ui.js',
  'js/hud.js',
  'js/icons.js',
  'js/input.js',
  'js/island-ui.js',
  'js/keys.js',
  'js/looks.js',
  'js/loop.js',
  'js/main.js',
  'js/motion.js',
  'js/museum.js',
  'js/pad.js',
  'js/patterns.js',
  'js/picker.js',
  'js/playtest.js',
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
  'js/terrain-art.js',
  'js/view.js',
  'js/voyage.js',
  'js/wheel.js',
  'manifest.webmanifest',
  'styles.css',
  'version.js',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('broadside-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Cache first (the files are versioned by CACHE); the start page for any page visit.
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      if (req.mode === 'navigate') return caches.match('./').then(page => page || fetch(req));
      return fetch(req);
    }),
  );
});
