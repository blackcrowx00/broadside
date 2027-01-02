// Full screen (FULL rules) and moving progress (CODE rules): the two buttons at the top of the title and their screens.
import { flowEvent } from './flow.js';
import { CODE_WORDS } from './savecode.js';
import { progressCode, readProgress, useProgress } from './save.js';
import { levelAt, cleanXp } from '../engine/captain.js';
import { coins } from './shipyard.js';

// FULL-1: what the title's button does here. 'none': already opened from the Home Screen, so no button.
// 'switch': this browser can go full screen. 'steps': it can't (every browser on an iPhone), so show how.
export const fullKind = ({ installed, canSwitch }) => (installed ? 'none' : canSwitch ? 'switch' : 'steps');
export const progressWords = (data, save) => `Level ${levelAt(data, cleanXp(save.captainXp))}, ${coins(save.doubloons)}, ${save.hulls.length} ship${save.hulls.length === 1 ? '' : 's'}`;

export function createFullscreenUI({ data, flow, storage, isTest, getSave, setSave, hasAccount = () => false, today = () => '' }) {
  const $ = id => document.getElementById(id), doc = document, root = doc.documentElement;
  const isFull = () => !!(doc.fullscreenElement || doc.webkitFullscreenElement);
  const ask = root.requestFullscreen || root.webkitRequestFullscreen, leave = doc.exitFullscreen || doc.webkitExitFullscreen;
  let kind = fullKind({
    installed: navigator.standalone === true || ['standalone', 'fullscreen'].some(m => matchMedia(`(display-mode: ${m})`).matches),
    canSwitch: !!(ask && leave && (doc.fullscreenEnabled || doc.webkitFullscreenEnabled)),
  });
  const label = () => { $('fullbtn').hidden = kind === 'none'; $('fullbtn').textContent = isFull() ? 'Leave full screen' : 'Full screen'; };
  const steps = () => { kind = 'steps'; label(); flowEvent(flow, 'full'); };
  async function toggle() {
    if (kind === 'steps') { steps(); return; }
    try {
      if (isFull()) { await leave.call(doc); return; }
      await ask.call(root, { navigationUI: 'hide' });
    } catch { steps(); return; } // FULL-2: it said it could, but it can't
    try { await screen.orientation.lock('landscape'); } catch { /* only some phones can hold it sideways */ }
  }
  for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) doc.addEventListener(ev, label);
  $('fullbtn').addEventListener('click', toggle);
  $('fullback').addEventListener('click', () => flowEvent(flow, 'fullBack'));

  // --- Moving progress ---
  const box = $('movecode');
  let found = null; // the save in the pasted code, once it is a good one
  const say = t => { $('movemsg').textContent = t; };
  function look() { // CODE-3: say what the code holds before anything is replaced
    const r = readProgress(data, box.value);
    found = r.save || null;
    $('moveuse').disabled = !found;
    say(r.error ? CODE_WORDS[r.error] : `This code: ${progressWords(data, found)}. It takes the place of what is here${hasAccount() ? ', and goes into your account too' : ''}.`);
  }
  function open() {
    if (flowEvent(flow, 'move') !== 'move') return;
    const test = isTest();
    box.value = ''; found = null;
    $('movehere').textContent = test ? 'Playtest mode is on. Turn it off first, so your real progress is what moves.' : `Here now: ${progressWords(data, getSave())}.`;
    $('moveuse').disabled = true;
    for (const el of [$('movecopy'), $('movepaste'), box]) el.disabled = test; // CODE-5
    say('');
  }
  async function copy() {
    const code = progressCode(storage, data);
    try { await navigator.clipboard.writeText(code); say('Copied. Now open the other Broadside, tap "Move progress" there, and paste it.'); }
    catch { // no clipboard here: show it, picked out, to copy by hand
      box.value = code; found = null; $('moveuse').disabled = true;
      box.focus(); box.select();
      say('Your code is in the box. Hold your finger on it and tap Copy.');
    }
  }
  async function paste() {
    try { box.value = await navigator.clipboard.readText(); look(); if (!box.value.trim()) say('There is nothing to paste. Tap "Copy my code" in the other Broadside first.'); }
    catch { box.focus(); say('Hold your finger on the box and tap Paste.'); }
  }
  function use() {
    if (!found || isTest()) return;
    const r = useProgress(storage, data, box.value, today());
    if (r.error) { say(CODE_WORDS[r.error]); return; }
    setSave(r.save);
    box.value = ''; found = null; $('moveuse').disabled = true;
    $('movehere').textContent = `Here now: ${progressWords(data, r.save)}.`;
    say('Done. Your progress is here.');
    $('moveback').focus({ preventScroll: true });
  }
  const here = () => { if (!isTest()) $('movehere').textContent = `Here now: ${progressWords(data, getSave())}.`; }; // after an earlier save was put back
  $('movebtn').addEventListener('click', open);
  $('fullmove').addEventListener('click', open);
  $('moveback').addEventListener('click', () => flowEvent(flow, 'moveBack'));
  $('movecopy').addEventListener('click', copy);
  $('movepaste').addEventListener('click', paste);
  $('moveuse').addEventListener('click', use);
  box.addEventListener('input', look);
  label();
  return { here };
}
