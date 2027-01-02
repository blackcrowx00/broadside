# Broadside art

Heron's art for Broadside. Art pass 1 was finished on 20 December 2026, and art pass 2 (the owner's notes on pass 1) the same day. Art pass 3 (real art for the vertical slice: screens, HUD, icons, weapon sprites, the storm wall and sinking) on 21 December 2026, in 0.1.5.

| Where | What | Ships to players? |
|---|---|---|
| `web/art/palettes.js` | the colour slots and the three palettes | yes |
| `web/art/sprites/*.js` | every sprite as text grids (built, not hand-edited) | yes |
| `art/tools/` | the Node scripts that draw the sprites | no |
| `art/review/` | the review page for the owner, with its fonts, and `shots/` (before and after screenshots) | no |
| `web/styles.css` | the look of every screen and the HUD | yes |

## See it

The review page uses ES modules, so it needs a web server. Opening the file directly will not work.

1. From the repo root, run any static server, for example `npx serve .` or `python3 -m http.server`.
2. Open `/art/review/` on the phone or the computer.

The page shows:
- a live sea scene at the game's pass 2 view, 360 × 165 game pixels, with a style switcher;
- your ship: the hull classes, sail and trim colours, sail patterns and upgrade parts, turning through 16 directions;
- the new enemies, the health pack, the port buoy and the off-screen arrow;
- Fort Barnacle from the concept, pass 1 and pass 2, and other sprites next to the Lab concept;
- every sprite sheet;
- the palettes.

