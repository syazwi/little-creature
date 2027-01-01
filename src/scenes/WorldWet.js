/* World (v3.51): wet ground on the farm. A watered plant keeps a dark, glinting patch at its stem, so a dry tile
 * shows even under a ripe canopy; the drops fall for as long as the can is tipped; and in the monsoon the path holds
 * puddles and the house timber darkens. Footsteps and impacts disturb shallow water without changing soil moisture. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var W = LC.WorldScene.prototype, T = LC.TILE;
  var PUDDLES = [[11.3, 11], [15.9, 11.3], [21.6, 10.6], [29.3, 11.2], [35.7, 10.7]];   // on the path between the stove and the warung (tiles)

  var create = W.create;
  W.create = function () {
    this.dampSpots = {}; this.puddles = [];
    create.apply(this, arguments);
    if (this.area !== 'farm') return;
    this.wetFeet = new WeakMap();
    this.wetRings = [];
    this.wetInk = this.add.graphics().setDepth(1.2);
    this.fx.spray = this.add.particles(0, 0, 'drop', {
      emitting: false, speedX: { min: -34, max: 34 }, speedY: { min: -53, max: -29 },
      gravityY: 255, lifespan: 370, scale: { start: 1, end: 0.5 }, alpha: { start: 1, end: 0 }
    }).setDepth(9004);
    this.nextSlosh = 0;
    this.events.on('postupdate', this.updateWetFeet, this);
    this.events.once('shutdown', function () {
      this.events.off('postupdate', this.updateWetFeet, this);
      this.wetFeet = this.wetRings = this.wetInk = null;
    }, this);
  };

  // The flooded sawah stays wet all year. Path pools use the visible puddle positions.
  function surface(w, x, y) {
    var row = w.grid[Math.floor(y / T)];
    if (row && row[Math.floor(x / T)] === 'r') return 'padi';
    for (var i = 0; i < w.puddles.length; i++) {
      var pool = w.puddles[i].img, dx = (x - pool.x) / 13, dy = (y - pool.y) / 5;
      if (dx * dx + dy * dy <= 1) return pool;
    }
    return null;
  }
  function splash(w, water, x, y, hit) {
    var view = w.cameras.main.worldView, now = w.time.now;
    if (x < view.x - T || x > view.right + T || y < view.y - T || y > view.bottom + T) return;
    var calm = LC.HitFeel.reducedMotion();
    if (!calm) w.fx.spray.explode(LC.Display.effectCount(hit ? 9 : 5), x, y);
    w.wetRings.push({ x: x, y: y, water: water, start: now, size: hit ? 11 : 8, calm: calm });
    if (now >= w.nextSlosh) { LC.Audio.sfx('footWater'); w.nextSlosh = now + 125; }
  }
  W.hitShallowWater = function (x, y) {
    if (!this.wetFeet) return;
    var water = surface(this, x, y);
    if (water) splash(this, water, x, y, true);
  };
  // Use the same reach for the action prompt and for a swing during combat.
  W.waterInReach = function (dir, reach) {
    if (!this.wetFeet) return null;
    for (var d = reach; d >= 6; d -= 3) {
      var x = this.player.x + dir[0] * d, y = this.player.y - 2 + dir[1] * d;
      if (surface(this, x, y)) return { x: x, y: y };
    }
    return null;
  };
  function walk(w, spr, pos) {
    if (!spr) return;
    if (!spr.active || !spr.visible || spr.storyFloating) { w.wetFeet.delete(spr); return; }
    var x = (pos || spr).x, y = (pos || spr).y - 2, prev = w.wetFeet.get(spr);
    if (!prev) { w.wetFeet.set(spr, { x: x, y: y, water: null, stride: 0 }); return; }
    var dx = x - prev.x, dy = y - prev.y;
    if (!dx && !dy) return;
    var dist = Math.hypot(dx, dy);
    prev.x = x; prev.y = y;
    // Ignore teleports. Sample short intervals so a quick crossing still hits a narrow pool.
    if (dist > 4 * T) { prev.water = null; prev.stride = 0; return; }
    var count = Math.ceil(dist / 4);
    for (var i = 1; i <= count; i++) {
      var px = x - dx * (1 - i / count), py = y - dy * (1 - i / count), water = surface(w, px, py);
      prev.stride += dist / count;
      if (water && (water !== prev.water || prev.stride >= 12)) {
        splash(w, water, px, py, false);
        prev.stride = 0;
      }
      prev.water = water;
    }
  }
  W.updateWetFeet = function () {
    var w = this, id;
    walk(w, w.player);
    walk(w, w.compSpr, w.cpos);
    for (id in w.remote) { walk(w, w.remote[id].spr); walk(w, w.remote[id].comp); }
    // Includes hired helpers, Badang and characters added mid-cutscene.
    w.storyWalkers.forEach(function (_, spr) { walk(w, spr); });
    w.enemies.forEach(function (e) { if (!e.dead && !e.away) walk(w, e.spr); });
    w.critters.forEach(function (c) {
      if (c.fly) w.wetFeet.delete(c.spr);
      else walk(w, c.spr);
    });
    if (!w.wetRings.length) return;
    var g = w.wetInk.clear();
    for (var i = w.wetRings.length - 1; i >= 0; i--) {
      var r = w.wetRings[i], t = (w.time.now - r.start) / 390;
      if (t >= 1 || (r.water !== 'padi' && !r.water.active)) { w.wetRings.splice(i, 1); continue; }
      var radius = 2 + r.size * (r.calm ? 0.4 : 1 - (1 - t) * (1 - t));
      // Draw a broken pixel ring, clipped to the pool and the banks between rice rows.
      g.fillStyle(0xe4ffff, 0.95 * (1 - t));
      for (var j = 0; j < 40; j++) {
        if (t > 0.5 && j % 4 === 0) continue;
        var a = j * Math.PI / 20, x = Math.round(r.x + radius * Math.cos(a)), y = Math.round(r.y + radius * 0.4 * Math.sin(a));
        if (surface(w, x, y) === r.water) g.fillRect(x, y, 1, 1);
      }
    }
  };

  // ---------------------------------------------------------------- watered soil
  var refreshTile = W.refreshTile;
  W.refreshTile = function (x, y) {
    refreshTile.apply(this, arguments);
    if (this.area !== 'farm') return;
    var key = x + ',' + y, t = LC.State.tile(x, y), spot = this.dampSpots[key], wet = !!(t && t.wet && t.crop && this.grid[y][x] === 'f');
    if (wet && !spot) this.dampSpots[key] = this.add.image(x * T + 8, (y + 1) * T, 'damp_' + (x * 7 + y * 3) % 2).setOrigin(0.5, 1).setDepth((y + 1) * T - 1.5);
    else if (!wet && spot) { spot.destroy(); delete this.dampSpots[key]; }
  };
  // called once the can is tipped: three small bursts along the pour, and the patch spreads with them
  W.pourOn = function (tx, ty) {
    var self = this, x = tx * T + 8, y = ty * T + 8, spot = this.dampSpots[tx + ',' + ty];
    var pour = this.acting && this.acting.name === 'water' ? this.acting.until - this.time.now : 0;
    if (!pour) { this.fx.drop.explode(9, x, y - 2); return; }
    [0, 0.3, 0.6].forEach(function (k, i) {
      self.time.delayedCall(40 + pour * k, function () { self.fx.drop.explode(3, x + i * 3 - 3, y); });
    });
    if (spot) { spot.setAlpha(0); this.tweens.add({ targets: spot, alpha: 1, delay: 40, duration: pour * 0.7 }); }
  };

  // ---------------------------------------------------------------- the monsoon (this.raining also changes during the story)
  var refreshRainDrops = W.refreshRainDrops;
  W.refreshRainDrops = function () {
    refreshRainDrops.apply(this, arguments);
    if (this.area !== 'farm') return;
    if (this.houseImg) { if (this.raining) this.houseImg.setTint(0xcfc4c2); else this.houseImg.clearTint(); }
    var self = this;
    if (!this.raining) { this.puddles.forEach(function (p) { p.img.destroy(); }); this.puddles = []; }
    else if (!this.puddles.length) this.puddles = PUDDLES.map(function (p, i) {
      return { img: self.add.image(Math.round(p[0] * T), Math.round(p[1] * T), 'puddle_0').setDepth(1.1).setFlipX(i % 2 === 1), next: self.time.now + 500 + i * 410 };
    });
  };
  var updateLighting = W.updateLighting;
  W.updateLighting = function (time) {
    updateLighting.apply(this, arguments);
    if (!this.puddles.length) return;
    var still = LC.Display.preset().density < 0.5;
    this.puddles.forEach(function (p) {   // a drop lands now and then; the ring opens and the water is still again
      var t = time - p.next;
      if (t > 340) { p.next = time + 1300 + Math.random() * 1900; t = -1; }
      p.img.setTexture('puddle_' + (still || t < 0 ? 0 : t < 140 ? 1 : 2));
    });
  };
})(window.LC);
