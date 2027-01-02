// Wires the pure simulation to the browser: the fixed-timestep loop, input,
// the renderer, the HUD and the screens (title, pause, the level-up picker,
// the chest reveal, the Storm Front and Fort Barnacle banners, the port and
// the Shipwright, the tavern (tavern-ui.js), the Shipyard (shipyard-ui.js), the Ships screen (ships-ui.js), turn your phone, the results), and the save (save.js).
//
// URL options (for testing):
//   ?opensea=1    the Open Sea (OSEA-1); with &strength=hard at that strength (OSEA-20), otherwise at the first in the list
//   ?seed=7       which run to play (otherwise a fresh seed each run)
//   ?leg=2        start the run on leg 2 or 3 (for testing the later foes, the second port and the boss)
//   ?auto=1       autopilot steers
//   ?god=1        the ship can't sink
//   ?target=400   stress test: keep this many foes alive (ignores waves and caps)
//   ?weapon=chainShot:6  start with this weapon at this level (level 1 if left out; a list with commas works;
//                 an evolution's name, such as stormParrot, starts already evolved)
//   ?hull=frigate  sail this hull, owned or not, at level 0; ?hull=frigate:5 at level 5 (SHIP-1)
//   ?sea=chop       this sea, not the next in turn (SEA-1): swell, chop, clear or alive; only looks, so the run still counts
//   ?whirlboss=ghostAdmiral  the boss in the whirlpools (an id from web/data/whirl.js)
//   ?boss=145     start at the boss (the last leg), which has already been alive this many seconds
//   ?whirl=5       the whirlpool opens this many seconds into each leg
//   ?bounty=5      the Bounty Captain comes this many seconds in
//   ?wild=5        each leg's first rogue wave, spiky rocks and tornado come this many seconds in
//   ?fit=ramBow,extraSails  with these fittings on (FIT-1)
//   ?storm=3  at this Storm level (DIAL-1)
//   ?captain=nell, ?keep=mortar  with this captain and keepsake (CAPN-4, KEEP-4)
//   ?cave=3       go straight into the cave, as a test trip, at this level (with ?gun=grape, ?seed, ?god and ?auto)
//   ?port=cove    every port of the run is this one (PORT-6): sunny, lantern or cove
//   ?debug=1      show frames per second and counts
// A run with ?leg, ?auto, ?god, ?target, ?weapon, ?hull, ?boss, ?whirl, ?whirlboss, ?bounty, ?wild, ?fit, ?captain, ?keep or ?opensea is a test run: its doubloons are not banked.
import { createSpriteBank } from './sprites.js';
import { hpWords } from './hurt.js';
import { caveMouth } from '../art/sprites/foot.js';
import { DATA } from '../data/index.js';
import { createRun, command, offerInfo, shopRerollsLeft, shopBuysLeft, shopAllLocked, bossIndex, bossAge } from '../engine/sim.js';
import { bountyIndex, bountyLeft } from '../engine/bounty.js';
import { fittedOn, cleanFitted } from '../engine/fittings.js';
import { pickedCaptain, keepsakeOn, stowable } from '../engine/captains.js';
import { createCaptainsUI } from './captains-ui.js';
import { pickedStorm, stormOpen } from '../engine/tempest.js';
import { dayOf } from './cave.js';
import { createStormUI } from './tempest-ui.js';
import { createStrengthUI } from './strength.js';
import { createLogUI } from './logbook-ui.js';
import { keepRun, keptRun, takeUp, endKept, keptWords, endedWords, opensAt, NO_ROOM } from './midrun.js';
import { botInput, botPick, botPort } from '../engine/bot.js';
import { cardForm, weaponList } from './forms.js';
import { createLock, lockOpen, lockAllows, keyCard, cardText, tierText, curseList } from './picker.js';
import { chestText, chestHead, createRevealClock, revealTick, revealFor } from './chest.js';
import { browserStorage, playtestStorage, loadSave, isOldSave, loadSoundPrefs, saveSoundPrefs, cavesCard, backUp } from './save.js';
import { cleanXp, levelAt, featureOpen, featureOpensAt, lockedBosses } from '../engine/captain.js';
import { createVoyageUI, xpText } from './voyage.js';
import { createPlaytestUI, playtestOpts, playtestOn, playtestWords } from './playtest.js';
import { finishRun, resultText, isTestRun, startWeapons } from './results.js';
import { createFlow, flowEvent } from './flow.js';
import { createShipyardUI } from './shipyard-ui.js';
import { createShipsUI } from './ships-ui.js';
import { createFittingsUI } from './fittings-ui.js';
import { createHaulsUI } from './hauls-ui.js';
import { shipPicture } from './ship-sprites.js';
import { coins } from './shipyard.js';
import { wagerNotice } from './games-ui.js';
import { createTavernUI, TAVERN_MODES } from './tavern-ui.js';
import { createClock, createPace, advance } from './loop.js';
import { endMoment, wantsCalm } from './motion.js';
import { createInput, drawPad } from './input.js';
import { createGamepad } from './gamepad-ui.js';
import { createRenderer } from './render.js';
import { bossWords, arenaWords, whirlNotice, openSeaNotice, tideWords, bountyNotice, bountyWords, wildNotice, omenNotice, treasureNotice } from './hud.js';
import { levelOf } from '../engine/hulls.js';
import { riseShare } from './motion.js';
import { arenaLeft } from '../engine/whirl.js';
import { tideSoon, asksStrength } from '../engine/opensea.js';
import { runSec } from '../engine/rarity.js';
import { legToPrepare } from './seas.js';
import { waterOf } from './water.js';
import { createHold } from './hold.js';
import { createUpdateUI } from './update.js';
import { createBackupsUI } from './backups.js';
import { createAccount } from './account.js';
import { createAccountUI, accountLine, goesIn } from './account-ui.js';
import { cameBack } from './google.js';
import * as cloud from './cloud.js';
import { paintIcons, setIcon, iconFor, kindOf, setTier } from './icons.js';
import { createCaveUI } from './cave-ui.js';
import { createMuseumUI } from './museum.js';
import { createCombosUI } from './combos.js';
import { createCatUI } from './cat.js';
import { loadFoePics } from './foe-pics.js';
import { loadPeoplePics } from './foot-art.js';
import { loadBitPics } from './sea-art.js';
import { FINE, loadMenuPics } from './menu-art.js';
import { loadShipPics } from './ship-pics.js';
import { createIslandUI } from './island-ui.js';
import { createPortUI } from './port-ui.js';
import { portLines } from './ports.js';
import { portAt } from '../engine/ports.js';
import { createFullscreenUI } from './fullscreen.js';
import { createSound, wireSound } from './sound.js';
import { VERSION } from '../version.js';

const q = new URLSearchParams(location.search);
const [hullName, hullLevel] = (q.get('hull') || '').split(':');
const urlOpts = {
  seed: q.has('seed') ? Number(q.get('seed')) >>> 0 : null,
  leg: Number(q.get('leg') || 1),
  auto: q.get('auto') === '1',
  god: q.get('god') === '1',
  openSea: q.get('opensea') === '1', strength: q.get('strength'), // OSEA-1, OSEA-20
  target: Number(q.get('target') || 0),
  weapons: q.has('weapon') ? startWeapons(q.get('weapon'), DATA, DATA.slots.weapons + (((DATA.hulls[(q.get('hull') || '').split(':')[0]] || {}).special || {}).weaponSlots || 0)) : null,
  hull: Object.hasOwn(DATA.hulls, hullName) ? hullName : null, hullLevel: hullLevel || 0,
  bossAge: q.has('boss') ? Math.max(0, Number(q.get('boss')) || 0) : null,
  whirlBoss: q.get('whirlboss'),
  sea: DATA.look.waters.includes(q.get('sea')) ? q.get('sea') : null,
  whirl: q.has('whirl') ? Math.max(0, Number(q.get('whirl')) || 0) : null,
  bounty: q.has('bounty') ? Math.max(0, Number(q.get('bounty')) || 0) : null,
  wild: q.has('wild') ? Math.max(0, Number(q.get('wild')) || 0) : null,
  captain: q.get('captain'), keepsake: q.get('keep'), storm: q.has('storm') ? Number(q.get('storm')) || 0 : null,
  fittings: q.has('fit') ? cleanFitted(DATA, q.get('fit').split(',')) : null,
  cave: q.has('cave') ? Math.max(1, Number(q.get('cave')) || 1) : 0, gun: q.get('gun'),
  port: DATA.ports.deck.includes(q.get('port')) ? q.get('port') : '',
  debug: q.get('debug') === '1',
};
if (urlOpts.bossAge != null) urlOpts.leg = DATA.run.legs;
let opts = urlOpts; // playtest mode adds to them (playtest.js)

