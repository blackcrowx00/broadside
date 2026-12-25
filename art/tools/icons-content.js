// Icons for the Content phase (0.3): the six new weapons, four crew, seven
// evolutions and the Shipyard's upgrades. 16 x 16, ids as in docs/RULES.md.
// Hand-drawn text grids like icons.js, or small shapes where a clean diagonal or
// circle matters. The ink outline is added here. Light comes from the top left.
import { fromRows, rows, outline, grid, mask, ellipse, stroke, poly, shade, paste, set } from './pix.js';

const icon = (name, src) => {
  if (src.length !== 16 || src.some(r => r.length !== 16)) throw new Error(`icon ${name}: must be 16 x 16 (${src.map(r => r.length)})`);
  return rows(outline(fromRows(src), 'O'));
};
const IRON = ['m', 'M', 'n', 'N'], WOOD = ['d', 'w', 'W', 'h'], ROPE = ['w', 't', 'T', 'i'];
// one shape, shaded and outlined, laid over what is already there
function lay(g, draw, ramp, opt = {}) {
  const m = mask(16, 16); draw(m);
  return paste(g, outline(shade(m, ramp, opt), 'O'));
}
const SMALL_BALL = ['.OOOO.', 'ONNnMO', 'ONEnMO', 'OnnnMO', 'OMMMmO', '.OOOO.'];
const BIG_BALL = ['..OOOO..', '.ONNNnO.', 'ONEENnMO', 'ONENnnMO', 'ONnnnMMO', 'OnnnMMmO', '.OMMMmO.', '..OOOO..'];
// an open chain: links alternate face-on (a ring) and edge-on (a bar)
function chain(g, pts) {
  const m = mask(16, 16);
  for (const [x, y] of pts) ellipse(m, x, y, 1.3, 1.3);
  paste(g, outline(shade(m, IRON, { base: 2 }), 'O'));
  pts.forEach(([x, y], i) => { set(g, Math.floor(x), Math.floor(y), i % 2 ? 'E' : 'o'); });
}

// ---------- weapons ----------
export const swivelGun = () => icon('swivelGun', [ // a slim brass gun on an iron fork, pinned to the rail
  '................',
  '................',
  '...........uuY..',
  '.Y.uuuuuuuuuYy..',
  '.YYYYuYYYYYYYyo.',
  '.y.yyyyyyyyyYyo.',
  '....yyyNMyyyyyy.',
  '.....N.nM.N.....',
  '.....nN..Nm.....',
  '......nNnm......',
  '.......nM.......',
  '.......nM.......',
  '..hhhhhhhhhhhh..',
  '..WWWWWWWWWWWw..',
  '..wwwwwwwwwwwd..',
  '................',
]);

export function grapeshot() { // a pile of small iron balls
  const g = grid(16, 16);
  for (const [x, y] of [[5, 0], [2, 5], [8, 5], [0, 10], [5, 10], [10, 10]]) paste(g, SMALL_BALL, x, y);
  return rows(g);
}

export function chainShot() { // two balls and the chain between them
  const g = grid(16, 16);
  chain(g, [[6, 5.5], [8, 7.5], [10, 9.5]]);
  paste(g, BIG_BALL, 0, 0);
  paste(g, BIG_BALL, 8, 8);
  return rows(g);
}

export const harpoonLine = () => icon('harpoonLine', [ // a barbed harpoon and its coil of line
  '................',
  '.......NEEEEEE..',
  '........nnNNEE..',
  '..........hWNE..',
  '.........hWwNE..',
  '........hWw.nE..',
  '.......hWw..nN..',
  '......hWw....n..',
  '.....hWw........',
  '..iiihw.iii.....',
  '.iTt.Tiitttii...',
  '.iT.hWt....Tt...',
  '.tTiiTiiiiTTt...',
  '..ttTTTTTTtt....',
  '................',
  '................',
]);

