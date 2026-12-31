/* Lima Pendekar, on screen: two orders of the Commanders (the rules are in moba-command.js and moba-night.js).
 * Ketupat: the crowd round the court throws food in an arc, and it lies there until somebody eats it or steals it.
 * Serbu: the spirits of the night rush at the enemy heroes near them, with light behind them, and those heroes are warned. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, S = LC.Moba, C = LC.MobaCommand, Q = D.command, GREEN = 0x8fe388, FOE = 0xff9276, GOLD = 0xffd166, WARN = 0xff6a4a;
  function part01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function some(a, b) { return a + Math.random() * (b - a); }

  Object.assign(LC.MobaScene.prototype, {
    // ------------------------------------------------------------------ Ketupat
    drawFood: function (g, o, dt, time) {
      var list = this.m.food, ims = this.foodIms || (this.foodIms = []), self = this, n = 0, now = this.m.t + (this.mode === 'play' && !this.paused ? this.acc : 0), me = this.own();
      list.forEach(function (f) {
        var k = (now - f.t) / Math.max(0.1, f.land - f.t), air = k < 1, ours = f.team === self.side, c = ours ? GREEN : FOE, x = f.x, y = f.y, up = 0, im;
        if (k < 0 || !self.sees(x, y - 20, 90) && !(air && self.sees(f.sx, f.sy, 60))) return;
        im = ims[n] || (ims[n] = self.add.image(0, 0, 'moba', 'ketupat').setOrigin(0.5, 0.75)); n++; im.setVisible(true);
        if (air) {
          x = f.sx + (f.x - f.sx) * k; y = f.sy + (f.y - f.sy) * k; up = Math.sin(k * Math.PI) * (46 + Math.hypot(f.x - f.sx, f.y - f.sy) * 0.13) + 12 * (1 - k);
          g.lineStyle(1.8, c, 0.35 + 0.5 * k).strokeEllipse(f.x, f.y + 1, 44 - 18 * k, 21 - 9 * k);   // where it comes down
          g.fillStyle(0x1a1520, 0.3).fillEllipse(x, y + 1, 9 + 5 * (1 - up / 160), 4);
          im.setPosition(x, y - up).setRotation(self.calm ? 0 : (f.id % 2 ? 1 : -1) * time / 150).setScale(1).setAlpha(1).setDepth(y + 60);
          if (!self.calm && Math.random() < 0.35) self.part(x, y - up, some(-8, 8), some(-6, 10), 0, 0.35, f.id % 2 ? 0xeceba0 : 0xb9cf62, 1);
          return;
        }
        var age = now - f.land, left = f.gone - now, hop = age < 0.42 && !self.calm ? Math.abs(Math.cos(age / 0.42 * Math.PI * 1.5)) * 9 * (1 - age / 0.42) : 0, bob = self.calm ? 0 : Math.sin(time / 330 + f.id) * 1.4, want = ours && me.hp > 0 && C.eats(me, f) && !self.chief, wave = self.calm ? 0.4 : (time / 1100 + f.id * 0.31) % 1;
        if (age < 0.05 && !self.calm) self.puffsAt(x, y + 2, 2, 12, 5, 0.35, 0.4);
        g.fillStyle(0x1a1520, 0.3).fillEllipse(x, y + 1, 15, 6); g.fillStyle(c, want ? 0.3 : 0.18).fillEllipse(x, y + 1, 30, 14);
        g.lineStyle(want ? 2.2 : 1.5, c, 0.95).strokeEllipse(x, y + 1, 30, 14); g.lineStyle(1.4, c, (1 - wave) * 0.7).strokeEllipse(x, y + 1, 30 + wave * 18, 14 + wave * 9);
        im.setPosition(x, y - 3 - hop - bob).setRotation(0).setScale(1 + (age < 0.12 ? 0.18 : 0)).setAlpha(left < 3 && !self.calm ? 0.55 + 0.45 * Math.sin(time / 90) : 1).setDepth(y + 0.1);
        if (ours && Math.random() < 0.05) self.mending(x, y - 6, 14, 1);
      });
      for (; n < ims.length; n++) ims[n].setVisible(false);
    },
    clearFood: function () { (this.foodIms || []).forEach(function (im) { im.destroy(); }); this.foodIms = []; this.hunted = null; },

    // ------------------------------------------------------------------ Serbu
    rushTrail: function (g, v, b, time, runs) {   // behind a spirit that rushes
      var x = v.rx, y = v.ry, back = b.fx < 0 ? 1 : -1, c = b.home ? 0xb6f07a : 0x8ffcff, i;
      g.lineStyle(2, c, 0.85).strokeEllipse(x, y + 1, 34, 14);
      if (!runs) return;
      for (i = 0; i < 3; i++) { var k = this.calm ? 0.5 : (time / 190 + i * 0.37 + b.id * 0.2) % 1; g.fillStyle(c, 0.75 * (1 - k)).fillRect(x + back * (12 + k * 26) - (back < 0 ? 14 : 0), y - 8 - i * 11, 14, 2); }
      if (!this.calm && Math.random() < 0.3) this.sparkle(x + back * 8, y, b.home, 1);
    },
    drawHunted: function (g, time) {   // a ring that closes round whoever they rush at, for as long as they do
      var q = this.hunted, self = this, m = this.m;
      if (!q || m.t > q.until) { this.hunted = null; return; }
      q.on.forEach(function (id) {
        var v = self.heroViews[id - 1], h = v && v.h;
        if (!h || h.hp <= 0 || h.team !== self.side && !h.seen || !self.sees(v.rx, v.ry, 40)) return;
        if (!m.camps.some(function (b) { return b.rush > m.t && b.hp > 0 && S.dist(b, h) < Q.rush.reach; })) return;
        var k = self.calm ? 0.5 : time / 620 % 1, r = 58 - k * 34; g.lineStyle(2.6, WARN, 0.35 + k * 0.6).strokeEllipse(v.rx, v.ry + 1, r * 2, r);
        for (var i = 0; i < 4; i++) { var a = i * Math.PI / 2 + 0.785, x = v.rx + Math.cos(a) * r, y = v.ry + 1 + Math.sin(a) * r * 0.5, ux = Math.cos(a), uy = Math.sin(a) * 0.5; g.fillStyle(WARN, 0.4 + k * 0.6).fillTriangle(x - ux * 9, y - uy * 9, x + ux * 5 - uy * 9, y + uy * 5 + ux * 5, x + ux * 5 + uy * 9, y + uy * 5 - ux * 5); }
      });
    },

    // ------------------------------------------------------------------ what happened. true when that was all
    playSerbu: function (e) {
      var ui = this.ui, ours = e.team === this.side, mine = e.who === this.myId && !this.replay, quiet = !!ui.saying || ui.says.length > 0;
      if (e.type === 'food') {
        this.cheer(true); this.say('lontar', ours ? 1 : 4, 0, 0, true);
        if (this.sees(e.sx, e.sy, 40)) { this.burst(e.sx, e.sy - 8, 10, [0xf2f0b0, 0xb9cf62, 0xffffff], 70); this.ring(e.sx, e.sy, 6, 34, 0.35, 0xf2f0b0, 3); }
        if (!ours && !this.chief && this.sees(e.x, e.y, 0) && this.own().hp > 0) ui.number('steal' + e.id, e.x, e.y - 34, 'Steal it!', 'gold');
        return true;
      }
      if (e.type === 'eat') {
        if (!this.sees(e.x, e.y, 20) && !mine) return true;
        this.burst(e.x, e.y - 8, 10, e.stolen ? [0xff9276, 0xeceba0, 0x7f9c3a] : [GREEN, 0xeceba0, 0xffffff], 60); this.ring(e.x, e.y, 5, 26, 0.35, e.stolen ? FOE : GREEN, 3);
        if (!e.stolen) for (var i = 0; i < 6; i++) this.mending(e.x, e.y, 34, 1);
        this.say(e.stolen ? 'curi' : 'kunyah', mine ? 0 : 3, e.x, e.y);
        if (e.stolen) ui.number('eat' + e.id, e.x, e.y - 46, 'Stolen!', ours ? 'foe' : 'gold'); else if (this.chief && ours && e.amount > 0) ui.number('eat' + e.id, e.x, e.y - 34, e.amount, 'heal');
        return true;
      }
      if (e.type !== 'rush') return false;
      var me = !this.chief && !this.replay && e.on.indexOf(this.myId) >= 0, who = e.kind === 'mayang' ? 'Sea spirits' : 'Zombies';
      this.hunted = { on: e.on.slice(), until: this.m.t + Q.rush.last };
      this.say('serbu' + (e.kind === 'mayang' ? 0 : 1), me || ours && this.chief ? 0 : 2, 0, 0, true);
      if (me) { ui.announce(who + ' rush at you! Run, or hide in a bush', null, 1 - this.side); this.shake(3, 180); }
      else if (!quiet && !this.told) ui.announce(ours ? who + ' rush at the enemy!' : who + ' rush at your friends!', null, e.team);
      var self = this; this.m.camps.forEach(function (b, n) { var v = self.beastViews[n]; if (b.home === e.team && b.hp > 0 && b.rush > self.m.t && v && self.sees(v.rx, v.ry, 20)) { self.ring(v.rx, v.ry - 8, 6, 36, 0.4, b.home ? 0xb6f07a : 0x8ffcff, 4); self.sparkle(v.rx, v.ry, b.home, 6); } });
      return true;
    }
  });
})(window.LC);
