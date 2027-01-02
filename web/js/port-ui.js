// The port's screen (PORT-5 to PORT-11): walk about the quay to the Shipwright, the Tavern, the Bottle and your own ship.
// The rules are in web/engine/ports.js and ashore.js, the maps in web/data/ports.js, the words and the fetching in ports.js.
// Until a port's pictures are in, or if they don't come, the quick list shows instead (PORT-9; main.js draws the sea behind it).
import { ashoreStep, ashoreNear, ashoreEnter, ashoreLeave, ashoreDoors } from '../engine/ashore.js';
import { createPort } from '../engine/ports.js';
import { SHIPS as MOORED } from '../art/portships.js';
import { PORTS, SIZE, FRAMES, WATER_END } from '../art/port.js';
import { createFootView } from './foot-view.js';
import { createSpriteBank } from './sprites.js';
import { createFleet, unpackShip } from './ship-pics.js';
import { dressShip, drawShip, paintKey } from './ship-sprites.js';
import { lookOf } from './looks.js';
import { coverScale } from './view.js';
import { createClock, advanceFoot } from './loop.js';
import { createLock, lockOpen, lockAllows } from './picker.js';
import { createPictures, portAhead, portLines } from './ports.js';
import { fetchPics, addSign, keepSigns, createFront, addThings, addWalkers, drawSorted } from './walk-draw.js';
import { wantsCalm } from './motion.js';
import { flowEvent } from './flow.js';
import { onTap } from './tap.js';

const FLAG_TIMES = 2;             // a badge's flag (BDG-4) at the large ship's size
const inWater = (g, end, draw) => { if (end === Infinity) { draw(); return; } g.save(); g.beginPath(); g.rect(0, 0, SIZE[0], end); g.clip(); draw(); g.restore(); }; // the ordinary ship's shadow is longer than the water before the quay
const TIED_UP = 8;                // the ordinary ship, when the large one isn't in: its bow to the left as well (8 of 16 is west)
const FPS = 4, CALM_FPS = 1;      // the water, the lamps and the gulls; with reduced motion slower, as on the island