export const boardingCrew = () => icon('boardingCrew', [ // a crew hand, blue bandana, cutlass between the teeth
  '................',
  '....lllPPP......',
  '...lPPPPPPPp....',
  '..lPPPlPPPPPp...',
  '..PPPPPPPPPPp...',
  '..ppppppppppplP.',
  '..KKKKKKKKKk.pP.',
  '..KoooKKKoKkp...',
  '..KoooKKKoKk....',
  '..KKKKKkKKKk....',
  '.EEEEEEEEEEEYw..',
  '..NNNNNNNNNNYw..',
  '...KKKKKKkk.....',
  '....kkkkkk......',
  '................',
  '................',
]);

export const signalFlares = () => icon('signalFlares', [ // a hand flare, burning bright
  '................',
  '..........u.....',
  '......u..F...u..',
  '........FFuF....',
  '......fFEEEFu...',
  '.....u.uEEEEFFu.',
  '.......FEEEFf...',
  '......qRFEFu.f..',
  '.....qRRrFf.....',
  '....qSSrr.f..u..',
  '...qRRSr........',
  '..qRRrr.........',
  '.hRRrr..........',
  '.WWrr...........',
  '..ww............',
  '................',
]);

// ---------- crew ----------
export function spyglass() { // the view through the glass: a brass ring, far sails on the sea
  const g = grid(16, 16);
  lay(g, m => stroke(m, 1.6, 14.4, 5, 11, 1.5), WOOD);
  lay(g, m => ellipse(m, 8.8, 7.2, 6, 6), ['y', 'Y', 'u'], { base: 1 });
  const v = mask(16, 16); ellipse(v, 8.8, 7.2, 4.6, 4.6);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (v[y][x]) set(g, x, y, y >= 9 ? (y === 9 ? 'L' : 'B') : y < 5 ? 'A' : 'L');
  paste(g, ['..R..', '..o..', '.Eoo.', 'EEoSo', 'EEoSS', 'ddddd', '.ddd.'], 6, 3);
  return rows(g);
}

export const ironFigurehead = () => icon('ironFigurehead', [ // an iron ram's head with brass horns, on the bow
  '................',
  '......uuuuu.....',
  '....nuYYYYYu....',
  '...nuYyyyyYYu...',
  '...nuY.nnnyYu...',
  '..nNuY.uYnnYynN.',
  '..nnuYyuYnqnnNNN',
  '..nMyYYYynonnnNN',
  '..nMMyyynnnnnnn.',
  '..nnMMMnnnnnMo..',
  '..nnnMMMMMMMM...',
  '.hhnnnM.........',
  '.WWhhnnM........',
  '.wWWWWhhh.......',
  '.dwwwwwwwd......',
  '................',
].map(r => r.replace(/.$/, '.')));

export const quartermaster = () => icon('quartermaster', [ // brass scales, tipped by a pan of gold
  '................',
  '.......uY.......',
  '.......YYuuuu...',
  '...uuuuuYyyyyw..',
  '..yyyyyuY....w..',
  '..w....uY...w.w.',
  '.w.w...uY...w.w.',
  '.w.w...uY..nnnnn',
  '.wuYw..uY...MMM.',
  '.uYuY..uY.......',
  'uYuYyY.uY.......',
  'nnnnnn.uY.......',
  '.MMMM..uY.......',
  '.....uuYYYy.....',
  '....uYYYYYYy....',
  '................',
].map(r => '.' + r.slice(1, 15) + '.'));

export const shipsCat = () => icon('shipsCat', [ // the owner's tortoiseshell: black fur, a few ginger patches, a gold blaze over one eye, green eyes
  '................',
  '..m..........m..',
  '..Om........mO..',
  '..OkO......OkO..',
  '..OkOmmWmmmOkO..',
  '..OOOWhWOOmOOO..',
  '.mOWOWhhwOOOwOO.',
  '.WOuVOhWOOuVOOw.',
  '.hOVvOWhOOVvOWO.',
  '.WWOOwhOOOOOwO..',
  'E.hWOOOmmOOOW.E.',
  '.EEWOmOOOOmOEE..',
  '...OWwOmmOOhO...',
  '....OOmOOOWO....',
  '......RRYR......',
  '................',
]);