const $ = id => document.getElementById(id);
const HZ = DATA.sim.tickHz;
const flow = createFlow();
const clock = createClock(HZ);
await Promise.all([loadFoePics(), loadShipPics(), loadPeoplePics(), loadBitPics(), loadMenuPics()]); // LOOK-6, LOOK-7, LOOK-9, LOOK-10, LOOK-12
const renderer = createRenderer($('game'), DATA);
const storage = playtestStorage(browserStorage(), DATA); // the phone's, or a copy in memory (TEST-4)
backUp(storage, DATA, VERSION, dayOf(new Date())); // SAFE-2: before anything else touches it
let save = loadSave(storage, DATA);
// Sound and music (SND rules): it only listens.
const sound = createSound({ data: DATA, prefs: loadSoundPrefs(browserStorage(), DATA), keep: p => saveSoundPrefs(browserStorage(), DATA, p) });
wireSound(sound);
let sim = newRun(opts.leg);
const nextWater = () => opts.sea || waterOf(DATA, save); // SEA-1
renderer.setWater(nextWater());

function newRun(leg, openSea = opts.openSea, strength = opts.strength) {
  // The browser may pick a fresh seed; the engine itself never uses randomness.
  const seed = opts.seed ?? ((Math.random() * 2 ** 32) >>> 0);
  return createRun(DATA, { seed, leg, openSea, strength, god: opts.god, portGold: opts.portGold, stressTarget: opts.target, bossAge: opts.bossAge, whirlSec: opts.whirl, whirlBoss: opts.whirlBoss, lockedBosses: opts.auto ? [] : lockedBosses(DATA, save.captainXp), bountySec: opts.bounty, noBounty: opts.bounty == null && !opts.auto && !featureOpen(DATA, save.captainXp, 'bounty'), wildSec: opts.wild, fittings: opts.fittings || (opts.auto ? [] : fittedOn(DATA, save)), storm: opts.storm != null ? opts.storm : opts.auto ? 0 : pickedStorm(DATA, save), captain: opts.captain || (opts.auto ? null : pickedCaptain(DATA, save)), keepsake: opts.keepsake || (opts.auto ? null : keepsakeOn(DATA, save)), weapons: opts.weapons, ranks: opts.auto ? {} : save.ranks, guns: save.guns, hull: opts.hull || (opts.auto ? null : save.hull), hullLevel: opts.hull ? opts.hullLevel : opts.auto ? 0 : levelOf(DATA, save, save.hull) }); // META-5, HULL-3; the autopilot sails the Sloop with 0 ranks, like `npm run simulate`
}

const input = createInput(DATA.pad, {
  canStartPad: () => flow.mode === 'play' || flow.mode === 'cave' || flow.mode === 'island' || portUI.walking,
  onPauseButton: () => { flowEvent(flow, 'pauseButton'); input.reset(); },
  onPauseKey: () => { flowEvent(flow, 'pauseKey'); input.reset(); },
  onKey: e => {
    const k = keyCard(e.code);
    if (flow.mode === 'island') { if (islandUI.key(e)) e.preventDefault(); }
    else if (portUI.walking) { if (portUI.key(e)) e.preventDefault(); }
    else if (flow.mode === 'cave') { if (caveUI.key(e)) e.preventDefault(); }
    else if (k >= 0 && flow.mode === 'levelUp' && !e.repeat) { cardTap(k); e.preventDefault(); } // LVL-6
    else if (flow.mode === 'chest' && (e.code === 'Enter' || e.code === 'Space') && !e.repeat) { closeChest(); e.preventDefault(); } // CHEST-3
    else if (k >= 0 && flow.mode === 'wheelPick' && !e.repeat) { tavernUI.pick(k); e.preventDefault(); } // the Free Upgrade cards
    else if (e.repeat && (TAVERN_MODES.includes(flow.mode) || flow.mode === 'port' || flow.mode === 'shop' || flow.mode === 'shipyard' || flow.mode === 'ships' || flow.mode === 'fittings' || flow.mode === 'hauls' || flow.mode === 'captains' || flow.mode === 'storm' || flow.mode === 'strength' || flow.mode === 'log' || flow.mode === 'bottle' || flow.mode === 'voyage' || flow.mode === 'museum' || flow.mode === 'combos' || flow.mode === 'cat' || flow.mode === 'full' || flow.mode === 'move' || flow.mode === 'account' || flow.mode === 'backups' || flow.mode === 'update' || flow.mode === 'caveStart') && (e.code === 'Enter' || e.code === 'Space')) e.preventDefault(); // a held key never plays or buys twice
  },
});

// --- The chest reveal (CHEST rules; the reward is already applied, CHEST-3) ---
// Its clock counts only while it is on screen (chest.js), so turning the phone
// upright doesn't close it.
const revealClock = createRevealClock();
function renderChest() {
  const r = sim.reveals[0];
  if (!r) return;
  const t = chestText(DATA, r);
  $('chesthead').textContent = chestHead(r);
  renderPrizes(r.items || []);
  $('chesttitle').textContent = t.title;
  $('chesttag').textContent = t.tag;
  $('chestwhat').textContent = t.body;
  setIcon($('chesticon'), iconFor(r)); // Heron's icons (art pass 3)
  $('chest').dataset.kind = kindOf(r); setTier($('chest').querySelector('.prize'), r.item, r.kind === 'upgrade' ? tierText(DATA, r.item) : '');
}
// CHEST-7: three or five prizes side by side, each coming up out of the chest after the last.
function renderPrizes(items) {
  $('chestmore').hidden = !items.length; $('chestmore').parentElement.classList.toggle('many', items.length > 0);
  $('chest').querySelector('.prize:not(.small)').hidden = items.length > 0;
  $('chestmore').replaceChildren(...items.map((item, k) => {
    const el = document.createElement('div'), pic = document.createElement('canvas'), b = document.createElement('b'), i = document.createElement('i'), t = cardText(DATA, item), what = document.createElement('span');
    el.className = 'prize small'; el.dataset.kind = kindOf(item); el.style.animationDelay = `${k * 0.12}s`;
    pic.className = 'icon'; pic.dataset.scale = '2'; setIcon(pic, iconFor(item)); b.textContent = t.title; i.textContent = t.tag; what.textContent = t.body; what.className = 'what';
    el.append(pic, b, i, what); setTier(el, item, tierText(DATA, item));
    return el;
  }));
}
// One tap ends the reveal (CHEST-3); the next chest's reveal or a waiting level-up follows.
function closeChest() {
  if (flow.mode !== 'chest' || sim.mode !== 'chest') return;
  command(sim, 'closeChest');
  if (sim.mode === 'chest') { renderChest(); return; }
  flowEvent(flow, 'chestClosed');
  input.reset();
  clock.acc = 0;
}
$('chest').addEventListener('click', closeChest); // the whole screen, "Sail on" included

// --- The level-up picker (LVL rules; the engine decides, this only shows it) ---
const lock = createLock(DATA.levelUp.inputLockSec); // LVL-1
let shownPicker = 0, banishing = false;
const nowSec = () => performance.now() / 1000;
const cardBtns = [...document.querySelectorAll('#levelup .card')];

