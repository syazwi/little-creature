# Home screen: the eagle-eye view

For Codex, from Claude Code, 2027-01-01. The owner asked for this work. The code was read at v3.114.1 (commit `d855072`), so check line numbers before you edit. Claude Code has changed nothing for it yet.

**Goal.** The home screen shows one land from high above, as an eagle sees it. Each game mode is a place on that land. When the player changes the mode, the camera flies to the other place.

**What is decided, and by whom**

- **Owner:** the eagle-eye shot, and that the shot moves when the mode changes.
- **Proposed, no objection:** the owner read the rest as a list (mode cards, bigger phone buttons, a clearer Play button, the effects) and then asked for this file. They did not approve it point by point.
- **Starting values:** all sizes, times and zooms below. Change one when a picture or a test gives you a reason.

The owner has not seen a picture of this yet. **Show them a short GIF for PC and one for phone before you push.**

**Where to work.** Follow `AGENTS.md`. One release: the next free version is 3.115.0, code 218. No 5v5 rule or packet changes, so `VERSION` in `src/moba-net.js` stays 36.

## What is wrong today

Measured on a 1366 x 768 window and an 844 x 390 touch screen:

- **5v5 is hidden.** A new player presses four times: arrow, Gelanggang Rimba, Lima Pendekar 5v5, Play with bots.
- **It is too small on a phone.** The game is 640 px high and is shrunk to 0.61 there. The bottom tabs are 29 px high on the screen, the round buttons 24 px, and the smallest text about 7 px.
- **The side panels are more than half empty.**
- **The fireflies fly over the words.** They are at depth 6 and the menu is at depth 5.

## Part 1. The land and the camera

### A scene of its own

Make `LC.HomeSkyScene` (key `HomeSky`) in a new file `src/scenes/HomeSky.js`. Add it to `index.html`, and to the scene list in `src/main.js` just before `LC.TitleScene`, so that it is drawn underneath. `Moba` and `MobaUI` already work this way. With one scene, every menu, page and banner would have to be hidden from the moving camera one by one.

`Title` keeps the buttons and tells `HomeSky` where to go: `show(mode)` at once, `flyTo(mode)`, and `dive(mode, then)`.

It replaces the dusk sky, hills and river in `Title.create` (`src/scenes/Title.js`), and `buildIsland`, `islandTexture` and `updateChicks` in `src/scenes/TitleLobby.js`.

### Three places

| Mode | Place | What must be seen |
|---|---|---|
| Story | Nenek's farm | house, spirit house, well, crops, chickens, Pelita, the river |
| Lima Pendekar 5v5 | a small battlefield | three lanes, both Tiang Seri, a tower for each side on each lane, laskar walking |
| Duel 1v1 | Gelanggang Rimba | the clay court, the crowd, torches, banners |

- **Angle:** the game's own tilted view from above. Straight down would need all new art.
- **Must-see box:** the important things of a place fit in 620 x 250 world px, so they show on every screen shape. On PC the farm sits between two side panels, so keep its house and crops within 400 px.
- **Starting layout** on a land of 2600 x 1400: farm at (650, 900), battlefield at (1300, 480), arena at (1950, 900). Each flight then goes in its own direction. Clamp the camera to the land, because a very wide window can reach the edge when a flight turns.
- **Between the places:** forest and river from a repeated texture plus single trees. Do not paint the whole land as one big picture.
- **Farm:** start from the object list and `MAP` in `buildIsland` and `islandTexture`, without the cliff.
- **Battlefield:** paint a small one of its own, with the brushes in `LC.MobaArt.brush`. The real map is 1600 x 960, which does not fit this view.
- **Arena:** `paintField` in `src/scenes/Arena.js` and the `arena_villager_*` pictures, which already exist when the home screen opens.
- **Light:** dusk, as now, with warm lamps. The home music and crickets (`setNight(true)`) stay.

### How the camera moves

| Moment | What happens |
|---|---|
| Resting | Zoom 1.5. It drifts round a small oval (about 14 x 8 px in 24 s), like an eagle circling |
| Changing mode | 1.0 s. It rises to zoom 1.0, glides across, and comes down to 1.5. `Sine.easeInOut`, with no bounce |
| A new choice during a flight | It turns at once, from where it is. Never queue flights |
| Pressing Play | 0.45 s dive to about zoom 4 into the chosen place, also when pressed during a flight |
| Coming back from 5v5 or a duel | It starts low over that place and climbs back in 0.6 s |

