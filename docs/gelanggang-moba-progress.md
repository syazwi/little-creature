# Lima Pendekar: progress

The plan is `docs/gelanggang-moba.md`. Read this note first, and update it last.

**Working now:** nobody. Phases 1, 2A, 2B and 3 are finished (v3.53.0, Beta). v3.55.0 adds tower powers, Laskar Perkasa and the fighting style of the wider world, v3.56.0 falling towers and a proper end, v3.57.0 a world of water on the left, a world of rimba on the right and a quake when the Gergasi wakes, and v3.58.0 three songs and sounds you can hear (v3.58.1: the swing sound plays once per swing). v3.59.0 adds an MVP for each team, and bots that all defend their Tiang Seri. v3.60.0 adds Sang Murai, the commentator. v3.61.0 adds twelve items with three levels each, and the Gergasi's club. v3.62.0 adds fighters that flow from blow to blow, and five bosses that come to the upper ring in random order. v3.63.0 adds bots that stand together, and a first tower that weighs less (v3.63.1: health bars in pieces of 100; v3.63.2: your health in numbers over your hero, and no bar at the bottom of the screen). v3.64.0 adds the Commanders to matches with bots: tower defence inside the 5v5, planned in `docs/nakhoda-panglima.md`. v3.65.0 brings them to rooms with friends, now for 12 people. v3.66.0 gives Sang Murai his lines for them. v3.67.0 turns Pelita into the tiger of light with the ultimate. v3.68.0 brings the Kraken of Chapter 12 to the upper ring. v3.69.0 adds day and night, with spirits that guard each side. v3.69.1 makes hits stronger to see and feel. v3.70.0 draws Belalang anew as a budak kampung (v3.70.1: without the loose end of his kain). v3.71.0 draws Badang anew and turns his ultimate into a great leap that cracks the ground. v3.72.0 lets everyone who leaps clear the trees, brings the eight heroes closer in strength, and lets you look around while you are knocked out. v3.73.0 sends everyone home before the Tiang Seri is hit, and adds the Pancur that heals and the Rentaka that guards you meanwhile. v3.74.0 puts the Rentaka beside the pool and lets the Tiang Seri heal by itself. v3.75.0 rewards fast tapping, up to a finishing blow, and gives the way home a sound. What is left of Phase 4 needs real phones and real players.

## Finished

