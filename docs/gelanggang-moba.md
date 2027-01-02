# Lima Pendekar: a 5v5 MOBA mode for Gelanggang Rimba

You are the game developer and UI/UX designer for this feature. Build a small, original MOBA inside Little Creature: two teams of five heroes, three lanes with a jungle between them, a gelanggang at the centre, towers, waves of soldiers, and a core to destroy. It is made for **computers and phones equally**, and a match lasts 8 to 11 minutes on either.

**This file is for whichever tool is building: Codex or Claude Code.** The same rules apply to both.

**Phases 1 and 2A are built.** Build only the phase the owner asks for (section 11), then stop and report. The owner starts each one with "Build Phase 2B of docs/gelanggang-moba.md". Read the progress file below first: it says what is finished and what to do next.

**The Commanders (v3.64)**, tower defence inside a match, have a plan of their own: [nakhoda-panglima.md](nakhoda-panglima.md). With them in a match the old towers have 80% of the health in section 5.

This replaces two earlier drafts: a 3v3 mode called Tiga Pendekar, and a 5v5 map with a river in the middle. If you already started on one, keep what fits and move it to this plan.

Working rules:

- Read `AGENTS.md` first. The main checkout holds another session's uncommitted combat work in `src/arena.js`, `src/scenes/Arena.js`, `src/hit-feel.js`, `src/combat-art.js`, `src/audio.js` and others. Do not edit, stage, stash or clean anything there.
- Commit to the feature branch. **Do not push to `main`, bump the version or build a release until the owner says so.** This overrides the publishing rule in `AGENTS.md` for this feature.
- Numbers here are starting values. Map positions, screen positions, fight lengths and income were checked with scripts, so change them only with a reason, and write the new value back into this file.
- When something is undecided, pick the simplest option that fits section 1, note it in the progress file, and keep going.

### Codex and Claude Code on the same feature

Both tools will work on this, so leave the work in a state the other can pick up.

- **One branch, one folder.** The branch is `feature/lima-pendekar` and its worktree is `.claude/worktrees/lima-pendekar`. Run `git worktree list` first. If it exists, continue there. If not, create it from a freshly fetched `origin/main`.
- **This file on the branch is the one to follow and update.** If it is missing there, copy it from `docs/` in the main checkout, or save the text you were given, and commit it first. If the copy in the main checkout has newer instructions from the owner, bring them over.
- **One builder at a time.** Keep `docs/gelanggang-moba-progress.md` on the branch with: who is working now, what is finished, the exact next step, decisions made, and known problems. Read it before you start and write your name in it. If the other tool's name is still there, stop and ask the owner.
- **Handing over.** Commit everything, even unfinished work, with a message that says what does not work yet. Update the progress file and take your name out.
- **Do not rebuild what works.** Follow the style already on the branch, and run both test tools before changing the other tool's code.

**Both at once, only if the owner asks.** First agree on `src/moba-data.js` and the match state in section 8, and commit them. Then split the files, each on its own branch and worktree, and merge into `feature/lima-pendekar`:

| Part | Files | Branch |
|---|---|---|
| Rules | `moba-data.js`, `moba-map.js`, `moba-sim.js`, `moba-bots.js`, both test tools | `feature/lima-pendekar-rules` |
| Screen | `moba-art.js`, `moba-ui.js`, `scenes/Moba.js`, the entrance, `index.html` | `feature/lima-pendekar-screen` |

The screen half can start on a made-up match state while the rules half is unfinished.

---

## 1. What we are making

**One line:** five Nusantara heroes push three lantern-lit lanes through the rimba, fight before a cheering crowd in the gelanggang at its heart, and bring down the enemy's Tiang Seri, the main pillar of the house.

**A match should feel like this**

1. You pick a hero in under 20 seconds and are fighting within 40 seconds of the start.
2. You can always tell who is hitting you, and why you lost a fight.
3. Every minute offers a choice: farm your lane, help another lane, clear the jungle, or fight for the giant in the gelanggang.
4. Losing costs nothing on your farm, and you want one more match.

**Rules that must not be broken**

- **Computer and phone are equal.** Every action, screen and hint works with mouse and keyboard alone, and with touch alone. Nothing is finished until it works on both.
- **Original work.** Use the genre's common ideas (lanes, towers, minions, jungle). Do not copy names, heroes, skills, map art, icons, interface art or sounds from Mobile Legends, League of Legends or any other game.
- **Keep the 1v1 duel.** It stays playable and unchanged, beside the new mode.
- **Separate from the farm.** No farm items, kepeng, energy or story progress go in or come out. This matches how duels work today.
- **Fair and free.** Every hero is unlocked for everyone. No purchases, random draws, daily chores or paid power.
- **Works offline.** The full mode is playable against bots with no internet, from `file://`, in a computer browser, in the Android app, and on an iPhone as the Home Screen app.
- **Family friendly.** Heroes are "knocked out" and return; nobody dies. Pelita "goes dim" and lights up again. No blood.
- **Respect the sources.** Awang Semaun and Badang are heroes of legend, and silat is a living art: dignified, never the joke. No national flags, no religious items, no talismans (azimat, tangkal) as equipment, and no Garuda. Do not name the mode "Kubu": "Orang Kubu" is an unwelcome outside name for a real people, the Orang Rimba.

**Not in this feature:** ranked play, public matchmaking, accounts, chat, fog of war, skins, gamepads, click-to-move, and a dedicated server.

**Words used in the game**

| In the game | Meaning | In code |
|---|---|---|
| Lima Pendekar | the mode ("five warriors") | `moba` |
| Pasukan Sungai / Pasukan Rimba | River team (left, teal) / Forest team (right, coral) | team `0` / `1` |
| Tiang Seri | the core you must destroy | `core` |
| Menara | tower | `tower` |
| Laskar | lane soldiers | `laskar` |
| Laskar Perkasa | the strongman who leads every second wave | `tank` |
| Manjanik | the towers' catapult | `manjanik` |
| Sinar | the towers' beam of light | `sinar` |
| Manik | match money (beads), gone after the match | `manik` |
| Gelanggang Tengah | the arena at the centre of the map | `court` |
| Gergasi | the sleeping giant in the gelanggang | `giant` |
| Sorakan | the crowd's cheer: a short bonus for a team | `cheer` |

---

## 2. What already exists, and how to use it

| Need | Reuse | Notes |
|---|---|---|
| Rules engine pattern | `src/arena.js` (`LC.Arena`) | Host-run simulation with no Phaser inside. Copy the shape: `create`, `step(m, inputs, dt)`, an event list with ids, `blocked`/`move`/`clear`. Do not extend this file |
| Scene pattern | `src/scenes/Arena.js` | Fixed 1/30 s step with an accumulator, smoothing between steps, event playback by id |
| Entry screen | `src/arena-lobby.js` (`LC.ArenaLobby.open(from)`) | Opened from `TitleLobby.js` (`playMode`) and `WorldLife.js`. Add the new mode here |
| Touch stick | `LC.TouchHUD` in `src/scenes/UI.js` | `drag`, `vector`, `enabled`. Positions for this mode are in section 7 |
| Round buttons, cooldown sweep | `circTex`, `circLayer`, `panel`, `bar` in `src/scenes/UI.js` | Borrow them as the last lines of `src/scenes/Arena.js` do (`Object.assign(LC.ArenaScene.prototype, ...)`). Smooth circles. HUD circles must never be pixelated: the owner asked for this |
| The gelanggang's look | `paintField`, `fillStands`, `updateStands` in `src/scenes/Arena.js` | Clay, bamboo edging, torches, banners, stands. The villagers are `arena_villager_<0 to LC.Art.arenaSpectators - 1>_<0 to 3>`, 16 x 17. Sounds `cheer` and `arenaGong` exist. Copy the look, do not change that file |
| Monsters | `grave_zombie_*`, `siren20_*`, `wild_raptor_*`, `dune_giant_*`, `dune_giant_sleep_*` | Already animated |
| Drawing people | `Art.make`, `Art.chibi` (`src/art-folk.js`), limb poses in `src/art-silat.js` | Heroes need new frames, see section 9. Kesuma already has eight silat poses there (`silat_kesuma_<pose>`, made by `LC.silatArt`) |
| Hit effects | `LC.HitFeel`, `LC.CombatArt` | Presentation only, see section 9 |
| Graphics levels | `LC.Display.preset()` (`density`, `flicker`), `LC.Display.effectCount(n)` | Low, Medium, High |
| Screen shape | `LC.viewSize()` in `src/main.js` | Already fills any screen from square to 2.6:1. The game is 640 high and gets wider, or 960 wide and gets taller |
| Touch or not | `LC.TouchHUD.enabled(scene)` | Reads the player's own choice in `littleCreature.touch` first, then the device |
| Full screen | `LC.canFullscreen()`, `LC.toggleFullscreen()` | **F** is full screen everywhere in the game: keep it free |
| Several fingers | `activePointers: 3` in `src/main.js` | Enough for stick, attack and one skill together |
| Safe area, back button | `LC.safeArea()`, the `lc-safearea` event, `LC.onBack` in `src/main.js` | Add the new scene to `LC.onBack` and to the scene list |
| Rooms | `src/arena-room.js` | Pattern for Phase 3 |
| Tests | `tools/test-arena.mjs` | Loads source files with `node:vm`, no packages |

**Code style:** plain `<script>` files on the `LC` namespace. No modules, no bundler, no `package.json`. New scripts go in `index.html` after `src/scenes/Arena.js`; `tools/build-web.mjs` and the service worker list pick them up from there. The files use CRLF line endings.

**Fix while you are in the lobby:** Pixelify Sans joins "fi" into a shape that reads as "A", so the duel screen says "Prepare to Aght AI". Add this rule to `index.html` (tested, it works):

```css
:is(#lobby,#arena-lobby,#friends) { font-variant-ligatures: none; }
```

---

## 3. Libraries

Use what is already in `lib/`. Phases 1 and 2 need nothing new.

| Library | Decision | Why |
|---|---|---|
| Phaser 3.80.1 (`lib/phaser.min.js`) | Keep, do not upgrade | Drawing, input, camera, sound unlock |
| PeerJS (`lib/peerjs.min.js`) | Keep, Phase 3 | Rooms with friends, no server of our own |
| Virtual joystick plugin | No | `LC.TouchHUD` already does it |
| Path-finding library | No | The map never changes. Build one direction grid per goal at load (100 x 60 cells) with a breadth-first search |
| Physics engine | No | Circles against rectangles is enough, and it must run in Node for tests |
| Colyseus, Nakama or another server | Not now | Only needed for public matchmaking or ranked. It costs money to run, so it is the owner's decision |

If you become convinced a library is needed, it must be MIT, BSD or Apache licensed, stored in `lib/`, work from `file://`, be under 100 KB, and be credited in `README.md`. Explain the reason in your report.

---

## 4. The battlefield

World size **1600 x 960** pixels (100 x 60 tiles of 16). Origin at the top left. The right half mirrors the left: a point at `x` has a twin at `1600 - x`, and a rectangle `[x, y, w, h]` has a twin at `[1600 - x - w, y, w, h]`.

```
################################################################################

              T            T                        T            T
         ..............................................................
         .           ########bbbSSSSS      SSSSSbbb########           .
        .. ######    ########   SS::::::::::::SS   ########    ###### ..
        .  ######            bb SS::::::::::::SS bb            ######  .
       ..                R   bb  ::::GHOSTS::::  bb   R                ..
       .      Z                 SS::::::::::::SS                 Z      .
      ..             ######  bbbSS::::::::::::SSbbb  ######             ..
      ...........T..........T....::::::::::::::....T..........T...........
  F   C..........................::::::<>::::::..........................C   F
      ..             ######  bbbSS::::::::::::SSbbb  ######             ..
       .      R                 SS::::::::::::SS                 R      .
       ..                Z   bb  :::::GIANT::::  bb   Z                ..
        .  ######            bb SS::::::::::::SS bb            ######  .
        .. ######    ########   SS::::::::::::SS   ########    ###### ..
         .           ########bbbSSSSS      SSSSSbbb########           .
         ..............................................................
              T            T                        T            T

################################################################################
```

`F` fountain, `C` core, `T` tower, `.` lane, `:` clay court, `S` stands, `<>` centre ring, `#` trees and cliffs, `b` bush, `R` raptor, `Z` zombies. Drawn from the numbers below, one letter for 20 x 40 pixels. The four small pillars in the court are too small to show.

**Positions, left side (mirror them for the right side)**

| Thing | Position | Size |
|---|---|---|
| Fountain (start, heals) | 40, 480 | radius 20 |
| Tiang Seri | 128, 480 | radius 22 |
| Top towers, inner and outer | 288, 144 and 544, 144 | radius 12 |
| Middle towers, inner and outer | 352, 448 and 560, 448 | radius 12 |
| Bottom towers, inner and outer | 288, 816 and 544, 816 | radius 12 |
| Upper jungle: raptor, zombies | 504, 324 and 288, 376 | |
| Lower jungle: zombies, raptor | 504, 636 and 288, 584 | |

**Shared:** the boss of the upper ring at 800, 328 and the Gergasi at 800, 632. Each needs a clear circle of 56.

**Walls `[x, y, w, h]`**

- Full width, used as written: `[0,0,1600,64]`, `[0,896,1600,64]`
- Used four times each (as written, mirrored left to right, mirrored top to bottom, and both): `[232,248,112,72]`, `[424,224,160,32]`, `[424,392,120,32]`, and for the gelanggang: stands `[640,216,88,32]`, `[640,248,32,48]`, `[640,360,32,56]`, pillar `[720,396,20,16]`

Mirrored top to bottom means `y` becomes `960 - y - h`. Walls stop walking and dashes. Shots and skills pass over them, unless a skill says otherwise.

