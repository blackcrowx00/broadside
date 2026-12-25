// UI icons (art pass 3): weapons, evolutions, crew, fill-in cards, the HUD,
// the port buttons and the chest reveal. Hand-drawn text grids in the palette
// codes; the outer ink outline is added here, so each grid leaves a clear
// 1-pixel margin. Light comes from the top left, like every sprite.
import { fromRows, rows, outline, mask, ellipse, stroke, shade, paste } from './pix.js';

const ink = src => rows(outline(fromRows(src), 'O'));
const check = (name, g, w, h) => {
  if (g.length !== h || g.some(r => r.length !== w)) throw new Error(`icon ${name}: every row must be ${w} wide and there must be ${h} rows`);
  return g;
};
const icon = (name, src, w = 16, h = 16) => ink(check(name, src, w, h));

// ---------- weapons ----------
export const deckCannons = () => icon('deckCannons', [
  '................',
  '................',
  '............SE..',
  '..........nNsSE.',
  '..nNNNNNNNNNNsS.',
  '.nNnnnnnnnnNnM..',
  '.nnMMMMMMMMnMM..',
  '..MmmmmmmmmMmm..',
  '...hhhhhhhW.m...',
  '..hWWWWWWWWw....',
  '..WwwwwwwwwwW...',
  '..dnNmddddnNm...',
  '..nNMnmdddnMMn..',
  '..mMMm.d..mMMm..',
  '...mm......mm...',
  '................',
]);

export const powderKegs = () => icon('powderKegs', [
  '................',
  '...........F....',
  '.........uFuF...',
  '..........wF....',
  '.........w......',
  '....hhhhw.......',
  '..hWWWWWWWw.....',
  '..nNNNNNNnM.....',
  '.hWhWWWWWWwd....',
  '.hWhWWWWWWwd....',
  '.hWhWrRRrWwd....',
  '.hWhWRqRRWwd....',
  '..nNNNNNNnM.....',
  '..wWWWWWWwd.....',
  '....wwwwd.......',
  '................',
]);

export const parrot = () => icon('parrot', [
  '................',
  '.......qRq......',
  '......qqRRR.....',
  '.....qRRRRRSu...',
  '.....RRERoRuuY..',
  '.....RRRRRRYYy..',
  '....vVRRRRR.yy..',
  '...vVVvvRRr.....',
  '..vVVvvvvRr.....',
  '..lPPvvvvvr.....',
  '..PPpPvvvG......',
  '...ppPPGGG......',
  '....pp.YuG......',
  '.......Y.y......',
  '......yY.Yy.....',
  '................',
]);

export const mortar = () => icon('mortar', [
  '................',
  '.........F......',
  '........FuF.mm..',
  '.........F.mNnm.',
  '..........omnMm.',
  '............mm..',
  '.......nNNn.....',
  '......nNmmNn....',
  '.....nNmooMn....',
  '....nNnMmmMm....',
  '...nNnnMMMm.....',
  '...nnnMMMmm.....',
  '..hhhhhhhhhhw...',
  '..hWWWWWWWWWwd..',
  '..wwwwwwwwwwwd..',
  '................',
]);

// ---------- evolutions ----------
export const thunderBattery = () => icon('thunderBattery', [
  '................',
  '.........uuu....',
  '........uFu.....',
  '.......uFu......',
  '......uFFFFu....',
  '........uFu.....',
  '..nNNNNuFuNNn...',
  '.nNnnnnuunnNnM..',
  '.nnMMMMMMMMnMM..',
  '..MmmmmmmmmMmm..',
  '...hhhhhhhW.m...',
  '..hWWWWWWWWw....',
  '..WwwwwwwwwwW...',
  '..dnNmddddnNm...',
  '...mm......mm...',
  '................',
]);

