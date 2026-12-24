// The relics for the museum on the start island (CAVE-36): 16 x 16 icons, and the same pictures lie on the cave floor.
import { fromRows, rows, outline, grid, paste } from './pix.js';

const relic = text => () => { const g = fromRows(text.trim().split('\n').map(l => l.trim())), out = grid(16, 16); return rows(outline(paste(out, g, Math.floor((16 - g[0].length) / 2), Math.floor((16 - g.length) / 2)))); };
export const RELICS = [
  ['relicCrab', relic(`
    .uY........Yu.
    uYY........YYu
    YY.Y......Y.YY
    .YYY......YYY.
    ..yY.O..O.Yy..
    ...YuuuuuuY...
    ..YuuYYYYYYy..
    y.YuYYYYYYYy.y
    .yYYYYyyYYYyy.
    ..yyYYYYYYyy..
    .y..yyyyyy..y.
    y..y......y..y`), 'Relic: Golden Crab'],
  ['relicCompass', relic(`
    ......yy......
    ......YY......
    ....yYYYYy....
    ...YuSSSSYy...
    ..YuSSSqSSYy..
    .YuSSSSqRSSYy.
    .YSSSSqqRSSYy.
    .YSSSSooRSSYy.
    .YSSSSnoSSSYy.
    .YSSSSnNSSsYy.
    ..YSSSnSSsYy..
    ...YssssssY...
    ....yyyyyy....`), 'Relic: Old Compass'],
  ['relicFrog', relic(`
    ...VV....VV...
    ..VEOv..VEOv..
    ..vOOvVVvOOv..
    .vVVVVVVVVVVv.
    .vVVVVVVVVVvv.
    .GOOvvvvvvOOG.
    ..GvOOOOOOvG..
    .vVvvVVVVvvvG.
    vVvGvVVVvvGvvG
    vvGGvvvvvvGGvG
    vvGvGvvvvGvGvG
    .GVvvG..GVvvG.`), 'Relic: Jade Frog'],
  ['relicMask', relic(`
    .v..NNNNNN..V.
    .vVNNnnnnnNvV.
    ..NnnnnnnnnvM.
    .NnnnnnnnnnnM.
    .NnMMnnnnMMnM.
    .NMOOMnnMOOMM.
    .NnFOnnnnFOnM.
    .NnnnnNnnnnnM.
    .VnnnnNMnnnnM.
    .vVnnNMMnnnMM.
    ..vMOnnnnOMM..
    ..NnMOOOOMnM..
    ...nnnnnnMM...
    ....MMMMMM....`), 'Relic: Mossy Mask'],
  ['relicSkull', relic(`
    ....EENNNN....
    ..EENNNNNNNn..
    .EENNNNNNNNnn.
    .ENNNNNNNNNnn.
    .ENNNNNNNNNnn.
    .NOOONNNOOOnn.
    .NOjOONOOjOnM.
    .NOOONNNOOOnM.
    .nNNNNOONNnnM.
    ..nNNNOONnnM..
    ...nNNNNnnM...
    ...NONONOnM...
    ...NONONOnM...
    ....nnnnnM....`), 'Relic: Silver Skull'],
  ['relicFlute', relic(`
    ...........SE.
    ..........SEEs
    .........SEEsc
    ........SEOsc.
    .......SEEsc..
    ......SEOsc...
    .....SEEsc....
    ....SEOsc.....
    ...REEsc......
    ..SRRsc...q...
    .SEsRR...qR...
    SEEsc....R.R..
    sEsc....R..R..
    .cc...........`), 'Relic: Bone Flute'],
  ['relicStar', relic(`
    ......LL......
    ......LL......
    .....LEEA.....
    .....LEEA.....
    LLLLLEEEEAAAAA
    .LEEEEELEEAAa.
    ..LEEELLLEAa..
    ...LELLLLAa...
    ...LEELLAAa...
    ..LEELLAAAAa..
    ..LELAA.aAAa..
    .LLAa....aAaa.
    .Aa........aa.`), 'Relic: Frozen Star'],
  ['relicEye', relic(`
    .....JEEj.....
    ...JJEEEjjX...
    ..JEESSSSSjX..
    .JESSSSSSSSjX.
    .JSSSAAAASSjX.
    JESSAaOOaASSjX
    JSSSAOEOOASSjX
    jSSSAOOOOASSXx
    .jSSAaOOaAsSX.
    .jSSSAAAAssXx.
    ..jsSSSssssX..
    ...XjssssXx...
    .....XXXx.....`), 'Relic: Crystal Eye'],
  ['relicScale', relic(`
    ......qq......
    .....qFqR.....
    ....qFffRR....
    ...qFfqfRRR...
    ..qFfqqRfRRr..
    ..qfqqRRRfRr..
    .qFfqRRRRRfRr.
    .qfqqRfRRRfRr.
    .qfqRfRfRRRRr.
    .RfRRRfRRRRrr.
    ..RRfRRRfRRr..
    ..rRRfRfRRrr..
    ...rrRRRrrr...
    .....rrrr.....`), 'Relic: Dragon Scale'],
  ['relicOpal', relic(`
    ....yYuuYy....
    ..yYfFFFfYYy..
    .yYFFEEFFffYy.
    .YfFEEFFfffqY.
    yYFFFFFfffqqYy
    YfFFFffffqqRRY
    YffffffqqqRRRY
    yqqqqqqqRRR1Yy
    .YRqqqRRR221Y.
    .yYRRR22211Yy.
    ..yYY1111YYy..
    ....yYYYYy....
    ......yy......`), 'Relic: Fire Opal'],
  ['relicEgg', relic(`
    .....3333.....
    ....3EE322....
    ...3EE32222...
    ...3E3222221..
    ..3E32jj2221..
    ..3322jJ22211.
    .333222222211.
    .322jj222j211.
    .322jJ22jJ211.
    .322222222111.
    .2222j2222111.
    ..222222j111..
    ...21111111...
    a.aa1111111aa.
    AaaAaaaAaaaAaa`), 'Relic: Kraken Egg'],
  ['relicCrown', relic(`
    ......uu......
    u....uqRy....u
    uu...uRry...uy
    uYu...uy...uYy
    uYYu.uYYy.uYYy
    uYYYuYYYYuYYYy
    uYvYYYYYYYYvYy
    vVYYYqRYYYYYVy
    vYYYYRrYYYYYYv
    uyyyyyyyyyyyyv
    uYjYYAaYYjYYYy
    yyyyyyyyyyyyyy`), 'Relic: Sunken Crown'],
];
