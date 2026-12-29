/* Lima Pendekar, on screen: the replay after a match, and the highlights. It plays the clips that moba-replay.js has cut,
 * with the same drawing as the match itself: the world is built again around the reel's own copy, and when the last
 * clip is over it is built once more around the match that has ended, just as the result expects it.
 * The words, the bands and the buttons are in moba-ui-replay.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, STEP = D.step, SEC = LC.MobaReplay.SEC, CLOSE = 3, WIDE = 2.1;   // CLOSE: at the Tiang Seri while it falls
  var REST = { last: 2.5, ko: 0.5 };   // seconds that a piece stays on screen after its end
  function ease(a, b, k) { return a + (b - a) * k; }

  Object.assign(LC.MobaScene.prototype, {
    // clips: what there is to show, in order. done: when all has been seen, or skipped
    playReel: function (clips, done) {
      this.replay = { clips: clips, done: done, i: -1, k: 0, t: 0, rest: 0, rate: 1, reel: null, clip: null,
        real: { m: this.m, me: this.me, watch: this.watch, myId: this.myId, chief: this.chief, stand: this.stand, free: this.free, lens: this.lens, eventId: this.eventId, finale: this.finale } };
      this.grey(false); this.aiming = null; this.roam = null;
      this.nextClip();
    },
    nextClip: function () {   // false when that was the last one
      var R = this.replay;
      if (!R) return false;
      if (++R.i >= R.clips.length) { this.endReel(); return false; }
      R.clip = R.clips[R.i]; R.k = 0; R.t = 0; R.bare = false; R.full = R.clip.segs.reduce(function (n, s) { return n + s.to - s.from; }, 0);
      this.showPiece(); this.ui.clipBegins(R.clip);
      return true;
    },
    showPiece: function () {
      var R = this.replay, seg = R.clip.segs[R.k];
      this.clearViews();   // it also takes a Commander's things away
      R.reel = new LC.MobaReplay.Reel(this.cast, seg); R.rest = 0; R.rate = 1;
      this.m = R.reel.m; this.me = this.watch = -1; this.myId = -1; this.chief = this.free = null;
      this.stand = this.nobody({ id: R.clip.by || -1, team: this.side, kind: 'nakhoda', name: '' });   // looks on, from where the camera is. The hero of the clip gets the golden ring, and his blows their numbers
      this.eventId = this.m.lastEvent; this.acc = 0;
      this.buildViews();
      this.bornAt = this.time.now; this.sync(); this.bornAt = -1e6;   // what lay in ruins then lies there now, and what falls from here on falls before your eyes
      this.aimLens(); this.look.x = R.x; this.look.y = R.y; this.zoom = R.z;
    },
    stepReel: function (dt) {
      var R = this.replay, reel = R.reel, seg = reel.seg, f = reel.f, slow = false, n;
      R.t += dt;
      if (R.clip.kind === 'last') { slow = f > seg.to - 0.8 * SEC && !reel.done; if (reel.done) this.lastFalls(); }
      else R.clip.kos.forEach(function (k) { if (f > k.n - 0.28 * SEC && f < k.n + 0.3 * SEC) slow = true; });
      R.rate = ease(R.rate, slow ? 0.38 : 1, 1 - Math.exp(-dt * 12));
      if (!reel.done) {
        this.acc += dt * R.rate;
        for (n = 0; this.acc >= STEP && n < 5 && !reel.done; n++) { this.acc -= STEP; reel.step(); this.sync(); this.playEvents(); }
        if (this.acc >= STEP) this.acc = 0;
        return;
      }
      this.acc = STEP; R.rest += dt;
      if (R.rest < (R.clip.kind === 'last' ? REST.last : REST.ko)) return;
      if (R.k + 1 < R.clip.segs.length) { R.k++; this.showPiece(); this.ui.pieceBegins(); } else this.nextClip();
    },
    lastFalls: function () { this.towerViews.forEach(function (v) { if (v.fall && v.fall.t < -50) v.fall.t = 0; }); },   // it waits for the camera, and that is here already
    reelAt: function () {   // how much of the clip has been seen, 0 to 1
      var R = this.replay, n = R.reel.f - R.reel.seg.from;
      for (var i = 0; i < R.k; i++) n += R.clip.segs[i].to - R.clip.segs[i].from;
      return R.full ? n / R.full : 1;
    },
    // where the camera should be: at the door of the Tiang Seri, or between the two whom it is about
    aimLens: function () {
      var R = this.replay, f = R.reel.f, k, a, b, d, t;
      if (R.clip.kind === 'last') {
        t = this.m.towers.find(function (q) { return q.tier === 'core' && q.team !== R.real.m.winner; }); k = R.reel.done;
        R.x = t.x + (k ? 0 : t.team ? -34 : 34); R.y = t.y - (k ? 26 : 16); R.z = k ? CLOSE : WIDE;
        return;
      }
      k = R.clip.kos.find(function (q) { return f < q.n + 0.6 * SEC; }) || R.clip.kos[R.clip.kos.length - 1];
      a = this.heroViews[k.who - 1]; b = this.heroViews[k.by - 1];
      if (!a || !b) return;
      d = Math.hypot(b.x - a.x, b.y - a.y); t = d > 1 ? Math.min(d * 0.5, 90) / d : 0;   // someone far away is not worth losing the one who falls
      R.x = a.x + (b.x - a.x) * t; R.y = a.y + (b.y - a.y) * t - 12; R.z = d < 130 ? 2.8 : 2.3;
    },
    lookAtReel: function (dt) {
      var R = this.replay, k = this.calm ? 1 : 1 - Math.exp(-dt * 4.5);
      this.aimLens();
      this.look.x = ease(this.look.x, R.x, k); this.look.y = ease(this.look.y, R.y, k); this.zoom = ease(this.zoom, R.z, k * 0.7);
      this.stand.x = this.look.x; this.stand.y = this.look.y;
    },
    // back to the match that has ended. quiet: the scene is about to do something else with it
    endReel: function (quiet) {
      var R = this.replay, q = R && R.real, v;
      if (!R) return;
      this.clearViews(); this.replay = null;
      this.m = q.m; this.me = q.me; this.watch = q.watch; this.myId = q.myId; this.chief = q.chief; this.stand = q.stand; this.free = q.free; this.acc = 0; this.eventId = q.eventId;
      if (quiet) return;
      this.buildViews(); this.bornAt = this.time.now; this.sync();
      if (q.chief) { this.lens = q.lens; this.zoom = q.lens; }
      v = q.finale && this.towerViews.find(function (t) { return t.t.tier === 'core' && t.t.hp <= 0; });
      if (v) {   // as it was when the Tiang Seri had fallen
        v.fall = { t: 99, way: 1, top: null, said: 9, broke: true };
        this.finale = { v: v, t: 99, pan: 0.01, x: v.t.x, y: v.t.y, z: CLOSE, won: q.finale.won, sung: true, shown: true, broke: 1, last: 0 };
        this.look.x = v.t.x; this.look.y = v.t.y - 26;
      }
      R.done();
    }
  });
})(window.LC);
