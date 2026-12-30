/* Lima Pendekar on screen: the skills of Puteri Sejinjang, Puteri Gunung Ledang, the little Naga and Si Tanggang (v3.90).
 * What the words of an entry mean stands at the top of MobaCast.js. Below: what is seen on a hero who is stone, cursed, in the mist
 * or under water. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var S = LC.Moba, K = LC.MobaCast;
  function ease(a, b, k) { return a + (b - a) * k; }
  function part01(v) { return Math.max(0, Math.min(1, v)); }
  function some(a, b) { return a + Math.random() * (b - a); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  var PETAL = [0xff9ac8, 0xffffff, 0xffd6ea], SEA = [0xffffff, 0x9fe8ff, 0x4ab8e0], STONE = [0xc3cad8, 0x8d95a6, 0x5a6274], HUSK = [0xfff0b0, 0xe6c583, 0xffffff];

  Object.assign(K.skills, {
    // ---- Puteri Sejinjang
    belah: { land: 'thump', cast: function (e, who, quiet) { this.motif('langkah', e.x, e.y - 4, 24, quiet ? 0.55 : 1, 0xffb45a); },
      burst: function (e, near) {   // the ground opens, and stones jump out of it all along
        var self = this, i, k, n = 6; this.say('retak', near ? 1 : 3, e.x, e.y); if (near) this.shake(4, 200);
        for (i = 0; i < n; i++) {
          k = (i + 0.6) / n; var x = e.x + e.ax * e.len * k, y = e.y + e.ay * e.len * k; if (i % 2 === 0) this.crack(x, y, e.r * 0.7);
          (function (x, y, late) {
            var im = self.add.image(x, y, 'moba', 'rock').setOrigin(0.5, 0.9).setVisible(false).setScale(some(0.4, 0.72)).setFlipX(Math.random() < 0.5);
            self.movers.push({ im: im, t: -late, life: 0.42, step: function (u) { if (u < 0) return; im.setVisible(true).setPosition(x, y + 3 - Math.sin(u * Math.PI) * 20).setDepth(y + 2).setAlpha(u > 0.75 ? (1 - u) * 4 : 1); } });
          })(x + some(-5, 5), y + some(-5, 5), i * 0.035);
          this.puffsAt(x, y, 2, 24, 8, 0.6, 0.5); this.part(x, y - 4, some(-60, 60), some(-160, -90), 420, 0.5, i % 2 ? 0xb98757 : 0xe6c583, 3);
        }
        this.ring(e.x + e.ax * 12, e.y + e.ay * 12, 4, 26, 0.26, 0xffd6a0, 4, 0.4);
      } },
    tampi: { land: 'puff', cast: function (e, who, quiet) {
      var sk = S.castOf(who, e), i, a = Math.atan2(e.ay, e.ax), b, n = quiet ? 14 : 34;
      for (i = 0; i < n; i++) { b = a + some(-sk.half, sk.half); this.part(e.x + Math.cos(b) * 12, e.y - 12 + Math.sin(b) * 12, Math.cos(b) * some(110, 260), Math.sin(b) * some(110, 260), 40, some(0.3, 0.55), pick(HUSK), Math.random() < 0.4 ? 3 : 2); }
      for (i = 1; i < 4; i++) this.sweep(e.x, e.y - 8, sk.range * i / 3.2, a - sk.half, sk.half * 2, 0.24 + i * 0.05, i % 2 ? 0xffe9a8 : 0xffffff, 0.6);
      this.motif('pantul', e.x, e.y - 14, 22, quiet ? 0.55 : 1, 0xffd166); this.ring(e.x, e.y - 14, 26, 15, 0.26, 0xffe9a8, 3);
    } },
    lesung: { land: 'thump', cast: function (e, who, quiet) { this.ring(e.tx, e.ty, S.castOf(who, e).r, 12, 0.55, 0xffb45a, 4, 0.2); this.motif('suria', e.x, e.y - 6, 34, quiet ? 0.55 : 1, 0xffb45a); },
      burst: function (e, near) {   // each time the pestle comes down
        var i; this.say('antan', near ? 1 : 3, e.x, e.y); this.ring(e.x, e.y, 14, e.r + 4, 0.34, 0xffc46a, 6, 0.35); this.ring(e.x, e.y, 6, e.r * 0.6, 0.24, 0xffffff, 4, 0.3); this.crack(e.x, e.y, e.r * 0.7); this.puffsAt(e.x, e.y + 4, 6, 46, 11, 0.6, 0.6);
        for (i = 0; i < 16; i++) this.part(e.x + some(-22, 22), e.y - 20, some(-130, 130), some(-230, -110), 460, 0.6, pick(HUSK), Math.random() < 0.5 ? 3 : 2); if (near) this.shake(5, 180);
      },
      decal: function (d, z) { d.ims.push(this.add.image(z.x, z.y, 'moba', 'lesung').setOrigin(0.5, 0.72).setVisible(false), this.add.image(z.x, z.y, 'moba', 'antan_b').setOrigin(0.5, 0.96).setVisible(false)); },
      draw: function (d, x, y, k) {
        var z = d.z, a = d.ims[0], b = d.ims[1], on = this.sees(x, y, 70), fall = z.wait > 0 ? part01(1 - z.wait / 0.3) : 1, D0 = LC.MobaData.heroes.sejinjang.skills[2], gap = D0.last / D0.ticks, u, up;
        a.setVisible(on && fall > 0); b.setVisible(on && fall > 0); if (!on) return;
        a.setPosition(x, y + 10 - (1 - fall * fall) * 150).setDepth(y - 6).setAlpha(k * (z.wait > 0 ? 1 : part01(z.left * 6 + 0.35)));
        u = z.wait > 0 ? 0.5 : ((D0.last - Math.max(0, z.left)) / gap) % 1; up = z.wait > 0 ? 1 : u < 0.62 ? Math.sin(u / 0.62 * Math.PI / 2) : 1 - Math.pow((u - 0.62) / 0.38, 2);   // slowly up, and down like a stone
        b.setPosition(x, a.y - 17 - up * 44).setDepth(y + 40).setAlpha(a.alpha);
      }, lies: function (g, z, k, foe) { g.fillStyle(0x7a4a2c, 0.2 * k).fillCircle(z.x, z.y, z.r); g.lineStyle(2, foe ? 0xff4a3c : 0xffc46a, 0.85 * k).strokeCircle(z.x, z.y, z.r); return true; }
    },
    // ---- Puteri Gunung Ledang
    jambatan: { land: 'zap', cast: function (e, who, quiet) { this.streaks(e.x + e.ax * 10, e.y - 6 + e.ay * 10, e.ax, e.ay, quiet ? 8 : 16, [0xffd957, 0xffffff], 300, 14); },
      burst: function (e, near) { var i, k; this.say('emas', near ? 1 : 3, e.x, e.y); for (i = 0; i < 22; i++) { k = Math.random() * e.len; this.part(e.x + e.ax * k - e.ay * some(-e.r, e.r), e.y + e.ay * k + e.ax * some(-e.r, e.r), 0, some(-90, -30), 0, 0.5, i % 3 ? 0xffe27a : 0xffffff, 2); } },
      lies: function (g, z, k, foe, time) {   // planks of gold, one after another, with a rail on both sides
        var sk = LC.MobaData.heroes.ledang.skills[0], up = part01((sk.last - z.left) * 5), out = part01(z.left * 4), n = Math.floor(z.len / 7), i, u, w = z.r, x, y, nx = -z.ay, ny = z.ax, h, c;
        g.fillStyle(0x3a2a18, 0.25 * k * out).fillPoints(this.band(z.x, z.y + 3, z.ax, z.ay, z.len * up, w + 1), true);
        for (i = 0; i < n; i++) {
          u = (i + 0.5) / n; if (u > up) break; x = z.x + z.ax * z.len * u; y = z.y + z.ay * z.len * u; h = Math.sin(u * Math.PI) * 5; c = (Math.floor(time / 90) - i) % 9 === 0 ? 0xffffff : i % 2 ? 0xffd957 : 0xf0b83a;
          g.lineStyle(5.4, c, 0.95 * k * out).lineBetween(x + nx * w, y + ny * w - h, x - nx * w, y - ny * w - h);
        }
        for (i = -1; i < 2; i += 2) { var pts = []; for (u = 0; u <= up; u += 0.1) pts.push({ x: z.x + z.ax * z.len * u + nx * w * i, y: z.y + z.ay * z.len * u + ny * w * i - 7 - Math.sin(u * Math.PI) * 5 }); if (pts.length > 1) g.lineStyle(2.4, 0xfff3b4, 0.95 * k * out).strokePoints(pts, false); pts.forEach(function (p, j) { if (j % 3 === 0) { g.lineStyle(2, 0xd99a2e, k * out).lineBetween(p.x, p.y, p.x, p.y + 7); g.fillStyle(0xffffff, k * out).fillCircle(p.x, p.y - 1, 1.8); } }); }
        if (Math.random() < 0.5 * k) { u = Math.random(); this.part(z.x + z.ax * z.len * u + some(-8, 8), z.y + z.ay * z.len * u, 0, -36, 0, 0.6, Math.random() < 0.5 ? 0xffe27a : 0xff9ac8, 2); }
        return true;
      } },
    embun: { cast: function (e, who, quiet) {
      var sk = S.castOf(who, e), i, a, r;
      this.ring(e.x, e.y - 2, 10, sk.range, 0.6, 0x9ff0d8, 5, 0.22); this.ring(e.x, e.y - 2, 4, sk.range * 0.6, 0.45, 0xffffff, 3, 0.15);
      for (i = 0; i < (quiet ? 16 : 34); i++) { a = Math.random() * 6.28; r = Math.sqrt(Math.random()) * sk.range; this.part(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r - 40, some(-14, 14), some(40, 70), 0, some(0.4, 0.75), i % 3 ? 0x9ff0d8 : pick(PETAL), 2); }   // it falls like dew
      this.heroViews.forEach(function (v) { if (v.h.team === who.team && v.h.hp > 0 && S.dist(v.h, who) <= sk.range + 2) { this.motif('restu', v.h.x, v.h.y - 6, 20, quiet ? 0.6 : 1, 0x9ff0d8); for (i = 0; i < 5; i++) this.part(v.h.x + some(-10, 10), v.h.y - some(0, 14), 0, -40, 0, 0.5, i % 2 ? 0x9ff0d8 : 0xffffff, 2); } }, this);
    } },
    kabus: { land: 'puff', cast: function (e, who, quiet) { this.motif('restu', e.x, e.y - 6, 40, quiet ? 0.55 : 1, 0xeafcf6); this.ring(e.x, e.y, 60, 10, 0.3, 0xeafcf6, 4); },
      burst: function (e, near) { var i, a; this.ring(e.x, e.y, 10, e.r + 6, 0.6, 0xeafcf6, 9, 0.5); for (i = 0; i < 12; i++) { a = i * 0.524; this.puffsAt(e.x + Math.cos(a) * e.r * 0.5, e.y + Math.sin(a) * e.r * 0.5, 2, 40, 16, 1.2, 0.55); } },
      lies: function (g, z, k, foe, time) {   // banks of mist that turn slowly, above and below whoever is in it
        var i, a, r, o = this.over, up = part01(z.left * 2.5) * part01((4.2 - z.left) * 3), c = foe ? 0xffc4b8 : 0xeafcf6;
        g.fillStyle(0xd8efe8, 0.3 * up * k).fillCircle(z.x, z.y, z.r); g.lineStyle(2, foe ? 0xff4a3c : 0xbfe6df, 0.8 * k * up).strokeCircle(z.x, z.y, z.r);
        for (i = 0; i < 13; i++) { a = i * 2.4 + time / (i % 2 ? 3400 : -4200); r = z.r * Math.sqrt((i + 0.6) / 13) * 0.86; (i % 3 ? o : g).fillStyle(i % 2 ? 0xffffff : c, (i % 3 ? 0.17 : 0.4) * up).fillEllipse(z.x + Math.cos(a) * r, z.y + Math.sin(a) * r - 6, 44 + i % 4 * 9, 19 + i % 3 * 4); }
        if (Math.random() < 0.3 * k) { a = Math.random() * 6.28; r = Math.random() * z.r; this.part(z.x + Math.cos(a) * r, z.y + Math.sin(a) * r, some(-16, 16), -14, 0, 0.9, pick(PETAL), 2); }
        return true;
      } },
    // ---- Naga Kecil
    pancut: { fly: 'pancut', land: 'splash', cast: function (e, who, quiet) { this.streaks(e.x + e.ax * 18, e.y - 24 + e.ay * 14, e.ax, e.ay, quiet ? 9 : 20, SEA, 340, 16); this.ring(e.x + e.ax * 18, e.y - 22 + e.ay * 14, 3, 18, 0.22, 0xc8f4ff, 4, 0.5); } },
    selam: { land: 'splash', cast: function (e, who, quiet) {   // down he goes. What can be seen until he comes up is a ring on the water
      var self = this, sk = S.castOf(who, e), v = this.heroViews[who.id - 1], im = this.add.image(e.x, e.y, 'moba', 'riak').setAlpha(0), was = 0; if (v) v.under = this.m.t + sk.time;
      this.pool(e.x, e.y, quiet ? 0.6 : 1);
      this.movers.push({ im: im, t: 0, life: sk.time, step: function (k) { var x = ease(e.x, e.tx, k), y = ease(e.y, e.ty, k); im.setPosition(x, y).setDepth(y - 8).setAlpha(quiet ? 0.5 : 0.9); if (k - was > 0.16) { was = k; self.ring(x, y, 3, 14, 0.3, 0x9fe8ff, 2); self.part(x, y, some(-20, 20), -50, 200, 0.3, 0xc8f4ff, 2); } } });
    }, burst: function (e, near) { this.say('percikair', near ? 1 : 3, e.x, e.y); this.pool(e.x, e.y, 1.3); this.ring(e.x, e.y - 2, 6, e.r + 4, 0.34, 0x9fe8ff, 5, 0.35); } },
    ombak: { fly: 'ombak', upright: 1, land: 'splash', cast: function (e, who, quiet, mine) { this.pool(e.x, e.y, quiet ? 0.8 : 1.6); this.motif('langkah', e.x, e.y - 6, 40, quiet ? 0.55 : 1, 0x4ab8e0); if (mine) this.shake(4, 260); },
      wake: function (v, s) {   // foam to both sides of the wave
        var i, nx = -s.ty, ny = s.tx; for (i = -1; i < 2; i += 2) { this.part(v.x + nx * 26 * i, v.y + ny * 26 * i, nx * 50 * i, ny * 50 * i - 40, 160, 0.4, pick(SEA), 3); this.ring(v.x + nx * 20 * i, v.y + ny * 20 * i, 3, 13, 0.3, 0xc8f4ff, 2); }
        this.part(v.x + some(-14, 14), v.y - some(4, 34), some(-30, 30), -70, 260, 0.4, 0xffffff, 2);
      } },
    // ---- Si Tanggang
    karang: { land: 'crash', cast: function (e, who, quiet) { this.ring(e.tx, e.ty, S.castOf(who, e).r, 8, 0.38, 0xe8788e, 3, 0.2); this.motif('restu', e.x, e.y - 8, 20, quiet ? 0.5 : 0.9, 0x7fd8ff); },
      burst: function (e, near) {
        var self = this, im = this.add.image(e.x, e.y + 5, 'moba', 'karang').setOrigin(0.5, 0.96).setDepth(e.y + 3), i;
        this.say('batukarang', near ? 1 : 3, e.x, e.y); this.crack(e.x, e.y, e.r * 0.8); this.ring(e.x, e.y, 4, e.r + 3, 0.28, 0xffb0bc, 4, 0.35); this.puffsAt(e.x, e.y + 2, 4, 30, 9, 0.6, 0.5);
        this.movers.push({ im: im, t: 0, life: 0.95, step: function (k) { var up = k < 0.1 ? k * 10 * 1.12 : k < 0.18 ? 1.12 - (k - 0.1) * 1.5 : k > 0.75 ? 1 - (k - 0.75) * 4 : 1; im.setScale(1, Math.max(0.01, up)).setAlpha(k > 0.75 ? 1 - (k - 0.75) * 3.4 : 1); if (k > 0.72 && Math.random() < 0.5) self.part(e.x + some(-14, 14), e.y - some(4, 30), some(-20, 20), 20, 200, 0.4, 0xffb0bc, 2); } });
        for (i = 0; i < 9; i++) this.part(e.x + some(-12, 12), e.y - 6, some(-90, 90), some(-200, -90), 420, 0.5, [0xe8788e, 0xffd6dc, 0x5fb0c8][i % 3], 3);
      } },
    jadibatu: { land: 'crash', cast: function (e, who, quiet) {   // stone runs up him from the ground
        var i, a, n = LC.Display.effectCount(quiet ? 10 : 20); this.ring(e.x, e.y - 14, 38, 12, 0.26, 0xc3cad8, 5, 0.3); this.puffsAt(e.x, e.y + 2, 4, 34, 8, 0.5, 0.5);
        for (i = 0; i < n; i++) { a = i / n * 6.283; this.part(e.x + Math.cos(a) * 34, e.y - 10 + Math.sin(a) * 22, -Math.cos(a) * 130, -Math.sin(a) * 84, 0, 0.24, pick(STONE), i % 2 ? 3 : 2); }
      },
      burst: function (e, near) {   // and blows apart, as far as the circle goes
        var self = this, i, n = LC.Display.effectCount(this.calm ? 8 : 15), a; this.say('pecahbatu', near ? 1 : 3, e.x, e.y); if (near) this.shake(7, 340);
        this.flare(e.x, e.y, e.r * 1.6, 0xffb347, 1, 0.5); this.shatter(e.x, e.y, e.r * 0.5, 0xffb347);
        this.ring(e.x, e.y - 4, 10, e.r + 4, 0.34, 0xffd166, 9, 0.5); this.ring(e.x, e.y - 6, 4, e.r * 0.66, 0.24, 0xffffff, 6, 0.6); this.ring(e.x, e.y - 2, e.r * 0.5, e.r + 14, 0.5, 0xc3cad8, 3); this.puffsAt(e.x, e.y, 7, e.r * 1.5, 13, 0.8, 0.6);
        for (i = 0; i < n; i++) (function (a, far, high, k) {   // pieces of the statue. They bounce once and lie there
          var im = self.add.image(e.x, e.y - 14, 'moba', 'bongkah' + k), spin = some(-9, 9), dx = Math.cos(a) * far, dy = Math.sin(a) * far * 0.8;
          self.movers.push({ im: im, t: 0, life: some(0.75, 1.05), step: function (u) {
            var v = Math.min(1, u * 1.9), z = v < 0.72 ? 14 * (1 - v / 0.72) + Math.sin(v / 0.72 * Math.PI) * high : Math.sin((v - 0.72) / 0.28 * Math.PI) * high * 0.2;
            im.setPosition(e.x + dx * v, e.y + dy * v - z).setDepth(e.y + dy * v + 4).setRotation(spin * v).setAlpha(u > 0.75 ? (1 - u) * 4 : 1);
          } });
        })(i / n * 6.283 + some(-0.2, 0.2), e.r * some(0.5, 1.1), some(16, 44), i % 3);
        for (i = 0; i < 24; i++) { a = i * 0.2618; this.part(e.x + Math.cos(a) * 10, e.y - 12 + Math.sin(a) * 8, Math.cos(a) * some(130, 270), Math.sin(a) * some(100, 200) - 40, 260, some(0.3, 0.5), i % 3 ? pick(STONE) : i % 2 ? 0xffe27a : 0xffb347, i % 2 ? 4 : 2); }
      } },
    sumpah: { land: 'crash', cast: function (e, who, quiet) { this.motif('suria', e.x, e.y - 8, 40, quiet ? 0.55 : 1, 0x7fd8ff); this.ring(e.x, e.y - 12, 44, 8, 0.34, 0xe2f6ff, 4); },
      burst: function (e, near) {   // a cold light, and dust of stone where it passed
        var i, k, x, y; this.say('sihir', near ? 1 : 3, e.x, e.y); if (near) this.shake(4, 260); this.motif('langkah', e.x, e.y - 6, 34, 1, 0x7fd8ff);
        this.glares.push({ x: e.x, y: e.y, ax: e.ax, ay: e.ay, len: e.len, r: e.r, t: 0, life: 0.55 });
        for (i = 0; i < 40; i++) { k = Math.random() * e.len; x = e.x + e.ax * k - e.ay * some(-e.r, e.r); y = e.y + e.ay * k + e.ax * some(-e.r, e.r); this.part(x, y, e.ax * 60, e.ay * 60 - some(10, 60), 90, some(0.4, 0.8), i % 3 ? pick(STONE) : 0xbff4ff, i % 2 ? 3 : 2); }
      } }
  });

  Object.assign(LC.MobaScene.prototype, {
    pool: function (x, y, big) {   // water thrown up
      var i, a; this.ring(x, y, 4, 24 * big, 0.36, 0x4ab8e0, 5, 0.4); this.ring(x, y, 2, 14 * big, 0.26, 0xffffff, 3, 0.3); this.puffsAt(x, y, 2, 20 * big, 6, 0.4, 0.35);
      for (i = 0; i < 14 * big; i++) { a = Math.random() * 6.28; this.part(x + Math.cos(a) * 8, y + Math.sin(a) * 5, Math.cos(a) * 70 * big, -some(90, 210) * Math.sqrt(big), 430, 0.6, pick(SEA), Math.random() < 0.4 ? 3 : 2); }
    },
    glareFrame: function (g, dt) {   // the light of Sumpah Batu
      var i, n = 0, q, k, u, w;
      for (i = 0; i < this.glares.length; i++) {
        q = this.glares[i]; q.t += dt; if (q.t >= q.life) continue; this.glares[n++] = q; k = q.t / q.life; u = Math.min(1, k * 4); w = 1 - part01((k - 0.3) / 0.7);
        g.fillStyle(0x7fd8ff, 0.4 * w).fillPoints(this.band(q.x, q.y - 8, q.ax, q.ay, q.len * u, q.r), true); g.fillStyle(0xe2f6ff, 0.55 * w).fillPoints(this.band(q.x, q.y - 8, q.ax, q.ay, q.len * u, q.r * 0.55), true); g.fillStyle(0xffffff, 0.8 * w).fillPoints(this.band(q.x, q.y - 8, q.ax, q.ay, q.len * u, q.r * 0.18), true);
      }
      this.glares.length = n;
    },
    // Jadi Batu: which picture of the statue. 0 whole, 1 cracked, 2 light in the cracks: it is about to burst
    // Si Tanggang has a statue of his own. In My Hero anybody can have this skill: they turn grey instead
    carved: function (h) { var o = K.heroes[h.kind]; return !!o && !!o.poses.stone; },
    stoneStep: function (v) {
      if (v.rockAt === undefined) { v.rockAt = this.m.t; v.rockN = 0; }
      var k = (this.m.t - v.rockAt) / LC.MobaData.heroes.tanggang.skills[1].wait; return k < 0.38 ? 0 : k < 0.72 ? 1 : 2;
    },
    statue: function (g, v) {   // while he stands there: green for what he gets back, grit from every new crack, and at the end he trembles
      var h = v.h, x = v.rx, y = v.ry, n = this.stoneStep(v), i, a = 0.2 + 0.1 * Math.sin(this.time.now / 110);
      if (n < 2) { g.fillStyle(0x8fe388, a).fillEllipse(x, y + 2, 46, 20); g.fillStyle(0xd8ffc8, a).fillEllipse(x, y + 2, 28, 12); } else { g.fillStyle(0xffb347, a + 0.16).fillEllipse(x, y + 2, 50, 22); g.fillStyle(0xffe27a, a + 0.16).fillEllipse(x, y + 2, 30, 13); }
      if (n < 2 && h.hp < h.max && Math.random() < 0.1 && this.parts.length < 200) this.parts.push({ x: x + some(15, 23) * (Math.random() < 0.5 ? -1 : 1), y: y - some(0, 16), vx: 0, vy: -34, g: 0, t: 0, life: some(0.5, 0.8), c: 0x8fe388, s: 1, plus: true });
      if (n !== v.rockN) { v.rockN = n; this.say('retakbatu', h.id === this.myId ? 1 : 3, x, y, false, n); for (i = 0; i < 9; i++) this.part(x + some(-9, 9), y - some(6, 32), some(-60, 60), some(-70, -10), 420, 0.45, pick(STONE), i % 2 ? 3 : 2); }
      if (n > 1 && !this.calm) v.spr.x += Math.sin(this.time.now / 14) * 1.3;
    },
    // stone, a curse, under water. After the hero has been drawn
    moreMarks: function (g, o, v, time) {
      var h = v.h, x = v.rx, y = v.ry, tall = LC.MobaMoves.tall(h), i, a, stone = h.hp > 0 && !!S.effect(h, 'stoned');
      if (v.under) { if (this.m.t < v.under && h.hp > 0) v.spr.setAlpha(0); else v.under = 0; }
      if (h.rock && h.hp > 0) this.statue(g, v); else if (v.rockAt !== undefined) v.rockAt = undefined;
      if (stone && !(h.rock && this.carved(h))) {
        if (!v.stony) { v.stony = true; this.ring(x, y - 14, 28, 12, 0.24, 0xc3cad8, 4); }
        if (!(v.hurtT > 0)) v.spr.setTint(0x8b93a4); v.hold = time + 70;   // not a finger moves
        o.lineStyle(1.6, h.rock && v.rockN > 1 ? 0xffd166 : 0xc3cad8, 0.9); o.lineBetween(x - 5, y - tall * 0.72, x - 1, y - tall * 0.5).lineBetween(x - 1, y - tall * 0.5, x - 6, y - tall * 0.34).lineBetween(x + 6, y - tall * 0.44, x + 3, y - tall * 0.2);
        g.fillStyle(0x6d7688, 0.95).fillEllipse(x, y + 2, 34, 12); g.fillStyle(0x9aa2b2, 0.95).fillEllipse(x - 2, y + 1, 26, 7);
        for (i = 0; i < 4; i++) g.fillStyle(i % 2 ? 0x8d95a6 : 0xb4bccb, 1).fillTriangle(x - 17 + i * 8, y + 5, x - 13 + i * 8, y - 3 - i % 2 * 3, x - 8 + i * 8, y + 5);
      } else if (v.stony) {   // it falls off again
        v.stony = false; if (!(v.hurtT > 0)) v.spr.clearTint();
        if (v.on) for (i = 0; i < 12; i++) this.part(x + some(-9, 9), y - some(4, tall), some(-70, 70), some(-90, -20), 420, 0.5, pick(STONE), i % 2 ? 3 : 2);
      }
      if (h.hp > 0 && S.effect(h, 'cursed')) {   // three stones circle a cursed head
        for (i = 0; i < 3; i++) { a = time / 420 + i * 2.094; (Math.sin(a) > 0 ? o : g).fillStyle(i ? 0x8d95a6 : 0xe8788e, 1).fillRect(x + Math.cos(a) * 15 - 2, y - tall - 1 + Math.sin(a) * 4, 4, 4); }
      }
      if (h.hp > 0 && S.effect(h, 'mist') && h.team === this.side && Math.random() < 0.3) this.part(x + some(-12, 12), y - some(0, 26), some(-10, 10), -14, 0, 0.7, 0xeafcf6, 3);
    }
  });
})(window.LC);
