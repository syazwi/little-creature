/* Lima Pendekar, on screen: what makes a blow feel deadly (v3.93). A blow does not fade away: it breaks apart.
 *   every blow:         torn strands (combat-art.js), white splinters in the hero's colour, and a few pieces of the hero's own kind
 *   a finishing blow:   more of all that, the ground breaks under it, and it lights the ground up
 *   an ultimate:        big petals open where it lands, stand for a moment, tear from their edges and scatter
 * Only as much as fits ten heroes at once: lists have an end, teammates' effects are smaller, and Low effects show half.
 * All of it is worked out from the events of the match, so a guest and a replay show the same. The pictures are in
 * moba-art-slash.js. Nothing here changes the rules. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var S = LC.Moba, A = LC.MobaSlashArt, ADD = 1, LIFE = 0.66, OPEN = 0.11, TEAR = 0.3;
  function part01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function some(a, b) { return a + Math.random() * (b - a); }
  function num(c) { return parseInt(c.slice(1), 16); }
  // ultimates. on: when they open (cast: at once, late: when the circle has filled up, burst: where they land, hit: on every hero they hit)
  // where: self (they go with the hero), spot (the marked place), target. along: how far along the line each of them stands (gap: seconds between them, wait: before the first). r: how big. floor: the ground breaks as well
  var ULT = {
    bumi: { on: 'burst', r: 50 }, hujan: { on: 'late', where: 'spot', r: 42 }, kawah: { on: 'burst', r: 48 }, janji: { on: 'cast', where: 'self', r: 46 }, cahaya: { on: 'cast', where: 'self', r: 56 }, buaya: { on: 'burst', along: [0.2, 0.52, 0.84], r: 32 },
    kunci: { on: 'cast', where: 'target', r: 44, floor: 1 }, setia: { on: 'cast', where: 'self', r: 46 }, jong: { on: 'burst', along: [0.96], wait: 0.3, r: 46 }, dentum: { on: 'hit', r: 30 }, tenun: { on: 'burst', r: 46 }, lesung: { on: 'burst', r: 44, floor: 1 },
    kabus: { on: 'burst', r: 52 }, ombak: { on: 'hit', r: 30, also: 'cast', where: 'self' }, sumpah: { on: 'burst', along: [0.28, 0.6, 0.94], gap: 0.05, r: 36, floor: 1 }, beradik: { on: 'late', where: 'self', r: 52 }, jerit: { on: 'burst', r: 54 }, empat: { on: 'burst', r: 50, floor: 1 },
    gelap: { on: 'late', where: 'self', stay: 1, r: 52 }, ribut: { on: 'late', where: 'spot', r: 50 }
  };

  Object.assign(LC.MobaScene.prototype, {
    buildSlash: function () { A.ensure(this); this.bits = []; this.bitPool = []; this.blooms = []; this.petalPool = []; this.flares = []; this.flarePool = []; },
    clearSlash: function () {
      if (!this.bits) return;
      var self = this;
      this.bits.forEach(function (b) { self.bitPool.push(b.im.setVisible(false)); }); this.blooms.forEach(function (q) { self.petalsBack(q); }); this.flares.forEach(function (q) { self.flarePool.push(q.im.setVisible(false)); });
      this.bits.length = this.blooms.length = this.flares.length = 0;
    },
    bitsOf: function (u) { return LC.MobaMoves.base(LC.MobaMoves.look(u, u.actT)); },   // whose pieces these are: a hero, or the weapon of your own hero

    // ------------------------------------------------------------------ the pieces
    // n pieces of this hero fly out of (x, y), which is z above the ground. ux, uy: mostly this way. speed, up: how hard. wide: how far apart they begin
    scatter: function (kind, x, y, n, o) {
      o = o || {};
      var many = LC.Display.effectCount(n), most = LC.Display.effectCount(150), i, a, q, p, im, way = o.ux || o.uy ? Math.atan2(o.uy, o.ux) : null, z = o.z === undefined ? 14 : o.z, how;
      if (this.calm) many = Math.ceil(many / 2);
      for (i = 0; i < many && this.bits.length < most; i++) {
        p = A.pick(kind); how = p[1]; a = way === null || Math.random() < 0.25 ? Math.random() * 6.283 : way + (Math.random() - 0.5) * (o.fan || 1.9); q = (o.speed || 80) * some(0.35, 1.25);
        im = this.bitPool.pop() || this.add.image(0, 0, A.key, p[0]);
        im.setFrame(p[0]).setVisible(true).setAlpha(o.dim || 1).setRotation(Math.random() * 6.283).setScale(1);
        this.bits.push({ im: im, how: how, x: x + some(-1, 1) * (o.wide || 4), y: y + some(-0.6, 0.6) * (o.wide || 4), z: Math.max(1, z + some(-0.7, 0.7) * (o.wide || 5)), vx: Math.cos(a) * q, vy: Math.sin(a) * q * 0.75, vz: (o.up === undefined ? 60 : o.up) * some(0.3, 1.3), t: 0, dim: o.dim || 1, size: some(0.8, 1.2) * (how === 'glow' ? 1 : 1.05),
          life: how === 'soft' ? some(0.75, 1.35) : how === 'hard' ? some(0.8, 1.5) : how === 'wet' ? 0.9 : some(0.35, 0.65), spin: some(-7, 7), turn: Math.random() * 6.283, flip: some(5, 11) });
      }
    },
    stepBits: function (dt) {
      var L = this.bits, n = 0, i, b, k, drag, night = this.dark > 0.4;
      for (i = 0; i < L.length; i++) {
        b = L[i]; b.t += dt; k = b.t / b.life;
        if (k >= 1) { this.bitPool.push(b.im.setVisible(false)); continue; }
        L[n++] = b;
        if (b.how === 'soft') {
          if (b.z > 0) { drag = Math.exp(-3.6 * dt); b.vx *= drag; b.vy *= drag; b.vz = Math.max(b.vz * drag - 150 * dt, -30); b.x += Math.sin(b.t * 7 + b.turn) * 16 * dt; b.turn += b.flip * dt; b.im.rotation += b.spin * 0.5 * dt; } else { b.z = b.vz = b.vx = b.vy = 0; b.down = true; }
        } else if (b.how === 'glow') { drag = Math.exp(-4 * dt); b.vx *= drag; b.vy *= drag; b.vz = b.vz * drag + 40 * dt; }
        else {
          b.vz -= 430 * dt; if (!b.down) b.im.rotation += b.spin * dt;
          if (b.z + b.vz * dt <= 0 && b.vz < 0) { if (b.how === 'wet') { b.t = b.life; b.im.setVisible(false); continue; } if (b.vz < -70) { b.vz *= -0.36; b.vx *= 0.5; b.vy *= 0.5; b.spin *= 0.5; } else { b.vz = b.vx = b.vy = 0; b.z = 0; b.down = true; } }
        }
        b.x += b.vx * dt; b.y += b.vy * dt; b.z = Math.max(0, b.z + b.vz * dt);
        // petals turn in the air like paper; what glows gets smaller. On the ground heroes walk over it
        b.im.setPosition(b.x, b.y - b.z).setDepth(b.down ? -4 : b.how === 'glow' ? 1999 : b.how === 'soft' ? night ? 1496 : 1480 : b.y + 7).setAlpha(b.dim * (b.how === 'glow' ? 1 : part01((1 - k) * 4)));
        if (b.how === 'soft') b.im.setScale(b.size * (b.down ? 1 : 0.35 + 0.65 * Math.abs(Math.cos(b.turn))), b.size * (b.down ? 0.75 : 1)); else b.im.setScale(b.size * (b.how === 'glow' ? 1.15 - k : 1));
      }
      L.length = n;
    },
    // a slash that is over breaks into pieces, all along its curve. They go on the way the blade went
    shed: function (q) {
      if (!q.v || !q.v.h || q.kind === 'release' || !this.sees(q.v.rx, q.v.ry, 10)) return;
      var big = q.reach > 41, n = LC.Display.effectCount((big ? 9 : 4) * (q.dim < 0.8 ? 0.5 : 1)), kind = this.bitsOf(q.v.h), x = q.x + q.v.rx, y = q.y + q.v.ry, i, a, r;
      for (i = 0; i < n; i++) {
        a = q.face + (q.kind === 'thrust' ? some(-0.12, 0.12) : q.sign * some(-0.5, 1.1)); r = q.kind === 'thrust' ? q.reach * some(0.4, 1) : q.reach - some(0, 9);
        if (q.radius) { a = q.angle - q.sign * some(0, 1.6); r = q.radius * some(0.68, 1); }
        this.scatter(kind, x + Math.cos(a) * r, q.v.ry + Math.sin(a) * r * 0.5, 1, { z: Math.max(3, q.v.ry - y - Math.sin(a) * r * 0.5), ux: q.kind === 'thrust' ? Math.cos(a) : -Math.sin(a) * q.sign, uy: q.kind === 'thrust' ? Math.sin(a) : Math.cos(a) * q.sign, speed: big ? 80 : 55, up: 26, wide: 1, dim: q.dim });
      }
    },

    // ------------------------------------------------------------------ light
    flare: function (x, y, r, color, dim, life) {   // the ground takes the colour of the blow for a moment
      if (this.flares.length >= 9) return;
      var im = this.flarePool.pop() || this.add.image(0, 0, 'glow').setBlendMode(ADD).setDepth(1498);
      this.flares.push({ im: im.setTint(color).setPosition(x, y - 8).setVisible(true).setAlpha(0), x: x, y: y, r: r, c: color, dim: dim || 1, t: 0, life: life || 0.5 });
    },
    stepFlares: function (g, dt) {
      var L = this.flares, n = 0, i, j, q, k, a;
      for (i = 0; i < L.length; i++) {
        q = L[i]; q.t += dt; k = q.t / q.life;
        if (k >= 1) { this.flarePool.push(q.im.setVisible(false)); continue; }
        L[n++] = q; a = Math.min(1, q.t / 0.05) * (1 - k) * (1 - k * 0.5) * q.dim;
        q.im.setScale(q.r / 26 * (0.85 + 0.25 * k)).setAlpha(a * (0.42 + 0.4 * (this.dark || 0)));
        for (j = 0; j < 3; j++) g.fillStyle(q.c, a * 0.2).fillEllipse(q.x, q.y + 2, q.r * (2.1 - j * 0.6), q.r * (1.2 - j * 0.34));
      }
      L.length = n;
    },

    // ------------------------------------------------------------------ the ground breaks: slabs tilt up, stones fly, and what is left lies there longest
    shatter: function (x, y, r, color) {
      if (this.quakes.length >= 12) return;
      var n = r < 17 ? 5 : 7, slabs = [], turn = Math.random() * 6.283, i, a;
      for (i = 0; i < n; i++) { a = turn + (i + Math.random() * 0.6) / n * 6.283; slabs.push({ a: a, d: r * some(0.4, 0.66), s: r * some(0.3, 0.46), up: r * some(0.26, 0.5) }); }
      slabs.sort(function (p, q) { return Math.sin(p.a) - Math.sin(q.a); });
      this.quakes.push({ x: x, y: y, t: 2.2, felt: 1, small: true, open: 0, cracks: this.splits(7, r * 0.3, 4, 2, 3, 0.6), slabs: slabs, r: r, tint: color });
      for (i = LC.Display.effectCount(r < 17 ? 5 : 9); i > 0; i--) { a = Math.random() * 6.283; this.scatter('badang', x + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.3, 1, { z: 2, ux: Math.cos(a), uy: Math.sin(a), speed: 55, up: 130, wide: 2 }); }
    },

    // ------------------------------------------------------------------ the ultimates
    bloom: function (id, x, y, r, o) {   // o: wait, dim, v (it goes with this hero), kind (whose pieces), floor
      if (this.blooms.length < 10) this.blooms.push({ id: id, x: x, y: y, r: r, t: -(o.wait || 0), dim: o.dim || 1, v: o.v, kind: o.kind, floor: o.floor, plain: o.plain, ims: null, stage: -1 });
    },
    openBloom: function (q) {
      var few = LC.Display.preset().density < 0.5, back = few ? 5 : 7, front = few ? 2 : 4, i, u, im, four = q.id === 'empat', c = num(A.blooms[four ? 'empat3' : q.id][1][q.id === 'gelap' ? 3 : 1]);
      q.ims = []; q.size = Math.max(0.42, q.r / 50 * (q.dim < 1 ? 0.86 : 1)); q.c = c;
      for (i = 0; i < back + front; i++) {
        var rear = i < back; u = rear ? back > 1 ? i / (back - 1) * 2 - 1 : 0 : (i - back + 0.5) / front * 2 - 1;
        im = this.petalPool.pop() || this.add.image(0, 0, A.key, (four ? 'empat0' : q.id) + '_0').setOrigin(0.5, 1);
        im.setFlipX(u < 0).setVisible(true).setAlpha(q.dim); im.name = four ? 'empat' + i % 4 : q.id;
        // the tall ones stand behind whoever is in the middle, the small ones open before their feet
        q.ims.push({ im: im, a: u * (rear ? 1.22 : 1.34), len: rear ? 1.06 - 0.36 * Math.abs(u) + (i % 2 ? 0.1 : 0) : 0.44 + 0.08 * (i % 2), dx: u * (rear ? 5 : 8), dy: rear ? -3 : 3, z: rear ? -2 - Math.abs(u) : 2 + Math.abs(u) * 0.5 });
      }
      this.flare(q.x, q.y, q.r * 1.15, c, q.dim, 0.75);
      this.scatter(q.kind, q.x, q.y, q.r > 40 ? 16 : 8, { z: 10, speed: q.r * 2.6, up: 90, wide: 6, dim: q.dim });
      if (q.floor) this.shatter(q.x, q.y, Math.min(26, q.r * 0.5), c);
      if (!q.plain) this.impacts.push({ x: q.x, y: q.y - 6, face: 0, t: 0, life: 0.3, size: q.r * 0.62, alpha: q.dim, heavy: true, c: c, seed: 1 + Math.random() * 99, flat: 0.62, even: true });
    },
    petalsBack: function (q) { var pool = this.petalPool; if (q.ims) q.ims.forEach(function (p) { pool.push(p.im.setVisible(false)); }); q.ims = null; },
    stepBlooms: function (dt) {
      var L = this.blooms, n = 0, i, q, k, s, stage, open, calm = this.calm;
      for (i = 0; i < L.length; i++) {
        q = L[i]; q.t += dt;
        if (q.t < 0) { L[n++] = q; continue; }
        if (q.v) { q.x = q.v.rx; q.y = q.v.ry; }
        if (!q.ims) this.openBloom(q);
        stage = q.t < TEAR ? 0 : 1 + Math.floor((q.t - TEAR) / (LIFE - TEAR) * (A.stages - 1));
        if (q.t >= LIFE) { this.petalsBack(q); continue; }
        L[n++] = q; k = part01(q.t / OPEN) - 1; open = calm ? 1 : 1 + 2.4 * k * k * k + 1.4 * k * k;   // a little too far, and back
        if (stage !== q.stage) {
          if (stage > 0) this.scatter(q.kind, q.x, q.y - 2, q.r > 40 ? 7 : 4, { z: q.r * 0.55, speed: 34, up: 40, wide: q.r * 0.42, dim: q.dim });   // torn off
          q.stage = stage; q.ims.forEach(function (p) { p.im.setFrame(p.im.name + '_' + stage); });
        }
        s = q.size * open * (1 + 0.05 * q.t / LIFE);
        q.ims.forEach(function (p) { p.im.setPosition(q.x + p.dx * s, q.y + p.dy).setDepth(q.y + p.z).setRotation(p.a * (0.35 + 0.65 * open)).setScale(s * (0.8 + 0.3 * p.len), s * p.len); });
      }
      L.length = n;
    },
    ultBegins: function (sk, e, who, quiet) {
      var U = ULT[sk.id], v = this.heroViews[who.id - 1], o = { dim: quiet ? 0.6 : 1, kind: this.bitsOf(who) }, to;
      if (!U || U.on !== 'cast' && U.on !== 'late' && U.also !== 'cast') return;
      o.wait = U.on === 'late' ? sk.wait || 0 : 0.03; o.floor = U.floor;
      if (U.where === 'spot') this.bloom(sk.id, e.tx, e.ty, U.r, o);
      else if (U.where === 'target') { to = S.find(this.m, e.on); if (to) this.bloom(sk.id, to.x, to.y, U.r, o); }
      else { if (!U.stay) o.v = v; o.plain = true; this.bloom(sk.id, e.x, e.y, U.r, o); }
    },
    ultLands: function (e) {
      var U = ULT[e.kind], by = S.find(this.m, e.by), quiet, i, k, o, v, list;
      if (!U || U.on !== 'burst' || !by || by.type !== 'hero') return;
      quiet = by.team === this.side && by.id !== this.myId;
      if (e.kind === 'lesung') { v = this.heroViews[by.id - 1]; if (this.time.now - (v.poundedAt || -9999) < 2500) { this.scatter(this.bitsOf(by), e.x, e.y, 10, { z: 16, speed: 90, up: 110, wide: 12, dim: quiet ? 0.6 : 1 }); this.flare(e.x, e.y, 40, 0xffc46a, quiet ? 0.5 : 1); return; } v.poundedAt = this.time.now; }   // the pestle comes down three times, and it opens at the first
      list = U.along || [0];
      for (i = 0; i < list.length; i++) {
        k = list[i]; o = { dim: quiet ? 0.6 : 1, kind: this.bitsOf(by), wait: (U.wait || 0) + i * (U.gap || 0.045), floor: U.floor && i === list.length - 1, plain: i < list.length - 1 };
        this.bloom(e.kind, e.x + (k ? e.ax * e.len * k : 0), e.y + (k ? e.ay * e.len * k : 0), U.r * (list.length > 1 ? 0.8 + 0.2 * i : 1), o);
      }
    },
    ultHits: function (e, from, quiet) {   // a cannonball and a great wave: on every hero they hit
      if (ULT[e.what] && ULT[e.what].on === 'hit') this.bloom(e.what, e.x, e.y, ULT[e.what].r, { dim: quiet ? 0.6 : 1, kind: this.bitsOf(from), plain: true });
    },
    slashFrame: function (g, dt) { this.stepBlooms(dt); this.stepBits(dt); this.stepFlares(g, dt); }
  });
  LC.MobaSlash = { ults: ULT };
})(window.LC);