// ---------- evolutions ----------
export const stormParrot = () => icon('stormParrot', [ // wings up, a thunderbolt in its claws
  '................',
  '.3...........3..',
  '.23...u.u...32..',
  '.223..3u3..322..',
  '.1223.232.3221..',
  '..122.2E2.221...',
  '..1122oYo2211...',
  '...1122Y2211....',
  '....1222221.....',
  '.....12221......',
  '......uFu.......',
  '.....uFu........',
  '....uFFFFu......',
  '.......uF.......',
  '......uF........',
  '......u.........',
].map((r, i) => (i === 15 ? '................' : r)));

export const tideTakerLine = () => icon('tideTakerLine', [ // a harpoon flung out of a breaking wave
  '................',
  '........NEEEEEE.',
  '.........nnNNEE.',
  '...LLLL....hWNE.',
  '..LLEELL..hWwNE.',
  '.LLAAAELLhWw.nE.',
  '.LAaaaALhWw..nN.',
  '.AaaB.LhWw....n.',
  '.aaB..hWwL......',
  '.aaB.hWw........',
  '.aaaBWwAL.......',
  '.BaaaBaaaALL....',
  '.BaaaaaaaaaAEL..',
  '.BBaaaaaaaaaaAL.',
  '..bBBBBBBBBBBBb.',
  '................',
]);

export const mastBreaker = () => icon('mastBreaker', [ // a mast snapped by the chain
  '................',
  '..SSSS....hWw...',
  '..ESSSSs.hWw....',
  '...ESSSShWw.....',
  '....ESSsWw......',
  '.....ssWwd......',
  '.....h.wd.......',
  '................',
  '.NNn.NNn..NNn...',
  'Nn.nNn.nNNEnnM..',
  '.nnM.nnM.NnnnMM.',
  '......h..nnnnMM.',
  '.....hhWhMnnMMm.',
  '.....hWWw.MMMm..',
  '.....hWWw.......',
  '................',
].map(r => '.' + r.slice(1)));

export function ramBattery() { // the ram's head, front on, with guns blazing on both sides
  return icon('ramBattery', [
    '................',
    '.F............F.',
    '..uf..nNNn..fu..',
    '...f.nNNNnn.f...',
    '..uuuunNnnuuuu..',
    '.uYYYYunnuYYYYy.',
    '.uY..yYnnYu..Yy.',
    '.uYuY.nnnn.uYYy.',
    '.yYyyqNnnnqMyYy.',
    '..yYynonnonyYy..',
    '...yyNNnnnMyy...',
    '.....NNnnnM.....',
    '.....nonnoM.....',
    '.....MnnnMm.....',
    '......mmmm......',
    '................',
  ]);
}

export const boardingParty = () => icon('boardingParty', [ // the black flag planted, two cutlasses crossed under it
  '................',
  '...hw...........',
  '...hwooooooo....',
  '...hwooEEEooooo.',
  '...hwoEEEEEoooo.',
  '...hwoEoEoEoooo.',
  '...hwooEEEooooo.',
  '...hwooEoEooo...',
  '.N.hwooooo....N.',
  '.EN.hw......nNE.',
  '..ENhw....nNEE..',
  '...ENNn.nNEE....',
  '....nEENEE......',
  '....uYnnuY......',
  '...uYwhwWuY.....',
  '................',
]);

export const scrapStorm = () => icon('scrapStorm', [ // nails, shards and shot flying every way from one blast
  '................',
  '.NN.....h....N..',
  '.NnM...hW...NnM.',
  '..MNn..Ww..nnM..',
  '....M.....nM....',
  '......FuuF......',
  '.nNn.uFEEFf..hh.',
  'NEnnMuEEEEfhWWw.',
  '.nnMmuEEEEf.ww..',
  '..Mm.fFEEFf.....',
  '......ffff......',
  '....h......NNn..',
  '..hWw..nM..nEnM.',
  '.hWw...Nn..nnMm.',
  '.ww....nM...Mm..',
  '................',
].map(r => '.' + r.slice(1)));

