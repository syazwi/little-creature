/* You in the story, drawn like the heroes of Lima Pendekar (v3.99). My Hero already had your look there (LC.MobaArt.wira: hair, outfit
 * and skin of LC.Avatar), so the farm uses the same painter, at the size of everybody else in the story (story-folk.js).
 * It takes the place of three things that art-folk.js and art-silat.js did with the Sunnyside farmer, and keeps their names, so the
 * World, the Arena and the lessons need to know nothing: the moves `<pl>_m_<move>_<i>` with Art.MOVES (standing, walking, digging,
 * watering, fishing ...), the pictures `<pl>_down|side|up_<f>`, and the silat and batu angkat poses of LC.silatArt.
 * A move takes as long as it took before (sec), so nothing in the game is quicker or slower than it was. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var Art = LC.Art, R = LC.MobaArt.wira, P = LC.MobaArt.pen, F = LC.StoryFolk, G = F.gear, K = 0.67, CX = P.CX, FLOOR = P.FLOOR, ST = P.ST, W1 = P.W1, W2 = P.W2;
  var STEEL = '#c3cedb', STEEL2 = '#8a98ab', WOOD = '#8a5a34', WOOD2 = '#c98f5a';

  // ------------------------------------------------------------------ what you hold: at the hand h, pointing along d. q: the pose
  var TOOL = {
    hoe: function (p, h, d) { P.seg(p, h, d, -9, 14, '#5f3c22', 2); P.seg(p, h, d, -9, 13, WOOD2, 1, -0.6); P.seg(p, h, d, 14, 14.5, STEEL2, 3, 1); P.seg(p, h, d, 14, 14.5, STEEL, 3, 4); P.seg(p, h, d, 13, 13.4, STEEL, 3, 7); P.seg(p, h, d, 15, 15.3, '#ffffff', 1, 5); },
    pick: function (p, h, d) {
      P.seg(p, h, d, -8, 14, '#5f3c22', 2); P.seg(p, h, d, -8, 13, WOOD2, 1, -0.6);
      for (var i = -9; i <= 9; i++) { var u = P.at(h, d, 14 - i * i * 0.045, i), t = Math.abs(i) > 7 ? 1 : Math.abs(i) > 4 ? 2 : 3; p.rect(Math.round(u[0]) - (t >> 1), Math.round(u[1]) - (t >> 1), t, t, i < -3 ? '#e8eef6' : i > 3 ? STEEL2 : STEEL); }
    },
    can: function (p, h, d, q) {   // a tin watering can. q.pour: how far the water has come
      p.poly([P.at(h, d, -2, 2), P.at(h, d, 7, 2), P.at(h, d, 8, 10), P.at(h, d, -3, 10)], '#5b87b5'); P.seg(p, h, d, -1, 6, '#9cc4e8', 1, 3); P.seg(p, h, d, -2, 7, '#3f638c', 1, 9);
      P.seg(p, h, d, -1, -1.4, '#3f638c', 1, 0); P.seg(p, h, d, 6, 6.4, '#3f638c', 1, 0); P.seg(p, h, d, -1, 6, '#7ba6d0', 1, -0.6);
      var a = P.at(h, d, 7, 8), b = P.at(h, d, 14, 2); p.line(a[0], a[1], b[0], b[1], '#7ba6d0', 2); p.rect(b[0], b[1] - 1, 2, 4, '#c8e2f6');
      if (q.pour) for (var i = 0; i < 9; i++) { var k = (i * 0.37 + q.pour * 0.21) % 1, x = b[0] + 2 + k * 5 + i % 3, y = b[1] + 1 + k * (FLOOR - b[1] - 2); p.rect(x, y, 1, 2, i % 3 ? '#8fd3ff' : '#e8f8ff'); }
    },
    rod: function (p, h, d, q) {   // bamboo, bent by q.bend. The game draws the line from its end
      P.seg(p, h, d, -5, 1, '#6a4029', 2); p.rect(h[0] + d[0] * 3 - 1, h[1] + d[1] * 3 + 1, 3, 3, '#5a6678');
      for (var i = 1; i <= 27; i++) { var u = P.at(h, d, i, (q.bend || 0) * i * i / 729), c = i % 6 === 0 ? '#7d4e24' : i < 14 ? '#c98f4e' : '#e8b870'; p.rect(Math.round(u[0]), Math.round(u[1]), 1, i < 14 ? 2 : 1, c); }
    }
  };
  function tipOf(q) {   // where the rod ends, from your feet, in the pixels of the story
    var g = FLOOR - 1 - (q.y || 0), hip = g - 8 + Math.min(q.b || 0, 6), sy = hip - 8 + Math.max(0, (q.b || 0) - 6), h = [CX + (q.l || 0) + q.n[0], sy + q.n[1]], len = Math.hypot(q.w[0], q.w[1]), u = P.at(h, [q.w[0] / len, q.w[1] / len], 27, q.bend || 0);
    return [Math.round((u[0] - CX) * K), Math.round((u[1] - FLOOR) * K)];
  }

  // ------------------------------------------------------------------ the moves
  function pose(q, more) { return Object.assign({ bare: 1 }, q, more); }
  function between(a, b, k) {   // the picture between two poses
    function mid(u, v) { return Array.isArray(u) && Array.isArray(v) ? u.map(function (x, i) { return mid(x, v[i]); }) : typeof u === 'number' && typeof v === 'number' ? u + (v - u) * k : k < 0.5 ? u : v; }
    var q = {}, o; for (o in a) q[o] = o in b ? mid(a[o], b[o]) : a[o];
    ['b', 'l', 'y', 'hs'].forEach(function (o) { q[o] = Math.round(mid(a[o] || 0, b[o] || 0)); }); q.f = q.f.map(function (u) { return u.map(Math.round); }); q.n = q.n.map(Math.round); q.r = q.r.map(Math.round); return q;
  }
  var RIDE = { f: ST, n: [9, 4], r: [8, 2], m: 'glad' };   // astride, with both hands in front of you. The feet: see generatePlayerMoves
  function smooth(list) { var out = []; list.forEach(function (q, i) { out.push(q, between(q, list[(i + 1) % list.length], 0.5)); }); return out; }
  var STAND = pose({ f: ST, n: [2, 10], r: [-5, 9] }), BREATH = pose(STAND, { b: 1, n: [2, 9], r: [-5, 8] });
  var WALK = P.steps(0, [[[8, 5], [-7, 6]], [[8, 4], [-3, 8]], [[9, 4], [4, 7]]], 'none', { bare: 1 });
  // a step is one hand forward, then the other
  var STRIDE = [{ n: [-6, 8], r: [8, 6] }, { n: [0, 10], r: [2, 9] }, { n: [8, 6], r: [-7, 7] }, { n: [2, 10], r: [-3, 9] }];
  WALK = WALK.map(function (q, i) { return Object.assign(q, STRIDE[i]); });
  var LIFT = { n: [7, -15], r: [-3, -15] };
  function hoe(q) { return pose(q, { tool: TOOL.hoe, two: 1 }); }
  function pick(q) { return pose(q, { tool: TOOL.pick, two: 1 }); }
  function can(q) { return pose(q, { tool: TOOL.can }); }
  function rod(q) { return pose(q, { tool: TOOL.rod }); }
  // sec: how long. order: which picture when (left out: each once). loop: again and again
  var MOVES = {
    idle: { sec: 3.4, loop: 1, list: [STAND, BREATH, pose(STAND, { shut: 1 })], order: [0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 2, 1, 1, 1, 1, 0, 0, 0, 0] },
    walk: { sec: 0.6, loop: 1, list: smooth(WALK) },
    carry: { sec: 0.6, loop: 1, list: smooth(WALK.map(function (q) { return Object.assign({}, q, LIFT); })) },
    dig: { sec: 0.59, list: [hoe({ l: -2, b: 1, f: W1, n: [4, 2], r: [9, 0], w: [0.3, -0.95], m: 'fight' }), hoe({ l: -5, b: 0, f: W1, n: [-4, -11], r: [2, -13], w: [-0.62, -0.78], m: 'fight', hs: 1 }), hoe({ l: 1, b: 2, f: W1, n: [6, -9], r: [10, -11], w: [0.6, -0.8], m: 'fight', hs: 2 }), hoe({ l: 6, b: 5, f: [[-11, 0], [8, 0]], n: [8, 3], r: [13, 4], w: [0.98, 0.14], m: 'fight', hs: 3, dust: 1 }), hoe({ l: 5, b: 6, f: [[-11, 0], [8, 0]], n: [4, 5], r: [9, 6], w: [0.98, 0.12], m: 'fight', hs: 1, dust: 1 }), hoe({ l: 2, b: 3, f: W1, n: [5, 4], r: [10, 3], w: [0.9, -0.2] })], order: [0, 1, 1, 2, 3, 3, 4, 4, 5] },
    water: { sec: 0.5, list: [can({ l: 0, b: 1, f: ST, n: [9, 4], r: [-6, 8], w: [1, 0] }), can({ l: 2, b: 2, f: W1, n: [11, 1], r: [-7, 7], w: [0.94, 0.34], pour: 1 }), can({ l: 2, b: 2, f: W1, n: [11, 0], r: [-7, 7], w: [0.86, 0.5], pour: 3 }), can({ l: 2, b: 2, f: W1, n: [11, 0], r: [-7, 7], w: [0.86, 0.5], pour: 5, m: 'glad' })], order: [0, 1, 2, 3, 2, 3] },
    mine: { sec: 0.5, list: [pick({ l: -4, b: 0, f: W1, n: [-4, -11], r: [2, -13], w: [-0.55, -0.83], m: 'fight', hs: 1 }), pick({ l: 1, b: 2, f: W1, n: [7, -9], r: [11, -11], w: [0.7, -0.7], m: 'fight', hs: 2 }), pick({ l: 6, b: 5, f: [[-11, 0], [8, 0]], n: [10, 4], r: [15, 6], w: [0.9, 0.42], m: 'fight', hs: 3, dust: 1, pow: 1 }), pick({ l: 4, b: 5, f: [[-11, 0], [8, 0]], n: [9, 2], r: [13, 2], w: [0.98, -0.1], m: 'fight', hs: 1 }), pick({ l: 1, b: 2, f: W1, n: [6, 2], r: [10, -1], w: [0.8, -0.6] })], order: [0, 0, 1, 2, 2, 3, 4] },
    doing: { sec: 0.5, list: [pose({ l: 5, b: 5, f: [[-7, 0], [6, 0]], n: [12, 6], r: [7, 9] }), pose({ l: 6, b: 5, f: [[-7, 0], [6, 0]], n: [8, 9], r: [13, 5] })], order: [0, 1, 0, 1] },
    cast: { sec: 0.625, list: [rod({ l: -1, b: 1, f: ST, n: [6, 3], r: [9, 5], w: [0.6, -0.8] }), rod({ l: -5, b: 2, f: W1, n: [-5, -9], r: [2, -4], w: [-0.7, -0.7], bend: -3, hs: 1 }), rod({ l: 1, b: 2, f: W1, n: [8, -8], r: [6, -2], w: [0.3, -0.95], bend: -7, hs: 2 }), rod({ l: 6, b: 3, f: W2, n: [14, 0], r: [10, 4], w: [0.97, -0.2], bend: 5, hs: 3 }), rod({ l: 2, b: 1, f: W1, n: [10, 3], r: [7, 6], w: [0.86, -0.5], bend: 1 })], order: [0, 1, 1, 1, 2, 3, 3, 4] },
    wait: { sec: 1.3, loop: 1, list: [rod({ l: 0, b: 1, f: ST, n: [9, 3], r: [6, 6], w: [0.88, -0.47], bend: 1 }), rod({ l: 0, b: 2, f: ST, n: [9, 2], r: [6, 5], w: [0.88, -0.47], bend: 2 })] },
    reel: { sec: 0.6, loop: 1, list: [rod({ l: -4, b: 4, f: W1, n: [8, -1], r: [9, 5], w: [0.62, -0.78], bend: 9, m: 'fight', hs: 1 }), rod({ l: -6, b: 5, f: W1, n: [7, -3], r: [12, 4], w: [0.5, -0.86], bend: 11, m: 'fight', hs: 2 }), rod({ l: -5, b: 4, f: W1, n: [8, -2], r: [11, 1], w: [0.56, -0.83], bend: 10, m: 'fight', hs: 1 })] },
    caught: { sec: 0.625, list: [rod({ l: -4, b: 3, f: W1, n: [6, -5], r: [9, 2], w: [0.3, -0.95], bend: 6, m: 'fight', hs: 1 }), rod({ l: -1, y: 3, f: [[-5, 1], [5, 3]], n: [5, -13], r: [-7, -10], w: [0.1, -1], bend: 1, m: 'glad', hs: 1 }), rod({ l: 0, f: ST, n: [6, -12], r: [-7, -9], w: [0.2, -0.98], m: 'glad' })], order: [0, 1, 1, 2, 2] },
    attack: { sec: 0.357, list: R.poses.silat.attack.map(function (q) { return pose(q); }) },
    hurt: { sec: 0.4, list: [pose({ l: -4, b: 1, f: [[-7, 0], [6, 3]], e: 1, hs: -3, n: [6, 5], r: [-10, -3] }), pose({ l: -2, b: 2, f: W1, e: 1, hs: -1, n: [5, 7], r: [-7, 3] })], order: [0, 0, 1] }
  };
  // Left and right boot height, arm swing and rise through contact, passing and push-off.
  var STEPS = [[0, 2, 1, 0], [0, 4, 0.7, 0], [0, 5, 0, 3], [0, 2, -0.7, 3],
    [2, 0, -1, 0], [4, 0, -0.7, 0], [5, 0, 0, 3], [2, 0, 0.7, 3]];
  ['up', 'down'].forEach(function (dir) {
    function frame(step, carry, shut) {
      return { onFoot: true, front: dir === 'down', back: dir === 'up', carry: carry, shut: shut,
        left: step[0], right: step[1], swing: carry ? 0 : step[2], rise: step[3] };
    }
    var rest = [0, 0, 0, 0], breath = [0, 0, 0, -1];
    MOVES['idle_' + dir] = { sec: MOVES.idle.sec, loop: 1, order: MOVES.idle.order,
      list: [frame(rest), frame(breath), frame(rest, false, true)] };
    MOVES['hold_' + dir] = { sec: 1, loop: 1, list: [frame(rest, true)] };
    ['walk', 'carry'].forEach(function (name) {
      MOVES[name + '_' + dir] = { sec: MOVES[name].sec, loop: 1, list: STEPS.map(function (step) {
        return frame(step, name === 'carry');
      }) };
    });
  });
  Object.keys(MOVES).forEach(function (k) { var m = MOVES[k]; if (!m.order) m.order = m.list.map(function (_, i) { return i; }); });

  // ------------------------------------------------------------------ paint
  function you(look, q) {   // a canvas: you in this pose
    var c = R.paint('silat', look, Object.assign({ w: 'none', blank: 1 }, q));
    return F.small(c, K, c.eyes, { blink: q.shut, e: q.e, back: q.back }, {});
  }
  function make(scene, key, look, q) { Art.make(scene, key, 8, 8, function (p) { F.put(p, you(look, q)); }); }
  Art.MOVES = {};
  Object.keys(MOVES).forEach(function (name) {
    var m = MOVES[name], info = Art.MOVES[name] = { n: m.order.length, rate: m.order.length / m.sec, loop: !!m.loop, tip: [], hold: [] };
    m.order.forEach(function (i, at) {
      var q = m.list[i];
      if (q.tool === TOOL.rod) info.tip[at] = tipOf(q);
      if (q.onFoot && q.carry) info.hold[at] = [0, -Math.round((33 + q.rise) * K)];
      if (name === 'carry') info.hold[at] = [Math.round((2 + (q.l || 0)) * K), Math.round(-(17 + 16 + (q.y || 0) - (q.b || 0)) * K)];
    });
  });
  Art.generatePlayerMoves = function (scene, look) {
    var pk = Art.plKey(look);
    Object.keys(MOVES).forEach(function (name) { MOVES[name].list.forEach(function (q, i) { make(scene, pk + '_m_' + name + '_' + i, look || 0, q); }); });
    make(scene, pk + '_m_hold', look || 0, pose(STAND, LIFT));
    ['up', 'down'].forEach(function (dir) {
      [0, 1].forEach(function (i) {
        make(scene, pk + '_bike_' + dir + '_' + i, look || 0, { front: dir === 'down', back: dir === 'up', pedal: i ? 1 : -1 });
      });
    });
    [0, 1].forEach(function (i) { make(scene, pk + '_m_ride_' + i, look || 0, pose(RIDE, { f: i ? [[5, 2], [1, 0]] : [[1, 0], [5, 2]] })); });
  };
  Art.createPlayerMoves = function (anims, look) {
    var pk = Art.plKey(look);
    Object.keys(MOVES).forEach(function (name) {
      var key = pk + '_m_' + name, info = Art.MOVES[name];
      if (!anims.exists(key)) anims.create({ key: key, frames: MOVES[name].order.map(function (i) { return { key: key + '_' + i }; }), frameRate: info.rate, repeat: info.loop ? -1 : 0 });
    });
    if (!anims.exists(pk + '_m_hold')) anims.create({ key: pk + '_m_hold', frames: [{ key: pk + '_m_hold' }], frameRate: 1, repeat: -1 });
  };
  // dir: down and side (you look at us from the side, as the heroes do), up: from behind. f: 0 standing, 1 and 2 walking
  Art.drawPlayerFolk = function (p, dir, f, look) {
    F.put(p, you(look || 0, Object.assign({}, f ? WALK[f === 1 ? 0 : 2] : STAND, { back: dir === 'up' ? 1 : 0, m: f ? undefined : 'glad' })));
  };

  // the glasses that show the hidden ones, and the diving mask: over your eyes, seen from the side
  Art.FOLK.specs = { w: 10, h: 4, draw: function (p) { p.rect(0, 1, 3, 1, '#c4922f'); [3, 6].forEach(function (x) { p.rect(x, 0, 4, 4, '#e9c46a'); p.rect(x + 1, 1, 2, 2, '#bff2c8'); p.px(x + 1, 1, '#ffffff'); }); } };
  Art.FOLK.mask = { w: 11, h: 5, draw: function (p) { p.rect(0, 1, 4, 2, '#26222a'); p.rect(3, 0, 8, 5, '#26222a'); [4, 7].forEach(function (x) { p.rect(x, 1, x === 7 ? 3 : 2, 3, '#7fd8f0'); p.px(x, 1, '#ffffff'); }); } };

  // ------------------------------------------------------------------ silat with Kesuma, and the batu angkat
  var SILAT = {
    sembah: { b: 1, f: ST, n: [8, -3], r: [7, -1], nod: [1, 2] },
    kuda: { b: 6, f: [[-11, 0], [10, 0]], n: [13, 0], r: [-5, 5], m: 'fight' },
    tumbuk: { l: 6, b: 3, f: [[-13, 0], [9, 0]], n: [17, -1], r: [-3, 3], m: 'fight', hs: 2, pow: 1 },
    tepis: { l: -3, b: 3, f: W1, n: [9, -8], r: [-3, 4], m: 'fight' },
    tendang: { l: -6, b: 1, f: [[-5, 0], [20, 15]], n: [4, -4], r: [-11, -2], m: 'fight', hs: -2, pow: 3 },
    elak: { l: -9, b: 4, f: [[-10, 0], [8, 0]], n: [6, -5], r: [-10, -1], m: 'fight', hs: 1 },
    sapu: { b: 10, l: -2, f: [[-6, 0], [21, 1]], n: [8, 5], r: [-10, 9], m: 'fight', hs: 2 },
    kunci: { l: 4, b: 4, f: W2, n: [14, -5], r: [13, 4], m: 'fight' },
    ready: { b: 3, f: [[-9, 0], [7, 0]], n: [10, -1], r: [6, 3] },
    wobble: { l: -5, b: 1, f: [[-4, 0], [7, 7]], n: [9, -9], r: [-12, -8], e: 1, hs: -2 }
  }, LIFTS = [
    { q: { b: 11, l: 7, f: [[-7, 0], [6, 0]], n: [12, 8], r: [9, 9], m: 'fight' }, stone: [16, 0] },
    { q: { b: 5, l: -3, f: [[-9, 0], [8, 0]], n: [13, 4], r: [10, 5], m: 'fight' }, stone: [8, -9] },
    { q: { b: 1, f: [[-8, 0], [8, 0]], n: [9, -16], r: [-6, -16], m: 'glad' }, stone: [1, -21] }
  ];
  LC.silatArt = function (scene, pc) {
    var pk = Art.plKey(pc || 0), look = pc || 0;
    LC.silatStone(scene);
    if (scene.textures.exists('silat_' + pk + '_ready')) return;
    Object.keys(SILAT).forEach(function (id) { make(scene, 'silat_' + pk + '_' + id, look, pose(SILAT[id], { bare: 0 })); });
    LIFTS.forEach(function (o, i) { make(scene, 'lift_' + pk + '_' + i, look, pose(o.q)); });
    if (!scene.textures.exists('silat_kesuma_ready')) Object.keys(SILAT).forEach(function (id) {
      Art.make(scene, 'silat_kesuma_' + id, 8, 8, function (p) { F.put(p, F.small(LC.MobaArt.actorFrames('kesuma', SILAT[id])[0], 0.7, null, {}, {})); });
    });
  };
  LC.liftHold = function (stage) { return LIFTS[stage].stone; };

  // on a bicycle, on Naga Kecil or on a crocodile (WorldMoves.js). From the side you sit astride, SEAT: how high. Else you are as high as before, though you are taller now
  var SEAT = { bike: 2, naga: 3, buaya: 1 };
  function seat(spr, ride, side, step, bob) {
    if (ride === 'bike' && !side) {
      var bike = spr.texture.key.replace(/_(up|down)_0$/, '_bike_$1_' + step);
      if (spr.scene.textures.exists(bike)) {
        spr.setTexture(bike).setFlipX(false).setOrigin(0.5, 1 + 3 / spr.height);
        return;
      }
    }
    var key = spr.texture.key.replace(/_side_0$/, '_m_ride_' + (step || 0)), sit = side && spr.scene.textures.exists(key);
    if (sit) spr.setTexture(key);
    spr.setOrigin(0.5, 1 + (sit ? SEAT[ride] + (bob || 0) : Math.round((spr.originY - 1) * 20)) / spr.height);
  }
  LC.StoryYou = { moves: MOVES, tools: TOOL, picture: you, seat: seat };
})(window.LC);
