/* Lima Pendekar: the pictures of Phase 2A, added to the atlas in moba-art.js. Awang Semaun, Pelita, Sang Kancil, Kesuma
 * and Sang Bualang, the things their skills throw, and their icons. Same frame as the others: 78 x 66, feet on 62. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var T = LC.MobaArt.tools, sheet = T.sheet, bend = T.bend, HW = T.w, HH = T.h, CX = T.cx, FLOOR = T.floor, E = '#2a1a22';

  // ------------------------------------------------------------------ three people: Semaun, Kesuma, Bualang
  var LOOKS = {
    semaun: { skin: '#9a6440', dark: '#74472c', coat: '#a8323a', coatD: '#7a2230', coatL: '#cf5450', leg: '#4a2a34', legD: '#351d28', wrap: '#e0a83e', wrapD: '#a8702a', band: '#ffe08a' },
    kesuma: { skin: '#c78a5c', dark: '#9d6440', coat: '#2f2b3a', coatD: '#201c2a', coatL: '#4c465e', leg: '#2a2634', legD: '#1c1924', wrap: '#b8322a', wrapD: '#7a1e1a', band: '#e9c46a' },
    bualang: { skin: '#ecdccf', dark: '#c4aeb0', coat: '#d8ecff', coatD: '#9ac0e8', coatL: '#ffffff', leg: '#46608c', legD: '#33476c', wrap: '#5a8ad8', wrapD: '#3c66b0', band: '#a8d0ff' }
  };
  function steps(b, up, hands, w) {
    return [[[-7, 0], [6, 2]], [[-2, 2], [2, 0]], [[6, 2], [-7, 0]], [[2, 0], [-2, 2]]].map(function (f, i) { return { b: b - (i % 2 ? up : 0), l: 2, f: f, n: hands[i][0], r: hands[i][1], w: w }; });
  }
  var ST = [[-5, 0], [4, 0]], LOW = [[-11, 0], [9, 0]];
  var POSES = {
    semaun: {   // the blade is always up: his mark
      stand: [{ f: ST, n: [9, 1], r: [-7, 8], w: [0.25, -1] }, { b: 1, f: ST, n: [9, 1], r: [-8, 8], w: [0.3, -1] }],
      walk: steps(1, 1, [[[9, 1], [-3, 8]], [[9, 0], [-7, 7]], [[10, 1], [-9, 5]], [[9, 0], [-6, 7]]], [0.42, -1]),
      attack: [{ l: -3, f: [[-7, 0], [5, 0]], n: [-6, -9], r: [8, 3], w: [-0.9, -0.5] }, { l: 5, b: 2, f: [[-10, 0], [8, 0]], n: [14, 2], r: [-8, 5], w: [1, 0.25], arc: [-1.9, 0.5, 21] }, { l: 3, b: 1, f: [[-8, 0], [6, 0]], n: [11, 8], r: [-7, 7], w: [0.7, 0.7] }],
      cast: [{ l: -2, b: 4, f: [[-9, 0], [7, 0]], n: [-7, 3], r: [8, 3], w: [-1, 0.1] }, { l: 8, b: 4, f: [[-14, 1], [9, 0]], n: [14, 1], r: [-9, 2], w: [1, 0], dash: 1 }],
      castb: [{ l: 0, b: 2, f: [[-8, 0], [7, 0]], n: [12, 3], r: [-10, 3], w: [1, 0.1], arc: [-0.4, 2.4, 22] }, { l: 0, b: 2, f: [[-7, 0], [8, 0]], n: [-10, 4], r: [10, 3], w: [-1, 0.1], arc: [2.7, 5.6, 22] }],
      ult: [{ b: 2, f: ST, n: [7, 3], r: [4, 4], w: [0, -1] }, { b: -1, f: [[-7, 0], [6, 0]], n: [5, -13], r: [-9, 6], w: [0.1, -1], glow: 1 }, { b: 0, l: 3, f: [[-9, 0], [7, 0]], n: [11, -4], r: [-9, 5], w: [0.8, -0.6], glow: 1 }],
      hurt: [{ l: -4, f: [[-6, 0], [6, 2]], n: [6, 6], r: [-10, -3], w: [0.6, 0.8], e: 1 }],
      ko: [{ b: 8, l: 2, f: [[-9, 0], [6, 0]], n: [10, 10], r: [-5, 10], w: [1, 0.05], e: 1 }, { b: 5, l: -2, f: [[9, 3], [16, 0]], n: [9, 7], r: [-9, 10], w: [1, 0.16], nod: [2, 2], e: 1 }]
    },
    kesuma: {   // low, wide and open-handed
      stand: [{ b: 5, f: LOW, n: [12, -3], r: [6, 4] }, { b: 6, f: LOW, n: [12, -2], r: [5, 5] }],
      walk: steps(4, 1, [[[11, -2], [4, 4]], [[12, -2], [3, 4]], [[11, -1], [5, 4]], [[12, -2], [4, 5]]]),
      attack: [{ l: -3, b: 5, f: LOW, n: [2, 3], r: [9, -1] }, { l: 6, b: 5, f: [[-13, 0], [10, 0]], n: [16, 0], r: [-4, 4], pow: 1 }, { l: 2, b: 5, f: LOW, n: [12, 1], r: [2, 4] }],
      cast: [{ l: -2, b: 6, f: [[-11, 0], [5, 0]], n: [0, 4], r: [8, 0] }, { l: 8, b: 4, f: [[-15, 0], [11, 0]], n: [16, -3], r: [13, 3], pow: 1, dash: 1 }],
      castb: [{ b: 8, l: -3, f: [[-6, 0], [15, 1]], n: [-7, 9], r: [6, 1], arc: [-0.2, 1.3, 23], flat: 1 }, { b: 8, l: 3, f: [[-16, 1], [6, 0]], n: [8, 9], r: [-6, 1], arc: [1.8, 3.4, 23], flat: 1 }],
      ult: [{ l: 2, b: 5, f: LOW, n: [12, -6], r: [12, 3] }, { l: 6, b: 6, f: [[-12, 0], [10, 0]], n: [14, -1], r: [15, 3], pow: 1 }, { l: 5, b: 7, f: [[-12, 0], [10, 0]], n: [12, 1], r: [14, 4] }],
      hurt: [{ l: -4, b: 2, f: [[-7, 0], [7, 2]], n: [6, -4], r: [-10, -2], e: 1 }],
      ko: [{ b: 9, l: 2, f: [[-9, 0], [7, 0]], n: [9, 8], r: [-6, 9], e: 1 }, { b: 5, l: -2, f: [[9, 3], [16, 0]], n: [9, 6], r: [-9, 10], nod: [2, 2], e: 1 }]
    },
    bualang: {   // light on his feet, his kite behind him
      stand: [{ y: 1, f: [[-3, 0], [3, 1]], n: [8, 6], r: [-8, 2], kite: [-17, -9] }, { y: 2, f: [[-3, 0], [3, 1]], n: [8, 5], r: [-8, 1], kite: [-17, -11] }],
      walk: steps(0, 1, [[[8, 5], [-9, 1]], [[9, 4], [-9, 0]], [[8, 5], [-9, 1]], [[9, 4], [-9, 0]]]).map(function (q, i) { q.y = 2; q.l = 4; q.kite = [-20, -7 - i % 2 * 2]; return q; }),
      attack: [{ y: 1, l: -3, f: ST, n: [-5, -2], r: [-9, 2], kite: [-16, -11] }, { y: 1, l: 4, f: [[-7, 0], [6, 0]], n: [15, -3], r: [-9, 1], kite: [-20, -8], puff: 1 }, { y: 1, l: 2, f: ST, n: [11, 2], r: [-9, 2], kite: [-18, -10] }],
      cast: [{ y: 1, l: -4, f: ST, n: [-4, -4], r: [-10, -3], kite: [-15, -12] }, { y: 1, l: 5, f: [[-8, 0], [6, 0]], n: [15, -4], r: [14, 2], kite: [-21, -7], puff: 2 }],
      castb: [{ y: 2, l: 0, f: ST, n: [10, -8], r: [-9, 3], kite: [-16, -10] }, { y: 3, l: 2, f: ST, n: [13, 4], r: [-9, 0], kite: [-19, -11], puff: 1 }],
      ult: [{ y: 2, f: ST, n: [7, 2], r: [-7, 2], kite: [-14, -14] }, { y: 9, f: [[-4, 2], [4, 3]], n: [10, -13], r: [-10, -12], kite: [-13, -9], puff: 1 }, { y: 7, l: 2, f: [[-4, 1], [4, 2]], n: [14, -6], r: [-13, -5], kite: [-17, -10], puff: 2 }],
      hurt: [{ l: -4, f: [[-6, 0], [5, 2]], n: [6, -4], r: [-9, -4], kite: [-17, -4], e: 1 }],
      ko: [{ b: 7, l: 2, f: [[-7, 0], [5, 0]], n: [8, 9], r: [-6, 9], kite: [-18, 6], e: 1 }, { b: 5, l: -2, f: [[8, 3], [14, 0]], n: [8, 6], r: [-9, 10], kite: [-20, 5], nod: [2, 2], e: 1 }]
    }
  };

  function head(kind, p, x, y, shut) {
    var L = LOOKS[kind];
    function eye(ex) { if (shut) p.rect(ex - 1, y + 1, 3, 1, E); else { p.rect(ex, y - 1, 2, 3, kind === 'bualang' ? '#2a4a8a' : E); p.px(ex, y - 1, '#fff6e0'); } }
    if (kind === 'semaun') {
      p.ell(x, y + 0.5, 6.5, 6, L.skin); p.rect(x - 6, y + 1, 2, 3, L.dark); p.rect(x - 3, y + 6, 7, 1, L.dark);
      p.poly([[x - 7, y - 2], [x + 7, y - 3], [x + 8, y - 6], [x + 5, y - 9], [x + 6, y - 17], [x, y - 11], [x - 6, y - 9]], '#35304f');   // a tall dark tanjak with gold thread, its peak to the front
      p.poly([[x - 7, y - 2], [x - 6, y - 9], [x - 2, y - 10], [x - 3, y - 3]], '#231f38'); p.line(x + 1, y - 10, x + 5, y - 16, '#e9c46a'); [[-4, -6], [0, -8], [3, -11]].forEach(function (o) { p.px(x + o[0], y + o[1], '#e9c46a'); });
      p.line(x - 7, y - 3, x + 7, y - 4, '#e9c46a', 2); p.rect(x + 3, y - 6, 2, 2, '#ffe08a');
      eye(x + 1); eye(x + 5); p.rect(x, y - 3, 3, 1, E); p.rect(x + 5, y - 3, 2, 1, E); p.rect(x + 3, y + 4, 3, 1, '#5a2f24');
    } else if (kind === 'kesuma') {
      p.poly([[x - 6, y - 4], [x - 13, y - 2], [x - 12, y + 2], [x - 7, y + 1]], '#8a231f'); p.line(x - 11, y - 1, x - 7, y - 2, '#c8483c');   // the knot flies behind
      p.ell(x, y + 0.5, 6.5, 6, L.skin); p.rect(x - 6, y + 1, 2, 3, L.dark); p.rect(x - 4, y - 1, 2, 4, '#2a1e22');
      p.poly([[x - 7, y - 2], [x + 7, y - 2], [x + 6, y - 7], [x + 1, y - 9], [x - 5, y - 8]], '#c23830'); p.poly([[x - 7, y - 2], [x - 5, y - 8], [x - 2, y - 8], [x - 3, y - 2]], '#7a1e1a');
      p.line(x - 6, y - 2, x + 7, y - 2, '#e9c46a'); p.line(x, y - 7, x + 4, y - 6, '#e2645a');
      eye(x + 1); eye(x + 5); p.rect(x, y - 3 + (shut ? 1 : 0), 3, 1, E); p.rect(x + 2, y + 4, 4, 1, '#7a4a34'); p.px(x + 3, y + 6, '#3e2c2c'); p.px(x + 4, y + 6, '#3e2c2c');
    } else {
      p.poly([[x + 6, y - 5], [x + 1, y - 9], [x - 4, y - 8], [x - 9, y - 11], [x - 8, y - 7], [x - 14, y - 7], [x - 9, y - 3], [x - 13, y], [x - 7, y], [x - 8, y + 4], [x - 4, y + 3]], '#a8c4ec');   // hair blown back
      p.ell(x, y + 0.5, 6, 5.5, L.skin); p.poly([[x - 6, y + 1], [x - 6, y - 5], [x, y - 9], [x + 7, y - 6], [x + 7, y - 3], [x + 2, y - 4], [x - 2, y - 2], [x - 4, y + 2]], '#d6e6fb');
      p.line(x - 4, y - 5, x + 3, y - 7, '#ffffff'); p.line(x - 10, y - 6, x - 6, y - 5, '#e6f1ff');
      eye(x + 1); eye(x + 4); p.rect(x + 2, y + 4, 2, 1, '#b0808a');
    }
  }
  function wau(p, x, y) {   // a wau: wings above, a crescent moon below
    p.poly([[x - 9, y - 2], [x - 3, y - 6], [x, y - 8], [x + 3, y - 6], [x + 9, y - 2], [x + 3, y + 1], [x, y + 1], [x - 3, y + 1]], '#2f8f9a'); p.line(x - 7, y - 2, x + 7, y - 2, '#e9c46a'); p.poly([[x - 3, y - 4], [x, y - 7], [x + 3, y - 4], [x, y - 3]], '#e2645a');
    p.line(x, y - 7, x, y + 8, '#6a4632'); [[-7, 3], [-7, 4], [-6, 5], [-5, 6], [-4, 7], [-2, 8], [0, 8], [2, 8], [4, 7], [5, 6], [6, 5], [7, 4], [7, 3]].forEach(function (o) { p.rect(x + o[0] - 1, y + o[1] - 1, 2, 2, '#ffce5a'); });
  }
  function arc(p, x, y, from, to, r, flat) {   // the bright trail of a blow
    for (var a = from; a <= to; a += 0.06) {
      var k = (a - from) / (to - from), c = k > 0.6 ? '#ffffff' : k > 0.25 ? '#fff0c0' : '#ffd58a', px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * (flat ? 0.45 : 0.8);
      p.px(px, py, c); if (k > 0.35) p.px(px - Math.cos(a), py - Math.sin(a), c); if (k > 0.75) p.px(px - Math.cos(a) * 2, py - Math.sin(a) * 2, '#ffe9a8');
    }
  }
  function person(kind, q) {
    var s = sheet(HW, HH), L = LOOKS[kind], b = q.b || 0, l = q.l || 0, ground = FLOOR - 1 - (q.y || 0), hip = ground - 8 + Math.min(b, 5), sy = hip - 9 + Math.max(0, b - 5), x = CX + Math.round(l / 2), sx = CX + l;
    var n = [sx + q.n[0], sy + q.n[1]], r = [sx + q.r[0], sy + q.r[1]], nod = q.nod || [b > 7 ? 2 : 0, b > 7 ? 2 : 0], hx = sx + nod[0], hy = sy - 8 + nod[1];
    function arm(p, from, to, c, out) {
      var ex = from[0] + (to[0] - from[0]) * 0.72, ey = from[1] + (to[1] - from[1]) * 0.72;
      bend(p, from[0], from[1], ex, ey, out, 4, c); p.line(ex, ey, to[0], to[1], L.skin, 2); p.rect(to[0] - 1, to[1] - 1, 3, 3, L.skin);
    }
    s.layer(function (p) {   // 1: the kite, the sash that streams, the far arm
      if (q.kite) { p.line(r[0], r[1], sx + q.kite[0], sy + q.kite[1], '#efe6d0'); wau(p, sx + q.kite[0], sy + q.kite[1]); }
      if (kind === 'bualang') { p.line(x - 4, hip - 2, x - 11, hip + 1 - l / 2, L.wrap, 2); p.line(x - 11, hip + 1 - l / 2, x - 16, hip - 1 - l / 2, L.band, 1); }
      arm(p, [sx - 4, sy + 2], r, L.coatD, 2);
    });
    s.layer(function (p) {   // 2: legs and body
      var f = q.f, far = [CX + f[0][0], ground - f[0][1]], near = [CX + f[1][0], ground - f[1][1]], knee = b > 2 ? 3 : 0;
      bend(p, x - 3, hip, far[0], far[1] - 2, -knee, 4, L.legD); p.rect(far[0] - 2, far[1] - 1, 5, 2, L.dark);
      bend(p, x + 3, hip, near[0], near[1] - 2, -knee, 4, L.leg); p.rect(near[0] - 2, near[1] - 1, 5, 2, L.skin);
      p.poly([[sx - 6, sy], [sx + 6, sy], [x + 5, hip], [x - 5, hip]], L.coat); p.line(sx - 5, sy + 1, x - 4, hip - 1, L.coatD, 2); p.line(sx + 3, sy + 1, x + 3, hip - 2, L.coatL); p.line(sx + 1, sy + 1, x + 1, hip - 2, L.coatD);
      p.poly([[x - 6, hip - 3], [x + 6, hip - 3], [x + 7, hip + 3], [x + 2, hip + 4], [x - 7, hip + 3]], L.wrap); p.line(x - 6, hip + 2, x + 6, hip + 2, L.wrapD); p.rect(x - 6, hip - 3, 12, 1, L.band);
      if (kind !== 'bualang') for (var i = -5; i < 6; i += 4) p.px(x + i, hip, L.band); else p.rect(x - 1, hip - 2, 2, 5, L.band);
    });
    s.layer(function (p) { head(kind, p, hx, hy, q.e); });
    s.layer(function (p) {   // 4: the near arm, and the blade
      if (q.w) {
        var d = Math.hypot(q.w[0], q.w[1]), dx = q.w[0] / d, dy = q.w[1] / d;
        p.line(n[0] - dx * 4, n[1] - dy * 4, n[0], n[1], '#6a4632', 3); p.line(n[0] + dx * 3, n[1] + dy * 3, n[0] + dx * 18, n[1] + dy * 18, q.glow ? '#ffe9a0' : '#c9d3de', 3); p.line(n[0] + dx * 4 - dy, n[1] + dy * 4 + dx, n[0] + dx * 20 - dy, n[1] + dy * 20 + dx, '#ffffff', 1);
        p.line(n[0] + dx * 2 - dy * 3, n[1] + dy * 2 + dx * 3, n[0] + dx * 2 + dy * 3, n[1] + dy * 2 - dx * 3, '#e9c46a', 2);
      }
      arm(p, [sx + 4, sy + 2], n, L.coat, -2);
    });
    s.layer(function (p) {   // 5: a little air
      if (q.arc) arc(p, sx, sy + 5, q.arc[0], q.arc[1], q.arc[2], q.flat);
      if (q.dash) for (var i = 0; i < 4; i++) p.line(sx - 13 - i % 2 * 5, sy - 6 + i * 6, sx - 22 - i % 2 * 5, sy - 6 + i * 6, i % 2 ? '#fff0c0' : '#ffffff');
      if (q.pow) { p.px(n[0] + 5, n[1] - 4, '#fff3c0'); p.px(n[0] + 6, n[1] + 3, '#fff3c0'); p.rect(n[0] + 5, n[1] - 1, 2, 2, '#ffd166'); }
      if (q.glow) [[-7, -20], [9, -16], [-10, -8], [13, -6], [2, -26]].forEach(function (o, i) { p.rect(sx + o[0], sy + o[1], 1 + i % 2, 1 + i % 2, i % 2 ? '#fff6c8' : '#ffd166'); });
      if (q.puff) for (i = 0; i < q.puff * 3; i++) { var y0 = n[1] - 5 + i * 3; p.line(n[0] + 4 + i % 2 * 2, y0, n[0] + 9 + i % 3 * 2, y0 - 1, '#ffffff'); }
    }, false);
    return s.c;
  }

  // ------------------------------------------------------------------ Pelita: floats, with a red lantern in front
  // y: how high, l: lean, lamp: where the lantern hangs from the middle of the face, m: mood, dim: the light is out
  POSES.pelita = {
    stand: [{ y: 5, lamp: [15, 4] }, { y: 6, lamp: [15, 5] }],
    walk: [{ y: 6, l: 3, t: 4, lamp: [16, 5] }, { y: 7, l: 3, t: 6, lamp: [16, 4] }, { y: 6, l: 3, t: 5, lamp: [16, 3] }, { y: 5, l: 3, t: 3, lamp: [16, 4] }],
    attack: [{ y: 6, l: -3, lamp: [9, 7] }, { y: 6, l: 5, t: 4, lamp: [19, -2], spark: 1 }, { y: 6, l: 2, lamp: [17, 2] }],
    cast: [{ y: 5, l: -3, lamp: [8, -8] }, { y: 7, l: 5, t: 4, lamp: [19, 0], spark: 2 }],
    castb: [{ y: 6, lamp: [13, -4], m: 'happy' }, { y: 8, lamp: [12, -14], m: 'happy', spark: 2 }],
    ult: [{ y: 5, lamp: [13, -2], m: 'sleepy' }, { y: 10, lamp: [10, -17], m: 'happy', halo: 1 }, { y: 9, lamp: [10, -17], m: 'happy', halo: 2 }],
    hurt: [{ y: 4, l: -4, t: -3, lamp: [12, 8], m: 'ouch' }],
    ko: [{ y: 2, lamp: [13, 9], m: 'sleepy', dim: 1 }, { y: 0, lamp: [14, 12], m: 'sleepy', dim: 2 }]
  };
  function lantern(p, x, y, out) {
    p.line(x, y - 5, x, y - 3, '#d9a73a'); p.rect(x - 2, y - 3, 5, 1, '#e9b84a'); p.ell(x + 0.5, y + 1.5, 4, 4, out ? '#6a4a4a' : '#d8452f'); p.rect(x - 1, y - 1, 3, 5, out ? '#8a6a62' : '#ffb84a'); if (!out) p.rect(x, y, 1, 3, '#fff3c0'); p.rect(x - 2, y + 5, 5, 1, '#e9b84a'); p.px(x, y + 6, '#d9a73a'); p.px(x, y + 7, '#d9a73a');
  }
  function face(p, x, y, m) {   // her face, looking right
    var EYE = '#3b2f5c', a = x, b = x + 6;
    if (m === 'happy') [a, b].forEach(function (e) { p.px(e - 1, y + 1, EYE); p.rect(e, y, 1, 1, EYE); p.px(e + 1, y + 1, EYE); });
    else if (m === 'sleepy') [a, b].forEach(function (e) { p.rect(e - 1, y + 1, 3, 1, EYE); });
    else if (m === 'ouch') { p.line(a - 1, y - 1, a + 1, y + 1, EYE); p.line(a - 1, y + 2, a + 1, y + 1, EYE); p.line(b + 1, y - 1, b - 1, y + 1, EYE); p.line(b + 1, y + 2, b - 1, y + 1, EYE); }
    else [a, b].forEach(function (e) { p.rect(e - 1, y - 1, 2, 4, EYE); p.px(e - 1, y - 1, '#ffffff'); });
    p.rect(a - 4, y + 3, 2, 1, '#f5a3c7'); p.rect(b + 2, y + 3, 2, 1, '#f5a3c7'); p.rect(x + 2, y + 4, 2, 1, '#7a3a5a'); if (m === 'happy') p.rect(x + 2, y + 5, 2, 1, '#e8799a');
  }
  function pelita(q) {
    var s = sheet(HW, HH), l = q.l || 0, base = FLOOR - 1 - q.y, cx = CX + l, cy = base - 15, B = q.dim ? '#c9c4d4' : '#fbf8ff', S = q.dim ? '#a49fb4' : '#d3cbf2', lx = cx + q.lamp[0], ly = cy + q.lamp[1];
    if (q.dim === 2) { cy = base - 11; ly = base - 8; }
    s.layer(function (p) { if (q.halo) for (var a = 0; a < 6.28; a += 0.1) { var r = q.halo === 2 ? 25 : 20; p.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9, a % 0.4 < 0.2 ? '#fff6c8' : '#ffd166'); } }, false);
    s.layer(function (p) {
      var R = 11, y, w = q.dim === 2 ? 12 : R;
      p.ell(cx, cy, w, q.dim === 2 ? 9 : R, S);
      for (y = Math.round(cy); y <= base; y++) { var back = Math.round((q.t || 0) * (y - cy) / 15); p.rect(cx - w - back, y, w * 2, 1, S); }
      for (y = 0; y < w * 2; y++) if (y % 6 < 3) p.rect(cx - w - (q.t || 0) + y, base + 1, 1, 1, S);                                          // the wavy hem
      p.ell(cx - 1, cy - 1, w - 2, (q.dim === 2 ? 9 : R) - 2, B); for (y = Math.round(cy); y < base - 1; y++) { back = Math.round((q.t || 0) * (y - cy) / 15); p.rect(cx - w + 1 - back, y, w * 2 - 5, 1, B); }
      [[-6, -9], [-7, -8], [-5, -8], [-6, -7], [-8, -9]].forEach(function (o) { p.rect(cx + o[0], cy + o[1], 2, 1, q.dim ? '#d8cfc0' : '#fffaf0'); }); p.px(cx - 5, cy - 8, '#f5c542'); p.rect(cx - 3, cy - 10, 3, 1, '#4f9a3a');   // a frangipani
    }, q.dim ? '#5e5468' : '#8c5a2a');
    s.layer(function (p) { face(p, cx + 1, cy + 1, q.m); }, false);
    s.layer(function (p) { p.line(cx + 9, cy + 5, lx, ly - 5, '#6b4423', 1); p.rect(cx + 8, cy + 4, 3, 3, B); lantern(p, lx, ly, q.dim === 2); });
    s.layer(function (p) {
      if (q.spark) [[5, -6], [7, 0], [4, 6], [9, -3], [10, 4], [0, -9]].slice(0, q.spark * 3).forEach(function (o, i) { p.rect(lx + o[0], ly + o[1], 1 + i % 2, 1 + i % 2, i % 2 ? '#fff6c8' : '#ffb347'); });
    }, false);
    return s.c;
  }

  // ------------------------------------------------------------------ Sang Kancil: four thin legs, big eyes, a red kerchief
  // f: four feet [x, lift], far hind, near hind, far fore, near fore. b: body down, t: nose up, h: the head [x, y]
  POSES.kancil = {
    stand: [{ f: [[-9, 0], [-6, 0], [4, 0], [8, 0]] }, { b: 1, f: [[-9, 0], [-6, 0], [4, 0], [8, 0]], h: [0, 1] }],
    walk: [{ f: [[-14, 3], [-11, 4], [11, 4], [14, 3]], h: [1, 0], y: 2 }, { f: [[-7, 0], [-3, 2], [6, 3], [10, 1]], b: 1, h: [1, 1] }, { f: [[-3, 1], [0, 0], [1, 2], [4, 1]], b: 1, t: -1, h: [0, 1] }, { f: [[-10, 1], [-8, 0], [7, 4], [10, 5]], t: 1, h: [1, -1] }],
    attack: [{ f: [[-9, 0], [-6, 0], [1, 0], [5, 0]], b: 2, t: -1, h: [-4, 2] }, { f: [[-14, 0], [-11, 0], [8, 3], [12, 4]], h: [6, 4], t: -1, pow: 1 }, { f: [[-10, 0], [-7, 0], [5, 0], [9, 0]], h: [2, 2] }],
    cast: [{ f: [[-6, 0], [-3, 0], [3, 0], [6, 0]], b: 4, h: [0, 3] }, { f: [[-17, 4], [-14, 5], [13, 6], [16, 5]], y: 7, h: [2, 0], t: 1, dash: 1 }],
    castb: [{ f: [[-10, 1], [-7, 0], [4, 2], [7, 0]], h: [1, 0], smoke: 1 }, { f: [[-14, 3], [-11, 4], [11, 4], [14, 3]], y: 3, h: [1, 0], smoke: 2 }],
    ult: [{ f: [[-8, 0], [-5, 0], [5, 9], [9, 12]], t: 4, h: [-3, -5] }, { f: [[-8, 0], [-5, 0], [8, 14], [13, 11]], t: 5, h: [-3, -6], pow: 2 }, { f: [[-11, 0], [-8, 0], [6, 0], [10, 0]], b: 2, h: [2, 3], pow: 2 }],
    hurt: [{ f: [[-10, 0], [-6, 2], [3, 0], [6, 3]], h: [-4, 0], b: 1, e: 1 }],
    ko: [{ f: [[-12, 0], [-8, 0], [7, 0], [11, 0]], b: 7, h: [1, 9], e: 1 }, { f: [[-15, 0], [-11, 0], [9, 0], [13, 0]], b: 10, h: [2, 12], e: 1, flat: 1 }]
  };
  function kancil(q) {
    var s = sheet(HW, HH), C1 = '#b97f45', C2 = '#8a5a2b', C3 = '#d9a263', W = '#f3e7cf', g = FLOOR - 1 - (q.y || 0), b = q.b || 0, t = q.t || 0, h = q.h || [0, 0], y = g - 15 + b, hx = CX + 14 + h[0], hy = y - 10 + h[1];
    function leg(p, x, f, c, hind) { var kx = CX + (x + f[0]) / 2 + (hind ? -1.5 : 1), ky = (y + 4 + g - f[1]) / 2; if (q.flat) { p.line(CX + x, y + 4, CX + f[0], g - 1, c, 2); } else { p.line(CX + x, y + 3 + (hind ? t : -t) * 0.6, kx, ky, c, 3); p.line(kx, ky, CX + f[0], g - f[1] - 1, c, 2); } p.rect(CX + f[0] - 1, g - f[1] - 1, 3, 2, '#3a2418'); }
    s.layer(function (p) { leg(p, -7, q.f[0], C2, true); leg(p, 6, q.f[2], C2, false); });
    s.layer(function (p) {
      p.ell(CX - 13, y - 3 + t, 3, 2, C2); p.px(CX - 15, y - 2 + t, W);                                                             // a short tail, white below
      p.ell(CX - 6, y + t, 8, 6.5, C1); p.ell(CX + 4, y - t, 8, 6, C1); p.ell(CX - 1, y + 4, 8, 2.5, W); p.ell(CX - 6, y - 2 + t, 5, 3, C3);
      [[-10, -1], [-6, 1], [-2, -1], [2, 0]].forEach(function (o) { p.rect(CX + o[0], y + o[1], 2, 1, W); });                        // the pale marks along the side
      leg(p, -5, q.f[1], C1, true); leg(p, 7, q.f[3], C1, false);
    });
    s.layer(function (p) {   // neck, kerchief, head
      p.poly([[CX + 5, y - 4 - t], [CX + 11, y + 2 - t], [hx + 1, hy + 4], [hx - 5, hy + 1]], C1); p.line(CX + 10, y + 1 - t, hx, hy + 4, W, 2);
      p.poly([[hx - 7, hy + 3], [hx + 2, hy + 5], [hx + 1, hy + 8], [hx - 2, hy + 11], [hx - 8, hy + 6]], '#c33a32'); p.line(hx - 7, hy + 4, hx + 1, hy + 6, '#e9c46a');
      p.poly([[hx - 5, hy - 3], [hx - 9, hy - 10], [hx - 4, hy - 9], [hx - 1, hy - 4]], C2); p.poly([[hx - 1, hy - 4], [hx - 1, hy - 11], [hx + 3, hy - 8], [hx + 3, hy - 3]], C1); p.line(hx, hy - 8, hx + 1, hy - 5, '#f0b8a0');
      p.ell(hx, hy, 5.5, 4.5, C1); p.poly([[hx + 3, hy - 2], [hx + 10, hy + 1], [hx + 10, hy + 3], [hx + 3, hy + 4]], C3); p.rect(hx + 9, hy + 1, 2, 2, '#2a1a10'); p.line(hx + 1, hy + 4, hx + 8, hy + 4, W);
      if (q.e) p.rect(hx, hy, 4, 1, '#2a1a10'); else { p.rect(hx, hy - 2, 3, 4, '#1a1210'); p.rect(hx, hy - 2, 1, 2, '#fff2d0'); }
    });
    s.layer(function (p) {
      if (q.pow) { p.rect(hx + 13, hy - 3, 2, 2, '#fff3c0'); p.px(hx + 15, hy + 2, '#ffd166'); p.px(hx + 12, hy + 6, '#fff3c0'); }
      if (q.dash) for (var i = 0; i < 4; i++) p.line(CX - 19 - i % 2 * 4, y - 6 + i * 4, CX - 27 - i % 2 * 5, y - 5 + i * 4, i % 2 ? '#fff0c0' : '#ffffff');
      if (q.smoke) [[-16, 4], [-11, 9], [12, 8], [-4, 11], [6, 12], [-19, -2]].slice(0, q.smoke * 3).forEach(function (o, i) { p.ell(CX + o[0], y + o[1], 2.5 + i % 2, 2 + i % 2, i % 2 ? '#e9e2f4' : '#c6b8dc'); });
    }, false);
    return s.c;
  }

  function draw(kind, q) { return kind === 'pelita' ? pelita(q) : kind === 'kancil' ? kancil(q) : person(kind, q); }
  // a 24 x 24 face for the minimap, the cards and the scoreboard
  function portrait(kind) {
    var f = sheet(24, 24);
    if (kind === 'pelita') {
      f.layer(function (p) { p.ell(10, 11, 8.5, 9, '#d3cbf2'); p.rect(2, 12, 17, 7, '#d3cbf2'); for (var i = 2; i < 19; i += 6) p.rect(i, 19, 3, 2, '#d3cbf2'); p.ell(9, 10, 7, 7.5, '#fbf8ff'); p.rect(3, 11, 13, 7, '#fbf8ff'); p.rect(2, 4, 5, 2, '#fffaf0'); p.rect(3, 3, 3, 4, '#fffaf0'); p.px(4, 5, '#f5c542'); p.rect(7, 2, 3, 1, '#4f9a3a'); }, '#8c5a2a');
      f.layer(function (p) { face(p, 9, 11, ''); }, false); f.layer(function (p) { p.rect(18, 13, 4, 6, '#d8452f'); p.rect(19, 14, 2, 4, '#ffd27a'); p.rect(18, 12, 4, 1, '#e9b84a'); });
    } else if (kind === 'kancil') f.layer(function (p) {
      p.poly([[6, 10], [2, 1], [8, 3], [10, 8]], '#8a5a2b'); p.poly([[12, 8], [15, 1], [19, 3], [17, 10]], '#b97f45'); p.line(15, 4, 15, 7, '#f0b8a0');
      p.ell(11, 12, 7.5, 6.5, '#b97f45'); p.poly([[12, 11], [21, 14], [21, 17], [12, 19]], '#d9a263'); p.rect(19, 14, 3, 3, '#2a1a10'); p.line(9, 19, 18, 19, '#f3e7cf', 1); p.rect(9, 9, 4, 5, '#1a1210'); p.rect(9, 9, 2, 2, '#fff2d0'); p.rect(4, 13, 3, 1, '#f3e7cf'); p.rect(3, 19, 12, 3, '#c33a32'); p.rect(3, 19, 12, 1, '#e9c46a');
    }); else f.layer(function (p) { head(kind, p, kind === 'kesuma' ? 13 : kind === 'bualang' ? 14 : 11, kind === 'semaun' ? 17 : 13, false); });
    return f.c;
  }

  // ------------------------------------------------------------------ things that fly, and things that rise from the ground
  var PROPS = {
    spark: [12, 12, function (p) { p.ell(6, 6, 4.5, 4.5, '#ff9a3c'); p.ell(6, 6, 2.5, 2.5, '#fff6c8'); }],
    percik: [18, 14, function (p) { p.poly([[2, 7], [8, 4], [16, 7], [8, 10]], '#ff9a3c'); p.ell(11, 7, 4, 3.5, '#ffd166'); p.ell(12, 7, 2, 2, '#ffffff'); p.px(3, 3, '#ffd166'); p.px(5, 11, '#ffd166'); }],
    wind: [14, 12, function (p) { p.ell(7, 6, 5, 4, '#a8d0ff'); p.ell(8, 6, 3, 2.4, '#ffffff'); p.line(1, 3, 4, 3, '#d8ecff'); p.line(1, 8, 4, 8, '#d8ecff'); }],
    gust: [26, 28, function (p) { [[4, 3, 13], [9, 7, 20], [6, 11, 23], [10, 15, 24], [6, 19, 22], [9, 23, 17]].forEach(function (q, i) { p.line(q[0], q[1], q[2], q[1], i % 2 ? '#ffffff' : '#bfe0ff', 2); }); p.line(20, 5, 24, 13, '#ffffff', 2); p.line(24, 14, 20, 23, '#ffffff', 2); }, false],
    wail: [14, 14, function (p) { p.ell(7, 7, 5.5, 5.5, '#5aa8c8'); p.ell(7, 7, 3, 3, '#d8fbff'); p.px(3, 3, '#ffffff'); }],
    croc: [30, 20, function (p) { p.ell(15, 14, 13, 6, '#4f7a48'); p.rect(2, 15, 26, 5, '#00000000'); p.clear(0, 17, 30, 3); p.ell(15, 12, 11, 4, '#6a9a58'); [6, 11, 16, 21].forEach(function (x, i) { p.poly([[x - 2, 10], [x, 4 + (i % 3 ? 0 : 2)], [x + 3, 10]], '#8fbf70'); }); p.rect(24, 9, 3, 3, '#6a9a58'); p.px(25, 10, '#ffe070'); p.line(1, 17, 28, 17, '#bfe8ee'); }],
    bush0: [48, 28, function (p) { grass(p, 48, 28, 7); }, false], bush1: [40, 28, function (p) { grass(p, 40, 28, 19); }, false],
    whirl0: [36, 40, function (p) { whirl(p, 0); }], whirl1: [36, 40, function (p) { whirl(p, 1); }]
  };
  function grass(p, w, h, seed) {   // one row of tall lalang, dark at the foot
    var g = h - 3, r = function (n) { var v = Math.sin(n * 12.9898 + seed) * 43758.5453; return v - Math.floor(v); };
    var dark = '#1c3527', T = [['#33603a', '#4c8246', '#74ab52'], ['#2d5637', '#447842', '#669c4c'], ['#3a6a3e', '#588f4b', '#8abd5c']];
    p.ell(w / 2, g - 2, w / 2 - 1, 3.5, dark);
    for (var i = 0, n = Math.round(w / 10); i < n; i++) {   // a few fat tufts side by side, each fanning out from its own foot
      var x = 7 + i * (w - 14) / (n - 1), t = T[Math.floor(r(i) * 3)], tall = 18 + r(i + 20) * 5, blades = [-2, 2, -1, 1, 0];
      blades.forEach(function (j) { var ex = x + j * 5.2, ey = g - tall * (1 - Math.abs(j) * 0.2); p.poly([[x + j * 1.6 - 3.4, g], [x + j * 1.6 + 3.4, g], [ex + 1, ey - 1.6], [ex - 1, ey - 1.6]], dark); });
      blades.forEach(function (j) { var ex = x + j * 5.2, ey = g - tall * (1 - Math.abs(j) * 0.2); p.poly([[x + j * 1.6 - 2.2, g - 1], [x + j * 1.6 + 2.2, g - 1], [ex, ey]], t[j < 0 ? 1 : j ? 0 : 1]); p.line(x + j * 1.6, g - 3, ex, ey, j <= 0 ? t[2] : t[1], 1); });
    }
  }
  function whirl(p, f) { [[18, 5, 15], [18, 11, 13], [18, 17, 11], [18, 23, 8], [18, 29, 6], [18, 35, 3]].forEach(function (r, i) { var d = (i % 2 ? 2 : -2) * (f ? 1 : -1); p.ell(r[0] + d, r[1], r[2], 3, i % 2 ? '#d8ecff' : '#a8ccf0'); p.line(r[0] + d - r[2] + 3, r[1] - 1, r[0] + d + r[2] / 2, r[1] - 1, '#ffffff'); p.px(r[0] + d + r[2] - 2, r[1], '#6f9ad0'); }); }

  function fist(p, x, y) { p.rect(x, y, 9, 7, '#c78a5c'); p.rect(x, y, 9, 2, '#dba274'); [2, 4, 6].forEach(function (i) { p.rect(x + i, y, 1, 4, '#8a5838'); }); p.rect(x - 1, y + 3, 4, 4, '#dba274'); }
  function sword(p, x0, y0, x1, y1) { p.line(x0, y0, x1, y1, '#c9d3de', 3); p.line(x0, y0 - 1, x1, y1 - 1, '#ffffff'); }
  var ICONS = {
    langkah: function (p) { sword(p, 9, 13, 20, 4); p.line(7, 11, 11, 16, '#e9c46a', 2); p.line(5, 17, 8, 14, '#6a4632', 2); [[1, 6, 9], [1, 10, 6], [12, 17, 20], [10, 20, 17]].forEach(function (q) { p.line(q[0], q[1], q[2], q[1], '#ffd694'); }); },
    libas: function (p) { for (var a = 0.4; a < 5.6; a += 0.08) { p.rect(10.5 + Math.cos(a) * 8, 10.5 + Math.sin(a) * 8, 2, 2, a > 3.6 ? '#ffffff' : a > 2 ? '#ffe9a8' : '#e9a04a'); } sword(p, 11, 11, 18, 5); p.rect(9, 11, 3, 3, '#e9c46a'); },
    janji: function (p) { sword(p, 11, 15, 11, 2); p.rect(6, 14, 11, 2, '#e9c46a'); p.rect(10, 16, 3, 4, '#6a4632'); p.poly([[2, 13], [4, 5], [6, 9], [7, 4], [8, 13]], '#f2802f'); p.poly([[14, 13], [15, 4], [17, 9], [19, 5], [20, 13]], '#f2802f'); p.rect(5, 10, 2, 3, '#ffd977'); p.rect(16, 10, 2, 3, '#ffd977'); },
    percik: function (p) { p.poly([[11, 1], [13, 8], [20, 7], [14, 12], [17, 19], [11, 14], [5, 19], [8, 12], [2, 7], [9, 8]], '#ffb347'); p.ell(11, 11, 3.5, 3.5, '#fff6c8'); },
    suluh: function (p) { p.rect(7, 2, 8, 2, '#e9b84a'); p.ell(11, 11, 7, 7, '#d8452f'); p.rect(9, 6, 5, 10, '#ffcf7a'); p.rect(7, 18, 8, 2, '#e9b84a'); p.rect(10, 7, 3, 8, '#5fae5a'); p.rect(8, 9, 7, 3, '#5fae5a'); },
    purnama: function (p) { p.ell(11, 11, 9.5, 9.5, '#dfe9ff'); p.ell(11, 11, 7, 7, '#fff6c8'); p.ell(9, 9, 2, 1.6, '#e9d79a'); p.ell(14, 13, 2.5, 2, '#e9d79a'); p.ell(9, 15, 1.4, 1, '#e9d79a'); },
    lompat: function (p) { for (var a = 3.3; a < 6.1; a += 0.09) p.rect(11 + Math.cos(a) * 9, 15 + Math.sin(a) * 11, 2, 2, a > 5 ? '#fff0c0' : '#c98f4e'); p.poly([[16, 12], [21, 12], [19, 18]], '#fff0c0'); p.rect(8, 11, 7, 9, '#7a7280'); p.rect(8, 11, 7, 2, '#b4aebc'); },
    bayang: function (p) { function deer(x, y, c, d) { p.ell(x, y, 5, 3, c); p.rect(x - 4, y + 2, 2, 5, d); p.rect(x + 2, y + 2, 2, 5, d); p.rect(x + 3, y - 5, 3, 5, c); p.ell(x + 5, y - 5, 3, 2.2, c); p.rect(x + 3, y - 9, 2, 3, d); } deer(6, 12, '#8d7fb4', '#6a5e92'); deer(12, 13, '#d9a263', '#8a5a2b'); p.rect(17, 7, 1, 2, '#1a1210'); },
    buaya: function (p) { p.rect(1, 15, 20, 5, '#3f8a9a'); p.ell(11, 13, 9, 4, '#4f7a48'); p.ell(11, 11, 8, 2.6, '#7cae62'); [4, 8, 12, 16].forEach(function (x) { p.poly([[x - 2, 10], [x, 4], [x + 2, 10]], '#a5d080'); }); p.line(1, 16, 20, 16, '#d8fbff'); p.line(4, 19, 14, 19, '#8fdbe0'); },
    tumbuk: function (p) { p.rect(1, 10, 9, 6, '#2f2b3a'); p.rect(8, 9, 2, 8, '#e9c46a'); fist(p, 10, 9); p.poly([[19, 4], [20, 8], [21, 3]], '#ffe08a'); p.line(3, 5, 9, 5, '#ffffff'); p.line(1, 20, 8, 20, '#ffffff'); },
    sapu: function (p) { for (var a = 0.2; a < 3.1; a += 0.07) p.rect(11 + Math.cos(a) * 9, 9 + Math.sin(a) * 8, 2, 2, a < 1.2 ? '#ffffff' : a < 2.2 ? '#ffe9a8' : '#e9a04a'); p.line(4, 4, 12, 9, '#2a2634', 4); p.line(12, 9, 18, 9, '#c78a5c', 3); p.rect(17, 6, 3, 5, '#dba274'); },
    kunci: function (p) { p.line(2, 6, 12, 12, '#2f2b3a', 5); p.line(20, 6, 11, 13, '#a8323a', 5); fist(p, 8, 10); p.rect(3, 18, 16, 2, '#e9c46a'); p.rect(5, 17, 2, 4, '#e9c46a'); p.rect(15, 17, 2, 4, '#e9c46a'); },
    tiupan: function (p) { [[2, 5, 14], [1, 10, 17], [3, 15, 13]].forEach(function (q, i) { p.line(q[0], q[1], q[2], q[1], i % 2 ? '#ffffff' : '#a8d0ff', 2); }); p.line(14, 5, 17, 3, '#a8d0ff', 2); p.line(17, 10, 20, 13, '#ffffff', 2); p.line(20, 13, 17, 15, '#ffffff', 2); p.line(13, 15, 15, 18, '#a8d0ff', 2); },
    pusaran: function (p) { [[4, 9], [8, 7], [12, 5], [16, 3], [19, 1.5]].forEach(function (q, i) { p.ell(11 + (i % 2 ? 1 : -1), q[0], q[1], 1.8, i % 2 ? '#d8ecff' : '#8fb8ea'); }); p.line(5, 3, 13, 3, '#ffffff'); p.line(8, 11, 13, 11, '#ffffff'); },
    ribut: function (p) { p.ell(11, 7, 9, 5, '#5a6a92'); p.ell(8, 5, 5, 4, '#8a9ac4'); p.ell(15, 6, 4, 3, '#8a9ac4'); p.poly([[12, 10], [7, 16], [11, 16], [9, 21], [16, 14], [12, 14], [15, 10]], '#ffe070'); p.line(4, 13, 2, 17, '#a8d0ff'); p.line(19, 13, 17, 18, '#a8d0ff'); },
    hit_semaun: function (p) { sword(p, 8, 14, 19, 3); p.line(5, 12, 10, 17, '#e9c46a', 2); p.line(3, 19, 7, 15, '#6a4632', 3); },
    hit_pelita: function (p) { p.rect(8, 1, 6, 2, '#e9b84a'); p.ell(11, 10, 7, 7, '#d8452f'); p.ell(11, 10, 4, 5, '#ffcf7a'); p.rect(10, 7, 2, 6, '#fff6c8'); p.rect(8, 17, 6, 2, '#e9b84a'); },
    hit_kancil: function (p) { p.poly([[4, 9], [1, 1], [7, 3], [9, 8]], '#8a5a2b'); p.poly([[10, 7], [13, 1], [16, 3], [15, 9]], '#b97f45'); p.ell(9, 12, 7, 6, '#b97f45'); p.poly([[10, 11], [18, 14], [18, 17], [10, 18]], '#d9a263'); p.rect(16, 13, 3, 3, '#2a1a10'); p.rect(8, 9, 3, 4, '#1a1210'); p.rect(8, 9, 1, 2, '#fff2d0'); p.px(20, 9, '#ffe08a'); p.px(21, 14, '#ffe08a'); p.px(20, 19, '#ffe08a'); },
    hit_kesuma: function (p) { p.rect(7, 8, 9, 10, '#c78a5c'); [7, 10, 13].forEach(function (x, i) { p.rect(x, 2 + (i === 1 ? 0 : 1), 2, 8, '#dba274'); }); p.line(16, 11, 19, 8, '#c78a5c', 3); p.rect(7, 17, 9, 4, '#b8322a'); p.rect(7, 17, 9, 1, '#e9c46a'); },
    hit_bualang: function (p) { wau(p, 11, 10); },
    board: function (p) { p.rect(3, 4, 7, 14, '#79e6da'); p.rect(12, 4, 7, 14, '#ff9276'); [6, 10, 14].forEach(function (y) { p.rect(4, y, 5, 2, '#211a2c'); p.rect(13, y, 5, 2, '#211a2c'); }); },
    gergasi: function (p) { p.ell(11, 12, 8.5, 8, '#8a7a5a'); p.ell(9, 10, 5, 4, '#a8966e'); p.poly([[2, 9], [4, 3], [9, 5], [13, 2], [19, 6], [20, 10], [14, 8], [8, 8]], '#3e2f3a'); p.rect(6, 11, 3, 3, '#ffe070'); p.rect(13, 11, 3, 3, '#ffe070'); p.rect(6, 16, 10, 2, '#4a3430'); p.rect(7, 15, 2, 2, '#fff6e0'); p.rect(13, 15, 2, 2, '#fff6e0'); },
    siren: function (p) { p.ell(10, 9, 7.5, 7.5, '#2a3a5c'); p.ell(12, 10, 5, 5.5, '#ecd9e0'); p.rect(11, 9, 3, 1, '#2a3a5c'); p.px(15, 9, '#2a3a5c'); p.rect(13, 13, 2, 1, '#b0607a'); p.poly([[3, 12], [9, 15], [7, 21], [1, 19]], '#2a3a5c'); p.line(8, 18, 18, 18, '#6fd0d8', 2); p.poly([[17, 14], [21, 12], [21, 20], [17, 19]], '#a8f0e8'); }
  };

  LC.MobaArt.add({ poses: POSES, draw: draw, portrait: portrait, props: PROPS, icons: ICONS, height: { semaun: 36, pelita: 33, kancil: 34, kesuma: 29, bualang: 34 } });
})(window.LC);
