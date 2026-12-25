// The tavern's browser side, kept pure so Node tests it: the words on each
// screen and the wheel's angles. Every chance and payout here comes from the
// engine's own odds (web/engine/tavern.js), so what is shown is what is played (TAV-5).
import { tideSide } from '../engine/tavern.js';

// TAV-11: in Family mode the games use fun chips.
export const unit = data => (data.tavern.familyMode ? 'fun chips' : 'gold');

// A whole-number percentage (HT-3); a chance that isn't sure never reads 0% or 100%.
export function percent(n, d) {
  const p = Math.round(100 * n / d);
  return p === 0 && n > 0 ? 'under 1%' : p === 100 && n < d ? 'over 99%' : `${p}%`;
}
export const times = pay => `×${(pay / 100).toFixed(2)}`;
// A pot in gold: whole, or to two decimals (the engine keeps the exact pot, HT-5).
export function potText({ whole, part, den }) {
  if (!part) return `${whole}`;
  const h = Math.round(part * 100 / den);
  return h === 100 ? `${whole + 1}.00` : `${whole}.${String(h).padStart(2, '0')}`;
}

// HT-3: a guess button's three lines.
export function sideText(data, name, o) {
  if (o.off) return { chance: `${name}: no ${name.toLowerCase()} cards left`, pays: '', pot: '' };
  return { chance: `${name}: ${o.win} of ${o.left} cards, ${percent(o.win, o.left)}`, pays: `pays ${times(o.pay)}`, pot: `pot ${potText(o.pot)} ${unit(data)}` };
}
// HT-6: both amounts and their chances, or one amount when the pot is whole.
export function cashText(data, { whole, part, den }) {
  const u = unit(data);
  if (!part) return `Cash out: ${whole} ${u}`;
  // The second chance is what the first leaves, so an exact half never adds up to 101%.
  const up = Math.round(100 * part / den), sure = up > 0 && up < 100;
  return `Cash out: ${whole + 1} ${u} (${percent(part, den)}) or ${whole} ${u} (${sure ? `${100 - up}%` : percent(den - part, den)})`;
}
// TAV-5: the first guess's odds for every face card, shown before the stake is placed.
export function tideTable(data) {
  const cell = o => (o.win ? { chance: `${o.win} of ${o.left}`, pays: times(o.pay) } : { chance: 'off', pays: '' });
  return Array.from({ length: data.highTide.topCard }, (_, i) => ({ face: i + 1, higher: cell(tideSide(data, [i + 1], 'higher')), lower: cell(tideSide(data, [i + 1], 'lower')) }));
}
export function tideHelp(data) {
  const h = data.highTide;
  return `The deck has one card of each number, 1 to ${h.topCard}. One card is turned up, and you guess if the next is higher or lower. A right guess multiplies your pot; a wrong guess loses it. Cash out whenever you like. After ${h.maxGuesses} right guesses it cashes out by itself.`;
}
export function tideResult(data, last) {
  const u = unit(data), n = last.seen.length;
  if (last.lost) return `The ${last.seen[n - 1]} is ${last.seen[n - 1] > last.seen[n - 2] ? 'higher' : 'lower'}. The pot is lost.`;
  return `Cashed out: ${last.paid} ${u} for a stake of ${last.stake}.`;
}

// Why a game is greyed out (TAV-4), or '' when it can be played.
export function whyClosed(data, info, id) {
  const most = `${percent(data.tavern.maxStakeShare, 1)} of your gold`;
  switch (info.reason) {
    case 'plays': return 'No plays left at this port.';
    case 'spins': return data.wheel.spinsPerPort === 1 ? 'One spin a port, already used.' : 'No spins left at this port.';
    case 'once': return id === 'wager' ? 'One bet a port, already placed.' : 'One game a port, already played.';
    case 'gold': return `Needs ${info.needGold} gold: the ${id === 'wheel' ? 'fee' : 'lowest stake'} is ${info.min}, and a stake can be at most ${most}.`;
    case 'busy': return 'Finish the play you started first.';
    case 'closed': return 'Not open here.';
  }
  return '';
}

// WHL-2: a slice's chance in words, "2 in 5 (40%)".
export function chanceWords(weight, total) {
  let a = weight, b = total;
  while (b) [a, b] = [b, a % b];
  return `${weight / a} in ${total / a} (${percent(weight, total)})`;
}
export function prizeText(data, slice) {
  const p = slice.prize, u = unit(data), why = slice.id === 'patch' ? ' (hull is full)' : slice.id === 'freeUpgrade' ? ' (no upgrades left)' : '';
  if (p.hull) return `+${p.hull} hull, up to full`;
  if (p.upgrade) return 'pick an upgrade card';
  return p.gold ? `${p.gold} ${u}${why}` : 'nothing';
}
export function wheelResult(data, last, item) {
  const name = data.wheel.slices[last.index].name, p = last.prize;
  if (data.tavern.familyMode && !p.gold) return `${name}! ${p.hull || p.upgrade ? 'Just for fun: nothing changes in Family mode.' : 'Nothing this time.'}`;
  if (p.hull) return `${name}! The hull is mended by ${Math.round(last.hull)}.`;
  if (p.upgrade) return item ? `${name}! You took ${item}.` : `${name}! Pick one card to keep.`;
  return p.gold ? `${name}! ${p.gold} ${unit(data)}.` : `${name}. Nothing this time.`;
}

// WHL-2: each slice's share of the circle, as turns (0 to 1) clockwise from the top.
export function sliceAngles(slices) {
  let at = 0;
  return slices.map(x => { const from = at / x.total; at += x.weight; return { from, to: at / x.total }; });
}
// How far the wheel has turned (in turns) `t` (0 to 1) of the way through a spin that
// ends with the pointer on the middle of slice `index`: always the middle, so no near-misses (TAV-6).
export function spinTurn(slices, index, turns, t) {
  const a = sliceAngles(slices)[index], end = turns + 1 - (a.from + a.to) / 2, left = 1 - Math.min(1, Math.max(0, t));
  return end * (1 - left * left * left);
}
