// Foes, their tricks, health packs, chests and the boss. Skua owns these
// numbers (docs/RULES.md, section 4 and "Starting values").
//
// gem: 'small' | 'medium' | 'large' | null. coinChance is 0 to 1.
// move: how the foe moves (FOE-2 and FOE-8 to FOE-14).
// sprite: which sprite in web/art/sprites/ draws it (art/README.md has the
// foe -> sprite id table).
export const chest = {
  fallbackGold: 25,  // CHEST-2
  prizeWeights: { 1: 94, 3: 5, 5: 1 }, // CHEST-6: how many upgrades an ordinary chest holds
  driftPxPerSec: 160,  // CHEST-5: how fast a chest drifts to the ship (faster than any ship can sail, a test checks); 0 = it stays
  manyRevealSec: 9,  // CHEST-7: the same for 3 or 5 prizes, which take longer to read
  revealSec: 3,      // how long the reveal screen shows before play goes on by itself; a tap ends it sooner (CHEST-3, CHEST-4) (prototype value; Skua confirmed 2026-12-21)
};

export const foe = {
  touchCooldownSec: 0.5,
  recycleDistPx: 600,
};

export const foes = {
  raider:     { name: 'Rowboat Raider', hp: 10, speedPxPerSec: 40, touchDamage: 5, radiusPx: 6, coverRadiusPx: 8, gem: 'small', coinChance: 0.15, coinValue: 1, firstLeg: 1, move: 'chase', sprite: 'rowboat' },
  shark:      { name: 'Shark', hp: 6, speedPxPerSec: 70, touchDamage: 4, radiusPx: 5, coverRadiusPx: 8, gem: 'small', coinChance: 0.10, coinValue: 1, firstLeg: 1, move: 'chase', sprite: 'shark' },
  fireShip:   { name: 'Fire Ship', hp: 30, speedPxPerSec: 28, touchDamage: 15, radiusPx: 8, coverRadiusPx: 10, gem: 'medium', coinChance: 0.40, coinValue: 2, firstLeg: 1, move: 'chase', explodes: true, sprite: 'fireShip' },
  seaHorse:   { name: 'Sea Horse', hp: 5, speedPxPerSec: 55, touchDamage: 3, radiusPx: 4, coverRadiusPx: 6, gem: 'small', coinChance: 0.10, coinValue: 1, firstLeg: 1, move: 'wobble', wobblePx: 10, wobbleHz: 1, sprite: 'seaHorse' },
  crab:       { name: 'Crab', hp: 24, speedPxPerSec: 25, touchDamage: 6, radiusPx: 6, coverRadiusPx: 8, gem: 'small', coinChance: 0.20, coinValue: 1, firstLeg: 1, move: 'chase', sprite: 'crab' },
  tuna:       { name: 'Tuna', hp: 20, speedPxPerSec: 60, touchDamage: 0, radiusPx: 7, coverRadiusPx: 9, gem: 'small', coinChance: 0, coinValue: 0, firstLeg: 1, move: 'swimPast', everySec: 50, dropsHealthPack: true, sprite: 'tuna' },
  squid:      { name: 'Squid', hp: 30, speedPxPerSec: 0, touchDamage: 12, radiusPx: 7, coverRadiusPx: 10, gem: 'medium', coinChance: 0.30, coinValue: 2, firstLeg: 2, move: 'jet', jetSec: 0.5, jetSpeedPxPerSec: 110, driftSec: 1.0, driftSpeedPxPerSec: 15, sprite: 'squid' },
  mermaid:    { name: 'Mermaid', hp: 35, speedPxPerSec: 45, touchDamage: 12, radiusPx: 6, coverRadiusPx: 9, gem: 'medium', coinChance: 0.30, coinValue: 2, firstLeg: 2, move: 'dive', diveEverySec: 5, diveSec: 1.5, sprite: 'mermaid' },
  sloop:      { name: 'Pirate Sloop', hp: 50, speedPxPerSec: 35, touchDamage: 10, radiusPx: 9, coverRadiusPx: 12, gem: 'medium', coinChance: 0.50, coinValue: 2, firstLeg: 2, move: 'keepDistance', holdRangePx: 110, shotSec: 2.5, shotRangePx: 200, shotSpeedPxPerSec: 100, shotDamage: 10, shotRadiusPx: 2, sprite: 'pirateSloop' },
  whale:      { name: 'Whale', hp: 250, speedPxPerSec: 18, touchDamage: 20, radiusPx: 18, coverRadiusPx: 22, gem: 'large', coinChance: 0.60, coinValue: 5, firstLeg: 3, move: 'charge', chargeEverySec: 6, chargeRangePx: 150, chargeSpeedMult: 3, chargeSec: 1, sprite: 'whale' },
  // The owner's picks of 2026-12-22 (FOE-18 to FOE-20).
  ghostShip:  { name: 'Ghost Ship', hp: 40, speedPxPerSec: 38, touchDamage: 12, radiusPx: 9, coverRadiusPx: 14, gem: 'medium', coinChance: 0.40, coinValue: 2, firstLeg: 2, move: 'fade', solidSec: 4, fadeSec: 2.5, sprite: 'ghostShip' },
  gull:       { name: 'Thieving Gull', hp: 15, speedPxPerSec: 75, touchDamage: 0, radiusPx: 6, coverRadiusPx: 9, gem: 'small', coinChance: 1, coinValue: 3, firstLeg: 1, move: 'thief', everySec: 40, seekPx: 220, carryMax: 6, huntSec: 12, shyPx: 50, escapePx: 280, sprite: 'gull' },
  moonJelly:  { name: 'Moon Jelly', hp: 18, speedPxPerSec: 22, touchDamage: 6, radiusPx: 7, coverRadiusPx: 9, gem: 'small', coinChance: 0.20, coinValue: 1, firstLeg: 1, move: 'chase', splitsInto: 'littleJelly', splitCount: 3, splitPx: 8, sprite: 'moonJelly' },
  littleJelly: { name: 'Little Jelly', hp: 5, speedPxPerSec: 36, touchDamage: 3, radiusPx: 4, coverRadiusPx: 5, gem: 'small', coinChance: 0, coinValue: 0, firstLeg: 1, move: 'chase', sprite: 'littleJelly' },
  // FOE-21 to FOE-24.
  drummer:    { name: 'War Drummer', hp: 45, speedPxPerSec: 34, touchDamage: 6, radiusPx: 8, coverRadiusPx: 10, gem: 'medium', coinChance: 0.50, coinValue: 3, firstLeg: 2, move: 'keepDistance', holdRangePx: 95, auraPx: 90, hasteMult: 1.2, sprite: 'warDrummer' },
  barge:      { name: 'Bomb Barge', hp: 60, speedPxPerSec: 24, touchDamage: 10, radiusPx: 10, coverRadiusPx: 13, gem: 'medium', coinChance: 0.50, coinValue: 3, firstLeg: 3, move: 'keepDistance', holdRangePx: 140, bombSec: 4, bombRangePx: 190, bombFlightSec: 1.6, bombBlastPx: 22, bombDamage: 16, sprite: 'bombBarge' },
  turtle:     { name: 'Snapper Turtle', hp: 36, speedPxPerSec: 30, touchDamage: 10, radiusPx: 9, coverRadiusPx: 11, gem: 'medium', coinChance: 0.30, coinValue: 2, firstLeg: 2, move: 'shell', openSec: 3, shutSec: 2, shutDamageMult: 0.5, sprite: 'snapper', shutSprite: 'snapperShut' },
  crabNest:   { name: 'Crab Nest', hp: 90, speedPxPerSec: 0, touchDamage: 0, radiusPx: 12, coverRadiusPx: 14, gem: 'large', coinChance: 1, coinValue: 8, firstLeg: 2, move: 'nest', everySec: 60, nearPx: 210, farPx: 450, broods: 'crab', broodSec: 4, broodRangePx: 260, sprite: 'crabNest' },
  seaSerpent: { name: 'Sea Serpent', hp: 300, speedPxPerSec: 45, touchDamage: 12, radiusPx: 14, coverRadiusPx: 16, gem: 'large', coinChance: 1, coinValue: 10, firstLeg: 1, move: 'chase', elite: true, sprite: 'serpent' },
  // FOE-25: the other elites, each a giant of a foe the player knows, with that foe's trick.
  greatWhite: { name: 'Great White', hp: 420, speedPxPerSec: 46, touchDamage: 20, radiusPx: 12, coverRadiusPx: 14, gem: 'large', coinChance: 1, coinValue: 10, firstLeg: 1, move: 'charge', chargeEverySec: 5, chargeRangePx: 160, chargeSpeedMult: 3, chargeSec: 1, elite: true, sprite: 'greatWhite' },
  oldSnapper: { name: 'Old Snapper', hp: 420, speedPxPerSec: 42, touchDamage: 18, radiusPx: 17, coverRadiusPx: 20, gem: 'large', coinChance: 1, coinValue: 10, firstLeg: 2, move: 'shell', openSec: 4, shutSec: 2, shutDamageMult: 0.5, elite: true, sprite: 'oldSnapper', shutSprite: 'oldSnapperShut' },
  queenJelly: { name: 'Queen Jelly', hp: 440, speedPxPerSec: 42, touchDamage: 18, radiusPx: 14, coverRadiusPx: 17, gem: 'large', coinChance: 1, coinValue: 10, firstLeg: 2, move: 'chase', splitsInto: 'littleJelly', splitCount: 8, splitPx: 18, elite: true, sprite: 'queenJelly' },
};

