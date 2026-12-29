/* Lima Pendekar, on screen: Pusaran, the whirlwind of Sang Bualang. It rushes away from him, sucks in everyone near it, and whoever
 * it touches flies round in it, high above the ground, until they fall. Heads stay up: they tilt, but nobody turns over.
 * The rule is in moba-sim.js (whirl), the funnel in moba-art-pusaran.js. */
(function (LC) {
  'use strict';
  var S = LC.Moba, D = LC.MobaData, A = LC.MobaArt, SIZE = A.putingSize, HIGH = 40, WAY = 13, LEAF = [0x5fa04a, 0x8fc46a, 0xd9a256, 0x7a5238];
  function part01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function skill() { return D.heroes.bualang.skills[1]; }

  Object.assign(LC.MobaScene.prototype, {
    // ------------------------------------------------------------------ the funnel
    putingReady: function (m) { if (m.heroes.some(function (h) { return S.spec(h).skills[1].id === 'pusaran'; })) A.puting(this); },
    putingNew: function (d, z) {
      var key = A.puting(this), self = this;
      d.ims = ['far0', 'near0'].map(function (k) { return self.add.image(z.x, z.y, key, k).setOrigin(0.5, SIZE.foot); });
      d.lean = 0; d.leaf = Math.random() * 6;
    },
    putingMove: function (d, x, y, k, time) {
      var z = d.z, sk = skill(), age = sk.last - z.left, grow = part01(age / 0.16), out = part01((z.left + 0.05) / 0.2), f = Math.floor(time / 42) % SIZE.frames, size = (0.45 + 0.55 * grow) * (0.7 + 0.3 * out), i, a, v, r;
      d.lean += ((z.vx || 0) * 0.0013 - d.lean) * 0.14; d.at = { x: x, y: y };   // it leans the way it goes, and stands up when it stops
      d.ims[0].setFrame('far' + f).setDepth(y - 7); d.ims[1].setFrame('near' + f).setDepth(y + 7);
      d.ims.forEach(function (im) { im.setPosition(x, y + 3).setScale(size * (2 - out), size).setRotation(d.lean).setAlpha(k * out * grow); });
      if (this.calm) return;
      for (i = 0; i < (LC.Display.preset().flicker ? 7 : 3); i++) {   // leaves that fly round it, seen when they are on the near side
        a = time / (115 + i * 9) + i * 2.3 + d.leaf; if (Math.sin(a) < -0.15) continue;
        v = 0.2 + (i * 0.37 + time / 2600) % 0.8; r = SIZE.wide(v) + 4;
        this.over.fillStyle(LEAF[i % 4], k * out).fillRect(x + Math.cos(a) * r + d.lean * v * SIZE.tall - 1, y - v * SIZE.tall * size + Math.sin(a) * r * 0.26, i % 2 ? 3 : 2, 2);
      }
    },
    // on the ground: the circle it hits in, and the air that runs into it from all sides
    putingGround: function (g, z, k, foe, time) {
      var sk = skill(), out = part01((z.left + 0.05) / 0.2), few = !LC.Display.preset().flicker, n = few || this.calm ? 8 : 18, i, j, p, a, r, x0, y0, x, y, c = foe ? 0xffb0a4 : 0xffffff;
      k *= out;
      g.fillStyle(0x2f4f86, 0.1 * k).fillCircle(z.x, z.y, sk.draw); g.lineStyle(1.4, foe ? 0xff4a3c : 0xd8ecff, 0.42 * k).strokeCircle(z.x, z.y, sk.draw);
      g.fillStyle(0x3f66a4, 0.34 * k).fillCircle(z.x, z.y, z.r); g.lineStyle(2, foe ? 0xff4a3c : 0xd8ecff, 0.95 * k).strokeCircle(z.x, z.y, z.r);
      for (i = 0; i < n; i++) {
        p = this.calm ? (i % 3) / 3 : (time / 430 + i * 0.381966) % 1; a = i * 2.4 + z.id;
        for (j = 0; j < 5; j++) {   // each a bent line, thicker and brighter the nearer it is
          var q = p + j * 0.05; if (q > 1) break;
          r = sk.draw * (1 - q * q * 0.86); x = z.x + Math.cos(a + q * 2.3) * r; y = z.y + Math.sin(a + q * 2.3) * r;
          if (j) g.lineStyle(1 + q * 1.6, i % 3 ? c : 0xa8ccf0, (0.2 + 0.7 * q) * k).lineBetween(x0, y0, x, y);
          x0 = x; y0 = y;
        }
      }
      if (this.calm || few && Math.random() < 0.6) return;
      a = Math.random() * 6.28; r = sk.draw * (0.7 + Math.random() * 0.35);   // sand, leaves and grass fly in
      this.part(z.x + Math.cos(a) * r, z.y + Math.sin(a) * r, -Math.cos(a) * r * 2.4 - Math.sin(a) * 70 + (z.vx || 0) * 0.8, -Math.sin(a) * r * 2.4 + Math.cos(a) * 70 + (z.vy || 0) * 0.8 - 20, 0, 0.36, [0xe6c583, 0x8fc46a, 0xffffff, 0xd9a256][Math.floor(Math.random() * 4)], Math.random() < 0.5 ? 2 : 1);
    },
    putingEnds: function (z) {   // the wind goes out
      if (!this.sees(z.x, z.y, 40)) return;
      this.ring(z.x, z.y, 10, 44, 0.3, 0xd8ecff, 3); this.puffsAt(z.x, z.y + 2, 6, 60, 9, 0.5, 0.45);
    },

    // ------------------------------------------------------------------ those who are caught
    viewOf: function (u) { return u.type === 'hero' ? this.heroViews[u.id - 1] : u.type === 'laskar' ? this.laskarViews.get(u.id) : this.beastViews.find(function (q) { return q.b === u; }); },
    whirled: function (e) {
      var u = S.find(this.m, e.who), v = u && this.viewOf(u), mine = e.who === this.myId;
      if (!v || !v.spr) return;
      v.fly = { at: e.t, last: e.last, turn: Math.random() * 6.28, by: e.by }; v.tossT = 0;
      if (!mine && !this.sees(e.x, e.y, 30)) return;
      this.say('angkat', mine ? 0 : u.type === 'hero' ? 2 : 5, e.x, e.y); this.ring(e.x, e.y, 5, 24, 0.24, 0xffffff, 2); this.streaks(e.x, e.y - 8, 0, -1, u.type === 'hero' ? 9 : 4, [0xffffff, 0xd8ecff, 0xa8d0ff], 220, 16);
      if (mine) this.shake(3, 200);
    },
    airborne: function (v, dt) { if (v.fly) this.flying(v); else if (v.tossT > 0) this.tossing(v, dt); },   // after they have been drawn at their place
    flying: function (v) {
      var f = v.fly, u = v.h || v.l || v.b, spr = v.spr, t = this.bridgeClock() - f.at, k, a, up, env, hub, over = !S.effect(u, 'stun') && t > 0.2 && t < f.last - 0.12;
      if (over) { f.at -= f.last - 0.12 - t; t = f.last - 0.12; }   // somebody freed them: down
      k = t / f.last;
      if (k >= 1 || u.hp <= 0) {
        v.fly = null; if (!v.h) spr.setRotation(0);
        if (u.hp <= 0 || k > 1.5 || !this.sees(v.rx, v.ry, 20)) return;
        this.puffsAt(v.rx, v.ry + 2, 5, 32, 8, 0.5, 0.5); this.ring(v.rx, v.ry, 4, 18, 0.22, 0xe6c583, 2);
        this.say('jatuh', u.id === this.myId ? 0 : u.type === 'hero' ? 3 : 6, v.rx, v.ry); if (u.id === this.myId) this.shake(4, 180);
        return;
      }
      env = k < 0.26 ? Math.sin(k / 0.26 * Math.PI / 2) : k > 0.72 ? 1 - Math.pow((k - 0.72) / 0.28, 2) : 1;
      a = f.turn + t * (this.calm ? 0 : 11); up = env * (this.calm ? 14 : HIGH + Math.sin(a * 0.5) * 5);
      this.decals.forEach(function (d) { if (d.z.kind === 'pusaran' && d.z.by === f.by && d.at) hub = d.at; });
      spr.y -= up; if (v.h) v.over = up;
      if (this.calm) return;
      spr.x += Math.cos(a) * WAY * env; spr.y += Math.sin(a) * WAY * 0.3 * env;
      if (hub && Math.hypot(hub.x - v.rx, hub.y - v.ry) < 60) spr.setDepth(hub.y + (Math.sin(a) > 0 ? 8 : 0) + v.ry * 0.0001);   // round the back of it, and round the front
      spr.setFlipX(Math.sin(a) > 0);
      k = Math.cos(a) * 0.34 * env; if (v.h) spr.rotation += k; else spr.setRotation(k);
    }
  });
})(window.LC);
