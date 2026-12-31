# Lima Pendekar 5v5: targeting, weak ultimates and three global abilities

For Codex, from Claude Code, 2026-12-31. The owner asked for this work. The code below was read at v3.110.0 (commit `0847f3f`), so check line numbers before you edit.

**Where to work.** Follow `AGENTS.md`: `main`, a version bump, `tools/build.ps1`, push, then check the live page. The older rule in `docs/gelanggang-moba.md` about a feature branch and not pushing is out of date for this work.

**Two releases, in this order:**

1. Part 1, targeting. No packet changes, so `VERSION` in `src/moba-net.js` stays 32.
2. Parts 2 to 4, the abilities. The cast packet changes, so `VERSION` becomes 33.

What the owner decided is marked **Owner**. Everything else is a starting value or a proposal: change it when a test gives you a reason, and write the new value into `docs/gelanggang-moba.md`.

## Part 1. Whom an automatic attack picks

**Owner:** enemy hero with low health, then any other enemy hero, then minions (laskar), then jungle monsters.

After those come towers and Commander's towers, as now. Among heroes, the one with the least health goes first. Among laskar, one that this blow would finish goes first, then the weakest.

**What already works.** `pickTarget` in `src/moba-sim.js:446` uses this order, and the Attack button uses `pickTarget`. Leave it alone.

**What does not.** I put a full-health hero, a hero at 20% health, a laskar and a jungle monster in reach of Belalang in the running game:

| Way of attacking | Picked | Should pick |
|---|---|---|
| Attack button, nothing locked | hero at 20% | hero at 20% |
| PC attack-move (A then click, or Shift + right-click) | the nearest laskar | hero at 20% |
| Attack button after tapping a jungle monster | the monster | hero at 20% |

**Fix the PC attack-move.** `nearestEnemy` in `src/moba-ui-pc.js:39` takes whatever is closest. Make it use the owner's order.

- `inputPC` puts the unit it found into `this.lock` and `out.target`, and `pickTarget` returns a locked unit before it looks at anything else. If you only swap the function, the first pick sticks. An attack-move must choose again for every blow.
- Attack-move ignores jungle camps today, so that walking past does not wake them. Keep that for camps at rest. A monster that is already fighting your team may be picked, last.

**Fix the lock on monsters.** On touch, `tapFoe` in `src/moba-ui.js:361` keeps a tapped monster locked until you tap open ground. Let go of that lock when an enemy hero is seen within attack range and the player has not tapped the monster in the last 0.7 s (`this.poke`).

**What a player picks by hand still wins:** a tapped or right-clicked hero, a unit being tapped right now, and a right-click order on a monster.

**Leave alone:** the 40 px step-up when nothing is in reach, the automatic aim of skills (`aim`, already heroes first), and the bots' last-hitting at `src/moba-bots.js:693`, which is how bots earn manik.

**Done when:**

- The test `attacks: the target order` in `tools/test-moba.mjs` covers the whole order: weak hero, other hero, dying laskar, laskar, monster, tower.
- `tools/test-moba-pc.cjs` shows that attack-move takes a hero over a nearer laskar, and changes to a weaker hero who walks in.
- A browser test shows the touch lock on a monster giving way to a hero, and a locked hero staying locked.
- `docs/gelanggang-moba.md` (the line "Holding Attack picks a target") describes it.

## Part 2. The ultimates that do too little

I played the same five heroes against each other, with one side unable to use one ability. Each row is 90 bot matches. An ability that matters should cost that side something.

| Without | Wins | Falls a match | Knockouts a match | Reading |
|---|---|---|---|---|
| Semaun, Janji Pendekar | 48% | 1.99 → 2.04 | 2.64 → 2.33 | no clear effect |
| Hang Tuah, Sumpah Setia | 48%, then 39% in a second run | 2.89 → 3.10, then 2.99 → 2.89 | 2.19 → 2.46, then 2.33 → 2.37 | no clear effect |
| Badang, Bahu Besi | 46% | 1.83 → 2.16 | 2.22 → 1.97 | small |
| Kancil, Bayang Kancil | 42% | 3.98 → 4.77 | 4.71 → 3.93 | works |
| Naga, Selam | 47% | 5.64 → 6.48 | 6.30 → 5.31 | works |
| Maya, Hilang Sekejap | 53% | 3.52 → 4.23 | 4.77 → 3.94 | works |

Wins are only good to about 10 points either way with 90 matches, so judge by falls and knockouts too. The last three rarely hit anyone and look useless in a damage table, but they keep the hero alive. **Do not change them.**

**A fault in the bots.** In `choose`, `src/moba-bots.js:221`, the line for `sk.fury` comes before the line for `sk.stand`. Sumpah Setia has both, so the second line never runs, and bots use it while healthy. With the order put right in a copy, it saved 0.6 falls a match (2.69 with it, 3.30 without, 120 matches). Part 3 changes this ability, so write the new bot rule there and remove the dead line.

