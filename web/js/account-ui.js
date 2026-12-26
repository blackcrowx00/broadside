// The Account screen (ACCT rules): sign in, sign up, forgotten password, the choice between two saves, and deleting it all.
import { flowEvent } from './flow.js';
import { progressWords } from './fullscreen.js';
import { dateWords } from './backups.js';

export const ACCOUNT_WORDS = {
  ok: 'Your progress is backed up.', took: 'Your progress from your account is here.', waiting: 'Checking your account...',
  offline: 'No internet right now. Your progress is safe here, and is backed up when you are online.',
  later: 'Your account has newer progress. It comes when you leave the cave.',
  newer: 'Your account was used with a newer Broadside. Close this game, open it again, and try once more.',
  expired: 'Please sign in again. Your progress is still here.', signedOut: 'Please sign in again.',
  phoneFull: 'This phone\'s storage is full or blocked, so your account\'s progress couldn\'t be put here.',
  full: 'The cloud is full for today. Your progress is safe here, and is backed up tomorrow.',
  server: 'Something went wrong in the cloud. Your progress is safe here. Try again later.',
  wait: 'Too many tries. Wait a few minutes.', taken: 'There is already an account with that email. Tap "Sign in".',
  wrong: 'That email and password don\'t go together.', email: 'That doesn\'t look like an email address.',
  weak: 'Pick a longer password.',
  off: 'Playtest mode is on. Turn it off first.',
};
// ACCT-1: why these can't be sent yet, or ''.
export const entryProblem = (data, email, password, isNew) => (!/^\S+@\S+\.\S+$/.test(email) ? ACCOUNT_WORDS.email : !password ? 'Type your password.' : isNew && password.length < data.account.passwordMin ? `Pick a password of at least ${data.account.passwordMin} letters.` : '');
// What the title says about it, or ''.
export const accountLine = state => (state === 'ask' ? 'Your account holds other progress. Tap "Account" to choose.' : state === 'expired' ? 'You were signed out. Tap "Account" to sign in again.' : state === 'took' ? ACCOUNT_WORDS.took : '');

export function createAccountUI({ data, flow, account, isTest, getSave }) {
  const $ = id => document.getElementById(id), email = $('acctemail'), pass = $('acctpass'), again = $('acctdelpass');
  let said = '', working = false, removing = false;
  function show() {
    const v = account.view(), off = isTest(), signed = !['out', 'expired'].includes(v.state), ask = v.state === 'ask';
    if (!signed) removing = false;
    $('acctout').hidden = signed; $('acctin').hidden = !signed || ask || removing; $('acctask').hidden = !ask || removing; $('acctdel').hidden = !signed || !removing;
    $('acctwho').textContent = signed ? v.email : '';
    if (ask) {
      $('accthere').textContent = progressWords(data, getSave());
      $('acctthere').textContent = `${progressWords(data, v.other.save)}${dateWords(v.other.day)}`;
    }
    for (const el of $('account').querySelectorAll('button:not(header button), input')) el.disabled = working || off;
    $('acctmsg').textContent = off ? ACCOUNT_WORDS.off : working ? 'One moment...' : said || (removing ? 'This deletes your account and its backup for good. The progress on this phone stays.' : ask ? 'Which one do you want to go on with? The other is kept under "Move progress", "Earlier saves".' : v.state === 'out' ? '' : ACCOUNT_WORDS[v.state] || ACCOUNT_WORDS.server);
  }
  async function work(f) {
    if (working || isTest()) return;
    working = true; said = ''; show();
    let r; try { r = await f(); } catch { r = { error: 'server' }; }
    working = false; said = r && r.error ? (r.error === 'offline' ? 'No internet right now. Try again when you are online.' : ACCOUNT_WORDS[r.error] || ACCOUNT_WORDS.server) : (r && r.said) || '';
    show();
  }
  function enter(way) {
    const e = email.value.trim(), p = pass.value;
    said = entryProblem(data, e, p, way === 'signUp'); if (said) { show(); return; }
    work(async () => { const r = await account[way](e, p); if (!r.error) { pass.value = ''; email.blur(); pass.blur(); } return r; });
  }
  $('acctform').addEventListener('submit', e => { e.preventDefault(); enter('signIn'); });
  $('acctnew').addEventListener('click', () => enter('signUp'));
  $('acctforgot').addEventListener('click', () => {
    const e = email.value.trim(); if (entryProblem(data, e, 'x', false)) { said = 'Type your email first.'; show(); return; }
    work(async () => { const r = await account.reset(e); return r.error && r.error !== 'wrong' ? r : { said: `If ${e} has an account, a message is on its way. Look in your junk mail too.` }; });
  });
  $('acctsync').addEventListener('click', () => work(() => account.sync()));
  $('acctleave').addEventListener('click', () => { account.signOut(); said = 'Signed out. Your progress stays on this phone.'; show(); });
  $('acctusehere').addEventListener('click', () => work(() => account.choose('here')));
  $('acctusethere').addEventListener('click', () => work(() => account.choose('there')));
  $('acctdelete').addEventListener('click', () => { removing = true; said = ''; again.value = ''; show(); });
  $('acctkeep').addEventListener('click', () => { removing = false; said = ''; show(); });
  $('acctdelform').addEventListener('submit', e => {
    e.preventDefault(); const p = again.value; if (!p) { said = 'Type your password.'; show(); return; }
    work(async () => { const r = await account.remove(p); again.value = ''; return r.error ? r : { said: 'Your account and its backup are deleted. Your progress stays on this phone.' }; });
  });
  $('accountbtn').addEventListener('click', () => {
    if (flowEvent(flow, 'account') !== 'account') return;
    said = ''; removing = false; pass.value = ''; const v = account.view(); if (v.state === 'expired') email.value = v.email; show();
    if (!isTest() && !['out', 'expired'].includes(v.state)) account.look();
  });
  $('accountback').addEventListener('click', () => { pass.value = again.value = ''; flowEvent(flow, 'accountBack'); });
  return { show: () => { if (flow.mode === 'account') show(); } };
}
