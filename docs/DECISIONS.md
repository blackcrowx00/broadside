# Decisions

Newest first. Each entry: date, decision, reason.

## 2027-01-02 (three strengths on the Open Sea, 1.4.43)

The owner's words, 2027-01-01: "Open sea - seams too easy I could literally sit and not love and kill things when I had my weapons upgrade. Should enemy health scale". 2027-01-02, when Corvin offered Gentle, Medium or Hard: "Open sea let's do an option when starting. Ill play all and let you know".

What the owner decided:
- **The Open Sea gets a choice of strength when setting sail (OSEA-20).** The owner plays all three and says how they are.

What Petrel found (`docs/PLAYTESTS.md`, 2027-01-01): an upgraded ship that stops for good lives four to seven minutes more, and a few sat still to the end and won. Shooters end the sitting; tougher foes that also hit harder make the sailing a contest; health alone does neither.

How we read it, open to change:
- **Three strengths: Gentle, where an upgraded ship still always wins; Medium, where a half upgraded one wins about 6 in 10; Hard, where a fully upgraded one wins about 2 in 3.** Reason: those are what Corvin described to the owner. One sea can't be a contest for a ship with every upgrade and still be won by one with none.
- **All three have foes that shoot from 5:00 on. The first five minutes and Three Legs don't change.** Reason: the sitting still was the complaint, and it goes for every strength.
- **Hard is Petrel's recommended set. Medium is the set Petrel called D, in the same form as the others:** its health is within about 6% of D's at every minute, and its hits are the same from 10:00 to 20:00, and a tenth softer after that (see the next point). From 5:00 to 10:00 foes don't hit harder yet, where D's rose slowly to 1.3 times: a tide's hits can't start to grow in the middle of it. Its shooters are D's too, so from 7:00 on more of them come than on Hard, where each hits harder.
- **Medium's hits after 20:00 start at 1.7 times, not 1.9.** Reason: Tern measured Skua's first numbers. At 1.9 a half upgraded ship won 14 voyages in 40 and a fully upgraded one 33; the targets are 45 in 100 and 9 in 10. At 1.7 they won 20 and 36, and at 1.6 the half upgraded one still won 20, so we took 1.7, the smaller of the two turns we tried. Nothing else was turned. Because of it, foes hit a tenth softer as the tide turns at 20:00: 1.90 times just before, 1.70 just after.
- **Gentle keeps the old health, hits and fort, and its shooters are mostly Bomb Barges.** Reason: a bomb falls where the ship was when it was thrown, so it costs a ship that sits dearly and one that sails on almost nothing. By our sums from Petrel's runs a barge cost a still ship about one and a half times what a Pirate Sloop did. So from 5:00 to 20:00 Gentle gets by with about four in ten fewer Sloops than set B, Petrel's shooters alone; we take it that Sloops are what hurts a small ship under way.
- **The fort has 125,000 on Medium as on Hard; D had 110,000.** Reason: with that, half of the fights were over in two minutes or less, and they should last two to four.
- **All three were measured before the release, and come out as they should, one of them a hair short** (`docs/PLAYTESTS.md`, 2027-01-02). Short: a fully upgraded ship on Medium won 71 of 80, and the target is 9 in 10. That is 36 of the 40 voyages that 1.7 was chosen on, and 35 of 40 fresh ones that Jack sailed. Exactly at its limit: a fully upgraded ship that stops for good on Gentle sank within two minutes 160 times in 200, and the target is 4 in 5. A ship with no upgrades won 22 of 40 on Gentle, where it won 27 of 40 before.
- **A doubloon takes 15 gold on Gentle, as before, 14 on Medium and 10 on Hard.** Reason: a minute at sea should pay a ship about the same on each, and a harder one never worse. Measured, in doubloons a minute on Gentle, Medium and Hard: a fully upgraded ship 16.3, 15.9 and 19.2 (15 before), a half upgraded one 16.2, 13.9 and 13.4. So the fully upgraded one earned slightly less on Medium than on Gentle, which is within the target's "give or take 1". A ship that mostly sinks on a strength still earns less there, because the part for the win is missing. Evening that out too would pay the best ships half as much again on Hard.
- **Nothing is chosen for the player, the last one sailed is marked, and nothing is locked (OSEA-20, OSEA-21).** Reason: the owner wants to play all three, and a new player shouldn't land on Hard by tapping on.
- **The best runs go by win, then strength, then Storm level, then time (OSEA-12).** Reason: a win on Hard is worth more than one on Gentle, as a higher Storm level already is. Runs from before today keep their place as runs with no strength, after Gentle: that sea was easier still.
- **Runs with a strength have a part of the save of their own, `seaRuns`; those without stay in `openRuns` (OSEA-12).** Reason: Tern's. The versions 1.4.13 to 1.4.42 tidy the runs in `openRuns` and would drop the strengths, so a newer save that had been on an older phone would have come back without them. A part they don't know they leave alone.
- **The mark moves when the run is banked, in the same write as its pay (OSEA-20).** Reason: Tern's. A write of its own at the start would make the phone's progress differ from the account's for nothing but a mark, and two phones could then be asked which to keep (ACCT-4).
- **A tap in the first 0.4 seconds of the question does nothing (OSEA-20).** Reason: a double tap on "Open Sea" would otherwise have picked whatever came up under the finger.

Still open:
- **Whether the choice stays, or one strength becomes the only one.** The owner says after playing. Taking the others out of `openSea.strengths` is all it takes (OSEA-21).

## 2027-01-02 (walking without the stutter, 1.4.42)

The owner's words: "Also island walking around seems a but laggy".

