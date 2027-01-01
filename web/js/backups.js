// The earlier saves (SAFE-3): the phone's own copies from before each update, to look at and put back. The storage is save.js's work.
import { earlierSaves, putBack } from './save.js';
import { flowEvent } from './flow.js';
import { progressWords } from './fullscreen.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function dateWords(day) { const [, m, d] = /^\d{4}-(\d\d)-(\d\d)$/.exec(day) || []; return m && MONTHS[m - 1] ? `, ${MONTHS[m - 1]} ${Number(d)}` : ''; }
export const backupWords = ({ v, day }) => (v ? `Before ${v}${dateWords(day)}` : day ? `Put aside${dateWords(day)}` : 'Replaced earlier'); // without either, from a game before 1.4.40

// ACCT-9: somebody else's may be in the list by now, and what is put back while signed in is sent like any other change (ACCT-3).
export const putBackWords = signed => `It takes the place of what is here now, which is kept, so you can undo this.${signed ? ' It goes into your account too: if it isn\'t yours, sign out first.' : ''}`;

export function createBackupsUI({ data, flow, storage, isTest, getSave, setSave, hasAccount = () => false, today = () => '' }) {
  const $ = id => document.getElementById(id);
  let asked = -1, said = '';
  function show() {
    const test = isTest(), list = test ? [] : earlierSaves(storage, data);
    $('backupshere').textContent = test ? 'Playtest mode is on. Turn it off first, so your real progress is what changes.' : `Here now: ${progressWords(data, getSave())}.`;
    $('backuplist').replaceChildren(...list.map((b, k) => {
      const row = document.createElement('div'), name = document.createElement('b'), words = document.createElement('span'), btn = document.createElement('button');
      name.textContent = backupWords(b); words.textContent = progressWords(data, b.save); btn.textContent = asked === k ? 'Sure? Tap again' : 'Put back';
      btn.setAttribute('aria-label', `${btn.textContent}: ${name.textContent}`);
      btn.addEventListener('click', () => {
        if (flow.mode !== 'backups') return;
        if (asked !== k) { asked = k; said = putBackWords(hasAccount()); show(); const sure = $('backuplist').children[k].querySelector('button'); sure.focus({ preventScroll: true }); sure.scrollIntoView({ block: 'nearest' }); return; } // the list is made anew, and the words may take some of its room
        const r = putBack(storage, data, b, today()); asked = -1;
        if (r.save) setSave(r.save);
        said = r.error ? "This phone couldn't save it, so nothing has changed." : 'Done. That progress is back.'; show(); $('backupsback').focus({ preventScroll: true });
      });
      row.append(name, words, btn);
      return row;
    }));
    $('backupsmsg').textContent = said || (list.length ? 'The game keeps a copy before each update.' : test ? '' : 'None yet. The game keeps a copy before each update.');
  }
  $('movebackups').addEventListener('click', () => { if (flowEvent(flow, 'backups') === 'backups') { asked = -1; said = ''; show(); } });
  $('backupsback').addEventListener('click', () => flowEvent(flow, 'backupsBack'));
  return { show };
}
