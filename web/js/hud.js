// HUD maths, pure so Node tests it.

import { swarmNeeds } from '../engine/opensea.js';
import { runSec } from '../engine/rarity.js';
import { omenLeft } from '../engine/fort.js';
import { portArrow } from '../art/sprites/port.js';

// The drawn arrow's reach from its anchor, in game px: [left, right, top, bottom].
export const ARROW_BOX = [portArrow.anchor[0], portArrow.w - portArrow.anchor[0], portArrow.anchor[1], portArrow.h - portArrow.anchor[1]];

// BOSS-7, BOSS-21: the words in the place of the boss's name, by its age in ticks (bossAge) and the ticks
// since it last cracked (Infinity: never). `kind` picks the words' colours.
export function bossWords(data, age, sinceStage = Infinity) {
  const b = data.boss, ticks = sec => Math.round(sec * data.sim.tickHz);
  if (age >= ticks(b.squallAfterSec)) return { text: 'Storm! Losing hull!', kind: 'storm' };
  if (sinceStage < ticks(b.stageSaySec)) return { text: `${b.name} is cracking!`, kind: 'angry' };
  if (age >= ticks(b.squallAfterSec - b.squallWarnSec)) return { text: 'Storm coming! Sink the fort!', kind: 'storm' };
  return { text: b.name, kind: '' };
}

// WHIRL-12, KRAK-4: the words above a whirlpool boss's bar: what to do, and the time left. `mind`
// is the boss's state; while the head is down its bar can't move, so the words say why.
export function arenaWords(data, arena, left) {
  if (arena.over) return { text: `Back to sea in ${Math.max(1, Math.ceil(arena.over.left / data.sim.tickHz))}`, kind: '' }; // WHIRL-20
  const says = data.whirlBosses[arena.boss].says, m = arena.mind;
  const phase = m.phase === 'show' && m.ramming ? 'ram' : m.phase; // ADM-6: said as soon as its lane shows
  return { text: `${says[phase] || says.other} ${Math.ceil(left)}s`, kind: left <= 15 ? 'angry' : '' };
}

// The banner for where the whirlpool stands, or null. `key` changes when there is something new to say.
export function whirlNotice(data, s) {
  if (s.arena && !s.arena.over) {
    const name = data.whirlBosses[s.arena.boss].name;
    return { key: `in${s.whirls.length}`, title: `${name}!`, text: `Red water shows where it will strike. Sink it within ${data.whirl.fightSec} seconds to win the treasure.`, icon: 'boss', boss: true };
  }
  if (s.whirl && s.whirl.open) return { key: `open${s.leg}${s.openSea ? `.${s.whirlNth}` : ''}`, title: 'Whirlpool!', text: s.openSea ? 'A boss waits inside. Only its chest can turn a weapon into its final form. Losing there won\'t sink you.' : 'A boss waits inside with everything it swallows. Sail in if you dare: losing there won\'t sink you.', icon: 'storm', boss: false };
  const last = s.whirls.at(-1);
  if (!last || last.leg !== s.leg) return null;
  const name = data.whirlBosses[last.boss].name;
  return last.result === 'win'
    ? { key: `end${s.whirls.length}`, title: `${name} is sunk!`, text: `Your prize: ${data.whirl.bossGold} gold, ${data.whirl.bossChests === 1 ? 'a chest' : `${data.whirl.bossChests} chests`}, ${data.whirl.bossGems} big gems and all it swallowed.`, icon: 'boss', boss: false }
    : { key: `end${s.whirls.length}`, title: 'The boss got away!', text: 'The whirlpool keeps its treasure. Your hull is as it was before.', icon: 'storm', boss: false };
}

