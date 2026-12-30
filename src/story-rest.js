/* The last people of the story in the heroes' style: the ones who were part of a bigger picture (in a boat, on a bench, behind a
 * stall, up a palm tree, on the stands of the arena), and the big faces of the talks. Everybody else: story-folk.js. You: story-you.js.
 * REST lists them all. They go through Art.FOLK, so whoever paints the old picture gets this one. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var Art = LC.Art, F = LC.StoryFolk, GOLD = '#e9c46a', GOLD2 = '#ffe59a', OUT = '#181425', E = '#2a1a22';

  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function size(p, w, h) { var own = p.ctx.canvas; own.width = p.w = w; own.height = p.h = h; p.outline = function () {}; }
  function layer(p, fn, out) {   // painted by itself, with its own outline
    var c = canvas(p.w, p.h), q = new Art.Painter(c.getContext('2d', { willReadFrequently: true }), p.w, p.h, 11); fn(q); if (out !== false) q.outline(out || OUT); p.ctx.drawImage(c, 0, 0);
  }
  // somebody, with the middle of their feet at (x, y). cut: so many pixels of them, from below, are not seen
  function put(p, c, x, y, cut, flip) {
    var h = c.height - (cut || 0), g = p.ctx; if (h < 1) return;
    g.save(); g.translate(Math.round(x), Math.round(y) - h); if (flip) g.scale(-1, 1); g.drawImage(c, 0, 0, c.width, h, -Math.round(c.width / 2), 0, c.width, h); g.restore();
  }
  function rest(key, draw) { Art.FOLK[key] = { draw: draw }; }
  function look(k) { return F.looks[k]; }
  function villager(v) { return F.whole(LC.VILLAGERS[v].look, v); }
  function as(L, more) { return Object.assign({}, L, more); }

  // ------------------------------------------------------------------ the big faces of the talks, as large as the heroes' own (24 x 24)
  function face(key, L) { rest(key, function (p) { size(p, 24, 24); var q = typeof L === 'function' ? L() : L; p.ctx.drawImage(q.getContext ? q : F.face(q), 0, 0); }); }
  face('bongsu_face', function () { var c = canvas(24, 24); LC.MobaCast.heroes.bongsu.face().put(c.getContext('2d'), 0, 0); return c; });   // she is one of the twenty
  face('bongsu_face9', function () { return as(look('bongsu9w_0'), { stern: 1, back: null }); });
  face('sulung_face', function () { return look('sulung9_0'); });
  face('puteri_face9', function () { return look('puteri9_0'); });
  face('awang_face9', { skin: '#a8a898', hair: '#1a1210', style: 'short', shirt: '#2a4a6a', noBlush: true, eye: '#ffffff', stern: 1 });
  face('maklampir_face', function () { return LC.MobaArt.face('lampai'); });   // and so is she
  face('kayangan_face', { skin: '#e8c8a0', hair: '#f4f4f4', style: 'loose', shirt: '#f6f2e4', beard: '#ffffff', brows: '#ffffff', hat: 'crown', hatColor: '#f0b43c', jewel: '#7fd8f0' });

  // ------------------------------------------------------------------ Nenek asleep on her bench (Chapter 6), under a batik cloth
  rest('pangkin_nenek', function (p) {
    size(p, 42, 28); var g = p.ctx, L = villager('nenek'), c = F.picture(as(L, { gear: null, stand: 'easy' }), { blink: 1, m: '' });
    layer(p, function (q) {
      q.rect(3, 23, 3, 5, '#8a7030'); q.rect(36, 23, 3, 5, '#8a7030'); q.rect(1, 19, 40, 4, '#c8b060'); q.rect(1, 19, 40, 1, '#ecd48c'); for (var x = 4; x < 40; x += 4) q.rect(x, 20, 1, 3, '#a08840');
    });
    layer(p, function (q) { q.ell(8, 17, 7, 3, '#f4efe2'); q.line(3, 18, 12, 18, '#cfc6b2'); });
    g.save(); g.translate(5, 20); g.rotate(-Math.PI / 2); g.drawImage(c, 0, 0, c.width, c.height, 0, -3, c.width, c.height); g.restore();
    layer(p, function (q) {
      q.poly([[18, 11], [24, 8], [33, 9], [39, 13], [40, 20], [17, 20]], '#4a3488'); q.poly([[18, 12], [24, 9], [33, 10], [38, 13], [30, 13], [20, 15]], '#6a52b0'); q.line(17, 19, 40, 19, '#33225f', 2);
      for (var i = 0; i < 14; i++) q.px(20 + (i * 7) % 18, 12 + (i * 5) % 7, i % 3 ? GOLD : GOLD2); q.line(18, 11, 18, 19, GOLD);
    });
    [[20, 4], [25, 2], [29, 5]].forEach(function (u, i) { p.rect(u[0], u[1], 1 + i % 2, 1, i ? '#d8b0ff' : '#b08ae0'); });   // a little violet wisp of the curse
  });

  // ------------------------------------------------------------------ a padian of Kampong Ayer: she sells from her boat
  var PADIAN = { woman: 1, skin: '#a8714a', hair: '#1a1210', style: 'bun', shirt: '#3a7ab8', shirt2: '#2a5a90', bottom: '#8a3a5a', hat: 'terendak', long: true, trim: GOLD2, mood: 'glad', size: 0.62 };
  [0, 1].forEach(function (f) {
    rest('padian_' + f, function (p) {
      size(p, 46, 32); var g = 30;
      put(p, F.picture(PADIAN, { n: [10, 5], r: [6, 3], f: f }), 21, g - 4, 4);
      layer(p, function (q) { q.line(26, 13 + f, 37 + f * 2, 28, '#8a5a34', 2); q.line(26, 13 + f, 34 + f * 2, 24, '#c98f5a'); q.poly([[35 + f * 2, 25], [38 + f * 2, 24], [41 + f * 2, 30], [37 + f * 2, 30]], '#c98f5a'); });
      layer(p, function (q) { [[8, '#5fa84a', '#e0563c'], [33, '#f0c040', '#8fc24a']].forEach(function (b) { [[-3, 0], [0, -1], [3, 0]].forEach(function (u, i) { q.ell(b[0] + u[0], 19 + u[1], 2.2, 2, i % 2 ? b[2] : b[1]); }); q.poly([[b[0] - 6, 20], [b[0] + 6, 20], [b[0] + 4, 25], [b[0] - 4, 25]], '#c98f4e'); q.line(b[0] - 6, 20, b[0] + 6, 20, '#efc27a'); q.line(b[0] - 4, 23, b[0] + 4, 23, '#9a6830'); }); });
      layer(p, function (q) { q.poly([[1, 21], [7, 24], [39, 24], [45, 21], [39, 30], [7, 30]], '#7a4c2c'); q.line(5, 24, 41, 24, '#b07a48', 2); q.line(9, 28, 37, 28, '#54301f'); });
      p.rect(2, 30, 42, 1, 'rgba(220,240,255,0.6)'); p.rect(7, 31, 32, 1, 'rgba(220,240,255,0.35)');
    });
  });

  // ------------------------------------------------------------------ the travelling merchant of the mine, behind his table
  rest('gema_merchant', function (p) {
    size(p, 38, 40);
    layer(p, function (q) { q.poly([[6, 14], [12, 11], [15, 14], [15, 31], [5, 31]], '#7a5a3a'); q.line(7, 18, 14, 18, '#a8804e'); q.line(7, 23, 14, 23, '#a8804e'); q.rect(8, 9, 5, 4, '#b04a3a'); });   // the pack on his back
    put(p, F.picture({ skin: '#b0764e', hair: '#2a1e1a', style: 'short', shirt: '#397175', shirt2: '#28575a', bottom: '#4a3a34', hat: 'terendak', long: true, sash: '#c8983a', moustache: '#2a1e1a', curl: 1, mood: 'glad' }, { n: [11, 3], r: [8, 6] }), 19, 34);
    layer(p, function (q) { q.rect(3, 33, 3, 7, '#54301f'); q.rect(32, 33, 3, 7, '#54301f'); q.rect(1, 28, 36, 4, '#a0704e'); q.rect(1, 28, 36, 1, '#d8a878'); q.poly([[3, 32], [35, 32], [35, 36], [30, 38], [24, 36], [18, 38], [12, 36], [7, 38], [3, 36]], '#8a2f3a'); q.line(3, 33, 35, 33, GOLD); });
    layer(p, function (q) { q.ell(6, 26, 3.4, 3, '#b4653a'); q.rect(4, 22, 5, 2, '#d98a56'); });
    layer(p, function (q) { q.poly([[28, 27], [30, 21], [32, 23], [34, 21], [36, 27]], '#4fae9a'); q.line(30, 22, 30, 26, '#c8fff0'); q.px(34, 23, '#ffffff'); });
    layer(p, function (q) { q.ell(25, 27, 2.4, 1.6, GOLD); q.px(24, 26, '#ffffff'); });
  });

  // ------------------------------------------------------------------ Sang Kelembai, the giantess whose words turn you to stone. The heroes' face, much larger
  function kelembai(p, f) {
    size(p, 62, 60); var y = f, x = 33, h = 22 + y;   // (x, h): the middle of her face
    p.ell(31, 57, 27, 3, 'rgba(18,14,24,0.5)');
    layer(p, function (q) { q.line(41, 36 + y, 52, 41 + y, '#5a5367', 7); q.ell(53, 41 + y, 4, 3.6, '#8d7a78'); });   // the far arm
    layer(p, function (q) {
      q.poly([[14, 38 + y], [21, 30 + y], [42, 30 + y], [49, 39 + y], [55, 57], [5, 57]], '#5f586e'); q.poly([[14, 38 + y], [21, 30 + y], [25, 31 + y], [18, 57], [5, 57]], '#474155'); q.poly([[34, 40], [44, 38 + y], [49, 57], [30, 57]], '#7a728a');
      q.line(9, 53, 52, 53, '#ad80ab', 2); for (var i = 0; i < 9; i++) q.rect(11 + i * 5, 55, 2, 1, i % 2 ? GOLD : '#c8a0c8');   // batik along the hem
      q.poly([[16, 34 + y], [22, 31 + y], [48, 47], [47, 52], [42, 51]], '#7c4f92'); q.line(20, 33 + y, 46, 48, '#b98ac4', 2); [[24, 37], [31, 41], [38, 45]].forEach(function (u) { q.rect(u[0], u[1] + y, 2, 2, GOLD); });   // her selendang
      q.poly([[10, 47], [15, 44], [18, 50], [13, 54]], '#8f8b99'); q.line(12, 48, 15, 46, '#c3bfcc'); q.poly([[47, 43], [51, 47], [49, 51]], '#8f8b99');   // stone grows on her
    });
    layer(p, function (q) { q.ell(x + 1, h + 1, 11, 10, '#a58e88'); q.rect(x - 3, h + 10, 9, 3, '#7d6a68'); });
    layer(p, function (q) {   // the cloth over her hair, down on the shoulders
      q.poly([[x - 15, h + 7], [x - 17, h - 5], [x - 12, h - 15], [x - 2, h - 19], [x + 8, h - 17], [x + 15, h - 10], [x + 17, h - 3], [x + 13, h - 4], [x + 9, h - 8], [x, h - 9], [x - 5, h - 3], [x - 5, h + 5], [x, h + 10], [x + 9, h + 11], [x + 15, h + 6], [x + 16, h + 13], [x + 7, h + 18], [x - 8, h + 18], [x - 17, h + 14]], '#4d5361');
      q.poly([[x - 15, h + 7], [x - 17, h - 5], [x - 13, h - 12], [x - 11, h - 2], [x - 11, h + 8], [x - 5, h + 14], [x + 4, h + 18], [x - 8, h + 18], [x - 17, h + 14]], '#363b49'); q.line(x - 8, h - 13, x + 7, h - 15, '#8a92a4', 2); q.line(x - 2, h + 13, x + 13, h + 12, '#7f8799');
      q.line(x - 3, h - 9, x + 9, h - 9, GOLD, 1); q.poly([[x - 4, h - 17], [x + 1, h - 18], [x + 3, h - 15], [x - 2, h - 13]], '#8f8b99'); q.px(x, h - 16, '#d8d4e0'); q.line(x - 13, h + 2, x - 10, h + 6, '#8f8b99'); q.ell(x - 5, h + 7, 2, 2, GOLD); q.px(x - 6, h + 6, '#ffffff');
    });
    p.ell(x + 2, h + 1, 9, 7.6, '#a58e88'); p.line(x + 3, h - 6, x + 9, h - 5, '#cbb6ac', 2); p.rect(x - 3, h + 7, 9, 2, '#8d7772');   // her face, as the heroes have it
    [x + 1, x + 8].forEach(function (u) { p.rect(u, h - 2, 3, 6, E); p.rect(u, h - 2, 3, 2, '#62d8b0'); p.px(u, h - 2, '#eafff6'); }); p.line(x - 1, h - 5, x + 3, h - 4, '#4a3a44', 2); p.line(x + 8, h - 4, x + 11, h - 5, '#4a3a44', 2);
    p.rect(x + 4, h + 5, 5, f ? 2 : 1, '#5a3240'); p.line(x - 4, h + 2, x - 2, h + 5, '#7d6a68'); p.line(x - 2, h + 5, x - 3, h + 7, '#7d6a68'); p.px(x + 12, h + 2, '#7d6a68');   // cracks
    layer(p, function (q) { q.line(17, 38 + y, 21, 46 + y, '#756c84', 8); q.line(21, 46 + y, 31, 48 + y, '#756c84', 7); q.rect(28, 44 + y, 3, 8, GOLD); q.ell(34, 48 + y, 4.4, 4, '#a58e88'); q.line(36, 46 + y, 40, 46 + y, '#a58e88', 2); q.line(37, 49 + y, 40, 50 + y, '#8d7a78', 2); q.line(16, 37 + y, 18, 42 + y, '#9a92aa', 2); });
  }
  rest('sang_kelembai_0', function (p) { kelembai(p, 0); }); rest('sang_kelembai_1', function (p) { kelembai(p, 1); });

  // ------------------------------------------------------------------ the race boats of Kampong Ayer: five at the paddles, in white. teamBoat gives a crew its colour
  var STROKES = [{ l: 0, n: [9, 5], r: [6, 1], o: [3, 6] }, { l: 4, n: [12, 5], r: [10, 1], o: [7, 7] }, { l: 1, n: [8, 7], r: [6, 2], o: [0, 8] }, { l: -4, n: [4, 6], r: [2, 1], o: [-6, 5] }, { l: -1, n: [8, 2], r: [6, -2], o: [4, 3] }];   // rest, catch, pull, lift, recover. o: where the blade is
  var CREW = ['#e8b48a', '#d49c72', '#eebf96', '#d8a27a', '#e8b48a'].map(function (skin, i) { return { skin: skin, hair: '#4a3a3a', style: ['short', 'bowl', 'spiky', 'short', 'bowl'][i], shirt: '#f6f2ea', shirt2: '#d8d2c6', bottom: '#d8d2c6', size: 0.62, noBlush: true, mood: 'glad' }; });
  STROKES.forEach(function (s, f) {
    rest('perahu_race_boat_' + f, function (p) {   // the place at the bow is for the captain (UIBarunaiActivities.js)
      size(p, 88, 38); var seats = [11, 23, 35, 47, 59];
      seats.forEach(function (x, i) { put(p, F.picture(CREW[i], { l: s.l, b: 2, n: s.n, r: s.r, m: f ? 'fight' : 'glad' }), x, 24, 5); });
      layer(p, function (q) { q.poly([[1, 20], [9, 23], [74, 23], [87, 17], [78, 30], [11, 30]], '#c98a62'); q.line(6, 23, 78, 22, '#fff2cf', 2); q.line(12, 28, 75, 28, '#a4684a'); q.px(84, 19, '#ffffff'); });
      seats.forEach(function (x) { p.line(x + 5 + s.l / 2, 19, x + 4 + s.o[0], 26 + s.o[1], '#7a4a26'); p.line(x + 6 + s.l / 2, 19, x + 5 + s.o[0], 26 + s.o[1], '#d89a5c'); });
      layer(p, function (q) { seats.forEach(function (x) { q.rect(x + 3 + s.o[0], 26 + s.o[1] - 2, 3, 4, '#f0c890'); }); });
    });
  });

  // the boat of one crew: its colour on the hull and on the shirts, not on the faces. -> the name of its pictures, without the number of the stroke
  F.teamBoat = function (scene, color) {
    var name = 'perahu_team_' + color.toString(16) + '_', team = [color >> 16 & 255, color >> 8 & 255, color & 255], hull = { 'c98a62': 0.86, 'fff2cf': 1.25, 'a4684a': 0.62 };
    STROKES.forEach(function (s, f) {
      if (scene.textures.exists(name + f)) return;
      var src = scene.textures.get('perahu_race_boat_' + f).getSourceImage(), c = canvas(src.width, src.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0);
      var im = g.getImageData(0, 0, c.width, c.height), d = im.data;
      for (var i = 0; i < d.length; i += 4) {
        if (!d[i + 3]) continue; var hi = Math.max(d[i], d[i + 1], d[i + 2]), lo = Math.min(d[i], d[i + 1], d[i + 2]), k = hull[(d[i] << 16 | d[i + 1] << 8 | d[i + 2]).toString(16)];
        if (!k && hi > 150 && hi - lo < 24 && !(d[i] === 255 && d[i + 1] === 248)) k = hi / 255;   // white cloth. (255, 248, 238) is the light in an eye
        if (k) for (var j = 0; j < 3; j++) d[i + j] = Math.min(255, Math.round(k > 1 ? team[j] + (255 - team[j]) * 0.55 : team[j] * k));
      }
      g.putImageData(im, 0, 0); scene.textures.addCanvas(name + f, c);
    });
    return name;
  };

  // ------------------------------------------------------------------ the crowd on the stands of Gelanggang Rimba: sitting, clapping, both arms up, one arm up
  var CROWD = [
    { skin: '#c48762', shirt: '#548c73', hat: 'songkok', samping: null }, { skin: '#e7ae79', shirt: '#a3585d', hat: 'tudung', hatColor: '#e9b66b' }, { skin: '#a96850', shirt: '#ba824e', hat: 'tanjak', hatColor: '#8a4f8c', samping: null },
    { skin: '#d49c72', shirt: '#616f9f', hair: '#2f242e', style: 'short' }, { skin: '#aa7459', shirt: '#985f9b', hat: 'tudung', hatColor: '#e4d0b1' }, { skin: '#e2a877', shirt: '#648b43', hat: 'terendak' }, { skin: '#bc805a', shirt: '#9c584b', hat: 'semutar', hatColor: '#488677', beard: '#3a2a2a' }
  ], SITS = [{ n: [5, 8], r: [7, 8] }, { n: [9, 3], r: [10, 2], m: 'glad' }, { n: [-7, -13], r: [9, -13], m: 'laugh' }, { n: [10, -10], r: [-4, 8], m: 'glad' }];
  CROWD.forEach(function (L, i) {
    var q = as(L, { size: 0.52, bottom: '#45343e' }); SITS.forEach(function (s, pose) { rest('arena_villager_' + i + '_' + pose, function (p) { var c = F.picture(q, s); size(p, c.width, c.height - 4); put(p, c, p.w / 2, p.h, 4); }); });
  });

  // ------------------------------------------------------------------ hiding from Senah (Chapter 14). base: the picture they hide in, as it is now
  function hidden(key, base, draw) {
    rest(key, function (p) { var t = LC.game.textures, src = t.exists(base) ? t.get(base).getSourceImage() : canvas(32, 40); size(p, src.width, src.height); p.ctx.drawImage(src, 0, 0); draw(p, src.width, src.height, src); });
  }
  hidden('senah_palm_jusoh', 'palm', function (p, w, h) { put(p, F.picture(as(look('npc14_jusoh_0'), { gear: null, size: 0.5 }), { n: [8, 1], r: [8, 4], f: [[4, 3], [7, 5]], l: 2, m: 'sad' }), w / 2 - 3, h * 0.28 + 20); });
  hidden('senah_reban_bahar', 'reban', function (p, w, h) {
    var c = F.picture(as(look('npc14_bahar_0'), { size: 0.5 }), {}); p.ctx.save(); p.ctx.beginPath(); p.ctx.rect(w / 2 - 8, 0, 17, Math.round(h * 0.55) + 6); p.ctx.clip(); put(p, c, w / 2, h * 0.55 + c.height - 7); p.ctx.restore();
    p.line(w / 2 + 4, h * 0.55 - 5, w / 2 + 6, h * 0.55 - 8, '#f4f0e8');   // a feather
  });
  hidden('senah_pisang_amin', 'banana', function (p, w, h, src) {   // behind the trunk, which is much too thin for him
    put(p, F.picture(as(look('npc14_amin_0'), { size: 0.66 }), { m: 'sad' }), w / 2 + 1, h - 1); p.ctx.drawImage(src, 0, 0);
  });
  var generate = Art.generate;
  Art.generate = function (scene, sheet) { generate(scene, sheet); ['senah_palm_jusoh', 'senah_reban_bahar', 'senah_pisang_amin'].forEach(function (k) { Art.make(scene, k, 1, 1); }); };   // once more, when the trees have their last look

  // ------------------------------------------------------------------ the family portrait in Maya's house (Chapter 19): her face is scratched out
  rest('potret19', function (p) {
    size(p, 38, 32); p.rect(0, 0, 38, 31, '#c4922f'); p.rect(0, 0, 38, 1, '#ffe59a'); p.rect(1, 1, 36, 29, '#9a6e1e'); p.rect(2, 2, 34, 27, '#e8dcc0'); p.rect(2, 20, 34, 9, '#cbb88e'); p.rect(0, 31, 38, 1, '#6a4a2a');
    p.ctx.save(); p.ctx.beginPath(); p.ctx.rect(2, 2, 34, 27); p.ctx.clip();
    [['npc19_hashim_0', 14, 25], ['npc19_rokiah_0', 25, 25], ['npc19_khalid_0', 8, 33]].forEach(function (u) { put(p, F.picture(as(look(u[0]), { size: 0.56, gear: null, stand: 'easy' }), { m: '' }), u[1], u[2]); });
    put(p, F.picture({ skin: '#e8dcc0', hair: '#1a1216', style: 'loose', woman: 1, shirt: '#f6f2ec', shirt2: '#dcd6cc', bottom: '#dcd6cc', noBlush: true, size: 0.56, stand: 'clasp' }, { blink: 1, m: '' }), 30, 33); p.ctx.restore();
    [[28, 14, 34, 22], [34, 14, 28, 21], [30, 12, 33, 23], [27, 18, 35, 17]].forEach(function (l) { p.line(l[0], l[1], l[2], l[3], '#7a6a5a'); }); p.rect(33, 26, 3, 1, '#c8a060');   // a comb in her hand
  });
})(window.LC);
