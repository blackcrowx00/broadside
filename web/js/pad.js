// The floating thumb pad (MOVE-3 to MOVE-6). Pure state and maths, so Node
// tests it; input.js feeds it pointer events.
//
// Put a thumb down anywhere (except on the pause button) and the pad's centre
// appears right there; dragged past its rim, it follows the thumb. Only the
// first touch steers; lifting it removes the pad.

// MOVE-4: strength 0 inside the dead zone, 1 from fullPx out, linear between.
export function padOutput(dx, dy, cfg) {
  const d = Math.hypot(dx, dy);
  if (!(d > cfg.deadZonePx)) return { mx: 0, my: 0 }; // also catches NaN
  const strength = Math.min(1, (d - cfg.deadZonePx) / (cfg.fullPx - cfg.deadZonePx));
  return { mx: (dx / d) * strength, my: (dy / d) * strength };
}

export function createPad(cfg) {
  return { cfg, active: false, id: null, cx: 0, cy: 0, kx: 0, ky: 0 };
}

// Returns true when this touch started the pad.
export function padDown(pad, id, x, y, onPauseButton) {
  if (onPauseButton) return false; // MOVE-6
  if (pad.active) return false;    // MOVE-5: only the first touch steers
  pad.active = true; pad.id = id;
  pad.cx = pad.kx = x; pad.cy = pad.ky = y; // MOVE-3
  return true;
}

export function padMove(pad, id, x, y) {
  if (!pad.active || id !== pad.id) return;
  pad.kx = x; pad.ky = y;
  // MOVE-3: past the rim the pad follows the thumb, so turning back works at once.
  const dx = x - pad.cx, dy = y - pad.cy, d = Math.hypot(dx, dy), rim = pad.cfg.fullPx;
  if (d > rim) { pad.cx = x - dx / d * rim; pad.cy = y - dy / d * rim; }
}

export function padUp(pad, id) {
  if (!pad.active || id !== pad.id) return;
  pad.active = false; pad.id = null;
}

export function padVector(pad) {
  if (!pad.active) return { mx: 0, my: 0 };
  return padOutput(pad.kx - pad.cx, pad.ky - pad.cy, pad.cfg);
}

// Where to draw the knob: it stops at the full-speed rim.
export function knobPosition(pad) {
  const dx = pad.kx - pad.cx, dy = pad.ky - pad.cy, d = Math.hypot(dx, dy), rim = pad.cfg.fullPx;
  const k = d > rim ? rim / d : 1;
  return [pad.cx + dx * k, pad.cy + dy * k];
}
