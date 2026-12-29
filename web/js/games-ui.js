// The screens of Bones, Three Kegs and the Bounty Wager (docs/RULES.md, section 7).
// The engine (web/engine/games.js) decides everything; this shows it and sends commands.
import { command } from '../engine/sim.js';
import { gameInfo } from '../engine/tavern.js';
import { bidChance, bonesShare } from '../engine/games.js';
import { lockOpen, lockAllows } from './picker.js';
import { setIcon } from './icons.js';
import { unit, percent } from './tavern.js';

const FACE = ['', '1s', '2s', '3s', '4s', '5s', '6s'], COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
export const bidWords = b => `${COUNT[b.count]} ${b.count === 1 ? b.face : FACE[b.face]}`;
export function bonesResult(data, b) { // DICE-3
  const x = b.show, who = i => (i ? data.bones.regulars[i - 1].name : 'You'), true_ = x.real >= x.bid.count;
  return `${who(x.by)} called “Bones!” on ${x.bid.by ? `${who(x.bid.by)}’s` : 'your'} ${bidWords(x.bid)}. There ${x.real === 1 ? 'is' : 'are'} ${COUNT[x.real]}, so ${true_ ? 'the bid was good' : 'the bid was too high'}. ${who(x.loser)} ${x.loser ? 'loses' : 'lose'} a die.`;
}
export function gameOverWords(data, last) {
  const u = unit(data);
  if (last.game === 'bones') return last.how === 'won' ? `You are the last with dice! The pot of ${last.paid} ${u} is yours.` : last.how === 'walked' ? `You left the table with ${last.paid} ${u}.` : 'You are out of dice. The pot is lost.';
  if (last.game === 'kegs') return last.won ? `There it is! ${last.paid} ${u} for a stake of ${last.stake}.` : last.pick < 0 ? 'You left before picking. The stake is lost.' : 'Empty. The stake is lost.';
  return `The bet stands: ${last.stake} ${u} on the next elite.`;
}
// WAGE-4: the banner for the bet at sea, or null.
export function wagerNotice(data, s) {
  const w = s.wager; if (!w || w.state === 'set') return null;
  const half = `${Math.round(100 * data.wager.hullShare)}%`, pay = w.stake * data.wager.pays, key = `${w.leg}:${w.state}`;
  if (w.state === 'on') return { key, title: 'Your bounty is here!', text: `Sink the ${s.defs[s.foes.type[s.foes.uid.subarray(0, s.foes.n).indexOf(w.uid)]]?.name || 'elite'} and keep your hull at ${half} or more to win ${pay} ${unit(data)}.` };
  return w.state === 'won' ? { key, title: 'Bet won!', text: `${pay} ${unit(data)} from the tavern.` } : { key, title: 'Bet lost', text: `The hull fell under ${half}, or the elite got away.` };
}

