/* Lima Pendekar: the pictures of the auras of Bangkit, in six looks (D.rise.styles). They are drawn pixel by pixel in the
 * category's own colours, with a dark edge, so that they can be read on sand, grass and water. scenes/MobaRise.js moves them.
 *   the Lightning Crown: for each of the five categories a crown that grows with every win, and six bolts, all in the atlas.
 *   the other five: a sheet with a short loop, a layer behind the hero and one in front. It is made when somebody needs it
 *   (auraSheet), because one look in one colour, for one number of wins, is used by one or two heroes at most.
 *   the Rainbow aura of the last win: every look again, with seven colours that run through it (HUE says which one a dot has).
 * The first drawings of all six are in docs/previews/aura-options.html */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var GIFTS = LC.MobaData.rise.gifts, SEVEN = LC.MobaData.rise.rainbow.colors, NIGHT = [20, 16, 34], WHITE = [255, 255, 255];
  function rgb(n) { return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, k) { return a.map(function (v, i) { return Math.round(v + (b[i] - v) * k); }); }
  function noise(n) { var s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }

  // a small sheet of pixels. ink: 1 dark edge, 2 shade, 3 the colour, 4 light, 5 nearly white
  function plate(w, h) {
    var a = new Uint8Array(w * h);
    function put(x, y, ink) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) a[y * w + x] = ink; }
    return {
      put: put,
      line: function (x0, y0, x1, y1, ink) { var n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (var i = 0; i <= n; i++) put(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, ink); },
      fill: function (pts, inkOf) {
        for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
          var on = false;
          for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) if (pts[i][1] > y + 0.01 !== pts[j][1] > y + 0.01 && x < (pts[j][0] - pts[i][0]) * (y + 0.01 - pts[i][1]) / (pts[j][1] - pts[i][1]) + pts[i][0]) on = !on;
          if (on) put(x, y, inkOf(x, y));
        }
      },
      done: function (inks, hue) {   // the dark edge, then the colours. hue: which of several sets a dot has
        var c = document.createElement('canvas'), g, d, x, y, i, k; c.width = w; c.height = h; g = c.getContext('2d'); d = g.createImageData(w, h);
        for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
          i = y * w + x; k = a[i];
          if (!k && (x && a[i - 1] > 1 || x < w - 1 && a[i + 1] > 1 || y && a[i - w] > 1 || y < h - 1 && a[i + w] > 1)) k = 1;
          if (k) { var set = hue ? inks[hue(x, y)] : inks; d.data[i * 4] = set[k][0]; d.data[i * 4 + 1] = set[k][1]; d.data[i * 4 + 2] = set[k][2]; d.data[i * 4 + 3] = k === 1 ? 215 : 255; }
        }
        g.putImageData(d, 0, 0); return c;
      }
    };
  }

  // three points, the middle one highest and the outer two leaning out, on a round rim. Its foot is the lowest row of the rim
  function crown(n, inks, hue) {
    var w = 4 + n * 1.5, h = 5 + n, W = Math.ceil(w) * 2 + 7, H = Math.ceil(h * 1.15) + 7, p = plate(W, H), cx = (W - 1) / 2, y = H - 5, i, q;
    var P = [[-w, 0], [-w - 1.5, -h * 0.82], [-w * 0.5, -h * 0.36], [0, -h * 1.15], [w * 0.5, -h * 0.36], [w + 1.5, -h * 0.82], [w, 0]].map(function (o) { return [cx + o[0], y + o[1]]; });
    p.fill(P.concat([[cx + w, y + 2], [cx - w, y + 2]]), function (x, yy) { return yy < y - h * 0.5 ? 4 : 3; });
    for (i = 1; i < P.length; i++) p.line(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], 5);
    for (i = 0; i <= 40; i++) { q = i / 40 * Math.PI; p.put(cx + Math.cos(q) * w, y + 1 + Math.sin(q) * 1.6, 3); p.put(cx + Math.cos(q) * w, y + Math.sin(q) * 1.6, 5); p.put(cx + Math.cos(q) * w, y + 2 + Math.sin(q) * 1.2, 2); }
    if (n > 1) p.put(cx, y - 1, 5);   // a stone in the middle, and with three wins one on every point
    if (n > 2) [1, 3, 5].forEach(function (k) { p.put(P[k][0], P[k][1] - 1, 5); p.put(P[k][0] - 1, P[k][1], 5); p.put(P[k][0] + 1, P[k][1], 5); });
    return p.done(inks, hue);
  }
  // a bolt that comes down in a zigzag: bright in the middle, the colour on one side. The first three are long
  var BOLT = [[1, 0], [6.5, 9], [2.6, 10.5], [5.5, 22], [-3.5, 12.5], [0.4, 11]];
  function bolt(k, inks) {
    var s = k < 3 ? 1.06 : 0.8, W = 20, H = Math.ceil(23 * s) + 5, p = plate(W, H);
    var P = BOLT.map(function (o, i) { return [8 + (o[0] + (noise(k * 9 + i) - 0.5) * 2.6) * s, 2 + (o[1] + (i ? (noise(k * 9 + i * 3 + 50) - 0.5) * 2 : 0)) * s]; });
    function moved(d) { return P.map(function (o) { return [o[0] + d, o[1]]; }); }
    p.fill(moved(1.4), function () { return 3; }); p.fill(P, function () { return 5; });
    for (var i = 1; i < 4; i++) p.line(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], 4);
    return p.done(inks);
  }

  var BOW = SEVEN.map(function (n) { var c = rgb(n); return [null, mix(c, NIGHT, 0.74), mix(c, NIGHT, 0.3), c, mix(c, WHITE, 0.22), mix(c, WHITE, 0.56)]; });
  function band(v) { return ((Math.floor(v * 7) % 7) + 7) % 7; }   // v: once round the seven colours is 1
  function inksOf(kind) {
    var c = rgb(GIFTS[kind].color), l = rgb(GIFTS[kind].light), pale = kind === 'speed';
    return [null, mix(c, NIGHT, pale ? 0.72 : 0.7), mix(c, NIGHT, pale ? 0.34 : 0.3), pale ? mix(c, [150, 175, 215], 0.34) : c, pale ? [226, 236, 252] : mix(c, l, 0.7), mix(l, WHITE, 0.6)];
  }

  // ------------------------------------------------------------------ the other five looks
  // One picture of a loop: x to the right of the hero's feet, y up from them is negative. back lies behind the hero, front before him.
  // Whatever would pass in front of the chest or the face goes behind, so nobody's face is hidden
  var TAU = Math.PI * 2, HALF = 44, TOP = 84, FOOT = 12, FRAMES = { flame: 10, ribbon: 16, halo: 16, sparks: 16, rings: 12 }, LOOPS = { flame: 0.85, ribbon: 1.9, halo: 2.4, sparks: 1.5, rings: 2.6 };   // seconds
  function easel(w, tall) {
    var back = new Uint8Array(w * (TOP + FOOT)), front = new Uint8Array(back.length), half = w >> 1;
    function dot(before, x, y, ink) {
      x = Math.round(x) + half; y = Math.round(y);
      if (x < 1 || x >= w - 1 || y < 1 - TOP || y >= FOOT - 1) return;
      var a = before && y > -tall * 0.5 ? front : back, i = (y + TOP) * w + x; if (ink > a[i]) a[i] = ink;
    }
    return { back: back, front: front, dot: dot,
      oval: function (rx, ry, y, ink, gaps) { for (var i = 0, n = Math.ceil(rx * 7), q; i < n; i++) { q = i / n * TAU; if (gaps && i % gaps > gaps * 0.7) continue; dot(Math.sin(q) > 0, Math.cos(q) * rx, y + Math.sin(q) * ry, ink); } },
      stone: function (before, x, y, r) { for (var j = -Math.ceil(r * 1.35); j <= r * 1.35; j++) for (var i = -Math.ceil(r); i <= r; i++) { var e = Math.abs(i) / r + Math.abs(j) / (r * 1.35); if (e <= 1.02) dot(before, x + i, y + j, e > 0.6 ? 4 : i + j < 0 ? 5 : 3); } }
    };
  }
  // n: how many wins. tall: how tall the hero is. more: how much wider the tiger is. u: 0 to 1, where the loop is. hx: how far the head is in front of the feet
  var LOOK = {
    flame: function (E, n, tall, more, u) {   // tongues that sway, brightest inside, or a green fire would look like grass
      var W = 13 + n * 2.6 + more, H = tall * 0.86 + 3 + n * 6.5, TALLS = [0.42, 0.7, 0.8, 0.98, 0.9, 1, 0.76, 0.68, 0.4], ph = u * TAU, i, x, y;
      function fire(w, h, seed) {
        var T = TALLS.map(function (v, k) { var s = (k - 4) / 4; return { x: s * w * 0.8, lean: s * w * 0.4, h: h * v * (1 + 0.1 * Math.sin(ph + k * 2.1 + seed) + 0.07 * Math.sin(ph * 2 + k * 4.3)), w: w * (0.36 - Math.abs(s) * 0.07), k: k }; });
        return function (px, py) {
          if (py > 5 * Math.sqrt(Math.max(0, 1 - px * px / w / w / 1.6)) - 2) return false;
          for (var t = 0; t < 9; t++) { var q = T[t], v = -py / q.h, z = Math.max(0, v); if (v <= 1 && Math.abs(px - q.x - q.lean * z - Math.sin(z * 5.5 - ph + q.k * 1.3 + seed) * 3 * z) <= q.w * Math.pow(1 - z, 0.85) + 0.3) return true; }
          return false;
        };
      }
      var big = fire(W, H, 0), small = fire(W * 0.8, H * 0.74, 3), core = fire(W * 0.62, H * 0.46, 5), reach = Math.ceil(W * 1.35);
      for (y = -Math.ceil(H * 1.2); y <= 4; y++) for (x = -reach; x <= reach; x++) {
        if (!big(x, y)) continue;
        E.dot(false, x, y, core(x, y) ? 5 : small(x, y) ? 4 : 3);
      }
      for (i = 0; i < 3 + n * 2; i++) {   // small flames that tear off at the top
        var up = (u + i * 0.37) % 1, bx = ((i * 0.618) % 1 * 2 - 1) * W * 0.95, by = -H * (0.72 + 0.5 * up), size = 2.2 * (1 - up);
        for (y = -size * 1.8; y <= size; y++) for (x = -size; x <= size; x++) if (Math.abs(x) <= size * (y < 0 ? 1 + y / size / 1.9 : 1)) E.dot(false, bx + x + Math.sin(ph + i * 2) * 1.5, by + y, size > 1.4 ? 4 : 3);
      }
      for (i = 0; i < 4 + n * 2; i++) {   // low tongues at the feet, in front
        var s = i / (3 + n * 2) * 2 - 1, h = (2.5 + n * 1.2) * (1 + 0.5 * Math.sin(ph + i * 2.6)), fx = s * W * 1.05, wide;
        for (y = 0; y < h; y++) { wide = 2 * (1 - y / h); for (x = -wide; x <= wide; x++) E.dot(true, fx + x + s * y * 0.5, 4 * Math.sqrt(Math.max(0, 1 - s * s)) + 1 - y, y > h * 0.6 ? 3 : wide - Math.abs(x) > 0.9 ? 5 : 4); }
      }
    },
    ribbon: function (E, n, tall, more, u) {   // broad bands with pointed ends that wind up round the body
      var bands = n > 1 ? 2 : 1, H = tall + 5 + n * 3.5, R = 17 + n * 2 + more, wide = 5 + n * 1.5, b, i, j;
      for (b = 0; b < bands; b++) for (i = 0; i <= 760; i++) {
        var v = i / 760, q = v * TAU * (n > 1 ? 1.05 : 1.3) - u * TAU / bands + b * Math.PI, z = Math.sin(q), r = R * (0.86 + 0.2 * Math.sin(v * Math.PI)), w = wide * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, v * 1.02))), 0.75) * (0.72 + 0.28 * Math.abs(z));
        for (j = -w / 2; j <= w / 2; j += 0.5) { var e = (j + w / 2) / w; E.dot(z > 0, Math.cos(q) * (r + 1.6 * (1 - (2 * e - 1) * (2 * e - 1))), 2 - v * H + z * 5 + j, z > 0 ? e < 0.3 ? 5 : e < 0.6 ? 4 : 3 : e < 0.3 ? 4 : e < 0.65 ? 3 : 2); }
      }
      E.oval(R * 0.95, 4.6, 1, 3, 9);
    },
    halo: function (E, n, tall, more, u, hx) {   // a ring behind the head with stones on it, and a ring of marks on the ground
      var R = 14 + n * 2.4 + more * 0.3, cy = -tall * 0.7, F = 17 + n * 2.6 + more, i, q, s, c, k = 6 + n * 2;
      for (i = 0; i < 420; i++) {   // open at the bottom. A bright spot runs along it
        q = i / 420 * TAU; c = Math.cos(q); s = Math.sin(q); if (s > 0.62) continue;
        E.dot(false, hx + c * R, cy + s * R, Math.pow(0.5 + 0.5 * Math.cos(q - u * TAU), 5) > 0.35 ? 5 : 4); E.dot(false, hx + c * (R + 1), cy + s * (R + 1), 3);
        if (n > 2 && i % 14 < 9) E.dot(false, hx + c * (R - 4), cy + s * (R - 4), 3);
      }
      (n === 1 ? [-90] : n === 2 ? [-90, 180, 0] : [-90, 180, 0, -135, -45]).forEach(function (d, m) { q = d * Math.PI / 180; E.stone(false, hx + Math.cos(q) * R, cy + Math.sin(q) * R, (d % 90 ? 2.6 : 3.2 + n * 0.4) * (1 + 0.1 * Math.sin(u * TAU - m * 1.3))); });
      E.oval(F, F * 0.36, 1, 4); E.oval(F - 4, F * 0.36 - 1.6, 1, 3); if (n > 2) E.oval(F + 3.5, F * 0.36 + 1.6, 1, 3, 12);
      for (i = 0; i < k; i++) { q = (i + u) / k * TAU; for (c = 0; c < 4; c++) E.dot(Math.sin(q) > 0, Math.cos(q) * (F - c), 1 + Math.sin(q) * (F - c) * 0.36, 5); }
      E.stone(true, 0, 1 + F * 0.36, 1.8 + n * 0.3);
    },
    sparks: function (E, n, tall, more, u) {   // stars with tails on tilted rings, two on each
      var rings = n + 1, R = 19 + n * 1.8 + more, ring, i, j, k, t, v, w, p;
      function at(q, tilt) { var x = Math.cos(q) * R, y = Math.sin(q) * 6.5; return [x * Math.cos(tilt) - y * Math.sin(tilt), -tall * 0.46 + x * Math.sin(tilt) + y * Math.cos(tilt), Math.sin(q) > 0]; }
      for (ring = 0; ring < rings; ring++) {
        var tilt = (ring - (rings - 1) / 2) * 0.62, way = ring % 2 ? -1 : 1;
        for (i = 0; i < 2; i++) for (t = 34; t >= 0; t--) {   // the tail gets thinner. In front is a star with four points
          p = at((u * Math.PI + i * Math.PI + ring * 2.1 - t * 0.032) * way, tilt); w = t > 24 ? 0 : t > 12 ? 1 : 2;
          for (j = 0; j <= w; j++) E.dot(p[2], p[0], p[1] + j - (w > 1 ? 1 : 0), t > 20 ? 3 : t > 8 ? 4 : 5);
          if (!t) for (j = -5; j <= 5; j++) { k = Math.abs(j) < 2 ? 2 : Math.abs(j) < 4 ? 1 : 0; for (v = -k; v <= k; v++) { E.dot(p[2], p[0] + j, p[1] + v, 5); E.dot(p[2], p[0] + v, p[1] + j, 5); } }
        }
      }
      E.oval(R * 0.86, R * 0.32, 1, 4, 12);
    },
    rings: function (E, n, tall, more, u) {   // rings that come out of the ground and go up to the head
      var count = n + 1, k, v, r, y, on;
      for (k = 0; k < count; k++) {
        v = (u + k) / count; on = Math.sin(v * Math.PI); r = 15 + n * 1.6 + more + 5 * on; y = 2 - v * (tall + 5);
        if (on < 0.18) { E.oval(r, r * 0.3, y, 3, 8); continue; }   // it comes and goes in small pieces
        E.oval(r, r * 0.3, y, on > 0.5 ? 5 : 4); E.oval(r, r * 0.3, y + 1, on > 0.5 ? 4 : 3); if (on > 0.5) E.oval(r, r * 0.3, y + 2, 3);
      }
      r = 17 + n * 2.6 + more; E.oval(r + 3 * u, (r + 3 * u) * 0.36, 1, u < 0.5 ? 4 : 3, u < 0.5 ? 0 : 9);
    }
  };
  // which of the seven colours a dot of the Rainbow aura has. x and y: from the feet. u: where the loop is. Each goes round once in a loop, so that it has no seam
  function round(x, y) { return Math.atan2(y, x) / TAU; }
  var HUE = {
    flame: function (x, y, u, tall) { return -y / (tall * 1.25) + Math.abs(x) / 110 - u; },
    ribbon: function (x, y, u, tall) { return -y / (tall * 1.3) + x / 90 - u; },
    halo: function (x, y, u, tall, hx) { return y > -13 ? round(x, y * 2.6) + u : round(x - hx, y + tall * 0.7) - u; },
    sparks: function (x, y, u, tall) { return y > -8 ? round(x, y * 2.6) + u : round(x, y + tall * 0.46) - u; },
    rings: function (x, y, u, tall) { return y > -6 && Math.abs(x) > 26 ? round(x, y * 2.6) + u : -y / (tall * 1.15) + x / 160 + u; }
  };
  function ink(d, at, a, w, h, X, Y, W, inks, hue) {   // a layer into the sheet, with its dark edge
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var i = y * w + x, k = a[i], q;
      if (!k && (x && a[i - 1] || x < w - 1 && a[i + 1] || y && a[i - w] || y < h - 1 && a[i + w])) k = 1;
      if (!k) continue;
      var set = hue ? BOW[band(hue(x - (w >> 1), y - TOP))] : inks;
      q = ((Y + y) * W + X + x) * 4; d[q] = set[k][0]; d[q + 1] = set[k][1]; d[q + 2] = set[k][2]; d[q + 3] = k === 1 ? at[0] : k === 2 ? at[1] : at[2];
    }
  }
  // the sheet for one look, one category (or 'rainbow'), n wins and one body: its key, or the key of the one that is there already. Frames: back0, back1 ..., front0, front1 ...
  var jobs = [];   // v3.127: sheets that are painted one picture at a time, for an aura that somebody may win next
  function keyOf(a) { return 'moba_aura_' + a.join('_'); }
  LC.MobaArt.auraSheet = function (scene, style, kind, n, tall, more, hx) {
    var a = [style, kind, n, tall, more, hx], key = keyOf(a), i, job;
    if (scene.textures.exists(key)) return key;
    i = jobs.findIndex(function (q) { return q.key === key; }); job = i < 0 ? loops(scene, key, a) : jobs.splice(i, 1)[0].run;
    while (!job.next().done);
    return key;
  };
  LC.MobaArt.auraSoon = function (scene, a) { var key = keyOf(a); if (!scene.textures.exists(key) && !jobs.some(function (q) { return q.key === key; })) jobs.push({ key: key, run: loops(scene, key, a) }); };
  LC.MobaArt.auraMore = function () { if (!jobs.length) return false; if (jobs[0].run.next().done) jobs.shift(); return true; };   // one picture. False: nothing to do
  function* loops(scene, key, a) {
    var style = a[0], kind = a[1], n = a[2], tall = a[3], more = a[4], hx = a[5], w = (HALF + more) * 2, h = TOP + FOOT, count = FRAMES[style], tex = scene.textures, bow = kind === 'rainbow', c, g, d, f, E, inks;
    c = document.createElement('canvas'); c.width = w * count; c.height = h * 2; g = c.getContext('2d'); d = g.createImageData(c.width, c.height); inks = bow ? null : inksOf(kind);
    function hueAt(u) { return bow ? function (x, y) { return HUE[style](x, y, u, tall, hx); } : null; }
    for (f = 0; f < count; f++) {
      E = easel(w, tall); LOOK[style](E, n, tall, more, f / count, hx);
      ink(d.data, [200, 215, 235], E.back, w, h, f * w, 0, c.width, inks, hueAt(f / count)); ink(d.data, [200, 215, 245], E.front, w, h, f * w, h, c.width, inks, hueAt(f / count));
      if (f < count - 1) yield;
    }
    g.putImageData(d, 0, 0); tex = tex.addCanvas(key, c);
    for (f = 0; f < count; f++) { tex.add('back' + f, 0, f * w, 0, w, h); tex.add('front' + f, 0, f * w, h, w, h); }
  }
  // a new match: the sheets of the last one go. ims: pictures that may still show one of them
  LC.MobaArt.auraClear = function (scene, ims) {
    jobs = [];
    ims.forEach(function (im) { if (im && im.active) im.setTexture('moba', 'dart').setVisible(false); });
    Object.keys(scene.textures.list).forEach(function (k) { if (k.indexOf('moba_aura_') === 0) scene.textures.remove(k); });
  };
  LC.MobaArt.lightning = { crown: crown, bolt: bolt, inks: inksOf };
  LC.MobaArt.auraLoop = { frames: FRAMES, seconds: LOOPS, foot: TOP / (TOP + FOOT) };

  // the crown, the bolts and the small pictures of the Rainbow aura: its own sheet, made the first time somebody wins it
  // Frames: crown0 to crown6 (the colours run along it), bolt<shape>_<colour>, ic_<look>
  var FEET = {};
  LC.MobaArt.rainbow = function (scene) {
    var key = 'moba_rainbow', list = [], x = 0, y = 0, tall = 0, i, k, c, g, tex, W = 512;
    if (scene.textures.exists(key)) return key;
    function add(name, s, foot) { list.push([name, s, foot]); }
    for (i = 0; i < 7; i++) (function (i) { add('crown' + i, crown(4, BOW, function (x) { return (Math.floor(x / 3.9) + 7 - i) % 7; }), -2); })(i);
    for (k = 0; k < 6; k++) for (i = 0; i < 7; i++) add('bolt' + k + '_' + i, bolt(k, BOW[i]), 0);
    LC.MobaData.rise.styleOrder.forEach(function (style) { add('ic_' + style, icon(style, BOW, function (x, y) { return style === 'halo' || style === 'sparks' ? band(round(x - 10.5, y - 10)) : style === 'crown' ? Math.min(6, Math.floor(x / 3.4)) : band(y / 20); }), -2); });
    list.forEach(function (q) { var s = q[1]; if (x + s.width > W) { x = 0; y += tall + 1; tall = 0; } q.x = x; q.y = y; x += s.width + 1; tall = Math.max(tall, s.height); });
    c = document.createElement('canvas'); c.width = W; c.height = y + tall; g = c.getContext('2d');
    list.forEach(function (q) { g.drawImage(q[1], q.x, q.y); });
    tex = scene.textures.addCanvas(key, c);
    list.forEach(function (q) { tex.add(q[0], 0, q.x, q.y, q[1].width, q[1].height); FEET[q[0]] = q[2] ? (q[1].height + q[2]) / q[1].height : 2 / q[1].height; });
    return key;
  };
  LC.MobaArt.rainbowFeet = FEET;

  // a small picture of each look, for buttons
  function icon(style, inks, hue) {
    var p = plate(22, 20), i, q, k;
    function oval(rx, ry, y, ink, from, to) { for (i = 0; i <= 60; i++) { q = (from || 0) + i / 60 * ((to || TAU) - (from || 0)); p.put(10.5 + Math.cos(q) * rx, y + Math.sin(q) * ry, ink); } }
    if (style === 'crown') return crown(3, inks, hue);
    if (style === 'flame') p.fill([[4, 18], [2.5, 11], [5, 6.5], [6.5, 10], [10, 1], [13, 8], [15.5, 5], [18.5, 11.5], [16.5, 18]], function (x, y) { return y > 10 && Math.abs(x - 10.5) < (y - 9) * 0.55 ? 5 : y > 7 && Math.abs(x - 10.5) < (y - 5) * 0.6 ? 4 : 3; });
    if (style === 'ribbon') for (i = 0; i <= 120; i++) { q = i / 120 * TAU * 1.4; k = 18 - i / 120 * 15; [0, 1, 2].forEach(function (j) { p.put(10.5 + Math.cos(q) * 7.5, k + Math.sin(q) * 2 + j - 1, Math.sin(q) > 0 ? 5 - j : 3); }); }
    if (style === 'halo') { oval(7, 7, 10, 4); oval(6, 6, 10, 3); [[10.5, 3], [3.5, 10], [17.5, 10]].forEach(function (o) { [[0, 0, 5], [1, 0, 5], [-1, 0, 5], [0, 1, 4], [0, -1, 5], [0, 2, 4], [0, -2, 4]].forEach(function (v) { p.put(o[0] + v[0], o[1] + v[1], v[2]); }); }); }
    if (style === 'sparks') { [0.5, -0.5].forEach(function (t) { for (i = 0; i < 60; i++) { q = i / 60 * TAU; p.put(10.5 + Math.cos(q) * 8 * Math.cos(t) - Math.sin(q) * 3.4 * Math.sin(t), 10 + Math.cos(q) * 8 * Math.sin(t) + Math.sin(q) * 3.4 * Math.cos(t), 3); } }); [[3.5, 6], [17.5, 6], [10.5, 14]].forEach(function (o) { [[0, 0, 5], [1, 0, 5], [-1, 0, 5], [0, 1, 5], [0, -1, 5], [2, 0, 4], [-2, 0, 4], [0, 2, 4], [0, -2, 4]].forEach(function (v) { p.put(o[0] + v[0], o[1] + v[1], v[2]); }); }); }
    if (style === 'rings') [[16, 8, 5], [10.5, 7, 4], [5.5, 5.5, 3]].forEach(function (o) { oval(o[1], 2.6, o[0], o[2]); oval(o[1], 2.6, o[0] + 1, 3); });
    return p.done(inks, hue);
  }

  LC.MobaArt.add({ poses: {}, draw: null, portrait: null, props: {}, icons: {}, height: {}, paint: function (add) {
    Object.keys(GIFTS).forEach(function (kind) {
      var n, inks = inksOf(kind), s;
      LC.MobaData.rise.styleOrder.forEach(function (style) { add('ic_aura_' + kind + '_' + style, icon(style, inks)); });
      for (n = 1; n <= 3; n++) { s = crown(n, inks); add('aura_' + kind + '_crown' + n, s, s.height - 2); }
      for (n = 0; n < 6; n++) { s = bolt(n, inks); add('aura_' + kind + '_bolt' + n, s, 2); }
    });
  } });
})(window.LC);
