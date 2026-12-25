// The small health bars over foes that a hit didn't finish (FOE-26, CAVE-43), kept pure so Node tests them.
// A foe at sea always starts with its kind's health times the leg's (RUN-4), so its full health is known. A boss's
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
  const full = s.defs[f.type[i]].hp * s.data.leg.hpMult[s.leg - 1];
  return f.hp[i] > 0 && f.hp[i] < full - 1e-6 ? f.hp[i] / full : 1;
}
// How wide a bar is for a foe of this radius, in game pixels.
export const barWide = r => Math.max(8, Math.min(22, Math.round(r * 1.6)));
export const hpWords = (hp, max) => `${Math.max(0, Math.ceil(hp))}/${Math.round(max)} HP`;
