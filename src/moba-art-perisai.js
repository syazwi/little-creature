/* Lima Pendekar: the pictures of the Perisai, the armour round each Tiang Seri, and of the orang kampung who put it up
 * again: Pak Long, Mak Teh and Bujang, their house, and the bamboo they climb on. Added to the atlas in moba-art.js.
 * The armour is five plates that stand in a ring. Each is a picture of its own, so that they can come off one by one. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var T = LC.MobaArt.tools;
  // the River's plates are blue steel with a wave on them, the Rimba's copper with a fern
  var METAL = [
    { base: '#5f8299', hi: '#a9cbdc', low: '#3b566a', deep: '#25394a', rim: '#d9a945', shine: '#fbe08c', rimLow: '#8f6426', glow: '#79e6da', gem: '#2a7f80' },
    { base: '#a2623a', hi: '#dd9a62', low: '#6f3d28', deep: '#472519', rim: '#7f9a4a', shine: '#c9dc86', rimLow: '#4c6330', glow: '#ff9276', gem: '#a8443a' }
  ];
  // the plates: the one in front, those beside it, and those at the sides. wide, high
  var SIZE = [[22, 50], [18, 46], [13, 41]], EDGE = 2;

  function plate(team, k, state) {   // state: 0 whole, 1 dented, 2 nearly through
    var q = METAL[team], W = SIZE[k][0], H = SIZE[k][1], s = T.sheet(W + EDGE * 2, H + EDGE * 2), x0 = EDGE, y0 = EDGE, c = x0 + W / 2, i;
    // a pointed top and foot for the River, a round top and a straight foot for the Rimba. in: how far inside the edge
    function outline(d) {
      if (!team) return [[c, y0 + d], [x0 + W - d, y0 + 9 + d * 0.4], [x0 + W - d, y0 + H - 8 - d * 0.4], [c, y0 + H - d], [x0 + d, y0 + H - 8 - d * 0.4], [x0 + d, y0 + 9 + d * 0.4]];
      return [[c - W * 0.2, y0 + d], [c + W * 0.2, y0 + d], [x0 + W - d - 2, y0 + 5 + d], [x0 + W - d, y0 + 11 + d], [x0 + W - d, y0 + H - 3 - d], [c, y0 + H - d], [x0 + d, y0 + H - 3 - d], [x0 + d, y0 + 11 + d], [x0 + d + 2, y0 + 5 + d]];
    }
    s.layer(function (p, x) {
      p.poly(outline(0), q.rimLow); p.poly(outline(0.9), q.rim); p.poly(outline(2.6), q.deep); p.poly(outline(3.4), q.base);
      x.save(); x.beginPath(); outline(3.4).forEach(function (v, n) { if (n) x.lineTo(v[0], v[1]); else x.moveTo(v[0], v[1]); }); x.closePath(); x.clip();
      p.rect(x0, y0, W * 0.36, H, q.hi); p.rect(x0, y0, W * 0.22, H, q.base); p.rect(c + W * 0.2, y0, W, H, q.low);   // light from the left
      x.restore();
      p.line(x0 + 2, y0 + 10, c - 1, y0 + 2, q.shine);
    });
    s.layer(function (p) {   // two bands go round all of them: they hold the ring together
      [H * 0.28, H * 0.74].forEach(function (y) { y = Math.round(y0 + y); p.rect(x0 - 1, y, W + 2, 4, q.rim); p.rect(x0 - 1, y, W + 2, 1, q.shine); p.rect(x0 - 1, y + 3, W + 2, 1, q.rimLow); [x0 + 2, x0 + W - 4].forEach(function (a) { p.rect(a, y + 1, 2, 2, '#fff6d6'); }); });
    });
    s.layer(function (p) {   // what is on them
      var y = y0 + H * 0.52;
      if (k === 0) {
        if (team) { p.ell(c, y, 7, 7, q.rim); p.ell(c, y, 5.4, 5.4, q.glow); p.ell(c, y, 3, 3, q.gem); p.ell(c - 1.6, y - 2, 1.4, 1.2, '#fff4e4'); }
        else { p.poly([[c, y - 9], [c + 7.6, y], [c, y + 9], [c - 7.6, y]], q.rim); p.poly([[c, y - 6.6], [c + 5.4, y], [c, y + 6.6], [c - 5.4, y]], q.glow); p.poly([[c, y - 3.2], [c + 2.8, y], [c, y + 3.2], [c - 2.8, y]], q.gem); p.line(c - 3, y - 2, c - 1, y - 4, '#f2fffb'); }
      } else if (team) {   // a young fern, rolled up
        for (i = 0; i < 26; i++) { var a = i * 0.36, r = 0.5 + i * 0.16; p.rect(c + Math.cos(a) * r, y - 2 + Math.sin(a) * r, 2, 2, i % 3 ? q.shine : q.rim); } p.line(c + 4, y, c + 1, y + 7, q.rim, 2);
      } else for (i = 0; i < 2; i++) { var v = y - 4 + i * 6; p.line(c - 5, v + 2, c - 2, v - 1, q.hi, 2); p.line(c - 2, v - 1, c + 1, v + 2, q.shine, 2); p.line(c + 1, v + 2, c + 4, v - 1, q.hi, 2); }   // waves
    }, k ? false : undefined);
    if (state) s.layer(function (p) {   // dents and cracks
      var K = '#1c1620', y = y0 + H * 0.36;
      p.line(c + 3, y0 + 7, c - 1, y0 + 13, K); p.line(c - 1, y0 + 13, c + 4, y, K); p.line(c + 4, y, c + 1, y + 6, K); p.line(c - 1, y0 + 13, x0 + 3, y0 + 17, K); p.px(c + 5, y - 1, q.hi); p.px(c, y0 + 12, q.hi);
      p.rect(x0 + W - 4, y0 + H * 0.62, 4, 3, K);
      if (state < 2) return;
      p.line(x0 + 3, y0 + H * 0.6, c, y0 + H * 0.66, K, 2); p.line(c, y0 + H * 0.66, c - 3, y0 + H * 0.84, K); p.line(c, y0 + H * 0.66, x0 + W - 3, y0 + H * 0.8, K, 2); p.line(c + 4, y, x0 + W - 2, y - 5, K);
      p.poly([[x0 + 1, y0 + H - 12], [x0 + 6, y0 + H - 9], [x0 + 2, y0 + H - 5]], K); p.ell(c + 2, y0 + H * 0.2, 2.6, 2, K);
      [[c - 4, y0 + H * 0.6], [c + 5, y0 + H * 0.72], [c + 1, y0 + 14]].forEach(function (v) { p.px(v[0], v[1], '#ffd98a'); });
    }, false);
    return s.c;
  }

  // ------------------------------------------------------------------ smoke, and what flies off
  // A cloud of smoke in six pictures: a dense ball that swells, rolls and comes apart. 44 x 40. kind 0: dark smoke of hot metal, 1: the dust of the ground, 2: pale dust of sawn wood
  var SMOKE = [['#4b4552', '#6d6673', '#97909a', '#c6bfc4'], ['#8a6a48', '#b08c60', '#d3b386', '#f0dcb4'], ['#b79c68', '#d6bd86', '#ecd9a8', '#fff4d2']];
  var LUMPS = [[0, 0, 1], [-0.72, 0.2, 0.7], [0.74, 0.12, 0.74], [-0.36, -0.58, 0.72], [0.42, -0.6, 0.64], [0.05, 0.5, 0.66], [-0.98, -0.28, 0.42], [1.02, -0.36, 0.4]];
  function smoke(kind, f) {
    var s = T.sheet(44, 40), q = SMOKE[kind], big = [5, 7.6, 9.4, 10.4, 10.8, 11][f], out = [0.7, 0.86, 1, 1.14, 1.3, 1.46][f], thin = [1, 1, 0.94, 0.78, 0.56, 0.34][f], cx = 22, cy = 23 - f, turn = f * 0.24;
    s.layer(function (p, x) {
      function lumps(dx, dy, r, c) { LUMPS.forEach(function (l) { var a = turn * (l[0] < 0 ? 1 : -1), lx = l[0] * Math.cos(a) - l[1] * Math.sin(a), ly = l[0] * Math.sin(a) + l[1] * Math.cos(a), w = big * l[2] * thin * r; if (w > 0.8) p.ell(cx + lx * big * out + dx * w, cy + ly * big * out * 0.86 + dy * w, w, w * 0.92, c); }); }
      lumps(0, 0, 1, q[0]); lumps(-0.1, -0.12, 0.84, q[1]); lumps(-0.2, -0.26, 0.6, q[2]); lumps(-0.3, -0.4, 0.3, q[3]);   // lit from the upper left
      if (f < 3) return;   // holes, as it comes apart
      x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000';
      [[4, 3], [-7, -2], [9, -6], [-2, 8], [-12, 5], [13, 4], [1, -9]].slice(0, (f - 2) * 3).forEach(function (v, i) { x.beginPath(); x.ellipse(cx + v[0], cy + v[1], 1.6 + (f - 2) * (1.1 + i % 3 * 0.4), 1.3 + (f - 2) * 0.9, i, 0, 7); x.fill(); });
      x.globalCompositeOperation = 'source-over';
    }, false);
    return s.c;
  }
  // debris: a bent piece of the band, a bolt, three shards of plate, a curl of metal, and the ornament of the middle plate in two. 18 x 16
  function scrap(team, n) {
    var s = T.sheet(18, 16), q = METAL[team];
    s.layer(function (p) {
      if (n === 0) { p.line(1, 11, 6, 6, q.rim, 4); p.line(6, 6, 11, 9, q.rim, 4); p.line(11, 9, 16, 4, q.rim, 4); p.line(1, 10, 6, 5, q.shine); p.line(6, 5, 11, 8, q.shine); p.line(11, 8, 16, 3, q.shine); p.px(6, 7, q.rimLow); p.px(12, 9, q.rimLow); }
      else if (n === 1) { p.ell(7, 7, 3.6, 3.4, q.rim); p.rect(9, 7, 6, 3, q.rimLow); p.rect(9, 7, 6, 1, q.rim); p.ell(6, 6, 1.6, 1.4, q.shine); }
      else if (n === 2) { p.poly([[2, 13], [7, 2], [15, 9]], q.low); p.poly([[3, 12], [7, 3], [10, 8]], q.base); p.line(4, 11, 7, 3, q.hi); p.line(7, 2, 15, 9, q.rim); }
      else if (n === 3) { p.poly([[2, 4], [12, 2], [15, 9], [8, 14], [4, 10]], q.low); p.poly([[3, 5], [11, 3], [10, 8], [5, 9]], q.base); p.line(3, 5, 11, 3, q.hi); p.line(8, 9, 6, 12, '#1c1620'); }
      else if (n === 4) { p.poly([[3, 2], [9, 3], [12, 13], [6, 10]], q.base); p.poly([[3, 2], [6, 3], [8, 10], [6, 10]], q.hi); p.line(9, 3, 12, 13, q.deep); p.px(10, 6, '#ffd98a'); }
      else if (n === 5) { p.line(3, 12, 3, 6, q.hi, 3); p.line(3, 6, 8, 3, q.base, 3); p.line(8, 3, 13, 5, q.low, 3); p.line(13, 5, 13, 9, q.low, 3); p.line(13, 9, 9, 10, q.hi, 2); }
      else { p.poly([[2, 8], [9, 1], [11, 7], [8, 9], [10, 14]], q.rim); p.poly([[4, 8], [9, 3], [9, 7], [7, 9], [8, 12]], q.glow); p.poly([[6, 8], [8, 6], [8, 9]], q.gem); }
    });
    return s.c;
  }
  function chip(n) {   // splinters of bamboo and wood. 14 x 12
    var s = T.sheet(14, 12);
    s.layer(function (p) {
      if (n === 0) { p.line(2, 9, 11, 3, '#a9b45a', 3); p.line(2, 8, 11, 2, '#d9e29a'); p.px(6, 6, '#66752f'); }
      else if (n === 1) { p.poly([[2, 8], [10, 2], [12, 5], [5, 10]], '#c08a55'); p.line(3, 8, 10, 3, '#e8c08a'); }
      else { p.line(2, 4, 7, 7, '#8a5f3f', 3); p.line(7, 7, 11, 5, '#b98757', 2); }
    });
    return s.c;
  }

  // ------------------------------------------------------------------ the bamboo that goes up while they work. 92 x 62, standing on 58
  function scaffold() {
    var s = T.sheet(92, 64), g = 59, A = '#a9b45a', B = '#d9e29a', C = '#66752f', R = '#efe0b4';
    function pole(p, x, y0, y1) { p.rect(x, y0, 3, y1 - y0, A); p.rect(x, y0, 1, y1 - y0, B); p.rect(x + 2, y0, 1, y1 - y0, C); for (var y = y0 + 6; y < y1; y += 9) p.rect(x, y, 3, 1, C); }
    function rung(p, y, x0, x1) { p.rect(x0, y, x1 - x0, 3, A); p.rect(x0, y, x1 - x0, 1, B); p.rect(x0, y + 2, x1 - x0, 1, C); for (var x = x0 + 7; x < x1; x += 11) p.rect(x, y, 1, 3, C); }
    s.layer(function (p) { p.line(7, g - 4, 26, 22, C, 2); p.line(84, g - 4, 65, 22, C, 2); });
    s.layer(function (p) { [4, 24, 65, 85].forEach(function (x, i) { pole(p, x, i % 3 ? 4 : 12, g); }); });
    s.layer(function (p) { rung(p, 17, 1, 91); rung(p, 40, 1, 91); });
    s.layer(function (p) { [4, 24, 65, 85].forEach(function (x) { [16, 39].forEach(function (y) { p.rect(x - 1, y, 5, 5, R); p.line(x - 1, y + 4, x + 3, y, '#b79c68'); }); }); });
    return s.c;
  }

  // ------------------------------------------------------------------ their house, on short stilts. 78 x 74, standing on 68
  function house(team) {
    var s = T.sheet(78, 76), g = 69, wood = team ? '#9a6a3e' : '#8a5f48', hi = team ? '#cf9a5c' : '#bd8a66', low = team ? '#64412a' : '#5a3c34', roof = team ? ['#7a6a34', '#a8984e', '#544826'] : ['#6a5a50', '#9c8874', '#473a38'], trim = team ? '#cf6a4a' : '#3f9a96', i;
    s.layer(function (p) { [13, 30, 47, 62].forEach(function (x) { p.rect(x, g - 13, 3, 13, low); p.rect(x, g - 13, 1, 13, wood); }); });   // the stilts
    s.layer(function (p) {   // the wall, with a door and a window
      p.rect(10, g - 34, 58, 22, wood); for (i = 12; i < 68; i += 5) p.rect(i, g - 34, 1, 22, low); p.rect(10, g - 34, 58, 1, hi); p.rect(8, g - 14, 62, 3, hi); p.rect(8, g - 12, 62, 1, low);
      p.rect(31, g - 30, 14, 18, '#2c1f26'); p.rect(33, g - 28, 10, 16, '#ffcf82'); p.rect(33, g - 28, 10, 5, '#fff0be'); p.rect(30, g - 31, 16, 2, trim);
      [15, 52].forEach(function (x) { p.rect(x, g - 29, 11, 9, '#2c1f26'); p.rect(x + 1, g - 28, 9, 7, '#ffc874'); p.rect(x + 5, g - 28, 1, 7, low); p.rect(x - 1, g - 20, 13, 2, trim); });
    });
    s.layer(function (p) {   // the high palm roof, and its crossed ends
      p.poly([[2, g - 31], [17, g - 57], [61, g - 57], [76, g - 31]], roof[0]); p.poly([[6, g - 33], [19, g - 55], [59, g - 55], [62, g - 50], [21, g - 47], [14, g - 34]], roof[1]);
      for (i = 0; i < 5; i++) p.line(6 + i * 2.9, g - 35 - i * 4.7, 72 - i * 2.9, g - 35 - i * 4.7, roof[2]); p.rect(2, g - 32, 74, 2, roof[2]);
      for (i = 5; i < 74; i += 4) p.rect(i, g - 31, 2, 2, roof[i % 3]);
      p.rect(16, g - 59, 46, 3, trim); p.rect(16, g - 59, 46, 1, '#fff0c4'); [[17, -1], [60, 1]].forEach(function (v) { p.line(v[0], g - 57, v[0] + v[1] * 5, g - 66, trim, 2); p.line(v[0] + v[1] * 4, g - 57, v[0] - v[1] * 1, g - 65, trim, 2); });
    });
    s.layer(function (p) { p.line(33, g - 13, 28, g, low, 2); p.line(43, g - 13, 40, g, low, 2); for (i = 0; i < 4; i++) p.rect(32 - i * 1.3, g - 11 + i * 3, 11, 2, hi); });   // the steps
    s.layer(function (p) { p.ell(70, g - 4, 5, 5, '#a8603c'); p.ell(69, g - 5, 3, 2.6, '#d98f60'); p.rect(67, g - 10, 7, 2, '#7a4028'); });   // a water jar
    return s.c;
  }

  // ------------------------------------------------------------------ who they are. 50 x 48, facing right, feet on 43
  // Pak Long: a grey moustache and a headcloth. Mak Teh: a wide palm hat and a batik sarong. Bujang: young, sleeveless, trousers rolled up
  var W = 50, H = 48, G = 43, CX = 20;
  var WHO = {
    paklong: { skin: '#b57a50', dark: '#8d5838', cloth: '#d8c79a', cloth2: '#a8925e', legs: '#5a4a6a', legs2: '#3f3450' },
    makteh: { skin: '#c98d62', dark: '#9c6644', cloth: '#c4607e', cloth2: '#8f3f5e', legs: '#3f6a8a', legs2: '#2b4a66' },
    bujang: { skin: '#a56a42', dark: '#7c4a2c', cloth: '#f0ead8', cloth2: '#c2b89c', legs: '#7a6a46', legs2: '#564a30' }
  };
  var KINDS = Object.keys(WHO);
  // pose: stand (2), walk (4, with a load), work (2: the mallet up, and down), hide (1), glad (2)
  function villager(team, kind, pose, f) {
    var s = T.sheet(W, H), L = WHO[kind], band = team ? '#ff9276' : '#79e6da', bandLow = team ? '#b8503e' : '#2f8f8a', skirt = kind === 'makteh', young = kind === 'bujang', E = '#2a1a22';
    var step = pose === 'walk' ? [0, 3, 0, -3][f] : 0, up = pose === 'walk' && f % 2 || pose === 'stand' && f ? 1 : 0, hide = pose === 'hide', work = pose === 'work', down = work && f === 1, glad = pose === 'glad';
    var hop = glad && f ? 3 : 0, ground = G - hop, lean = hide ? 3 : down ? 4 : work ? -1 : pose === 'walk' ? 1 : 0, hip = ground - (hide ? 6 : down ? 9 : 10) - up, top = hip - (hide ? 8 : 11), x = CX + lean, hx = x + 1 + (down ? 1 : 0), hy = top - 5 + (hide ? 2 : down ? 1 : 0);
    var shut = hide || glad;
    function limb(p, a, b, c, w) { p.line(a[0], a[1], b[0], b[1], c, w); }
    function hand(p, at) { p.rect(at[0] - 1, at[1] - 1, 3, 3, L.skin); }
    function mallet(p, at, dx, dy) {   // a wooden mallet: its handle from the hand, and its head across the end
      var ex = at[0] + dx * 9, ey = at[1] + dy * 9; p.line(at[0] - dx * 2, at[1] - dy * 2, ex, ey, '#c08a55', 2);
      p.line(ex - dy * 4, ey + dx * 4, ex + dy * 4, ey - dx * 4, '#7a4a30', 6); p.line(ex - dy * 3 - dx, ey + dx * 3 - dy, ex + dy * 3 - dx, ey - dx * 3 - dy, '#b3764c', 2);
    }
    // where the hands are: far, near
    var sh = [x, top + 3], far, near;
    if (hide) { far = [hx - 4, hy - 6]; near = [hx + 5, hy - 5]; }
    else if (work) { near = down ? [x + 10, top + 7] : [x - 3, top - 7]; far = down ? [x + 8, top + 9] : [x + 7, top + 3]; }
    else if (glad) { near = [x + 8, top - 8]; far = [x - 8, top - 8]; }
    else if (pose === 'walk') { near = kind === 'makteh' ? [x + 7, top + 6] : young ? [x + 7, top + 1] : [x + 8, top]; far = kind === 'makteh' ? [x - 6 + step, top + 9] : [x - 4 - step, top + 8]; }
    else { near = [x + 6, top + 9]; far = [x - 6, top + 9]; }
    s.layer(function (p) {   // what is behind: the far arm, and Bujang's bamboo over his shoulder
      if (pose === 'walk' && young) { [-1, 2].forEach(function (d, i) { p.line(x - 17, top + 4 + d, x + 19, top - 5 + d, i ? '#8f9c46' : '#c3cf74', 2); [-10, 2, 13].forEach(function (a) { p.px(x + a, top + d + 2 - a * 0.25, '#66752f'); }); }); }
      if (pose === 'walk' && kind === 'paklong') { var q = METAL[team]; p.poly([[x - 13, top - 6], [x + 12, top - 13], [x + 15, top - 5], [x - 10, top + 3]], q.rim); p.poly([[x - 11, top - 5], [x + 11, top - 11], [x + 13, top - 6], [x - 9, top + 1]], q.base); p.line(x - 10, top - 4, x + 10, top - 10, q.hi, 2); p.line(x - 4, top - 6, x - 2, top, q.rim, 2); p.line(x + 7, top - 9, x + 9, top - 4, q.rim, 2); }   // a new plate on his shoulder
      limb(p, [sh[0] - 3, sh[1]], far, young ? L.dark : L.cloth2, 3); hand(p, far);
    });
    s.layer(function (p) {   // legs
      var a = CX - 3 - step, b = CX + 3 + step, y = ground;
      if (skirt) {
        p.rect(a - 1, y - 2, 4, 2, L.dark); p.rect(b - 1, y - 2, 4, 2, L.skin);
        p.poly([[x - 5, hip - 1], [x + 5, hip - 1], [CX + 7 + Math.abs(step) * 0.5, y - 2], [CX - 7 - Math.abs(step) * 0.5, y - 2]], L.legs); p.poly([[x - 5, hip - 1], [x - 2, hip - 1], [CX - 3, y - 2], [CX - 7 - Math.abs(step) * 0.5, y - 2]], L.legs2);
        for (var n = 0; n < 7; n++) p.rect(CX - 4 + n * 4 % 10, hip + 1 + n % 3 * 2.4, 2, 1, n % 2 ? '#ffd98a' : '#8fd0e8'); p.rect(CX - 7, y - 3, 14, 1, '#ffd98a');
      } else {
        limb(p, [x - 2, hip], [a, y - 3], L.legs2, 4); p.rect(a - 1, y - 3, 5, 3, L.dark); limb(p, [x + 2, hip], [b, y - 3], L.legs, 4); p.rect(b - 1, y - 3, 5, 3, L.skin);
        if (!young) p.poly([[x - 6, hip - 2], [x + 6, hip - 2], [x + 6, hip + 3], [x - 6, hip + 3]], '#8a4a3a');   // a short sarong over his trousers
      }
    });
    s.layer(function (p) {   // the shirt, and a sash in their side's colour
      p.poly([[x - 6, top], [x + 6, top], [x + 6, hip], [x - 6, hip]], L.cloth); p.poly([[x - 6, top], [x - 3, top], [x - 3, hip], [x - 6, hip]], L.cloth2);
      if (young) { p.rect(x - 1, top, 4, 3, L.skin); p.rect(x - 6, top, 2, 3, L.dark); p.rect(x + 5, top, 2, 3, L.skin); }
      else { p.rect(x + 1, top, 2, hip - top - 2, skirt ? '#ffe0b0' : '#8a7448'); if (skirt) [2, 5].forEach(function (y) { p.px(x - 1, top + y, '#ffd98a'); p.px(x + 4, top + y + 1, '#ffd98a'); }); }
      p.rect(x - 6, hip - 2, 12, 3, band); p.rect(x - 6, hip, 12, 1, bandLow);
    });
    s.layer(function (p) {   // the head
      p.rect(hx - 2, hy + 4, 5, 3, L.dark); p.ell(hx, hy, 6, 5.6, L.skin); p.ell(hx - 3, hy + 1, 2.4, 3.6, L.dark); p.rect(hx - 3, hy, 2, 2, L.skin);
      function eye(ex) { if (shut) { p.rect(ex - 1, hy + 1, 3, 1, E); } else { p.rect(ex, hy - 1, 2, 3, E); p.px(ex, hy - 1, '#fff6e0'); } }
      eye(hx + 1); eye(hx + 4);
      if (glad) p.rect(hx + 1, hy + 3, 4, 2, '#7a3038'); else if (hide) p.ell(hx + 3, hy + 4, 1.4, 1, '#5a2830');
      if (kind === 'paklong') {   // a batik headcloth with its knot, and a grey moustache
        p.poly([[hx - 6, hy - 1], [hx - 6, hy - 4], [hx - 2, hy - 8], [hx + 4, hy - 7], [hx + 6, hy - 3]], '#8a4632'); p.line(hx - 6, hy - 2, hx + 6, hy - 3, '#5f2c22', 2); p.poly([[hx - 5, hy - 5], [hx - 10, hy - 8], [hx - 9, hy - 3]], '#a85a3e'); [[-3, -5], [0, -6], [3, -5]].forEach(function (v) { p.px(hx + v[0], hy + v[1], '#ffd98a'); });
        if (!glad) p.rect(hx + 1, hy + 3, 5, 1, '#e6e2da'); p.rect(hx + 1, hy + 2, 5, 1, '#f7f4ee'); p.rect(hx - 5, hy + 1, 2, 3, '#d5d0c6');
      } else if (kind === 'makteh') {   // dark hair in a bun, and the hat
        p.ell(hx - 6, hy + 3, 2.4, 2.6, '#33222a'); p.rect(hx - 6, hy - 2, 2, 4, '#33222a'); p.rect(hx - 6, hy - 3, 12, 1, '#33222a');
        p.poly([[hx - 12, hy - 2], [hx, hy - 11], [hx + 12, hy - 2]], '#e0bd74'); p.poly([[hx - 9, hy - 3], [hx, hy - 10], [hx - 1, hy - 3]], '#f6dfa0'); p.rect(hx - 12, hy - 2, 25, 1, '#a67c3f'); p.line(hx + 1, hy - 9, hx + 6, hy - 3, '#c49a52'); p.rect(hx - 7, hy - 4, 15, 1, band);
      } else {   // short hair that stands up, and a headband
        p.poly([[hx - 6, hy + 2], [hx - 6, hy - 4], [hx - 4, hy - 8], [hx - 1, hy - 6], [hx + 1, hy - 9], [hx + 3, hy - 6], [hx + 6, hy - 7], [hx + 6, hy - 3], [hx - 2, hy - 3]], '#2c1e26'); p.px(hx - 2, hy - 6, '#6a4a52'); p.px(hx + 2, hy - 6, '#6a4a52'); p.rect(hx - 6, hy - 3, 12, 2, band); p.line(hx - 6, hy - 2, hx - 9, hy, band);
      }
    });
    s.layer(function (p) {   // the near arm, and what it holds or carries
      if (work) mallet(p, near, down ? 0.93 : -0.62, down ? 0.36 : -0.78);
      limb(p, [sh[0] + 3, sh[1]], near, young ? L.skin : L.cloth, 3);
      if (!young) { var k = 0.62; p.line(near[0], near[1], near[0] + (sh[0] + 3 - near[0]) * (1 - k), near[1] + (sh[1] - near[1]) * (1 - k), L.skin, 2); }
      hand(p, near);
      if (pose === 'walk' && kind === 'makteh') { p.poly([[x + 2, top + 5], [x + 15, top + 5], [x + 13, top + 12], [x + 4, top + 12]], '#a8743f'); for (var n = 0; n < 4; n++) p.rect(x + 4 + n * 3, top + 6, 1, 6, '#6f4726'); p.rect(x + 2, top + 5, 13, 1, '#e0b46c'); [4, 7, 10].forEach(function (a, i) { p.line(x + a, top + 4, x + a + 1, top + 1 + i % 2, '#cfd8e4'); }); }   // a basket of nails
      if (pose === 'stand' && kind === 'paklong') { mallet(p, [near[0], near[1]], 0.2, 0.7); hand(p, near); }
    });
    return s.c;
  }

  LC.MobaArt.add({ poses: {}, draw: null, portrait: null, props: {}, height: {}, icons: {
    // Mak Teh under her hat, with a mallet: the button that calls them
    kampung: function (p) {
      p.ell(9, 13, 5.6, 5.4, '#c98d62'); p.rect(3, 9, 2, 6, '#33222a'); p.rect(7, 11, 2, 3, '#2a1a22'); p.rect(11, 11, 2, 3, '#2a1a22'); p.px(7, 11, '#fff6e0'); p.px(11, 11, '#fff6e0'); p.rect(8, 16, 3, 1, '#7a3038'); p.rect(4, 18, 10, 3, '#c4607e');
      p.poly([[0, 9], [9, 0], [18, 9]], '#e0bd74'); p.poly([[3, 8], [9, 1], [8, 8]], '#f9e6ad'); p.rect(0, 8, 19, 2, '#a67c3f');
      p.line(12, 21, 18, 13, '#c08a55', 2); p.line(14, 10, 21, 15, '#7a4a30', 5); p.line(15, 9, 21, 13, '#c08055', 1);
    },
    perisai: function (p) { p.poly([[11, 0], [20, 4], [20, 13], [11, 21], [2, 13], [2, 4]], '#d9a945'); p.poly([[11, 3], [17, 6], [17, 12], [11, 18], [5, 12], [5, 6]], '#5f8299'); p.poly([[11, 3], [11, 18], [5, 12], [5, 6]], '#a9cbdc'); p.poly([[11, 7], [14, 10], [11, 14], [8, 10]], '#fbe08c'); }
  }, count: 124, paint: function* (add) {
    var k, n, team, kind, q;
    for (team = 0; team < 2; team++) {
      for (k = 0; k < 3; k++) for (n = 0; n < 3; n++) { add('perisai' + team + '_' + k + n, plate(team, k, n), SIZE[k][1] + EDGE); yield; }
      add('kampung' + team, house(team), 69);
      for (kind of KINDS) for (q of [['stand', 2], ['walk', 4], ['work', 2], ['hide', 1], ['glad', 2]]) for (n = 0; n < q[1]; n++) { add(kind + team + '_' + q[0] + n, villager(team, kind, q[0], n), G); yield; }
    }
    add('scaffold', scaffold(), 59);
    for (k = 0; k < 3; k++) { for (n = 0; n < 6; n++) add('asap' + k + n, smoke(k, n), 20); add('serpai' + k, chip(k), 6); yield; }
    for (k = 0; k < 7; k++) { add('serpih0' + k, scrap(0, k), 8); add('serpih1' + k, scrap(1, k), 8); }
  } });
  LC.MobaArt.kampung = KINDS;
})(window.LC);
