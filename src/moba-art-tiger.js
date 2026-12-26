/* Lima Pendekar: Harimau Cahaya, the tiger of light that Pelita becomes, as in Chapter 20: a white tiger with gold stripes.
 * It wears Pelita's red lantern at its neck, so that everyone knows who it is. Drawn like a
 * hero under the name 'rimau', and moved by moba-moves.js. Which hero is a tiger now is decided in moba-sim.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var T = LC.MobaArt.tools, CX = T.cx, FLOOR = T.floor;
  var W = '#fffdf4', S = '#f0dfb4', D = '#d9bd84', Au = '#f0a52c', A2 = '#c9761a', LINE = '#6e4220';
  // f: the four paws [x, lift], far hind, near hind, far fore, near fore. b: body down, t: front up, h: the head, j: jaws open,
  // tail: its tip, y: off the ground, claw: sparks at the near fore paw, glow: light round it
  var F0 = [[-17, 0], [-11, 0], [6, 0], [12, 0]];
  var POSES = {
    rimau: {
      stand: [{ f: F0, tail: [-31, -10] }, { b: 1, f: F0, h: [0, 1], tail: [-30, -15] }],
      walk: [{ y: 2, t: 1, f: [[-24, 3], [-20, 4], [17, 4], [21, 3]], h: [2, 0], tail: [-34, -7] }, { b: 1, t: -2, f: [[-15, 3], [-11, 2], [12, 1], [15, 0]], h: [2, 1], tail: [-33, -11] }, { b: 0, t: -1, f: [[-2, 1], [1, 0], [2, 2], [5, 1]], h: [1, 1], tail: [-31, -14] }, { t: 2, f: [[-11, 0], [-7, 0], [8, 5], [13, 6]], h: [1, -1], tail: [-33, -9] }],
      attack: [{ b: -1, t: 7, f: [[-16, 0], [-10, 0], [13, 13], [19, 20]], h: [-3, -2], j: 2, tail: [-30, -17] }, { b: 3, t: -3, f: [[-20, 0], [-13, 0], [16, 0], [26, 1]], h: [6, 4], j: 3, tail: [-34, -5], claw: 1 }, { b: 1, f: [[-18, 0], [-12, 0], [9, 0], [16, 0]], h: [3, 2], j: 1, tail: [-32, -9] }],
      attackb: [{ b: 3, t: -2, f: [[-15, 0], [-9, 0], [7, 0], [11, 0]], h: [-4, 1], j: 1, tail: [-31, -4] }, { b: 0, t: 3, f: [[-21, 0], [-14, 0], [25, 9], [15, 0]], h: [7, -1], j: 5, tail: [-34, -12], claw: 2 }, { b: 1, t: 1, f: [[-18, 0], [-12, 0], [12, 1], [14, 0]], h: [3, 1], j: 1, tail: [-32, -11] }],
      cast: [{ b: 7, t: -2, f: [[-19, 0], [-12, 0], [8, 0], [14, 0]], h: [1, 3], tail: [-30, 0] }, { y: 3, b: -2, t: 3, f: [[-28, 3], [-23, 1], [21, 6], [27, 8]], h: [4, -1], j: 4, tail: [-35, -3], claw: 1 }],
      castb: [{ b: 1, t: 1, f: F0, h: [0, -2], tail: [-30, -14] }, { b: -1, t: 3, f: F0, h: [0, -5], j: 2, tail: [-28, -20], glow: 1 }],
      ult: [{ b: 6, t: -1, f: [[-17, 0], [-10, 0], [7, 0], [13, 0]], h: [0, 4], tail: [-31, -2] }, { b: -1, t: 9, f: [[-16, 0], [-9, 0], [14, 14], [20, 19]], h: [0, -5], j: 5, tail: [-29, -20], glow: 2 }, { b: 2, t: 0, f: [[-20, 0], [-13, 0], [11, 0], [17, 0]], h: [4, 0], j: 5, tail: [-33, -12], glow: 1 }],
      hurt: [{ b: 1, t: 2, f: [[-17, 0], [-10, 2], [4, 0], [10, 3]], h: [-4, 0], e: 1, tail: [-28, -3] }]
    }
  };
  function curve(a, m, b, k) { var u = 1 - k; return [u * u * a[0] + 2 * u * k * m[0] + k * k * b[0], u * u * a[1] + 2 * u * k * m[1] + k * k * b[1]]; }
  function tiger(kind, q) {
    var s = T.sheet(T.w, T.h), g = FLOOR - 1 - (q.y || 0), b = q.b || 0, t = q.t || 0, h = q.h || [0, 0], j = q.j || 0, y = g - 17 + b, hx = CX + 20 + h[0], hy = y - 8 + h[1] - t * 0.8, root = [CX - 19, y - 2 + t * 0.6], i;
    function leg(p, x, f, c, hind, near) {
      var top = [CX + x, y + 2 + (hind ? t : -t) * 0.6], paw = [CX + f[0], g - f[1] - 1], kx = (top[0] + paw[0]) / 2 + (hind ? -2.5 : 2), ky = (top[1] + paw[1]) / 2;
      p.line(top[0], top[1], kx, ky, c, 5); p.line(kx, ky, paw[0], paw[1], c, 4); p.ell(paw[0] + 1.5, paw[1], 3.6, 2, near ? W : c);
      if (near) { p.line(kx - 2, ky, kx + 1, ky - 1, Au); p.px(paw[0] + 4, paw[1] + 1, A2); p.px(paw[0] + 2, paw[1] + 1, A2); }
    }
    if (q.glow) s.layer(function (p) {   // rays of light
      for (i = 0; i < 14; i++) { var a = i * 0.449, r = 24 + (i % 2) * 5 + q.glow * 2, x = CX + 2 + Math.cos(a) * r, v = y - 6 + Math.sin(a) * r * 0.86; if (v < g) { p.rect(x, v, 2, 2, i % 2 ? '#ffd166' : '#fff6c8'); p.px(CX + 2 + Math.cos(a) * (r + 4), y - 6 + Math.sin(a) * (r + 4) * 0.86, '#ffe9a8'); } }
    }, false);
    s.layer(function (p) {
      for (i = 0; i < 12; i++) { var k = i / 11, c = curve(root, [root[0] - 9, root[1] + 3], [CX + q.tail[0], y + q.tail[1]], k); p.ell(c[0], c[1], 2.3 - k * 0.5, 2.3 - k * 0.5, k > 0.84 ? A2 : i % 4 === 2 ? Au : S); }
      leg(p, -13, q.f[0], D, true); leg(p, 9, q.f[2], D, false);
    }, LINE);
    s.layer(function (p) {
      p.ell(CX - 11, y + t * 0.6, 9.5, 7.5, S); p.ell(CX + 8, y - t * 0.6, 10.5, 8.5, S); p.poly([[CX - 12, y - 7 + t * 0.6], [CX + 9, y - 8 - t * 0.6], [CX + 10, y + 6 - t * 0.6], [CX - 12, y + 6 + t * 0.6]], S);
      p.ell(CX - 11, y - 1.5 + t * 0.6, 8.5, 6, W); p.ell(CX + 8, y - 1.5 - t * 0.6, 9.5, 7, W); p.poly([[CX - 12, y - 6 + t * 0.6], [CX + 9, y - 7 - t * 0.6], [CX + 9, y + 3 - t * 0.6], [CX - 12, y + 3 + t * 0.6]], W);
      [[-18, 5], [-14, 8], [-9, 6], [-4, 8], [1, 6], [6, 9], [11, 6]].forEach(function (o, n) { var r = y - (n ? 7 : 4) - o[0] / 19 * t * 0.6; p.line(CX + o[0], r, CX + o[0] + (n % 2 ? 2 : 1), r + o[1] * 0.55, n % 2 ? Au : A2, 2); p.line(CX + o[0] + (n % 2 ? 2 : 1), r + o[1] * 0.55, CX + o[0] + (n % 2 ? 1 : 2), r + o[1], Au); });   // gold stripes
      leg(p, -11, q.f[1], S, true, true); leg(p, 11, q.f[3], S, false, true);
      p.line(CX - 14, y + 3 + t * 0.6, CX - 10, y + 5 + t * 0.6, Au); p.line(CX + 9, y + 4 - t * 0.6, CX + 13, y + 5 - t * 0.6, Au);
    }, LINE);
    s.layer(function (p) {
      p.poly([[CX + 8, y - 8 - t * 0.6], [hx - 2, hy - 5], [hx + 1, hy + 6], [CX + 14, y + 5 - t * 0.5]], W); p.line(CX + 12, y - 6 - t * 0.6, CX + 14, y - 1 - t * 0.6, Au);
      p.poly([[hx - 6, hy - 2], [hx - 10, hy + 2], [hx - 6, hy + 4], [hx - 7, hy + 8], [hx, hy + 6]], S);   // the ruff
      p.ell(hx + 3, hy - 6.5, 2.6, 2.6, S); p.ell(hx - 4, hy - 6.5, 3.2, 3.2, W); p.ell(hx - 4, hy - 6, 1.6, 1.6, '#e9a08c');
      if (j) { p.poly([[hx + 1, hy + 3], [hx + 10, hy + 3], [hx + 7, hy + 4 + j], [hx + 2, hy + 4 + j]], '#8a3a30'); p.ell(hx + 4, hy + 4.5 + j, 4, 1.8, S); }
      p.ell(hx, hy, 8, 7, W); p.ell(hx - 3, hy + 3, 4, 3, S); p.ell(hx + 5.5, hy + 2, 4.5, 3, '#ffffff'); p.rect(hx + 8, hy, 2, 2, '#e07a86'); p.line(hx + 4, hy + 4, hx + 9, hy + 4, LINE);
      if (j > 1) { p.rect(hx + 8, hy + 4, 1, 3, '#ffffff'); p.rect(hx + 4, hy + 4, 1, 2, '#ffffff'); }
      [[-1, -6, -1, -4], [2, -6, 2, -4], [-7, -1, -4, -1], [-7, 2, -4, 2], [-6, 5, -3, 4]].forEach(function (o) { p.line(hx + o[0], hy + o[1], hx + o[2], hy + o[3], o[0] < -5 ? A2 : Au); });
      if (q.e) p.rect(hx + 1, hy, 4, 1, LINE); else { p.rect(hx, hy - 3, 5, 1, LINE); p.rect(hx + 1, hy - 2, 4, 3, '#ffc13c'); p.rect(hx + 3, hy - 2, 2, 3, '#2a1810'); p.px(hx + 1, hy - 2, '#ffffff'); }
    }, LINE);
    s.layer(function (p) {   // Pelita's lantern
      var lx = hx - 5, ly = hy + 10; p.line(lx, ly - 4, lx, ly - 2, '#d9a73a'); p.rect(lx - 2, ly - 2, 5, 1, '#e9b84a'); p.ell(lx + 0.5, ly + 1, 3, 3, '#d8452f'); p.rect(lx, ly - 1, 1, 4, '#ffcf7a'); p.rect(lx - 1, ly + 4, 3, 1, '#e9b84a');
    }, LINE);
    s.layer(function (p) {
      if (!q.claw) return;
      var f = q.f[q.claw === 1 ? 3 : 2], x = CX + f[0] + 5, v = g - f[1] - 4;
      [[2, -6], [4, -1], [1, 3], [-2, -9]].forEach(function (o, n) { p.rect(x + o[0], v + o[1], 1 + n % 2, 1 + n % 2, n % 2 ? '#fff6c8' : '#ffc94a'); });
    }, false);
    return s.c;
  }
  function face() {   // 24 x 24, for the minimap
    var f = T.sheet(24, 24);
    f.layer(function (p) {
      p.ell(5, 6, 3.5, 3.5, S); p.ell(18, 6, 3.5, 3.5, S); p.px(5, 6, '#f0b8a0'); p.px(18, 6, '#f0b8a0'); p.ell(11.5, 12, 9, 8.5, W); p.ell(11.5, 16, 5.5, 4, '#ffffff');
      [[11, 4, 11, 8], [7, 5, 8, 8], [15, 5, 14, 8], [3, 11, 6, 12], [20, 11, 17, 12], [3, 15, 6, 15], [20, 15, 17, 15]].forEach(function (o) { p.line(o[0], o[1], o[2], o[3], Au, 1); });
      p.rect(6, 10, 4, 3, '#ffb52e'); p.rect(13, 10, 4, 3, '#ffb52e'); p.rect(8, 10, 2, 3, '#3a2014'); p.rect(13, 10, 2, 3, '#3a2014'); p.rect(10, 14, 3, 2, '#e07a86'); p.line(8, 18, 11, 17, LINE); p.line(12, 17, 15, 18, LINE);
    }, LINE);
    return f.c;
  }
  var ICONS = {
    cahaya: function (p) {   // the tiger's face in a ring of light
      p.ell(11, 11, 10, 10, '#ffb52e'); p.ell(11, 11, 8.6, 8.6, '#8a4a1e'); p.ell(5.5, 6, 2.8, 2.8, W); p.ell(16.5, 6, 2.8, 2.8, W); p.px(5, 6, '#f0b8a0'); p.px(16, 6, '#f0b8a0'); p.ell(11, 11.5, 7.5, 7, W);
      [[11, 5, 11, 8], [8, 5, 8, 7], [14, 5, 14, 7], [4, 12, 6, 12], [18, 12, 16, 12], [5, 15, 7, 15], [17, 15, 15, 15]].forEach(function (o) { p.line(o[0], o[1], o[2], o[3], Au); });
      p.rect(6, 9, 4, 3, '#ffb52e'); p.rect(12, 9, 4, 3, '#ffb52e'); p.rect(8, 9, 2, 3, '#3a2014'); p.rect(12, 9, 2, 3, '#3a2014'); p.rect(10, 13, 2, 2, '#e07a86'); p.rect(8, 16, 6, 1, LINE); p.px(8, 17, '#ffffff'); p.px(13, 17, '#ffffff');
    },
    sergap: function (p) {   // a paw print of light
      p.ell(11, 15, 5.5, 4.6, '#ffc94a'); p.ell(11, 14, 3.6, 2.6, '#fff6c8'); [[4, 9], [8.5, 5], [13.5, 5], [18, 9]].forEach(function (o) { p.ell(o[0], o[1], 2, 2.8, '#ffc94a'); p.ell(o[0], o[1] - 0.6, 1, 1.4, '#fff6c8'); });
    },
    hit_rimau: function (p) {   // three claw marks
      [[7, 2, 2, 17], [13, 2, 8, 20], [19, 3, 15, 19]].forEach(function (o) { var mx = (o[0] + o[2]) / 2 + 1.5, my = (o[1] + o[3]) / 2; p.poly([[o[0], o[1]], [mx + 2, my], [o[2], o[3]], [mx - 2, my]], '#ffb52e'); p.line(o[0], o[1] + 2, mx, my, '#fff6c8'); p.line(mx, my, o[2], o[3] - 2, '#fff6c8'); });
    }
  };
  LC.MobaArt.add({ poses: POSES, draw: tiger, portrait: face, props: {}, icons: ICONS, height: { rimau: 35 } });
})(window.LC);
