/* Lima Pendekar, the PC hero HUD. One canvas for the brass frame, live combat
 * stats, portrait, keys, bars and bag. All artwork comes from the match atlas. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, S = LC.Moba, W = 696, H = 120, EXTRA = 58;
  var GOLD = '#ffda86', LIGHT = '#fff0c3', DARK = '#040f17', BLUE = '#62e4ed';
  var KEYS = { attack: [258, 39, 21], s0: [312, 39, 23], s1: [366, 39, 23], s2: [420, 39, 23],
    spell: [477, 38, 19], recall: [521, 38, 19], mate0: [723, 34, 20], mate1: [723, 86, 20] };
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
  function panel(c, x, y, w, h) {
    cut(c, x, y, w, h, 11, '#030a10');
    cut(c, x + 1, y + 1, w - 2, h - 2, 10, blend(c, y, h, ['#ffe19c', '#9a693f', '#70412d', '#edbf71']));
    cut(c, x + 3, y + 3, w - 6, h - 6, 9, DARK);
    cut(c, x + 5, y + 5, w - 10, h - 10, 8, '#305262');
    cut(c, x + 6, y + 6, w - 12, h - 12, 7, blend(c, y, h, ['#183845', '#0a1e2c', '#07141e']));
    rect(c, x + 12, y + 1, w - 24, 1, '#ffebbb');
    [x + 12, x + w - 12].forEach(function (px) { diamond(c, px, y + 5, 3, '#bc864b'); });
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
  function portrait(c, atlas, h, look) {
    var x = 184, y = 63, team = h.team ? '#ff7569' : BLUE;
    disc(c, x, y, 52, DARK);
    disc(c, x, y, 50, blend(c, 13, 100, ['#ffefb8', '#b78047', '#6d4627', '#ffd883']));
    disc(c, x, y, 47, '#091823'); disc(c, x, y, 44, '#75623e');
    disc(c, x, y, 43, blend(c, 22, 82, ['#12303b', '#216776', '#0f242a']));
    c.save(); c.clip();
    stamp(c, atlas.get(look + '_face'), x, y + 2, 86);
    c.restore();
    // The team crest and level sit against the rim, clear of the hero's face.
    diamond(c, x, 12, 9, DARK); diamond(c, x, 12, 7, GOLD); diamond(c, x, 12, 4, team);
    [151, 217].forEach(function (v) { disc(c, v, 98, 16, DARK); disc(c, v, 98, 14, GOLD); disc(c, v, 98, 12, '#102333'); });
    if (h.team) { disc(c, 151, 98, 8, team); disc(c, 151, 98, 4, DARK); }
    else { diamond(c, 151, 98, 9, team); diamond(c, 151, 98, 4, DARK); }
    text(c, h.level, 217, 98, 19, LIGHT, 21);
  }
  function meter(c, y, height, part, colors, caption, marks) {
    var x = 238, w = 300, length = Math.round(Math.max(0, Math.min(1, part)) * w);
    rect(c, x - 1, y - 1, w + 2, height + 2, '#02090e');
    rect(c, x, y, w, height, '#182d3c');
    rect(c, x, y, length, height, blend(c, y, height, colors));
    rect(c, x, y, length, 2, '#ffffff55');
    if (marks) for (var i = 1; i < 10; i++) rect(c, x + i * 30, y, 1, 5, '#04191499');
    text(c, caption, x + w / 2, y + height / 2, 16, '#ffffff', w - 12);
  }
  function paintKey(c, atlas, ui, h, b, hover) {
    var pos = KEYS[b.id], x = pos[0], y = pos[1], r = pos[2], size = 2 * r;
    var stroke = b.more ? BLUE : b.slot === 2 && b.ready ? '#ffe080' : '#ae824e';
    var active = b.slot !== undefined ? b.slot === ui.aimKey : b.id === 'attack' ? ui.attackMove || ui.attackBy : b.id === 'recall' && h.recall > 0;
    var bright = active || hover === b.id || b.glow > 0;
    if (bright) cut(c, x - r - 3, y - r - 3, size + 6, size + 6, 5, active ? BLUE : GOLD);
    cut(c, x - r - 1, y - r - 1, size + 2, size + 2, 4, '#030912');
    cut(c, x - r, y - r, size, size, 3, blend(c, y - r, size, [bright ? LIGHT : stroke, '#62492d', stroke]));
    rect(c, x - r + 2, y - r + 2, size - 4, size - 4, DARK);
    rect(c, x - r + 3, y - r + 3, size - 6, size - 6, blend(c, y - r, size, b.colors));
    stamp(c, atlas.get(b.art), x + b.nudge, y - 1, size - 6);
    if (b.cover) rect(c, x - r + 2, y - r + 2, size - 4, Math.round((size - 4) * b.cover), '#030914bb');
    if (b.stun) stamp(c, atlas.get('chain'), x, y, size - 6);
    else if (b.caption) text(c, b.caption, x, y - 1, b.ready ? 17 : 19, b.locked ? '#dad4bd' : '#ffffff', size - 6);
    if (b.chain) for (var j = 0; j < b.chain.length; j++) {
      var cx = x + 5 * (2 * j - b.chain.length + 1);
      diamond(c, cx, y - r + 4, 4, DARK); diamond(c, cx, y - r + 4, 3, b.chain[j] ? GOLD : '#566575');
    }
    var key = ui.keyName(ui.keys[b.d.key]), w = Math.min(size, 9 + key.length * 9), bottom = y + r + 5;
    cut(c, x + r - w - 1, bottom - 17, w + 2, 19, 3, bright ? BLUE : '#846239');
    rect(c, x + r - w, bottom - 16, w, 17, '#05121e');
    text(c, key, x + r - w / 2, bottom - 8, 16, '#ffecbc', w - 3);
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

  // Five real equipment places. The last cell buys the current recommendation.
  function bag(c, atlas, ui, h, next, hover) {
    for (var i = 0; i < 6; i++) {
      var x = 576 + i % 3 * 42, y = i < 3 ? 31 : 67, quick = i === 5, id = quick ? next : h.items[i];
      var tier = h.tiers[i] || 0, can = quick && next && S.canBuy(h, next);
      var rim = quick ? can ? GOLD : '#987040' : TIER[tier];
      if (hover === 'item' + i) rim = BLUE;
      if (quick && ui.dockDenied) rim = '#ff604b';
      cut(c, x - 19, y - 17, 38, 34, 3, rim);
      rect(c, x - 18, y - 16, 36, 32, '#030e16');
      rect(c, x - 16, y - 14, 32, 28, quick ? can ? '#79531f' : '#2f2d25' : '#102331');
      if (id) {
        stamp(c, atlas.get('ic_it_' + id), x, y - 1, 27);
        if (quick) {
          rect(c, x + 4, y + 3, 13, 12, DARK);
          rect(c, x + 6, y + 8, 9, 2, GOLD); rect(c, x + 9, y + 5, 3, 8, GOLD);
        } else for (var k = 0; k < tier; k++) {
          var px = x + (k - (tier - 1) / 2) * 8;
          diamond(c, px, y + 12, 4, DARK); diamond(c, px, y + 12, 3, TIER[tier]);
        }
      } else if (quick) stamp(c, atlas.get('ic_shop'), x, y, 23);
      else if (i < S.places(h)) {
        diamond(c, x, y, 6, '#264654'); diamond(c, x, y, 4, '#102331');
      } else {
        disc(c, x - 6, y - 2, 5, '#768896'); disc(c, x - 6, y - 2, 3, '#102331');
        rect(c, x - 12, y - 1, 12, 9, '#768896'); rect(c, x - 7, y + 2, 2, 4, DARK);
        text(c, D.places[i], x + 8, y + 1, 15, '#9aabba', 12);
      }
    }
    cut(c, 557, 87, 122, 23, 4, hover === 'shop' || ui.shopOn ? '#395258' : '#07141c');
    disc(c, 574, 98, 8, '#946125'); disc(c, 574, 97, 7, GOLD); diamond(c, 574, 97, 4, '#b5731f');
    text(c, Math.floor(h.manik), 618, 98, 18, GOLD, 68);
    text(c, ui.keyName(ui.keys.shop), 665, 98, 15, LIGHT, 24);
  }
  function paint(ui, h, data, look, keys, next, hover) {
    var c = ui.dockTex.getContext(), atlas = ui.textures.get('moba'), duo = S.mates(h);
    c.setTransform(2, 0, 0, 2, 0, 0); c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, W + EXTRA, H);
    if (duo) panel(c, 677, 6, 75, 111);
    panel(c, 1, 14, 184, 103);
    panel(c, 538, 6, 156, 111);
    panel(c, 180, 4, 374, 113);
    rect(c, 70, 28, 1, 74, '#335063');
    data.forEach(function (v, i) {
      var x = i < 4 ? 21 : 83, y = 34 + i % 4 * 21;
      symbol(c, i, x, y);
      text(c, v, x + 13, y, 17, hover === 'stat' + i ? BLUE : '#f5e8cc', 37, 'left');
    });
    portrait(c, atlas, h, look);
    keys.forEach(function (b) { paintKey(c, atlas, ui, h, b, hover); });
    var charge = Math.round(42 * ui.fill);
    rect(c, 237, 64, 42, 4, DARK); rect(c, 237, 64, charge, 4, ui.fill > 0.98 ? '#fff8ae' : '#ffad43');
    var health = Math.ceil(h.hp) + ' / ' + h.max + (h.shield > 0 ? '  +' + Math.ceil(h.shield) : '');
    var xp = h.level >= D.xp.length ? 'MAX' : Math.floor(h.xp - D.xp[h.level - 1]) + ' / ' + (D.xp[h.level] - D.xp[h.level - 1]);
    meter(c, 73, 17, h.hp / h.max, h.hp < h.max * 0.3 ? ['#ef8258', '#b83b2b'] : ['#43d864', '#169642', '#086633'], health, true);
    if (h.shield > 0) rect(c, 238, 73, Math.min(300, Math.ceil(h.shield / h.max * 300)), 3, '#d8fcff');
    meter(c, 92, 16, S.xpPart(h), ['#51c9ff', '#247fd3', '#19447a'], xp + ' XP', false);
    bag(c, atlas, ui, h, next, hover);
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
      var width = W + (S.mates(this.hero()) ? EXTRA : 0);
      var box = this.box.dock = { x: Math.round((this.W - width) / 2), y: this.H - this.safe.b - H, w: width, h: H };
      if (!this.dockImage) {
        var name = 'moba_pc_hud';
        this.dockTex = this.textures.exists(name) ? this.textures.get(name) : this.textures.createCanvas(name, (W + EXTRA) * 2, H * 2);
        this.dockTex.setFilter(Phaser.Textures.FilterMode.LINEAR);
        this.dockImage = this.add.image(0, 0, name).setOrigin(0).setScale(0.5).setDepth(31);
        this.dockTipBack = this.add.graphics().setDepth(46.5);
        this.dockTip = this.text(0, 0, '', 19, '#ffedc8', { ox: 0.5, oy: 1, wrap: 300, depth: 47 })
          .setFontSize(18).setPadding(12, 9).setVisible(false);
        this.events.once('shutdown', function () { this.dockImage = this.dockTip = this.dockTipBack = this.dockTex = null; }, this);
      }
      this.dockImage.setPosition(box.x, box.y);
      this.dockKeys = this.btns.filter(function (b) { return KEYS[b.id] && KEYS[b.id][0] < width; });
      this.dockKeys.forEach(function (b) {
        var pos = KEYS[b.id];
        b.x = box.x + pos[0]; b.y = box.y + pos[1]; b.hit = b.r = pos[2];
      });
      this.dockSig = '';
    },
    dockOn: function () {
      return this.box && this.box.dock && this.playing() && !this.world.replay && !this.world.finale && !this.dead &&
        !this.trialOn() && this.hero().hp > 0;
    },
    hideDock: function () {
      if (this.dockImage) { this.dockImage.setVisible(false); this.dockTip.setVisible(false); this.dockTipBack.clear(); }
    },
    dockAt: function (x, y) {
      if (!this.dockOn()) return '';
      var d = this.box.dock;
      x -= d.x; y -= d.y;
      if (y < 4 || y > H - 3 || x < 0 || x >= d.w) return '';
      if (x < 133) return 'stat' + ((x < 70 ? 0 : 4) + Math.min(3, Math.max(0, Math.floor((y - 24) / 21))));
      if (x < 234) return 'face';
      if (x >= 551 && x < W) {
        if (y > 85) return 'shop';
        return 'item' + ((y > 49 ? 3 : 0) + Math.min(2, Math.max(0, Math.floor((x - 555) / 42))));
      }
      var b = this.buttonAt(x + d.x, y + d.y);
      return b && KEYS[b.id] ? b.id : 'frame';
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
      var behind = !hover && m.heroes.some(function (u) {
        if (u.team === h.team || u.hp <= 0 || !u.seen) return false;
        var q = ui.world.toScreen(u.x, u.y - 12);
        return q.y > d.y && q.x >= d.x && q.x < d.x + d.w;
      });
      this.dockImage.setVisible(true).setAlpha(behind ? 0.45 : 1);
      var back = this.dockTipBack.clear();
      if (!hover || hover === 'frame' || this.shopOn || this.boardOn || this.offer) { this.dockTip.setVisible(false); return; }
      var tip = this.put(this.dockTip, description(this, h, hover, data, next)), margin = tip.width / 2 + 8;
      var x = Math.round(Math.max(margin, Math.min(this.W - margin, mouse.x)));
      var y = this.hint && this.box.hint.low ? this.box.hint.y - 7 : d.y - 4;
      back.fillStyle(0x071922, 0.97).fillRoundedRect(x - tip.width / 2, y - tip.height, tip.width, tip.height, 6);
      back.lineStyle(1.5, 0xcf9e60).strokeRoundedRect(x - tip.width / 2, y - tip.height, tip.width, tip.height, 6);
      tip.setPosition(x, y).setVisible(true);
    }
  });
})(window.LC);
