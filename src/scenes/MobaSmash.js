/* Lima Pendekar, on screen: Angkat Bumi, Badang's ultimate. He leaps like a boulder, the ground breaks where he comes down, and
 * everyone near is thrown up into the air. The rules are the leap in moba-sim.js; here is only what it looks like: how high he
 * is, the circle that shows where he will land, the slabs and cracks, and how the others fly. */
(function (LC) {
  'use strict';
  var S = LC.Moba, D = LC.MobaData, HIGH = 44, TOSS = 0.74, TOP = 38;   // HIGH: his leap, TOSS, TOP: how long and how high the others fly
  function part01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smash() { return D.heroes.badang.skills[2]; }

  Object.assign(LC.MobaScene.prototype, {
    // up quickly, a moment at the top, and down harder than he went up
    leapUp: function (h) {
      var u = this.since(h.actT) / smash().time;
      return h.hp <= 0 || u >= 1 ? 0 : HIGH * (u < 0.55 ? Math.sin(u / 0.55 * Math.PI / 2) : 1 - Math.pow((u - 0.55) / 0.45, 2.3));
    },
    leapBegins: function (e, who, quiet) {
      var sk = smash();
      this.landings.push({ h: who, x: e.tx, y: e.ty, r: sk.r, t: 0, life: sk.time, foe: who.team !== this.side, k: quiet ? 0.5 : 1 });
      this.puffsAt(e.x, e.y + 2, 7, 52, 9, 0.6, 0.5); this.streaks(e.x, e.y - 10, e.ax * 0.35, -1, quiet ? 6 : 14, [0xffffff, 0xe6c583, 0xd9a878], 300, 24);
      this.burst(e.x, e.y, 10, [0xb98757, 0x8a5f3f, 0xe6c583], 90); this.crack(e.x, e.y, 24);
    },
    drawLandings: function (g, dt) {   // everybody sees where he comes down, so there is a moment to run
      var n = 0, i, q, f, c;
      for (i = 0; i < this.landings.length; i++) {
        q = this.landings[i]; q.t += dt; f = part01(q.t / q.life);
        if (f >= 1 || q.h.hp <= 0 || q.h.act !== 'ult' && q.t > 0.12) continue;
        this.landings[n++] = q; c = q.foe ? 0xff4a3c : 0xffd694;
        g.fillStyle(c, 0.15 * q.k).fillCircle(q.x, q.y, q.r); g.fillStyle(c, 0.24 * q.k).fillCircle(q.x, q.y, q.r * f); g.lineStyle(2, c, 0.95 * q.k).strokeCircle(q.x, q.y, q.r);
        g.fillStyle(0x1a1520, 0.34 * f).fillEllipse(q.x, q.y + 1, 14 + 26 * f, 5 + 10 * f);   // his shadow
      }
      this.landings.length = n;
    },
    // the ground breaks
    leapLands: function (e, near) {
      var x = e.x, y = e.y, i, a, n = 9, slabs = [], turn = Math.random() * 6.28;
      for (i = 0; i < n; i++) { a = turn + (i + Math.random() * 0.5) / n * Math.PI * 2; slabs.push({ a: a, d: e.r * (0.42 + Math.random() * 0.2), s: 9 + Math.random() * 6, up: 7 + Math.random() * 7 }); }
      slabs.sort(function (p, q) { return Math.sin(p.a) - Math.sin(q.a); });   // the far ones first
      if (this.quakes.length < 14) this.quakes.push({ x: x, y: y, t: 0.7, felt: 1, small: true, open: 0, cracks: this.splits(12, 5, 7, 4, 4, 1.3), slabs: slabs, r: e.r, tint: 0xff9a3c });
      this.ring(x, y, 10, e.r + 8, 0.36, 0xffe0a0, 6, 0.4); this.puffsAt(x, y + 2, 10, e.r * 1.9, 12, 0.8, 0.45);
      this.burst(x, y - 4, 20, [0xb98757, 0x8a5f3f, 0xe6c583], 130);
      for (i = LC.Display.effectCount(16); i > 0; i--) { a = Math.random() * 6.28; this.part(x + Math.cos(a) * e.r * 0.4, y + Math.sin(a) * e.r * 0.3, Math.cos(a) * 60, -120 - Math.random() * 130, 560, 0.45 + Math.random() * 0.25, [0x8a5f3f, 0xb98757, 0x5b3c30][i % 3], i % 3 ? 3 : 2); }   // stones
      this.say('bumi', near ? 0 : 2, x, y); this.say('crack', near ? 1 : 3, x, y);
      if (near) this.shake(8, 420); else if (this.sees(x, y, 40)) this.shake(3.5, 260);
    },
    drawSlabs: function (g, q) {   // pieces of the ground that stand up round him, and sink back
      var rise = part01(q.open / 0.09), sink = part01((q.open - 0.35) / 1.6), a = part01((4.5 - q.t) / 1.4);
      g.fillStyle(0x2b1c18, 0.4 * a * rise).fillEllipse(q.x, q.y, q.r * 0.95, q.r * 0.6);
      var lit = q.tint ? part01(1 - q.open / 0.75) * a : 0, thin = q.r < 30 ? 0.7 : 1; if (lit) g.fillStyle(q.tint, 0.6 * lit).fillEllipse(q.x, q.y, q.r * 0.9, q.r * 0.56).fillStyle(0xffffff, 0.5 * lit * lit).fillEllipse(q.x, q.y, q.r * 0.5, q.r * 0.3);   // the light of the blow, still down there and on the edges of the slabs
      q.slabs.forEach(function (s) {
        var ox = Math.cos(s.a), oy = Math.sin(s.a) * 0.8, px = -Math.sin(s.a), py = Math.cos(s.a) * 0.8, x = q.x + ox * s.d, y = q.y + oy * s.d, up = s.up * rise * (1 - sink * 0.72) * (oy > 0.2 ? 0.55 : 1), h = s.s * 0.55;   // in front of him they lie flatter, or we would only see their dark side
        function at(o, p, z) { return { x: x + ox * o + px * p, y: y + oy * o + py * p - z }; }
        var i0 = at(-h, -h * 0.7, 0), i1 = at(-h, h * 0.7, 0), o0 = at(h, -h, 0), o1 = at(h, h * 0.9, 0), l0 = at(h, -h, up), l1 = at(h, h * 0.9, up);
        g.fillStyle(oy > 0.2 ? 0x7a5238 : 0x4a3026, a).fillPoints([o0, o1, l1, l0], true); g.fillStyle(0xb48a5e, a).fillPoints([i0, i1, l1, l0], true);
        if (lit) g.fillStyle(q.tint, 0.55 * lit).fillPoints([i0, i1, l1, l0], true);
        g.lineStyle(1.2 * thin, 0x3d281c, 0.9 * a).strokePoints([i0, i1, l1, l0], true); g.lineStyle(1.4 * thin, 0xe9c896, 0.9 * a).lineBetween(l0.x, l0.y, l1.x, l1.y); if (lit) g.lineStyle(1.6 * thin, q.tint, lit).lineBetween(l0.x, l0.y, l1.x, l1.y);
      });
    },
    // up they go. The big ones stand like a hill
    toss: function (v, target) { if (target.kind !== 'giant' && !(target.type === 'beast' && D.camps[target.kind].heavy)) { v.tossT = TOSS; v.tossWay = Math.random() < 0.5 ? -1 : 1; } },
    tossing: function (v, dt) {   // after they have been drawn at their place
      v.tossT -= dt;
      var u = 1 - v.tossT / TOSS, up = 4 * u * (1 - u) * (this.calm ? 10 : TOP);
      if (u >= 1) { this.puffsAt(v.rx, v.ry + 2, 4, 26, 7, 0.45, 0.5); return; }
      v.spr.y -= up;
      if (v.h) { v.over = up; if (!this.calm) v.spr.rotation += Math.sin(u * Math.PI) * 0.36 * v.tossWay; }   // they tumble a little, never head down
    }
  });
})(window.LC);