How we read it, open to change:
- **It is the motion, not the work.** Measured in Chromium, nothing on a real phone: a picture of the island takes as long as one of the sea (our part about 1 ms, 5 with the processor slowed four times), no longer than in 1.4.37 or 1.4.38, and walking adds about 1 ms to standing. But on some arrivals up to two thirds of the pictures were none or two ticks further instead of one, so the island stood still and jumped, up to about 20 times a second; on others none were. It depends on the moment of arriving, and is the same in 1.4.37 and 1.4.38, so none of the latest versions brought it.
- **The time between two pictures is taken as the nearest whole number of half ticks (MOVE-13).** Reason: the browser tells it roughly, and the clock turned that roughness into missing and double ticks. What is left over is kept, so nobody is faster or slower. It is done once for the whole game, so the ports, the caves and the sea have it too: at sea too many pictures were uneven (about one in eight in our runs, 20 to 66 in 100 in Jack's).
- **The view follows the pirate's own dot (ISLE-11).** Reason: on a screen with an odd number of dots, such as an iPhone's, the two were rounded apart and he shook by one dot, 8 of the screen's. An iPad of 11 inches did it up and down only.
- **The signs go to the nearest dot of the screen, no longer to the nearest whole CSS px.** Reason: they slid on the land by up to 2 dots of the screen.
- **Left alone, as the measurements don't ask for it:** the layer over the signs (1.4.38), the sea under the island, the reading of the signs' sizes, and the walking speed and the thumb pad.
- **What is left:** the land goes by in whole pixels of the game, as the sea does. At this speed that is one pixel a picture, and two in every fifth. Finer steps would be smoother still, but then the pirate's pixels no longer lie in line with the land's while he walks. Not done without asking: it changes the look.

## 2027-01-01 (the ship in the cave, and five answers, 1.4.41)

The owner's words: "Ports: keep as is, however boat seemed off center in the cave and not in water". "Captains log - yes down to 100". "Keep font". "Names are good don't change". "Shipyard- keep as is".

What the owner decided:
- **The ports stay as they are, but the boat in the cave has to lie in the middle and in the water (PORT-7).**
- **The Captain's Log's star for sailing takes 100 minutes (LOG-4).**
- **The font stays.**
- **The names stay.**
- **The Shipyard stays as it is.**

How we read it, open to change:
- **"Keep as is": the ports stay docks seen from the quay; the view from above isn't wanted.** Reason: that was the question. The sample of it stays unmerged, in pull request #139.
- **"Keep font": Pirata One is the game's font for good, no longer on trial (LOOK-15).** Reason: the owner had put it on trial on 2026-12-29 to decide after playing.
- **"Names": the seven captains' names (CAPN-1).** Reason: they were ours, as stand-ins until the owner had others. The game's own name is another question and still open.
- **"Shipyard": a rank is bought with one tap, without asking once more.** Reason: that was the question.
- **In the cave the mouth and the ship both moved: the mouth is wider and further to the right, the ship 3 and a half tiles to the left, and the middle of the one is the middle of the other.** Reason: Heron's pick. With the ship where the other ports have it, the galleon's stern is at the screen's edge, so there would have been no room for rock on that side and it would no longer have been a cave. The gangway, the ropes, "Your ship" and where you start moved with the ship, so they lie to it as in the other ports. The two huts up on the right, the cook before them, their ladder and one lamp, which the ship and the buttons mostly hid anyway, made way; everybody and everything else is still there.
- **In all three ports the ship got a waterline: foam, a dark reflection and a few ripples; the hull's dark edge at the water is gone.** Reason: Heron's. The same pictures of the ships are used in every port, and without it they seemed to stand on the water in the others too.
- **The reflection is darker than the sea in every port's light.** Reason: Jack found it pale in the cave and lighter than the sea in the evening. The port's light was mixed into see-through dots instead of multiplied; only the ships in port have such dots, so nothing else looks different.
- **The posts on the quay, and in the Lantern evening the lamp by the stern, are in front of the ship now.** Reason: Heron's; the galleon used to cover the lamp all but its foot.
- **Whoever had sailed 100 to 239 minutes in a ship has the star at once.** Reason: the star is worked out from the minutes in the save, not handed out.

## 2026-12-31 (whose progress is it? 1.4.40)

The owner's words: "1-3 and 5 please". One of the four they answer was Corvin's: "Shared phones: a new account made on a phone someone else has used starts with that person's progress, without asking. We'd make the game ask first."

What the owner decided:
- **On a phone somebody has played on, the game asks before a new account gets that progress (ACCT-9).**

How we read it, open to change:
- **"New" is an account that holds no save, whatever the way in:** a sign-up, a first sign-in by email, or Google. Reason: the phone can't tell who is holding it, but it can tell that this account has never played.
- **One tap, "Yes, it's mine", for somebody who has played alone so far.** It is the gold button. Tapped by mistake it takes nothing from anybody: deleting the account and making it again asks again.
- **"No, start new" keeps what was there in a place of its own, and nothing pushes it out.** Reason: "Earlier saves" had one place for a replaced save. The new player's own progress, coming from another phone, would have taken it the first time, and with it the only copy of somebody who has no account. What ACCT-4's question puts aside is kept there too now, for the same reason.
- **So is everything else that is replaced, and "Put back" is a swap (SAFE-3, CODE-4).** Reason: Jack's review. On a shared phone nobody's only copy may be pushed out by what somebody else does; the old place for one save lost the first player's progress when two of them took turns. What is put back leaves the list, or two children who swap every day would have 366 saves there in a year. What the old place still holds is listed, and never written over.
- **A copy leaves the list only when it is proved that another one has overtaken it, never because of whose account it is (SAFE-3).** Reason: Jack's second review. Until then only the newest copy of each account stayed, and a tablet where somebody had put back their own progress pushed out what another child had played on the phone. Now the other save must go on from the copy, which the ids of the runs say, and hold everything the copy holds. What can't be proved is kept for good.
- **"Start new" leaves a mark of its own among the run ids.** Reason: the empty save takes over the ids of the runs before it, so that none is paid twice, and would look as if it went on from them.
- **Doubloons count together with what was paid for the things in the save.** Reason: whoever buys a ship has fewer doubloons and has lost nothing. Without this a copy stayed for every big purchase.
- **One run that both remember proves nothing; the runs before it must be the same too.** Reason: Jack's third review. A run that is open in a second window is paid into whatever progress is there when it ends, so a child's run was in dad's list as well, and dad's save, richer in everything, pushed the child's out.
- **The save remembers its last 60 runs, not 12 (`save.runsPaid`).** Reason: that is how far back the proof reaches. Tried on a year of 1100 runs on a phone and an iPad: taking turns every run, every day or every week leaves 1 or 2 copies on each (and, on the phone the account was made on, the one from before its first change for good); now one and now the other for up to 60 runs at a time, 3 to 8; the iPad only on holidays, 4 to 6. With 12 it was up to 33. It makes a save about 700 letters longer, here and in the account; they are the same kind of ids as before.
- **What was brought into an account stays for good where the account's next change replaces it, even if that goes on from it.** Reason: Corvin's. It may be somebody else's, and they may want it as it was.
- **Signed out by the cloud, the account no longer owns what "Put back" or a code brings (ACCT-6).** Reason: Jack's review. It counted as the account's own newer progress and was sent without a question. Whoever only played on is still asked nothing.
- **A window left open follows whoever is signed in on the phone, before it sends anything (ACCT-3).** Reason: Jack's review. It sent the new player's progress into the old player's account.
- **An answer counts only for the account it was asked of (ACCT-9, ACCT-4).** Reason: Jack's second review. In a window left open it counted for whoever had signed in since. The same went for a pick of ACCT-4's made while the game was asking the cloud.
- **A phone with no room to write down who has signed in keeps them signed in until the game is closed, and then nobody.** Reason: it would otherwise open again as the account before, with the new player's progress.
- **A waiting run is ended and paid into the progress it was sailed with.** Reason: it belongs to whoever sailed it. Left waiting, it would pay the new player, or be theirs to sail on with. Put aside whole, it would be ended by the next update anyway (MID-5). So only the sailing on is lost, as when they quit, and not the pay. This goes for a run that is still open in another window too.
- **A phone with nothing but a first run waiting asks as well, if that run would pay anything.** Reason: that is something earned.
- **The answer counts at once, without internet.** Reason: it is about this phone. If another phone has given the account a save meanwhile, ACCT-4 decides as always.
- **The question stands on the title before "A run is waiting", which follows it in the same line.** Reason: the run may be somebody else's. The same for ACCT-4's question.
- **After a sign-out the phone remembers the account's id and a mark of the progress it left.** Reason: an account whose progress never reached the cloud isn't asked about its own when it comes back.
- **"Put back" says, while somebody is signed in, that it goes into the account too.** Reason: what is put back may be somebody else's now. It always went there; only the words are new. A pasted code says the same, for the same reason.

## 2026-12-31 (three small fixes, 1.4.39)

The owner said "1-3 and 5 please" to a list of Corvin's. This is one of its points, in Corvin's words: "Small fixes you'd notice: Enemy health bars overlap in a crowd. Cave shots that hit nothing still make a hit sound. The longest results screen gets cut off on some small phones."

What the owner decided:
- **All three are fixed.** How is ours:

How we read it, open to change:
- **Where two health bars have no room, one makes way; none moves aside (FOE-26, CAVE-43).** Reason: Tern's pick. Bars that step aside stack up over a crowd, no longer sit over their own foe and jump as it moves.
- **The larger foe's bar stays, and of two alike the one's that came first.** Reason: Tern's pick. That order never changes. "The nearest" or "the most hurt" changes all the time, so bars would take turns.
- **A bar fades out and in over 0.2 seconds, and comes back after half a second of clear room.** Reason: in bot runs with no such rule, 86 of 100 bars that came or went turned round again within half a second; with it, 2 of 100.
- **A cave shot that runs out hits nothing, so it is silent and shows no hit (SND-1).** It did show one, a bright star in the open air; now a little dust rises where it falls, the same as under the pirate's feet. Reason: Tern's pick. It goes for what creatures throw as well.
- **The Swivel Gun's ball is heard at each creature it goes through.** Reason: the only sound of its first hit was the one at the end of its flight, often in the open air. Without this, a hit would now be silent.
- **A run that tells more than the screen holds gets a tighter layout; every other run looks as before (RUN-9).** Reason: Tern's pick. Smaller words on every small phone would have made the usual results harder to read for the sake of a few. The game measures the screen as it shows the results.
- **The case first found (two captain levels, a badge, a bounty, on screens 341 to 365 px high) was already mended in 1.3.1, when the limit for the smaller words went from 340 to 400 px.** Reason: measured on 1.4.38, where it fits on twenty sizes of screen. What was still cut: a win with a lot of news, and a long Open Sea run with up to 17 lines of damage. That was on phones in the browser with its bars showing, on larger ones 402 to 430 px high, and for the 17 lines on most phones.

## 2026-12-30 (signs that stay behind the pirate, 1.4.38)

The owner's words: "Also noticed island that the text for various things sits above the character and when you walk over it it covers the character please fix".

What the owner decided:
- **On the island no text covers the character.**

How we read it, open to change:
- **The pirate walks in front of the signs; no sign moves or fades (ISLE-10).** Reason: Corvin's preference and Heron's pick. It is one way for every sign and every spot, and with nothing that comes and goes nothing can flicker at a sign's edge. Whoever stands right in front of a sign hides some of its words for as long as they stand there.
- **"Pier" keeps its place on the planks.** Reason: Heron tried it over the water beside the pier. On an iPad it then hung in a row with "Cat" and "Old gunner" and no longer clearly belonged to the pier.
- **It goes for the cat, for the board on the shut cave and for the ports as well (PORT-12).** Reason: Corvin's brief.
- **In the ports it is the dockhands' words in the corner that covered the pirate, not the signs.** Reason: tried at every spot of the three ports, on three sizes of screen; no place's sign ever hangs over the pirate there. Those words now go behind them too.
- **Where a crate or a wall hides the pirate, the sign over it stays whole.** Reason: Jack's review. At first the pirate's whole shape was cut out of the words, so someone behind the crates in a port's corner left a hole of their own shape in "The dockhands patched the hull". Now only what can be seen of them lies over a sign: whatever is drawn after them is taken out of their shape.
- **The bank and the buttons stay on top.** Reason: Heron's; they belong to the screen, not to the island, and a button must be seen whole.

## 2026-12-30 (a heartbeat, a wave that breaks in time, and sounds for the caves, 1.4.37)

The owner's words: "1. H, yes to 2-4". They answer four questions of Corvin's: "Healing: G, H or I"; "Big wave: time the crash to match the wave?"; "Caves: separate sounds for getting hurt, sharpening a weapon and hitting a wall?"; "Music at sea: change tune about every 5 minutes?"

What the owner decided:
- **Healing is H, "Heartbeat"**, for the heart in its bubble at sea and for eating in a cave (SND-1).
- **The big wave's crash comes with the wave.**
- **The caves have sounds of their own for being hurt, a sharper weapon and a shot in the wall.**
- **At sea the tune changes about every five minutes (SND-4).**

How we read it, open to change:
- **The rogue wave's sound is in two: the water draws back when the path shows, and it breaks when the wave rolls, 3 seconds later.** Reason: Tern's pick. The crash is the owner's "Breaker" from where it breaks, sample for sample. The game starts it when the wave rolls, not by a clock, so a pause can't put it out of step. Starting the whole sound 0.85 seconds early would have been wrong after a pause.
- **The part before it is as loud as the crash, and dies away in under two seconds.** Reason: Tern's pick; as it was it is 17 dB quieter, which nobody would hear over a fight, and it stopped dead where the crash should be. A whirlpool keeps the whole sound as picked.
- **The three cave sounds:** a thump with the breath knocked out, a blade drawn twice over a whetstone, and a small crack with bits of stone. Reason: Tern's reading of the owner's "think of what the action is - and try to make that sound". Nobody has picked them by ear; they are S32 to S34 on the picks page.
- **Only a shot in the rock has the new one; a shot that hits a creature, a crate or a door thuds as before.** Reason: Tern's; the game has one event for all of them, and stone would be wrong there.
- **The bell, song and cannon stay for a cave boss and for coming out alive.** Reason: not part of the question.
- **The tune changes where it comes round, at the round's end nearest to five minutes.** Reason: Tern's pick; that is 4 min 51 s to 5 min 11 s for the four there are, and no tune is cut off in the middle.
- **After a boss, a port or a cave the next tune starts its own five minutes.** Reason: Tern's pick; coming back is a new visit, which brings the next tune as before.
- **The last four tunes stay in memory, about 15 MB instead of 52.** Reason: Jack's review of 1.4.35; making one again should take less than the fade on an ordinary phone (worked out on a computer, not measured on a phone).

## 2026-12-30 (an update button, and updates that arrive, 1.4.36)

- **The title has a button for updates, beside the version (SAFE-7).** Reason: the owner, "I have on phone and iPad - when I launch from homescreen it never updates the version can we add a button?"
- **The game also asks by itself, when it opens and when it comes back to the front (SAFE-8).** Reason: Corvin's brief. A game on the Home Screen is usually woken, not loaded, and until now only loading it asked. Once in 10 minutes at most: Tern's pick.
- **With a run waiting the button asks first: keep the run, or end it, paid, and update (SAFE-9).** Reason: Corvin's brief; the owner's "people to not lose their progress every time there's an update" (SAFE-1) stands.
- **A broken-off download goes on where it stopped (SAFE-10).** Reason: all 210 files had to come in one go, or none was kept, so short visits on a slow line could go on for ever. The files now come eight at a time, and the version's own small file last, as the sign that all are there.
- **An open game keeps to its own version's files, and that version isn't thrown away.** Reason: Tern's finding; with updates now arriving while the game is open, a second one would have thrown away the version on the screen, and a run begun in it would have been ended at the next opening.
- **The page says which version it is, once it has started (SAFE-10).** Reason: Jack's finding; no service worker opens the very first page on a phone, so an update gave it the next version's island, and a run begun after two updates was ended at the next opening. For pages of 1.4.35 and before, which can't say it, the new version works it out: the version of the run, or else the last whole one.
- **A new version takes over only when no page has been opened for 3 seconds (SAFE-10).** Reason: Tern's finding while checking Jack's; a page that was still loading lost files at that moment, or got a mixture. In a forced test 9 of 12 openings went wrong before, and none of 30 now. The 3 seconds are Tern's pick.
- **Only a version that the next opening would bring is offered (SAFE-9).** Reason: Jack's finding; after the site went back to a lower number, "End it and update" would have ended a run for nothing.
- **A bad release is always replaced by one with a higher number, and no number is used twice.** Reason: Tern's pick; see the known limits in SAFE-10.
- **The phone's copy of each file tells the browser to look again.** Reason: Tern's finding; GitHub Pages lets a browser use a file again for 10 minutes. After an update within 10 minutes of the last, "Sail again" loaded the old files from the browser's memory.
- **Ending a waiting run lets its version go at once.** Reason: Tern's finding; after "End it, start anew" and Back, the old version opened once more.
- **No button in playtest mode, in a test run, or without a service worker.** Reason: Tern's pick; a test run doesn't see the real run that may be waiting, so it must not let it go.
- **On the lowest phones (340 px high or less) the title moves up a little.** Reason: Tern's pick; room for the button.

## 2026-12-30 (the owner's sounds, and a crew that sings, 1.4.35)

- **Fifteen sounds are the owner's picks from the page.** B: your cannon, the enemy's cannon, throw, explosion, lightning, whip and harpoon, gem, you sink, button, breaking wood, danger near, going down and secret found. C: chest and stone moving. Reason: the owner, "I've made selections for all missing 31 sounds". They are as loud as on the page, set there against the sounds they replace.
- **Seven stay as they were:** enemy sinks, boss horn, thunder, sword swing, metal clang, not allowed and monkey thief. Reason: the owner picked A.
- **Eight more are the thing itself, not a game's beep.** The owner's second list: "S3 Hit: D Thunk", "S5 Splash: D Plunk", "S10 You are hit: E Plank snap", "S12 Coin: F Three coins", "S14 Level up: F Sail snaps full", "S16 Buying: F Purse on the counter", "S19 Big wave: D Breaker" and "S20 You win: F Bell, song and cannon". Reason: the owner had asked for them, "think of what the action is - and try to make that sound - you are hit - crunching wood, splash sound like something dropping into water as examples". The synth learned three things for it: noise in a narrow band, many small copies of a sound, and a slow start.
- **Healing stays as it was.** Reason: the owner, "S13 Healing: none of the new ones (D, E, F), try again". Heron makes new ones. (Picked for 1.4.37.)
- **Each sound plays wherever the one it replaces did, so a few of a ship's sounds are heard in the caves too:** the plank when you are hurt on foot, the sail when a weapon gets sharper, the bell, song and cannon when a cave boss falls or you come out alive. Reason: Tern's; which sound belongs to what was not part of the picks. The owner is asked.
- **The port has four songs, which take turns (SND-4): "Yo ho, haul away", "Last round", "Fill the mugs" and "Two tables".** Reason: the owner, "M5 Port: B Yo ho, haul away + D Last round + F Fill the mugs + H Two tables".
- **The waltz and "Quiet evening" leave the port.** Reason: Corvin's reading; the owner asked for a sound of its own there. The waltz stays at the title. "Quiet evening" has no other place, so it is out of the game; its notes stay in `art/review/sketches/sounds.js`.
- **The sea has four tunes: "Full sail" and "Surrounded" join the jig and the fast fiddle.** Reason: the owner picked "A As now + B Fast fiddle + D Full sail + G Surrounded".
- **The game's music may have a crew that sings "oh", made by the synth like every other sound.** Reason: Heron's; the owner asked for "yo ho" in port.
- **A note that comes back is made once and laid in at each of its places, a tune is made while the last one fades, and the port's is made in the storm before it (SND-9).** Reason: Tern's; the singing tunes took 2 to 3.5 times as long to make as the waltz, which was over a second of silence on arriving in port. What is heard is the same: a test makes them the plain way too and compares.
- **The sounds are made ahead, a little each frame, as soon as the music is there (SND-9).** Reason: Tern's; you win is 48 small pieces and the big wave 50, and making one at the moment it is needed could cost a frame.
- **The picks page's A stays what the game had in 1.4.34** (`art/review/sketches/before.js`). Reason: Corvin's; the page read it from the game, where it is now the owner's pick.
- **The bell of a lost run may ring for 2.6 seconds; our own test let no sound last two (SND-9).** Reason: the owner picked it. It is heard once, with no tune over it. Every other sound keeps the limit.

## 2026-12-30 (each place has its own music, 1.4.34)

- **The title has today's waltz and the steel drums, which take turns; the island always has the steel drums (SND-4).** Reason: the owner, "Title music: A- keep at title, D should be music for island and title".
- **The port keeps today's two tunes for now.** Reason: the owner wants "a soundtrack for when we're at the port- think pirate cove or pirate tavern yo ho type - give me 4 options". Corvin's reading: until one is picked, nothing changes there. "Quiet evening" comes first, as it did at the first stop after opening the game, so the title's waltz isn't heard again at once.
- **The sea has two: the jig and the fast fiddle.** Reason: the owner, "At sea keep A and B but I need more options".
- **Bosses have five tunes by chance; none comes back before all five were heard.** Reason: the owner, "Boss battle rotate through A, B, D, E, F random for every boss except F is always for ghost ship". "Rotate" and "random" together are read as a shuffled round.
- **The ghost ship is the Ghost Admiral, not the Skeleton Ship, and it always has F ("Ghost ship").** Reason: Corvin's reading; when the owner picked this boss, it was "Build ghost ship and let's keep it that for now".
- **F stays in the other bosses' draw too.** Reason: Corvin's reading; the owner listed it there. Heard at the Admiral's, it counts as heard, so the next boss never has it straight after.
- **The caves stay as they are.** Reason: the owner, "Caves- rotate through all 3 changes every few levels", which they do since 1.4.32, every 5 levels.
- **Screens that open from both the title and the island keep the music that plays there; from the results they count as the title.** Reason: Corvin's pick; the owner chose tunes for the title and the island and said nothing of these.
- **The end of a run ends the visit.** Reason: Tern's pick; "Sail again" from the results would otherwise bring the same sea tune every time.
- **One bass note is changed in "Broadside!" and one in "Ghost ship".** Reason: SND-9's test lets no tune and bass strike a semitone apart; the melodies are as picked. The volumes are the picks page's, set there against today's tunes.
- **This replaces 1.4.32's one list for the title, port, island and menus.** The draw is the browser's own chance, never the run's, so runs play the same (SND-10).

## 2026-12-29 (a fit for every phone, 1.4.33)

- **Every tavern screen scales to the room there is and always shows its game (TAV-14).** Reason: the owner, "It should dynamically scale- my sister did mention on her newer iPhone (smaller screen then my phone) that the tavern games were not showing and just showing text".
- **What was found:** on screens 340 px high or less the kegs were hidden before the stake; on several sizes High Tide's and the Wheel's buttons ran past the bottom; Bones and the Bounty Wager opened as words alone on every phone. All three are fixed. Which one the owner's sister saw isn't known.
- **The gold line sits under the title, and the odds table's top row is drawn as sea cards.** Reason: room for the pictures on the lowest screens.
- **iPhone Safari is told not to enlarge words sideways (`text-size-adjust`).** Reason: a precaution; Chromium can't show whether it did.
- **The zoom at sea is chosen for each screen, so that the ring where foes come up is never in the picture, to within half a game pixel (DET-6).** Reason: Jack found foes appearing in sight at 568 × 320 and in Safari with its bars. Drawing only; runs play the same. As in 1.4.30, the front of a large foe's picture can still show at the very edge as it comes.
- **It rounds down and then steps up, not to the nearest.** Reason: to the nearest would zoom the largest iPhones (926 × 428 and up) back in from 6 to 7, undoing 1.4.30.
- **This replaces "every phone shows at least the reference view".** Reason: on a low screen both can't hold. Full screen, an iPhone shows at least nine tenths of it each way; in Safari with all its bars, about three quarters of the height, and a crate straight above or below the ship can be just out of sight there.

## 2026-12-29 (more music, and a game font on trial, 1.4.32)

- **The caves have three tunes and change every 5 levels (SND-4).** Reason: the owner, "keep all 3, rotate every 5 level".
- **Bosses and the title, port and island keep today's tune and "B", which take turns by visit.** Reason: the owner, "keep A and B". Taking turns is Corvin's reading of it. More options for both are on the picks page.
- **Pirata One is the font for titles and text (LOOK-15), on trial.** Reason: the owner, "like F for both and I'll see if we should keep after my play tests". One line in `web/styles.css` takes it back.
- **Emails, passwords and codes stay in a plain font.** Reason: Corvin's pick; these must be read letter by letter.
- **The game has its own copy of the font, with its size and line height in the file and a plain zero.** Reason: Jack's review; most iPhones ignore the CSS for line height, which would have cut off the results, and a small 0 looked like an 8 ("8 doubloons"). The licence allows a changed copy under another name.
- **The font's licence is shipped with its one web address written without `http://`.** Reason: hard rule 4's test allows no address in `web/`; the words are unchanged.

## 2026-12-29 (ports to walk about in, 1.4.31)

- **All three port scenes are used, a random one at each stop (PORT-6).** Reason: the owner, "I love all of these for each leg", then "Random port each stop".
- **None comes twice in a run.** Reason: Corvin's pick; with two or three stops a repeat would look like a mistake.
- **You walk about in port as on the island, with your own ship at the dock (PORT-5, PORT-7).** Reason: the owner, "make it so our ship is parked and the character can walk around to each item? Just like the island".
- **The old buttons stay behind "Quick list", and Cast Off is always on the screen (PORT-3, PORT-8).** Reason: the island keeps the title's shortcuts too (ISLE-1), and a port must never hold anyone up.
- **You arrive a few steps from the gangway, and Quick list, not Cast Off, has the screen's corner.** Reason: Jack's review; the first touch where the right thumb rests, or a second tap on the tavern's Leave, cast off and lost the stop.

## 2026-12-28 (options for sounds, port and fonts; no release)

- **The owner gets a page to pick from: one or two more options for each sound and tune, a drawn port scene, and 5 or 6 fonts.** Reason: the owner asked for it, to go through like the model sheet.
- **The new sounds come in two sets, "Wood and sea" and "Arcade", in the game's own number format, as loud as today's.** Reason: Corvin's pick; a set keeps the game sounding like one thing, a pick needs no audio files, and louder options would win unfairly.
- **The fonts are shown on real game screens, for titles only and everywhere.** All are free to bundle (SIL Open Font License). Reason: the players' fonts are the owner's call.

## 2026-12-29 (zoomed out one step at sea, 1.4.30)

- **The view at sea grows from 360 × 165 to 420 × 195 game pixels (DET-6), so most iPhones draw at 6 times instead of 7 and show about 17% more sea each way.** Reason: the owner, "Now that we have bigger boats with the redesign I think we need to zoom out a bit".
- **One step, not two (505 × 230).** Reason: two made the game easier: the bot won 17 of 23 runs, against 14 of 27 at the old zoom and 13 of 24 at one step (Sloop, small samples).
- **Foes come up 34 px outside the view, not 24 (`spawn.ringMarginPx`).** Reason: with 24 they would appear up to 10 px inside the widest screens (812 × 375 and 956 × 440). As before, the front of a large foe's picture can show at the very edge there as it comes.
- **What should start out of sight moves out with the view, to 250 px: the Bounty Captain and Crab Nests (from 210) and the storm wall behind the ship (from 200).** Reason: they would now appear in plain sight; a test compares them with common iPhones.
- **The bubbles before Fort Barnacle spread over the wider screen too.** Reason: they would have stopped short of its sides.
- **The island, the caves, weapon ranges and foe numbers stay.** Reason: the request was about the ships at sea.
- **Not play-tested before release, and frame rates not measured (about 36% more pixels are drawn).** Reason: the owner is playtesting it.

## 2026-12-28 (when tornadoes come, 1.4.29)

- **Tornadoes come on leg 3 of Three Legs, and from 15:00 on the Open Sea (WILD-8, OSEA-19).** Reason: the owner, "Tornados - leg 3, and after 15 minutes for open sea please".
- **They no longer wait for captain level 10 either; it opens the Fittings and two Shipyard ranks.** Reason: Corvin's reading; the owner had just dropped that level for the waves and rocks, and gave these times in place of it. So nothing is left of the "calm run" option (`noWild`), and it is gone from the code.
- **Four spots in the browser check are steadier, and none is looser.** Reason: they failed by chance, on 1.4.25 too. A chest with 3 or 5 prizes shows for 9 seconds, not 3; a level-up just as Fort Barnacle comes lets go of the held key; a level-up or chest can stop play over the crate; and an icon's freed canvas has no size.
- **This is 1.4.29.** Reason: the redrawings went out first as 1.4.26 and 1.4.27, and the cave bosses as 1.4.28.
- **No other number changes.** Reason: the bot in a plain Sloop won 15 of 24 runs of Three Legs (before: 14, below level 10 and above it) and 10 of 20 voyages (before, below level 10: 11).

## 2026-12-28 (cave bosses redrawn, 1.4.28)

- **The caves' five bosses are redrawn to match the new creatures (LOOK-14).** Reason: the owner, "yes please redraw cave bosses".
- **Each keeps its main colours, shape and poses.** Reason: players know them by these, and the poses warn of a strike.

## 2026-12-28 (menu pictures, flags, and three things drawn again, 1.4.27)

- **The menus' pictures and the flags are redrawn, the pictures twice as fine (LOOK-12).** Reason: the owner, "Redraw everything else please"; the menus show them large, so there is room for detail.
- **The Floating Market is a shop on a dock with piers, larger than before (LOOK-13).** Reason: the owner on the model sheet: "shouldnt be a ship - think a small floating shop - with docks for ships to park". This takes back 1.4.26's choice; the one-eyed cat is now the shop's sign.
- **The market opens at 66 px, not 26 (OSEA-8), and rocks stay that far away too (OSEA-6).** Reason: at 26 a ship would sail over the piers before it stopped, and rocks could lie under the dock (Jack found both at 44). The owner was told of a longer reach on the model sheet.
- **The market is drawn under the ship, the foes and the loot.** Reason: the larger dock would hide them.
- **Blasts are drawn again as shaded puffs, the water blast too.** Reason: the owner said the explosion "doesnt look close to the theme"; the water blast was drawn the same way.
- **The caves' common creatures are drawn again (LOOK-13).** Reason: the owner said they don't match the theme. The mark covered five that couldn't be told apart, so all eleven are done. The five bosses wait for the owner's word.

## 2026-12-28 (treasure, shots and caves redrawn, 1.4.26)

- **All that is seen while playing is redrawn, flashes and lightning too (LOOK-11).** Reason: the owner, "Redraw everything else please". This takes back LOOK-10's choice to leave light and weather alone.
- **The menus' pictures and the flags follow in a release of their own.** Reason: about 110 more drawings; two smaller releases are easier to check. Buttons and menus stay as they are: Corvin's reading of "everything else".
- **The Floating Market keeps its one-eyed cat on the bow.** Reason: it is how players know the ship.
- **The chest that bites is drawn from the real chest's own model, and has no shadow while it sleeps, as a real chest has none (CAVE-33).** Reason: since 1.4.22 it looked different, and its shadow gave it away even before; Jack found the first.
- **They share the sheet of LOOK-10, now about 70 KB.** Reason: one file fewer to wait for.
- **Two rim colours are fixed for the later seas: dark for treasure and your own shots, glowing red for the foes' shots.** Reason: the tint gave every dark rim the foes' red, and dimmed their shots (RUN-11).

## 2026-12-28 (rogue waves and rocks on Three Legs, 1.4.25)

- **Rogue waves and spiky rocks no longer wait for a captain level on Three Legs either (WILD-1).** Reason: the owner, "Yes 3 legs should drop as well".
- **Their times on Three Legs stay as they were, and tornadoes keep captain level 10, which now says "Tornadoes".** Reason: the question to the owner was only about the level.
- **No number changes.** Reason: over 40 runs each below level 10, the bot won 12 on the Junkyard Raft (before: 15) and 22 in the Sloop (before: 16). On the Raft 6 sank on leg 1 (before: 2), too few to be sure of; look there first if new players find it hard.

## 2026-12-28 (rogue waves and rocks on the Open Sea, 1.4.24)

- **On the Open Sea a rogue wave comes every 5 to 7 minutes, at random, the first after 5:00, and spiky rocks come after the first turn of the tide at 10:00; neither waits for a captain level (OSEA-17, OSEA-18).** Reason: the owner asked for it.
- **Only the Open Sea changes.** Reason: Corvin's reading; the owner spoke of the switch after the first 10 minutes, and only the Open Sea has one.
- **Tornadoes keep captain level 10 (OSEA-19).** Reason: the owner didn't name them.
- **No other number changes.** Reason: the bot in a plain Sloop won 10 of 18 voyages, below level 10 and above it; before, it won 7 below and 9 above.

## 2026-12-28 (the last older drawings, 1.4.23)

- **The new rock piles stay (LOOK-8).** Reason: the owner, "Keep the new rock piles".
- **What wasn't on the model sheet gets the new look too: seaweed, whirlpools, blasts and smoke at sea, and the caves' water, rails, spikes and fires (LOOK-10).** Reason: the owner, "redraw the leftovers".
- **They have a sheet of their own, `web/art/bits.png`, about 40 KB, with the same 2-second limit and older drawings to fall back on.** Reason: the same as for the figures (LOOK-9).
- **Cannon flashes, sparks, flares in the air, whip and sword strokes, lightning and the storm wall's cloud stay as they are; the puffs at the wall's edge get the new light.** Reason: they are light and weather, show for a moment, and already match.
- **The whirlpool's three deepest blues have a set shade for each palette (`DEEP_WATER` in `web/js/sprites.js`).** Reason: no palette colour is near them, and the tint made the eye brown on the moonlit and dusk seas.

## 2026-12-28 (everything in the new look, 1.4.22)

- **Everything on the model sheet that was still in the older look follows the new one, in one release (LOOK-9).** Reason: the owner, "Model sheet - please update everything to the new theme". That word also covers the caves' creatures and bosses.
- **People and creatures are drawn anew; the small things keep their drawings and get the new light.** Reason: at 16 pixels an icon has to be known at a glance, and the players know these. The light is worked out in the game, so it adds nothing to download.
- **The captain you chose walks on the island and in the caves, and the pirate everyone knows is Captain Pip.** Reason: the roadmap promised the captains figures of their own; a new player still sees the same pirate.
- **The figures have their own sheet, `web/art/people.png`, about 40 KB.** Reason: a figure can be redrawn without making the whole sea sheet again. It has the same 2-second limit and older drawings to fall back on.

## 2026-12-28 (swarms on the Open Sea, 1.4.19)

- **A swarm every 3 minutes on the Open Sea, 30 to 40 of one foe from all sides, and a chest for sinking 80% of it in 50 seconds (OSEA-14 to OSEA-16).** Reason: the owner's idea, "more enemies come in every few minutes", and the owner said yes to this plan. They take the place of WAVE-13's small, unannounced ones there. Three Legs stays as it was.
- **The chest gives ordinary upgrades only.** Reason: final forms stay the bosses' prize (OSEA-5).
- **The redrawn people become 1.4.20.** Reason: they still wait for the owner's marks.

## 2026-12-27 (gems on the Open Sea, 1.4.18)

- **On a full Open Sea the furthest gems stack up, instead of new ones going into them (OSEA-13); Three Legs keeps XP-3 as it was.** Reason: the owner stopped getting gems at about minute 15. The sea holds 400, no port clears it there, and new gems went into old ones far behind.
- **The spawn rate no longer dips when the tide turns.** Reason: to the owner it felt like the start of a new leg.
- **This is 1.4.18, and the redrawn people become 1.4.19.** Reason: they still wait for the owner's marks.

## 2026-12-27 (the Open Sea, 1.4.13)

- **A second kind of run, the Open Sea: 30 minutes with no legs; the run of three legs stays as it was.** Reason: the owner asked for a "see how long you can last" game beside the one we have. "Open Sea" is a working name.
- **No port when the map changes, only the words "Tides are changing: Moonlit".** Reason: the owner's call and the owner's words.
- **The harbor comes to the ship: the Floating Market, once in each 10 minutes, for 45 seconds, free to skip.** Reason: Corvin's pick from three ideas; the owner told us to build it. It works like the whirlpools, which players know.
- **Only a whirlpool boss's chest gives a final form there, one a boss.** Reason: the owner wants boss fights to be what lets abilities merge.
- **Inside, the three stretches of 10 minutes are legs 1 to 3 with numbers of their own (`web/data/opensea.js`).** Reason: every rule that goes by the leg works unchanged, and nothing about the Three Legs run can shift.
- **Levels come slower, foes toughen by the minute, and a doubloon takes 15 gold there.** Reason: with the usual numbers the ship was full by minute 17 and one long run paid several times a normal one. Now the bot fills its ship between minutes 20 and 26, and the Sloop with no upgrades wins 11 of 18.
- **The Open Sea is 1.4.13, and the redrawn people become 1.4.14.** Reason: Google sign-in went out first as 1.4.12, and phones take only a newer number as an update.
## 2026-12-27

- **The small islands and the rock piles are redrawn to match the Green start island, as 1.4.21 (LOOK-8).** Reason: the owner picked Green ("we will likely need to update all islands") and said to do them now. The rock piles come along because they lie beside the islands; seaweed stays. Three pictures a size is Corvin's pick, so that the sea doesn't repeat itself.
- **The redrawn people become 1.4.22.** Reason: they still wait for the owner's marks, and the swarms, the stuck opening and the islands took the numbers before it.
- **They go in the enemies' sheet, not a file of their own.** Reason: one wait and one fallback for all of it. The sheet grows from 194 to about 280 KB.
- **A game that can't start loads itself again, twice at most, and then offers "Try again" (SAFE-6), as 1.4.20.** Reason: the owner said to fix the stuck opening. When the offline copy takes over while the page is loading, the browser can cut off files on their way (3 of 132 quick openings on a computer; none of 146 without the offline copy). Loading again works whatever cut them off. Those openings don't count towards the three after which a run's version is let go (SAFE-1). Until the page is whole, the way back from Google isn't used up, because it is only good once.
- **A page the offline copy doesn't answer within 4 seconds comes from the internet (SAFE-6).** Reason: now and then the browser's cache stops answering altogether (caught in a check run on 2026-12-28; older than this version). The page then stayed blank, so neither the reload nor the button could help. A run held in an older version (SAFE-1) may then open in the newest one and be banked (MID-5): better than a blank page. This can also happen with a cache that is only slow. The page and its files always come from the same place, so they are of one version; the known limit is a phone that stops the service worker between the two.
- **A slow opening only shows the button; it is never loaded again by itself.** Reason: on a poor connection that would start the download over and over.

- **All nine ships are redrawn in look B, the "Working ship", a quarter larger, as 1.4.17 (LOOK-7).** Reason: the owner picked it from the Sloop sketches and then said to start on the nine. The size is only drawn: the target stays the same. The redrawn people move to 1.4.18.
- **A pixel of the new ships is a number, not a colour, kept in one packed file of about 330 KB (`web/art/ships.bin`), read without a canvas.** Reason: paint, patterns and golden sails then only change what the numbers mean, so no mix is drawn twice; and some browsers change the pixels a page reads back from a picture, which would spoil the numbers. Safari older than 16.4 can't unpack it and shows the older ships, as does a phone where the file isn't in after 2 seconds.
- **The figurehead is always drawn in front of the jib, except when the ship sails away from us.** Reason: at this size the sail hid it, and it is a prize.

- **The start island stays in look B, Green; the switch and the Rocky pictures are gone (ISLE-9), as 1.4.16.** Reason: the owner chose ("Island - go with B") after having both in the game. Rocky can be drawn again: it is still in `art/review/sketches/island.js`. The small islands at sea get the same look. The redrawn people move to 1.4.17.
- **The owner picked a look for each of the 37 enemies on the sketch page: 18 in B, 19 in C (LOOK-6).** Reason: bright common enemies are easy to read, and old, mossy bosses look dangerous. The Shark, the Great White and the Whale got a light edge, because gray in C sinks into the sea.
- **The enemies are one PNG sheet, and the page waits for it before it draws, up to 2 seconds.** The sheet is asked for before the code (`preload`), so on most phones there is nothing left to wait for; the title's buttons don't work until the game has started. Reason: like the island, they use too many colours for letter grids. The older grids stay as a fallback.

- **The start island gets two looks, Green and Rocky, with a button on the island to switch (ISLE-9); Green comes first.** Reason: the owner liked both sketches (B and C) and asked for a toggle between them. Green first is Corvin's pick.
- **For the ships the owner picked sketch B, the "Working ship", for now.** Reason: their choice. It isn't in the game yet: all nine ships, their paint, flags and parts must be drawn in it.
- **The looks are ready-made PNG pictures, about 180 KB, drawn by `art/tools/islands.js`.** Reason: they use many more colours than the 57 of the game's palette, so they can't be letter grids like the other sprites.
- **The island's looks are 1.4.14; the redrawn people move to 1.4.15.** Reason: 1.4.12 went out with Google sign-in and 1.4.13 with the Open Sea.
- **Google sign-in leaves the page and comes back, with plain `fetch` and no Google script.** Reason: a pop-up is unreliable from a Home Screen icon, and a script from Google would break the offline rule. The owner asked for the button on 2026-12-26.
- **Google sends players straight back to the game's own address.** Reason: Firebase's own page in between is on another site, which iPhones may not let share anything with the game. It needs the address on a list in the Google project, once (`docs/ACCOUNTS.md`).
- **An old gunner on the island tells all twelve weapon combos from the start, with what each does.** Reason: the owner asked for a page or someone on the island for them, and chose to show everything rather than keep a mystery. The Captain's Log still hides what wasn't found (LOG-3), as a record of what you did.
- **He stands where a barrel was, a step from the boat shed's door.** Reason: closer, he crowded the door and the cat.
- **This is 1.4.11, out before Google sign-in, which becomes 1.4.12; the redrawn people move to 1.4.13.** Reason: 1.4.10 waits for Google. Phones take only a newer number as an update (SAFE-1), so nothing numbered 1.4.10 may go out after this.

## 2026-12-26

- **Accounts, open to anyone, with email and password first and Google next; playing without one stays.** Reason: the owner wants logins so that nobody loses progress. Apple waits, because it needs a paid membership. This changes the decision of 2026-12-23 that progress moves by a code only; the code stays too.
- **Google Firebase holds them, called with plain `fetch`.** Reason: Kit's Color Splash already works this way, it is free at this size, and it needs no new dependency. The key in `web/cloud-config.js` only names the project and is public by design; the rules in `docs/firestore.rules` protect the saves.
- **The game asks only when both the phone and the account moved on.** Reason: never replace progress without asking, but don't ask when nothing can be lost.
- **"Account" takes the title's corner, and "Move progress" is inside it.** Reason: small phones have no room for a third corner button.
- **The redrawn people move to 1.4.11.** Reason: versions go out in order, and they still wait for the owner's marks.
- **An update waits until the run in progress is over; no save is ever reset again; the phone keeps the last three saves from before updates.** Reason: the owner wants nobody to lose progress with an update. Waiting is simpler and safer than carrying a run over to new rules. This is step 1; accounts and a cloud save (Firebase) come after it.
- **1.4.8 is this; the redrawn people move to 1.4.9.** Reason: the owner put it first, and the people wait for the owner's marks.
- **The cat's hats and bows cost doubloons, 20 to 200, and one of each can be worn at once.** Reason: Corvin's pick, told to the owner; the owner asked for looks to upgrade but named no price. They are cheap beside a ship (150 to 1,200), so a run or two buys one, and the Crown is something to save for. You can try each on before paying, because nothing is refunded (META-4).
- **The cat is there for everyone from the start and has no use but company.** Reason: the owner asked for a follower and looks, not for help.

## 2026-12-25 (the owner's list after 1.4.0)

- **All four sea samples are in the game, one after the other, a run each.** Reason: the owner liked them all and asked for a different one every time. The save counts the runs, so the same sea never comes twice in a row.
- **Sail patterns take 20 to 100 minutes, staggered like the flags.** Reason: the owner found 240 a lot and set 100 as the most. Each comes a little after its ship's flag; the Flying Dutchman earns both at 100. The Captain's Log keeps its star for 240 minutes, which nobody asked to change.
- **Weapons keep one look at every level.** Reason: the owner, asked whether they should change as they level up, said no.
- **The Ship's Cat follows the pirate on the island and wears hats and bows you can earn.** Reason: the owner's idea; it is 1.4.7, and the redrawn people move to 1.4.8.
- **Weapons go to level 6, not 8, and level 6 is as strong as level 8 was.** Reason: the owner found 8 too high. The two lost steps are folded into the others, so final forms keep their strength, and a weapon is ready for its final form at its top level.
- **Foes on legs 2 and 3 have more health (`leg.hpMult` 2.6 and 3.2, was 2.1 and 2.7).** Reason: with six levels weapons are at full strength sooner, and the bot won 120 of 160 runs instead of 90. With this it wins 89 of 160 (Sloop 37 of 80, Brigantine 52 of 80).
- **Cards and the pause screen name each weapon's final form and what is still missing.** Reason: all ten weapons had one, but the game hid it, and the owner thought only some did.
- **The game isn't close to finished: 1.4.1 to 1.4.6 come before 1.5.0.** Reason: the owner's call, with a list of what to change.
- **The caves open at captain level 3 (was 5), wild seas at 10 (was 12), and the Leviathan's dive takes 1.5 seconds (was 2.4).** Reason: the owner asked for "level two or three", "level 10" and a faster dive. Corvin read "the mines" as the caves, and chose 3 because the Sloop already comes at 2. The slowest ship still gets out of the dive's circle in time (LEV-6).
- **A flag takes 10 to 100 minutes, in the order the ships open; every sail pattern still takes 240.** Reason: the owner asked for flags that stagger from 10 up to 100. Nobody loses a flag, because no ship's got longer. The owner named only the flags, so the patterns wait for their word.
- **Fort Barnacle comes up from below, out of reach, while the ship sails; the sea stirs for 12 seconds before.** Reason: the owner found the cut awkward, with a few seconds of free hits while nobody could move. The arena, the attacks and its health stay as they were.
- **On the island the pirate walks in through the door before a screen opens (0.45 seconds), and comes out before that door.** Reason: the owner asked for doors that open and a "Go inside" button. The boat shed got two doors, which it didn't have; the cave has no door, only its dark mouth.
- **Hurt foes show a health bar, worked out by the picture alone.** Reason: the engine keeps nothing new, so runs, seeds and kept runs stay as they were.
- **The caves' card also shows on the title, once, for a captain below level 5 who has never been down.** Reason: they get the caves with the update, or by ending a waiting run, and no results tell them (Jack).

## 2026-12-25 (the gamepad, 1.4.0)

- **It presses the same buttons a finger does, on every screen.** Reason: nothing has to be built twice, and locks and confirm steps can't be missed.
- **A stick still held when a screen opens does nothing until it is let go.** Reason: a level-up opens while you steer, and the choice would jump.
- **The Storm levels were measured again after the Squid got faster: 45 of 100 bot runs won without one, 46, 33, 34 and 24 at levels 1, 6, 8 and 10.** Reason: the numbers under 1.3.1 are from before that.

## 2026-12-25 (bigger sails, and a colour for the flag, 1.3.4)

- **Bigger sails come at Sailmaker level 4, after the stripes (1) and the emblem (3).** Reason: each step of the Sailmaker now shows something, and level 5 is rare.
- **The flag follows the trim until it gets a colour of its own.** Reason: every ship painted before this looks the same as it did.

## 2026-12-25 (your run is kept, 1.3.3)

- **One run is kept, on this phone only, and it doesn't move with a progress code.** Reason: it is large, and one run on two phones would pay twice.
- **A run from before an update is ended and paid out.** Reason: the rules it was sailed under may have changed, and a broken run is worse than an ended one.
- **Set sail asks before it ends a waiting run.** Reason: one wrong tap shouldn't cost a run.

## 2026-12-25 (the Captain's Log, 1.3.2)

- **The log starts empty with this version.** Reason: the game didn't write down foes or finds before.
- **Best runs are this phone's only.** Reason: a board shared between phones needs the internet and a server, and the game works without both.
- **Mastery's stars give nothing but stars.** Reason: the owner wants looks and power kept apart, as with the Sailing badges.

## 2026-12-25 (Storm levels, 1.3.1)

- **It starts at 0 and nobody has to touch it.** Reason: it is for players who already win; the game itself doesn't get harder.
- **The order goes from gentle to hard.** Reason: with the foes' hull and hits first, the bot won only 10 of 60 runs at level 2. Now it wins 46, 49, 31, 40 and 20 of 100 at levels 1, 3, 6, 8 and 10.
- **Each level adds one change you can name.** Reason: a player should know why a run is harder.

## 2026-12-25 (captains to choose, and keepsakes, 1.3.0)

- **The captains' names are stand-ins until the owner gives them family names.** Reason: only the owner knows who should be who. The names are in one place, `web/data/captains.js`.
- **Captains open by deeds, not doubloons.** Reason: doubloons already buy ships, upgrades, fittings and hauls.
- **The drawbacks are small, and Ironbeard gives 25 hull for 10% speed, not 40 for 8%.** Reason: with 40 the bot won 53 of 80 runs, against 28 to 33 for the other captains with a drawback. Now it wins 45 to 64 of 120 runs with each captain, and 54 with Captain Pip.
- **One keepsake at a time, at level 1.** Reason: it should flavour a start, not make it.

## 2026-12-25 (the Ship's Cat, 1.2.2)

- **The Ship's Cat is the owner's cat: a tortoiseshell with a black coat, a gold blaze and green eyes.** Reason: the owner asked, with a photo. Only the picture changes; the photo is not in the repo.

## 2026-12-25 (Cursed Treasure, 1.2.1)

- **The gift and its price are both shown before the choice.** Reason: like the cursed items, it must be the player's own choice and never a trap.
- **The hull it takes can never sink the ship, and the hunter carries no chest.** Reason: a choice that ends the run at once isn't fun, and a hunter with a chest would be a second gift.
- **It bites for 35% of the hull, or hunts for 90 seconds.** Reason: with 20% and 60 seconds the bot won 82 of 160 runs, against 68 without the treasure; with these numbers it wins 75, as in 1.1.0.

## 2026-12-25 (three more tavern games, 1.2.0)

- **Three Kegs and the Bounty Wager are games of skill, so the tavern's odds limits (TAV-8) don't cover them.** Reason: what they pay depends on how well you play. The screen says a blind guess at the kegs is right 1 time in 3. Bones keeps to the limits: a player who goes by the chances on screen gets 1.10 back for each gold.
- **Leaving Bones costs a die and then gives back your share of the pot, and leaving the kegs while they move loses the stake.** Reason: a way out of a long game that no simple rule can profit from. When leaving was free, someone who left each bad round got back 1.23 for each gold (Jack), and someone who left when behind 1.33; now neither does better than staying (1.07).
- **The Shell Game is called Three Kegs and uses the powder kegs.** Reason: they are in the game already and read well on a small screen.

## 2026-12-25 (more elite foes, 1.1.3)

- **Three more elites, each a giant of a foe the player knows.** Reason: the trick is already learnt, so a new elite needs no explaining.
- **An elite not met yet this run comes before one comes back.** Reason: with four of them and six visits a run, most players see them all.
- **The new elites have 420 to 440 hull and hit for 18 to 20, more than the Sea Serpent.** Reason: with about its strength they were easy prey and their chests made runs easier: the bot won 92 of 160 (84 of 160 in 1.1.2). With these numbers it wins 68 of 160, as before 1.1.0.

## 2026-12-25 (a final form for the Mortar, and two unions, 1.1.2)

- **A union needs both weapons at level 6 and frees a slot.** Reason: two weapons at the top level would come too late in a run to enjoy it.
- **Earthshaker needs the Carpenter.** Reason: no other weapon's final form did, and it fits a deck that must hold a shaking gun.
- **Bot runs: 84 wins of 160 with these weapons.** Reason to leave the numbers: 1.1.1 with a few more big chests than now won 90 on the same seeds.

## 2026-12-25 (bigger chests and Salvage Hauls, 1.1.1)

- **A Salvage Haul never gives a look twice, and any look can be bought outright for twice the price.** Reason: it is a surprise, not a gamble; the Lab's plan asks for healthy odds.
- **Hauls cost doubloons and give looks only.** Reason: they must never make a ship stronger.
- **94 chests in 100 hold one prize, 5 hold three and 1 holds five.** Reason: with 84, 13 and 3 the bot won 95 of 160 runs, and with 92, 7 and 1 it won 178 of 320; with one prize only it won 79 of 160. More rarely keeps the surprise and most of the challenge.

## 2026-12-25 (upgrade tiers and cursed items, 1.1.0)

- **Upgrades have four tiers and there are six cursed items, as in the Lab's first plan.** Reason: the owner asked for 1.1.0 to 1.3.4. The numbers are Skua's.
- **Tiers add 2, 4 or 8% damage, or a tenth, a quarter or half of a crew level.** Reason: with 3, 6, 12% and up to a whole level the bot won 25 of 40 runs. It won 68 of 160 with no tiers or cursed items (43%), and wins 75 of 160 (47%) with these numbers and the cursed items, which can be chance.
- **The Last Plank gives back 30% of the hull and costs 30, not half for 25.** Reason: with it from the start the bot won 46 of 80 runs, against 35 of 80 without it. None of the other five raised its wins (23 to 33 of 80).
- **Cursed items come only on level-up cards, one in ten, never from a chest.** Reason: a chest gives its prize at once, and a cursed item must be a choice.

## 2026-12-25 (the fort's storm, and what comes next, 0.9.6)

- **Fort Barnacle's storm comes after 7:30, not 7:00.** Reason: the owner said yes to 30 more seconds there too.
- **1.1.0 to 1.3.4 are built next, and the gamepad and the finished game come after them, as 1.4.0 and 1.5.0.** Reason: the owner: "let's build 1.1-1.3. And push back 0.9.6 to later build". The finished game had the number 1.0.0, which would now come after 1.3.4.

## 2026-12-25 (more time for the bosses, 0.9.5)

- **A whirlpool fight lasts 105 seconds at most, not 75.** Reason: the owner: "need another 30 seconds". In 160 bot runs with each clock the bot won 341 of 414 fights (82%) instead of 277 of 411 (67%), and 22 ran out of time instead of 94. Poseidon stays the hardest (3 of 11). Boss health stays as it was, because more time to win is what was asked for.
- **Fort Barnacle is unchanged.** It has no time limit; its squall still comes after 7 minutes (BOSS-6). The gamepad is now 0.9.6.

## 2026-12-25 (the caves at level 5, 0.9.4)

- **The caves open at captain level 5, not 10.** Reason: the owner's call. The Schooner still opens there too, and the Fittings stay at level 10. The gamepad is now 0.9.5.

## 2026-12-24 (half a sea from the Home Screen, 0.9.3)

- **The game looks at the screen's size before every picture, not only when the phone says it changed.** Reason: on the owner's iPhone, opened from the Home Screen, the sea was made for a screen about twice as tall, so the ship sat at the bottom edge. The same picture came back here by giving the game a wrong height at the start and no word when it was right again.
- **This fix goes before the gamepad, which is now 0.9.4.** Reason: the game couldn't be played from the Home Screen.

## 2026-12-24 (animation and the Legend's flag, 0.9.2)

- **Captain level 20 opens a special flag.** Reason: the owner's choice. It shows off the top rank and makes nobody stronger. It is black with a gold skull and crown, and the largest of all flags.
- **The owner gave the go-ahead for animation.** It covers the ships, the foes and the effects, as the plan said; the screens and menus stay as they were.
- **The ship is seen going down before "Ship sunk" shows, for 1.6 seconds.** Reason: the run used to stop dead. The doubloons are banked first, so nothing can be lost in that moment.
- **The phone's "Reduce Motion" setting is followed.** Reason: shaking makes some people feel ill, and they have already told their phone.
- **The captain's prizes take two rows on the Ships screen.** Reason: with eleven of them the names were cut off.

## 2026-12-24 (the caves at level 10, 0.9.1)

- **The caves open at captain level 10 for everyone, not 20, with a sign in front that says so.** Reason: the owner's call. The Fittings stay at level 10 too, so nobody loses anything.
- **The sign is a board across the cave's mouth, and it goes once the cave is open.** Reason: Corvin's reading; after that it would only be in the way.
- **Level 20 is a rank without a prize for now.** Reason: its prize was the caves. What could take its place is a question for the owner.

## 2026-12-24 (sound and music, 0.9.0)

- **The owner gave the go-ahead for sound and music.** The same answer settled two open questions: enemy cannonballs stop at rocks and islands while the player's fly over, as they do now; and relics only look good in the museum, for now.
- **The game makes every sound itself; there are no audio files.** Reason: it works offline, adds almost nothing to load, and nothing is borrowed from anyone. The tunes are our own, written as notes in `web/data/sound.js`.
- **Sound and music start on, with a switch each.** Reason: a sound nobody knows of is no use, and people who listen to their own music want the cannons without the tunes.
- **The switches belong to the phone, not to the progress.** Reason: moving progress to another phone shouldn't change how loud that one is.
- **It follows the iPhone's silent switch and doesn't stop other music.** Reason: this is a game for the sofa and the waiting room. Older iPhones can't be told, so there the switches do it.
- **If the phone's sound ever fails, the game goes on in silence until it is opened again.** Reason: Jack found that one such error froze the picture. Silence is the smallest loss.
- **A tune is made once, as one long loop.** Reason: it then plays by itself, so a busy sea can't make it stumble.

## 2026-12-24 (wrecked ship, lake and mine, 0.8.8)

- **The raft and the cart are extras: the way down never needs them.** Reason: the same as for puzzles, nobody should be stuck.
- **On the raft you steer, in the cart you only ride.** Reason: two different feelings with one button each, and no new controls.
- **Nothing hurts you in the cart.** Reason: you can't dodge while it runs, so a hit would be unfair.
- **What foes drop over the water lands by you, or on the shore nearest you if you are on the raft.** Reason: gold in the middle of the lake would look like yours and be a chore to fetch.

## 2026-12-24 (puzzle rooms, 0.8.7)

- **A puzzle is always extra: the way down never needs it.** Reason: nobody should be stuck on a level because of a puzzle they don't see through.
- **A stone left alone slides home.** Reason: pushed into a corner it would be lost, or could shut the player in. This needs no "start over" button.
- **The signs differ in shape and are named in words, on the button too.** Reason: colour alone is hard for some people to tell apart, and the game's pixels are small.

## 2026-12-24 (relics, the Deep Below and the cave of the day, 0.8.6)

- **A relic is yours the moment you touch it, even if the trip is lost.** Reason: it is a collection, not loot. Losing one after a long climb would only hurt.
- **Relics do nothing but look good.** Reason: the owner picked a museum. The cave already gives plenty of strength.
- **Below 25 the gold stops growing and each level makes foes 10% stronger still.** Reason: without that the bot got to about level 50 and made up to 970 doubloons a trip, against about 138 for the treasure. Now it is beaten at about level 32 (24 trips) with about 2,000 gold found, and keeps half: less than it had if it had climbed out with the treasure. Going deeper is for the record, not for the money.
- **The cave of the day uses the phone's own date and sends nothing.** Reason: the game works offline. Everyone compares by telling each other, or with a screenshot of the results.

## 2026-12-24 (a monkey and your parrot, 0.8.5)

- **The parrot comes on every trip.** Reason: the owner picked "your parrot comes along", and having to find it first would hide it from most trips.
- **Foes hurt 13% more a level (11% before).** Reason: the parrot brings the bot food and powder it never went back for, and its wins rose from about 80% of trips to nearly 90%. It now wins about 86% (88 trips), for about 138 doubloons a win. It was not raised further: a person already goes back for what lies about, so the parrot helps them less. The owner's own trips should settle it.
- **A monkey takes gold, never health, and is slower than you.** Reason: it should be a chase, not a loss you can do nothing about.

## 2026-12-24 (trader, shrines and biting chests, 0.8.4)

- **The trader takes the gold of the trip, not doubloons.** Reason: it makes a real choice: a safer trip, or more to bring home. The bot, which buys all it can, wins about 80% of its trips from level 1 (72 trips) against about two in three before, but a won trip pays about 120 doubloons, not 155, so a trip is worth about the same on average.
- **A shrine's deal lasts for one level.** Reason: easy to remember, and nothing more to keep with a trip.
- **The sword and the gun don't aim at a chest that bites until it wakes.** Reason: they aim by themselves, so they would give it away every time. Its eyes are the clue instead.

## 2026-12-24 (a boss for every place, 0.8.3)

- **All of Corvin's new cave ideas but B, castaways to rescue, may be built: 0.8.3 to 0.8.8 on the roadmap.** Reason: the owner ("Build everything but b"). The split into versions is Corvin's.
- **The new bosses use Cinderbones's moves, with their own numbers.** Reason: the moves are tested and fair already; each boss has a different set, look and size.
- **A boss guards the way down, not only a chest.** Reason: otherwise most trips would walk around it. A hole can't skip one either. You can always climb out.
- **A beaten boss drops two meals and pays half of what Cinderbones does.** Reason: the first version cut the bot's treasures from 62% to about 30% of trips. With softer bosses and the meals it is about 66%, close to 0.8.2, for the same pay.
- **A throw all round shows its lines, not a circle.** Reason: a full circle looks as if there were nowhere to stand.

## 2026-12-24 (cave extras, 0.8.2)

- **0.8.2 may be built: other weapon types, traps and secret rooms, ore and gems, bombs, carrying food.** Reason: the owner ("Let's go with 0.8.2 I like what I'm seeing"). How each works is Corvin's call.
- **An axe or a pike is a kind of weapon, as strong as the sword you would have.** Reason: the owner set the swords (a new one every 10 levels, the rusty one at the start), so those stay as they are, and a found axe never falls behind.
- **Taking a weapon is a button, not a touch.** Reason: it leaves your own behind.
- **Spikes show their tips for 0.6 seconds, which is time to step off one, and hurt foes too.** Reason: what hurts you shows first; leading a crab over them is fun.
- **A secret room is only shown by the crack.** Reason: finding it is the point. It stays rock until opened, so no foe or way down is ever shut in it.
- **Ore sharpens by itself, with no smithy or menu.** Reason: one thing less to learn in a short trip.
- **Bombs never hurt you.** Reason: the same as the Powder Keg, and the family plays this.
- **Food heals at once when you are hurt, and is carried only at full health.** Reason: nothing changes for someone who never uses the bag.
- **Coins drop a little less, and foes hurt 11% more a level (8% before).** Reason: to pay for the gems and the new help, so that the cave is about as hard and pays about as much as in 0.8.1 (the bot brings the treasure out 62% of the time in both, over 390 trips each).
- **A trip kept by 0.8.1 goes on.** Reason: nobody should lose a trip to an update.

## 2026-12-24 (full screen and moving progress, 0.8.1)

- **On an iPhone, full screen means the Home Screen game.** Reason: iPhone browsers let only videos fill the screen. PokéSurvivor tells its iPhone players the same.
- **The button tries the browser first, and shows the steps only where that fails.** Reason: if iPhones ever allow it, the button will just work.
- **Progress moves by a code, not by an account or a server.** Reason: the game is offline and has no accounts; the owner chose copy and paste.
- **A code is a copy, and using one replaces what is there.** Reason: adding two saves together would pay the same doubloons twice. The screen shows both first, and the replaced save is kept aside.
- **A code can be edited by someone who knows how.** Reason: so can the save itself; it is a family game with no leaderboard.

## 2026-12-23 (the caves in full, 0.8.0)

- **Every trip starts with the rusty sword, a lower start too; the sword for that depth is in a chest by the ladder.** Reason: the owner said "Sword restarts every run", and nobody should face level 21 with the Rusty Cutlass for long.
- **Climbing out keeps all the gold; being beaten or giving up keeps half.** Reason: the list the owner approved said "perhaps half". Giving up pays the same as being beaten, so nobody has to die on purpose.
- **A lower start gets 2 chest prizes for each place passed over, and the treasure pays by the levels came down (500, 400, 300, 200, 100).** Reason: without that, repeating the last five levels was the easiest money in the game (the bot won 81 of 90).
- **A trip is kept at the start of each level, not at every moment.** Reason: small and safe to save. Closing the game to dodge a beating only costs you that level's progress; in a family game that is fine.
- **The cave opens at captain level 20.** Reason: the captain plan always had it there. "Everything open" in playtest mode is the way in before that; what it earns is not kept.
- **No captain XP from the cave yet.** Reason: nobody asked for it, and the cave opens at the top level.

## 2026-12-23 (the boss at the bottom, 0.7.5)
- **The slam shows for 1.3 seconds with a 50-pixel ring, and is never used on someone shut in against a wall.** Reason: Jack found that with your back to a wall the first one (0.9 seconds, 58) couldn't be walked out of.
- **A boss guards the treasure on level 25, and the chest is locked until it is beaten.** Reason: the owner chose it from Corvin's list ("Let's iterate .7.3-8.0").
- **It is Cinderbones, a burning skeleton captain.** Reason: Corvin's pick, to suit the Fire Deep; an original character, and nothing like the sea's Skeleton Ship.
- **A round hall with no pillars, and rocks don't stop it.** Reason: a big foe can't get stuck, and nor can you.
- **A gun does it half damage.** Reason: Corvin's call; Grapeshot beat it in 18 seconds.
- **You can climb out without fighting it.** Reason: CAVE-12, the ladder always works; you leave the treasure, not your gold.

## 2026-12-23 (special levels and new foes, 0.7.4)
- **Every place has one infested and one dark level, and about 1 in 3 has a treasure room.** Reason: the owner chose special levels and new foes from Corvin's list; how many is Corvin's call, so that each trip has some of both kinds.
- **An infested level is the only one where smashing doesn't help.** Reason: that is what makes it special (as in Stardew Valley's mines), and the count of foes left keeps you from hunting blindly.
- **What is about to hit you shows even in the dark.** Reason: Corvin's call; losing to something you couldn't see isn't fair.
- **Foes grow a little slower: 12% more health and 8% more hurt a level (14% and 9% in 0.7.3).** Reason: Corvin's call; the new foes and infested levels made the cave harder.
- **A sleeping ghost stays on the floor.** Reason: a bot found one nudged into a wall, where nothing could wake it and an infested level could never end.
- **Drops never pass 90%, however many lucky charms.** Reason: the owner's "not every drop" (Jack found that snakes could always drop with three charms).

