# Broadside art

Heron's art for Broadside. Art pass 1 was finished on 20 December 2026.

| Where | What | Ships to players? |
|---|---|---|
| `web/art/palettes.js` | the colour slots and the three palettes | yes |
| `web/art/sprites/*.js` | every sprite as text grids (built, not hand-edited) | yes |
| `art/tools/` | the Node scripts that draw the sprites | no |
| `art/review/` | the review page for the owner, with its fonts | no |

## See it

The review page uses ES modules, so it needs a web server. Opening the file directly will not work.

1. From the repo root, run any static server, for example `npx serve .` or `python3 -m http.server`.
2. Open `/art/review/` on the phone or the computer.

The page shows:
- a live sea scene with a style switcher;
- each sprite next to the Lab concept, at the same scale;
- the ship turning through all eight directions;
- every sprite sheet;
- the palettes.

## Sprite format

Each sprite is a plain object:

```js
export const rowboat = {
  w: 24, h: 24,          // size in pixels
  anchor: [12, 18],      // the point that sits on the game position (the waterline)
  fps: 6,                // playback speed
  frames: [ [ '....OOO....', ... ], ... ],   // frames[frame][row], one character per pixel
};
```

- Each character is a palette code (see below). A `.` is a clear pixel.
- **The player ship** has `dirs: 8`, and its frames are `frames[dir][frame]`. The directions run clockwise from east, in screen terms: E, SE, S, SW, W, NW, N, NE. All eight directions are drawn from a 3D model, not mirrored. That keeps the light on the top left in every view, and it is why E and W are not mirror images (the sail is braced to one side).
- **Enemies** face right. Flip them in code to face left.
- **Tiles** have no anchor and are drawn on a 16-pixel grid. The shore pieces `shore0`–`shore15` each carry a `corners` number: the corners of the tile that are land (1 = top-left, 2 = top-right, 4 = bottom-left, 8 = bottom-right). To build an island of any shape, mark land on the corner points of the map grid. Each cell then uses the shore piece that matches its four corners. Clear pixels in a shore piece show the animated deep water drawn under it.
- **The muzzle flash** comes in two sprites: `flash`, pointing east, and `flashDiag`, pointing north-east. Rotating them in quarter turns covers all eight cannon directions. Their anchor is the cannon mouth.
- **The hit flash on a sprite** is not a separate drawing. Draw the same frame with every coloured pixel set to white. The review page does this.

## Palette slots

There are 46 slots. The three palettes (`sunny`, `moonlit`, `dusk`) give one colour per slot, in the same order, so a level can swap the whole look without new drawing. Ramps run from dark to light, and the light comes from the top left.

| # | Code | Slot | # | Code | Slot |
|---|---|---|---|---|---|
| 0 | `O` | ink (outer outline) | 23 | `M` | stone dark |
| 1 | `o` | line (inner dark) | 24 | `n` | stone |
| 2 | `d` | wood darkest | 25 | `N` | stone light |
| 3 | `w` | wood dark | 26 | `x` | gem darkest |
| 4 | `W` | wood | 27 | `X` | gem dark |
| 5 | `h` | wood light | 28 | `j` | gem |
| 6 | `c` | sail shadow | 29 | `J` | gem shine |
| 7 | `s` | sail shade | 30 | `b` | sea deepest |
| 8 | `S` | sail | 31 | `B` | sea deep |
| 9 | `E` | white | 32 | `a` | sea |
| 10 | `r` | enemy red dark | 33 | `A` | shallows |
| 11 | `R` | enemy red | 34 | `L` | foam |
| 12 | `q` | enemy red light | 35 | `t` | wet sand |
| 13 | `y` | gold dark | 36 | `T` | sand |
| 14 | `Y` | gold | 37 | `i` | sand light |
| 15 | `u` | gold light | 38 | `k` | skin shade |
| 16 | `f` | flame orange | 39 | `K` | skin |
| 17 | `F` | flame core | 40 | `p` | player blue dark |
| 18 | `g` | green darkest | 41 | `P` | player blue |
| 19 | `G` | green dark | 42 | `l` | player blue light |
| 20 | `v` | green | 43 | `z` | ghost dark |
| 21 | `V` | green light | 44 | `Z` | ghost |
| 22 | `m` | stone darkest | 45 | `e` | ghost glow |