// `inPort`: the modes with the port behind them. `forced`: the port of ?port=. `offers(id)`: is that place there just now. `open`: what each opens.
export function createPortUI({ data, flow, canvas, input, getSim, getSave, inPort, forced = () => '', offers, open, note, hear = () => {} }) {
  const $ = id => document.getElementById(id), P = data.ports, px = data.foot.tilePx, clock = createClock(data.sim.tickHz), lock = createLock(data.levelUp.inputLockSec), nowSec = () => performance.now() / 1000;
  let time = 0, view = null, s = null, visit = '', visitOf = null, near = null, doors = {}, signs = [], bank = null, bankFor = '', ship = null, shipKey = '', calm = false;
  const front = createFront($('portfront'), data.foot.signNearPx);
  const again = load => createPictures({ first: P.retrySec, most: P.retryMostSec, now: () => time, load });
  const pics = again(id => fetchPics('port', id, ['ground', 'moves', 'things']));
  // The large ship: one hull at a time out of the file. Without it the ordinary one lies there.
  const fleet = createFleet(MOORED), hulls = again(async hull => {
    const r = await fetch(new URL('../art/portships.bin', import.meta.url)); if (!r.ok) throw new Error(String(r.status));
    fleet.use(hull, await unpackShip(new Uint8Array(await r.arrayBuffer()), MOORED[hull])); if (!fleet.art(hull)) throw new Error('not whole');
    return hull;
  });

  const fetchAhead = (id, hull) => { const pic = pics.get(id), big = hulls.get(hull); return pic && (big || hulls.failed(hull)) ? pic : null; };
  const now = () => { const sim = getSim(), id = portAhead(data, sim, forced()); return id ? { id, sim, pic: fetchAhead(id, sim.hull) } : null; };
  const isIn = () => { const n = now(); return !!n && !!n.pic; };
  const walking = () => flow.mode === 'port' && !flow.list && isIn();

  // A new visit begins at the ship (PORT-11); the same one goes on where the pirate stood.
  function arrive({ id, sim }) {
    const key = `${id}:${sim.ports}`;
    if (key === visit && sim === visitOf) return;
    visit = key; visitOf = sim; s = createPort(data, id); doors = {}; near = null; clock.acc = 0;
    $('portsigns').replaceChildren(); signs = Object.entries(s.land.places).map(([place, p]) => ({ place, ...addSign($('portsigns'), p.name, p.sign, px, { sign: place }) }));
  }
  function paint({ id, sim, pic }) {
    view ||= createFootView(canvas, data, (w, h, dpr) => coverScale(w, h, dpr, ...SIZE)); view.fit();
    const { tint, things } = PORTS[id], { b } = view, [cx, cy] = view.camera(s.map, s.me.x, s.me.y), save = getSave(), [W, H] = SIZE, all = [];
    if (!bank || bankFor !== id) { if (bank) bank.free(); bankFor = id; bank = createSpriteBank('sunny', undefined, tint); }
    const put = (g, spr, k, x, y, flip) => bank.draw(g, spr, spr.frames[k], x - cx, y - cy, flip);
    const f = Math.floor(time * (calm ? CALM_FPS : FPS)) % FRAMES;
    b.drawImage(pic.ground, -cx, -cy); b.drawImage(pic.moves, (f % 2) * W, (f >> 1) * H, W, H, -cx, -cy, W, H);
    addThings(all, things, pic.things, doors, b, cx, cy);
    // PORT-7: your own ship, large, in its paint and with this run's parts. The large one's water ('sailing': all of it) is what laps at her hull.
    const big = !!fleet.art(sim.hull), key = `${big ? 'large' : 'small'} ${paintKey(sim.hull, save.paint)}`;
    if (key !== shipKey) { if (ship) for (const [rows] of ship.jobs) bank.forget(rows); shipKey = key; ship = big ? { ...dressShip(sim.hull, save.paint, 'sailing', fleet), flagTimes: FLAG_TIMES, sternRight: true } : dressShip(sim.hull, save.paint, 'moored'); }
    const [X, Y] = s.land.ship; all.push({ y: Y * px, draw: g => inWater(g, big ? Infinity : WATER_END - cy, () => drawShip(g, bank, ship, X * px - cx, Y * px - cy, big ? 0 : TIED_UP, Math.floor(time * (calm ? ship.fps / 4 : Math.min(2, ship.fps))) % ship.bob.length, lookOf(data, sim))) });
    addWalkers(all, s, data, save, put, cx, cy);
    drawSorted(all, b); view.show();
    if (flow.mode !== 'port' || flow.list || $('portwalk').hidden) return;
    const { offsetLeft: left, offsetTop, offsetWidth, offsetHeight } = $('portsay');
    const at = keepSigns(signs, view, cx, cy, { left, right: $('quicklist').getBoundingClientRect().right, top: $('castoff').getBoundingClientRect().bottom + 8 }); // under the HUD and the buttons
    front(view, cx, cy, all, put, [...at, [left, offsetTop, offsetWidth, offsetHeight]]); // PORT-12: the dockhands' words too
  }

  const free = () => walking() && !s.enter && lockAllows(lock, nowSec()); // a tap meant for the screen before does nothing here
  const act = () => { if (!free() || !near) return; const id = near; input.reset(); if (!ashoreEnter(s, id)) open[id](); };
  onTap($('portdo'), act);
  onTap($('castoff'), () => { if (free()) { hear('tap'); open.castOff(); } });
  onTap($('quicklist'), () => { if (free()) { hear('tap'); input.reset(); flowEvent(flow, 'portList'); } });
  const back = () => { if (flow.mode === 'port' && flow.list && isIn()) flowEvent(flow, 'portListBack'); };
  $('listback').addEventListener('click', back);

  return {
    get place() { return s; }, get walking() { return walking(); }, get shipLook() { return shipKey; }, back,
    fetchAhead, // MID-3: a run that waits in port
    resize() { if (view) view.resize(); },
    // Enter, E or Space, but not on a button in focus: that one is pressed.
    key(e) {
      if (!walking() || !['Enter', 'KeyE', 'Space'].includes(e.code)) return false;
      if (e.target.closest && e.target.closest('button') && e.code !== 'KeyE') return false;
      if (!e.repeat) act(); return true;
    },
    // Whenever the screen changes. `walk`: the walk is what shows now.
    show(walk) {
      $('portwalk').hidden = !walk; $('listback').hidden = !(flow.mode === 'port' && flow.list && isIn());
      if (!walk) { $('portdo').hidden = true; near = null; return; }
      const n = now(), sim = n.sim; arrive(n); calm = wantsCalm();
      for (const g of signs) { const there = offers(g.place); g.el.hidden = !there; if (there) s.off.delete(g.place); else s.off.add(g.place); if (g.place === 'tavern') g.el.textContent = sim.tavern && sim.tavern.picker ? 'Tavern (pick waiting)' : s.land.places.tavern.name; }
      const l = portLines(data, sim, note()); $('portrepaired').textContent = l.repaired; $('portpaid').textContent = l.paid; $('portpaid').hidden = !l.paid; // PORT-10; the hull and the gold are in the HUD
      if (document.activeElement) document.activeElement.blur(); // so Enter uses the place, not the last button
      ashoreLeave(s); clock.acc = 0; input.reset(); lockOpen(lock, nowSec());
    },
    // Every frame. True if the port was drawn (so the sea isn't).
    frame(dt) {
      time += dt;
      const n = now();
      if (!n || !n.pic || !inPort(flow.mode)) return false;
      arrive(n);
      if (walking()) {
        advanceFoot(clock, () => { ashoreStep(s, input.read()); return true; }, dt);
        if (s.inside) { const id = s.inside; ashoreLeave(s); paint(n); open[id](); return true; }
        near = s.enter ? null : ashoreNear(s); ashoreDoors(s, doors, dt);
        $('portdo').hidden = !near;
        if (near && $('portdo').textContent !== s.land.places[near].button) $('portdo').textContent = s.land.places[near].button;
      }
      paint(n);
      return true;
    },
  };
}
