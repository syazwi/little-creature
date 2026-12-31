/* Lima Pendekar: what the people in the stands say, in bubbles over their heads. Malay, and the English below, like Sang Murai. {n} is the hero they call.
 * When they call, and what they give: moba-crowd.js. The marks on the field: scenes/MobaCrowd.js. The words are also in docs/sang-murai-script.md. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var S = LC.Moba, D = LC.MobaData, INK = '#3b2433', SOFT = '#6d4853', AGAIN = 8;   // AGAIN: seconds until they call him once more
  // | : a pause, and the next bubble
  var WORDS = {
    help: [['{n}, mari dekat!|Saya tolong awak!', '{n}, come closer!|I\'ll help you!'], ['{n}! Ke sini!|Ada ketupat untuk awak!', '{n}! Over here!|I have ketupat for you!'],
      ['Awak luka, {n}!|Mari dekat, makan dulu!', 'You\'re hurt, {n}!|Come closer and eat!'], ['{n}, singgah sekejap!|Nenek sudah masak!', '{n}, stop here a moment!|Grandma has cooked!']],
    again: [['{n}! Sini, sini!', '{n}! Here, here!'], ['Cepat, {n}!', 'Quick, {n}!']],
    give: [['Nah, {n}! Tangkap!', 'Here, {n}! Catch!'], ['Makan kenyang-kenyang, {n}!', 'Eat up, {n}!']],
    late: [['Tak apa, {n}.|Lain kali!', 'Never mind, {n}.|Next time!']],
    cheer: [['Hebat, {n}!|Teruskan!', 'Great, {n}!|Keep going!'], ['Kami sokong awak, {n}!', 'We\'re with you, {n}!'], ['Tunjukkan silat awak, {n}!', 'Show us your silat, {n}!']]
  };
  function nameOf(h) { return h.mix ? h.name : S.spec(h).short; }   // the hero's name. Your own hero has yours
  function parts(kind, h, n) {   // the same words on every screen of a room
    var list = WORDS[kind], q = list[(kind === 'help' ? n - 1 + h.team * 2 : n + h.id) % list.length].map(function (s) { return s.replace(/\{n\}/g, function () { return nameOf(h); }).split('|'); });
    return q[0].map(function (ms, i) { return { ms: ms, en: q[1][i], last: Math.max(1.5, Math.min(2.6, 0.9 + 0.045 * Math.max(ms.length, q[1][i].length))) }; });
  }
  LC.MobaShouts = { WORDS: WORDS, parts: parts, nameOf: nameOf, AGAIN: AGAIN };

  Object.assign(LC.MobaUIScene.prototype, {
    buildShouts: function () {
      var self = this;
      this.shoutG = LC.MobaArt.quick(this.add.graphics()).setDepth(20); this.shouts = [null, null];
      this.shoutT = [0, 1].map(function () { return [self.text(0, 0, '', 24, INK, { ox: 0.5, depth: 20.1 }).setVisible(false), self.text(0, 0, '', 22, SOFT, { ox: 0.5, depth: 20.1 }).setVisible(false)]; });
    },
    hideShouts: function () { this.shouts = [null, null]; this.shoutG.clear(); this.shoutT.forEach(function (q) { q[0].setVisible(false); q[1].setVisible(false); }); },
    // at: who speaks, in the stands. loud: 0 to 1, how well you hear it
    shout: function (kind, h, n, at, loud) { this.shouts[h.team] = { kind: kind, who: h.id, n: n, at: at, loud: loud, list: parts(kind, h, n), i: -1, left: 0 }; },
    updateShouts: function (dt) {
      var W = this.world, self = this, g = this.shoutG.clear(), still = W.paused && !W.online;
      this.shouts.forEach(function (s, team) {
        var T = self.shoutT[team], p, q, w, x, y, tip, low, c = D.teams[team].color;
        if (s && !still && (s.left -= dt) <= 0) {
          if (++s.i >= s.list.length) s = self.shouts[team] = null;
          else { p = s.list[s.i]; s.left = p.last; if (s.loud > 0 && self.store.talk === 'on') LC.MobaSound.hail(p.ms, 1 + s.who % 3 * 0.12, s.loud, team ? 0.3 : -0.3); }
        }
        p = s && s.list[s.i]; q = p && W.toScreen(s.at.x, s.at.y - 15);
        if (!p || q.x < 0 || q.x > self.W || q.y < 0 || q.y > self.H) { T[0].setVisible(false); T[1].setVisible(false); return; }
        self.put(T[0], p.ms, 24, INK); self.put(T[1], p.en, 22, SOFT);
        w = Math.ceil(Math.max(T[0].width, T[1].width, 90)) + 28; tip = Math.round(q.x);
        var spots = self.shoutSpots(q, w, team), best = spots.reduce(function (a, b) { return b.bad < a.bad ? b : a; });
        if (s.spot === undefined || spots[s.spot].bad > best.bad + 3) s.spot = best.n;   // it stays where it is as long as it can
        x = spots[s.spot].x; y = spots[s.spot].y; low = spots[s.spot].low; tip = Math.max(x + 22, Math.min(x + w - 22, tip));
        g.fillStyle(0x181425, 1).fillRoundedRect(x - 5, y - 5, w + 10, 60, 15); g.fillStyle(c, 1).fillRoundedRect(x - 3, y - 3, w + 6, 56, 13);
        if (low) g.fillStyle(0x181425, 1).fillTriangle(tip - 15, y - 4, tip + 15, y - 4, tip, y - 20).fillStyle(c, 1).fillTriangle(tip - 11, y - 2, tip + 11, y - 2, tip, y - 15);
        else g.fillStyle(0x181425, 1).fillTriangle(tip - 15, y + 54, tip + 15, y + 54, tip, y + 70).fillStyle(c, 1).fillTriangle(tip - 11, y + 52, tip + 11, y + 52, tip, y + 65);
        g.fillStyle(0xfff2d2, 1).fillRoundedRect(x, y, w, 50, 10);
        T[0].setPosition(x + w / 2, y + 14).setVisible(true); T[1].setPosition(x + w / 2, y + 36).setVisible(true);
      });
      W.m.crowd.forEach(function (c, team) {   // he has not come yet: once more
        if (!c || c.again || self.shouts[team] || W.m.t - c.t < AGAIN) return;
        c.again = true; W.callAgain(c, team);
      });
    },
    // the four places for a bubble: over or under whoever speaks, to one side or the other. bad: what it would cover there
    shoutSpots: function (q, w, team) {
      var W = this.world, B = this.box, s = this.safe, h = W.chief ? null : W.own(), v = h && h.hp > 0 && W.heroViews[h.id - 1], me = v && W.toScreen(v.rx, v.ry - LC.MobaMoves.tall(h) - 9 - W.crownRoom(h)), news = this.newsBox(), self = this;
      function over(x, y, b) { return b && x < b.x + b.w && x + w > b.x && y - 18 < b.y + b.h && y + 66 > b.y; }
      return [0, 1, 2, 3].map(function (n) {
        var low = n > 1, right = n % 2 === 1 ? !team : !!team, x = Math.max(8 + s.l, Math.min(self.W - w - 8 - s.r, right ? q.x - 30 : q.x + 30 - w)), y = q.y + (low ? 46 : -66), bad = n * 0.5;
        if (me && over(x, y, { x: me.x - 80, y: me.y - 40, w: 160, h: 66 })) bad += 10;   // your own health
        if (over(x, y, news)) bad += 8;
        if (y < B.say.y) bad += y < 8 ? 20 : 6;   // off the screen, or on the score and Sang Murai
        if (over(x, y, B.map)) bad += 12;
        if (y + 50 > self.H - 110) bad += 4;
        return { n: n, x: Math.round(x), y: Math.round(y), low: low, bad: bad };
      });
    },
    shoutMap: function (d, m, mx, my, k, ky, time) {   // on the minimap: where they wait for you
      var W = this.world, c = m.crowd[W.side], r, x, y, p;
      if (!c || !W.chief && c.who !== W.myId) return;
      r = LC.MobaMap.stands[c.on]; x = mx + (r[0] + r[2] / 2) * k; y = my + (r[1] + r[3] / 2) * ky; p = W.calm ? 0.4 : time / 800 % 1;
      d.lineStyle(2.5, 0x8fe388, 1 - p).strokeCircle(x, y, 5 + p * 14); d.fillStyle(0x181425, 1).fillCircle(x, y, 6.5); d.fillStyle(0x8fe388, 1).fillCircle(x, y, 4.6);
    }
  });
})(window.LC);
