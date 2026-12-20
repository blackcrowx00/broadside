// Drawing maths (pure, tested in Node).

// The biggest whole-number scale (in device pixels per game pixel) that still
// shows the whole reference view, and the game-pixel buffer that covers the
// screen at that scale. Never below 1.
export function pixelScale(cssW, cssH, dpr, refW, refH) {
  const devW = Math.max(1, Math.floor(cssW * dpr)), devH = Math.max(1, Math.floor(cssH * dpr));
  const scale = Math.max(1, Math.floor(Math.min(devW / refW, devH / refH)));
  return { scale, devW, devH, bufW: Math.ceil(devW / scale), bufH: Math.ceil(devH / scale) };
}

// The nearest of `dirs` sprite directions for an angle (radians, screen y
// down), counted clockwise from east as in art/README.md.
export function dirIndex(angle, dirs) {
  const step = (2 * Math.PI) / dirs;
  return ((Math.round(angle / step) % dirs) + dirs) % dirs;
}