function renderPicker() {
  const pk = sim.picker;
  if (!pk) return;
  if (pk.id !== shownPicker) { shownPicker = pk.id; banishing = false; lockOpen(lock, nowSec()); }
  cardBtns.forEach((btn, i) => {
    const c = pk.cards[i];
    btn.hidden = !c;
    if (!c) return;
    const t = cardText(DATA, c);
    btn.querySelector('b').textContent = t.title;
    btn.querySelector('i').textContent = t.tag;
    btn.querySelector('.what').textContent = t.body; btn.querySelector('.form').textContent = cardForm(DATA, sim, c); // EVO-16
    setIcon(btn.querySelector('canvas'), iconFor(c));
    btn.dataset.kind = kindOf(c); setTier(btn, c, tierText(DATA, c));
    btn.disabled = banishing && (c.kind === 'patchHull' || c.kind === 'goldPouch'); // LVL-9: fill-ins can't be banished
  });
  $('reroll').textContent = `Reroll (${sim.rerolls})`;
  $('reroll').disabled = sim.rerolls <= 0; // LVL-7: off at 0
  $('banish').textContent = banishing ? 'Cancel banish' : `Banish (${sim.banishes})`;
  $('banish').disabled = sim.banishes <= 0 && !banishing;
  $('banish').classList.toggle('on', banishing);
  $('skip').textContent = `Skip (+${DATA.levelUp.skipGold} gold)`;
  $('levelup').classList.toggle('banishing', banishing);
  $('pickhint').textContent = banishing ? 'Tap the card to banish for the rest of the run.' : 'Pick one (or keys 1 to 3).';
}

function pickerDo(cmd, arg) {
  if (flow.mode !== 'levelUp' || !lockAllows(lock, nowSec())) return; // LVL-1
  command(sim, cmd, arg);
  afterPicker();
}
function afterPicker() {
  banishing = false;
  if (sim.mode === 'levelUp') renderPicker();
  else if (flow.mode === 'levelUp') { flowEvent(flow, 'picked'); input.reset(); clock.acc = 0; }
}
function cardTap(i) {
  if (banishing) { banishing = false; pickerDo('banish', i); renderPicker(); }
  else pickerDo('pick', i);
}
cardBtns.forEach((btn, i) => btn.addEventListener('click', () => cardTap(i)));
$('reroll').addEventListener('click', () => pickerDo('reroll'));
$('skip').addEventListener('click', () => pickerDo('skip'));
$('banish').addEventListener('click', () => {
  if (flow.mode !== 'levelUp' || !lockAllows(lock, nowSec())) return;
  banishing = !banishing && sim.banishes > 0;
  renderPicker();
});

// --- The Cursed Treasure (TREA rules): the gift and its price side by side ---
function renderTreasure() {
  const t = sim.treasure, d = DATA.treasure, g = $('treasuregift'), c = $('treasurecurse'), words = cardText(DATA, t.item), hunt = t.curse === 'hunter';
  g.querySelector('b').textContent = words.title; g.querySelector('i').textContent = words.tag; g.querySelector('.what').textContent = words.body;
  setIcon(g.querySelector('canvas'), iconFor(t.item)); g.dataset.kind = kindOf(t.item); setTier(g, t.item, tierText(DATA, t.item));
  c.querySelector('b').textContent = hunt ? 'You are hunted' : 'It bites'; setIcon(c.querySelector('canvas'), hunt ? 'wanted' : 'storm');
  c.querySelector('.what').textContent = hunt ? `A big foe comes for you at once and stays ${d.huntSec} seconds. It carries no chest.` : `You lose ${Math.round(100 * d.hullShare)}% of your full hull. It can’t sink you.`;
}
function treasureDone() { flowEvent(flow, 'treasureDone'); input.reset(); clock.acc = 0; }
for (const [id, cmd] of [['treasuretake', 'treasureTake'], ['treasureleave', 'treasureLeave']]) $(id).addEventListener('click', () => { if (flow.mode !== 'treasure' || !lockAllows(lock, nowSec())) return; if (command(sim, cmd).ok) treasureDone(); });

// The Cursed Treasure's banners (TREA-5).
let treasureSaid = '';
function treasureBanner() {
  const n = sim.mode === 'over' || sim.mode === 'port' || sim.arena || sim.phase !== 'waves' ? null : treasureNotice(sim), key = n ? `${sim.seed}:${n.key}` : '';
  if (!n || key === treasureSaid) return;
  treasureSaid = key; noticeLeft = DATA.hud.noticeSec;
  $('legendtitle').textContent = n.title; $('legendtext').textContent = n.text;
  $('legend').classList.remove('boss'); setIcon($('legendicon'), 'chestOpen');
}

// --- The Storm Front and Fort Barnacle banners (play goes on under them) ---
// noticeLeft is the banner's play time left; it shows only during play, so a
// pause, picker, chest or rotate screen hides it and its clock waits.
let noticeFor = '', noticeLeft = 0;
const syncNotice = () => { const off = !(noticeLeft > 0 && flow.mode === 'play'); if ($('legend').hidden === off) return; $('legend').hidden = off; const top = off ? 0 : $('legend').getBoundingClientRect().top; renderer.cover(top > innerHeight / 2 ? innerHeight - top : 0); }; // STORM-8: the arrow stays above a banner at the bottom
function showNotice() {
  noticeFor = `${sim.seed}:${sim.leg}`;
  const storm = sim.phase === 'storm';
  noticeLeft = storm ? DATA.hud.noticeSec : DATA.boss.introSec; // gone before the first attack shows (BOSS-8)
  $('legendtitle').textContent = storm ? `Leg ${sim.leg} survived!` : `${DATA.boss.name}!`;
  $('legendtext').textContent = storm ? 'The Storm Front is coming. Sail for the Port Buoy (follow the arrow) before the storm wall catches you.' : 'It\'s coming up! Stay out of the red water, and sink it to win the run.';
  $('legend').classList.toggle('boss', !storm);
  setIcon($('legendicon'), storm ? 'storm' : 'boss');
  syncNotice();
}
// The whirlpool's banners: it opens, the boss, and how it ended (WHIRL-2, WHIRL-14, WHIRL-15).
const told = new Set(); // what these banners have said this run, each once
function whirlBanner() {
  const n = sim.mode === 'over' || sim.phase === 'storm' || sim.phase === 'boss' ? null : whirlNotice(DATA, sim), key = n ? `${sim.seed}:${n.key}` : '';
  if (!n || told.has(key)) return;
  told.add(key);
  noticeLeft = DATA.hud.noticeSec;
  $('legendtitle').textContent = n.title; $('legendtext').textContent = n.text;
  $('legend').classList.toggle('boss', n.boss);
  setIcon($('legendicon'), n.icon);
}

// OSEA-3, OSEA-6: the tide turns, and the Floating Market is here.
function openSeaBanner() {
  const n = sim.mode !== 'sea' || sim.arena ? null : openSeaNotice(DATA, sim), key = n ? `${sim.seed}:${n.key}` : '';
  if (!n || told.has(key)) return;
  told.add(key);
  noticeLeft = DATA.hud.noticeSec;
  $('legendtitle').textContent = n.title; $('legendtext').textContent = n.text;
  $('legend').classList.remove('boss');
  setIcon($('legendicon'), n.icon);
}

// The Bounty Captain's banners: they come, and how it ended (BNTY-6).
let bountySaid = '';
function bountyBanner() {
  const n = sim.mode === 'over' || sim.mode === 'port' || sim.phase === 'storm' || sim.arena ? null : bountyNotice(DATA, sim), key = n ? `${sim.seed}:${n.key}` : '';
  if (!n || key === bountySaid) return;
  bountySaid = key;
  noticeLeft = DATA.hud.noticeSec;
  $('legendtitle').textContent = n.title; $('legendtext').textContent = n.text;
  $('legend').classList.remove('boss');
  setIcon($('legendicon'), 'wanted');
}

// CURSE-8: the Last Plank has just saved the ship.
let plankSaid = null;
function plankBanner() {
  if (!sim.plankUsed || plankSaid === sim) return;
  plankSaid = sim; noticeLeft = DATA.hud.noticeSec;
  $('legendtitle').textContent = 'The Last Plank holds!'; $('legendtext').textContent = `You are back with ${Math.round(sim.stats.lastPlank * 100)}% of your hull. It works only once.`;
  $('legend').classList.remove('boss');
  setIcon($('legendicon'), 'carpenter');
}

