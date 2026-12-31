/* Lima Pendekar: the pictures of Titian Pelangi, the rainbow bridge that brings a team home: a column of light made of
 * coloured strands, its white heart, the pool of light on the ground and the songket pattern that it leaves there.
 * They are drawn pixel by pixel into a texture of their own ('moba_titian'), because light is laid over the field in
 * another way than the rest. scenes/MobaBridge.js moves them. The colours, in order, are LC.MobaArt.bow. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  // red, orange, gold, green, water, blue, violet: a little towards the colours of the game
  var BOW = [0xe8456a, 0xf58a3c, 0xffd24a, 0x6fd672, 0x4fd0e0, 0x5a86f4, 0xb064ec], RGB = BOW.map(function (n) { return [n >> 16 & 255, n >> 8 & 255, n & 255]; });
  var WIDE = 60, TALL = 128, HEART = 18, FOOT = 15, MARK = 128, SEAR = 44;   // the strands repeat every TALL pixels
  function part01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function mix(a, b, k) { return [0, 1, 2].map(function (i) { return a[i] + (b[i] - a[i]) * k; }); }
  function hash(a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }
  function hue(v) { v = part01(v) * 6; var i = Math.min(5, Math.floor(v)); return mix(RGB[i], RGB[i + 1], v - i); }   // 0 to 1, from red to violet
  function round(v) { return hue(Math.abs((v % 1 + 1) % 1 * 2 - 1)); }   // the same, there and back again, for something that closes
  // light that runs down a strand: smooth, and the same again after TALL pixels
  function run(strand, y, cells) { var q = y / TALL * cells, i = Math.floor(q), f = q - i, k = f * f * (3 - 2 * f); return hash(strand, i % cells) * (1 - k) + hash(strand, (i + 1) % cells) * k; }
  function step(v, n) { return Math.round(v * n) / n; }   // few steps, as in the rest of the pixel art
  function plate(w, h, f) {   // f(x, y) gives [r, g, b, how much of it: 0 to 1] or null
    var c = document.createElement('canvas'), g, d, x, y, q, i; c.width = w; c.height = h; g = c.getContext('2d'); d = g.createImageData(w, h);
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { q = f(x, y); if (!q) continue; i = (y * w + x) * 4; d.data[i] = q[0]; d.data[i + 1] = q[1]; d.data[i + 2] = q[2]; d.data[i + 3] = part01(q[3]) * 255; }
    g.putImageData(d, 0, 0); return c;
  }
  var WHITE = [255, 255, 255], CREAM = [255, 250, 232], DEEP = [44, 26, 82];

  // the column: strands of two pixels, the colours side by side, light and dark running along them, and a thin white middle
  function column(x, y) {
    var u = (x + 0.5 - WIDE / 2) / (WIDE / 2), s = Math.floor(x / 2), far = Math.abs(u), a = run(s, y, 4), b = run(s + 60, y, 8);
    var c = hue(u * 0.5 + 0.5 + (hash(s, 9) - 0.5) * 0.16);
    c = mix(mix(c, DEEP, part01(0.5 - a) * 0.9), WHITE, part01(0.5 - far * 3.4) + part01(b - 0.55) * 1.3);
    return c.concat(step(far > 0.9 ? 0.4 : far > 0.8 ? 0.7 : 0.8 + 0.2 * a, 10));
  }
  function foot(x, y) {   // its round lower end
    var u = (x + 0.5 - WIDE / 2) / (WIDE / 2), s = Math.floor(x / 2), far = Math.abs(u); if ((y + 0.5) / FOOT > Math.sqrt(Math.max(0, 1 - u * u))) return null;
    return mix(mix(hue(u * 0.5 + 0.5 + (hash(s, 9) - 0.5) * 0.16), WHITE, part01(0.86 - far * 2.5) + 0.12 * hash(s, 3)), DEEP, 0.2 * y / FOOT).concat(far > 0.9 ? 0.5 : far > 0.8 ? 0.8 : 1);
  }
  function heart(x, y) { var u = Math.abs((x + 0.5 - HEART / 2) / (HEART / 2)), s = Math.floor(x / 2) + 200, c = mix(CREAM, hue(x / HEART), 0.28 * u); return c.concat(step((1 - u * u) * (0.35 + 0.65 * run(s, y, 6)), 6)); }

  // What it draws on the ground, seen from the side, so half as high as wide. Outside in: a rim, bamboo shoots, a line, diamonds, a line and a flower with eight petals
  function pattern(x, y) {   // { on: how strongly, turn: where round the ring, r }
    var X = x + 0.5 - MARK / 2, Y = (y + 0.5 - MARK / 4) * 2, r = Math.hypot(X, Y), turn = Math.atan2(Y, X) / (Math.PI * 2) + 0.5, on = 0, f, q;
    if (r > 60 && r < 63) on = 1;
    else if (r > 45 && r <= 59) { f = Math.abs((turn * 16) % 1 - 0.5) * 2; q = (59 - r) / 14; on = f < q ? f < q - 0.42 ? 0.45 : 1 : 0; }
    else if (r > 41 && r <= 43.6) on = 1;
    else if (r > 21 && r <= 40) { f = Math.abs((turn * 12) % 1 - 0.5) * 2 + Math.abs(r - 30.5) / 9.5; on = f < 1 ? f > 0.62 ? 1 : f < 0.3 ? 1 : 0.18 : 0; }
    else if (r > 17 && r <= 19.4) on = 1;
    else if (r <= 15) { q = 15 * (0.42 + 0.58 * Math.abs(Math.cos(turn * Math.PI * 8))); on = r < q ? r < 4 ? 1 : 0.75 : 0; }
    return { on: on, turn: turn, r: r };
  }
  function mark(x, y) {   // drawn in light on dark glass
    var p = pattern(x, y), c; if (p.r >= 63) return null;
    c = round(p.turn * 2); return p.on ? mix(mix(c, DEEP, 0.55 * (1 - p.on)), WHITE, p.on > 0.9 ? 0.34 : 0.12).concat(1) : mix(DEEP, c, 0.2).concat(0.78);
  }
  function burnt(x, y) { var p = pattern(x, y), n = hash(x, y); return !p.on || n > 0.93 ? null : (n < 0.1 && p.on > 0.7 ? mix([70, 38, 34], round(p.turn), 0.6) : [44, 28, 36]).concat(0.3 + 0.42 * p.on); }
  // What Balik leaves where somebody stood: burnt into the ground, as coarse as the heroes and only a little wider than one (the owner's wish). Outside in:
  // tongues of soot, a rim, eight bamboo shoots and a flower. The light in its lines is white, to be given the colour of their aura
  function brand(x, y) {
    var X = x + 0.5 - SEAR / 2, Y = (y + 0.5 - SEAR / 4) * 2, r = Math.hypot(X, Y), turn = Math.atan2(Y, X) / (Math.PI * 2) + 0.5, on = 0;
    if (r > 16.8 && r <= 19.2) on = 1;
    else if (r > 10.5 && r <= 16.8) on = Math.abs((turn * 8 + 0.5) % 1 - 0.5) * 2 < (17.6 - r) / 7 * 0.8 ? 1 : 0;
    else if (r <= 8) on = r < 8 * (0.35 + 0.65 * Math.abs(Math.cos(turn * Math.PI * 4))) ? 1 : 0;
    return { on: on, turn: turn, r: r };
  }
  function seared(x, y) {
    var p = brand(x, y), out = 19.4 + 2.6 * hash(Math.floor(p.turn * 24), 3); if (p.r > out) return null;
    if (p.r > 19.2) return [40, 26, 30].concat(0.4);
    return p.on ? [30, 19, 26].concat(0.86) : [52, 33, 34].concat(0.5);
  }
  function ember(x, y) { var p = brand(x, y), n = hash(x, y); return !p.on || n > 0.95 ? null : (n < 0.18 ? WHITE : [206, 206, 206]).concat(n < 0.18 ? 1 : n < 0.6 ? 0.85 : 0.7); }
  // the pool of light round it: a rainbow that fades outwards
  function pool(x, y) { var r = Math.hypot(x + 0.5 - 80, (y + 0.5 - 40) * 2) / 80; return r >= 1 || r < 0.5 ? null : mix(hue(part01((0.97 - r) / 0.36)), WHITE, 0.2).concat(step(Math.pow(part01((1 - r) / 0.34), 1.2) * 0.8, 8)); }
  function glow(x, y) { var r = Math.hypot(x + 0.5 - 48, y + 0.5 - 48) / 48; return r >= 1 ? null : mix(WHITE, mix(CREAM, hue(part01((1 - r) * 1.3)), 0.6), part01((r - 0.25) / 0.6)).concat(step(Math.pow(1 - r, 1.25), 14)); }   // a round light, for the end of the tunnel

  function titian(scene) {   // made when it is first needed, and kept
    if (scene.textures.exists('moba_titian')) return 'moba_titian';
    var all = [['column', plate(WIDE, TALL, column)], ['heart', plate(HEART, TALL, heart)], ['mark', plate(MARK, MARK / 2, mark)], ['burnt', plate(MARK, MARK / 2, burnt)], ['seared', plate(SEAR, SEAR / 2, seared)], ['ember', plate(SEAR, SEAR / 2, ember)], ['pool', plate(160, 80, pool)], ['foot', plate(WIDE, FOOT, foot)], ['glow', plate(96, 96, glow)]];
    var c = document.createElement('canvas'), g, x = 0, t; c.width = all.reduce(function (n, q) { return n + q[1].width + 2; }, 0); c.height = TALL; g = c.getContext('2d');
    t = all.map(function (q) { g.drawImage(q[1], x, 0); var at = [q[0], x, q[1].width, q[1].height]; x += q[1].width + 2; return at; });
    var tex = scene.textures.addCanvas('moba_titian', c); t.forEach(function (q) { tex.add(q[0], 0, q[1], 0, q[2], q[3]); });
    return 'moba_titian';
  }

  LC.MobaArt.bow = BOW; LC.MobaArt.titian = titian; LC.MobaArt.titianSize = { wide: WIDE, heart: HEART };
  LC.MobaArt.bowRound = function (n, times) { for (var out = [], i = 0, c; i < n; i++) { c = round(i / n * times); out.push(Math.round(c[0]) << 16 | Math.round(c[1]) << 8 | Math.round(c[2])); } return out; };   // n colours that go round and close
  LC.MobaArt.add({ poses: {}, draw: null, portrait: null, props: {}, height: {}, icons: {
    // the button: a rainbow that comes down on the Tiang Seri
    titian: function (p) {
      [['#e8456a', 11], ['#f58a3c', 9.4], ['#ffd24a', 7.8], ['#6fd672', 6.2], ['#4fd0e0', 4.6], ['#5a86f4', 3]].forEach(function (q) { for (var a = 0; a <= 40; a++) { var w = Math.PI * (0.98 + a / 40 * 1.02), r = q[1]; p.rect(Math.round(11 + Math.cos(w) * r) - 1, Math.round(12 + Math.sin(w) * r) - 1, 2, 2, q[0]); } });
      p.poly([[17, 9], [22, 14], [17, 21], [12, 14]], '#fff6d6'); p.poly([[17, 11], [20, 14], [17, 18.5], [14, 14]], '#ffb52e'); p.rect(16, 12, 2, 4, '#fff6d6');
      p.rect(0, 19, 8, 3, '#8a5f48'); p.poly([[0, 19], [4, 13], [8, 19]], '#cf6a4a'); p.rect(3, 19, 2, 3, '#ffcf82');
    }
  } });
})(window.LC);
