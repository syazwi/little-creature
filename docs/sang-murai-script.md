# Sang Murai: the commentator's script

The commentator for Lima Pendekar 5v5. Sang Murai speaks Malay, and the English words show on screen.

**Status:** in the game since v3.60.0, with lines for the Commanders since v3.66.0, for the armour of the Tiang Seri since v3.78.0, for runs of knockouts since v3.80.0, for the call home since v3.81.0 and for a strike that finishes a hero since v3.88.0. He chirps like a bird, and his words show on screen. No voice is recorded yet.

- To record the voice, read sections 1 to 3.
- To build it into the game, also read section 4.

The Malay is standard Malay. Change any line that sounds better in Brunei Malay, and change the English to match. The game keeps its own copy of the words in `src/moba-murai.js`, so change both: `node tools/test-moba.mjs` says so when they differ.

---

## 1. Who Sang Murai is

Sang Murai is a small magpie-robin who watches every match from the bamboo above the gelanggang. In Malay a chatterbox talks "macam murai dicabut ekor", and this bird is proud of it.

**How the voice sounds**

- Quick, bright and a little cheeky, like a friend at a village football match.
- Excited, never angry. Loud moments are joyful, and quiet moments are warm.
- Sang Murai teases the moment, never the player. When you lose, Sang Murai is on your side.
- Clear words. Many players are children.

**What Sang Murai never says**

- That anyone is dead or killed. Heroes are knocked out: *rebah*, *tumbang* or *terduduk*.
- Insults, or jokes about a hero's looks. Awang Semaun, Badang and silat are always spoken of with respect.
- Anything about religion, real countries or real politics.

---

## 2. The script

**★ = record these first.** With only the starred lines, every big moment already has a voice. The rest are extra versions, so that the lines don't get boring.

"Us" and "kita" always mean the player's own team.

### Start of the match

| Clip | When | Sang Murai says | English on screen | How to say it |
|---|---|---|---|---|
| `start_1` ★ | The match begins | Selamat datang ke Gelanggang Rimba! Lima lawan lima! | Welcome to Gelanggang Rimba! Five against five! | Big welcome, arms open |
| `start_2` | Another version | Penonton sudah duduk, pendekar sudah siap. Mula! | The crowd is seated, the pendekar are ready. Begin! | Build up, then shout "Mula!" |
| `start_3` | Another version | Burung murai di atas dahan, lima pendekar turun berlawan! | A magpie-robin up on the bough, five pendekar come to fight now! | Like a pantun, with rhythm |

### Your hero, just after the welcome

Only the hero you chose is called.

