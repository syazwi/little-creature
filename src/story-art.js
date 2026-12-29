/* The story and Lima Pendekar share their cast and rainforest palette. Whoever has a painted sheet (hero-art.js) is painted here too: see `repaint`.
 * Only pictures change: map footprints, harvest positions and story forms remain intact. */
(function (LC) {
  'use strict';
  var Art = LC.Art, packs = {}, keys = {}, poses = {};
  var cast = {
    npc_badangK: 'badang', npc_belalang: 'belalang', npc_lampir: 'lampai',
    npc_semaun: 'semaun', npc_kesuma: 'kesuma', npc_bualang: 'bualang',
    maklampir: 'lampai', lampir6: 'lampai', bualang7: 'bualang'
  };
  function painted(kind) { return !!LC.HeroArt && LC.HeroArt.has(kind); }
  function size(kind) { return kind === 'kancil' ? 0.6 : 0.75; }
  var MOVES = { stand: [0, 1], walk: [2, 3, 4, 5], attack: [6, 7, 8], cast: [9, 10, 11] };   // the poses of a painted sheet
  function pack(kind) {
    if (packs[kind]) return packs[kind];
    if (painted(kind)) { var b = LC.HeroArt.box(kind, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], size(kind)); return packs[kind] = { frames: MOVES, painted: true, scale: size(kind), w: b.w, h: b.h }; }
    var frames = {}, left = 44, top = 66, right = 44;
    ['stand', 'walk', 'attack', 'cast'].forEach(function (move) {
      frames[move] = LC.MobaArt.actorFrames(kind, move);
      frames[move].forEach(function (c) {
        var d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        for (var y = 0; y < c.height; y++) for (var x = 0; x < c.width; x++) {
          if (d[(y * c.width + x) * 4 + 3]) { left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); }
        }
      });
    });
    var scale = size(kind);
    return packs[kind] = { frames: frames, scale: scale,
      w: Math.ceil(Math.max(44 - left, right - 44 + 1) * scale) * 2 + 2,
      h: Math.ceil((66 - top) * scale) + 2 };
  }
  function paintActor(p, kind, move, frame) {
    var a = pack(kind), pics = a.frames[move], c = pics[frame % pics.length], ctx = p.ctx;
    if (a.painted) return;   // repaint() does it, once every picture is there
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(c, Math.round(p.w / 2 - 44 * a.scale), Math.round(p.h - 1 - 66 * a.scale),
      Math.round(c.width * a.scale), Math.round(c.height * a.scale));
  }
  function actor(key, kind, move, frame) {
    poses[key] = [kind, move, frame];
    // The getter is evaluated at boot, after every hero painter has registered.
    Art.FOLK[key] = { get w() { return pack(kind).w; }, get h() { return pack(kind).h; },
      draw: function (p) { paintActor(p, kind, move, frame); } };
    keys[key] = kind;
  }
  Object.keys(cast).forEach(function (prefix) {
    [0, 1].forEach(function (f) { actor(prefix + '_' + f, cast[prefix], 'stand', f); });
  });
  actor('kancil20_0', 'kancil', 'stand', 0);
  actor('kancil20_w1', 'kancil', 'walk', 0); actor('kancil20_w2', 'kancil', 'walk', 2);

  function honey(p, x, y, full) {
    p.line(x - 6, y - 4, x + 6, y - 5, '#352b25', 3);
    p.line(x - 6, y - 5, x + 6, y - 6, '#a58856');
    p.ell(x, y + 1, full ? 5 : 3, full ? 7 : 4, '#533b24');
    p.ell(x - 1, y, full ? 4 : 2, full ? 6 : 3, full ? '#c28c39' : '#866740');
    if (full) {
      for (var row = -3; row <= 5; row += 2) for (var col = -2; col <= 2; col += 2) {
        p.px(x + col + (row % 3 === 0 ? 1 : 0), y + row, '#8c5b2c');
      }
      p.line(x - 2, y - 3, x + 1, y - 4, '#f4d582'); p.px(x - 2, y - 2, '#ffe8aa');
    }
  }
  function paintTrees(scene) {
    var crowns = LC.MobaArt.brush.crowns();
    ['jtree', 'jtree2', 'beringin'].forEach(function (key, kind) {
      var old = scene.textures.get(key).getSourceImage(), w = old.width, h = old.height;
      Art.make(scene, key, w, h, function (p, ctx) {
        var cx = Math.floor(w / 2), base = h - 2;
        p.ell(cx, base, w * .35, 2, '#1b3028');
        p.poly([[cx - 3, 17], [cx + 4, 17], [cx + 5, base - 5], [cx + 12, base],
          [cx + 2, base - 2], [cx, base], [cx - 9, base], [cx - 4, base - 7]], '#503e2e');
        p.line(cx - 1, 26, cx - 2, base - 4, '#9b8159', 2);
        p.line(cx + 3, 31, cx + 4, base - 3, '#6e573c', 2);
        if (key === 'beringin') {
          [-19, -12, 11, 18].forEach(function (dx, i) {
            p.line(cx + dx, 22, cx + dx + (i % 2 ? 2 : -2), base - 3 - i % 2 * 8, '#584d36');
            p.line(cx + dx + 1, 24, cx + dx + (i % 2 ? 3 : -1), base - 5 - i % 2 * 8, '#8e8053');
          });
        }
        ctx.drawImage(crowns[kind], cx - 19, 1);
        if (w > 45) { ctx.drawImage(crowns[3], 1, 8); ctx.drawImage(crowns[4], w - 39, 6); ctx.drawImage(crowns[2], cx - 19, 0); }
        p.rect(cx - 5, base - 4, 3, 1, '#70834b');
      });
    });
    Art.make(scene, 'tualang', 80, 128, function (p, ctx) {
      p.ell(40, 124, 29, 3, '#1b3028');
      // Buttresses flare at the ground; the trunk stays narrow above them.
      p.poly([[35, 35], [44, 34], [47, 98], [63, 123], [51, 121], [42, 111],
        [43, 126], [35, 126], [34, 112], [24, 122], [14, 124], [30, 99]], '#342f29');
      p.poly([[36, 38], [42, 37], [43, 99], [50, 116], [39, 107], [38, 123],
        [34, 120], [34, 104], [24, 118], [33, 98]], '#817455');
      p.line(36, 48, 36, 100, '#b1a17a', 2); p.line(42, 47, 44, 101, '#5e5944', 2);
      p.line(34, 99, 24, 119, '#b1a17a'); p.line(44, 104, 57, 120, '#99845d');
      for (var y = 55; y < 103; y += 8) { p.rect(38, y, 3, 1, '#625b45'); p.px(35, y + 4, '#c3b389'); }
      [[17, 33], [63, 30], [56, 54]].forEach(function (q) {
        p.line(40, 67, q[0], q[1], '#3d362a', 5); p.line(39, 65, q[0], q[1], '#93805a', 2);
      });
      // Separate crowns, at native pixel size, give the canopy layered lobes.
      [[3, 17, 1], [38, 17, 4], [13, 4, 0], [32, 1, 2], [21, 21, 3], [43, 7, 0], [0, 6, 4]].forEach(function (q) {
        ctx.drawImage(crowns[q[2]], q[0], q[1]);
      });
      honey(p, 57, 61, true); honey(p, 23, 51, true);
      p.line(31, 63, 28, 95, '#526742'); p.line(28, 95, 31, 109, '#526742');
      [[29, 84], [28, 96], [31, 106], [46, 115]].forEach(function (q) { p.ell(q[0], q[1], 3, 1, '#78944c'); });
    });
    [false, true].forEach(function (empty) {
      Art.make(scene, 'fg_honey' + (empty ? '_e' : ''), 20, 22, function (p) {
        p.ell(10, 20, 8, 1, '#263a2b'); honey(p, 10, 11, !empty);
        if (!empty) { p.px(3, 4, '#f3cf6f'); p.px(16, 9, '#f3cf6f'); }
      });
    });
  }

  // ------------------------------------------------------------------ the painted ones
  // others of the story who are heroes of Lima Pendekar as well: [sheet, size, width, height, { key ending: pose }]. Their wild and human forms stay as they were
  var ALSO = {
    npc_puteri_ledang: ['ledang', 0.7, 18, 28, { _0: 0, _1: 1 }], npc_sejinjang: ['sejinjang', 0.7, 18, 29, { _0: 0, _1: 1 }], npc_puteri_bongsu: ['bongsu', 0.7, 18, 28, { _0: 0, _1: 1 }],
    npc_tanggang: ['tanggang', 0.7, 18, 27, { _0: 0, _1: 1 }], npc19_maya: ['maya', 0.68, 18, 27, { _0: 0, _1: 1, _w1: 2, _w2: 4, _sad: 13 }],
    npc18_kudin: ['kudin', 0.68, 18, 25, { _0: 0, _1: 1, _w1: 2, _w2: 3 }], npc18_leman: ['leman', 0.68, 18, 24, { _0: 0, _1: 1, _w1: 2, _w2: 3 }], npc18_sani: ['sani', 0.68, 18, 24, { _0: 0, _1: 1, _w1: 2, _w2: 3 }],
    sp_naga: ['naga', 0.56, 24, 22, { '': 0 }], kelam: ['kelam', 0.6, 18, 25, { _0: 2, _1: 4 }], sikelam: ['kelam', 1.3, 44, 52, { _0: 2, _1: 4 }]
  }, FACES = { bongsu_face: ['bongsu', 24, 24], maklampir_face: ['lampai', 24, 26], sikelam_face: ['kelam', 24, 26] };
  // Pelita, once there is a lantern (stage 2). Every mood is a pose, and every stage keeps what it brought: the flower, the crown, the ring of the full moon, the white light
  var MOOD = { normal: 0, happy: 1, sad: 13, sleepy: 14, look: 2, bite: 2, bliss: 10, yuck: 12 }, GROWN = { 2: 0.56, 3: 0.59, 4: 0.6, 5: 0.6, 6: 0.62 };
  function dot(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  function shape(g, pts, fill, line) { g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 0.7; g.strokeStyle = line; g.fillStyle = fill; g.stroke(); g.fill(); }
  function pelita(stage, mood) {
    var low = mood === 'sad' || mood === 'sleepy' ? 5 : 0, k = GROWN[stage], top = -21.5 * k / 0.56 * 0.92 + low;
    return {
      under: stage < 5 ? null : function (g) {   // the ring, in pieces as before
        var white = stage === 6, cy = -10; g.fillStyle = white ? 'rgba(255,255,255,0.3)' : 'rgba(255,240,190,0.22)'; g.beginPath(); g.arc(0, cy, 11.5, 0, 7); g.fill();
        g.lineWidth = 1.1; g.strokeStyle = white ? '#ffc94a' : '#fff0b8'; for (var i = 0; i < 10; i++) { g.beginPath(); g.arc(0, cy, 12, i * Math.PI / 5 + 0.1, i * Math.PI / 5 + 0.46); g.stroke(); }
      },
      over: function (g) {
        if (stage === 3) { for (var i = 0; i < 5; i++) dot(g, -4.2 + Math.cos(i * 1.257) * 1.5, top + 7.6 + Math.sin(i * 1.257) * 1.5, 1.25, '#fff6f2'); dot(g, -4.2, top + 7.6, 1, '#ffd166'); shape(g, [[-6.8, top + 8.6], [-8.8, top + 7.6], [-7.6, top + 9.8]], '#5fa04a', '#2f5a2c'); }
        if (stage === 4 || stage === 5) { shape(g, [[-4.6, top + 7.4], [-5, top + 3.4], [-2.6, top + 5], [-0.4, top + 1.8], [1.8, top + 5], [4.2, top + 3.4], [3.8, top + 7.4]], '#ffcf4a', '#8a5a1c'); dot(g, -0.4, top + 5.7, 0.8, '#e0463c'); }
        if (mood === 'bite') { g.fillStyle = '#4a1f34'; g.beginPath(); g.ellipse(2.7, -8.6, 1.9, 2.3, 0, 0, 7); g.fill(); g.fillStyle = '#ff7a8a'; g.beginPath(); g.ellipse(2.7, -7.3, 1.2, 0.9, 0, 0, 7); g.fill(); }
      }
    };
  }
  function repaint(scene) {
    var H = LC.HeroArt; if (!H) return;
    Object.keys(poses).forEach(function (key) { var q = poses[key], a = pack(q[0]); if (!a.painted || !scene.textures.exists(key)) return; var list = MOVES[q[1]]; H.sprite(scene, key, q[0], [list[q[2] % list.length]], a.scale, a.w, a.h, a.h - 1); });
    Object.keys(ALSO).forEach(function (key) { var q = ALSO[key]; if (H.has(q[0])) Object.keys(q[4]).forEach(function (end) { if (scene.textures.exists(key + end)) H.sprite(scene, key + end, q[0], [q[4][end]], q[1], q[2], q[3], q[3] - 1); }); });
    Object.keys(FACES).forEach(function (key) { var q = FACES[key]; if (H.has(q[0]) && scene.textures.exists(key)) H.face(scene, key, q[0], q[1], q[2]); });
    if (H.has('pelita')) Object.keys(GROWN).forEach(function (stage) { Art.GHOST_EXPR.forEach(function (mood) { var key = 'ghost_' + stage + '_' + mood; if (scene.textures.exists(key)) H.sprite(scene, key, 'pelita', [MOOD[mood] || 0], GROWN[stage], 20, 22, 21, pelita(+stage, mood)); }); });
  }

  var landmarks = Art.paintLandmarks;
  Art.paintLandmarks = function (scene) { landmarks(scene); paintTrees(scene); };
  var generate = Art.generate;
  Art.generate = function (scene, sheet) {
    generate(scene, sheet);
    Object.keys(cast).forEach(function (prefix) {
      var kind = cast[prefix], a = pack(kind);
      ['walk', 'attack', 'cast'].forEach(function (move) {
        var frames = a.frames[move].map(function (_, i) {
          var key = 'story_' + prefix + '_' + move + i;
          Art.make(scene, key, a.w, a.h, function (p) { paintActor(p, kind, move, i); });
          keys[key] = kind; poses[key] = [kind, move, i];
          return { key: key };
        });
        scene.anims.create({ key: 'story_' + prefix + '_' + move, frames: frames,
          frameRate: move === 'walk' ? 8 : 9, repeat: move === 'walk' ? -1 : 0 });
      });
    });
    repaint(scene);
  };
  LC.StoryArt = { cast: cast, keys: keys, pack: pack };   // its What's new note (v3.82) is in scenes/TitleLobby.js, with all the others
})(window.LC);
