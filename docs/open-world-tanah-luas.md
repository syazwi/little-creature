# Tanah Luas — the endless, ever-changing world after Season 1

## Codex handoff

Build a new post-game mode, **Tanah Luas** ("the wide land"). It unlocks once the player finishes Season 1 (Chapter 20, *Janji Buaya Putih*, including the epilogue). The story chapters stay as they are. Tanah Luas is a separate free-roam mode: an **endless world that is always changing**, generated chunk by chunk, to explore, fight in, gather from, and bring things home from.

The **compass** is how you get home. You need one to enter, it points the way back, and because the land keeps changing, it is the only reliable way home. Monsters **hunt you from further away** than elsewhere in the game. **Wild bosses** roam the land, among them the giant and the dragon. Far from home, your own shadows, the **Bayang Cermin**, come for you, more of them the further you go. And **the deeper you go, the rarer the items you find**: the reward for the risk.

Build **Stage 1** only (see the end for later stages). It must run smoothly on a mid-range Android phone.

## Decisions (the owner's)

| Question | Stage 1 |
|---|---|
| Finite or endless world? | **Endless.** The world is generated around the player chunk by chunk, forever. |
| Does the world stay the same? | The landing, its nearby landmarks, and the ground around your tent stay put. Farther out, the land changes between trips and can shift after you leave. |
| Getting home | **The compass.** The player buys a **Kompas** before the first trip. It points to the **landing** (where you arrive and leave), with the distance, and it is needed for every way home. |
| Monsters | **They see you from further away than normal** (about 1.5 times their usual range) and **chase longer**. |
| Bosses | **Wild bosses can be found**: the giant, the dragon and others from the story, roaming the land. They are rarer near home and more common far out. |
| Bayang Cermin | **Your mirror shadows appear when you go far.** There can be several at once, and they come back. The further you are from the landing, the more of them appear and the faster they return. |
| Loot | **The deeper you go, the rarer the items.** Every find rolls a rarity tier whose odds improve with distance, and the rarest tiers exist only far from home (see Rare items). |
| Cozy or survival? | **Cozy with light survival.** Energy and food matter, nights are more dangerous, and fainting sends you back to your last camp. You never lose items. |
| Same save as the story? | **Yes.** It uses the same farmer, bag, Pelita (Pelita Putih), Anak Putih, Sang Kancil, abilities and kepeng. What you find comes home. |
| Relation to Season 2? | **Separate.** Tanah Luas is a mode. Season 2 (Chapter 21 onward) is still the story and must not depend on it. |
| Co-op? | **Not in Stage 1.** Guests cannot enter, and the host is told it is single-player for now. |

## The player's experience

1. After the Season 1 epilogue at Nenek's jetty, Pelita Putih glows toward the sea. A one-time note says a new spirit path has opened: **Tanah Luas**. **You will need a compass.**
2. **Mak Ani's shop** in Kampung Tepian now sells the **Kompas** (an item, kind `tool`, about 600 kepeng). Without one, the entry rows say so ("Juragan Wira will not take you without a compass."). Nobody can enter Tanah Luas without a compass, so nobody gets stranded.
3. The player chooses **Tanah Luas** from the farm jetty's boat menu or the pause menu's **Paths** tab. They arrive at a small jetty, a lantern post and a camp at world position (0, 0). The landing and its nearby landmarks keep their positions. The land farther out changes with each trip.
4. They explore in any direction, forever:
   - Biomes: padi plains, rainforest, mangrove, beaches and coast, hills, rivers, lakes and caves.
   - The **further from the landing**, the rarer the finds and the more dangerous the land: stronger monsters, wild bosses, and eventually the Bayang Cermin.
5. **The land shifts.** Walk away from somewhere and come back later, and it may be different: other trees, other rivers, other places. Only the compass always knows the way home.
6. **The compass:** while it is in the bag, a small needle on the HUD points toward the landing and shows the distance ("Landing 340 m"). It also marks the landing on the map.
7. They pitch the **khemah** (the existing tent) anywhere to sleep and save. The tent **holds the land still** around it while it stands. Discovered camp spots are places to rest, until the land shifts them away.
8. **Going home** is always done by reaching **the landing** and taking the boat, or by "Home" from the Paths tab or a camp. Every way home needs the compass in the bag: "Pelita follows the needle home." Gathered things go into the normal bag and are used on the farm.

## The compass

