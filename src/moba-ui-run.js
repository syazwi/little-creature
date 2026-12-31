/* Lima Pendekar: a run of knockouts. Two or more by the same hero, each soon after the last (D.ko.again), are called out:
 * Rebah Dua, Rebah Tiga, Rebah Empat and Sapu Gelanggang. A ribbon under the score shows who did it, and a face for everyone
 * who fell, in step with the drum, and your own says how much more manik it paid. Where a box is in the way it is one line in the news box instead.
 * The rule is in moba-sim.js (fall), what Sang Murai says in moba-murai.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData;
  var C = { panel: 0x211a2c, dark: 0x181425, row: 0x3a2f42, inner: 0x6b4c5a, gold: 0xffd166 };
  // [the name, the English under it, the same in short, its colour as text, for drawing, seconds on screen]
  var RUNS = { 2: ['Rebah Dua!', 'Double knockout', 'Double knockout', '#ffd694', 0xffd694, 2.4], 3: ['Rebah Tiga!', 'Triple knockout', 'Triple knockout', '#ffc04a', 0xffc04a, 2.7],
    4: ['Rebah Empat!', 'Quadruple knockout', 'Four at once', '#ff9f4a', 0xff9f4a, 3], 5: ['Sapu Gelanggang!', 'Clean sweep, five knockouts', 'Clean sweep', '#ffe27a', 0xffe27a, 3.8] };
  var FOE = ['#ff9276', 0xff9276], BEAT = 0.115, HIGH = 64, SLOT = 28, OUT = 0.25;   // BEAT: the drum of `rebah` in moba-sound.js
  function part01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  Object.assign(LC.MobaUIScene.prototype, {
    buildRun: function () {
      var self = this, A = LC.MobaArt;
      this.run = null;
      this.runRays = A.quick(this.add.graphics()).setDepth(50.8); this.runBox = this.add.container(0, 0).setDepth(52.5).setVisible(false);
      this.runG = A.quick(this.add.graphics()); this.runFace = this.add.image(0, 0, 'moba', 'badang_face').setScale(2);
      this.runT = [['', 32, 5], ['', 22, 0]].map(function (v) { return self.text(0, 0, v[0], v[1], '#fbecc8', { stroke: v[2] }); });
      this.runFell = [0, 1, 2, 3, 4].map(function () { return self.add.image(0, 0, 'moba', 'badang_face'); });
      this.runTop = A.quick(this.add.graphics());
      this.runBox.add([this.runG, this.runFace].concat(this.runT, this.runFell, this.runTop));
    },
    runCrowded: function () { return !!(this.dead || this.trial || this.panel || this.shopOn || this.boardOn || this.world.finale || this.hint && !this.box.hint.low); },   // something stands there already
    // e: a knockout with a run. Returns false when it is not worth a call of its own right now
    openRun: function (e, by) {
      var n = Math.min(5, e.run.length), was = this.run, me = this.hero(), mine = by.id === me.id, m = this.world.m, R = RUNS[n];
      if (was && was.by !== by && !mine && (was.mine || was.n > n)) return false;
      this.says = this.says.filter(function (q) { return q.by !== by.id; });   // his knockouts one by one are old news
      if (this.saying) { if (this.saying.by !== by.id && this.saying.left > 0.4) this.says.unshift(this.saying); this.hideSay(); }
      this.closeRun();
      if (this.runCrowded()) { this.says.unshift({ text: R[0] + ' ' + R[2] + (mine && e.bonus ? ', +' + e.bonus : ''), faces: [by, m.heroes[e.run[e.run.length - 1] - 1]], tone: by.team, by: by.id }); return true; }
      this.run = { n: n, by: by, mine: mine, pay: mine && e.bonus || 0, ours: by.team === me.team, who: e.run.slice(-5).map(function (id) { return m.heroes[id - 1]; }), t: 0, last: R[5] };
      this.placeRun();
      return true;
    },
    closeRun: function () { if (!this.run) return; this.run = null; this.runBox.setVisible(false); this.runRays.clear(); },
    placeRun: function () {   // everything that stays the same while it is up
      var r = this.run, R = RUNS[r.n], T = this.runT, B = this.box, name = r.mine ? r.pay ? (r.n > 4 ? R[2] : R[1]) + '! +' + r.pay + ' manik' : R[1] + '!' : r.by.name + ': ' + R[1].charAt(0).toLowerCase() + R[1].slice(1), slots = 5 * SLOT + 4 * 5, face = 68, w, self = this, L, E, all;
      this.put(T[0], R[0], 32, r.ours ? R[3] : FOE[0]); this.put(T[1], name);
      // between the boxes under your map and those at the right, when they reach down here. In the middle where there is room
      L = (B.quick.y < B.say.y + HIGH ? B.quick.x + B.quick.w : this.safe.l) + 8; E = (B.record.y + B.record.h > B.say.y ? B.record.x : this.W - this.safe.r) - 8; all = E - L;
      w = Math.max(T[0].width, T[1].width); r.slots = face + w + 32 + slots <= all;
      if (r.slots) w += 16 + slots; else if (face + w + 16 > all) { this.put(T[1], R[2] + '!' + (r.pay ? ' +' + r.pay : '')); T[0].setFontSize(28); w = Math.max(T[0].width, T[1].width); }
      r.w = face + w + 16; r.x = -r.w / 2; r.W = this.W; r.cx = Math.round(Math.max(L + r.w / 2, Math.min(E - r.w / 2, this.W / 2))); this.runAt = { x: r.cx + r.x, y: B.say.y - 3, w: r.w, h: HIGH };
      T[0].setPosition(r.x + face - 2, -12); T[1].setPosition(r.x + face, 12);
      this.runFace.setFrame(r.by.kind + '_face').setPosition(r.x + 35, 0);
      this.runFell.forEach(function (im, i) { var h = r.who[i]; im.setVisible(false); if (h) im.setFrame(h.kind + '_face').setPosition(self.runSlot(i), 0); });
      this.runBox.setPosition(r.cx, this.runAt.y + HIGH / 2);
    },
    runSlot: function (i) { var r = this.run; return r.x + r.w - 14 - SLOT / 2 - (4 - i) * (SLOT + 5); },
    // true while the ribbon has the place of the news box
    tickRun: function (dt) {
      var r = this.run, k, up, calm = this.world.calm;
      if (!r) return false;
      r.t += dt;
      if (r.t >= r.last || this.runCrowded()) { this.closeRun(); return false; }
      if (r.W !== this.W) this.placeRun();
      k = part01(r.t / 0.16); up = part01((r.last - r.t) / OUT);
      this.runBox.setVisible(true).setAlpha(Math.min(part01(k * 2), up)).setScale(calm ? 1 : k < 1 ? 1.5 - 0.5 * k * (2 - k) : 1 + 0.05 * Math.max(0, 1 - (r.t - 0.16) * 7)).setY(this.runAt.y + HIGH / 2 - (calm ? 0 : (1 - up) * 14));
      this.drawRun(calm, up);
      return true;
    },
    drawRun: function (calm, up) {
      var r = this.run, g = this.runG.clear(), o = this.runTop.clear(), x = r.x, w = r.w, h = HIGH, y = -h / 2, tier = r.ours ? RUNS[r.n][4] : FOE[1], team = D.teams[r.by.team].color, i, q, sx, at, n = r.who.length, beat;
      g.fillStyle(C.dark, 0.55).fillRoundedRect(x + 2, y + 5, w, h, 12); g.fillStyle(C.panel, 0.95).fillRoundedRect(x, y, w, h, 12);
      g.fillStyle(team, 0.2).fillRoundedRect(x + 2, y + 2, w - 4, h - 4, 11);
      // the edges of a woven cloth: a line of diamonds above and below
      for (i = 0, q = Math.floor((w - 32) / 14), sx = x + w / 2 - (q - 1) * 7; i < q; i++) [y + 6, y + h - 6].forEach(function (v) { at = sx + i * 14; g.fillStyle(tier, i % 2 ? 0.4 : 0.9).fillTriangle(at - 3.5, v, at, v - 2.5, at + 3.5, v).fillTriangle(at - 3.5, v, at, v + 2.5, at + 3.5, v); });
      g.lineStyle(3, team, 1).strokeRoundedRect(x + 1.5, y + 1.5, w - 3, h - 3, 11);
      g.fillStyle(C.dark, 1).fillRoundedRect(x + 10, -25, 50, 50, 9); g.fillStyle(team, 0.45).fillRoundedRect(x + 12, -23, 46, 46, 7); g.lineStyle(2, tier, 1).strokeRoundedRect(x + 11, -24, 48, 48, 8);
      for (i = 0; i < 5; i++) {   // everyone who fell, on the beat of the drum
        beat = r.t - 0.02 - i * BEAT; q = calm ? 1 : part01(beat / 0.1);
        this.runFell[i].setVisible(r.slots && i < n && beat >= 0).setScale(1.7 - 0.7 * q);
        if (!r.slots) continue;
        sx = this.runSlot(i); g.fillStyle(C.dark, 1).fillRoundedRect(sx - SLOT / 2, -SLOT / 2, SLOT, SLOT, 6); g.fillStyle(i < n ? D.teams[1 - r.by.team].color : C.row, i < n ? 0.5 : 0.6).fillRoundedRect(sx - SLOT / 2 + 2, 2 - SLOT / 2, SLOT - 4, SLOT - 4, 5);
        if (i < n && beat >= 0) {
          g.lineStyle(2, tier, 1).strokeRoundedRect(sx - SLOT / 2 + 1, 1 - SLOT / 2, SLOT - 2, SLOT - 2, 5);
          if (beat < 0.22 && !calm) o.fillStyle(0xffffff, 0.8 * (1 - beat / 0.22)).fillRoundedRect(sx - SLOT / 2, -SLOT / 2, SLOT, SLOT, 6);
        }
      }
      // light that runs over the cloth once, after the drum
      at = (r.t - 0.1 - n * BEAT) / 0.45;
      if (!calm && at > 0 && at < 1) { sx = x + 16 + (w - 62) * at; o.fillStyle(0xffffff, 0.2 * Math.sin(at * Math.PI)).fillPoints([{ x: sx + 14, y: y + 3 }, { x: sx + 40, y: y + 3 }, { x: sx + 26, y: y + h - 3 }, { x: sx, y: y + h - 3 }], true); }
      this.drawRunRays(r, tier, calm, up);
    },
    // from three on there is light behind it, and for all five sparks that fly
    drawRunRays: function (r, tier, calm, up) {
      var g = this.runRays.clear(), cx = r.cx, cy = this.runAt.y + HIGH / 2, k = part01((r.t - r.n * BEAT) * 4) * up, i, a, far, u, count = r.n > 4 ? 16 : 12, turn = calm ? 0.1 : r.t * 0.22;
      if (r.n < 3 || k <= 0) return;
      for (i = 0; i < count; i++) {
        a = turn + i / count * Math.PI * 2; far = (r.w / 2 + (r.n - 2) * 16) * k;
        g.fillStyle(tier, (0.14 + r.n * 0.05) * k).fillTriangle(cx, cy, cx + Math.cos(a) * far, cy + Math.sin(a) * (HIGH / 2 + (r.n - 2) * 11), cx + Math.cos(a + 0.2) * far, cy + Math.sin(a + 0.2) * (HIGH / 2 + (r.n - 2) * 11));
      }
      if (r.n < 5 || calm) return;
      for (i = 0; i < 26; i++) {
        u = (r.t - r.n * BEAT) * (0.55 + (i % 5) * 0.09); if (u >= 1) continue;
        a = i * 2.4; far = 60 + (i * 53 % 90); g.fillStyle([tier, 0xffffff, D.teams[r.by.team].color][i % 3], 1 - u).fillRect(cx + Math.cos(a) * (r.w / 2 * 0.7 + far * u) - 2, cy + Math.sin(a) * (24 + far * u) + 60 * u * u - 2, 4, 4);
      }
    }
  });
  LC.MobaRun = { names: RUNS };
})(window.LC);
