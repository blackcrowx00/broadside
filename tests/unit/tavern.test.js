// The tavern's rules (docs/RULES.md, section 7), its words on screen, and how it
// sits in the port. TAV-8, TAV-13 and WHL-5 are in tavern-exact and tavern-bot-*.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DATA } from '../../web/data/index.js';
import { step, command, applyUpgrade, upgradePool, offerInfo, results, fingerprint } from '../../web/engine/sim.js';
import { gameInfo, maxStake, playsLeft, newTavern, potOf, tideSide, tideView, wheelSlices, TAVERN_COMMANDS } from '../../web/engine/tavern.js';
import { botInput } from '../../web/engine/bot.js';
import { randInt, makeRng } from '../../web/engine/rng.js';
import { createFlow, flowEvent, canTick } from '../../web/js/flow.js';
import { percent, potText, sideText, cashText, tideTable, tideHelp, whyClosed, chanceWords, prizeText, sliceAngles, spinTurn } from '../../web/js/tavern.js';
import { inPort, toPort, maxOut } from './tavern-kit.js';
import { run, IDLE } from './helpers.js';

const { tavern: T, highTide: H, wheel: W } = DATA;
const clone = structuredClone;
// In port with gold to play.
const rich = (gold = 200, patch, opts) => { const s = inPort(patch, opts); s.ship.gold = gold; return s; };
// A High Tide play whose cards come in this order (the rest of the deck follows).
function dealt(s, stake, first) {
  assert.deepEqual(command(s, 'highTideStake', stake), { ok: true });
  const rest = []; for (let v = 1; v <= H.topCard; v++) if (!first.includes(v)) rest.push(v);
  s.tavern.high.deck = [...first, ...rest];
}
// Set the tavern stream so the next spin lands on this slice.
function rig(s, id) {
  const slices = wheelSlices(s), k = slices.findIndex(x => x.id === id), from = slices.slice(0, k).reduce((a, x) => a + x.weight, 0);
  for (let seed = 1; seed < 100000; seed++) { const v = randInt(makeRng(seed), slices[0].total); if (v >= from && v < from + slices[k].weight) { s.rng.tavern.s = seed; return; } }
}
const spinTo = (s, id) => { rig(s, id); const r = command(s, 'wheelSpin'); assert.equal(r.id, id); return r; };

test('TAV-1 the tavern is played with in-run gold only: a play moves gold and nothing outside the run', () => {
  const s = rich();
  const gold = s.ship.gold;
  dealt(s, 10, [5, 6]);
  assert.equal(s.ship.gold, gold - 10);
  command(s, 'highTideCashOut');
  assert.equal(s.ship.gold, gold);
  assert.ok(command(s, 'highTideStake', 5, { tickets: 1 }).ok, 'the only price is the stake');
  assert.ok(!('tickets' in T) && !('price' in T));
});

test('TAV-2 no part of the game needs the tavern: Cast Off without going in, and a bot run never plays', () => {
  const s = inPort();
  const before = s.rng.tavern.s;
  for (let k = 0; k < 50 && s.mode === 'port'; k++) step(s, botInput(s));
  assert.equal(s.leg, 2);
  assert.equal(s.rng.tavern.s, before, 'the whole-run bot keeps out of the tavern');
  assert.equal(s.tavernNet, 0);
});

test('TAV-3 each port allows tavern.playsPerPort plays across all games, counted when the stake is placed', () => {
  const s = rich(1000);
  assert.equal(playsLeft(s), T.playsPerPort);
  command(s, 'highTideStake', 5);
  assert.equal(playsLeft(s), T.playsPerPort - 1, 'counted at the stake');
  command(s, 'highTideCashOut');
  command(s, 'wheelSpin');
  if (s.tavern.picker) command(s, 'wheelPick', 0);
  assert.equal(playsLeft(s), T.playsPerPort - 2, 'across both games');
  command(s, 'highTideStake', 5); command(s, 'highTideCashOut');
  assert.equal(playsLeft(s), 0);
  const gold = s.ship.gold;
  assert.equal(gameInfo(s, 'highTide').reason, 'plays');
  assert.ok(command(s, 'highTideStake', 5).error);
  assert.equal(s.ship.gold, gold);
  command(s, 'castOff');
  toPort(s);
  assert.equal(playsLeft(s), T.playsPerPort, 'a new port, new plays');
});