export const healthPack = {
  hull: 20,
};

// The boss that ends the last leg (BOSS rules).
export const boss = {
  id: 'fortBarnacle',
  name: 'Fort Barnacle',
  hp: 24000,        // 0.4.3: was 9000; alone in the arena every shot is for it, and a fight should last 2 to 4 minutes
  speedPxPerSec: 20,
  touchDamage: 25,
  radiusPx: 30,
  coverRadiusPx: 32,
  omenSec: 12,             // BOSS-26: the sea stirs this long before it comes
  introSec: 3,             // BOSS-8: it comes up from below: out of reach, while the ship sails freely
  riseRadiusPx: 48,        // BOSS-8: the swell over it, which the ship can't sail into
  attackMaxShare: 0.3,     // BOSS-13: or this share of the ship class's own hull, if that is less (the Schooner)
  attackMaxDamage: 30,     // BOSS-13: the most one attack and the boss's touch can take
  stageAttacks: [          // BOSS-19: by stage; equal shares of its health
    ['charge', 'slams', 'ring'],
    ['charge', 'slams', 'ring', 'crabs'],
    ['charge', 'slams', 'ring', 'crabs', 'spiral'],
  ],
  restSec: [2.5, 2, 1.5],  // BOSS-19
  stageRestSec: 2,         // BOSS-21
  stageSaySec: 3,          // BOSS-21: how long the message shows
  chargeWarnSec: 1.2,      // BOSS-14; its touch is touchDamage
  chargeSpeedPxPerSec: 240,
  chargeDazeSec: 1.5,
  slamsWarnSec: 1.2,       // BOSS-15
  slamRadiusPx: 26,
  slamGapPx: 78,
  slamDamage: 18,
  slamCircles: [1, 3, 5],
  crabsWarnSec: 1,         // BOSS-16
  crabCount: 4,
  crabMax: 8,
  ringWarnSec: 1,          // BOSS-17
  volleyShots: 12,         // places round the ring; one is left empty
  shotSpeedPxPerSec: 90,
  shotRangePx: 300,        // farther than across the arena: its shots end at the ring
  shotRadiusPx: 3,
  shotDamage: 12,
  spiralWarnSec: 1,        // BOSS-18
  spiralSec: 4,
  spiralEverySec: 0.15,
  spiralDegPerSec: 40,
  spiralDamage: 8,
  squallAfterSec: 450,    // BOSS-6: the ship starts losing hull (the owner; was 420)
  squallDamagePerSec: 1,  // at first, and added again every squallStepSec
  squallStepSec: 15,
  squallWarnSec: 10,      // BOSS-7: "Storm coming! Sink the fort!" this long before
  sprite: 'fortBarnacle',
};
