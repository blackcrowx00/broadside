// The Voyage log screen, the rank on the title, and the results' XP lines (CPT rules). The words are
// pure, so Node tests them; the engine (captain.js) decides what is open.
import { standing, voyageLog, runXp, gained } from '../engine/captain.js';
import { flowEvent } from './flow.js';

const num = v => v.toLocaleString('en');
export const rankWords = (data, xp) => { const s = standing(data, xp); return `Level ${s.level} · ${s.rank}`; };
export const nextWords = (data, xp) => { const s = standing(data, xp); return s.top ? 'You reached the top!' : `${num(s.into)} of ${num(s.need)} XP to level ${s.level + 1}`; };
export const barShare = (data, xp) => { const s = standing(data, xp); return s.top ? 1 : s.into / s.need; };
export const stateWords = r => ({ open: 'Open', next: r.built ? 'Next' : 'Next · coming soon', locked: r.built ? 'Locked' : 'Coming soon', soon: 'Coming soon' })[r.state];

// The results screen: what the run earned, and a line for the levels it gained. `banked` false: a test run; `saved` false: the phone couldn't keep it.
export function xpText(data, r, before, banked = true, saved = true) {
  const { xp } = runXp(data, r);
  if (r.already) return { line: `+${num(xp)} captain XP · banked before`, up: '' }; // MID-4
  if (!banked || !saved) return { line: `+${num(xp)} captain XP · ${banked ? 'not saved' : 'test run, not kept'}`, up: '' };
  const after = before + xp, up = gained(data, before, after), opens = up.filter(l => l.built).map(l => l.opens);
  return {
    line: `+${num(xp)} captain XP · ${nextWords(data, after)}`,
    up: up.length ? `Level ${up.at(-1).level}: you're now ${/^[AEIOU]/.test(up.at(-1).rank) ? 'an' : 'a'} ${up.at(-1).rank}!${opens.length ? ` Opened: ${opens.join(', ')}.` : ''}` : '',
  };
}

export function createVoyageUI({ data, flow, getXp }) {
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const rows = voyageLog(data, 0).map(l => {
    const li = el('li'), what = el('div'), state = el('span', 'state');
    what.append(el('b', '', l.rank), el('span', '', l.opens));
    li.append(el('i', '', String(l.level)), what, state);
    $('voyagelog').append(li);
    return { li, state };
  });
  function render() {
    const xp = getXp();
    $('voyagerank').textContent = rankWords(data, xp);
    $('voyagenext').textContent = nextWords(data, xp);
    $('voyagebar').style.width = `${100 * barShare(data, xp)}%`;
    voyageLog(data, xp).forEach((l, k) => {
      const { li, state } = rows[k];
      li.dataset.state = l.state; li.classList.toggle('here', l.here);
      if (l.here) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      state.textContent = stateWords(l);
    });
  }
  function title() {
    const xp = getXp();
    $('titlerank').textContent = rankWords(data, xp);
    $('titlexp').style.width = `${100 * barShare(data, xp)}%`;
    $('rankbtn').setAttribute('aria-label', `Voyage log. ${rankWords(data, xp)}. ${nextWords(data, xp)}`);
  }
  // Called once the screen shows: the list opens at the level the player is on.
  function show() {
    render();
    const list = $('voyagelog'), here = rows.find(r => r.li.classList.contains('here')).li;
    list.scrollTop = here.offsetTop - list.offsetTop - (list.clientHeight - here.offsetHeight) / 2;
  }
  $('rankbtn').addEventListener('click', () => flowEvent(flow, 'voyage'));
  $('voyageback').addEventListener('click', () => flowEvent(flow, 'voyageBack'));
  return { show, title };
}
