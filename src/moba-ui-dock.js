/* Lima Pendekar, PC hero controls. Three independently anchored atlas frames
 * share one canvas. All positions within a frame are in game pixels. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, S = LC.Moba;
  var SIDE = 268, BOAT = 392, H = 136;
  var DARK = '#241729', LIGHT = '#fff0cf', GOLD = '#ffcb75', BLUE = '#70ffdc';
  var JADE = '#15716e', WOOD = '#754234', CLAY = '#c35839', PEACH = '#f8975f';
  var KEYS = { attack: [48, 75, 23], s0: [103, 61, 26], s1: [164, 52, 27], s2: [230, 48, 31],
    spell: [293, 61, 24], recall: [345, 75, 21], mate0: [36, 21, 18], mate1: [356, 21, 18] };
  var STATS = ['Power', 'Defence', 'Attacks per second', 'Health drained from heroes', 'Attack range',
    'Movement speed', 'Shorter skill cooldowns', 'Defence ignored'];
  var TIER = ['#335361', '#cd925a', '#cee1ee', '#ffcc53'];

  function blend(c, y, h, colors) {
    var g = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach(function (v, i) { g.addColorStop(i / (colors.length - 1), v); });
    return g;
  }
  function rect(c, x, y, w, h, fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
  function poly(c, fill, points) {
    c.beginPath(); c.moveTo(points[0], points[1]);
    for (var i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath(); c.fillStyle = fill; c.fill();
  }
  function cut(c, x, y, w, h, n, color) {
    poly(c, color, [x + n, y, x + w - n, y, x + w, y + n, x + w, y + h - n,
      x + w - n, y + h, x + n, y + h, x, y + h - n, x, y + n]);
  }
  function disc(c, x, y, r, color) {
    c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fillStyle = color; c.fill();
  }
  function diamond(c, x, y, r, color) { poly(c, color, [x, y - r, x + r, y, x, y + r, x - r, y]); }
  function text(c, s, x, y, size, color, width, align) {
    c.font = 'bold ' + size + 'px ' + LC.digits(LC.FONT);
    c.textAlign = align || 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#030b12'; c.fillText(s, x + 0.5, y + 1.5, width);
    c.fillStyle = color; c.fillText(s, x, y, width);
  }
  function stamp(c, frame, x, y, size) {
    c.drawImage(frame.source.image, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight,
      x - size / 2, y - size / 2, size, size);
  }
  function plank(c, x, y, w, h) {
    cut(c, x, y, w, h, 7, DARK);
    cut(c, x + 3, y + 3, w - 6, h - 6, 5, blend(c, y, h, ['#be7251', WOOD, '#4f2d31']));
    cut(c, x + 6, y + 6, w - 12, h - 12, 4, '#312030');
    rect(c, x + 9, y + 3, w - 18, 2, '#e0905b');
    rect(c, x + 9, y + h - 5, w - 18, 2, '#966046');
  }
  function stitch(c, x, y, width) {
    rect(c, x, y - 4, width, 8, '#0b4149');
    for (var i = 6; i < width - 4; i += 12) {
      diamond(c, x + i, y, 4, '#47bdab');
      diamond(c, x + i, y, 2, '#134e50');
      if (i > 6) diamond(c, x + i - 6, y, 2, PEACH);
    }
  }
  function roof(c) {
    // Stepped clay tile courses and two carved finials over the portrait.
    poly(c, DARK, [0, 20, 8, 24, 25, 15, 42, 5, 46, 0, 50, 5, 66, 15, 86, 24, 94, 20,
      91, 33, 80, 37, 11, 37, 3, 33]);
    poly(c, '#873941', [5, 26, 13, 27, 46, 5, 81, 27, 90, 26, 87, 31, 74, 34, 16, 34, 7, 31]);
    for (var row = 0; row < 4; row++) {
      var n = 1 + row * 2, y = 10 + row * 5;
      for (var i = 0; i < n; i++) {
        var x = 41 + (i - row) * 10;
        rect(c, x, y, 10, 6, i % 2 ? '#ab4037' : CLAY);
        rect(c, x + 1, y, 8, 3, i % 2 ? '#d66740' : '#e57a45');
      }
    }
    poly(c, PEACH, [4, 25, 11, 27, 46, 5, 82, 27, 90, 25, 85, 31, 77, 29, 46, 10, 16, 29, 8, 31]);
    diamond(c, 46, 10, 6, DARK); diamond(c, 46, 10, 4, BLUE);
    rect(c, 10, 32, 72, 2, '#f1935c');
  }
  // Miniatures for power, armour, attack speed, drain, range, movement, cooldown and piercing.
  function symbol(c, i, x, y) {
    c.save(); c.translate(x - 8, y - 8);
    if (i === 0) {
      poly(c, '#f77752', [3, 10, 12, 1, 16, 0, 15, 5, 6, 13]);
      poly(c, '#ffcd8e', [3, 10, 12, 1, 16, 0, 5, 11]);
      poly(c, GOLD, [0, 7, 2, 6, 10, 14, 8, 16]); rect(c, 1, 12, 3, 3, '#ce8346');
    } else if (i === 1) {
      poly(c, '#71afde', [1, 2, 8, 0, 15, 2, 14, 10, 8, 16, 2, 10]);
      poly(c, '#c8f4fe', [3, 4, 8, 2, 8, 13, 4, 9]);
    } else if (i === 2) {
      [0, 6].forEach(function (k) { poly(c, k ? GOLD : '#e58c3e', [k, 2, k + 5, 2, k + 10, 8, k + 5, 14, k, 14, k + 5, 8]); });
    } else if (i === 3) {
      poly(c, '#f15672', [8, 0, 14, 9, 13, 13, 8, 16, 3, 13, 2, 9]); rect(c, 4, 8, 2, 4, '#ffbeba');
    } else if (i === 4) {
      disc(c, 8, 8, 7, BLUE); disc(c, 8, 8, 5, DARK);
      rect(c, 0, 7, 16, 2, BLUE); rect(c, 7, 0, 2, 16, BLUE); disc(c, 8, 8, 3, '#e1ffff');
    } else if (i === 5) {
      poly(c, '#6de0a2', [1, 1, 10, 1, 9, 7, 15, 10, 15, 14, 1, 14, 1, 10, 4, 8]);
      rect(c, 1, 1, 10, 3, '#c7ffe1'); rect(c, 1, 13, 14, 2, '#3da092');
    } else if (i === 6) {
      poly(c, '#ae8bff', [2, 2, 14, 2, 4, 14, 12, 14]); rect(c, 1, 1, 14, 2, '#e9d4ff'); rect(c, 1, 13, 14, 2, '#e9d4ff');
    } else {
      poly(c, '#f1b567', [0, 14, 9, 5, 6, 4, 16, 0, 13, 10, 11, 7, 2, 16]);
      rect(c, 1, 1, 4, 4, '#ffc766'); rect(c, 11, 11, 4, 4, '#ffc766');
    }
    c.restore();
  }
  function stats(m, h) {
    return [Math.round(S.power(h)), Math.round(S.defence(m, h)), S.rate(h).toFixed(2),
      Math.round(h.gear.drain * 100) + '%', Math.round(S.range(h)), Math.round(S.speed(m, h)),
      Math.round(h.gear.sooner * 100) + '%', Math.round(h.gear.pierce * 100) + '%'];
  }
  function meter(c, y, h, part, colors, caption) {
    var w = 153, len = Math.round(Math.max(0, Math.min(1, part)) * w);
    cut(c, 95, y - 2, w + 4, h + 4, 4, '#171223');
    rect(c, 97, y, w, h, '#473248');
    rect(c, 97, y, len, h, blend(c, y, h, colors));
    rect(c, 97, y, len, 2, '#ffffff45');
    text(c, caption, 174, y + h / 2, 15, '#fff7e6', w - 6);
  }

  function house(c, atlas, h, data, look, hover) {
    var team = h.team ? '#ff8978' : BLUE, who = S.spec(h);
    plank(c, 4, 17, 261, 115);
    cut(c, 82, 23, 176, 63, 5, '#20343a');
    rect(c, 12, 29, 69, 57, DARK);
    rect(c, 17, 30, 59, 54, blend(c, 30, 54, [JADE, '#10333d']));
    for (var j = 0; j < 6; j++) {
      rect(c, 17 + j * 10, 30, 2, 54, '#053a4077');
      rect(c, 80, 34 + j * 9, 8, 7, WOOD);
    }
    stamp(c, atlas.get(look + '_face'), 46, 60, 52);
    roof(c);
    if (h.team) { disc(c, 103, 33, 7, team); disc(c, 103, 33, 3, DARK); }
    else { diamond(c, 103, 33, 8, team); diamond(c, 103, 33, 4, DARK); }
    text(c, who.short || who.name, 115, 33, 18, LIGHT, 88, 'left');
    cut(c, 206, 25, 48, 16, 3, '#933d34');
    text(c, 'Lv ' + h.level, 230, 33, 16, LIGHT, 43);
    var health = Math.ceil(h.hp) + ' / ' + h.max + (h.shield > 0 ? '  +' + Math.ceil(h.shield) : '');
    meter(c, 45, 18, h.hp / h.max, h.hp < h.max * 0.3 ? ['#ef8258', '#b83b2b'] : ['#41e9a1', '#0c8d67'], health);
    if (h.shield > 0) rect(c, 97, 45, Math.min(153, Math.ceil(h.shield / h.max * 153)), 3, '#d8fcff');
    var xp = h.level >= D.xp.length ? 'MAX' : Math.floor(h.xp - D.xp[h.level - 1]) + ' / ' + (D.xp[h.level] - D.xp[h.level - 1]);
    meter(c, 67, 15, S.xpPart(h), ['#b88bf9', '#7052ba'], xp + ' XP');
    rect(c, 10, 85, 249, 3, '#aa6547');
    data.forEach(function (v, i) {
      var x = 21 + (i % 4) * 62, y = i < 4 ? 98 : 117;
      if (i && i < 4) rect(c, x - 12, 93, 1, 30, '#65404a');
      c.save(); c.translate(x, y); c.scale(0.86, 0.86); symbol(c, i, 0, 0); c.restore();
      text(c, v, x + 11, y, 16, hover === 'stat' + i ? BLUE : LIGHT, 36, 'left');
    });
  }

  function boat(c) {
    // The gunwale sweeps up at the ends. A woven band runs above the waterline.
    poly(c, DARK, [1, 59, 31, 74, 92, 76, 130, 61, 260, 61, 300, 76, 361, 74, 391, 59,
      385, 80, 366, 104, 329, 124, 63, 124, 26, 104, 7, 80]);
    poly(c, WOOD, [15, 78, 94, 84, 150, 69, 249, 69, 316, 83, 377, 78, 350, 108,
      327, 121, 65, 121, 42, 108]);
    poly(c, CLAY, [16, 79, 63, 94, 125, 96, 266, 96, 330, 94, 376, 79, 360, 100,
      308, 109, 84, 109, 32, 100]);
    rect(c, 86, 98, 220, 2, PEACH);
    stitch(c, 88, 106, 216);
    rect(c, 84, 112, 224, 3, '#492738');
    // Painted prow, eye, and little whitecaps on each side.
    for (var k = 0; k < 2; k++) {
      c.save();
      if (k) { c.translate(BOAT, 0); c.scale(-1, 1); }
      poly(c, JADE, [6, 66, 32, 80, 71, 105, 93, 116, 63, 115, 31, 98, 12, 80]);
      poly(c, '#5ac8b4', [6, 66, 35, 81, 75, 105, 47, 97, 14, 77]);
      poly(c, '#ffc88a', [8, 72, 18, 79, 26, 90, 43, 103, 31, 98, 14, 82]);
      diamond(c, 16, 78, 6, DARK); diamond(c, 16, 78, 3, LIGHT);
      for (var i = 0; i < 5; i++) {
        var x = 38 + 32 * i, y = i % 2 ? 122 : 118;
        poly(c, '#154756', [x, y + 6, x + 9, y + 6, x + 16, y, x + 26, y, x + 36, y + 7,
          x + 43, y + 7, x + 43, 131, x + 10, 131]);
        rect(c, x + 6, y + 6, 34, 4, '#239494'); rect(c, x + 14, y + 3, 14, 4, '#65d4c2');
        rect(c, x + 19, y + 2, 7, 2, '#cef6db');
      }
      c.restore();
    }
  }

  function keyWidth(ui, b) { return Math.min(54, Math.max(24, 8 + ui.keyName(ui.keys[b.d.key]).length * 9)); }
  function paintKey(c, atlas, ui, h, b, hover) {
    var pos = KEYS[b.id], x = pos[0], y = pos[1], r = pos[2];
    var active = b.slot !== undefined ? b.slot === ui.aimKey : b.id === 'attack' ? ui.attackMove || ui.attackBy : b.id === 'recall' && h.recall > 0;
    var bright = active || hover === b.id || b.glow > 0;
    var edge = b.slot === 2 ? '#ff8567' : b.slot !== undefined ? '#78dbc0' : '#c79170';
    if (b.more || active) edge = BLUE;
    if (bright) disc(c, x, y, r + 3, active ? BLUE : LIGHT);
    disc(c, x, y + 2, r + 1, DARK);
    disc(c, x, y, r, DARK);
    disc(c, x, y, r - 2, blend(c, y - r, 2 * r, [edge, '#663440']));
    disc(c, x, y, r - 5, DARK);
    disc(c, x, y, r - 6, blend(c, y - r, 2 * r, b.colors));
    c.save(); c.clip();
    stamp(c, atlas.get(b.art), x + b.nudge, y, Math.min(r * 2 - 10, 44));
    if (b.cover) {
      c.beginPath(); c.moveTo(x, y);
      c.arc(x, y, r, -Math.PI * 0.5, (2 * b.cover - 0.5) * Math.PI);
      c.closePath(); c.fillStyle = '#150e27ca'; c.fill();
    }
    c.restore();
    if (b.id === 'attack' && ui.fill > 0.01) {
      c.beginPath(); c.arc(x, y, r - 3, 0.5 * Math.PI, Math.PI * (0.5 + 2 * ui.fill));
      c.strokeStyle = ui.fill > 0.98 ? LIGHT : GOLD; c.lineWidth = 4; c.stroke();
    }
    if (b.stun) stamp(c, atlas.get('chain'), x, y, r * 2 - 11);
    else if (b.caption) text(c, b.caption, x, y - 1, b.locked ? 16 : 19, b.locked ? LIGHT : '#ffffff', 2 * r - 9);
    if (b.chain) for (var i = 0; i < b.chain.length; i++) {
      var px = x + 5 * (2 * i - b.chain.length + 1);
      diamond(c, px, y - r + 5, 5, DARK); diamond(c, px, y - r + 5, 3, b.chain[i] ? BLUE : '#706674');
    }
    if (b.slot === 2) {
      // A three-petal flower marks the ultimate.
      [0, 1, 2].forEach(function (n) {
        c.save(); c.translate(x, y - r + 2); c.rotate((n - 1) * 0.95);
        diamond(c, 0, -7, 8, DARK); diamond(c, 0, -7, 5, b.ready ? edge : '#83605c'); c.restore();
      });
      diamond(c, x, y - r + 2, 4, b.ready ? LIGHT : '#cda395');
    }
    var key = ui.keyName(ui.keys[b.d.key]), w = keyWidth(ui, b), by = y + r - 6;
    cut(c, x - w / 2 - 2, by - 2, w + 4, 22, 5, DARK);
    cut(c, x - w / 2, by, w, 18, 4, bright ? BLUE : '#ffdeb2');
    c.fillStyle = DARK; c.font = 'bold 16px ' + LC.digits(LC.FONT); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(key, x, by + 9, w - 3);
  }
  function updateKey(ui, b, h, dt, time) {
    var cd = 0, duration = 1, slot = b.slot, was = b.was;
    b.locked = b.more = false; b.chain = null; b.caption = '';
    b.stun = S.effect(h, 'stun') || S.bound(h, b.id === 'spell' ? 3 : slot === undefined ? -1 : slot);
    b.colors = ['#255368', '#143442', '#091d2d'];
    if (slot !== undefined) {
      var sk = S.skill(h, slot), parts = S.spec(h).skills[slot].parts;
      b.art = 'ic_' + sk.id; b.locked = !S.opened(h, slot); b.more = ui.next(h, slot);
      cd = b.locked || b.more ? 0 : h.cds[slot]; duration = S.cooldown(h, slot);
      if (parts && !b.locked && !cd) b.chain = parts.map(function (_, n) { return !b.more || n >= h.step; });
      if (sk.stack && !b.locked) { var laid = S.barrels(ui.world.m, h).length; b.chain = []; for (var q = 0; q < sk.stack; q++) b.chain.push(q < laid); if (cd > 0 && ui.canLight(h, slot)) b.more = true; }   // barrels out there, and a gold edge when a press sets them off
      b.colors = [['#343d78', '#356fa0', '#102f54'], ['#25745d', '#1d4b4c', '#0e2436'], ['#763154', '#5a2d5d', '#311b40']][slot];
    } else if (b.id === 'attack') {
      b.art = 'ic_hit_' + LC.MobaMoves.base(LC.MobaMoves.look(h, 1));
      b.colors = ['#8f4434', '#683523', '#371d21'];
      if (ui.tempo() >= D.tap.two) b.caption = ui.tempo() >= D.tap.three ? '×3' : '×2';
    } else if (b.id === 'spell') {
      b.art = 'ic_sp_' + h.spell; cd = h.spellCd; duration = S.cooldown(h, 3);
      b.colors = ['#977130', '#604323', '#38241b'];
    } else if (b.d.mate !== undefined) {
      var n = ui.mateOn(b.d.mate);
      b.art = S.mates(h)[n].key + '_face'; cd = h.swapCd; duration = D.swap.cd;
      b.chain = [0, 1].map(function (i) { return S.opened(h, i) && h.bench[n][i] <= 0; });
    } else {
      b.art = 'ic_recall';
      if (h.recall > 0) b.caption = Math.ceil(D.times.recall - h.recall);
    }
    b.ready = !b.locked && cd <= 0;
    b.cover = b.locked || b.stun ? 1 : cd > 0 ? Math.ceil(Math.min(1, cd / duration) * 40) / 40 : 0;
    if (b.locked) b.caption = 'Lv ' + D.unlock[slot];
    else if (cd > 0) b.caption = cd > 1 ? Math.ceil(cd) : cd.toFixed(1);
    if (was > 0 && b.ready) { b.glow = 1; if (!b.more && b.d.mate === undefined) LC.MobaSound.play('ready'); }
    b.was = cd; b.glow = Math.max(0, b.glow - dt * 3);
    var shake = time - (ui.shakeBtn[b.id] || -999);
    b.nudge = shake < 220 ? Math.round(Math.sin(shake / 14) * 3) : 0;
    return [b.art, b.caption, +!!b.stun, b.cover, b.chain, +b.more, b.glow > 0, b.nudge, ui.keys[b.d.key]].join('/');
  }

  function stall(c, atlas, ui, h, next, hover) {
    var can = next && S.canBuy(h, next), cost = next ? S.price(next, S.tier(h, next) + 1) : 0;
    plank(c, 4, 35, 260, 97);
    // The stall's overhanging fabric awning.
    cut(c, 0, 21, 268, 29, 9, DARK);
    for (var i = 0; i < 11; i++) {
      var x = 2 + 24 * i;
      var stripe = i % 2 ? '#f3d1a5' : '#2aa896', shadow = i % 2 ? '#bb8067' : '#196669';
      cut(c, x, 33, 24, 19, 6, DARK);
      cut(c, x + 1, 34, 22, 15, 5, shadow);
      rect(c, x + 1, 26, 22, 15, stripe);
      rect(c, x + 3, 27, 18, 3, i % 2 ? '#ffedcc' : '#6bdec0');
      diamond(c, x + 12, 38, 4, shadow);
    }
    rect(c, 8, 21, 252, 4, WOOD);
    rect(c, 8, 21, 252, 2, PEACH);
    // Shop and recommendation remain separate targets.
    cut(c, 13, 53, 129, 29, 5, ui.shopOn || hover === 'shop' ? JADE : '#4b3038');
    stamp(c, atlas.get('ic_shop'), 30, 66, 24);
    text(c, Math.floor(h.manik), 79, 67, 19, GOLD, 62);
    text(c, ui.keyName(ui.keys.shop), 124, 67, 16, LIGHT, 30);
    var fill = ui.dockDenied ? '#a33138' : hover === 'item5' ? JADE : can ? '#18594f' : '#432d38';
    cut(c, 146, 53, 109, 29, 5, fill);
    stamp(c, atlas.get(next ? 'ic_it_' + next : 'ic_shop'), 163, 67, 25);
    text(c, next ? cost : 'Shop', 206, 67, 17, can ? LIGHT : '#ddbfa5', 52);
    if (next) {
      rect(c, 235, 65, 13, 4, can ? BLUE : LIGHT); rect(c, 240, 60, 4, 14, can ? BLUE : LIGHT);
    }
    // Equipment hangs in one row of woven pockets, each marked with tier beads.
    for (i = 0; i < D.places.length; i++) {
      x = 36 + i * 49;
      var id = h.items[i], tier = h.tiers[i] || 0, rim = hover === 'item' + i ? BLUE : id ? TIER[tier] : '#7d5046';
      cut(c, x - 23, 85, 46, 40, 6, rim);
      cut(c, x - 21, 87, 42, 36, 5, '#201925');
      if (id) {
        stamp(c, atlas.get('ic_it_' + id), x, 102, 32);
        for (var k = 0; k < tier; k++) {
          var px = x + (k - (tier - 1) / 2) * 9;
          diamond(c, px, 119, 5, DARK); diamond(c, px, 119, 3, TIER[tier]);
        }
      } else if (i < S.places(h)) {
        diamond(c, x, 104, 7, '#62444c'); diamond(c, x, 104, 4, '#201925');
      } else {
        disc(c, x - 7, 102, 5, '#a38984'); disc(c, x - 7, 102, 3, '#201925');
        rect(c, x - 13, 103, 12, 9, '#a38984'); rect(c, x - 8, 105, 2, 4, DARK);
        text(c, D.places[i], x + 8, 105, 16, '#c0aa9d', 13);
      }
    }
  }

  function paint(ui, h, data, look, keys, next, hover) {
    var c = ui.dockTex.getContext(), atlas = ui.textures.get('moba');
    c.setTransform(2, 0, 0, 2, 0, 0); c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, SIDE * 2 + BOAT, H);
    house(c, atlas, h, data, look, hover);
    c.translate(SIDE, 0);
    boat(c);
    keys.forEach(function (b) { paintKey(c, atlas, ui, h, b, hover); });
    c.translate(BOAT, 0);
    stall(c, atlas, ui, h, next, hover);
    ui.dockTex.refresh();
  }

  function description(ui, h, id, data, next) {
    if (id.indexOf('stat') === 0) { var k = +id.slice(4); return STATS[k] + '   ' + data[k]; }
    if (id.indexOf('item') === 0) {
      var i = +id.slice(4), item = h.items[i], lv = h.tiers[i];
      if (i === 5 && next) {
        var price = S.price(next, S.tier(h, next) + 1), need = price - Math.floor(h.manik);
        return 'Quick buy · ' + D.items[next].name + '\n' + price + ' manik' + (need > 0 ? ' · Need ' + need + ' more' : '');
      }
      if (item) return D.items[item].name + ' · Lv ' + lv + '\n' + ui.itemText(item, lv, lv);
      return i < D.places.length && i >= S.places(h) ? 'Opens at level ' + D.places[i] : 'Open shop';
    }
    if (id === 'hp') return 'Health' + (h.shield > 0 ? ' · Shield +' + Math.ceil(h.shield) : '');
    if (id === 'xp') return h.level >= D.xp.length ? 'Maximum level' : 'Experience to level ' + (h.level + 1);
    if (id === 'shop') return ui.shopOn ? 'Close shop' : 'Open shop';
    if (id === 'face') { var who = S.spec(h); return who.name + (who.passive ? '\n' + who.passive.name + ' · ' + who.passive.text : ''); }
    if (id === 'attack') return ui.clickMode() ? 'Attack move · Left-click to confirm' : 'Hold to attack';
    if (id === 'recall') return 'Balik · Return to the fountain';
    if (id.indexOf('mate') === 0) return 'Switch to ' + S.mates(h)[ui.mateOn(+id.slice(4))].name;
    var skill = id === 'spell' ? D.spells[h.spell] : S.skill(h, +id.slice(1));
    return skill.name + (skill.text ? '\n' + skill.text : '');
  }

  Object.assign(LC.MobaUIScene.prototype, {
    placeDock: function () {
      var w = this.world, pc = this.device === 'keys' && !LC.MOBILE && !w.chief && w.mode === 'play' && w.m && !w.replay;
      if (!pc) { this.box.dock = null; this.hideDock(); return; }
      var left = this.safe.l + 10, right = this.W - this.safe.r - 10, center = Math.round((left + right - BOAT) / 2);
      var box = this.box.dock = { x: left, y: this.H - this.safe.b - H, w: right - left, h: H, boat: center, shop: right - SIDE };
      if (!this.dockImage) {
        var name = 'moba_kampung_hud', scene = this;
        this.dockTex = this.textures.exists(name) ? this.textures.get(name) : this.textures.createCanvas(name, (SIDE * 2 + BOAT) * 2, H * 2);
        this.dockTex.setFilter(Phaser.Textures.FilterMode.LINEAR);
        function piece(id, from, width) {
          if (!scene.dockTex.has(id)) scene.dockTex.add(id, 0, from * 2, 0, width * 2, H * 2);
          return scene.add.image(0, 0, name, id).setOrigin(0).setScale(0.5).setDepth(31);
        }
        this.dockImage = piece('boat', SIDE, BOAT);
        this.dockPanels = [piece('house', 0, SIDE), this.dockImage, piece('stall', SIDE + BOAT, SIDE)];
        this.dockTipBack = this.add.graphics().setDepth(46.5);
        this.dockTip = this.text(0, 0, '', 19, '#ffedc8', { ox: 0.5, oy: 1, wrap: 300, depth: 47 })
          .setFontSize(18).setPadding(12, 9).setVisible(false);
        this.events.once('shutdown', function () { this.dockPanels = this.dockImage = this.dockTip = this.dockTipBack = this.dockTex = null; }, this);
      }
      this.dockPanels[0].setPosition(left, box.y); this.dockImage.setPosition(center, box.y);
      this.dockPanels[2].setPosition(box.shop, box.y);
      var team = S.mates(this.hero());
      this.dockKeys = this.btns.filter(function (b) { return KEYS[b.id] && (b.d.mate === undefined || team); });
      this.dockKeys.forEach(function (b) {
        var pos = KEYS[b.id];
        b.x = box.boat + pos[0]; b.y = box.y + pos[1]; b.hit = b.r = pos[2];
      });
      this.dockSig = '';
    },
    dockOn: function () {
      return this.box && this.box.dock && this.playing() && !this.world.replay && !this.world.finale && !this.dead &&
        !this.trialOn() && this.hero().hp > 0;
    },
    hideDock: function () {
      if (!this.dockPanels) return;
      this.dockPanels.forEach(function (image) { image.setVisible(false); });
      this.dockTip.setVisible(false); this.dockTipBack.clear();
    },
    dockKeyHit: function (b, x, y) {
      // The label extends beneath the drum, especially with a remapped key.
      var dx = Math.abs(x - b.x), dy = y - b.y;
      if (dy >= b.r - 6 && dy <= b.r + 12 && dx <= keyWidth(this, b) / 2 + 2) return 0;
      return Math.hypot(dx, dy);
    },
    dockAt: function (x, y) {
      if (!this.dockOn()) return '';
      var d = this.box.dock, v = y - d.y, u = x - d.x;
      if (v < 0 || v > H - 4 || u < 0 || u >= d.w) return '';
      if (u < SIDE) {
        if (v < 17 && v < Math.abs(u - 46) * 0.6) return '';
        if (v >= 88) return 'stat' + ((v < 108 ? 0 : 4) + Math.min(3, Math.max(0, Math.floor((u - 10) / 62))));
        if (u < 94 || v < 44) return 'face';
        return v < 65 ? 'hp' : 'xp';
      }
      if (x >= d.shop) {
        u = x - d.shop;
        if (v < 21) return '';
        if (v < 52 || v > 125 || u < 12 || u > 256) return 'frame';
        if (v < 84) return u < 145 ? 'shop' : 'item5';
        return 'item' + Math.floor((u - 12) / 49);
      }
      u = x - d.boat;
      if (this.shopOn || u < 0 || u >= BOAT) return '';
      var b = this.buttonAt(x, y);
      if (b && KEYS[b.id]) return b.id;
      var end = Math.min(u, BOAT - u);
      if (v >= 62 + Math.min(16, end * 0.45) && v <= Math.min(131, 68 + end * 1.5)) return 'frame';
      return '';
    },
    pressDock: function (p, id) {
      if (p.button !== 0) return true;
      if (KEYS[id]) return false;   // the regular ability handler also handles these slots
      if (id === 'shop') { if (this.shopOn) this.closeShop(); else this.openShop(); }
      if (id.indexOf('item') === 0) {
        var h = this.hero(), i = +id.slice(4), next = S.nextItem(h);
        if (i === 5 && next) this.buy(next);
        else { this.openShop(); if (h.items[i]) { this.shopPick = h.items[i]; this.shopWas = ''; } }
      }
      return true;
    },
    drawDock: function (m, dt, time) {
      if (!this.dockOn()) { this.hideDock(); return; }
      var h = this.hero(), ui = this, mouse = this.mouse, d = this.box.dock;
      var hover = mouse.seen ? this.dockAt(mouse.x, mouse.y) : '';
      var data = stats(m, h), next = S.nextItem(h), look = LC.MobaMoves.look(h, h.actT);
      this.dockDenied = time - (this.quickShake || -999) < 240;
      this.tickTempo(dt, h);
      var keys = this.dockKeys.map(function (b) { return updateKey(ui, b, h, dt, time); });
      var sig = [look, h.team, h.level, Math.ceil(h.hp), h.max, Math.ceil(h.shield), Math.floor(h.xp), h.items, h.tiers, next,
        Math.floor(h.manik), this.keys.shop, this.aimKey, this.attackMove, !!this.attackBy, Math.round(this.fill * 42), data, keys, hover, this.shopOn, this.dockDenied].join('|');
      if (sig !== this.dockSig) { this.dockSig = sig; paint(this, h, data, look, this.dockKeys, next, hover); }
      // Only fade the section covering a visible opponent.
      this.dockPanels.forEach(function (image) {
        var over = hover && mouse.x >= image.x && mouse.x < image.x + image.displayWidth;
        var behind = !over && m.heroes.some(function (u) {
          if (u.team === h.team || u.hp <= 0 || !u.seen) return false;
          var q = ui.world.toScreen(u.x, u.y - 12);
          return q.y > d.y && q.x >= image.x && q.x < image.x + image.displayWidth;
        });
        image.setVisible(image !== ui.dockImage || !ui.shopOn).setAlpha(behind ? 0.45 : 1);   // the open shop stands where the boat is
      });
      var back = this.dockTipBack.clear();
      if (!hover || hover === 'frame' || this.shopOn || this.boardOn || this.offer) { this.dockTip.setVisible(false); return; }
      var tip = this.put(this.dockTip, description(this, h, hover, data, next)), margin = tip.width / 2 + 8;
      var x = Math.round(Math.max(margin, Math.min(this.W - margin, mouse.x)));
      var y = this.hint && this.box.hint.low ? this.box.hint.y - 7 : d.y - 4;
      back.fillStyle(0x291c2e, 0.97).fillRoundedRect(x - tip.width / 2, y - tip.height, tip.width, tip.height, 6);
      back.lineStyle(1.5, 0x53c7ad).strokeRoundedRect(x - tip.width / 2, y - tip.height, tip.width, tip.height, 6);
      tip.setPosition(x, y).setVisible(true);
    }
  });
})(window.LC);
