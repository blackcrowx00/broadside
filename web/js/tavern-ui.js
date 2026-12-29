// The tavern's screens (docs/RULES.md, section 7): the menu, High Tide, the
// Wheel and its Free Upgrade picker. The engine decides everything (TAV-6);
// this only sends commands and shows the state. The words are in tavern.js,
// the wheel's drawing in wheel.js.
import { command } from '../engine/sim.js';
import { gameInfo, playsLeft, tideView, wheelSlices } from '../engine/tavern.js';
import { flowEvent } from './flow.js';
import { createLock, lockOpen, lockAllows, cardText, tierText } from './picker.js';
import { setIcon, iconFor, kindOf, setTier } from './icons.js';
import { unit, sideText, cashText, potText, tideTable, tideHelp, tideResult, whyClosed, chanceWords, prizeText, wheelResult, spinTurn } from './tavern.js';
import { createGamesUI, gameOverWords } from './games-ui.js';
import { drawWheel, sliceColor, lookOf } from './wheel.js';

export const TAVERN_MODES = ['tavern', 'tide', 'wheel', 'wheelPick', 'bones', 'kegs', 'wager'];
const BLURB = { highTide: 'Guess higher or lower.', wheel: 'One spin, five slices.', bones: 'Bluff with hidden dice.', kegs: 'Follow the coin. Pays double.', wager: 'Beat the next elite.' };
const ICON = { highTide: 'highTide', wheel: 'windWheel', bones: 'dice', kegs: 'powderKegs', wager: 'wanted' };
const SCREEN = { highTide: 'tide', wheel: 'wheel', bones: 'bones', kegs: 'kegs', wager: 'wager' };

