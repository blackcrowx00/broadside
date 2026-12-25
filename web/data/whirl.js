// The whirlpool and the bosses that live in it (WHIRL, KRAK and ADM rules). Skua owns these
// numbers (docs/RULES.md, "Starting values").
export const whirl = {
  enabled: true,         // WHIRL-1: the data switch
  fromSec: 60,           // WHIRL-1: it opens at a drawn leg time between these
  toSec: [180, 180, 180], // by leg (on leg 1 it is gone by 3:30, when the leg ends)
  distPx: 140,           // WHIRL-2: how far from the ship
  openSec: 30,           // WHIRL-3
  pullPx: 120,           // WHIRL-4 to WHIRL-6: its reach
  itemPullPxPerSec: 60,  // WHIRL-4
  foePullPxPerSec: 90,   // WHIRL-5: at the middle, nothing at the edge
  shipPullPxPerSec: 30,  // WHIRL-6: the same way
  mouthPx: 18,           // WHIRL-5, WHIRL-7
  bossHp: [1000, 2400, 3800], // WHIRL-11: by leg (the bot wins about 8 fights in 10, 2026-12-25)
  fightSec: 105,         // WHIRL-12 (the owner; was 75)
  bossGems: 5,           // WHIRL-14: large gems
  bossGold: 30,
  bossChests: 1,
  winSec: 6,             // WHIRL-20: the calm after a fight, with the loot, before the sea comes back
  loseSec: 3,
  lootWaitSec: 1,        // WHIRL-14: how long the loot lies where the boss sank
  clearPx: 80,           // WHIRL-17
  safeSec: 2,
};

// The round arena a boss is fought in (WHIRL-9). Written for any boss.
export const arena = {
  radiusPx: 130,
  startPx: 95, // the ship starts this far to the left of the middle
};

