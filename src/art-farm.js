/* Meadow, paths and field art shared with Nenek's farm. */
(function (Art) {
  'use strict';

  Art.paintMeadowTiles = function (tile, ti) {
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
  };

  Art.paintFarm = function (scene) {
    if (!scene.textures.exists('farm_atlas')) return;
    var sheet = scene.textures.get('farm_atlas').getSourceImage();
    function sprite(key, x, y, w, h, details) {
      Art.make(scene, key, w, h, function (p, ctx) {
        ctx.drawImage(sheet, x, y, w, h, 0, 0, w, h);
        if (details) details(p);
      });
    }
    // Draw the whole building together, then split at the existing collision boundary.
    // Both sprites share a baseline, so every upgrade keeps its roof and floor joined.
    function house(p, stage) {
      var right = stage ? 109 : 77;
      p.ell((right + 4) / 2, 89, (right - 3) / 2, 5, '#637344');
      p.rect(6, 72, right - 10, 14, '#514735');
      [8, 29, 52, 73].concat(stage ? [104] : []).forEach(function (x) {
        p.rect(x - 1, 73, 5, 17, '#67452f'); p.rect(x, 73, 2, 16, '#a87948');
        p.rect(x - 2, 89, 7, 3, '#9a9680');
      });
      p.rect(5, 38, 71, 33, '#bc8954');
      for (var y = 42; y < 70; y += 5) {
        p.rect(6, y, 69, 1, '#96623e'); p.rect(6, y + 1, 69, 1, '#cca16a');
      }
      [7, 35, 72].forEach(function (x) { p.rect(x, 38, 3, 34, '#765033'); });
      function windowAt(x) {
        p.rect(x - 2, 41, 18, 18, '#75482e'); p.rect(x, 43, 14, 13, '#443b32');
        p.rect(x + 1, 44, 5, 10, '#dfad62'); p.rect(x + 8, 44, 5, 10, '#efc879');
        p.rect(x - 5, 43, 4, 13, '#a36c43'); p.rect(x + 15, 43, 4, 13, '#a36c43');
        p.rect(x - 3, 58, 20, 2, '#e0b77d');
        if (stage === 3) {
          p.rect(x - 1, 60, 16, 4, '#805035');
          [1, 6, 11].forEach(function (dx) { p.rect(x + dx, 58, 3, 3, '#587449'); p.px(x + dx, 57, '#f4bf85'); });
        }
      }
      windowAt(12); windowAt(55);
      p.rect(35, 43, 16, 29, '#67452f'); p.rect(38, 45, 11, 26, '#493a2d');
      p.rect(38, 45, 2, 26, '#d4a16b'); p.px(47, 58, '#f5d18a');
      if (stage) {
        p.rect(76, 42, 31, 29, stage === 1 ? '#66513c' : '#bc8954');
        if (stage > 1) {
          for (y = 46; y < 71; y += 5) p.rect(76, y, 31, 1, '#96623e');
          windowAt(86);
        } else {
          p.rect(82, 66, 18, 4, '#dcc08a'); p.rect(83, 67, 16, 1, '#a66148');
        }
        p.rect(104, 40, 3, 34, '#765033');
        p.poly([[70, 24], [109, 37], [111, 44], [73, 44]], '#a96c44');
        p.line(73, 29, 108, 40, '#d89c62', 2);
        p.line(76, 35, 109, 43, '#805035');
        p.rect(75, 43, 36, 3, '#70462e'); p.rect(76, 43, 34, 1, '#e4b47a');
      }
      p.rect(3, 71, right - 1, 5, '#8a5938'); p.rect(3, 71, right - 1, 2, '#e0b77d');
      // The main roof meets the lower extension roof above the shared veranda.
      p.poly([[1, 37], [38, 5], [43, 5], [79, 37], [77, 41], [3, 41]], '#75472f');
      p.poly([[5, 36], [39, 8], [42, 8], [75, 36]], '#b7794c');
      for (y = 15; y <= 35; y += 5) {
        var inset = Math.round((36 - y) * 1.1);
        p.line(5 + inset, y, 75 - inset, y, '#d49b62');
        p.line(5 + inset, y + 1, 75 - inset, y + 1, '#985e3b');
      }
      p.line(2, 37, 40, 5, stage === 3 ? '#ebc67a' : '#e0b078', 2);
      p.line(40, 5, 78, 37, stage === 3 ? '#ebc67a' : '#e0b078', 2);
      p.rect(2, 38, 77, 3, '#69432d'); p.rect(3, 38, 75, 1, '#e2b47b');
      if (stage === 3) {
        p.rect(39, 2, 3, 7, '#eac576'); p.px(40, 1, '#fff0b1');
        for (var x = 9; x < 75; x += 6) p.rect(x, 41, 2, 3, '#eac576');
      }
      [[6, 32], [54, right - 2]].forEach(function (rail) {
        for (var x = rail[0]; x < rail[1]; x += 5) p.rect(x, 65, 2, 7, '#98663e');
        p.rect(rail[0], 63, rail[1] - rail[0], 2, '#e1b77c');
      });
      [0, 1, 2, 3].forEach(function (step) {
        p.rect(33 - step, 76 + step * 4, 21 + step * 2, 4, '#8c603f');
        p.rect(33 - step, 76 + step * 4, 21 + step * 2, 1, '#ddba83');
      });
      [62, 67].forEach(function (x) { p.rect(x, 88, 3, 5, '#895638'); p.rect(x, 88, 3, 1, '#d9a465'); });
    }
    [0, 1, 2, 3].forEach(function (stage) {
      var whole = document.createElement('canvas'); whole.width = 112; whole.height = 96;
      house(new Art.Painter(whole.getContext('2d'), 112, 96, 7), stage);
      var key = stage === 3 ? 'house_ukir' : stage ? 'house_stage' + stage : 'house';
      Art.make(scene, key, 80, 96, function (p, ctx) { ctx.drawImage(whole, 0, 0, 80, 96, 0, 0, 80, 96); });
      if (stage) Art.make(scene, 'wing_' + stage, 32, 96, function (p, ctx) { ctx.drawImage(whole, 80, 0, 32, 96, 0, 0, 32, 96); });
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
