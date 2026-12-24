# Lima Pendekar: progress

The plan is `docs/gelanggang-moba.md`. Read this note first, and update it last.

**Working now:** nobody. Phase 1 was finished by Claude Code on 2026-12-24 and waits for the owner to play it.

## Finished

- **Phase 1, one good offline match.** Everything in its "Build" list, on both layouts.
- Try it: open `index.html`, turn the home screen to GELANGGANG RIMBA, play, Lima Pendekar 5v5, START MATCH.
- Checked on 2026-12-24:
  - `node tools/sim-moba.mjs 400`: average 10:15, 6% reach 13:00, River 52%, first tower wins 56%, experience 65%, never stuck over 2 s.
  - Bots over 40 matches: a lane has a hero of its team 91% of the time from 0:40 to 4:00; 94% head home when under 25% health; three or more of a team stand together 78% of the time after 8:00, against two early on; 44 skills a hero.
  - `node tools/test-moba.mjs`: 33 checks. `node tools/test-arena.mjs`: passes, and a duel against the AI opens.
  - 30 of 30 matches through the real screen ended properly with no errors. Sprites, textures and listeners were the same after match 1 and match 20, and the farm save did not change.
  - One full match in real time by touch events alone, and one by keyboard and mouse alone. A bot made the choices and every choice went through the real controls.
  - All eight screen sizes in section 10, and five sizes while resizing in a fight: no overlaps, nothing off screen, no text under 22 px.
  - Offline from `file://`, from the folder and from the single file.
  - Chrome 159 and Edge 159 on Windows.
- Speed with ten heroes in one ring, on an Intel Core i5-10500 with its built-in UHD 630: 0.5 ms a step, 3 ms of processor time a frame, 236 frames a second at 1920 x 1080 on High with the browser's limit off.

## Next step

1. The owner plays it, on a computer and on a phone, and says what to change.
2. Measure on a real phone: step time (`LC.game.scene.getScene('Moba').stepMs`) and frame rate on Medium and Low.
3. Then Phase 2A, only when the owner asks. Start with Awang Semaun: only his name, role and job are in `moba-data.js` so far, and his frames go in `moba-art.js`.

## Decisions made

- Holding Attack while walking stops the hero only for the wind-up. Walking without Attack breaks off the blow.
- Skills do not hurt towers or the Tiang Seri.
- The 200 shared manik for a knockout goes to the helpers, or to the finisher if nobody helped.
- Laskar do three times the damage to towers and the core (`siege`), or matches ran too long. They also attack a hero within 62 px when nothing else is near. A fallen tower gives its team 80 experience. The core has 3300 health.
- The thorn trap is sprung by heroes only, hurts everyone inside and lasts 5 s. Undur hops away from where you aim.
- The range of a circle skill is measured to the circle's centre.
- Offline the player is always on the River team.
- Clicking a skill button with the mouse aims by itself.
- Balik sits where the battle spell will be on the keyboard layout until Phase 2B, so there is no gap.
- No scoreboard button yet: it is on the Phase 2A list. The result screen has the table.
- The match hides the scene it came from. A paused scene is still drawn by Phaser, and that doubled the cost.

## Known problems

- **No real phone was tried.** With this computer slowed down four times, a step took 3.3 ms (limit 8) and a frame in the ten-hero fight 19 ms on Medium. Slowed six times, Low ran at 26 frames a second, under the wanted 30. Slowing down a computer is only a guess at a phone.
- 60 frames a second was not seen with the eye: browsers on this computer stop at about 33, even on an empty page.
- Not tried: Firefox, Safari, iPhone, the Android app, a real touch screen, a 120 or 144 Hz screen.
- Nobody has listened to the sounds or judged the balance by playing. The balance numbers are bots against bots.
- The game's font draws 5 like S and 2 like a mirrored S. It is the same in the rest of the game, but health and seconds matter more here.