// The Bounty Wager's banners (WAGE-4).
let wagerSaid = '';
function wagerBanner() {
  const n = sim.mode === 'over' || sim.mode === 'port' ? null : wagerNotice(DATA, sim), key = n ? `${sim.seed}:${n.key}` : '';
  if (!n || key === wagerSaid) return;
  wagerSaid = key; noticeLeft = DATA.hud.noticeSec;
  $('legendtitle').textContent = n.title; $('legendtext').textContent = n.text;
  $('legend').classList.remove('boss');
  setIcon($('legendicon'), 'wanted');
}

// The wild seas' banners (WILD-7), each once a run (the wave's and the tornado's once a leg; every wave's on the Open Sea).
const wildSaid = new Set();
function wildBanner() {
  const n = sim.mode === 'over' || sim.mode === 'port' || sim.phase !== 'waves' ? null : omenNotice(DATA, sim) || wildNotice(sim), key = n ? `${sim.seed}:${n.key}` : '';
  if (!n || wildSaid.has(key)) return;
  wildSaid.add(key);
  noticeLeft = DATA.hud.noticeSec;
  $('legendtitle').textContent = n.title; $('legendtext').textContent = n.text;
  $('legend').classList.toggle('boss', n.key === 'omen');
  setIcon($('legendicon'), n.key === 'omen' ? 'boss' : 'storm');
  if (n.key === 'omen') sound.play('thunder');
}

// --- The port and the Shipwright (PORT and SHOP rules; the engine decides) ---
const offerEls = [];
for (let k = 0; k < DATA.shop.offers; k++) {
  const el = document.createElement('div');
  el.className = 'offer';
  el.innerHTML = '<canvas class="icon" data-scale="2" aria-hidden="true"></canvas><b></b><i></i><span class="what"></span><span class="form"></span><div class="buttons"><button class="buy">Buy</button><button class="lock">Lock</button></div>';
  el.querySelector('.buy').addEventListener('click', () => shopDo('buy', k));
  el.querySelector('.lock').addEventListener('click', () => shopDo('lock', k));
  $('offers').append(el);
  offerEls.push(el);
}
const hullText = p => `hull ${Math.round(p.hull)}/${Math.round(p.maxHull)}`;
const bottleThere = () => !sim.stowed && !isTestRun(opts) && stowable(DATA, sim, save).length > 0; // KEEP-1: a test run keeps nothing
function renderPort() {
  const l = portLines(DATA, sim, tavernUI.note());
  $('porttitle').textContent = l.title;
  // Three short lines on a parchment card (it also keeps the ship, drawn at the screen's centre, out from under the words).
  $('porttext').replaceChildren(...[l.repaired, l.has, l.next, ...(l.paid ? [l.paid] : [])].map(t => { const el = document.createElement('span'); el.textContent = t; return el; }));
  $('bottlebtn').hidden = !bottleThere();
  $('tavernlabel').textContent = sim.tavern && sim.tavern.picker ? 'Tavern (pick waiting)' : 'Tavern';
}
// The final form's name and the rest of the line apart: a small phone's shop shows the name alone (EVO-16).
function setForm(el, words) {
  const [, name, rest] = words.match(/^([^:,]*)(.*)$/), more = document.createElement('span');
  more.className = 'rest'; more.textContent = rest; el.replaceChildren(name, more); el.hidden = !words; el.classList.toggle('grows', rest.startsWith(':'));
}
function renderShop() {
  const p = sim.ship;
  const waiting = sim.tavern && sim.tavern.picker; // the Free Upgrade comes first
  const buys = shopBuysLeft(sim); // SHOP-7
  $('shoptext').textContent = `${p.gold} gold · ${hullText(p)} · ${buys ? `${buys} of ${DATA.shop.buysPerPort} buys left` : 'No buys left at this port'}${waiting ? ' · Pick your Free Upgrade in the Tavern before you buy' : ''}`;
  const left = shopRerollsLeft(sim), rp = DATA.shop.rerollBase; // SHOP-5
  offerEls.forEach((el, k) => {
    const o = offerInfo(sim, k);
    el.classList.toggle('sold', !o);
    el.classList.toggle('locked', !!(o && o.locked));
    const t = o ? cardText(DATA, o.item) : { title: 'Sold', tag: '', body: left && buys ? 'Reroll for a new offer.' : 'No more here at this port.' };
    el.querySelector('b').textContent = t.title;
    el.querySelector('i').textContent = t.tag;
    el.querySelector('.what').textContent = t.body; setForm(el.querySelector('.form'), o ? cardForm(DATA, sim, o.item) : '');
    setIcon(el.querySelector('canvas'), o ? iconFor(o.item) : '');
    el.dataset.kind = o ? kindOf(o.item) : ''; setTier(el, o && o.item, tierText(DATA, o && o.item));
    const buy = el.querySelector('.buy'), lock = el.querySelector('.lock');
    buy.textContent = o ? `Buy (${o.price} gold)` : 'Sold';
    buy.disabled = !o || !o.canBuy; // GOLD-3, LVL-10
    lock.textContent = o && o.locked ? 'Locked' : 'Lock';
    lock.disabled = !o;
    lock.classList.toggle('on', !!(o && o.locked));
  });
  $('shopreroll').textContent = !left ? 'Reroll used' : shopAllLocked(sim) ? 'All locked' : `Reroll (${rp} gold)`;
  $('shopreroll').disabled = !left || !buys || shopAllLocked(sim) || rp > p.gold;
  $('repair').textContent = `Repair +${DATA.shop.repairHull} hull (${DATA.shop.repairPrice} gold)`;
  $('repair').disabled = p.hull >= p.maxHull || DATA.shop.repairPrice > p.gold;
}
function shopDo(cmd, arg) {
  if (flow.mode !== 'shop') return;
  command(sim, cmd, arg);
  renderShop();
}
function openShop() { if (flowEvent(flow, 'shop') === 'shop') { renderShop(); focusFirst('shop'); } }
function backToPort() { flowEvent(flow, 'shopBack'); }
function castOff() {
  if (flow.mode !== 'port' && flow.mode !== 'shop') return;
  if (command(sim, 'castOff').error) return;
  tavernUI.clearNote();
  flowEvent(flow, 'castOff');
  input.reset();
  clock.acc = 0;
}
// The tavern's screens (TAV, HT and WHL rules).
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const tavernUI = createTavernUI({ data: DATA, getSim: () => sim, flow, focusFirst, reducedMotion: () => calm.matches, hear: sound.play });
$('tavern').addEventListener('click', () => tavernUI.open());
$('shipwright').addEventListener('click', openShop);
$('listcastoff').addEventListener('click', castOff);
$('shopback').addEventListener('click', backToPort);
$('shopreroll').addEventListener('click', () => shopDo('shopReroll'));
$('repair').addEventListener('click', () => shopDo('repair'));
// PORT-5: the port to walk about in. The list's buttons above open the same things.
const IN_PORT = ['port', 'shop', 'bottle', ...TAVERN_MODES];
const portUI = createPortUI({ data: DATA, flow, canvas: $('game'), input, getSim: () => sim, getSave: () => save, inPort: m => IN_PORT.includes(m), hear: sound.play, note: () => tavernUI.note(),
  forced: () => opts.port, offers: id => id !== 'bottle' || bottleThere(),
  open: { shipwright: openShop, tavern: () => tavernUI.open(), bottle: () => $('bottlebtn').click(), castOff } });
// The autopilot uses the port the same way as `npm run simulate` (bot.js).
function botInPort() {
  const b = botPort(sim);
  if (b.cmd === 'castOff') { castOff(); return; }
  command(sim, b.cmd, b.arg);
}

