/* Lima Pendekar: the pictures of Phase 2B, added to the atlas in moba-art.js. One 22 x 22 icon for each item (it_),
 * battle spell (sp_) and ping (ping_), and the shop's basket. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var GOLD = '#e9c46a', WOOD = '#8a5f3f', WOOD2 = '#c98f4e', DARK = '#4a3430';
  function wave(p, x0, y0, w, amp, c, thick) { for (var i = 0; i <= w; i++) p.rect(x0 + i, y0 + Math.round(Math.sin(i / w * Math.PI * 2) * amp), 1, thick, c); }
  var ICONS = {
    it_selendang: function (p) {   // a shawl on the wind
      wave(p, 2, 5, 17, 2, '#5fc4ba', 5); wave(p, 2, 5, 17, 2, '#a5f0e6', 2); wave(p, 4, 13, 15, 2, '#3f978f', 5); wave(p, 4, 13, 15, 2, '#79e6da', 2);
      [3, 6, 9].forEach(function (x) { p.rect(x + 9, 19, 1, 2, GOLD); }); p.line(1, 11, 5, 11, '#ffffff'); p.line(1, 20, 6, 20, '#ffffff');
    },
    it_terompah: function (p) {   // a pair of wooden clogs, a peg between the toes
      [[2, 3, 0], [11, 6, 1]].forEach(function (q) {
        var x = q[0], y = q[1]; p.poly([[x + 1, y + 2], [x + 4, y], [x + 8, y + 2], [x + 8, y + 9], [x + 7, y + 14], [x + 2, y + 14], [x + 1, y + 9]], WOOD); p.poly([[x + 2, y + 2], [x + 4, y + 1], [x + 7, y + 3], [x + 7, y + 9], [x + 6, y + 13], [x + 3, y + 13], [x + 2, y + 9]], WOOD2);
        p.rect(x + 3, y + 3, 2, 6, '#f0c37a'); p.ell(x + 4.5, y + 4, 1.6, 1.6, q[2] ? '#c33a32' : '#c33a32'); p.px(x + 4, y + 3, '#ffc0b0'); p.rect(x + 2, y + 14, 5, 2, DARK);
      });
      p.line(0, 19, 4, 19, '#ffffff'); p.line(1, 21, 8, 21, '#ffd694');
    },
    it_jamu: function (p) {   // a coconut-shell bowl of jamu, warm, with a leaf
      p.line(7, 0, 6, 3, '#ffffff'); p.line(6, 3, 8, 6, '#ffffff'); p.line(14, 1, 13, 4, '#ffffff'); p.line(13, 4, 15, 6, '#ffffff');
      p.ell(11, 10, 9.5, 3.4, '#4a3430'); p.poly([[2, 10], [20, 10], [17, 17], [13, 20], [8, 20], [5, 17]], '#6a4632'); p.poly([[3, 12], [11, 14], [11, 19], [8, 19], [5, 16]], WOOD); p.ell(11, 10, 7.6, 2.3, '#e0a23c'); p.ell(9, 9.6, 4, 1.1, '#ffd977');
      p.poly([[13, 9], [17, 4], [21, 5], [18, 9]], '#4f9a49'); p.line(14, 9, 20, 5, '#a8e08a'); p.rect(7, 20, 8, 1, DARK);
    },
    it_landak: function (p) {   // a coat of porcupine quills
      [[4, 6, 0, 3], [6, 4, 3, 0], [17, 6, 21, 3], [15, 4, 18, 0], [4, 11, 0, 10], [17, 11, 21, 10], [4, 16, 0, 17], [17, 16, 21, 17]].forEach(function (q) { p.line(q[0], q[1], q[2], q[3], '#fff6dd', 2); });
      p.poly([[3, 5], [8, 3], [11, 8], [14, 3], [19, 5], [18, 20], [4, 20]], '#5d4034'); p.poly([[5, 6], [8, 5], [11, 10], [14, 5], [17, 6], [16, 18], [6, 18]], '#8a6048');
      [[6, 11], [13, 11], [8, 14], [12, 15], [15, 15], [6, 17], [10, 18], [14, 19]].forEach(function (q) { p.rect(q[0], q[1] - 2, 1, 3, '#fff6dd'); p.px(q[0] + 1, q[1] - 3, '#ffffff'); p.px(q[0], q[1] + 1, DARK); });
      p.line(8, 3, 11, 9, GOLD, 1); p.line(14, 3, 11, 9, GOLD, 1); p.rect(4, 19, 14, 2, GOLD);
    },
    it_lembing: function (p) {   // a bamboo spear, its point cut slantwise
      p.line(1, 20, 15, 6, '#7f9a4a', 3); p.line(1, 19, 14, 6, '#c9d58a', 1); [[4, 17], [8, 13], [12, 9]].forEach(function (q) { p.line(q[0] - 1, q[1] - 1, q[0] + 1, q[1] + 1, '#4f6a34', 2); });
      p.poly([[13, 6], [20, 0], [21, 1], [17, 9]], '#fbecc8'); p.poly([[15, 6], [20, 1], [17, 8]], '#ffffff'); p.poly([[10, 9], [13, 12], [9, 15], [8, 12]], '#c33a32'); p.poly([[10, 11], [12, 12], [9, 14]], '#ff8a72'); p.line(17, 13, 21, 10, '#ffffff'); p.line(9, 4, 12, 1, '#ffffff');
    },
    it_gelang: function (p) {   // three rings of plaited rattan
      p.ell(11, 11, 9.5, 8.5, WOOD2); p.ell(11, 11, 7.5, 6.5, '#f0c37a'); p.ell(11, 11, 5.5, 4.5, WOOD); p.clear(7, 8, 8, 6); p.clear(6, 9, 10, 4);
      for (var a = 0; a < 6.28; a += 0.52) p.rect(10.5 + Math.cos(a) * 8, 10.5 + Math.sin(a) * 7, 2, 2, DARK);
    },
    it_keris: function (p) {   // the blade with its waves, and the bent handle
      [[13, 2], [15, 4], [12, 6], [14, 8], [10, 10], [11, 12]].forEach(function (q, i) { p.rect(q[0] - 1, q[1], 4, 3, i % 2 ? '#c9d3de' : '#e6edf4'); p.rect(q[0] - 1, q[1], 1, 3, '#8d9aac'); });
      p.poly([[13, 3], [16, 0], [15, 4]], '#ffffff'); p.poly([[5, 11], [14, 15], [12, 17], [4, 14]], GOLD); p.poly([[7, 15], [10, 17], [7, 21], [3, 20], [5, 17]], WOOD); p.line(6, 17, 6, 20, WOOD2);
    },
    it_perisai: function (p) {   // a round hide shield with four bosses
      p.ell(11, 11, 10, 10, WOOD); p.ell(11, 11, 8.2, 8.2, '#b98757'); p.ell(9, 9, 5, 4.4, '#cf9f6a'); p.ell(11, 11, 3, 3, GOLD); p.ell(10, 10, 1.2, 1.2, '#fff2c8');
      [[11, 4], [18, 11], [11, 18], [4, 11]].forEach(function (q) { p.ell(q[0], q[1], 1.5, 1.5, GOLD); });
    },
    it_busur: function (p) {   // a palm-wood bow with a dart on the string
      for (var a = -1.35; a <= 1.35; a += 0.06) p.rect(3 + Math.cos(a) * 13, 10.5 + Math.sin(a) * 10, 3, 2, Math.abs(a) < 0.25 ? GOLD : WOOD2);
      p.line(6, 1, 6, 20, '#fbecc8'); p.line(2, 11, 18, 11, '#e8d3a0', 2); p.poly([[17, 7], [21, 11], [17, 15]], '#ffffff'); p.poly([[1, 8], [5, 11], [1, 14]], '#8fe388');
    },
    it_rantai: function (p) {   // a string of pearls
      for (var i = 0; i < 9; i++) { var a = Math.PI * (0.04 + i * 0.115), x = 11 + Math.cos(a) * 9, y = 4 + Math.sin(a) * 11; p.ell(x, y, 2.2, 2.2, '#d9dcf0'); p.ell(x - 0.6, y - 0.6, 1.1, 1.1, '#ffffff'); }
      p.poly([[11, 14], [14, 17], [11, 21], [8, 17]], '#e0607a'); p.poly([[11, 15], [12, 17], [11, 19], [9, 17]], '#ffc0cc');
    },
    it_kitab: function (p) {   // an old book, a leaf on its cover
      p.poly([[3, 3], [17, 2], [18, 18], [4, 20]], '#5a3a78'); p.poly([[5, 4], [16, 3], [17, 16], [6, 18]], '#7d55a4'); p.rect(3, 4, 3, 15, '#3c2654'); p.line(6, 19, 18, 18, '#fbecc8', 2);
      p.poly([[11, 5], [15, 9], [11, 15], [8, 9]], GOLD); p.line(11, 7, 11, 16, '#8a5c3e'); p.px(18, 4, '#fff2c8'); p.px(20, 8, '#fff2c8'); p.px(19, 1, '#ffe08a');
    },
    it_loket: function (p) {   // a locket with the sun coming up in it
      p.line(5, 1, 9, 6, GOLD, 1); p.line(17, 1, 13, 6, GOLD, 1); p.ell(11, 13, 8.5, 8, GOLD); p.ell(11, 13, 6.6, 6, '#46608c'); p.ell(11, 15, 4, 4, '#ff9a3c'); p.ell(11, 15, 2.4, 2.4, '#fff2c8'); p.rect(5, 16, 12, 3, '#2f4a6c');
      [[11, 8], [7, 10], [15, 10]].forEach(function (q) { p.rect(q[0], q[1], 1, 2, '#ffd977'); }); p.rect(10, 4, 3, 2, '#fff2c8');
    },
    sp_langkah: function (p) {   // a foot leaves its trail
      p.poly([[10, 4], [14, 3], [16, 10], [20, 13], [20, 17], [9, 17], [9, 11]], '#e0a274'); p.rect(9, 15, 12, 3, WOOD); p.rect(9, 6, 7, 2, '#c33a32');
      [[1, 5, 7], [2, 9, 7], [0, 13, 7], [3, 17, 7]].forEach(function (q, i) { p.line(q[0], q[1], q[2], q[1], i % 2 ? '#ffffff' : '#ffd694', 1); });
    },
    sp_penawar: function (p) {   // a bowl of green medicine
      p.ell(11, 10, 9, 3, '#8fe388'); p.poly([[2, 10], [20, 10], [16, 18], [6, 18]], '#d9c4a0'); p.rect(6, 18, 10, 2, '#a88c64'); p.ell(11, 9.5, 7, 1.8, '#c9f5a8');
      p.poly([[12, 8], [16, 1], [18, 5], [14, 9]], '#4f9a49'); p.rect(9, 12, 4, 5, '#ffffff'); p.rect(8, 13, 6, 3, '#ffffff'); p.rect(10, 12, 2, 5, '#4fb05a'); p.rect(8, 14, 6, 1, '#4fb05a'); p.px(5, 4, '#c9f5a8'); p.px(8, 2, '#8fe388');
    },
    sp_lari: function (p) {   // two chevrons and the wind behind them
      [[8, '#ffb347'], [14, '#ffe08a']].forEach(function (q) { p.poly([[q[0] - 4, 3], [q[0], 3], [q[0] + 6, 11], [q[0], 19], [q[0] - 4, 19], [q[0] + 1, 11]], q[1]); }); p.line(0, 7, 4, 7, '#ffffff'); p.line(0, 11, 6, 11, '#ffffff'); p.line(0, 15, 4, 15, '#ffffff');
    },
    ping_attack: function (p) { p.line(4, 18, 17, 4, '#e6edf4', 3); p.line(18, 18, 5, 4, '#c9d3de', 3); p.line(3, 13, 8, 18, GOLD, 2); p.line(19, 13, 14, 18, GOLD, 2); p.rect(2, 18, 3, 3, WOOD); p.rect(18, 18, 3, 3, WOOD); },
    ping_defend: function (p) { p.poly([[3, 3], [11, 1], [19, 3], [19, 12], [11, 21], [3, 12]], '#79a8e6'); p.poly([[11, 3], [17, 5], [17, 11], [11, 18]], '#b4d2ff'); p.rect(10, 6, 2, 9, '#ffffff'); p.rect(7, 9, 8, 2, '#ffffff'); },
    ping_help: function (p) { p.ell(11, 11, 9.5, 9.5, '#8fe388'); p.ell(11, 11, 7.5, 7.5, '#3f8a4c'); p.rect(9, 5, 4, 8, '#ffffff'); p.rect(9, 15, 4, 3, '#ffffff'); },
    shop: function (p) {   // a market basket
      for (var a = 3.2; a < 6.2; a += 0.08) p.rect(10.5 + Math.cos(a) * 7, 10 + Math.sin(a) * 8, 2, 2, WOOD2);
      p.poly([[1, 10], [21, 10], [18, 20], [4, 20]], '#b98757'); [12, 15, 18].forEach(function (y, i) { p.line(3 + i, y, 19 - i, y, i % 2 ? WOOD : '#e0b46c'); }); p.rect(1, 9, 20, 2, '#f0c37a'); p.ell(7, 8, 2.4, 2.2, '#e0607a'); p.ell(12, 7, 2.6, 2.4, GOLD); p.ell(16, 8, 2, 2, '#8fe388');
    }
  };
  LC.MobaArt.add({ poses: {}, draw: null, portrait: null, props: {}, icons: ICONS, height: {} });
})(window.LC);