export const starfall = () => icon('starfall', [ // a star coming down, its tail behind it
  '................',
  '............fu..',
  '..........fuF...',
  '...f.....fuFu...',
  '........fuFu..f.',
  '.....u.uuFu.fu..',
  '.....uu.uufuF...',
  '.....uFu.ufu....',
  '.uuuuFEFuuuu....',
  '..YuFEEEFuY.....',
  '...YuEEFuY......',
  '...uFFuFFu......',
  '..uuuY.YuuY.....',
  '..uY.....yY.....',
  '................',
  '................',
]);

export const earthshaker = () => icon('earthshaker', [ // a shell bouncing over cracked ground
  '................',
  '.........mm.....',
  '........mNnm....',
  '........onnM....',
  '.........mm.....',
  '....u.......u...',
  '...u.........u..',
  '..uF.........Fu.',
  '..F....uu.......',
  '......uFFu......',
  '.....uFEEFu.....',
  '..hWWWuFFuWWWh..',
  '..wWWWWooWWWWw..',
  '..dwwwoowwwowd..',
  '...ddwwoowwwd...',
  '................',
]);
export const volcanoMortar = () => icon('volcanoMortar', [ // a mountain that spits kegs
  '................',
  '...hh...u...hh..',
  '...ww..uFu..ww..',
  '...hh..FEF..hh..',
  '......uFEFu.....',
  '.......uFu......',
  '......rRRRr.....',
  '.....nrRRrMn....',
  '....nNNrRMMm....',
  '...nNNNrrMMMm...',
  '...nNNnnMMMMm...',
  '..nNNnnMMMMMmm..',
  '..nNnnnMMMMmmm..',
  '.nnnnMMMMMmmmmm.',
  '................',
  '................',
]);
export const firebird = () => icon('firebird', [ // a parrot all in flames
  '................',
  '.u...........u..',
  '.Fu..........Fu.',
  '.FFu...uu...uFF.',
  '.RFFu.uFFu.uFFR.',
  '.rRFFuFEoFuFFRr.',
  '..rRFFFFYyFFRr..',
  '...rRFFFFYFRr...',
  '....rRFFFFRr....',
  '.....rRFFRr.....',
  '......uFFu......',
  '.....uFuuFu.....',
  '....uFu..uFu....',
  '....Fu....uF....',
  '....u......u....',
  '................',
]);

// ---------- the Shipyard's upgrades ----------
export const hullPlanks = () => icon('hullPlanks', [ // three new planks, stacked, with their sawn ends
  '................',
  '................',
  '....hhhhhhhhhhh.',
  '...hhhhhhhhhhiT.',
  '..hhWhhhhWhhiTw.',
  '..WWWWWWWWWWTtw.',
  '..wwwwwwwwwwtw..',
  '................',
  '.hhhhhhhhhhhiT..',
  '.WNWWWWWWWNWTtw.',
  '.wwwwwwwwwwwtww.',
  '................',
  '..hhhhhhhhhhhiT.',
  '..WNWWWWWWWNWTt.',
  '..wwwwwwwwwwwtw.',
  '................',
]);

export function gunCrew() { // an open gun port, the muzzle run out at you
  const g = grid(16, 16);
  paste(g, icon('gunPort', [
    '................',
    '.hhhhhhhhhhhhhh.',
    '.RqqqqqqqqqqqqR.',
    '.rRRRRRRRRRRRRr.',
    '.hhoooooooooohh.',
    '.WWoooooooooowW.',
    '.wwoooooooooowd.',
    '.hhoooooooooohh.',
    '.WWoooooooooowW.',
    '.wwoooooooooowd.',
    '.hhoooooooooohh.',
    '.WWoooooooooowW.',
    '.wwoooooooooowd.',
    '.hhhhhhhhhhhhhh.',
    '.wwwwwwwwwwwwwd.',
    '................',
  ]));
  lay(g, m => ellipse(m, 8, 8.6, 4.2, 4.2), IRON, { base: 2 });
  lay(g, m => ellipse(m, 8, 8.6, 1.8, 1.8), ['O', 'O', 'O', 'O']);
  return rows(g);
}