// --- The run's end: bank the doubloons (not for a test run), then show the results (RUN-8, RUN-9) ---
let endLeft = 0; // ANIM-6: seconds until the results show; the doubloons are banked before
let coinLine = () => ''; // the results' doubloons line, with the bank as it is now
function endOfRun() {
  atSea = false;
  const xpBefore = xpNow();
  const { results: r, save: s, banked, saved, badge } = finishRun(sim, storage, DATA, { bank: !isTestRun(opts), day: dayOf(new Date()), id: runId });
  save = s; release();
  const t = resultText(DATA, r, s, banked, saved);
  coinLine = () => resultText(DATA, r, save, banked, saved).doubloons;
  $('overtitle').textContent = t.title;
  $('overtext').textContent = t.line;
  $('overgold').textContent = t.gold;
  $('overbadge').textContent = badge; $('overbadge').hidden = !badge; // BDG-6
  $('overcoins').textContent = t.doubloons;
  const x = xpText(DATA, r, xpBefore, banked, saved);
  caveNews = x.up !== '' && !featureOpen(DATA, xpBefore, 'caves') && cavesOpen(); // CAVE-20
  $('overxp').textContent = x.line; $('overup').textContent = x.up; $('overup').hidden = !x.up;
  $('overseed').textContent = t.seed;
  const body = $('overdmg').querySelector('tbody');
  body.replaceChildren(...t.damage.map((x, i) => {
    const tr = document.createElement('tr');
    for (const v of [x.name, x.total, x.perSec]) { const td = document.createElement('td'); td.textContent = v; tr.append(td); }
    const ic = document.createElement('canvas'); ic.dataset.scale = '1'; ic.className = 'icon'; ic.setAttribute('aria-hidden', 'true');
    setIcon(ic, r.damage[i].id);
    tr.firstChild.prepend(ic);
    return tr;
  }));
  $('overdmg').classList.toggle('many', r.damage.length > 9); // up to 12 rows once every weapon has evolved
  $('over').classList.toggle('win', r.ending === 'victory');
  const win = r.ending === 'victory';
  $('overicon').dataset.scale = win ? '2' : '4'; // a treasure chest, or a skull
  $('overicon').dataset.shown = '';
  setIcon($('overicon'), win ? 'chestOpen' : 'hudSunk');
  noticeLeft = 0; syncNotice();
  endLeft = endMoment(r.ending, wantsCalm());
  flowEvent(flow, 'runOver');
  showBank();
}
const titleLine = $('titleline').textContent; let account = null, accountUI = null; // made further down
let endedLine = '';
// SAFE-7: made further down. SAFE-6: should that fail, the game goes on without the button, and still keeps its copy for offline play.
let updateUI = { ready: '', show() {}, look() {}, start() {}, open() { if (navigator.serviceWorker) navigator.serviceWorker.register('./sw.js').catch(() => {}); } };
const asked = () => !!account && ['ask', 'whose'].includes(account.view().state); // ACCT-4, ACCT-9: the player's answer comes before a run that may be somebody else's
const showBank = () => {
  voyageUI.title();
  $('titleline').textContent = isOldSave(storage, DATA) ? 'New: captain levels, and a fresh start on the raft. Your doubloons and paint stay.' : asked() ? `${accountLine(account.view().state)}${waiting() ? ' A run is waiting.' : ''}` : waiting() ? `A run is waiting. Set sail to go on with it.${updateUI.ready ? ' An update comes when it is over.' : ''}` : endedLine || (account && accountLine(account.view().state)) || titleLine; // CPT-8
  $('accountbtn').hidden = !cloud.cloudReady(); if (account) account.changed(); updateUI.show(); // ACCT-3, SAFE-7
  $('stormbtn').hidden = !stormOpen(DATA, save); $('stormbtn').textContent = `Storm ${pickedStorm(DATA, save)}`; $('stormbtn').setAttribute('aria-label', `Storm level ${pickedStorm(DATA, save)}: change it`); // DIAL-4
  $('bank').textContent = `${coins(save.doubloons)} ${opts.playtest ? 'to play with' : 'banked'}`;
  shipPicture($('titleship'), DATA, opts.hull || save.hull, save.paint, 2); // the picked ship on the title (HULL-2, LOOK-3)
};
const xpNow = () => cleanXp(save.captainXp);
const voyageUI = createVoyageUI({ data: DATA, flow, getXp: xpNow }); // the Voyage log (CPT-7)
showBank();

// RUN-9: every line and button of the results is whole on the screen. Where the usual layout is too tall for what this run has to tell, the tight one shows.
function fitOver() {
  const o = $('over'); if (o.hidden) return;
  o.classList.remove('tight');
  const s = getComputedStyle(o), room = o.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom);
  o.classList.toggle('tight', o.lastElementChild.getBoundingClientRect().bottom - o.firstElementChild.getBoundingClientRect().top > room + 0.5);
}

// The Shipyard (META rules), from the title and the results; every change is saved at once.
const shipyardUI = createShipyardUI({ data: DATA, storage, flow, getSave: () => save, setSave: s => { save = s; showBank(); } });
for (const btn of document.querySelectorAll('[data-yard]')) btn.addEventListener('click', () => shipyardUI.open());
// The Ships screen (HULL and LOOK rules), from the title and the Shipyard, the same way.
const shipsUI = createShipsUI({ data: DATA, storage, flow, getSave: () => save, setSave: s => { save = s; showBank(); } });
const haulsUI = createHaulsUI({ data: DATA, storage, flow, getSave: () => save, setSave: s => { save = s; showBank(); } });
const logUI = createLogUI({ data: DATA, flow, getSave: () => save });
const stormUI = createStormUI({ data: DATA, storage, flow, getSave: () => save, setSave: s => { save = s; showBank(); } });
const captainsUI = createCaptainsUI({ data: DATA, storage, flow, getSave: () => save, setSave: s => { save = s; showBank(); }, getSim: () => sim });
const fittingsUI = createFittingsUI({ data: DATA, storage, flow, getSave: () => save, setSave: s => { save = s; showBank(); } });
for (const btn of document.querySelectorAll('[data-ships]')) btn.addEventListener('click', () => shipsUI.open());

// Playtest mode (TEST rules), from the version number on the title.
createPlaytestUI({ flow, apply(p, was) {
  opts = playtestOpts(DATA, urlOpts, p);
  if (!playtestOn(p)) storage.useReal();
  else if (!playtestOn(was) || p.rich !== was.rich || p.open !== was.open) storage.useCopy(p.rich, p.open); // a fresh copy of the real save
  save = loadSave(storage, DATA);
  $('testnote').textContent = playtestWords(p);
  $('testnote').hidden = !playtestOn(p);
  showBank();
} });

// Full screen and moving progress (FULL and CODE rules), from the title.
const fullUI = createFullscreenUI({ data: DATA, flow, storage, isTest: () => !!opts.playtest, getSave: () => save, setSave: s => { save = s; showBank(); }, hasAccount: () => goesIn(account.state()), today: () => dayOf(new Date()) });
createBackupsUI({ data: DATA, flow, storage, isTest: () => !!opts.playtest, getSave: () => save, setSave: s => { save = s; showBank(); fullUI.here(); }, hasAccount: () => goesIn(account.state()), today: () => dayOf(new Date()) }); // SAFE-3
// Accounts (ACCT rules). A test run or playtest mode sends and takes nothing; in a cave nothing is taken.
account = createAccount({ data: DATA, storage, cloud, version: VERSION, today: () => dayOf(new Date()), isOff: () => isTestRun(opts) || !cloud.cloudReady(), canTake: () => !caveMode(),
  onSave: s => { save = s; showBank(); }, onNew: s => { save = s; endedLine = ''; showBank(); release(); }, onChange: () => { showBank(); accountUI.show(); } });
accountUI = createAccountUI({ data: DATA, storage, cloud, flow, account, isTest: () => !!opts.playtest, getSave: () => save, hasRun: () => !!waiting() });
addEventListener('online', () => account.look());
document.addEventListener('visibilitychange', () => { if (!document.hidden) account.look(); });

