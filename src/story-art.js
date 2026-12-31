/* The story and Lima Pendekar share their cast and rainforest palette.
 * Only pictures change: map footprints, harvest positions and story forms remain intact. */
(function (LC) {
  'use strict';
  var Art = LC.Art, packs = {}, keys = {};
  var cast = {
    npc_badangK: 'badang', npc_belalang: 'belalang', npc_lampir: 'lampai',
    npc_semaun: 'semaun', npc_kesuma: 'kesuma', npc_bualang: 'bualang',
    maklampir: 'lampai', lampir6: 'lampai', bualang7: 'bualang'
  };
  var sizes = { kancil: 0.6, naga: 0.52, kelam: 1.15, kudin: 0.68, leman: 0.68, sani: 0.68, maya: 0.68, tanggang_arwah: 0.7 };
  var guests = {
    npc_puteri_ledang: 'ledang', npc_sejinjang: 'sejinjang', npc_puteri_bongsu: 'bongsu',
    npc_tanggang: 'tanggang_arwah', npc19_maya: 'maya', npc18_kudin: 'kudin', npc18_leman: 'leman', npc18_sani: 'sani'
  };
  // Story characters walk with one foot on the ground even where the
  // shared combat run has both in the air. The stance spans half a stride.
  var feet = [[[-7, 0], [7, 0]], [[-2, 4], [0, 0]], [[7, 0], [-7, 0]], [[0, 0], [1, 3]]];
  function grounded(q, i) {
    return Object.assign({}, q, { f: feet[i], y: 0, b: i % 2 ? 0 : 1, l: 2 });
  }
  function pack(kind) {
    if (packs[kind]) return packs[kind];
    var frames = {}, radius = 0, top = LC.MobaArt.tools.floor, moves = ['stand'];
    if (Object.values(cast).includes(kind)) moves.push('walk', 'attack', 'cast');
    else if (kind === 'maya') moves.push('walk', 'sad');
    else if (kind !== 'tanggang_arwah' && kind !== 'naga' && kind !== 'kelam') moves.push('walk');
    moves.forEach(function (move) {
      var onFoot = move === 'walk' && !/^(bualang|maya|bongsu|kancil)$/.test(kind);
      frames[move] = LC.MobaArt.actorFrames(kind, move, onFoot ? grounded : null);
      frames[move].forEach(function (c) {
        var d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        for (var y = 0; y < c.height; y++) for (var x = 0; x < c.width; x++) {
          if (d[(y * c.width + x) * 4 + 3]) { radius = Math.max(radius, Math.abs(x + 0.5 - c.width / 2) + 0.5); top = Math.min(top, y); }
        }
      });
    });
    var scale = sizes[kind] || (LC.MobaCast.heroes[kind] ? 0.7 : 0.75);
    return packs[kind] = { frames: frames, scale: scale,
      w: Math.ceil(radius * scale) * 2 + 2,
      h: Math.ceil((LC.MobaArt.tools.floor - top) * scale) + 2 };
  }
  function paintActor(p, kind, move, frame) {
    var a = pack(kind), pics = a.frames[move], c = pics[frame % pics.length], ctx = p.ctx;
    ctx.imageSmoothingEnabled = false;
    var w = Math.round(c.width * a.scale), h = Math.round(c.height * a.scale);
    var x = Math.round((p.w - w) / 2), y = Math.round(p.h - 1 - LC.MobaArt.tools.floor * h / c.height);
    ctx.drawImage(c, x, y, w, h);
    // The mirror twins' red eyes follow the head through each walking pose.
    if (c.eyes) ctx.canvas.mirrorEyes = c.eyes.map(function (eye) {
      return [x + Math.floor((eye[0] + 1) * w / c.width), y + Math.floor((eye[1] + 1) * h / c.height)];
    });
  }
  function actor(key, kind, move, frame) {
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

  Object.keys(guests).forEach(function (key) {
    var kind = guests[key];
    actor(key + '_0', kind, 'stand', 0);
    actor(key + '_1', kind, 'stand', 1);
    if (kind === 'maya' || LC.MobaCast.friends[kind]) {
      actor(key + '_w1', kind, 'walk', 0);
      actor(key + '_w2', kind, 'walk', 2);
      if (LC.MobaCast.friends[kind]) {
        actor(key + '_w3', kind, 'walk', 1);
        actor(key + '_w4', kind, 'walk', 3);
      }
    }
  });
  actor('npc19_maya_sad', 'maya', 'sad', 0);
  actor('sp_naga', 'naga', 'stand', 0);
  actor('sikelam_0', 'kelam', 'stand', 0);
  actor('sikelam_1', 'kelam', 'stand', 1);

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
          keys[key] = kind;
          return { key: key };
        });
        scene.anims.create({ key: 'story_' + prefix + '_' + move, frames: frames,
          frameRate: move === 'walk' ? 8 : 9, repeat: move === 'walk' ? -1 : 0 });
      });
    });
  };
  function walk(scene, base, fright) {
    if (/^(npc|mirror)18_/.test(base)) return { keys: [1, 3, 2, 4].map(function (i) { return base + '_w' + i; }), stride: 28 * sizes.kudin };
    var kind = keys[base + '_0'];
    if (!kind) return LC.StoryFolk.walk(scene, base, fright);
    var a = pack(kind);
    if (!a.frames.walk || kind === 'bualang') return null;
    var frames = a.frames.walk.map(function (_, i) {
      var key = 'story_' + base + '_walk' + i;
      if (!scene.textures.exists(key)) Art.make(scene, key, a.w, a.h, function (p) { paintActor(p, kind, 'walk', i); });
      return key;
    });
    return { keys: frames, stride: 28 * a.scale };
  }
  LC.StoryArt = { cast: cast, keys: keys, pack: pack, actor: actor, walk: walk, feet: feet };
})(window.LC);
