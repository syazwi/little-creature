# Nakhoda and Panglima: tower defence inside Lima Pendekar

**Status:** built (Beta): the rules, the bot Commander and matches with bots (v3.64.0), rooms of 12 with friends (v3.65.0), and Sang Murai's lines (v3.66.0). Of step 4, only trying it on real phones is left. The owner chose the first answer to each question in section 10.

Each team gets one more place, the **Commander**. The five heroes fight as they do now. The Commander has no body on the field: they look down on the map, build towers beside the lanes, make them better, repair them and call help. **Nakhoda** commands the River on the left from his ship. **Panglima** commands the Rimba on the right from a lookout in a giant tree.

![Rough picture of the Commander's screen](commander-mockup.png)

*A rough picture made from the running game. The towers, icons and words are placeholders.*

This document adds to [gelanggang-moba.md](gelanggang-moba.md). Everything there still holds, above all its content rules and "computer and phone are equal".

## 1. Choosing how you play

Before the match you pick a place in the team: **Commander** or **Hero**. If you pick Hero, you choose one of the eight, as today. Bots take every place that no person takes, on both teams, so a match always has ten heroes and two Commanders.

| You play | Who fills the rest |
|---|---|
| Alone, as Commander | Five bot heroes fight for you. A bot commands the other side, with its own five |
| Alone, as a hero | Four bot heroes and a bot Commander on your team |
| With friends, together | Up to 6 people in one team: one Commander, five heroes. The other team is bots |
| With friends, two teams | Up to 12 people: 6 against 6 |
| Two friends, both Commanders | Bots do all the fighting, and you two play tower defence against each other |

Rules for choosing:

- Alone, a Commander chooses the side too: Nakhoda on the left or Panglima on the right.
- In a room the team decides the side: River has the Nakhoda, Rimba has the Panglima.
- One Commander in each team. If a friend already has the place, it shows their name, the same as a hero that is taken.
- Everybody can change until they press Ready, and again after each match.
- Someone whose connection drops is covered by a bot after 5 s and can come back for 90 s, as heroes do now.
- The bot level (Easy, Normal, Hard) counts for bot Commanders too.

## 2. What the Commander does in a match

A match keeps its goal: bring down the enemy Tiang Seri. The Commander should have something worth deciding about every 15 s.

1. **Build** on one of nine places beside your lanes.
2. **Improve** what stands, your six old towers and Tiang Seri included.
3. **Repair** a tower that is hurt.
4. **Strike** with the ship's guns, or a rain of durians.
5. **Send help:** extra soldiers with your next wave. For the other Commander, that is a harder wave to stop.
6. **Call home,** once a match: a rainbow brings every hero who says yes back to the Tiang Seri (v3.81).

Soldiers already march in all three lanes every 30 s. They are the waves of this tower defence, and heroes from both sides walk among them.

### Bekal

The Commander pays with **bekal** (supplies). It is separate from the heroes' manik, so a Commander never takes from the team.

| | Bekal |
|---|---|
| At the start | 200 |
| Every second from 0:15 | 2 |
| An enemy soldier falls on your half of the map | 6 (Laskar Perkasa 12, the marching Gergasi 100) |
| Your own towers, Rentaka or strike bring a soldier down, anywhere (v3.88) | one and a half times that: 9, 18, 150 |
| Your own towers, Rentaka or strike finish an enemy hero (v3.88) | 60 |
| For each tower your team is behind | 1.2 more a second |
| Selling a tower | 60% of what it cost |

That should come to about 2,200 in ten minutes. Everything at its best would cost more than twice as much, so nobody can have it all. This is the choice that makes the game.

### Towers you can build

Both sides have the same five, equally strong. They only look different: bronze, rope and boat wood for the River, bamboo, vines and carved wood for the Rimba.

| Tower | Cost | What it does | Good against |
|---|---|---|---|
| **Damak** | 100 | Quick darts at one target | A single strong enemy |
| **Lela** | 160 | A small cannon that hits everyone in a circle | A crowd |
| **Jaring** | 120 | A net that slows. Hardly hurts | Runners, and beside a Lela |
| **Kentung** | 140 | A drum. Towers near it shoot faster | A lane with several towers |
| **Pancur** (v3.73) | 130 | A spring. Heroes near it get health back | Hurt heroes, close behind the fight |

Each has three levels. Level 2 costs 80% of the price, level 3 costs 120%.

| | Damak | Lela | Jaring | Kentung |
|---|---|---|---|---|
| Harm at levels 1, 2, 3 | 26, 38, 54 | 60, 88, 125 | 15, 20, 28 | none |
| One shot every | 0.7 s | 2.4 s | 3 s | |
| Reach | 95 | 95 | 85 | 190 |
| Special | | circle of 24 | 30, 38, 45% slower for 1.5 s | shots 12, 18, 25% faster |
| Health | 700, 1000, 1400 | same | same | same |

- **Pancur:** heroes within 72 px get back 3, 4 or 5.5% of their health each second (levels 1, 2, 3), and 40% of that for 2.5 s after being hurt. Two do not add up. Same health as the others. Each side starts with one at level 1 in the middle lane near home (232, 512), and it can be raised, sold or broken like any other.
- **Rentaka (v3.73):** a bronze swivel gun beside the pool at home (84, 510; until v3.73 on the far side of the Tiang Seri, 192, 548), not built by anyone, and nothing can attack it. It protects teammates who are getting well, at the pool or at a Pancur: it fires at enemies within 230 px of it who come within 150 px of them, first at whoever hurt them. The less health they have, the faster: 2 balls a second when they are nearly well, 10 when a fifth is left. A ball does 34 and 3 more for each minute.
- The Kentung first had a reach of 90. The places are 164 to 184 px apart, so that reached almost nothing. With 190 it covers the places and old towers beside it. Two drums do not add up.
- Heroes take only 40% of a built tower's harm. Heroes should lose to heroes.
- Built towers can be attacked at any time. Soldiers do twice their usual harm to them, not four times.
- A built tower that falls leaves its place empty for 30 s. The hero who broke it earns 25 manik.
- With Commanders in the match, old towers have 80% of their usual health (`old`). Section 7 says why.

### Your old towers

Each outer and inner tower and the Tiang Seri can have one improvement, twice (150, then 225 bekal):

- **Kukuh:** 25% more health
- **Garang:** 20% more harm
- **Jauh:** 15 px more reach (not for the Tiang Seri)

An old tower that has fallen stays fallen.

### The armour of the Tiang Seri, and the orang kampung (v3.78)

When the armour of your Tiang Seri has come down, a fourth button appears beside Repair: **Orang kampung** (key C). It is also in the ring of choices of the Tiang Seri, and in Repair a tap on the bare Tiang Seri does the same.

- Pak Long, Mak Teh and Bujang walk from their house to the Tiang Seri (4 s), put up bamboo and hammer (7 s). Then half of the armour, 1200, stands again, all at once.
- With an enemy who can be seen within 130 px they take cover and wait. Nobody can hurt them.
- The first call costs 100 bekal, the second 160, every one after that 240.
- It also works after last dusk, when repairs no longer do, until the last night at 12:00 (v3.102). Then nobody comes any more. Those who are on their way finish.
- Bot Commanders call them before they spend on anything else. After last dusk Normal and Hard ones keep enough bekal for it once their Tiang Seri can be hit.

### Repair, strike, send

| Order | Cost | Rule |
|---|---|---|
| **Repair** | 60 bekal | Two villagers run there from their house (up to about 5 s), then 30% of its health over 5 s (v3.88; before, 25% at once). Each tower once in 45 s. None after last dusk (7:00), so matches still end |
| **Strike** | free, once in 75 s | Three circles in a row along the ground, marked for 1.5 s: 120 harm and 10 more for each minute. Heroes take 60%, but one with 25% of their health or less is knocked out at once, through shield and armour (v3.88). Does nothing to towers. River: *Bedil Kapal*, the ship's guns. Rimba: *Hujan Durian* |
| **Send help** | 60 or 110 bekal | Two spears, or one Laskar Perkasa, join your next wave in the lane you choose. One a lane in each wave |

**The strike that finishes (v3.88, asked by the owner).** 25% is `strike.finish` in `src/moba-data.js`. Whoever is up in the air or in the light of the rainbow stays safe. The knockout goes to the hero who hurt them last, within 8 s, and the Commander is paid as well. If no hero did, it counts for the team all the same. A Commander sees a mark over each enemy hero this low, bright when the strike is ready, and the word "Knockout!" under the circle that would do it. The hero sees the same mark beside their own bar, and it beats while they stand on marked ground.

**Pak Mat and Jah (v3.88, asked by the owner).** One pair for each repair, for the old towers and the built ones. They run along the lanes, never through trees or water, and nobody can hurt them. When the tower falls or is sold on the way, nothing is mended and the bekal is gone.

### Titian Pelangi, the call home (v3.81)

The owner asked for a button that works only once, to bring all heroes home when the main tower is about to fall, with a yes or no from each hero. The heroes don't have it.

- **The button** has a ring of seven colours: bottom left on a phone (bottom right for the left-handed), beside Send help on a computer (key B). It costs no bekal. It has to be pressed twice within 3 s, because it is there only once. After that it is grey and says "Used". While your Tiang Seri is losing health, it pulses.
- **Who is asked:** every hero who is up and more than 200 px from the Tiang Seri. Each sees a box: "Nakhoda Idris calls you home!", **Accept** (Y) or **Decline** (N), and 6 s to answer. No answer is a no. The fight goes on behind the box, and a finger that is still tapping to attack doesn't press it by mistake.
- **Accept:** one second in a column of rainbow light, where nothing can hurt or hold them, and they land beside the healing pool, about 60 px from the Tiang Seri. A leap or a grip ends first.
- **The Commander** sees five faces: waiting, coming, staying, already home or knocked out, and the view turns to the Tiang Seri.
- **The other side** hears that the heroes are called home, but not who comes.
- **Bots** nearly always say yes. They say no when they are about to bring down the enemy Tiang Seri, or an enemy tower when nobody is at their own door. For ten seconds after they land they look after the Tiang Seri.
- **A bot Commander** calls when attackers come to the door of the Tiang Seri, before the first blow, once it has less than 85% of its health and armour (Easy 60%, Hard 95%), those at home are not more than the attackers, and two or more heroes are too far away to walk. A person counts for two (v3.86): bots hear the alarm and walk home by themselves.

### Ketupat, food from the crowd (v3.113)

The owner asked for a way to tell the crowd to throw something that heals, and that does an enemy who steals it very little good.

- **The button:** Food (key Z). On a phone it stands above Strike. Press it, then the ground: the circle shows where the three Ketupat land, and every hurt friend has a ring, red below 40% health. It costs 50 bekal, once in 45 s, for the first time at 0:20.
- **The throw:** the villagers in the nearest of the four stands round the court throw them in an arc. They are in the air for 0.7 s and one second more for each 620 px, so far throws take longer. They land on open ground, never in trees or water, and lie there for 12 s. Both teams see them.
- **Who eats:** an own hero gets back **15%** of their full health for each one. A hero with more than 97% leaves it for a friend. An enemy gets **3%**, and can take it with full health too, so that nobody else gets it. Laskar and spirits don't eat.
- **On the field:** green rings are yours, orange ones are the enemy's. Food for your team is a green dot on the minimap.
- **Bots:** hurt heroes walk to food that is near, and steal the enemy's when it lies at their feet and no fight is going badly. A bot Commander throws when two or more friends are hurt close together, or for one person who is alone and below about 30%, and a little on the way home from them.

### Serbu, the rush of the night (v3.113)

The owner asked that at night the Commander can send the ghosts or the zombies at an enemy hero who is near, in a rush.

- **The button:** Serbu (key X), only at night. By day it is dim and says "Night only". On a phone it stands above Send help. One press, no aiming. It costs 50 bekal, once in 30 s, and lights up when an enemy hero is near enough.
- **Who goes:** every spirit of your own side with an enemy hero within 380 px, the River's sea spirits or the Rimba's zombies. Each goes for the hero nearest to it, never more than four at one hero.
- **How:** for 7 s they run 165 px a second (60 at other times, heroes 76 to 90), strike 40% more often and 25% harder. They leave their own half for it, up to 180 px past the middle, but never go into the enemy's home.
- **Getting away:** out of sight in a bush they lose you. They can be knocked out like at any other time.
- **Warning:** a hunted hero reads "Sea spirits rush at you! Run, or hide in a bush", and rings close in on them.
- **A knockout by a spirit that rushes** counts for the Commander: 60 bekal, and for the team when no hero had hurt them.
- **Bots:** a bot Commander sends them when they find somebody who is hurt or already in a fight.

### Working with the heroes

- A hero's ping reaches the Commander with a sound and an arrow. "Defend here" from a teammate is where a bot Commander looks first.
- The Commander can ping too, and bot heroes answer as they do now.
- Heroes read what happens: "Nakhoda built a Lela, top lane".
- The Commander sees only what the team sees. A hero hidden in a bush stays hidden.

## 3. Where things stand

The places below are checked against the map: clear of walls, bushes, camps and other towers, and 32 to 40 px from the middle of the lane. Towers don't block walking, so the paths don't change.

| Lane | Near home | Between the towers | In front |
|---|---|---|---|
| Top | 232, 216 | 416, 208 | 640, 144 |
| Middle | 232, 512 | 456, 512 | 620, 512 |
| Bottom | 232, 744 | 416, 752 | 640, 816 |

These are for the River. The Rimba's are mirrored: `x` becomes `1600 - x`.

- The ship lies at 60, 612. The lookout stands at 1540, 612. Both are off the lanes, cannot be attacked, and block a small corner where nobody needs to walk.
- The ship carries no flag.
- Nakhoda and Panglima stand there where everyone can see them, and point or wave when they give an order.

## 4. The Commander's screen

| | Computer | Phone |
|---|---|---|
| Look around | WASD, arrows, or drag with the right button | Drag |
| Closer and further | Mouse wheel | Pinch |
| Go to a place | Click the minimap | Tap the minimap |
| Build | Click a place, then a tower, or 1 to 5 | Tap a place, then a tower |
| Improve, sell | Click a tower | Tap a tower |
| Repair, strike, send | Q, E, R, then click | Tap the button, then the place |
| Call home, once a match | B, twice | Tap the button twice |
| Food from the crowd | Z, then click | Tap Food, then the place |
| Serbu, at night | X | Tap Serbu |
| Go to the last alarm | Space | Tap the arrow at the edge |
| Ping, menu, board | As for heroes | As for heroes |

- It opens a little further out than a hero's view. All the way out shows the whole height of the map.
- Tapping a place opens a ring of five round buttons, each with its picture, name and cost. What you cannot pay for yet is grey, with the bekal still missing.
- Before you confirm, the reach is drawn on the ground.
- A tower that is under attack rings the kentung, blinks on the minimap and puts an arrow at the edge of the screen.
- Bekal and the time to the next wave stand under the minimap, where heroes have the quick buy.
- Every button is at least 48 px across on a 740 x 360 phone. No text under 22 px.
- First match help, four hints: tap a place, make a tower better, repair, strike.

**Before the match.** "Choose your hero" becomes "Choose your place", with two large cards on top: **Commander** and **Hero**. Hero shows the eight as today. Commander shows Nakhoda or Panglima, the four towers and the strike.

**After the match.** The Commander gets a card beside the team's MVP: soldiers stopped, harm done by towers, health repaired. The MVP stays a hero's prize.

## 5. Who they are

- **Nakhoda Idris** is the captain from Chapters 12 and 13. Players know him, and his ship is already drawn.
- **Panglima Jelutong** is new. The jelutong is one of the tallest trees of the rimba. Calm, few words, sees everything from above. Not a figure from history, so nobody real is shown wrongly.

Panglima Garong of Chapter 17 was considered. He is a comic thief, so he fits a guard of the Rimba less well.

Sang Murai gets new lines in Malay and English: the first tower built, a wave stopped without loss, a good strike, a tower saved at the last moment. (Built in v3.66: the words are in [sang-murai-script.md](sang-murai-script.md).)

## 6. The bot Commander

It looks twice a second and can do one thing each time.

1. Work out the danger in each lane: enemy soldiers and seen heroes, how close they are, how many friends are there.
2. Repair a tower under half its health that nobody has hit for 3 s.
3. Strike when four soldiers or two heroes stand close together on your half. A hero with 25% health or less counts for much more (v3.88).
4. Build or improve in the most dangerous lane: Lela against crowds, Damak against strongmen, Jaring where a Lela stands, Kentung beside two or more, Pancur beside a gun where hurt heroes fight (three at most).
5. Send help where three or more of your heroes are pushing.
6. Food for friends who are hurt, and Serbu at night (v3.113, see section 2).

Easy looks about twice a minute and often picks without thinking. Normal looks every second, Hard twice a second, and both save for the better choice. None of them ever knows about a hidden hero.

How quickly a Commander spends matters more than what they spend it on: an Easy bot that bought badly but looked every 3.5 s was as good as a Hard one (49%).

## 7. The biggest risk: matches that never end

More towers means better defence. In v3.63, bots that defended well pushed most matches to the 13:00 limit until the towers were made weaker. Eighteen more towers can bring that back.

What holds it in check: heroes and soldiers can break built towers, repairs stop at 7:00, help can be sent forward, and bekal is short. If that is not enough, the old towers get less health.

So the numbers come first, before any pictures. The match is played by bots 330 times, old rules against new on the same seeds, and must reach this:

| | Before | Wanted | v3.64 | v3.66, other seeds |
|---|---|---|---|---|
| Average length | 10:21 | 8:30 to 11:00 | 10:29 | 10:34 |
| Reaching 13:00 | 11% | under 12% | 9% | 9% |
| River wins | 44% | 45 to 55% | 51% | 49% |
| First tower's team wins | 60% | 55 to 70% | 57% | 55% |
| Knockouts in a match | 33 | at least 27 | 33.5 | 33.5 |
| Team with a Hard Commander against an Easy one, same heroes | | wins 60 to 70% | 60% | not run again |
| Team with a Hard Commander against one who does nothing | | | 73% | not run again |
| Each kind of tower, share of all built | | at least 15% | Lela 15%, Damak 39%, Jaring 27%, Kentung 19% | Lela 15%, Damak 40%, Jaring 26%, Kentung 18% |
| Hero knockouts by built towers | | under 10% | 0% | 0% |
| Bekal left at the end | | under 15% of what came in | 3% | 2% |

No number of the rules changed between the two. At phone size, slowed four times, a frame in the busiest fight with all 18 places built to level 3 takes 23.4 ms, against 22.5 ms in v3.63.2 (4% more). For a Commander who looks at the whole map it is 24.6 ms (9% more). That is within the 10% of section 9.

With the Pancur, the Rentaka and quicker defence (v3.73) the last dusk had to come at 7:30 instead of 8:30: 880 matches average 10:37, 11.8% reach 13:00 and the River wins 49.8%. Bot Commanders built 5 Pancur among 73 towers in four matches, on top of the one that stands there from the start.

What kept matches from getting longer in v3.64 was the health of the old towers: with all of it 16 to 19% ran to 13:00, with 90% 13%, with 80% 9 to 12%. Weaker built towers and laskar that hit them harder hardly helped.

A Commander must matter, but must not decide the match alone.

## 8. Playing with friends

- A room grows from 10 to 12 people. Teams of up to six: at most one Commander and five heroes.
- The host's game runs the match, as now. The Commander's orders go the way purchases do: in order, never twice.
- Places, kinds, levels and health of built towers are new in the packets, so the rooms' `VERSION` goes up to 6. Everyone needs the new version.
- A Commander looks at more of the map than a hero, so their packets are larger. Ten people measured 280 to 404 kbps from the host. Measured with twelve people at 150 ms and 2% lost (three drawn windows, and nine pages with the real connection but no picture): 457 kbps in the middle and 514 at most, under the limit of 600. All eleven guests had the same result as the host, and at every look the same built towers. Not yet measured on real phones.
- If twelve is not steady on real phones, people stay at ten and bots take the last places. Real phones have not been tried.
- The Commander's place is the sixth row of each team in the room. When it is free, people in that team see **Take it** there. Whoever was a Commander the last time gets the place again when it is free.
- Six people can stay together in one team: when all six chose a hero, the sixth becomes the Commander, and everyone reads it. A seventh person splits the room into two teams, and then the sixth has their hero again.
- When a Commander's connection breaks, a bot commands after 5 seconds, and they get their place back when they return within 90 seconds. Tried with real pages, also with a page that was closed and opened again.

## 9. Building it

Each step ends with the tests, pictures and a short report. Nothing is released before step 2 is finished, and until then the ordinary 5v5 doesn't change.

| Step | What | Finished when |
|---|---|---|
| **1. Numbers** | Bekal, towers, orders and the bot Commander in the rules. No pictures | The table in section 7 is met |
| **2. Play with bots** | Choosing your place, the Commander's screen, towers, ship and lookout, sounds, hints, the card at the end. Computer and phone | A whole match can be played as Nakhoda, as Panglima and as a hero, on every screen shape in the 5v5 plan |
| **3. Play with friends** | Rooms of 12, both places, dropping out and coming back | Twelve windows finish one match with the same result, at 150 ms and 2% lost |
| **4. Polish** | Sang Murai's lines, balance again, real phones | The owner says so |

Steps 2 and 3 are each a release, marked Beta.

### For whoever builds it

- New files: `src/moba-command.js` (rules, no Phaser), `src/moba-command-bot.js`, `src/moba-ui-command.js` (the screen), `src/scenes/MobaCommand.js` (towers, ship, lookout), `src/moba-art-command.js`. Numbers go in `src/moba-data.js` under `command`.
- State: `m.leaders[team]` (bekal, strike, what is sent, bot or person) and `m.posts`, 18 building places, nine a team. Both are empty in a match without Commanders, which then runs exactly as in v3.63.2. Orders are plain data (`{ do: 'build', place, kind }`), checked by the rules, so a guest can never cheat and a bot uses the same door as a person.
- Same seed, same match: no `Math.random` in the rules.
- Heroes stay ten. The Commander is not in `m.heroes`: much code counts on ten there.
- `m.towers` keeps its 14, in the same order, because packets and winning on time read it. Built towers live beside it and join the search for targets.
- `moveCamera` in `src/scenes/Moba.js` follows a hero. The Commander needs it free, held inside the map.
- `tools/sim-moba.mjs` prints the lines of section 7. `MOBA_COMMAND=off` plays without Commanders, `MOBA_LEADERS=hard,easy` (or `hard,none`) lets two kinds of Commander meet with the same heroes, `MOBA_TRY` tries other numbers.
- `node tools/test-moba-command.mjs` checks the rules of the Commanders.
- At most 72 soldiers alive still holds, with help included.
- At phone size, slowed four times, a frame in the busiest fight may cost at most 10% more than v3.63.2.

## 10. Three choices for the owner

The plan uses the first answer to each. Any of them can change before step 1.

1. **Send help:** yes, so the two Commanders really play against each other. *Or* only defend.
2. **The Panglima:** Panglima Jelutong, new. *Or* a character from the story.
3. **Commanders in every match:** yes, played by a bot when nobody takes the place. *Or* a switch, so the ordinary 5v5 stays available without them.