// The cave, on foot (CAVE rules).
const caveUI = createCaveUI({ data: DATA, flow, canvas: $('game'), input, getOpts: () => opts, focusFirst, storage, hear: sound.cave, getSave: () => save, setSave: s => { save = s; showBank(); } });
let caveNews = false; // CAVE-20: this run opened the caves, and the card hasn't shown yet
let cardTried = false; // once a visit at most
const cardShown = mark => cavesCard(storage, mark);
const cardDue = () => cavesOpen() && !save.cave && levelAt(DATA, xpNow()) < DATA.captain.cavesCardBelow && !cardShown();
function paintNews() { const c = $('newspic'), s = FINE.caveMouth || caveMouth, f = s.frames[0]; if (c.width === s.w) return; c.width = s.w; c.height = s.h; c.getContext('2d').drawImage(createSpriteBank().get(f), 0, 0); }
$('newsgo').addEventListener('click', () => flowEvent(flow, 'newsGo')); $('newslater').addEventListener('click', () => flowEvent(flow, 'newsBack'));
const cavesOpen = () => featureOpen(DATA, xpNow(), 'caves'); // CAVE-20
// The start island (ISLE rules): each place opens the screen the title's buttons do.
const museumUI = createMuseumUI({ data: DATA, flow, getSave: () => save }); // CAVE-36
const combosUI = createCombosUI({ data: DATA, flow, getSave: () => save }); // ISLE-8
const catUI = createCatUI({ data: DATA, storage, flow, getSave: () => save, setSave: s => { save = s; showBank(); } }); // CAT-2
const islandUI = createIslandUI({ data: DATA, flow, canvas: $('game'), input, getSave: () => save, getHull: () => opts.hull || save.hull,
  sea: { draw: (g, x, y, w, h, sec, slow) => renderer.isleSea(g, x, y, w, h, sec, nextWater(), slow), free: renderer.freeIsleSea }, // ISLE-9
  open: { sail: () => start(opts.leg), ships: () => shipsUI.open(), shipyard: () => shipyardUI.open(), voyage: () => flowEvent(flow, 'voyage'), museum: () => flowEvent(flow, 'museum'), gunner: () => flowEvent(flow, 'combos'), cat: () => { if (flowEvent(flow, 'cat') === 'cat') catUI.open(); }, cave: () => flowEvent(flow, cavesOpen() ? 'cave' : 'voyage') },
  shut: id => (id === 'cave' && !cavesOpen() ? `Opens at level ${featureOpensAt(DATA, 'caves')}` : '') });

// Keyboard: a new screen puts its first working button in focus, so Tab and Enter work.
function focusFirst(id) {
  const all = [...$(id).querySelectorAll('button')].filter(x => !x.disabled && x.offsetParent);
  const b = all.find(x => !x.closest('header')) || all[0]; // a header holds Back and Leave: last choice
  if (b) b.focus({ preventScroll: true });
}

// The run in progress on the phone (MID rules). A test run keeps nothing and sees nothing.
function waiting() { return isTestRun(opts) ? null : keptRun(storage, DATA, VERSION); }
let runId = ''; // MID-4: this run's own id, so that it is paid once
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
// SAFE-1: the phone keeps this version for as long as a run is on or waiting; then an update that has arrived may start.
const hold = createHold(globalThis.caches, VERSION);
function release() { if (!isTestRun(opts)) hold.set(!!waiting()).then(() => updateUI.look()); } // another window's run may still be waiting
let atSea = false; // a run is on: from Set sail to its results
function putAway() { if (atSea && !isTestRun(opts)) keepRun(storage, DATA, sim, { id: runId, version: VERSION, day: dayOf(new Date()) }) && hold.set(true); }
function endWaiting() { const r = endKept(storage, DATA, VERSION); if (r) { save = r.save; showBank(); } release(); return r; }
try { updateUI = createUpdateUI({ data: DATA, flow, hold, off: () => isTestRun(opts), getRun: waiting, endRun: endWaiting, onChange: () => showBank() }); } catch (e) { console.warn(e); } // SAFE-7 to SAFE-9
$('keptgo').addEventListener('click', () => {
  if (flow.mode !== 'kept') return;
  const k = waiting(), s = takeUp(storage, DATA, VERSION);
  begin(s || newRun(opts.leg), s ? k.id : newId());
  if (!s) return;
  for (const ev of opensAt(s)) flowEvent(flow, ev);
});
$('keptend').addEventListener('click', () => {
  if (flow.mode !== 'kept') return;
  const r = keptStuck ? null : endWaiting();
  if (r && !r.saved) { keptStuck = true; $('keptpays').textContent = `Its ${r.doubloons} doubloons couldn't be banked: ${NO_ROOM} It is still waiting.`; $('keptend').textContent = 'Start anew without them'; return; }
  if (flowEvent(flow, 'sail') !== 'sail') begin(newRun(opts.leg)); // OSEA-1
});
for (const [id, openSea] of [['saillegs', false], ['sailopen', true]]) $(id).addEventListener('click', () => { if (flow.mode === 'sail') start(opts.leg, openSea); });
$('sailend').textContent = fmtTime(DATA.openSea.change.leg.durationSec.reduce((a, b) => a + b));
$('sailback').addEventListener('click', () => flowEvent(flow, 'sailBack'));
const strengthUI = createStrengthUI({ data: DATA, flow, getSave: () => save, sail: id => start(opts.leg, true, id) });
$('keptback').addEventListener('click', () => flowEvent(flow, 'keptBack'));

let keptStuck = false; // the pay couldn't be banked, and the player has been told
// A run that is waiting comes first (MID-3); then the choice of voyage (OSEA-1) and the Open Sea's strength (OSEA-20), which a test run from the address skips.
function start(leg, openSea = null, strength = null) {
  const k = waiting();
  if (!k && openSea === null && !isTestRun(urlOpts)) flowEvent(flow, 'sail');
  else if (!k && openSea && !strength && asksStrength(DATA)) flowEvent(flow, 'strength');
  else if (!k) begin(newRun(leg, openSea ?? opts.openSea, strength ?? opts.strength));
  else if (flowEvent(flow, 'kept') === 'kept') { portUI.fetchAhead(portAt(DATA, k.end.seed, k.end.leg), k.end.hull); keptStuck = false; $('keptgo').hidden = !k.fits; $('keptend').textContent = 'End it, start anew'; $('keptline').textContent = keptWords(DATA, k.end); $('keptpays').textContent = `Ending it banks ${k.end.doubloons} doubloons, as if you had quit.`; }
}
function begin(run, id = newId()) {
  if (flow.mode !== 'play') {
    sim = run; runId = id; endedLine = ''; atSea = true; if (!isTestRun(opts)) hold.set(true); renderer.setWater(nextWater());
    noticeFor = ''; told.clear(); bountySaid = ''; noticeLeft = 0; syncNotice();
    tavernUI.clearNote();
    clock.acc = 0;
    input.reset();
    hud(); // at once, so nothing from the last run (a boss warning) shows for a moment
    flowEvent(flow, 'start');
  }
}
for (const btn of document.querySelectorAll('[data-leg]')) btn.addEventListener('click', () => start(opts.leg));
for (const btn of document.querySelectorAll('[data-again]')) btn.addEventListener('click', () => { if (updateUI.ready && !isTestRun(opts) && !waiting()) updateUI.start(); else flowEvent(flow, 'home'); }); // SAFE-1, ISLE-5
$('continue').addEventListener('click', () => { flowEvent(flow, 'continue'); input.reset(); });
$('quit').addEventListener('click', () => flowEvent(flow, 'quit'));

// MOVE-1: sideways only. MOVE-2: pause when the game loses focus.
const portrait = matchMedia('(orientation: portrait)');
const orient = () => flowEvent(flow, portrait.matches ? 'portrait' : 'landscape');
portrait.addEventListener ? portrait.addEventListener('change', orient) : portrait.addListener(orient);
orient();
document.addEventListener('visibilitychange', () => { if (document.hidden) { flowEvent(flow, 'hidden'); input.reset(); putAway(); } });
addEventListener('blur', () => { flowEvent(flow, 'blur'); input.reset(); });
addEventListener('resize', () => { renderer.resize(); caveUI.resize(); islandUI.resize(); portUI.resize(); fitOver(); });

