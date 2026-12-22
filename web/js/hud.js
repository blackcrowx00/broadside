// HUD maths, pure so Node tests it.

import { portArrow } from '../art/sprites/port.js';

// The drawn arrow's reach from its anchor, in game px: [left, right, top, bottom].
export const ARROW_BOX = [portArrow.anchor[0], portArrow.w - portArrow.anchor[0], portArrow.anchor[1], portArrow.h - portArrow.anchor[1]];

// BOSS-7: the words in the place of the boss's name, by its age in ticks (bossAge). `angry`
// also shows the angry mark; `kind` picks the words' colours.
export function bossWords(data, age) {
  const b = data.boss, from = sec => age >= Math.round(sec * data.sim.tickHz), angry = from(b.enrageAfterSec);
  if (from(b.squallAfterSec)) return { text: 'Storm! Losing hull!', kind: 'storm', angry };
  if (from(b.squallAfterSec - b.squallWarnSec)) return { text: 'Storm coming! Sink the fort!', kind: 'storm', angry };
  if (angry) return { text: 'ANGRY!', kind: 'angry', angry };
  if (from(b.enrageAfterSec - b.enrageWarnSec)) return { text: 'Getting angry!', kind: 'angry', angry };
  return { text: b.name, kind: '', angry };
}

// STORM-8: where the Port Buoy arrow goes. All in one unit (CSS px or game px):
// w × h is the drawn screen, (cx, cy) the screen centre (default its middle),
// (bx, by) the buoy on screen, safe = [left, right, top, bottom] safe-area insets,
// inset = hud.buoyArrowInsetPx, box = the arrow sprite's reach from its anchor
// [left, right, top, bottom] (default the drawn arrow, in game px). While the buoy
// is off screen the whole arrow sits `inset` inside the edge and the safe areas
// (measured to the sprite's outer edge, not its centre), on the line from the
// centre to the buoy, pointing at it; on screen it hides.
export function buoyArrow({ w, h, cx = w / 2, cy = h / 2, bx, by, safe = [0, 0, 0, 0], inset = 0, box = ARROW_BOX }) {
  if (bx >= 0 && bx <= w && by >= 0 && by <= h) return { show: false, x: bx, y: by, angle: 0 };
  const dx = bx - cx, dy = by - cy, angle = Math.atan2(dy, dx);
  const x0 = safe[0] + inset + box[0], x1 = w - safe[1] - inset - box[1], y0 = safe[2] + inset + box[2], y1 = h - safe[3] - inset - box[3];
  const tx = dx > 0 ? (x1 - cx) / dx : dx < 0 ? (x0 - cx) / dx : Infinity;
  const ty = dy > 0 ? (y1 - cy) / dy : dy < 0 ? (y0 - cy) / dy : Infinity;
  const t = Math.max(0, Math.min(tx, ty));
  return { show: true, x: cx + dx * t, y: cy + dy * t, angle };
}
