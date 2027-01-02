// The sea's colours (RUN-11): each leg is drawn in its own palette, leg.palette.
// A "sea" is one palette's painted sprites (a sprite bank) and water patterns.
//
// Painting them all takes too long for one frame on a phone, so the next leg's
// sea is painted ahead a few sprites a frame while the ship is in port
// (`prepare`), and changing is then only a swap (`use`). Anything not painted yet
// is painted when first drawn, so a very quick Cast Off is still right. At most
// two seas are held at once; after a change the old one is freed, also a little a frame.
// No DOM here (the caller passes `make` and `now`), so Node tests it.

// The palette a leg is drawn in.
export const paletteOf = (data, leg) => data.leg.palette[Math.min(Math.max(leg | 0, 1), data.leg.palette.length) - 1];

// Which leg's sea to have ready: in port the next leg's; after a run or on the
// title, the first leg of the next run; at sea, the one being sailed.
// On the Open Sea (OSEA-3) nothing is painted in port: `soon` says the tide is about to turn, and the next one's is wanted.
export function legToPrepare(mode, leg, firstLeg, openSea = false, soon = false) {
  if (mode === 'title' || mode === 'sail' || mode === 'strength' || mode === 'kept' || mode === 'over' || mode === 'shipyard' || mode === 'ships' || mode === 'fittings' || mode === 'island' || mode.startsWith('cave')) return firstLeg;
  if (openSea) return soon ? leg + 1 : leg;
  if (mode === 'port' || mode === 'shop' || mode === 'tavern' || mode === 'tide' || mode === 'wheel' || mode === 'wheelPick' || mode === 'bones' || mode === 'kegs' || mode === 'wager') return leg + 1;
  return leg;
}

const FREE_A_FRAME = 8; // grids given back per call of prepare

// make(name) -> { bank, ... }; jobs: [[grid, flip, white], ...], every canvas a leg can need.
export function createSeas(make, jobs, now) {
  const held = new Map(); // name -> { name, sea, next: the first job not done }
  const hold = name => {
    let h = held.get(name);
    if (!h) { h = { name, sea: make(name), next: 0 }; held.set(name, h); }
    return h;
  };
  const leaving = []; // banks being freed
  const drop = keep => { for (const h of [...held.values()]) if (!keep.includes(h.name)) { leaving.push(h.sea.bank); held.delete(h.name); } };
  let current = '', tail = [];
  return {
    // The player's ship as it is dressed now (ship-sprites.js), painted ahead after everything
    // else. A new hull or paint replaces the old one's pictures in every sea held.
    setShip(list) {
      const from = jobs.length - tail.length, stay = new Set(list.map(j => j[0]));
      for (const h of held.values()) { h.next = Math.min(h.next, from); for (const [rows, , white] of tail) if (!white && !stay.has(rows)) h.sea.bank.forget(rows); }
      jobs.length = from;
      for (const j of list) jobs.push(j);
      tail = list;
    },
    // The sea to draw with. A change frees the others.
    use(name) {
      const h = hold(name);
      if (name !== current) { current = name; drop([name]); }
      return h.sea;
    },
    // Called every frame: free a little of an old sea, then paint `name` ahead for up
    // to budgetMs (at least one sprite). True once all of it is ready.
    prepare(name, budgetMs) {
      if (leaving.length && leaving[0].free(FREE_A_FRAME)) leaving.shift();
      const h = hold(name);
      if (h.next >= jobs.length) return true;
      drop([name, current]);
      const end = now() + budgetMs;
      do { h.sea.bank.get(...jobs[h.next++]); } while (h.next < jobs.length && now() < end);
      return h.next >= jobs.length;
    },
    ready: name => !!held.get(name) && held.get(name).next >= jobs.length,
    get names() { return [...held.keys()]; },
    get current() { return current; },
  };
}