| Clip | Hero | Sang Murai says | English on screen | How to say it |
|---|---|---|---|---|
| `hero_badang` | Badang | Badang! Kuatnya bukan main! | Badang! What strength! | Deep and impressed |
| `hero_belalang` | Sang Belalang | Sang Belalang! Tajam sungguh matanya! | Sang Belalang! Such sharp eyes! | Quick and light |
| `hero_lampai` | Nek Lampai | Nek Lampai! Jangan cuba-cuba usik! | Nek Lampai! Don't you dare tease her! | Playful warning |
| `hero_semaun` | Awang Semaun | Awang Semaun! Gagah lagi pantas! | Awang Semaun! Brave and swift! | Proud and respectful |
| `hero_pelita` | Pelita | Pelita! Kecil-kecil, cahayanya terang! | Pelita! So small, and shining so bright! | Sweet and warm |
| `hero_kancil` | Sang Kancil | Sang Kancil! Bijak sungguh, jangan leka! | Sang Kancil! So clever. Don't look away! | Sly, with a smile |
| `hero_kesuma` | Kesuma | Kesuma! Lihat langkah silatnya! | Kesuma! Watch that silat footwork! | Proud and respectful |
| `hero_bualang` | Sang Bualang | Sang Bualang! Angin pun ikut katanya! | Sang Bualang! Even the wind obeys! | Airy, in wonder |
| `hero_tuah` | Hang Tuah | Hang Tuah! Penjaga gunung sudah turun! | Hang Tuah! The guardian has come down from the mountain! | Deep respect |
| `hero_taruna` | Kebo Taruna | Laksamana Kebo Taruna! Ombak pun memberi laluan! | Admiral Kebo Taruna! Even the waves make way! | Grand, like a herald |
| `hero_damit` | Pak Damit | Pak Damit! Tutup telinga, meriam berbunyi! | Pak Damit! Cover your ears, here comes the cannon! | Loud and laughing |
| `hero_santubong` | Puteri Santubong | Puteri Santubong! Halus benangnya, kukuh ikatannya! | Puteri Santubong! Such fine thread, such strong knots! | Gentle, in admiration |
| `hero_sejinjang` | Puteri Sejinjang | Puteri Sejinjang! Antannya lebih berat daripada amarah! | Puteri Sejinjang! Her pestle weighs more than her temper! | Hearty, with a chuckle |
| `hero_ledang` | Puteri Gunung Ledang | Puteri Gunung Ledang! Kabus gunung pun turun bersamanya! | Puteri Gunung Ledang! The mountain mist comes down with her! | Hushed, in wonder |
| `hero_naga` | Naga Kecil | Naga Kecil! Tasik di belakang, ombak di depan! | Naga Kecil! The lake behind, the waves in front! | Bright and splashing |
| `hero_tanggang` | Si Tanggang | Si Tanggang! Hatinya sudah lembut, tangannya masih batu! | Si Tanggang! His heart is soft now, his fists are still stone! | Warm, with respect |
| `hero_bongsu` | Puteri Bongsu | Puteri Bongsu! Dengar, laut pun menyanyi! | Puteri Bongsu! Listen, the sea is singing! | Gentle, almost singing |
| `hero_maya` | Maya | Maya! Kalau dengar dia ketawa, lari! | Maya! If you hear her laugh, run! | Whispered, then quick |
| `hero_sekawan` | Kudin, Leman and Sani | Kudin, Leman dan Sani! Tiga sekawan, satu hati! | Kudin, Leman and Sani! Three friends, one heart! | Merry, like a cheer |
| `hero_kelam` | Si Kelam | Si Kelam! Jaga-jaga, simpan pelita kamu! | Si Kelam! Careful, hide your lanterns! | Low and playful |
| `hero_wira` | Your own hero | Wira kampung kita! Tunjukkan gayamu! | The hero of our village! Show us your style! | Warm and proud |

### The Commanders

A Commander hears their own greeting instead of a hero's. *Everyone in the team* means the five heroes and the Commander.