export const sailCloth = () => icon('sailCloth', [ // a roll of new canvas, tied in blue
  '................',
  '................',
  '..........SSSs..',
  '........SSEEEsc.',
  '......SSEESSSsc.',
  '....lPEESSSSssc.',
  '..SSlPPSSSlPscc.',
  '.SEEElPPSSlPPc..',
  '.EssEElPSssPp...',
  'SEsccsEPPsscp...',
  '.EscSsSPpcc.....',
  '.EsscsSppc......',
  '.sEEESsc........',
  '..ssscc.........',
  '................',
  '................',
].map(r => '.' + r.slice(1)));

export const longGlass = () => icon('longGlass', [ // a long brass glass on a tripod
  '................',
  '...........uuY..',
  '........uYuYAL..',
  '.....hW.YYyYAL..',
  '..uYhWWwYyyyyY..',
  '.uYyWWwdy..yy...',
  '.Yy.wd.MN.......',
  '.y.....Mn.......',
  '......hWWw......',
  '......hWWw......',
  '.....hW.Ww......',
  '.....hW..Ww.....',
  '....hW...Ww.....',
  '....hW....Ww....',
  '...hW.....Ww....',
  '................',
]);

export const spareCharts = () => icon('spareCharts', [ // an unrolled sea chart: a dotted course to the X
  '................',
  '.iii........iii.',
  '.iTtiiiiiiiiiTt.',
  '.iTtiiiiiiiiiTt.',
  '.iTtivviiRiRiTt.',
  '.iTtvvGiiiRiiTt.',
  '.iTtiviiiRiRiTt.',
  '.iTtiiiiiiiiiTt.',
  '.iTtiiowiowiiTt.',
  '.iTtioiiiiiviTt.',
  '.iTtiwiiiivvGTt.',
  '.iTtTTTTTTTTTTt.',
  '.iTt........iTt.',
  '.ttt........ttt.',
  '................',
  '................',
]);

export const blackSpots = () => icon('blackSpots', [ // a torn scrap of paper with the black spot on it
  '................',
  '...ii.iiii.ii...',
  '..iTTiTTTTiTTi..',
  '..iTTTTTTTTTTt..',
  '.iTTTTooooTTTt..',
  '.iTTTooooooTTTt.',
  '..iTooomooooTTt.',
  '..iTooooooooTt..',
  '.iTTooooooooTt..',
  '.iTTooooooooTTt.',
  '.iTTTooooooTTTt.',
  '..iTTTooooTTTt..',
  '..iTTTTTTTTTTt..',
  '..iTttTTttTTtt..',
  '...tt.tttt.tt...',
  '................',
]);

export const seaBiscuits = () => icon('seaBiscuits', [ // two hard round biscuits, pricked, one with a bite out
  '................',
  '.......hhhhh....',
  '.....hhiiiiihh..',
  '....hiiiwiiiiW..',
  '...hiiwiiiwiiiW.',
  '...hiiiiiiiiiiW.',
  '..hhhhhiiwiiiiW.',
  '.hiiiiihiiiwiW..',
  'hiiwiiiihiiiiW..',
  'hiiiiiwiiWiWW...',
  'hiwiiiiiiWWW....',
  'hiiiiwiiW.......',
  'WiiwiiiW........',
  '.WiiiiiiW.......',
  '..WWWWWW........',
  '................',
]);

