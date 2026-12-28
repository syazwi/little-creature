/* Bangkit auras: a flame in the category's colours surrounds the hero and grows with every rise. The category motifs stay at the feet.
 * Flame silhouettes draw behind the hero, with rising streaks and lightning at the sides. All motion comes from time. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var R = LC.MobaData.rise, PI = Math.PI;
  function part01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  var MOVE = {
    // a wreath of leaves on the ground, and leaves that float up from it
    health: function (g, o, x, y, n, c, light, a, t) {
      var i, k, w0 = 9 + n * 2;
      for (i = 0; i < w0; i++) {
        var r = i * PI * 2 / w0 + t * 0.0005, lx = x + Math.cos(r) * 20, ly = y + Math.sin(r) * 9, ux = -Math.sin(r) * 5.2, uy = Math.cos(r) * 2.6, vx = Math.cos(r) * 2.2, vy = Math.sin(r) * 1.6, F = Math.sin(r) > 0.1 ? o : g;
        F.fillStyle(i % 2 ? c : light, a * 0.9).fillTriangle(lx - ux, ly - uy, lx + vx, ly + vy, lx + ux, ly + uy).fillTriangle(lx - ux, ly - uy, lx - vx, ly - vy, lx + ux, ly + uy);
      }
      for (i = 0, k = 2 + n * 2; i < k; i++) {
        var p = (t * 0.00036 + i / k) % 1, q = i * 2.4 + t * 0.0004, px = x + Math.cos(q) * 17 + Math.sin(t * 0.003 + i) * 2.5, py = y + Math.sin(q) * 7 - p * (20 + n * 5), s = 3.4 * Math.sin(PI * p), w = Math.sin(t * 0.004 + i * 2) * 1.6, G = Math.sin(q) > 0 ? o : g;
        if (s < 0.5) continue;
        G.fillStyle(i % 3 ? c : light, a * 0.95).fillTriangle(px - s, py + w * 0.4, px, py - s * 0.8, px + s, py - w * 0.4).fillTriangle(px - s, py + w * 0.4, px, py + s * 0.8, px + s, py - w * 0.4);
      }
    },
    // plates of a shield, turning slowly on a firm ring
    defence: function (g, o, x, y, n, c, light, a, t) {
      var k = 2 + n, i, j, q, w = 0.62 - n * 0.04;
      g.lineStyle(1.6, c, a * 0.9).strokeEllipse(x, y, 40, 18);
      for (i = 0; i < k; i++) {
        q = t * 0.0009 + i * PI * 2 / k; var G = Math.sin(q) > 0.1 ? o : g;
        G.lineStyle(3.4, c, a).beginPath(); for (j = 0; j <= 4; j++) { var u = q + (j / 4 - 0.5) * w; if (j) G.lineTo(x + Math.cos(u) * 20, y + Math.sin(u) * 9 - 3); else G.moveTo(x + Math.cos(u) * 20, y + Math.sin(u) * 9 - 3); } G.strokePath();
        G.lineStyle(1.2, light, a).beginPath(); for (j = 0; j <= 4; j++) { u = q + (j / 4 - 0.5) * w * 0.8; if (j) G.lineTo(x + Math.cos(u) * 20, y + Math.sin(u) * 9 - 5); else G.moveTo(x + Math.cos(u) * 20, y + Math.sin(u) * 9 - 5); } G.strokePath();
      }
    },
    // flames that lick upward
    power: function (g, o, x, y, n, c, light, a, t) {
      for (var i = 0, k = 5 + n * 2; i < k; i++) {
        var q = i * PI * 2 / k + 0.3, px = x + Math.cos(q) * 18, py = y + Math.sin(q) * 7.5, h = (4 + n * 1.3) * (1 + 0.45 * Math.sin(t * 0.011 + i * 2.3) + 0.25 * Math.sin(t * 0.023 + i * 5)), lean = Math.sin(t * 0.007 + i) * 1.6, G = Math.sin(q) > 0.15 ? o : g;
        G.fillStyle(c, a * 0.9).fillTriangle(px - 3, py + 1, px + 3, py + 1, px + lean, py - h); G.fillStyle(light, a * 0.8).fillTriangle(px - 1.4, py + 1, px + 1.4, py + 1, px + lean * 0.6, py - h * 0.55);
      }
    },
    // the wind: streaks run round the feet, and trail behind whoever runs
    speed: function (g, o, x, y, n, c, light, a, t, vx, vy) {
      var v = Math.hypot(vx, vy), i, j, q, k = 1 + n, G;
      for (i = 0; i < k; i++) {
        for (j = 0; j < 9; j++) {
          q = t * 0.0062 + i * PI * 2 / k - j * 0.17; G = Math.sin(q) > 0 ? o : g;
          G.lineStyle(3 - j * 0.26, c, Math.min(1, a * 1.25) * (1 - j / 9)).lineBetween(x + Math.cos(q) * 19, y + Math.sin(q) * 8 - 1, x + Math.cos(q - 0.17) * 19, y + Math.sin(q - 0.17) * 8 - 1);
        }
      }
      if (v < 30) return;
      for (i = 0; i < 1 + n; i++) {
        var p = (t * 0.0032 + i * 0.37) % 1, bx = x - vx / v * (12 + p * 16), by = y - 4 - i * 6 % 19 - vy / v * (6 + p * 8), l = 9 * (1 - p);
        g.lineStyle(1.8, light, a * (1 - p)).lineBetween(bx, by, bx - vx / v * l, by - vy / v * l);
      }
    },
    // small darts that circle one behind the other
    range: function (g, o, x, y, n, c, light, a, t) {
      for (var i = 0, k = 1 + n; i < k; i++) {
        var q = t * 0.0026 + i * PI * 2 / k, G = Math.sin(q) > 0 ? o : g, px = x + Math.cos(q) * 20, py = y + Math.sin(q) * 8.5 - 3, dx = -Math.sin(q) * 20, dy = Math.cos(q) * 8.5, d = Math.hypot(dx, dy); dx /= d; dy /= d;
        for (var j = 1; j < 5; j++) { var u = q - j * 0.14; G.fillStyle(c, a * 0.5 * (1 - j / 5)).fillRect(x + Math.cos(u) * 20 - 1, y + Math.sin(u) * 8.5 - 4, 2, 2); }
        G.lineStyle(2, light, a).lineBetween(px - dx * 6, py - dy * 6, px + dx * 2, py + dy * 2);
        G.fillStyle(c, a).fillTriangle(px + dx * 6, py + dy * 6, px + dx * 1 - dy * 3, py + dy * 1 + dx * 3, px + dx * 1 + dy * 3, py + dy * 1 - dx * 3);
      }
    }
  };

  Object.assign(LC.MobaScene.prototype, {
    energyFlame: function (g, o, who, x, y, n, dim, t, vx) {
      var palette = R.gifts[R.of[who.kind]];
      var big = LC.Moba.tiger(who) ? 1 : 0, width = 13 + n * 3 + big * 10;
      var height = LC.MobaMoves.tall(who) + 10 + n * 6;
      var pulse = this.calm ? 0 : Math.sin(t * 0.006) * 1.5, lean = this.calm ? 0 : Phaser.Math.Clamp(-vx * 0.025, -4, 4);
      var flame = [
        [-0.65, 0.02], [-1, -0.15], [-0.83, -0.29], [-1.12, -0.47], [-0.72, -0.4],
        [-0.88, -0.68], [-0.46, -0.57], [-0.49, -0.88], [-0.19, -0.72], [0.06, -1.08],
        [0.25, -0.76], [0.61, -0.94], [0.51, -0.57], [0.96, -0.73], [0.77, -0.4],
        [1.1, -0.48], [0.88, -0.25], [1, -0.12], [0.65, 0.02], [0, 0.08]
      ];
      function outline(scale) {
        return flame.map(function (point, i) {
          var tip = point[1] < -0.4 && i % 2 === 1;
          var flicker = tip ? Math.sin(t * 0.009 + i * 1.7) * 2 : 0;
          return { x: x + (point[0] * (width + pulse) + lean * -point[1]) * scale,
            y: y + (point[1] * height + flicker) * scale };
        });
      }
      var outer = outline(1), inner = outline(0.78);
      g.fillStyle(palette.color, 0.2 * dim).fillPoints(outline(1.12), true);
      g.fillStyle(palette.color, (0.28 + n * 0.025) * dim).fillPoints(outer, true);
      g.lineStyle(1.4, palette.light, 0.8 * dim).strokePoints(outer, true);
      g.fillStyle(palette.light, 0.34 * dim).fillPoints(inner, true);
      g.fillStyle(palette.light, 0.24 * dim).fillEllipse(x, y - height * 0.32, width * 1.15, height * 0.63);
      g.fillStyle(palette.color, 0.22 * dim).fillEllipse(x, y + 1, width * 2.5, 13 + n * 2);
      var count = Math.max(3, LC.Display.effectCount(4 + n * 2));
      for (var i = 0; i < count; i++) {
        var rise = (t * 0.0007 + i / count) % 1, side = i % 2 ? 1 : -1;
        var px = x + side * (width * (0.75 + (i % 3) * 0.12) - rise * 3) + lean * rise;
        var py = y - rise * height, alpha = Math.sin(rise * PI) * dim;
        o.lineStyle(i % 3 ? 1 : 1.7, i % 2 ? palette.color : palette.light, alpha * 0.8)
          .lineBetween(px, py, px + side, py - 4 - n * 2);
        o.fillStyle(palette.light, alpha).fillRect(px - 0.7, py - 2, 1.4, 1.4);
      }
      if (n >= 2 && !this.calm && LC.Display.preset().flicker) {
        var flash = t % 1100;
        if (flash < 190) {
          var side = Math.floor(t / 1100) % 2 ? 1 : -1, bx = x + side * (width + 3);
          o.lineStyle(1.4, palette.light, Math.sin(flash / 190 * PI) * dim).beginPath()
            .moveTo(bx + side * 2, y - height * 0.85).lineTo(bx - side * 4, y - height * 0.61)
            .lineTo(bx + side * 3, y - height * 0.65).lineTo(bx - side * 2, y - height * 0.36)
            .lineTo(bx + side * 4, y - height * 0.4).lineTo(bx, y - height * 0.17).strokePath();
        }
      }
    },
    // who: the hero, or whose copy it is. dim: how clearly it shows
    aura: function (g, o, who, x, y, dim, time, vx, vy) {
      var n = who.rises, kind = R.of[who.kind], G = R.gifts[kind], t = this.calm ? 900 : time + who.id * 517;
      if (!n) return;
      this.energyFlame(g, o, who, x, y, n, dim, t, vx || 0);
      MOVE[kind](g, o, x, y + 1, n, G.color, G.light, (0.36 + n * 0.08) * dim, t, vx || 0, vy || 0);
    },
    auraOf: function (g, o, v, time) {   // one hero, each frame. When there is more than before, it opens like a flower
      var h = v.h, mine = h.id === this.own().id;
      if (h.hp <= 0) return;
      if (v.rises === undefined) v.rises = this.m.t < 1 ? 0 : h.rises;
      if (h.rises > v.rises) this.riseUp(v, mine);
      v.rises = h.rises;
      this.aura(g, o, h, v.rx, v.ry, (h.team === this.side && !h.seen ? 0.45 : 1) * (mine ? 1 : 0.85), time, v.mx, v.my);
    },
    riseUp: function (v, mine) {
      var h = v.h, G = LC.MobaRise.gift(h.kind), x = v.rx, y = v.ry, i, a;
      this.ring(x, y, 8, 46, 0.6, G.color, 5, 0.3); this.ring(x, y, 4, 30, 0.45, G.light, 3); this.burst(x, y - 12, 20, [G.color, G.light, 0xffffff], 95);
      if (!this.calm) for (i = 0; i < 12; i++) { a = i * 0.524; this.part(x + Math.cos(a) * 16, y + Math.sin(a) * 6, 0, -46 - (i % 3) * 18, 0, 0.75, i % 2 ? G.color : G.light, 2); }
      this.say('bangkitlah', mine ? 0 : h.team === this.side ? 3 : 2, x, y);
      this.ui.number('rise' + h.id + h.rises, x, y - 52, mine ? G.text : 'Rises stronger!', 'up_' + R.of[h.kind]);
    },
    // 'trial': your small game begins. 'rose': it is over, for you or for somebody else
    playRise: function (e, who, mine) {
      var ui = this.ui;
      if (e.type === 'trial') { if (mine && !this.chief) ui.openTrial(e); return true; }
      if (e.type !== 'rose') return false;
      if (mine && !this.chief) ui.trialRose(e);
      if (e.won && e.rises === R.most && who) ui.announce(mine ? 'Your aura is full!' : who.name + ' has a full aura!', null, who.team);
      return true;
    }
  });
})(window.LC);
