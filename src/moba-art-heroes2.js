/* Lima Pendekar: four more heroes from the story (v3.90). Puteri Sejinjang with her rice pestle, Puteri Gunung Ledang,
 * the little Naga of the lake, and Si Tanggang, the captain who was turned to stone. They look as they do in their chapters.
 * How a person is drawn: moba-art-cast.js; poses: as in moba-art-wira.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var K = LC.MobaCast, X = K.wear, P = LC.MobaArt.pen, W = P.W, H = P.H, CX = P.CX, FLOOR = P.FLOOR, W1 = P.W1, W2 = P.W2, ST = P.ST, DIAG = [0.7071, -0.7071];

  // ------------------------------------------------------------------ Puteri Sejinjang: her hair up with a gold pin, dark red and gold, and the pestle she pounds rice with
  function antan(p, h, d) {   // held near its middle: thick at both ends, slim where the hands go
    P.seg(p, h, d, -13, 17, '#6a4029', 3); P.seg(p, h, d, -13, 17, '#9a6640', 1, -0.6);
    P.seg(p, h, d, 9, 19, '#7a4a2c', 5); P.seg(p, h, d, 9, 19, '#a87048', 2, -1.2); P.seg(p, h, d, -14, -9, '#7a4a2c', 4); P.seg(p, h, d, 8, 9, '#e9c46a', 5); P.seg(p, h, d, 18, 19.4, '#ead9b0', 5); P.seg(p, h, d, -9, -8, '#e9c46a', 4);
    P.seg(p, h, d, 13, 15, '#9a263c', 5); P.seg(p, h, d, 15, 16, '#ffda79', 5);
  }
  var sejinjang = {
    skin: '#cf9464', dark: '#a06a44', light: '#e6b384', brow: '#33202a', lash: 1, lip: '#b8403a', blush: '#e08a6a', torso: 9, sh: 6, arm: 3, reach: 6, sleeve: ['#8f2434', '#661826'], cuff: '#e9c46a', shine: ['#fff0b0', '#ffb45a'], end: 18, gear: antan,
    low: function (p, o) { X.skirt(p, o, { a: '#661826', b: '#8f2434', c: '#c8505a', hem: '#e9c46a', foot: '#cf9464', foot2: '#a06a44', w: 6 }); },
    coat: function (p, o) {
      X.shirt(p, o, { a: '#661826', b: '#8f2434', c: '#c8505a', w: 6, v: 5 }); p.poly([[o.sx - 1, o.sy], [o.sx + 5, o.sy], [o.sx + 2, o.sy + 3]], '#cf9464'); p.line(o.sx - 2, o.sy + 1, o.sx + 2, o.sy + 4, '#e9c46a'); p.line(o.sx + 2, o.sy + 4, o.sx + 5, o.sy + 1, '#e9c46a');
      X.sash(p, o, '#d9a441', '#ffe08a', 6, 3); p.rect(o.x + 1, o.hip - 3, 3, 3, '#fff0b0'); p.px(o.x + 2, o.hip - 2, '#d8403a');
    },
    hair: function (p, x, y) {   // all of it up in a knot
      p.ell(x - 1, y - 2, 8, 7.2, '#33202a');
      return function () {
        p.poly([[x - 8, y + 2], [x - 9, y - 4], [x - 5, y - 9], [x + 2, y - 10], [x + 7, y - 7], [x + 8, y - 3], [x + 4, y - 5], [x - 1, y - 4], [x - 4, y], [x - 5, y + 4]], '#4a3038'); p.line(x - 5, y - 7, x + 3, y - 8, '#755058'); p.rect(x - 7, y + 1, 2, 4, '#33202a');
      };
    },
    hat: function (p, x, y) {
      p.ell(x - 3, y - 11, 4.6, 3.8, '#33202a'); p.ell(x - 3, y - 12, 3.4, 2.4, '#4a3038'); p.line(x - 5, y - 13, x - 2, y - 14, '#755058');
      p.line(x - 9, y - 9, x + 4, y - 14, '#e9c46a'); p.rect(x + 3, y - 16, 3, 3, '#ffe08a'); p.px(x + 4, y - 15, '#e0463c'); p.rect(x - 6, y - 8, 10, 1, '#e9c46a');   // the gold pin
    }
  };
  var SPEAR = P.POSES.tombak, CLUB = P.POSES.gada;
  K.add('sejinjang', {
    poses: K.only(SPEAR, {
      stand: [{ f: [[-7, 0], [6, 0]], n: [7, 4], r: [11, -3], w: [0.48, -0.88], two: 1, m: 'glad' }, { b: 1, f: [[-7, 0], [6, 0]], n: [7, 4], r: [11, -3], w: [0.53, -0.85], two: 1, m: 'glad' }],
      walk: P.steps(1, [[[7, 5], [-6, 6]], [[7, 4], [-2, 8]], [[8, 4], [4, 7]]], [0.86, -0.5], { two: 0 }),
      // up, and down on them: as she does with the rice
      attack: [{ l: -3, b: 1, f: W1, n: [11, -9], r: [14, -14], w: [0.42, 0.9], two: 0, m: 'fight', hs: -1 }, { l: 5, b: 5, f: [[-11, 0], [8, 0]], n: [14, -3], r: [12, -8], w: [0.42, 0.9], two: 0, pow: 1, dust: 1, m: 'fight', hs: 2 }, { l: 2, b: 3, f: W1, n: [13, -2], r: [11, -7], w: [0.42, 0.9], two: 0, m: 'fight' }],
      attackb: CLUB.attackb, attackc: SPEAR.attackb,
      big: [{ y: 9, l: -3, f: [[-6, 4], [6, 8]], n: [10, -10], r: [13, -15], w: [0.4, 0.92], two: 0, glow: 1, m: 'fight', hs: -2 }, { l: 5, b: 7, f: [[-14, 0], [11, 0]], n: [15, -6], r: [13, -11], w: [0.35, 0.94], two: 0, dust: 3, pow: 1, m: 'fight', hs: 4 }, { l: 4, b: 6, f: W2, n: [14, -4], r: [12, -9], w: [0.35, 0.94], two: 0, m: 'fight' }],
      cast: [{ y: 5, l: -2, f: [[-6, 2], [5, 5]], n: [12, -9], r: [14, -14], w: [0.2, 0.98], glow: 1, m: 'fight', hs: -1 }, { l: 3, b: 6, f: [[-12, 0], [10, 0]], n: [14, -5], r: [13, -10], w: [0.15, 1], dust: 3, pow: 1, m: 'fight', hs: 3 }],
      // Tampi: the winnowing tray, shaken forward
      castb: [{ l: -3, b: 3, f: W1, n: [2, 3], r: [8, 2], w: 'none', tray: 1, m: 'fight', hs: -1 }, { l: 5, b: 1, f: [[-10, 0], [8, 0]], n: [9, -5], r: [15, -6], w: 'none', tray: 2, m: 'glad', hs: 3 }],
      ult: [{ b: 5, f: W1, n: [12, 4], r: [-5, 3], w: [0.1, -1], glow: 1, m: 'fight' }, { y: 3, l: -1, f: [[-7, 1], [6, 2]], n: [9, -14], r: [-9, -10], w: [0.05, -1], glow: 3, m: 'fight', hs: -2 }, { l: 5, b: 6, f: W2, n: [14, -5], r: [12, -10], w: [0.35, 0.94], dust: 2, m: 'fight', hs: 3 }]
    }),
    draw: K.human(Object.assign(sejinjang, { front: function (p, o) {
      var t = o.q.tray, x, y, i; if (!t) return; x = (o.n[0] + o.r[0]) / 2; y = (o.n[1] + o.r[1]) / 2;
      p.ell(x, y, 8, t === 1 ? 3.4 : 4.4, '#b98a4a'); p.ell(x, y - 0.6, 6.4, t === 1 ? 2.2 : 3, '#e6c583'); for (i = -4; i < 5; i += 2) p.line(x + i, y - 2, x + i, y + 1, '#c99a58');
      if (t === 2) for (i = 0; i < 9; i++) p.rect(x + 3 + i * 1.8, y - 4 - Math.abs(Math.sin(i * 1.7)) * 9, 2, 1, i % 3 ? '#fff0b0' : '#e6c583'); else for (i = 0; i < 5; i++) p.px(x - 4 + i * 2, y - 2, '#fffef0');
    } })), face: K.portrait(sejinjang), tall: 37, stride: 38, blow: 'antan', close: 1, heavy: 1, color: 0xffb45a, light: [0xe9a04a, 0xfff0b0], like: 'badang',
    strokes: [['heavy', 32, 1, 8], ['heavy', 35, -1, 8], ['heavy', 34, 1, 6]]
  });

  // ------------------------------------------------------------------ Puteri Gunung Ledang: long dark hair, a pink flower, a dress as yellow as the morning, and a fan of gold
  var LOCKS = { a: '#241822', b: '#3e2a38', c: '#6d4c5c' };
  function kipas(p, h, d) {   // an open fan: seven ribs and gold leaf between them
    var a0 = Math.atan2(d[1], d[0]), i, a, b, u, v;
    for (i = -3; i < 3; i++) { a = a0 + i * 0.28; b = a0 + (i + 1) * 0.28; u = [h[0] + Math.cos(a) * 13, h[1] + Math.sin(a) * 13]; v = [h[0] + Math.cos(b) * 13, h[1] + Math.sin(b) * 13]; p.poly([[h[0], h[1]], u, v], i % 2 ? '#ffe08a' : '#f0b83a'); }
    for (i = -3; i < 4; i++) { a = a0 + i * 0.28; p.line(h[0], h[1], h[0] + Math.cos(a) * 12, h[1] + Math.sin(a) * 12, '#b57c22'); p.px(h[0] + Math.cos(a) * 13, h[1] + Math.sin(a) * 13, '#ff9ac8'); }
    for (i = -2; i <= 2; i += 2) {
      a = a0 + i * 0.28;
      p.rect(h[0] + Math.cos(a) * 9, h[1] + Math.sin(a) * 9, 2, 2, '#c64267');
    }
    p.rect(h[0] - 1, h[1] - 1, 2, 2, '#8a5a22');
  }
  function fan(q) { return Object.assign({ f: [[-3, 0], [3, 0]], w: [0.7, -0.7] }, q); }
  var ledang = {
    skin: '#f0c79a', dark: '#c89a6e', light: '#fde2bc', brow: '#3e2a38', lash: 1, lip: '#d0505a', blush: '#f7a08c', sleeve: ['#ffe07a', '#e0ad3e'], shine: ['#ffffff', '#ffb8dc'], end: 14, gear: kipas, hairBack: 1,
    back: function (p, o) { X.longHair(p, o, LOCKS, Math.min(20, (o.g || 99) - o.hy - 3)); },
    low: function (p, o) { X.skirt(p, o, { a: '#e0ad3e', b: '#ffd957', c: '#fff3b4', hem: '#ffffff', foot: '#f0c79a', foot2: '#c89a6e' }); },
    coat: function (p, o) {
      X.shirt(p, o, { a: '#e0ad3e', b: '#ffd957', c: '#fff3b4', w: 5, v: 4 }); p.poly([[o.sx - 1, o.sy], [o.sx + 4, o.sy], [o.sx + 2, o.sy + 3]], '#f0c79a');
      X.sash(p, o, '#ffffff', '#ffffff', 5, 3); p.rect(o.x - 5, o.hip - 1, 11, 1, '#bfe6df'); p.px(o.x + 2, o.hip - 2, '#ff7ab8');
    },
    over: function (p, o) {   // a shawl of mist on her shoulders
      var x = o.sx, y = o.sy; p.poly([[x - 6, y], [x - 3, y - 1], [x + 1, y + 2], [x + 5, y - 1], [x + 6, y + 1], [x + 1, y + 5], [x - 5, y + 4]], '#eafcf6'); p.line(x - 5, y + 3, x + 1, y + 5, '#bfe6df'); p.line(x + 1, y + 5, x + 6, y + 1, '#bfe6df');
    },
    hair: function (p, x, y, q) { return X.fringe(p, x, y, LOCKS, q.hs); },
    hat: function (p, x, y) { p.line(x - 5, y - 8, x + 6, y - 7, '#ffd24a'); p.rect(x + 1, y - 11, 2, 3, '#ffd24a'); p.px(x - 2, y - 9, '#ffe9a8'); p.px(x + 4, y - 9, '#ffe9a8'); p.px(x + 1, y - 12, '#ffffff'); X.flower(p, x - 6, y - 5, '#ff7ab8', '#ffe27a'); },
    air: function (p, o, end) {   // petals off the fan
      var q = o.q, i, k; if (!q.petal) return;
      for (i = 0; i < 4 + q.petal * 3; i++) { k = i * 2.4; p.rect(end[0] + (i * 3) % 13 - 2, end[1] - 6 + Math.sin(k) * 7 + i % 3, 2, i % 2 ? 1 : 2, ['#ff9ac8', '#ffffff', '#ffd6ea'][i % 3]); }
    }
  };
  K.add('ledang', {
    poses: {
      stand: [fan({ n: [11, 4], r: [-8, 6], w: [0.75, -0.66], m: 'glad' }), fan({ b: 1, n: [11, 4], r: [-8, 6], w: [0.82, -0.57], m: 'glad' })],
      walk: P.steps(0, [[[9, 6], [-5, 6]], [[9, 5], [-2, 7]], [[10, 6], [3, 6]]], [0.96, -0.28]).map(function (q, i) { q.f = [[[-6, 1], [6, 2]], [[-2, 3], [2, 0]], [[6, 2], [-6, 1]], [[2, 0], [-2, 3]]][i]; return q; }),
      attack: [fan({ l: -3, b: 1, f: [[-5, 0], [4, 0]], n: [-6, -6], r: [8, 3], w: [-0.6, -0.8] }), fan({ l: 4, b: 1, f: [[-8, 0], [6, 0]], n: [13, 0], r: [-7, 3], w: [1, 0.1], arc: [-1.7, 0.4, 22], petal: 1, hs: 3 }), fan({ l: 1, n: [9, 3], r: [-4, 6], w: [0.8, 0.3] })],
      attackb: [fan({ b: 2, f: [[-5, 0], [4, 0]], n: [-3, 8], r: [8, 1], w: [-0.6, 0.6] }), fan({ l: 3, f: [[-7, 0], [5, 0]], n: [11, -9], r: [-8, 2], w: [0.6, -0.8], arc: [1.3, -0.9, 21], petal: 1, hs: -1 }), fan({ l: 1, n: [9, -5], r: [-5, 5], w: [0.4, -0.9] })],
      attackc: [fan({ y: 3, l: -1, f: [[-3, 1], [3, 3]], n: [-2, -12], r: [5, -9], w: [-0.2, -1], glow: 1 }), fan({ l: 5, b: 3, f: [[-9, 0], [7, 0]], n: [14, 1], r: [-8, -3], w: [1, 0.05], petal: 2, glow: 1, hs: 4 }), fan({ l: 2, b: 1, n: [10, 3], r: [-4, 6], w: [0.8, -0.2] })],
      big: [fan({ y: 6, l: -2, f: [[-3, 3], [3, 4]], n: [-3, -13], r: [7, -11], w: [-0.1, -1], glow: 2, m: 'glad', hs: -2 }), fan({ l: 6, b: 4, f: [[-10, 0], [7, 0]], n: [15, 1], r: [-9, -4], w: [1, 0.1], arc: [-2.3, 0.5, 25], petal: 3, glow: 2, hs: 5, m: 'fight' }), fan({ l: 2, b: 2, n: [11, 4], r: [-4, 6], w: [0.8, 0.2] })],
      // Jambatan Emas: a hand along the ground, and the bridge is there
      cast: [fan({ l: -3, b: 3, f: [[-6, 0], [5, 0]], n: [-7, 1], r: [5, 5], w: [-0.8, -0.5], glow: 1, m: 'fight' }), fan({ l: 5, b: 2, f: [[-9, 0], [7, 0]], n: [15, 3], r: [-7, 0], w: [1, 0.2], glow: 1, dash: 1, hs: 3, m: 'fight' })],
      castb: [fan({ b: 3, f: [[-5, 0], [4, 0]], n: [6, 6], r: [4, 6], w: [0.2, -1], glow: 1 }), fan({ y: 2, f: [[-3, 1], [4, 1]], n: [10, -10], r: [-10, -9], w: [0.4, -0.9], glow: 2, m: 'glad', hs: -1 })],
      ult: [fan({ b: 4, f: [[-6, 0], [5, 0]], n: [5, 6], r: [-3, 7], w: [0, -1], glow: 1 }), fan({ y: 8, f: [[-3, 2], [3, 3]], n: [12, -9], r: [-11, -10], w: [0.7, -0.7], petal: 1, glow: 3, m: 'glad', hs: -3 }), fan({ y: 3, l: 2, f: [[-4, 0], [4, 1]], n: [12, 2], r: [-11, 1], w: [0.9, 0.2], glow: 2, hs: 2 })],
      hurt: [fan({ l: -4, f: [[-6, 0], [5, 2]], n: [6, 5], r: [-9, -2], w: [0.6, 0.8], e: 1, hs: -3 })],
      ko: [fan({ b: 7, l: 2, f: [[-7, 0], [4, 0]], nod: [2, 2], n: [8, 9], r: [5, 9], w: [1, -0.1], e: 1 }), fan({ b: 7, l: -1, f: [[-4, 0], [11, 0]], nod: [1, 1], n: [8, 9], r: [-7, 10], w: [1, -0.1], sit: 1, e: 1 })]
    },
    draw: K.human(ledang), face: K.portrait(ledang), stride: 40, shot: 'kelopak', trail: [15, 2.4, 0xff9ac8], blow: 'zap', color: 0xffb8dc, light: [0xffd957, 0xffffff], like: 'pelita'
  });

  // ------------------------------------------------------------------ Naga Kecil: teal scales, a pale belly, a mane of gold. He sits on his own coils and slides along on them
  // q: h [x, y]: the head, from the middle of the coils, up is less. m: 0 closed, 1 open, 2 wide. c: how flat the coils are. u: how far the tail is out. y: off the ground
  // r: how far he leans into it. e: hurt. low: only the head is up. spray: water before his mouth. sweep: the tail swings to the front
  var SC = { d: '#1a6f86', m: '#2f9fb8', l: '#6fd3dc', b: '#d9f4e0', bd: '#a7d8c4', g: '#ffc93c', gd: '#d98f1e', gl: '#ffe99a', f: '#1f8399' };
  function bez(a, b, c, k) { var u = 1 - k; return [a[0] * u * u + 2 * b[0] * u * k + c[0] * k * k, a[1] * u * u + 2 * b[1] * u * k + c[1] * k * k]; }
  function nagaHead(p, x, y, q) {   // looks to the right
    var o = q.m || 0, i, s = Math.round((q.hs || 0) * 0.6);
    [[-3, -9, -8 - s, -15], [0, -10, -3 - s, -17], [3, -9, 2 - s, -15]].forEach(function (t, j) { p.poly([[x + t[0] - 2, y + t[1] + 3], [x + t[2], y + t[3]], [x + t[0] + 2, y + t[1] + 3]], j === 1 ? SC.g : SC.gd); p.px(x + t[2] + 1, y + t[3] + 2, SC.gl); });   // the crest
    p.poly([[x - 6, y - 6], [x - 12 - s, y - 7], [x - 7, y - 2]], SC.gd); p.poly([[x - 6, y - 1], [x - 12 - s, y + 1], [x - 6, y + 4]], SC.g);
    if (o) { p.poly([[x + 1, y + 2], [x + 11, y + 3 + o * 2], [x + 10, y + 5 + o * 2], [x + 1, y + 6]], SC.b); p.poly([[x + 2, y], [x + 11, y + 1], [x + 9, y + 3 + o * 2], [x + 2, y + 4]], '#a83246'); p.rect(x + 5, y + 2 + o, 4, 1, '#ff8a9a'); }
    p.ell(x, y - 2, 7.4, 6.8, SC.m); p.poly([[x + 2, y - 5], [x + 9, y - 3], [x + 13, y - 1], [x + 13, y + 2], [x + 3, y + 3]], SC.m); if (!o) p.poly([[x + 1, y + 2], [x + 12, y + 2], [x + 10, y + 5], [x + 1, y + 5]], SC.b);
    p.ell(x - 1.5, y - 5, 4.4, 2.6, SC.l); p.line(x + 8, y - 3, x + 12, y - 1, SC.l); p.px(x + 11, y, '#16323c'); p.line(x + 4, y + 2, x + 13, y + 2, SC.d); p.ell(x - 5, y + 1, 2, 2.4, SC.f);
    p.line(x + 10, y + 3, x + 12, y + 6 + s, SC.g); p.px(x + 13, y + 7 + s, SC.gl);   // a whisker
    p.line(x + 9, y + 2, x + 16, y + 3 + s, SC.g); p.line(x + 16, y + 3 + s, x + 18, y + s, SC.gl);
    if (q.e) { p.line(x + 1, y - 4, x + 4, y - 2, '#16323c'); p.line(x + 1, y - 1, x + 4, y - 2, '#16323c'); return; }
    p.rect(x + 1, y - 5, 4, 5, '#ffffff'); p.rect(x + 3, y - 4, 2, 4, '#16323c'); p.px(x + 3, y - 4, '#ffffff'); p.rect(x + 1, y - 6, 4, 1, SC.d); if (q.m !== 0 || q.fight) p.line(x, y - 7, x + 5, y - 5, SC.d);
    for (i = 0; i < 2; i++) p.px(x - 3 + i * 2, y - 1 + i, SC.l);
  }
  function naga(q) {
    var s = P.sheet(W, H), g = FLOOR - 1 - (q.y || 0), c = q.c || 0, x0 = CX - 2 + Math.round((q.r || 0) / 2), a = [x0 - 1, g - 8 + c], b = [x0 - 7 - (q.bend || 0), g - 24 + c], hd = [CX + q.h[0], g + q.h[1]], n = 13, i, k, u, w, t = q.u || 0;
    var neck = []; for (i = 0; i <= n; i++) { u = bez(a, b, [hd[0] - 3, hd[1] + 3], i / n); neck.push(u); }
    s.layer(function (p) {   // the tail behind, with a fin of gold
      if (q.sweep) { p.line(x0 + 6, g - 3, x0 + 16, g - 4, SC.d, 5); p.line(x0 + 6, g - 4, x0 + 17, g - 6, SC.m, 3); p.line(x0 + 16, g - 5, x0 + 25, g - 10, SC.m, 3); p.poly([[x0 + 23, g - 9], [x0 + 32, g - 17], [x0 + 30, g - 9], [x0 + 33, g - 4], [x0 + 24, g - 6]], SC.g); p.line(x0 + 25, g - 8, x0 + 30, g - 13, SC.gl); return; }
      p.line(x0 - 8, g - 3, x0 - 15 - t, g - 5 - t * 0.4, SC.d, 4); p.line(x0 - 9, g - 4, x0 - 15 - t, g - 6 - t * 0.4, SC.m, 2); p.poly([[x0 - 13 - t, g - 6 - t * 0.4], [x0 - 21 - t, g - 13 - t], [x0 - 19 - t, g - 6 - t * 0.5], [x0 - 22 - t, g - 2 - t * 0.3], [x0 - 14 - t, g - 4 - t * 0.4]], SC.g); p.line(x0 - 15 - t, g - 6 - t * 0.4, x0 - 19 - t, g - 11 - t, SC.gl);
    });
    if (!q.under) s.layer(function (p) {   // two coils
      p.ell(x0, g - 4, 12.5, 4.6 - c * 0.2, SC.d); p.ell(x0, g - 5, 12, 3.8, SC.m); p.ell(x0 - 2, g - 6.4, 8, 1.6, SC.l); for (i = -8; i < 11; i += 5) p.rect(x0 + i, g - 3, 3, 2, SC.bd);
      p.ell(x0 - 1, g - 9 + c, 8.6, 3.8, SC.d); p.ell(x0 - 1, g - 10 + c, 8, 3, SC.m); p.ell(x0 - 2, g - 11 + c, 5, 1.2, SC.l);
    });
    s.layer(function (p) {   // the neck, its mane, and the belly in rungs
      for (i = 1; i < n - 1; i += 2) { u = neck[i]; w = 5.6 - i * 0.14; p.poly([[u[0] - w + 1, u[1] - 3], [u[0] - w - 5 - (q.hs || 0) * 0.5, u[1] - 4 + i % 4], [u[0] - w + 1, u[1] + 3]], i % 4 === 1 ? SC.g : SC.gd); }
      for (i = 0; i <= n; i++) { u = neck[i]; w = 5.8 - i * 0.12; p.ell(u[0], u[1], w, w, SC.m); }
      for (i = 0; i <= n; i++) { u = neck[i]; p.ell(u[0] + 2.4, u[1] + 0.6, 2.8, 2.8, SC.b); if (i % 2) p.line(u[0] + 1, u[1] + 1, u[0] + 5, u[1] + 1, SC.bd); p.px(u[0] - 3, u[1], i % 3 ? SC.l : SC.d); }
      k = neck[4]; var up = q.arm || 0; p.line(k[0] + 1, k[1] + 1, k[0] + 7, k[1] + 3 - up, SC.f, 3); p.rect(k[0] + 7, k[1] + 1 - up, 3, 3, SC.l); p.px(k[0] + 10, k[1] + 1 - up, SC.gl); p.px(k[0] + 10, k[1] + 3 - up, SC.gl);   // a short arm
    });
    s.layer(function (p) { nagaHead(p, Math.round(hd[0]), Math.round(hd[1]), q); });
    s.layer(function (p) {
      var x = Math.round(hd[0]) + 14, y = Math.round(hd[1]) + 3, z = q.spray || 0;
      for (i = 0; i < z * 5; i++) p.rect(x + (i * 5) % (7 + z * 4), y - 3 + (i * 7) % (4 + z * 2), i % 3 ? 2 : 3, 2, ['#ffffff', '#9fe8ff', '#4ab8e0'][i % 3]);
      if (q.glow) [[-10, -4], [9, -13], [-14, 8], [13, 10], [-4, -18], [16, 0], [-16, -10]].slice(0, 3 + q.glow * 2).forEach(function (v, j) { p.rect(hd[0] + v[0], hd[1] + v[1], 1 + j % 2, 1 + j % 2, j % 2 ? '#ffffff' : '#9fe8ff'); });
      if (q.pool) { p.ell(CX, FLOOR - 2, 15, 2.6, '#4ab8e0'); p.ell(CX, FLOOR - 3, 11, 1.4, '#c8f4ff'); for (i = -2; i < 3; i++) p.line(CX + i * 6, FLOOR - 4, CX + i * 8, FLOOR - 9 - (i + 2) % 2 * 4, '#c8f4ff'); }
    }, false);
    return s;
  }
  K.add('naga', {
    poses: {
      stand: [{ h: [4, -33], m: 0 }, { h: [5, -32], c: 1, m: 1 }],
      walk: [{ h: [7, -30], r: 3, u: 3, hs: 2 }, { h: [8, -28], r: 4, c: 1, u: 6, hs: 3, y: 0 }, { h: [7, -30], r: 3, u: 2, hs: 2, y: 1 }, { h: [8, -29], r: 4, c: 1, u: 5, hs: 3 }],
      attack: [{ h: [-4, -34], m: 1, bend: 2, fight: 1, hs: -1 }, { h: [11, -29], m: 2, r: 3, spray: 1, hs: 3 }, { h: [6, -31], m: 1, hs: 1, fight: 1 }],
      attackb: [{ h: [-2, -27], c: 1, bend: 5, fight: 1, m: 0 }, { h: [9, -34], m: 2, r: 2, spray: 1, hs: 2 }, { h: [5, -32], fight: 1, m: 0 }],
      attackc: [{ y: 4, h: [-3, -34], m: 1, bend: 3, u: 3, glow: 1, hs: -2 }, { h: [13, -26], m: 2, r: 5, c: 1, spray: 2, hs: 4 }, { h: [7, -30], m: 1, r: 2 }],
      big: [{ h: [-6, -36], m: 1, bend: 4, u: 3, glow: 2, hs: -3 }, { h: [13, -30], m: 2, r: 5, spray: 3, hs: 5, glow: 1 }, { h: [7, -31], m: 1, r: 2 }],
      cast: [{ h: [-5, -33], bend: 5, glow: 1, c: 1, m: 0, fight: 1, hs: -2 }, { h: [13, -28], m: 2, r: 5, spray: 3, hs: 4 }],
      castb: [{ h: [5, -24], c: 3, pool: 1, m: 0, fight: 1 }, { y: 7, h: [9, -34], u: 6, pool: 1, m: 2, arm: 5, hs: 3 }],
      ult: [{ h: [-3, -27], bend: 5, c: 2, glow: 1, m: 0, fight: 1 }, { y: 6, h: [0, -39], m: 2, arm: 6, glow: 3, u: 5, pool: 1, hs: -2 }, { h: [13, -29], m: 2, r: 5, spray: 2, sweep: 1, glow: 1, hs: 5 }],
      hurt: [{ h: [-6, -29], e: 1, m: 1, c: 1, bend: 2, hs: -4 }],
      ko: [{ h: [7, -17], e: 1, m: 0, c: 3, bend: 3 }, { h: [9, -11], e: 1, m: 0, c: 4, bend: 2 }]
    },
    draw: naga, face: function () { var f = P.sheet(24, 24); f.layer(function (p) { p.ell(6, 21, 6, 6, SC.m); p.ell(9, 22, 4, 4, SC.b); }); f.layer(function (p) { nagaHead(p, 9, 16, { hs: -5 }); }); return f; },
    tall: 38, stride: 40, shot: 'air', trail: [14, 3, 0x9fe8ff], blow: 'splash', color: 0x6fd3dc, light: [0x4ab8e0, 0xeafcff], like: 'kancil', chest: 24, still: 1
  });

  // ------------------------------------------------------------------ Si Tanggang, a Malay nakhoda of about 1800, rich and proud: a songket tengkolok with one fold standing and a branch of coral in it,
  // a short velvet jacket (baju sikap) with gold along its edges, a songket samping with a keris and a gold pending, silk trousers, sandals, and a brass spyglass (teropong).
  // C: the colours. The story paints the same man as a ghost: see GHOST
  var LIFE = { skin: '#b87848', dark: '#8a5432', light: '#d99a68', hair: '#2e1d22', hair2: '#4a3038', coat: '#1f6a64', coat2: '#134844', coat3: '#4fa898', gold: '#e9c46a', gold2: '#ffe59a', gold3: '#a8741e', kain: '#8a2442', kain2: '#5c1630', kain3: '#b8405e', silk: '#efe0b8', silk2: '#bfa678', shoe: '#6a3e26', shoe2: '#4a2a1c', coral: '#ff8a9c', brass: '#d99f3c', brass2: '#ffe08a', brass3: '#8a5a22', hide: '#7a3a2c' };
  var GHOST = { skin: '#9cc9e4', dark: '#6b9dc2', light: '#dff4ff', hair: '#3f6f9c', hair2: '#5a8fc0', coat: '#33588a', coat2: '#223f66', coat3: '#5a86b8', gold: '#a9cbe4', gold2: '#c4e2f4', gold3: '#6f93b8', kain: '#5c6fae', kain2: '#43528a', kain3: '#8798d0', silk: '#6fa6cf', silk2: '#3f6f9c', shoe: '#3f6f9c', shoe2: '#33588a', coral: '#e88aa0', brass: '#8fb8d8', brass2: '#e2f6ff', brass3: '#4f7fae', hide: '#3f6f9c' };
  var CRACKS = [[[-6, -30], [-3, -26], [-5, -22], [-1, -18]], [[4, -33], [2, -28], [5, -24]], [[-1, -18], [3, -14], [0, -10], [4, -6]], [[-5, -14], [-3, -9], [-6, -4]], [[5, -20], [8, -17]]];
  function nakhoda(C, ghost) {
    return {
      skin: C.skin, dark: C.dark, light: C.light, brow: C.hair, torso: 9, sh: 6, arm: 3, reach: 6, sleeve: [C.coat, C.coat2], cuff: C.gold, shine: ghost ? ['#e2f6ff', '#7fd8ff'] : ['#ffffff', '#8fe8e0'], end: 17,
      gear: function (p, h, d) {   // the teropong: a slim eyepiece, leather, and a brass tube
        P.seg(p, h, d, -5, 1, C.brass3, 2); P.dot(p, h, d, -5, 0, 2, C.brass2); P.seg(p, h, d, 1, 6, C.hide, 3); P.seg(p, h, d, 2, 5, ghost ? C.brass : '#b0604a', 1, -1);
        P.seg(p, h, d, 6, 13, C.brass3, 4); P.seg(p, h, d, 6, 13, C.brass, 2, -0.5); P.seg(p, h, d, 7, 12, C.brass2, 1, -1.2); P.dot(p, h, d, 7, 0, 4, C.brass2); P.dot(p, h, d, 14.4, 0, 4, C.brass3); P.dot(p, h, d, 15, 0, 3, '#7fd8f0'); P.dot(p, h, d, 15, -0.7, 1, '#ffffff');
      },
      back: function (p, o) {   // the loose end of his belt cloth: it flies behind him
        var s = o.q.hs || 0, x = o.x - 5, y = o.hip - 3;
        p.poly([[x, y], [x + 3, y + 2], [x - 1 - s, y + 6], [x - 4 - s * 1.7, y + 10 - Math.max(0, s) * 1.2], [x - 8 - s * 1.8, y + 8 - Math.max(0, s) * 1.2], [x - 4 - s, y + 4]], C.kain); p.line(x, y + 1, x - 5 - s * 1.5, y + 7 - Math.max(0, s), C.kain2);
        p.line(x - 4 - s * 1.7, y + 10 - Math.max(0, s) * 1.2, x - 8 - s * 1.8, y + 8 - Math.max(0, s) * 1.2, C.gold, 2);
      },
      low: function (p, o) {
        var s = Math.round((o.q.hs || 0) * 1.1), g = o.g + 1, x = o.x;
        if (!ghost) {   // silk trousers, narrow at the ankle, with a gold hem; sandals on bare feet
          X.trousers(p, o, { a: C.silk, b: C.silk2, boot: C.skin, boot2: C.dark });
          o.q.f.forEach(function (f, i) { var a = CX + f[0], b = o.g - f[1]; p.rect(a - 2, b, 7, 1, i ? C.shoe : C.shoe2); p.px(a + 2, b - 1, i ? C.shoe : C.shoe2); p.rect(a - 2, b - 4, 4, 1, i ? C.gold : C.gold3); });
          return;
        }
        p.poly([[x - 6, o.hip - 2], [x + 6, o.hip - 2], [x + 6 - s * 0.4, g - 5], [x + 3 - s, g], [x + 1 - s * 0.6, g - 4], [x - 3 - s, g + 1], [x - 4 - s * 0.6, g - 4], [x - 8 - s, g - 1]], C.silk2);   // below the samping of a ghost there is only mist
        p.poly([[x - 2, o.hip - 1], [x + 5, o.hip - 1], [x + 4 - s * 0.4, g - 6], [x + 1 - s * 0.5, g - 5], [x - s * 0.4, g - 7]], C.silk);
      },
      coat: function (p, o) {
        var x = o.x, y = o.hip, sx = o.sx, sy = o.sy, s = Math.max(-2, Math.min(5, o.q.hs || 0)), i;
        // the samping: songket from the waist to the knee, folded over in front, its edge lower on one side
        p.poly([[x - 6, y - 3], [x + 6, y - 3], [x + 8 - s * 0.2, y + 3], [x + 2, y + 6], [x - 8 - s * 0.6, y + 4]], C.kain); p.poly([[x - 6, y - 3], [x - 2, y - 3], [x - 4 - s * 0.4, y + 5], [x - 8 - s * 0.6, y + 4]], C.kain2);
        p.line(x + 3, y - 2, x + 1, y + 5, C.kain2); p.line(x + 4, y - 2, x + 2, y + 5, C.kain3); p.line(x - 8 - s * 0.6, y + 4, x + 2, y + 6, C.gold); p.line(x + 2, y + 6, x + 8 - s * 0.2, y + 3, C.gold);
        [[-5, 1], [-3, 3], [-1, 1], [0, 3], [5, 0], [6, 2]].forEach(function (u) { p.px(x + u[0] - (u[0] < 0 ? Math.round(s * 0.3) : 0), y + u[1], C.gold2); });
        // bare chest under the jacket, with a gold chain
        X.shirt(p, o, { a: C.coat2, b: C.coat, c: C.coat3, w: 6, v: 5 });
        p.poly([[sx + 1, sy], [sx + 6, sy], [x + 5, y - 3], [x + 1, y - 3]], C.skin); p.line(sx + 1, sy, x + 1, y - 3, C.dark); p.px(sx + 4, sy + 4, C.dark); p.line(sx + 1, sy + 1, sx + 3, sy + 3, C.gold); p.line(sx + 3, sy + 3, sx + 5, sy + 1, C.gold); p.px(sx + 3, sy + 4, C.gold2);
        p.line(sx, sy, x, y - 3, C.gold); p.line(sx + 6, sy + 1, x + 6, y - 3, C.gold3); for (i = 0; i < 2; i++) p.px(sx - 2, sy + 3 + i * 3, C.gold2);   // gold along the edges, gold thread on the velvet
        p.rect(x - 6, y - 4, 13, 2, C.kain2); p.rect(x - 6, y - 4, 13, 1, C.gold3); p.rect(x + 1, y - 5, 4, 4, C.gold); p.rect(x + 2, y - 4, 2, 2, C.gold2);   // the belt and its pending
        p.line(x - 1, y - 2, x - 4, y - 5, C.hide, 2); p.line(x - 5, y - 5, x - 7, y - 6, ghost ? C.gold2 : '#fff2d8', 2); p.px(x - 4, y - 5, C.gold2);   // the keris at his side: an ivory hilt
      },
      hair: function (p, x, y) { p.ell(x - 1, y - 1.6, 7.6, 7, C.hair); p.poly([[x - 8, y - 1], [x - 4, y - 1], [x - 5, y + 6], [x - 9, y + 5]], C.hair); return function () { p.rect(x - 5, y - 4, 2, 6, C.hair); p.px(x - 6, y - 2, C.hair2); p.px(x - 7, y + 2, C.hair2); }; },
      beard: function (p, x, y, q) {   // a thin moustache, turned up at the ends, and what he says under it
        var c = ghost ? C.hair : '#2e1d22';
        if (q.e) { p.rect(x + 1, y + 3, 5, 1, c); p.rect(x + 2, y + 4, 3, 2, '#7a2e2c'); return; }
        p.rect(x + 2, y + 3, 4, 1, c); p.px(x + 1, y + 2, c); p.px(x + 6, y + 2, c);
        if (q.m === 'glad') p.rect(x + 3, y + 5, 3, 1, '#ffffff'); else p.rect(x + 3, y + 5, 2, 1, ghost ? C.dark : '#7a3a30');
      },
      hat: function (p, x, y, q) {   // the tengkolok: songket wound low round the head, one narrow fold of it standing up behind, the end tied at the back, and a branch of coral
        var k = Math.round((q.hs || 0) * 0.4);
        p.poly([[x - 8, y - 4], [x - 12 - k, y - 6], [x - 13 - k, y - 2], [x - 10 - k, y - 1], [x - 8, y - 2]], C.kain); p.line(x - 12 - k, y - 6, x - 13 - k, y - 2, C.gold);   // the tied end
        p.poly([[x - 7, y - 7], [x - 8 - k * 0.5, y - 13], [x - 6 - k, y - 20], [x - 2 - k * 0.5, y - 15], [x, y - 10], [x, y - 7]], C.coat); p.poly([[x - 7, y - 7], [x - 8 - k * 0.5, y - 13], [x - 6 - k, y - 20], [x - 5 - k * 0.5, y - 13], [x - 4, y - 7]], C.coat2);   // the fold that stands
        p.line(x - 6 - k, y - 20, x - 2 - k * 0.5, y - 15, C.gold); p.line(x - 2 - k * 0.5, y - 15, x, y - 10, C.gold); p.line(x - 6 - k, y - 20, x - 8 - k * 0.5, y - 13, C.gold3);
        p.poly([[x - 9, y - 2], [x - 9, y - 6], [x - 8, y - 9], [x - 3, y - 11], [x + 3, y - 11], [x + 7, y - 9], [x + 8, y - 5], [x + 8, y - 3]], C.coat); p.poly([[x - 9, y - 2], [x - 9, y - 6], [x - 8, y - 9], [x - 4, y - 10], [x - 6, y - 5]], C.coat2);   // the folds round the head
        p.line(x - 9, y - 6, x - 1, y - 11, C.gold3); p.line(x - 5, y - 6, x + 4, y - 11, C.coat3); p.line(x - 1, y - 6, x + 7, y - 9, C.gold3); p.line(x + 3, y - 11, x + 7, y - 9, C.coat3);
        p.rect(x - 8, y - 5, 17, 2, C.kain); p.rect(x - 8, y - 5, 17, 1, C.gold); for (var i = 0; i < 4; i++) p.px(x - 6 + i * 4, y - 4, C.gold2);
        p.px(x - 4 - k, y - 14, C.gold2); p.px(x - 3, y - 11, C.gold2); p.px(x - 6, y - 8, C.gold2); p.px(x, y - 9, C.gold2);
        p.rect(x + 4, y - 11, 1, 6, C.coral); p.line(x + 4, y - 9, x + 7, y - 13, C.coral); p.line(x + 4, y - 9, x + 2, y - 13, C.coral); p.px(x + 7, y - 13, '#ffffff'); p.px(x + 2, y - 13, '#ffffff'); p.rect(x + 3, y - 6, 3, 2, C.gold2);
      },
      front: function (p, o) {   // gold thread on his shoulder, and stone at his feet when he is one
        var r = o.q.rock, a = o.sx - 4, b = o.sy; p.rect(a - 1, b, 6, 1, C.gold); p.px(a, b + 2, C.gold2); p.px(a + 2, b + 2, C.gold2);
        if (!r) return;
        [[-12, 7, 4], [-6, 8, 6], [1, 7, 4], [7, 8, 5], [13, 6, 3]].forEach(function (u, j) { p.poly([[CX + u[0] - u[1] / 2 - 1, o.g + 2], [CX + u[0] - 1, o.g + 1 - u[2]], [CX + u[0] + 3, o.g + 2 - u[2] * 0.7], [CX + u[0] + u[1] / 2 + 2, o.g + 2]], j % 2 ? '#a0a8b4' : '#7a828e'); });
      },
      air: function (p, o, end) {   // spikes of coral out of the glass
        var c = o.q.coral, d = o.d, i, a, k; if (!c) return;
        for (i = 0; i < 2 + c * 2; i++) { a = [end[0] + d[0] * i * 3 - d[1] * (i % 2 ? 3 : -2), end[1] + d[1] * i * 3 + d[0] * (i % 2 ? 3 : -2)]; k = 7 + i % 3; p.poly([[a[0] - d[1] * 2.6, a[1] + d[0] * 2.6], [a[0] + d[0] * k, a[1] + d[1] * k], [a[0] + d[1] * 2.6, a[1] - d[0] * 2.6]], i % 2 ? '#ffd6dc' : '#e8788e'); }
      }
    };
  }
  // stone: grey, lighter where the light falls, with moss and salt on it. q.rock 1 whole, 2 cracked, 3 about to burst
  function statue(s, q) {
    var n = q.rock, lines = {}, y0 = FLOOR - 1;
    CRACKS.slice(0, n === 1 ? 0 : n === 2 ? 3 : 5).forEach(function (l) { for (var i = 0; i < l.length - 1; i++) for (var k = 0; k <= 12; k++) lines[Math.round(CX + l[i][0] + (l[i + 1][0] - l[i][0]) * k / 12) + ',' + Math.round(y0 + l[i][1] + (l[i + 1][1] - l[i][1]) * k / 12)] = 1; });
    s.each(function (r, g, b, x, y) {
      var v = (r * 0.3 + g * 0.55 + b * 0.15) / 255, grain = (x * 7 + y * 13) % 23 === 0 ? -0.09 : (x * 5 + y * 3) % 29 === 0 ? 0.08 : 0;
      if (v < 0.115) return '#181425';
      if (lines[x + ',' + y]) return n > 2 ? '#ffe27a' : '#1c202a';
      if (n > 2 && (lines[x + 1 + ',' + y] || lines[x - 1 + ',' + y])) return '#ff9a3c';
      if (y > y0 - 8 && Math.sin(x * 0.9 + y * 0.7) + Math.sin(x * 0.37 - y * 1.3) > 1.35) return v > 0.45 ? '#93ae78' : '#6f8a5c';
      v = 0.36 + v * 0.5 + grain; return v < 0.45 ? '#5a6272' : v < 0.55 ? '#747d8c' : v < 0.66 ? '#8f98a6' : v < 0.78 ? '#aab2bf' : '#ccd3dc';
    });
    return s;
  }
  var tanggang = nakhoda(LIFE), arwah = nakhoda(GHOST, true), body = K.human(tanggang);
  function glass(q) { return Object.assign({ f: ST, w: [0.9, -0.44] }, q); }
  var ROCK = { b: 0, f: [[-6, 0], [5, 0]], n: [9, 2], r: [-7, 5], w: [0.16, 0.98], nod: [0, -1] };
  K.add('tanggang', {
    poses: {
      stand: [glass({ n: [8, 6], r: [-7, 5], w: [0.78, -0.62] }), glass({ b: 1, n: [8, 6], r: [-7, 5], w: [0.82, -0.57] })],
      walk: P.steps(1, [[[8, 5], [-6, 6]], [[8, 4], [-2, 8]], [[9, 4], [4, 7]]], [0.7, -0.7]),
      attack: [glass({ l: -3, b: 1, f: W1, n: [-5, -5], r: [8, 3], w: [-0.55, -0.83], m: 'fight', hs: -1 }), glass({ l: 5, b: 2, f: [[-10, 0], [8, 0]], n: [13, -1], r: [-7, 3], w: [1, 0.02], coral: 1, m: 'fight', hs: 3 }), glass({ l: 2, b: 1, f: W1, n: [10, 2], r: [-5, 5], w: [0.95, -0.3], m: 'fight', hs: 1 })],
      attackb: [glass({ l: -1, b: 3, f: W1, n: [-5, 5], r: [8, 1], w: [-0.94, 0.34], m: 'fight' }), glass({ l: 4, f: [[-10, 0], [8, 1]], n: [12, -8], r: [-8, 3], w: [0.8, -0.6], coral: 1, arc: [1.2, -0.9, 21], m: 'fight', hs: 2 }), glass({ l: 2, f: W1, n: [9, -3], r: [-5, 5], w: [0.6, -0.8], m: 'fight' })],
      attackc: [glass({ y: 4, l: -2, f: [[-5, 2], [6, 5]], n: [-2, -12], r: [6, -8], w: [-0.3, -0.95], glow: 1, m: 'fight', hs: -1 }), glass({ l: 6, b: 4, f: [[-12, 0], [9, 0]], n: [14, 2], r: [-8, 0], w: [0.97, 0.22], coral: 2, m: 'fight', hs: 4 }), glass({ l: 3, b: 2, f: W1, n: [10, 3], r: [-4, 5], w: [0.95, -0.2], m: 'fight' })],
      big: [glass({ y: 7, l: -3, f: [[-5, 3], [6, 7]], n: [-3, -13], r: [-6, -9], w: [-0.4, -0.92], glow: 2, m: 'fight', hs: -2 }), glass({ y: 1, l: 7, b: 5, f: [[-14, 0], [10, 0]], n: [15, 1], r: [10, 3], w: [1, 0.05], two: 1, coral: 3, glow: 1, m: 'fight', hs: 5 }), glass({ l: 3, b: 3, f: W2, n: [11, 3], r: [6, 4], w: [0.95, -0.2], two: 1, m: 'fight', hs: 2 })],
      // Karang Tajam: he points at the ground, and up it comes
      cast: [glass({ l: 1, b: 3, f: W1, n: [9, 4], r: [-7, 4], w: [0.88, 0.47], glow: 1, m: 'fight' }), glass({ y: 1, l: 1, f: [[-8, 0], [6, 1]], n: [11, -10], r: [-9, 1], w: [0.35, -0.94], glow: 1, m: 'fight', hs: -2 })],
      // Jadi Batu: he draws himself up, as proud as ever, and is a statue. stone: whole, cracked, about to burst
      castb: [glass({ b: 2, f: [[-6, 0], [5, 0]], n: [8, 3], r: [-4, 5], w: [0.95, 0.3], glow: 1, m: 'fight' }), glass(ROCK)],
      stone: [1, 2, 3].map(function (n) { return glass(Object.assign({ rock: n }, ROCK)); }),
      ult: [glass({ b: 5, f: W1, n: [5, 5], r: [-5, 5], w: [0.3, -0.95], glow: 1, m: 'fight' }), glass({ y: 6, l: -2, f: [[-6, 1], [5, 4]], n: [8, -13], r: [-10, -10], w: [0.2, -0.98], glow: 3, m: 'fight', hs: -3 }), glass({ l: 6, b: 3, f: W2, n: [14, -2], r: [9, 0], w: [1, 0], two: 1, glow: 2, m: 'fight', hs: 5 })],
      hurt: [glass({ l: -5, f: [[-7, 0], [6, 3]], n: [6, 5], r: [-10, -3], w: [0.5, 0.86], e: 1, hs: -4 })],
      ko: [glass({ b: 7, l: 3, f: [[-9, 0], [4, 0]], nod: [2, 2], n: [9, 9], r: [6, 9], w: [1, 0.05], e: 1 }), glass({ b: 6, l: -2, f: [[9, 1], [14, 0]], nod: [1, 1], n: [9, 10], r: [-8, 10], w: [1, 0.05], sit: 1, e: 1 })]
    },
    draw: function (q) { var s = body(q); return q.rock ? statue(s, q) : s; }, face: K.portrait(tanggang), tall: 39, stride: 40, shot: 'karang_s', trail: [22, 2.6, 0xffb0bc], blow: 'hit', color: 0x7fd8ff, light: [0x5a9ad8, 0xe2f6ff], like: 'lampai'
  });
  // the same man in the story, before he finds his mother: a ghost, with mist where his legs were
  K.story.tanggang_arwah = { poses: { stand: [{ y: 3, f: ST, n: [8, 6], r: [-7, 5], w: [0.78, -0.62] }, { y: 4, f: ST, n: [8, 6], r: [-7, 5], w: [0.82, -0.57], hs: 1 }] }, draw: K.human(arwah) };

  // ------------------------------------------------------------------ what they throw, and what stands on the ground
  function coral(p, x, y, h, c) { var w = Math.max(2, h * 0.16); p.poly([[x - w, y], [x + w, y], [x + 1, y - h], [x - 1, y - h]], c[0]); p.poly([[x - w, y], [x, y], [x - 1, y - h]], c[1]); p.line(x + w * 0.4, y - h * 0.45, x + w + h * 0.18, y - h * 0.8, c[0], 2); p.line(x - w * 0.4, y - h * 0.3, x - w - h * 0.14, y - h * 0.6, c[1], 2); p.rect(x - 1, y - h, 2, 2, c[2]); }
  var ROSE = ['#e8788e', '#b04a66', '#ffd6dc'], SEA = ['#5fb0c8', '#33788f', '#dff6ff'];
  Object.assign(K.props, {
    kelopak: [16, 13, function (p) { p.poly([[2, 7], [6, 3], [11, 4], [13, 7], [9, 10], [5, 10]], '#ff9ac8'); p.poly([[4, 6], [7, 4], [11, 5], [9, 7]], '#ffd6ea'); p.rect(11, 6, 2, 2, '#ffe27a'); p.px(3, 3, '#ffffff'); p.px(2, 11, '#ffd6ea'); }],
    air: [17, 12, function (p) { p.poly([[1, 6], [8, 2], [13, 3], [15, 6], [13, 9], [8, 10]], '#4ab8e0'); p.poly([[5, 6], [9, 3], [13, 4], [12, 6]], '#c8f4ff'); p.rect(12, 4, 2, 2, '#ffffff'); p.px(3, 9, '#9fe8ff'); }],
    pancut: [30, 17, function (p) { p.poly([[1, 8], [14, 3], [23, 2], [28, 8], [23, 14], [14, 13]], '#2f9fc8'); p.poly([[8, 8], [17, 4], [24, 4], [26, 8], [18, 10]], '#8fe4ff'); p.ell(23, 7, 3, 3, '#ffffff'); p.px(5, 4, '#c8f4ff'); p.px(8, 13, '#c8f4ff'); }],
    riak: [36, 22, function (p) {   // the ring on the water while Naga Kecil swims under it, and the top of his back
      p.ell(18, 15, 16, 5.6, '#2f8fb8'); p.ell(18, 15, 13, 4.2, '#8fe4ff'); p.ell(18, 15, 10.5, 3.1, '#2f7ea6'); p.poly([[11, 14], [14, 6], [18, 14]], '#e9a93c'); p.poly([[17, 14], [21, 4], [25, 14]], '#ffcf5a'); p.line(9, 15, 27, 15, '#c8f4ff');
    }],
    bongkah0: [15, 13, function (p) { p.poly([[2, 7], [5, 2], [11, 2], [13, 7], [9, 11], [4, 10]], '#747d8c'); p.poly([[3, 6], [6, 2], [11, 3], [8, 6]], '#ccd3dc'); p.line(8, 6, 7, 10, '#ffb347'); }],
    bongkah1: [12, 11, function (p) { p.poly([[2, 4], [7, 1], [10, 5], [7, 9], [3, 8]], '#8f98a6'); p.poly([[3, 4], [7, 2], [8, 4], [5, 5]], '#e2e7ee'); p.line(3, 7, 7, 8, '#5a6272'); }],
    bongkah2: [10, 9, function (p) { p.poly([[1, 5], [4, 1], [8, 3], [7, 7], [3, 7]], '#5a6272'); p.poly([[2, 4], [4, 2], [7, 3], [5, 5]], '#aab2bf'); }],
    karang_s: [16, 11, function (p) { p.poly([[2, 3], [14, 5], [2, 9]], '#e8788e'); p.poly([[2, 3], [14, 5], [4, 5]], '#ffd6dc'); p.line(6, 8, 9, 10, '#b04a66'); }],
    karang: [44, 52, function (p) { coral(p, 12, 50, 26, SEA); coral(p, 33, 50, 30, SEA); coral(p, 22, 50, 46, ROSE); coral(p, 28, 51, 20, ROSE); coral(p, 16, 51, 16, ROSE); }],
    serpih: [9, 9, function (p) { p.poly([[1, 6], [4, 1], [8, 3], [6, 8]], '#8d95a6'); p.poly([[2, 6], [4, 2], [6, 3]], '#c3cad8'); }],
    lesung: [74, 44, function (p) {   // the mortar of a giant, seen from a little above
      p.poly([[5, 14], [68, 14], [60, 36], [54, 41], [20, 41], [13, 36]], '#7a4a2c'); p.poly([[5, 14], [22, 14], [25, 41], [20, 41], [13, 36]], '#5a3420'); p.ell(36.5, 13, 32, 10, '#a87048'); p.ell(36.5, 13.6, 26, 7, '#3a2018'); p.ell(36.5, 15.4, 22, 4.6, '#ead9b0');
      p.line(14, 30, 60, 30, '#e9c46a', 2); p.line(12, 33, 60, 33, '#5a3420'); for (var i = 0; i < 6; i++) p.poly([[18 + i * 7, 26], [21 + i * 7, 22], [24 + i * 7, 26]], '#c98f2e');
    }],
    antan_b: [24, 74, function (p) { p.poly([[8, 2], [16, 2], [15, 40], [9, 40]], '#8a5a38'); p.poly([[8, 2], [11, 2], [11, 40], [9, 40]], '#6a4029'); p.poly([[6, 40], [18, 40], [20, 66], [16, 71], [8, 71], [4, 66]], '#a06a40'); p.poly([[6, 40], [10, 40], [10, 71], [8, 71], [4, 66]], '#7a4a2c'); p.rect(6, 39, 12, 3, '#e9c46a'); p.rect(7, 8, 10, 2, '#e9c46a'); p.poly([[4, 65], [20, 65], [16, 71], [8, 71]], '#ead9b0'); }],
    ombak: [52, 48, function (p) {   // the wave, from the side it rolls to. Its crest curls over
      p.poly([[2, 46], [6, 30], [14, 14], [26, 5], [38, 5], [46, 12], [47, 20], [41, 15], [35, 16], [33, 24], [37, 36], [48, 46]], '#2f8fb8'); p.poly([[8, 46], [12, 30], [19, 17], [29, 9], [37, 8], [31, 14], [28, 24], [30, 36], [36, 46]], '#4ab8e0'); p.poly([[15, 46], [18, 32], [24, 20], [27, 24], [25, 34], [27, 46]], '#9fe4f8');
      p.line(26, 5, 38, 5, '#ffffff', 3); p.line(38, 6, 46, 13, '#ffffff', 3); p.line(46, 14, 47, 20, '#e2f8ff', 2); [[43, 24], [38, 21], [49, 27], [22, 4], [16, 9], [45, 33]].forEach(function (u) { p.rect(u[0], u[1], 2, 2, '#ffffff'); });
      p.ell(40, 45, 8, 2.4, '#e2f8ff'); p.ell(10, 45, 7, 2, '#c8f4ff');
    }],
    bunga: [15, 15, function (p) { [[7, 3], [11, 6], [10, 11], [5, 11], [3, 6]].forEach(function (u) { p.ell(u[0], u[1], 2.8, 2.8, '#ffffff'); }); p.ell(7, 7.5, 2.4, 2.4, '#ffd24a'); p.px(7, 7, '#ff9ac8'); }]
  });

  // ------------------------------------------------------------------ icons, 22 x 22
  Object.assign(K.icons, {
    hit_sejinjang: function (p) { p.line(4, 19, 17, 5, '#6a4029', 3); p.line(4, 18, 16, 5, '#9a6640'); p.line(13, 9, 18, 4, '#a87048', 5); p.rect(17, 2, 3, 3, '#ead9b0'); p.line(11, 9, 14, 12, '#e9c46a', 2); },
    belah: function (p) { p.line(11, 1, 11, 12, '#8a5a38', 3); p.rect(9, 8, 5, 6, '#a87048'); p.rect(9, 7, 5, 1, '#e9c46a'); p.line(2, 17, 20, 17, '#6a4a34', 2); [[4, 13], [17, 13], [2, 10], [20, 10]].forEach(function (u) { p.poly([[u[0] - 1, u[1] + 3], [u[0], u[1] - 2], [u[0] + 2, u[1] + 3]], '#ffb45a'); }); p.rect(6, 19, 3, 2, '#b98757'); p.rect(13, 19, 3, 2, '#b98757'); },
    tampi: function (p) { p.ell(9, 14, 8, 5, '#b98a4a'); p.ell(9, 13.4, 6.4, 3.6, '#e6c583'); [5, 8, 11].forEach(function (x) { p.line(x, 11, x, 16, '#c99a58'); }); [[14, 8], [17, 6], [12, 5], [19, 10], [16, 3], [9, 6], [20, 4]].forEach(function (u, i) { p.rect(u[0], u[1], 2, 1, i % 2 ? '#ffffff' : '#ffe9a8'); }); },
    lesung: function (p) { p.poly([[2, 10], [20, 10], [17, 19], [5, 19]], '#7a4a2c'); p.ell(11, 10, 9, 3, '#a87048'); p.ell(11, 10.4, 6.6, 1.9, '#3a2018'); p.rect(4, 14, 14, 2, '#e9c46a'); p.line(13, 1, 11, 9, '#c98f5a', 3); },
    hit_ledang: function (p) { kipas(p, [6, 17], DIAG); },
    jambatan: function (p) { var i; for (i = 0; i < 10; i++) { var y = 15 - Math.sin(i / 9 * Math.PI) * 6; p.rect(1 + i * 2, y, 2, 5, i % 2 ? '#ffd24a' : '#f0a93a'); p.px(1 + i * 2, y - 3, '#fff0b0'); } p.line(1, 12, 6, 7, '#ffe08a'); p.line(6, 6, 15, 6, '#ffe08a'); p.line(15, 6, 20, 12, '#ffe08a'); p.rect(2, 20, 18, 1, '#7fb8ea'); },
    embun: function (p) { p.poly([[11, 2], [17, 12], [11, 19], [5, 12]], '#7fe0d0'); p.ell(11, 13, 6, 6, '#7fe0d0'); p.ell(9, 13, 2.6, 3.4, '#ffffff'); p.rect(10, 11, 3, 7, '#ff9ac8'); p.rect(8, 13, 7, 3, '#ff9ac8'); },
    kabus: function (p) { p.poly([[4, 14], [11, 3], [18, 14]], '#5a9a8a'); p.poly([[8, 7], [11, 3], [14, 7], [11, 9]], '#ffffff'); p.ell(6, 14, 5, 3, '#eafcf6'); p.ell(14, 15, 6, 3.4, '#ffffff'); p.ell(9, 17, 6, 2.6, '#bfe6df'); },
    hit_naga: function (p) { nagaHead(p, 9, 14, { hs: -4 }); },
    pancut: function (p) { p.poly([[2, 13], [12, 7], [18, 7], [20, 11], [17, 15], [11, 15]], '#2f9fc8'); p.poly([[7, 12], [13, 8], [18, 9], [17, 12]], '#c8f4ff'); p.px(4, 7, '#9fe8ff'); p.px(8, 5, '#9fe8ff'); p.px(5, 17, '#9fe8ff'); },
    selam: function (p) { p.ell(11, 17, 9, 3, '#4ab8e0'); p.ell(11, 16, 6, 1.6, '#c8f4ff'); p.poly([[8, 16], [6, 9], [10, 3], [15, 3], [18, 7], [14, 7], [12, 10], [13, 16]], '#2f9fb8'); p.line(12, 15, 13, 9, '#d9f4e0', 2); p.rect(13, 5, 1, 1, '#ffffff'); p.poly([[6, 9], [2, 5], [9, 4]], '#ffc93c'); },
    ombak: function (p) { p.poly([[1, 20], [3, 11], [8, 4], [15, 3], [20, 8], [19, 11], [15, 8], [13, 12], [16, 20]], '#2f8fb8'); p.poly([[5, 20], [7, 11], [12, 6], [11, 12], [12, 20]], '#8fe4ff'); p.line(8, 4, 15, 3, '#ffffff', 2); p.line(15, 3, 20, 8, '#ffffff', 2); p.rect(18, 13, 2, 2, '#ffffff'); },
    hit_tanggang: function (p) { p.line(2, 19, 6, 15, '#8a5a22', 3); p.line(6, 15, 9, 12, '#7a3a2c', 4); p.line(9, 12, 14, 7, '#8a5a22', 5); p.line(9, 11, 13, 7, '#d99f3c', 3); p.line(9, 10, 12, 7, '#ffe08a'); p.rect(13, 4, 5, 5, '#8a5a22'); p.rect(14, 5, 3, 3, '#7fd8f0'); p.px(14, 5, '#ffffff'); p.poly([[17, 6], [21, 1], [20, 7]], '#ff8a9c'); p.poly([[16, 3], [16, 0], [18, 3]], '#ffd6dc'); },
    karang: function (p) { coral(p, 6, 20, 11, SEA); coral(p, 17, 20, 12, SEA); coral(p, 11, 20, 18, ROSE); },
    jadibatu: function (p) {   // his statue about to burst, and the green of getting well
      p.poly([[5, 7], [5, 3], [7, 0], [10, 3], [11, 6]], '#747d8c'); p.line(7, 0, 10, 4, '#ccd3dc'); p.poly([[4, 8], [5, 5], [9, 3], [13, 4], [15, 8]], '#8f98a6'); p.line(9, 3, 13, 4, '#ccd3dc'); p.rect(4, 7, 12, 1, '#ccd3dc'); p.rect(5, 8, 10, 6, '#aab2bf'); p.rect(5, 8, 2, 6, '#747d8c'); p.rect(9, 9, 2, 2, '#2a3040'); p.rect(13, 9, 1, 2, '#2a3040'); p.rect(10, 12, 3, 1, '#5a6272');
      p.poly([[3, 14], [16, 14], [18, 20], [1, 20]], '#747d8c'); p.line(4, 14, 15, 14, '#ccd3dc'); p.line(8, 3, 6, 7, '#ffb347'); p.line(6, 7, 8, 11, '#ffe27a'); p.line(8, 14, 11, 17, '#ffe27a'); p.line(11, 17, 8, 20, '#ffb347');
      p.rect(15, 13, 3, 8, '#8fe388'); p.rect(13, 15, 7, 3, '#8fe388'); p.rect(16, 14, 1, 6, '#e2ffd8'); p.rect(14, 16, 5, 1, '#e2ffd8');
    },
    sumpah: function (p) { p.poly([[1, 11], [20, 2], [20, 20]], '#5a86b8'); p.poly([[1, 11], [20, 6], [20, 16]], '#a9d4ec'); p.ell(15, 11, 4, 5, '#8d95a6'); p.ell(14, 9, 2, 2, '#c3cad8'); p.px(14, 11, '#2a3040'); p.px(17, 11, '#2a3040'); p.rect(1, 9, 4, 4, '#ffffff'); }
  });
})(window.LC);