## 2026-12-23 (swords and gear, 0.7.3)
- **A new sword every 10 levels, not every few; it shows in the pirate's hand; every trip starts with the rusty one.** Reason: the owner ("more swords every 10-15 levels (not every level)", "Sword restarts every run").
- **0.7.3 to 0.8.0 may be built:** swords and gear, special levels and new foes, a boss on level 25, then saving with checkpoints. Reason: the owner picked them from Corvin's list, made by comparing the cave with Stardew Valley's mines.
- **The sword waits in the first chest on its level or below.** Reason: Corvin's call; a hole can drop you past level 10.
- **Gear lasts for the trip, like the swords.** Reason: Corvin's call, to match the owner's rule for swords.
- **Foes are a little tougher (14% more health and 9% more hurt a level).** Reason: Corvin's call; gear made the cave easier. 0.7.4's new foes set the balance again.

## 2026-12-23 (the owner played the test cave; 0.7.2)
- **The cave goes to 25 levels, with more layouts that are random every time; Fire is at the bottom left; health packs drop, and snakes drop meat, but not every time.** Reason: the owner, after playing 0.7.0 ("Caves are good").
- **"Climb down" moves next to Fire.** Reason: Corvin's call; the right thumb walks now, so the left one does both. The island's button stays at the bottom right, because nothing is fired there.
- **Five places of five levels, and two new looks (moss and fire).** Reason: the owner's "lower down the theme changes".
- **Packs replace the small hearts.** Reason: Corvin's reading of the owner's "need health packs", that the hearts didn't look like any; the pack is the one from the sea and heals 20 in place of 12.
- **Every fight on the way down is a little harder, set so the bot brings the treasure out about half the time.** Reason: Corvin's call; at the first setting it did so 95% of the time.
- **The view keeps the pirate in the middle, even at a cave's edge.** Reason: in a level's bottom left corner the pirate would be under Fire (Jack).
- **It still saves nothing, and is open from the start.** Reason: what it pays and the captain level that opens it are 0.8.0, which the owner hasn't asked for yet.