| Clip | When | Sang Murai says | English on screen | How to say it |
|---|---|---|---|---|
| `chief_nakhoda` ★ | You command the River, just after the welcome | Nakhoda sudah di haluan! Meriam pun sedia! | The Nakhoda is at the bow! The guns are ready! | Proud and respectful |
| `chief_panglima` ★ | You command the Rimba, just after the welcome | Panglima sudah di atas pokok! Dari sana semuanya nampak! | The Panglima is up in the tree! You can see it all from there! | Proud and respectful |
| `built_1` ★ | Your team's first built tower. Everyone in the team | Menara baru sudah tegak! | A new tower stands! | Pleased |
| `built_2` | Another version | Wah, menara pertama! Kemas buatannya! | Wow, the first tower! Neatly built! | Impressed |
| `post_own_1` | A tower you built is broken. Only the Commander | Menara baru kita roboh! Bina semula! | Our new tower is down! Build it again! | Shocked, then brave |
| `strike_1` ★ | Your team's strike hits four laskar or more. Everyone in the team | Tepat kena sasaran! | Right on target! | Fast and loud |
| `strike_2` | Another version | Berdentum! Cantik bidikannya! | What a boom! Beautifully aimed! | Delighted |
| `meriam_1` ★ | The Nakhoda's Bedil Kapal knocks out a hero. Everyone in the River team | Meriam sudah bersuara! Lawan pun rebah! | The cannons have spoken! And down they went! | Loud and thrilled |
| `meriam_2` | Another version | Bedil Kapal! Tak sempat lari! | The ship's guns! No time to run! | Laughing |
| `durian_1` ★ | The Panglima's Hujan Durian knocks out a hero. Everyone in the Rimba team | Durian runtuh! Tepat atas kepala! | Durians from the sky! Right on the head! | Loud and laughing: *durian runtuh* also means a lucky windfall |
| `durian_2` | Another version | Buah sudah masak, lawan pun rebah! | The fruit was ripe, and down they went! | Like a rhyme, playful |
| `call_1` ★ | Your Commander calls every hero home with Titian Pelangi, once a match. Everyone in the team | Titian Pelangi terbentang! Pulang, pendekar! | The rainbow bridge is open! Come home, pendekar! | Loud and urgent |
| `call_2` | Another version | Pelangi turun dari langit! Pulang semua! | A rainbow from the sky! Everyone, come home! | Full of wonder, then urgent |
| `call_foe_1` | The enemy Commander calls their heroes home. Everyone in your team | Lawan dipanggil pulang! Hati-hati! | The enemy is called home! Be careful! | A quick warning |
| `food_1` ★ | The crowd throws Ketupat for your team. Everyone in the team | Ketupat dari penonton! Makan dulu, pendekar! | Ketupat from the crowd! Eat first, pendekar! | Pleased, like an aunt at a feast |
| `food_2` | Another version | Rezeki datang melayang! | A treat comes flying! | Delighted |
| `stolen_1` | An enemy eats your team's Ketupat. Everyone in the team | Alamak! Ketupat kita dicuri! | Oh no! They stole our ketupat! | Shocked, and a little funny |
| `serbu_1` ★ | Your Commander sends the spirits of the night (Serbu). Everyone in the team | Semangat malam menyerbu! Lawan lari lintang-pukang! | The spirits of the night rush in! Look at the enemy run! | Loud and thrilled |
| `serbu_foe_1` | The enemy Commander sends their spirits. Everyone in your team | Awas, mereka menyerbu! Lari, pendekar! | Watch out, they rush in! Run, pendekar! | A quick warning |
| `held_1` ★ | A whole wave is stopped before it hurts a tower. Only the Commander | Satu gelombang ranap! Tiada yang lepas! | A whole wave flattened! Not one got through! | Triumphant |
| `held_2` | Another version | Kukuh sungguh! Macam akar bakau! | So strong! Like mangrove roots! | Proud |
| `saved_1` ★ | A tower that was nearly gone is safe again. Everyone in the team | Fuh, nyaris-nyaris! Menara kita selamat! | Phew, that was close! Our tower is safe! | A big sigh, then happy |
| `saved_2` | Another version | Masih tegak! Syabas, semua! | Still standing! Well done, everyone! | Warm |

### Laskar

| Clip | When | Sang Murai says | English on screen | How to say it |
|---|---|---|---|---|
| `wave_1` ★ | The first wave marches out | Laskar sudah mara! | The laskar are marching! | Like calling a parade |
| `tank_1` ★ | The first strongman appears | Laskar Perkasa di depan! Besarnya badan! | Laskar Perkasa leads the way! Look at the size of him! | Amazed |
| `tank_2` | Another version | Perkasa sudah datang! Ikut di belakangnya! | Here comes Perkasa! Walk behind him! | A helpful tip |

### Knockouts

