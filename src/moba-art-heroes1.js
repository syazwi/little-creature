/* Lima Pendekar: four heroes from the story. Hang Tuah of Gunung Ledang, Laksamana Kebo Taruna, Pak Damit of Kampong Ayer and
 * Puteri Santubong. They look as they do in their chapters. How a person is drawn: moba-art-cast.js; poses: as in moba-art-wira.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var K = LC.MobaCast, X = K.wear, P = LC.MobaArt.pen, G = P.GEAR, W1 = P.W1, W2 = P.W2, ST = P.ST, DIAG = [0.7071, -0.7071];

  // ------------------------------------------------------------------ Hang Tuah: a gold tanjak, a grey beard, blue and gold, a keris with seven waves
  var KERIS = P.POSES.keris;
  var tuah = {
    skin: '#b9774a', dark: '#8f5636', light: '#d69a6a', brow: '#8d8a94', sleeve: ['#2f4a86', '#20305c'], cuff: '#e9c46a', shine: ['#fff3c0', '#ffd166'], end: 15, gear: G.keris,
    low: function (p, o) { X.trousers(p, o, { a: '#2a4078', b: '#1c2a52', boot: '#5a3a2c', boot2: '#3c2620' }); },
    coat: function (p, o) {
      X.shirt(p, o, { a: '#20305c', b: '#2f4a86', c: '#5f7fc0' }); p.line(o.sx + 2, o.sy, o.sx + 3, o.sy + 4, '#e9c46a'); p.px(o.sx + 1, o.sy + 1, '#e9c46a');
      p.poly([[o.x - 6, o.hip - 2], [o.x + 6, o.hip - 2], [o.x + 7, o.hip + 4], [o.x + 1, o.hip + 5], [o.x - 6, o.hip + 3]], '#9c2f34'); p.line(o.x - 6, o.hip + 3, o.x + 1, o.hip + 5, '#e9c46a'); p.line(o.x + 1, o.hip + 5, o.x + 7, o.hip + 4, '#e9c46a');   // a short songket round the hips
      p.px(o.x - 3, o.hip + 1, '#e9c46a'); p.px(o.x + 1, o.hip + 2, '#e9c46a'); p.px(o.x + 4, o.hip + 1, '#e9c46a'); X.sash(p, o, '#d9a441', '#ffe08a', 6, 3);
    },
    hair: function (p, x, y) { p.ell(x - 1, y - 1.6, 7.6, 7, '#6d6672'); p.rect(x - 8, y - 1, 4, 5, '#5a5460'); },
    beard: function (p, x, y) { p.poly([[x - 4, y + 2], [x - 1, y + 3], [x + 1, y + 3], [x + 7, y + 3], [x + 7, y + 6], [x + 4, y + 9], [x, y + 8], [x - 3, y + 6]], '#a9a5b2'); p.line(x, y + 7, x + 4, y + 8, '#8a8694'); p.rect(x + 1, y + 3, 6, 1, '#cfccd6'); p.rect(x + 3, y + 5, 2, 1, '#7a4636'); },
    hat: function (p, x, y, q) { X.tanjak(p, x, y, { a: '#b0782a', b: '#e2ad45', c: '#ffe08a', d: '#8f3a30', e: '#ffd98a' }, q.hs); }
  };
  K.add('tuah', {
    poses: K.only(KERIS, {
      stand: [{ b: 1, f: [[-7, 0], [5, 0]], n: [11, 2], r: [-8, 6], w: [0.5, -0.87], two: 0 }, { b: 2, f: [[-7, 0], [5, 0]], n: [11, 2], r: [-8, 6], w: [0.55, -0.84], two: 0 }],
      // Patah Serangan: the blade across, and the open hand before it. Then round, low and fast
      castb: [{ l: -1, b: 4, f: [[-9, 0], [7, 0]], n: [8, -4], r: [11, 2], w: [-0.12, -1], m: 'fight', glow: 1 }, { l: 6, b: 4, f: [[-13, 0], [9, 0]], n: [14, 2], r: [-9, 0], w: [1, 0.12], arc: [-2.3, 0.9, 27], flat: 1, pow: 1, m: 'fight', hs: 3 }],
      // Sumpah Setia: he sets his feet, and lifts the blade before his face
      ult: [{ b: 5, l: -1, f: [[-9, 0], [7, 0]], n: [5, 4], r: [7, 5], w: [0.1, -1], m: 'fight', glow: 1 }, { y: 1, b: 0, f: [[-6, 0], [5, 0]], n: [6, -7], r: [4, -1], w: [0.05, -1], m: 'fight', glow: 3, hs: -2 }, { l: 2, b: 3, f: [[-10, 0], [8, 0]], n: [12, -1], r: [-8, 3], w: [0.9, -0.42], m: 'fight', glow: 2, hs: 2 }]
    }),
    draw: K.human(tuah), face: K.portrait(tuah), stride: 38, blow: 'stab', close: 1, color: 0x9fd0ff, light: [0xffd166, 0xffffff], like: 'semaun',
    strokes: [['thrust', 32, 1, 9], ['cut', 28, -1, 6], ['cut', 31, 1, 8]]
  });

  // ------------------------------------------------------------------ Laksamana Kebo Taruna: a crown of gold, broad shoulders, and the anchor of his jong
  function anchor(p, h, d) {   // held by the shaft. Two flukes, a crossbar and a ring
    P.seg(p, h, d, -7, 15, '#4d5666', 3); P.seg(p, h, d, -7, 15, '#8d9bb0', 1, -0.8); P.seg(p, h, d, -3, -2.6, '#7a4a2c', 2, -4); P.seg(p, h, d, -3, -2.6, '#a06a40', 2, 4); P.seg(p, h, d, -3, -2.7, '#7a4a2c', 2, 0);
    var a = P.at(h, d, 16, 0), b = P.at(h, d, 12.5, 7), c = P.at(h, d, 12.5, -7), e = P.at(h, d, 7.5, 9), f = P.at(h, d, 7.5, -9), i, u;
    p.line(a[0], a[1], b[0], b[1], '#4d5666', 3); p.line(a[0], a[1], c[0], c[1], '#4d5666', 3); p.line(b[0], b[1], e[0], e[1], '#4d5666', 2); p.line(c[0], c[1], f[0], f[1], '#4d5666', 2);
    p.poly([P.at(h, d, 5, 10), P.at(h, d, 10, 10.5), P.at(h, d, 9.5, 5.5)], '#8d9bb0'); p.poly([P.at(h, d, 5, -10), P.at(h, d, 10, -10.5), P.at(h, d, 9.5, -5.5)], '#c3cedb'); P.dot(p, h, d, 15.5, 0, 2, '#dfe8f2');
    for (i = 0; i < 7; i++) { u = P.at(h, d, -9 + Math.cos(i * 0.9) * 2.6, Math.sin(i * 0.9) * 2.6); p.rect(Math.round(u[0]), Math.round(u[1]), 1, 1, '#e9c46a'); }
  }
  var CLUB = P.POSES.gada, SWINGS = {};
  Object.keys(CLUB).forEach(function (k) { if (/attack|big|ko|hurt/.test(k)) SWINGS[k] = CLUB[k].map(function (q) { return q.w[1] > 0.2 ? Object.assign({}, q, { w: [(q.w[0] < 0 ? -1 : 1) * (k === 'hurt' ? 0.8 : 0.98), k === 'hurt' ? 0.3 : k === 'ko' ? -0.2 : 0.16], n: [q.n[0], Math.min(q.n[1], k === 'ko' ? 5 : 4)] }) : q; }); });   // so wide a thing would go into the ground
  var taruna = {
    skin: '#8a5436', dark: '#663a28', light: '#a86c48', brow: '#1f1418', stern: 1, leg: 9, torso: 10, sh: 7, arm: 4, reach: 6.6, sleeve: [null, null], band: '#e9c46a', shine: ['#dff6ff', '#8fdbe0'], end: 14, gear: anchor,
    low: function (p, o) { X.trousers(p, o, { a: '#3a2430', b: '#281820', boot: '#7a4a30', boot2: '#5a3424', w: 5, long: 4.8, shin: ['#8a5436', '#663a28'] }); },
    coat: function (p, o) {
      X.shirt(p, o, { a: '#663a28', b: '#8a5436', c: '#a86c48', w: 7, v: 5 }); p.line(o.sx + 1, o.sy + 4, o.sx + 5, o.sy + 4, '#663a28'); p.line(o.sx + 2, o.sy + 5, o.sx + 2, o.sy + 8, '#74452e');   // a bare chest
      p.poly([[o.sx - 3, o.sy], [o.sx + 6, o.sy], [o.sx + 4, o.sy + 3], [o.sx + 1, o.sy + 4], [o.sx - 1, o.sy + 3]], '#e9c46a'); p.rect(o.sx + 1, o.sy + 2, 2, 2, '#e0463c'); p.line(o.sx - 2, o.sy + 1, o.sx + 4, o.sy + 1, '#fff0b0');
      p.line(o.sx - 6, o.sy + 1, o.x + 4, o.hip - 3, '#b3282e', 3); p.line(o.sx - 5, o.sy + 1, o.x + 5, o.hip - 4, '#e0564a');   // a sash over the shoulder
      p.poly([[o.x - 7, o.hip - 3], [o.x + 7, o.hip - 3], [o.x + 9, o.hip + 5], [o.x + 2, o.hip + 7], [o.x - 8, o.hip + 5]], '#8f1f2a'); p.line(o.x - 8, o.hip + 5, o.x + 2, o.hip + 7, '#e9c46a'); p.line(o.x + 2, o.hip + 7, o.x + 9, o.hip + 5, '#e9c46a');
      [[-5, 1], [-1, 3], [3, 1], [6, 3]].forEach(function (u) { p.rect(o.x + u[0], o.hip + u[1], 1, 2, '#e0564a'); }); X.sash(p, o, '#c98f2e', '#ffe08a', 7, 4); p.rect(o.x + 1, o.hip - 4, 3, 3, '#fff0b0'); p.px(o.x + 2, o.hip - 3, '#e0463c');
    },
    hair: function (p, x, y) { p.ell(x - 1, y - 2, 8, 7.4, '#1f1418'); p.poly([[x - 8, y - 3], [x - 9, y + 5], [x - 6, y + 9], [x - 3, y + 5]], '#1f1418'); p.line(x - 7, y, x - 7, y + 6, '#3c2830'); },
    mouth: function (p, x, y, m) { p.rect(x + 1, y + 3, 6, 1, '#1f1418'); p.px(x, y + 4, '#1f1418'); p.px(x + 7, y + 4, '#1f1418'); p.rect(x + 3, y + 5, m === 'glad' ? 3 : 2, 1, '#5a2a24'); },
    hat: function (p, x, y) {
      p.poly([[x - 8, y - 3], [x - 9, y - 10], [x - 5, y - 7], [x - 4, y - 13], [x, y - 8], [x + 2, y - 15], [x + 4, y - 8], [x + 8, y - 12], [x + 8, y - 3]], '#e2ad45'); p.poly([[x - 8, y - 3], [x - 9, y - 10], [x - 5, y - 7], [x - 4, y - 3]], '#b0782a');
      p.rect(x - 8, y - 5, 17, 2, '#c98f2e'); p.line(x - 7, y - 6, x + 7, y - 6, '#ffe9a8'); p.rect(x + 2, y - 8, 2, 3, '#e0463c'); p.px(x + 2, y - 8, '#ff9a8a'); p.px(x - 4, y - 12, '#fff0b0'); p.px(x + 2, y - 14, '#fff0b0'); p.px(x + 8, y - 11, '#fff0b0');
    }
  };
  K.add('taruna', {
    poses: K.only(Object.assign({}, CLUB, SWINGS), {
      stand: [{ b: 1, f: [[-8, 0], [7, 0]], n: [11, 6], r: [-10, 5], w: [0.82, -0.57], two: 0 }, { b: 2, f: [[-8, 0], [7, 0]], n: [11, 5], r: [-10, 6], w: [0.84, -0.54], two: 0 }],
      walk: P.steps(1, [[[11, 8], [-8, 7]], [[11, 7], [-4, 9]], [[12, 7], [4, 8]]], [0.8, -0.6], { two: 0 }),
      // Lontar Sauh: swung back, and out of the hand it goes
      cast: [{ l: -6, b: 3, f: [[-10, 0], [6, 0]], n: [-9, -7], r: [9, 0], w: [-0.7, -0.7], m: 'fight' }, { l: 7, b: 4, f: [[-13, 0], [10, 0]], n: [16, -1], r: [-9, 4], w: 'none', dash: 1, m: 'fight' }],
      // Layar Perisai: one arm raised for everyone behind him
      castb: [{ b: 4, f: W1, n: [10, 9], r: [6, 4], w: [0.8, -0.6], m: 'fight' }, { b: 1, l: -1, f: [[-9, 0], [8, 0]], n: [10, 10], r: [7, -15], w: [0.86, -0.5], glow: 2, m: 'fight' }],
      // Serbuan Jong: the anchor up, then pointing the way
      ult: [{ b: 6, f: W1, n: [3, 6], r: [5, 5], w: [-0.3, -0.95], two: 1, m: 'fight' }, { y: 1, l: -2, f: [[-8, 0], [7, 0]], n: [3, -11], r: [-9, -2], w: [-0.1, -1], glow: 2, m: 'fight' }, { l: 7, b: 4, f: W2, n: [15, 0], r: [-9, 4], w: [1, 0], glow: 1, dash: 1, m: 'fight' }]
    }),
    draw: K.human(taruna), face: K.portrait(taruna), tall: 38, stride: 39, blow: 'punch', close: 1, heavy: 1, color: 0x8fdbe0, light: [0x5ab8d8, 0xeafcff], like: 'badang',
    strokes: [['heavy', 33, 1, 7], ['heavy', 35, -1, 8], ['heavy', 33, -1, 5]]
  });

  // ------------------------------------------------------------------ Pak Damit: a red tanjak, a white beard, and a small cannon of bronze under his arm
  function lela(p, h, d) {
    P.seg(p, h, d, -7, -2, '#6a4029', 3); P.dot(p, h, d, -8, 1, 3, '#8a5a38'); P.seg(p, h, d, -2, 14, '#8a5a22', 5); P.seg(p, h, d, -2, 14, '#c98f3a', 3, -0.5); P.seg(p, h, d, 0, 13, '#ffe08a', 1, -1.6);
    P.seg(p, h, d, 0, 0.4, '#e9c46a', 2, -2.6); P.seg(p, h, d, 0, 0.4, '#8a5a22', 2, 2.6); P.dot(p, h, d, 1, 0, 3, '#e9c46a'); P.dot(p, h, d, 8, 0, 3, '#e9c46a'); P.dot(p, h, d, 8, -2.4, 2, '#ffe08a');
    P.seg(p, h, d, 14, 16, '#e9c46a', 5); P.dot(p, h, d, 16.5, 0, 3, '#2a1a22'); P.dot(p, h, d, 3, -3.4, 2, '#e0463c');   // the mouth, and the match
  }
  function gun(q, w, kick) { var d = [0.96, w || 0], k = kick || 0; return Object.assign({ n: [4 - k, 4], r: [11 - k, 4 + (w || 0) * 7], w: d, two: 1, m: 'fight' }, q); }
  var damit = {
    skin: '#c08552', dark: '#93603c', light: '#dba877', brow: '#e8e4ec', sleeve: ['#8a5a38', '#63402a'], shine: ['#fff0b0', '#ff9a3c'], end: 17, gear: lela,
    low: function (p, o) { X.trousers(p, o, { a: '#4a3a4a', b: '#352a38', boot: '#c08552', boot2: '#93603c' }); },
    coat: function (p, o) {
      X.shirt(p, o, { a: '#63402a', b: '#8a5a38', c: '#b98052' }); p.line(o.sx + 2, o.sy, o.sx + 2, o.sy + 5, '#f2dcb8'); p.px(o.sx + 3, o.sy + 2, '#f2dcb8');
      p.poly([[o.x - 6, o.hip - 2], [o.x + 6, o.hip - 2], [o.x + 7, o.hip + 4], [o.x - 6, o.hip + 4]], '#a8323a'); [[-4, 0], [0, 0], [4, 0], [-2, 2], [2, 2], [6, 2]].forEach(function (u) { p.rect(o.x + u[0], o.hip + u[1], 2, 2, '#e8d8c8'); });   // a checked sarong
      X.sash(p, o, '#5a3a2c', '#8a5f46', 6, 3); p.rect(o.x - 6, o.hip - 2, 4, 5, '#6a4632'); p.rect(o.x - 6, o.hip - 2, 4, 1, '#a07850');   // his powder pouch
    },
    hair: function (p, x, y) { p.ell(x - 1, y - 1.6, 7.6, 7, '#d8d4de'); p.rect(x - 8, y - 1, 4, 5, '#b8b4c2'); },
    beard: function (p, x, y, q) { var k = Math.round((q.hs || 0) * 0.5); p.poly([[x - 4, y + 2], [x - 1, y + 3], [x + 7, y + 3], [x + 8, y + 6], [x + 5 - k, y + 12], [x + 1 - k, y + 12], [x - 3, y + 7]], '#f2eff6'); p.line(x - 2, y + 6, x + 1 - k, y + 11, '#c4c0ce'); p.line(x + 3, y + 7, x + 3 - k, y + 11, '#d8d4de'); p.rect(x + 1, y + 3, 6, 1, '#ffffff'); p.rect(x + 3, y + 5, 2, 1, '#8a4a3a'); },
    hat: function (p, x, y, q) { X.tanjak(p, x, y, { a: '#8f1f2a', b: '#cf3a36', c: '#ff8a72', d: '#5a1a24', e: '#ffd98a' }, q.hs); },
    front: function (p, o) {   // the barrel he is about to throw
      if (!o.q.keg) return; var x = o.r[0], y = o.r[1] - 5;
      p.ell(x, y, 5, 6, '#8a5a38'); p.rect(x - 5, y - 3, 10, 1, '#4a4250'); p.rect(x - 5, y + 2, 10, 1, '#4a4250'); p.line(x - 2, y - 5, x - 2, y + 5, '#b98052'); p.rect(x, y - 8, 1, 3, '#e8d3a0'); p.rect(x, y - 9, 2, 2, '#ffd166');
    },
    air: function (p, o, end) {   // fire and smoke out of the mouth
      var f = o.q.fire, i, d = o.d; if (!f) return;
      p.ell(end[0] + d[0] * (3 + f), end[1] + d[1] * (3 + f), 3 + f * 1.4, 2.4 + f, '#ff8a2e'); p.ell(end[0] + d[0] * (2 + f), end[1] + d[1] * (2 + f), 2 + f, 1.6 + f * 0.7, '#ffe27a'); p.rect(end[0] + 1, end[1] - 1, 2 + f, 2, '#fffef0');
      for (i = 0; i < 2 + f; i++) p.ell(end[0] + 2 + i * 3, end[1] - 6 - (i % 2) * 4 - f, 2.2 + (i % 2), 1.8, i % 2 ? '#cfcad6' : '#9a95a4');
    }
  };
  K.add('damit', {
    poses: {
      stand: [gun({ b: 1, f: [[-6, 0], [5, 0]], m: 'aim' }, -0.42), gun({ b: 2, f: [[-6, 0], [5, 0]], m: 'aim' }, -0.38)],
      walk: P.steps(1, [[[4, 5], [11, 3]], [[4, 4], [11, 2]], [[5, 5], [12, 3]]], [0.95, -0.3], { two: 1 }),
      attack: [gun({ l: -1, b: 2, f: W1, m: 'aim' }, -0.04), gun({ l: -5, b: 2, f: [[-12, 0], [6, 0]], fire: 1, hs: -2 }, -0.2, 2), gun({ l: -2, b: 1, f: W1 }, -0.34)],
      attackb: [gun({ l: -1, b: 5, f: [[-10, 0], [7, 0]], m: 'aim' }, -0.08), gun({ l: -4, b: 5, f: [[-12, 0], [7, 0]], fire: 1, hs: -2 }, -0.24, 2), gun({ l: -1, b: 3, f: W1 }, -0.3)],   // on one knee
      attackc: [gun({ l: 1, b: 2, f: W1, m: 'aim', glow: 1 }, 0.02), gun({ l: -6, b: 3, f: W2, fire: 2, hs: -3 }, -0.26, 3), gun({ l: -3, b: 2, f: W1 }, -0.4)],
      big: [gun({ l: 2, b: 4, f: W1, m: 'aim', glow: 2 }, 0), gun({ y: 1, l: -8, b: 2, f: [[-14, 0], [6, 2]], fire: 3, hs: -4 }, -0.3, 3), gun({ l: -4, b: 3, f: W2 }, -0.4)],
      cast: [gun({ l: 0, b: 3, f: W1, m: 'aim', glow: 1 }, 0), gun({ l: -7, b: 3, f: W2, fire: 2, hs: -3 }, -0.24, 3)],
      castb: [{ l: -4, b: 3, f: W1, n: [-3, 6], r: [-4, -8], w: [0.7, 0.7], keg: 1, m: 'fight' }, { l: 4, b: 2, f: [[-10, 0], [8, 0]], n: [-4, 6], r: [14, -7], w: [0.7, 0.7], m: 'glad' }],
      ult: [gun({ l: 1, b: 6, f: [[-11, 0], [8, 0]], m: 'aim', glow: 3 }, -0.02), gun({ y: 1, l: -10, b: 3, f: [[-17, 0], [5, 2]], fire: 4, hs: -5 }, -0.28, 3), gun({ l: -6, b: 4, f: W2, hs: -2 }, -0.4)],
      hurt: [gun({ l: -5, f: [[-7, 0], [6, 3]], e: 1, hs: -3 }, 0.5)],
      ko: [{ b: 7, l: 3, f: [[-9, 0], [4, 0]], nod: [2, 2], e: 1, n: [9, 9], r: [6, 9], w: [1, 0.05] }, { b: 6, l: -2, f: [[9, 1], [14, 0]], nod: [1, 1], sit: 1, e: 1, n: [9, 10], r: [-8, 10], w: [1, 0.05] }]
    },
    draw: K.human(damit), face: K.portrait(damit), stride: 36, shot: 'peluru', trail: [16, 3, 0xffc46a], blow: 'hit', color: 0xffc46a, light: [0xff9a3c, 0xffe9a8], like: 'badang', muzzle: 34
  });

  // ------------------------------------------------------------------ Puteri Santubong: long black hair with a pink flower, blue as the sea and yellow as the sun, and thread of gold
  var LOCKS = { a: '#2b1c26', b: '#46303c', c: '#7a5462' };
  function robe(q) { return Object.assign({ w: 'none', f: [[-3, 0], [3, 0]] }, q); }
  var santubong = {
    skin: '#e8b98a', dark: '#c08d66', light: '#f8d8b0', brow: '#46303c', lash: 1, lip: '#c8504a', blush: '#f49a86', sleeve: ['#ffcf4a', '#d99a2e'], shine: ['#fff6c8', '#ffd24a'], hairBack: 1,
    back: function (p, o) { X.longHair(p, o, LOCKS, 19); },
    low: function (p, o) { X.skirt(p, o, { a: '#23548f', b: '#3478c0', c: '#7fb8ea', hem: '#ffd24a', foot: '#e8b98a', foot2: '#c08d66' }); },
    coat: function (p, o) {
      X.shirt(p, o, { a: '#d99a2e', b: '#ffcf4a', c: '#fff0b0', w: 5, v: 4 }); p.poly([[o.sx - 1, o.sy], [o.sx + 4, o.sy], [o.sx + 2, o.sy + 3]], '#e8b98a'); p.px(o.sx + 2, o.sy + 4, '#e0463c');
      X.sash(p, o, '#c8403a', '#ff8a6a', 5, 2); p.px(o.x + 2, o.hip - 1, '#ffe9a8');
    },
    hair: function (p, x, y, q) { return X.fringe(p, x, y, LOCKS, q.hs); },
    hat: function (p, x, y) { X.flower(p, x - 5, y - 6, '#ff7ab8', '#ffe27a'); },
    air: function (p, o, end, c) {   // gold thread between her hands, or away from the one in front
      var q = o.q, n = o.n, r = o.r, i, k, u;
      if (q.thread === 1) for (i = 0; i <= 14; i++) { k = i / 14; u = Math.sin(k * Math.PI) * (3 + (q.sag || 2)); p.px(n[0] + (r[0] - n[0]) * k, n[1] + (r[1] - n[1]) * k + u, c[i % 2]); p.px(n[0] + (r[0] - n[0]) * k, n[1] + (r[1] - n[1]) * k - u * 0.4, c[1]); }
      if (q.thread === 2) for (i = 0; i < 12; i++) p.px(n[0] + 3 + i, n[1] + Math.sin(i * 0.9) * 2, c[i % 2]);
      if (q.cloth) {   // the cloth of the sea, the sun and the evening, held open
        var a = [Math.min(n[0], r[0]), Math.min(n[1], r[1])], w = Math.abs(n[0] - r[0]); ['#7fb8ea', '#3478c0', '#ffd24a', '#ff8a4a', '#d8403a'].forEach(function (col, j) { p.poly([[a[0], a[1] + j * 2], [a[0] + w / 2, a[1] + 2 + j * 2], [a[0] + w, a[1] + j * 2], [a[0] + w, a[1] + 2 + j * 2], [a[0] + w / 2, a[1] + 4 + j * 2], [a[0], a[1] + 2 + j * 2]], col); });
      }
    }
  };
  K.add('santubong', {
    poses: {
      stand: [robe({ n: [12, 1], r: [-7, 5], thread: 1, m: 'glad' }), robe({ b: 1, n: [12, 0], r: [-7, 6], thread: 1, m: 'glad' })],
      walk: P.steps(0, [[[7, 4], [-5, 6]], [[7, 3], [-2, 7]], [[8, 4], [3, 6]]], 'none').map(function (q, i) { q.f = [[[-6, 1], [6, 2]], [[-2, 3], [2, 0]], [[6, 2], [-6, 1]], [[2, 0], [-2, 3]]][i]; return q; }),
      attack: [robe({ l: -2, b: 1, f: [[-5, 0], [4, 0]], n: [-5, -2], r: [8, 2], thread: 1 }), robe({ l: 4, b: 1, f: [[-8, 0], [6, 0]], n: [14, -3], r: [-6, 4], thread: 2, hs: 3 }), robe({ l: 1, n: [9, 1], r: [-3, 6] })],
      attackb: [robe({ b: 2, f: [[-5, 0], [4, 0]], n: [2, 8], r: [9, 0], thread: 1 }), robe({ l: 3, f: [[-7, 0], [5, 0]], n: [12, -10], r: [-8, 1], thread: 2, hs: -1 }), robe({ l: 1, n: [9, -3], r: [-4, 5] })],
      attackc: [robe({ y: 2, l: -1, f: [[-4, 1], [4, 2]], n: [-3, -9], r: [5, -10], thread: 1, sag: 4, glow: 1 }), robe({ l: 5, b: 3, f: [[-9, 0], [7, 0]], n: [14, 0], r: [10, 4], thread: 2, glow: 1, hs: 4 }), robe({ l: 2, b: 1, n: [9, 3], r: [-3, 6] })],
      big: [robe({ y: 5, l: -2, f: [[-4, 3], [4, 4]], n: [-4, -11], r: [7, -12], thread: 1, sag: 6, glow: 2, m: 'glad', hs: -2 }), robe({ l: 6, b: 4, f: [[-10, 0], [7, 0]], n: [15, 1], r: [11, -5], thread: 2, glow: 2, hs: 5, m: 'fight' }), robe({ l: 2, b: 2, n: [10, 4], r: [-3, 6] })],
      cast: [robe({ l: -3, b: 2, f: [[-6, 0], [5, 0]], n: [-7, 0], r: [7, -2], thread: 1, sag: 1, glow: 1, m: 'fight' }), robe({ l: 5, b: 2, f: [[-9, 0], [7, 0]], n: [15, -2], r: [3, 2], thread: 2, glow: 1, dash: 1, hs: 4, m: 'fight' })],
      castb: [robe({ b: 3, f: [[-5, 0], [4, 0]], n: [7, 6], r: [4, 6], glow: 1 }), robe({ y: 1, f: [[-4, 0], [4, 0]], n: [12, -6], r: [-9, -5], cloth: 1, glow: 1, m: 'glad', hs: -1 })],
      ult: [robe({ b: 4, f: [[-6, 0], [5, 0]], n: [6, 6], r: [-2, 7], thread: 1, glow: 1 }), robe({ y: 8, f: [[-3, 2], [3, 3]], n: [11, -10], r: [-11, -9], thread: 1, sag: 9, glow: 3, m: 'glad', hs: -3 }), robe({ y: 2, l: 3, f: [[-6, 0], [5, 1]], n: [13, 2], r: [9, 5], thread: 2, glow: 2, hs: 3 })],
      hurt: [robe({ l: -4, f: [[-6, 0], [5, 2]], n: [6, 5], r: [-9, -2], e: 1, hs: -3 })],
      ko: [robe({ b: 7, l: 2, f: [[-7, 0], [4, 0]], nod: [2, 2], n: [8, 9], r: [5, 9], e: 1 }), robe({ b: 7, l: -1, f: [[-4, 0], [11, 0]], nod: [1, 1], n: [7, 10], r: [-7, 10], sit: 1, e: 1 })]
    },
    draw: K.human(santubong), face: K.portrait(santubong), stride: 40, shot: 'benang', trail: [18, 2.4, 0xffd24a], blow: 'zap', color: 0xffd24a, light: [0xffd24a, 0xfffbe0], like: 'pelita'
  });

  // Tong Bedil. The blast starts at the fuse, pushes out at ground level, then rolls up into smoke.
  // One sheet for every barrel, including a whole chain going off in the same frame.
  // v3.127: its sixteen pictures can also be painted one by one, before the match (moba-early.js)
  var KEG = 'tong_bedil_blast', keg = null;
  K.powderSheet = function (scene) { if (!scene.textures.exists(KEG)) { keg = keg || kegs(scene); while (!keg.next().done); } return KEG; };
  K.powderSteps = function* (scene) { while (!scene.textures.exists(KEG)) { keg = keg || kegs(scene); keg.next(); yield; } };
  function* kegs(scene) {
    var size = 96, c = document.createElement('canvas'), ctx, sheet;
    c.width = c.height = size * 4; ctx = c.getContext('2d', { willReadFrequently: true });
    var pen = new LC.Art.Painter(ctx, size, size);
    for (var i = 0; i < 16; i++) {
      var x = i % 4 * size, y = Math.floor(i / 4) * size;
      ctx.save(); ctx.translate(x + 48, y + 68);
      powder(pen, i);
      ctx.restore(); ctx.getImageData(x, y, 1, 1);   // (painted now, not all at once at the end)
      if (i < 15) yield;
    }
    sheet = scene.textures.addCanvas(KEG, c); keg = null;
    for (i = 0; i < 16; i++) sheet.add('blast' + i, 0, i % 4 * size, Math.floor(i / 4) * size, size, size);
  }
  function powder(p, f) {
    var cream = '#ffffde', gold = '#ffda47', orange = '#ff761d', red = '#d7341c', edge = '#712038';
    var spread = [0.18, 0.5, 0.8, 0.96, 1][Math.min(f, 4)], lift = Math.max(0, f - 3);
    var i, a, x, y, r, dx, dy;
    // A scalloped silhouette, with a charcoal rim on the outside and hot light below.
    var clouds = [[-22,-6,9], [21,-5,10], [-15,-17,11], [15,-19,12], [-3,-25,12],
      [4,-14,14], [-7,-9,12], [12,-4,9], [-16,-2,8], [0,-2,10]];
    if (f >= 2) clouds.forEach(function (c, j) {
      var age = f + (j * 3 % 5) - 2, cool = age > 6, rise = Math.max(0, age - 5);
      var u = c[0] * spread + Math.sin(j * 5) * lift * 0.6;
      var v = c[1] * spread - lift * (1.4 + (j % 3) * 0.35);
      var s = c[2] * spread + 1 - Math.max(0, age - 9) * 1.45;
      if (s < 1) return;
      p.disc(u, v, s + 1, cool ? '#362434' : edge);
      p.disc(u, v, s, cool ? '#594052' : red);
      p.disc(u - s * 0.15, v - s * 0.23, s * 0.77, cool ? '#84606a' : orange);
      p.disc(u - s * 0.35, v - s * 0.45, s * 0.43, cool ? '#ab8080' : gold);
      if (rise < 6) p.ell(u, v + s * 0.42, s * 0.8, s * 0.46, cool ? red : gold);
    });
    if (f < 7) {
      // Uneven jets of powder, brightest for the first two frames.
      var power = [0.48, 0.89, 1, 0.94, 0.74, 0.5, 0.25][f];
      [red, orange, gold, cream].forEach(function (color, layer) {
        var pts = [];
        for (var j = 0; j < 26; j++) {
          var theta = j * Math.PI / 13 + 0.13;
          var len = (j % 2 ? 12 : 32 + j * 7 % 13) * power * (1 - layer * 0.18);
          pts.push([Math.cos(theta) * len, -7 + Math.sin(theta) * len * (j > 13 ? 1.18 : 0.57)]);
        }
        p.poly(pts, f === 0 ? cream : color);
      });
    }
    if (f > 0 && f < 10) {
      r = [0, 8, 13, 17, 18, 16, 13, 10, 6, 3][f];
      for (i = 0; i < 7; i++) {
        a = i * 2.4;
        x = Math.sin(a) * r * 0.7; y = -6 - Math.abs(Math.cos(a)) * r * 0.8 - lift;
        p.disc(x, y, r * 0.62, f < 6 ? gold : orange);
        p.disc(x * 0.82, y + 1, r * 0.47, f < 5 ? cream : gold);
      }
      p.ell(0, -7 - lift, r * 0.74, r * 0.67, f < 6 ? cream : gold);
    }
    // Splintered staves and iron hoops tumble in ballistic arcs. Embers climb after the smoke.
    for (i = 0; i < 8 && f > 0 && f < 13; i++) {
      a = i * 2.3 + f * (i % 2 ? 0.66 : -0.53);
      x = (i % 2 ? -1 : 1) * (5 + f * (1.1 + i % 4 * 0.67));
      y = -7 - f * (4.6 + i * 3 % 5) + f * f * 0.53;
      if (y > 12) continue;
      dx = Math.cos(a) * 3; dy = Math.sin(a) * 3;
      p.line(x - dx, y - dy, x + dx, y + dy, '#391f2c', 3);
      p.line(x - dx, y - dy, x + dx, y + dy, i % 3 ? '#c97b39' : '#9c96ab', 2);
      p.px(x + dx, y + dy, cream);
    }
    for (i = 0; i < 26 && f > 0; i++) {
      var t = f - i % 4;
      if (t < 1 || t > 8 + i % 7) continue;
      a = i * 2.4;
      r = (26 + i * 5 % 19) * (1 - Math.exp(-t * 0.36));
      x = Math.cos(a) * r; y = Math.sin(a) * r * 0.57 - 5 - t * 2.3;
      p.rect(x, y, 1, 2, t < 6 ? gold : orange);
      if (t < 9) p.px(x, y + 2, cream);
    }
  }

  // ------------------------------------------------------------------ what they throw
  Object.assign(K.props, {
    peluru: [11, 11, function (p) { p.ell(5.5, 5.5, 4, 4, '#4a4656'); p.ell(4.6, 4.4, 2, 1.8, '#8d8a9a'); p.px(4, 4, '#ffffff'); }],
    benang: [17, 8, function (p) { for (var i = 0; i < 12; i++) p.px(2 + i, 4 + Math.round(Math.sin(i * 0.9) * 1.4), i % 2 ? '#ffd24a' : '#d99a2e'); p.ell(13, 4, 2.4, 2.4, '#ffe57a'); p.px(13, 3, '#fffef0'); }],
    ikat: [24, 13, function (p) { for (var i = 0; i < 18; i++) { p.px(2 + i, 6 + Math.round(Math.sin(i * 0.8) * 3), '#ffd24a'); p.px(2 + i, 6 - Math.round(Math.sin(i * 0.8) * 3), '#d99a2e'); } p.ell(19, 6, 3.4, 3.4, '#ffe57a'); p.rect(18, 5, 2, 2, '#fffef0'); }],
    sauh: [32, 27, function (p) { anchor(p, [12, 13], [1, 0]); }],
    rantai2: [28, 13, function (p) { p.ell(5.5, 6.5, 4, 4, '#4a4656'); p.ell(22.5, 6.5, 4, 4, '#4a4656'); for (var i = 0; i < 6; i++) p.rect(9 + i * 2, 6 + (i % 2), 2, 2, i % 2 ? '#c3cedb' : '#8d9bb0'); p.px(4, 5, '#dcd8e2'); p.px(21, 5, '#dcd8e2'); }],
    peluru_besar: [21, 19, function (p) { p.ell(10.5, 9.5, 8, 8, '#3a3646'); p.ell(8.5, 7.5, 4.6, 4.2, '#6d6880'); p.ell(7.5, 6.5, 2, 1.8, '#b9b5c6'); }],
    tong: [18, 21, function (p) { p.ell(9, 12, 6.6, 7.4, '#8a5a38'); p.rect(3, 8, 12, 2, '#4a4250'); p.rect(3, 15, 12, 2, '#4a4250'); p.line(6, 6, 6, 18, '#b98052'); p.line(12, 6, 12, 18, '#6a4029'); p.rect(7, 11, 5, 4, '#e8d3a0'); p.rect(8, 12, 3, 2, '#d8403a'); p.rect(9, 2, 1, 4, '#e8d3a0'); }],
    jong_kapal: [70, 58, function (p) {   // the bow of the great ship, seen from the side it goes to
      p.poly([[4, 34], [52, 32], [66, 24], [60, 44], [50, 52], [12, 52]], '#8a4a30'); p.poly([[4, 34], [52, 32], [66, 24], [64, 30], [52, 38], [6, 40]], '#b5683e'); p.line(8, 44, 56, 43, '#6a3424'); p.line(10, 48, 53, 48, '#6a3424'); p.line(4, 34, 52, 32, '#e9c46a'); p.line(52, 32, 66, 24, '#e9c46a');
      p.ell(54, 38, 3.4, 3.4, '#fff6e0'); p.ell(55, 38, 1.7, 1.7, '#2a1a22');   // a painted eye finds the way
      p.line(30, 33, 32, 3, '#6a4632', 2); p.poly([[33, 4], [54, 14], [50, 28], [33, 30]], '#c8403a'); p.poly([[33, 4], [54, 14], [53, 18], [33, 11]], '#e8705a'); p.line(33, 17, 52, 21, '#8f1f2a'); p.line(33, 24, 51, 25, '#8f1f2a'); p.poly([[29, 8], [29, 29], [12, 28], [16, 16]], '#e0a04a'); p.line(29, 15, 15, 20, '#a8702f'); p.line(29, 22, 13, 25, '#a8702f');
    }]
  });

  // ------------------------------------------------------------------ icons, 22 x 22
  Object.assign(K.icons, {
    hit_tuah: function (p) { G.keris(p, [6, 16], DIAG, {}); },
    tikam: function (p) { G.keris(p, [9, 13], DIAG, {}); p.line(2, 13, 7, 8, '#bfe0ff'); p.line(3, 18, 8, 17, '#bfe0ff'); p.line(2, 9, 5, 6, '#7fb8ea'); },
    patah: function (p) { p.poly([[11, 2], [18, 5], [17, 13], [11, 19], [5, 13], [4, 5]], '#c98f2e'); p.poly([[11, 4], [16, 6], [15, 12], [11, 16], [7, 12], [6, 6]], '#ffe08a'); p.line(15, 3, 7, 18, '#8996a8', 2); p.line(15, 3, 7, 17, '#ffffff'); p.px(3, 3, '#ffffff'); p.px(19, 16, '#ffffff'); },
    setia: function (p) { p.ell(11, 12, 7.5, 7.5, '#ffb52e'); p.ell(11, 12, 5.4, 5.4, '#fff0b0'); G.keris(p, [11, 17], [0, -1], {}); [[3, 4], [18, 4], [2, 12], [19, 12]].forEach(function (o) { p.rect(o[0], o[1], 2, 2, '#ffe08a'); }); },
    hit_taruna: function (p) { anchor(p, [7.5, 14.5], DIAG); },
    sauh: function (p) { anchor(p, [10, 12], DIAG); [[3, 19], [1, 16], [5, 21]].forEach(function (o) { p.rect(o[0], o[1], 2, 2, '#8fdbe0'); }); },
    layar: function (p) { p.line(6, 20, 6, 2, '#8a5a38', 2); p.poly([[8, 3], [19, 8], [17, 16], [8, 18]], '#8fdbe0'); p.poly([[8, 3], [19, 8], [18, 11], [8, 9]], '#eafcff'); p.line(8, 13, 17, 14, '#4a9ab8'); p.rect(4, 19, 14, 2, '#e9c46a'); },
    jong: function (p) { p.poly([[1, 12], [15, 11], [21, 7], [18, 17], [4, 18]], '#b5683e'); p.line(1, 12, 15, 11, '#e9c46a'); p.line(15, 11, 21, 7, '#e9c46a'); p.rect(15, 13, 2, 2, '#fff6e0'); p.line(9, 11, 9, 2, '#6a4632'); p.poly([[10, 2], [17, 5], [15, 10], [10, 10]], '#d8403a'); p.rect(1, 19, 19, 2, '#8fdbe0'); },
    hit_damit: function (p) { lela(p, [8, 14], DIAG); },
    berantai: function (p) { p.ell(6, 15, 4, 4, '#5a5668'); p.ell(16, 6, 4, 4, '#5a5668'); p.px(5, 13, '#ffffff'); p.px(15, 4, '#ffffff'); for (var i = 0; i < 4; i++) p.rect(8 + i * 1.6, 12 - i * 1.6, 2, 2, i % 2 ? '#e9c46a' : '#c3cedb'); },
    tong: function (p) { p.ell(10, 13, 6, 7, '#8a5a38'); p.rect(4, 10, 12, 2, '#4a4250'); p.rect(4, 15, 12, 2, '#4a4250'); p.line(7, 8, 7, 18, '#c98f5a'); p.line(11, 6, 14, 3, '#e8d3a0'); p.ell(16, 3, 2.4, 2.4, '#ff8a2e'); p.px(16, 3, '#fff6c8'); },
    dentum: function (p) { lela(p, [6, 16], DIAG); p.ell(17, 5, 4, 4, '#ff8a2e'); p.ell(17, 5, 2.4, 2.4, '#ffe27a'); p.px(17, 5, '#ffffff'); },
    hit_santubong: function (p) { p.ell(8, 14, 4.6, 4.6, '#d99a2e'); p.line(5, 12, 11, 16, '#ffe57a'); p.line(5, 15, 10, 18, '#ffe57a'); p.line(12, 12, 19, 5, '#ffd24a'); p.ell(18, 5, 2, 2, '#fffef0'); },
    benang: function (p) { for (var i = 0; i < 34; i++) { var a = i * 0.37; p.px(11 + Math.cos(a) * (3 + i * 0.15), 13 + Math.sin(a) * (2 + i * 0.1), i % 3 ? '#ffd24a' : '#fff6c8'); } p.line(14, 9, 20, 2, '#ffd24a', 2); p.rect(10, 6, 3, 13, '#e8b98a'); p.rect(9, 16, 5, 4, '#7a4a30'); },
    kain: function (p) { ['#7fb8ea', '#3478c0', '#ffd24a', '#ff8a4a', '#d8403a'].forEach(function (c, i) { p.poly([[2, 4 + i * 3], [8, 2 + i * 3], [14, 5 + i * 3], [20, 3 + i * 3], [20, 6 + i * 3], [14, 8 + i * 3], [8, 5 + i * 3], [2, 7 + i * 3]], c); }); },
    tenun: function (p) { p.ell(11, 11, 9, 9, '#2f62a0'); for (var i = 0; i < 8; i++) p.line(11, 11, 11 + Math.cos(i * 0.785) * 8, 11 + Math.sin(i * 0.785) * 8, '#ffd24a'); [3.2, 6].forEach(function (r) { for (var i = 0; i < 24; i++) p.px(11 + Math.cos(i * 0.262) * r, 11 + Math.sin(i * 0.262) * r, '#fff0b0'); }); p.rect(10, 10, 3, 3, '#ffffff'); }
  });
})(window.LC);
