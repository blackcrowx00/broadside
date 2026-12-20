// Shared ship helpers: the hull's plan shape and the foam and wake around it.
import { clamp, hash } from './model.js';

// ---------- hull ----------
// plan shape: half-width at x, for a hull from xs (stern) to xb (bow)
export function hullShape({ xs = -10, xb = 10, beam = 4.6, wide = -3, sternW = 3.6 }) {
  return (x) => {
    if (x < xs || x > xb) return -1;
    if (x <= wide) { const u = (wide - x) / (wide - xs); return beam - (beam - sternW) * u * u; }
    const u = (x - wide) / (xb - wide);
    return beam * Math.pow(Math.max(0, 1 - u * u), 0.62);
  };
}

// foam where the hull meets the water, a bow wave and a V-shaped wake
export function shipFoam({ W, xs, xb, frame, wakeW, len, spread = 0.42, ring = 0.75, dense = 1 }) {
  return ({ lp, i, j }) => {
    const [x, y] = lp;
    const w = W(clamp(x, xs, xb));
    // waterline ring
    const inside = x >= xs && x <= xb;
    const dSide = inside ? Math.abs(y) - w : Infinity;
    const dBow = Math.hypot(x - xb, y);
    const dRing = Math.min(dSide, dBow);
    if (dRing < ring && dRing > -0.5) {
      if (x > xb - 6) return 'L';
      if ((Math.floor(x * 0.8 + frame * 0.7) & 1) === 0) return 'L';
    }
    // bow wave peeling off the sides
    if (x > xb - 5 && x < xb + 1.5) {
      const ww = w + 0.9 + (xb - x) * 0.1;
      if (Math.abs(Math.abs(y) - ww) < 0.45 && x < xb - 1) return 'L';
    }
    // wake behind the stern
    const back = xs - x;
    if (back > 0 && back < len) {
      const edge = wakeW + back * spread;
      const k = Math.abs(Math.abs(y) - edge);
      const dash = ((back * 0.55 + frame * 0.6) % 2 + 2) % 2;
      if (k < 0.5 && dash < 1.25 * dense) return back < len * 0.55 ? 'L' : 'a';
      if (Math.abs(y) < wakeW * 0.6 && back < 3.5 && hash(Math.floor(x * 1.3), Math.floor(y * 1.3), frame) < 0.35) return 'a';
    }
    return null;
  };
}