**Colour rule:** player blue (`p P l`) is used only on the player's ship (flag, sail stripe, rail). Enemy red (`r R q`) is used only on enemies. That keeps the player easy to find in a crowd.

### What changed from the Lab concept's 25 colours

- Every material now has 3 or 4 shades (wood, sails, stone, green, gems, sea, sand), so shapes look round instead of flat.
- There is a separate inner-line colour, lighter than the outline, for edges inside a sprite.
- The player has its own blue, and the enemies have red. Neither side uses the other's colour.
- New ramps cover the ghost glow, skin shade, flame core and a darker sea. The ink is a touch deeper.

## Sizes and frames (pass 1)

| File | Sprite | Size | Frames |
|---|---|---|---|
| `player.js` | `sloop` | 32×32 | 8 directions × 3 (bob and wake) |
| `enemies.js` | `rowboat` | 24×24 | 3 (oars) |
| | `fireShip` | 32×32 | 3 (flames flicker) |
| | `serpent` | 32×32 | 4 (coils roll) |
| | `ghostShip` | 32×32 | 4 (glow fades in and out) |
| | `shark` | 16×16 | 3 (fin and wake) |
| `boss.js` | `fortBarnacle` | 48×48 | 3 (claws and legs) |
| `pickups.js` | `gemSmall` / `gemMedium` / `gemLarge` | 8 / 12 / 16 | 3 each (sparkle) |
| | `doubloon` | 12×12 | 4 (spin) |
| | `cannonball` | 8×8 | 1 |
| `effects.js` | `flash`, `flashDiag` | 16×16 | 3 each |
| | `smoke` | 16×16 | 4 |
| | `splash` | 16×16 | 4 |
| | `hit` | 16×16 | 3 |
| `tiles.js` | `deepWater`, `shallowWater` | 16×16 | 3 each (tileable ripples) |
| | `shore0`–`shore15` | 16×16 | 2 each (surf) |
| | `palm` | 16×16 | 1 |
| | `rocks` | 16×16 | 2 shapes |

All sprites share one pixel scale. The game should draw them at a whole-number scale with smoothing off.

## Adding or changing a sprite

Don't edit `web/art/sprites/*.js` by hand. Those files are built.

1. Draw the sprite in `art/tools/`:
   - Small or hand-drawn sprites are text grids (see `PALM` in `tiles.js` and the gems in `items.js`). Some are built from shapes with the helpers in `pix.js`: masks, `shade()` for top-left bevel shading, `outline()`.
   - The player ship is a flat-shaded polygon model in `sloop2.js`, drawn by `poly3d.js` from any heading.
2. Add one line for it to the list in `art/tools/build.js`, giving its size, anchor, fps and a comment.
3. Run `node art/tools/build.js` from the repo root. It rewrites the files in `web/art/sprites/`.
4. If the sprite should appear on the review page, add it to the sheets list in `art/review/review.js`. Then check the page.

Use only the palette codes. A new colour means a new slot in all three palettes, added at the end so the old indexes don't move.

## Pass 2 would add

- Turning and attack frames for the enemies (they only mirror for now), and a sinking animation drawn for each one.
- 16 directions for the player's ship if steering feels steppy, plus a hand clean-up of the diagonal views.
- Weapon and upgrade icons, the HUD, the level-up cards and the port screens in this style.
- More island pieces (cliffs, docks, a port), whirlpools and the kraken.
- A check on a real phone in sunlight, and tuning the crowd so it never covers the screen.
