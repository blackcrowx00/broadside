// A plugged-in or Bluetooth gamepad (GPAD rules), kept pure so Node tests it: what the stick and buttons say, and
// which button of a screen comes next. gamepad-ui.js reads the browser's gamepads and does the pressing.
// The numbers are the browser's "standard" layout: 0 is the lowest of the four round buttons, whatever is printed on it.
export const BTN = { use: 0, back: 1, fire: 2, eat: 3, trigger: 7, start: 9, up: 12, down: 13, left: 14, right: 15 };
const num = v => (Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0);
const down = (gp, b) => { const x = gp.buttons && gp.buttons[b]; return !!x && (x === 1 || !!x.pressed || x.value > 0.5); };

// GPAD-1: the steering vector, length 0 to 1. The cross wins over the left stick.
export function padSteer(gp, cfg) {
  const x = down(gp, BTN.right) - down(gp, BTN.left), y = down(gp, BTN.down) - down(gp, BTN.up);
  if (x || y) { const d = Math.hypot(x, y); return { mx: x / d, my: y / d }; }
  const ax = num(gp.axes && gp.axes[0]), ay = num(gp.axes && gp.axes[1]), d = Math.hypot(ax, ay);
  if (d <= cfg.deadZone) return { mx: 0, my: 0 };
  const k = Math.min(1, (d - cfg.deadZone) / (cfg.full - cfg.deadZone)) / d;
  return { mx: ax * k, my: ay * k };
}
export function dirOf({ mx, my }, cfg) {
  if (Math.max(Math.abs(mx), Math.abs(my)) < cfg.menuAt) return '';
  return Math.abs(mx) > Math.abs(my) ? (mx > 0 ? 'right' : 'left') : my > 0 ? 'down' : 'up';
}

export const createPadState = () => ({ index: -1, held: new Set(), mode: '', dir: '', wait: 0, armed: true });
// One frame. `pads` is the browser's list, `mode` the screen. Null with no gamepad, or
// { vec, held, pressed, dir, scroll, used }: `pressed` and `dir` are what is new now.
export function padFrame(st, pads, mode, dt, cfg) {
  const all = [...(pads || [])].filter(p => p && p.connected !== false && p.mapping === 'standard'); // any other layout could steer by itself
  const busy = p => p.buttons.some((_, b) => down(p, b)) || Math.hypot(num(p.axes[0]), num(p.axes[1])) > cfg.deadZone;
  const gp = all.find(p => p.index === st.index && busy(p)) || all.find(busy) || all.find(p => p.index === st.index);
  if (!gp) { st.index = -1; st.held = new Set(); st.dir = ''; return null; }
  const held = new Set(gp.buttons.map((_, b) => b).filter(b => down(gp, b)));
  const woke = gp.index !== st.index; // GPAD-5: the press that wakes it does nothing else
  const pressed = new Set(woke ? [] : [...held].filter(b => !st.held.has(b)));
  const vec = padSteer(gp, cfg), now = dirOf(vec, cfg);
  // GPAD-3: a new screen waits for the stick to be let go, so steering never moves its choice.
  if (woke || mode !== st.mode) st.armed = !now;
  if (!now) st.armed = true;
  let dir = '';
  if (st.armed && now) {
    if (now !== st.dir) { dir = now; st.wait = cfg.repeatFirstSec; }
    else if ((st.wait -= dt) <= 0) { dir = now; st.wait += cfg.repeatSec; }
  }
  st.dir = st.armed ? now : ''; st.index = gp.index; st.held = held; st.mode = mode;
  const right = num(gp.axes[3]);
  return { vec, held, pressed, dir, scroll: Math.abs(right) > cfg.deadZone ? right : 0, used: busy(gp) || Math.abs(right) > cfg.deadZone };
}

// GPAD-3: the button to go to from `at` in a direction: the nearest that lies that way, straight ahead before aside.
// Boxes are { left, right, top, bottom }; the answer is an index in `boxes`, or -1.
export function nextBox(at, boxes, dir) {
  const flat = dir === 'left' || dir === 'right', sign = dir === 'left' || dir === 'up' ? -1 : 1;
  const [a, b, c, d] = flat ? ['left', 'right', 'top', 'bottom'] : ['top', 'bottom', 'left', 'right'], mid = (r, p, q) => (r[p] + r[q]) / 2;
  let best = -1, least = Infinity;
  boxes.forEach((r, i) => {
    const ahead = (mid(r, a, b) - mid(at, a, b)) * sign;
    if (ahead < 4) return;
    const aside = Math.max(0, r[c] - at[d], at[c] - r[d]), gap = Math.max(0, sign > 0 ? r[a] - at[b] : at[a] - r[b]);
    if (flat && aside > 0) return; // left and right stay in the row
    const far = gap + 3 * aside + 0.2 * Math.abs(mid(r, c, d) - mid(at, c, d)) + 0.01 * ahead;
    if (far < least) { least = far; best = i; }
  });
  return best;
}
export function nearestBox(at, boxes) {
  let best = -1, least = Infinity;
  boxes.forEach((r, i) => { const d = Math.hypot(r.left + r.right - at.left - at.right, r.top + r.bottom - at.top - at.bottom); if (d < least) { least = d; best = i; } });
  return best;
}
