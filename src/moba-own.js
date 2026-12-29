/* Lima Pendekar: your own hero (Wira Sendiri), and the six looks of the aura.
 *
 * Your own hero is a mix: { body, skills: [first, second, ultimate], cat }. Each of them names one of the eight heroes:
 *   body: whose pictures, whose attack (near or far) and whose passive.
 *   skills: whose first skill, whose second and whose ultimate. A skill keeps its button, so cooldowns and the levels that open them fit.
 *   cat: the category. It gives health, Power, defence and speed, and says what grows with Bangkit.
 * spec() turns a mix into the same kind of numbers as a hero in moba-data.js, so the match, the bots and the screens need to know nothing more.
 *
 * No mix may be a sure winner. So a choice that wins more than the others in matches of bots gives something back, and a weak
 * one gets a little more: bodies in `body`, skills in `other`. Both only count in a mix: the eight heroes stay as they are.
 * Plain data and no Phaser. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, R = D.rise, NEAR = { badang: 1, semaun: 1, kancil: 1, kesuma: 1 }, kept = {};
  var O = D.own = {
    name: 'My Hero', short: 'Own hero', slots: ['First skill', 'Second skill', 'Ultimate'],
    cats: {
      health: { hp: [850, 98], power: [50, 6], def: [20, 3], speed: 80, rate: 1, build: ['gelang', 'jamu', 'perisai', 'keris', 'loket'], job: 'top', text: 'A lot of health. It stays in the fight.' },
      defence: { hp: [785, 92], power: [48, 5.5], def: [30, 4], speed: 78, rate: 1, build: ['perisai', 'gelang', 'landak', 'loket', 'jamu'], job: 'top', text: 'Blows hurt it less.' },
      power: { hp: [840, 97], power: [74, 10], def: [25, 3], speed: 80, rate: 1, build: ['keris', 'kitab', 'lembing', 'rantai', 'gelang'], job: 'mid', text: 'Skills and attacks hurt more.' },
      speed: { hp: [705, 80], power: [55, 7], def: [18, 2], speed: 87, rate: 1.06, build: ['selendang', 'keris', 'rantai', 'gelang', 'lembing'], job: 'roam', text: 'Walks and hits faster.' },
      range: { hp: [825, 95], power: [68, 8.5], def: [23, 2.5], speed: 81, rate: 1.08, reach: 5, build: ['busur', 'keris', 'rantai', 'lembing', 'selendang'], job: 'bottom', text: 'Reaches further.' }
    },
    catOrder: ['health', 'defence', 'power', 'speed', 'range'],
    most: 105,   // no attack reaches further, or towers could be hit from where they do not reach
    // hp, power and rate: as a part of what the category and the body give. def: this much more. range: instead of the body's own.
    // Who has to come close needs health and defence for it, and who hits from afar has less
    body: {
      badang: { hp: 1.31, def: 9, power: 1.15, rate: 1.12 }, semaun: { hp: 1.22, def: 6, power: 1.03 }, kancil: { hp: 1.3, def: 7, power: 1.12, rate: 1.05 }, kesuma: { hp: 1.31, def: 7, power: 1.08 },
      belalang: { hp: 0.75, power: 0.94, rate: 0.9, range: 94 }, lampai: { hp: 0.71, power: 0.9 }, pelita: { hp: 0.73, power: 0.9 }, bualang: { hp: 0.82, power: 0.97 }
    },
    // harm: as a part of what it is. Everything else is the number itself
    other: {
      pusaran: { cd: 27, stun: 0.35, pull: 70, harm: 0.7 }, bumi: { cd: 74, stun: 0.5, harm: 0.8 }, buaya: { cd: 54, stun: 0.6, harm: 0.88 }, cahaya: { cd: 66 },
      batu: { cd: 11 }, sumpit: { cd: 9.5, harm: 0.85 }, lada: { cd: 9.5, harm: 0.86 }, bulatan: { cd: 15, harm: 0.8 }, besi: { cd: 16 },
      undur: { cd: 6.5 }, bayang: { cd: 8, harm: 1.6 }, langkah: { cd: 7.5, harm: 1.3 }, tumbuk: { cd: 6, harm: 1.55 }, sapu: { cd: 7, harm: 1.2 }, janji: { cd: 24, fury: 0.6, drain: 0.4, last: 8 }, kunci: { cd: 22, stun: 1.1, harm: 1.85 }
    }
  };
  function known(k) { return typeof k === 'string' && Object.prototype.hasOwnProperty.call(D.heroes, k) && !!D.heroes[k].hp; }
  // a mix as it came in, made safe. null when it is none
  function clean(q) {
    if (!q || typeof q !== 'object' || !known(q.body) || !Array.isArray(q.skills) || q.skills.length !== 3 || !q.skills.every(known) || O.catOrder.indexOf(q.cat) < 0) return null;
    return { body: q.body, skills: q.skills.slice(), cat: q.cat };
  }
  function id(mix) { return mix.body + '.' + mix.skills.join('.') + '.' + mix.cat; }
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
    var key = id(mix), B = D.heroes[mix.body], C = O.cats[mix.cat], own = O.body[mix.body], near = !!NEAR[mix.body], last;
    if (kept[key]) return kept[key];
    last = D.heroes[mix.skills[2]];
    var s = { own: true, mix: mix, name: O.name, short: O.short, near: near, role: R.gifts[mix.cat].name + ' hero', title: B.passive.text, job: C.job, build: C.build, spell: near ? 'lari' : 'langkah',
      hp: C.hp.map(function (v) { return round(v * (own.hp || 1)); }), power: C.power.map(function (v) { return round(v * (own.power || 1)); }), def: [C.def[0] + (own.def || 0), C.def[1]], speed: C.speed,
      rate: Math.round(B.rate * (own.rate || 1) * C.rate * 100) / 100, range: Math.min(O.most, (own.range || B.range) + (C.reach || 0) * (near ? 1 : 2)), passive: B.passive,
      skills: mix.skills.map(function (h, i) { return other(D.heroes[h].skills[i]); }) };
    if (B.shot) s.shot = B.shot;
    if (last.tiger) s.tiger = last.tiger;
    return kept[key] = s;
  }
  // how much of the fight a mix is expected to be in (see D.rise.pace): between those it is made of
  function pace(mix) { return R.pace[mix.body] * 0.4 + mix.skills.reduce(function (n, k) { return n + R.pace[k]; }, 0) * 0.2; }
  // for the bars where you build it: 0 to 1, against the weakest and the strongest there can be
  function bars(mix) {
    var s = spec(mix), at = function (p) { return p[0] + p[1] * 4.5; }, part = function (v, a, b) { return Math.max(0.06, Math.min(1, (v - a) / (b - a))); };
    return { health: part(at(s.hp), 650, 1700), defence: part(at(s.def), 15, 56), power: part(at(s.power), 55, 128), speed: part(s.speed * (0.6 + 0.4 * s.rate), 62, 92), range: part(s.range, 0, 105) };
  }

  LC.MobaOwn = { clean: clean, id: id, spec: spec, pace: pace, bars: bars, first: { body: 'semaun', skills: ['kancil', 'bualang', 'badang'], cat: 'power' } };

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
