// Browser input: the floating thumb pad (pointer events) and the keyboard.
// The maths lives in pad.js and keys.js; this file only listens.
//
// Touches that start on a button (the pause button, menu buttons) never start
// a pad (MOVE-6). The pad is drawn on its own canvas above everything (MOVE-3).
import { createPad, padDown, padMove, padUp, padVector, knobPosition } from './pad.js';
import { keyVector, isPauseKey, KEY_DIRS } from './keys.js';

export function createInput(padCfg, { canStartPad, onPauseButton, onPauseKey, onKey }) {
  const pad = createPad(padCfg);
  const held = new Set();
  let stick = null; // the gamepad's vector (GPAD-1), set once a frame by gamepad-ui.js

  addEventListener('pointerdown', e => {
    const onButton = e.target.closest && e.target.closest('button');
    if (onButton && onButton.id === 'pausebtn') { onPauseButton(); e.preventDefault(); return; }
    if (onButton || !canStartPad()) return;
    if (padDown(pad, e.pointerId, e.clientX, e.clientY, false)) e.preventDefault();
  }, { passive: false });
  // An iPhone can take a swipe that starts at the screen's edge for "go back" and cancel the
  // touch, which stops the ship. Claiming the touch here is meant to prevent that (MOVE-12).
  addEventListener('touchstart', e => {
    if (e.cancelable && canStartPad() && !(e.target.closest && e.target.closest('button, input, textarea, a'))) e.preventDefault();
  }, { passive: false });
  addEventListener('pointermove', e => { if (e.pointerId === pad.id) { padMove(pad, e.pointerId, e.clientX, e.clientY); e.preventDefault(); } }, { passive: false });
  const lift = e => padUp(pad, e.pointerId);
  addEventListener('pointerup', lift);
  addEventListener('pointercancel', lift);

  addEventListener('keydown', e => {
    if (e.target.matches && e.target.matches('textarea, input[type=email], input[type=password]')) return; // P is a letter there
    if (isPauseKey(e.code)) { if (!e.repeat) onPauseKey(); e.preventDefault(); return; }
    if (e.target.matches && e.target.matches('input[type=range]') && e.code.startsWith('Arrow')) return; // the arrows move the stake slider
    if (KEY_DIRS[e.code]) { held.add(e.code); e.preventDefault(); return; }
    onKey && onKey(e);
  });
  addEventListener('keyup', e => held.delete(e.code));
  addEventListener('blur', () => held.clear());

  return {
    pad,
    // One steering vector per tick (MOVE-8): the pad wins while it's down.
    read() { return pad.active ? padVector(pad) : stick && (stick.mx || stick.my) ? stick : keyVector(held); },
    stick(v) { stick = v; },
    // After a screen closes: forget held keys and any thumb, so the ship stops.
    reset() { held.clear(); if (pad.active) padUp(pad, pad.id); },
  };
}

// Draws the pad on the top canvas, in CSS pixels.
export function drawPad(canvas, pad) {
  const dpr = devicePixelRatio || 1;
  const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const g = canvas.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, w, h);
  if (!pad.active) return;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const rim = pad.cfg.fullPx;
  g.globalAlpha = 0.35; g.lineWidth = 3; g.strokeStyle = '#fff3d8';
  g.beginPath(); g.arc(pad.cx, pad.cy, rim, 0, Math.PI * 2); g.stroke();
  g.globalAlpha = 0.18; g.fillStyle = '#1f1220';
  g.beginPath(); g.arc(pad.cx, pad.cy, rim, 0, Math.PI * 2); g.fill();
  const [kx, ky] = knobPosition(pad);
  g.globalAlpha = 0.7; g.fillStyle = '#fff3d8';
  g.beginPath(); g.arc(kx, ky, rim * 0.42, 0, Math.PI * 2); g.fill();
  g.globalAlpha = 1;
}
