/* Lima Pendekar on screen: the skills of the heroes who came later (moba-art-cast.js). Each skill is one entry of LC.MobaCast.skills:
 *   fly: the picture of its shot. spin: it turns as it flies. chain: links back to who threw it. gun: it comes out of the muzzle
 *   land: the sound of a hit. cast(e, who, quiet, mine): it begins. burst(e, near): it lands. lies(g, z, k, foe, time): what is
 *   on the ground afterwards. decal(d, z): a picture for that. draw(d, x, y, k, time): and how it moves. They run as methods of the scene.
 * Below them, what is seen on a hero: tied, blocking, and the oath nobody can break. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, S = LC.Moba, K = LC.MobaCast, LINK = 0.3;
  function ease(a, b, k) { return a + (b - a) * k; }
  function part01(v) { return Math.max(0, Math.min(1, v)); }
  function some(a, b) { return a + Math.random() * (b - a); }

  Object.assign(K.skills, {
    // ---- Hang Tuah
    tikam: { land: 'slash', cast: function (e, who, quiet) {
      var n = quiet ? 0.5 : 1; this.motif('langkah', e.x, e.y - 6, 22, quiet ? 0.55 : 1, 0x9fd0ff); this.streaks(e.x, e.y - 14, e.ax, e.ay, 16 * n, [0xffffff, 0x9fd0ff, 0xffd166], 340, 16);
      this.stroke(e.ax * 14, e.ay * 14 - 15, Math.atan2(e.ay, e.ax), 'thrust', 44, 0x9fd0ff, 0.34, quiet ? 0.55 : 1, this.heroViews[who.id - 1], 1); this.puffsAt(e.x, e.y + 1, 4, 24, 6, 0.4, 0.4);
    } },
    patah: { land: 'slash', cast: function (e, who, quiet) { this.ring(e.x, e.y - 14, 30, 16, 0.24, 0xffe08a, 4); this.motif('pantul', e.x, e.y - 14, 22, quiet ? 0.55 : 1, 0xffe08a); },
      burst: function (e, near) {
        var i, a, back = e.back, r = near ? 1 : 3;
        this.say(back ? 'balas' : 'libas', r, e.x, e.y); this.sweep(e.x, e.y - 8, e.r - 4, 0, 6.6, 0.32, back ? 0xffe27a : 0xbfe0ff, 0.8);
        if (!back) { this.ring(e.x, e.y - 4, 14, e.r, 0.3, 0xbfe0ff, 2, 0.12); return; }
        this.ring(e.x, e.y - 6, 10, e.r + 4, 0.38, 0xffd166, 6, 0.4); this.ring(e.x, e.y - 6, 4, e.r * 0.7, 0.3, 0xffffff, 3, 0.2); this.motif('langkah', e.x, e.y - 6, e.r, 1, 0xffd166);
        for (i = 0; i < 18; i++) { a = i * 0.349; this.part(e.x + Math.cos(a) * 16, e.y - 8 + Math.sin(a) * 12, Math.cos(a) * 190, Math.sin(a) * 140, 0, 0.26, i % 2 ? 0xffffff : 0xffd166, 2); }
        if (near) this.shake(4, 180);
      } },
    setia: { cast: function (e, who, quiet) {
      this.motif('suria', e.x, e.y - 6, 50, quiet ? 0.55 : 1, 0xffd166); this.ring(e.x, e.y - 10, 6, 60, 0.55, 0xffd166, 6, 0.4); this.ring(e.x, e.y - 10, 2, 34, 0.4, 0xffffff, 4, 0.4);
      this.burst(e.x, e.y - 14, quiet ? 14 : 30, [0xffd166, 0xffffff, 0xff9a3c], 120);
    } },
    // ---- Kebo Taruna
    sauh: { fly: 'sauh', spin: 9, chain: true, land: 'crash', cast: function (e, who, quiet) { this.streaks(e.x + e.ax * 12, e.y - 14 + e.ay * 12, e.ax, e.ay, quiet ? 6 : 12, [0xffffff, 0x8fdbe0], 260, 18); this.puffsAt(e.x, e.y + 1, 4, 26, 6, 0.4, 0.4); } },
    layar: { cast: function (e, who, quiet) {
      var sk = S.castOf(who, e), dim = quiet ? 0.6 : 1, i, a;
      this.ring(e.x, e.y - 4, 12, sk.r, 0.5, 0x8fdbe0, 6, 0.3); this.ring(e.x, e.y - 4, 6, sk.r * 0.7, 0.4, 0xeafcff, 3, 0.2);
      for (i = 0; i < 16; i++) { a = i * 0.393; this.part(e.x + Math.cos(a) * sk.r * 0.8, e.y + Math.sin(a) * sk.r * 0.7, 0, -52, 0, 0.55, i % 2 ? 0xffffff : 0x8fdbe0, 2); }
      this.heroViews.forEach(function (v) { if (v.h.team === who.team && v.h.hp > 0 && S.dist(v.h, who) <= sk.r + 2) this.motif('pantul', v.h.x, v.h.y - 14, 22, dim, 0x8fdbe0); }, this);
    } },
    jong: { land: 'thump', cast: function (e, who, quiet) { this.ring(e.x, e.y, 8, 34, 0.4, 0x8fdbe0, 4, 0.3); this.burst(e.x, e.y - 8, quiet ? 8 : 16, [0xd8fbff, 0x8fdbe0], 80); },
      burst: function (e, near) {   // the ship itself, bow first
        var self = this, im = this.add.image(e.x, e.y, 'moba', 'jong_kapal').setOrigin(0.5, 0.86).setFlipX(e.ax < 0).setScale(1.15).setRotation(e.ay * (e.ax < 0 ? -0.3 : 0.3)), was = -1;
        this.say('gelora', near ? 1 : 3, e.x, e.y); if (near) this.shake(6, 300);
        this.movers.push({ im: im, t: 0, life: 0.55, step: function (k) {
          var u = Math.min(1, k * 1.5), x = e.x + e.ax * e.len * u, y = e.y + e.ay * e.len * u, i, n = Math.floor(u * 7);
          im.setPosition(x, y + 8 - Math.sin(u * Math.PI) * 7).setDepth(y + 14).setAlpha(k > 0.68 ? 1 - (k - 0.68) / 0.32 : Math.min(1, k * 8));
          if (n === was || u >= 1) return; was = n;
          for (i = -1; i < 2; i += 2) { self.ring(x - e.ay * e.r * 0.8 * i, y + e.ax * e.r * 0.8 * i, 4, 17, 0.34, 0xbfe8ee, 3); self.burst(x - e.ay * e.r * 0.8 * i, y + e.ax * e.r * 0.8 * i - 4, 6, [0xd8fbff, 0x8fdbe0, 0xffffff], 90); }
        } });
        for (var j = 0; j < 14; j++) this.part(e.x + e.ax * e.len * j / 14, e.y + e.ay * e.len * j / 14, some(-50, 50), some(-120, -50), 260, 0.5, j % 2 ? 0xffffff : 0x8fdbe0, 2);
      } },
    // ---- Pak Damit
    berantai: { fly: 'rantai2', spin: 13, gun: true, land: 'crash', cast: function (e, who, quiet) { this.muzzle(e, 1, quiet); } },
    dentum: { fly: 'peluru_besar', gun: true, land: 'hempas', cast: function (e, who, quiet, mine) { this.muzzle(e, 2.4, quiet); this.ring(e.x, e.y - 6, 8, 44, 0.4, 0xffe27a, 5, 0.35); if (mine) this.shake(7, 300); else if (this.sees(e.x, e.y, 0)) this.shake(3, 200); } },
    tong: { land: 'letup', cast: function (e) {   // it flies there in a high curve
      K.powderSheet(this);
      var self = this, im = this.add.image(e.x, e.y - 24, 'moba', 'tong').setDepth(1500);
      this.movers.push({ im: im, t: 0, life: 0.4, step: function (k) { im.setPosition(ease(e.x, e.tx, k), ease(e.y, e.ty, k) - 10 - Math.sin(k * Math.PI) * 46 - 12 * (1 - k)).setRotation(k * 6.28 * (e.ax < 0 ? -1 : 1)); if (Math.random() < 0.5) self.part(im.x, im.y - 8, 0, -20, 0, 0.3, 0xffc46a, 1); } });
    }, burst: function (e, near) {
      var calm = LC.HitFeel.reducedMotion(), key = K.powderSheet(this);
      // A stack fans out from a single impact. Keep one shockwave and one camera kick.
      var stack = 0;
      this.movers.forEach(function (m) {
        if (m.powder && m.t === 0 && Math.hypot(m.powder.x - e.x, m.powder.y - e.y) < 12) stack++;
      });
      if (calm && stack) return;
      var side = stack % 2 ? -1 : 1, offset = stack ? (stack < 3 ? 10 : 5) * side : 0;
      var fire = this.add.image(e.x + offset, e.y, key, calm ? 'blast4' : 'blast0').setOrigin(0.5, 68 / 96).setDepth(1500);
      fire.setFlipX(side < 0).setScale(stack ? 0.8 : 1, stack ? 1 + 0.09 * stack : 1);
      this.movers.push({ im: fire, powder: e, t: 0, life: calm ? 0.32 : 0.72, step: function (k) {
        if (!calm) fire.setFrame('blast' + Math.min(15, Math.floor(k * 16)));
        fire.setAlpha(calm ? 0.78 * (1 - k) : Math.min(1, (1 - k) * 1.7));
      } });
      if (stack) return;
      this.say('ledak', near ? 1 : 3, e.x, e.y);
      this.ring(e.x, e.y, 6, e.r, 0.3, 0xffb43d, 3, 0.12);
      this.crack(e.x, e.y, 24);
      if (near && !calm) this.shake(5, 240);
    }, decal: function (d, z) { d.ims.push(this.add.image(z.x, z.y, 'moba', 'tong').setOrigin(0.5, 0.86).setVisible(false)); },
    draw: function (d, x, y, k, time) {
      var z = d.z, im = d.ims[0], on = z.trap && z.wait <= 0 && this.sees(x, y, 30), blink = Math.floor(time / 160) % 2;
      im.setVisible(on); if (!on) return;
      var me = this.m.zones.indexOf(z), under = 0; for (var i = 0; i < me; i++) { var o = this.m.zones[i]; if (o.kind === z.kind && o.by === z.by && o.wait <= 0 && Math.hypot(o.x - z.x, o.y - z.y) < 12) under++; }   // on top of others: they stand in a heap
      x += [0, -11, 11, -6, 6][under % 5]; y += [0, 3, 3, -8, -8][under % 5];
      im.setPosition(x, y + 2).setDepth(y).setAlpha(k < 1 ? 0.75 : 1); if (blink && Math.random() < 0.6) this.part(x + 1, y - 17, some(-14, 14), -26, 0, 0.3, Math.random() < 0.5 ? 0xffe27a : 0xff8a2e, 1);
    }, lies: function (g, z, k, foe) {
      if (!z.trap) return false;
      g.fillStyle(foe ? 0xff4a3c : 0xffb347, 0.13 * k).fillCircle(z.x, z.y, z.r); g.lineStyle(1.6, foe ? 0xff4a3c : 0xffc46a, 0.8 * k).strokeCircle(z.x, z.y, z.r); g.fillStyle(0x1a1520, 0.3 * k).fillEllipse(z.x, z.y + 2, 17, 6);
      var all = this.m.zones.filter(function (o) { return o.kind === z.kind && o.by === z.by && o.trap && o.wait <= 0; }), heap = S.pile(all, z), n = heap.length, i;
      if (n > 1 && heap.every(function (o) { return all.indexOf(o) >= all.indexOf(z); })) for (i = 0; i < n; i++) {   // so many go up together
        g.fillStyle(0x181425, k).fillCircle(z.x + (i - (n - 1) / 2) * 7, z.y + 13, 3.4); g.fillStyle(foe ? 0xff4a3c : 0xffb347, k).fillCircle(z.x + (i - (n - 1) / 2) * 7, z.y + 13, 2.3);
      }
      return true;
    } },
    pecah: { burst: function (e, near) { this.ring(e.x, e.y - 8, 4, e.r, 0.28, 0xffc46a, 4, 0.3); this.burst(e.x, e.y - 10, 12, [0xffe27a, 0xff9a3c, 0x8d8a94], 110); this.puffsAt(e.x, e.y - 2, 3, 22, 6, 0.4, 0.45); this.say('cebis', near ? 2 : 4, e.x, e.y); } },
    // ---- Puteri Santubong
    benang: { fly: 'ikat', land: 'zap', cast: function (e, who, quiet) { this.streaks(e.x + e.ax * 12, e.y - 14 + e.ay * 12, e.ax, e.ay, quiet ? 6 : 12, [0xffd24a, 0xfffbe0], 250, 14); } },
    kain: { cast: function (e, who, quiet) {
      var to = S.find(this.m, e.on) || who, dim = quiet ? 0.6 : 1, i, c = [0x3478c0, 0x7fb8ea, 0xffd24a, 0xff8a4a, 0xd8403a];
      for (i = 0; i < 14; i++) this.part(ease(e.x, to.x, i / 14), ease(e.y, to.y, i / 14) - 16 + Math.sin(i) * 4, 0, -12, 0, 0.25 + i * 0.025, c[i % 5], 2);
      for (i = 0; i < 5; i++) this.sweep(to.x, to.y - 6 - i * 5, 19 - i, i * 1.3, 5.4, 0.42 + i * 0.05, c[i], 0.42);   // it winds round them
      this.motif('restu', to.x, to.y - 4, 22, dim, 0xffd24a); this.ring(to.x, to.y - 12, 26, 14, 0.3, 0xffd24a, 3);
    } },
    tenun: { land: 'zap', cast: function (e, who, quiet) { this.ring(e.tx, e.ty, S.castOf(who, e).r, 14, 0.44, 0xffd24a, 4, 0.2); this.motif('restu', e.x, e.y - 8, 26, quiet ? 0.6 : 1, 0xffd24a); },
      burst: function (e, near) { this.ring(e.x, e.y, 8, e.r, 0.4, 0xffd24a, 6, 0.4); this.burst(e.x, e.y - 6, 24, [0xffd24a, 0xffffff, 0x7fb8ea], 110); this.say('jerat', near ? 1 : 3, e.x, e.y); },
      lies: function (g, z, k, foe, time) {   // a web of gold on the blue of the sea
        var i, j, a, a2, r, w = time / 2600, up = part01(z.left * 3) * k, n = 10;
        g.fillStyle(0x23548f, 0.34 * up).fillCircle(z.x, z.y, z.r); g.lineStyle(2.4, foe ? 0xff4a3c : 0xffd24a, 0.95 * up).strokeCircle(z.x, z.y, z.r);
        for (i = 0; i < n; i++) {
          a = w + i * 6.2832 / n; a2 = w + (i + 1) * 6.2832 / n; g.lineStyle(1.4, 0xffd24a, 0.8 * up).lineBetween(z.x, z.y, z.x + Math.cos(a) * z.r, z.y + Math.sin(a) * z.r);
          for (j = 1; j < 5; j++) { r = z.r * j / 4.6; g.lineStyle(1.2, j % 2 ? 0xfff0b0 : 0xffd24a, 0.75 * up).lineBetween(z.x + Math.cos(a) * r, z.y + Math.sin(a) * r, z.x + Math.cos(a2) * r, z.y + Math.sin(a2) * r); }
        }
        if (Math.random() < 0.6 * k) { a = Math.random() * 6.28; r = Math.sqrt(Math.random()) * z.r; this.part(z.x + Math.cos(a) * r, z.y + Math.sin(a) * r, 0, -34, 0, 0.6, Math.random() < 0.5 ? 0xffd24a : 0xfffbe0, Math.random() < 0.4 ? 2 : 1); }
        return true;
      } }
  });

  Object.assign(LC.MobaScene.prototype, {
    muzzle: function (e, big, quiet) {   // fire and smoke before a cannon
      var x = e.x + e.ax * 24, y = e.y - 12 + e.ay * 24, n = quiet ? 0.5 : 1;
      this.ring(x, y, 3, 14 * big, 0.2, 0xffe27a, 4, 0.7); this.streaks(x, y, e.ax, e.ay, 14 * n * big, [0xffe27a, 0xff8a2e, 0xffffff], 300, 14); this.puffsAt(x + e.ax * 6, y + 4, Math.round(3 * big), 20 * big, 6 + big * 2, 0.7, 0.55); this.streaks(e.x, e.y - 10, -e.ax, -e.ay, 6 * n, [0xcfcad6, 0x9a95a4], 90, 12);
    },
    // a chain between two points, a little slack
    links: function (o, x0, y0, x1, y1, alpha) {
      var d = Math.hypot(x1 - x0, y1 - y0), n = Math.min(26, Math.floor(d / 5)), i, k;
      for (i = 1; i < n; i++) { k = i / n; o.lineStyle(1.5, i % 2 ? 0xc3cedb : 0x6d788a, alpha).strokeCircle(ease(x0, x1, k), ease(y0, y1, k) + Math.sin(k * Math.PI) * Math.min(8, d * 0.06), 2); }
    },
    castFrame: function (o, dt) {   // what flies or stretches by itself
      var self = this, n = 0, i, q;
      this.shotViews.forEach(function (v) { if (v.chain && v.spr.visible) { var by = self.heroViews[v.by - 1]; if (by) self.links(o, by.rx, by.ry - 15, v.rx, v.ry - v.lift, v.spr.alpha); } });
      for (i = 0; i < this.chains.length; i++) {
        q = this.chains[i]; q.t += dt; var a = this.heroViews[q.from - 1], b = this.heroViews[q.to - 1];
        if (q.t >= LINK || !a || !b || b.h.hp <= 0) continue;
        this.chains[n++] = q; if (a.on || b.on) this.links(o, a.rx, a.ry - 15, b.rx, b.ry - 14, 1 - part01((q.t - 0.2) / 0.1));
      }
      this.chains.length = n; n = 0;
      for (i = 0; i < this.movers.length; i++) { q = this.movers[i]; q.t += dt; if (q.t >= q.life) { q.im.destroy(); continue; } q.step(q.t / q.life); this.movers[n++] = q; }
      this.movers.length = n;
      if (this.glares.length) this.glareFrame(o, dt);
    },
    clearCast: function () { this.movers.forEach(function (q) { q.im.destroy(); }); this.movers.length = this.chains.length = this.glares.length = 0; this.heroViews.forEach(function (v) { v.under = 0; if (v.stony) { v.stony = false; v.spr.clearTint(); } }); },
    // what is seen on a hero. g: under them, o: over them
    castMarks: function (g, o, v, time) {
      var h = v.h, x = v.rx, y = v.ry, i, a, k, mine = h.id === this.myId, quiet = h.team === this.side && !mine, tall = LC.MobaMoves.tall(h);
      if (S.effect(h, 'tied')) {   // gold thread, round and round, and down to the ground
        for (i = 0; i < 4; i++) { k = 5 + i * 6; o.lineStyle(1.8, i % 2 ? 0xfff0b0 : 0xffd24a, 0.95).strokeEllipse(x, y - k, 23 - i * 1.5 + Math.sin(time / 90 + i) * 1.2, 7); }
        for (i = 0; i < 5; i++) { a = i * 1.257 + 0.5; g.lineStyle(1.6, 0xffd24a, 0.95).lineBetween(x + Math.cos(a) * 8, y - 3, x + Math.cos(a) * 21, y + 2 + Math.sin(a) * 9); g.fillStyle(0xfff0b0, 1).fillCircle(x + Math.cos(a) * 21, y + 2 + Math.sin(a) * 9, 1.8); }
      }
      if (S.effect(h, 'parry')) {   // the blade is everywhere at once
        for (i = 0; i < 3; i++) { a = time / 95 + i * 2.094; o.lineStyle(i ? 2 : 3, i === 1 ? 0xffffff : 0xffd166, 0.9 * (quiet ? 0.7 : 1)).beginPath(); o.arc(x, y - 15, 20 + i, a, a + 1.3); o.strokePath(); }
        g.lineStyle(1.6, 0xffd166, 0.7).strokeEllipse(x, y + 1, 40, 17);
      }
      if (S.effect(h, 'setia')) {
        if (v.setiaAt === undefined) v.setiaAt = this.m.t;
        var last = LC.MobaData.heroes.tuah.skills[2].last, left = part01(1 - (this.m.t - v.setiaAt) / last), n = Math.max(2, Math.ceil(26 * left)), pts = [];
        g.fillStyle(0xffb52e, 0.3 * (quiet ? 0.7 : 1)).fillEllipse(x, y + 1, 50, 21); for (i = 0; i <= n; i++) { a = -Math.PI / 2 + Math.PI * 2 * left * i / n; pts.push({ x: x + Math.cos(a) * 25, y: y + 1 + Math.sin(a) * 10.5 }); }
        g.lineStyle(2.6, 0xffe27a, 1).strokePoints(pts, false); o.lineStyle(2, 0xfff0b0, 0.55 + Math.sin(time / 80) * 0.3).strokeEllipse(x, y - tall / 2, 32, tall + 10);
        if (Math.random() < 0.8) this.part(x + some(-14, 14), y - some(0, 20), 0, -54, 0, 0.5, Math.random() < 0.5 ? 0xffd166 : 0xff9a3c, Math.random() < 0.4 ? 2 : 1);
      } else {
        if (v.setiaAt !== undefined && h.hp > 0 && v.on) this.ring(x, y - 12, 26, 8, 0.3, 0xffd166, 3);
        v.setiaAt = undefined;
        if (h.hp > 0 && h.hp < h.max * 0.4 && S.spec(h).passive.brave && Math.random() < 0.22) this.part(x + some(-9, 9), y - some(6, 24), 0, -30, 0, 0.4, Math.random() < 0.5 ? 0xff9a3c : 0xffd166, 1);   // Semangat Waja
      }
    },
    playCastEvent: function (e, who, mine) {   // true when it was one of these
      if (e.type === 'tied') { if (this.sees(e.x, e.y, 20)) { this.say('jerat', mine ? 0 : 3, e.x, e.y); this.ring(e.x, e.y - 10, 24, 9, 0.24, 0xffd24a, 4); if (mine) this.ui.number('tied', e.x, e.y - 48, 'Tied!', 'foe'); } return true; }
      if (e.type === 'gift') { if (this.sees(e.x, e.y, 20)) { this.ring(e.x, e.y - 12, 6, 20, 0.34, 0xffd24a, 3, 0.2); for (var i = 0; i < 5; i++) this.part(e.x + some(-10, 10), e.y - some(2, 22), 0, -30, 0, 0.45, i % 2 ? 0xffd24a : 0xfffbe0, 1); } return true; }
      if (e.type === 'spooked') { if (this.sees(e.x, e.y, 20)) { var sing = e.how === 'charm'; this.say(sing ? 'terpikat' : 'takut', mine ? 0 : 3, e.x, e.y); this.ring(e.x, e.y - 14, 26, 9, 0.26, sing ? 0x8fe4f0 : 0xc9a8ff, 4); if (mine) this.ui.number('spooked', e.x, e.y - 48, sing ? 'Charmed!' : 'Frightened!', 'foe'); } return true; }
      if (e.type === 'rescued') {   // Setia Kawan
        if (this.sees(e.x, e.y, 20)) { this.say('kawan', mine ? 0 : 3, e.x, e.y); this.ring(e.x, e.y - 10, 6, 34, 0.4, 0xffd166, 5, 0.3); this.burst(e.x, e.y - 14, 18, [0xc9a8ff, 0x8aa83e, 0x8fe4ff, 0xffd166], 110); if (mine) this.ui.number('rescued', e.x, e.y - 48, 'Setia Kawan!', 'gold'); }
        return true;
      }
      if (e.type === 'dazed') { if (this.sees(e.x, e.y, 20)) { this.ring(e.x, e.y - 12, 5, 24, 0.24, 0xffc46a, 4, 0.4); this.burst(e.x, e.y - 14, 8, [0xffffff, 0xffc46a], 100); } return true; }   // Lesung Berat
      if (e.type === 'bloom') {   // Bunga Ledang
        if (this.sees(e.x, e.y, 20)) { this.say('bunga', mine ? 1 : 4, e.x, e.y); for (var j = 0; j < 7; j++) { var b = j * 0.898; this.part(e.x + Math.cos(b) * 12, e.y - 12 + Math.sin(b) * 9, Math.cos(b + 1.2) * 30, -28 + Math.sin(b) * 14, 0, 0.6, j % 2 ? 0xff9ac8 : 0xffffff, 2); } this.ring(e.x, e.y - 10, 5, 17, 0.3, 0xffb8dc, 3, 0.2); }
        return true;
      }
      if (e.type !== 'parried') return false;
      if (!this.sees(e.x, e.y, 20)) return true;
      var from = S.find(this.m, e.from), a = from ? Math.atan2(from.y - e.y, from.x - e.x) : 0, x = e.x + Math.cos(a) * 15, y = e.y - 15 + Math.sin(a) * 13;
      this.say('tangkis', mine ? 0 : 2, e.x, e.y); this.burst(x, y, 8, [0xffffff, 0xffe27a], 110); this.ring(x, y, 2, 11, 0.18, 0xffffff, 3, 0.5);
      if (mine || e.from === this.myId) this.ui.number('parry' + e.who, e.x, e.y - 44, 'Blocked!', mine ? 'gold' : 'foe');
      return true;
    }
  });
})(window.LC);
