// The progress code (CODE rules): the whole save as text that can be copied from one place and
// pasted in another, such as from the browser to the Home Screen game, which keeps a save of its own.
//   BROADSIDE1.<the save's JSON in base64>.<a checksum, so a code with a piece missing is noticed>
// Pure, so Node tests it. Reading and writing the phone's save is save.js's work.
const HEAD = 'BROADSIDE1';

function checksum(text) { // FNV-1a, 32 bits
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function toCode(save) {
  let bin = '';
  for (const b of new TextEncoder().encode(JSON.stringify(save))) bin += String.fromCharCode(b);
  const body = btoa(bin);
  return `${HEAD}.${body}.${checksum(body)}`;
}

// { raw } or { error }: 'empty', 'notCode' (something else), 'broken' (a piece missing or changed), 'newer' (from a later game).
// Spaces and line breaks don't matter: a message can add them.
export function fromCode(text, data) {
  const t = String(text ?? '').replace(/\s+/g, '');
  if (!t) return { error: 'empty' };
  const [head, body, sum, ...more] = t.split('.');
  if (head !== HEAD) return { error: 'notCode' };
  if (!body || more.length || checksum(body) !== sum) return { error: 'broken' };
  let raw;
  try { raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(body), c => c.charCodeAt(0)))); } catch { return { error: 'broken' }; }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { error: 'broken' };
  if (raw.version > data.save.version) return { error: 'newer' };
  return { raw };
}

export const CODE_WORDS = {
  empty: '',
  notCode: 'That isn\'t a Broadside code. Copy it again with "Copy my code".',
  broken: 'Part of that code is missing. Copy it again with "Copy my code".',
  newer: 'That code is from a newer Broadside. Close this game, open it again, and try once more.',
  notSaved: 'This phone couldn\'t save it, so nothing has changed.',
};
