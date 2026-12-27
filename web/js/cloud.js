// The network part of accounts (ACCT rules): Google Firebase through its plain web API, no SDK. The only file that may
// name an address on the internet, and the game never waits for it.
// Every call gives { ... } or { error }: 'offline', 'signedOut' (sign in again), 'changed' (the save there is another one
// by now), 'full' (too many people today), or one of the words in AUTH below.
import { CLOUD } from '../cloud-config.js';

const AUTH_API = 'https://identitytoolkit.googleapis.com/v1/accounts:', TOKEN_API = 'https://securetoken.googleapis.com/v1/token', STORE_API = 'https://firestore.googleapis.com/v1/projects/';
const TIMEOUT_MS = 12000;
export const cloudReady = () => !!CLOUD.projectId;

const AUTH = { EMAIL_EXISTS: 'taken', INVALID_LOGIN_CREDENTIALS: 'wrong', INVALID_PASSWORD: 'wrong', EMAIL_NOT_FOUND: 'wrong', INVALID_EMAIL: 'email', MISSING_EMAIL: 'email', MISSING_PASSWORD: 'weak', WEAK_PASSWORD: 'weak',
  TOO_MANY_ATTEMPTS_TRY_LATER: 'wait', QUOTA_EXCEEDED: 'wait', RESET_PASSWORD_EXCEED_LIMIT: 'wait', USER_DISABLED: 'signedOut', USER_NOT_FOUND: 'signedOut', TOKEN_EXPIRED: 'signedOut', INVALID_REFRESH_TOKEN: 'signedOut', INVALID_ID_TOKEN: 'signedOut', CREDENTIAL_TOO_OLD_LOGIN_AGAIN: 'signedOut',
  INVALID_IDP_RESPONSE: 'google', INVALID_PENDING_TOKEN: 'google', MISSING_SESSION_ID: 'google', SESSION_EXPIRED: 'google', FEDERATED_USER_ID_ALREADY_LINKED: 'google' };
export const authError = message => AUTH[String(message).split(' ')[0]] || 'server'; // "WEAK_PASSWORD : Password should be ..."

async function call(url, options = {}) {
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...options, cache: 'no-store', signal: ctrl.signal });
    let body = {};
    try { body = await res.json(); } catch (e) { if (res.ok && res.status !== 204) throw e; }
    return { ok: res.ok, status: res.status, body };
  } catch { return { ok: false, status: 0, body: {} }; } finally { clearTimeout(timer); }
}
const json = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
async function auth(what, body) {
  const r = await call(`${AUTH_API}${what}?key=${CLOUD.apiKey}`, json('POST', body));
  return r.ok ? r.body : { error: r.status ? authError(r.body.error && r.body.error.message) : 'offline' };
}
// A session: { uid, email, refresh, token, until }. The token lasts an hour; `refresh` gets the next one.
const session = (b, now) => ({ uid: b.localId, email: b.email, refresh: b.refreshToken, token: b.idToken, until: now + (Number(b.expiresIn) || 3600) * 1000 - 60000 });
export async function signUp(email, password, now = Date.now()) { const b = await auth('signUp', { email, password, returnSecureToken: true }); return b.error ? b : session(b, now); }
export async function signIn(email, password, now = Date.now()) { const b = await auth('signInWithPassword', { email, password, returnSecureToken: true }); return b.error ? b : session(b, now); }
// ACCT-8, Google: where to go, { url, session }, and what the way back is worth: a session like the others. `back` is the
// game's own address; Google sends the player there only if it is on the list in the owner's Google project (docs/ACCOUNTS.md).
export async function googleStart(back) {
  const b = await auth('createAuthUri', { providerId: 'google.com', continueUri: back, oauthScope: 'email', customParameter: { prompt: 'select_account' } });
  if (b.error) return b;
  try { if (new URL(b.authUri).hostname !== 'accounts.google.com' || !b.sessionId) throw 0; } catch { return { error: 'server' }; }
  return { url: b.authUri, session: b.sessionId };
}
export async function googleFinish(cameBackTo, sessionId, now = Date.now()) {
  const b = await auth('signInWithIdp', { requestUri: cameBackTo, sessionId, returnSecureToken: true, returnIdpCredential: false });
  return b.error ? b : !b.idToken || !b.refreshToken ? { error: 'byPassword' } : { ...session(b, now), google: true, isNew: !!b.isNewUser };
}
export const sendReset = email => auth('sendOobCode', { requestType: 'PASSWORD_RESET', email });
export const deleteUser = token => auth('delete', { idToken: token });
export async function renew(refresh, now = Date.now()) {
  const r = await call(`${TOKEN_API}?key=${CLOUD.apiKey}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refresh }).toString() });
  if (!r.ok) return { error: r.status ? authError(r.body.error && r.body.error.message) : 'offline' };
  return { refresh: r.body.refresh_token, token: r.body.id_token, until: now + (Number(r.body.expires_in) || 3600) * 1000 - 60000 };
}

const docUrl = uid => `${STORE_API}${CLOUD.projectId}/databases/(default)/documents/saves/${encodeURIComponent(uid)}`;
const bearer = token => ({ Authorization: `Bearer ${token}` });
const storeError = r => ({ error: !r.status ? 'offline' : r.status === 401 ? 'signedOut' : r.status === 409 || (r.status === 400 && r.body.error && r.body.error.status === 'FAILED_PRECONDITION') ? 'changed' : r.status === 429 ? 'full' : 'server' });
// The account's save: { code, day, game, time } (`time` says which one it is), or { none: true }.
export async function getSave(uid, token) {
  const r = await call(docUrl(uid), { headers: bearer(token) });
  if (r.status === 404) return { none: true };
  if (!r.ok) return storeError(r);
  const f = r.body.fields || {}, text = k => (f[k] && typeof f[k].stringValue === 'string' ? f[k].stringValue : '');
  return { code: text('code'), day: text('day'), game: text('game'), time: r.body.updateTime };
}
// Put a save there, but only over the one we know (`over`, its time) or where there is none (''): { time } or { error }.
export async function putSave(uid, token, { code, day, game }, over) {
  const only = over ? `currentDocument.updateTime=${encodeURIComponent(over)}` : 'currentDocument.exists=false';
  const r = await call(`${docUrl(uid)}?${only}`, { ...json('PATCH', { fields: { code: { stringValue: code }, day: { stringValue: day }, game: { stringValue: game } } }), headers: { 'Content-Type': 'application/json', ...bearer(token) } });
  return r.ok ? { time: r.body.updateTime } : storeError(r);
}
export async function deleteSave(uid, token) { const r = await call(docUrl(uid), { method: 'DELETE', headers: bearer(token) }); return r.ok || r.status === 404 ? {} : storeError(r); }
