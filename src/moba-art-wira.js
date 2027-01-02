/* Lima Pendekar: you. My Hero wears your look from the story (hair, outfit and skin: LC.Avatar), drawn at the size of the other
 * heroes, with one of ten weapons. Its pictures are called 'wira_<weapon>_<look>_<picture>'. Nobody pays for looks that are not
 * there: a sheet is painted when somebody first wears it, as one more page of the texture 'moba', and the oldest one that
 * nobody uses is painted over. A frame is 124 x 70, wider than the other heroes' because a spear is long; the feet are on 66. moba-moves.js works out the pictures in between. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var A = LC.MobaArt, T = A.tools, MV = LC.MobaMoves, joint = T.joint, W = 124, H = T.h, CX = W / 2, FLOOR = T.floor, E = '#2a1a22', BOOT = '#4a3038', BOOT2 = '#33222a', OUT = '#181425';

  // ------------------------------------------------------------------ a painter that works on numbers in memory. The one of the other
  // heroes asks the canvas for its pixels for every outline, and seventy pictures would be felt when somebody picks another weapon
  var INK = {};
  function ink(c) { var v = INK[c]; if (v === undefined) { v = parseInt(c.slice(1), 16); v = INK[c] = (0xff000000 | (v & 255) << 16 | v & 0xff00 | v >> 16) >>> 0; } return v; }
  function Brush(w, h) { this.w = w; this.h = h; this.ox = this.oy = 0; this.d = new Uint32Array(w * h); this.x0 = this.y0 = 1e4; this.x1 = this.y1 = -1; }
  Brush.prototype = {
    box: function (x, y, w, h, v) {   // whole numbers only
      x += this.ox; y += this.oy;
      var a = Math.max(0, x), b = Math.min(this.w, x + w), c = Math.max(0, y), e = Math.min(this.h, y + h), i, j;
      if (a >= b || c >= e) return;
      for (j = c; j < e; j++) for (i = a; i < b; i++) this.d[j * this.w + i] = v;
      if (a < this.x0) this.x0 = a; if (b > this.x1) this.x1 = b; if (c < this.y0) this.y0 = c; if (e > this.y1) this.y1 = e;
    },
    px: function (x, y, c) { if (c) this.box(Math.round(x), Math.round(y), 1, 1, ink(c)); },
    rect: function (x, y, w, h, c) { this.box(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), ink(c)); },
    ell: function (cx, cy, rx, ry, c) { for (var v = ink(c), y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry); y++) for (var x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx); x++) { var a = (x + 0.5 - cx) / rx, b = (y + 0.5 - cy) / ry; if (a * a + b * b <= 1) this.box(x, y, 1, 1, v); } },
    line: function (x0, y0, x1, y1, c, t) {
      t = t || 1; x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      var dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx + dy, v = ink(c), k = Math.floor((t - 1) / 2), two;
      for (var i = 0; i < 400; i++) { this.box(x0 - k, y0 - k, t, t, v); if (x0 === x1 && y0 === y1) break; two = 2 * err; if (two >= dy) { err += dy; x0 += sx; } if (two <= dx) { err += dx; y0 += sy; } }
    },
    poly: function (pts, c) {
      var a = 1e9, b = 1e9, e = -1e9, f = -1e9, v = ink(c), x, y, i, j, on;
      pts.forEach(function (p) { a = Math.min(a, p[0]); e = Math.max(e, p[0]); b = Math.min(b, p[1]); f = Math.max(f, p[1]); });
      for (y = Math.floor(b); y <= Math.ceil(f); y++) for (x = Math.floor(a); x <= Math.ceil(e); x++) {
        for (on = false, i = 0, j = pts.length - 1; i < pts.length; j = i++) if ((pts[i][1] > y + 0.5) !== (pts[j][1] > y + 0.5) && x + 0.5 < (pts[j][0] - pts[i][0]) * (y + 0.5 - pts[i][1]) / (pts[j][1] - pts[i][1]) + pts[i][0]) on = !on;
        if (on) this.box(x, y, 1, 1, v);
      }
    }
  };
  function sheet(w, h, dark) {   // layers one over another, each with its own dark outline. put: into a canvas
    var all = new Uint32Array(w * h), p = new Brush(w, h), out = ink(dark || OUT);
    return { shift: function (x, y) { p.ox = x; p.oy = y; }, layer: function (fn, outline) {   // shift: everything after it is drawn this far away
      p.d.fill(0); p.x0 = p.y0 = 1e4; p.x1 = p.y1 = -1; fn(p);
      for (var d = p.d, y = Math.max(0, p.y0 - 1), y1 = Math.min(h, p.y1 + 1), x1 = Math.min(w, p.x1 + 1); y < y1; y++) for (var x = Math.max(0, p.x0 - 1); x < x1; x++) {
        var i = y * w + x;
        if (d[i]) all[i] = d[i]; else if (outline !== false && (x > 0 && d[i - 1] || x < w - 1 && d[i + 1] || y > 0 && d[i - w] || y < h - 1 && d[i + w])) all[i] = out;
      }
    }, each: function (fn) {   // every painted pixel once more: fn(r, g, b, x, y) gives its new colour
      for (var i = 0; i < all.length; i++) if (all[i]) all[i] = ink(fn(all[i] & 255, all[i] >> 8 & 255, all[i] >> 16 & 255, i % w, Math.floor(i / w)));
    }, put: function (ctx, x, y) { ctx.putImageData(new ImageData(new Uint8ClampedArray(all.buffer), w, h), x, y); } };
  }
  function picture(s, w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; s.put(c.getContext('2d'), 0, 0); return c; }

  // ------------------------------------------------------------------ poses
  // y, b, l, f, n, r, nod, sit, e, arc, flat, dash, pow: as for the other heroes. w: which way the weapon points, 'none': the hand is empty.
  // pull: how far a string is drawn (the hand n holds it). nock: there is something on it. c: cheeks full of air. m: 'fight' or 'glad'.
  // two: the far hand holds the weapon too. glow: the skill gathers. hs: how far the hair blows back. air: a puff from the weapon's end
  var ST = [[-5, 0], [4, 0]], W1 = [[-8, 0], [6, 0]], W2 = [[-12, 0], [9, 0]];
  function steps(b, hands, w, more) {
    return [[[-9, 1], [8, 2]], [[-3, 3], [2, 0]], [[8, 2], [-9, 1]], [[2, 0], [-3, 3]]].map(function (f, i) { return Object.assign({ y: i % 2 ? 0 : 1, b: b, l: 3, f: f, n: hands[i % 2 ? 1 : i ? 2 : 0][0], r: hands[i % 2 ? 1 : i ? 2 : 0][1], w: w, hs: 1 + i % 2 }, more); });
  }
  var SWING = [[[8, 5], [-7, 6]], [[8, 4], [-3, 8]], [[9, 4], [4, 7]]];   // the hands while running
  // what everybody does the same way, whatever they hold. h: how the weapon is held at rest
  function shared(h) {
    var up = h.w, fwd = h.fwd || [1, -0.05], back = h.back || [-0.8, -0.6], hi = h.hi || [0.2, -1], g = h.two ? 1 : 0, bow = h.bow;
    function hands(n, r) { return bow ? { n: r, r: n } : { n: n, r: r }; }   // a bow and a slingshot are in the far hand
    function pose(q, n, r, w) { return Object.assign(q, hands(n, r), { w: w, two: q.two === undefined ? g : q.two }); }
    return {
      stand: [pose({ b: h.b || 0, f: h.f || ST }, h.n, h.r, up), pose({ b: (h.b || 0) + 1, f: h.f || ST }, [h.n[0], h.n[1] - (h.floor ? 1 : 0)], h.r, up)],
      walk: steps(h.b ? 2 : 0, SWING.map(function (q) { return bow ? [q[1], q[0]] : q; }), h.run || up, { two: 0 }),
      cast: [pose({ l: -4, b: 3, f: W1, m: 'fight', glow: 1 }, [-7, 1], [8, 1], back), pose({ l: 6, b: 3, f: W2, m: 'fight', hs: 3, dash: 1, pow: 1 }, [14, -1], [-9, 3], fwd)],
      castb: [pose({ l: 1, b: 4, f: W1, m: 'fight', two: 0 }, [6, 5], [8, 2], hi), pose({ y: 1, l: 0, b: 0, f: [[-8, 0], [7, 0]], m: 'glad', glow: 1, hs: -1, two: 0 }, [11, -9], [-10, -7], hi)],
      castc: [pose({ l: 1, b: 4, f: W1, m: 'fight' }, [-5, 7], [8, 2], [-0.7, 0.7]), pose({ l: 6, b: 2, f: [[-13, 1], [9, 0]], m: 'fight', dash: 1, hs: 3, arc: [1.4, -0.9, 22], pow: 1 }, [13, -6], [-9, 4], [0.7, -0.7])],
      castd: [pose({ y: 5, l: -1, b: 1, f: [[-6, 3], [6, 6]], m: 'fight', glow: 1, hs: -1 }, [1, -13], [-3, -11], [-0.5, -0.86]), pose({ l: 6, b: 6, f: [[-14, 0], [9, 0]], m: 'fight', hs: 4, arc: [-2.2, 0.6, 24], pow: 1 }, [13, 5], [9, 5], [0.86, 0.5])],
      ult: [pose({ b: 5, f: W1, m: 'fight', two: 0 }, [6, 4], [-5, 5], hi), pose({ y: 6, f: [[-5, 2], [5, 4]], m: 'glad', glow: 2, hs: -2, two: 0 }, [7, -13], [-9, -11], [0.15, -1]), pose({ l: 4, b: 3, f: W2, m: 'fight', glow: 1, hs: 3, two: 0 }, [13, -3], [-9, 2], fwd)],
      hurt: [pose({ l: -5, f: [[-7, 0], [6, 3]], e: 1, hs: -3, two: 0 }, [6, 5], [-10, -3], [0.5, 0.86])],
      ko: [pose({ b: 7, l: 3, f: [[-9, 0], [4, 0]], nod: [2, 2], e: 1, two: 0 }, [9, 9], [6, 9], [1, 0.05]), pose({ b: 6, l: -2, f: [[9, 1], [14, 0]], nod: [1, 1], sit: 1, e: 1, two: 0 }, [9, 10], [-8, 10], [1, 0.05])]
    };
  }
  function kit(h, own) { return Object.assign(shared(h), own); }
  function shots(o) {   // a bow and a slingshot: draw, let go, and lower it. o: how high the far hand is
    function aim(q) { return Object.assign({ r: [13, o], n: [1, o - 1], pull: 1, nock: 1, m: 'aim', w: [1, 0] }, q); }
    function free(q) { return Object.assign({ r: [14, o], n: [-5, o - 1], pull: 0, m: 'aim', w: [1, 0], air: 1, hs: 2 }, q); }
    function rest(q) { return Object.assign({ r: [11, 2], n: [-3, 4], w: [1, 0], m: 'glad' }, q); }
    return {
      attack: [aim({ l: -2, b: 1, f: W1 }), free({ l: -1, b: 1, f: W1 }), rest({ f: ST })],
      attackb: [aim({ l: -1, b: 5, f: [[-10, 0], [7, 0]] }), free({ l: 0, b: 5, f: [[-10, 0], [7, 0]] }), rest({ b: 3, f: W1 })],   // on one knee
      attackc: [aim({ y: 4, l: -3, f: [[-6, 1], [5, 5]], glow: 1, hs: -1 }), free({ y: 6, l: -2, f: [[-9, 3], [5, 6]], glow: 1, hs: 3 }), rest({ b: 3, f: W1 })],   // out of a hop
      big: [aim({ l: -6, b: 4, f: W2, glow: 2 }), free({ y: 1, l: -4, b: 2, f: [[-14, 0], [9, 1]], glow: 2, air: 2, hs: 4 }), rest({ l: -1, b: 2, f: W1 })]
    };
  }
  var POSES = {
    silat: kit({ n: [10, -1], r: [6, 3], b: 3, f: [[-9, 0], [7, 0]], w: 'none', run: 'none', fwd: 'none', back: 'none', hi: 'none' }, {
      attack: [{ l: -3, b: 3, f: [[-10, 0], [7, 0]], n: [1, 2], r: [9, -1], m: 'fight' }, { l: 6, b: 3, f: [[-13, 0], [9, 0]], n: [16, -1], r: [-3, 3], pow: 1, m: 'fight', hs: 2 }, { l: 2, b: 3, f: W1, n: [11, 1], r: [4, 4], m: 'fight' }],
      attackb: [{ l: -1, b: 3, f: W1, n: [8, 1], r: [-7, 1], m: 'fight' }, { l: 6, b: 3, f: [[-13, 0], [9, 0]], n: [-1, 4], r: [17, -2], pow: 2, m: 'fight', hs: 2 }, { l: 2, b: 3, f: W1, n: [9, 1], r: [9, 3], m: 'fight' }],
      attackc: [{ l: -1, b: 3, f: [[-6, 0], [3, 8]], n: [8, -3], r: [-5, 3], m: 'fight' }, { l: -6, b: 1, f: [[-5, 0], [20, 16]], n: [4, -3], r: [-11, -1], pow: 3, m: 'fight', hs: -2 }, { l: 0, b: 3, f: [[-8, 0], [9, 4]], n: [10, -2], r: [3, 3], m: 'fight' }],
      big: [{ l: 3, b: 6, f: [[-7, 0], [6, 0]], n: [-5, 3], r: [-8, 1], m: 'fight', glow: 1 }, { y: 4, l: -7, b: 1, f: [[-6, 1], [21, 20]], n: [-2, -5], r: [-12, 2], arc: [1.5, -0.7, 26], pow: 3, m: 'fight', hs: -3 }, { l: -1, b: 4, f: W1, n: [11, -2], r: [5, 4], m: 'fight' }]
    }),
    keris: kit({ n: [9, 2], r: [-7, 8], w: [0.6, -0.8], back: [1, -0.2] }, {
      attack: [{ l: -3, b: 2, f: W1, n: [-3, 1], r: [9, 1], w: [1, -0.05], m: 'fight' }, { l: 7, b: 3, f: [[-14, 0], [10, 0]], n: [15, 0], r: [-8, 3], w: [1, 0], pow: 4, m: 'fight', hs: 2 }, { l: 3, b: 1, f: W1, n: [10, 3], r: [-6, 5], w: [0.8, -0.6], m: 'fight' }],
      attackb: [{ l: 0, b: 4, f: W1, n: [-3, 9], r: [8, 0], w: [-0.4, 0.9], m: 'fight' }, { l: 5, b: 0, f: [[-10, 0], [7, 0]], n: [12, -9], r: [-8, 4], w: [0.5, -0.86], arc: [1.2, -1, 19], m: 'fight', hs: -1 }, { l: 2, f: ST, n: [9, -3], r: [-6, 6], w: [0.3, -0.95], m: 'fight' }],
      attackc: [{ y: 3, l: -3, f: [[-5, 1], [5, 5]], n: [-6, -8], r: [9, 1], w: [-0.4, -0.9], m: 'fight' }, { l: 7, b: 5, f: [[-14, 0], [9, 0]], n: [13, 5], r: [-10, -1], w: [0.8, 0.6], arc: [-1.9, 0.5, 21], pow: 4, m: 'fight', hs: 3 }, { l: 3, b: 3, f: W1, n: [10, 5], r: [-7, 4], w: [0.9, 0.2], m: 'fight' }],
      big: [{ l: -5, b: 6, f: [[-11, 0], [6, 0]], n: [-8, 5], r: [9, 0], w: [1, 0.1], m: 'fight', glow: 1 }, { y: 2, l: 10, b: 2, f: [[-18, 1], [11, 1]], n: [16, -1], r: [-10, 1], w: [1, 0], pow: 4, dash: 1, m: 'fight', hs: 5 }, { l: 5, b: 3, f: W2, n: [12, 3], r: [-8, 4], w: [0.9, -0.3], m: 'fight' }]
    }),
    parang: kit({ n: [9, 3], r: [-7, 8], w: [0.35, -0.94] }, {
      attack: [{ l: -3, f: [[-7, 0], [5, 0]], n: [-6, -9], r: [8, 3], w: [-0.9, -0.5], m: 'fight' }, { l: 5, b: 2, f: [[-10, 0], [8, 0]], n: [14, 2], r: [-8, 5], w: [1, 0.25], arc: [-1.9, 0.5, 23], m: 'fight', hs: 2 }, { l: 3, b: 1, f: W1, n: [11, 8], r: [-7, 7], w: [0.7, 0.7], m: 'fight' }],
      attackb: [{ l: 2, b: 3, f: W1, n: [-4, 9], r: [9, 2], w: [-0.75, 0.65], m: 'fight' }, { l: 5, f: [[-10, 0], [8, 1]], n: [13, -7], r: [-8, 5], w: [0.62, -0.78], arc: [1.25, -0.95, 23], m: 'fight', hs: -1 }, { l: 2, f: W1, n: [9, -9], r: [-7, 7], w: [0.1, -1], m: 'fight' }],
      attackc: [{ l: -5, b: 3, f: [[-10, 0], [5, 0]], n: [-10, 2], r: [8, 0], w: [-1, 0.05], m: 'fight' }, { l: 7, b: 4, f: [[-14, 0], [10, 0]], n: [14, 3], r: [-9, 1], w: [1, 0.08], arc: [-0.9, 0.9, 25], flat: 1, pow: 4, m: 'fight', hs: 3 }, { l: 4, b: 3, f: W2, n: [9, 7], r: [-7, 6], w: [0.5, 0.86], m: 'fight' }],
      big: [{ y: 7, l: -3, f: [[-5, 4], [7, 6]], n: [-3, -13], r: [-7, -9], w: [-0.75, -0.66], two: 1, glow: 1, m: 'fight', hs: -1 }, { l: 8, b: 5, f: [[-15, 0], [11, 0]], n: [15, 4], r: [11, 6], w: [0.9, 0.42], two: 1, arc: [-2.5, 0.5, 27], pow: 4, m: 'fight', hs: 5 }, { l: 5, b: 4, f: W2, n: [12, 8], r: [8, 8], w: [0.8, 0.6], two: 1, m: 'fight' }]
    }),
    tombak: kit({ n: [9, 4], r: [-6, 8], w: [0.04, -1], floor: 1, run: [0.93, -0.37], fwd: [1, 0], back: [0.98, -0.18], hi: [0.1, -1] }, {
      attack: [{ l: -4, b: 3, f: W1, n: [-6, 3], r: [6, 1], w: [1, -0.04], two: 1, m: 'fight' }, { l: 7, b: 3, f: [[-14, 0], [10, 0]], n: [8, 1], r: [17, 0], w: [1, 0], two: 1, pow: 4, m: 'fight', hs: 3 }, { l: 3, b: 2, f: W1, n: [2, 3], r: [11, 1], w: [1, -0.05], two: 1, m: 'fight' }],
      attackb: [{ l: -3, b: 2, f: W1, n: [-4, -4], r: [5, -9], w: [0.5, -0.86], two: 1, m: 'fight' }, { l: 6, b: 5, f: [[-12, 0], [9, 0]], n: [7, 4], r: [14, 8], w: [0.88, 0.47], two: 1, arc: [-1.5, 0.6, 30], m: 'fight', hs: 2 }, { l: 3, b: 3, f: W1, n: [4, 5], r: [12, 5], w: [0.95, 0.1], two: 1, m: 'fight' }],
      attackc: [{ l: -4, b: 5, f: W2, n: [-9, 6], r: [-1, 7], w: [0.97, 0.22], two: 1, m: 'fight' }, { l: 5, b: 2, f: [[-12, 0], [9, 0]], n: [7, 2], r: [14, -3], w: [0.82, -0.57], two: 1, arc: [0.9, -0.8, 30], pow: 4, m: 'fight', hs: -1 }, { l: 2, b: 1, f: W1, n: [6, 1], r: [11, -5], w: [0.65, -0.76], two: 1, m: 'fight' }],
      big: [{ y: 6, l: -4, f: [[-6, 3], [6, 6]], n: [-5, -7], r: [4, -9], w: [0.98, -0.18], two: 1, glow: 1, m: 'fight', hs: -2 }, { y: 1, l: 9, b: 4, f: [[-17, 1], [11, 0]], n: [9, 3], r: [18, 5], w: [0.98, 0.2], two: 1, pow: 4, dash: 1, m: 'fight', hs: 5 }, { l: 5, b: 4, f: W2, n: [5, 4], r: [14, 4], w: [1, 0.05], two: 1, m: 'fight' }]
    }),
    gada: kit({ n: [9, 5], r: [-7, 8], w: [0.6, -0.8], run: [0.75, -0.66] }, {
      attack: [{ l: -5, b: 1, f: W1, n: [-5, -11], r: [2, -10], w: [-0.72, -0.7], two: 1, m: 'fight' }, { l: 6, b: 5, f: [[-12, 0], [9, 0]], n: [13, 5], r: [8, 4], w: [0.82, 0.57], two: 1, arc: [-2.2, 0.6, 24], dust: 1, m: 'fight', hs: 3 }, { l: 4, b: 4, f: W1, n: [11, 7], r: [6, 6], w: [0.75, 0.66], two: 1, m: 'fight' }],
      attackb: [{ l: -5, b: 3, f: W1, n: [-10, 3], r: [-3, 5], w: [-1, 0.05], two: 1, m: 'fight' }, { l: 7, b: 3, f: [[-13, 0], [10, 0]], n: [14, 0], r: [9, 2], w: [1, -0.05], two: 1, arc: [-1, 0.9, 25], flat: 1, pow: 4, m: 'fight', hs: 3 }, { l: 4, b: 2, f: W1, n: [11, -3], r: [6, 0], w: [0.7, -0.7], two: 1, m: 'fight' }],
      attackc: [{ l: 1, b: 6, f: W2, n: [-5, 8], r: [2, 7], w: [-0.7, 0.7], two: 1, m: 'fight' }, { y: 3, l: 4, f: [[-9, 1], [7, 4]], n: [11, -11], r: [6, -6], w: [0.45, -0.9], two: 1, arc: [1.5, -1.1, 24], pow: 4, m: 'fight', hs: -2 }, { l: 1, b: 2, f: W1, n: [6, -8], r: [2, -5], w: [-0.1, -1], two: 1, m: 'fight' }],
      big: [{ y: 9, l: -4, f: [[-6, 4], [6, 8]], n: [-4, -13], r: [2, -13], w: [-0.6, -0.8], two: 1, glow: 1, m: 'fight', hs: -2 }, { l: 7, b: 7, f: [[-14, 0], [11, 0]], n: [14, 7], r: [9, 6], w: [0.75, 0.66], two: 1, arc: [-2.6, 0.7, 27], dust: 2, m: 'fight', hs: 5 }, { l: 5, b: 6, f: W2, n: [12, 8], r: [7, 7], w: [0.75, 0.66], two: 1, m: 'fight' }]
    }),
    panah: kit({ n: [10, 4], r: [-5, 8], w: [0.98, 0.2], run: [0.95, 0.3], hi: [0.6, -0.8], back: [0.9, -0.4], bow: 1 }, shots(-2)),
    lastik: kit({ n: [9, 2], r: [-5, 8], w: [1, 0], run: [1, 0], hi: [1, -0.1], back: [1, 0], bow: 1 }, shots(-2)),
    sumpit: kit({ n: [11, 4], r: [-6, 8], w: [0.03, -1], floor: 1, run: [0.95, -0.3], back: [0.9, -0.4], hi: [0.2, -1] }, {
      attack: [{ l: -3, b: 1, f: W1, n: [8, -3], r: [15, -4], w: [1, -0.08], two: 1, c: 2, m: 'aim' }, { l: 1, b: 1, f: W1, n: [8, -3], r: [15, -3], w: [1, -0.03], two: 1, m: 'blow', hs: 3, air: 1 }, { f: ST, n: [7, 5], r: [13, 2], w: [0.9, -0.4], two: 1, m: 'glad' }],
      attackb: [{ l: -2, b: 5, f: [[-10, 0], [6, 0]], n: [8, -3], r: [15, -4], w: [1, -0.12], two: 1, c: 2, m: 'aim' }, { l: 1, b: 5, f: [[-11, 0], [7, 0]], n: [8, -3], r: [15, -4], w: [1, -0.06], two: 1, m: 'blow', hs: 3, air: 1 }, { b: 3, f: W1, n: [7, 5], r: [13, 3], w: [0.92, -0.35], two: 1, m: 'glad' }],
      attackc: [{ y: 3, l: -4, f: [[-5, 1], [5, 5]], n: [8, -3], r: [15, -5], w: [1, -0.15], two: 1, c: 3, m: 'aim', glow: 1, hs: -1 }, { y: 6, l: 0, f: [[-10, 4], [5, 6]], n: [8, -3], r: [15, -3], w: [1, 0], two: 1, m: 'blow', hs: 4, air: 2, glow: 1 }, { b: 3, l: 1, f: W1, n: [7, 5], r: [13, 3], w: [0.94, 0.3], two: 1, m: 'glad' }],
      big: [{ l: -6, b: 4, f: [[-12, 0], [6, 0]], n: [8, -3], r: [15, -5], w: [0.98, -0.2], two: 1, c: 3, m: 'aim', glow: 2, hs: -2 }, { y: 2, l: -1, b: 2, f: [[-15, 0], [9, 2]], n: [8, -3], r: [15, -3], w: [1, -0.02], two: 1, m: 'blow', hs: 5, air: 3, glow: 2 }, { l: -2, b: 2, f: W1, n: [7, 5], r: [13, 1], w: [0.9, -0.42], two: 1, m: 'glad' }]
    }),
    seligi: kit({ n: [9, 4], r: [-7, 8], w: [0.12, -1], run: [0.95, -0.3], back: [1, -0.1] }, {
      attack: [{ l: -5, b: 2, f: [[-9, 0], [6, 2]], n: [-4, -10], r: [11, -3], w: [1, -0.12], m: 'aim' }, { l: 7, b: 2, f: [[-13, 1], [9, 0]], n: [15, -1], r: [-8, 4], w: 'none', air: 1, m: 'fight', hs: 3 }, { l: 2, b: 1, f: W1, n: [-2, -4], r: [8, 4], w: 'none', m: 'fight' }],   // the next one comes from her back
      attackb: [{ l: -4, b: 3, f: W1, n: [-9, 1], r: [10, 0], w: [1, -0.05], m: 'aim' }, { l: 7, b: 4, f: [[-13, 0], [9, 0]], n: [15, 3], r: [-9, 1], w: 'none', air: 1, m: 'fight', hs: 3 }, { l: 2, b: 2, f: W1, n: [-2, -4], r: [8, 4], w: 'none', m: 'fight' }],
      attackc: [{ y: 5, l: -5, f: [[-7, 2], [5, 6]], n: [-5, -11], r: [11, -4], w: [1, 0.05], m: 'aim', glow: 1, hs: -1 }, { y: 3, l: 7, b: 2, f: [[-12, 5], [7, 2]], n: [15, 1], r: [-9, 3], w: 'none', air: 2, m: 'fight', hs: 4 }, { l: 3, b: 4, f: W1, n: [-1, -3], r: [8, 5], w: 'none', m: 'fight' }],
      big: [{ l: -8, b: 4, f: [[-12, 0], [7, 3]], n: [-7, -9], r: [12, -4], w: [0.98, -0.18], m: 'aim', glow: 2, hs: -2 }, { y: 2, l: 10, b: 3, f: [[-17, 3], [10, 0]], n: [16, 1], r: [-10, 1], w: 'none', air: 3, dash: 1, m: 'fight', hs: 5 }, { l: 4, b: 3, f: W2, n: [-1, -3], r: [8, 5], w: 'none', m: 'fight' }]
    }),
    tongkat: kit({ n: [10, 4], r: [-6, 8], w: [0.05, -1], floor: 1, run: [0.42, -0.9], fwd: [0.95, -0.3], back: [-0.4, -0.9], hi: [0.1, -1] }, {
      attack: [{ l: -3, b: 1, f: W1, n: [-1, -6], r: [8, 2], w: [-0.45, -0.9], m: 'fight' }, { l: 4, b: 1, f: [[-9, 0], [7, 0]], n: [12, -3], r: [-7, 4], w: [0.92, -0.4], air: 1, glow: 1, m: 'fight', hs: 2 }, { l: 2, f: ST, n: [10, 2], r: [-6, 6], w: [0.5, -0.87], m: 'glad' }],
      attackb: [{ l: 1, b: 3, f: W1, n: [-4, 6], r: [8, 1], w: [-0.7, -0.7], m: 'fight' }, { l: 4, f: [[-8, 0], [6, 0]], n: [12, -6], r: [-8, -2], w: [0.75, -0.66], arc: [1.4, -0.8, 21], air: 1, glow: 1, m: 'fight', hs: -1 }, { l: 2, f: ST, n: [10, 1], r: [-6, 6], w: [0.3, -0.95], m: 'glad' }],
      attackc: [{ y: 2, l: -2, f: [[-4, 1], [4, 2]], n: [2, -11], r: [-3, -10], w: [-0.2, -1], two: 1, glow: 1, m: 'fight', hs: -1 }, { l: 5, b: 4, f: W2, n: [12, 0], r: [7, 3], w: [0.95, -0.1], two: 1, air: 2, glow: 1, m: 'fight', hs: 3 }, { l: 3, b: 2, f: W1, n: [10, 2], r: [-6, 5], w: [0.7, -0.7], m: 'glad' }],
      big: [{ y: 6, l: -3, f: [[-5, 3], [5, 5]], n: [3, -13], r: [-2, -12], w: [0, -1], two: 1, glow: 2, m: 'glad', hs: -2 }, { l: 6, b: 5, f: W2, n: [13, 1], r: [8, 4], w: [0.95, 0.05], two: 1, air: 3, glow: 2, m: 'fight', hs: 5 }, { l: 4, b: 3, f: W1, n: [11, 2], r: [-6, 5], w: [0.8, -0.6], m: 'glad' }]
    })
  };

  // ------------------------------------------------------------------ the weapons
  // each is drawn at a hand, pointing along (dx, dy). Its end, for a flash or a puff, is END pixels from the hand
  var END = { keris: 15, parang: 18, tombak: 22, gada: 14, sumpit: 20, seligi: 15, tongkat: 16, panah: 6, lastik: 4, silat: 5 };
  function at(h, d, k, side) { return [h[0] + d[0] * k - d[1] * (side || 0), h[1] + d[1] * k + d[0] * (side || 0)]; }
  function seg(p, h, d, a, b, c, t, side) { var u = at(h, d, a, side), v = at(h, d, b, side); p.line(u[0], u[1], v[0], v[1], c, t || 1); }
  function dot(p, h, d, k, side, w, c) { var u = at(h, d, k, side); p.rect(Math.round(u[0]) - (w >> 1), Math.round(u[1]) - (w >> 1), w, w, c); }
  var GEAR = {
    keris: function (p, h, d) {   // seven waves, a gold collar and a bent wooden hilt
      var i, k, s; seg(p, h, d, -4, 1, '#7a4a2c', 3); dot(p, h, d, -5, -1, 2, '#9a6238'); seg(p, h, d, 2, 2.1, '#e9c46a', 1, -3); seg(p, h, d, 2, 2.4, '#e9c46a', 2, 0); dot(p, h, d, 2, 2, 2, '#e9c46a'); dot(p, h, d, 2, -2, 2, '#e9c46a');
      for (i = 0; i <= 24; i++) { k = 3.5 + i * 0.5; s = Math.sin(k * 1.25) * 1.3; dot(p, h, d, k, s, i > 20 ? 1 : 2, i % 2 ? '#aebccb' : '#8c9cae'); dot(p, h, d, k, s - 0.6, 1, '#f6fbff'); }
    },
    parang: function (p, h, d) {   // a broad blade, heaviest near its end
      seg(p, h, d, -4, 1, '#6a4029', 3); dot(p, h, d, -5, 0, 2, '#8a5a38'); seg(p, h, d, 1.5, 2, '#c98f4e', 3);
      var a = at(h, d, 3, -1.4), b = at(h, d, 14, -2.6), c = at(h, d, 19, -0.5), e = at(h, d, 15, 2.6), f = at(h, d, 3, 1.2);
      p.poly([a, b, c, e, f], '#c3cedb'); p.line(f[0], f[1], e[0], e[1], '#8996a8'); p.line(e[0], e[1], c[0], c[1], '#8996a8'); p.line(a[0], a[1], b[0], b[1], '#ffffff'); p.line(b[0], b[1], c[0], c[1], '#ffffff');
    },
    tombak: function (p, h, d) {   // a long shaft, a red tassel, a leaf of steel
      seg(p, h, d, -13, 17, '#7d4e2c', 2); seg(p, h, d, -13, 16, '#b98148', 1, -0.6); dot(p, h, d, -13, 0, 2, '#4a3028'); seg(p, h, d, 14, 16, '#e9c46a', 2);
      dot(p, h, d, 14, 2, 2, '#d23c34'); dot(p, h, d, 13, 3, 2, '#d23c34'); dot(p, h, d, 14, -2, 2, '#a82a2a'); dot(p, h, d, 13, -3, 2, '#a82a2a');
      p.poly([at(h, d, 17, -1), at(h, d, 19.5, -3), at(h, d, 25, 0), at(h, d, 19.5, 3), at(h, d, 17, 1)], '#d4deea'); seg(p, h, d, 17, 24, '#8a98ab', 1, 0.8); seg(p, h, d, 18, 23, '#ffffff', 1, -1);
    },
    gada: function (p, h, d) {   // a club of black wood with bands of brass and blunt studs
      seg(p, h, d, -4, 6, '#6a4029', 3); seg(p, h, d, -3, 6, '#a06a40', 1, -0.8); dot(p, h, d, -5, 0, 3, '#e9c46a');
      var c = at(h, d, 11.5); p.ell(c[0], c[1], 5.6, 5.6, '#4b4350'); p.ell(c[0] - 1, c[1] - 1.4, 3.6, 3.2, '#6d6474'); seg(p, h, d, 6, 6.2, '#e9c46a', 2, -2); seg(p, h, d, 6, 6.2, '#e9c46a', 2, 2);
      [[17, 0], [14.5, 4.6], [14.5, -4.6], [9, 5.2], [9, -5.2]].forEach(function (o) { dot(p, h, d, o[0], o[1], 2, '#ffd98a'); }); dot(p, h, d, 11.5, 0, 2, '#ffd98a');
    },
    sumpit: function (p, h, d) {   // held at the mouth: bamboo with a pale mouthpiece
      seg(p, h, d, -4, 19, '#a8702f', 2); seg(p, h, d, -4, 19, '#f2cc7e', 1, -0.6); dot(p, h, d, -4, 0, 2, '#fff3d0'); dot(p, h, d, 3, 0, 2, '#7d4e24'); dot(p, h, d, 10, 0, 2, '#7d4e24'); seg(p, h, d, 14, 15.5, '#d23c34', 2); seg(p, h, d, 19, 20, '#5a3826', 3);
    },
    seligi: function (p, h, d) {   // a light throwing spear of sharpened bamboo
      seg(p, h, d, -9, 11, '#a8702f', 2); seg(p, h, d, -9, 11, '#f2cc7e', 1, -0.6); dot(p, h, d, -3, 0, 2, '#7d4e24'); dot(p, h, d, 5, 0, 2, '#7d4e24'); seg(p, h, d, -11, -8, '#eafff2', 1, -2); seg(p, h, d, -11, -8, '#46994e', 1, 2);
      p.poly([at(h, d, 11, -1.8), at(h, d, 17, 0), at(h, d, 11, 1.8)], '#f4f8ff');
    },
    tongkat: function (p, h, d, q) {   // a staff of driftwood whose two horns hold a light
      seg(p, h, d, -13, 9, '#6a4632', 2); seg(p, h, d, -13, 9, '#a6764c', 1, -0.6); dot(p, h, d, 0, 0, 2, '#e9c46a');
      seg(p, h, d, 9, 12, '#a6764c', 2, -3); seg(p, h, d, 9, 12, '#7d5638', 2, 3); seg(p, h, d, 12, 16, '#a6764c', 1, -4); seg(p, h, d, 12, 16, '#7d5638', 1, 4);
      var c = at(h, d, 14); p.ell(c[0], c[1], 3.4, 3.4, q.glow ? '#fff2a8' : '#ffd24a'); p.ell(c[0] - 0.4, c[1] - 0.4, 1.8, 1.8, '#fffef0');
    },
    panah: function (p, h, d, q, s) {   // the bow: a bent limb, and the string back to the hand that draws it
      var k = q.pull ? 1 : 0, i, a, r, u, w = null, tip = [];
      for (i = -12; i <= 12; i++) { a = i / 12; r = 4 - a * a * (6 + k * 2.5); u = at(h, d, r, i * (1 - k * 0.08)); p.rect(Math.round(u[0]) - 1, Math.round(u[1]) - 1, 2, 2, Math.abs(i) < 3 ? '#d23c34' : Math.abs(i) > 10 ? '#e9c46a' : '#a8642e'); if (Math.abs(i) === 12) tip.push(u); }
      w = k ? s : at(h, d, -2.5); p.line(tip[0][0], tip[0][1], w[0], w[1], '#fff6e0'); p.line(w[0], w[1], tip[1][0], tip[1][1], '#fff6e0');
      if (q.nock) { p.line(s[0], s[1], h[0] + d[0] * 9, h[1] + d[1] * 9, '#c9955a'); p.poly([at(h, d, 8, -2), at(h, d, 13, 0), at(h, d, 8, 2)], '#f4f8ff'); p.rect(s[0] - 1, s[1] - 1, 3, 2, '#eafff2'); }
    },
    lastik: function (p, h, d, q, s) {   // a forked stick and red rubber
      var y = [0, -1], a = [h[0] + 3, h[1] - 6], b = [h[0] - 2, h[1] - 6], w = q.pull ? s : [h[0] - 1, h[1] - 1];
      if (y) { p.line(h[0], h[1] + 4, h[0], h[1] - 2, '#9a6236', 2); p.line(h[0], h[1] - 2, a[0], a[1], '#9a6236', 2); p.line(h[0], h[1] - 2, b[0], b[1], '#b97a48', 2); }
      p.line(a[0], a[1], w[0], w[1], '#e0463c'); p.line(b[0], b[1], w[0], w[1], '#ff7a6a'); if (q.nock) { p.ell(s[0], s[1], 2, 2, '#8d8a94'); p.px(s[0] - 1, s[1] - 1, '#dcd8e2'); }
    }
  };

  // ------------------------------------------------------------------ the person
  function lighter(c, k) { return '#' + [1, 3, 5].map(function (i) { var v = parseInt(c.substr(i, 2), 16); return ('0' + Math.round(v + ((k > 0 ? 255 : 0) - v) * Math.abs(k)).toString(16)).slice(-2); }).join(''); }
  var HAIR = [{ a: '#3e2731', b: '#5d3a3c', c: '#7a4c46' }, { a: '#d9541e', b: '#f77622', c: '#feae34' }, { a: '#5a3030', b: '#733e39', c: '#b86f50' }, { a: '#a22633', b: '#e43b44', c: '#ff7a6c' }];
  function person(look) {   // the colours of somebody: LC.Avatar's numbers, the same as in the story
    var id = LC.Avatar.valid(look), q = LC.Avatar.decode(id), O = LC.Art.outfitFor(id);
    return { hair: q[0], H: HAIR[q[0]], shirt: O[0], shirtD: O[1], shirtL: lighter(O[0], 0.32), leg: O[2], legD: O[3], legL: lighter(O[2], 0.28), skin: O[4], dark: O[5], light: lighter(O[4], 0.26), blush: lighter(O[4], 0.1) };
  }
  function tail(p, L, x, y, h) {   // what hangs behind the head: a long pony tail
    if (L.hair !== 1) return;
    p.poly([[x - 6, y - 7], [x - 12 - h, y - 8], [x - 15 - h, y - 3], [x - 14 - h * 1.3, y + 6], [x - 11 - h, y + 11], [x - 10 - h * 0.6, y + 4], [x - 9, y - 1]], L.H.a);
    p.poly([[x - 7, y - 7], [x - 11 - h, y - 7], [x - 13 - h, y - 2], [x - 12 - h * 1.2, y + 4], [x - 10 - h * 0.6, y - 1]], L.H.b); p.line(x - 10 - h * 0.7, y - 6, x - 12 - h, y - 1, L.H.c);
  }
  function nape(p, L, x, y, k) {   // the same head from behind
    var H = L.H; p.rect(x - 2, y + 5, 5, 2, L.dark);
    if (L.hair === 3) p.poly([[x - 8, y + 4], [x - 10 - k, y - 1], [x - 8, y - 3], [x - 10, y - 8], [x - 6, y - 7], [x - 5, y - 12], [x - 1, y - 9], [x + 1, y - 13], [x + 4, y - 9], [x + 8, y - 11], [x + 7, y - 6], [x + 10, y - 5], [x + 8, y - 1], [x + 9, y + 3], [x + 4, y + 5], [x - 4, y + 5]], H.a);
    else p.ell(x, y - 1.6, 8, 7.4, H.a);
    p.ell(x - 0.4, y - 2.4, 6.8, 6.2, H.b); p.line(x - 4, y - 6, x + 2, y - 7, H.c); p.line(x - 5, y, x - 4, y + 3, H.a); p.line(x, y - 1, x, y + 4, H.a); p.line(x + 4, y, x + 4, y + 3, H.a);
    if (L.hair === 1) { p.poly([[x - 3, y - 7], [x + 3, y - 7], [x + 4, y + 4], [x + 1, y + 13], [x - 3, y + 6]], H.b); p.line(x - 1, y - 5, x, y + 9, H.c); p.line(x + 3, y - 4, x + 3, y + 5, H.a); p.rect(x - 2, y - 8, 5, 2, L.shirt); }
  }
  function head(p, L, x, y, q) {   // round (x, y), the middle of the face
    var H = L.H, h = q.hs || 0, k = Math.round(h * 0.5), m = q.e ? 'ouch' : q.m, c = q.c || 0;
    function eye(ex) { if (q.blank) return; p.rect(ex, y - 1, 2, 4, E); p.px(ex, y - 1, '#ffffff'); }   // blank: the story paints them itself, on a smaller picture
    if (q.back) return nape(p, L, x, y, k);
    if (L.hair === 0) { p.ell(x - 1, y - 1.6, 7.6, 7, H.a); p.rect(x - 8, y - 1, 4, 5, H.a); }
    else if (L.hair === 1) { p.ell(x - 1, y - 2, 8, 7.4, H.a); p.rect(x - 8, y, 4, 5, H.a); }
    else if (L.hair === 2) { p.ell(x - 1, y - 2, 8.2, 7.4, H.a); p.rect(x - 9, y - 1, 5, 5, H.a); }
    else p.poly([[x - 6, y + 5], [x - 10 - k, y + 4], [x - 8, y + 1], [x - 12 - k, y - 1], [x - 8, y - 3], [x - 12 - k, y - 7], [x - 7, y - 7], [x - 8 - k, y - 12], [x - 3, y - 9], [x - 2 - k, y - 14], [x + 1, y - 9], [x + 4 - k, y - 13], [x + 5, y - 8], [x + 9 - k, y - 10], [x + 7, y - 4], [x + 6, y + 1]], H.a);
    p.ell(x + 0.6, y + 0.9, 6.4, 5.7, L.skin); p.rect(x - 2, y + 6, 6, 1, L.dark); p.rect(x - 5, y + 1, 2, 3, L.skin); p.px(x - 4, y + 2, L.dark); p.line(x + 2, y - 3, x + 5, y - 3, L.light);
    // the fringe, as in the story
    if (L.hair === 0) {
      p.poly([[x - 8, y + 2], [x - 8, y - 4], [x - 5, y - 8], [x + 1, y - 9], [x + 6, y - 7], [x + 8, y - 3], [x + 6, y - 2], [x + 2, y - 4], [x - 2, y - 2], [x - 4, y + 2]], H.a);
      p.poly([[x - 3, y - 7], [x + 2, y - 8], [x + 6, y - 6], [x + 5, y - 5], [x, y - 5]], H.b); p.line(x - 1, y - 7, x + 3, y - 7, H.c);
    } else if (L.hair === 1) {
      p.poly([[x - 9, y + 2], [x - 9, y - 4], [x - 5, y - 9], [x + 2, y - 10], [x + 7, y - 7], [x + 9, y - 2], [x + 7, y], [x + 4, y - 3], [x - 1, y - 2], [x - 4, y + 1], [x - 5, y + 5], [x - 8, y + 5]], H.b);
      p.poly([[x - 6, y - 6], [x - 1, y - 9], [x + 4, y - 8], [x + 1, y - 6], [x - 4, y - 4]], H.c); p.line(x - 7, y - 1, x - 7, y + 4, H.a); p.line(x + 3, y - 4, x + 7, y - 2, H.a);
      p.poly([[x - 8, y - 6], [x - 10 - k, y - 10], [x - 5 - k, y - 13], [x - 2, y - 9]], H.b); p.line(x - 8 - k, y - 9, x - 5 - k, y - 11, H.c); p.rect(x - 9, y - 7, 3, 2, L.shirt);   // the knot, and its band
    } else if (L.hair === 2) {
      p.line(x - 2, y - 8, x - 3 - k, y - 12, H.a, 2); p.line(x + 2, y - 9, x + 3 - k, y - 12, H.a, 2);   // two hairs that will not lie down
      p.poly([[x - 9, y + 2], [x - 9, y - 4], [x - 5, y - 8], [x + 1, y - 10], [x + 7, y - 7], [x + 9, y - 2], [x + 8, y], [x + 4, y - 1], [x, y - 2], [x - 4, y], [x - 5, y + 3]], H.b);
      p.line(x - 3, y - 8, x + 3, y - 4, H.c, 2); p.line(x - 7, y - 5, x - 3, y - 3, H.c); p.line(x - 8, y + 1, x - 8, y - 3, H.a); p.line(x + 1, y - 2, x + 8, y - 1, H.a);
    } else {
      p.poly([[x - 7, y + 3], [x - 7, y - 4], [x - 4, y - 9], [x + 3, y - 9], [x + 7, y - 6], [x + 9, y - 2], [x + 6, y - 3], [x + 4, y], [x + 2, y - 3], [x - 1, y], [x - 3, y - 2], [x - 4, y + 3]], H.b);
      [[-6, -6, -9 - k, -6], [-4, -8, -6 - k, -11], [0, -9, -1 - k, -13], [4, -8, 4 - k, -11]].forEach(function (o) { p.line(x + o[0], y + o[1], x + o[2], y + o[3], H.b, 2); }); p.line(x - 3, y - 7, x + 2, y - 7, H.c); p.line(x + 3, y - 6, x + 5, y - 5, H.c); p.line(x - 1, y - 9, x - 1 - k, y - 12, H.c);
    }
    if (q.front) {
      // Frame both cheeks evenly under the fringe when looking straight ahead.
      p.rect(x - 7, y - 4, 15, 7, H.a);
      p.rect(x - 5, y - 2, 11, 7, L.skin);
      p.rect(x - 4, y + 5, 9, 1, L.skin);
      p.rect(x - 3, y + 6, 7, 1, L.dark);
      p.rect(x - 7, y + 1, 2, 2, L.skin); p.rect(x + 6, y + 1, 2, 2, L.skin);
      p.line(x - 5, y - 2, x - 2, y - 3, H.a);
      p.line(x + 5, y - 2, x + 2, y - 3, H.a);
      p.px(x - 4, y + 3, '#ee8f72'); p.px(x + 5, y + 3, '#ee8f72');
      p.rect(x - 1, y + 4, 3, 2, '#8a3a34');
      return;
    }
    if (m === 'ouch') { p.line(x, y, x + 2, y + 1, E); p.line(x, y + 2, x + 2, y + 1, E); p.line(x + 6, y, x + 5, y + 1, E); p.line(x + 6, y + 2, x + 5, y + 1, E); p.rect(x + 2, y + 4, 3, 2, '#7a2e2c'); return; }
    eye(x + 1); if (m === 'aim' || m === 'blow') p.line(x + 5, y + 2, x + 6, y + 1, E); else eye(x + 5);   // one eye shut to aim
    if (m === 'fight') { p.rect(x, y - 3, 3, 1, H.a); p.rect(x + 5, y - 3, 2, 1, H.a); }
    p.px(x - 1, y + 3, '#ee8f72'); p.px(x, y + 3, '#ee8f72');
    if (c) { p.ell(x + 3.6, y + 4, 2 + c * 0.5, 1.6 + c * 0.4, L.light); p.rect(x + 2, y + 4, 2, 1, '#ee8f72'); }
    else if (m === 'blow') p.rect(x + 5, y + 4, 2, 2, '#7a2e2c');
    else if (m === 'glad') { p.rect(x + 2, y + 4, 4, 1, '#ffffff'); p.rect(x + 2, y + 5, 3, 1, '#8a3a34'); }
    else p.rect(x + 3, y + 4, m === 'fight' ? 3 : 2, 1, '#8a4a3a');
  }
  function arc(p, x, y, from, to, r, flat) {   // the bright trail of a blow, brightest where it ends
    for (var i = 0, n = Math.abs(to - from) / 0.05; i <= n; i++) {
      var k = i / n, a = from + (to - from) * k, c = k > 0.6 ? '#ffffff' : k > 0.25 ? '#fff0c0' : '#ffd58a', px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * (flat ? 0.45 : 0.8);
      p.px(px, py, c); if (k > 0.35) p.px(px - Math.cos(a), py - Math.sin(a), c); if (k > 0.75) p.px(px - Math.cos(a) * 2, py - Math.sin(a) * 2, '#ffe9a8');
    }
  }
  // Facing the camera or walking away. The straps cross on the back of the overalls.
  function overalls(p, L, x, y, back) {
    p.rect(x - 5, y, 11, 9, L.shirt);
    p.rect(x - 5, y + 6, 11, 4, L.leg);
    p.rect(x - 5, y + 9, 11, 1, L.legD);
    [-1, 1].forEach(function (side) {
      p.line(x + side * 3, y, x + side * (back ? -3 : 3), y + 6, L.leg, 2);
    });
    if (!back) {
      p.rect(x - 3, y + 3, 7, 4, L.leg);
      p.rect(x - 1, y + 5, 3, 1, L.legL);
      p.px(x - 3, y + 3, '#ffd98a'); p.px(x + 3, y + 3, '#ffd98a');
    }
  }
  // The planted foot stays on the baseline while the other knee rises and passes it.
  function walker(L, q) {
    var s = sheet(W, H), x = CX, ground = FLOOR - 1, y = ground - 16 - q.rise;
    var swing = q.swing;
    if (q.front) s.eyes = [[x - 4, y - 6], [x + 2, y - 6]];
    function arm(p, side) {
      var forward = side * swing, u = x + side * (q.carry ? 12 : 7);
      var hand = y + (q.carry ? -16 : 10 - Math.round(Math.abs(forward) * 3));
      var elbow = y + (q.carry ? -7 : 6 - Math.round(Math.abs(forward) * 2));
      p.line(x + side * 4, y + 1, u, elbow, forward < 0 ? L.shirtD : L.shirt, 4);
      var hx = q.carry ? x + side * 8 : u - side * Math.round(forward * 2);
      p.line(u, elbow, hx, hand, forward < 0 ? L.dark : L.skin, 3);
      p.rect(hx - 1, hand - 1, 3, 3, forward < 0 ? L.skin : L.light);
    }
    s.layer(function (p) {
      [-1, 1].forEach(function (side) {
        var lift = side < 0 ? q.left : q.right, foot = ground - lift;
        var u = x + side * 3, knee = u + (lift >= 3 ? side : 0);
        p.line(u, y + 8, knee, foot - 4, lift ? L.legD : L.leg, 4);
        p.line(knee, foot - 4, u, foot - 2, L.legD, 3);
        p.rect(u - 2, foot - 2, 5, 3, BOOT);
        p.rect(u - 2, foot, 5, 1, BOOT2);
        if (q.back && lift > 1) p.rect(u - 1, foot - 1, 3, 1, '#946144');
        else if (q.front) p.rect(u - 1, foot - 2, 2, 1, '#b98252');
        if (q.carry || side * swing < 0) arm(p, side);
      });
      overalls(p, L, x, y, q.back);
    });
    s.layer(function (p) { head(p, L, x, y - 6, q); });
    if (!q.carry) s.layer(function (p) {
      if (swing <= 0) arm(p, -1);
      if (swing >= 0) arm(p, 1);
    });
    return s;
  }
  // Looking along the bicycle frame. Both wrists stay on the grips as the knees alternate.
  function cyclist(L, q) {
    var s = sheet(W, H), x = CX, y = FLOOR - 17, back = q.back;
    if (!back) s.eyes = [[x - 4, y - 6], [x + 2, y - 6]];
    s.layer(function (p) {
      [-1, 1].forEach(function (side) {
        var u = x + side * 6, lift = side === q.pedal ? 4 : 0;
        p.line(x + side * 3, y + 8, u, y + 11 - lift, L.leg, 4);
        p.line(u, y + 11 - lift, u, y + 15 - lift, L.legD, 3);
        p.rect(u - 2, y + 14 - lift, 5, 3, BOOT);
        p.rect(u - 2, y + 16 - lift, 5, 1, BOOT2);
        p.line(x + side * 4, y + 1, x + side * 9, y + 4, L.shirtD, 4);
        p.line(x + side * 9, y + 4, x + side * 8, y + 7, L.skin, 3);
        p.rect(x + side * 8 - 1, y + 6, 3, 3, L.light);
      });
      overalls(p, L, x, y, q.back);
    });
    s.layer(function (p) { head(p, L, x, y - 6, q); });
    return s;
  }
  function draw(weapon, L, q) {
    if (q.onFoot) return walker(L, q);
    if (q.pedal) return cyclist(L, q);
    var s = sheet(W, H), b = q.b || 0, l = q.l || 0, g = FLOOR - 1 - (q.y || 0), hip = g - 8 + Math.min(b, 6), sy = hip - 8 + Math.max(0, b - 6), x = CX + Math.round(l / 2), sx = CX + l, nod = q.nod || [b > 7 ? 1 : 0, b > 7 ? 1 : 0], i;
    var bow = weapon === 'panah' || weapon === 'lastik', held = (q.tool || weapon !== 'silat') && Array.isArray(q.w), len = held ? Math.hypot(q.w[0], q.w[1]) || 1 : 1, d = held ? [q.w[0] / len, q.w[1] / len] : [1, 0];
    var n = [sx + q.n[0], sy + q.n[1]], r = [sx + q.r[0], sy + q.r[1]], grip = bow ? r : n, hx = sx + 1 + nod[0], hy = sy - 6 + nod[1];
    if (q.two && held && !bow) { var along = (r[0] - n[0]) * d[0] + (r[1] - n[1]) * d[1]; r = [Math.round(n[0] + d[0] * along), Math.round(n[1] + d[1] * along)]; }   // the far hand lies on the shaft
    function arm(p, from, to, c, sleeve, hand, side) {
      var e = joint(from, to, 5.4, side); p.line(from[0], from[1], e[0], e[1], c, 3); p.line(e[0], e[1], to[0], to[1], c, 2);
      p.line(from[0], from[1], from[0] + (e[0] - from[0]) * 0.8, from[1] + (e[1] - from[1]) * 0.8, sleeve, 4); p.rect(Math.round(to[0]) - 1, Math.round(to[1]) - 1, 3, 3, hand);
    }
    function leg(p, from, f, cloth, boot) {
      var foot = [CX + f[0], g - f[1]], a = [from, hip], e = [foot[0], foot[1] - 2], k = joint(a, e, 4.2, 'front'); k[1] = Math.min(k[1], g - 2);
      p.line(a[0], a[1], k[0], k[1], cloth, 4); p.line(k[0], k[1], e[0], e[1], cloth, 3); p.rect(foot[0] - 2, foot[1] - 2, 5, 3, boot); p.rect(foot[0] + 2, foot[1] - 1, 2, 2, boot);
    }
    s.eyes = [[hx + 1, hy], [hx + 5, hy]];
    var gear = held && (q.tool || GEAR[weapon]), high = q.two && r[1] < sy - 6;   // both hands over the head: the far arm goes behind it
    s.layer(function (p) {   // 1: what is on the back, and the far arm unless it holds something in front
      if (weapon === 'panah' || weapon === 'seligi' || weapon === 'sumpit') {   // a quiver
        p.line(sx - 6, sy + 8, sx - 10, sy - 1, '#7a4a2c', 4); p.line(sx - 7, sy + 7, sx - 11, sy - 1, '#a86c40'); var tall = weapon === 'seligi' ? 9 : 4;
        [-12, -9].forEach(function (u, j) { p.line(sx + u + 1, sy - 1, sx + u - 1, sy - 1 - tall - j, '#f2cc7e'); p.rect(sx + u - 2, sy - 2 - tall - j, 2, 2, weapon === 'seligi' ? '#f4f8ff' : j ? '#eafff2' : '#d23c34'); });
      }
      tail(p, L, hx, hy, Math.round((q.hs || 0) * 0.8));
      if (!bow && (!q.two || high)) arm(p, [sx + 3, sy + 2], r, L.dark, L.shirtD, L.dark, 'down');
    });
    s.layer(function (p) {   // 2: legs, shirt, dungarees
      leg(p, x - 2, q.f[0], L.legD, BOOT2); leg(p, x + 2, q.f[1], L.leg, BOOT);
      p.poly([[sx - 5, sy], [sx + 5, sy], [x + 5, hip], [x - 5, hip]], L.shirt); p.line(sx - 5, sy + 1, x - 5, hip - 1, L.shirtD, 2); p.rect(sx, sy, 4, 1, L.shirtL);
      p.poly([[x - 5, hip - 3], [x + 6, hip - 3], [x + 6, hip + 1], [x - 5, hip + 1]], L.leg);
      if (q.back) { p.line(sx - 3, sy, x + 3, hip - 3, L.leg, 2); p.line(sx + 3, sy, x - 3, hip - 3, L.leg, 2); p.line(x - 5, hip + 1, x + 5, hip + 1, L.legD); return; }   // the straps cross on the back
      p.poly([[sx - 1, sy + 3], [sx + 5, sy + 3], [x + 6, hip - 2], [x - 1, hip - 2]], L.leg);   // the bib
      p.line(sx, sy, sx, sy + 3, L.leg); p.line(sx + 4, sy, sx + 4, sy + 3, L.leg); p.px(sx, sy + 3, '#ffd98a'); p.px(sx + 4, sy + 3, '#ffd98a'); p.rect(sx + 1, sy + 5, 3, 1, L.legL); p.line(x - 5, hip + 1, x + 5, hip + 1, L.legD);
    });
    s.layer(function (p) { p.line(sx + 1, sy, hx, sy - 1 + nod[1], L.dark, 3); head(p, L, hx, hy, q); });
    if (bow) { s.layer(function (p) { arm(p, [sx + 3, sy + 2], r, L.dark, L.shirtD, L.dark, 'down'); }); if (gear) s.layer(function (p) { gear(p, r, d, q, n); p.rect(r[0] - 1, r[1] - 1, 3, 3, L.skin); }); }
    else if (q.two && !high) s.layer(function (p) { arm(p, [sx + 3, sy + 2], r, L.dark, L.shirtD, L.dark, 'down'); });
    if (gear && !bow) s.layer(function (p) { gear(p, n, d, q); if (q.two) p.rect(r[0] - 1, r[1] - 1, 3, 3, L.skin); });
    s.layer(function (p) {
      arm(p, [sx - 1, sy + 2], n, L.skin, L.shirt, L.light, bow || q.m === 'aim' ? 'back' : 'down');
      if (weapon === 'silat' && !q.bare && !q.tool) { p.rect(n[0] - 2, n[1] - 1, 4, 3, '#fff6e6'); p.rect(n[0] + 1, n[1] - 1, 2, 3, L.light); }   // cloth round the knuckles
    });
    s.layer(function (p) {   // a little air
      var end = weapon === 'silat' || !held ? [n[0] + 5, n[1]] : at(grip, d, END[weapon]), c = weapon === 'tongkat' ? ['#fffbe0', '#ffd24a'] : ['#fffdf0', '#ffe9b0'];
      s.tip = [end[0] - CX, end[1] - FLOOR];
      if (q.arc) arc(p, sx, sy + 5, q.arc[0], q.arc[1], q.arc[2], q.flat);
      if (q.dash) for (i = 0; i < 4; i++) p.line(sx - 14 - i % 2 * 5, sy - 6 + i * 6, sx - 22 - i % 2 * 5, sy - 6 + i * 6, i % 2 ? '#fff0c0' : '#ffffff');
      if (q.pow) { var u = q.pow === 2 ? [r[0] + 4, r[1]] : q.pow === 3 ? [CX + q.f[1][0] + 4, g - q.f[1][1]] : end; p.px(u[0] + 2, u[1] - 4, '#fff3c0'); p.px(u[0] + 3, u[1] + 3, '#fff3c0'); p.rect(u[0] + 2, u[1] - 1, 2, 2, '#ffd166'); }
      if (q.air) for (i = -1; i < 2; i++) p.line(end[0] + 2 + d[0] * 2, end[1] + i * (2 + q.air), end[0] + 4 + q.air * 2 - Math.abs(i) * 2 + d[0] * 2, end[1] + i * (3 + q.air), c[i ? 1 : 0]);
      if (q.dust) for (i = 0; i < 5 + q.dust * 2; i++) p.rect(end[0] - 6 + i * 3, g - 1 - (i % 3) * 2, 2, 2, i % 2 ? '#e6c583' : '#b98757');
      if (q.glow) [[-8, -20], [10, -17], [-11, -8], [14, -7], [2, -26], [-13, 2], [16, 3]].slice(0, 3 + q.glow * 2).forEach(function (o, j) { p.rect(sx + o[0], sy + o[1], 1 + j % 2, 1 + j % 2, j % 2 ? '#fff6c8' : '#ffd166'); });
    }, false);
    return s;
  }
  function face(L) { var f = sheet(24, 24); f.layer(function (p) { head(p, L, 12, 15, { m: 'glad' }); }); return f; }

  // ------------------------------------------------------------------ the pages: one for each look with its weapon
  var HOLD = 4, pages = [], tick = 0, KEEP = {};   // HOLD: so many that nobody needs just now. KEEP: who is in the match, and who is in the room
  // Other heroes with a page of their own: LC.MobaCast.heroes (moba-art-cast.js)
  function part(kind) { if (LC.HeroArt && LC.HeroArt.has(kind)) return null; if (LC.MobaCast && LC.MobaCast.heroes[kind]) return { cast: LC.MobaCast.heroes[kind] }; var q = /^wira_([a-z]+)_(\d+)$/.exec(kind || ''); return q && POSES[q[1]] ? { weapon: q[1], look: +q[2] } : null; }
  function whose(frame) {   // the hero whose page a picture is on, or nothing
    if (frame.lastIndexOf('wira_', 0) === 0) return frame.split('_', 3).join('_');
    var k = frame.split('_', 1)[0]; return LC.MobaCast.heroes[k] && !(LC.HeroArt && LC.HeroArt.has(k)) && !/_(face|card)$/.test(frame) ? k : null;
  }
  function kept(kind) { for (var who in KEEP) if (KEEP[who].indexOf(kind) >= 0) return true; return false; }
  function ensure(scene, kind) {   // paints it if it is not there. Any other hero: nothing to do
    var q = part(kind), tex = scene.textures.get('moba'), wide = 2048, page, c, ctx, x = 1, y = 1, list, names;
    if (!q || !scene.textures.exists('moba')) return false;
    page = pages.find(function (o) { return o.kind === kind && o.tex === tex; });
    if (page) { page.at = ++tick; return true; }
    pages = pages.filter(function (o) { return o.tex === tex; });
    var idle = pages.filter(function (o) { return !kept(o.kind); }).sort(function (a, b) { return a.at - b.at; });
    list = MV.frames(kind, q.cast ? q.cast.poses : POSES[q.weapon]); names = [];
    var tall = Math.ceil((list.length + 1) / Math.floor(wide / (W + 1))) * (H + 1) + 2;
    if (idle.length >= HOLD) page = idle.find(function (o) { return o.c.height >= tall; });   // a page that is too short would lose the last pictures
    if (page) { page.names.forEach(function (n) { tex.remove(n); }); }
    if (!page) { c = document.createElement('canvas'); c.width = wide; c.height = tall; page = { tex: tex, c: c, n: tex.source.length }; tex.source.push(new Phaser.Textures.TextureSource(tex, c, wide, c.height)); pages.push(page); }
    ctx = page.c.getContext('2d', { willReadFrequently: true }); ctx.clearRect(0, 0, wide, page.c.height);
    var L = q.cast ? null : person(q.look), spots = [];
    list.forEach(function (o) {
      if (x + W + 1 > wide) { x = 1; y += H + 1; }
      var pic = L ? draw(q.weapon, L, o[1]) : q.cast.draw(o[1]);
      if (pic.tip) A.tips[o[0]] = pic.tip;
      pic.put(ctx, x, y); spots.push([o[0], x, y, W, H]); A.anchor[o[0]] = FLOOR / H; x += W + 1;
    });
    if (x + 25 > wide) { x = 1; y += H + 1; }
    if (L) { face(L).put(ctx, x, y); spots.push([kind + '_face', x, y, 24, 24]); A.height[kind] = A.height.wira; }
    page.kind = kind; page.at = ++tick; page.names = spots.map(function (o) { return o[0]; });
    tex.source[page.n].update();
    spots.forEach(function (o) { tex.add(o[0], page.n, o[1], o[2], o[3], o[4]); });
    return true;
  }

  // ------------------------------------------------------------------ what they shoot, and the icons
  function shaft(p, x, y, len, tip) { p.rect(x + 3, y, len, 1, '#ffe9b0'); p.rect(x + 3, y + 1, len, 1, '#a8702f'); p.poly([[x + 2 + len, y - 2], [x + 8 + len, y + 1], [x + 2 + len, y + 4]], tip); }
  var PROPS = {
    anakpanah: [24, 9, function (p) { shaft(p, 1, 3, 12, '#f4f8ff'); p.poly([[1, 1], [6, 3], [6, 5], [1, 7], [3, 4]], '#eafff2'); p.line(2, 2, 5, 3, '#d23c34'); }],
    guli: [9, 9, function (p) { p.ell(4.5, 4.5, 3.2, 3.2, '#8d8a94'); p.ell(3.8, 3.6, 1.6, 1.4, '#dcd8e2'); }],
    seligi: [30, 10, function (p) { shaft(p, 2, 4, 18, '#f4f8ff'); p.rect(12, 3, 2, 4, '#7d4e24'); p.poly([[1, 1], [6, 4], [6, 6], [1, 9]], '#46994e'); }],
    cahaya: [15, 15, function (p) { p.ell(7.5, 7.5, 5, 5, '#ffb62e'); p.ell(7.5, 7.5, 3.6, 3.6, '#ffe57a'); p.ell(7, 7, 2, 2, '#fffef0'); p.rect(7, 0, 1, 2, '#fff2a8'); p.rect(7, 13, 1, 2, '#fff2a8'); p.rect(0, 7, 2, 1, '#fff2a8'); p.rect(13, 7, 2, 1, '#fff2a8'); }]
  };
  var ICONS = {}, DIAG = [0.7071, -0.7071];
  ['keris', 'parang', 'tombak', 'gada', 'sumpit', 'seligi', 'tongkat'].forEach(function (k) {
    ICONS['w_' + k] = function (p) { var back = { keris: 7, parang: 8, tombak: 7, gada: 7, sumpit: 9, seligi: 7, tongkat: 4 }[k]; GEAR[k](p, [11 - DIAG[0] * back + (k === 'tombak' ? 1 : 0), 11 - DIAG[1] * back - (k === 'tombak' ? 1 : 0)], DIAG, {}); };
  });
  ICONS.w_silat = function (p) { p.rect(5, 6, 12, 9, '#d79a68'); p.rect(5, 6, 12, 2, '#efbf92'); [8, 11, 14].forEach(function (x) { p.rect(x, 6, 1, 6, '#9a6238'); }); p.rect(4, 10, 4, 5, '#e0a878'); p.rect(6, 15, 10, 5, '#fff6e6'); p.rect(6, 17, 10, 1, '#d8c8b0'); };
  ICONS.w_panah = function (p) { GEAR.panah(p, [11, 10], [0.7071, -0.7071], { pull: 1, nock: 1 }, [4, 17]); };
  ICONS.w_lastik = function (p) { p.line(11, 20, 11, 12, '#9a6236', 3); p.line(11, 12, 5, 4, '#9a6236', 3); p.line(11, 12, 17, 4, '#b97a48', 3); p.line(5, 4, 11, 9, '#e0463c', 2); p.line(17, 4, 11, 9, '#ff7a6a', 2); p.ell(11, 9, 2.6, 2.6, '#8d8a94'); p.px(10, 8, '#ffffff'); };
  Object.keys(POSES).forEach(function (k) { ICONS['hit_wira_' + k] = ICONS['w_' + k]; });
  ICONS.w_near = function (p) { GEAR.parang(p, [7, 16], [0.62, -0.78], {}); p.line(4, 5, 9, 3, '#ffe08a', 2); p.line(3, 10, 5, 8, '#ffe08a'); };
  ICONS.w_far = ICONS.w_panah;

  A.add({ poses: {}, draw: null, portrait: null, props: PROPS, icons: ICONS, height: { wira: 34 } });
  A.pen = { sheet: sheet, picture: picture, lighter: lighter, kit: kit, shots: shots, steps: steps, GEAR: GEAR, POSES: POSES, at: at, seg: seg, dot: dot, arc: arc, W: W, H: H, CX: CX, FLOOR: FLOOR, ST: ST, W1: W1, W2: W2 };   // for moba-art-cast.js
  A.wira = {
    part: part, ensure: ensure, whose: whose, weapons: Object.keys(POSES),
    keep: function (scene, who, kinds) { A.whole(this.keeping(scene, who, kinds)); },   // who: 'match', 'room', or 'next' for a match that is being made ready
    keeping: function* (scene, who, kinds) { KEEP[who] = kinds.filter(part); for (var i = 0; i < KEEP[who].length; i++) { ensure(scene, KEEP[who][i]); yield (i + 1) / KEEP[who].length; } },   // the same, one hero at a time
    // small pictures by themselves, for the page where you change your look: only a face, or somebody who stands there
    small: function (scene, look, weapon) {
      var key = 'wira_small_' + look + '_' + (weapon || 'face');
      if (!scene.textures.exists(key)) scene.textures.addCanvas(key, weapon ? this.paint(weapon, look, POSES[weapon].stand[0]) : this.face(look));
      return key;
    },
    foot: FLOOR / H, paint: function (weapon, look, pose) { var s = draw(weapon, person(look), pose), c = picture(s, W, H); c.eyes = s.eyes; return c; }, face: function (look) { return picture(face(person(look)), 24, 24); }, poses: POSES
  };
})(window.LC);
