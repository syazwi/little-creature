/* Little Creature — procedural pixel art for Chapter 2, Barunai (v1.9): houses on stilts over the water, the Balai,
 * the brothers' camp, hoofprints and feathers for the trails, the tembadau (wild ox), the pinggai bird on its post,
 * the magic tempayan, and the new icons. (The brothers and the princess are villager sprites from art2.js.) */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var Art = LC.Art, WOOD = '#6b4423', WOOD2 = '#4e3018', WALL = '#b8834a', WALL2 = '#9a6a38';

  function stilts(p, xs, top, bottom) {
    xs.forEach(function (x) { p.rect(x, top, 3, bottom - top, WOOD); p.rect(x + 2, top, 1, bottom - top, WOOD2); });
    p.rect(0, bottom - 3, p.w, 1, 'rgba(220,240,255,0.55)');   // the waterline
    for (var x = 2; x < p.w; x += 7) p.px(x, bottom - 1, 'rgba(220,240,255,0.5)');
  }
  function thatch(p, x0, x1, top, bottom, c, c2) {
    for (var y = top; y <= bottom; y++) {
      var half = Math.round((y - top) / (bottom - top) * ((x1 - x0) / 2 + 3)), cx = (x0 + x1) / 2;
      for (var x = Math.round(cx - half); x < Math.round(cx + half); x++) p.px(x, y, (y % 3 === 0) ? c2 : c);
    }
    p.line(cx - half, bottom, cx + half, bottom, '#4a2e18');
  }
  function drawRumahAir(p, alt) {   // 48x48 a house on stilts above the river
    stilts(p, [5, 21, 39], 30, 48);
    p.rect(1, 28, 46, 4, '#5e3a1e'); p.rect(1, 28, 46, 1, '#7a4f2b');                   // the veranda floor
    p.rect(4, 14, 40, 14, alt ? '#c99a5e' : WALL);
    for (var x = 5; x < 44; x += 3) p.rect(x, 14, 1, 14, alt ? '#a8784a' : WALL2);
    p.rect(9, 17, 8, 7, '#5a3720'); p.rect(10, 18, 6, 5, '#2a1a10'); p.rect(12, 18, 2, 5, '#5a3720');   // window
    p.rect(28, 16, 9, 12, '#5a3720'); p.rect(29, 17, 7, 11, '#7a4b28'); p.px(34, 22, '#d9a73a');      // door
    thatch(p, 2, 46, 1, 15, alt ? '#7a7a3d' : '#8b6b3d', alt ? '#5a5a2a' : '#6d522c');
    p.rect(1, 25, 2, 6, '#7a4f2b'); p.rect(45, 25, 2, 6, '#7a4f2b');
    if (alt) { p.line(6, 26, 20, 26, '#e8e0d0'); p.rect(8, 27, 3, 2, '#c8323a'); p.rect(14, 27, 3, 2, '#3a7ab8'); }   // washing on the line
    else { p.rect(40, 24, 3, 4, '#d9a73a'); p.disc(41, 23, 2, '#e9c46a'); }   // a brass gong
  }
  function drawBalai(p) {   // 80x48 the great hall, with a two-tiered roof
    [6, 22, 38, 54, 70].forEach(function (x) { p.rect(x, 36, 4, 12, WOOD); p.rect(x + 3, 36, 1, 12, WOOD2); });
    p.rect(2, 34, 76, 4, '#5e3a1e'); p.rect(2, 34, 76, 1, '#7a4f2b');
    p.rect(6, 22, 68, 12, WALL); for (var x = 7; x < 74; x += 4) p.rect(x, 22, 1, 12, WALL2);
    [14, 30, 46, 60].forEach(function (x) { p.rect(x, 25, 7, 6, '#2a1a10'); p.rect(x, 25, 7, 1, '#d9a73a'); });
    p.rect(34, 38, 12, 10, '#7a4b28'); for (var y = 39; y < 48; y += 3) p.rect(34, y, 12, 1, '#5a3720');   // steps
    thatch(p, 2, 78, 10, 23, '#8b6b3d', '#6d522c');
    thatch(p, 18, 62, 0, 11, '#9a7a45', '#6d522c');
    p.rect(37, 0, 6, 2, '#e9c46a'); p.line(18, 11, 2, 23, '#e9c46a'); p.line(62, 11, 78, 23, '#e9c46a');   // golden trims
    p.rect(8, 34, 64, 1, '#c8323a');
  }
  // The hall and the traders share carved eaves, turquoise shingles and brass fittings.
  var ink = '#291c30', beam = '#633034', cedar = '#ab5535', honey = '#e88b45', gold = '#ffc85a', shine = '#fff2ad';
  function roof(p, cx, y, half, ridge, h, red) {
    var shades = red ? ['#672334', '#a83639', '#c9513b', '#ee7946'] : ['#153044', '#14505b', '#20706d', '#469487'];
    for (var i = 0; i < h; i++) {
      var w = ridge + Math.round((half - ridge) * Math.pow(i / (h - 1), 1.32));
      p.rect(cx - w, y + i, w * 2, 1, shades[i % 4 === 3 ? 0 : i % 4 === 0 ? 2 : 1]);
      for (var x = -w + 2; x < w - 1; x++) {
        if ((x + 100 + 2 * Math.floor(i / 4)) % 5 === 0) p.px(cx + x, y + i, shades[i % 4 === 0 ? 3 : 0]);
      }
      p.px(cx - w, y + i, gold); p.px(cx + w - 1, y + i, honey);
    }
    p.rect(cx - ridge, y - 1, ridge * 2, 2, honey);
    p.rect(cx - ridge, y - 1, ridge * 2, 1, gold);
    p.rect(cx - half, y + h, half * 2, 3, beam);
    p.rect(cx - half, y + h, half * 2, 1, gold);
    for (var j = -half + 2; j < half; j += 4) p.rect(cx + j, y + h + 1, 1, 2, honey);
    [-1, 1].forEach(function (d) {
      [[ridge, y], [half - 3, y + h]].forEach(function (edge) {
        var a = cx + d * edge[0] - (d > 0 ? 1 : 0), b = edge[1];
        p.line(a, b, a + d * 3, b - 3, honey, 2);
        p.line(a, b - 1, a + d * 3, b - 4, gold);
        p.px(a + d * 3, b - 5, shine);
      });
    });
  }
  function lamp(p, x, y) {
    p.rect(x - 1, y - 3, 2, 13, ink);
    p.rect(x - 2, y, 4, 8, '#c64428'); p.rect(x - 3, y + 1, 6, 5, honey);
    p.rect(x - 2, y + 1, 4, 5, gold); p.rect(x - 1, y + 1, 2, 4, shine);
    p.rect(x - 2, y - 1, 4, 1, gold); p.rect(x - 2, y + 7, 4, 1, gold);
  }
  Art.barunaiRoof = roof;
  Art.barunaiLamp = lamp;
  function drawGreatHall(p) {
    p.ell(46, 66, 41, 4, '#463039');
    [10, 23, 33, 56, 66, 79].forEach(function (x) {
      p.rect(x, 54, 4, 13, beam); p.rect(x, 57, 1, 9, cedar);
      p.line(x + 1, 63, x + (x < 46 ? 6 : -4), 57, cedar, 2);
    });
    p.rect(9, 31, 74, 24, beam);
    for (var x = 10; x < 82; x += 4) p.rect(x, 34, 3, 19, cedar);
    p.rect(7, 53, 78, 5, beam); p.rect(7, 53, 78, 2, honey);
    [15, 59].forEach(function (a) {
      p.rect(a, 38, 18, 11, ink);
      for (var i = 1; i < 18; i += 3) p.rect(a + i, 39, 2, 8, i % 2 ? '#ffa648' : '#ffd681');
      p.rect(a, 42, 18, 1, beam); p.rect(a - 1, 48, 20, 1, honey);
    });
    [10, 34, 55, 79].forEach(function (a) {
      p.rect(a, 35, 3, 18, beam); p.rect(a, 38, 1, 15, honey);
      [38, 49].forEach(function (y) { p.rect(a - 1, y, 5, 2, gold); });
    });
    p.rect(37, 35, 18, 18, ink); p.rect(39, 38, 14, 15, '#422239');
    [37, 51].forEach(function (a) {
      p.rect(a, 36, 4, 17, '#a12639'); p.rect(a, 46, 4, 2, gold);
    });
    for (var y = 0; y < 6; y++) {
      p.rect(37 - y, 53 + y * 3, 18 + y * 2, 3, beam);
      p.rect(37 - y, 53 + y * 3, 18 + y * 2, 1, honey);
      p.rect(41, 53 + y * 3, 10, 3, '#a32d39'); p.rect(41, 53 + y * 3, 10, 1, '#ef6348');
    }
    [7, 61].forEach(function (a) {
      for (var j = 0; j < 24; j += 3) p.rect(a + j, 49, 2, 5, beam);
      p.rect(a, 49, 24, 1, gold);
    });
    roof(p, 46, 19, 44, 21, 15);
    p.rect(23, 15, 46, 5, beam);
    for (var k = 25; k < 68; k += 4) p.rect(k, 16, 2, 3, gold);
    roof(p, 46, 6, 28, 10, 9);
    p.poly([[26, 35], [46, 16], [66, 35]], ink);
    p.poly([[30, 34], [46, 20], [62, 34]], '#9f2734');
    for (var s = -1; s <= 1; s += 2) {
      p.line(46, 17, 46 + s * 19, 34, gold, 2);
      p.line(46, 21, 46 + s * 13, 33, honey);
      p.line(46, 32, 46 + s * 7, 30, gold);
    }
    p.poly([[42, 29], [46, 23], [50, 29], [46, 33]], gold); p.disc(46, 28, 1.6, shine);
    lamp(p, 13, 38); lamp(p, 79, 38);
  }
  function drawKhemah(p) {   // 48x32 the brothers' camp: a nipah lean-to and the fire
    p.poly([[2, 28], [6, 6], [30, 2], [34, 26]], '#7a8a3a'); p.poly([[6, 26], [9, 9], [28, 5], [31, 24]], '#8a9a4a');
    for (var y = 6; y < 26; y += 3) p.line(8, y + 1, 30, y - 2, '#5a6a2a');
    p.rect(4, 26, 30, 2, '#5a3a1e'); p.rect(10, 22, 14, 4, '#c8a46a'); p.rect(10, 22, 14, 1, '#c8323a');   // a mat
    p.ell(41, 27, 6, 2.6, '#5a5a5a'); p.ell(41, 26, 4, 1.6, '#3a2a1a');
    p.line(37, 26, 45, 24, '#6b4423'); p.line(37, 24, 45, 26, '#6b4423');
    p.ell(41, 21, 3, 4.6, '#ff8a3a'); p.ell(41, 22, 1.8, 2.6, '#ffd166'); p.px(41, 19, '#fff4c0');
  }
  function drawJejak(p) {   // two cloven hoofprints pressed into exposed soil
    p.ell(7.5, 7, 7.5, 6, '#e8bd7d');
    p.ell(7.5, 7, 6.5, 5, '#b17a49');
    [[5, 9], [10, 5]].forEach(function (h) {
      var x = h[0], y = h[1];
      p.rect(x - 2, y - 2, 2, 4, '#503322');
      p.rect(x + 1, y - 2, 2, 4, '#503322');
      p.px(x - 1, y + 2, '#503322');
      p.px(x + 1, y + 2, '#503322');
    });
  }
  function drawBulu(p) {   // A bright blue feather against the brown boards.
    p.poly([[3, 10], [4, 6], [8, 2], [12, 1], [12, 5], [8, 9], [5, 11]], '#51b5e9');
    p.poly([[6, 8], [7, 4], [11, 2], [10, 5], [8, 7]], '#bbf6ff');
    p.line(2, 12, 10, 4, '#fff1cb');
    p.px(11, 2, '#fff1a0'); p.px(13, 7, '#fff1a0');
  }
  function drawTembadau(p, f) {   // 30x20 a wild ox: dark coat, white stockings and rump, curved horns
    var B = '#3a2a22', B2 = '#4e3a2e', W = '#f0e8d8';
    (f ? [6, 9, 19, 22] : [7, 8, 20, 21]).forEach(function (x) { p.rect(x, 13, 2, 5, B); p.rect(x, 16, 2, 2, W); });
    p.ell(14, 10, 10, 5, B); p.ell(13, 9, 8, 3, B2); p.ell(5, 10, 3, 3.6, W);   // white rump
    p.ell(25, 9, 3.6, 3.2, B); p.rect(26, 10, 3, 3, '#5a4a40');                    // head and muzzle
    p.line(23, 6, 21, 3, '#d8d0c0'); p.line(21, 3, 23, 1, '#d8d0c0'); p.line(27, 6, 29, 3, '#d8d0c0'); p.line(29, 3, 27, 1, '#d8d0c0');   // horns
    p.px(26, 8, '#1a120c'); p.px(3, 9, B); p.px(2, 11, B);
    p.outline('#1a120c');
  }
  function drawPinggai(p, f) {   // 16x20 the pinggai bird on a mooring post
    p.rect(6, 10, 4, 10, WOOD); p.rect(9, 10, 1, 10, WOOD2); p.rect(5, 9, 6, 2, '#7a4f2b');
    p.ell(8, 6, 3.4, 2.6, '#3ab0a0'); p.disc(10, 4, 2, '#3ab0a0'); p.px(11, 3, '#1a120c'); p.px(12, 4, '#ffd166');
    p.line(5, 6, 1, 9 - f, '#2a8a9a'); p.line(5, 7, 1, 10 - f, '#8fd3ff'); p.px(9, 1 + f, '#ffd166'); p.px(10, 1, '#ffd166');   // tail and crest
    p.ell(7, 6, 1.6, 1.2, '#e9c46a');
  }
  function drawVase(p) {   // 26x30 the magic tempayan, glowing in the river
    p.ell(13, 17, 11, 11, '#3a2a3a'); p.ell(11, 14, 5, 6, '#5a4a6a'); p.rect(8, 3, 10, 4, '#3a2a3a'); p.rect(7, 2, 12, 2, '#5a4a5a');
    p.line(4, 16, 22, 16, '#e9c46a'); p.line(5, 20, 21, 20, '#e9c46a');
    for (var x = 6; x < 21; x += 4) { p.px(x, 18, '#ffd166'); p.px(x + 2, 17, '#ffd166'); }   // a golden wave pattern
    p.ell(13, 27, 12, 2.4, 'rgba(200,240,255,0.6)');
  }
  var IC = {
    kain_tenun: function (p) { p.rect(2, 4, 12, 9, '#7a1e3a'); p.rect(2, 4, 12, 2, '#a83a5a'); for (var x = 3; x < 14; x += 3) { p.px(x, 8, '#e9c46a'); p.px(x + 1, 10, '#e9c46a'); } p.rect(2, 12, 12, 1, '#e9c46a'); },
    tembaga: function (p) { p.ell(8, 10, 5, 4.6, '#c8902a'); p.ell(6.5, 8.5, 2, 2, '#f2c860'); p.rect(6, 3, 4, 3, '#a87020'); p.line(13, 8, 15, 5, '#a87020'); p.line(3, 8, 1, 10, '#a87020'); },
    ambuyat: function (p) { p.ell(8, 11, 7, 3.4, '#e8e0d0'); p.ell(8, 10, 5.6, 2.2, '#d8d0b8'); p.line(10, 2, 9, 9, '#c8a46a'); p.line(12, 2, 10, 9, '#c8a46a'); p.ell(4, 13, 2, 1, '#c84a2a'); },
    kelupis: function (p) { p.ell(8, 9, 5.4, 4, '#4f9a3a'); p.line(3, 9, 13, 9, '#3a7a2c'); p.line(5, 6, 11, 12, '#3a7a2c'); p.rect(6, 4, 4, 1, '#c8a46a'); p.rect(6, 13, 4, 1, '#c8a46a'); }
  };
  var HUD = {
    ic_langkah: function (p) {   // two big footprints and motion lines
      p.ell(4, 7, 2, 3, '#e9c46a'); p.disc(4, 3, 1, '#e9c46a'); p.ell(9, 5, 2, 3, '#ffd166'); p.disc(9, 1.4, 1, '#ffd166');
      p.line(0, 10, 2, 10, '#8fd3ff'); p.line(0, 8, 1, 8, '#8fd3ff');
    }
  };

  function drawRoom(p) {
    p.rect(0, 0, 336, 240, '#211729');
    // Warm belian planks, interlocking joints and the low rail around the room.
    for (var y = 64; y < 208; y += 8) {
      for (var x = 32 - (y % 16 ? 24 : 0); x < 304; x += 48) {
        p.rect(x, y, 48, 8, '#613034');
        p.rect(x, y, 47, 7, ['#a35338', '#ab5a3b', '#b05f3d'][p.ri(3)]);
        p.rect(x, y, 46, 1, '#ca7346');
        p.rect(x + p.ri(18), y + 2, 8 + p.ri(20), 1, '#954232');
        p.rect(x + 24 + p.ri(10), y + 5, 10, 1, '#c46b43'); p.px(x + 44, y + 3, beam);
      }
    }
    p.rect(0, 64, 32, 144, '#211729'); p.rect(304, 64, 32, 144, '#211729');
    p.rect(22, 7, 292, 57, beam);
    for (var i = 26; i < 310; i += 6) p.rect(i, 12, 5, 48, i % 4 ? '#8d4236' : '#934735');
    [22, 304].forEach(function (a) {
      p.rect(a, 12, 10, 198, beam); p.rect(a + 2, 12, 3, 198, cedar); p.rect(a + 8, 12, 1, 198, honey);
      for (var j = 56; j < 209; j += 48) { p.rect(a - 2, j, 14, 9, ink); p.rect(a - 1, j + 1, 12, 5, honey); }
    });
    [42, 236].forEach(function (a) {
      p.rect(a, 20, 58, 36, ink);
      p.rect(a + 3, 22, 52, 27, '#feaa50');
      p.rect(a + 3, 24, 52, 16, '#ffdc80');
      for (var j = 6; j < 54; j += 6) p.rect(a + j, 22, 2, 28, beam);
      [30, 42, 47].forEach(function (b) { p.rect(a + 2, b, 54, 2, beam); });
      p.rect(a - 2, 51, 62, 2, honey);
      for (var i = 0; i < 2; i++) {
        var edge = a + i * 58, sign = i ? -1 : 1;
        p.poly([[edge, 18], [edge + 18 * sign, 18], [edge + 11 * sign, 28], [edge + 4 * sign, 36], [edge + 9 * sign, 50], [edge, 50]], '#8b203a');
        p.line(edge + sign * 14, 18, edge + sign * 3, 34, '#cf3d43', 2);
        p.rect(edge - (i ? 6 : 0), 35, 7, 2, gold);
      }
    });
    [9, 57, 208].forEach(function (b) {
      p.rect(21, b, 294, 8, ink); p.rect(22, b, 292, 5, cedar); p.rect(22, b, 292, 1, honey);
      for (var j = 26; j < 314; j += 8) p.rect(j, b + 2, 2, 2, gold);
    });
    // Woven river scene. A perahu rounds the headland at sunset.
    p.rect(116, 10, 104, 56, ink); p.rect(118, 11, 100, 53, gold);
    p.rect(120, 13, 96, 49, '#ca5360'); p.rect(120, 22, 96, 21, '#ff9756');
    p.disc(172, 31, 11, shine);
    p.poly([[120, 33], [141, 21], [174, 42], [195, 25], [216, 35], [216, 46], [120, 46]], '#4e5261');
    p.rect(120, 40, 96, 22, '#328888');
    p.poly([[120, 29], [159, 41], [142, 46], [120, 46]], '#183d49');
    p.poly([[216, 30], [183, 44], [203, 49], [216, 50]], '#183d49');
    for (var k = 0; k < 18; k++) p.rect(163 + p.ri(16), 41 + p.ri(20), 2 + p.ri(6), 1, '#ffce69');
    p.poly([[137, 50], [151, 53], [163, 49], [157, 56], [143, 56]], ink);
    p.rect(150, 37, 1, 16, ink); p.poly([[149, 37], [149, 50], [139, 48]], shine);
    [102, 224].forEach(function (a) {
      p.rect(a, 8, 10, 59, beam); p.rect(a + 2, 9, 5, 55, '#ab2d39');
      p.rect(a, 56, 10, 3, gold); lamp(p, a + 5, 39);
    });
    // Paired woven sitting mats flank the central carpet.
    [53, 247].forEach(function (a) {
      [113, 140, 167].forEach(function (b) {
        p.rect(a, b + 2, 36, 18, '#803d33'); p.rect(a, b, 36, 18, '#f1ab54');
        p.rect(a + 2, b + 2, 32, 14, '#bd6834');
        for (var u = 3; u <= 32; u += 3) p.rect(a + u, b + 3, 2, 12, '#e69c4a');
        [4, 29].forEach(function (u) { p.rect(a + u, b, 3, 18, '#226366'); });
      });
    });
    // Seven flowers down each edge, one for each brother.
    p.rect(105, 76, 126, 109, beam); p.rect(106, 75, 124, 106, gold);
    p.rect(108, 77, 120, 102, '#183845'); p.rect(120, 79, 96, 98, '#db803a');
    p.rect(122, 81, 92, 94, '#842138');
    for (var row = 0; row < 7; row++) {
      [114, 222].forEach(function (a) {
        var b = 86 + row * 14;
        p.rect(a - 4, b - 1, 9, 3, gold); p.rect(a - 1, b - 4, 3, 9, gold);
        p.rect(a - 1, b - 1, 3, 3, '#e35438'); p.px(a, b, shine);
      });
      for (var col = 0; col < 6; col++) {
        var u = 133 + col * 14, v = 86 + row * 14;
        p.poly([[u, v - 5], [u + 6, v], [u, v + 5], [u - 6, v]], '#a0313e');
        p.rect(u - 1, v - 1, 2, 2, '#d35b45');
      }
    }
    for (var f = 107; f < 230; f += 3) p.rect(f, 181, 1, 3, '#ffe293');
  }
  function hallFurnishings(make, scene) {
    make(scene, 'hall_steps', 44, 20, function (p) {
      p.rect(1, 1, 42, 19, ink);
      for (var y = 2; y <= 18; y += 4) {
        p.rect(5, y, 34, 3, cedar); p.rect(5, y, 34, 1, honey);
        p.rect(15, y, 14, 3, '#9e2b39');
      }
      p.line(17, 8, 22, 13, gold, 2); p.line(22, 13, 27, 8, gold, 2);
      lamp(p, 4, 5); lamp(p, 40, 5);
    });
    make(scene, 'hall_gong', 36, 34, function (p) {
      p.rect(2, 2, 32, 3, cedar); p.rect(1, 1, 34, 1, gold);
      [4, 29].forEach(function (x) { p.rect(x, 4, 3, 27, beam); p.rect(x - 2, 30, 7, 2, honey); });
      p.disc(18, 17, 12, '#8d492b'); p.disc(18, 16, 11, gold); p.disc(18, 16, 9, '#c47a2d');
      for (var i = 0; i < 14; i++) p.px(18 + 7 * Math.cos(i * Math.PI / 7), 16 + 7 * Math.sin(i * Math.PI / 7), beam);
      p.disc(18, 16, 4, gold); p.disc(17, 15, 1.8, shine);
    }, ink);
    make(scene, 'hall_books', 36, 28, function (p) {
      p.rect(2, 8, 32, 17, beam); p.rect(1, 7, 34, 3, honey);
      [4, 29].forEach(function (x) { p.rect(x, 10, 3, 17, cedar); p.rect(x, 22, 3, 2, gold); });
      for (var i = 0; i < 6; i++) p.rect(8 + i * 3, 13, 2, 8, [gold, '#389b93', '#d34d3c'][i % 3]);
      p.rect(6, 4, 17, 9, shine); p.line(9, 5, 16, 9, '#3e9797', 2); p.line(16, 9, 20, 8, '#3e9797');
      p.rect(5, 3, 2, 11, gold); p.rect(22, 3, 2, 11, gold); p.disc(29, 5, 3, '#438887');
    }, ink);
  }
  Art.generate8 = function (scene) {
    var make = Art.make;
    make(scene, 'rumah_air', 48, 48, function (p) { drawRumahAir(p, false); }, true);
    make(scene, 'rumah_air2', 48, 48, function (p) { drawRumahAir(p, true); }, true);
    make(scene, 'balai', 80, 48, drawBalai, true);
    make(scene, 'balai_barunai', 92, 72, drawGreatHall, ink);
    make(scene, 'hall_room', 336, 240, drawRoom);
    hallFurnishings(make, scene);
    make(scene, 'khemah', 48, 32, drawKhemah, true);
    make(scene, 'jejak', 16, 14, drawJejak);
    make(scene, 'bulu', 15, 14, drawBulu, '#273745');
    for (var f = 0; f < 2; f++) (function (f) {
      make(scene, 'tembadau_' + f, 30, 20, function (p) { drawTembadau(p, f); });
      make(scene, 'pinggai_' + f, 16, 20, function (p) { drawPinggai(p, f); }, true);
    })(f);
    make(scene, 'tempayan_ajaib', 26, 30, drawVase, true);
    Object.keys(IC).forEach(function (id) { make(scene, 'i_' + id, 16, 16, IC[id], true); });
    Object.keys(HUD).forEach(function (k) { make(scene, k, 12, 12, HUD[k], true); });
    var a = scene.anims;
    if (!a.exists('tembadau_walk')) a.create({ key: 'tembadau_walk', frames: [{ key: 'tembadau_0' }, { key: 'tembadau_1' }], frameRate: 3, repeat: -1 });
    if (!a.exists('pinggai_idle')) a.create({ key: 'pinggai_idle', frames: [{ key: 'pinggai_0', duration: 900 }, { key: 'pinggai_1', duration: 300 }], repeat: -1 });
  };
})(window.LC);
