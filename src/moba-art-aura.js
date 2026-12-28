/* Lima Pendekar: the pictures of the Lightning Crown, the aura of Bangkit. For each of the five categories a crown that grows
 * with every win, and six bolts. They are drawn pixel by pixel in the category's own colours, with a dark edge, so that
 * they can be read on sand, grass and water. scenes/MobaRise.js moves them. Other aura styles: docs/previews/aura-options.html */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var GIFTS = LC.MobaData.rise.gifts, NIGHT = [20, 16, 34], WHITE = [255, 255, 255];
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
      done: function (inks) {   // the dark edge, then the colours
        var c = document.createElement('canvas'), g, d, x, y, i, k; c.width = w; c.height = h; g = c.getContext('2d'); d = g.createImageData(w, h);
        for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
          i = y * w + x; k = a[i];
          if (!k && (x && a[i - 1] > 1 || x < w - 1 && a[i + 1] > 1 || y && a[i - w] > 1 || y < h - 1 && a[i + w] > 1)) k = 1;
          if (k) { d.data[i * 4] = inks[k][0]; d.data[i * 4 + 1] = inks[k][1]; d.data[i * 4 + 2] = inks[k][2]; d.data[i * 4 + 3] = k === 1 ? 215 : 255; }
        }
        g.putImageData(d, 0, 0); return c;
      }
    };
  }

  // three points, the middle one highest and the outer two leaning out, on a round rim. Its foot is the lowest row of the rim
  function crown(n, inks) {
    var w = 4 + n * 1.5, h = 5 + n, W = Math.ceil(w) * 2 + 7, H = Math.ceil(h * 1.15) + 7, p = plate(W, H), cx = (W - 1) / 2, y = H - 5, i, q;
    var P = [[-w, 0], [-w - 1.5, -h * 0.82], [-w * 0.5, -h * 0.36], [0, -h * 1.15], [w * 0.5, -h * 0.36], [w + 1.5, -h * 0.82], [w, 0]].map(function (o) { return [cx + o[0], y + o[1]]; });
    p.fill(P.concat([[cx + w, y + 2], [cx - w, y + 2]]), function (x, yy) { return yy < y - h * 0.5 ? 4 : 3; });
    for (i = 1; i < P.length; i++) p.line(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], 5);
    for (i = 0; i <= 40; i++) { q = i / 40 * Math.PI; p.put(cx + Math.cos(q) * w, y + 1 + Math.sin(q) * 1.6, 3); p.put(cx + Math.cos(q) * w, y + Math.sin(q) * 1.6, 5); p.put(cx + Math.cos(q) * w, y + 2 + Math.sin(q) * 1.2, 2); }
    if (n > 1) p.put(cx, y - 1, 5);   // a stone in the middle, and with three wins one on every point
    if (n > 2) [1, 3, 5].forEach(function (k) { p.put(P[k][0], P[k][1] - 1, 5); p.put(P[k][0] - 1, P[k][1], 5); p.put(P[k][0] + 1, P[k][1], 5); });
    return p.done(inks);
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

  LC.MobaArt.add({ poses: {}, draw: null, portrait: null, props: {}, icons: {}, height: {}, paint: function (add) {
    Object.keys(GIFTS).forEach(function (kind) {
      var c = rgb(GIFTS[kind].color), l = rgb(GIFTS[kind].light), pale = kind === 'speed', n, inks = [null, mix(c, NIGHT, pale ? 0.72 : 0.7), mix(c, NIGHT, pale ? 0.34 : 0.3), pale ? mix(c, [150, 175, 215], 0.34) : c, pale ? [226, 236, 252] : mix(c, l, 0.7), mix(l, WHITE, 0.6)], s;
      for (n = 1; n <= 3; n++) { s = crown(n, inks); add('aura_' + kind + '_crown' + n, s, s.height - 2); }
      for (n = 0; n < 6; n++) { s = bolt(n, inks); add('aura_' + kind + '_bolt' + n, s, 2); }
    });
  } });
})(window.LC);
