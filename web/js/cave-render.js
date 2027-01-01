// Draws the cave (CAVE rules). Reads cave.js's state and its events; never changes the rest of it.
import { FOOT, pirateLook, lyingFlat } from './foot-art.js';
import { RELIC_ART } from './menu-art.js';
import { ARMS, EFFECTS, PICKUPS } from './sea-art.js';
import { PALETTES, LEGEND } from '../art/palettes.js';
import { sightPx } from './cave.js';
import { createSpriteBank } from './sprites.js';
import { createHurt, createBars, barWide } from './hurt.js';
import { MOTION, tumble, wantsCalm } from './motion.js';
import { middle, WATER } from '../engine/walk.js';
import { DOOR } from '../engine/cavepuzzle.js';
import { cartSpot } from '../engine/cavesites.js';
import { WALL, CRACK } from '../engine/cavegen.js';
import { weaponOf, trapNow, throwLines } from '../engine/cave.js';

const THINGS = () => ({ rock: [FOOT.caveRock, 0], crate: [FOOT.caveCrate, 1], pot: [FOOT.cavePot, 2], ore: [FOOT.caveOre, 0], gem: [FOOT.caveGem, 0], crack: [null, 0] }); // and which shard
const DROPS = () => ({ gold: FOOT.coins, pack: PICKUPS.healthPack, meat: FOOT.meat, powder: FOOT.powder, bread: FOOT.bread, ore: FOOT.ore, gem: FOOT.gem, bomb: FOOT.bomb, gift: FOOT.caveChest }); // asked for when drawn: the pictures come later
const TAU = Math.PI * 2, SWING = 12; // ticks the sword takes to sweep past
const color = c => PALETTES.sunny.colors[LEGEND[c]];

// How far above its feet a foe's warning mark stands: clear of its picture, however tall that is (LOOK-14).
export const warnHigh = (data, kind) => Math.max(data.cave.foes[kind].boss ? 48 : 28, FOOT[kind].anchor[1] + 10);