| Clip | When | Sang Murai says | English on screen | How to say it |
|---|---|---|---|---|
| `first_1` ★ | The first knockout of the match | Rebah yang pertama! | First knockout! | Sharp and loud |
| `first_2` | Another version | Wah, sudah ada yang terduduk! | Wow, someone is sitting down already! | Surprised laugh |
| `you_ko_1` ★ | You knock out an enemy hero | Kena! Cantik sekali! | What a hit! Beautiful! | Delighted |
| `you_ko_2` | Another version | Itu baru pendekar! | Now that's a pendekar! | Proud |
| `you_ko_3` | Another version | Tepat! Terduduk terus! | Spot on! Straight to the ground! | Fast, all in one breath |
| `streak3_1` ★ | You get 3 or 4 in a row | Berturut-turut! Siapa boleh tahan? | One after another! Who can stop this? | Getting faster |
| `streak3_2` | Another version | Panas! Panas betul hari ini! | On fire! Really on fire today! | Rising each time |
| `streak5_1` ★ | You get 5 or more in a row | Luar biasa! Satu kampung bersorak! | Incredible! The whole village is cheering! | The loudest line of all |
| `run2_1` ★ | You get two within a few seconds (Rebah Dua) | Satu, dua! Kemas sungguh! | One, two! So neat! | Counting on his wing, impressed |
| `run2_2` | Another version | Dua serentak! Cantik! | Two at once! Beautiful! | Fast and bright |
| `run3_1` ★ | You or a teammate get three (Rebah Tiga) | Satu, dua, tiga! Siapa lagi? | One, two, three! Who is next? | Each number louder |
| `run4_1` ★ | You or a teammate get four (Rebah Empat) | Empat sudah rebah! Biar betul! | Four are down! Can it be true? | Cannot believe his eyes |
| `run5_1` ★ | You or a teammate get all five (Sapu Gelanggang) | Empat… lima! Gelanggang disapu bersih! | Four… five! The gelanggang is swept clean! | Hold the breath after "Empat", then the biggest shout |
| `run_foe_1` | An enemy gets three or more | Lawan sedang panas! Jangan berpecah! | The enemy is on fire! Stay together! | Worried, then giving orders |
| `ended_1` | You stop an enemy who had 3 or more in a row | Berhenti di situ! Rentetannya tamat! | Stop right there! The streak is over! | Firm, then happy |
| `mate_ko_1` | A teammate knocks out an enemy | Bagus, kawan! | Well done, friend! | Short and warm |
| `mate_down_1` | A teammate is knocked out | Kawan kita tumbang! | Our friend is down! | Worried |
| `you_down_1` ★ | You are knocked out | Aduh! Bangun, bangun! | Ouch! Up you get! | Caring, not mocking |
| `you_down_2` | Another version | Tak apa, rehat sekejap! | That's all right, take a breather! | Gentle |
| `you_down_3` | Another version | Tarik nafas. Kita cuba lagi! | Deep breath. We try again! | Calm, then brave |
| `back_1` | You come back into the match | Bangun semula! Ayuh! | Up again! Come on! | Full of energy |

### Towers

| Clip | When | Sang Murai says | English on screen | How to say it |
|---|---|---|---|---|
| `tower_foe_1` ★ | An enemy tower falls | Menara lawan runtuh! | The enemy tower is down! | Triumphant |
| `tower_foe_2` | Another version | Dengar bunyinya? Satu menara ranap! | Hear that? One tower, flattened! | Cheeky |
| `tower_foe_3` | Another version | Bagus! Jalan sudah terbuka! | Great! The way is open! | Urging forward |
| `tower_own_1` ★ | Your team's tower falls | Alamak, menara kita tumbang! | Oh no, our tower has fallen! | Shocked |
| `tower_own_2` | Another version | Menara kita runtuh! Bertahan! | Our tower is down! Hold on! | Urgent |
| `armour_own_1` ★ | The armour of your Tiang Seri breaks | Perisai kita runtuh! Panggil orang kampung! | Our armour is down! Call the orang kampung! | Alarmed, then giving orders |
| `armour_own_2` | Another version | Alamak, perisai sudah ranap! Lindungi Tiang Seri! | Oh no, the armour is in pieces! Guard the Tiang Seri! | Shocked, then urgent |
| `armour_foe_1` ★ | The armour of the enemy Tiang Seri breaks | Perisai lawan runtuh! Serang! | The enemy armour is down! Attack! | Triumphant |
| `armour_foe_2` | Another version | Berkecai! Tiang Seri mereka terdedah! | Shattered! Their Tiang Seri is bare! | Gleeful |
| `rainbow_you_1` | You win your small game a fourth time: the Rainbow aura | Aura pelangi! Tujuh warna menyala! | The Rainbow aura! Seven colours alight! | Amazed |
| `rainbow_own_1` | A teammate gets the Rainbow aura | Kawan kita berselimut pelangi! Cantik sungguh! | Our friend wears the rainbow! How beautiful! | Happy for them |
| `rainbow_foe_1` | An enemy gets the Rainbow aura | Lawan dapat aura pelangi! Hati-hati! | An enemy has the Rainbow aura! Be careful! | A quiet warning |
| `armour_up_1` | The orang kampung have put your armour up again | Perisai naik semula! Terima kasih, orang kampung! | The armour is up again! Thank you, orang kampung! | Warm, grateful |
| `core_foe_low` | The enemy Tiang Seri is under half health | Sikit lagi! Tiang Seri lawan sudah goyah! | Almost there! The enemy Tiang Seri is shaking! | Breathless |
| `core_own_low` | Your Tiang Seri is hit | Balik! Tiang Seri kita diserang! | Come back! Our Tiang Seri is under attack! | The most urgent line |