- **Centre on the clear area,** the space between the top row, the panels and the bottom row. That is not the middle of the screen. Work it out from `lobbyGeo`.
- **Clouds** pass between the camera and the land, faster than the ground, with soft shadows below. They are thickest in the middle of a flight and never rest over the hero. There is no cloud texture yet.
- **A bird's shadow** gliding over the land during a flight would sell the idea at little cost. This is optional.
- **Pixels:** never rest below zoom 1, because small pixels disappear. Look for shimmer while the camera drifts. `Moba.js` uses `setRoundPixels(false)` for its smooth camera.
- **Sound:** `LC.Audio.tap()` on the press, and the existing `wind` sound, softly, for the flight. Pressing quickly must not stack the wind.

### Your hero in each place

- **Story and Duel:** the player's own look, through `showAvatar`.
- **5v5:** the last hero from `LC.MobaStore.load()`, with the chosen aura. For `role: 'own'` show My Hero. For `role: 'lead'` show the last hero.
- **A tap on the hero** plays one short move. For the player, use the `silat_*` poses.
- `Title.wear(id)` is also called from the 5v5 when the look changes there. It must update the hero on the land too. Read `MobaStore` again when the home screen comes back.

**Do not paint the 5v5 picture (`LC.MobaArt.atlas` or `ensure`) here.** It takes 1.9 s on the owner's PC. These work without it:

| Need | Use | Cost on the owner's PC |
|---|---|---|
| Any of the twenty heroes | `LC.MobaArt.actorFrames(kind, 'stand')` | 77 ms for all twenty |
| My Hero | `LC.MobaArt.wira.paint(weapon, look, pose)` | small |
| Flame, ribbon, halo, sparks, rings | `LC.MobaRise.sheet(scene, style, cat, n, hero, time, still)`, with `LC.MobaRise.cat({ kind: hero })` | 8 to 31 ms each |
| Silat poses | `LC.silatArt(scene, look)`, on the first tap | 120 ms |

These are private today. Export them instead of copying them:

- **Lightning Crown aura:** `crown` and `bolt` in `src/moba-art-aura.js`. Its sheet call fails, because its pictures are in the 5v5 atlas.
- **Towers and Tiang Seri:** `drawTower` in `src/moba-art.js`.
- **Laskar:** `picture` in `src/moba-art-laskar.js`.

## Part 2. The menu over it

```
PC      [profile]            Little Creature            [kepeng][places][sound][full]
        [story panel]                                                   [your farms]
                                  the land
        [ Story ][ 5v5 ][ Duel ]                                [ CONTINUE         ]
        [ Character | New Farm | Load Farm | Friends | What's New                  ]

Phone   the same, without the story panel, and with bigger buttons
```

**Three mode cards replace the arrows.** Each has a small picture of its place, its name and a clear gold edge when chosen. A press flies there. The old words "Gelanggang Rimba" stay as a small line on the Duel card.

**The Play button says what happens next:**

| Mode | Button | Small line |
|---|---|---|
| Story, with a farm | CONTINUE | Chapter 13: Nakhoda Idris and the School of Sorcery |
| Story, season finished | CONTINUE | Season 1 complete |
| Story, empty slot | START | A new farm in Slot 1 |
| 5v5 | PLAY 5v5 | You and nine bots |
| Duel | DUEL | Against a friend or AI |

**5v5 in two presses:** the card, then Play. Play starts a match with bots without passing through the arena. `fiveVsFive` in `src/arena-lobby.js:93` needs the arena scene today, so give `LC.ArenaLobby` a way to run the same loading steps from `Title`. Keep what `open` does first: the co-op check, full screen and pausing `Title`. A second button in this mode, **With friends**, opens the arena page with 5v5 already chosen. Duel opens it with the duel chosen.

**Co-op farms need a new door.** "Play with friends" was a mode, and it is the only way to join a friend's farm by code (`Title.openLobby`). Put **Share or join a farm** on the Friends page, shown only on the home screen.

**Side panels** belong to Story, so they slide away in 5v5 and Duel. In Story they end where their content ends.

**On a phone:**

- Every button is at least **48 px on the real screen**. With `k` as the size of the canvas on the screen divided by its game size, that is `Math.ceil(48 / k)` game px: 79 on 844 x 390.
- No text under 22 game px, as in the 5v5.
- The story panel goes, because the Play button names the chapter.
- A sideways swipe over open land changes the mode. It must not start on a button, or while a page is open.

**Keys:** ← → mode, ↑ ↓ farm, Enter play, and C, N, L, K, M, F, U as now.

