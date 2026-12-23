// The Shipyard screen's words (META-3 to META-6), kept pure so Node tests them.
// The screen itself is shipyard-ui.js; the rules are in web/engine/shipyard.js.

export const coins = n => `${n} doubloon${n === 1 ? '' : 's'}`;

// What `rank` ranks of an upgrade give in all: "+20 max hull".
export function effectWords(data, id, rank) {
  const u = data.meta.shipyard[id];
  if (!rank) return 'no bonus yet';
  const out = [];
  if (u.maxHull) out.push(`+${u.maxHull * rank} max hull`);
  if (u.damagePct) out.push(`+${u.damagePct * rank}% damage`);
  if (u.speedPct) out.push(`+${u.speedPct * rank}% speed`);
  if (u.pickupPct) out.push(`+${u.pickupPct * rank}% pickup reach`);
  if (u.rerolls) out.push(`+${u.rerolls * rank} reroll${u.rerolls * rank === 1 ? '' : 's'} a run`);
  if (u.banishes) out.push(`+${u.banishes * rank} banish${u.banishes * rank === 1 ? '' : 'es'} a run`);
  if (u.packPct) out.push(`+${u.packPct * rank}% health from packs`);
  if (u.startGold) out.push(`+${u.startGold * rank} gold to begin with`);
  if (u.hitCutPct) out.push(`-${u.hitCutPct * rank}% damage from hits`);
  if (u.hullPerSec) out.push(`+${u.hullPerSec * rank * 60} hull a minute`);
  if (u.cooldownCutPct) out.push(`guns load ${u.cooldownCutPct * rank}% faster`);
  if (u.xpPct) out.push(`+${u.xpPct * rank}% XP from gems`);
  if (u.goldPct) out.push(`+${u.goldPct * rank}% gold from coins`);
  if (u.critPct) out.push(`${u.critPct * rank}% of hits are critical`);
  if (u.critDamagePct) out.push(`critical hits do +${data.gun.critDamagePct + u.critDamagePct * rank}% damage`);
  if (u.guns) out.push(rank > 1 ? 'choose your first gun and a second one' : 'choose your first gun');
  return out.join(', ');
}

// `v` is one entry of yardView. The Buy button says why when it is off.
export const buyWords = v => (v.canBuy ? 'Buy' : v.why === 'max' ? 'Max rank' : v.why === 'locked' ? `Opens at level ${v.opens}` : `Need ${v.short} more`);
export const costWords = v => (v.cost == null ? 'All ranks bought' : coins(v.cost));

// What just happened; `r` is what buyInYard returned.
export function yardMessage(data, id, r) {
  if (r.error === 'notSaved') return `Couldn't save: this phone's storage is full or blocked. Nothing was bought and no doubloons were spent.`;
  if (r.error) return '';
  return `${data.meta.shipyard[id].name} is now rank ${r.rank}. Saved.${data.meta.shipyard[id].guns ? ' Tap Starting guns to choose.' : ''}`;
}

// META-11: what choosing gun `slot` did; `list` is what the picked ship now starts with, `random` a raft's surprise.
export function gunMessage(data, slot, id, r, list, hull) {
  if (r.error === 'notSaved') return `Couldn't save: this phone's storage is full or blocked. Nothing was changed.`;
  if (r.error) return '';
  const own = data.hulls[hull], names = list.map(w => (w.id ? data.weapons[w.id].name : 'a surprise') + (w.level > 1 ? ` level ${w.level}` : ''));
  return `The ${own.name} starts with ${names.join(' and ')}. Saved.`;
}