### The gelanggang in the middle

| Clip | When | Sang Murai says | English on screen | How to say it |
|---|---|---|---|---|
| `siren_soon_1` ★ | The sea ghosts are coming | Hantu laut datang ke gelanggang! | Sea ghosts are coming to the gelanggang! | Spooky, but fun |
| `siren_soon_2` | Another version | Dengar nyanyian itu? Hantu laut sudah dekat! | Hear that singing? The sea ghosts are near! | Whisper, then louder |
| `cheer_own_1` ★ | Your team beats the sea ghosts | Dengar sorakan itu? Untuk kita! | Hear that cheer? It's for us! | Joyful |
| `cheer_foe_1` | The enemy beats them | Penonton bersorak untuk lawan! | The crowd cheers for the enemy! | A little jealous |
| `harimau_soon_1` | Harimau Bayang, the shadow tiger, is coming | Sejuknya bayang ini… Harimau Bayang sudah dekat! | Such a cold shadow… Harimau Bayang is near! | A shiver in the voice |
| `ketam_soon_1` | Raja Ketam, the crab king, is coming | Tepi, tepi! Raja Ketam mahu lalu! | Make way, make way! Raja Ketam is coming through! | Like a herald, very funny |
| `naga_soon_1` | Naga Tasik, the lake dragon, is coming | Air berkocak… Naga Tasik hampir timbul! | The water is stirring… Naga Tasik will soon rise! | Low and slow, then loud |
| `kala_soon_1` | Kala Jengking, the scorpion, is coming | Jaga-jaga sengatnya! Kala Jengking datang! | Mind that sting! Kala Jengking is coming! | Quick warning |
| `kraken_soon_1` | The Kraken, the giant octopus, is coming | Lapan lengan, satu perut lapar… Kraken hampir naik! | Eight arms and one hungry belly… The Kraken is almost up! | Counting on his wing, then worried |
| `besi_soon_1` | Iron Panglima approaches | Dengar derap besi! Panglima Besi menghampiri! | Hear those iron boots! Iron Panglima is near! | Listening for footsteps |
| `weaver_soon_1` | The Rune Weaver approaches | Aksara mula bersinar! Penenun Aksara tiba! | The runes are alight! The Rune Weaver approaches! | In awe |
| `puaka_soon_1` | Puaka Senja approaches | Jangan pandang belakang… Puaka Senja datang! | Don’t look back… Puaka Senja is coming! | A frightened whisper |
| `boon_own_1` | Your team beats one of these eight | Hebat! Kuasanya milik kita! | Splendid! Its power is ours! | Proud |
| `boon_foe_1` | The enemy beats one of them | Alamak, kuasanya jatuh ke tangan lawan! | Oh no, the enemy has its power now! | Worried |
| `gergasi_soon_1` ★ | The Gergasi is about to appear | Tanah bergegar… Gergasi hampir tiba! | The ground is shaking… the Gergasi is near! | Low and slow, then loud |
| `gergasi_wake_1` ★ | Someone hits the sleeping Gergasi | Gergasi sudah bangun! | The Gergasi is awake! | Alarm |
| `gergasi_wake_2` | Another version | Siapa yang kejutkan Gergasi? | Who woke the Gergasi? | Scolding, but funny |
| `gergasi_own_1` ★ | Your team beats the Gergasi | Gergasi berpihak kepada kita! | The Gergasi is on our side! | Amazed and happy |
| `gergasi_foe_1` ★ | The enemy team beats it | Jaga-jaga! Gergasi ikut pihak lawan! | Look out! The Gergasi is with the enemy! | Warning |

