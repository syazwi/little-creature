/* Wind passes across the map in bands. Only the leaves bend, so trunks, roots and shadows stay planted.
 * LC.Wind is the wind itself, which Lima Pendekar uses too (scenes/MobaWind.js). */
(function (LC) {
  'use strict';
  var W = LC.WorldScene.prototype;
  var softGrass = /^(?:gd_leaf\d+|lalang|fern|dunegrass)$/;
  // draws a picture at x with its top bent sideways by reach pixels. The lowest fifth does not move
  function bent(ctx, src, x, reach) {
    var w = src.width, h = src.height;
    for (var row = 0; row < h; row++) {
      var flex = Math.max(0, 1 - row / (h * 0.78));
      ctx.drawImage(src, 0, row, w, 1, x + Math.round(reach * flex * flex), row, w, 1);
    }
  }
  function wave(x, y, secs) {   // how far the wind bends something at (x, y), from about -2.2 to 2.2
    var phase = secs * 2.3 - x * 0.019 - y * 0.009;
    var gust = 0.64 + 0.36 * Math.sin(secs * 0.85 - x * 0.006);
    return (Math.sin(phase) * 1.8 + 0.42 * Math.sin(phase * 2.2 + y * 0.019)) * gust;
  }
  LC.Wind = { bent: bent, wave: wave };
  function makeFrames(texture) {
    var src = texture.getSourceImage(), w = src.width, h = src.height;
    var grass = softGrass.test(texture.key), pad = grass ? 3 : h >= 38 ? 4 : 2;
    var width = w + 2 * pad, strip = document.createElement('canvas');
    var frames = grass ? [-3, -2, -1, 1, 2, 3] : [-2, -1, 1, 2];
    strip.width = width * frames.length; strip.height = h;
    var ctx = strip.getContext('2d');
    frames.forEach(function (bend, i) { bent(ctx, src, i * width + pad, bend * (grass ? 1 : pad / 2)); });
    // Keep the original texture and its default frame for harvest, tinting and story changes.
    var index = texture.source.length, originalFrame = texture.firstFrame;
    texture.source.push(new Phaser.Textures.TextureSource(texture, strip));
    frames.forEach(function (bend, i) { texture.add('wind' + bend, index, i * width, 0, width, h); });
    texture.firstFrame = originalFrame;
  }
  W.startWind = function () {
    this.windCalm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.swayingPlants = [];
    this.nextWind = 0;
    this.strideDistance = 0;
    this.lastGrassContact = this.lastWalk = -Infinity;
    var plants = this.swayingPlants;
    function register(obj) {
      if (obj.type === 'Image' && LC.Art.swaysInWind(obj.texture.key)) plants.push(obj);
    }
    this.events.on('addedtoscene', register);
    this.events.once('shutdown', () => this.events.off('addedtoscene', register));
    this.time.addEvent({ delay: 100, loop: true, callback: this.animateWind, callbackScope: this });
  };
  W.groundStep = function (dx, dy) {
    if ((!dx && !dy) || this.S.riding || this.A.underwater || this.A.sailing || this.A.voyage20) return;
    var p = this.player, now = this.time.now;
    this.lastWalk = now;
    this.strideDistance += Math.hypot(dx, dy);
    if (this.strideDistance < 15) return;
    this.strideDistance %= 15;
    var row = this.grid[Math.floor((p.y - 2) / 16)], tile = row && row[Math.floor(p.x / 16)];
    if (tile === 'j' || tile === 'W') LC.Audio.sfx('footWood');
    else if (now - this.lastGrassContact < 220) LC.Audio.sfx('footGrass');
  };
  W.animateWind = function () {
    var now = this.time.now, preset = LC.Display.preset();
    if (now < this.nextWind) return;
    this.nextWind = now + (preset.density < 0.5 ? 190 : 90);
    var view = this.cameras.main.worldView, slow = this.A.underwater, secs = now * (slow ? 0.0006 : 0.001);
    var strength = this.raining && !slow ? 1.4 : 1;
    for (var i = this.swayingPlants.length - 1; i >= 0; i--) {
      var im = this.swayingPlants[i];
      if (!im.active) { this.swayingPlants.splice(i, 1); continue; }
      if (!im.visible || im.x < view.left - im.width || im.x > view.right + im.width || im.y < view.top || im.y > view.bottom + im.height) continue;
      var bend = preset.flicker && !this.windCalm ? Phaser.Math.Clamp(Math.round(wave(im.x, im.y, secs) * strength), -2, 2) : 0;
      if (preset.flicker && !this.windCalm && softGrass.test(im.texture.key)) {
        var p = this.player, dx = im.x - p.x;
        if (now - this.lastWalk < 110 && Math.abs(dx) < 11 && Math.abs(im.y - p.y) < 8) {
          im.brushAt = this.lastGrassContact = now;
          im.brushDir = dx === 0 ? (p.flipX ? -1 : 1) : Math.sign(dx);
        }
        var recover = (now - im.brushAt) / 440;
        if (recover < 1) bend = Math.round(bend * recover + im.brushDir * 3 * (1 - recover));
      }
      bend *= im.flipX ? -1 : 1;
      var frame = bend ? 'wind' + bend : '__BASE';
      if (im.frame.name === frame) continue;
      if (!im.texture.has('wind1')) makeFrames(im.texture);
      im.setFrame(frame);
    }
  };
})(window.LC);
