/* Lima Pendekar: the pictures of the Commanders, added to the atlas in moba-art.js. The towers they build (bronze, rope and
 * boat wood for the River, bamboo, vines and carved wood for the Rimba), the ship and the lookout, Nakhoda Idris and
 * Panglima Jelutong, and the icons of their orders. The ship carries no flag. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var T = LC.MobaArt.tools, GOLD = '#ffd166', DARK = '#3a2a30';
  // each side's own materials: post, its light and dark side, what binds it, metal and its light, the lamp and its deep colour
  var LOOK = [
    { wood: '#8a5a3a', hi: '#c08a55', dark: '#5b3c30', rope: '#efe0b4', metal: '#c08c34', shine: '#f2d078', deep: '#7a5522', glow: '#79e6da', low: '#2a7f80', stone: '#66707c', pale: '#8a96a2', clay: ['#b8653e', '#e39a66', '#7c3d2a'], water: ['#2f86b8', '#6fd0f0', '#d8fbff'] },
    { wood: '#93a34c', hi: '#cfdc8e', dark: '#5a6d30', rope: '#5fae48', metal: '#8c4a34', shine: '#cf8354', deep: '#5a2c22', glow: '#ff9276', low: '#a8443a', stone: '#6f6a5c', pale: '#8f8973', clay: ['#8a6a4a', '#c39a68', '#573c2c'], water: ['#2f8f7c', '#74dcb4', '#e2ffe9'] }
  ];
  var W = 38, H = 60, CX = 19, G = 52;   // a built tower's frame: it stands on G
  function top(level) { return G - 19 - level * 3; }   // how high its floor is

  function pole(p, q, team, x, y0, y1) {   // boat wood, or bamboo with its rings
    p.rect(x - 1, y0, 4, y1 - y0, q.wood); p.rect(x - 1, y0, 1, y1 - y0, q.hi); p.rect(x + 2, y0, 1, y1 - y0, q.dark);
    for (var y = y0 + 4; y < y1 - 1; y += team ? 5 : 9) { p.rect(x - 1, y, 4, 1, team ? q.dark : q.rope); if (!team) p.rect(x - 1, y + 1, 4, 1, '#b79c68'); }
  }
  function post(team, kind, level, empty) {
    var q = LOOK[team], s = T.sheet(W, H), t = top(level), i;
    if (kind === 'pancur') s.layer(function (p) {   // a round pool with a stone rim
      p.ell(CX, G, 17, 5.4, '#4b4652'); p.ell(CX, G - 1.5, 17, 5.2, q.stone); for (i = 0; i < 14; i++) p.ell(CX + Math.cos(i * 0.449) * 15.6, G - 1.5 + Math.sin(i * 0.449) * 4.4, 2, 1.4, i % 2 ? q.pale : q.stone);
      p.ell(CX, G - 1.8, 13.4, 3.5, q.water[0]); p.ell(CX - (empty ? 3 : 1), G - 2.2, 9, 1.9, q.water[1]);
    });
    else s.layer(function (p) {   // the stone foot, wider with each level
      var r = 11 + level; p.ell(CX, G, r, 4.6, '#4b4652'); p.rect(CX - r, G - 2, r * 2, 2, q.stone); p.ell(CX, G - 2, r, 4.6, q.stone); p.ell(CX, G - 3, r - 3, 3, q.pale);
      for (i = -8; i <= 8; i += 5) p.line(CX + i, G + 1, CX + i, G + 3, '#4b4652');
    });
    s.layer(function (p) {   // two posts, braced
      p.line(CX - 6, G - 6, CX + 7, t + 6, q.dark, 2); p.line(CX + 7, G - 6, CX - 6, t + 6, q.dark, 2);
      pole(p, q, team, CX - 9, t, G - 2); pole(p, q, team, CX + 8, t, G - 2);
      if (level > 1) { p.rect(CX - 11, G - 8, 6, 3, q.metal); p.rect(CX - 11, G - 8, 6, 1, q.shine); p.rect(CX + 6, G - 8, 6, 3, q.metal); p.rect(CX + 6, G - 8, 6, 1, q.shine); }
      if (team) [[-10, 9], [9, 6], [-8, 15], [10, 14], [-11, 20]].forEach(function (v, n) { if (n < 2 + level && t + v[1] < G - 4) { p.rect(CX + v[0], t + v[1], 3, 2, n % 2 ? '#7cc05c' : '#4f9a49'); p.px(CX + v[0] + 1, t + v[1] - 1, '#a8e08a'); } });   // vines climb it
    });
    s.layer(function (p) {   // the floor: a deck with raised ends, or a row of bamboo
      if (team) { p.rect(CX - 14, t - 1, 29, 5, q.wood); p.rect(CX - 14, t - 1, 29, 1, q.hi); p.rect(CX - 14, t + 3, 29, 1, q.dark); for (i = -13; i < 14; i += 4) { p.ell(CX + i, t + 1.5, 1.5, 1.5, q.hi); p.px(CX + i, t + 1, q.dark); } }
      else { p.poly([[CX - 17, t - 4], [CX - 13, t - 1], [CX + 13, t - 1], [CX + 17, t - 4], [CX + 14, t + 4], [CX - 14, t + 4]], q.wood); p.line(CX - 15, t - 1, CX + 15, t - 1, q.hi); p.line(CX - 13, t + 3, CX + 13, t + 3, q.dark); }
      if (level > 1) { p.rect(CX - 13, t + 1, 27, 1, q.shine); }
    });
    if (level > 2) s.layer(function (p) { [-15, 13].forEach(function (x) { p.rect(CX + x, t + 4, 4, 6, q.low); p.rect(CX + x + 1, t + 5, 2, 4, q.glow); p.px(CX + x + 1, t + 6, '#ffffff'); }); });   // lanterns at the best level
    if (kind === 'damak' || kind === 'lela') s.layer(function (p) {   // the fork that its gun turns on
      p.rect(CX - 4, t - 3, 9, 3, q.metal); p.rect(CX - 4, t - 3, 9, 1, q.shine); p.rect(CX - 1, t - 8, 3, 6, q.metal); p.rect(CX - 1, t - 8, 1, 6, q.shine);
    });
    else if (kind === 'pancur') {   // a big clay jar that never runs dry. empty: the water has moved on a little
      s.layer(function (p) {
        p.ell(CX + 0.5, t - 7.5, 9.5, 7.5, q.clay[0]); p.ell(CX - 2, t - 9, 5, 4.6, q.clay[1]); p.ell(CX + 5, t - 5, 3.4, 4, q.clay[2]); p.rect(CX - 6, t - 3, 14, 3, q.clay[0]); p.rect(CX - 6, t - 1, 14, 1, q.clay[2]);
        p.rect(CX - 8, t - 7, 18, 1, q.clay[2]); p.rect(CX - 7, t - 6, 12, 1, q.clay[1]);
        p.rect(CX - 6, t - 16, 14, 3, level > 1 ? q.metal : q.clay[1]); p.rect(CX - 6, t - 16, 14, 1, level > 1 ? q.shine : '#f0c090'); if (level > 2) p.rect(CX - 8, t - 5, 18, 1, GOLD);
        p.ell(CX + 0.5, t - 16.5, 6.4, 2, q.water[1]); p.ell(CX - (empty ? 0 : 2), t - 17, 3, 0.8, q.water[2]);
      });
      s.layer(function (p) {   // over its rim, along the floor, and down into the pool on both sides
        var y0 = t - 1, y1 = G - 3, wide = level > 1 ? 4 : 3;
        [-1, 1].forEach(function (k) {
          var x = k < 0 ? CX - 15 : CX + 16 - wide; p.rect(k < 0 ? CX - 14 : CX + 7, t - 3, 8, 2, q.water[1]); p.rect(k < 0 ? CX - 8 : CX + 7, t - 14, 2, 12, q.water[1]); p.rect(k < 0 ? CX - 8 : CX + 8, t - 14, 1, 12, q.water[2]);
          p.rect(x, y0 - 1, wide, y1 - y0 + 1, q.water[1]); for (i = y0 + (empty ? 2 : 0); i < y1 - 2; i += 4) { p.rect(x + (i >> 2) % 2, i, 1, 3, q.water[2]); p.px(x + wide - 1, i + 1, q.water[0]); }
          p.ell(x + wide / 2, y1 + 1, 3.4, 1.4, q.water[2]);
        });
        if (level > 2) { p.ell(CX + 6, t - 18, 2.4, 1.6, '#ff9ab8'); p.px(CX + 6, t - 19, '#fff0f6'); }
      }, false);
    }
    else s.layer(function (p) {   // two uprights: for the net, or for the drum and its beam
      var h = kind === 'jaring' ? 17 : 19;
      pole(p, q, team, CX - 12, t - h, t); pole(p, q, team, CX + 11, t - h, t);
      if (kind === 'kentung') { p.rect(CX - 14, t - h - 2, 29, 4, q.wood); p.rect(CX - 14, t - h - 2, 29, 1, q.hi); if (level > 1) { p.rect(CX - 14, t - h - 2, 3, 4, q.shine); p.rect(CX + 12, t - h - 2, 3, 4, q.shine); } }
    });
    if (kind === 'jaring' && !empty) s.layer(function (p) {   // the net, ready
      for (i = 0; i < 6; i++) p.line(CX - 9 + i * 4, t - 15, CX - 9 + i * 4, t - 4, '#f4ecd0'); for (i = 0; i < 4; i++) p.line(CX - 9, t - 15 + i * 4, CX + 11, t - 15 + i * 4 + (i === 1 || i === 2 ? 1 : 0), i ? '#d6cba6' : q.shine);
      [-8, -2, 4, 10].forEach(function (x) { p.ell(CX + x, t - 2.5, 1.5, 1.5, '#77727f'); });
    });
    s.layer(function (p) {   // whose it is, on the front, and its level in gold
      var y = t + 11;
      if (team) { p.ell(CX + 0.5, y, 4.6, 4.6, q.glow); p.ell(CX + 0.5, y, 2.4, 2.4, q.low); } else { p.poly([[CX + 0.5, y - 6], [CX + 5.5, y], [CX + 0.5, y + 6], [CX - 4.5, y]], q.glow); p.poly([[CX + 0.5, y - 3], [CX + 2.8, y], [CX + 0.5, y + 3], [CX - 1.8, y]], q.low); }
    });
    s.layer(function (p) { for (i = 0; i < level; i++) p.rect(CX - level * 2 + i * 4, G - 1, 3, 3, GOLD); });
    return s.c;
  }
  // what turns or swings on top. Guns point right and turn round their middle at the left, the drum hangs from its top
  function gun(team, kind, level) {
    var q = LOOK[team], s = T.sheet(kind === 'kentung' ? 18 : 36, kind === 'kentung' ? 22 : 15);
    if (kind === 'damak') s.layer(function (p) {   // two or three blowpipes tied together
      (level > 1 ? [2, 7, 12] : [4, 10]).forEach(function (y, n) { var x = n === 1 && level > 1 ? 3 : 0; p.rect(4, y - 1, 22 + x, 2, team ? '#c9d67c' : '#e0b070'); p.rect(4, y, 22 + x, 1, team ? '#8a9a48' : '#a9703e'); p.poly([[25 + x, y - 2], [31 + x, y], [25 + x, y + 1]], '#f2f6fa'); p.rect(1, y - 1, 4, 2, '#7cc05c'); p.px(1, y - 1, '#c9f5a8'); });
      [8, 19].forEach(function (x) { p.rect(x, 1, 3, 13, level > 2 ? GOLD : q.metal); p.rect(x, 1, 1, 13, q.shine); });
    });
    else if (kind === 'lela') s.layer(function (p) {   // a small cannon with a ringed mouth
      p.poly([[4, 2], [28, 4], [28, 11], [4, 13]], q.metal); p.poly([[5, 3], [28, 5], [28, 7], [5, 6]], q.shine); p.line(5, 12, 27, 10, q.deep);
      p.rect(27, 2, 5, 11, q.metal); p.rect(27, 2, 5, 2, q.shine); p.rect(31, 5, 2, 5, DARK); [9, 18].forEach(function (x) { p.rect(x, 2, 3, 11, level > 2 ? GOLD : level > 1 ? q.shine : q.deep); }); p.ell(2.5, 7.5, 2.2, 2.6, q.shine);
    });
    else s.layer(function (p) {   // a drum cut from a log, with its long slit
      p.rect(8, 0, 2, 4, q.rope); p.ell(9, 7, 7, 4, '#a5683a'); p.rect(2, 7, 14, 10, '#a5683a'); p.ell(9, 17, 7, 4, '#a5683a'); p.rect(3, 6, 3, 12, '#dc9f62'); p.rect(14, 7, 2, 10, '#74452a'); p.rect(8, 7, 3, 10, DARK); p.rect(2, 5, 14, 1, level > 1 ? GOLD : q.shine); p.rect(2, 18, 14, 1, level > 2 ? GOLD : q.shine);
    });
    return s.c;
  }
  // Rentaka: a round stone bastion with a bronze ring, and the swivel gun that turns on it. Its frame stands on 58
  var RW = 46, RH = 66, RG = 58, RT = 31;
  function bastion(team) {
    var q = LOOK[team], s = T.sheet(RW, RH), c = RW / 2, i, y;
    s.layer(function (p) {   // three rings of stone
      p.ell(c, RG, 20, 6.4, '#4b4652'); p.rect(c - 20, RG - 5, 40, 5, '#4b4652'); p.ell(c, RG - 5, 20, 6.4, q.stone); p.ell(c, RG - 6, 17, 4.8, q.pale);
      p.rect(c - 15, RT + 4, 30, RG - RT - 10, q.stone); p.ell(c, RG - 6, 15, 4.6, q.stone); p.rect(c - 15, RT + 4, 5, RG - RT - 9, q.pale); p.rect(c + 10, RT + 4, 5, RG - RT - 9, '#4b4652');
      for (y = RT + 9, i = 0; y < RG - 5; y += 5, i++) { p.line(c - 15, y, c - 6, y + 2, '#3f3b48'); p.line(c - 6, y + 2, c + 6, y + 2, '#3f3b48'); p.line(c + 6, y + 2, c + 14, y, '#3f3b48'); for (var x = -10 + (i % 2) * 5; x < 13; x += 9) p.rect(c + x, y + 2, 1, 5, '#3f3b48'); }
      for (i = 0; i < 9; i++) p.rect(c - 18 + i * 4.4, RG - 1 + Math.sin(i * 0.39) * 5, 2, 2, i % 2 ? q.pale : '#565163');
    });
    s.layer(function (p) {   // the top with its notches, and the bronze ring
      p.ell(c, RT + 4, 18, 5.6, '#4b4652'); p.ell(c, RT + 2, 18, 5.6, q.stone); p.ell(c, RT + 1.4, 14, 3.8, '#3a3644');
      [-16, -9, 6, 13].forEach(function (x) { p.rect(c + x, RT - 1 + (Math.abs(x + 1.5) < 10 ? 3 : 1), 5, 6, q.stone); p.rect(c + x, RT - 1 + (Math.abs(x + 1.5) < 10 ? 3 : 1), 5, 1, q.pale); });
      p.ell(c, RT + 1, 7.4, 2.6, q.metal); p.ell(c - 1, RT + 0.4, 5, 1.4, q.shine); p.rect(c - 2, RT - 7, 5, 8, q.metal); p.rect(c - 2, RT - 7, 2, 8, q.shine);
    });
    s.layer(function (p) {   // a shield with a white cross of healing in the team's colour: whom it stands for
      var x = c, v = RT + 16; p.poly([[x - 7, v - 7], [x + 7, v - 7], [x + 7, v + 1], [x, v + 9], [x - 7, v + 1]], GOLD); p.poly([[x - 5.4, v - 5.4], [x + 5.4, v - 5.4], [x + 5.4, v + 0.6], [x, v + 6.8], [x - 5.4, v + 0.6]], q.low); p.rect(x - 1.5, v - 4, 3, 8, '#ffffff'); p.rect(x - 4, v - 1.5, 8, 3, '#ffffff');
    });
    s.layer(function (p) { [[-19, RG - 9], [16, RG - 9]].forEach(function (v) { p.rect(c + v[0], v[1], 4, 6, q.low); p.rect(c + v[0] + 1, v[1] + 1, 2, 4, q.glow); p.px(c + v[0] + 1, v[1] + 2, '#ffffff'); }); });
    return s.c;
  }
  // f: which of its barrels are in front, so that they seem to turn while it fires
  function rentaka(team, f) {
    var q = LOOK[team], s = T.sheet(50, 23);
    s.layer(function (p) { p.line(3, 11, 0, 17, '#5b3c30', 3); p.ell(4, 11, 3, 3, q.shine); });   // the tiller
    s.layer(function (p) {   // five long barrels in a bundle
      (f ? [[4, 0], [18, 0], [7.5, 1], [14.5, 1], [11, 2]] : [[6, 0], [16, 0], [4, 1], [18, 1], [11, 2]]).forEach(function (v) { var y = v[0], c = [q.deep, q.metal, q.shine][v[1]]; p.rect(17, y - 1.5, 27, 4, c); p.rect(17, y - 1.5, 27, 1, v[1] ? '#fff0b8' : q.metal); p.rect(43, y - 2, 4, 5, q.metal); p.rect(46, y - 1, 1, 3, DARK); });
    });
    s.layer(function (p) {   // the round breech, and three rings that hold it together
      p.ell(13, 11.5, 9, 9.6, q.metal); p.ell(11, 8.6, 5.6, 4.6, q.shine); p.ell(15, 16, 5, 3.6, q.deep); p.ell(10, 7, 1.8, 1.4, '#ffffff'); p.rect(20, 1, 4, 21, q.metal); p.rect(20, 1, 1, 21, q.shine); p.rect(35, 1, 4, 21, GOLD); p.rect(35, 1, 1, 21, '#fff6d0'); p.rect(38, 1, 1, 21, q.deep);
    });
    return s.c;
  }
  function ruin(team) {
    var q = LOOK[team], s = T.sheet(W, 24);
    s.layer(function (p) { p.ell(CX, 17, 13, 5, '#4b4652'); p.ell(CX, 15, 13, 5, q.stone); p.ell(CX - 2, 14, 8, 3, q.pale); });
    s.layer(function (p) { p.line(CX - 13, 14, CX + 5, 7, q.dark, 3); p.line(CX + 12, 15, CX - 3, 6, q.wood, 3); p.rect(CX - 1, 9, 5, 7, q.dark); p.rect(CX + 4, 12, 8, 4, q.wood); p.rect(CX + 4, 12, 8, 1, q.hi); p.ell(CX - 9, 18, 3, 2, q.pale); });
    return s.c;
  }

  // ------------------------------------------------------------------ where they stand
  function ship() {   // moored beside the jetty: her sails are down and rolled up. 116 x 96, and the water is at 88
    var s = T.sheet(116, 98), q = LOOK[0];
    s.layer(function (p) {   // two masts, their ropes, and the rolled sails
      p.line(40, 6, 40, 62, '#5b3c30', 3); p.line(78, 14, 78, 62, '#5b3c30', 3); p.rect(39, 6, 1, 54, '#9a6a44'); p.rect(77, 14, 1, 46, '#9a6a44');
      p.line(18, 26, 62, 18, '#6a4632', 2); p.line(60, 32, 98, 25, '#6a4632', 2);
      for (var i = 0; i < 8; i++) { p.ell(21 + i * 5.4, 28.5 - i, 3.6, 3.4, i % 2 ? '#2f8a86' : '#3fb5ac'); p.rect(19 + i * 5.4, 26 - i, 3, 1, '#a5f0e6'); }
      for (i = 0; i < 7; i++) { p.ell(63 + i * 5.2, 34.5 - i, 3.2, 3, i % 2 ? '#d9c79c' : '#f2e6c4'); p.rect(61 + i * 5.2, 32 - i, 3, 1, '#ffffff'); }
      p.ell(40, 5, 2.4, 2.4, q.shine); p.ell(78, 13, 2, 2, q.shine);
    });
    s.layer(function (p) { p.line(41, 9, 104, 56, '#c9b48e'); p.line(39, 9, 8, 56, '#c9b48e'); p.line(79, 17, 106, 54, '#c9b48e'); }, false);
    s.layer(function (p) {   // the hull
      p.poly([[1, 52], [12, 60], [98, 60], [114, 48], [112, 62], [101, 88], [16, 88], [6, 66]], '#6a4030'); p.poly([[3, 56], [12, 62], [98, 62], [113, 52], [111, 60], [99, 68], [12, 68], [5, 62]], '#8a5a3a');
      p.line(6, 62, 100, 70, '#4a2a20'); p.line(12, 77, 104, 77, '#4a2a20'); p.rect(12, 61, 88, 2, q.shine); p.poly([[1, 52], [12, 60], [12, 63], [2, 55]], q.metal); p.poly([[98, 60], [114, 48], [114, 52], [99, 63]], q.metal);
      [28, 50, 72].forEach(function (x) { p.rect(x, 69, 9, 7, '#2a1c22'); p.rect(x + 2, 71, 9, 3, q.metal); p.rect(x + 2, 71, 9, 1, q.shine); });   // the ship's guns
    });
    s.layer(function (p) { p.rect(10, 53, 92, 2, q.hi); for (var x = 12; x < 102; x += 9) p.rect(x, 55, 2, 6, q.wood); });   // the rail
    s.layer(function (p) { p.rect(16, 88, 86, 2, 'rgba(165,240,230,0.8)'); p.rect(6, 91, 40, 1, 'rgba(165,240,230,0.55)'); p.rect(60, 92, 46, 1, 'rgba(165,240,230,0.55)'); }, false);
    return s.c;
  }
  function lookout() {   // a great old tree with a bamboo floor in it. 92 x 128, its foot on 120
    var s = T.sheet(92, 128), q = LOOK[1], i;
    function crown(p, x, y, r, tone) { var C = [['#1d3a2c', '#28492f', '#355c38', '#5c8a4c'], ['#234232', '#2f5339', '#426a38', '#6f9a55']][tone]; p.ell(x, y, r, r * 0.8, C[0]); p.ell(x - 1, y - 2, r * 0.84, r * 0.64, C[1]); p.ell(x - 3, y - 4, r * 0.56, r * 0.4, C[2]); for (var k = 0; k < 14; k++) { var a = k * 2.4, z = (k * 5 % 9) / 9 * r * 0.8; p.rect(x + Math.cos(a) * z, y + Math.sin(a) * z * 0.72, 2, 1, k % 3 ? C[2] : C[3]); } }
    s.layer(function (p) { crown(p, 20, 30, 18, 0); crown(p, 72, 28, 18, 0); crown(p, 46, 18, 20, 1); });
    s.layer(function (p) {   // the trunk and its roots
      p.poly([[36, 36], [56, 36], [57, 96], [68, 119], [56, 116], [46, 121], [36, 116], [22, 120], [34, 98]], '#6a4a38'); p.poly([[38, 36], [43, 36], [42, 98], [34, 112], [30, 114], [37, 96]], '#8f6a4c'); p.line(51, 40, 52, 104, '#4a3228', 2); p.line(46, 60, 47, 90, '#4a3228');
      p.ell(47, 100, 4, 5, '#3a2620');
    });
    s.layer(function (p) {   // the ladder
      p.rect(29, 66, 2, 52, q.wood); p.rect(37, 66, 2, 52, q.wood); p.rect(29, 66, 1, 52, q.hi); for (i = 70; i < 116; i += 6) p.rect(29, i, 10, 2, q.hi);
    });
    s.layer(function (p) {   // the floor and its rail
      p.line(20, 80, 38, 68, q.dark, 3); p.line(72, 80, 56, 68, q.dark, 3); p.rect(12, 62, 70, 6, q.wood); p.rect(12, 62, 70, 1, q.hi); p.rect(12, 67, 70, 1, q.dark); for (i = 15; i < 82; i += 6) { p.ell(i, 65, 1.6, 1.8, q.hi); p.px(i, 65, q.dark); }
    });
    s.layer(function (p) { [[14, 60, 1], [79, 58, 1], [70, 70, 0]].forEach(function (v) { p.rect(v[0] - 2, v[1], 5, 7, q.low); p.rect(v[0] - 1, v[1] + 1, 3, 5, q.glow); p.px(v[0], v[1] + 2, '#ffffff'); }); });
    return s.c;
  }
  function rail() {   // in front of whoever stands on the lookout
    var s = T.sheet(74, 16), q = LOOK[1]; s.layer(function (p) { p.rect(2, 3, 70, 3, q.wood); p.rect(2, 3, 70, 1, q.hi); for (var i = 5; i < 72; i += 11) { p.rect(i, 3, 3, 11, q.wood); p.rect(i, 3, 1, 11, q.hi); } }); return s.c;
  }

  // ------------------------------------------------------------------ who they are. f: 0 and 1 breathe, 2 gives an order
  // They are painted like the people of the story (story-folk.js), who are painted like the heroes, at the same size
  // Panglima Jelutong: broad, sleeveless, a forest cloth, a cape of leaves, a headcloth with two feathers of a hornbill in it, a long blowpipe
  function chiefs() {
    if (chiefs.of) return chiefs.of;
    var gear = LC.StoryFolk.gear, P = LC.MobaArt.pen;
    gear.blowpipe = function (p, h, d) { P.seg(p, h, d, -14, 20, '#8a5a34', 2); P.seg(p, h, d, -14, 19, '#d9a566', 1, -0.6); P.seg(p, h, d, 14, 17, GOLD, 2); P.seg(p, h, d, -4, -2, '#c4532e', 2); P.dot(p, h, d, 20.5, 0, 2, '#ffd166'); };
    return chiefs.of = {
      panglima: { build: 'broad', skin: '#b0764e', hair: '#241a22', style: 'short', shirt: '#4f7a45', shirt2: '#365a34', bare: 1, bottom: '#7a4a2e', bottom2: '#54301f', samping: '#4f7a45', belt: '#ffb347', cape: '#6f9a4a', trim: '#b8e07a', hat: 'semutar', hatColor: '#c4532e', armlet: '#ffd166', beard: '#4a3038', gear: 'blowpipe', stand: 'pole',
        face: function (p, x, y) { [[-11, -11], [-7, -14]].forEach(function (u) { p.line(x - 3, y - 8, x + u[0], y + u[1], '#fff6dd', 2); p.rect(x + Math.round(u[0] * 0.75) - 1, y + Math.round(u[1] * 0.9), 2, 2, '#2b2834'); }); } },
      // Nakhoda Idris, as he is in Storm Reef (npc_jack12)
      nakhoda: { build: 'tall', skin: '#b97952', hair: '#39252a', style: 'loose', shirt: '#d2aa68', shirt2: '#b08a50', coat: '#28575a', bottom: '#4a3a34', bottom2: '#33272a', belt: '#973942', hat: 'bandana', hatColor: '#a04447', shoes: '#291d23', gear: 'cutlass', moustache: '#39252a' }
    };
  }
  function person(kind, f) { return LC.StoryFolk.picture(chiefs()[kind], f === 2 ? { n: [11, 0], r: [-6, 5], w: [0.97, -0.22], l: 2, hs: 2, m: 'fight' } : f ? { f: 1 } : {}); }
  function face(kind) { return LC.StoryFolk.face(chiefs()[kind]); }

  // ------------------------------------------------------------------ what flies and falls, and the icons
  function durian(p, x, y, r) { LC.Art.drawDurian(p, x, y, r + 1, r * 1.05); }
  function ketupat(p, x, y, r) {   // rice boiled in a little basket of young coconut leaves: a woven diamond with loose ends
    p.line(x, y - r, x - r * 0.75, y - r * 1.75, '#7f9c3a', 1); p.line(x, y - r, x + r * 0.8, y - r * 1.6, '#a9c455', 1); p.line(x, y + r, x - r * 0.6, y + r * 1.6, '#7f9c3a', 1); p.line(x, y + r, x + r * 0.5, y + r * 1.65, '#a9c455', 1);
    p.poly([[x, y - r], [x + r, y], [x, y + r], [x - r, y]], '#7f9c3a');
    var s = r / 3; for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) { var cx = x + (i - j) * s, cy = y - r + (i + j + 1) * s, q = s * 0.84; p.poly([[cx, cy - q], [cx + q, cy], [cx, cy + q], [cx - q, cy]], (i + j) % 2 ? '#b9cf62' : '#eceba0'); }
  }
  var PROPS = {
    ketupat: [20, 26, function (p) { ketupat(p, 10, 13, 7.5); }],
    pellet: [9, 9, function (p) { p.ell(4.5, 4.5, 3.2, 3.2, '#4a3a3e'); p.ell(4, 4, 1.8, 1.6, '#ffb45a'); p.px(3, 3, '#fff6d0'); }],
    ball: [11, 11, function (p) { p.ell(5.5, 5.5, 4, 4, '#4d4a5a'); p.ell(4.5, 4.5, 2, 1.8, '#9d99ad'); p.px(4, 4, '#ffffff'); }],
    shell: [17, 17, function (p) { p.ell(8.5, 8.5, 6.6, 6.6, '#3f3c4a'); p.ell(7, 6.6, 3.6, 3, '#77728a'); p.ell(6, 5.6, 1.5, 1.2, '#e6e2f2'); }],
    durian: [22, 24, function (p) { durian(p, 11, 13, 7); }],
    net: [28, 24, function (p) { for (var i = -2; i <= 2; i++) { p.line(14 + i * 4.6, 12 - Math.sqrt(144 - i * i * 21) * 0.8, 14 + i * 4.6, 12 + Math.sqrt(144 - i * i * 21) * 0.8, '#f4ecd0'); p.line(14 - Math.sqrt(144 - i * i * 18), 12 + i * 4, 14 + Math.sqrt(144 - i * i * 18), 12 + i * 4, '#d6cba6'); } for (i = 0; i < 8; i++) p.ell(14 + Math.cos(i * 0.785) * 12, 12 + Math.sin(i * 0.785) * 9.6, 1.7, 1.7, '#77727f'); }],
    groundwork: [44, 26, function (p) { p.ell(22, 14, 18, 9, '#5d5663'); p.ell(22, 13, 15, 7, '#8a7a5c'); p.ell(20, 12, 10, 4, '#a5916a'); for (var i = 0; i < 12; i++) { var a = i * 0.524; p.ell(22 + Math.cos(a) * 17, 13.5 + Math.sin(a) * 8, 2.8, 2.2, i % 2 ? '#8f8b99' : '#77727f'); } }]
  };
  var ICONS = {
    post_damak: function (p) { [5, 10, 15].forEach(function (y) { p.line(2, y + 3, 17, y - 2, '#c08a55', 2); p.line(2, y + 2, 17, y - 3, '#edc490'); p.poly([[16, y - 5], [21, y - 4], [17, y]], '#e6edf4'); }); p.rect(6, 3, 3, 16, GOLD); p.rect(12, 1, 3, 16, GOLD); },
    post_lela: function (p) { p.poly([[2, 6], [16, 3], [17, 10], [4, 14]], '#c08c34'); p.poly([[3, 7], [16, 4], [16, 6], [4, 10]], '#f2d078'); p.rect(15, 1, 4, 11, '#c08c34'); p.rect(15, 1, 4, 2, '#f2d078'); p.rect(18, 4, 2, 5, DARK); p.poly([[4, 14], [13, 12], [16, 20], [2, 20]], '#8a5a3a'); p.ell(6, 18, 2.8, 2.8, '#5b3c30'); p.ell(12, 18, 2.8, 2.8, '#5b3c30'); p.ell(6, 18, 1, 1, GOLD); p.ell(12, 18, 1, 1, GOLD); },
    post_jaring: function (p) { for (var i = 0; i < 5; i++) { p.line(3 + i * 4, 3, 3 + i * 4, 18, '#f4ecd0', 1); p.line(2, 3 + i * 4 - (i === 4 ? 1 : 0), 20, 3 + i * 4 - (i === 4 ? 1 : 0), '#d6cba6', 1); } [3, 9, 14, 19].forEach(function (x) { p.ell(x, 19, 1.7, 1.7, '#8d8a94'); }); p.rect(1, 1, 20, 2, '#c08a55'); },
    post_kentung: function (p) { p.rect(1, 1, 20, 3, '#c08a55'); p.rect(10, 3, 2, 3, '#efe0b4'); p.ell(11, 8, 6.5, 3.4, '#a5683a'); p.rect(5, 8, 13, 8, '#a5683a'); p.ell(11, 17, 6.5, 3.4, '#a5683a'); p.rect(6, 8, 3, 9, '#dc9f62'); p.rect(10, 8, 3, 9, DARK); p.line(1, 9, 3, 11, GOLD); p.line(1, 16, 3, 14, GOLD); p.line(20, 11, 21, 9, GOLD); p.line(20, 14, 21, 16, GOLD); },
    post_pancur: function (p) { p.ell(11, 8, 7, 6, '#b8653e'); p.ell(9, 7, 3.6, 3.4, '#e39a66'); p.rect(6, 1, 11, 2, '#f0c090'); p.ell(11, 1.5, 4.4, 1.2, '#a5f0ff'); p.rect(3, 6, 3, 12, '#6fd0f0'); p.rect(4, 6, 1, 12, '#d8fbff'); p.rect(17, 6, 3, 12, '#6fd0f0'); p.rect(18, 6, 1, 12, '#d8fbff'); p.ell(11, 18.5, 10, 2.8, '#2f86b8'); p.ell(10, 18, 7, 1.4, '#6fd0f0'); p.rect(9.5, 11, 4, 9, '#ffffff'); p.rect(7, 13.5, 9, 4, '#ffffff'); p.rect(10.5, 12, 2, 7, '#4fae5a'); p.rect(8, 14.5, 7, 2, '#4fae5a'); },
    fix: function (p) { p.line(6, 19, 13, 9, '#8a5a3a', 3); p.line(6, 18, 12, 9, '#c08a55'); p.poly([[7, 4], [16, 2], [20, 8], [16, 11], [12, 8], [9, 9]], '#aab6c6'); p.poly([[8, 4], [16, 3], [18, 6], [10, 7]], '#e6edf4'); p.rect(15, 14, 2, 7, '#8fe388'); p.rect(12, 16, 7, 2, '#8fe388'); },
    strike0: function (p) { p.ell(14, 13, 5.6, 5.6, '#4d4a5a'); p.ell(12.6, 11.4, 2.6, 2.2, '#a5a1b5'); p.poly([[9, 9], [1, 1], [6, 11]], '#ff9a3c'); p.poly([[11, 8], [6, 1], [9, 10]], '#ffd166'); p.line(2, 20, 6, 18, '#ffd166'); p.line(20, 20, 17, 19, '#ffd166'); },
    strike1: function (p) { durian(p, 12, 13, 5.4); p.line(3, 2, 6, 7, '#ffffff'); p.line(8, 0, 9, 5, '#ffffff'); p.line(18, 1, 16, 6, '#ffffff'); },
    send_spear: function (p) { [[7, 0], [15, 2]].forEach(function (q) { p.line(q[0], 21, q[0], 3 + q[1], '#c08a55', 2); p.poly([[q[0] - 2, 5 + q[1]], [q[0] + 1, q[1]], [q[0] + 4, 5 + q[1]]], '#e6edf4'); }); p.ell(11, 14, 5, 5, '#e0a274'); p.rect(6, 10, 11, 3, '#c33a32'); p.rect(9, 14, 1, 2, DARK); p.rect(13, 14, 1, 2, DARK); },
    send_tank: function (p) { p.ell(11, 5, 3.6, 3.6, '#c98455'); p.rect(7, 2, 8, 2, '#c33a32'); p.poly([[3, 9], [19, 9], [16, 20], [6, 20]], '#c98455'); p.ell(4, 11, 3.4, 3.4, '#e0a274'); p.ell(18, 11, 3.4, 3.4, '#c98455'); p.rect(10, 10, 1, 8, '#8f5636'); p.rect(7, 13, 8, 1, '#8f5636'); p.rect(6, 18, 10, 3, '#efe0b4'); },
    send: function (p) { [[3, 0], [10, 1]].forEach(function (q) { p.poly([[q[0], 4], [q[0] + 4, 4], [q[0] + 10, 11], [q[0] + 4, 18], [q[0], 18], [q[0] + 5, 11]], q[1] ? '#8fe388' : '#d9ffc4'); }); },
    bekal: function (p) { p.poly([[4, 9], [18, 9], [20, 18], [16, 21], [6, 21], [2, 18]], '#b98757'); p.poly([[5, 10], [10, 10], [8, 20], [4, 18]], '#e0b46c'); p.rect(6, 6, 10, 3, '#efe0b4'); p.poly([[7, 6], [5, 1], [11, 4], [17, 1], [15, 6]], '#c98f4e'); p.ell(12, 15, 3.4, 3.4, GOLD); p.ell(12, 15, 1.4, 1.4, '#8a5c3e'); },
    raise: function (p) { p.poly([[11, 1], [20, 11], [15, 11], [15, 20], [7, 20], [7, 11], [2, 11]], GOLD); p.poly([[11, 3], [16, 9], [9, 9]], '#fff2c8'); },
    sell: function (p) { p.ell(9, 8, 6.6, 6.6, '#c9963f'); p.ell(8.4, 7.4, 4.8, 4.8, GOLD); p.rect(8, 4, 2, 7, '#8a5c3e'); p.poly([[10, 15], [15, 10], [15, 13], [21, 13], [21, 17], [15, 17], [15, 20]], '#ff8a72'); },
    feed: function (p) { ketupat(p, 9, 11, 6.6); p.rect(15, 13, 2, 8, '#8fe388'); p.rect(12, 16, 8, 2, '#8fe388'); p.rect(15, 13, 2, 1, '#e6ffd9'); },
    rush0: function (p) {   // a sea spirit, and one of the dead of the forest, in a hurry
      [[1, 6, 6], [0, 11, 5], [2, 16, 5]].forEach(function (q) { p.rect(q[0], q[1], q[2], 2, '#8ffcff'); });
      p.poly([[8, 21], [8, 8], [11, 3], [16, 2], [20, 6], [21, 13], [18, 21], [15, 18], [12, 21]], '#2c6f8c'); p.poly([[9, 20], [10, 9], [13, 5], [17, 5], [19, 9], [18, 18]], '#4aa7bd'); p.ell(15, 9.5, 4, 4.4, '#d8f6ff'); p.rect(13, 9, 2, 2, '#1f3f52'); p.rect(17, 9, 2, 2, '#1f3f52'); p.rect(15, 12, 2, 2, '#1f3f52'); p.rect(12, 5, 7, 1, '#ffd694');
    },
    rush1: function (p) {
      [[0, 5, 6], [1, 10, 5], [0, 15, 6]].forEach(function (q) { p.rect(q[0], q[1], q[2], 2, '#b6f07a'); });
      p.ell(14, 8.5, 6, 6, '#7f9f5a'); p.ell(13, 7.5, 4.2, 4, '#a5c778'); p.poly([[8, 6], [10, 2], [16, 1], [20, 5], [16, 4], [12, 5]], '#3a3128'); p.rect(11, 8, 3, 3, '#fff2a8'); p.rect(16, 8, 3, 3, '#fff2a8'); p.px(12, 9, '#3a2620'); p.px(17, 9, '#3a2620'); p.rect(12, 12, 6, 1, '#3a2620');
      p.poly([[9, 21], [10, 14], [18, 14], [20, 21]], '#614430'); p.line(17, 16, 21, 13, '#a5c778', 2);
    },
    better_kukuh: function (p) { p.poly([[3, 3], [11, 1], [19, 3], [19, 12], [11, 21], [3, 12]], '#6aa85a'); p.poly([[11, 3], [17, 5], [17, 11], [11, 18]], '#a8e08a'); p.rect(9, 6, 4, 10, '#ffffff'); p.rect(6, 9, 10, 4, '#ffffff'); },
    better_garang: function (p) { p.poly([[11, 1], [15, 7], [20, 9], [16, 13], [17, 20], [11, 16], [5, 20], [6, 13], [2, 9], [7, 7]], '#e0603a'); p.poly([[11, 5], [13, 9], [16, 10], [13, 12], [13, 16], [11, 14], [8, 16], [9, 12], [6, 10], [9, 9]], '#ffd166'); },
    better_jauh: function (p) { p.ell(11, 11, 10, 7, '#e6edf4'); p.ell(11, 11, 7.4, 5, '#5f86c4'); p.ell(11, 11, 4, 4, '#26344f'); p.ell(9.6, 9.6, 1.4, 1.4, '#ffffff'); p.line(1, 3, 4, 5, GOLD); p.line(21, 3, 18, 5, GOLD); p.line(11, 0, 11, 2, GOLD); }
  };
  LC.MobaArt.add({ poses: {}, draw: null, portrait: null, props: PROPS, icons: ICONS, height: {}, count: 77, paint: function* (add) {
    for (var team = 0; team < 2; team++) {
      for (var kind of LC.MobaData.command.kindOrder) {
        for (var n = 1; n <= 3; n++) { add('post' + team + '_' + kind + n, post(team, kind, n), G); if (kind === 'jaring' || kind === 'pancur') add('post' + team + '_' + kind + n + 'e', post(team, kind, n, true), G); else add('gun' + team + '_' + kind + n, gun(team, kind, n)); yield; }
      }
      add('postruin' + team, ruin(team), 16); add('bastion' + team, bastion(team), RG); add('rentaka' + team + '_0', rentaka(team, 0)); add('rentaka' + team + '_1', rentaka(team, 1)); yield;
    }
    add('ship', ship(), 88); add('lookout', lookout(), 118); add('lookrail', rail(), 14); yield;
    ['nakhoda', 'panglima'].forEach(function (k) { for (var f = 0, c; f < 3; f++) { c = person(k, f); add(k + f, c, c.height); } add(k + '_face', face(k)); });
  } });
  LC.MobaArt.postTop = function (level) { return G - top(level); };   // from its foot to its floor
  LC.MobaArt.bastionTop = RG - RT + 8;                               // from the foot of the Rentaka to the middle of its gun
})(window.LC);
