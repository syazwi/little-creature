/* Lima Pendekar: Sang Murai on screen. He sits on a piece of bamboo beside the score, and speaks in a bubble under it:
 * the Malay words, and the English below them. While the Tiang Seri falls he is in the dark band at the bottom instead.
 * What he says and when: moba-murai.js. The menu has a switch: On, Words only or Off. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var S = LC.Moba, INK = '#3b2433', SOFT = '#6d4853', MODES = ['on', 'words', 'off'];

  // ------------------------------------------------------------------ the bird, 22 x 22, looking left. Black and white, with a long tail
  var K = '#27305a', GLOSS = '#4a5fa0', WING = '#1c2244', WHITE = '#ffffff', SHADE = '#cfd6ee', BEAK = '#8a7f8c', LEG = '#d98f4e';
  function bird(o) {
    return function (p) {
      var y = o.y || 0, t = o.tail || 0;
      p.poly([[13, 12 + y], [17 + t, 1 + y], [21 + t, 2 + y], [17, 15 + y]], K); p.line(20 + t, 3 + y, 17, 12 + y, WHITE, 1);   // the tail, held high, white at the edge
      p.ell(11, 12.5 + y, 6, 4.8, K); p.ell(10, 15 + y, 4.6, 2.8, WHITE); p.ell(11.5, 16.4 + y, 3.4, 1.4, SHADE);
      p.ell(7, 7.5 + y, 4.4, 4.2, K); p.ell(6.4, 6 + y, 2.6, 1.6, GLOSS); p.ell(8.4, 11.5 + y, 2.4, 1.6, GLOSS);
      if (o.flap) { p.poly([[10, 11 + y], [16, 5 + y], [19, 9 + y], [15, 14 + y]], WING); p.line(12, 11 + y, 17, 8 + y, WHITE, 1); }
      else { p.ell(13, 12.5 + y, 4, 2.6, WING); p.line(10, 11 + y, 16, 13 + y, WHITE, 1); }
      if (o.open) { p.poly([[3, 6 + y], [0, 4 + y], [4, 7.6 + y]], BEAK); p.poly([[3, 8 + y], [1, 11 + y], [5, 9.6 + y]], BEAK); p.px(3, 8 + y, '#ff8a72'); }
      else p.poly([[3, 6.4 + y], [0, 8 + y], [4, 9 + y]], BEAK);
      if (o.shut) p.line(5, 7 + y, 7, 7 + y, SHADE, 1); else { p.rect(5, 6 + y, 2, 2, WHITE); p.px(5, 7 + y, '#101426'); }
      p.line(9, 17 + y, 9, 20, LEG, 1); p.line(12, 17 + y, 12, 20, LEG, 1);
    };
  }
  LC.MobaArt.add({ poses: {}, draw: null, portrait: null, props: {}, height: {}, icons: {
    murai_sit: bird({}), murai_tail: bird({ tail: -2 }), murai_blink: bird({ shut: 1 }), murai_open: bird({ open: 1, tail: -1 }), murai_shut: bird({ y: 1 }), murai_shout: bird({ open: 1, flap: 1, y: -1 })
  } });

  Object.assign(LC.MobaUIScene.prototype, {
    buildMurai: function () {
      this.murG = LC.MobaArt.quick(this.add.graphics()).setDepth(51.5); this.murai = this.add.image(0, 0, 'moba', 'ic_murai_sit').setScale(2).setDepth(51.6).setVisible(false);
      this.murT = [this.text(0, 0, '', 24, INK, { depth: 51.7 }).setVisible(false), this.text(0, 0, '', 22, SOFT, { depth: 51.7 }).setVisible(false)];
      this.talk = new LC.Murai.Talk(); this.murAt = ''; this.mouthT = 0;
    },
    newMurai: function () { this.talk = new LC.Murai.Talk(); this.murAt = ''; this.mouthT = 0; },   // for each match
    // true when he tells it himself right now: then the news box need not say the same again
    tellMurai: function (e) {
      if (this.store.talk === 'off' || !this.world.m) return false;
      var had = this.talk.line;
      this.talk.hear(e, this.world.m, this.hero());
      if (had || e.type === 'hit') return false;
      return !!this.stepMurai(0);
    },
    cueMurai: function (group) { if (this.store.talk !== 'off') this.talk.say(group); },
    stepMurai: function (dt) {
      var line = this.talk.tick(dt, !!this.world.finale);
      if (line) this.murAt = '';
      return line;
    },
    talkMode: function () { var s = this.store; s.talk = MODES[(MODES.indexOf(s.talk) + 1) % 3]; if (s.talk === 'off') { this.newMurai(); this.hideMurai(); } },
    hideMurai: function () { this.murG.clear(); this.murai.setVisible(false); this.murT.forEach(function (t) { t.setVisible(false); }); this.murAt = ''; },
    updateMurai: function (dt, time) {
      var W = this.world, m = W.m, F = W.finale, s = this.store, away = s.talk === 'off' || !m || this.panel === this.drawResult || this.panel === this.drawMvp || this.panel === this.drawRanking;
      if (away) { if (this.murai.visible) this.hideMurai(); return; }
      if (!W.paused || W.online) {
        if (W.mode === 'play') { var item = !W.chief && S.nextItem(this.hero()); this.talk.watch(m, this.hero(), W.chief ? W.chief.bekal >= 300 : item && S.canBuy(this.hero(), item)); }
        this.stepMurai(dt);
      }
      var line = this.talk.line, n = this.talk.piece(), key = line ? line.id + n + line.from + this.W + (F ? 'f' : '') : 'sits' + this.W + (F ? 'f' : ''), box = this.box.score, calm = W.calm;
      if (key !== this.murAt) {
        this.murAt = key; this.placeMurai(line, n, F);
        if (line && s.talk === 'on') this.mouthT = time + LC.MobaSound.talk(line.pieces[n].ms, line.mood, n === 0) * 1000;
        else this.mouthT = line ? time + line.pieces[n].last * 600 : 0;   // words only: the beak still moves
      }
      // he bobs while he talks, and otherwise looks about and flicks his tail
      var f = 'sit', beat = Math.floor(time / 95) % 2;
      if (time < this.mouthT) f = calm ? 'open' : beat ? line && line.mood === 'shout' ? 'shout' : 'open' : 'shut';
      else if (!calm) { var q = time % 5200; f = q < 130 || q > 2600 && q < 2730 ? 'blink' : q > 3900 && q < 4080 || q > 4240 && q < 4420 ? 'tail' : 'sit'; }
      this.murai.setFrame('ic_murai_' + f).setVisible(!F || !!line);
      if (!F) this.murai.setPosition(box.x + box.w + 26, box.y + 22);
    },
    placeMurai: function (line, n, F) {
      var g = this.murG.clear(), b = this.box.score, T = this.murT, q = line && line.pieces[n], bx = b.x + b.w + 26, w, x, y;
      T.forEach(function (t) { t.setVisible(!!q); });
      var once = q && q.ms === q.en;   // a name: the same in both languages
      if (once) T[1].setVisible(false);
      if (F) {   // in the dark band under the falling tower
        if (!q) return;
        this.put(T[0], q.ms, 24, '#fff2d2'); this.put(T[1], q.en, 22, '#d8c39c');
        w = Math.max(T[0].width, T[1].width); x = Math.round(this.W / 2 - w / 2 + 28); y = this.H - 54;
        T[0].setPosition(x, y + (once ? 27 : 15)); T[1].setPosition(x, y + 38); this.murai.setPosition(x - 34, y + 25);
        return;
      }
      // his perch: bamboo, let into the score
      g.fillStyle(0x181425, 1).fillRoundedRect(b.x + b.w - 3, b.y + 39, 58, 10, 5); g.fillStyle(0xb9b257, 1).fillRoundedRect(b.x + b.w - 2, b.y + 41, 55, 6, 3); g.fillStyle(0xdcd685, 1).fillRect(b.x + b.w, b.y + 41, 51, 2);
      g.fillStyle(0x7d7a38, 1).fillRect(b.x + b.w + 14, b.y + 41, 2, 6).fillRect(b.x + b.w + 40, b.y + 41, 2, 6);
      if (!q) return;
      this.put(T[0], q.ms, 24, INK); this.put(T[1], q.en, 22, SOFT);
      w = Math.max(T[0].width, T[1].width, 96) + 30; y = b.y + 54;
      x = Math.max(this.box.map.x + this.box.map.w + 10, bx + 34 - w);   // under him, and clear of the map
      g.fillStyle(0x3b2433, 1).fillRoundedRect(x - 2, y - 2, w + 4, 54, 13).fillTriangle(bx - 22, y, bx + 6, y, bx - 6, y - 12);
      g.fillStyle(0xfff2d2, 1).fillRoundedRect(x, y, w, 50, 11).fillTriangle(bx - 18, y + 2, bx + 2, y + 2, bx - 6, y - 8);
      T[0].setPosition(x + 15, y + (once ? 25 : 14)); T[1].setPosition(x + 15, y + 36);
    }
  });
})(window.LC);