export const seaChest = () => icon('seaChest', [ // a small sailor's chest, open, a little gold inside
  '................',
  '...hhhhhhhhhh...',
  '..hWWWWWWWWWWw..',
  '..WwwwwwwwwwWw..',
  '..WwoooooooowW..',
  '..Wwoouuuooowd..',
  '..WuYYuYYuuYud..',
  '.YuYuuYYuYYuYYy.',
  '.hhhhhhhhhhhhhh.',
  '.WWWWWyYYyWWWWw.',
  '.WwwwwYooYwwwwd.',
  '.WWWWWyooyWWWWw.',
  '.Wwwwwwyywwwwwd.',
  '.WWWWWWWWWWWWWw.',
  '.dddddddddddddd.',
  '................',
]);

export const ironPlating = () => icon('ironPlating', [ // three riveted iron plates
  '................',
  '.NNNNNNNNNNNNNn.',
  '.NunnnnnnnnnunM.',
  '.NnnnnnnnnnnnnM.',
  '.nMMMMMMMMMMMMm.',
  '................',
  '.NNNNNNN.NNNNNn.',
  '.NunnnnM.NnnunM.',
  '.NnnnnnM.NnnnnM.',
  '.nMMMMMm.nMMMMm.',
  '................',
  '.NNNNNNNNNNNNNn.',
  '.NunnnnnnnnnunM.',
  '.NnnnnnnnnnnnnM.',
  '.nMMMMMMMMMMMMm.',
  '................',
]);

export const caulking = () => icon('caulking', [ // a tar bucket and its brush
  '.............hT.',
  '............hWw.',
  '...........hWw..',
  '..........hWw...',
  '.........hWw....',
  '........iTt.....',
  '...nNNNNTtTNn...',
  '..nMooooottoMm..',
  '..nmoooooooomm..',
  '..hWnNNNNNnWWw..',
  '..hWWWWWWWWWWw..',
  '..nNNnnnnnnnMm..',
  '...hWWWWWWWWw...',
  '...hWWWWWWWWw...',
  '...nNnnnnnnMm...',
  '................',
]);

export const dryPowder = () => icon('dryPowder', [ // a powder horn with a brass cap
  '................',
  '..........uY....',
  '.........uYYy...',
  '........EYYy....',
  '.......EiSy.....',
  '.hh...EiSs......',
  '.hWh.EiiSs......',
  '.wWWEiiSSc......',
  '..wYiiiSSs......',
  '...YYiSSSc......',
  '...yYYSSc.......',
  '....yYYsc.......',
  '.....yYy........',
  '......o.........',
  '.....ooo........',
  '................',
]);

export const seaStories = () => icon('seaStories', [ // an open book with a small ship on the page
  '................',
  '................',
  '..iiiii..iiiii..',
  '.iEEEEEiiEEEEEi.',
  '.iEooEEiiEEPEEi.',
  '.iEEEEEiiEEPPEi.',
  '.iEoooEiiEEPPPi.',
  '.iEEEEEiiEEPEEi.',
  '.iEooEEiiEWWWWi.',
  '.iEEEEEiiEEWWEi.',
  '.iEoooEiiEaaaai.',
  '.iTTTTTttTTTTTi.',
  '.RRRRRRrrRRRRRR.',
  '.rrrrrr..rrrrrr.',
  '................',
  '................',
]);

export const deepPockets = () => icon('deepPockets', [ // a coat pocket full of coins
  '................',
  '.....uY..uY.....',
  '....uYYyuYYy....',
  '.uY.uYYyuYYy.uY.',
  'uYYyYyyuYyyyuYYy',
  '.lllllllllllllP.',
  '.lPPPPPPPPPPPPp.',
  '.PPPPPPYYPPPPPp.',
  '.PlPPPPYyPPPPlp.',
  '.PPPPPPPPPPPPPp.',
  '.PlPPPPPPPPPPlp.',
  '.PPPPPPPPPPPPPp.',
  '..PlPPPPPPPPlp..',
  '..pPPlPlPlPPPp..',
  '...pppppppppp...',
  '................',
]);