- **Phase 1, one good offline match**, on both layouts.
- **Phase 2A, heroes and jungle.** Eight heroes, camps, sea ghosts and Sorakan, the Gergasi, bushes, the scoreboard.
- **Phase 2B, choices.** Eight items with quick buy and a shop, three battle spells, four pings, Easy, Normal and Hard bots, the left-handed layout, tap or drag aiming, changing the keys, ten kinds of highlight.
- **Phase 3, with friends.** Private rooms by code for 1 to 10 people, one team or two, heroes and teams chosen in the Room, bots in the empty places, coming back after losing the connection, invites from the Friends list.
- **Phase 4, in part:** README, plan, What's New, version 3.53.0. The Beta tag stays until the owner removes it.
- **After the phases (v3.55):** towers throw stones (Manjanik) and burn lines (Sinar), a strongman leads every second wave, blows leave ribbons, skills have patterns, and the plants move in the wind. The rooms' `VERSION` went to 2.
- **After the phases (v3.56):** towers break apart, the camera goes to the Tiang Seri when it falls and then the result opens, and knocked-out heroes sit up instead of lying with the head turned over. `VERSION` stays 2.
- **After the phases (v3.57):** the left half is a world of water and the right half a world of rimba (look only, `moba-map.js` did not change), and the ground shakes and cracks when the Gergasi wakes. `VERSION` stays 2.
- **After the phases (v3.58):** three songs that follow the match (Kevin MacLeod, CC BY 4.0: his credit must stay), and every attack, block, skill and tower sound rebuilt and balanced. How it works is in `plan.md`. `VERSION` stays 2.
- **After the phases (v3.59):** an MVP of each team on a page of its own before the table, and all bots come home when their Tiang Seri is hit. How it works is in `plan.md`. `VERSION` stays 2.
- **After the phases (v3.60):** Sang Murai tells the match in bird chatter, with his words on screen in Malay and English. How it works is in `plan.md`, and the script and how to record a voice are in `docs/sang-murai-script.md`. `VERSION` stays 2.
- **After the phases (v3.61):** twelve items instead of eight, each with three levels, up to five places, a new shop, and the Gergasi swings his club round or smashes the ground. How it works is in `plan.md`. The rooms' `VERSION` went to 3.
- **After the phases (v3.62):** Awang Semaun and Kesuma have a skill of three moves, all eight heroes have more blows and move with their whole body, and the upper ring gets a random boss: sea ghosts, Harimau Bayang, Raja Ketam, Naga Tasik or Kala Jengking, each with its own gift for the team. How it works is in `plan.md`. The rooms' `VERSION` went to 4.
- **After the phases (v3.63):** bots run to a tower that is hit and to a teammate in trouble, a won fight is used to take a tower, and the first tower weighs less because the team that is behind catches up faster. Towers, dusk and the wait after a knockout have new numbers. How it works is in `plan.md`. The rooms' `VERSION` went to 5.
- **After the phases (v3.64):** Nakhoda Idris and Panglima Jelutong, the Commanders, in matches with bots. They build towers beside the lanes, improve and repair, strike and send help. You play as one of them or as a hero. How it works is in `plan.md`, the rules and numbers in `docs/nakhoda-panglima.md`. Rooms had no Commanders yet, so `VERSION` stayed 5.
- **After the phases (v3.65):** the Commanders in rooms. Up to 12 people, one Commander and five heroes in each team, and bots in every empty place. Also repaired: "Pelita, undefined" in the room, and a double tap on an item over a slow line that could buy two levels. The rooms' `VERSION` went to 6.
- **After the phases (v3.66):** Sang Murai's lines for the Commanders: a greeting, the first tower, a good strike, a wave stopped in time, a tower saved and a tower broken. He speaks about 3.8 times a minute now, and a guest who commands hears the same as the host. A guest who plays a hero gets only the laskar near them, so they miss "Right on target!" for a strike far away. `VERSION` stays 6. The balance was run again on 330 other matches and needed no change.
- **After the phases (v3.67):** Pelita's ultimate is *Harimau Cahaya*: the white tiger of light from Chapter 20, for 8 seconds, with claws and a leap, while friends still get a shield. The shield went from 140 + 30 to 120 + 26 a level to pay for it. 330 matches of bots with the same seed, before and after: Pelita wins 52% and then 54%, the average match is 10:34 both times, and 9% and then 10% reach 13:00. In a room of two with 150 ms there and back and 1% lost, host and guest saw the tiger come, leap and go. The rooms' `VERSION` went to 7.
- **After the phases (v3.68):** the Kraken of Storm Reef is the sixth boss of the upper ring: arms under up to three heroes at once, a cloud of ink, and Grip for the team that beats it. It has the head and colours of Chapter 12. The rooms' `VERSION` went to 8.
- **After the phases (v3.69):** day and night. Nights at 2:30, 5:30, 8:30 and 11:30, one minute each, with ten spirits on each side that guard their home against enemy heroes: sea princesses on the River, zombies in the Rimba. 330 matches of bots with the same seed, before and after: the average match is 10:36 and then 10:45, 9% and then 11% reach 13:00, and the River wins 45% and then 49%. The first try was stronger (power 20 and 3 more a minute): then 13% reached 13:00, because the spirits help whoever defends. The owner agreed to a first day of 2:00 and it became 2:30, so that the third night falls with the last dusk at 8:30. In a room of two with 150 ms there and back and 1% lost, host and guest saw the same night, spirits and sunrise. A bot that was loaded from saved data could count a teammate twice: repaired. The rooms' `VERSION` went to 9.
- **After the phases (v3.75):** tapping. The faster you tap, the quicker the blows (one hit becomes two, then three), and after 4 to 5 s comes a finishing blow that is different for each hero. Worth about 20% more damage at five taps a second, the same for all heroes, and nothing more above that. Holding stays as it was. Also a sound for the way home. How it works is in `plan.md`. The rooms' `VERSION` went to 14. The two sides are equal now, too: three old differences in how bots of the River and the Rimba choose were found and repaired. 880 matches of bots with the exact numbers of the release: heroes 47.1 to 52.1%, average 10:26, 12.6% reach 13:00, the River wins 49.7%. In a room of two with 150 ms there and back and 1% lost, the guest saw the same hits and finishing blows as the host.
- **After the phases (v3.89):** four heroes from the story: Hang Tuah, Kebo Taruna, Pak Damit and Puteri Santubong (`src/moba-art-cast.js`, `src/moba-art-heroes1.js`, `src/scenes/MobaCast.js`), a hero page by role, and a page to choose the skills of My Hero. Over 396 Normal matches of bots: 11:11 on average, 25.8% until 13:00, the River wins 48.7%, and every hero wins between 46.7 and 54.9% (compared with v3.88: 11:11, 25.8%, 49.1%). `VERSION` 25. Eight more come in v3.90 and v3.91.
- **After the phases (v3.88):** a Commander's strike knocks out a hero with 25% health or less at once, Commanders earn bekal for heroes they finish (60) and more for laskar their own towers and strikes stop, and two villagers run to any hurt tower to repair it (`src/scenes/MobaTukang.js`, `src/moba-art-tukang.js`). `VERSION` 24.
- **After the phases (v3.87):** the replay after a match: the last 10 seconds before the Tiang Seri falls, then the highlights (first knockout, and the best run of two, three, four and five). Also for friends in a room, and once more with **Replay** (`src/moba-replay.js`, `src/scenes/MobaReplay.js`, `src/moba-ui-replay.js`, `tools/test-moba-replay.mjs`). `VERSION` stays 23.
- **After the phases (v3.86):** MVP badges: each match in which you are the best of your team makes your medal grow (Bronze, Silver, Gold, Ruby, Diamond), and there are six special badges. Friends see them in the room, on the MVP page, in the Friends list and on your profile (`src/moba-badges.js`, `src/moba-badge-art.js`, `src/moba-ui-badges.js`). Bot Commanders call the heroes home sooner. `VERSION` stays 23.
- **After the phases (v3.85):** My Hero is the player of the story, with a look that can be changed and saved for both or only for the 5v5, melee or ranged, and ten weapons. The rooms' `VERSION` went to 23. A random own hero wins 48.1% in matches of bots (880 matches): ranged 50.6%, melee 45.8%, and melee wins every duel face to face. The numbers are in `plan.md`. Checked: every picture of every weapon, the look page with mouse, keys and fingers at five sizes, a change of look from the title and from inside the story, three pages in a room with their own looks, four whole matches.
- **After the phases (v3.84):** *My Hero*, a hero of your own out of the eight (a look with its attack, three skills, a category), and six looks for the aura, one for every player. The rooms' `VERSION` went to 21. A random own hero wins 48.6% in matches of bots, a hero of the eight in the same place 47.0%. Checked: every skill with every body has its pictures, phone, tablet and computer sizes with taps, keys and the mouse, reduced motion and Low, the tiger, four whole matches with own heroes, and a room of three with 150 ms and 2% lost, where two people had the same body and one sent nonsense. Not on a real phone. How it works is in `plan.md`.
- **After the phases (v3.83):** Bualang's whirlwind is fast (120 px a second instead of 50), sucks enemies in and throws whoever it touches into the air. The rooms' `VERSION` went to 20. It made Bualang win 58% of matches of bots at first (48% before), so it waits longer and his other skills do a little less: now 53.7% in 660 matches, the others 46.3 to 52.6%, average 11:14, 27% reach 13:00. Checked on phone, tablet and computer sizes, with reduced motion, as the one who throws it and the one who flies, with laskar and wild monsters in it, knocked out in the air, paused half way, in four whole matches, and in a room of three with 150 ms and 2% lost. Not on a real phone. How it works is in `plan.md`.
- **After the phases (v3.81):** Titian Pelangi: once a match a Commander can call all heroes home over a rainbow bridge, and each hero accepts or declines. The rooms' `VERSION` went to 19. The balance is as it was (660 matches of bots: average 11:16, 27% reach 13:00). Checked on phone, tablet and computer sizes with taps, keys and the mouse, left-handed, with reduced motion and on Low, with the shop and the menu open, knocked out while asked, in four whole matches, and in a room of three over a slow line where a guest commanded, a guest accepted and the host declined. Not on a real phone. How it works is in `plan.md`.
- **After the phases (v3.80):** runs of knockouts are called out: Rebah Dua, Rebah Tiga, Rebah Empat and Sapu Gelanggang, with a ribbon, a drum and lines for Sang Murai. The names, look and sound are our own. It pays nothing, so the balance is as it was, and `VERSION` stays 18. Checked on phone, tablet and computer sizes, as a hero and as the Commander, knocked out, with the shop open, with a crown, with reduced motion, in three whole matches and in a room of two over a slow line. How it works is in `plan.md`.
- **After the phases (v3.79):** how to get your aura, and what you get: a page with an example before each small game, a page after a win, and a strip in the box after a knockout. The host waits 12 s longer for an answer, so the rooms' `VERSION` went to 18. Also repaired: after leaving the 5v5 and coming back without reloading, no small game could open (since v3.76). Checked on phone, tablet and computer sizes with taps, keys and the mouse, with reduced motion, and in a room of two on a slow line. Not on a real phone.
- **After the phases (v3.78.1):** the owner's numbers for the main tower: armour 2400 (800 before) and 1500 for the Tiang Seri itself in a match. The most it can lose in a second now grows to 65% instead of 100%, or the new health would hardly be felt late in a match. Matches are longer: 28% of 660 reach 13:00. The rooms' `VERSION` went to 17.
- **After the phases (v3.78):** the Tiang Seri has armour with a life of its own, and a Commander can call the orang kampung to put it up again. How it works and how the numbers were found is in `plan.md`. Last dusk went from 7:30 to 7:00 and the nights to every 2:30. The rooms' `VERSION` went to 16. Checked with 990 matches of bots, 136 rule checks, 28 for the Commanders and 25 for rooms (11 guests on a slow line), whole matches in a test browser as a hero and as both Commanders, reduced motion, Low graphics, and a room of two pages with 150 ms there and back and 2% lost, where the guest called them with a finger. Not on a real phone.
- **After the phases (v3.77):** the aura of Bangkit is the Lightning Crown, chosen by the owner from six styles (v3.76.1 and v3.76.2 had flames). Only the looks changed: `VERSION` stays 15 and the balance is the same. Checked in a test browser: all eight heroes with one, two and three wins, by day and night, the tiger, the decoy, Badang's leap, Low graphics, reduced motion and whole matches. Not on a real phone.
- **After the phases (v3.76):** Bangkit. A fighting bar fills in fights with enemy heroes. With a full one, being knocked out or getting home almost knocked out opens a small game of five seconds, a different one for each category. A win raises one attribute and gives an aura until the match ends, three at most. How it works is in `plan.md`. The rooms' `VERSION` went to 15. Checked with 1760 matches of bots, 134 rule checks, a match with 11 guests on a slow line, and by playing all five small games with keys, mouse and touch in a test browser. Not on a real phone.
- **After the phases (v3.74):** the Rentaka stands right beside the pool at home, and the Tiang Seri heals by itself 6 s after the last hit. Its full health went from 1900 to 1600, so that matches do not get longer. How it works is in `plan.md`. The rooms' `VERSION` went to 13. 880 matches of bots with the exact numbers of the release: 13.5% reach 13:00, the average is 10:41, the River wins 51.9% and the heroes 47.8 to 51.3%. In a room of two with 150 ms there and back and 1% lost, the guest saw the gun fire and the Tiang Seri heal.
- **After the phases (v3.73):** bots come before their Tiang Seri is hit, the Pancur heals heroes, the Rentaka protects them while they heal, and bots use the moment when the others are knocked out to end the match. How it works is in `plan.md`, the numbers in `docs/nakhoda-panglima.md`. The rooms' `VERSION` went to 12. In attacks by heroes on an open Tiang Seri, nobody was near at the first hit though someone was alive in 76 of 125 (61%) before and in 52 of 327 (16%) after. Better defence first sent 31 to 40% of the matches to 13:00, so the last dusk is a minute earlier and fiercer. 880 matches of ten Normal bots and two bot Commanders on fresh seeds, with the exact numbers of the release: 11.8% reach 13:00 (12% in v3.72), the average is 10:37 (10:43), the River wins 49.8%, the team with the first tower 48%, and the heroes win 47.9 to 51.7%. In a room of two with 150 ms there and back and 1% lost, host and guest saw the Rentaka fire, the healing, and the Pancur break. Two whole matches as a Commander were drawn without errors.
- **After the phases (v3.72):** heroes who leap or jump clear trees, stands and pillars, and all eight heroes have new numbers. How it works is in `plan.md`. The rooms' `VERSION` went to 11. Matches of ten Normal bots, before (1,540, some with Hard bots) and after (880, fresh seeds, the exact numbers of the release): the weakest and the strongest hero win 46% and 54%, then 47.3% and 51.6%. Strength inside the group, where 50 is even: Pelita 64 then 57, Badang 56 then 55, Semaun 47 then 43, Sang Kancil 42 then 46, Kesuma 40 then 49, Nek Lampai 54 then 51, Belalang 53 then 53, Sang Bualang 43 then 46, all give or take 3 to 5. The team that takes the first tower won 57%, then 48%. 13% and then 12% reach 13:00 (8 to 9% in three batches of 880 with nearly the same numbers), and the average match is 10:43. Each hero is the best player of the team in 17 to 22% of the matches. One against one, from close up, Awang Semaun won 98% and now 91%, and Kesuma 66% and now 85%: the two fighters still beat the others up close, and Kesuma is the only one who beats Semaun. Look at that first if players complain. Heroes over trees were seen on both screens in a room of two (150 ms there and back, 1% lost), landing in the same place. Also new: whoever is knocked out can look around the whole field, and the box with who hurt them folds away. In a room a guest then gets all the soldiers, as a Commander does, but no hidden enemy (tested).
- **After the phases (v3.71):** Badang drawn again (`src/moba-art-badang.js`), and *Angkat Bumi* is a leap that throws everyone up and cracks the ground (`src/scenes/MobaSmash.js`). The rules changed: `VERSION` is 10. 660 matches of bots with the same seeds, before and after: Badang wins 50% and then 51%, knocks out 1.5 and then 2.4 a match, the average match is 10:39 and then 10:43, and 10% and then 11% reach 13:00. He was the best player in 45% of his matches at first, so `USUAL.badang` went from 15 to 18: now 21%. How it works is in `plan.md`.
- **After the phases (v3.70):** Belalang drawn again as a budak kampung, in `src/moba-art-belalang.js`, with three shots in turn and pictures for aiming up and down. Looks only. How it works is in `plan.md`. `VERSION` stays 9.
- **After the phases (v3.69.1):** hits you can feel, begun by Codex and finished by Claude Code: a flash where a blow lands, a hurt pose, a push back, bolder trails, a short shake and a camera that leans toward the one you fight. Looks only. How it works is in `plan.md`. `VERSION` stays 9.
- Try it: GELANGGANG RIMBA on the home screen, Lima Pendekar 5v5, then Play with bots or Host room.