## 2026-12-23 (Corvin: the start island, 0.7.1)
- **"Go ashore" is the title's main button, and "Set sail" stays beside it.** Reason: the owner's idea is to start on the island and launch from there; but someone starting run after run shouldn't have to walk each time.
- **Places open by a button, not by walking into them.** Reason: closing a screen would otherwise put you straight back into it.
- **The island uses the same screens as the title.** Reason: one Shipyard to keep right, and the prices and rules are the same wherever you open it.
- **The cave's button moved from the title to the island.** Reason: the title has four buttons on a small phone already, and a cave belongs on an island.

## 2026-12-23 (the owner: 0.7.0 and 0.7.1; Corvin: the test cave)
- **0.7.0 and 0.7.1 are approved.** Reason: owner said "Please build 0.7.0 and 0.7.1".
- **The test cave is on the title and saves nothing.** Reason: it is there to try walking, fighting and the way down. What a cave should pay, and how you find one at sea, belong to 0.8.0, after the owner has played it.
- **The sword swings by itself and only the gun has a button.** Reason: the ship's cannons fire by themselves too, and one thumb steers; one button leaves something to decide without needing two busy thumbs.
- **You choose one of three guns as you go in.** Reason: the owner's "one gun from the ship"; without a run there is no ship to take it from.
- **The way down shows itself more likely the more you smash, and always in the end.** Reason: the owner's "find another ladder"; nobody should be stuck on a level.
- **Climbing out asks first.** Reason: its button is where the ladder down's would be, and a slip would end the trip.
- **A hole skips chests.** Reason: it saves time, so it should cost something; the fall itself hurts only a little.
- **The cave has its own small engine** (`web/engine/cave.js`), apart from the sea's. Reason: they share no rules but the seed and the clock, and the island (0.7.1) and the full caves can use its walking.

## 2026-12-23 (the owner: 0.5.1 and the go-ahead up to 0.6.5)
- **Leg 1 lasts 3:30; legs 2 and 3 stay at 4:30** (0.5.1). Reason: owner said "reduce leg 1 to 3:30 please and leave for now", so there is no comparison of leg lengths. What had to follow: leg 1's whirlpool opens by 3:00 and its Bounty Captain comes by 2:30, so both are over when the leg ends, and leg 1's fifth wave minute is gone. Nothing was made stronger or weaker to make up for the lost minute.
- **The Flying Dutchman has 80 hull** (was 60). Reason: the owner's answer; the bot won 31% with 60 and 40% with 80.
- **Refund All is gone; nothing bought can be sold back.** Reason: owner said it "should be removed entirely". The save still records what was paid, because a damaged save gets its ships back from that record and phones with an older game still read it.
- **A Shipwright reroll is refused while all four offers are locked.** Reason: the owner's yes; it spent 5 gold and the port's one reroll for nothing.
- **Versions 0.5.1 to 0.6.5 are approved**, one after the other. Reason: owner said "you can complete all of 0.5-0.6".

## 2026-12-23 (Corvin: Poseidon, 0.6.5)
- **On leg 3 only, and the hardest.** Reason: the roadmap has him as the hardest. Over 48 bot runs each he was beaten about 1 time in 3 there; Davy Jones, the next hardest, a bit under 1 in 2.
- **He grows angry at 60% of his hit points instead of having more kinds of strike.** Reason: the player has learned his strikes by then and now sees more of each, which is harder but still fair.
- **His throws don't overlap.** Reason: with a new one every 0.8 seconds a test found a ship beside the ring with no way out, and with one every second only a perfect course worked. Now there is always time.
- **The open lane in the tide is always the same distance from the ship**, as the Mermaid's quiet slice.
- **The bot sails into the open lane and waits there**, as in the Mermaid's song.

## 2026-12-23 (Corvin: the Giant Mermaid, 0.6.4)
- **Her song hits everywhere but one quiet slice.** Reason: every other boss shows where not to be; she shows the one place to be. The red always covers most of the arena, so nobody can miss it.
- **The slice is always the same distance from the ship, not the same angle.** Reason: across the arena an equal angle is a much longer way to sail, and the slowest ship could not make it.
- **Her bubbles pop when they touch the ship.** Reason: they come while the player waits in the quiet slice, and hitting again and again there cost the bot more hull than the song itself.
- **The bot sails to the middle of the quiet slice and waits there.** Reason: it kept drifting back out just before the note, which no player would do, so its numbers said nothing about her.
- **She can come on every leg.** Reason: her strikes are the easiest of the new bosses to read.

## 2026-12-23 (Corvin: the Skeleton Ship, 0.6.3)
- **Its crew mends it for as long as they are afloat, and it skips the mending once they are all sunk.** Reason: the owner asked for "a skeleton ship or crew with minions"; this makes the minions matter, and sinking them is rewarded at once.
- **1.2 times the usual hit points.** Reason: with 1.5, and with 1.35, the bot won only a third of its fights on leg 2; now it wins 13 of 21.
- **It comes from leg 2 on.** Reason: as the Leviathan.

## 2026-12-23 (Corvin: the Leviathan, 0.6.2)
- **One boss for the owner's two ideas, "Leviathan" and "a larger sea serpent"**, as the roadmap has it.
- **Its body follows the head's own path and can be hit anywhere, at half.** Reason: a long body is what makes it a sea serpent, and a gun that aims at the nearest foe must not be wasted on a coil. Half, so a blast over many coils isn't worth more than the head.
- **While it circles the ship to crush it, it is under water.** Reason: solid coils would wall the ship in with no way out.
- **It comes from leg 2 on.** Reason: leg 1 has the two simpler bosses to choose from.

## 2026-12-23 (Corvin: the Giant Squid, 0.6.1)
- **It can come on any leg, for everyone.** Reason: until now a first leg always held the Kraken; a second first-leg boss makes new captains' runs differ sooner.
- **Twice the usual hit points.** Reason: it can be hit all the time, and at 1.2 times the bot won 61 of 62 fights; now it wins about 7 in 10, like the Kraken's first leg.
- **The Ghost Admiral's sailing and ramming code is now shared with the new bosses.** Reason: the squid's jet is the same rush; the Admiral's rules and numbers are unchanged.

## 2026-12-23 (Corvin: Davy Jones, 0.6.0)
- **He comes only from captain level 16 on.** Reason: he is that level's prize. Any other new boss is open to everyone, so a new captain meets them too.
- **Each new boss has one trick of its own; Davy's is the Locker, which draws the ship in.** Reason: six bosses that only light up red shapes would feel the same. The first two bosses are unchanged.
- **1.5 times the usual hit points.** Reason: at 1.2 the bot won 9 fights in 10; now it wins about 2 in 3 on leg 2, a little more than against the first two, and his captains have more Shipyard ranks to meet him with.
- **He is our own Davy Jones** (an old sea tale): a drowned captain with a beard of weed, an anchor and a lantern. Reason: nothing is copied from a film or another game.

## 2026-12-23 (Corvin: more permanent upgrades, 0.5.5)
- **Eight new Shipyard ranks cover the rest of the owner's list; "hold a second item" is the two fittings a ship already takes.** Reason: Fittings are this game's held items, and both slots are open from captain level 10.
- **The new ranks are smaller than first tried.** Reason: at about half as much again, they alone took the bot from 47% wins to 92%, and with every rank it never lost. Now they alone give 78%, and with every rank 97% (92% before them). Buying all sixteen takes about 6,450 doubloons, about 70 average runs' worth, so it is a long climb.
- **They open at captain levels 4, 8, 10 and 12, beside those levels' other prizes.** Reason: a new captain's Shipyard stays short.
- **A chosen gun takes the ship's first gun's place at the same level, for every ship.** Reason: one choice to understand. The raft's surprise is its charm, but choosing is what the Armoury is for, and a player can leave it on "Own gun".

## 2026-12-23 (Corvin: captain-level looks, 0.5.4)
- **Captain prizes have a row of their own on the Ships screen, and all the paint that was free stays free.** Reason: the owner: "all of today's paint stays free"; in the badge rows, the buttons would have gone under 44 px on an iPhone SE.
- **Golden sails are a sail pattern, not an eighth sail colour.** Reason: every sail colour is free (LOOK-3).
- **Level 13 gives a choice of three figureheads and level 15 of three patterns.** Reason: a choice is more fun, and it costs no extra screens.

## 2026-12-23 (Corvin: wild seas, 0.5.2 and 0.5.3)
- **The tornado pulls the ship more gently than it does foes, and any ship can sail out of it, holding any direction at all.** Jack found that a faster one (36 px/s) could carry a ship along in its middle for all 18 seconds. Reason: a danger you can't leave would sink you outright, which the owner ruled out for the wave; used well, it is a trap for a crowd.
- **The rogue wave and the spiky rocks are what captain level 12, "Wild seas", opens**, not something every new player meets. Reason: that level already promised them, and it keeps the first runs simple.
- **The wave shows its path for 3 seconds, takes 45% of the hull and never leaves less than 10%.** Reason: the owner's "massive damage, but it never sinks you outright". A tenth, not a single point, so the next cannonball isn't the wave's doing.
- **Spiky rocks drop nothing and aren't counted as sunk foes.** Reason: captain levels never make a ship stronger, and rocks that pay would be worth waiting for.
- **Weapons aim at spiky rocks as at any foe.** Reason: the owner wants them "shot apart", and the guns aim themselves. A rock between you and a crowd does draw fire for a moment.

