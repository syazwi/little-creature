/* Lima Pendekar, on screen: what Phases 2A and 2B added to scenes/Moba.js. The monsters of the jungle and the court, the lit
 * rings, the bushes and who can be seen in them, Kancil's running copy, and the look of the five new heroes' skills. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, M = LC.MobaMap, S = LC.Moba;
  function ease(a, b, k) { return a + (b - a) * k; }
  function part01(v) { return Math.max(0, Math.min(1, v)); }
  // the pictures exist already: the farm and the duel use them. tall is for the health bar, wide for the shadow
  var BEAST = {
    raptor: { tex: 'wild_raptor_0', scale: 1, tall: 36, wide: 26 }, zombie: { tex: 'grave_zombie_0_0', scale: 1.35, tall: 33, wide: 18 },
    siren: { tex: 'siren20_0_0', scale: 0.8, tall: 46, wide: 26 }, gergasi: { tex: 'dune_giant_0', scale: 0.8, tall: 88, wide: 62 }
  };
  // a band `len` long and `half` to each side, starting at (x, y) and pointing along (ux, uy)
  function band(x, y, ux, uy, len, half, tip) {
    var pts = [[0, -half], [len, -half]].concat(tip ? [[len + tip, 0]] : [], [[len, half], [0, half]]);
    return pts.map(function (p) { return { x: x + ux * p[0] - uy * p[1], y: y + uy * p[0] + ux * p[1] }; });
  }

  Object.assign(LC.MobaScene.prototype, {
    band: band, beastLook: BEAST,

    // ------------------------------------------------------------------ bushes: rows of tall grass, each at its own depth
    buildBushes: function () {
      var self = this;
      this.bushes = M.bushes.map(function (b) {
        var rows = [], n = Math.round(b[3] / 12), gap = b[3] / n;
        for (var i = 0; i < n; i++) { var key = LC.MobaLand.bush(b); rows.push(self.frame(b[0] + b[2] / 2, b[1] + (i + 1) * gap + 1, key).setFlipX(i % 2 === 1).setData('key', key)); }
        return { x: b[0] + b[2] / 2, y: b[1] + b[3] / 2, rows: rows, stir: 0, alpha: 1 };
      });
    },
    drawBushes: function (dt, time) {   // they part round you, and rustle when someone you can see walks through
      var self = this, m = this.m, watched = m ? m.heroes[this.watch] : null;
      this.bushes.forEach(function (b, i) {
        var on = self.sees(b.x, b.y, 60), mine = !!watched && watched.hp > 0 && watched.bush === i + 1, k = Math.min(1, dt * 9);
        b.alpha = ease(b.alpha, mine ? 0.62 : 1, k);
        var stir = !!m && on && m.heroes.some(function (h) { return h.bush === i + 1 && h.hp > 0 && h.act === 'walk' && (h.team === self.side || h.seen); });
        b.stir = ease(b.stir, stir ? 1 : 0, k);
        b.rows.forEach(function (r, n) { r.setVisible(on); if (on) r.setAlpha(b.alpha).setX(b.x + (b.stir > 0.03 ? Math.sin(time / 55 + n * 1.7) * 1.4 * b.stir : 0)); });
      });
    },

    // ------------------------------------------------------------------ monsters
    buildBeasts: function () {
      var self = this;
      this.limbs = [];   // the arms of the Kraken: MobaBoss.js
      this.beastViews = this.m.camps.map(function (b) {
        return { b: b, x: b.x, y: b.y, px: b.x, py: b.y, rx: b.x, ry: b.y, hp: 0, hurt: -99, hurtT: 0, born: -9, on: false, key: '',
          spr: self.add.image(b.x, b.y, (BEAST[b.kind].tex ? BEAST[b.kind] : BEAST.siren).tex).setOrigin(0.5, 0.97).setVisible(false) };   // the upper ring's picture changes with whoever is there: MobaBoss.js
      });
    },
    syncBeasts: function () {
      var m = this.m;
      this.beastViews.forEach(function (v) {
        var b = v.b;
        v.px = v.x; v.py = v.y; v.x = b.x; v.y = b.y;
        if (Math.abs(v.x - v.px) + Math.abs(v.y - v.py) > 40) { v.px = v.x; v.py = v.y; }
        if (b.hp > 0 && v.hp <= 0) { v.born = m.t; v.hurt = -99; }
        if (b.hp < v.hp && !b.homeward) v.hurt = m.t;
        v.hp = b.hp;
      });
    },
    beastFrame: function (b, age, time) {
      var t = b.actT, hit = b.act === 'attack';   // the Gergasi has his own: MobaClub.js
      if (b.kind === 'raptor') return 'wild_raptor_' + (hit && t < 0.45 ? 3 : b.act === 'walk' ? [0, 1, 0, 2][Math.floor(t * 8) % 4] : 0);
      if (b.kind === 'zombie') return 'grave_zombie_' + b.id % 8 + (age < 1 ? '_rise_' + Math.min(4, Math.floor(age * 5)) : hit && t < 0.45 ? '_2' : b.act === 'walk' ? '_' + Math.floor(t * 5) % 4 : '_0');
      if (b.kind === 'siren') return 'siren20_' + b.id % 3 + '_' + (hit && t < 0.45 ? 2 : Math.floor(time / 250 + b.id) % 3);
    },
    drawBeasts: function (g, o, a, dt, time) {
      var self = this, m = this.m;
      LC.MobaBossArt.more(this, 1, true);   // when a boss is on its way: one of its pictures now and then
      this.drawLimbs(g, o, dt);
      this.beastViews.forEach(function (v) {
        var b = v.b, L = BEAST[b.kind], boss = !L.tex, spr = v.spr, gone = b.hp <= 0, fade = gone ? b.act === 'ko' && !(boss && b.off) ? 1 - b.actT / (boss ? 1.5 : 0.6) : 0 : 1, age = m.t - v.born;
        v.rx = ease(v.px, v.x, a); v.ry = ease(v.py, v.y, a);
        v.on = fade > 0 && self.sees(v.rx, v.ry, boss ? 90 : 50);
        spr.setVisible(v.on);
        if (!v.on) { if (v.club) v.club.setVisible(false); if (v.halo) v.halo.setVisible(false); return; }
        var y = v.ry, up = 0, sx = 1, sy = 1, alpha = fade;
        if (boss) self.drawBoss(g, o, v, b, dt, time, gone);
        else if (b.kind === 'siren') {   // they fly in, then hover over a small pool of light
          var wave = (time / 740 + b.id * 0.3) % 1, k = part01(age / 0.9);
          up = 5 + Math.sin(time / 380 + b.id) * 2 + (1 - k) * (1 - k) * 90; alpha *= k;
          g.fillStyle(0x509aab, 0.28).fillEllipse(v.rx, y, 30, 12); g.lineStyle(1, 0xa3f1ed, 0.6 * (1 - wave)).strokeEllipse(v.rx, y, 24 + wave * 20, 9 + wave * 8);
        } else if (b.home !== undefined) self.spiritGround(g, v, b, age, fade, time);   // the night's own: MobaNight.js
        else {
          g.fillStyle(0x1a1520, 0.34 * fade).fillEllipse(v.rx, y + 1, b.asleep ? 84 : L.wide, L.wide * 0.32);
          if (b.kind === 'zombie' && age < 1) g.fillStyle(0x614430, 0.5).fillEllipse(v.rx, y, 30 - age * 9, 11);
          else alpha *= part01(age / 0.5);
        }
        if (b.asleep) {
          for (var n = 0; n < 2; n++) {   // Z z
            var p = (time / 2600 + n * 0.5) % 1, zx = v.rx - 16 + p * 12, zy = y - 50 - p * 24, q = 3 + p * 3;
            o.lineStyle(1.6, 0xfff6dd, Math.sin(p * Math.PI)).beginPath(); o.moveTo(zx - q, zy - q); o.lineTo(zx + q, zy - q); o.lineTo(zx - q, zy + q); o.lineTo(zx + q, zy + q); o.strokePath();
          }
        }
        if (gone) { sy = Math.max(0.3, fade); alpha = Math.min(1, fade * 1.6); }
        var wide = L.wide || 90;
        if (S.effect(b, 'slow')) g.lineStyle(1.5, 0x9fc4ff, 0.8).strokeEllipse(v.rx, y + 1, wide + 8, wide * 0.4 + 4);
        if (self.ui.lock === b.id && !gone) g.lineStyle(2, 0xffd166, 1).strokeEllipse(v.rx, y + 1, wide + 12, wide * 0.45 + 6);
        if (boss) { self.fade(v, dt); return; }
        self.plain(v);
        if (b.kind === 'gergasi') { self.drawGiant(g, o, v, b, L.scale, dt, time, alpha, gone); self.fade(v, dt); return; }
        if (b.home !== undefined) { self.drawSpirit(v, b, age, fade, gone, time); self.fade(v, dt); return; }
        var key = self.beastFrame(b, age, time);
        if (key !== v.key) { v.key = key; spr.setTexture(key); }
        spr.setPosition(v.rx, y + 2 - up).setDepth(y + 0.1).setFlipX(b.fx < 0).setAlpha(part01(alpha));
        spr.setScale(L.scale * sx, L.scale * sy);
        self.fade(v, dt);
      });
    },
    // ------------------------------------------------------------------ the ground shakes when the Gergasi wakes
    // The shock runs outward over the whole map, so everybody feels it: hard beside him, softer and a little later far away
    quake: function (x, y) {
      this.quakes.push({ x: x, y: y, t: 0, felt: 0, cracks: this.splits(12, 30, 16, 3, 5, 1.2) });
      this.cheerUntil = Math.max(this.cheerUntil, this.time.now + 1100);   // the crowd jumps up
      this.say('gempa', 0, 0, 0, true);
    },
    crack: function (x, y, r) { if (this.quakes.length < 12) this.quakes.push({ x: x, y: y, t: 1.4, felt: 1, small: true, open: 0, cracks: this.splits(8, 3, 5, Math.round(r / 14), 3, 0.7) }); },   // only here, and sooner gone
    splits: function (many, from, more, least, extra, thick) {   // cracks in the ground, running outward
      var cracks = [], i;
      function split(x0, y0, a, n, wide) {   // it zigzags as it goes, and one in two forks
        var pts = [[x0, y0]], way = Math.random() < 0.5 ? 1 : -1;
        for (var j = 0; j < n; j++) {
          var b = a + way * (0.35 + Math.random() * 0.55), r = 5 + Math.random() * 7, p = pts[j]; way = -way;
          pts.push([p[0] + Math.cos(b) * r, p[1] + Math.sin(b) * r * 0.8]);
          if (wide > 1 && j === 1 && Math.random() < 0.6) split(pts[2][0], pts[2][1], a + way * 0.8, 3, 0.8);
        }
        cracks.push({ pts: pts, w: wide });
      }
      for (i = 0; i < many; i++) { var turn = Math.PI * 2 / many, a = i * turn + (Math.random() - 0.5) * turn * 0.7, r = from + Math.random() * more; split(Math.cos(a) * r, Math.sin(a) * r * 0.8, a, least + Math.floor(Math.random() * extra), thick + Math.random() * 0.8); }
      return cracks;
    },
    drawQuakes: function (g, dt) {
      var n = 0, w = this.view;
      for (var i = 0; i < this.quakes.length; i++) {
        var q = this.quakes[i], far = Math.max(0, Math.hypot(w.x + w.w / 2 - q.x, w.y + w.h / 2 - q.y) - 90), k = q.t / 0.95, near = 1 - part01(far / 620), j;
        q.t += dt;
        if (q.t > 4.5) continue;
        this.quakes[n++] = q;
        if (this.sees(q.x, q.y, 110)) { this.drawCracks(g, q); if (q.slabs) this.drawSlabs(g, q); }
        if (q.small) { q.open += dt; continue; }
        if (k < 1) { g.lineStyle(3 + 9 * (1 - k), 0xfff0c8, 0.4 * (1 - k)).strokeCircle(q.x, q.y, 20 + k * 860); g.lineStyle(2, 0x6b4a30, 0.35 * (1 - k)).strokeCircle(q.x, q.y, 10 + k * 846); }
        if (!q.felt && q.t * 900 >= far) { q.felt = q.t; this.shake(4.5 + 5 * near, 850 + 450 * near); }
        var left = q.felt ? 1 - (q.t - q.felt) / (0.8 + 0.5 * near) : 0;
        if (left <= 0) continue;
        for (j = LC.Display.effectCount(this.calm ? 1 : 6); j > 0; j--) if (Math.random() < 0.75 * left) this.part(w.x + Math.random() * w.w, w.y + Math.random() * w.h, (Math.random() - 0.5) * 24, -60 - 70 * left * Math.random(), 460, 0.26 + Math.random() * 0.14, [0x5b3c30, 0x8a5f3f, 0xf0dcb4][j % 3], Math.random() < 0.6 ? 2 : 1);   // pebbles hop
        if (Math.random() < 0.3 * left) this.puff(w.x + Math.random() * w.w, w.y + Math.random() * w.h, 0, -8, 3, 13, 0.7, 0.32);
      }
      this.quakes.length = n;
    },
    drawCracks: function (g, q) {
      var grow = part01(q.small ? q.open / 0.12 : q.t / 0.4), a = part01((4.5 - q.t) / 1.4);
      q.cracks.forEach(function (c) {
        var pts = c.pts, show = grow * (pts.length - 1);
        for (var i = 0; i < show; i++) {
          var p = pts[i], r = pts[i + 1], k = Math.min(1, show - i), w = c.w * (1 - i / pts.length);
          g.lineStyle(1 + 1.7 * w, 0x8a6440, 0.8 * a).lineBetween(q.x + p[0], q.y + p[1], q.x + ease(p[0], r[0], k), q.y + ease(p[1], r[1], k));
          g.lineStyle(0.5 + 0.8 * w, 0x3d281c, 0.95 * a).lineBetween(q.x + p[0], q.y + p[1], q.x + ease(p[0], r[0], k), q.y + ease(p[1], r[1], k));
        }
      });
    },
    tread: function (x, y) {   // each heavy step, for those who are close
      var w = this.view, d = Math.hypot(w.x + w.w / 2 - x, w.y + w.h / 2 - y);
      if (d < 200) this.shake(2.2 * (1 - d / 260), 130);
      this.puffsAt(x, y + 1, 3, 34, 6, 0.4, 0.4); this.say('tread', 5, x, y);
    },

    // the court's rings light up for the 10 seconds before a monster comes: gold on the floor, and on the minimap
    lit: function () {
      var m = this.m, out = [];
      m.camps.forEach(function (b) {
        var C = D.camps[b.kind];
        if (C.court === undefined || b.hp > 0 || b.off || !b.warned || m.t > b.back || out.some(function (q) { return q.kind === b.kind; })) return;
        out.push({ x: M.court.rings[C.court].x, y: M.court.rings[C.court].y, kind: b.kind, left: part01((b.back - m.t) / D.warn) });
      });
      return out;
    },
    drawLit: function (g, time) {
      var self = this, n = 0;
      if (!this.finale) this.lit().forEach(function (q) {
        if (!self.sees(q.x, q.y, 70)) return;
        var R = M.court.r, p = 0.6 + Math.sin(time / 150) * 0.25;
        g.fillStyle(0xffd166, 0.1 + p * 0.14).fillEllipse(q.x, q.y, R * 2, R * 1.68); g.lineStyle(3.4, 0xffd166, 0.55 + p * 0.45).strokeEllipse(q.x, q.y, R * 2, R * 1.68);
        g.lineStyle(2, 0xfff2c8, 0.9).strokeEllipse(q.x, q.y, R * 2 * q.left, R * 1.68 * q.left);
        if (Math.random() < 0.35) { var a = Math.random() * 6.28; self.part(q.x + Math.cos(a) * R, q.y + Math.sin(a) * R * 0.84, 0, -30, 0, 0.7, Math.random() < 0.5 ? 0xffd166 : 0xfff2c8, 1); }
        var im = self.signs[n++] || (self.signs[n - 1] = self.add.image(0, 0, 'moba', 'ic_siren').setDepth(1690));   // whoever it is
        var top = q.y - R * 0.84 - 6; self.over.fillStyle(0x211a2c, 0.85).fillCircle(q.x, top, 15); self.over.lineStyle(2, 0xffd166, 1).strokeCircle(q.x, top, 15);
        im.setFrame('ic_' + q.kind).setPosition(q.x, top).setVisible(true).setDepth(2001);
      });
      for (; n < this.signs.length; n++) this.signs[n].setVisible(false);
    },

    // ------------------------------------------------------------------ things a skill leaves on the ground that need a picture
    syncDecals: function () {
      var self = this, m = this.m;
      m.zones.forEach(function (z) {
        var d = self.decals.get(z.id);
        if (!d) { d = { z: z, x: z.x, y: z.y, ims: [] }; self.decals.set(z.id, d); self.newZone(z); }
        d.px = d.x; d.py = d.y; d.x = z.x; d.y = z.y; d.seen = m.n;
        if (d.ims.length) return;
        if (z.copy) { var who = (S.find(m, z.by) || { kind: 'kancil' }).kind + '_walk0'; d.ims.push(self.add.image(z.x, z.y, 'moba', who).setOrigin(0.5, LC.MobaArt.anchor[who])); }   // a mixed hero runs as itself
        else if (LC.MobaCast.skills[z.kind]) { if (LC.MobaCast.skills[z.kind].decal) LC.MobaCast.skills[z.kind].decal.call(self, d, z); }
        else if (z.kind === 'pusaran') self.putingNew(d, z);
        else if (z.kind === 'buaya' && z.wait <= 0) for (var i = 0; i < 4; i++) d.ims.push(self.add.image(z.x + z.ax * (18 + i * 29), z.y + z.ay * (18 + i * 29) + 6, 'moba', 'croc').setOrigin(0.5, 0.8).setFlipX(z.ax < 0));
      });
      this.decals.forEach(function (d, id) { if (d.seen === m.n) return; self.decals.delete(id); d.ims.forEach(function (im) { im.destroy(); }); if (d.z.kind === 'pusaran') self.putingEnds(d.z); });
    },
    drawDecals: function (g, a, time) {
      var self = this, m = this.m;
      this.copies.length = 0;
      this.decals.forEach(function (d) {
        var z = d.z, ours = z.team === self.side, k = ours && z.by !== self.myId ? 0.6 : 1, x = ease(d.px, d.x, a), y = ease(d.py, d.y, a);
        if (z.copy) {   // to the other team it looks exactly like him; his own team sees through it
          var im = d.ims[0], owner = S.find(m, z.by), on = self.sees(x, y, 40), T = D.teams[z.team];
          im.setVisible(on).setPosition(x, y + 2).setDepth(y + 0.2).setFlipX(z.vx < 0).setFrame(LC.MobaMoves.frame(owner ? owner.kind : 'kancil', 'walk', time / 1000)).setAlpha(ours ? 0.55 : 1);
          if (!on) return;
          g.fillStyle(0x1a1520, 0.34).fillEllipse(x, y + 1, 22, 8); g.lineStyle(1.8, T.color, ours ? 0.4 : 0.95).strokeEllipse(x, y + 1, 26, 11);
          if (owner && owner.rises) self.aura(g, self.over, owner, x, y, ours ? 0.4 : 0.85, time, z.vx, z.vy, 0, z.vx < 0 ? -1 : 1);   // or everyone would know which one is real
          if (!ours) { g.fillStyle(T.color, 1).fillCircle(x, y + 7, 2.4); self.copies.push({ on: true, rx: x, ry: y, tag: 10, h: { id: 0, team: z.team, kind: owner.kind, look: owner.look, mix: owner.mix, hp: z.hp, max: owner.max, shield: 0, level: z.level, rises: owner.rises, name: owner.name } }); }
          return;
        }
        if (LC.MobaCast.skills[z.kind]) { if (d.ims.length) LC.MobaCast.skills[z.kind].draw.call(self, d, x, y, k, time); return; }
        if (z.kind === 'pusaran') { self.putingMove(d, x, y, k, time); return; }
        d.ims.forEach(function (im, i) { var up = part01((D.heroes.kancil.skills[2].track - z.left) * 7 - i * 0.7) * part01(z.left * 5); im.setDepth(im.y - 4).setAlpha(up * k).setScale(1, 0.4 + up * 0.6); });
      });
    },
    drawLeft: function (g, z, k, foe, time) {   // what lies on the ground after a new skill has landed. true when it was one of these
      var i, a, q;
      if (z.kind === 'buaya') {
        var end = band(z.x, z.y, z.ax, z.ay, z.len, z.r * 0.8);
        g.fillStyle(0x2f7f92, 0.62 * k * part01(z.left * 4)).fillPoints(end, true); g.lineStyle(1.6, foe ? 0xff4a3c : 0xa8f0e8, 0.7 * k * part01(z.left * 4)).strokePoints(end, true);
        return true;
      }
      if (z.kind === 'pusaran') { this.putingGround(g, z, k, foe, time); return true; }
      if (z.kind !== 'ribut') return false;
      g.fillStyle(0x2f3c6c, 0.42 * k).fillCircle(z.x, z.y, z.r); g.lineStyle(2.4, foe ? 0xff4a3c : 0x9fc4ff, 0.95 * k).strokeCircle(z.x, z.y, z.r);
      for (i = 0; i < 4; i++) this.over.fillStyle(i % 2 ? 0x7f8fbc : 0x56648f, 0.62 * k).fillEllipse(z.x - 30 + i * 20 + Math.sin(time / 300 + i) * 4, z.y - 62 + (i % 2) * 6, 40, 17);   // the cloud it falls from
      if (Math.random() < 0.9 * k) { a = Math.random() * 6.28; q = Math.sqrt(Math.random()) * z.r; var ry = z.y + Math.sin(a) * q; this.parts.push({ x: z.x + Math.cos(a) * q + 12, y: ry - 50, vx: -70, vy: 330, g: 0, t: 0, life: 0.15, c: 0xd8ecff, s: 1, tall: 7 }); }
      for (i = 0; i < 5; i++) { a = time / 170 + i * 1.26; q = z.r * (0.3 + (i % 3) * 0.28); g.lineStyle(2, i % 2 ? 0xffffff : 0xa8ccf0, 0.6 * k).beginPath(); g.arc(z.x, z.y, q, a, a + 0.9); g.strokePath(); }
      if (Math.floor(time / 90) % 5 === z.id % 5) {   // a small flash of lightning. Never the whole screen
        a = z.id * 1.7 + Math.floor(time / 450) * 2.4; q = z.r * 0.55; var x = z.x + Math.cos(a) * q, y = z.y + Math.sin(a) * q * 0.8;
        this.over.lineStyle(2, 0xfff0a0, 0.95 * k).beginPath(); this.over.moveTo(x + 3, y - 44); this.over.lineTo(x - 4, y - 24); this.over.lineTo(x + 3, y - 22); this.over.lineTo(x - 2, y); this.over.strokePath();
      }
      if (Math.random() < 0.7 * k) { a = Math.random() * 6.28; q = Math.sqrt(Math.random()) * z.r; this.part(z.x + Math.cos(a) * q, z.y + Math.sin(a) * q - 8, -Math.sin(a) * 90, Math.cos(a) * 60, 0, 0.35, Math.random() < 0.5 ? 0xffffff : 0xa8ccf0, Math.random() < 0.4 ? 2 : 1); }
      return true;
    },

    // ------------------------------------------------------------------ marks on heroes
    marks: function (g, o, v, time, dt) {
      var h = v.h, x = v.rx, y = v.ry, self = this, m = this.m;
      if (h.dash && (h.dash.slot !== undefined || h.kind === 'belalang' && h.act === 'cast') && (v.echoT = (v.echoT || 0) - dt) <= 0) { v.echoT = 0.034; this.echo(v); }
      if (S.effect(h, 'fury')) {   // Janji Pendekar
        g.fillStyle(0xf2802f, 0.32).fillEllipse(x, y + 1, 38, 17); g.lineStyle(2.4, 0xffc94a, 0.75 + Math.sin(time / 70) * 0.25).strokeEllipse(x, y + 1, 38, 17);
        for (var f = 0; f < 2; f++) this.part(x + (Math.random() - 0.5) * 22, y - Math.random() * 6, 0, -44, 0, 0.45, Math.random() < 0.5 ? 0xffd166 : 0xf2802f, Math.random() < 0.4 ? 2 : 1);
      }
      this.tigerLight(g, v, x, y, time);
      if (S.effect(h, 'shown') && h.team !== this.side) o.lineStyle(1.6, 0xffd166, 0.9).strokeCircle(x, y - LC.MobaMoves.tall(h) - 2 - this.crownRoom(h), 4 + Math.sin(time / 120));
      if (S.effect(h, 'run') && h.act === 'walk' && Math.random() < 0.5) this.part(x - h.fx * 8, y - 3 - Math.random() * 14, -h.fx * 60, -h.fy * 40, 0, 0.25, 0xffe08a, 1);
      if (m.t < m.cheer[h.team]) this.bossSpark(h, x, y);
      if (h.hold && h.root > 0) {   // Kunci: a chain between the two
        var u = S.find(m, h.hold), w = u && u.type === 'hero' ? this.heroViews[u.id - 1] : null;
        if (w) for (var i = 1; i < 6; i++) { var k = i / 6; o.lineStyle(1.6, i % 2 ? 0xffd166 : 0xfff2c8, 1).strokeCircle(ease(x, w.rx, k), ease(y, w.ry, k) - 14, 2.6); }
        if (w && Math.random() < 0.3) self.part(w.rx + (Math.random() - 0.5) * 16, w.ry - 8 - Math.random() * 16, 0, -20, 0, 0.35, 0xffd166, 1);
      }
    },
    // Harimau Cahaya: how Pelita turns into the tiger and back, and the light round it. The gold ring on the ground gets shorter
    // until the time is up. It is counted here, because a guest is only told that there is a tiger
    tigerLight: function (g, v, x, y, time) {
      var h = v.h, T = S.tiger(h), cat = !!T && LC.MobaMoves.look(h, h.actT) !== h.kind, on = !!T, last = on && S.spec(h).skills[2].tiger, age = on ? this.m.t - v.tigerAt : 0, i, a, quiet = h.team === this.side && h.id !== this.myId;
      if (on && !cat && Math.random() < 0.9) { a = Math.random() * 6.28; this.part(x + Math.cos(a) * 34, y - 14 + Math.sin(a) * 26, -Math.cos(a) * 120, -Math.sin(a) * 92, 0, 0.26, Math.random() < 0.5 ? 0xffffff : 0xffd166, 2); }   // the light gathers
      if (cat !== !!v.cat) {
        v.cat = cat;
        if (cat) {
          this.say('auman', h.id === this.myId ? 0 : 1, x, y); this.ring(x, y - 12, 8, 62, 0.5, 0xffe8a0, 6, 0.5); this.ring(x, y - 12, 4, 38, 0.34, 0xffffff, 4, 0.5); this.burst(x, y - 14, quiet ? 18 : 34, [0xffffff, 0xffe8a0, 0xffc94a], 130);
          if (h.id === this.myId) { this.shake(3, 200); if (!this.calm) this.cameras.main.flash(120, 255, 240, 200); }
        } else if (h.hp > 0) { this.say('padam', h.id === this.myId ? 0 : 3, x, y); this.ring(x, y - 12, 34, 8, 0.32, 0xffe8a0, 4, 0.4); this.burst(x, y - 14, 18, [0xffffff, 0xffe8a0, 0xffc94a], 70); }   // Pelita again
      }
      if (!cat) return;
      var left = part01(1 - age / last), ending = last - age < 1.5, pts = [], n = Math.max(2, Math.ceil(26 * left));
      g.fillStyle(0xffe08a, (ending ? 0.16 + 0.12 * Math.sin(time / 60) : 0.26) * (quiet ? 0.7 : 1)).fillEllipse(x, y + 1, 66, 27);
      for (i = 0; i <= n; i++) { a = -Math.PI / 2 + Math.PI * 2 * left * i / n; pts.push({ x: x + Math.cos(a) * 29, y: y + 1 + Math.sin(a) * 11.5 }); }
      g.lineStyle(2.2, 0xffc94a, 0.95).strokePoints(pts, false);
      if (Math.random() < 0.55) this.part(x + (Math.random() - 0.5) * 46, y - 4 - Math.random() * 26, -h.fx * 14, -26, 0, 0.55, Math.random() < 0.5 ? 0xfff6c8 : 0xffc94a, Math.random() < 0.35 ? 2 : 1);
    },
    echo: function (v) {   // a fading picture of where a dash has just been
      if (this.echoes.length > 20) return;
      var s = v.spr, im = this.echoPool.pop() || this.add.image(0, 0, 'moba', s.frame.name);
      im.setFrame(s.frame.name).setOrigin(s.originX, s.originY).setPosition(s.x, s.y).setScale(s.scaleX, s.scaleY).setRotation(s.rotation).setFlipX(s.flipX).setDepth(s.depth - 0.5).setTintFill(D.teams[v.h.team].color).setVisible(true);
      this.echoes.push({ im: im, t: 0 });
    },
    drawEchoes: function (dt) {
      var n = 0;
      for (var i = 0; i < this.echoes.length; i++) {
        var e = this.echoes[i]; e.t += dt;
        if (e.t >= 0.24) { e.im.setVisible(false); this.echoPool.push(e.im); continue; }
        e.im.setAlpha(0.42 * (1 - e.t / 0.24)); this.echoes[n++] = e;
      }
      this.echoes.length = n;
    },

    // ------------------------------------------------------------------ the new skills, as they are used
    streaks: function (x, y, ux, uy, n, colors, speed, wide) {   // fast lines along a direction
      n = LC.Display.effectCount(n);
      for (var i = 0; i < n; i++) { var s = (Math.random() - 0.5) * wide, q = speed * (0.6 + Math.random() * 0.6); this.part(x - uy * s, y + ux * s, ux * q, uy * q, 0, 0.2 + Math.random() * 0.16, colors[i % colors.length], i % 2 ? 2 : 1); }
    },
    castMore: function (id, e, who, quiet) {
      var x = e.x, y = e.y, n = quiet ? 0.5 : 1, i, a;
      if (id === 'libas') { this.sweep(x, y - 6, 40, Math.atan2(e.ay, e.ax) - 1, 6.6, 0.34, 0xffc65c, 0.86); this.ring(x, y - 4, 20, 40, 0.34, 0xfff2c8, 2, 0.2); }
      else if (id === 'sapu') this.sweep(x, y, 42, Math.atan2(e.ay, e.ax) - 1.5, 6.2, 0.36, 0xc98a4a, 0.7);
      else if (id === 'janji') { this.ring(x, y - 10, 6, 48, 0.55, 0xf2802f, 5, 0.35); this.ring(x, y - 10, 2, 30, 0.4, 0xffd166, 4, 0.4); this.burst(x, y - 12, 30 * n, [0xffd166, 0xf2802f, 0xfff2c8], 110); }
      else if (id === 'percik') this.burst(x + e.ax * 12, y - 14 + e.ay * 12, 10 * n, [0xffb347, 0xfff6c8], 60);
      else if (id === 'suluh') {
        var to = S.find(this.m, e.on) || who;
        for (i = 0; i < 12; i++) this.part(ease(x, to.x, i / 12), ease(y, to.y, i / 12) - 16, 0, -10 - i, 0, 0.25 + i * 0.03, i % 2 ? 0x8fe388 : 0xffe9a8, i % 3 ? 1 : 2);
        this.ring(to.x, to.y - 10, 8, 28, 0.55, 0x5fc46a, 4, 0.35);
      } else if (id === 'sergap') { this.burst(x, y, 10 * n, [0xffe8a0, 0xffffff, 0xe6c583], 60); this.ring(x, y, 4, 24, 0.26, 0xffe8a0, 3); }
      else if (id === 'cahaya') {
        this.ring(x, y, 12, 110, 0.7, 0xfff2c8, 7, 0.42); this.ring(x, y, 6, 82, 0.55, 0x9fc4ff, 4, 0.2);
        for (i = 0; i < 22 * n; i++) { a = i * 2.4; this.part(x + Math.cos(a) * i * 4.6, y + Math.sin(a) * i * 4.6, 0, -34, 0, 0.7, i % 2 ? 0xffd166 : 0xffffff, i % 3 ? 1 : 2); }
      } else if (id === 'lompat') { this.burst(x, y, 8 * n, [0xb98757, 0xe6c583], 50); this.ring(x, y, 4, 18, 0.25, 0xe6c583, 2); }
      else if (id === 'bayang') { this.ring(x, y - 8, 6, 26, 0.4, 0xc6b8dc, 4); this.burst(x, y - 10, 22 * n, [0xe9e2f4, 0xc6b8dc, 0x8d7fb4], 60); }
      else if (id === 'kunci') { var u = S.find(this.m, e.on); if (u) { this.ring(u.x, u.y - 12, 26, 9, 0.3, 0xffd166, 4); this.burst(u.x, u.y - 14, 12 * n, [0xffd166, 0xffffff], 70); } }
      else if (id === 'tiupan') this.streaks(x + e.ax * 10, y - 12 + e.ay * 10, e.ax, e.ay, 16 * n, [0xffffff, 0xa8d0ff], 300, 26);
      else if (id === 'pusaran') this.ring(x, y, 6, 28, 0.35, 0xd8ecff, 3);
      else if (id === 'ribut') this.ring(e.tx, e.ty, 55, 14, 0.3, 0x5f86c8, 5, 0.25);
    },
    burstMore: function (e, me, near) {   // where a new skill lands. true when it was one of these
      var x = e.x, y = e.y, r = near ? 1 : 3, i;
      switch (e.kind) {
        case 'libas': for (i = 0; i < 14; i++) { var a = i * 0.45; this.part(x + Math.cos(a) * 20, y - 6 + Math.sin(a) * 16, Math.cos(a + 1.2) * 130, Math.sin(a + 1.2) * 100, 0, 0.22, i % 2 ? 0xffffff : 0xffe9a8, 2); } break;
        case 'sapu': for (i = 0; i < 12; i++) this.part(x + Math.cos(i * 0.52) * 30, y + Math.sin(i * 0.52) * 22, Math.cos(i * 0.52) * 60, Math.sin(i * 0.52) * 40 - 20, 120, 0.4, i % 2 ? 0x8a5f3f : 0xfff2d8, 2); break;
        case 'lompat': this.say('stamp', r, x, y); this.ring(x, y, 6, e.r, 0.34, 0xfff2d8, 5, 0.4); this.burst(x, y, 18, [0x8a5f3f, 0x6a4632, 0xfff2d8], 100); break;
        case 'sergap': this.say('stamp', r, x, y); this.ring(x, y, 6, e.r + 4, 0.34, 0xffe8a0, 5, 0.45); this.burst(x, y - 4, 20, [0xffffff, 0xffc94a, 0xffe8a0], 120); if (near) this.shake(2.5, 140); break;
        case 'bayang': this.say('poof', r, x, y); this.ring(x, y - 6, 6, e.r, 0.4, 0x8d7fb4, 6, 0.5); this.burst(x, y - 8, 26, [0xe9e2f4, 0xc6b8dc, 0x8d7fb4], 100); break;
        case 'buaya': this.say('splash', r, x, y); for (i = 0; i < 5; i++) { var q = 12 + i * 26, bx = x + e.ax * q, by = y + e.ay * q; this.ring(bx, by, 4, 22, 0.35 + i * 0.04, 0xbfe8ee, 3); this.burst(bx, by - 4, 8, [0xd8fbff, 0x8fdbe0, 0x6a9a58], 90); } if (near) this.shake(3, 160); break;
        case 'ayunan': this.clubRound(x, y, e.r); if (near) this.shake(4, 200); break;
        case 'hentak': this.clubLands(x, y, e.r, near); break;
        default: return false;
      }
      return true;
    },

    // ------------------------------------------------------------------ a teammate's ping, on the ground
    drawPings: function (g, time) {
      var self = this, m = this.m, n = 0, U = LC.MobaUIScene;
      m.pings.forEach(function (p) {
        var age = m.t - p.t;
        if (p.team !== self.side || age > D.ping.last || !self.sees(p.x, p.y, 40)) return;
        var c = U.PING[p.kind], w = (time / 800) % 1, fade = Math.min(1, D.ping.last - age), im = self.pingIms[n++] || (self.pingIms[n - 1] = self.add.image(0, 0, 'moba', 'ic_ping_attack').setDepth(1700));
        g.lineStyle(2.4, c, fade * (1 - w)).strokeEllipse(p.x, p.y, 20 + w * 50, (20 + w * 50) * 0.7); g.lineStyle(2, c, fade).strokeEllipse(p.x, p.y, 24, 17);
        im.setFrame(U.PING_ICON[p.kind]).setPosition(p.x, p.y - 46 + Math.sin(time / 180) * 3 - (age < 0.2 ? (0.2 - age) * 90 : 0)).setAlpha(fade).setVisible(true);
      });
      for (; n < this.pingIms.length; n++) this.pingIms[n].setVisible(false);
    },

    // ------------------------------------------------------------------ what the wild does, each thing once. true when it was one of these
    playMore: function (e, who, me, mine) {
      var ui = this.ui, close = Math.hypot(me.x - 800, me.y - 480) < 300 + 128, lane, ours, words;
      switch (e.type) {
        case 'heal':
          if (e.amount >= 8 && this.sees(e.x, e.y, 20)) for (var i = 0; i < (e.amount >= 40 ? 5 : 1) && this.parts.length < 200; i++) this.parts.push({ x: e.x + (Math.random() - 0.5) * 26, y: e.y - 4 - Math.random() * 20, vx: 0, vy: -26, g: 0, t: 0, life: 0.5 + Math.random() * 0.4, c: 0x8fe388, s: 1, plus: true });
          if (e.amount >= 40 && this.time.now - (this.healedAt || 0) > 900 && this.sees(e.x, e.y, 0)) { this.healedAt = this.time.now; this.say('pulih', mine ? 1 : 4, e.x, e.y); }
          if (mine || e.by === me.id) ui.number('heal' + e.who, e.x, e.y - 34, e.amount, 'heal');
          break;
        case 'none': if (mine) ui.refuse(e.slot); break;
        case 'buy': case 'sell':
          if (!mine) break;
          ui.bought(); this.say(e.type, 0, 0, 0, true);
          if (e.type === 'buy') { ui.number('item' + e.id, me.x, me.y - 48, D.items[e.item].name + (e.tier > 1 ? ', level ' + e.tier : ''), 'gold'); this.ring(me.x, me.y - 10, 8, 26, 0.45, 0xffd166, 3); }
          break;
        case 'ping': if (e.team !== this.side) break; this.say('ping', 0, 0, 0, true); ui.announce((mine ? 'You' : who.name) + ': ' + D.pings[e.kind].say, null, e.team); break;
        case 'bossCast': if (who && (who.seen || who.team === this.side)) this.bossCast(e, mine); break;
        case 'spell':
          if (!this.sees(e.x, e.y, 60) || !who.seen && who.team !== this.side) break;
          this.say('sp_' + e.spell, mine ? 0 : 2, e.x, e.y);
          if (e.spell === 'langkah') for (var j = 0; j < 14; j++) this.part(e.x - e.ax * j * 1.5 + (Math.random() - 0.5) * 12, e.y - 4 - Math.random() * 20, -e.ax * 60, -e.ay * 60, 0, 0.35, j % 2 ? 0xffd694 : 0xffffff, j % 3 ? 1 : 2);
          else if (e.spell === 'penawar') { this.ring(e.x, e.y - 12, 6, 30, 0.45, 0x8fe388, 4, 0.35); this.burst(e.x, e.y - 12, 14, [0x8fe388, 0xd9ffc4], 60); }
          else this.ring(e.x, e.y, 10, 32, 0.35, 0xffe08a, 3);
          if (e.tx !== undefined) this.overTrees(e, mine);
          break;
        case 'guard': if (this.sees(e.x, e.y, 40)) { this.say('tangkis', mine ? 0 : 3, e.x, e.y); this.say('besi', mine ? 0 : 3, e.x, e.y); this.ring(e.x, e.y - 14, 8, 32, 0.45, 0xffd166, 5, 0.3); this.burst(e.x, e.y - 14, 14, [0xffd166, 0xfff2c8], 70); } if (mine) ui.number('guard', e.x, e.y - 48, 'Loket Fajar!', 'gold'); break;
        case 'sky': this.skyTurns(e); break;
        case 'soon': this.say('arenaGong', 0, 0, 0, true); words = this.bossSoon(e.kind); if (!this.told) ui.announce(words, null, 2); break;
        case 'rise':
          if (!this.sees(e.x, e.y, 60)) break;
          if (this.spiritRise(e) || this.bossRise(e)) break;
          if (e.kind === 'siren') { this.say('wailing', 3, e.x, e.y); this.ring(e.x, e.y, 8, 50, 0.7, 0xa3f1ed, 3); }
          else if (e.kind === 'gergasi') { this.ring(e.x, e.y, 10, 56, 0.6, 0xe6c583, 5); this.burst(e.x, e.y, 30, [0xb98757, 0xe6c583], 90); }
          else this.burst(e.x, e.y, 10, [0x614430, 0x8a7a4a], 50);
          break;
        case 'wake':
          if (e.kind !== 'gergasi') break;
          this.say('roar', 0, e.x, e.y, true); if (!this.told) ui.announce('The Gergasi is awake!', null, 2);
          this.ring(e.x, e.y - 40, 10, 80, 0.6, 0xffe0a0, 5); this.quake(e.x, e.y);
          break;
        case 'cleared':
          if (this.sees(e.x, e.y, 40)) this.burst(e.x, e.y - 10, 16, [0xfff0c8, 0xe0b45c, 0x8fe388], 80);
          if (!e.court) break;
          this.cheer(!close);
          if (D.camps[e.kind].boon && e.team >= 0) ui.announce(this.bossWon(e.kind, e.team === this.side), null, e.team);
          break;
        case 'giant':
          lane = ['top', 'middle', 'bottom'][e.lane]; ours = e.team === this.side;
          this.say('roar', 1, 0, 0, true); ui.announce(ours ? 'Gergasi won! It takes the ' + lane + ' lane' : 'Enemy Gergasi in the ' + lane + ' lane!', null, e.team);
          break;
        case 'stomp': if (this.sees(e.x, e.y, 30)) { if (e.round) this.clubRound(e.x, e.y, D.laskar.giant.sweep); else this.clubLands(e.x, e.y, 26, false); this.shake(e.round ? 2 : 3.5, 220); } break;
        default: return false;
      }
      return true;
    }
  });
})(window.LC);