test('TAV-4 a stake is whole gold from tavern.minStake to floor(gold × tavern.maxStakeShare); a game whose stake can\'t fit is closed with the reason', () => {
  for (const [gold, max] of [[0, 0], [24, 4], [25, 5], [29, 5], [74, 14], [75, 15], [180, 36], [999, 199], [5000000005, 1000000001]]) {
    const s = rich(gold);
    assert.equal(maxStake(s), max, `${gold} gold`);
    assert.equal(gameInfo(s, 'highTide').open, max >= T.minStake);
    assert.equal(gameInfo(s, 'wheel').open, max >= W.fee, `the fee follows the same limit at ${gold} gold`);
  }
  const s = rich(100);
  for (const bad of [4, 21, 5.5, -5, NaN, '10', undefined]) assert.ok(command(s, 'highTideStake', bad).error, String(bad));
  assert.equal(s.ship.gold, 100);
  assert.equal(s.tavern.plays, 0, 'a refused stake is not a play');
  assert.ok(command(s, 'highTideStake', 20).ok);
  const poor = rich(40);
  assert.ok(command(poor, 'wheelSpin').error);
  const g = gameInfo(poor, 'wheel');
  assert.deepEqual([g.reason, g.needGold], ['gold', 75]);
  assert.equal(whyClosed(DATA, g, 'wheel'), 'Needs 75 gold: a stake is at most 20% of it.');
  assert.equal(gameInfo(rich(24), 'highTide').needGold, 25);
});

test('TAV-5 the odds shown are the odds played: the first-guess table matches the rules, and a wheel spin draws from the slices shown', () => {
  const all = readFileSync(new URL('../../docs/RULES.md', import.meta.url), 'utf8'), md = all.slice(all.indexOf('| Face card |'));
  for (const row of tideTable(DATA)) {
    const line = md.match(new RegExp(`^\\| ${row.face} \\| (.*) \\| (.*) \\|$`, 'm'));
    for (const [cell, want] of [[row.higher, line[1]], [row.lower, line[2]]]) {
      if (want === 'off') assert.equal(cell.chance, 'off');
      else { assert.ok(want.startsWith(cell.chance), `${row.face}: ${want}`); assert.ok(want.endsWith(cell.pays), `${row.face}: ${want}`); }
    }
  }
  // Every one of the wheel's 100 equal rolls lands where the shown weights say.
  const s = rich(1000), count = {}, shown = wheelSlices(s);
  for (let n = 0; n < 2000; n++) {
    s.tavern = newTavern(); s.ship.gold = 1000; s.ship.hull = 10;
    const roll = randInt(clone(s.rng.tavern), shown[0].total);
    const { id } = command(s, 'wheelSpin');
    let at = 0; const want = shown.find(x => (at += x.weight) > roll);
    assert.equal(id, want.id);
    count[id] = 1;
  }
  assert.equal(Object.keys(count).length, shown.length);
});

test('TAV-6 a result is decided when the play is committed, from the tavern stream; the wheel always stops on the middle of the slice', () => {
  const s = rich(1000);
  command(s, 'highTideStake', 10);
  const rng = s.rng.tavern.s, deck = [...s.tavern.high.deck];
  const v = tideView(s);
  command(s, 'highTideGuess', v.higher.off ? 'lower' : 'higher');
  assert.equal(s.rng.tavern.s, rng, 'a guess draws nothing: the deck was shuffled at the stake');
  assert.deepEqual((s.tavern.high ? s.tavern.high.deck : [...s.tavern.last.seen, ...deck.slice(2)]), deck);
  const slices = wheelSlices(s), a = sliceAngles(slices);
  slices.forEach((x, i) => {
    const turn = spinTurn(slices, i, W.spinTurns, 1), under = ((-turn % 1) + 1) % 1; // the wheel's angle under the pointer
    assert.ok(Math.abs(under - (a[i].from + a[i].to) / 2) < 1e-9, x.id);
    assert.equal(spinTurn(slices, i, W.spinTurns, 0), 0);
  });
});

