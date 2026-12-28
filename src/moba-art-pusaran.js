/* Lima Pendekar: the picture of Pusaran, the whirlwind of Sang Bualang: a funnel of wind that turns, drawn pixel by pixel in
 * eight frames. Each frame has a far side and a near side, so that whoever is caught flies between the two.
 * The rule is in moba-sim.js (whirl), scenes/MobaPusaran.js moves it. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var W = 76, H = 88, TALL = 74, FRAMES = 8, FOOT = 5, TURN = Math.PI * 2;
  var WHITE = [255, 255, 255], PALE = [216, 236, 255], SKY = [160, 200, 240], BLUE = [104, 150, 210], DEEP = [70, 108, 172], SAND = [230, 197, 131];
  function part01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function mix(a, b, k) { return [0, 1, 2].map(function (i) { return a[i] + (b[i] - a[i]) * k; }); }
  function hash(a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }
  function wide(v) { return 4.5 + 27 * Math.pow(part01(v), 1.2); }   // half its width at a height of 0 to 1
  function sway(v, f) { return Math.sin(v * 4.4 - f / FRAMES * TURN) * 3.4 * v; }
  function streak(turn, v) {   // smooth round the funnel (12 cells, closed), so that the eight frames run into each other
    var a = ((turn % 1) + 1) % 1 * 12, i = Math.floor(a), k = a - i, r = Math.floor(v * 17); k = k * k * (3 - 2 * k);
    return hash(i % 12, r) * (1 - k) + hash((i + 1) % 12, r) * k;
  }
  function pixel(x, y, f, near) {
    var v = (H - FOOT - (y + 0.5)) / TALL, R, u, ring, a, b, arm, c, k;
    if (v < -0.06 || v > 1.14) return null;
    R = wide(v); u = (x + 0.5 - W / 2 - sway(v, f)) / R;
    if (Math.abs(u) > 1) return null;
    k = Math.sqrt(1 - u * u); ring = v + (near ? 0.26 : -0.26) * R * k / TALL;   // we look at it a little from above: the near side of a ring lies lower than the far side
    if (ring < 0 || ring > 1 - 0.05 * hash(Math.floor(x / 3), f)) return null;
    a = Math.asin(u) / TURN; if (!near) a = 0.5 - a;
    arm = ring * 5 + a - f / FRAMES; arm -= Math.floor(arm);   // one band of wind that winds up it five times
    b = (arm < 0.4 ? 1 - arm : 0.28) * 0.62 + streak(a - f / FRAMES, ring) * 0.5;
    c = b > 0.78 ? WHITE : b > 0.58 ? PALE : b > 0.4 ? SKY : b > 0.25 ? BLUE : DEEP;
    if (Math.abs(u) > 0.9) c = mix(c, DEEP, 0.6);
    if (!near) c = mix(c, DEEP, 0.42);
    c = mix(c, SAND, part01(0.3 - ring) * 2.1 * (0.5 + 0.5 * hash(Math.floor(a * 40), Math.floor(ring * 30))));   // it lifts the sand
    return c.concat(near ? b > 0.58 ? 0.92 : b > 0.4 ? 0.62 : 0.3 : b > 0.4 ? 0.85 : 0.66);
  }
  function puting(scene) {   // made before the match, and kept
    var key = 'moba_pusaran', c, g, d, f, n, x, y, q, i, tex;
    if (scene.textures.exists(key)) return key;
    c = document.createElement('canvas'); c.width = W * FRAMES; c.height = H * 2; g = c.getContext('2d'); d = g.createImageData(c.width, c.height);
    for (n = 0; n < 2; n++) for (f = 0; f < FRAMES; f++) for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      q = pixel(x, y, f, !!n); if (!q) continue;
      i = ((n * H + y) * c.width + f * W + x) * 4; d.data[i] = q[0]; d.data[i + 1] = q[1]; d.data[i + 2] = q[2]; d.data[i + 3] = q[3] * 255;
    }
    g.putImageData(d, 0, 0); tex = scene.textures.addCanvas(key, c);
    for (n = 0; n < 2; n++) for (f = 0; f < FRAMES; f++) tex.add((n ? 'near' : 'far') + f, 0, f * W, n * H, W, H);
    return key;
  }
  LC.MobaArt.puting = puting; LC.MobaArt.putingSize = { frames: FRAMES, foot: 1 - FOOT / H, tall: TALL, wide: wide };
})(window.LC);
