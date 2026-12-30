/* Lima Pendekar: how to get your aura, and what you get. More of the small game's screen (moba-ui-rise.js):
 *  - the page before a small game: an example that plays itself, what a win gives you, and Start. It never keeps you longer than D.rise.read seconds
 *  - the page after a win: your hero under the new crown, and the number that grew
 *  - the strip in the box after a knockout: how full the fighting bar is, and the two steps */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, Rise = LC.MobaRise, R = D.rise;
  var C = { panel: 0x211a2c, row: 0x2d2339, dark: 0x181425, edge: 0xa47a62, inner: 0x6b4c5a, gold: 0xffd166, cream: 0xfff2d2 };
  var TXT = '#fbecc8', QUIET = '#c9b48e', GOLD = '#ffd694', WIDE = 560, TALL = 430, WON = 318, SETTLE = 0.6;   // SETTLE: whoever is still hitting a key when the page opens does not start by accident
  function part01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  // the example: a small game of the same kind that is played well, again and again
  function example(kind, stage) {
    var s = Rise.script(kind, 1 + Math.floor(Math.random() * 1e6), stage), d = { kind: kind, gift: R.gifts[kind], s: s, plan: Rise.play(s, true), n: 0, marks: [], t: -0.5, pop: 0, shake: 0, beats: 0, down: false, rest: 1.1 };
    d.is = Rise.judge(s, [], -1); return d;
  }
  function watch(d, dt) {   // returns false when it is over
    var was = d.is, q, i;
    d.t += dt; d.pop = Math.max(0, d.pop - dt * 6);
    while (d.n < d.plan.length && d.plan[d.n][0] <= d.t) {
      q = d.plan[d.n++]; d.marks.push(q);
      if (d.kind === 'power') d.down = !!q[1];
      if (d.kind !== 'power' || q[1]) { d.press = q[1]; d.pressAt = q[0]; d.pop = 1; }
    }
    if (d.kind === 'health') for (i = d.beats; i < d.s.items.length && d.t >= d.s.items[i].t; i++) { d.beats = i + 1; d.beat = d.t; }
    d.is = Rise.judge(d.s, d.marks, d.t);
    d.is.is.forEach(function (v, n) { if (v && !was.is[n]) { d.lastN = n; d.lastAt = d.t; d.lastGood = v === 'hit'; } });
    if (d.is.over || d.n >= d.plan.length) d.rest -= dt;
    return d.rest > 0;
  }

  Object.assign(LC.MobaUIScene.prototype, {
    buildAura: function () {
      var self = this;
      this.auraP = [48.5, 48.5, 49, 49.2].map(function (depth) { return self.add.image(0, 0, 'moba', 'badang_face').setDepth(depth).setVisible(false); });   // two bolts, the hero, the crown
      this.auraT = [['1', 22, '#181425', 0.5], ['2', 22, '#181425', 0.5], ['', 22, TXT, 0], ['', 22, TXT, 0], ['Example', 22, QUIET, 0], ['', 26, GOLD, 0], ['', 22, TXT, 0], ['', 22, QUIET, 0], ['', 30, TXT, 0.5], ['Space', 22, '#181425', 0.5], ['', 40, GOLD, 0.5], ['', 22, GOLD, 0.5], ['', 22, TXT, 0], ['', 22, TXT, 0]]
        .map(function (v) { return self.text(0, 0, v[0], v[1], v[2], { ox: v[3], depth: 50, stroke: v[1] > 38 ? 5 : 0 }); });
      this.hideAura();
    },
    hideAura: function () { this.auraP.concat(this.auraT).forEach(function (o) { o.setVisible(false); }); },
    bowDisc: function (L, x, y, r, alpha) { R.rainbow.colors.forEach(function (c, i) { L.disc(x, y, r * (1 - i / 7), c, alpha === undefined ? 1 : alpha); }); },   // the mark of the Rainbow aura
    // how much bigger a page is than the small game. It keeps clear of the map and the boxes at the sides
    auraBox: function (w, h) {
      var b = { x: Math.round(this.W / 2 - w / 2), y: this.box.say.y + 58, w: w, h: h }, B = this.box;
      [B.quick, B.record].forEach(function (q) { if (q.x < b.x + w + 8 && q.x + q.w + 8 > b.x) b.y = Math.max(b.y, q.y + q.h + 12); });
      b.y = Math.max(this.box.say.y + 52, Math.min(b.y, this.H - this.safe.b - h - 8)); return b;
    },
    startBox: function (b) { return { x: b.x + b.w / 2 - 150, y: b.y + b.h - 64, w: 300, h: 52 }; },

    // ------------------------------------------------------------------ the page before the small game
    openIntro: function () {
      var T = this.trial, h = this.hero(), seen = this.store.hints, id = 'aura_' + T.kind, wait = !seen[id] ? R.read : h.hp > 0 ? 8 : (h.back || 0) - this.world.m.t - R.ready - R.last - 0.3;   // the first time there is more time to read
      if (!this.auraP) this.buildAura();
      if (!seen[id]) { seen[id] = 1; LC.MobaStore.save(this.store); }
      T.grow = [Rise.worth(this.world.m, h, T.stage), Rise.worth(this.world.m, h, T.stage + 1)];
      T.intro = { left: Math.max(6, Math.min(R.read, wait || 0)), age: 0, demo: example(T.kind, T.stage) };   // later: when you are knocked out it usually ends before you are back
      T.intro.all = T.intro.left;
    },
    startTrial: function () {
      var T = this.trial;
      T.intro = null; T.t = -R.ready; T.at = performance.now(); this.hideAura();
      LC.MobaSound.play('bersedia', 1, 0, true);
    },
    introPress: function (p) { var s = this.startBox(this.trialBox()); if (p.x > s.x - 6 && p.x < s.x + s.w + 6 && p.y > s.y - 6 && p.y < s.y + s.h + 6) { LC.Audio.sfx('click'); this.startTrial(); } },
    tickIntro: function (dt, time) {
      var I = this.trial.intro, away = this.panel || this.shopOn;
      if (!this.world.paused) { I.age += dt; I.left -= dt; }
      if (away) { this.showTrial(false); return; }
      if (I.left <= 0) { this.startTrial(); return; }
      if (!watch(I.demo, dt)) I.demo = example(I.demo.kind, I.demo.s.stage);
      this.drawIntro(time);
    },
    drawIntro: function (time) {
      var T = this.trial, I = T.intro, d = I.demo, g = this.trialG.clear(), o = this.trialO.clear(), L = this.trialC, t = this.trialT, a = this.auraT, b = this.trialBox(), G = T.gift, keys = this.device === 'keys', x = b.x, y = b.y, i, s;
      var F = { x: x + 20, y: y + 112, w: b.w - 40, h: 116, cx: x + b.w / 2, cy: y + 170 }, now = Math.max(0, d.t), foot = y + 351, q;
      L.begin(); this.showTrial(true);
      this.frame(g, b, C.panel, G.color); this.frame(g, b, C.panel, G.color);
      this.put(t[0], 'Get your aura').setPosition(x + 50, y + 27); this.put(t[1], 'Your bar is full. Get ' + T.s.need + ' of ' + T.s.items.length + ' to win').setPosition(x + 20, y + 59);
      L.disc(x + 30, y + 28, 11, C.dark, 1); L.disc(x + 30, y + 28, 9, G.color, 1); L.disc(x + 27, y + 25, 3, G.light, 0.9);
      this.skipMark(g, t[3], b); [2, 4, 5].forEach(function (n) { t[n].setVisible(false); });
      // 1: what to do, shown by an example
      [[0, y + 91], [1, y + 249]].forEach(function (q) { L.disc(x + 33, q[1], 12, G.light, 1); a[q[0]].setPosition(x + 34, q[1] + 1).setVisible(true); });
      this.put(a[2], this.trialHow(T.kind)).setPosition(x + 54, y + 91).setVisible(true);
      g.fillStyle(C.dark, 0.75).fillRoundedRect(F.x, F.y, F.w, F.h, 10);
      this['trial_' + d.kind](g, o, L, F, d, now, false, time);
      this.exampleHand(o, F, d, now, keys);
      a[4].setPosition(F.x + 12, F.y + 15).setVisible(true);
      // 2: what you get. The last win is the Rainbow aura: some of everything
      var last = Rise.rainbow(T.stage + 1), gets = last ? R.rainbow : G;
      this.put(a[3], 'Win, and your hero gets this:').setPosition(x + 54, y + 249).setVisible(true);
      g.fillStyle(C.row, 1).fillRoundedRect(F.x, y + 267, F.w, 92, 10); g.lineStyle(2, G.color, 0.8).strokeRoundedRect(F.x + 1, y + 268, F.w - 2, 90, 10);
      this.auraHero(g, x + 78, foot, this.auraScale(this.hero(), T.stage + 1, 2, 92), T.stage + 1, gets, time, 9);
      this.put(a[5], last ? 'The Rainbow aura' : Rise.sum(T.kind, 1), 0, gets.css).setPosition(x + 142, y + 288).setVisible(true);
      this.put(a[6], last ? 'Health, defence, power, range,' : G.name + ' ' + T.grow[0] + ' to ' + T.grow[1]).setPosition(x + 142, y + 314).setVisible(true);
      var S = R.styles[this.hero().look];
      this.put(a[7], last ? 'speed and hit speed all grow' : T.stage ? 'and a bigger aura, all match long' : 'and your ' + S.name).setPosition(x + 142, y + 338).setVisible(true);
      for (i = 0; i < R.most; i++) {   // the wins: three in your colour, and the rainbow
        q = x + b.w - 34 + (i - R.most + 1) * 22; L.disc(q, y + 289, 9, C.dark, 1); L.disc(q, y + 289, 7, i < T.stage ? G.color : i === T.stage ? G.light : 0x4a3c4a, 1);
        if (Rise.rainbow(i + 1)) this.bowDisc(L, q, y + 289, 7, last ? 1 : 0.45);
      }
      // Start, and how long until it starts by itself
      s = this.startBox(b);
      g.fillStyle(0x4a2f3a, 1).fillRoundedRect(s.x, s.y, s.w, s.h, 12); g.fillStyle(0x7a4a4c, 1).fillRoundedRect(s.x, s.y, Math.max(24, s.w * part01(I.left / I.all)), s.h, 12); g.lineStyle(3, C.gold, 1).strokeRoundedRect(s.x + 1, s.y + 1, s.w - 2, s.h - 2, 12);
      this.put(a[8], keys ? 'Space:  Start' : 'Start').setPosition(s.x + s.w / 2, s.y + s.h / 2).setVisible(true); this.put(a[11], Math.max(1, Math.ceil(I.left))).setPosition(s.x + s.w - 28, s.y + s.h / 2).setVisible(true);
      L.end();
    },
    // who presses in the example: a hand, or the keys
    exampleHand: function (o, F, d, now, keys) {
      var hit = d.kind === 'power' ? d.down : d.pressAt !== undefined && now - d.pressAt < 0.16, many = d.kind === 'speed' ? 3 : d.kind === 'defence' ? 2 : 1, next = d.plan[Math.min(d.n, d.plan.length - 1)][1], side = hit && many > 1 ? d.press : next, i, x, y;
      function at(n) { return many === 3 ? F.cx + (n - 1) * 146 : many === 2 ? F.cx + (n ? 132 : -132) : F.cx + F.w / 2 - 62; }
      if (keys) {
        for (i = 0; i < many; i++) {
          var w = many > 1 ? 34 : 76, on = hit && (many === 1 || d.press === i); x = at(i); y = F.y + F.h - (many === 3 ? 25 : 37) + (on ? 3 : 0);
          o.fillStyle(C.dark, 1).fillRoundedRect(x - w / 2 - 2, y - 15, w + 4, 34 - (on ? 3 : 0), 7); o.fillStyle(on ? C.gold : 0xcdbfa6, 1).fillRoundedRect(x - w / 2, y - 13, w, 26, 6);
          if (many === 1) this.auraT[9].setPosition(x, y).setVisible(true);
          else { o.fillStyle(C.dark, 1); if (many === 3 && i === 1) o.fillTriangle(x - 7, y - 4, x + 7, y - 4, x, y + 6); else { var e = i ? 1 : -1; o.fillTriangle(x + e * 6, y, x - e * 4, y - 7, x - e * 4, y + 7); } }
        }
        return;
      }
      x = at(side) + (hit ? 0 : 5); y = (many === 3 ? F.cy + 8 : F.cy + 6) + (hit ? 0 : 9);
      if (hit) { o.lineStyle(3, C.gold, 0.95).strokeCircle(x, y, 13 + 34 * Math.min(0.3, now - d.pressAt)); }
      o.fillStyle(C.dark, 1).fillRoundedRect(x - 8, y - 3, 17, 34, 8).fillRoundedRect(x - 14, y + 17, 38, 30, 11);
      o.fillStyle(C.cream, 1).fillRoundedRect(x - 5, y, 11, 30, 5).fillRoundedRect(x - 11, y + 20, 32, 24, 8);
      o.fillStyle(0xd9c4a0, 1).fillRect(x + 7, y + 21, 2, 9).fillRect(x + 14, y + 21, 2, 9);
    },

    // how big a hero can be drawn, so that a tall fire does not cover the title above it. k: at most. room: px up to there
    auraScale: function (h, n, k, room) { return h.look === 'crown' ? k * (Rise.rainbow(n) ? 0.84 : 1) : Math.min(k, room / (LC.MobaArt.height[LC.MobaMoves.mate(h) || h.kind] + Math.min(3, n) * (h.look === 'flame' ? 8 : 5))); },
    // your hero with an aura of n wins. since: seconds since it began to come
    auraHero: function (g, x, floor, k, n, G, time, since) { this.auraShow(this.auraP, this.hero(), g, x, floor, k, n, G, time, since); },
    // P: four pictures, two bolts, the hero and the crown. h: whose body, category and look
    auraShow: function (P, h, g, x, floor, k, n, G, time, since) {
      var kind = LC.MobaMoves.mate(h) || h.kind, A = LC.MobaArt, name = kind + '_stand0', bow = Rise.rainbow(n), own = bow ? A.rainbow(this) : 'moba', feet = bow ? A.rainbowFeet : A.anchor, aura = bow ? '' : 'aura_' + Rise.cat(h) + '_', calm = this.world.calm, tall = A.height[kind], body = 13 + Math.min(3, n) * 1.5, down = calm ? 1 : part01(since / 0.5), u, i, f;
      if (h.look !== 'crown') { if (bow) { g.save(); g.translateCanvas(x, floor); g.scaleCanvas(k, k); this.world.bowGround(g, 0, 0, 25, part01(since * 3), time); g.restore(); } this.auraOther(P, h, x, floor, k, n, time, since); return; }
      g.save(); g.translateCanvas(x, floor); g.scaleCanvas(k, k); this.world.crownShock(g, 0, 0, Math.min(3, n), G, part01(since * 3), calm ? 900 : time); g.restore();
      P[2].setFrame(name).setOrigin(0.5, A.anchor[name]).setPosition(x, floor).setScale(k).setVisible(true);
      for (i = 0; i < 2; i++) {
        u = calm ? 0.3 : (time / 760 + i * 0.5) % 1; f = aura + 'bolt' + (calm ? i : (Math.floor(time / 760 + i * 0.5) + i) % 3) + (bow ? '_' + (calm ? i * 4 : (Math.floor(time / 760 + i * 0.5) * 3 + i * 2) % 7) : '');
        P[i].setTexture(own, f).setOrigin(0.5, feet[f]).setFlipX(!i).setPosition(x + (i ? 1 : -1) * (body + 4) * k, floor - tall * 0.95 * k).setScale(k).setAlpha((u < 0.5 ? 1 : 1 - (u - 0.5) * 2) * part01(since * 3)).setVisible(true);
      }
      f = aura + 'crown' + (bow ? calm ? 0 : Math.floor(time / 120) % 7 : n);
      P[3].setTexture(own, f).setFlipX(false).setOrigin(0.5, feet[f]).setPosition(x + Rise.head(kind)[0] * k, floor - (Rise.head(kind)[1] + 1.5 + (1 - down) * (1 - down) * 26 - (calm ? 0 : Math.sin(time * 0.0034) * 0.8)) * k).setScale(k).setAlpha(part01(down * 3)).setVisible(true);
    },

    auraOther: function (P, h, x, floor, k, n, time, since) {   // the same, with one of the other looks
      var calm = this.world.calm, body = LC.MobaMoves.mate(h) || h.kind, Q = Rise.sheet(this, h.look, Rise.cat(h), n, body, time, calm), u = calm ? 1 : part01(since / 0.5), size = u * u * (3 - 2 * u), name = body + '_stand0';
      P[2].setFrame(name).setOrigin(0.5, LC.MobaArt.anchor[name]).setPosition(x, floor).setScale(k).setVisible(true); P[1].setVisible(false);
      [[P[0], 'back'], [P[3], 'front']].forEach(function (q) { q[0].setTexture(Q.key, q[1] + Q.f).setFlipX(false).setOrigin(0.5, Q.foot).setPosition(x, floor).setScale(k * (0.5 + 0.5 * size), k * size).setAlpha(part01(since * 4)).setVisible(true); });
    },

    // ------------------------------------------------------------------ after a win: what you have now
    wonBox: function () { return this.auraBox(this.trial && Rise.rainbow(this.trial.stage + 1) ? 580 : 480, WON); },   // the last win has a longer list
    drawWon: function (time) {
      var T = this.trial, last = Rise.rainbow(T.stage + 1), G = last ? R.rainbow : T.gift, g = this.trialG.clear(), o = this.trialO.clear(), L = this.trialC, t = this.trialT, a = this.auraT, b = this.wonBox(), x = b.x, y = b.y, since = T.t - T.t1, wins = T.stage + 1, F = { x: x + 20, y: y + 50, w: b.w - 40, h: 174 }, cx = F.x + (last ? 350 : 296), i, q, r, u = part01((since - 0.35) / 0.7), h = this.hero(), m = this.world.m, self = this, v;
      if (!this.auraP) this.buildAura();
      L.begin(); this.showTrial(true); [1, 3, 5].forEach(function (n) { t[n].setVisible(false); });
      this.frame(g, b, C.panel, G.color); this.frame(g, b, C.panel, G.color);
      L.disc(x + 30, y + 27, 11, C.dark, 1); L.disc(x + 30, y + 27, 9, G.color, 1); L.disc(x + 27, y + 24, 3, G.light, 0.9);
      if (last) this.bowDisc(L, x + 30, y + 27, 9);
      this.put(t[0], last ? 'The Rainbow aura!' : 'You rise stronger!').setPosition(x + 50, y + 26);
      g.fillStyle(C.dark, 0.75).fillRoundedRect(F.x, F.y, F.w, F.h, 10);
      this.auraHero(g, F.x + 92, F.y + F.h - 36, this.auraScale(h, wins, 3, 140), wins, G, time, since);
      if (last) {   // the last win: all six attributes, one after the other
        this.put(a[5], 'Every attribute grows', 0, G.css).setPosition(cx - a[5].width / 2, F.y + 24).setVisible(true);
        [12, 13].forEach(function (n, c) {
          var said = R.rainbow.list.slice(c * 3, c * 3 + 3).filter(function (s, i) { return self.world.calm || since > 0.3 + (c * 3 + i) * 0.14; });
          self.put(a[n], said.join('\n')).setOrigin(0, 0).setPosition(cx - 162 + c * 168, F.y + 44).setVisible(true);
        });
      } else {   // the number that grew: it counts up from what it was
        this.put(a[5], G.name, 0, G.css).setPosition(cx - a[5].width / 2, F.y + 28).setVisible(true);
        this.put(a[6], T.grow[0]).setPosition(cx - 62 - a[6].width, F.y + 70).setVisible(true);
        o.fillStyle(G.color, 1).fillRect(cx - 48, F.y + 67, 22, 6).fillTriangle(cx - 28, F.y + 59, cx - 28, F.y + 81, cx - 12, F.y + 70);
        this.put(a[10], Math.round(T.grow[0] + (T.grow[1] - T.grow[0]) * u), 0, G.css).setPosition(cx + 46, F.y + 69).setVisible(true);
        this.put(a[7], wins + (wins > 1 ? ' wins of ' : ' win of ') + R.most).setPosition(cx - a[7].width / 2, F.y + 147).setVisible(true);
      }
      for (i = 0; i < R.most; i++) {   // three in your colour, and the rainbow
        q = cx + (i - (R.most - 1) / 2) * 42; r = i === wins - 1 ? 13 + Math.round(6 * (1 - part01(since * 3))) : 13; v = F.y + (last ? 142 : 114);
        L.disc(q, v, r + 2, C.dark, 1); L.disc(q, v, r, i < wins ? T.gift.color : 0x3a2f42, 1); if (Rise.rainbow(i + 1)) this.bowDisc(L, q, v, r, last ? 1 : 0.4); else if (i < wins) L.disc(q - 4, v - 4, 4, T.gift.light, 0.85);
      }
      this.put(a[2], last ? 'You also keep ' + Rise.sum(T.kind, wins - 1) : Rise.sum(T.kind, wins) + ' and your ' + R.styles[h.look].gain).setPosition(x + b.w / 2 - a[2].width / 2, y + 244).setVisible(true);
      this.put(a[3], last ? 'Yours until the match ends!' : Rise.rainbow(wins + 1) ? 'One more win: the Rainbow aura!' : 'Yours all match. Win again for more!').setPosition(x + b.w / 2 - a[3].width / 2, y + 268).setVisible(true);
      this.put(t[2], h.hp > 0 ? '' : 'Back in ' + Math.max(0, Math.ceil(h.back - m.t))).setPosition(x + b.w / 2, y + 295);
      if (!this.world.calm && since < 1.1) for (i = 0; i < T.sparks.length; i++) { q = T.sparks[i]; o.fillStyle(last ? R.rainbow.colors[i % 7] : i % 3 ? G.color : G.light, 1 - since / 1.1).fillRect(F.x + 92 + Math.cos(q.a) * q.v * since - q.s / 2, F.y + 40 + Math.sin(q.a) * q.v * since * 0.8 + 40 * since * since - q.s / 2, q.s, q.s); }
      L.end();
    },

    // ------------------------------------------------------------------ in the box after a knockout, when no small game opens
    auraStrip: function (g, x, y, w) {
      var m = this.world.m, h = this.hero(), kind = Rise.cat(h), G = R.gifts[kind], n = h.rises, most = n >= R.most, full = !most && Rise.full(h), early = m.t < R.from, bar = most ? 1 : Math.min(1, h.spirit), im;
      g.lineStyle(2, C.inner, 0.9).lineBetween(x + 16, y, x + w - 16, y);
      var next = Rise.rainbow(n + (most ? 0 : 1)), css = next ? R.rainbow.css : G.css;   // you have the Rainbow aura, or it is the next one
      im = h.look === 'crown' && !next ? this.pic(x + 36, y + 22, 'aura_' + kind + '_crown' + (n + 1), 1.8) : this.pic(x + 36, y + 20, 'ic_aura_' + kind + '_' + h.look, 1.6); if (next) im.setTexture(LC.MobaArt.rainbow(this), 'ic_' + h.look); im.setOrigin(0.5, 0.5);
      this.label(x + 64, y + 20, most ? 'You have the Rainbow aura!' : next ? 'Get the Rainbow aura' : n ? 'Make your aura bigger' : 'Get your aura', 22, css);
      if (!most) this.label(x + w - 20, y + 20, early ? 'from ' + Math.floor(R.from / 60) + ':00' : Math.floor(bar * 100) + '%', 22, full ? GOLD : QUIET, { ox: 1 });
      g.fillStyle(0x4a3c4a, 1).fillRoundedRect(x + 20, y + 38, w - 40, 8, 4); if (most) R.rainbow.colors.forEach(function (c, i) { g.fillStyle(c, 1).fillRect(x + 20 + (w - 40) * i / 7, y + 38, (w - 40) / 7 + 0.5, 8); }); else if (bar > 0.02) g.fillStyle(G.color, 1).fillRoundedRect(x + 20, y + 38, (w - 40) * bar, 8, 4);
      this.label(x + 20, y + 62, most ? 'Every attribute is stronger' : full ? '1. Your bar is full. Well done!' : '1. Fight enemy heroes to fill it', 22, TXT);
      this.label(x + 20, y + 86, most ? 'until the match ends' : full ? '2. Next time: win a small game' : '2. Win a small game: ' + (next ? 'all grow' : Rise.sum(kind, 1, true)), 22, most ? QUIET : TXT);
    }
  });
  LC.MobaAura = { wide: WIDE, tall: TALL, strip: 104, settle: SETTLE, example: example, watch: watch };
})(window.LC);