### Day and night

| Clip | When | Sang Murai says | English on screen | How to say it |
|---|---|---|---|---|
| `night_soon_1` | Ten seconds before nightfall | Malam hampir tiba… Jangan merayau di tempat lawan! | Night is coming… Don't wander into the enemy's side! | Quiet, like a warning to children |
| `night_soon_2` | Another version | Pasang pelita! Hari sudah hendak malam. | Light the lamps! It will be dark soon. | Homely and calm |
| `night_1` | Night falls and the spirits come out | Malam sudah tiba! Penjaga malam keluar! | Night has come! The night guards are out! | A shiver in the voice |
| `night_2` | Another version | Dengar nyanyian dari sungai itu? | Hear that singing from the river? | Whisper |
| `day_1` | The sun comes up and the spirits are gone | Matahari naik! Selamat pagi, pendekar! | Sunrise! Good morning, pendekar! | Bright and awake |
| `day_2` | Another version | Kukuruyuk! Eh, itu suara ayam, bukan saya. | Cock-a-doodle-doo! Oh, that was the rooster, not me. | Very funny |

### Late in the match

| Clip | When | Sang Murai says | English on screen | How to say it |
|---|---|---|---|---|
| `dusk_1` ★ | 7:00, last dusk | Senja akhir! Sekarang atau tidak sama sekali! | Last dusk! It's now or never! | Dramatic |
| `malam_1` | 12:00, the last night (v3.102) | Malam terakhir! Perisai yang pecah tak berganti lagi! | The last night! Broken armour stays broken! | Quick and tense |

### When it goes quiet

Only when nothing has happened for a while.

| Clip | Sang Murai says | English on screen | How to say it |
|---|---|---|---|
| `quiet_1` | Senyap saja. Semua orang tidur? | So quiet. Is everyone asleep? | Bored, then giggling |
| `quiet_2` | Manik sudah banyak? Jangan lupa ke kedai! | Plenty of manik? Don't forget the shop! | A friendly reminder |
| `quiet_3` | Cantik juga hutan ini waktu senja. | The forest is lovely at dusk. | Dreamy |
| `quiet_4` | Bekal sudah banyak? Bina satu lagi! | Plenty of bekal? Build one more! | A friendly reminder, only for a Commander |

### The end

When the match is decided, the camera goes to the main tower, and it bursts two to three seconds later. That is why its line is two clips: the shout has to land exactly on the crash. Keep `core_crack` under 2 seconds.

| Clip | When | Sang Murai says | English on screen | How to say it |
|---|---|---|---|---|
| `core_crack` ★ | The camera sets off for the Tiang Seri | Tiang Seri sudah retak… | The Tiang Seri is cracking… | Slow, holding your breath |
| `core_fall` ★ | It bursts | RUNTUH! | DOWN IT COMES! | One huge shout |
| `win_1` ★ | You win | Menang! Lima pendekar, satu hati! | Victory! Five pendekar, one heart! | Pure joy |
| `win_2` | Another version | Syabas, pendekar! Gelanggang ini milik kita! | Well done, pendekar! The gelanggang is ours! | Proud |
| `lose_1` ★ | You lose | Tak apa. Pendekar sejati bangun semula. | Never mind. A true pendekar gets back up. | Kind and sure |
| `lose_2` | Another version | Hampir saja! Lain kali giliran kita! | So close! Next time it's our turn! | Hopeful |

---

## 3. How to record