// BNTY-6: the words over the Bounty Captain's bar, and the banner for where the bounty stands, or null.
export const bountyWords = (s, left) => ({ text: `${s.bounty.name} ${Math.ceil(left)}s`, kind: left <= 10 ? 'angry' : '' });
export function bountyNotice(data, s) {
  const B = s.bounty, b = data.bounty;
  if (!B || B.state === 'waiting' || B.leg !== s.leg) return null;
  if (B.state === 'here') return { key: 'bounty-here', title: `Wanted: ${B.name}!`, text: `Sink this pirate within ${b.staySec} seconds for ${b.reward} doubloons. Red sails: follow the arrow.` };
  if (B.state === 'sunk') return { key: 'bounty-sunk', title: 'Bounty won!', text: `${B.name} is sunk. ${b.reward} doubloons are yours when the run ends, win or lose.` };
  return { key: 'bounty-away', title: 'They got away!', text: `${B.name} sailed off with the prize.` };
}

// WILD-7: the banner for a rogue wave (each leg's first; on the Open Sea every one, OSEA-17), a tornado (each leg's first), or the run's first spiky rocks, or null.
export function wildNotice(s) {
  if (!s.wild) return null;
  if (s.wild.wave) return { key: `wave${s.openSea ? `@${s.wild.wave.born}` : s.leg}`, title: 'Rogue wave!', text: 'Get out of the red path before it rolls through. It hits your enemies too.' };
  if (s.wild.twister) return { key: `twister${s.leg}`, title: 'Tornado!', text: 'It spins your enemies round and hurts whatever it touches. Keep out of its middle.' };
  for (let i = 0; i < s.foes.n; i++) if (s.defs[s.foes.type[i]].hazard) return { key: 'rocks', title: 'Spiky rocks!', text: 'They hurt you and your enemies alike. Steer round them, or shoot them apart.' };
  return null;
}

// BOSS-26: the banner that says it is coming, or null.
export function omenNotice(data, s) {
  return omenLeft(s) < 0 ? null : { key: 'omen', title: 'The sea is stirring!', text: `Something huge is coming up. Get ready for ${data.boss.name}!` };
}

// TREA-5: the banner for the Cursed Treasure, and for the end of its hunt, or null.
export function treasureNotice(s) {
  if (s.treasure && s.treasure.state === 'afloat') return { key: `treasure${s.leg}`, title: 'Something glows on the water', text: 'A cursed treasure. Follow the arrow to see what it holds and what it costs.' };
  return s.hunter ? { key: `hunter${s.leg}`, title: 'You are hunted!', text: `Sink it, or keep away for ${s.data.treasure.huntSec} seconds.` } : null;
}

// OSEA-3, OSEA-6: the banners of the Open Sea: the tide has just turned, or the Floating Market is here. Or null.
export function openSeaNotice(data, s) {
  if (!s.openSea) return null;
  const O = data.openSea, m = O.market;
  if (s.swarm) { // OSEA-15, OSEA-16
    const w = s.swarm, { name } = O.swarms.list[w.nth - 1], fresh = t => s.legTick < t + O.sayTideSec * data.sim.tickHz;
    if (w.state === 'on' && fresh(w.at)) return { key: `swarm${w.nth}`, title: `Swarm! ${name}!`, text: `Sink ${swarmNeeds(s)} of them and a chest floats up.`, icon: 'wanted' };
    if (w.state === 'beaten' && fresh(w.beaten)) return { key: `beaten${w.nth}`, title: 'Swarm beaten!', text: 'A chest is floating where the last one sank.', icon: 'wanted' };
  }
  if (s.market && s.market.state === 'here') return { key: `market${s.leg}`, title: `${m.name}!`, text: `Repair, shop and play. Follow the arrow and sail up to it within ${m.staySec} seconds, or let it pass.`, icon: 'shipwright' };
  if (s.leg > 1 && s.phase === 'waves' && s.legTick < O.sayTideSec * data.sim.tickHz) return { key: `tide${s.leg}`, title: `Tides are changing: ${O.tides[s.leg - 1]}`, text: `${Math.floor(runSec(s) / 60)} minutes at sea. New foes are coming, and they are tougher.`, icon: 'hudClock' };
  return null;
}

// OSEA-15: where the leg's name stands: the tide, or how the swarm is going.
export const tideWords = (data, s) => (s.swarm && s.swarm.state === 'on' ? `Swarm ${s.swarm.sunk}/${swarmNeeds(s)}` : data.openSea.tides[s.leg - 1]);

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