- **Kompas** (`kompas`): sold by Mak Ani once Tanah Luas is unlocked. Draw a pixel-art icon with `LC.Art.make`.
- **HUD needle:** a small round dial near the top of the screen while in Tanah Luas. Its arrow points toward the landing, with the distance in metres (1 tile = 1 m). Use the game's smooth-circle helpers for the dial (`circTex` / `circLayer` in `src/scenes/UI.js`).
- **The map** shows the landing and your tent only if you carry the compass.
- **Losing the compass:** Stage 1 has no theft or breakage, so the compass cannot be lost by accident. If the player throws it away or sells it while in Tanah Luas, warn them first ("Without it you will not find your way home."). If they still do:
  - the needle and the landing marker disappear
  - "Home" is refused
  - the travelling trader (see Discoveries) sells a spare compass
  - sleeping in the khemah offers Pelita Putih's guidance home once per day ("Pelita remembers the way, slowly") as a last safety net, so the player is never stuck forever.
- **Fainting** sends the player to their tent (if pitched) or the landing, never home and never deeper into the wild.
- Later (Stage 2): the **Kompas Bunian**, an upgrade that can also point to the nearest place you have not found yet, or warn of a boss nearby.

## The ever-changing world (generation)

- **Trip seed:** every trip into Tanah Luas starts a new world. `S.wild.trip` holds this trip's seed, made when the player enters (for example from `S.wild.base`, a number made once at unlock, and the trip count). The world is the same while the trip lasts, apart from the shifting below.
- **The land shifts with time.** Each chunk is built from `(tripSeed, cx, cy, epoch)`.
  - `epoch` advances every **2 in-game hours** since the trip began, and also when the player sleeps.
  - A chunk keeps the epoch it was built with **while it is in the window** (see the next section), so the land never changes in front of the player.
  - When a chunk is rebuilt after leaving the window, it uses the current epoch, so it may look completely different.
- **What never shifts:** the landing chunk (0,0) and its 8 neighbours, and the 3 × 3 chunks around the pitched khemah (`S.wild.tent`). Those keep the epoch they had when the tent was pitched, until the tent is packed.
- **World coordinates** are whole tiles, with the landing at (0, 0). **Chunks** are 32 × 32 tiles, keyed `"cx,cy"`. Everything about a chunk (its tiles, trees, decor, discoveries, creature zones, boss spawns) must come only from `(tripSeed, cx, cy, epoch)` and the noise at its world coordinates, so any chunk at a given epoch can be rebuilt identically.
- **Noise:** write a small seeded 2D noise in plain JS (value or simplex noise, no new library), sampled at world coordinates and offset by the trip seed and epoch. Use a few octaves for **height**, **moisture** and a slow **"wildness"** that rises with distance from the landing.
- **Biomes** (from height and moisture), each mapped to existing tile characters that `World.buildGround` already draws:

| Biome | Where | Tiles | Typical content |
|---|---|---|---|
| Sea and shallows | low height, in wide bands, so there are coasts and bays | `o`, `h` | fishing, turtles (`penyu`), Anak Putih can swim |
| Beach | just above sea level | `s` | crabs (`ketam`), driftwood, shells |
| Mangrove | low and wet, near water | `.`, `w` patches, `J` | monitor lizards (`biawak`), mud crabs, night spirits, Pontianak at night |
| Padi plains | low, medium wet | `.`, `r` (paddy), `b` (bunds), `p` (paths) | wild padi, buffalo (`kerbau`), abandoned kampungs |
| Rainforest | medium height, wet | `J`, `g`, `.` | big trees (`jtree`, `jtree2`), mousedeer (`kancil`), wild honey, keramat shrines |
| Hills and dunes | high, or high and dry | `.`, `m` (rock), `M` (cliff edges), `d` (dunes) | ore, crystals, ruins, wind, the giant |
| Caves | a few entrances in hills | `c` floor, `X` walls | darkness, bats, treasure, the mine guardian (small generated side areas, like `src/mine-passages.js`) |

- **Sea:** keep the world mostly land, with coasts, bays and some straits. Never make water the only way onward near the landing. Wide water further out can be crossed with Anak Putih.
- **Rivers and lakes:** rivers (`w`) follow low ridges of the height noise, with shallows (`h`) and fords. Add small lakes (`q` pond tiles).
- **The landing** (chunk 0,0) is hand-shaped and never changes: a beach, a jetty, a lantern post, a camp, and a clear path inland.
- **Rules that must always hold:** land creatures and props spawn on walkable tiles. The sea ghosts spawn on water. The landing and its surroundings stay reachable on foot.