export const blackpowderWake = () => icon('blackpowderWake', [
  '................',
  '..f.....F..f....',
  '.fRf..fuFf.Rf...',
  '.RfFf.fFuFfFR...',
  '..RFuffFFFufR...',
  '...fFFuFFuFf....',
  '....hhhhwRf.....',
  '..hWWWWWWWw.....',
  '..nNNNNNNnM.....',
  '.hWhWWWWWWwd....',
  '.hWhWrRRrWwd....',
  '.hWhWRqRRWwd....',
  '..nNNNNNNnM.....',
  '..wWWWWWWwd.....',
  '....wwwwd.......',
  '................',
]);

// ---------- crew ----------
export const masterGunner = () => icon('masterGunner', [ // crossed cutlasses
  '................',
  '.E...........E..',
  '..NE........EN..',
  '...NE......EN...',
  '....NE....EN....',
  '.....NE..EN.....',
  '......NEEN......',
  '.......NN.......',
  '......nNNn......',
  '.....nN..Nn.....',
  '...uYYn..nYYu...',
  '..uYyY....YyYy..',
  '...yRr....rRy...',
  '..Rr........rR..',
  '..r..........r..',
  '................',
]);

export const powderMonkey = () => icon('powderMonkey', [
  '................',
  '.....wWWWw......',
  '..ww.WhhhWw.ww..',
  '.wKKwWWWWWWwKKw.',
  '.wKkwKKKKKKwkKw.',
  '..wwKKKKKKKKww..',
  '...wKOEKKEOKw...',
  '...wKOOKKOOKw...',
  '...wKKKKKKKKw...',
  '....KKKkkKKK....',
  '....kKKKKKKk....',
  '.....kKooKk.....',
  '......kkkk......',
  '................',
  '................',
  '................',
]);

export const lookout = () => icon('lookout', [ // a brass spyglass
  '................',
  '...........yYY..',
  '..........yuAAY.',
  '.........yuYLAy.',
  '........yuYYYy..',
  '.......yuYYyy...',
  '......wWyyy.....',
  '.....hWWWw......',
  '....hWWWw.......',
  '...yuYwd........',
  '..yuYy..........',
  '.yuyy...........',
  '.dyy............',
  '................',
  '................',
  '................',
]);

export const carpenter = () => icon('carpenter', [ // a hammer and a nail
  '................',
  '.....NNNNn......',
  '...nNNnnnnM.....',
  '..mNnnnMMMMm....',
  '...mm.mhWmm.....',
  '.......hWw......',
  '.......hWw......',
  '.......hWw......',
  '.......hWw....N.',
  '.......hWw...nN.',
  '.......hWw...nm.',
  '.......hWw...n..',
  '.......wwd...m..',
  '.......ddd......',
  '................',
  '................',
]);

export const shipsCook = () => icon('shipsCook', [ // a stew pot, steaming
  '................',
  '.....S...S......',
  '....S...S..S....',
  '.....S...S.S....',
  '....S...S.S.....',
  '...nNNNNNNNNn...',
  '..mNEEEEEEEEnm..',
  '.nmnNNNNNNNNmmn.',
  '.n.nNnnnnnnnM.n.',
  '...nNnnnnnnMM...',
  '...nnnnnnnMMm...',
  '....mMMMMMMm....',
  '...F.fF.Ff.F....',
  '..fFfFuFFuFfF...',
  '...fRf.fRf.f....',
  '................',
]);

export const sailmaker = () => icon('sailmaker', [ // a full sail and a needle
  '................',
  '.......hw.......',
  '..hhhhhhWhhhhw..',
  '..wSSSSSWSSSSd..',
  '..ESSSSSWSSSSs..',
  '.ESSSSSSWSSSSSc.',
  '.ESSSSSSWSSSSSc.',
  '.EPPPPPPWPPPPpc.',
  '..ESSSSSWSSSSsc.',
  '..EsSSSSWSSSsc..',
  '...sssssWsssc...',
  '.......hW.......',
  '.......hW...N...',
  '.......hW..n....',
  '.......wd.Pl....',
  '................',
]);