1. Use a phone in a small, quiet room with soft things in it, like a bedroom. Turn off the fan and the air conditioner.
2. Hold the phone about 20 cm from your mouth and a little to the side, so that your breath doesn't blow into it.
3. Record the starred lines first. Say each line **three times**, each a little differently, with two seconds of silence in between.
4. Keep a line under 3 seconds. `start_3` may take 4.
5. For shouts, step back instead of speaking softer.
6. Use one person for the whole script, with no music and no echo effect.
7. One long recording for each part is fine. The best takes are cut out and named afterwards.
8. Send the original file (M4A or WAV). Chat apps squeeze voice messages, so send it as a **file**, not as a voice message.

The person speaking must agree that their voice will be in a public game. If they are a child, a parent must agree too.

---

## 4. For the builder

Each line plays as short bird chatter made in code: one chirp for each syllable. The words show on screen in both languages. What is still to do is under "Sound files".

| Where | What |
|---|---|
| `src/moba-murai.js` | The words, and when each line is said |
| `src/moba-ui-murai.js` | The bird, his perch and his speech bubble |
| `src/moba-sound.js` | The chirps: `LC.MobaSound.talk` |

### When Sang Murai speaks

- One line at a time, never two over each other. Before news about you there is about 1 second of silence, before towers and the Gergasi 2 seconds, before other news 4 seconds, and before small talk about teammates 8 seconds. In a match between bots he speaks about 3 times a minute.
- If two things happen together, say the more important one and drop the other. The order: the end of the match, `core_own_low` and `call_*`, you being knocked out and your own armour breaking, your own knockouts and the enemy armour breaking, the Gergasi, towers, everything else.
- These may cut off a line that is playing: `core_own_low`, `call_*`, `core_crack` and the lines after it. News about you may cut off small news after 1 second, and a run of knockouts anything that is not more important after 0.6 seconds.
- A line that has waited too long is old news and is dropped: after 3.5 seconds for you, the towers and the Gergasi, and after 2 seconds for the rest. The first built tower may wait 14 seconds and a wave 6, because they come while he is still greeting.
- Don't use the same version twice in a row.
- `mate_ko_1` and `mate_down_1`: at most once a minute, and only when nothing else is waiting.
- A quiet line only after 40 seconds without any other line, at most twice a match, and never while you are fighting.
- Sang Murai must never give away a hidden enemy.

### What starts each line

| Clips | Event in the match |
|---|---|
| `start_*`, then `hero_*` or `chief_*` | `start` |
| `built_*` | `order` with `do` `build`, by your team: once a match |
| `post_own_1` | `post`, by your team, for a Commander: at most every 45 seconds |
| `strike_*` | No event. Your strike has landed with four laskar or more in its circles: at most every 90 seconds |
| `meriam_*`, `durian_*` | `ko` of an enemy hero with `what` `bedil`, by your Commander's side: at most every 15 seconds. The first knockout of the match and a run of knockouts come before it |
| `call_*`, `call_foe_1` | `order` with `do` `call`, by team: once a match for each side |
| `held_*` | No event. Four laskar or more were in one lane on your half, all are gone, and no tower in that lane lost health. For a Commander, at most every 90 seconds |
| `saved_*` | No event. A tower, but not the Tiang Seri, was hit with under a quarter of its health left, and then nothing hit it for 5 seconds: at most once a minute |
| `wave_1` / `tank_*` | `wave`, without / with `tank`. The game sends each of them once a match |
| `first_*` | `ko` with `first` |
| `you_ko_*`, `streak3_*`, `streak5_1`, `ended_1` | `ko` where `by` is you. Then look at `streak` (3 or 4, 5 or more) and `ended` |
| `run2_*`, `run3_1`, `run4_1`, `run5_1` | `ko` with `run`, a list of who fell: by you, or from three on by a teammate. This comes before the lines above |
| `run_foe_1` | `ko` with a `run` of three or more, by an enemy |
| `mate_ko_1`, `mate_down_1`, `you_down_*` | `ko`, by who did it and who fell |
| `back_1` | `back`, for you |
| `tower_foe_*`, `tower_own_*` | `tower`, by `team`. Not for the `core` tier |
| `armour_own_*`, `armour_foe_*` | `armour` with `on` false, by `team` |
| `armour_up_1` | `armour` with `on` true, by your team |
| `rainbow_*` | `rose` with `won` and the fourth win: you, your team, the enemy (at most once in 30 s) |
| `core_foe_low` | No event. The enemy Tiang Seri is under half health: once a match |
| `core_own_low` | No event. Your Tiang Seri or its armour is hit: at most every 40 seconds |
| `siren_soon_*`, `harimau_soon_1`, `ketam_soon_1`, `naga_soon_1`, `kala_soon_1`, `kraken_soon_1`, `besi_soon_1`, `weaver_soon_1`, `puaka_soon_1`, `gergasi_soon_1` | `soon`, by `kind` |
| `cheer_*` | `cleared` with `kind` `siren`, by `team` |
| `boon_*` | `cleared` with any other boss of the upper ring, by `team` |
| `gergasi_wake_*` | `wake` with `kind` `gergasi`: at most once a minute |
| `gergasi_own_1`, `gergasi_foe_1` | `giant`, by `team` |
| `night_soon_*`, `night_*`, `day_*` | `sky`, with `is` `soon`, `night` or `day`. The third night falls together with the last dusk, and then only `dusk_1` is said |
| `dusk_1` | `dusk` |
| `malam_1` | `dusk` with `last`, at 12:00 |
| `core_crack`, `core_fall` | The finale in `src/scenes/MobaFall.js`: when it starts, and when the tower bursts |
| `win_*`, `lose_*` | `end`, by `winner`. After the crash, with the result |