## Distance from the landing

Distance is measured in tiles from (0, 0). Use it to scale everything:

| Distance | What it is like | Best loot |
|---|---|---|
| 0–200 | Calm. Few monsters, mostly by night. No bosses. | mostly common, a little rare |
| 200–800 | Wild. More monsters, by day too. Bosses are rare. | rare now and then, the first epic finds |
| 800–1,500 | Dangerous. The **Bayang Cermin** begin. Bosses appear now and then. | rare often, epic sometimes, legendary very rarely |
| 1,500–3,000 | Deep wild. More and stronger Bayang Cermin, coming back faster, and bosses are common. | epic often, legendary sometimes |
| 3,000 and beyond | The edge. The most Bayang Cermin and the strongest bosses. | the best odds of legendary |

Monster and boss strength scales with the player's level (`LC.ENEMY_LV` in `src/level.js`) **and** with distance. Tune it so 0–200 is easy for a player who has finished Season 1, and 1,500+ is a real challenge.

## Rare items: the deeper you go, the rarer the finds

Every source of items in Tanah Luas rolls a **rarity tier** first, then picks an item from that tier (by biome where it fits). The odds of each tier depend on the distance from the landing.

**Tiers.** Use existing items where they fit. Add the new, wild-only items to `LC.ITEMS` with pixel-art icons drawn in code. Sell prices rise steeply by tier.

| Tier | Examples | Sell price (about) |
|---|---|---|
| Common | `kayu`, `batu`, `rotan`, `herba`, `kelapa`, common fish, common seeds | 10–30 |
| Uncommon | `madu_tualang`, `tanah_liat`, `bijih_emas`, `ikan_kelah`, `durian`, `jamu_kuat` | 40–120 |
| Rare | `kristal`, `emas`, `mutiara`, `serpihan_bayang`, rare seeds and saplings from hidden groves | 150–400 |
| Epic (new, wild-only) | for example *Akar Tualang Purba* (an ancient root), *Sisik Naga* (a dragon scale), *Batu Bulan* (a moonstone), *Bunga Pelita* (a glowing flower to grow on the farm) | 500–1,200 |
| Legendary (new, wild-only) | for example *Mutiara Hitam* (a black pearl), *Cermin Purba* (a shard of an ancient mirror), *Benih Bintang* (a star seed that grows a one-of-a-kind tree on the farm) | 2,000+ |

**Odds per roll by distance.** Blend smoothly between the rows by distance, so there is no sudden jump at a border.

| Distance | Common | Uncommon | Rare | Epic | Legendary |
|---|---|---|---|---|---|
| 0–200 | 75% | 22% | 3% | 0% | 0% |
| 200–800 | 55% | 33% | 10% | 2% | 0% |
| 800–1,500 | 35% | 35% | 22% | 7% | 1% |
| 1,500–3,000 | 20% | 30% | 30% | 16% | 4% |
| 3,000+ | 10% | 25% | 33% | 24% | 8% |

**Where the rolls happen:**

- **Gathering** (foraging, chopping, digging treasure caches, opening chests): one roll each.
- **Discoveries:** one roll or more each, and some set a minimum tier. For example, a ruined candi's treasure is at least Rare, a hidden grove gives at least Uncommon seeds, and an abandoned kampung's chest is at least Uncommon.
- **Fishing:** fish rarity uses the same odds, with each tier's fish chosen by the water (sea, river, lake).
- **Monsters:** a small chance to drop one roll, a little higher at night.
- **Bosses:** always at least Rare, and at least Epic past 1,500 tiles. Each boss also has a signature drop: for example the giant drops a strong material, Naga Ibu drops *Sisik Naga*, Puaka Emas drops `emas` and more, and Si Kelam drops shadow items.
- **Bayang Cermin:** always `serpihan_bayang`, and a small chance of *Cermin Purba* that grows with distance.

**Modifiers:**

- The keramat shrine's luck blessing moves each roll toward the next tier up, for that day.
- Night out in the wild gives a small extra push toward rarer tiers. It is riskier, so it should pay better.
- **No Legendary** within 800 tiles, and no Epic within 200 tiles.
- **Bad-luck protection:** past 800 tiles, if 15 rolls in a row give nothing Rare or better, the next roll is at least Rare.