export function createGamesUI({ data, getSim, flow, focusFirst, lock, nowSec, hear, goldLine }) {
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  let over = null, bid = { count: 1, face: 1 }, stake = data.tavern.minStake, kegsT = 0;

  // --- One stake row for each game: − slider + and the button ---
  const rows = {};
  for (const id of ['bones', 'kegs', 'wager']) {
    const box = $(`${id}stake`), less = el('button', '', '−'), more = el('button', '', '+'), label = el('label'), say = el('b'), r = el('input'), most = el('span'), place = el('button', 'big');
    less.setAttribute('aria-label', 'Lower the stake by 1'); more.setAttribute('aria-label', 'Raise the stake by 1');
    r.type = 'range'; r.step = 1; r.setAttribute('aria-label', 'Stake'); label.append(say, r, most); box.append(less, label, more, place);
    const set = n => { stake = n; paintStake(id); };
    r.addEventListener('input', e => set(Number(e.target.value))); less.addEventListener('click', () => set(stake - 1)); more.addEventListener('click', () => set(stake + 1));
    place.addEventListener('click', () => send(id, `${id}Stake`, stake));
    rows[id] = { less, more, say, r, most, place };
  }
  function paintStake(id) {
    const g = gameInfo(getSim(), id), x = rows[id]; stake = Math.max(g.min, Math.min(g.max, stake));
    x.r.min = g.min; x.r.max = g.max; x.r.value = stake; x.say.textContent = `Stake ${stake} ${unit(data)}`; x.most.textContent = `at most ${g.max}`;
    x.less.disabled = stake <= g.min; x.more.disabled = stake >= g.max; x.place.textContent = `Place ${stake} ${unit(data)}`; x.place.disabled = !g.open;
  }
  // One tap, one command, then a short lock, as in High Tide.
  function send(mode, cmd, arg) {
    if (flow.mode !== mode || !lockAllows(lock, nowSec())) return;
    const s = getSim(); if (command(s, cmd, arg).error) { render(mode); return; }
    lockOpen(lock, nowSec()); over = !s.tavern.bones && !s.tavern.kegs ? s.tavern.last : null;
    if (cmd === 'kegsStake') kegsT = 0;
    if (cmd !== 'bonesBid' && !cmd.endsWith('Stake')) hear(over ? (over.paid ? 'coin' : 'nope') : 'click');
    if (s.tavern.bones && !s.tavern.bones.show) freshBid();
    render(mode); const at = document.activeElement; if (!at || at === document.body || at.disabled || !at.offsetParent) focusFirst(mode);
  }

  // --- Bones ---
  const seats = [0, 1, 2].map(i => { const box = el('div', 'seat'), name = el('b', '', i ? data.bones.regulars[i - 1].name : 'You'), dice = el('div', 'dice'), says = el('span', 'says'); box.append(name, dice, says); $('bonesseats').append(box); return { box, dice, says }; });
  const die = (n, hit) => { const d = el('i', `die${n ? ` d${n}` : ' hid'}${hit ? ' hit' : ''}`); d.setAttribute('role', 'img'); d.setAttribute('aria-label', n ? `${n}` : 'hidden die'); return d; };
  $('bonesart').append(die(5), die(2), die(6)); // TAV-14: no game is words alone
  const total = b => b.dice.reduce((n, d) => n + d.length, 0);
  const ok = (b, x) => x.count >= 1 && x.count <= total(b) && x.face >= 1 && x.face <= data.bones.faces && (!b.bid || x.count > b.bid.count || (x.count === b.bid.count && x.face > b.bid.face));
  // Start from the lowest bid that may be made.
  function freshBid() { const b = getSim().tavern.bones; bid = !b.bid ? { count: 1, face: b.dice[0][b.dice[0].length - 1] } : b.bid.face < data.bones.faces ? { count: b.bid.count, face: b.bid.face + 1 } : { count: b.bid.count + 1, face: 1 }; }
  function renderBones() {
    const s = getSim(), b = s.tavern && s.tavern.bones;
    $('bonestext').textContent = goldLine(); $('bonesback').hidden = !!b;
    $('bonesstart').hidden = !!b || !!over; $('bonesplay').hidden = !b; $('boneslead').hidden = !!b; $('boneshelp').hidden = !!over; $('bonesover').hidden = !over;
    $('bonesleave').textContent = b ? `Leave with ${bonesShare(s)}` : 'Leave';
    if (over) { $('bonesover').textContent = gameOverWords(data, over); return; }
    if (!b) { paintStake('bones'); return; }
    seats.forEach((seat, i) => {
      const said = b.said.filter(x => x.seat === i).at(-1), dice = b.show ? b.show.dice[i] : b.dice[i];
      seat.box.classList.toggle('out', !dice.length); seat.dice.replaceChildren(...dice.map(n => die(i && !b.show ? 0 : n, b.show && n === b.show.bid.face)));
      seat.says.textContent = !dice.length ? 'out' : said ? (said.call ? '“Bones!”' : `“${bidWords(said.bid)}”`) : b.bid && b.bid.by === i ? `“${bidWords(b.bid)}”` : '';
    });
    const pot = `Pot ${b.stake * b.dice.length} ${unit(data)}.`;
    $('bonesturn').hidden = !!b.show; $('bonesnext').hidden = !b.show;
    if (b.show) { $('bonessay').textContent = bonesResult(data, b); return; }
    const own = b.dice[0], t = total(b), chance = x => { const c = bidChance(own, t, x, data.bones.faces); return c === 1 ? 'sure' : percent(Math.round(c * 1e6), 1e6); };
    $('bonessay').textContent = `${pot} ${t} dice on the table. ${b.bid ? `The bid is ${bidWords(b.bid)}: ${chance(b.bid)} true, from what you see.` : 'You open the bidding.'}`;
    $('bonescount').textContent = `How many: ${bid.count}`; $('bonesface').textContent = `Of: ${FACE[bid.face]}`;
    $('bonesless').disabled = bid.count <= 1; $('bonesmore').disabled = bid.count >= t; $('bonesdown').disabled = bid.face <= 1; $('bonesup').disabled = bid.face >= data.bones.faces;
    const can = ok(b, bid); $('bonesbid').disabled = !can; $('bonesbid').querySelector('b').textContent = `Bid ${bidWords(bid)}`; $('bonesbid').querySelector('span').textContent = can ? `${chance(bid)} true` : 'must be higher';
    $('bonescall').disabled = !b.bid; $('bonescall').querySelector('span').textContent = b.bid ? `right if there are fewer than ${b.bid.count}` : 'no bid yet';
  }
  const change = (k, n) => () => { if (flow.mode === 'bones') { bid = { ...bid, [k]: bid[k] + n }; renderBones(); } };
  $('bonesless').addEventListener('click', change('count', -1)); $('bonesmore').addEventListener('click', change('count', 1));
  $('bonesdown').addEventListener('click', change('face', -1)); $('bonesup').addEventListener('click', change('face', 1));
  $('bonesbid').addEventListener('click', () => send('bones', 'bonesBid', { ...bid })); $('bonescall').addEventListener('click', () => send('bones', 'bonesCall')); $('bonesnext').addEventListener('click', () => send('bones', 'bonesNext'));

  // --- Three Kegs: the coin is shown, the kegs come down, they swap, then you tap one ---
  const SHOW = 1.4, kegEls = [0, 1, 2].map(k => { const b = el('button', 'keg'), c = el('canvas', 'icon'), coin = el('i', 'coin'); c.dataset.scale = '4'; c.setAttribute('aria-hidden', 'true'); b.append(coin, c); setIcon(c, 'powderKegs'); b.addEventListener('click', () => { if (kegsLeft() <= 0) send('kegs', 'kegsPick', b.pos); }); b.pos = k; $('kegsrow').append(b); return b; });
  let shown = null; // the play on screen, kept for its result
  const swapSec = () => data.kegs.swapSec[Math.min(getSim().leg, data.kegs.swapSec.length) - 1];
  const kegsLeft = () => (shown ? SHOW + shown.swaps.length * swapSec() - kegsT : 0);
  function paintKegs() {
    const t = kegsT - SHOW, sec = swapSec(), step = Math.floor(t / sec), at = [0, 1, 2]; // at[position] = which keg stands there
    const x = [0, 1, 2], y = [0, 0, 0];
    if (shown) for (let k = 0; k < shown.swaps.length && k <= step; k++) {
      const [a, b] = shown.swaps[k], p = Math.min(1, t / sec - k), e = p * p * (3 - 2 * p);
      [at[a], at[b]] = [at[b], at[a]];
      if (p < 1) { x[at[b]] = a + (b - a) * e; x[at[a]] = b + (a - b) * e; y[at[b]] = Math.sin(p * Math.PI) * 26; y[at[a]] = -Math.sin(p * Math.PI) * 26; } else { x[at[a]] = a; x[at[b]] = b; }
    }
    const open = !!over && over.game === 'kegs', still = !shown || kegsLeft() <= 0;
    kegEls.forEach((b, i) => {
      b.pos = at.indexOf(i); b.style.transform = `translate(calc(${x[i] * 130} * var(--k)), calc(${y[i]} * var(--k)))`; b.disabled = !shown || open || !still; b.setAttribute('aria-label', `Keg ${b.pos + 1}`);
      b.classList.toggle('up', !!shown && (open ? b.pos === over.end || b.pos === over.pick : i === shown.at && kegsT < SHOW - 0.4)); b.classList.toggle('has', !!shown && i === shown.at && (open || kegsT < SHOW));
    });
  }
  function renderKegs() {
    const s = getSim(), g = s.tavern && s.tavern.kegs; if (g) shown = g;
    $('kegstext').textContent = goldLine(); $('kegsback').hidden = !!g; $('kegsleave').textContent = g ? 'Leave (the stake is lost)' : 'Leave';
    $('kegsstart').hidden = !!g || !!over; $('kegsrow').classList.toggle('idle', !g && !over); $('kegssay').textContent = over ? gameOverWords(data, over) : !g ? `Watch the keg with the coin while they swap ${data.kegs.swaps[Math.min(s.leg, data.kegs.swaps.length) - 1]} times, then tap it. The right keg pays ${data.kegs.pays} times your stake. A blind guess is right 1 time in 3. One game a port.` : kegsLeft() > 0 ? 'Keep your eye on the coin...' : 'Which keg has the coin?';
    if (!g && !over) paintStake('kegs'); paintKegs();
  }

  // --- The Bounty Wager ---
  function renderWager() {
    const s = getSim(), d = data.wager, half = `${Math.round(100 * d.hullShare)}%`;
    $('wagertext').textContent = goldLine();
    $('wagersay').textContent = `Bet that you will sink ${s.openSea ? 'the next elite to come' : `the first elite of leg ${s.leg + 1}`} without your hull ever being under ${half} while it is there. Win, and the tavern pays ${d.pays} times your stake at once. If the hull falls under ${half}, or the elite gets away, the stake is lost. One bet a port.`;
    $('wagerstake').hidden = !!over; $('wagerover').hidden = !over; if (over) $('wagerover').textContent = gameOverWords(data, over); else paintStake('wager');
  }

  function render(mode) { if (mode === 'bones') renderBones(); else if (mode === 'kegs') renderKegs(); else if (mode === 'wager') renderWager(); }
  return {
    render,
    enter() { over = null; shown = null; kegsT = 0; stake = data.tavern.minStake; },
    // Every frame: the swaps' clock counts only while the kegs are on screen.
    frame(dt) { if (flow.mode !== 'kegs' || !getSim().tavern || !getSim().tavern.kegs || kegsLeft() <= 0) return; kegsT += dt; if (kegsLeft() <= 0) { renderKegs(); focusFirst('kegs'); } else paintKegs(); },
  };
}
