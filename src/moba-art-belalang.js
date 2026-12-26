/* Lima Pendekar: Belalang, a budak kampung. Barefoot, in an old white shirt, with a checked kain pelikat tied round his waist over
 * his shorts, a lastik in his free hand when he has nothing to do, and hair that no comb has seen. He fights with
 * his grandfather's bamboo sumpit: his cheeks fill, one eye closes, and the whole body goes with the shot.
 * Same frame as the other heroes: 88 x 70, feet on 66. moba-moves.js works out the pictures in between. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var T = LC.MobaArt.tools, CX = T.cx, FLOOR = T.floor, LONG = 23;   // LONG: the blowpipe, from the mouth to its end
  var SKIN = '#c4834f', DARK = '#96593a', LIGHT = '#e2aa76', HAIR = '#2e2433', SHINE = '#6a5578', WHITE = '#fdf8ec', SHADE = '#cbc4d2', E = '#2a1a22';
  var G = ['#46994e', '#286b40', '#b4e486'], SHORTS = '#4d6896', SHORTS2 = '#354a6e';   // G: the kain: green, dark, and the light threads

  // ------------------------------------------------------------------ poses
  // y, b, l, f, n, r, nod, sit, e: as for the other heroes. o: the mouthpiece of the blowpipe, counted from between the
  // shoulders, and w: which way it points. c: how full his cheeks are. m: his face. hs: how far his hair blows back.
  // el: where the near elbow goes. toy: what dangles from his free hand. puff: air out of the pipe, glow: the poisoned dart, duri: thorns from his hand
  function hold(q, near, far) {   // the hands go on the pipe, so many pixels from the mouthpiece
    var d = Math.hypot(q.w[0], q.w[1]);
    function at(k) { return [Math.round(q.o[0] + q.w[0] / d * k), Math.round(q.o[1] + q.w[1] / d * k)]; }
    if (near !== null) q.n = at(near);
    if (far !== null) q.r = at(far);
    return q;
  }
  function aim(q, up) { q.o = [7, -3]; q.w = [1, up]; return hold(q, 1, 8); }
  function high(q) { q.o = [6, -5]; q.w = [0.5, -0.87]; return hold(q, 3, 10); }
  function low(q) { q.o = [7, -2]; q.w = [0.6, 0.8]; return hold(q, 2, 9); }
  function run(f, y, b, r, hs, dip) { return hold({ y: y, b: b, l: 4, f: f, r: r, o: [-12, 9 + dip], w: [0.96, -0.3], hs: hs, el: 'back' }, 11, null); }
  var POSES = {
    belalang: {
      // at ease: the blowpipe stands on the ground like a staff, the other hand on his hip
      stand: [hold({ f: [[-5, 0], [3, 0]], n: [-3, 8], o: [12, 16], w: [0.02, -1], el: 'back', m: 'grin', toy: 'lastik' }, null, 14), hold({ b: 1, f: [[-5, 0], [3, 0]], n: [-3, 8], o: [12, 15], w: [0.02, -1], el: 'back', m: 'grin', toy: 'lastik' }, null, 13)],
      // a boy who runs everywhere: both feet off the ground at each stride
      walk: [run([[-11, 4], [9, 2]], 2, 0, [8, 4], 2, 0), run([[-4, 5], [2, 0]], 0, 1, [4, 7], 1, 1), run([[9, 2], [-11, 4]], 2, 0, [-4, 6], 2, 0), run([[2, 0], [-4, 5]], 0, 1, [4, 7], 1, 1)],
      // three shots in turn: standing, down on one knee, and the poisoned one out of a hop
      attack: [aim({ l: -3, b: 1, f: [[-7, 0], [5, 0]], c: 2, m: 'aim' }, -0.08), aim({ l: 1, b: 1, f: [[-8, 0], [6, 0]], m: 'blow', hs: 3, puff: 1 }, -0.03), hold({ l: 0, f: [[-6, 0], [4, 0]], o: [4, 5], w: [0.88, 0.42], hs: 1, m: 'grin' }, 4, 11)],
      attackb: [aim({ l: -2, b: 5, f: [[-10, 0], [6, 0]], c: 2, m: 'aim' }, -0.12), aim({ l: 1, b: 5, f: [[-11, 0], [7, 0]], m: 'blow', hs: 3, puff: 1 }, -0.06), hold({ l: 0, b: 3, f: [[-8, 0], [5, 0]], o: [4, 4], w: [0.9, 0.35], hs: 1, m: 'grin' }, 4, 11)],
      attackc: [hold({ y: 3, l: -3, f: [[-5, 1], [5, 5]], o: [8, -9], w: [-0.62, -0.78], r: [-6, 3], hs: -1, m: 'grin', glow: 1 }, 5, null), aim({ y: 6, l: 1, f: [[-10, 4], [5, 6]], m: 'blow', hs: 4, puff: 2, glow: 1 }, 0.02), hold({ b: 4, l: 1, f: [[-10, 0], [8, 0]], o: [2, 5], w: [0.94, 0.3], hs: -1, m: 'grin' }, 5, 12)],
      // Sumpit Tembus: a deep breath, feet wide, and everything he has
      cast: [aim({ l: -5, b: 3, f: [[-11, 0], [6, 0]], c: 3, m: 'aim', hs: -1, glow: 1 }, -0.12), aim({ l: 1, b: 3, f: [[-14, 0], [8, 0]], m: 'blow', hs: 5, puff: 3, glow: 1 }, 0)],
      // the same two when the enemy is far above him on the screen (hi) or below (lo): leaning back, or down from a hop
      attackhi: [high({ l: -4, b: 2, f: [[-7, 0], [5, 0]], c: 2, m: 'aim' }), high({ l: -3, f: [[-8, 0], [6, 0]], m: 'blow', hs: -2, puff: 1 }), hold({ f: [[-6, 0], [4, 0]], o: [5, 6], w: [0.74, -0.67], m: 'grin' }, 4, 11)],
      attacklo: [low({ y: 2, l: -1, f: [[-5, 1], [4, 2]], c: 2, m: 'aim' }), low({ y: 5, l: 3, f: [[-9, 3], [3, 5]], m: 'blow', hs: 3, puff: 1 }), hold({ b: 2, l: 1, f: [[-7, 0], [5, 0]], o: [3, 3], w: [0.8, 0.6], hs: -1, m: 'grin' }, 4, 11)],
      casthi: [high({ l: -5, b: 4, f: [[-10, 0], [6, 0]], c: 3, m: 'aim', glow: 1 }), high({ l: -4, b: 1, f: [[-12, 0], [7, 0]], m: 'blow', hs: -3, puff: 3, glow: 1 })],
      castlo: [low({ y: 3, l: -2, f: [[-5, 1], [4, 3]], c: 3, m: 'aim', glow: 1 }), low({ y: 7, l: 4, f: [[-11, 4], [3, 6]], m: 'blow', hs: 4, puff: 3, glow: 1 })],
      // Undur: thorns on the ground, and away
      castb: [hold({ b: 5, l: 3, f: [[-7, 0], [6, 0]], n: [10, 9], o: [-13, 4], w: [0.9, -0.42], m: 'grin', duri: 1 }, null, 9), hold({ y: 8, l: -4, f: [[-1, 1], [8, 5]], r: [-8, -5], o: [2, 2], w: [0.97, 0.22], m: 'grin', hs: -3 }, 5, null)],
      // Hujan Damak: down, up, and dart after dart at the sky
      ult: [hold({ b: 6, l: 1, f: [[-8, 0], [6, 0]], o: [5, 6], w: [0.35, -0.94], c: 3, m: 'aim', glow: 1 }, 4, 11), hold({ y: 10, l: -3, f: [[-7, 3], [4, 7]], o: [6, -5], w: [0.5, -0.87], m: 'blow', hs: -2, puff: 2, glow: 1 }, 3, 10), hold({ y: 6, l: -3, f: [[-6, 2], [5, 5]], o: [6, -5], w: [0.56, -0.83], m: 'blow', hs: 2, puff: 3, glow: 1 }, 3, 10)],
      hurt: [hold({ l: -5, f: [[-7, 0], [6, 3]], r: [-9, -3], o: [3, 5], w: [0.55, -0.84], e: 1, hs: -3 }, 5, null)],
      ko: [{ b: 7, l: 3, f: [[-9, 0], [4, 0]], n: [9, 9], r: [6, 9], o: [-8, 9], w: [1, 0.04], nod: [2, 2], e: 1 }, { b: 6, l: -2, f: [[9, 1], [14, 0]], n: [-8, 10], r: [4, -9], o: [8, 9], w: [1, 0.03], nod: [1, 1], sit: 1, e: 1, el: 'back' }]
    }
  };

  // ------------------------------------------------------------------ drawing
  function joint(a, b, L, side) {   // the knee or the elbow: both halves are L long, and it bends to the front, back, down or up
    var dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(0.1, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0, L * L - d * d / 4)), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    var p = [mx - dy / d * h, my + dx / d * h], q = [mx + dy / d * h, my - dx / d * h], i = side === 'down' || side === 'up' ? 1 : 0, more = side === 'front' || side === 'down';
    return (p[i] > q[i]) === more ? p : q;
  }
  function pipe(p, o, w) {   // bamboo: joints, a pale mouthpiece, and a strip of the kain with a leaf near the end
    function at(k) { return [Math.round(o[0] + w[0] * k), Math.round(o[1] + w[1] * k)]; }
    function dot(k, c) { var a = at(k); p.rect(a[0], a[1], 2, 2, c); }
    var a = at(0), b = at(LONG);
    p.line(a[0], a[1], b[0], b[1], '#c08a3e', 2); p.line(a[0], a[1], b[0], b[1], '#f6d58c', 1);
    dot(0, '#fff3d0'); dot(1, '#fff3d0'); [6, 12].forEach(function (k) { dot(k, '#8a5a2a'); }); dot(LONG - 5, G[0]); dot(LONG - 4, G[2]); dot(LONG - 1, '#5a3826');
    b = at(LONG); p.rect(b[0] - (Math.abs(w[0]) > 0.7 ? 0 : 1), b[1] - (Math.abs(w[0]) > 0.7 ? 1 : 0), Math.abs(w[0]) > 0.7 ? 2 : 4, Math.abs(w[0]) > 0.7 ? 4 : 2, '#5a3826');
  }
  function head(p, x, y, q) {   // round (x, y), the middle of the face
    var h = q.hs || 0, c = q.c || 0, m = q.e ? 'ouch' : q.m, k = h * 0.5;
    function eye(ex) { p.rect(ex, y - 1, 2, 4, E); p.rect(ex, y - 1, 1, 2, '#ffffff'); }
    p.line(x - 1, y - 8, x - 2 - k, y - 11, HAIR); p.line(x - 2 - k, y - 11, x - 5 - h, y - 11 + Math.abs(k) / 2, HAIR);   // the feelers
    p.line(x + 1, y - 8, x + 2 - k, y - 11, HAIR); p.line(x + 2 - k, y - 11, x + 4 - h, y - 12 + Math.abs(k) / 2, HAIR);
    p.ell(x - 1.2, y - 2.2, 7.6, 6.8, HAIR);
    p.poly([[x - 5, y - 7], [x - 9 - k, y - 9], [x - 7.5, y - 5], [x - 11 - k, y - 5], [x - 8, y - 1], [x - 10 - k, y + 2], [x - 6, y + 2], [x - 6, y + 4], [x - 3, y + 3]], HAIR);   // the back, never combed
    p.ell(x + 0.6, y + 0.8, 6.3, 5.6, SKIN); p.rect(x - 2, y + 5, 6, 1, DARK); p.rect(x - 5, y + 1, 2, 3, LIGHT); p.px(x - 4, y + 2, DARK);
    p.poly([[x - 7, y + 1], [x - 8, y - 5], [x - 3, y - 9], [x + 4, y - 9], [x + 7 - k, y - 9], [x + 7, y - 7], [x + 9, y - 4], [x + 7.5, y - 1], [x + 6, y - 3], [x + 4.5, y - 1], [x + 3, y - 3], [x + 0.5, y], [x - 1, y - 2], [x - 3, y + 1], [x - 4, y - 1], [x - 5, y + 2]], HAIR);   // a fringe that falls into his eyes
    p.line(x - 5, y - 5, x - 2, y - 7, SHINE); p.line(x - 1, y - 7, x + 3, y - 7, SHINE); p.px(x + 5, y - 6, SHINE);
    if (m === 'ouch') { p.line(x, y, x + 2, y + 1, E); p.line(x, y + 2, x + 2, y + 1, E); p.line(x + 6, y, x + 5, y + 1, E); p.line(x + 6, y + 2, x + 5, y + 1, E); p.rect(x + 2, y + 4, 3, 2, '#7a2e2c'); return; }
    eye(x + 1);
    if (m === 'aim' || m === 'blow') { p.line(x + 5, y + 2, x + 6, y + 1, E); } else eye(x + 5);   // one eye shut to aim
    if (c >= 1) { p.ell(x + 3.6, y + 4, 2.2 + c * 0.5, 1.6 + c * 0.4, LIGHT); p.rect(x + 2, y + 4, 2, 1, '#ee8f72'); p.rect(x + 2, y + 5 + (c > 1 ? 1 : 0), 3, 1, DARK); }
    else if (m === 'blow') { p.rect(x + 5, y + 4, 2, 2, '#7a2e2c'); p.px(x, y + 3, '#e58a6a'); }
    else { p.px(x - 1, y + 3, '#e58a6a'); p.px(x, y + 3, '#e58a6a'); if (m === 'grin') { p.rect(x + 2, y + 4, 4, 1, '#ffffff'); p.px(x + 4, y + 4, '#7a2e2c'); p.rect(x + 2, y + 5, 3, 1, '#7a2e2c'); } else p.rect(x + 3, y + 4, 2, 1, '#7a3a30'); }   // one tooth is missing
  }
  function boy(kind, q) {
    var s = T.sheet(T.w, T.h), b = q.b || 0, l = q.l || 0, g = FLOOR - 1 - (q.y || 0), hip = g - 9 + Math.min(b, 6), sy = hip - 8 + Math.max(0, b - 6), x = CX + Math.round(l / 2), sx = CX + l, nod = q.nod || [0, 0];
    var d = Math.hypot(q.w[0], q.w[1]) || 1, w = [q.w[0] / d, q.w[1] / d], o = [sx + q.o[0], sy + q.o[1]], n = grip([sx + q.n[0], sy + q.n[1]]), r = grip([sx + q.r[0], sy + q.r[1]]), mz = [o[0] + w[0] * (LONG + 2), o[1] + w[1] * (LONG + 2)], i;
    function grip(h) {   // a hand near the pipe holds it, also in the pictures in between
      var k = (h[0] - o[0]) * w[0] + (h[1] - o[1]) * w[1], px = o[0] + w[0] * k, py = o[1] + w[1] * k;
      return k > -2 && k < LONG && Math.hypot(h[0] - px, h[1] - py) < 3 ? [Math.round(px), Math.round(py), 1] : h;
    }
    function arm(p, from, to, c, hand, side) {
      var e = joint(from, to, q.w && to[2] ? 6.4 : 5, side);
      p.line(from[0], from[1], e[0], e[1], c, 3); p.line(e[0], e[1], to[0], to[1], c, 2); p.line(from[0], from[1], from[0] + (e[0] - from[0]) * 0.75, from[1] + (e[1] - from[1]) * 0.75, c === SKIN ? WHITE : SHADE, 4);   // a short sleeve p.rect(to[0] - 1, to[1] - 1, 3, 3, hand);
    }
    function leg(p, from, f, skin, cloth) {
      var foot = [CX + f[0], g - f[1]], a = [from, hip], e = [foot[0], foot[1] - 2], k = joint(a, e, 4.1, 'front');
      k[1] = Math.min(k[1], g - 2);
      p.line(a[0], a[1], k[0], k[1], skin, 3); p.line(k[0], k[1], e[0], e[1], skin, 2); p.rect(foot[0] - 1, foot[1] - 1, 5, 2, skin); p.px(foot[0] + 3, foot[1] - 1, skin === SKIN ? LIGHT : SKIN);
      p.line(a[0], a[1], a[0] + (k[0] - a[0]) * 0.9, a[1] + (k[1] - a[1]) * 0.9, cloth, 4);
      return k;
    }
    s.layer(function (p) {   // 1: the tube of darts at his hip, and the far arm unless it holds the pipe in front of him
      p.line(x - 6, hip + 3, x - 8, hip - 2, '#a8743c', 3); p.line(x - 7, hip + 3, x - 9, hip - 2, '#e0b46c'); p.rect(x - 8, hip, 3, 1, '#6a4326'); p.px(x - 9, hip - 4, '#ffffff'); p.px(x - 7, hip - 4, '#ffffff');
      if (!r[2]) arm(p, [sx + 3, sy + 2], r, DARK, DARK, 'down');
    });
    s.layer(function (p) {   // 2: legs, shorts, singlet, kain
      leg(p, x - 2, q.f[0], DARK, SHORTS2); leg(p, x + 2, q.f[1], SKIN, SHORTS);
      p.poly([[sx - 4, sy], [sx + 6, sy], [x + 5, hip], [x - 5, hip]], WHITE); p.line(sx - 4, sy + 1, x - 5, hip - 2, SHADE, 2); p.rect(sx + 1, sy, 4, 2, SKIN); p.px(sx + 4, hip - 4, SHADE);
      p.poly([[x - 6, hip - 2], [x + 6, hip - 2], [x + 6, hip + 3], [x + 1, hip + 2], [x - 6, hip + 3]], G[0]);
      for (i = -5; i < 6; i += 3) p.rect(x + i, hip - 2, 1, 4, G[2]); p.rect(x - 6, hip, 12, 1, G[1]); p.rect(x - 6, hip - 2, 12, 1, '#6fbd6a'); p.rect(x - 7, hip - 2, 2, 3, G[1]);
    });
    s.layer(function (p) { p.line(sx + 1, sy, sx + 1 + nod[0], sy - 1 + nod[1], DARK, 3); head(p, sx + 1 + nod[0], sy - 6 + nod[1], q); });
    s.layer(function (p) { if (r[2]) arm(p, [sx + 3, sy + 2], r, DARK, DARK, 'down'); });
    s.layer(function (p) { pipe(p, o, w); if (r[2]) p.rect(r[0] - 1, r[1] - 1, 3, 3, SKIN); });
    if (q.toy === 'lastik') s.layer(function (p) {   // a forked stick, and its red rubber
      p.line(n[0] - 1, n[1], n[0] - 3, n[1] - 3, '#9a6236'); p.line(n[0] - 1, n[1], n[0] + 1, n[1] - 3, '#9a6236'); p.rect(n[0] - 1, n[1], 1, 4, '#9a6236'); p.px(n[0] - 3, n[1] - 4, '#e0463c'); p.px(n[0] + 1, n[1] - 4, '#e0463c'); p.line(n[0] - 4, n[1] - 3, n[0] - 4, n[1] + 3, '#e0463c');
    });
    s.layer(function (p) { arm(p, [sx - 1, sy + 2], n, SKIN, LIGHT, q.el || 'down'); });
    s.layer(function (p) {   // the breath
      var nx = -w[1], ny = w[0], far, c = q.glow ? ['#e4ffb8', '#9be85a'] : ['#fffdf0', '#ffe9b0'];
      if (q.puff) {
        far = 4 + q.puff * 1.6;
        p.poly([[mz[0], mz[1]], [mz[0] + w[0] * far + nx * (1 + q.puff), mz[1] + w[1] * far + ny * (1 + q.puff)], [mz[0] + w[0] * (far - 2), mz[1] + w[1] * (far - 2)], [mz[0] + w[0] * far - nx * (1 + q.puff), mz[1] + w[1] * far - ny * (1 + q.puff)]], c[0]);
        for (i = -1; i < 2; i += 2) { p.rect(mz[0] + w[0] * 2 + nx * i * (3 + q.puff), mz[1] + w[1] * 2 + ny * i * (3 + q.puff), 2, 2, c[1]); p.px(mz[0] - w[0] * 2 + nx * i * (4 + q.puff), mz[1] - w[1] * 2 + ny * i * (4 + q.puff), c[1]); }
      } else if (q.glow) [[0, -4], [3, 1], [-3, 4], [-6, -4], [4, -3]].forEach(function (u, j) { p.rect(mz[0] + u[0], mz[1] + u[1], 1 + j % 2, 1 + j % 2, c[j % 2]); });
      if (q.duri) [[2, 3], [5, 1], [0, 6], [6, 5]].forEach(function (u, j) { p.poly([[n[0] + u[0] - 1, n[1] + u[1] + 2], [n[0] + u[0] + 1, n[1] + u[1] - 2], [n[0] + u[0] + 3, n[1] + u[1] + 2]], j % 2 ? G[0] : G[2]); });
    }, false);
    return s.c;
  }
  function face() { var f = T.sheet(24, 24); f.layer(function (p) { head(p, 12, 16, { m: 'grin' }); }); return f.c; }

  // ------------------------------------------------------------------ darts and icons
  function dart(p, x, y, len, c) {   // a sliver of bamboo with a tuft of kapok
    p.rect(x + 3, y, len, 1, '#ffe9b0'); p.rect(x + 3, y + 1, len, 1, '#b97f36'); p.poly([[x + 2 + len, y - 1], [x + 7 + len, y + 1], [x + 2 + len, y + 3]], c); p.ell(x + 2, y + 1, 2.5, 2.5, '#fffaf0');
  }
  var PROPS = {
    damak: [18, 9, function (p) { dart(p, 1, 3, 9, '#eef3f7'); }],
    racun: [22, 11, function (p) { dart(p, 1, 4, 12, '#b6f56a'); p.rect(8, 2, 4, 1, '#8fe35a'); p.rect(10, 8, 5, 1, '#8fe35a'); }],
    bigdart: [30, 13, function (p) { dart(p, 1, 5, 18, '#ffffff'); p.poly([[17, 2], [29, 6], [17, 11], [20, 6]], '#c8ff8a'); p.rect(8, 2, 7, 1, '#8fe388'); p.rect(6, 10, 8, 1, '#8fe388'); }]
  };
  function bamboo(p, x0, y0, x1, y1) { p.line(x0, y0, x1, y1, '#a8702f', 3); p.line(x0, y0 - 1, x1, y1 - 1, '#f2cc7e'); [0.3, 0.6].forEach(function (k) { p.rect(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - 1, 2, 3, '#7d4e24'); }); p.rect(x1 - 1, y1 - 1, 3, 3, '#5a3826'); }
  var ICONS = {
    hit_belalang: function (p) { bamboo(p, 2, 19, 13, 8); p.poly([[14, 8], [21, 1], [17, 10]], '#ffffff'); p.rect(12, 2, 3, 1, '#ffe9b0'); p.rect(18, 12, 3, 1, '#ffe9b0'); p.rect(15, 4, 1, 1, '#ffe9b0'); },
    sumpit: function (p) {   // a great dart, and the air it tears
      p.line(4, 17, 15, 6, '#c08a3e', 3); p.line(4, 16, 15, 5, '#fff0c0'); p.poly([[12, 3], [21, 1], [19, 10], [16, 6]], '#ffffff'); p.poly([[21, 1], [19, 10], [16, 6]], '#c8d3de'); p.ell(4, 18, 3, 3, '#c8ff8a'); p.ell(3.5, 17.5, 1.6, 1.6, '#f4ffe0');
      p.line(3, 9, 7, 5, '#8fe388', 2); p.line(12, 19, 16, 15, '#8fe388', 2);
    },
    undur: function (p) {   // back, and thorns in front
      p.poly([[1, 7], [8, 1], [8, 5], [15, 5], [19, 9], [19, 12], [14, 9], [8, 9], [8, 13]], '#8fd66a'); p.poly([[1, 7], [8, 1], [8, 5], [15, 5], [18, 8], [14, 7], [6, 7]], '#e4ffb8');
      [[4, 19], [11, 20], [17, 19]].forEach(function (o, i) { p.poly([[o[0] - 3, o[1] + 2], [o[0], o[1] - 5], [o[0] + 3, o[1] + 2]], i % 2 ? '#5fae50' : G[0]); p.rect(o[0], o[1] - 4, 1, 2, '#fff0c8'); });
    },
    hujan: function (p) {   // three darts, straight down
      [[5, 1], [11, 6], [17, 2]].forEach(function (o) { p.ell(o[0] + 0.5, o[1] + 1, 2, 2, '#c8ff8a'); p.rect(o[0], o[1] + 2, 1, 7, '#fff0c0'); p.rect(o[0] + 1, o[1] + 2, 1, 7, '#c08a3e'); p.poly([[o[0] - 2, o[1] + 8], [o[0] + 4, o[1] + 8], [o[0] + 1, o[1] + 14]], '#ffffff'); });
      p.rect(2, 20, 7, 1, '#8fe388'); p.rect(13, 20, 6, 1, '#8fe388');
    }
  };
  LC.MobaArt.add({ poses: POSES, draw: boy, portrait: face, props: PROPS, icons: ICONS, height: { belalang: 34 } });
})(window.LC);
