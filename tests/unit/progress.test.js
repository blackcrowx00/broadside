// Progress bars (PROG rules): what they say and how full they are.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { levelAt } from '../../web/engine/captain.js';
import { shipsView } from '../../web/engine/hulls.js';
import { yardView } from '../../web/engine/shipyard.js';
import { fittingsView } from '../../web/engine/fittings.js';
import { xpFor, toPrice, lookProgress, badgeProgress, buyProgress, meter } from '../../web/js/progress.js';
import { looksOf } from '../../web/js/badges.js';
import { emptySave } from '../../web/js/save.js';

const save = o => ({ ...emptySave(DATA), ...o }), look = (s, kind, id) => lookProgress(DATA, s, looksOf(DATA, s, kind).find(l => l.id === id));

test('PROG-1 a look still to earn says how far it is, and an earned one has no bar', () => {
  const s = save({ sailed: { sloop: 7 * 60, frigate: 60 * 60 }, captainXp: xpFor(DATA, 4) });
  assert.deepEqual(look(s, 'flag', 'skull'), { share: 7 / 20, words: '7/20' });
  assert.deepEqual(look(s, 'pattern', 'checks'), { share: 60 / 240, words: '60/240' });
  assert.equal(look(s, 'flag', 'cross'), null); assert.equal(look(s, 'flag', 'plain'), null); assert.equal(look(s, 'flag', 'anchor'), null, 'open at level 4');
  const bow = look(s, 'bow', 'mermaid'); assert.equal(bow.words, 'Lv 4/13'); assert.ok(bow.share > 0 && bow.share < 1);
  for (const kind of ['flag', 'pattern', 'bow']) for (const l of looksOf(DATA, save(), kind)) assert.equal(!!lookProgress(DATA, save(), l), l.left > 0 && !l.salvage, l.id);
});

test('PROG-2 a ship\'s badge goes to its flag first, then to its sail pattern, then is full', () => {
  const at = m => badgeProgress(DATA, save({ sailed: { sloop: m * 60 } }), 'sloop');
  assert.deepEqual([at(0), at(10), at(20), at(120), at(999)], [{ share: 0, words: 'Flag 0/20 min' }, { share: 0.5, words: 'Flag 10/20 min' }, { share: 20 / 240, words: 'Sails 20/240 min' }, { share: 0.5, words: 'Sails 120/240 min' }, { share: 1, words: 'Flag and sails' }]);
});

test('PROG-3 a ship, a rank and a Fitting show the way to their level, then to their price, then the price alone', () => {
  for (let l = 1; l <= DATA.captain.levels.length; l++) { assert.equal(levelAt(DATA, xpFor(DATA, l)), l); if (l > 1) assert.equal(levelAt(DATA, xpFor(DATA, l) - 1), l - 1); }
  assert.deepEqual([toPrice(120, 300), toPrice(300, 300), toPrice(5, null), toPrice(0, 0)], [{ share: 0.4, words: '120/300' }, null, null, null]);
  const views = s => [...shipsView(DATA, s).filter(v => !v.owned).map(v => [v, v.price]), ...yardView(DATA, s).map(v => [v, v.cost]), ...fittingsView(DATA, s).map(v => [v, v.price])];
  const low = save(), high = { captainXp: 8830, bossWins: 1 };
  let n = 0; for (const [v, price] of views(low)) { const p = buyProgress(DATA, low, v, price); if (v.opens > 1) { n++; assert.match(p.words, /^0\/[\d,]+ XP$/, v.id); } }
  assert.ok(n > 20);
  for (const [v, price] of views(save(high))) if (price) assert.equal(buyProgress(DATA, save(high), v, price).words, `0/${price.toLocaleString('en')}`, v.id);
  for (const [v, price] of views(save({ ...high, doubloons: 99999 }))) assert.equal(buyProgress(DATA, save({ ...high, doubloons: 99999 }), v, price), null, v.id);
});

test('PROG-1 to PROG-4 the bar sits behind its words, and goes when there is nothing to fill', () => {
  const set = new Set(), style = {}, e = { classList: { toggle: (c, on) => (on ? set.add(c) : set.delete(c)) }, style: { setProperty: (k, v) => { style[k] = v; } } };
  meter(e, { share: 0.426, words: '3/7' }); assert.deepEqual([e.textContent, style['--p'], set.has('progbar')], ['3/7', '43%', true]);
  meter(e, null, 'Yours'); assert.deepEqual([e.textContent, set.has('progbar')], ['Yours', false]);
});
