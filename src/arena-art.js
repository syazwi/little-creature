/* Arena spectators, the raptor, and artwork for the old expedition rewards. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var spectators = [
    { skin: '#c48762', top: '#548c73', trim: '#87bd8b', head: '#332a34', hat: 'songkok' },
    { skin: '#e7ae79', top: '#a3585d', trim: '#d17d71', head: '#e9b66b', hat: 'shawl' },
    { skin: '#a96850', top: '#ba824e', trim: '#edbb71', head: '#6f3f6c', hat: 'tanjak' },
    { skin: '#d49c72', top: '#616f9f', trim: '#9eabd1', head: '#2f242e', hat: 'hair' },
    { skin: '#aa7459', top: '#985f9b', trim: '#d798b2', head: '#e4d0b1', hat: 'shawl' },
    { skin: '#e2a877', top: '#648b43', trim: '#a7bc66', head: '#d5a56c', hat: 'straw' },
    { skin: '#bc805a', top: '#9c584b', trim: '#d88a6b', head: '#488677', hat: 'tanjak' }
  ];
  LC.Art.arenaSpectators = spectators.length;
  LC.Art.arenaStatue = function (scene, frame) {
    var key = 'arena_statue_' + frame.texture.key + '_' + frame.name;
    if (scene.textures.exists(key)) return key;
    var w = frame.cutWidth, h = frame.cutHeight;
    LC.Art.make(scene, key, w, h, function (p, ctx) {
      ctx.drawImage(frame.source.image, frame.cutX, frame.cutY, w, h, 0, 0, w, h);
      var image = ctx.getImageData(0, 0, w, h), pixels = image.data;
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var i = (y * w + x) * 4;
        if (!pixels[i + 3]) continue;
        var light = pixels[i] * 0.22 + pixels[i + 1] * 0.67 + pixels[i + 2] * 0.11;
        var stone = 30 + Math.round(light / 32) * 23 + ((x * 7 + y * 3) % 13 < 2 ? 18 : 0);
        if (y > h * 0.28 && y < h * 0.8 && x === Math.round(w * 0.46 + Math.abs(y - h * 0.54) * 0.42)) stone *= 0.62;
        pixels[i] = stone; pixels[i + 1] = stone + 11; pixels[i + 2] = stone + 19;
      }
      ctx.putImageData(image, 0, 0);
    });
    return key;
  };

  function spectator(p, look, pose) {
    var skin = look.skin, top = look.top, edge = look.trim, cap = look.head, cheer = pose >= 2;
    p.rect(5, 13, 6, 3, '#45343e');
    p.rect(4, 9, 8, 5, top); p.rect(5, 9, 6, 1, edge);
    p.rect(7, 8, 2, 3, skin); p.px(8, 12, edge);
    if (pose === 0) {
      p.line(4, 10, 3, 13, top, 2); p.line(11, 10, 12, 13, top, 2);
      p.px(4, 13, skin); p.px(11, 13, skin);
    } else if (pose === 1) {
      p.line(4, 10, 5, 12, edge, 2); p.line(11, 10, 10, 12, edge, 2);
      p.rect(6, 10, 4, 2, skin);
    } else {
      p.line(4, 10, 2, 6, top, 2); p.rect(1, 4, 2, 2, skin);
      p.line(11, 10, 13, pose === 2 ? 6 : 11, top, 2);
      p.rect(13, pose === 2 ? 4 : 10, 2, 2, skin);
    }
    if (look.hat === 'shawl') {
      p.ell(8, 6, 4, 4, cap); p.poly([[5, 7], [11, 7], [12, 11], [8, 13], [4, 10]], cap);
    } else p.rect(5, 3, 6, 5, cap);
    p.rect(5, 5, 6, 4, skin); p.rect(6, 8, 4, 2, skin);
    p.px(6, 6, '#342331'); p.px(9, 6, '#342331');
    if (cheer) p.rect(7, 8, 2, 1, '#6b373b');
    if (look.hat === 'songkok') {
      p.rect(4, 3, 8, 2, cap); p.line(5, 3, 10, 3, '#5b4650');
    } else if (look.hat === 'tanjak') {
      p.poly([[4, 5], [5, 2], [8, 4], [11, 1], [12, 5]], cap); p.line(5, 4, 10, 4, edge);
    } else if (look.hat === 'straw') {
      p.rect(3, 4, 10, 1, cap); p.rect(5, 2, 6, 2, '#ecc385');
    } else if (look.hat === 'hair') {
      p.line(5, 4, 10, 3, cap, 2);
    }
  }

  var generate = LC.Art.generate;
  LC.Art.generate = function (scene) {
    generate.apply(this, arguments);
    var make = LC.Art.make, ink = '#30282d';
    function art(k, w, h, draw) { make(scene, k, w, h, draw); }
    spectators.forEach(function (look, i) {
      [0, 1, 2, 3].forEach(function (pose) {
        make(scene, 'arena_villager_' + i + '_' + pose, 16, 17, function (p) { spectator(p, look, pose); }, '#422e37');
      });
    });
    [0, 1, 2, 3].forEach(function (frame) {
      var stride = [0, 4, -4, 2][frame], bite = frame === 3, h = bite ? 1 : 0;
      make(scene, 'wild_raptor_' + frame, 42, 34, function (p) {
        var dark = '#263e3d', body = '#4e7958', belly = '#a1a86b', light = '#80a674';
        p.poly([[20, 20], [13, 15], [8, 11 + h], [1, 13 + h], [6, 15 + h], [13, 22], [19, 25]], dark);
        p.line(2, 13 + h, 11, 16, '#668f6a'); p.line(11, 16, 17, 20, '#537e64', 2);
        p.line(20, 23, 16 - stride, 28, '#354c41', 4); p.line(16 - stride, 28, 19 - stride, 30, '#435448', 3);
        p.line(19 - stride, 30, 22 - stride, 30, '#b4a17d');
        p.ell(20, 21, 10, 6, body); p.ell(23, 23, 7.5, 4, belly);
        p.poly([[20, 22], [22, 13 - h], [27, 7], [33, 7], [37, 10 - h], [40, 13 - h], [38, 17], [32, 17], [29, 23]], body);
        p.poly([[25, 16], [27, 11], [31, 9], [35, 9], [38, 12], [34, 14], [29, 15], [28, 20]], light);
        p.poly([[20, 15], [21, 8], [24, 5], [25, 2], [28, 5], [32, 4], [34, 7], [27, 8], [24, 13]], '#ae634b');
        p.line(24, 7, 30, 6, '#e19552'); p.px(26, 4, '#eebc70');
        p.poly([[31, 15], [39, 14], [40, 16 + h * 2], [36, 18 + h * 2], [31, 18]], '#567154');
        p.line(33, 15, 39, 14 + h, '#292839');
        if (bite) { p.line(33, 16, 39, 16, '#443039'); p.px(35, 15, '#fff0c7'); p.px(38, 15, '#fff0c7'); p.px(37, 18, '#dacaa3'); }
        p.rect(30, 10, 3, 2, '#2b3e42'); p.px(31, 10, '#ffc866'); p.px(33, 12, '#b9c982'); p.px(38, 12 - h, '#263b38');
        p.line(24, 23, 25 + stride, 27, body, 4); p.line(25 + stride, 27, 23 + stride, 31, '#769574', 3);
        p.line(23 + stride, 31, 28 + stride, 31, '#d1ba89', 2); p.px(29 + stride, 30, '#f0dcad');
        p.line(28, 19, 31, 22, '#385a4c', 2); p.line(31, 22, 34, 21, '#d6c58d');
        [[13, 16], [16, 18], [20, 18], [23, 15]].forEach(function (q) {
          p.line(q[0], q[1], q[0] + 2, q[1] + 3, dark); p.px(q[0] + 1, q[1], light);
        });
      }, '#233239');
    });
    if (!scene.anims.exists('wild_raptor_walk')) scene.anims.create({ key: 'wild_raptor_walk',
      frames: [0, 1, 0, 2].map(function (frame) { return { key: 'wild_raptor_' + frame }; }), frameRate: 7, repeat: -1 });
    art('i_kompas', 16, 16, function (p) {
      p.disc(8, 8, 7, '#433047'); p.disc(8, 8, 6, '#e1b566'); p.disc(8, 8, 4.7, '#293f46');
      p.line(6, 11, 10, 5, '#fff2bd'); p.px(9, 6, '#e76a69'); p.px(8, 8, '#fff7da');
    });
    var gems = {
      akar_tualang_purba: ['#84472d', '#deb177'], sisik_naga: ['#37757f', '#93edd3'], batu_bulan: ['#635983', '#dad2fa'],
      mutiara_hitam: ['#2f2749', '#aa92da'], cermin_purba: ['#65526d', '#ffd9e8'], benih_bintang: ['#806231', '#ffe26b'],
      seed_bunga_pelita: ['#70547e', '#e3a5f6'], buah_bintang: ['#b08034', '#ffdc87']
    };
    Object.keys(gems).forEach(function (id) {
      art('i_' + id, 16, 16, function (p) {
        var a = gems[id];
        p.ell(8, 9, 5.1, 5.5, '#34262b'); p.ell(8, 8, 4, 4.8, a[0]);
        p.line(5, 7, 8, 4, a[1]); p.px(9, 5, '#fff5c9'); p.line(8, 11, 11, 8, a[1]);
      });
    });
    art('i_pelita_hutan', 16, 16, function (p) {
      p.rect(6, 2, 4, 2, '#956e40'); p.rect(4, 5, 8, 9, '#695139');
      p.rect(6, 6, 4, 6, '#ffdb89'); p.px(8, 9, '#fff3d1');
    });
    function flower(p) {
      p.line(8, 14, 8, 4, '#4a8a48'); p.line(7, 11, 4, 8, '#72a651'); p.line(8, 10, 11, 7, '#72a651');
      p.disc(8, 5, 4, '#9c64ad'); p.disc(8, 5, 2, '#ffe49b'); p.px(8, 4, '#fff9d1');
    }
    art('i_bunga_pelita', 16, 16, flower);
    [2, 3].forEach(function (i) {
      art('crop_bunga_pelita_' + i, 16, 16, flower);
      art('crop_pokok_bintang_' + i, 16, 16, function (p) {
        p.rect(7, 8, 2, 7, '#88603d'); p.ell(8, 7, 6, 5, '#3b6050'); p.ell(7, 5, 4, 3, '#629060');
        if (i === 3) [[4, 6], [9, 5], [11, 9]].forEach(function (q) { p.disc(q[0], q[1], 1.7, '#ffdf83'); });
      });
    });
  };
})(window.LC);
