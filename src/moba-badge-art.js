/* Lima Pendekar: the pictures of the MVP badges (rules and counting: moba-badges.js). A medal for the rank, richer each time:
 * a flower with eight petals and a star, then pearls, then two sprigs of padi, then a ruby and a crown, then a diamond. And one small
 * coin for each special badge. Each is a small canvas painted when somebody first needs it, so the same picture serves the
 * game's screens (tex) and the pages over them (img). */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var W = 38, H = 42, CX = 19, CY = 18, COIN = 30, made = {};
  // [darkest, dark, middle, light, shine], the ribbon's [dark, light], and what the medal has
  var RANKS = [
    { c: ['#3a3444', '#4d4658', '#635b6e', '#7a7285', '#8d8597'], r: ['#3a3444', '#4d4658'] },                                        // not yet: grey
    { c: ['#6b3420', '#93502c', '#c27a42', '#e3a868', '#ffd9a4'], r: ['#8e2f34', '#c94f4a'] },                                        // Bronze
    { c: ['#4c5a72', '#76879f', '#a9b9cb', '#d5e1ec', '#ffffff'], r: ['#2f5f8c', '#4f93c4'], pearls: 1 },                              // Silver
    { c: ['#8a5416', '#bf7f22', '#eeb23a', '#ffd86a', '#fff6c8'], r: ['#1f6f62', '#3fae93'], pearls: 1, padi: 1 },                     // Gold
    { c: ['#8a5416', '#c98a26', '#f4bd48', '#ffe07a', '#fff8d4'], r: ['#7c1734', '#cf3352'], padi: 1, crown: 1, gem: ['#7a0f2c', '#c81f46', '#f0506a', '#ffb4bc'] },   // Ruby
    { c: ['#3a6f9e', '#5aa6cf', '#8fdcf0', '#c9f6ff', '#ffffff'], r: ['#5b2f9a', '#9a5fe0'], padi: 1, crown: 1, spark: 1, gem: ['#3f86c0', '#7fd0f2', '#c8f4ff', '#ffffff'] }   // Diamond
  ];
  function star(p, x, y, r, c, turn) { for (var pts = [], i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5 + (turn || 0), q = i % 2 ? r * 0.46 : r; pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } p.poly(pts, c); }
  function petals(p, r, size, c) { for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4 + Math.PI / 8; p.ell(CX + Math.cos(a) * r, CY + Math.sin(a) * r, size, size, c); } }

  function medal(rank) {
    var s = LC.MobaArt.tools.sheet(W, H), q = RANKS[rank], c = q.c;
    if (q.padi) s.layer(function (p) {   // two sprigs of padi, heavy with rice
      [-1, 1].forEach(function (d) {
        for (var i = 0; i < 7; i++) { var a = 1.15 - i * 0.36, x = CX + d * Math.cos(a) * 16.2, y = CY + 1 + Math.sin(a) * 15; p.ell(x, y, 2.1, 2.1, i % 2 ? '#e9b13a' : '#ffd977'); p.px(x - d, y - 1, '#fff6d0'); }
        p.line(CX + d * 9, CY + 15, CX + d * 14, CY + 11, '#6f9a45', 2);
      });
    });
    s.layer(function (p) {   // the ribbon: two tails, with a notch cut out, and a line of light
      p.poly([[10, 24], [18, 26], [14, 41], [11, 38], [6, 39]], q.r[0]); p.poly([[28, 24], [20, 26], [24, 41], [27, 38], [32, 39]], q.r[0]);
      p.poly([[12, 25], [16, 26], [12, 38], [9, 37]], q.r[1]); p.poly([[26, 25], [22, 26], [26, 38], [29, 37]], q.r[1]);
    });
    s.layer(function (p) { petals(p, 9.4, 4.3, c[1]); p.ell(CX, CY, 11, 11, c[1]); });
    s.layer(function (p) {
      petals(p, 9.2, 3, c[2]); p.ell(CX, CY, 10, 10, c[2]);
      for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4 + Math.PI / 8; p.px(CX + Math.cos(a) * 10.2 - 1, CY + Math.sin(a) * 10.2 - 1, i > 3 ? c[4] : c[3]); }
      p.ell(CX, CY, 8.2, 8.2, c[3]); p.ell(CX, CY, 7.2, 7.2, c[0]); p.ell(CX, CY + 0.7, 6.3, 6, c[1]);
    }, false);
    if (q.pearls) s.layer(function (p) { for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6; p.px(CX + Math.cos(a) * 7.7 - 0.5, CY + Math.sin(a) * 7.7 - 0.5, c[4]); } }, false);
    if (q.gem) s.layer(function (p) {
      var g = q.gem; p.poly([[CX - 4, CY - 5], [CX + 4, CY - 5], [CX + 7, CY - 1], [CX, CY + 7], [CX - 7, CY - 1]], g[1]);
      p.poly([[CX - 4, CY - 5], [CX, CY - 5], [CX - 3, CY - 1], [CX - 7, CY - 1]], g[2]); p.poly([[CX - 3, CY - 1], [CX + 3, CY - 1], [CX, CY + 7]], g[2]); p.poly([[CX + 3, CY - 1], [CX + 7, CY - 1], [CX, CY + 7]], g[0]);
      p.poly([[CX - 1, CY - 5], [CX + 2, CY - 5], [CX + 2, CY - 1], [CX - 2, CY - 1]], g[3]); p.px(CX - 4, CY - 3, '#ffffff'); p.px(CX - 3, CY - 4, '#ffffff');
    });
    else s.layer(function (p) { star(p, CX + 0.2, CY + 0.6, 7, rank ? c[3] : c[2]); star(p, CX, CY, 5, rank ? c[4] : c[3]); }, c[0]);
    if (q.crown) s.layer(function (p) {   // a crown with three points
      p.poly([[CX - 7, 8], [CX - 8, 1], [CX - 4, 4], [CX, 0], [CX + 4, 4], [CX + 8, 1], [CX + 7, 8]], '#f4bd48'); p.rect(CX - 7, 6, 14, 2, '#c98a26'); p.line(CX - 6, 5, CX + 5, 5, '#fff0ac');
      p.px(CX - 1, 6, q.gem[2]); p.px(CX, 6, q.gem[2]); p.px(CX - 5, 6, '#fff0ac'); p.px(CX + 4, 6, '#fff0ac');
    });
    if (q.spark) s.layer(function (p) { [[4, 6, 2], [33, 9, 2], [35, 27, 1], [3, 28, 1]].forEach(function (k) { p.line(k[0] - k[2], k[1], k[0] + k[2], k[1], '#ffffff'); p.line(k[0], k[1] - k[2], k[0], k[1] + k[2], '#ffffff'); }); }, false);
    return s.c;
  }

  // ------------------------------------------------------------------ the special ones: [dark, middle, light] of the coin, and what is on it
  var M = COIN / 2, COINS = {
    friends: [['#14595a', '#2b9a94', '#7ce6d6'], function (p) {   // two of you, side by side
      [[10, '#ffd694', '#e2714f'], [19, '#c98455', '#f4bd48']].forEach(function (q) { p.ell(q[0] + 0.5, 11, 3, 3.2, q[1]); p.poly([[q[0] - 4, 22], [q[0] - 3, 16], [q[0], 14.5], [q[0] + 1, 14.5], [q[0] + 4, 16], [q[0] + 5, 22]], q[2]); p.rect(q[0] - 2, 8, 6, 2, '#33222a'); });
    }],
    hard: [['#6b1526', '#b52c3a', '#ff8a72'], function (p) {   // two keris crossed
      [-1, 1].forEach(function (d) { p.line(M - d * 7, 7, M + d * 5, 19, '#8d9aac', 3); p.line(M - d * 7, 7, M + d * 4, 18, '#ffffff', 1); p.line(M + d * 2, 21, M + d * 7, 16, '#ffd166', 2); p.line(M + d * 5, 19, M + d * 8, 22, '#8a5f3f', 3); });
    }],
    safe: [['#1c3f7a', '#3a77c8', '#9cd0ff'], function (p) {   // a shield without a scratch
      p.poly([[8, 8], [15, 5.5], [22, 8], [22, 15], [15, 24], [8, 15]], '#d5e1ec'); p.poly([[10, 9.5], [15, 7.5], [20, 9.5], [20, 14.5], [15, 21], [10, 14.5]], '#4f93d8'); p.line(12, 14, 14, 16, '#ffffff', 2); p.line(14, 16, 18, 11, '#ffffff', 2);
    }],
    run: [['#43246e', '#7a48b8', '#d0a6ff'], function (p) { [[8.5, 18, '#ffd166'], [21.5, 18, '#ffd166'], [15, 10, '#fff0ac']].forEach(function (q) { star(p, q[0], q[1], 5, q[2]); }); }],   // three stars
    eight: [['#1f5a2c', '#3f9a4c', '#a8e88a'], function (p) {   // eight petals, a colour for each hero
      ['#e8456a', '#f58a3c', '#ffd24a', '#c8f07a', '#6fe0a2', '#4fd0e0', '#7a9cff', '#c98aff'].forEach(function (c, i) { var a = i * Math.PI / 4 - Math.PI / 2; p.ell(M + Math.cos(a) * 6.4, M + Math.sin(a) * 6.4, 2.7, 2.7, c); }); p.ell(M, M, 3.2, 3.2, '#fff6d6');
    }],
    sweep: [['#8a5416', '#d99a2e', '#ffe58a'], function (p) {   // the broom of Sapu Gelanggang
      p.line(21, 5, 13, 15, '#6a4632', 3); p.line(21, 5, 13, 15, '#a8743c', 1); p.poly([[11, 13], [16, 17], [13, 24], [5, 21]], '#fff0ac'); p.line(11, 14, 15, 17, '#c33a32', 2); p.line(12, 18, 9, 22, '#c98a26'); p.line(14, 19, 12, 23, '#c98a26'); p.line(10, 16, 7, 20, '#c98a26');
      [[19, 21], [22, 18], [23, 23]].forEach(function (q) { p.rect(q[0], q[1], 2, 2, '#ffffff'); });
    }]
  };
  function coin(id, dull) {
    var s = LC.MobaArt.tools.sheet(COIN, COIN), q = COINS[id], c = q[0];
    s.layer(function (p) { p.ell(M, M, 13.5, 13.5, c[0]); });
    s.layer(function (p) { p.ell(M, M, 13, 13, c[2]); p.ell(M, M + 0.6, 12.4, 12.2, c[1]); p.ell(M, M, 11, 11, c[0]); }, false);
    s.layer(function (p) { q[1](p); });
    if (dull) {   // not earned yet: the same, without its colour
      var x = s.ctx, d = x.getImageData(0, 0, COIN, COIN), i, v;
      for (i = 0; i < d.data.length; i += 4) { v = (d.data[i] * 0.3 + d.data[i + 1] * 0.59 + d.data[i + 2] * 0.11) * 0.34 + 34; d.data[i] = v * 1.02; d.data[i + 1] = v * 0.92; d.data[i + 2] = v * 1.14; }
      x.putImageData(d, 0, 0);
    }
    return s.c;
  }

  // ------------------------------------------------------------------ id: 'rank0' to 'rank5', or the name of a special badge. A '-' behind it: not earned yet
  function pic(id) { return made[id] || (made[id] = id.indexOf('rank') === 0 ? medal(+id.slice(4)) : coin(id.replace('-', ''), id.slice(-1) === '-')); }
  LC.MobaBadgeArt = {
    pic: pic,
    tex: function (scene, id) { var k = 'mvp_' + id; if (!scene.textures.exists(k)) scene.textures.addCanvas(k, pic(id)); return k; },   // for a screen of the game
    img: function (id, zoom) {   // for a page over it
      var from = pic(id), c = document.createElement('canvas'); c.width = from.width; c.height = from.height; c.getContext('2d').drawImage(from, 0, 0);
      c.className = 'mvp-pic'; c.style.width = from.width * zoom + 'px'; c.style.height = from.height * zoom + 'px'; return c;
    }
  };
})(window.LC);