// WHIRL-10: the bosses a whirlpool can hold, by id. `parts` are the foes a boss brings along.
export const whirlBosses = {
  kraken: {
    name: 'The Kraken', firstLeg: 1, hpMult: 1,
    says: { head: 'Hit the head!', other: 'Sink the arms!' }, // by phase, over its health bar
    touchDamage: 10, radiusPx: 22, coverRadiusPx: 24, sprite: 'krakenHead',
    parts: { krakenArm: { name: 'Kraken Arm', touchDamage: 8, radiusPx: 9, coverRadiusPx: 11, sprite: 'krakenArm' } },
    damageMult: [1, 1.2, 1.4], // every hit it does, by leg
    // KRAK-1: the arms
    arms: [3, 4, 5], armShare: 0.15, armRingPx: 62, riseSec: 1, riseDamage: 10, risePx: 14,
    // KRAK-2: the slam. `introSec`: the first set waits this much longer, until the banner has gone; `firstSec` and `gapSec` stagger the arms, so they don't all strike at once.
    introSec: 2, firstSec: 0.6, gapSec: 0.7, restSec: 2.6, reachPx: 105, slamWarnSec: 1, slamWidePx: 16, slamDamage: 14, downSec: 1.5,
    // KRAK-3: the sweep, every sweepEvery-th strike of an arm
    sweepLeg: 2, sweepEvery: 3, sweepWarnSec: 1.2, sweepPx: 80, sweepDeg: 80, sweepDamage: 12,
    // KRAK-4: the head
    headUpSec: 8,
    // KRAK-5: the ink
    inkLeg: 3, inkAtSec: 1, inkCount: 3, inkWarnSec: 0.8, inkPx: 26, inkSpreadPx: 48, inkSlowPct: 40, inkSec: 5,
  },
  ghostAdmiral: {
    name: 'The Ghost Admiral', firstLeg: 2, hpMult: 1.2, // ADM-1, ADM-9: `whirl.bossHp` times this
    says: { fade: 'It fades!', show: 'It fades!', ram: 'It rams!', daze: 'Hit it now!', other: 'Hit the ghost!' },
    touchDamage: 10, radiusPx: 18, coverRadiusPx: 22, sprite: 'ghostAdmiral', moves: 'sail',
    parts: { ghostBoat: { name: 'Ghost Boat', touchDamage: 6, radiusPx: 6, coverRadiusPx: 8, sprite: 'ghostBoat' } },
    damageMult: [1, 1.2, 1.4],
    // ADM-2: `showSec` is the last part of `fadeSec`; it comes back at least `clearPx` from the ship
    solidSec: 9, fadeSec: 2, showSec: 1, clearPx: 60,
    // ADM-3
    cruisePx: 78, cruisePxPerSec: 22, introSec: 3, restSec: 1.2,
    // ADM-4: the broadside. Lanes `laneEveryPx` apart, middle to middle
    laneCount: 3, laneEveryPx: 38, laneWidePx: 14, laneWarnSec: 1.2, laneDamage: 14,
    // ADM-5: the shells
    shellCount: 4, shellEverySec: 0.5, shellWarnSec: 1, shellPx: 24, shellDamage: 12,
    // ADM-6: the boats, by leg
    boats: [2, 2, 3], boatMax: 4, boatShare: 0.02, boatPxPerSec: 40, boatSpreadDeg: 40, boatInPx: 14,
    // ADM-7: the ram, every ramEvery-th return
    ramLeg: 3, ramEvery: 2, ramWarnSec: 1.2, ramPxPerSec: 190, dazeSec: 2,
  },
  // DAVY rules. From here on a boss takes the strikes of `order` (by leg) in turn (web/engine/strikes.js).
  davyJones: {
    name: 'Davy Jones', firstLeg: 2, hpMult: 1.5, feature: 'davyJones', // CPT-4: he comes from captain level 16 on
    says: { locker: 'Sail away from him!', dive: 'He dives! Keep moving!', daze: 'Hit him now!', other: 'Hit Davy Jones!' },
    touchDamage: 10, radiusPx: 20, coverRadiusPx: 24, sprite: 'davyJones', moves: 'sail',
    parts: { drownedSailor: { name: 'Drowned Sailor', touchDamage: 6, radiusPx: 6, coverRadiusPx: 8, sprite: 'drownedSailor', pxPerSec: 36 } },
    damageMult: [1, 1.2, 1.4],
    order: [['anchors', 'locker', 'dive'], ['anchors', 'locker', 'dive'], ['anchors', 'dive', 'locker']],
    introSec: 3, restSec: 1, dazeSec: 2,
    wadePxPerSec: 16, nearPx: 60, // DAVY-2
    crosses: [1, 2, 3], chainWarnSec: 1.2, chainWidePx: 14, chainDamage: 16, // DAVY-3
    lockerSec: 2.8, lockerPx: 62, lockerPullPxPerSec: 40, lockerDamage: 18, // DAVY-4
    underSec: 1.8, riseSec: 1.3, risePx: 28, riseDamage: 14, // DAVY-5
    sailors: [2, 2, 3], sailorMax: 4, sailorShare: 0.02, sailorSpreadDeg: 40, sailorInPx: 14, // DAVY-6
  },
  giantSquid: { // SQUID rules
    name: 'The Giant Squid', firstLeg: 1, hpMult: 2,
    says: { jet: 'It takes aim!', ram: 'Out of its way!', ink: 'Ink! It slows you!', daze: 'Hit it now!', other: 'Hit the squid!' },
    touchDamage: 14, radiusPx: 19, coverRadiusPx: 23, sprite: 'giantSquid', moves: 'sail',
    damageMult: [1, 1.2, 1.4],
    order: [['lash', 'jet'], ['lash', 'jet', 'ink', 'jet'], ['lash', 'ink', 'jet', 'lash', 'jet', 'jet']],
    introSec: 3, restSec: 1, dazeSec: 1.4,
    cruisePx: 70, cruisePxPerSec: 30, // SQUID-2
    lashes: [2, 2, 3], lashEverySec: 0.7, lashWarnSec: 1.1, lashPx: 112, lashDeg: 40, lashDamage: 15, // SQUID-3
    inkCount: 5, inkWarnSec: 0.8, inkPx: 24, inkSpreadPx: 44, inkSlowPct: 40, inkSec: 5, // SQUID-4
    jetWarnSec: 1.2, jetPxPerSec: 210, trailEverySec: 0.1, trailPx: 14, trailSec: 4, // SQUID-5
  },
  leviathan: { // LEV rules
    name: 'The Leviathan', firstLeg: 2, hpMult: 2,
    says: { lunge: 'It takes aim!', ram: 'Out of its way!', thrash: 'Keep off its body!', coil: 'It circles you! Get out!', daze: 'Hit it now!', other: 'Hit it anywhere!' },
    touchDamage: 12, radiusPx: 15, coverRadiusPx: 19, sprite: 'leviathanHead', moves: 'sail',
    parts: { // LEV-2: `body`: it goes where the head has been, and passes `bodyMult` of what hits it on
      leviathanCoil: { name: 'Leviathan', touchDamage: 8, radiusPx: 9, coverRadiusPx: 12, sprite: 'leviathanCoil', body: true, bodyMult: 0.5 },
      leviathanTail: { name: 'Leviathan', touchDamage: 8, radiusPx: 7, coverRadiusPx: 9, sprite: 'leviathanTail', body: true, bodyMult: 0.5 },
    },
    damageMult: [1, 1.2, 1.4],
    order: [['lunge', 'thrash', 'coil'], ['lunge', 'thrash', 'coil'], ['lunge', 'coil', 'lunge', 'thrash']],
    introSec: 3, restSec: 1.2, dazeSec: 1.6,
    coils: 7, coilEveryPx: 20, cruisePx: 80, cruisePxPerSec: 44, // LEV-2
    lungeWarnSec: 1.2, lungePxPerSec: 200, // LEV-3
    thrashWarnSec: 1.3, thrashPx: 27, thrashDamage: 14, // LEV-4
    coilSec: 2.4, coilPx: 58, coilInPx: 30, coilPxPerSec: 170, coilDamage: 18, // LEV-5
  },
  skeletonShip: { // BONE rules
    name: 'The Skeleton Ship', firstLeg: 2, hpMult: 1.2,
    says: { crew: 'Its crew is coming!', mend: 'Its crew mends it! Sink them!', bones: 'Slip between the bones!', skulls: 'Skulls! Keep moving!', other: 'Hit the Skeleton Ship!' },
    touchDamage: 10, radiusPx: 21, coverRadiusPx: 25, sprite: 'skeletonShip', moves: 'sail',
    parts: { boneBoat: { name: 'Bone Boat', touchDamage: 6, radiusPx: 7, coverRadiusPx: 9, sprite: 'boneBoat', pxPerSec: 34 } },
    damageMult: [1, 1.2, 1.4],
    order: [['crew', 'bones', 'skulls', 'mend'], ['crew', 'bones', 'skulls', 'mend'], ['crew', 'skulls', 'mend', 'bones']],
    introSec: 3, restSec: 1, dazeSec: 1,
    cruisePx: 74, cruisePxPerSec: 22, // BONE-2
    crew: [3, 3, 4], crewMax: 6, crewShare: 0.03, crewSpreadDeg: 30, crewInPx: 14, crewSec: 1, // BONE-3
    mendSec: 3, mendShare: 0.03, // BONE-4
    boneLanes: [5, 5, 7], boneFanDeg: 30, boneWidePx: 12, boneWarnSec: 1.3, boneDamage: 15, // BONE-5
    skulls: [4, 4, 5], skullSalvos: 3, skullEverySec: 0.7, skullWarnSec: 1.2, skullPx: 22, skullDamage: 11, // BONE-6
  },
  giantMermaid: { // MERM rules
    name: 'The Giant Mermaid', firstLeg: 1, hpMult: 1.5,
    says: { song: 'Find the quiet water!', tail: 'Splashes! Sail aside!', bubbles: 'Pop her bubbles!', daze: 'She is out of breath! Hit her!', other: 'Hit the Giant Mermaid!' },
    touchDamage: 10, radiusPx: 18, coverRadiusPx: 24, sprite: 'giantMermaid', moves: 'sail',
    parts: { songBubble: { name: 'Song Bubble', touchDamage: 7, radiusPx: 9, coverRadiusPx: 10, sprite: 'songBubble', pxPerSec: 26 } },
    damageMult: [1, 1.2, 1.4],
    order: [['song', 'tail', 'bubbles'], ['song', 'tail', 'bubbles'], ['song', 'tail', 'bubbles', 'tail']],
    introSec: 3, restSec: 1, dazeSec: 1.8,
    cruisePx: 45, cruisePxPerSec: 20, // MERM-2
    notes: [2, 3, 4], noteSec: 1.7, quietDeg: 70, songMovePx: 30, songDamage: 13, // MERM-3
    splashRows: [1, 3, 3], splashFanDeg: 45, splashPx: 21, splashStepPx: 34, splashEverySec: 0.15, splashWarnSec: 1.1, splashDamage: 14, // MERM-4
    bubbles: [2, 3, 4], bubbleMax: 6, bubbleShare: 0.025, bubbleSpreadDeg: 35, bubbleInPx: 14, bubbleSec: 1, // MERM-5
  },
  poseidon: { // POS rules: on the last leg only, and the hardest
    name: 'Poseidon', firstLeg: 3, hpMult: 2,
    says: { tide: 'The sea parts! Get in the gap!', trident: 'His trident! Dodge!', storm: 'Lightning! Keep moving!', tritons: 'Tritons are coming!', wrath: 'Poseidon is angry!', daze: 'He is spent! Hit him now!', other: 'Hit Poseidon!' },
    touchDamage: 12, radiusPx: 20, coverRadiusPx: 27, sprite: 'poseidon', moves: 'sail',
    parts: { triton: { name: 'Triton', touchDamage: 6, radiusPx: 7, coverRadiusPx: 9, sprite: 'triton', pxPerSec: 36 } },
    damageMult: [1, 1.2, 1.4],
    order: [['trident', 'tide', 'tritons', 'storm', 'tide'], ['trident', 'tide', 'tritons', 'storm', 'tide'], ['trident', 'tide', 'tritons', 'storm', 'tide']],
    introSec: 3, restSec: 1, dazeSec: 1.8,
    cruisePx: 50, cruisePxPerSec: 24, // POS-2
    tides: [1, 2], tideSec: 1.8, partPx: 50, partMovePx: 28, partInPx: 40, tideDamage: 18, // POS-3 (pairs like this one: calm, angry)
    throws: [2, 3], throwEverySec: 1.2, throwWarnSec: 1.2, prongDeg: 28, prongPx: 16, prongDamage: 16, // POS-4
    rounds: [3, 4], roundEverySec: 0.7, boltWarnSec: 1.1, bolts: 6, boltPx: 20, boltDamage: 13, // POS-5
    tritons: 3, tritonMax: 6, tritonShare: 0.02, tritonSpreadDeg: 32, tritonInPx: 14, tritonSec: 1, // POS-6
    angryAt: 0.6, wrathSec: 1.5, angryRestSec: 0.5, // POS-7
  },
};
