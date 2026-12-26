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
  // where a blow is at time t, from 0 to 1: how far through its drive, and the angle of the blade from where it points
  function beat(kind, t, sign, wide) {
    var drive = Phaser.Math.Clamp((t - 0.13) / 0.49, 0, 1), snap = 1 - Math.pow(1 - drive, 2);
    var sweep = wide ? 1.85 : kind === 'heavy' ? 1.64 : 1.32, straight = kind === 'thrust' || kind === 'release';
    return { drive: drive, snap: snap, fade: 1 - Phaser.Math.Clamp((t - 0.62) / 0.38, 0, 1), sweep: sweep, straight: straight,
      local: straight ? 0 : sign * (-sweep + snap * sweep * 2) };
  }
  // the trail of a blow, round (0, 0) and pointing along +x. b comes from beat. dim makes it fainter. bold makes
  // it broader and gives it a dark edge, to be seen in a crowd. parts: fewer pieces, for a slow phone
  function swing(g, kind, b, sign, reach, color, wide, dim, bold, parts) {
    if (!b.drive) return;
    var fade = b.fade * (dim || 1), heavy = kind === 'heavy', k = bold || 1;
    if (b.straight) {
      var tip = (kind === 'release' ? 16 : reach) * (0.25 + 0.75 * b.snap);
      if (bold) g.fillStyle(0x3a1f2b, 0.4 * fade).fillTriangle(1, -2 * k - 1.6, tip + 3, 0, 1, 2 * k + 1.6).fillStyle(color, 0.9 * fade).fillTriangle(2, -2 * k, tip + 1, 0, 2, 2 * k);
      g.fillStyle(color, 0.8 * fade).fillTriangle(3, -2, tip, 0, 3, 2);
      g.lineStyle(1, 0xfff6d6, fade).lineBetween(6, 0, tip + 2, 0);
      g.lineStyle(1, color, 0.68 * fade).lineBetween(tip - 11, -4, tip - 4, -3).lineBetween(tip - 9, 4, tip - 3, 3);
    } else {
      var local = b.local, tail = sign * Math.min(b.snap * b.sweep * 2, 1.8 * b.fade);
      if (bold) ribbon(g, local - tail, local, reach + 2.2, (heavy ? 6 : 4) * k + 3.6, 0x3a1f2b, 0.4 * fade, 0, 0, 1, parts);
      ribbon(g, local - tail, local, reach, (heavy ? 6 : 4) * k, color, 0.86 * fade, 0, 0, 1, parts);
      ribbon(g, local - tail * 0.7, local, reach + 1, 1.5 * k, 0xfff9e3, fade, 0, 0, 1, parts);
      if ((heavy || wide) && !parts) ribbon(g, local - tail, local - tail * 0.25, reach - 6, 2, color, 0.7 * fade);
    }
  }
  function strike(scene, x, y, face, id, weapon, group) {
    var kind = style(id, weapon.ranged), heavy = kind === 'heavy', thrust = kind === 'thrust', ranged = kind === 'release';
    var item = LC.ITEMS[id] || weapon, color = item.slashColor || (thrust ? 0x87d7da : heavy ? 0xe8ac6a : 0xf5da9c);
    var reach = Math.min(33, weapon.reach || 22), depth = y + 9, sign = Math.cos(face) < -0.01 || Math.sin(face) < -0.99 ? -1 : 1;
    var duration = heavy ? 310 : ranged ? 200 : 245;
    var icon = scene.add.image(x, y, weapon.tex || item.icon || 'i_' + id).setOrigin(0.2, 0.82).setScale(0.82).setDepth(depth + 1);
    if (group) group.add(icon);
    var g = animate(scene, x, y, depth, duration, group, function (g, t) {
      if (g.contact) t = 0.46 + Math.max(0, (t - 0.48) / 0.52) * 0.54;
      var b = beat(kind, t, sign, item.arc < 0), snap = b.snap, fade = b.fade;
      var angle = face + b.local, extension = b.straight ? (ranged ? 5 - 3 * snap : 3 + 11 * snap * fade) : 4;
      icon.setPosition(x + Math.cos(angle) * extension, y + Math.sin(angle) * extension)
        .setRotation(angle + (/^keris$/.test(id) ? Math.PI / 2 : Math.PI / 4)).setAlpha(fade);
      if (b.drive) g.setRotation(face);
      swing(g, kind, b, sign, reach, color, item.arc < 0, 1, heavy ? 1.6 : 1.35);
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
    return animate(scene, x, y, group ? 499 : 9600, heavy ? 240 : 180, group, function (g, t) {
      var fade = (1 - t) * (1 - t), size = (heavy ? 17 : 11) * (0.4 + t);
      g.setRotation(face);
      g.lineStyle(heavy ? 2 : 1, 0xffd18a, fade * 0.7).strokeEllipse(0, 0, size * 1.4, size * 1.4);
      g.fillStyle(0xfff6df, fade).fillTriangle(-size, 0, 0, -3 * (1 - t), size, 0)
        .fillTriangle(-size, 0, 0, 3 * (1 - t), size, 0);
      g.lineStyle(2, 0xfff6df, fade).lineBetween(0, -size * 0.6, 0, size * 0.6);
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
    ribbon: ribbon, beat: beat, swing: swing, impact: impact, motif: motif, colors: colors, lasts: lasts };
})(window.LC);