export const keenEye = () => icon('keenEye', [ // a keen eye with a target in it
  '................',
  '................',
  '....kkkkkkkk....',
  '..kkKKKKKKKKkk..',
  '.kKKEEEEEEEEKKk.',
  '.KEEEEPPPPEEEEK.',
  'KEEEEPlPPPpEEEEK',
  'EEEEPlPooPPpEEEE',
  'EEEEPPoooopPEEEE',
  'KEEEEPPoopPEEEEK',
  '.KEEEEPPppEEEEK.',
  '.kKKEEEEEEEEKKk.',
  '..kkKKKKKKKKkk..',
  '....kkkkkkkk....',
  '................',
  '................',
]);

export const heavyShot = () => icon('heavyShot', [ // a great iron ball bursting out in sparks
  '.......u........',
  '..u....Y....u...',
  '...Y..uFu..Y....',
  '....fFFFFFf.....',
  '...fFMMMMMFf....',
  '..uFMNNnMMmFu...',
  '.YFMNEnnnMMmFYu.',
  '...FMNnnnMMm....',
  '.uYFMnnnMMMmFYu.',
  '...FMMMMMMmmF...',
  '..uFmMMMmmmFu...',
  '...YfmmmmmfY....',
  '..Y..fFFFf..Y...',
  '.u....uYu....u..',
  '.......Y........',
  '................',
]);

export const armoury = () => icon('armoury', [ // three guns in a rack
  '................',
  '...nN..nN..nN...',
  '...nM..nM..nM...',
  '..hhhhhhhhhhhhh.',
  '..wWWWWWWWWWWWw.',
  '...nM..nM..nM...',
  '...nM..nM..nM...',
  '...nM..nM..nM...',
  '..yYu.yYu.yYu...',
  '..hWw.hWw.hWw...',
  '..hWw.hWw.hWw...',
  '..hhhhhhhhhhhhh.',
  '..wWWWWWWWWWWWw.',
  '..hWWwhWWwhWWw..',
  '...ww..ww..ww...',
  '................',
]);

export const ramBow = () => icon('ramBow', [ // an iron-capped ram on a bow
  '................',
  '................',
  '.WWh............',
  '.wWWWhh.........',
  '.wwWWWWhh.......',
  '.dwwwWWWWmm.....',
  '.dwwwwwwMMnmm...',
  '.odddddmMnNNnnm.',
  '.odddddmMMMnnnNm',
  '.dwwwwwwmMMMmm..',
  '.dwwwWWWWmm.....',
  '.wwWWWWhh.......',
  '.wWWWhh.........',
  '.WWh............',
  '................',
  '................',
]);

export const copperBottom = () => icon('copperBottom', [ // a hull seen from the side, plated in copper below the water
  '................',
  '................',
  '.h............h.',
  '.Whhhhhhhhhhhhh.',
  '.wWWWWWWWWWWWWw.',
  '.dwwwwwwwwwwwwd.',
  '.iiiiiiiiiiiiii.',
  '.TyYyTyYyTyYyTy.',
  '.tYyYtYyYtYyYtY.',
  '.TyYyTyYyTyYyT..',
  '..TTTTTTTTTTTT..',
  '...tYyYtYyYtY...',
  '....TyYyTyYT....',
  '......tttt......',
  '................',
  '................',
]);

export const extraSails = () => icon('extraSails', [ // one mast crowded with three sails
  '.......w........',
  '.....SSSSS......',
  '.....SEESS......',
  '.....sssss......',
  '.......w........',
  '...SSSSSSSSS....',
  '...SEEESSSSs....',
  '...SSSSSSSSs....',
  '...sssssssss....',
  '.......w........',
  '.SSSSSSSSSSSSS..',
  '.SEEEESSSSSSSs..',
  '.SEESSSSSSSSSs..',
  '.SSSSSSSSSSSss..',
  '.ccsssssssssc...',
  '.......w........',
]);

