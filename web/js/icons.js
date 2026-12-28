// Heron's UI icons (web/art/sprites/icons.js) on the HTML screens and the HUD.
// Each icon is a small <canvas> painted once per icon at a whole number of
// device pixels per art pixel (crisp, no smoothing); CSS sizes it to
// art pixels × data-scale. Drawing only.
import * as ICONS from '../art/sprites/icons.js';
import { LEGEND, PALETTES } from '../art/palettes.js';
import { createSpriteBank } from './sprites.js';
import { isRelit } from './relight.js';
import { faceOf } from './foot-art.js';

const COLORS = PALETTES.sunny.colors;

// Stand-in icons until Heron draws one (an id with its own icon always wins).
const PLACEHOLDER = { hullPlanks: 'patchHull', gunCrew: 'masterGunner', sailCloth: 'sailmaker', longGlass: 'lookout', spareCharts: 'luckyDoubloon',
  widowsPowder: 'powderKegs', bloodySails: 'sailmaker', misersPurse: 'goldPouch', crackedGlass: 'hudClock', sirensLantern: 'signalFlares', lastPlank: 'carpenter' };

// Which icon goes with a card, a shop offer or a chest reward.
export function iconFor(item) {
  if (!item) return '';
  if (item.kind === 'patchHull' || item.kind === 'goldPouch') return item.kind;
  if (item.kind === 'gold') return 'goldPouch';
  if (item.kind === 'evolution') return item.becomes;
  if (item.kind === 'upgrade') return iconFor(item.item);
  const id = item.id || '';
  return ICONS[id] || !PLACEHOLDER[id] ? id : PLACEHOLDER[id];
}
// A kind for the card's colours: weapon, crew, evolution or supplies.
export function kindOf(item) {
  if (!item) return '';
  if (item.kind === 'upgrade') return kindOf(item.item);
  if (item.kind === 'newWeapon' || item.kind === 'weaponLevel') return 'weapon';
  if (item.kind === 'newCrew' || item.kind === 'crewLevel') return 'crew';
  if (item.kind === 'evolution') return 'evolution';
  if (item.kind === 'cursed') return 'cursed';
  return 'supplies';
}

// RAR-8: the tier's word in a card's corner, with its shape (styles.css).
export function setTier(card, item, word) {
  let el = card.querySelector('.tier');
  if (!el) { el = document.createElement('em'); el.className = 'tier'; card.append(el); }
  el.textContent = word; el.hidden = !word;
  card.dataset.tier = !word ? '' : item.kind === 'cursed' ? 'cursed' : String(item.tier || 0);
}

// Paint `name` into the canvas `c` (or clear it if there is no such icon).
export function setIcon(c, name, sprite = faceOf(name || '') || ICONS[name]) {
  if (!c || c.dataset.shown === name) return;
  c.dataset.shown = name;
  const spr = sprite;
  c.hidden = !spr;
  if (!spr) return;
  const scale = Number(c.dataset.scale || 2);
  const k = Math.max(1, Math.round(scale * (devicePixelRatio || 1)));
  c.width = spr.w * k; c.height = spr.h * k;
  c.style.width = `${spr.w * scale}px`; c.style.height = `${spr.h * scale}px`;
  const g = c.getContext('2d');
  const rows = spr.dirs ? spr.frames[0][0] : spr.frames[0]; // a ship drawn in several directions: the first
  if (rows.data || isRelit(rows)) { // a picture (LOOK-6), or a small thing in the new light (LOOK-9)
    const p = createSpriteBank('sunny').get(rows); g.imageSmoothingEnabled = false; g.drawImage(p, 0, 0, c.width, c.height); p.width = p.height = 0; return;
  }
  for (let y = 0; y < spr.h; y++) for (let x = 0; x < spr.w; x++) {
    const ch = rows[y][x];
    if (ch === '.') continue;
    g.fillStyle = COLORS[LEGEND[ch]];
    g.fillRect(x * k, y * k, k, k);
  }
}

// Paint every <canvas data-icon="..."> under `root`.
export function paintIcons(root = document) {
  for (const c of root.querySelectorAll('canvas[data-icon]')) setIcon(c, c.dataset.icon);
}
