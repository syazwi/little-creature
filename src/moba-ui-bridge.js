/* Lima Pendekar: Titian Pelangi on the screen, added to the scene in moba-ui.js. For a hero: the box that asks Accept or
 * Decline when the Commander calls everyone home, and the rush through the light on the way. For the Commander: the button
 * that can be used once a match, and the five faces that show who is coming.
 * The rule is in moba-command.js, the light on the field in scenes/MobaBridge.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, S = LC.Moba, C = LC.MobaCommand, Q = D.command.call, BOW = LC.MobaArt.bow;
  var P = { panel: 0x211a2c, row: 0x2d2339, dark: 0x181425, edge: 0xa47a62, inner: 0x6b4c5a, gold: 0xffd166, green: 0x8fe388, red: 0xe76f51 };
  var W = 412, H = 146, WAIT = 0.45, SURE = 3, SEEN = 7;   // WAIT: seconds a finger must be quiet first, so that nobody who is tapping to attack answers by mistake. SURE: seconds to press the button again
  function part01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function within(b, x, y) { return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; }
  function tick(g, x, y, k, c) { g.lineStyle(k * 0.34, c, 1).beginPath(); g.moveTo(x - k * 0.62, y + k * 0.02); g.lineTo(x - k * 0.14, y + k * 0.5); g.lineTo(x + k * 0.7, y - k * 0.52); g.strokePath(); }
  function cross(g, x, y, k, c) { g.lineStyle(k * 0.34, c, 1).lineBetween(x - k * 0.5, y - k * 0.5, x + k * 0.5, y + k * 0.5).lineBetween(x + k * 0.5, y - k * 0.5, x - k * 0.5, y + k * 0.5); }
  function house(g, x, y, k, c) { g.fillStyle(c, 1).fillTriangle(x - k, y, x, y - k * 0.9, x + k, y).fillRect(x - k * 0.66, y, k * 1.32, k * 0.8); }

  Object.assign(LC.MobaUIScene.prototype, {
    buildBridge: function () {   // once, with the rest of the match screen
      var self = this, q = LC.MobaArt.quick;
      this.offer = null; this.answered = 0; this.crossing = null; this.cCall = null; this.cSure = 0; this.cHit = -9999; this.cLife = null;
      this.offG = q(this.add.graphics()).setDepth(62);   // over the shop too: there are only six seconds
      this.offT = [['Titian Pelangi', 24, '#ffd694'], ['', 22, '#fbecc8'], ['Accept', 24, '#ffffff'], ['Decline', 24, '#ffd9cc'], ['Y', 22, '#ffd694'], ['N', 22, '#ffd694']].map(function (v, i) { return self.text(0, 0, v[0], v[1], v[2], { ox: 0.5, depth: 63, stroke: i > 3 ? 5 : i ? 0 : 4 }).setVisible(false); });
      this.rushG = q(this.add.graphics()).setDepth(4); this.rushI = null;   // over the field, under the health bars and the buttons
      this.callG = q(this.add.graphics()).setDepth(46.5); this.callTop = q(this.add.graphics()).setDepth(48);
      this.callF = [0, 1, 2, 3, 4].map(function () { return self.add.image(0, 0, 'moba', 'badang_face').setDepth(47).setVisible(false); });
      this.callT = this.text(0, 0, '', 22, '#fbecc8', { ox: 0.5, stroke: 4, depth: 47 }).setVisible(false);
    },
    resetBridge: function () { this.closeOffer(); this.answered = 0; this.crossing = null; this.rushG.clear(); if (this.rushI) this.rushI.setVisible(false); this.hideCall(); this.cCall = null; this.cSure = 0; this.cHit = -9999; this.cLife = null; },

    // ------------------------------------------------------------------ what the match tells
    tellBridge: function (e) {   // offer: this hero is asked. reply: what they said
      var h = S.find(this.world.m, e.who), c = this.cCall;
      if (e.who === this.world.myId) { if (e.type === 'offer') this.openOffer(e); else this.closeOffer(); }
      if (this.world.chief && h && h.team === this.world.side) {
        if (!c) c = this.cCall = { at: this.time.now, who: {} };
        c.who[e.who] = e.type === 'offer' ? 'ask' : e.yes ? 'yes' : 'no'; c.at = this.time.now;
        if (e.type === 'reply') LC.MobaSound.play(e.yes ? 'ready' : 'no', 0.7);
      }
    },

    // ------------------------------------------------------------------ Accept or Decline
    openOffer: function (e) {
      var L = this.world.m.leaders[this.world.side];
      this.says = this.says.filter(function (q) { return !q.call; }); if (this.saying && this.saying.call) this.hideSay();   // the box says it better
      this.offer = { at: e.t, last: e.last || Q.answer, quiet: this.time.now + WAIT * 1000 }; if (this.hint) this.hideHint();
      this.put(this.offT[1], (L.bot ? D.command.names[L.team] : L.name) + ' calls you home!');
    },
    closeOffer: function () { if (!this.offer) return; this.offer = null; this.offG.clear(); this.offT.forEach(function (t) { t.setVisible(false); }); this.cursor(); },
    answer: function (yes) {
      if (!this.offer) return;
      this.answered = yes ? 1 : -1; LC.MobaSound.play(yes ? 'terima' : 'tolak'); this.closeOffer();
    },
    // under your hero, clear of the stick and the fight buttons, on every screen
    placeOffer: function () {
      var touch = this.device === 'touch', b = this.offer.box = this.offer.box || { w: W, h: H }, y = touch ? Math.round(this.H / 2 + 54) : this.H - 90 - H - this.safe.b, x = Math.round(this.W / 2 - W / 2), low = y;
      if (this.box.dock) y = this.box.dock.y - H - 8;
      if (touch) {
        this.btns.forEach(function (q) { if (q.on && !q.d.top && !q.d.aim && q.x + q.hit > x - 8 && q.x - q.hit < x + W + 8) low = Math.min(low, q.y - q.hit - 10 - H); });
        if (this.stickHome.x + 84 > x - 8 && this.stickHome.x - 84 < x + W + 8) low = Math.min(low, this.stickHome.y - 94 - H);
        y = Math.max(low, Math.round(this.H / 2 + 2));
      }
      b.x = x; b.y = y; b.yes = { x: x + 14, y: y + 72, w: 216, h: 58 }; b.no = { x: x + 240, y: y + 72, w: 158, h: 58 };
    },
    offerPress: function (p) {   // true when the box has taken it
      var o = this.offer, b = o && o.box, now = this.time.now;
      if (!b || !within(b, p.x, p.y)) return false;
      if (now < o.quiet) { o.quiet = now + WAIT * 1000; return false; }   // still tapping at an enemy who stands there
      if (p.button > 0) return true;
      if (within(b.yes, p.x, p.y)) this.answer(true); else if (within(b.no, p.x, p.y)) this.answer(false);
      return true;
    },
    offerKey: function (c) { if (!this.offer || c !== 'KeyY' && c !== 'KeyN') return false; this.answer(c === 'KeyY'); return true; },
    drawOffer: function (time) {
      var o = this.offer, g = this.offG, T = this.offT, h = this.hero(), b, left, i, k, pop, calm = this.world.calm, m = this.world.m, x, n;
      if (!o) return;
      left = 1 - (m.t - o.at) / o.last;
      if (left <= 0 || h.hp <= 0 || this.panel || m.phase !== 'play') { if (this.panel && left > 0 && h.hp > 0) { g.clear(); T.forEach(function (t) { t.setVisible(false); }); o.box = null; return; } this.closeOffer(); return; }
      this.placeOffer(); b = o.box; k = part01((m.t - o.at) / 0.16); pop = calm ? 0 : Math.round((1 - k) * 16);
      g.clear(); g.fillStyle(P.dark, 0.5).fillRoundedRect(b.x + 3, b.y + 6 + pop, b.w, b.h, 16);
      for (i = 0; i < 7; i++) g.lineStyle(2, BOW[i], 1 - i * 0.02).strokeRoundedRect(b.x - 6 + i, b.y - 6 + i + pop, b.w + 12 - i * 2, b.h + 12 - i * 2, 20 - i);   // the rainbow round it
      g.fillStyle(P.panel, 0.97).fillRoundedRect(b.x, b.y + pop, b.w, b.h, 14);
      // the time that is left, in the colours of the bridge
      x = b.x + 16; n = (b.w - 32) / 7; g.fillStyle(0x3a2f42, 1).fillRect(x, b.y + 60 + pop, b.w - 32, 5);
      for (i = 0; i < 7; i++) { k = part01(left * 7 - i); if (k > 0) g.fillStyle(BOW[i], 1).fillRect(x + i * n, b.y + 60 + pop, n * k, 5); }
      var over = this.device === 'keys' ? this.mouse : null, beat = calm ? 0 : Math.sin(time / 130);
      [[b.yes, 0x2f6b46, 0x3c8557, P.green], [b.no, 0x4a2a34, 0x613743, 0xc98a72]].forEach(function (q, j) {
        var r = q[0], hot = over && within(r, over.x, over.y);
        g.fillStyle(hot ? q[2] : q[1], 1).fillRoundedRect(r.x, r.y + pop, r.w, r.h, 12); g.lineStyle(j ? 2 : 3 + beat * 0.8, hot ? 0xffffff : q[3], 1).strokeRoundedRect(r.x + 1, r.y + 1 + pop, r.w - 2, r.h - 2, 12);
        if (j) cross(g, r.x + 28, r.y + r.h / 2 + pop, 13, 0xffb09c); else tick(g, r.x + 42, r.y + r.h / 2 + pop, 17, 0xc9ffbd);
      });
      T[0].setPosition(b.x + b.w / 2, b.y + 20 + pop); T[1].setPosition(b.x + b.w / 2, b.y + 45 + pop); if (T[1].width > b.w - 24) this.put(T[1], T[1].text.replace(/ calls you home!$/, ' calls!'));
      T[2].setPosition(b.yes.x + b.yes.w / 2 + 16, b.yes.y + 29 + pop); T[3].setPosition(b.no.x + b.no.w / 2 + 14, b.no.y + 29 + pop); T[4].setPosition(b.yes.x + b.yes.w / 2, b.yes.y + b.yes.h + 1 + pop); T[5].setPosition(b.no.x + b.no.w / 2, b.no.y + b.no.h + 1 + pop);
      T.forEach(function (t, j) { t.setVisible(j < 4 || !!over); });
    },

    // ------------------------------------------------------------------ your own way home: up the column of light. at: when the light struck, by the match clock
    crossBridge: function (at) { this.crossing = { at: at }; this.lock = 0; if (this.shopOn) this.closeShop(); },
    drawRush: function () {
      var c = this.crossing, g = this.rushG, w, h, t, a, i, j, k, x, y, R, n, r0, r1, turn, s, d, few, tint;
      if (!c) return;
      g.clear(); if (this.rushI) this.rushI.setVisible(false);
      // For Balik wait for a confirmed landing. A hit can still interrupt the very last frame.
      var gift = c.gift;
      t = this.world.bridgeClock() - (gift ? c.home : c.at + Q.lift);   // 0 is the moment they are home
      if (t > 0.42 || this.world.finale || this.hero().hp <= 0) { this.crossing = null; return; }
      a = Math.min(part01((t + 0.36) / 0.24), part01((0.42 - t) / 0.36)); if (a <= 0) return;
      if (gift) a *= 0.64;
      if (a > 0.35) { this.bars.clear(); this.tHealth.setVisible(false); this.tBalik.setVisible(false); this.tBoss.setVisible(false); this.tags.forEach(function (q) { q.lv.setVisible(false); q.name.setVisible(false); }); }   // nobody's health hangs in there
      w = this.W; h = this.H; x = w / 2; y = h / 2;
      if (this.world.calm) { g.fillStyle(gift ? gift.light : 0xfff4dc, a * (gift ? 0.35 : 0.92)).fillRect(0, 0, w, h); return; }
      few = !LC.Display.preset().flicker; R = Math.hypot(w, h) / 2 + 20; n = few ? 54 : 96; turn = gift ? 0 : t * 0.35;
      if (!gift) tint = this.rushC && this.rushC.length === n ? this.rushC : this.rushC = LC.MobaArt.bowRound(n, 3);
      g.fillStyle(0x150d30, a).fillRect(0, 0, w, h);
      // walls of coloured light that rush past. Each colour stays at its own place on the round, so nothing flickers
      for (i = 0; i < n; i++) {
        s = i / n * Math.PI * 2 + turn; d = Math.PI / n;
        var color = gift ? gift.color : tint[i];
        g.fillStyle(color, a * 0.34).fillTriangle(x, y, x + Math.cos(s - d) * R, y + Math.sin(s - d) * R, x + Math.cos(s + d) * R, y + Math.sin(s + d) * R);
        for (j = 0; j < (few ? 2 : 3); j++) {
          k = ((i * 0.6180339 + j / 3 + (i % 5) * 0.13) % 1 + (t + 1) * 1.5) % 1; r0 = Math.pow(k, 2.1) * R; r1 = Math.min(R, r0 + 14 + k * k * R * 0.5); s = i / n * Math.PI * 2 + turn; d = Math.PI / n * (j ? 0.62 : 0.95);
          g.fillStyle(j === 1 && i % 4 === 0 ? gift ? gift.light : 0xffffff : color, a * (0.35 + 0.6 * part01(k * 2.4))).fillTriangle(x + Math.cos(s) * r0, y + Math.sin(s) * r0, x + Math.cos(s - d) * r1, y + Math.sin(s - d) * r1, x + Math.cos(s + d) * r1, y + Math.sin(s + d) * r1);
        }
      }
      // the light at its end, that grows until you are there
      if (gift) return;
      if (!this.rushI) this.rushI = this.add.image(0, 0, LC.MobaArt.titian(this), 'glow').setDepth(4.1);
      this.rushI.setVisible(true).setPosition(x, y).setAlpha(a).setScale(R / 96 * (0.7 + 2.2 * Math.pow(part01((t + 0.36) / 0.6), 2)));
    },

    // ------------------------------------------------------------------ the Commander's button
    pressCall: function () {   // twice, because it is there only once
      var L = this.chief(), b = this.cBtns[4], now = this.time.now, why = C.refuse(this.world.m, L, { do: 'call' }), up = b.y - b.r - (this.cCall ? 146 : 44);   // above the faces, while they are there
      if (this.hint) up = Math.min(up, this.box.hint.y - 22);
      if (why) { this.cShake.call = now; this.cSure = 0; this.note(why === 'used' ? 'Once a match, and it is used' : 'Your heroes are home already', b.x, up); LC.MobaSound.play('no'); return; }
      if (now < this.cSure) { this.cSure = 0; if (this.cNote) this.cNote.t = 0; this.cQueue.unshift({ do: 'call' }); return; }
      this.cSure = now + SURE * 1000; LC.Audio.sfx('click');
      this.note('Only once a match! ' + (this.device === 'touch' ? 'Tap' : 'Press') + ' again to call all heroes home', b.x, up); this.cNote.t = SURE;
    },
    // your Tiang Seri is losing health: the button calls for you
    coreHit: function (time) {
      var c = C.heart(this.world.m, this.world.side), now = c ? S.life(c) : 0;
      if (this.cLife !== null && now < this.cLife - 0.5) this.cHit = time;
      this.cLife = now; return time - this.cHit < 3500 && now > 0;
    },
    drawCallButton: function (R, V, b, x, time) {
      var used = this.chief().called, sure = time < this.cSure, hot = this.coreHit(time) && !used, beat = this.world.calm ? 0.5 : time % 900 / 900, i;
      R.disc(x, b.y, b.r + 4, P.dark, used ? 0.6 : 0.95);
      for (i = 0; i < 7; i++) R.pie(x, b.y, b.r + 2, 1 - i / 7, used ? 0x6d6673 : BOW[i], used ? 0.6 : 1);   // a ring of seven colours
      R.disc(x, b.y, b.r - 4, sure ? 0x55394b : P.panel, 1);
      if (sure || hot) R.ring(x, b.y, b.r + 6 + beat * 12, sure ? P.gold : 0xff8a72, 1 - beat, 4);
      b.icon.setAlpha(used ? 0.35 : 1); b.name.setAlpha(used ? 0.6 : 1); this.put(b.name, used ? 'Used' : sure ? 'Sure?' : 'Call home');
    },
    // who was asked, who comes, who stays. Over the button, for as long as it is news
    hideCall: function () { this.callG.clear(); this.callTop.clear(); this.callT.setVisible(false); this.callF.forEach(function (f) { f.setVisible(false); }); },
    drawCall: function (time) {
      var c = this.cCall, b = this.cBtns[4], g = this.callG, o = this.callTop, self = this, team, n = 0, w = 5 * 48 + 16, x, y;
      if (!c) return;
      if (time - c.at > SEEN * 1000 || !this.playing() || this.world.finale) { this.hideCall(); if (time - c.at > SEEN * 1000) this.cCall = null; return; }
      g.clear(); o.clear(); team = this.world.m.heroes.filter(function (h) { return h.team === self.world.side; });
      x = Math.round(Math.max(12 + this.safe.l, Math.min(this.W - w - 12 - this.safe.r, b.x - w / 2))); y = b.y - b.r - (this.device === 'touch' ? 14 : 30) - 92;
      g.fillStyle(P.panel, 0.95).fillRoundedRect(x, y, w, 88, 12); g.lineStyle(2, P.gold, 1).strokeRoundedRect(x + 1, y + 1, w - 2, 86, 12);
      team.forEach(function (h, i) {
        var cx = x + 32 + i * 48, cy = y + 58, s = c.who[h.id] || (h.hp > 0 ? 'here' : 'down'), color = { ask: P.gold, yes: P.green, no: P.red, here: 0x9fc4ff, down: P.inner }[s], spin = self.world.calm ? 0 : time / 260;
        if (s === 'yes' || s === 'here') n++;
        g.fillStyle(P.dark, 1).fillRoundedRect(cx - 21, cy - 21, 42, 42, 9); g.lineStyle(2.5, color, 1).strokeRoundedRect(cx - 20, cy - 20, 40, 40, 8);
        self.callF[i].setFrame(h.kind + '_face').setPosition(cx, cy).setScale(1.4).setAlpha(s === 'down' || s === 'no' ? 0.4 : 1).setVisible(true);
        o.fillStyle(P.dark, 1).fillCircle(cx + 14, cy + 14, 10); if (s === 'yes') tick(o, cx + 14, cy + 14, 8, P.green); else if (s === 'no') cross(o, cx + 14, cy + 14, 8, 0xff9a82); else if (s === 'here') house(o, cx + 14, cy + 14, 6, 0xbfd8ff);
        else if (s === 'ask') for (var k = 0; k < 3; k++) o.fillStyle(P.gold, 0.4 + 0.6 * (Math.floor(spin) % 3 === k ? 1 : 0)).fillCircle(cx + 8.5 + k * 5.5, cy + 14, 2.2); else o.fillStyle(0x8d8a94, 1).fillRect(cx + 9, cy + 12.5, 10, 3);
      });
      this.put(this.callT, 'Coming: ' + n + ' of 5').setPosition(x + w / 2, y + 19).setVisible(true);
    }
  });
})(window.LC);
