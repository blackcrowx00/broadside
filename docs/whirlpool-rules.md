# The whirlpool (rules draft, not built yet)

Skua and Corvin, 2026-12-22, from the owner's idea. When it is built, these rules move into `docs/RULES.md` with one test per ID.

**In one line:** once a leg a whirlpool opens at a random time and place. Sail in and you fight one boss alone. Win and you get everything it swallowed, plus the boss's loot. Lose and you are thrown back out, alive, with nothing.

**What the owner said:** a random boss per level; you fall in and go to a new part of the map; only the boss is there; a win gives all the diamonds and everything sucked up, and the boss drops loot and upgrades too; if you don't win you don't die, you go back with nothing. Everything else is our starting choice, for the owner to change: every number, every Kraken rule, and the details of how it works. The ones most worth the owner's eye are marked (pick).

**Needs first:** the boss arena and the attacks that show on the water before they land (0.4.2 in `docs/ROADMAP.md`). The whirlpool uses the same arena and attack system, so neither is built twice.

## On the sea

- **WHIRL-1** One whirlpool opens on each leg, at a time drawn between `whirl.fromSec` (60) and `whirl.toSec` (180) on the leg timer. (pick)
- **WHIRL-2** It opens `whirl.distPx` (140) from the ship in a drawn direction, moved clear of rocks and islands as in TERR-6. It doesn't move. A message and an edge arrow (as for the Port Buoy, STORM-8) show where it is.
- **WHIRL-3** It stays open `whirl.openSec` (30) play seconds, or until the ship falls in. If the Storm Front or the last boss arrives first, it closes then. (pick)
- **WHIRL-4** Gems, coins, health packs, crates and chests within `whirl.pullPx` (120) of its middle are drawn in and swallowed. It keeps each one: this is the **hoard**. A chest it pulls does not drift to the ship (CHEST-5).
- **WHIRL-5** Foes within `whirl.pullPx` are drawn in too. A foe that reaches the middle is swallowed: it is gone, and everything it would have dropped had it been sunk joins the hoard. (pick)
  - That includes a tuna's health pack (FOE-16) and all the gems a Thieving Gull carries (FOE-19). A swallowed Moon Jelly doesn't split (FOE-20).
  - Diving Mermaids and faded Ghost Ships are pulled and swallowed like any other.
  - A swallowed foe is not a sunk foe: it doesn't count in foes sunk and gives the Salvager nothing (CREW-5).
  - Elites are pulled but never swallowed.
- **WHIRL-6** The ship is drawn in from `whirl.pullPx` inward, from nothing at the edge up to `whirl.shipPullPxPerSec` (30) at the middle. Inside `whirl.pullPx`, foes can't push the ship (as in STORM-7). A data check keeps the pull below the slowest hull's speed in seaweed (70 × 60% = 42), so a steered ship can always sail out.
- **WHIRL-7** The ship falls in when its middle is within `whirl.mouthPx` (18) of the whirlpool's middle.
- **WHIRL-8** If it closes with nobody inside, the hoard bobs back up around where it was. The gem and coin limits hold (XP-3). Crates come back only while fewer than the most HEAL-4 allows are on the sea; any others come back as health packs. Nothing is lost by staying away. (pick)

## In the arena

- **WHIRL-9** Falling in stops the sea: the leg timer (an exception to RUN-3), foes, shots and loot out there wait exactly as they were. The ship and one boss are alone in the round arena, with no waves. Minions come only from a boss's own attack.
- **WHIRL-10** The boss is drawn from the bosses whose `firstLeg` allows this leg, never one already met this run while another is left. The first build has one, the Kraken.
- **WHIRL-11** Boss hit points are `whirl.bossHp` by leg (1200, 4000, 7000), final numbers that `leg.hpMult` (RUN-4) doesn't touch. First guesses, aimed at a 30 to 60 second fight; bot runs set the real ones. (Fort Barnacle has 9000.)
- **WHIRL-12** The arena lasts `whirl.fightSec` (75) play seconds at most (pickers and reveals don't count), with the time left on screen. When it runs out, the fight is lost. (The owner said yes to 75, to be looked at again after playing. Without a limit, a weak ship could be stuck there for ever.)
- **WHIRL-13** Weapons and crew work as usual, except that nothing repairs the hull in the arena, so a whirlpool is not a free repair stop. Minions drop nothing, so a lost fight really gives nothing. (pick)

## Winning, losing and going back

- **WHIRL-14** **Win:** the boss sinks. This does not win the run: RUN-5 and BOSS-1 to BOSS-7 are for the last boss only. The ship gets the whole hoard at once (a crate in it counts as opened, HEAL-5), `whirl.bossGems` (5) large gems, `whirl.bossGold` (30) gold and `whirl.bossChests` (1) chest. Chests follow the usual rules, so they can evolve a weapon from leg 2 (EVO-2). If the boss and the ship reach 0 on the same tick, it is a win.
- **WHIRL-15** **Lose:** hull reaches 0 in the arena, or time runs out. The run does not end (an exception to RUN-6). The hoard is gone, and the boss gives nothing.
- **WHIRL-16** Either way, the ship comes back up where it fell in, with the hull it had when it fell in. After a win, repairs from the loot (the hoard, the chest and any level-up) are added to that. So a loss costs only the hoard, and a win never leaves you worse off. (pick)
- **WHIRL-17** Coming back up, the whirlpool is gone, foes within `whirl.clearPx` (80) are pushed out to that distance, and nothing can hurt the ship for `whirl.safeSec` (2). Then the sea carries on.
- **WHIRL-18** Quit run in the arena ends the run as usual (RUN-7).
- **WHIRL-19** Time, place and boss come from their own random stream, **whirl**, made like the others (DET-3), so adding whirlpools doesn't change what the other streams give (DET-4).

## The first boss: the Kraken

From Maggie's page: arms rise around you, each with a shadow first; sink the arms to bring up the head.

- **KRAK-1** The head stays under and can't be hurt while arms are up. Arms rise in sets of 3, 4 and 5 by leg and can be hit the whole time they are up. Each set's hit points, shared evenly between its arms, are 15% of `whirl.bossHp`. They are extra: sinking arms takes nothing off the head, whose hit points are `whirl.bossHp`.
- **KRAK-2** **Slam:** a long shadow shows for 1 second, then the arm comes down along it. The arm then lies still for 1.5 seconds, which is the safe time to sail close.
- **KRAK-3** **Sweep** (from leg 2): an arc lights up for 1.2 seconds, then an arm swings through it.
- **KRAK-4** When a set is sunk the head comes up for 8 seconds and takes damage. Then the next set rises. The Kraken is sunk when the head's hit points are gone.
- **KRAK-5** **Ink** (leg 3): while the head is up it spits 3 dark patches that slow the ship like seaweed (TERR-3).

## Later bosses for the whirlpool

From the owner: Poseidon, Leviathan, Davy Jones, a skeleton ship with minions, a giant mermaid, a giant squid, a bigger sea serpent. The Ghost Admiral already planned is close to Davy Jones; the pick is to make them one boss. Each gets its own rules when its turn comes.

## Building it

1. Tern: the whirlpool on the sea, the hoard, falling in and coming back (WHIRL-1 to WHIRL-19), after the 0.4.2 arena.
2. Heron: the whirlpool, the Kraken's head and arms, their shadows.
3. Tern: the Kraken (KRAK-1 to KRAK-5). The bot learns to go in when its hull is above half.
4. Petrel: how often whirlpools are won on each leg (target: about 40% to 60% for the bot), whole-run wins with and without them, 0 stuck runs, and whether 5 large gems (125 XP) on leg 1 is too many levels at once.
