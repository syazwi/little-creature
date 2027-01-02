/* Bangkit auras, in the category's colours and in the look the player chose (D.rise.styles), growing with every win.
 *   the Lightning Crown: a crown over the head, bolts beside the shoulders and a shock on the ground.
 *   the other five: a loop behind the hero and one in front (auraSheet in moba-art-aura.js).
 *   the last win makes it the Rainbow aura: the same look in seven colours, with a rainbow round the feet.
 * All motion comes from time, so nothing is kept, and the health bars and marks over a head move up to make room (crownRoom). */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var R = LC.MobaData.rise, SEVEN = R.rainbow.colors, BIG = 3, PI = Math.PI, DROP = 0.5;   // BIG: a rainbow is as big as an aura of three wins, or it would hide the fight.    // DROP: how long a new crown takes to come down
  var HEAD = { kancil: 9, rimau: 17 };   // whose head is in front of the feet, and by how much
  var ROOM = { crown: [10, 1.6], flame: [4, 2.4], ribbon: [3, 1], halo: [9, 2.6], sparks: [3, 1.5], rings: [2, 0] };
  function headOf(look) { return LC.HeroArt && LC.HeroArt.head(look) || [HEAD[look] || 0, LC.MobaArt.height[look]]; }   // [in front of the feet, over the ground]
  LC.MobaRise.head = headOf;
  function part01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function grown(since) { var k = part01(since / DROP); return 1 + 0.16 * Math.sin(k * PI) - (1 - k) * (1 - k); }   // a new aura shoots up, a little too far, and settles
  // which sheet and which picture of its loop. look: whose pictures the hero has now. still: it does not move
  LC.MobaRise.sheet = function (scene, style, kind, n, look, t, still) {
    if (LC.MobaRise.rainbow(n)) { kind = 'rainbow'; n = BIG; }
    var L = LC.MobaArt.auraLoop, count = L.frames[style], f = still ? 0 : Math.floor(t / 1000 / L.seconds[style] * count / (style === 'rings' ? 1 / (n + 1) : style === 'ribbon' && n > 1 ? 0.5 : 1)) % count;
    return { key: LC.MobaArt.auraSheet.apply(null, [scene].concat(wants(style, kind, n, look))), f: f, foot: L.foot };
  };
  function wants(style, kind, n, look) { return [style, kind, n, LC.MobaArt.height[look], look === 'rimau' ? 13 : 0, Math.round(headOf(look)[0] * 0.7)]; }
  // v3.127: the aura h gets with the next win, painted little by little before it is won
  LC.MobaRise.soon = function (scene, h) {
    var n = (h.rises || 0) + 1, bow = LC.MobaRise.rainbow(n);
    LC.MobaArt.auraSoon(scene, wants(h.look, bow ? 'rainbow' : LC.MobaRise.cat(h), bow ? BIG : n, LC.MobaMoves.look(h, h.actT)));
  };

  Object.assign(LC.MobaScene.prototype, {
    crownRoom: function (h) { var r = ROOM[h.look] || ROOM.crown; return h.rises ? r[0] + Math.min(BIG + 0.5, h.rises) * r[1] : 0; },   // px between a head and its health bar
    auraPic: function (name, x, y, depth, alpha, key, foot) {   // key: of its own sheet, instead of the atlas
      var im = this.auraIms[this.auraN] || (this.auraIms[this.auraN] = this.add.image(0, 0, key || 'moba', name)); this.auraN++;
      return im.setTexture(key || 'moba', name).setCrop().setOrigin(0.5, foot || (key ? LC.MobaArt.rainbowFeet : LC.MobaArt.anchor)[name]).setPosition(x, y).setDepth(depth).setAlpha(alpha).setFlipX(false).setScale(1).setVisible(true);
    },
    auraRest: function () { for (var i = this.auraN; i < this.auraIms.length; i++) this.auraIms[i].setVisible(false); },   // the pictures nobody needs in this frame
    // the shock: flat spikes that run outward over the ground, outside the ring of the team
    crownShock: function (g, x, y, n, G, dim, t) {
      var bow = G === R.rainbow, r = 15.5 + n * 2.2, k = bow ? 21 : 10 + n * 3, i, q, c, s, len, w = 1.9 / r;
      if (bow) this.bowGround(g, x, y, r * 1.15, dim, t); else g.fillStyle(G.color, 0.16 * dim).fillEllipse(x, y + 1, r * 2.3, r * 0.86);
      for (i = 0; i < k; i++) {
        q = i / k * PI * 2 + 0.2; c = Math.cos(q); s = Math.sin(q) * 0.42; len = (8 + n * 2.6) * (0.72 + 0.28 * Math.sin(t * 0.009 + i * 2.4)) * (i % 2 ? 1 : 0.62);
        var ax = x + Math.cos(q - w) * r, ay = y + 1 + Math.sin(q - w) * 0.42 * r, bx = x + Math.cos(q + w) * r, by = y + 1 + Math.sin(q + w) * 0.42 * r, ex = x + c * (r + len), ey = y + 1 + s * (r + len);
        g.fillStyle(0x1a1520, 0.28 * dim).fillTriangle(ax, ay + 1.4, bx, by + 1.4, ex, ey + 1.4);
        g.fillStyle(bow ? this.bowAt(i, t) : G.color, 0.95 * dim).fillTriangle(ax, ay, bx, by, ex, ey);
        g.fillStyle(bow ? 0xffffff : G.light, (bow ? 0.75 : 0.95) * dim).fillTriangle(ax * 0.7 + bx * 0.3, ay * 0.7 + by * 0.3, bx * 0.7 + ax * 0.3, by * 0.7 + ay * 0.3, x + c * (r + len * 0.6), y + 1 + s * (r + len * 0.6));
      }
    },
    bowAt: function (i, t) { return SEVEN[(i + Math.floor((this.calm ? 0 : t || 0) / 130)) % 7]; },   // colour i of the seven. They go round as time goes by
    // the rainbow round the feet: seven arcs that turn slowly, and seven thin rings of light inside each other
    bowGround: function (g, x, y, r, dim, t) {
      var i, j, q, a, pts, turn = this.calm ? 0.3 : t * 0.0011;
      for (i = 0; i < 7; i++) g.fillStyle(SEVEN[i], 0.1 * dim).fillEllipse(x, y + 1, r * 2.3 * (1 - i * 0.1), r * 0.86 * (1 - i * 0.1));
      for (i = 0; i < 7; i++) {
        pts = []; for (j = 0; j <= 4; j++) { q = turn + (i + j / 4 * 0.94) / 7 * PI * 2; a = r * 1.06; pts.push({ x: x + Math.cos(q) * a, y: y + 1 + Math.sin(q) * a * 0.38 }); }
        g.lineStyle(3.4, 0x1a1520, 0.3 * dim).strokePoints(pts, false); g.lineStyle(2.2, SEVEN[i], 0.95 * dim).strokePoints(pts, false);
      }
    },
    // who: the hero, or whose copy it is. dim: how clearly it shows. up: how far off the ground. way: where he looks. since: seconds since the last win
    aura: function (g, o, who, x, y, dim, time, vx, vy, up, way, since) {
      var bow = LC.MobaRise.rainbow(who.rises), n = bow ? BIG : who.rises, kind = LC.MobaRise.cat(who), G = LC.MobaRise.shade(kind, who.rises), style = who.look || 'crown', calm = this.calm, t = calm ? 900 : time + who.id * 517, still = calm || !LC.Display.preset().flicker, look = LC.MobaMoves.look(who, who.actT);
      if (!n) return;
      up = up || 0; if (since === undefined) since = 9;
      var tall = LC.MobaMoves.tall(who), big = look === 'rimau' ? 1 : 0, body = 13 + n * 1.5 + big * 13, side, b, i, u, turn, im, name;
      if (style !== 'crown') {
        var Q = LC.MobaRise.sheet(this, style, kind, who.rises, look, t, calm), size = calm ? 1 : grown(since), a = dim * part01(since * 5), left = (way || 1) < 0;
        if (bow) this.bowGround(g, x, y, 25 + big * 12, dim, t); else g.fillStyle(G.color, 0.16 * dim).fillEllipse(x, y + 1, 40 + n * 5 + big * 26, 15 + n * 2 + big * 8);
        this.auraPic('back' + Q.f, x, y - up, -4, a, Q.key, Q.foot).setScale(size * 0.4 + 0.6, size).setFlipX(left);
        this.auraPic('front' + Q.f, x, y - up, y + 0.9 + (up > 6 ? 80 : 0), a, Q.key, Q.foot).setScale(size * 0.4 + 0.6, size).setFlipX(left);
        this.auraMotes(o, x, y, n, G, dim, t, body, tall); return;
      }
      var own = bow ? LC.MobaArt.rainbow(this) : null;   // the rainbow's crown and bolts have their own sheet
      this.crownShock(g, x, y, n + big * 3, G, dim, t);
      // the bolts take turns: each comes down beside the shoulder and fades. On Low they stay. They lie behind everybody, so that no face is hidden in a fight
      for (side = -1; side <= 1; side += 2) for (b = 0; b < n; b++) {
        u = still ? 0.3 : t / 760 + b / n + (side > 0 ? 0.5 / n : 0); turn = Math.floor(u); u -= turn;
        name = (bow ? 'bolt' : 'aura_' + kind + '_bolt') + (((turn * 2 + b + (side > 0 ? 1 : 0)) % 3) + (b === 1 ? 3 : 0)) + (bow ? '_' + (turn * 3 + b * 2 + (side > 0 ? 1 : 0)) % 7 : '');
        im = this.auraPic(name, x + side * (body + [3, 11, 9][b]), y - up - tall * [0.98, 0.55, 1.24][b], -4, dim * (still ? 0.85 : u < 0.5 ? 1 : 1 - (u - 0.5) * 2), own).setFlipX(side < 0);
        if (!still && u < 0.16) im.setCrop(0, 0, im.frame.width, Math.max(1, im.frame.height * u / 0.16));
      }
      // the crown comes down on the head, and then floats over it
      var k = calm ? 1 : part01(since / DROP), fall = (1 - k) * (1 - k) * 34 - (k < 1 ? Math.sin(k * PI) * 3 : 0), cx = x + headOf(look)[0] * (way || 1) - Phaser.Math.Clamp((vx || 0) * 0.02, -2, 2), cy = y - up - headOf(look)[1] - 1.5 - fall + (calm ? 0 : Math.sin(t * 0.0034) * 0.8);
      this.auraPic(bow ? 'crown' + (calm ? 0 : Math.floor(t / 120) % 7) : 'aura_' + kind + '_crown' + n, cx, cy, y + 0.9 + (up > 6 ? 80 : 0), dim * part01(k * 3), own);
      if (!calm && since < 0.3) this.strikeDown(o, cx, y - up - tall - 3, G, dim * (1 - since / 0.3), Math.floor(since / 0.075));
      this.auraMotes(o, x, y, n, G, dim, t, body, tall);
    },
    auraMotes: function (o, x, y, n, G, dim, t, body, tall) {   // sparks that rise
      for (var i = 0, bow = G === R.rainbow, b = LC.Display.effectCount(2 + n * 2 + (bow ? 5 : 0)), u; i < b; i++) {
        u = (t * 0.0005 + i / b) % 1; o.fillStyle(bow ? SEVEN[i % 7] : i % 2 ? G.color : G.light, Math.sin(u * PI) * dim).fillRect(x + Math.sin(i * 2.4 + 1) * (body + 6) + Math.sin(t * 0.002 + i) * 1.5, y - 2 - u * (tall + 6), 1.2, 1.2);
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
      var h = v.h, G = LC.MobaRise.shade(LC.MobaRise.cat(h), h.rises), bow = G === R.rainbow, x = v.rx, y = v.ry, i, a; v.roseAt = this.m.t;
      if (bow) SEVEN.forEach(function (c, i) { this.ring(x, y, 4 + i * 3, 74 - i * 7, 0.85 - i * 0.06, c, 4, i ? 0 : 0.25); }, this);   // seven rings inside each other, red outside
      else { this.ring(x, y, 8, 46, 0.6, G.color, 5, 0.3); this.ring(x, y, 4, 30, 0.45, G.light, 3); }
      this.burst(x, y - 12, bow ? 35 : 20, bow ? SEVEN : [G.color, G.light, 0xffffff], bow ? 125 : 95);
      if (!this.calm) for (i = 0; i < (bow ? 21 : 12); i++) { a = i * 0.524; this.part(x + Math.cos(a) * 16, y + Math.sin(a) * 6, 0, -46 - (i % 3) * 18, 0, bow ? 1.05 : 0.75, bow ? SEVEN[i % 7] : i % 2 ? G.color : G.light, 2); }
      this.say('bangkitlah', mine ? 0 : h.team === this.side ? 3 : 2, x, y);
      this.ui.number('rise' + h.id + h.rises, x, y - 66 - this.crownRoom(h), mine ? G.text : bow ? 'Rainbow aura!' : 'Rises stronger!', bow ? 'up_rainbow' : 'up_' + LC.MobaRise.cat(h));
    },
    // 'trial': your small game begins. 'rose': it is over, for you or for somebody else
    playRise: function (e, who, mine) {
      var ui = this.ui;
      if (e.type === 'trial') { if (mine && !this.chief) ui.openTrial(e); return true; }
      if (e.type !== 'rose') return false;
      if (mine && !this.chief) ui.trialRose(e);
      if (e.won && e.rises === R.most && who) ui.announce(mine ? 'You have the Rainbow aura!' : who.name + ' has the Rainbow aura!', null, who.team);
      return true;
    }
  });
})(window.LC);