test('TAV-7 DET-3 DET-4 the tavern draws only from its own stream: the sea and loot streams never move', () => {
  const s = rich(5000), sea = s.rng.sea.s, loot = s.rng.loot.s;
  for (let n = 0; n < 200; n++) {
    s.tavern = newTavern(); s.ship.gold = 5000;
    command(s, 'highTideStake', 50); command(s, 'highTideGuess', tideView(s).higher.off ? 'lower' : 'higher'); if (s.tavern.high) command(s, 'highTideCashOut');
    command(s, 'wheelSpin'); // cards are dealt too, but not picked
  }
  assert.equal(s.rng.sea.s, sea);
  assert.equal(s.rng.loot.s, loot);
  // The next leg is the same whether or not the ship played.
  const leg2 = play => {
    const r = inPort(d => { d.leg.durationSec = 1; }, { waves: true });
    r.ship.gold = 100;
    if (play) { command(r, 'highTideStake', 5); command(r, 'highTideCashOut'); }
    command(r, 'castOff');
    r.tavernNet = 0; r.rng.tavern.s = 0;
    for (let k = 0; k < 50; k++) step(r, IDLE);
    return fingerprint(r);
  };
  assert.equal(leg2(true), leg2(false));
});

test('TAV-9 GOLD-2 tavern gold is never gold earned at sea, so it never changes doubloons; it has its own line in the results', () => {
  const s = rich(1000);
  s.goldEarned = 95;
  spinTo(s, 'fairWind');
  assert.equal(s.ship.gold, 1000 - W.fee + 30);
  assert.equal(s.goldEarned, 95);
  assert.equal(s.tavernNet, 15);
  dealt(s, 100, [5, 1]);
  command(s, 'highTideGuess', 'higher');
  assert.equal(s.goldEarned, 95, 'a loss doesn\'t lower it');
  assert.equal(s.tavernNet, -85);
  command(s, 'quit');
  const r = results(s);
  assert.deepEqual([r.goldAtSea, r.tavernNet, r.doubloons], [95, -85, 9]);
});

test('TAV-10 PORT-4 Leave is one tap from every tavern screen, and leaving never loses anything: High Tide cashes out, a Free Upgrade waits', () => {
  for (const [ev, mode] of [[null, 'tavern'], ['tide', 'tide'], ['wheel', 'wheel'], ['wheelCards', 'wheelPick']]) {
    const f = createFlow();
    f.mode = 'port';
    flowEvent(f, 'tavern');
    if (ev === 'wheelCards') flowEvent(f, 'wheel');
    if (ev) flowEvent(f, ev);
    assert.equal(f.mode, mode);
    assert.ok(!canTick(f), 'no ticks in the tavern');
    flowEvent(f, 'portrait'); flowEvent(f, 'landscape');
    assert.equal(f.mode, mode, 'turning the phone keeps the screen');
    assert.equal(flowEvent(f, 'tavernLeave'), 'port');
  }
  // Leave during a play is a Cash Out: the same payment from the same state.
  for (const how of ['tavernLeave', 'castOff', 'quit']) {
    const s = rich(100);
    dealt(s, 10, [4, 8]);
    command(s, 'highTideGuess', 'higher'); // pot 15.40
    const t = clone(s.rng.tavern), up = randInt(t, 100) < 40;
    command(s, how);
    assert.equal(s.ship.gold, 90 + (up ? 16 : 15), how);
    if (how === 'tavernLeave') { assert.equal(s.tavern.high, null); assert.equal(s.mode, 'port'); }
  }
  // A Free Upgrade not picked waits through Leave; Cast Off takes the first card.
  const s = rich(1000);
  spinTo(s, 'freeUpgrade');
  const cards = clone(s.tavern.picker.cards);
  assert.ok(command(s, 'tavernLeave').ok);
  assert.deepEqual(s.tavern.picker.cards, cards);
  assert.equal(offerInfo(s, 0).canBuy, false, 'the Shipwright waits for the pick');
  assert.ok(command(s, 'buy', 0).error);
  command(s, 'castOff');
  const own = [...s.weapons, ...s.crew].find(x => x.id === cards[0].id);
  assert.equal(own.level, cards[0].level);
});