export const luckyDoubloon = () => icon('luckyDoubloon', [ // a gold coin with a clover
  '................',
  '.....yYYYYy.....',
  '...yYuuuuuuYy...',
  '..yYuuYYYYuuYy..',
  '..YuuYVvYVvYuY..',
  '.yYuYYvVvvvYuYy.',
  '.yYuYYYvvYYYuYy.',
  '.yYuYVvvvVvYuYy.',
  '.yYuYvvvGvvYuYy.',
  '.yYuYYYYGYYYYYy.',
  '..YuYYYYGYYYYY..',
  '..yYuYYYYYYYYy..',
  '...yYYYYYYYYy...',
  '.....yyyyyy.....',
  '................',
  '................',
]);

export const salvager = () => icon('salvager', [ // a grappling hook on a rope, for hauling up wreckage
  '................',
  '.......NNn...TT.',
  '......N..MT.t...',
  '......nNMm.TT...',
  '.......NM.......',
  '.......nM.......',
  '.......nM.......',
  '.N.....nM.....N.',
  '.n..N..nM..N..m.',
  '.n..n..nM..m..m.',
  '.n...n.nM.m...m.',
  '..n..nnNMmm..m..',
  '...nnNNMMmmmm...',
  '.....nMMMmm.....',
  '................',
  '................',
]);

// ---------- fill-in cards ----------
export const patchHull = () => icon('patchHull', [ // hull planks with a nailed patch
  '................',
  '.hhhhhhhhhhhhhh.',
  '.WWWWWWWWWWWWWw.',
  '.wwwwwwwwwwwwwd.',
  '.hhhiiiiiiihhhh.',
  '.WWWiNTTTNtWWWw.',
  '.wwwiTTTTTtwwwd.',
  '.hhhiTTTTTthhhh.',
  '.WWWiNTTTNtWWWw.',
  '.wwwitttttwwwwd.',
  '.hhhhhhhhhhhhhh.',
  '.WWWWWWWWWWWWWw.',
  '.wwwwwwwwwwwwwd.',
  '.dddddddddddddd.',
  '................',
  '................',
]);

export const goldPouch = () => icon('goldPouch', [ // a leather pouch of coins
  '................',
  '......h..h......',
  '.....hWhhWw.....',
  '......wYYw......',
  '.....hWhhWw.....',
  '....hWWWWWWw....',
  '...hWWWWWWWWw...',
  '..hWWhWWWWWWWw..',
  '..hWhWWYuYWWWw..',
  '..hWhWYuYyYWWw..',
  '..hWWWYYyyWWwd..',
  '..wWWWWyyWWwwd..',
  '...wWWWWWWwwd...',
  '..uYy.dddddd.uy.',
  '.uYYy.......uYy.',
  '................',
]);

// ---------- the port's buttons ----------
export const shipwright = () => icon('shipwright', [ // a saw and a plank
  '................',
  '..hhhh..........',
  '..hWWWw.........',
  '..hWwwNNNNNNNNn.',
  '..hWw.NNNNNNNNn.',
  '..wwd.nnnnnnnnM.',
  '......MnMnMnMnm.',
  '................',
  '..hhhhhhhhhhhh..',
  '..WWWWWWWWWWWw..',
  '..wwwwwwwwwwwd..',
  '..ddddddddddd...',
  '................',
  '................',
  '................',
  '................',
]);

export const tavern = () => icon('tavern', [ // a frothy mug
  '................',
  '....E.E.EE......',
  '...EESSESSE.....',
  '..ESSSSSSSSs....',
  '..hEhhhhhhhs....',
  '..hYuYYYYYyw....',
  '..hYuYYYYYyw.ww.',
  '..hhhhhhhhhw.hWd',
  '..hYuYYYYYywwhWd',
  '..hYuYYYYYyw.hWd',
  '..hhhhhhhhhwhWd.',
  '..hYuYYYYYywWd..',
  '..hYuYYYYYyw....',
  '...wwwwwwwd.....',
  '................',
  '................',
]);