export function createTavernUI({ data, getSim, flow, focusFirst, reducedMotion, hear = () => {} }) {
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  // A tap that opened a screen (or turned a card) never also presses what appears under it.
  const lock = createLock(data.levelUp.inputLockSec);
  const nowSec = () => performance.now() / 1000;
  let stake = data.tavern.minStake;
  let played = false;  // High Tide was played on this visit to its screen: show the result, not the stake
  let spin = null;     // the wheel's animation: { index, slices, t (seconds shown), done }
  let note = '';       // what leaving did (a cash-out, or a spin's result not shown yet), for the port and the menu
  let resting = 0;     // the wheel's angle when still
  const goldLine = (gold = getSim().ship.gold) => {
    const n = playsLeft(getSim());
    return `${gold} gold · ${n} of ${data.tavern.playsPerPort} plays left at this port${data.tavern.familyMode ? ' · fun chips only' : ''}`;
  };
  const games = createGamesUI({ data, getSim, flow, focusFirst, lock, nowSec, hear, goldLine });
  // main.js's showScreen shows, renders and focuses the new screen on the next frame.
  const go = (ev, before) => { const was = flow.mode; if (flowEvent(flow, ev) !== was) { if (before) before(); lockOpen(lock, nowSec()); } };

  // --- The menu ---
  // A Free Upgrade not picked yet: the Wheel's tile opens its cards.
  const cardsWait = id => id === 'wheel' && !!(getSim().tavern && getSim().tavern.picker);
  const tiles = data.tavern.games.map(id => {
    const b = el('button', 'game');
    const icon = el('canvas', 'icon'); icon.dataset.scale = '3'; icon.setAttribute('aria-hidden', 'true');
    const words = el('span', 'words');
    words.append(el('b', '', data[id].name), el('span', 'what'));
    b.append(icon, words);
    setIcon(icon, ICON[id]);
    b.addEventListener('click', () => {
      if (cardsWait(id)) { go('wheelCards'); return; }
      if (!gameInfo(getSim(), id).open) return;
      note = '';
      go(SCREEN[id], () => { played = false; spin = null; resting = 0; games.enter(); stake = data.tavern.minStake; });
    });
    $('tavgames').append(b);
    return { id, b };
  });
  function renderMenu() {
    const s = getSim();
    $('tavtext').textContent = goldLine();
    $('tavnote').textContent = note;
    $('tavnote').hidden = !note;
    for (const { id, b } of tiles) {
      const g = gameInfo(s, id);
      b.disabled = !g.open && !cardsWait(id); // TAV-4: greyed out with the reason
      b.querySelector('.what').textContent = cardsWait(id) ? 'Your Free Upgrade cards are waiting.' : g.open
        ? `${BLURB[id]} ${id === 'wheel' ? `Costs ${g.min} ${unit(data)}.` : `Stake ${g.min} to ${g.max} ${unit(data)}.`}`
        : whyClosed(data, g, id);
    }
  }

  // --- High Tide ---
  const tideOf = v => `${Math.round(80 * v / data.highTide.topCard)}%`; // the water stands higher on a higher card
  for (const row of ['Card up', 'Higher', 'Lower']) {
    const tr = el('tr');
    tr.append(el('th', '', row));
    for (const c of tideTable(data)) {
      const td = el('td');
      if (row === 'Card up') { const card = el('b', 'seacell', c.face); card.style.setProperty('--tide', tideOf(c.face)); td.append(card); } // TAV-14
      else { const x = c[row.toLowerCase()]; td.append(el('span', '', x.chance)); if (x.pays) td.append(el('b', '', x.pays)); else td.className = 'off'; }
      tr.append(td);
    }
    $('tideodds').append(tr);
  }
  const seaCard = (v, cls) => {
    const c = el('div', `seacard ${cls}`, v);
    c.style.setProperty('--tide', tideOf(v));
    return c;
  };
  function renderStake() {
    const g = gameInfo(getSim(), 'highTide');
    stake = Math.max(g.min, Math.min(g.max, stake));
    const r = $('tiderange');
    r.min = g.min; r.max = g.max; r.value = stake;
    $('tidestake').textContent = `Stake ${stake} ${unit(data)}`;
    $('tidelimits').textContent = `at most ${g.max} (${Math.round(100 * data.tavern.maxStakeShare)}% of your gold)`;
    $('tideless').disabled = stake <= g.min;
    $('tidemore').disabled = stake >= g.max;
    $('tideplace').textContent = `Place ${stake} ${unit(data)}`;
  }
  function renderTide() {
    const s = getSim(), v = tideView(s), last = s.tavern && s.tavern.last;
    const over = !v && played && last && last.game === 'highTide';
    $('tidetext').textContent = goldLine();
    $('tideback').hidden = !!v;
    $('tideleave').textContent = v ? 'Cash out and leave' : 'Leave';
    $('tidestart').hidden = !!v || !!over;
    $('tideplay').hidden = !v && !over;
    $('tideguess').hidden = !v;
    if (!v && !over) { $('tidehelp').textContent = tideHelp(data); renderStake(); return; }
    const seen = v ? v.seen : last.seen;
    $('tidecards').replaceChildren(...seen.map((c, i) => seaCard(c, i < seen.length - 1 ? 'past' : over && last.lost ? 'face lost' : 'face')));
    if (over) { $('tidepot').textContent = tideResult(data, last); return; }
    const right = v.right ? `Right! ${v.right} of ${data.highTide.maxGuesses} guesses.` : `The ${v.face} is up.`;
    $('tidepot').textContent = `${right} Your pot is ${potText(v.pot)} ${unit(data)}. Will the next card be higher or lower?`;
    for (const [id, name, o] of [['tidehigher', 'Higher', v.higher], ['tidelower', 'Lower', v.lower]]) {
      const t = sideText(data, name, o), b = $(id);
      b.disabled = o.off; // HT-3
      b.querySelector('b').textContent = t.chance;
      b.querySelector('span').textContent = o.off ? '' : `${t.pays} · ${t.pot}`;
    }
    $('tidecash').textContent = cashText(data, v.pot);
  }
  // One tap, one command: then a short lock, so a double tap never guesses twice.
  function tideDo(cmd, arg) {
    if (flow.mode !== 'tide' || !lockAllows(lock, nowSec())) return;
    const at = document.activeElement;
    if (command(getSim(), cmd, arg).error) { renderTide(); return; }
    played = true;
    lockOpen(lock, nowSec());
    renderTide();
    const v = tideView(getSim()), end = v ? null : getSim().tavern.last;
    if (cmd !== 'highTideStake') hear(end && end.lost ? 'nope' : 'coin'); // SND-1
    if (!at || at === document.body || at.disabled || !at.offsetParent) focusFirst('tide');
  }
  const setStake = n => { stake = n; renderStake(); };
  $('tiderange').addEventListener('input', e => setStake(Number(e.target.value)));
  $('tideless').addEventListener('click', () => setStake(stake - 1));
  $('tidemore').addEventListener('click', () => setStake(stake + 1));
  $('tideplace').addEventListener('click', () => tideDo('highTideStake', stake));
  $('tidehigher').addEventListener('click', () => tideDo('highTideGuess', 'higher'));
  $('tidelower').addEventListener('click', () => tideDo('highTideGuess', 'lower'));
  $('tidecash').addEventListener('click', () => tideDo('highTideCashOut'));

  // --- The Wheel ---
  const spinning = () => !!spin && !spin.done;
  function paintWheel() {
    const slices = spin ? spin.slices : wheelSlices(getSim());
    drawWheel($('wheelart'), slices, spin ? spinTurn(slices, spin.index, spin.turns, spin.t / data.wheel.spinSec) : resting);
  }
  function takenItem() { const l = getSim().tavern && getSim().tavern.last; return l && l.item ? cardText(data, l.item).title : ''; }
  function renderWheel() {
    const s = getSim(), slices = spin ? spin.slices : wheelSlices(s), last = s.tavern && s.tavern.last, waiting = !!(s.tavern && s.tavern.picker);
    // While it turns, the gold shown waits for the wheel too.
    $('wheeltext').textContent = goldLine(s.ship.gold - (spinning() && !data.tavern.familyMode ? last.paid : 0));
    $('wheelodds').replaceChildren(...slices.map((x, i) => {
      const li = el('li', spin && spin.done && i === spin.index ? 'won' : '');
      const icon = el('canvas', 'icon'); icon.dataset.scale = '1'; icon.setAttribute('aria-hidden', 'true');
      const sw = el('span', 'swatch'); sw.style.background = sliceColor(x.id); sw.append(icon);
      setIcon(icon, lookOf(x.id).icon);
      li.append(sw, el('b', '', x.name), el('span', 'chance', chanceWords(x.weight, x.total)), el('span', 'prize', prizeText(data, x)));
      return li;
    }));
    $('wheelspin').hidden = !!spin;
    $('wheelspin').textContent = `Spin for ${data.wheel.fee} ${unit(data)}`;
    $('wheelspin').disabled = !spin && !gameInfo(s, 'wheel').open;
    $('wheelcards').hidden = !(spin && spin.done && waiting);
    $('wheelmsg').hidden = !spin;
    $('wheelmsg').textContent = !spin ? '' : spin.done ? wheelResult(data, last, takenItem()) : 'The wheel turns...';
    paintWheel();
  }
  $('wheelspin').addEventListener('click', () => {
    if (flow.mode !== 'wheel' || spin || !lockAllows(lock, nowSec())) return;
    const s = getSim(), slices = wheelSlices(s); // the odds as shown, before the hull or pool change
    if (command(s, 'wheelSpin').error) { renderWheel(); return; }
    spin = { index: s.tavern.last.index, slices, turns: data.wheel.spinTurns, t: 0, done: false };
    if (reducedMotion()) endSpin(); else { renderWheel(); focusFirst('wheel'); }
  });
  function endSpin() {
    spin.t = data.wheel.spinSec; spin.done = true;
    lockOpen(lock, nowSec());
    renderWheel();
    focusFirst('wheel');
    hear('chest'); // SND-1: when it stops, never before
  }
  // Called every frame: the spin's clock counts only while the wheel is on screen.
  function frame(dt) {
    games.frame(dt);
    if (!spinning() || flow.mode !== 'wheel') return;
    spin.t += dt;
    if (spin.t >= data.wheel.spinSec) endSpin(); else paintWheel();
  }

  // --- The Free Upgrade picker (WHL-3): real upgrades only, no reroll or banish ---
  const pickBtns = [];
  for (let i = 0; i < data.levelUp.cards; i++) {
    const b = el('button', 'card');
    const icon = el('canvas', 'icon'); icon.dataset.scale = '2'; icon.setAttribute('aria-hidden', 'true');
    b.append(el('span', 'key', i + 1), icon, el('b'), el('i'), el('span', 'what'));
    b.addEventListener('click', () => pick(i));
    $('wheelpickcards').append(b);
    pickBtns.push(b);
  }
  function renderPick() {
    const pk = getSim().tavern && getSim().tavern.picker;
    pickBtns.forEach((b, i) => {
      const c = pk && pk.cards[i];
      b.hidden = !c;
      if (!c) return;
      const t = cardText(data, c);
      b.querySelector('b').textContent = t.title;
      b.querySelector('i').textContent = t.tag;
      b.querySelector('.what').textContent = t.body;
      setIcon(b.querySelector('canvas'), iconFor(c));
      b.dataset.kind = kindOf(c); setTier(b, c, tierText(data, c));
    });
  }
  function pick(i) {
    if (flow.mode !== 'wheelPick' || !lockAllows(lock, nowSec())) return;
    const s = getSim();
    if (command(s, 'wheelPick', i).error) return;
    note = wheelResult(data, s.tavern.last, takenItem());
    go('wheelPicked');
  }
  $('wheelcards').addEventListener('click', () => { if (lockAllows(lock, nowSec())) go('wheelCards'); });

  // --- Getting about: Leave is one tap from every tavern screen (TAV-10) ---
  function leave() {
    const s = getSim(), was = tideView(s), game = s.tavern && (s.tavern.bones || s.tavern.kegs);
    if (spinning()) note = `${data.wheel.name}: ${wheelResult(data, s.tavern.last, '')}`;
    if (command(s, 'tavernLeave').error) return;
    if (was) note = `High Tide: cashed out ${s.tavern.last.paid} ${unit(data)}.`;
    if (game) note = gameOverWords(data, s.tavern.last);
    spin = null;
    flowEvent(flow, 'tavernLeave');
  }
  function back() {
    if (spinning()) note = wheelResult(data, getSim().tavern.last, '');
    spin = null;
    go('tavernBack');
  }
  for (const b of document.querySelectorAll('[data-tavleave]')) b.addEventListener('click', leave);
  for (const b of document.querySelectorAll('[data-tavback]')) b.addEventListener('click', back);

  function render(mode) {
    if (mode === 'tavern') renderMenu();
    else if (mode === 'tide') renderTide();
    else if (mode === 'wheel') renderWheel();
    else if (mode === 'wheelPick') renderPick();
    else games.render(mode);
  }
  return {
    render, frame, pick,
    // From the port: a Free Upgrade still waiting opens its cards again.
    open() { const s = getSim(); note = ''; go(s.tavern && s.tavern.picker ? 'tavernCards' : 'tavern'); },
    note: () => note,
    clearNote() { note = ''; },
  };
}