## Checked, 2026-12-26

Bots against bots, matches that were not used for tuning:

| | Result | Wanted |
|---|---|---|
| Average length (330 matches, v3.63) | 10:21 | 8:00 to 11:00 |
| Reaching 13:00 | 11% (9% over 330 others) | under 10% |
| River wins | 44% (49% over 330 others) | 45 to 55% |
| First tower's team wins | 60% | 55 to 70% |
| Lowest hero's experience at 6:00 | 62% of the highest | 65% |
| Hero wins | 45% (Kancil, Bualang) to 58% (Belalang) | 43 to 57% |
| Hero picks | 10 to 15% | at least 5% |
| Both teams contest the giant | 100% | 60% |
| Hard beats Easy (220 matches, v3.53) | 98% | 85% |
| Different heroes that earn a highlight | 5.5 a match, all eight over the run | five |

With friends, in real browser windows:

- **Ten windows, one whole 13:00 match, 150 ms there and back and 2% lost:** all nine guests ended with the same winner, scores, items and towers as the host. The host sent 280 to 404 kbps (limit 600), counted by the browser with IP and UDP headers.
- A computer hosting a phone-sized window, and a phone-sized window hosting a computer. Two windows also met through the live PeerJS service: 2 s to open a room, 2 s to join.
- Closing a guest's page and coming back to the same hero, cutting a guest's connection, hiding the host for 6 s, joining in the middle (refused), playing again, the host leaving, four matches in one room with nothing left over, and a guest that sends rubbish.
- Friend invites, also from inside a room, and to a friend whose version is too old.
- `node tools/test-moba-net.mjs` also passes at 300 ms and 5% lost. Packing for nine guests costs the host 0.16 ms a step on this computer.

