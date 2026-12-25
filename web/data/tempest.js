// The Storm level dial (DIAL rules): each step makes a run harder in one way and pays more. Skua owns
// these numbers (docs/RULES.md). A step's `mult` multiplies numbers of the game data by path (`*` is every
// foe), `add` adds to one, `legs` lists the legs' waves that get one more elite, at this second, and
// `hitPct` makes everything that hits the ship hit that much harder.
export const tempest = {
  doubloonPct: 15, // DIAL-3: more doubloons for each step
  steps: [
    { words: 'The Shipwright charges 20% more', mult: { 'shop.portPriceMult': 1.2 } },
    { words: 'One reroll fewer', add: { 'levelUp.rerolls': -1 } },
    { words: 'Whirlpool bosses have 15% more hull', mult: { 'whirl.bossHp': 1.15 } },
    { words: 'Foes are 5% faster', mult: { 'foes.*.speedPxPerSec': 1.05, 'foes.*.jetSpeedPxPerSec': 1.05, 'foes.*.driftSpeedPxPerSec': 1.05, 'foes.*.chargeSpeedPxPerSec': 1.05 } },
    { words: 'Fort Barnacle has 20% more hull', mult: { 'boss.hp': 1.2 } },
    { words: 'Foes have 5% more hull', mult: { 'leg.hpMult': 1.05 } },
    { words: 'One more big foe on every leg', eliteAtSec: 60 },
    { words: 'Everything hits 5% harder', hitPct: 5 },
    { words: '10% more foes come', mult: { 'leg.rateMult': 1.1 } },
    { words: 'Everything hits another 10% harder', hitPct: 10 },
  ],
};
