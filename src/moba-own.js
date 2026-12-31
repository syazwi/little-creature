/* Lima Pendekar: your own hero (Wira Sendiri), and the six looks of the aura.
 *
 * Your own hero is a mix: { look, weapon, skills: [first, second, ultimate], cat }.
 *   look: the player as they are in the story, a number of LC.Avatar (hair, outfit and skin). Only to look at. The pictures are in moba-art-wira.js.
 *   weapon: one of ten, five for close up and five from afar (weapons below). It gives the attack and the passive.
 *   skills: whose first skill, whose second and whose ultimate, of all the heroes. A skill keeps its button, so cooldowns and the levels that open them fit.
 *   cat: the category. It gives health, Power, defence and speed, and says what grows with Bangkit.
 * spec() turns a mix into the same kind of numbers as a hero in moba-data.js, so the match, the bots and the screens need to know nothing more.
 *
 * Close up beats afar when both stand face to face: more health, more defence, harder blows and a quicker step. Afar pays for it with reach, so all
 * in all both win about as often. No mix may be a sure winner: a choice that wins more than the others in matches of bots gives
 * something back, and a weak one gets a little more. The skills in `other` only count in a mix: the heroes themselves stay as they are.
 * Plain data and no Phaser. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, R = D.rise, LOOKS = 68, kept = {};   // LOOKS: how many looks LC.Avatar has
  var O = D.own = {
    name: 'My Hero', short: 'Own hero', slots: ['First skill', 'Second skill', 'Ultimate'],
    cats: {
      health: { hp: [870, 100.5], power: [50, 6], def: [20, 3], speed: 80, rate: 1, build: ['gelang', 'jamu', 'perisai', 'keris', 'loket'], job: 'top', text: 'A lot of health. It stays in the fight.' },
      defence: { hp: [800, 94], power: [48, 5.5], def: [30, 4], speed: 78, rate: 1, build: ['perisai', 'gelang', 'landak', 'loket', 'jamu'], job: 'top', text: 'Blows hurt it less.' },
      power: { hp: [840, 97], power: [74, 10], def: [25, 3], speed: 80, rate: 1, build: ['keris', 'kitab', 'lembing', 'rantai', 'gelang'], job: 'mid', text: 'Skills and attacks hurt more.' },
      speed: { hp: [705, 80], power: [55, 7], def: [18, 2], speed: 87, rate: 1.06, build: ['selendang', 'keris', 'rantai', 'gelang', 'lembing'], job: 'roam', text: 'Walks and hits faster.' },
      range: { hp: [805, 92], power: [64.5, 8.1], def: [23, 2.5], speed: 81, rate: 1.08, reach: 5, build: ['busur', 'keris', 'rantai', 'lembing', 'selendang'], job: 'bottom', text: 'Reaches further.' }
    },
    catOrder: ['health', 'defence', 'power', 'speed', 'range'],
    most: 105,   // no attack reaches further, or towers could be hit from where they do not reach
    // hp and power: as a part of what the category gives. def: this much more. rate: attacks a second. shot: how fast it flies.
    // speed: walks this much faster, or nobody close up would ever reach those who shoot and step back
    // pace: how much of the fight it is in (see D.rise.pace). usual: what the MVP expects of it (moba-sim.js)
    weapons: {
      silat: { name: 'Silat', say: 'Fists and feet', near: true, range: 20, rate: 1.05, hp: 1.34, def: 7, power: 1.1, speed: 3, pace: 0.78, usual: 11,
        passive: { name: 'Semangat', text: 'Each hit on a hero makes the next one come faster.', zeal: 0.05, most: 0.25, last: 4 } },
      keris: { name: 'Keris', say: 'A quick, wavy blade', near: true, range: 22, rate: 1.1, hp: 1.32, def: 7, power: 1.05, speed: 3, pace: 0.85, usual: 9,
        passive: { name: 'Tikam', text: 'Every third hit in a row does more.', every: 3, more: 0.3 } },
      parang: { name: 'Parang', say: 'A broad blade', near: true, range: 24, rate: 0.95, hp: 1.32, def: 7, power: 1.17, speed: 3, pace: 0.8, usual: 10.5,
        passive: { name: 'Langkah Laju', text: 'You run faster for 2 seconds after a skill.', haste: 0.15, last: 2 } },
      tombak: { name: 'Tombak', say: 'A long spear', near: true, range: 34, rate: 0.85, hp: 1.28, def: 6, power: 1.13, speed: 3, pace: 0.85, usual: 11,
        passive: { name: 'Kait', text: 'It reaches further. Every third hit slows.', every: 3, slow: 0.25, last: 1 } },
      gada: { name: 'Gada', say: 'A heavy mace', near: true, range: 24, rate: 0.75, hp: 1.34, def: 10, power: 1.38, speed: 3, pace: 0.72, usual: 11,
        passive: { name: 'Kulit Batu', text: 'After 6 seconds unhurt, the next hit does half damage.', after: 6, part: 0.5 } },
      sumpit: { name: 'Sumpit', say: 'A blowpipe', range: 94, rate: 0.9, shot: 340, hp: 0.72, power: 0.88, pace: 1.2, usual: 9.5,
        passive: { name: 'Damak Berbisa', text: 'Every third dart slows.', every: 3, slow: 0.25, last: 1 } },
      panah: { name: 'Panah', say: 'A bow', range: 100, rate: 0.8, shot: 330, hp: 0.73, power: 0.98, pace: 1.2, usual: 12.5,
        passive: { name: 'Anak Panah Tajam', text: 'Every third arrow in a row does more.', every: 3, more: 0.3 } },
      lastik: { name: 'Lastik', say: 'A quick slingshot', range: 88, rate: 1.15, shot: 320, hp: 0.77, power: 0.7, pace: 1.15, usual: 10.5,
        passive: { name: 'Angin Belakang', text: 'Friends near you walk faster.', aura: 80, breeze: 0.05 } },
      seligi: { name: 'Seligi', say: 'Heavy throwing spears', range: 82, rate: 0.62, shot: 290, hp: 0.77, power: 1.18, pace: 1.2, usual: 11,
        passive: { name: 'Pedas', text: 'Skills leave pepper that burns heroes.', part: 0.04, last: 3 } },
      tongkat: { name: 'Tongkat Cahaya', say: 'A staff of light', range: 86, rate: 0.8, shot: 265, hp: 0.82, power: 1.04, pace: 1.1, usual: 12.5,
        passive: { name: 'Hangat', text: 'Friends near you slowly heal.', aura: 70, mend: 0.006 } }
    },
    near: ['silat', 'keris', 'parang', 'tombak', 'gada'], far: ['sumpit', 'panah', 'lastik', 'seligi', 'tongkat'],
    // harm: as a part of what it is. Everything else is the number itself
    other: {
      pusaran: { cd: 27, stun: 0.35, pull: 70, harm: 0.7 }, bumi: { cd: 74, stun: 0.5, harm: 0.8 }, buaya: { cd: 54, stun: 0.6, harm: 0.88 }, cahaya: { cd: 66 },
      batu: { cd: 11 }, sumpit: { cd: 9.5, harm: 0.8 }, lada: { cd: 9.5, harm: 0.86 }, bulatan: { cd: 15, harm: 0.8 }, besi: { cd: 16 },
      undur: { cd: 6.5 }, bayang: { cd: 8, harm: 1.6 }, langkah: { cd: 7.5, harm: 1.2 }, tumbuk: { cd: 6, harm: 1.55 }, sapu: { cd: 7, harm: 1.2 }, janji: { cd: 50, fury: 0.6, drain: 0.4, last: 4, fallback: 8 }, kunci: { cd: 22, stun: 1.1, harm: 1.85 },
      // the heroes of v3.89
      tenun: { cd: 70, bind: 1, harm: 0.78, mend: [45, 9, 0.34] }, setia: { cd: 52, fury: 0.6, drain: 0.4 }, sauh: { cd: 10, harm: 1.25 }, layar: { cd: 12, shield: [75, 17] }, tong: { cd: 14.5, harm: 0.86 }, patah: { cd: 13, harm: 0.92 }, benang: { cd: 10, harm: 0.92 }
    }
  };
  function known(k) { return typeof k === 'string' && Object.prototype.hasOwnProperty.call(D.heroes, k) && !!D.heroes[k].hp; }
  // until v3.84 a mix had the body of one of the eight, not a weapon: this one fights the most like it
  var ONCE = { badang: 'gada', semaun: 'parang', kancil: 'keris', kesuma: 'silat', belalang: 'sumpit', lampai: 'seligi', pelita: 'tongkat', bualang: 'lastik' };
  function armed(k) { return typeof k === 'string' && Object.prototype.hasOwnProperty.call(O.weapons, k); }
  // a mix as it came in, made safe. null when it is none
  function clean(q) {
    if (!q || typeof q !== 'object' || !Array.isArray(q.skills) || q.skills.length !== 3 || !q.skills.every(known) || O.catOrder.indexOf(q.cat) < 0) return null;
    var weapon = armed(q.weapon) ? q.weapon : known(q.body) ? ONCE[q.body] : null;
    return weapon && { look: Number.isInteger(q.look) && q.look >= 0 && q.look < LOOKS ? q.look : 0, weapon: weapon, skills: q.skills.slice(), cat: q.cat };
  }
  function id(mix) { return mix.weapon + '.' + mix.skills.join('.') + '.' + mix.cat; }   // what it can do: the look is not part of it
  function kind(mix) { return 'wira_' + mix.weapon + '_' + mix.look; }   // the name of its pictures (moba-art-wira.js), and its h.kind in a match
  function round(v) { return Math.round(v * 10) / 10; }
  // a skill as it is in a mix. Three moves in one: each of them
  function other(sk) {
    var q = O.other[sk.id], s, k;
    if (!q) return sk;
    s = Object.assign({}, sk);
    for (k in q) if (k !== 'harm') s[k] = q[k];
    if (q.harm && sk.dmg) s.dmg = sk.dmg.map(function (v) { return Math.round(v * q.harm * 100) / 100; });
    if (sk.parts) s.parts = sk.parts.map(function (p) { return other(p); });
    return s;
  }
  function spec(mix) {
    var key = id(mix), B = O.weapons[mix.weapon], C = O.cats[mix.cat], near = !!B.near, last;
    if (kept[key]) return kept[key];
    last = D.heroes[mix.skills[2]];
    var s = { own: true, weapon: mix.weapon, name: O.name, short: O.short, near: near, role: R.gifts[mix.cat].name + ' hero', title: B.passive.text, job: C.job, build: C.build, spell: near ? 'lari' : 'langkah',
      hp: C.hp.map(function (v) { return round(v * B.hp); }), power: C.power.map(function (v) { return round(v * B.power); }), def: [C.def[0] + (B.def || 0), C.def[1]], speed: C.speed + (B.speed || 0),
      rate: Math.round(B.rate * C.rate * 100) / 100, range: Math.min(O.most, B.range + (C.reach || 0) * (near ? 1 : 2)), passive: B.passive,
      skills: mix.skills.map(function (h, i) { return other(D.heroes[h].skills[i]); }) };
    if (B.shot) s.shot = B.shot;
    if (last.tiger) s.tiger = last.tiger;
    return kept[key] = s;
  }
  // how much of the fight a mix is expected to be in (see D.rise.pace): between those it is made of
  function pace(mix) { return O.weapons[mix.weapon].pace * 0.4 + mix.skills.reduce(function (n, k) { return n + R.pace[k]; }, 0) * 0.2; }
  // for the bars where you build it: 0 to 1, against the weakest and the strongest there can be
  function bars(mix) {
    var s = spec(mix), at = function (p) { return p[0] + p[1] * 4.5; }, part = function (v, a, b) { return Math.max(0.06, Math.min(1, (v - a) / (b - a))); };
    return { health: part(at(s.hp), 650, 1700), defence: part(at(s.def), 15, 56), power: part(at(s.power), 55, 128), speed: part(s.speed * (0.6 + 0.4 * s.rate), 62, 97), range: part(s.range, 0, 105) };
  }

  LC.MobaOwn = { clean: clean, id: id, kind: kind, spec: spec, pace: pace, bars: bars, first: { look: 0, weapon: 'keris', skills: ['kancil', 'bualang', 'badang'], cat: 'power' } };

  // ------------------------------------------------------------------ the aura's look. The colour is the category's, and it grows with every win, whatever the look
  R.styles = {
    crown: { name: 'Lightning Crown', text: 'A crown and lightning bolts', gain: 'crown' },
    flame: { name: 'Flame Surge', text: 'Fire that grows taller', gain: 'fire' },
    ribbon: { name: 'Spirit Ribbons', text: 'Bands of light wind round you', gain: 'ribbon' },
    halo: { name: 'Guardian Halo', text: 'A ring of stones behind you', gain: 'halo' },
    sparks: { name: 'Orbiting Sparks', text: 'Small stars circle you', gain: 'circle' },
    rings: { name: 'Pulsing Rings', text: 'Rings rise from the ground', gain: 'rings' }
  };
  R.styleOrder = ['crown', 'flame', 'ribbon', 'halo', 'sparks', 'rings'];
  LC.MobaOwn.style = function (v) { return R.styleOrder.indexOf(v) >= 0 ? v : 'crown'; };
})(window.LC);
