/* Lima Pendekar on screen: the skills of Puteri Bongsu, Maya, the three friends Kudin, Leman and Sani, and Si Kelam (v3.91).
 * What the words of an entry mean stands at the top of MobaCast.js. Below: what is seen on a hero who is frightened, charmed, or whose
 * skills have gone dark. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var S = LC.Moba, K = LC.MobaCast;
  function ease(a, b, k) { return a + (b - a) * k; }
  function part01(v) { return Math.max(0, Math.min(1, v)); }
  function some(a, b) { return a + Math.random() * (b - a); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  var FOAM = [0xffffff, 0xa8dcec, 0x5fb0cc], LAUGH = [0xc9a8ff, 0xffffff, 0x8f6ad0], GLOOM = [0x5e4a8c, 0xa58ae8, 0x231a38], FOUR = [0xc9a8ff, 0x8aa83e, 0x8fe4ff, 0xffd166];
  // a ring that is not round: it shivers, as a laugh does
  function shiver(g, x, y, r, c, w, a, time) { var pts = [], i, q; for (i = 0; i <= 28; i++) { q = i * 0.2244; pts.push({ x: x + Math.cos(q) * (r + (i % 2 ? 3 : -3) * Math.sin(time / 40)), y: y + Math.sin(q) * (r + (i % 2 ? 3 : -3) * Math.sin(time / 40)) }); } g.lineStyle(w, c, a).strokePoints(pts, false); }

  Object.assign(K.skills, {
    // ---- Puteri Bongsu
    kolam: { land: 'splash', cast: function (e, who, quiet) {   // the palm blossom flies there and turns over
      var self = this, im = this.add.image(e.x, e.y - 20, 'moba', 'mayang_s').setDepth(1500).setScale(1.3); this.motif('restu', e.x, e.y - 8, 20, quiet ? 0.5 : 0.9, 0x8fe4f0);
      this.movers.push({ im: im, t: 0, life: 0.35, step: function (k) { im.setPosition(ease(e.x, e.tx, k), ease(e.y, e.ty, k) - 8 - Math.sin(k * Math.PI) * 40 - 12 * (1 - k)).setRotation(k * 7 * (e.ax < 0 ? -1 : 1)); self.part(im.x, im.y, some(-14, 14), some(-10, 20), 60, 0.4, pick([0xfff3c4, 0xf0d88a, 0xffffff]), 2); } });
    }, burst: function (e, near) { this.say('mayangjatuh', near ? 1 : 3, e.x, e.y); this.pool(e.x, e.y, 1.1); this.ring(e.x, e.y, 6, e.r + 3, 0.4, 0x8fe4f0, 5, 0.35); },
      lies: function (g, z, k, foe, time) {   // a pool with blossoms that go round and round
        var i, a, r, up = part01(z.left * 3); g.fillStyle(0x3f9ac0, 0.34 * k * up).fillCircle(z.x, z.y, z.r); g.fillStyle(0x9fe0f0, 0.26 * k * up).fillCircle(z.x, z.y, z.r * 0.62);
        for (i = 0; i < 3; i++) { r = z.r * ((time / 900 + i / 3) % 1); g.lineStyle(1.8, 0xe0f6fb, 0.7 * (1 - r / z.r) * k * up).strokeCircle(z.x, z.y, r); } g.lineStyle(2, foe ? 0xff4a3c : 0x8fe4f0, 0.85 * k * up).strokeCircle(z.x, z.y, z.r);
        for (i = 0; i < 12; i++) { a = i * 2.4 + time / 700; r = z.r * Math.sqrt((i + 0.5) / 12) * 0.9; g.fillStyle(i % 3 ? 0xfff3c4 : 0xffffff, k * up).fillRect(z.x + Math.cos(a) * r - 2, z.y + Math.sin(a) * r - 1, 4, 3); }
        if (Math.random() < 0.4 * k) { a = Math.random() * 6.28; r = Math.random() * z.r; this.part(z.x + Math.cos(a) * r, z.y + Math.sin(a) * r, 0, -32, 0, 0.6, pick(FOAM), 2); } return true;
      } },
    lagu: { fly: 'lagu', upright: 1, land: 'zap', cast: function (e, who, quiet) { this.streaks(e.x + e.ax * 12, e.y - 16 + e.ay * 12, e.ax, e.ay, quiet ? 6 : 12, [0x8fe4f0, 0xffffff, 0xff8ab8], 220, 18); this.ring(e.x, e.y - 14, 4, 22, 0.34, 0x8fe4f0, 3, 0.2); },
      wake: function (v, s) { if (Math.random() < 0.7) this.part(v.x + some(-6, 6), v.y - 14 + some(-8, 8), some(-12, 12), -18, 0, 0.6, pick([0x8fe4f0, 0xffffff, 0xff8ab8]), 2); } },
    beradik: { land: 'splash', cast: function (e, who, quiet) { this.motif('restu', e.x, e.y - 6, 50, quiet ? 0.55 : 1, 0x8fe4f0); this.pool(e.x, e.y, quiet ? 0.8 : 1.4); },
      burst: function (e, near) { this.ring(e.x, e.y, 10, e.r + 4, 0.5, 0xa8dcec, 6, 0.35); if (near) this.shake(2.5, 160); },
      decal: function (d, z) { for (var i = 0; i < 6; i++) d.ims.push(this.add.image(z.x, z.y, 'moba', 'adik').setOrigin(0.5, 0.94).setVisible(false)); },   // she is the seventh
      draw: function (d, x, y, k, time) {
        var z = d.z, on = this.sees(x, y, 90), v = this.heroViews[z.by - 1], up = z.wait > 0 ? part01(1 - z.wait / 0.2) : part01(z.left * 3); if (v) { x = v.rx; y = v.ry; }
        d.ims.forEach(function (im, i) {
          var a = time / 640 + i * 1.0472, px = x + Math.cos(a) * z.r * 0.78, py = y + Math.sin(a) * z.r * 0.62; im.setVisible(on && up > 0); if (!on) return;
          im.setPosition(px, py - Math.abs(Math.sin(time / 170 + i)) * 4).setDepth(py).setFlipX(Math.sin(a) > 0).setScale(0.9, 0.9 * up).setAlpha(0.92 * k * up);
        });
      }, lies: function (g, z, k, foe, time) {
        var v = this.heroViews[z.by - 1], x = v ? v.rx : z.x, y = v ? v.ry : z.y, i, a; g.fillStyle(0x5fb0cc, 0.2 * k).fillCircle(x, y, z.r); g.lineStyle(2, foe ? 0xff4a3c : 0x8fe4f0, 0.8 * k).strokeCircle(x, y, z.r);
        for (i = 0; i < 6; i++) { a = time / 640 + i * 1.0472; g.lineStyle(3, 0xe0f6fb, 0.55 * k).beginPath(); g.arc(x, y, z.r * 0.72, a - 0.5, a); g.strokePath(); }
        if (Math.random() < 0.5 * k) { a = Math.random() * 6.28; this.part(x + Math.cos(a) * z.r * 0.8, y + Math.sin(a) * z.r * 0.7, 0, -40, 40, 0.5, pick(FOAM), 2); } return true;
      } },
    // ---- Maya
    hilai: { land: 'zap', cast: function (e, who, quiet) {   // the laugh goes out in rings that shiver
      var sk = S.castOf(who, e), a = Math.atan2(e.ay, e.ax), i; for (i = 0; i < 4; i++) this.sweep(e.x, e.y - 12, 16 + (sk.range - 16) * (i + 1) / 4, a - sk.half, sk.half * 2, 0.22 + i * 0.07, i % 2 ? 0xffffff : 0xc9a8ff, 0.75);
      for (i = 0; i < (quiet ? 10 : 24); i++) { var b = a + some(-sk.half, sk.half); this.part(e.x + Math.cos(b) * 14, e.y - 14 + Math.sin(b) * 14, Math.cos(b) * some(90, 220), Math.sin(b) * some(90, 220), 0, some(0.3, 0.5), pick(LAUGH), 2); }
      this.motif('hilai', e.x, e.y - 14, 26, quiet ? 0.55 : 1, 0xc9a8ff);
    } },
    hilang: { land: 'puff', cast: function (e, who, quiet) {   // gone here, and there she stands
      for (var i = 0; i < (quiet ? 10 : 22); i++) { var b = i * 0.7; this.part(e.x + Math.cos(b) * 7, e.y - some(4, 30), Math.cos(b) * 40, some(-40, 10), 0, some(0.3, 0.6), pick(LAUGH), 2); } this.ring(e.x, e.y - 14, 22, 3, 0.24, 0xc9a8ff, 5, 0.4); this.puffsAt(e.x, e.y, 4, 24, 9, 0.6, 0.45);
      for (i = 1; i < 6; i++) this.part(ease(e.x, e.tx, i / 6), ease(e.y, e.ty, i / 6) - 14, 0, -14, 0, 0.4, 0xc9a8ff, 3);
    }, burst: function (e, near) { this.say('muncul', near ? 1 : 3, e.x, e.y); this.ring(e.x, e.y - 12, 3, e.r + 3, 0.3, 0xc9a8ff, 5, 0.45); this.burst(e.x, e.y - 14, 16, LAUGH, 110); this.puffsAt(e.x, e.y, 3, 22, 8, 0.5, 0.4); } },
    jerit: { land: 'zap', cast: function (e, who, quiet) { this.ring(e.x, e.y - 14, 60, 8, 0.38, 0x8f6ad0, 5, 0.2); this.motif('hilai', e.x, e.y - 12, 34, quiet ? 0.55 : 1, 0xc9a8ff); },
      burst: function (e, near) {
        var self = this, i, a; for (i = 0; i < 4; i++) this.ring(e.x, e.y - 8, 6 + i * 8, e.r + 4 - i * 6, 0.34 + i * 0.09, i % 2 ? 0xffffff : 0xc9a8ff, 7 - i, i ? 0.12 : 0.4);
        var im = this.add.image(e.x, e.y, 'moba', 'gema').setVisible(false); this.movers.push({ im: im, t: 0, life: 0.55, step: function (k) { shiver(self.over, e.x, e.y - 8, 12 + (e.r - 8) * Math.sqrt(k), 0xe4d4ff, 4 * (1 - k) + 1, 1 - k, self.time.now); } });
        for (i = 0; i < 26; i++) { a = i * 0.2417; this.part(e.x + Math.cos(a) * 14, e.y - 10 + Math.sin(a) * 12, Math.cos(a) * some(150, 260), Math.sin(a) * some(120, 200), 0, some(0.25, 0.45), pick(LAUGH), 2); } if (near) this.shake(6, 340);
      } },
    // ---- Kudin, Leman and Sani: first smoke, then a durian, then a song
    asap: { land: 'puff', cast: function (e, who, quiet) { this.motif('hilai', e.x, e.y - 14, 18, quiet ? 0.5 : 0.9, 0xc9a8ff); },
      burst: function (e, near) { var i, a; this.ring(e.x, e.y - 4, 6, e.r + 4, 0.36, 0xe8e0f4, 6, 0.4); for (i = 0; i < 7; i++) { a = i * 0.898; this.puffsAt(e.x + Math.cos(a) * e.r * 0.5, e.y - 4 + Math.sin(a) * e.r * 0.4, 2, 24, 13, 0.9, 0.6); } this.burst(e.x, e.y - 10, 10, [0xc9a8ff, 0xffffff], 70); } },
    durian: { land: 'thump', cast: function (e) {
      var self = this, im = this.add.image(e.x, e.y - 24, 'moba', 'durian_s').setDepth(1500); this.movers.push({ im: im, t: 0, life: 0.35, step: function (k) { im.setPosition(ease(e.x, e.tx, k), ease(e.y, e.ty, k) - 8 - Math.sin(k * Math.PI) * 52 - 14 * (1 - k)).setRotation(k * 8 * (e.ax < 0 ? -1 : 1)); if (Math.random() < 0.5) self.part(im.x, im.y, 0, 10, 0, 0.3, 0xb8d060, 2); } });
    }, burst: function (e, near) { this.say('buah', near ? 1 : 3, e.x, e.y); this.ring(e.x, e.y, 5, e.r + 3, 0.3, 0xb8d060, 5, 0.4); this.crack(e.x, e.y, e.r * 0.6); this.burst(e.x, e.y - 8, 18, [0x8aa83e, 0xb8d060, 0xffe9a0, 0x5a7426], 130); this.puffsAt(e.x, e.y + 1, 4, 28, 9, 0.5, 0.5); if (near) this.shake(3, 150); } },
    sorak: { cast: function (e, who, quiet) {
      var sk = S.castOf(who, e), i, a; this.ring(e.x, e.y - 4, 8, sk.range, 0.55, 0x8fe4ff, 4, 0.16); this.motif('restu', e.x, e.y - 8, 24, quiet ? 0.55 : 1, 0x8fe4ff);
      for (i = 0; i < 16; i++) { a = i * 0.393; this.part(e.x + Math.cos(a) * 14, e.y - 16 + Math.sin(a) * 10, Math.cos(a) * 90, Math.sin(a) * 70 - 30, 30, 0.7, FOUR[i % 4], 3); }
      this.heroViews.forEach(function (v) { if (v.h.team === who.team && v.h.hp > 0 && S.dist(v.h, who) <= sk.range + 2) for (i = 0; i < 6; i++) this.part(v.h.x + some(-10, 10), v.h.y - some(0, 16), 0, -42, 0, 0.55, i % 2 ? 0x8fe4ff : 0xffffff, 2); }, this);
    } },
    rempuh: { land: 'thump', cast: function (e, who, quiet) { this.motif('langkah', e.x, e.y - 6, 26, quiet ? 0.55 : 1, 0xffd166); this.puffsAt(e.x, e.y + 1, 6, 34, 9, 0.5, 0.5); this.streaks(e.x, e.y - 12, e.ax, e.ay, quiet ? 8 : 18, FOUR, 320, 30); } },
    empat: { land: 'zap', cast: function (e, who, quiet) { var i; for (i = 0; i < 4; i++) this.ring(e.x + (i - 1.5) * 9, e.y - 14, 30, 5, 0.4, FOUR[i], 3, 0.15); this.motif('suria', e.x, e.y - 8, 36, quiet ? 0.55 : 1, 0xffd166); },
      burst: function (e, near) {
        var i, k; this.say('empatsinar', near ? 1 : 3, e.x, e.y); if (near) this.shake(6, 320); this.rays.push({ x: e.x, y: e.y, ax: e.ax, ay: e.ay, len: e.len, r: e.r, t: 0, life: 0.6 }); this.ring(e.x + e.ax * e.len, e.y + e.ay * e.len, 6, 40, 0.4, 0xffffff, 6, 0.4);
        for (i = 0; i < 40; i++) { k = Math.random() * e.len; var s = some(-e.r, e.r); this.part(e.x + e.ax * k - e.ay * s, e.y + e.ay * k + e.ax * s, e.ax * 130, e.ay * 130 - 20, 0, some(0.3, 0.6), FOUR[Math.max(0, Math.min(3, Math.floor((s / e.r + 1) * 2)))], 3); }
      } },
    // ---- Si Kelam
    telan: { land: 'gigit', cast: function (e, who, quiet) {   // light is torn out of everything before him, and he swallows it
      var sk = S.castOf(who, e), a = Math.atan2(e.ay, e.ax), i, b, r; this.sweep(e.x, e.y - 10, sk.range, a - sk.half, sk.half * 2, 0.26, 0xa58ae8, 0.8); this.sweep(e.x, e.y - 10, sk.range * 0.6, a + sk.half, -sk.half * 2, 0.3, 0x5e4a8c, 0.8);
      for (i = 0; i < (quiet ? 12 : 30); i++) { b = a + some(-sk.half, sk.half); r = some(24, sk.range); this.part(e.x + Math.cos(b) * r, e.y - 12 + Math.sin(b) * r, -Math.cos(b) * r * 2.4, -Math.sin(b) * r * 2.4, 0, 0.38, i % 3 ? pick([0xffe9a8, 0xffffff]) : 0xa58ae8, 2); }
    } },
    larut: { cast: function (e, who, quiet) { this.ring(e.x, e.y, 30, 4, 0.34, 0x5e4a8c, 6, 0.5); for (var i = 0; i < (quiet ? 8 : 20); i++) this.part(e.x + some(-12, 12), e.y - some(0, 34), some(-16, 16), 46, 0, 0.45, pick(GLOOM), 3); this.puffsAt(e.x, e.y + 1, 3, 26, 9, 0.5, 0.35); } },
    gelap: { land: 'gigit', cast: function (e, who, quiet) { this.ring(e.x, e.y, 90, 12, 0.32, 0x5e4a8c, 7, 0.25); this.motif('hilai', e.x, e.y - 10, 44, quiet ? 0.55 : 1, 0xa58ae8); },
      burst: function (e, near) { this.ring(e.x, e.y, 8, e.r + 6, 0.5, 0xa58ae8, 6, 0.5); this.burst(e.x, e.y - 8, 26, GLOOM, 130); if (near) this.shake(4, 260); },
      lies: function (g, z, k, foe, time) {   // night on the ground: heavy in the middle, with eyes that open and close
        var i, a, r, o = this.over, up = part01(z.left * 3) * part01((3.6 - z.left) * 5); g.fillStyle(0x120d1e, 0.62 * k * up).fillCircle(z.x, z.y, z.r); g.fillStyle(0x231a38, 0.5 * k * up).fillCircle(z.x, z.y, z.r * 0.7);
        for (i = 0; i < 9; i++) { a = i * 0.698 + time / (i % 2 ? 900 : -1100); r = z.r * (0.86 + Math.sin(time / 260 + i) * 0.1); g.fillStyle(0x231a38, 0.55 * k * up).fillCircle(z.x + Math.cos(a) * r, z.y + Math.sin(a) * r, 13); }
        g.lineStyle(2, foe ? 0xff4a3c : 0xa58ae8, 0.85 * k * up).strokeCircle(z.x, z.y, z.r); o.fillStyle(0x120d1e, 0.2 * k * up).fillCircle(z.x, z.y, z.r);
        for (i = 0; i < 5; i++) { a = i * 2.4 + 0.6; r = z.r * (0.35 + i * 0.12); var open = Math.max(0, Math.sin(time / 420 + i * 1.7)); if (open > 0.1) o.fillStyle(0xdcd4ff, 0.8 * k * up).fillEllipse(z.x + Math.cos(a) * r - 4, z.y + Math.sin(a) * r, 5, 4 * open).fillEllipse(z.x + Math.cos(a) * r + 4, z.y + Math.sin(a) * r, 5, 4 * open); }
        if (Math.random() < 0.5 * k) { a = Math.random() * 6.28; r = Math.random() * z.r; this.part(z.x + Math.cos(a) * r, z.y + Math.sin(a) * r, 0, -40, 0, 0.6, pick(GLOOM), 3); } return true;
      } }
  });

  Object.assign(LC.MobaScene.prototype, {
    rayFrame: function (g, dt) {   // Empat Sekawan: one beam for each of them, and one for you
      var i, j, n = 0, q, k, u, w, t = this.time.now;
      for (i = 0; i < this.rays.length; i++) {
        q = this.rays[i]; q.t += dt; if (q.t >= q.life) continue; this.rays[n++] = q; k = q.t / q.life; u = Math.min(1, k * 5); w = 1 - part01((k - 0.35) / 0.65);
        for (j = 0; j < 4; j++) { var off = (j - 1.5) * q.r * 0.46, s = Math.sin(t / 60 + j * 1.6) * 2; g.fillStyle(FOUR[j], 0.85 * w).fillPoints(this.band(q.x - q.ay * (off + s), q.y - 10 + q.ax * (off + s), q.ax, q.ay, q.len * u, q.r * 0.3 * (0.6 + w * 0.4)), true); }
        g.fillStyle(0xffffff, 0.75 * w).fillPoints(this.band(q.x, q.y - 10, q.ax, q.ay, q.len * u, q.r * 0.2 * w), true);
      }
      this.rays.length = n;
    },
    // after the hero has been drawn: fear, a song in the ears, the dark
    lastMarks: function (g, o, v, time) {
      var h = v.h, x = v.rx, y = v.ry, tall = LC.MobaMoves.tall(h), i, a, u; if (h.hp <= 0) return;
      if (S.effect(h, 'fear')) {   // drops of sweat, and a laugh that will not leave the head
        shiver(o, x, y - tall - 2, 9, 0xc9a8ff, 1.8, 0.95, time); for (i = 0; i < 2; i++) { u = (time / 380 + i * 0.5) % 1; o.fillStyle(0xbfe8ff, 1 - u).fillCircle(x + (i ? 11 : -11) * (1 + u * 0.5), y - tall + 5 + u * 9, 2.2 - u); }
      }
      if (S.effect(h, 'charm')) {   // notes circle the head
        for (i = 0; i < 3; i++) { a = time / 330 + i * 2.094; var nx = x + Math.cos(a) * 14, ny = y - tall - 1 + Math.sin(a) * 4; (Math.sin(a) > 0 ? o : g).fillStyle(i ? 0x8fe4f0 : 0xff8ab8, 1).fillEllipse(nx, ny, 5, 4); (Math.sin(a) > 0 ? o : g).lineStyle(1.6, i ? 0x8fe4f0 : 0xff8ab8, 1).lineBetween(nx + 2, ny, nx + 2, ny - 7); }
      }
      if (S.effect(h, 'mute')) {   // no light left for a skill
        o.fillStyle(0x120d1e, 0.85).fillCircle(x, y - tall - 6, 7); o.lineStyle(2, 0xa58ae8, 1).strokeCircle(x, y - tall - 6, 7); o.lineBetween(x - 4, y - tall - 2, x + 4, y - tall - 10);
      }
      if (v.on && S.spec(h).passive.night && this.m.night && Math.random() < 0.16) this.part(x + some(-10, 10), y - some(2, 26), some(-6, 6), -20, 0, 0.6, pick(GLOOM), 2);   // Anak Malam
    }
  });
})(window.LC);