## 2026-12-23 (Corvin: balance pass 3, 0.5.0)
- **Frigate: 150 hull (was 175), and crowds push it 30% less (was 50%).** Reason: with softer pushes the bot won 83% of the first 60 runs, against a target of 60% to 65%, and either change alone left it at 69% or more. On 180 fresh seeds it is a small change: 69% before, 65% after.
- **The Flying Dutchman keeps 60 hull.** Reason: the owner agreed to "the lightest hull of all (60)". At 80 the bot wins about 40% in place of about 31%, but it would no longer be the lightest, so that is a question for the owner.
- **The doubloon target is 80 to 110 a run in the Sloop (was 50 to 70); no price or reward changed.** Reason: the whirlpool hoards and the Bounty Captain pay more, and there is far more to buy now than when the old target was set. The owner's prices and conversion stay.
- **Banners sit at the bottom on a phone.** Reason: at the top they covered the ship on every screen under 460 px tall, and play goes on under them.

## 2026-12-23 (Corvin: Sailing badges, 0.4.12)
- **A badge counts minutes at sea, not runs.** Reason: the owner asked for about 15 to 25 runs a bar; with runs, quitting at once would fill it. 240 minutes is about 15 to 20 runs.
- **Each ship earns one flag of its own (at 100 minutes) and one sail pattern of its own (at 240),** and they go on any ship. Reason: a reason to sail every ship, and something to show within the first 8 or so runs.
- **They take the trim colour from the paint and nothing in the paint is locked.** Reason: the owner, "all of today's paint stays free".
- **`paint.flag` and `paint.pattern` are the one place for such looks.** Captain levels can hand out more flags and sails through them.

## 2026-12-23 (the owner and Corvin: captain levels, 0.4.11)
- **Captain levels, 20 ranks, and ships that open by level** (CPT rules). The owner's idea; they approved the plan in crows-nest-hq `lab/pitches/broadside-captain-level/`. Levels open things and never make a ship stronger.
- **Everyone starts on the Junkyard Raft, free, and the Sloop is a gift at level 2** (the owner: "you have to upgrade your way through it"). The bot finishes leg 1 on the raft in 37 of 40 runs, and each of those earns the Sloop at once.
- **A fresh start for everyone** (the owner: "Family members don't need to keep anything they bought so far"). Bought ships, ship levels, ranks and fittings go, with nothing paid back. Corvin's reading: unspent doubloons, paint and won runs stay, as they weren't bought. (A win counts towards the Flying Dutchman.) The old save is kept aside on the phone, so a mistake can be put right.
- **The ship a run reads its numbers from by default is still the Sloop** (`ship.hullId`), so the bots, `npm run simulate` and older replays are unchanged.

## 2026-12-23 (Corvin: Galleon, Flying Dutchman and crowd pushes, 0.4.10)
- **Sailing badges get an update of their own.** Reason: two ships and a crowd rule are enough for one review.
- **How much less a crowd pushes:** Bomb Ketch 30%, Frigate 50%, Turtle Ship 60%, Galleon 75%. Reason: bigger ship, smaller push. It helps the Frigate, which the 0.5.0 balance pass has to take into account.
- **The Galleon is the slowest to turn, not to sail** (70, like the Frigate and Turtle Ship). Reason: HULL-4, under 70 some boss attacks can't be dodged.
- **An island doesn't shelter the Flying Dutchman:** foes and shots come through the one it is on. Reason: otherwise it could wait inside an island where nothing reaches it.
- **It also starts with a Boarding Crew, and its last level mends 0.1 hull a sink.** Reason: with 60 hull it needs help, and both fit a ghost crew.
- **Wins are counted from 0.4.10 on.** The save never recorded a win before, so someone who beat the boss earlier has to do it once more before buying it.
- **From Jack's notes on 0.4.9:** a fleeing Bounty Captain is now always faster than the ship, so a very fast ship can't follow one into the storm; and their banner no longer covers the storm's.

## 2026-12-23 (Corvin: Bounty Captain and Fittings, 0.4.9)
- **The owner agreed to both ideas as pitched; the numbers are Skua's.** The captain comes on leg 1 or 2 only. Reason: leg 3 is already the hardest, and it ends in the boss.
- **A bounty is 25 doubloons, the same for a win or a loss.** Reason: runs already earn more than planned (the 0.5.0 pass looks at that), so it is a treat, not the best way to earn. The bot, which doesn't hunt, sinks about 1 in 3.
- **One choice of fittings covers all ships,** like paint. Reason: fewer taps before a run.
- **Refund All sells fittings back,** as it does ranks and ship levels. Reason: META-4, no choice is a mistake; so buying needs no confirm step.
- **No fitting slows the ship.** Reason: under speed 70 some boss attacks can't be dodged (HULL-4). The costs are hull and loading time instead. They began higher and were cut, because the bot won a little less with a part than without.
- **Chests drift at 160, not 140.** Reason: a Schooner with every speed upgrade and its levels could already sail faster than a chest (CHEST-5 says nothing can). The data check now counts levels and fittings.

## 2026-12-23 (the owner and Corvin: raft, Turtle Ship, ranks and the version list, 0.4.8)
- **Every idea has a planned version** (the owner: "for everything else, put a version out there so I can see the full list"). It is in `docs/ROADMAP.md`, after 0.5.0. Reason: a number shows the order; it isn't a go-ahead.
- **The raft's surprise weapon starts at level 3.** Reason: at level 1 the bot won 15% of 40 runs, at level 2 20%, at level 3 28%. The raft becomes everyone's first ship with captain levels, so it can't be hopeless. Its 70 hull, which the owner was told, stays.
- **The Turtle Ship is slow to turn, not slower to sail than the Frigate, and no wider.** Reason: at speed 66 and radius 10, tests showed boss attacks nobody could dodge. 70 and 9 are now the limits for every ship (HULL-4).
- **It starts with plain Deck Cannons and 170 hull.** Reason: with Grapeshot too, the bot won 83% or more. Its spikes do 60, which sinks small foes at once, but they matter little to the bot, which avoids being touched.
- **Names of the new ranks (Black Spots, Sea Biscuits, Sea Chest) and their numbers are Skua's.** Reason: the owner agreed to the three effects and to 50 to 200 doubloons each. Sea Chest gold makes no doubloons, or it would pay for itself.
- **`npm run check:browser` runs its parts side by side,** then the frame rates alone. Reason: it took nearly 7 minutes, mostly waiting; no check was dropped.

## 2026-12-23 (the owner's playtest: boss treasure, 0.4.7)
- **A won whirlpool's treasure appears in the arena, with a calm before the sea comes back** (WHIRL-14, WHIRL-20). The owner saw no reward and wanted a pause to get ready. The reward was there, but it flew in during the first moments back among the foes. The amounts are unchanged: runs already earn more doubloons than planned.
- **Leg 1's whirlpool opens from 1:00 to 4:00, so it is over by 4:30** (was 1:00 to 3:00). The owner's window. They saw one at about 0:10; the rules never allowed that and 4,000 seeds show none before 1:00, so it isn't explained yet.
- For the balance pass: with the Sloop on leg 1 the bot beats the Kraken 48% of the time at 1:00, 58% at 1:30, 70% at 2:00 and 82% at 3:00 (40 runs each). Opening later is the easy way to make it kinder.

## 2026-12-23 (the owner and Corvin: playtest mode, 0.4.6)
- **A playtest mode with "can't sink" and "unlimited money"** (the owner asked for it, to test the whole game). Choosing the starting leg came along, as the later legs are the slowest to reach.
- **It opens from the version number, not a button of its own.** Reason: the owner can find it on the phone, where there is no address bar, and the family won't press it by accident.
- **It plays on a copy of the save in memory.** Reason: free money must never get into the real save.
- **It goes off when the game is closed.** Reason: nobody then plays a run thinking it counts.
- **Ship updates move one number along** (Junkyard Raft and Turtle Ship are now 0.4.7).

