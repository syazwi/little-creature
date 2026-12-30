/* Lima Pendekar: the last four heroes from the story (v3.91). Puteri Bongsu of the seven sisters, Maya whose laugh makes people run,
 * the three friends Kudin, Leman and Sani who fight as one, and Si Kelam, the shadow that drinks light. They look as they do in
 * their chapters. How a person is drawn: moba-art-cast.js; poses: as in moba-art-wira.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var K = LC.MobaCast, X = K.wear, P = LC.MobaArt.pen, W = P.W, H = P.H, CX = P.CX, FLOOR = P.FLOOR, W1 = P.W1, W2 = P.W2, ST = P.ST;
  function clone(q, more) { return Object.assign({}, q, more); }

  // ------------------------------------------------------------------ Puteri Bongsu: hair as black as the deep, a pink flower, a dress of sea foam that ends in mist, and a blossom of the areca palm
  var INK = { a: '#0f0d16', b: '#241f30', c: '#4a4260' };
  function mayang(p, h, d) {   // a green stalk, and many strings of small pale flowers
    var a0 = Math.atan2(d[1], d[0]), i, a, pts = [];
    function at(turn, r) { return [h[0] + Math.cos(a0 + turn) * r, h[1] + Math.sin(a0 + turn) * r + r * r * 0.012]; }
    pts.push(at(0, 3)); for (i = -4; i < 5; i++) { pts.push(at(i * 0.14 - 0.05, i % 2 ? 15 : 17)); pts.push(at(i * 0.14 + 0.05, 13.5)); }
    p.poly(pts, '#f6e2a4'); for (i = -3; i < 4; i += 2) { a = at(i * 0.13, 6); p.line(a[0], a[1], at(i * 0.14, 13)[0], at(i * 0.14, 13)[1], '#dcc07c'); }
    for (i = -4; i < 5; i += 2) { a = at(i * 0.14, 15.5); p.rect(a[0], a[1], 2, 2, '#ffffff'); a = at(i * 0.12, 9.5); p.px(a[0], a[1], '#ffffff'); }
    for (i = -2; i <= 2; i += 2) {
      a = at(i * 0.17, 15);
      p.line(a[0], a[1], a[0], a[1] + 4, '#dcc07c'); p.rect(a[0], a[1] + 4, 2, 2, '#ffffff');
    }
    P.seg(p, h, d, -4, 6, '#5f9a4a', 3); P.seg(p, h, d, 3, 7, '#c9a26a', 3);   // the stalk, and the sheath it comes out of
  }
  function sea(q) { return Object.assign({ y: 3, f: [[-3, 0], [3, 0]], w: [0.75, -0.66] }, q); }
  function foam(o, p, c) {   // a dress that turns into spray
    var s = Math.round((o.q.hs || 0) * 0.9), g = o.g + 1, x = o.x;
    p.poly([[x - 4, o.hip - 2], [x + 5, o.hip - 2], [x + 9 - s * 0.3, g - 5], [x + 6 - s, g], [x + 2 - s * 0.6, g - 3], [x - 2 - s, g + 1], [x - 6 - s * 0.6, g - 3], [x - 9 - s, g - 1]], c[1]);
    p.poly([[x - 4, o.hip - 2], [x - 1, o.hip - 2], [x - 4 - s * 0.6, g - 4], [x - 9 - s, g - 1]], c[0]); p.line(x + 1, o.hip, x + 3 - s * 0.5, g - 5, c[2]); p.line(x + 4, o.hip + 1, x + 7 - s * 0.4, g - 6, c[2]); p.line(x - 5 - s * 0.6, g - 5, x + 8 - s * 0.3, g - 6, c[3]);
  }
  var bongsu = {
    skin: '#f3dcc6', dark: '#cfb09a', light: '#fff3e4', brow: '#241f30', lash: 1, lip: '#d0607a', blush: '#f7b0b4', sleeve: ['#a8dcec', '#74b4d0'], shine: ['#ffffff', '#8fe4f0'], end: 17, gear: mayang, hairBack: 1,
    back: function (p, o) { X.longHair(p, o, INK, Math.min(23, (o.g || 99) - o.hy - 3)); },
    low: function (p, o) { foam(o, p, ['#74b4d0', '#a8dcec', '#e0f6fb', '#ffffff']); },
    coat: function (p, o) {
      X.shirt(p, o, { a: '#74b4d0', b: '#a8dcec', c: '#e0f6fb', w: 5, v: 4 }); p.poly([[o.sx - 1, o.sy], [o.sx + 4, o.sy], [o.sx + 2, o.sy + 3]], '#f3dcc6'); [[0, 3], [1, 4], [3, 4], [4, 3]].forEach(function (u) { p.px(o.sx + u[0], o.sy + u[1], '#ffffff'); });   // a string of pearls
      X.sash(p, o, '#ffffff', '#ffffff', 5, 2); p.px(o.x + 2, o.hip - 1, '#ff8ab8');
    },
    hair: function (p, x, y, q) { return X.fringe(p, x, y, INK, q.hs); },
    hat: function (p, x, y) { X.flower(p, x - 5, y - 6, '#ff8ab8', '#ffe27a'); p.px(x + 1, y - 8, '#e0f6fb'); p.px(x + 4, y - 7, '#e0f6fb'); },
    air: function (p, o, end) {   // blossoms and spray
      var q = o.q, i; if (!q.petal) return; for (i = 0; i < 4 + q.petal * 3; i++) p.rect(end[0] + (i * 5) % 15 - 3, end[1] - 6 + Math.sin(i * 2.1) * 7 + i % 3, 2, i % 2 ? 1 : 2, ['#fff3c4', '#ffffff', '#8fe4f0'][i % 3]);
    }
  };
  K.add('bongsu', {
    poses: {
      stand: [sea({ n: [10, 5], r: [-8, 4], w: [0.77, -0.64], m: 'glad' }), sea({ y: 4, n: [10, 4], r: [-9, 3], w: [0.72, -0.69], m: 'sing', hs: 1 })],
      walk: [sea({ l: 3, n: [10, 5], r: [-5, 4], w: [0.94, -0.34], hs: 4 }), sea({ y: 4, l: 3, n: [10, 4], r: [-5, 5], w: [0.94, -0.34], hs: 5 }), sea({ y: 5, l: 3, n: [10, 4], r: [-5, 5], w: [0.94, -0.34], hs: 4 }), sea({ y: 4, l: 3, n: [10, 5], r: [-5, 4], w: [0.94, -0.34], hs: 3 })],
      attack: [sea({ l: -3, b: 1, n: [-7, -6], r: [8, 3], w: [-0.7, -0.7] }), sea({ l: 4, b: 1, n: [14, -1], r: [-7, 2], w: [1, 0], arc: [-1.7, 0.4, 22], petal: 1, hs: 3 }), sea({ l: 1, n: [10, 3], r: [-4, 5], w: [0.9, 0.2] })],
      attackb: [sea({ b: 2, n: [-4, 8], r: [8, 1], w: [-0.7, 0.6] }), sea({ y: 5, l: 3, n: [12, -9], r: [-8, 1], w: [0.7, -0.7], arc: [1.3, -0.9, 21], petal: 1, hs: 1 }), sea({ l: 1, n: [10, -4], r: [-5, 4], w: [0.6, -0.8] })],
      attackc: [sea({ y: 7, l: -1, n: [-3, -12], r: [6, -9], w: [-0.3, -1], glow: 1 }), sea({ l: 5, b: 3, n: [15, 1], r: [-8, -4], w: [1, 0.05], petal: 2, glow: 1, hs: 5 }), sea({ l: 2, n: [11, 3], r: [-4, 5], w: [0.9, 0] })],
      big: [sea({ y: 10, l: -2, n: [-4, -12], r: [7, -12], w: [-0.4, -1], glow: 2, m: 'glad', hs: -2 }), sea({ l: 6, b: 4, n: [16, 1], r: [-9, -5], w: [1, 0.1], arc: [-2.3, 0.5, 25], petal: 3, glow: 2, hs: 6 }), sea({ l: 2, b: 1, n: [12, 4], r: [-4, 5], w: [0.9, 0.2] })],
      cast: [sea({ b: 3, n: [9, 9], r: [8, 4], w: [1, 0.1], glow: 1 }), sea({ y: 6, l: 2, n: [12, -10], r: [-9, -4], w: [0.6, -0.8], petal: 2, glow: 1, m: 'glad', hs: 2 })],
      // Lagu Mayang: she sings, one hand held out to them
      castb: [sea({ l: -1, b: 1, n: [9, 8], r: [6, 0], w: [1, 0.1], glow: 1 }), sea({ y: 5, l: 3, n: [9, 9], r: [15, -4], w: [1, 0.3], m: 'sing', glow: 2, hs: 2 })],
      ult: [sea({ b: 5, n: [9, 8], r: [-4, 6], w: [1, 0], glow: 1 }), sea({ y: 11, n: [12, -10], r: [-12, -9], w: [0.7, -0.7], petal: 2, glow: 3, m: 'glad', hs: -3 }), sea({ y: 6, l: 1, n: [13, 0], r: [-12, 0], w: [0.95, -0.2], glow: 2, m: 'glad', hs: 2 })],
      hurt: [sea({ l: -4, n: [6, 5], r: [-9, -2], w: [0.6, 0.8], e: 1, hs: -3 })],
      ko: [sea({ y: 0, b: 7, l: 2, nod: [2, 2], n: [8, 8], r: [5, 8], w: [1, -0.1], e: 1 }), sea({ y: 0, b: 8, l: -1, nod: [1, 1], n: [9, 8], r: [-7, 9], w: [1, -0.1], sit: 1, e: 1 })]
    },
    draw: K.human(bongsu), face: K.portrait(bongsu), stride: 42, shot: 'mayang_s', trail: [15, 2.4, 0x8fe4f0], blow: 'zap', color: 0x8fe4f0, light: [0xa8dcec, 0xffffff], like: 'pelita', still: 1
  });

  // ------------------------------------------------------------------ Maya: long dark hair with a white flower, a white dress, and feet that hardly touch the ground
  var DUSK = { a: '#1c1420', b: '#37263a', c: '#5f465e' };
  function pale(q) { return Object.assign({ y: 3, f: [[-3, 0], [3, 0]], w: 'none' }, q); }
  var maya = {
    skin: '#d9a27a', dark: '#ac7856', light: '#f0c09a', brow: '#37263a', lash: 1, lip: '#b84a52', blush: '#ea9a86', sleeve: ['#f6f1f8', '#cfc6dc'], shine: ['#ffffff', '#c9a8ff'], end: 4, hairBack: 1,
    back: function (p, o) { X.longHair(p, o, DUSK, Math.min(25, (o.g || 99) - o.hy - 2)); },
    low: function (p, o) { foam(o, p, ['#cfc6dc', '#f0eaf5', '#ffffff', '#c9a8ff']); },
    coat: function (p, o) { X.shirt(p, o, { a: '#cfc6dc', b: '#f0eaf5', c: '#ffffff', w: 5, v: 4 }); p.line(o.sx, o.sy + 1, o.sx + 2, o.sy + 3, '#c9a8ff'); p.line(o.sx + 2, o.sy + 3, o.sx + 4, o.sy + 1, '#c9a8ff'); p.rect(o.x - 5, o.hip - 1, 11, 1, '#b79ad8'); },
    hair: function (p, x, y, q) { return X.fringe(p, x, y, DUSK, q.hs); },
    hat: function (p, x, y) { X.flower(p, x + 5, y - 7, '#ffffff', '#ffe27a'); },
    air: function (p, o) {   // the laugh runs ahead of her
      var q = o.q, i, k; if (!q.ring) return; for (k = 0; k < q.ring; k++) for (i = -3; i < 4; i++) p.px(o.hx + 12 + k * 5 - Math.abs(i) * 0.6, o.hy + 3 + i * (1.4 + k * 0.5), k % 2 ? '#ffffff' : '#c9a8ff');
    }
  };
  K.add('maya', {
    poses: {
      sad: [pale({ y: 1, nod: [1, 2], n: [4, 5], r: [5, 5], m: 'sad' })],
      stand: [pale({ n: [5, 2], r: [10, 6], m: 'glad' }), pale({ y: 4, n: [6, 0], r: [11, 4], m: 'laugh', ring: 1, hs: 1 })],
      walk: [pale({ l: 4, n: [8, 4], r: [-6, 4], hs: 5 }), pale({ y: 4, l: 4, n: [8, 3], r: [-6, 5], hs: 6 }), pale({ y: 5, l: 4, n: [8, 3], r: [-6, 5], hs: 5 }), pale({ y: 4, l: 4, n: [8, 4], r: [-6, 4], hs: 4 })],
      attack: [pale({ l: -3, b: 1, n: [-6, -3], r: [8, 1], m: 'glad' }), pale({ l: 5, b: 1, n: [15, -3], r: [-8, 1], glow: 1, hs: 4, m: 'glad' }), pale({ l: 2, n: [10, 1], r: [-3, 5], hs: 1 })],
      attackb: [pale({ l: -1, b: 2, n: [-3, 7], r: [8, 0] }), pale({ y: 5, l: 4, n: [13, -10], r: [-8, 0], arc: [1.2, -0.9, 20], glow: 1, hs: 2, m: 'glad' }), pale({ l: 1, n: [9, -4], r: [-3, 5] })],
      attackc: [pale({ y: 6, l: -2, n: [-4, -11], r: [7, -9], glow: 1, hs: -1 }), pale({ l: 6, b: 2, n: [16, 0], r: [13, 4], glow: 2, hs: 6, m: 'glad' }), pale({ l: 2, b: 1, n: [10, 3], r: [2, 5] })],
      big: [pale({ y: 10, l: -4, n: [-6, -12], r: [8, -12], glow: 2, hs: -3, m: 'glad' }), pale({ y: 4, l: 7, b: 2, n: [16, -2], r: [14, 4], glow: 3, ring: 2, hs: 7, m: 'laugh' }), pale({ l: 3, b: 1, n: [11, 3], r: [3, 5], hs: 2 })],
      // Hilai: the head goes back, and out it comes
      cast: [pale({ l: -5, b: 1, nod: [-2, 0], n: [4, 3], r: [6, 2], glow: 1, hs: -3 }), pale({ y: 5, l: 5, nod: [2, 0], n: [9, -2], r: [-9, -3], ring: 4, hs: 7, m: 'laugh' })],
      castb: [pale({ b: 3, n: [5, 4], r: [4, 5], glow: 2 }), pale({ y: 9, l: 3, n: [10, -9], r: [-10, -8], glow: 3, hs: 5, m: 'glad' })],
      ult: [pale({ b: 4, nod: [1, 1], n: [4, 4], r: [2, 5], glow: 1, hs: 1 }), pale({ y: 12, l: -3, nod: [-2, -1], n: [10, -11], r: [-12, -10], glow: 3, hs: -5, m: 'laugh' }), pale({ y: 8, l: 3, n: [14, -4], r: [-13, -3], ring: 3, glow: 2, hs: 7, m: 'laugh' })],
      hurt: [pale({ l: -4, n: [6, 5], r: [-9, -2], e: 1, hs: -4 })],
      ko: [pale({ y: 0, b: 7, l: 2, nod: [2, 2], n: [8, 8], r: [5, 8], e: 1 }), pale({ y: 0, b: 8, l: -1, nod: [1, 1], n: [8, 9], r: [-7, 9], sit: 1, e: 1 })]
    },
    draw: K.human(maya), face: K.portrait(maya), stride: 43, shot: 'gema', trail: [14, 2.4, 0xc9a8ff], blow: 'zap', color: 0xc9a8ff, light: [0x9a7ad8, 0xffffff], like: 'lampai', still: 1
  });

  // ------------------------------------------------------------------ Kudin, Leman and Sani: three friends, one hero. Kudin has the tall yellow hat, Leman a top-knot and an orange shirt, Sani hair that stands on end
  function keg(p, h, d) {
    var x = h[0] + d[0] * 6, y = h[1] + d[1] * 6;
    p.line(x, y - 4, x + 2, y - 8, '#83552a', 2);
    p.ell(x, y, 5, 5.5, '#648532');
    for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) {
      var a = x + i * 3 + (j ? 0 : 1), b = y + j * 3;
      p.rect(a - 1, b, 3, 1, '#a2bb42'); p.rect(a, b - 2, 1, 2, '#d4de67');
    }
    [-1, 1].forEach(function (side) { p.rect(x + side * 6, y - 1, 2, 1, '#91ad38'); });
  }
  function rebab(p, h, d) { P.seg(p, h, d, -4, 12, '#6a4029', 2); p.ell(h[0] - d[0] * 6, h[1] - d[1] * 6, 4.6, 4, '#a86a3a'); p.ell(h[0] - d[0] * 6, h[1] - d[1] * 6, 3, 2.4, '#e0b070'); P.seg(p, h, d, -6, 11, '#fff3c4', 1, 0.6); P.seg(p, h, d, 9, 10, '#e8a552', 5); P.seg(p, h, d, 12, 13, '#ffe08a', 4); }
  function pouch(p, h, d) { p.ell(h[0] + d[0] * 4, h[1] + d[1] * 4, 3.4, 3.4, '#c9a8ff'); p.ell(h[0] + d[0] * 4 - 1, h[1] + d[1] * 4 - 1, 1.6, 1.6, '#ffffff'); }
  var small = { leg: 7, torso: 7, sh: 5, arm: 3, reach: 5 };
  var KU = clone(small, {
    skin: '#c4844f', dark: '#96603a', light: '#dda270', brow: '#2a1a22', sleeve: ['#3a2c34', '#251c24'], shine: ['#fff3c4', '#c9a8ff'], end: 6, gear: pouch, beard: null,
    low: function (p, o) { X.trousers(p, o, { a: '#6a5030', b: '#4a3822', boot: '#c4844f', boot2: '#96603a' }); }, coat: function (p, o) { X.shirt(p, o, { a: '#251c24', b: '#3a2c34', c: '#5c4854' }); X.sash(p, o, '#e8b83a', '#ffe08a', 5, 3); },
    hair: function (p, x, y) { p.ell(x - 1, y - 1.6, 7.4, 6.8, '#2a1a22'); p.rect(x - 8, y - 1, 3, 5, '#2a1a22'); },
    hat: function (p, x, y, q) { var k = Math.round((q.hs || 0) * 0.5); p.poly([[x - 9, y - 4], [x + 9, y - 4], [x + 5, y - 9], [x + 1 - k, y - 17], [x - 5 - k, y - 19], [x - 4, y - 12]], '#e8b83a'); p.poly([[x - 9, y - 4], [x - 4, y - 4], [x - 2, y - 12], [x - 5 - k, y - 19], [x - 4, y - 12]], '#b98724'); p.line(x + 1 - k, y - 16, x + 5, y - 9, '#ffe99a'); p.rect(x - 10, y - 5, 21, 2, '#c98f2e'); p.rect(x - 6, y - 7, 13, 1, '#7a4a8a'); }
  }), kudin = K.human(KU);
  var LE = clone(small, {
    skin: '#a8683e', dark: '#7e4a2c', light: '#c4885a', brow: '#2a1a22', sleeve: ['#e8803a', '#b85a24'], shine: ['#ffe27a', '#ff9a3c'], end: 9, gear: keg, sh: 6,
    low: function (p, o) { X.trousers(p, o, { a: '#7a5a34', b: '#5a4226', boot: '#a8683e', boot2: '#7e4a2c' }); }, coat: function (p, o) { X.shirt(p, o, { a: '#b85a24', b: '#e8803a', c: '#ffb06a', w: 6, v: 6 }); X.sash(p, o, '#5a4226', '#8a683c', 6, 2); },
    hair: function (p, x, y) { p.ell(x - 1, y - 2, 7.8, 7.2, '#3a2430'); return function () { p.poly([[x - 8, y + 1], [x - 8, y - 5], [x - 3, y - 9], [x + 4, y - 9], [x + 8, y - 4], [x + 3, y - 6], [x - 3, y - 4]], '#3a2430'); }; },
    hat: function (p, x, y) { p.ell(x - 1, y - 11, 3.4, 3, '#3a2430'); p.rect(x - 3, y - 9, 5, 1, '#ffd166'); p.px(x - 2, y - 13, '#6a4a58'); }
  }), leman = K.human(LE);
  var SA = clone(small, {
    skin: '#c4844f', dark: '#96603a', light: '#dda270', brow: '#2a1a22', sleeve: ['#f2eee6', '#c4bcc8'], shine: ['#8fe4ff', '#ffffff'], end: 13, gear: rebab,
    low: function (p, o) { X.trousers(p, o, { a: '#33507e', b: '#223658', boot: '#c4844f', boot2: '#96603a' }); }, coat: function (p, o) { X.shirt(p, o, { a: '#c4bcc8', b: '#f2eee6', c: '#ffffff' }); p.rect(o.sx - 4, o.sy + 4, 9, 2, '#3f78c0'); },
    hair: function (p, x, y) { p.ell(x - 1, y - 1.8, 7.6, 7, '#2e2030'); },
    hat: function (p, x, y, q) { var k = Math.round((q.hs || 0) * 0.4), i; for (i = 0; i < 6; i++) p.poly([[x - 9 + i * 3, y - 4], [x - 9 + i * 3 - k, y - 13 - (i % 2) * 3], [x - 5 + i * 3, y - 5]], '#2e2030'); p.rect(x - 8, y - 6, 16, 3, '#2e2030'); p.rect(x + 9, y - 4, 2, 3, '#8fe4ff'); p.px(x + 9, y - 5, '#ffffff'); }
  }), sani = K.human(SA);
  // each pose has the three of them: k, l and s. at: where they stand. z: who is drawn last, so in front
  function trio(q) {
    var s = P.sheet(W, H), at = q.at; q.z.forEach(function (n) { var o = q[n]; if (!o) return; s.shift(at[n === 'k' ? 0 : n === 'l' ? 1 : 2], 0); (n === 'k' ? kudin : n === 'l' ? leman : sani)(o, s); }); s.shift(0, 0); return s;
  }
  // The friends appear separately in Story. In Lima Pendekar they have moves of their own: moba-art-sekawan.js
  K.looks = { kudin: KU, leman: LE, sani: SA };
  K.friends = { kudin: [kudin, 'k'], leman: [leman, 'l'], sani: [sani, 's'] };
  function ku(q) { return Object.assign({ f: ST, n: [7, 5], r: [-5, 7], w: 'none' }, q); }
  function le(q) { return Object.assign({ f: ST, n: [6, 6], r: [-6, 7], w: 'none' }, q); }
  function sa(q) { return Object.assign({ f: ST, n: [5, 6], r: [8, 2], w: [0.75, -0.66], two: 1 }, q); }
  function three(poses) { Object.keys(poses).forEach(function (k) { poses[k].forEach(function (q) { q.at = q.at || [2, -17, 17]; q.z = q.z || ['l', 's', 'k']; }); }); return poses; }   // all of them have both, so that there is something in between
  function threeWalk(i) { var f = [[[-6, 1], [5, 2]], [[-2, 2], [2, 0]], [[5, 2], [-6, 1]], [[2, 0], [-2, 2]]], g = function (j) { return f[(i + j) % 4]; }; return { k: ku({ l: 2, f: g(0), y: i % 2, n: [7, 4], r: [-5, 6], hs: 2 }), l: le({ l: 2, f: g(1), y: (i + 1) % 2, n: [7, 5], r: [-4, 6], hs: 2 }), s: sa({ l: 2, f: g(2), y: i % 2, hs: 2 }) }; }
  K.add('sekawan', {
    poses: three({
      stand: [0, 1].map(function (f) {
        return { k: ku({ b: f, n: [7, 5], w: [1, -0.3], m: 'glad' }),
          l: le({ b: 1 - f, n: [-8, 5], w: [-0.95, -0.3], m: 'glad' }), s: sa({ b: f, m: f ? 'sing' : 'glad' }) };
      }),
      walk: [0, 1, 2, 3].map(threeWalk),
      // by turns: Kudin throws a puff of smoke, Leman a durian, Sani plays a note
      attack: [{ k: ku({ l: -3, b: 2, f: W1, n: [-7, -4], r: [8, 2], w: [-0.7, -0.7], m: 'fight' }), l: le({ b: 1 }), s: sa({}) }, { k: ku({ l: 5, b: 2, f: W2, n: [14, -2], r: [-7, 3], hs: 3, m: 'fight', glow: 1 }), l: le({ m: 'glad' }), s: sa({ b: 1 }) }, { k: ku({ l: 2, n: [9, 3] }), l: le({}), s: sa({}) }],
      attackb: [{ z: ['s', 'k', 'l'], k: ku({ b: 1 }), l: le({ l: -3, b: 3, f: W1, n: [-6, -8], r: [7, -3], w: [-0.5, -0.86], m: 'fight' }), s: sa({}) }, { z: ['s', 'k', 'l'], at: [0, -10, 17], k: ku({ l: -2, b: 1, m: 'glad' }), l: le({ y: 3, l: 5, b: 1, f: W2, n: [14, -3], r: [-7, 1], hs: 3, m: 'fight', pow: 1 }), s: sa({}) }, { k: ku({}), l: le({ l: 1, n: [9, 3] }), s: sa({}) }],
      attackc: [{ z: ['l', 'k', 's'], k: ku({}), l: le({ b: 1 }), s: sa({ b: 2, n: [3, 6], r: [8, 0], m: 'fight', glow: 1 }) }, { z: ['l', 'k', 's'], k: ku({ m: 'glad' }), l: le({ m: 'glad' }), s: sa({ y: 2, l: 3, f: W1, n: [6, 5], r: [10, 0], m: 'sing', glow: 2, hs: 3 }) }, { k: ku({}), l: le({}), s: sa({ l: 1 }) }],
      big: [{ k: ku({ y: 4, l: -3, f: [[-5, 3], [5, 4]], n: [-5, -11], r: [6, -8], w: [-0.5, -0.86], m: 'fight', glow: 1 }), l: le({ y: 3, l: -2, n: [-5, -9], r: [6, -9], w: [0, -1], m: 'fight' }), s: sa({ y: 2, b: 1, m: 'fight', glow: 1 }) }, { k: ku({ l: 6, b: 4, f: W2, n: [15, 0], r: [-8, 0], hs: 5, m: 'fight', glow: 2 }), l: le({ l: 5, b: 3, f: W2, n: [14, 1], r: [-7, 0], hs: 4, m: 'fight', pow: 1 }), s: sa({ l: 4, b: 2, f: W1, m: 'sing', glow: 2, hs: 4 }) }, { k: ku({ l: 2, b: 1 }), l: le({ l: 2, b: 1 }), s: sa({ l: 1 }) }],
      cast: [{ k: ku({ b: 4, f: W1, n: [6, 7], r: [3, 7], w: [0.2, 1], m: 'fight', glow: 1 }), l: le({ b: 2, n: [5, 4], r: [8, 3] }), s: sa({ b: 1 }) }, { k: ku({ y: 2, n: [11, -9], r: [-9, -8], m: 'glad', glow: 2, hs: -1 }), l: le({ l: 2, n: [12, -5], r: [-5, 3], m: 'glad' }), s: sa({ y: 1, m: 'sing', glow: 1 }) }],
      // Tolak Ramai-ramai: shoulder to shoulder
      castb: [{ at: [4, -9, 14], k: ku({ l: -3, b: 4, f: W1, n: [7, 0], r: [9, 2], m: 'fight' }), l: le({ l: -3, b: 4, f: W1, n: [7, 0], r: [9, 2], m: 'fight' }), s: sa({ l: -2, b: 3, w: 'none', two: 0, n: [6, 1], r: [9, 2], m: 'fight' }) }, { at: [2, -11, 13], k: ku({ l: 8, b: 4, f: [[-14, 0], [6, 0]], n: [16, 0], r: [15, 3], m: 'fight', hs: 5, dash: 1 }), l: le({ l: 8, b: 4, f: [[-13, 0], [6, 0]], n: [16, 1], r: [15, 4], m: 'fight', hs: 5 }), s: sa({ l: 7, b: 3, f: [[-12, 0], [6, 0]], w: 'none', two: 0, n: [15, 0], r: [14, 4], m: 'fight', hs: 5 }) }],
      ult: [{ k: ku({ b: 4, n: [6, 5], r: [3, 5], glow: 1, m: 'fight' }), l: le({ b: 4, n: [6, 5], r: [3, 5], m: 'fight' }), s: sa({ b: 3, m: 'fight', glow: 1 }) }, { k: ku({ y: 5, n: [9, -12], r: [-9, -11], glow: 3, m: 'glad', hs: -2 }), l: le({ y: 4, n: [9, -11], r: [-9, -11], glow: 1, m: 'glad' }), s: sa({ y: 3, w: 'none', two: 0, n: [9, -11], r: [-9, -11], glow: 1, m: 'glad' }) }, { k: ku({ l: 5, b: 2, f: W2, n: [15, -2], r: [13, 3], glow: 2, m: 'fight', hs: 5 }), l: le({ l: 4, b: 2, f: W1, n: [14, -2], r: [12, 3], m: 'fight', hs: 4 }), s: sa({ l: 4, b: 2, f: W1, w: 'none', two: 0, n: [14, -2], r: [12, 3], m: 'fight', hs: 4 }) }],
      hurt: [{ k: ku({ l: -4, n: [6, 4], r: [-9, -2], e: 1, hs: -3 }), l: le({ l: -3, n: [5, 2], r: [-8, 0], e: 1 }), s: sa({ l: -3, w: 'none', two: 0, n: [5, 2], r: [-8, 0], e: 1, hs: -2 }) }],
      ko: [{ k: ku({ b: 6, l: 2, nod: [2, 2], n: [8, 8], r: [5, 8], e: 1 }), l: le({ b: 6, l: 2, nod: [2, 1], n: [8, 8], r: [4, 8], e: 1 }), s: sa({ b: 6, l: 2, w: 'none', two: 0, n: [7, 8], r: [4, 8], e: 1 }) }, { k: ku({ b: 6, l: -1, f: [[8, 1], [12, 0]], nod: [1, 1], n: [8, 9], r: [-7, 9], sit: 1, e: 1 }), l: le({ b: 6, l: -2, f: [[7, 1], [11, 0]], nod: [-1, 1], n: [7, 9], r: [-7, 9], sit: 1, e: 1 }), s: sa({ b: 6, l: 0, f: [[7, 1], [11, 0]], w: 'none', two: 0, n: [7, 9], r: [-7, 9], sit: 1, e: 1 }) }]
    }),
    draw: trio, face: K.portrait(clone(KU, { faceY: 17 })),
    tall: 38, stride: 36, shot: 'asap_s', trail: [14, 3, 0xe8e0f4], blow: 'hit', color: 0xffd166, light: [0xe8b83a, 0xffffff], like: 'kancil'
  });

  // ------------------------------------------------------------------ Si Kelam: a cloak of night with nobody in it, and two pale eyes
  // l: lean, y: off the ground, b: how low, n and r: the hands (none: hidden in the cloak), s: how far the cloak spreads, e: hurt, o: mouth, eye: how wide
  var DK = { d: '#120d1e', m: '#231a38', l: '#3d2f5e', g: '#5e4a8c', e: '#dcd4ff', c: '#a58ae8' };
  function hand(p, a, b, near) {   // a sleeve, and three claws of shadow
    p.line(a[0], a[1], b[0], b[1], near ? DK.l : DK.d, 4); p.line(a[0], a[1] + 1, b[0], b[1] + 1, near ? DK.m : DK.d, 3); var dx = b[0] - a[0] < 0 ? -1 : 1, i;
    for (i = -1; i < 2; i++) p.line(b[0], b[1] + i, b[0] + dx * 5, b[1] + i * 3, near ? DK.c : DK.g);
  }
  function kelamHead(p, x, y, q) {
    var t = Math.round((q.hs || 0) * 0.7), w = q.eye === undefined ? 1 : q.eye;
    p.poly([[x - 9, y + 7], [x - 10, y - 2], [x - 7, y - 9], [x - 2, y - 12], [x - 6 - t, y - 17], [x + 2, y - 13], [x + 8, y - 8], [x + 10, y], [x + 9, y + 7]], DK.m); p.poly([[x - 9, y + 7], [x - 10, y - 2], [x - 7, y - 9], [x - 3, y - 11], [x - 6, y - 3], [x - 5, y + 7]], DK.d);
    p.line(x - 1, y - 11, x + 6, y - 7, DK.g); p.line(x + 6, y - 7, x + 8, y - 2, DK.l); p.ell(x + 2, y, 6.4, 6.6, DK.d);
    if (q.e) { p.line(x - 1, y - 2, x + 2, y, DK.e); p.line(x - 1, y + 2, x + 2, y, DK.e); p.line(x + 8, y - 2, x + 5, y, DK.e); p.line(x + 8, y + 2, x + 5, y, DK.e); return; }
    p.rect(x - 1, y - 2, 4, 3 + w, DK.e); p.rect(x + 5, y - 2, 3, 3 + w, DK.e); p.rect(x + 1, y - 1, 2, 2, '#ffffff'); p.rect(x + 6, y - 1, 2, 2, '#ffffff'); p.line(x - 2, y - 3, x + 2, y - 2, DK.d); p.line(x + 8, y - 3, x + 5, y - 2, DK.d);
    if (q.o) p.ell(x + 4, y + 4 + q.o * 0.3, 1.6 + q.o * 0.6, q.o, '#c9b8ff');
  }
  function kelam(q) {
    var s = P.sheet(W, H), g = FLOOR - 1 - (q.y || 0), l = q.l || 0, b = q.b || 0, k = q.s || 0, x = CX + Math.round(l / 2), sx = CX + l, sy = g - 17 + b, t = Math.round((q.hs || 0) * 1.4), hx = sx + 1 + (q.nod ? q.nod[0] : 0), hy = sy - 7 + (q.nod ? q.nod[1] : 0), i, u;
    if (q.r) s.layer(function (p) { hand(p, [sx + 3, sy + 2], [sx + q.r[0], sy + q.r[1]], false); });
    s.layer(function (p) {   // the cloak, torn at the hem
      var L = x - 9 - k - t, R = x + 9 + k - t * 0.4, pts = [[sx - 6, sy - 3], [sx + 6, sy - 3], [sx + 8 + k * 0.5, sy + 6]];
      for (i = 0; i <= 8; i++) { u = i / 8; pts.push([R + (L - R) * u - (i % 2) * t * 0.3, g + 1 - (i % 2 ? 4 + (i % 3) : 0)]); } pts.push([sx - 8 - k * 0.5 - t * 0.4, sy + 6]); p.poly(pts, DK.m);
      p.poly([[sx - 6, sy - 3], [sx - 2, sy - 3], [x - 3 - t * 0.6, g - 4], [L + 1, g], [sx - 8 - k * 0.5 - t * 0.4, sy + 6]], DK.d); p.line(sx + 5, sy, R - 2, g - 5, DK.g); p.line(sx + 1, sy + 3, x + 3 - t * 0.5, g - 5, DK.l); [[2, 6], [-1, 10], [5, 9]].forEach(function (v) { p.px(x + v[0], sy + v[1], DK.c); });
    });
    s.layer(function (p) { kelamHead(p, Math.round(hx), Math.round(hy), q); });
    s.layer(function (p) { p.rect(sx - 1, sy + 1, 5, 1, DK.g); p.rect(sx, sy, 3, 3, DK.c); p.px(sx + 1, sy + 1, DK.e); });
    if (q.n) s.layer(function (p) { hand(p, [sx - 2, sy + 2], [sx + q.n[0], sy + q.n[1]], true); });
    s.layer(function (p) {
      if (q.arc) P.arc(p, sx, sy + 5, q.arc[0], q.arc[1], q.arc[2], q.flat);
      if (q.dash) for (i = 0; i < 4; i++) p.line(sx - 14 - i % 2 * 5, sy - 5 + i * 5, sx - 23 - i % 2 * 5, sy - 5 + i * 5, i % 2 ? DK.c : DK.g);
      if (q.sip) for (i = 0; i < 4 + q.sip * 4; i++) { u = i / (4 + q.sip * 4); p.rect(hx + 8 + u * 20, hy + 4 + Math.sin(i * 1.8) * (2 + u * 7), 2, 1 + i % 2, ['#fff3c4', '#ffd166', '#ffffff'][i % 3]); }
      if (q.glow) [[-10, -18], [12, -15], [-13, -6], [16, -5], [2, -24], [-15, 4], [18, 5]].slice(0, 3 + q.glow * 2).forEach(function (v, j) { p.rect(sx + v[0], sy + v[1], 1 + j % 2, 1 + j % 2, j % 2 ? DK.e : DK.c); });
      if (q.pool) { p.ell(CX, FLOOR - 2, 17, 3, DK.d); p.ell(CX, FLOOR - 2.6, 12, 1.6, DK.l); }
    }, false);
    return s;
  }
  K.add('kelam', {
    poses: {
      stand: [{ y: 2, n: [12, 6], r: [-12, 8] }, { y: 3, s: 1, hs: 1, n: [13, 4], r: [-13, 7], eye: 0 }],
      walk: [{ y: 3, l: 5, hs: 4 }, { y: 4, l: 5, hs: 5, s: 1 }, { y: 3, l: 5, hs: 4 }, { y: 2, l: 5, hs: 3 }],
      attack: [{ y: 2, l: -4, n: [-9, -5], r: [8, 1], eye: 0 }, { y: 2, l: 7, b: 3, n: [16, 2], r: [-8, 1], arc: [-1.6, 0.6, 22], hs: 4 }, { y: 2, l: 3, n: [10, 5] }],
      attackb: [{ y: 1, l: -1, b: 4, n: [-7, 7], r: [7, 0], eye: 0 }, { y: 5, l: 6, n: [13, -9], r: [-7, 2], arc: [1.3, -0.9, 21], hs: 2 }, { y: 3, l: 2, n: [9, -3] }],
      attackc: [{ y: 6, l: -3, n: [-6, -11], r: [7, -9], glow: 1, hs: -1, eye: 0 }, { y: 2, l: 9, b: 4, n: [16, 3], r: [14, -2], arc: [-0.8, 0.9, 24], flat: 1, hs: 5 }, { y: 2, l: 4, b: 2, n: [11, 5], r: [6, 6] }],
      big: [{ y: 10, l: -3, s: 5, n: [-9, -11], r: [10, -11], glow: 2, hs: -2, eye: 2, o: 2 }, { y: 1, l: 10, b: 6, s: 2, n: [16, 4], r: [15, -3], arc: [-2.4, 0.6, 26], dash: 1, hs: 6, eye: 2 }, { y: 2, l: 5, b: 3, n: [12, 5], r: [7, 6] }],
      // Telan Cahaya: the mouth opens, and the light goes in
      cast: [{ y: 3, l: -4, s: 3, n: [-6, 0], r: [9, -3], o: 2, glow: 1, hs: -2 }, { y: 4, l: 6, s: 4, n: [13, -6], r: [12, 6], o: 4, sip: 2, eye: 2, hs: 3 }],
      castb: [{ y: 0, b: 7, s: 4, pool: 1, eye: 0 }, { y: 0, b: 12, s: 7, pool: 1, nod: [0, 3], eye: 0 }],
      ult: [{ y: 1, b: 5, s: 3, glow: 1, n: [7, 6], r: [4, 6], eye: 0 }, { y: 12, s: 11, n: [15, -11], r: [-15, -10], glow: 3, o: 3, eye: 2, hs: -2 }, { y: 7, l: 3, s: 8, n: [16, 0], r: [-14, 0], glow: 2, o: 2, eye: 2, hs: 3 }],
      hurt: [{ y: 2, l: -6, n: [5, 4], r: [-10, -2], e: 1, hs: -4 }],
      ko: [{ y: 0, b: 8, l: 2, s: 3, nod: [2, 2], e: 1 }, { y: 0, b: 11, l: 0, s: 6, nod: [1, 2], e: 1 }]
    },
    draw: kelam, face: function () { var f = P.sheet(24, 24, '#0a0712'); f.layer(function (p) { kelamHead(p, 11, 15, { eye: 1 }); }); return f; },
    tall: 38, stride: 44, blow: 'slash', close: 1, color: 0xa58ae8, light: [0x5e4a8c, 0xdcd4ff], like: 'kancil', still: 1,
    strokes: [['claw', 32, 1, 7], ['claw', 31, -1, 7], ['claw', 34, 1, 5]]
  });

  // ------------------------------------------------------------------ what they throw, and what stands on the ground
  Object.assign(K.props, {
    mayang_s: [17, 13, function (p) { var i; for (i = 0; i < 9; i++) p.rect(3 + i * 1.3, 6 + Math.sin(i * 1.7) * 3, 2, 2, i % 2 ? '#fff3c4' : '#f0d88a'); p.line(1, 7, 6, 6, '#5f9a4a'); p.rect(13, 5, 2, 2, '#ffffff'); }],
    gema: [13, 17, function (p) { p.line(4, 2, 8, 6, '#c9a8ff', 2); p.line(8, 6, 8, 10, '#ffffff', 2); p.line(8, 10, 4, 14, '#c9a8ff', 2); p.line(2, 5, 4, 8, '#8f6ad0'); p.line(4, 8, 2, 11, '#8f6ad0'); }],
    lagu: [23, 21, function (p) { p.ell(6, 15, 3.6, 2.8, '#8fe4f0'); p.line(9, 14, 9, 4, '#8fe4f0', 2); p.line(9, 4, 17, 2, '#ffffff', 2); p.line(17, 2, 17, 12, '#8fe4f0', 2); p.ell(14, 13, 3.6, 2.8, '#ffffff'); p.px(4, 5, '#ff8ab8'); p.px(20, 17, '#ff8ab8'); }],
    asap_s: [16, 13, function (p) { p.ell(6, 7, 4, 4, '#e8e0f4'); p.ell(10, 6, 3.4, 3.4, '#ffffff'); p.ell(8, 9, 3, 2.4, '#bfb2d6'); p.px(3, 3, '#c9a8ff'); }],
    durian_s: [19, 19, function (p) { for (var i = 0; i < 12; i++) p.poly([[9.5 + Math.cos(i * 0.524 - 0.2) * 5, 9.5 + Math.sin(i * 0.524 - 0.2) * 5], [9.5 + Math.cos(i * 0.524) * 8.6, 9.5 + Math.sin(i * 0.524) * 8.6], [9.5 + Math.cos(i * 0.524 + 0.2) * 5, 9.5 + Math.sin(i * 0.524 + 0.2) * 5]], '#5a7426'); p.ell(9.5, 9.5, 5.6, 5.6, '#8aa83e'); p.ell(8, 8, 2.8, 2.6, '#b8d060'); p.rect(9, 1, 2, 3, '#6a4a2a'); }],
    adik: [30, 38, function (p) {   // one of the seven, dancing: seen from the side, all of water
      p.poly([[12, 14], [18, 14], [23, 32], [19, 35], [15, 32], [11, 36], [6, 32]], '#8fd8ea'); p.poly([[12, 14], [14, 14], [10, 32], [6, 32]], '#5fb0cc'); p.poly([[11, 9], [6, 10], [4, 20], [8, 24], [12, 16]], '#3a5f7e'); p.ell(15, 8, 5, 5, '#e0f6fb'); p.poly([[9, 8], [10, 3], [15, 1], [20, 4], [20, 7], [15, 5], [12, 9]], '#3a5f7e');
      p.line(18, 15, 25, 9, '#e0f6fb', 2); p.line(12, 15, 5, 13, '#c4ecf6', 2); p.rect(16, 7, 1, 2, '#2a4a68'); p.rect(19, 7, 1, 2, '#2a4a68'); p.rect(10, 4, 3, 3, '#ff8ab8'); p.line(9, 28, 20, 28, '#e0f6fb');
    }],
    rebab: [26, 12, function (p) { rebab(p, [12, 6], [1, 0]); }]
  });

  // ------------------------------------------------------------------ icons, 22 x 22
  function note(p, x, y, c) { p.ell(x, y, 2.6, 2, c); p.line(x + 2, y, x + 2, y - 7, c); p.line(x + 2, y - 7, x + 5, y - 5, c); }
  Object.assign(K.icons, {
    hit_bongsu: function (p) { mayang(p, [6, 17], [0.7071, -0.7071]); },
    kolam: function (p) { var i; p.ell(11, 18, 9, 2.6, '#4ab8c8'); for (i = 0; i < 5; i++) { p.line(11, 5, 3 + i * 4, 14 - Math.abs(i - 2) * -1, i % 2 ? '#fff3c4' : '#f0d88a', 2); } p.rect(10, 2, 3, 5, '#5f9a4a'); p.rect(10, 16, 3, 4, '#ffffff'); p.rect(9, 17, 5, 2, '#ffffff'); },
    lagu: function (p) { note(p, 5, 16, '#8fe4f0'); note(p, 13, 12, '#ffffff'); p.poly([[14, 17], [12, 15], [13, 13], [15, 14], [17, 13], [19, 15], [15, 20]], '#ff8ab8'); },
    beradik: function (p) { for (var i = 0; i < 7; i++) { var a = i * 0.898 - 1.57, x = 11 + Math.cos(a) * 7.6, y = 11 + Math.sin(a) * 7; p.rect(x - 1, y - 2, 3, 2, '#e0f6fb'); p.poly([[x, y - 1], [x + 2.6, y + 4], [x - 2.6, y + 4]], i % 2 ? '#8fd8ea' : '#5fb0cc'); } p.ell(11, 11, 2.6, 2.6, '#ff8ab8'); p.px(11, 11, '#ffe27a'); },
    hit_maya: function (p) { [[4, '#8f6ad0'], [9, '#c9a8ff'], [14, '#ffffff']].forEach(function (u, i) { var r = 4 + i * 2; p.line(u[0], 11 - r, u[0] + 3, 11 - r / 2, u[1], 2); p.line(u[0] + 3, 11 - r / 2, u[0] + 3, 11 + r / 2, u[1], 2); p.line(u[0] + 3, 11 + r / 2, u[0], 11 + r, u[1], 2); }); },
    hilai: function (p) { p.ell(7, 11, 5.6, 6.6, '#d9a27a'); p.poly([[1, 12], [1, 5], [6, 2], [12, 5], [8, 6], [4, 10], [3, 17]], '#37263a'); p.ell(9, 14, 2, 3, '#5a1c2c'); p.rect(6, 9, 2, 1, '#2a1a22'); p.rect(10, 9, 2, 1, '#2a1a22'); [[14, 5], [17, 7]].forEach(function (u) { p.line(u[0], 11 - u[1], u[0] + 2, 11, '#c9a8ff'); p.line(u[0] + 2, 11, u[0], 11 + u[1], '#c9a8ff'); }); },
    hilang: function (p) { p.poly([[4, 19], [6, 9], [10, 9], [12, 19]], '#5f5278'); p.ell(8, 6, 3.4, 3.4, '#5f5278'); p.poly([[11, 19], [13, 8], [18, 8], [20, 19]], '#f0eaf5'); p.ell(15.5, 5, 3.4, 3.4, '#d9a27a'); p.poly([[12, 6], [12, 2], [17, 1], [19, 4], [14, 4], [13, 12]], '#37263a'); p.px(3, 4, '#c9a8ff'); p.px(2, 12, '#c9a8ff'); },
    jerit: function (p) { p.ell(11, 11, 9.6, 9.6, '#4a3870'); p.ell(11, 11, 7.6, 7.6, '#8f6ad0'); p.ell(11, 11, 5.4, 5.4, '#e4d4ff'); p.ell(11, 11.6, 2.2, 3.2, '#2a1a3a'); [[11, 0], [11, 20], [0, 11], [20, 11]].forEach(function (u) { p.rect(u[0], u[1], 2, 2, '#ffffff'); }); },
    hit_sekawan: function (p) { p.ell(6, 15, 4, 4, '#e8e0f4'); p.ell(16, 14, 4, 4, '#8aa83e'); for (var i = 0; i < 6; i++) p.px(16 + Math.cos(i) * 5, 14 + Math.sin(i) * 5, '#5a7426'); note(p, 9, 8, '#8fe4ff'); },
    mantera: function (p) { p.poly([[2, 3], [18, 2], [20, 18], [4, 20]], '#ead9b0'); p.poly([[2, 3], [5, 3], [7, 20], [4, 20]], '#c9a870'); p.ell(9, 8, 2.6, 2.4, '#c9a8ff'); p.ell(15, 8, 2.6, 2.4, '#8aa83e'); note(p, 11, 17, '#3f78c0'); },
    asap: function (p) { p.ell(7, 13, 5, 5, '#bfb2d6'); p.ell(13, 11, 6, 6, '#e8e0f4'); p.ell(11, 15, 6, 4, '#ffffff'); p.rect(8, 10, 2, 2, '#2a1a22'); p.rect(13, 10, 2, 2, '#2a1a22'); },
    durian: function (p) { p.ell(11, 12, 6.4, 6.6, '#8aa83e'); for (var i = 0; i < 12; i++) p.rect(11 + Math.cos(i * 0.52) * 7.4, 12 + Math.sin(i * 0.52) * 7.6, 2, 2, '#5a7426'); p.ell(9, 10, 2.6, 2.6, '#b8d060'); p.rect(10, 1, 2, 4, '#6a4a2a'); },
    sorak: function (p) { note(p, 5, 14, '#8fe4ff'); note(p, 13, 11, '#ffffff'); note(p, 9, 20, '#ffd166'); },
    rempuh: function (p) { [['#e8803a', 3], ['#3a2c34', 8], ['#f2eee6', 13]].forEach(function (u, i) { p.poly([[u[1] - 2, 19], [u[1], 9], [u[1] + 5, 9], [u[1] + 3, 19]], u[0]); p.ell(u[1] + 3, 6 + (i === 1 ? 0 : 1), 2.8, 2.8, i === 1 ? '#c4844f' : '#a8683e'); }); p.poly([[5, 4], [14, 4], [9, 0]], '#e8b83a'); p.line(17, 7, 21, 10, '#ffffff', 2); p.line(21, 10, 17, 13, '#ffffff', 2); },
    empat: function (p) { ['#c9a8ff', '#8aa83e', '#8fe4ff', '#ffd166'].forEach(function (c, i) { p.poly([[1, 4 + i * 4], [16, 4 + i * 4], [16, 7 + i * 4], [1, 7 + i * 4]], c); }); p.poly([[15, 1], [21, 11], [15, 21]], '#ffffff'); p.rect(3, 10, 8, 2, '#ffffff'); },
    hit_kelam: function (p) { [[4, 3, 14, 19], [8, 2, 18, 17], [1, 7, 9, 20]].forEach(function (u, i) { p.line(u[0], u[1], u[2], u[3], i ? '#5e4a8c' : '#a58ae8', 2); p.line(u[0] + 1, u[1], u[2] + 1, u[3], '#dcd4ff'); }); },
    telan: function (p) { p.ell(6, 11, 6, 8, '#231a38'); p.ell(8, 12, 3.4, 5, '#c9b8ff'); p.ell(8, 12, 2, 3.4, '#120d1e'); p.rect(4, 5, 2, 2, '#dcd4ff'); p.rect(8, 5, 2, 2, '#dcd4ff'); [[13, 11], [16, 8], [16, 14], [19, 11], [20, 5], [20, 17]].forEach(function (u, i) { p.rect(u[0], u[1], 2, 2, i % 2 ? '#ffd166' : '#fff3c4'); }); },
    larut: function (p) { p.ell(11, 17, 9.6, 3.2, '#231a38'); p.ell(11, 16.4, 7, 1.8, '#5e4a8c'); p.poly([[5, 16], [8, 6], [11, 3], [14, 7], [17, 16]], '#231a38'); p.rect(8, 9, 2, 2, '#dcd4ff'); p.rect(12, 9, 2, 2, '#dcd4ff'); p.px(4, 7, '#a58ae8'); p.px(18, 6, '#a58ae8'); p.px(3, 12, '#5e4a8c'); },
    gelap: function (p) { p.ell(11, 11, 9.4, 9.4, '#120d1e'); p.ell(11, 11, 7.4, 7.4, '#231a38'); p.ell(8, 8, 3, 2.4, '#3d2f5e'); p.rect(6, 10, 4, 3, '#dcd4ff'); p.rect(13, 10, 4, 3, '#dcd4ff'); p.line(1, 20, 20, 1, '#a58ae8'); p.rect(17, 17, 2, 2, '#ffd166'); }
  });
})(window.LC);