**Jumping over them (v3.72).** Whoever leaps or jumps clears trees, stands and pillars: Badang (*Angkat Bumi*), Sang Kancil (*Lompat*), Awang Semaun (his third move), Pelita as the tiger (*Sergap*), Belalang (*Undur*, the way he hops) and Kesuma (his flying kick). Aimed more than 14 px into the trees, he flies on to the first open ground behind them, up to 150 px from where he stood, and nothing can hit him on the way. Aimed less deep, or with no open ground within reach, he comes down in front. The circle of the aim shows where. The battle spell *Langkah* does the same since v3.125. Dashes that are skills (*Langkah Semaun*'s two cuts) still stop at the trees, and nobody can leave the field. Numbers: `jump` in `moba-data.js`; rule: `landing` and `vault` in `moba-sim.js`.

**Bushes, also used four times each:** `[592,216,40,24]`, `[592,392,40,24]`, `[592,296,32,64]`

**Lane paths**

- Top: (128,480) (200,176) (1400,176) (1472,480)
- Middle: (128,480) (1472,480)
- Bottom: the top lane with `y = 960 - y`
- The painted path is 56 wide

Checked with these numbers: every camp, tower and core can be reached by a hero of radius 8, with no closed-off pockets, also on the 16 px direction grid; all three lanes are clear; laskar meet after about 16 seconds in the middle and 22 seconds in the side lanes; a hero walks from core to the centre in about 8 seconds; no tower can shoot into the court.

### Gelanggang Tengah, the arena at the centre

A long clay court like the one in the duel, with the village watching from the stands. The middle lane runs straight through it. The top and bottom lanes pass its north and south gates, and the jungle on each side has two doors into it. There is no river on this map.

| Part | Where | Notes |
|---|---|---|
| Clay floor | `[672,248,256,464]` | Drawn only: it slows nobody. The clay also fills the gates and doors |
| West and east gates | y 416 to 544 | 128 wide. The middle lane passes here |
| North and south gates | x 728 to 872 | 144 wide, facing the side lanes |
| Four jungle doors | y 296 to 360 and 600 to 664 | 64 wide |
| Centre ring | 800, 480, radius 56 | The duel's circles and diamond. The middle laskar meet here |
| Upper ring | 800, 328, radius 56 | A boss picked at random (v3.62) |
| Lower ring | 800, 632, radius 56 | The Gergasi |
| Stands | the three stand walls, four times each | About 100 villagers |
| Four stone pillars | the pillar wall, four times | Something to dodge around |

- **Neutral ground.** No tower reaches the court and no bush grows in it, so a fight here is open and fair for both teams.
- **Warning before a monster.** 10 seconds before one appears, play `arenaGong` and light its ring on the floor and on the minimap.
- **The crowd calls a hero by name (v3.114, asked by the owner).** At 2:30, 5:00, 7:30 and so on, both sides at once. All numbers are in `D.crowd`.
  - **Whom:** the one of their five with the least health, below 85%. Not somebody who is knocked out, at home (150 px from the pool), or on the way home.
  - **From where:** the stand on their own half that is nearest to that hero. The hero has 15 seconds to come within 44 px of it, from any side.
  - **What they give:** one Ketupat, thrown to the hero's feet, at the earliest 1.6 seconds after they began to speak. It is the same food as the Commander's: 15% for a hero of their own, 3% for a thief. It is free and nobody gets credit for it.
  - **What the hero sees:** the bubble, green arrows at the feet that lead round walls, a green border round the stand, a green ring on the minimap, and a sign over the stand that shows how long they still wait. When the stand is out of sight the news box says it too. After 8 seconds they call once more.
  - **Nobody hurt:** they cheer for the hero who is nearest to a stand, and throw nothing.
  - **Bots** go when no enemy is close or their side is stronger, and when the walk is worth it: up to 14 seconds for the last of their health, 7 seconds at half.
- **The crowd reacts.** They cheer when the match starts, when any hero is knocked out in the court, and when a monster there is beaten. Everyone hears the opening cheer. After that, play one cheer at most every 4 s, and only when your hero is within 300 px of the court. The crowd cannot be hurt. Apart from the call above and the Commander's Ketupat it changes no rule.

**How it looks.** Use the duel's colours: clay `#d0a468` with an edge of `#bf8d57`, woven bamboo along the sides, and torches at every gate. Hang teal banners with a diamond on the west stands and coral banners with a circle on the east. Villagers in the upper stands use the existing pictures. Those in the side stands use them too, flipped to face the court. The lower stands are seen from behind, so draw one back view for each villager: hat or hair, and shoulders, in two poses. Animate only the villagers on screen. On Low, paint them still into the ground.

The court with its stands is 320 wide, so all of it fits across the screen on both phone and computer.

**Camera:** zoom 2.5, following your hero, clamped to the map. That shows about 568 x 256 world pixels on a phone and 455 x 256 on a 16:9 computer screen. **No attack, skill or tower may reach further than 120,** so anything that can hurt you is on your screen.

**Look:** dusk, lanterns on the towers, and the torchlit gelanggang in the middle. Since v3.57 each half is a world of its own. **The left, River team's, is a world of water:** wet sand and shallow pools, boardwalks for lanes, ponds with mangroves as walls, reeds as bushes, and houses on stilts along the edge. **The right, Forest team's, is a world of rimba:** dark earth, mossy trails with roots for lanes, giant trees as walls, big ferns as bushes, and thick forest along the edge. It is only a look: walls, bushes and lanes are the same size and in the same place on both sides, pools slow nobody, and deep water is only where nobody can walk. No bright blue, teal or red on ground people walk on, so team rings and danger marks stand out. Use the farm's palette and grass details. Bake the still ground into one 1600 x 960 texture when the match loads. The court and the lanes must be the lightest ground, and walls the darkest, so the map reads at a glance. Give each lane its own small landmark (a well at the top, the gelanggang in the middle, a rice barn at the bottom), so players know where they are without the minimap.

---

## 5. Rules of a match

### Flow

| Time | What happens |
|---|---|
| 0:00 | Heroes appear at the fountain with 300 manik |
| 0:15 | First laskar, then a wave in all three lanes every 30 s |
| 0:45 | The eight jungle camps appear. Each returns 75 s after being cleared |
| 1:30 | A boss comes to the upper ring of the gelanggang: sea ghosts, tiger, crab, dragon or scorpion. 120 s after it is beaten another one comes |
| 4:00 | The Gergasi appears in the lower ring, asleep. It returns after 150 s |
| 7:00 | **Senja akhir (last dusk):** laskar hit six times as hard, those who set out from then on have 60% more health, and towers and cores lose their defence (7:30 from v3.73 to v3.77, and until v3.72: 8:30, five times, the same health, a fifth kept) |
| 12:00 | **Malam terakhir (the last night, v3.102):** it falls with the fifth night. The orang kampung no longer put the armour up again, all blows on outer and inner towers do 100% more for each minute since, and bots go for a bare Tiang Seri as soon as they are as many as the others |

**There is no time limit (v3.102, the owner's decision).** A match ends when somebody destroys a Tiang Seri, and in no other way. Until v3.100 it ended at 13:00: whoever had fewer towers, then fewer knockouts, then less health lost, and their Tiang Seri came down by itself. A third of the matches ended like that, and it looked like a mistake.

You win at once when the enemy Tiang Seri falls.

### Damage

There is one kind of damage and one attack stat, **Power**.

```
damage taken = amount x 100 / (100 + defence)
```

Skills have no mana, only cooldowns. After 5 s without fighting, a hero regains 1.5% of full health each second. The fountain heals 15% each second.

### Attacking

Holding Attack picks a target within range. Your manual choice comes first. Otherwise the hero attacks the visible enemy hero with the least health, then other enemy heroes, a laskar this blow can finish, the weakest remaining laskar, a monster and finally towers, the core or Commander towers. With nothing in range, the hero can step forward up to 40 px. Moving cancels the wind-up and keeps the cooldown.

PC attack move checks the same order before every blow. It passes resting camps and can help fight a monster attacking your team. Right-click a monster to keep fighting it. On touch, a monster lock gives way to a visible hero in attack range once 0.7 seconds have passed since your last tap on the monster. A hero chosen by hand stays selected.

### Aiming across the map (v3.112)

On PC, press R and click a hero, portrait or minimap location. Right-click or press Esc to cancel. Shift + R uses the automatic choice. On touch, hold the ultimate and slide to a portrait or the minimap. A tap casts automatically. For Pak Damit, aim the cannon by direction. The same targeting and damage rules apply on both layouts.

In rooms everyone needs version 33 of the match protocol. A cast includes a chosen hero ID, or zero for the automatic choice. The host checks the choice before starting a cooldown. An invalid explicit choice is refused. The minimap warning for Janji Pendekar uses the last point visible to the caster. A hidden enemy's new position stays private.

My Hero uses the same targeting, warning and cooldowns. The custom Janji Pendekar keeps its 60% attack speed and 40% healing for 4 s after landing or 8 s without a target. The custom Sumpah Setia keeps those bonuses for 3 s.

**Tapping (v3.75).** A tap is one attack: it is not broken off by walking, and a tap up to 0.5 s early is remembered. Faster taps raise the *tempo* from 0 (single taps) to 1 (five a second or more):

- attacks come up to 40% faster and are lighter in return, so that full tempo is worth **about 20% more damage a second** with everything counted, for every hero and whatever they bought;
- each blow is shown as two and then three quick hits, which share its damage. It still counts as one blow for passives;
- after about 3.6 blows at full tempo (4 to 5 s) comes a **finishing blow** with double damage, and the count starts again;
- the tempo fades within a second or so, and the charge with it. A skill in between keeps you warm. A knockout takes it all;
- holding is what it was before. Bots tap too: Easy never, Normal three times a second, Hard five.

### Laskar

A wave has 2 spears, 1 blowpipe and 1 archer (v3.100) in each lane, so 12 for each team. Never have more than 72 alive: hold back the next wave instead.

Every second wave is led by **Laskar Perkasa** in place of one spear: a strongman, bare-chested, with a sash and headband in his team's colour. He walks in front and takes the blows meant for the rest.

| | Health | Power | Defence | Attacks per second | Range | Speed |
|---|---|---|---|---|---|---|
| Spear | 320 | 14 | 0 | 1.0 | 22 | 42 |
| Blowpipe | 210 | 20 | 0 | 0.9 | 80 | 42 |
| Archer | 185 | 27 | 0 | 0.7 | 95 | 42 |
| Laskar Perkasa | 950 | 30 | 20 | 0.7 | 28 | 42 |

Each minute they gain 8% health and 6% power. They do four times their damage to towers and cores, Laskar Perkasa one and a half. He feels only half of what a tower does to him, so walk behind him. Everyone near when he falls earns double. They fight the nearest enemy laskar, then towers, then a hero within 62 px when nothing else is near, and turn on a hero who hits an allied hero near them.

**They want a hero (v3.100).** While no living hero of their own team is within 190 px of a tower, laskar do half their damage to it, also to the Tiang Seri and to a Commander's tower. A small shield beside its health shows it. The beaten Gergasi is the exception.

### Towers and core

| | Health | Defence | Damage | Range |
|---|---|---|---|---|
| Outer tower | 1700 | 60 | 110 + 8 per minute | 110 |
| Inner tower | 1850 | 75 | 110 + 8 per minute | 110 |
| Tiang Seri | 1875, which is 1500 in a match with Commanders, behind 2400 of armour (1250 and 800 in v3.78.0; 1600 without armour until v3.77) | 60 | 90 + 8 per minute | 110 |

**The Tiang Seri heals by itself (v3.74):** once nobody has hit it for 6 s, 1.5% of its health comes back each second, also after last dusk. Outer and inner towers do not.

**The Perisai, its armour (v3.78):** five plates in a ring with 2400 of their own (800 in v3.78.0). They take every blow, with the same defence as the Tiang Seri, and what is too much for them does not go through. When they are finished they come off one by one, nothing hurts the Tiang Seri for 1.2 s, and then its own health counts. The armour does not heal: only the orang kampung put it up again, when a Commander calls them (see `docs/nakhoda-panglima.md`).

**Only so much in a second (v3.78):** however many hit it at once, armour and Tiang Seri lose no more than 20% of their whole health in a second until 7:00, and more and more from then on, up to 65% of it at 10:00 (all of it in v3.78.0). After last dusk every blow on it gets 150% heavier with each minute, so that matches end.

Before there were items these were 1600, 2100 and 2700 health with 40, 50 and 40 defence, and before Laskar Perkasa 1900, 2500 and 3300 health. Until v3.62 they were 2100, 2700 and 3600: since v3.63 somebody nearly always comes to defend, and with that health most matches ran to 13:00.

- One shot a second. Each shot in a row at the same hero does 25% more, up to +150%. A level 1 hero survives 5 to 7 shots.
- Towers shoot laskar first. They switch to an enemy hero who hurts an allied hero inside their range.
- An inner tower cannot be hurt while the outer tower in its lane stands. The core cannot be hurt until one inner tower has fallen.
- Heroes do only 35% damage to a tower or core when no allied laskar or giant is within its range. That holds while one of its own heroes is within 190 px (v3.63): a tower that nobody defends takes all of it. So stay by your tower.

**Their powers** come on top of the shots, once in 8 s and only while the tower has someone to shoot at. The first comes 2.5 s after somebody walks in. Both are aimed where they catch most (a hero counts as three laskar), then stay where they were aimed, so stepping out of the mark is always enough. Neither reaches further than a shot does.

| Power | Who has it | What it does |
|---|---|---|
| Manjanik | Outer towers | A circle of radius 26 is marked. After 1 s a stone lands: 110 + 9 per minute, and 30% slower for 1 s |
| Sinar | Inner towers | A line 110 long and 18 wide is marked, from the tower outward. After 0.9 s a beam burns it: 130 + 10 per minute |
| Both, by turns | Tiang Seri | |

Laskar take 60% of that. A tower that falls takes its beam with it, but a stone in the air still lands.

### Experience and manik

- Levels 1 to 10. Total experience needed: 0, 80, 190, 330, 510, 730, 990, 1290, 1630, 2000.
- Skill 1 opens at level 1, Skill 2 at level 2, the ultimate at level 4. Skills grow with your level by themselves, so there is no upgrade button.
- Income: 1.6 manik a second from 0:20, and 1.2 more for each tower your team is behind (0.5 until v3.62).
- Laskar: 30 experience and 12 manik to a hero within 140 px, plus 8 manik for the last hit. If two or more heroes share, each gets 80% of the experience and manik.
- Knockout: 200 manik to the finisher, 200 split between everyone who helped in the last 8 s, and 40 + 14 x (their level) experience split between all of them.
- Catching up (v3.63): the team with less experience gets more experience and manik from laskar, camps, towers and knockouts: two and a half times the share it is behind, up to 80% more. A team that is 20% behind gets 50% more. So a lost first tower is not a lost match.
- A run (v3.80): two to five knockouts by the same hero, each within 10 s of the last, are called out to everyone (Rebah Dua, Rebah Tiga, Rebah Empat, Sapu Gelanggang). Since v3.105 each of them pays the hero more manik on top of the knockout: 50, 100, 150 and 200 (`ko.runPay` for each step).
- Also: a hero on a streak of 3 or more is worth 100 extra. Each knockout in a row without scoring makes a hero worth 25% less, down to half.
- Tower: 100 manik and 80 experience to everyone on the team.
- Expected pace: level 4 near 2:30, first item (600 manik) near 1:45, three items between 6:10 and 7:20, level 10 near 9:30. The two heroes sharing the bottom lane are a little later. Measured over 330 bot matches in v3.63: average length 10:21, 11% reach 13:00, something bought at 2:03, 3:50 and 4:52, level 10 at 8:33, and the team with the first tower wins 60%.

### Camps

| Camp | Health | Power | Reward |
|---|---|---|---|
| Pemburu Purba (1 raptor) | 700 | 40 | 60 manik, 60 experience |
| Graveyard zombies (2) | 420 each | 26 | 60 manik, 60 experience |
| Sea ghosts (2 sirens) | 1100 each | 45 | 50 manik each, and **Cheer** (Sorakan) for the team: 20% faster while out of combat for 45 s |
| Harimau Bayang, the shadow tiger | 2300 | 105 | 50 manik each, and **Fangs**: 10% more harm for 45 s |
| Raja Ketam, the crab king | 2100 | 110 | 50 manik each, and **Shell**: 10% less harm taken for 45 s |
| Naga Tasik, the lake dragon | 2100 | 105 | 50 manik each, and **Flow**: skills come back 25% faster for 45 s |
| Kala Jengking, the scorpion | 2200 | 100 | 50 manik each, and **Venom**: attacks on heroes poison them for 0.8% of their health a second, for 45 s |
| The Kraken of Storm Reef, the giant octopus (v3.68) | 2200 | 105 | 50 manik each, and **Grip**: attacks on heroes slow them by 15% for 1 s, for 45 s |
| Gergasi | 6500 + 400 per minute after 4:00 | 140, with his club, about 1 s warning (below) | 150 manik each, and the giant marches for you |

**The bosses of the upper ring (v3.62).** One of the six (five until v3.67) comes at a time, in random order, and each has been once before one comes again. The gong and Sang Murai say who it is 10 s before, and its sign stands over the ring. It fights inside its ring, by turns with two blows, and the ground shows red first:

| Boss | First blow | Second blow |
|---|---|---|
| Harimau Bayang | *Cakar:* claws, 42 px round it, after 0.55 s: 80% | *Terkam:* leaps up to 88 px onto the marked ground, 30 px, after 0.8 s: 115% and a 30% slow |
| Raja Ketam | *Sepit:* the big claw comes down in front, 27 px, after 0.75 s: 110% and a 0.5 s stun | *Pusing:* spins, 52 px, after 0.85 s: 75%, and throws everyone back 22 px |
| Naga Tasik | *Semburan:* a jet of water along a line of 120 px, after 0.85 s: 100%. The dragon itself never leaves its pool | *Libasan:* the tail goes round, 58 px, after 0.85 s: 80%, and throws everyone back 22 px |
| Kala Jengking | *Sengat:* the sting, up to 56 px in front, 24 px, after 0.7 s: 90% and poison for 3 s | *Kapit:* both claws, 44 px, after 0.6 s: 80% |
| The Kraken | *Belit:* arms come up out of the ground under the nearest heroes, up to three at once and up to 98 px away, 22 px each, after 0.9 s: 90% and a 0.5 s stun. Heroes who stand together get one arm between them | *Dakwat:* ink all round it, 58 px, after 0.9 s: 70% and a 35% slow for 1.5 s. The Kraken itself never leaves its pool |

The sea ghosts are as they were: two of them, who fly and shoot. All percentages are of the boss's Power.

**The Gergasi's club (v3.61).** A whole tree trunk. He strikes by turns, about every 2.8 s, and the ground shows red first:

- **Round:** all the way round him, 74 px, lands after 0.95 s: 80% of his Power, and everyone is thrown back 26 px.
- **Down:** on the ground 38 px in front of him, 42 px wide each way, lands after 1.05 s: 130% of his Power and a 0.6 s stun. The mark stays where he aimed, so you can step aside. If he is beaten with the club in the air, nothing lands.

The one who marches for you does the same: round him (52 px, small push) or down on one spot. Against a tower he only smashes.

A camp walks home and heals if dragged more than 120 px away. The Gergasi sleeps until it is hit. When beaten, a friendly giant (5500 health, 280 damage to towers every 2 s; until v3.62 3000 and 160) walks from your core down the lane where the enemy has fewer towers left. On a tie it takes the middle lane.

### Day and night (v3.69)

The match begins by day. The first night falls at 2:00, and each night lasts one minute: 2:00, 4:30, 7:00, 9:30 and 12:00 (since v3.78). Between them is 1:30 of day. The third night falls together with the last dusk. A sun or a moon beside the clock shows which it is, with a ring for the time left, and Sang Murai warns everyone ten seconds before nightfall.

At night ten spirits come out on each side, and at sunrise they are gone:

| Spirit | Where | Health | Power | Reward |
|---|---|---|---|---|
| Puteri Mayang, the sea princesses of Chapter 9 | The River's half | 260 + 25 a minute | 18 + 2 a minute | 16 manik, 16 experience, shared |
| Night zombies, from the old graveyard | The Rimba's half | the same | the same | the same |

- **They guard their home.** They never touch the team that lives there, and that team cannot hurt them or aim at them.
- They go for enemy heroes only, not for towers, laskar or Commanders. They must see the hero: a bush hides you.
- Each walks its own round of three points. It sees 105 px far, goes no further than 150 px from its round, and stays in its own half. No more than three go for one hero.
- They strike every 1.3 s from 22 px away, and are slower than any hero (60 px a second), so you can always run.
- A beaten one comes back the next night. Nobody is paid for those that go at sunrise.
- Both kinds have the same numbers and mirrored rounds, so neither side has more of it.
- **Serbu (v3.113):** a Commander can make them rush at the enemy heroes near them for 7 s, also out of their half ([nakhoda-panglima.md](nakhoda-panglima.md)). They have the bit 64 in their state byte while they do.

It gets darker for everyone alike, and it hides nobody: heroes, towers and every mark of danger stay easy to see.

### Bangkit: rising stronger (v3.76)

The owner's idea: whoever is almost beaten gets a chance to come back stronger, by playing a small game, and shows it with an aura for the rest of the match.

- **The fighting bar** fills when you hurt an enemy hero, when one hurts you, and when you heal a friend who is in a fight. It is full after about five full health bars' worth of that, a little more or less for each hero (`pace`), so that everybody gets about the same number of games. Laskar, monsters and towers do not count. More than a third of a bar from the same enemy counts only a quarter, so two friends in opposite teams cannot fill it for each other.
- **The small game** opens with a full bar, from 2:00 on, when you are knocked out, or when you reach the pool at home with less than 30% health (once for each visit). A page that explains it comes first (v3.79), and it begins with **Start**. Then it gives 1.4 s to get ready and takes at most 5 s. The wait does not get longer for it, and it does not open when the wait is too short.
- **A win** raises one attribute until the match is over, and the aura grows with it. The fourth win is the last one and gives the **Rainbow aura** (v3.94). **A miss** empties the bar and costs nothing else. **Skip**, or doing nothing, keeps the bar full for the next time.
- The pattern is new every time and harder after each win. The host works the result out again from every press and its time.

**The aura is the Lightning Crown (v3.77):** a crown over the head, bolts beside the shoulders and a shock on the ground, in the colour of the category. With one win it is small, with three it is full, with stones on the points. Winning brings it down with a stroke of lightning. The health bar moves up to make room. The owner chose it from six styles, see [docs/previews/aura-options.html](previews/aura-options.html).

**Every player chooses the look of their aura (v3.84, asked by the owner).** Press **Aura** beside your hero before a match. All six styles are free, and all are equally strong: only the picture changes. The colour stays the one of the category, and each win makes it bigger. Bots each have one of the six.

| Look | One win | Three wins |
|---|---|---|
| Lightning Crown (what you have until you choose) | a small crown, a bolt at each side | a full crown with stones, more bolts |
| Flame Surge | low fire round the feet | fire over the head |
| Spirit Ribbons | one band of light | two bands that cross, longer and faster |
| Guardian Halo | a ring behind you with one stone on it | a double ring with five stones |
| Orbiting Sparks | four stars on two ways | eight stars on four ways |
| Pulsing Rings | two rings that rise | four rings that rise |

| Category | Heroes | Each win | Aura | Small game |
|---|---|---|---|---|
| Health | Awang Semaun, Kesuma, Pelita | +5% health | leaf green | tap with the heartbeat |
| Defence | Badang | +8 defence | deep blue | block stones, left or right |
| Power | Nek Lampai, Sang Bualang | +5% Power | purple | hold, and let go at the gold, 2 of 3 |
| Speed | Sang Kancil | +4% speed and hit speed | white | jump over the crocodiles, in order |
| Range | Belalang | +4 range, +2% hit speed | pink | stop the aim on the target, 2 of 3 |

- Towers do not feel any of it: damage on them stays the same, and Belalang never reaches further than a tower.
- Sang Kancil's running copy wears the same aura, with its health bar at the same height. Nobody sees the aura of a hero they cannot see.
- Bots win 35%, 55% and 75% of theirs (Easy, Normal, Hard).
- **The Rainbow aura (v3.94)** is the same look in seven colours, and gives some of everything on top of the three wins: Health +4%, Defence +6, Power +4%, Speed +3%, Hit speed +3%, Range +3.

### Knocked out, going home

- You return after 4 + 1.6 x level seconds, and after 6:00 4 seconds more for each minute since then (v3.63), so that a fight won late is worth a tower. You can shop, watch teammates and look around the whole field while waiting (v3.72: drag, WASD or the small map). Enemies in bushes stay hidden.
- **[Balik (recall)](previews/5v5-balik-3.109.png)** takes four seconds of standing still. The bar fills as the hum rises. Moving or taking a hit cancels the return, even during the lift. The column of light and the arrival at the fountain use your Bangkit category colour, including before your first win and at Rainbow rank. The Commander's Titian Pelangi keeps its rainbow.
- **[The mark of Balik](previews/5v5-balik-mark-3.109.png)** (asked by the owner): where a hero went home, a burnt ring stays on the ground: Cincin, chosen by the owner from [six designs](previews/balik-mark-options.png). It glows in the aura's colour and cools, stays for 30 seconds and fades over six more (`D.times.mark` and `cool`). Everybody in a room sees it, except when an enemy left from a hiding place: then only their own side does. It is only a little wider than a hero (the owner's choice). The rainbow pattern of Titian Pelangi is another one and stays for a few seconds.
- **Bushes (Phase 2A):** a hero in a bush cannot be seen or targeted by enemies unless they are in the same bush, within 40 px, or the hero attacked in the last 1 s.

### Battle spell (Phase 2B)

Choose one before the match:

- **Langkah:** a 60 px dash. Trees, pillars and the crowd's stands in the way: you go over them to the first open ground, at most 150 px from where you stood, and nothing can hit you on the way (v3.125). 90 s.
- **Penawar:** heal 90 + 25 per level. 75 s. Not spent at full health.
- **Lari:** 35% faster for 6 s. 70 s.

### Items (Phase 2B)

Twelve items, one of each, and three levels for every item (v3.61). Level 2 costs 60% of the price and level 3 costs 80%, with no parts to combine. You carry three items, a fourth from hero level 6 and a fifth from level 9. A full bag can still be made better. You can buy anywhere while alive or waiting. Selling returns 60% of all you paid for it.

| Item | Cost | Level 1 / 2 / 3 |
|---|---|---|
| Terompah Kayu | 450 | +14 / 20 / 26 speed, +8 / 14 / 20 defence |
| Selendang Angin | 500 | +10 / 15 / 20 speed, +15 / 24 / 35% attack speed |
| Gelang Rotan | 550 | +250 / 400 / 600 health, +10 / 16 / 24 defence |
| Mangkuk Jamu | 600 | +180 / 290 / 420 health, heals 4 / 7 / 11 a second, also in a fight |
| Keris Pusaka | 650 | +35 / 50 / 70 Power |
| Perisai Belulang | 650 | +150 / 240 / 360 health, +30 / 46 / 66 defence |
| Baju Landak | 650 | +120 / 190 / 280 health, +16 / 25 / 36 defence, gives back 15 / 22 / 30% of a hero's attack |
| Busur Nibong | 700 | +15 / 22 / 30 Power, +25 / 33 / 44% attack speed |
| Rantai Mutiara | 700 | +15 / 23 / 32 Power, heals 12 / 16 / 20% of damage dealt to heroes |
| Lembing Buluh | 700 | +20 / 30 / 42 Power, ignores 20 / 28 / 36% of a hero's defence |
| Kitab Mantera | 750 | +25 / 38 / 54 Power, skills return 15 / 20 / 25% sooner |
| Loket Fajar | 800 | +200 / 320 / 480 health. Below 30% health, a shield of 200 / 300 / 420, once every 60 s |

---

## 6. Heroes

One health bar, one Power stat, a passive, two skills and an ultimate. Damage is written **base + per level + share of Power**, so `70 + 10/lv + 60%` at level 3 is `70 + 20 + 0.6 x Power`.

| Hero | Role | Health | Power | Defence | Attacks per second | Range | Speed | Difficulty | Phase |
|---|---|---|---|---|---|---|---|---|---|
| Badang | Tank | 900 +110 | 48 +5 | 30 +4 | 0.80 | 22 | 76 | Easy | 1 |
| Belalang | Marksman | 562 +66.5 | 52 +5.35 | 14 +2 | 1.00 | 105 | 78 | Easy | 1 |
| Nek Lampai | Mage | 580 +64 | 56 +8 | 14 +2 | 0.75 | 90 | 76 | Medium | 1 |
| Awang Semaun | Fighter | 1090 +132 | 61.5 +7.4 | 29 +3.6 | 0.95 | 22 | 84 | Easy | 2A |
| Pelita | Support | 665 +73 | 44 +5 | 18 +2 | 0.80 | 85 | 79 | Medium | 2A |
| Sang Kancil | Trickster | 800 +93 | 60.5 +8.1 | 16 +2 | 1.05 | 20 | 90 | Hard | 2A |
| Kesuma | Fighter | 955 +117 | 62 +7.55 | 29 +3.6 | 1.00 | 20 | 87 | Medium | 2A |
| Sang Bualang | Mage | 600 +65.5 | 49 +6.2 | 15 +2 | 0.80 | 88 | 80 | Medium | 2A |
| Hang Tuah | Fighter | 945 +114 | 62.5 +7.5 | 26 +3.3 | 0.98 | 22 | 84 | Medium | v3.89 |
| Laksamana Kebo Taruna | Tank | 880 +107 | 47 +5 | 29 +4 | 0.78 | 24 | 76 | Medium | v3.89 |
| Pak Damit | Marksman | 575 +68 | 59 +6.15 | 15 +2 | 0.86 | 103 | 76 | Medium | v3.89 |
| Puteri Santubong | Support | 610 +67 | 46 +5.4 | 17 +2 | 0.80 | 88 | 79 | Medium | v3.89 |
| Puteri Sejinjang | Tank | 845 +102 | 48 +5.2 | 27 +4 | 0.80 | 26 | 76 | Easy | v3.90 |
| Puteri Gunung Ledang | Support | 600 +66 | 46 +5.4 | 16 +2 | 0.82 | 90 | 80 | Medium | v3.90 |
| Naga Kecil | Marksman | 575 +67 | 57 +6.1 | 14 +2 | 0.95 | 100 | 78 | Medium | v3.90 |
| Si Tanggang | Mage | 625 +70 | 55 +7.5 | 16 +2.2 | 0.76 | 90 | 77 | Medium | v3.90 |
| Puteri Bongsu | Support | 570 +61 | 45 +5.1 | 16 +2 | 0.82 | 90 | 80 | Medium | v3.91 |
| Maya | Mage | 690 +78 | 63.5 +8.8 | 17 +2.4 | 0.76 | 90 | 77 | Hard | v3.91 |
| Kudin (of Kudin, Leman & Sani) | Tank | 725 +84, shared | 47 +5.6 | 31 +3.9 | 0.86 | 22 | 80 | Hard | v3.94 |
| Leman (of Kudin, Leman & Sani) | Fighter | 725 +84, shared | 60 +7.6 | 21 +2.7 | 0.98 | 24 | 86 | Hard | v3.94 |
| Sani (of Kudin, Leman & Sani) | Mage | 725 +84, shared | 49 +6.2 | 13 +1.8 | 0.82 | 86 | 81 | Hard | v3.94 |
| Si Kelam | Trickster | 775 +91 | 59 +7.8 | 22 +2.7 | 1.00 | 22 | 88 | Hard | v3.91 |

**Badang**, the strongman of the river
- Passive, *Kulit Batu:* after 6 s without being hit, the next hit does half damage.
- Skill 1, *Lontar Batu* (10 s): throw a boulder 110 px. The first enemy hit takes 70 + 10/lv + 60% and is stunned for 0.7 s.
- Skill 2, *Bahu Besi* (14 s): a shield of 110 + 22/lv for 3 s, and he cannot be slowed.
- Ultimate, *Angkat Bumi* (50 s): leap up to 105 px in 0.42 s. Nothing can touch or stop him in the air. Everyone within 50 px of where he lands takes 150 + 25/lv + 80% and is tossed for 0.9 s. A circle shows the place from the moment he jumps.

**Belalang**, the kampung sharpshooter
- Passive, *Damak Berbisa:* every third attack slows by 25% for 1 s.
- Skill 1, *Sumpit Tembus* (7.4 s): a dart that passes through everyone for 120 px: 72 + 10.6/lv + 78%.
- Skill 2, *Undur* (11 s): hop back 55 px, further over trees, and leave a thorn trap: 30 + 5/lv + 30% and a 40% slow for 1.5 s.
- Ultimate, *Hujan Damak* (54 s): darts rain on a circle of radius 45 within 120 px for 1.5 s: 150 + 24/lv + 90% in total.

**Nek Lampai**, the witch of Pulau Kelam
- Passive, *Pedas:* skills leave pepper that does 4% of the target's health over 3 s. Heroes only.
- Skill 1, *Serbuk Lada* (8 s): a cone 85 px long: 71 + 10.4/lv + 66% and a 35% slow for 1.2 s.
- Skill 2, *Bulatan Hijau* (13 s): a green circle of radius 38 within 100 px for 3 s: 80 + 10/lv + 70% in total.
- Ultimate, *Kawah Mendidih* (54 s): a cauldron tips over a circle of radius 50 within 115 px after 0.7 s: 135 + 21/lv + 85%, stunned for 0.6 s.

**Awang Semaun**, the swift warrior
- Passive, *Semangat:* each hit on a hero gives 5% attack speed for 4 s, up to 25%.
- Skill 1, *Langkah Semaun* (6.8 s, three moves, v3.62): press it three times. Twice a dash of 40 px that cuts everyone passed: 26 + 5/lv + 26%. Then a leap of 46 px that lands on a circle of 38 px: 40 + 7/lv + 40% and a 0.7 s stun.
- Skill 2, *Libas* (6.2 s): a spin 43 px around him: 70 + 10/lv + 70%.
- *Janji Pendekar* has a 50 s cooldown. Mark a visible enemy hero below 35% health anywhere. A quick press picks the eligible hero with the least health. The enemy hears a warning and both teams see the mark. Semaun stands still for 1.5 s, then leaps beside the target. A stun interrupts him. Hiding sends him to the last place he saw the target. He strikes 30% faster and heals for 30% of his damage for 4 s after landing. With no eligible enemy a quick press grants the original 7 s boost.

**Pelita**, your little lantern
- Passive, *Hangat:* allies within 70 px regain 0.7% health a second.
- Skill 1, *Percik* (7.5 s): a spark flies 100 px: 60 + 8/lv + 50%, and enemies hit are shown through bushes for 3 s.
- Skill 2, *Suluh* (10.5 s): heal the most hurt ally within 100 px, or itself: 64 + 12.8/lv + 42%.
- Ultimate, *Harimau Cahaya* (56 s, v3.67): Pelita becomes the white tiger of light from Chapter 20 for 8 s. Allies within 110 px, and Pelita too, get a shield of 100 + 22/lv for 4 s, and slows and stuns end. The tiger hits up close (24 px) for 125%, 1.15 times a second, runs 25% faster and has 12 more defence. Percik becomes *Sergap* (3.5 s): a leap of up to 80 px onto a circle of 30 px, 50 + 8/lv + 50% and a 30% slow for 1 s. Nothing hits Pelita in the air. Suluh and Hangat stay. A knockout ends it.

**Sang Kancil**, the clever mousedeer
- Passive, *Helah:* 15% faster for 2 s after using a skill.
- Skill 1, *Lompat* (7.2 s): leap 65 px, further over trees: 80 + 11/lv + 65% where he lands. Cannot be hit in the air.
- Skill 2, *Bayang Kancil* (10.6 s): leave a running copy for 3 s while he is unseen for 1 s. The copy bursts for 60 + 9/lv + 60%.
- Ultimate, *Hitung Buaya* (39 s): crocodile backs surface in a line 120 x 36: 140 + 24/lv + 95%, held for 0.9 s. He may run along them.

**Kesuma**, the silat master of the hidden village
- Passive, *Rentak:* every third hit in a row does 25% more.
- Skill 1, *Tumbuk* (8 s, three moves, v3.62): press it three times. Twice a step of 34 px with a punch, then a kick: 22 + 4/lv + 22%. Then a flying kick of 58 px, further over trees: 33 + 6/lv + 33% and a 0.6 s stun.
- Skill 2, *Sapu* (8.2 s): a low sweep 40 px around him: 52 + 8/lv + 45% and a 35% slow for 1.5 s. It heals him by 60% of the harm done to heroes.
- Ultimate, *Kunci* (38 s): lock one hero within 38 px: 100 + 15/lv + 55%, held for 0.8 s. Both stand still while it lasts.

**A skill of three moves (v3.62).** The cooldown counts from the first move. The next one is ready after 0.42 s and waits 3.5 s for its press. An attack is ready 0.13 s after a move, so the best run is move, hit, move, hit, move, hit. Three dots above the button show what is left. A knockout, or waiting too long, ends it.

**Sang Bualang**, the wind that rides a kite
- Passive, *Angin Belakang:* allies within 80 px move 5% faster.
- Skill 1, *Tiupan* (8.2 s): a gust 110 px long: 50 + 8.5/lv + 50%, and pushes everyone 25 px.
- Skill 2, *Pusaran* (19.2 s, v3.83): a whirlwind rushes 120 px in 1 s, stands there for 0.6 s more, and is gone.
  - **It sucks in** every enemy within 78 px, more the nearer they are: up to 95 px a second at the middle, half of that at the rim. A hero who walks straight away from its path gets out of it, a hero who stands still does not. Walls and trees hold people back.
  - **Whoever it touches** (28 px) takes 40 + 6/lv + 30% and flies round in the air for 0.7 s, along with the whirlwind, once each. They cannot act and can still be hit. They come down where it has got to.
  - Towers and the big ones (the Gergasi, the bosses) are only hurt. Someone in the middle of a leap is not touched.
- Ultimate, *Ribut* (58 s): a storm of radius 55 within 110 px for 2 s: 110 + 17/lv + 65% in total and a 30% slow. Best where the whirlwind has put them.

**Hang Tuah**, the guardian of Gunung Ledang (v3.89)
- Passive, *Semangat Waja:* the less health he has, the more he does, up to 30%.
- Skill 1, *Tikam Taming Sari* (7.7 s): dash 62 px and cut everyone passed: 58 + 9/lv + 55%. Hitting a hero leaves only 55% of the cooldown.
- Skill 2, *Patah Serangan* (10.2 s): for 0.75 s everything is turned away: blows, shots, pushes, stuns. Then a strike 46 px all round: 50 + 8/lv + 45%. If he blocked something: 80 + 13/lv + 70% and a 0.9 s stun. He can walk meanwhile.
- *Sumpah Setia* has a 52 s cooldown. Pick one living teammate anywhere, including yourself, to survive at 1 HP for 3 s. A quick press picks the ally with the lowest share of health among those hit by enemies in the last 3 s. If nobody qualifies, Hang Tuah protects himself. He keeps 25% faster strikes and heals for 12% of his damage for those 3 s.

**Laksamana Kebo Taruna**, the admiral of the great jong (v3.89)
- Passive, *Benteng Jong:* 6 more defence for each enemy hero within 120 px.
- Skill 1, *Lontar Sauh* (12.5 s): the anchor flies 115 px and pulls the first enemy to him: 55 + 9/lv + 50% and a 0.4 s stun. The big ones do not move.
- Skill 2, *Layar Perisai* (15 s): he and every friend within 80 px get a shield of 60 + 14/lv for 3 s, and slows, stuns and threads end.
- Ultimate, *Serbuan Jong* (52 s): after 0.45 s a ship rushes 120 px ahead: 140 + 22/lv + 75%, and everyone in its way is thrown up for 0.9 s.

**Pak Damit**, the cannon master of Kampong Ayer (v3.89)
- Passive, *Peluru Pecah:* every fourth shot bursts, and does 60% to everyone within 32 px.
- Skill 1, *Peluru Berantai* (9 s): two balls on a chain, 118 px: 75 + 11/lv + 70% and a 40% slow for 1.5 s.
- Skill 2, *Tong Bedil* (6 s): a barrel within 85 px, up to five at once, 30 s each. An enemy hero sets it off, or Pak Damit does: a click or tap on a barrel, or the skill pressed while it recharges (all of them). Barrels within 36 px of each other go up together. Each does 55 + 7/lv + 40% over 36 px, added up, and one 0.5 s stun.
- *Meriam Kampong Ayer* has a 55 s cooldown. Aim by direction. The minimap shows the aim line and the moving shot. The cannonball travels up to 1,900 px and pierces units. It deals 160 + 25/lv + 95% Power up to 240 px, falling linearly to half at 1,200 px and beyond. Beyond 240 px heroes in their own fountain are safe from damage and push. It never hits structures.

**Puteri Santubong**, the weaving princess (v3.89)
- Passive, *Sulaman:* after a skill the nearest friend within 110 px gets a shield of 18 + 5/lv for 3 s.
- Skill 1, *Benang Emas* (9.5 s): a thread 112 px long ties the first enemy for 1 s: 60 + 9/lv + 50%. Whoever is tied cannot walk, dash or leap, but can strike.
- Skill 2, *Kain Pelindung* (11.5 s): the friend within 105 px with the least health gets a shield of 60 + 12/lv + 38% for 3.5 s and walks 20% faster for 2 s.
- Ultimate, *Tenunan Agung* (55 s): a web of radius 54 within 110 px: 110 + 18/lv + 70%, tied for 1.3 s. It lies there for 3 s and heals friends in it by 55 + 11/lv + 42% in all.

**Puteri Sejinjang**, the princess who pounds rice (v3.90)
- Passive, *Lesung Berat:* every fourth hit stuns for 0.35 s.
- Skill 1, *Hentak Antan* (10 s): after 0.3 s the ground cracks 84 px ahead: 65 + 10/lv + 55% and a 0.5 s stun.
- Skill 2, *Tampi* (13.5 s): a cone of 72 px: 45 + 7/lv + 35%, pushed back 34 px. She gets a shield of 80 + 16/lv for 3 s.
- Ultimate, *Lesung Gergasi* (59 s): a mortar of radius 48 within 100 px. The pestle comes down 3 times in 1.2 s: 165 + 27/lv + 80% in all, and each blow stuns for 0.35 s.

**Puteri Gunung Ledang**, the princess of the mountain (v3.90)
- Passive, *Bunga Ledang:* every third attack heals the friend within 110 px who needs it most, or herself, by 12 + 3.5/lv.
- Skill 1, *Jambatan Emas* (12 s): a bridge 115 px long for 2.5 s: 60 + 9/lv + 50% and a 30% slow where it lands. Friends on it run 30% faster and heal by 25 + 5/lv + 15% in all.
- Skill 2, *Embun Pagi* (13.4 s): she and every friend within 95 px heal by 42 + 8.5/lv + 28%.
- Ultimate, *Kabus Gunung* (62 s): mist of radius 78 for 4 s. 60 + 10/lv + 40% as it falls. Friends in it cannot be seen until they strike or an enemy hero is within 40 px, and heal by 120 + 22/lv + 70% in all. Enemies in it are 35% slower.

**Naga Kecil**, the little dragon of the lake (v3.90)
- Passive, *Air Pasang:* 15% more harm to whoever is slowed.
- Skill 1, *Pancutan Air* (8.4 s): a jet 118 px long through everyone: 65 + 10/lv + 65%, a push and a 35% slow for 1.5 s.
- Skill 2, *Selam* (13 s): dive up to 70 px, also under trees. Nothing hits him. Where he comes up: 45 + 8/lv + 40% and a 30% slow for 1.2 s.
- Ultimate, *Ombak Besar* (52 s): a wave 68 px wide goes 120 px: 140 + 23/lv + 85%, carried 48 px along and stunned for 0.35 s.

**Si Tanggang**, the captain who became stone (v3.90)
- Passive, *Sumpahan:* a hero whom his skills hit takes 10% more harm from everyone for 3 s.
- Skill 1, *Karang Tajam* (6.8 s): coral of radius 27 within 105 px: 80 + 12/lv + 70% and a 0.5 s stun.
- Skill 2, *Jadi Batu* (18 s, since v3.98): stone for 1.3 s. He cannot move, nobody can choose him or hurt him, and he gets back 20% of his full health in four steps. Then it explodes over 58 px: 60 + 10/lv + 55% and a 35% slow for 1.5 s. A tower lets go of him at once, and a monster waits for him or turns to somebody else.
- Ultimate, *Sumpah Batu* (50 s): 110 px ahead and 60 px wide: 122 + 18/lv + 72%, and everyone is stone for 1 s.

**Puteri Bongsu**, the youngest of the seven sisters (v3.91)
- Passive, *Arus Tenang:* skills of friends within 90 px are ready again 8% sooner.
- Skill 1, *Kolam Mayang* (10.5 s): a pool of radius 36 within 105 px for 2.5 s: 54 + 8/lv + 45% to enemies and 35 + 7/lv + 30% of healing to friends, both in all.
- Skill 2, *Lagu Laut* (13.5 s): a song 112 px long. The first enemy it reaches takes 50 + 8/lv + 45% and walks to her for 1 s.
- Ultimate, *Tujuh Beradik* (61 s): for 5 s her sisters dance 62 px round her, wherever she goes: 130 + 21/lv + 70%, a 25% slow, and 78 + 14/lv + 42% of healing, both in all.

**Maya**, the laugh in the dark (v3.91)
- Passive, *Gema Tawa:* enemy heroes within 75 px walk 8% slower.
- Skill 1, *Hilai Tawa* (8 s): a cone of 78 px: 72 + 11/lv + 65%, and they run from her for 1.1 s.
- Skill 2, *Hilang Sekejap* (10 s): up to 80 px, also over trees: 45 + 8/lv + 40% where she comes out.
- Ultimate, *Jeritan Malam* (51 s): a scream over 78 px: 138 + 22/lv + 85%, and they run for 1.3 s.

**Kudin, Leman & Sani**, three friends who take turns (v3.94; in v3.91 they walked together)
- One is on the field. A switch every 6 s, and whoever comes in is 20% faster for 0.8 s. The skills of those who wait come back at 50% of the speed. Not while stunned, frightened or charmed.
- Passive, *Setia Kawan:* below 35% health they get a shield of 60 + 13/lv for 3 s and run 20% faster, once every 40 s.
- Kudin, *Gelang Asap* (9 s): smoke over 50 px: 48 + 7/lv + 35%, a 35% slow for 1.5 s and a shield of 55 + 10/lv. *Rempuh* (11.5 s): a charge of 64 px: 52 + 8/lv + 40%, pushed 30 px.
- Leman, *Baling Durian* (9.3 s): thrown up to 96 px: 58 + 9/lv + 50% and a 0.4 s stun. *Durian Luruh* (9.5 s): a leap of 74 px that lands on a circle of 32 px: 64 + 10/lv + 55%.
- Sani, *Nada Tinggi* (8.4 s): a note that flies 128 px through everyone: 57 + 8.8/lv + 55%. *Lagu Semangat* (16 s): 34 + 7/lv + 24% health for every friend within 90 px.
- Ultimate, *Tiga Sekawan* (64 s): thrown up to 105 px, all three strike a circle of 44 px together: 130 + 20/lv + 70% and a 0.5 s stun. For 5 s after that every blow is three and does 50% more.
- A hero of your own can still take *Tiga Mantera*, *Tolak Ramai-ramai* and *Tiga Sekawan*.

**Si Kelam**, the shadow that eats light (v3.91)
- Passive, *Anak Malam:* at night 8% more harm and 6% faster on foot.
- Skill 1, *Telan Cahaya* (7 s): a bite of 58 px: 72 + 11/lv + 65%. It heals him by 50% of the harm.
- Skill 2, *Larut* (12 s): unseen for 1.6 s and 30% faster for 2.4 s. The next blow does 70% more.
- Ultimate, *Gelap Gelita* (48 s): darkness of radius 70 for 3.5 s: 140 + 23/lv + 80% in all, and enemies in it cannot use skills.

**How long fights should last** (one hero against one, all skills landing, equal level): one light hero (Belalang, Nek Lampai, Sang Kancil, Sang Bualang) beats another in 7 to 13 s at level 1 and 4 to 9 s from level 5. Badang lasts 11 to 24 s against anyone. If a single hero can remove another from full health in under 3 s before level 10, lower the damage.

**Bots choose items in this order**

- Badang: Gelang Rotan, Perisai Belulang, Loket Fajar, Baju Landak, Mangkuk Jamu
- Belalang: Busur Nibong, Keris Pusaka, Rantai Mutiara, Lembing Buluh, Selendang Angin
- Nek Lampai: Kitab Mantera, Keris Pusaka, Loket Fajar, Lembing Buluh, Mangkuk Jamu
- Awang Semaun: Gelang Rotan, Keris Pusaka, Rantai Mutiara, Perisai Belulang, Lembing Buluh
- Pelita: Kitab Mantera, Gelang Rotan, Loket Fajar, Mangkuk Jamu, Terompah Kayu
- Sang Kancil: Keris Pusaka, Gelang Rotan, Selendang Angin, Kitab Mantera, Lembing Buluh
- Kesuma: Gelang Rotan, Keris Pusaka, Perisai Belulang, Rantai Mutiara, Lembing Buluh
- Sang Bualang: Kitab Mantera, Gelang Rotan, Keris Pusaka, Terompah Kayu, Lembing Buluh
- Hang Tuah: Keris Pusaka, Gelang Rotan, Rantai Mutiara, Perisai Belulang, Lembing Buluh
- Kebo Taruna: Perisai Belulang, Gelang Rotan, Baju Landak, Loket Fajar, Mangkuk Jamu
- Pak Damit: Busur Nibong, Keris Pusaka, Lembing Buluh, Rantai Mutiara, Kitab Mantera
- Puteri Santubong: Kitab Mantera, Loket Fajar, Mangkuk Jamu, Gelang Rotan, Terompah Kayu
- Puteri Sejinjang: Gelang Rotan, Perisai Belulang, Baju Landak, Loket Fajar, Mangkuk Jamu
- Puteri Gunung Ledang: Kitab Mantera, Mangkuk Jamu, Loket Fajar, Gelang Rotan, Terompah Kayu
- Naga Kecil: Busur Nibong, Keris Pusaka, Rantai Mutiara, Lembing Buluh, Selendang Angin
- Si Tanggang: Kitab Mantera, Keris Pusaka, Loket Fajar, Lembing Buluh, Mangkuk Jamu
- Puteri Bongsu: Kitab Mantera, Gelang Rotan, Mangkuk Jamu, Loket Fajar, Terompah Kayu
- Maya: Kitab Mantera, Keris Pusaka, Loket Fajar, Lembing Buluh, Terompah Kayu
- Kudin, Leman & Sani: Keris Pusaka, Gelang Rotan, Kitab Mantera, Selendang Angin, Lembing Buluh
- Si Kelam: Keris Pusaka, Selendang Angin, Gelang Rotan, Rantai Mutiara, Lembing Buluh

Upgrades come in between: the first two items, the first to level 2, the third item, then the rest by turns (`wishes` in `moba-data.js`). The same order is the suggestion shown to the player.

### Your own hero (v3.84, asked by the owner)

The tab **My Hero** builds a hero of your own. One is kept on the device. Since v3.85 it is you, as you look in the story, with a weapon instead of the body of one of the eight (asked by the owner: "the hero should be replicated from how the player look like in story mode ... There should be selection of melee or range basic attack ... more option on weapon type styles"). Its choices:

| Choice | From | What it brings |
|---|---|---|
| Look | hair, outfit and skin of the story | only the pictures. Either the same as in the story, and then saving it here changes it there, or a second look only for the 5v5 |
| Weapon | five for melee, five for ranged | the attack (how far, how fast, how hard), and the passive |
| First skill, second skill, ultimate | any hero | the skill, on its usual button, open from the usual level |
| Category | Health, Defence, Power, Speed, Range | health, Power, defence and speed, which Bangkit game comes, what grows with each win, the colour of the aura, and what the shop suggests |

The weapons. Reach in px, and attacks a second, before the category and items:

| Melee | Reach | Attacks | Passive |
|---|---|---|---|
| Silat (fists and feet) | 20 | 1.05 | Each hit on a hero makes the next one come faster |
| Keris (a quick, wavy blade) | 22 | 1.10 | Every third hit in a row does more |
| Parang (a broad blade) | 24 | 0.95 | Faster for 2 s after a skill |
| Tombak (a long spear) | 34 | 0.85 | Every third hit slows |
| Gada (a heavy mace) | 24 | 0.75 | After 6 s unhurt, the next hit does half damage |

| Ranged | Reach | Attacks | Passive |
|---|---|---|---|
| Sumpit (a blowpipe) | 94 | 0.90 | Every third dart slows |
| Panah (a bow) | 100 | 0.80 | Every third arrow in a row does more |
| Lastik (a quick slingshot) | 88 | 1.15 | Friends near you walk faster |
| Seligi (heavy throwing spears) | 82 | 0.62 | Skills leave pepper that burns heroes |
| Tongkat Cahaya (a staff of light) | 86 | 0.80 | Friends near you slowly heal |

- **Melee is stronger face to face.** It has more health, more defence and harder blows, and it walks 3 px a second faster, so with attacks alone each of the five beats each of the five ranged weapons when both stand still (`tools/test-moba.mjs` plays all 25 duels). Ranged pays for its reach with that. All in all both should win about as often.
- That makes 25,600 heroes, in 64 looks. Nothing is left out: a keris fighter can become the tiger of light, and an archer can leap like Badang.
- Several people in a team may bring an own hero, with the same look and weapon too. Bots never bring one.
- **No mix may be a sure winner.** Skills that win more than the others have other numbers in a mix (`other` in `src/moba-own.js`), and the weapons are tuned against each other (`weapons`). The page shows the numbers as they are there. The eight heroes themselves stay as they were.
- No attack reaches further than 105 px, so no mix can stand where a tower does not reach.

### Bots

In v3.112, Hang Tuah watches for a teammate who has just taken a hit and has at most 23% health. When he is fighting nearby enemies he can save the oath for himself. Awang Semaun looks for a foe he can finish, avoids jumping under enemy towers and stays near home when the base is in danger. Pak Damit leads distant targets and skips heroes sheltered in their own fountain. Reaction time, aim and willingness to cast depend on bot difficulty.

Every empty place is filled by a bot, so a match is always 5v5. Offline you play with four and against five. A bot thinks every 0.2 s, not all in the same step, and picks the best-scoring plan: retreat, fight, push a lane, defend, take a camp, take the giant, go home to heal. It uses the same inputs as a player and never sees more than a player would.

| | Reaction | Aim error | Behaviour |
|---|---|---|---|
| Easy | 450 ms | large | Rarely uses its ultimate, retreats late, never dives a tower |
| Normal | 300 ms | medium | Uses skills together, retreats below 30% health, joins fights nearby |
| Hard | 180 ms | small | Finishes laskar, takes the giant, focuses the weakest hero |

**Jobs.** Each team has one hero at the top, one in the middle, two at the bottom, and one who roams.

| Job | Suits | What the bot does |
|---|---|---|
| Top | Badang, Awang Semaun, Kesuma, Hang Tuah, Kebo Taruna, Puteri Sejinjang | Holds the lane alone, joins fights after level 4 |
| Middle | Nek Lampai, Sang Bualang, Si Tanggang, Maya | Clears waves, helps the nearest lane |
| Bottom (2) | Belalang, Pak Damit or Naga Kecil with Pelita, Puteri Santubong, Puteri Gunung Ledang, Puteri Bongsu, Badang, Kebo Taruna or Puteri Sejinjang | Farms safely, then pushes together |
| Roam | Sang Kancil, Kesuma, Hang Tuah, Kudin with Leman and Sani, Si Kelam | Phase 1: helps whichever lane is losing. From Phase 2A: clears the jungle and leads the team to the giant |

The player picks a job before the match and the bots take the rest. After the first two outer towers fall, or at 6:00, bots stop holding lanes and group up in threes to fives. Teammate bots follow pings.

**Their Tiang Seri is in danger (v3.59, and before it is hit since v3.73):** as soon as enemies are near it, bots drop everything and go home the quicker way (walking or the way home). Three come for one hero, four for two, and everyone for three, for the giant, or when it is hit. One or two laskar call only the quickest two. They stay until the attackers have gone. This comes before pings. Easy bots notice after 0.8 s, Normal after 0.4 s and Hard after 0.2 s.

**A tower is hit, or a friend (v3.63):** the quickest bots come, and only as many as it takes. This comes before pings, camps and lanes, but a bot that answers a ping is left alone.

- *A tower:* when it loses health, or three or more enemies walk up to it. One fewer than the attackers come, since the tower fights too, and as many as they are once it is half down. Three or more come for the giant, and one for a group of laskar. They walk or take the way home, whichever is quicker, and do not set out when the tower will be gone before they arrive.
- *A friend, bot or person:* when outnumbered, below 55% health, or 14% of it lost. Bots within 420 px come (Easy 260, Hard 460) until the fight looks fair, and go for whoever is doing it. Nobody comes when it is hopeless.
- Nobody leaves a fight, a tower with their own laskar at it, or a Gergasi or a camp that is nearly beaten. Sang Kancil is quick but frail: he comes to friends only when he is well, and to a tower only against one hero.
- *A won fight:* a team that is two or more ahead after 6:00 goes for the tower it can be hitting soonest, before any monster. They meet at the edge of its reach and go in when three are there.

---

## 7. UI and UX

### Principles

1. **Hands first.** On a phone, everything used in a fight sits under a thumb. On a computer, it is all within reach of the skill keys and mouse. Everything else sits at the top.
2. **The middle belongs to the fight.** Nothing is drawn there except short announcements near the top.
3. **Never rely on colour alone.** River is teal with a **diamond**. Forest is coral with a **circle**. The mark shows on bars, the minimap and the score.
4. **One loud thing at a time.** Announcements wait in line.
5. **Every press answers within 100 ms,** even when the answer is "not ready".

### Computer and phone

One game with two layouts, **Touch** and **Keyboard and mouse**. The rules, heroes, map, camera height, art and screens are the same. Only the fight controls and a few details differ.

| | Touch: Android, iPhone, tablet | Keyboard and mouse: Windows, Mac, Linux |
|---|---|---|
| Moving | Stick under the left thumb | Right-click the ground or minimap. WASD is available in the menu |
| Aiming | Drag from the skill button, or tap for automatic | Toward the mouse pointer |
| Fight buttons | Large, bottom right | Drums on the riverboat at the bottom centre, each with a key label |
| More information | Press and hold | Point at it |
| Menus | Tap. Targets at least 48 px on the screen | Click, or arrows, Enter and Esc. A clear outline on the chosen item |
| Screen | Landscape, clear of the notch and home bar. The game's own "turn your phone" message already covers portrait | Any window size, changed at any time during a match. F for full screen |
| Interrupted | Call or app switch: an offline match pauses | Tab hidden: an offline match pauses. Another window clicked: let go of every key |

**Choosing the layout**

- Start with `LC.TouchHUD.enabled(scene)`.
- If the player has not chosen one in the settings, follow what they use: the first touch shows the Touch layout, and the first key or real mouse press shows the other. This matters on laptops with touch screens and tablets with keyboards. Check `pointer.wasTouch`, and never switch while a finger is down.
- Build both layouts from one list of buttons, with a position and size for each layout. Do not write two HUDs.

**On a computer, also**

- Stop the browser's right-click menu on the game canvas while this mode is open, and remove that listener on the way out.
- Capture Tab, Space and the arrow keys so the page does not scroll or lose focus.
- A click on a button must never also attack.
- In click-to-move mode the keris pointer changes with the target. The top and bottom edges pan the free camera even over the HUD.
- Read keys by position (`event.code`), so other keyboard layouts work.

**Fair together.** Both layouts send the same inputs (section 8), so neither gets faster attacks or longer range. Phones and computers can share a room in Phase 3.

### Style

Match the home screen in `TitleLobby.js`.

| Use | Colour |
|---|---|
| Panel / row / selected row | `#211a2c` at 92% / `#2d2339` / `#55394b` |
| Border / inner line / highlight | `#a47a62` / `#6b4c5a` / `#ffd694` |
| Text / quiet text | `#fbecc8` / `#c9b48e` |
| River team / Forest team | `#79e6da` / `#ff9276` |
| You | `#ffd694` outline |
| Heal / shield / danger | `#8fe388` / `#dfe9ff` / `#e76f51` |

- Font: the game's own. The smallest text in this mode is **22** game pixels, which is about 12 px on a small phone. Many older screens use 13 to 15: do not copy those sizes here.
- Panels have 12 px corners and a 2 px border. Round buttons are smooth circles.
- Panels open in 160 ms and close in 100 ms.

### Screens

```
Home > GELANGGANG RIMBA > [ Duel 1v1 ]  [ Lima Pendekar 5v5 ]
                                             |
                    Play with bots / Host room / Join room
                                             |            |
                              Hero pick      |      Room (code, two teams) > Change hero
                                             |            |
                                       Match > Result > Again / Leave
```

**Entrance.** The current lobby card gains two large choices at the top: "Duel 1v1" and "Lima Pendekar 5v5". Remember the last choice. Under 5v5: **Play with bots** goes straight to the hero pick, and **Host room** or a code with **Join room** opens the Room. A "Beta" tag stays on the new mode until the owner removes it.

**Hero pick** (drawn in Phaser)

```
+----------------------------------------------------------------------+
| <  Choose your hero          You [Bot] [Bot] [Bot] [Bot]    Normal v |
| +------+ +------+ +------+ +------+  +------------------------------+|
| |Badang| |Belal.| |Lampai| |Semaun|  |  (hero, large, moving)       ||
| | Tank | |Marks.| | Mage | |Fight.|  |  Nek Lampai   Mage   Medium  ||
| +------+ +------+ +------+ +------+  |  (o) Serbuk Lada    slows    ||
| |Pelita| |Kancil| |Kesuma| |Bualng|  |  (o) Bulatan Hijau  area     ||
| |Suppt.| |Trick.| |Fight.| | Mage |  |  (O) Kawah Mendidih stun     ||
| +------+ +------+ +------+ +------+  +------------------------------+|
| Job: [Top] [Middle] [Bottom] [Roam]  [         START MATCH          ]|
+----------------------------------------------------------------------+
```

- Cards take 54% of the width, the heroes role by role (v3.89: three rows of four, and five in a row on a wide screen once there are more than twelve), and the details 40%. Cards use the short name (Semaun, Lampai, Kancil, Bualang). Tapping a card shows the hero moving and using Skill 1.
- One short sentence per skill. Hold a skill icon, or point at it with the mouse, for the numbers.
- On a computer, the arrows choose a hero, 1 to 4 choose a job, Enter starts and Esc goes back.
- The last hero and job you played are already chosen, so START works with one tap. Picking a hero suggests a job that suits it.
- Both teams may have the same hero. One team may not have two, **except in Phase 1**, where only three heroes exist: then allow repeats, and spread them so no team has more than two of one hero.
- Phase 1 shows three heroes, and the other five as "Coming soon".
- **Aura** (v3.84), beside the hero: opens a page with the six looks on your own hero, growing from one win to three. A tap chooses, Done goes back. Keys: `R` opens it, the arrows or 1 to 6 choose, Enter goes back.

**My Hero** (v3.84, `moba-ui-own.js`), a tab between Hero and Commander. The cards make room for a row with **Melee**, **Ranged** and the five weapons of that kind, three rows of eight pictures (first skill, second skill, ultimate), always in the same order of heroes, and the five categories, each with a bar that shows how much of it your hero has now. What you have chosen stands in gold over each row. The box on the right plays your hero and shows its three skills. Job, battle spell and START stay where they were. Keys: up and down choose the row, left and right the choice, `Tab` goes to the next tab. Point at a picture, or hold it, to read what it does. Melee and Ranged remember the weapon you had last.

**Your look** (v3.85, `drawLook` in `moba-ui-own.js`), a button beside your own hero, key `L`. On the left you see yourself as in the 5v5, moving, and beside it as in the story. On the right are rows of four for hair, outfit and skin, and the choice **Same as in the story** or **Only for the 5v5**. Nothing changes until **Save look**. Cancel, `<` and Escape leave everything as it was.

**Room** (`moba-ui-room.js`). The code in large letters, both teams with five rows each (name, hero or "Own hero" with the pictures of its weapon and its three skills, job, and Host, Phone, Computer or Joining), and "Bot" in the empty rows. Everyone has Change hero: heroes a teammate has are faded and show that person's name. The host also has the bot level, Together or Two teams, a tap on a person to move them, and START MATCH, which waits until everyone is connected. Codes leave out letters and digits that look alike in the game's font.

### Match screen

Positions are in game pixels. The game is always 640 high or more, and `w` is the current width: 1421 on a 915 x 412 phone. Measure from the edge given, and add `LC.safeArea()` on each side.

**Touch layout**

| Element | Centre or box | Size | Shows |
|---|---|---|---|
| Minimap | box at left 16, top 16 | 224 x 134 | Lanes, towers, heroes, camps, camera frame |
| Quick buy | box at left 16, top 158 | 224 x 76 | Next item and its cost. Glows when affordable. One tap on the left 148 px buys. The basket on the right opens the shop |
| Score | box centred, top 8 | 300 x 48 | Knockouts, time, towers left |
| Announcement | box centred, top 104 | 420 x 48 | One line, 1.6 s |
| Your record | box at `w-350`, top 16 | 150 x 56 | Knockouts / falls / helps, manik |
| Scoreboard button | `w-146`, 48 | draw r 26, touch r 43 | |
| Menu button | `w-52`, 48 | draw r 26, touch r 43 | |
| Stick (resting) | 176, `h-150` | r 84 | Appears where the thumb lands: x < 40% of `w`, y > 240 |
| Attack | `w-104`, `h-104` | r 62 | |
| Skill 1 | `w-262`, `h-93` | r 44 | |
| Skill 2 | `w-221`, `h-210` | r 44 | |
| Ultimate | `w-101`, `h-266` | r 48 | Gold ring when ready |
| Battle spell (Phase 2B) | `w-349`, `h-184` | r 43 | |
| Balik (recall) | `w-367`, `h-62` | r 43 | |
| Cancel aim | `w-104`, `h-418` | r 40 | Only while aiming |
| What the last boss left (Cheer and others) | box centred, top `h-50` | 124 x 32 | Only while it lasts. Between x 268 and `w-418` on narrow screens |

**PC hero HUD (v3.108).** Both movement options use the [kampung layout](previews/5v5-kampung-3.108.png). The house and stall sit by the bottom corners. The riverboat stays centred. The space between them remains open for movement clicks. Point at a stat, portrait, ability or item to see its details. A panel fades to 45% when it covers a visible enemy and becomes fully visible again when the pointer returns.

| Section | What it shows | Default keys |
|---|---|---|
| House | Portrait, name, team crest and level. Green tracks health, pale blue shows shields and purple tracks XP | |
| Stats under the portrait | Power, defence, attacks per second, health drain, range, speed, shorter cooldowns and defence ignored | |
| Riverboat | Attack move, two skills, ultimate, battle spell and Balik. Each drum shows its key and any cooldown or level requirement | A, Q, W, R, D, B |
| Sekawan | A friend at either end of the boat can take over | Z, X |
| Market stall | Five equipment pockets with tier markers. The pockets marked 6 and 9 open at those levels. Click the suggestion beside the basket to buy it | |
| Basket and manik | Click to open or close the shop | P |

The ring around Attack fills as the finishing blow approaches. Both layouts show ×2 and ×3 as taps speed up.

**Both layouts**

- When `w` is under 1150, your record moves to `w-166`, top 96, the same size.
- Checked for overlaps. Touch: 1421, 1387, 1315, 1138 and 960 wide by 640, and 960 x 720. Keyboard and mouse: 1664, 1517, 1365, 1138, 1024 and 960 wide by 640, and 960 x 720, 768 and 960. Every touch fight button is at least 48 px across on a 740 x 360 phone.
- On the minimap, the gelanggang is a clay-coloured block, heroes are small faces (at least 14 px), laskar are single dots, and your own hero has a gold ring. Ten heroes must stay readable there.
- **Ten heroes in one fight.** Draw your hero on top. Fade allied skill effects to 50%, and never fade enemy ones. Show at most 12 damage numbers at once. When hero bars would overlap, stack them upward.

### Controls

| Action | Touch | Keyboard and mouse |
|---|---|---|
| Move | Left thumb | Right-click the ground or minimap. Hold the right button on the field to follow the pointer. S stops movement and basic attacks |
| Attack | Tap an enemy or tap or hold Attack | Right-click an enemy to chase and keep attacking. Click it repeatedly to build up a finishing blow |
| Attack move | — | A then left-click the ground, or Shift + right-click |
| Skill 1, Skill 2, ultimate | Tap to aim automatically, drag to aim | Q, W, R then left-click. Hold Shift for a quick cast |
| Cancel aiming | Drag to Cancel or back to the button | Right-click or Esc |
| Battle spell | Tap | D |
| Balik | Tap | B |
| Inspect a unit | Tap an enemy hero to lock and attack | Left-click a unit to see its health. Left-click open ground to clear |
| Camera | Follow your hero | Pan at the edges, use arrow keys or click the minimap. Hold Space to center or press Y to toggle camera lock |
| Scoreboard / shop | Buttons | Hold Tab / P |
| Menu | Button or Android back | Esc |
| Full screen | Automatic, as in the rest of the game | F |

In full screen, browsers use Esc to leave it, so the Menu button must always be visible.

**PC hero layout (v3.106).** The keris cursor is turquoise on open ground, blue with a plus sign over a teammate and red with a chevron over an enemy. A crosshair shows when aiming or issuing an attack move. A ground marker shows the destination. Losing sight of a target ends a chase. Attack move resumes the route when the way is clear and leaves neutral camps alone.

**Aiming with the mouse.** Press a skill key to show the skill's shape. Left-click to confirm, or use Shift with the key to cast immediately at the pointer. A pointer beyond the range aims at the furthest point the skill can reach. Skills that need no aim fire immediately.

**WASD option.** Choose Esc → Movement to switch. This layout keeps WASD or arrows to move, left-click or Space to attack, Q/E/R to aim and cast on release, C for the battle spell and right-click to lock. Each layout remembers its own key bindings. Commander and touch controls are unchanged.

**Aiming by drag.** Dragging from a skill button draws its real shape on the ground from your hero: a line, cone or circle, at true size. The shape is white, and gold when it would hit a hero. Releasing casts. Dragging onto Cancel, or back to the button's centre, cancels it and does not use the cooldown.

**Button states**

| State | Looks like |
|---|---|
| Ready | Full colour. A short glow the moment it returns |
| Cooling down | Dark sweep and the seconds left, in 26 px |
| Locked | Grey, with the level that opens it ("Lv 4") |
| Pressed while not ready | Small shake and a soft click |
| Stunned | All skills dim, with a chain mark |

**Above each hero:** level, health bar in pieces of 100 health with a stronger line at every 1,000 (v3.63.1), shield in white, and the team mark. Yours is wider with a gold outline, green (red under 30%), with your health in numbers just above it and your experience as a thin line under it. There is no health bar at the bottom of the screen any more (v3.63.2, the owner's wish). A bar grows with a very tough hero, up to 126 px, so that a piece stays about 3 px wide. Teammates show a name. Laskar show a thin bar only after being hurt.

**Danger the player must notice**

- Entering tower range: the range circle appears, and turns red when the tower aims at you.
- Low health, under 30%: a soft red edge that pulses once a second.
- Enemy skills with a delay: the exact area shows on the ground, filling up until it lands.

**Announcements:** first knockout, hero knocked out (with both faces), tower fallen, Gergasi awake, Gergasi won, last dusk. No voice.

**Pings:** hold the minimap, with a finger or the mouse, and slide to Attack, Defend, Help or Gergasi beside it. A tap on the map keeps the four open for 3.5 s, to tap one. Help marks where you stand, and Gergasi the lower ring. One ping in 1.5 s. The three nearest bots that are free answer for up to 16 s. There is no text chat, which keeps play safe for children.

**A tower falls:** it shudders and leans for 0.6 s, then breaks into pieces that tumble, bounce and fade, with dust, and leaves its rubble. The camera stays with your hero. A tower nobody on this screen can see is rubble at once, and only heard.

**The Tiang Seri falls:** the match is over, so the buttons and bars go away, two dark bands slide in, and the camera glides to it by itself (0.6 to 1.35 s, by distance) and moves a little closer (zoom 3). Light breaks through its cracks for 1.25 s, it bursts, the lantern goes out, and the winners hop. The result opens 2 s later. A tap or a key opens it sooner, but not before the tower is down, because everyone is still tapping then. With reduced motion the camera cuts there, and nothing shakes.

**Knocked out:** the hero sits down, eyes shut and head up, with three stars going round. Nobody lies on their side or upside down. The scene fades to grey. Show the time left, who knocked you out and with what (three lines at most), and the shop. Choose one of your four teammates' faces to watch them, or drag to look around (v3.72). One tap folds the box to a single line, and the game remembers that.

**The small game (v3.76)** takes the place of that box while it lasts: 480 x 244, with a border in the colour of the aura, the time left as a line, one large picture, a dot for each try, and how to play it in one line for the layout in use. A finger can press anywhere (left or right half, or the crocodile itself, where that matters). On a computer: Space, the arrow or walking keys, or the mouse, and X skips. Since v3.79 a page comes before it and another after a win, see below. At home it opens in the same place while your hero stands in the pool. The shop still opens, over it. The **fighting bar** is the line under your experience, in the colour of your aura, with three marks for the wins. It glows when it is full.

**How to get your aura (v3.79, asked by the owner).** Three places:
- *In the box after a knockout*, when no small game opens: how full the fighting bar is in percent, and the two steps ("1. Fight enemy heroes to fill it", "2. Win a small game: +8 defence"). Before 2:00 it says from when, and with all four wins it says what you have.
- *The page before a small game* (560 x 430): how many you need, an example of the same game that plays itself with a hand or the keys of the layout in use, what a win gives ("+8 defence", "Defence 38 to 46"), your own hero under the crown, and **Start** (a tap, a click, Space or Enter). Skip keeps the bar full. The first time you see each kind it waits 12 s, later 6 to 12 s, and then starts by itself. Who reads for long is back in the pool before it is over and finishes it there. A key pressed in the first 0.6 s does not start it, because everyone is still hitting keys then.
- *The page after a win* (480 x 318, 4 s): your hero, the new crown coming down, the number counting up from old to new, the wins so far, and all that your aura gives by now.

**A run of knockouts (v3.80, asked by the owner).** A ribbon of woven cloth, 64 high, just under Sang Murai's bubble: the face of the hero, the name in Malay ("Rebah Tiga!"), the English below ("Triple knockout!", or "Siti: triple knockout" for somebody else), and five places that fill with the faces of those who fell. Your own says what it paid ("Triple knockout! +100 manik"). Its edge has the colour of the team, and the enemy's name for it is red. From three on there is light behind it, and sparks for all five. It stays 2.4 to 3.8 s, keeps clear of the map, the boxes and your own health, and is only one line in the news box while a box, the shop or a small game is open. The hero who did it gets rings of light, but never one that you cannot see.

**The call home (v3.81, asked by the owner).** When the Commander calls, a box of 412 x 146 opens under your hero, clear of the stick and the fight buttons: "Nakhoda Idris calls you home!", a line in seven colours that runs out in 6 s, a large green **Accept** (Y) and a smaller **Decline** (N). After Accept a column of coloured light strikes, your hero turns white, is drawn out and gone, a bow of seven colours grows over the field to the Tiang Seri, and for 0.8 s you rush through a tunnel of light. That also hides the jump of the camera. A songket pattern is left on the ground at both ends for 6.5 s. With reduced motion there is a soft cross-fade instead of the tunnel. An enemy who goes up from a bush is not shown.

**[Kedai shop](previews/5v5-kedai-3.109.png) (v3.109)** opens in the middle of the screen, on every device (asked by the owner). The match keeps running. On PC the house and the stall stay in view beside it, and the boat makes room. On touch the round buttons it would cover are hidden until it closes, and the stick and the attack button stay. Because it covers your hero, its header shows the bar of Balik, or how long until you are back.

- **Recommended** opens by default every time. A star marks the same purchase or upgrade as quick buy.
- **Counters** ranks items against the enemy lineup and updates when opponents level up or change equipment. Pick a card to see the matchup and why the item helps. For example, Lembing Buluh pierces defence and Baju Landak reflects basic attacks.
- **All items** shows all twelve pieces of equipment in number-key order.

Tap a card once to inspect the next tier and again to buy, or use the Buy or Upgrade button. The beads show the current tier. Select an owned item in the bottom row to see its sale price. Locked slots show the level needed to open them.

On PC, P opens and closes the shop. Page Up and Page Down change tabs. Use the arrows to select, Enter to buy and Delete to sell. The keys 1 through 9, 0, - and = always buy in catalogue order.

**Scoreboard:** both teams side by side, five rows each: hero, level, knockouts / falls / helps, manik, items. The match keeps running.

**Sang Murai (v3.60):** the commentator, a magpie-robin on a piece of bamboo beside the score. His words show in a bubble under him, Malay first and English below. What he says and when is in `docs/sang-murai-script.md`.

**The replay (v3.87, asked by the owner).** After the Tiang Seri has fallen it opens by itself, before the MVPs: a dark band above with the red dot, what is shown ("The last 10 seconds", "First knockout", "Rebah Tiga"), who did it and "1 of 3", and one below with the time that is left, a diamond for each knockout, **Next** and **Skip all**. The knockouts and the fall are in slow motion, and there is no HUD. It shows the last 10 seconds, the first knockout, and one run each of two, three, four and five knockouts, yours first. What nobody did is left out, and a match that ends at 13:00 has only highlights. With nothing to show the MVPs come at once. **Replay** on the MVP page and under the table opens it again. Esc and Android's Back skip it. With friends everyone watches at their own pace. If the host opens the room again meanwhile, Skip all becomes **To the room**.

**The MVPs (v3.59):** then a page with the best player of each team on a stage, their knockouts, falls, helps and the manik they earned in the whole match (v3.110), and the best reason. The table after it shows the manik earned too. Who it is: a share of the team's knockouts (34 points), helps (28), manik earned (22), harm done (18), blows taken (16), healing (9), towers (8), enemies held (7), camps (4) and last hits (3), minus up to 24 for falls, minus what that hero usually collects. **Next** goes on to the result. **My badges** opens your profile. If it is you, the line under Victory says what is new, your medal with its number comes up on the right of the stage, and new special badges on the left (at most three). A friend who is the MVP shows their medal to everyone in the room.

**The profile card (v3.86, asked by the owner: "to show off to my friends when they view my profile or when we are in the lobby").** A page over any screen (`#profile` in `index.html`, drawn by `src/moba-ui-badges.js`): the look from the story, the medal, how often and how many with friends, a bar to the next rank, matches, wins, the longest run, the best hero, and the six special badges with their names. Those not earned are grey, and a tap says how to get them. On your own card a tap on one you have wears it. It opens from the medal beside your name on the home screen, **My MVP badges** and a friend's name in the Friends list, anybody's row in a room, and the MVP page. In a room the medal, its number and the badge worn stand beside the name, as much as fits. When the host has two teams, the right third of a row is for **Move**.

**Result:** Victory or Defeat, the score, one highlight for the player ("Most towers", "Best healer", "Longest streak"), a table, then **Play again** and **Leave**. Play again keeps the hero and settings and starts within 3 seconds.

**First match help.** It stands at the bottom centre, or at the right side on narrow touch screens, and never over the health above your hero. Eight short hints, each shown when it matters, each gone once you do it, with "Skip hints": move, attack a laskar, use Skill 1, tap faster (v3.75), the fighting bar is full (v3.76), stay behind your laskar near a tower, step off ground a tower has marked, return home to heal. The words match the layout in use: "Tap or hold Attack" or "Click or hold the left mouse button". The map also marks your lane with a gold arrow for the first 30 seconds.

**Menu:** Resume, Sound, Music, Controls (Automatic / Touch / Keyboard and mouse), Aim (Tap only / Drag / Both, for touch), Left-handed layout, Full screen, Screen shake, Damage numbers, Commentator (On / Words only / Off, since v3.60), Leave match. Offline, the menu pauses the game. Online it does not.

**Accessibility:** left-handed layout mirrors the touch fight controls. On the keyboard layout the menu has **Change the keys** instead: choose an action, press the new key, and two actions on one key change places. F and Esc stay as they are. Respect `prefers-reduced-motion`: no shake and no flashes. Never more than 3 large flashes a second.

---

## 8. Code structure

```
src/moba-data.js     heroes, laskar, towers, items, times (numbers only)
src/moba-map.js      walls, bushes, lanes, positions, direction grids, blocked/move/clear
src/moba-sim.js      LC.Moba: create, step, snapshot. No Phaser, no DOM, no audio
src/moba-rise.js     LC.MobaRise: the fighting bar, the five small games and what a win gives (v3.76). Used by moba-sim.js, moba-bots.js and the screen
src/moba-bots.js     LC.MobaBots.think(m, i, level) returns an input; fill for every bot; lineup picks the ten heroes
src/moba-art.js      Phase 1 hero frames, laskar, towers, ground, icons; quick() for cheap circles
src/moba-art-more.js the five Phase 2A heroes, skill pictures and icons, added to the same atlas
src/moba-art-tiger.js Pelita as the tiger of light (v3.67), in the same atlas under the name rimau
src/moba-art-land.js the two worlds: floor, lanes, walls and edges of each half, and the bushes (reeds and ferns)
src/moba-sound.js    LC.MobaSound.play(name, vol, pan, mine): the sounds of this mode, and how loud each one is
src/moba-music.js    LC.MobaMusic.tick(stage, how): the three songs, and when they change
src/moba-songs.js    the recordings (2.3 MB, fetched when the 5v5 opens) and their licence
src/moba-art-items.js  icons for items, battle spells, pings and the shop, added to the same atlas
src/moba-font.js     a tiny font with a clear 2, 5 and 7, used before Pixelify Sans (made by tools/make-digits.mjs)
src/moba-ui.js       LC.MobaUIScene (key 'MobaUI'), on top of the match: all input, HUD, hero pick, shop, scoreboard, result.
                     LC.MobaStore: what is saved on the device
src/moba-ui-more.js  more of the same scene: quick buy, shop, pings, battle spell, menu, changing the keys
src/moba-ui-pc.js    PC hero movement, targeting and free camera
src/moba-ui-dock.js  PC hero HUD with combat stats, ability keys, bars and equipment
src/moba-ui-rise.js  more of the MobaUI scene: the small game on the screen, and the fighting bar
src/moba-ui-aura.js  more of the MobaUI scene (v3.79): how to get your aura (the page before a small game, the strip after a knockout) and what you got (the page after a win)
src/moba-own.js      your own hero (v3.84): what a mix is, its numbers, and the six looks of the aura. No Phaser. Loaded right after moba-data.js
src/moba-ui-own.js   more of the MobaUI scene (v3.84): the tabs before a match, the page that builds your own hero, the page for your look (v3.85), and the page that chooses the aura
src/moba-art-wira.js your own hero, drawn (v3.85): your look from the story with each of the ten weapons, their shots and icons. A sheet is painted when somebody first wears it. Loaded right after moba-moves.js
src/moba-badges.js   MVP badges (v3.86): ranks, special badges, counting, and what others are sent. No Phaser. Loaded right after moba-own.js
src/moba-badge-art.js  their pictures, each a small canvas, for the game's screens and for the pages over them
src/moba-ui-badges.js  the profile card, the medal beside a name, and the news on the MVP page
src/moba-ui-run.js   more of the MobaUI scene (v3.80): the ribbon for a run of knockouts
src/moba-ui-bridge.js  more of the MobaUI scene (v3.81): Accept or Decline, the way through the light, and the Commander's button and faces
src/scenes/MobaBridge.js  more of the Moba scene (v3.81): the column of light, the hero in it, the bow over the field, the pattern on the ground
src/moba-art-bridge.js  its pictures, made pixel by pixel in a texture of their own
src/scenes/MobaPusaran.js  more of the Moba scene (v3.83): Bualang's whirlwind, the air that runs into it, and those who fly round in it
src/moba-art-pusaran.js  the funnel: eight frames, each with a far and a near side
src/scenes/MobaRise.js  more of the Moba scene: the aura of Bangkit, in the look its player chose
src/moba-art-aura.js  its pictures: three crowns and six bolts for each category in the same atlas (v3.77), and the other five looks as loops, made when a hero first needs one (v3.84)
src/scenes/Moba.js   LC.MobaScene (key 'Moba'): the battlefield at zoom 2.5, camera, effects, local match loop
src/scenes/MobaWild.js  more of the same scene: bushes, camp monsters, lit rings, the Phase 2A skill effects, the quake when the Gergasi wakes
src/scenes/MobaFight.js  more of the same scene: ribbons behind blows, shot trails, the patterns of the skills, Laskar Perkasa, the towers' powers
src/scenes/MobaFall.js  more of the same scene: towers that break down, the end at the Tiang Seri, stars over a knocked-out hero
src/scenes/MobaPerisai.js  more of the same scene (v3.78): the armour of the Tiang Seri, how it comes down, smoke and debris, and the orang kampung who put it up again
src/moba-crowd.js         the crowd calls a hero by name (v3.114): when, whom, from which stand, and the Ketupat for whoever comes
src/moba-ui-crowd.js      what they say, in bubbles over the stands
src/scenes/MobaCrowd.js   more of the same scene (v3.114): who calls, the sign over the stand, and the arrows at your feet
src/scenes/MobaSerbu.js   more of the same scene (v3.113): the Ketupat that the crowd throws, and the spirits that rush
src/scenes/MobaTukang.js  more of the same scene (v3.88): Pak Mat and Jah run to a hurt tower, hammer and run home, and the knockout by a Commander's strike
src/moba-art-tukang.js  their pictures: running, hammering, glad and ducking, for each side. Loaded right after moba-art-perisai.js
src/moba-art-cast.js  the heroes who came after the first eight (v3.89): how a person is drawn, their clothes, and the page with all faces, icons and thrown things
src/moba-art-heroes3.js  Puteri Bongsu, Maya, Kudin with Leman and Sani, and Si Kelam (v3.91)
src/scenes/MobaCast3.js  and their skills on screen
src/moba-art-heroes2.js  Puteri Sejinjang, Puteri Gunung Ledang, Naga Kecil and Si Tanggang (v3.90)
src/scenes/MobaCast2.js  and their skills on screen
src/moba-art-heroes1.js  Hang Tuah, Kebo Taruna, Pak Damit and Puteri Santubong: poses and drawing
src/scenes/MobaCast.js  their skills on screen, one entry each, and what is seen on a hero (tied, blocking, the oath)
src/moba-art-perisai.js  its pictures: the plates whole, dented and nearly through, three villagers for each side, their house, the bamboo, three kinds of smoke, scraps and splinters
src/scenes/MobaClub.js  more of the same scene: the Gergasi, wild or marching, and his club
src/scenes/MobaWind.js  more of the same scene: the wind in crowns, bushes, grass and banners
src/scenes/MobaLand.js  more of the same scene: rings and splashes in the pools, glints, jumping fish, fireflies
src/moba-wire.js     what travels between the host and the guests, and the guests' own copy of the match (Feed, Mirror, Hand). No Phaser, no connection
src/moba-net.js      rooms over PeerJS: who is in, which team, losing the connection and coming back
src/moba-ui-room.js  more of the MobaUI scene: the Room, "Waiting for the host", a match that ended without a result
src/moba-ui-mvp.js   more of the MobaUI scene: the best player of each team, before the result
src/moba-replay.js   the replay (v3.87): Tape records a match and cuts out the clips, Reel plays one, and both ways to send them. No Phaser. Loaded right after moba-wire.js
src/scenes/MobaReplay.js  more of the Moba scene (v3.87): shows the clips on the battlefield, camera and slow motion, and brings the ended match back
src/moba-ui-replay.js  more of the MobaUI scene (v3.87): its two bands, Next and Skip all
src/moba-murai.js    Sang Murai's words, and when he says them. No Phaser
src/moba-ui-murai.js more of the MobaUI scene: Sang Murai, his perch and his speech bubble
tools/test-moba.mjs  rule tests
tools/test-moba-net.mjs  a match with guests over a pretend bad connection: node tools/test-moba-net.mjs [guests] [delay ms] [loss %]
tools/test-moba-replay.mjs  the replay: whole matches, staged highlights, and what must not get through
tools/sim-moba.mjs   bot against bot, for balance (MOBA_LEVELS=hard,easy sets the level of each team)
tools/make-digits.mjs  writes src/moba-font.js
```

**The simulation**

- Fixed step of 1/30 s, at most 5 steps a frame.
- The whole state is plain data that survives `JSON.stringify`. No functions, sprites or class instances.
- No `Math.random` or `Date`. Use a small seeded generator stored in the state, so a seed and the inputs always give the same match.
- One input per hero per step:

```js
{ x, y,                         // -1..1
  attack: bool, target: id,     // target 0 = automatic
  taps: 0..3,                   // new taps since the last step
  cast: { slot, ax, ay },       // slot 0..2, aim -1..1 as a share of the range; null when unused
  spell: bool, recall: bool, buy: itemId, sell: itemId,
  ping: { kind, x, y },         // attack defend help giant, in world pixels
  rise: { game, marks: [[seconds, button], ...] } }   // the small game of Bangkit, once, when it is over
```

- The match state has this shape. Both builders rely on these names, so change one only in a commit of its own that updates this file:

```js
m = { v, seed, rng, t, phase,            // phase 'play' or 'done'
  winner, reason,                        // winner 0, 1 or -1 for a draw
  cheer: [0, 0],                         // match time when each team's Sorakan ends
  pings: [{ id, kind, team, by, x, y, t, crew }],  // the last one of each player. crew: ids of the bots that answer
  heroes: [{ id, team, kind, job, bot, x, y, fx, fy, hp, max, shield, level, xp, manik,
             act, actT, aimX, aimY,      // act: stand walk attack cast ult hurt ko
             cds: [0, 0, 0], atkCd, effects: [{ kind, left, amount }],
             recall, back, kos, falls, helps, items: [], gear, spell, spellCd,   // gear: what the items add up to
             bush, seen }],              // bush: which one, counted from 1, or 0. seen: whether the enemy can see this hero
  laskar: [{ id, team, kind, lane, x, y, fx, hp, max, act, actT }],
  towers: [{ id, team, lane, tier, x, y, hp, max, target }],  // tier: outer inner core
  camps:  [{ id, kind, camp, team: 2, x, y, hx, hy, fx, hp, max, act, actT, asleep, warned, back }],  // back: match time of the next one
  shots:  [{ id, kind, team, x, y, tx, ty }],
  zones:  [{ id, kind, team, shape, x, y, ax, ay, r, len, wait, left }],  // delayed and lasting areas
  events: [{ id, type }] }               // plus what each type needs

LC.Moba.create({ seed, heroes: [{ kind, team, job, bot, name, spell }] })   // returns m
LC.Moba.step(m, inputs, 1 / 30)                                // inputs by hero position
```

- `create` in `moba-sim.js` lists every field. Besides these it keeps timers, running totals for the result (`streak`, `best`, `razed`, `dealt`), who hurt whom for the knocked-out screen (`recap`), and a bot's own memory in `hero.ai`.
- `Moba.js` steps the match, then calls `MobaUI.tick()`. Do not give `MobaUI` an `update`: Phaser runs the top scene first, and the bars would trail the heroes by a frame.
- Make every Graphics of this mode with `LC.MobaArt.quick(...)`. Plain Phaser arcs cost ten times more.
- Check every field of an input: finite, in range, allowed now. In Phase 3 these come from other people's devices.
- Things that happen are events with a rising id (`hit`, `cast`, `burst`, `ko`, `tower`, `level`, `wave`, `recall`, `home`, `back`, `dusk`, `end`, and for the wild `soon`, `rise`, `wake`, `stomp`, `cleared`, `giant`, `heal` and a few more, then `buy`, `sell`, `spell`, `guard`, `ping`). The scene turns them into effects and sound, and plays each once.
- One shared `hurt(m, target, amount, source)` applies defence, shields, rewards and knockouts. Nothing else changes health downward.
- With friends, only the host calls `step`. A guest's `Mirror` keeps an object of the same shape, so the scene and the buttons draw it as they draw any other match. It also has `far`: laskar too far away to be more than dots on the minimap.
- Skills are data plus a few shared shapes (`shape` in `moba-data.js`; the comment above the heroes explains each one). Avoid one large `switch` for each hero.

**Saved on the device:** `littleCreature.arenaMode` (the last choice in the arena card) and `littleCreature.moba` with `v: 1`, last hero and job, battle spell, bot level, controls and aim settings, left-handed, damage numbers, changed keys, hints seen, matches played and won. MVP badges have a key of their own, `littleCreature.mvp` (v3.86). Never write to the farm save.

**Entry and exit.** Leaving returns to where you came from, as the duel does with `returnTo`. Stop timers, listeners and sounds on shutdown. Running ten matches in a row must not grow the number of sprites or textures.

---

## 9. Art, effects and sound

**Style:** the game's own pixel art. Dark `#181425` outline, big head, small body, facing right and flipped for left.

**Hero frames.** The existing characters have only two or three frames, which is not enough. Draw new ones in code with `Art.make`, in the manner of `src/art-silat.js`.

| Action | Frames | Speed |
|---|---|---|
| Stand | 2 | 3 per second |
| Walk | 4 | 9 per second |
| Attack | 3: wind up, strike, recover | the strike frame lands on the damage |
| Cast | 2 | |
| Ultimate | 3 | |
| Hurt / knocked out | 1 / 2 | |

- Each hero must be recognisable from the shape alone, filled in black, at 32 px high. Badang is wide, Belalang is a barefoot village boy with wild hair and a long pipe, Nek Lampai has a wide sleeve and ladle, Semaun carries a raised blade, Kesuma stands low in a silat stance, Kancil is on four legs, Pelita floats, and Bualang trails a kite.
- Give each a coloured ring on the ground in the team colour, with the team mark. Do not recolour the hero.
- Each skill needs its own icon, readable at 44 px.
- Laskar are small lantern bearers. Both teams share the body, with a different head shape and lantern colour.
- Laskar Perkasa is as wide as Badang but bareheaded, with a topknot: all shoulders and arms. He strikes with both fists.
- Towers are timber posts: bright, then cracked below 50%, then dark rubble. What they carry tells their power from afar: a lantern and a catapult arm (outer), a crystal in a golden cradle (inner), a lantern and an arm on the great post (Tiang Seri).
- The Sunnyside pack's licence covers use inside the game's code only. Never commit its files.

**Hit effects.** Use `LC.HitFeel` for flash, sparks and squash. Never pause the simulation: hold only the two sprites, for 50 ms. Shake the screen only when your own hero takes more than 12% of its health in one hit (4 px) or when a tower falls near you (6 px). The Gergasi waking shakes it for everyone (4.5 to 9.5 px, by distance), and its steps and slams only for those nearby. Damage numbers show only for damage you deal or take, and numbers landing within 200 ms are added together.

**Fighting style.** The same as in the wider world, from `src/combat-art.js` and `src/wind.js`, so that a duel, a boar hunt and a 5v5 look like one game.

- A blow draws back, then sweeps a ribbon through the target, from the left and from the right by turns. Here the ribbon is broader, in a stronger colour and with a dark edge, because ten fight at once. Teammates' ribbons are fainter than yours.
- Each skill has the pattern of its power: shards for stone, whirls for wind, sparks for fire, leaves for the forest.
- One Graphics under everyone and one over everyone paint all of it. Below High a ribbon has fewer pieces and a strongman no ring. On Low, and with reduced motion, the plants stand still.
- Only the crowns and grass in view have a picture of their own. The crowns are also painted on the ground, so nothing is missing when the moving ones stay away.
- Never send an effect to the guests: work it out from the match (`act`, `actT`, `zones`, `events`).

**Sound.** Made in code with the helpers in `src/audio.js`, as elsewhere in the game. Since v3.58 three songs follow the match (`src/moba-music.js`), and the battle music of `LC.Audio.setBattle` plays only until they are ready. At most 6 new sounds in 100 ms, choosing your own hero first, then hits on you, then teammates, then laskar. Sounds from off screen are silent, except towers, knockouts and the giant.

---

## 10. Speed and testing

**Speed targets** with 10 heroes, 72 laskar, 12 towers and every camp active:

- Simulation step, with nine bots thinking: under 2 ms on average on a computer, and under 8 ms on a mid-range phone. The phone runs the whole match offline, so this matters most.
- Find neighbours with a simple grid of 64 px cells. Never compare every unit with every other.
- Do not draw or animate what is outside the camera.
- Phone: 60 frames a second on a mid-range Android phone on Medium, and a steady 30 on Low.
- Computer: 60 frames a second at 1920 x 1080 on High, on an ordinary laptop with built-in graphics. On 120 and 144 Hz screens the match runs at the same speed and only looks smoother.
- No new objects each frame for shots, numbers or laskar: reuse them.
- Only look for targets every third step for laskar, spread across steps.

**`node tools/test-moba.mjs` must cover**

- The map: every camp, tower and core reachable from both fountains; lanes clear; the two halves match; no tower reaches the court and no bush is in it.
- The same seed and inputs give the same final state.
- The damage formula, shields, tower order, inner tower and core protection, the 35% rule.
- Tower powers: the warning, walking out of it, one in 8 s, the core's turns, never beyond a shot's reach, never at someone hidden, less to laskar, a beam gone with its tower.
- Laskar Perkasa: in every second wave and never more than one a lane, half damage from towers, double pay.
- Rewards: sharing, last hit, helpers, streaks and the lower limit.
- Skills: range, cooldown, cancel, nothing while stunned or knocked out.
- Bad input (`NaN`, huge numbers, unknown items, wrong types) changes nothing and throws nothing.
- The only ending: a core destroyed. Nothing falls by itself after 13, 20 and 45 minutes.

**`node tools/sim-moba.mjs 200`** plays ten Normal bots, five against five, and prints a table. Targets:

- Average length 8 to 12 minutes, and nearly every match over before 17:00.
- Each side wins 45 to 55%.
- Each hero wins 43 to 57% (from Phase 2A), and every hero is picked by the bots at least 5% of the time.
- Experience at 6:00: the lowest hero on a team has at least 65% of the highest.
- The team with the first tower wins 55 to 70%. Higher means comebacks are too hard.

**Look at it yourself, on both layouts**

| Layout | Screen sizes |
|---|---|
| Touch | 915 x 412, 740 x 360, 844 x 390 (iPhone), 1024 x 768 (tablet) |
| Keyboard and mouse | 1280 x 720, 1366 x 768, 1920 x 1080, 2560 x 1080, and a window resized during a fight |

- Take screenshots of hero pick, a lane fight, a tower fight, the gelanggang with its crowd, a fight there with all ten heroes, being knocked out, and the result. Check for overlaps, unreadable text and hidden enemies before you report.
- Play one full match with touch only and one with keyboard and mouse only.
- With touch, hold the stick and Attack, and cast a skill with a third finger.
- With keyboard and mouse: click another window while holding a key, right click, press Tab, and go in and out of full screen. No key may stay stuck.
- Switch from touch to mouse and back in the middle of a match.
- Try Chrome, Edge and Firefox on a computer, and the Android app. Safari and iPhone if you can. Say plainly which real devices were not tried.

**Also run** `node tools/test-arena.mjs` and play one duel: the old mode must still work.

### Map-wide ability checks (v3.112)

`node tools/test-moba-globals.mjs` checks the full map, My Hero, interruptions, damage, guest casts, warnings and refusals. The PC browser suite also exercises keyboard, field clicks, the minimap and simulated touch.

The first trial used 60 s for both Sumpah Setia and Janji Pendekar. Hang Tuah averaged only 0.09 fewer falls with his oath, and Semaun won 42% of his games. With more selective bot targeting, the final cooldowns are 52 s for Hang Tuah, 50 s for Semaun and 55 s for Pak Damit. Badang reached 56% in the first trial, so Bahu Besi stayed unchanged.

Normal bots played `node tools/sim-moba.mjs 330` and then `node tools/sim-moba.mjs 660 331`. The earlier 420-match rates come from the handoff. Combined rates are estimates weighted by the number of times each hero played, using the rounded percentages from each run.

| Hero | Earlier wins | First 330 | Next 660 | Combined wins | Team MVP |
|---|---:|---:|---:|---:|---:|
| Hang Tuah | 44% | 44% | 48% | ~47% | ~17% |
| Awang Semaun | 47% | 45% | 47% | ~46% | ~18% |
| Pak Damit | 47% | 46% | 50% | ~49% | ~27% |
| Badang | 52% | 52% | 52% | ~52% | ~15% |

Across the roster, combined team MVP rates were about 10–32%. Santubong was just above the 45–55% win target at roughly 56%. The separate samples vary by several points, so keep watching her before adjusting her kit.

`node tools/sim-moba-without.mjs 90 tuah.setia semaun.janji damit.dentum` gives each side the same heroes and disables one ultimate on alternating sides. Each entry compares averages per match with the ability and without it.

| Ability | Hero falls | Hero knockouts | Team falls |
|---|---:|---:|---:|
| Sumpah Setia | 2.98 → 3.44 | 2.39 → 2.09 | 19.29 → 21.13 |
| Janji Pendekar | 2.08 → 1.97 | 2.86 → 2.40 | 19.13 → 20.66 |
| Meriam Kampong Ayer | 5.76 → 6.86 | 7.26 → 4.32 | 18.63 → 22.38 |

The initial difference in Semaun's knockouts was small relative to the sampling error. A separate `node tools/sim-moba-without.mjs 180 semaun.janji` run found 3.13 knockouts with Janji and 2.17 without it. His team averaged 19.10 falls with it and 20.91 without it.

---

## 11. Phases

### Phase 1: one good offline match (do this now)

Build: the full three-lane map with the gelanggang, its stands and its crowd; laskar, towers and cores; Badang, Belalang and Nek Lampai with all skills; levels; manik shown but no shop; nine Normal bots with jobs; the entrance, hero pick, match screen, result; both layouts, with drag, tap and mouse aiming, and switching between them; knocked-out screen; recall; first match help; the ligature fix; both tools.

Leave out: items, camps, the giant, bushes, battle spells, pings, the other heroes, online play. Do not draw buttons for them. The jungle can be walked through but is empty, and the upper and lower rings in the gelanggang are painted but quiet.

Work in this order, and check each step on both layouts before the next: map and walking, laskar and towers, one hero, bots, the other two heroes, then the interface. Test with ten heroes early: if the phone speed target fails, fix that before adding more.

Done when:

- [x] From the home screen, a new player reaches a fight in four taps or clicks or fewer.
- [x] A full match can be played with touch alone, and with keyboard and mouse alone.
- [x] A match against bots always ends properly, 20 out of 20 times, with no console errors.
- [x] Bots cover all three lanes, retreat, use skills, group up later in the match, and never stand stuck for more than 2 s.
- [ ] The speed targets are met with all ten heroes in one fight. Say which phone and which computer you measured on. (Met on a Core i5-10500 with built-in graphics. Still to do: a real phone.)
- [x] All tests pass, and the length and side targets from section 10 are met.
- [x] No overlaps at any screen size in section 10, on either layout.
- [x] The gelanggang is recognisable at a glance as the one from the duel, and the crowd reacts to a knockout.
- [x] The progress file is up to date, so the other tool could continue from it.
- [x] Works from `file://` with the network off, and in the single-file build from `node tools/build-web.mjs`.
- [x] Ten matches in a row leave no extra sprites, textures or listeners.
- [x] The farm save is identical before and after a match.
- [x] The duel still works.

### Phase 2A: heroes and jungle

Awang Semaun, Pelita, Sang Kancil, Kesuma and Sang Bualang; no repeated heroes on a team; jungle camps; the sea ghosts and the Gergasi in the gelanggang, with the gong and Sorakan; bushes; bots that clear the jungle; the scoreboard.

Done when:

- [x] The hero targets in section 10 are met.
- [x] Both teams contest the giant in at least 60% of bot matches that reach 5:00.
- [ ] The speed targets are met on a real phone. (Met on a Core i5-10500 with built-in graphics.)

### Phase 2B: choices

Items and shop; battle spells; pings; Easy and Hard bots; the rest of the settings, with the left-handed layout and changing the keys; more kinds of highlight on the result screen.

Done when:

- [x] All targets still hold with items.
- [x] Hard bots beat Easy bots at least 85% of the time.
- [x] At least five different heroes can earn a highlight.

### Phase 3: with friends

- 1 to 10 people in a private room by code (1 to 12 since the Commanders, v3.65), on phones and computers together. Empty places become bots.
- The host chooses **Friends together against bots** (the default, best for 2 to 5 people) or **Split into two teams**, and can move people between teams.
- Follow `src/arena-room.js`, with the prefix `littlecreature-moba-` and its own version number. Do not change the duel's or the farm's protocol.
- The host runs the simulation. Guests send inputs 20 times a second and receive snapshots 15 times a second.
- **Snapshots must be binary, and each guest gets only what they need.** Ten players is heavy for a phone host. Estimates for nine guests:

| Way of sending | Host upload |
|---|---|
| Everything as JSON | about 8 Mbps: impossible |
| Everything in binary, 12 bytes a unit | 0.9 to 1.2 Mbps: too risky |
| **Only what is near, in binary** | **about 0.4 Mbps with overhead: use this** |

- "Only what is near" means: all ten heroes 15 times a second; laskar and monsters within 400 px of that guest's hero 5 times a second; the rest as 3-byte minimap dots 2 times a second; towers and cores only when they change.
- **A computer makes the best host**, because it does the work for everyone. On the Host screen, a phone shows: "Playing with someone on a computer? Let them host." When more than four guests join, also show: "Use Wi-Fi for the smoothest match."
- Use two PeerJS connections for each guest: one reliable JSON channel for the lobby, events and purchases, and one for snapshots with `serialization: 'raw'`. In this PeerJS version `reliable: false` only turns off ordering and still resends, so put a number on each snapshot, drop old ones, and skip sending when the connection's `dataChannel.bufferedAmount` is above 16 KB.
- Guests show others 120 ms in the past, smoothly. A guest's own movement is predicted and corrected gently.
- If a guest is silent for 5 s, a bot takes over. They can return within 90 s. If the host leaves, the match ends without a result and says why.
- Browsers and phones stop a game that is hidden. If the host switches tab or app, everyone sees "Waiting for the host" and the match continues when they return. After 60 s it ends without a result.
- Add the invite kind `moba` to `friends.js` and `friends-ui.js`. Older versions turn unknown kinds into `null`: make sure they show a harmless message.

Build it for two people first, then five, then ten. Done when ten browser windows finish a match with 150 ms delay and 2% loss, the screens agree on the result, and the measured host upload stays under 0.6 Mbps. Test a computer hosting phones and a phone hosting a computer. If ten is not stable on real phones, limit rooms to the number that is, fill the rest with bots, and say so in the report.

- [x] Ten browser windows, with 150 ms and 2% loss, on one computer.
- [ ] Real phones and real networks.

**As built**

- A guest who closes or reloads the page has the code filled in when they open the arena again, for 15 minutes. The host keeps the place for 90 s.
- Leaving from the menu gives the place to a bot at once. Nobody new can join while a match is on.
- With more than five people the room is always two teams.
- The positions of enemies hidden in bushes are never sent, so a guest cannot find them out.
- A friend's version says in `hi` which newer invites it knows (`can`). For an older version the 5v5 button says that they need the latest version, instead of sending an invite that would vanish.

### Phase 4: ready to release

Testing on real phones and computers, sound balance, final icons, balance from real matches, `README.md` and `plan.md`, a What's New note, and removing the Beta tag. Release only when the owner asks, using the next free version code.

---

## 12. Report after each phase

Update the progress file first, then tell the owner. Keep it short:

1. What works now, and how to try it.
2. Results of the tests and the bot simulation, with the numbers.
3. Screenshots of the screens listed in section 10.
4. Anything you decided or changed from this document.
5. What is unfinished, untested or not good enough yet. Say so plainly, including what was not tried on a real phone or a real computer.
