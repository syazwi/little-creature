/* Lima Pendekar: Bangkit on the screen. The small game that opens when you are knocked out with a full fighting bar, or get
 * home almost knocked out. One finger, or one to three keys, and never longer than five seconds. What comes and what counts
 * is in moba-rise.js, and the host has the last word. The fighting bar itself is drawn under your health, in moba-ui.js.
 * The page before it, which explains it, and the page after a win are in moba-ui-aura.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, Rise = LC.MobaRise, R = D.rise;
  var C = { panel: 0x211a2c, row: 0x2d2339, dark: 0x181425, edge: 0xa47a62, inner: 0x6b4c5a, gold: 0xffd166, red: 0xe76f51, wood: 0x8a5f3f, bark: 0x5b3c30, stone: 0x9a96a2, water: 0x2f6f86, croc: 0x5f9a4e, crocDark: 0x3f7038 };
  var TXT = '#fbecc8', QUIET = '#c9b48e', GOLD = '#ffd694', W = 480, H = 244, SHOW = 1.7, WON = 4;   // the box, and how long the result stays: longer when there is something to see
  // what to press, on each layout
  var HOW = {
    health: { touch: 'Tap anywhere on every beat', keys: 'Space or click on every beat' },
    defence: { touch: 'Tap the side the stone comes from', keys: 'Left or right key, or click that side' },
    power: { touch: 'Hold anywhere, let go at the gold', keys: 'Hold Space, and let go at the gold' },
    speed: { touch: 'Tap the crocodile that shines', keys: 'Left, down, right keys, or click it' },
    range: { touch: 'Tap when the aim is on the target', keys: 'Space or click on the target' }
  };
  function part01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function mix(a, b, k) { return a + (b - a) * k; }

  Object.assign(LC.MobaUIScene.prototype, {
    trialOn: function () { return !!this.trial && !this.trial.done && !this.shopOn; },   // your presses belong to the small game. The shop goes over it
    openTrial: function (e) {
      var self = this, kind = Rise.cat(this.hero()), q = LC.MobaArt.quick;
      this.closeTrial(); this.letGo(); this.closeShop(); this.hideHint();
      this.trial = { game: e.game, kind: kind, gift: R.gifts[kind], s: Rise.script(kind, e.seed, e.stage), stage: e.stage, home: e.home, t: -R.ready, at: performance.now(), marks: [], is: null, done: null, left: SHOW, pop: 0, shake: 0, hold: false, beats: 0, sparks: [] };
      this.trial.is = Rise.judge(this.trial.s, [], -1);
      if (!this.trialG) {   // made once and reused
        this.trialG = q(this.add.graphics()).setDepth(47); this.trialC = this.circLayer(48); this.trialO = q(this.add.graphics()).setDepth(49); this.trialP = this.add.image(0, 0, 'moba', 'badang_face').setDepth(49);
        this.trialT = [['', 30, GOLD, 0], ['', 22, TXT, 0], ['', 22, QUIET, 0.5], ['Skip', 22, GOLD, 0.5], ['', 34, GOLD, 0.5], ['', 22, QUIET, 1]].map(function (v) { return self.text(0, 0, v[0], v[1], v[2], { ox: v[3], depth: 50, stroke: v[1] > 30 ? 5 : 0 }); });
      }
      if (this.dead) this.drawDead();   // it makes room
      this.trialT.forEach(function (t) { t.setVisible(false).setAlpha(1); });
      this.openIntro();   // how it goes, and what a win gives. It begins with Start
      LC.MobaSound.play('semangat', 1, 0, true);
    },
    closeTrial: function () {
      if (!this.trial) return;
      this.trial = null; this.trialP.setVisible(false); this.trialG.clear(); this.trialO.clear(); this.trialC.begin(); this.trialC.end(); this.trialT.forEach(function (t) { t.setVisible(false); }); this.hideAura();
      this.deadW = '';   // the box of who hurt you comes back
    },
    trialBox: function () { return this.trial && this.trial.intro ? this.auraBox(LC.MobaAura.wide, LC.MobaAura.tall) : { x: Math.round(this.W / 2 - W / 2), y: this.box.say.y + 58, w: W, h: H }; },
    trialHow: function (kind) { return HOW[kind][this.device]; },

    // ------------------------------------------------------------------ the fighting bar: a line in your aura's colour, and a mark for every win
    drawSpirit: function (g, m, h, x, y, w) {
      var G = Rise.gift(h), full = Rise.full(h) && Rise.open(m, h), n = h.rises, bw = w - R.most * 10, i, glow = full && !this.world.calm ? 0.5 + 0.5 * Math.sin(this.time.now / 110) : 0;
      if (n < R.most) {
        g.fillStyle(0x4a3c4a, 1).fillRect(x, y, bw, 6); g.fillStyle(G.color, 1).fillRect(x, y, bw * Math.min(1, h.spirit), 6); g.fillStyle(0xffffff, 0.3).fillRect(x, y, bw * Math.min(1, h.spirit), 2);
        if (full) g.fillStyle(0xffffff, 0.25 + 0.5 * glow).fillRect(x, y, bw, 6);
      } else { for (i = 0; i < 7; i++) g.fillStyle(R.rainbow.colors[i], 1).fillRect(x + bw * i / 7, y, bw / 7 + 0.5, 6); g.fillStyle(0xffffff, 0.3).fillRect(x, y, bw, 2); }
      for (i = 0; i < R.most; i++) { g.fillStyle(i < n ? G.color : 0x4a3c4a, 1).fillRect(x + bw + 4 + i * 10, y, 7, 6); if (i < n && Rise.rainbow(i + 1)) R.rainbow.colors.forEach(function (c, j) { g.fillStyle(c, 1).fillRect(x + bw + 4 + i * 10 + j, y, 1, 6); }); }   // the last mark is the rainbow
      if (full && !this.wasFull && h.hp > 0 && this.world.mode === 'play') { this.number('spirit', h.x, h.y - 84, 'Fighting bar full!', 'up_' + Rise.cat(h)); LC.MobaSound.play('semangat', 1, 0, true); }
      this.wasFull = full;
    },

    // ------------------------------------------------------------------ fingers, the mouse and the keys. Each returns whether it was for the small game
    trialPress: function (p) {
      var T = this.trial, b = this.trialBox(), top = this.buttonAt(p.x, p.y), x;
      if (!this.trialOn() || top && top.d.top) return false;
      if (p.button > 0) return true;
      if (p.x > b.x + b.w - 96 && p.x < b.x + b.w && p.y > b.y && p.y < b.y + 52) { this.skipTrial(); return true; }
      if (T.intro) { this.introPress(p); return true; }
      if (T.kind === 'power') { T.by = p.id; this.trialMark(1); return true; }
      x = p.x - this.W / 2;
      this.trialMark(T.kind === 'defence' ? x < 0 ? 0 : 1 : T.kind === 'speed' ? x < -75 ? 0 : x > 75 ? 2 : 1 : 0);
      return true;
    },
    trialRelease: function (p) { if (this.trialOn() && this.trial.kind === 'power' && this.trial.by === p.id) { this.trial.by = null; this.trialMark(0); } },
    trialKey: function (c, act, down) {
      var T = this.trial, one = act === 'attack' || c === 'Space' || c === 'Enter' || c === 'NumpadEnter', side = act === 'left' || c === 'ArrowLeft' ? 0 : act === 'right' || c === 'ArrowRight' ? 2 : act === 'down' || c === 'ArrowDown' ? 1 : -1;
      if (!this.trialOn()) return false;
      if (T.intro) { if (one) { if (down && T.intro.age > LC.MobaAura.settle) { LC.Audio.sfx('click'); this.startTrial(); } return true; } return side >= 0 || this.trialSkipKey(c, down); }
      if (T.kind === 'power') { if (!one) return this.trialSkipKey(c, down); this.trialMark(down ? 1 : 0); return true; }
      if (!down) return false;
      if (T.kind === 'defence' && (side === 0 || side === 2)) { this.trialMark(side ? 1 : 0); return true; }
      if (T.kind === 'speed' && side >= 0) { this.trialMark(side); return true; }
      if (one) { if (T.kind === 'health' || T.kind === 'range') this.trialMark(0); return true; }
      return side >= 0 || this.trialSkipKey(c, down);   // the walking keys do nothing else now
    },
    trialSkipKey: function (c, down) { if (c !== 'KeyX') return false; if (down) this.skipTrial(); return true; },
    skipTrial: function () {   // before it begins the bar stays full for the next time. Later it counts as lost
      var T = this.trial;
      LC.Audio.sfx('click');
      this.trialAnswer = { game: T.game, marks: T.t < 0 ? [] : [[0.01, 2]] };
      if (T.t < 0 && (T.home || this.hero().hp > 0)) this.announce('Skipped. Your fighting bar stays full');
      this.closeTrial();
    },
    trialClock: function () { return this.trial.t + (this.world.paused ? 0 : Math.min(0.05, (performance.now() - this.trial.at) / 1000)); },
    trialMark: function (b) {
      var T = this.trial, t = Math.round(this.trialClock() * 1000) / 1000, was = T.is, is, last = T.marks.length ? T.marks[T.marks.length - 1][0] : 0, name, n;
      if (t < 0 || T.marks.length >= 40 || T.kind === 'power' && !b && !T.hold) return;
      if (T.kind === 'power') T.hold = !!b;
      T.marks.push([Math.max(last, Math.min(R.last, t)), b]);
      is = T.is = Rise.judge(T.s, T.marks, t); T.press = b; T.pressAt = t; T.pop = 1;
      n = is.is.findIndex(function (v, i) { return v !== was.is[i]; });
      if (n >= 0) this.trialItem(n, is.is[n]); else if (is.slips > was.slips) { T.shake = 1; LC.MobaSound.play('silap', 1, 0, true); } else if (T.kind === 'power' && b) LC.MobaSound.play('ketuk', 0.7, 0, true, 1);
    },
    trialItem: function (n, how) {   // one of them is decided
      var T = this.trial, good = how === 'hit';
      T.lastN = n; T.lastAt = T.t; T.lastGood = good;
      if (!good) T.shake = 1;
      LC.MobaSound.play(good ? 'tepat' : 'silap', 1, 0, true, T.is.got);
    },

    // ------------------------------------------------------------------ every frame
    tickTrial: function (dt, time) {
      var T = this.trial, h = this.hero(), m = this.world.m, self = this, was, i;
      if (!T) return;
      if (h.hp > 0) T.home = true;   // who reads for long is back before it is over, and finishes it in the pool at home
      if (m.phase !== 'play' || h.hp <= 0 && T.home) { this.closeTrial(); return; }
      if (T.intro) { this.tickIntro(dt, time); return; }
      T.at = performance.now();
      if (this.panel || this.shopOn) { this.showTrial(false); if (!this.world.paused) T.t += dt; } else {
        T.t += dt; T.pop = Math.max(0, T.pop - dt * 6); T.shake = Math.max(0, T.shake - dt * 4);
        if (T.done) { if ((T.left -= dt) <= 0) { this.closeTrial(); return; } }
      }
      if (!T.done) {
        if (T.kind === 'health' && T.t > 0) for (i = T.beats; i < T.s.items.length && T.t >= T.s.items[i].t; i++) { T.beats = i + 1; T.beat = T.t; if (!this.shopOn) LC.MobaSound.play('denyut', 1, 0, true); }
        was = T.is; T.is = Rise.judge(T.s, T.marks, T.t);
        T.is.is.forEach(function (v, n) { if (v && !was.is[n]) self.trialItem(n, v); });   // it went by, and nobody pressed
        if (T.is.over && T.t >= 0) this.endTrial();
      }
      if (!this.panel && !this.shopOn) { if (T.done && T.done.won) this.drawWon(time); else this.drawTrial(time); }
    },
    endTrial: function () {
      var T = this.trial, won = T.is.won, none = !T.marks.length;
      T.done = { won: won, none: none }; T.left = won ? this.wonFor(T) : SHOW; T.t1 = T.t;
      this.trialAnswer = { game: T.game, marks: none ? [] : T.marks };   // nobody played: the bar stays full
      if (won) for (var i = 0; i < 16; i++) T.sparks.push({ a: i * 0.393 + Math.random() * 0.3, v: 60 + Math.random() * 90, s: 2 + Math.random() * 3 });
      LC.MobaSound.play(won ? 'gemilang' : 'belum', 1, 0, true);
    },
    trialRose: function (e) {   // what the host says
      var T = this.trial;
      if (!T) return;
      if (!T.done) { if (!this.trialAnswer) this.closeTrial(); return; }
      if (!e.kept && T.done.won !== !!e.won) { T.done = { won: !!e.won }; T.left = e.won ? this.wonFor(T) : SHOW; }
    },
    wonFor: function (T) { return WON + (Rise.rainbow(T.stage + 1) ? 1.5 : 0); },   // the page of the last win has more to read
    showTrial: function (on) { this.trialP.setVisible(false); if (!on) { this.trialG.clear(); this.trialO.clear(); this.trialC.begin(); this.trialC.end(); } this.trialT.forEach(function (t) { t.setVisible(on); }); this.hideAura(); },

    // ------------------------------------------------------------------ how it looks
    drawTrial: function (time) {
      var T = this.trial, g = this.trialG.clear(), o = this.trialO.clear(), L = this.trialC, t = this.trialT, b = this.trialBox(), G = T.gift, calm = this.world.calm, h = this.hero(), m = this.world.m, shake = calm ? 0 : Math.round(Math.sin(time / 16) * 5 * T.shake);
      var x = b.x + shake, y = b.y, cx = x + b.w / 2, now = Math.max(0, T.t), ready = T.t < 0, F = { x: x + 20, y: y + 74, w: b.w - 40, h: 116, cx: cx, cy: y + 132 }, back = Math.ceil(h.back - m.t);
      L.begin(); this.showTrial(true);
      this.frame(g, { x: x, y: y, w: b.w, h: b.h }, C.panel, G.color);
      this.put(t[0], 'Bangkit').setPosition(x + 50, y + 26); this.put(t[1], G.title).setPosition(x + 20, y + 56);
      L.disc(x + 30, y + 27, 11, C.dark, 1); L.disc(x + 30, y + 27, 9, G.color, 1); L.disc(x + 27, y + 24, 3, G.light, 0.9);
      g.fillStyle(C.dark, 0.75).fillRoundedRect(F.x, F.y, F.w, F.h, 10);
      if (T.done) this.drawTrialEnd(L, t, F);
      else {
        t[4].setVisible(false);
        this['trial_' + T.kind](g, o, L, F, T, now, ready, time);
        if (ready && T.t > -0.55) this.put(t[4], 'Go!').setPosition(cx, F.cy).setVisible(true).setAlpha(part01(-T.t * 4));
        // the time that is left, along the top of the field
        var all = T.s.time || R.last; g.fillStyle(C.inner, 1).fillRect(F.x + 8, F.y + 6, F.w - 16, 4); g.fillStyle(ready ? 0xffd166 : G.color, 1).fillRect(F.x + 8, F.y + 6, (F.w - 16) * (ready ? part01(1 + T.t / R.ready) : part01(1 - now / all)), 4);
      }
      this.put(t[2], T.done ? T.home ? '' : 'Back in ' + Math.max(0, back) : HOW[T.kind][this.device]).setPosition(cx, y + b.h - 27);
      if (T.done) t[3].setVisible(false); else this.skipMark(g, t[3], { x: x, y: y, w: b.w });
      this.put(t[5], T.done ? '' : T.is.got + ' of ' + T.s.need).setPosition(x + b.w - 20, y + 56);
      L.end();
    },
    skipMark: function (g, t, b) { g.fillStyle(C.row, 1).fillRoundedRect(b.x + b.w - 90, b.y + 9, 76, 34, 9); g.lineStyle(2, C.inner, 1).strokeRoundedRect(b.x + b.w - 90, b.y + 9, 76, 34, 9); this.put(t, this.device === 'keys' ? 'X  Skip' : 'Skip').setPosition(b.x + b.w - 52, b.y + 26).setVisible(true); },
    // not won. The page after a win is drawWon in moba-ui-aura.js
    drawTrialEnd: function (L, t, F) {
      var T = this.trial, k = Math.min(1, (T.t - T.t1) * 3), i, x;
      this.put(t[4], T.done.none ? 'Next time!' : 'Not this time', 0, GOLD).setPosition(F.cx, F.y + 30).setVisible(true).setAlpha(k);
      this.put(t[1], T.done.none ? 'Your fighting bar stays full' : 'Fight on and fill the bar again');
      for (i = 0; i < R.most; i++) {   // the wins so far
        x = F.cx + (i - (R.most - 1) / 2) * 58; L.disc(x, F.y + 78, 20, C.dark, 1); L.disc(x, F.y + 78, 18, i < T.stage ? T.gift.color : 0x3a2f42, 1);
        if (Rise.rainbow(i + 1)) this.bowDisc(L, x, F.y + 78, 18, 0.4);   // the one that is still to come
        if (i < T.stage) L.disc(x - 5, F.y + 72, 6, T.gift.light, 0.85);
      }
    },
    // a heart that beats, and beats that run in from both sides: tap when they meet it
    trial_health: function (g, o, L, F, T, now, ready) {
      var s = T.s, i, q, d, r, e, hot, big = 1 + 0.22 * Math.max(0, 1 - (now - (T.beat === undefined ? -9 : T.beat)) * 5) + 0.1 * T.pop, x = F.cx, y = F.cy + 4, c = T.gift.color;
      for (i = s.items.length - 1; i >= 0; i--) {
        q = s.items[i]; d = q.t - now;
        if (T.is.is[i] || d < -s.near || d > 1.3) continue;
        hot = Math.abs(d) <= s.near; r = 32 + Math.max(0, d) * 140;
        if (r < F.w / 2 - 10) for (e = -1; e < 2; e += 2) { o.fillStyle(C.dark, 1).fillRoundedRect(x + e * r - 6, y - 25, 12, 50, 6); o.fillStyle(hot ? C.gold : c, part01(1.6 - d)).fillRoundedRect(x + e * r - 4, y - 23, 8, 46, 4); }
      }
      L.ring(x, y, 34, hotNow(s, T, now) ? C.gold : C.inner, 1, 3);
      heart(o, x, y, 26 * big, C.dark); heart(o, x, y, 22 * big, T.shake > 0.3 ? C.red : c); o.fillStyle(T.gift.light, 0.8).fillCircle(x - 9 * big, y - 8 * big, 4 * big);
      g.fillStyle(C.inner, 0.8).fillRect(F.x + 12, y - 1, F.w - 24, 2);
      this.trialDots(L, F, T);
    },
    // stones fly in from both sides at a shield in the middle
    trial_defence: function (g, o, L, F, T, now) {
      var s = T.s, x = F.cx, y = F.cy + 2, side = T.pressAt !== undefined && now - T.pressAt < 0.24 ? T.press ? 1 : -1 : 0, k = side ? 1 - (now - T.pressAt) / 0.24 : 0, i, q, u, d, px, py;
      [-1, 1].forEach(function (e) {   // the two places to press
        var on = side === e; g.fillStyle(on ? T.gift.color : C.row, on ? 0.55 : 0.6).fillRoundedRect(e < 0 ? F.x + 6 : F.cx + 8, F.y + 16, F.w / 2 - 14, F.h - 34, 9);
        g.fillStyle(T.gift.light, on ? 0.9 : 0.25).fillTriangle(x + e * 188, y, x + e * 172, y - 11, x + e * 172, y + 11);
      });
      this.trialFace(x, y, 2);
      px = x + side * (26 + 6 * k); if (side) { o.fillStyle(C.dark, 1).fillRoundedRect(px - 9, y - 27, 18, 54, 8); o.fillStyle(T.gift.color, 1).fillRoundedRect(px - 6, y - 24, 12, 48, 6); o.fillStyle(T.gift.light, 0.9).fillRoundedRect(px - 3, y - 18, 4, 36, 2); }
      for (i = 0; i < s.items.length; i++) {
        q = s.items[i]; u = 1 - (q.t - now) / s.fly; d = q.b ? 1 : -1;
        if (u < 0) continue;
        if (!T.is.is[i] && u <= 1.1) { px = x + d * mix(206, 28, u); py = y - Math.sin(Math.PI * part01(u)) * 26; L.disc(px, py, 13, C.dark, 1); L.disc(px, py, 11, C.stone, 1); L.disc(px - 4, py - 4, 4, 0xd0ccd6, 0.9); }
        else if (T.lastN === i && now - T.lastAt < 0.3) { u = (now - T.lastAt) / 0.3; for (var n = 0; n < 5; n++) { px = x + d * (30 + 60 * u) + Math.cos(n * 1.3) * 34 * u; py = y + Math.sin(n * 1.3) * 34 * u - 14 * u; o.fillStyle(T.lastGood ? C.stone : C.red, 1 - u).fillRect(px - 3, py - 3, 6, 6); } }
      }
      this.trialDots(L, F, T);
    },
    // hold and it fills, let go inside the gold
    trial_power: function (g, o, L, F, T, now, ready, time) {
      var s = T.s, n = Math.min(T.is.next, s.items.length - 1), held = T.is.held, stay = T.lastN !== undefined && T.lastAt !== undefined && now - T.lastAt < 0.3 && held < 0, i = stay ? T.lastN : n, q = s.items[i];
      var bw = F.w - 60, x = F.x + 30, y = F.cy - 16, v = held >= 0 ? part01((now - held) / q.fill) : stay ? T.lastV || 0 : 0, z0 = Math.max(0, q.at - s.near), z1 = Math.min(1, q.at + s.near), k = 0;
      if (held >= 0) T.lastV = v;
      o.fillStyle(C.dark, 1).fillRoundedRect(x - 5, y - 5, bw + 10, 44, 10); o.fillStyle(0x3a2f42, 1).fillRoundedRect(x, y, bw, 34, 7);
      o.fillStyle(C.gold, 0.35).fillRect(x + bw * z0, y, bw * (z1 - z0), 34); o.fillStyle(C.gold, 1).fillRect(x + bw * z0, y - 4, 3, 42).fillRect(x + bw * z1 - 3, y - 4, 3, 42);
      if (v > 0) { o.fillStyle(stay && !T.lastGood ? C.red : T.gift.color, 1).fillRoundedRect(x, y + 4, Math.max(8, bw * v), 26, 6); o.fillStyle(T.gift.light, 0.55).fillRect(x + 4, y + 7, Math.max(0, bw * v - 10), 5); o.fillStyle(0xffffff, 0.95).fillRect(x + bw * v - 3, y - 1, 4, 36); }
      if (held >= 0 && !this.world.calm) for (k = 0; k < 4; k++) { var a = (time / 260 + k * 0.25) % 1; o.fillStyle(T.gift.light, 1 - a).fillTriangle(x + bw * v - 8 - k * 9, y + 4 - a * 18, x + bw * v - 4 - k * 9, y + 4, x + bw * v - 12 - k * 9, y + 4); }
      this.trialDots(L, F, T);
    },
    // Sang Kancil on the crocodiles: the one that shines is next
    trial_speed: function (g, o, L, F, T, now, ready, time) {
      var s = T.s, n = T.is.next, i, k, x, y = F.cy + 6, on, pressed = T.pressAt !== undefined && now - T.pressAt < 0.14, next = s.items[n], after = s.items[n + 1], at = n ? s.items[n - 1].b : 1;
      g.fillStyle(C.water, 0.85).fillRoundedRect(F.x + 5, F.y + 15, F.w - 10, F.h - 32, 9);
      for (i = 0; i < 5; i++) g.fillStyle(0xbfe8ee, 0.28).fillRect(F.x + 24 + (i * 97 + time / 40) % (F.w - 70), F.y + 28 + i * 15, 26, 2);
      for (i = 0; i < 3; i++) {
        x = F.cx + (i - 1) * 146; on = next && next.b === i; k = pressed && T.press === i ? 3 : 0;
        if (on) { L.ring(x, y, 48 + (this.world.calm ? 0 : Math.round(Math.sin(time / 90) * 2)), C.gold, 0.95, 4); o.fillStyle(C.gold, 0.18).fillEllipse(x, y + k, 116, 58); }
        croc(o, x, y + k, on ? 1 : 0.8, on ? 0x8fcf6a : C.croc, C.crocDark);
        if (after && after.b === i) L.disc(x + 40, y - 28, 6, C.gold, 0.7);   // and the one after that
      }
      if (n) { x = F.cx + (at - 1) * 146; k = part01((now - (T.lastAt || 0)) / 0.12); var from = n > 1 ? F.cx + (s.items[n - 2].b - 1) * 146 : F.cx, hx = mix(from, x, k), hy = y - 17 - Math.sin(Math.PI * k) * 18; this.trialFace(hx - 6, hy, 1.6); } else this.trialFace(F.cx, F.y + 34, 1.6);
    },
    trialFace: function (x, y, k) { this.trialP.setFrame(this.hero().kind + '_face').setPosition(x, y).setScale(k).setVisible(true); },
    // the aim runs to and fro over the targets
    trial_range: function (g, o, L, F, T, now, ready, time) {
      var s = T.s, n = T.is.next, bw = F.w - 70, x0 = F.x + 35, y = F.cy - 6, i, x, v = Rise.aimAt(s, now), stay = T.lastAt !== undefined && now - T.lastAt < 0.28;
      o.fillStyle(C.bark, 1).fillRect(x0 - 8, y + 22, bw + 16, 6);
      for (i = 0; i < s.items.length; i++) {
        if (i !== n && !(stay && T.lastN === i)) continue;
        if (i === n && stay) continue;
        x = x0 + bw * s.items[i].at; var r = Math.max(9, Math.round(bw * s.near));
        L.disc(x, y, r + 3, C.dark, 1); L.disc(x, y, r, 0xfff2d2, 1); L.disc(x, y, Math.round(r * 0.68), stay && !T.lastGood ? C.red : T.gift.color, 1); L.disc(x, y, Math.round(r * 0.34), 0xfff2d2, 1);
        if (stay) T.aimX = T.aimX === undefined || T.aimN !== i ? x0 + bw * Rise.aimAt(s, T.pressAt) : T.aimX; if (stay) T.aimN = i;
      }
      x = stay ? T.aimX : x0 + bw * v;
      o.lineStyle(3, C.dark, 1).lineBetween(x, F.y + 17, x, y + 36); o.lineStyle(2, stay ? T.lastGood ? C.gold : C.red : 0xffffff, 1).lineBetween(x, F.y + 17, x, y + 36);
      o.fillStyle(C.dark, 1).fillTriangle(x, y + 24, x - 10, y + 41, x + 10, y + 41); o.fillStyle(C.gold, 1).fillTriangle(x, y + 28, x - 6, y + 39, x + 6, y + 39);
      this.trialDots(L, F, T);
    },
    trialDots: function (L, F, T) {   // how each of them went, along the bottom
      var n = T.s.items.length, i, x, v;
      for (i = 0; i < n; i++) { x = F.cx + (i - (n - 1) / 2) * 22; v = T.is.is[i]; L.disc(x, F.y + F.h - 9, 7, C.dark, 1); L.disc(x, F.y + F.h - 9, 5, v === 'hit' ? T.gift.color : v ? C.red : 0x6b5a72, 1); }
    }
  });
  function hotNow(s, T, now) { return s.items.some(function (q, i) { return !T.is.is[i] && Math.abs(q.t - now) <= s.near; }); }
  function heart(o, x, y, r, c) { o.fillStyle(c, 1).fillCircle(x - r * 0.48, y - r * 0.28, r * 0.58).fillCircle(x + r * 0.48, y - r * 0.28, r * 0.58).fillTriangle(x - r * 1.0, y - r * 0.04, x + r * 1.0, y - r * 0.04, x, y + r * 1.05); }
  function croc(o, x, y, k, c, dark) {   // a back in the water, seen from the side
    o.fillStyle(C.dark, 0.35).fillEllipse(x, y + 14 * k, 104 * k, 18 * k); o.fillStyle(dark, 1).fillEllipse(x, y + 4 * k, 96 * k, 30 * k); o.fillStyle(c, 1).fillEllipse(x, y, 90 * k, 26 * k);
    for (var i = -2; i < 3; i++) o.fillStyle(dark, 1).fillTriangle(x + i * 15 * k - 6 * k, y - 9 * k, x + i * 15 * k + 6 * k, y - 9 * k, x + i * 15 * k, y - 18 * k);
    o.fillStyle(c, 1).fillCircle(x + 38 * k, y - 8 * k, 7 * k); o.fillStyle(0xfff2d2, 1).fillCircle(x + 39 * k, y - 9 * k, 3.4 * k); o.fillStyle(C.dark, 1).fillCircle(x + 40 * k, y - 9 * k, 1.8 * k);
  }
})(window.LC);
