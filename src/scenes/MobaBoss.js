/* Lima Pendekar, on screen: the bosses of the upper ring. moba-art-boss.js draws the pictures, moba-sim.js decides what they do.
 * This file brings them in, moves their bodies, shows what each blow leaves behind, and takes them away again. (The sea ghosts
 * are simpler and stay in MobaWild.js.) All of it is worked out from the time since a blow began, so a guest sees the same as
 * the host. With reduced motion only the pictures and small steps stay. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, S = LC.Moba, BA = LC.MobaBossArt, SIZE = 0.85, IN = 0.95, DEEP = 78, TURN = 0.12;
  function ease(a, b, k) { return a + (b - a) * k; }
  function part01(v) { return Math.max(0, Math.min(1, v)); }
  function soft(k) { return k * k * (3 - 2 * k); }
  // tall: where the health bar goes. wide: the shadow. c: the colour of its power. dust: what flies up round it
  var LOOK = {
    harimau: { tall: 54, wide: 66, c: 0x7ff0e6, dust: [0x312a5e, 0x8a80c8, 0x7ff0e6], call: 'auman', name: 'Harimau Bayang' },
    ketam: { tall: 58, wide: 84, c: 0xff9a55, dust: [0xe6c583, 0xb98757, 0xd9683f], call: 'bongkar', name: 'Raja Ketam' },
    naga: { tall: 84, wide: 0, c: 0x8fe8f0, dust: [0xd8fbff, 0x8fdbe0, 0x3c7fa8], call: 'deru', name: 'Naga Tasik' },
    kala: { tall: 72, wide: 72, c: 0xffab3c, dust: [0xe6c583, 0xb98757, 0xa05f68], call: 'bongkar', name: 'Kala Jengking' },
    besi: { story: 'iron_panglima', size: 1.5, tall: 76, wide: 54, c: 0xffcc78, dust: [0xffcc78, 0xff7650, 0xc8dce5], call: 'besi', name: 'Iron Panglima' },
    weaver: { story: 'suraya13', size: 2, tall: 80, wide: 50, c: 0xcd96ff, dust: [0xd09aff, 0xffeeb9, 0x865df3], call: 'deru', name: 'The Rune Weaver' },
    puaka: { story: 'puaka_emas', size: 1.55, tall: 86, wide: 65, c: 0xff9856, dust: [0xffb443, 0xff6579, 0x803879], call: 'auman', name: 'Puaka Senja' },
    kraken: { tall: 76, wide: 0, size: 1, c: 0x81d8c0, dust: [0xd8fbff, 0x8fdbe0, 0x31606b], call: 'bangkit', name: 'The Kraken' }
  };
  var POOL = { naga: [92, 24, 0x235f8c, 0x3f8fbc], kraken: [118, 30, 0x1c4f74, 0x327ba4] };   // these two sit in water of their own and never leave it
  Object.keys(LOOK).forEach(function (kind) { LC.MobaScene.prototype.beastLook[kind] = LOOK[kind]; });
  // what the winners carry for a while, as sparks at their feet
  var SPARK = { besi: LOOK.besi.dust, weaver: LOOK.weaver.dust, puaka: LOOK.puaka.dust, siren: [0xffd166, 0xffd166], harimau: [0x7ff0e6, 0x8a80c8], ketam: [0xff9a55, 0xffd166], naga: [0x8fe8f0, 0xd8fbff], kala: [0x9ae06c, 0xffab3c], kraken: [0x81d8c0, 0xd2968a] };
  var WON = { siren: ['The crowd cheers for you! Walk faster', 'The crowd cheers for the enemy'], harimau: ['Harimau Bayang beaten! You hit harder', 'The enemy has Fangs: they hit harder'],
    ketam: ['Raja Ketam beaten! You are tougher', 'The enemy has Shell: they are tougher'], naga: ['Naga Tasik beaten! Faster skills', 'The enemy has Flow: faster skills'],
    kala: ['Kala Jengking beaten! Your hits poison', 'The enemy has Venom: their hits poison'],
    besi: ['Iron Panglima beaten! Armour and power', 'The enemy has Iron'],
    weaver: ['Rune Weaver beaten! Faster skills and power', 'The enemy has Rune'],
    puaka: ['Puaka Senja beaten! Speed and armour', 'The enemy has Dusk'],
    kraken: ['The Kraken sinks! Your hits slow', 'The enemy has Grip: their hits slow'] };

  Object.assign(LC.MobaScene.prototype, {
    bossWon: function (kind, ours) {
      return WON[kind][ours ? 0 : 1] + (ours ? ' · +' + D.camps[kind].gift + ' manik each' : '');
    },
    bossCast: function (e, mine) {
      var p = D.bossPowers[e.kind], c = SPARK[e.kind];
      if (!p || !c || !this.sees(e.x, e.y, p.r || 48)) return;
      this.say(p.enemy ? 'belit' : 'sp_penawar', mine ? 0 : 2, e.x, e.y);
      this.ring(e.x, e.y, 6, p.r || 38, 0.42, c[0], 5, 0.2);
      this.ring(e.x, e.y, 8, (p.r || 38) * 0.8, 0.32, c[1], 3);
      this.burst(e.x, e.y - 12, 17, c, 100);
      this.ui.number('power' + e.who, e.x, e.y - 48, p.name, 'gold');
    },
    bossSoon: function (kind) { BA.begin(this, kind); return kind === 'siren' ? 'Sea ghosts are coming' : LOOK[kind] ? LOOK[kind].name + ' is coming' : 'The Gergasi is coming'; },   // ten seconds to draw it, one picture at a time
    bossSpark: function (h, x, y) {
      var c = SPARK[this.m.boon[h.team]] || SPARK.siren, walk = h.act === 'walk';
      if (Math.random() < (walk ? 0.2 : 0.07)) this.part(x - (walk ? h.fx * 8 : (Math.random() - 0.5) * 20), y - 2, walk ? -h.fx * 20 : 0, -16, 0, 0.45, c[Math.random() < 0.5 ? 0 : 1], 1);
    },

    // ------------------------------------------------------------------ how the body goes with a blow. t: since it began, u: since it landed
    bossMove: function (id, t, u, way, w) {
      var k = part01(t / 0.3), back = part01(1 - u / 0.3), calm = this.calm;
      if (id === 'terkam') {   // it crouches, flies, and comes down heavily
        if (u < -0.26) { w.sy = 1 - 0.07 * k; w.sx = 1 + 0.04 * k; } else if (u < -0.03) { k = (u + 0.26) / 0.23; w.up = Math.sin(k * Math.PI) * (calm ? 8 : 30); w.r = ease(-0.18, 0.2, k) * way; w.sx = 1.06; w.air = true; } else { w.sy = 1 - 0.17 * back; w.sx = 1 + 0.12 * back; }
      } else if (id === 'pusing') {   // round and round, with its claws out
        if (u < -0.55) { w.sy = 1 - 0.06 * k; } else if (u < 0.14) { k = Math.cos((u + 0.55) / 0.69 * Math.PI * 4); w.sx = Math.max(0.34, Math.abs(k)); w.flip = k < 0; w.up = 3; } else { w.sy = 1 - 0.08 * part01(1 - (u - 0.14) / 0.2); }
      } else if (id === 'dakwat') {   // it fills itself with ink, and squeezes it all out
        k = part01(t / 0.6); if (u < 0) { w.sx = 1 + 0.05 * k + Math.sin(t * 40) * 0.008 * k; w.sy = 1 + 0.07 * k; } else { w.sx = 1 + 0.13 * back; w.sy = 1 - 0.14 * back; }
      } else {
        var far = id === 'cakar' || id === 'kapit' ? 10 : id === 'sepit' ? 8 : 4, r = id === 'sepit' || id === 'sengat' ? 0.07 : 0.04;
        if (u < 0) { w.px = -far * 0.5 * k * way; w.r = -r * k * way; w.sy = 1 + 0.03 * k; } else { w.px = far * back * way; w.r = r * back * way; w.sy = 1 - 0.07 * back; w.sx = 1 + 0.06 * back; }
      }
      if (calm) { w.r = 0; w.px *= 0.4; w.sx = w.sy = 1; w.flip = false; }
      return w;
    },
    drawBoss: function (g, o, v, b, dt, time, gone) {
      var kind = b.kind, L = LOOK[kind], C = D.camps[kind], m = this.m, spr = v.spr, x = v.rx, y = v.ry, t = this.since(b.actT), hit = b.act === 'attack' || b.act === 'cast', way = b.fx < 0 ? -1 : 1, age = m.t - v.born, size = L.size || SIZE, pool = POOL[kind];
      var sk = hit && !gone ? C.blows[b.act === 'cast' ? 1 : 0] : null, w = { r: 0, sx: 1, sy: 1, up: 0, px: 0, flip: false }, alpha = 1, dig = 0, k, i, q = LC.Display.effectCount(2) > 1;
      if (!L.story) BA.ready(this, kind);
      if (v.kind !== kind) { v.kind = kind; v.far = 0; v.way = way; v.turn = 0; v.jet = null; v.bx = x; v.by = y; }
      if (b.act === 'walk') v.far += Math.min(6, Math.hypot(x - v.bx, y - v.by));
      v.bx = x; v.by = y;
      if (way !== v.way && !v.turn) v.turn = this.calm ? 0.01 : TURN;
      if (v.turn > 0 && (v.turn -= dt) < TURN / 2) { v.way = way; v.turn = Math.max(0, v.turn); }
      if (sk) this.bossMove(sk.id, t, t - sk.wait, v.way, w);
      else if (!gone && !this.calm) w.sy = 1 + Math.sin(time / 380 + b.id) * 0.012;
      if (!gone && !this.calm && m.t - v.hurt < 0.14) { k = 1 - (m.t - v.hurt) / 0.14; w.sx += 0.03 * k; w.sy -= 0.03 * k; }
      if (age < IN && !gone) {   // the tiger gathers out of shadow, the others come up out of the ground or the water
        k = soft(part01(age / IN));
        if (kind === 'harimau') { alpha = k; w.sy *= 0.72 + 0.28 * k; } else dig = (1 - k) * DEEP;
        if (q || Math.random() < 0.5) for (i = 0; i < 2; i++) this.part(x + (Math.random() - 0.5) * 74, y - Math.random() * (kind === 'harimau' ? 40 : 8), (Math.random() - 0.5) * 50, kind === 'harimau' ? -24 : -60 - Math.random() * 60, kind === 'harimau' ? 0 : 260, 0.45, L.dust[i + (Math.random() < 0.4 ? 1 : 0)], Math.random() < 0.5 ? 2 : 1);
      }
      if (gone) {   // beaten: it lies down first. Then the shadow drifts off, and the others go back where they came from
        k = b.actT;
        if (kind === 'harimau') { alpha = 1 - part01((k - 0.5) / 0.9); if (k > 0.35 && k < 1.35) this.part(x + (Math.random() - 0.5) * 70, y - Math.random() * 26, (Math.random() - 0.5) * 16, -34 - Math.random() * 26, 0, 0.7, L.dust[Math.floor(Math.random() * 3)], Math.random() < 0.5 ? 2 : 1); }
        else { dig = soft(part01((k - 0.65) / 0.8)) * 60; alpha = 1 - part01((k - 1.25) / 0.25); if (k > 0.65 && k < 1.4 && Math.random() < 0.7) this.part(x + (Math.random() - 0.5) * 80, y - 2, (Math.random() - 0.5) * 40, -40 - Math.random() * 40, 240, 0.35, L.dust[Math.floor(Math.random() * 2)], 2); }
      }
      // what it stands on
      if (pool) {
        k = (dig ? 1 - dig / DEEP * 0.5 : 1); g.fillStyle(pool[2], 0.95 * alpha).fillEllipse(x + 2, y - 2, pool[0] * k, pool[1] * k); g.fillStyle(pool[3], 0.9 * alpha).fillEllipse(x + 2, y - 3, (pool[0] - 10) * k, (pool[1] - 6) * k);
        for (i = 0; i < 2; i++) { k = (time / 1500 + i * 0.5) % 1; g.lineStyle(1.4, 0xbfeef4, 0.7 * (1 - k) * alpha).strokeEllipse(x + 2, y - 2, pool[0] - 32 + k * 50, pool[1] - 9 + k * 14); }
      } else g.fillStyle(0x1a1520, 0.34 * alpha * (dig ? 0.6 : 1)).fillEllipse(x + w.px, y + 1, L.wide * (w.air ? 0.8 : 1), L.wide * 0.25);
      if (kind === 'harimau' && !gone && Math.random() < 0.3) this.part(x - v.way * (10 + Math.random() * 30), y - 20 - Math.random() * 24, -v.way * 14, -10, 0, 0.5, L.dust[Math.random() < 0.5 ? 0 : 1], Math.random() < 0.5 ? 2 : 1);
      if (sk && sk.id === 'pusing' && t - sk.wait > -0.5 && t < sk.wait && q) { k = Math.random() * 6.28; this.part(x + Math.cos(k) * 40, y + Math.sin(k) * 24, -Math.sin(k) * 90, Math.cos(k) * 50 - 14, 60, 0.32, L.dust[Math.random() < 0.6 ? 0 : 1], 2); }
      // the picture itself
      if (L.story) {
        // Use the two original Bunian trial frames. Steps follow distance, while spirits float.
        var step = sk ? +(t >= sk.wait - 0.08) : b.act === 'walk' ? Math.floor(v.far / 12) % 2 :
          kind === 'besi' || gone ? 0 : Math.floor(time / 360) % 2;
        var pose = L.story + '_' + step;
        if (pose !== v.key) { v.key = pose; spr.setTexture(pose); }
        if (v.cut) { spr.setCrop(); v.cut = false; }
        var float = kind !== 'besi';
        if (!this.calm && !gone) w.up += float ? 5 + Math.sin(time / 260) * 3 : b.act === 'walk' ? Math.abs(Math.sin(v.far * Math.PI / 12)) * 2 : 0;
        if (sk && sk.id === 'rempuhBesi' && t < sk.wait && !this.calm) w.up += 16 * Math.sin(Math.PI * t / sk.wait);
        var base = gone ? 1 - soft(part01((t - 0.28) / 0.85)) : soft(part01(age / 0.7));
        var glow = sk ? part01(t / sk.wait) : 0.2;
        g.lineStyle(2, L.c, base * (0.45 + glow * 0.45)).strokeEllipse(x, y, L.wide + 12, 22);
        if (sk && t < sk.wait) {
          var cy = y - 36 - w.up;
          o.lineStyle(2, L.c, 0.8).strokeCircle(x + 14 * way, cy, 4 + 10 * glow);
          o.fillStyle(0xfff4ce, 0.9).fillCircle(x + 14 * way, cy, 2 + 3 * glow);
        }
        if (!gone && q && Math.random() < 0.4) this.part(x + Math.random() * 40 - 20, y - 5, 0, -35, 0, 0.6, L.c, 2);
        spr.setOrigin(0.5, 0.98).setPosition(x + w.px, y + 2 - w.up).setDepth(y + 0.1).setFlipX(v.way < 0)
          .setRotation(w.r).setScale(size * w.sx, size * w.sy * (0.55 + 0.45 * base)).setAlpha(base);
        return;
      }
      var key = BA.frame(kind, gone ? 'ko' : sk ? b.act : b.act === 'walk' ? 'walk' : 'stand', sk ? t : time / 1000, sk ? sk.wait : 0, v.far), left = v.way < 0 !== w.flip, turn = v.turn > 0 ? Math.max(0.42, Math.abs(1 - 2 * (1 - v.turn / TURN))) : 1;
      if (key !== v.key) { v.key = key; spr.setTexture('moba_boss_' + kind, key); }
      if (dig > 0.5) { spr.setCrop(0, 0, BA.w, Math.max(1, BA.h * BA.foot - dig + 2)); v.cut = true; } else if (v.cut) { spr.setCrop(); v.cut = false; }
      spr.setOrigin(left ? 1 - BA.middle : BA.middle, BA.foot).setPosition(x + w.px, y + 2 - w.up + dig * size).setDepth(y + 0.1).setFlipX(left).setRotation(w.r).setScale(size * w.sx * turn, size * w.sy).setAlpha(part01(alpha));
      if (v.jet) this.drawJet(g, o, v, x, y, dt);
    },
    plain: function (v) { if (v.kind) { v.kind = ''; v.key = ''; if (v.cut) v.spr.setCrop(); v.cut = false; v.jet = null; v.spr.setOrigin(0.5, 0.97).setRotation(0); } },   // the same view, now for something that is no boss of these

    // Semburan: water from the dragon's mouth, running outward along the marked line
    drawJet: function (g, o, v, x, y, dt) {
      var j = v.jet, run, out, tx, ty, mx, my, i, k, on, left;
      j.t += dt;
      if (j.t > 0.75) { v.jet = null; return; }
      run = part01(j.t / 0.2); out = 1 - (1 - run) * (1 - run); left = 1 - part01((j.t - 0.35) / 0.4); on = j.t < 0.32 ? 1 : part01(1 - (j.t - 0.32) / 0.12);
      mx = x + v.way * 45; my = y - 31; tx = x + j.ax * ease(26, j.len, out); ty = y + j.ay * ease(26, j.len, out);
      var pts = this.band(x + j.ax * 20, y + j.ay * 20, j.ax, j.ay, Math.max(1, (j.len - 20) * out), j.r);
      g.fillStyle(0x3f8fbc, 0.5 * left).fillPoints(pts, true); g.fillStyle(0xd8fbff, 0.3 * left).fillPoints(this.band(x + j.ax * 20, y + j.ay * 20, j.ax, j.ay, Math.max(1, (j.len - 20) * out), j.r * 0.45), true);
      if (!on) return;
      for (i = 0; i <= 13; i++) {   // three streams of drops, one inside the other
        k = i / 13; var px = ease(mx, tx, k), py = ease(my, ty, k) - Math.sin(k * Math.PI) * 9, wob = Math.sin(j.t * 46 - i * 1.3) * 1.6, r = 3.4 + k * 5;
        o.fillStyle(0x2f7fb0, 0.85 * on).fillCircle(px, py + wob, r + 1.6);
      }
      for (i = 0; i <= 13; i++) { k = i / 13; px = ease(mx, tx, k); py = ease(my, ty, k) - Math.sin(k * Math.PI) * 9; wob = Math.sin(j.t * 46 - i * 1.3) * 1.6; o.fillStyle(0x8fdbf0, on).fillCircle(px, py + wob, 2.4 + k * 4); if (i % 2) o.fillStyle(0xffffff, on).fillCircle(px, py + wob - 1, 1.2 + k * 2); }
      for (i = LC.Display.effectCount(3); i > 0; i--) this.part(tx, ty - 2, j.ax * 60 + (Math.random() - 0.5) * 120, j.ay * 40 - 40 - Math.random() * 70, 240, 0.35, i % 2 ? 0xffffff : 0x8fdbe0, i % 2 ? 2 : 1);
    },

    // Belit: arms of the Kraken that come up out of the ground, draw back, come down on the mark and slip away again. And the ink it leaves
    drawLimbs: function (g, o, dt) {
      var self = this, m = this.m, RISE = 0.34, UP = 0.3, HOLD = 0.34, SINK = 0.3, TALL = 74;
      this.limbs = this.limbs.filter(function (l) {
        l.t += dt;
        if (l.ink) {   // a dark puddle that dries up
          if (l.t > 1.9) return false;
          var run = part01(l.t / 0.16), left = 1 - part01((l.t - 0.9) / 1);
          if (self.sees(l.x, l.y, l.r)) { g.fillStyle(0x17132a, 0.8 * left).fillPoints(l.ink.map(function (q) { return { x: l.x + q[0] * run, y: l.y + q[1] * run }; }), true); g.fillStyle(0x3a3166, 0.7 * left).fillEllipse(l.x - l.r * 0.3 * run, l.y - l.r * 0.34 * run, l.r * 0.5 * run, l.r * 0.13 * run); l.drops.forEach(function (q) { g.fillStyle(0x17132a, 0.8 * left).fillEllipse(l.x + q[0] * run, l.y + q[1] * run, q[2] * 2, q[2] * 1.4); }); }
          return true;
        }
        var b = S.find(m, l.by), z = m.zones.find(function (q) { return q.id === l.id; }), u, dig, name, seen, i, k;
        if (z && z.wait > 0 && Math.abs(z.full - z.wait - l.t) > 0.1) l.t = z.full - z.wait;   // keep to the rules' own time
        if (!l.down && l.t < l.full && (!b || b.hp <= 0)) { l.t = Math.max(l.t, l.full + HOLD); l.down = true; }   // beaten with its arms in the air
        u = l.t - l.full;
        if (u > HOLD + SINK) { if (l.spr) l.spr.destroy(); return false; }
        seen = self.sees(l.x, l.y, 60); k = part01(l.t / 0.25) * (1 - part01((u - HOLD) / SINK));
        if (seen) {
          g.fillStyle(0x1c4f74, 0.85 * k).fillEllipse(l.x, l.y, 40 * k, 18 * k); g.fillStyle(0x327ba4, 0.85 * k).fillEllipse(l.x, l.y - 0.5, 32 * k, 13 * k);
          if (l.t < RISE + UP && Math.random() < 0.5) self.part(l.x + (Math.random() - 0.5) * 24, l.y - 2, (Math.random() - 0.5) * 20, -30 - Math.random() * 50, 180, 0.35, Math.random() < 0.5 ? 0xd8fbff : 0x8fdbe0, Math.random() < 0.4 ? 2 : 1);
        }
        dig = l.t < RISE ? TALL : l.t < RISE + UP ? (1 - soft((l.t - RISE) / UP)) * TALL : u < HOLD ? 0 : soft(part01((u - HOLD) / SINK)) * TALL;
        if (!l.spr) l.spr = self.add.image(l.x, l.y, 'moba_boss_kraken', 'kraken_arm0');
        name = 'kraken_arm' + (u >= 0 ? u < 0.05 ? '2' : u < HOLD ? '3' : '2' : u > -0.05 ? '2' : u > -0.17 ? '1' : Math.floor(l.t * 9) % 2 ? '0m' : '0');
        l.spr.setFrame(name).setVisible(seen && dig < TALL - 2).setCrop(0, 0, BA.w, Math.max(1, BA.h * BA.foot - dig + 2)).setOrigin(l.way > 0 ? BA.middle : 1 - BA.middle, BA.foot).setFlipX(l.way < 0).setPosition(l.x - l.way * 9, l.y + 3 + dig).setDepth(l.y + 4);
        if (seen && dig < TALL - 2) { o.fillStyle(0x8fdbe0, 0.8).fillEllipse(l.x - l.way * 9, l.y + 3, 24, 5); o.fillStyle(0x327ba4, 0.9).fillEllipse(l.x - l.way * 9, l.y + 5, 26, 5); }
        return true;
      });
    },
    limb: function (z) {
      BA.ready(this, 'kraken');
      this.limbs.push({ id: z.id, by: z.by, x: z.x, y: z.y, full: z.full, t: z.full - z.wait, way: z.id % 2 ? 1 : -1, spr: null });
    },

    // ------------------------------------------------------------------ what happens, each thing once
    bossRise: function (e) {   // true when it was one of these
      var L = LOOK[e.kind], x = e.x, y = e.y; if (!L) return false;
      this.say(L.call, 1, x, y); this.ring(x, y, 10, 58, 0.7, L.c, 5, 0.25); this.ring(x, y, 6, 40, 0.5, 0xfff2c8, 3);
      if (e.kind === 'harimau') { this.motif('hilai', x, y - 10, 44, 1, 0x8a80c8); this.burst(x, y - 14, 26, L.dust, 70); }
      else if (POOL[e.kind]) { this.motif('naga', x, y - 4, 44, 1, 0x8fe8f0); this.burst(x, y - 6, 34, L.dust, 130); }
      else { this.crack(x, y, 46); this.burst(x, y - 4, 32, L.dust, 120); this.puffsAt(x, y + 2, 9, 80, 11, 0.7, 0.5); }
      this.shake(4, 320);
      return true;
    },
    bossWarn: function (z) {   // it has just drawn back
      var b = S.find(this.m, z.by);
      if (z.kind === 'belit' && b && z.wait > 0) this.limb(z);
      if (!b || b.type !== 'beast' || !LOOK[b.kind] || !this.sees(z.x, z.y, 40)) return;
      this.say(b.kind === 'harimau' ? 'geram' : b.kind === 'naga' ? 'desis' : b.kind === 'kraken' ? 'gelegak' : 'ketik', 3, b.x, b.y);
    },
    inkAt: function (x, y, r) {
      var ink = [], drops = [], i, a, d; for (i = 0; i < 48; i++) { a = i / 48 * Math.PI * 2; d = r * (0.88 + 0.07 * Math.sin(a * 5 + x) + 0.03 * Math.sin(a * 3)); ink.push([Math.cos(a) * d, Math.sin(a) * d * 0.82]); }   // its edge runs in and out
      for (i = 0; i < 7; i++) { a = i * 0.9 + 0.3; d = r * (1.02 + i % 3 * 0.07); drops.push([Math.cos(a) * d, Math.sin(a) * d * 0.82, 2 + i % 3]); }
      this.limbs.push({ ink: ink, drops: drops, x: x, y: y, r: r, t: 0 });
    },
    bossLands: function (e, near) {   // where a blow lands. true when it was one of these
      var x = e.x, y = e.y, r = e.r, b = S.find(this.m, e.by), v, L, way, i, a, n;
      if (!b || b.type !== 'beast' || !(L = LOOK[b.kind])) return false;
      v = this.beastViews.find(function (q) { return q.b === b; }); way = b.fx < 0 ? -1 : 1; n = near ? 1 : 3;
      if (!this.sees(x, y, 130)) return true;
      var sound = { rempuhBesi: 'terkam', tebas: 'cakar', aksara: 'belit', suluhRune: 'semburan', bara: 'sengat', jeritSenja: 'auman' };
      this.say(sound[e.kind] || e.kind, n, x, y);
      switch (e.kind) {
        case 'rempuhBesi': case 'tebas':
          this.sweep(x, y - 6, r, way > 0 ? -2 : Math.PI + 2, way * 4, 0.34, L.c, 0.85);
          this.streaks(x, y - 6, way, -0.4, 14, L.dust, 150, 28);
          if (e.kind === 'rempuhBesi') { this.crack(x, y, r); this.ring(x, y, 6, r, 0.3, L.c, 5); }
          break;
        case 'suluhRune':
          for (i = 0; i <= 7; i++) {
            a = e.len * i / 7;
            this.ring(x + e.ax * a, y + e.ay * a, 2, r, 0.2 + i * 0.03, i % 2 ? L.c : 0xfff6bd, 4);
          }
          break;
        case 'aksara': case 'bara': case 'jeritSenja':
          this.ring(x, y, 3, r, 0.36, L.c, 5, 0.32);
          this.ring(x, y, r, 4, 0.45, L.dust[1], 2);
          this.burst(x, y - 5, 20, L.dust, 95);
          this.motif(e.kind === 'aksara' ? 'bulatan' : 'hilai', x, y, r, 0.8, L.c);
          break;
        case 'cakar':   // three claws at once
          for (i = 0; i < 3; i++) this.sweep(x + way * 4, y - 10 + i * 3, r - i * 9, (way > 0 ? -1.5 : Math.PI + 1.5), way * 4.6, 0.34, i ? 0x8a80c8 : 0x7ff0e6, 0.72);
          this.ring(x, y, r * 0.4, r, 0.3, 0x7ff0e6, 3, 0.16); this.streaks(x + way * 16, y - 10, way, 0.2, 12, [0x7ff0e6, 0xffffff], 190, 34); break;
        case 'terkam':
          this.motif('batu', x, y, r, 1, 0x8a80c8); this.crack(x, y, r); this.ring(x, y, 8, r + 6, 0.38, 0x7ff0e6, 6, 0.4); this.ring(x, y, 4, r * 0.6, 0.28, 0xffffff, 3);
          this.burst(x, y - 3, 26, [0x7ff0e6, 0x8a80c8, 0x312a5e, 0xe6c583], 130); this.puffsAt(x, y + 2, 7, r * 1.8, 9, 0.6, 0.5); break;
        case 'sepit':
          this.motif('batu', x, y, r, 1, 0xff9a55); this.crack(x, y, r * 0.9); this.ring(x, y, 5, r + 5, 0.32, 0xffd166, 5, 0.4); this.burst(x, y - 4, 22, [0xffd166, 0xffffff, 0xe6c583, 0xb98757], 120); this.puffsAt(x, y + 2, 5, r * 1.6, 8, 0.5, 0.45); break;
        case 'pusing':
          this.motif('angin', x, y, r * 0.95, 1, 0xe6c583); this.sweep(x, y - 4, r, 0, 6.2, 0.4, 0xff9a55, 0.72); this.ring(x, y, r * 0.5, r, 0.34, 0xffe0a0, 5);
          for (i = 0; i < 9; i++) { a = i * 0.7; this.puff(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.45, Math.cos(a) * 34, Math.sin(a) * 20 - 6, 4, 12, 0.6, 0.42); } break;
        case 'semburan':
          if (v) v.jet = { t: 0, ax: e.ax, ay: e.ay, len: e.len, r: r };
          for (i = 0; i < 4; i++) this.ring(x + e.ax * (34 + i * 28), y + e.ay * (34 + i * 28), 4, 20, 0.4 + i * 0.06, 0xbfe8ee, 3); break;
        case 'libasan':
          this.sweep(x, y - 4, r, way > 0 ? Math.PI : 0, way * -6.2, 0.46, 0x8fe8f0, 0.72); this.sweep(x, y - 2, r - 12, way > 0 ? Math.PI : 0, way * -6.2, 0.42, 0x3f8fbc, 0.72); this.motif('naga', x, y, r * 0.8, 0.9, 0x8fe8f0);
          this.ring(x, y, r * 0.4, r, 0.4, 0xd8fbff, 4, 0.15); for (i = 0; i < 16; i++) { a = i * 0.39; this.part(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.55, Math.cos(a) * 60, Math.sin(a) * 40 - 80, 320, 0.45, i % 2 ? 0xd8fbff : 0x8fdbe0, 2); } break;
        case 'sengat':
          this.motif('bulatan', x, y, r, 1, 0x9ae06c); this.ring(x, y, 3, r + 4, 0.34, 0xffab3c, 5, 0.35); this.ring(x, y, 2, r * 0.6, 0.5, 0x9ae06c, 3, 0.35); this.burst(x, y - 6, 20, [0x9ae06c, 0xffab3c, 0xd9ffc4], 100); break;
        case 'kapit':
          for (i = 0; i < 2; i++) this.sweep(x + way * 6, y - 8, r - i * 8, (way > 0 ? 0 : Math.PI) - 1.9, 2.1, 0.3, 0xffab3c, 0.8), this.sweep(x + way * 6, y - 8, r - i * 8, (way > 0 ? 0 : Math.PI) + 1.9, -2.1, 0.3, 0xffab3c, 0.8);
          this.ring(x + way * r * 0.7, y - 8, 3, 18, 0.28, 0xffffff, 4, 0.3); this.burst(x + way * r * 0.7, y - 8, 14, [0xffffff, 0xffab3c, 0xd39a90], 100); break;
        case 'belit':   // the arms themselves are drawn in drawLimbs
          this.ring(x, y, 5, r + 5, 0.32, 0xd8fbff, 5, 0.35); this.ring(x, y, 3, r * 0.6, 0.26, 0xffffff, 3); this.burst(x, y - 4, 16, [0xd8fbff, 0x8fdbe0, 0x498c82], 110); break;
        case 'dakwat':
          this.inkAt(x, y, r); this.ring(x, y, 10, r + 4, 0.36, 0x3a3166, 6, 0.4); this.ring(x, y, 6, r * 0.7, 0.3, 0x81d8c0, 3);
          for (i = 0; i < 26; i++) { a = Math.random() * 6.28; this.part(x + Math.cos(a) * 16, y - 18, Math.cos(a) * (90 + Math.random() * 90), Math.sin(a) * 70 - 40 - Math.random() * 50, 260, 0.45, i % 3 ? 0x17132a : 0x3a3166, i % 3 ? 3 : 2); } break;
      }
      if (e.kind !== 'terkam' && e.kind !== 'belit') {
        if (near) this.shake(e.kind === 'sepit' ? 6 : 4, 240); else if (this.sees(x, y, 40)) this.shake(2, 160);
      }
      return true;
    }
  });
})(window.LC);
