/* Lima Pendekar: the pictures of the night. The sea princesses of Ulek Mayang (Chapter 9) drawn at the size of this mode:
 * long black hair, eyes that shine, a palm blossom in the hair, and a dress that ends in mist, three sisters in their own
 * colours. And the sun and the moon beside the clock. The zombies of the Rimba are those of the old graveyard. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var T = LC.MobaArt.tools, W = 54, H = 58, CX = 25, FLOOR = 54;
  var SKIN = '#dcebea', SHADE = '#a9c6cc', HAIR = '#151a2c', SHINE = '#33456b', EYE = '#8ffcff', LINE = '#0b1626';
  // dress, its light, its shade, the hem of mist, the shawl
  var SISTERS = [['#3f9c96', '#6cc9bd', '#2b6f78', '127,220,212', '#c8f4e4'], ['#4a7fc0', '#7fb2e6', '#345a94', '140,190,240', '#d8ecff'], ['#9a6bb4', '#c79ad8', '#6d4a8c', '205,165,230', '#ffe0f0']];
  // w: how far the hair and the hem have swung, l: leaning forward, n and r: the near and the far hand, from between the shoulders, e: the eyes wide open, m: singing
  var POSES = [
    { w: 0, l: 0, n: [8, 7], r: [-7, 9] }, { w: 1, l: 0.5, n: [9, 4], r: [-8, 7] }, { w: 2, l: 1, n: [8, 1], r: [-8, 4], m: 1 }, { w: 3, l: 0.5, n: [8, 4], r: [-7, 7] },
    { w: 1, l: -3, n: [9, -9], r: [-9, -7], e: 1 }, { w: 3, l: 5, n: [17, -3], r: [14, 2], e: 1, m: 1 }
  ];
  function hand(p, x, y, to, c, back) {   // a sleeve that hangs from the arm, and slim fingers
    var hx = x + to[0], hy = y + to[1], mx = (x + hx) / 2 + (back ? -1.5 : 1), my = (y + hy) / 2 + 2.5;
    p.line(x, y, mx, my, c[0], 4); p.line(mx, my, hx, hy, c[0], 3); p.poly([[mx - 2, my], [hx, hy], [hx - 2, hy + 6], [mx - 3, my + 5]], back ? c[2] : c[1]);
    p.ell(hx + 1, hy, 1.8, 1.8, back ? SHADE : SKIN); p.line(hx + 1, hy, hx + 3 * Math.sign(to[0] || 1), hy - 1.5, back ? SHADE : SKIN);
  }
  function sister(c, q) {
    var s = T.sheet(W, H), a = q.w * Math.PI / 2, sw = Math.sin(a), co = Math.cos(a), x = CX + q.l, y = 24, hx = CX + 1 + q.l * 1.5, hy = 14, i;
    s.layer(function (p) {   // the hair, down to the knees and blown back
      p.poly([[hx - 7, hy - 5], [hx + 4, hy - 9], [hx + 7, hy - 1], [hx + 1, hy + 10], [x - 5, y + 10], [x - 9 + sw * 1.5, y + 21], [x - 15 + sw * 3, y + 25 + co], [x - 13 + sw * 2, y + 14], [x - 15 + co * 2, y + 8], [hx - 9, hy + 6]], HAIR);
      p.line(hx - 6, hy - 2, x - 10 + sw, y + 9, SHINE); p.line(hx - 4, hy + 4, x - 9 + sw * 2, y + 18, SHINE);
    }, LINE);
    s.layer(function (p) { hand(p, x - 1, y, q.r, c, true); }, LINE);
    s.layer(function (p) {   // the hem goes over into mist
      for (i = 0; i < 9; i++) { var k = i / 8, m = Math.sin(a + i * 1.1) * 1.5; p.poly([[x - 9 + k * 16, FLOOR - 13], [x - 7 + k * 16, FLOOR - 13], [x - 12 + k * 20 + m, FLOOR - 1 - (i % 3) * 2]], 'rgba(' + c[3] + ',' + (i % 2 ? 0.55 : 0.8) + ')'); }
    }, false);
    s.layer(function (p) {
      p.poly([[x - 4, y - 3], [x + 4, y - 3], [x + 5, y + 7], [x + 8 + sw, FLOOR - 11], [x + 3, FLOOR - 9 + co], [x - 3, FLOOR - 10 - co], [x - 9 + sw, FLOOR - 11], [x - 5, y + 7]], c[0]);
      p.poly([[x + 1, y - 2], [x + 4, y - 3], [x + 5, y + 7], [x + 7 + sw, FLOOR - 12], [x + 3 + sw * 0.6, FLOOR - 11], [x + 2, y + 8]], c[1]); p.poly([[x - 4, y - 2], [x - 2, y + 8], [x - 5 + sw, FLOOR - 12], [x - 8 + sw, FLOOR - 12], [x - 5, y + 7]], c[2]);
      p.rect(x - 5, y + 6, 10, 2, '#e9c46a'); p.rect(x + 1, y + 6, 2, 2, '#fff0b8'); p.poly([[x - 4, y - 3], [x + 2, y - 3], [x - 5, y + 6]], c[4]);   // a gold belt, a shawl over one shoulder
      p.line(x - 5, y + 5, x - 11 + sw * 2, y + 15 + co, c[4], 2);
    }, LINE);
    s.layer(function (p) {
      p.ell(hx, hy - 1, 7.5, 7.5, HAIR); p.ell(hx + 2, hy + 1, 5.5, 6, SKIN); p.rect(hx - 3, hy + 2, 3, 4, SHADE); p.poly([[hx - 5, hy + 1], [hx - 4, hy - 6], [hx + 4, hy - 7], [hx + 8, hy - 3], [hx + 3, hy - 3], [hx - 1, hy + 1], [hx - 2, hy + 8]], HAIR);
      p.line(hx - 3, hy - 7, hx + 3, hy - 7, SHINE);
      p.rect(hx + 1, hy, 2, q.e ? 3 : 2, EYE); p.rect(hx + 5, hy, 2, q.e ? 3 : 2, EYE); if (q.e) { p.px(hx + 2, hy + 1, '#ffffff'); p.px(hx + 6, hy + 1, '#ffffff'); }
      if (q.m) p.rect(hx + 3, hy + 4, 2, 2, '#4a2a44'); else p.rect(hx + 3, hy + 4, 2, 1, '#8a5a74');
      [[-6, -6], [-8, -3], [-8, -7], [-5, -9]].forEach(function (o, n) { p.ell(hx + o[0], hy + o[1], 1.4, 1.4, n % 2 ? '#fff0b8' : '#f0cf7a'); });   // the mayang, the blossom of the pinang palm
    }, LINE);
    s.layer(function (p) { hand(p, x + 3, y, q.n, c, false); }, LINE);
    return s.c;
  }
  var ICONS = {
    sun: function (p) {
      for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4; p.line(11 + Math.cos(a) * 6.5, 11 + Math.sin(a) * 6.5, 11 + Math.cos(a) * 9.4, 11 + Math.sin(a) * 9.4, '#ffb347', 2); }
      p.ell(11, 11, 5.6, 5.6, '#ffcf5a'); p.ell(10, 10, 3.2, 3.2, '#fff2b8');
    },
    moon: function (p) {
      p.ell(11, 11, 8.6, 8.6, '#dfe9ff'); p.ell(9.6, 9.6, 6, 6, '#f7faff');
      p.ctx.save(); p.ctx.globalCompositeOperation = 'destination-out'; p.ell(15.6, 8, 7, 7, '#000000'); p.ctx.restore();
      p.rect(16, 5, 2, 2, '#fff2b8'); p.px(18, 12, '#ffffff'); p.px(14, 9, '#ffffff');
    }
  };
  LC.MobaArt.add({ poses: {}, draw: null, portrait: null, props: {}, icons: ICONS, height: {}, count: 18, paint: function* (add) {
    for (var i = 0; i < SISTERS.length; i++) for (var n = 0; n < POSES.length; n++) { add('mayang' + i + '_' + n, sister(SISTERS[i], POSES[n]), FLOOR); yield; }
  } });
})(window.LC);