And the rest:

- `node tools/test-moba.mjs`: 94 checks, and `node tools/test-moba-net.mjs` 11. `node tools/test-arena.mjs` passes and a duel opens.
- Eight screen sizes, right- and left-handed, with the shop, pings, menu and keys open, and the Room with ten long names: no overlaps, nothing off screen, no text under 22 px.
- The end of a match (v3.56), on both sides, while knocked out, with the menu open, with early taps, with reduced motion on Low, and leaving in the middle of it. In a room of three with 100 ms and 2% lost, the host and guests on both teams saw the same fall and the same camera move. It costs less than a fight: 4.4 ms a frame against 7.9 ms, at phone size slowed four times.
- The two worlds (v3.57): three whole matches with nothing left over, a room of three, computer and phone sizes, danger circles and team rings on both floors, and everything still on Low and with reduced motion. What moves costs under 0.1 ms a frame. Painting the map takes about 0.1 s longer than in v3.56.
- Songs and sounds (v3.58): every sound was measured in full and as a phone speaker plays it (nothing under 350 Hz). On a phone speaker, your blows and skills are about 8 to 14 dB above the average of the songs. Ten heroes fighting at once peak at 0.6 of full scale, so nothing is cut off. Each song begins exactly on a bar line of the one before. Music off and on, knocked out, paused, the end, playing again, leaving, and a room of three. Nobody has judged the sounds on a real phone yet.
- The MVPs and the defence (v3.59): 300 matches of ten Normal bots end after 10:16 on average, 9% at the time limit, sides 51% to 49%, and each hero is the MVP in 15 to 34% of its matches. In a real match, four teammates 550 to 700 px away stood at their Tiang Seri about 5 s after the first hit. The page fits phone, tablet and computer shapes, and in a room every screen names the same two.
- Sang Murai (v3.60): in six matches of bots he said 3.4 lines a minute and never the same version twice in a row. In a room of three over a slow line, both sides heard their own towers, their own Tiang Seri and their own ending. The bubble fits phone, tablet and computer shapes, also left-handed and with a hint open. His chirps were measured, not heard: they are as loud as the fight sounds, also on a phone speaker.
- Items and the club (v3.61): a hero ends a match with about 305 manik not used, where it was about 1,580, with 3.2 items made better 2.6 times. Each hero is the MVP in 13 to 25% of its matches. The shop was used by mouse, by keys and by touch, also left-handed and on a tablet: nothing overlaps, and a double tap buys once. Every step of the Gergasi's two blows was looked at in pictures, in all directions, wild and marching. In a room of three over a slow line, everyone had the same items and levels, and both guests saw his swing and his smash. Six whole matches, three of them with reduced motion, left no club behind.
- Fighters that flow and the bosses (v3.62): in 300 matches of ten Normal bots a boss is beaten 1.3 times a match, each of the five about equally often (67 to 101 times), and the team that beats one then wins 53 to 64% of the time. Every boss blow and every step of the fighters' combos was looked at in pictures. The three-move button was used by keys and by touch, and nothing overlaps on a phone or on a left-handed tablet. In a room of three over a slow line, everyone met the same boss and saw the same gift. All 75,388 poses the game can ask for have a picture. Five whole matches, two of them with reduced motion, ended with no errors and nothing left behind. At phone size slowed four times, a frame takes about 6% longer than in v3.61, side by side (15.5 ms against 14.7).
- Standing together (v3.63), old and new bots over the same 330 matches: when a hero is in trouble someone comes 88% of the time, where it was 70%, and of the well teammates 185 to 420 px away 34% join in within 4 s, where it was 12%. A lane tower that heroes hit has a defender within 6 s 88% of the time (71%), and of those that fall 24% have nobody there (48%). A match has 33 knockouts instead of 24. Sang Kancil is the MVP in only 7% of his matches now, where it was 15%: he falls more often in all those fights. Four whole matches in the browser, one with reduced motion, ended with no errors and nothing left behind.
- Twelve matches in a row leave no extra sprites, textures or listeners. The farm save does not change. Offline from the folder and from the single file. Chrome 159 and Edge 159 on Windows.
- Speed on an Intel Core i5-10500 with its built-in UHD 630, ten heroes in one ring, 72 laskar, every tower and camp. Measured for v3.53. With a dozen strongmen in that ring too, v3.55 takes about 8% longer over a frame than v3.54, side by side at phone size slowed four times (16.3 ms against 15.1):