const screens = { news: 'news', title: 'title', full: 'full', move: 'move', account: 'account', backups: 'backups', paused: 'pause', levelUp: 'levelup', chest: 'chest', treasure: 'treasure', rotate: 'rotate', over: 'over', port: 'port', shop: 'shop', tavern: 'tavernmenu', tide: 'tide', wheel: 'wheel', wheelPick: 'wheelpick', bones: 'bones', kegs: 'kegs', wager: 'wager', shipyard: 'shipyard', ships: 'ships', fittings: 'fittings', hauls: 'hauls', storm: 'storm', kept: 'kept', sail: 'sail', strength: 'strength', update: 'update', log: 'log', captains: 'captains', bottle: 'bottle', playtest: 'playtest', voyage: 'voyage', museum: 'museum', combos: 'combos', cat: 'cat', caveStart: 'cavestart', caveAsk: 'caveask', caveDeal: 'cavedeal', cavePaused: 'cavepause', caveOver: 'caveover' };
const gamepad = createGamepad({ data: DATA, flow, input, screens, island: islandUI, port: portUI, cave: caveUI }); // GPAD rules
let shownMode = null;
// EVO-17: what the ship has, and what each weapon can become.
function renderArms() {
  $('armlist').replaceChildren(...weaponList(DATA, sim).map(w => {
    const li = document.createElement('li'), pic = document.createElement('canvas'), b = document.createElement('b'), i = document.createElement('i'), s = document.createElement('span');
    pic.className = 'icon'; pic.dataset.scale = '1'; pic.setAttribute('aria-hidden', 'true'); setIcon(pic, w.id); b.textContent = w.name; i.textContent = w.level; s.textContent = w.line;
    li.append(pic, b, i, s); return li;
  }));
}
let inCave = false;
const caveMode = () => (flow.mode === 'rotate' ? inCave : flow.mode.startsWith('cave')); // held upright in the cave is still in it
function showScreen() {
  const ending = flow.mode === 'over' && endLeft > 0, quay = portUI.walking, now = ending ? 'ending' : quay ? 'quay' : flow.mode === 'port' && flow.list ? 'portList' : flow.mode; // PORT-8, PORT-9: walking, the list over it, or only the list
  if (shownMode === now) return;
  const left = inCave; inCave = caveMode(); if (left && !inCave && account) account.changed(); // ACCT-5: what waited for the end of the trip
  shownMode = now;
  for (const [mode, id] of Object.entries(screens)) $(id).hidden = now !== mode && !(id === 'port' && now === 'portList');
  $('hud').hidden = flow.mode === 'title' || flow.mode === 'news' || flow.mode === 'rotate' || flow.mode === 'shipyard' || flow.mode === 'ships' || flow.mode === 'fittings' || flow.mode === 'hauls' || flow.mode === 'captains' || flow.mode === 'storm' || flow.mode === 'kept' || flow.mode === 'update' || flow.mode === 'sail' || flow.mode === 'strength' || flow.mode === 'log' || flow.mode === 'playtest' || flow.mode === 'full' || flow.mode === 'move' || flow.mode === 'account' || flow.mode === 'backups' || flow.mode === 'voyage' || flow.mode === 'museum' || flow.mode === 'combos' || flow.mode === 'cat' || flow.mode === 'island' || flow.mode.startsWith('cave') || TAVERN_MODES.includes(flow.mode); // the tavern shows its own gold
  $('pausebtn').hidden = flow.mode !== 'play' && flow.mode !== 'cave';
  $('hud').classList.toggle('quay', quay);
  caveUI.show(flow.mode); islandUI.show(flow.mode); portUI.show(quay);
  if (flow.mode === 'paused' || flow.mode === 'port') putAway(); // MID-2
  if (flow.mode === 'paused') renderArms();
  if (flow.mode === 'paused') $('curselist').replaceChildren(...curseList(DATA, sim.curses).map(t => { const el = document.createElement('span'); el.textContent = t; return el; })); // CURSE-9
  if (flow.mode === 'title' && !cardTried && cardDue()) { cardTried = true; if (cardShown(true)) { flowEvent(flow, 'news'); showScreen(); return; } } // CAVE-20: only if the phone will remember it
  if (flow.mode === 'port') { renderPort(); if (!quay) focusFirst('port'); }
  else if (flow.mode === 'shop') renderShop();
  else if (TAVERN_MODES.includes(flow.mode)) { tavernUI.render(flow.mode); focusFirst(screens[flow.mode]); }
  else if (flow.mode === 'shipyard') { shipyardUI.render(); focusFirst('shipyard'); }
  else if (flow.mode === 'ships') { shipsUI.render(); focusFirst('ships'); }
  else if (flow.mode === 'voyage') { voyageUI.show(); focusFirst('voyage'); }
  else if (flow.mode === 'museum') { museumUI.show(); focusFirst('museum'); }
  else if (flow.mode === 'combos') { combosUI.show(); focusFirst('combos'); }
  else if (flow.mode === 'cat') { catUI.show(); focusFirst('cat'); }
  else if (flow.mode === 'hauls') { haulsUI.render(); focusFirst('hauls'); }
  else if (flow.mode === 'kept' || flow.mode === 'sail' || flow.mode === 'update') focusFirst(flow.mode);
  else if (flow.mode === 'strength') { strengthUI.render(); focusFirst('strength'); }
  else if (flow.mode === 'log') { logUI.render(); focusFirst('log'); }
  else if (flow.mode === 'storm') { stormUI.render(); focusFirst('storm'); }
  else if (flow.mode === 'captains') { captainsUI.render(); focusFirst('captains'); }
  else if (flow.mode === 'bottle') { captainsUI.renderBottle(); focusFirst('bottle'); }
  else if (flow.mode === 'fittings') { fittingsUI.render(); focusFirst('fittings'); }
  else if (flow.mode === 'playtest') focusFirst('playtest');
  else if (flow.mode === 'account') { accountUI.show(); $('accountback').focus({ preventScroll: true }); } // not a box: that would open the keyboard
  else if (flow.mode === 'full' || flow.mode === 'move' || flow.mode === 'backups') focusFirst(flow.mode);
  else if (now === 'news') { paintNews(); focusFirst('news'); }
  else if (now === 'over') { $('overcoins').textContent = coinLine(); if (caveNews) { caveNews = false; cardShown(true); flowEvent(flow, 'news'); showScreen(); return; } fitOver(); focusFirst('over'); }
}

function fmtTime(t) { return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; }
function hud() {
  const p = sim.ship;
  $('hull').style.width = `${Math.max(0, 100 * p.hull / p.maxHull)}%`;
  const hpNow = hpWords(p.hull, p.maxHull); if ($('hullno').textContent !== hpNow) $('hullno').textContent = hpNow; // HP-1
  $('xpbar').style.width = `${Math.min(100, 100 * p.xp / p.xpNext)}%`;
  $('level').textContent = `Lv ${p.level}`;
  $('clock').textContent = fmtTime(Math.floor(sim.openSea ? runSec(sim) : sim.legTick / HZ)); // OSEA-11
  $('gold').textContent = `${p.gold}`;
  $('sunk').textContent = `${p.sunk}`;
  const storm = sim.phase === 'storm' && sim.mode !== 'port'; // in port the storm is over
  $('legno').textContent = sim.openSea ? tideWords(DATA, sim) : storm ? `Leg ${sim.leg} · Storm!` : `Leg ${sim.leg}`;
  $('hud').classList.toggle('storm', storm);
  const b = bossIndex(sim), A = sim.arena;
  const c = A ? -1 : bountyIndex(sim);
  $('bosshud').hidden = (b < 0 && !A && c < 0) || portUI.walking; // the Bounty Captain waits outside the market
  setIcon($('bossclaw'), c >= 0 ? 'wanted' : 'boss');
  if (c >= 0) { // BNTY-6
    const w = bountyWords(sim, bountyLeft(sim));
    $('bossname').textContent = w.text;
    $('bosshud').dataset.kind = w.kind;
    $('bossbar').style.width = `${Math.max(0, 100 * sim.foes.hp[c] / sim.bounty.maxHp)}%`;
  }
  if (A) {
    const w = arenaWords(DATA, A, arenaLeft(sim));
    let hp = 0;
    for (let i = 0; i < sim.foes.n; i++) if (sim.foes.uid[i] === A.uid) hp = sim.foes.hp[i];
    $('bossname').textContent = w.text;
    $('bosshud').dataset.kind = w.kind;
    $('bossbar').style.width = `${Math.max(0, 100 * hp / A.maxHp)}%`;
  }
  if (b >= 0) {
    const w = bossWords(DATA, bossAge(sim), sim.boss.stageAt < 0 ? Infinity : sim.tick - sim.boss.stageAt); // BOSS-7, BOSS-21
    $('bossname').textContent = w.text;
    $('bosshud').dataset.kind = w.kind;
    $('bossbar').style.width = `${Math.max(0, 100 * riseShare(sim) * sim.foes.hp[b] / sim.boss.maxHp)}%`; // BOSS-8: it fills as the fort comes up
  }
  if (opts.debug) $('debug').textContent = `${stats.fps} fps · ${sim.foes.n} foes · cover ${(100 * sim.coverage).toFixed(0)}% · sim ${stats.simMs.toFixed(2)} ms · draw ${stats.drawMs.toFixed(2)} ms · ×${renderer.info.scale}`;
}

