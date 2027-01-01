/* Lima Pendekar: after a match, the best player of each team, then all ten in order, before the table with everyone. Who that is comes from
 * ranking() in moba-sim.js, and is worked out on every screen from the same numbers. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, S = LC.Moba, TXT = '#fbecc8', QUIET = '#c9b48e', GOLD = '#ffd694', CARD = 420;
  var STAGE = [0x1c3f45, 0x4a2430], LIGHT = [0x2f6a6c, 0x7a3a40];   // behind the hero, in the team's own colour
  function many(n, one, more) { return n + ' ' + (n === 1 ? one : more); }
  function part(p) { return Math.round(p.share * 100) + '%'; }
  function thousands(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ','); }
  // what counts most, for everybody to see: [word, colour, how wide its place is, the number]
  var COUNTS = [['Knockouts', '#ffd166', 1.35, function (h) { return h.kos; }], ['Falls', '#ff9276', 0.75, function (h) { return h.falls; }], ['Helps', '#8fe3d4', 0.75, function (h) { return h.helps; }], ['Manik', '#ffd694', 1.05, function (h) { return thousands(h.earned || h.manik); }]];
  // the strongest reason, in words. h: the hero, p: the share of the team's work
  var WHY = {
    kos: function (h, p) { return part(p) + ' of the team\'s knockouts'; },
    helps: function (h, p) { return part(p) + ' of the team\'s helps'; },
    earned: function (h, p) { return 'Earned ' + part(p) + ' of the team\'s manik'; },
    dealt: function (h, p) { return part(p) + ' of the team\'s damage'; },
    taken: function (h, p) { return 'Took ' + part(p) + ' of the blows'; },
    mended: function (h) { return 'Healed ' + Math.round(h.mended) + ' health for the team'; },
    razed: function (h) { return 'Brought down ' + many(h.razed, 'tower', 'towers'); },
    held: function (h) { return 'Stopped enemies for ' + many(Math.round(h.held), 'second', 'seconds'); },
    camps: function (h) { return 'Cleared ' + many(h.camps, 'camp', 'camps'); },
    lasts: function (h) { return 'Finished ' + many(h.lasts, 'laskar', 'laskar'); }
  };

  var PAPER = [0xffd166, 0xff7f6b, 0x8fe3d4, 0xfff2d2, 0xb58cf0];   // what rains on the super MVP
  var PLACE = ['MVP', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'], MEDAL = [[0xffd166, '#3b2433'], [0xcfd8e3, '#2b2f3f'], [0xd99a62, '#3b2010'], [0x4a3d58, '#fbecc8']];   // gold, silver, bronze, and the others

  Object.assign(LC.MobaUIScene.prototype, {
    showMvp: function () {
      this.focus = 0; this.mvpAt = this.time.now; this.panel = this.drawMvp; this.drawMvp(); this.appear();
      LC.MobaSound.play('janji', 0.8, 0, false);
    },
    shorten: function (t, most) { var s = t.text; while (t.width > most && s.length > 1) { s = s.slice(0, -1); t.setText(s.trim() + '…'); } return t; },
    plate: function (g, x, y, w, h, place, word) {   // a place in the order: gold, silver, bronze, or plain
      var c = MEDAL[Math.min(3, place)];
      g.fillStyle(0x181425, 1).fillRoundedRect(x - w / 2 - 2, y - h / 2 - 2, w + 4, h + 4, 7); g.fillStyle(c[0], 1).fillRoundedRect(x - w / 2, y - h / 2, w, h, 5);
      this.label(x, y, word || PLACE[place], 22, c[1], { ox: 0.5 });
    },
    // all ten in order: the super MVP on a stage, the other nine beside it
    toRanking: function () { this.focus = 0; this.rankAt = this.time.now; this.panel = this.drawRanking; this.drawRanking(); this.appear(); LC.MobaSound.play('janji', 0.8, 0, false); },
    drawRanking: function () {
      var self = this, m = this.world.m, s = this.safe, all = S.ranking(m).all, me = this.hero(), chief = this.world.chief, focus = this.focus, rows = all.length - 1;
      var w = Math.min(980, this.W - s.l - s.r - 24), rh = 44, body = Math.max(396, rows * rh), h = 76 + body + 12, x = Math.round((this.W + s.l - s.r - w) / 2), y = Math.round(s.t + Math.max(6, (this.H - s.t - s.b - h - 72) / 2)), top = y + 76, cw = Math.round(w * 0.33);
      this.clearScreen(); this.focus = focus;
      var g = LC.MobaArt.quick(this.add.graphics()); this.screen.add(g);
      g.fillStyle(0x0f0b16, 0.74).fillRect(0, 0, this.W, this.H); this.frame(g, { x: x, y: y, w: w, h: h }, 0x211a2c, 0xffd694);
      function isMe(q) { return !chief && me && q.id === me.id; }
      var at = all.findIndex(isMe);
      this.label(x + 22, y + 38, 'Best of the match', 34, '#ffd166');
      if (at >= 0) this.label(x + w - 22, y + 38, at ? 'You came ' + PLACE[at] + ' of ' + all.length : 'You are the super MVP!', 26, TXT, { ox: 1 });
      // the first
      var q = all[0], o = S.find(m, q.id), X = x + 14, mid = X + cw / 2, floor = top + 206;
      g.fillStyle(0x2c2338, 1).fillRoundedRect(X, top, cw, body, 10); g.fillStyle(STAGE[o.team], 1).fillRoundedRect(X, top, cw, 236, 10);
      var rays = LC.MobaArt.quick(this.add.graphics()); this.screen.add(rays);
      var st = LC.MobaArt.quick(this.add.graphics()); this.screen.add(st);
      st.fillStyle(0x6d5a5e, 1).fillEllipse(mid, floor + 6, 176, 36); st.fillStyle(0x93808a, 1).fillEllipse(mid, floor, 176, 34); st.lineStyle(2, 0xffd694, 0.8).strokeEllipse(mid, floor, 150, 25);
      var spr = this.pic(mid, floor + 4, o.kind + '_stand0', 4); spr.setOrigin(0.5, LC.MobaArt.anchor[o.kind + '_stand0']);
      var r = LC.MobaArt.quick(this.add.graphics()); this.screen.add(r); this.plate(r, mid, top + 240, 150, 32, 0, 'SUPER MVP');
      this.label(mid, top + 276, o.name, 30, isMe(q) ? '#ffd166' : '#fff2d2', { ox: 0.5 });
      var tn = this.label(mid + 12, top + 302, D.teams[o.team].name, 22, D.teams[o.team].css, { ox: 0.5 }); this.mark(r, o.team, mid - tn.width / 2 - 4, top + 302, 8);
      this.label(mid, top + 331, o.kos + ' / ' + o.falls + ' / ' + o.helps, 28, TXT, { ox: 0.5 });
      if (q.why.length) this.label(mid, top + 368, WHY[q.why[0].what](o, q.why[0]), 22, QUIET, { ox: 0.5, wrap: cw - 20 }).setAlign('center');
      // the others
      var L = X + cw + 12, lw = x + w - 14 - L;
      all.slice(1).forEach(function (q, i) {
        var o = S.find(m, q.id), ry = top + i * rh, cy = ry + (rh - 4) / 2, mine = isMe(q);
        g.fillStyle(mine ? 0x5a4432 : 0x2c2338, 1).fillRoundedRect(L, ry, lw, rh - 4, 8); if (mine) g.lineStyle(2, 0xffd694, 1).strokeRoundedRect(L + 1, ry + 1, lw - 2, rh - 6, 8);
        self.plate(g, L + 56, cy, 96, 26, i + 1, PLACE[i + 1] + ' MVP');
        self.pic(L + 130, cy, o.kind + '_face', 1.5); self.mark(g, o.team, L + 164, cy, 8);
        self.shorten(self.label(L + 182, cy, o.name, 24, mine ? '#ffd166' : TXT), lw * 0.745 - 182 - 56);
        self.label(L + lw * 0.745, cy, o.kos + ' / ' + o.falls + ' / ' + o.helps, 22, TXT, { ox: 0.5 }); self.label(L + lw - 12, cy, thousands(o.earned || o.manik), 22, '#ffd166', { ox: 1 });
      });
      this.button(g, this.W / 2 - 140, y + h + 10, 280, 54, 'Next', function () { self.toTable(); }, { main: 1, size: 28, next: 1 });
      this.panelKeys = function (c) { if (c === 'Escape') { self.toTable(); return true; } return false; };
      var paper = LC.MobaArt.quick(this.add.graphics()); this.screen.add(paper);
      var v = { spr: spr, rays: rays, paper: paper, kind: o.kind, x: mid, y: top + 118, w: cw / 2, t: o.team, up: 118, floor: floor + 4 };
      this.screenTick = function (time) { self.moveMvp(v, (time - self.rankAt) / 1000); self.party(v, (time - self.rankAt) / 1000); };
      this.screenTick(this.time.now);
      this.drawFocus();
    },
    drawMvp: function () {
      var self = this, W = this.W, m = this.world.m, s = this.safe, best = S.mvp(m), won = m.winner === this.world.side, focus = this.focus, me = this.hero(), mine = best[me.team].id === me.id;
      var gap = 20, cw = Math.min(430, (W - s.l - s.r - 24 - gap) / 2), all = 100 + CARD + 16 + 60, top = Math.round(s.t + Math.max(8, (this.H - s.t - s.b - all) / 2)), y = top + 100, views = [];
      this.clearScreen(); this.focus = focus;
      var g = LC.MobaArt.quick(this.add.graphics()); this.screen.add(g);
      g.fillStyle(0x0f0b16, 0.74).fillRect(0, 0, W, this.H);
      this.label(W / 2, top + 30, won ? 'Victory' : 'Defeat', 46, won ? '#ffd166' : '#ff9276', { ox: 0.5, stroke: 5 });
      this.label(W / 2, top + 72, mine ? this.mvpNews ? this.mvpSay() : 'You are the best of your team!' : 'The best player of each team', 26, mine ? '#ffd166' : TXT, { ox: 0.5, stroke: 4 });
      [0, 1].forEach(function (t) {
        var x = Math.round(W / 2 + (t ? gap / 2 : -gap / 2 - cw)), mid = x + cw / 2, h = S.find(m, best[t].id), H = S.spec(h), first = m.winner === t, floor = y + 216;
        self.frame(g, { x: x, y: y, w: cw, h: CARD }, 0x211a2c, first ? 0xffd694 : 0xa47a62);
        if (first) g.lineStyle(2, 0xffd694, 0.5).strokeRoundedRect(x - 3, y - 3, cw + 6, CARD + 6, 14);
        self.mark(g, t, x + 28, y + 25, 9); self.label(x + 46, y + 25, D.teams[t].name, 24, D.teams[t].css);
        if (m.winner >= 0) self.label(x + cw - 18, y + 25, first ? 'Winners' : 'Runners-up', 22, first ? GOLD : QUIET, { ox: 1 });
        // the stage: light turning slowly behind the hero, and a round of stone to stand on
        g.fillStyle(STAGE[t], 1).fillRoundedRect(x + 12, y + 46, cw - 24, 204, 10);
        var rays = LC.MobaArt.quick(self.add.graphics()); self.screen.add(rays);
        var o = LC.MobaArt.quick(self.add.graphics()); self.screen.add(o);
        o.fillStyle(0x181425, 0.35).fillEllipse(mid, floor + 12, 196, 40); o.fillStyle(0x6d5a5e, 1).fillEllipse(mid, floor + 6, 176, 36); o.fillStyle(0x93808a, 1).fillEllipse(mid, floor, 176, 34); o.lineStyle(2, 0xffd694, 0.8).strokeEllipse(mid, floor, 150, 25); o.fillStyle(0x181425, 0.32).fillEllipse(mid, floor + 1, 92, 16);
        var spr = self.pic(mid, floor + 4, h.kind + '_stand0', 4); spr.setOrigin(0.5, LC.MobaArt.anchor[h.kind + '_stand0']).setFlipX(t === 1);
        // the ribbon, over the front of the stone
        var r = LC.MobaArt.quick(self.add.graphics()), ry = y + 226; self.screen.add(r);
        [-1, 1].forEach(function (d) { r.fillStyle(0xb9812f, 1).fillTriangle(mid + d * 62, ry + 7, mid + d * 104, ry + 7, mid + d * 62, ry + 43).fillTriangle(mid + d * 104, ry + 43, mid + d * 62, ry + 43, mid + d * 62, ry + 7).fillTriangle(mid + d * 62, ry + 7, mid + d * 104, ry + 7, mid + d * 90, ry + 25).fillTriangle(mid + d * 62, ry + 43, mid + d * 104, ry + 43, mid + d * 90, ry + 25); });
        r.fillStyle(0x181425, 0.4).fillRoundedRect(mid - 74, ry + 3, 148, 40, 8); r.fillStyle(0xffd166, 1).fillRoundedRect(mid - 74, ry, 148, 40, 8); r.lineStyle(2, 0xfff2d2, 0.9).strokeRoundedRect(mid - 71, ry + 3, 142, 34, 6);
        self.label(mid, ry + 20, 'MVP', 34, '#3b2433', { ox: 0.5 });
        var medal = h.id === me.id ? self.mvpNews : self.friendMedal(h); if (medal) self.mvpBadges(mid, y + 46, cw / 2 - 12, medal);   // moba-ui-badges.js
        // who, and why
        self.label(mid, y + 288, h.name, 30, h.id === me.id ? '#ffd166' : '#fff2d2', { ox: 0.5 });
        self.label(mid, y + 314, H.short + ', level ' + h.level, 22, QUIET, { ox: 0.5 });
        g.fillStyle(0x2c2338, 1).fillRoundedRect(x + 12, y + 330, cw - 24, 52, 8);
        COUNTS.reduce(function (at, q) { var w = (cw - 24) * q[2] / 3.9; self.label(at + w / 2, y + 344, String(q[3](h)), 26, q[1], { ox: 0.5 }); self.label(at + w / 2, y + 368, q[0], 22, QUIET, { ox: 0.5 }); return at + w; }, x + 12);
        if (best[t].why.length) self.label(mid, y + 400, WHY[best[t].why[0].what](h, best[t].why[0]), 24, TXT, { ox: 0.5 });
        views.push({ spr: spr, rays: rays, kind: h.kind, x: mid, y: y + 148, w: cw / 2 - 12, t: t });
      });
      this.button(g, W / 2 - 60, y + CARD + 16, 280, 58, 'Next', function () { self.toRanking(); }, { main: 1, size: 28, next: 1 });
      this.button(g, W / 2 - 220, y + CARD + 16, 150, 58, 'My badges', function () { self.openBadges(); }, { size: 22, badges: 1 });
      if (this.reelList()) this.button(g, W / 2 + 230, y + CARD + 16, 150, 58, 'Replay', function () { self.openReel(); }, { size: 22, reel: 1 });   // moba-ui-replay.js
      this.panelKeys = function (c) { if (c === 'Escape') { self.toRanking(); return true; } return false; };
      this.screenTick = function (time) { views.forEach(function (v) { self.moveMvp(v, (time - self.mvpAt) / 1000 - v.t * 0.35); }); };
      this.screenTick(this.time.now);
      this.drawFocus();
    },
    // the super MVP celebrates: two jumps for joy, a turn in the air, the great skill, and both arms up, while paper rains down
    party: function (v, t) {
      var g = v.paper.clear(), M = LC.MobaMoves, s = v.spr, i;
      if (!s.active || this.world.calm) return;
      var q = Math.max(0, t) % 4.2, hop = q < 2.1 ? Math.floor(q / 0.7) : -1, k = hop < 0 ? 0 : (q - hop * 0.7) / 0.7, air = Math.max(0, Math.min(1, (k - 0.16) / 0.68)), up = hop < 0 ? 0 : Math.sin(air * Math.PI) * (hop === 2 ? 34 : 24), low = hop >= 0 && !up ? 1 : 0;
      s.setPosition(v.x, v.floor - up).setScale(4 * (low ? 1.07 : 1 - up * 0.001), 4 * (low ? 0.92 : 1 + up * 0.0015));
      s.setFlipX(hop === 2 && air > 0.25 && air < 0.75);
      var glad = v.kind + '_cheer0'; if (!s.texture.has(glad)) glad = M.frame(v.kind, 'stand', 0);   // no hands to throw up
      if (hop >= 0) s.setFrame(up > 3 ? glad : M.frame(v.kind, 'stand', 0));
      else if (q < 3) s.setFrame(M.frame(v.kind, 'ult', q - 2.1));
      else s.setFrame(Math.floor((q - 3) / 0.2) % 2 ? M.frame(v.kind, 'stand', 0) : glad);
      var half = (v.w - 2) / s.scaleX; s.setCrop(s.width / 2 - half, 0, half * 2, s.height);   // a long thrust ends where the stage does
      var left = v.x - v.w, top = v.y - v.up, wide = v.w * 2, high = v.up * 2;
      for (i = 0; i < 3; i++) {   // fireworks behind the paper
        var b = (t * 0.55 + i / 3) % 1, n = Math.floor(t * 0.55 + i / 3) + i * 5, fx = left + 50 + (n * 71 % 97) / 97 * (wide - 100), fy = top + 42 + (n * 37 % 41), far = 34 * (1 - Math.pow(1 - b, 3));
        if (b < 0.7) for (var a = 0; a < 10; a++) g.fillStyle(PAPER[(n + i) % PAPER.length], 1 - b / 0.7).fillRect(fx + Math.cos(a * 0.628) * far - 2, fy + Math.sin(a * 0.628) * far + b * b * 14 - 2, 4, 4);
      }
      for (i = 0; i < 34; i++) {
        var p = (t * (0.2 + i % 5 * 0.03) + i * 0.381) % 1, w = 2 + 5 * Math.abs(Math.sin(t * 5 + i)), x = left + 8 + (i * 61 % 103) / 103 * (wide - 22) + Math.sin(t * 2 + i * 1.7) * 5;
        g.fillStyle(PAPER[i % PAPER.length], p > 0.88 ? (1 - p) / 0.12 : 0.95).fillRect(Math.max(left + 2, Math.min(left + wide - 9, x)), top + p * (high - 10), w, 6);
      }
    },
    // the light behind, and the hero: stands, then shows what it can do
    moveMvp: function (v, t) {
      var g = v.rays.clear(), calm = this.world.calm, turn = calm ? 0.2 : t * 0.16, i, a, b, c = LIGHT[v.t], up = v.up || 102, top = v.y - up, left = v.x - v.w, far = Math.hypot(v.w, up), box = v.w;
      function edge(q) {   // where a line from the middle leaves the stage
        var x = Math.cos(q), y = Math.sin(q), k = Math.min(box / Math.max(1e-6, Math.abs(x)), up / Math.max(1e-6, Math.abs(y)));
        return [v.x + x * k, v.y + y * k];
      }
      g.fillStyle(c, 0.75);
      for (i = 0; i < 9; i++) { a = edge(turn + i * 0.698); b = edge(turn + i * 0.698 + 0.3); g.fillTriangle(v.x, v.y, a[0], a[1], b[0], b[1]); }
      g.fillStyle(0xffe9b8, 0.16).fillCircle(v.x, v.y + 10, 92).fillCircle(v.x, v.y + 10, 66);
      if (!calm) for (i = 0; i < 9; i++) {   // sparks that rise
        var k = (t * 0.22 + i * 0.37) % 1, x = left + 16 + (i * 97 % 89) / 89 * (box * 2 - 32), size = 3 * Math.sin(k * Math.PI);
        if (k > 0 && size > 0.4) g.fillStyle(0xffd694, 0.75 * Math.sin(k * Math.PI)).fillRect(x - size / 2, top + 190 - k * 172, size, size);
      }
      if (far && v.spr.active) {
        var M = LC.MobaMoves, own = M.own(v.kind), q = Math.max(0, t) % (own ? 4.4 : 3.4), n = Math.floor((q - 1.7) / 0.62);
        if (own) v.spr.setFrame(n >= 0 && n < 3 ? M.frame(v.kind, 'attack', (q - 1.7) % 0.62, { turn: n, big: n === 2 }) : M.frame(v.kind, 'stand', t));   // your own hero: three blows with the weapon
        else v.spr.setFrame(LC.MobaMoves.frame(v.kind, q > 1.7 && q < 2.4 ? 'ult' : 'stand', q > 1.7 && q < 2.4 ? q - 1.7 : t));
      }
    }
  });
  // the screens after a match are written in a plain font, whichever one the game is set to
  var P = LC.MobaUIScene.prototype;
  ['drawMvp', 'drawRanking', 'drawResult'].forEach(function (k) {
    var draw = P[k]; P[k] = function () { this.plain = true; try { draw.call(this); } finally { this.plain = false; } };
  });
})(window.LC);