test('TAV-10 no pressure: no countdown, streak or "one more go" words on the tavern\'s screens', () => {
  const read = f => readFileSync(new URL(`../../web/${f}`, import.meta.url), 'utf8');
  const html = read('index.html'), screens = html.slice(html.indexOf('id="tavernmenu"'), html.indexOf('id="rotate"'));
  for (const src of [screens, read('js/tavern.js'), read('js/tavern-ui.js'), read('js/games-ui.js')]) assert.ok(!/streak|one more|try again|play again|so close|nearly|almost|hurry|last chance|autoplay/i.test(src));
  assert.equal((screens.match(/data-tavleave/g) || []).length, 7, 'Leave is on all seven screens');
});

test('TAV-14 every tavern screen has its picture, scrolls under its title as a last resort, and hides no game (the sizes: tools/games-checks.js)', () => {
  const read = f => readFileSync(new URL(`../../web/${f}`, import.meta.url), 'utf8'), html = read('index.html'), css = read('styles.css');
  const sections = html.slice(html.indexOf('id="tavernmenu"'), html.indexOf('id="rotate"')).split('</section>').slice(0, 7);
  const picture = { tavernmenu: 'id="tavgames"', tide: 'id="tideodds"', wheel: 'id="wheelart"', wheelpick: 'id="wheelpickcards"', bones: 'id="bonesart"', kegs: 'id="kegsrow"', wager: 'data-icon="wanted"' };
  assert.equal(sections.length, 7);
  for (const [id, pic] of Object.entries(picture)) {
    const s = sections.find(x => x.includes(`id="${id}"`)), [head, body] = s.split('<div class="tavbody">');
    assert.ok(body.includes(pic), `${id} shows ${pic}`); assert.ok(head.includes('data-tavleave') && !body.includes('data-tavleave'), `${id}: Leave is outside what scrolls`);
  }
  assert.match(css.match(/\n\.tavbody \{[^}]*\}/)[0], /overflow: hidden auto; touch-action: pan-y;/);
  for (const [, who, how] of css.matchAll(/([^{}]*)\{([^{}]*)\}/g)) if (/display:\s*none/.test(how)) assert.ok(!/#kegsrow|#wheelart|#tideodds|\.seacard|\.die|\.art\b/.test(who), `${who.trim()} hides a game`);
  assert.match(css, /-webkit-text-size-adjust: 100%; text-size-adjust: 100%;/);
});

test('TAV-11 Family mode: fun chips, gold, hull and upgrades never change, and plays are still capped', () => {
  const s = rich(500, d => { d.tavern.familyMode = true; });
  const before = JSON.stringify([s.ship.gold, s.tavernNet, s.weapons, s.crew]);
  for (const id of W.slices.map(x => x.id)) {
    s.tavern = newTavern(); s.ship.hull = 30;
    spinTo(s, id);
    assert.equal(s.ship.hull, 30);
    assert.equal(s.tavern.picker, null);
  }
  s.tavern = newTavern();
  for (let k = 0; k < T.playsPerPort; k++) { dealt(s, 10, [4, 8]); command(s, 'highTideGuess', 'higher'); assert.ok(command(s, 'highTideCashOut').paid >= 15); }
  assert.equal(JSON.stringify([s.ship.gold, s.tavernNet, s.weapons, s.crew]), before);
  assert.ok(command(s, 'highTideStake', 10).error, 'capped');
  assert.match(cashText(s.data, { whole: 7, part: 0, den: 1 }), /7 fun chips/);
  assert.equal(DATA.tavern.familyMode, false);
});