export function castOff() { // a ship's wheel, drawn from shapes
  const m = mask(16, 16), c = 7.5;
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; stroke(m, c + 0.5, c + 0.5, c + 0.5 + Math.cos(a) * 7, c + 0.5 + Math.sin(a) * 7, 0.7); }
  const ringM = mask(16, 16); ellipse(ringM, c + 0.5, c + 0.5, 5.2, 5.2); ellipse(ringM, c + 0.5, c + 0.5, 3.6, 3.6, false);
  const hub = mask(16, 16); ellipse(hub, c + 0.5, c + 0.5, 1.8, 1.8);
  const g = shade(m, ['d', 'w', 'W', 'h']);
  paste(g, shade(ringM, ['d', 'w', 'W', 'h']));
  paste(g, shade(hub, ['y', 'Y', 'u']));
  return rows(outline(g, 'O'));
}

// ---------- the tavern (Tern's plain set for the first version; Heron may redraw them) ----------
export const highTide = () => icon('highTide', [ // two cards, the front one with the tide on it
  '................',
  '......ccssss....',
  '......cSSSSs....',
  '..sssssssSSs....',
  '..sEEoEESsSs....',
  '..sEoooESsSs....',
  '..soooooSsSs....',
  '..sEEEEESsSs....',
  '..sEEEEESsSs....',
  '..sLEELESsSs....',
  '..sALLALAsSs....',
  '..saAAaAAsss....',
  '..saaaaaas......',
  '..sBaaBaas......',
  '..ssssssss......',
  '................',
]);

export const dice = () => icon('dice', [ // Bones: two dice
  '................',
  '..DDDDDDDD......',
  '..DOEEEEOE......',
  '..DEEEEEEE......',
  '..DEEOOEEE......',
  '..DEEOOEEE......',
  '..DEEEEEEE......',
  '..DOEEEEDDDDDDD.',
  '..EEEEEEDEEEEEE.',
  '.......EDEOEEOE.',
  '........DEEEEEE.',
  '........DEEOOEE.',
  '........DEEEEEE.',
  '........DEOEEOE.',
  '........EEEEEEE.',
  '................',
]);

export const windWheel = () => icon('windWheel', [ // the Wheel of the Four Winds, with its pointer
  '....uuYYYYy.....',
  '.....uYYYy......',
  '....hhuYyww.....',
  '...hhLLYRRhw....',
  '..hLLLLYRRRRw...',
  '..hLLLLYRRRRw...',
  '.hLLLLLYRRRRRw..',
  '.hLLLLYuYRRRRw..',
  '.WYYYYuuuYYYYw..',
  '.hVVVVYuYPPPPw..',
  '.hVVVVVYPPPPPw..',
  '..hVVVVYPPPPw...',
  '..hVVVVYPPPPw...',
  '...hwVVYPPww....',
  '.....wwwwd......',
  '................',
]);

export const fairWind = () => icon('fairWind', [ // a full sail
  '................',
  '......h.........',
  '......wSEE......',
  '......wSSEEE....',
  '......wsSSSEE...',
  '......wsSSSSE...',
  '......wsSSSSE...',
  '......wsSSSSE...',
  '......wcsSSSS...',
  '......wcssSS....',
  '......wccss.....',
  '......w.........',
  '..hhhhwhhhhhhh..',
  '..WWWWWWWWWWw...',
  '...wwwwwwwww....',
  '................',
]);

export const freeUpgrade = () => icon('freeUpgrade', [ // an arrow up
  '................',
  '.......VV.......',
  '......VVvv......',
  '.....VVvvvv.....',
  '....VVvvvvvv....',
  '...VVvvvvvvvG...',
  '..VVvvvvvvvvGG..',
  '..GGGVvvvvGGGG..',
  '.....VvvvvG.....',
  '.....VvvvvG.....',
  '.....VvvvvG.....',
  '.....VvvvvG.....',
  '.....VvvvvG.....',
  '.....GGGGGG.....',
  '................',
  '................',
]);