| | Frames a second | A step |
|---|---|---|
| 1920 x 1080, High | 214 | 0.6 ms |
| 2560 x 1080, High | 189 | 0.7 ms |
| Phone size, slowed four times, Medium | 70 | 1.4 ms |
| Phone size, slowed six times, Low | 31 | 3.3 ms |

## Next step

1. Real phones: step time (`LC.game.scene.getScene('Moba').stepMs`) and frame rate on Medium and Low, alone and as the host of a room.
2. A room with real people on different networks, on Wi-Fi and on mobile data. If ten is not steady, lower `MAX` in `src/moba-net.js` and let bots fill the rest.
3. Listen to the sounds, and change the balance from real matches.
4. Raise `VERSION` in `src/moba-net.js` whenever packets, rules or numbers change.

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

Phase 2B:

- **Towers are tougher than before items (1900, 2500 and 3300 health), and a team gets 0.5 manik a second more for each tower it is behind.** Without these the team that took the first tower won 74%.
- One of each item. Penawar is not spent at full health. The quick buy box also opens the shop.
- `sell` and `ping` were added to the inputs. Bots answer pings but send none.
- Both teams' bots play at the level the player chooses.
- When left-handed, the shop opens from the right, so that it does not cover the fight buttons.
- 2, 5 and 7 have their own small font (`moba-font.js`), also used by the arena card and the Friends list, where "5v5" read as "SvS".

