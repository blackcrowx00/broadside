// Builds the owner's model sheet page from the game's own drawings: node art/tools/modelsheet.js <folder>
// It opens the game in a browser, so what it shows is exactly what the game draws. Writes index.html and models.png there.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { startServer } from '../../tools/serve.js';

const out = process.argv[2]; if (!out) throw new Error('say which folder to write to'); fs.mkdirSync(out, { recursive: true });
const root = path.join(import.meta.dirname, '..'), server = await startServer(0), port = server.address ? server.address().port : server.port;
const browser = await chromium.launch(), page = await browser.newPage(); await page.goto(`http://localhost:${port}/`); await page.waitForFunction(() => window.__game);
const { G, png } = await page.evaluate(async () => {
  const [{ DATA: D }, { FOOT }, { foeSprite }, { createSpriteBank }, { dressShip, drawShip }, { foeTypes }, ICONS, FLAGS, PICK, PORT, SHOTS, GRID, ENEMIES, BOSS, { faceOf }, { LEGEND, PALETTES }] = await Promise.all(['data/index.js', 'js/foot-art.js', 'js/foe-pics.js', 'js/sprites.js', 'js/ship-sprites.js', 'engine/sim.js', 'art/sprites/icons.js', 'art/sprites/flags.js', 'art/sprites/pickups.js', 'art/sprites/port.js', 'art/sprites/weapons.js', 'art/sprites/foot.js', 'art/sprites/enemies.js', 'art/sprites/boss.js', 'js/foot-art.js', 'art/palettes.js'].map(f => import(`/${f}`)));
  const bank = createSpriteBank(), cells = [];
  const flat = rows => { const c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length; const g = c.getContext('2d'); rows.forEach((r, y) => [...r].forEach((k, x) => { if (k !== '.') { g.fillStyle = PALETTES.sunny.colors[LEGEND[k]]; g.fillRect(x, y, 1, 1); } })); return c; };
  const strip = (canvases, fps) => { const s = { w: canvases[0].width, h: canvases[0].height, fps, at: [] }; canvases.forEach((c, i) => cells.push({ c, s, i })); return s; };
  const framesOf = s => (s.dirs ? s.frames.map(d => d[0]).filter((_, i, a) => i % Math.ceil(a.length / 8) === 0) : s.frames), speed = s => (s.dirs ? 2 : Math.min(s.fps || 4, 8));
  const now = s => strip(framesOf(s).map(f => bank.get(f)), speed(s)), was = s => (s ? strip(framesOf(s).map(flat), speed(s)) : undefined), item = (n, s, o) => ({ n, f: now(s), o: was(o) });
  const words = k => k.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase()).replace(/ (\w)(?=\w)/g, (_, c) => ` ${c.toLowerCase()}`), group = (id, h, t, bg, l, min = 150, pad = 8) => ({ id, h, t, bg, min, w: Math.max(...l.flatMap(m => [m.f.w, m.o ? m.o.w : 0])) + pad, hgt: Math.max(...l.flatMap(m => [m.f.h, m.o ? m.o.h : 0])) + pad, l });
  const GRASS = '#7fa36c', SEA = '#1272a8', SAND = '#dcb878', CAVE = '#4a5f94', { types, defs } = foeTypes(D), G = [];
  const caps = Object.entries(D.captains.list).map(([k, c]) => [c.name, k === 'pip' ? 'pirate' : k, k]);
  G.push(group('A', 'Captains', 'The one you choose walks on the island and in the caves. Captain Pip is the pirate you know.', GRASS, caps.map(([n, k]) => item(n, FOOT[`${k}South`], GRID.pirateSouth))));
  G.push(group('B', 'Captains\' portraits', 'On the Captains screen.', SAND, caps.map(([n, , k]) => item(n, faceOf(k), ICONS[k])), 120, 4));
  G.push(group('C', 'People and the cat', 'On the island and in the caves.', GRASS, [['The pirate, from the side', 'pirateEast'], ['The pirate, from behind', 'pirateNorth'], ['The trader', 'trader'], ['The old gunner', 'oldGunner'], ['The cat, sitting', 'catSit'], ['The cat, walking', 'catEast'], ['The cat, from the front', 'catSouth'], ['The cat, from behind', 'catNorth']].map(([n, k]) => item(n, FOOT[k], GRID[k]))));
  const ships = Object.entries(D.hulls).map(([k, h]) => { const ship = dressShip(k, { sail: 'canvas', trim: 'blue' }); return { n: h.name, f: strip(Array.from({ length: 16 }, (_, d) => { const c = document.createElement('canvas'); c.width = c.height = 120; drawShip(c.getContext('2d'), bank, ship, 60, 66, d, 0, []); return c; }), 3) }; });
  G.push(group('D', 'Ships', 'All nine, turning. Redrawn in 1.4.17.', SEA, ships, 220, 0));
  const foe = k => defs[types.indexOf(k)], isBoss = k => BOSS[foe(k).sprite], skip = ['songBubble', 'leviathanCoil', 'leviathanTail'], at = l => l.map(k => item(foe(k).name, foeSprite(foe(k).sprite), ENEMIES[foe(k).sprite] || BOSS[foe(k).sprite]));
  G.push(group('E', 'Enemies at sea', 'In the looks you picked. Redrawn in 1.4.15.', SEA, at(types.filter(k => !isBoss(k) && !skip.includes(k)))));
  G.push(group('F', 'Bosses at sea', 'With their crews.', SEA, at(types.filter(k => isBoss(k) && !skip.includes(k))), 240));
  const cave = Object.entries(D.cave.foes);
  G.push(group('H', 'Cave creatures', 'New in 1.4.22.', CAVE, cave.filter(([, f]) => !f.boss).map(([k, f]) => item(f.name, FOOT[k], GRID[k]))));
  G.push(group('J', 'Cave bosses', 'New in 1.4.22. Each goes through its moves: standing, stepping, warning, striking, dizzy and beaten.', CAVE, cave.filter(([, f]) => f.boss).map(([k, f]) => { const m = item(f.name, FOOT[k], GRID[k]); m.f.fps = 2; m.o.fps = 2; return m; }), 220));
  G.push(group('K', 'Treasure and cave things', 'The same drawings in the new light.', SAND, [...Object.entries(PICK).map(([k, s]) => item(words(k), s, s)), item('Port buoy', PORT.portBuoy, PORT.portBuoy), ...'coins meat bread powder bomb ore gem caveChest caveOre caveGem caveRock caveCrate cavePot shrine barrel lever cart raft pushStone hatPirate hatCrown hatStraw hatWool'.split(' ').map(k => item(words(k.replace(/^cave/, 'cave')), GRID[k], GRID[k]))], 110, 6));
  const icon = l => l.filter(k => ICONS[k]).map(k => item((D.weapons[k] || D.crew[k] || {}).name || words(k), ICONS[k], ICONS[k])), taken = new Set(['ironbeard', 'nell', 'gus', 'polly', 'jo', 'pip', 'penny']), use = l => { l.forEach(k => taken.add(k)); return l; };
  G.push(group('M', 'Weapons', 'The same drawings in the new light.', SAND, icon(use(Object.keys(D.weapons))), 120, 4)); G.push(group('N', 'Crew', 'The same drawings in the new light.', SAND, icon(use(Object.keys(D.crew))), 120, 4));
  G.push(group('P', 'Final forms, relics and signs', 'The same drawings in the new light.', SAND, icon(Object.keys(ICONS).filter(k => !taken.has(k))), 120, 4));
  G.push(group('S', 'Floating Market', 'The harbor that comes to you on the Open Sea.', SEA, [item('Floating Market', PORT.marketShip, PORT.marketShip)], 220));
  G.push(group('Q', 'Flags', 'The same drawings in the new light.', SEA, Object.entries(FLAGS).map(([k, s]) => item(words(k), s, s)), 110, 6));
  G.push(group('R', 'Shots', 'The same drawings in the new light.', SEA, 'parrot powderKeg harpoon chain8 boarder mortarShell'.split(' ').map((k, i) => item(['Parrot', 'Powder keg', 'Harpoon', 'Chain shot', 'Boarder', 'Mortar shell'][i], SHOTS[k], SHOTS[k])), 120));
  const { ARMS, EFFECTS, TILES, BOSS: BIG } = await import('./js/sea-art.js'), [EFF, TIL] = await Promise.all(['effects', 'tiles'].map(n => import(`./art/sprites/${n}.js`))), bits = l => l.map(([n, k]) => { const [now, was] = [[ARMS, SHOTS], [EFFECTS, EFF], [TILES, TIL], [BIG, BOSS], [FOOT, GRID]].find(([a]) => a[k]); return item(n, now[k], was[k]); });
  G.push(group('T', 'On the sea', 'New in 1.4.23.', SEA, bits([['Whirlpool', 'whirlpool'], ['Explosion', 'kegBlast34'], ['Water blast', 'shellBlast34'], ['Star blast', 'starBlast22'], ['Burning oil', 'flarePatch22'], ['Smoke', 'smoke'], ['Splash', 'splash'], ['Seaweed', 'seaweed'], ['Song bubble', 'songBubble'], ['Opened crate', 'crateOpen']])));
  G.push(group('U', 'In the caves', 'New in 1.4.23.', CAVE, bits([['Water', 'caveWater'], ['Shore', 'caveShore'], ['Rails', 'rails'], ['Spikes', 'spikes'], ['Torch', 'torch'], ['Flame', 'flame'], ['Pit', 'hole'], ['Crack in a wall', 'crack'], ['Way down', 'hatch'], ['Stone plate', 'plate'], ['Puzzle signs', 'signs']]), 120));
  let x = 0, y = 0, tall = 0; for (const e of cells.sort((a, b) => b.c.height - a.c.height)) { if (x + e.c.width > 2048) { x = 0; y += tall; tall = 0; } e.s.at[e.i] = [x, y]; e.x = x; e.y = y; x += e.c.width; tall = Math.max(tall, e.c.height); }
  const sheet = document.createElement('canvas'); sheet.width = 2048; sheet.height = y + tall; const g = sheet.getContext('2d'); for (const e of cells) g.drawImage(e.c, e.x, e.y); return { G, png: sheet.toDataURL('image/png').split(',')[1] };
});
await browser.close(); server.close();
fs.writeFileSync(path.join(out, 'models.png'), Buffer.from(png, 'base64'));
const font = (name, file) => `@font-face{font-family:${name};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(root, 'review/fonts', file)).toString('base64')})}`;
fs.writeFileSync(path.join(out, 'index.html'), fs.readFileSync(path.join(root, 'review/models.html'), 'utf8').replace('/*FONTS*/', () => font('OD', 'opendyslexic-latin-400-normal.woff2') + font('PS', 'press-start-2p-latin-400-normal.woff2')).replace('/*DATA*/', () => `const G=${JSON.stringify(G)};`));
console.log(`${G.map(g => `${g.id} ${g.l.length}`).join(', ')}; ${Math.round(fs.statSync(path.join(out, 'models.png')).size / 1024)} KB`);