export const becalmed = () => icon('becalmed', [ // a bare mast on flat water
  '................',
  '.......h........',
  '.......w........',
  '.......w........',
  '....hhhwhhh.....',
  '.......w........',
  '.......w........',
  '.......w........',
  '.......w........',
  '...hhhhwhhhhh...',
  '...WWWWWWWWw....',
  '....wwwwwww.....',
  '.LLLAAAALLLAAL..',
  '.AAAaaaAAAaaaA..',
  '................',
  '................',
]);

// ---------- the HUD and the banners ----------
// 10 x 10, drawn at 2× (20 CSS px).
export const hudHull = () => icon('hudHull', [ // a life ring, red and white quarters
  '..........',
  '...qRES...',
  '..qRREES..',
  '.qRRREESs.',
  '.RRR..ESs.',
  '.SSS..RRr.',
  '.SSSSRRRr.',
  '..sSSRRr..',
  '...sSRr...',
  '..........',
], 10, 10);

export const hudXp = () => icon('hudXp', [
  '..........',
  '...JJjj...',
  '..JEJjjX..',
  '.JJJjjjXX.',
  '.xxxxxxxx.',
  '.jjjjXXxx.',
  '..jjjXxx..',
  '...jjxx...',
  '....xx....',
  '..........',
], 10, 10);

export const hudClock = () => icon('hudClock', [ // an hourglass
  '..........',
  '.hhhhhhhw.',
  '..EiiiiA..',
  '..EiTTTA..',
  '...ETTA...',
  '....TA....',
  '...ETiA...',
  '..ETTTTA..',
  '.hhhhhhhw.',
  '..........',
], 10, 10);

export const hudGold = () => icon('hudGold', [
  '..........',
  '...yYYy...',
  '..yuuuuY..',
  '.yuYyyYuy.',
  '.YuyuuyYy.',
  '.YuyuYyYy.',
  '.yuYyyYyy.',
  '..yYYYyy..',
  '...yyyy...',
  '..........',
], 10, 10);

export const hudSunk = () => icon('hudSunk', [ // a small skull
  '..........',
  '...SEEE...',
  '..SEEEEE..',
  '..ESEEEs..',
  '..EooEoos.',
  '..EooEoos.',
  '...ESoEs..',
  '...SsSsc..',
  '..........',
  '..........',
], 10, 10);

// 16 x 16, for the banners.
export const storm = () => icon('storm', [ // a storm cloud and a bolt
  '................',
  '......566.......',
  '....55666665....',
  '...5566666665...',
  '.5555566666555..',
  '.4555555555555..',
  '.44455555555554.',
  '..444444u4444...',
  '.......uF.......',
  '..3...uF....3...',
  '.3...uFuuu.3....',
  '........Fu...3..',
  '..3....uF..3....',
  '.......F........',
  '......F.........',
  '................',
]);

export const boss = () => icon('boss', [ // Fort Barnacle's claw
  '................',
  '.....qqRRr......',
  '...qRRRRRRRr....',
  '..qRRRRRRRRRRr..',
  '..RRRrrrrrRRRRr.',
  '..RRr.......rr..',
  '..RRr...........',
  '..RRr.....qRr...',
  '..qRRr..qRRRRr..',
  '...rRRRRRRRRr...',
  '....rRRRRRrr....',
  '.....rrRRr......',
  '......mNnm......',
  '.....mNnMm......',
  '......mmm.......',
  '................',
]);

