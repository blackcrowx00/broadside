// The art for walking about (LOOK-9): the letter-grid sprites of web/art/sprites/foot.js, with the people, the cat and the
// cave's creatures from the sheet web/art/people.png in their place once it is in. Without it the older drawings stay.
import * as GRIDS from '../art/sprites/foot.js';
import { PEOPLE_PICS, PEOPLE_SHEET } from '../art/people.js';
import { fetchSheet } from './foe-pics.js';

export const FOOT = { ...GRIDS };
export const usePeople = pics => { if (pics) Object.assign(FOOT, pics); return !!pics; };
export const loadPeoplePics = async () => usePeople(await fetchSheet('people.png', PEOPLE_SHEET, PEOPLE_PICS));

// The pirate's picture for the way he faces: [sprite, flipped]. `who`: the captain chosen (CAPN-2); Captain Pip is the pirate.
export function pirateLook(face, who = '') {
  const c = Math.cos(face), s = Math.sin(face), as = part => FOOT[`${who}${part}`] || FOOT[`pirate${part}`];
  return Math.abs(c) >= Math.abs(s) * 0.9 ? [as('East'), c < 0] : [as(s < 0 ? 'North' : 'South'), false];
}
export const lyingFlat = who => FOOT[`${who}Flat`] || FOOT.pirateFlat;
// A captain's portrait, or null for any other icon (and without the sheet).
export const faceOf = id => FOOT[`face${id === 'pip' ? 'Pirate' : id.charAt(0).toUpperCase() + id.slice(1)}`] || null;