**Badang, Bahu Besi (proposal, last in line).** He already wins 52%, so do not make him stronger overall. One idea: teammates within 60 px get half of the shield (`cover` in `moba-sim.js` does this). Skip it if he goes over 55%.

## Part 3. Three global abilities

**Owner:** Hang Tuah, Semaun and Pak Damit. No other hero gets one unless the owner asks.

### Hang Tuah: Sumpah Setia (defensive)

For 3 s, one teammate anywhere on the map cannot be knocked out.

- **Who:** the teammate the player picks. A quick press picks the one with the lowest share of health among those hurt by an enemy in the last 3 s, himself included. If nobody was hurt, it is himself.
- Hang Tuah keeps his own faster blows and healing (`fury`, `drain`) for the same 3 s.
- The teammate sees who protects them, and everyone sees the golden ring on them.
- Start with a cooldown of 60 s (52 s now).
- `src/scenes/MobaCast.js:132` reads the length of the ring from the wearer's own third skill. For a teammate that is the wrong skill, so take it from Sumpah Setia.

### Semaun: Janji Pendekar (offensive)

He leaps to a badly hurt enemy hero anywhere on the map.

- **Who:** an enemy hero below 35% health whom his team can see. A quick press picks the one with the least health.
- **Warning:** 1.5 s before he leaps. The target gets a clear mark and a sound, and the minimap shows it to both teams. Semaun stands still meanwhile, and a stun stops him.
- He lands beside the target. If the target is out of sight by then, he lands where they were last seen, so hiding in a bush is an answer.
- After landing he has his faster blows and healing for 4 s (7 s now).
- With nobody to leap to, it works as it does today, so the button is never dead.
- Start with a cooldown of 60 s (46 s now).

### Pak Damit: Meriam Kampong Ayer (offensive)

The cannonball crosses the whole map (240 px now).

- Full harm up to 240 px, then less in a straight line down to half at 1,200 px and beyond.
- Beyond 240 px it does nothing to a hero standing in their own healing pool.
- It must not hurt towers or a Tiang Seri at any distance.
- Aiming stays by direction, as now. Show the line on the minimap while aiming, and the ball on it while it flies.
- Start with a cooldown of 55 s (50 s now).

### For all three

- **Picking somebody far away.** Touch: hold the button and pick from the minimap or a row of portraits, and a tap casts at the automatic choice. PC: R then click the hero on the field or the minimap, and Shift + R casts at the automatic choice. The Commander's strike (`src/moba-ui-command.js`) and the call home (`src/moba-ui-bridge.js`) already work across the map, so look there first.
- **Packets.** A cast carries only a slot and a direction (`packInput` in `src/moba-wire.js:49`, `clean` in `src/moba-sim.js:427`). Add the id of the chosen hero, with 0 for automatic. The host must check it: right team, alive, seen, and under the health limit.
- **My Hero** can take these ultimates. Its own numbers are in `src/moba-own.js` (`setia` and `janji` under `other`), and they need new values too.
- **Bots** need a rule for each: save a teammate who is about to fall, leap only to a target they can finish and not under a tower, and fire the cannon at weak heroes far away. They should not be perfect: use the levels in `L`.
- **Texts:** the skill text in `src/moba-data.js`, the hero list in `README.md`, and sections in `docs/gelanggang-moba.md`.

## Part 4. Balance, tests and release

**Measure:**

- `node tools/sim-moba-without.mjs 90 tuah.setia semaun.janji damit.dentum` is new, and gives the table in Part 2. After your change, the side without the ability should clearly fall more often or knock out less.
- `node tools/sim-moba.mjs 330` gives win rates. Every hero should win 45 to 55%. Before this work Hang Tuah wins 44%, Semaun 47%, Pak Damit 47% and Badang 52% (420 matches).
- The `mvp` line of the same run: each hero should be the best of the team in about 10 to 35% of its matches. If one of the three leaves that range, change its number in `USUAL` in `src/moba-sim.js`.

**Run before each release:** `tools/test-moba.mjs`, `test-moba-net.mjs`, `test-moba-command.mjs`, `test-moba-replay.mjs`, `test-arena.mjs`, and the browser tests `test-moba-pc.cjs`, `test-moba-shop-recall.cjs` and `test-moba-haptics.cjs`. The PC has 8 GB of memory, so run one heavy job at a time.

**New tests:** each ability across the full map, a room with a guest who casts each one, and a refused cast at a wrong, hidden or healthy target.

**Standing choices of the owner:** pixel art at the heroes' own pixel size, simple English with the Malay names kept, and the same strength on PC and phone.

**In every release:** a What's New note in `src/scenes/TitleLobby.js`, an entry in `README.md`, and a line in `docs/gelanggang-moba-progress.md`. The next free version is 3.111.0, code 213. For the second release, tell players that everyone in a room needs the new version.

**When you finish,** tell the owner what changed, the win rates before and after, and what was not tested on a real phone.