const BETWEEN_RUNS = ['title', 'ships', 'fittings', 'hauls', 'captains', 'storm', 'kept', 'sail', 'strength', 'update', 'log', 'shipyard', 'playtest', 'full', 'move', 'account', 'backups', 'voyage', 'museum', 'combos', 'cat', 'caveStart', 'island']; // no ship is drawn behind these; the one the next run sails is made ready
const stats = { fps: 0, simMs: 0, drawMs: 0, frames: 0, ticks: 0, drawn: 0 };
window.__game = { stats, flow, sound, renderer, pad: input.pad, get sim() { return sim; }, get save() { return save; }, get cave() { return caveUI.cave; }, get island() { return islandUI.island; }, get port() { return portUI; }, version: VERSION };
const pace = createPace(HZ);
let last = performance.now(), fpsFrames = 0, fpsT = 0, simAcc = 0, drawAcc = 0, hudT = 0;
const readInput = s => (opts.auto ? botInput(s) : input.read());

function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.max(0, (now - last) / 1000); // the first frame's time can be earlier than `last`
  last = now;
  if (dt > 0.25) dt = 0.25;
  dt = pace(dt); // MOVE-13
  if (portrait.matches !== (flow.mode === 'rotate')) orient(); // MOVE-1: seen every frame, should the phone not say that it was turned
  gamepad.frame(dt);
  const t0 = performance.now();
  stats.ticks += advance(clock, sim, flow, readInput, dt, 4);
  if (flow.mode === 'quitting') { command(sim, 'quit'); endOfRun(); }
  else if (sim.mode === 'over' && flow.mode === 'play') endOfRun(); // RUN-5, RUN-6
  else if (sim.mode === 'chest' && flow.mode === 'play') { flowEvent(flow, 'chest'); input.reset(); renderChest(); }
  else if (sim.mode === 'treasure' && flow.mode === 'play') { flowEvent(flow, 'treasure'); input.reset(); lockOpen(lock, nowSec()); renderTreasure(); }
  else if (sim.mode === 'levelUp' && flow.mode === 'play') { flowEvent(flow, 'levelUp'); input.reset(); renderPicker(); }
  else if (sim.mode === 'port' && flow.mode === 'play') { flowEvent(flow, 'port'); input.reset(); noticeLeft = 0; }
  // The Storm Front or the boss has begun: a banner for hud.noticeSec of play.
  if (sim.mode !== 'over' && (sim.phase === 'storm' || sim.phase === 'boss') && noticeFor !== `${sim.seed}:${sim.leg}`) showNotice();
  openSeaBanner();
  whirlBanner();
  bountyBanner();
  wildBanner(); plankBanner(); treasureBanner(); wagerBanner();
  if (noticeLeft > 0 && flow.mode === 'play') noticeLeft -= dt;
  syncNotice();
  // CHEST-4: the reveal ends by itself after chest.revealSec on screen (the autopilot closes it at once).
  if (sim.mode === 'chest' && sim.reveals[0]) {
    const shown = revealTick(revealClock, sim.reveals[0].id, dt, flow.mode === 'chest');
    if (flow.mode === 'chest' && (opts.auto || shown >= revealFor(DATA, sim.reveals[0]) - 1e-9)) closeChest();
  }
  // The autopilot picks for itself and uses the port (the same seeded rules as `npm run simulate`).
  if (opts.auto && flow.mode === 'treasure') { command(sim, 'treasureLeave'); treasureDone(); }
  if (opts.auto && flow.mode === 'levelUp' && sim.mode === 'levelUp') { const b = botPick(sim); command(sim, b.cmd, b.arg); afterPicker(); }
  if (opts.auto && flow.mode === 'port' && sim.mode === 'port') botInPort();
  tavernUI.frame(dt);
  const t1 = performance.now();
  sound.sea(sim); // before the renderer empties the events
  sound.frame({ mode: flow.mode, before: flow.before, sim, cave: caveUI.cave, money: flow.mode === 'shop' ? sim.ship.gold : save.doubloons });
  if (portUI.frame(dt)) sim.ev.n = 0; // as the sea's renderer does, so no sound is heard twice
  else if (!caveUI.frame(dt, flow.mode) && !islandUI.frame(dt, flow.mode)) stats.drawn = renderer.draw(sim, flow.mode === 'play' || (flow.mode === 'over' && endLeft > 0) ? dt : 0, { paint: save.paint, hull: BETWEEN_RUNS.includes(flow.mode) ? opts.hull || save.hull : null });
  if (flow.mode === 'over' && endLeft > 0) endLeft -= dt;
  renderer.prepare(legToPrepare(flow.mode, sim.leg, opts.leg, sim.openSea && !BETWEEN_RUNS.includes(flow.mode) && flow.mode !== 'over', tideSoon(sim)), flow.mode === 'play' ? 1 : 4) && renderer.prepareWater(BETWEEN_RUNS.includes(flow.mode) ? nextWater() : renderer.info.water, flow.mode === 'play' ? 1 : 4); // RUN-11: the next leg's colours, a few ms a frame; then the waves (SEA-2)
  drawPad($('pad'), input.pad);
  const t2 = performance.now();
  showScreen();
  simAcc += t1 - t0; drawAcc += t2 - t1; fpsFrames++; fpsT += dt; stats.frames++;
  if (fpsT >= 0.5) {
    stats.fps = Math.round(fpsFrames / fpsT);
    stats.simMs = simAcc / fpsFrames; stats.drawMs = drawAcc / fpsFrames;
    fpsFrames = 0; fpsT = 0; simAcc = 0; drawAcc = 0;
  }
  if ((hudT += dt) > 0.1) { hudT = 0; hud(); }
}
$('version').textContent = `v${VERSION}`;
paintIcons();
$('debug').hidden = !opts.debug;
requestAnimationFrame(frame);

// Offline: keep a copy of every file (web/sw.js), and ask whether there is a newer version (SAFE-8).
updateUI.open();
if ('serviceWorker' in navigator && location.protocol !== 'file:' && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); // SAFE-5

// MID-5: a run kept by another version of the game can't go on: it is ended and banked.
{ const k = waiting(); if (k && !k.fits) { const r = endWaiting(); if (r) { endedLine = endedWords(r.doubloons, r.saved); showBank(); } } }
release();
// SAFE-6: on a page that is about to load again, or without its styles, nothing that can be done only once is begun.
if (!window.__start || window.__start.started()) {
  hold.started(); // SAFE-1
  account.look(); // ACCT-3
  const trip = cameBack(storage, location.href); if (trip) { history.replaceState(null, '', location.pathname); accountUI.back(trip); } // ACCT-8: the address is only good once
}

// Bots and stress tests start sailing at once.
if (opts.cave) caveUI.go();
else if (opts.auto || opts.target) start(opts.leg);