test('TAV-12 all five games are open at every port', () => {
  assert.deepEqual(T.games, ['highTide', 'wheel', 'bones', 'kegs', 'wager']);
  const s = rich(500);
  for (let port = 1; port < DATA.run.legs; port++) {
    for (const g of T.games) assert.ok(gameInfo(s, g).open, `port ${port}: ${g}`);
    command(s, 'castOff');
    if (port < DATA.run.legs - 1) { toPort(s); s.ship.gold = 500; }
  }
  assert.equal(gameInfo(s, 'wheel').reason, 'closed', 'not at sea');
  for (const c of TAVERN_COMMANDS) assert.ok(command(s, c, 5).error, `${c} only in port`);
  const one = rich(500, d => { d.tavern.games = ['wheel']; });
  assert.ok(command(one, 'highTideStake', 10).error, 'the list decides');
});

test('HT-1 the deck is one card of each value from 1 to highTide.topCard, shuffled for each play from the tavern stream', () => {
  const s = rich(1000), first = new Array(H.topCard + 1).fill(0), seen = new Set(), n = 20000;
  for (let k = 0; k < n; k++) {
    s.tavern = newTavern(); s.ship.gold = 1000;
    command(s, 'highTideStake', 5);
    const deck = s.tavern.high.deck;
    if (k < 50) { assert.deepEqual([...deck].sort((a, b) => a - b), Array.from({ length: H.topCard }, (_, i) => i + 1)); seen.add(deck.join()); }
    first[deck[0]]++;
  }
  assert.ok(seen.size > 45, 'a new shuffle each play');
  for (let v = 1; v <= H.topCard; v++) assert.ok(Math.abs(first[v] - n / H.topCard) < 5 * Math.sqrt(n / H.topCard), `${v}: ${first[v]}`);
});

test('HT-2 one card is turned up after the stake; then Higher, Lower or Cash Out', () => {
  const s = rich(100);
  assert.equal(tideView(s), null);
  for (const c of ['highTideGuess', 'highTideCashOut']) assert.ok(command(s, c, 'higher').error, 'nothing before the stake');
  dealt(s, 10, [4, 8, 2]);
  assert.deepEqual(tideView(s).seen, [4]);
  assert.ok(command(s, 'highTideStake', 10).error && command(s, 'wheelSpin').error, 'one play at a time');
  assert.ok(command(s, 'highTideGuess', 'sideways').error);
  assert.ok(command(s, 'highTideGuess', 'higher').won);
  assert.ok(command(s, 'highTideGuess', 'lower').won);
  assert.ok(command(s, 'highTideCashOut').ok);
});

test('HT-3 each button says its chance, what it pays and the pot; a side with no winning cards is off', () => {
  const s = rich(100);
  dealt(s, 5, [4, 10]);
  let v = tideView(s);
  assert.deepEqual(sideText(DATA, 'Higher', v.higher), { chance: 'Higher: 6 of 9 cards, 67%', pays: 'pays ×1.54', pot: 'pot 7.70 gold' });
  assert.deepEqual(sideText(DATA, 'Lower', v.lower), { chance: 'Lower: 3 of 9 cards, 33%', pays: 'pays ×3.09', pot: 'pot 15.45 gold' });
  command(s, 'highTideGuess', 'higher');
  v = tideView(s);
  assert.ok(v.higher.off);
  assert.equal(sideText(DATA, 'Higher', v.higher).chance, 'Higher: no higher cards left');
  assert.ok(command(s, 'highTideGuess', 'higher').error);
  assert.ok(s.tavern.high, 'and the play goes on');
  // Cards already turned are not counted.
  assert.deepEqual([tideSide(DATA, [9, 8], 'higher').win, tideSide(DATA, [9, 8], 'lower').win, tideSide(DATA, [9, 8], 'lower').left], [1, 7, 8]);
});

