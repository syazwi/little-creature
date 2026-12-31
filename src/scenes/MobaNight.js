/* Lima Pendekar, on screen: day and night (the rules are in moba-night.js). Dusk turns the land gold and then blue, the
 * torches and the towers shine further, the moon lies on the water, fireflies fill the Rimba, and the spirits of each side
 * come out. How dark it is follows from the time of the match alone. Half of the dark lies in the ground, so that whoever
 * stands on it, and every mark of danger, stays easy to see. With little graphics power, or reduced motion, it still gets dark, but nothing drifts. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, M = LC.MobaMap, N = D.night, ADD = 1, MUL = 2;   // Phaser's numbers for these ways of mixing light
  // [seconds from nightfall, how dark, the colour that lies over everything]. The last ones are counted from sunrise
  var NIGHT = 0xa3aee6, SOIL = 0xb6c0da, FALL = [[-10, 0, 0xffffff], [-6, 0.1, 0xffdca6], [-2, 0.45, 0xe8b0a6], [3, 1, NIGHT]], RISE = [[-6, 1, NIGHT], [-1, 0.5, 0xdcaabc], [3, 0.1, 0xffe0b4], [7, 0, 0xffffff]];
  function mix(a, b, k) { return [16, 8, 0].reduce(function (n, s) { var p = a >> s & 255, q = b >> s & 255; return n | Math.round(p + (q - p) * k) << s; }, 0); }
  function along(list, x) {
    for (var i = 1; i < list.length; i++) if (x < list[i][0]) { var a = list[i - 1], b = list[i], k = Math.max(0, (x - a[0]) / (b[0] - a[0])); return { dark: a[1] + (b[1] - a[1]) * k, color: mix(a[2], b[2], k) }; }
    var z = list[list.length - 1]; return { dark: z[1], color: z[2] };
  }
  function look(t) {   // dark: 0 by day to 1 at night
    var q = LC.MobaNight.at(t);
    if (q.on) return q.left < q.since ? along(RISE, -q.left) : along(FALL, q.since);
    return !q.first && q.since < 8 ? along(RISE, q.since) : along(FALL, -q.left);
  }
  LC.MobaDark = look;

  Object.assign(LC.MobaScene.prototype.beastLook, { mayang: { tex: 'moba', scale: 0.86, tall: 46, wide: 22 }, hutan: { tex: 'grave_zombie_0_0', scale: 1.4, tall: 35, wide: 19 } });
  var LIGHT = [0x63dfe6, 0x9fdc5c], SPARK = [[0x8ffcff, 0xd8f6ff], [0xb6f07a, 0xe6f59a]];
  // where the moon lies on the water, and how wide: open water, clear of the mangroves and the boats
  var MOONS = [[330, 40, 26], [88, 936, 24], [540, 936, 22]].concat(M.trees.filter(function (w) { return w[0] < M.w / 2 && w[3] > 50; }).map(function (w) { return [w[0] + 100, w[1] + 56, 18]; }));

  Object.assign(LC.MobaScene.prototype, {
    buildNight: function () {
      var self = this, i;
      this.dark = 0; this.darkWas = -1;
      this.shade = this.add.rectangle(-60, -60, M.w + 120, M.h + 120, 0xffffff).setOrigin(0).setDepth(1490).setBlendMode(MUL).setVisible(false);
      this.nightG = LC.MobaArt.quick(this.add.graphics(), this.zoom).setDepth(1495).setVisible(false);
      this.lamp = this.add.image(0, 0, 'glow').setTint(0xffd9a0).setDepth(1497).setBlendMode(ADD).setVisible(false);   // the light you carry
      this.mists = [];
      for (i = 0; i < 14; i++) this.mists.push({ x: (i % 2 ? 930 : 60) + (i >> 1) * 92, y: [70, 250, 470, 700, 890, 350, 610][i >> 1], n: i, im: self.add.image(0, 0, 'glow').setTint(i % 2 ? 0x9fbf9a : 0xa9cfe0).setDepth(1492).setScale(5.5, 1.5).setVisible(false) });
    },
    stepNight: function (g, time) {   // before anything else is drawn. g: under everybody's feet
      var q = this.m ? look(this.m.t) : { dark: 0, color: 0xffffff }, on = q.dark > 0, self = this, moving = !this.calm && LC.Display.preset().flicker, d;
      this.dark = d = q.dark;
      this.nightG.clear(); this.nightG.setVisible(on); this.shade.setVisible(on);
      if (on) this.shade.setFillStyle(q.color);
      var h = this.m && !this.chief && !this.finale && this.heroViews[this.watch], v = this.view;
      this.lamp.setVisible(on && !!h && h.h.hp > 0);
      if (this.lamp.visible) this.lamp.setPosition(h.rx || h.x, (h.ry || h.y) - 12).setAlpha(0.3 * d).setScale(2.1);
      if (Math.abs(d - this.darkWas) > 0.004) {   // lamps reach further in the dark
        this.darkWas = d; this.ground.setTint(mix(0xffffff, SOIL, d));
        this.fires.forEach(function (f) { f.setScale(0.9 + 0.75 * d); if (!moving) f.setAlpha(0.5 + 0.25 * d); });
        this.towerViews.forEach(function (w) { if (w.glowDay === undefined) w.glowDay = w.glow0; w.glow0 = w.glowDay * (1 + 0.5 * d); if (!w.hot && w.state < 2) w.glow.setScale(w.glow0); });
      }
      this.mists.forEach(function (q) {
        var x = q.x + (moving ? Math.sin(time / 9000 + q.n * 1.7) * 46 : 0), a = moving ? d * (0.13 + Math.sin(time / 4300 + q.n) * 0.04) : 0;
        q.im.setVisible(a > 0.01 && self.sees(x, q.y, 190)); if (q.im.visible) q.im.setPosition(x, q.y).setAlpha(a);
      });
      if (!on || !v) return;
      MOONS.forEach(function (q, n) {   // the moon, broken by the small waves
        if (!self.sees(q[0], q[1], 40)) return;
        for (var i = -3; i <= 3; i++) {
          var w = q[2] * Math.sqrt(1 - i * i / 9.6), off = moving ? Math.sin(time / 420 + i * 1.3 + n) * (1 + Math.abs(i) * 0.7) : i % 2 * 1.5;
          g.fillStyle(0xffffff, d * (0.75 - Math.abs(i) * 0.1)).fillRect(q[0] - w / 2 + off, q[1] + i * 2.6, w, 1.5);
        }
      });
      if (moving && Math.random() < 0.012 * d) this.say('jengkerik', 7, 0, 0, true);
    },

    // ------------------------------------------------------------------ the spirits
    // what lies on the ground under one: a pool of light under a princess, a shadow under a zombie, and the ring of the team that lives here
    spiritGround: function (g, v, b, age, fade, time) {
      var sea = b.kind === 'mayang', k = Math.min(1, age / 0.9), y = v.ry, still = this.calm, wave = still ? 0.4 : (time / 900 + b.id * 0.3) % 1;
      if (sea) {
        g.fillStyle(0x4aa7bd, 0.36 * fade * k).fillEllipse(v.rx, y + 1, 26, 10);
        g.lineStyle(1, 0xc4fbff, 0.7 * fade * (1 - wave)).strokeEllipse(v.rx, y + 1, 18 + wave * 22, 7 + wave * 8);
      } else {
        g.fillStyle(0x1a1520, 0.36 * fade).fillEllipse(v.rx, y + 1, 20, 7);
        if (age < 1.1) g.fillStyle(0x614430, 0.6).fillEllipse(v.rx, y, 32 - age * 9, 12);
      }
      g.lineStyle(1.3, D.teams[b.home].color, 0.8 * fade * k).strokeEllipse(v.rx, y + 1, 30, 12);
    },
    drawSpirit: function (v, b, age, fade, gone, time) {
      var sea = b.kind === 'mayang', L = this.beastLook[b.kind], spr = v.spr, t = b.actT, hit = b.act === 'attack' && t < 0.55, y = v.ry, up = 0, alpha = fade, sy = 1, key, k;
      if (sea) {
        k = Math.min(1, Math.max(0, age / 0.9)); up = 3 + (this.calm ? 0 : Math.sin(time / 420 + b.id) * 1.6) - (1 - k) * 22; alpha *= k;   // up out of the water
        key = 'mayang' + b.id % 3 + '_' + (hit ? t < 0.26 ? 4 : 5 : this.calm ? 0 : Math.floor(time / 210 + b.id) % 4);
        if (gone) up += (1 - fade) * 16;
        if (key !== v.key) { v.key = key; spr.setTexture('moba', key).setOrigin(25 / 54, LC.MobaArt.anchor[key]); }
      } else {
        key = 'grave_zombie_' + b.id % 8 + (age < 1 && !gone ? '_rise_' + Math.min(4, Math.floor(age * 5)) : hit ? '_2' : b.act === 'walk' ? '_' + Math.floor(t * (b.rush > this.m.t ? 13 : 5)) % 4 : '_0');
        if (gone) sy = Math.max(0.3, fade);
        if (key !== v.key) { v.key = key; spr.setTexture(key).setOrigin(0.5, 0.97); }
      }
      var wild = b.rush > this.m.t && !gone; var runs = wild && b.act === 'walk'; if (wild) this.rushTrail(this.nightG, v, b, time, runs);   // MobaSerbu.js. Bright while it runs, and dim round whoever it strikes: four of them would hide a hero in their light
      spr.setRotation(runs ? (b.fx < 0 ? -0.2 : 0.2) : 0).setPosition(v.rx, y + 2 - up).setDepth(y + 0.1).setFlipX(b.fx < 0).setScale(L.scale, L.scale * sy).setAlpha(Math.max(0, Math.min(1, alpha)));
      if (sea && spr.flipX) spr.setOrigin(29 / 54, spr.originY); else if (sea) spr.setOrigin(25 / 54, spr.originY);
      if (!v.halo) v.halo = this.add.image(0, 0, 'glow').setTint(LIGHT[b.home]).setBlendMode(ADD).setDepth(1496);
      v.halo.setVisible(true).setPosition(v.rx, y - 16 - up).setScale((sea ? 1.05 : 0.85) * (runs ? 1.4 : 1)).setAlpha((runs ? 0.6 : wild ? 0.14 : sea ? 0.42 : 0.3) * alpha * (this.calm ? 1 : 0.9 + Math.sin(time / 300 + b.id * 2) * 0.1));
    },
    sparkle: function (x, y, home, n) {   // light that drifts up
      for (var i = LC.Display.effectCount(this.calm ? Math.min(3, n) : n); i > 0; i--) this.part(x + (Math.random() - 0.5) * 20, y - Math.random() * 30, (Math.random() - 0.5) * 10, -22 - Math.random() * 40, 0, 0.7 + Math.random() * 0.6, SPARK[home][i % 2], i % 3 ? 1 : 2);
    },
    spiritRise: function (e) {   // true when it was one of these
      if (e.kind !== 'mayang' && e.kind !== 'hutan') return false;
      var home = e.kind === 'mayang' ? 0 : 1;
      this.say(home ? 'mayat' : 'puteri', 4, e.x, e.y);
      if (home) this.burst(e.x, e.y, 9, [0x614430, 0x8a7a4a], 46); else this.ring(e.x, e.y, 6, 34, 0.7, 0xa3f1ed, 2);
      this.sparkle(e.x, e.y, home, 7);
      return true;
    },
    skyTurns: function (e) {
      var ui = this.ui, self = this, side = this.side;
      if (e.is === 'soon') { this.say('senja', 0, 0, 0, true); if (!this.told) ui.announce('Night is coming…', null, 2); return; }
      if (e.is === 'night') {
        this.say('malam', 0, 0, 0, true);
        if (!this.told && this.m.t < D.times.dusk - 1) ui.announce(side ? 'Night! Sea spirits guard the River' : 'Night! Zombies guard the Rimba', null, 2);   // the third falls with the last dusk, which has its own words
        return;
      }
      this.say('fajar', 0, 0, 0, true);
      if (!this.told) ui.announce('Sunrise! The spirits are gone', null, 2);
      this.beastViews.forEach(function (v) { if (v.b.home !== undefined && self.sees(v.rx, v.ry, 20) && (v.hp > 0 || v.b.act === 'ko' && v.b.actT < 0.4)) self.sparkle(v.rx, v.ry, v.b.home, 12); });
    }
  });
})(window.LC);