**Why it matters at home.** Rare, Epic and Legendary items are worth bringing back:

- They sell for a lot.
- Rare seeds and saplings grow new crops and trees on the farm.
- Materials can be used for upgrades or decorations, where the game already has crafting and building.
- Legendary finds show in the Journal.

Record the rarest find and each Legendary in `S.wild.best` for the Journal's "Rare finds" list.

## Monsters: they hunt from further away

- **Wild creatures** (not hostile): the existing critter kinds (`chicken`, `kerbau`, `kancil`, `ketam`, `penyu`, `biawak`, `ikan_kecil`, `ubur`), placed per chunk in zones that match the biome.
- **Monsters:** existing `LC.ENEMIES` kinds suited to each biome, with more at night.
  - **Sight:** in Tanah Luas, a monster notices you at about **1.5 times its normal sight**. Give each wild monster its own copy of its definition with the larger `sight` (for example `Object.assign({}, LC.ENEMIES[kind], { sight: Math.round(sight * 1.5) })`) and never change the shared `LC.ENEMIES` entry, so the story areas stay as they are.
  - **Chase:** once a monster has seen you, it keeps chasing until you are about **2.5 times its normal sight** away, or it loses you for a few seconds. Then it goes back to wandering.
  - Monsters follow you across chunk borders, and window shifts move them with everything else.
- **Clock:** time passes as on the farm. The player sleeps in the khemah. Fainting (see `faint()` in `WorldCombat.js`) sends the player to the tent or the landing, with health and energy partly restored and nothing lost.

## Wild bosses

Bosses from the story roam Tanah Luas, using their existing art and `LC.ENEMIES` entries. Use only their base fight: never their chapter scripts, which depend on story state. Give each wild boss its own copy of its definition, with its health and damage scaled by distance and the player's level, and the larger sight.

| Boss | Where it roams | Notes |
|---|---|---|
| **Gergasi Bukit Pasir**, the giant (`dune_giant`, `src/encounters.js`) | hills and dunes | Big and slow; heavy blows. |
| **Naga Ibu**, the dragon (`nagaibu8`) | near lakes, rivers and coasts | Fast; strikes from range. |
| **Puaka Emas** (`puaka_emas`) | at ruined candi | Guards treasure. |
| **Sang Kelembai** (`sang_kelembai`) | at abandoned kampungs | Stands still and curses; the stone curse and Pantul help. |
| **Penunggu Lombong** (`penunggu`) | in caves | The mine guardian. |
| **Si Kelam** (`sikelam`) | anywhere, only at night | A great shadow. |
| **Pontianak** (`pontianak19`) | mangroves, only at night | Fast; the scent of sundal malam keeps her off. |
| **Panglima Garong** (`garong17`) | at bandit camps | Comes with a few bandits. |
| **Laksamana Kebo Taruna** (`laksamana`) | on coasts, from a wrecked ship | A duel on the sand. |

- **Roaming bosses:** each 8 × 8-chunk region rolls from the trip seed and epoch to choose a boss by biome. Roaming bosses start beyond 200 tiles, become more common at greater distances, and stay at least three chunks apart.
- **Omens:** before you meet one, give a warning: a roar, a darker sky in that direction, tracks on the ground, or a toast ("The ground shakes. Something huge walks nearby.").
- **The fight:** a health bar at the top while fighting, like the Chapter 20 rematch (see the `UIScene.update` wrapper in `src/scenes/WorldTwoShadows.js`). Bosses chase with the larger sight too.
- **Rewards:** a defeated boss drops something rare, rarer with distance (for example rare materials, a strong weapon part, or a trophy for the Journal). Record it in `S.wild.bosses`: kills by kind and the farthest distance a kill happened at.
- **Respawning:** a defeated boss is gone for the rest of that epoch. When the land shifts, a region can roll a boss again.
- **Later (Stage 2):** the sea bosses (the Bakunawa and the Kraken) on wide water, with their own wild versions of their sea fights.

### Permanent landmarks near the landing

The Tanah Luas map lists the five landmarks and their distance from the player. Selecting a landmark centres the map on its signpost. Each landmark keeps its location across seeds and works in active trips saved before the landmark update. Defeated encounters reset on the next expedition.