test('HT-4 a guess pays floor(103 × cards left ÷ winning cards) hundredths, so every guess returns 1.02 to 1.03', () => {
  for (let turned = 1; turned <= H.maxGuesses; turned++) {
    const left = H.topCard - turned;
    for (let win = 1; win <= left; win++) {
      // A face card with `win` higher cards left: turn cards below it only.
      const face = H.topCard - win, lower = Array.from({ length: turned - 1 }, (_, i) => i + 1);
      if (lower.some(c => c >= face)) continue;
      const o = tideSide(DATA, [...lower, face], 'higher');
      assert.deepEqual([o.win, o.left], [win, left]);
      assert.equal(o.pay, Number(103n * BigInt(left) / BigInt(win)));
      const ret = o.pay * win / left;
      assert.ok(ret > 102 - 1e-9 && ret <= 103 + 1e-9, `${win} of ${left}: ${ret}`);
    }
  }
});

test('HT-5 the pot is exact whole-number maths, even past 2^53; a wrong guess loses it and ends the play', () => {
  const s = rich(100);
  dealt(s, 7, [4, 8, 3, 9]);
  command(s, 'highTideGuess', 'higher'); command(s, 'highTideGuess', 'lower');
  assert.equal(tideView(s).face, 3, 'the new card is the face card');
  const want = 7n * 154n * BigInt(tideSide(DATA, [4, 8], 'lower').pay), p = tideView(s).pot;
  assert.equal(BigInt(p.whole) * 10000n + BigInt(p.part), want);
  const gold = s.ship.gold;
  assert.deepEqual(command(s, 'highTideGuess', 'lower'), { ok: true, won: false, paid: 0 });
  assert.equal(s.ship.gold, gold);
  assert.equal(s.tavern.high, null);
  assert.ok(s.tavern.last.lost);
  // The longest shots, 9.27 × 8.24 × 7.21 × 6.18, on huge stakes.
  const num = 927 * 824 * 721 * 618;
  for (const stake of [5, 26000, 27001, 123456789, 900000000001]) {
    const q = potOf(stake, num, 1e8), exact = BigInt(stake) * BigInt(num);
    assert.equal(BigInt(q.whole) * 100000000n + BigInt(q.part), exact, `${stake}`);
    assert.ok(q.part >= 0 && q.part < 1e8);
  }
});

test('HT-6 Cash Out pays the whole part, plus 1 with a chance of exactly the part after the point; the button says so; it cashes out by itself after highTide.maxGuesses', () => {
  assert.equal(cashText(DATA, { whole: 5, part: 75, den: 100 }), 'Cash out: 6 gold (75%) or 5 gold (25%)');
  assert.equal(cashText(DATA, { whole: 5, part: 125, den: 1000 }), 'Cash out: 6 gold (13%) or 5 gold (87%)', 'an exact half still adds up to 100%');
  assert.equal(cashText(DATA, { whole: 5, part: 0, den: 100 }), 'Cash out: 5 gold');
  assert.equal(cashText(DATA, { whole: 5, part: 1, den: 10000 }), 'Cash out: 6 gold (under 1%) or 5 gold (over 99%)');
  assert.equal(potText({ whole: 7, part: 70, den: 100 }), '7.70');
  assert.equal(potText({ whole: 7, part: 9999, den: 10000 }), '8.00');
  assert.equal(percent(2, 3), '67%');
  // Pot 7.70: 8 gold in 70% of cash-outs, 7 in the rest, nothing else.
  const s = rich(), n = 40000;
  let eights = 0;
  for (let k = 0; k < n; k++) {
    s.tavern = newTavern(); s.ship.gold = 100;
    dealt(s, 5, [4, 8]);
    command(s, 'highTideGuess', 'higher');
    const { paid } = command(s, 'highTideCashOut');
    assert.ok(paid === 7 || paid === 8);
    assert.equal(s.ship.gold, 95 + paid);
    if (paid === 8) eights++;
  }
  assert.ok(Math.abs(eights / n - 0.7) < 5 * Math.sqrt(0.21 / n), `${eights / n}`);
  // Four right guesses.
  s.tavern = newTavern(); s.ship.gold = 100;
  dealt(s, 10, [1, 10, 2, 9, 3]);
  for (const g of ['higher', 'lower', 'higher']) assert.ok(command(s, 'highTideGuess', g).won && s.tavern.high);
  const pot = tideView(s).lower.pot, r = command(s, 'highTideGuess', 'lower');
  assert.ok(r.won && (r.paid === pot.whole || r.paid === pot.whole + 1));
  assert.equal(s.tavern.high, null);
  assert.equal(s.ship.gold, 90 + r.paid);
});

