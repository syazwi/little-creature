/* Little Creature's people in the story, drawn like the heroes of Lima Pendekar: the same body, face and outline (LC.MobaCast.human),
 * at the size the heroes have in the story (story-art.js). Everybody keeps the clothes they always had: a "look" is the same list as
 * before (skin, hair, hat, shirt, bottom, beard ... : art-folk.js and LC.VILLAGERS), and dress() turns it into what the painter needs.
 * More a look can say here: woman, child, build ('broad', 'tall'), gear (what they hold: GEAR), stand (how they hold themselves: STANDS),
 * samping, long (sleeves), size. You yourself: story-you.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var Art = LC.Art, K = LC.MobaCast, P = LC.MobaArt.pen, X = K.wear, W = P.W, H = P.H, CX = P.CX, FLOOR = P.FLOOR, E = '#2a1a22', INK = '#181425', mix = Art.folkMix;
  var GOLD = '#e9c46a', GOLD2 = '#ffe59a', GOLD3 = '#a8741e', ST = [[-4, 0], [4, 0]];

  function light(c, k) { return mix(c, '#ffffff', k === undefined ? 0.28 : k); }
  function dark(c, k) { return mix(c, '#20102a', k === undefined ? 0.3 : k); }
  function lum(c) { return [1, 3, 5].reduce(function (a, i, j) { return a + parseInt(c.substr(i, 2), 16) * [0.3, 0.59, 0.11][j]; }, 0) / 255; }
  function pick(L) { var s = (L.skin || '') + (L.shirt || '') + (L.hair || '') + (L.bottom || ''), h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }

  // ------------------------------------------------------------------ hair
  function hairOf(h) { h = h || '#3e2731'; if (lum(h) < 0.16) h = mix(h, '#4a3040', 0.75); return { a: dark(h, 0.38), b: h, c: lum(h) > 0.6 ? '#ffffff' : mix(h, '#c08a6a', 0.35) }; }
  var CUTS = {
    short: [function (p, x, y, T) { p.ell(x - 1, y - 1.6, 7.8, 7.2, T.a); p.rect(x - 8, y - 1, 4, 5, T.a); }, function (p, x, y, T) {
      p.poly([[x - 9, y + 2], [x - 9, y - 4], [x - 5, y - 9], [x + 1, y - 10], [x + 6, y - 8], [x + 8, y - 3], [x + 6, y - 2], [x + 2, y - 4], [x - 2, y - 3], [x - 4, y + 2]], T.b); p.line(x - 3, y - 8, x + 3, y - 8, T.c); p.line(x - 7, y - 1, x - 7, y - 4, T.a);
    }],
    bowl: [function (p, x, y, T) { p.ell(x - 1, y - 2, 8.2, 7.4, T.a); p.rect(x - 9, y - 1, 5, 5, T.a); }, function (p, x, y, T) {
      p.poly([[x - 9, y + 3], [x - 9, y - 4], [x - 5, y - 9], [x + 1, y - 10], [x + 7, y - 7], [x + 9, y - 2], [x + 8, y - 1], [x + 4, y - 2], [x, y - 3], [x - 4, y], [x - 5, y + 4]], T.b); p.line(x - 3, y - 8, x + 3, y - 5, T.c, 2); p.line(x - 7, y - 5, x - 4, y - 3, T.c);
    }],
    spiky: [function (p, x, y, T) { p.poly([[x - 6, y + 4], [x - 9, y + 3], [x - 8, y], [x - 11, y - 2], [x - 8, y - 4], [x - 10, y - 8], [x - 6, y - 7], [x - 6, y - 11], [x - 2, y - 9], [x, y - 13], [x + 2, y - 9], [x + 5, y - 11], [x + 6, y - 7], [x + 9, y - 7], [x + 7, y - 2]], T.a); }, function (p, x, y, T) {
      p.poly([[x - 7, y + 2], [x - 7, y - 4], [x - 4, y - 9], [x + 3, y - 9], [x + 7, y - 6], [x + 8, y - 2], [x + 5, y - 4], [x + 3, y - 2], [x + 1, y - 4], [x - 2, y - 1], [x - 4, y + 2]], T.b); p.line(x - 3, y - 7, x + 2, y - 7, T.c);
    }],
    bald: [function (p, x, y, T, C) { p.ell(x - 0.6, y - 1.6, 7.8, 7.4, C.skin); p.rect(x - 8, y - 2, 4, 6, T.b); }, function (p, x, y, T, C) { p.ell(x - 0.4, y - 5, 7, 4.4, C.skin); p.line(x - 1, y - 8, x + 3, y - 7, C.light, 2); p.rect(x - 8, y - 3, 3, 6, T.b); p.line(x - 8, y - 3, x - 8, y + 2, T.a); }]
  };
  CUTS.long = CUTS.loose = CUTS.bun = null;   // worn long: X.fringe and X.longHair
  function cutOf(L) {
    if (L.style) return L.style;
    if (L.hat === 'bun') return 'bun';
    if (L.hat === 'flower') return 'loose';
    if (L.beard && lum(L.hair || '#000000') > 0.55) return 'bald';
    return ['short', 'bowl', 'short', 'spiky', 'bowl', 'short'][pick(L) % 6];
  }

  // ------------------------------------------------------------------ what they wear on their heads. (x, y): the middle of the face
  function wound(p, x, y, c, q) {   // a cloth round the head, with its knot behind
    var k = Math.round((q.hs || 0) * 0.5), d = dark(c), l = light(c);
    p.line(x - 9, y - 5, x - 13 - k, y - 3, c, 2); p.line(x - 9, y - 4, x - 12 - k, y + 1, d, 2);
    p.poly([[x - 9, y - 3], [x - 9, y - 7], [x - 5, y - 10], [x + 2, y - 10], [x + 7, y - 8], [x + 8, y - 4]], c); p.line(x - 8, y - 4, x + 7, y - 5, d); p.line(x - 6, y - 8, x + 3, y - 9, l); p.line(x - 7, y - 6, x + 5, y - 7, d);
  }
  function veil(p, x, y, c, q, up) {   // a tudung: over the hair, round the face, and down on the shoulders
    var d = dark(c, 0.26), l = light(c, 0.36), k = Math.round((q.hs || 0) * 0.6);
    p.poly([[x - 9, y + 4], [x - 10, y - 3], [x - 7, y - 9], [x - 1, y - 11], [x + 5, y - 10], [x + 9, y - 6], [x + 10, y - 2], [x + 8, y - 2], [x + 6, y - 4], [x, y - 5], [x - 3, y - 2], [x - 3, y + 3], [x, y + 6], [x + 6, y + 6], [x + 9, y + 3], [x + 10, y + 6], [x + 9, y + 11], [x + 4, y + 14], [x - 5, y + 14], [x - 10 - k, y + 10]], c);   // round the face, and closed under the chin
    if (up) p.poly([[x - 6, y - 8], [x - 5, y - 13], [x - 1, y - 16], [x + 2, y - 11], [x + 5, y - 9]], c);
    p.poly([[x - 9, y + 4], [x - 10, y - 3], [x - 8, y - 7], [x - 7, y - 1], [x - 7, y + 5], [x - 4, y + 9], [x + 2, y + 12], [x + 5, y + 14], [x - 5, y + 14], [x - 10 - k, y + 10]], d); p.line(x - 5, y - 8, x + 4, y - 9, l, 2); p.line(x - 2, y + 7, x + 8, y + 7, l); p.line(x + 1, y + 10, x + 8, y + 9, d); p.rect(x + 3, y + 7, 2, 2, GOLD2);
  }
  var HATS = {
    songkok: function (p, x, y) { p.poly([[x - 8, y - 3], [x - 8, y - 11], [x + 6, y - 12], [x + 8, y - 4]], '#2b2934'); p.line(x - 8, y - 11, x + 6, y - 12, '#55525f'); p.line(x - 8, y - 4, x + 7, y - 5, '#17151c', 2); p.line(x - 7, y - 9, x - 7, y - 5, '#1d1b24'); },
    kopiah: function (p, x, y) { p.poly([[x - 8, y - 3], [x - 8, y - 8], [x - 4, y - 11], [x + 3, y - 11], [x + 7, y - 8], [x + 8, y - 4]], '#f6f1e6'); p.line(x - 8, y - 4, x + 7, y - 5, '#cfc7b4', 2); p.poly([[x - 8, y - 4], [x - 8, y - 8], [x - 5, y - 10], [x - 5, y - 4]], '#ddd6c6'); [[-3, -8], [0, -9], [3, -8], [5, -7]].forEach(function (u) { p.px(x + u[0], y + u[1], '#d8cfba'); }); },
    terendak: function (p, x, y, c, q, L) {
      var n = L.hat === 'nonla', a = n ? '#f4e8bc' : '#edd38c', b = n ? '#d8c890' : '#cdac5c', d = n ? '#b09a60' : '#9c7a3a';
      p.poly([[x - 15, y - 3], [x - 4, y - 14], [x, y - 16], [x + 5, y - 13], [x + 15, y - 4], [x + 8, y - 2], [x - 7, y - 1]], a); p.poly([[x - 15, y - 3], [x - 4, y - 14], [x, y - 16], [x - 3, y - 9], [x - 7, y - 1]], b);
      p.line(x, y - 15, x - 7, y - 2, d); p.line(x, y - 15, x + 1, y - 2, b); p.line(x + 1, y - 15, x + 9, y - 3, b); p.line(x - 15, y - 3, x - 7, y - 1, d); p.line(x - 7, y - 1, x + 8, y - 2, d); p.line(x + 8, y - 2, x + 15, y - 4, d); p.line(x + 2, y - 13, x + 7, y - 8, '#fff6d8');
      p.line(x - 5, y, x + 1, y + 7, '#7a4a3a');   // the cord under the chin
    },
    cap: function (p, x, y) { p.poly([[x - 9, y - 3], [x - 9, y - 7], [x - 5, y - 11], [x + 2, y - 11], [x + 7, y - 8], [x + 8, y - 4]], '#e43b44'); p.poly([[x - 9, y - 3], [x - 9, y - 7], [x - 5, y - 11], [x - 5, y - 4]], '#a8262f'); p.line(x - 3, y - 9, x + 2, y - 10, '#ff8a7e'); p.line(x + 3, y - 4, x + 13, y - 3, '#a8262f', 2); p.rect(x + 2, y - 8, 3, 2, '#fff2da'); },
    headband: function (p, x, y, c, q) { var k = Math.round((q.hs || 0) * 0.6); c = c || '#d8383f'; p.line(x - 9, y - 4, x + 8, y - 5, c, 2); p.line(x - 8, y - 5, x + 7, y - 6, light(c)); p.line(x - 9, y - 4, x - 13 - k, y - 2, c, 2); p.line(x - 9, y - 3, x - 12 - k, y + 2, dark(c), 2); },
    semutar: function (p, x, y, c, q) { wound(p, x, y, c || '#8a3a2a', q); },
    bandana: function (p, x, y, c, q) { wound(p, x, y, c || '#a04447', q); p.px(x - 2, y - 7, '#fff2da'); p.px(x + 3, y - 7, '#fff2da'); },
    tudung: function (p, x, y, c, q) { veil(p, x, y, c || '#e0607e', q); },
    hood: function (p, x, y, c, q, L) { veil(p, x, y, c || '#354b78', q, 1); if (L.trim) { p.line(x - 1, y - 6, x + 7, y - 5, L.trim); p.line(x - 4, y - 2, x - 4, y + 3, L.trim); } },
    ninja: function (p, x, y, c, q) { c = c || '#2b2834'; p.poly([[x - 9, y + 4], [x - 9, y - 4], [x - 5, y - 10], [x + 2, y - 10], [x + 7, y - 7], [x + 8, y - 3], [x - 1, y - 2], [x - 4, y]], c); p.poly([[x - 6, y + 2], [x + 8, y + 3], [x + 6, y + 7], [x - 4, y + 7]], c); p.line(x - 5, y - 8, x + 3, y - 9, light(c, 0.22)); p.line(x - 9, y - 1, x - 13 - (q.hs || 0), y + 1, c, 2); },
    flower: function (p, x, y) { X.flower(p, x - 4, y - 6, '#ff7ab8', GOLD2); },
    bun: function (p, x, y) { p.line(x - 9, y - 11, x - 3, y - 7, GOLD); p.px(x - 10, y - 12, GOLD2); },
    leaf: function (p, x, y) { p.poly([[x - 12, y - 3], [x - 5, y - 10], [x + 1, y - 16], [x + 6, y - 10], [x + 13, y - 3], [x, y - 2]], '#4f9a42'); p.poly([[x - 12, y - 3], [x - 5, y - 10], [x + 1, y - 16], [x - 1, y - 2]], '#33702f'); p.line(x + 1, y - 16, x, y - 3, '#a8e27a'); [[-6, -5], [-4, -8]].forEach(function (u) { p.line(x, y + u[1] + 1, x + u[0], y + u[1] + 4, '#2a5a28'); p.line(x + 1, y + u[1] + 1, x - u[0] + 1, y + u[1] + 4, '#7ac25c'); }); },
    crown: function (p, x, y, c, q, L) { c = c || '#f0b43c'; p.poly([[x - 8, y - 5], [x - 9, y - 11], [x - 5, y - 8], [x - 2, y - 14], [x + 1, y - 9], [x + 5, y - 13], [x + 6, y - 8], [x + 9, y - 10], [x + 8, y - 5]], c); p.line(x - 8, y - 5, x + 8, y - 6, dark(c)); p.line(x - 7, y - 7, x + 7, y - 8, GOLD2); p.rect(x + 2, y - 8, 2, 2, L.jewel || '#e43b44'); p.px(x - 2, y - 14, '#ffffff'); p.px(x + 5, y - 13, '#ffffff'); },
    helmet: function (p, x, y, c, q, L) { c = c || '#8b9bb4'; if (L.crest) { p.poly([[x - 11, y - 1], [x - 12, y - 8], [x - 6, y - 14], [x + 2, y - 14], [x + 4, y - 11], [x - 4, y - 10], [x - 8, y - 5]], L.crest); p.line(x - 10, y - 8, x - 5, y - 12, light(L.crest)); } p.poly([[x - 9, y + 3], [x - 9, y - 4], [x - 5, y - 10], [x + 2, y - 11], [x + 7, y - 8], [x + 8, y - 4], [x - 3, y - 3], [x - 5, y + 3]], c); p.line(x - 5, y - 8, x + 2, y - 9, light(c, 0.5), 2); p.line(x - 4, y - 4, x + 8, y - 4, dark(c), 2); },
    morion: function (p, x, y) { p.poly([[x - 7, y - 5], [x - 6, y - 9], [x - 2, y - 13], [x + 3, y - 13], [x + 6, y - 9], [x + 7, y - 5]], '#c0cbdc'); p.poly([[x - 5, y - 11], [x + 1, y - 17], [x + 6, y - 11]], '#8b9bb4'); p.line(x - 3, y - 10, x + 2, y - 11, '#ffffff', 2); p.poly([[x - 14, y - 8], [x - 7, y - 5], [x + 7, y - 6], [x + 14, y - 9], [x + 8, y - 3], [x - 8, y - 2]], '#a3b1c6'); p.line(x - 13, y - 7, x - 7, y - 3, '#6d7c94'); p.line(x - 7, y - 3, x + 8, y - 4, '#6d7c94'); },
    bunian: function (p, x, y, c) { c = c || '#436b64'; p.poly([[x - 7, y - 5], [x - 6, y - 13], [x + 5, y - 14], [x + 7, y - 6]], c); p.line(x - 5, y - 12, x + 4, y - 13, light(c)); p.line(x - 7, y - 6, x + 7, y - 7, '#e3bc7d', 2); p.poly([[x - 14, y - 4], [x - 7, y - 6], [x + 7, y - 7], [x + 14, y - 5], [x + 8, y - 3], [x - 8, y - 2]], dark(c, 0.15)); },
    turban: function (p, x, y, c, q, L) { c = c || '#f2ece0'; p.poly([[x - 10, y - 3], [x - 11, y - 8], [x - 6, y - 13], [x + 2, y - 14], [x + 8, y - 10], [x + 9, y - 4]], c); p.line(x - 9, y - 5, x + 3, y - 12, dark(c, 0.16)); p.line(x - 4, y - 4, x + 8, y - 9, dark(c, 0.16)); p.line(x - 7, y - 10, x - 1, y - 13, '#ffffff'); p.rect(x + 4, y - 8, 3, 3, L.jewel || '#e43b44'); if (L.feather) { p.line(x + 5, y - 9, x + 3, y - 18, L.feather, 2); p.line(x + 6, y - 12, x + 7, y - 17, light(L.feather)); } }
  };
  HATS.nonla = HATS.terendak;
  HATS.tanjak = function (p, x, y, c, q, L) {
    var T = { tanjak_gold: ['#c4922f', '#e9c46a', '#fff0b8', '#a8302a'], tanjak_red: ['#7a1e1a', '#b8322a', '#e0604a', GOLD], tanjak: ['#7a5a20', '#b88a34', '#e8c268', '#5a2a3a'], headdress: ['#c4822f', '#f0b43c', '#fff0b8', '#a8302a'] }[L.hat];
    if (c) T = [dark(c), c, light(c), T[3]];
    X.tanjak(p, x, y, { a: T[0], b: T[1], c: T[2], d: T[3] }, q.hs || 0); if (L.hat === 'headdress') { p.rect(x + 2, y - 8, 3, 3, '#e43b44'); p.px(x + 2, y - 8, '#ffc0b0'); }
  };
  HATS.tanjak_gold = HATS.tanjak_red = HATS.headdress = HATS.tanjak;
  var COVERED = { tudung: 1, hood: 1, ninja: 1 };

  // ------------------------------------------------------------------ what they hold: at the hand h, pointing along d
  function shaft(p, h, d, a, b, c) { P.seg(p, h, d, a, b, dark(c, 0.3), 2); P.seg(p, h, d, a, b - 1, light(c, 0.2), 1, -0.6); }
  var GEAR = {
    spear: function (p, h, d) { shaft(p, h, d, -14, 15, '#8a5a34'); P.seg(p, h, d, 13, 15, GOLD, 2); P.dot(p, h, d, 13, 2, 2, '#d23c34'); P.dot(p, h, d, 13, -2, 2, '#a82a2a'); p.poly([P.at(h, d, 16, -1), P.at(h, d, 18.5, -3), P.at(h, d, 24, 0), P.at(h, d, 18.5, 3), P.at(h, d, 16, 1)], '#d4deea'); P.seg(p, h, d, 17, 22, '#ffffff', 1, -1); },
    pike: function (p, h, d) { shaft(p, h, d, -14, 20, '#7a4c2c'); p.poly([P.at(h, d, 20, -2), P.at(h, d, 28, 0), P.at(h, d, 20, 2)], '#d4deea'); P.seg(p, h, d, 21, 21.5, '#aab8c8', 2, 3); },
    coralspear: function (p, h, d) { P.seg(p, h, d, -14, 16, '#b84a62', 2); P.seg(p, h, d, -14, 15, '#ff9aac', 1, -0.6); p.poly([P.at(h, d, 16, -2), P.at(h, d, 23, 0), P.at(h, d, 16, 2)], '#ffd0d8'); P.seg(p, h, d, 10, 13, '#ff9aac', 1, 3); },
    trident: function (p, h, d) { P.seg(p, h, d, -14, 15, GOLD3, 2); P.seg(p, h, d, -14, 14, GOLD2, 1, -0.6); var t0 = P.at(h, d, 14.5, -5), t1 = P.at(h, d, 14.5, 5); p.line(t0[0], t0[1], t1[0], t1[1], GOLD, 3); [-5, 0, 5].forEach(function (s) { P.seg(p, h, d, 14, s ? 21 : 24, GOLD, 2, s); P.dot(p, h, d, s ? 21 : 24, s, 1, '#ffffff'); }); },
    staff: function (p, h, d, q, r, C) { shaft(p, h, d, -14, 12, '#8a6040'); var c = P.at(h, d, 14), g = C.glow || '#ffe9a8'; p.ell(c[0], c[1], 3.2, 3.2, mix(g, '#a06a30', 0.35)); p.ell(c[0] - 0.4, c[1] - 0.4, 1.9, 1.9, g); p.px(c[0] - 1, c[1] - 1, '#ffffff'); },
    cane: function (p, h, d) { shaft(p, h, d, -1, 13, '#8a5a34'); P.seg(p, h, d, -3, -1, '#c98f5a', 3); },
    pole: function (p, h, d) { shaft(p, h, d, -14, 17, '#a07040'); },
    club: function (p, h, d) { shaft(p, h, d, -4, 6, '#8a5a34'); P.seg(p, h, d, 6, 14, '#4a3028', 5); P.seg(p, h, d, 7, 13, '#7a5038', 2, -1); P.dot(p, h, d, 14, 0, 4, '#4a3028'); },
    axe: function (p, h, d) { shaft(p, h, d, -5, 12, '#8a5a34'); p.poly([P.at(h, d, 7, 1), P.at(h, d, 6, 6), P.at(h, d, 13, 7), P.at(h, d, 12, 1)], '#c3cedb'); P.seg(p, h, d, 7, 12, '#ffffff', 1, 6); P.seg(p, h, d, 8, 12, '#8090a4', 2, 0); },
    sack: function (p, h) { var x = h[0] - 2, y = h[1] + 1; p.ell(x - 1, y + 5, 6.4, 6, '#d8bd88'); p.ell(x - 3, y + 6, 4, 4.4, '#b8955c'); p.poly([[x - 3, y], [x + 1, y], [x + 3, y - 4], [x - 4, y - 3]], '#d8bd88'); p.line(x - 3, y, x + 1, y, '#8a6436'); },
    cutlass: function (p, h, d) { P.seg(p, h, d, -3, 0, '#5a3826', 3); P.dot(p, h, d, 1.5, 2, 2, GOLD); P.dot(p, h, d, 1.5, -2, 2, GOLD); for (var i = 0; i < 13; i++) { P.dot(p, h, d, 3 + i, -i * i * 0.022, i > 10 ? 1 : 3, '#aebccb'); P.dot(p, h, d, 3 + i, -1 - i * i * 0.022, 1, '#ffffff'); } },
    rapier: function (p, h, d) { P.seg(p, h, d, -4, 0, '#4a3028', 2); P.dot(p, h, d, 0, 2, 3, GOLD); P.dot(p, h, d, 1, -2, 2, GOLD3); P.seg(p, h, d, 2, 20, '#dfe7f0', 1); P.seg(p, h, d, 2, 12, '#98a6b8', 1, 0.8); },
    keris: function (p, h, d) { P.seg(p, h, d, -4, 1, '#7a4a2c', 3); P.dot(p, h, d, 2, 2, 2, GOLD); P.dot(p, h, d, 2, -2, 2, GOLD); for (var i = 0; i <= 20; i++) { var k = 3.5 + i * 0.5, s = Math.sin(k * 1.25) * 1.3; P.dot(p, h, d, k, s, i > 16 ? 1 : 2, i % 2 ? '#aebccb' : '#8c9cae'); P.dot(p, h, d, k, s - 0.6, 1, '#f6fbff'); } },
    basket: function (p, h, d, q, r, C) { var x = h[0], y = h[1] + 1; p.line(x - 5, y + 3, x - 1, y - 4, '#8a5a2c'); p.line(x - 1, y - 4, x + 5, y + 3, '#8a5a2c'); [[-3, 2], [0, 1], [3, 2]].forEach(function (u, i) { p.ell(x + u[0], y + u[1], 2.4, 2.2, (C.fruit || ['#e0633c', '#f0c040', '#8fc24a'])[i]); }); p.poly([[x - 6, y + 3], [x + 6, y + 3], [x + 4, y + 9], [x - 4, y + 9]], '#c98f4e'); p.line(x - 6, y + 3, x + 6, y + 3, '#f0cf8a'); p.line(x - 4, y + 6, x + 4, y + 6, '#8a5a2c'); p.px(x - 2, y + 5, '#8a5a2c'); p.px(x + 2, y + 5, '#8a5a2c'); },
    book: function (p, h) { var x = h[0], y = h[1]; p.poly([[x - 4, y - 5], [x + 5, y - 6], [x + 6, y + 3], [x - 3, y + 4]], '#8a5a34'); p.poly([[x - 2, y - 4], [x + 5, y - 5], [x + 5, y + 2], [x - 1, y + 3]], '#fff2d2'); p.line(x, y - 2, x + 3, y - 3, '#b89a70'); p.line(x, y, x + 3, y - 1, '#b89a70'); },
    fan: function (p, h) { var x = h[0], y = h[1]; p.poly([[x, y], [x - 5, y - 8], [x + 1, y - 11], [x + 7, y - 8]], '#e8c270'); p.line(x, y, x + 1, y - 10, '#a8743a'); p.line(x, y, x - 4, y - 8, '#a8743a'); p.line(x, y, x + 6, y - 8, '#a8743a'); p.line(x - 5, y - 8, x + 1, y - 11, '#c2453b'); p.line(x + 1, y - 11, x + 7, y - 8, '#c2453b'); },
    shield: function (p, h, d) { GEAR.spear(p, h, d); },
    rod: function (p, h, d) { P.seg(p, h, d, -4, 1, '#6a4029', 2); P.seg(p, h, d, 1, 22, '#c98f4e', 1); P.seg(p, h, d, 1, 10, '#a06a34', 1, 1); var u = P.at(h, d, 22); p.line(u[0], u[1], u[0] + 2, u[1] + 12, '#e8f4ff'); p.rect(u[0] + 1, u[1] + 12, 2, 2, '#e43b44'); },
    hammer: function (p, h, d) { shaft(p, h, d, -4, 9, '#8a5a34'); P.seg(p, h, d, 10, 10.4, '#7d8a9c', 4, -2); P.seg(p, h, d, 10, 10.4, '#aebccb', 4, 2); P.seg(p, h, d, 8.4, 8.8, '#5a6678', 1, 3); },
    wrench: function (p, h, d) { P.seg(p, h, d, -4, 8, '#7d8a9c', 3); P.seg(p, h, d, -3, 8, '#d4deea', 1, -0.8); P.seg(p, h, d, 8, 12, '#aebccb', 2, 2.4); P.seg(p, h, d, 8, 12, '#aebccb', 2, -2.4); },
    kite: function (p, h) { var x = h[0] + 3, y = h[1] - 5; p.poly([[x - 7, y + 2], [x, y - 6], [x + 7, y + 2], [x, y + 5]], '#e0563c'); p.poly([[x, y - 6], [x + 7, y + 2], [x, y + 5]], '#f0b43c'); p.line(x, y - 6, x, y + 5, '#fff2da'); p.line(x - 7, y + 2, x + 7, y + 2, '#fff2da'); p.poly([[x - 4, y + 8], [x, y + 5], [x + 4, y + 8], [x, y + 7]], '#3f8f8a'); },
    pot: function (p, h) { var x = h[0], y = h[1]; p.ell(x, y + 1, 5.6, 5.2, '#b4653a'); p.ell(x - 1, y, 3.6, 3.4, '#d98a56'); p.rect(x - 3, y - 6, 6, 2, '#8a4526'); p.rect(x - 2, y - 4, 4, 1, '#b4653a'); p.line(x - 5, y + 2, x + 5, y + 2, '#fff0d0'); },
    hoe: function (p, h, d) { shaft(p, h, d, -12, 13, '#8a5a34'); P.seg(p, h, d, 13, 13.4, '#8a98ab', 3, 1); P.seg(p, h, d, 13, 13.4, '#c3cedb', 3, 4); P.seg(p, h, d, 11, 11.4, '#c3cedb', 3, 6); },
    ladle: function (p, h, d) { P.seg(p, h, d, -4, 9, '#a87040', 2); var u = P.at(h, d, 11); p.ell(u[0], u[1], 3.4, 2.8, '#8a5a34'); p.ell(u[0], u[1] - 0.6, 2.2, 1.6, '#e8b45a'); },
    lantern: function (p, h) { var x = h[0] + 2, y = h[1] + 2; p.line(h[0], h[1], x, y, '#8a5a34'); p.rect(x - 3, y, 7, 2, '#8a5a24'); p.rect(x - 3, y + 2, 7, 6, '#ffd66a'); p.rect(x - 1, y + 3, 3, 4, '#fffbe0'); p.rect(x - 3, y + 8, 7, 2, '#8a5a24'); },
    oar: function (p, h, d) { shaft(p, h, d, -12, 12, '#a07040'); P.seg(p, h, d, 12, 21, '#8a5a34', 4); P.seg(p, h, d, 13, 20, '#c98f5a', 2, -1); },
    broom: function (p, h, d) { shaft(p, h, d, -12, 9, '#a07040'); P.seg(p, h, d, 9, 11, '#8a3a2a', 4); P.seg(p, h, d, 11, 19, '#c8a860', 5); P.seg(p, h, d, 12, 19, '#e8cc88', 1, -1); P.seg(p, h, d, 13, 19, '#a08040', 1, 1.4); },
    pan: function (p, h) { var x = h[0], y = h[1]; p.ell(x, y + 2, 6, 4.6, '#6a7280'); p.rect(x - 6, y - 2, 12, 3, '#aeb8c6'); p.line(x - 6, y - 2, x + 5, y - 2, '#e8eef6'); p.rect(x - 1, y - 5, 2, 2, '#5a4a3a'); p.line(x - 5, y - 3, x + 4, y - 3, '#8a94a4'); },
    radio: function (p, h) { var x = h[0], y = h[1]; p.line(x + 5, y - 3, x + 8, y - 12, '#d4deea'); p.rect(x - 5, y - 4, 12, 9, '#7a4a2a'); p.rect(x - 5, y - 4, 12, 1, '#b07a48'); p.ell(x - 1, y + 1, 2.8, 2.8, '#3a2418'); p.ell(x - 1, y + 1, 1.4, 1.4, '#c98f4e'); p.rect(x + 3, y - 1, 3, 2, GOLD); p.rect(x + 3, y + 2, 3, 1, '#e43b44'); },
    pestle: function (p, h, d) { shaft(p, h, d, -10, 12, '#a07040'); },
    grasshopper: function (p, h, d) { P.seg(p, h, d, -3, 12, '#a88a4a', 1); var u = P.at(h, d, 13); p.poly([[u[0] - 5, u[1] + 1], [u[0] + 1, u[1] - 3], [u[0] + 5, u[1]], [u[0], u[1] + 2]], '#a8c048'); p.line(u[0] - 4, u[1], u[0] - 1, u[1] - 5, '#7a9a34'); p.px(u[0] + 4, u[1], E); }
  };

  // ------------------------------------------------------------------ how they stand. n, r: the near and the far hand, from the shoulder
  var STANDS = {
    easy: { n: [2, 10], r: [-5, 9] },
    clasp: { n: [6, 7], r: [8, 7] },
    hip: { n: [-6, 6], r: [6, 8] },
    chat: { n: [9, 3], r: [-4, 9] },
    hold: { n: [9, 5], r: [-5, 9], w: [1, 0] },
    pole: { n: [9, 3], r: [-5, 9], w: [0.04, -1] },
    arm: { n: [9, 4], r: [-6, 8], w: [0.55, -0.83] },
    cane: { n: [9, 5], r: [-3, 9], w: [0.12, 1], b: 1 },
    rod: { n: [8, 5], r: [-5, 9], w: [0.62, -0.78] },
    reach: { n: [12, -2], r: [10, 1] },
    sack: { n: [-3, -1], r: [-5, 2] }
  };
  var WITH = { spear: 'pole', pike: 'pole', coralspear: 'pole', trident: 'pole', staff: 'pole', pole: 'pole', shield: 'pole', cane: 'cane', club: 'arm', axe: 'arm', cutlass: 'arm', rapier: 'arm', keris: 'arm', grasshopper: 'arm', rod: 'rod', hammer: 'arm', wrench: 'arm', kite: 'hold', pot: 'hold', hoe: 'pole', ladle: 'arm', lantern: 'hold', broom: 'cane', pan: 'hold', radio: 'hold', oar: 'pole', sack: 'sack', basket: 'hold', book: 'hold', fan: 'hold' };
  function standOf(L) { return L.stand || (L.gear ? WITH[L.gear] : null) || (L.woman ? ['clasp', 'easy', 'clasp', 'chat'] : ['easy', 'hip', 'easy', 'chat', 'clasp'])[pick(L) % (L.woman ? 4 : 5)]; }

  // ------------------------------------------------------------------ a look becomes a person
  function fill(L) {   // what was only meant before is said here
    var q = Object.assign({}, L), hat = q.hat;
    if (q.woman === undefined) q.woman = hat === 'tudung' || hat === 'flower' || hat === 'bun' || !!q.dress;
    q.skin = q.skin || '#c48a5c'; q.shirt = q.shirt || '#d8383f'; q.shirt2 = q.shirt2 || dark(q.shirt); q.bottom = q.bottom || '#3a4466'; q.bottom2 = q.bottom2 || dark(q.bottom);
    if (q.long === undefined) q.long = q.woman || q.robe || /songkok|kopiah|tanjak|turban|hood|ninja|crown/.test(hat || '');
    if (q.samping === undefined && /tanjak|songkok|headdress/.test(hat || '') && !q.robe && !q.woman) q.samping = /gold|headdress/.test(hat) ? '#a8302a' : lum(q.bottom) > 0.35 ? q.bottom : '#c8983a';
    return q;
  }
  function dress(L0, eyes) {   // eyes: leave them as the heroes have them (a face by itself)
    var L = fill(L0), T = hairOf(L.hair), cut = cutOf(L), cover = COVERED[L.hat], long = !cover && (cut === 'loose' || cut === 'long'), bun = !cover && cut === 'bun', sL = light(L.shirt), bL = light(L.bottom), n = pick(L), wide = L.build === 'broad' ? 1 : 0, foot = L.shoes || (L.woman ? '#7a3a3a' : null), child = L.child;
    var C = {
      skin: L.skin, dark: dark(L.skin, 0.26), light: light(L.skin, 0.24), brow: L.brows || T.a, lash: L.woman && !L.noLash, blush: L.noBlush ? L.skin : null, lip: L.woman ? '#b04a4a' : null, L: L,
      leg: child ? 6 : L.build === 'tall' || wide ? 9 : 8, torso: child ? 7 : L.build === 'tall' || wide ? 9 : 8, sh: 5 + wide, arm: wide ? 4 : 3, reach: wide ? 6 : 5.4, sleeve: L.bare || L.chest && !L.coat && !L.sleeve ? [null, null] : [L.sleeve || L.coat || L.shirt, L.sleeve ? dark(L.sleeve) : L.coat ? dark(L.coat) : L.shirt2], cuff: L.long || L.coat ? (L.trim || light(L.sleeve || L.coat || L.shirt, 0.4)) : null, band: L.armlet, glow: L.glow, fruit: L.fruit
    };
    if (L.stern) C.stern = 1;
    if (L.gear) C.gear = function (p, h, d, q, r) { GEAR[L.gear](p, h, d, q, r, C); };
    C.back = function (p, o) {
      var s = o.q.hs || 0, x = o.sx, y = o.sy;
      if (L.cape) { p.poly([[x - 6, y], [x + 2, y], [x - 1 - s, o.g - 2], [x - 11 - s * 1.6, o.g - 1]], L.cape); p.line(x - 6, y + 1, x - 10 - s * 1.5, o.g - 2, dark(L.cape), 2); p.line(x - 11 - s * 1.6, o.g - 1, x - 1 - s, o.g - 2, L.trim || light(L.cape, 0.2)); }
      if (long) X.longHair(p, o, T, L.hairLong || (L.woman ? 16 : 10));
      if (bun) { p.ell(o.hx - 7, o.hy - 7, 4.4, 4.2, T.a); p.ell(o.hx - 7.4, o.hy - 7.6, 3.2, 3, T.b); p.px(o.hx - 8, o.hy - 9, T.c); }
      if (L.shield) { p.ell(x - 9, y + 7, 6, 6.6, dark(L.shield)); p.ell(x - 9, y + 7, 4.8, 5.4, L.shield); p.ell(x - 9, y + 7, 1.8, 1.8, GOLD); }
      if (L.bag) { p.poly([[x - 5, y + 1], [x - 11, y + 2], [x - 12, y + 11], [x - 5, y + 12]], dark(L.bag)); p.poly([[x - 5, y + 2], [x - 10, y + 3], [x - 11, y + 9], [x - 5, y + 10]], L.bag); p.line(x - 5, y + 5, x - 11, y + 5, light(L.bag)); }
      if (L.back) L.back(p, o);
    };
    C.low = function (p, o) {
      var s = Math.round((o.q.hs || 0) * 1.1), g = o.g + 1, x = o.x, i;
      if (L.tail) {   // a tail curls under a mermaid
        var t = L.tail, u = L.tail2 || light(t), k = o.q.f && o.q.sway ? 1 : 0;
        p.poly([[x - 5, o.hip - 2], [x + 6, o.hip - 2], [x + 6, g - 5], [x + 1, g - 1], [x - 6, g - 1], [x - 9, g - 4], [x - 4, g - 4], [x - 3, g - 6]], t); p.poly([[x - 5, o.hip - 2], [x - 1, o.hip - 2], [x - 1, g - 6], [x - 4, g - 4], [x - 3, g - 6]], dark(t));
        p.poly([[x - 8, g - 3], [x - 14, g - 8 + k], [x - 12, g - 3 + k], [x - 15, g + k], [x - 8, g - 1]], u); p.line(x - 9, g - 2, x - 13, g - 6 + k, light(u, 0.5));
        for (i = 0; i < 6; i++) p.px(x + (i % 3) * 2, o.hip + 1 + i, u); return;
      }
      if (L.float) {
        p.poly([[x - 6, o.hip - 2], [x + 6, o.hip - 2], [x + 7 - s * 0.4, g - 5], [x + 4 - s, g], [x + 1 - s * 0.6, g - 4], [x - 3 - s, g + 1], [x - 5 - s * 0.6, g - 4], [x - 9 - s, g - 1]], L.bottom2);
        p.poly([[x - 2, o.hip - 1], [x + 5, o.hip - 1], [x + 5 - s * 0.4, g - 6], [x + 2 - s * 0.5, g - 4], [x - s * 0.4, g - 7]], L.bottom); return;
      }
      if (L.robe || L.woman) {
        X.skirt(p, o, { a: L.bottom2, b: L.bottom, c: bL, hem: L.trim || light(L.bottom2, 0.2), foot: foot || C.skin, foot2: foot ? dark(foot) : C.dark, w: L.robe ? 6 : 5 });
        for (i = 0; i < 6; i++) if (L.robeDots || !L.robe) p.px(x - 4 + (i * 5 + n) % 10, o.hip + 2 + (i * 3) % 7, L.robeDots || (n % 3 ? bL : GOLD2)); return;   // batik
      }
      X.trousers(p, o, { a: L.bottom, b: L.bottom2, boot: foot || '#6a4632', boot2: foot ? dark(foot) : '#4a3028' });
    };
    C.coat = function (p, o) {
      var x = o.x, y = o.hip, sx = o.sx, sy = o.sy, s = o.q.hs || 0, w = 5 + wide, i;
      if (L.samping) {   // songket round the waist
        p.poly([[x - w - 1, y - 2], [x + w + 1, y - 2], [x + w + 1 - s * 0.2, y + 3], [x + 1, y + 5], [x - w - 2 - s * 0.4, y + 4]], L.samping); p.line(x - w - 1, y - 1, x - w - 2 - s * 0.4, y + 3, dark(L.samping), 2); p.line(x + 2, y - 1, x + 1, y + 4, dark(L.samping)); p.line(x - w - 1, y + 4, x + 1, y + 5, GOLD); p.line(x + 1, y + 5, x + w + 1, y + 3, GOLD);
        for (i = 0; i < 4; i++) p.px(x - 3 + i * 2 + (i > 1 ? 1 : 0), y + 1 + i % 2, GOLD2);
      }
      if (L.woman && !L.tail && !L.robe && !L.float) {   // a baju kurung or a kebaya falls over the kain
        p.poly([[x - 5, y - 3], [x + 6, y - 3], [x + 7 - s * 0.2, y + 3], [x - 7 - s * 0.5, y + 3]], L.shirt); p.line(x - 5, y - 2, x - 7 - s * 0.5, y + 2, L.shirt2, 2); p.line(x - 7 - s * 0.5, y + 3, x + 7 - s * 0.2, y + 3, L.trim || sL);
      }
      X.shirt(p, o, { a: L.shirt2, b: L.shirt, c: sL, w: w, v: L.woman ? 4 : w });
      if (L.chest) { p.poly([[sx + 1, sy], [sx + w, sy], [x + w, y - 1], [x + 1, y - 1]], L.chest); p.line(sx + 1, sy, x + 1, y - 1, L.shirt2); p.line(sx + 3, sy + 4, sx + w - 1, sy + 4, C.dark); }
      if (L.coat) { p.poly([[sx - w, sy], [sx, sy], [x - 1, y + 4], [x - w - 2 - s * 0.6, y + 4]], L.coat); p.line(sx - w, sy + 1, x - w - 2 - s * 0.6, y + 3, dark(L.coat), 2); p.line(sx, sy, x - 1, y + 4, light(L.coat)); p.poly([[x + w - 1, y - 6], [x + w + 1, y - 6], [x + w + 2, y + 3], [x + w, y + 3]], dark(L.coat)); }
      if (L.straps) { p.line(sx - 1, sy, x - 1, y, L.straps, 1); p.line(sx + 4, sy, x + 4, y, L.straps, 1); }
      if (L.sash) { p.line(sx - 3, sy, x + w, y - 1, L.sash, 3); p.line(sx - 2, sy, x + w, y - 2, light(L.sash)); }
      if (L.belt) X.sash(p, o, L.belt, light(L.belt), w, 2);
      if (!L.chest && !L.coat && !L.sash && !L.straps && !L.tail && !L.robe) {   // a collar, and three buttons
        p.px(sx + 3, sy, C.skin); p.px(sx + 4, sy, C.skin); p.px(sx + 3, sy + 1, C.dark); if (!L.bare) for (i = 0; i < (L.long ? 3 : 2); i++) p.px(sx + 3, sy + 2 + i * 2, L.long ? GOLD2 : sL);
      }
      if (L.woman && !L.robe) for (i = 0; i < 4; i++) p.px(x - 3 + (i * 3 + n) % 8, y - 5 + (i * 2) % 6, i % 2 ? sL : L.trim || GOLD2);   // little flowers on the cloth
      if (L.robe && L.trim) { p.line(sx + 2, sy, x + 2, y, L.trim); p.line(x - w, y - 1, x + w, y - 1, L.trim); }
      if (L.patch) { p.rect(x - 1, y - 5, 3, 3, L.patch); p.px(x - 1, y - 5, dark(L.patch)); }
      if (L.coatMore) L.coatMore(p, o, C);
    };
    function blank(p, x, y, q) {   // the eyes are painted again on the small picture (picture()), where they would not come out whole
      if (q.e || q.m === 'laugh' || q.m === 'sad') return;
      [x + 1, x + 5].forEach(function (ex) { p.rect(ex, y - 1, 2, 4, C.skin); if (C.lash) p.px(ex + (ex > x + 3 ? 2 : -1), y - 2, C.skin); });
      if (q.fright) p.rect(x + 2, y + 4, 3, 3, '#7a2e2c');
    }
    C.hair = function (p, x, y, q) {
      var over = null;
      if (bun) p.ell(x - 1, y - 2, 8, 7.4, T.a);
      else if (!cover && CUTS[cut]) { CUTS[cut][0](p, x, y, T, C); over = CUTS[cut][1]; }
      else if (!cover) over = X.fringe(p, x, y, T, q.hs);
      return function () { if (!eyes) blank(p, x, y, q); if (bun) swept(p, x, y); else if (over) over(p, x, y, T, C); if (L.mask) { p.poly([[x - 9, y - 3], [x + 7, y - 4], [x + 8, y + 3], [x - 8, y + 3]], L.mask); p.line(x - 9, y, x - 13 - (q.hs || 0), y + 2, L.mask, 2); } if (L.face) L.face(p, x, y, q, C); };
    };
    function swept(p, x, y) {   // hair combed back into the bun
      p.poly([[x - 9, y + 1], [x - 9, y - 5], [x - 5, y - 9], [x + 2, y - 10], [x + 7, y - 7], [x + 8, y - 3], [x + 4, y - 5], [x - 1, y - 4], [x - 4, y - 1], [x - 5, y + 2]], T.b); p.line(x - 7, y - 6, x + 2, y - 9, T.c); p.line(x - 7, y - 3, x + 4, y - 7, T.a); p.line(x - 7, y - 1, x - 1, y - 5, T.a);
    }
    if (L.beard) C.beard = function (p, x, y, q) {
      var b = L.beard, d = dark(b, 0.2);
      p.poly([[x - 4, y + 2], [x - 1, y + 4], [x + 3, y + 3], [x + 7, y + 3], [x + 6, y + 7], [x + 2, y + (L.longBeard ? 15 : 10)], [x - 2, y + 7]], b); p.line(x - 3, y + 4, x + 1, y + (L.longBeard ? 12 : 8), d); p.line(x + 1, y + 3, x + 6, y + 3, light(b, 0.2)); p.rect(x + 3, y + 5, 2, 1, q.e || q.fright ? '#7a2e2c' : dark(b, 0.55));
    };
    else if (L.moustache) C.beard = function (p, x, y, q) {
      p.rect(x + 1, y + 3, 5, 1, L.moustache); p.px(x, y + (L.curl ? 2 : 4), L.moustache); p.px(x + 6, y + (L.curl ? 2 : 4), L.moustache); if (L.curl) { p.px(x - 1, y + 1, L.moustache); p.px(x + 7, y + 1, L.moustache); }
      p.rect(x + 2, y + 5, 3, 1, q.m === 'glad' ? '#ffffff' : '#7a3a30');
    };
    if (HATS[L.hat]) C.hat = function (p, x, y, q) { HATS[L.hat](p, x, y, L.hatColor, q, L); };
    if (L.over) C.front = L.over;
    return C;
  }

  // ------------------------------------------------------------------ pictures: painted once for each look and each pose, and kept
  var people = new Map();
  function sizeOf(L) { return L.size || (L.child ? 0.58 : L.build === 'broad' ? 0.72 : L.build === 'tall' ? 0.7 : 0.67); }
  // At contact the shoes share the ground. As one passes, lift its knee
  // and keep the other shoe planted below the hips. The opposite arm leads.
  var HANDS = [{ n: [-3, 8], r: [8, 5] }, { n: [3, 10], r: [0, 9] }, { n: [9, 5], r: [-7, 7] }, { n: [3, 10], r: [0, 9] }];
  function poseOf(L, q) {   // q: { blink, step 0..4, f: another breath, e, m, sit }
    var s = STANDS[standOf(fill(L))], step = q.step || 0, still = { f: ST, n: s.n, r: s.r, b: s.b || 0 };
    if (s.w) still.w = s.w;
    if (step) {
      still.f = LC.StoryArt.feet[step - 1]; still.l = 2; still.hs = 1 + step % 2; still.b += step % 2;
      if (!s.w && !L.gear) Object.assign(still, HANDS[step - 1]);
      else if (s !== STANDS.sack) {
        still.r = HANDS[step - 1].r;
        if (s === STANDS.cane) still.n = [[6, 5], [9, 3], [12, 5], [9, 6]][step - 1];
        else still.n = [s.n[0] + [-2, 0, 2, 0][step - 1], s.n[1] - step % 2];
      }
    }
    if (q.dig !== undefined) {
      var pose = LC.StoryYou.moves.dig.list[q.dig];
      return { f: pose.f, n: pose.n, r: pose.r, w: pose.w, b: pose.b, l: pose.l, two: true, m: pose.m, dust: pose.dust };
    }
    if (q.f) { still.b = (still.b || 0) + 1; still.hs = (still.hs || 0) + 1; still.sway = 1; }
    if (L.float) still.y = 3 + (q.f ? 1 : 0);
    if (!still.m && (L.mood || pick(L) % 3 === 0) && !step) still.m = L.mood || 'glad';
    ['blink', 'fright', 'e', 'm', 'sit', 'n', 'r', 'w', 'b', 'l'].forEach(function (k) { if (q[k] !== undefined) still[k] = q[k]; });
    return still;
  }
  function picture(L, q) {   // -> a canvas, cut evenly round the feet
    q = q || {};
    var known = people.get(L), key = JSON.stringify(q); if (!known) people.set(L, known = { draw: K.human(dress(L)), pics: {} });
    if (known.pics[key]) return known.pics[key];
    var still = poseOf(L, q), s = known.draw(still), big = document.createElement('canvas'); big.width = W; big.height = H; s.put(big.getContext('2d', { willReadFrequently: true }), 0, 0);
    return known.pics[key] = small(big, sizeOf(L), s.eyes, still, L);
  }
  function face(L) {   // the head by itself, as big as a hero's. Eyes of another colour (ghosts, dreams) shine
    var C = dress(L, true), s = K.portrait(C)(), c = document.createElement('canvas'), g = c.getContext('2d'), y = (C.faceY || 15) - 1; c.width = c.height = 24; s.put(g, 0, 0);
    if (L.eye) [13, 17].forEach(function (x) { g.fillStyle = L.eye; g.fillRect(x, y, 2, 4); g.fillStyle = '#ffffff'; g.fillRect(x, y, 1, 1); });
    return c;
  }
  // a painted person (a picture as big as the pen's) at the size of the story: cut evenly round the feet, with whole eyes. still: the pose. L: eye, alpha and fade count
  function small(big, k, eyes, still, L) {
    var W = big.width, H = big.height, CX = W / 2, d = big.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data, half = 6, top = FLOOR, x, y;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3]) { half = Math.max(half, Math.abs(x + 0.5 - CX) + 0.5); top = Math.min(top, y); }
    var w = Math.ceil(half * k) * 2 + 2, h = Math.ceil((FLOOR - top) * k) + 2, out = document.createElement('canvas'); out.width = w; out.height = h; var o = out.getContext('2d', { willReadFrequently: true }); o.imageSmoothingEnabled = false;
    if (L.alpha) o.globalAlpha = L.alpha;
    var bw = Math.round(W * k), bh = Math.round(H * k); o.drawImage(big, Math.round((w - bw) / 2), Math.round(h - 1 - FLOOR * bh / H), bw, bh);
    out.mirrorEyes = []; if (eyes && !still.e && !still.back && still.m !== 'laugh' && still.m !== 'sad') eyes.forEach(function (u) {
      var ex = Math.round((w - bw) / 2) + Math.floor((u[0] + 1) * bw / W), ey = Math.round(h - 1 - FLOOR * bh / H) + Math.floor(u[1] * bh / H), c0 = L.eye || E;
      out.mirrorEyes.push([ex, ey], [ex, ey + 1]);   // (the Bunian mirror's copy of you has them red)
      o.fillStyle = c0; if (still.blink) { o.fillRect(ex, ey + 1, 1, 1); return; }
      if (still.fright) { o.fillStyle = '#ffffff'; o.fillRect(ex - 1, ey - 1, 2, 3); o.fillStyle = E; o.fillRect(ex, ey, 1, 1); return; }
      o.fillRect(ex, ey - 1, 1, 3); if (!L.eye) { o.fillStyle = '#fff8ee'; o.fillRect(ex, ey - 1, 1, 1); }
    });
    if (L.fade) { var im = o.getImageData(0, 0, w, h); for (y = Math.max(0, h - L.fade); y < h; y++) for (x = 0; x < w; x++) im.data[(y * w + x) * 4 + 3] *= (h - y) / (L.fade + 1); o.putImageData(im, 0, 0); }
    return out;
  }
  // paints somebody on a picture that is being made. The picture takes their size (they stand taller than the old 16 x 20)
  function paint(p, L, q) { put(p, picture(L, q)); }
  function put(p, c) {
    var own = p.ctx.canvas; own.width = p.w = c.width; own.height = p.h = c.height; p.ctx.drawImage(c, 0, 0); own.mirrorEyes = c.mirrorEyes; p.outline = function () {};   // they have their outline
  }

  // ------------------------------------------------------------------ who is who. MORE: what the villagers of LC.VILLAGERS and the helpers of LC.HELPERS have besides their clothes
  var MORE = {
    penghulu: { gear: 'cane' }, mat: { gear: 'rod' }, leong: { gear: 'hammer' }, siti: { gear: 'basket', fruit: ['#5fa84a', '#8fc24a', '#3f8a3a'] }, lai: { gear: 'basket', fruit: ['#3f8a3a', '#5fa84a', '#8fc24a'] }, dewi: { gear: 'fan' }, mai: { gear: 'basket' }, zul: { gear: 'wrench' },
    lah: { gear: 'basket', fruit: ['#fff2da', '#f0d8b0', '#fff2da'] }, wan: { gear: 'kite' }, tokbatin: { gear: 'staff', glow: '#b8f08a' }, bayu: { child: 1, mood: 'glad' }, thuy: { gear: 'pot' }, tam: { gear: 'basket', fruit: ['#e8487a', '#f06a96', '#c83060'] },
    berbai: { stand: 'clasp' }, mambang: { mood: 'glad', stand: 'chat' }, sari: { gear: 'rod' }, sindayong: { gear: 'hammer' }, tuba: { gear: 'pot' }, lebar: { gear: 'basket', fruit: ['#5fa84a', '#8fc24a', '#3f8a3a'] }, sangkuna: { gear: 'oar' }, laila: { mood: 'glad', stand: 'chat' }, pahit: { gear: 'hoe' }, alak: { gear: 'keris' },
    juru: { gear: 'hammer', build: 'broad' }, lajak: { gear: 'axe' }, senuai: { gear: 'book' }, raden: { cape: '#8a2430', gear: 'keris', build: 'tall' }, jerambak: { gear: 'spear', build: 'tall' }, gergasi: { build: 'broad', size: 0.9, gear: 'cane', mood: 'glad' }, antonio: { gear: 'book', coat: '#4a3a5a' }, empu: { gear: 'lantern' }, kebo: { build: 'broad', stand: 'hip' }, jebat: { gear: 'keris', build: 'tall' },
    nenek: { style: 'bun', hair: '#ece8e0', woman: 1, gear: 'cane', size: 0.63, sash: '#d8a848', mood: 'glad', shoes: '#7a4a3a' }, dayang: { stand: 'clasp' }, serapi: { cape: '#2f6a4a' }, tok_pawang: { gear: 'staff', glow: '#ffd98a' }, pak_awang: { gear: 'rod' }, pak_belalang: { gear: 'book', robe: 1 },
    sultan_muzaffar: { hat: 'headdress', cape: '#8a2430', gear: 'keris', build: 'tall', stern: 0 }, sultan_sulu: { hat: 'headdress', cape: '#1f5a4a', gear: 'keris', build: 'tall' }, arani: { gear: 'oar' }, dinda: { mood: 'glad' }, salma: { gear: 'ladle' }, lela11: { gear: 'keris', build: 'tall' }, kiah19: { gear: 'basket', fruit: ['#7ac24a', '#fff2da', '#e88aa8'] },
    esah: { gear: 'cane' }, jalil: { gear: 'oar' }, tijah: { mood: 'glad' }, lepa: { child: 1 }, anak: { child: 1, mood: 'glad', gear: 'kite' },
    h_masak: { gear: 'ladle' }, h_ladang: { gear: 'hoe' }, h_kutip: { gear: 'basket' }, h_pelita: { gear: 'lantern' }, h_stor: { gear: 'book' }, h_manager: { gear: 'book' }
  };
  var known = new Map();
  function whole(L, id) { var q = known.get(L); if (!q) { q = Object.assign({}, L, MORE[id] || {}); known.set(L, q); } return q; }
  function named() {   // looks are plain lists: remember whose they are, so that drawVillager() knows too
    Object.keys(LC.VILLAGERS || {}).forEach(function (v) { var L = LC.VILLAGERS[v].look; if (L) whole(L, v); });
    Object.keys(LC.HELPERS || {}).forEach(function (v) { var L = LC.HELPERS[v].look; if (L) whole(L, 'h_' + v); });
    var F = LC.C20 && LC.C20.folk || {}; Object.keys(F).forEach(function (v) { if (F[v].look) whole(F[v].look, v); });
  }

  // the chapters' own people. keys: { picture: how }. How: 0 or 1 standing (1: a blink), w1 to w4 a step, f another breath
  var LOOKS = {};   // whose picture it is
  function cast(L, keys) { Object.keys(keys).forEach(function (k) { LOOKS[k] = L; Art.FOLK[k] = { draw: function (p) { paint(p, L, keys[k]); } }; }); }
  function two(k) { var o = {}; o[k + '_0'] = {}; o[k + '_1'] = { blink: 1 }; return o; }
  function steps(k) { var o = {}; o[k + '_0'] = { step: 1 }; o[k + '_1'] = { step: 3 }; return o; }
  function sway(k) { var o = {}; o[k + '_0'] = {}; o[k + '_1'] = { f: 1 }; return o; }
  function more(a, b) { return Object.assign({}, a, b); }
  cast({ skin: '#c48a5c', shirt: '#2a9d8f', shirt2: '#1f7a70', bottom: '#c2453b', bottom2: '#8f2f2a', hat: 'tudung', hatColor: '#2a9d8f', gear: 'basket', mood: 'glad' }, two('npc_ani'));
  cast({ skin: '#a8714a', hair: '#1a1210', style: 'short', shirt: '#d8cfb8', shirt2: '#b8ae96', bottom: '#5a6a8a', bottom2: '#46546e', hat: 'semutar', hatColor: '#8a3a2a', patch: '#a89a78', stand: 'hip' }, two('npc_badang'));
  cast({ build: 'tall', skin: '#e0b090', hair: '#5a3a1e', style: 'short', shirt: '#b8c4d6', shirt2: '#7f8ea6', sleeve: '#a8322a', bottom: '#3a3a4a', bottom2: '#2a2a36', shoes: '#2a1e14', hat: 'morion', moustache: '#5a3a1e', gear: 'pike', stern: 1 }, steps('askar'));
  cast({ build: 'tall', skin: '#a8714a', hair: '#1a1210', style: 'short', shirt: '#a8714a', shirt2: '#8e5c3a', bare: 1, sash: '#b8322a', bottom: '#f2ead8', bottom2: '#c8bca0', samping: '#b8322a', hat: 'semutar', hatColor: '#8a1e1a', gear: 'shield', shield: '#a86c34', stern: 1 }, steps('prajurit'));
  cast({ build: 'broad', skin: '#9a6440', hair: '#1a1210', style: 'short', shirt: '#9a6440', shirt2: '#7a4a2c', bare: 1, armlet: GOLD, samping: '#b8322a', bottom: '#5a2a2a', bottom2: '#3e1a1c', cape: '#7a1c1c', trim: GOLD, hat: 'headdress', moustache: '#3a2010', gear: 'keris', stern: 1 }, steps('laksamana'));
  cast({ skin: '#9a6440', shirt: '#2b2834', shirt2: '#1c1a24', bottom: '#3a3644', bottom2: '#26232e', belt: '#7a2424', hat: 'ninja', shoes: '#1c1a24', noBlush: true, gear: 'pole' }, steps('pencuri10'));
  cast({ build: 'broad', skin: '#8a5a38', hair: '#1a1210', style: 'short', shirt: '#2b2834', shirt2: '#1c1a24', bottom: '#3a3644', bottom2: '#26232e', belt: '#a8322a', hat: 'semutar', hatColor: '#b8322a', noBlush: true, shoes: '#1c1a24', gear: 'club', stern: 1, face: function (p, x, y) { p.poly([[x - 7, y + 3], [x + 7, y + 3], [x + 6, y + 7], [x - 3, y + 8]], '#2b2834'); p.line(x - 6, y + 3, x + 6, y + 3, '#4a4656'); } }, steps('ketua10'));
  cast({ build: 'tall', skin: '#e0b08a', hair: '#3a2418', style: 'short', shirt: '#a4aebf', shirt2: '#6f7c92', sleeve: '#a82a2a', bottom: '#6a1e22', bottom2: '#4a1418', shoes: '#1e1618', belt: '#c8983a', hat: 'morion', beard: '#3a2418', gear: 'rapier', cape: '#5a1a20', stern: 1 }, steps('kapten11'));
  cast({ build: 'tall', skin: '#b97952', hair: '#39252a', style: 'loose', shirt: '#d2aa68', shirt2: '#b08a50', coat: '#28575a', bottom: '#4a3a34', bottom2: '#33272a', belt: '#973942', hat: 'bandana', hatColor: '#a04447', shoes: '#291d23', gear: 'cutlass', moustache: '#39252a' }, sway('npc_jack12'));
  cast({ skin: '#ba8259', hair: '#40262c', style: 'loose', woman: 1, shirt: '#edba6e', shirt2: '#bb8349', bottom: '#7d587d', bottom2: '#523b60', shoes: '#372b35', mood: 'glad' }, { npc_lina12: {} });
  cast({ skin: '#af7550', hair: '#3b3030', beard: '#574637', shirt: '#4d8a85', shirt2: '#39625e', bottom: '#66504b', bottom2: '#443641', hat: 'bandana', hatColor: '#b48b5e', gear: 'rod' }, { npc_yusof12: {} });
  var SURAYA = { build: 'tall', woman: 1, skin: '#c58c6a', shirt: '#354b78', shirt2: '#22304f', robe: true, bottom: '#354b78', bottom2: '#22304f', trim: '#e8b66e', hat: 'hood', hatColor: '#354b78', gear: 'staff', glow: '#f9e1b4' };
  cast(SURAYA, more(sway('npc_suraya13'), steps('suraya13')));
  cast({ build: 'tall', skin: '#f0d4e0', shirt: '#4a3560', shirt2: '#2c2040', robe: true, bottom: '#4a3560', bottom2: '#2c2040', trim: '#db79ac', hat: 'hood', hatColor: '#4a3560', noBlush: true, eye: '#352a40', gear: 'staff', glow: '#ff9ac8' }, steps('collector13'));
  cast({ skin: '#c9905e', hair: '#2a1a1c', style: 'loose', woman: 1, shirt: '#e86a8a', shirt2: '#c04a6a', tail: '#2fa8a0', tail2: '#7fe8d8', mood: 'glad', stand: 'chat', face: function (p, x, y) { X.flower(p, x - 5, y - 6, '#ffe0f0', GOLD2); } }, two('npc_nila'));
  cast({ skin: '#e2b48a', hair: '#c8a040', style: 'loose', woman: 1, shirt: '#f0f0e8', shirt2: '#c8c8c0', tail: '#5a6ad8', tail2: '#b8c8ff', gear: 'book', face: function (p, x, y) { p.line(x - 6, y - 7, x + 5, y - 8, '#7fd8f0', 2); } }, two('npc_nerissa'));
  var GUARD = { skin: '#c48a5c', hair: '#1a1210', style: 'short', shirt: '#2a7a5a', shirt2: '#1e5a42', belt: GOLD, tail: '#2fa880', tail2: '#7fe8c0', hat: 'helmet', hatColor: '#2f8a66', crest: GOLD, gear: 'coralspear' };
  cast(GUARD, { penjaga_laut: {}, laskar8_0: {}, laskar8_1: { f: 1, n: [10, 3], w: [0.96, -0.28] } });
  cast({ skin: '#d6a77a', hair: '#5a3a20', style: 'short', shirt: '#ece8e0', shirt2: '#b8b4aa', belt: '#c8a040', tail: '#3a6ab0', tail2: '#8ab0f0', hat: 'helmet', hatColor: '#d0a848', crest: '#d8443c', gear: 'trident', shield: '#d0a848' }, sway('hoplit8'));
  cast({ build: 'tall', skin: '#d6a77a', hair: '#2a1a20', style: 'loose', hairLong: 22, woman: 1, shirt: '#2aa86a', shirt2: '#1e7a50', robe: true, bottom: '#2aa86a', bottom2: '#1a6a46', robeDots: GOLD, trim: GOLD, hat: 'crown', jewel: '#7affc8', gear: 'fan' }, two('npc_ratukidul'));
  cast({ skin: '#d6a77a', hair: '#2a1a20', style: 'loose', woman: 1, shirt: '#2a8a5a', shirt2: '#1e6a44', bottom: '#3fb07a', bottom2: '#2a8a5a', trim: GOLD, hat: 'flower', stand: 'clasp' }, two('npc_sekar'));
  cast({ build: 'broad', skin: '#c8946a', hair: '#f0f0f5', style: 'loose', beard: '#f0f0f5', longBeard: true, shirt: '#2a6a9a', shirt2: '#1e4e74', robe: true, bottom: '#3a8aba', bottom2: '#225e8a', sash: GOLD, trim: GOLD, hat: 'crown', gear: 'trident', size: 0.8 }, two('npc_poseidon'));
  cast({ skin: '#fae4cd', woman: 1, shirt: '#ffecd2', shirt2: '#e0c0a0', float: true, bottom: '#f4dcc0', bottom2: '#d8b090', hat: 'tudung', hatColor: '#dc96b4', eye: '#6a4a3a', alpha: 0.88, mood: 'sad', stand: 'clasp' }, two('npc_deruma'));
  function puteri(o) { return { build: 'tall', woman: 1, skin: o.skin, hair: o.hair, style: 'loose', hairLong: o.long || 24, shirt: o.dress, shirt2: dark(o.dress, 0.22), robe: true, bottom: o.dress, bottom2: dark(o.dress, 0.3), trim: o.trim, eye: o.eye, noBlush: true, hat: o.crown ? 'crown' : null, hatColor: '#e85a6a', jewel: '#ffffff', stand: o.wild ? 'reach' : 'clasp', fade: o.fade }; }
  cast(puteri({ skin: '#d8e4e0', hair: '#1c262c', dress: '#8ab8b0', trim: '#c8e8e0', eye: '#5ae0e0', fade: 5 }), sway('puteri9'));
  cast(Object.assign(puteri({ skin: '#c8d8d8', hair: '#10161a', dress: '#6a9aa8', trim: '#c8e8e0', eye: '#ffffff', wild: true, fade: 5 }), { back: function (p, o) { var s = o.q.sway ? 2 : 0, x = o.hx - 5, y = o.hy - 5; [[-12, -7], [-16, 0], [-15, 8], [-12, 15]].forEach(function (u, i) { var k = i % 2 ? s : -s; p.poly([[x, y + i * 3], [x + u[0] * 0.55, y + u[1] * 0.7 - 2 + k], [x + u[0], y + u[1] + k], [x + u[0] * 0.5, y + u[1] * 0.7 + 3 + k], [x, y + 5 + i * 3]], i % 2 ? '#2a3238' : '#1a2026'); }); } }), sway('bongsu9w'));
  cast(puteri({ skin: '#e8dcd0', hair: '#1c262c', dress: '#2a8a8a', trim: '#f2c94c', crown: true, fade: 6 }), sway('sulung9'));
  cast({ build: 'tall', skin: '#b98565', hair: '#e7d7b5', style: 'bald', beard: '#e7d7b5', longBeard: true, shirt: '#435766', shirt2: '#33434e', robe: true, bottom: '#435766', bottom2: '#2c3a46', trim: '#cf9d65', hat: 'bunian', hatColor: '#436b64', gear: 'staff', glow: '#e8d79c' }, { bunian_trial_keeper: {} });
  cast({ build: 'tall', woman: 1, skin: '#ece8e0', hair: '#141014', style: 'loose', hairLong: 27, shirt: '#ece8e0', shirt2: '#c0bab0', float: true, bottom: '#ece8e0', bottom2: '#c0bab0', eye: '#ff2a3a', noBlush: true, stand: 'reach', face: function (p, x, y) { p.line(x - 1, y - 6, x - 3, y + 7, '#141014', 2); p.line(x + 7, y - 5, x + 7, y + 2, '#141014'); } }, { pontianak19_0: {}, pontianak19_w1: { f: 1 }, pontianak19_w2: {} });
  cast({ skin: '#e2b48a', shirt: '#6aa84f', shirt2: '#4f8a3a', bottom: '#5a7a3a', bottom2: '#3a5a2a', hat: 'hood', hatColor: '#3f8a3a', trim: '#9be15d', child: 1, mood: 'glad' }, { sp_bunian: {} });
  // Chapters 10, 12 and 13: a fortune teller with a feather on his turban, the raiders of Storm Reef, the pupils of the mantera school
  cast({ skin: '#b8845a', hair: '#e8e4dc', style: 'short', shirt: '#5a2a6a', shirt2: '#3e1e4e', robe: true, bottom: '#5a2a6a', bottom2: '#3e1e4e', trim: GOLD, hat: 'turban', hatColor: '#f2ece0', beard: '#e8e4dc', longBeard: true, gear: 'book', face: function (p, x, y) { p.line(x + 3, y - 9, x + 7, y - 17, '#3a8a6a', 3); p.line(x + 4, y - 10, x + 7, y - 17, '#7ad8a8'); p.rect(x + 2, y - 9, 3, 3, GOLD); } }, { npc10_jambul: {} });
  cast({ skin: '#8a5a38', hair: '#1a1210', style: 'short', shirt: '#8a2a2a', shirt2: '#6a1e1e', bottom: '#e8e0d0', bottom2: '#b8b0a0', belt: GOLD, hat: 'headband', beard: '#1a1210', gear: 'cutlass' }, { npc10_nakhoda: {} });
  cast({ build: 'tall', skin: '#a8714a', hair: '#1a1210', style: 'short', shirt: '#2a4a8a', shirt2: '#1e3a6e', bottom: '#c8a040', bottom2: '#a88030', hat: 'tanjak_red', gear: 'book' }, { npc10_bentara: {} });
  cast({ skin: '#b8805d', hair: '#211e25', style: 'spiky', shirt: '#80506a', shirt2: '#443039', bottom: '#5e534f', bottom2: '#373446', hat: 'headband', gear: 'cutlass', stern: 1 }, steps('raider12'));
  cast({ build: 'broad', skin: '#b8805d', hair: '#211e25', style: 'short', shirt: '#743838', shirt2: '#443039', coat: '#3a2a3e', bottom: '#5e534f', bottom2: '#373446', belt: GOLD, hat: 'tanjak_red', samping: null, beard: '#211e25', gear: 'cutlass', stern: 1 }, steps('captain12'));
  cast({ skin: '#b8805d', hair: '#38282f', style: 'bowl', shirt: '#9184b1', shirt2: '#5d5179', robe: true, bottom: '#9184b1', bottom2: '#5d5179', trim: '#e8d79c', gear: 'book' }, steps('mantera_student'));
  // Chapters 14 and 19. at rest, and walking (sometimes with something else in the hand)
  function walker(k, L, onFoot) { var a = {}, b = {}; a[k + '_0'] = {}; a[k + '_1'] = { blink: 1 }; b[k + '_w1'] = { step: 1 }; b[k + '_w2'] = { step: 3 }; cast(L, a); cast(onFoot ? more(L, onFoot) : L, b); }
  var SENAH = { skin: '#b5784e', shirt: '#f2a65a', shirt2: '#d8843a', bottom: '#8a3a62', bottom2: '#6a2a4a', hat: 'tudung', hatColor: '#e0607e', mood: 'glad', stand: 'hip' };
  walker('npc14_senah', SENAH);
  walker('npc14_senah_mask', more(SENAH, { stand: 'hip', face: function (p, x, y) {   // bedak sejuk: rice powder all over her face, and hair escaping the tudung
    p.ell(x + 2, y + 1, 5.6, 5.6, '#f6f2e6'); p.line(x - 2, y + 5, x + 5, y + 6, '#d8d0bc'); p.rect(x + 3, y + 4, 2, 1, '#c0524a'); p.line(x - 3, y - 10, x - 7, y - 14, '#2a1a1c'); p.line(x + 1, y - 11, x + 2, y - 15, '#2a1a1c'); p.line(x + 5, y - 9, x + 9, y - 12, '#2a1a1c');
  } }), { bag: '#3a6ab0' });
  walker('npc14_jusoh', { skin: '#9a5e36', hair: '#1a1210', style: 'spiky', shirt: '#f0ece0', shirt2: '#cfc8b8', bottom: '#3a5a8a', bottom2: '#2a4070', hat: 'headband', stand: 'easy' }, { stand: null, gear: 'pan' });
  walker('npc14_bahar', { skin: '#b07a52', hair: '#9a9a9a', style: 'short', shirt: '#f4f4ec', shirt2: '#d8d8cc', bottom: '#4a4a52', bottom2: '#34343a', samping: null, hat: 'songkok', stand: 'chat', face: function (p, x, y) { p.line(x - 6, y - 2, x + 8, y - 2, '#2a2a30'); p.line(x, y + 2, x + 2, y + 2, '#2a2a30'); p.line(x + 5, y + 2, x + 7, y + 2, '#2a2a30'); } }, { stand: null, gear: 'radio' });
  walker('npc14_amin', { skin: '#a8703e', hair: '#1a1210', style: 'spiky', shirt: '#4aa0d0', shirt2: '#3080b0', bottom: '#3a3a4a', bottom2: '#262632', hat: 'cap', mood: 'glad', stand: 'easy', face: function (p, x, y) { p.rect(x - 3, y + 2, 3, 3, '#fff8ee'); p.rect(x - 4, y - 9, 4, 2, '#fff8ee'); p.px(x + 6, y + 9, '#fff8ee'); p.rect(x + 1, y + 11, 3, 2, '#fff8ee'); } });   // flour
  walker('npc14_imam', { skin: '#9a6440', hair: '#d0d0d0', style: 'short', shirt: '#f4f0e4', shirt2: '#d8d0c0', robe: true, bottom: '#f4f0e4', bottom2: '#cfc6b2', trim: '#b89a5a', sash: '#4a8a6a', hat: 'kopiah', beard: '#e8e8e8', longBeard: true, stand: 'clasp' });
  walker('npc19_hashim', { build: 'broad', skin: '#a8703e', hair: '#2a1a10', style: 'short', shirt: '#5a2a6a', shirt2: '#42204e', bottom: '#5a2a6a', bottom2: '#42204e', samping: '#c4922f', hat: 'songkok', moustache: '#2a1a10', curl: 1, stand: 'hip', shoes: '#2a1e14' });
  walker('npc19_rokiah', { skin: '#b5784e', hair: '#1a1210', style: 'bun', woman: 1, shirt: '#c8323a', shirt2: '#a01e28', bottom: '#e9c46a', bottom2: '#c4922f', hat: 'bun', stern: 1, stand: 'hip', face: function (p, x, y) { p.rect(x - 5, y + 3, 2, 3, GOLD2); p.line(x - 2, y + 9, x + 4, y + 10, GOLD2, 2); } });   // gold at her neck and her ears
  walker('npc19_inah', { skin: '#8a5a36', shirt: '#8a7a6a', shirt2: '#6a5a4a', bottom: '#4a3a2e', bottom2: '#3a2e24', hat: 'tudung', hatColor: '#6a5a4a', gear: 'broom' }, { gear: null });
  walker('npc19_khalid', { build: 'tall', skin: '#a8703e', hair: '#1a1210', style: 'short', shirt: '#3a6a9a', shirt2: '#2a4e7a', bottom: '#2a2a32', bottom2: '#1e1e26', belt: '#e8e0d0', bag: '#8a6a4a', stand: 'easy' });

  // the heroes are themselves in the story too. (Kebo Taruna is not here: the king took his crown and his title)
  var G = LC.StoryArt.actor;
  [['npc_hangtuah', 'tuah'], ['npc_damit', 'damit'], ['npc_santubong', 'santubong'], ['npc_tanggangH', 'tanggang'], ['pendekar_hangtuah', 'tuah']].forEach(function (u) { G(u[0] + '_0', u[1], 'stand', 0); G(u[0] + '_1', u[1], 'stand', 1); });

  // Chapter 17: Ali Baba and the thieves
  function gang(id, L, idle, walk) { var A1 = Object.assign({}, L, { gear: idle }), B1 = Object.assign({}, L, { gear: walk }), k = 'npc17_' + id, a = {}, b = {}; a[k + '_0'] = {}; a[k + '_1'] = { blink: 1 }; b[k + '_w1'] = { step: 1 }; b[k + '_w2'] = { step: 3 }; cast(A1, a); cast(B1, b); return A1; }
  var MASK = { mask: '#1c1a22', eye: '#f4f4f4' }, GARONG = more({ skin: '#9a6440', shirt: '#2e2c38', shirt2: '#1e1c26', bottom: '#6a1e1e', bottom2: '#4a1414', hair: '#1a1210', hat: 'tanjak_red', moustache: '#1a1210', curl: 1, build: 'broad', stern: 1 }, MASK), THIEF = {
    kopak: more({ skin: '#a8703e', shirt: '#7a6a52', shirt2: '#5a4a3a', bottom: '#4a4a4a', bottom2: '#343434', hair: '#1a1210', style: 'spiky', patch: '#b8a884' }, MASK),
    senget: more({ skin: '#b07a52', shirt: '#3a4a6a', shirt2: '#2a3650', bottom: '#3a3640', bottom2: '#26232c', hair: '#1a1210', hat: 'songkok', samping: null }, MASK),
    kecik: more({ skin: '#9a5e36', shirt: '#34323e', shirt2: '#24222c', bottom: '#3a3a52', bottom2: '#2a2a3e', hair: '#1a1210', style: 'short', build: 'broad' }, MASK) };
  gang('alibaba', { skin: '#a06a40', shirt: '#9a7a52', shirt2: '#7a5a3a', bottom: '#4a5a3a', bottom2: '#3a4a2e', hair: '#2a1e14', style: 'short', hat: 'headband', moustache: '#2a1e14' }, 'axe', 'axe');
  gang('garong', GARONG, null, 'sack'); cast(Object.assign({}, GARONG, { gear: 'pole' }), { garong17_0: {}, garong17_w1: { step: 1 }, garong17_w2: { step: 3 } });
  gang('saudagar', { skin: '#9a6440', shirt: '#d0a848', shirt2: '#a8802a', bottom: '#5a2a6a', bottom2: '#40204e', hair: '#d8d4cc', style: 'short', hat: 'songkok', robe: 1, sash: '#7a2a8a', trim: GOLD, beard: '#f4f4f0', longBeard: true }, null, null);
  Object.keys(THIEF).forEach(function (id) {
    gang(id, THIEF[id], null, 'sack');
    Art.FOLK['jaring17_' + id] = { draw: function (p) { paint(p, THIEF[id], { e: 1, b: 5, n: [6, 8], r: [-6, 8] }); for (var i = -p.h; i < p.w; i += 6) { p.line(i, 0, i + p.h, p.h, '#efe4bc'); p.line(i + p.h, 0, i, p.h, '#efe4bc'); } p.rect(0, p.h - 2, p.w, 2, '#a89a6a'); } };
  });
  // Chapter 9: asleep on the beach, or walking into the black sea
  function lying(L, turn) { return { draw: function (p) { var c = picture(L, { e: 1, n: [2, 10], r: [-4, 9] }), own = p.ctx.canvas; own.width = p.w = c.height + 2; own.height = p.h = c.width + (turn ? 4 : 0); if (turn) { p.rect(0, p.h - 12, p.w, 11, '#c8a878'); for (var x = 2; x < p.w; x += 3) p.line(x, p.h - 12, x, p.h - 2, '#a8885a'); p.rect(0, p.h - 12, p.w, 1, INK); p.rect(0, p.h - 1, p.w, 1, INK); } p.ctx.save(); p.ctx.translate(1, c.width); p.ctx.rotate(-Math.PI / 2); p.ctx.drawImage(c, 0, 0); p.ctx.restore(); if (turn) { p.rect(1, p.h - 12, 15, 9, '#2a4a7a'); for (x = 3; x < 15; x += 3) p.line(x, p.h - 12, x, p.h - 4, '#c83a3a'); p.line(1, p.h - 8, 15, p.h - 8, '#1e2a4a'); } } }; }
  Art.FOLK.awang_tidur = lying({ skin: '#a8b0a0', hair: '#1a1210', style: 'short', shirt: '#2a4a7a', bottom: '#2a4a7a', noBlush: true }, true);
  [['#4a6a8a', '#6a2a3a'], ['#8a6a4a', '#2a3a6a'], ['#5a7a5a', '#4a4a2a']].forEach(function (c, v) { Art.FOLK['tidur9_' + v] = lying({ skin: '#b8a898', hair: '#1a1210', style: ['short', 'spiky', 'bowl'][v], shirt: c[0], bottom: c[1], hat: v === 1 ? 'semutar' : null, hatColor: '#c8b070' }); });
  [0, 1].forEach(function (v) { var L = { skin: '#a8a898', hair: '#1a1210', style: 'short', shirt: '#2a4a6a', shirt2: '#1e3a54', bottom: '#2a3a5a', noBlush: true, eye: '#ffffff' }; Art.FOLK['awang_laut9_' + v] = { draw: function (p) { paint(p, L, v ? {} : { blink: 1 }); var y = p.h - 7; p.rect(0, y, p.w, 7, '#0a1a24'); p.line(0, y, p.w - 1, y, '#5a8aa0'); p.px(2, y + 1, '#3a6a80'); p.px(p.w - 3, y + 2, '#3a6a80'); } }; });
  Art.FOLK.sp_nuno = { draw: function (p) { var L = Art.FOLK.sp_nuno.L, c = picture(L, {}), own = p.ctx.canvas, w = Math.max(28, c.width), h = c.height + 4; own.width = p.w = w; own.height = p.h = h; p.ell(w / 2, h - 4, w / 2 - 1, 3.6, '#b8582f'); p.ell(w / 2, h - 5, w / 2 - 3, 2.6, '#d27040'); p.ctx.drawImage(c, Math.round((w - c.width) / 2), 0); }, L: { child: 1, skin: '#c99060', hair: '#f5f5f0', style: 'bald', beard: '#f5f5f0', longBeard: true, shirt: '#8a5a2b', shirt2: '#6b4423', robe: true, bottom: '#8a5a2b', bottom2: '#6b4423', hat: 'semutar', hatColor: '#6b4423', gear: 'cane' } };

  // and everybody who is painted from a look goes through here now. You (hairPal), and a person from behind, stay with art-folk.js
  var villager = Art.drawVillager, chibi = Art.chibi;
  Art.drawVillager = function (p, L, blink, step) { named(); paint(p, whole(L), step ? { step: step === 2 ? 3 : 1 } : blink ? { blink: 1 } : {}); };
  Art.chibi = function (p, L, o) { o = o || {}; if (L.hairPal || o.dir === 'up') return chibi(p, L, o); named(); var q = {}; if (o.step) q.step = o.step === 2 ? 3 : 1; if (o.blink) q.blink = 1; if (L.eyeWide) q.fright = 1; paint(p, whole(L), q); };

  // how big somebody's picture is in a row of a menu: what the row asks for, but never higher or wider than the row (they are taller than they were)
  LC.iconFit = function (it, w, h) { return it.iconScale && (Art.FOLK[it.icon] || /^npc/.test(it.icon)) ? Math.min(it.iconScale, 56 / w, 56 / h) : it.iconScale; };

  // somebody walking in their sleep: eyes shut, arms out, empty hands. tex: their usual picture -> the name of the new one
  function asleep(scene, tex) {
    var key = tex + '_asleep', v = (/^npc_(\w+)_0$/.exec(tex) || [])[1], L = LOOKS[tex] || v && LC.VILLAGERS[v] && whole(LC.VILLAGERS[v].look, v);
    if (!L) return tex;
    if (!scene.textures.exists(key)) {
      LOOKS[key] = Object.assign({}, L, { gear: null, stand: 'reach', mood: null });
      Art.make(scene, key, 8, 8, function (p) { paint(p, LOOKS[key], sleepPose); });
    }
    return key;
  }
  var sleepPose = { blink: 1, n: [14, 1], r: [12, 3], m: '' };

  // Only paint a walk the first time somebody takes a step. Some chapters
  // give people different clothes or props on the road (Jusoh's pan, for example).
  function walk(scene, base, fright) {
    var first = base + '_0', asleep = /_asleep$/.test(base), id = base.slice(4);
    var L = LOOKS[base + '_w1'] || LOOKS[first] || LOOKS[base];
    if (!L && /^npc20_/.test(base)) {
      var neighbour = LC.C20.folk[base.slice(6)];
      if (neighbour) L = whole(neighbour.look, base.slice(6));
    }
    if (!L && /^npc_/.test(base)) {
      var helper = id.slice(0, 2) === 'h_', v = helper ? LC.HELPERS[id.slice(2)] : LC.VILLAGERS[id];
      if (v && v.look && !v.glow && !v.sprite) L = whole(v.look, id);
    }
    if (!L || L.float || L.tail) return null;
    var keys = [];
    for (var i = 0; i < 4; i++) {
      var key = base + (fright ? '_fright' : '_stride') + i;
      if (!scene.textures.exists(key)) {
        var pose = { step: i + 1 };
        if (asleep) Object.assign(pose, sleepPose);
        if (fright) pose.fright = 1;
        scene.textures.addCanvas(key, picture(L, pose));
      }
      keys.push(key);
    }
    return { keys: keys, stride: 28 * sizeOf(L) };
  }

  LC.StoryFolk = { asleep: asleep, walk: walk, picture: picture, face: face, paint: paint, small: small, put: put, dress: dress, gear: GEAR, hats: HATS, looks: LOOKS, whole: whole };
})(window.LC);
