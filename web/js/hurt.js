// The small health bars over foes that a hit didn't finish (FOE-26, CAVE-43), kept pure so Node tests them.
// A foe at sea starts with its kind's health times the leg's (RUN-4), and keeps that number (`full`). A boss's
// company and the cave's foes start with a share of something else: there, the most seen of each, by its id, stands for it.
export function createHurt() {
  let most = new Map(), next = new Map();
  return {
    // The share left of foe `id`, or 1 while it isn't hurt. Call it for every foe alive, then done() once a picture.
    share(id, hp) { const m = Math.max(hp, most.get(id) || 0); next.set(id, m); return hp > 0 && hp < m ? hp / m : 1; },
    done() { [most, next] = [next, most]; next.clear(); },
    clear() { most.clear(); next.clear(); },
  };
}
// The share left of foe `i` of a run, 1 while it isn't hurt.
export function foeShare(s, i, hurt) {
  const f = s.foes;
  if (s.arena) return hurt.share(f.uid[i], f.hp[i]);
  const full = f.full[i];
  return f.hp[i] > 0 && f.hp[i] < full - 1e-6 ? f.hp[i] / full : 1;
}
// How wide a bar is for a foe of this radius, in game pixels.
export const barWide = r => Math.max(8, Math.min(22, Math.round(r * 1.6)));
// The bars of one picture, put down so that no bar lies on another (`hud.foeBars`): of two with no room for both, the
// larger foe's shows, and of two alike the one's that came first. That order never changes, whatever a foe's health or
// place, so a crowd on the move doesn't make them take turns. A bar that made way comes back once there is clear room
// for it, and both go by a short fade. `add` every bar, then `draw` once a picture; `dt` 0 (a pause) holds the fades.
export function createBars({ fadeSec, waitSec, roomX, roomY }) {
  const bars = new Map(), now = [], first = (a, z) => z.w - a.w || a.id - z.id;
  const room = (a, z, x, y) => Math.abs(a.y - z.y) >= 3 + y || a.x >= z.x + z.w + 1 + x || z.x >= a.x + a.w + 1 + x;
  return {
    // `x`, `y`: where its red begins, in whole game pixels; `w`: how wide it is when full; `left`: the share left.
    add(id, x, y, w, left) {
      let o = bars.get(id);
      if (!o) bars.set(id, o = { id, x, y, w, left, shows: false, plain: -1, free: waitSec, here: true });
      o.x = x; o.y = y; o.w = w; o.left = left; o.here = true; now.push(o);
    },
    draw(b, dt, ink, red) {
      now.sort(first);
      for (let i = 0; i < now.length; i++) {
        const o = now[i], back = !o.shows && o.plain >= 0, x = back ? roomX : 0, y = back ? roomY : 0; // a new bar only has to cover nothing
        let free = true;
        for (let k = 0; k < i && free; k++) free = !now[k].shows || room(o, now[k], x, y);
        o.free = free ? o.free + dt : 0;
        o.shows = free && (o.shows || o.free >= waitSec);
        o.plain = o.plain < 0 ? +o.shows : Math.max(0, Math.min(1, o.plain + (o.shows ? dt : -dt) / fadeSec));
      }
      for (let i = now.length - 1; i >= 0; i--) { // the ones that show lie on those that go
        const o = now[i];
        if (o.plain <= 0) continue;
        b.globalAlpha = o.plain;
        b.fillStyle = ink; b.fillRect(o.x - 1, o.y - 1, o.w + 2, 4); b.fillStyle = red; b.fillRect(o.x, o.y, Math.max(1, Math.round(o.w * o.left)), 2);
      }
      b.globalAlpha = 1;
      now.length = 0;
      for (const o of bars.values()) if (o.here) o.here = false; else bars.delete(o.id);
    },
    clear() { bars.clear(); now.length = 0; },
  };
}
export const hpWords = (hp, max) => `${Math.max(0, Math.ceil(hp))}/${Math.round(max)} HP`;