test('HT-7 cashing out before any guess returns the stake exactly; the play is still used', () => {
  const s = rich(100);
  command(s, 'highTideStake', 13);
  assert.equal(cashText(DATA, tideView(s).pot), 'Cash out: 13 gold');
  assert.deepEqual(command(s, 'highTideCashOut'), { ok: true, paid: 13 });
  assert.equal(s.ship.gold, 100);
  assert.equal(playsLeft(s), T.playsPerPort - 1);
  assert.match(tideHelp(DATA), /1 to 10.*After 4 right guesses/);
});

test('WHL-1 a spin costs wheel.fee, wheel.spinsPerPort a port, and is a tavern play', () => {
  const s = rich(1000);
  spinTo(s, 'becalmed');
  assert.equal(s.ship.gold, 1000 - W.fee);
  assert.equal(s.tavern.plays, 1);
  assert.equal(gameInfo(s, 'wheel').reason, 'spins');
  assert.ok(command(s, 'wheelSpin').error);
  assert.ok(gameInfo(s, 'highTide').open);
});

test('WHL-2 the slices are the rules\' table; angle shares equal the weights, and each chance is in words', () => {
  const md = readFileSync(new URL('../../docs/RULES.md', import.meta.url), 'utf8');
  const total = W.slices.reduce((a, x) => a + x.weight, 0);
  for (const x of W.slices) {
    assert.ok(Number.isInteger(x.weight) && x.weight > 0);
    const line = md.match(new RegExp(`^\\| ${x.name} \\| (\\d+)% \\| (.*?) \\| (.*?) \\|$`, 'm'));
    assert.equal(Number(line[1]), 100 * x.weight / total, x.name);
    if (x.gold) assert.equal(Number(line[3]), x.gold, x.name);
    if (x.hull) assert.ok(line[2].startsWith(`+${x.hull} hull`));
  }
  assert.equal(W.slices.find(x => x.id === 'fairWind').gold, 2 * W.fee);
  assert.equal(W.slices.find(x => x.id === 'feeBack').gold, W.fee);
  const slices = wheelSlices(rich()), a = sliceAngles(slices);
  slices.forEach((x, i) => assert.ok(Math.abs(a[i].to - a[i].from - x.weight / x.total) < 1e-12));
  assert.equal(a[a.length - 1].to, 1);
  assert.deepEqual(slices.map(x => chanceWords(x.weight, x.total)), ['2 in 5 (40%)', '1 in 4 (25%)', '3 in 20 (15%)', '1 in 10 (10%)', '1 in 10 (10%)']);
});

