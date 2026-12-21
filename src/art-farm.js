/* Nenek's farm. The local tileset keeps the same tile indices for field growth,
 * animated water and co-op updates. Paint once at boot, including in Canvas mode. */
(function (Art) {
  'use strict';

  function paintGround(scene) {
    var base = scene.textures.get('tiles').getSourceImage();
    var canvas = document.createElement('canvas');
    canvas.width = base.width;
    canvas.height = base.height;
    var ctx = canvas.getContext('2d'), ti = Art.TI;
    ctx.drawImage(base, 0, 0);
    function tile(index, draw) {
      ctx.save();
      ctx.translate(index * 16, 0);
      ctx.beginPath();
      ctx.rect(0, 0, 16, 16);
      ctx.clip();
      draw(new Art.Painter(ctx, 16, 16, 131 + index));
      ctx.restore();
    }
    function grass(p) {
      p.rect(0, 0, 16, 16, '#82a74f');
      p.speck(0, 0, 16, 16, '#86aa50', 9);
    }
    [ti.G0, ti.G1, ti.G2, ti.G3].forEach(function (idx, variant) {
      tile(idx, function (p) {
        grass(p);
        for (var i = 0; i < variant; i++) {
          var x = 2 + p.ri(12), y = 3 + p.ri(11);
          p.line(x - 1, y - 1, x, y, '#668f48');
          p.px(x + 1, y - 1, '#b3c965');
        }
      });
    });
    function path(p, mask) {
      grass(p);
      for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) {
        var edgeX = 1 + ((y >> 2) % 3 === 1 ? 1 : 0);
        var edgeY = 1 + ((x >> 2) % 3 === 2 ? 1 : 0);
        var d = Math.min(mask & 1 ? y - edgeY : 16, mask & 2 ? 15 - x - edgeX : 16,
          mask & 4 ? 15 - y - edgeY : 16, mask & 8 ? x - edgeX : 16);
        if (d >= 0) p.px(x, y, d === 0 ? '#bf9559' : '#deb376');
      }
      var sx = 4 + p.ri(8), sy = 4 + p.ri(8);
      p.rect(sx, sy, 2, 1, '#cca267');
      p.px(sx, sy - 1, '#edc891');
    }
    tile(ti.PATH, function (p) { path(p, 0); });
    if (Art.sunnysidePathStart) for (var i = 0; i < Art.SUNNYSIDE_PATH_TILES; i++) {
      tile(Art.sunnysidePathStart + i, function (p) { path(p, i % 16); });
    }
    tile(ti.FIELD, function (p) {
      p.rect(0, 0, 16, 16, '#b88050');
      p.speck(0, 0, 16, 16, '#af764a', 13);
      p.speck(0, 0, 16, 16, '#c58f59', 8);
    });
    [ti.TILLED, ti.WET].forEach(function (idx) {
      var wet = idx === ti.WET;
      tile(idx, function (p) {
        p.rect(0, 0, 16, 16, wet ? '#705044' : '#a46b43');
        [3, 11].forEach(function (y) {
          p.rect(0, y, 16, 2, wet ? '#533e37' : '#895836');
          p.rect(1, y + 2, 8, 1, wet ? '#80604b' : '#c18850');
        });
        if (wet) { p.rect(3, 4, 3, 1, '#98958a'); p.px(11, 12, '#98958a'); }
      });
    });
    [ti.FH, ti.FV, ti.FC].forEach(function (idx) {
      tile(idx, function (p) {
        grass(p);
        if (idx !== ti.FH) {
          p.rect(7, 0, 4, 16, '#6b4b35'); p.rect(7, 0, 2, 16, '#bf8850');
        }
        if (idx !== ti.FV) [6, 11].forEach(function (y) {
          p.rect(0, y, 16, 3, '#775132'); p.rect(0, y, 16, 1, '#dfad68');
        });
        p.rect(5, 3, 5, 12, '#71482e'); p.rect(5, 4, 3, 10, '#b67e4a');
        p.rect(5, 3, 5, 2, '#d5a365'); p.rect(6, 2, 3, 1, '#ecd08b');
        p.px(7, 7, '#6c4831');
      });
    });
    scene.textures.addCanvas('farm_tiles', canvas);
  }

  Art.paintFarm = function (scene) {
    paintGround(scene);
    if (!scene.textures.exists('farm_atlas')) return;
    var sheet = scene.textures.get('farm_atlas').getSourceImage();
    function sprite(key, x, y, w, h, details) {
      Art.make(scene, key, w, h, function (p, ctx) {
        ctx.drawImage(sheet, x, y, w, h, 0, 0, w, h);
        if (details) details(p);
      });
    }
    function house(p) {
      // A pair of sandals beside the veranda stairs.
      [64, 68].forEach(function (x) {
        p.rect(x, 91, 3, 4, '#673b29'); p.rect(x, 90, 2, 4, '#c3874e'); p.px(x, 91, '#914e34');
      });
    }
    sprite('house', 0, 0, 80, 96, house);
    sprite('house_ukir', 0, 0, 80, 96, function (p) {
      house(p);
      [10, 18, 26].forEach(function (x) {
        p.rect(x, 65, 7, 3, '#824c34');
        p.rect(x + 1, 63, 5, 2, '#557141');
        p.px(x + 2, 62, '#ffbbac'); p.px(x + 4, 63, '#f3c758');
      });
      p.line(39, 32, 52, 16, '#ffe3a0'); p.line(52, 16, 65, 32, '#efbb70');
    });
    sprite('well', 80, 0, 26, 32);
    sprite('dapur', 108, 0, 36, 30);
    sprite('banana', 146, 0, 42, 44);
    sprite('banana_f', 146, 0, 42, 44, function (p) {
      p.line(20, 19, 17, 25, '#82613a', 2);
      [0, 3, 6].forEach(function (dy) {
        p.ell(16, 25 + dy, 4 - dy / 4, 2.3, '#98672e');
        p.rect(13 + dy / 3, 24 + dy, 5 - dy / 3, 2, '#efbd41');
        p.px(14 + dy / 3, 24 + dy, '#ffe784');
      });
      p.ell(17, 34, 1.5, 2, '#8c4361');
    });
    ['ubi', 'pandan', 'cili', 'marigold', 'melati', 'padi'].forEach(function (id, i) {
      sprite('crop_' + id + '_3', 80 + 16 * i, 48, 16, 16);
    });
  };
})(window.LC.Art);
