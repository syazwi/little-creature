/* Lima Pendekar: the land. The left half is the world of water, Pasukan Sungai's river mouth: wet sand and shallow pools, a
 * boardwalk for each lane, ponds with mangroves, houses on stilts. The right half is the world of the rimba, Pasukan
 * Rimba's old forest: dark earth, roots and ferns, mossy trails, giant trees. The gelanggang lies between them.
 * It is only a look. Walls, bushes and lanes stay exactly where moba-map.js has them, the same on both sides, and nothing
 * here slows anyone down. Deep water is painted only where nobody can walk. moba-art.js calls this while it bakes the ground. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var M = LC.MobaMap, W = M.w, H = M.h, T = LC.MobaArt.brush;   // T: the brushes of moba-art.js
  var EDGE = 64;   // how high the bands at the top and the bottom are, where nobody can walk
  function dot(x, a, b, w, h, c) { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), w, h); }
  function oval(x, a, b, rx, ry, c) { x.fillStyle = c; T.ellipse(x, a, b, rx, ry); x.fill(); }
  function shape(x, pts, c) { x.fillStyle = c; x.beginPath(); pts.forEach(function (q, i) { if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.closePath(); x.fill(); }
  function within(x, a, b, w, h, fn) { x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); fn(); x.restore(); }
  function haze(x, a, b, rx, ry, color, k) {   // a patch with soft edges. color: 'r,g,b'
    x.save(); x.translate(a, b); x.scale(1, ry / rx); var g = x.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(' + color + ',' + k + ')'); g.addColorStop(0.55, 'rgba(' + color + ',' + k * 0.7 + ')'); g.addColorStop(1, 'rgba(' + color + ',0)'); x.fillStyle = g; x.fillRect(-rx, -rx, rx * 2, rx * 2); x.restore();
  }
  function pick(r, list) { return list[Math.floor(r() * list.length)]; }

  // ------------------------------------------------------------------ the two floors and the lanes
  function floor(x, r, living) {
    plain = living ? T.canvas(W / 2, H).getContext('2d', { willReadFrequently: true }) : null; standing = [];
    var i, sand = T.tile(128, '#949768', [['#868b5d', 900], ['#a5a677', 620], ['#b9b083', 150, 2, 1], ['#7c8558', 90, 1, 2]], 31);
    var earth = T.tile(128, '#435c35', [['#38502e', 950], ['#507040', 420], ['#6d5a38', 230, 2, 1], ['#84643a', 90, 2, 1], ['#32462b', 110, 1, 2]], 32);
    x.fillStyle = x.createPattern(sand, 'repeat'); x.fillRect(0, 0, W, H);
    for (i = 0; i < 90; i++) haze(x, r() * 880, r() * H, 34 + r() * 70, 20 + r() * 34, ['98,122,78', '214,194,144', '92,146,140'][i % 3], [0.42, 0.55, 0.5][i % 3]);
    // the forest floor, on a sheet of its own, laid over the right half with a ragged seam
    var c = T.canvas(W / 2 + 80, H), y = c.getContext('2d'), x0 = W / 2 - 80;
    y.fillStyle = y.createPattern(earth, 'repeat'); y.fillRect(0, 0, c.width, H);
    for (i = 0; i < 110; i++) haze(y, r() * c.width, r() * H, 36 + r() * 78, 20 + r() * 36, ['16,34,28', '122,86,46', '134,160,70'][i % 3], [0.5, 0.42, 0.3][i % 3]);
    for (var b = 0; b < H; b += 2) { var at = Math.round((78 + Math.sin(b * 0.045) * 13 + Math.sin(b * 0.13 + 2) * 7 + (r() - 0.5) * 9) / 2) * 2; x.drawImage(c, at, b, c.width - at, 2, x0 + at, b, c.width - at, 2); for (var a = 0; a < 5; a++) { var s = at - 2 - Math.floor(r() * r() * 30); x.drawImage(c, s, b, 2, 2, x0 + s, b, 2, 2); } }
    pools(x, r);
    lanes(x, r);
  }
  function lanes(x, r) {
    var clay = T.tile(96, '#d3ab70', [['#c39a60', 420], ['#e2bd84', 300], ['#b58c56', 60, 2, 1]], 4), trail = T.tile(96, '#92724a', [['#806240', 480], ['#a58559', 300], ['#6f7f42', 90, 2, 1], ['#6a5035', 80, 2, 1]], 33);
    function road(from, to, edge, rim, top) { within(x, from, 0, to - from, H, function () { M.lanes.forEach(function (l) { T.polyline(x, l, 66, edge); }); M.lanes.forEach(function (l) { T.polyline(x, l, 58, rim); }); M.lanes.forEach(function (l) { T.polyline(x, l, 53, top); }); }); }
    road(690, 910, 'rgba(58,74,44,0.45)', '#a57f4d', x.createPattern(clay, 'repeat'));
    var way = x.createPattern(trail, 'repeat');
    road(880, W, 'rgba(18,28,22,0.45)', '#5b4832', way);
    road(0, 712, 'rgba(38,48,46,0.42)', '#4a382e', '#7d5c42');
    // the trail frays into the clay, and moss and roots creep over its sides
    [0, 2].forEach(function (l) { for (var i = 0; i < 70; i++) oval(x, 866 + r() * 30, (l ? 784 : 176) + (r() - 0.5) * 50, 2 + r() * 5, 1.5 + r() * 3, r() < 0.5 ? '#92724a' : '#a58559'); });
    M.lanes.forEach(function (_, l) { for (var d = 60; d < M.laneLen[l]; d += 4) [-1, 1].forEach(function (s) {
      var q = beside(l, d, s * (25 + r() * 5));
      if (q.x < 890) return;
      if (r() < 0.55) dot(x, q.x, q.y, 3 + r() * 5, 2 + r() * 2, pick(r, ['#5d7a3e', '#4b6737', '#76924a']));
      if (r() < 0.028) { var e = beside(l, Math.max(0, d + (r() < 0.5 ? -1 : 1) * (6 + r() * 14)), s * (9 + r() * 9)); x.lineCap = 'round'; T.polyline(x, [[q.x, q.y + 1], [(q.x + e.x) / 2, (q.y + e.y) / 2 + 3], [e.x, e.y + 1]], 4, '#3d2d22'); T.polyline(x, [[q.x, q.y], [(q.x + e.x) / 2, (q.y + e.y) / 2 + 2], [e.x, e.y]], 2, '#7a5a3e'); }
    }); });
    // the boardwalks: planks across the way, a post here and there
    M.lanes.forEach(function (_, l) {
      var n = 0;
      for (var d = 0; d < M.laneLen[l]; d += 7) {
        var p = M.lanePoint(l, d), a = M.lanePoint(l, Math.max(0, d - 18)), b = M.lanePoint(l, Math.min(M.laneLen[l], d + 18));
        if (p.x > 709) break;
        if (Math.hypot(p.x - 200, Math.abs(p.y - 480) - 304) < 26) d -= 4;   // close together round the corner
        x.save(); x.translate(p.x, p.y); x.rotate(Math.atan2(b.y - a.y, b.x - a.x));
        var len = 26 + Math.round(r() * 2);
        x.fillStyle = ['#a47b50', '#ad8457', '#9c744b', '#a87f53'][n++ % 4]; x.fillRect(-3, -len, 6, len * 2 - Math.round(r() * 2)); x.fillStyle = 'rgba(255,232,186,0.16)'; x.fillRect(-3, -len, 1, len * 2 - 2); x.fillStyle = '#5b4232'; x.fillRect(-1, -len + 3, 1, 1); x.fillRect(-1, len - 5, 1, 1);
        if (r() < 0.3) { x.fillStyle = 'rgba(70,48,36,0.35)'; x.fillRect(0, -18 + r() * 24, 1, 7 + r() * 9); }
        x.restore();
      }
      for (d = 90; d < M.laneLen[l]; d += 62) [-1, 1].forEach(function (s) { var q = beside(l, d, s * 29); if (q.x < 690 && Math.hypot(q.x - 128, q.y - 480) > 92) post(x, q.x, q.y); });
    });
    [176, 784].forEach(function (y) { dot(x, 708, y - 29, 7, 59, '#2b1f1d'); dot(x, 709, y - 28, 5, 57, '#8a6444'); dot(x, 709, y - 28, 2, 57, '#b98d5e'); for (var i = 0; i < 24; i++) oval(x, 716 + r() * 12, y + (r() - 0.5) * 50, 1 + r() * 3, 1 + r() * 2, r() < 0.5 ? '#c39a60' : '#a57f4d'); post(x, 711, y - 29); post(x, 711, y + 31); });   // the last step, down to the clay
    // the two bases: a round deck on the river, and a ring of mossy stones in the forest
    oval(x, 129, 483, 77, 65, 'rgba(38,48,46,0.45)'); oval(x, 128, 480, 75, 63, '#4a382e');
    x.save(); T.ellipse(x, 128, 480, 72, 60); x.clip();
    for (var y = 418, k = 0; y < 544; y += 7, k++) { dot(x, 54, y, 150, 6, ['#a47b50', '#ad8457', '#9c744b', '#a87f53'][k % 4]); dot(x, 54, y, 150, 1, '#bb9364'); for (var j = 0; j < 3; j++) dot(x, 60 + r() * 136, y, 1, 6, '#6b4d38'); }
    x.restore();
    oval(x, W - 128, 483, 77, 65, 'rgba(18,28,22,0.45)'); oval(x, W - 128, 480, 74, 62, '#5b4832'); x.fillStyle = way; T.ellipse(x, W - 128, 480, 71, 59); x.fill();
    for (k = 0; k < 26; k++) { var an = k * 0.2417, sx = W - 128 + Math.cos(an) * 68, sy = 480 + Math.sin(an) * 56; if (Math.abs(Math.sin(an)) < 0.45 && Math.cos(an) < 0 || Math.abs(sy - 480) < 14) continue; rock(x, sx, sy, 5 + k % 3, true); }
  }
  function beside(l, d, off) { var a = M.lanePoint(l, d), b = M.lanePoint(l, d + 2), n = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: a.x - (b.y - a.y) / n * off, y: a.y + (b.x - a.x) / n * off }; }
  function post(x, a, b) { oval(x, a, b + 3, 5, 2.5, 'rgba(24,30,34,0.45)'); dot(x, a - 3, b - 7, 6, 11, '#2b1f1d'); dot(x, a - 2, b - 6, 4, 9, '#76543c'); dot(x, a - 2, b - 6, 4, 2, '#c59a69'); }
  function rock(x, a, b, s, moss) { oval(x, a, b + s * 0.35, s + 1, s * 0.7, '#26262f'); oval(x, a, b, s, s * 0.7, moss ? '#5d6353' : '#6c6874'); oval(x, a - s * 0.2, b - s * 0.2, s * 0.65, s * 0.38, moss ? '#7e9258' : '#a19da9'); dot(x, a - s * 0.4, b - s * 0.35, 2, 1, moss ? '#a9bd74' : '#cfccd6'); }

  // ------------------------------------------------------------------ water
  // For the living water (LC.ArenaWater): `plain` keeps a copy of each stretch of water before anything is painted over it. Where the
  // finished ground still looks like its copy, the water is open. `standing` lists what the water mirrors: [painter, its arguments, where it meets the water]
  var plain = null, standing = [], flipped = false;
  function open(x, path) { if (!plain) return; plain.save(); path(plain); plain.clip(); plain.drawImage(x.canvas, 0, 0); plain.restore(); }
  function tide(x, a, b, rx, ry, k) { haze(x, a, b, rx, ry, '82,142,146', k); if (plain) { plain.save(); plain.globalCompositeOperation = 'source-atop'; haze(plain, a, b, rx, ry, '82,142,146', k); plain.restore(); } }
  function stands(fn, args, foot) { if (plain && !flipped) standing.push([fn, args, foot]); }
  function living(x, tex) {   // the ground is painted: tell the living water where it may flow
    if (!plain) return;
    var w = W / 2, now = x.getImageData(0, 0, w, H).data, was = plain.getImageData(0, 0, w, H).data, N = w * H, seen = new Uint8Array(N), all = new Uint8Array(N), pool = new Uint8Array(N), i, k;
    for (i = 0; i < N; i++) {
      k = i * 4; if (was[k + 3] < 200) continue;
      all[i] = 1; seen[i] = Math.max(Math.abs(now[k] - was[k]), Math.abs(now[k + 1] - was[k + 1]), Math.abs(now[k + 2] - was[k + 2])) < 12 ? 1 : 0;
    }
    POOLS.forEach(function (q) {
      for (var b = Math.max(0, Math.floor(q[1] - q[2] * 1.2)); b < Math.min(H, q[1] + q[2] * 1.2); b++) for (var a = Math.max(0, Math.floor(q[0] - q[2] * 1.5)); a < Math.min(w, q[0] + q[2] * 1.5); a++) pool[b * w + a] = all[b * w + a];
    });
    var c = T.canvas(w, H), y = c.getContext('2d');
    flipped = true;
    standing.sort(function (p, q) { return p[2] - q[2]; }).forEach(function (q) { y.save(); y.translate(0, q[2] * 2); y.scale(1, -1); q[0].apply(null, [y].concat(q[1])); y.restore(); });
    flipped = false; plain = null; standing = [];
    var q = y.getImageData(0, 0, w, H);   // the houses by the river are too far off to show in the pools
    for (i = 0; i < N; i++) if (pool[i]) q.data[i * 4 + 3] = 0;
    y.putImageData(q, 0, 0);
    LC.ArenaWater.map(tex, w, H, seen, all, pool, c);
  }
  var POOLS = [];   // [x, y, how wide], for the rings and splashes in scenes/MobaLand.js
  // Shallow pools: pale, half see-through, and never on a lane. Everybody walks through them as if they were sand
  function pools(x, r) {
    var done = POOLS;
    done.length = 0;
    for (var i = 0; i < 900 && done.length < 30; i++) {
      var R = 17 + r() * 24, px = 26 + r() * 610, py = 80 + r() * 800;
      if (T.onRoad(px, py, R + 7) || M.blocked(px, py, R + 5) || px < 200 && Math.abs(py - 480) < 100) continue;
      if (M.bushes.some(function (b) { return M.inRect([b[0] - R - 4, b[1] - R * 0.6 - 4, b[2] + R * 2 + 8, b[3] + R * 1.2 + 8], px, py); }) || M.camps.some(function (c) { return Math.hypot(c.x - px, c.y - py) < R + 34; })) continue;
      if (done.some(function (q) { return Math.hypot(q[0] - px, (q[1] - py) * 1.5) < q[2] + R + 8; })) continue;
      done.push([px, py, R]); pool(x, r, px, py, R);
    }
    for (i = 0; i < 40; i++) tide(x, 4 + r() * 16, EDGE + r() * (H - EDGE * 2), 44 + r() * 26, 40, 0.34);   // the tide comes a little way in
    for (i = 0; i < 76; i++) tide(x, r() * 650, i % 2 ? EDGE : H - EDGE, 46, 20 + r() * 8, 0.42);
  }
  function pool(x, r, px, py, R) {
    var blobs = [[0, 0, R, R * 0.6]], i, q;
    for (i = 0; i < 4; i++) { var a = r() * 6.28; blobs.push([Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.34, R * (0.45 + r() * 0.25), R * (0.26 + r() * 0.14)]); }
    blobs.forEach(function (b) { oval(x, px + b[0], py + b[1] + 1, b[2] + 4, b[3] + 3, '#7f7d56'); });
    blobs.forEach(function (b) { oval(x, px + b[0], py + b[1] + 1, b[2] + 1, b[3] + 1, '#a9b48c'); });
    blobs.forEach(function (b) { oval(x, px + b[0], py + b[1] + 1, b[2], b[3], '#5f8f90'); });
    blobs.forEach(function (b) { oval(x, px + b[0] * 0.8 - 2, py + b[1] * 0.8 - 1, b[2] * 0.72, b[3] * 0.66, '#6f9f9b'); });
    for (i = 0; i < R / 3; i++) { q = [px + (r() - 0.5) * R * 1.4, py + (r() - 0.5) * R * 0.7]; dot(x, q[0], q[1], 3 + r() * 6, 1, r() < 0.4 ? '#b5d6ca' : '#86b3ab'); }
    open(x, function (y) { y.beginPath(); blobs.forEach(function (b) { y.moveTo(px + b[0] + b[2], py + b[1] + 1); y.ellipse(px + b[0], py + b[1] + 1, b[2], b[3], 0, 0, 6.2832); }); });
    for (i = r() * 4; i > 0; i--) lily(x, r, px + (r() - 0.5) * R * 1.2, py + (r() - 0.5) * R * 0.6);
    for (i = 0; i < 3; i++) { a = r() * 6.28; if (r() < 0.6) dot(x, px + Math.cos(a) * (R + 3), py + Math.sin(a) * (R * 0.62 + 3), 3, 2, '#8d8a80'); }
  }
  function lily(x, r, a, b) {
    oval(x, a, b + 1, 5, 3, '#2c4f45'); oval(x, a, b, 4.6, 2.7, '#5a8f4c'); dot(x, a, b - 1, 5, 1, '#4a7a44'); dot(x, a - 3, b - 1, 2, 1, '#8fbf68');
    if (r() < 0.4) { dot(x, a - 2, b - 4, 5, 3, '#d9789a'); dot(x, a - 1, b - 5, 3, 3, '#f4b3c6'); dot(x, a, b - 4, 1, 1, '#ffe9a8'); }
  }
  function deep(x, r, a, b, w, h) {   // where nobody can walk
    var g = x.createLinearGradient(0, b, 0, b + h); g.addColorStop(0, '#234f63'); g.addColorStop(1, '#2c6475'); x.fillStyle = g; x.fillRect(a, b, w, h);
    for (var i = 0; i < w * h / 105; i++) { var px = a + r() * w, py = b + 1 + r() * (h - 2), n = 3 + Math.floor(r() * 7); dot(x, px, py, Math.min(n, a + w - px), 1, r() < 0.12 ? '#a7d8d2' : r() < 0.5 ? '#3f8291' : '#1d4356'); }
  }
  function mangrove(x, r, a, b, tone) {   // (a, b): where its roots stand. The crown is one of those the wind can move
    var i, k = kinds[tone];
    stands(mangrove, [r, a, b, tone], b + 2);
    oval(x, a, b + 1, 17, 5, 'rgba(14,34,44,0.55)');
    for (i = -3; i <= 3; i++) { T.polyline(x, [[a + i * 1.2, b - 13], [a + i * 3.4, b - 7], [a + i * 4.6, b + 2 - Math.abs(i) * 0.6]], 2.6, '#2b1f1d'); T.polyline(x, [[a + i * 1.2, b - 13], [a + i * 3.4, b - 7], [a + i * 4.6, b + 1 - Math.abs(i) * 0.6]], 1.4, i % 2 ? '#8a6448' : '#6d4c39'); }
    var at = [Math.round(a - 19), Math.round(b - 39)];
    if (a < 0) return;
    x.drawImage(k, at[0], at[1]); if (!flipped) T.sway.push([at[0], at[1], tone, b < 70 || b > H - 70 ? 0 : 1, T.crown.h]);
  }
  function pond(x, r, w) {   // a wall on the river side
    var i, a, b;
    x.fillStyle = 'rgba(30,40,40,0.4)'; T.rounded(x, w[0] - 4, w[1] - 2, w[2] + 8, w[3] + 7, 12); x.fill(); x.fillStyle = '#8f8a62'; T.rounded(x, w[0] - 3, w[1] - 3, w[2] + 6, w[3] + 6, 11); x.fill();
    x.save(); T.rounded(x, w[0], w[1], w[2], w[3], 9); x.clip(); deep(x, r, w[0], w[1], w[2], w[3]); x.restore();
    open(x, function (y) { T.rounded(y, w[0], w[1], w[2], w[3], 9); });
    x.strokeStyle = 'rgba(158,208,200,0.75)'; x.lineWidth = 1; T.rounded(x, w[0] + 1.5, w[1] + 1.5, w[2] - 3, w[3] - 3, 8); x.stroke();
    for (i = 0; i < (w[2] + w[3]) / 9; i++) { var side = r(), t = r(); if (side < 0.36) { a = w[0] + t * w[2]; b = w[1] + 1; } else if (side < 0.72) { a = w[0] + t * w[2]; b = w[1] + w[3] - 1; } else { a = w[0] + (side < 0.86 ? 1 : w[2] - 1); b = w[1] + t * w[3]; } rock(x, a, b, 3 + r() * 4, r() < 0.35); }
    for (i = 0; i < w[2] * w[3] / 620; i++) lily(x, r, w[0] + 10 + r() * (w[2] - 20), w[1] + 8 + r() * (w[3] - 14));
    if (w[3] > 50) { perahu(x, w[0] + 62, w[1] + 54, 0); [[24, 40, 2], [92, 38, 5], [56, 36, 3], [30, 68, 5]].forEach(function (q) { mangrove(x, r, w[0] + q[0], w[1] + q[1], q[2]); }); }
    else for (i = 0; i < w[2] / 48; i++) mangrove(x, r, w[0] + 20 + i * (w[2] - 40) / Math.max(1, Math.ceil(w[2] / 48) - 1) + (r() - 0.5) * 9, w[1] + 25 + r() * 7, i % 2 ? 2 : 5);
  }
  function perahu(x, a, b, kind) {   // a small boat
    var c = [['#a5433a', '#e2b04f'], ['#2f6f7c', '#e8d3a0'], ['#4f7a48', '#e2b04f']][kind];
    stands(perahu, [a, b, kind], b + 5);
    oval(x, a, b + 4, 21, 4, 'rgba(12,30,40,0.5)'); shape(x, [[a - 21, b - 4], [a + 22, b - 6], [a + 14, b + 5], [a - 13, b + 5]], '#1b1a24'); shape(x, [[a - 19, b - 3], [a + 19, b - 4], [a + 13, b + 4], [a - 12, b + 4]], c[0]); shape(x, [[a - 19, b - 3], [a + 19, b - 4], [a + 18, b - 2], [a - 18, b - 1]], c[1]);
    dot(x, a - 13, b - 3, 26, 2, '#3b2a26'); dot(x, a - 6, b - 3, 3, 2, '#b98757'); dot(x, a + 5, b - 3, 3, 2, '#b98757'); dot(x, a - 16, b + 7, 30, 1, 'rgba(167,216,210,0.5)');
  }
  function house(x, a, b, kind) {   // a house on stilts, as in Kampong Ayer. (a, b): the middle of its deck
    var c = [['#6f8f9a', '#8fb0b6'], ['#b98457', '#d6a673'], ['#8a6a8a', '#a98aa8']][kind], k;
    stands(house, [a, b, kind], b + 16);
    oval(x, a, b + 15, 36, 5, 'rgba(12,30,40,0.5)');
    for (k = -28; k <= 28; k += 14) { dot(x, a + k - 2, b, 4, 16, '#1b1a24'); dot(x, a + k - 1, b, 2, 15, '#6a4a38'); }
    dot(x, a - 35, b - 2, 70, 6, '#1b1a24'); dot(x, a - 34, b - 1, 68, 3, '#b48659'); for (k = -32; k < 34; k += 6) dot(x, a + k, b - 1, 1, 3, '#7b583f');
    dot(x, a - 25, b - 22, 50, 21, '#1b1a24'); dot(x, a - 24, b - 21, 48, 20, c[0]); for (k = -24; k < 24; k += 4) dot(x, a + k, b - 21, 1, 20, c[1]);
    dot(x, a - 5, b - 15, 10, 14, '#3b2a26'); dot(x, a - 4, b - 14, 8, 13, '#ffd07a'); [-19, 11].forEach(function (q) { dot(x, a + q - 1, b - 16, 10, 8, '#3b2a26'); dot(x, a + q, b - 15, 8, 6, '#ffe2a0'); dot(x, a + q + 4, b - 15, 1, 6, '#3b2a26'); });
    shape(x, [[a - 32, b - 20], [a - 20, b - 39], [a + 20, b - 39], [a + 32, b - 20]], '#1b1a24'); shape(x, [[a - 29, b - 21], [a - 19, b - 37], [a + 19, b - 37], [a + 29, b - 21]], '#9a7446'); for (k = 0; k < 4; k++) dot(x, a - 21 - k * 2.4, b - 35 + k * 4, 42 + k * 5, 1, k % 2 ? '#c79a5e' : '#7b583a'); dot(x, a - 19, b - 38, 38, 2, '#d8ab6c');
    T.light(x, a, b - 6, 34, '255,206,130', 0.3);
  }

  // ------------------------------------------------------------------ the forest
  var kinds = null;
  function wood(x, r, w, over, edge) {   // rows of crowns. edge: 1 when only its lowest row can be seen from the field, -1 when only its highest
    var n = Math.max(2, Math.round((w[2] - 28) / 15) + 1), k, px;
    x.fillStyle = 'rgba(16,20,24,0.5)'; T.rounded(x, w[0] - 2, w[1] + 4, w[2] + 5, w[3] + 3, 8); x.fill(); x.fillStyle = '#10201a'; T.rounded(x, w[0], w[1] - 1, w[2], w[3], 8); x.fill();
    for (var y = w[1] - over; ; y += 10) {
      y = Math.min(y, w[1] + w[3] - 32);
      var row = Math.round((y - w[1]) / 10), order = []; for (k = 0; k < n; k++) order.splice(Math.floor(r() * (k + 1)), 0, k);
      for (var o = 0; o < n; o++) {
        k = order[o]; px = w[0] - 3 + (w[2] - 32) * k / (n - 1) + (k && k < n - 1 ? (row % 2 ? 5 : -5) + r() * 5 : 0);
        var kind = Math.floor(r() * 6), at = [Math.round(px), Math.round(y + r() * 2)], last = y >= w[1] + w[3] - 32;
        x.drawImage(kinds[kind], at[0], at[1]);
        if ((!edge || edge > 0 && last || edge < 0 && !row) && !(edge && at[0] > 715 && at[0] < 850)) T.sway.push([at[0], at[1], kind, edge ? 0 : 1, edge < 0 ? 11 : T.crown.h]);   // not over the well or the barn
      }
      if (y >= w[1] + w[3] - 32) break;
    }
    if (edge < 0) return;
    for (k = 0; k < w[2] / 20; k++) { px = w[0] + 8 + r() * (w[2] - 16); if (r() < 0.5) { dot(x, px - 1, w[1] + w[3] - 4, 5, 6, '#0f1512'); dot(x, px, w[1] + w[3] - 4, 3, 5, '#5b4031'); dot(x, px - 3, w[1] + w[3], 9, 2, '#3f2d24'); } else vine(x, r, px, w[1] + w[3] - 7, 5 + r() * 7); }
  }
  function vine(x, r, a, b, n) { for (var i = 0; i < n; i++) { dot(x, a + Math.sin(i * 0.8) * 1.2, b + i, 1, 1, '#7a9a4c'); if (i % 3 === 1) dot(x, a + (i % 2 ? 1 : -2), b + i, 2, 1, '#9cc062'); } if (r() < 0.3) dot(x, a - 1, b + n, 2, 2, '#e7b34f'); }
  function giant(x, r, w) {   // three old trees grown together: buttress roots below, one great crown above
    var cx = w[0] + w[2] / 2, foot = w[1] + w[3], i, k;
    haze(x, cx, foot - 4, w[2] * 0.68, 24, '10,16,16', 0.8); x.fillStyle = '#0f1d18'; T.rounded(x, w[0] + 2, w[1] + 4, w[2] - 4, w[3] - 10, 14); x.fill();
    [[-34, 5, 0.75], [34, 5, 0.75], [0, 0, 1.15]].forEach(function (t) {
      var a = cx + t[0], b = foot - t[1], q = t[2];
      [[-25, 3], [-15, 6], [-6, 8], [7, 8], [16, 6], [26, 3]].forEach(function (d, n) {
        var o = a + d[0] * 0.22 * q, e = a + d[0] * q, y = b - 9 + d[1];
        shape(x, [[o - 5 * q, b - 36], [o + 5 * q, b - 36], [o + 3 * q, b - 13], [e + 2.5, y + 1], [e - 2.5, y + 1], [o - 3 * q, b - 13]], '#17120f'); shape(x, [[o - 3.6 * q, b - 36], [o + 3.6 * q, b - 36], [o + 2 * q, b - 13], [e + 1.4, y], [e - 1.4, y], [o - 2 * q, b - 13]], ['#6b4d38', '#83603f', '#765540'][n % 3]);
      });
      dot(x, a - 3 * q, b - 35, 2, 24, '#a07a52'); for (k = 0; k < 4; k++) dot(x, a + (r() - 0.5) * 14 * q, b - 26 + r() * 16, 4, 2, '#6f8a48');
    });
    [[-7, 6, 0], [4, 7, 8], [13, 6, 0], [20, 7, 7]].forEach(function (row, n) {   // the crown, back to front
      var list = []; for (k = 0; k < row[1]; k++) list.splice(Math.floor(r() * (k + 1)), 0, k);
      list.forEach(function (c) {
        var tone = n > 1 ? pick(r, [1, 4, 0, 3]) : pick(r, [2, 5, 0, 2]), at = [Math.round(w[0] - 4 + row[2] * 0 + (w[2] - 30) * c / (row[1] - 1) + (r() - 0.5) * 6), Math.round(w[1] + row[0] + (r() - 0.5) * 4 - (n < 3 ? 3 * Math.sin(Math.PI * c / (row[1] - 1)) : 0))];
        x.drawImage(kinds[tone], at[0], at[1]); T.sway.push([at[0], at[1], tone, 1, T.crown.h]);
      });
    });
    for (i = 0; i < 12; i++) vine(x, r, w[0] + 6 + r() * (w[2] - 12), w[1] + 45 + r() * 6, 7 + r() * 15);
    for (i = 0; i < 6; i++) toadstool(x, r, cx + (r() - 0.5) * 100, foot - 1 + r() * 4);
    fern(x, r, w[0] + 4, foot + 1, 11); fern(x, r, w[0] + w[2] - 6, foot + 1, 11);
  }
  function keladi(x, r, a, b, s) {   // taro: a few broad leaves, each on its own stalk, tip hanging down
    [[0, 1.5], [-0.75, 1.1], [0.8, 1.05], [-1.15, 0.45], [1.15, 0.4], [0.1, 0.65]].forEach(function (q, i) {
      var u = Math.round(a + q[0] * s), v = Math.round(b - q[1] * s), way = q[0] < -0.2 ? -1 : q[0] > 0.2 ? 1 : 0, k = Math.round(s * 0.36), c = i > 2 ? ['#6fae58', '#a9d67c'] : ['#4d8a47', '#7dba60'];
      T.polyline(x, [[a, b], [(a + u) / 2, v + k], [u, v]], 1, '#35633a');
      [['#142a1c', 1], [c[0], 0]].forEach(function (f) { shape(x, [[u - k - f[1], v - 1], [u - k * 0.5, v - k * 0.7 - f[1]], [u, v - k * 0.3 - f[1]], [u + k * 0.5, v - k * 0.7 - f[1]], [u + k + f[1], v - 1], [u + k * 0.6 + way * 2 + f[1], v + k * 0.8], [u + way * k * 0.8, v + k * 1.7 + f[1]], [u - k * 0.6 + way * 2 - f[1], v + k * 0.8]], f[0]); });
      T.polyline(x, [[u, v - 1], [u + way * k * 0.6, v + k * 1.3]], 1, c[1]); dot(x, u - k + 1, v - 1, k, 1, c[1]);
    });
  }
  function pitcher(x, r, a, b) {   // periuk kera, the pitcher plant: green cups with a red lip and a lid
    [[-5, 0, -1], [5, 1, 1], [0, 3, 1]].forEach(function (q) {
      var u = Math.round(a + q[0]), v = Math.round(b - 7 - q[1]);
      T.polyline(x, [[a, b], [u + q[2] * 3, b - 1], [u + q[2], v + 6]], 1, '#4b7a3e');
      dot(x, u - 2, v - 1, 5, 6, '#1a2418'); dot(x, u - 1, v + 5, 3, 2, '#1a2418'); dot(x, u - 1, v, 3, 5, '#86a24c'); dot(x, u - 1, v, 1, 4, '#b5c96a'); dot(x, u, v + 5, 1, 1, '#86a24c'); dot(x, u + 1, v + 1, 1, 3, '#a8583f'); dot(x, u - 2, v - 1, 5, 1, '#b8503c'); dot(x, u - 1, v - 3, 4, 1, '#6d9a48'); dot(x, u + 2, v - 2, 1, 1, '#6d9a48');
    });
  }
  function palm(x, r, a, b) {   // a young palm, low enough to see over
    haze(x, a, b + 1, 17, 6, '10,18,16', 0.6); dot(x, a - 1, b - 9, 3, 10, '#6b4d38');
    for (var i = 0; i < 7; i++) { var t = -2.9 + i * 0.45, px = a, py = b - 9; for (var k = 0; k < 12; k++) { px += Math.cos(t) * 1.5; py += Math.sin(t) * 1.3 + k * 0.17; dot(x, px, py, 2, 1, i % 2 ? '#4b8245' : '#6aa552'); if (k > 2 && k % 2) dot(x, px, py + 1, 1, 2, '#2f5c36'); } }
  }
  function toadstool(x, r, a, b) { var c = pick(r, [['#c8553d', '#f2c9a0'], ['#d9a45a', '#f6e2b0'], ['#9a7ac0', '#d8c4ee']]); dot(x, a, b - 3, 2, 4, '#efe2c8'); dot(x, a - 2, b - 5, 6, 3, '#1c1a1e'); dot(x, a - 2, b - 6, 6, 3, c[0]); dot(x, a - 1, b - 7, 4, 1, c[0]); dot(x, a - 1, b - 6, 1, 1, c[1]); dot(x, a + 2, b - 5, 1, 1, c[1]); }
  function fern(x, r, a, b, s) { for (var i = -3; i <= 3; i++) for (var k = 0; k < s; k++) { var t = k / s, px = a + i * t * 4.4, py = b - Math.sin(t * 2.3) * (s - Math.abs(i) * 1.3); dot(x, px, py, 2, 1, i % 2 ? '#3a6a3c' : '#58904a'); if (k % 2) dot(x, px, py + 1, 1, 1, '#24452c'); } }
  function rafflesia(x, a, b) { oval(x, a, b + 3, 17, 7, 'rgba(16,20,24,0.5)'); for (var i = 0; i < 5; i++) { var t = i * 1.257 - 1.57; oval(x, a + Math.cos(t) * 9, b + Math.sin(t) * 5.4, 7.5, 5, '#4a2a26'); oval(x, a + Math.cos(t) * 9, b + Math.sin(t) * 5.4 - 1, 6.4, 4, '#8a5140'); dot(x, a + Math.cos(t) * 10, b + Math.sin(t) * 6 - 2, 2, 1, '#c9a07c'); dot(x, a + Math.cos(t) * 7, b + Math.sin(t) * 4, 2, 1, '#c9a07c'); } oval(x, a, b, 6, 4, '#5a3028'); oval(x, a, b + 0.5, 3.6, 2.2, '#2b1216'); dot(x, a - 4, b - 3, 5, 1, '#b07a5c'); }
  function log(x, r, a, b) { oval(x, a, b + 4, 24, 4, 'rgba(16,20,24,0.45)'); dot(x, a - 21, b - 5, 42, 9, '#17120f'); dot(x, a - 20, b - 4, 40, 7, '#6b4d38'); dot(x, a - 20, b - 4, 40, 2, '#7f9a4e'); dot(x, a - 12, b + 1, 24, 1, '#4d3628'); oval(x, a + 20, b - 0.5, 3.4, 4.4, '#17120f'); oval(x, a + 20, b - 0.5, 2.4, 3.4, '#c79a68'); toadstool(x, r, a - 8, b - 3); toadstool(x, r, a + 6, b - 3); }

  // ------------------------------------------------------------------ small things everywhere
  function grow(x, r) {
    for (var i = 0; i < 2700; i++) {
      var px = r() * W, py = 66 + r() * 828, k = r(), left = px < 740 + r() * 120;
      if (T.onRoad(px, py, 5) || M.blocked(px, py, 3)) continue;
      if (left) {
        if (k < 0.34) { dot(x, px, py - 4, 1, 5, '#6d9060'); dot(x, px + 2, py - 6, 1, 7, '#5d8458'); dot(x, px + 4, py - 3, 1, 4, '#8aa868'); dot(x, px, py + 1, 5, 1, '#6d7350'); }
        else if (k < 0.52) { dot(x, px, py, 4 + r() * 7, 1, '#b8ae80'); }
        else if (k < 0.60) { dot(x, px, py, 4, 2, '#77736f'); dot(x, px + 1, py - 1, 2, 1, '#aba7a4'); }
        else if (k < 0.64) { dot(x, px, py - 1, 3, 2, '#f0dfc6'); dot(x, px + 1, py - 2, 1, 1, '#e79f8c'); }   // a shell
        else if (k < 0.655) { dot(x, px - 1, py, 5, 2, '#c4503c'); dot(x, px - 2, py - 1, 1, 1, '#c4503c'); dot(x, px + 4, py - 1, 1, 1, '#c4503c'); dot(x, px, py - 1, 1, 1, '#241a1c'); dot(x, px + 2, py - 1, 1, 1, '#241a1c'); }   // a crab
        else if (k < 0.67) { dot(x, px, py, 13, 2, '#6d5444'); dot(x, px + 2, py - 1, 9, 1, '#a58b70'); }   // driftwood
      } else if (k < 0.34) { dot(x, px, py, 2, 1, pick(r, ['#8a6236', '#a87a3e', '#6d4c30'])); dot(x, px + 3, py + 2, 2, 1, '#79552f'); }
      else if (k < 0.52) { dot(x, px, py - 3, 1, 4, '#6b8f4c'); dot(x, px + 2, py - 4, 1, 5, '#567a42'); dot(x, px + 4, py - 2, 1, 3, '#7ba255'); }
      else if (k < 0.66) fern(x, r, px, py, 6 + Math.floor(r() * 6));
      else if (k < 0.695) toadstool(x, r, px, py);
      else if (k < 0.725) keladi(x, r, px, py, 7 + r() * 4);
      else if (k < 0.735) pitcher(x, r, px, py);
      else if (k < 0.747) palm(x, r, px, py);
      else if (k < 0.77) { dot(x, px, py, 5, 3, '#4c5046'); dot(x, px + 1, py - 1, 3, 1, '#7e9258'); }
      else if (k < 0.79) { T.polyline(x, [[px, py + 1], [px + 7, py - 1], [px + 15, py + 3]], 3, '#2c2019'); T.polyline(x, [[px, py], [px + 7, py - 2], [px + 15, py + 2]], 1.6, '#7a5a3e'); }
    }
    [[1250, 356], [1130, 612], [1392, 690]].forEach(function (q) { if (!T.onRoad(q[0], q[1], 18)) rafflesia(x, q[0], q[1]); });
    [[1212, 560], [1404, 330], [1168, 340]].forEach(function (q) { if (!T.onRoad(q[0], q[1], 20) && !M.blocked(q[0], q[1], 20)) log(x, r, q[0], q[1]); });
  }

  // ------------------------------------------------------------------ the walls: water on the left, trees on the right
  function edges(x, r) {
    var i;
    kinds = T.crowns(); T.sway.length = 0;
    deep(x, r, 0, 0, 694, EDGE - 3); deep(x, r, 0, H - EDGE + 3, 694, EDGE - 3); deep(x, r, 0, EDGE - 4, 9, H - EDGE * 2 + 8);
    open(x, function (y) { y.beginPath(); y.rect(0, 0, 694, EDGE - 3); y.rect(0, H - EDGE + 3, 694, EDGE - 3); y.rect(0, EDGE - 4, 9, H - EDGE * 2 + 8); });
    for (i = 0; i < 700; i += 3) { dot(x, i, EDGE - 4 + Math.round(Math.sin(i * 0.09) * 1.5), 3, 2, '#9fcfc8'); dot(x, i, H - EDGE + 2 + Math.round(Math.sin(i * 0.11) * 1.5), 3, 2, '#9fcfc8'); }   // foam
    for (i = EDGE; i < H - EDGE; i += 3) dot(x, 8 + Math.round(Math.sin(i * 0.1) * 1.4), i, 2, 3, '#9fcfc8');
    [[96, 41, 1], [262, 38, 0], [470, 41, 2]].forEach(function (q) { house(x, q[0], q[1], q[2]); for (var y = q[1] + 4; y < EDGE + 7; y += 4) { dot(x, q[0] - 6, y, 13, 3, '#a47b50'); dot(x, q[0] - 6, y + 3, 13, 1, '#5b4232'); } });
    [[178, 30, 0], [372, 24, 1], [580, 34, 2], [150, 934, 1], [470, 926, 0]].forEach(function (q) { perahu(x, q[0], q[1], q[2]); });
    house(x, 318, 936, 1);
    [[20, 60, 2], [560, 58, 5], [640, 60, 2], [676, 58, 5], [402, 56, 2], [30, 938, 5], [214, 930, 2], [604, 934, 5], [650, 942, 2], [684, 930, 5], [404, 944, 5]].forEach(function (q) { mangrove(x, r, q[0], q[1], q[2]); });
    for (i = 0; i < 46; i++) { var px = r() * 690, top = r() < 0.5; if (top && [96, 262, 470].some(function (q) { return Math.abs(q - px) < 14; })) continue; rock(x, px, top ? EDGE - 3 : H - EDGE + 3, 3 + r() * 5, r() < 0.3); if (r() < 0.7) lily(x, r, r() * 680, top ? 10 + r() * 40 : 912 + r() * 40); }
    for (i = 0; i < 9; i++) { x.drawImage(kinds[pick(r, [0, 1, 3, 4])], 655 + r() * 26, -14 + i * 6); x.drawImage(kinds[pick(r, [0, 1, 3, 4])], 655 + r() * 26, 892 + i * 6); }   // the forest reaches out over the river
    wood(x, r, [686, -8, W - 676, 72], 6, 1); wood(x, r, [686, 896, W - 676, 74], 4, -1);
    for (i = 0; i < 40; i++) haze(x, W - r() * 10, EDGE + r() * (H - EDGE * 2), 40 + r() * 30, 40, '12,26,20', 0.34);
    for (i = 0; i < 46; i++) { var fy = 78 + i * 17.6; if (Math.abs(fy - 480) < 44) continue; fern(x, r, W - 2 - r() * 7, fy + r() * 6, 8 + r() * 6); }
    M.trees.forEach(function (w) { if (w[0] < W / 2) pond(x, r, w); else if (w[3] > 50) giant(x, r, w); else wood(x, r, w, 4); });
    for (i = 0; i < 44; i++) dot(x, 880 + r() * 720, r() < 0.5 ? r() * 56 : 900 + r() * 52, 1, 1, r() < 0.6 ? '#ffe9a0' : '#c9f08d');   // fireflies
    for (i = 0; i < 26; i++) haze(x, 900 + r() * 700, r() < 0.5 ? 66 + r() * 34 : 866 + r() * 30, 70 + r() * 70, 13 + r() * 9, '214,226,214', 0.15);   // mist under the trees
    [[1035, 300], [1180, 330], [1345, 350], [1090, 600], [1260, 640], [1500, 300], [1530, 660]].forEach(function (q) { haze(x, q[0], q[1], 46, 24, '240,232,150', 0.17); haze(x, q[0] + 30, q[1] + 14, 22, 11, '240,232,150', 0.17); });   // light between the leaves
  }
  function thicket(x) {   // the ground under each bush
    M.bushes.forEach(function (b) { var left = b[0] < W / 2; x.fillStyle = left ? 'rgba(48,74,72,0.5)' : 'rgba(16,28,22,0.55)'; T.rounded(x, b[0] - 3, b[1] - 1, b[2] + 6, b[3] + 6, 8); x.fill(); x.fillStyle = left ? '#4c7467' : '#28452c'; T.rounded(x, b[0], b[1] + 1, b[2], b[3], 6); x.fill(); });
  }
  // the minimap: river colours on one side, forest on the other
  function chart(y, line) {
    var g = y.createLinearGradient(W * 0.42, 0, W * 0.58, 0); g.addColorStop(0, '#7d8f68'); g.addColorStop(1, '#3a5530'); y.fillStyle = g; y.fillRect(0, 0, W, H);
    [['#b98a5a', 0, W / 2], ['#a3814f', W / 2, W / 2]].forEach(function (q) { within(y, q[1], 0, q[2], H, function () { M.lanes.forEach(function (l) { line(y, l, 46, q[0]); }); }); });
    y.fillStyle = '#2c6475'; y.fillRect(0, 0, 690, EDGE); y.fillRect(0, H - EDGE, 690, EDGE); y.fillRect(0, 0, 14, H); y.fillStyle = '#17291f'; y.fillRect(690, 0, W, EDGE); y.fillRect(690, H - EDGE, W, EDGE);
    M.trees.forEach(function (w) { y.fillStyle = w[0] < W / 2 ? '#2c6475' : '#17291f'; y.fillRect(w[0], w[1], w[2], w[3]); });
    M.bushes.forEach(function (w) { y.fillStyle = w[0] < W / 2 ? '#3f8a63' : '#6fae55'; y.fillRect(w[0], w[1], w[2], w[3]); });
  }

  // ------------------------------------------------------------------ bushes: reeds on the river side, big ferns in the forest
  function chance(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
  function reeds(p, w, h, seed) {
    var r = chance(seed), i;
    for (i = 0; i < w * 1.5; i++) { var a = 1 + r() * (w - 2), t = 13 + r() * (h - 15), l = (r() - 0.5) * 5; p.line(a, h - 1, a + l, h - t, i % 4 === 0 ? '#9cc08a' : i % 4 === 1 ? '#6b9a77' : i % 4 === 2 ? '#4f8069' : '#3b6658', 1); }
    for (i = 0; i < w / 8; i++) { a = 3 + i * 8 + r() * 4; t = 2 + r() * 5; p.line(a, h - 4, a, t + 5, '#6b9a77', 1); p.rect(a - 1, t, 3, 6, '#7a4f35'); p.rect(a - 1, t, 1, 5, '#a8744c'); }
    for (i = 0; i < w / 20; i++) { a = 6 + r() * (w - 14); p.rect(a, h - 6, 5, 3, '#d9789a'); p.rect(a + 1, h - 8, 3, 3, '#f4b3c6'); }
    p.rect(2, h - 2, w - 4, 2, '#355c52');
  }
  function ferns(p, w, h, seed) {   // big ferns: each a fan of arching fronds, dark between them
    var r = chance(seed), n = Math.round(w / 11), i, f, k;
    for (i = 0; i < w * 1.3; i++) { var a = 1 + r() * (w - 3), t = 8 + r() * (h - 14); p.line(a, h - 1, a, h - t, i % 3 ? '#1b3823' : '#234a2c', 1); }
    p.rect(2, h - 4, w - 4, 4, '#16301f');
    for (i = 0; i < n; i++) {
      var root = 5 + i * (w - 10) / (n - 1), foot = h - 2 - (i % 2) * 3, tall = 17 + r() * 5;
      [-3, 3, -2, 2, -1, 1, 0].forEach(function (q) {
        var reach = q * 4.2 + (r() - 0.5) * 2, top = tall - Math.abs(q) * 2.6, tone = Math.abs(q) > 2 ? ['#2d5a35', '#24492c'] : q % 2 ? ['#3f7a40', '#2d5a35'] : ['#5f9a4a', '#3a703c'];
        for (k = 0; k < 15; k++) {
          var u = k / 14, px = root + reach * u, py = foot - Math.sin(u * 2.15) * top, leaf = Math.round((1 - u) * 3 + 0.6);
          if (px < 1 || px > w - 2 || py < 0) continue;
          if (k > 3) { p.line(px, py + 1, px, Math.min(h - 1, py + leaf), tone[1], 1); if (k % 2) p.px(px + (reach < 0 ? -1 : 1), py + 1, tone[1]); }
          p.px(px, py, k % 4 === 3 ? '#8cc062' : tone[0]);
        }
      });
    }
  }
  LC.MobaArt.add({ poses: {}, icons: {}, height: {}, props: {
    reed0: [48, 28, function (p) { reeds(p, 48, 28, 71); }, false], reed1: [40, 28, function (p) { reeds(p, 40, 28, 193); }, false],
    fern0: [48, 28, function (p) { ferns(p, 48, 28, 57); }, false], fern1: [40, 28, function (p) { ferns(p, 40, 28, 211); }, false]
  } });

  LC.MobaLand = { pools: POOLS, floor: floor, living: living, grow: grow, thicket: thicket, edges: edges, chart: chart, bush: function (b) { return (b[0] < W / 2 ? 'reed' : 'fern') + (b[2] > 36 ? 0 : 1); }, bushes: ['reed0', 'reed1', 'fern0', 'fern1'] };
})(window.LC);