// ---------- the chest reveal, 24 x 24 ----------
export const chestOpen = () => icon('chestOpen', [
  '........................',
  '........................',
  '....hhhhhhhhhhhhhhhh....',
  '...hWWWWWWWWWWWWWWWWw...',
  '...hWYYYYWWWWWWYYYYWw...',
  '...hWWWWWWWWWWWWWWWWw...',
  '...wwwwwwwwwwwwwwwwww...',
  '....dddddddddddddddd....',
  '.....u...E...u..J.......',
  '....uFu.uEu.uFu.Jj..u...',
  '...YuYuYuYuYuYuYjjXuFu..',
  '..YuYuYuYuYuYuYuYyjXuY..',
  '..hhhhhhhhhhhhhhhhhhhhw.',
  '..hWWWWYYWWWWWWYYWWWWWw.',
  '..hWWWWYYWWuuWWYYWWWWWw.',
  '..hWWWWYYWuYYyWYYWWWWWw.',
  '..hwwwwyywuyyywyywwwwww.',
  '..hWWWWYYWWyyWWYYWWWWWw.',
  '..hWWWWYYWWWWWWYYWWWWWw.',
  '..wwwwwyywwwwwwyywwwwwd.',
  '...dddddddddddddddddddd.',
  '........................',
  '........................',
  '........................',
], 24, 24);

// The list build.js writes, with sizes and notes.
export const ICONS = [
  ['deckCannons', deckCannons, 'Deck Cannons'],
  ['powderKegs', powderKegs, 'Powder Kegs'],
  ['parrot', parrot, 'Parrot Familiar'],
  ['mortar', mortar, 'Mortar'],
  ['thunderBattery', thunderBattery, 'Thunder Battery (Deck Cannons + Powder Monkey)'],
  ['blackpowderWake', blackpowderWake, 'Blackpowder Wake (Powder Kegs + Master Gunner)'],
  ['masterGunner', masterGunner, 'Master Gunner: crossed cutlasses'],
  ['powderMonkey', powderMonkey, 'Powder Monkey'],
  ['lookout', lookout, 'Lookout: a spyglass'],
  ['carpenter', carpenter, 'Carpenter: a hammer and a nail'],
  ['shipsCook', shipsCook, "Ship's Cook: a stew pot"],
  ['sailmaker', sailmaker, 'Sailmaker: a full sail and a needle'],
  ['luckyDoubloon', luckyDoubloon, 'Lucky Doubloon: a coin with a clover'],
  ['salvager', salvager, 'Salvager: a grappling hook on a rope'],
  ['patchHull', patchHull, 'Patch Hull (fill-in card)'],
  ['goldPouch', goldPouch, 'Gold Pouch (fill-in card, and gold from a chest)'],
  ['shipwright', shipwright, 'The Shipwright button'],
  ['tavern', tavern, 'The Tavern button'],
  ['castOff', castOff, 'The Cast Off button: a ship\'s wheel'],
  ['highTide', highTide, 'High Tide: two cards'],
  ['dice', dice, 'Bones: dice'],
  ['windWheel', windWheel, 'The Wheel of the Four Winds'],
  ['fairWind', fairWind, 'Wheel slice Fair Wind: a full sail'],
  ['freeUpgrade', freeUpgrade, 'Wheel slice Free Upgrade: an arrow up'],
  ['becalmed', becalmed, 'Wheel slice Becalmed: a bare mast on flat water'],
  ['hudHull', hudHull, 'HUD: hull (a life ring), 10 x 10'],
  ['hudXp', hudXp, 'HUD: XP (a gem), 10 x 10'],
  ['hudClock', hudClock, 'HUD: the leg timer (an hourglass), 10 x 10'],
  ['hudGold', hudGold, 'HUD: gold, 10 x 10'],
  ['hudSunk', hudSunk, 'HUD: foes sunk (a skull), 10 x 10'],
  ['storm', storm, 'The Storm Front banner'],
  ['boss', boss, 'The Fort Barnacle banner: its claw'],
  ['chestOpen', chestOpen, 'The chest reveal: an open chest, 24 x 24'],
];
