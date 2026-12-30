/* Combat choreography shared by the world, the duel and Lima Pendekar. All distances are world pixels.
 * strike and cast make their own Graphics and look after it. swing and motif only paint, for a scene that draws
 * a whole crowd's blows with one Graphics (scenes/MobaFight.js). */
(function (LC) {
  'use strict';
  var TAU = Math.PI * 2;
  var poses = {
    cut:     ['ready', 'tepis', 'tumbuk', 'kuda', 'ready'],
    thrust:  ['kuda', 'elak', 'tumbuk', 'kunci', 'ready'],
    heavy:   ['ready', 'tepis', 'sapu', 'kuda', 'ready'],
    release: ['ready', 'kunci', 'elak', 'tepis', 'ready'],
    cast:    ['sembah', 'tepis', 'kunci', 'tumbuk', 'ready']
  };
  function style(id, ranged) {
    if (ranged) return 'release';
    if (/^(tombak|trisula)/.test(id)) return 'thrust';
    if (/^(kapak|gada|hoe)/.test(id)) return 'heavy';
    return 'cut';
  }
  function pose(scene, look, kind) {
    var pk = LC.Art.plKey(look), key = pk + '_fight_' + kind;
    if (!scene.anims.exists(key)) {
      LC.silatArt(scene, look);
      var frames = poses[kind].map(function (name) { return { key: 'silat_' + pk + '_' + name }; });
      scene.anims.create({ key: key, frames: frames, frameRate: 18, repeat: 0 });
    }
    return key;
  }
  function animate(scene, x, y, depth, duration, group, paint) {
    var g = scene.add.graphics().setPosition(x, y).setDepth(depth);
    if (group) group.add(g);
    g.progress = 0;
    paint(g, 0);
    scene.tweens.add({ targets: g, progress: 1, duration: duration,
      onUpdate: function () { g.clear(); paint(g, g.progress); },
      onComplete: function () { g.destroy(); } });
    return g;
  }
  // A tapering ribbon built from short quadrilaterals. The bright edge leads the swing. (cx, cy) is its middle, and flat
  // presses it down onto the ground. parts: how many pieces it is made of
  function ribbon(g, from, to, r, width, color, alpha, cx, cy, flat, parts) {
    cx = cx || 0; cy = cy || 0; flat = flat || 1; parts = parts || 8;
    var ax = cx + Math.cos(from) * r, ay = cy + Math.sin(from) * r * flat, bx = ax, by = ay;
    g.fillStyle(color, alpha);
    for (var i = 1; i <= parts; i++) {
      var u = i / parts, a = from + (to - from) * u, c = Math.cos(a), s = Math.sin(a) * flat;
      var inner = r - width * u, x = cx + c * r, y = cy + s * r, ix = cx + c * inner, iy = cy + s * inner;
      g.fillTriangle(ax, ay, x, y, ix, iy).fillTriangle(ax, ay, ix, iy, bx, by);
      ax = x; ay = y; bx = ix; by = iy;
    }
  }
  // A torn slash (v3.93): not one smooth crescent, but thin strands of different lengths side by side, white hot at the blade
  // and coloured behind it. When it is over it does not fade away: every strand breaks into pieces, and they shrink.
  // rough: a number from 0 to 1, always the same for the same n, so that a slash keeps its own tear for as long as it is seen
  function rough(n) { var v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
  function sliver(g, from, to, r, w, color, alpha, cx, cy, flat, parts) {   // one strand: pointed behind, thickest a little before its head
    var ax, ay, bx, by, i, u, h, a, c, s, x, y, ix, iy;
    g.fillStyle(color, alpha);
    for (i = 0; i <= parts; i++) {
      u = i / parts; h = w * (u < 0.7 ? u / 0.7 : 1 - (u - 0.7) / 0.3 * 0.7) / 2; a = from + (to - from) * u; c = Math.cos(a); s = Math.sin(a) * flat;
      x = cx + c * (r + h); y = cy + s * (r + h); ix = cx + c * (r - h); iy = cy + s * (r - h);
      if (i) g.fillTriangle(ax, ay, x, y, ix, iy).fillTriangle(ax, ay, ix, iy, bx, by);
      ax = x; ay = y; bx = ix; by = iy;
    }
  }
  // band: how broad all of them are together, inward from r. w: how thick one is.
  // o: seed, many (strands), parts (pieces of each), torn (0 whole to 1 gone), dark (a dark edge, to be seen on bright sand), cx, cy, flat
  function strands(g, tail, head, r, band, w, color, alpha, o) {
    var many = o.many || 6, parts = o.parts || 8, seed = o.seed || 1, torn = o.torn || 0, turn = head - tail, pieces = torn > 0.08 ? 3 : 1, cx = o.cx || 0, cy = o.cy || 0, flat = o.flat || 1, pass, i, k, a0, a1, rr, ww, p0, p1, gap;
    if (pieces > 1) parts = Math.max(3, Math.ceil(parts / 2));
    for (pass = o.dark ? 0 : 1; pass < 3; pass++) for (i = 0; i < many; i++) {
      a1 = head - (i ? turn * 0.16 * rough(seed + i * 5.7) : 0); a0 = a1 - turn * (i ? 0.45 + 0.5 * rough(seed + i * 3.1) : 1);
      rr = r - band * i / Math.max(1, many - 1) + (rough(seed + i * 7.3) - 0.5) * band / many; ww = w * (0.55 + 0.9 * rough(seed + i * 9.1)) * (1 - torn * 0.5);
      for (k = 0; k < pieces; k++) {
        gap = torn * (0.35 + 0.65 * rough(seed + i * 2.3 + k * 4.9)) / pieces / 2; p0 = k / pieces + gap; p1 = (k + 1) / pieces - gap;
        if (p1 - p0 < 0.03) continue;
        if (pass === 2) { if (p1 < 0.5) continue; p0 = Math.max(p0, 0.42); }
        sliver(g, a0 + (a1 - a0) * p0, a0 + (a1 - a0) * p1, rr, pass ? pass > 1 ? ww * 0.5 : ww : ww + 1.7, pass ? pass > 1 ? 0xfffdf2 : color : 0x3a1f2b, pass ? alpha * (pass > 1 ? 1 - torn * 0.6 : 1) : alpha * o.dark, cx, cy, flat, parts);
      }
    }
  }
  // Polar strip from hilt to tip. Each pair of triangles is one texel of a repeating brush.
  // Sample it in angle space so it stays on the blade path as the transparent tail catches up.
  // This works on the Canvas renderer as well as WebGL.
  var BRUSH = [1, 0.96, 0.74, 0.25, 0.06, 0.32, 0.84, 0.88, 0.42, 0.15, 0.5, 0.92];
  function brush(u) { return BRUSH[(Math.floor(u) % BRUSH.length + BRUSH.length) % BRUSH.length]; }
  function swipe(g, tail, head, r, color, alpha, phase, o) {
    var span = head - tail, steps = Math.ceil(Math.abs(span) * (o.parts ? 4 : 7));
    if (!steps || alpha <= 0) return;
    var cx = o.cx || 0, cy = o.cy || 0, flat = o.flat || 1, magic = o.magic;
    // A hand extends as it swings. Pull the old samples in towards the shoulder.
    var curl = o.extend ? 0.36 * Math.min(1, Math.abs(span)) : 0;
    var c0 = Math.cos(tail) * (1 - curl), s0 = Math.sin(tail) * flat * (1 - curl), c, s, i, u, a, mask, fade, inner, band, scale;
    function strip(lo, hi, ink, opacity) {
      if (opacity < 0.025) return;
      g.fillStyle(ink, opacity)
        .fillTriangle(cx + c0 * hi, cy + s0 * hi, cx + c * hi, cy + s * hi, cx + c * lo, cy + s * lo)
        .fillTriangle(cx + c0 * hi, cy + s0 * hi, cx + c * lo, cy + s * lo, cx + c0 * lo, cy + s0 * lo);
    }
    for (i = 1; i <= steps; i++) {
      u = (i - 0.5) / steps; a = tail + span * i / steps;
      scale = 1 - curl * (1 - i / steps) * (1 - i / steps);
      c = Math.cos(a) * scale; s = Math.sin(a) * flat * scale;
      // Pan a second mask along the tiled streaks. Leave the outer cutting edge unbroken.
      mask = brush(a * 6) * brush(a * (span < 0 ? -5 : 5) - phase * 16 + (o.seed || 0));
      fade = alpha * u; inner = r * (0.74 - 0.38 * u); band = 1 + u * 2.5;
      strip(inner, r, color, fade * (0.32 + 0.48 * mask));
      strip(r - band - 1, r + 1.5, 0x321e3e, 0.42 * fade);
      strip(r - band, r + 0.5, color, Math.min(1, 1.6 * fade));
      strip(r - band * 0.55, r, 0xfffdf5, fade);
      strip(r * 0.76, r * 0.81, 0xffffff, fade * (0.12 + mask));
      if (!o.parts) {
        strip(r + 2, r + 3, color, fade * (0.3 + mask));
        strip(r * 0.55, r * 0.61, color, fade * (0.25 + mask));
        strip(r * 0.85, r * 0.92, 0xffffff, fade * mask);
      }
      c0 = c; s0 = s;
    }
    var x = cx + c * r, y = cy + s * r, size = magic ? 5 : 3;
    thorn(g, cx + c * r * 0.32, cy + s * r * 0.32, x + c * 2, y + s * 2, magic ? 2 : 3.5, 0xfffef3, alpha);
    if (magic) {
      g.fillStyle(color, alpha * 0.46).fillCircle(x, y, 6);
      thorn(g, x - 6, y, x + 6, y, 3, 0xffffff, alpha);
      thorn(g, x, y - 7, x, y + 7, 3, 0xffffff, alpha);
    }
    g.fillStyle(0xffffff, alpha).fillCircle(x, y, size * 0.44);
  }
  function thorn(g, x0, y0, x1, y1, w, color, alpha) {   // a line that is pointed at both ends
    var dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, mx = x0 + dx * 0.62, my = y0 + dy * 0.62, nx = -dy / d * w / 2, ny = dx / d * w / 2;
    g.fillStyle(color, alpha).fillTriangle(x0, y0, mx + nx, my + ny, mx - nx, my - ny).fillTriangle(x1, y1, mx + nx, my + ny, mx - nx, my - ny);
  }
  // the same for a thrust: needles that run together at the point. wide: how far apart they begin
  function needles(g, tip, wide, w, color, alpha, o) {
    var many = o.many || 5, seed = o.seed || 1, torn = o.torn || 0, pass, i, u, x0, x1, y0, y1, ww;
    for (pass = o.dark ? 0 : 1; pass < 3; pass++) for (i = 0; i < many; i++) {
      u = many > 1 ? i / (many - 1) - 0.5 : 0; x1 = tip * (1 - Math.abs(u) * (0.25 + 0.5 * rough(seed + i * 5.1))); x0 = x1 * (0.08 + 0.45 * rough(seed + i * 3.7) * (Math.abs(u) > 0.1 ? 1 : 0.2)); x0 += (x1 - x0) * torn * (0.55 + 0.4 * rough(seed + i));
      y0 = u * wide; y1 = u * wide * 0.36; ww = w * (0.7 + 0.8 * rough(seed + i * 9.1)) * (Math.abs(u) < 0.2 ? 1.5 : 1) * (1 - torn * 0.5);
      if (pass === 2) { y0 += (y1 - y0) * 0.45; x0 += (x1 - x0) * 0.45; }
      thorn(g, x0, y0, x1, y1, pass ? pass > 1 ? ww * 0.55 : ww : ww + 1.8, pass ? pass > 1 ? 0xfffdf2 : color : 0x3a1f2b, pass ? alpha * (pass > 1 ? 1 - torn * 0.6 : 1) : alpha * o.dark);
    }
  }
  // Where a blow lands: white splinters, none like the other, longest along the blow (+x). They shoot out, come loose from the
  // middle, and are gone at once. t: 0 to 1. o: seed, many, dark, w (how thick), flat (pressed onto the ground)
  function splinters(g, t, size, color, alpha, o) {
    var many = o.many || 7, seed = o.seed || 1, flat = o.flat || 1, out = 1 - Math.pow(1 - t, 3), loose = Math.max(0, (t - 0.22) / 0.78), w = (o.w || 3.4) * (1 - t * 0.72), pass, i, j, a, c, s, len, r0, r1, ww;
    for (pass = o.dark ? 0 : 1; pass < 3; pass++) for (i = 0; i < many; i++) {
      a = (i + (rough(seed + i * 4.3) - 0.5) * 1.5) * TAU / many + seed; if (!o.even) a -= Math.sin(a) * 0.42; c = Math.cos(a); len = size * (0.3 + 1.05 * Math.pow(rough(seed + i * 8.7), 1.7)) * (o.even ? 1.1 : 1 + (c > 0 ? 0.75 : 0.3) * c * c); ww = w * (0.6 + 0.65 * rough(seed + i * 5.3));
      r1 = len * (0.5 + 0.7 * out); r0 = len * (0.04 + 1.05 * Math.pow(loose, 1.5)); if (r1 - r0 < 1) continue;
      for (j = 0; j < 2; j++) {   // each is two: a long one, and a thin one beside it
        s = a + (j ? (rough(seed + i * 6.1) - 0.5) * 0.36 : 0); if (j && pass !== 1) continue;
        thorn(g, Math.cos(s) * r0, Math.sin(s) * r0 * flat, Math.cos(s) * r1 * (j ? 0.72 : 1), Math.sin(s) * r1 * (j ? 0.72 : 1) * flat, (pass ? pass > 1 ? ww * 0.52 : ww : ww + 1.7) * (j ? 0.5 : 1), pass ? pass > 1 ? 0xfffdf2 : color : 0x3a1f2b, alpha * (pass ? 1 : o.dark));
      }
    }
    if (t < 0.4) { g.fillStyle(color, alpha).fillCircle(0, 0, size * 0.24 * (1 - t / 0.4)); g.fillStyle(0xffffff, alpha).fillCircle(0, 0, size * 0.17 * (1 - t / 0.4)); }
  }
  // where a blow is at time t, from 0 to 1: how far through its drive, and the angle of the blade from where it points
  function beat(kind, t, sign, wide) {
    var drive = Phaser.Math.Clamp((t - 0.13) / 0.49, 0, 1), snap = 1 - Math.pow(1 - drive, 2);
    var sweep = wide ? 1.85 : kind === 'heavy' ? 1.64 : 1.32, straight = kind === 'thrust' || kind === 'release';
    return { drive: drive, snap: snap, fade: 1 - Phaser.Math.Clamp((t - 0.62) / 0.38, 0, 1), sweep: sweep, straight: straight,
      local: straight ? 0 : sign * (-sweep + snap * sweep * 2) };
  }
  // the trail of a blow, round (0, 0) and pointing along +x. b comes from beat. dim makes it fainter. bold makes
  // it broader and gives it a dark edge, to be seen in a crowd. parts: fewer pieces, for a slow phone. seed: how it is torn
  function swing(g, kind, b, sign, reach, color, wide, dim, bold, parts, seed) {
    if (!b.drive) return;
    var heavy = kind === 'heavy', k = bold || 1, torn = 1 - b.fade, alpha = Math.min(1, b.fade * 2.5) * (dim || 1), few = parts ? parts < 5 ? 4 : 5 : 0, o = { seed: seed || 1, torn: torn, dark: bold ? 0.42 : 0, parts: parts };
    if (b.straight) {
      var tip = (kind === 'release' ? 16 : reach) * (0.25 + 0.75 * b.snap) + 2; o.many = kind === 'release' ? 3 : few || 5;
      needles(g, tip, (kind === 'release' ? 5 : 7) * (0.4 + 0.6 * k), 1.1 + 0.6 * k, color, alpha, o);
    } else if (kind === 'cut' || kind === 'magic') {
      o.magic = kind === 'magic'; o.extend = true;
      var length = Math.min(b.snap * b.sweep * 2, 2.45) * b.fade;
      swipe(g, b.local - sign * length, b.local, reach, color, b.fade * (dim || 1), b.drive + torn, o);
    } else {
      var tail = sign * Math.min(b.snap * b.sweep * 2, 2.05) * (0.55 + 0.45 * b.fade); o.many = (few || 6) + (heavy || wide ? 1 : 0);
      strands(g, b.local - tail, b.local, reach + 1.5, (heavy ? 8 : 6) * (0.45 + 0.6 * k), 1 + 0.72 * k * (heavy ? 1.25 : 1), color, alpha, o);
    }
  }
  function strike(scene, x, y, face, id, weapon, group) {
    var kind = style(id, weapon.ranged), heavy = kind === 'heavy', thrust = kind === 'thrust', ranged = kind === 'release';
    var item = LC.ITEMS[id] || weapon, color = item.slashColor || (thrust ? 0x87d7da : heavy ? 0xe8ac6a : 0xf5da9c);
    var reach = Math.min(33, weapon.reach || 22), depth = y + 9, sign = Math.cos(face) < -0.01 || Math.sin(face) < -0.99 ? -1 : 1;
    var duration = heavy ? 310 : ranged ? 200 : 245, seed = 1 + Math.random() * 99;
    var icon = scene.add.image(x, y, weapon.tex || item.icon || 'i_' + id).setOrigin(0.2, 0.82).setScale(0.82).setDepth(depth + 1);
    if (group) group.add(icon);
    var g = animate(scene, x, y, depth, duration, group, function (g, t) {
      if (g.contact) t = 0.46 + Math.max(0, (t - 0.48) / 0.52) * 0.54;
      var b = beat(kind, t, sign, item.arc < 0), snap = b.snap, fade = b.fade;
      var angle = face + b.local, extension = b.straight ? (ranged ? 5 - 3 * snap : 3 + 11 * snap * fade) : 4;
      icon.setPosition(x + Math.cos(angle) * extension, y + Math.sin(angle) * extension)
        .setRotation(angle + (/^keris$/.test(id) ? Math.PI / 2 : Math.PI / 4)).setAlpha(fade);
      if (b.drive) g.setRotation(face);
      swing(g, kind, b, sign, reach, color, item.arc < 0, 1, heavy ? 1.6 : 1.35, 0, seed);
      if (b.drive && !ranged) {
        var edge = b.local, tip = reach + 3;
        g.lineStyle(heavy ? 2 : 1, 0xfff5d6, fade * 0.8)
          .lineBetween(Math.cos(edge) * tip, Math.sin(edge) * tip,
            Math.cos(edge) * (tip + 5), Math.sin(edge) * (tip + 5));
      }
    });
    g.once('destroy', function () { if (icon.active) icon.destroy(); });
    return g;
  }
  function impact(scene, x, y, face, heavy, group) {
    var o = { seed: 1 + Math.random() * 99, many: heavy ? 9 : 7, dark: 0.35, w: heavy ? 3 : 2.3 };
    return animate(scene, x, y, group ? 499 : 9600, heavy ? 240 : 190, group, function (g, t) {
      g.setRotation(face); splinters(g, t, heavy ? 14 : 10, 0xffb867, 1, o);
    });
  }
  function shotTrail(g, x, y, face, shot) {
    var dx = Math.cos(face), dy = Math.sin(face), orb = shot === 'suria_orb', slow = shot === 'damar_shot' || shot === 'serbuk_lada';
    trail(g, x, y, dx, dy, orb ? 15 : slow ? 9 : 12, orb ? 3 : 2, orb ? 0xffa945 : slow ? 0xd98e5b : 0xa4cdd1, 1);
  }
  function trail(g, x, y, dx, dy, len, width, color, dim) {   // behind something that flies along (dx, dy)
    g.lineStyle(width, color, 0.68 * dim).lineBetween(x - dx * len, y - dy * len, x - dx * 2, y - dy * 2);
    g.lineStyle(1, 0xffefbe, 0.88 * dim).lineBetween(x - dx * len * 0.65, y - dy * len * 0.65, x, y);
  }
  var colors = { batu: 0x98bbdc, angin: 0xa5e9e4, lagu: 0x70d7bd, pantul: 0xa4ede0, hilai: 0xd0b5eb,
    suria: 0xffbf50, bulatan: 0x91cb69, lada: 0xf09d58, restu: 0xffd782, langkah: 0xf5c66a, naga: 0x83d9ec };
  function rises(kind) { return kind === 'restu' || kind === 'hilai'; }
  function lasts(kind) { return rises(kind) ? 650 : 470; }   // milliseconds
  function cast(scene, kind, x, y, radius, group) {
    var count = Math.max(3, LC.Display.effectCount(9)), r = radius || 18;
    animate(scene, x, y, group ? y + 24 : 9551, lasts(kind), group, function (g, t) { motif(g, kind, t, r, count, colors[kind], 1); });
  }
  // the pattern of a power at time t, from 0 to 1, round (0, 0). count: how many pieces it has
  function motif(g, kind, t, r, count, color, dim) {
    var shield = kind === 'pantul', rising = rises(kind);
    var out = 1 - Math.pow(1 - t, 2), rr = 5 + (r - 5) * out, fade = (1 - t * t) * dim;
    var tilt = shield ? 1 : 0.65;
    for (var i = 0; i < count; i++) {
      var a = i * TAU / count, spin = a + t * (kind === 'angin' ? 2.6 : 0.42);
      var px = Math.cos(spin) * rr, py = Math.sin(spin) * rr * tilt, lift = Math.sin(Math.PI * t);
      g.fillStyle(color, 0.86 * fade).lineStyle(1, color, fade);
      if (kind === 'batu') {
        var h = (5 + i % 3 * 3) * lift;
        g.fillTriangle(px - 3, py, px + 2, py, px + 1, py - h);
        g.lineStyle(1, 0xe4f4ff, fade).lineBetween(px - 3, py, px + 1, py - h);
      } else if (kind === 'angin' || kind === 'naga') {
        var end = spin + 0.7, mid = spin + 0.35;
        g.lineBetween(px, py, Math.cos(mid) * rr, Math.sin(mid) * rr * tilt - 2)
          .lineBetween(Math.cos(mid) * rr, Math.sin(mid) * rr * tilt - 2, Math.cos(end) * (rr - 3), Math.sin(end) * (rr - 3) * tilt - 4);
      } else if (kind === 'lagu') {
        py -= lift * 7;
        g.fillEllipse(px, py, 4, 3).lineBetween(px + 2, py, px + 2, py - 5).lineBetween(px + 2, py - 5, px + 5, py - 4);
      } else if (shield) {
        var next = (i + 1) * TAU / count + 0.42 * t;
        g.lineBetween(px, py, Math.cos(next) * rr, Math.sin(next) * rr);
        g.lineStyle(1, 0xeaffff, fade).lineBetween(px * 0.72, py * 0.72, px, py);
      } else if (kind === 'bulatan') {
        g.fillTriangle(px - 3, py + 1, px + 3, py - 5 * lift, px + 2, py + 1);
        g.lineBetween(px - 3, py + 2, px + 1, py - 1);
      } else if (kind === 'lada') {
        py -= lift * (5 + i % 3 * 2);
        g.fillRect(px, py, 3, 2).fillRect(px - 4, py + 3, 1, 1);
      } else if (rising) {
        py -= t * (9 + i % 3 * 4);
        if (kind === 'hilai') g.lineBetween(px, py, px - 3, py - 4).lineBetween(px - 3, py - 4, px + 1, py - 9);
        else g.fillRect(px - 2, py, 5, 1).fillRect(px, py - 3, 1, 7);
      } else {
        g.lineStyle(i % 2 ? 1 : 2, color, fade).lineBetween(px * 0.62, py * 0.62, px, py);
        g.fillStyle(0xfff3c1, fade).fillRect(px, py, 2, 2);
      }
    }
    if (r >= 40) g.lineStyle(1, color, 0.42 * fade).strokeCircle(0, 0, rr);
    else if (!shield && !rising) g.lineStyle(1, color, 0.5 * fade).strokeEllipse(0, 0, 2 * rr, 2 * rr * tilt);
  }
  function playerCast(scene, kind, x, y, radius) {
    cast(scene, kind, x, y, radius);
    if (scene.S.riding || scene.fishing || scene.acting && scene.acting.until > scene.time.now) return;
    scene.acting = { name: 'spell', lock: false, until: scene.time.now + 278 };
    scene.player.play(pose(scene, scene.pc, 'cast')).setFlipX(scene.faceDir() === 'left');
  }
  function statusMark(g, kind, x, y, time) {
    if (kind === 'trance') {
      x += Math.cos(time / 280) * 5;
      y += Math.sin(time / 280) * 2;
    }
    x = Math.round(x); y = Math.round(y);
    g.fillStyle(0x292b32, 0.94).fillRoundedRect(x - 5, y - 5, 11, 11, 3);
    if (kind === 'stone') {
      g.fillStyle(0xc4d4dd).fillRoundedRect(x - 3, y - 3, 7, 7, 2);
      g.lineStyle(1, 0x384255).lineBetween(x + 1, y - 3, x - 1, y)
        .lineBetween(x - 1, y, x + 1, y + 1).lineBetween(x + 1, y + 1, x, y + 3);
    } else if (kind === 'trance') {
      g.fillStyle(0xa1f4df).fillEllipse(x - 1, y + 2, 5, 3);
      g.lineStyle(2, 0xa1f4df).lineBetween(x + 1, y + 2, x + 1, y - 3)
        .lineBetween(x + 1, y - 3, x + 4, y - 2);
    } else {
      g.fillStyle(0xb9e38b).fillTriangle(x - 3, y + 2, x + 3, y - 4, x + 3, y + 1)
        .fillTriangle(x - 3, y + 2, x + 3, y + 1, x - 1, y + 4);
      g.lineStyle(1, 0x508052).lineBetween(x - 3, y + 4, x + 1, y - 1);
    }
  }
  LC.CombatArt = { style: style, pose: pose, strike: strike, shotTrail: shotTrail, cast: cast, playerCast: playerCast, statusMark: statusMark,
    ribbon: ribbon, strands: strands, swipe: swipe, needles: needles, splinters: splinters, rough: rough, beat: beat, swing: swing, impact: impact, motif: motif, colors: colors, lasts: lasts };
})(window.LC);
