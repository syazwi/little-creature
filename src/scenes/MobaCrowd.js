/* Lima Pendekar, on screen: the crowd calls a hero (the rules are in moba-crowd.js, the words in moba-ui-crowd.js).
 * One of the people jumps up and calls, a Ketupat hangs over the stand for as long as they wait, and arrows at your feet show the way. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, M = LC.MobaMap, Crowd = LC.MobaCrowd, Q = D.crowd, GREEN = 0x8fe388;

  Object.assign(LC.MobaScene.prototype, {
    clearCrowd: function () { (this.callers || []).forEach(function (c) { if (c && c.sign) c.sign.destroy(); }); this.callers = [null, null]; this.callTurn = null; },
    // who of the people in that stand calls him: the nearest one, and it stays the same one until they have finished
    caller: function (h, on) {
      var c = this.callers[h.team], r = M.stands[on], fan = null, far = 1e9;
      if (c && c.on === on && c.who === h.id) return c;
      this.fans.forEach(function (f) { var x = f.im.x, d = Math.hypot(x - h.x, f.y - h.y); if (x >= r[0] && x <= r[0] + r[2] && f.y >= r[1] && f.y <= r[1] + r[3] + 4 && d < far) { far = d; fan = f; } });
      if (c && c.sign) c.sign.destroy();
      return this.callers[h.team] = { on: on, who: h.id, fan: fan, sign: null, at: fan ? { x: fan.im.x, y: fan.y - 4 } : { x: r[0] + r[2] / 2, y: r[1] + r[3] / 2 } };
    },
    shoutTo: function (kind, h, on, n) {
      var c = this.caller(h, on), me = !this.chief && h.id === this.myId, near = this.sees(c.at.x, c.at.y, 0);
      if (c.fan) c.fan.calls = this.time.now + 2600;
      this.crowdNext = 0;
      this.ui.shout(kind, h, n, c.at, me ? 1 : near ? h.team === this.side ? 0.7 : 0.45 : 0);
      return near;
    },
    callAgain: function (c, team) { this.shoutTo('again', this.m.heroes[c.who - 1], c.on, this.m.calls + c.on); },
    playCrowd: function (e) {   // true when that was all
      if (e.type !== 'shout' && e.type !== 'treat' && e.type !== 'shrug') return false;
      var h = this.m.heroes[e.who - 1], me = !this.chief && e.who === this.myId, near;
      if (e.type === 'treat') {
        this.cheerUntil = Math.max(this.cheerUntil, this.time.now + 1300);
        this.say('lontar', me ? 0 : 3, e.sx, e.sy);
        if (this.sees(e.sx, e.sy, 40)) { this.burst(e.sx, e.sy - 8, 8, [0xf2f0b0, 0xb9cf62, 0xffffff], 60); this.ring(e.sx, e.sy, 5, 26, 0.35, 0xf2f0b0, 3); }
      }
      if (this.replay) return true;
      near = this.shoutTo(e.type === 'treat' ? 'give' : e.type === 'shrug' ? 'late' : e.help ? 'help' : 'cheer', h, e.on, e.n);
      if (e.type !== 'shout') return true;
      if (!e.help) this.cheerUntil = Math.max(this.cheerUntil, this.time.now + 1700);
      else if (me && !near) this.ui.announce('The crowd calls you! Follow the arrows', null, e.team);   // the bubble is out of sight
      return true;
    },
    drawCrowd: function (g, o, dt, time) {
      var self = this, m = this.m;
      this.callers.forEach(function (c, team) {
        if (!c) return;
        var q = m.crowd[team], open = q && q.who === c.who && team === self.side && !self.replay && self.mode === 'play' && !self.finale, r = M.stands[c.on], mine = open && (self.chief || q.who === self.myId), left, wave;
        if (!open || self.ui.shouts[team] || !self.sees(c.at.x, c.at.y, 40)) {   // while they speak the bubble is there
          if (c.sign) c.sign.setVisible(false); }
        else {   // a Ketupat over the stand, and round it how long they still wait
          var x = r[0] + r[2] / 2, y = r[1] - 6 - (self.calm ? 0 : Math.sin(time / 260) * 2), k;
          if (self.toScreen(x, y).y < 150) y += r[3] + 24;   // under the stand, when the score is over it
          if (!c.sign) c.sign = self.add.image(0, 0, 'moba', 'ketupat').setOrigin(0.5, 0.62).setDepth(2001);
          left = Math.max(0, Math.min(1, (q.until - m.t) / Q.wait)); c.sign.setVisible(true).setPosition(x, y);
          o.fillStyle(0x181425, 0.8).fillCircle(x, y, 14.5); o.lineStyle(2.2, 0x4a3a4c, 1).strokeCircle(x, y, 13); k = Math.max(1, Math.round(left * 28));
          o.lineStyle(2.6, left < 0.3 ? 0xffb347 : GREEN, 1).beginPath(); for (var i = 0; i <= k; i++) { var a = -Math.PI / 2 + i / 28 * Math.PI * 2; if (i) o.lineTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13); else o.moveTo(x, y - 13); } o.strokePath();
          }
        if (mine && self.sees(c.at.x, c.at.y, 80)) { wave = self.calm ? 0.5 : 0.5 + 0.5 * Math.sin(time / 240); g.fillStyle(GREEN, 0.07 + wave * 0.05).fillRoundedRect(r[0] - Q.reach, r[1] - Q.reach, r[2] + Q.reach * 2, r[3] + Q.reach * 2, Q.reach); g.lineStyle(2, GREEN, 0.45 + wave * 0.4).strokeRoundedRect(r[0] - Q.reach, r[1] - Q.reach, r[2] + Q.reach * 2, r[3] + Q.reach * 2, Q.reach); }
        if (open && !self.chief && q.who === self.myId) self.showWay(o, q, dt, time);
      });
    },
    showWay: function (g, q, dt, time) {   // three arrows from your feet, the way you have to walk
      var h = this.own(), v = this.heroViews[h.id - 1], p, go, a, i;
      if (!v || h.hp <= 0 || Crowd.gap(h, q.on) <= Q.reach) { this.callTurn = null; return; }
      p = Crowd.before(h, q.on); go = M.steer(h.x, h.y, p.x, p.y); a = Math.atan2(go.y, go.x);
      if (!(go.x || go.y)) return;
      if (this.callTurn === null || this.callTurn === undefined) this.callTurn = a;
      else this.callTurn += Math.atan2(Math.sin(a - this.callTurn), Math.cos(a - this.callTurn)) * Math.min(1, dt * 8);   // round a corner it turns, it does not jump
      var ux = Math.cos(this.callTurn), uy = Math.sin(this.callTurn);
      for (i = 0; i < 3; i++) {
        var k = this.calm ? (i + 0.5) / 3 : (time / 900 + i / 3) % 1, d = 24 + k * 34 + Math.max(0, -uy) * 24, x = v.rx + ux * d, y = v.ry - 2 + uy * d * 0.8, s = 7;
        [[0x181425, s + 2.5, 0.7], [GREEN, s, 1]].forEach(function (w) { g.fillStyle(w[0], w[2] * Math.sin(Math.PI * (0.15 + k * 0.8))).fillTriangle(x + ux * w[1] * 1.1, y + uy * w[1] * 1.1, x - ux * w[1] * 0.7 - uy * w[1], y - uy * w[1] * 0.7 + ux * w[1], x - ux * w[1] * 0.7 + uy * w[1], y - uy * w[1] * 0.7 - ux * w[1]); });
      }
    }
  });
})(window.LC);
