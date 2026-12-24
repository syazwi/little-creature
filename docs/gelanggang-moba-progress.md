# Lima Pendekar: progress

The plan is `docs/gelanggang-moba.md`. Read this note first, and update it last.

**Working now:** nobody. Phases 1 and 2A are finished. Everything is on the branch `feature/lima-pendekar`: not pushed, not released.

## Finished

- **Phase 1, one good offline match**, on both layouts.
- **Phase 2A, heroes and jungle.** Awang Semaun, Pelita, Sang Kancil, Kesuma and Sang Bualang; no hero twice on a team; the jungle camps; sea ghosts and Sorakan; the Gergasi with its gong and march; bushes; bots that use all of it; the scoreboard (Tab, or the button beside the menu).
- Try it: open `index.html`, turn the home screen to GELANGGANG RIMBA, play, Lima Pendekar 5v5, START MATCH.

## Checked for Phase 2A, 2026-12-24 and 25

- `node tools/sim-moba.mjs 400 9001`, on matches that were not used for tuning:

| | Result | Wanted |
|---|---|---|
| Average length | 9:53 | 8:00 to 11:00 |
| Reaching 13:00 | 7% | under 10% |
| River wins | 50% | 45 to 55% |
| First tower's team wins | 68% | 55 to 70% |
| Lowest hero's experience at 6:00 | 68% of the highest | 65% |
| Hero wins | 45% (Badang, Kesuma) to 53% (Belalang, Pelita) | 43 to 57% |
| Hero picks | 10 to 15% | at least 5% |
| Both teams contest the giant | 100% | 60% |
| A step with ten bots | 0.56 ms | under 2 ms |

- One hero against one, equal level: light heroes beat each other in 7.7 to 12 s at level 1 and 5.9 to 8.5 s at level 5. The fastest anyone can remove a full-health hero is 5.5 s.
- `node tools/test-moba.mjs`: 52 checks. `node tools/test-arena.mjs`: passes, and a duel against the AI opens.
- 16 of 16 matches through the real screen, each hero twice, ended with no errors. Sprites, textures and listeners were the same after match 10 and match 16, and the farm save did not change.
- One full match in real time by touch events alone, and one by keyboard and mouse alone, each four taps or clicks from the home screen. A bot made the choices and every choice went through the real controls.
- Every hero's two skills can be aimed by dragging and fired by touch while Attack is held.
- All eight screen sizes with the scoreboard open, and five sizes while resizing in a fight: no overlaps with buttons, nothing off screen, no text under 22 px.
- Tab held, let go, held while another window opens, and held while the menu opens: nothing stays stuck.
- Offline from the folder and from the single file. Chrome 159 and Edge 159 on Windows.
- Speed on an Intel Core i5-10500 with its built-in UHD 630, with ten heroes in one ring, 72 laskar, every tower and every camp up, and the browser's own limit off:

| | Frames a second | A step |
|---|---|---|
| 1920 x 1080, High | 211 | 0.6 ms |
| 2560 x 1080, High | 197 | 0.8 ms |
| Phone size, slowed four times, Medium | 66 | 1.4 ms |
| Phone size, slowed six times, Low | 35 | 2.4 ms |

## Next step

1. The owner plays it, on a computer and on a phone, and says what to change.
2. Measure on a real phone: step time (`LC.game.scene.getScene('Moba').stepMs`) and frame rate on Medium and Low.
3. Then Phase 2B, only when the owner asks. Start with items: `hero.items` and `hero.manik` are already there, and Balik has to give its place on the keyboard layout to the battle spell.

## Decisions made

Phase 1:

- Holding Attack while walking stops the hero only for the wind-up. Walking without Attack breaks off the blow.
- Skills do not hurt towers or the Tiang Seri.
- The 200 shared manik for a knockout goes to the helpers, or to the finisher if nobody helped.
- Laskar do three times the damage to towers and the core (`siege`), or matches ran too long. They also attack a hero within 62 px when nothing else is near. A fallen tower gives its team 80 experience.
- The thorn trap is sprung by heroes only, hurts everyone inside and lasts 5 s. Undur hops away from where you aim.
- The range of a circle skill is measured to the circle's centre.
- Offline the player is always on the River team.
- Clicking a skill button with the mouse aims by itself.
- Balik sits where the battle spell will be on the keyboard layout until Phase 2B, so there is no gap.
- The match hides the scene it came from. A paused scene is still drawn by Phaser, and that doubled the cost.

Phase 2A:

- **The Tiang Seri has 2700 health, down from 3300.** With 3300, 10% of matches reached 13:00.
- Monsters are team 2. The last hit gets the credit. A jungle camp's pay is split between the finisher and teammates within 140 px. Manik from the sea ghosts and the Gergasi goes to the whole team.
- The Gergasi cannot be stunned, slowed or pushed, and stays in its ring. Holding Attack never walks you up to it while it sleeps.
- The friendly giant counts as a laskar for the 35% rule and pays like one. Dusk does not double it.
- Healing or shielding the finisher counts as a help.
- Hangat does not heal Pelita itself. Percik goes through everyone it hits.
- The crocodile backs stay for 1.5 s, and Sang Kancil runs 35% faster on them. His running copy looks real only to the enemy.
- Kunci with nobody in reach spends nothing: the button shakes.
- Towers and laskar also lose sight of a hidden hero. The aim shape never turns gold for a hero hidden in a bush, so it gives nothing away. You turn see-through while no enemy can see you.
- Extra short announcements: a court monster is 10 s away, and your team has won the cheer. "Cheer 40" above your health counts it down.
- Camps are small triangles on the minimap. The scoreboard shows the seconds until a knocked-out hero is back. On a narrow screen it covers part of the minimap and hides your own score box while it is open.
- Bots fill the jobs left over with heroes that suit them (`suits` in `moba-data.js`): a tank or fighter at the top, a mage in the middle, a marksman or mage with a support or tank at the bottom, and Sang Kancil or a fighter roaming.

## Known problems

- **No real phone was tried.** Slowing down a computer is only a guess at one, and the margin on Low is small.
- Badang against Pelita takes up to 28 s at level 9, and against himself up to 37 s. The plan wanted 24 s at most.
- One bot in 400 matches stood stuck for 2.5 s. The limit is 2 s.
- 60 frames a second was not seen with the eye: the test browser on this computer refreshes about 33 times a second, even on the home screen. The game drew a frame on every refresh.
- Not tried: Firefox, Safari, iPhone, the Android app, a real touch screen, a 120 or 144 Hz screen.
- Nobody has listened to the sounds or judged the balance by playing. The balance numbers are bots against bots.
- The game's font draws 5 like S and 2 like a mirrored S. It is the same in the rest of the game, but health and seconds matter more here.
