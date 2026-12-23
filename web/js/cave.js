// The cave's words (CAVE rules), kept pure so Node tests them. The screens are cave-ui.js.
export const nearWords = { up: 'Leave the cave', down: 'Climb down', hole: 'Jump in' };
export const prizeWords = (data, s) => ({
  sword: `You found the ${data.cave.swords[s.sword - 1].name}!`, health: `A hearty meal! +${data.cave.chest.maxHealth} most health.`,
  treasure: `The treasure! ${data.cave.treasureGold} gold. Now get it out: climb the ladder.`,
}[s.chest.prize] || gearSays(data.cave.gear[s.chest.prize], s.gear[s.chest.prize]));
const gearSays = (g, n) => (g ? `${g.name}${n > 1 ? ` ${n}` : ''}! ${g.what}` : '');
// What you carry, for the pause and the results screens (CAVE-16).
export const gearWords = (data, gear) => Object.entries(data.cave.gear).filter(([k]) => gear[k]).map(([k, g]) => `${g.name} ${gear[k]}`).join(' · ');

// What to say about an event, or ''.
export function caveSays(data, s, e) {
  const extra = s.special ? data.cave.special[s.special].say : ''; // CAVE-17
  if (e.k === 'arrive' && extra) return `Level ${s.level}. ${extra}`;
  if (e.k === 'fell' && extra) return `You fell to level ${s.level}. ${extra}`;
  if (e.k === 'arrive') return s.level === data.cave.levels ? `The bottom! Something guards the treasure.` : `Level ${s.level}, ${s.is.band.name}`;
  if (e.k === 'fell' && s.level === data.cave.levels) return `You fell to the bottom! Something guards the treasure.`;
  if (e.k === 'fell') return `You fell ${e.n} levels, to level ${s.level}, ${s.is.band.name}!`;
  const boss = data.cave.foes[data.cave.boss].name; // CAVE-19
  if (e.k === 'boss') return `${boss} wakes!`;
  if (e.k === 'calls') return `${boss} calls for help!`;
  if (e.k === 'locked') return `Locked. Beat ${boss} first.`;
  if (e.k === 'bossBeaten') return `${boss} is beaten! The chest is yours.`;
  if (e.k === 'way') return e.hole ? 'A hole opened in the floor!' : 'You found the way down!';
  if (e.k === 'chest') return prizeWords(data, s);
  return '';
}
export const levelWords = (data, s) => (s.special === 'infested' && s.foes.length ? `Level ${s.level} of ${data.cave.levels} · ${s.foes.length} to beat` : `Level ${s.level} of ${data.cave.levels}`);
export const askWords = (data, s) => `You have ${s.gold} gold.${s.treasure ? ' The treasure is yours!' : s.level < data.cave.levels ? ` The treasure is still down there, on level ${data.cave.levels}.` : ' The treasure is still down here.'}`;

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
export function caveResultWords(data, r) {
  const min = Math.floor(r.sec / 60), time = `${min}:${String(Math.floor(r.sec % 60)).padStart(2, '0')}`;
  const doubloons = Math.floor(r.gold / data.meta.goldPerDoubloon);
  return {
    title: r.ending === 'out' ? (r.treasure ? 'You got the treasure out!' : 'Safe in the daylight') : r.ending === 'dead' ? 'Lost in the cave' : 'You gave up',
    text: r.ending === 'out' ? `You brought up ${r.gold} gold. In the real caves that would be ${plural(doubloons, 'doubloon', 'doubloons')}. This is a test, so nothing is saved.`
      : `The ${r.found} gold you found stays down there. This is a test, so nothing is lost either.`,
    count: `Deepest level ${r.deepest} of ${data.cave.levels} · ${time} · ${plural(r.beaten, 'foe', 'foes')} beaten · ${plural(r.smashed, 'thing', 'things')} smashed${r.boss ? ` · ${data.cave.foes[data.cave.boss].name} beaten` : ''} · ${r.sword}${Object.values(r.gear).some(Boolean) ? ` · ${gearWords(data, r.gear)}` : ''}`,
    seed: `Cave seed ${r.seed}`,
  };
}
