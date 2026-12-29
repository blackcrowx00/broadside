// The ports to walk about in (PORT-5 to PORT-11). Skua owns the numbers; Heron fits the maps to the pictures (web/art/port/).
// A map has a character a tile of 16 px, 32 x 16 as the picture: '#' can be walked on, '.' cannot. Places are as on the island
// (web/data/island.js): `at` where you stand, `near` how close, `sign` where the name hangs, `base` and `door` a way in.
// `start` is out of reach of every place, so that the first touch in port can't cast off (PORT-4).
const WAY = { shipwright: { name: 'Shipwright', button: 'Go inside' }, tavern: { name: 'Tavern', button: 'Go inside' }, bottle: { name: 'Bottle', button: 'Fill a bottle' }, castOff: { name: 'Your ship', button: 'Cast Off' } };
const places = o => Object.fromEntries(Object.entries(o).map(([id, p]) => [id, { ...WAY[id], ...p }]));
const none = n => Array(n).fill('.'.repeat(32));
export const ports = {
  deck: ['sunny', 'lantern', 'cove'], // PORT-6: shuffled by the run's seed, one a stop
  retrySec: 2, retryMostSec: 60, // PORT-9
  doorSec: 0.25, enterSec: 0.45, // as on the island (ISLE-6, ISLE-7)
  list: {
    sunny: { map: [...none(11), '.#########..###################.', '.##############################.', '.##############################.', '.#######...####################.', ...none(1)], start: [25.5, 12.3], ship: [26.5, 9.25],
      places: places({ shipwright: { at: [5.3, 11.5], near: 1.5, sign: [3.8, 6.9], base: 10.75, door: 5.3 }, tavern: { at: [8.55, 11.5], near: 1.5, sign: [9.25, 5.9], base: 10.75, door: 8.55 }, bottle: { at: [17.1, 11.7], near: 1.4, sign: [17.1, 8.2] }, castOff: { at: [22.6, 11.5], near: 1.6, sign: [21, 8.8] } }) },
    lantern: { map: [...none(11), '.####..########################.', '.##############################.', '.##############################.', '.###...##########....##########.', ...none(1)], start: [25.5, 12.3], ship: [26.5, 9.25],
      places: places({ shipwright: { at: [11.55, 11.5], near: 1.5, sign: [9.6, 7], base: 10.75, door: 11.55 }, tavern: { at: [2.8, 11.5], near: 1.5, sign: [3.5, 5.9], base: 10.75, door: 2.8 }, bottle: { at: [15.8, 11.7], near: 1.4, sign: [15.8, 8.2] }, castOff: { at: [22.6, 11.5], near: 1.6, sign: [21, 8.8] } }) },
    cove: { map: [...none(11), '.##############################.', '.##############################.', '.##############################.', '.######..#########...##########.', ...none(1)], start: [25.5, 12.3], ship: [26.5, 9.25],
      places: places({ shipwright: { at: [3.9, 11.5], near: 1.5, sign: [3.9, 8], base: 10.75, door: 3.9 }, tavern: { at: [9.5, 11.5], near: 1.5, sign: [10, 7], base: 10.75, door: 9.5 }, bottle: { at: [15.8, 11.7], near: 1.4, sign: [15.8, 8.2] }, castOff: { at: [22.6, 11.5], near: 1.6, sign: [21, 8.8] } }) },
  },
};