| Landmark | Encounter |
|---|---|
| Forgotten Graveyard | Eight zombies rise from their graves after 7 PM. A pontianak haunts the graveyard until dawn. |
| Singing Shoal | Three sea ghosts sing from the shallows. Players can fight from the bank or ride Anak Putih out. Lagu Mayang interrupts the ghosts’ song. |
| Sleeping Giant Dunes | The giant sleeps beside his tree club. He wakes when approached or disturbed and marks the arc of his swing in the sand. |
| Lembah Purba | Two fast raptors hunt around the fossil bed. Raja Tanduk, the horned dinosaur, telegraphs a charging attack. |
| Batu Penunggu | Sang Kelembai guards a stone marker and attacks with a curse. |

In Developer Tools, open **Tanah Luas**, pick a landmark, and select **Visit landmark**. The graveyard shortcut sets the clock to 8 PM.

## Bayang Cermin: your shadows, far from home

The **Bayang Cermin** are mirror copies of you, like **Bayang Diri** from Pintu Cermin and the Chapter 20 battle. They look like you (in violet shadow, red-eyed), carry your best weapon, and use your skills.

- **Where:** only from about **800 tiles** from the landing. They never appear closer.
- **How many:** the number that can be out at once grows with distance, for example `min(6, 1 + floor((distance - 800) / 400))`. That is 1 at 800 tiles, 2 at 1,200, 3 at 1,600, up to 6.
- **Respawning:** when one is defeated, another comes after a delay that shrinks with distance, for example from about **90 seconds** at 800 tiles to about **25 seconds** at 2,500 tiles and beyond. They rise out of water or shadow near you, not on top of you, with a short warning (a ripple and a laugh).
- **Behaviour:** they hunt with the larger wild sight and chase like other wild monsters.
  - Reuse Bayang Diri's art and fight from `src/scenes/WorldBunianMirror.js`: `ensureMirrorArt`, `mirrorAnimate`, `mirrorSwing`, and Mantera Pantul through `mirrorReflect` / `updateMirrorOrbs`.
  - Follow `src/scenes/WorldTwoShadows.js`, which builds its own small state object (`F.mt`) for these functions instead of a Pintu Cermin trial.
  - **Never touch the Pintu Cermin trial's records** (`bunianTrial`, its clears and `bunianMirrorDefeats`).
  - To keep phones fast, only the nearest Bayang Cermin uses the full set of your skills. The others use your weapon, a dash, and Pantul.
- **Strength:** your level plus a bonus that grows with distance, so deep in the wild they are dangerous in groups.
- **Rewards:** shadow shards (`serpihan_bayang`, already an item) and, rarely, a mirror fragment used for Stage 2 upgrades. Count them in `S.wild.shadows` (defeated, and the most out at once) for the Journal.
- **Sense of place:** as they begin (around 800 tiles), show a one-time line ("Your reflection in the water does not move when you do...") so the player understands what is happening.

## Discoveries (Stage 1: about 10 kinds)

Each chunk rolls from `(tripSeed, cx, cy, epoch)` whether it holds a discovery and which one (by biome and distance), with spacing (aim for one every 2–4 chunks). A discovery gives its reward once per trip and epoch (saved in `S.wild.found` by `"cx,cy,epoch:kind"`). Rewards get rarer with distance.

1. **Abandoned kampung** (padi plains): empty houses, a well, a chest with old tools or seeds, and a ghostly villager's note. Sometimes Sang Kelembai.
2. **Keramat shrine** (hill or forest edge): make an offering for a blessing for the day (more energy, faster walking or better luck).
3. **Spirit nest** (rainforest, at night): a rare wandering spirit to meet, which adds an entry to the Journal.
4. **Ruined candi** (hills): a small puzzle using things the player already has (for example light four lamps with Pelita), which opens a treasure. Sometimes guarded by Puaka Emas.
5. **Treasure cache** (anywhere, near landmarks): dig with the cangkul at a sparkle.
6. **Hidden grove** (deep rainforest): rare fruit trees and seeds that can be planted on the farm.
7. **Waterfall pool** (where rivers leave the hills): rare fish, and a resting spot that restores energy.
8. **Wrecked boat** (beach): salvage materials, and sometimes a chart that reveals nearby chunks on the map until the land shifts.
9. **Travelling trader's camp** (more often near the landing): sells rare items, and a **spare compass**.
10. **Camp spot** (common): a clearing with a fire ring. Rest there to restore some energy. Only the khemah holds the land still.