Phase 3:

- Room codes leave out letters and digits that look alike in the game's font.
- A guest's own movement is shown at once and corrected gently. Everyone else is shown 120 ms or more in the past, longer on a bad line.
- Where hidden enemies are is never sent.
- After the host leaves, or is away for more than 60 s, the match ends without a result and says why. A guest's own page being asleep does not count as the host being away.
- A guest who leaves by the menu gives up the place. One whose page closes or whose connection drops can come back for 90 s.
- With more than five people the room is always two teams.

## Known problems

- **No real phone was tried**, alone or in a room. Slowing down a computer is only a guess at one, and the margin on Low is small.
- **No room with real people on different networks.** All windows were on one computer, with the delay and loss added by the test. In the ten-window match each window drew only 5 to 20 frames a second, because they shared one graphics chip.
- Some strict networks block direct connections between players. Then PeerJS tries its free public relays, as in co-op and the duel. That was not tested, and nobody promises those relays are up or fast enough for a match.
- Badang against Pelita takes up to 28 s at level 9, and against himself up to 37 s. The plan wanted 24 s at most.
- 60 frames a second was not seen with the eye: the test browser refreshes about 33 times a second.
- Not tried: Firefox, Safari, iPhone, a real touch screen, a 120 or 144 Hz screen.
- Nobody has listened to the sounds or judged the balance by playing. The balance numbers are bots against bots.
