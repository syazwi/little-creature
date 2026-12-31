/* Lima Pendekar, on screen: the Commanders and what they build. Their towers go up, aim, shoot and break; the ship and the
 * lookout with Nakhoda Idris and Panglima Jelutong on them; the strikes from the sky. And for whoever plays a Commander:
 * a camera that goes anywhere, the building places and the rings of what is chosen. The rules are in moba-command.js, the
 * Commander's buttons in moba-ui-command.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, M = LC.MobaMap, S = LC.Moba, C = LC.MobaCommand, Q = D.command, ZOOM = LC.MobaScene.ZOOM;
  function ease(a, b, k) { return a + (b - a) * k; }
  function some(a, b) { return a + Math.random() * (b - a); }
  function part01(v) { return Math.max(0, Math.min(1, v)); }
  var KICK = { damak: 3, lela: 7, jaring: 0 }, GREEN = 0x8fe388, GOLDEN = 0xffd166, LANES = ['top', 'middle', 'bottom'];
  // whoever is no hero, where the code asks for yours: never well, never in danger, always where the camera looks
  function nobody(L) {
    return { id: L.id, type: 'leader', team: L.team, kind: L.kind, name: L.name, hp: 0, max: 1, x: 800, y: 480, vx: 0, vy: 0, fx: 1, fy: 0, cds: [9, 9, 9], items: [], tiers: [], effects: {}, manik: 0, kos: 0, falls: 0, helps: 0,
      best: 0, level: 1, xp: 0, job: 'mid', spell: 'lari', spellCd: 9, shield: 0, recall: 0, act: 'stand', actT: 0, step: 0, stepOn: -1, stepT: 0, seen: true, back: 0, recap: {} };
  }

  Object.assign(LC.MobaScene.prototype, {
    nobody: nobody,
    own: function () { return this.stand || this.m.heroes[this.me]; },
    // lead: whose place you have, when it is not a hero's
    takeCommand: function (team) {
      var L = this.m.leaders[team]; if (!L) return;
      this.chief = L; this.stand = nobody(L); this.me = this.watch = -1; this.side = team; this.myId = L.id;
      this.lens = Math.max(this.lensMin(), Math.min(1.7, this.cameras.main.height / 400));
      this.zoom = this.lens; this.free = { x: M.mirror([400, 480], team).x, y: 480 }; this.look.x = this.free.x; this.look.y = this.free.y;
    },
    lensMin: function () { var cam = this.cameras.main; return Math.max(cam.height / M.h, cam.width / M.w); },   // all the way out: the whole height, or the whole width, never beyond the edge
    lensTo: function (z, x, y) {   // x, y: the spot on screen that stays where it is
      z = Math.max(this.lensMin(), Math.min(ZOOM, z));
      if (x !== undefined) { var at = this.toWorld(x, y), cam = this.cameras.main; this.free.x = at.x - (x - cam.width / 2) / z; this.free.y = at.y - (y - cam.height / 2) / z; this.look.x = this.free.x; this.look.y = this.free.y; }
      this.lens = z; this.hold();
    },
    hold: function () { var cam = this.cameras.main, w = cam.width / this.lens / 2, h = cam.height / this.lens / 2, f = this.free; f.x = Math.max(w, Math.min(M.w - w, f.x)); f.y = Math.max(h, Math.min(M.h - h, f.y)); },
    goTo: function (x, y) { this.free.x = x; this.free.y = y; this.hold(); },
    freeLook: function (dt) {
      var f = this.free, k = this.calm ? 1 : 1 - Math.exp(-dt * 16);
      if (this.lens < this.lensMin()) this.lens = this.lensMin();   // the window has changed
      this.hold(); this.zoom = Math.abs(this.zoom - this.lens) < 0.004 ? this.lens : ease(this.zoom, this.lens, k);
      this.look.x = ease(this.look.x, f.x, k); this.look.y = ease(this.look.y, f.y, k);
      this.stand.x = this.look.x; this.stand.y = this.look.y;
    },

    // ------------------------------------------------------------------ made at the start of a match
    buildPosts: function () {
      var self = this;
      this.postViews = this.m.posts.map(function (p) {
        var v = { p: p, key: '', aim: p.team ? Math.PI : 0, kick: 0, born: 0, level: 0, was: '', thump: Math.random() * 1.1 };
        v.ground = self.add.image(p.x, p.y + 1, 'moba', 'groundwork').setDepth(-4.5);
        v.spr = self.add.image(p.x, p.y + 4, 'moba', 'postruin0').setDepth(p.y + 3).setVisible(false);
        v.gun = self.add.image(p.x, p.y, 'moba', 'gun0_damak1').setDepth(p.y + 3.1).setVisible(false);
        return v;
      });
      this.guardViews = this.m.guards.map(function (q) {   // the gun that watches over whoever is healing. It looks out over the field while all is well
        var base = 'bastion' + q.team, foot = q.y + 6, v = { q: q, foot: foot, rest: q.team ? Math.PI : 0, kick: -999, shots: 0, heat: 0 }; v.aim = v.turn = v.rest;
        v.im = self.add.image(q.x, foot, 'moba', base).setOrigin(0.5, LC.MobaArt.anchor[base]).setDepth(foot); v.gy = foot - LC.MobaArt.bastionTop;
        v.gun = self.add.image(q.x, v.gy, 'moba', 'rentaka' + q.team + '_0').setOrigin(0.27, 0.5).setDepth(foot + 0.1);
        return v;
      });
      this.chiefViews = this.m.leaders.map(function (L) {
        var ship = L.team === 0, v = { L: L, point: 0, flip: L.team === 1 }, foot = L.y + 26;
        v.im = self.add.image(L.x, foot, 'moba', ship ? 'ship' : 'lookout'); v.im.setOrigin(0.5, LC.MobaArt.anchor[ship ? 'ship' : 'lookout']).setDepth(foot);
        v.y = foot - (ship ? 28 : 60); v.x = L.x + (ship ? 2 : 6);
        v.who = self.add.image(v.x, v.y, 'moba', L.kind + '0').setOrigin(0.5, 1).setDepth(foot + 0.1).setFlipX(v.flip);
        if (!ship) v.rail = self.add.image(L.x + 1, foot - 52, 'moba', 'lookrail').setOrigin(0.5, 1).setDepth(foot + 0.2);
        return v;
      });
      this.falling = [];
    },
    clearPosts: function () {
      (this.postViews || []).forEach(function (v) { v.spr.destroy(); v.gun.destroy(); v.ground.destroy(); });
      (this.chiefViews || []).forEach(function (v) { v.im.destroy(); v.who.destroy(); if (v.rail) v.rail.destroy(); });
      (this.guardViews || []).forEach(function (v) { v.im.destroy(); v.gun.destroy(); }); this.guardViews = [];
      (this.falling || []).forEach(function (im) { im.destroy(); });
      this.postViews = []; this.chiefViews = []; this.falling = []; this.chief = this.stand = this.free = null; this.picked = null;
    },

    // ------------------------------------------------------------------ each step
    syncPosts: function () {
      var self = this, m = this.m;
      this.postViews.forEach(function (v) {
        var p = v.p, up = p.hp > 0;
        if (up && (v.was !== p.kind || v.level !== p.level)) {
          var better = v.was === p.kind && v.level > 0, frame = 'post' + p.team + '_' + p.kind + p.level;
          v.spr.setFrame(frame).setOrigin(0.5, LC.MobaArt.anchor[frame]).setVisible(true);
          v.top = LC.MobaArt.postTop(p.level); v.born = self.time.now - self.bornAt < 2500 ? -9999 : self.time.now; v.better = better;
          if (p.kind === 'pancur') v.gun.setVisible(false); else if (p.kind !== 'jaring') { v.gun.setFrame('gun' + p.team + '_' + p.kind + p.level); if (p.kind === 'kentung') v.gun.setOrigin(0.5, 0.06); else v.gun.setOrigin(0.36, 0.5); }
          v.was = p.kind; v.level = p.level; v.netOut = false;
        } else if (!up && v.was) {
          v.was = ''; v.level = 0; v.gun.setVisible(false);
          if (p.free > m.t + 1) v.spr.setFrame('postruin' + p.team).setOrigin(0.5, LC.MobaArt.anchor['postruin' + p.team]).setScale(1).setRotation(0); else v.spr.setVisible(false);
        } else if (!up && v.spr.visible && m.t >= p.free) { v.spr.setVisible(false); if (self.sees(p.x, p.y, 0)) self.puffsAt(p.x, p.y + 2, 4, 20, 6, 0.5, 0.4); }
      });
    },
    postOf: function (id) { return C.isPost(id) ? this.postViews[id - C.POST] : null; },
    guardAt: function (x, y) { var team = this.side, q = this.m.guards.find(function (g) { return g.team === team && Math.abs(g.x - x) < 26 && y > g.y - 48 && y < g.y + 12; }); return q || null; },
    guardShot: function (s, v) {   // one ball of many: a flash, a wisp of smoke, and the barrels turn on
      var q = this.guardViews[s.by - C.GUARD], now = this.time.now, a, x, y, foe;
      if (!q) return false;
      a = Math.atan2(s.ty - 14 - q.gy, s.tx - q.q.x); foe = s.team !== this.side;
      q.aim = a; if (now - q.kick > 400) q.turn = a; q.kick = now; q.shots++; q.heat = Math.min(1, q.heat + 0.09); v.lift = v.lift0 = s.y - q.gy + some(-2.5, 2.5);
      x = q.q.x + Math.cos(a) * 34; y = q.gy + Math.sin(a) * 34;
      if (this.sees(x, y, 10)) {
        this.ring(x, y, 2, 9, 0.09, 0xfff2c0, 3, 0.9); this.burst(x, y, 2, [0xffe08a, 0xff9a3c], 70);
        if (q.shots % 2) this.puff(x, y, Math.cos(a) * 30, -12, 2, 5.5, 0.4, 0.42);
        this.part(q.q.x - Math.cos(a) * 6, q.gy - 4, -Math.cos(a) * some(20, 50), some(-70, -40), 320, 0.4, 0xffd98a, 2);   // an empty case
      }
      this.say('rentaka', s.target === this.myId ? 1 : foe ? 4 : 5, s.x, s.y);
      return true;
    },
    postShot: function (s, v) {   // a shot has just left: the gun turns to it and jumps back
      if (C.isGuard(s.by)) return this.guardShot(s, v);
      var q = this.postOf(s.by);
      if (!q) return false;
      var lift = q.top + 9, a = Math.atan2(s.ty - s.y + lift - 12, s.tx - s.x);
      q.aim = a; q.kick = this.time.now; v.lift = v.lift0 = lift;
      if (s.kind === 'lela' && this.sees(s.x, s.y, 10)) { var x = s.x + Math.cos(a) * 20, y = s.y - lift + Math.sin(a) * 20; this.puff(x, y, Math.cos(a) * 26, -8, 2, 7, 0.5, 0.5); this.burst(x, y, 5, [0xffe08a, 0xff9a3c], 60); }
      this.say(s.kind, q.p.team === this.side ? 6 : 5, s.x, s.y);
      return true;
    },

    // ------------------------------------------------------------------ each frame
    drawPosts: function (g, o, dt, time) {
      var self = this, m = this.m, mine = this.chief && this.mode === 'play' && !this.finale, me = this.own();
      this.postViews.forEach(function (v) {
        var p = v.p, on = self.sees(p.x, p.y - 20, 44), up = p.hp > 0;
        v.ground.setVisible(on && !up); if (!on) { v.spr.visible && v.spr.setAlpha(0); v.gun.setVisible(false); return; }
        v.spr.setAlpha(1);
        if (mine && p.team === self.side && !up) self.drawPlace(g, o, p, time);
        if (!up) return;
        g.fillStyle(0x1a1520, 0.32).fillEllipse(p.x + 2, p.y + 3, 32, 13);
        var age = (time - v.born) / 1000, pop = v.better ? 1 + Math.sin(part01(age / 0.35) * Math.PI) * 0.14 : age < Q.build ? Math.min(1, 0.35 + age / Q.build * 0.65) : 1 + Math.sin(part01((age - Q.build) / 0.25) * Math.PI) * 0.08;
        if (!v.better && age < Q.build) {   // it goes up: dust, chips, and a ring that fills
          v.spr.setTint(0xd9c9b0); if (Math.random() < 0.3) self.part(p.x + some(-13, 13), p.y - some(0, 26) * pop, some(-20, 20), some(-40, -10), 240, 0.4, Math.random() < 0.5 ? 0xb98757 : 0xe8d3a0, 1);
          o.lineStyle(2.4, 0x181425, 0.5).strokeCircle(p.x, p.y - 34, 8); o.lineStyle(2.4, GOLDEN, 1).beginPath(); o.arc(p.x, p.y - 34, 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * part01(age / Q.build)); o.strokePath();
        } else if (v.spr.isTinted && !(v.hurtT > 0)) v.spr.clearTint();
        if (v.hurtT > 0 && (v.hurtT -= dt) <= 0) v.spr.clearTint();
        var hit = v.jolt > 0 ? Math.sin(time / 14) * v.jolt : 0; if (v.jolt > 0) v.jolt = Math.max(0, v.jolt - dt * 9);
        v.spr.setScale(1 + (1 - pop) * 0.12, pop).setPosition(p.x + hit, p.y + 4);
        var floor = p.y + 4 - v.top * pop, ready = v.better || age >= Q.build, kick = part01(1 - (time - v.kick) / 170);
        if (p.kind === 'jaring') { var out = time - v.kick < 1500 && v.kick > 0; if (out !== v.netOut) { v.netOut = out; v.spr.setFrame('post' + p.team + '_jaring' + p.level + (out ? 'e' : '')); } }
        else if (p.kind === 'pancur') {   // the water runs, and shows how far its good reaches when that matters to you
          var wet = Math.floor(time / 210) % 2 === 1 && !self.calm; if (wet !== v.netOut) { v.netOut = wet; v.spr.setFrame('post' + p.team + '_pancur' + p.level + (wet ? 'e' : '')); }
          if (ready && p.team === self.side) self.wellRing(g, p.x, p.y + 2, Q.kinds.pancur.range, me.hp > 0 && S.dist(me, p) < Q.kinds.pancur.range + 90 && me.hp < me.max ? 1 : 0.4, time);
          if (ready && Math.random() < 0.12) self.part(p.x + (Math.random() < 0.5 ? -14 : 14) + some(-2, 2), p.y, some(-14, 14), some(-34, -16), 160, 0.35, 0xc8f6ff, 1);
        }
        else if (p.kind === 'kentung') {
          v.thump += dt; if (v.thump > 1.1) { v.thump = 0; if (ready && self.calm === false) self.ring(p.x, floor - 8, 5, 20, 0.5, D.teams[p.team].color, 1.6); if (ready) self.say('gendang', 8, p.x, p.y); }
          v.gun.setVisible(ready).setPosition(p.x + hit, floor - 17).setRotation(self.calm ? 0 : Math.sin(v.thump * 9) * 0.16 * Math.max(0, 1 - v.thump));
        } else {
          var flip = Math.cos(v.aim) < 0, back = KICK[p.kind] * kick; if (v.turn === undefined) v.turn = v.aim;
          var turn = Math.atan2(Math.sin(v.aim - v.turn), Math.cos(v.aim - v.turn)); v.turn += turn * Math.min(1, dt * 22);
          v.gun.setVisible(ready).setFlipY(flip).setRotation(v.turn).setPosition(p.x + hit - Math.cos(v.turn) * back, floor - 8 - Math.sin(v.turn) * back);
        }
        if (p.beat > 0) self.drummed(o, p.x, p.y + 4, time);
        if (p.fix > 0 && !(p.come > 0)) self.mending(p.x, p.y, 24);
        // an enemy's, when you walk near it
        if (p.team !== self.side && me.hp > 0 && Q.kinds[p.kind].harm) { var R = Q.kinds[p.kind].range; if (S.dist(me, p) < R + 26) { g.fillStyle(0xff9276, 0.05).fillCircle(p.x, p.y, R); g.lineStyle(1, 0xffb49c, 0.6).strokeCircle(p.x, p.y, R); } }
      });
      this.towerViews.forEach(function (v) { if (v.t.hp > 0 && self.sees(v.t.x, v.t.y - 20, 30)) { if (v.t.beat > 0) self.drummed(o, v.t.x, v.t.y + 5, time); if (v.t.fix > 0 && !(v.t.come > 0)) self.mending(v.t.x, v.t.y, v.t.tier === 'core' ? 60 : 40); }
        if (v.t.tier !== 'core') return;
        if (v.t.hp > v.had) v.mendT = time; v.had = v.t.hp;   // it heals by itself while nobody hits it. A guest sees only that its health goes up
        if (time - v.mendT < 700 && v.t.hp > 0 && self.sees(v.t.x, v.t.y - 20, 30)) self.mending(v.t.x + some(-14, 14), v.t.y, 60, 0.3);
      });
      this.chiefViews.forEach(function (v) {
        var L = v.L, f = time < v.point ? 2 : Math.floor(time / 520 + L.team) % 2, bob = L.team === 0 && !self.calm ? Math.round(Math.sin(time / 900) * 1.2) : 0; v.who.setFrame(L.kind + f);
        v.im.y = L.y + 26 + bob; v.who.setPosition(v.x, v.y + bob - (self.finale && self.m.winner === L.team && self.finale.v.fall.broke && !self.calm ? Math.abs(Math.sin(time / 150)) * 6 : 0));
      });
      this.drawGuards(g, o, dt, time, me);
      this.drawHealing(g, dt, time, me);
      this.drawStrikes(g, o, time); this.drawFood(g, o, dt, time); this.drawCrowd(g, o, dt, time); this.drawHunted(this.nightG, time);
      if (mine) this.drawChoice(g, o, time);
    },
    drummed: function (o, x, y, time) { if (this.calm) return; var k = time / 1100 % 1; o.lineStyle(1.4 * (1 - k) + 0.3, GOLDEN, (1 - k) * 0.7).strokeEllipse(x, y, 26 + k * 16, 10 + k * 7); },
    mending: function (x, y, tall, often) { if (Math.random() < (often || 0.16)) this.parts.push({ x: x + some(-14, 14), y: y - some(4, tall), vx: 0, vy: -22, g: 0, t: 0, life: 0.7, c: GREEN, s: 2, plus: true }); },
    // ------------------------------------------------------------------ getting well: where it is done, who is doing it, and the gun that watches over them
    wellRing: function (g, x, y, r, k, time) {   // rings that widen like water. k: how clearly
      g.fillStyle(GREEN, 0.06 * k).fillCircle(x, y, r); g.lineStyle(1.8, 0xbdf5c4, 0.75 * k).strokeCircle(x, y, r);
      if (!this.calm) for (var i = 0; i < 2; i++) { var p = (time / 2600 + i / 2) % 1; g.lineStyle(1.5, 0xc8f6ff, (1 - p) * 0.55 * k).strokeCircle(x, y, 12 + (r - 12) * p); }
    },
    drawHealing: function (g, dt, time, me) {
      var self = this, m = this.m;
      if (m.guards.length) [0, 1].forEach(function (team) {   // the round pool at home
        var f = M.mirror(M.spots.fountain, team); if (!self.sees(f.x, f.y, 70)) return;
        self.wellRing(g, f.x, f.y, D.fountain.r, team === self.side ? 0.8 : 0.35, time); if (team === self.side && Math.random() < 0.07) self.mending(f.x + some(-30, 30), f.y + some(-8, 16), 10, 1);
      });
      this.heroViews.forEach(function (v) {
        var h = v.h, well = C.healing(m, h); if (h === me) { if (well && !v.well) self.say('segar', 0, 0, 0, true); v.well = well; }
        if (!well || !v.on) return;
        g.lineStyle(2, GREEN, self.calm ? 0.8 : 0.6 + Math.sin(time / 140) * 0.3).strokeEllipse(v.rx, v.ry + 1, 34, 15); self.mending(v.rx, v.ry, 30, 0.12);
      });
    },
    drawGuards: function (g, o, dt, time, me) {
      var self = this;
      this.guardViews.forEach(function (v) {
        var q = v.q, on = self.sees(q.x, q.y - 20, 60), since = time - v.kick, busy = since < 700, turn, back;
        v.im.setVisible(on); v.gun.setVisible(on); v.heat = Math.max(0, v.heat - dt * (busy ? 0.25 : 0.6)); if (!on) return;
        g.fillStyle(0x1a1520, 0.32).fillEllipse(q.x + 3, v.foot + 1, 46, 16);
        if (!busy) v.aim = v.rest + (self.calm ? 0 : Math.sin(time / 1500 + q.team) * 0.22);   // it keeps watch
        turn = Math.atan2(Math.sin(v.aim - v.turn), Math.cos(v.aim - v.turn)); v.turn += turn * Math.min(1, dt * (busy ? 24 : 3)); back = 4 * part01(1 - since / 80);
        v.gun.setFrame('rentaka' + q.team + '_' + v.shots % 2).setFlipY(Math.cos(v.turn) < 0).setRotation(v.turn).setPosition(q.x - Math.cos(v.turn) * back, v.gy - Math.sin(v.turn) * back);
        if (v.heat > 0.35 && Math.random() < v.heat * 0.3) self.puff(q.x + Math.cos(v.turn) * 34, v.gy + Math.sin(v.turn) * 34, some(-4, 4), -16, 1.5, 5, 0.6, 0.3);
        if (q.team !== self.side && me.hp > 0 && S.dist(me, q) < Q.guard.range + 26) { g.fillStyle(0xff9276, 0.05).fillCircle(q.x, q.y, Q.guard.range); g.lineStyle(1, 0xffb49c, 0.6).strokeCircle(q.x, q.y, Q.guard.range); }
        else if (q.team === self.side && busy) g.lineStyle(1.4, GOLDEN, 0.28).strokeCircle(q.x, q.y, Q.guard.range);
      });
    },
    // a place where nothing stands yet
    drawPlace: function (g, o, p, time) {
      var wait = p.free - this.m.t, can = wait <= 0 && this.chief.bekal >= Q.kinds.damak.cost, on = this.picked && this.picked.id === p.id, beat = this.calm || !can ? 0 : Math.sin(time / 300) * 1.5, c = on ? 0xffffff : can ? GOLDEN : 0xb9ad97;
      g.fillStyle(c, on ? 0.3 : can ? 0.2 : 0.08).fillEllipse(p.x, p.y, 38 + beat, 22 + beat * 0.6); g.lineStyle(can || on ? 2.4 : 1.4, c, can || on ? 1 : 0.7).strokeEllipse(p.x, p.y, 38 + beat, 22 + beat * 0.6);
      if (wait > 0) { o.lineStyle(2, GOLDEN, 0.8).beginPath(); o.arc(p.x, p.y - 2, 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - part01(wait / Q.empty))); o.strokePath(); return; }
      g.fillStyle(0x181425, 0.55).fillRect(p.x - 6, p.y - 2.5, 12, 5).fillRect(p.x - 2.5, p.y - 6, 5, 12); g.fillStyle(c, 1).fillRect(p.x - 5, p.y - 1.5, 10, 3).fillRect(p.x - 1.5, p.y - 5, 3, 10);
    },
    // the ring of what is chosen, whom a drum reaches, where a strike would land, and what can be mended
    drawChoice: function (g, o, time) {
      var ui = this.ui, q = this.picked, self = this, team = this.side;
      if (q) {
        var kind = ui.cHover || q.kind, R = q.type === 'tower' ? C.range(q) : kind && Q.kinds[kind] ? Q.kinds[kind].range : 0;
        if (R) { g.fillStyle(0xffffff, 0.07).fillCircle(q.x, q.y, R); g.lineStyle(1.8, 0xffffff, 0.75).strokeCircle(q.x, q.y, R); }
        if (kind === 'kentung') this.m.posts.concat(this.m.towers).forEach(function (e) { if (e !== q && e.team === team && e.hp > 0 && Math.hypot(e.x - q.x, e.y - q.y) <= R) g.lineStyle(2, GOLDEN, 0.9).lineBetween(q.x, q.y, e.x, e.y).strokeEllipse(e.x, e.y, 40, 20); });
      }
      if (ui.cMode === 'fix') this.m.posts.concat(this.m.towers).forEach(function (e) {
        var o1 = ui.fixOf(e); if (e.team !== team || e.hp <= 0 || C.refuse(self.m, self.chief, o1) === 'no') return;
        var wait = !!C.refuse(self.m, self.chief, o1), b = self.calm ? 0 : Math.sin(time / 160) * 2; g.lineStyle(3, wait ? 0x9a8f86 : GREEN, 1).strokeEllipse(e.x, e.y + 2, (e.tier === 'core' ? 74 : 46) + b, (e.tier === 'core' ? 34 : 24) + b);
      });
      if (ui.cMode === 'feed') {   // where the food would lie, who is hurt, and who could reach it
        var spot = ui.strikeAt(), F = Q.feed;
        this.m.heroes.forEach(function (h) {
          if (h.team !== team || h.hp <= 0 || h.hp > h.max * 0.85) return;
          var near = spot && Math.hypot(h.x - spot.x, h.y - spot.y) < 130, b = self.calm ? 0 : Math.sin(time / 150) * 2; g.lineStyle(near ? 3.4 : 2.4, h.hp < h.max * 0.4 ? 0xff9276 : GREEN, 1).strokeEllipse(h.x, h.y + 1, 40 + b, 19 + b * 0.5); if (near) g.lineStyle(2, GREEN, 0.7).lineBetween(h.x, h.y, spot.x, spot.y);
        });
        if (spot) { g.fillStyle(GREEN, 0.16).fillEllipse(spot.x, spot.y, (F.spread + F.r) * 2, (F.spread + F.r) * 1.6); o.lineStyle(2.4, GREEN, 1).strokeEllipse(spot.x, spot.y, (F.spread + F.r) * 2, (F.spread + F.r) * 1.6); for (var fk = 0; fk < F.n; fk++) { var fa = (fk / F.n + (team ? 0.5 : 0)) * Math.PI * 2; g.fillStyle(0xf2f0b0, 0.95).fillEllipse(spot.x + Math.cos(fa) * F.spread, spot.y + Math.sin(fa) * F.spread * 0.8, 11, 8); } }
      }
      if (ui.cMode === 'strike') {
        var at = ui.strikeAt(), doomed = null; if (!at) return;
        C.row(at.x, at.y).forEach(function (c) { var under = self.m.laskar.concat(self.m.heroes).filter(function (u) { return u.team !== team && u.hp > 0 && u.seen !== false && Math.hypot(u.x - c.x, u.y - c.y) < Q.strike.r; }), hit = under.length > 0, out = under.some(function (u) { return u.type === 'hero' && u.hp <= u.max * Q.strike.finish; }), col = out ? 0xff6a4a : hit ? GOLDEN : 0xffffff; if (out) doomed = c; g.fillStyle(col, 0.26).fillCircle(c.x, c.y, Q.strike.r); g.lineStyle(2 * Math.max(1, 1.8 / self.zoom), col, 0.95).strokeCircle(c.x, c.y, Q.strike.r); });
        ui.cDoom = doomed;
      }
    },
    drawStrikes: function (g, o, time) {   // what falls into the marked circles, just before it lands
      var n = 0, self = this;
      this.m.zones.forEach(function (z) {
        if (z.kind !== Q.strike.id || z.wait <= 0 || z.wait > 0.55 || !self.sees(z.x, z.y, 60)) return;
        var im = self.falling[n] || (self.falling[n] = self.add.image(0, 0, 'moba', 'shell')), k = z.wait / 0.55, x = z.x + (z.team ? 1 : -1) * k * 46, y = z.y - k * 210; n++;
        im.setFrame(z.team ? 'durian' : 'shell').setVisible(true).setPosition(x, y).setDepth(z.y + 60).setRotation(z.team ? time / 130 : 0).setScale(1.15);
        if (!z.team) self.streak(o, x, y, 0.21, 0.97, 34, 7, 0xff9a3c, 0.8); else if (Math.random() < 0.4) self.part(x, y - 8, some(-8, 8), -20, 0, 0.3, 0xaecb5a, 1);
        g.fillStyle(0x1a1520, 0.35 * (1 - k)).fillEllipse(z.x, z.y, 26 * (1 - k) + 6, 12 * (1 - k) + 3);
      });
      for (; n < this.falling.length; n++) this.falling[n].setVisible(false);
    },

    // ------------------------------------------------------------------ what happened. true when that was all
    playCommand: function (e) {
      if (this.playSerbu(e) || this.playCrowd(e)) return true;
      if (e.type === 'earn') { if (this.chief && e.who === this.myId && !this.replay) this.ui.earned(e); return true; }
      var m = this.m, ui = this.ui, ours = e.team === this.side;
      if (e.type === 'order') {
        var L = m.leaders[e.team], v = this.chiefViews[e.team], mine = !!this.chief && ours, on = this.sees(e.x, e.y, 20), lane = LANES[e.lane];
        if (v && e.do !== 'better') { v.point = this.time.now + 900; if (e.x) v.who.setFlipX(e.x < v.x); }
        if (e.do === 'build') { this.say('bina', mine ? 0 : 5, e.x, e.y, mine); if (on) this.puffsAt(e.x, e.y + 3, 7, 34, 8, 0.7, 0.5); }
        else if (e.do === 'raise' || e.do === 'better') { this.say('naik', mine ? 0 : 5, e.x, e.y, mine); if (on) { this.ring(e.x, e.y - 14, 8, 34, 0.45, GOLDEN, 3); this.burst(e.x, e.y - 24, 14, [0xffe9a8, 0xffffff, GOLDEN], 60); } }
        else if (e.do === 'sell') { if (mine) this.say('sell', 0, 0, 0, true); if (on) this.puffsAt(e.x, e.y + 3, 7, 30, 8, 0.6, 0.5); }
        else if (e.do === 'repair') { this.say('gotong', mine ? 0 : 6, e.x, e.y, mine); if (on) this.ring(e.x, e.y - 12, 8, 32, 0.5, GREEN, 3); }
        else if (e.do === 'crew') { this.say('gotong', ours ? 0 : 5, e.x, e.y, ours); }
        else if (e.do === 'strike') { this.say(e.team ? 'gugur' : 'bedil', mine ? 0 : 2, 0, 0, true); if (v && this.sees(v.x, v.y, 60) && !e.team) [-20, 2, 24].forEach(function (x) { this.puff(v.x + x, v.y + 14, some(-6, 6), -10, 3, 11, 0.9, 0.6); }, this); }
        else if (e.do === 'call') this.say(ours ? 'panggil' : 'panggilFoe', ours ? 0 : 1, 0, 0, true);
        else if (e.do === 'send') this.say(mine ? 'hantar' : 'clash', mine ? 0 : 7, e.x, e.y, mine);
        if (mine && ui.cDone) ui.cDone(e);
        else if (!mine) ui.tellOrder(e, L, lane);
        return true;
      }
      if (e.type === 'post') {
        var on2 = this.sees(e.x, e.y, 30);
        if (on2) { this.puffsAt(e.x, e.y + 3, 9, 38, 10, 0.8, 0.6); this.burst(e.x, e.y - 14, 20, [0x8a5f3f, 0xb98757, 0x5b3c30, D.teams[e.team].color], 100); this.ring(e.x, e.y, 6, 34, 0.4, 0xf0dcb4, 3); this.say('crack', 2, e.x, e.y); this.say('fall', 4, e.x, e.y); }
        if (this.chief && ours) { this.say('crack', 1, 0, 0, true); ui.announce('Your ' + Q.kinds[e.kind].name + ' has fallen, ' + LANES[e.lane] + ' lane', null, 1 - e.team); ui.alarm(e.x, e.y); }
        else if (e.by === this.myId) { ui.number('gold' + e.id, e.x, e.y - 26, Q.wreck, 'gold'); this.say('last', 0, 0, 0, true); }
        return true;
      }
      return false;
    },
    strikeLands: function (e, near) {   // one of the three circles
      if (e.kind !== Q.strike.id) return false;
      if (!this.sees(e.x, e.y, 60)) return true;
      var rimba = e.team === 1;
      this.ring(e.x, e.y, 6, e.r + 6, 0.35, rimba ? 0xd9e88a : 0xffd08a, 5, 0.35); this.burst(e.x, e.y - 4, 20, rimba ? [0xaecb5a, 0xf2e6a0, 0x7a9a3a] : [0xffe08a, 0xff9a3c, 0x55515e], 120); this.puffsAt(e.x, e.y + 2, 5, e.r * 1.6, 10, 0.7, 0.5);
      this.motif(rimba ? 'hujan' : 'batu', e.x, e.y, e.r, 0.9, rimba ? 0xaecb5a : 0xffa94e);
      this.say(rimba ? 'buah' : 'letup', near ? 1 : 3, e.x, e.y); if (near) this.shake(4, 220);
      return true;
    }
  });
})(window.LC);