Reuse existing art and textures wherever possible. New art must be pixel art drawn in code with `LC.Art.make`, in the Sunnyside style the game uses (see `src/art-folk.js`). Do not add image files.

## How to build an endless world in this engine

The World scene assumes one fixed-size place: `this.grid`, `this.solid`, `this.objAt` and the ground tilemap are all `W × H`, and the camera has fixed bounds. Do not rewrite that. Use a **moving window** instead:

- Tanah Luas is one area (id `tanahluas`) whose grid is a **window** of about 7 × 7 chunks (224 × 224 tiles) around the player. Its `layout(s)` (as in `src/mine-passages.js`) builds the window from `S.wild.origin`, the world chunk at the window's top-left, using each chunk's epoch.
- When the player gets within about 1.5 chunks of the window's edge, **shift the window** by whole chunks:
  - Rebuild the grid, `solid` and `objAt` for the new window, and refill the ground tilemap's tiles (`putTileAt` / `putTilesAt` on the existing layer, not a new map).
  - Move the player, camera, Pelita, companions, critters, monsters, bosses, Bayang Cermin, lights and every kept sprite by the same pixel offset.
  - Destroy what fell outside, and create what came in. New chunks use the **current** epoch.
  - Do it in one frame, so the player never sees a jump ("floating origin").
- Everything else (collisions, tap-to-use, combat, the khemah, critters, monsters, lighting, the battle pad) keeps working, because inside the window it is still an ordinary area.
- **Sprites:** create a chunk's trees, decor, critters, monsters and discovery objects when the chunk enters the window, and destroy them when it leaves. A monster or boss that is chasing you is kept while it is chasing, even if its chunk leaves. Aim for no more than about 400 live sprites and about 12 hostile enemies at once. Keep lights to a few near the player.
- **Speed:** building one chunk should take a few milliseconds. A window shift builds a 7-chunk row or column, and must not hitch on a mid-range phone. Cache recent chunks' generated data (not sprites) in memory, keyed with their epoch, for example the last 64.

## Saving

- Everything lives in `S.wild`, kept small:
  - `base`, `ver`, `trips`
  - `trip`: this trip's seed
  - `tripStart`: the in-game time the trip began, for the epoch
  - `sleeps`
  - `origin: { cx, cy }`: the window's top-left chunk
  - `held: { 'cx,cy': epoch }`: the epoch of each chunk still in the window, so a reload rebuilds exactly what was there
  - `pos: { x, y }`: the player, in world tiles
  - `tent: { x, y, epoch }`: the pitched khemah, if any
  - `found: { 'cx,cy,epoch:kind': day }`
  - `taken: { 'cx,cy,epoch': { key: 1 } }`: trees chopped, chests opened and forage picked, for the current trip only
  - `bosses`, `shadows`: Journal records
  - `farthest`: the farthest distance reached
- Clear `found` and `taken` when a new trip starts, so the save never grows from trip to trip.
- **Loading inside Tanah Luas:** `LC.State.load` currently resets the place to the farm (`src/state.js`). Keep `tanahluas` instead, and rebuild the window around `S.wild.pos` with the saved epochs. Follow the pattern in `src/scenes/WorldTwoShadows.js`, which wraps `LC.State.load` and `WorldScene.create` to reopen a Chapter 20 save at the lantern.
- Never change existing save fields. Old saves without `S.wild` must load as before.

## Map and UI

- **Map (M):** drag or scroll to inspect explored terrain and discovered places. The **Wild Bosses** tab shows the nearest undefeated encounter of each roaming boss type found around the player, with distance, direction, and night or cave notes. Selecting a boss centres the map on its territory or cave entrance. **Track boss** keeps that chunk stable and shows its direction on the HUD. Tracking clears after that boss is defeated or a new expedition begins. The Kompas marks the landing and tent and points home when the landing is off the map.
- **HUD:**
  - the compass needle and the distance (see The compass)
  - a small danger mark as the distance crosses each band ("The land feels older here...", "Your reflection watches you.")
  - a boss's health bar while fighting it
- **Goal line:** for example "Tanah Luas: explore. 14 places found. Landing 340 m north-west."
- **Journal:** a Tanah Luas page with:
  - places found by kind and spirits met
  - bosses defeated by kind
  - Bayang Cermin defeated
  - the farthest distance reached, and rare finds
- **Touch:** everything must work with the touch controls and tap-to-use, at phone size (for example 915 × 412).

## Where things go

