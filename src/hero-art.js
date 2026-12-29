/* The painted heroes. One sheet of 16 poses for each hero (src/hero-sheets.js, made by tools/bake-hero-art.cjs) serves the story and Lima Pendekar.
 * Only pictures change here: every picture keeps the name, the place of the feet and the time it had. A hero without a sheet, or a device that cannot
 * read one, keeps the old drawing (moba-art*.js, story-art.js), which is painted from the same names.
 * Poses: 0 stand, 1 blink, 2 to 5 walk, 6 wind up, 7 strike, 8 rest, 9 to 11 skill, 12 hurt, 13 kneel, 14 knocked out, 15 ultimate. The three friends have
 * four more: Leman and Sani step forward too. */
(function (LC) {
  'use strict';
  var S = LC.HeroSheets, K = S.k, W = 88, H = 70, FLOOR = 66, on = {};
  // each action: wind up, strike, rest. Where a hero says nothing, the first line counts
  var ACTS = {
    all: { attack: [6, 7, 8], attackb: [9, 11, 8], attackc: [10, 11, 8], attackhi: [6, 7, 8], attacklo: [6, 7, 8], big: [9, 15, 8], cast: [9, 11, 8], castb: [9, 10, 8], castc: [9, 11, 8], castd: [9, 15, 8], casthi: [6, 7, 8], castlo: [6, 7, 8], ult: [9, 10, 15] },
    badang: { attackb: [8, 11, 8], attackc: [10, 15, 8], big: [10, 15, 8], cast: [10, 11, 8], ult: [10, 10, 15] },   // he leaps, and comes down on both fists
    belalang: { attackb: [9, 7, 8], attackc: [15, 7, 8], attackhi: [10, 11, 8], casthi: [10, 11, 8], big: [15, 7, 8], cast: [9, 7, 8], castb: [9, 15, 8], ult: [9, 15, 15] },
    lampai: { big: [10, 7, 8], ult: [9, 15, 15] },
    semaun: { attackb: [9, 10, 8], attackc: [15, 7, 11], big: [15, 7, 8], cast: [6, 7, 11], castb: [9, 10, 8], castc: [9, 10, 11], castd: [15, 7, 8], ult: [9, 15, 15] },
    pelita: { attackb: [9, 7, 8], big: [10, 7, 8], cast: [9, 11, 8], castb: [9, 10, 8] },
    kancil: { attackb: [9, 11, 8], big: [10, 7, 8] },
    kesuma: { attackb: [9, 11, 8], attackc: [9, 15, 8], cast: [6, 7, 8], castb: [9, 10, 8], castc: [9, 11, 8], castd: [15, 15, 8], ult: [9, 11, 10] },
    bualang: { attackc: [10, 7, 8], ult: [9, 15, 15] },
    sejinjang: { attackb: [15, 7, 8], attackc: [15, 7, 8], big: [15, 7, 8], cast: [15, 7, 8], castb: [9, 11, 8], ult: [15, 15, 7] },
    ledang: { attackb: [10, 7, 8], cast: [10, 11, 8] },
    naga: { attackb: [10, 7, 8], big: [10, 11, 8], cast: [10, 11, 8], ult: [10, 15, 11] },
    tanggang: { attackb: [9, 7, 8] },
    bongsu: { attackb: [10, 7, 8], big: [6, 11, 8], cast: [9, 11, 8] },
    maya: { attackb: [9, 7, 8], big: [9, 11, 8] },
    sekawan: { attackb: [16, 17, 8], attackc: [18, 19, 8], big: [10, 15, 8], cast: [6, 7, 8], castb: [9, 11, 8] },   // Kudin, Leman and Sani by turns, then all of them
    kelam: { attackb: [9, 7, 8], attackc: [10, 7, 8], big: [10, 7, 8], cast: [9, 11, 8] }
  };
  // the top of the head from the feet, right and up, for whoever does not hold it straight over them (a crown and the stars go there)
  var HEADS = { kancil: [11, 27], bualang: [4, 34], maya: [6, 38], kelam: [5, 39], naga: [3, 38] };
  var STEPS = ['_in', '0', '0m', '1', '1m', '2', '_out'];
  // [pose, right, up, wide, high]: between two poses the same picture leans into the move, or gathers itself
  function pose(kind, act, step) {
    if (act === 'stand') return step === '1' ? [1] : step === '0m' ? [0, 0, 0, 1.012, 0.982] : [0];
    if (act === 'walk') return step.length > 1 ? [2 + +step[0], 0.6, 0.8] : [2 + +step];
    if (act === 'hurt') return [12];
    if (act === 'ko') return step === '1' ? [14] : step === '0m' ? [13, 0, 0, 1.05, 0.93] : [13];
    var q = (ACTS[kind] || {})[act] || ACTS.all[act];
    return { _in: [q[0], 0.5, 0, 0.99, 1.01], '0': [q[0], -1, 0, 0.98, 1.02], '0m': [q[1], -1, 0, 1.07, 0.96], '1': [q[1]], '1m': act === 'ult' ? [q[2], 0, 0, 1.07, 0.95] : [q[1], -0.7], '2': [q[2]], _out: act === 'ult' ? [q[2]] : [q[2], 0, 0, 1.01, 0.99] }[step];
  }
  function key(kind) { return 'hero_' + kind; }
  function put(tex, page, name, c, w, h, x, y, dw, dh) {   // a picture w by h, on which the painting is drawn at x, y. The game counts in its own pixels, the painting has more
    if (tex.has(name)) tex.remove(name);
    var f = tex.add(name, page, c[0], c[1], c[2], c[3]); f.setTrim(w, h, x, y, dw, dh); f.cutWidth = dw; f.cutHeight = dh; f.painted = c; return f;
  }
  function names(kind) { var out = []; ['stand0', 'stand0m', 'stand1', 'hurt0', 'ko0', 'ko0m', 'ko1'].forEach(function (n) { out.push(n); }); for (var i = 0; i < 4; i++) out.push('walk' + i, 'walk' + i + 'm'); Object.keys(ACTS.all).forEach(function (a) { STEPS.forEach(function (s) { out.push(a + s); }); }); return out.map(function (n) { return kind + '_' + n; }); }
  function spot(kind, q) { var c = S.heroes[kind].cells[q[0]], sx = (q[3] || 1) / K, sy = (q[4] || 1) / K; return { c: c, x: W / 2 + (q[1] || 0) + c[4] * sx, y: FLOOR - (q[2] || 0) + c[5] * sy, w: c[2] * sx, h: c[3] * sy }; }
  function split(name) { var m = /^([a-z]+)_([a-z]+?)(\d+m?|_in|_out)$/.exec(name); return m && [m[1], m[2], m[3]]; }

  LC.HeroArt = {
    w: W, h: H, floor: FLOOR, has: function (kind) { return !!on[kind]; }, pose: pose, names: names, head: function (kind) { return on[kind] && HEADS[kind] || null; },
    preload: function (scene) { Object.keys(S.heroes).forEach(function (k) { if (!scene.textures.exists(key(k))) scene.load.image(key(k), S.heroes[k].img); }); },
    prepare: function (scene) {   // before anything is painted
      if (scene.game.renderer.type !== Phaser.WEBGL) return;
      Object.keys(S.heroes).forEach(function (k) {
        if (!scene.textures.exists(key(k))) return;
        var t = scene.textures.get(key(k)), im = t.getSourceImage(); if (im.width !== S.heroes[k].w || im.height !== S.heroes[k].h) return;
        t.setFilter(Phaser.Textures.FilterMode.LINEAR); on[k] = im;
      });
    },
    // the pictures of Lima Pendekar, into its atlas
    dress: function (tex, anchor, height) {
      Object.keys(on).forEach(function (kind) {
        if (!LC.MobaData.heroes[kind]) return;
        var page = tex.source.length, q = S.heroes[kind]; tex.source.push(new Phaser.Textures.TextureSource(tex, on[kind], q.w, q.h)); tex.source[page].setFilter(Phaser.Textures.FilterMode.LINEAR);
        names(kind).concat(kind + '_card').forEach(function (n) { var m = n === kind + '_card' ? null : split(n), s = spot(kind, m ? pose(kind, m[1], m[2]) : [0]); put(tex, page, n, s.c, W, H, s.x, s.y, s.w, s.h); anchor[n] = FLOOR / H; });
        put(tex, page, kind + '_face', q.face, 24, 24, 0, 0, 24, 24); height[kind] = q.tall;
      });
    },
    // A picture of the story, which keeps its key. The game sees one of w by h, with the feet at `foot`; the painting may be larger than that.
    // size: how big, next to Lima Pendekar. o: { under, over }: more to draw behind and in front, on a canvas that counts in pixels of the game from the feet
    sprite: function (scene, id, kind, q, size, w, h, foot, o) {
      var s = spot(kind, q), pad = o ? 9 : 0, x = (s.x - W / 2) * size - pad, y = (s.y - FLOOR) * size - pad, dw = s.w * size + pad * 2, dh = s.h * size + pad * 2, k = Math.min(6, K / size), c = document.createElement('canvas'), g = c.getContext('2d');
      c.width = Math.ceil(dw * k); c.height = Math.ceil(dh * k); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.scale(k, k); g.translate(-x, -y);
      if (o && o.under) o.under(g); g.drawImage(on[kind], s.c[0], s.c[1], s.c[2], s.c[3], x + pad, y + pad, s.w * size, s.h * size); if (o && o.over) o.over(g);
      this.key(scene, id, c, w, h, w / 2 + x, foot + y, c.width / k, c.height / k);
    },
    face: function (scene, id, kind, w, h) { var q = S.heroes[kind].face, c = document.createElement('canvas'), side = Math.min(w, h); c.width = q[2]; c.height = q[3]; c.getContext('2d').drawImage(on[kind], q[0], q[1], q[2], q[3], 0, 0, q[2], q[3]); this.key(scene, id, c, w, h, (w - side) / 2, h - side, side, side); },
    key: function (scene, id, c, w, h, x, y, dw, dh) {
      var had = scene.textures.exists(id), t = had ? scene.textures.get(id) : scene.textures.addCanvas(id, c), f = t.get();
      if (had) {   // the same texture and the same frame, for the animations that know them already: only what is on it changes
        var old = t.source[0], page = new Phaser.Textures.TextureSource(t, c, c.width, c.height); t.source[0] = page; f.source = page; f.setSize(c.width, c.height, 0, 0); old.destroy();
        if (t.canvas) { t.canvas = c; t.context = c.getContext('2d'); t._source = page; t.width = c.width; t.height = c.height; t.imageData = t.data = t.pixels = null; }
      }
      t.setFilter(Phaser.Textures.FilterMode.LINEAR); f.setTrim(w, h, x, y, dw, dh); f.cutWidth = dw; f.cutHeight = dh;
    },
    box: function (kind, poses, size) { var wide = 0, high = 0; poses.forEach(function (n) { var s = spot(kind, [n]); wide = Math.max(wide, W / 2 - s.x, s.x + s.w - W / 2); high = Math.max(high, FLOOR - s.y); }); return { w: Math.ceil(wide * size) * 2 + 2, h: Math.ceil(high * size) + 2 }; }
  };
})(window.LC);
