/* Pixel materials for the world map. The second atlas row holds occasional
 * variations; the original indices still work for story and co-op map edits. */
(function (Art) {
  'use strict';
  var varied = new Set();
  Art.worldTileVariant = function (index, x, y) {
    return varied.has(index) && (x * 19 + y * 31 + x * y) % 9 < 2 ? index + Art.worldTileColumns : index;
  };

  Art.paintWorldTiles = function (ctx) {
    var ti = Art.TI, columns = Art.worldTileColumns = ctx.canvas.width / 16;
    function tile(index, draw) {
      ctx.save();
      ctx.translate(index % columns * 16, Math.floor(index / columns) * 16);
      ctx.beginPath(); ctx.rect(0, 0, 16, 16); ctx.clip();
      draw(new Art.Painter(ctx, 16, 16, 131 + index));
      ctx.restore();
    }
    Art.paintMeadowTiles(tile, ti);

    function material(names, colors, pattern) {
      names.forEach(function (name) {
        var index = ti[name];
        varied.add(index);
        [0, 1].forEach(function (variant) {
          tile(index + columns * variant, function (p) {
            p.rect(0, 0, 16, 16, colors[0]);
            pattern(p, colors, variant);
          });
        });
      });
    }
    function leaves(p, c, v) {
      var x = 3 + p.ri(8), y = 4 + p.ri(7);
      p.speck(0, 0, 16, 16, c[1], 8);
      p.line(x, y + 2, x + 2, y, c[1]); p.line(x + 1, y, x + 3, y - 1, c[2]);
      if (v) { p.rect(x + 3, y + 2, 3, 1, c[2]); p.px(x - 1, y + 3, c[3]); }
    }
    material(['FG0', 'FG1'], ['#527548', '#486b43', '#658652', '#ad995b'], leaves);
    material(['HGRASS'], ['#799263', '#698562', '#9ba776', '#b8b190'], leaves);
    material(['BUND'], ['#99794b', '#796443', '#ad925b', '#75944d'], leaves);
    material(['JUN0', 'JUN1'], ['#315540', '#284b3a', '#477048', '#63844b'], function (p, c, v) {
      [[1, 4], [10, 6], [6, 14], [16, 15]].forEach(function (q) {
        p.ell(q[0], q[1], 5, 3, c[1]); p.ell(q[0] - 1, q[1] - 2, 4, 2, c[2]);
        if (v) p.rect(q[0] - 2, q[1] - 3, 2, 1, c[3]);
      });
    });
    function sand(p, c, v) {
      p.line(0, 7, 5, 5, c[1]); p.line(6, 5, 11, 5, c[1]);
      p.line(12, 5, 15, 6, c[1]); p.rect(4, 4, 5, 1, c[2]);
      p.speck(0, 9, 16, 7, c[1], 4);
      if (v) { p.rect(9, 12, 3, 1, c[2]); p.px(10, 13, c[3]); }
    }
    material(['SAND'], ['#e7c587', '#dcc08a', '#edd29b', '#c5aa79'], sand);
    material(['DUNE0', 'DUNE1'], ['#d49a67', '#c58c60', '#e1aa72', '#af7556'], sand);
    material(['SEAF0', 'SEAF1'], ['#638e83', '#5b857d', '#79a49a', '#507470'], sand);
    material(['SEALANE'], ['#a5b89a', '#98ac91', '#b7c7a9', '#859c8e'], sand);
    function stone(p, c, v) {
      p.rect(2, 5, 5, 1, c[1]); p.line(7, 5, 10, 3, c[1]);
      p.rect(1, 4, 4, 1, c[2]); p.rect(11, 12, 4, 1, c[1]);
      if (v) { p.rect(4, 10, 3, 2, c[1]); p.rect(4, 9, 2, 1, c[3]); }
    }
    material(['ROCK0', 'ROCK1'], ['#898578', '#78796f', '#9e9986', '#b8aa8c'], stone);
    material(['CAVE0', 'CAVE1'], ['#594b55', '#4e424e', '#685962', '#9b857a'], stone);
    function ledge(p, c, v) {
      p.poly([[0, 3], [6, 1], [16, 3], [16, 10], [10, 8], [4, 10], [0, 9]], c[1]);
      p.line(0, 4, 6, 2, c[2]); p.line(7, 2, 15, 4, c[2]);
      p.line(0, 13, 7, 11, c[3]); p.line(8, 11, 15, 13, c[3]);
      if (v) p.line(11, 5, 9, 8, c[0]);
    }
    material(['CLIFF'], ['#625e60', '#817c77', '#a69a83', '#514f53'], ledge);
    material(['REDROCK'], ['#995e49', '#b87852', '#d69564', '#834c42'], ledge);
    material(['CAVEW'], ['#332f40', '#493f50', '#5d4d5c', '#282939'], ledge);
    function boards(p, c, v) {
      [0, 8].forEach(function (y) {
        p.rect(0, y, 16, 1, c[1]); p.rect(0, y + 1, 16, 1, c[2]);
      });
      var seam = v ? 10 : 4;
      p.rect(seam, 1, 1, 7, c[1]); p.px(seam + 2, 3, c[3]);
      p.rect((seam + 8) % 16, 9, 1, 7, c[1]);
      p.rect(5, 12, 6, 1, c[2]); p.rect(6, 13, 3, 1, c[1]);
    }
    material(['JETTY'], ['#b18359', '#825c43', '#c69966', '#6a5144'], boards);
    material(['PLANK'], ['#987753', '#745b46', '#a98a60', '#5d4c40'], boards);
    material(['HULL'], ['#695344', '#4d423e', '#7d6451', '#454641'], boards);
    function paving(p, c, v) {
      p.rect(0, 0, 16, 1, c[1]); p.rect(0, 1, 16, 1, c[2]);
      p.rect(0, 8, 16, 1, c[1]); p.rect(4, 0, 1, 8, c[1]); p.rect(12, 8, 1, 8, c[1]);
      if (v) { p.line(6, 6, 9, 4, c[3]); p.rect(10, 4, 2, 1, c[3]); }
    }
    material(['STONEP'], ['#9e9782', '#7e7c70', '#b2aa91', '#aba08b'], paving);
    material(['JADE'], ['#60a591', '#4b8d7f', '#83baa2', '#9ac8ad'], paving);
    material(['MARBLE'], ['#c6c7ba', '#a1aaa3', '#d7d7c7', '#b3bcb2'], paving);
    material(['MARBLE2'], ['#a5b5bd', '#8599a4', '#bdc9c9', '#98a8b2'], paving);
    material(['RAIL'], ['#574b50', '#765845', '#453f42', '#b0a798'], function (p, c, v) {
      [2, 11].forEach(function (x) { p.rect(x, 2, 3, 12, c[2]); p.rect(x, 2, 2, 12, c[1]); });
      [4, 11].forEach(function (y) { p.rect(0, y, 16, 2, c[2]); p.rect(0, y, 16, 1, c[3]); });
      if (v) p.px(7, 4, '#e2cc9c');
    });
    material(['CORAL'], ['#527c78', '#755b70', '#b97975', '#d9a285'], function (p, c, v) {
      for (var i = 0; i < 3; i++) {
        var x = 2 + i * 5, y = 4 + (i + v) % 3 * 2;
        p.line(x, 15, x, y, c[1], 3); p.line(x - 1, 13, x - 1, y, c[2]);
        p.line(x, y + 5, x + 3, y + 2, c[2]); p.px(x - 1, y - 1, c[3]);
      }
    });
    function water(start, frames, c, shore, shaded) {
      for (var f = 0; f < frames; f++) tile(start + f, function (p) {
        p.rect(0, 0, 16, 16, c[0]);
        p.rect(1 + f, 6, 6 - f, 1, c[1]); p.rect(7, 5, 2 + f, 1, c[1]);
        p.rect(10 - f, 13, 3 + f, 1, c[2]);
        if (shaded) {
          p.rect(0, 0, 16, 3, '#396563'); p.rect(3 + f, 3, 3, 3, '#447775');
          p.rect(2 + f, 8, 3, 1, '#578680');
        }
        if (shore) {
          p.rect(0, 0, 16, 3, '#dfbf89'); p.rect(3, 3, 8, 1, '#d6b989');
          p.rect(0, 3 + f, 4, 1, '#d4dfc4'); p.rect(6, 4 + f, 6, 1, '#c1dcce');
        }
      });
    }
    var river = ['#538f91', '#59979a', '#74aca5'];
    water(ti.RIV0, 3, river); water(columns + ti.RIV0, 3, river, false, true);
    water(ti.SHORE0, 2, river, true);
    water(ti.POND0, 2, ['#588879', '#649684', '#85ad95']);
    water(ti.SEA0, 3, ['#397c92', '#43869a', '#619ba9']);
    water(ti.SHAL0, 2, ['#67a59a', '#73b1a3', '#97c3ad']);
    water(ti.PADDY0, 2, ['#769b7c', '#81a685', '#a4bb94']);
  };

  var foliage = {
    fern: ['#355541', '#60804a', '#a1ad53'], lalang: ['#596a3e', '#8ea94f', '#c4c66b'],
    dunegrass: ['#826444', '#b59454', '#dbc382'], seagrass: ['#357b72', '#61a88c', '#a4c493'],
    kelp: ['#42664c', '#759452', '#a6af64'], anemone: ['#865571', '#c5828c', '#f2b09b']
  };
  var windPlants = /^(?:gd_(?:leaf|flower)\d+|jtree2?|pine|bakau9b?|frangipani|beringin|tualang|pohon_damar|pokok_pinang|pinang_tua|pokok_kesumba|(?:palm|durian|mango|banana)(?:_f)?|bush|hibiscus|bougainvillea|sundal19)$/;
  Art.swaysInWind = function (key) { return windPlants.test(key) || Object.prototype.hasOwnProperty.call(foliage, key); };
  function paintFoliage(scene) {
    Object.keys(foliage).forEach(function (key) {
      var src = scene.textures.get(key).getSourceImage(), w = src.width, h = src.height;
      var c = foliage[key], cx = Math.floor(w / 2), base = h - 2;
      Art.make(scene, key, w, h, function (p) {
        p.ell(cx, base, w * 0.36, 1, c[0]);
        for (var i = -2; i <= 2; i++) {
          var x = Math.round(cx + i * (w - 4) / 4), y = 1 + Math.abs(i) * 2 + (i === 1 ? 1 : 0);
          var mid = Math.round((x + cx) / 2), my = Math.round((y + base) / 2);
          p.poly([[cx + i, base], [mid - 1, my], [x, y], [mid + 2, my], [cx + i + 1, base]], c[0]);
          p.line(cx + i, base - 1, mid, my, c[1]); p.line(mid, my, x, y, c[2]);
          if (key === 'fern' || key === 'kelp') {
            p.line(mid - 2, my - 2, mid, my + 1, c[1]); p.line(mid, my, mid + 2, my - 3, c[1]);
          } else if (key === 'anemone') p.disc(x, y + 1, 1.5, c[2]);
        }
      });
    });
    Art.make(scene, 'crystal_s', 12, 13, function (p) {
      [[3, 6], [7, 1], [10, 5]].forEach(function (tip) {
        var x = tip[0], y = tip[1];
        p.poly([[x - 2, 12], [x - 1, y + 2], [x + 1, y], [x + 2, y + 3], [x + 1, 12]], '#8c6fa1');
        p.line(x - 1, 10, x, y + 2, '#c4acc9'); p.px(x, y + 1, '#ebd8dc');
      });
    });
  }
  // Keep the silhouettes and painted symbols on chapter scenery. Break up
  // large, flat timber, stone and leaf fills using their own colour ramps.
  function finishScenery(scene) {
    var keys = new Set(['jtree2', 'tualang', 'house_hut', 'house_timber', 'house_brick',
      'palm', 'palm_f', 'mango', 'mango_f', 'durian', 'durian_f']);
    Object.values(LC.AREAS).forEach(function (area) {
      (area.objects || []).forEach(function (o) {
        if (o.tex && (o.type === 'bldg' || o.type === 'shrine')) keys.add(o.tex);
      });
      if (area.decor) area.decor.types.forEach(function (k) { keys.add(k); });
    });
    keys.forEach(function (key) {
      if (Art.landmarkFrames[key] || !scene.textures.exists(key)) return;
      var tex = scene.textures.get(key);
      if (!tex.getContext || tex.width < 20 || tex.height < 16) return;
      var ctx = tex.getContext(), w = tex.width, h = tex.height;
      var img = ctx.getImageData(0, 0, w, h), data = img.data;
      var original = new Uint8ClampedArray(data);
      for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) {
        var i = (y * w + x) * 4;
        if (original[i + 3] !== 255) continue;
        var r = original[i], g = original[i + 1], b = original[i + 2];
        // Leave linework, highlights, windows and one-pixel story details alone.
        if (Math.max(r, g, b) < 65 || Math.min(r, g, b) > 213 ||
            original[i - 4] !== r || original[i + 4] !== r || original[i - w * 4 + 1] !== g) continue;
        var leafy = g > r && g > b;
        var band = leafy ? Math.floor((x + 2 * y) / 5) : Math.floor(y / 3);
        var cluster = (Math.floor((x + band * 3) / (leafy ? 3 : 6)) * 11 + band * 7) % 13;
        var light = cluster < 2 ? 10 : cluster === 7 ? -8 : 0;
        data[i] = r + light; data[i + 1] = g + light * 0.8; data[i + 2] = b + light * 0.5;
      }
      ctx.putImageData(img, 0, 0); tex.refresh();
    });
  }
  Art.paintLandmarks = function (scene) {
    finishScenery(scene);
    paintFoliage(scene);
    if (!scene.textures.exists('world_landmarks')) return;
    var source = scene.textures.get('world_landmarks').getSourceImage();
    Object.keys(Art.landmarkFrames).forEach(function (key) {
      var r = Art.landmarkFrames[key];
      var old = scene.textures.exists(key) && scene.textures.get(key).getSourceImage();
      Art.make(scene, key, r[2], r[3], function (p, ctx) {
        ctx.drawImage(source, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
        // Story landmarks and cues retain their original locations on the facade.
        if (key === 'balai11') ctx.drawImage(old, 6, 28, 69, 15, 6, 28, 69, 15);
        if (key === 'rumah19') ctx.drawImage(old, 154, 60, 26, 27, 154, 60, 26, 27);
        if (key === 'senah_rumah') [14, 64].forEach(function (x) {
          ctx.drawImage(old, x - 5, 35, 26, 15, x - 5, 35, 26, 15);
        });
        if (key === 'kuil_atlantis') {
          p.rect(55, 0, 2, 10, '#edc36a'); p.rect(51, 1, 2, 5, '#edc36a');
          p.rect(59, 1, 2, 5, '#edc36a'); p.rect(51, 5, 10, 2, '#ba8a44');
        }
      });
    });
    var rainforest = scene.textures.get('jtree').getSourceImage();
    var banyan = scene.textures.get('beringin').getSourceImage();
    Art.make(scene, 'jtree2', 40, 48, function (_, ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(banyan, 0, 0, 40, 48);
    });
    var oldTualang = scene.textures.get('tualang').getSourceImage();
    Art.make(scene, 'tualang', 56, 112, function (p, ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(oldTualang, 0, 49, 56, 63, 0, 49, 56, 63);
      ctx.drawImage(rainforest, 0, 0, 40, 34, 0, 0, 56, 49);
      p.line(31, 39, 41, 35, '#796344', 2);
      p.ell(39, 39, 3, 4, '#aa8042'); p.rect(38, 37, 3, 1, '#e2ba68');
    });
    Art.make(scene, 'lombong_tutup', 48, 44, function (p, ctx) {
      ctx.drawImage(scene.textures.get('lombong_pintu').getSourceImage(), 0, 0);
      [[14, 22, 33, 38], [14, 37, 33, 21]].forEach(function (b) {
        p.line(b[0], b[1], b[2], b[3], '#714a34', 4);
        p.line(b[0], b[1] - 1, b[2], b[3] - 1, '#bc8c58');
      });
      p.rect(22, 28, 4, 4, '#e4bc65');
    });
  };
})(window.LC.Art);
