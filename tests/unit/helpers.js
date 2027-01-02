// Shared test helpers: a run with waves off, so a test places its own foes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { DATA } from '../../web/data/index.js';
import { createRun, step, legSec } from '../../web/engine/sim.js';

export const IDLE = { mx: 0, my: 0 };

// A copy of the game data, changed by `patch(data)` if given.
export function data(patch) {
  const d = structuredClone(DATA);
  if (patch) patch(d);
  return d;
}

// A run for unit tests: waves off unless opts.waves is true, and on open sea (no TERR
// rules) unless `patch` turns terrain on, and with no whirlpool, Bounty Captain or wild seas unless it
// turns them on: they have their own tests (terrain.test.js, whirl.test.js, bounty.test.js, hazards.test.js).
export function run(patch, opts = {}) {
  return createRun(data(d => { d.terrain.enabled = false; d.whirl.enabled = false; d.bounty.enabled = false; d.hazards.enabled = false; if (patch) patch(d); }), { seed: 1, waves: false, ...opts });
}

export function ticks(s, n, input = IDLE) {
  for (let i = 0; i < n; i++) step(s, typeof input === 'function' ? input(s, i) : input);
}

// Index of the live foe with this uid, or -1.
export function foeIndex(s, uid) {
  for (let i = 0; i < s.foes.n; i++) if (s.foes.uid[i] === uid) return i;
  return -1;
}

// Count the events of one type left in the event pool since the last drain.
export function countEvents(s, type) {
  let n = 0;
  for (let i = 0; i < s.ev.n; i++) if (s.ev.type[i] === type) n++;
  return n;
}

export const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

// Take a run (waves off, unsinkable) from the sea to its port: the leg's end, then the buoy.
export function sailToPort(s) {
  s.legTick = Math.round(legSec(s.data, s.leg) * s.data.sim.tickHz) - 1;
  step(s, IDLE);
  s.ship.x = s.storm.bx; s.ship.y = s.storm.by;
  step(s, IDLE);
}

// A picture of the game as its dots: { w, h, px: red, green, blue and how solid, four numbers a dot }. `file`: from the repo's root.
export function readPng(file) {
  const png = readFileSync(new URL(`../../${file}`, import.meta.url)), w = png.readUInt32BE(16), h = png.readUInt32BE(20), parts = []; assert.deepEqual([...png.subarray(24, 26)], [8, 6], `${file}: 8 bits for each of the four`);
  for (let at = 8; at < png.length; at += 12 + png.readUInt32BE(at)) if (png.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(png.subarray(at + 8, at + 8 + png.readUInt32BE(at)));
  const raw = inflateSync(Buffer.concat(parts)), row = w * 4, px = Buffer.alloc(row * h);
  for (let y = 0; y < h; y++) { const how = raw[y * (row + 1)]; for (let i = 0; i < row; i++) { // each line is written as what differs from its neighbours
    const at = y * row + i, a = i > 3 ? px[at - 4] : 0, b = y ? px[at - row] : 0, c = i > 3 && y ? px[at - row - 4] : 0, d = [Math.abs(b - c), Math.abs(a - c), Math.abs(a + b - 2 * c)];
    px[at] = raw[y * (row + 1) + 1 + i] + [0, a, b, (a + b) >> 1, d[0] <= d[1] && d[0] <= d[2] ? a : d[1] <= d[2] ? b : c][how];
  } }
  return { w, h, px };
}
