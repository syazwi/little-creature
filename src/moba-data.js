/* Lima Pendekar (the 5v5 mode of Gelanggang Rimba): numbers only. docs/gelanggang-moba.md explains them.
 * Damage is written [base, per level, share of Power], as in the plan: 70 + 10/lv + 60%. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  LC.MobaData = {
    step: 1 / 30,
    w: 1600, h: 960,
    times: { wave: 15, waveEvery: 30, income: 20, dusk: 600, end: 780, group: 360, fight: 5, assist: 8, recall: 4 },
    start: 300, income: 1.6, share: 140, sharePart: 0.8, maxLaskar: 72,
    xp: [0, 80, 190, 330, 510, 730, 990, 1290, 1630, 2000],
    unlock: [1, 2, 4],                 // the level that opens Skill 1, Skill 2 and the ultimate
    ko: { finish: 200, share: 200, xp: 40, xpLevel: 14, streak: 3, streakPay: 100, back: 4, backLevel: 1.6 },
    towerPay: 100, towerXp: 80,
    teams: [
      { name: 'Pasukan Sungai', short: 'River', color: 0x79e6da, css: '#79e6da', mark: 'diamond' },
      { name: 'Pasukan Rimba', short: 'Forest', color: 0xff9276, css: '#ff9276', mark: 'circle' }
    ],
    // lane soldiers: health and power grow by a share of the first value each minute
    laskar: {
      spear: { hp: 320, power: 14, def: 0, rate: 1.0, range: 18, speed: 42, r: 6 },
      pipe: { hp: 210, power: 20, def: 0, rate: 0.9, range: 80, speed: 42, r: 6, shot: 230 }
    },
    laskarGrow: { hp: 0.08, power: 0.06 }, siege: 3, wave: ['spear', 'spear', 'spear', 'pipe'],
    laskarPay: { xp: 30, manik: 12, last: 8 },
    towers: {
      outer: { hp: 1600, def: 40, power: 110, grow: 8, range: 110, r: 12 },
      inner: { hp: 2100, def: 50, power: 110, grow: 8, range: 110, r: 12 },
      core: { hp: 3300, def: 40, power: 90, grow: 8, range: 110, r: 22 }
    },
    towerRamp: 0.25, towerRampMax: 1.5, alone: 0.35,   // heroes without laskar do 35% to a tower
    jobs: {
      top: { name: 'Top', lane: 0 }, mid: { name: 'Middle', lane: 1 }, bottom: { name: 'Bottom', lane: 2 },
      bottom2: { name: 'Bottom', lane: 2 }, roam: { name: 'Roam', lane: -1 }
    },
    jobOrder: ['top', 'mid', 'bottom', 'bottom2', 'roam'],
    order: ['badang', 'belalang', 'lampai', 'semaun', 'pelita', 'kancil', 'kesuma', 'bualang'],
    // Skills: shape is how the simulation runs it (moba-sim.js) and how the aim is drawn (scenes/Moba.js).
    //   bolt: flies `range`, hits within `width`; pierce goes through everyone. cone: `range` long, `half` radians each side.
    //   lob: a circle of `r` within `range`; wait before it lands, or `last` seconds in `ticks` parts. slam: a circle round you.
    //   hop: jump back `range` and leave a trap. self: on yourself.
    heroes: {
      badang: {
        name: 'Badang', short: 'Badang', role: 'Tank', title: 'the strongman of the river', level: 'Easy', job: 'top', phase: 1,
        hp: [900, 110], power: [48, 5], def: [30, 4], rate: 0.80, range: 22, speed: 76,
        passive: { name: 'Kulit Batu', text: 'After 6 seconds unhurt, the next hit does half damage.', after: 6, part: 0.5 },
        skills: [
          { id: 'batu', name: 'Lontar Batu', text: 'Throw a boulder that stuns the first enemy.', cd: 9, shape: 'bolt', range: 110, width: 9, speed: 270,
            dmg: [70, 10, 0.6], stun: 0.8 },
          { id: 'besi', name: 'Bahu Besi', text: 'A shield. You cannot be slowed.', cd: 14, shape: 'self', shield: [120, 25], last: 3, steady: true },
          { id: 'bumi', name: 'Angkat Bumi', text: 'Slam the ground and toss everyone near.', cd: 45, shape: 'slam', r: 60, wait: 0.5,
            dmg: [150, 25, 0.8], stun: 0.9 }
        ]
      },
      belalang: {
        name: 'Belalang', short: 'Belalang', role: 'Marksman', title: 'the blowpipe hunter', level: 'Easy', job: 'bottom', phase: 1,
        hp: [570, 65], power: [58, 7], def: [14, 2], rate: 1.00, range: 105, speed: 78, shot: 340,
        passive: { name: 'Damak Berbisa', text: 'Every third attack slows.', every: 3, slow: 0.25, last: 1 },
        skills: [
          { id: 'sumpit', name: 'Sumpit Tembus', text: 'A dart that goes through everyone.', cd: 7, shape: 'bolt', range: 120, width: 8, speed: 420, pierce: true,
            dmg: [75, 11, 0.8] },
          { id: 'undur', name: 'Undur', text: 'Hop away and leave a thorn trap.', cd: 10, shape: 'hop', range: 55, r: 26, last: 5, wait: 0.25,
            dmg: [30, 5, 0.3], slow: 0.4, slowFor: 1.5 },
          { id: 'hujan', name: 'Hujan Damak', text: 'Darts rain on a wide circle.', cd: 50, shape: 'lob', range: 120, r: 45, wait: 0.3, last: 1.5, ticks: 5,
            dmg: [150, 24, 0.9] }
        ]
      },
      lampai: {
        name: 'Nek Lampai', short: 'Lampai', role: 'Mage', title: 'the witch of Pulau Kelam', level: 'Medium', job: 'mid', phase: 1,
        hp: [590, 65], power: [56, 8], def: [14, 2], rate: 0.75, range: 90, speed: 76, shot: 250,
        passive: { name: 'Pedas', text: 'Skills leave pepper that burns heroes.', part: 0.04, last: 3 },
        skills: [
          { id: 'lada', name: 'Serbuk Lada', text: 'Throw pepper in front of you. It slows.', cd: 7, shape: 'cone', range: 85, half: 0.52,
            dmg: [75, 11, 0.7], slow: 0.35, slowFor: 1.2 },
          { id: 'bulatan', name: 'Bulatan Hijau', text: 'A green circle that burns for 3 seconds.', cd: 11, shape: 'lob', range: 100, r: 38, wait: 0.15, last: 3, ticks: 6,
            dmg: [80, 10, 0.7] },
          { id: 'kawah', name: 'Kawah Mendidih', text: 'A cauldron tips over and stuns.', cd: 50, shape: 'lob', range: 115, r: 50, wait: 0.7,
            dmg: [140, 22, 0.9], stun: 0.7 }
        ]
      },
      semaun: { name: 'Awang Semaun', short: 'Semaun', role: 'Fighter', title: 'the swift warrior', level: 'Easy', job: 'top', phase: 2 },
      pelita: { name: 'Pelita', short: 'Pelita', role: 'Support', title: 'your little lantern', level: 'Medium', job: 'bottom2', phase: 2 },
      kancil: { name: 'Sang Kancil', short: 'Kancil', role: 'Trickster', title: 'the clever mousedeer', level: 'Hard', job: 'roam', phase: 2 },
      kesuma: { name: 'Kesuma', short: 'Kesuma', role: 'Fighter', title: 'the silat master', level: 'Medium', job: 'top', phase: 2 },
      bualang: { name: 'Sang Bualang', short: 'Bualang', role: 'Mage', title: 'the wind that rides a kite', level: 'Medium', job: 'mid', phase: 2 }
    }
  };
})(window.LC);
