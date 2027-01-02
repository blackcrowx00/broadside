// Drawing maths (pure, tested in Node).

// The biggest whole-number scale (in device pixels per game pixel) that still
// shows the whole reference view, and the game-pixel buffer that covers the
// screen at that scale. Never below 1.
export function pixelScale(cssW, cssH, dpr, refW, refH) {
  const devW = Math.max(1, Math.floor(cssW * dpr)), devH = Math.max(1, Math.floor(cssH * dpr));
  const scale = Math.max(1, Math.floor(Math.min(devW / refW, devH / refH)));
  return { scale, devW, devH, bufW: Math.ceil(devW / scale), bufH: Math.ceil(devH / scale) };
}

// DET-6: the zoom at sea. It starts as pixelScale does, with the whole reference view, and steps up while the picture
// drawn goes past the ring where foes come up (WAVE-1), to within half a game pixel (the camera is on whole ones). So
// on a low or narrow screen a little of the reference view is cut off, but no foe's middle ever comes up in sight; the
// front of a large foe's picture can show at the very edge as it comes.
export function seaScale(cssW, cssH, dpr, view, ringMarginPx) {
  const v = pixelScale(cssW, cssH, dpr, view.refW, view.refH), past = (dev, ref) => Math.ceil(dev / v.scale) / 2 > ref / 2 + ringMarginPx;
  while (past(v.devW, view.refW) || past(v.devH, view.refH)) v.scale++;
  return { ...v, bufW: Math.ceil(v.devW / v.scale), bufH: Math.ceil(v.devH / v.scale) };
}

// The other way round, for a place whose picture has an edge (PORT-5): the smallest whole-number scale at which the
// view fits inside the picture, so nothing past its edge is ever seen.
export function coverScale(cssW, cssH, dpr, picW, picH) {
  const devW = Math.max(1, Math.floor(cssW * dpr)), devH = Math.max(1, Math.floor(cssH * dpr));
  const scale = Math.max(1, Math.ceil(Math.max(devW / picW, devH / picH)));
  return { scale, devW, devH, bufW: Math.ceil(devW / scale), bufH: Math.ceil(devH / scale) };
}

// Where a view `size` dots long starts when `at` is in its middle (ISLE-11). `at` goes to its own whole dot first, as whoever stands there is
// drawn. Rounded together with half the view they part on every view with an odd number of dots, such as an iPhone's: the pirate shook as he walked.
export const startOf = (at, size) => Math.round(Math.round(at) - size / 2);
// The same, but the view stops at the edge of the land, and a land smaller than it lies in its middle.
export const startIn = (at, size, land) => (land <= size ? Math.round((land - size) / 2) : Math.min(Math.max(startOf(at, size), 0), land - size));

// FULL-5: what a view was last sized for: a phone can report a wrong size while the game opens and say nothing
// when it changes, and the sea, the caves and the island share one canvas. True when the view must be sized again.
export const screenOf = (canvas, w = globalThis) => ({ w: canvas.clientWidth || w.innerWidth, h: canvas.clientHeight || w.innerHeight, dpr: w.devicePixelRatio || 1 });
export const misfits = (canvas, was, now) => was.w !== now.w || was.h !== now.h || was.dpr !== now.dpr || canvas.width !== was.devW || canvas.height !== was.devH;

// The nearest of `dirs` sprite directions for an angle (radians, screen y
// down), counted clockwise from east as in art/README.md.
export function dirIndex(angle, dirs) {
  const step = (2 * Math.PI) / dirs;
  return ((Math.round(angle / step) % dirs) + dirs) % dirs;
}
