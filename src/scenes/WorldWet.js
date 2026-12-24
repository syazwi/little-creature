/* World (v3.51): wet ground on the farm. A watered plant keeps a dark, glinting patch at its stem, so a dry tile
 * shows even under a ripe canopy; the drops fall for as long as the can is tipped; and in the monsoon the path holds
 * puddles and the house timber darkens. Only pictures: S.tiles[..].wet is still the truth. Mixed into LC.WorldScene. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var W = LC.WorldScene.prototype, T = LC.TILE;
  var PUDDLES = [[11.3, 11], [15.9, 11.3], [21.6, 10.6], [29.3, 11.2], [35.7, 10.7]];   // on the path between the stove and the warung (tiles)

  var create = W.create;
  W.create = function () { this.dampSpots = {}; this.puddles = []; return create.apply(this, arguments); };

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