Everything comes from the match as it is shown, so guests in a room hear the same moments as the host, each from their own side. No new packets are needed, and the rooms' `VERSION` stays as it is.

### On screen

- Sang Murai sits on a piece of bamboo beside the score, with a speech bubble under him. While the Tiang Seri falls he is in the dark band at the bottom.
- A long line is shown in parts, one after the other. The `|` in `src/moba-murai.js` marks where it is split. At the end of a match the whole line shows at once.
- The news box keeps its facts, such as who knocked out whom and which lane the Gergasi takes. It is only left out when Sang Murai has just said the very same thing.
- The menu has its own switch, **Commentator: On / Words only / Off**.

### The people in the stands (v3.114)

They are not Sang Murai, and have bubbles of their own over the stands, with a border in the colour of their side. The lines are in `WORDS` in `src/moba-ui-crowd.js`. `{n}` is the name of the hero.

| When | Malay | English |
|---|---|---|
| They call | {n}, mari dekat! Saya tolong awak! | {n}, come closer! I'll help you! |
| | {n}! Ke sini! Ada ketupat untuk awak! | {n}! Over here! I have ketupat for you! |
| | Awak luka, {n}! Mari dekat, makan dulu! | You're hurt, {n}! Come closer and eat! |
| | {n}, singgah sekejap! Nenek sudah masak! | {n}, stop here a moment! Grandma has cooked! |
| Once more | {n}! Sini, sini! | {n}! Here, here! |
| | Cepat, {n}! | Quick, {n}! |
| They throw | Nah, {n}! Tangkap! | Here, {n}! Catch! |
| | Makan kenyang-kenyang, {n}! | Eat up, {n}! |
| Too late | Tak apa, {n}. Lain kali! | Never mind, {n}. Next time! |
| Nobody hurt | Hebat, {n}! Teruskan! | Great, {n}! Keep going! |
| | Kami sokong awak, {n}! | We're with you, {n}! |
| | Tunjukkan silat awak, {n}! | Show us your silat, {n}! |

- The first call of a match is always the first line, the owner's own words. After that they take turns.
- They have a voice of their own, the same syllables as Sang Murai's chatter but as low as a person's. The switch for Sang Murai turns it off as well.

### Sound files

Not built yet. When there are recordings:

- Name each file after its clip, such as `win_1.m4a`. If a file is missing, play the bird chatter instead, so that recordings can be added a few at a time.
- Make all clips equally loud. Lower the music and the fighting a little while Sang Murai speaks.
- Mono, about 48 kbps. The whole script comes to less than 1 MB.
- The game also runs as one HTML file and offline, so the clips must be packed into the build like the pictures are.
