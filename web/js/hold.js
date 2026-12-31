// SAFE-1: an update waits for the run in progress. While one is on, this names the version it is sailed in, and the
// service worker (web/sw.js) goes on opening that version until the run is over. Without a cache nothing is held.
const HOLD = 'hold-broadside', OURS = 'broadside-';
const parts = v => v.split('.').map(n => Number(n) || 0);
export function isNewer(a, b) { const p = parts(a), q = parts(b), k = [0, 1, 2].find(i => (p[i] || 0) !== (q[i] || 0)); return k != null && (p[k] || 0) > (q[k] || 0); }

export function createHold(caches, version) {
  let last = Promise.resolve(), own = 0;
  return {
    // One after another, so a run that ends as soon as it began is never left held.
    set(want) {
      if (!caches) return last;
      last = last.then(async () => { const c = await caches.open(HOLD); if (want) await c.put('./held', new Response(version)); else await c.delete('./held'); }).catch(() => {});
      return last;
    },
    // The game has started, so the held version works: the service worker's count of openings begins again.
    // SAFE-10: and it says which version it is, as the service worker can't know that of a page that came from the internet.
    started() { if (caches) last = last.then(async () => { const c = await caches.open(HOLD); await c.put('./page', new Response(OURS + version)); await c.delete('./tries'); }).catch(() => {}); return last; },
    // SAFE-10: a newer version that is still on its way, or was broken off: { v, share }, or null. `share` is how much of it is
    // here, measured in files against this version's own.
    async coming() {
      try {
        const names = (await caches.keys()).filter(k => k.startsWith(OURS)), size = async k => (await (await caches.open(k)).keys()).length;
        let best = '';
        for (const k of names) { const v = k.slice(OURS.length); if (isNewer(v, best || version)) best = v; }
        if (!best || await caches.match('./version.js', { cacheName: OURS + best })) return null;
        if (!own && names.includes(OURS + version)) own = await size(OURS + version); // counted once
        return { v: best, share: own ? Math.min(1, await size(OURS + best) / own) : 0 };
      } catch { return null; }
    },
    // The newest version that has arrived whole and is newer than this one, or ''. SAFE-9: and that the next opening would
    // give: after the site went back to a lower number (`./back`, web/sw.js), a higher one that is still here never comes.
    async waiting() {
      try {
        const r = await caches.match('./back', { cacheName: HOLD }), back = r ? await r.text() : ''; let best = '';
        for (const k of await caches.keys()) if (k.startsWith(OURS)) { const v = k.slice(OURS.length); if (isNewer(v, best || version) && !(back && isNewer(v, back)) && await caches.match('./version.js', { cacheName: k })) best = v; }
        return best;
      } catch { return ''; }
    },
  };
}
