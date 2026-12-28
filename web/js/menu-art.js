// The menus' pictures and the mast flags in the new look (LOOK-12), from the sheet web/art/menu.png; without it the older
// letter grids stay. An icon's new picture is twice as fine as the older one and fills the same place (`fine` in icons.js).
import * as FLAGS from '../art/sprites/flags.js';
import * as ICONS from '../art/sprites/icons.js';
import { FLAG_PICS, ICON_PICS, MENU_SHEET, RELIC_PICS } from '../art/menu.js';
import { fetchSheet } from './foe-pics.js';

export const FLAG_ART = { ...FLAGS }, RELIC_ART = Object.fromEntries(Object.keys(RELIC_PICS).map(k => [k, ICONS[k]])), FINE = {};
const TABLE = Object.fromEntries([['icon', ICON_PICS], ['small', RELIC_PICS], ['flag', FLAG_PICS]].flatMap(([kind, set]) => Object.entries(set).map(([k, s]) => [`${kind}:${k}`, s])));
export function useMenu(pics) {
  if (pics) for (const k in pics) { const [kind, id] = k.split(':'); ({ icon: FINE, small: RELIC_ART, flag: FLAG_ART })[kind][id] = pics[k]; }
  return !!pics;
}
export const loadMenuPics = async () => useMenu(await fetchSheet('menu.png', MENU_SHEET, TABLE));
export { TABLE as MENU_TABLE };