## 2026-12-23 (the owner and Corvin: Schooner, Bomb Ketch and ship levels, 0.4.5)
- **The sea stays the same as a ship levels up** (the owner: "Yes build please", to Corvin's question). Reason: the levels are the reward for the grind. A harder mode can come later.
- **Prices are the ideas page's:** 250 and 400 for the ships, 60 to 300 a level. Reason: the owner picked them there.
- **The Schooner's Harpoon Line starts at level 3, not the draft's 1.** Reason: with level 1 the bot won 5 of 24 runs. Its 80 hull, which the owner was told, stays.
- **The Bomb Ketch has 160 hull, not the draft's 130.** Reason: the bot won 9 of 24 runs with 130, too few for the dearest ship.
- **One attack of Fort Barnacle takes at most 30% of a light ship's hull** (24 for the Schooner). Reason: the rule that three hits never sink a full ship (BOSS-23) must hold for 80 hull too. Nothing changes for the other ships.
- **Refund All pays for levels but not ships.** Reason: the ideas page said so, and buying a level then needs no "are you sure?".
- **The save keeps, for each ship, the list of prices paid for its levels.** Reason: one record gives both the level and the refund, so they can't disagree. Older saves need no change.
- **The Ships screen is a row to swipe along.** Reason: five cards don't fit side by side on a phone, and more ships are coming.

## 2026-12-23 (the owner and Corvin: the Ghost Admiral, 0.4.4)
- **The second whirlpool boss is the Ghost Admiral, and keeps that name for now** (the owner: "Build ghost ship and let's keep it that for now"). Davy Jones stays an idea for a boss of his own.
- **It has a second strike, the shells, that the draft didn't have.** Reason: with one strike it only ever did the same thing while solid; lanes ask you to sit still between them, shells ask you to keep moving.
- **Where it comes back shows as a red circle, not the draft's pale ring.** Reason: being there costs a hit, and red water always means that.
- **Its health is 1.2 times the whirlpool's number,** set so the bot's Sloop wins about half its leg 2 fights. Reason: it can be hit most of the time, unlike the Kraken's head.
- **Ship updates move one number along** (Schooner and Bomb Ketch are now 0.4.5). Reason: this boss took 0.4.4.
- **The storm ring holds Fort Barnacle in fully,** and a ship pushed by a boss can't be pushed past it. Reason: Jack saw the fort poke 3 px out in 0.4.3.

## 2026-12-23 (Corvin: building Fort Barnacle's new fight, 0.4.3)
- **The quiet moment at the start is 3 seconds, not the draft's 2, and the banner is gone when it ends.** Reason: 2 seconds is too short to read it, and at 5 it covered the first warnings.
- **Its attacks have their own file, `web/engine/fort.js`,** and use the whirlpool's arena and warnings. The angry face and its icon are gone; the shell now shows how far the fight is: whole, cracked, broken open with fire inside.
- **The bot dodges what shows on the water,** 0.3 seconds after it shows, like a person. Reason: the old bot only circled, so it could not tell us whether the fight is fair.
- **The bot runs' "ship held still" alarm counts only the open sea.** Reason: in an arena the bot may wait on purpose, and nobody moves for the first 3 seconds; there is no crowd there to hold it.
- **Fort Barnacle has 24,000 hit points, up from 9,000.** Reason: with no escorts to soak up shots, the bot sank it in about a minute; now its fights average about 2 minutes 20, and the target is 2 to 4 minutes.
- **The Brigantine has 150 hull, up from 125.** Reason: it won less often than the free Sloop, mostly because it sank on leg 2. It now wins 53% (59 of 120 with 140, 63 with 150). That is just under its 55% to 60%, but the bot never aims its bow gun, so a person should do better.
- **The rules draft moved into `docs/RULES.md`** and `docs/fort-barnacle-rules.md` is gone, as planned there.

## 2026-12-22 (the owner: Fort Barnacle's new fight)
- **The arena's storm ring only stops ships, like a rock; it never hurts.** Reason: the owner's answer, and the same as their rule for rocks.
- **The boss no longer gets angry after 150 seconds; three stages by its health make it harder instead**. Reason: the owner agreed that it should depend on how you fight, not on the clock.
- **It is built after the whirlpool, on the whirlpool's arena and attacks.** Reason: the owner said to keep that order, and both fights need the same parts. Rules: BOSS-8 to BOSS-25.

## 2026-12-22 (Corvin: the whirlpool, 0.4.2)
- **The whirlpool is built before Fort Barnacle's new fight, not after it.** Reason: the owner said "Build the whirlpool". The round arena (`web/engine/whirl.js`) and the attacks that show on the water first (`web/engine/attacks.js`) are written for any boss, so Fort Barnacle's fight can use them next.
- **The Kraken has 1000, 2400 and 3800 hit points by leg**, down from the draft's 1200, 4000 and 7000. Reason: with the draft's numbers the bot won 12 of 23 fights on leg 1, 4 of 21 on leg 2 and 3 of 18 on leg 3; now it wins 19 of 30, 15 of 30 and 11 of 21 with the Sloop.
- **The first set of arms waits 2 seconds more before striking.** Reason: the banner covers the middle of the screen for its 3 seconds.
- **The rules draft moved into `docs/RULES.md`** (section 10) and `docs/whirlpool-rules.md` is gone, as planned there.

## 2026-12-22 (Corvin: four more foes, 0.4.1)
- **Starting numbers for the War Drummer, Bomb Barge, Snapper Turtle and Crab Nest** (FOE-21 to FOE-24). In the wave tables they take the place of some Raiders and Crabs, so the wave rates stay the same; nests and their crabs come on top.
- **Bombs show a ring for their whole flight, and any ship can sail out of it, even from a standstill in seaweed** (a data check). Reason: the owner wants attacks that light up first; the new boss will use the same bombs and rings.
- **The WAVE-10 test counts two seeds together.** Reason: with the new table, seed 1 alone landed 4.4 standard deviations out on one count; over 12 seeds the shares were right (1 miss in 1,116 checks). The limit itself is unchanged.

## 2026-12-22 (the owner: the whirlpool, and what comes after it)
- **The whirlpool gets built:** a random boss on each leg, fought alone; a win gives everything it sucked up plus the boss's loot, a loss sends you back alive with nothing. Rules draft: `docs/whirlpool-rules.md` (now in `docs/RULES.md`, section 10); the choices marked (pick) there are Corvin's and Skua's. Reason: the owner's idea, and they said to start.
- **Corvin: it is built after the 0.4.2 boss arena and uses the same arena and attacks.** Reason: both need them, and 0.4.1 is being built now.
- **Fort Barnacle stays the last boss and the Kraken becomes the first whirlpool boss.** (Corvin's reading; the owner then said yes.) Until now the Kraken was planned as a random last boss (0.4.3). Reason: the owner put Fort Barnacle at level 3 and the other bosses in whirlpools.
- **A whirlpool fight lasts 75 seconds at most** (WHIRL-12). Reason: the owner: "75 is fine let's see how it goes". Look at it again after they play it.
- **The owner's other ideas are on the Lab wall in crows-nest-hq and are not started:** more bosses, rogue wave, tornado, breakable spiky rocks, caves on foot, a start island and more Shipyard upgrades.

## 2026-12-22 (the owner and Corvin: the big fleet, 0.4.0)
- **All 6 ships, 4 kinds of upgrade, 8 foes and 2 bosses from the Lab's idea page get built.** Reason: the owner ticked every one. Prices and numbers there are first guesses, to be tuned.
- **Corvin: they go out as small updates, in the order in `docs/ROADMAP.md`, foes first.** Reason: each one changes how hard the game is, so each needs its own bot runs.
- **The owner: at most 4 upgrades bought at each port, rerolls included** (SHOP-7). Reason: buying 4, rerolling and buying 4 more was too strong.
- **The owner reported that turning right pauses the ship; Corvin: no turn stops it any more** (MOVE-3, MOVE-11, MOVE-12). The engine treated left and right the same, so nothing right-only was reproduced. Three causes were fixed: a U-turn passed through a standstill, the pad's centre stayed behind when the thumb went past its rim, and an iPhone may take a swipe from the left edge for "go back" (a guess: we have no iPhone to check on).
- **The owner: crowds may push big ships less, the Frigate included**, before the Galleon is built.
- **The owner: boss fights should have their own arena and several attacks that show on the water first** (a charge, rings of shots and others). Corvin: it comes right after the next four foes, before the new ships; the plan is in `docs/ROADMAP.md`.
- **Corvin: the Swivel Gun's damage is doubled** (4 to 8, and +2 instead of +1 at levels 2 and 5). Reason: it did 2% to 3% of the damage for the bot, and 821 in the owner's winning run against 33,304 for Chain Shot, and it is the Brigantine's second weapon, so the paid ship won less often than the free one.
- **Corvin's starting numbers for the Ghost Ship, Thieving Gull and Moon Jelly** (FOE-18 to FOE-20): the ghost and the jelly take the place of some Rowboat Raiders in the wave tables, so the wave rates are the same as before; the little jellies (about 9% of the foes in six bot runs) and one gull every 40 s come on top. A sunk gull gives everything back.

## 2026-12-22 (the owner and Corvin: seaweed, rocks and islands, 0.3.3)
- **Seaweed, rocks and islands go in now** (TERR rules, `docs/RULES.md` section 10). Reason: the owner missed rocks and islands (this phase had put them off) and had the idea of seaweed that "slows down everything that passes through it". Asked, they said "Go ahead with all 3".
- **Rocks and islands stop ships and never hurt.** Reason: owner: "Hitting rock should just stop me and the enemy not hurt."
- **Corvin's readings, for the owner to change after playing:**
  - Foes' cannonballs stop at rocks and islands; the player's fly over. Reason: cover for the player, and guns that aim themselves shouldn't waste shots on a rock.
  - Foes can't push the ship in seaweed. Reason: a slowed ship, above all the Frigate, could otherwise be pinned by a crowd.
  - The 40% slow, the sizes and how many there are on each leg. Reason: starting values; the bot's wins stay in target with them.
  - Every gap is wider than the boss, and foes sail round. Reason: nobody can get stuck, and hiding behind an island isn't a way to win.
- **Their places come from the run's seed square by square, not from the run's random streams.** Reason: the sea has no edge, and the same seed must give the same sea however the ship sails (DET-4).

## 2026-12-22 (the owner, after beating 0.3.x: colours, rerolls and ship prices, 0.3.2)
- **The player's ship and the gems look the same on every leg** (RUN-11). Reason: the owner liked the new look of leg 2, but the ship and gems changing colour was "a continuity error". They are painted in the Sunny colours on every sea; the paint and flag the player chose stay true too. Everything else still changes with the leg.
- **One Shipwright reroll at each port** (SHOP-5, `shop.rerollsPerPort`), for 5 gold. Reason: the owner found that plenty of gold bought endless upgrades: "re-rolls should be given once and then that's it". Corvin read "once" as once per port visit. `shop.rerollStep` is gone, as there is no second reroll to price.
- **The ship prices stay for now (150 and 350) and go up later.** Reason: the owner wants a game to grind for. How ships are upgraded and priced is a separate task for another day.

## 2026-12-22 (the owner, Skua and Tern: the boss's anger, 0.3.1)
- **The owner asked for "a clear warning, and limit how hard it can hit".** Reason: Petrel saw long boss fights end in one or two hits (one touch did 149) with nothing on screen to explain it.
- **Skua: the boss gets angry once, with set numbers** (damage × 1.3, speed × 1.75, a volley every 3 s; BOSS-4). Reason: × 1.25 every 30 s had no limit, so a long fight ended in a hit nobody could survive.
- **Skua: after 7 minutes a squall wears the hull down** (BOSS-6), 1 hull a second and 1 more every 15 s. Reason: the growing anger was what made every fight end; without it a ship that only flees could stall for ever. The squall ends the fight bit by bit, adds no foes, and is announced 10 s before.
- **Skua: warnings are words in the place of the boss's name, with no banner** (BOSS-7). Reason: banners cover the ship on a small phone.
- **Corvin: Skua's first numbers stand; the Frigate at 70% bot wins (target 60% to 65%) is accepted for 0.3.1.** Reason: over 120 seeds a ship the Frigate won two more runs than in 0.3.0, a volley every 2 s changed nothing (83 wins both times), and 160 hull instead of 175 took it to 66%, a gap too small to be sure of. Look at its hull again when its crowd problem is settled (`docs/PLAYTESTS.md`).
- **Tern's readings, for Skua to confirm:**
  - "1 more a second" is one more `boss.squallDamagePerSec`, so that one number scales the whole squall.
  - The boss's age is counted in whole play ticks from the tick it spawns. The volley timer runs on when anger starts and is measured against `boss.enrageVolleySec` from that tick. Shots already flying keep their damage.
  - The squall doesn't shake the screen or flash the ship white. Reason: it would do so on every tick until the end.
  - The boss's name now sits above its health bar (it was beside it), so the longest warning fits an iPhone SE and the bar keeps its length.
  - The angry face stays through the storm warning and the squall, because the boss is still angry.

## 2026-12-22 (Skua and Corvin, balance pass 2)
- **Evolving needs level 6, chests drift to the ship at 140 px/s and come in with the storm, and cards favour what is aboard × 3.** Reason: with 10 weapons and 12 crew the bot evolved something in 1 run of 120. 140 is faster than any ship can sail (124, a Sloop with Sailmaker 5 and Sail Cloth 3; the trials ran at 120); at 40, chests trailed the ship at the boss and never opened.
- **Softer legs 2 and 3** (hit points × 2.1 and 2.7, leg 3's rate × 1.7), **a livelier middle of leg 1, and the boss enrages after 150 s.** Reason: the bigger card pool cut the bot's wins from 44% to 23%, and a run without an evolution needs a fair chance.
- **Thunder Battery (+1 shot, ring of 10) and Starfall (+1 flare, star 25, 2 s burn) are toned down.** Reason: started evolved, they sank the boss in about 65 s, against 104 to 202 s for the others.
- **Hulls: Brigantine 125 hull; Frigate 175 hull, radius 9.** Reason: at the first numbers the bigger ships won no more than the Sloop; with 135 and 190 the Frigate won 77%, too easy.
- **The doubloon target is now 50 to 70 a run** (was 30 to 60), with slightly smaller coins from Fire Ships, Pirate Sloops and Sea Serpents. Reason: the old target was set before there were 500 doubloons of hulls to buy. The owner's prices and conversion are unchanged.
- **All of Tern's 2026-12-22 readings are confirmed by Skua,** except two about the Shipyard from 0.2.2 that the 0.2.8 `paid` record replaced (refunds at today's prices; ranks above the maximum not refunded).
- **A new version's files are always fetched afresh** (`cache: 'reload'` in `web/sw.js`). Reason: Petrel found that a phone holding the browser's own copy of the old files could fill the new version's cache with them and stay on the old game.
- **0.2.5 to 0.2.8 were never published on their own.** They go out together as 0.3.0. Reason: the live game would have got harder until the balance pass.

## 2026-12-22 (Tern, tests for balance pass 2)
- **A test about behaviour sets the numbers it needs or reads them from the data; only the checks against `docs/RULES.md` hold the real numbers.** Reason: 13 tests broke when Skua tuned, though nothing they check had changed.
- **Those checks now read more of `docs/RULES.md`:** the foe table (gems and coins too), the hull table, leg 1's wave table and the on/off values. Reason: the foe numbers were copied into the test, and `storm.pullsChests` wasn't checked at all.

## 2026-12-22 (Tern, rules for the balance pass)
- **Three rule changes from Skua, built with neutral values:** EVO-1 (`evo.weaponLevel`, 8), CHEST-5 (`chest.driftPxPerSec`, 0) and STORM-2 (`storm.pullsChests`, false). Reason: the bot evolved something in 1 run of 120, because few chests are opened after leg 1 and few weapons reach level 8. With these values runs are the same as before, tick for tick; Skua sets the real ones after trials.
- **Readings, for Skua to confirm:** a chest inside the pickup radius flies in (CHEST-1) instead of drifting. The storm pulls the chests on the sea when it starts; one dropped later only drifts. An evolved weapon has its level-8 stats even if it evolved at level 6.
- **`npm run playtest -- --bot recipe` sails with a bot that goes for one evolution** (`tools/recipe-bot.js`). Reason: the plain bot picks almost at random, so it can't show how often a player who wants an evolution gets one. The target is kept in the tool, never in the run. It takes any card of the target weapon first, then any card of the partner, also when that half is already good enough; if every card would give the last crew slot to someone else, it skips.
- **The fingerprint now also covers a hook's `whip` and a flare's `star`, and a test fails if any evolution clock leaves it** (`gatherIn`, `ramWait`). Reason: Jack's review. Fingerprints of runs with those evolutions differ from 0.2.8's earlier ones; the runs themselves don't.
- **`--patch` stops on a key that isn't in the data.** Reason: a typo used to run a whole trial on unchanged data.

## 2026-12-22 (Corvin, after Jack's review of the hulls)
- **A damaged save whose list of hulls is missing gets its bought hulls back from `paid.hulls`** (META-7 says so now, with the `paid` record). Reason: a bought ship should never be lost when the save still shows it was paid for.
- **Don't make a Shipyard rank cheaper without thinking of old phones.** A phone still running a game cached before 0.2.8 refunds ranks at the old, higher prices, and that code can't be changed any more. Reason: Jack's review.
- **GOLD-4's test lets through only the words "stripes" and "stripesAtSailmaker"** (a sail pattern), and checks that names like `stripeSession` are still caught. Reason: the first version let some payment names pass.

## 2026-12-22 (Tern, hull classes, looks and paint)
- **Readings of META-4, META-7, HULL-1 to HULL-6 and LOOK-1 to LOOK-3, for Skua to confirm** (no rule's meaning was changed):
  - **Refund All pays back what was really paid, not today's prices** (META-4: "all of it, of the doubloons spent"). The version 2 save has one more key than META-7 lists: `paid`, the doubloons paid for each rank and each hull. This settles the gap noted under "Tern, the Shipyard" below.
  - **A rank with no record is worth what the old games charged** (`save.oldCosts` in `web/data/meta.js`: a frozen copy of today's Shipyard costs, never to be changed). Every game up to 0.2.6 charged exactly that, so a version 1 save is right even if its phone first updates after a price change.
  - **If a `maxRanks` is ever lowered, the ranks above it are still paid back** when their price was recorded.
  - **Only looking at a version 1 save writes nothing.** It becomes version 2 at the first change (a run's end, a buy, a refund, a pick or paint).
  - **A hull this game doesn't know (from a newer game) stays in the list of owned hulls**; it just can't be picked here.
  - **A hull that costs 0 is owned from the start**, and the first of those (the Sloop) is the one to fall back on.
  - **The Sloop reads `ship.*` and `run.startWeapon`** (HULL-3); a data check keeps `hulls.sloop` equal to them.
  - **Between runs the picked ship is shown plain**, on the title and the Ships screen; the parts of LOOK-1 show only in a run.
  - **In port a new part shows after Cast Off** (LOOK-2: the tick after the upgrade, when play goes on).
- **An older cached game is safe on a version 2 save.** 0.2.4's `save.js` copies every key it doesn't know and keeps the higher version number, so hulls, paint and `paid` survive its banking, buying and refunding. What it buys or refunds isn't in `paid`, so this game makes `paid` fit the ranks each time it reads the save. A test runs the real 0.2.4 code (`tests/fixtures/save-0.2.4/`).
- **Buying a ship has a confirm step** ("Not now" in focus, the 0.4 s tap lock before and after). Reason: hulls can't be refunded.
- **`meta.refundHulls` (false) is the owner's open question 2 as a switch.** On, Refund All also sells back the bought hulls at the price paid, and the confirm step no longer says a ship can't be sold back. Question 1 (prices) is `hulls.*.price`.
- **The ship is drawn as the hull with its parts laid over it, all painted ahead with the leg's sea.** Reason: no picture has to be made when the look changes, so there is no stutter. A new paint or hull gives the old one's pictures back. The white hit flash is shared by every colour.
- **The title shows the picked ship beside the name, and the sea behind the title, Ships and Shipyard screens has no ship.** Reason: the old one sat behind the words and buttons, where nobody could see its paint.
- **`?hull=<key>` starts a test run in that hull** (nothing is banked). The bot sails the Sloop unless told otherwise.
- **The GOLD-4 check no longer trips on the word "stripes"** (it still finds the payment company's name). Reason: `look.stripesAtSailmaker` is Skua's key for a sail pattern.
- **`web/styles.css` and the Ships screen's layout are Tern's plain version of the Shipyard's style**; Heron may restyle them.

## 2026-12-22 (Tern, the seven new evolutions)
- **Readings of EVO-8 to EVO-14, for Skua to confirm** (no rule's meaning was changed):
  - **The first bolt is ready the moment the Storm Parrot forms; the first gather comes 45 s later** (EVO-8). Only the gather says "from when it evolves". Both clocks run on over a port stop, since they count play ticks.
  - **A foe hooked when already within `stopPx` is whipped at once** (EVO-9). GUN-15's drag starts and ends on that tick, so the hook (60) and the whip (40) land together.
  - **A hook that sinks its foe, or strikes the boss, sets off no whip** (EVO-9): no drag began. So the whip hurts the boss only when a dragged foe ends up beside it.
  - **A foe sunk by a weapon and passed by the storm wall on the same tick is the wall's** (EVO-9, STORM-5): it drops nothing, as before, and sets off no whip.
  - **Hooks and flares already out when their weapon evolves stay plain** (EVO-9, EVO-14, GUN-11): what a hook or flare does is fixed when it is sent. Boarders are the exception the rule names.
  - **"The first foe that touched" is the first in the foe list** (EVO-11): all touches in a tick happen together. The fan points at it even if the ram has just sunk it.
  - **A touch while the fan reloads isn't saved up** (EVO-11). The foe is still rammed.
  - **All five Starfall flares are aimed, not only the two extra** (EVO-14): "each comes down where one of the toughest foes was". With fewer than five foes in view, the rest follow the spiral.
- **The rope has its own two palette slots (`C`, `D`), through `art/tools`.** Sunny and dusk look as before; on moonlit it is a warm cream. Reason: it was faint there, and lightening the shared sand slots would have changed the crates and the sand too.
- **A stopped foe's picture holds still, and it shows the anchor instead of the slow marker** (art/README.md, "Markers").
- **`?weapon=stormParrot` starts a run already evolved** (also in a list). An evolution and its base weapon count as one. `npm run playtest -- --evolved all` starts runs with each evolution, the usual Deck Cannons and the recipe's crew member at level 1.
- **With 10 to 12 rows the results table closes up its lines** (`web/styles.css`, Heron's file, one rule). Reason: 12 rows can now really happen, and they ran off an iPhone SE.
- **EVO-1's old test now checks the first two recipes, and new tests check all nine**, also against the table in `docs/RULES.md`. Reason: the list grew as the rules say; nothing else in that test changed.

## 2026-12-22 (Tern, Harpoon Line, Boarding Crew, Signal Flares)
- **Readings of GUN-15 to GUN-17, for Skua to confirm** (no rule's meaning was changed):
  - **A foe already within `stopPx` when it is hooked is only hit** (GUN-15): the drag ends on the tick it starts, so nobody it overlaps is hurt.
  - **A recycled foe loses its hook and its boarder** (GUN-15, GUN-16, FOE-6). The hook lets go; the boarder leaps on from where his foe last was, or goes home. In play a foe that far off has already gone past `recallPx`.
  - **A dragged Sea Horse doesn't sway** (GUN-15, FOE-8): the sway is its own movement, so the pull replaces it. The swing's clock runs on.
  - **A boarder left at home waits for the next full cooldown** (GUN-16). If 3 are ready and 1 foe is near, 1 leaps, the cooldown restarts, and the other 2 wait for it. A boarder who comes home waits too.
  - **A boarder's damage is fixed at each leap, not once for the whole trip** (GUN-11), but `aboardSec`, `leapPx` and `recallPx` are read as they are now, so a level taken while he is out counts at once.
  - **A flare keeps the stats it was fired with** (GUN-17): a later level doesn't grow a patch that is already burning. The first flare goes up at once, like the first keg.
  - **Hooks and boarders remember their foe by its id, never by its place in the pool.** Reason: a sunk foe's place is used again, and nothing may carry over to the new one.
- **A hook that strikes the boss, sinks its foe or hits one too close to drag shows for 0.22 s where it struck.** Reason: with nothing to drag, the throw would otherwise be over before the eye caught it.
- **The six weapon pictures are staged** (`tools/weapon-checks.js`): a set crowd, then the game held still at a good moment. The Swivel Gun's crowd starts farther off, because it fires only ahead and the ship was hidden by the foes beside it.
- **Nothing was tuned.** Which weapons look weak or strong is in `docs/PLAYTESTS.md`, "The six new weapons and four new crew (0.2.6)", for the balance pass.

## 2026-12-22 (Tern, new weapons and crew)
- **Readings of GUN-11 to GUN-14 and CREW-6 to CREW-9, for Skua to confirm** (no rule's meaning was changed):
  - **A slowed foe that is recycled stays slowed** (GUN-14, FOE-6): a slow is a timer, and timers carry over (FOE-17).
  - **A slow that has run out never blocks a weaker one.** "At least as strong" compares `slowPct` only, so an equal or stronger chain also replaces a longer slow with its own shorter one.
  - **Sway is slowed as movement, not as a timer:** a slowed Sea Horse swings as often but not as wide (GUN-14, FOE-8).
  - **A foe exactly at ± `arcDeg` counts as ahead** (GUN-12).
  - **Iron Figurehead also cuts the boss's enraged damage** (CREW-7, BOSS-4): the cut comes after everything else.
  - **Tiny adding-up errors are cleaned** (to a millionth) in XP and the Quartermaster's fraction, so 25 gems at +8% are exactly 27 XP. Nothing is rounded otherwise.
- **`?weapon=<key>:<level>` starts a run with that weapon instead of the Deck Cannons** (a list works). Like `?god` and `?leg` it is a test run, so nothing is banked.
- **The Swivel Gun and Grapeshot show one muzzle flash a volley, not one a ball.** Reason: 8 flashes on one spot would cover the ship and use up the effects pool.
- **Chains are drawn over the hit sparks.** Reason: a chain in a crowd vanished under its own sparks.
- **The results screen's two boxes no longer stack on small phones** (`web/styles.css`, Heron's file: `flex-wrap` dropped, the table keeps its width). Reason: with 8 weapon rows the title and buttons ran off an iPhone SE. **For Heron:** once every weapon can evolve there can be 12 rows, and those run about 7 px off an iPhone SE.

## 2026-12-22 (Tern, legs 2 and 3)
- **Readings of WAVE-10 to WAVE-13 and RUN-11, for Skua to confirm** (no rule's meaning was changed):
  - **A swarm's ring point is drawn even if the caps then skip every member** (WAVE-13, DET-4). A swarm foe whose `firstLeg` is later than the leg never comes, and then nothing is drawn (WAVE-9).
  - **Every member is checked against the same coverage**, the one measured at the start of the tick; only the count of foes alive grows as members appear.
  - **Member 0's angle, 0°, points east**, and angles turn clockwise on screen, whichever side the swarm comes from.
  - **A swarm comes only on the exact tick of its time.** One due on the tick a Storm Front begins would still come; the data check keeps every time earlier than that.
  - **The Port Buoy arrow is part of the HUD, so it stays Sunny** (RUN-11, STORM-8); the buoy itself is on the sea and takes the leg's colours.
  - **The sea behind the port, the results and the title keeps the colours of the leg last sailed**, since the colours change at Cast Off. A new run begins in its first leg's colours.
- **The next sea is painted ahead in port, up to 4 ms a frame, and Cast Off only swaps it** (`web/js/seas.js`). The old sea is then freed a few sprites a frame. Reason: painting all 552 pictures at once took about 140 ms on a 4 times slowed computer, and freeing them all at once still cost 50 to 80 ms. Now Cast Off drops no frame there. A sea is about 1.5 MB with the shared white hit flashes, and at most two are held. A sprite missing from the list in `render.js` still draws, but the browser check fails because it was painted late.
- **The mark where a Mortar shell will land is pale on the dark seas** (the palette's foam colour). Reason: a dark shadow couldn't be seen there.
- **The moonlit stone ramp (`m M n N`) is lighter again.** Reason: the player's cannonball was the faintest thing on the moonlit sea (Jack's review of the art). The same slots colour sharks, whales, kegs' bands and blast smoke, which gain a little too. Sunny and dusk are unchanged. `web/art/palettes.js` is edited by hand; no art tool builds it.
- **WAVE-8's test is replaced by WAVE-10's, because the rule was replaced.** The old test compared minute 0's rate and mix and then checked that each newcomer came within 2 minutes. The new one compares all 5 minutes on all 3 legs, and counts what really spawns against each row's shares.
- **WAVE-9's two tests now read each leg's own table, elite and swarm** instead of leg 1's table plus newcomers, and also check that a whale put in leg 2's mix or swarm never comes.
- **CAP-1's test raises leg 3's own spawn rate**, not leg 1's, because leg 3 no longer reads leg 1's table. What it checks is the same. The wave tests' ship no longer levels up (`xp.first` is huge in their own copy), so no picker can stop a long check.
- **The whole-run numbers are Skua's to judge in the balance pass**, not tuned here: `docs/PLAYTESTS.md`, "Legs 2 and 3 (0.2.4)".

## 2026-12-22 (Heron, Content phase art)
- **The Content art goes into the existing sprite files (`icons.js`, `weapons.js`, `effects.js`), unused until Tern hooks it up; the five Shipyard icons are the exception, live since 0.2.3.** Reason: no new files under `web/`, so the offline list and the version stay as they are. How to draw each piece is in `art/README.md`.
- **Three new palette slots at the end (`7` foe shot rim, `8` tarred hull, `9` pirate sloop edge).** In sunny they equal the ink and line colours, so sunny looks exactly the same. Reason: on the dark seas the pirate sloop and its cannonballs nearly vanished, and lightening the shared ink or line slots would have washed out every other sprite.
- **Some moonlit and dusk colours are lighter (iron, reds, wood; the whale on dusk; sand on moonlit). The water stays as it was.** Reason: only what was hard to see was changed, so the night and dusk moods stay.
- **Mast Breaker's chain is its own 27 px drawing, not the small one scaled 1.5 times.** Reason: a part-pixel scale breaks up pixel art.
- **Burning patches are a ring of low flames, mostly clear, drawn under the foes.** Reason: many can overlap, and foes must stay readable.
- **Storm Parrot's bolt is blue-white; Starfall lands as a gold star.** Reason: they can't be confused with the storm wall's yellow lightning or a keg blast.
- **The Spyglass icon is the view through a glass; the Shipyard's Long Glass is a telescope on a tripod.** Reason: the Lookout already has the hand telescope.

## 2026-12-22 (Tern, the Shipyard)
- **Readings of section 8, for Skua to confirm** (no rule text was changed):
  - **Refund All pays at today's prices** (META-4). The save holds ranks, not what was paid (META-6), so this is exactly what was spent only while the costs stay the same. If the balance pass changes a cost, ranks bought before it refund at the new price; decide then whether the save should also hold what was spent.
  - **A rank over the max counts as the max**, in a run and in a refund (META-3). Lowering a `maxRanks` later would lose the doubloons spent above it.
  - **An upgrade this version doesn't know has no effect, isn't refunded, and stays in the save** (META-6). Reason: it comes from a newer version.
  - **A replay needs the ranks as well as the seed and inputs** (DET-7, RUN-9). `results()` now carries `ranks`; the results screen shows only the seed.
  - **The Shipyard works on pages opened with test options.** It spends real doubloons there; only the test run's own doubloons aren't banked (RUN-8).
- **The bot sails with 0 ranks**, in `npm run simulate`, `npm run playtest` and `?auto=1` (even if the phone's save has ranks). Reason: balance numbers stay comparable. `--ranks` turns them on for a playtest.
- **A change is written, read back and only then shown.** If that fails, nothing is bought or refunded. A run's doubloons that can't be saved read "not saved", and the bank shown is what the phone holds. Reason: the screen must never promise doubloons a reload would lose.
- **Shipyard buttons ignore taps for `levelUp.inputLockSec` (0.4 s) after each change**, as in the tavern; Back always works. Reason: a double tap must not buy twice.
- **`web/data/meta.js` still has a comment saying every rank is 0 until this screen exists.** It is Skua's file, so it is left for Skua to update.

## 2026-12-22 (Tern, the tavern)
- **Readings of section 7, for Skua to confirm** (no rule text was changed):
  - **Leave during a High Tide play cashes out** (TAV-10, HT-6): the same Cash Out, with the same fair rounding; the button then reads "Cash out and leave", and the port screen says what was paid. Cast Off and Quit do the same. Reason: PORT-4 says nothing is lost by leaving.
  - **Leave on a Free Upgrade keeps its cards waiting** at that port (WHL-3, PORT-4). The Tavern button opens them again. Casting off without picking gives the first card; the screen says so. The Shipwright doesn't sell while cards wait, so a card can't go stale.
  - **The stake limit uses the gold held when the stake is placed** (TAV-4), so the Wheel needs 75 gold and High Tide 25.
  - **Family mode** (TAV-11, off): the games play the same, but gold, hull and upgrades never change, since the chips are worth nothing. Stake limits still follow the ship's gold, as TAV-4 says, so a ship with under 25 gold can't play; Skua may want a fixed pile of chips.
  - **Free Upgrade cards** use the level-up weights (LVL-4) and are drawn when the wheel is spun (TAV-6). "Hull is full" and "pool is empty" are also read at the spin.
  - **Pots show two decimals**, though the exact pot can have more. A cash-out chance that isn't certain never shows as 0% or 100%: it reads "under 1%" or "over 99%" (HT-3, HT-6).
  - **Even splits:** Long-k goes Higher too, like Safe-k (TAV-13 names only Safe-k's tie). The bot stakes `tavern.minStake`.
- **The whole-run bot stays out of the tavern**, in `npm run simulate`, `npm run playtest` and `?auto=1`. Reason: today's balance numbers stay comparable.
- **The whole deck is shuffled when the stake is placed**, and guesses only turn cards. Reason: TAV-6.
- **Whole-number draws use a new `randInt`** (`web/engine/rng.js`), which throws back the few raw draws that would make some results likelier. Reason: the shown odds equal the real odds exactly (TAV-5), up to the generator itself.
- **Pots switch to BigInt when stake × factors would pass 2^53.** Reason: HT-5's exact maths at any amount of gold.
- **The wheel always stops on the middle of its slice**, and with reduced motion it doesn't turn at all. Reason: TAV-6 (no near-misses). `wheel.spinSec` 3 and `wheel.spinTurns` 4 are new prototype values for Skua to confirm.
- **Tavern play buttons ignore taps for `levelUp.inputLockSec` (0.4 s) after each change**, and a held key doesn't repeat; Leave and Back always work. Reason: a double tap must not stake or guess twice.
- **A Shipwright offer shows the level it would give now.** Reason: a Wheel upgrade can raise an item already on offer.
- **PORT-3's test and the browser check no longer expect "coming later"**; they check that the tavern is open. Reason: it is built.

## 2026-12-22 (Skua, content rules)
Spec only; rules, numbers and IDs are in `docs/RULES.md` section 10. All are Skua's starting choices inside the owner's approved scope.
- **Not-built rules and numbers sit in their own section, outside the main Starting values table.** Reason: the data test checks every row there whose file exists, so early rows would fail; Tern moves each row as it is built.
- **Legs 2 and 3 get their own wave tables** (WAVE-10 to WAVE-13): leg 2 is night-sea creatures with a shark shoal, leg 3 is pirates and fire ships with a fire fleet. One twist each, both the same small swarm rule, and swarms obey the owner's caps. `leg.rateMult` and `leg.hpMult` are unchanged and apply once, on top of the tables. Reason: each leg feels different while the difficulty stays near 0.2.0's (120 bot runs on a scratch copy: 43% wins, 0 / 25 / 43 sunk by leg; 0.2.0 was 56%, 0 / 20 / 33; the target is 35% to 55%).
- **All six deferred weapons and all four deferred crew come in; none left out.** Reason: the owner approved the full lists, and each could be made simple. The Swivel Gun fires straight ahead, because Deck Cannons now do the "nearest foe" job it had in the Lab pitch.
- **Seven new evolutions: one for each new weapon, plus Storm Parrot. None for the Mortar.** Reason: a recipe for every weapon keeps picks exciting, but the Mortar already does about half the damage where it's carried.
- **Boarding Party keeps boarders aboard without a time limit; it doesn't turn foes to your side** (the Lab pitch's idea). Reason: foes fighting foes needs foe-against-foe checks, too heavy for 200+ on a phone.
- **New weapons draw no random numbers**, and each does at most a few grid lookups a tick. Reason: seeds stay easy to replay and the phone stays fast.
- **Iron Figurehead is a percentage (6% a level), not −1 per hit; the Quartermaster only raises coin gold.** Reason: most hits are 3 to 5 damage, so −5 would nearly end them; a reroll per port would do nothing on leg 3.
- **Hulls: Sloop free, Brigantine 150, Frigate 350 doubloons.** Bought hulls start one upgrade ahead and are tougher, slower and wider. Refund All leaves them owned. Reason: a choice, not a ladder; and a child tapping Refund All shouldn't lose a ship. Both are open items for the owner in `docs/RULES.md`.
- **Looks follow upgrades with the parts already drawn; paint is one sail colour and one flag and trim colour, free, for all hulls. Sail patterns come from the Sailmaker, not paint.** Reason: no new ship drawing is needed, and the two don't fight over the sails.
- **Tern's STORM-8 reading confirmed:** the 16 px is measured to the arrow's outer edge. No rule text changes.
- **The balance list from 0.2.0 is written down, not acted on** (section 10, "For the balance pass"). Reason: the full card pool changes every number.

## 2026-12-22 (Corvin, Content phase)
- **The Content phase starts, and Corvin works through it item by item without asking at each step.** Owner: "start the content phase and keep going". The plan is Phase 3 in `docs/ROADMAP.md`. Questions only the owner can settle still go to the owner.
- **The tavern comes first, then the Shipyard.** Reason: their rules are already written and agreed, so Tern can build while Skua writes the rules for the rest.
- **The hull classes are part of this phase, last of the builds.** Reason: the owner put them after the vertical slice (2026-12-20), and they are bought in the Shipyard, which has to exist first.

## 2026-12-21 (Tern, release 0.2.0)
- **STORM-8's 16 px is measured to the arrow's outer edge, not its centre.** `buoyArrow` in `web/js/hud.js` takes the sprite's reach from its anchor (`box`, by default the drawn `portArrow` in game px), so the whole arrow sits `hud.buoyArrowInsetPx` inside the screen edge and the safe areas. Reason: the rule says the arrow sits 16 px inside the edge "and inside the safe areas"; measured to the centre, the 3× arrow (35 CSS px wide) reached 3 px into the safe area (Petrel's slice playtest, problem 2). The data value is unchanged; the rule text needs no change, so this is a reading for Skua to confirm. The STORM-8 test now checks the whole sprite.
- **The Shipwright's offer cards share the safe width** (`flex: 1 1 0; min-width: 0`, the row stretched to the screen's safe-area padding; `max-width` 172 px kept). Reason: four fixed 21vw cards were 796 px on an iPhone 15 against 734 px of safe width (hard rule 7). The smallest CSS change, made by Tern with Corvin's leave for this release (Heron owns `web/styles.css`; Heron may restyle it).
- **The banners show only during play.** The banner's time left is the state; a pause, picker, chest or turn-your-phone screen hides it and its 3 s wait. Reason: Petrel's note 7 ("Paused" sat on the banner's edge); hiding it while its clock is stopped matches how it already counted only play time.
- **The release notes are a "What's new" section in `README.md`.** Reason: the game has no What's New screen or changelog yet; a screen would be a new feature outside the phase.

## 2026-12-21 (Petrel, slice playtest)
- **The slice walk's screenshots are made only with `SHOTS=1`** (`SHOTS=1 npm run test:e2e`). Reason: a plain test run then doesn't rewrite the PNGs in `art/review/shots/` every time.
- **The new e2e check stays red until the two layout problems are fixed** (the Shipwright under the iPhone 15's notch, and the buoy arrow 3 px into the safe area at 3×). Reason: the task says to report real problems and not to weaken a check; hard rule 7.
- **The slice walk's iPhone 15 runs at 2× (`deviceScaleFactor` 2)**, as the task asks for its screenshots; the Pro Max runs at 3×, so the 3× drawing scale is still checked. Reason: one screenshot size for the owner's review page, and both scales still covered.

## 2026-12-21 (Skua, balance pass 1)
- **Balance targets for the bot (Skua's starting choice):** it wins 35% to 55% of whole runs, losses spread over legs 2 and 3 (leg 1 stays gentle: it's the family's first leg and the bot never sinks there; a new player still can), leg 3's worst coverage nearer 30%, a 2 to 4 minute boss fight. Reason: fair for a decent player, a real risk at each later leg, and the boss a climax rather than a formality. The bot stands in for a decent family player; a person may do better or worse. Numbers in `docs/PLAYTESTS.md` ("Balance pass 1", 60 seeds).
- **XP curve 6, 4, 0.35 → 3, 1, 0.3** (`xp.first`, `xp.growth`, `xp.curve`; XP-4's example now reads 3, 36 and 75). Reason: the bot gathers about 34 XP in the first minute (one kill a second) and level 6 cost 79; it now costs 32. Level 6.2 at 1:00 (was 3.8), 13.2 at the end of leg 1, 21.2 at the end of leg 2, 28.7 at the boss (targets 15, 25, about 30). The first minute's waves were not changed: more raiders wouldn't help while the starting cannon sinks one a second.
- **Legs 2 and 3 harder to match the faster levels:** `leg.hpMult` [1, 1.6, 2.4] → [1, 2.4, 3.0], `leg.rateMult` [1, 1.3, 1.6] → [1, 1.6, 1.8]; the leg 2 and 3 newcomers hit harder: Squid and Mermaid touch 8 → 12, Pirate Sloop shot 6 → 10. Leg 1 is unchanged. Reason: with the new curve alone the bot won 27 of 30; leg 2 healed as fast as it hurt, so its losses were near 0.
- **Leg 3's Whale weight 4 → 1** (`waves.newcomers`). Reason: whales were 50% to 68% of the covered screen in leg 3's spikes over 30%; at 600 hit points (the old leg 3 multiplier; 750 after this pass) they pile up. Leg 3 time at or over the 0.25 cap falls from about 2.5% to about 0.5%, worst moment 35.5% (was 41.6%).
- **Fort Barnacle 6000 → 9000 hit points, its shots 8 → 12** (`boss.hp`, `boss.shotDamage`). Reason: a levelled-up ship sank the 6000 hp boss in under 2 minutes; the fight is now 189 s mean (wins: median 185 s, 90 to 240 s for 8 in 10), and the boss sinks 5 of 60 bot runs.
- **Kept, after measuring:** the crate every 25 s and the Salvager's 0.1 (owner's healing pick), the flotsam starting choices (48 to 80 px, at most 2, radius 6, even Salvager steps, sail-over only, crates in the boss fight, none opened at full hull), and the foe caps 200, 220, 240 (owner): a what-if with 200 on every leg gives the same leg 3 worst (34.9% to 35.6%), so caps no longer drive the spikes.
- **Prototype values confirmed as they are** (comments now read "Skua confirmed 2026-12-21"): crowd spacing (`feel` 1.0, `space` 0.95, `neighbours` 8, `strength` 120, `foeMaxStepPx` 1.0, `touchSlackPx` 1), pool limits (`foes` 2048, `shots` 800, `foeShots` 400, `healthPacks` 256, `events` 2048, `kegs` 128, `shells` 128, `parrots` 8, `chests` 32, `shotHitMemory` 8), `hitFlashSec` 0.08, the grid (`cellPx` 32, `bits` 6), Deck Cannons `shotRadiusPx` 3, Powder Kegs `radiusPx` 3, `sternPx` 10, `spreadPx` 8, `chest.revealSec` 3 and `hud.noticeSec` 3. Reason: 0 stuck runs and no full pool in 120 whole runs at the new pace; the screens read fine at 3 s.
- **Tern's readings confirmed as written** (level-ups, chests, the whole run, Flotsam crates): chests open before level-ups; the 0.4 s lock also covers Reroll, Banish and Skip; blast reach, keg fuse from the drop, parrots per foe, spare Mortar shells unfired, weapon-table cooldown cuts, Patch Hull and Banish; an evolved weapon's base never offered again, evolving chests draw nothing, the ring and chain readings, recipes known once both halves are aboard; the leg timer through the storm, storm and buoy sinks not counted, STORM-2 and STORM-6's reach, BOSS-1 and BOSS-3's readings, the boss using FOE-3 and the caps, a loss on a shared last tick, SHOP-4 and SHOP-6; crates with waves off, after the tick's foe spawns and on the boss's first tick, "overlaps" and "full hull", CREW-5 in the sink step with no number shown, the oldest crate replaced. No rule text needed changing for any of them.
- **`npm run playtest` reads `--patch '<json>'`** (a what-if merged into each setup's copy of the data) and now reports the level at the end of leg 2 and at the boss, and hull lost and mended a minute per leg. Reason: balance what-ifs without editing data; hard rule 6.
- **Test changes for the new numbers:** XP-4 and XP-5 expect the new curve's numbers; the foe table check expects Squid and Mermaid touch 12; FOE-4 sets `xp.first` 100 in its own copy so the Fire Ship's gem doesn't level the ship up mid-test; WAVE-8 waits 120 s (was 60) for every newcomer to spawn, since leg 3's whale is now rare. Nothing was skipped or loosened.

## 2026-12-21 (Heron, flotsam crate and Salvager art)
- **The crate is square and pale (sun-bleached boards, a cross brace, a strand of weed); the chest stays wide, dark and gold-banded; the health pack stays a round bubble.** Reason: all three float and are collected, so each needs its own shape and colour at phone size in a crowd.
- **The crate's break-open effect replaces the plain splash on `CRATE_OPEN`** (drawing only, in `web/js/render.js`). Reason: the owner asked for a small puff or splinter effect; the event was already there.
- **The Salvager's icon is a grappling hook (four thin prongs, no stock)**, so it doesn't read as an anchor or as the Carpenter's hammer. Reason: salvage means hauling up wreckage.

## 2026-12-21 (Tern, Flotsam crates and the Salvager)
- **Readings of HEAL-2 to HEAL-7 and CREW-5, for Skua to confirm** (no rule text was changed):
  - Crates come whether or not foe waves are switched on (the unit tests' `waves: false` and the fps checks' foe target): crates aren't foes (HEAL-7).
  - A crate is drawn after all of that tick's foe spawns (elites, tuna, normal spawns), so a tuna due on the same tick always draws first (HEAL-2). On the last leg, a crate due on the tick the boss begins still appears; only the storm stops crates.
  - "Overlaps" (HEAL-5) means the centres are closer than `ship.radiusPx` + `flotsam.radiusPx`; "full hull" means hull at or above max hull. The crate opens in the pickup step; its pack starts inside the pickup radius, so it flies in and is collected a tick or two later, like any pack.
  - CREW-5's repair happens in the sink step and only while the hull is above 0, so a ship that reached 0 earlier that tick stays sunk (RUN-6). It shows no number on screen (0.1 to 0.5 hull is too small to read).
  - The crate pool holds `flotsam.maxOnSea` crates; the oldest is the one that appeared first. Crates are also cleared at Cast Off and when the run ends.
- **The Salvager sits after the Carpenter in `web/data/crew.js`** (the rules table's order). Reason: the table; adding a crew member changes the seeded card draws, so a seed plays differently from 0.1.6 (expected for a new crew member).
- **The Starting values row reads `0.1 (per Salvager level; ...)`** so the data test checks it. Levels are 0.1 × level (even steps), so no separate per-level key was needed.
- **The fingerprint (DET-2) now also reads crates and health packs.** Reason: crates are new run state; packs were missing from it.
- **The bot heads for the nearest crate when it is missing at least half a pack of hull** (`healthPack.hull` ÷ 2), with a pull of 1.5 (`cratePull` in `web/engine/bot.js`, bot tuning, not game data). Reason: a crate does nothing at full hull, and the owner asked for simple, deterministic steering.
- **Stand-ins until Heron's art:** the crate is a plain bobbing brown box with planks (`web/js/render.js`), a crate opening splashes, and the Salvager's card uses the Patch Hull icon (`PLACEHOLDER` in `web/js/icons.js`; a real `salvager` icon wins as soon as it exists).

## 2026-12-21 (owner's healing pick)
- **Healing at sea: Flotsam crates plus the Salvager crew** (options 1 and 4 in `docs/healing-options.md`; the other options are not picked). Owner: "1-4", then confirmed "1 and 4 only" when Corvin asked. Reason: the owner found healing an issue after playing 0.1.4; the bot sank in leg 3 before the boss in most runs. On 30 seeded bot runs the pair took wins from 7% to 27% and reaching the boss from 7% to 43%. Rules: HEAL-2 to HEAL-7 and CREW-5 in `docs/RULES.md`.
- **Starting values:** a crate every 25 s (`flotsam.everySec`) and 0.1 hull per sink per Salvager level (`crew.salvager.hullPerSink`), the values tried in the study. Skua's own starting choices, to tune in the balance pass: crates 48 to 80 px from the ship, at most 2 on the sea (a new one replaces the oldest), radius 6, the Salvager in even steps (0.1 to 0.5), crates opened only by sailing over them (not by shooting), crates kept coming in the boss fight, and no crates opening at full hull. Not every one of these details was in the study's sim, so Petrel re-measures after Tern's build.
- **The crate keys get their own file, `web/data/flotsam.js`** (crates aren't foes). Reason: the project test checks each Starting values row once its file exists, so the new file joins the check when Tern builds it and `npm test` stays green meanwhile. The Salvager's row reads "0.1 per level", which the test skips; Tern makes it a plain 0.1 when adding `crew.salvager` to `web/data/crew.js`, so the test checks it.
- **Leg 3's damage is still part of Skua's balance pass.** With both picks it still deals about 58 hull a minute against about 31 repaired, so healing alone doesn't fix it.

## 2026-12-21 (Heron, art pass 3: the slice)
- **The screens keep the phone's own font.** A pixel title font is bundled only for the owner's review page; using it in the game is the owner's call (studio rule). The pixel look comes from the frames, icons and colours instead.
- **Icons are pixel grids like the sprites** (`web/art/sprites/icons.js`), painted into small canvases by `web/js/icons.js` at a whole number of device pixels per art pixel, so they stay crisp on any phone. Reason: no image files to keep in step with the palette; the same codes swap with the palette later.
- **Card colours say what a card is**: red weapon, blue crew, violet evolution, green supplies. Reason: the picker reads at a glance before the words.
- **Blasts come in two drawn sizes (radius 26 and 34) and the game draws the nearest.** Reason: blast radii grow with levels (24 to 34); one drawing per level would be large, and a few pixels' difference doesn't show.
- **Mortar and keg blasts look different** (sea thrown up vs fire and smoke). The renderer tells them apart by where the blast lands (a mortar shell's target); no engine change. Fort Barnacle's shots are told from the sloops' by radius (`boss.shotRadiusPx`).
- **Sinking animations are built from each foe's first frame** (`art/tools/arms.js`), so every foe has one and a redrawn foe gets a new one on rebuild. Reason: art pass 3's list put sinking first; built frames cost no hand drawing per foe.
- **The storm wall is a repeating storm tile at part strength with billows along the line and lightning now and then.** Reason: foes under the storm must still show (the wall sinks them, STORM-4).
- **`web/js` changes for this pass (Tern owns `web/js`; approved for this task):** `render.js` draws the new sprites (kegs, parrots, shells, blasts, chest, storm, shots, sinking) in place of the plain shapes; `main.js` puts icons on the cards, offers, chest, banners and results, shows gold and sunk as numbers beside their icons, and marks the HUD in a storm; new `icons.js` paints the icons. No engine or data change.

## 2026-12-21 (Tern, the whole run)
- **The leg's sea phase is a `phase` in the run state: "waves", then "storm" (legs 1 and 2) or "boss" (the last leg).** The port is an engine mode like the picker (`mode` "port", no ticks; PORT-1), with `command(s, 'buy' | 'lock' | 'shopReroll' | 'repair' | 'tavern' | 'castOff', k)`. The run ends in `mode` "over" with `ending` "victory", "sunk" or "quit", and `results(s)` gives the RUN-9 numbers. Reason: the engine decides every result (hard rule 1); the screens only show them.
- **The Storm Front starts with a 3-second banner, not a screen, and play goes on under it** (`hud.noticeSec` 3, prototype value, Skua to confirm); Fort Barnacle gets the same banner. The old "Leg survived" screen is gone. Reason: STORM-1 to STORM-4 keep the wall moving from storm start, so stopping play there would be a pause the rules don't have. The banner keeps the id `legend`, so Petrel's e2e layout check still checks it.
- **Readings of the rules, for Skua to confirm** (no rule text was changed):
  - The leg timer keeps counting through the storm (RUN-3: play ticks). Elites still due when the storm or the boss begins never come.
  - Foes sunk by the storm wall or cleared at the buoy don't count as "foes sunk" in the results; the boss does.
  - STORM-2 pulls in gems, coins and health packs, not chests. Anything still on the sea when the leg ends (drops from the storm itself, a chest) is gone at Cast Off ("a clear sea", PORT-3). The ship starts the next leg at the sea's centre.
  - STORM-6 also clears foe cannonballs. A chest reveal or level-up that comes on the buoy tick shows first; then the port opens.
  - BOSS-3: the first shot of each volley flies straight at the ship; the volley clock starts at spawn, so the first volley comes `boss.volleySec` after it.
  - The boss uses FOE-3's touch cooldown, pushes the ship like any foe (FOE-2), counts toward the caps and coverage, and drops nothing.
  - BOSS-1's escorts use the last minute of the leg's table plus the leg's newcomers, at `boss.escortRatePerSec` with no `leg.rateMult` and no lulls. Tuna keep coming (FOE-15).
  - If the hull reaches 0 on the tick the boss sinks, the run is a loss (RUN-6: "at once").
  - SHOP-4's "still in the pool" matches an offer by its kind and item: a locked weapon-level offer carries over as the level now due; one that was banished or maxed out is dropped. When the pool is smaller than `shop.offers`, spots stay empty (never fill-in cards, SHOP-1).
  - SHOP-6: Repair is refused (and costs nothing) at full hull; a repair that would go past max hull costs the full price.
  - RUN-9's damage per weapon counts the hit points a hit actually removed (not overkill), and "per second" is over the time that weapon was aboard. An evolved weapon has its own line from the moment it evolved.
- **The save** (META-6, `web/js/save.js`, the only file that touches storage) is `{ version: 1, doubloons, ranks }` in localStorage under `broadside.save` (`save` in `web/data/meta.js`). Version 0 (a bare number, or no version) is migrated; a save that can't be read is kept as `broadside.save.unreadable`, never wiped. Doubloons are banked, then the results show (RUN-8). New runs read the ranks (META-5, RUN-2); they stay 0 until the Shipyard is built. Reason: owner's scope (no Shipyard screen, no export); RUN-10 (no mid-run save).
- **`web/data/shop.js` and `web/data/meta.js` hold the RULES "Starting values"** for the Shipwright and doubloons (the project test checks them), including the Shipyard table for later.
- **The "Leg 2 preview" and "Leg 3 preview" buttons are gone**; `?leg=2` or `?leg=3` starts a run on that leg for testing. Reason: the real run reaches those legs.
- **Jack's #12 notes:** (1) kegs blow one at a time again (last in the pool first), each blast landing before the next keg looks, so a plain keg whose foe another keg just sank stays afloat; a Blackpowder Wake chain still goes off at once. (2) a chest picked up on a leg's last tick shows its reveal (the storm or boss begins under it; at the buoy the port waits for it). (3) the chest reveal's clock counts only while it is on screen (`revealTick` in `web/js/chest.js`), so turning the phone upright doesn't close it. (4) the evolution words are built from the data (`cooldownMult` 0.5 gives "twice as often").
- **The bot plays whole runs** (`web/engine/bot.js`): in a storm it sails for the buoy; in port it repairs below 60% hull, buys affordable offers (a seeded pick by kind, its own generator) and casts off; against the boss it circles at about cannon range. `npm run simulate` and `npm run playtest` now play whole runs (worker threads) and report how runs end; their per-leg tables come from the legs a run reaches.
- **DET-2's test plays whole bot runs on 40-second legs with an 800 hp boss**, five seeds twice. Reason: full-length whole runs would make `npm test` take minutes; `npm run simulate` plays full-length ones. The old RUN-3 test's "legEnd" stand-in now checks that the Storm Front begins (STORM-1).

## 2026-12-21 (Tern, chests and evolutions)
- **The chest reveal is an engine mode, like the picker.** Collecting a chest decides and applies its reward at once (CHEST-2, CHEST-3) and queues a reveal (`s.reveals`); at the end of that tick `mode` becomes "chest" and no ticks run (CHEST-4, MOVE-10, RUN-3). `command(s, 'closeChest')` ends the shown reveal; the next chest's reveal or a waiting level-up follows. Reason: the engine decides every result (hard rule 1); the screen only shows it.
- **Chests open before level-ups.** If a chest and a level-up land on the same tick, the reveal shows first, then the picker (whose cards are dealt after the chest's upgrade). Reason: the chest's reward is already applied, so the cards must see it. Skua to confirm.
- **The reveal ends by itself after `chest.revealSec` (3 s, prototype value, Skua to confirm)**, or at once with one tap anywhere on the screen, or Enter/Space (CHEST-3). It has no input lock: skipping is harmless because the reward is already applied. Reason: CHEST-4 says "until the reveal ends or is skipped"; the rules give no length.
- **Readings of the rules, for Skua to confirm** (no rule text was changed):
  - Once a weapon evolves, its base weapon is never offered again (cards, chests, and later the shop), even with a free weapon slot (EVO-3: the evolved weapon "replaces" it). In the run state it is `{ id: 'thunderBattery', from: 'deckCannons' }` with no level.
  - An evolving chest draws nothing from the loot stream (EVO-2: the evolution comes "instead of" the normal reward).
  - Thunder Battery's ring starts at the ship's heading and counts every volley it fires (each side's volley with side cannons, GUN-S3). Ring balls use the battery's own damage, range, speed and pierce.
  - Blackpowder Wake's chain is a chain reaction: a keg set off by another sets off the kegs within `chainPx` of itself, all in the same tick; armed or not.
  - A recipe is known (EVO-7) from the moment both halves are aboard; it stays known after it evolves.
- **GUN-S3 is done with EVO-5** (the ring fires in "sides" mode too), since it is the same code. Reason: GUN-S3 waited only for evolutions.
- **New prototype values, marked "(prototype value, Skua to confirm)"**: `chest.revealSec` 3, `limits.chests` 32. The evolved weapons' display names (`evo.thunderBattery.name`, `evo.blackpowderWake.name`) are text, from the rules.
- **The bot closes every chest reveal at once and steers for chests like any pickup** (`web/engine/bot.js`), so `npm run simulate`, `npm run playtest` and the browser's `?auto=1` keep going, deterministically.
- **Chests are drawn as a plain box with a blinking lock** in `web/js/render.js`, and the reveal is a plain screen (`#chest` in `web/index.html`, styled in `web/styles.css`) until Heron restyles them. Reason: no sprites exist yet.

## 2026-12-21 (Tern, level-ups and weapons)
- **The picker is an engine mode.** `step()` runs no ticks while `mode` is "levelUp" (MOVE-10, RUN-3); the picker's cards, rerolls, banishes and banished items live in the run state, and `command(s, 'pick' | 'reroll' | 'skip' | 'banish', card)` changes them. `pendingLevels` counts the level-ups still to pick, including the one shown. Reason: the engine decides every result (hard rule 1); the screen only shows it.
- **The 0.4 s input lock (LVL-1) is kept in real time on the browser side** (`web/js/picker.js`), because no ticks run in the picker. It also covers Reroll, Banish and Skip, not only the cards and keys, so a steering thumb can't skip a level by accident. Reason: the rule's purpose; Skua to confirm.
- **Readings of the rules, for Skua to confirm** (no rule text was changed):
  - A Powder Keg or Mortar blast hurts a foe whose body reaches within `blastPx` (centre distance ≤ `blastPx` + the foe's radius), like a cannonball's overlap (GUN-5).
  - A keg's `fuseSec` counts from when it drops, not from when it arms. Kegs drop every cooldown with or without foes near (GUN-6 names no target rule).
  - The Parrot's `bodyPx` is its body radius. `hitIntervalSec` is per parrot and per foe: two parrots can each hit the same foe.
  - With fewer foes in range than shells, the Mortar fires one shell per foe and the spare shells are not fired (GUN-8 says "one per foe").
  - Cooldown cuts in a weapon's own level table (Deck Cannons L4, Kegs L5, Mortar L5) change that weapon's base cooldown; CREW-3's cuts and floor are the crew's and the Shipyard's.
  - Patch Hull never repairs above max hull. Banish removes that weapon or crew member for the rest of the run, whether the card was "new" or a level.
  - A level-up on the very tick a leg ends opens no picker yet; it stays queued (the Storm Front item decides what happens there).
- **Shipyard ranks count as 0** (`s.shipyard`, all zeros) until the Shipyard is built in the Content phase; stats already add them in (CREW-2, META-5). Reason: owner's slice scope (Corvin's plan, 2026-12-21).
- **New prototype values, marked "(prototype value, Skua to confirm)"**: `weapons.powderKegs.radiusPx` 3 (keg body), `sternPx` 10 (how far behind the ship kegs drop), `spreadPx` 8 (gap between kegs dropped together); `limits.kegs` 128, `limits.shells` 128, `limits.parrots` 8. Reason: hard rule 3; the rules give no number for these.
- **Side cannons work behind `gun.mode` "sides"** (GUN-S1, GUN-S2), so GUN-10's switch needs no code change; GUN-S3 waits for evolutions. Reason: GUN-10 is in this item.
- **The bot picks cards with a seeded rule** (`botPick` in `web/engine/bot.js`): new weapon 4, weapon level 3, crew 2, Patch Hull 1 (3 when the hull is below half), Gold Pouch 1, drawn from its own generator seeded by the run seed and the picker's number. It never rerolls, banishes or skips, and never draws from the game's streams. `botInput` carries the pick, so every `step(s, botInput(s))` loop keeps going. Reason: `npm run simulate`, `npm run playtest` and the e2e checks must keep finishing, deterministically.
- **Kegs, parrots, Mortar shells and blasts are drawn as plain shapes** in `web/js/render.js` until Heron draws them. Reason: no sprites exist yet; drawing only.

## 2026-12-21 (Corvin, Phase 2 plan)
- **The vertical slice keeps the owner's scope: one full sea leg with real art, a port and the boss** (owner, 2026-12-20; `docs/RULES.md` intro). To reach the port and the boss the run frame is built as the rules already say (`run.legs` stays 3): leg 1 gets the full finish, and legs 2 and 3 use today's preview waves until the Content phase. The tavern games and the Shipyard also stay in the Content phase; the Tavern button says "coming later". Reason: the owner said "start vertical slice and keep progressing" on 2026-12-21; this is Corvin's plan for the owner's scope, not a new owner decision.
- **Every change under `web/` bumps the version, data files included.** Reason: broadside #9 changed `web/data/waves.js` without a bump, so phones that had cached 0.1.0 would have kept the old foe caps. 0.1.1 fixes that.

## 2026-12-21 (owner, lower foe caps)
- **The foe cap (`caps.maxAlive`, CAP-1) changes from 200, 250, 300 to 200, 220, 240 by leg.** Leg 1 stays at the 200 the owner agreed to, and the cap still grows each leg (the owner's 2026-12-20 decision). Reason: Petrel's playtest found leg 3 coverage reaching 44.7% against the 0.25 cap (CAP-3), because the herd of up to 300 sails into view after spawning has stopped. The owner picked this option (B) over 140/150/160 (fixes coverage but the bot almost never sinks) and 200/180/160 (drops the growth). Corvin's what-if (50 seeds, starter cannon, no level-ups): worst coverage leg 1 24.7%, leg 2 27.3%, leg 3 33.0% (over 0.25 for 0.3% of leg 3, at most 4.8 s); bot sunk 15, 12 and 31 of 50. Revisit once level-up cards exist.

## 2026-12-21 (Tern, review follow-ups)
- **Unreadable saves: up to `save.unreadableKeep` (3) copies, numbered** (`broadside.save.unreadable`, then `.unreadable.2`, `.unreadable.3`); a fourth drops the oldest. A save that is valid JSON but not an object or a bare number (`null`, `[]`, `"x"`) counts as unreadable. Reason: Jack's review; nothing is overwritten unkept, and storage can't grow without limit.
- **Test runs don't bank.** A run started with `?god=1`, `?auto=1`, `?leg=2` or `3`, or `?target=` leaves the save untouched, and the results say "test run, not banked". `?seed` and `?debug` still bank. `npm run check:browser` now tests real banking on a plain `?seed=4242` run that the check moves to leg 3 itself. Reason: Jack's review; test play must not change the family's doubloons.
- **Blast events carry their source in `k`** (the `s.dmgIds` index) and **foe shots carry `kind`** (the foe type that fired them); the renderer draws from these, not from where a blast lands or a shot's size. The fingerprint (DET-2) is unchanged: it doesn't read either field. Reason: Jack's review.

## 2026-12-21 (Petrel, coverage playtest)
- **`npm run playtest` and `npm run test:e2e` are separate from `npm test`.** `npm test` stays unit-only and fast. The playtest takes about 20 minutes on 4 cores, and the e2e check needs the preinstalled Chromium. Reason: keep the gate (`npm test` and `npm run simulate`) quick and browser-free; Petrel runs these for playtest reports.
- **The playtest tries other settings on a copy of the data** (caps off, lulls off, and the what-ifs `gate20` and `alive60`); the data defaults are never changed. Reason: CAP-6 and WAVE-7 exist for this comparison, and hard rule 6.
- **The e2e check emulates the iPhone's notch** by setting the page's safe-area variables (`--safe-l` and the rest in `web/styles.css`) to the iPhone's landscape insets (59 px each side, 21 px at the bottom). Reason: Chromium has no notch, so `env(safe-area-inset-*)` is always 0 there.
- **`tools/browser-kit.js` holds the browser helpers** (a phone-like page that records errors and remote requests, and the bot fast-forward). `tools/browser-check.js` and `tests/e2e/` both use it. Reason: reuse Tern's smoke-check code rather than copy it.
- **A run that drifts between Chromium and Node is reported, not failed**, in `npm run test:e2e`. Reason: DET-2 holds within each engine, and making runs match across engines is an engine change for Tern and Skua to decide.

## 2026-12-20 (publishing)
- **GitHub Pages workflow added** (`.github/workflows/pages.yml`, the same shape as Kit's Color Splash): every push to `main` runs `npm test` and `npm run simulate`, then publishes `web/` to GitHub Pages. Pull requests run the tests only. Reason: the owner played 0.1.0 inside the claude.ai viewer, which "wasn't full screen", and asked to get it "pushed to git". Pages lets the game be added to the Home Screen and play full screen and offline. Publishing needs the owner to switch it on (Settings, Pages, Source: GitHub Actions), and the repo is private, which Pages only supports on a paid GitHub plan.

## 2026-12-20 (Tern, first playable build)
- **Playwright 1.63.0 is a pinned dev dependency** (the version preinstalled here), used only by `tools/browser-check.js` (`npm run check:browser`). No runtime dependencies. Reason: CLAUDE.md's stack names Playwright for browser checks; pinning to the preinstalled version means no browser download. Petrel owns `tests/e2e/`; the tool is a smoke check, not the e2e suite.
- **Drawing: a game-pixel buffer copied to the screen at the biggest whole-number scale that still shows the whole 360 × 165 reference view.** The buffer covers the full screen, so a phone may show a little more sea than the reference view (on an 844 × 390 iPhone at 3× the scale is 7 and the view is 362 × 168; at 2× it is 4 and 422 × 195). The simulation only ever uses the reference view (DET-6). Reason: crisp pixels with smoothing off and no black bars.
- **Touch damage cooldown is per foe** (FOE-3: "a foe ... at most once per 0.5 s"), not a ship-wide safe time like the Lab prototype's. Reason: the rule's wording; Skua to confirm.
- **Foes stop at the ship's edge** instead of sailing over it; a foe within `crowd.touchSlackPx` (1) of touching counts as touching, and only foes pushed inside the edge by the crowd push the ship (FOE-2, capped at `crowd.maxPushPx`). Diving mermaids and tuna pass under the ship and never push it. Reason: the rules don't say how close foes come; this keeps the ship visible in a crowd. Skua to confirm.
- **Mermaid dives start every 5 s from spawn** (at 5, 10, 15 s ...), each lasting 1.5 s (FOE-11). Reason: the rule's "every 5 s ... first dive starts 5 s after she spawns"; Skua to confirm.
- **A leg that reaches 4:30 ends on a "Leg survived" screen** for now, in place of the Storm Front and the boss (next phase). Reason: stay inside Phase 1.
- **Leg 2 and Leg 3 preview buttons** on the title screen start a run on that leg, so the owner can see the later foes (squid, mermaid, pirate sloop, whale) before the full run exists. Reason: the owner asked to play with the new art; these use the existing leg rules (RUN-4, WAVE-8) and add no new rules.
- **Prototype numbers with no RULES key live in `web/data/`, marked "(prototype value, Skua to confirm)"**: crowd spacing, the cannonball radius (3), pool sizes, the grid, the hit flash, and `waves.leg1.elite` (which foe is the elite). Reason: hard rule 3; Skua owns the numbers.

## 2026-12-20 (owner's answers to Skua's questions)
Reason for items 1 to 8: the owner's answers to Skua's 8 open questions in `docs/RULES.md`. They replace the "leaning" and "proposal" entries further down.
1. **3 level-up cards.** Lucky Doubloon now gives extra level-up rerolls (+1 per crew level, `crew.luckyDoubloon.rerollsPerLevel`) instead of a chance at a 4th card. Owner: "Yes but lucky crew member allows for reroll of the options."
2. **Gold to doubloons as proposed:** 10 sea gold = 1 doubloon at the run's end, kept even if you sink, ×1.5 for a win. Owner: "yes".
3. **Wave and screen limits agreed:** 200 foes, a quarter of the screen covered, a 15-second calm after every 45-second surge. The owner agreed to 200 and to more foes as the player progresses. Skua's starting numbers for that growth: the foe cap goes up by leg (200, 250, 300), and the coverage cap stays at a quarter so the screen never fills; both are to tune in playtests. Owner: "sure and as player progresses more enemies can show".
4. **Cannons fire all around (decided, no longer a leaning):** each shot aims at the nearest foe whichever way the ship points. Side cannons stay in the rules only as an unused data switch. Owner: "cannon shoots at closest enemy regardless of where ship is pointing".
5. **Storm Front ends legs 1 and 2**, plus a small arrow at the screen edge pointing to the port buoy while it is off screen (STORM-8; Heron draws it). Owner: "sure, also a visual small arrow of where the port is on the screen would be good".
6. **Tavern v1: High Tide and the Wheel**; Bones, the Shell Game and the Bounty Wager later. Owner: "yes great".
7. **The tavern uses gold** (Family mode off by default). Owner: "yes agree".
8. **Keep the Lab pace** (level 6 at about 1:00) for the first playtest. Owner: "yes".

Also from the owner's art notes the same day:
- **Wider view (Skua's pick, for the owner to confirm).** The rules' reference view changes from 288 × 132 to 360 × 165 world px (same shape, 25% wider and taller than the rules' old view), so everything looks smaller. The pass-1 art page the owner saw was drawn at 256 × 128; Heron's pass-2 page will show 360 × 165 for the owner to confirm. Coverage cells grow from 4 to 5 px so the grid stays whole (still 72 × 33 = 2,376 cells). Ranges were not retuned; Petrel checks the pace with the new view. Reason: owner: "feels zoomed in a bit, we can make everything a bit smaller."
- **More enemy types, appearing as the run goes on:** Sea Horse, Crab and Tuna from leg 1; Squid, Mermaid and Pirate Sloop from leg 2; Whale on leg 3. Tuna never attack: they swim past and drop a health pack (+20 hull) when sunk. Each has one simple trick (FOE-8 to FOE-16, HEAL-1). Reason: owner asked for "squid, crabs, mermaids, sloops, whale, sea horses, tuna (drop health pack and don't attack)". Starting numbers are Skua's, to tune in playtests.
- **Enemies don't need red.** Nothing in the rules required it. Reason: owner: "No red not required."
- **Ship variants and upgrades: decided, after the vertical slice.** The owner agreed to Skua's recommendation, all three kinds: hull classes (for example Sloop, Brig, Frigate, each with its own hull, speed and look) unlocked with doubloons in the Shipyard; the ship's look changing during a run as upgrades stack (more guns on deck, bigger sails, a figurehead); and paint and flag colours as free cosmetic picks. v1 keeps one ship; the rules for classes come after the vertical slice (one full sea leg). Heron draws the looks first; Skua then writes the classes as rules (Skua's recommendation). Reason: owner's answer, "Yes ship upgrades that way, after the first sea leg".

## 2026-12-20
- **Leaning: cannons fire all around the ship, not only from the sides** (the owner's preference, not final: "I prefer all sides I think"). The Lab demo already plays this way; the Lab pitch had side cannons. Skua writes the rules this way, and the owner confirms after playing it. Reason: owner's note after playing the demo and reading the pitch.
- **Playtests must consider waves.** In the Lab demo the screen filled with enemies (its waves ramp to 900 alive by 2.5 minutes; it was a tech test, never tuned). Owner's words: "When play testing we need to consider waves." Petrel measures screen coverage in every playtest. *Proposal for the owner, not yet decided:* Skua suggests limits on enemies on screen and on screen coverage, with breathing gaps between surges, in `web/data/`. Reason: owner's playtest note.
- **Name: "Broadside" is a working title.** The owner doesn't love it, and if the cannons fire all around it fits less. A name search and a check for similar existing games is running in the Lab. Reason: owner asked.
- **Folder layout follows the Lab tech plan:** the game lives in `web/` (the only folder GitHub Pages serves), with the pure core in `web/engine/` and numbers in `web/data/`. Reason: Jack's review; keeps docs, tests and art work files off the public site.
- **Greenlit, with its own room and repo.** Team: Skua, Heron, Tern, Petrel. Reason: owner's call after the pitches, demo and art options.
- **Pixel art, style A "Sunny Tropics"** as the base; B "Moonlit Curse" and D "Dusk Squall" could be used for different levels. The owner liked the Lab concept but wants much better pixel art: Heron's first job. Reason: owner's call.

## 2026-12-18
- **Solo game.** One player, one ship. Reason: owner's call.
- **Sideways only on phones.** Held upright, the game asks you to turn the phone. Reason: owner's call; PokéSurvivor plays this way and it works.
- **Floating thumb pad.** It appears wherever the thumb touches, anywhere on screen, drawn on top of everything. Reason: owner's description of how it should feel. (Lab design adds: a tap on Pause still pauses.)
- **Computers: arrow keys now, a plugged-in controller in a later build.** Reason: owner's note. (Lab design adds WASD.)
- **Gambling with in-game gold only**, odds shown, plays capped, nothing to buy. Reason: Lab design and studio choice for a family game (not an owner decision; the owner hasn't objected).
- **Original game.** PokéSurvivor was studied for how it works, never copied (its code license is noncommercial). Reason: studio rule.

## Where the Lab work lives (`blackcrowx00/crows-nest-hq`)
- Design research: `lab/pitches/pirate-roguelike-design.md`
- Tech design and build plan: `lab/pitches/pirate-roguelike-tech.md`
- Visual pitch page: `lab/pitches/pirate-roguelike-pitch/`
- Playable prototype (our own code): `lab/prototypes/pirate-roguelike/`
- Mockups and pixel-art style options: `lab/mockups/pirate-roguelike/`, `lab/mockups/pirate-pixel-art/`
