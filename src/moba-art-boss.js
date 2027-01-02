/* Lima Pendekar: the bosses of the upper ring, drawn in code: Harimau Bayang (a tiger made of shadow), Raja Ketam (the king
 * of the crabs), Naga Tasik (the dragon of the lake), Kala Jengking (a giant scorpion) and the Kraken of Storm Reef (the giant
 * octopus of Chapter 12, with the same head and colours as in art24.js). The sea ghosts have their pictures already. One texture each, drawn a little at a time during the ten seconds of warning, so that nothing stops for it. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var T = LC.MobaArt.tools, sheet = T.sheet, bend = T.bend, W = 144, H = 104, CX = 68, FLOOR = 97, G = FLOOR - 1;
  function curve(a, m, b, k) { var u = 1 - k; return [u * u * a[0] + 2 * u * k * m[0] + k * k * b[0], u * u * a[1] + 2 * u * k * m[1] + k * k * b[1]]; }
  function row(n, fn) { for (var i = 0; i < n; i++) fn(i / (n - 1), i); }

  // ------------------------------------------------------------------ Harimau Bayang. f: the four paws [x, lift], far hind, near hind, far fore, near fore
  // b: body down, t: front up, h: the head, j: jaws open, tail: its tip
  function harimau(q) {
    var s = sheet(W, H), B = '#312a5e', D = '#1f1a40', L = '#4a4188', P = '#8a80c8', S = '#7ff0e6', g = G - (q.y || 0), b = q.b || 0, t = q.t || 0, h = q.h || [0, 0], y = g - 25 + b, hx = CX + 29 + h[0], hy = y - 12 + h[1] - t * 0.8, root = [CX - 29, y - 4 + t * 0.6];
    function leg(p, x, f, c, hind) {
      var top = [CX + x, y + 3 + (hind ? t : -t) * 0.6], paw = [CX + f[0], g - f[1] - 2], kx = (top[0] + paw[0]) / 2 + (hind ? -4 : 3), ky = (top[1] + paw[1]) / 2;
      p.line(top[0], top[1], kx, ky, c, 8); p.line(kx, ky, paw[0], paw[1], c, 6); p.ell(paw[0] + 2, paw[1], 5.5, 3, c); p.px(paw[0] + 7, paw[1] + 2, '#e8fbff'); p.px(paw[0] + 4, paw[1] + 2, '#e8fbff');
    }
    s.layer(function (p) { row(9, function (k) { var c = curve(root, [root[0] - 13, root[1] + 2], [CX + q.tail[0], y + q.tail[1]], k); p.ell(c[0], c[1], 3.4 - k * 0.8, 3.4 - k * 0.8, k > 0.8 ? P : Math.round(k * 8) % 3 === 1 ? S : B); }); leg(p, -20, q.f[0], D, true); leg(p, 12, q.f[2], D, false); });
    s.layer(function (p) {
      p.ell(CX - 17, y + t * 0.6, 14, 11, B); p.ell(CX + 11, y - t * 0.6, 16, 12.5, B); p.poly([[CX - 18, y - 10 + t * 0.6], [CX + 12, y - 11 - t * 0.6], [CX + 14, y + 9 - t * 0.6], [CX - 18, y + 9 + t * 0.6]], B);
      p.ell(CX - 2, y - 7, 22, 4, L); p.ell(CX - 1, y + 7, 17, 3, P);
      [-28, -22, -15, -8, -1, 6, 13, 19].forEach(function (x, i) { var r = y - (i ? 11 : 7) - x / 28 * t * 0.6; p.line(CX + x, r, CX + x + (i % 2 ? 3 : 1), r + (i % 2 ? 12 : 8), S, 2); p.line(CX + x + 1, r + 1, CX + x + 1, r + 4, '#e6fffb'); });   // stripes that glow
      leg(p, -17, q.f[1], B, true); leg(p, 15, q.f[3], B, false);
      p.line(CX - 20, y + 4 + t, CX - 13, y + 7 + t, S, 2); p.line(CX + 13, y + 5 - t, CX + 19, y + 7 - t, S, 2);
    });
    s.layer(function (p) {
      p.poly([[CX + 12, y - 11 - t * 0.6], [hx - 3, hy - 8], [hx + 2, hy + 9], [CX + 20, y + 7 - t * 0.5]], B);
      p.poly([[hx - 9, hy - 2], [hx - 14, hy + 4], [hx - 8, hy + 6], [hx - 9, hy + 12], [hx + 1, hy + 9]], P);   // the ruff
      p.ell(hx - 5, hy - 9, 4, 4, B); p.ell(hx - 5, hy - 9, 2, 2, P); p.ell(hx + 5, hy - 9.5, 4, 4, B); p.ell(hx + 5, hy - 9, 2, 2, P);
      if (q.j) { p.ell(hx + 6, hy + 6 + q.j, 6, 3, L); p.poly([[hx + 2, hy + 4], [hx + 14, hy + 5], [hx + 10, hy + 6 + q.j], [hx + 3, hy + 6 + q.j]], '#5a1f38'); }
      p.ell(hx, hy, 10.5, 9, B); p.ell(hx + 8, hy + 3, 6.5, 4.5, L); p.rect(hx + 12, hy, 3, 3, '#e58aa8'); p.line(hx + 6, hy + 6, hx + 13, hy + 6, D);
      if (q.j) { p.poly([[hx + 11, hy + 6], [hx + 14, hy + 6], [hx + 13, hy + 10]], '#ffffff'); p.poly([[hx + 5, hy + 6], [hx + 8, hy + 6], [hx + 7, hy + 9]], '#ffffff'); }
      [[-5, -7, -3, -3], [0, -9, 0, -5], [5, -7, 4, -3], [-9, 1, -5, 2], [-8, 5, -5, 5]].forEach(function (o) { p.line(hx + o[0], hy + o[1], hx + o[2], hy + o[3], S, o[1] > 0 ? 1 : 2); });
      if (q.e) p.rect(hx + 2, hy, 5, 1, S); else { p.poly([[hx + 1, hy - 2], [hx + 8, hy - 1], [hx + 7, hy + 2], [hx + 3, hy + 2]], '#ffe070'); p.rect(hx + 5, hy - 1, 2, 3, D); p.px(hx + 3, hy - 1, '#ffffff'); }
    });
    s.layer(function (p) { row(11, function (k, i) { var x = CX - 34 + k * 58, r = y - 13 - (i * 7 % 5) - k * t * 0.5; p.rect(x, r, 2 + i % 2, 2, i % 3 ? '#6a5fb0' : '#4a4188'); if (i % 2) p.rect(x - 3, r - 4, 2, 2, '#4a4188'); }); }, false);   // shadow that comes off him like smoke
    return s.c;
  }

  // ------------------------------------------------------------------ Raja Ketam, seen from the front. l, r: the claws [x, y, open], leg: six lifts, x: he leans
  function ketam(q) {
    var s = sheet(W, H), R = '#c9432f', D = '#8a2723', L = '#ec7a4c', C = '#ffd0a0', Au = '#ffd166', b = q.b || 0, x = CX + (q.x || 0), y = G - 21 + b, lift = q.leg || [0, 0, 0, 0, 0, 0];
    function leg(p, i) { var side = i < 3 ? -1 : 1, n = i % 3, fx = CX + side * (26 + n * 9), fy = G - lift[i] - (n === 2 ? 2 : 0), kx = x + side * (25 + n * 8), ky = y - 5 + n * 5 - lift[i] * 0.6; p.line(x + side * (16 + n * 3), y + 4, kx, ky, D, 5); p.line(kx, ky, fx, fy, R, 4); p.rect(fx - 1, fy - 1, 3, 2, '#5a1a1c'); }
    function claw(p, at, side, big) {
      var cx = x + at[0], cy = y + at[1], k = big ? 1.25 : 1, o = at[2];
      bend(p, x + side * 20, y - 3, cx - side * 4 * k, cy + 4, side * 7, 6, D);
      p.ell(cx, cy, 10 * k, 8 * k, R); p.ell(cx - side, cy - 3 * k, 6 * k, 3 * k, L);
      p.poly([[cx - side * 2, cy - 7 * k], [cx + side * 9 * k, cy - 9 * k - o], [cx + side * 18 * k, cy - 3 * k - o * 1.2], [cx + side * 7 * k, cy - 2 * k - o * 0.4]], R); p.line(cx + side * 3, cy - 6 * k, cx + side * 12 * k, cy - 7 * k - o, L, 2);
      p.poly([[cx, cy + 7 * k], [cx + side * 10 * k, cy + 7 * k + o * 0.6], [cx + side * 17 * k, cy + 1 * k + o * 0.8], [cx + side * 6 * k, cy + 1 * k]], D);
      [8, 12].forEach(function (d) { p.rect(cx + side * d * k - 1, cy - 3 * k - o * 0.7, 2, 2, C); });
    }
    s.layer(function (p) { for (var i = 2; i >= 0; i--) { leg(p, i); leg(p, i + 3); } });
    s.layer(function (p) {
      [-20, -11, 0, 11, 20].forEach(function (d, i) { var up = [15, 22, 27, 22, 15][i]; p.poly([[x + d - 5, y - up + 9], [x + d + d * 0.12, y - up - 4], [x + d + 5, y - up + 9]], D); p.poly([[x + d - 2 + d * 0.08, y - up + 1], [x + d + d * 0.12, y - up - 4], [x + d + 2 + d * 0.08, y - up + 1]], Au); });   // a crown of spines
      p.ell(x, y, 29, 17, R); p.ell(x, y - 5, 25, 10, L); p.ell(x, y + 8, 24, 8, D); p.ell(x, y + 10, 17, 5, '#e8b088');
      p.ell(x - 11, y - 8, 5, 3, '#ffb27a'); p.ell(x + 10, y - 9, 6, 3, '#ffb27a'); p.ell(x, y - 11, 4, 2, '#ffb27a'); [[-22, -1], [21, -2], [-17, 3], [17, 3]].forEach(function (o) { p.ell(x + o[0], y + o[1], 2.4, 2, C); p.px(x + o[0], y + o[1], D); });   // barnacles
      p.line(x - 26, y + 2, x + 26, y + 2, D); p.rect(x - 5, y + 8, 4, 5, D); p.rect(x + 1, y + 8, 4, 5, D); p.rect(x - 1, y + 7, 2, 4, C);
    });
    s.layer(function (p) {
      [-7, 7].forEach(function (d) { p.line(x + d, y - 1, x + d * 1.3, y - 12, R, 3); if (q.e) { p.ell(x + d * 1.3, y - 13, 5, 4.5, L); p.line(x + d * 1.3 - 3, y - 13, x + d * 1.3 + 3, y - 13, D, 2); } else { p.ell(x + d * 1.3, y - 14, 5, 5.5, '#fff6e0'); p.ell(x + d * 1.3 + 1.5, y - 13.5, 2.4, 3.2, '#2a1a22'); p.px(x + d * 1.3 + 1, y - 15, '#ffffff'); p.line(x + d * 1.3 - 4, y - 19 + (d < 0 ? 0 : 2), x + d * 1.3 + 4, y - 19 + (d < 0 ? 2 : 0), D, 2); } });
    });
    s.layer(function (p) { claw(p, q.l, -1, false); });
    s.layer(function (p) { claw(p, q.r, 1, true); });
    return s.c;
  }

  // ------------------------------------------------------------------ Naga Tasik, up out of a pool. h: the head, m: the bend of the neck, j: jaws, tail: its tip, c: how high the coil behind is
  function naga(q) {
    var s = sheet(W, H), B = '#2f8f86', D = '#1d5f66', L = '#6fd0b0', C = '#f0e6b4', Au = '#ffc94a', g = G - 3, root = [CX - 6, g], hx = CX + q.h[0], hy = g + q.h[1], mid = [CX + q.m[0], g + q.m[1]], tip = [CX + q.tail[0], g + q.tail[1]];
    s.layer(function (p) { p.ell(CX - 4, g + 1, 52, 7, '#1f5f86'); p.ell(CX - 4, g, 46, 5, '#3f93b4'); row(5, function (k) { p.line(CX - 42 + k * 62, g - 2 + (k * 8 % 3), CX - 33 + k * 62, g - 2 + (k * 8 % 3), '#bff2ef'); }); }, '#17405e');
    s.layer(function (p) {   // the coil behind, and the tail
      var up = 13 + (q.c || 0); row(13, function (k) { var a = Math.PI * k, x = CX - 27 + Math.cos(a) * 14, y = g - Math.sin(a) * up; p.ell(x, y, 6.5, 6.5, k > 0.25 && k < 0.75 ? B : D); }); row(6, function (k) { var a = Math.PI * (0.15 + k * 0.7), x = CX - 27 + Math.cos(a) * 15, y = g - Math.sin(a) * (up + 7); p.poly([[x - 3, y + 3], [x - 1, y - 5], [x + 3, y + 3]], Au); });
      var from = [CX - 44 + (q.tail[0] > 0 ? 24 : 0), g]; row(10, function (k) { var c = curve(from, [(from[0] + tip[0]) / 2, Math.min(from[1], tip[1]) - 10], tip, k); p.ell(c[0], c[1], 5.5 - k * 3, 5.5 - k * 3, B); });
      p.poly([[tip[0] - 2, tip[1] + 2], [tip[0] + (tip[0] > CX ? 9 : -9), tip[1] - 9], [tip[0] + (tip[0] > CX ? 11 : -11), tip[1] + 1], [tip[0] + (tip[0] > CX ? 7 : -7), tip[1] + 7]], Au);
    });
    s.layer(function (p) {   // the neck: fins on the back, pale scales in front
      row(8, function (k) { if (k > 0.97) return; var c = curve(root, mid, [hx - 5, hy + 4], k), n = curve(root, mid, [hx - 5, hy + 4], k + 0.05), dx = n[0] - c[0], dy = n[1] - c[1], d = Math.hypot(dx, dy) || 1; p.poly([[c[0] + dy / d * 6 - dx / d * 4, c[1] - dx / d * 6 - dy / d * 4], [c[0] + dy / d * 16, c[1] - dx / d * 16 - 3], [c[0] + dy / d * 6 + dx / d * 5, c[1] - dx / d * 6 + dy / d * 5]], Au); });
      row(22, function (k) { var c = curve(root, mid, [hx - 5, hy + 4], k); p.ell(c[0], c[1], 10.5 - k * 3, 10.5 - k * 3, B); });
      row(22, function (k, i) { var c = curve(root, mid, [hx - 5, hy + 4], k), n = curve(root, mid, [hx - 5, hy + 4], k + 0.05), dx = n[0] - c[0], dy = n[1] - c[1], d = Math.hypot(dx, dy) || 1, r = 5.5 - k * 1.5; p.ell(c[0] - dy / d * r, c[1] + dx / d * r, 4.4 - k, 4.4 - k, i % 2 ? C : '#d8c98a'); if (i % 3 === 1) p.px(c[0] + dy / d * 3, c[1] - dx / d * 3, L); });
      p.ell(CX - 6, g + 2, 15, 4, '#bff2ef'); p.ell(CX - 6, g + 3, 13, 3, '#3f93b4');   // where he comes out of the water
    });
    s.layer(function (p) {
      p.poly([[hx - 8, hy - 3], [hx - 22, hy - 9], [hx - 17, hy - 1], [hx - 24, hy + 4], [hx - 15, hy + 5], [hx - 17, hy + 13], [hx - 5, hy + 8]], Au); p.line(hx - 18, hy - 6, hx - 8, hy, '#fff0b0'); p.line(hx - 19, hy + 4, hx - 8, hy + 4, '#fff0b0');   // the mane
      p.line(hx - 3, hy - 7, hx - 13, hy - 18, C, 3); p.line(hx - 9, hy - 14, hx - 8, hy - 19, C, 2); p.line(hx + 2, hy - 8, hx - 4, hy - 19, '#d8c98a', 3);   // horns
      if (q.j) { p.poly([[hx - 1, hy + 5], [hx + 17, hy + 5], [hx + 15, hy + 7 + q.j], [hx + 1, hy + 7 + q.j]], '#7a2440'); p.poly([[hx - 2, hy + 6 + q.j], [hx + 15, hy + 6 + q.j], [hx + 12, hy + 10 + q.j], [hx, hy + 10 + q.j]], D); [4, 9, 13].forEach(function (d) { p.poly([[hx + d - 1, hy + 7 + q.j], [hx + d + 1, hy + 3 + q.j], [hx + d + 2, hy + 7 + q.j]], '#ffffff'); }); }
      p.ell(hx, hy, 9.5, 8.5, B); p.poly([[hx + 2, hy - 5], [hx + 14, hy - 2], [hx + 19, hy + 1], [hx + 18, hy + 6], [hx + 2, hy + 7]], B); p.poly([[hx + 3, hy - 4], [hx + 13, hy - 1], [hx + 17, hy + 2], [hx + 5, hy + 1]], L); p.line(hx + 2, hy + 6, hx + 17, hy + 6, C, 2); p.rect(hx + 15, hy, 2, 2, D);
      if (q.j) [6, 11, 15].forEach(function (d) { p.poly([[hx + d - 1, hy + 7], [hx + d + 2, hy + 7], [hx + d + 1, hy + 11]], '#ffffff'); });
      if (q.e) p.line(hx - 1, hy - 1, hx + 5, hy - 1, D, 2); else { p.poly([[hx - 1, hy - 4], [hx + 7, hy - 2], [hx + 5, hy + 1], [hx, hy + 1]], '#fff06a'); p.rect(hx + 3, hy - 3, 2, 4, '#1a1210'); p.line(hx - 2, hy - 6, hx + 7, hy - 3, D, 2); }
      p.line(hx + 16, hy + 3, hx + 25, hy + 9, C); p.line(hx + 25, hy + 9, hx + 22, hy + 15, C); p.line(hx + 13, hy + 7, hx + 18, hy + 15, C);   // whiskers
    });
    if (q.spray) s.layer(function (p) { row(8, function (k, i) { p.ell(hx + 20 + k * 12, hy + 7 + (i % 3 - 1) * (2 + k * 3), 3 - k, 2.4 - k, i % 2 ? '#ffffff' : '#a8f0f4'); }); }, false);
    return s.c;
  }

  // ------------------------------------------------------------------ Kala Jengking. s: the sting, m: the bend of the tail, n, f: the near and the far claw [x, y, open], leg: eight lifts
  function kala(q) {
    var s = sheet(W, H), B = '#6b3a48', D = '#3b2130', L = '#a05f68', P = '#d39a90', A = '#ffab3c', b = q.b || 0, x = CX - 4 + (q.x || 0), y = G - 20 + b, root = [x - 24, y - 3], tip = [x + q.s[0], y + q.s[1]], mid = [x + q.m[0], y + q.m[1]], lift = q.leg || [0, 0, 0, 0, 0, 0, 0, 0];
    function leg(p, i, near) {   // four on each side, spread like a fan: up to the knee, then down
      var n = i % 4, out = n - 1.5, bx = x - 12 + n * 8, kx = bx + out * 7, ky = y + (near ? 1 : -2) - lift[i] * 0.8, fx = bx + out * 12 + (near ? 1 : -3), fy = G - lift[i] - (near ? 0 : 4);
      p.line(bx, y + 5, kx, ky, near ? L : D, 3); p.line(kx, ky, fx, fy, near ? B : D, 3); if (near) { p.px(kx, ky - 1, P); p.px(fx, fy, A); }
    }
    function claw(p, at, c, l, hi) {
      var cx = x + at[0], cy = y + at[1], o = at[2];
      bend(p, x + 17, y + 2, cx - 8, cy + 1, 6, 5, c); p.ell(cx, cy, 9, 7, c); p.ell(cx - 1, cy - 2.5, 6, 3, l); p.ell(cx - 2, cy - 4, 3, 1.4, hi);
      p.poly([[cx, cy - 7], [cx + 10, cy - 8 - o], [cx + 20, cy - 3 - o * 0.9], [cx + 8, cy - 1 - o * 0.3]], c); p.line(cx + 4, cy - 6, cx + 14, cy - 6 - o, l, 2);
      p.poly([[cx, cy + 7], [cx + 10, cy + 7 + o * 0.6], [cx + 19, cy + 2 + o * 0.7], [cx + 7, cy + 1]], c); p.rect(cx + 11, cy - 3 - o * 0.6, 2, 2, hi); p.rect(cx + 15, cy - 2 - o * 0.7, 2, 2, hi);
    }
    s.layer(function (p) { for (var i = 4; i < 8; i++) leg(p, i, false); });
    s.layer(function (p) { claw(p, q.f, D, B, L); });
    s.layer(function (p) {
      var last = null; row(12, function (k, i) { var c = curve(root, mid, tip, k * 0.94), r = 8 - k * 3.4; p.ell(c[0], c[1], r, r, i % 2 ? B : L); p.ell(c[0] - 1, c[1] - r * 0.4, r * 0.55, r * 0.4, i % 2 ? L : P); last = c; });
      var dx = tip[0] - last[0], dy = tip[1] - last[1], d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d; p.ell(tip[0], tip[1], 7, 7, A); p.ell(tip[0] - 1, tip[1] - 2, 3.4, 2.6, '#fff0a8');
      p.poly([[tip[0] - dy * 4 + dx * 3, tip[1] + dx * 4 + dy * 3], [tip[0] + dx * 13 + dy * 1, tip[1] + dy * 13 + 3], [tip[0] + dy * 4 + dx * 4, tip[1] - dx * 4 + dy * 4]], '#8a3a1c');
    });
    s.layer(function (p) {   // the armour: plates, one behind the other
      [[-20, 8], [-13, 9.5], [-5, 10.5], [4, 10.5]].forEach(function (o, i) { p.ell(x + o[0], y, 9, o[1], i % 2 ? B : '#7c4552'); p.ell(x + o[0], y - o[1] * 0.45, 6.5, 3, i % 2 ? L : P); p.line(x + o[0] + 7, y - o[1] + 3, x + o[0] + 7, y + o[1] - 3, D); });
      p.ell(x + 16, y + 0.5, 12, 9, B); p.ell(x + 15, y - 4, 8.5, 3.4, L); p.ell(x + 13, y - 6, 4, 1.6, P); [-20, -12, -4, 4].forEach(function (d) { p.rect(x + d, y + 1, 3, 2, A); });
      if (q.e) p.line(x + 17, y - 1, x + 25, y - 1, D, 2); else { p.ell(x + 18, y - 1.5, 3, 3, '#fff06a'); p.ell(x + 24, y - 1, 2.5, 2.5, '#fff06a'); p.rect(x + 18, y - 3, 2, 3, '#1a1210'); p.rect(x + 24, y - 2, 1, 2, '#1a1210'); }
      p.line(x + 23, y + 6, x + 29, y + 9, A, 2); p.line(x + 20, y + 7, x + 24, y + 11, A, 2);
    });
    s.layer(function (p) { for (var i = 0; i < 4; i++) leg(p, i, true); });
    s.layer(function (p) { claw(p, q.n, B, L, P); });
    return s.c;
  }

  // ------------------------------------------------------------------ the Kraken, up to its chin in a pool. a: eight arms [tip x, y, bend x, y, curl], four behind the head and
  // four in front. b: how far the head has sunk, w: how puffed up it is, x: it leans, j: the beak open, ink: how much ink flies. arm: one arm by itself, out of the ground
  var K = { deep: '#24354c', teal: '#31606b', jade: '#498c82', mint: '#81b298', pale: '#b5cf9f', cup: '#d2968a', rim: '#714b68', ink: '#181425' };
  function tentacle(p, root, a, r, far) {   // it gets thinner and ends in a curl. The cups are on the inside of the curl
    var n = 26, k, i, c, d, x, y, turn, way = a[4] < 0 ? -1 : 1, mid = [root[0] + a[2], root[1] + a[3]], tip = [root[0] + a[0], root[1] + a[1]], pts = [];
    for (i = 0; i <= n; i++) { k = i / n; c = curve(root, mid, tip, k); d = curve(root, mid, tip, k + 0.03); pts.push([c[0], c[1], Math.atan2(d[1] - c[1], d[0] - c[0]), r * (1 - k * 0.56)]); }
    c = pts[n]; x = c[0]; y = c[1]; turn = c[2];
    for (i = 1; i <= 11; i++) { turn += a[4] * (0.2 + i * 0.022); x += Math.cos(turn) * 1.9; y += Math.sin(turn) * 1.9; pts.push([x, y, turn, r * (0.44 - i * 0.026)]); }
    pts.forEach(function (o) { p.ell(o[0], o[1], o[3], o[3], far ? K.deep : K.teal); });
    pts.forEach(function (o) { var q = o[3] * 0.42; p.ell(o[0] + Math.sin(o[2]) * q * way, o[1] - Math.cos(o[2]) * q * way, o[3] * 0.46, o[3] * 0.46, far ? K.teal : K.jade); });
    pts.forEach(function (o, i) { if (i % 5 !== 2 || o[3] < 2.2) return; var q = o[3] * 0.5, u = o[0] - Math.sin(o[2]) * q * way, v = o[1] + Math.cos(o[2]) * q * way; p.ell(u, v, Math.max(1.6, o[3] * 0.42), Math.max(1.4, o[3] * 0.36), K.rim); p.ell(u, v - 0.5, Math.max(1, o[3] * 0.26), Math.max(0.9, o[3] * 0.2), far ? '#a8746f' : K.cup); });
  }
  function kraken(q) {
    var s = sheet(W, H), g = G - 5;
    if (q.arm) { s.layer(function (p) { tentacle(p, [CX, G - 1], q.a, 8.5, false); }); return s.c; }
    var b = q.b || 0, x = CX + (q.x || 0), w = 0.47 * (1 + (q.w || 0)), h = 0.5 * (1 + (q.w || 0) * 0.7), y = g + 1 + b;
    function at(list) { return list.map(function (o) { return [x + (o[0] - 85) * w, y + (o[1] - 105) * h]; }); }
    function X(v) { return x + (v - 85) * w; } function Y(v) { return y + (v - 105) * h; }
    s.layer(function (p) { p.ell(CX, g + 1, 54, 8, '#1f5f86'); p.ell(CX, g, 48, 6, '#3f93b4'); row(5, function (k) { p.line(CX - 44 + k * 78, g - 2 + (k * 8 % 3), CX - 35 + k * 78, g - 2 + (k * 8 % 3), '#bff2ef'); }); }, '#17405e');
    [[-22, 0], [22, 0], [-30, 1], [30, 1]].forEach(function (o, i) { s.layer(function (p) { tentacle(p, [CX + o[0], g + o[1]], q.a[i], 7.5, true); }); });
    s.layer(function (p, ctx) {
      p.poly(at([[10, 73], [15, 53], [30, 44], [33, 29], [54, 15], [69, 6], [88, 4], [108, 13], [126, 29], [137, 51], [155, 60], [160, 81], [150, 99], [122, 108], [46, 108], [19, 97]]), K.deep);
      p.poly(at([[15, 71], [29, 53], [37, 33], [68, 13], [88, 9], [108, 18], [126, 38], [137, 61], [151, 63], [153, 83], [133, 97], [109, 94], [55, 98], [29, 92]]), K.teal);
      p.poly(at([[35, 53], [43, 34], [70, 17], [86, 14], [109, 25], [122, 39], [122, 57], [102, 50], [84, 58], [61, 51], [44, 62]]), K.jade);
      p.poly(at([[38, 43], [54, 27], [70, 18], [88, 16], [101, 22], [78, 24], [61, 38], [53, 49]]), K.mint); p.line(X(46), Y(43), X(62), Y(31), K.pale);
      p.poly(at([[76, 21], [88, 13], [106, 21], [116, 37], [113, 49], [101, 41], [91, 46], [82, 38]]), '#35656c'); p.poly(at([[85, 29], [91, 19], [100, 23], [108, 36], [99, 33], [90, 39]]), '#73a994');
      p.line(X(24), Y(67), X(17), Y(79), K.mint); p.line(X(144), Y(67), X(151), Y(77), K.mint); [[66, 34], [119, 44], [130, 53], [52, 47]].forEach(function (o) { p.rect(X(o[0]), Y(o[1]), 2, 1, K.mint); });
      [46, 116].forEach(function (v, i) {   // the eyes from Storm Reef
        var u = Math.round(X(v)), o = Math.round(Y(68));
        if (q.e) { p.line(u - 6, o, u + 6, o + 1, K.ink, 2); p.line(u - 5, o - 2, u + 5, o - 1, K.jade); return; }
        p.ell(u, o, 9, 7, K.ink); p.ell(u, o, 7.4, 5.2, '#cd7447'); p.ell(u, o - 1, 6.4, 3.8, '#f5be63'); p.rect(u - 1, o - 5, 3, 10, K.ink); p.rect(u - 4, o - 3, 2, 1, '#fff1b2');
        p.line(u - 9, o - (i ? 5 : 8), u + 8, o - (i ? 8 : 5), K.deep, 3); p.line(u - 8, o - (i ? 7 : 10), u + 7, o - (i ? 10 : 7), K.jade);   // it frowns
        p.line(u - 5, o + 9, u + 3, o + 10, i ? '#538d87' : K.mint);
      });
      var j = q.j || 0, my = Y(91);
      p.ell(X(84), my, 10 + j * 0.3, 5 + j * 0.6, '#533950'); p.ell(X(84), my, 6.5 + j * 0.3, 2.8 + j * 0.6, K.ink); p.poly([[X(84) - 5, my - 2 - j * 0.4], [X(84) + 5, my - 2 - j * 0.4], [X(84) + 1, my + 2 - j * 0.1]], '#e9cf9a'); if (j > 2) p.poly([[X(84) - 4, my + 2 + j * 0.5], [X(84) + 4, my + 2 + j * 0.5], [X(84), my + j * 0.2]], '#c9a870');
      ctx.clearRect(0, g + 4, W, H);   // the rest of it is under water
    });
    s.layer(function (p) { p.ell(CX, g + 5, 40, 3, '#3f93b4'); p.ell(CX, g + 4, 34, 1.3, '#bff2ef'); }, false);
    [[-32, 1], [32, 1], [-14, 3], [15, 3]].forEach(function (o, i) { s.layer(function (p) { tentacle(p, [CX + o[0], g + o[1]], q.a[i + 4], i < 2 ? 6.8 : 6.2, false); }); });
    s.layer(function (p) { [[-33, 6], [33, 6], [-14, 8], [15, 8]].forEach(function (o) { p.ell(CX + o[0], g + o[1] + 1, 9, 2.4, '#3f93b4'); p.ell(CX + o[0], g + o[1], 7, 1.1, '#bff2ef'); }); }, false);   // where the front arms leave the water
    if (q.ink > 34) s.layer(function (p) { row(18, function (k, i) { var a = k * Math.PI * 1.1 - 0.16, d = q.ink * (0.8 + (i * 5 % 4) * 0.13); if (Math.abs(Math.cos(a)) > 0.62) p.ell(X(84) - Math.cos(a) * d, my0() - Math.sin(a) * d * 0.42, 5.2 - (i % 3), 4 - (i % 3) * 0.8, i % 2 ? '#2a2348' : '#17132a'); }); function my0() { return Y(80); } }, false);
    return s.c;
  }

  var F0 = [[-26, 0], [-16, 0], [8, 0], [18, 0]], NONE8 = [0, 0, 0, 0, 0, 0, 0, 0];
  // stand and walk go round. attack is the first blow, cast the second: draw back, strike, and (for a leap) land
  var POSES = {
    harimau: {
      stand: [{ f: F0, tail: [-46, -14] }, { b: 1, f: F0, h: [0, 1], tail: [-44, -22] }],
      walk: [{ f: [[-32, 0], [-8, 4], [4, 0], [26, 4]], h: [1, 0], tail: [-48, -10] }, { b: 1, f: [[-24, 4], [-16, 0], [12, 4], [18, 0]], h: [2, 1], tail: [-48, -12] }, { f: [[-10, 4], [-30, 0], [26, 4], [6, 0]], h: [1, 0], tail: [-48, -14] }, { b: 1, f: [[-16, 0], [-22, 4], [18, 0], [10, 4]], h: [2, 1], tail: [-48, -12] }],
      attack: [{ b: -1, t: 11, f: [[-24, 0], [-15, 0], [20, 22], [30, 30]], h: [-5, -4], j: 3, tail: [-44, -26] }, { b: 5, t: -4, f: [[-30, 0], [-20, 0], [24, 0], [38, 2]], h: [8, 6], j: 5, tail: [-50, -8] }],
      cast: [{ b: 10, t: -3, f: [[-28, 0], [-18, 0], [12, 0], [22, 0]], h: [2, 5], tail: [-44, 0] }, { b: -3, t: 3, f: [[-42, 4], [-34, 0], [30, 8], [40, 12]], h: [6, -1], j: 5, tail: [-52, -4] }, { b: 9, t: -6, f: [[-26, 3], [-18, 0], [20, 0], [32, 0]], h: [6, 6], j: 4, tail: [-42, -28] }],
      ko: [{ b: 15, f: [[-34, 0], [-22, 0], [16, 0], [30, 0]], h: [2, 13], e: 1, tail: [-48, 4] }]
    },
    ketam: {
      stand: [{ l: [-37, -4, 3], r: [38, -8, 5] }, { b: 1, l: [-37, -7, 5], r: [38, -5, 3] }],
      walk: [{ x: -1, l: [-37, -6, 3], r: [38, -9, 4], leg: [5, 0, 5, 0, 5, 0] }, { b: 1, l: [-38, -4, 3], r: [39, -7, 4], leg: [2, 2, 2, 2, 2, 2] }, { x: 1, l: [-37, -8, 3], r: [38, -6, 4], leg: [0, 5, 0, 5, 0, 5] }, { b: 1, l: [-38, -5, 3], r: [39, -8, 4], leg: [2, 2, 2, 2, 2, 2] }],
      attack: [{ x: -5, b: -2, l: [-36, 2, 2], r: [22, -40, 11], leg: [0, 0, 0, 3, 5, 3] }, { x: 7, b: 3, l: [-38, -2, 4], r: [46, 4, 0], leg: [4, 4, 4, 0, 0, 0] }],
      cast: [{ b: 6, l: [-27, 2, 0], r: [27, 0, 0] }, { b: 0, l: [-46, -6, 6], r: [46, -8, 7], leg: [6, 3, 6, 3, 6, 3] }],
      ko: [{ b: 9, l: [-42, 6, 2], r: [44, 5, 2], e: 1 }]
    },
    naga: {
      stand: [{ h: [15, -58], m: [-22, -40], tail: [-52, -16] }, { h: [14, -55], m: [-23, -38], tail: [-54, -20], c: 2 }],
      attack: [{ h: [-6, -64], m: [-30, -34], j: 1, tail: [-52, -24], c: 4 }, { h: [32, -38], m: [6, -58], j: 7, tail: [-50, -10], spray: 1 }],
      cast: [{ h: [6, -56], m: [-26, -36], j: 2, tail: [-50, -48], c: 6 }, { h: [4, -50], m: [-24, -40], j: 4, tail: [52, -14], c: 2 }],
      ko: [{ h: [36, -9], m: [8, -34], e: 1, tail: [-52, -4], c: -5 }]
    },
    kala: {
      stand: [{ s: [4, -44], m: [-56, -50], n: [41, 5, 3], f: [36, -9, 4], leg: NONE8 }, { b: 1, s: [6, -41], m: [-56, -48], n: [41, 3, 5], f: [36, -7, 3], leg: NONE8 }],
      walk: [{ s: [2, -43], m: [-56, -48], n: [42, 4, 3], f: [37, -8, 3], leg: [6, 0, 6, 0, 0, 6, 0, 6] }, { b: 1, s: [4, -41], m: [-56, -48], n: [41, 5, 3], f: [36, -9, 3], leg: [2, 2, 2, 2, 2, 2, 2, 2] }, { s: [6, -43], m: [-56, -49], n: [42, 3, 3], f: [37, -7, 3], leg: [0, 6, 0, 6, 6, 0, 6, 0] }, { b: 1, s: [4, -41], m: [-56, -48], n: [41, 4, 3], f: [36, -8, 3], leg: [2, 2, 2, 2, 2, 2, 2, 2] }],
      attack: [{ x: -5, b: 4, s: [-18, -50], m: [-60, -40], n: [35, 7, 5], f: [31, -6, 5], leg: NONE8 }, { x: 5, b: 2, s: [52, -4], m: [-6, -92], n: [34, 11, 6], f: [27, -13, 6], leg: [4, 2, 0, 0, 4, 2, 0, 0] }],
      cast: [{ x: -4, b: -2, s: [-2, -44], m: [-58, -48], n: [29, -9, 11], f: [22, -22, 11], leg: NONE8 }, { x: 8, b: 3, s: [-6, -42], m: [-58, -50], n: [44, 6, 0], f: [41, -5, 0], leg: [4, 0, 4, 0, 0, 4, 0, 4] }],
      ko: [{ b: 10, s: [-36, 2], m: [-52, -34], n: [44, 7, 2], f: [40, 1, 2], e: 1, leg: NONE8 }]
    }
  };
  POSES.kraken = {   // the arms: far left, far right, outer left, outer right (behind), then near left, near right, and the two in the middle
    stand: [{ a: [[-14, -62, -22, -34, -1], [16, -58, 24, -30, 1], [-23, -38, -29, -4, -1], [30, -40, 32, -6, 1], [-22, -10, -13, 4, 1], [25, -12, 13, 4, -1], [-13, -6, -9, 4, 1], [14, -5, 8, 4, -1]] },
      { b: 1, a: [[-18, -59, -24, -30, -1], [12, -62, 22, -34, 1], [-25, -34, -29, -2, -1], [28, -44, 32, -8, 1], [-24, -7, -13, 5, 1], [23, -15, 13, 3, -1], [-15, -4, -9, 5, 1], [12, -7, 8, 3, -1]] }],
    attack: [{ b: -2, j: 2, a: [[-8, -70, -24, -44, 1], [10, -70, 26, -44, -1], [-20, -58, -34, -22, 1], [26, -60, 36, -24, -1], [-22, -30, -24, -4, 1], [25, -32, 25, -4, -1], [-13, -6, -9, 4, 1], [14, -5, 8, 4, -1]] },   // up they go
      { b: 5, j: 1, a: [[-29, -2, -26, -52, 1], [30, -2, 28, -52, -1], [-25, 0, -25, -34, 1], [32, 0, 30, -34, -1], [-22, -1, -18, -18, 1], [25, -1, 19, -18, -1], [-13, -3, -9, 3, 1], [14, -3, 8, 3, -1]] }],   // and down into the ground
    cast: [{ b: -5, w: 0.13, a: [[-4, -48, -22, -30, 1], [4, -48, 24, -30, -1], [-14, -34, -26, -12, 1], [16, -36, 28, -12, -1], [-6, -18, -20, -2, 1], [8, -20, 21, -2, -1], [-10, -6, -9, 3, 1], [12, -6, 8, 3, -1]] },   // it fills up
      { b: 4, w: -0.04, j: 6, ink: 50, a: [[-28, -48, -14, -40, -1], [30, -46, 14, -40, 1], [-24, -24, -18, -20, -1], [33, -24, 20, -20, 1], [-22, -6, -13, -12, -1], [29, -6, 15, -12, 1], [-18, -2, -9, -4, -1], [20, -2, 9, -4, 1]] }],
    ko: [{ b: 15, e: 1, a: [[-27, -12, -18, -34, -1], [30, -14, 22, -32, 1], [-25, -4, -24, -16, -1], [34, -4, 24, -16, 1], [-22, 0, -13, -5, 1], [25, 0, 13, -5, -1], [-15, 0, -8, -2, 1], [16, 0, 8, -2, -1]] }]
  };
  var LOOSE = { kraken: [['kraken_arm0', { arm: 1, a: [-4, -56, -15, -30, 1] }], ['kraken_arm0m', { arm: 1, a: [2, -57, -12, -32, 1] }], ['kraken_arm1', { arm: 1, a: [8, -55, -8, -34, 1] }], ['kraken_arm2', { arm: 1, a: [22, -30, -2, -62, 1] }], ['kraken_arm3', { arm: 1, a: [26, -7, 6, -58, -1] }]] };   // pictures that belong to no body
  var DRAW = { harimau: harimau, ketam: ketam, naga: naga, kala: kala, kraken: kraken };

  // ------------------------------------------------------------------ the pictures, a few at a time
  var WIDE = 7, busy = null;
  function begin(scene, kind) {   // nothing is drawn yet: more() does that
    if (!DRAW[kind] || scene.textures.exists('moba_boss_' + kind) || busy && busy.kind === kind) return;
    if (busy) more(scene, 999);
    var list = LC.MobaMoves.frames(kind, POSES[kind]).concat(LOOSE[kind] || []), c = document.createElement('canvas'); c.width = WIDE * W; c.height = Math.ceil(list.length / WIDE) * H;
    busy = { kind: kind, list: list, n: 0, c: c, x: c.getContext('2d', { willReadFrequently: true }) };
  }
  var beat = 0;
  function more(scene, count, slowly) {   // slowly: every third time
    if (!busy || slowly && ++beat % 3) return;
    for (var q = busy; q && count > 0; count--) {
      q.x.drawImage(DRAW[q.kind](q.list[q.n][1]), q.n % WIDE * W, Math.floor(q.n / WIDE) * H); q.x.getImageData(0, 0, 1, 1); q.n++;   // (read: so that it is painted now, and not all of them at once with the last one)
      if (q.n < q.list.length) continue;
      var t = scene.textures.addCanvas('moba_boss_' + q.kind, q.c); q.list.forEach(function (f, i) { t.add(f[0], 0, i % WIDE * W, Math.floor(i / WIDE) * H, W, H); });
      busy = q = null;
    }
  }
  function ready(scene, kind) { if (!scene.textures.exists('moba_boss_' + kind)) { begin(scene, kind); more(scene, 999); } }   // at once, for someone who comes back in the middle of a match
  function* steps(scene, kind) { while (!scene.textures.exists('moba_boss_' + kind)) { begin(scene, kind); more(scene, 1); yield; } }   // v3.127: before the match, moba-early.js
  function size(kind) { return LC.MobaMoves.frames(kind, POSES[kind]).length + (LOOSE[kind] || []).length; }
  // which picture when. wait: how long this blow warns before it lands
  function frame(kind, act, t, wait, far) {
    if (act === 'walk' && POSES[kind].walk) { var n = LC.MobaMoves.turns(far / 52 * 8, 8); return kind + '_walk' + (n >> 1) + (n % 2 ? 'm' : ''); }
    if (act === 'ko') return kind + '_ko0';
    if (act === 'attack' || act === 'cast') {
      var leap = POSES[kind][act].length > 2, f = kind + '_' + act;
      if (leap) return f + (t < 0.12 ? '_in' : t < wait - 0.3 ? '0' : t < wait - 0.24 ? '0m' : t < wait - 0.03 ? '1' : t < wait + 0.22 ? '2' : '_out');
      return f + (t < 0.14 ? '_in' : t < wait - 0.12 ? '0' : t < wait - 0.05 ? '0m' : t < wait + 0.24 ? '1' : '_out');
    }
    return kind + '_stand' + ['0', '0m', '1', '0m'][LC.MobaMoves.turns(t * 4.4, 4)];
  }

  var ICONS = {
    harimau: function (p) { p.ell(5, 5, 3, 3, '#312a5e'); p.ell(17, 5, 3, 3, '#312a5e'); p.ell(11, 11, 9, 8.5, '#312a5e'); p.ell(11, 15, 5.5, 4, '#8a80c8'); [[11, 3, 11, 7], [7, 4, 8, 7], [15, 4, 14, 7], [2, 11, 5, 11], [20, 11, 17, 11], [3, 15, 5, 14], [19, 15, 17, 14]].forEach(function (o) { p.line(o[0], o[1], o[2], o[3], '#7ff0e6', 1); }); p.rect(5, 9, 4, 3, '#ffe070'); p.rect(13, 9, 4, 3, '#ffe070'); p.rect(7, 9, 1, 3, '#1f1a40'); p.rect(14, 9, 1, 3, '#1f1a40'); p.rect(10, 13, 3, 2, '#e58aa8'); p.rect(8, 17, 1, 3, '#ffffff'); p.rect(14, 17, 1, 3, '#ffffff'); },
    ketam: function (p) { [[4, 8], [8, 5], [11, 3], [14, 5], [18, 8]].forEach(function (o) { p.poly([[o[0] - 2, o[1] + 5], [o[0], o[1] - 2], [o[0] + 2, o[1] + 5]], '#ffd166'); }); p.ell(11, 13, 8.5, 5.5, '#c9432f'); p.ell(11, 11, 7, 3, '#ec7a4c'); p.ell(3, 7, 2.6, 3.6, '#c9432f'); p.ell(19, 7, 2.6, 3.6, '#c9432f'); p.clear(3, 2, 1, 4); p.clear(18, 2, 1, 4); p.rect(7, 10, 3, 4, '#fff6e0'); p.rect(12, 10, 3, 4, '#fff6e0'); p.rect(8, 11, 2, 3, '#2a1a22'); p.rect(13, 11, 2, 3, '#2a1a22'); [4, 8, 13, 17].forEach(function (x) { p.line(x, 17, x + (x < 11 ? -2 : 2), 20, '#8a2723', 2); }); },
    naga: function (p) { p.poly([[8, 8], [1, 3], [3, 9], [0, 13], [5, 14], [3, 20], [10, 16]], '#ffc94a'); p.line(9, 6, 5, 1, '#f0e6b4', 2); p.line(12, 6, 10, 1, '#f0e6b4', 2); p.ell(10, 10, 6, 5.5, '#2f8f86'); p.poly([[11, 6], [18, 9], [21, 12], [20, 15], [10, 15]], '#2f8f86'); p.line(12, 8, 18, 11, '#6fd0b0', 2); p.line(11, 15, 20, 15, '#f0e6b4', 2); p.rect(10, 8, 4, 3, '#fff06a'); p.rect(12, 8, 1, 3, '#1a1210'); p.poly([[14, 16], [16, 16], [15, 19]], '#ffffff'); p.poly([[18, 16], [20, 16], [19, 19]], '#ffffff'); },
    kala: function (p) { [[4, 13], [3, 9], [4, 5], [8, 3]].forEach(function (o, i) { p.ell(o[0], o[1], 3 - i * 0.3, 3 - i * 0.3, i % 2 ? '#7a5580' : '#4a3350'); }); p.ell(12, 4, 3, 2.6, '#ffab3c'); p.poly([[13, 3], [18, 6], [13, 7]], '#8a3a1c'); p.ell(9, 15, 7, 4, '#4a3350'); p.ell(8, 13, 5, 2, '#7a5580'); p.ell(17, 14, 3.5, 3, '#4a3350'); p.poly([[17, 11], [21, 9], [21, 13], [18, 14]], '#7a5580'); p.rect(12, 13, 2, 2, '#fff06a'); [4, 8, 12].forEach(function (x) { p.line(x, 18, x - 1, 21, '#7a5580', 1); }); }
  };
  // The Iron Panglima carries the existing besi shield. The other trial bosses have their own map symbols.
  ICONS.weaver = function (p) {
    p.poly([[11, 1], [20, 11], [11, 21], [2, 11]], '#693394');
    p.poly([[11, 4], [17, 11], [11, 18], [5, 11]], '#ce9dff');
    p.poly([[11, 6], [14, 11], [11, 16], [8, 11]], '#542663');
    p.rect(10, 9, 2, 4, '#fff0ad'); p.rect(1, 3, 3, 3, '#fff0ad'); p.rect(18, 16, 3, 3, '#fff0ad');
  };
  ICONS.puaka = function (p) {
    p.poly([[2, 4], [8, 8], [11, 1], [15, 8], [20, 3], [18, 16], [11, 21], [4, 16]], '#ed7843');
    p.ell(11, 13, 7, 6, '#68295e');
    p.line(5, 10, 9, 12, '#ffe67e', 2); p.line(13, 12, 17, 10, '#ffe67e', 2);
    p.rect(9, 15, 4, 2, '#ff786b');
  };
  ICONS.kraken = function (p) { [[4, 17, 1, 10, 3, 6], [18, 17, 21, 10, 19, 6], [6, 18, 2, 20, 1, 17], [16, 18, 20, 20, 21, 17], [9, 18, 8, 21, 6, 20], [13, 18, 14, 21, 16, 20]].forEach(function (o, i) { p.line(o[0], o[1], o[2], o[3], i < 2 ? K.teal : K.jade, 2); p.line(o[2], o[3], o[4], o[5], i < 2 ? K.teal : K.jade, 2); }); p.ell(11, 8, 7, 6.5, K.teal); p.ell(11, 13, 7.5, 5, K.teal); p.ell(10, 6, 5, 4, K.jade); p.ell(8, 5, 2.4, 2, K.mint); [7, 15].forEach(function (x) { p.ell(x, 12, 3, 2.6, K.ink); p.ell(x, 12, 2.2, 1.8, '#f5be63'); p.rect(x, 10, 1, 4, K.ink); }); p.ell(11, 16.5, 2.4, 1.4, '#533950'); p.px(11, 16, '#e9cf9a'); };
  LC.MobaArt.add({ poses: {}, draw: null, portrait: null, props: {}, icons: ICONS, height: {} });
  LC.MobaBossArt = { painted: Object.keys(DRAW), steps: steps, size: size, begin: begin, more: more, ready: ready, frame: frame, poses: POSES, w: W, h: H, foot: FLOOR / H, middle: CX / W };
})(window.LC);
