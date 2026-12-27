// A pretend Firebase for the ACCT tests: the same answers as the real web API, kept in memory.
// `handle({ method, url, headers, body })` gives { status, body }; `down` is no internet; `accounts` and `saves` are what it holds.
export function fakeFirebase() {
  const accounts = new Map(), saves = new Map(), tokens = new Map(), refreshes = new Map(), log = [];
  let n = 0; const time = () => `2026-12-26T00:00:00.${String(++n).padStart(6, '0')}Z`;
  const err = (status, message, code) => ({ status, body: { error: { code: status, message, status: code } } });
  const session = a => { const id = `id${++n}`, r = `re${n}`; tokens.set(id, a); refreshes.set(r, a); return { localId: a.uid, email: a.email, idToken: id, refreshToken: r, expiresIn: '3600' }; };
  const C = { accounts, saves, tokens, refreshes, log, trips: new Map(), confirm: false, down: false, lose: 0, linger: false, status: 0,
    handle({ method, url, headers = {}, body }) {
      const u = new URL(url), h = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])); log.push(`${method} ${u.hostname}${u.pathname}`);
      if (u.hostname.startsWith('identitytoolkit')) {
        const b = JSON.parse(body), what = u.pathname.split(':')[1], a = accounts.get(b.email);
        if (what === 'signUp') { if (a) return err(400, 'EMAIL_EXISTS'); const x = { uid: `u${++n}`, email: b.email, password: b.password }; accounts.set(b.email, x); return { status: 200, body: session(x) }; }
        if (what === 'signInWithPassword') return a && a.password === b.password ? { status: 200, body: session(a) } : err(400, 'INVALID_LOGIN_CREDENTIALS');
        if (what === 'createAuthUri') { const sessionId = `s${++n}`, state = `st${n}`; C.trips.set(state, sessionId); return { status: 200, body: { providerId: 'google.com', sessionId, authUri: `https://accounts.google.com/o/oauth2/auth?state=${state}&redirect_uri=${encodeURIComponent(b.continueUri)}` } }; }
        if (what === 'signInWithIdp') { // the code is the email of who chose it at Google; one email is one account
          const q = new URL(b.requestUri).searchParams, email = q.get('code'), had = accounts.get(email); if (!email || C.trips.get(q.get('state')) !== b.sessionId) return err(400, 'INVALID_IDP_RESPONSE : no'); C.trips.delete(q.get('state'));
          if (C.confirm) return { status: 200, body: { needConfirmation: true, email } };
          const x = had || { uid: `u${++n}`, email }; x.password = null; accounts.set(email, x); return { status: 200, body: { ...session(x), ...(had ? {} : { isNewUser: true }) } };
        }
        if (what === 'sendOobCode') return { status: 200, body: { email: b.email } };
        if (what === 'delete') { const x = tokens.get(b.idToken); if (!x) return err(400, 'INVALID_ID_TOKEN'); accounts.delete(x.email); for (const m of C.linger ? [refreshes] : [tokens, refreshes]) for (const [k, v] of m) if (v === x) m.delete(k); return { status: 200, body: {} }; }
      }
      if (u.hostname.startsWith('securetoken')) { const a = refreshes.get(new URLSearchParams(body).get('refresh_token')); if (!a) return err(400, 'TOKEN_EXPIRED'); const s = session(a); return { status: 200, body: { id_token: s.idToken, refresh_token: s.refreshToken, expires_in: '3600' } }; }
      if (u.hostname.startsWith('firestore')) {
        if (C.status) return err(C.status, 'no', 'ERROR');
        const who = tokens.get(String(h.authorization || '').replace('Bearer ', '')), uid = u.pathname.split('/').pop(), d = saves.get(uid);
        if (!who) return err(401, 'no', 'UNAUTHENTICATED'); if (who.uid !== uid) return err(403, 'no', 'PERMISSION_DENIED');
        if (method === 'GET') return d ? { status: 200, body: d } : err(404, 'none', 'NOT_FOUND');
        if (method === 'DELETE') { saves.delete(uid); return { status: 200, body: {} }; }
        const over = u.searchParams.get('currentDocument.updateTime'), none = u.searchParams.get('currentDocument.exists') === 'false';
        if (none && d) return err(409, 'exists', 'ALREADY_EXISTS'); if (over && (!d || d.updateTime !== over)) return err(400, 'changed', 'FAILED_PRECONDITION');
        const doc = { fields: JSON.parse(body).fields, updateTime: time() }; saves.set(uid, doc);
        if (C.lose) { C.lose--; return null; } // it arrived, but the answer didn't
        return { status: 200, body: doc };
      }
      return err(404, 'nowhere');
    },
    fetch: async (url, o = {}) => { const r = C.down ? null : C.handle({ method: o.method || 'GET', url, headers: o.headers, body: o.body }); if (!r) throw new TypeError('offline'); return new Response(JSON.stringify(r.body), { status: r.status }); },
  };
  return C;
}
