/* Lima Pendekar, on screen: Titian Pelangi, the rainbow bridge. A Commander calls the team home, once a match, and whoever says
 * yes goes up in a column of rainbow light and comes down beside the Tiang Seri. Here: the light at both ends, the hero who
 * turns into light, the bow over the field, and the pattern that stays on the ground for a while.
 * The rule is in moba-command.js, the pictures in moba-art-bridge.js, the buttons and the way between in moba-ui-bridge.js.
 * Everything runs by the clock of the match, so that it is the same for everybody in a room and waits while the game is paused. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, S = LC.Moba, Q = D.command.call, A = LC.MobaArt, BOW = A.bow, SIZE = A.titianSize;
  var HIGH = 1100, UP = Q.lift, STAY = 6.5, FALL = 0.3;   // HIGH: how far up the light goes. STAY: seconds the pattern can be seen. FALL: so long before they land the light is there
  function part01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function some(a, b) { return a + Math.random() * (b - a); }
  function soft(k) { return k * k * (3 - 2 * k); }
  // how wide the light is, from 0 to 1. It strikes as a thin line, opens at once, and closes to a line again. t: seconds since it struck, last: when it begins to close
  function width(t, last) { return t < 0 ? 0 : t < 0.08 ? 0.07 : t < 0.2 ? 0.07 + 1.13 * soft((t - 0.08) / 0.12) : t < 0.32 ? 1.2 - 0.2 * soft((t - 0.2) / 0.12) : t < last ? 1 : Math.max(0, 1 - soft(part01((t - last) / 0.2))); }

  Object.assign(LC.MobaScene.prototype, {
    clearLights: function () {
      (this.lights || []).concat(this.lightPool || []).forEach(function (l) { l.ims.forEach(function (im) { im.destroy(); }); });
      (this.scars || []).forEach(function (s) { s.im.destroy(); });
      this.lights = []; this.lightPool = []; this.scars = []; this.bows = [];
    },
    bridgeClock: function () { return this.m ? this.m.t - (this.paused ? 0 : (1 - Math.min(1, this.acc / D.step)) * D.step) : 0; },
    // a column of light on this spot. at: when it strikes, last: when it closes, team: whose, who: the hero
    light: function (x, y, at, last, who, team, down) {
      var l = this.lightPool.pop(), key = A.titian(this), self = this;
      if (!l) {
        function add(o, blend, a, b) { if (blend) o.setBlendMode(Phaser.BlendModes.ADD); return o.setOrigin(a, b); }
        l = { ims: [add(this.add.image(0, 0, key, 'pool'), false, 0.5, 0.5), add(this.add.image(0, 0, key, 'mark'), false, 0.5, 0.5), add(this.add.tileSprite(0, 0, SIZE.wide, HIGH, key, 'column'), false, 0.5, 1), add(this.add.tileSprite(0, 0, SIZE.heart, HIGH, key, 'heart'), true, 0.5, 1), add(this.add.tileSprite(0, 0, SIZE.wide, HIGH, key, 'column'), false, 0.5, 1), add(this.add.image(0, 0, key, 'foot'), false, 0.5, 0)] };
      }
      Object.assign(l, { x: x, y: y, at: at, last: last, who: who, team: team, down: down, struck: false, scar: false, shut: 0 });
      l.ims[0].setDepth(-4.4); l.ims[1].setDepth(-4.3); l.ims[2].setDepth(y - 0.5); l.ims[3].setDepth(y - 0.4); l.ims[4].setDepth(y + 0.9); l.ims[5].setDepth(y - 0.45);   // the hero stands between the strands
      l.ims.forEach(function (im) { im.setVisible(false).setPosition(x, y); });
      self.lights.push(l);
      return l;
    },
    playBridge: function (e) {   // true when that was all
      var m = this.m, h, v, ours, mine, near;
      if (e.type === 'offer' || e.type === 'reply') { this.ui.tellBridge(e); return true; }
      if (e.type !== 'lift' && e.type !== 'arrive' && e.type !== 'landed') return false;
      h = S.find(m, e.who); if (!h) return true;
      v = this.heroViews[h.id - 1]; ours = h.team === this.side; mine = h.id === this.myId;
      if (e.type === 'lift') {
        if (!ours && !h.seen) return true;   // nobody saw where they stood
        v.bridge = { up: e.t, down: 0 };
        this.light(e.x, e.y, e.t, UP - 0.08, h, h.team, false);
        this.bows.push({ x: e.x, y: e.y, tx: e.tx, ty: e.ty, at: e.t + 0.22, team: h.team });
        if (mine) { this.stopHome(); this.homeT = D.times.recall; this.say('titian', 0, 0, 0, true); this.ui.crossBridge(e.t); }
        else this.say('titian', ours ? 2 : 3, e.x, e.y);
      } else if (e.type === 'arrive') this.light(e.x, e.y, e.t + UP - FALL, FALL + 0.34, h, h.team, true);
      else {
        v.bridge = { up: 0, down: e.t }; near = Math.hypot(this.look.x - e.x, this.look.y - e.y) < 150;
        if (mine) { this.look.x = h.x; this.look.y = h.y; this.focusOffset.x = this.focusOffset.y = 0; }
        if (this.sees(e.x, e.y, 60)) this.touchDown(e, h, mine);
        this.say('turun', mine ? 0 : ours ? 2 : 3, e.x, e.y, mine);
        if (mine || near && !this.chief) this.shake(mine ? 5 : 2.5, mine ? 260 : 160);
      }
      return true;
    },
    touchDown: function (e, h, mine) {   // they are there: a ring of every colour, and sparks
      var i, a, few = !LC.Display.preset().flicker;
      for (i = 0; i < 4; i++) this.ring(e.x, e.y, 6, 30 + i * 13, 0.36 + i * 0.09, [0xffffff, BOW[2], BOW[4], BOW[6]][i], 4 - i * 0.7);
      this.puffsAt(e.x, e.y + 2, mine ? 8 : 5, 46, 9, 0.6, 0.5);
      if (this.calm) return;
      for (i = 0; i < (few ? 8 : 22); i++) { a = i * 2.4; this.part(e.x + Math.cos(a) * 8, e.y + Math.sin(a) * 4 - 2, Math.cos(a) * some(60, 150), Math.sin(a) * some(30, 70) - some(20, 80), 210, some(0.4, 0.75), i % 4 ? BOW[i % 7] : 0xffffff, i % 3 ? 2 : 1); }
    },

    // ------------------------------------------------------------------ each frame
    drawBridge: function (g, o, dt) {
      if (!this.lights || !this.lights.length && !this.scars.length && !this.bows.length) return;
      var now = this.bridgeClock(), self = this, done = this.finale, few = !LC.Display.preset().flicker, zoom = this.zoom;
      this.lights = this.lights.filter(function (l) {
        var t = now - l.at, k = width(t, l.last), far = !self.sees(l.x, l.y + 20, 90) && !(self.view && l.x > self.view.x - 40 && l.x < self.view.x + self.view.w + 40 && l.y > self.view.y), i, T = D.teams[l.team].color, wide = Math.max(1, Math.min(1.7, 1.5 / zoom)), q;   // from far away a little wider, so that a Commander sees it well
        if (done) l.shut += dt; if (t > l.last + 0.2 || l.shut > 0.3) { l.ims.forEach(function (im) { im.setVisible(false); }); self.lightPool.push(l); return false; }
        if (t < 0 || far || k <= 0) { l.ims.forEach(function (im) { im.setVisible(false); }); return true; }
        if (!l.scar) { l.scar = true; self.scars.push({ x: l.x, y: l.y, at: l.at + 0.2, im: self.add.image(l.x, l.y + 1, A.titian(self), 'burnt').setDepth(-4.6).setScale(0.7).setAlpha(0) }); }
        q = self.calm ? 0 : t; i = Math.min(1, t / 0.08) * (done ? 1 - part01(l.shut / 0.3) : 1);
        l.ims[0].setVisible(true).setScale((0.5 + 0.55 * k) * wide * 0.9).setAlpha(0.9 * Math.min(1, k) * i);
        l.ims[1].setVisible(true).setScale(0.7 * (0.55 + 0.45 * Math.min(1, k)) * (1 + (1 - part01(t / 0.3)) * 0.35)).setAlpha(Math.min(1, k * 1.3) * i);
        // the light runs down, and up again when it takes someone away
        l.ims[5].setVisible(true).setScale(k * 0.86 * wide, Math.min(1, k) * wide).setAlpha(0.98 * i);
        l.ims[2].setVisible(true).setScale(k * 0.86 * wide, 1).setAlpha(0.98 * i).tilePositionY = q * (l.down ? -520 : 420);
        l.ims[3].setVisible(true).setScale((0.35 + 0.65 * k) * 0.86 * wide, 1).setAlpha(0.9 * i).tilePositionY = q * (l.down ? -900 : 760);
        l.ims[4].setVisible(!few).setScale(k * 0.62 * wide, 1).setAlpha(0.3 * i).tilePositionY = q * (l.down ? -760 : 610);
        // the team's own colour on the ground: whose light it is
        g.lineStyle(2.4, T, 0.95 * Math.min(1, k)).strokeEllipse(l.x, l.y + 1, 96 * Math.min(1.1, 0.5 + k * 0.5), 48 * Math.min(1.1, 0.5 + k * 0.5));
        if (self.calm || few) return true;
        self.twine(o, l, t, k * wide);
        for (i = 0; i < 2; i++) self.part(l.x + some(-24, 24) * k, l.y - some(0, 40), some(-6, 6), l.down ? some(60, 160) : some(-260, -120), 0, some(0.25, 0.5), Math.random() < 0.3 ? 0xffffff : BOW[Math.floor(Math.random() * 7)], Math.random() < 0.4 ? 2 : 1);
        return true;
      });
      this.scars = this.scars.filter(function (s) {   // the pattern: it glows, and then it cools and goes
        var t = now - s.at; if (done) s.at -= dt * 4;
        if (t > STAY || t < -2) { s.im.destroy(); return false; }
        s.im.setAlpha(part01(t / 0.3) * part01((STAY - t) / 2.5) * 0.85); return true;
      });
      this.bows = this.bows.filter(function (b) { return !done && self.drawBow(o, b, now - b.at); });
    },
    // two bands of light that wind round the column
    twine: function (o, l, t, k) {
      for (var n = 0; n < 2; n++) for (var i = 0; i < 26; i++) {
        var y = i * 9, a = i * 0.42 + t * (l.down ? -13 : 13) + n * Math.PI, z = Math.cos(a), x = Math.sin(a) * 30 * k; if (z < -0.15) continue;   // behind it
        o.fillStyle(i % 5 ? BOW[(i + n * 3) % 7] : 0xffffff, (0.3 + 0.6 * z) * (1 - i / 30)).fillRect(l.x + x - 2, l.y - 4 - y, 3 + z * 2, 5);
      }
    },
    // the bow over the field, from where they stood to the Tiang Seri. It grows, stays for a breath, and is drawn in behind them
    drawBow: function (o, b, t) {
      var grow = UP - 0.3, head = soft(part01(t / grow)), tail = soft(part01((t - grow - 0.35) / 0.6)), far = Math.hypot(b.tx - b.x, b.ty - b.y), high = Math.min(190, 46 + far * 0.24), n = Math.max(10, Math.min(30, Math.round(far / 28))), i, j, k, q, x, y, nx, ny, d, wide = Math.max(1, Math.min(1.8, 1.7 / this.zoom)), last;
      if (t < 0) return true; if (tail >= 1) return false;
      function at(s) { return [b.x + (b.tx - b.x) * s, b.y + (b.ty - b.y) * s - high * 4 * s * (1 - s) - 22]; }
      var pts = []; for (i = 0; i <= n; i++) { k = tail + (head - tail) * i / n; q = at(k); last = at(Math.min(1, k + 0.02)); d = Math.hypot(last[0] - q[0], last[1] - q[1]) || 1; pts.push([q[0], q[1], (last[1] - q[1]) / d, -(last[0] - q[0]) / d]); }
      if (pts[n][2] === 0 && pts[n][3] === 0 || head >= 1) { pts[n][2] = pts[n - 1][2]; pts[n][3] = pts[n - 1][3]; }
      if (b.tx < b.x) pts.forEach(function (p) { p[2] = -p[2]; p[3] = -p[3]; });   // red on the outside, whichever way it goes
      for (j = 0; j < 7; j++) {
        d = (3 - j) * 2.3 * wide; o.lineStyle(2.5 * wide, BOW[j], 0.62).beginPath();
        for (i = 0; i <= n; i++) { x = pts[i][0] + pts[i][2] * d; y = pts[i][1] + pts[i][3] * d; if (i) o.lineTo(x, y); else o.moveTo(x, y); }
        o.strokePath();
      }
      if (this.calm) return true;
      for (i = 0; i < 5; i++) {   // light that runs along it: the planks of the bridge
        k = tail + (head - tail) * ((i / 5 + t * 1.6) % 1); q = Math.min(n - 1, Math.floor((k - tail) / Math.max(0.001, head - tail) * n)); nx = pts[q][2]; ny = pts[q][3]; x = pts[q][0]; y = pts[q][1];
        o.lineStyle(2, 0xffffff, 0.85).lineBetween(x + nx * 7 * wide, y + ny * 7 * wide, x - nx * 7 * wide, y - ny * 7 * wide);
      }
      if (head < 1) { q = pts[n]; o.fillStyle(0xffffff, 0.95).fillCircle(q[0], q[1], 5 * wide); }
      return true;
    },
    // the hero in the light: white, drawn out, and gone. And at home the other way round
    bridgeBody: function (v) {
      var b = v.bridge, spr = v.spr, now, t, k;
      if (!b) return;
      now = this.bridgeClock();
      if (b.up) {
        t = now - b.up; if (t > UP + 0.4 || v.h.hp <= 0) { v.bridge = null; v.gone = 0; spr.clearTint(); return; }
        k = soft(part01((t - 0.55) / 0.34)); v.gone = part01((t - 0.72) / 0.12);
        if (t > 0.16) spr.setTintFill(t % 0.12 < 0.06 || this.calm ? 0xffffff : 0xfff0c4);
        spr.y -= soft(part01((t - 0.2) / 0.4)) * 13 + k * 150; if (!this.calm) spr.setScale(spr.scaleX * (1 - 0.82 * k), spr.scaleY * (1 + 2.6 * k)); spr.setAlpha(spr.alpha * (1 - v.gone));
        return;
      }
      t = now - b.down; if (t > 0.42 || v.h.hp <= 0) { v.bridge = null; v.gone = 0; spr.clearTint(); return; }
      v.gone = 0; k = part01(t / 0.13);
      if (t < 0.2) spr.setTintFill(0xffffff); else if (!(v.hurtT > 0)) spr.clearTint();
      if (this.calm) return;
      if (k < 1) { spr.y -= (1 - k) * 60; spr.setScale(spr.scaleX * (0.3 + 0.7 * k), spr.scaleY * (2.8 - 1.8 * k)); }
      else { t = part01((t - 0.13) / 0.27); spr.setScale(spr.scaleX * (1 + 0.26 * Math.cos(t * Math.PI / 2)), spr.scaleY * (1 - 0.3 * Math.cos(t * Math.PI / 2))); }   // down on bent knees
    }
  });
})(window.LC);
