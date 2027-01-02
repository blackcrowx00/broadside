// The Captain's Log's pages (LOG rules), kept pure so Node tests them: what each page lists, and the words.
// The screen is logbook-ui.js; what a run leaves in the log is web/engine/logbook.js.
import { allRecipes } from '../engine/sim.js';
import { cleanLog, allOpenRuns, shipStars } from '../engine/logbook.js';
import { strengthName } from '../engine/opensea.js';
import { captainsView } from '../engine/captains.js';
import { ownsHull } from '../engine/hulls.js';
import { cardText, curseList } from './picker.js';
import { captainGives, deedWords } from './captains.js';

export const PAGES = { ships: 'Ships', captains: 'Captains', weapons: 'Weapons', finals: 'Final forms', crew: 'Crew', cursed: 'Cursed', foes: 'Foes', best: 'Best runs', open: 'Open Sea' };
const num = v => v.toLocaleString('en');
const time = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
const real = o => Object.entries(o).filter(([, v]) => v && typeof v === 'object' && v.name);

// A page's entries: { id, name, line, got }, or for a run { title, line }. One not found yet hides its name.
export function logPage(data, save, page) {
  const log = cleanLog(data, save.log), have = id => log.have.includes(id), hide = (id, name, line, got, hint) => ({ id, got, name: got ? name : '?', line: got ? line : hint });
  switch (page) {
    case 'ships': return Object.entries(data.hulls).map(([id, h]) => {
      const stars = shipStars(data, save, id), n = stars.filter(s => s.got).length, next = stars.find(s => !s.got), runs = log.ships[id] ? log.ships[id].runs : 0;
      return { id, got: ownsHull(data, save, id), name: h.name, stars: n, of: stars.length, line: `${num(runs)} ${runs === 1 ? 'run' : 'runs'}. ${next ? `Next star: ${next.words[0].toLowerCase()}${next.words.slice(1)}.` : 'Mastered!'}` };
    });
    case 'captains': return captainsView(data, save).map(v => ({ id: v.id, got: v.open, name: v.name, line: v.open ? `${captainGives(data, v.id)}.` : `${deedWords(v)}.` }));
    case 'weapons': return real(data.weapons).map(([id, w]) => hide(id, w.name, cardText(data, { kind: 'newWeapon', id, level: 1 }).body, have(id), 'Not sailed with yet.'));
    case 'finals': return allRecipes(data).map(r => {
      const from = [r.weapon, r.with || r.crew], known = from.every(have), names = [data.weapons[r.weapon].name, (data.weapons[r.with] || data.crew[r.crew]).name].join(' + ');
      return hide(r.becomes, data.evo[r.becomes].name, `${names}.`, have(r.becomes), known ? `${names}. You have had both.` : 'Not found yet.');
    });
    case 'crew': return real(data.crew).map(([id, c]) => hide(id, c.name, cardText(data, { kind: 'newCrew', id, level: 1 }).body, have(id), 'Not sailed with yet.'));
    case 'cursed': return Object.entries(data.curses.items).map(([id, c]) => hide(id, c.name, curseList(data, [id])[0].replace(`${c.name}: `, ''), have(id), 'Not taken yet.'));
    case 'foes': return [...real(data.foes), ['bountyCaptain', data.bounty.captain], ...real(data.whirlBosses), [data.boss.id, data.boss]].map(([id, f]) => { const n = log.foes[id] || 0; return hide(id, f.name, `${num(n)} sunk.`, n > 0, 'Not sunk yet.'); });
    case 'best': case 'open': return (page === 'open' ? allOpenRuns(data, save) : log.best).map((r, k) => ({
      title: `${k + 1}. ${r.win ? 'Fort Barnacle sunk' : page === 'open' ? `Lasted ${time(r.sec)}` : `Leg ${r.leg}`}${strengthName(data, r.strength) ? ` · ${strengthName(data, r.strength)}` : ''}${r.storm ? ` · Storm ${r.storm}` : ''} · ${num(r.gold)} gold`,
      line: [(data.hulls[r.hull] || {}).name, r.captain !== Object.keys(data.captains.list)[0] && (data.captains.list[r.captain] || {}).name, `${time(r.sec)} at sea`, `level ${r.level}`, `${num(r.sunk)} sunk`, r.day].filter(Boolean).join(' · '),
    }));
  }
  return [];
}
export function pageCount(data, save, page) {
  const all = logPage(data, save, page);
  if (page === 'best' || page === 'open') return '';
  if (page === 'ships') return `${all.reduce((n, e) => n + e.stars, 0)} of ${all.reduce((n, e) => n + e.of, 0)} stars`;
  return `${all.filter(e => e.got).length} of ${all.length}`;
}