The view is 360 × 165 game pixels (pass 1 was 256 × 128): about a quarter more sea, so every sprite looks smaller on the same phone. Sprite sizes did not shrink; the player's ships grew a little to carry more detail (see the table).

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
- **The player's ships** (`sloop`, `brigantine`, `frigate`) have `dirs: 16`, and their frames are `frames[dir][frame]`. The directions run clockwise from east, in screen terms: E, ESE, SE, SSE, S, ... ENE (direction `d` is `d × 22.5°`). All 16 are drawn from a 3D model, not mirrored or rotated. That keeps the light on the top left in every view, and it is why E and W are not mirror images (the sail is braced to one side). `bob: [0, -1, 0]` is how far the ship rises in each frame (frame 1 bobs up a pixel; the wake stays put).
- **Since LOOK-9 (1.4.22) the people, the cat and the caves' creatures come from `web/art/people.png`**, made by `node art/tools/people.js` from the models in `art/review/sketches/people.js`. Their letter grids in `web/art/sprites/foot.js` stay as the fallback. The small things keep their letter grids and are lit in the game by `web/js/relight.js`. The owner's model sheet is built with `node art/tools/modelsheet.js <folder>`.
- **Since LOOK-10 (1.4.23) blasts, smoke, splashes, seaweed, the whirlpool and the caves' water, rails, spikes and fires come from `web/art/bits.png`**, made by `node art/tools/bits.js`. Their letter grids stay as the fallback. The game gets them through `web/js/sea-art.js`.
- **Since LOOK-11 (1.4.26) treasure, the Floating Market, shots, flashes and the caves' floors, walls and things are on that sheet too**, from `art/tools/things.js`. Rim treasure and the player's shots in `INK`, and the foes' shots in `RIM`: `sprites.js` keeps the one dark and lets the other glow on the later seas.
- **Since LOOK-12 (1.4.27) the menus' pictures and the mast flags come from `web/art/menu.png`**, made by `node art/tools/menu.js` (`ONLY=dice,boss` draws just those, to try something). Each icon is one small model, drawn as large as fits. The letter grids stay as the fallback. The caves' common creatures are in `art/review/sketches/creatures.js` (LOOK-13), the bosses in `art/review/sketches/bosses.js` (LOOK-14); `node art/tools/people.js` draws both.
- **Since LOOK-7 (1.4.17) the ships on the screen come from `web/art/ships.bin`**, made by `node art/tools/shippics.js` from the models in `art/tools/shipmodel.js` and laid out in `web/art/ships.js`. A pixel there is a number whose colour the paint decides. The letter grids described here are the fallback, and the models still take their sizes and rig from `fleet.js`.
- **Upgrade parts** are small patches laid over a ship: `parts[name][dir] = { x, y, rows }` (or `null` when the part can't be seen from that side). Draw the frame, then each chosen part at the frame's top-left + `(x, y + bob[frame])`, in the order of `PART_ORDER`: `plain`, `stripes`, `emblem` (sail patterns: pick at most one; the bare ship has one trim band on its lowest sail), then `armour`, `cannons`, `figurehead`. Any mix works. Drawn this way, a full mix differs from a ship drawn whole with those parts by at most 9 pixels (inner line pixels), which nobody will spot.
- **Sail and trim colours** are code swaps, so no colour is drawn twice. `SAIL_DYES` swaps the sail codes (`c s S E`, used only by sails) and `TRIM_DYES` swaps the trim codes (`p P l`: rail, sail band, stripes, flag). Merge the two maps and swap every pixel of the frame and its parts once, from the original codes. Cache the result per mix.
- **Enemies** face right. Flip them in code to face left. The **pirate sloop** is the exception: it is a ship, with `dirs: 8` (E, SE, ... NE) and `frames[dir][frame]`, never mirrored.
- **The off-screen arrow** (`portArrow`) has `dirs: 16` and 2 frames. Pin it to the screen edge on the line from the ship to the port buoy, and pick the direction nearest that line. It is drawn for every direction, so it is never rotated.
- **Tiles** have no anchor and are drawn on a 16-pixel grid. The shore pieces `shore0`–`shore15` each carry a `corners` number: the corners of the tile that are land (1 = top-left, 2 = top-right, 4 = bottom-left, 8 = bottom-right). To build an island of any shape, mark land on the corner points of the map grid. Each cell then uses the shore piece that matches its four corners. Clear pixels in a shore piece show the animated deep water drawn under it.
- **The muzzle flash** comes in two sprites: `flash`, pointing east, and `flashDiag`, pointing north-east. Rotating them in quarter turns covers all eight cannon directions. Their anchor is the cannon mouth.
- **Smoke** goes on the water layer, under the ships, and is gone in under half a second, so it never hides the player in a crowd.
- **The hit flash on a sprite** is not a separate drawing. Draw the same frame with every coloured pixel set to white. The review page does this.

## Palette slots

There are 57 slots. The three palettes (`sunny`, `moonlit`, `dusk`) give one colour per slot, in the same order, so a level can swap the whole look without new drawing. Ramps run from dark to light, and the light comes from the top left.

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
| | | | 46 | `1` | violet dark (pass 2) |
| | | | 47 | `2` | violet (pass 2) |
| | | | 48 | `3` | violet light (pass 2) |
| | | | 49 | `4` | slate dark (pass 2) |
| | | | 50 | `5` | slate (pass 2) |
| | | | 51 | `6` | slate light (pass 2) |
| | | | 52 | `7` | foe shot rim (Content): ink in sunny, hot red on the dark seas |
| | | | 53 | `8` | tarred hull (Content): line in sunny, lighter on the dark seas |
| | | | 54 | `9` | pirate sloop edge (Content): ink in sunny, dull red on the dark seas |
| | | | 55 | `C` | rope (0.2.7): the sand colour in sunny and dusk, lighter on moonlit |
| | | | 56 | `D` | rope light (0.2.7): the light sand colour in sunny and dusk, lighter on moonlit |

**Colour guidance:** the player's trim starts blue (`p P l`: flag, sail band, rail), which helps find the ship in a crowd. Any other colour can go on any sprite: the pass 1 rule that red was only for enemies is gone (owner, pass 2 review). The pass 2 violet goes on the squid and as a sail and trim colour; the slate goes on the whale and the tuna's back.

### What changed from the Lab concept's 25 colours

- Every material now has 3 or 4 shades (wood, sails, stone, green, gems, sea, sand), so shapes look round instead of flat.
- There is a separate inner-line colour, lighter than the outline, for edges inside a sprite.
- The player has its own blue, and there is a red ramp (in pass 1 red was kept for enemies only; pass 2 dropped that rule).
- New ramps cover the ghost glow, skin shade, flame core and a darker sea. The ink is a touch deeper.

## Sizes and frames (pass 2)

| File | Sprite | Size | Frames |
|---|---|---|---|
| `player.js` | `sloop` | 36×36 | 16 directions × 3 (bob and wake), + 6 parts per direction |
| | `brigantine` | 44×44 | 16 × 3, + parts |
| | `frigate` | 52×52 | 16 × 3, + parts |
| | `schooner` | 44×44 | 16 × 3, + parts |
| | `bombKetch` | 48×48 | 16 × 3, + parts |
| | `junkyardRaft` | 36×36 | 16 × 3, + parts |
| | `turtleShip` | 52×52 | 16 × 3, + parts |
| | `galleon` | 60×60 | 16 × 3, + parts |
| | `flyingDutchman` | 48×48 | 16 × 3, + parts |
| | `mast` (on every ship) | | where a badge's flag flies from, for each direction |
| `flags.js` | `skull`, `patchwork`, `swords`, `cross`, `bars`, `fireball`, `scales`, `crown`, `wisp` | 10×9 | 3 (waving); they fly to the right, mirror for left |
| `player.js` | `PART_ORDER`, `SAIL_DYES`, `TRIM_DYES` | | data for upgrades and colours |
| `enemies.js` | `rowboat` | 24×24 | 3 (oars) |
| | `fireShip` | 32×32 | 3 (flames flicker) |
| | `serpent` | 32×32 | 4 (coils roll) |
| | `ghostShip` | 32×32 | 4 (glow fades in and out) |
| | `shark` | 16×16 | 3 (fin and wake) |
| | `pirateSloop` | 36×36 | 8 directions × 3 |
| | `bountyShip` | 44×44 | 8 directions × 3 |
| | `squid` | 24×24 | 4 (tentacles lash) |
| | `crab` | 20×16 | 4 (scuttle and snip) |
| | `mermaid` | 24×24 | 4 (hair, tail, trident) |
| | `seaHorse` | 16×24 | 4 (bob, fin flutters) |
| | `whale` | 48×32 | 4 (tail up, spout) |
| | `tuna` | 24×16 | 4 (a happy hop); harmless |
| | `moonJelly`, `littleJelly` | 18×20, 10×11 | 4 (the bell pulses); the big one splits into three little ones |
| | `warDrummer` | 24×24 | 4 (sticks up and down) |
| | `bombBarge` | 32×24 | 3 (a lit fuse) |
| | `snapper`, `snapperShut` | 26×18 | 4 (swims), 2 (the shut shell rocks); one anchor |
| | `crabNest` | 30×24 | 4 (a claw snaps, eyes blink); sits on an island |
| | `gull` | 22×16 | 4 (flaps); it steals gems and is drawn over everything afloat |
| `boss.js` | `fortBarnacle` | 56×56 | 4 (idle, claws up, looks right, looks left). `fortBarnacle1` and `fortBarnacle2` are the same crab with its shell cracked, then broken open with fire inside: the later stages of its fight (BOSS-19, 0.4.3) |
| | `ghostAdmiral` | 72×68 | 4 (loop: its edge glows) | bottom middle. The Ghost Admiral (ADM rules, 0.4.4, by Tern in Heron's style): the Ghost Ship's colours, three torn masts, a skull on the main sail. The game draws it see-through while it is faded. `ghostBoat` (24×24, 3 frames) is the raiders' rowboat in the same colours. |
| `pickups.js` | `gemSmall` / `gemMedium` / `gemLarge` | 8 / 12 / 16 | 3 each (sparkle) |
| | `doubloon` | 12×12 | 4 (spin) |
| | `cannonball` | 8×8 | 1 |
| | `healthPack` | 12×12 | 4 (a heart in a bubble; the tuna's drop) |
| | `crate` | 16×14 | 4 (bob: rest, up, rest, low; the foam moves). Flotsam crate, 0.1.8 |
| `port.js` | `portBuoy` | 16×16 | 3 (bob, lamp blinks) |
| | `portArrow` | 15×15 | 16 directions × 2 (the second glows) |
| `effects.js` | `flash`, `flashDiag` | 16×16 | 3 each |
| | `smoke` | 10×10 | 4 (pass 1 was 16×16; the last frame thins out) |
| | `splash` | 16×16 | 4 |
| | `hit` | 16×16 | 3 |
| | `crateOpen` | 20×20 | 5 (flash, boards and splinters fly, foam ring). 0.1.8 |
| `tiles.js` | `deepWater`, `shallowWater` | 16×16 | 3 each (tileable ripples) |
| | `shore0`–`shore15` | 16×16 | 2 each (surf) |
| | `palm` | 16×16 | 1 |
| | `rocks` | 16×16 | 2 shapes |
| | `island24`, `island40` | 56×56, 88×88 | 2 surf frames; the number is the radius that stops ships (TERR-4) |
| | `seaweed` | 13×11 | 2 shapes, 2 sway frames each; `web/js/terrain-art.js` lays out patches, rock piles and islands |

All sprites share one pixel scale. The game should draw them at a whole-number scale with smoothing off.

`player.js` is about 440 KB of text because each class has 48 frames. It is plain text that gzip shrinks to a small fraction (GitHub Pages sends it compressed), and the service worker caches it once.

### Foe id → sprite id (for Tern)

Most foes in `docs/RULES.md` use the same id as their sprite. These don't, so map them on purpose:

| Rules id | Sprite id | Why |
|---|---|---|
| `foes.sloop` (Pirate Sloop) | `pirateSloop` | `sloop` is the player's smallest hull class |
| Bounty Captain (BNTY-2) | `bountyShip` | the brigantine's shape in red sails and gold trim |
| port buoy (STORM-6) | `portBuoy` | |
| off-screen port arrow (STORM-8) | `portArrow` | |

### What pass 2 changed

- **Fort Barnacle** is redrawn as one creature: the hermit crab's shell is the fort, a spiral of stone whorls winding up to a watchtower, with battlements and cannons. The crab looks out of the shell's mouth with its claws in front. Every part is sculpted in one space with one light, one depth test and one outline (`art/tools/sculpt.js`), and barnacles, red coral and weed spread over stone and claws alike. Pass 1's drawing is kept in `art/review/boss-pass1.js` for the before-and-after only.
- **The player's ships**: seven hull classes from one model (`art/tools/fleet.js`), with rigging, a planked deck, hatches, gun ports, a cabin with lit stern windows and a lantern, a flag and a wake. 16 directions, all drawn, with cleaner diagonals (tidier inner lines and outline).
- **Seven new enemies**, sculpted with the same light as the boss: squid, crab, mermaid, sea horse, whale, tuna, and the pirate sloop (the player's model with a black-sailed, tarred, red-trimmed look).
- **Smaller smoke** that fades fast and sits under the ships.

## Adding or changing a sprite

Don't edit `web/art/sprites/*.js` by hand. Those files are built.

1. Draw the sprite in `art/tools/`:
   - Small or hand-drawn sprites are text grids (see `PALM` in `tiles.js` and the gems in `items.js`). Some are built from shapes with the helpers in `pix.js`: masks, `shade()` for top-left bevel shading, `outline()`.
   - The ships are flat-shaded polygon models in `fleet.js` (the classes, looks and upgrade parts), drawn by `poly3d.js` from any heading. The foam and wake come from `ships.js` and `model.js`.
   - The boss and the pass 2 creatures are sculpted from round shapes in `sculpt.js` (`boss.js`, `creatures.js`), so they share one light.
2. Add one line for it to the list in `art/tools/build.js`, giving its size, anchor, fps and a comment.
3. Run `node art/tools/build.js` from the repo root. It rewrites the files in `web/art/sprites/`.
4. If the sprite should appear on the review page, add it to the sheets list in `art/review/review.js`. Then check the page.

Use only the palette codes. A new colour means a new slot in all three palettes, added at the end so the old indexes don't move.

## Art pass 3 (0.1.5): the slice

**Screens and HUD** (`web/styles.css`; the HTML hooks are in `web/index.html`). Parchment cards in a wooden frame with hard pixel-style edges and drop shadows, all in Sunny palette colours. Buttons are parchment with a pressed-in lower edge (gold for the main one) and sink 2 px when tapped. Card tags are coloured by kind: red weapon, blue crew, violet evolution, green supplies (Patch Hull, Gold Pouch). The HUD: a life ring and hull bar, a gem and XP bar (pink, like the XP gems) with a gold level badge, then chips for the leg (slate in a storm), an hourglass timer, gold and foes sunk. The Storm Front banner is slate with a storm cloud; Fort Barnacle's is red with its claw, and sits below the boss bar. The results put the run on a parchment card beside the damage table, with each weapon's icon, and a chest (Victory) or a skull (sunk) by the title. The players' screens keep the phone's own font (changing it is the owner's call).

**Icons** (`icons.js`, from `art/tools/icons.js`): 16 × 16 for the 4 weapons, 2 evolutions, 8 crew (the Salvager's grappling hook since 0.1.8), Patch Hull, Gold Pouch, the port buttons (Shipwright, Tavern, Cast Off) and the banners (storm, boss); 10 × 10 for the HUD (hull, XP, clock, gold, sunk); 24 × 24 for the open chest. One frame each, no anchor. `web/js/icons.js` paints them into small canvases at a whole number of device pixels per art pixel (`data-scale` sets the CSS size); `iconFor(card)` picks the icon for a card, offer or chest reward (the weapon or crew id, the evolution's id, `patchHull`, `goldPouch`).

**World sprites** (from `art/tools/arms.js`):

| File | Sprite | Size | Frames |
|---|---|---|---|
| `weapons.js` | `powderKeg` | 12×13 | 4: two afloat, two armed (fuse sparks, band glows) |
| | `parrot` | 18×12 | 4 wing beats; faces right, the game mirrors it (parrots fly clockwise) |
| | `mortarShell` | 7×7 | 2 (fuse) |
| | `kegBlast26`, `kegBlast34` | 55, 71 | 5: flash, fireball, smoke ring and splinters, fading smoke. `r` is the radius it was drawn for; the game picks the nearest |
| | `shellBlast26`, `shellBlast34` | 55, 71 | 5: white flash, a ring of sea thrown up |
| | `bossShot` | 10×10 | 3 (a red-hot stone, no outline: it glows) |
| | `foeBall` | 7×7 | 1 (the pirate sloop's tarred ball with a red glint) |
| `pickups.js` | `chest` | 16×12 | 4 (bob, a glint over the lid) |
| `effects.js` | `stormCloud` | 32×32 tile | 3 (rain); drawn at part strength behind the wall line |
| | `stormPuff` | 16×16 | 3 billows, laid along the wall line |
| | `lightning` | 10×26 | 2 (strike, afterglow) |
| `sinking.js` | one per foe (same names as `enemies.js`) | as the foe | 6: tips, darkens, slides under, foam ring and bubbles. Built from the foe's first frame, so a redrawn foe gets a new one on rebuild |

The game tells a mortar blast from a keg blast by where it lands (a shell's target), and Fort Barnacle's shots from the sloops' by their radius (`boss.shotRadiusPx`). Sinking foes face the side they were chasing from. Draw time with 300 foes stayed near 60 fps in `npm run check:browser`.

**Flotsam crate and Salvager (0.1.8, from `art/tools/flotsam.js` and `art/tools/icons.js`).** The crate is a pale, sun-bleached crate of ship's stores with a cross brace on a darker recessed front and a strand of weed over its lid, bobbing in moving foam. It is kept apart from the other things afloat: square and pale, where the treasure chest is wide, dark and banded in gold, and the health pack is a round bubble with a heart. `crateOpen` plays where a crate breaks open (the `CRATE_OPEN` event): a pale flash, then boards and splinters fly out and fall into a ring of foam. Its anchor sits on the crate's spot, so the flash is over the crate and the foam on its waterline. The Salvager's icon is a four-pronged grappling hook on a rope (a grapnel, not an anchor: no stock, thin hooks), replacing the borrowed Patch Hull icon. In `web/js/`: `render.js` draws crates with `drawPool` and adds the `crateOpen` effect; `icons.js` drops the stand-in.

To see the screens, run `node art/tools/shots.js art/review/shots after-` (iPhone 15 sideways, notch insets emulated). Add `heal` after the prefix for just the crate and Salvager shots.

## Content phase art (drawn 22 December 2026)

In play: the brigantine and frigate, the upgrade parts and the sail and trim colours (since 0.2.8; `web/js/ship-sprites.js` draws them), the first five Shipyard icons (since 0.2.3; three more in 0.4.8), the moonlit and dusk seas (since 0.2.4), the four crew icons, the Swivel Gun, Grapeshot, Chain Shot and the `slowed` marker (since 0.2.5), the harpoon and rope, the boarders, the flares and their patches (since 0.2.6), and everything for the seven evolutions (since 0.2.7). All of it is now in play.

Drawn by `art/tools/icons-content.js` and `art/tools/arms-content.js`, built into the existing sprite files, so `web/sw.js` needs no new entries. The review page's Content section (`art/review/content.js`) plays all of it on the three seas; its `scene()` and `layRope()` are working examples. `node art/tools/shots-content.js` retakes `art/review/shots/content-*.png`.

**Icons** (`icons.js`, 16 × 16, the ids in `docs/RULES.md`):
- weapons `swivelGun`, `grapeshot`, `chainShot`, `harpoonLine`, `boardingCrew`, `signalFlares`;
- crew `spyglass`, `ironFigurehead`, `quartermaster`, `shipsCat`;
- evolutions `stormParrot`, `tideTakerLine`, `mastBreaker`, `ramBattery`, `boardingParty`, `scrapStorm`, `starfall`;
- Shipyard `hullPlanks`, `gunCrew`, `sailCloth`, `longGlass`, `spareCharts`.

**World sprites.** "Centre" anchors are the middle of the sprite. One-shots play once and stop.

| File | Sprite | Size | Frames, fps | Anchor and use |
|---|---|---|---|---|
| `weapons.js` | `swivelBall` | 4×4 | 1 | centre. No outline, so balls 5 px apart don't join up |
| | `grapePellet` | 5×5 | 2, 12 | centre. Grapeshot and Scrap Storm |
| | `chain8`, `chain12` | 19, 27 | 8, 24 (loop) | centre; `r` is the shot radius. `chain12` is Mast Breaker's: don't scale `chain8` |
| | `harpoon` | 17×17 | 16 directions × 1 | centre. `eye[direction]` = where the rope ties on, from the anchor |
| | `rope` | 3×3 | 3 stamps, not animation | centre. See below |
| | `boarder` | 14×13 | 4, 8 (loop) | his feet; faces right, mirror for left |
| | `boarderLeap` | 14×13 | 2 | his feet. Frame 0 for the first half of the leap, 1 for the second |
| | `flare` | 9×9 | 3, 14 (loop) | centre |
| | `flarePatch18`, `flarePatch22` | 39, 47 | 4, 8 (loop) | centre; `r` is the patch radius |
| | `flarePatchOut18`, `flarePatchOut22` | 39, 47 | 3, 8 (one-shot) | the same patch burning out |
| | `starBlast18`, `starBlast22` | 39, 47 | 5, 16 (one-shot) | centre. Starfall's landing. Starfall is always at level 8 stats, so 22 is the one to use |
| | `whipBlast28` | 59 | 6, 18 (one-shot) | centre, on the dragged foe's place |
| `effects.js` | `stormBolt` | 21×60 | 4, 14 (one-shot) | the foot of the bolt, on the foe struck |
| | `slowed` | 7×9 | 2, 3 (loop) | bottom middle |
| | `stopped` | 10×11 | 2, 3 (loop) | bottom middle |
| | `dazed` | 44×18 | 4 (loop) | bottom middle. Three stars circling over Fort Barnacle while it is dazed (BOSS-14, 0.4.3, by Tern in Heron's style). |

**Layers.** Burning patches go on the water layer, right after the sea and under gems and foes: they are mostly clear, but they would hide a foe if drawn over it. Boarders go over their foe. Ropes, harpoons, shots and flares go over foes; blasts, the bolt and the markers go last.

**The harpoon and its rope.** Pick the direction with `dirIndex(angle, 16)` from the ship to the foe. Put the harpoon's anchor on the foe, about 8 px above its waterline. The rope runs from the ship to the harpoon's position + `eye[direction]`:
1. Take `n = ceil(max(|dx|, |dy|) / 2)` steps, so one stamp every 2 px along the longer side.
2. First pass: draw `rope.frames[0]` (the dark edge) at every step.
3. Second pass: draw `rope.frames[1 + (k >> 1) % 2]` at step `k` (light and mid strands in turn).
4. For slack, add `4 * sag * u * (1 - u)` to y, with `u = k / n`. Use a sag of about 7 while it flies out and 0 (tight) during the drag.

The hit is instant in the rules, so the flight out is drawing only; keep it under about 0.1 s or skip it.

**A burning patch.** Pick the drawing whose `r` is nearest `patchPx` and play it while it burns. When it ends, play `flarePatchOut` once at the same spot (it does no damage, and lasts 0.4 s). Start each patch at a different point in its loop so a spiral of them doesn't flicker as one. The flare in flight follows an arc like a mortar shell, about 30 px high.

**Markers.** Draw at `(foe.x, foe.y - sprite.anchor[1] - 1)`, so it sits just over the foe's drawing. Slowed foes get `slowed`; a foe held by Mast Breaker (`slowPct` 100) gets `stopped` instead, never both. Freeze a stopped foe's animation too, if it is easy.

### The dark seas

Every foe, shot and pickup was checked on moonlit and dusk against the deep water. Sunny is unchanged: every sprite from before this pass paints the same pixels there. What was hard to see, and the fix:

- **Pirate sloop** (black on near-black): its outer outline now uses slot `9` and its tarred planks slot `8`.
- **Its cannonball** (the worst: a dark ball nobody could dodge): its outline uses slot `7`, a hot red ring.
- **Your cannonballs, the mortar shell and other iron:** the stone ramp (`m M n N`) is lighter on both, and lighter again on moonlit since 0.2.4 (your cannonball was still the faintest thing there; sharks and keg blasts gain a little too).
- **Crab and other reds:** `r R` are lighter on both.
- **Wooden hulls:** `d w W h` lighter on moonlit, `d` on dusk. **Whale:** `4 5` lighter on dusk. **Crate and rope:** `T i` lighter on moonlit.

- **The harpoon's rope** (and the rope in `whipBlast28`): its own slots `C` and `D`, lighter on moonlit since 0.2.7, where it was faint. The crate, chest and sand keep `T i`.

Gems, coins, health packs, the boss's shots and the other foes already read well. The water colours did not change.

## Still to come

- Turning and attack frames for the enemies (they mirror for now). Sinking is done (pass 3).
- The tavern's icons and wheel redrawn (Tern's plain set is in since 0.2.1), and a pixel game font if the owner wants one.
- Ship and upgrade art matched to the upgrade rules once Skua and the owner settle how upgrades work (the parts and colour swaps already cover either way: buy a part, or level it up).
- A longer wake trail drawn by the game behind the ship (the sprite's own wake is short, to keep the frames small).
- More island pieces (cliffs, docks, the port itself), whirlpools and the kraken.
- A check on a real phone in sunlight, and tuning the crowd so it never covers the screen.

## Pass 2's list (kept for the record)


- Turning and attack frames for the enemies (they mirror for now), and a sinking animation drawn for each one.
- Ship and upgrade art matched to the upgrade rules once Skua and the owner settle how upgrades work (the parts and colour swaps already cover either way: buy a part, or level it up).
- A longer wake trail drawn by the game behind the ship (the sprite's own wake is short, to keep the frames small).
- Weapon and upgrade icons, the HUD, the level-up cards, and the port and tavern screens in this style.
- More island pieces (cliffs, docks, the port itself), whirlpools and the kraken.
- A check on a real phone in sunlight, and tuning the crowd so it never covers the screen.

## The ports to walk about in

`node art/tools/ports.js` draws the three ports and the ships at their docks (under a minute; add `sunny`, `lantern`, `cove` or `ships` to draw only those). The scenes grew from the owner's three sketches (`art/review/sketches/port.js`, kept as picked; the tool borrows its brushes).

- **Scenes** (512 × 256, `web/art/port/`): `<id>-ground.png` is everything but the ship and the walkers. `<id>-moves.png` holds 4 frames, 2 across, with only the pixels that differ from the ground, so frame 1 is empty. `<id>-things.png` holds what walkers go behind, and the two doors (4 frames, shut to open, with enough wall around them to hide whoever walks in). `web/art/port.js` says where each piece lies and goes, and the `tint` for the ship and the walkers.
- **The same in all three:** the ship's anchor is at y 148 (x 424; in the cove 368, the middle of the cave's mouth; the tool takes it from `ship` in `web/data/ports.js`), the quay's far edge at y 166 (its dark lip at 162, where the water ends) and the front walls at y 172; walking starts at y 176. The maps are in `web/data/ports.js`. Move something that stands on the walkway, and its blocked tiles must move too.
- **Nothing goes missing without a word:** the tool counts the people and things it lays out in each port into `art/tools/ports-laid.json`, with a fingerprint of the pictures they are in. A test holds the list of what there should be (`LAID` in `tests/unit/ports.test.js`): add or take away something on purpose, and change that list with it.
- **Ships** (`art/tools/portships.js` → `web/art/portships.js` and `.bin`): the models and colour numbers of the ships at sea, 2.9 times as large, one direction, sails drawn halfway up so that paint, patterns and emblems still show. Gangway and mooring ropes are part of each ship, so every hull meets the same quay. Since 1.4.41 each has a waterline (`lineOf`, `waterOf`): the hull's dark edge is left out where it meets the water, and foam, a dark reflection and ripples lie there, 4 frames, in the see-through water numbers of the ships at sea. What stands on the quay's edge where a ship lies is a thing (`st.put`), not part of the ground, or the ship would cover it. Draw the ships at sea first (`shippics.js`) if colours change: the tool stops if the numbers differ.

## The page to pick sounds, a port scene and a font from

`node art/tools/picks.js <folder>` builds it from `art/review/picks.html`, `art/review/sketches/sounds.js`, `before.js` beside it (what the page calls A: the sounds and tunes of 1.4.34) and `art/review/sketches/port.js`, with screenshots of the real game. The fonts and their licenses are in `art/review/fonts/options/`.
