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
  return out.join(', ');
}

// `v` is one entry of yardView. The Buy button says why when it is off.
export const buyWords = v => (v.canBuy ? 'Buy' : v.why === 'max' ? 'Max rank' : v.why === 'locked' ? `Opens at level ${v.opens}` : `Need ${v.short} more`);
export const costWords = v => (v.cost == null ? 'All ranks bought' : coins(v.cost));

// What just happened; `r` is what changeShipyard returned.
export function yardMessage(data, cmd, id, r) {
  if (r.error === 'notSaved') return `Couldn't save: this phone's storage is full or blocked. ${cmd === 'refund' ? 'Nothing was refunded; you still have your ranks and levels, and no doubloons were paid back.' : 'Nothing was bought and no doubloons were spent.'}`;
  if (r.error) return '';
  if (cmd === 'refund') return `${coins(r.back)} refunded. Every rank and ship level is back to 0. Saved.`;
  return `${data.meta.shipyard[id].name} is now rank ${r.rank}. Saved.`;
}
