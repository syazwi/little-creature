/* Lima Pendekar, on screen: what stirs in the two worlds of moba-art-land.js. On the river side rings spread in the pools,
 * light runs over the deep water, a fish jumps, and feet splash; on the forest side fireflies drift about. All of it is
 * drawn under everybody's feet and under every mark of danger, and it changes nothing in the match. With little graphics
 * power, or reduced motion, it stays away: the painted ground has it all, standing still. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var M = LC.MobaMap, W = M.w, H = M.h;
  function chance(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
  // where the river shows between the houses, the boats and the mangroves
  var OPEN = [[150, 50], [216, 18], [330, 48], [436, 18], [522, 24], [612, 22], [88, 944], [262, 916], [366, 950], [540, 944], [566, 916]];
  var ponds = M.trees.filter(function (w) { return w[0] < W / 2; });
  ponds.forEach(function (w) { OPEN.push(w[3] > 50 ? [w[0] + 97, w[1] + 61] : [w[0] + w[2] * 0.5, w[1] + w[3] - 5]); });

  var glints = null, flies = null;
  function scatter() {
    var r = chance(4711), i;
    glints = []; flies = [];
    for (i = 0; i < 90; i++) glints.push([10 + r() * 630, i % 2 ? 4 + r() * 50 : H - 54 + r() * 50, 5 + r() * 9, r() * 6.3, 0.7 + r() * 0.8]);
    ponds.forEach(function (w) { for (i = 0; i < 5; i++) glints.push([w[0] + 8 + r() * (w[2] - 26), w[1] + 5 + r() * (w[3] - 10), 4 + r() * 6, r() * 6.3, 0.7 + r() * 0.8]); });
    for (i = 0; i < 34; i++) flies.push([880 + r() * 700, r() < 0.5 ? 20 + r() * 70 : H - 90 + r() * 70, r() * 6.3, 0.5 + r() * 0.6]);
    M.trees.forEach(function (w) { if (w[0] > W / 2) for (i = 0; i < 6; i++) flies.push([w[0] + r() * w[2], w[1] + r() * (w[3] + 16), r() * 6.3, 0.5 + r() * 0.6]); });
    for (i = 0; i < 22; i++) flies.push([1000 + r() * 580, 210 + r() * 540, r() * 6.3, 0.5 + r() * 0.6]);
  }
  function poolAt(x, y) {
    var list = LC.MobaLand.pools;
    for (var i = 0; i < list.length; i++) { var p = list[i], a = (x - p[0]) / (p[2] * 1.05), b = (y - p[1]) / (p[2] * 0.66); if (a * a + b * b < 1) return p; }
    return null;
  }

  Object.assign(LC.MobaScene.prototype, {
    buildLand: function () { if (!glints) scatter(); this.wakes = []; this.fish = null; this.fishNext = 0; this.water = LC.ArenaWater ? LC.ArenaWater.start(this) : null; },
    // the living water, over the painted one. It darkens with the ground at night
    stepWater: function (time) {
      var w = this.water;
      if (!w || w.off || !this.view) return;
      if (this.calm || !LC.Display.preset().flicker) { w.img.setVisible(false); w.last = -9; return; }
      var air = w.air || (w.air = new Set()); air.clear();
      this.shotViews.forEach(function (v) { air.add(v.spr); }); this.darts.forEach(function (v) { air.add(v.spr); });
      LC.ArenaWater.run(this, w, time / 1000, this.view, air);
      if (w.img.tintTopLeft !== this.ground.tintTopLeft) w.img.tint = this.ground.tint;
    },
    // a ring on the water, flat because we look from above and in front. The oldest makes room for the newest
    wake: function (x, y, r, life, a) { if (this.wakes.length > 40) this.wakes.shift(); this.wakes.push({ x: x, y: y, r: r, t: 0, life: life, a: a }); },
    drawLand: function (g, dt, time) {
      var P = LC.Display.preset(), v = this.view, s = time / 1000, self = this, night = this.dark > 0.4, i, q, k, n;
      if (this.calm || !P.flicker || !v) { this.wakes.length = 0; this.fish = null; return; }
      function near(x, y, pad) { return x > v.x - pad && x < v.x + v.w + pad && y > v.y - pad && y < v.y + v.h + pad; }
      if (v.x < 720) {
        if (!this.water || !this.water.img.visible) glints.forEach(function (q) { var a = Math.sin(s * q[4] + q[3]); if (a > 0.1 && near(q[0], q[1], 12)) g.fillStyle(night ? 0xffffff : 0xa7d8d2, a * 0.6).fillRect(q[0] + Math.sin(s * 0.5 + q[3]) * 4, q[1], q[2] * a, 1); });
        LC.MobaLand.pools.forEach(function (q, i) {
          if (!near(q[0], q[1], q[2])) return;
          k = (s / (3.6 + i % 3) + i * 0.37) % 1.6;   // a ring, then a pause
          if (k < 1) { n = q[2] * (0.12 + k * 0.62); g.lineStyle(1, 0xd2ece4, 0.42 * (1 - k)).strokeEllipse(q[0] + Math.sin(i * 2.4) * q[2] * 0.3, q[1] + Math.cos(i * 1.7) * q[2] * 0.14, n * 2, n * 1.05); }
        });
        this.splashes(time);
        this.jump(g, dt, time, near);
      } else this.fish = null;
      for (i = this.wakes.length - 1; i >= 0; i--) {
        q = this.wakes[i]; q.t += dt; k = q.t / q.life;
        if (k >= 1) { this.wakes.splice(i, 1); continue; }
        n = q.r * (0.3 + 0.7 * Math.sqrt(k)); g.lineStyle(1.1, 0xe2f6f0, q.a * (1 - k)).strokeEllipse(q.x, q.y, n * 2, n * 0.95);
      }
      var f = night ? this.nightG : g, big = night ? 1.5 : 1;   // at night they shine over the dark
      if (v.x + v.w > 860) for (i = 0; i < flies.length; i += P.density < 0.75 ? 2 : 1) {
        q = flies[i]; k = Math.sin(s * q[3] * 1.9 + q[2] * 3);
        var x = q[0] + Math.sin(s * q[3] * 0.6 + q[2]) * 17 + Math.sin(s * 1.3 + q[2]) * 4, y = q[1] + Math.cos(s * q[3] * 0.5 + q[2] * 2) * 10;
        if (night) k = k * 0.5 + 0.5;   // hardly one is out
        if (k <= 0 || !near(x, y, 6)) continue;
        f.fillStyle(0xd9f08a, 0.10 * k).fillCircle(x, y, 6 * big).fillStyle(0xe6f59a, 0.24 * k).fillCircle(x, y, 3 * big).fillStyle(0xfffbd0, k).fillRect(x - 0.8, y - 0.8, 1.6, 1.6);
      }
    },
    // feet in a pool. Only of those you can see: a ring must never give away who hides
    splashes: function (time) {
      var self = this;
      this.heroViews.forEach(function (v) {
        if (!v.on || v.h.act !== 'walk' || v.h.hp <= 0 || time < (v.wet || 0) || !poolAt(v.rx, v.ry)) return;
        v.wet = time + 230;
        self.wake(v.rx, v.ry + 1, 13, 0.6, 0.75);
        for (var i = 0; i < 3; i++) self.part(v.rx + (Math.random() - 0.5) * 12, v.ry - 1, (Math.random() - 0.5) * 34, -30 - Math.random() * 26, 170, 0.32, Math.random() < 0.5 ? 0xd2ece4 : 0x8fc0bd, 1);
        if (v.h === self.own()) self.say('kecipak', 7, v.rx, v.ry);
      });
    },
    jump: function (g, dt, time, near) {   // a fish, every few seconds, where the water in view is open
      var f = this.fish, k, x, y, up, d;
      if (!f) {
        if (time < this.fishNext) return;
        this.fishNext = time + 2600 + Math.random() * 4200;
        var list = OPEN.filter(function (q) { return near(q[0], q[1], -14); });
        if (!list.length) return;
        var at = list[Math.floor(Math.random() * list.length)];
        this.fish = { x: at[0], y: at[1], t: 0, way: Math.random() < 0.5 ? -1 : 1, red: Math.random() < 0.3 }; this.wake(at[0] - this.fish.way * 9, at[1], 8, 0.7, 0.8);
        return;
      }
      f.t += dt; k = f.t / 0.62;
      if (k >= 1) { this.wake(f.x + f.way * 9, f.y, 12, 0.8, 0.9); for (d = 0; d < 4; d++) this.part(f.x + f.way * 9, f.y - 1, (Math.random() - 0.5) * 40, -34 - Math.random() * 20, 170, 0.35, 0xd2ece4, 1); this.fish = null; return; }
      x = f.x + f.way * (k * 18 - 9); up = Math.sin(Math.PI * k) * 15; y = f.y - up; d = Math.cos(Math.PI * k) * -4 * 1;   // nose up, then nose down
      g.fillStyle(0x102c3a, 0.35).fillEllipse(x, f.y, 9, 3);
      g.fillStyle(0x1b1a24, 1).fillTriangle(x - f.way * 9, y - d - 3.4, x - f.way * 9, y - d + 3.4, x - f.way * 3, y).fillEllipse(x, y, 12, 6.4);
      g.fillStyle(f.red ? 0xd9764a : 0x9fb8c4, 1).fillTriangle(x - f.way * 8, y - d - 2.3, x - f.way * 8, y - d + 2.3, x - f.way * 3, y).fillEllipse(x, y, 10, 4.6);
      g.fillStyle(f.red ? 0xf2b483 : 0xe4eff2, 1).fillEllipse(x, y + 1, 7, 2); g.fillStyle(0x1b1a24, 1).fillRect(x + f.way * 3 - 0.5, y - 1.2, 1, 1);
    }
  });
})(window.LC);
