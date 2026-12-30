/* Lima Pendekar on screen: Sekawan, the three friends Kudin, Leman and Sani (v3.94). One of them is on the field, and the player
 * says who. Here: how one runs off and the next runs in, what Leman and Sani do that nobody else does, and their ultimate,
 * Tiga Sekawan: all three strike the same place at the same moment, and then the other two fight beside the hero for a while.
 * They are pictures only. What they add to his blows is counted in moba-sim.js (join), so a guest and a replay show the same.
 * Their own pictures: moba-art-sekawan.js. What the words of an entry mean stands at the top of MobaCast.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, S = LC.Moba, K = LC.MobaCast, MV = LC.MobaMoves;
  var WHO = ['kudin', 'leman', 'sani'], INK = [0xc9a8ff, 0xb8d060, 0x8fe4ff], THROWN = { kudin: 'dulang_s', leman: 'durian_s', sani: 'nada' };   // smoke, durian, song
  function ease(a, b, k) { return a + (b - a) * k; }
  function part01(v) { return Math.max(0, Math.min(1, v)); }
  function some(a, b) { return a + Math.random() * (b - a); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  Object.assign(K.skills, {
    luruh: { land: 'punch', cast: function (e, who, quiet) { this.motif('langkah', e.x, e.y - 6, 24, quiet ? 0.55 : 1, 0xb8d060); this.puffsAt(e.x, e.y + 1, 5, 28, 8, 0.45, 0.5); this.streaks(e.x, e.y - 12, e.ax, e.ay, quiet ? 6 : 14, [0xb8d060, 0xffe9a0, 0xffffff], 240, 24); },
      burst: function (e, near) {
        var big = !(near === false); this.say('luruhjatuh', near ? 1 : 3, e.x, e.y); this.crack(e.x, e.y, e.r * 0.8); if (big) this.shatter(e.x, e.y, 18, 0xb8d060); this.ring(e.x, e.y, 6, e.r + 5, 0.32, 0xb8d060, 6, 0.4);
        this.burst(e.x, e.y - 8, 16, [0x8aa83e, 0xb8d060, 0xffe9a0], 140); this.puffsAt(e.x, e.y + 1, 6, 34, 10, 0.55, 0.55); if (near) this.shake(4.5, 200);
      } },
    nada: { fly: 'nada', upright: 1, land: 'zap', cast: function (e, who, quiet) { var i; this.streaks(e.x + e.ax * 14, e.y - 16 + e.ay * 14, e.ax, e.ay, quiet ? 6 : 14, [0x8fe4ff, 0xffffff, 0x6fd0f8], 260, 16); for (i = 0; i < 3; i++) this.ring(e.x + e.ax * (10 + i * 9), e.y - 14 + e.ay * (10 + i * 9), 3, 15 + i * 4, 0.26 + i * 0.07, i % 2 ? 0xffffff : 0x8fe4ff, 3, 0.1); },
      wake: function (v, s) { if (Math.random() < 0.8) this.part(v.x + some(-5, 5), v.y - 14 + some(-9, 9), some(-10, 10), -16, 0, 0.55, pick([0x8fe4ff, 0xffffff, 0x4fa8e0]), 2); if (Math.random() < 0.16) this.ring(v.x, v.y - 14, 4, 13, 0.3, 0x8fe4ff, 2, 0.06); } },
    // ---- Tiga Sekawan
    empat: { land: 'thump', cast: function (e, who, quiet) {
      var self = this, i, prop = THROWN[MV.mate(who)], n = quiet ? 0.55 : 1, im;
      for (i = 0; i < 3; i++) this.ring(e.x + (i - 1) * 13, e.y - 14, 30, 5, 0.4, INK[i], 3, 0.15);
      this.motif('suria', e.x, e.y - 8, 34, n, 0xffd166);
      if (!prop) return;   // your own hero sends all three. One of them throws what he has in his hands
      im = this.add.image(e.x, e.y - 20, 'moba', prop).setDepth(1500).setVisible(false);
      this.movers.push({ im: im, t: 0, life: 0.5, step: function (k) {
        var u = part01((k - 0.42) / 0.58); im.setVisible(u > 0 && self.sees(e.x, e.y, 90)); if (!u) return;
        im.setPosition(ease(e.x, e.tx, u), ease(e.y - 22, e.ty - 12, u) - Math.sin(u * Math.PI) * 30).setRotation(prop === 'nada' ? 0 : u * 15 * (e.ax < 0 ? -1 : 1)).setScale(1.15).setAlpha(quiet ? 0.7 : 1);
        if (im.visible && Math.random() < 0.6) self.part(im.x, im.y, some(-10, 10), 8, 0, 0.35, INK[who.who | 0], 2);
      } });
    }, burst: function (e, near) {   // three blows from three sides, and one sound
      var i, a; this.say('tigasama', near ? 1 : 3, e.x, e.y); if (near) this.shake(7, 340);
      for (i = 0; i < 3; i++) { a = i * 2.094 - 0.7; this.sweep(e.x + Math.cos(a) * 9, e.y - 12 + Math.sin(a) * 6, e.r * 0.86, a - 1.25, 2.5, 0.36, INK[i], 0.75); }
      this.crack(e.x, e.y, e.r * 0.8); this.ring(e.x, e.y, 8, e.r + 6, 0.4, 0xffffff, 6, 0.4); this.burst(e.x, e.y - 10, 26, INK.concat([0xffffff, 0xffd166]), 150); this.puffsAt(e.x, e.y + 1, 6, 40, 11, 0.6, 0.5);
    },
      decal: function (d, z) {
        var v = this.heroViews[z.by - 1], me = v && MV.mate(v.h) ? v.h.who : -1, self = this;
        d.mate = me; d.u = 0; d.pals = [0, 1, 2].filter(function (i) { return i !== me; }).map(function (i, n) { return { who: i, side: [-1, 1, 0][n], x: z.x, y: z.y, far: 0, shot: -1 }; });
        d.pals.forEach(function () { d.ims.push(self.add.image(z.x, z.y, 'moba', 'kudin_ult0').setOrigin(0.5, LC.MobaArt.anchor.kudin_ult0).setVisible(false)); });
      },
      draw: function (d, x, y, k, time) {
        var self = this, z = d.z, v = this.heroViews[z.by - 1], h = v && v.h, dt = Math.max(0, Math.min(0.05, (time - (d.at || time)) / 1000)), on, early = z.wait > 0, g = this.under, full = z.full || 0.5, to, busy; d.at = time;
        if (!h) return;
        on = !this.finale && h.hp > 0 && (early ? this.sees(v.rx, v.ry, 130) : v.on);
        if (MV.mate(h) && h.who !== d.mate) { d.pals.forEach(function (p) { if (p.who === h.who) p.who = d.mate; }); d.mate = h.who; }   // the one who steps back stays and fights on
        if (early || !d.sx) { d.sx = z.x; d.sy = z.y; }   // the marked place. Afterwards the zone goes with him
        if (early) d.u = Math.min(1, Math.max(d.u + dt / full, 1 - z.wait / full)); else d.down = (d.down || 0) + dt;
        busy = h.act === 'attack' || time - (v.palAt || -9999) < 950;
        to = busy && v.palTo ? this.palTarget(v.palTo) : null; if (busy && !to) to = { x: v.rx + h.fx * 26, y: v.ry + h.fy * 26 };
        d.pals.forEach(function (p, i) {
          var im = d.ims[i], s = p.side, me = WHO[p.who], ux = (busy && !early ? to.x : d.sx) - v.rx, uy = (busy && !early ? to.y : d.sy) - v.ry, q = Math.hypot(ux, uy) || 1, lift = 0, alpha = k < 1 ? 0.8 : 1, key, flip, w, ex = d.sx + s * z.r * 0.62, ey = d.sy + (s ? s * 7 : -15), dx, dy, step, near, at;
          im.setVisible(on); if (!on) { p.x = v.rx; p.y = v.ry; return; }
          if (early) {   // out of the crowd, up, and down on the same spot at the same moment
            ux /= q; uy /= q; w = part01((d.u - 0.3) / 0.7); dx = v.rx - ux * 9 - (s ? uy * 25 * s : ux * 14); dy = v.ry - uy * 9 + (s ? ux * 17 * s : -6);
            if (!p.come) { p.come = true; self.puffsAt(dx, dy, 3, 20, 7, 0.4, 0.45); }
            p.x = ease(dx, ex, w); p.y = ease(dy, ey, w); lift = Math.sin(w * Math.PI) * (self.calm ? 16 : 48); alpha *= part01(d.u / 0.12); flip = w > 0.7 && s ? s > 0 : ux < 0; key = me + (w <= 0 ? '_ult0' : w < 0.82 ? '_ult1' : '_ult2');
            if (w > 0 && w < 1 && Math.random() < 0.5) self.part(p.x, p.y - lift - 12, 0, 12, 0, 0.3, INK[p.who], 2);
          } else if (d.down < 0.3) { p.x = ex; p.y = ey; flip = s ? s > 0 : v.flip; key = me + '_ult2'; }
          else {   // and now they stay with him. When he strikes, they strike
            at = self.since(h.actT);
            if (busy && p.who < 2) { dx = to.x + (s < 0 ? ux / q * 23 : -ux / q * 5 + (s ? 0 : 6)); dy = to.y + (s < 0 ? uy / q * 14 : s ? 15 : -15); }   // one behind him, one beside him: nowhere to go
             else { dx = v.rx - h.fx * 15 - (s || 0.4) * h.fy * 20; dy = v.ry - h.fy * 12 + (s ? s * 15 : -13); if (Math.abs(h.fx) < 0.3) dx += s * 12; }
            dx -= p.x; dy -= p.y; q = Math.hypot(dx, dy); if (q > 190) { p.x += dx; p.y += dy; q = 0; self.puffsAt(p.x, p.y, 3, 18, 7, 0.4, 0.45); }
            step = Math.min(q, Math.max(130, q * 7.5) * dt); if (q > 1.5) { p.x += dx / q * step; p.y += dy / q * step; p.far += step; } near = q < 26 || p.who === 2; p.run = q > 6 ? Math.min(3, (p.run || 0) + 1) : 0;
            if (h.act === 'attack' && near) {
              flip = to.x < p.x; key = MV.frame(me, 'attack', at, { land: self.landing(h), turn: (v.turn || 0) + i + 1, big: v.big });
              if (at < p.shot) p.shot = -1;
              if (p.shot < 0 && at > self.landing(h) - (p.who === 2 ? 0.16 : 0.05)) { p.shot = at; self.palStrikes(p, to, k); }
            } else { p.shot = -1; if (p.run > 2) { key = MV.frame(me, 'walk', 0, { far: p.far }); flip = Math.abs(dx) > 1 ? dx < 0 : p.flip; } else { key = MV.frame(me, 'stand', self.m.t, { id: i * 3 + 1 }); flip = busy ? to.x < p.x : v.flip; } }
            alpha *= part01(z.left / 0.3); if (z.left < 0.3 && !p.gone) { p.gone = true; self.puffsAt(p.x, p.y, 4, 24, 8, 0.5, 0.45); }
          }
          p.flip = flip; if (key !== p.key) { p.key = key; im.setFrame(key); }
          g.fillStyle(0x1a1520, 0.34 * alpha).fillEllipse(p.x, p.y + 1, 20 - lift * 0.12, 7); g.lineStyle(1.4, D.teams[h.team].color, 0.75 * alpha).strokeEllipse(p.x, p.y + 1, 23, 9);
          im.setPosition(p.x, p.y + 2 - lift).setDepth(p.y + 0.1 + (lift > 3 ? 80 : 0)).setFlipX(!!flip).setAlpha(alpha);
        });
      },
      lies: function (g, z, k, foe, time) {   // three colours go round their feet
        var v = this.heroViews[z.by - 1], i, a, up = part01(z.left * 3); if (!v || !v.on) return true;
        for (i = 0; i < 3; i++) { a = time / 420 + i * 2.094; g.lineStyle(2.4, INK[i], 0.8 * k * up).beginPath(); g.arc(v.rx, v.ry + 1, 31, a, a + 1.5); g.strokePath(); } return true;
      } }
  });

  Object.assign(LC.MobaScene.prototype, {
    trioOf: function (id) { return !!this.m && this.m.zones.some(function (z) { return z.kind === 'empat' && z.by === id && !(z.wait > 0); }); },   // do all three fight just now?
    palTarget: function (id) { var u = S.find(this.m, id), w = u && u.hp > 0 && (u.type === 'hero' ? this.heroViews[id - 1] : this.laskarViews.get(id)); return u && u.hp > 0 ? w && w.rx !== undefined ? { x: w.rx, y: w.ry } : { x: u.x, y: u.y + (u.type === 'tower' ? 10 : 0) } : null; },
    palStrikes: function (p, to, dim) {   // a friend's own blow, as it lands
      var self = this, face = Math.atan2(to.y - p.y, to.x - p.x), im, x = p.x + (to.x < p.x ? -9 : 9), y = p.y - 16;
      if (p.who < 2) { this.sweep(p.x, p.y - 13, p.who ? 27 : 22, face - 1.1, 2.2, 0.22, INK[p.who], 0.7); return; }
      im = this.add.image(x, y, 'moba', 'not_s').setDepth(1500).setAlpha(dim < 1 ? 0.7 : 1); this.movers.push({ im: im, t: 0, life: 0.16, step: function (k) { im.setPosition(ease(x, to.x, k), ease(y, to.y - 14, k)); self.part(im.x, im.y, 0, -8, 0, 0.25, INK[2], 2); } });
    },
    // One runs off and the next runs in
    swapped: function (e, who, mine) {
      var self = this, v = who && this.heroViews[who.id - 1], F = who && S.mates(who), im, way, x, y, b, was = WHO[e.was];
      if (!v || !F) return;
      if (mine) this.ui.swapped(e);
      if (!v.on && !mine || !this.sees(who.x, who.y, 20)) return;
      way = v.flip ? -1 : 1; x = v.rx === undefined ? e.x : v.rx; y = v.ry === undefined ? e.y : v.ry; b = v.body;
      this.say('tukar', mine ? 0 : 3, x, y); this.puffsAt(x, y + 1, 5, 26, 8, 0.45, 0.5); this.ring(x, y - 12, 5, 24, 0.3, INK[e.to], 4, 0.3); this.burst(x, y - 14, 8, [INK[e.to], 0xffffff], 70);
      this.ui.number('swap' + e.id, x, y - 44, mine ? F[e.to].name + ', ' + F[e.to].role : F[e.to].name, who.team !== this.side ? 'foe' : 'ally');
      v.key = ''; v.hold = 0; if (b && !this.calm) { b.kx = -way * 20; b.vkx = 0; b.vsy += 5; b.vsx -= 4; }
      if (this.trioOf(who.id)) return;   // then he stays
      im = this.add.image(x, y + 2, 'moba', was + '_walk0').setOrigin(0.5, LC.MobaArt.anchor[was + '_walk0']).setFlipX(way > 0).setDepth(y - 0.4);
      this.movers.push({ im: im, t: 0, life: 0.36, step: function (k) { im.setFrame(MV.frame(was, 'walk', 0, { far: k * 46 })).setPosition(x - way * k * 40, y + 2 - k * 5).setAlpha(1 - k * k); if (Math.random() < 0.3) self.part(im.x, y, 0, -12, 0, 0.3, INK[e.was], 2); } });
    }
  });
})(window.LC);
