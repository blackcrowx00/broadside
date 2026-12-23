# The Ghost Admiral (rules draft, not built yet)

Skua and Corvin, 2026-12-23. The second whirlpool boss. The owner ticked it on the ideas page: "a giant Ghost Ship that fades out, then comes back with ghost boats". It moves into `docs/RULES.md` when it is built, and every number is a starting value for bot runs to settle.

It uses the whirlpool as it is: the round arena, 75 seconds, the hoard, and nothing lost but the hoard if you lose (WHIRL-9 to WHIRL-18).

- **ADM-1** It can be drawn from leg 2 on. WHIRL-10 never repeats a boss while another is left, so leg 1 is the Kraken, leg 2 the Ghost Admiral, and leg 3 either one.
- **ADM-2** **Fade:** it is solid for 9 seconds, then fades for 2. Faded, it can't be hit and hurts nobody. A pale ring on the water shows for the last second where it will come back, never closer to the ship than 60 px.
- **ADM-3** While solid it sails slowly round the arena, side on to the ship, and makes one strike at a time. Its strikes take turns. Touching it hurts once, as with any boss.
- **ADM-4** **Broadside:** three lanes side by side light up for 1.2 seconds from its guns through the ship to the ring, with a ship's width of safe water between them. Then all three fire.
- **ADM-5** **Ghost boats:** when it comes back from a fade, 2 small boats come with it (3 on leg 3). Bubbles show where, for 1 second. They sail straight at the ship, sink in a few hits, drop nothing (WHIRL-13), and there are never more than 4.
- **ADM-6** **Ram** (leg 3 only): instead of its ring, a lane lights up for 1.2 seconds across the whole arena. It comes back charging down that lane, then lies still for 2 seconds: the time to hit it.
- **ADM-7** It sinks when its hit points are gone (`whirl.bossHp`, WHIRL-11, unless bot runs say it needs its own). Any boats left go with it.
- **ADM-8** Data checks, as for Fort Barnacle: the slowest ship can get out of every strike from where the warning finds it, also with the boss near the ring, and a ship that stays still is hit.

## With the same update (Jack's notes on 0.4.3)
- The last boss can poke 3 px past the storm ring: hold it in, as BOSS-9 says.
- Test Fort Barnacle's ring and spiral with the fort near the storm ring too.
- WHIRL-14 should say BOSS-1 to BOSS-25.

## For the owner
- **Name:** the Ghost Admiral, or Davy Jones? They would be the same fight. Corvin's pick: keep the Ghost Admiral, and save Davy Jones for a bigger boss of his own.
