/* Tanah Luas HUD, navigation and journal. Art uses the same procedural pixel textures as the base game. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var X = LC.Wild, U = LC.UIScene.prototype;
  var BIOME_COLOR = { coast: 0xcbab71, mangrove: 0x4e9877, padi: 0x91ad66, forest: 0x527d51, hills: 0xa28b90, dunes: 0xbb8053, swamp: 0x677e58 };
  var MAP_TILE = { o: 0x286487, h: 0x3f91a1, w: 0x388da5, q: 0x367d94, j: 0xaa7851, s: 0xd3b376, p: 0xc99562,
    r: 0x81ba78, b: 0x78935c, g: 0x5c965d, J: 0x395f49, m: 0x98847e, M: 0x72606c, d: 0xba9164, t: 0x6d7051, z: 0xe5b887 };
  var DANGER = [0xebd58c, 0xf3bb6c, 0xdc99e9, 0xec9599, 0xff7b78];
  var DIR = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'];
  function direction(dx, dy) { return DIR[(Math.round(Math.atan2(dy, dx) * 4 / Math.PI) + 8) % 8]; }
  function sameBoss(a, b) { return !!a && !!b && a.kind === b.kind && a.x === b.x && a.y === b.y && a.epoch === b.epoch; }
  function hasCompass() { return LC.State.count('kompas') > 0; }
  function shopRow(ui, id) {
    var S = ui.S, it = LC.ITEMS[id], price = it.price || Math.round(it.sell * 1.9);
    var rescue = id === 'kompas' && ui.world.wildScene && !hasCompass() && S.kepeng < price;
    var room = LC.State.canAdd(id), affordable = rescue || S.kepeng >= price;
    return { icon: it.icon, label: it.name, sub: rescue ? 'A compass loan for your voyage home.' : it.desc, right: rescue ? 'Borrow' : price + ' k', enabled: room && affordable,
      why: room ? 'You need ' + price + ' kepeng.' : 'Make room in your bag first.',
      action: function () {
        if (rescue && !hasCompass() && LC.State.add('kompas', 1)) {
          S.wild.borrowed = true;
          ui.toast('The trader lends you a compass for the voyage home.', it.icon);
          return;
        }
        if (S.kepeng >= price && LC.State.add(id, 1)) {
          S.kepeng -= price; LC.Audio.sfx('buy');
          ui.toast('Bought ' + it.name + '.', it.icon);
        }
      } };
  }
  U.openWildTrader = function (compassOnly) {
    var self = this, S = this.S;
    var tabs = [{ label: 'Buy', rows: function () {
      var stock = ['kompas'];
      if (!compassOnly) stock = stock.concat(['nasi_lemak', 'jamu_kuat', 'khemah', 'seed_bunga_pelita', 'madu_tualang', 'kristal']);
      return stock.map(function (id) { return shopRow(self, id); });
    } }];
    if (!compassOnly) tabs.push({ label: 'Sell', rows: function () {
      return Array.from(new Set(S.inv.filter(Boolean).map(function (slot) { return slot.id; }))).filter(function (id) {
        return LC.ITEMS[id].sell && !(id === 'kompas' && S.wild.borrowed && LC.State.count('kompas') === 1);
      }).map(function (id) {
        var it = LC.ITEMS[id], count = LC.State.count(id);
        function sell() {
          if (!LC.State.count(id)) return;
          LC.State.remove(id, 1); S.kepeng += it.sell; S.stats.earned += it.sell;
          LC.Audio.sfx('coin'); self.toast('Sold ' + it.name + '.', it.icon);
        }
        return { icon: it.icon, label: it.name + ' ×' + count, sub: it.desc, right: '+' + it.sell + ' k', action: function () {
          if (id !== 'kompas' || count > 1) { sell(); return; }
          self.say([{ text: LC.wildCompassWarning + ' Sell your last Kompas?' }], {
            choices: [{ label: 'Keep it' }, { label: 'Sell', fn: sell }]
          });
        } };
      });
    } });
    this.openMenu({ title: compassOnly ? 'Mak Ani’s compass stall' : 'Travelling trader', coins: true, tabs: tabs });
  };

  function pathRows(ui) {
    var W = ui.world;
    if (W.wildScene) return [{ icon: 'i_kompas', label: 'Home', sub: hasCompass() ? 'Pelita follows the needle home.' : 'A Kompas is needed to find the way home.',
      enabled: hasCompass(), why: 'Find a Kompas at a travelling trader’s camp.', action: function () { W.wildHome(false); } }];
    if (!LC.wildUnlocked(ui.S)) return [];
    return [{ icon: 'i_kompas', label: 'Tanah Luas', sub: LC.Net.active() ? 'Close co-op to enter the solo expedition.' :
      hasCompass() ? 'Sail to a new world with Juragan Wira.' : 'Juragan Wira will not take you without a compass. Buy a Kompas from Mak Ani.',
      action: function () { W.enterWild(); } }];
  }
  var grid = U.openGrid;
  U.openGrid = function (cfg) {
    if (cfg.title !== 'Paused' || !LC.wildUnlocked(this.S)) return grid.apply(this, arguments);
    var self = this;
    var tabs = cfg.tabs.map(function (tab) {
      return Object.assign({}, tab, { rows: function () {
        var rows = tab.rows();
        if (!self.world.wildScene) return rows;
        return rows.filter(function (r) { return r && !/^Invite friends/.test(r.label); });
      } });
    });
    tabs.push({ label: 'Paths', rows: function () { return pathRows(self); } });
    // The pause grid has no tabs. Use the existing tabbed menu for finished Season 1 saves.
    return this.openMenu(Object.assign({}, cfg, { tabs: tabs }));
  };
  var menu = U.openMenu;
  U.openMenu = function (cfg) {
    if (!LC.wildUnlocked(this.S)) return menu.apply(this, arguments);
    var self = this, tabs = cfg.tabs;
    if (cfg.title === 'Journal') tabs = tabs.concat({ label: 'Tanah Luas', rows: function () { return self.wildJournal(); } });
    if (cfg.title === 'Spirit House') tabs = tabs.map(function (tab) {
      if (tab.label !== 'Paths') return tab;
      return Object.assign({}, tab, { rows: function () { return pathRows(self).concat(tab.rows()); } });
    });
    return menu.call(this, tabs === cfg.tabs ? cfg : Object.assign({}, cfg, { tabs: tabs }));
  };
  U.wildJournal = function () {
    var w = X.progress(this.S);
    var rows = [{ icon: 'i_kompas', label: 'Farthest from the landing', right: w.farthest + ' m',
      sub: w.trips + ' ' + (w.trips === 1 ? 'trip' : 'trips') + ' made. Each trip brings a different shore.' }];
    Object.keys(w.places).forEach(function (k) {
      if (X.finds[k]) rows.push({ icon: X.finds[k].art, label: X.finds[k].name, right: String(w.places[k]), sub: 'Places discovered' });
    });
    Object.keys(w.spirits).forEach(function (sp) { rows.push({ icon: 'wild_nest', label: sp, sub: 'A wild spirit you met after dark.' }); });
    Object.keys(w.bosses).forEach(function (k) {
      var b = w.bosses[k], d = LC.ENEMIES[k];
      rows.push({ icon: (d.texture || k) + '_0', label: d.name, right: '×' + b.count, sub: 'Farthest defeat at ' + b.farthest + ' m.' });
    });
    rows.push({ icon: 'i_serpihan_bayang', label: 'Bayang Cermin', right: '×' + w.shadows.defeated,
      sub: 'Most faced at once: ' + w.shadows.most });
    Object.keys(w.best).sort(function (a, b) { return a === 'top' ? -1 : b === 'top' ? 1 : 0; }).forEach(function (k) {
      var record = w.best[k], it = LC.ITEMS[record.id];
      if (k === 'top' && w.best[record.id]) return;
      rows.push({ icon: it.icon, label: it.name, right: X.tiers[record.tier], sub: 'Found ' + record.dist + ' m from the landing.' });
    });
    return rows;
  };
  var goal = U.goalText;
  U.goalText = function () {
    if (!this.world.wildScene || this.world.leaving || !this.S.wild) return goal.apply(this, arguments);
    var w = this.S.wild, p = LC.wildCoordinates(this.world);
    var ground = this.world.area === X.CAVE ? 'Gua Tanah Luas' : 'Tanah Luas';
    var count = Object.keys(w.found).length, t = ground + ' · ' + count + (count === 1 ? ' place found.' : ' places found.');
    if (!hasCompass()) return t + ' Find a trader for a spare Kompas.';
    if (w.bossTarget && this.world.area === X.ID) {
      var b = w.bossTarget, dx = b.x - p.x, dy = b.y - p.y, name = LC.ENEMIES[b.kind].name;
      var away = Math.round(Math.hypot(dx, dy));
      return 'Tracking ' + name + (away > 2 ? ' · ' + away + ' m ' + direction(dx, dy) + '.' : b.cave ? ' · Enter the cave.' : ' · You are in its territory.');
    }
    var d = Math.round(Math.hypot(p.x, p.y));
    var dir = direction(-p.x, -p.y);
    return t + (d < 26 && this.world.area === X.ID ? ' Open MAP for nearby encounters.' : ' Landing ' + d + ' m ' + dir + '.');
  };
  var update = U.update;
  U.update = function () {
    update.apply(this, arguments);
    if (!this.ready || !this.world) return;
    var W = this.world, show = !!W.wildScene && !W.leaving && !W.sleeping && !this.modal;
    if (!show && !this.wildHUD) return;
    if (!this.wildHUD) {
      var disc = this.add.image(0, 0, this.circTex('disc', 16)).setTint(0x241b18).setDepth(57);
      var ring = this.add.image(0, 0, this.circTex('ring', 16, 2)).setTint(0xdfbe78).setDepth(58);
      var arrow = this.add.image(0, 0, 'wild_needle').setDepth(59).setScale(1.5);
      this.wildHUD = { disc: disc, ring: ring, arrow: arrow, name: this.txt(0, 0, '', 15, '#fff0c9', { ox: 0.5, stroke: 3 }).setDepth(57),
        bars: this.add.graphics().setDepth(57), boss: this.txt(0, 0, '', 17, '#fff0c9', { ox: 0.5, stroke: 3 }).setDepth(58),
        danger: this.txt(0, 0, '', 15, '#fff0c9', { ox: 0.5, stroke: 3 }).setDepth(58) };
    }
    var h = this.wildHUD, compass = show && hasCompass();
    [h.disc, h.ring, h.arrow, h.name].forEach(function (o) { o.setVisible(compass); });
    h.bars.clear(); h.boss.setVisible(false); h.danger.setVisible(show && W.wildScene.band > 0);
    if (!show) return;
    var px = 480 + this.anchorOff('tc').x, py = 65 + this.anchorOff('tc').y;
    var p = LC.wildCoordinates(W), dist = Math.round(Math.hypot(p.x, p.y));
    if (compass) {
      h.disc.setPosition(px, py); h.ring.setPosition(px, py);
      h.arrow.setPosition(px, py).setRotation(dist ? Math.atan2(-p.y, -p.x) + Math.PI / 2 : 0);
      h.name.setPosition(px, py + 19).setText('Landing ' + dist + ' m');
    }
    var band = W.wildScene.band;
    if (band) {
      h.danger.setPosition(px, py + (compass ? 40 : 0)).setText(['', 'Wild', 'Dangerous', 'Deep wild', 'The edge'][band]);
      h.danger.setColor('#' + DANGER[band].toString(16));
    }
    var boss = W.enemies.find(function (e) {
      return e.wild && e.wild.boss && !e.dead && !e.away &&
        Math.hypot(e.spr.x - W.player.x, e.spr.y - W.player.y) <= e.def.sight + 10;
    });
    if (!boss) return;
    var y = py + (band ? 67 : 49);
    h.bars.fillStyle(0x241b18, 0.88).fillRoundedRect(px - 106, y - 7, 212, 39, 6);
    this.bar(h.bars, px - 96, y + 17, 192, 7, Math.max(0, boss.hp / boss.maxHp), 0xe98390);
    h.boss.setPosition(px, y - 4).setText(boss.def.name).setVisible(true);
  };
  var map = U.openMap;
  U.openMap = function (area) {
    if (area || !this.world.wildScene) return map.apply(this, arguments);
    this.openWildMap();
  };
  U.openWildMap = function () {
    this.closeModal();
    var self = this, S = this.S, W = this.world, w = S.wild, p = LC.wildCoordinates(W);
    W.wildRevealView();
    var compass = hasCompass(), modal, box = this.modalC(103, 0x000000, 0.45), map = this.add.graphics(), Z = 64;
    var left = 144, right = 600, top = 142, bottom = 515, mx = (left + right) / 2, my = (top + bottom) / 2, drag = null;
    var center = { x: p.x / X.N, y: p.y / X.N };
    var back = this.add.graphics();
    back.fillStyle(0x241e20, 1).fillRoundedRect(118, 70, 724, 505, 12);
    this.panel(back, 118, 70, 724, 505);
    var title = this.txt(480, 94, 'Tanah Luas', 25, '#ffe0a1', { ox: 0.5 });
    var hint = this.txt(480, 535, (W.wildScene.mapShifted ? 'The land has moved. ' : '') + 'Drag to pan. Purple is you. Gold marks the landing.', 15, '#efddbe', { ox: 0.5 });
    if (!compass) hint.setText('Drag or use arrows to pan. A Kompas reveals camp and landing.');
    var zone = this.add.zone(mx, my, right - left, bottom - top).setInteractive();
    zone.on('pointerdown', function (pointer) { drag = { id: pointer.id, x: pointer.x, y: pointer.y, cx: center.x, cy: center.y }; });
    box.add([back, map, title, hint, zone]);
    var landmarks = Object.keys(X.encounters).map(function (id) {
      var d = X.encounters[id];
      return { name: X.finds[id].name, color: d.color, time: d.time, x: d.cx * X.N + d.x, y: d.cy * X.N + d.y };
    });
    var bosses = X.bossMarkers(S, p).map(function (d) {
      return Object.assign(d, { name: LC.ENEMIES[d.kind].name, color: 0xef837c, time: d.cave ? 'In a cave' : d.night ? 'After 7 PM' : '' });
    });
    var markers = landmarks.concat(bosses), selected, tab = 0, page = 0, perPage = 5;
    var sidebar = this.add.container(0, 0);
    box.add(sidebar);
    var tabs = ['Landmarks', 'Wild Bosses'].map(function (label, i) {
      return button(box, 611 + i * 107, 143, 103, label, function () { showTab(i); });
    });
    var trackBar = this.add.container(0, 0);
    box.add(trackBar);
    var trackLabel = button(trackBar, 144, 526, 139, 'Track boss', toggleTrack);
    var mapHint = hint.text;
    drawSidebar();
    this.closeX(box, 842, 70, finish);
    W.wildScene.mapShifted = false;
    function button(parent, x, y, width, label, press) {
      var t = self.txt(x + width / 2, y + 7, label, 14, '#efddbe', { ox: 0.5 });
      var b = self.add.graphics().fillStyle(0x312a2f, 1).fillRoundedRect(x, y, width, 30, 5);
      var hit = self.add.zone(x + width / 2, y + 15, width, 30).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', press);
      parent.add([b, t, hit]);
      return t;
    }
    function drawSidebar() {
      sidebar.removeAll(true);
      tabs.forEach(function (t, i) { t.setColor(tab === i ? '#ffe0a1' : '#c9b9b4'); });
      trackBar.setVisible(!!(tab && selected));
      trackLabel.setText(sameBoss(selected, w.bossTarget) ? 'Stop tracking' : 'Track boss');
      hint.setX(tab && selected ? 556 : 480).setText(tab ? 'Tracking keeps the boss location fixed as you travel.' : mapHint);
      var list = tab ? bosses : landmarks;
      list.slice(page * perPage, (page + 1) * perPage).forEach(function (d, i) {
        var y = 185 + i * 57, dx = d.x - p.x, dy = d.y - p.y, distance = Math.round(Math.hypot(dx, dy));
        var row = self.add.graphics();
        row.fillStyle(d === selected ? 0x56413a : 0x312a2f, 1).fillRoundedRect(611, y, 210, 51, 5);
        row.fillStyle(sameBoss(d, w.bossTarget) ? 0xffd166 : d.color, 1).fillCircle(623, y + 13, 4);
        var label = self.txt(634, y + 5, d.name, 14, '#fff2d0');
        var sub = self.txt(634, y + 22, distance ? distance + ' m ' + direction(dx, dy) : 'You are here', 13, '#c9b9b4');
        sidebar.add([row, label, sub]);
        if (d.time) sidebar.add(self.txt(634, y + 36, d.time, 12, '#efc290'));
        var hit = self.add.zone(716, y + 25, 210, 51).setInteractive({ useHandCursor: true });
        hit.on('pointerdown', function () { focus(d); drawSidebar(); render(); });
        sidebar.add(hit);
      });
      if (!list.length) sidebar.add(self.txt(620, 194, 'No bosses in range.', 14, '#c9b9b4'));
      var pages = Math.ceil(list.length / perPage);
      if (pages > 1) {
        if (page > 0) button(sidebar, 611, 482, 61, 'Prev', function () { turnPage(-1); });
        sidebar.add(self.txt(716, 490, (page + 1) + ' / ' + pages, 14, '#efddbe', { ox: 0.5 }));
        if (page + 1 < pages) button(sidebar, 760, 482, 61, 'Next', function () { turnPage(1); });
      }
    }
    function focus(d) {
      selected = d;
      if (d) { center.x = (d.x + 0.5) / X.N; center.y = (d.y + 0.5) / X.N; }
      else { center.x = p.x / X.N; center.y = p.y / X.N; }
    }
    function showTab(i) {
      if (tab === i) return;
      tab = i; page = 0;
      var active = tab ? bosses.findIndex(function (b) { return sameBoss(b, w.bossTarget); }) : -1;
      if (active >= 0) page = Math.floor(active / perPage);
      focus(tab ? bosses[Math.max(0, active)] : null);
      drawSidebar(); render();
    }
    function toggleTrack() {
      if (!tab || !selected) return;
      if (sameBoss(selected, w.bossTarget)) w.bossTarget = null;
      else {
        var d = selected;
        w.bossTarget = { kind: d.kind, x: d.x, y: d.y, epoch: d.epoch, cave: d.cave, night: d.night, defeatKey: d.defeatKey };
      }
      LC.State.save(); drawSidebar(); render();
    }
    function turnPage(amount) {
      var next = page + amount;
      if (!tab || next < 0 || next * perPage >= bosses.length) return;
      page = next;
      focus(bosses[page * perPage]); drawSidebar(); render();
    }
    function spot(x, y) { return { x: mx + (x - center.x) * Z, y: my + (y - center.y) * Z }; }
    function dot(p, color, r, outline) {
      var margin = r + 2;
      if (p.x >= left + margin && p.x <= right - margin && p.y >= top + margin && p.y <= bottom - margin) {
        map.fillStyle(0x241b18, 1).fillCircle(p.x, p.y, r + 2);
        map.fillStyle(color, 1).fillCircle(p.x, p.y, r);
        if (outline) map.lineStyle(2, outline, 1).strokeCircle(p.x, p.y, r + 2);
        return true;
      }
      return false;
    }
    function drawChunk(id, m) {
      var c = id.split(',').map(Number), q = spot(c[0], c[1]);
      if (q.x >= right || q.y >= bottom || q.x + Z <= left || q.y + Z <= top) return;
      var chunk = X.chunk(w.trip, c[0], c[1], m.epoch, w.ver || 1), unit = Z / (X.N / 2), biome = BIOME_COLOR[chunk.biome];
      for (var y = 1; y < X.N; y += 2) {
        var y0 = Math.max(top, Math.round(q.y + (y - 1) / 2 * unit)), y1 = Math.min(bottom, Math.round(q.y + (y + 1) / 2 * unit));
        if (y0 >= y1) continue;
        var row = chunk.grid[y];
        for (var x = 1; x < X.N;) {
          var color = MAP_TILE[row[x]] || biome, from = x;
          do { x += 2; } while (x < X.N && (MAP_TILE[row[x]] || biome) === color);
          var x0 = Math.max(left, Math.round(q.x + (from - 1) / 2 * unit)), x1 = Math.min(right, Math.round(q.x + (x - 1) / 2 * unit));
          if (x0 < x1) map.fillStyle(color, 1).fillRect(x0, y0, x1 - x0, y1 - y0);
        }
      }
      chunk.props.forEach(function (d) {
        if (d.site && w.found[id + ',' + m.epoch + ':' + d.key]) {
          dot(spot(c[0] + (d.x + 0.5) / X.N, c[1] + (d.y + 0.5) / X.N), 0xf6efe1, 4);
        }
      });
    }
    function render() {
      map.clear().fillStyle(0x171820, 1).fillRect(left, top, right - left, bottom - top);
      Object.keys(w.map).forEach(function (id) { drawChunk(id, w.map[id]); });
      if (selected && selected.kind) {
        var cx = X.chunkAt(selected.x), cy = X.chunkAt(selected.y), now = X.epoch(S) + w.offset;
        for (var yy = cy - 1; yy <= cy + 1; yy++) for (var xx = cx - 1; xx <= cx + 1; xx++) {
          var id = X.key(xx, yy), e = xx === cx && yy === cy ? selected.epoch : X.chunkEpoch(w, xx, yy, now);
          if (!w.map[id] || w.map[id].epoch !== e) drawChunk(id, { epoch: e });
        }
      }
      var half = 0.5 / X.N, at = spot(p.x / X.N + half, p.y / X.N + half), rim;
      markers.forEach(function (d) {
        dot(spot(d.x / X.N + half, d.y / X.N + half), sameBoss(d, w.bossTarget) ? 0xffd166 : d.color, 6, d === selected ? 0xfff2d0 : 0);
      });
      if (compass) {
        var landing = spot(half, half);
        if (Math.hypot(at.x - landing.x, at.y - landing.y) <= 11) rim = 0xffd166;
        else if (!dot(landing, 0xffd166, 7) && at.x > left && at.x < right && at.y > top && at.y < bottom) {
          var a = Math.atan2(landing.y - at.y, landing.x - at.x);
          var length = Math.max(0, Math.min((Math.cos(a) > 0 ? right - at.x : at.x - left) / Math.max(0.001, Math.abs(Math.cos(a))),
            (Math.sin(a) > 0 ? bottom - at.y : at.y - top) / Math.max(0.001, Math.abs(Math.sin(a)))) - 8);
          var x = at.x + Math.cos(a) * length, y = at.y + Math.sin(a) * length;
          map.lineStyle(2, 0xffd166, 0.8).lineBetween(at.x, at.y, x, y);
          dot({ x: x, y: y }, 0xffd166, 4);
        }
        if (w.tent) dot(spot(w.tent.x / X.N + half, w.tent.y / X.N + half), 0xf2a96c, 6);
      }
      dot(at, 0xcdb8ff, 6, rim);
    }
    function move(pointer) {
      if (!drag || drag.id !== pointer.id || !pointer.isDown) return;
      center.x = drag.cx - (pointer.x - drag.x) / Z;
      center.y = drag.cy - (pointer.y - drag.y) / Z;
      render();
    }
    function stop(pointer) { if (drag && drag.id === pointer.id) drag = null; }
    function finish() {
      self.input.off('pointermove', move); self.input.off('pointerup', stop); self.input.off('pointerupoutside', stop);
      box.destroy();
      if (self.modal === modal) self.modal = null;
    }
    function pan(x, y) { center.x += x; center.y += y; render(); }
    self.input.on('pointermove', move); self.input.on('pointerup', stop); self.input.on('pointerupoutside', stop);
    modal = this.modal = { type: 'wildMap', close: finish, wheel: function (dy) { pan(0, Math.sign(dy)); },
      key: function (code) {
        if (/^(Escape|KeyM|Tab)$/.test(code)) finish();
        if (code === 'ArrowLeft') pan(-1, 0);
        if (code === 'ArrowRight') pan(1, 0);
        if (code === 'ArrowUp') pan(0, -1);
        if (code === 'ArrowDown') pan(0, 1);
        if (code === 'PageUp') turnPage(-1);
        if (code === 'PageDown') turnPage(1);
      } };
    render();
  };

  // Mak Ani keeps her regular farm shop and sells the compass at a small stand on market road.
  LC.AREAS.kampung.objects.push({ id: 'k_kompas_stall', type: 'wild_compass_stall', x: 31, y: 12, tex: 'gema_merchant',
    when: LC.wildUnlocked });
  var object = LC.WorldScene.prototype.objectAction;
  LC.WorldScene.prototype.objectAction = function (o) {
    if (o.type !== 'wild_compass_stall') return object.apply(this, arguments);
    var self = this;
    return { label: 'Buy a Kompas from Mak Ani', fn: function () { self.ui.openWildTrader(true); } };
  };
  var isOpen = LC.State.isOpen;
  LC.State.isOpen = function (id) { return X.active(id) ? LC.wildUnlocked() : isOpen.apply(this, arguments); };

  // Original, small pixel sprites to match the scale and palette of the base game.
  var atlas = LC.Art.extraTiles, first = LC.Art.TI.SHORE1 + 1 + atlas.length;
  LC.Art.TI.WILD_MUD = first;
  LC.Art.TI.WILD_SAND_PATH = first + 2;
  [0, 1].forEach(function (variant) {
    atlas.push({ fn: function (p) {
      p.rect(0, 0, 16, 16, '#717648');
      p.speck(0, 0, 16, 16, '#5d6240', 18);
      p.ell(variant ? 5 : 10, variant ? 7 : 11, 4, 2, '#657353');
      p.speck(0, 0, 16, 16, '#82905b', 14);
    } });
  });
  atlas.push({ fn: function (p) {
    p.rect(0, 0, 16, 16, '#e6a974');
    p.speck(0, 0, 16, 16, '#d89561', 16);
    p.speck(0, 0, 16, 16, '#efbc86', 13);
  } });
  var gen = LC.Art.generate;
  LC.Art.generate = function (scene) {
    gen.apply(this, arguments);
    var make = LC.Art.make;
    function art(k, w, h, draw) {
      if (scene.textures.exists(k)) scene.textures.remove(k);
      make(scene, k, w, h, draw);
    }
    var looks = {
      dara: { skin: '#ba8259', shirt: '#527455', shirt2: '#385d49', bottom: '#4e3d38', bottom2: '#3a2b26', hair: '#342823', hat: 'terendak' },
      jali: { skin: '#9f6845', shirt: '#577d8b', shirt2: '#365b73', bottom: '#4b4239', hair: '#5b5248', beard: '#514a47', hat: 'headband' },
      salmah: { skin: '#c3875b', shirt: '#aa6847', shirt2: '#825147', bottom: '#433c55', hair: '#3c2a25', hat: 'tudung', hatColor: '#b082ad' }
    };
    Object.keys(looks).forEach(function (id) {
      var key = 'wild_hunter_' + id;
      [0, 1].forEach(function (frame) {
        art(key + '_' + frame, 16, 20, function (p) { LC.Art.drawVillager(p, looks[id], frame === 1); });
      });
      if (!scene.anims.exists(key + '_idle')) scene.anims.create({ key: key + '_idle',
        frames: [{ key: key + '_0', duration: 2500 }, { key: key + '_1', duration: 110 }], repeat: -1 });
    });
    art('wild_reeds', 16, 16, function (p) {
      p.ell(8, 13, 7, 2, '#52654b');
      for (var i = 0; i < 5; i++) {
        p.line(7 + i % 3, 13, 2 + i * 3, 4 - i % 2 * 2, i % 2 ? '#6b8d4c' : '#8e9e59');
        if (i % 2) p.rect(1 + i * 3, 2, 2, 3, '#866046');
      }
    });
    art('wild_bakau', 39, 43, function (p) {
      p.ell(19, 39, 15, 3, '#4a6350');
      [[8, 40], [13, 38], [24, 37], [31, 40]].forEach(function (q) { p.line(19, 26, q[0], q[1], '#70543d', 2); });
      p.rect(17, 20, 5, 16, '#866547');
      [[11, 18, 10], [26, 17, 10], [19, 10, 10]].forEach(function (q) {
        p.disc(q[0], q[1], q[2], '#4b6f4c'); p.ell(q[0] - 2, q[1] - 2, q[2] - 2, q[2] - 4, '#608b53');
      });
      p.speck(7, 5, 24, 16, '#82a366', 16);
    });
    art('wild_cactus', 18, 26, function (p) {
      p.ell(9, 23, 7, 2, '#986944');
      p.rect(7, 5, 5, 18, '#4c754c'); p.rect(8, 6, 2, 16, '#7a9357');
      p.rect(3, 11, 2, 8, '#567851'); p.rect(4, 17, 5, 2, '#567851');
      p.rect(12, 15, 4, 2, '#567851'); p.rect(14, 10, 2, 6, '#6c8955');
      p.disc(9, 5, 2, '#de8b75');
    });
    make(scene, 'wild_trailpost', 17, 21, function (p) {
      p.rect(7, 3, 3, 17, '#815636'); p.rect(8, 3, 1, 17, '#bc8d5e');
      p.poly([[2, 4], [12, 4], [16, 7], [12, 10], [2, 10]], '#bd8750');
      p.line(3, 5, 12, 5, '#f4ce86'); p.line(5, 8, 11, 8, '#725138');
    }, '#302629');
    make(scene, 'wild_tomb', 21, 17, function (p) {
      p.ell(10, 14, 9, 2, '#514a3a'); p.ell(7, 8, 4, 6, '#777679');
      p.line(7, 3, 8, 8, '#b4acb0'); p.rect(4, 9, 5, 4, '#676062');
      p.ell(15, 11, 3, 3, '#938482'); p.line(8, 5, 5, 9, '#51474e');
      p.line(4, 13, 7, 12, '#7c8961'); p.px(14, 14, '#c99cbe');
    }, '#382e37');
    make(scene, 'wild_fossil', 32, 16, function (p) {
      p.ell(16, 12, 14, 3, '#75644e');
      p.line(3, 10, 21, 11, '#c7a981', 3);
      for (var i = 0; i < 5; i++) p.line(5 + i * 3, 7 + i % 2, 8 + i * 3, 12, '#e7c8a3', 2);
      p.ell(25, 7, 5, 4, '#dcc09c'); p.rect(26, 9, 4, 2, '#bc956f'); p.rect(24, 6, 2, 2, '#584a40');
    }, '#524139');
    make(scene, 'wild_watch', 29, 29, function (p) {
      p.poly([[3, 24], [9, 9], [13, 4], [21, 6], [26, 25], [19, 28], [6, 27]], '#6d6c65');
      p.poly([[7, 21], [12, 7], [19, 7], [22, 24], [13, 26]], '#918b79');
      p.line(11, 15, 19, 15, '#5c514e', 2); p.px(13, 14, '#d4be86'); p.px(17, 14, '#d4be86');
      p.speck(8, 21, 13, 5, '#687957', 14);
    }, '#353237');
    var ink = '#30282d';
    [0, 1, 2].forEach(function (frame) {
      var step = [0, 2, -2][frame];
      make(scene, 'wild_raptor_' + frame, 34, 28, function (p) {
        p.line(15, 17, 8, 14 - step, '#4c634a', 4); p.line(8, 14 - step, 2, 17 - step, '#587754', 2);
        p.line(17, 19, 15 - step, 24, '#4d6055', 3); p.line(15 - step, 24, 19 - step, 25, '#716d5d', 2);
        p.ell(16, 16, 8, 5, '#628653');
        p.poly([[19, 17], [19, 11], [23, 5], [28, 5], [32, 9], [31, 14], [25, 14], [23, 19]], '#7b995a');
        p.poly([[17, 15], [20, 5], [23, 2], [26, 4], [22, 8], [21, 13]], '#a65951');
        p.line(20, 20, 20 + step, 24, '#668357', 3); p.line(20 + step, 24, 24 + step, 25, '#b08a65', 2);
        p.line(22, 16, 27, 19, '#58764f', 2); p.line(28, 12, 31, 11, ink); p.px(27, 8, '#ffcf80'); p.px(28, 8, ink);
        p.line(14, 13, 17, 15, '#395d50', 2); p.line(18, 12, 20, 14, '#395d50');
      }, ink);
      make(scene, 'wild_horn_' + frame, 60, 37, function (p) {
        p.poly([[2, 26], [14, 19], [18, 21], [12, 26], [5, 28]], '#6d5862');
        p.line(19, 26, 17 - step, 32, '#574752', 5); p.line(35, 26, 35 + step, 33, '#574752', 5);
        p.ell(25, 22, 17, 9, '#81616b'); p.ell(24, 19, 13, 5, '#a57778');
        p.poly([[30, 19], [29, 12], [32, 6], [36, 7], [40, 4], [44, 9], [48, 12], [47, 23], [37, 27]], '#865362');
        p.poly([[32, 18], [33, 10], [40, 8], [45, 14], [43, 22], [37, 24]], '#b77571');
        p.ell(46, 23, 10, 6, '#927179'); p.ell(49, 24, 6, 3, '#b3948e');
        p.poly([[42, 21], [45, 15], [54, 12], [49, 20]], '#f3d39f');
        p.poly([[49, 22], [53, 16], [57, 16], [55, 23]], '#ffe2b4');
        p.px(46, 22, '#ffcf80'); p.px(47, 22, ink); p.line(52, 25, 55, 25, ink);
        p.line(22, 26, 22 + step, 33, '#8d6a71', 5); p.line(36, 27, 36 - step, 33, '#8d6a71', 5);
        p.line(20 + step, 34, 25 + step, 34, '#bea296', 2); p.line(34 - step, 34, 39 - step, 34, '#bea296', 2);
      }, ink);
    });
    ['wild_raptor', 'wild_horn'].forEach(function (k) {
      if (!scene.anims.exists(k + '_walk')) scene.anims.create({ key: k + '_walk',
        frames: [0, 1, 0, 2].map(function (frame) { return { key: k + '_' + frame }; }), frameRate: 7, repeat: -1 });
    });
    art('i_kompas', 16, 16, function (p) {
      p.disc(8, 8, 7, '#433047'); p.disc(8, 8, 6, '#e1b566'); p.disc(8, 8, 4.7, '#293f46');
      p.line(6, 11, 10, 5, '#fff2bd'); p.px(9, 6, '#e76a69'); p.px(8, 8, '#fff7da');
    });
    art('wild_needle', 15, 19, function (p) {
      for (var y = 0; y < 8; y++) { var w = Math.floor(y / 1.8); p.rect(7 - w, 1 + y, w * 2 + 1, 1, '#ffe29c'); }
      for (var z = 0; z < 8; z++) { var d = 4 - Math.floor(z / 1.8); p.rect(7 - d, 10 + z, d * 2 + 1, 1, '#98676c'); }
      p.disc(7, 9, 2, '#fff2cb');
    });
    var gems = {
      akar_tualang_purba: ['#84472d', '#deb177'], sisik_naga: ['#37757f', '#93edd3'], batu_bulan: ['#635983', '#dad2fa'],
      mutiara_hitam: ['#2f2749', '#aa92da'], cermin_purba: ['#65526d', '#ffd9e8'], benih_bintang: ['#806231', '#ffe26b'],
      seed_bunga_pelita: ['#70547e', '#e3a5f6'], buah_bintang: ['#b08034', '#ffdc87']
    };
    Object.keys(gems).forEach(function (id) {
      art('i_' + id, 16, 16, function (p) {
        var a = gems[id];
        p.ell(8, 9, 5.1, 5.5, '#34262b'); p.ell(8, 8, 4, 4.8, a[0]);
        p.line(5, 7, 8, 4, a[1]); p.px(9, 5, '#fff5c9'); p.line(8, 11, 11, 8, a[1]);
      });
    });
    art('i_pelita_hutan', 16, 16, function (p) {
      p.rect(6, 2, 4, 2, '#956e40'); p.rect(4, 5, 8, 9, '#695139');
      p.rect(6, 6, 4, 6, '#ffdb89'); p.px(8, 9, '#fff3d1');
    });
    function flower(p) {
      p.line(8, 14, 8, 4, '#4a8a48'); p.line(7, 11, 4, 8, '#72a651'); p.line(8, 10, 11, 7, '#72a651');
      p.disc(8, 5, 4, '#9c64ad'); p.disc(8, 5, 2, '#ffe49b'); p.px(8, 4, '#fff9d1');
    }
    art('i_bunga_pelita', 16, 16, flower);
    [2, 3].forEach(function (i) {
      art('crop_bunga_pelita_' + i, 16, 16, flower);
      art('crop_pokok_bintang_' + i, 16, 16, function (p) {
        p.rect(7, 8, 2, 7, '#88603d'); p.ell(8, 7, 6, 5, '#3b6050'); p.ell(7, 5, 4, 3, '#629060');
        if (i === 3) [[4, 6], [9, 5], [11, 9]].forEach(function (q) { p.disc(q[0], q[1], 1.7, '#ffdf83'); });
      });
    });
    art('wild_spark', 16, 16, function (p) {
      p.ell(8, 13, 6, 2, '#855e44'); p.line(8, 3, 8, 12, '#ffe5a1'); p.line(4, 8, 12, 8, '#ffe5a1'); p.px(8, 8, '#fff7dc');
    });
    art('wild_nest', 23, 22, function (p) {
      p.ell(11, 17, 10, 5, '#3d5444'); p.ell(11, 16, 8, 4, '#705b44');
      [[8, 13], [13, 12], [16, 15]].forEach(function (q) { p.ell(q[0], q[1], 2, 4, '#a985c7'); p.px(q[0], q[1] - 2, '#f4dba7'); });
    });
    art('wild_camp', 23, 18, function (p) {
      p.ell(11, 14, 10, 3, '#4c4843'); p.ell(11, 13, 8, 2, '#856f5d');
      p.ell(11, 10, 4, 5, '#d77749'); p.ell(11, 11, 2, 3, '#ffe18f'); p.px(11, 3, '#faba6b');
    });
    art('wild_wreck', 28, 19, function (p) {
      p.ell(14, 15, 12, 3, '#665143'); p.line(3, 11, 9, 15, '#966741'); p.line(10, 14, 24, 9, '#b5814f');
      p.rect(12, 3, 2, 10, '#77513d'); p.rect(14, 4, 7, 4, '#a9aa8e'); p.px(6, 15, '#dac08c');
    });
    art('wild_falls', 25, 26, function (p) {
      p.ell(12, 21, 11, 5, '#53767d'); p.ell(12, 20, 9, 3, '#6aa5ac');
      p.rect(6, 3, 13, 15, '#5d605f'); p.rect(9, 5, 6, 14, '#92c5c6');
      p.line(10, 7, 10, 18, '#d6e7d3'); p.line(14, 12, 14, 20, '#b1dddd');
    });
    art('wild_candi', 30, 33, function (p) {
      for (var i = 0; i < 5; i++) { var w = 8 + i * 4; p.rect(15 - Math.floor(w / 2), 5 + i * 5, w, 5, i % 2 ? '#6c5854' : '#8e7b67'); }
      p.rect(4, 29, 22, 3, '#69554c'); p.rect(12, 23, 6, 8, '#352e36');
      p.px(7, 27, '#f2c680'); p.px(22, 27, '#f2c680');
    });
  };
  var news = LC.NEWS, id = 'v3.39-tanah-luas', seen = null;
  try { seen = localStorage.getItem('littleCreature.newsSeen'); } catch (err) { /* storage blocked */ }
  LC.NEWS = { id: id, lines: [
    { text: 'Tanah Luas opens after the Season 1 epilogue. Buy a Kompas from Mak Ani and sail with Juragan Wira to a land that changes between visits.' },
    { text: 'Pitch your khemah, follow the needle home, and venture farther for rarer finds. Look out for wild bosses and Bayang Cermin.' }
  ].concat(seen === id || seen === news.id ? [] : news.lines) };
})(window.LC);