export const wanted = () => icon('wanted', [ // a wanted poster with a skull and a gold coin
  '................',
  '..hiiiiiiiiiih..',
  '..iiooooooooii..',
  '..iiiiiiiiiiii..',
  '..iiiEEEEEiiii..',
  '..iiEEEEEEEiii..',
  '..iiEoEEEoEiii..',
  '..iiEEEoEEEiii..',
  '..iiiEEEEEiiii..',
  '..iiiEoEoEiiii..',
  '..iiiiiiiiiiii..',
  '..iiioiyYyioii..',
  '..iioiiYuYiioi..',
  '..iiiiiyYyiiii..',
  '..TTTTTTTTTTTT..',
  '................',
]);

export const CONTENT_ICONS = [
  ['swivelGun', swivelGun, 'Swivel Gun: a slim brass gun on an iron fork'],
  ['grapeshot', grapeshot, 'Grapeshot: a pile of small iron balls'],
  ['chainShot', chainShot, 'Chain Shot: two balls on a chain'],
  ['harpoonLine', harpoonLine, 'Harpoon Line: a barbed harpoon and its line'],
  ['boardingCrew', boardingCrew, 'Boarding Crew: a crew hand with a cutlass in the teeth'],
  ['signalFlares', signalFlares, 'Signal Flares: a hand flare'],
  ['spyglass', spyglass, 'Spyglass (crew): the view through the glass'],
  ['ironFigurehead', ironFigurehead, "Iron Figurehead: an iron ram's head on the bow"],
  ['quartermaster', quartermaster, 'Quartermaster: brass scales with coins'],
  ['shipsCat', shipsCat, "Ship's Cat"],
  ['stormParrot', stormParrot, 'Storm Parrot (Parrot Familiar + Lookout)'],
  ['tideTakerLine', tideTakerLine, 'Tide-Taker Line (Harpoon Line + Sailmaker)'],
  ['mastBreaker', mastBreaker, 'Mast Breaker (Chain Shot + Spyglass)'],
  ['ramBattery', ramBattery, 'Ram Battery (Swivel Gun + Iron Figurehead)'],
  ['boardingParty', boardingParty, "Boarding Party (Boarding Crew + Ship's Cook)"],
  ['scrapStorm', scrapStorm, 'Scrap Storm (Grapeshot + Salvager)'],
  ['starfall', starfall, 'Starfall (Signal Flares + Lucky Doubloon)'],
  ['earthshaker', earthshaker, 'Earthshaker (Mortar + Carpenter)'],
  ['volcanoMortar', volcanoMortar, 'Volcano Mortar (Mortar + Powder Kegs)'],
  ['firebird', firebird, 'Firebird (Parrot Familiar + Signal Flares)'],
  ['hullPlanks', hullPlanks, 'Shipyard: Hull Planks'],
  ['gunCrew', gunCrew, 'Shipyard: Gun Crew'],
  ['sailCloth', sailCloth, 'Shipyard: Sail Cloth'],
  ['longGlass', longGlass, 'Shipyard: Long Glass'],
  ['spareCharts', spareCharts, 'Shipyard: Spare Charts'],
  ['blackSpots', blackSpots, 'Shipyard: Black Spots'],
  ['seaBiscuits', seaBiscuits, 'Shipyard: Sea Biscuits'],
  ['seaChest', seaChest, 'Shipyard: Sea Chest'],
  ['ironPlating', ironPlating, 'Shipyard: Iron Plating'],
  ['caulking', caulking, 'Shipyard: Caulking'],
  ['dryPowder', dryPowder, 'Shipyard: Dry Powder'],
  ['seaStories', seaStories, 'Shipyard: Sea Stories'],
  ['deepPockets', deepPockets, 'Shipyard: Deep Pockets'],
  ['keenEye', keenEye, 'Shipyard: Keen Eye'],
  ['heavyShot', heavyShot, 'Shipyard: Heavy Shot'],
  ['armoury', armoury, 'Shipyard: Armoury'],
  ['ramBow', ramBow, 'Fitting: Ram Bow'],
  ['copperBottom', copperBottom, 'Fitting: Copper Bottom'],
  ['extraSails', extraSails, 'Fitting: Extra Sails'],
  ['wanted', wanted, 'The Bounty Captain: a wanted poster'],
];
