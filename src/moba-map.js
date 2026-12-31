/* Lima Pendekar: the battlefield. Walls, lanes, positions and path finding. No Phaser, no DOM. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var W = 1600, H = 960, CELL = 16, COLS = W / CELL, ROWS = H / CELL, R = 8;

  function flipX(r) { return [W - r[0] - r[2], r[1], r[2], r[3]]; }
  function flipY(r) { return [r[0], H - r[1] - r[3], r[2], r[3]]; }
  function four(list) { return list.flatMap(function (r) { return [r, flipX(r), flipY(r), flipX(flipY(r))]; }); }

  var cliffs = [[0, 0, W, 64], [0, H - 64, W, 64]];
  var trees = four([[232, 248, 112, 72], [424, 224, 160, 32], [424, 392, 120, 32]]);
  var stands = four([[640, 216, 88, 32], [640, 248, 32, 48], [640, 360, 32, 56]]);
  var pillars = four([[720, 396, 20, 16]]);
  var walls = cliffs.concat(trees, stands, pillars);
  var bushes = four([[592, 216, 40, 24], [592, 392, 40, 24], [592, 296, 32, 64]]);

  var topLane = [[128, 480], [200, 176], [1400, 176], [1472, 480]];
  var lanes = [topLane, [[128, 480], [1472, 480]], topLane.map(function (p) { return [p[0], H - p[1]]; })];
  var mirror = function (p, team) { return { x: team ? W - p[0] : p[0], y: p[1] }; };
  var spots = {
    fountain: [40, 480], core: [128, 480],
    inner: [[288, 144], [352, 448], [288, 816]], outer: [[544, 144], [560, 448], [544, 816]]
  };
  function towerSpots(team) {
    var list = [];
    ['outer', 'inner'].forEach(function (tier) {
      spots[tier].forEach(function (p, lane) { var at = mirror(p, team); list.push({ tier: tier, lane: lane, x: at.x, y: at.y }); });
    });
    var c = mirror(spots.core, team);
    list.push({ tier: 'core', lane: 1, x: c.x, y: c.y });
    return list;
  }
  // the jungle camps. The two in the court stand in its upper and lower rings
  var camps = [[504, 324, 'raptor'], [288, 376, 'zombie'], [504, 636, 'zombie'], [288, 584, 'raptor']]
    .flatMap(function (c) { return [{ x: c[0], y: c[1], kind: c[2] }, { x: W - c[0], y: c[1], kind: c[2] }]; });
  var court = { x: 672, y: 248, w: 256, h: 464, rings: [{ x: 800, y: 328 }, { x: 800, y: 480 }, { x: 800, y: 632 }], r: 56 };

  function blocked(x, y, r) {
    if (x < r || y < r || x > W - r || y > H - r) return true;
    for (var i = 0; i < walls.length; i++) {
      var w = walls[i];
      if (x > w[0] - r && x < w[0] + w[2] + r && y > w[1] - r && y < w[1] + w[3] + r) return true;
    }
    return false;
  }
  // walking almost straight into a corner slips round it
  function round(e, dx, dy, r) {
    var go = Math.min(1.5, Math.abs(dx || dy));
    for (var s = -1; s <= 1; s += 2) for (var k = 2; k <= 8; k += 3) {
      if (dx ? blocked(e.x + dx, e.y + s * k, r) : blocked(e.x + s * k, e.y + dy, r)) continue;
      if (dx) { if (!blocked(e.x, e.y + s * go, r)) e.y += s * go; }
      else if (!blocked(e.x + s * go, e.y, r)) e.x += s * go;
      return;
    }
  }
  // slides along walls. e is anything with x and y
  function move(e, dx, dy, r) {
    var steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 6));
    dx /= steps; dy /= steps;
    for (var i = 0; i < steps; i++) {
      if (dx) { if (!blocked(e.x + dx, e.y, r)) e.x += dx; else if (Math.abs(dy) < Math.abs(dx) * 0.5) round(e, dx, 0, r); }
      if (dy) { if (!blocked(e.x, e.y + dy, r)) e.y += dy; else if (Math.abs(dx) < Math.abs(dy) * 0.5) round(e, 0, dy, r); }
    }
  }
  function clear(x0, y0, x1, y1, r) {
    var d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 8));
    for (var i = 1; i <= n; i++) if (blocked(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r)) return false;
    return true;
  }

  // ---- one distance grid for each goal, made the first time it is asked for. The map never changes, so they are kept.
  var free = new Uint8Array(COLS * ROWS);
  for (var cy = 0; cy < ROWS; cy++) for (var cx = 0; cx < COLS; cx++) free[cy * COLS + cx] = blocked(cx * CELL + 8, cy * CELL + 8, R + 1) ? 0 : 1;   // a little room, so paths do not scrape along walls
  var grids = new Map(), queue = new Uint16Array(COLS * ROWS);
  function cellOf(x, y, precise) {
    var c = Math.max(0, Math.min(COLS - 1, Math.floor(x / CELL))), r = Math.max(0, Math.min(ROWS - 1, Math.floor(y / CELL)));
    var at = r * COLS + c;
    if (free[at]) return at;
    var best = Infinity;
    for (var d = 1; d < 8; d++) {
      if (best < (d - 0.5) * CELL) break;
      for (var j = -d; j <= d; j++) for (var i = -d; i <= d; i++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== d) continue;
        var nc = c + i, nr = r + j;
        if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS || !free[nr * COLS + nc]) continue;
        if (!precise) return nr * COLS + nc;
        var gap = Math.hypot(nc * CELL + 8 - x, nr * CELL + 8 - y);
        if (gap < best) { at = nr * COLS + nc; best = gap; }
      }
    }
    return at;
  }
  // Ground clicks can land in scenery. Snap those to the closest walkable tile.
  function destination(x, y) {
    if (!blocked(x, y, R)) return { x: x, y: y };
    var i = cellOf(x, y, true);
    return { x: i % COLS * CELL + 8, y: Math.floor(i / COLS) * CELL + 8 };
  }
  function grid(goal) {
    var g = grids.get(goal);
    if (g) return g;
    if (grids.size > 400) grids.clear();
    g = new Uint16Array(COLS * ROWS).fill(65535);
    var head = 0, tail = 0;
    g[goal] = 0; queue[tail++] = goal;
    while (head < tail) {
      var at = queue[head++], d = g[at] + 1, c = at % COLS;
      if (c > 0 && free[at - 1] && g[at - 1] > d) { g[at - 1] = d; queue[tail++] = at - 1; }
      if (c < COLS - 1 && free[at + 1] && g[at + 1] > d) { g[at + 1] = d; queue[tail++] = at + 1; }
      if (at >= COLS && free[at - COLS] && g[at - COLS] > d) { g[at - COLS] = d; queue[tail++] = at - COLS; }
      if (at < COLS * (ROWS - 1) && free[at + COLS] && g[at + COLS] > d) { g[at + COLS] = d; queue[tail++] = at + COLS; }
    }
    grids.set(goal, g);
    return g;
  }
  // the way to walk from (x, y) to (tx, ty): a unit vector, or zero when there. Cuts corners it can see past.
  function steer(x, y, tx, ty, precise) {   // to a goal on the right half it is the mirror image of the same way on the left half, so that no side has shorter ways
    if (tx > W / 2 || tx === W / 2 && x > W / 2) { var way = steerLeft(W - x, y, W - tx, ty, precise); way.x = -way.x; return way; }
    return steerLeft(x, y, tx, ty, precise);
  }
  function steerLeft(x, y, tx, ty, precise) {
    var dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy);
    if (d < 2) return { x: 0, y: 0 };
    if (clear(x, y, tx, ty, R)) return { x: dx / d, y: dy / d };
    // goals are rounded to 2 x 2 cells, so walkers with nearby goals share a grid
    var goal = precise ? cellOf(tx, ty, true) : cellOf(Math.floor(tx / 32) * 32 + 16, Math.floor(ty / 32) * 32 + 16), g = grid(goal);
    var at = cellOf(x, y, precise), bx = 0, by = 0;
    for (var i = 0; i < 14; i++) {
      var best = at, c = at % COLS, r = (at - c) / COLS;
      for (var j = -1; j <= 1; j++) for (var k = -1; k <= 1; k++) {
        var nc = c + k, nr = r + j, n = nr * COLS + nc;
        if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS || !free[n] || g[n] >= g[best]) continue;
        if (j && k && !(free[r * COLS + nc] && free[nr * COLS + c])) continue;
        best = n;
      }
      if (best === at) break;
      at = best;
      var px = (at % COLS) * CELL + 8, py = Math.floor(at / COLS) * CELL + 8;
      if (i > 0 && !clear(x, y, px, py, R)) break;
      bx = px; by = py;
    }
    dx = (bx || tx) - x; dy = (by || ty) - y; d = Math.hypot(dx, dy) || 1;
    return { x: dx / d, y: dy / d };
  }

  // ---- lanes as one long line: how far along is a point, and where is a distance. Measured from team 0's core.
  var parts = lanes.map(function (l) {
    var at = 0, out = [];
    for (var i = 1; i < l.length; i++) {
      var dx = l[i][0] - l[i - 1][0], dy = l[i][1] - l[i - 1][1], len = Math.hypot(dx, dy);
      out.push({ x: l[i - 1][0], y: l[i - 1][1], ux: dx / len, uy: dy / len, from: at, len: len });
      at += len;
    }
    return { list: out, len: at };
  });
  function along(lane, x, y) {
    var best = 0, off = 1e9;
    parts[lane].list.forEach(function (p) {
      var t = Math.max(0, Math.min(p.len, (x - p.x) * p.ux + (y - p.y) * p.uy)), d = Math.hypot(x - p.x - p.ux * t, y - p.y - p.uy * t);
      if (d < off) { off = d; best = p.from + t; }
    });
    return { d: best, off: off };
  }
  function lanePoint(lane, d) {
    var l = parts[lane], p = l.list[0];
    d = Math.max(0, Math.min(l.len, d));
    for (var i = 0; i < l.list.length; i++) { p = l.list[i]; if (d <= p.from + p.len) break; }
    return { x: p.x + p.ux * (d - p.from), y: p.y + p.uy * (d - p.from) };
  }
  function bushAt(x, y) {   // which bush, counted from 1, or 0
    for (var i = 0; i < bushes.length; i++) if (inRect(bushes[i], x, y)) return i + 1;
    return 0;
  }
  function inRect(r, x, y) { return x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]; }

  LC.MobaMap = { w: W, h: H, walls: walls, cliffs: cliffs, trees: trees, stands: stands, pillars: pillars, bushes: bushes,
    lanes: lanes, laneLen: parts.map(function (p) { return p.len; }), spots: spots, camps: camps, court: court,
    mirror: mirror, towerSpots: towerSpots, blocked: blocked, move: move, clear: clear, steer: steer, destination: destination,
    along: along, lanePoint: lanePoint, inRect: inRect, bushAt: bushAt, heroR: R,
    inCourt: function (x, y) { return x > court.x && x < court.x + court.w && y > court.y && y < court.y + court.h; } };
})(window.LC);
