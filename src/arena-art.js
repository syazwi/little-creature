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
    [0, 1, 2].forEach(function (frame) {
      var step = [0, 2, -2][frame];
      make(scene, 'wild_raptor_' + frame, 34, 28, function (p) {
        p.line(15, 17, 8, 14 - step, '#4c634a', 4); p.line(8, 14 - step, 2, 17 - step, '#587754', 2);
        p.line(17, 19, 15 - step, 24, '#4d6055', 3); p.line(15 - step, 24, 19 - step, 25, '#716d5d', 2);
        p.ell(16, 16, 8, 5, '#628653');
        p.poly([[19, 17], [19, 11], [23, 5], [28, 5], [32, 9], [31, 14], [25, 14], [23, 19]], '#7b995a');
        p.poly([[17, 15], [20, 5], [23, 2], [26, 4], [22, 8], [21, 13]], '#a65951');
        p.line(20, 20, 20 + step, 24, '#668357', 3); p.line(20 + step, 24, 24 + step, 25, '#b08a65', 2);
        p.line(22, 16, 27, 19, '#58764f', 2); p.line(28, 12, 31, 11, ink); p.px(27, 8, '#ffcf80'); p.px(28, 8, ink);
        p.line(14, 13, 17, 15, '#395d50', 2); p.line(18, 12, 20, 14, '#395d50');
      }, ink);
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
