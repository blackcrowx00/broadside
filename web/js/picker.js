// The level-up picker's browser side, kept pure so Node tests it: the input
// lock (LVL-1), keys 1 to 3 (LVL-6) and the words on each card. main.js draws
// the screen; the engine decides everything else (web/engine/sim.js).

// LVL-1: card taps and keys are ignored for the first `sec` seconds after a
// picker opens. The engine runs no ticks in the picker, so this is real time.
export function createLock(sec) {
  return { sec, openedAt: -Infinity };
}
export function lockOpen(lock, nowSec) { lock.openedAt = nowSec; }
export const lockAllows = (lock, nowSec) => nowSec - lock.openedAt >= lock.sec - 1e-9;

// LVL-6: keys 1 to 3 (top row or number pad) pick cards 0 to 2; anything else is -1.
export function keyCard(code) {
  const m = /^(?:Digit|Numpad)([1-9])$/.exec(code || '');
  const n = m ? Number(m[1]) - 1 : -1;
  return n >= 0 && n < 3 ? n : -1;
}

// What a weapon level adds, in words: { shots: 1 } -> "+1 shot".
const STAT_WORDS = {
  damage: 'damage', shots: 'shot', pierce: 'pierce', count: '', blastPx: 'blast', cooldownSec: 'cooldown',
  orbitDegPerSec: '°/s orbit speed', orbitPx: 'orbit', shells: 'shell', rangePx: 'range',
  hooks: 'hook', pullPx: 'pull', dragDamage: 'drag damage', boarders: 'boarder', leapPx: 'leap reach', aboardSec: 's aboard',
  flares: 'flare', patchPx: 'patch size', burnSec: 's burning',
};
// Weapons with their own word for a stat.
const NOUNS = { powderKegs: { count: 'keg' }, parrot: { count: 'parrot' }, grapeshot: { shots: 'pellet' }, chainShot: { shots: 'chain' } };
const COUNTED = ['shots', 'shells', 'count', 'hooks', 'boarders', 'flares']; // these take an s
function addWords(id, add) {
  return Object.entries(add).map(([k, v]) => {
    const sign = v > 0 ? '+' : '−';
    if (k.endsWith('Pct')) return `${sign}${Math.abs(v)}% ${STAT_WORDS[k.slice(0, -3)] || k.slice(0, -3)}`;
    const noun = (NOUNS[id] && NOUNS[id][k]) || STAT_WORDS[k] || (k === 'count' ? 'more' : k);
    const plural = Math.abs(v) !== 1 && COUNTED.includes(k) ? 's' : '';
    return noun.startsWith('°') ? `${sign}${Math.abs(v)}${noun}` : `${sign}${Math.abs(v)} ${noun}${plural}`;
  }).join(', ');
}

// What a crew member gives per level, in words; a finer tier gives a share of a level more (RAR-5).
function crewWords(base, share = 0) {
  const out = [], def = {};
  for (const k in base) def[k] = typeof base[k] === 'number' ? Math.round(base[k] * (1 + share) * 1000) / 1000 : base[k];
  if (def.damagePct) out.push(`+${def.damagePct}% damage`);
  if (def.cooldownCutPct) out.push(`−${def.cooldownCutPct}% cooldowns`);
  if (def.pickupPct) out.push(`+${def.pickupPct}% pickup reach`);
  if (def.hullPerSec) out.push(`repairs ${def.hullPerSec} hull a second`);
  if (def.hullPerSink) out.push(`repairs ${def.hullPerSink} hull per foe sunk`);
  if (def.maxHull) out.push(`+${def.maxHull} max hull (and repairs ${def.maxHull})`);
  if (def.speedPct) out.push(`+${def.speedPct}% speed`);
  if (def.reachPct) out.push(`+${def.reachPct}% weapon range and shot speed`);
  if (def.hitCutPct) out.push(`−${def.hitCutPct}% damage from hits`);
  if (def.goldPct) out.push(`+${def.goldPct}% gold from coins`);
  if (def.xpPct) out.push(`+${def.xpPct}% XP from gems`);
  if (def.rerollsPerLevel) out.push(`+${def.rerollsPerLevel} level-up reroll`);
  return out.join(', ');
}