- `src/wild.js`:
  - the area entry and the seeded noise
  - the chunk generator, epochs and the distance bands
  - the biome, discovery, boss and Bayang Cermin tables
  - the `kompas` item and its shop entry
  - `LC.wildUnlocked()`
- `src/scenes/WorldWild.js`:
  - entering and leaving, and the moving window (shifts)
  - chunk sprites coming and going
  - wild monsters (sight and chase), wild bosses and the Bayang Cermin
  - discoveries, the tent and fainting to the tent
  - the compass rules for going home
  - saving and loading the position
- `src/scenes/UIWild.js`: the compass HUD, the boss health bar, the map, the goal line, the Journal page and the menu rows.
- Add the files to `index.html` before `src/main.js`. **The last-loaded file sets `LC.NEWS`**, currently `src/scenes/WorldTwoShadows.js`. Load the new UI file after it and chain the news the same way (`.concat(... LC.NEWS.lines)`).
- Add `tanahluas` wherever areas are listed (for example the area how-to text `LC.AREA_HOWTO`).

## Developer tools and testing

- Developer build: add a way to jump straight to Tanah Luas on a finished Season 1 save, with a compass. Start from `LC.DevStory.checkpoint(20)` and `LC.StoryCheckpoints.endings[20]`, then set `c20tamat` and `c20epi`. Also add ways to:
  - override the trip seed
  - advance the epoch
  - teleport by world tiles (to test 800 and 1,500+ quickly)
  - summon a chosen boss
- **Automated checks across about 20 trip seeds:**
  - Rebuilding a chunk at the same epoch gives identical tiles and objects. A new epoch gives a different chunk.
  - Chunks in the window never change in front of the player. The landing and the tent's chunks never change.
  - The landing area is reachable on foot.
  - Land creatures and props spawn on walkable tiles. Sea ghosts spawn in water within reach of the shore.
  - No Bayang Cermin appear within 800 tiles. Their number at once and their return time follow the formulas.
  - Roaming bosses start beyond 200 tiles and retain their spacing. All five near-landing encounters have accessible signposts in both terrain versions.
  - Walking far (for example 5,000 tiles out and back) keeps the live sprite count, enemy count and memory flat, and window shifts take under about 16 ms.
  - The save stays small after a long trip, and a new trip clears the old trip's records.
  - **Loot:**
    - over many thousands of simulated rolls at 100, 500, 1,000, 2,000 and 4,000 tiles, the tier rates match the odds table
    - no Epic within 200 tiles and no Legendary within 800
    - bosses and discoveries respect their minimum tier
    - the bad-luck protection works

## Verify before release

- A finished Season 1 save unlocks Tanah Luas once, with the note. An unfinished save shows no entry rows, and Mak Ani sells no compass yet.
- Without a compass you cannot enter. With one, the needle always points to the landing with the right distance, even after the land shifts.
- Each trip is a new world. Walking away and coming back after the land shifts shows a different place, except at the landing and around the tent.
- Monsters notice you from further away than in the story areas, chase longer, and story areas' monsters are unchanged.
- Landmarks are available near the landing. Roaming bosses appear past 200 tiles. Defeated bosses give rewards and count toward the Journal.
- The Bayang Cermin appear only past 800 tiles: more at once and returning faster the further you are, never inside Pintu Cermin's records.
- The deeper you go, the rarer the finds: near the landing mostly common, far out Epic and Legendary turn up. The new wild-only items have icons, sell prices and uses at home.
- Going far, sleeping in the tent, saving, loading and coming home all work. Loading reopens at the same spot in Tanah Luas, and older saves still load on the farm as before.
- If the compass is thrown away in Tanah Luas, you are warned, "Home" is refused, a spare can be bought from a trader, and Pelita's once-a-day guidance from the tent still gets you home.
- It runs smoothly on a phone-sized screen with touch controls, with no console errors.
- Follow `AGENTS.md`: bump the Android version, build with `tools/build.ps1`, and add a README section and a `plan.md` section.

## Later stages (not now)

- **Stage 2:**
  - the Kompas Bunian (points to the nearest unfound place, warns of bosses)
  - the sea bosses (the Bakunawa and the Kraken) on wide water
  - more biomes (for example a volcanic ridge and a swamp)
  - rare spirit hunts across several nights, weather events, and a "Wild" bestiary
- **Stage 3:** co-op exploring with friends, other lands across the open sea, and seasonal events in the wild.
