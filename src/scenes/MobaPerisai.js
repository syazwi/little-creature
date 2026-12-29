/* Lima Pendekar, on screen: the Perisai, the armour round each Tiang Seri, and the orang kampung who put it up again. The
 * plates ring, crack, come off one by one and tumble over the ground; then Pak Long, Mak Teh and Bujang come from their
 * house, set up bamboo, hammer, and take cover when an enemy is near. The rules are in moba-sim.js (strip) and
 * moba-command.js (stepCrew). Here is only what it looks like, from what is known of each step, so a guest sees the same. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, M = LC.MobaMap, W = D.command.crew, CORE = D.towers.core, KINDS = LC.MobaArt.kampung;
  function part01(v) { return Math.max(0, Math.min(1, v)); }
  function some(a, b) { return a + Math.random() * (b - a); }
  // where each plate stands, from the foot of the Tiang Seri: [which picture, x, y]. In the order in which they go up
  var PLATES = [[2, -27, -3], [2, 27, -3], [1, -16, 2], [1, 16, 2], [0, 0, 5]], HIGH = [50, 46, 41];
  var STEEL = [[0xa9cbdc, 0xfbe08c, 0x5f8299], [0xdd9a62, 0xc9dc86, 0xa2623a]], WOOD = [0xb98757, 0xe8d3a0, 0xa9b45a];
  // the house, and where the three stand: at home, at work, and behind the Tiang Seri when they take cover. For the River; the Rimba's are turned over
  var HOUSE = [54, 354], HOME = [[-17, 13], [9, 18], [31, 9]], WORK = [[47, 5], [6, 28], [33, 21]], COVER = [[-34, -27], [-49, -17], [-18, -36]], PACE = 62, BEAT = 0.64;

  var CLOUDS = 44, SCRAPS = 40;   // at most so many at once

  Object.assign(LC.MobaScene.prototype, {
    // a cloud of drawn smoke. kind 0: dark smoke, 1: dust of the ground, 2: sawdust. big: how large it gets
    cloud: function (kind, x, y, vx, vy, big, life, a, depth) {
      if (this.clouds.length >= CLOUDS) return;
      var im = this.cloudPool.pop() || this.add.image(0, 0, 'moba', 'asap00').setOrigin(0.5);
      im.setFrame('asap' + kind + '0').setPosition(x, y).setVisible(true).setFlipX(Math.random() < 0.5).setScale(big * 0.6).setAlpha(a).setDepth(depth || y);
      this.clouds.push({ im: im, kind: kind, x: x, y: y, vx: vx, vy: vy, big: big, t: 0, life: life, a: a });
    },
    // something small that flies off, falls and lies there for a moment
    scrap: function (frame, x, y, vx, vy, floor, life) {
      if (this.pieces.length >= SCRAPS) return;
      this.pieces.push({ im: this.add.image(x, y, 'moba', frame).setFlipX(Math.random() < 0.5).setDepth(floor + 3), x: x, y: y, vx: vx, vy: vy, turn: some(0, 6), spin: some(-11, 11), floor: floor, life: life, t: 0, still: false, big: false });
    },
    drawClouds: function (dt) {
      var n = 0, i, q, k;
      for (i = 0; i < this.clouds.length; i++) {
        q = this.clouds[i]; q.t += dt; k = q.t / q.life;
        if (k >= 1) { q.im.setVisible(false); this.cloudPool.push(q.im); continue; }
        this.clouds[n++] = q; q.x += q.vx * dt * (1 - k); q.y += q.vy * dt * (1 - k * 0.5);
        q.im.setFrame('asap' + q.kind + Math.min(5, Math.floor(k * 6))).setPosition(q.x, q.y).setScale(q.big * (0.6 + 0.4 * Math.sqrt(k))).setAlpha(q.a * (k < 0.6 ? 1 : (1 - k) / 0.4));
      }
      this.clouds.length = n;
    },
    buildArmour: function () {
      var self = this; this.clouds = []; this.cloudPool = [];
      this.mails = this.towerViews.filter(function (v) { return v.t.tier === 'core'; }).map(function (v) {
        var t = v.t, q = { v: v, t: t, had: t.armour, jolt: 0, rang: 0, fall: null, smoke: 0, shown: t.armour > 0 ? 5 : 0, state: -1, glint: -9, up: t.armour > 0, odd: 0 };
        q.plates = PLATES.map(function (p, i) { return self.add.image(t.x + p[1], t.y + 5 + p[2], 'moba', 'perisai' + t.team + '_' + p[0] + '0').setOrigin(0.5, LC.MobaArt.anchor['perisai' + t.team + '_' + p[0] + '0']).setFlipX(p[1] > 0).setDepth(t.y + 5.2 + i * 0.01); });
        q.bamboo = self.add.image(t.x, t.y + 9, 'moba', 'scaffold').setOrigin(0.5, LC.MobaArt.anchor.scaffold).setDepth(t.y + 4.6).setVisible(false).setAlpha(0);
        return q;
      });
      this.villages = this.m.crews.map(function (c) {
        var at = M.mirror(HOUSE, c.team), way = c.team ? -1 : 1, name = 'kampung' + c.team;
        var q = { c: c, x: at.x, y: at.y, way: way, glad: 0 };
        q.im = self.add.image(at.x, at.y, 'moba', name).setOrigin(0.5, LC.MobaArt.anchor[name]).setDepth(at.y).setFlipX(way < 0);
        q.men = KINDS.map(function (kind, i) {
          var x = at.x + HOME[i][0] * way, y = at.y + HOME[i][1], f = kind + c.team + '_stand0';
          return { kind: kind, i: i, x: x, y: y, flip: way < 0, beat: i * 0.2, down: false, im: self.add.image(x, y, 'moba', f).setOrigin(20 / 50, LC.MobaArt.anchor[f]) };
        });
        return q;
      });
    },
    clearArmour: function () {
      (this.mails || []).forEach(function (q) { q.plates.forEach(function (im) { im.destroy(); }); q.bamboo.destroy(); });
      (this.villages || []).forEach(function (q) { q.im.destroy(); q.men.forEach(function (n) { n.im.destroy(); }); });
      (this.clouds || []).forEach(function (q) { q.im.destroy(); }); (this.cloudPool || []).forEach(function (im) { im.destroy(); });
      this.mails = []; this.villages = []; this.clouds = []; this.cloudPool = [];
    },

    drawArmour: function (g, o, dt, time) {
      var self = this;
      this.mails.forEach(function (q) { self.drawMail(g, o, q, dt, time); });
      this.villages.forEach(function (q) { self.drawVillage(g, o, q, dt, time); });
      this.drawClouds(dt);
    },
    // ------------------------------------------------------------------ the plates
    drawMail: function (g, o, q, dt, time) {
      var t = q.t, c = this.m.crews[t.team], on = this.sees(t.x, t.y - 20, 70), part = t.armour / t.armourMax, self = this, i, n;
      // it comes down and goes up with the news of it. Where that was missed (you joined in the middle) it simply is so after a moment
      q.odd = t.armour > 0 === q.up || q.last ? 0 : q.odd + dt; if (q.odd > 1.2) { q.up = t.armour > 0; q.odd = 0; }
      var up = q.up;
      if (t.armour < q.had - 0.5 && up && !q.last) {   // it was hit: it jumps, rings and throws sparks
        q.jolt = 1;
        if (on && time - q.rang > 95) {
          q.rang = time; i = Math.floor(Math.random() * 5); var hx = t.x + PLATES[i][1] + some(-6, 6), hy = t.y - some(4, 34);
          this.burst(hx, hy, 5, [0xffffff, STEEL[t.team][1], 0xffb45a], 90); this.ring(hx, hy, 2, 9, 0.12, 0xffffff, 2, 0.8); this.say('dentang', 4, t.x, t.y);
        }
      }
      q.had = t.armour;
      if (q.fall) { this.dropMail(g, o, q, dt, on); return; }
      var work = !!c && c.act === 'work' && !up, whole = up ? 5 : work ? c.done * 5 : 0, state = up && part <= 0.28 ? 2 : up && part <= 0.55 ? 1 : 0; n = Math.min(5, Math.floor(whole + 1e-6));
      if (n > q.shown && on && !up) { var p = PLATES[n - 1]; this.burst(t.x + p[1], t.y - 14, 9, [0xffffff, STEEL[t.team][1], STEEL[t.team][0]], 70); for (i = 0; i < 3; i++) this.cloud(2, t.x + p[1] + some(-8, 8), t.y + 4, some(-14, 14), -14, 0.6, 0.7, 0.85, t.y + 9); this.say('tukul', 1, t.x, t.y); }
      q.shown = n; q.jolt = Math.max(0, q.jolt - dt * 7);
      var jig = this.calm ? 0 : Math.sin(time / 13) * q.jolt * 1.5, gone = t.hp <= 0 && !q.last;   // last: the match is over, and it waits for the camera (MobaFall.js)
      q.plates.forEach(function (im, k) {
        var p = PLATES[k], rise = up ? 1 : part01(whole - k);   // the next one is let down slowly from the bamboo
        im.setVisible(on && !gone && rise > 0.03); if (!im.visible) return;
        if (q.state !== state || im.was !== state) { im.was = state; im.setFrame('perisai' + t.team + '_' + p[0] + state); }
        im.setPosition(t.x + p[1] + jig * (k % 2 ? 1 : -1), t.y + 5 + p[2] - (1 - rise) * 26).setAlpha(rise < 1 ? 0.35 + rise * 0.5 : 1).setRotation(rise < 1 && !self.calm ? Math.sin(time / 190 + k) * 0.05 * (1 - rise) : 0);
      });
      q.state = state;
      // a light runs round when it stands again
      if (up && time < q.glint) { var u = 1 - (q.glint - time) / 700; PLATES.forEach(function (p, k) { var a = part01(1 - Math.abs(u * 1.4 - 0.2 - (p[1] + 27) / 54) * 4); if (a > 0) o.fillStyle(0xffffff, a * 0.75).fillRect(t.x + p[1] - 4 + (u * 8), t.y - 36 + p[2], 3, 34); }); }
      // cracked to the last: smoke now and then
      if (up && state === 2 && on && Math.random() < dt * 3.2) this.cloud(0, t.x + some(-26, 26), t.y - some(14, 36), some(-5, 5), -24, 0.5, 1.1, 0.75, t.y + 7);
      if (q.smoke > 0) { q.smoke -= dt; if (on && Math.random() < dt * 9 * Math.min(1, q.smoke)) this.cloud(0, t.x + some(-30, 30), t.y + some(-4, 10), some(-6, 6), some(-34, -20), some(0.55, 0.9), some(1.1, 1.7), 0.8, t.y + 8); }   // it smokes for a while
      var near = !!c && !gone && !up && (work || c.act === 'go' && c.t > W.walk * 0.7); q.bamboo.setAlpha(part01(q.bamboo.alpha + (near ? dt * 3 : -dt * 2))).setVisible(on && q.bamboo.alpha > 0.02);
    },
    mailOf: function (id) { return this.mails.find(function (q) { return q.t.id === id; }) || null; },
    // it has had enough: the bands break, and one plate after the other falls outward
    dropMail: function (g, o, q, dt, on) {
      var f = q.fall, t = q.t, i, order = [4, 2, 3, 0, 1], jig = this.calm ? 0 : Math.sin(f.t * 80) * 1.8; f.t += dt;
      q.plates.forEach(function (im, k) { var n = order.indexOf(k), p = PLATES[k]; im.setVisible(on && f.n <= n).setAlpha(1).setPosition(t.x + p[1] + jig * (k % 2 ? 1 : -1), t.y + 5 + p[2]).setRotation(p[1] * 0.0022 * part01(f.t / 0.2)); });
      if (f.t < 0.34 && on) { var a = 1 - f.t / 0.34; [-34, -13].forEach(function (y) { o.lineStyle(4, STEEL[t.team][1], 0.5 * a).lineBetween(t.x - 34, t.y + y, t.x + 34, t.y + y); o.lineStyle(1.6, 0xffffff, a).lineBetween(t.x - 34, t.y + y, t.x + 34, t.y + y); }); }   // the bands flash and break
      while (f.n < 5 && f.t >= 0.16 + f.n * 0.085) {
        var k = order[f.n++], p = PLATES[k], x = t.x + p[1], y = t.y + 5 + p[2] - HIGH[p[0]] / 2; if (!on) continue;
        this.pieces.push({ im: this.add.image(x, y, 'moba', 'perisai' + t.team + '_' + p[0] + '2').setFlipX(p[1] > 0).setDepth(t.y + 9 + k * 0.01), x: x, y: y, turn: 0, big: true, snd: 'keping', t: 0, still: false,
          vx: p[1] * some(2.6, 3.6) + (k === 4 ? some(-26, 26) : 0), vy: some(-190, -120), spin: (p[1] ? p[1] / 27 : some(-1, 1)) * some(2.4, 4.4), floor: t.y + (k === 4 ? 26 : some(6, 20)), life: some(2.8, 3.6) });
        this.burst(x, y, 10, [0xffffff, STEEL[t.team][1], STEEL[t.team][0], STEEL[t.team][2]], 130);
        this.cloud(0, x, y + 8, p[1] * 1.6, -26, some(0.8, 1.1), some(0.9, 1.3), 0.95, t.y + 8.5);
        for (i = 0; i < 4; i++) this.scrap('serpih' + t.team + (f.n * 4 + i) % 7, x + some(-6, 6), y + some(-14, 12), p[1] * some(1.5, 5) + some(-60, 60), some(-240, -110), t.y + some(4, 34), some(2.2, 3.4));
      }
      if (f.n >= 5) { q.fall = null; q.shown = 0; q.plates.forEach(function (im) { im.setVisible(false).setRotation(0); }); if (on) {
        q.smoke = 3.2; for (i = 0; i < 12; i++) { var s = i / 11 * 2 - 1; this.cloud(1, t.x + s * 40, t.y + some(2, 12), s * some(50, 90), some(-16, -4), some(0.8, 1.35), some(0.9, 1.5), 0.95, t.y + 12); }   // the dust rolls out over the ground
        this.ring(t.x, t.y + 2, 10, 84, 0.5, 0xf0dcb4, 5); } }
    },
    // the mallets: sawdust and chips
    chips: function (x, y, way) { this.cloud(2, x, y, way * 8, -12, some(0.32, 0.46), 0.5, 0.85, y + 14); if (Math.random() < 0.55) this.scrap('serpai' + Math.floor(Math.random() * 3), x, y, way * some(-50, 40), some(-150, -80), y + some(9, 16), some(0.8, 1.3)); },
    mailDown: function (q, team, x, y, on) {   // on: somebody can see it
      q.fall = { t: 0, n: 0 }; q.had = 0; q.up = false; q.odd = 0;
      if (on) { this.ring(x, y - 16, 12, 96, 0.55, 0xffffff, 8, this.calm ? 0.2 : 0.6); this.ring(x, y + 2, 8, 70, 0.7, STEEL[team][1], 5); this.burst(x, y - 20, 46, [0xffffff, STEEL[team][1], STEEL[team][0], 0xffb45a], 190); this.motif('pantul', x, y - 18, 46, 1, STEEL[team][0]); this.shake(8, 420);
        for (var j = 0; j < 7; j++) this.cloud(0, x + (j - 3) * 12, y - some(0, 26), (j - 3) * some(7, 13), some(-46, -22), some(1.1, 1.6), some(1.2, 1.9), 0.95, y + 8.4); }
      this.say('runtuh', 0, x, y, true);
    },
    playArmour: function (e) {   // the armour has come down, or stands again. true when that was the news
      if (e.type !== 'armour') return false;
      var q = this.mailOf(e.tower), t = q && q.t, ours = e.team === this.side, on = this.sees(e.x, e.y - 20, 40), ui = this.ui, village = this.villages[e.team];
      if (!q) return true;
      if (!e.on) {
        this.mailDown(q, e.team, e.x, e.y, on);
        if (ours) ui.alarm(e.x, e.y);
        if (ours && this.chief) ui.announce('Your armour is down!', null, 1 - e.team);
        else if (!this.told) ui.announce(ours ? 'Your armour is down!' : 'Their armour is down! Strike!', null, 1 - e.team);
      } else {
        q.fall = null; q.had = t.armour; q.up = true; q.odd = 0; q.glint = this.time.now + 700; q.smoke = 0; if (village) village.glad = 1.5;
        if (on) { for (var i = 0; i < 6; i++) this.cloud(2, e.x + (i - 2.5) * 13, e.y + 6, (i - 2.5) * 18, -10, some(0.6, 0.9), some(0.7, 1), 0.9, e.y + 10); this.ring(e.x, e.y - 16, 14, 62, 0.5, STEEL[e.team][1], 5); this.burst(e.x, e.y - 24, 30, [0xffffff, STEEL[e.team][1], STEEL[e.team][0]], 110); }
        this.say('perisai', ours ? 0 : 3, e.x, e.y, ours);
        if (!this.told) ui.announce(ours ? 'Your armour stands again!' : 'Their armour stands again', null, e.team);
      }
      return true;
    },

    // ------------------------------------------------------------------ the three of them
    drawVillage: function (g, o, q, dt, time) {
      var c = q.c, t = this.mails[c.team].t, F = this.finale && this.finale.v.fall.broke ? this.m.winner === c.team ? 'glad' : 'hide' : '', self = this, calm = this.calm;
      var far = !this.sees(q.x, q.y, 60) && !this.sees(t.x, t.y, 90); q.im.setVisible(!far); q.glad = Math.max(0, q.glad - dt);
      q.men.forEach(function (n) {
        var at = c.act === 'work' || c.act === 'go' ? c.shy && c.act === 'work' ? COVER[n.i] : WORK[n.i] : q.glad > 0 ? [n.x - t.x, n.y - t.y, 1] : null, gx, gy, pose, f, d, step, dx, dy;
        if (at) { gx = t.x + (at[2] ? at[0] : at[0] * q.way); gy = t.y + at[1]; } else { gx = q.x + HOME[n.i][0] * q.way; gy = q.y + HOME[n.i][1]; }
        // round the foot of the Tiang Seri, not through it
        if (n.y < t.y - 14 && gy > t.y - 14 && (n.x - t.x) * q.way < 44) { gx = t.x + 50 * q.way; gy = t.y - 20; }
        else if (n.y > t.y - 14 && gy < t.y - 14) { gx = t.x + 50 * q.way; gy = t.y - 32; }
        dx = gx - n.x; dy = gy - n.y; d = Math.hypot(dx, dy); step = PACE * dt * (c.shy && c.act === 'work' ? 1.7 : 1) * (1 + n.i * 0.05);
        var going = d > Math.max(1, step);
        if (going) { n.x += dx / d * step; n.y += dy / d * step; if (Math.abs(dx) > 1) n.flip = dx < 0; } else { n.x = gx; n.y = gy; }
        n.beat = (n.beat + dt / BEAT) % 1; pose = F || (going ? 'walk' : q.glad > 0 ? 'glad' : c.act === 'work' ? c.shy ? 'hide' : 'work' : 'stand');
        if (!going && c.act === 'go') pose = 'stand';
        if (pose === 'work' || pose === 'hide') n.flip = n.x > t.x; else if (pose === 'stand' && !c.act) n.flip = q.way < 0;
        f = pose === 'walk' ? Math.floor(time / 115 + n.i) % 4 : pose === 'work' ? n.beat > 0.55 ? 1 : 0 : pose === 'hide' ? 0 : pose === 'glad' ? Math.floor(time / 170 + n.i) % 2 : Math.floor(time / 560 + n.i * 0.7) % 2;
        if (calm && pose !== 'walk' && pose !== 'work') f = 0;
        if (pose === 'work' && f && !n.down && self.sees(n.x, n.y, 20)) {   // the mallet lands
          var s = n.flip ? -1 : 1; self.burst(n.x + s * 21, n.y - 13, 4, [0xffffff, STEEL[c.team][1], WOOD[n.i]], 60); self.say('palu', 6, n.x, n.y); self.chips(n.x + s * 20, n.y - 7, s);
        }
        n.down = pose === 'work' && f === 1;
        var on = self.sees(n.x, n.y, 26); n.im.setVisible(on); if (!on) return;
        g.fillStyle(0x1a1520, 0.3).fillEllipse(n.x, n.y + 1, 15, 5);
        n.im.setFrame(n.kind + c.team + '_' + pose + f).setPosition(n.x + (pose === 'hide' && !calm ? Math.sin(time / 38 + n.i) * 0.5 : 0), n.y + 1).setFlipX(n.flip).setOrigin(n.flip ? 30 / 50 : 20 / 50, n.im.originY).setDepth(n.y + 0.1);
      });
    }
  });
})(window.LC);
