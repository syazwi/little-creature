/* Lima Pendekar, on screen: what breaks down. A tower shudders, leans and comes apart in pieces; the Tiang Seri ends the
 * match, with the camera going there by itself; and a hero who is knocked out sits down and sees stars.
 * The rules know nothing of this. A tower with no health is gone at once, and all here is only what it looks like. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, ZOOM = LC.MobaScene.ZOOM, CLOSE = 3;   // CLOSE: the zoom at the Tiang Seri
  function ease(a, b, k) { return a + (b - a) * k; }
  function part01(v) { return Math.max(0, Math.min(1, v)); }
  function smooth(k) { return k * k * (3 - 2 * k); }
  function some(a, b) { return a + Math.random() * (b - a); }
  // when a tower comes apart, in seconds, and how far it leans before that
  var BREAK = { outer: 0.62, inner: 0.62, core: 1.25 }, LEAN = { outer: 0.26, inner: 0.22, core: 0.05 };
  // the pieces of a tower, cut from its own picture: [x, y, wide, high]. Its stone foot stays
  var PIECES = {
    outer: [[4, 0, 40, 23], [15, 13, 18, 16], [10, 28, 14, 15], [24, 28, 14, 15], [10, 43, 14, 14], [24, 43, 14, 14]],
    inner: [[7, 4, 10, 24], [31, 4, 10, 24], [12, 25, 24, 7], [10, 31, 14, 13], [24, 31, 14, 13], [10, 44, 14, 13], [24, 44, 14, 13]],
    core: [[8, 0, 56, 21], [25, 18, 22, 18], [26, 35, 20, 13], [26, 47, 20, 13], [12, 59, 24, 16], [36, 59, 24, 16], [26, 74, 20, 13], [12, 74, 12, 15], [48, 74, 12, 15]]
  };
  // where light shows through the Tiang Seri before it bursts, counted from its foot
  var CRACKS = [[[-3, -12], [3, -20], [-2, -27], [4, -35]], [[4, -34], [-3, -42], [2, -50], [-4, -58]], [[-20, -8], [-17, -17], [-21, -26]], [[20, -10], [17, -19], [21, -28]], [[-18, -34], [-9, -35], [0, -33], [10, -36], [19, -34]]];
  var WOOD = [0x8a5f3f, 0xb98757, 0x5b3c30, 0x4b4652], DUST = [0xcbb088, 0xa98d6d, 0x8c7763];
  var STAR = { kancil: [16, 17], pelita: [0, 28] };   // where the stars go round, from the foot. Everyone else: just over the head

  var MAIL = 0.95;   // seconds that the armour needs before the Tiang Seri itself gives way

  Object.assign(LC.MobaScene.prototype, {
    clearFalls: function () {
      (this.pieces || []).forEach(function (p) { p.im.destroy(); });
      this.towerViews.forEach(function (v) { if (v.fall && v.fall.top) v.fall.top.destroy(); });
      this.pieces = []; this.puffs = []; this.quakes = []; this.landings = []; this.finale = null; this.zoom = ZOOM;
      this.cameras.main.setZoom(ZOOM);
    },
    puff: function (x, y, vx, vy, r0, r1, life, a) { if (this.puffs.length < 60) this.puffs.push({ x: x, y: y, vx: vx, vy: vy, r0: r0, r1: r1, t: 0, life: life, a: a, c: DUST[Math.floor(Math.random() * 3)] }); },
    puffsAt: function (x, y, n, wide, r, life, a) {
      n = LC.Display.effectCount(n);
      for (var i = 0; i < n; i++) { var k = n > 1 ? i / (n - 1) * 2 - 1 : 0; this.puff(x + k * wide * 0.5, y + some(-3, 3), k * wide * some(0.7, 1.3), some(-16, -4), r * 0.4, r * some(0.8, 1.3), life * some(0.7, 1), a); }
    },

    // ------------------------------------------------------------------ a tower that breaks down
    // Called once, when its health has run out. false when nobody can see it: then it is rubble at once
    topple: function (v) {
      var t = v.t, core = t.tier === 'core', T = v.key + '1', H = v.spr.frame.height, foot = H - 9;
      if (!core && !this.sees(t.x, t.y - 30, 50)) return false;
      if (this.time.now - this.bornAt < 2500) return false;   // back in the middle of a match: this one fell long ago
      var top = this.add.image(t.x, t.y + 5, 'moba', T).setOrigin(0.5, LC.MobaArt.anchor[T]).setDepth(t.y + 4.1).setCrop(0, 0, v.spr.frame.width, foot);
      v.state = 2; v.lean = 0; v.spr.setFrame(T).setCrop(0, foot, v.spr.frame.width, 9); v.glow.setScale(v.glow0).setAlpha(0.35);
      v.fall = { t: core ? -99 : 0, way: t.team ? 1 : -1, top: top, said: 0, broke: false };   // the Tiang Seri waits for the camera
      if (!core) this.say('crack', 1, t.x, t.y, true);
      return true;
    },
    drawFalls: function (g, o, dt, time) {
      var self = this;
      this.towerViews.forEach(function (v) {
        var f = v.fall, t = v.t, at, core, u;
        if (!f || f.broke) return;
        f.t += dt; core = t.tier === 'core'; at = BREAK[t.tier]; u = part01(f.t / at);
        var shake = self.calm ? 0 : Math.sin(f.t * 74) * (core ? 0.4 + u * 1.7 : 1.1 * (1 - u * 0.5));
        if (f.t <= 0) shake = 0;
        v.lean = f.way * LEAN[t.tier] * Math.pow(core ? u : part01((f.t - 0.24) / (at - 0.24)), 2);
        f.jig = shake;
        f.top.setPosition(t.x + shake, t.y + 5).setRotation(v.lean); v.glow.setPosition(t.x + Math.sin(v.lean) * self.lampOf(t) + shake, t.y - Math.cos(v.lean) * self.lampOf(t));
        if (f.t <= 0) return;
        if (Math.random() < 0.5) self.part(t.x + some(-11, 11), t.y - some(8, core ? 62 : 38), some(-14, 14), some(-10, 10), 260, some(0.3, 0.5), WOOD[Math.floor(Math.random() * 4)], Math.random() < 0.4 ? 2 : 1);
        if (Math.random() < 0.16) self.puff(t.x + some(-18, 18), t.y + 4, some(-16, 16), -6, 2, core ? 10 : 7, 0.6, 0.4);
        if (core) self.strain(o, v, f, u, time);
        if (f.t >= at) self.breakUp(v);
      });
      var n = 0, i, p;
      for (i = 0; i < this.pieces.length; i++) {
        p = this.pieces[i]; p.t += dt;
        if (p.t >= p.life) { p.im.destroy(); continue; }
        this.pieces[n++] = p;
        if (!p.still) {
          p.vy += 560 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.turn += p.spin * dt;
          if (p.y > p.floor && p.vy > 0) {
            p.y = p.floor;
            if (p.vy > 70) { if (p.big) { this.puffsAt(p.x, p.y + 4, 3, 12, 7, 0.5, 0.45); this.say(p.snd || 'thump', 4, p.x, p.y); } p.vy *= -0.34; p.vx *= 0.55; p.spin *= -0.45; }
            else { p.still = true; p.turn = Math.round(p.turn / 0.39) * 0.39; }
          }
        }
        if (!p.still) g.fillStyle(0x1a1520, 0.22).fillEllipse(p.x, p.floor + 5, 15, 5);
        p.im.setPosition(p.x, p.y).setRotation(p.turn).setAlpha(part01((p.life - p.t) / 0.5));
      }
      this.pieces.length = n; n = 0;
      for (i = 0; i < this.puffs.length; i++) {
        p = this.puffs[i]; p.t += dt;
        if (p.t >= p.life) continue;
        this.puffs[n++] = p;
        var k = p.t / p.life; p.x += p.vx * dt * (1 - k); p.y += p.vy * dt;
        o.fillStyle(p.c, p.a * (1 - k) * (1 - k)).fillCircle(p.x, p.y, ease(p.r0, p.r1, 1 - (1 - k) * (1 - k)));
      }
      this.puffs.length = n;
    },
    // the Tiang Seri before it bursts: light through the cracks, then rays from its lantern
    strain: function (o, v, f, u, time) {
      var t = v.t, c = D.teams[t.team].color, x = f.top.x, y = t.y + 5, self = this, top = y - 72, rays = part01((u - 0.4) / 0.6), i;
      CRACKS.forEach(function (list, n) {
        var show = part01((u - n * 0.11) / 0.34) * (list.length - 1);
        for (var k = 0; k < show; k++) {
          var a = list[k], b = list[k + 1], q = Math.min(1, show - k), bx = ease(a[0], b[0], q), by = ease(a[1], b[1], q);
          o.lineStyle(3.4, c, 0.35 + u * 0.35).lineBetween(x + a[0], y + a[1], x + bx, y + by); o.lineStyle(1.3, 0xffffff, 0.95).lineBetween(x + a[0], y + a[1], x + bx, y + by);
        }
      });
      if (rays > 0) for (i = 0; i < 7; i++) {
        var a = i * 0.8976 + (self.calm ? 0 : time / 1500), w = 0.07 + rays * 0.05, far = (50 + 90 * rays) * (i % 2 ? 0.75 : 1);
        o.fillStyle(i % 2 ? 0xffffff : c, 0.2 * rays).fillTriangle(x, top, x + Math.cos(a - w) * far, top + Math.sin(a - w) * far, x + Math.cos(a + w) * far, top + Math.sin(a + w) * far);
      }
      o.fillStyle(c, 0.4 * u).fillCircle(x, top, 8 + 12 * u).fillStyle(0xffffff, 0.85 * u).fillCircle(x, top, 3 + 6 * u);
      v.glow.setScale(v.glow0 * (1 + u * 1.2)).setAlpha(0.45 + u * 0.5);
      if (f.said < 3 && u > [0.02, 0.36, 0.68][f.said]) { f.said++; this.say(f.said === 1 ? 'rumble' : 'crack', 0, 0, 0, true); this.shake(1.5 + f.said * 1.2, 240); this.puffsAt(t.x, t.y + 5, 6, 46, 9, 0.7, 0.45); }
    },
    breakUp: function (v) {
      var t = v.t, f = v.fall, core = t.tier === 'core', T = v.key + '1', W = v.spr.frame.width, foot = v.spr.frame.height - 8, c = D.teams[t.team].color, self = this, lean = v.lean, cos = Math.cos(lean), sin = Math.sin(lean);
      f.broke = true; f.top.destroy(); f.top = null;
      v.spr.setCrop(); v.spr.setFrame(v.key + '2'); v.glow.setVisible(false);
      function fly(im, dx, dy, big, wild) {   // dx, dy: its middle, counted from the foot of the standing tower
        var high = part01(-dy / 70);
        self.pieces.push({ im: im, x: t.x + dx * cos - dy * sin, y: t.y + 5 + dx * sin + dy * cos, turn: lean, big: big, t: 0, still: false,
          vx: f.way * (core ? 12 : 26 + high * 46) + dx * (core ? 5.5 : 1.8) + some(-16, 16) * wild, vy: core ? some(-210, -90) * (0.5 + high) : some(-46, 6), spin: (f.way + dx / 14) * some(1.2, 3.4) * wild,
          floor: t.y + some(0, 11), life: core ? some(2.6, 3.3) : some(1.7, 2.2) });
      }
      PIECES[t.tier].forEach(function (q, i) {
        fly(self.add.image(0, 0, 'moba', T).setCrop(q[0], q[1], q[2], q[3]).setOrigin((q[0] + q[2] / 2) / W, (q[1] + q[3] / 2) / v.spr.frame.height).setDepth(t.y + 5 + i * 0.01), q[0] + q[2] / 2 - W / 2, q[1] + q[3] / 2 - foot, i < 3, 1);
      });
      if (v.arm) { fly(this.add.image(0, 0, 'moba', 'arm').setDepth(t.y + 5.2), 0, 5 - this.pivotOf(t), true, 1.5); if (!v.flew) fly(this.add.image(0, 0, 'moba', 'boulder').setDepth(t.y + 5.3), f.way * 14, -this.pivotOf(t), true, 1.2); }
      this.ring(t.x, t.y + 2, 8, core ? 110 : 50, core ? 0.7 : 0.45, 0xf0dcb4, core ? 7 : 4);
      this.puffsAt(t.x, t.y + 3, core ? 22 : 10, core ? 92 : 42, core ? 17 : 11, core ? 1.3 : 0.85, 0.6);
      this.burst(t.x, t.y - (core ? 34 : 20), core ? 60 : 26, WOOD, core ? 170 : 100);
      this.burst(t.x, t.y - this.lampOf(t), core ? 44 : t.tier === 'inner' ? 26 : 10, [c, 0xffffff, c], core ? 190 : 110);   // the light goes out in splinters
      if (t.tier === 'inner') { this.motif('batu', t.x, t.y - this.lampOf(t), 26, 1, c); this.say('shatter', 1, t.x, t.y, true); }
      if (core) {
        this.ring(t.x, t.y - 34, 10, 150, 0.6, 0xffffff, 9, this.calm ? 0.12 : 0.5); this.ring(t.x, t.y + 2, 4, 70, 0.9, c, 5);
        this.motif('suria', t.x, t.y - 30, 76, 1, c); this.say('collapse', 0, 0, 0, true); this.shake(11, 620);
      } else { this.say('fall', 1, 0, 0, true); if (this.sees(t.x, t.y, 0)) this.shake(6, 340); }
    },

    // ------------------------------------------------------------------ the end: everyone looks at the Tiang Seri
    // true when one has fallen. The result opens afterwards, or at the first tap
    startFinale: function (won) {
      var v = this.towerViews.find(function (q) { return q.t.tier === 'core' && q.t.hp <= 0; });
      if (!v) return false;
      if (!v.fall && !this.topple(v)) return false;
      var far = Math.hypot(v.t.x - this.look.x, v.t.y - this.look.y), pan = this.calm ? 0.01 : 0.6 + Math.min(0.75, far / 1300);   // with reduced motion it cuts there instead
      this.finale = { v: v, t: 0, pan: pan, x: this.look.x, y: this.look.y, z: this.zoom, won: won, sung: false, last: pan + 0.1 + BREAK.core + (this.ui.store.talk === 'off' ? 2 : 4) };   // time for Sang Murai's last words
      v.fall.t = -pan - 0.1;
      var mail = this.mailOf(v.t.id);   // the time was up and it still wore its armour: that goes first, when the camera is there
      if (mail && mail.up && !mail.fall) { this.finale.mail = mail; mail.last = true; v.fall.t -= MAIL; this.finale.last += MAIL; }
      var self = this;
      this.shotViews.forEach(function (q) { q.spr.setVisible(false); self.shotPool.push(q); }); this.shotViews.clear();
      this.decals.forEach(function (d) { d.ims.forEach(function (im) { im.destroy(); }); }); this.decals.clear(); this.copies.length = 0; this.beams.length = 0;
      return true;
    },
    stepFinale: function (dt) {
      var F = this.finale, v = F.v, c = D.teams[1 - v.t.team].color, w = this.view;
      F.t += dt;
      if (F.mail && F.t >= F.pan) { F.mail.last = false; this.mailDown(F.mail, v.t.team, v.t.x, v.t.y, true); F.mail = null; }
      if (!v.fall.broke) return;
      if (!F.broke) { F.broke = F.t; this.ui.cueMurai('core_fall'); this.ui.cueMurai(F.won ? 'win' : 'lose'); }
      if (!F.sung && (F.shown || F.t > F.last - 1.55)) { F.sung = true; this.say(F.won ? 'win' : 'lose', 0, 0, 0, true); if (F.won) this.cheer(true); }
      if (!F.shown && F.t >= F.last) this.endFinale();
      if (Math.random() < 0.5) this.part(v.t.x + some(-26, 26), v.t.y - some(0, 14), some(-6, 6), some(-46, -20), 0, some(0.8, 1.5), Math.random() < 0.6 ? D.teams[v.t.team].color : 0xffd9a0, 1);   // embers
      if (w && F.won && F.sung && Math.random() < 0.6) this.part(w.x + Math.random() * w.w, w.y - 2, some(-14, 14), some(34, 70), 6, 2.6, [c, 0xffd694, 0xffffff][Math.floor(Math.random() * 3)], 2);   // and paper in the winners' colour
    },
    endFinale: function () { if (this.finale.shown) return; this.finale.shown = true; this.ui.openResult(); },
    // a tap or a key goes straight to the result, but not before the tower is down: at the end of a fight everyone is still tapping
    skipFinale: function () {
      var F = this.finale;
      if (!F || F.shown) return false;
      if (F.broke && F.t > F.broke + 0.6) this.endFinale();
      return true;
    },
    joy: function (u) { return u.hp > 0 && u.team === this.m.winner && this.finale.v.fall.broke && !this.calm ? Math.abs(Math.sin(this.time.now / 150 + u.id * 1.7)) * 6 : 0; },   // the winners hop
    finaleLook: function () {   // where the camera is, and how close
      var F = this.finale, k = part01(F.t / F.pan), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2;
      this.look.x = ease(F.x, F.v.t.x, e); this.look.y = ease(F.y, F.v.t.y - 26, e);
      this.zoom = this.calm ? CLOSE : ease(F.z, CLOSE, smooth(part01(F.t / (F.pan + 0.7))));
    },

    // ------------------------------------------------------------------ knocked out: three stars go round
    dizzy: function (o, v, time) {
      var h = v.h, top = LC.HeroArt && LC.HeroArt.head(h.kind), at = top ? [top[0], top[1] - 2] : STAR[h.kind] || [1, LC.MobaArt.height[h.kind] - 2], cx = v.spr.x + (v.flip ? -at[0] : at[0]), cy = v.ry - at[1], a = v.spr.alpha;
      for (var i = 0; i < 3; i++) {
        var q = i * 2.094 + (this.calm ? 0.5 : time / 260), x = Math.round(cx + Math.cos(q) * 10), y = Math.round(cy + Math.sin(q) * 3.4), s = Math.sin(q) > -0.2 ? 1 : 0;   // the one behind is smaller
        o.fillStyle(0x3a2430, 0.8 * a).fillRect(x - 2 - s, y - 1, 5 + s * 2, 3).fillRect(x - 1, y - 2 - s, 3, 5 + s * 2);
        o.fillStyle(0xffd166, a).fillRect(x - 1 - s, y, 3 + s * 2, 1).fillRect(x, y - 1 - s, 1, 3 + s * 2); o.fillStyle(0xfff6d0, a).fillRect(x, y, 1, 1);
      }
    }
  });
})(window.LC);
