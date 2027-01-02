// A run put away and taken up again (MID rules). Pure. packRun turns the whole run into plain JSON and
// unpackRun makes the same run of it, so it plays on exactly as it would have (a test compares them).
//
// The run is a graph: some objects are reached by two ways and must stay one. Every object gets a number;
// what never changes (the game data and the foes' definitions) is only named by its path, not written.
import { createRun } from './sim.js';

const TYPED = { Float64Array, Float32Array, Int32Array, Uint32Array, Uint8Array, Uint16Array, Int8Array };
const LEAVE = new Set(['data', 'defs', 'types', 'typeIndex', 'grid']); // made again by createRun
const roots = s => ({ data: s.data, defs: s.defs, types: s.types, typeIndex: s.typeIndex });
function paths(s) {
  const at = new Map(), walk = (o, path) => {
    if (!o || typeof o !== 'object' || at.has(o)) return;
    at.set(o, path);
    for (const k of Object.keys(o)) walk(o[k], [...path, k]);
  };
  walk(roots(s), []);
  return at;
}
// Bytes as text, with each run of zeros as its length: most of a pool is empty.
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function bytesOut(a) {
  const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), out = [];
  for (let i = 0; i < b.length;) {
    let z = i; while (z < b.length && b[z] === 0) z++;
    let e = z, zeros = 0; while (e < b.length && zeros < 8) { zeros = b[e] === 0 ? zeros + 1 : 0; e++; }
    if (zeros >= 8) e -= zeros;
    let t = ''; for (let k = z; k < e; k += 3) { const v = (b[k] << 16) | ((k + 1 < e ? b[k + 1] : 0) << 8) | (k + 2 < e ? b[k + 2] : 0); t += A[v >> 18] + A[(v >> 12) & 63] + A[(v >> 6) & 63] + A[v & 63]; }
    out.push(z - i, e - z, t); i = e;
  }
  return out;
}
function bytesIn(list, a) {
  const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let i = 0;
  for (let k = 0; k < list.length; k += 3) {
    i += list[k]; const n = list[k + 1], t = list[k + 2];
    if (i + n > b.length || t.length < Math.ceil(n / 3) * 4) throw new Error('a damaged run');
    for (let j = 0, p = 0; j < n; j += 3, p += 4) { const v = (A.indexOf(t[p]) << 18) | (A.indexOf(t[p + 1]) << 12) | (A.indexOf(t[p + 2]) << 6) | A.indexOf(t[p + 3]); b[i + j] = v >> 16; if (j + 1 < n) b[i + j + 1] = v >> 8; if (j + 2 < n) b[i + j + 2] = v; }
    i += n;
  }
}
const odd = v => (Number.isNaN(v) ? 'NaN' : v === Infinity ? 'Inf' : v === -Infinity ? '-Inf' : Object.is(v, -0) ? '-0' : null);
const ODD = { NaN, Inf: Infinity, '-Inf': -Infinity, '-0': -0 };

// What a value looks like when written: a plain value as it is; { n: 5 } object 5 of the list; { p: path }
// a piece of the game data; { x: 'Inf' } a number JSON can't hold; { u: 1 } undefined.
export function packRun(s) {
  const fixed = paths(s), ids = new Map(), list = [];
  const put = (v, where) => {
    if (v === undefined) return { u: 1 };
    if (typeof v === 'number') { const o = odd(v); return o ? { x: o } : v; }
    if (typeof v === 'function' || typeof v === 'symbol' || typeof v === 'bigint') throw new Error(`can't be put away: ${where}`);
    if (v === null || typeof v !== 'object') return v;
    if (fixed.has(v)) return { p: fixed.get(v) };
    if (ids.has(v)) return { n: ids.get(v) };
    const n = list.length; ids.set(v, n); list.push(null);
    const kind = v.constructor && v.constructor.name;
    if (Array.isArray(v)) list[n] = { a: v.map((x, k) => put(x, `${where}.${k}`)) };
    else if (TYPED[kind]) list[n] = { t: kind, l: v.length, b: bytesOut(v) };
    else if (v instanceof Set) list[n] = { s: [...v].map(x => put(x, where)) };
    else if (v instanceof Map) list[n] = { m: [...v].map(([k, x]) => [put(k, where), put(x, `${where}.${k}`)]) };
    else if (kind === 'Object' || !kind) list[n] = { o: Object.fromEntries(Object.entries(v).filter(([k]) => n !== 0 || !LEAVE.has(k)).map(([k, x]) => [k, put(x, `${where}.${k}`)])) };
    else throw new Error(`can't be put away: ${where} (${kind})`);
    return { n };
  };
  put(s, 'run');
  return { storm: s.stormLevel, ...(s.openSea ? { sea: 1, strength: s.strength } : {}), list };
}

export function unpackRun(data, packed) {
  const base = createRun(data, { storm: packed.storm, openSea: !!packed.sea, strength: packed.strength, waves: false }), top = roots(base), made = [];
  const get = v => {
    if (v === null || typeof v !== 'object') return v;
    if ('u' in v) return undefined;
    if ('x' in v) return ODD[v.x];
    if ('p' in v) return v.p.reduce((o, k) => { if (!Object.hasOwn(o, k)) throw new Error('a damaged run'); return o[k]; }, top);
    return make(v.n);
  };
  const make = n => {
    if (n in made) return made[n];
    const w = packed.list[n]; if (!w) throw new Error('a damaged run');
    if (w.a) { const a = made[n] = []; for (const x of w.a) a.push(get(x)); return a; }
    if (w.t) { if (!TYPED[w.t] || !(w.l >= 0 && w.l < 1e6)) throw new Error('a damaged run'); const a = made[n] = new TYPED[w.t](w.l); bytesIn(w.b, a); return a; }
    if (w.s) { const a = made[n] = new Set(); for (const x of w.s) a.add(get(x)); return a; }
    if (w.m) { const a = made[n] = new Map(); for (const [k, x] of w.m) a.set(get(k), get(x)); return a; }
    const o = made[n] = n === 0 ? base : {};
    if (n === 0) for (const k of Object.keys(o)) if (!LEAVE.has(k)) delete o[k];
    for (const [k, x] of Object.entries(w.o)) o[k] = get(x);
    return o;
  };
  return make(0);
}
