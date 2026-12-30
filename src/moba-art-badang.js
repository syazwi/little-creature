/* Lima Pendekar: Badang, the strongman of the river. He faces where he goes: his chest is half turned to us, the near arm hangs
 * on the near side, the knees bend forward and the toes point the way. All shoulders and forearms, in an open vest, a short
 * samping of green and gold over dark trousers, and a red tanjak.
 * Same frame as the other heroes: 88 x 70, feet on 66. moba-moves.js works out the pictures in between. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var T = LC.MobaArt.tools, CX = T.cx, FLOOR = T.floor, joint = T.joint;
  var SKIN = '#bd7a4c', DARK = '#8a4f32', LIGHT = '#dfa06c', E = '#2a1a22', VEST = '#45324c', VEST2 = '#30233a', GOLD = '#d9a441', SHINE = '#ffe08a', G = ['#3d7a4c', '#2a5a3a', '#e2c25a'], LEGS = '#5a3f52', LEGS2 = '#3c2b3c';

  // ------------------------------------------------------------------ poses
  // y, b, l, f, n, r, nod, sit, e: as for the other heroes. t: how far the shoulders turn: the near one comes forward, the far one goes back.
  // en, er: where the near and far elbow go. roar: his mouth is open. rock: the boulder. besi: the iron in his arms, pow: 1 near fist, 2 far fist
  var WIDE = [[-9, 0], [7, 0]];
  var POSES = {
    badang: {
      stand: [{ l: 1, t: 1, f: [[-8, 0], [6, 0]], n: [-9, 9], r: [15, 0] }, { b: 1, l: 1, t: 1, f: [[-8, 0], [6, 0]], n: [-8, 8], r: [15, -1] }],
      // heavy strides: heel first, the body over it, and the arms against the legs
      walk: [{ b: 1, l: 3, f: [[-10, 2], [9, 1]], n: [-13, 8], r: [14, 5] }, { l: 4, f: [[-1, 4], [2, 0]], n: [-8, 12], r: [10, 10] }, { b: 1, l: 3, t: 3, f: [[9, 1], [-10, 2]], n: [7, 7], r: [-2, 11] }, { l: 4, t: 1, f: [[2, 0], [-1, 4]], n: [-3, 12], r: [7, 11] }],
      // a straight from the back, a hook from below, and both fists together
      attack: [{ l: -4, b: 1, t: -2, f: [[-8, 0], [6, 0]], n: [-15, 1], r: [11, 2] }, { l: 6, b: 2, t: 8, f: [[-13, 0], [10, 0]], n: [18, 0], r: [-6, 8], pow: 1, roar: 1 }, { l: 3, b: 1, t: 4, f: WIDE, n: [10, 5], r: [6, 8] }],
      attackb: [{ l: 1, b: 5, t: 4, f: WIDE, n: [6, 1], r: [3, 13] }, { l: 5, t: -3, f: [[-11, 0], [8, 0]], n: [-15, 6], r: [18, -7], er: 'down', pow: 2, roar: 1 }, { l: 2, f: WIDE, n: [-9, 8], r: [12, 1] }],
      attackc: [{ y: 5, l: -3, f: [[-7, 3], [6, 6]], n: [-4, -13], r: [7, -13], en: 'back', er: 'front' }, { l: 7, b: 8, t: 3, f: [[-14, 0], [10, 0]], n: [10, 12], r: [15, 11], pow: 1, roar: 1 }, { l: 4, b: 4, t: 2, f: WIDE, n: [6, 11], r: [12, 9] }],
      // Lontar Batu: a boulder over his head, and away with it
      cast: [{ l: -3, b: 1, f: WIDE, n: [-5, -12], r: [7, -12], en: 'back', er: 'front', rock: [1, -20] }, { l: 7, b: 3, t: 5, f: [[-13, 0], [10, 0]], n: [15, 1], r: [17, -3], roar: 1 }],
      // Bahu Besi: arms crossed, then every muscle at once
      castb: [{ b: 5, f: WIDE, n: [6, 3], r: [-2, 2], en: 'down' }, { f: [[-10, 0], [9, 0]], n: [-13, -7], r: [14, -7], en: 'down', er: 'down', besi: 1, roar: 1 }],
      // Angkat Bumi: down, up like a boulder that has learned to fly, and both fists into the ground
      ult: [{ b: 8, l: 1, t: -2, f: [[-9, 0], [8, 0]], n: [-15, 7], r: [-7, 9] }, { y: 5, l: 8, t: -3, f: [[-14, 6], [1, 5]], n: [-12, -11], r: [17, -6], en: 'back', er: 'down', roar: 1 }, { b: 9, l: 7, t: 3, f: [[-14, 0], [9, 0]], n: [9, 13], r: [16, 12], pow: 1, roar: 1 }],
      hurt: [{ l: -5, f: [[-8, 0], [6, 3]], n: [-14, 3], r: [11, -4], er: 'down', e: 1 }],
      ko: [{ b: 8, l: 3, f: [[-9, 0], [5, 0]], n: [-4, 14], r: [10, 14], nod: [2, 2], e: 1 }, { b: 9, l: -3, f: [[10, 1], [15, 0]], n: [-10, 13], r: [9, 11], nod: [3, 3], sit: 1, e: 1 }]
    }
  };

  // ------------------------------------------------------------------ drawing
  function head(p, x, y, q) {   // round (x, y), the middle of the face
    p.ell(x, y + 0.5, 7, 6.5, SKIN); p.rect(x - 5, y + 2, 11, 5, SKIN); p.rect(x - 6, y + 4, 3, 3, DARK); p.rect(x - 4, y + 6, 9, 1, DARK);
    p.rect(x - 5, y, 3, 4, LIGHT); p.rect(x - 4, y + 1, 1, 2, DARK); p.rect(x - 7, y - 2, 3, 3, E);   // the ear, and hair under the cloth
    p.poly([[x - 8, y - 2], [x + 8, y - 4], [x + 7, y - 8], [x + 1, y - 9], [x - 3, y - 15], [x - 7, y - 10]], '#c93c32');   // the tanjak and its peak
    p.poly([[x - 8, y - 2], [x - 7, y - 10], [x - 4, y - 13], [x - 3, y - 4]], '#8e2430'); p.line(x - 1, y - 9, x + 5, y - 7, '#e2604e');
    p.line(x - 7, y - 3, x + 7, y - 5, '#e9c46a', 2); p.px(x + 2, y - 8, SHINE); p.px(x + 3, y - 7, SHINE); p.px(x + 4, y - 8, SHINE);
    if (q.e) { p.rect(x + 1, y + 1, 2, 1, E); p.rect(x + 5, y + 1, 2, 1, E); }
    else { p.rect(x + 1, y - 1, 2, 3, E); p.px(x + 1, y - 1, '#fff6e0'); p.rect(x + 5, y - 1, 2, 3, E); p.px(x + 5, y - 1, '#fff6e0'); }
    p.line(x, y - 2, x + 3, y - 2, E); p.line(x + 5, y - 2, x + 7, y - 3, E); p.rect(x + 7, y + 1, 1, 2, SKIN); p.px(x + 4, y + 2, DARK);
    if (q.roar) { p.rect(x + 2, y + 3, 5, 4, '#642332'); p.rect(x + 2, y + 3, 5, 1, '#fff6e0'); p.rect(x + 3, y + 6, 3, 1, '#d76558'); }
    else if (q.e) p.rect(x + 2, y + 4, 4, 1, E);
    else { p.rect(x + 2, y + 4, 5, 2, '#742e26'); p.rect(x + 2, y + 4, 5, 1, '#fff6e0'); p.px(x + 1, y + 3, E); }
  }
  function man(kind, q) {
    var s = T.sheet(T.w, T.h), b = q.b || 0, l = q.l || 0, t = q.t || 0, g = FLOOR - 1 - (q.y || 0), hip = g - 12 + Math.min(b, 7), sy = hip - 11 + Math.max(0, b - 7), x = CX + Math.round(l / 2), sx = CX + l, nod = q.nod || [0, 0];
    var n = [sx + q.n[0], sy + q.n[1]], r = [sx + q.r[0], sy + q.r[1]], near = [sx - 6 + t, sy + 2], far = [sx + 6 - t, sy + 2], i;
    function arm(p, from, to, c, hi, lo, side) {
      var e = joint(from, to, 7.4, side || 'back');
      p.ell(from[0], from[1] + 0.5, 4, 3.6, c); p.line(from[0], from[1], e[0], e[1], c, 6); p.line(e[0], e[1], to[0], to[1], c, 5); p.ell(e[0], e[1], 2.8, 2.8, c);
      p.line(from[0] - 1, from[1] - 2, from[0] + 1, from[1] - 2, hi); p.line(from[0] + (e[0] - from[0]) * 0.3 - 1, from[1] + (e[1] - from[1]) * 0.3, e[0] - 1, e[1] - 1, hi);
      var k = Math.hypot(to[0] - e[0], to[1] - e[1]) || 1, ux = (to[0] - e[0]) / k, uy = (to[1] - e[1]) / k;   // a band of rattan at the wrist, and the fist
      p.line(to[0] - ux * 4 - uy * 2.4, to[1] - uy * 4 + ux * 2.4, to[0] - ux * 4 + uy * 2.4, to[1] - uy * 4 - ux * 2.4, GOLD);
      p.rect(to[0] - 3, to[1] - 3, 7, 6, c); p.rect(to[0] - 3, to[1] - 3, 6, 1, hi); p.rect(to[0] - 3, to[1] + 2, 7, 1, lo); p.rect(to[0] + 3, to[1] - 1, 1, 3, lo);
    }
    function leg(p, from, f, skin, cloth, hi) {
      var foot = [CX + f[0], g - f[1]], back = f[1] > 0 && f[0] < -4, front = f[1] > 0 && f[1] < 3 && f[0] > 4, a = [from, hip + 1], e = [foot[0] - (back ? 1 : 0), foot[1] - (back ? 3 : 2)], k = joint(a, e, 5.9, 'front');
      k[1] = Math.min(k[1], g - 3);
      p.line(k[0], k[1], e[0], e[1], skin, 4); p.line(a[0], a[1], k[0], k[1], cloth, 6); p.ell(k[0], k[1], 2.6, 2.4, cloth); p.px(k[0] + 1, k[1] - 1, hi);
      if (back) p.poly([[foot[0] - 3, foot[1] - 4], [foot[0], foot[1] - 4], [foot[0] + 5, foot[1] - 1], [foot[0] + 5, foot[1] + 1], [foot[0] + 1, foot[1] + 1]], skin);   // up on the toes
      else if (front) p.poly([[foot[0] - 2, foot[1] + 1], [foot[0] - 2, foot[1] - 2], [foot[0] + 4, foot[1] - 3], [foot[0] + 6, foot[1] - 1]], skin);   // heel first
      else p.poly([[foot[0] - 2, foot[1] + 1], [foot[0] - 2, foot[1] - 1], [foot[0] + 3, foot[1] - 1], [foot[0] + 6, foot[1]], [foot[0] + 6, foot[1] + 1]], skin);
    }
    s.layer(function (p) { arm(p, far, r, DARK, '#a4623e', '#6e3d28', q.er); });   // 1: the far arm, in the shade
    s.layer(function (p) { leg(p, x + 2, q.f[0], DARK, LEGS2, LEGS); });
    s.layer(function (p) { leg(p, x - 2, q.f[1], SKIN, LEGS, '#7a5a70'); });
    s.layer(function (p) {   // 2: the body, wide above and narrow below
      p.rect(sx - 1, sy - 4, 7, 5, DARK);
      p.poly([[sx - 9, sy + 1], [sx - 5, sy - 2], [sx + 6, sy - 2], [sx + 10, sy + 1], [sx + 9, sy + 6], [x + 7, hip], [x - 6, hip], [sx - 8, sy + 6]], SKIN);
      p.rect(sx - 2, sy, 5, 2, LIGHT); p.rect(sx + 5, sy, 3, 2, LIGHT); p.line(sx - 3, sy + 5, sx + 2, sy + 5, DARK); p.line(sx + 5, sy + 5, sx + 8, sy + 4, DARK); p.line(sx + 4, sy, sx + 3, sy + 4, DARK);   // the chest looks to the right
      for (i = 0; i < 2; i++) { p.rect(x + 1, sy + 7 + i * 2, 2, 1, DARK); p.rect(x + 5, sy + 7 + i * 2, 1, 1, DARK); }
      p.poly([[sx - 10, sy], [sx - 5, sy - 3], [sx - 2, sy - 2], [sx - 4, sy + 5], [x - 2, hip], [x - 7, hip], [sx - 9, sy + 6]], VEST); p.line(sx - 3, sy - 2, sx - 4, sy + 5, GOLD); p.line(sx - 4, sy + 5, x - 2, hip - 2, GOLD); p.line(sx - 8, sy + 3, x - 6, hip - 3, VEST2, 2);
      p.poly([[sx + 7, sy - 2], [sx + 10, sy], [sx + 9, sy + 6], [x + 7, hip], [x + 6, hip - 1], [sx + 7, sy + 5]], VEST2);
      var lap = q.sit ? 7 : 0;
      p.poly([[x - 7, hip - 1], [x + 7, hip - 1], [x + 8 + lap, hip + 4 - lap / 7], [x + 5 + lap, hip + 5 - lap / 3], [x - 1, hip + 4], [x - 8, hip + 5]], G[0]);
      for (i = -6; i < 8 + lap; i += 4) { p.line(x + i, hip + 1, x + i + 1, hip + 3, G[2]); } p.line(x - 7, hip + 4, x - 1, hip + 3, G[1]); p.line(x + 3, hip + 1, x + 2, hip + 5, G[1]);
      for (i = -5; i <= 5; i += 5) {
        p.px(x + i, hip, GOLD); p.px(x + i - 1, hip + 1, GOLD);
        p.px(x + i + 1, hip + 1, GOLD); p.px(x + i, hip + 2, GOLD);
      }
      p.rect(x - 7, hip - 2, 14, 2, GOLD); p.rect(x + 2, hip - 2, 3, 3, SHINE); p.px(x + 3, hip - 1, '#a5681f');
    });
    s.layer(function (p) { head(p, sx + 2 + nod[0], sy - 8 + nod[1], q); });   // 3
    if (q.rock) s.layer(function (p) { var u = sx + q.rock[0], v = sy + q.rock[1]; p.ell(u, v, 11, 7.5, '#8d8a94'); p.ell(u - 3, v - 3, 6, 3, '#b9b5bf'); p.poly([[u + 2, v + 2], [u + 9, v], [u + 7, v + 5], [u, v + 6]], '#686474'); p.line(u - 6, v + 2, u - 2, v, '#686474'); p.px(u - 5, v - 5, '#dcd8e0'); });
    s.layer(function (p) { arm(p, near, n, SKIN, LIGHT, DARK, q.en); });   // 4: the near arm
    s.layer(function (p) {   // 5: a little air
      var at = q.pow === 2 ? r : n;
      if (q.pow) [[6, -6, 2], [8, -1, 3], [6, 5, 2]].forEach(function (u) { p.rect(at[0] + u[0], at[1] + u[1], u[2], 1, '#fff3c0'); p.px(at[0] + u[0] + u[2], at[1] + u[1], '#ffd166'); });
      if (q.besi) [n, r].forEach(function (h, j) { var w = j ? 1 : -1; p.rect(h[0] + w * 6, h[1] - 3, 1, 5, '#ffffff'); p.rect(h[0] + w * 6 - 2, h[1] - 1, 5, 1, '#ffffff'); p.px(h[0] - w * 2, h[1] - 7, '#dfe9ff'); });
    }, false);
    return s.c;
  }
  function face() { var f = T.sheet(24, 24); f.layer(function (p) { head(p, 11, 15, {}); }); return f.c; }

  LC.MobaArt.add({ poses: POSES, draw: man, portrait: face, props: {}, icons: {}, height: { badang: 38 } });
})(window.LC);
