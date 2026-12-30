/* Lima Pendekar: Kudin, Leman and Sani one by one (v3.94). Only one of the three friends is on the field, so each has all the
 * moves of a hero: Kudin, the Tank, behind a big brass tray (dulang), Leman, the Fighter, with a durian on a stick, and Sani,
 * the Mage, with his rebab. What they look like is shared with the story (K.looks in moba-art-heroes3.js). Whose pictures
 * are shown: look() in moba-moves.js. What their skills look like: scenes/MobaSekawan.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var K = LC.MobaCast, P = LC.MobaArt.pen, ST = P.ST, W1 = P.W1, W2 = P.W2, FAR = [[-14, 0], [9, 0]], UP = [[-6, 5], [6, 7]];
  function clone(a, b) { return Object.assign({}, a, b); }
  function base(q) { return function (o) { return Object.assign({ f: ST }, q, o); }; }
  function walk(of, more) { return [[[-6, 1], [5, 2]], [[-2, 2], [2, 0]], [[5, 2], [-6, 1]], [[2, 0], [-2, 2]]].map(function (f, i) { return of(Object.assign({ l: 2, f: f, y: i % 2, hs: 2 + i % 2 }, more(i))); }); }
  function down(of) { return [of({ b: 6, l: 2, nod: [2, 2], n: [8, 8], r: [5, 8], e: 1, w: 'none', two: 0 }), of({ b: 6, l: -1, f: [[8, 1], [12, 0]], nod: [1, 1], n: [8, 9], r: [-7, 9], sit: 1, e: 1, w: 'none', two: 0 })]; }

  // ------------------------------------------------------------------ Kudin
  function dulang(p, h, d) {   // seen from its edge when it points ahead, and round when he lifts it
    var a = Math.abs(d[0]), x = h[0] + d[0] * 3, y = h[1] + d[1] * 3, rx = 4 + (1 - a) * 6, ry = 9.6 - (1 - a) * 5;
    p.ell(x, y, rx + 1, ry + 0.6, '#8a5a1c'); p.ell(x + d[0], y + d[1], rx, ry - 0.6, '#d99a32'); p.ell(x + d[0] * 1.6, y + d[1] * 1.6, rx * 0.66, ry * 0.66, '#f2c662');
    p.line(x + d[0] * 2 - (1 - a) * 5, y - ry * 0.55 * a + d[1] * 2, x + d[0] * 2 + (1 - a) * 2, y - ry * 0.1 * a + d[1] * 2, '#fff0b8'); p.rect(x + d[0] * 2 - 1, y + d[1] * 2 - 1, 2, 2, '#a86c22');
  }
  function puff(p, x, y, r) { p.ell(x, y, r, r * 0.9, '#bfb2d6'); p.ell(x - 1, y - 1, r * 0.76, r * 0.66, '#e8e0f4'); p.ell(x - 1, y - 1.6, r * 0.42, r * 0.34, '#ffffff'); }
  var ku = base({ n: [7, 4], r: [-5, 6], w: [1, 0] }), KUDIN = clone(K.looks.kudin, { sh: 6, end: 9, gear: dulang, shine: ['#fff0b8', '#e8e0f4'],
    air: function (p, o) {   // smoke out of the pouch, from the hand that has no tray
      var q = o.q, i, a; if (!q.puff) return;
      puff(p, o.r[0] + (q.puff > 1 ? 0 : 5), o.r[1] - 1, 4); if (q.puff > 1) for (i = 0; i < 5; i++) { a = i * 1.26 + 0.4; puff(p, o.sx + Math.cos(a) * 17, o.sy + 5 + Math.sin(a) * 9, 3.4 + i % 2); }
    } });
  K.add('kudin', {
    poses: {
      stand: [ku({ m: 'glad' }), ku({ b: 1, n: [7, 5], r: [-5, 7], m: 'glad' })],
      walk: walk(ku, function (i) { return { n: [8, 4], r: [i < 2 ? -7 : 1, 6] }; }),
      attack: [ku({ l: -4, b: 2, f: W1, n: [0, 2], r: [8, 3], m: 'fight' }), ku({ l: 7, b: 2, f: W2, n: [14, 0], r: [-8, 3], hs: 4, pow: 1, m: 'fight' }), ku({ l: 3, n: [11, 2] })],   // the tray, straight into the face
      attackb: [ku({ l: -1, b: 3, f: W1, n: [5, 5], r: [-8, -1], w: [0.9, 0.4], m: 'fight' }), ku({ l: 6, b: 2, f: W2, n: [-3, 5], r: [17, -2], w: [0.55, 0.84], puff: 1, hs: 3, m: 'fight' }), ku({ l: 2, n: [4, 5], r: [10, 1], w: [0.9, 0.4] })],   // a fist full of smoke
      attackc: [ku({ l: -2, b: 5, f: W1, n: [-3, 4], r: [7, 5], w: [0.8, 0.6], m: 'fight' }), ku({ y: 3, l: 4, f: W1, n: [12, -9], r: [-8, 3], w: [0.45, -0.89], arc: [1.3, -0.9, 21], pow: 1, hs: -2, m: 'fight' }), ku({ l: 1, n: [9, -3], w: [0.8, -0.6] })],   // up under the chin
      big: [ku({ y: 8, l: -3, f: UP, n: [-2, -13], r: [4, -13], w: [0, -1], glow: 1, hs: -2, m: 'fight' }), ku({ l: 8, b: 6, f: W2, n: [14, 1], r: [12, 1], w: [0.75, 0.66], arc: [-2.2, 0.6, 25], pow: 1, dust: 3, hs: 6, m: 'fight' }), ku({ l: 4, b: 3, n: [11, 3], w: [0.9, 0.44] })],
      cast: [ku({ b: 5, f: W1, n: [6, 5], r: [2, 8], w: [0.95, 0.3], glow: 1, m: 'fight' }), ku({ y: 1, n: [9, -6], r: [-11, -10], w: [0.55, -0.84], puff: 3, glow: 1, hs: -2, m: 'laugh' })],
      castb: [ku({ l: -4, b: 5, f: W1, n: [3, 1], r: [7, 3], m: 'fight' }), ku({ l: 10, b: 5, f: FAR, n: [12, 0], r: [10, 3], dash: 1, hs: 7, m: 'fight' })],   // head down behind the tray
      ult: [ku({ b: 5, f: W1, n: [6, 6], r: [3, 7], glow: 1, m: 'fight' }), ku({ y: 9, l: 1, f: UP, n: [0, -13], r: [6, -13], w: [0, -1], glow: 2, hs: -3, m: 'fight' }), ku({ l: 8, b: 6, f: W2, n: [14, 1], r: [12, 1], w: [0.75, 0.66], arc: [-2.2, 0.6, 25], pow: 1, dust: 3, hs: 6, m: 'fight' })],
      hurt: [ku({ l: -4, n: [7, 3], r: [-9, -2], w: [0.8, 0.6], e: 1, hs: -3 })],
      ko: down(ku)
    },
    draw: K.human(KUDIN), face: K.portrait(clone(K.looks.kudin, { faceY: 17 })), tall: 36, stride: 36, blow: 'hit', close: 1, color: 0xffcf6a, light: [0xe8b83a, 0xffffff], like: 'badang',
    strokes: [['heavy', 27, 1, 7], ['thrust', 29, 1, 7], ['heavy', 28, -1, 6]]
  });

  // ------------------------------------------------------------------ Leman
  function club(p, h, d) {   // a durian on a stick, held near the end
    var x = h[0] + d[0] * 12, y = h[1] + d[1] * 12, i, a;
    P.seg(p, h, d, -4, 8, '#6a4a2a', 2); P.seg(p, h, d, -3, 7, '#a87a48', 1, -0.6);
    for (i = 0; i < 10; i++) { a = i * 0.628; p.poly([[x + Math.cos(a - 0.28) * 4.6, y + Math.sin(a - 0.28) * 4.6], [x + Math.cos(a) * 8, y + Math.sin(a) * 8], [x + Math.cos(a + 0.28) * 4.6, y + Math.sin(a + 0.28) * 4.6]], '#5a7426'); }
    p.ell(x, y, 5.6, 5.6, '#8aa83e'); p.ell(x - 1.4, y - 1.6, 3, 2.6, '#b8d060'); p.px(x + 2, y + 2, '#5a7426'); p.px(x - 1, y + 3, '#5a7426'); p.px(x + 3, y - 1, '#5a7426');
  }
  var le = base({ n: [2, 2], r: [-6, 7], w: [-0.93, -0.37] }), LEMAN = clone(K.looks.leman, { end: 17, gear: club, sh: 6, arm: 4, shine: ['#d8ec90', '#ffd166'] });
  K.add('leman', {
    poses: {
      stand: [le({ m: 'glad' }), le({ b: 1, n: [2, 3], r: [-6, 8], m: 'glad' })],   // the club lies on his shoulder
      walk: walk(le, function (i) { return { n: [2, 2 + i % 2], r: [i < 2 ? 7 : -7, 5] }; }),
      attack: [le({ l: -4, b: 2, f: W1, n: [-5, -7], r: [8, -1], w: [-0.6, -0.8], m: 'fight' }), le({ l: 7, b: 3, f: W2, n: [13, 2], r: [-8, 1], w: [0.93, 0.36], arc: [-2.2, 0.5, 27], pow: 1, hs: 4, m: 'fight' }), le({ l: 3, b: 1, n: [10, 4], w: [0.92, 0.38] })],
      attackb: [le({ l: 0, b: 4, f: W1, n: [-6, 5], r: [8, 2], w: [-0.98, 0.1], m: 'fight' }), le({ y: 2, l: 5, f: W2, n: [12, -6], r: [-8, 4], w: [0.7, -0.7], arc: [1.4, -0.9, 26], pow: 1, hs: 2, m: 'fight' }), le({ l: 2, n: [9, -4], w: [0.2, -0.98] })],
      attackc: [le({ l: -5, b: 3, f: W1, n: [-9, 0], r: [-3, 1], w: [-1, -0.1], m: 'fight' }), le({ l: 9, b: 4, f: FAR, n: [13, 0], r: [9, 1], w: [1, 0], arc: [-0.9, 0.9, 29], flat: 1, pow: 1, hs: 7, m: 'fight' }), le({ l: 4, b: 2, n: [11, 3], w: [0.9, 0.44] })],   // all the way round
      big: [le({ y: 11, l: -4, f: UP, n: [-3, -13], r: [2, -13], w: [-0.4, -0.92], glow: 1, hs: -3, m: 'fight' }), le({ l: 9, b: 7, f: FAR, n: [13, 0], r: [10, 0], w: [0.93, 0.36], arc: [-2.4, 0.6, 30], pow: 1, dust: 4, hs: 7, m: 'laugh' }), le({ l: 4, b: 4, n: [10, 3], w: [0.95, 0.3] })],
      cast: [le({ l: -5, b: 3, f: W1, n: [-8, -7], r: [9, -2], w: [-0.6, -0.8], glow: 1, m: 'fight' }), le({ y: 1, l: 8, b: 2, f: W2, n: [15, -5], r: [-9, 3], w: 'none', pow: 1, hs: 5, m: 'laugh' })],   // and it is gone
      castb: [le({ y: 4, l: -3, f: UP, n: [-4, -13], r: [3, -13], w: [-0.3, -0.95], glow: 1, hs: -3, m: 'fight' }), le({ l: 8, b: 7, f: W2, n: [13, 0], r: [10, 0], w: [0.93, 0.36], arc: [-2.3, 0.6, 29], pow: 1, dust: 4, hs: 6, m: 'fight' })],
      ult: [le({ b: 5, f: W1, n: [-4, 3], r: [6, 5], w: [-0.98, 0.1], glow: 1, m: 'fight' }), le({ y: 10, l: 0, f: UP, n: [-3, -13], r: [3, -13], w: [-0.3, -0.95], glow: 2, hs: -3, m: 'fight' }), le({ l: 8, b: 7, f: W2, n: [13, 0], r: [10, 0], w: [0.93, 0.36], arc: [-2.3, 0.6, 29], pow: 1, dust: 4, hs: 6, m: 'fight' })],
      hurt: [le({ l: -4, n: [6, 4], r: [-9, 0], w: [0.95, 0.3], e: 1, hs: -2 })],
      ko: down(le)
    },
    draw: K.human(LEMAN), face: K.portrait(clone(K.looks.leman, { faceY: 16 })), tall: 35, stride: 38, blow: 'punch', close: 1, heavy: 1, color: 0xffb04a, light: [0x8aa83e, 0xfff0b0], like: 'badang',
    strokes: [['heavy', 32, 1, 7], ['heavy', 32, -1, 7], ['cut', 36, 1, 9]]
  });

  // ------------------------------------------------------------------ Sani
  var sa = base({ n: [5, 6], r: [8, 2], w: [0.75, -0.66], two: 1, bow: 0 }), SANI = clone(K.looks.sani, {
    over: function (p, o) {   // the bow goes to and fro over the strings
      var q = o.q, k = (q.bow || 0) * 3, x = o.n[0] - o.d[0] * 5, y = o.n[1] - o.d[1] * 5; if (!o.held) return;
      p.line(x - 4 + k, y - 3 - k * 0.3, x + 9 + k, y + 2 - k * 0.3, '#fff3c4'); p.line(x - 4 + k, y - 4 - k * 0.3, x + 9 + k, y + 1 - k * 0.3, '#8a5a34');
    },
    air: function (p, o) {   // sound goes out in rings, and a note with it
      var q = o.q, i, k; if (!q.wave) return;
      for (k = 0; k < q.wave; k++) for (i = -4; i < 5; i++) p.px(o.sx + 17 + k * 6 - Math.abs(i) * 0.7, o.sy + 1 + i * (1.3 + k * 0.45), k % 2 ? '#ffffff' : '#8fe4ff');
      k = o.sx + 14 + q.wave * 5; p.ell(k, o.sy - 9, 2.2, 1.8, '#8fe4ff'); p.line(k + 2, o.sy - 9, k + 2, o.sy - 16, '#8fe4ff'); p.line(k + 2, o.sy - 16, k + 5, o.sy - 14, '#ffffff');
    } });
  K.add('sani', {
    poses: {
      stand: [sa({ m: 'glad' }), sa({ b: 1, n: [5, 7], r: [8, 3], bow: 1, m: 'sing' })],
      walk: walk(sa, function (i) { return { bow: i % 2 ? 1 : -1, m: i % 2 ? 'sing' : 'glad' }; }),
      attack: [sa({ l: -2, b: 2, f: W1, n: [3, 6], r: [6, 1], bow: -1, glow: 1, m: 'fight' }), sa({ l: 5, f: W2, n: [7, 4], r: [11, 0], w: [0.86, -0.5], bow: 2, wave: 2, hs: 4, m: 'sing' }), sa({ l: 2, bow: 1, m: 'sing' })],
      attackb: [sa({ b: 1, n: [2, 4], r: [4, -2], w: [0.3, -0.95], bow: 1, m: 'fight' }), sa({ y: 3, l: 3, f: W1, n: [7, 0], r: [12, -3], w: [0.97, -0.24], bow: -2, wave: 2, hs: -2, m: 'sing' }), sa({ l: 1, n: [6, 3], bow: 0 })],
      attackc: [sa({ l: -3, b: 3, f: W1, n: [2, 6], r: [5, 1], bow: -2, glow: 1, m: 'fight' }), sa({ l: 6, b: 5, f: FAR, n: [8, 3], r: [14, 1], w: [0.98, -0.16], bow: 2, wave: 3, hs: 5, m: 'laugh' }), sa({ l: 3, b: 2, bow: 1, m: 'sing' })],
      big: [sa({ y: 7, l: -3, f: UP, n: [2, 0], r: [4, -6], w: [0.3, -0.95], bow: -2, glow: 2, hs: -3, m: 'fight' }), sa({ y: 2, l: 7, b: 3, f: FAR, n: [9, 3], r: [15, 1], w: [0.97, -0.2], bow: 3, wave: 4, glow: 2, hs: 6, m: 'laugh' }), sa({ l: 3, b: 1, bow: 1, m: 'sing' })],
      cast: [sa({ l: -5, b: 3, f: W1, n: [1, 5], r: [4, 0], bow: -3, glow: 1, hs: -2, m: 'fight' }), sa({ l: 8, b: 3, f: FAR, n: [9, 3], r: [15, 1], w: [0.98, -0.18], bow: 3, wave: 4, hs: 7, m: 'laugh' })],
      castb: [sa({ b: 3, bow: -1, glow: 1, m: 'glad' }), sa({ y: 5, f: [[-7, 2], [7, 3]], two: 0, n: [7, -9], r: [-10, -10], w: [0.35, -0.94], glow: 3, hs: -2, m: 'laugh' })],
      ult: [sa({ b: 4, f: W1, bow: -2, glow: 1, m: 'fight' }), sa({ y: 9, l: -2, f: UP, two: 0, n: [6, -11], r: [-8, -10], w: [0.2, -0.98], glow: 3, hs: -4, m: 'laugh' }), sa({ l: 7, b: 3, f: FAR, n: [9, 3], r: [15, 1], w: [0.98, -0.18], bow: 3, wave: 4, hs: 7, m: 'laugh' })],
      hurt: [sa({ l: -4, two: 0, n: [6, 4], r: [-9, -1], w: [0.6, 0.8], e: 1, hs: -3 })],
      ko: down(sa)
    },
    draw: K.human(SANI), face: K.portrait(clone(K.looks.sani, { faceY: 16 })), tall: 36, stride: 36, shot: 'not_s', trail: [12, 2.4, 0x8fe4ff], blow: 'zap', color: 0x8fe4ff, light: [0x4fa8e0, 0xffffff], like: 'lampai'
  });

  // ------------------------------------------------------------------ what flies, and the icons
  function note(p, x, y, c, d) { p.ell(x, y, 3.4, 2.7, c); p.line(x + 3, y, x + 3, y - 10, c, 2); p.line(x + 3, y - 10, x + 8, y - 7, d, 2); p.px(x - 1, y - 1, '#ffffff'); }
  Object.assign(K.props, {
    dulang_s: [23, 23, function (p) { p.ell(11.5, 11.5, 10, 10, '#8a5a1c'); p.ell(11.5, 11.5, 8.8, 8.8, '#d99a32'); p.ell(11.5, 11.5, 6, 6, '#f2c662'); p.line(6, 8, 10, 5, '#fff0b8', 2); p.rect(10, 10, 3, 3, '#a86c22'); }],
    not_s: [16, 17, function (p) { note(p, 5, 13, '#8fe4ff', '#ffffff'); }],
    nada: [27, 23, function (p) { p.ell(12, 12, 9, 8, '#2f78a8'); p.ell(12, 12, 6.8, 6, '#6fd0f8'); note(p, 9, 17, '#ffffff', '#d8f6ff'); [[21, 6], [24, 11], [21, 17]].forEach(function (u) { p.rect(u[0], u[1], 2, 2, '#8fe4ff'); }); }]
  });
  Object.assign(K.icons, {
    hit_kudin: function (p) { p.ell(11, 11, 9, 9, '#8a5a1c'); p.ell(11, 11, 7.6, 7.6, '#d99a32'); p.ell(11, 11, 5, 5, '#f2c662'); p.ell(9, 8, 2.6, 1.6, '#fff0b8'); p.rect(10, 10, 3, 3, '#a86c22'); },
    hit_leman: function (p) { club(p, [5, 17], [0.7071, -0.7071]); },
    hit_sani: function (p) { note(p, 6, 17, '#8fe4ff', '#ffffff'); p.line(16, 8, 19, 11, '#ffffff', 2); p.line(19, 11, 16, 14, '#ffffff', 2); },
    rempuh: function (p) { p.ell(13, 11, 5, 8.6, '#8a5a1c'); p.ell(14, 11, 4, 7.4, '#d99a32'); p.ell(14.6, 11, 2.4, 4.8, '#f2c662'); p.line(14, 6, 15, 10, '#fff0b8'); [[1, 5], [0, 11], [2, 17]].forEach(function (u) { p.line(u[0], u[1], u[0] + 6, u[1], '#ffffff', 2); }); p.poly([[18, 6], [22, 11], [18, 16]], '#ffffff'); },
    luruh: function (p) { club(p, [4, 3], [0.62, 0.78]); p.line(1, 20, 8, 18, '#e6c583', 2); p.line(21, 20, 17, 16, '#e6c583', 2); p.line(12, 21, 14, 19, '#fff0b0', 2); },
    nada: function (p) { note(p, 5, 16, '#ffffff', '#8fe4ff'); [[13, 5], [16, 8]].forEach(function (u, i) { p.line(u[0], 11 - u[1], u[0] + 3, 11, i ? '#6fd0f8' : '#8fe4ff', 2); p.line(u[0] + 3, 11, u[0], 11 + u[1], i ? '#6fd0f8' : '#8fe4ff', 2); }); },
    empat: function (p) {   // the three of them, one beside the other: hat, top-knot, and hair on end
      [[5, '#e8b83a', '#3a2c34'], [11, '#e8803a', '#b85a24'], [17, '#6fd0f8', '#f2eee6']].forEach(function (u, i) { var y = i === 1 ? 7 : 9; p.poly([[u[0] - 4, 21], [u[0] - 3, y + 4], [u[0] + 3, y + 4], [u[0] + 4, 21]], u[2]); p.ell(u[0], y, 3.4, 3.4, i === 1 ? '#a8683e' : '#c4844f'); });
      p.poly([[0, 7], [10, 7], [5, 0]], '#e8b83a'); p.ell(11, 4, 3.6, 2, '#3a2430'); p.ell(11, 1.6, 1.8, 1.6, '#3a2430'); p.poly([[13, 8], [14, 2], [16, 5], [18, 1], [19, 5], [21, 3], [21, 8]], '#2e2030'); p.px(4, 9, '#2a1a22'); p.px(7, 9, '#2a1a22'); p.px(10, 8, '#2a1a22'); p.px(13, 8, '#2a1a22'); p.px(16, 10, '#2a1a22'); p.px(19, 10, '#2a1a22');
    }
  });
})(window.LC);
