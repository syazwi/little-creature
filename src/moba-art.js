/* Lima Pendekar: every picture of the mode, drawn in code. One atlas ('moba') holds the heroes, laskar, towers, props
 * and skill icons, so a crowded fight is drawn in few batches. The still ground is baked once into 'moba_ground'
 * (1600 x 960), and a small copy of it into 'moba_map' for the minimap. Heroes face right and are flipped for left. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, M = LC.MobaMap, OUT = '#181425';
  var HW = 88, HH = 70, CX = 44, FLOOR = 66;   // a hero's frame: the feet stand on FLOOR, in the middle

  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rng(seed) { return function () { seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // a picture made of layers, each with its own dark outline
  function sheet(w, h) {
    var c = canvas(w, h), ctx = c.getContext('2d');
    return { c: c, ctx: ctx, w: w, h: h, layer: function (fn, outline) {
      var l = canvas(w, h), lc = l.getContext('2d', { willReadFrequently: true }), p = new LC.Art.Painter(lc, w, h, 11);
      fn(p, lc);
      if (outline !== false) p.outline(outline || OUT);
      ctx.drawImage(l, 0, 0);
    } };
  }
  function bend(p, x0, y0, x1, y1, out, t, c) {   // a limb of two parts, bent sideways by `out`
    var mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1;
    mx += -dy / d * out; my += dx / d * out;
    p.line(x0, y0, mx, my, c, t); p.line(mx, my, x1, y1, c, t);
  }

  function joint(a, b, L, side) {   // the knee or the elbow: both halves are L long, and it bends to the front, back, down or up
    var dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(0.1, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0, L * L - d * d / 4)), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    var p = [mx - dy / d * h, my + dx / d * h], q = [mx + dy / d * h, my - dx / d * h], i = side === 'down' || side === 'up' ? 1 : 0, more = side === 'front' || side === 'down';
    return (p[i] > q[i]) === more ? p : q;
  }

  // ------------------------------------------------------------------ heroes
  // A pose: y lifts everyone off the ground, b bends the body down, l leans it, f: the far and near foot [x, lift],
  // r and n: the far and near hand, measured from between the shoulders. w: how the weapon is held. e: eyes shut
  // nod: how far the head hangs. sit: on the ground with the legs out, as after a knockout. Nobody lies down: a body tipped on
  // its side turns the face sideways with it
  var WALK = [{ b: 0, f: [[-7, 0], [6, 2]] }, { b: -1, f: [[-2, 2], [2, 0]] }, { b: 0, f: [[6, 2], [-7, 0]] }, { b: -1, f: [[2, 0], [-2, 2]] }];
  function walk(hands, w) { return WALK.map(function (q, i) { return { b: q.b, f: q.f, l: 1, n: hands[i][0], r: hands[i][1], w: w }; }); }
  var STAND = [[-5, 0], [4, 0]], WIDE = [[-8, 0], [7, 0]];
  var UP = [0.12, -1], OUTWARD = [0.98, -0.1];   // which way the ladle points
  var POSES = {
    lampai: {
      stand: [{ f: [[-4, 0], [4, 0]], n: [12, 5], r: [-7, 6], w: [0.35, -0.94] }, { b: 1, f: [[-4, 0], [4, 0]], n: [12, 4], r: [-8, 6], w: [0.4, -0.92] }],
      walk: walk([[[8, 6], [-7, 7]], [[9, 5], [-6, 8]], [[10, 5], [-4, 8]], [[9, 5], [-6, 8]]], UP),
      attack: [{ l: -3, f: STAND, n: [-7, -9], r: [7, 5], w: [-0.6, -0.7] }, { l: 4, b: 1, f: [[-6, 0], [6, 0]], n: [13, -2], r: [-7, 5], w: OUTWARD }, { l: 2, b: 1, f: STAND, n: [10, 8], r: [-6, 8], w: [0.75, 0.55] }],
      cast: [{ l: -3, b: 1, f: STAND, n: [-6, 2], r: [4, 4], w: 'none' }, { l: 4, b: 1, f: [[-7, 0], [6, 0]], n: [15, -3], r: [-8, 3], w: 'none', dust: 1 }],
      ult: [{ b: 3, f: STAND, n: [8, 4], r: [5, 6], w: UP }, { b: -1, y: 3, f: [[-4, 1], [4, 1]], n: [9, -14], r: [-9, -13], w: [0.35, -0.95] }, { l: 4, b: 2, f: [[-7, 0], [6, 0]], n: [14, -1], r: [10, 1], w: OUTWARD }],
      hurt: [{ l: -4, f: [[-5, 0], [5, 1]], n: [6, -5], r: [-10, -3], w: 'none', e: 1 }],
      ko: [{ b: 6, l: 2, f: [[-6, 0], [5, 0]], n: [9, 9], r: [-6, 9], w: 'none', e: 1 }, { b: 4, l: -2, f: [[7, 0], [14, 0]], n: [8, 8], r: [-8, 9], w: 'none', nod: [2, 3], sit: 1, e: 1 }]
    }
  };
  var LOOKS = {
    lampai: { skin: '#d3ab86', dark: '#a87f60', light: '#e6c5a2', arm: 3, shoulder: 4, head: [1, -9] }
  };
  // the heads, drawn round (x, y), the middle of the face
  function head(kind, p, x, y, shut) {
    var L = LOOKS[kind], E = '#2a1a22';
    function eye(ex) { if (shut) p.rect(ex - 1, y + 1, 3, 1, E); else { p.rect(ex, y - 1, 2, 3, E); p.px(ex, y - 1, '#fff6e0'); } }
    if (kind === 'lampai') {
      p.ell(x - 2, y - 1, 9, 8, '#e9e6ee'); p.ell(x - 6, y + 6, 5, 7, '#d5d0de'); p.ell(x - 3, y - 9, 4, 3.5, '#f7f4fa');      // white hair and a bun
      p.line(x - 9, y + 2, x - 10, y + 11, '#b9b2c8', 2); p.line(x - 5, y + 4, x - 6, y + 12, '#f7f4fa'); p.line(x - 5, y - 10, x - 1, y - 11, '#c9544a', 2);
      p.ell(x + 1.5, y + 1, 5.5, 5.5, L.skin); p.line(x - 4, y - 4, x + 6, y - 3, '#f7f4fa', 2);
      eye(x + 1); eye(x + 5); p.rect(x + 1, y - 3, 2, 1, '#8d859c'); p.rect(x + 5, y - 3, 2, 1, '#8d859c');
      p.rect(x + 7, y + 1, 2, 2, L.dark); p.rect(x + 2, y + 4, 4, 1, '#8a4a48'); p.px(x + 1, y + 2, L.dark); if (!shut) { p.px(x + 1, y + 3, '#8a4a48'); p.rect(x - 2, y + 2, 2, 1, '#da8661'); }
    }
  }
  function drawHero(kind, q) {
    var s = sheet(HW, HH), L = LOOKS[kind], lift = q.y || 0, b = q.b || 0, l = q.l || 0, ground = FLOOR - 1 - lift;
    var hip = ground - 6 + Math.min(b, 4), sy = hip - 9 + Math.max(0, b - 4), x = CX + Math.round(l / 2), sx = CX + l;   // the shoulders
    var n = [sx + q.n[0], sy + q.n[1]], r = [sx + q.r[0], sy + q.r[1]], nod = q.nod || [b > 5 ? 2 : 0, b > 5 ? 2 : 0], hx = sx + L.head[0] + nod[0], hy = sy + L.head[1] + nod[1] + 1;
    function hand(p, at) { p.rect(at[0] - 1, at[1] - 1, 3, 3, L.skin); }
    function ladle(p, at, dx, dy) {
      p.line(at[0] - dx * 5, at[1] - dy * 5, at[0] + dx * 11, at[1] + dy * 11, '#8a5a34', 2);
      p.ell(at[0] + dx * 13 + 1, at[1] + dy * 13, 4.5, 4, '#7d8794'); p.rect(at[0] + dx * 13 - 1, at[1] + dy * 13 + 2, 4, 1, '#d3e6ee'); p.ell(at[0] + dx * 13 + 1, at[1] + dy * 13 - 1, 3, 2, '#7bd06a');
    }
    // 1: whatever is behind: the far arm, the far leg, a weapon on the back
    s.layer(function (p) {
      if (kind === 'lampai') { p.poly([[sx - 3, sy], [sx - 1, sy + 4], [r[0] + 3, r[1] + 5], [r[0] - 4, r[1] + 3]], '#5b6f60'); hand(p, r); }
    });
    // 2: legs and body
    s.layer(function (p) {
      var f = q.f, far = [CX + f[0][0], ground - f[0][1]], near = [CX + f[1][0], ground - f[1][1]];
      if (kind === 'lampai') {
        var sway = (f[1][0] - f[0][0]) / 4, lap = q.sit ? 6 : 0;
        p.rect(far[0] - 1, ground - 1, 4, 2, '#5a4038'); p.rect(near[0] - 1, ground - 1, 4, 2, '#6f5046');
        p.poly([[x - 5, hip - 4], [x + 5 + lap, hip - 4 + lap / 3], [x + 8 + sway + lap, ground - 1], [x - 9 + sway, ground - 1]], '#59483f'); p.line(x - 2, hip, x - 4 + sway, ground - 2, '#43352f'); p.line(x + 3, hip, x + 4 + sway, ground - 2, '#74604f');
        p.poly([[sx - 5, sy - 1], [sx + 5, sy - 1], [x + 7, hip + 2], [x - 7, hip + 2]], '#7c9280'); p.line(sx - 4, sy + 1, x - 6, hip + 1, '#5b6f60', 2); p.line(sx + 1, sy, x + 2, hip + 1, '#a6b8a2');
        p.rect(x - 7, hip + 1, 14, 1, '#c9544a');
        p.rect(x - 7, hip - 2, 5, 5, '#713832'); p.rect(x - 7, hip - 2, 5, 1, '#ffd166');
        p.line(x - 6, hip - 3, x - 8, hip - 5, '#dd4537', 2); p.px(x - 8, hip - 6, '#83b750');
      }
    });
    // 3: the head
    s.layer(function (p) { head(kind, p, hx, hy, q.e); });
    // 4: the near arm, and what it holds
    s.layer(function (p) {
      if (kind === 'lampai') {
        if (Array.isArray(q.w)) {
          ladle(p, n, q.w[0], q.w[1]);
          s.c.tip = [n[0] + q.w[0] * 13 + 1 - CX, n[1] + q.w[1] * 13 - FLOOR];
        } else s.c.tip = [n[0] - CX, n[1] - FLOOR];
        var dx = n[0] - sx, dy = n[1] - sy, d = Math.hypot(dx, dy) || 1;                                                      // the wide sleeve
        p.poly([[sx, sy], [sx + 3, sy + 4], [n[0] - dy / d * 6, n[1] + Math.abs(dx) / d * 7 + 1], [n[0] + dy / d * 2, n[1] - 2]], '#8fa58f');
        p.line(n[0] - dy / d * 6, n[1] + Math.abs(dx) / d * 7, n[0], n[1], '#c9544a', 1); hand(p, n);
      }
    });
    // 5: a little air
    s.layer(function (p) {
      if (q.pow) { var at = q.pow === 2 ? r : n; p.px(at[0] + 5, at[1] - 5, '#fff3c0'); p.px(at[0] + 6, at[1] + 4, '#fff3c0'); p.px(at[0] + 7, at[1] - 1, '#ffd166'); }
      if (q.dust) for (var i = 0; i < 7; i++) p.rect(n[0] + 2 + i % 4 * 2, n[1] - 5 + i * 2, 1 + i % 2, 1 + i % 2, i % 3 ? '#e2582e' : '#ffb347');
    }, false);
    return s.c;
  }

  // ------------------------------------------------------------------ laskar: little lantern bearers, 24 x 26, feet at 24
  function drawLaskar(team, kind, act, f) {
    var s = sheet(28, 28), cx = 12, g = 25, glow = team ? '#ff9276' : '#79e6da', deep = team ? '#b8503e' : '#2f8f8a', step = act === 'walk' ? [0, 2, 0, -2][f] : 0, hit = act === 'attack' && f === 1, up = act === 'walk' && f % 2 ? 1 : 0;
    s.layer(function (p) {   // the lantern, on a pole over the shoulder
      p.line(cx - 4, g - 7 - up, cx - 8, g - 17 - up, '#7a5338'); p.rect(cx - 11, g - 17 - up, 5, 1, '#7a5338');
      p.rect(cx - 12, g - 15 - up, 4, 5, glow); p.rect(cx - 11, g - 14 - up, 2, 3, '#fffbe0'); p.rect(cx - 12, g - 16 - up, 4, 1, deep);
    });
    s.layer(function (p) {
      p.rect(cx - 3 - step, g - 3, 3, 3, '#4a342e'); p.rect(cx + 1 + step, g - 3, 3, 3, '#5f4438');
      p.rect(cx - 4, g - 10 - up, 8, 7, team ? '#6a4a3a' : '#40606a'); p.rect(cx - 4, g - 5 - up, 8, 2, deep); p.rect(cx - 1, g - 9 - up, 2, 3, glow);
    });
    s.layer(function (p) {
      var y = g - 13 - up;
      p.ell(cx + 0.5, y, 4.5, 4, '#c08a5e'); p.rect(cx + 1, y - 1, 1, 2, '#2a1a22'); p.rect(cx + 3, y - 1, 1, 2, '#2a1a22');
      if (team) { p.ell(cx, y - 3, 5, 3, '#7a4632'); p.rect(cx - 5, y - 3, 10, 2, '#d9765c'); p.poly([[cx - 2, y - 5], [cx, y - 10], [cx + 2, y - 5]], '#6ba04c'); }   // a turban with a leaf
      else { p.poly([[cx - 7, y - 1], [cx + 0.5, y - 9], [cx + 8, y - 1]], '#d9b36a'); p.line(cx - 6, y - 2, cx + 7, y - 2, '#a67c3f'); p.line(cx, y - 7, cx - 3, y - 3, '#f0d391'); }   // a pointed hat
    });
    s.layer(function (p) {
      var y = g - 8 - up, reach = hit ? 6 : act === 'attack' ? -3 : 0;
      if (kind === 'spear') { p.line(cx - 4 + reach, y + (hit ? 0 : 1), cx + 9 + reach, y - (hit ? 1 : 3), '#8a5f3c'); p.poly([[cx + 9 + reach, y - (hit ? 4 : 6)], [cx + 14 + reach, y - (hit ? 1 : 4)], [cx + 9 + reach, y + (hit ? 2 : 0)]], '#dfe3ea'); p.rect(cx + 1 + (hit ? 3 : 0), y - 1, 3, 3, '#c08a5e'); }
      else if (act === 'attack') { p.line(cx + 4, y - 4, cx + 14, y - 5, '#d6a25a', 2); p.rect(cx + 6, y - 4, 3, 3, '#c08a5e'); if (hit) p.rect(cx + 15, y - 5, 1, 1, '#fff6dd'); }
      else { p.line(cx - 2, y + 4, cx + 6, y - 8, '#d6a25a', 2); p.rect(cx + 1, y - 1, 3, 3, '#c08a5e'); }
    });
    return s.c;
  }

  // Laskar Perkasa, the strongman who leads every second wave: 48 x 44, feet on 41. Bare arms and chest, a sash and wristbands in
  // his side's colour, its lantern on his belt. He has no tanjak, so nobody takes him for Badang
  function drawTank(team, act, f) {
    var s = sheet(48, 44), cx = 22, g = 41, glow = team ? '#ff9276' : '#79e6da', deep = team ? '#b8503e' : '#2f8f8a', skin = team ? '#a8683f' : '#bd7d50', dark = team ? '#7d4629' : '#935a38', light = team ? '#cb8a5b' : '#dfa274', hair = '#2a1a22';
    var hit = act === 'attack', step = hit ? 0 : [0, 3, 0, -3][f], up = !hit && f % 2 ? 1 : 0, lean = hit ? [-2, 4, 3][f] : 1, low = hit ? [-1, 3, 2][f] : -up;
    var hip = g - 11 + low, top = hip - 14, x = cx + lean;   // top: the line of the shoulders
    var near = hit ? [[x + 8, top - 9], [x + 17, top + 11], [x + 14, top + 13]][f] : [[x + 12, top + 9], [x + 10, top + 10], [x + 8, top + 11], [x + 10, top + 10]][f];
    var far = hit ? [[x - 1, top - 10], [x + 11, top + 12], [x + 9, top + 14]][f] : [[x - 13, top + 11], [x - 12, top + 10], [x - 11, top + 9], [x - 12, top + 10]][f];
    function arm(p, sx, sy, at, c, hi, out) {   // a great shoulder, a round biceps, and a fist
      var ex = (sx + at[0]) / 2 + out, ey = (sy + at[1]) / 2 + (hit && !f ? -1 : 1);
      p.line(sx, sy, ex, ey, c, 6); p.line(ex, ey, at[0], at[1], c, 4); p.ell(sx, sy, 4.6, 4.2, c); p.ell((sx + ex) / 2 + out * 0.2, (sy + ey) / 2, 3.6, 3.4, c);
      p.rect(sx - 2, sy - 3, 3, 2, hi); p.px((sx + ex) / 2 + out * 0.3, (sy + ey) / 2 - 1, hi);
      p.rect(at[0] - 3, at[1] - 3, 7, 6, c); p.rect(at[0] - 3, at[1] - 3, 7, 1, hi); [-1, 1, 3].forEach(function (k) { p.px(at[0] + k, at[1] + 1, dark); });
      var wx = at[0] + (ex - at[0]) * 0.36, wy = at[1] + (ey - at[1]) * 0.36; p.rect(wx - 2, wy - 2, 5, 3, glow); p.rect(wx - 2, wy, 5, 1, deep);   // the wristband
    }
    s.layer(function (p) { arm(p, x - 7, top + 3, far, dark, skin, -3); });
    s.layer(function (p) {   // legs like posts, bare feet, a short wrap
      var a = hit ? -7 : -4 - step, b = hit ? 6 : 4 + step;
      p.line(x - 4, hip, cx + a, g - 3 - (step > 0 ? 1 : 0), dark, 6); p.rect(cx + a - 3, g - 3, 7, 3, dark);
      p.line(x + 3, hip, cx + b, g - 3 - (step < 0 ? 1 : 0), skin, 6); p.rect(cx + b - 3, g - 3, 8, 3, skin);
      p.poly([[x - 7, hip - 3], [x + 7, hip - 3], [x + 8, hip + 5], [x + 1, hip + 4], [x - 8, hip + 5]], team ? '#5f4438' : '#35525e'); p.line(x - 7, hip + 4, x + 7, hip + 4, '#2f2430');
    });
    s.layer(function (p) {   // the chest: wide at the shoulders, narrow at the waist
      p.poly([[x - 11, top], [x + 11, top], [x + 9, top + 7], [x + 6, hip], [x - 6, hip], [x - 9, top + 7]], skin); p.poly([[x - 11, top], [x - 7, top], [x - 4, hip], [x - 6, hip], [x - 9, top + 7]], dark);
      p.ell(x - 2.5, top + 4, 4.4, 3.2, light); p.ell(x + 5, top + 4, 4, 3.2, light); p.line(x - 6, top + 7, x, top + 7, dark); p.line(x + 2, top + 7, x + 8, top + 7, dark); p.line(x + 1, top + 1, x + 1, hip - 3, dark);
      [9, 11].forEach(function (y) { p.rect(x - 3, top + y, 3, 1, dark); p.rect(x + 3, top + y, 3, 1, dark); });
      p.rect(x - 7, hip - 3, 14, 3, glow); p.rect(x - 7, hip - 1, 14, 1, deep); p.poly([[x - 6, hip - 1], [x - 3, hip - 1], [x - 4, hip + 6], [x - 7, hip + 5]], glow);   // the sash, and its loose end
      p.rect(x + 4, hip, 4, 5, glow); p.rect(x + 5, hip + 1, 2, 3, '#fffbe0'); p.rect(x + 4, hip - 1, 4, 1, deep);   // the lantern
    });
    s.layer(function (p) {   // a small head on a thick neck
      var y = top - 5 + (hit && f ? 2 : 0), hx = x + 1 + (hit && f ? 1 : 0);
      p.rect(hx - 4, y + 2, 8, 5, dark); p.ell(hx, y, 5, 4.8, skin); p.rect(hx - 3, y + 2, 7, 3, skin); p.rect(hx - 4, y + 4, 8, 1, dark);
      p.poly([[hx - 5, y - 1], [hx - 5, y - 4], [hx - 1, y - 6], [hx + 4, y - 5], [hx + 5, y - 3], [hx, y - 3]], hair); p.ell(hx - 2, y - 7, 2.2, 2, hair);   // hair tied in a knot
      p.line(hx - 5, y - 2, hx + 5, y - 3, glow, 2); p.px(hx - 6, y - 1, deep);
      p.rect(hx + 1, y - 1, 1, 2, hair); p.rect(hx + 4, y - 1, 1, 2, hair); if (hit) p.rect(hx + 1, y + 2, 4, 2, hair); else p.rect(hx + 2, y + 2, 3, 1, dark);
    });
    s.layer(function (p) { arm(p, x + 8, top + 3, near, skin, light, 3); });
    return s.c;
  }

  // ------------------------------------------------------------------ towers: 48 x 72, standing on 66. state 0 whole, 1 cracked, 2 fallen
  // The outer ones throw stones (their arm is a picture of its own, 'arm'), the inner ones hold a crystal that burns
  function drawTower(team, tier, state) {
    var core = tier === 'core', lens = tier === 'inner', W = core ? 72 : 48, H = core ? 104 : 74, s = sheet(W, H), cx = W / 2, g = H - 8;
    var glow = team ? '#ff9276' : '#79e6da', deep = team ? '#a8443a' : '#2a7f80', wood = '#8a5f3f', dark = '#5b3c30', light = '#b98757', stone = team ? '#6f6a5c' : '#66707c';
    function mark(p, x, y, r) { if (team) { p.ell(x, y, r, r, glow); p.ell(x, y, r - 2, r - 2, deep); } else { p.poly([[x, y - r - 1], [x + r, y], [x, y + r + 1], [x - r, y]], glow); p.poly([[x, y - r + 2], [x + r - 3, y], [x, y + r - 2], [x - r + 3, y]], deep); } }
    s.layer(function (p) {   // the stone foot
      var r = core ? 26 : 15;
      p.ell(cx, g, r, core ? 8 : 6, '#4b4652'); p.rect(cx - r, g - 6, r * 2, 6, stone); p.ell(cx, g - 6, r, core ? 8 : 6, stone); p.ell(cx, g - 7, r - 3, core ? 6 : 4, team ? '#8f8973' : '#8a96a2');
      for (var i = -r + 4; i < r - 2; i += 7) p.line(cx + i, g - 1, cx + i + 1, g + 3, '#4b4652');
    });
    if (state === 2) {
      s.layer(function (p) {
        p.line(cx - 14, g - 4, cx + 8, g - 12, dark, 4); p.line(cx + 12, g - 3, cx - 4, g - 14, wood, 4); p.line(cx - 6, g - 5, cx + 2, g - (core ? 26 : 17), dark, core ? 7 : 5);
        p.rect(cx + 4, g - 6, 8, 5, '#3a2a2c'); p.ell(cx - 9, g - 3, 5, 3, stone); p.ell(cx + 13, g - 1, 4, 3, '#4b4652');
      });
      return s.c;
    }
    s.layer(function (p) {   // the posts
      if (core) {
        p.rect(cx - 8, g - 60, 16, 56, wood); p.rect(cx - 8, g - 60, 4, 56, dark); p.rect(cx + 3, g - 60, 3, 56, light);
        for (var y = g - 54; y < g - 8; y += 12) { p.rect(cx - 9, y, 18, 3, '#e0b45c'); p.rect(cx - 9, y + 2, 18, 1, '#9a6a34'); }
        [-20, 20].forEach(function (x) { p.rect(cx + x - 2, g - 34, 5, 30, dark); p.rect(cx + x + 1, g - 34, 2, 30, wood); });
        p.rect(cx - 22, g - 36, 45, 4, wood);
      } else {
        p.line(cx - 9, g - 5, cx - 6, g - 34, dark, 3); p.line(cx + 9, g - 5, cx + 6, g - 34, wood, 3); p.line(cx - 8, g - 12, cx + 7, g - 24, dark, 2); p.line(cx + 8, g - 12, cx - 7, g - 24, wood, 2);
        p.rect(cx - 12, g - 37, 24, 4, light); p.rect(cx - 12, g - 34, 24, 1, dark);
      }
    });
    if (lens) {
      s.layer(function (p) {   // a stone collar and two horns that hold the crystal
        p.rect(cx - 11, g - 40, 22, 5, stone); p.rect(cx - 11, g - 40, 22, 1, team ? '#a49d86' : '#a3afbb'); p.rect(cx - 11, g - 36, 22, 1, '#4b4652');
        [-1, 1].forEach(function (k) { p.line(cx + k * 9, g - 40, cx + k * 12, g - 50, '#c9963f', 3); p.line(cx + k * 12, g - 50, cx + k * 8, g - 59, '#e9c46a', 2); });
      });
      s.layer(function (p) {   // the crystal: cut for the river, round for the forest
        var y = g - 52, k = state ? deep : glow;
        if (team) { p.ell(cx, y, 8, 9, k); p.ell(cx, y - 1, 5.5, 6.5, state ? glow : '#fff4e4'); p.ell(cx - 2, y - 4, 2, 2, '#ffffff'); p.line(cx - 6, y + 4, cx + 6, y + 4, deep); }
        else { p.poly([[cx, y - 13], [cx + 8, y - 2], [cx + 4, y + 9], [cx - 4, y + 9], [cx - 8, y - 2]], k); p.poly([[cx, y - 10], [cx + 4, y - 2], [cx + 1, y + 7], [cx - 3, y + 6], [cx - 5, y - 2]], state ? glow : '#f2fffb'); p.line(cx + 1, y - 10, cx + 3, y + 7, deep); p.line(cx - 7, y - 2, cx + 7, y - 2, deep); }
      });
    } else s.layer(function (p) {   // the lantern: the brightest thing about it
      var y = core ? g - 72 : g - 45, w = core ? 9 : 7, h = core ? 11 : 9;
      p.rect(cx - w, y - h / 2, w * 2, h + 3, deep); p.rect(cx - w + 2, y - h / 2 + 1, w * 2 - 4, h, state ? deep : glow);
      p.rect(cx - w + 4, y - h / 2 + 2, w * 2 - 8, h - 2, state ? glow : '#fffbe4'); p.rect(cx - 1, y - h / 2, 2, h + 2, deep);
    });
    if (!lens) s.layer(function (p) {   // the roof: pointed for the river, round for the forest
      var y = core ? g - 78 : g - 51, w = core ? 24 : 16, h = core ? 16 : 12;
      if (team) { p.ell(cx, y + 1, w, h * 0.8, '#57713d'); p.rect(cx - w, y + 1, w * 2, h, '#00000000'); p.clear(0, y + 3, W, h); p.ell(cx - 3, y - 2, w * 0.6, h * 0.4, '#7d9a52'); for (var i = -w + 3; i < w; i += 5) p.rect(cx + i, y + 1, 3, 4, '#46602f'); p.rect(cx - 1, y - h, 2, 4, light); }
      else { p.poly([[cx - w - 2, y - 3], [cx - w + 3, y + 3], [cx + w - 3, y + 3], [cx + w + 2, y - 3], [cx + 5, y - h + 3], [cx, y - h - 3], [cx - 5, y - h + 3]], '#a5763f'); p.line(cx - w + 2, y + 2, cx + w - 3, y + 2, '#6e4a2c', 2); p.line(cx - 2, y - h + 4, cx - w + 6, y - 2, '#d3a25c', 2); p.line(cx + 3, y - h + 5, cx + w - 5, y - 1, '#8a5f34'); }
    });
    s.layer(function (p) { mark(p, cx, core ? g - 30 : g - 28, core ? 7 : 5); });
    if (state === 1) s.layer(function (p) { var y = g - (core ? 52 : 32); p.line(cx + 4, y, cx, y + 8, '#241820'); p.line(cx, y + 8, cx + 5, y + 14, '#241820'); p.line(cx - 6, y + 12, cx - 3, y + 20, '#241820'); p.rect(cx - (core ? 20 : 13), g - (core ? 80 : 52), 5, 4, '#241820'); }, false);
    return s.c;
  }

  // ------------------------------------------------------------------ props that stand on the ground, and flying things
  var PROPS = {
    pillar: [28, 38, function (p) { p.rect(3, 10, 22, 26, '#654e4c'); p.rect(5, 9, 17, 25, '#a78c73'); p.rect(6, 10, 4, 23, '#c3a686'); p.rect(2, 5, 24, 5, '#d1b08b'); p.rect(2, 9, 24, 1, '#8b6f5e'); p.rect(3, 31, 22, 5, '#765853'); p.rect(11, 17, 6, 6, '#8b6f5e'); p.rect(13, 19, 2, 2, '#d1b08b'); }],
    arm: [50, 16, function (p) {   // the throwing arm. It turns round (14, 8), and the cup is on the right
      p.line(8, 8, 41, 8, '#5b3c30', 4); p.line(8, 7, 41, 7, '#b98757', 2); p.rect(2, 2, 9, 12, '#66606e'); p.rect(3, 3, 7, 3, '#8f8a98'); p.rect(12, 4, 5, 8, '#e0b45c'); p.rect(13, 6, 3, 4, '#5b3c30');
      p.rect(24, 5, 2, 6, '#e8d3a0'); p.rect(33, 5, 2, 6, '#e8d3a0'); p.poly([[39, 4], [47, 2], [47, 5], [43, 7], [43, 9], [47, 11], [47, 14], [39, 12]], '#8a5f3f'); }],
    boulder: [18, 17, function (p) { p.ell(9, 8.5, 8, 7.5, '#7c7886'); p.ell(7.5, 6, 5.5, 4, '#aaa6b2'); p.ell(6, 4.5, 2.5, 1.6, '#d2ced8'); p.line(10, 9, 13, 12, '#55515e'); p.line(5, 11, 8, 13, '#55515e'); p.rect(12, 5, 2, 2, '#605c6a'); }],
    torch: [14, 34, function (p) { p.rect(6, 12, 3, 20, '#7a5338'); p.rect(4, 11, 7, 3, '#513b3a'); p.poly([[3, 11], [7, 1], [11, 11]], '#f2802f'); p.poly([[5, 11], [7, 4], [9, 11]], '#ffd977'); p.rect(4, 31, 7, 2, '#5b3c30'); }],
    banner0: [18, 40, function (p) { p.rect(1, 2, 16, 2, '#dbad73'); p.rect(8, 0, 2, 40, '#7a5338'); p.poly([[2, 4], [16, 4], [16, 25], [9, 31], [2, 25]], '#38746a'); p.poly([[9, 8], [14, 15], [9, 22], [4, 15]], '#79e6da'); p.poly([[9, 11], [12, 15], [9, 19], [6, 15]], '#38746a'); }],
    banner1: [18, 40, function (p) { p.rect(1, 2, 16, 2, '#dbad73'); p.rect(8, 0, 2, 40, '#7a5338'); p.poly([[2, 4], [16, 4], [16, 25], [9, 31], [2, 25]], '#964936'); p.ell(9, 15, 5, 5, '#ff9276'); p.ell(9, 15, 3, 3, '#964936'); }],
    rock: [18, 16, function (p) { p.ell(9, 8, 7.5, 6.5, '#8d8a94'); p.ell(7, 5.5, 4, 2.5, '#b9b5bf'); p.rect(10, 10, 4, 2, '#686474'); }],
    dart: [14, 5, function (p) { p.rect(1, 2, 9, 1, '#e8d3a0'); p.poly([[9, 0], [13, 2.5], [9, 5]], '#dfe3ea'); p.rect(1, 1, 2, 3, '#7cc05c'); }],
    spell: [12, 12, function (p) { p.ell(6, 6, 4.5, 4.5, '#6bbf5a'); p.ell(5, 5, 2.5, 2.5, '#d9ffc4'); }],
    bolt0: [12, 12, function (p) { p.ell(6, 6, 4.5, 4.5, '#3fb5ac'); p.ell(6, 6, 2.5, 2.5, '#f2fffb'); }],
    bolt1: [12, 12, function (p) { p.ell(6, 6, 4.5, 4.5, '#e0604a'); p.ell(6, 6, 2.5, 2.5, '#fff4e4'); }],
    thorns: [40, 22, function (p) { for (var i = 0; i < 9; i++) { var x = 4 + i * 4, y = 10 + (i * 7) % 9; p.poly([[x - 2, y + 2], [x, y - 7], [x + 2, y + 2]], i % 2 ? '#5fa04a' : '#3c7a38'); p.px(x, y - 6, '#e8d3a0'); } }],
    cauldron: [40, 34, function (p) { p.ell(20, 17, 16, 14, '#3b3a48'); p.rect(4, 6, 32, 6, '#55546a'); p.ell(20, 8, 15, 5, '#6bbf5a'); p.ell(17, 7, 6, 2, '#c9f5a8'); p.rect(2, 12, 4, 6, '#24232e'); p.rect(34, 12, 4, 6, '#24232e'); p.ell(13, 19, 4, 5, '#55546a'); }],
    puff: [14, 14, function (p) { p.ell(7, 7, 6, 6, '#ffffff'); }, false],
    rain: [4, 16, function (p) { p.rect(1, 0, 1, 11, '#e8d3a0'); p.poly([[0, 10], [2, 16], [4, 10]], '#ffffff'); }, false],
    arrow: [20, 16, function (p) { p.poly([[2, 5], [10, 5], [10, 1], [18, 8], [10, 15], [10, 11], [2, 11]], '#ffd166'); }],
    chain: [18, 12, function (p) { p.ell(5, 6, 4.5, 3.5, '#d9dce6'); p.ell(12, 6, 4.5, 3.5, '#a9adbf'); p.clear(4, 5, 3, 2); p.clear(11, 5, 3, 2); }]
  };

  // ------------------------------------------------------------------ icons, 22 x 22: shown at 2 or 3 times that
  var ICONS = {
    batu: function (p) { p.ell(12, 12, 7, 6.5, '#8d8a94'); p.ell(10, 9, 4, 2.5, '#c9c5cf'); p.rect(13, 15, 4, 2, '#686474'); p.line(1, 7, 4, 8, '#ffe08a'); p.line(1, 12, 3, 12, '#ffe08a'); p.line(1, 17, 4, 16, '#ffe08a'); },
    besi: function (p) { p.poly([[4, 4], [11, 2], [18, 4], [18, 12], [11, 20], [4, 12]], '#7d8fb4'); p.poly([[11, 3], [18, 5], [17, 12], [11, 19]], '#aebcd8'); p.ell(11, 9, 4, 4, '#5f7198'); p.ell(11, 9, 2.6, 2.6, '#ffd166'); [[6, 5], [15, 5], [7, 13], [14, 13]].forEach(function (q) { p.rect(q[0], q[1], 2, 2, '#ffd166'); }); },
    bumi: function (p) {   // he comes down with both fists, and the ground breaks open
      p.rect(0, 17, 22, 4, '#8a5f3f'); p.poly([[1, 18], [3, 11], [7, 13], [8, 19]], '#c79a68'); p.poly([[14, 19], [15, 13], [19, 11], [21, 18]], '#c79a68'); p.line(3, 11, 7, 13, '#f0d3a0'); p.line(15, 13, 19, 11, '#f0d3a0');
      p.poly([[8, 21], [9, 17], [11, 19], [13, 17], [14, 21]], '#2b1c18'); p.line(5, 20, 8, 18, '#2b1c18'); p.line(14, 18, 18, 20, '#2b1c18');
      p.poly([[9, 3], [12, 0], [15, 3]], '#c8342f'); p.rect(9, 3, 6, 1, '#e9c46a'); p.rect(9, 4, 5, 3, '#c98455'); p.rect(6, 7, 10, 4, '#d1905e'); p.rect(8, 11, 7, 2, '#3f9a4c'); p.rect(5, 8, 3, 6, '#e0a274'); p.rect(14, 8, 3, 6, '#b9764a'); p.rect(5, 13, 3, 3, '#e0a274'); p.rect(14, 13, 3, 3, '#b9764a');
      p.line(2, 2, 2, 7, '#ffe08a'); p.line(5, 0, 5, 4, '#ffe08a'); p.line(19, 2, 19, 7, '#ffe08a');
    },
    lada: function (p) { p.poly([[2, 5], [7, 4], [10, 9], [16, 13], [20, 19], [12, 18], [5, 13]], '#c4372a'); p.line(5, 7, 9, 12, '#f07a52', 2); p.line(9, 12, 14, 15, '#f07a52'); p.rect(1, 2, 3, 4, '#5fa04a'); p.rect(4, 3, 3, 2, '#5fa04a'); [[12, 4], [16, 7], [18, 3], [13, 8], [19, 11], [3, 17], [7, 19]].forEach(function (q) { p.rect(q[0], q[1], 2, 2, '#ffb347'); }); },
    bulatan: function (p) { p.ell(11, 12, 10, 7, '#3f8a3c'); p.ell(11, 12, 7, 4.5, '#8fe06a'); p.ell(11, 12, 4, 2.5, '#2f6a34'); p.poly([[9, 11], [11, 3], [13, 11]], '#d9ffc4'); p.poly([[4, 10], [5, 5], [7, 10]], '#b6f08e'); p.poly([[15, 10], [17, 5], [18, 10]], '#b6f08e'); },
    kawah: function (p) { p.ell(11, 13, 9, 7, '#3b3a48'); p.rect(2, 8, 18, 3, '#6a6880'); p.ell(11, 8, 8, 2.5, '#8fe06a'); p.ell(7, 4, 2, 2, '#8fe06a'); p.ell(13, 3, 2.5, 2.5, '#b6f08e'); p.ell(8, 14, 2, 3, '#6a6880'); p.rect(5, 20, 3, 1, '#f2802f'); p.rect(13, 20, 4, 1, '#f2802f'); },
    hit_badang: function (p) { p.rect(5, 6, 12, 9, '#c98455'); p.rect(5, 6, 12, 2, '#e0a274'); [8, 11, 14].forEach(function (x) { p.rect(x, 6, 1, 6, '#925636'); }); p.rect(4, 10, 4, 5, '#d1905e'); p.rect(7, 15, 9, 5, '#8e2430'); p.rect(7, 16, 9, 1, '#e9c46a'); },
    hit_lampai: function (p) { p.line(3, 19, 12, 9, '#a8743c', 2); p.ell(15, 7, 5, 4.5, '#8d97a4'); p.ell(15, 6, 3.5, 2.5, '#8fe06a'); },
    recall: function (p) { p.poly([[2, 11], [11, 3], [20, 11]], '#c98f4e'); p.line(4, 10, 11, 4, '#f0c37a'); p.rect(5, 11, 12, 8, '#8a5f3f'); p.rect(9, 13, 4, 6, '#ffd977'); p.rect(4, 19, 14, 1, '#5b3c30'); },
    cancel: function (p) { p.line(5, 5, 16, 16, '#ffffff', 3); p.line(16, 5, 5, 16, '#ffffff', 3); },
    menu: function (p) { [5, 10, 15].forEach(function (y) { p.rect(4, y, 14, 3, '#fbecc8'); }); },
    lock: function (p) { p.rect(5, 10, 12, 9, '#c9b48e'); p.rect(7, 4, 2, 7, '#c9b48e'); p.rect(13, 4, 2, 7, '#c9b48e'); p.rect(7, 4, 8, 2, '#c9b48e'); p.rect(10, 13, 2, 3, '#4a3c4a'); },
    star: function (p) { p.poly([[11, 1], [14, 8], [21, 8], [15, 13], [18, 20], [11, 16], [4, 20], [7, 13], [1, 8], [8, 8]], '#ffd166'); }
  };

  // ------------------------------------------------------------------ what the wind moves: scenes/MobaWind.js picks the frames
  // name + 'w' + how far it leans. Crowns come in two lights, like the ground they lie on: 0 near the edges of the map, 1 further in
  var CROWN = { w: 38, h: 29, pad: 3 }, DIM = [0.245, 0.07], TUFTS = 6;
  function tuft(n) {   // a little grass by the road: 4 is a few reeds, for the river side, and 5 a small fern, for the forest. Much smaller than a bush, so nobody hopes to hide in it
    var s = sheet(16, 14);
    if (n === 4) s.layer(function (p) { [[4, 5, 0], [6, 9, 1], [8, 12, 2], [10, 8, 0], [12, 10, 1]].forEach(function (b) { p.line(b[0] * 0.5 + 4, 13, b[0], 13 - b[1], ['#4f8069', '#6b9a77', '#9cc08a'][b[2]], 1); }); p.rect(8, 1, 2, 4, '#7a4f35'); p.rect(8, 1, 1, 3, '#a8744c'); p.rect(5, 13, 7, 1, '#456b56'); }, false);
    if (n === 5) s.layer(function (p) { for (var j = -3; j <= 3; j++) for (var k = 0; k < 9; k++) { var u = k / 8, x = 8 + j * u * 2.3, y = 13 - Math.sin(u * 2.2) * (11 - Math.abs(j) * 1.7); p.px(x, y, j % 2 ? '#3f7a40' : '#64a04d'); if (k > 2 && k % 2) p.px(x, y + 1, '#2d5a35'); } }, false);
    if (n > 3) return s.c;
    var T = [['#456839', '#6d984e', '#a3cb6c'], ['#3f6440', '#629055', '#92bd68'], ['#4c6f3f', '#7ba655', '#b4d67c'], ['#456839', '#6d984e', '#8ab75f']][n], blades = [[-5, 8], [5, 7], [-3, 10], [3, 11], [0, 12]];
    s.layer(function (p) { blades.slice(n % 2).forEach(function (b, i) { p.line(8 + b[0] * 0.35, 13, 8 + b[0], 13 - b[1], T[i % 3], 1); p.line(9 + b[0] * 0.35, 13, 8 + b[0], 13 - b[1] + 2, T[0], 1); }); p.rect(5, 13, 7, 1, '#3b5a34'); if (n === 3) [[3, 4], [8, 1], [11, 3]].forEach(function (f) { p.rect(f[0], f[1], 2, 2, '#ffd166'); p.px(f[0], f[1], '#fff6d8'); }); }, false);
    return s.c;
  }
  function leaning(pic, reach, pad) { var c = canvas(pic.width + pad * 2, pic.height); LC.Wind.bent(c.getContext('2d'), pic, pad, reach); return c; }
  function flying(pic, phase) {   // a banner: its cloth ripples, its bar and its foot do not
    var c = canvas(pic.width, pic.height), x = c.getContext('2d');
    for (var y = 0; y < pic.height; y++) x.drawImage(pic, 0, y, pic.width, 1, y > 4 && y < 33 ? Math.round(Math.sin(y * 0.27 - phase * Math.PI / 2) * (y - 3) / 28 * 1.7) : 0, y, pic.width, 1);
    return c;
  }
  function windy(add) {
    var i, b, k;
    crowns().forEach(function (pic, n) { DIM.forEach(function (dim, l) {
      var c = canvas(CROWN.w, CROWN.h), x = c.getContext('2d');
      x.drawImage(pic, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(52,38,86,' + dim + ')'; x.fillRect(0, 0, CROWN.w, CROWN.h);
      for (b = -2; b <= 2; b++) add('crown' + n + '_' + l + 'w' + b, leaning(c, b, CROWN.pad));
    }); });
    LC.MobaLand.bushes.forEach(function (name) { var q = PROPS[name], s = sheet(q[0], q[1]); s.layer(q[2], false); for (b = -2; b <= 2; b++) if (b) add(name + 'w' + b, leaning(s.c, b * 1.5, 3), q[1] - 2); });
    for (i = 0; i < TUFTS; i++) for (b = -3; b <= 3; b++) add('tuft' + i + 'w' + b, leaning(tuft(i), b, 3), 14);
    ['banner0', 'banner1'].forEach(function (name) { var q = PROPS[name], s = sheet(q[0], q[1]); s.layer(q[2]); for (k = 0; k < 4; k++) add(name + 'w' + k, flying(s.c, k), q[1] - 2); });
  }

  // ------------------------------------------------------------------ the atlas
  var MORE = [], HEIGHT = { lampai: 33 };   // more heroes, props and icons: see moba-art-more.js, -belalang.js, -badang.js and -tiger.js
  function more(m) { MORE.push(m); Object.assign(HEIGHT, m.height); }
  var ANCHOR = {};   // frame name: where its foot is, as a share of its size
  function faceOf(kind) { var f = sheet(24, 24); f.layer(function (p) { head(kind, p, 12, 13, false); }); return f.c; }   // one of the first heroes, only the head
  function painted(kind) { return !!LC.HeroArt && LC.HeroArt.has(kind); }   // this hero comes from a painted sheet: hero-art.js
  // Both painters stop after every picture and say how far they are (0 to 1), so that the loading screen (loading.js) can show it
  function whole(it) { while (!it.next().done); }   // all of it at once
  function ensure(scene) { whole(atlas(scene)); }
  function* atlas(scene) {
    if (scene.textures.exists('moba')) return;
    var W = 2048, H = 2496, c = canvas(W, H), ctx = c.getContext('2d'), x = 1, y = 1, row = 0, spots = [], all = 170, m, kind, q, f, team, i, tier, st, t, k, b;
    MORE.concat([{ poses: POSES }]).forEach(function (m) { Object.keys(m.poses).forEach(function (kind) { if (!painted(kind)) all += LC.MobaMoves.frames(kind, m.poses[kind]).length + 1; }); all += m.count || 0; });   // about how many pictures there will be
    function part() { return Math.min(1, spots.length / all); }
    function add(name, pic, foot) {
      if (x + pic.width + 1 > W) { x = 1; y += row + 1; row = 0; }
      ctx.drawImage(pic, x, y);
      spots.push([name, x, y, pic.width, pic.height]);
      if (foot !== undefined) ANCHOR[name] = foot / pic.height;
      if (pic.tip) LC.MobaArt.tips[name] = pic.tip;
      x += pic.width + 1; row = Math.max(row, pic.height);
    }
    for (m of MORE) {
      for (kind of Object.keys(m.poses)) {
        if (painted(kind)) continue;
        for (q of LC.MobaMoves.frames(kind, m.poses[kind])) { add(q[0], m.draw(kind, q[1]), FLOOR); yield part(); }
        add(kind + '_face', m.portrait(kind));
      }
      Object.assign(PROPS, m.props);
      Object.assign(ICONS, m.icons);
      t = m.paint && m.paint(add);   // the long ones stop after every picture too
      if (t) while (!t.next().done) yield part();
    }
    for (kind of Object.keys(POSES)) {
      if (painted(kind)) continue;
      for (q of LC.MobaMoves.frames(kind, POSES[kind])) { add(q[0], drawHero(kind, q[1]), FLOOR); yield part(); }
      add(kind + '_face', faceOf(kind));
    }
    for (team = 0; team < 2; team++) {
      for (kind of ['spear', 'pipe']) for (i = 0; i < 4; i++) { add('laskar' + team + '_' + kind + '_walk' + i, drawLaskar(team, kind, 'walk', i), 25); if (i < 2) add('laskar' + team + '_' + kind + '_attack' + i, drawLaskar(team, kind, 'attack', i), 25); yield part(); }
      for (i = 0; i < 4; i++) { add('laskar' + team + '_tank_walk' + i, drawTank(team, 'walk', i), 41); if (i < 3) add('laskar' + team + '_tank_attack' + i, drawTank(team, 'attack', i), 41); yield part(); }
      for (tier of ['outer', 'inner', 'core']) for (st = 0; st < 3; st++) { t = drawTower(team, tier, st); add('tower' + team + '_' + tier + st, t, t.height - 8); yield part(); }
    }
    for (k of Object.keys(PROPS)) { q = PROPS[k]; f = sheet(q[0], q[1]); f.layer(q[2], q[3] === false ? false : undefined); add(k, f.c, q[1] - 2); yield part(); }
    windy(add); yield part();
    for (k of Object.keys(ICONS)) { f = sheet(22, 22); f.layer(ICONS[k], '#241a2c'); add('ic_' + k, f.c); yield part(); }
    // the villagers of the lower stands, from behind: hat or hair, and shoulders, in two poses
    BACKS.forEach(function (b, i) { [0, 1].forEach(function (pose) { var s = sheet(16, 17); s.layer(function (p) { back(p, b, pose); }); add('back' + i + '_' + pose, s.c, 17); }); }); yield part();
    if (y + row > H) throw new Error('The Lima Pendekar atlas is full');
    t = scene.textures.addCanvas('moba', c);
    spots.forEach(function (s) { t.add(s[0], 0, s[1], s[2], s[3], s[4]); });
    if (LC.MobaCast) LC.MobaCast.extra(t);
    if (LC.HeroArt) LC.HeroArt.dress(t, ANCHOR, HEIGHT);
  }
  // [shirt, hair or hat, what they wear]: in the same clothes as the ones you see from the front (CROWD in story-rest.js)
  var BACKS = [['#9c584b', '#3a2a30', ''], ['#648b43', '#e2c274', 'hat'], ['#985f9b', '#e4d0b1', 'shawl'], ['#ba824e', '#4a3430', ''], ['#616f9f', '#c99a5a', 'hat'], ['#a3585d', '#e9b66b', 'shawl'], ['#548c73', '#8a4f8c', 'tanjak'], ['#4f6a9a', '#c98a9a', 'shawl'], ['#7a5a3a', '#2c2c36', 'songkok']];
  function back(p, b, pose) {
    function tone(c, k) { var n = parseInt(c.slice(1), 16), o = k < 0 ? 0 : 255, m = Math.abs(k); return 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(function (v) { return Math.round(v + (o - v) * m); }).join() + ')'; }
    var c = b[0], lo = tone(c, -0.28), hi = tone(c, 0.2), H = b[1], h0 = tone(H, -0.28), h2 = tone(H, 0.3), hair = '#3a2a30', skin = '#c08a5e';
    p.rect(5, 10, 6, 6, c); p.rect(4, 11, 8, 3, c); p.rect(5, 11, 1, 5, lo); p.rect(4, 11, 1, 3, lo); p.rect(9, 10, 2, 1, hi); p.rect(5, 15, 6, 1, '#45343e');
    if (pose) { p.line(4, 11, 2, 7, lo, 2); p.line(11, 11, 13, 7, c, 2); p.rect(1, 5, 2, 2, skin); p.rect(13, 5, 2, 2, skin); } else { p.rect(3, 12, 2, 3, lo); p.rect(11, 12, 2, 3, c); p.px(12, 14, skin); }
    if (b[2] === 'shawl') { p.ell(8, 6, 4.6, 4.8, H); p.poly([[4, 7], [12, 7], [12, 12], [8, 14], [4, 12]], H); p.line(4, 5, 4, 11, h0); p.line(5, 11, 8, 13, h0); p.line(6, 2, 9, 2, h2); p.line(10, 4, 11, 6, h2); p.line(8, 8, 8, 11, h0); return; }
    p.ell(8, 6, 4.4, 4.2, hair); p.rect(7, 10, 3, 1, '#a8744c'); p.line(5, 8, 5, 9, '#241a20'); p.line(8, 6, 8, 9, '#241a20');
    if (b[2] === 'hat') { p.poly([[1, 8], [7, 1], [9, 1], [15, 8]], H); p.poly([[1, 8], [7, 1], [7, 8]], h0); p.line(9, 2, 13, 7, h2); p.line(8, 2, 8, 7, h0); }
    else if (b[2] === 'tanjak') { p.rect(4, 3, 9, 3, H); p.poly([[4, 3], [5, 0], [9, 3]], H); p.rect(4, 5, 9, 1, h0); p.line(6, 2, 10, 3, h2); }
    else if (b[2] === 'songkok') { p.rect(4, 1, 9, 5, H); p.rect(4, 1, 2, 5, h0); p.line(6, 1, 11, 1, h2); }
    else { p.ell(8, 5.4, 4.6, 4.2, H); p.line(4, 4, 4, 8, h0); p.line(6, 2, 9, 2, h2); p.line(7, 3, 10, 3, h2); p.line(8, 5, 8, 8, h0); }
  }

  // ------------------------------------------------------------------ the ground
  function tile(size, base, spots, seed) {   // a repeating patch of ground
    var c = canvas(size, size), x = c.getContext('2d'), r = rng(seed);
    x.fillStyle = base; x.fillRect(0, 0, size, size);
    spots.forEach(function (s) { x.fillStyle = s[0]; for (var i = 0; i < s[1]; i++) x.fillRect(Math.floor(r() * size), Math.floor(r() * size), s[2] || 1, s[3] || 1); });
    return c;
  }
  function clump(r, tone) {   // one round tree crown
    var c = canvas(38, 34), x = c.getContext('2d'), p = new LC.Art.Painter(x, 38, 34, 5 + r * 13), T = tone;
    p.ell(19, 18, 17, 14.5, '#101f1b'); p.ell(19, 17, 16, 13.5, T[0]); p.ell(17, 14, 12.5, 9.5, T[1]); p.ell(14, 11, 7.5, 5, T[2]);
    for (var i = 0; i < 26; i++) { var a = i * 2.4 + r, q = 3 + (i * 5 % 11); p.rect(18 + Math.cos(a) * q * 1.2, 15 + Math.sin(a) * q * 0.9, 2, 1, i % 3 ? T[2] : T[0]); }
    p.rect(12, 9, 2, 1, T[3]); p.rect(16, 8, 2, 1, T[3]); p.rect(10, 12, 2, 1, T[3]);
    return c;
  }
  function polyline(x, pts, width, style) {
    x.lineWidth = width; x.strokeStyle = style; x.lineJoin = 'round'; x.lineCap = 'round';
    x.beginPath(); pts.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.stroke();
  }
  function light(x, cx, cy, r, color, a) {
    var g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, 'rgba(' + color + ',' + a + ')'); g.addColorStop(1, 'rgba(' + color + ',0)');
    x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  function rounded(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function ellipse(x, cx, cy, rx, ry) { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); }

  // where torches and banners stand round the court: its four gates and four doors
  var TORCHES = [[668, 418], [668, 552], [932, 418], [932, 552], [726, 250], [874, 250], [726, 722], [874, 722]];
  var BANNERS = [[662, 262, 0], [662, 384, 0], [662, 592, 0], [662, 708, 0], [938, 262, 1], [938, 384, 1], [938, 592, 1], [938, 708, 1]];

  function* ground(scene) {
    if (scene.textures.exists('moba_ground')) return;
    var c = canvas(M.w, M.h), x = c.getContext('2d'), r = rng(20), C = M.court, i;
    var clay = tile(96, '#d8ad70', [['#c89c60', 300], ['#e9c388', 260], ['#bd8f56', 40, 3, 1]], 5), land = LC.MobaLand;   // the two worlds: moba-art-land.js
    land.floor(x, r); yield 0.3;
    // the two bases
    [0, 1].forEach(function (t) {
      var bx = t ? M.w - 128 : 128, fx = t ? M.w - 40 : 40, glow = t ? '255,146,118' : '121,230,218';
      x.strokeStyle = t ? '#b8695a' : '#4d9a96'; x.lineWidth = 3; ellipse(x, bx, 480, 50, 40); x.stroke(); x.lineWidth = 1; ellipse(x, bx, 480, 44, 35); x.stroke();
      x.fillStyle = '#5a5564'; ellipse(x, fx, 480, 26, 22); x.fill(); x.fillStyle = '#8c8a98'; ellipse(x, fx, 479, 23, 19); x.fill(); x.fillStyle = t ? '#ffb59c' : '#9bf0e6'; ellipse(x, fx, 479, 17, 14); x.fill(); x.fillStyle = '#fffbe8'; ellipse(x, fx, 479, 9, 7); x.fill();
      light(x, fx, 480, 70, glow, 0.28); light(x, bx, 480, 90, glow, 0.16);
    });
    // clearings where the camps will be
    M.camps.forEach(function (k) { x.fillStyle = 'rgba(150,122,76,0.4)'; ellipse(x, k.x, k.y + 4, 34, 22); x.fill(); x.fillStyle = 'rgba(176,146,92,0.35)'; ellipse(x, k.x, k.y + 4, 24, 15); x.fill(); });
    land.grow(x, r); yield 0.6;
    land.thicket(x);
    court(x, x.createPattern(clay, 'repeat'), r); yield 0.75;
    land.edges(x, r);
    landmarks(x); yield 0.9;
    // evening light: cool at the edges, warm round the fires
    var g = x.createLinearGradient(0, 0, 0, M.h); g.addColorStop(0, 'rgba(52,38,86,0.30)'); g.addColorStop(0.3, 'rgba(52,38,86,0.05)'); g.addColorStop(0.7, 'rgba(52,38,86,0.05)'); g.addColorStop(1, 'rgba(52,38,86,0.30)');
    x.fillStyle = g; x.fillRect(0, 0, M.w, M.h);
    TORCHES.forEach(function (q) { light(x, q[0], q[1] - 12, 58, '255,190,96', 0.34); });
    [0, 1].forEach(function (t) { M.towerSpots(t).forEach(function (q) { light(x, q.x, q.y, 74, t ? '255,160,120' : '130,235,220', 0.2); x.fillStyle = 'rgba(40,30,40,0.35)'; ellipse(x, q.x + 2, q.y + 5, D.towers[q.tier].r + 8, D.towers[q.tier].r * 0.7 + 3); x.fill(); }); });
    scene.textures.addCanvas('moba_ground', c);
    // the minimap: the same ground, with the walls darker and the lanes lighter so it reads when small
    var m = canvas(224, 134), y = m.getContext('2d'), k = 224 / M.w, kc = 134 / M.h;
    y.scale(k, kc); land.chart(y, polyline);
    y.fillStyle = '#d8ad70'; y.fillRect(C.x, C.y, C.w, C.h); y.strokeStyle = '#8a5f3f'; y.lineWidth = 9; y.strokeRect(C.x, C.y, C.w, C.h);
    y.strokeStyle = '#b07c48'; y.lineWidth = 9; C.rings.forEach(function (q) { ellipse(y, q.x, q.y, 44, 44); y.stroke(); });
    y.fillStyle = '#6a463a'; M.stands.forEach(function (w) { y.fillRect(w[0], w[1], w[2], w[3]); });
    scene.textures.addCanvas('moba_map', m).setFilter(Phaser.Textures.FilterMode.LINEAR);
  }
  function onRoad(px, py, room) { for (var l = 0; l < 3; l++) if (M.along(l, px, py).off < 29 + room) return true; return M.inRect([M.court.x - 34, M.court.y - 34, M.court.w + 68, M.court.h + 68], px, py) || Math.hypot(px < 800 ? px - 128 : px - 1472, py - 480) < 78 + room || px < 74 && Math.abs(py - 480) < 40 || px > 1526 && Math.abs(py - 480) < 40; }
  function court(x, clay, r) {
    var C = M.court, i, k;
    x.fillStyle = '#765242'; rounded(x, C.x - 7, C.y - 7, C.w + 14, C.h + 14, 10); x.fill();
    x.fillStyle = '#bf8d57'; rounded(x, C.x - 3, C.y - 3, C.w + 6, C.h + 6, 8); x.fill();
    x.fillStyle = clay; rounded(x, C.x, C.y, C.w, C.h, 6); x.fill();
    // clay runs out through the gates and doors
    [[C.x - 30, 418, 40, 124], [C.x + C.w - 10, 418, 40, 124], [730, C.y - 40, 140, 50], [730, C.y + C.h - 10, 140, 50], [C.x - 30, 298, 40, 60], [C.x + C.w - 10, 298, 40, 60], [C.x - 30, 602, 40, 60], [C.x + C.w - 10, 602, 40, 60]].forEach(function (q) { x.fillStyle = clay; rounded(x, q[0], q[1], q[2], q[3], 8); x.fill(); });
    x.strokeStyle = 'rgba(242,197,128,0.9)'; x.lineWidth = 1; rounded(x, C.x + 5, C.y + 5, C.w - 10, C.h - 10, 5); x.stroke();
    // woven bamboo along the sides
    function weave(a, b, len, down) { for (var s = 0; s < len; s += 12) { var u = down ? a : a + s, v = down ? b + s : b; x.fillStyle = '#c19156'; x.fillRect(u, v, down ? 4 : 10, down ? 10 : 4); x.fillStyle = '#725341'; x.fillRect(down ? u + 1 : u + 4, down ? v + 4 : v + 1, down ? 2 : 3, down ? 3 : 2); x.fillStyle = '#e6c583'; x.fillRect(u, v, 2, 2); } }
    [[C.x - 1, 250, 46], [C.x - 1, 362, 54], [C.x - 1, 546, 54], [C.x - 1, 666, 46], [C.x + C.w - 3, 250, 46], [C.x + C.w - 3, 362, 54], [C.x + C.w - 3, 546, 54], [C.x + C.w - 3, 666, 46]].forEach(function (q) { weave(q[0], q[1], q[2], true); });
    [[674, C.y - 1], [874, C.y - 1], [674, C.y + C.h - 3], [874, C.y + C.h - 3]].forEach(function (q) { weave(q[0], q[1], 52, false); });
    // the rings: the duel's circles and diamond
    C.rings.forEach(function (q, n) {
      var big = n === 1;
      x.strokeStyle = '#b07c48'; x.lineWidth = 3; ellipse(x, q.x, q.y, C.r, C.r * 0.84); x.stroke(); x.strokeStyle = '#efc88a'; x.lineWidth = 1.5; ellipse(x, q.x, q.y, C.r - 8, (C.r - 8) * 0.84); x.stroke();
      x.fillStyle = big ? 'rgba(170,112,70,0.75)' : 'rgba(176,124,72,0.35)';
      x.beginPath(); if (big) { x.moveTo(q.x, q.y - 26); x.lineTo(q.x + 22, q.y); x.lineTo(q.x, q.y + 26); x.lineTo(q.x - 22, q.y); } else x.ellipse(q.x, q.y, 14, 12, 0, 0, Math.PI * 2); x.fill();
      if (big) { x.strokeStyle = '#efc88a'; x.lineWidth = 1; x.beginPath(); x.moveTo(q.x, q.y - 18); x.lineTo(q.x + 15, q.y); x.lineTo(q.x, q.y + 18); x.lineTo(q.x - 15, q.y); x.closePath(); x.stroke(); }
      for (k = 0; k < 8; k++) { var a = k * Math.PI / 4; x.fillStyle = k % 2 ? '#9e6b40' : '#f2d197'; x.fillRect(Math.round(q.x + Math.cos(a) * (C.r - 4)) - 1, Math.round(q.y + Math.sin(a) * (C.r - 4) * 0.84) - 1, 3, 3); }
    });
    // timber stands
    M.stands.forEach(function (w) {
      var flat = w[2] > w[3], n = flat ? 2 : 3;
      x.fillStyle = '#2b1d21'; rounded(x, w[0] - 2, w[1] - 3, w[2] + 4, w[3] + 7, 4); x.fill(); x.fillStyle = '#513b3a'; x.fillRect(w[0], w[1] - 1, w[2], w[3] + 2);
      if (flat) for (i = 0; i < n; i++) { x.fillStyle = i % 2 ? '#69493f' : '#5c4037'; x.fillRect(w[0] + 1, w[1] + 2 + i * 15, w[2] - 2, 13); x.fillStyle = '#8f6550'; x.fillRect(w[0] + 1, w[1] + 13 + i * 15, w[2] - 2, 2); }
      else for (i = 0; i < 2; i++) { x.fillStyle = i % 2 ? '#69493f' : '#5c4037'; x.fillRect(w[0] + 1 + i * 15, w[1] + 1, 14, w[3] - 2); x.fillStyle = '#8f6550'; x.fillRect(w[0] + 14 + i * 15, w[1] + 1, 2, w[3] - 2); }
    });
  }
  function crowns() {   // six kinds of tree crown
    var tones = [['#1d3a2c', '#28492f', '#355c38', '#4d7a44'], ['#1a342c', '#234232', '#2f5339', '#456f45'], ['#243f2a', '#31522f', '#426a38', '#5f8a45']], kinds = [];
    for (var i = 0; i < 6; i++) kinds.push(clump(i, tones[i % 3]));
    return kinds;
  }
  var SWAY = [];   // the crowns the wind may move: [x, y, kind, light, how much of it shows]. They are painted on the ground as well
  function landmarks(x) {   // a well by the top lane, a rice barn by the bottom one
    x.fillStyle = 'rgba(20,24,30,0.4)'; ellipse(x, 800, 64, 40, 9); x.fill();
    function box(a, b, w, h, c) { x.fillStyle = c; x.fillRect(a, b, w, h); }
    function shape(pts, c) { x.fillStyle = c; x.beginPath(); pts.forEach(function (q, i) { if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.fill(); }
    box(774, 8, 52, 54, '#2f4a34'); shape([[770, 24], [800, 4], [830, 24]], '#181425'); shape([[773, 23], [800, 6], [827, 23]], '#b8793e'); shape([[780, 22], [800, 9], [806, 12], [788, 23]], '#dba65c');
    box(778, 23, 4, 26, '#6a4632'); box(818, 23, 4, 26, '#6a4632'); box(784, 28, 32, 2, '#8a5f3f'); box(799, 29, 2, 9, '#e8d3a0'); box(795, 37, 10, 8, '#8a5f3f');
    ellipse(x, 800, 52, 24, 11); x.fillStyle = '#181425'; x.fill(); ellipse(x, 800, 51, 22, 9); x.fillStyle = '#9a96a4'; x.fill(); ellipse(x, 800, 49, 17, 6); x.fillStyle = '#2f6f80'; x.fill(); ellipse(x, 796, 48, 6, 2); x.fillStyle = '#8fdbe0'; x.fill();
    for (var k = 0; k < 6; k++) box(780 + k * 7, 53 + (k % 2), 5, 4, k % 2 ? '#77727f' : '#b4b0bc');
    box(758, 906, 84, 46, '#2f4a34'); shape([[752, 924], [764, 902], [836, 902], [848, 924]], '#181425'); shape([[756, 923], [766, 904], [834, 904], [844, 923]], '#c08a45');
    for (k = 0; k < 13; k++) box(761 + k * 6, 908 + (k % 3) * 4, 2, 9, k % 2 ? '#e0b264' : '#96672f');
    box(766, 924, 68, 24, '#181425'); box(768, 924, 64, 22, '#8a5f3f'); for (k = 0; k < 8; k++) box(768 + k * 8, 924, 1, 22, '#6a4632'); box(792, 929, 16, 17, '#3b2a2c'); box(794, 931, 12, 15, '#ffd07a'); box(766, 946, 6, 8, '#4a3430'); box(828, 946, 6, 8, '#4a3430');
    light(x, 800, 938, 44, '255,196,110', 0.4);
  }

  // Phaser draws every arc with 100 points, on every frame, still or not. That made circles and rounded corners the
  // dearest thing on screen. This gives one Graphics arcs with only as many points as their size needs (never more
  // than 0.3 px off). Phaser's circles, rounded boxes and slices all go through arc(), so they all gain.
  function quick(g, zoom) {
    var begin = g.beginPath, move = g.moveTo, fresh = true;
    g.beginPath = function () { fresh = true; return begin.call(g); };
    g.moveTo = function (x, y) { fresh = false; return move.call(g, x, y); };
    g.arc = function (x, y, r, from, to, back) {
      var turn = to - from, full = Math.PI * 2;
      if (back) { while (turn > 0) turn -= full; if (turn < -full) turn = -full; } else { while (turn < 0) turn += full; if (turn > full) turn = full; }
      var n = Math.max(3, Math.min(64, Math.ceil(Math.abs(turn) * Math.sqrt(Math.abs(r) * (zoom || 1)) * 1.15)));
      for (var i = 0; i <= n; i++) {
        var a = from + turn * i / n, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
        if (!i && fresh) g.moveTo(px, py); else g.lineTo(px, py);
      }
      fresh = false;
      return g;
    };
    return g;
  }

  LC.MobaArt = {
    // Story mode uses the same painters without allocating the arena atlas or ground.
    actorFrames: function (kind, action) {   // action: the name of a move, or one pose
      var K = LC.MobaCast, P = LC.MobaArt.pen, friend = K.friends[kind], hero = K.heroes[friend ? 'sekawan' : kind] || K.story[kind];
      function list(poses) { return typeof action === 'object' ? [action] : poses[action] || poses.stand; }
      if (hero) return list(hero.poses).map(function (q) {
        var sheet = friend ? friend[0](q[friend[1]]) : hero.draw(q);
        var c = P.picture(sheet, P.W, P.H);
        if (friend) c.eyes = sheet.eyes;
        return c;
      });
      for (var i = MORE.length - 1; i >= 0; i--) {
        var m = MORE[i], poses = m.poses[kind];
        if (poses) return list(poses).map(function (q) { return m.draw(kind, q); });
      }
      return list(POSES[kind]).map(function (q) { return drawHero(kind, q); });
    },
    brush: { canvas: canvas, tile: tile, polyline: polyline, light: light, rounded: rounded, ellipse: ellipse, crowns: crowns, crown: CROWN, sway: SWAY, onRoad: onRoad },   // for moba-art-land.js
    tips: {},   // weapon ends relative to the feet, recorded by the same brush that paints them
    quick: quick, ensure: function (scene) { ensure(scene); whole(ground(scene)); }, atlas: ensure, painting: { heroes: atlas, ground: ground }, whole: whole, anchor: ANCHOR, torches: TORCHES, banners: BANNERS, backs: BACKS.length, crown: CROWN, sway: SWAY, tufts: TUFTS,
    tools: { sheet: sheet, bend: bend, joint: joint, w: HW, h: HH, cx: CX, floor: FLOOR }, face: faceOf, add: more, height: HEIGHT,
    release: function (scene) { ['moba_ground', 'moba_map'].forEach(function (k) { if (scene.textures.exists(k)) scene.textures.remove(k); }); } };
})(window.LC);