// CURSE-2: the good first, then the price.
function curseWords(c) {
  const good = [], bad = [];
  const put = (k, unit) => { if (c[k]) (c[k] > 0 ? good : bad).push(`${c[k] > 0 ? '+' : '−'}${Math.abs(c[k])}${unit}`); };
  put('damagePct', '% damage'); put('speedPct', '% speed'); put('goldPct', '% gold'); put('maxHull', ' max hull'); put('xpPct', '% XP');
  if (c.cooldownCutPct) good.push(`−${c.cooldownCutPct}% cooldowns`);
  if (c.hitCutPct) bad.push(`hits hurt ${-c.hitCutPct}% more`);
  if (c.lastPlank) good.push(`once, you come back with ${c.lastPlank === 0.5 ? 'half' : `${Math.round(c.lastPlank * 100)}% of`} your hull`);
  if (c.lure) { good.push('gems and coins fly in from anywhere'); bad.push('health packs do nothing'); }
  if (c.noMend) bad.push('your hull stops mending by itself');
  return `${good.join(', ').replace(/^./, x => x.toUpperCase())}. But ${bad.join(', ')}.`;
}
// The cursed items aboard, for the pause screen (CURSE-9).
export const curseList = (data, ids) => ids.map(id => `${data.curses.items[id].name}: ${curseWords(data.curses.items[id])}`);

// RAR-8: a tier is a word and a shape (styles.css), never only a colour.
export const tierText = (data, card) => (!card ? '' : card.kind === 'cursed' ? 'Cursed' : card.id ? data.rarity.names[card.tier || 0] : '');

// A card's title, its tag line ("New weapon", "Level 3") and what it does.
export function cardText(data, card) {
  const tier = card.tier || 0, extra = tier ? `+${data.rarity.damagePct[tier]}% damage` : ''; // RAR-4
  switch (card.kind) {
    case 'newWeapon': {
      const w = data.weapons[card.id];
      return { title: w.name, tag: 'New weapon', body: [WEAPON_BLURB[w.kind] || '', extra && `${extra}.`].filter(Boolean).join(' ') };
    }
    case 'weaponLevel': {
      const w = data.weapons[card.id];
      return { title: w.name, tag: `Level ${card.level}`, body: [addWords(card.id, w.levels[card.level - 2] || {}), extra].filter(Boolean).join(', ') };
    }
    case 'newCrew': case 'crewLevel': {
      const c = data.crew[card.id];
      return { title: c.name, tag: card.kind === 'newCrew' ? 'New crew' : `Level ${card.level}`, body: crewWords(c, data.rarity.crewShare[tier]) };
    }
    case 'cursed': {
      const c = data.curses.items[card.id];
      return { title: c.name, tag: c.rule ? 'Bends a rule' : 'Cursed item', body: curseWords(c) };
    }
    case 'patchHull': return { title: 'Patch Hull', tag: 'Repair', body: `+${data.levelUp.patchHull} hull` };
    case 'goldPouch': return { title: 'Gold Pouch', tag: 'Gold', body: `+${data.levelUp.goldPouch} gold` };
  }
  return { title: '?', tag: '', body: '' };
}

const WEAPON_BLURB = {
  cannons: 'Fires at the nearest foes.',
  kegs: 'Drops kegs behind the ship that blow up.',
  parrot: 'Parrots circle the ship and peck foes.',
  mortar: 'Lobs shells at the farthest foes on screen.',
  swivel: 'Quick shots straight ahead: point the ship to aim.',
  grapeshot: 'A short, wide blast of pellets at the nearest foe.',
  chain: 'A spinning chain cuts through far foes and slows them.',
  harpoon: 'Hooks the toughest foe and drags it in through the rest.',
  boarders: 'Your crew leap onto foes nearby and fight there.',
  flares: 'Flares burn on the water around the ship.',
};
