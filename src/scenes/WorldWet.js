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
    this.dampSpots = {}; this.puddles = []; this.rainFx = null; this.stormDrops = null;
    create.apply(this, arguments);
    var sandy = !this.A.underwater && !this.A.sailing && !this.A.voyage20 && this.grid.some(function (row) {
      return row.includes('s') || row.includes('d');
    });
    if (this.area !== 'farm' && !sandy) return;
    this.tracks = [];
    this.trackInk = sandy ? this.add.graphics().setDepth(-8) : null;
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
      this.tracks = this.trackInk = null;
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
  function sandStep(w, prev, x, y, ux, uy, bike) {
    var row = w.grid[Math.floor(y / T)], ch = row && row[Math.floor(x / T)];
    if (ch !== 's' && ch !== 'd') { prev.sand = 0; return; }
    var spacing = bike ? 3 : 9;
    if (prev.sand < spacing) return;
    prev.sand %= spacing;
    prev.side = prev.side === 1 ? -1 : 1;
    var offset = bike ? 0 : 2 * prev.side;
    x = Math.round(x - uy * offset); y = Math.round(y + ux * offset);
    if (!w.cameras.main.worldView.contains(x, y)) return;
    var edge = w.grid[Math.floor(y / T)];
    if (!edge || edge[Math.floor(x / T)] !== ch) return;
    w.tracks.push({ x: x, y: y, ux: ux, uy: uy, bike: bike, red: ch === 'd', start: w.time.now });
    if (w.tracks.length > 180) w.tracks.shift();
  }
  function fadeTracks(w) {
    if (!w.tracks.length) return;
    var g = w.trackInk.clear();
    while (w.tracks.length && w.time.now - w.tracks[0].start >= 3200) w.tracks.shift();
    w.tracks.forEach(function (p) {
      var fade = Math.min(1, (3200 - (w.time.now - p.start)) / 1900);
      var x = p.x, y = p.y, width = p.bike ? 1 : 2;
      g.fillStyle(p.red ? 0xffb574 : 0xffefbb, 0.55 * fade).fillRect(x, y + 1, width, 2);
      g.fillStyle(p.red ? 0x763b28 : 0x8e633c, 0.62 * fade);
      g.fillRect(x, y, width, width);
      g.fillRect(x - Math.round(p.ux * 2), y - Math.round(p.uy * 2), width, width);
      if (p.bike) g.fillRect(x - Math.round(p.ux), y - Math.round(p.uy), 1, 1);
    });
  }
  function walk(w, spr, pos, ride) {
    if (!spr) return;
    if (!spr.active || !spr.visible || spr.storyFloating) { w.wetFeet.delete(spr); return; }
    var x = (pos || spr).x, y = (pos || spr).y - 2, prev = w.wetFeet.get(spr);
    if (!prev) { w.wetFeet.set(spr, { x: x, y: y, water: null, stride: 0, sand: 0 }); return; }
    var dx = x - prev.x, dy = y - prev.y;
    if (!dx && !dy) return;
    var dist = Math.hypot(dx, dy);
    prev.x = x; prev.y = y;
    // Ignore teleports. Sample short intervals so a quick crossing still hits a narrow pool.
    if (dist > 4 * T) { prev.water = null; prev.stride = prev.sand = 0; return; }
    var count = Math.ceil(dist / (ride === 'bike' ? 2 : 4));
    for (var i = 1; i <= count; i++) {
      var px = x - dx * (1 - i / count), py = y - dy * (1 - i / count), water = surface(w, px, py);
      prev.stride += dist / count;
      if (w.trackInk && (!ride || ride === 'bike')) {
        prev.sand += dist / count;
        sandStep(w, prev, px, py, dx / dist, dy / dist, ride === 'bike');
      }
      if (water && (water !== prev.water || prev.stride >= 12)) {
        splash(w, water, px, py, false);
        prev.stride = 0;
      }
      prev.water = water;
    }
  }
  W.updateWetFeet = function () {
    var w = this, id;
    walk(w, w.player, null, w.S.riding);
    walk(w, w.compSpr, w.cpos);
    for (id in w.remote) {
      var guest = LC.Net.others[id];
      walk(w, w.remote[id].spr, null, guest && guest.rd);
      walk(w, w.remote[id].comp);
    }
    // Includes hired helpers, Badang and characters added mid-cutscene.
    w.storyWalkers.forEach(function (_, spr) { walk(w, spr); });
    w.enemies.forEach(function (e) { if (!e.dead && !e.away) walk(w, e.spr); });
    w.critters.forEach(function (c) {
      if (c.fly) w.wetFeet.delete(c.spr);
      else walk(w, c.spr);
    });
    fadeTracks(w);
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
  // Chapter storms use particle emitters instead of the seasonal streaks.
  W.watchStormRain = function (emitter) {
    this.stormDrops = emitter;
    emitter.onParticleEmit(function (p) {
      p.impact = Math.random() < 0.3 ? { img: p, last: p.y, land: p.y + 15 + Math.random() * 145 } : null;
    });
  };
  // Read each roof once. The first opaque pixel in each column follows ridges, sloping tiles and eaves.
  var roofLines = new WeakMap();
  var ROOF = /^(house|wing_|spirit_house|rumah|warung2?_back|reban|kandang|wakaf|bengkel|pondok|kedai|ayer_weapon_shop|gerai|balai|masjid|istana|pendopo|sekolah|pasar|pavilion|khemah)/;
  function roofLine(o) {
    var image = o.texture.getSourceImage(), line = roofLines.get(image);
    if (line) return line;
    var width = image.width, height = image.height;
    if (!image.getContext) return null;
    var pixels = image.getContext('2d').getImageData(0, 0, width, height).data;
    line = new Int16Array(width).fill(-1);
    for (var x = 0; x < width; x++) for (var y = 0; y < height * 0.57; y++) {
      if (pixels[4 * (y * width + x) + 3] > 165) { line[x] = y; break; }
    }
    roofLines.set(image, line);
    return line;
  }
  W.rainContact = function (drop, from, time) {
    var fx = this.rainFx, x = drop.img.x, y = drop.img.y;
    if (!fx || fx.calm) return false;
    for (var i = 0; i < fx.roofs.length; i++) {
      var r = fx.roofs[i];
      if (x < r.left || x >= r.right || y < r.top || from > r.bottom) continue;
      var col = Math.floor((x - r.left) / r.scaleX);
      var h = r.line[r.flip ? r.line.length - 1 - col : col];
      if (h < 0) continue;
      var roofY = r.top + h * r.scaleY;
      if (from <= roofY && y >= roofY) {
        fx.hits.push({ x: Math.round(x), y: Math.round(roofY), roof: true, at: time });
        return true;
      }
    }
    // Each streak has its own landing height, so even a wide lake gets drops away from its bank.
    if (y < drop.land) return false;
    drop.land = y + 30 + Math.random() * 80;
    var row = this.grid[Math.floor(y / T)], tile = row && row[Math.floor(x / T)];
    if (tile !== 'r' && !LC.WATER_TILES[tile]) return false;
    fx.hits.push({ x: Math.round(x), y: Math.round(y), tile: tile, at: time });
    return true;
  };
  W.updateRainImpacts = function (time, view) {
    var fx = this.rainFx;
    if (!fx) {
      fx = this.rainFx = { roofs: [], hits: [], scan: 0, water: this.add.graphics().setDepth(1.3), top: this.add.graphics().setDepth(9004) };
    }
    fx.calm = LC.HitFeel.reducedMotion();
    if (time >= fx.scan && !fx.calm) {
      fx.scan = time + 450;
      fx.roofs.length = 0;
      this.children.list.forEach(function (o) {
        if (o.type !== 'Image' || !o.visible || !ROOF.test(o.texture.key)) return;
        var b = o.getBounds();
        if (b.right < view.x - 60 || b.x > view.right + 60 || b.bottom < view.y - 60 || b.y > view.bottom + 60) return;
        var line = roofLine(o);
        if (line) fx.roofs.push({ line: line, top: b.y, bottom: b.bottom, left: b.x, right: b.right,
          scaleX: Math.abs(o.scaleX), scaleY: Math.abs(o.scaleY), flip: o.flipX });
      });
    }
    if (!fx.hits.length) return;
    fx.water.clear(); fx.top.clear();
    for (var i = fx.hits.length - 1; i >= 0; i--) {
      var hit = fx.hits[i], t = (time - hit.at) / (hit.roof ? 240 : 420);
      if (t >= 1 || fx.calm) { fx.hits.splice(i, 1); continue; }
      var g = hit.roof ? fx.top : fx.water, x = hit.x, y = hit.y;
      if (!hit.roof) {
        var r = 1 + 5 * t;
        g.lineStyle(0.85, 0xd9faff, 0.78 * (1 - t)).strokeEllipse(x, y, 2 * r, r, 14);
      }
      var k = hit.roof ? t : t * 1.8;
      if (k < 1) {
        var lift = Math.round((hit.roof ? 17 : 11) * k * (1 - k)), spread = Math.round(1 + 4 * k);
        g.fillStyle(0xe2faff, 1 - k * 0.8).fillRect(x - spread, y - lift, 1, 2).fillRect(x + spread, y - lift - 1, 1, 1);
        if (k < 0.45) g.fillRect(x, y - 1, 1, 2);
      }
    }
  };
  var refreshRainDrops = W.refreshRainDrops;
  W.refreshRainDrops = function () {
    refreshRainDrops.apply(this, arguments);
    if (!this.drops.length && this.rainFx) {
      this.rainFx.water.destroy(); this.rainFx.top.destroy(); this.rainFx = null;
    }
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
