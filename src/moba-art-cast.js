/* Lima Pendekar: the painter of the heroes who came later (v3.89 and after): people and spirits from the story. The atlas of the
 * first heroes is full, so each of these has a page of its own, painted when somebody plays them (moba-art-wira.js keeps the
 * pages). Their faces, a small standing picture for the hero page, their icons and what they throw are always there, on one small
 * extra page. A hero is one entry of LC.MobaCast.heroes: poses, how to draw them, and the lists the scene looks things up in.
 * LC.MobaCast.skills says how a skill looks and sounds: scenes/MobaCast*.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var A = LC.MobaArt, P = A.pen, joint = A.tools.joint, W = P.W, H = P.H, CX = P.CX, FLOOR = P.FLOOR, E = '#2a1a22';
  var heroes = {}, props = {}, icons = {}, skills = {}, story = {};   // story: looks that only the story needs ({ poses, draw }: story-art.js)

  // ------------------------------------------------------------------ a face, seen from the side they look to
  function face(p, C, x, y, q) {   // round (x, y), the middle of the face. C: skin, dark, light, brow, lash, beard
    var m = q.e ? 'ouch' : q.m, brow = C.brow || E;
    function eye(ex) { p.rect(ex, y - 1, 2, 4, E); p.px(ex, y - 1, '#ffffff'); if (C.lash) p.px(ex + (ex > x + 3 ? 2 : -1), y - 2, E); }
    p.ell(x + 0.6, y + 0.9, 6.4, 5.7, C.skin); p.rect(x - 2, y + 6, 6, 1, C.dark); p.rect(x - 5, y + 1, 2, 3, C.skin); p.px(x - 4, y + 2, C.dark); p.line(x + 2, y - 3, x + 5, y - 3, C.light);
    if (C.beard) C.beard(p, x, y, q);
    if (m === 'ouch') { p.line(x, y, x + 2, y + 1, E); p.line(x, y + 2, x + 2, y + 1, E); p.line(x + 6, y, x + 5, y + 1, E); p.line(x + 6, y + 2, x + 5, y + 1, E); if (!C.beard) p.rect(x + 2, y + 4, 3, 2, '#7a2e2c'); return; }
    if (m === 'laugh' || m === 'sad') {
      var tilt = m === 'laugh' ? -1 : 1;
      [x + 1, x + 5].forEach(function (ex) {
        p.rect(ex, y + 1 + tilt, 2, 1, E); p.px(ex - 1, y + 1, E); p.px(ex + 2, y + 1, E);
      });
      if (m === 'sad') { p.rect(x + 2, y + 4, 3, 1, E); p.px(x + 1, y + 5, E); p.px(x + 5, y + 5, E); return; }
    } else {
      eye(x + 1); if (m === 'aim') p.line(x + 5, y + 2, x + 6, y + 1, E); else eye(x + 5);
    }
    if (m === 'fight' || C.stern || m === 'aim') { p.rect(x, y - 3, 3, 1, brow); p.rect(x + 5, y - 3, 2, 1, brow); if (C.stern || m === 'fight') { p.px(x + 2, y - 2, brow); p.px(x + 5, y - 2, brow); } }
    if (!C.beard) { p.px(x - 1, y + 3, C.blush || '#ee8f72'); p.px(x, y + 3, C.blush || '#ee8f72'); }
    if (C.mouth) { C.mouth(p, x, y, m); return; }
    if (C.beard) return;
    if (m === 'glad') { p.rect(x + 2, y + 4, 4, 1, '#ffffff'); p.rect(x + 2, y + 5, 3, 1, '#8a3a34'); }
    else if (m === 'sing') p.rect(x + 3, y + 4, 2, 2, '#7a2e3c');
    else if (m === 'laugh') { p.rect(x + 2, y + 3, 4, 3, '#5a1c2c'); p.rect(x + 2, y + 3, 4, 1, '#ffffff'); }
    else p.rect(x + 3, y + 4, m === 'fight' ? 3 : 2, 1, C.lip || '#8a4a3a');
  }

  // ------------------------------------------------------------------ what people wear
  function trousers(p, o, T) {   // T: a, b: cloth in the shadow and in the light. boot, boot2, w: how wide
    var w = T.w || 4;
    [[o.x - 2, o.q.f[0], T.b, T.boot2 || T.boot], [o.x + 2, o.q.f[1], T.a, T.boot]].forEach(function (l) {
      var foot = [CX + l[1][0], o.g - l[1][1]], a = [l[0], o.hip], e = [foot[0], foot[1] - 2], k = joint(a, e, T.long || 4.2, 'front'); k[1] = Math.min(k[1], o.g - 2);
      p.line(a[0], a[1], k[0], k[1], l[2], w); p.line(k[0], k[1], e[0], e[1], T.shin && l[2] === T.b ? T.shin[1] : T.shin ? T.shin[0] : l[2], w - 1); p.rect(foot[0] - 2, foot[1] - 2, w + 1, 3, l[3]); p.rect(foot[0] + w - 2, foot[1] - 1, 2, 2, l[3]);
    });
  }
  function skirt(p, o, T) {   // a long kain, down to the feet. a: dark, b: main, c: light, hem, foot
    var q = o.q, f = q.f[0][0] < q.f[1][0] ? q.f : [q.f[1], q.f[0]], L = [CX + f[0][0] - 3, o.g - f[0][1] - 2], R = [CX + f[1][0] + 4, o.g - f[1][1] - 2], w = T.w || 5, top = o.hip - 2, i, k, h = q.hs || 0;
    [[f[0], T.foot2 || T.foot], [f[1], T.foot]].forEach(function (u) { p.rect(CX + u[0][0] - 2, o.g - u[0][1] - 1, 6, 2, u[1]); });
    L[0] = Math.max(L[0], CX - 13) - Math.max(0, h); R[0] = Math.min(R[0], CX + 14); if (R[0] - L[0] < 11) { L[0] -= 1; R[0] += 1; }
    p.poly([[o.x - w, top], [o.x + w + 1, top], [R[0] + 1, R[1] + 1], [Math.round((L[0] + R[0]) / 2), Math.max(L[1], R[1]) + 2], [L[0], L[1] + 1]], T.b);
    p.poly([[o.x - w, top], [o.x - w + 3, top], [L[0] + 5, L[1] + 1], [L[0], L[1] + 1]], T.a);
    for (i = 1; i < 4; i++) { k = i / 4; p.line(o.x - w + (w * 2) * k + 1, top + 3, L[0] + (R[0] - L[0]) * k + 1, L[1] + (R[1] - L[1]) * k - 1, i === 2 ? T.c : T.a); }
    p.line(L[0], L[1], R[0], R[1], T.hem, 2);
  }
  function shirt(p, o, T) {   // a: dark, b: main, c: light. w, v: shoulders and hips
    var w = T.w || 5, v = T.v || 5;
    p.poly([[o.sx - w, o.sy], [o.sx + w, o.sy], [o.x + v, o.hip], [o.x - v, o.hip]], T.b); p.line(o.sx - w, o.sy + 1, o.x - v, o.hip - 1, T.a, 2); p.rect(o.sx, o.sy, w - 1, 1, T.c);
  }
  function sash(p, o, a, b, w, up) {
    w = w || 5;
    var y = o.hip - (up || 2);
    p.rect(o.x - w, y, w * 2 + 1, 3, a); p.rect(o.x - w, y, w * 2 + 1, 1, b);
    for (var i = -w + 1; i < w; i += 4) {
      p.px(o.x + i, y + 1, b); p.px(o.x + i + 1, y + 2, b);
    }
    p.rect(o.x + 1, y, 2, 2, '#ffdd84'); p.px(o.x + 1, y, '#fff2c6');
  }
  function tanjak(p, x, y, T, h) {   // folded songket: a band round the head, and a point that stands up. T: a dark, b main, c light, d the band
    var k = Math.round((h || 0) * 0.4);
    p.poly([[x - 9, y - 2], [x - 9, y - 6], [x - 7, y - 9], [x - 3, y - 10], [x + 2, y - 10], [x + 7, y - 8], [x + 9, y - 5], [x + 9, y - 3]], T.b);   // the folds lie close to the head
    p.poly([[x - 3, y - 8], [x - 4, y - 11], [x - 8 - k, y - 14], [x - 10 - k, y - 16], [x - 3 - k, y - 15], [x + 3, y - 12], [x + 5, y - 8]], T.b);   // and one corner stands up and leans back
    p.poly([[x - 9, y - 2], [x - 9, y - 6], [x - 7, y - 9], [x - 4, y - 9], [x - 6, y - 5]], T.a); p.line(x - 9 - k, y - 15, x - 4, y - 11, T.a); p.line(x - 3, y - 10, x + 2, y - 7, T.a); p.line(x - 7 - k, y - 15, x + 1, y - 12, T.c); p.line(x + 2, y - 11, x + 6, y - 7, T.c);
    p.rect(x - 8, y - 5, 17, 2, T.d); for (var i = 0; i < 4; i++) p.px(x - 5 + i * 4, y - 5, T.e || '#ffe9a8');
  }
  function longHair(p, o, T, long) {   // behind the head and the back, and it flows. T: a, b, c
    var x = o.hx, y = o.hy, h = (o.q.hs || 0) * 0.8, n = long || 18;
    p.poly([[x - 6, y - 7], [x - 9 - h * 0.3, y - 3], [x - 10 - h * 0.7, y + 4], [x - 10 - h * 1.2, y + n * 0.6], [x - 9 - h * 1.7, y + n], [x - 5 - h * 1.4, y + n + 1], [x - 2 - h, y + n * 0.7], [x - 1, y + 6]], T.a);
    p.line(x - 8 - h * 0.6, y + 2, x - 8 - h * 1.4, y + n - 3, T.b); p.line(x - 6 - h * 0.5, y + 4, x - 5 - h * 1.2, y + n - 2, T.b); p.px(x - 8 - h, y + 6, T.c); p.px(x - 8 - h, y + 7, T.c);
  }
  function fringe(p, x, y, T, h) {   // hair parted over the forehead, with a lock before the ear
    var k = Math.round((h || 0) * 0.4);
    p.ell(x - 1, y - 2, 8, 7.4, T.a);
    return function () {
      p.poly([[x - 9, y + 3], [x - 9, y - 4], [x - 5, y - 9], [x + 2, y - 10], [x + 7, y - 7], [x + 9, y - 2], [x + 8, y + 1], [x + 6, y - 3], [x + 3, y - 5], [x - 1, y - 3], [x - 4, y + 1], [x - 4 - k, y + 9], [x - 7 - k, y + 9]], T.b);
      p.poly([[x - 6, y - 6], [x - 1, y - 9], [x + 4, y - 8], [x + 1, y - 6], [x - 4, y - 4]], T.c); p.line(x - 7, y - 1, x - 6 - k, y + 7, T.a); p.line(x + 3, y - 7, x + 7, y - 3, T.a);
    };
  }
  function flower(p, x, y, a, b) { p.rect(x - 2, y - 1, 5, 3, a); p.rect(x - 1, y - 2, 3, 5, a); p.rect(x, y, 1, 1, b); p.px(x - 1, y - 1, '#ffffff'); }

  // ------------------------------------------------------------------ a person. C says what they look like:
  // leg, torso, sh: how long and wide. low, coat: legs and body. hair(p, x, y, q): returns what lies over the face, or nothing.
  // hat, back, front, gear, hand: more to draw. sleeve [near, far], bare: skin from the elbow. arm: how thick
  function human(C) {
    C.leg = C.leg || 8; C.torso = C.torso || 8; C.sh = C.sh || 5; C.up = C.up || 6;
    return function (q, on) {   // on: a sheet to draw on, for more than one person
      var s = on || P.sheet(W, H), b = q.b || 0, l = q.l || 0, g = FLOOR - 1 - (q.y || 0), hip = g - C.leg + Math.min(b, 6), sy = hip - C.torso + Math.max(0, b - 6), x = CX + Math.round(l / 2), sx = CX + l, nod = q.nod || [b > 7 ? 1 : 0, b > 7 ? 1 : 0], i;
      var held = C.gear && Array.isArray(q.w), len = held ? Math.hypot(q.w[0], q.w[1]) || 1 : 1, d = held ? [q.w[0] / len, q.w[1] / len] : [1, 0], n = [sx + q.n[0], sy + q.n[1]], r = [sx + q.r[0], sy + q.r[1]], two = q.two && held, high;
      if (two) { var along = (r[0] - n[0]) * d[0] + (r[1] - n[1]) * d[1]; r = [Math.round(n[0] + d[0] * along), Math.round(n[1] + d[1] * along)]; }
      high = two && r[1] < sy - 6;
      var o = { q: q, C: C, sx: sx, sy: sy, x: x, hip: hip, g: g, hx: sx + 1 + nod[0], hy: sy - C.up + nod[1], n: n, r: r, d: d, held: held, CX: CX }, t = C.arm || 3;
      function arm(p, from, to, near, side) {
        var e = joint(from, to, C.reach || 5.4, side), skin = near ? C.skin : C.dark, sleeve = C.sleeve[near ? 0 : 1];
        p.line(from[0], from[1], e[0], e[1], skin, t); p.line(e[0], e[1], to[0], to[1], skin, t - 1);
        if (sleeve) { var k = C.cuff ? 1 : 0.8; p.line(from[0], from[1], from[0] + (e[0] - from[0]) * k, from[1] + (e[1] - from[1]) * k, sleeve, t + 1); if (C.cuff) { p.line(e[0], e[1], e[0] + (to[0] - e[0]) * 0.55, e[1] + (to[1] - e[1]) * 0.55, sleeve, t); p.rect(Math.round(e[0] + (to[0] - e[0]) * 0.6) - 1, Math.round(e[1] + (to[1] - e[1]) * 0.6) - 1, 3, 3, C.cuff); } }
        if (C.band) p.rect(Math.round(from[0] + (e[0] - from[0]) * 0.7) - 2, Math.round(from[1] + (e[1] - from[1]) * 0.7) - 1, t + 1, 2, C.band);
        p.rect(Math.round(to[0]) - 1, Math.round(to[1]) - 1, t, t, near ? C.light : C.dark);
      }
      var far = [sx + 3, sy + 2], close = [sx - C.sh + 4, sy + 2];
      s.layer(function (p) { if (C.back) C.back(p, o); if (!two || high) arm(p, far, r, false, 'down'); });
      s.layer(function (p) { C.low(p, o); if (C.coat) C.coat(p, o); });
      s.layer(function (p) { p.line(sx + 1, sy, o.hx, sy - 1 + nod[1], C.dark, 3); var over = C.hair && C.hair(p, o.hx, o.hy, q); face(p, C, o.hx, o.hy, q); if (over) over(); if (C.hat) C.hat(p, o.hx, o.hy, q); });
      if (two && !high) s.layer(function (p) { arm(p, far, r, false, 'down'); });
      if (held) s.layer(function (p) { C.gear(p, n, d, q, r); if (two) p.rect(r[0] - 1, r[1] - 1, 3, 3, C.skin); });
      if (C.over) s.layer(function (p) { C.over(p, o); });
      s.layer(function (p) { arm(p, close, n, true, q.m === 'aim' ? 'back' : 'down'); });
      if (C.front) s.layer(function (p) { C.front(p, o); });
      s.layer(function (p) {   // a little air
        var end = held ? P.at(n, d, C.end || 14) : [n[0] + 4, n[1]], c = C.shine || ['#fff6c8', '#ffd166'];
        s.tip = [end[0] - CX, end[1] - FLOOR];
        if (q.arc) P.arc(p, sx, sy + 5, q.arc[0], q.arc[1], q.arc[2], q.flat);
        if (q.dash) for (i = 0; i < 4; i++) p.line(sx - 14 - i % 2 * 5, sy - 6 + i * 6, sx - 22 - i % 2 * 5, sy - 6 + i * 6, i % 2 ? c[0] : '#ffffff');
        if (q.pow) { p.px(end[0] + 2, end[1] - 4, c[0]); p.px(end[0] + 3, end[1] + 3, c[0]); p.rect(end[0] + 2, end[1] - 1, 2, 2, c[1]); }
        if (q.dust) for (i = 0; i < 5 + q.dust * 2; i++) p.rect(end[0] - 6 + i * 3, g - 1 - (i % 3) * 2, 2, 2, i % 2 ? '#e6c583' : '#b98757');
        if (C.air) C.air(p, o, end, c);
        if (q.glow) [[-8, -20], [10, -17], [-11, -8], [14, -7], [2, -26], [-13, 2], [16, 3]].slice(0, 3 + q.glow * 2).forEach(function (u, j) { p.rect(sx + u[0], sy + u[1], 1 + j % 2, 1 + j % 2, c[j % 2]); });
      }, false);
      if (!on) s.eyes = [[o.hx + 1, o.hy], [o.hx + 5, o.hy]];
      return s;
    };
  }
  function portrait(C) {   // the head by itself, 24 x 24
    return function () { var f = P.sheet(24, 24), y = C.faceY || 15; f.layer(function (p) { if (C.back && C.hairBack) C.back(p, { hx: 12, hy: y, q: {}, sx: 11, sy: y + 6 }); var over = C.hair && C.hair(p, 12, y, {}); face(p, C, 12, y, { m: C.beard || C.stern ? '' : 'glad' }); if (over) over(); if (C.hat) C.hat(p, 12, y, {}); }); return f; };
  }

  // ------------------------------------------------------------------ the list
  // o: poses, draw(pose) -> a sheet, face() -> a sheet of 24 x 24, tall, and for the scene: shot, blow, close, heavy, strokes, color, light, like
  function add(kind, o) { heroes[kind] = o; A.height[kind] = o.tall || 34; if (o.stride) LC.MobaMoves.styles[kind] = o; else LC.MobaMoves.styles[kind] = Object.assign({ stride: 37 }, o); }
  function only(poses, more) { var q = Object.assign({}, poses, more); delete q.castc; delete q.castd; return q; }   // poses nobody here needs
  function extra(tex) {   // the page that is always there
    var w = 1024, list = [], x = 1, y = 1, row = 0, narrow = A.tools.w, c, ctx;
    function put(name, s, sw, sh, foot) { if (x + sw + 1 > w) { x = 1; y += row + 1; row = 0; } list.push([name, s, x, y, sw, sh]); if (foot) A.anchor[name] = foot / sh; x += sw + 1; row = Math.max(row, sh); }
    var drawn = Object.keys(heroes).filter(function (k) { return !(LC.HeroArt && LC.HeroArt.has(k)); });   // the others have a painted sheet: hero-art.js
    drawn.forEach(function (k) { put(k + '_card', heroes[k].draw(heroes[k].poses.stand[0]), W, H, FLOOR); });
    drawn.forEach(function (k) { put(k + '_face', heroes[k].face(), 24, 24); });
    Object.keys(icons).forEach(function (k) { var s = P.sheet(22, 22, '#241a2c'); s.layer(icons[k]); put('ic_' + k, s, 22, 22); });
    Object.keys(props).forEach(function (k) { var q = props[k], s = P.sheet(q[0], q[1]); s.layer(q[2], q[3] === false ? false : undefined); put(k, s, q[0], q[1], q[1] - 2); });
    c = document.createElement('canvas'); c.width = w; c.height = y + row + 1; ctx = c.getContext('2d');
    list.forEach(function (o) { o[1].put(ctx, o[2], o[3]); });
    var n = tex.source.length; tex.source.push(new Phaser.Textures.TextureSource(tex, c, w, c.height));
    list.forEach(function (o) { var cut = /_card$/.test(o[0]) ? Math.round((W - narrow) / 2) : 0; tex.add(o[0], n, o[2] + cut, o[3], o[4] - cut * 2, o[5]); });
  }
  LC.MobaCast = { heroes: heroes, story: story, skills: skills, props: props, icons: icons, add: add, only: only, extra: extra, human: human, portrait: portrait, wear: { trousers: trousers, skirt: skirt, shirt: shirt, sash: sash, tanjak: tanjak, longHair: longHair, fringe: fringe, flower: flower, face: face } };
})(window.LC);
