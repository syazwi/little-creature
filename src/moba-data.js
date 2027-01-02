/* Lima Pendekar (the 5v5 mode of Gelanggang Rimba): numbers only. docs/gelanggang-moba.md explains them.
 * Damage is written [base, per level, share of Power], as in the plan: 70 + 10/lv + 60%. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  LC.MobaData = {
    step: 1 / 30,
    w: 1600, h: 960,
    times: { wave: 15, waveEvery: 30, income: 20, dusk: 420, last: 720, crumble: 1, group: 360, fight: 5, assist: 8, recall: 4, mark: 30, cool: 6 },   // mark: seconds the burnt pattern stays where somebody went home (the owner's wish), then it fades for `cool`
    // There is no time limit: a match ends when somebody destroys a Tiang Seri. last: the last night, which falls with the fifth one. From then on the orang kampung
    // no longer put the armour up again, and outer and inner towers crumble: every minute all blows on them get heavier by `crumble`, so that a long match comes to its end
    // Day and night: the first night falls after `first` seconds, lasts `last`, and one comes every `every`, so the third begins with the last dusk.
    // At night the spirits of each half walk their rounds (ways: for the River, turned over for the Rimba), one more every `gap` seconds.
    // see: how near an enemy hero must be. leave: how far they go from their round. edge: they keep to their own half, this far from its end.
    // crowd: no more than so many go for the same hero. up: seconds to rise. calm: the share of their speed on their round
    night: { first: 120, last: 60, every: 150, warn: 10, gap: 0.5, see: 105, leave: 150, edge: 660, crowd: 3, up: 0.9, calm: 0.42, kinds: ['mayang', 'hutan'], ways: [
      [[612, 182], [380, 186], [330, 214]], [[612, 778], [380, 774], [330, 746]], [[616, 440], [462, 452], [596, 372]], [[600, 476], [486, 478], [576, 580]], [[566, 344], [392, 344], [392, 236]],
      [[566, 616], [392, 616], [392, 724]], [[490, 176], [250, 174], [372, 226]], [[490, 784], [250, 786], [372, 734]], [[330, 370], [400, 300], [580, 280]], [[330, 590], [400, 660], [580, 680]]] },
    dusk: { hit: 6, def: 0, tough: 1.6 },   // last dusk: laskar hit harder and those who set out from then on have so much more health, towers and cores keep only this share of their defence
    // behind: extra manik a second for each tower your team is behind
    // catch: the team with less experience gets more of it, and more manik, from laskar, camps and knockouts: `part` of how far it is behind, up to `max`
    catch: { part: 2.5, max: 0.8 },
    start: 300, income: 1.6, behind: 1.2, share: 140, sharePart: 0.8, maxLaskar: 72,
    xp: [0, 80, 190, 330, 510, 730, 990, 1290, 1630, 2000],
    unlock: [1, 2, 4],                 // the level that opens Skill 1, Skill 2 and the ultimate
    ko: { finish: 200, share: 200, xp: 40, xpLevel: 14, streak: 3, streakPay: 100, back: 4, backLevel: 1.6, late: 4, again: 10, run: 5, runPay: 50 },   // late: seconds more for each minute after times.group. again: knockouts by the same hero no further apart than this. runPay: Rebah Dua pays this much more, Rebah Tiga twice as much, and so on are a run (Rebah Dua, Rebah Tiga ...), up to `run` of them
    towerPay: 100, towerXp: 80,
    // The jungle and the court. count: how many stand there. pay is for the whole camp, shared by the heroes near it;
    // gift is manik for everyone on the team that clears it. first and every: when it appears, and returns.
    camps: {
      raptor: { name: 'Pemburu Purba', count: 1, hp: 700, power: 40, rate: 0.8, range: 22, speed: 92, r: 9, first: 45, every: 75, pay: { manik: 60, xp: 60 } },
      zombie: { name: 'Graveyard zombies', count: 2, hp: 420, power: 26, rate: 0.75, range: 20, speed: 46, r: 8, first: 45, every: 75, pay: { manik: 60, xp: 60 } },
      // The spirits of the night (see night): one of each stands on every round, and both have the same numbers. more and fiercer: health and power for each minute of the match
      mayang: { name: 'Puteri Mayang', count: 1, hp: 260, more: 25, power: 18, fiercer: 2, rate: 0.75, range: 22, speed: 60, r: 8, night: true, pay: { manik: 16, xp: 16 } },
      hutan: { name: 'Night zombie', count: 1, hp: 260, more: 25, power: 18, fiercer: 2, rate: 0.75, range: 22, speed: 60, r: 8, night: true, pay: { manik: 16, xp: 16 } },
      // The bosses of the upper ring. One kind comes at a time, picked at random (see bosses), and each leaves its own gift with the team
      // that beats it (boon, for cheer.last seconds). fast: walk faster out of a fight. hit: harm done. guard: harm not taken.
      // quick: how much faster skills come back. venom: [share of health a second, seconds] from the heroes' attacks. grip: [slow, seconds] from them.
      siren: { name: 'Sea ghosts', count: 2, hp: 1100, power: 45, rate: 0.7, range: 78, speed: 58, r: 9, shot: 170, first: 90, every: 120, court: 0, gift: 50, boss: true, boon: { name: 'Cheer', fast: 0.2 } },
      // blows, by turns, but never one that cannot reach. ahead: how far in front it lands. leap: he jumps onto the marked ground, from this far
      harimau: { name: 'Harimau Bayang', count: 1, hp: 2300, power: 105, rate: 0.62, range: 88, speed: 84, r: 13, first: 90, every: 120, court: 0, gift: 50, boss: true, boon: { name: 'Fangs', hit: 0.1 },
        heavy: true, swing: 1.1, blows: [
          { id: 'cakar', name: 'Cakar', shape: 'slam', r: 42, wait: 0.55, part: 0.8 },
          { id: 'terkam', name: 'Terkam', shape: 'spot', r: 30, wait: 0.8, part: 1.15, leap: 88, slow: 0.3, slowFor: 1 }] },
      ketam: { name: 'Raja Ketam', count: 1, hp: 2100, power: 110, def: 20, rate: 0.55, range: 46, speed: 58, r: 16, first: 90, every: 120, court: 0, gift: 50, boss: true, boon: { name: 'Shell', guard: 0.1 },
        heavy: true, swing: 1.2, blows: [
          { id: 'sepit', name: 'Sepit', shape: 'spot', r: 27, wait: 0.75, part: 1.1, ahead: 34, stun: 0.5 },
          { id: 'pusing', name: 'Pusing', shape: 'slam', r: 52, wait: 0.85, part: 0.75, push: 22 }] },
      naga: { name: 'Naga Tasik', count: 1, hp: 2100, power: 105, rate: 0.55, range: 112, speed: 0, r: 15, first: 90, every: 120, court: 0, gift: 50, boss: true, boon: { name: 'Flow', quick: 0.25 },
        heavy: true, swing: 1.25, blows: [
          { id: 'semburan', name: 'Semburan', shape: 'line', range: 120, r: 13, wait: 0.85, part: 1 },
          { id: 'libasan', name: 'Libasan', shape: 'slam', r: 58, wait: 0.85, part: 0.8, push: 22 }] },
      kala: { name: 'Kala Jengking', count: 1, hp: 2200, power: 100, rate: 0.58, range: 56, speed: 70, r: 14, first: 90, every: 120, court: 0, gift: 50, boss: true, boon: { name: 'Venom', venom: [0.008, 2.05] },
        heavy: true, swing: 1.1, blows: [
          { id: 'sengat', name: 'Sengat', shape: 'spot', r: 24, wait: 0.7, part: 0.9, ahead: 56, venom: [0.012, 3.05] },
          { id: 'kapit', name: 'Kapit', shape: 'slam', r: 44, wait: 0.6, part: 0.8 }] },
      // the giant octopus of Storm Reef (Chapter 12). many: an arm comes up under each of the nearest heroes, up to so many
      kraken: { name: 'Kraken', count: 1, hp: 2200, power: 105, rate: 0.55, range: 96, speed: 0, r: 16, first: 90, every: 120, court: 0, gift: 50, boss: true, boon: { name: 'Grip', grip: [0.15, 1] },
        heavy: true, swing: 1.3, blows: [
          { id: 'belit', name: 'Belit', shape: 'spot', range: 98, many: 3, r: 22, wait: 0.9, part: 0.9, stun: 0.5 },
          { id: 'dakwat', name: 'Dakwat', shape: 'slam', r: 58, wait: 0.9, part: 0.7, slow: 0.35, slowFor: 1.5 }] },
      // Three visitors from the Bunian trials. The captain charges, the weaver marks two targets and the spirit strikes at range.
      besi: { name: 'Iron Panglima', count: 1, hp: 2150, power: 104, def: 15, rate: 0.58, range: 82, speed: 70, r: 13, first: 90, every: 120, court: 0, gift: 50, boss: true, boon: { name: 'Iron', guard: 0.06, hit: 0.04 },
        heavy: true, swing: 1.15, blows: [
          { id: 'rempuhBesi', name: 'Iron Charge', shape: 'spot', r: 30, wait: 0.85, part: 1.05, leap: 82, push: 17 },
          { id: 'tebas', name: 'Sabre Sweep', shape: 'slam', r: 48, wait: 0.65, part: 0.85 }] },
      weaver: { name: 'Rune Weaver', count: 1, hp: 2050, power: 99, rate: 0.58, range: 96, speed: 0, r: 12, first: 90, every: 120, court: 0, gift: 50, boss: true, boon: { name: 'Rune', quick: 0.15, hit: 0.04 },
        heavy: true, swing: 1.18, blows: [
          { id: 'aksara', name: 'Twin Runes', shape: 'spot', range: 96, many: 2, r: 23, wait: 0.88, part: 0.95, slow: 0.3, slowFor: 1 },
          { id: 'suluhRune', name: 'Rune Ray', shape: 'line', range: 116, r: 13, wait: 0.77, part: 1.1 }] },
      puaka: { name: 'Puaka Senja', count: 1, hp: 2200, power: 102, rate: 0.56, range: 85, speed: 62, r: 14, first: 90, every: 120, court: 0, gift: 50, boss: true, boon: { name: 'Dusk', fast: 0.12, guard: 0.05 },
        heavy: true, swing: 1.2, blows: [
          { id: 'bara', name: 'Dusk Flame', shape: 'spot', r: 25, ahead: 85, wait: 0.8, part: 0.8, venom: [0.01, 2.05] },
          { id: 'jeritSenja', name: 'Haunting Cry', shape: 'slam', r: 55, wait: 0.85, part: 0.9, stun: 0.45 }] },
      gergasi: { name: 'Gergasi', count: 1, hp: 6500, grow: 400, power: 140, rate: 0.36, range: 54, speed: 40, r: 20, first: 240, every: 150, court: 2, gift: 150,
        // by turns: the club goes all the way round and knocks everyone back, or comes down on the ground in front of him.
        // part: the share of his power. ahead: how far in front of him it lands. swing: how long he takes over it
        heavy: true, swing: 1.45, blows: [
          { id: 'ayunan', name: 'Ayunan', shape: 'slam', r: 74, wait: 0.95, part: 0.8, push: 26 },
          { id: 'hentak', name: 'Hentak', shape: 'spot', r: 42, wait: 1.05, part: 1.3, ahead: 38, stun: 0.6 }] }
    },
    bosses: ['siren', 'harimau', 'ketam', 'naga', 'kala', 'kraken', 'besi', 'weaver', 'puaka'],   // who may come to the upper ring: in any order, and each once before one comes again
    // Each winning hero can cast once during the boon. Radius is in world units.
    bossPowers: {
      siren:   { name: 'Surge', tip: 'Sprint, ignore slows', run: 0.38, last: 4 },
      harimau: { name: 'Fury', tip: 'Fast hits heal you', fury: 0.36, drain: 0.18, last: 4 },
      ketam:   { name: 'Carapace', tip: 'Shield 20% HP', shield: 0.20, last: 5 },
      naga:    { name: 'Spring', tip: 'Heal nearby allies', r: 95, heal: 0.12 },
      kala:    { name: 'Sting', tip: 'Poison nearby foes', r: 95, enemy: 'burn', part: 0.025, last: 3.05 },
      kraken:  { name: 'Snare', tip: 'Root nearby foes', r: 92, enemy: 'tied', last: 1.2 },
      besi:    { name: 'Bulwark', tip: 'Shield nearby allies', r: 96, shield: 0.12, last: 4 },
      weaver:  { name: 'Seal', tip: 'Silence nearby foes', r: 100, enemy: 'mute', last: 1.35 },
      puaka:   { name: 'Terror', tip: 'Scare nearby foes', r: 85, enemy: 'fear', last: 0.85 }
    },
    // Items: one of each, and every one has three levels: buy it, then make it better twice. gear holds one number for each level: hp, power, def,
    // speed, rate (share of attack speed), drain (share of damage to heroes that heals), sooner (share off every skill's cooldown), mend (health
    // a second), thorns (share of a hero's attack that goes back), pierce (share of a hero's defence that does not count).
    // guard: a shield when health falls below a share
    items: {
      terompah: { name: 'Terompah Kayu', cost: 450, gear: { speed: [14, 20, 26], def: [8, 14, 20] } },
      selendang: { name: 'Selendang Angin', cost: 500, gear: { speed: [10, 15, 20], rate: [0.15, 0.24, 0.35] } },
      gelang: { name: 'Gelang Rotan', cost: 550, gear: { hp: [250, 400, 600], def: [10, 16, 24] } },
      jamu: { name: 'Mangkuk Jamu', cost: 600, gear: { hp: [180, 290, 420], mend: [4, 7, 11] } },
      keris: { name: 'Keris Pusaka', cost: 650, gear: { power: [35, 50, 70] } },
      perisai: { name: 'Perisai Belulang', cost: 650, gear: { hp: [150, 240, 360], def: [30, 46, 66] } },
      landak: { name: 'Baju Landak', cost: 650, gear: { hp: [120, 190, 280], def: [16, 25, 36], thorns: [0.15, 0.22, 0.3] } },
      busur: { name: 'Busur Nibong', cost: 700, gear: { power: [15, 22, 30], rate: [0.25, 0.33, 0.44] } },
      rantai: { name: 'Rantai Mutiara', cost: 700, gear: { power: [15, 23, 32], drain: [0.12, 0.16, 0.2] } },
      lembing: { name: 'Lembing Buluh', cost: 700, gear: { power: [20, 30, 42], pierce: [0.2, 0.28, 0.36] } },
      kitab: { name: 'Kitab Mantera', cost: 750, gear: { power: [25, 38, 54], sooner: [0.15, 0.2, 0.25] } },
      loket: { name: 'Loket Fajar', cost: 800, gear: { hp: [200, 320, 480] }, guard: { below: 0.3, shield: [200, 300, 420], last: 5, every: 60 } }
    },
    itemOrder: ['terompah', 'selendang', 'gelang', 'jamu', 'keris', 'perisai', 'landak', 'busur', 'rantai', 'lembing', 'kitab', 'loket'],
    tiers: [1, 0.6, 0.8],              // what each level costs, as a share of the item's price
    places: [1, 1, 1, 6, 9],           // the hero level that opens each place
    // what the shop suggests: [which of your items, to which level], in this order. Places that are still closed are skipped
    wishes: [[0, 1], [1, 1], [0, 2], [2, 1], [1, 2], [2, 2], [3, 1], [0, 3], [1, 3], [4, 1], [3, 2], [2, 3], [4, 2], [3, 3], [4, 3]],
    sellBack: 0.6,
    // Battle spells: one, chosen before the match
    spells: {
      langkah: { name: 'Langkah', text: 'A quick dash the way you walk. It clears trees and the crowd.', cd: 90, dash: 60, time: 0.16, over: true },
      penawar: { name: 'Penawar', text: 'Heals you at once.', cd: 75, heal: [90, 25] },
      lari: { name: 'Lari', text: 'Run 35% faster for 6 seconds.', cd: 70, fast: 0.35, last: 6 }
    },
    spellOrder: ['langkah', 'penawar', 'lari'],
    // Pings. last: how long teammates see one. every: the least time between two from one player. answer: how long bots follow it.
    // crew: how many bots come before the teams group up
    pings: { attack: { name: 'Attack', say: 'Attack here!' }, defend: { name: 'Defend', say: 'Defend here!' }, help: { name: 'Help', say: 'Help me!' }, giant: { name: 'Gergasi', say: 'To the Gergasi!' } },
    // Tapping instead of holding. Every tap adds to the heat, and the heat fades by itself. From it comes the tempo: 0 for single taps, 1 for five a second. Faster gives nothing more
    // keep: how long a tap is remembered. rate: attack speed at full tempo, added to what items give. gain: how much more damage a second that is, all in all.
    // need: so many blows at full tempo charge the finishing blow, and that one does big times as much. two, three: the tempo from which one blow is shown as so many quick hits
    tap: { keep: 0.5, add: 0.34, fade: 0.6, most: 1.2, from: 0.2, rate: 0.4, gain: 0.03, need: 3.6, big: 2, two: 0.3, three: 0.7, drain: 10, skill: 0.5 },
    // Bangkit: whoever fights enemy heroes fills a fighting bar. When it is full, being knocked out, or getting home with less than `low` of their health, opens a small
    // game (src/moba-rise.js). Won, one attribute grows until the match is over, `most` times at the most. A tower does not feel it.
    // from: not before this second. need: so many full health bars of an enemy hero, dealt, fill it. taken, aid: what blows taken and healing done count, beside those dealt.
    // fair: from one hero alone only this part of the bar counts in full, and `stale` of what comes after. ready: seconds until the game begins. last: the longest it takes. grace: how long the host waits for a slow line
    // gives: for each win. hp, power, speed and rate as a share, def in points, range in pixels (not at towers)
    // most: the last win is the Rainbow aura, a little of everything (rainbow). before: the bar fills this much faster with each win, or nobody would live to see it
    // games: a list holds one number for each win before it. need: how many must be right. slips: how many presses too many are forgiven. near: how close counts. time: seconds, where it is less than `last`
    rise: {
      from: 120, most: 4, low: 0.3, need: 5, before: 0.12, taken: 1, aid: 0.8, fair: 0.34, stale: 0.25, ready: 1.4, last: 5, grace: 1.8, read: 12,
      of: { badang: 'defence', belalang: 'range', lampai: 'power', semaun: 'health', pelita: 'health', kancil: 'speed', kesuma: 'health', bualang: 'power', tuah: 'power', taruna: 'defence', damit: 'range', santubong: 'health', sejinjang: 'defence', ledang: 'health', naga: 'range', tanggang: 'power', bongsu: 'health', maya: 'power', sekawan: 'speed', kelam: 'speed' },
      pace: { bongsu: 1, maya: 1.25, sekawan: 1.1, kelam: 0.9, sejinjang: 0.7, ledang: 1, naga: 1.25, tanggang: 1.25, tuah: 0.8, taruna: 0.7, damit: 1.25, santubong: 0.95, badang: 0.68, belalang: 1.27, lampai: 1.3, semaun: 0.8, pelita: 1.06, kancil: 0.97, kesuma: 0.78, bualang: 1.15 },   // some heroes deal and take much more than others in every match: so much is expected of them, and all fill it alike
      gifts: {
        health: { name: 'Health', color: 0x4fd65a, light: 0xc9ffb8, css: '#8ff08a', gives: { hp: 0.05 }, text: '+5% health', title: 'Tap with the heartbeat' },
        defence: { name: 'Defence', color: 0x3d7bff, light: 0xb8d2ff, css: '#9fc0ff', gives: { def: 8 }, text: '+8 defence', title: 'Block left and right' },
        power: { name: 'Power', color: 0xa45cff, light: 0xe2c8ff, css: '#d3a8ff', gives: { power: 0.05 }, text: '+5% Power', title: 'Hold, let go at the gold' },
        speed: { name: 'Speed', color: 0xf2f7ff, light: 0xffffff, css: '#f2f7ff', gives: { speed: 0.04, rate: 0.04 }, text: '+4% speed and hit speed', title: 'Jump from back to back' },
        range: { name: 'Range', color: 0xff5fc0, light: 0xffd0ee, css: '#ff9fd8', gives: { range: 4, rate: 0.02 }, text: '+4 range, +2% hit speed', title: 'Shoot on the target' }
      },
      rainbow: { name: 'Rainbow', gives: { hp: 0.04, def: 6, power: 0.04, speed: 0.03, rate: 0.03, range: 3 }, css: '#ffe9a8', text: 'Every attribute grows',
        color: 0xffe14d, light: 0xfff6d8, colors: [0xff5a5a, 0xff9d3c, 0xffe14d, 0x5fe06a, 0x4fc3ff, 0x6f7bff, 0xc77bff],
        list: ['Health +4%', 'Defence +6', 'Power +4%', 'Speed +3%', 'Hit speed +3%', 'Range +3'] },
      games: {
        health: { count: 6, gap: [0.7, 0.66, 0.62, 0.6], sway: [0.08, 0.16, 0.24, 0.28], near: [0.11, 0.095, 0.084, 0.08], need: 5, slips: 1 },
        defence: { count: 6, gap: [0.68, 0.64, 0.6, 0.57], fly: [0.72, 0.64, 0.55, 0.5], need: 5, slips: 0 },
        power: { count: 3, near: [0.077, 0.066, 0.055, 0.05], need: 2, slips: 0 },
        speed: { count: [7, 8, 9, 9], need: [7, 8, 9, 9], slips: 1, time: [4.6, 4.4, 4.05, 3.85] },
        range: { count: 3, turn: [1.7, 1.6, 1.5, 1.42], near: [0.085, 0.072, 0.06, 0.055], need: 2, slips: 0 }
      }
    },
    pingOrder: ['attack', 'defend', 'help', 'giant'], ping: { last: 8, every: 1.5, answer: 16, crew: 3 },
    swap: { cd: 6, run: 0.2, last: 0.8, rest: 0.5 },   // Sekawan: seconds until the friends can change places again. run, last: how much quicker the one who comes in is, and how long. rest: how fast the skills of those who wait come back, 1 is as fast as on the field
    leash: 120, warn: 10, cheer: { last: 45 },
    // The crowd in the stands calls a hero by name (moba-crowd.js). every: seconds between two calls, for both sides at once. hurt: below this part of their health
    // somebody needs help. speak: seconds before they throw. wait: how long they wait for him. reach: how near he must come to the stand. home: nobody is called who is this near his own pool
    crowd: { every: 150, hurt: 0.85, speak: 1.6, wait: 15, reach: 44, air: 0.6, home: 150 },
    // Jumping over trees, stands and pillars, for every leap, and for a hop or a kick marked `over`. reach: the furthest anyone flies to the open
    // ground behind. edge: aimed no deeper than this into the trees, he comes down in front of them. time: seconds in the air for a hop or a kick
    jump: { reach: 150, edge: 14, time: 0.26 },
    reel: 0.2,   // seconds to be drawn in by an anchor
    astray: 0.6,   // how much of their speed is left to someone who is frightened or charmed
    teams: [
      { name: 'Pasukan Sungai', short: 'River', color: 0x79e6da, css: '#79e6da', mark: 'diamond' },
      { name: 'Pasukan Rimba', short: 'Forest', color: 0xff9276, css: '#ff9276', mark: 'circle' }
    ],
    // lane soldiers: health and power grow by a share of the first value each minute
    laskar: {
      spear: { hp: 320, power: 14, def: 0, rate: 1.0, range: 22, speed: 42, r: 6 },
      pipe: { hp: 210, power: 20, def: 0, rate: 0.9, range: 80, speed: 42, r: 6, shot: 230, sight: 100 },
      // the archer: reaches further than a blowpipe and hits harder, but shoots less often and is the first to fall. wind: how long the bow is drawn
      panah: { hp: 185, power: 27, def: 0, rate: 0.7, range: 95, speed: 42, r: 6, shot: 280, sight: 116, wind: 0.34, swing: 0.7 },
      // Laskar Perkasa, the strongman. wind: how long he draws his fists back. brace: the share of a tower's harm that he feels. worth: his pay.
      // push: his harm to towers, in place of siege
      tank: { hp: 950, power: 30, def: 20, rate: 0.7, range: 28, speed: 42, r: 9, wind: 0.36, swing: 0.8, brace: 0.5, worth: 2, push: 1.5 },
      giant: { hp: 5500, power: 60, def: 0, rate: 0.5, range: 26, speed: 34, r: 16, siege: 280, splash: 26, sweep: 52, wind: 0.55, swing: 1.05 }   // the beaten Gergasi, on your side. sweep: how far his club reaches round him
    },
    laskarGrow: { hp: 0.08, power: 0.06 }, siege: 4, wave: ['spear', 'spear', 'pipe', 'panah'],
    unled: 0.5,   // what is left of a laskar's harm to a tower when none of its own heroes is within `by` px of that tower. Not for the giant
    tankWave: ['tank', 'spear', 'pipe', 'panah'], tankEvery: 2,   // a strongman leads every second wave
    laskarPay: { xp: 30, manik: 12, last: 8 },
    fountain: { r: 60, heal: 0.15 },   // the round pool at home: how near, and the share of health that comes back each second
    towers: {
      outer: { hp: 1700, def: 60, power: 110, grow: 8, range: 110, r: 12, powers: ['manjanik'] },
      inner: { hp: 1850, def: 75, power: 110, grow: 8, range: 110, r: 12, powers: ['sinar'] },
      core: { hp: 1875, def: 60, power: 90, grow: 8, range: 110, r: 22, powers: ['manjanik', 'sinar'],   // powers: by turns. With Commanders its health is 1500 (command.old); its armour is always whole
        mend: { after: 6, part: 0.015 },   // it heals by itself: this share of its health each second, once nobody has hit it for `after` seconds
        // The Perisai, its armour. It takes every blow, and what is behind it loses nothing until it has come down. fall: for so long nothing hurts the Tiang Seri while the plates come off.
        // It does not heal by itself: the orang kampung put it up again (see command.crew)
        armour: { hp: 2400, fall: 1.2 },
        // However many hit it at once, armour or Tiang Seri lose no more than this share of their whole health in a second: until `from`, and at `to`
        limit: { part: [0.2, 0.65], from: 420, to: 600 },
        tire: 1.5 }   // after last dusk it tires: every minute all blows on it get this much heavier
    },
    // What a tower does besides its shots. Both show where they will land, for `wait` seconds, so you can step aside.
    // dmg: [base, for each minute of the match]. laskar: the share of it that laskar feel. first: how long after someone comes near
    towerPowers: {
      first: 2.5,
      manjanik: { id: 'manjanik', name: 'Manjanik', shape: 'lob', r: 26, wait: 1, cd: 8, dmg: [110, 9], laskar: 0.6, slow: 0.3, slowFor: 1 },
      sinar: { id: 'sinar', name: 'Sinar', shape: 'line', range: 110, r: 9, wait: 0.9, cd: 8, dmg: [130, 10], laskar: 0.6 }
    },
    // The Commanders: Nakhoda for the River, Panglima for the Rimba (docs/nakhoda-panglima.md). They pay with bekal.
    command: {
      names: ['Nakhoda Idris', 'Panglima Jelutong'], seat: [60, 612],
      start: 200, from: 15, income: 2, behind: 1.2,                  // bekal at the start; from this second on, so much a second, and so much more for each tower they are behind
      // bekal for each enemy laskar that falls on your half, whoever does it. own: so much more for one that your built towers or your strike bring down, and that counts everywhere.
      // hero: for an enemy hero who takes the last blow from them
      pay: { laskar: 6, tank: 12, giant: 100, own: 1.5, hero: 60 },
      places: [[232, 216], [416, 208], [640, 144], [232, 512], [456, 512], [620, 512], [232, 744], [416, 752], [640, 816]],   // three in each lane: near home, between the towers, in front
      // harm: for levels 1 to 3. every: seconds between shots. splash: everyone this close to the target feels it too
      kinds: {
        damak: { name: 'Damak', cost: 100, text: 'Quick darts at one enemy.', harm: [26, 38, 54], every: 0.7, range: 95, speed: 420 },
        lela: { name: 'Lela', cost: 160, text: 'A small cannon. It hits a crowd.', harm: [60, 88, 125], every: 2.4, range: 95, speed: 260, splash: 24 },
        jaring: { name: 'Jaring', cost: 120, text: 'A net that slows them down.', harm: [15, 20, 28], every: 3, range: 85, speed: 220, splash: 26, slow: [0.3, 0.38, 0.45], slowFor: 1.5 },
        kentung: { name: 'Kentung', cost: 140, text: 'A drum. Towers near it shoot faster.', range: 190, beat: [0.12, 0.18, 0.25] },
        // heal: the share of their health that comes back each second. sore: what is left of that for `rest` seconds after someone was hurt
        pancur: { name: 'Pancur', cost: 130, text: 'A healing spring. Heroes near it heal.', range: 72, heal: [0.03, 0.04, 0.055], sore: 0.4, rest: 2.5 }
      },
      kindOrder: ['damak', 'lela', 'jaring', 'kentung', 'pancur'], given: [3, 'pancur'],   // given: what stands ready when the match begins, and in which place
      // Rentaka, the swivel gun beside the pool at home. Nobody can hurt it. It protects its own heroes while they heal, at the fountain or at a Pancur within `range`:
      // it fires at whoever is within `near` of them. rate: balls a second while they are nearly well, and when they have only `low` of their health left. dmg: [base, for each minute]
      guard: { id: 'rentaka', name: 'Rentaka', at: [84, 510], range: 230, near: 150, rate: [2, 10], low: 0.2, dmg: [34, 3], speed: 400, last: 2.5 },
      old: 0.8,   // old: the share of its usual health that an old tower has, now that others stand beside it
      tiers: [1, 0.8, 1.2], health: [700, 1000, 1400], def: 30, r: 9, build: 1.5, empty: 30,   // what each level costs as a share of the price, and its health. build: seconds before it works. empty: seconds before a broken one can be built again
      // Orang kampung, three people of the village. When the armour of the Tiang Seri is down, the Commander can ask them to put it up again, also after last dusk. cost: the first time, the second and so on.
      // walk: seconds to get there. work: seconds of hammering. part: how much of the armour comes back. near: with an enemy this close they take cover and wait. Nobody can hurt them
      crew: { name: 'Orang kampung', cost: [100, 160, 240], walk: 4, work: 7, part: 0.5, near: 130 },
      heroes: 0.4, siege: 2, wreck: 25,                              // the share of a built tower's harm that heroes feel; how much harder laskar hit it; manik for the hero who breaks it
      // one for each old tower, twice. lane: not for the Tiang Seri
      better: { kukuh: { name: 'Kukuh', text: '25% more health', more: 0.25 }, garang: { name: 'Garang', text: '20% more harm', more: 0.2 }, jauh: { name: 'Jauh', text: 'Reaches 15 further', more: 15, lane: true } },
      betterOrder: ['kukuh', 'garang', 'jauh'], betterCost: [150, 225],
      // two villagers run to the tower and hammer. run: pixels a second. part: of its health, in `last` seconds of hammering. None after last dusk
      repair: { cost: 60, part: 0.3, last: 5, every: 45, run: 140 },
      // three circles in a row, marked first. Nothing to towers and monsters. heroes: the share that they feel. finish: whoever has this share of their health left, or less, is knocked out at once
      strike: { id: 'bedil', names: ['Bedil Kapal', 'Hujan Durian'], shape: 'lob', r: 28, gap: 46, wait: 1.5, first: 30, cd: 75, dmg: [120, 10], heroes: 0.6, finish: 0.25 },
      // Titian Pelangi, the rainbow bridge: once a match a Commander calls every hero home, to save the Tiang Seri. Each hero may say yes or no.
      // answer: seconds to say so. grace: and so much longer for an answer that is still on its way over a slow line. near: whoever is this close to the Tiang Seri is home already.
      // lift: seconds in the light, where nobody can hurt them. at: where they come down, one place for each of the five
      call: { id: 'titian', name: 'Titian Pelangi', answer: 6, grace: 0.5, near: 200, lift: 1, at: [[70, 430], [90, 450], [62, 458], [72, 486], [56, 520]] },
      // Ketupat: the crowd round the court throws food where the Commander points. An own hero who is hurt gets well from it, and an enemy may steal it.
      // n: how many. spread: how far from the point they fall. part, stolen: the share of their health that an own hero gets back, and a thief. hurt: with more health than this an own hero
      // leaves it for a friend. r: how near one must walk. stay: seconds on the ground. air: seconds in the air, and pixels for each second more
      feed: { id: 'ketupat', name: 'Ketupat', cost: 50, cd: 45, first: 20, n: 3, spread: 24, part: 0.15, stolen: 0.03, hurt: 0.97, r: 15, stay: 12, air: [0.7, 620] },
      // Serbu: at night the spirits of the Commander's own side rush at the enemy heroes who are near them. reach: how near. most: never more than this at one hero. last: seconds. speed, rate, harm: while they rush (rate and harm: so many times the usual).
      // edge: how far from their own home they go for it, so nobody is hunted into their own base. dawn: not in the last seconds of a night
      rush: { id: 'serbu', name: 'Serbu', cost: 50, cd: 30, reach: 380, most: 4, last: 7, speed: 165, rate: 1.4, harm: 1.25, wind: 0.2, edge: 980, again: 200, dawn: 2 },
      send: { spear: { name: 'Two spears', cost: 60, who: ['spear', 'spear'] }, tank: { name: 'Laskar Perkasa', cost: 110, who: ['tank'] } }, sendOrder: ['spear', 'tank']
    },
    // heroes without laskar do 35% to a tower while one of its own heroes is near (within `by` px), and all of it when nobody defends it
    towerRamp: 0.25, towerRampMax: 1.5, alone: 0.35, open: 1, by: 190,
    jobs: {
      top: { name: 'Top', lane: 0, suits: ['badang', 'semaun', 'kesuma', 'tuah', 'taruna', 'sejinjang'] }, mid: { name: 'Middle', lane: 1, suits: ['lampai', 'bualang', 'tanggang', 'maya'] },
      bottom: { name: 'Bottom', lane: 2, suits: ['belalang', 'damit', 'naga', 'lampai', 'bualang', 'tanggang', 'maya'] }, bottom2: { name: 'Bottom', lane: 2, suits: ['pelita', 'santubong', 'ledang', 'bongsu', 'badang', 'taruna', 'sejinjang'] },
      roam: { name: 'Roam', lane: -1, suits: ['kancil', 'sekawan', 'kelam', 'kesuma', 'semaun', 'tuah'] }
    },
    jobOrder: ['top', 'mid', 'bottom', 'bottom2', 'roam'],
    // in the order of the cards: role by role
    order: ['badang', 'taruna', 'sejinjang', 'semaun', 'kesuma', 'tuah', 'belalang', 'damit', 'naga', 'lampai', 'bualang', 'tanggang', 'maya', 'pelita', 'santubong', 'ledang', 'bongsu', 'kancil', 'sekawan', 'kelam'],
    roles: ['Tank', 'Fighter', 'Marksman', 'Mage', 'Support', 'Trickster'],
    // Skills: shape is how the simulation runs it (moba-sim.js) and how the aim is drawn (scenes/Moba.js).
    //   bolt: flies `range`, hits within `width`; pierce goes through everyone. cone: `range` long, `half` radians each side.
    //   lob: a circle of `r` within `range`; wait before it lands, or `last` seconds in `ticks` parts. slam: a circle round you.
    //   hop: jump back `range` and leave a trap. self: on yourself. dash: run through, cutting everyone within `width`.
    //   step: step in `range`, then strike `reach` far. leap: over walls, out of reach on the way, hurting `r` round the landing.
    //   decoy: a running copy that bursts. line: `range` long and `r` each side; `track` seconds it stays to run on.
    //   grab: the nearest hero within `range`. drift: a circle that travels `range` and stands still for the
    //   last `rest` seconds; it draws in everyone within `draw` at up to `pull` a second, throws whoever it touches into the air, and takes
    //   them along at up to `carry` a second. heal, ward: for friends. `tiger`: seconds as the tiger.
    // More that a skill can do: bind: seconds tied to the spot, who can still strike. reel: drawn to the one who threw it. refund: hitting a hero leaves only this part of
    //   the cooldown. parry: while it waits, every blow is turned away, and `back` is what it does instead if it turned one away. stand: nobody can take the last of their
    //   health. pound: it comes down at every tick, and stuns for so long. guard: and a shield for whoever casts it. all: every friend in reach, not one. mist: friends in it
    //   cannot be seen, enemies in it are slowed. fast: how much quicker friends are on it. stone: nobody can attack him while it waits. rest: [the share of his full health that comes back meanwhile, in so many steps]. petrify: those it stuns look like stone.
    //   fear, charm: seconds they run from whoever cast it, or walk to them. mute: no skills in it. sip: this part of the harm to heroes comes back as health. follow: it goes where
    //   whoever cast it goes. hide, fast, ambush: unseen for so long, quicker, and the next blow does so much more.
    //   away: for getting out, not in (the bots). veil: a shield for the friend who needs it most. trap: it lies there until an enemy hero comes near. stack: so many of them at once; its owner can set them off, and those that touch go up together. lay: after it has landed it stays, and `mend` heals friends in it.
    // parts: a skill of three moves, each on its own press. `again` seconds to press again, `gap` seconds between two. The cooldown counts
    //   from the first, and after each the next attack comes at once, so blows and moves run into each other.
    heroes: {
      badang: {
        name: 'Badang', short: 'Badang', role: 'Tank', title: 'the strongman of the river', level: 'Easy', job: 'top', phase: 1,
        build: ['gelang', 'perisai', 'loket', 'landak', 'jamu'], spell: 'lari',
        hp: [900, 110], power: [48, 5], def: [30, 4], rate: 0.80, range: 22, speed: 76,
        passive: { name: 'Kulit Batu', text: 'After 6 seconds unhurt, the next hit does half damage.', after: 6, part: 0.5 },
        skills: [
          { id: 'batu', name: 'Lontar Batu', text: 'Throw a boulder that stuns the first enemy.', cd: 10, shape: 'bolt', range: 110, width: 9, speed: 270,
            dmg: [70, 10, 0.6], stun: 0.7 },
          { id: 'besi', name: 'Bahu Besi', text: 'A shield. You cannot be slowed.', cd: 14, shape: 'self', shield: [110, 22], last: 3, steady: true },
          { id: 'bumi', name: 'Angkat Bumi', text: 'Leap on them. The ground cracks and everyone flies up.', cd: 50, shape: 'leap', range: 105, r: 50, time: 0.42,
            dmg: [150, 25, 0.8], stun: 0.9 }
        ]
      },
      belalang: {
        name: 'Belalang', short: 'Belalang', role: 'Marksman', title: 'the kampung sharpshooter', level: 'Easy', job: 'bottom', phase: 1,
        build: ['busur', 'keris', 'rantai', 'lembing', 'selendang'], spell: 'langkah',
        hp: [562, 66.5], power: [52, 5.35], def: [14, 2], rate: 1.00, range: 105, speed: 78, shot: 340,
        passive: { name: 'Damak Berbisa', text: 'Every third attack slows.', every: 3, slow: 0.25, last: 1 },
        skills: [
          { id: 'sumpit', name: 'Sumpit Tembus', text: 'A dart that goes through everyone.', cd: 7.4, shape: 'bolt', range: 120, width: 8, speed: 420, pierce: true,
            dmg: [72, 10.6, 0.78] },
          { id: 'undur', name: 'Undur', text: 'Hop away, even over trees, and leave a trap.', cd: 11, shape: 'hop', over: true, range: 55, r: 26, last: 5, wait: 0.25,
            dmg: [30, 5, 0.3], slow: 0.4, slowFor: 1.5 },
          { id: 'hujan', name: 'Hujan Damak', text: 'Darts rain on a wide circle.', cd: 54, shape: 'lob', range: 120, r: 45, wait: 0.3, last: 1.5, ticks: 5,
            dmg: [150, 24, 0.9] }
        ]
      },
      lampai: {
        name: 'Nek Lampai', short: 'Lampai', role: 'Mage', title: 'the witch of Pulau Kelam', level: 'Medium', job: 'mid', phase: 1,
        build: ['kitab', 'keris', 'loket', 'lembing', 'jamu'], spell: 'penawar',
        hp: [580, 64], power: [56, 8], def: [14, 2], rate: 0.75, range: 90, speed: 76, shot: 250,
        passive: { name: 'Pedas', text: 'Skills leave pepper that burns heroes.', part: 0.04, last: 3 },
        skills: [
          { id: 'lada', name: 'Serbuk Lada', text: 'Throw pepper in front of you. It slows.', cd: 8, shape: 'cone', range: 85, half: 0.52,
            dmg: [71, 10.4, 0.66], slow: 0.35, slowFor: 1.2 },
          { id: 'bulatan', name: 'Bulatan Hijau', text: 'A green circle that burns for 3 seconds.', cd: 13, shape: 'lob', range: 100, r: 38, wait: 0.15, last: 3, ticks: 6,
            dmg: [80, 10, 0.7] },
          { id: 'kawah', name: 'Kawah Mendidih', text: 'A cauldron tips over and stuns.', cd: 54, shape: 'lob', range: 115, r: 50, wait: 0.7,
            dmg: [135, 21, 0.85], stun: 0.6 }
        ]
      },
      semaun: {
        name: 'Awang Semaun', short: 'Semaun', role: 'Fighter', title: 'the swift warrior', level: 'Easy', job: 'top', phase: 2,
        build: ['gelang', 'keris', 'rantai', 'perisai', 'lembing'], spell: 'penawar',
        hp: [1090, 132], power: [61.5, 7.4], def: [29, 3.6], rate: 0.95, range: 22, speed: 84,
        passive: { name: 'Semangat', text: 'Each hit on a hero makes the next one come faster.', zeal: 0.05, most: 0.25, last: 4 },
        skills: [
          { id: 'langkah', name: 'Langkah Semaun', text: 'Press 3 times: cut, cut, then leap and knock them up.', cd: 6.8, again: 3.5, gap: 0.42, parts: [
            { shape: 'dash', range: 40, width: 15, time: 0.15, dmg: [26, 5, 0.26] },
            { shape: 'dash', range: 40, width: 15, time: 0.15, dmg: [26, 5, 0.26] },
            { shape: 'leap', range: 46, r: 38, time: 0.28, dmg: [40, 7, 0.4], stun: 0.7 }] },
          { id: 'libas', name: 'Libas', text: 'Spin and cut everyone round you.', cd: 6.2, shape: 'slam', r: 43, wait: 0.1, free: true, dmg: [70, 10, 0.7] },
          { id: 'janji', name: 'Janji Pendekar', text: 'Leap to a foe below 35% HP after 1.5s. Strike faster and heal on hit.', cd: 50, shape: 'self', global: 'enemy', below: 0.35, warn: 1.5, fury: 0.3, drain: 0.3, last: 4, fallback: 7 }
        ]
      },
      pelita: {
        name: 'Pelita', short: 'Pelita', role: 'Support', title: 'your little lantern', level: 'Medium', job: 'bottom2', phase: 2,
        build: ['kitab', 'gelang', 'loket', 'jamu', 'terompah'], spell: 'penawar',
        hp: [665, 73], power: [44, 5], def: [18, 2], rate: 0.80, range: 85, speed: 79, shot: 260,
        passive: { name: 'Hangat', text: 'Friends near you slowly heal.', aura: 70, mend: 0.007 },
        skills: [
          { id: 'percik', name: 'Percik', text: 'A spark that shows enemies hiding in bushes.', cd: 7.5, shape: 'bolt', range: 100, width: 9, speed: 300, pierce: true,
            dmg: [60, 8, 0.5], show: 3 },
          { id: 'suluh', name: 'Suluh', text: 'Heal the friend near you who needs it most.', cd: 10.5, shape: 'heal', range: 100, heal: [64, 12.8, 0.42] },
          { id: 'cahaya', name: 'Harimau Cahaya', text: 'Become a tiger of light. Friends near get a shield.', cd: 56, shape: 'ward', r: 110, shield: [100, 22], last: 4, tiger: 8 }
        ],
        // as the tiger, for as long as the ultimate says: claws instead of sparks, `blow` times the harm, `fast` quicker on its feet, and a leap in the place of the first skill
        tiger: { range: 24, rate: 1.15, blow: 1.25, fast: 0.25, def: 12,
          leap: { id: 'sergap', name: 'Sergap', text: 'Leap on them. Nothing hits you in the air.', cd: 3.5, shape: 'leap', range: 80, r: 30, time: 0.3, dmg: [50, 8, 0.5], slow: 0.3, slowFor: 1 } }
      },
      kancil: {
        name: 'Sang Kancil', short: 'Kancil', role: 'Trickster', title: 'the clever mousedeer', level: 'Hard', job: 'roam', phase: 2,
        build: ['keris', 'gelang', 'selendang', 'kitab', 'lembing'], spell: 'langkah',
        hp: [800, 93], power: [60.5, 8.1], def: [16, 2], rate: 1.05, range: 20, speed: 90,
        passive: { name: 'Helah', text: 'Faster for 2 seconds after a skill.', haste: 0.15, last: 2 },
        skills: [
          { id: 'lompat', name: 'Lompat', text: 'Leap over trees. Nothing hits you in the air.', cd: 7.2, shape: 'leap', range: 65, r: 28, time: 0.3, dmg: [80, 11, 0.65] },
          { id: 'bayang', name: 'Bayang Kancil', text: 'Vanish. A running copy bursts.', cd: 10.6, shape: 'decoy', range: 90, r: 34, last: 3, hide: 1, speed: 72, dmg: [60, 9, 0.6] },
          { id: 'buaya', name: 'Hitung Buaya', text: 'A line of crocodile backs holds everyone.', cd: 39, shape: 'line', range: 120, r: 18, wait: 0.4, track: 1.5,
            dmg: [140, 24, 0.95], stun: 0.9 }
        ]
      },
      kesuma: {
        name: 'Kesuma', short: 'Kesuma', role: 'Fighter', title: 'the silat master', level: 'Medium', job: 'top', phase: 2,
        build: ['gelang', 'keris', 'perisai', 'rantai', 'lembing'], spell: 'lari',
        hp: [955, 117], power: [62, 7.55], def: [29, 3.6], rate: 1.00, range: 20, speed: 87,
        passive: { name: 'Rentak', text: 'Every third hit in a row does more.', every: 3, more: 0.25 },
        skills: [
          { id: 'tumbuk', name: 'Tumbuk', text: 'Press 3 times: punch, kick, then a flying kick that knocks down.', cd: 8, again: 3.5, gap: 0.42, parts: [
            { shape: 'step', range: 34, reach: 28, half: 0.8, time: 0.13, dmg: [22, 4, 0.22] },
            { shape: 'step', range: 34, reach: 30, half: 1.2, time: 0.13, dmg: [22, 4, 0.22] },
            { shape: 'step', over: true, range: 58, reach: 30, half: 0.9, time: 0.19, dmg: [33, 6, 0.33], stun: 0.6 }] },
          { id: 'sapu', name: 'Sapu', text: 'A low sweep. It slows everyone near, and heals you when it hits a hero.', cd: 8.2, shape: 'slam', r: 40, wait: 0.12, free: true, dmg: [52, 8, 0.45], slow: 0.35, slowFor: 1.5, sip: 0.6 },
          { id: 'kunci', name: 'Kunci', text: 'Lock one hero. You both stand still.', cd: 38, shape: 'grab', range: 38, dmg: [100, 15, 0.55], stun: 0.8 }
        ]
      },
      // ---- since v3.89: friends and guardians from the story
      tuah: {
        name: 'Hang Tuah', short: 'Hang Tuah', role: 'Fighter', title: 'the guardian of Gunung Ledang', level: 'Medium', job: 'top', phase: 9,
        build: ['keris', 'gelang', 'rantai', 'perisai', 'lembing'], spell: 'penawar',
        hp: [945, 114], power: [62.5, 7.5], def: [26, 3.3], rate: 0.98, range: 22, speed: 84,
        passive: { name: 'Semangat Waja', text: 'The less health he has, the harder he hits.', brave: 0.3 },
        skills: [
          { id: 'tikam', name: 'Tikam Taming Sari', text: 'Dash and stab. Hit a hero, and it is ready again sooner.', cd: 7.7, shape: 'dash', range: 62, width: 15, time: 0.19, refund: 0.55,
            dmg: [58, 9, 0.55] },
          { id: 'patah', name: 'Patah Serangan', text: 'Block every blow, then strike back all round.', cd: 10.2, shape: 'slam', r: 46, wait: 0.75, free: true, parry: true,
            dmg: [50, 8, 0.45], back: { dmg: [80, 13, 0.7], stun: 0.9 } },
          { id: 'setia', name: 'Sumpah Setia', text: 'Prevent a knockout for you or an ally for 3s. Strike faster and heal on hit.', cd: 52, shape: 'self', global: 'ally', stand: true, fury: 0.25, drain: 0.12, last: 3 }
        ]
      },
      taruna: {
        name: 'Kebo Taruna', short: 'Taruna', role: 'Tank', title: 'the admiral of the great jong', level: 'Medium', job: 'top', phase: 9,
        build: ['perisai', 'gelang', 'landak', 'loket', 'jamu'], spell: 'lari',
        hp: [880, 107], power: [47, 5], def: [29, 4], rate: 0.78, range: 24, speed: 76,
        passive: { name: 'Benteng Jong', text: 'More defence for every enemy hero near him.', crowd: 6, near: 120 },
        skills: [
          { id: 'sauh', name: 'Lontar Sauh', text: 'Throw the anchor. It pulls the first enemy to you.', cd: 12.5, shape: 'bolt', range: 115, width: 9, speed: 270, reel: true,
            dmg: [55, 9, 0.5], stun: 0.4 },
          { id: 'layar', name: 'Layar Perisai', text: 'A sail of light shields you and the friends near you.', cd: 15, shape: 'ward', r: 80, shield: [60, 14], last: 3 },
          { id: 'jong', name: 'Serbuan Jong', text: 'A great ship rushes ahead and knocks everyone up.', cd: 52, shape: 'line', range: 120, r: 24, wait: 0.45,
            dmg: [140, 22, 0.75], stun: 0.9 }
        ]
      },
      damit: {
        name: 'Pak Damit', short: 'Pak Damit', role: 'Marksman', title: 'the cannon master of Kampong Ayer', level: 'Medium', job: 'bottom', phase: 9,
        build: ['busur', 'keris', 'lembing', 'rantai', 'kitab'], spell: 'langkah',
        hp: [575, 68], power: [59, 6.15], def: [15, 2], rate: 0.86, range: 103, speed: 76, shot: 360,
        passive: { name: 'Peluru Pecah', text: 'Every fourth shot bursts and hits those around.', every: 4, splash: 32, spread: 0.6 },
        skills: [
          { id: 'berantai', name: 'Peluru Berantai', text: 'Two balls on a chain. They slow whoever they catch.', cd: 9, shape: 'bolt', range: 118, width: 13, speed: 380,
            dmg: [75, 11, 0.7], slow: 0.4, slowFor: 1.5 },
          { id: 'tong', name: 'Tong Bedil', text: 'Lay up to 5. They blow up near a hero, or at a click. Close ones add up.', cd: 6, shape: 'lob', trap: true, stack: 5, range: 85, r: 36, wait: 0.4, last: 30,
            dmg: [55, 7, 0.4], stun: 0.5 },
          { id: 'dentum', name: 'Meriam Kampong Ayer', text: 'Fire across the map. Far shots weaken and spare foes in their fountain.', cd: 55, shape: 'bolt', range: 1900, full: 240, half: 1200, width: 13, speed: 470, pierce: true, push: 26,
            dmg: [160, 25, 0.95] }
        ]
      },
      santubong: {
        name: 'Puteri Santubong', short: 'Santubong', role: 'Support', title: 'the weaving princess', level: 'Medium', job: 'bottom2', phase: 9,
        build: ['kitab', 'loket', 'jamu', 'gelang', 'terompah'], spell: 'penawar',
        hp: [610, 67], power: [46, 5.4], def: [17, 2], rate: 0.80, range: 88, speed: 79, shot: 260,
        passive: { name: 'Sulaman', text: 'After a skill, the friend nearest her gets a small shield.', gift: [18, 5], near: 110, last: 3 },
        skills: [
          { id: 'benang', name: 'Benang Emas', text: 'A golden thread ties the first enemy to the ground.', cd: 9.5, shape: 'bolt', range: 112, width: 9, speed: 320, dmg: [60, 9, 0.5], bind: 1 },
          { id: 'kain', name: 'Kain Pelindung', text: 'A cloth round the friend who needs it most: a shield, and quick feet.', cd: 11.5, shape: 'heal', range: 105, veil: [60, 12, 0.38], last: 3.5, haste: 0.2, hasteFor: 2 },
          { id: 'tenun', name: 'Tenunan Agung', text: 'A great web ties every enemy in it, and heals friends.', cd: 55, shape: 'lob', range: 110, r: 54, wait: 0.45, last: 3, ticks: 6, lay: true,
            dmg: [110, 18, 0.7], bind: 1.3, mend: [55, 11, 0.42] }
        ]
      },
      sejinjang: {
        name: 'Puteri Sejinjang', short: 'Sejinjang', role: 'Tank', title: 'the princess who pounds rice', level: 'Easy', job: 'top', phase: 9,
        build: ['gelang', 'perisai', 'landak', 'loket', 'jamu'], spell: 'lari',
        hp: [845, 102], power: [48, 5.2], def: [27, 4], rate: 0.80, range: 26, speed: 76,
        passive: { name: 'Lesung Berat', text: 'Every fourth hit stuns for a moment.', every: 4, daze: 0.35 },
        skills: [
          { id: 'belah', name: 'Hentak Antan', text: 'The pestle hits the ground. It cracks in a line and stuns.', cd: 10, shape: 'line', range: 84, r: 20, wait: 0.3, dmg: [65, 10, 0.55], stun: 0.5 },
          { id: 'tampi', name: 'Tampi', text: 'She winnows her enemies away like husks, and gets a shield.', cd: 13.5, shape: 'cone', range: 72, half: 0.7, dmg: [45, 7, 0.35], push: 34, guard: [80, 16], last: 3 },
          { id: 'lesung', name: 'Lesung Gergasi', text: 'A giant mortar. The pestle comes down on it three times.', cd: 59, shape: 'lob', range: 100, r: 48, wait: 0.6, last: 1.2, ticks: 3, pound: 0.35, dmg: [165, 27, 0.8] }
        ]
      },
      ledang: {
        name: 'Puteri Gunung Ledang', short: 'Ledang', role: 'Support', title: 'the princess of the mountain', level: 'Medium', job: 'bottom2', phase: 9,
        build: ['kitab', 'jamu', 'loket', 'gelang', 'terompah'], spell: 'penawar',
        hp: [600, 66], power: [46, 5.4], def: [16, 2], rate: 0.82, range: 90, speed: 80, shot: 270,
        passive: { name: 'Bunga Ledang', text: 'Every third flower heals the friend near her who needs it most.', every: 3, bloom: [12, 3.5], near: 110 },
        skills: [
          { id: 'jambatan', name: 'Jambatan Emas', text: 'A bridge of gold. It hurts enemies; friends on it run faster and heal.', cd: 12, shape: 'line', range: 115, r: 15, wait: 0.2, last: 2.5, ticks: 5, lay: true, fast: 0.3,
            dmg: [60, 9, 0.5], slow: 0.3, slowFor: 1.5, mend: [25, 5, 0.15] },
          { id: 'embun', name: 'Embun Pagi', text: 'Morning dew heals you and all friends near you.', cd: 13.4, shape: 'heal', all: true, range: 95, heal: [42, 8.5, 0.28] },
          { id: 'kabus', name: 'Kabus Gunung', text: 'Mountain mist. Friends in it are hidden and heal. Enemies in it are slow.', cd: 62, shape: 'slam', free: true, r: 78, wait: 0.3, last: 4, ticks: 8, lay: true, mist: true,
            dmg: [60, 10, 0.4], slow: 0.35, slowFor: 0.7, mend: [120, 22, 0.7] }
        ]
      },
      naga: {
        name: 'Naga Kecil', short: 'Naga', role: 'Marksman', title: 'the little dragon of the lake', level: 'Medium', job: 'bottom', phase: 9,
        build: ['busur', 'keris', 'rantai', 'lembing', 'selendang'], spell: 'lari',
        hp: [575, 67], power: [57, 6.1], def: [14, 2], rate: 0.95, range: 100, speed: 78, shot: 330,
        passive: { name: 'Air Pasang', text: 'You do 15% more harm to slowed enemies.', tide: 0.15 },
        skills: [
          { id: 'pancut', name: 'Pancutan Air', text: 'A jet of water goes through everyone, pushes and slows.', cd: 8.4, shape: 'bolt', range: 118, width: 13, speed: 360, pierce: true, push: 16, dmg: [65, 10, 0.65], slow: 0.35, slowFor: 1.5 },
          { id: 'selam', name: 'Selam', text: 'Dive under, where nothing hits you, and come up somewhere else.', cd: 13, shape: 'leap', away: true, range: 70, r: 30, time: 0.38, dmg: [45, 8, 0.4], slow: 0.3, slowFor: 1.2 },
          { id: 'ombak', name: 'Ombak Besar', text: 'A great wave carries everyone along.', cd: 52, shape: 'bolt', range: 120, width: 34, speed: 190, pierce: true, push: 48, dmg: [140, 23, 0.85], stun: 0.35 }
        ]
      },
      tanggang: {
        name: 'Si Tanggang', short: 'Tanggang', role: 'Mage', title: 'the captain who became stone', level: 'Medium', job: 'mid', phase: 9,
        build: ['kitab', 'keris', 'loket', 'lembing', 'jamu'], spell: 'langkah',
        hp: [625, 70], power: [55, 7.5], def: [16, 2.2], rate: 0.76, range: 90, speed: 77, shot: 285,
        passive: { name: 'Sumpahan', text: 'Whoever his skills hit takes 10% more harm from everyone for 3 s.', curse: [0.1, 3] },
        skills: [
          { id: 'karang', name: 'Karang Tajam', text: 'Coral shoots out of the ground and stuns.', cd: 6.8, shape: 'lob', range: 105, r: 27, wait: 0.4, dmg: [80, 12, 0.7], stun: 0.5 },
          { id: 'jadibatu', name: 'Jadi Batu', text: 'As stone you heal and nobody can attack you. Then it explodes.', cd: 18, shape: 'slam', r: 58, wait: 1.3, stone: true, rest: [0.2, 4], dmg: [60, 10, 0.55], slow: 0.35, slowFor: 1.5 },
          { id: 'sumpah', name: 'Sumpah Batu', text: 'His old curse turns everyone in front of him to stone.', cd: 50, shape: 'line', range: 110, r: 30, wait: 0.4, dmg: [122, 18, 0.72], stun: 1, petrify: true }
        ]
      },
      bongsu: {
        name: 'Puteri Bongsu', short: 'Bongsu', role: 'Support', title: 'the youngest of the seven sisters', level: 'Medium', job: 'bottom2', phase: 9,
        build: ['kitab', 'gelang', 'jamu', 'loket', 'terompah'], spell: 'penawar',
        hp: [570, 61], power: [45, 5.1], def: [16, 2], rate: 0.82, range: 90, speed: 80, shot: 265,
        passive: { name: 'Arus Tenang', text: 'Skills of friends near you are ready again 8% sooner.', aura: 90, quick: 0.08 },
        skills: [
          { id: 'kolam', name: 'Kolam Mayang', text: 'Palm blossom makes a pool. It splashes enemies and heals friends.', cd: 10.5, shape: 'lob', range: 105, r: 36, wait: 0.35, last: 2.5, ticks: 5, lay: true, dmg: [54, 8, 0.45], mend: [35, 7, 0.3] },
          { id: 'lagu', name: 'Lagu Laut', text: 'Her song reaches the first enemy. They walk to her.', cd: 13.5, shape: 'bolt', range: 112, width: 11, speed: 250, dmg: [50, 8, 0.45], charm: 1 },
          { id: 'beradik', name: 'Tujuh Beradik', text: 'Her sisters dance round her. They heal friends, and hurt and slow enemies.', cd: 61, shape: 'slam', free: true, follow: true, r: 62, wait: 0.2, last: 5, ticks: 10,
            dmg: [130, 21, 0.7], slow: 0.25, slowFor: 0.7, mend: [78, 14, 0.42] }
        ]
      },
      maya: {
        name: 'Maya', short: 'Maya', role: 'Mage', title: 'the laugh in the dark', level: 'Hard', job: 'mid', phase: 9,
        build: ['kitab', 'keris', 'loket', 'lembing', 'terompah'], spell: 'langkah',
        hp: [690, 78], power: [63.5, 8.8], def: [17, 2.4], rate: 0.76, range: 90, speed: 77, shot: 275,
        passive: { name: 'Gema Tawa', text: 'Enemy heroes near you walk 8% slower.', dread: 0.08, near: 75 },
        skills: [
          { id: 'hilai', name: 'Hilai Tawa', text: 'A laugh that frightens. Everyone before you runs away.', cd: 8, shape: 'cone', range: 78, half: 0.6, dmg: [72, 11, 0.65], fear: 1.1 },
          { id: 'hilang', name: 'Hilang Sekejap', text: 'Gone, and at once somewhere else, even past trees.', cd: 10, shape: 'leap', away: true, range: 80, r: 30, time: 0.18, dmg: [45, 8, 0.4] },
          { id: 'jerit', name: 'Jeritan Malam', text: 'A scream sends everyone round you running.', cd: 51, shape: 'slam', r: 78, wait: 0.4, dmg: [138, 22, 0.85], fear: 1.3 }
        ]
      },
      sekawan: {
        name: 'Kudin, Leman & Sani', short: 'Sekawan', role: 'Trickster', title: 'three friends who take turns: a Tank, a Fighter and a Mage', level: 'Hard', job: 'roam', phase: 9,
        build: ['keris', 'gelang', 'kitab', 'selendang', 'lembing'], spell: 'lari',
        hp: [725, 84], power: [54, 6.8], def: [17, 2], rate: 0.86, range: 80, speed: 83, shot: 285,
        passive: { name: 'Setia Kawan', text: 'Low on health? Your friends give you a shield and quick feet. Every 40 s.', rescue: { below: 0.35, shield: [60, 13], last: 3, haste: 0.2, every: 40 } },
        // One of them is on the field, and the player says who (S.swap). They share their health, items, level and ultimate. What is here is theirs alone,
        // everything else is as above. Each has two skills, with cooldowns that go on while he waits
        friends: [
          { key: 'kudin', name: 'Kudin', role: 'Tank', says: 'Stands in front. Smoke and a shield.', power: [47, 5.6], def: [31, 3.9], rate: 0.86, range: 22, speed: 80, shot: 0, skills: [
            { id: 'asap', name: 'Gelang Asap', text: 'A ring of smoke slows everyone round Kudin, and shields him.', cd: 9, shape: 'slam', free: true, r: 50, wait: 0.15, dmg: [48, 7, 0.35], slow: 0.35, slowFor: 1.5, guard: [55, 10], keep: 3 },
            { id: 'rempuh', name: 'Rempuh', text: 'Kudin charges with his shoulder and pushes everyone away.', cd: 11.5, shape: 'dash', range: 64, width: 16, time: 0.2, push: 30, dmg: [52, 8, 0.4] }] },
          { key: 'leman', name: 'Leman', role: 'Fighter', says: 'Hits hard, close by.', power: [60, 7.6], def: [21, 2.7], rate: 0.98, range: 24, speed: 86, shot: 0, skills: [
            { id: 'durian', name: 'Baling Durian', text: 'A heavy durian lands and stuns.', cd: 9.3, shape: 'lob', range: 96, r: 26, wait: 0.36, dmg: [58, 9, 0.5], stun: 0.4 },
            { id: 'luruh', name: 'Durian Luruh', text: 'Leman leaps and smashes the ground, even past trees.', cd: 9.5, shape: 'leap', range: 74, r: 32, time: 0.24, dmg: [64, 10, 0.55] }] },
          { key: 'sani', name: 'Sani', role: 'Mage', says: 'Songs from far away, and a song that heals.', power: [49, 6.2], def: [13, 1.8], rate: 0.82, range: 86, speed: 81, shot: 285, skills: [
            { id: 'nada', name: 'Nada Tinggi', text: 'A high note flies through everyone in its way.', cd: 8.4, shape: 'bolt', range: 128, width: 12, speed: 330, pierce: true, dmg: [57, 8.8, 0.55] },
            { id: 'sorak', name: 'Lagu Semangat', text: 'A song that heals every friend near Sani, and himself.', cd: 16, shape: 'heal', all: true, range: 90, heal: [34, 7, 0.24] }] }
        ],
        skills: [   // for whoever puts them into a hero of their own
          { id: 'mantera', name: 'Tiga Mantera', text: 'Press 3 times: smoke slows, a durian stuns, a song heals.', cd: 14.6, again: 3.5, gap: 0.45, parts: [
            { id: 'asap', shape: 'lob', range: 92, r: 30, wait: 0.12, dmg: [24, 4, 0.2], slow: 0.35, slowFor: 1.4 },
            { id: 'durian', shape: 'lob', range: 100, r: 26, wait: 0.36, dmg: [34, 5.5, 0.28], stun: 0.3 },
            { id: 'sorak', shape: 'heal', all: true, range: 90, heal: [28, 6, 0.2] }] },
          { id: 'rempuh', name: 'Tolak Ramai-ramai', text: 'Shoulder to shoulder, they run and push everyone away.', cd: 13.2, shape: 'dash', range: 60, width: 16, time: 0.2, push: 30, dmg: [46, 7, 0.35] },
          { id: 'empat', name: 'Tiga Sekawan', text: 'All three strike as one. Then they fight beside you: every blow is three.', cd: 64, shape: 'lob', range: 105, r: 44, wait: 0.5, last: 5, follow: true, join: 0.5, dmg: [130, 20, 0.7], stun: 0.5 }
        ]
      },
      kelam: {
        name: 'Si Kelam', short: 'Kelam', role: 'Trickster', title: 'the shadow that eats light', level: 'Hard', job: 'roam', phase: 9,
        build: ['keris', 'selendang', 'gelang', 'rantai', 'lembing'], spell: 'langkah',
        hp: [775, 91], power: [59, 7.8], def: [22, 2.7], rate: 1.00, range: 22, speed: 88,
        passive: { name: 'Anak Malam', text: 'At night you hit 8% harder and run 6% faster.', night: 0.08, swift: 0.06 },
        skills: [
          { id: 'telan', name: 'Telan Cahaya', text: 'Bite the light out of everyone before you. It heals you.', cd: 7, shape: 'cone', range: 58, half: 0.75, dmg: [72, 11, 0.65], sip: 0.5 },
          { id: 'larut', name: 'Larut', text: 'Melt into your shadow. You are quick, and your next blow is hard.', cd: 12, shape: 'self', hide: 1.6, fast: 0.3, last: 2.4, ambush: 0.7 },
          { id: 'gelap', name: 'Gelap Gelita', text: 'Darkness on the ground. Enemies in it cannot use skills.', cd: 48, shape: 'slam', free: true, r: 70, wait: 0.3, last: 3.5, ticks: 7, dmg: [140, 23, 0.8], mute: true }
        ]
      },
      bualang: {
        name: 'Sang Bualang', short: 'Bualang', role: 'Mage', title: 'the wind that rides a kite', level: 'Medium', job: 'mid', phase: 2,
        build: ['kitab', 'gelang', 'keris', 'terompah', 'lembing'], spell: 'langkah',
        hp: [600, 65.5], power: [49, 6.2], def: [15, 2], rate: 0.80, range: 88, speed: 80, shot: 270,
        passive: { name: 'Angin Belakang', text: 'Friends near you walk faster.', aura: 80, breeze: 0.05 },
        skills: [
          { id: 'tiupan', name: 'Tiupan', text: 'A gust that pushes everyone back.', cd: 8.2, shape: 'bolt', range: 110, width: 13, speed: 320, pierce: true,
            dmg: [50, 8.5, 0.5], push: 25 },
          { id: 'pusaran', name: 'Pusaran', text: 'A fast whirlwind sucks enemies in and throws them into the air.', cd: 19.2, shape: 'drift', range: 120, r: 28, last: 1.6, rest: 0.6,
            dmg: [40, 6, 0.3], stun: 0.7, draw: 78, pull: 95, carry: 110 },
          { id: 'ribut', name: 'Ribut', text: 'A storm that hurts and slows a wide circle.', cd: 58, shape: 'lob', range: 110, r: 55, wait: 0.25, last: 2, ticks: 6,
            dmg: [110, 17, 0.65], slow: 0.3, slowFor: 0.6 }
        ]
      }
    }
  };
  // each part of such a skill is a whole skill, with the name and the cooldown of the skill it belongs to
  LC.MobaData.order.forEach(function (kind) {
    LC.MobaData.heroes[kind].skills.forEach(function (sk) {
      if (!sk.parts) return;
      var all = Object.assign({}, sk); delete all.parts;
      sk.parts = sk.parts.map(function (p, i) { return Object.assign({}, all, p, { part: i }); });
      ['shape', 'range', 'width', 'time', 'reach', 'half', 'dmg'].forEach(function (k) { if (sk.parts[0][k] !== undefined) sk[k] = sk.parts[0][k]; });
    });
    // each of the friends is a whole hero: what is his own, and the rest as it stands above. The ultimate is the same for all
    var H = LC.MobaData.heroes[kind], all = H.friends && Object.assign({}, H, { friends: null });
    if (all) H.friends = H.friends.map(function (f) { return Object.assign({}, all, f, { skills: f.skills.concat(H.skills[2]) }); });
  });
})(window.LC);
