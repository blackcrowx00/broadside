// Playtest mode (TEST rules): can't sink, unlimited money, everything open, start on a later leg.
// Opened by tapping the version number on the title. Its choices live in memory only
// and never touch the real save (save.js, playtestStorage). The words are pure, so Node tests them.
import { flowEvent } from './flow.js';

export const STARTS = [{ id: '1', name: 'Leg 1' }, { id: '2', name: 'Leg 2' }, { id: '3', name: 'Leg 3' }, { id: 'fort', name: 'Fort Barnacle' }];
export const playtestOff = () => ({ god: false, rich: false, open: false, start: '1' });
export const playtestOn = p => p.god || p.rich || p.open || p.start !== '1';

// What it changes in the options a run starts with (main.js's `opts`, which come from the address).
export function playtestOpts(data, base, p) {
  if (!playtestOn(p)) return base;
  const fort = p.start === 'fort', leg = fort ? data.run.legs : Number(p.start);
  return { ...base, playtest: true, god: base.god || p.god, portGold: p.rich ? data.playtest.gold : 0,
    ...(p.start === '1' ? {} : { leg, bossAge: fort ? 0 : null }) };
}

export function playtestWords(p) {
  if (!playtestOn(p)) return '';
  const list = [p.god && 'can\'t sink', p.rich && 'unlimited money', p.open && 'everything open', p.start !== '1' && `starts at ${STARTS.find(s => s.id === p.start).name}`].filter(Boolean);
  return `Playtest: ${list.join(', ')}. Nothing is saved.`;
}

// The screen. `apply(p, was)` (the new choices and the old) puts the choices to work (main.js).
export function createPlaytestUI({ flow, apply }) {
  const $ = id => document.getElementById(id);
  let p = playtestOff();
  const starts = STARTS.map(({ id, name }) => {
    const b = document.createElement('button');
    b.textContent = name; b.dataset.start = id;
    b.addEventListener('click', () => change({ start: id }));
    $('teststarts').append(b);
    return { id, b };
  });
  function render() {
    for (const [id, on, name] of [['testgod', p.god, 'Can\'t sink'], ['testrich', p.rich, 'Unlimited money'], ['testopen', p.open, 'Everything open']]) {
      $(id).textContent = `${name}: ${on ? 'ON' : 'off'}`;
      $(id).setAttribute('aria-pressed', String(on)); $(id).classList.toggle('on', on);
    }
    for (const s of starts) { const on = s.id === p.start; s.b.setAttribute('aria-pressed', String(on)); s.b.classList.toggle('on', on); }
    $('testoff').disabled = !playtestOn(p);
    $('testmsg').textContent = playtestWords(p) || 'Playtest mode is off. Your real game is as you left it.';
  }
  function change(more) { const was = p; p = { ...p, ...more }; apply(p, was); render(); }
  $('version').addEventListener('click', () => { if (flowEvent(flow, 'playtest') === 'playtest') render(); });
  $('testgod').addEventListener('click', () => change({ god: !p.god }));
  $('testrich').addEventListener('click', () => change({ rich: !p.rich }));
  $('testopen').addEventListener('click', () => change({ open: !p.open }));
  $('testoff').addEventListener('click', () => { change(playtestOff()); $('testback').focus({ preventScroll: true }); });
  $('testback').addEventListener('click', () => flowEvent(flow, 'playtestBack'));
}
