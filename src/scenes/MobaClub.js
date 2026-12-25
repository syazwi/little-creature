/* Lima Pendekar, on screen: the Gergasi and his club, a whole tree trunk. Asleep it lies in front of him, awake he carries it,
 * and he hits by turns: all the way round (attack), or up over his head and down on the ground (cast). Where the club is at
 * any moment is worked out from the time since the blow began, so a guest in a room sees the same swing as the host. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var S = LC.Moba, SIZE = 0.8, LONG = 61, FAT = 0.62, TURN = 7.3, BACK = 0.55;   // LONG: from his fist to the end of the club, on the ground of the map
  function ease(a, b, k) { return a + (b - a) * k; }
  function part01(v) { return Math.max(0, Math.min(1, v)); }
  function soft(k) { return k * k * (3 - 2 * k); }
  // when things happen in each blow, in seconds. The rules land it at 0.95 and 1.05, and at 0.55 for the one who marches
  var WILD = { reach: 78, round: [0.36, 0.58, 1, 1.12], down: [0.36, 0.87, 1.01, 1.3] }, MARCH = { reach: 74, round: [0.2, 0.27, 0.58, 0.7], down: [0.2, 0.39, 0.51, 0.78] };

  // The club at time t of a blow, counted from his feet and for his full size: the fist (hx, hy) and the end of the club (tx, ty).
  // front: it is on our side of him. way: 1 when he faces right. Returns null once the blow is over
  function round(T, t, way) {
    if (t >= T.round[3]) return null;
    // first behind him, then round to the front: the one he is looking at is the last to be hit, just when the rules say so
    var spin = part01((t - T.round[1]) / (T.round[2] - T.round[1])), a = t < T.round[1] ? BACK * soft(part01(t / T.round[0])) : BACK - TURN * Math.pow(spin, 0.86);
    var c = Math.cos(a), s = Math.sin(a), R = ease(LONG + 34, T.reach, spin), free = spin && spin < 1 ? 1 : 0;   // before and after, his fist stays where his arm ends
    return { hx: way * (free ? c * 40 : 43), hy: -36 + (free ? s * 13 : 0), tx: way * c * R, ty: -13 + s * R * 0.84, front: s > 0, turn: a, flip: (free ? c : 1) * way < 0,
      pose: s < -0.62 && t > T.round[1] ? 'back' : s > 0.75 ? 'down' : 'out', fast: t > T.round[1] && t < T.round[2] };
  }
  function down(T, t, way, aim, calm) {
    if (t >= T.down[3]) return null;
    var k = soft(part01(t / T.down[0])), q = part01((t - T.down[1]) / (T.down[2] - T.down[1])), shiver = calm || t < T.down[0] || q ? 0 : Math.sin(t * 74) * 1.1, p = {};
    if (!q) {   // up it goes, and he holds it there while the ground is marked
      p.hx = ease(way * 27, way * -2, k) + shiver; p.hy = ease(-27, -90, k); p.tx = ease(way * 57, way * -46, k) + shiver * 1.6; p.ty = ease(-80, -128, k); p.pose = k > 0.4 ? 'up' : ''; p.lift = 4 * k;
      return p;
    }
    q *= q;
    var u = 1 - q, gx = aim.x * 74, gy = aim.y * 66 - 3;
    p.hx = ease(way * -2, way * 27, q); p.hy = ease(-90, aim.y < -0.6 ? -36 : -21, q * q);   // behind him: he turns his back to us
    p.tx = u * u * way * -46 + 2 * u * q * (gx + way * 20) + q * q * gx; p.ty = u * u * -128 + 2 * u * q * -168 + q * q * gy;
    p.pose = q < 0.45 ? 'up' : aim.y < -0.6 ? 'back' : 'down'; p.front = q > 0.45 && aim.y > -0.35; p.lift = 4 * u; p.fast = q < 1; p.lands = q >= 1;
    return p;
  }

  Object.assign(LC.MobaScene.prototype, {
    clubAt: function (T, act, t, way, aim) { return act === 'attack' ? round(T, t, way) : act === 'cast' ? down(T, t, way, aim, this.calm) : null; },
    // where the blow in front of him goes: the marked ground, or for the one who marches whatever he is walking up to
    clubAim: function (u) {
      var m = this.m, to = null, best = 110;
      if (u.type === 'beast') m.zones.forEach(function (z) { if (z.by === u.id && z.kind === 'hentak') to = z; });
      else if (!(to = u.target && S.find(m, u.target))) m.towers.concat(m.laskar, m.heroes).forEach(function (o) { var d = S.dist(o, u); if (o.team !== u.team && o.hp > 0 && d < best) { best = d; to = o; } });
      var x = to ? to.x - u.x : u.fx, y = to ? to.y - u.y : 0, d = Math.hypot(x, y);
      return d > 1 ? { x: x / d, y: y / d } : { x: u.fx < 0 ? -1 : 1, y: 0 };
    },
    // The giant himself, and his club. s: how big he is. More: alpha, and gone when he has been beaten
    drawGiant: function (g, o, v, u, s, dt, time, alpha, gone) {
      var T = u.type === 'beast' ? WILD : MARCH, k = s / SIZE, t, hit = u.act === 'attack' || u.act === 'cast', x = v.rx, y = v.ry, spr = v.spr, way = u.fx < 0 ? -1 : 1, sx = 1, sy = 1, p, c, i;
      if (!v.club) { v.club = this.add.image(x, y, 'dune_tree_club').setOrigin(0.1, 0.52); v.at = null; }
      if (!hit) { if (v.blow && v.run > (v.blow === 'cast' ? T.down : T.round)[2] - 0.12) v.run += dt; else v.blow = ''; }   // it has landed: let the swing run out, even if he walks on
      else if (v.blow !== u.act || u.actT < v.blowT) { v.blow = u.act; v.aim = this.clubAim(u); v.whoosh = false; if (u.act === 'cast' && Math.abs(v.aim.x) > 0.2) v.way = v.aim.x < 0 ? -1 : 1; else v.way = way; }
      if (hit) { v.blowT = u.actT; v.run = this.since(u.actT); }
      t = v.run; p = v.blow && !gone ? this.clubAt(T, v.blow, t, v.way, v.aim) : null;
      if (gone) c = { hx: way * 22, hy: -4, tx: way * 74, ty: 5, front: true };   // it drops out of his hand
      else if (u.asleep) c = { hx: -30, hy: 6, tx: 31, ty: 10, front: true };
      else if (p) c = p;
      else { i = u.act === 'walk' ? Math.sin(time / 90) * 1.6 : Math.sin(time / 420); c = { hx: way * 27, hy: -27, tx: way * (59 + i), ty: -79 + i }; }   // on his shoulder, and his fist in front of it
      // he brings it there in his own time, and only a real blow is as quick as it should be
      if (!v.at) v.at = { hx: c.hx, hy: c.hy, tx: c.tx, ty: c.ty };
      i = p && t > 0.16 ? 1 : Math.min(1, dt * (gone ? 9 : p ? 20 : 11));
      ['hx', 'hy', 'tx', 'ty'].forEach(function (n) { v.at[n] = ease(v.at[n], c[n], i); });
      // his body
      var pose = p && p.pose, key = pose ? 'dune_giant_' + pose : u.asleep ? 'dune_giant_sleep_' + Math.floor(time / 670) % 2 : 'dune_giant_' + (u.act === 'walk' ? Math.floor(u.actT * (T === WILD ? 6 : 5)) % 2 : 0), lift = p && p.lift || 0;
      if (key !== v.key) { v.key = key; spr.setTexture(key).setOrigin(0.5, pose ? 0.963 : 0.97); if (key === 'dune_giant_1' && !this.finale) this.tread(x, y); }
      if (p && p.lands) { i = part01((t - T.down[2]) / 0.2); sy = 1 - 0.1 * (1 - i); sx = 2 - sy; } else if (u.asleep) sy = 1 + Math.sin(time / 640) * 0.015; else if (gone) sy = Math.max(0.3, alpha);
      spr.setPosition(x, y + 2 - lift * k).setDepth(y + 0.1).setFlipX(u.asleep ? false : p ? p.flip === undefined ? v.way < 0 : p.flip : way < 0).setAlpha(part01(gone ? alpha * 1.6 : alpha)).setScale(s * sx, s * sy);
      // the club: seen from above it looks shorter when it points at you or away
      var q = v.at, dx = (q.tx - q.hx) * k, dy = (q.ty - q.hy) * k, long = Math.hypot(dx, dy) / (LONG * k);
      v.club.setVisible(true).setPosition(x + q.hx * k, y + (q.hy - lift) * k).setRotation(Math.atan2(dy, dx)).setScale(FAT * k * Math.max(0.42, Math.min(1.16, long)), FAT * k * (dx < 0 ? -1 : 1)).setDepth(y + (c.front ? 0.15 : 0.05)).setAlpha(part01(gone ? alpha * 1.6 : alpha));
      if (!p || !p.fast) return;
      if (!v.whoosh) { v.whoosh = true; this.say('belantan', u.type === 'beast' ? 1 : 3, x, y); }
      this.clubTrail(g, o, T, v.blow, t, v, x, y, k);
    },
    // the air behind it: the same swing a few moments ago, joined up. The far half goes under him
    clubTrail: function (g, o, T, act, t, v, x, y, k) {
      var n = LC.Display.preset().density < 1 ? 9 : 16, step = act === 'attack' ? 0.15 / n : 0.07 / n, was = null;
      for (var i = 0; i <= n; i++) {
        var p = this.clubAt(T, act, t - i * step, v.way, v.aim);
        if (!p || !p.fast) break;
        var d = Math.hypot(p.tx - p.hx, p.ty - p.hy) || 1, f = Math.min(1.16, d / LONG) * LONG / d, f1 = 1 - i / n, wide = 0.5 * f1, ex = p.hx + (p.tx - p.hx) * f, ey = p.hy + (p.ty - p.hy) * f - (p.lift || 0);
        var now = { x: x + ex * k, y: y + ey * k, ix: x + ease(ex, p.hx, wide) * k, iy: y + ease(ey, p.hy, wide) * k, mx: x + ease(ex, p.hx, wide * 0.22) * k, my: y + ease(ey, p.hy, wide * 0.22) * k };
        if (was) {
          var to = act === 'cast' ? v.aim.y > -0.35 ? o : g : p.front ? o : g;
          to.fillStyle(0xe6b478, 0.5 * f1).fillTriangle(was.x, was.y, now.x, now.y, now.ix, now.iy).fillTriangle(was.x, was.y, now.ix, now.iy, was.ix, was.iy);
          to.fillStyle(0xfff6dd, 0.85 * f1).fillTriangle(was.x, was.y, now.x, now.y, now.mx, now.my).fillTriangle(was.x, was.y, now.mx, now.my, was.mx, was.my);
        }
        was = now;
        if (!i && act === 'attack' && !this.calm && LC.Display.effectCount(2) > 1) this.part(now.x, y + p.ty * 0.9 * k + 10, (Math.random() - 0.5) * 50, -20 - Math.random() * 40, 220, 0.35, Math.random() < 0.5 ? 0xb98757 : 0xe6c583, 2);
      }
    },
    dropClub: function (v) { if (v.club) v.club.destroy(); v.club = v.at = null; v.blow = ''; },   // his view is used again for someone else
    // the ground breaks where it lands
    clubLands: function (x, y, r, near) {
      this.say('hentam', near ? 1 : 3, x, y); this.crack(x, y, r);
      this.ring(x, y, 14, r, 0.4, 0xffe0a0, 6); this.ring(x, y, 6, r * 0.7, 0.3, 0xb98757, 4); this.burst(x, y, 30, [0xb98757, 0x8a5f3f, 0xe6c583], 130); this.puffsAt(x, y + 2, 8, r * 1.5, 11, 0.7, 0.5);
      for (var i = LC.Display.effectCount(this.calm ? 3 : 9); i > 0; i--) { var a = Math.random() * 6.28; this.part(x + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.3, Math.cos(a) * 60, -120 - Math.random() * 110, 520, 0.5 + Math.random() * 0.2, i % 2 ? 0x5b3c30 : 0x8a5f3f, 3); }   // clods of earth
    },
    clubRound: function (x, y, r) {
      this.ring(x, y, r * 0.5, r, 0.32, 0xffe0a0, 4); this.puffsAt(x, y + 2, 7, r * 1.7, 9, 0.6, 0.4);
    }
  });
})(window.LC);
