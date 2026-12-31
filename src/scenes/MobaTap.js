/* Lima Pendekar, on screen: tapping. Whoever taps fast lands two or three quick hits instead of one blow, a gold ring grows
 * at their feet, and when it is full comes a finishing blow that is different for every hero. How much it all does is
 * decided in moba-sim.js (tempoOf, strike): here one hit of the match is only shown in several parts. The sound of the way
 * home is here as well. The button that is tapped is in moba-ui.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, S = LC.Moba, TAP = D.tap, GAP = 75;   // GAP: ms between two quick hits
  var NOTE = 7;   // so many steps up the scale until the finishing blow
  function ease(a, b, k) { return a + (b - a) * k; }
  function part01(v) { return Math.max(0, Math.min(1, v)); }
  // the finishing blow where it lands: its colours
  var LIGHT = { badang: [0xff9a3c, 0xffe0a0], belalang: [0x9be85a, 0xeafff2], lampai: [0x7ed957, 0xd9ffb0], semaun: [0xffb52e, 0xfff3c0], pelita: [0xffa53d, 0xffe9a8], kancil: [0xffd23f, 0xffffff], kesuma: [0xff6a3c, 0xffd0b0], bualang: [0x9ccfff, 0xffffff], rimau: [0xffc94a, 0xffffff],
    wira_silat: [0xffc98a, 0xffffff], wira_keris: [0x9fd0ff, 0xffffff], wira_parang: [0xffb52e, 0xfff3c0], wira_tombak: [0xff8a5c, 0xffe0a0], wira_gada: [0xff9a3c, 0xffe0a0], wira_sumpit: [0x9be85a, 0xeafff2], wira_panah: [0xffd98a, 0xffffff], wira_lastik: [0xff8a7a, 0xffe0d8], wira_seligi: [0xffc46a, 0xffffff], wira_tongkat: [0xffd24a, 0xfffbe0] };
  var LIKE = { wira_silat: 'kesuma', wira_keris: 'semaun', wira_parang: 'semaun', wira_tombak: 'kesuma', wira_gada: 'badang', wira_sumpit: 'belalang', wira_panah: 'belalang', wira_lastik: 'kancil', wira_seligi: 'badang', wira_tongkat: 'pelita' };   // the weapons of your own hero end it like this one

  Object.keys(LC.MobaCast.heroes).forEach(function (k) { var q = LC.MobaCast.heroes[k]; LIGHT[k] = q.light; LIKE[k] = q.like; });

  Object.assign(LC.MobaScene.prototype, {
    // ------------------------------------------------------------------ two or three quick hits
    flurry: function (e, me) {   // the damage of one blow, shared out
      var self = this, m = this.m, n = e.hits, each = Math.floor(e.amount / n), pals = this.trioOf(e.from), v = pals && this.heroViews[e.from - 1];   // pals: the other two of Sekawan, who strike with him
      if (v) { v.palTo = e.target; v.palAt = this.time.now; }
      function show(i) {
        var t = S.find(m, e.target);
        if (self.m !== m || self.finale) return;
        self.playHit(Object.assign({}, e, { hits: 0, part: i, of: n, pal: pals, amount: i < n - 1 ? each : e.amount - each * (n - 1), x: i && t ? Math.round(t.x) : e.x, y: i && t ? Math.round(t.y) : e.y }), me);
      }
      show(0);
      for (var i = 1; i < n; i++) this.time.delayedCall(pals ? i * 28 : i * GAP, show, [i]);
    },
    // your own hits climb up the scale, until the finishing blow
    beat: function (e) {
      if (e.big) return;
      var up = part01(this.own().charge / TAP.need);
      if (e.of > 1 || up > 0) this.say('rentak', 0, e.x, e.y, false, Math.round(up * NOTE) + (e.part || 0));
    },
    // the other darts of a quick shot, right behind the first
    volley: function (s) {
      var self = this, m = this.m, by = S.find(m, s.by), i;
      if (!by || by.type !== 'hero') return;
      for (i = 1; i < s.hits; i++) this.time.delayedCall(i * GAP, function (n) { if (self.m === m && !self.finale && by.hp > 0) self.dart(s, by, n); }, [i]);
    },
    dart: function (s, by, n) {
      var v = this.shotPool.pop() || { spr: this.add.image(0, 0, 'moba', 'dart') }, view = this.heroViews[by.id - 1], first = this.shotViews.get(s.id);
      v.kind = this.throwOf(by, s); v.rx = by.x; v.ry = by.y; v.high = 0; v.lift = by.kind === 'belalang' || by.mix ? this.mouthOf(by, 'attack') : 14; v.drawn = false; v.tx = undefined; v.flown = 0; v.target = s.target; v.go = s.speed; v.age = 0;
      v.toX = first ? first.x : s.tx; v.toY = first ? first.y : s.ty;
      v.spr.setFrame(v.kind).setOrigin(0.5).setScale(0.9).setAlpha(1).setVisible(true);
      this.darts.push(v);
      this.launch(v, s, by, n);
      if (view) this.again(view, n);
    },
    drawDarts: function (o, dt) {
      var L = this.darts, n = 0, i, v, t, dx, dy, d, go;
      for (i = 0; i < L.length; i++) {
        v = L[i]; t = S.find(this.m, v.target); go = v.go * dt; v.age += dt;
        if (t && t.hp > 0) { v.toX = t.x; v.toY = t.y; }
        dx = v.toX - v.rx; dy = v.toY - v.ry; d = Math.hypot(dx, dy);
        if (d <= go + 4 || v.age > 1.5) { v.spr.setVisible(false); this.shotPool.push(v); continue; }
        L[n++] = v; v.rx += dx / d * go; v.ry += dy / d * go;
        v.spr.setPosition(v.rx, v.ry - v.lift).setDepth(v.ry + 20).setRotation(Math.atan2(dy, dx));
        if (this.sees(v.rx, v.ry, 40)) this.trail(o, v); else v.drawn = false;
      }
      L.length = n;
    },
    clearDarts: function () { this.darts.forEach(function (v) { v.spr.setVisible(false); this.shotPool.push(v); }, this); this.darts.length = 0; this.stopHome(); },

    // ------------------------------------------------------------------ the finishing blow
    finisher: function (e, who, mine) {   // it begins: the next blow of this hero is the big one, or the one that has just begun
      var v = this.heroViews[who.id - 1];
      if (!v) return;
      if (who.act === 'attack' && !v.struck && v.was === 'attack') v.big = true; else v.nextBig = this.time.now;
      if (mine) this.ui.did('tap');
      if (!v.on) return;
      var c = LIGHT[LC.MobaMoves.base(LC.MobaMoves.look(who, 0))] || LIGHT.badang;
      this.ring(who.x, who.y - 12, 30, 5, 0.2, c[0], 3); this.ring(who.x, who.y, 26, 10, 0.24, c[1], 2);   // drawn in
      this.say('himpun', mine ? 0 : who.team !== this.side ? 2 : 4, who.x, who.y);
    },
    lightOf: function (u) { return LIGHT[LC.MobaMoves.base(LC.MobaMoves.look(u, u.actT))] || LIGHT.badang; },   // the colours of a hero's blows
    bigLands: function (e, from, target, v, local) {
      var like = LC.MobaMoves.base(LC.MobaMoves.look(from, from.actT)), kind = LIKE[like] || like, c = LIGHT[like] || LIGHT.badang, x = e.x, y = e.y - 12, dx = e.x - from.x, dy = e.y - from.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, n = local ? 1 : 0.4, face = Math.atan2(uy, ux), dim = local ? 1 : 0.6, i;
      this.ring(x, y, 4, local ? 34 : 22, 0.3, c[0], 4, local ? 0.16 : 0.08); this.streaks(x, y, ux, uy, 12 * n, [c[1], c[0], 0xffffff], 260, 18);
      this.scatter(this.bitsOf(from), x, e.y, local ? 18 : 8, { z: 14, ux: ux, uy: uy, speed: 130, up: 85, wide: 5, fan: 2.4 }); this.flare(x, e.y, local ? 40 : 28, c[0], dim);   // MobaSlash.js
      if (target.type !== 'tower' && target.type !== 'post') this.shatter(e.x + ux * 4, e.y + 2, local ? 21 : 15, c[0]);
      if (kind === 'badang') { this.puffsAt(x, e.y + 1, 6, 34, 8, 0.5, 0.5); }
      else if (kind === 'semaun') { this.motif('langkah', x, y, 24, dim, c[0]); this.stroke(x - ux * 14, y - uy * 14, face, 'cut', 38, c[0], 0.36, dim, null, -1); }
      else if (kind === 'kesuma') { this.motif('batu', x, y, 22, dim, c[0]); this.stroke(x - ux * 16, y - uy * 16, face, 'heavy', 30, c[0], 0.34, dim, null, 1); }
      else if (kind === 'kancil') { for (i = 0; i < 5; i++) this.part(x, y, Math.cos(i * 1.256 - 1.57) * 95, Math.sin(i * 1.256 - 1.57) * 95, 40, 0.42, 0xffe27a, 3); this.puffsAt(x, e.y + 1, 4, 24, 6, 0.4, 0.45); }
      else if (kind === 'rimau') for (i = -1; i < 2; i++) this.stroke(x - ux * 12 + i * 6, y - uy * 12, 1.9, 'cut', 27, c[0], 0.32, dim, null, i || 1);
      else if (kind === 'belalang') { this.motif('langkah', x, y, 18, dim, c[0]); this.puffsAt(x, y, 4, 22, 6, 0.4, 0.35); }
      else if (kind === 'lampai') { this.motif('lada', x, y, 24, dim, c[0]); this.puffsAt(x, y + 6, 5, 30, 8, 0.6, 0.4); }
      else if (kind === 'pelita') { this.motif('suria', x, y, 26, dim, c[0]); for (i = 0; i < 6 * n; i++) this.part(x + (Math.random() - 0.5) * 22, y, 0, -50 - Math.random() * 40, 0, 0.6, 0xffe9a8, 2); }
      else { this.motif('angin', x, y, 26, dim, c[0]); this.streaks(x, y, ux, uy, 12 * n, [0xffffff, 0xcfe8ff], 200, 40); }
      if (v && target.type !== 'tower' && target.type !== 'post' && target.hp > 0 && (kind === 'badang' || kind === 'kesuma')) this.toss(v, target);   // off the feet for a moment. Only to look at
      if (local) this.shake(2.8, 145, 1);
      this.say('pemutus', local ? 0 : 3, e.x, e.y);
    },
    // the ring at your own feet that fills until the finishing blow
    ringAtFeet: function (o, v, time, dt) {
      var h = v.h, full = part01(h.charge / TAP.need), T = S.tempo(h), q = v.ringAt = ease(v.ringAt || 0, h.hp > 0 ? full : 0, 1 - Math.exp(-dt * 14)), i, a, n;
      if (q < 0.03) return;
      n = Math.max(2, Math.round(26 * q)); a = q > 0.97 ? 0.75 + Math.sin(time / 60) * 0.25 : 0.55 + 0.35 * T;
      o.lineStyle(2.6, q > 0.97 ? 0xffe27a : 0xffb52e, a).beginPath();
      for (i = 0; i <= n; i++) { var w = -Math.PI / 2 + Math.PI * 2 * q * i / n, x = v.rx + Math.cos(w) * 19, y = v.ry + 1 + Math.sin(w) * 9; if (i) o.lineTo(x, y); else o.moveTo(x, y); }
      o.strokePath();
      if (q > 0.97 && Math.random() < 0.3) this.part(v.rx + (Math.random() - 0.5) * 30, v.ry, 0, -36, 0, 0.45, 0xffe9a8, 1);
    },

    // ------------------------------------------------------------------ the way home: it hums and climbs for as long as you stand still, and stops when you do not
    wayHome: function () {
      var me = this.m && !this.chief ? this.own() : null, on = !!me && me.hp > 0 && me.recall > 0 && this.mode === 'play' && !this.paused && !this.leaving, sound = this.homeward;
      if (on) { this.homeT = me.recall; if (!sound) this.homeward = LC.MobaSound.hold('pulang', 1, me.recall); return; }
      if (!sound) return;
      this.stopHome();
      if (me && this.mode === 'play' && !this.paused && this.homeT < D.times.recall - 0.4) this.say('putus', 0, 0, 0, true);   // broken off
    },
    stopHome: function () { if (this.homeward) this.homeward.stop(); this.homeward = null; }
  });
})(window.LC);
