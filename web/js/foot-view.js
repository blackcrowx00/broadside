// Drawing on land: a small buffer of game pixels that follows the pirate, copied to the screen at a
// whole-number scale like the sea's (render.js). The cave and the island draw into it.
import { pixelScale, screenOf, misfits } from './view.js';

export function createFootView(canvas, data) {
  const ctx = canvas.getContext('2d', { alpha: false }), buf = document.createElement('canvas'), b = buf.getContext('2d', { alpha: false });
  let scale = 1, w = 1, h = 1, fitted = null;
  function resize() {
    const at = screenOf(canvas), v = pixelScale(at.w, at.h, at.dpr, data.foot.viewWPx, data.foot.viewHPx);
    fitted = { ...at, devW: v.devW, devH: v.devH };
    if (canvas.width !== v.devW || canvas.height !== v.devH) { canvas.width = v.devW; canvas.height = v.devH; }
    scale = v.scale; w = v.bufW; h = v.bufH;
    if (buf.width !== w || buf.height !== h) { buf.width = w; buf.height = h; }
  }
  resize();
  // Where the view starts, so (x, y) is in the middle and the land's edge stays at the screen's.
  const along = (at, size, land) => Math.round(land <= size ? (land - size) / 2 : Math.min(Math.max(at - size / 2, 0), land - size));
  return {
    b, resize,
    fit() { if (misfits(canvas, fitted, screenOf(canvas))) resize(); }, // FULL-5: before every picture
    get w() { return w; }, get h() { return h; }, get scale() { return scale; },
    camera: (map, x, y) => [along(x, w, map.w * map.px), along(y, h, map.h * map.px)],
    // The same, but (x, y) is always in the middle, even at the land's edge: nothing you walk to is under a button.
    centred: (x, y) => [Math.round(x - w / 2), Math.round(y - h / 2)],
    // Darkness in rings round (x, y), in view pixels: none inside `near`, `most` from `far` out.
    dark(x, y, near, far, most, color = '31, 18, 32') {
      const g = b.createRadialGradient(x, y, 0, x, y, far), rings = 4;
      for (let i = 0; i <= rings; i++) {
        const at = (near + (far - near) * i / rings) / far, a = most * i / rings, b4 = most * Math.max(0, i - 1) / rings;
        g.addColorStop(Math.min(1, at), `rgba(${color}, ${i ? b4 : 0})`); g.addColorStop(Math.min(1, at), `rgba(${color}, ${a})`);
      }
      b.fillStyle = g; b.fillRect(0, 0, w, h);
    },
    show() { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(buf, 0, 0, w, h, 0, 0, w * scale, h * scale); },
  };
}

// The pirate's picture for the way it faces: [sprite, flipped].
export function pirateLook(FOOT, face) {
  const c = Math.cos(face), s = Math.sin(face);
  return Math.abs(c) >= Math.abs(s) * 0.9 ? [FOOT.pirateEast, c < 0] : [s < 0 ? FOOT.pirateNorth : FOOT.pirateSouth, false];
}
