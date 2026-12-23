// The cave's words (CAVE rules), kept pure so Node tests them. The screens are cave-ui.js.
export const nearWords = { up: 'Leave the cave', down: 'Climb down', hole: 'Jump in' };
export const prizeWords = (data, s) => ({
  sword: `A sharper sword! It is level ${s.sword} now.`, health: `A hearty meal! +${data.cave.chest.maxHealth} most health.`,
  powder: 'Powder! Your gun is full.', treasure: `The treasure! ${data.cave.treasureGold} gold. Now get it out: climb the ladder.`,
}[s.chest.prize]);

// What to say about an event, or ''.
export function caveSays(data, s, e) {
  if (e.k === 'arrive') return s.level === data.cave.levels ? `Level ${s.level}, the bottom. The treasure is here somewhere.` : `Level ${s.level}, ${s.is.band.name}`;
  if (e.k === 'fell') return `You fell ${e.n} levels, to level ${s.level}, ${s.is.band.name}!`;
  if (e.k === 'way') return e.hole ? 'A hole opened in the floor!' : 'You found the way down!';
  if (e.k === 'chest') return prizeWords(data, s);
  return '';
}
export const askWords = (data, s) => `You have ${s.gold} gold.${s.treasure ? ' The treasure is yours!' : s.level < data.cave.levels ? ` The treasure is still down there, on level ${data.cave.levels}.` : ' The treasure is still down here.'}`;

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
export function caveResultWords(data, r) {
  const min = Math.floor(r.sec / 60), time = `${min}:${String(Math.floor(r.sec % 60)).padStart(2, '0')}`;
  const doubloons = Math.floor(r.gold / data.meta.goldPerDoubloon);
  return {
    title: r.ending === 'out' ? (r.treasure ? 'You got the treasure out!' : 'Safe in the daylight') : r.ending === 'dead' ? 'Lost in the cave' : 'You gave up',
    text: r.ending === 'out' ? `You brought up ${r.gold} gold. In the real caves that would be ${plural(doubloons, 'doubloon', 'doubloons')}. This is a test, so nothing is saved.`
      : `The ${r.found} gold you found stays down there. This is a test, so nothing is lost either.`,
    count: `Deepest level ${r.deepest} of ${data.cave.levels} · ${time} · ${plural(r.beaten, 'foe', 'foes')} beaten · ${plural(r.smashed, 'thing', 'things')} smashed · sword level ${r.sword}`,
    seed: `Cave seed ${r.seed}`,
  };
}
