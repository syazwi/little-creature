/* Lima Pendekar: the words and buttons of the replay. After the Tiang Seri has fallen it opens by itself, before the MVP
 * page: a dark band above with what is shown, one below with the time that is left and Next and Skip all. The button
 * Replay on the MVP page and under the table shows it again. The pictures are in scenes/MobaReplay.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, TXT = '#fbecc8', QUIET = '#c9b48e', GOLD = '#ffd694', BAND = 74, WIPE = 0.42, CALM = 0.9;   // CALM: seconds at the beginning in which a press does nothing, for whoever is still tapping from the fight
  var RUN = { two: 2, three: 3, four: 4, five: 5 };
  function part01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  Object.assign(LC.MobaUIScene.prototype, {
    // what there is to show. Alone or as the host it is there at once. A friend gets it from the host, a moment after the end
    reelList: function () { var c = this.world.clips || this.room && this.room.clips; return c && c.length ? c : null; },
    // true when a replay has begun, or is about to. self: it opens by itself, once after each match
    openReel: function (self) {
      var list = this.reelList(), me = this, r = this.room;
      if (self && this.reelSeen) return false;
      if (!list) {
        if (!self || !r || r.hosting || !r.reelComing || (this.reelWait = (this.reelWait || 0) + 1) > 16) return false;
        this.time.delayedCall(250, function () { me.openResult(); });   // on its way: four seconds at most
        return true;
      }
      this.reelSeen = true; this.reelAge = self ? 0 : 9; this.lock = 0; this.reelBack = this.panel === this.drawResult ? this.drawResult : null;
      this.hideSay(); this.says = []; this.closePanel(); this.panelKeys = null; this.focus = 0; this.panel = this.drawReel;
      this.world.playReel(list, function () { me.reelDone(); });
      this.showMatchParts();
      return true;
    },
    reelDone: function () {
      this.numbers.forEach(function (n) { n.life = 0; n.t.setVisible(false); }); this.bars.clear();
      if (this.roomWaits()) { this.backToRoom(); return; }
      this.showMatchParts(); if (this.reelBack) this.toTable(); else this.showMvp();
    },
    roomWaits: function () { var r = this.room; return !!r && !r.hosting && r.phase === 'open' && !this.roomGone; },   // the host has opened the room again
    skipReel: function () { if (this.reelAge > CALM) this.world.endReel(); },
    nextReel: function () { if (this.reelAge > CALM) this.world.nextClip(); },
    clipBegins: function (clip) {
      this.wipe = 0; this.focus = 0; this.drawReel();
      LC.MobaSound.play(clip.kind === 'last' ? 'rumble' : clip.kind === 'first' ? 'janji' : 'rebah', 0.9, 0, false, RUN[clip.kind] || 0);
    },
    pieceBegins: function () { this.wipe = 0.12; },   // the next knockout of the same run: a shorter one
    clipWords: function (clip) {   // [title, its colour, the line under it]
      var m = this.world.replay.real.m, by = m.heroes[clip.by - 1], who = clip.kos[0] && m.heroes[clip.kos[0].who - 1], n = RUN[clip.kind], R = LC.MobaRun.names[n], my = this.world.replay.real.me + 1, line;
      if (clip.kind === 'last') return ['The last ' + LC.MobaReplay.LAST + ' seconds', GOLD, 'The Tiang Seri of ' + D.teams[1 - m.winner].name + ' falls'];
      if (clip.kind === 'first') return ['First knockout', GOLD, by && who ? (by.id === my ? 'You beat ' : by.name + ' beats ') + (who.id === my ? 'you' : who.name) : ''];
      line = R[1].charAt(0).toLowerCase() + R[1].slice(1);
      return [R[0], R[3], (by && by.id === my ? 'Your ' : by ? by.name + ': ' : '') + line + (clip.first ? ', and the first of the match' : '')];
    },
    drawReel: function () {
      var self = this, W = this.world, R = W.replay, s = this.safe, focus = this.focus, words, b, y, w1 = 150, room = this.roomWaits(), w2 = room ? 190 : 160, right = this.W - s.r - 16, clip;
      if (!R || !R.clip) return;
      clip = R.clip; words = this.clipWords(clip); y = this.H - BAND - s.b;
      this.clearScreen(); this.focus = Math.max(0, focus);
      b = LC.MobaArt.quick(this.add.graphics()); this.screen.add(b);
      b.fillStyle(0x0f0b16, 0.92).fillRect(0, 0, this.W, BAND + s.t).fillRect(0, y, this.W, BAND + s.b);
      b.fillStyle(0xffd694, 0.8).fillRect(0, BAND + s.t, this.W, 2).fillRect(0, y - 2, this.W, 2);
      // the red light of a camera
      b.fillStyle(0x3a2f42, 1).fillRoundedRect(s.l + 16, s.t + 18, 128, 38, 12);
      this.reelDot = LC.MobaArt.quick(this.add.graphics()); this.screen.add(this.reelDot);
      this.label(s.l + 48, s.t + 37, 'Replay', 24, TXT);
      this.label(this.W / 2, s.t + 25, words[0], 34, words[1], { ox: 0.5 }); this.label(this.W / 2, s.t + 55, words[2], 22, TXT, { ox: 0.5 });
      if (R.clips.length > 1) this.label(right, s.t + 37, (R.i + 1) + ' of ' + R.clips.length, 24, QUIET, { ox: 1 });
      var more = R.i + 1 < R.clips.length, x = right - (more ? w1 + w2 + 10 : w2);
      if (more) this.button(b, x, y + 9, w1, 56, 'Next', function () { self.nextReel(); }, { main: 1, size: 26, next: 1 });
      this.button(b, right - w2, y + 9, w2, 56, room ? 'To the room' : more ? 'Skip all' : 'Skip', function () { self.skipReel(); }, { main: more ? 0 : 1, size: 26, skip: 1 });
      this.reelLine = { x: s.l + 24, y: y + 37, w: x - s.l - 24 - 28 };
      this.reelG = LC.MobaArt.quick(this.add.graphics()); this.screen.add(this.reelG); this.screen.sendToBack(this.reelG);   // under the bands: the cloth that opens
      this.reelP = LC.MobaArt.quick(this.add.graphics()); this.screen.add(this.reelP);
      this.panelKeys = function (c) { if (c === 'Escape') { self.skipReel(); return true; } return false; };
      this.drawFocus();
    },
    tickReel: function (dt, time) {   // instead of everything else that a match has on screen
      var W = this.world, R = W.replay, L = this.reelLine, g = this.reelP, at, i, k, n, x, calm = W.calm, self = this;
      this.reelAge += dt; this.cursor();
      if (R.clip.kind !== 'last' || !R.reel.done) { this.drawBars(W.m); this.drawNumbers(dt); }
      else if (!R.bare) { R.bare = true; this.showMatchParts(); }   // nothing stands before the tower while it falls
      if (!g || !g.active) return;
      at = W.reelAt(); g.clear();
      g.fillStyle(0x3a2f42, 1).fillRoundedRect(L.x, L.y - 5, L.w, 10, 5); if (at > 0.01) g.fillStyle(0xffd166, 1).fillRoundedRect(L.x, L.y - 5, Math.max(10, L.w * at), 10, 5);
      R.clip.kos.forEach(function (q) {   // a diamond for each knockout
        for (n = i = 0; i < R.clip.segs.length; i++) { k = R.clip.segs[i]; if (q.n <= k.to) { n += Math.max(0, q.n - k.from); break; } n += k.to - k.from; }
        x = L.x + L.w * n / R.full; k = 9; g.fillStyle(0x181425, 1).fillTriangle(x - k - 2, L.y, x, L.y - k - 2, x + k + 2, L.y).fillTriangle(x - k - 2, L.y, x, L.y + k + 2, x + k + 2, L.y);
        g.fillStyle(at * R.full >= n ? 0xfff2d2 : 0xa47a62, 1).fillTriangle(x - k, L.y, x, L.y - k, x + k, L.y).fillTriangle(x - k, L.y, x, L.y + k, x + k, L.y);
      });
      this.reelDot.clear().fillStyle(0xe4483f, calm || time % 1100 < 640 ? 1 : 0.3).fillCircle(this.safe.l + 32, this.safe.t + 37, 7);
      // a cloth in the two colours is drawn aside when a clip begins
      this.wipe += dt; k = part01(this.wipe / WIPE); g = this.reelG.clear();
      if (k >= 1 || calm) return;
      k = k * k * (3 - 2 * k);
      [[D.teams[0].color, 0.26], [0x181425, 0.17], [D.teams[1].color, 0.13], [0x0f0b16, 0]].forEach(function (q) {
        var from = (k * 1.3 - q[1]) * (self.W + 240) - 120, h = self.H;
        if (from < self.W + 130) g.fillStyle(q[0], 1).fillPoints([{ x: from + 110, y: 0 }, { x: self.W + 140, y: 0 }, { x: self.W + 140, y: h }, { x: from - 110, y: h }], true);
      });
    }
  });
})(window.LC);
