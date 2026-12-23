/* Wind passes across the map in bands. Only the leaves bend, so trunks, roots and shadows stay planted. */
(function (LC) {
  'use strict';
  var W = LC.WorldScene.prototype;
  function makeFrames(texture) {
    var src = texture.getSourceImage(), w = src.width, h = src.height;
    var pad = h >= 38 ? 4 : 2, width = w + 2 * pad, strip = document.createElement('canvas');
    strip.width = width * 4; strip.height = h;
    var ctx = strip.getContext('2d'), frames = [-2, -1, 1, 2];
    frames.forEach(function (bend, i) {
      for (var row = 0; row < h; row++) {
        var flex = Math.max(0, 1 - row / (h * 0.78));
        var offset = Math.round(0.5 * bend * pad * flex * flex);
        ctx.drawImage(src, 0, row, w, 1, i * width + pad + offset, row, w, 1);
      }
    });
    // Keep the original texture and its default frame for harvest, tinting and story changes.
    var index = texture.source.length, originalFrame = texture.firstFrame;
    texture.source.push(new Phaser.Textures.TextureSource(texture, strip));
    frames.forEach(function (bend, i) { texture.add('wind' + bend, index, i * width, 0, width, h); });
    texture.firstFrame = originalFrame;
  }
  W.startWind = function () {
    this.swayingPlants = [];
    this.nextWind = 0;
    var plants = this.swayingPlants;
    function register(obj) {
      if (obj.type === 'Image' && LC.Art.swaysInWind(obj.texture.key)) plants.push(obj);
    }
    this.events.on('addedtoscene', register);
    this.events.once('shutdown', () => this.events.off('addedtoscene', register));
    this.time.addEvent({ delay: 100, loop: true, callback: this.animateWind, callbackScope: this });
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
      var phase = secs * 2.3 - im.x * 0.019 - im.y * 0.009;
      var gust = 0.64 + 0.36 * Math.sin(secs * 0.85 - im.x * 0.006);
      var wave = (Math.sin(phase) * 1.8 + 0.42 * Math.sin(phase * 2.2 + im.y * 0.019)) * gust * strength;
      var bend = Phaser.Math.Clamp(Math.round(wave), -2, 2) * (im.flipX ? -1 : 1);
      var frame = bend ? 'wind' + bend : '__BASE';
      if (im.frame.name === frame) continue;
      if (!im.texture.has('wind1')) makeFrames(im.texture);
      im.setFrame(frame);
    }
  };
})(window.LC);