test('WHL-3 a Free Upgrade opens up to levelUp.cards real upgrades from the tavern stream, no fill-ins, reroll or banish; an empty pool pays wheel.emptyUpgradeGold', () => {
  const s = rich(1000), loot = s.rng.loot.s;
  spinTo(s, 'freeUpgrade');
  const cards = s.tavern.picker.cards;
  assert.equal(cards.length, DATA.levelUp.cards);
  assert.equal(new Set(cards.map(c => c.id)).size, cards.length, 'no repeats');
  assert.ok(cards.every(c => ['newWeapon', 'weaponLevel', 'newCrew', 'crewLevel'].includes(c.kind)));
  assert.equal(s.rng.loot.s, loot);
  for (const c of ['reroll', 'banish', 'skip', 'pick']) assert.ok(command(s, c, 0).error, c);
  assert.ok(command(s, 'wheelPick', 9).error && command(s, 'wheelPick').error);
  const gold = s.ship.gold;
  assert.ok(command(s, 'wheelPick', 1).ok);
  assert.ok([...s.weapons, ...s.crew].some(x => x.id === cards[1].id && x.level === cards[1].level));
  assert.equal(s.ship.gold, gold);
  assert.ok(command(s, 'wheelPick', 1).error, 'one pick');
  // A nearly empty pool: fewer cards, no fill-ins.
  const t = rich(1000);
  while (upgradePool(t).length > 1 || (upgradePool(t)[0] && upgradePool(t)[0].item.level < 5)) applyUpgrade(t, upgradePool(t)[0].item);
  assert.equal(upgradePool(t).length, 1);
  spinTo(t, 'freeUpgrade');
  assert.equal(t.tavern.picker.cards.length, 1);
  // Empty.
  const e = rich(1000);
  maxOut(e);
  assert.equal(prizeText(DATA, wheelSlices(e).find(x => x.id === 'freeUpgrade')), '5 gold (no upgrades left)', 'shown before the spin');
  spinTo(e, 'freeUpgrade');
  assert.equal(e.tavern.picker, null);
  assert.equal(e.ship.gold, 1000 - W.fee + W.emptyUpgradeGold);
});

test('WHL-4 Patch gives +20 hull, never above max; with a full hull it pays wheel.patchFullHullGold, and the wheel says so before the spin', () => {
  const words = s => prizeText(DATA, wheelSlices(s).find(x => x.id === 'patch'));
  for (const [hull, after] of [[30, 50], [90, 100], [99.5, 100]]) {
    const s = rich(1000);
    s.ship.hull = hull;
    assert.equal(words(s), '+20 hull, up to full');
    spinTo(s, 'patch');
    assert.equal(s.ship.hull, after);
    assert.equal(s.ship.gold, 1000 - W.fee);
  }
  const s = rich(1000);
  s.ship.hull = s.ship.maxHull;
  assert.equal(words(s), '5 gold (hull is full)');
  spinTo(s, 'patch');
  assert.equal(s.ship.gold, 1000 - W.fee + W.patchFullHullGold);
});

test('SHOP-3 LVL-10 an offer shows the level it would give after a Wheel upgrade raised the same item', () => {
  const s = rich(1000);
  s.shop.offers[0] = { kind: 'weaponLevel', id: DATA.run.startWeapon, level: 2 };
  applyUpgrade(s, { kind: 'weaponLevel', id: DATA.run.startWeapon });
  assert.equal(offerInfo(s, 0).item.level, 3);
  s.shop.offers[1] = { kind: 'newCrew', id: 'lookout', level: 1 };
  applyUpgrade(s, { kind: 'newCrew', id: 'lookout' });
  assert.equal(offerInfo(s, 1).canBuy, false);
});

test('DET-1 DET-2 the same seed and tavern commands give the same results', () => {
  const play = () => {
    const s = rich(500, null, { seed: 77 });
    command(s, 'highTideStake', 50);
    while (s.tavern.high) command(s, 'highTideGuess', tideView(s).higher.win >= tideView(s).lower.win ? 'higher' : 'lower');
    command(s, 'wheelSpin');
    return [fingerprint(s), s.ship.gold, s.tavernNet];
  };
  assert.deepEqual(play(), play());
});

test('DET-3 randInt is even: every value of a small range comes up equally often, and only whole numbers in range', () => {
  const r = makeRng(9), c = [0, 0, 0], n = 90000;
  for (let i = 0; i < n; i++) c[randInt(r, 3)]++;
  for (const x of c) assert.ok(Math.abs(x - n / 3) < 5 * Math.sqrt(n * 2 / 9), c.join());
});

test('MOVE-10 a run at sea has no tavern', () => assert.equal(run().tavern, null));
