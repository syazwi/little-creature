/* Lima Pendekar: the laskar, painted like the heroes: the same body, face and outline (LC.MobaCast.human), the clothes of the
 * story's people (story-folk.js) and the weapons and poses of "My Hero" (moba-art-wira.js), at two thirds of a hero's size.
 *   spear: in front, with a lance.  pipe: a blowpipe.  panah: the archer, who reaches furthest.  tank: Laskar Perkasa, as big as a hero.
 * River: teal cloth and pointed hats. Rimba: red cloth, leaves and feathers. Everyone carries the lantern of their side on the back.
 * Frames: laskar<team>_<kind>_<stand 0-1, walk 0-3, attack 0-2>, and the arrows laskar_panah<team>. paint() stops after every picture. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var A = LC.MobaArt, P = A.pen, K = LC.MobaCast, W = P.W, H = P.H, SIZE = 0.64, ST = [[-4, 0], [4, 0]], W1 = [[-8, 0], [6, 0]];
  var GLOW = ['#79e6da', '#ff9276'], DEEP = ['#2f8f8a', '#b8503e'], CLOTH = ['#2f7f86', '#a8443a'], DARK = ['#1f5a66', '#74302e'], WEAPON = { spear: 'tombak', pipe: 'sumpit', panah: 'panah' };

  function lantern(team, x, y) {   // on a pole over the shoulder, so that you see from afar whose they are
    return function (p, o) {
      var bx = o.sx + x, by = o.sy + y, sway = Math.round((o.q.hs || 0) * 0.6);
      p.line(o.sx - 3, o.sy + 6, bx + 3, by - 3, '#7a5338', 2); p.line(bx + 3, by - 3, bx - 3, by - 3, '#7a5338', 2); bx -= 3 + sway;
      p.rect(bx - 4, by, 9, 11, DEEP[team]); p.rect(bx - 3, by + 2, 7, 7, GLOW[team]); p.rect(bx - 1, by + 3, 4, 5, '#fffbe0'); p.rect(bx - 2, by - 2, 5, 2, DEEP[team]);
    };
  }
  function quiver(team) {   // arrows behind the shoulder, and the lantern lower down
    var lamp = lantern(team, -13, 6);
    return function (p, o) {
      lamp(p, o); var x = o.sx - 5, y = o.sy;
      p.poly([[x - 6, y - 3], [x - 1, y - 6], [x + 4, y + 7], [x - 1, y + 9]], '#7a4a2c'); p.line(x - 5, y - 3, x - 1, y - 5, '#c98f4e', 2);
      [[-8, -10], [-5, -12], [-2, -11]].forEach(function (u) { p.line(x - 3, y - 4, x + u[0], y + u[1], '#e8d3a0'); p.rect(x + u[0] - 1, y + u[1] - 2, 3, 3, GLOW[team]); });
    };
  }
  function leaf(p, x, y) { p.poly([[x - 4, y - 9], [x - 3, y - 17], [x + 1, y - 21], [x + 3, y - 16], [x + 2, y - 9]], '#5fa04a'); p.line(x, y - 19, x - 1, y - 10, '#a8d060'); p.line(x + 2, y - 15, x + 1, y - 10, '#3c7a38'); }
  function feather(p, x, y) { [[-7, -20, '#f4f0e6'], [-2, -22, '#f4f0e6']].forEach(function (u) { p.line(x - 4, y - 8, x + u[0], y + u[1], u[2], 3); p.line(x - 4, y - 8, x + u[0], y + u[1] + 5, '#2a2a34', 3); p.line(x - 4, y - 9, x + u[0], y + u[1], '#8a7a6a'); }); }

  // who they are, for the river and for the forest. top: what goes over the hat
  var LOOKS = {
    spear: [{ skin: '#c08a5e', hair: '#2a1e1a', style: 'short', hat: 'terendak', shirt: CLOTH[0], shirt2: DARK[0], bottom: '#40606a', belt: GLOW[0], long: true },
      { skin: '#a8703e', hair: '#241812', style: 'short', hat: 'semutar', hatColor: '#c8503e', shirt: '#8a5a3a', shirt2: '#5f3c28', bottom: '#5a4034', belt: GLOW[1], bare: true, top: leaf }],
    pipe: [{ skin: '#d09a6a', hair: '#2e2230', style: 'spiky', hat: 'headband', hatColor: GLOW[0], shirt: '#ece4d0', shirt2: '#c4b898', bottom: CLOTH[0], bottom2: DARK[0], sash: DEEP[0] },
      { skin: '#b87a4a', hair: '#1f1610', style: 'bowl', hat: 'headband', hatColor: GLOW[1], shirt: '#a88a5a', shirt2: '#7a6038', bottom: CLOTH[1], bottom2: DARK[1], sash: '#5f7f3a', bare: true, top: feather }],
    panah: [{ skin: '#c8905e', hair: '#241a22', style: 'short', hat: 'tanjak', hatColor: CLOTH[0], shirt: '#243f5a', shirt2: '#182c42', bottom: '#5a6a7a', samping: DEEP[0], belt: GLOW[0], long: true },
      { skin: '#a86c40', hair: '#241812', style: 'short', hat: 'hood', hatColor: '#b04a38', shirt: '#6f4a30', shirt2: '#4d3222', bottom: '#4a5a34', samping: '#5f7f3a', belt: GLOW[1], long: true, top: leaf }]
  };
  var CAST = {};
  function soldier(kind, team) {
    var key = kind + team, L, C, hat; if (CAST[key]) return CAST[key];
    L = Object.assign({ stern: 1, noBlush: true }, LOOKS[kind][team], { back: kind === 'panah' ? quiver(team) : lantern(team, -10, -9) });
    C = LC.StoryFolk.dress(L); C.gear = kind === 'panah' ? function (p, n, d, q, r) { P.GEAR.panah(p, r, d, q, n); } : P.GEAR[WEAPON[kind]]; hat = C.hat;   // the bow is in the far hand
    if (L.top) C.hat = function (p, x, y, q) { L.top(p, x, y); if (hat) hat(p, x, y, q); };
    return CAST[key] = { draw: K.human(C), L: L };
  }
  function picture(kind, team, pose) {
    var who = soldier(kind, team), s = who.draw(pose), big = document.createElement('canvas'); big.width = W; big.height = H; s.put(big.getContext('2d', { willReadFrequently: true }), 0, 0);
    return LC.StoryFolk.small(big, SIZE, s.eyes, pose, who.L);
  }
  function moves(kind) {   // their own weapon's moves, without the big gestures of a hero
    var M = P.POSES[WEAPON[kind]], calm = { arc: 0, glow: 0, dash: 0 };
    function all(list) { return list.map(function (q) { return Object.assign({}, q, calm); }); }
    return { stand: all(M.stand), walk: all(M.walk), attack: all(M.attack) };
  }

  // ------------------------------------------------------------------ Laskar Perkasa: bare arms and chest, a sash and wristbands. No tanjak, so nobody takes him for Badang
  var STRONG = {
    stand: [{ f: [[-8, 0], [7, 0]], n: [-9, 12], r: [14, -1] }, { b: 1, f: [[-8, 0], [7, 0]], n: [-9, 11], r: [14, 0] }],
    walk: [{ l: 2, y: 1, f: [[-11, 1], [10, 2]], n: [-13, 9], r: [14, -1] }, { l: 2, b: 1, f: [[-3, 4], [3, 0]], n: [-9, 12], r: [14, 0], hs: 1 }, { l: 2, y: 1, f: [[10, 2], [-11, 1]], n: [-4, 13], r: [13, 1] }, { l: 2, b: 1, f: [[3, 0], [-3, 4]], n: [-8, 12], r: [14, 0], hs: 1 }],
    attack: [{ l: -4, f: [[-10, 0], [7, 0]], n: [-9, -13], r: [9, -15], m: 'fight', hs: -1 }, { b: 5, l: 6, f: [[-13, 0], [10, 0]], n: [15, 8], r: [20, 1], m: 'fight', hs: 3 }, { b: 3, l: 3, f: [[-10, 0], [8, 0]], n: [9, 11], r: [17, 2], m: 'fight', hs: 1 }]
  };
  function strongman(team) {
    if (CAST['tank' + team]) return CAST['tank' + team];
    var skin = ['#c07f50', '#a4663c'][team], dark = ['#935a38', '#7a4428'][team], light = ['#e2a878', '#c98a5a'][team], glow = GLOW[team], deep = DEEP[team];
    var C = LC.StoryFolk.dress({ skin: skin, hair: '#2a1a22', style: 'bun', hat: 'headband', hatColor: glow, stern: 1, noBlush: true, bare: true, bottom: ['#35525e', '#5f4438'][team] }, true);
    Object.assign(C, { skin: skin, dark: dark, light: light, leg: 11, torso: 13, up: 7, sh: 11, arm: 6, reach: 8.5, sleeve: [null, null], gear: null });
    C.low = function (p, o) {
      p.ell(o.r[0] + 1, o.r[1] + 0.5, 3.4, 3.2, dark); p.rect(o.r[0], o.r[1] - 2, 3, 2, skin); p.rect(o.r[0] - 2, o.r[1] + 4, 6, 2, deep);   // the far fist, held up, and its wristband
      K.wear.trousers(p, o, { a: skin, b: dark, boot: light, boot2: dark, w: 6 });
      p.poly([[o.x - 8, o.hip - 3], [o.x + 8, o.hip - 3], [o.x + 10, o.hip + 4], [o.x + 1, o.hip + 5], [o.x - 10, o.hip + 5]], C.L.bottom); p.line(o.x - 9, o.hip + 4, o.x + 9, o.hip + 4, '#241c2c'); p.line(o.x + 1, o.hip, o.x + 1, o.hip + 4, '#241c2c');
    };
    C.coat = function (p, o) {   // wide at the shoulders, narrow at the waist
      var x = o.x, s = o.sx, t = o.sy - 1, h = o.hip;
      p.poly([[s - 11, t + 2], [s - 6, t - 1], [s + 7, t - 1], [s + 10, t + 2], [s + 9, t + 7], [x + 7, h], [x - 7, h], [s - 9, t + 7]], skin); p.poly([[s - 11, t + 2], [s - 7, t], [s - 5, t + 6], [x - 4, h], [x - 7, h], [s - 9, t + 7]], dark);
      p.ell(s - 1, t + 3.4, 3.8, 2.2, light); p.rect(s + 5, t + 2, 3, 2, light); p.line(s - 4, t + 7, s + 2, t + 7, dark); p.line(s + 5, t + 7, s + 9, t + 7, dark); p.line(s + 3, t, s + 3, t + 7, dark);
      [9, 11].forEach(function (y) { p.rect(x - 1, t + y, 3, 1, dark); p.rect(x + 4, t + y, 2, 1, dark); });
      p.rect(x - 8, h - 3, 16, 3, glow); p.rect(x - 8, h - 1, 16, 1, deep); p.poly([[x - 7, h - 1], [x - 3, h - 1], [x - 5, h + 7], [x - 9, h + 6]], glow); p.line(x - 8, h + 5, x - 6, h, deep);   // the sash
      p.rect(x + 3, h - 1, 6, 7, deep); p.rect(x + 4, h, 4, 5, glow); p.rect(x + 5, h + 1, 2, 3, '#fffbe0');   // his lantern
    };
    C.front = function (p, o) {   // great round shoulders, and wristbands
      var a = [o.sx - 7, o.sy + 2], n = o.n; p.ell(a[0], a[1], 5.6, 5, skin); p.ell(a[0] - 0.6, a[1] - 1.6, 3.2, 2.2, light);
      var d = Math.hypot(n[0] - a[0], n[1] - a[1]) || 1, u = [n[0] - (n[0] - a[0]) / d * 4, n[1] - (n[1] - a[1]) / d * 4]; p.rect(u[0] - 2, u[1] - 2, 6, 3, glow); p.rect(u[0] - 2, u[1], 6, 1, deep);
    };
    return CAST['tank' + team] = K.human(C);
  }
  function strong(team, pose) {   // cut evenly round his feet
    var s = strongman(team)(pose), c = document.createElement('canvas'), w = 72, h = 58; c.width = w; c.height = h; s.put(c.getContext('2d', { willReadFrequently: true }), w / 2 - P.CX, h - 1 - P.FLOOR); return c;
  }

  // ------------------------------------------------------------------ the arrows: water for the river, fire for the forest
  function arrow(team) {
    var s = P.sheet(20, 9);
    s.layer(function (p) { p.rect(4, 4, 9, 1, '#e8d3a0'); p.poly([[1, 2], [4, 4], [1, 6]], GLOW[team]); p.poly([[12, 2], [17, 4], [12, 6]], '#eef4fa'); if (team) { p.ell(13, 4, 3, 2.4, '#ff8a3c'); p.ell(13.5, 4, 1.8, 1.4, '#ffe08a'); } });
    return s;
  }

  var KINDS = ['spear', 'pipe', 'panah'];
  LC.MobaLaskar = {
    kinds: KINDS, count: 74, picture: picture, moves: moves, strong: strong,
    paint: function* (add) {
      var team, kind, M, act, i, c;
      for (team = 0; team < 2; team++) {
        for (kind of KINDS) { M = moves(kind); for (act of ['stand', 'walk', 'attack']) for (i = 0; i < M[act].length; i++) { c = picture(kind, team, M[act][i]); add('laskar' + team + '_' + kind + '_' + act + i, c, c.height - 1); yield; } }
        for (act of ['stand', 'walk', 'attack']) for (i = 0; i < STRONG[act].length; i++) { c = strong(team, STRONG[act][i]); add('laskar' + team + '_tank_' + act + i, c, c.height - 1); yield; }
        c = document.createElement('canvas'); c.width = 20; c.height = 9; arrow(team).put(c.getContext('2d'), 0, 0); add('laskar_panah' + team, c);
      }
    }
  };
})(window.LC);
