// All game data in one object, so the engine gets every number from here.
import { run, leg, storm, port } from './run.js';
import { sim, view, spawn, crowd, limits, grid, fx } from './sim.js';
import { pad, gamepad } from './input.js';
import { hud } from './hud.js';
import { ship, stats } from './ship.js';
import { hulls, hullLevels } from './hulls.js';
import { look } from './looks.js';
import { badges } from './badges.js';
import { xp, gems, coins, pickup } from './xp.js';
import { gun, slots as weaponSlots, weapons, evo } from './weapons.js';
import { slots as crewSlots, crew } from './crew.js';
import { levelUp } from './levelup.js';
import { rarity, curses } from './rarity.js';
import { chest, foe, foes, healthPack, boss } from './enemies.js';
import { flotsam } from './flotsam.js';
import { terrain } from './terrain.js';
import { waves, wave, swarm, caps, coverage } from './waves.js';
import { whirl, arena, whirlBosses } from './whirl.js';
import { bounty } from './bounty.js';
import { hazards } from './hazards.js';
import { fittings } from './fittings.js';
import { captains } from './captains.js';
import { logbook } from './logbook.js';
import { tempest } from './tempest.js';
import { shop } from './shop.js';
import { openSea } from './opensea.js';
import { treasure } from './treasure.js';
import { tavern, highTide, wheel, bones, kegs, wager } from './tavern.js';
import { meta, save, playtest, update } from './meta.js';
import { account } from './account.js';
import { captain } from './captain.js';
import { foot, cave } from './cave.js';
import { island } from './island.js';
import { ports } from './ports.js';
import { cat } from './cat.js';
import { sound } from './sound.js';

export const DATA = {
  run, leg, storm, port,
  sim, view, spawn, crowd, limits, grid, fx,
  pad, gamepad, hud,
  ship, stats, hulls, hullLevels, look, badges,
  xp, gems, coins, pickup,
  gun, weapons, evo, crew, levelUp, rarity, curses,
  slots: { ...weaponSlots, ...crewSlots },
  chest, foe, foes, healthPack, boss, flotsam, terrain,
  waves, wave, swarm, caps, coverage,
  whirl, arena, whirlBosses, bounty, hazards, fittings, captains, tempest, logbook, openSea,
  treasure, shop, tavern, highTide, wheel, bones, kegs, wager, meta, save, playtest, update, account, captain,
  foot, cave, island, ports, cat, sound,
};
