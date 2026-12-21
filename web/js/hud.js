// HUD maths, pure so Node tests it.

// STORM-8: where the Port Buoy arrow goes. All in one unit (CSS px or game px):
// w × h is the drawn screen, (cx, cy) the screen centre (default its middle),
// (bx, by) the buoy on screen, safe = [left, right, top, bottom] safe-area insets,
// inset = hud.buoyArrowInsetPx. While the buoy is off screen the arrow sits
// `inset` inside the edge and the safe areas, on the line from the centre to the
// buoy, pointing at it; on screen it hides.
export function buoyArrow({ w, h, cx = w / 2, cy = h / 2, bx, by, safe = [0, 0, 0, 0], inset = 0 }) {
  if (bx >= 0 && bx <= w && by >= 0 && by <= h) return { show: false, x: bx, y: by, angle: 0 };
  const dx = bx - cx, dy = by - cy, angle = Math.atan2(dy, dx);
  const x0 = safe[0] + inset, x1 = w - safe[1] - inset, y0 = safe[2] + inset, y1 = h - safe[3] - inset;
  const tx = dx > 0 ? (x1 - cx) / dx : dx < 0 ? (x0 - cx) / dx : Infinity;
  const ty = dy > 0 ? (y1 - cy) / dy : dy < 0 ? (y0 - cy) / dy : Infinity;
  const t = Math.max(0, Math.min(tx, ty));
  return { show: true, x: cx + dx * t, y: cy + dy * t, angle };
}
