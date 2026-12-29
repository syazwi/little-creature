/* Lima Pendekar, on screen: what a Commander's orders look like among the people (v3.88). Pak Mat and Jah run from their
 * house along the lanes to a hurt tower, set up bamboo, hammer, and run home again; and the shell or the durian that
 * knocks a nearly beaten hero out. The rules are in moba-command.js (route, heal) and moba-sim.js (doom). Here is only
 * what it looks like, from what is known of each step (come, fix), so a guest and a replay see the same. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, C = LC.MobaCommand, Q = D.command, RUN = Q.repair.run, WHO = LC.MobaArt.tukang, BEAT = 0.52, STRIDE = 8, LAG = 27;   // LAG: how far Jah runs behind Pak Mat
  // where the two of them hammer, from the foot of the tower. For the River; the Rimba's are turned over
  var SPOTS = { tower: [[-27, 7], [27, 10]], post: [[-21, 6], [21, 8]], core: [[-42, 4], [-14, 30]] }, WOOD = { tower: 0.64, post: 0.5 };
  function part01(v) { return Math.max(0, Math.min(1, v)); }
  function some(a, b) { return a + Math.random() * (b - a); }
  function on(way, s) {   // a place on their way
    var p = way.pts, i, n;
    s = Math.max(0, Math.min(way.len, s));
    for (i = 1; i < p.length; i++) { n = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (s <= n || i === p.length - 1) { n = n ? Math.min(1, s / n) : 0; return { x: p[i - 1][0] + (p[i][0] - p[i - 1][0]) * n, y: p[i - 1][1] + (p[i][1] - p[i - 1][1]) * n }; } s -= n; }
    return { x: p[0][0], y: p[0][1] };
  }

  Object.assign(LC.MobaScene.prototype, {
    buildMenders: function () { this.menders = []; this.mendable = this.m.towers.concat(this.m.posts); },
    clearMenders: function () { (this.menders || []).forEach(function (q) { q.men.forEach(function (n) { n.im.destroy(); }); if (q.bamboo) q.bamboo.destroy(); }); this.menders = []; this.mendable = []; },
    callMenders: function (e) {
      var self = this, way = C.route(e), kind = e.tier === 'core' ? 'core' : e.type, s = e.come > 0 ? way.len * (1 - Math.min(1, e.come / way.time)) : way.len, at = on(way, s), side = e.team ? -1 : 1;
      var q = { e: e, way: way, s: s, mode: 'go', glad: 0, scare: 0, side: side, spots: SPOTS[kind].map(function (v) { return [e.x + v[0] * side, e.y + v[1]]; }) };
      if (WOOD[kind]) q.bamboo = this.add.image(e.x, e.y + 7, 'moba', 'scaffold').setOrigin(0.5, LC.MobaArt.anchor.scaffold).setScale(WOOD[kind]).setDepth(e.y + 4.6).setAlpha(0).setVisible(false);
      q.men = WHO.kinds.map(function (k, i) { var f = k + e.team + '_run0', p = s >= way.len ? { x: q.spots[i][0], y: q.spots[i][1] } : at; return { kind: k, i: i, x: p.x, y: p.y, flip: side < 0, gone: i * 26, step: -1, beat: i * 0.45, down: false, im: self.add.image(p.x, p.y, 'moba', f).setOrigin(WHO.foot, LC.MobaArt.anchor[f]) }; });
      this.menders.push(q);
      return q;
    },
    drawMenders: function (g, dt, time) {
      var self = this, i, n = 0, q;
      this.mendable.forEach(function (e) { if (e.fix > 0 && e.hp > 0 && !self.menders.some(function (j) { return j.e === e && j.mode !== 'home'; })) self.callMenders(e); });
      for (i = 0; i < this.menders.length; i++) {
        q = this.menders[i];
        if (this.runMenders(g, q, dt, time)) this.menders[n++] = q; else { q.men.forEach(function (v) { v.im.destroy(); }); if (q.bamboo) q.bamboo.destroy(); }
      }
      this.menders.length = n;
    },
    runMenders: function (g, q, dt, time) {   // false when they are home again
      var e = q.e, way = q.way, self = this, calm = this.calm, there = false, want;
      if (q.mode === 'go') {
        if (e.hp <= 0) { q.mode = 'home'; q.scare = 0.55; }   // the tower fell: down they duck, and away
        else if (!(e.fix > 0)) {
          q.mode = 'home'; q.glad = 0.95;
          if (q.s >= way.len && this.sees(e.x, e.y - 20, 30)) { this.ring(e.x, e.y - 14, 8, 36, 0.45, 0x8fe388, 3); this.burst(e.x, e.y - 26, 14, [0xffffff, 0xbdf5c4, 0xffe9a8], 70); this.say('naik', e.team === this.side ? 3 : 7, e.x, e.y); }
        } else if (e.come > 0) { want = way.len * (1 - Math.min(1, e.come / way.time)); q.s = Math.min(way.len - 1, q.s + RUN * dt); if (Math.abs(want - q.s) > 26) q.s = want; }
        else { q.s = way.len; there = true; }
      } else if (q.scare > 0) q.scare -= dt; else if (q.glad > 0) q.glad -= dt;
      else if ((q.s -= RUN * 0.85 * dt) <= 0) return false;
      var working = 0;
      q.men.forEach(function (n) {
        var at = there || q.mode === 'home' && (q.scare > 0 || q.glad > 0) ? { x: q.spots[n.i][0], y: q.spots[n.i][1] } : on(way, q.mode === 'home' ? q.s + n.i * LAG : q.s - n.i * LAG), dx = at.x - n.x, dy = at.y - n.y, d = Math.hypot(dx, dy), step = RUN * 1.25 * dt, pose, f, s;
        if (d > 110) { n.x = at.x; n.y = at.y; d = 0; }
        var going = d > 1.5 && (d > step || !there);
        if (d > step) { n.x += dx / d * step; n.y += dy / d * step; n.gone += step; } else { n.x = at.x; n.y = at.y; n.gone += d; }
        if (going && Math.abs(dx) > 0.2) n.flip = dx < 0;
        pose = q.scare > 0 ? 'hide' : q.mode === 'home' && q.glad > 0 ? 'glad' : there && !going ? 'work' : 'run';
        if (pose === 'work') { working++; n.flip = n.x > e.x; n.beat = (n.beat + dt / BEAT) % 1; }
        f = pose === 'run' ? Math.floor(n.gone / STRIDE) % WHO.frames : pose === 'work' ? n.beat > 0.55 ? 1 : 0 : pose === 'glad' ? calm ? 1 : Math.floor(time / 160 + n.i) % 2 : 0;
        var seen = self.sees(n.x, n.y, 26), way0 = n.flip ? -1 : 1;
        if (pose === 'run' && f !== n.step) {   // dust from each foot that pushes off, and now and then a drop of sweat
          n.step = f;
          if (seen && !calm && f % 3 === 2) self.cloud(1, n.x - way0 * 7, n.y + 1, -way0 * 16, -7, some(0.24, 0.36), 0.42, 0.7, n.y - 1);
          if (seen && !calm && q.mode === 'go' && Math.random() < 0.14) self.part(n.x + way0 * 3, n.y - 30, -way0 * 34, -40, 190, 0.4, 0xbfeaff, 2);
        }
        if (pose === 'work' && f && !n.down && seen) { self.burst(n.x + way0 * 21, n.y - 13, 4, [0xffffff, 0xffd98a, 0xb98757], 60); self.say('palu', 6, n.x, n.y); self.chips(n.x + way0 * 20, n.y - 7, way0); }
        n.down = pose === 'work' && f === 1;
        n.im.setVisible(seen); if (!seen) return;
        var a = part01(q.s / 26 + 0.05); g.fillStyle(0x1a1520, 0.3 * a).fillEllipse(n.x, n.y + 1, pose === 'run' ? 17 : 15, 5);   // out of the door, and in again
        n.im.setFrame(n.kind + e.team + '_' + pose + f).setPosition(n.x, n.y + 1).setFlipX(n.flip).setOrigin(n.flip ? 1 - WHO.foot : WHO.foot, n.im.originY).setDepth(n.y + 0.1).setAlpha(a);
      });
      if (q.bamboo) { var up = working > 0 || there; q.bamboo.setAlpha(part01(q.bamboo.alpha + (up ? dt * 4 : -dt * 3))).setVisible(q.bamboo.alpha > 0.02 && e.hp > 0 && this.sees(e.x, e.y, 40)); }
      return true;
    },

    // ------------------------------------------------------------------ a strike on someone who was nearly beaten: it hits them squarely, and lies there for a while
    struckDown: function (e, who) {
      var rimba = who.team === 0, ours = who.team !== this.side, x = e.x, y = e.y, i, near = this.sees(x, y, 40), c = rimba ? 0xd9e88a : 0xffc070;
      if (!near) return;
      this.ring(x, y - 6, 6, 74, 0.5, 0xffffff, 8, this.calm ? 0.2 : 0.65); this.ring(x, y, 8, 56, 0.65, c, 6); this.motif('pantul', x, y - 14, 44, 0.8, c);
      this.burst(x, y - 14, 34, rimba ? [0xaecb5a, 0xf6eeb4, 0x7a9a3a, 0xffffff] : [0xffe08a, 0xff8a3c, 0x6b6676, 0xffffff], 190);
      for (i = 0; i < 8; i++) this.cloud(rimba ? 1 : 0, x + (i - 3.5) * 9, y - some(0, 12), (i - 3.5) * some(9, 16), some(-40, -14), some(0.7, 1.1), some(0.8, 1.3), 0.9, y + 6);
      this.pieces.push({ im: this.add.image(x, y - 26, 'moba', rimba ? 'durian' : 'shell').setScale(1.35).setDepth(y + 5), x: x, y: y - 26, vx: some(-34, 34), vy: -150, turn: 0, spin: some(-7, 7), floor: y + 7, life: 2.6, t: 0, still: false, big: true, snd: 'jatuh' });
      this.ui.number('doom' + e.id, x, y - 50, rimba ? 'Durian runtuh!' : 'Kena meriam!', 'big');
      this.say('tumpas', ours ? 0 : 1, x, y); this.shake(ours ? 7 : 5, 300);
    }
  });
})(window.LC);
