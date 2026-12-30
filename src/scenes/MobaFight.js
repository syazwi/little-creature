/* Lima Pendekar, on screen: the fighting style of the wider world (combat-art.js), painted for ten heroes at once. Ribbons
 * behind blows, trails behind shots, the patterns of the powers, Laskar Perkasa's fists, and what the towers throw and burn.
 * Everything here is worked out from the match as it is shown, so a guest sees the same as the host. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, S = LC.Moba, A = LC.CombatArt, STEP = D.step;
  function ease(a, b, k) { return a + (b - a) * k; }
  function part01(v) { return Math.max(0, Math.min(1, v)); }
  var BOLD = 2.4;
  // what flies leaves a trail: its length, width and colour. Bolts take the colour of their side
  var TRAILS = { dart: [13, 2, 0xa4cdd1], damak: [16, 2, 0xd9f2e4], racun: [24, 3, 0x9be85a], bigdart: [30, 3, 0x8fe388], spell: [15, 3, 0x91cb69], spark: [15, 3, 0xffa945], wind: [17, 3, 0xa5d0ff], anakpanah: [22, 2.4, 0xfff0c8], guli: [12, 2.6, 0xffb09a], seligi: [26, 3.4, 0xffd98a], cahaya: [16, 4, 0xffd24a], percik: [20, 3, 0xffb347], gust: [22, 3, 0xa5e9e4],
    rock: [17, 4, 0xc9a877], pellet: [15, 2.4, 0xffc46a], wail: [15, 3, 0x5aa8c8], bolt0: [18, 3, 0x79e6da], bolt1: [18, 3, 0xff9276] };
  Object.assign(TRAILS, { sauh: [14, 4, 0x8fdbe0], rantai2: [20, 4, 0xffc46a], peluru_besar: [40, 8, 0xff9a3c], ikat: [26, 3, 0xffd24a], pancut: [34, 6, 0x9fe8ff] });   // the skills of MobaCast.js
  Object.keys(LC.MobaCast.heroes).forEach(function (k) { var q = LC.MobaCast.heroes[k]; if (q.trail) TRAILS[q.shot] = q.trail; });
  var LAMP = { outer: 40, inner: 52, core: 66 }, PIVOT = { outer: 37, core: 44 }, CUP = 30, RELEASE = 0.16;

  Object.assign(LC.MobaScene.prototype, {
    lampOf: function (t) { return LAMP[t.tier]; }, pivotOf: function (t) { return PIVOT[t.tier]; },

    // ------------------------------------------------------------------ patterns and strokes that play out by themselves
    motif: function (kind, x, y, r, dim, color) {
      if (this.motifs.length < 40) this.motifs.push({ kind: kind, x: x, y: y, r: r, t: 0, life: A.lasts(kind) / 1000, dim: dim || 1, color: color || A.colors[kind], n: Math.max(3, LC.Display.effectCount(r > 34 ? 14 : 9)) });
    },
    // v: the hero whose blow it is. It then moves along with them, and (x, y) is counted from their feet
    stroke: function (x, y, face, kind, reach, color, life, dim, v, turn) { if (this.strokes.length < 24) this.strokes.push({ x: x, y: y, face: face, kind: kind, reach: reach, color: color, t: 0, life: life, dim: dim || 1, v: v, sign: (turn || 1) * (Math.cos(face) < -0.01 ? -1 : 1), seed: 1 + Math.random() * 99 }); },
    paintSwing: function (o, x, y, face, kind, t, sign, reach, color, dim, seed, stroke) {
      var beat = A.beat(kind, t, sign), v = stroke && stroke.v;
      // A held hit frame also holds the tip. Follow the sprite through its lunge,
      // flip and squash, then keep the last sample while the trail dissolves.
      if (v && (kind === 'cut' || kind === 'magic')) {
        var tip = LC.MobaArt.tips[v.key], spr = v.spr;
        if (tip && /_(attack|big|cast|ult).*\dm?$/.test(v.key) && (kind === 'magic' || beat.fade === 1)) {
          var tx = tip[0] * spr.scaleX * (spr.flipX ? -1 : 1), ty = tip[1] * spr.scaleY;
          var c = Math.cos(spr.rotation), s = Math.sin(spr.rotation);
          var dx = spr.x + c * tx - s * ty - x, dy = spr.y + s * tx + c * ty - y;
          var r = Math.hypot(dx, dy);
          if (r > 10) { stroke.angle = Math.atan2(dy, dx); stroke.radius = r; }
        }
        if (stroke.radius) { beat.local = stroke.angle - face; reach = stroke.radius; }
      }
      o.save(); o.translateCanvas(x, y); o.rotateCanvas(face);
      A.swing(o, kind, beat, sign, reach, color, false, dim, BOLD, this.parts8, seed);
      o.restore();
    },
    // where a blow lands: white splinters, longest along the blow, in the colour of whoever gave it. local: you gave it or took it. big: a finishing blow
    impactBurst: function (x, y, face, heavy, local, color, big) {
      if (this.impacts.length >= 32) return;
      this.impacts.push({ x: x, y: y, face: face, t: 0, life: (big ? 0.32 : heavy ? 0.27 : 0.22) * (local ? 1 : 0.8), size: (big ? 27 : heavy ? 19 : 15) * (local ? 1 : 0.65), alpha: local ? 1 : 0.7, heavy: heavy, c: color || 0xff9a3c, seed: 1 + Math.random() * 99 });
    },
    drawImpact: function (o, q) {   // white, with a coloured and a dark edge: whoever is hit flashes white, and the sand is bright
      var p = q.t / q.life;
      o.save(); o.translateCanvas(q.x, q.y); o.rotateCanvas(q.face);
      if (p < 0.5) o.lineStyle(0.6 + 2.2 * (1 - p), q.c, 0.7 * (1 - p / 0.5) * q.alpha).strokeCircle(0, 0, q.size * (0.5 + 0.5 * p));   // gone early: the one who is hit must be seen
      A.splinters(o, p, q.size, q.c, q.alpha, { seed: q.seed, many: this.parts8 === 4 ? 5 : q.heavy ? 10 : 7, dark: 0.45, w: 2.4 + q.size * 0.1, flat: q.flat, even: q.even });
      o.restore();
    },
    drawFight: function (g, o, dt) {
      var i, n = 0, q, P = LC.Display.preset();
      this.parts8 = !P.flicker ? 4 : P.density < 1 ? 5 : 0;   // rounder on High
      for (i = 0; i < this.motifs.length; i++) {
        q = this.motifs[i]; q.t += dt;
        if (q.t >= q.life) continue;
        this.motifs[n++] = q;
        o.save(); o.translateCanvas(q.x, q.y); A.motif(o, q.kind, q.t / q.life, q.r, q.n, q.color, q.dim); o.restore();
      }
      this.motifs.length = n; n = 0;
      for (i = 0; i < this.strokes.length; i++) {
        q = this.strokes[i]; q.t += dt;
        if (q.t >= q.life || q.v && !q.v.on) continue;
        this.strokes[n++] = q; this.paintSwing(o, q.x + (q.v ? q.v.rx : 0), q.y + (q.v ? q.v.ry : 0), q.face, q.kind, q.t / q.life, q.sign, q.reach, q.color, q.dim, q.seed, q);
        if (!q.shed && q.t / q.life > 0.58) { q.shed = true; this.shed(q); }   // MobaSlash.js
      }
      this.strokes.length = n; n = 0;
      for (i = 0; i < this.impacts.length; i++) {
        q = this.impacts[i]; q.t += dt;
        if (q.t >= q.life) continue;
        this.impacts[n++] = q; this.drawImpact(o, q);
      }
      this.impacts.length = n; n = 0;
      for (i = 0; i < this.beams.length; i++) {
        q = this.beams[i]; q.t += dt;
        if (q.t >= q.life) continue;
        this.beams[n++] = q; this.drawBeam(g, o, q);
      }
      this.beams.length = n;
    },
    // the time an action has run, smooth between two steps of the match
    since: function (actT) { return Math.max(0, actT - STEP + (this.paused ? STEP : Math.min(STEP, this.acc))); },

    // Once per new shot, including extra darts in a volley. Recoil only moves the sprite.
    launch: function (v, s, by, nth) {
      v.tracer = null;
      if (!by || by.type !== 'hero' || !TRAILS[v.kind] || v.kind === 'sauh' || v.kind === 'rock') return;
      var gun = /^(peluru|peluru_besar|rantai2)$/.test(v.kind), color = TRAILS[v.kind][2];
      v.tracer = { spread: nth ? (nth === 1 ? 1 : -1) : A.rough(s.id) * 2 - 1, gun: gun };
      if (!this.sees(by.x, by.y, 40) || !by.seen && by.team !== this.side || by.hp <= 0) return;
      var b = this.heroViews[by.id - 1].body, mine = by.id === this.myId && !this.replay;
      var dx = s.line ? s.tx : s.tx - by.x, dy = s.line ? s.ty : s.ty - by.y, d = Math.hypot(dx, dy);
      if (!d || !nth && Math.hypot(s.x - by.x, s.y - by.y) > 42) return;
      dx /= d; dy /= d;
      var quiet = by.team === this.side && !mine, power = (gun ? 1 : 0.47) * (nth ? 0.55 : s.big ? 1.45 : 1);
      if (b && !this.calm) {
        b.vkx -= dx * 132 * power; b.vky -= dy * 88 * power;
        b.vr -= dx * 3 * power; b.vsx -= 2.8 * power; b.vsy += 2 * power;
      }
      if (mine && !nth && s.kind === 'attack' && this.time.now - this.hitShakeAt > 160) this.shake(gun ? 1.8 : 0.7, 65);
      // The cannon skills already flash at cast time.
      if (gun && s.kind !== 'attack') return;
      var reach = gun ? 25 : v.high || v.kind === 'damak' || v.kind === 'racun' ? 26 : 18;
      var x = by.x + dx * reach, y = by.y + dy * reach - v.lift;
      if (gun && !nth && !this.calm) this.muzzle({ x: by.x, y: by.y, ax: dx, ay: dy }, 0.68, quiet);
      if (!this.calm) {
        this.flare(x, y + 8, gun ? 23 : 14, color, quiet ? 0.45 : 0.9, 0.14);
        this.scatter(this.bitsOf(by), by.x, by.y, quiet || nth ? 1 : 3, { z: v.lift, ux: -dx, uy: -dy, speed: 48, up: 64, wide: 3 });
      }
      this.streaks(x, y, dx, dy, quiet || nth ? 2 : 5, [color, 0xffffff], 130, 5);
    },

    // The same look as LC.CombatArt.trail, from triangles: a line costs Phaser several times as much, and here a volley has twenty
    streak: function (o, x, y, dx, dy, len, width, color, alpha, small) {
      var w = width / 2, n = len * 0.65;
      o.fillStyle(color, 0.8 * alpha).fillTriangle(x - dx * len, y - dy * len, x - dy * w, y + dx * w, x + dy * w, y - dx * w);
      if (!small) o.fillStyle(0xffefbe, 0.88 * alpha).fillTriangle(x - dx * n, y - dy * n, x - dy * 0.7, y + dx * 0.7, x + dy * 0.7, y - dx * 0.7);
    },
    trail: function (o, v) {
      var T = TRAILS[v.kind], x = v.rx, y = v.ry - v.lift;
      if (v.drawn && T) {
        var dx = x - v.wx, dy = y - v.wy, d = Math.hypot(dx, dy);
        if (d > 0.4) { v.tx = dx / d; v.ty = dy / d; }
        var thin = v.spr.scaleX < 0.85, big = v.spr.scaleX > 1.5 ? 1.8 : 1;   // a laskar's, and a finishing blow
        if (v.tx !== undefined) {
          v.flown = (v.flown || 0) + d;
          var len = Math.min(v.flown, T[0] * (thin ? 0.7 : 1.7) * big);
          this.streak(o, x, y, v.tx, v.ty, len, thin ? 1.4 : T[1] * 2 * big, T[2], v.spr.alpha, thin);
          if (v.tracer && !this.calm && len > 4) {
            // Fan out the hot streaks behind the projectile, never the shot or its hit point.
            var skew = v.tracer.spread * 0.16, ux = v.tx - v.ty * skew, uy = v.ty + v.tx * skew;
            this.streak(o, x, y, ux, uy, len * 1.2, 2 * big, 0xfffced, v.spr.alpha, true);
            if (this.parts8 !== 4) {
              var tick = (v.flown / 21) % 1, off = (v.tracer.gun ? 6 : 4) * tick;
              this.streak(o, x - ux * len * tick - uy * off, y - uy * len * tick + ux * off, ux, uy, 6, 2, T[2], (1 - tick) * v.spr.alpha, true);
              this.streak(o, x - ux * len * 0.5 + uy * off, y - uy * len * 0.5 - ux * off, ux, uy, 4, 1.6, 0xffffff, tick * v.spr.alpha, true);
            }
          }
        }
      }
      v.drawn = true; v.wx = x; v.wy = y;
    },

    // ------------------------------------------------------------------ Laskar Perkasa
    drawTank: function (g, o, v, dt) {
      var l = v.l, T = D.teams[l.team], C = D.laskar.tank, spr = v.spr, at = this.since(l.actT), hit = l.act === 'attack', left = l.fx < 0, push = 0;
      g.fillStyle(0x1a1520, 0.34).fillEllipse(v.rx, v.ry + 1, 27, 9);
      if (!this.parts8) g.lineStyle(1.4, T.color, 0.75).strokeEllipse(v.rx, v.ry + 1, 30, 11);
      var key = 'laskar' + l.team + '_tank_' + (hit ? 'attack' + (at < C.wind - 0.03 ? 0 : at < C.wind + 0.16 ? 1 : 2) : l.act === 'walk' ? 'walk' + Math.floor(l.actT * 6 + l.id) % 4 : 'stand' + Math.floor(this.time.now / 560 + l.id * 0.37) % 2);
      if (key !== v.key) { v.key = key; spr.setFrame(key); }
      if (hit) {
        push = at < C.wind ? -2.5 * at / C.wind : 5 * part01(1 - (at - C.wind) / 0.25);
        var t = (at - C.wind + 0.12) / 0.4;
        if (t > 0 && t < 1) this.paintSwing(o, v.rx + (left ? -3 : 3), v.ry - 17, left ? Math.PI : 0, 'heavy', t, left ? -1 : 1, 24, 0xff9a3c, 0.9);
        if (at >= C.wind && v.fist < C.wind) {   // both fists come down
          var x = v.rx + (left ? -18 : 18);
          this.ring(x, v.ry, 3, 15, 0.26, 0xe6c583, 3); this.burst(x, v.ry - 2, 6, [0xb98757, 0xe6c583], 50); this.say('thump', 5, x, v.ry);
        }
        v.fist = at;
      } else v.fist = 0;
      spr.setOrigin(0.5, LC.MobaArt.anchor[key]).setFlipX(left).setPosition(v.rx + (left ? -push : push), v.ry + 2).setDepth(v.ry);
      this.fade(v, dt);
    },

    // ------------------------------------------------------------------ the towers' own powers
    armTower: function (v) {   // the outer towers and the core throw stones
      var t = v.t;
      if (PIVOT[t.tier] === undefined) return;
      v.arm = this.add.image(t.x, t.y - PIVOT[t.tier], 'moba', 'arm').setOrigin(14 / 50, 0.5).setDepth(t.y + 5);
      v.stone = this.add.image(t.x, t.y, 'moba', 'boulder').setDepth(t.y + 6);
      v.swing = 0; v.flew = null;
    },
    drawTowers: function (g, o, dt, time) {
      var self = this, live = {};
      this.m.zones.forEach(function (z) { if (z.kind === 'manjanik' || z.kind === 'sinar') live[z.by] = z; });
      this.towerViews.forEach(function (v, i) {
        var t = v.t, z = self.finale ? null : live[t.id], p = z && z.full ? part01(1 - (z.wait - (self.paused ? 0 : self.acc)) / z.full) : 0, up = t.hp > 0;
        if (v.arm) self.drawArm(g, v, z && z.kind === 'manjanik' ? z : null, p, dt, up);
        if (v.fall) return;
        if (!z || z.kind !== 'sinar' || !up || p >= 1 || !self.sees(t.x, t.y - 30, 60)) { if (v.hot) { v.hot = false; v.glow.setScale(v.glow0); } return; }
        // the crystal fills with light
        var y = t.y - LAMP[t.tier], c = D.teams[t.team].color, a = Math.random() * 6.28, far = 18 + Math.random() * 12;
        v.hot = true; v.glow.setScale(v.glow0 * (1 + p * 1.3)).setAlpha(0.5 + p * 0.45);
        o.fillStyle(c, 0.35 * p).fillCircle(t.x, y, 5 + p * 7).fillStyle(0xffffff, 0.9 * p).fillCircle(t.x, y, 1.5 + p * 4 + Math.sin(time / 30 + i) * 0.7);
        if (Math.random() < 0.7) self.part(t.x + Math.cos(a) * far, y + Math.sin(a) * far, -Math.cos(a) * far * 3.4, -Math.sin(a) * far * 3.4, 0, 0.28, Math.random() < 0.5 ? 0xffffff : c, 1);
      });
    },
    drawArm: function (g, v, z, p, dt, up) {
      var t = v.t, way = t.team ? -1 : 1, lean = v.lean || 0, px = t.x + Math.sin(lean) * PIVOT[t.tier], py = t.y - Math.cos(lean) * PIVOT[t.tier];
      if (v.fall) { up = !v.fall.broke; px += v.fall.jig || 0; }   // it goes down with its tower
      if (z) { way = Math.abs(z.x - t.x) > 6 ? z.x < t.x ? -1 : 1 : v.way || way; v.way = way; v.flew = z.id; v.swing = Math.pow(part01(p / RELEASE), 2); }
      else { way = v.way || way; v.swing = Math.max(0, v.swing - dt * 0.7); if (!v.swing) { v.flew = null; v.way = 0; } }   // wound back, and loaded again
      var turn = (way > 0 ? Math.PI - 0.34 : 0.34) + way * v.swing * 2.55 + lean, cx = px + Math.cos(turn) * CUP, cy = py + Math.sin(turn) * CUP;
      v.arm.setVisible(up).setPosition(px, py).setRotation(turn);
      if (z && p > RELEASE && p < 1) {   // in the air
        var end = (way > 0 ? Math.PI - 0.34 : 0.34) + way * 2.55, q = (p - RELEASE) / (1 - RELEASE), x0 = t.x + Math.cos(end) * CUP, y0 = py + Math.sin(end) * CUP, x = ease(x0, z.x, q), y = ease(y0, z.y - 5, q) - Math.sin(Math.PI * q) * 44;
        g.fillStyle(0x1a1520, 0.12 + q * 0.26).fillEllipse(ease(t.x, z.x, q), ease(t.y, z.y, q), 8 + q * 14, 4 + q * 6);
        v.stone.setVisible(true).setPosition(x, y).setDepth(1900).setRotation(q * 7 * way).setScale(1.05 + Math.sin(Math.PI * q) * 0.35);
        if (LC.Display.preset().flicker && Math.random() < 0.6) this.part(x, y, (Math.random() - 0.5) * 14, 8, 30, 0.35, Math.random() < 0.5 ? 0xb9b5bf : 0xb98757, 1);
      } else v.stone.setVisible(up && (z ? p <= RELEASE : !v.flew)).setPosition(cx, cy).setDepth(t.y + 6).setRotation(turn).setScale(1);
    },
    newZone: function (z) {   // a tower has just aimed, or a boss
      if (z.kind !== 'manjanik' && z.kind !== 'sinar') { this.bossWarn(z); return; }
      var t = S.find(this.m, z.by), me = this.own();
      if (!t || !this.sees(t.x, t.y - 20, 40)) return;
      this.say(z.kind, 2, t.x, t.y, true);
      if (z.team !== this.side && me.hp > 0 && S.inZone(z, me.x, me.y, 8)) this.say('warn', 0, 0, 0, true);
    },
    drawBeam: function (g, o, q) {   // it burns a line along the ground, outward from the tower
      var k = q.t / q.life, run = part01(q.t / 0.2), out = 1 - (1 - run) * (1 - run), tx = q.x + q.ax * (q.near + (q.len - q.near) * out), ty = q.y + q.ay * (q.near + (q.len - q.near) * out), left = 1 - part01((k - 0.45) / 0.55), on = q.t < 0.3 ? 1 : part01(1 - (q.t - 0.3) / 0.1);
      var band = this.band(q.x + q.ax * q.near, q.y + q.ay * q.near, q.ax, q.ay, Math.max(1, (q.len - q.near) * out), q.r);
      g.fillStyle(q.c, 0.42 * left).fillPoints(band, true);
      o.lineStyle(3, q.c, 0.75 * left).lineBetween(q.x + q.ax * q.near, q.y + q.ay * q.near, tx, ty); o.lineStyle(1.2, 0xffffff, 0.9 * left).lineBetween(q.x + q.ax * q.near, q.y + q.ay * q.near, tx, ty);
      if (!on) return;
      var w = 1 + Math.sin(q.t * 110) * 0.16;
      o.lineStyle(9 * w, q.c, 0.32 * on).lineBetween(q.x, q.top, tx, ty); o.lineStyle(5 * w, q.c, 0.8 * on).lineBetween(q.x, q.top, tx, ty); o.lineStyle(2.2, 0xffffff, on).lineBetween(q.x, q.top, tx, ty);
      o.fillStyle(q.c, 0.5 * on).fillCircle(tx, ty, 8 * w).fillStyle(0xffffff, on).fillCircle(tx, ty, 3.4); o.fillStyle(0xffffff, 0.9 * on).fillCircle(q.x, q.top, 5 * w);
      for (var i = 0; i < 2; i++) this.part(tx, ty - 2, (Math.random() - 0.5) * 110, -30 - Math.random() * 70, 190, 0.35, Math.random() < 0.5 ? 0xffffff : q.c, Math.random() < 0.4 ? 2 : 1);
    },
    towerBurst: function (e, near) {   // where a tower's power lands. true when it was one
      var t = S.find(this.m, e.by), T;
      if (!t || t.type !== 'tower') return false;
      T = D.teams[t.team].color;
      if (e.kind === 'sinar') {
        this.beams.push({ x: t.x, y: t.y, top: t.y - LAMP[t.tier], ax: e.ax, ay: e.ay, len: e.len, near: D.towers[t.tier].r, r: e.r, c: T, t: 0, life: 0.7 });
        this.say('beam', near ? 1 : 3, e.x, e.y);
      } else {
        this.motif('batu', e.x, e.y, e.r, 1, 0xb9b5bf); this.ring(e.x, e.y, 8, e.r + 4, 0.34, 0xe6c583, 5, 0.35); this.burst(e.x, e.y - 3, 22, [0x8d8a94, 0xb9b5bf, 0xb98757, 0x686474], 110);
        this.say('boulder', near ? 1 : 3, e.x, e.y);
        if (near) this.shake(3, 170);
      }
      return true;
    },

    // ------------------------------------------------------------------ the powers of the wider world, on the heroes' skills
    castArt: function (id, e, who, quiet) {
      var x = e.x, y = e.y, ux = e.ax, uy = e.ay, dim = quiet ? 0.55 : 1, to;
      switch (id) {
        case 'batu': this.motif('batu', x + ux * 10, y - 4 + uy * 10, 17, dim, 0xb9b5bf); break;
        case 'besi': this.motif('pantul', x, y - 14, 25, dim, 0xdfe9ff); break;
        case 'bumi': this.leapBegins(e, who, quiet); break;
        case 'sumpit': this.stroke(x + ux * 14, y - 14 + uy * 14, Math.atan2(uy, ux), 'thrust', 34, 0x8fe388, 0.3, dim); break;
        case 'undur': this.motif('bulatan', x, y, 24, dim); this.puffsAt(x, y + 2, 5, 34, 7, 0.45, 0.45); this.streaks(x, y - 12, -ux, -uy, quiet ? 6 : 12, [0xffffff, 0xc8ff8a], 260, 24); break;
        case 'hujan': this.motif('angin', x, y - 16, 18, dim, 0xe8d3a0); this.puffsAt(x, y + 2, 5, 30, 7, 0.45, 0.45); this.streaks(x + ux * 12, y - 44, ux * 0.45, -0.9, quiet ? 6 : 14, [0xfff0c0, 0xffffff, 0xc8ff8a], 380, 12); break;   // up they go
        case 'lada': this.motif('lada', x + ux * 44, y + uy * 44, 36, dim); break;
        case 'bulatan': this.motif('bulatan', e.tx, e.ty, 36, dim); break;
        case 'kawah': this.motif('lada', x, y - 12, 20, dim, 0x91cb69); break;
        case 'libas': this.motif('langkah', x, y - 4, 36, dim, 0xffc65c); break;
        case 'janji': this.motif('suria', x, y - 6, 46, dim); break;
        case 'percik': this.motif('suria', x + ux * 12, y - 12 + uy * 12, 16, dim); break;
        case 'suluh': to = S.find(this.m, e.on) || who; this.motif('restu', to.x, to.y - 4, 20, dim, 0x8fe388); break;
        case 'sergap': this.motif('angin', x, y, 22, dim, 0xffe08a); break;
        case 'cahaya': this.motif('suria', x, y, 84, dim, 0xffe9a8); this.heroViews.forEach(function (v) { if (v.h.team === who.team && v.h.hp > 0 && S.dist(v.h, who) <= 112) this.motif('restu', v.h.x, v.h.y - 4, 18, dim); }, this); break;
        case 'lompat': this.motif('angin', x, y, 20, dim, 0xe6c583); break;
        case 'bayang': this.motif('hilai', x, y - 6, 24, dim); break;
        case 'buaya': this.motif('naga', x, y - 2, 22, dim); break;
        case 'sapu': this.motif('angin', x, y, 38, dim, 0xd9a878); break;
        case 'kunci': to = S.find(this.m, e.on); if (to) this.motif('pantul', to.x, to.y - 14, 22, dim, 0xffd166); break;
        case 'tiupan': this.motif('angin', x + ux * 14, y - 10 + uy * 14, 22, dim); break;
        case 'pusaran': this.motif('angin', x, y - 4, 30, dim); break;
        case 'ribut': this.motif('angin', e.tx, e.ty, 54, dim, 0xa8ccf0); break;
      }
    },
    landArt: function (e) {
      var i, x = e.x, y = e.y, by = S.find(this.m, e.by), dim = by && by.team === this.side && by.id !== this.myId ? 0.6 : 1;
      switch (e.kind) {
        case 'batu': this.motif('batu', x, y - 6, 22, dim, 0xb9b5bf); break;
        case 'bumi': this.motif('batu', x, y, e.r, dim, 0xd9a878); this.motif('batu', x, y, e.r * 0.55, dim, 0xb98757); break;
        case 'hentak': this.motif('batu', x, y, e.r, 1, 0xd9a878); break;
        case 'ayunan': this.motif('angin', x, y, e.r * 0.9, 0.8, 0xd9a878); break;
        case 'kawah': this.motif('bulatan', x, y, e.r, dim); break;
        case 'undur': this.motif('bulatan', x, y, 28, dim); break;
        case 'lompat': this.motif('batu', x, y, e.r, dim, 0xe6c583); break;
        case 'sergap': this.motif('batu', x, y, e.r, dim, 0xffd98a); for (i = -1; i < 2; i++) this.stroke(x + i * 7, y - 12, 1.9, 'cut', 26, 0xffc94a, 0.3, dim, null, i || 1); break;
        case 'bayang': this.motif('hilai', x, y - 4, e.r, dim); break;
        case 'buaya': for (i = 0; i < 3; i++) this.motif('naga', x + e.ax * (20 + i * 38), y + e.ay * (20 + i * 38), 22, dim); break;
      }
    }
  });
})(window.LC);
