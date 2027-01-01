/* Lima Pendekar: Sang Murai, the magpie-robin above the gelanggang who tells what happens. The lines, and the rules for
 * when each one is said. No Phaser and no sound here: how he looks and chirps is in moba-ui-murai.js and moba-sound.js.
 * The words are those of docs/sang-murai-script.md, and tools/test-moba.mjs checks that they stay the same. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, M = LC.MobaMap;
  // [what he says, the English under it, mood]. | parts a line into pieces that are shown one after the other.
  // mood: shout, glad, low (worried) or soft
  var LINES = {
    start_1: ['Selamat datang ke Gelanggang Rimba!|Lima lawan lima!', 'Welcome to Gelanggang Rimba!|Five against five!', 'shout'],
    start_2: ['Penonton sudah duduk, pendekar sudah siap.|Mula!', 'The crowd is seated, the pendekar are ready.|Begin!', 'glad'],
    start_3: ['Burung murai di atas dahan,|lima pendekar turun berlawan!', 'A magpie-robin up on the bough,|five pendekar come to fight now!', 'glad'],
    hero_badang: ['Badang!|Kuatnya bukan main!', 'Badang!|What strength!', 'glad'],
    hero_belalang: ['Sang Belalang!|Tajam sungguh matanya!', 'Sang Belalang!|Such sharp eyes!', 'glad'],
    hero_lampai: ['Nek Lampai!|Jangan cuba-cuba usik!', 'Nek Lampai!|Don\'t you dare tease her!', 'glad'],
    hero_semaun: ['Awang Semaun!|Gagah lagi pantas!', 'Awang Semaun!|Brave and swift!', 'glad'],
    hero_pelita: ['Pelita!|Kecil-kecil, cahayanya terang!', 'Pelita!|So small, and shining so bright!', 'glad'],
    hero_kancil: ['Sang Kancil!|Bijak sungguh, jangan leka!', 'Sang Kancil!|So clever. Don\'t look away!', 'glad'],
    hero_kesuma: ['Kesuma!|Lihat langkah silatnya!', 'Kesuma!|Watch that silat footwork!', 'glad'],
    hero_bualang: ['Sang Bualang!|Angin pun ikut katanya!', 'Sang Bualang!|Even the wind obeys!', 'glad'],
    hero_bongsu: ['Puteri Bongsu!|Dengar, laut pun menyanyi!', 'Puteri Bongsu!|Listen, the sea is singing!', 'glad'],
    hero_maya: ['Maya!|Kalau dengar dia ketawa, lari!', 'Maya!|If you hear her laugh, run!', 'glad'],
    hero_sekawan: ['Kudin, Leman dan Sani!|Tiga sekawan, satu hati!', 'Kudin, Leman and Sani!|Three friends, one heart!', 'glad'],
    hero_kelam: ['Si Kelam!|Jaga-jaga, simpan pelita kamu!', 'Si Kelam!|Careful, hide your lanterns!', 'glad'],
    hero_sejinjang: ['Puteri Sejinjang!|Antannya lebih berat daripada amarah!', 'Puteri Sejinjang!|Her pestle weighs more than her temper!', 'glad'],
    hero_ledang: ['Puteri Gunung Ledang!|Kabus gunung pun turun bersamanya!', 'Puteri Gunung Ledang!|The mountain mist comes down with her!', 'glad'],
    hero_naga: ['Naga Kecil!|Tasik di belakang, ombak di depan!', 'Naga Kecil!|The lake behind, the waves in front!', 'glad'],
    hero_tanggang: ['Si Tanggang!|Hatinya sudah lembut, tangannya masih batu!', 'Si Tanggang!|His heart is soft now, his fists are still stone!', 'glad'],
    hero_tuah: ['Hang Tuah!|Penjaga gunung sudah turun!', 'Hang Tuah!|The guardian has come down from the mountain!', 'glad'],
    hero_taruna: ['Laksamana Kebo Taruna!|Ombak pun memberi laluan!', 'Admiral Kebo Taruna!|Even the waves make way!', 'glad'],
    hero_damit: ['Pak Damit!|Tutup telinga, meriam berbunyi!', 'Pak Damit!|Cover your ears, here comes the cannon!', 'glad'],
    hero_santubong: ['Puteri Santubong!|Halus benangnya, kukuh ikatannya!', 'Puteri Santubong!|Such fine thread, such strong knots!', 'glad'],
    hero_wira: ['Wira kampung kita!|Tunjukkan gayamu!', 'The hero of our village!|Show us your style!', 'glad'],   // your own hero
    chief_nakhoda: ['Nakhoda sudah di haluan!|Meriam pun sedia!', 'The Nakhoda is at the bow!|The guns are ready!', 'glad'],
    chief_panglima: ['Panglima sudah di atas pokok!|Dari sana semuanya nampak!', 'The Panglima is up in the tree!|You can see it all from there!', 'glad'],
    built_1: ['Menara baru sudah tegak!', 'A new tower stands!', 'glad'],
    built_2: ['Wah, menara pertama!|Kemas buatannya!', 'Wow, the first tower!|Neatly built!', 'glad'],
    post_own_1: ['Menara baru kita roboh!|Bina semula!', 'Our new tower is down!|Build it again!', 'low'],
    strike_1: ['Tepat kena sasaran!', 'Right on target!', 'shout'],
    strike_2: ['Berdentum!|Cantik bidikannya!', 'What a boom!|Beautifully aimed!', 'shout'],
    meriam_1: ['Meriam sudah bersuara!|Lawan pun rebah!', 'The cannons have spoken!|And down they went!', 'shout'],
    meriam_2: ['Bedil Kapal!|Tak sempat lari!', 'The ship\'s guns!|No time to run!', 'glad'],
    durian_1: ['Durian runtuh!|Tepat atas kepala!', 'Durians from the sky!|Right on the head!', 'shout'],
    durian_2: ['Buah sudah masak,|lawan pun rebah!', 'The fruit was ripe,|and down they went!', 'glad'],
    call_1: ['Titian Pelangi terbentang!|Pulang, pendekar!', 'The rainbow bridge is open!|Come home, pendekar!', 'shout'],
    call_2: ['Pelangi turun dari langit!|Pulang semua!', 'A rainbow from the sky!|Everyone, come home!', 'shout'],
    call_foe_1: ['Lawan dipanggil pulang!|Hati-hati!', 'The enemy is called home!|Be careful!', 'shout'],
    food_1: ['Ketupat dari penonton!|Makan dulu, pendekar!', 'Ketupat from the crowd!|Eat first, pendekar!', 'glad'],
    food_2: ['Rezeki datang melayang!', 'A treat comes flying!', 'glad'],
    stolen_1: ['Alamak!|Ketupat kita dicuri!', 'Oh no!|They stole our ketupat!', 'low'],
    serbu_1: ['Semangat malam menyerbu!|Lawan lari lintang-pukang!', 'The spirits of the night rush in!|Look at the enemy run!', 'shout'],
    serbu_foe_1: ['Awas, mereka menyerbu!|Lari, pendekar!', 'Watch out, they rush in!|Run, pendekar!', 'shout'],
    held_1: ['Satu gelombang ranap!|Tiada yang lepas!', 'A whole wave flattened!|Not one got through!', 'glad'],
    held_2: ['Kukuh sungguh!|Macam akar bakau!', 'So strong!|Like mangrove roots!', 'glad'],
    saved_1: ['Fuh, nyaris-nyaris!|Menara kita selamat!', 'Phew, that was close!|Our tower is safe!', 'glad'],
    saved_2: ['Masih tegak!|Syabas, semua!', 'Still standing!|Well done, everyone!', 'glad'],
    wave_1: ['Laskar sudah mara!', 'The laskar are marching!', 'glad'],
    tank_1: ['Laskar Perkasa di depan!|Besarnya badan!', 'Laskar Perkasa leads the way!|Look at the size of him!', 'glad'],
    tank_2: ['Perkasa sudah datang!|Ikut di belakangnya!', 'Here comes Perkasa!|Walk behind him!', 'glad'],
    first_1: ['Rebah yang pertama!', 'First knockout!', 'shout'],
    first_2: ['Wah, sudah ada yang terduduk!', 'Wow, someone is sitting down already!', 'glad'],
    you_ko_1: ['Kena!|Cantik sekali!', 'What a hit!|Beautiful!', 'shout'],
    you_ko_2: ['Itu baru pendekar!', 'Now that\'s a pendekar!', 'glad'],
    you_ko_3: ['Tepat!|Terduduk terus!', 'Spot on!|Straight to the ground!', 'shout'],
    streak3_1: ['Berturut-turut!|Siapa boleh tahan?', 'One after another!|Who can stop this?', 'shout'],
    streak3_2: ['Panas!|Panas betul hari ini!', 'On fire!|Really on fire today!', 'shout'],
    streak5_1: ['Luar biasa!|Satu kampung bersorak!', 'Incredible!|The whole village is cheering!', 'shout'],
    run2_1: ['Satu, dua!|Kemas sungguh!', 'One, two!|So neat!', 'glad'],
    run2_2: ['Dua serentak!|Cantik!', 'Two at once!|Beautiful!', 'shout'],
    run3_1: ['Satu, dua, tiga!|Siapa lagi?', 'One, two, three!|Who is next?', 'shout'],
    run4_1: ['Empat sudah rebah!|Biar betul!', 'Four are down!|Can it be true?', 'shout'],
    run5_1: ['Empat… lima!|Gelanggang disapu bersih!', 'Four… five!|The gelanggang is swept clean!', 'shout'],
    run_foe_1: ['Lawan sedang panas!|Jangan berpecah!', 'The enemy is on fire!|Stay together!', 'low'],
    ended_1: ['Berhenti di situ!|Rentetannya tamat!', 'Stop right there!|The streak is over!', 'glad'],
    mate_ko_1: ['Bagus, kawan!', 'Well done, friend!', 'soft'],
    mate_down_1: ['Kawan kita tumbang!', 'Our friend is down!', 'low'],
    you_down_1: ['Aduh!|Bangun, bangun!', 'Ouch!|Up you get!', 'low'],
    you_down_2: ['Tak apa, rehat sekejap!', 'That\'s all right, take a breather!', 'soft'],
    you_down_3: ['Tarik nafas.|Kita cuba lagi!', 'Deep breath.|We try again!', 'soft'],
    back_1: ['Bangun semula!|Ayuh!', 'Up again!|Come on!', 'glad'],
    tower_foe_1: ['Menara lawan runtuh!', 'The enemy tower is down!', 'shout'],
    tower_foe_2: ['Dengar bunyinya?|Satu menara ranap!', 'Hear that?|One tower, flattened!', 'glad'],
    tower_foe_3: ['Bagus!|Jalan sudah terbuka!', 'Great!|The way is open!', 'glad'],
    tower_own_1: ['Alamak, menara kita tumbang!', 'Oh no, our tower has fallen!', 'low'],
    tower_own_2: ['Menara kita runtuh!|Bertahan!', 'Our tower is down!|Hold on!', 'low'],
    armour_own_1: ['Perisai kita runtuh!|Panggil orang kampung!', 'Our armour is down!|Call the orang kampung!', 'shout'],
    armour_own_2: ['Alamak, perisai sudah ranap!|Lindungi Tiang Seri!', 'Oh no, the armour is in pieces!|Guard the Tiang Seri!', 'shout'],
    armour_foe_1: ['Perisai lawan runtuh!|Serang!', 'The enemy armour is down!|Attack!', 'shout'],
    armour_foe_2: ['Berkecai!|Tiang Seri mereka terdedah!', 'Shattered!|Their Tiang Seri is bare!', 'glad'],
    rainbow_you_1: ['Aura pelangi!|Tujuh warna menyala!', 'The Rainbow aura!|Seven colours alight!', 'shout'],
    rainbow_own_1: ['Kawan kita berselimut pelangi!|Cantik sungguh!', 'Our friend wears the rainbow!|How beautiful!', 'glad'],
    rainbow_foe_1: ['Lawan dapat aura pelangi!|Hati-hati!', 'An enemy has the Rainbow aura!|Be careful!', 'low'],
    armour_up_1: ['Perisai naik semula!|Terima kasih, orang kampung!', 'The armour is up again!|Thank you, orang kampung!', 'glad'],
    core_foe_low: ['Sikit lagi!|Tiang Seri lawan sudah goyah!', 'Almost there!|The enemy Tiang Seri is shaking!', 'shout'],
    core_own_low: ['Balik!|Tiang Seri kita diserang!', 'Come back!|Our Tiang Seri is under attack!', 'shout'],
    siren_soon_1: ['Hantu laut datang ke gelanggang!', 'Sea ghosts are coming to the gelanggang!', 'low'],
    siren_soon_2: ['Dengar nyanyian itu?|Hantu laut sudah dekat!', 'Hear that singing?|The sea ghosts are near!', 'low'],
    cheer_own_1: ['Dengar sorakan itu?|Untuk kita!', 'Hear that cheer?|It\'s for us!', 'glad'],
    cheer_foe_1: ['Penonton bersorak untuk lawan!', 'The crowd cheers for the enemy!', 'low'],
    harimau_soon_1: ['Sejuknya bayang ini…|Harimau Bayang sudah dekat!', 'Such a cold shadow…|Harimau Bayang is near!', 'low'],
    ketam_soon_1: ['Tepi, tepi!|Raja Ketam mahu lalu!', 'Make way, make way!|Raja Ketam is coming through!', 'glad'],
    naga_soon_1: ['Air berkocak…|Naga Tasik hampir timbul!', 'The water is stirring…|Naga Tasik will soon rise!', 'low'],
    kala_soon_1: ['Jaga-jaga sengatnya!|Kala Jengking datang!', 'Mind that sting!|Kala Jengking is coming!', 'shout'],
    kraken_soon_1: ['Lapan lengan, satu perut lapar…|Kraken hampir naik!', 'Eight arms and one hungry belly…|The Kraken is almost up!', 'low'],
    besi_soon_1: ['Dengar derap besi!|Panglima Besi menghampiri!', 'Hear those iron boots!|Iron Panglima is near!', 'low'],
    weaver_soon_1: ['Aksara mula bersinar!|Penenun Aksara tiba!', 'The runes are alight!|The Rune Weaver approaches!', 'low'],
    puaka_soon_1: ['Jangan pandang belakang…|Puaka Senja datang!', 'Don’t look back…|Puaka Senja is coming!', 'low'],
    boon_own_1: ['Hebat!|Kuasanya milik kita!', 'Splendid!|Its power is ours!', 'glad'],
    boon_foe_1: ['Alamak, kuasanya jatuh ke tangan lawan!', 'Oh no, the enemy has its power now!', 'low'],
    gergasi_soon_1: ['Tanah bergegar…|Gergasi hampir tiba!', 'The ground is shaking…|the Gergasi is near!', 'low'],
    gergasi_wake_1: ['Gergasi sudah bangun!', 'The Gergasi is awake!', 'shout'],
    gergasi_wake_2: ['Siapa yang kejutkan Gergasi?', 'Who woke the Gergasi?', 'glad'],
    gergasi_own_1: ['Gergasi berpihak kepada kita!', 'The Gergasi is on our side!', 'shout'],
    gergasi_foe_1: ['Jaga-jaga!|Gergasi ikut pihak lawan!', 'Look out!|The Gergasi is with the enemy!', 'low'],
    night_soon_1: ['Malam hampir tiba…|Jangan merayau di tempat lawan!', 'Night is coming…|Don\'t wander into the enemy\'s side!', 'low'],
    night_soon_2: ['Pasang pelita!|Hari sudah hendak malam.', 'Light the lamps!|It will be dark soon.', 'soft'],
    night_1: ['Malam sudah tiba!|Penjaga malam keluar!', 'Night has come!|The night guards are out!', 'low'],
    night_2: ['Dengar nyanyian dari sungai itu?', 'Hear that singing from the river?', 'low'],
    day_1: ['Matahari naik!|Selamat pagi, pendekar!', 'Sunrise!|Good morning, pendekar!', 'glad'],
    day_2: ['Kukuruyuk!|Eh, itu suara ayam, bukan saya.', 'Cock-a-doodle-doo!|Oh, that was the rooster, not me.', 'glad'],
    dusk_1: ['Senja akhir!|Sekarang atau tidak sama sekali!', 'Last dusk!|It\'s now or never!', 'shout'],
    malam_1: ['Malam terakhir!|Perisai yang pecah tak berganti lagi!', 'The last night!|Broken armour stays broken!', 'shout'],
    quiet_1: ['Senyap saja.|Semua orang tidur?', 'So quiet.|Is everyone asleep?', 'soft'],
    quiet_2: ['Manik sudah banyak?|Jangan lupa ke kedai!', 'Plenty of manik?|Don\'t forget the shop!', 'soft'],
    quiet_3: ['Cantik juga hutan ini waktu senja.', 'The forest is lovely at dusk.', 'soft'],
    quiet_4: ['Bekal sudah banyak?|Bina satu lagi!', 'Plenty of bekal?|Build one more!', 'soft'],
    core_crack: ['Tiang Seri sudah retak…', 'The Tiang Seri is cracking…', 'low'],
    core_fall: ['RUNTUH!', 'DOWN IT COMES!', 'shout'],
    win_1: ['Menang!|Lima pendekar, satu hati!', 'Victory!|Five pendekar, one heart!', 'shout'],
    win_2: ['Syabas, pendekar!|Gelanggang ini milik kita!', 'Well done, pendekar!|The gelanggang is ours!', 'glad'],
    lose_1: ['Tak apa.|Pendekar sejati bangun semula.', 'Never mind.|A true pendekar gets back up.', 'soft'],
    lose_2: ['Hampir saja!|Lain kali giliran kita!', 'So close!|Next time it\'s our turn!', 'soft']
  };
  var GROUPS = {};   // the versions of each line
  Object.keys(LINES).forEach(function (id) { var g = id.replace(/_\d+$/, ''); (GROUPS[g] || (GROUPS[g] = [])).push(id); });

  // [how important: 0 comes first, seconds before the same again, times a match]
  var RULES = {
    core_crack: [0], core_fall: [0], win: [0], lose: [0],
    core_own_low: [1, 40], call: [1, 0, 1], call_foe: [4, 0, 1], armour_own: [2], armour_foe: [3], armour_up: [5], rainbow_you: [3], rainbow_own: [5], rainbow_foe: [5, 30], you_down: [2], first: [3, 0, 1], you_ko: [3], streak3: [3], streak5: [3], ended: [3], run2: [3], run3: [3], run4: [3], run5: [3], run_foe: [5],
    gergasi_soon: [4], gergasi_wake: [4, 60], gergasi_own: [4], gergasi_foe: [4], dusk: [4], malam: [4, 0, 1],
    tower_foe: [5], tower_own: [5], core_foe_low: [5, 0, 1], saved: [5, 60], post_own: [5, 45],
    built: [6, 0, 1], meriam: [4, 15], durian: [4, 15], strike: [6, 90], held: [6, 90], food: [6, 90, 3], stolen: [7, 90, 2], serbu: [5, 60, 3], serbu_foe: [3, 45, 4],
    start: [6], wave: [6, 0, 1], tank: [6, 0, 1], siren_soon: [6], harimau_soon: [6], ketam_soon: [6], naga_soon: [6], kala_soon: [6], kraken_soon: [6], besi_soon: [6], weaver_soon: [6], puaka_soon: [6], cheer_own: [6], cheer_foe: [6], boon_own: [6], boon_foe: [6], night_soon: [6], night: [6], day: [6], back: [6, 60],
    mate_ko: [7, 60], mate_down: [7, 60], quiet: [8, 0, 2]
  };
  var REST = [0, 0, 0.8, 0.8, 2, 2, 4, 8, 8];               // seconds of silence before a line of each importance
  var OLD = [9, 3.5, 3.5, 3.5, 3.5, 3.5, 2, 2, 2], QUIET = 40;   // a line that waited longer than this is old news
  var LOOK = 0.25, NEARLY = 0.25, SAFE = 5, MANY = 4;   // the towers and lanes: looked at this often, a tower with this much of its health is nearly lost, safe after this long, and this many laskar are a wave

  function lasts(ms, en) { return Math.max(1.25, Math.min(2.8, 0.7 + 0.046 * Math.max(ms.length, en.length))); }
  // whole: in one piece, where there is room for it (the end of a match)
  function pieces(id, whole) {
    var q = LINES[id], ms = q[0].split('|'), en = q[1].split('|');
    if (whole) { ms = [ms.join(' ')]; en = [en.join(' ')]; }
    return ms.map(function (s, i) { return { ms: s, en: en[i], last: lasts(s, en[i]) }; });
  }

  // One for each match. random: only for tests
  function Talk(random) {
    this.random = random || Math.random; this.t = 0; this.free = -99; this.line = null; this.waiting = [];
    this.lastId = {}; this.lastT = {}; this.count = {}; this.fightT = -99; this.own = null;
    this.built = false; this.lookT = 0; this.was = {}; this.close = {}; this.lanes = [0, 0, 0].map(function () { return { most: 0, hurt: false }; }); this.aimed = 0;
  }
  Talk.prototype = {
    say: function (group, more) {
      var r = RULES[group] || [6], last = this.lastT[group];
      if (r[2] && (this.count[group] || 0) >= r[2] || r[1] && last !== undefined && this.t - last < r[1]) return;
      if (this.waiting.some(function (q) { return q.group === group; })) return;
      if (r[0] === 7 && (this.waiting.length || this.line)) return;   // about others only when there is nothing else
      this.waiting.push(Object.assign({ group: group, rank: r[0], at: this.t, rest: REST[r[0]] }, more || {}));
    },
    // something happened in the match. m: the match, me: your hero, or who stands for you when you command (type 'leader')
    hear: function (e, m, me) {
      var ours = me.team, who, by, run;
      switch (e.type) {
        case 'start': this.say('start'); this.say((me.type === 'leader' ? 'chief_' : 'hero_') + (me.mix ? 'wira' : me.kind), { after: 'start', rest: 0.5 }); break;
        case 'wave': this.say(e.tank ? 'tank' : 'wave', { old: 6 }); break;
        case 'hit': if (e.target === me.id || e.from === me.id) this.fightT = this.t; break;
        case 'ko':
          who = m.heroes[e.who - 1]; by = e.by ? m.heroes[e.by - 1] : null; run = by && e.run ? e.run.length : 0;
          if (who === me) this.say('you_down');
          else if (run > 1 && by === me || run > 2 && by.team === ours) { this.waiting = this.waiting.filter(function (q) { return !/^(you_ko|streak|run|mate_ko)/.test(q.group); }); this.say('run' + Math.min(5, run), by === me ? null : { rank: 5, rest: REST[3] }); }   // the smaller news before it is old
          else if (run > 2) this.say('run_foe');
          else if (e.what === D.command.strike.id && who.team !== ours && !e.first) this.say(who.team ? 'meriam' : 'durian', me.type === 'leader' || by === me ? { rank: 3, rest: REST[3] } : null);   // your Commander's strike finished it
          else if (by === me) this.say(e.first ? 'first' : e.streak >= 5 ? 'streak5' : e.streak >= 3 ? 'streak3' : e.ended ? 'ended' : 'you_ko');
          else if (e.first) this.say('first');
          else if (who.team === ours) this.say('mate_down');
          else if (by) this.say('mate_ko');
          break;
        case 'back': if (e.who === me.id) this.say('back'); break;
        case 'tower': if (e.tier !== 'core') this.say(e.team === ours ? 'tower_own' : 'tower_foe'); break;
        case 'armour': if (!e.on) this.say(e.team === ours ? 'armour_own' : 'armour_foe'); else if (e.team === ours) this.say('armour_up'); break;
        case 'rose': who = m.heroes[e.who - 1]; if (e.won && e.rises === D.rise.most && who) this.say(who === me ? 'rainbow_you' : who.team === ours ? 'rainbow_own' : 'rainbow_foe'); break;
        case 'soon': this.say(e.kind + '_soon'); break;
        case 'wake': if (e.kind === 'gergasi') this.say('gergasi_wake'); break;
        case 'cleared': if (e.court && e.kind !== 'gergasi' && e.team >= 0) this.say((e.kind === 'siren' ? 'cheer' : 'boon') + (e.team === ours ? '_own' : '_foe')); break;
        case 'giant': this.say(e.team === ours ? 'gergasi_own' : 'gergasi_foe'); break;
        case 'sky': this.say(e.is === 'soon' ? 'night_soon' : e.is); break;
        case 'dusk': this.say(e.last ? 'malam' : 'dusk'); break;
        case 'order':   // the first one is often built while he is still greeting: it can wait a little
          if (e.do === 'call') this.say(e.team === ours ? 'call' : 'call_foe');
          if (e.do !== 'build' || e.team !== ours || this.built) break;
          this.built = true;
          if (m.t < 150 && m.posts.filter(function (p) { return p.team === ours && p.hp > 0; }).length < 3) this.say('built', { old: 14 });
          break;
        case 'food': if (e.team === ours) this.say('food'); break;
        case 'eat': if (e.stolen && e.team === ours) this.say('stolen'); break;
        case 'rush': this.say(e.team === ours ? 'serbu' : 'serbu_foe'); break;
        case 'post': if (e.team === ours && me.type === 'leader') this.say('post_own'); break;
      }
    },
    // what no event tells. shop: there is something you can buy
    watch: function (m, me, shop) {
      var self = this, own = 0;
      m.towers.forEach(function (t) {
        if (t.tier !== 'core' || t.hp <= 0) return;
        if (t.team === me.team) own = t.hp + (t.armour || 0); else if (t.hp < t.max / 2) self.say('core_foe_low');
      });
      if (own && this.own !== null && own < this.own - 1) this.say('core_own_low');
      this.own = own;
      if (this.t - this.lookT >= LOOK) { this.lookT = this.t; this.guard(m, me); }
      if (!this.line && !this.waiting.length && this.t - Math.max(this.free, 0) > QUIET && this.t - this.fightT > 6 && (me.hp > 0 || me.type === 'leader')) this.say('quiet', { shop: !!shop, chief: me.type === 'leader' });
    },
    // the towers and the lanes: a strike that hits many, a tower saved at the last moment, and for a Commander a wave stopped before it hurt anything
    guard: function (m, me) {
      var self = this, lanes = this.lanes, foes = m.laskar.filter(function (l) { return l.team !== me.team && l.hp > 0; }), aimed = 0, falling = false;
      m.zones.forEach(function (z) {
        if (z.kind !== D.command.strike.id || z.team !== me.team || !(z.wait > 0)) return;
        falling = true; aimed += foes.filter(function (l) { return Math.hypot(l.x - z.x, l.y - z.y) <= z.r; }).length;
      });
      if (falling) this.aimed = aimed; else { if (this.aimed >= MANY) this.say('strike', me.type === 'leader' ? { rank: 3, rest: REST[3] } : null); this.aimed = 0; }   // it has landed
      m.towers.concat(m.posts).forEach(function (t) {
        if (t.team !== me.team || t.tier === 'core') return;
        var had = self.was[t.id], hit = had > 0 && t.hp < had - 0.5; self.was[t.id] = t.hp;
        if (hit && lanes[t.lane]) lanes[t.lane].hurt = true;
        if (t.hp <= 0) delete self.close[t.id];
        else if (hit && (t.hp < t.max * NEARLY || self.close[t.id])) self.close[t.id] = self.t;
        else if (self.close[t.id] && self.t - self.close[t.id] > SAFE) { delete self.close[t.id]; self.say('saved'); }
      });
      if (me.type !== 'leader') return;
      var now = [0, 0, 0];
      foes.forEach(function (l) {
        if ((l.x < D.w / 2) !== !me.team) return;
        for (var lane = 0, best = 0, off = 1e9; lane < 3; lane++) { var a = M.along(lane, l.x, l.y); if (a.off < off) { off = a.off; best = lane; } }
        now[best]++;
      });
      lanes.forEach(function (q, i) {
        q.most = Math.max(q.most, now[i]);
        if (now[i]) return;
        if (q.most >= MANY && !q.hurt) self.say('held');
        q.most = 0; q.hurt = false;
      });
    },
    choose: function (q) {   // a version, never the one that was used last
      var self = this, list = GROUPS[q.group] || [], pick;
      if (q.group === 'quiet') list = q.shop ? [q.chief ? 'quiet_4' : 'quiet_2'] : ['quiet_1', 'quiet_3'];
      pick = list.filter(function (id) { return id !== self.lastId[q.group]; });
      if (!pick.length) pick = list;
      return pick[Math.floor(this.random() * pick.length)];
    },
    // returns the line that begins now, or null
    tick: function (dt, whole) {
      var self = this, best = null, q, id, all;
      this.t += dt;
      if (this.line && this.t >= this.line.end) { this.free = this.line.end; this.line = null; }
      this.waiting = this.waiting.filter(function (w) {
        if (w.after) { if (self.line && self.line.group === w.after || self.waiting.some(function (o) { return o.group === w.after; })) { w.at = self.t; return true; } }
        return self.t - w.at <= (w.old || OLD[w.rank]);
      });
      this.waiting.forEach(function (w) {
        if (w.after && self.line) return;
        if (self.line ? !self.cuts(w) : self.t - self.free < w.rest) return;
        if (!best || w.rank < best.rank) best = w;
      });
      if (!best) return null;
      q = best; id = this.choose(q);
      this.waiting.splice(this.waiting.indexOf(q), 1);
      if (!q.rank) this.waiting = this.waiting.filter(function (w) { return !w.rank; });   // the match is over: nothing else matters
      if (!id) return null;
      all = pieces(id, whole);
      this.lastId[q.group] = id; this.lastT[q.group] = this.t; this.count[q.group] = (this.count[q.group] || 0) + 1;
      this.line = { id: id, group: q.group, rank: q.rank, mood: LINES[id][2], pieces: all, from: this.t, end: this.t + all.reduce(function (n, p) { return n + p.last; }, 0) };
      return this.line;
    },
    cuts: function (w) {   // may it break off what he is saying? The end and your Tiang Seri always, news about you after a second of something small
      var l = this.line;
      if (/^run\d/.test(w.group) && l.rank > 2 && !w.after && this.t - l.from > 0.6) return true;   // and the next of a run at once
      return w.rank < 2 ? w.rank < l.rank || w.group === 'core_fall' : w.rank < 4 && l.rank > 4 && this.t - l.from > 1;
    },
    piece: function () {   // the piece that is said now, as a number, or -1
      var l = this.line, t, i;
      if (!l) return -1;
      for (t = l.from, i = 0; i < l.pieces.length; i++) { t += l.pieces[i].last; if (this.t < t) return i; }
      return l.pieces.length - 1;
    }
  };
  LC.Murai = { LINES: LINES, GROUPS: GROUPS, RULES: RULES, Talk: Talk, pieces: pieces };
})(window.LC);