export function createCaveRenderer(view, data, getWho = () => '') { // getWho: the captain chosen
  const bank = createSpriteBank(), hz = data.sim.tickHz, b = view.b, SIGNS = data.cave.puzzle.signs;
  const foeHurt = createHurt(), foeBars = createBars(data.hud.foeBars);
  let fx = [], time = 0, shake = 0, calm = false, dustAt = 0;
  const dice = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); }; // looks only

  function events(s) {
    for (const e of s.ev) {
      const add = (k, sec, more) => fx.push({ k, x: e.x, y: e.y, at: time, sec, ...more });
      if (e.k === 'arrive') { fx = []; shake = 0; foeHurt.clear(); foeBars.clear(); calm = wantsCalm(); }
      else if (e.k === 'swing') add('slash', 0.15, { face: e.face });
      else if (e.k === 'spark' || e.k === 'chip') add('hit', 0.2);
      else if (e.k === 'spent') add('dust', MOTION.dustSec); // SND-1: a shot that hit nothing falls to the floor
      else if (e.k === 'blast') add('blast', 0.28);
      else if (e.k === 'burst') for (let i = 0; i < 12; i++) fx.push({ k: 'puff', x: e.x + Math.cos(i * TAU / 12) * e.r * 0.8, y: e.y + Math.sin(i * TAU / 12) * e.r * 0.8, at: time, sec: 0.35 });
      else if (e.k === 'bossBeaten') for (let i = 0; i < 9; i++) fx.push({ k: 'blast', x: e.x + (dice(i) - 0.5) * 44, y: e.y + (dice(i + 9) - 0.5) * 44, at: time + i * 0.08, sec: 0.28 });
      else if (e.k === 'beaten' || e.k === 'way' || e.k === 'fire' || e.k === 'secret' || e.k === 'gone' || e.k === 'relic' || e.k === 'vault' || e.k === 'sunk' || e.k === 'home') add('smoke', 0.4);
      if (e.k === 'beaten' && FOOT[e.kind]) add('tumble', MOTION.tumbleSec, { kind: e.kind, dx: e.x - s.me.x, dy: e.y - s.me.y }); // ANIM-7
      if (e.k === 'chest') for (let i = 0; i < 12; i++) { const a = -Math.PI / 2 + (dice(i) - 0.5) * 2.2, v = 50 + dice(i + 5) * 40; add('fleck', 0.55, { vx: Math.cos(a) * v, vy: Math.sin(a) * v }); }
      if (e.k === 'ouch' || e.k === 'blast') shake = Math.max(shake, 0.15); else if (e.k === 'bossBeaten') shake = 0.5;
      if (e.k === 'smash') for (let i = 0; i < 7; i++) { const a = dice(e.x + e.y * 3 + i) * 6.28, v = 25 + dice(i + e.x) * 35; add('shard', 0.4, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, n: THINGS()[e.kind][1] }); }
    }
    s.ev.length = 0;
    fx = fx.filter(f => time - f.at < f.sec);
    if (fx.length > 80) fx = fx.slice(-80);
  }

  // How a foe that isn't a slime stands: [frame, how far off the floor].
  function pose(f, sec) {
    if (data.cave.foes[f.kind].boss) return [!f.awake ? 5 : f.phase === 'warn' ? (f.move === 'charge' ? 3 : 2) : f.phase === 'charge' ? 3 : f.phase === 'dazed' ? 4 : Math.floor(sec * 5) % 2, 0];
    const go = f.awake && f.phase === 'go', step = n => (go ? Math.floor(sec * n) % 2 : 0), ready = f.phase === 'warn';
    if (f.kind === 'bat') return [f.awake ? Math.floor(sec * 10 + f.id) % 2 : 2, f.awake ? 9 + Math.sin(sec * 6 + f.id) * 2 : 0];
    if (f.kind === 'ghost') return [Math.floor(sec * 3 + f.id) % 2, 3 + Math.sin(sec * 3 + f.id) * 1.5];
    if (f.kind === 'puffcap') return [ready ? 1 : 0, 0];
    if (f.kind === 'golem') return [ready ? 2 : step(4), 0];
    if (f.kind === 'mimic') return [!f.awake ? (sec + f.id * 0.7) % 3.2 < 0.35 ? 1 : 0 : ready || f.phase === 'strike' ? 3 : 2 + step(8), f.awake && go && step(8) ? 2 : 0]; // CAVE-33: it peeps out now and then
    if (f.kind === 'monkey') { const n = f.awake ? 1 + Math.floor(sec * 10) % 2 : 0; return [f.runs && f.loot ? n + 2 : n, n === 2 ? 2 : 0]; } // CAVE-34
    if (f.kind === 'caveCrab') return [step(9), 0];
    if (f.kind === 'snake') return [ready ? 2 : f.phase === 'strike' ? 3 : f.awake ? Math.floor(sec * 6) % 2 : 0, 0];
    return [ready ? 2 : f.awake ? Math.floor(sec * 5) % 2 : 0, 0]; // the skeleton
  }

  // CAVE-42: which piece of rail lies on the i-th tile: along, down, or a bend open to two sides.
  function railOf(rails, i, w) {
    const to = [rails[i - 1], rails[i + 1]].filter(t => t !== undefined).map(t => t - rails[i]), has = n => to.includes(n);
    return !has(w) && !has(-w) ? 0 : !has(1) && !has(-1) ? 1 : has(1) ? (has(-w) ? 2 : 4) : has(-w) ? 3 : 5;
  }
  return function draw(s, dt) {
    time += dt;
    events(s);
    const { map, me } = s, look = s.site === 'wreck' ? 'hull' : s.is.band.look, px = map.px, dark = sightPx(data, s.special);
    const [mx, my] = view.centred(me.x, me.y), shook = !calm && shake > 0 ? MOTION.shakePx : 0, sec = s.tick / hz;
    const cx = mx + Math.round(Math.sin(time * 90) * shook), cy = my + Math.round(Math.cos(time * 70) * shook);
    shake = Math.max(0, shake - dt);
    if (me.moving && time - dustAt > MOTION.dustGapSec) { dustAt = time; fx.push({ k: 'dust', x: me.x, y: me.y + 4, at: time, sec: MOTION.dustSec }); }
    const put = (spr, frame, x, y, flip = false, white = false) => bank.draw(b, spr, spr.frames[frame], x - cx, y - cy, flip, white);
    const floor = FOOT[`${look}Floor`], face = FOOT[`${look}Face`], top = FOOT[`${look}Top`];
    const wall = (tx, ty) => tx < 0 || ty < 0 || tx >= map.w || ty >= map.h || [WALL, CRACK, DOOR].includes(map.block[ty * map.w + tx]);
    for (let ty = Math.floor(cy / px); ty * px < cy + view.h; ty++) for (let tx = Math.floor(cx / px); tx * px < cx + view.w; tx++) {
      if (tx >= 0 && ty >= 0 && tx < map.w && ty < map.h && map.block[ty * map.w + tx] === WATER) { // CAVE-41
        put(FOOT.caveWater, Math.floor(time * 2 + tx * 0.7 + ty * 1.3) % 4, tx * px, ty * px);
        if (map.block[(ty - 1) * map.w + tx] !== WATER) put(FOOT.caveShore, 0, tx * px, ty * px);
        continue;
      }
      const roll = dice(tx * 31 + ty * 57 + s.level * 7), isWall = wall(tx, ty), isFace = isWall && !wall(tx, ty + 1);
      const spr = !isWall ? floor : isFace ? face : top;
      put(spr, isWall ? (roll < 0.75 ? 0 : 1) : roll < 0.5 ? 0 : roll < 0.75 ? 1 : roll < 0.94 ? 2 : 3, tx * px, ty * px);
      if (!dark && isFace && roll > 0.45 && roll < 0.55) put(FOOT.torch, Math.floor(time * 7 + tx) % 3, tx * px + 8, ty * px + 7);
      if (isWall && map.block[ty * map.w + tx] === CRACK) put(FOOT.crack, 0, tx * px + (s.secret && s.tick - s.secret.hitAt < 6 ? s.tick % 2 : 0), ty * px); // CAVE-26
      if (isWall && map.block[ty * map.w + tx] === DOOR) put(FOOT.vaultDoor, 0, tx * px, ty * px); // CAVE-39
      if (!isWall && wall(tx, ty - 1)) { b.fillStyle = 'rgba(31, 18, 32, 0.3)'; b.fillRect(tx * px - cx, ty * px - cy, px, 3); } // the wall's shadow
    }
    const at = t => middle(map, t);
    if (s.cart) s.cart.rails.forEach((t, i) => put(FOOT.rails, railOf(s.cart.rails, i, map.w), ...at(t)));
    if (s.raft) put(FOOT.raft, 0, s.raft.x, s.raft.y + 3 + Math.sin(sec * 2) * 0.8);
    for (const o of s.traps) put(FOOT.spikes, { down: 0, warn: 1, up: 2 }[trapNow(s, o)], ...at(o.t)); // CAVE-25
    if (s.puzzle) for (const o of s.puzzle.stones) put(FOOT.plate, o.filled ? 1 : 0, ...at(o.plate));
    put(FOOT.ladderUp, 0, ...at(s.up));
    if (s.arm0) { const W = weaponOf(s, s.arm0.kind), [x, y] = at(s.arm0.t); put(FOOT[W.art], 7, x - 6, y + 6); if (sec % 1.6 < 0.3) put(EFFECTS.hit, 0, x + 3, y - 5); } // CAVE-24: it glints
    if (s.way) put(s.way.falls ? FOOT.hole : FOOT.hatch, 0, ...at(s.way.t));
    // What a snake or a skeleton is about to do, on the floor (CAVE-9).
    b.save(); b.translate(-cx, -cy); b.strokeStyle = color('q'); b.globalAlpha = 0.45;
    for (const f of s.foes) if (f.phase === 'warn') {
      const F = data.cave.foes[f.kind];
      if (F.boss && f.move === 'charge') { b.lineWidth = f.r * 2; b.beginPath(); b.moveTo(f.x, f.y); b.lineTo(f.x + f.dx * F.charge.speedPxPerSec * F.charge.sec, f.y + f.dy * F.charge.speedPxPerSec * F.charge.sec); b.stroke(); continue; }
      if (F.boss && f.move === 'throws' && F.throws.spreadDeg === 360) { b.lineWidth = 5; b.globalAlpha = 0.35; for (const a of throwLines(f, F)) { b.beginPath(); b.moveTo(f.x + Math.cos(a) * f.r, f.y + Math.sin(a) * f.r); b.lineTo(f.x + Math.cos(a) * F.throws.rangePx * 1.2, f.y + Math.sin(a) * F.throws.rangePx * 1.2); b.stroke(); } b.globalAlpha = 0.45; continue; } // CAVE-30: stand between the lines
      if (F.boss && f.move === 'throws') { const a = Math.atan2(f.dy, f.dx), h = F.throws.spreadDeg * Math.PI / 360; b.fillStyle = color('q'); b.globalAlpha = 0.25; b.beginPath(); b.moveTo(f.x, f.y); b.arc(f.x, f.y, F.throws.rangePx * 1.5, a - h, a + h); b.fill(); b.globalAlpha = 0.45; continue; }
      const ring = F.burst || F.slam;
      if (ring) { b.lineWidth = 2; b.beginPath(); b.arc(f.x, f.y, ring.radiusPx, 0, TAU); b.stroke(); b.fillStyle = color('q'); b.globalAlpha = 0.18; b.fill(); b.globalAlpha = 0.45; continue; }
      const far = F.strike ? F.strike.speedPxPerSec * F.strike.sec : F.throws.rangePx * 1.5;
      b.lineWidth = F.strike ? 10 : 5; b.beginPath(); b.moveTo(f.x, f.y); b.lineTo(f.x + f.dx * far, f.y + f.dy * far); b.stroke();
    }
    for (const o of s.lit) { b.lineWidth = 2; b.strokeStyle = color('S'); b.globalAlpha = 0.5; b.beginPath(); b.arc(o.x, o.y, o.blast, 0, TAU); b.stroke(); } // CAVE-28
    b.restore();
    for (const o of s.flames) put(FOOT[o.look || 'flame'], Math.floor(time * 8 + o.x) % 3, o.x, o.y);
    const shadow = (x, y, r) => { b.fillStyle = 'rgba(31, 18, 32, 0.3)'; b.fillRect(Math.round(x - cx) - r, Math.round(y - cy) - 1, r * 2, 3); };

    for (const f of fx) if (f.k === 'dust') { const k = (time - f.at) / f.sec; b.fillStyle = color('E'); b.globalAlpha = 0.6 * (1 - k); for (const side of [-1, 1]) b.fillRect(Math.round(f.x - cx + side * (2 + 3 * k)), Math.round(f.y - cy - 2 * k), 2, 1); b.globalAlpha = 1; }

    // Everything that stands, from the back to the front.
    const all = s.things.map(o => { const [x, y] = at(o.t); return { y, draw: () => put(THINGS()[o.kind][0], 0, x + (s.tick - o.hitAt < 6 ? (s.tick % 2 ? 1 : -1) : 0), y) }; });
    if (s.chest.t >= 0) { const [x, y] = at(s.chest.t); all.push({ y, draw: () => put(FOOT.caveChest, s.chest.open ? 1 : 0, x, y) }); }
    if (s.spot) { const [x, y] = at(s.spot.t), lit = s.spot.kind === 'shrine' ? (s.deal ? 0 : 1) : Math.floor(sec * 1.5) % 2; all.push({ y: y - 3, draw: () => { shadow(x, y + 5, 7); put(FOOT[s.spot.kind], lit, x, y + 5); } }); } // CAVE-31, CAVE-32
    if (s.puzzle) { // CAVE-39
      const P = s.puzzle, [dx, dy] = at(P.door.t);
      P.order.forEach((sign, i) => { if (!P.open) all.push({ y: dy, draw: () => put(FOOT.signs, SIGNS.indexOf(sign) * 2 + (i < P.pulled ? 1 : 0), dx + (i - 1) * 8, dy - 12) }); });
      for (const o of P.levers) { const [x, y] = at(o.t); all.push({ y: y + 2, draw: () => put(FOOT.lever, SIGNS.indexOf(o.sign) * 2 + (o.down ? 1 : 0), x, y + 5) }); }
      for (const o of P.stones) if (!o.down) { const [x1, y1] = at(o.t), [x0, y0] = at(o.from), k = Math.min(1, (s.tick - o.at) / 8); all.push({ y: y0 + (y1 - y0) * k, draw: () => put(FOOT.pushStone, 0, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k) }); }
    }
    if (s.cart) { const [x, y] = cartSpot(s), i = Math.floor(s.cart.at), [r0, r1] = [s.cart.rails[Math.max(0, i - (i ? 1 : 0))], s.cart.rails[i ? i : 1]]; all.push({ y: y + 0.5, draw: () => put(FOOT.cart, Math.abs(r1 - r0) > 1 ? 1 : 0, x, y + 3 + (s.aboard === 'cart' ? s.tick % 4 < 2 ? 1 : 0 : 0)) }); } // CAVE-42: in front of whoever rides
    if (s.relic) { const [x, y] = at(s.relic.t), up = 9 + Math.sin(sec * 3) * 2; all.push({ y, draw: () => { shadow(x, y + 4, 6); put(RELIC_ART[s.relic.id], 0, x - 8, y - up); if (sec % 1.2 < 0.3) put(EFFECTS.hit, 0, x + 5, y - up + 3); } }); } // CAVE-36
    for (const o of s.drops) all.push({ y: o.y, draw: () => put(DROPS()[o.kind], 0, o.x, o.y - Math.abs(Math.sin((sec + o.x) * 3)) * 2) });
    for (const o of s.lit) all.push({ y: o.y, draw: () => put(FOOT.bomb, 1 + Math.floor(o.left / 5) % 2, o.x, o.y, false, o.left < 15 && o.left % 6 < 3) });
    for (const f of s.foes) all.push({ y: f.y, draw: () => {
      const slimy = f.kind === 'slime' || f.kind === 'slimelet' || f.kind === 'fireSlime', hop = slimy && f.phase === 'go' && f.awake ? Math.sin(Math.PI * Math.min(1, f.left / Math.round(data.cave.foes[f.kind].goSec * hz))) : 0;
      const [frame, up] = slimy ? [hop > 0.3 ? 2 : f.phase === 'rest' && f.left < 9 ? 1 : 0, hop * 7] : pose(f, sec);
      if (f.kind !== 'mimic' || f.awake) shadow(f.x, f.y + 2, f.r); // CAVE-33: a real chest has none
      put(FOOT[f.kind], frame, f.x, f.y + 2 - up, f.face < 0, s.tick - f.hitAt < 5);
    } });
    const [spr, flip] = pirateLook(s.tick - me.swingAt < 12 ? me.swingFace : me.face, getWho());
    const hurt = s.tick - me.hurtAt, blink = me.hurtAt > s.levelAt && hurt < data.cave.safeSec * hz;
    // The sword in the hand (CAVE-15): it rests pointing ahead and up, and follows the swing round.
    const since = s.tick - me.swingAt, swinging = since < SWING, W = weaponOf(s), pike = W.kind === 'pike', blade = FOOT[W.art];
    const eighth = a => ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8, ahead = pirateLook(s.tick - me.swingAt < 12 ? me.swingFace : me.face)[0], north = ahead === FOOT.pirateNorth, east = ahead === FOOT.pirateEast;
    const aim = swinging ? me.swingFace + (pike ? 0 : (since / SWING - 0.5) * W.arcDeg * Math.PI / 180) : 0, out = pike ? 6 + Math.sin(since / SWING * Math.PI) * 11 : 7; // a pike is thrust
    const side = east ? (flip ? -1 : 1) : north ? 1 : -1, bob = me.moving && !swinging ? Math.floor(sec * 8) % 2 : 0;
    const sword = () => (swinging ? put(blade, eighth(aim), me.x + Math.cos(aim) * out, me.y - 3 + Math.sin(aim) * (out - 1)) : put(blade, side > 0 ? 7 : 5, me.x + side * (east ? 5 : 7), me.y - 3 + bob));
    all.push({ y: me.y, draw: () => {
      shadow(me.x, me.y + 4, 6);
      const seen = s.ending !== 'dead' && (!blink || Math.floor(hurt / 4) % 2 === 0), behind = swinging ? Math.sin(aim) < -0.3 : north;
      if (seen && behind) sword();
      if (s.ending === 'dead') put(lyingFlat(getWho()), 0, me.x, me.y);
      else if (!blink || Math.floor(hurt / 4) % 2 === 0) put(spr, me.moving ? Math.floor(sec * 8) % 4 : 0, me.x, me.y + 4, flip, blink && hurt < 5);
      if (seen && !behind) sword();
    } });
    { const o = s.bird; all.push({ y: o.y + 6, draw: () => { shadow(o.x, o.y + 4, 3); put(ARMS.parrot, Math.floor(sec * 12) % ARMS.parrot.frames.length, o.x, o.y - 13 + Math.sin(sec * 5) * 1.5, o.face < 0); } }); } // CAVE-35
    all.sort((a, z) => a.y - z.y);
    for (const o of all) o.draw();

    for (const o of s.balls) if (o.mine) put(o.blast ? ARMS.powderKeg : s.gun === 'swivel' ? ARMS.swivelBall : ARMS.grapePellet, 0, o.x, o.y - 4 - (o.blast ? 6 : 0));
    for (const f of fx) {
      if (time < f.at) continue;
      const t = time - f.at, k = t / f.sec, n = spr => Math.min(spr.frames.length - 1, Math.floor(k * spr.frames.length));
      if (f.k === 'dust' || (f.k === 'slash' && pike)) continue;
      if (f.k === 'slash') {
        const sweep = FOOT[W.sweep], c = bank.get(sweep.frames[n(sweep)]);
        b.save(); b.imageSmoothingEnabled = false; b.translate(Math.round(me.x - cx), Math.round(me.y - cy) - 3); b.rotate(Math.round(f.face / (Math.PI / 4)) * Math.PI / 4); b.drawImage(c, -c.width / 2, -c.height / 2); b.restore();
      } else if (f.k === 'tumble') { const [ax, ay, up] = tumble(t, f.dx, f.dy); put(FOOT[f.kind], 0, f.x + ax, f.y + 2 + ay - up, f.dx > 0, Math.floor(t * 20) % 2 === 0); }
      else if (f.k === 'fleck') { b.fillStyle = color(Math.floor(t * 14) % 2 ? 'Y' : 'E'); b.fillRect(Math.round(f.x - cx + f.vx * t), Math.round(f.y - cy + f.vy * t + 140 * t * t), 2, 2); }
      else if (f.k === 'shard') put(FOOT.shard, f.n, f.x + f.vx * t, f.y + f.vy * t + 160 * t * t);
      else { const spr = f.k === 'blast' ? ARMS.kegBlast34 : f.k === 'hit' ? EFFECTS.hit : EFFECTS.smoke; put(spr, n(spr), f.x, f.y - 3); }
    }
    if (dark) view.dark(me.x - cx, me.y - cy, ...dark, 0.95); else view.dark(me.x - cx, me.y - cy, 75, 190, 0.6);
    // Seen even in the dark: what is about to hit you.
    if (dark) for (const o of s.traps) { const now = trapNow(s, o), [x, y] = at(o.t); if (now !== 'down' && Math.hypot(x - me.x, y - me.y) < 120) put(FOOT.spikes, now === 'up' ? 2 : 1, x, y); }
    for (const o of s.balls) if (!o.mine) put(FOOT[o.look || 'bone'], Math.floor(time * 10) % 2, o.x, o.y);
    for (const f of s.foes) if (f.phase === 'warn') { b.fillStyle = color('q'); const x = Math.round(f.x - cx) - 1, y = Math.round(f.y - cy) - warnHigh(data, f.kind); b.fillStyle = color('O'); b.fillRect(x - 1, y - 1, 4, 10); b.fillStyle = color('q'); b.fillRect(x, y, 2, 5); b.fillRect(x, y + 6, 2, 2); }
    // CAVE-43: a small health bar over a foe that a hit didn't finish. A boss has its own at the top.
    for (const f of s.foes) {
      const left = foeHurt.share(f.id, f.hp);
      if (left >= 1 || data.cave.foes[f.kind].boss) continue;
      const w = barWide(f.r), x = Math.round(f.x - cx - w / 2), y = Math.round(f.y - cy) - FOOT[f.kind].anchor[1] - (f.kind === 'bat' || f.kind === 'ghost' ? Math.round(pose(f, sec)[1]) : 0) - 2;
      foeBars.add(f.id, x, y, w, left);
    }
    foeHurt.done(); foeBars.draw(b, dt, color('O'), color('q'));
    view.show();
  };
}
