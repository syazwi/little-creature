/* Lima Pendekar, on screen: the wind. It is the same wind as in the wider world (LC.Wind, wind.js): bands of it pass over
 * the map, and tree crowns, bushes, grass and the banners of the gelanggang lean with it. The crowns are painted on the
 * ground too, so with little graphics power, or reduced motion, the moving ones stay away and nothing is missing. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var M = LC.MobaMap;
  function chance(seed) { return function () { seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // where grass grows: half of it along the lanes, the rest anywhere in the jungle. Always the same places
  function meadow() {
    var r = chance(77), out = [];
    function kind(x, r) {   // reeds among the grass by the river, ferns in the forest
      var a = Math.floor(r() * 10), b = Math.floor(r() * 3);
      return a < 1 ? 3 : a < 6 && x < 700 ? 4 : a < 6 && x > 900 ? 5 : b;
    }
    function good(x, y) {
      if (x < 16 || x > M.w - 16 || y < 78 || y > M.h - 72 || M.blocked(x, y, 7) || M.blocked(x, y - 9, 5)) return false;
      for (var l = 0; l < 3; l++) if (M.along(l, x, y).off < 32) return false;
      if (M.inRect([M.court.x - 34, M.court.y - 34, M.court.w + 68, M.court.h + 68], x, y) || Math.hypot(x < 800 ? x - 128 : x - 1472, y - 480) < 84) return false;
      if (M.bushes.some(function (b) { return M.inRect([b[0] - 8, b[1] - 6, b[2] + 16, b[3] + 22], x, y); }) || M.camps.some(function (c) { return Math.hypot(c.x - x, c.y - y) < 42; })) return false;
      return !out.some(function (q) { return Math.abs(q[0] - x) < 9 && Math.abs(q[1] - y) < 6; });
    }
    for (var i = 0; i < 900 && out.length < 190; i++) {
      var x = r() * M.w, y = r() * M.h;
      if (i % 2) { var lane = Math.floor(r() * 3), d = 90 + r() * (M.laneLen[lane] - 180), p = M.lanePoint(lane, d), q = M.lanePoint(lane, d + 2), n = Math.hypot(q.x - p.x, q.y - p.y) || 1, off = (34 + r() * 12) * (r() < 0.5 ? 1 : -1); x = p.x - (q.y - p.y) / n * off; y = p.y + (q.x - p.x) / n * off; }
      if (good(x, y)) out.push([Math.round(x), Math.round(y), kind(x, r)]);
    }
    return out;
  }
  var grass = null;

  Object.assign(LC.MobaScene.prototype, {
    buildWind: function () {
      grass = grass || meadow();
      this.windNext = this.leafNext = 0; this.crownPool = []; this.tuftPool = [];
      this.tufts = grass.map(function (q) { return { im: null, key: 'tuft' + q[2] + 'w', x: q[0], y: q[1], bend: 0, brushed: -999, way: 1 }; });   // only those in view have a picture
    },
    // someone leaps over the trees: the crowns he passes lose some leaves. Over the stands, the people cheer
    overTrees: function (e, mine) {
      var self = this, green = [0x8ab75f, 0x5c8a4c, 0x3f6b3c, 0xb5cf7a], n = 5, i, leaves = false, stands = false;
      function over(list, x, y) { return list.some(function (w) { return M.inRect([w[0] - 6, w[1] - 10, w[2] + 12, w[3] + 14], x, y); }); }
      for (i = 1; i < n; i++) (function (k) {
        var x = e.x + (e.tx - e.x) * k, y = e.y + (e.ty - e.y) * k;
        if (over(M.stands, x, y)) stands = true;
        if (!over(M.trees, x, y)) return;
        leaves = true;
        self.time.delayedCall(k * 240, function () {
          if (!self.m) return;
          for (var j = LC.Display.effectCount(11); j > 0; j--) { var a = Math.random() * 6.28, q = 24 + Math.random() * 44; self.part(x + Math.cos(a) * 9, y - 12 + Math.sin(a) * 6, Math.cos(a) * q + (e.tx - e.x) * 0.25, Math.sin(a) * q * 0.7 - 26, 70, 0.6 + Math.random() * 0.5, green[j % 4], j % 3 ? 3 : 2); }
        });
      })(i / n);
      this.puffsAt(e.x, e.y + 2, 4, 28, 6, 0.4, 0.45);
      if (leaves) this.say('daun', mine ? 1 : 4, (e.x + e.tx) / 2, (e.y + e.ty) / 2);
      if (stands) this.cheerUntil = Math.max(this.cheerUntil || 0, this.time.now + 1100);
    },
    wind: function (time) {
      if (time < this.windNext || !this.view) return;
      var P = LC.Display.preset(), still = this.calm || !P.flicker, v = this.view, secs = time / 1000, W = LC.Wind, m = this.m, self = this;
      this.windNext = time + (P.density < 0.5 ? 190 : 90);
      function lean(x, y) { return still ? 0 : Math.max(-2, Math.min(2, Math.round(W.wave(x, y, secs)))); }
      this.crowns(still, lean);
      var walkers = m ? this.heroViews.filter(function (q) { return q.on && q.h.act === 'walk' && q.h.hp > 0; }) : [];
      this.tufts.forEach(function (q) {
        var on = q.x > v.x - 24 && q.x < v.x + v.w + 24 && q.y > v.y - 16 && q.y < v.y + v.h + 28;
        if (!on) { if (q.im) { self.tuftPool.push(q.im.setVisible(false)); q.im = null; } return; }
        if (!q.im) { q.im = (self.tuftPool.pop() || self.add.image(0, 0, 'moba', q.key + 0).setOrigin(0.5, 1)).setPosition(q.x, q.y + 1).setDepth(q.y).setFrame(q.key + q.bend).setVisible(true); }
        var bend = lean(q.x, q.y), back;
        for (var i = 0; i < walkers.length; i++) { var dx = q.x - walkers[i].rx; if (Math.abs(dx) < 12 && Math.abs(q.y - walkers[i].ry) < 9) { q.brushed = time; q.way = dx < 0 ? -1 : 1; break; } }   // it parts round your feet
        back = (time - q.brushed) / 440;
        if (back < 1) bend = Math.round(bend * back + q.way * 3 * (1 - back));
        if (bend !== q.bend) { q.bend = bend; q.im.setFrame(q.key + bend); }
      });
      this.bushes.forEach(function (b) {
        if (!self.sees(b.x, b.y, 60)) return;
        b.rows.forEach(function (r, n) { var bend = lean(b.x, r.y + n * 3) * (r.flipX ? -1 : 1), key = r.getData('key') + (bend ? 'w' + bend : ''); if (r.frame.name !== key) r.setFrame(key); });
      });
      this.flags.forEach(function (f, i) {
        if (self.sees(f.x, f.y, 30)) f.setFrame(f.getData('key') + (still ? '' : 'w' + Math.floor(time / 170 + i * 1.7) % 4));
      });
      if (!still && time > this.leafNext && !this.paused) {   // a leaf or two goes by
        this.leafNext = time + 420 + Math.random() * 500;
        this.part(v.x + Math.random() * v.w * 0.8, v.y + Math.random() * v.h, 34 + Math.random() * 26, 5 + Math.random() * 9, 0, 2.4, [0x8ab75f, 0xd9c46a, 0x6d984e][Math.floor(Math.random() * 3)], 2);
      }
    },
    // Only the crowns in view have a picture, taken in the order they were painted, so that they cover each other the same way
    crowns: function (still, lean) {
      var C = LC.MobaArt.crown, v = this.view, pool = this.crownPool, n = 0, list = LC.MobaArt.sway;
      if (!still) for (var i = 0; i < list.length; i++) {
        var q = list[i];
        if (q[0] < v.x - 60 || q[0] > v.x + v.w + 20 || q[1] < v.y - 50 || q[1] > v.y + v.h + 14) continue;
        var im = pool[n] || (pool[n] = this.add.image(0, 0, 'moba', 'crown0_0w0').setOrigin(0).setDepth(-9)), bend = lean(q[0] + 19, q[1] + 10);
        im.setFrame('crown' + q[2] + '_' + q[3] + 'w' + bend).setPosition(q[0] - C.pad, q[1]).setVisible(true);
        if (q[4] < C.h) im.setCrop(0, 0, C.w + C.pad * 2, q[4]); else if (im.isCropped) im.setCrop();
        n++;
      }
      for (; n < pool.length; n++) pool[n].setVisible(false);
    }
  });
})(window.LC);