**Remembering the mode:** `littleCreature.menuMode` holds a number (0 story, 1 arena, 2 friends). Save the name of the mode under a new key. Read the old one once: 0 and 2 become Story, and 1 becomes 5v5 or Duel by `littleCreature.arenaMode`.

## Part 3. Effects

| Where | Effect |
|---|---|
| Everywhere | Palms and crops bend in the wind (`LC.Wind` in `src/wind.js`), and leaves drift |
| Story | Flickering windows, kitchen smoke, fireflies, petals, light on the river |
| 5v5 | Embers, a slow glow on each Tiang Seri, laskar on the lanes, a tower shot now and then |
| Duel | Torchlight, dust on the clay, the crowd moving |
| Play button | Light sweeps over it every few seconds. A press gives sparks |

- Fireflies and leaves stay **behind** the menu.
- At rest the screen stays calm to read. Strong effects belong to flights and presses.
- Use `LC.Display.effectCount` for the number of particles. On Low, leave out cloud shadows and flicker.
- With `LC.HitFeel.reducedMotion()`: no flight, drift or dive. Fade between the places in 0.2 s.
- Only the place in view moves. The other two stand still.

## Traps

- **`Title` restarts on every resize, turn and full screen** (`onResize`). `HomeSky` must stay where it is, without a flash, and stop when `Title` really ends.
- **A paused scene is still drawn.** The arena page pauses `Title`, and `Moba` hides only the scenes in `returnTo`. Put `HomeSky` to sleep when `Title` pauses, and wake it when `Title` resumes.
- **Never remove a texture that an image still uses.** Calling `islandTexture()` twice stopped the renderer with "Cannot read properties of null (reading 'glTexture')".
- **`starting`** must be true during the dive, so a second press does nothing. It must be false again when the player comes back, or when loading fails.
- **Start loading after the dive.** `LC.Loading.run` paints heavily and would freeze it.
- **`Title.go()`** already fades for 0.6 s. Dive during that time, so Story does not start later than now. `src/friends-ui.js` also calls `go()` and reads `farm`.
- **`TitleLobby.js` holds `LC.NEWS`,** so it must load after every other file with a What's New note. Load `HomeSky.js` before it.

## Budget

- **Start:** the home screen opens about 3.0 to 3.2 s after loading starts on the owner's PC. Measure before and after, and add no more than 0.15 s.
- **Painting:** paint the place in view first. Paint the others afterwards in small steps of about 8 ms, with a generator as in `LC.MobaArt.painting.ground`. If someone flies to a place that is not ready, clouds cover it.
- **Memory:** at most 8 MB of new pictures, and none wider than 2048 px.
- **Speed:** 60 frames a second on PC, and 30 or more with the browser's CPU slowed four times. The game asks phones for low power, so the resting screen must be light.

## Done when

Write a new browser test, `tools/test-home.cjs`, that shows:

- Each card, arrow key and swipe moves the camera to the right place, and the choice is there after a reload.
- Ten quick changes end over the last choice, with one camera movement and no errors.
- Play during a flight opens the chosen mode, once.
- A new player reaches a 5v5 match with bots in two presses.
- Story still works: continue, a new farm in an empty slot, picking another farm.
- Co-op still works: hosting a farm, joining by code, and an invite from the Friends page.
- After a duel and after a 5v5 match the home screen comes back, over the right place, and Play works again.
- Resizing and full screen keep the place and the picked farm.
- Every touch target is at least 48 px on 844 x 390 and 740 x 360. Nothing overlaps on 1366 x 768, 1920 x 1080, 960 x 720 and 960 x 960.
- The old saved modes 0, 1 and 2 are read correctly.
- Reduced motion and the Low setting work.

Then run `tools/test-arena.mjs`, `test-moba.mjs`, `test-moba-net.mjs`, `test-moba-pc.cjs` and `test-moba-shop-recall.cjs`. The PC has 8 GB of memory, so run one heavy job at a time.

## Not in this release

- The player's own house and crops on the land, or the time of day. This is a later idea.
- A 5v5 card with wins and medals, and a list of friends online, where the side panels were.
- A new logo.

**Standing choices of the owner:** pixel art at the heroes' own pixel size, simple English with the Malay names kept, and PC and phone treated equally.

**In the release:** a What's New note in `src/scenes/TitleLobby.js`, an entry in `README.md`, a section in `plan.md`, and the two GIFs in `docs/previews`.

**When you finish,** tell the owner what changed, the start time before and after, and what was not tested on a real phone.
