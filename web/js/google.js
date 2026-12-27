// The way to Google and back (ACCT-8). The page is left, so what is needed for the way back is noted on the phone first.
import { readTrip, writeTrip } from './save.js';

const stateOf = url => new URL(url).searchParams.get('state') || '';
const GOOD_FOR_MS = 3600e3; // Google's page can lie open for a while

// `why`: 'in' (sign in) or 'delete'. { url } to go to, or { error }.
export async function leave(storage, cloud, back, why, now = Date.now()) {
  const r = await cloud.googleStart(back);
  if (r.error) return r;
  return writeTrip(storage, { why, session: r.session, state: stateOf(r.url), at: now }) ? { url: r.url } : { error: 'phoneFull' };
}
// The address the game was opened with: null if nobody came back from Google with it; else { why, url, session } or { error }.
// It works once, and only for a trip that began on this phone: a link from someone else signs nobody in.
export function cameBack(storage, href, now = Date.now()) {
  const q = new URL(href).searchParams;
  if (!q.has('state') || !(q.has('code') || q.has('error'))) return null;
  const trip = readTrip(storage);
  if (!trip || !trip.state || trip.state !== q.get('state') || now - trip.at > GOOD_FOR_MS) return { error: 'google' };
  writeTrip(storage, null);
  return q.has('error') ? { error: q.get('error') === 'access_denied' ? 'cancelled' : 'google' } : { why: trip.why, url: href, session: trip.session };
}
