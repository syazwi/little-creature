/* Bangkit auras, in the category's colours and in the look the player chose (D.rise.styles), growing with every win.
 *   the Lightning Crown: a crown over the head, bolts beside the shoulders and a shock on the ground.
 *   the other five: a loop behind the hero and one in front (auraSheet in moba-art-aura.js).
 * All motion comes from time, so nothing is kept, and the health bars and marks over a head move up to make room (crownRoom). */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var R = LC.MobaData.rise, PI = Math.PI, DROP = 0.5;   // DROP: how long a new crown takes to come down
  var HEAD = { kancil: 9, rimau: 17 };   // whose head is in front of the feet, and by how much
  var ROOM = { crown: [10, 1.6], flame: [4, 2.4], ribbon: [3, 1], halo: [9, 2.6], sparks: [3, 1.5], rings: [2, 0] };
  function headOf(look) { return LC.HeroArt && LC.HeroArt.head(look) || [HEAD[look] || 0, LC.MobaArt.height[look]]; }   // [in front of the feet, over the ground]
  LC.MobaRise.head = headOf;
  function part01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function grown(since) { var k = part01(since / DROP); return 1 + 0.16 * Math.sin(k * PI) - (1 - k) * (1 - k); }   // a new aura shoots up, a little too far, and settles
  // which sheet and which picture of its loop. look: whose pictures the hero has now. still: it does not move
  LC.MobaRise.sheet = function (scene, style, kind, n, look, t, still) {
    var L = LC.MobaArt.auraLoop, count = L.frames[style], f = still ? 0 : Math.floor(t / 1000 / L.seconds[style] * count / (style === 'rings' ? 1 / (n + 1) : style === 'ribbon' && n > 1 ? 0.5 : 1)) % count;
    return { key: LC.MobaArt.auraSheet(scene, style, kind, n, LC.MobaArt.height[look], look === 'rimau' ? 13 : 0, Math.round(headOf(look)[0] * 0.7)), f: f, foot: L.foot };
  };

  Object.assign(LC.MobaScene.prototype, {
    crownRoom: function (h) { var r = ROOM[h.look] || ROOM.crown; return h.rises ? r[0] + h.rises * r[1] : 0; },   // px between a head and its health bar
    auraPic: function (name, x, y, depth, alpha, key, foot) {   // key: of its own sheet, instead of the atlas
      var im = this.auraIms[this.auraN] || (this.auraIms[this.auraN] = this.add.image(0, 0, key || 'moba', name)); this.auraN++;
      return im.setTexture(key || 'moba', name).setCrop().setOrigin(0.5, foot || LC.MobaArt.anchor[name]).setPosition(x, y).setDepth(depth).setAlpha(alpha).setFlipX(false).setScale(1).setVisible(true);
    },
    auraRest: function () { for (var i = this.auraN; i < this.auraIms.length; i++) this.auraIms[i].setVisible(false); },   // the pictures nobody needs in this frame
    // the shock: flat spikes that run outward over the ground, outside the ring of the team
    crownShock: function (g, x, y, n, G, dim, t) {
      var r = 15.5 + n * 2.2, k = 10 + n * 3, i, q, c, s, len, w = 1.9 / r;
      g.fillStyle(G.color, 0.16 * dim).fillEllipse(x, y + 1, r * 2.3, r * 0.86);
      for (i = 0; i < k; i++) {
        q = i / k * PI * 2 + 0.2; c = Math.cos(q); s = Math.sin(q) * 0.42; len = (8 + n * 2.6) * (0.72 + 0.28 * Math.sin(t * 0.009 + i * 2.4)) * (i % 2 ? 1 : 0.62);
        var ax = x + Math.cos(q - w) * r, ay = y + 1 + Math.sin(q - w) * 0.42 * r, bx = x + Math.cos(q + w) * r, by = y + 1 + Math.sin(q + w) * 0.42 * r, ex = x + c * (r + len), ey = y + 1 + s * (r + len);
        g.fillStyle(0x1a1520, 0.28 * dim).fillTriangle(ax, ay + 1.4, bx, by + 1.4, ex, ey + 1.4);
        g.fillStyle(G.color, 0.95 * dim).fillTriangle(ax, ay, bx, by, ex, ey);
        g.fillStyle(G.light, 0.95 * dim).fillTriangle(ax * 0.7 + bx * 0.3, ay * 0.7 + by * 0.3, bx * 0.7 + ax * 0.3, by * 0.7 + ay * 0.3, x + c * (r + len * 0.6), y + 1 + s * (r + len * 0.6));
      }
    },
    // who: the hero, or whose copy it is. dim: how clearly it shows. up: how far off the ground. way: where he looks. since: seconds since the last win
    aura: function (g, o, who, x, y, dim, time, vx, vy, up, way, since) {
      var n = who.rises, kind = LC.MobaRise.cat(who), G = R.gifts[kind], style = who.look || 'crown', calm = this.calm, t = calm ? 900 : time + who.id * 517, still = calm || !LC.Display.preset().flicker, look = LC.MobaMoves.look(who, who.actT);
      if (!n) return;
      up = up || 0; if (since === undefined) since = 9;
      var tall = LC.MobaMoves.tall(who), big = look === 'rimau' ? 1 : 0, body = 13 + n * 1.5 + big * 13, side, b, i, u, turn, im, name;
      if (style !== 'crown') {
        var Q = LC.MobaRise.sheet(this, style, kind, n, look, t, calm), size = calm ? 1 : grown(since), a = dim * part01(since * 5), left = (way || 1) < 0;
        g.fillStyle(G.color, 0.16 * dim).fillEllipse(x, y + 1, 40 + n * 5 + big * 26, 15 + n * 2 + big * 8);
        this.auraPic('back' + Q.f, x, y - up, -4, a, Q.key, Q.foot).setScale(size * 0.4 + 0.6, size).setFlipX(left);
        this.auraPic('front' + Q.f, x, y - up, y + 0.9 + (up > 6 ? 80 : 0), a, Q.key, Q.foot).setScale(size * 0.4 + 0.6, size).setFlipX(left);
        this.auraMotes(o, x, y, n, G, dim, t, body, tall); return;
      }
      this.crownShock(g, x, y, n + big * 3, G, dim, t);
      // the bolts take turns: each comes down beside the shoulder and fades. On Low they stay. They lie behind everybody, so that no face is hidden in a fight
      for (side = -1; side <= 1; side += 2) for (b = 0; b < n; b++) {
        u = still ? 0.3 : t / 760 + b / n + (side > 0 ? 0.5 / n : 0); turn = Math.floor(u); u -= turn;
        name = 'aura_' + kind + '_bolt' + (((turn * 2 + b + (side > 0 ? 1 : 0)) % 3) + (b === 1 ? 3 : 0));
        im = this.auraPic(name, x + side * (body + [3, 11, 9][b]), y - up - tall * [0.98, 0.55, 1.24][b], -4, dim * (still ? 0.85 : u < 0.5 ? 1 : 1 - (u - 0.5) * 2)).setFlipX(side < 0);
        if (!still && u < 0.16) im.setCrop(0, 0, im.frame.width, Math.max(1, im.frame.height * u / 0.16));
      }
      // the crown comes down on the head, and then floats over it
      var k = calm ? 1 : part01(since / DROP), fall = (1 - k) * (1 - k) * 34 - (k < 1 ? Math.sin(k * PI) * 3 : 0), cx = x + headOf(look)[0] * (way || 1) - Phaser.Math.Clamp((vx || 0) * 0.02, -2, 2), cy = y - up - headOf(look)[1] - 1.5 - fall + (calm ? 0 : Math.sin(t * 0.0034) * 0.8);
      this.auraPic('aura_' + kind + '_crown' + n, cx, cy, y + 0.9 + (up > 6 ? 80 : 0), dim * part01(k * 3));
      if (!calm && since < 0.3) this.strikeDown(o, cx, y - up - tall - 3, G, dim * (1 - since / 0.3), Math.floor(since / 0.075));
      this.auraMotes(o, x, y, n, G, dim, t, body, tall);
    },
    auraMotes: function (o, x, y, n, G, dim, t, body, tall) {   // sparks that rise
      for (var i = 0, b = LC.Display.effectCount(2 + n * 2), u; i < b; i++) {
        u = (t * 0.0005 + i / b) % 1; o.fillStyle(i % 2 ? G.color : G.light, Math.sin(u * PI) * dim).fillRect(x + Math.sin(i * 2.4 + 1) * (body + 6) + Math.sin(t * 0.002 + i) * 1.5, y - 2 - u * (tall + 6), 1.2, 1.2);
      }
    },
    strikeDown: function (o, x, y, G, a, turn) {   // the lightning that brings the crown
      var pts = [], i; for (i = 0; i <= 7; i++) pts.push({ x: x + (i < 7 ? Math.sin(turn * 5.3 + i * 2.7) * 9 : 0), y: y - 120 + i * 120 / 7 });
      o.lineStyle(6, G.color, 0.45 * a).strokePoints(pts, false); o.lineStyle(2, 0xffffff, a).strokePoints(pts, false);
    },
    auraOf: function (g, o, v, time) {   // one hero, each frame. When there is more than before, it shoots up again, and lightning brings a bigger crown
      var h = v.h, mine = h.id === this.own().id;
      if (h.hp <= 0) return;
      if (v.rises === undefined) v.rises = this.m.t < 1 ? 0 : h.rises;
      if (h.rises > v.rises) this.riseUp(v, mine);
      v.rises = h.rises;
      this.aura(g, o, h, v.rx, v.ry, (h.team === this.side && !h.seen ? 0.45 : 1) * (mine ? 1 : 0.85), time, v.mx, v.my, v.over, v.flip ? -1 : 1, v.roseAt === undefined ? 9 : this.m.t - v.roseAt);
    },
    riseUp: function (v, mine) {
      var h = v.h, G = LC.MobaRise.gift(h), x = v.rx, y = v.ry, i, a; v.roseAt = this.m.t;
      this.ring(x, y, 8, 46, 0.6, G.color, 5, 0.3); this.ring(x, y, 4, 30, 0.45, G.light, 3); this.burst(x, y - 12, 20, [G.color, G.light, 0xffffff], 95);
      if (!this.calm) for (i = 0; i < 12; i++) { a = i * 0.524; this.part(x + Math.cos(a) * 16, y + Math.sin(a) * 6, 0, -46 - (i % 3) * 18, 0, 0.75, i % 2 ? G.color : G.light, 2); }
      this.say('bangkitlah', mine ? 0 : h.team === this.side ? 3 : 2, x, y);
      this.ui.number('rise' + h.id + h.rises, x, y - 66 - this.crownRoom(h), mine ? G.text : 'Rises stronger!', 'up_' + LC.MobaRise.cat(h));
    },
    // 'trial': your small game begins. 'rose': it is over, for you or for somebody else
    playRise: function (e, who, mine) {
      var ui = this.ui;
      if (e.type === 'trial') { if (mine && !this.chief) ui.openTrial(e); return true; }
      if (e.type !== 'rose') return false;
      if (mine && !this.chief) ui.trialRose(e);
      if (e.won && e.rises === R.most && who) ui.announce(mine ? 'Your aura is full!' : who.name + ' has a full aura!', null, who.team);
      return true;
    }
  });
})(window.LC);
