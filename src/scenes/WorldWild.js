/* Tanah Luas uses ordinary World collisions and combat inside a moving tile window. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var X = LC.Wild, W = LC.WorldScene.prototype, T = 16, N = X.N;
  var COMPASS = 'Without it you will not find your way home.';
  var choir;
  var WATERS = { o: ['SEA0', 3], h: ['SHAL0', 2], w: ['RIV0', 3], q: ['POND0', 2], r: ['PADDY0', 2] };
  var HINTS = ['The camp lantern is still close.', 'The land feels older here.',
    'Your reflection in the water does not move when you do.', 'Several reflections follow in your footsteps.', 'The oldest part of the wild lies ahead.'];
  function waterIndex(def, x, y, frame) {
    var phase = (x + y + frame) % def[1];
    return LC.Art.TI[def[0]] + (phase < 0 ? phase + def[1] : phase);
  }
  var fish = {
    sea: [['ikan_kembung'], ['sotong'], ['ikan_kerapu'], ['mutiara', 'ikan_kerapu'], ['mutiara_hitam']],
    river: [['ikan_keli', 'ikan_tilapia'], ['udang'], ['ikan_kelah'], ['ikan_emas', 'ikan_kelah'], ['benih_bintang']],
    lake: [['ikan_puyu'], ['ikan_haruan', 'ikan_sebarau'], ['ikan_emas'], ['ikan_emas', 'batu_bulan'], ['mutiara_hitam']],
    cave: [['ikan_buta'], ['ikan_keli'], ['ikan_buta'], ['batu_bulan'], ['mutiara_hitam']]
  };
  var ground = W.buildGround;
  W.buildGround = function () {
    if (this.area !== X.ID) return ground.apply(this, arguments);
    var indexes = this.wildGroundIndexes();
    var map = this.make.tilemap({ data: indexes, tileWidth: T, tileHeight: T });
    this.ground = map.createLayer(0, map.addTilesetImage('tiles'), 0, 0).setDepth(-10);
    this.animTiles = [];
  };
  W.wildGroundIndexes = function (tiles) {
    var TI = LC.Art.TI, grid = this.grid, cw = this.S.wild.origin, indexes = [];
    var ox = cw.cx * N, oy = cw.cy * N, frame = tiles ? this.waterFrame : 0;
    var chunks = this.areaLayout.chunks, cols = X.WIDTH, art = [];
    for (var j = 0; j < cols; j++) for (var i = 0; i < cols; i++) art.push(chunks.get(X.key(cw.cx + i, cw.cy + j)).art);
    for (var y = 0; y < this.H; y++) {
      var row = tiles ? tiles[y] : new Array(this.W), solidity = this.solid[y], band = (y >> 5) * cols;
      for (var x = 0; x < this.W; x++) {
        var ch = grid[y][x], idx, water = WATERS[ch], r = art[band + (x >> 5)][y & 31][x & 31];
        switch (ch) {
          case 'p': idx = LC.Art.sunnysidePathIndex(grid, x, y, r < 3 / 11); break;
          case 'j': idx = TI.JETTY; break;
          case 's': idx = TI.SAND; break;
          case 'b': idx = TI.BUND; break;
          case 't': idx = r < 0.65 ? TI.WILD_MUD : TI.WILD_MUD + 1; break;
          case 'z': idx = TI.WILD_SAND_PATH; break;
          case 'd': idx = r < 0.7 ? TI.DUNE0 : TI.DUNE1; break;
          case 'm': idx = r < 0.8 ? TI.ROCK0 : TI.ROCK1; break;
          case 'M': idx = TI.CLIFF; break;
          case 'J': idx = r < 0.5 ? TI.JUN0 : TI.JUN1; break;
          case 'g': idx = r < 0.75 ? TI.FG0 : TI.FG1; break;
          default: idx = water ? waterIndex(water, ox + x, oy + y, frame) : r < 0.68 ? TI.G0 : r < 0.85 ? TI.G1 : r < 0.95 ? TI.G2 : TI.G3;
        }
        if (tiles) row[x].index = idx; else row[x] = idx;
        solidity[x] = !!LC.SOLID_TILES[ch];
      }
      if (!tiles) indexes.push(row);
    }
    return indexes;
  };
  var water = W.animateWater;
  W.animateWater = function () {
    if (this.area !== X.ID) return water.apply(this, arguments);
    var view = this.cameras.main.worldView, frame = ++this.waterFrame, ox = this.S.wild.origin.cx * N, oy = this.S.wild.origin.cy * N;
    var tiles = this.ground.layer.data;
    for (var y = Math.max(0, Math.floor(view.y / T) - 2); y < Math.min(this.H, Math.ceil(view.bottom / T) + 2); y++) {
      for (var x = Math.max(0, Math.floor(view.x / T) - 2); x < Math.min(this.W, Math.ceil(view.right / T) + 2); x++) {
        var def = WATERS[this.grid[y][x]];
        if (def) tiles[y][x].index = waterIndex(def, ox + x, oy + y, frame);
      }
    }
  };

  function pixel(w, pos) {
    return { x: (pos.x - w.origin.cx * N + 0.5) * T, y: (pos.y - w.origin.cy * N + 0.8) * T };
  }
  function longitude(world) {
    var w = world.S.wild, p = world.player;
    return world.area === X.CAVE ? (w.cave || w.pos) : { x: p.x / T - 0.5 + w.origin.cx * N, y: p.y / T - 0.8 + w.origin.cy * N };
  }
  function syncPosition(world) {
    var S = world.S, w = S.wild;
    if (world.area === X.CAVE) { w.cave.pos = { x: world.player.x, y: world.player.y }; return; }
    w.pos = longitude(world);
    w.riding = S.riding;
    w.dir = world.dir;
    w.farthest = Math.max(w.farthest, Math.floor(Math.hypot(w.pos.x, w.pos.y)));
  }
  function epochKey(c) { return X.key(c.cx, c.cy) + ',' + c.epoch; }
  function taken(w, c) { return w.taken[epochKey(c)] || {}; }
  function markTaken(w, c, key) { (w.taken[epochKey(c)] || (w.taken[epochKey(c)] = {}))[key] = 1; }
  function night(world) { return X.night(world.S); }
  function distance(world) { var p = longitude(world); return Math.hypot(p.x, p.y); }
  function currentWorld() { return LC.game && LC.game.scene.isActive('World') && LC.game.scene.getScene('World'); }

  // The stored area is used only for solo saves with a valid active trip.
  var save = LC.State.save, load = LC.State.load;
  LC.State.save = function () {
    var world = currentWorld();
    if (world && world.S === this.s && X.active(this.s.area) && world.wildScene && !world.leaving) syncPosition(world);
    return save.apply(this, arguments);
  };
  LC.State.load = function (slot) {
    var ok = load.apply(this, arguments), s = this.s;
    if (ok && LC.wildUnlocked(s) && s.wild && s.wild.trip !== undefined && s.wild.pos && !s.guest && !LC.Net.active()) {
      try {
        var raw = JSON.parse(localStorage.getItem(this.slotKey(this.slot)));
        if (raw && (raw.area === X.ID || raw.area === X.CAVE && s.wild.cave)) {
          s.area = raw.area;
          if (Number.isFinite(raw.minutes)) s.minutes = raw.minutes;
        }
      } catch (err) { /* the regular save loader has already supplied its fallback */ }
    }
    return ok;
  };
  var create = W.create;
  W.create = function (data) {
    data = data || {};
    var S = LC.State.s, area = data.area || S.area, w = S.wild, recentered = false;
    this.wildScene = null;
    if (X.active(area)) {
      if (!LC.wildUnlocked(S) || LC.Net.active() || !w || w.trip === undefined || area === X.CAVE && !w.cave) {
        data = Object.assign({}, data, { area: 'farm', spawn: null }); S.area = 'farm';
      } else {
        this.wildScene = { props: new Map(), rises: new Map(), band: X.band(Math.hypot(w.pos.x, w.pos.y)), check: 0, shadowReady: 0 };
        if (area === X.ID) {
          var center = X.origin(w.pos.x, w.pos.y);
          // Older builds could save the player outside the window after a bad shift.
          recentered = Math.abs(center.cx - w.origin.cx) > 1 || Math.abs(center.cy - w.origin.cy) > 1;
          if (recentered) w.origin = center;
          w.cave = null;
          data = Object.assign({}, data, { area: area, spawn: pixel(w, w.pos), dir: w.dir || 'down' });
          S.riding = w.riding === true ? 'buaya' : w.riding || null;
        } else {
          data = Object.assign({}, data, { area: area, spawn: w.cave.pos || this.tilePx(LC.AREAS[X.CAVE].home), dir: 'up' });
          S.riding = null;
        }
      }
    }
    create.call(this, data);
    if (!this.wildScene) return;
    if (this.area === X.CAVE) this.wildCreateCave();
    else this.wildSyncChunks();
    this.wildRefreshTent();
    if (recentered) {
      var p = this.player, blocked = S.riding === 'buaya' ? this.buayaBlocked : this.blockedAt;
      if (blocked.call(this, p.x, p.y)) {
        // The path down the middle of each chunk always has clear ground.
        var tx = Math.floor(p.x / (N * T)) * N + 15;
        var ty = Math.floor((p.y - 3) / T), top = X.chunkAt(ty) * N;
        for (var i = 0; i < N; i++) {
          var at = this.tilePx({ x: tx, y: top + (ty - top + i) % N });
          if (blocked.call(this, at.x, at.y)) continue;
          p.setPosition(at.x, at.y);
          break;
        }
      }
      syncPosition(this);
    }
    this.cameras.main.centerOn(this.player.x, this.player.y);
    this.wildDrawProps();
    var f = this.wildScene;
    this.events.once('shutdown', function () { if (f.choir) f.choir.run(false); });
    this.invuln = 1.5;
  };
  var useBoat = W.useBoat;
  W.useBoat = function (o) {
    if (this.area !== 'farm' || !LC.wildUnlocked(this.S)) return useBoat.apply(this, arguments);
    var self = this, dest = LC.AREAS[o.to];
    this.ui.say([{ text: 'Where will you sail from Nenek’s jetty?' }], { choices: [
      { label: dest.name, fn: function () { useBoat.call(self, o); } },
      { label: 'Tanah Luas', fn: function () { self.enterWild(); } },
      { label: 'Stay' }
    ] });
  };
  W.enterWild = function (seed) {
    if (this.leaving || this.sleeping || !LC.wildUnlocked(this.S)) return false;
    if (LC.Net.active() || this.S.guest) { this.toast('Tanah Luas is single-player. Close co-op to sail.', 'ic_moon'); return false; }
    if (!LC.State.count('kompas')) {
      this.ui.say([{ name: 'Juragan Wira', text: 'I won’t take you without a compass. Mak Ani sells a Kompas for 600 kepeng.' }]);
      return false;
    }
    this.wildRecoverTent();
    if (this.S.wild && this.S.wild.packed) {
      this.toast('Make room for the khemah from your last trip before leaving.', 'i_khemah'); return false;
    }
    var mount = this.S.riding, trip = X.start(this.S, seed);
    if (mount === 'bike' || mount === 'naga') trip.riding = mount;
    this.S.riding = null;
    this.goArea(X.ID);
    return true;
  };
  W.wildRecoverTent = function () {
    var w = this.S.wild;
    if (w && w.packed && LC.State.add('khemah', 1)) {
      delete w.packed;
      this.toast('Juragan Wira returns your khemah.', 'i_khemah');
    }
  };
  W.wildHome = function (guidance) {
    var S = this.S, w = S.wild;
    if (!this.wildScene || this.leaving || this.sleeping) return false;
    if (!LC.State.count('kompas') && !(guidance && w.tent && w.guidance !== S.day)) {
      this.toast('Pelita cannot follow the way home without a Kompas. A trader has spares.', 'i_kompas');
      return false;
    }
    if (guidance) w.guidance = S.day;
    if (w.borrowed) { LC.State.remove('kompas', 1); delete w.borrowed; }
    if (w.tent) { w.packed = true; w.tent = null; }
    w.cave = null; w.riding = false; S.riding = null;
    LC.Audio.sfx('chime'); this.wildRecoverTent();
    // Save the destination immediately so an app suspension during the fade cannot reload a half-ended trip.
    S.area = 'farm';
    if (guidance) LC.State.endDay(false);
    else LC.State.save();
    this.goArea('farm', this.tilePx({ x: 20.5, y: 30.5 }), 'right');
    return true;
  };
  var go = W.goArea;
  W.goArea = function (to) {
    if (this.wildScene && !X.active(to) && this.S.area !== 'farm') return this.wildHome(false);
    return go.apply(this, arguments);
  };

  W.wildPutProp = function (c, d, x, y) {
    var w = this.S.wild, id = epochKey(c) + ':' + d.key;
    if (d.kind === 'gather' && taken(w, c)[d.key]) return;
    var tent = w.tent;
    if (tent && d.passable && tent.y === c.cy * N + d.y && Math.abs(tent.x + 0.5 - c.cx * N - d.x) < 1) return;
    var p = this.wildScene.props.get(id);
    if (!p) {
      p = { type: 'wild_prop', d: d, chunk: c, id: id, spr: null };
      this.wildScene.props.set(id, p);
    }
    p.keep = true; p.x = x; p.y = y;
    if (d.kind === 'trim') return;
    this.objAt[y][x] = p;
    if (!d.passable) this.solid[y][x] = true;
  };
  W.wildDrawProps = function () {
    var self = this, player = this.player, cam = this.cameras.main, w = this.S.wild;
    // Keep collision for the entire window. Only give nearby props a sprite.
    var rx = cam.width / (2 * cam.zoom) + 210, ry = cam.height / (2 * cam.zoom) + 210;
    this.wildScene.props.forEach(function (p) {
      var d = p.d, px = p.x * T + 8, by = (p.y + 1) * T;
      if (self.area !== X.CAVE && (Math.abs(px - player.x) > rx || Math.abs(by - player.y) > ry)) {
        self.wildRemovePropSprite(p);
        return;
      }
      if (p.spr) return;
      var fruit = X.fruits[d.fruit], art = fruit && taken(w, p.chunk)[d.key] ? fruit.empty : d.art;
      var texture = self.textures.exists(art) ? art : 'wild_spark';
      if (d.kind === 'hunter') p.spr = self.add.sprite(px, by, texture).play('wild_hunter_' + d.hunter + '_idle');
      else p.spr = self.add.image(px, by, texture);
      p.spr.setOrigin(0.5, 1).setDepth(d.kind === 'trim' ? -6 : by);
      if (d.kind === 'lantern') p.light = self.addLight(px, by - 24, 0xffc478, 0.9, true);
    });
  };
  W.wildRemovePropSprite = function (p) {
    if (p.light) { this.wildRemoveLight(p.light); p.light = null; }
    if (p.spr) { p.spr.destroy(); p.spr = null; }
  };
  W.wildClearProp = function (p) {
    if (this.objAt[p.y] && this.objAt[p.y][p.x] === p) {
      this.objAt[p.y][p.x] = null; this.solid[p.y][p.x] = !!LC.SOLID_TILES[this.grid[p.y][p.x]];
    }
    this.wildRemovePropSprite(p);
    this.wildScene.props.delete(p.id);
  };
  W.wildRemoveLight = function (l) {
    l.img.destroy();
    var i = this.lights.indexOf(l);
    if (i >= 0) this.lights.splice(i, 1);
  };
  W.wildSyncChunks = function () {
    var self = this, w = this.S.wild, scene = this.wildScene;
    scene.props.forEach(function (p) { p.keep = false; });
    this.areaLayout.chunks.forEach(function (c) {
      var x = (c.cx - w.origin.cx) * N, y = (c.cy - w.origin.cy) * N;
      c.props.forEach(function (d) { self.wildPutProp(c, d, x + d.x, y + d.y); });
    });
    scene.props.forEach(function (p) { if (!p.keep) self.wildClearProp(p); });
  };
  W.wildRebase = function (ox, oy) {
    var self = this, w = this.S.wild, cam = this.cameras.main;
    // Local coordinates move opposite to the origin so world positions stay fixed.
    var dx = (ox - w.origin.cx) * N * T, dy = (oy - w.origin.cy) * N * T;
    this.children.list.forEach(function (ob) {
      if (ob === self.ground || ob === self.dark) return;
      if (ob.type === 'ParticleEmitter') {
        ob.forEachAlive(function (p) { p.x += dx; p.y += dy; });
        return;
      }
      if (ob.type === 'Graphics' || typeof ob.x !== 'number') return;
      ob.setPosition(ob.x + dx, ob.y + dy);
      if (ob.depth >= 3 && ob.depth < 8500 && Math.abs(ob.depth - ob.y + dy) < 100) ob.setDepth(ob.depth + dy);
    });
    // Phaser position tweens remember absolute endpoints. Move those along with their targets.
    this.tweens.getTweens().forEach(function (tween) {
      (tween.data || []).forEach(function (data) {
        if (!data.target || !data.target.scene || data.key !== 'x' && data.key !== 'y') return;
        var d = data.key === 'x' ? dx : dy;
        ['start', 'end', 'current', 'previous'].forEach(function (k) { if (typeof data[k] === 'number') data[k] += d; });
      });
    });
    cam.setScroll(cam.scrollX + dx, cam.scrollY + dy);
    // The UI and tile logic read the view before Phaser recalculates it for the next render.
    cam.worldView.x += dx;
    cam.worldView.y += dy;
    [this.gpos, this.cpos].forEach(function (p) { if (p) { p.x += dx; p.y += dy; } });
    [this.flies, this.rays].forEach(function (a) { a.forEach(function (p) { p.bx += dx; if (p.by !== undefined) p.by += dy; }); });
    this.enemies.concat(this.critters).forEach(function (e) {
      e.tx += dx; e.ty += dy;
      if (e.zone) { e.zone.x0 += dx / T; e.zone.x1 += dx / T; e.zone.y0 += dy / T; e.zone.y1 += dy / T; }
      if (e.fly) { e.fly.x0 += dx; e.fly.tx += dx; e.fly.y0 += dy; e.fly.ty += dy; }
      if (e.g && e.g.fixed) { e.g.fixed.x += dx / T; e.g.fixed.y += dy / T; }
      if (!e.twin) return;
      var m = e.twin.mirror;
      m.px += dx; m.py += dy; m.hx += dx; m.hy += dy;
      if (m.zone) { m.zone.x += dx; m.zone.y += dy; }
      e.twin.marks.forEach(function (k) {
        k.x += dx; k.y += dy;
        if (k.jet) { k.jetX += dx; k.jetY += dy; }
      });
    });
    if (this.duneGiant && this.duneGiant.enemy.wild) { this.duneGiant.home.x += dx; this.duneGiant.home.y += dy; }
    (this.ui.floats || []).forEach(function (f) { f.wx += dx; f.wy += dy; });
  };
  W.wildShift = function (ox, oy) {
    var w = this.S.wild, old = w.origin, self = this;
    if (ox === old.cx && oy === old.cy) return;
    w.origin = { cx: ox, cy: oy };
    this.areaLayout = X.layout(this.S);
    this.grid = this.areaLayout.grid;
    this.objAt.forEach(function (row) { row.fill(null); });
    this.wildGroundIndexes(this.ground.layer.data);
    this.wildRebase(old.cx, old.cy);
    this.wildSyncChunks();
    this.wildRefreshTent();
    this.wildDrawProps();
    var now = X.epoch(this.S) + w.offset;
    function keep(id) {
      var p = id.split(':')[0].split(',').map(Number), key = X.key(p[0], p[1]), epoch = p[2];
      return epoch === now || w.held[key] === epoch || X.pin(p[0], p[1]) && epoch === 0 || w.tent && w.tent.held[key] === epoch;
    }
    [w.taken, w.found].forEach(function (records) { Object.keys(records).forEach(function (id) { if (!keep(id)) delete records[id]; }); });
    Object.keys(w.map).forEach(function (id) {
      var m = w.map[id];
      if (!keep(id + ',' + m.epoch)) { delete w.map[id]; self.wildScene.mapShifted = true; }
    });
    this.wildScene.check = 0;
  };
  W.wildVisit = function (c) {
    var w = this.S.wild, id = X.key(c.cx, c.cy);
    if (w.map[id] && w.map[id].epoch === c.epoch) return w.map[id];
    var m = w.map[id] = { epoch: c.epoch, biome: c.biome };
    var ids = Object.keys(w.map);
    if (ids.length > 220) delete w.map[ids[0]];
    return m;
  };
  W.wildRevealView = function () {
    if (this.area !== X.ID) return;
    var view = this.cameras.main.worldView, o = this.S.wild.origin, chunks = this.areaLayout.chunks;
    var size = N * T;
    var x0 = Math.floor(view.left / size), x1 = Math.ceil(view.right / size);
    var y0 = Math.floor(view.top / size), y1 = Math.ceil(view.bottom / size);
    for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) {
      var c = chunks.get(X.key(o.cx + x, o.cy + y));
      if (c) this.wildVisit(c);
    }
    // The view can lag just after a teleport or the initial camera setup.
    var p = longitude(this), here = chunks.get(X.key(X.chunkAt(p.x + 0.5), X.chunkAt(p.y + 0.8)));
    if (here) this.wildVisit(here);
  };

  var update = W.update;
  W.update = function (time, delta) {
    update.apply(this, arguments);
    if (!this.ui || !this.ui.ready || this.leaving || this.sleeping || this.cutscene || this.ui.isBlocking()) {
      if (this.wildScene && this.wildScene.choir) this.wildScene.choir.run(false);
      return;
    }
    if (!this.wildScene) {
      if (this.area === 'farm' && LC.wildUnlocked(this.S) && !(this.c20b && this.c20b.epiPending)) {
        var record = X.progress(this.S), self = this;
        if (!record.note && !this.S.guest && !LC.Net.isGuest()) {
          record.note = true; LC.State.save();
          this.ui.say([{ name: 'Pelita Putih', portrait: 'ghost', text: 'Beyond the jetty, where the maps run out, there’s a path called Tanah Luas. Its shores move. Ask Mak Ani for a Kompas before we go.' }]);
        } else if (record.packed && LC.State.canAdd('khemah')) self.wildRecoverTent();
      }
      return;
    }
    var dt = Math.min(delta / 1000, 0.1), w = this.S.wild, f = this.wildScene, dist = distance(this);
    if (this.area === X.ID) {
      syncPosition(this);
      var cx = X.chunkAt(w.pos.x), cy = X.chunkAt(w.pos.y);
      if (cx - w.origin.cx < 2 || cx - w.origin.cx > 4 || cy - w.origin.cy < 2 || cy - w.origin.cy > 4) {
        var ox = w.origin.cx, oy = w.origin.cy;
        this.wildShift(ox + (cx - ox < 2 ? -1 : cx - ox > 4 ? 1 : 0), oy + (cy - oy < 2 ? -1 : cy - oy > 4 ? 1 : 0));
      }
      this.wildRevealView();
      var zone = X.band(dist);
      if (zone !== f.band) {
        if (zone !== 2 || !w.brief) this.toast(HINTS[zone], zone >= 2 ? 'ic_moon' : 'i_kompas');
        if (zone >= 2) w.brief = true;
        f.band = zone;
      }
    }
    if ((f.check -= dt) <= 0) { f.check = 0.3; this.wildDrawProps(); this.wildActors(dist); }
    this.wildRises(dt);
    this.wildShadows(dt, dist);
    this.wildBosses(dt);
    this.wildSirens(dt);
  };

  // Local actor budgets keep combat and animation costs independent of the size of the map.
  W.wildSpawn = function (kind, pt, c, d) {
    var base = LC.ENEMIES[kind], dist = Math.hypot(c.cx * N + (d.x || 0), c.cy * N + (d.y || 0));
    if (!base || kind === 'dune_giant' && this.duneGiant) return null;
    var lv = LC.plLevel(), natural = LC.monsterLevel(kind, base);
    var depth = Math.min(3.5, dist / 1350), boss = !!(d.boss || d.shadow);
    var scale = 0.85 + depth * 0.42 + Math.max(0, lv - natural) * (boss ? 0.018 : 0.009);
    var def = Object.assign({}, base, { boss: boss, hp: Math.round(Math.max(base.hp, boss ? 52 : 14) * scale),
      dmg: Math.max(2, Math.round(base.dmg * scale)), sight: Math.round(base.sight * 1.5),
      chaseSight: Math.round(base.sight * 2.5), speed: kind === 'sang_kelembai' ? 0 : base.speed,
      level: Math.max(natural, Math.round(lv * 0.68 + depth * 6)), drop: [] });
    if (d.shadow) { def.hp = Math.round(56 + lv * 0.45 + depth * 32); def.speed = 50; def.sight = 270; def.chaseSight = 450; }
    var opts = { kind: kind, def: def, texture: d.texture, awake: kind !== 'dune_giant', night: !!d.night,
      fixed: { x: pt.x / T - 0.5, y: pt.y / T - 0.8 }, zone: this.wildZone(pt, 5) };
    var e = this.spawnEnemy(opts, true);
    // fixed is just the initial spawn point. The standard combat loop uses the local wander zone thereafter.
    if (kind !== 'dune_giant' && !d.sea) opts.fixed = null;
    e.wild = { c: c, key: d.key, shadow: !!d.shadow, boss: !!d.boss, landmark: d.landmark };
    e.maxHp = e.hp;
    if (d.boss) e.light.img.setTint(0xffb06d);
    if (kind === 'dune_giant') this.createDuneGiant(e);
    if (d.sea) {
      e.wild.songCd = 0.9 + (d.voice || 0) * 2.4;
      var anim = (d.texture || base.texture) + '_swim';
      if (this.anims.exists(anim)) e.spr.play(anim);
      e.light.img.setTint(0x91c9e7);
    }
    return e;
  };
  W.wildZone = function (pt, radius) {
    var x = Math.floor(pt.x / T), y = Math.floor(pt.y / T);
    return { x0: x - radius, y0: y - radius, x1: x + radius, y1: y + radius };
  };
  var groupOn = W.groupOn;
  W.groupOn = function (g) { return g.def && g.kind !== 'dune_giant' ? (!g.night || night(this)) : groupOn.apply(this, arguments); };
  W.wildRemoveEnemy = function (e) {
    var g = this.duneGiant;
    if (g && g.enemy === e) {
      this.tweens.killTweensOf(g.club); g.club.destroy(); g.ground.destroy(); this.duneGiant = null;
    }
    if (e.twin) {
      var m = e.twin.mirror;
      [m.aura, m.g, m.whirl && m.whirl.spr].forEach(function (o) { if (o) o.destroy(); });
      m.orbs.forEach(function (o) { if (o.img.active) o.img.destroy(); if (o.glow.active) o.glow.destroy(); });
    }
    this.tweens.killTweensOf(e.spr); e.spr.destroy();
    this.wildRemoveLight(e.light);
    this.enemies.splice(this.enemies.indexOf(e), 1);
  };
  W.wildActors = function (dist) {
    var self = this, w = this.S.wild, p = this.player;
    function near(pt) { return Math.hypot(pt.x - p.x, pt.y - p.y); }
    this.enemies.slice().forEach(function (e) {
      if (!e.wild || e.wild.shadow && !e.dead) return;
      var sleepingGiant = self.duneGiant && self.duneGiant.enemy === e && !e.dead;
      var m = near(e.spr);
      if (e.dead && !e.spr.visible || e.away && !sleepingGiant || m > (e.wild.boss || e.hunt > 0 ? 850 : 575)) self.wildRemoveEnemy(e);
      else if (e.wild.landmark && e.wild.boss && !e.dead && !e.wild.omen && m < 170) self.wildOmen(e, e.wild.c);
    });
    if (this.area !== X.ID) return;
    this.critters.slice().forEach(function (c) {
      if (near(c.spr) <= 550) return;
      c.spr.destroy(); if (c.shadow) c.shadow.destroy();
      self.critters.splice(self.critters.indexOf(c), 1);
    });
    var candidates = [];
    this.areaLayout.chunks.forEach(function (c) {
      if (Math.abs((c.cx - w.origin.cx + 0.5) * N * T - p.x) > 800 || Math.abs((c.cy - w.origin.cy + 0.5) * N * T - p.y) > 800) return;
      var done = taken(w, c);
      c.enemies.forEach(function (d) {
        var pt = pixel(w, { x: c.cx * N + d.x, y: c.cy * N + d.y }), m = near(pt), key = 'e' + d.key;
        if (m > (d.rise ? LC.GRAVEYARD_ZOMBIES.wakeRange : d.boss ? 632 : 420) || done[key] || d.night && !night(self)) return;
        if (!d.sea && self.blockedAt(pt.x, pt.y)) {
          if (!d.landmark) return;
          // A tent pitched in an older save may cover a new landmark's spawn tile.
          var open = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(function (v) { return !self.blockedAt(pt.x + v[0] * T, pt.y + v[1] * T); });
          if (!open) return;
          pt.x += open[0] * T; pt.y += open[1] * T;
        }
        if (self.enemies.some(function (e) { return e.wild && e.wild.key === key && epochKey(e.wild.c) === epochKey(c); })) return;
        candidates.push({ c: c, d: Object.assign({}, d, { key: key }), pt: pt, dist: m });
      });
      c.critters.forEach(function (d) {
        var pt = pixel(w, { x: c.cx * N + d.x, y: c.cy * N + d.y }), id = epochKey(c) + ':' + d.key;
        if (self.critters.length >= 16 || near(pt) > 445 || self.blockedAt(pt.x, pt.y) || self.critters.some(function (k) { return k.id === id; })) return;
        var k = self.spawnCritter(d.kind, self.wildZone(pt, 3), pt);
        k.id = id;
      });
    });
    candidates.sort(function (a, b) { return Number(!!b.d.landmark) - Number(!!a.d.landmark) || Number(!!b.d.boss) - Number(!!a.d.boss) || a.dist - b.dist; });
    var normalLimit = 12 - X.shadowCap(dist);
    candidates.forEach(function (v) {
      if (self.enemies.length >= 12 || self.enemies.filter(function (e) { return !e.wild.shadow; }).length >= normalLimit) return;
      if (v.d.rise) { self.wildStartRise(v); return; }
      var e = self.wildSpawn(v.d.kind, v.pt, v.c, v.d);
      if (e && v.d.boss && (!v.d.landmark || v.dist < 170)) self.wildOmen(e, v.c);
    });
  };
  W.wildOmen = function (e, c) {
    this.wildVisit(c);
    var name = e.def.name;
    e.wild.omen = true;
    if (e.kind === 'dune_giant') { this.toast('Heavy breathing carries across the dunes.', 'dune_giant_sleep_0'); return; }
    LC.Audio.sfx('lunge');
    this.toast('A warning on the wind. ' + name + ' is near.', 'ic_moon');
  };

  W.wildStartRise = function (v) {
    var rises = this.wildScene.rises;
    if (rises.has(v.d.key)) return;
    v.spr = this.add.image(v.pt.x, v.pt.y, 'grave_soil').setOrigin(0.5, 1).setDepth(v.pt.y);
    v.t = 0; v.frame = -1;
    rises.set(v.d.key, v);
    this.fx.dirt.explode(5, v.pt.x, v.pt.y - 4);
    LC.Audio.sfx('graveStir');
  };
  W.wildRises = function (dt) {
    var self = this, rises = this.wildScene.rises, Z = LC.GRAVEYARD_ZOMBIES;
    rises.forEach(function (v, id) {
      if (!night(self) || Math.hypot(self.player.x - v.spr.x, self.player.y - v.spr.y) > 180) {
        v.spr.destroy(); rises.delete(id); return;
      }
      v.t += dt;
      if (v.t < Z.stirTime) return;
      if (v.t >= Z.stirTime + Z.riseTime) {
        if (self.enemies.length >= 12) return;
        var e = self.wildSpawn(v.d.kind, v.spr, v.c, v.d);
        e.light.base = 0.12; e.light.img.setTint(0x9eb7a3);
        e.atkCd = 0.85;
        v.spr.destroy(); rises.delete(id); return;
      }
      var frame = Math.min(4, Math.floor((v.t - Z.stirTime) / Z.riseTime * 5));
      if (frame === v.frame) return;
      if (v.frame < 0) { self.fx.dirt.explode(10, v.spr.x, v.spr.y - 5); LC.Audio.sfx('graveGroan'); }
      v.frame = frame;
      v.spr.setTexture(v.d.texture + '_rise_' + frame);
    });
  };

  W.wildSirens = function (dt) {
    var self = this, p = this.player, f = this.wildScene, singer, range = 92;
    this.enemies.forEach(function (e) {
      if (!e.wild || !e.g.fixed || e.kind !== 'wild_siren' || e.dead || e.away) return;
      var d = e.wild, x = e.spr.x, y = e.spr.y, near = Math.hypot(x - p.x, y - p.y);
      if (e.stoneT > 0 || e.tranceT > 0) { d.songT = 0; d.songCd = 2.5; return; }
      if (d.songT > 0) {
        d.songT -= dt;
        if (d.songT <= 0) {
          self.shockwave(x, y - 3, range, 0x9be6f3);
          self.fx.drop.explode(18, x, y - 5);
          LC.Audio.sfx('sirenDive');
          if (near < range) self.playerHurt(e.def.dmg, e);
        } else if (near < 210) singer = e;
        return;
      }
      if (near > range + 16 || (d.songCd -= dt) > 0) return;
      d.songT = 1.85; d.songCd = 5.1;
      self.ui.floatText(x, y - 28, 'Sea song', '#baf4ff');
      self.shockwave(x, y - 3, range, 0xbcebf0);
      singer = e;
    });
    if (singer) {
      f.choir = choir || (choir = new LC.Singer({ base: 349, bpm: 84, mel: [[0, 0.65, 'o'], [2, 0.6, 'a'], [1, 0.7, 'o'], [0, 0.8, 'u']] }));
      f.choir.set(0.68, Phaser.Math.Clamp((singer.spr.x - p.x) / 220, -1, 1));
    }
    if (f.choir) f.choir.run(!!singer);
  };

  W.wildShadows = function (dt, dist) {
    var f = this.wildScene, w = this.S.wild, p = this.player, cap = this.area === X.ID ? X.shadowCap(dist) : 0, self = this;
    var shadows = this.enemies.filter(function (e) { return e.wild && e.wild.shadow && !e.dead; });
    shadows.sort(function (a, b) { return Phaser.Math.Distance.Between(p.x, p.y, a.spr.x, a.spr.y) - Phaser.Math.Distance.Between(p.x, p.y, b.spr.x, b.spr.y); });
    shadows.slice(cap).forEach(function (e) { self.wildRemoveEnemy(e); });
    shadows = shadows.slice(0, cap);
    if (cap && shadows.length < cap && this.enemies.length < 12 && (f.shadowReady -= dt) <= 0) {
      var pt = this.wildShadowPoint();
      if (pt) {
        var keys = this.ensureMirrorArt(), v = longitude(this), c = { cx: X.chunkAt(v.x), cy: X.chunkAt(v.y), epoch: X.epoch(this.S) };
        var weapon = this.S.inv.map(function (slot) { return self.weaponOf(slot); }).filter(Boolean).sort(function (a, b) { return b.dmg - a.dmg; })[0];
        var e = this.wildSpawn('diri20', pt, c, { key: 'shadow', shadow: true, texture: keys.pk + '_down' });
        e.def.name = 'Bayang Cermin'; e.def.boss = false;
        if (weapon) e.def.dmg = Math.max(e.def.dmg, Math.round(weapon.dmg * 0.58));
        var m = { pk: keys.pk, wk: keys.wk, skills: ['pantul', 'langkah'], orbs: [], hold: 0, hx: pt.x, hy: pt.y,
          px: pt.x, py: pt.y, pantulCd: 1, slowT: 0, tranceT: 0, stoneT: 0, shield: 0, noteT: 0 };
        m.g = this.add.graphics().setDepth(1249);
        m.aura = this.add.image(pt.x, pt.y, 'glow').setScale(0.55, 0.3).setTint(0x462762).setAlpha(0.7);
        e.twin = { boss: e, mirror: m, marks: [], clears: 0, timer: 2.8, round: { weapon: weapon, specialCooldown: 6, enragedCooldown: 4.5 } };
        e.restT = 1; e.spr.setAlpha(0);
        this.tweens.add({ targets: e.spr, alpha: 1, duration: 720 });
        this.fx.smoke.explode(12, pt.x, pt.y - 9);
        this.fx.drop.explode(8, pt.x, pt.y - 2);
        LC.Audio.sfx('bayang20');
        this.toast('A laugh ripples through the shadows. Bayang Cermin is close.', 'ic_moon');
        shadows.push(e);
        w.shadows.most = Math.max(w.shadows.most, shadows.length);
        f.shadowReady = shadows.length < cap ? 5 : X.shadowWait(dist);
      } else f.shadowReady = 2;
    }
    shadows.forEach(function (e, i) {
      if (e.dead) return;
      var mt = e.twin, m = mt.mirror, d = Math.hypot(e.spr.x - p.x, e.spr.y - p.y);
      m.skills = i === 0 ? Array.from(new Set(['pantul', 'langkah'].concat(LC.BunianTrials.mirrorSkills(self.S)))) : ['pantul', 'langkah'];
      if (d > 490) { self.wildRemoveEnemy(e); return; }
      if (d < e.def.chaseSight) self.updateMirrorTwin(mt, dt);
      else self.mirrorAnimate(mt);
    });
    if (!cap) f.shadowReady = 0;
  };
  W.wildShadowPoint = function () {
    var p = this.player, start = Math.random() * Math.PI * 2;
    for (var i = 0; i < 20; i++) {
      var a = start + i * 2.39996, r = 105 + i * 4;
      var x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
      var o = this.S.wild.origin, dist = Math.hypot(o.cx * N + x / T - 0.5, o.cy * N + y / T - 0.8);
      if (dist >= 800 && !this.blockedAt(x, y)) return { x: x, y: y };
    }
    return null;
  };
  W.wildBosses = function (dt) {
    var self = this, p = this.player;
    this.enemies.forEach(function (e) {
      if (!e.wild || !e.wild.boss || e.dead || e.away) return;
      var d = Math.hypot(p.x - e.spr.x, p.y - e.spr.y);
      if (e.kind === 'pontianak19' && LC.State.count('bunga_sundal')) { e.windT = e.strikeT = 0; e.restT = 0.4; return; }
      if (e.stoneT > 0 || d > e.def.sight || !['sang_kelembai', 'nagaibu8'].includes(e.kind)) return;
      e.wild.skill = (e.wild.skill ?? 3) - dt;
      if (e.wild.skill > 0 || d > (e.kind === 'nagaibu8' ? 150 : 88)) return;
      e.wild.skill = 5.5;
      e.restT = 1.2;
      var x = e.spr.x, y = e.spr.y;
      self.ui.floatText(x, y - e.spr.height, e.kind === 'nagaibu8' ? 'Tidal strike!' : 'Stone curse!', '#ffd6a3');
      self.fx.dirt.explode(14, x, y);
      self.time.delayedCall(730, function () {
        if (e.dead || !e.spr.active || e.stoneT > 0 || self.leaving || self.ui.isBlocking()) return;
        var ex = e.spr.x, ey = e.spr.y, r = e.kind === 'nagaibu8' ? 142 : 76;
        self.shockwave(ex, ey - 5, r, e.kind === 'nagaibu8' ? 0x94deff : 0xffbf82);
        LC.Audio.sfx('cast');
        if (Math.hypot(p.x - ex, p.y - ey) < r) self.playerHurt(e.def.dmg, e);
      });
    });
  };

  function pool(tier, biome, focus) {
    if (focus === 'grove' && tier < 4) return tier <= 1 ? ['seed_jagung', 'seed_nanas'] : tier === 2 ? ['seed_tembikai', 'seed_kangkung'] : ['seed_bunga_pelita'];
    if (focus === 'grove' && tier === 4) return ['benih_bintang'];
    if (tier === 0 && biome === 'coast') return ['kayu', 'kelapa', 'kerang'];
    if (tier === 0 && biome === 'hills') return ['batu', 'batu', 'rotan'];
    if (tier === 0 && biome === 'padi') return ['seed_padi', 'padi', 'kayu'];
    return X.goods[tier];
  }
  W.wildRoll = function (dist, min, biome, focus, water) {
    var s = this.S, w = s.wild, lucky = w.blessing && w.blessing.day === s.day && w.blessing.kind === 'luck';
    var tier = X.rollTier(dist, Math.random(), min, lucky, night(this), w.dry);
    var kinds = (fish[water] && fish[water][tier] || pool(tier, biome, focus)).filter(function (id) { return LC.ITEMS[id]; });
    if (!kinds.length) kinds = X.goods[tier];
    return { tier: tier, id: kinds[Math.floor(Math.random() * kinds.length)], dist: dist };
  };
  W.wildAward = function (item, quiet) {
    var w = this.S.wild;
    if (!LC.State.add(item.id, 1)) { if (!quiet) this.toast('Your bag is full. Make room for ' + LC.ITEMS[item.id].name + '.', 'ic_moon'); return false; }
    var best = w.best, data = { id: item.id, tier: item.tier, dist: Math.floor(item.dist) };
    if (item.tier >= 4) best[item.id] = data;
    if (!best.top || item.tier > best.top.tier || item.tier === best.top.tier && item.dist > best.top.dist) best.top = data;
    if (item.dist >= 800) w.dry = item.tier < 2 ? (w.dry || 0) + 1 : 0;
    if (!quiet) this.toast(LC.ITEMS[item.id].name + ' · ' + X.tiers[item.tier], LC.ITEMS[item.id].icon);
    return true;
  };
  var die = W.enemyDie;
  W.enemyDie = function (e) {
    if (!e.wild) return die.apply(this, arguments);
    if (e.dead) return;
    var S = this.S, w = S.wild, d = e.wild, dist = distance(this);
    e.dead = true; e.respawn = Infinity; e.light.base = 0;
    var tracked = w.bossTarget;
    var defeatedTarget = tracked && d.boss && e.kind === tracked.kind && d.c.epoch === tracked.epoch && d.key === tracked.defeatKey &&
      d.c.cx === X.chunkAt(tracked.x) && d.c.cy === X.chunkAt(tracked.y);
    if (defeatedTarget) w.bossTarget = null;
    if (this.duneGiant && this.duneGiant.enemy === e) {
      this.duneGiant.ground.clear(); this.duneGiant.club.setVisible(false);
    }
    S.stats.kills = (S.stats.kills || 0) + 1;
    this.killXp(e);
    LC.Audio.sfx('poof'); this.fx.smoke.explode(d.boss ? 24 : 10, e.spr.x, e.spr.y - 8);
    this.tweens.add({ targets: e.spr, alpha: 0, duration: 260, onComplete: function () { if (e.spr.active) e.spr.setVisible(false); } });
    if (d.shadow) {
      w.shadows.defeated++;
      this.wildScene.shadowReady = X.shadowWait(dist);
      this.wildDrop({ id: 'serpihan_bayang', tier: 2, dist: dist });
      if (dist >= 800 && Math.random() < Math.min(0.14, 0.018 + (dist - 800) / 31000)) this.wildDrop({ id: 'cermin_purba', tier: 4, dist: dist });
    } else {
      markTaken(w, d.c, d.key);
      if (d.boss) {
        var b = w.bosses[e.kind] || (w.bosses[e.kind] = { count: 0, farthest: 0 });
        b.count++; b.farthest = Math.max(b.farthest, Math.floor(dist));
        this.wildDrop(this.wildRoll(dist, dist >= 1500 ? 3 : 2, d.c.biome));
        var trophy = X.trophies[e.kind];
        if (trophy && (dist >= 200 || !X.goods[3].includes(trophy))) this.wildDrop({ id: trophy, tier: X.goods[3].includes(trophy) ? 3 : 2, dist: dist });
        this.cameras.main.flash(320, 255, 237, 183);
      } else if (Math.random() < (night(this) ? 0.38 : 0.24)) this.wildDrop(this.wildRoll(dist, 0, d.c.biome));
    }
    if (d.landmark || defeatedTarget) LC.State.save();
  };
  W.wildDrop = function (item) {
    if (this.wildAward(item, true)) { this.toast(LC.ITEMS[item.id].name + ' · ' + X.tiers[item.tier], LC.ITEMS[item.id].icon); return; }
    var w = this.S.wild, extra = w.owed || (w.owed = {}), key = item.id + ':' + item.tier;
    var hold = extra[key] || (extra[key] = Object.assign({ count: 0 }, item));
    hold.count++; hold.dist = Math.max(hold.dist, item.dist);
    this.toast('Bag full. The reward is held for you at camp.', LC.ITEMS[item.id].icon);
  };
  var endFishing = W.endFishing;
  W.endFishing = function (id) {
    if (!this.wildScene || !id) return endFishing.apply(this, arguments);
    var kind = this.fishing && this.fishing.kind, item = this.wildRoll(distance(this), 0, null, null, fish[kind] ? kind : 'lake');
    endFishing.call(this, null);
    if (this.wildAward(item, false) && LC.ITEMS[item.id].kind === 'fish') {
      var s = this.S;
      s.fishLog[item.id] = (s.fishLog[item.id] || 0) + 1;
      s.stats.fish = (s.stats.fish || 0) + 1;
      LC.Audio.sfx('catch');
    }
  };

  function arrived(world, prop) {
    var d = prop.d, w = world.S.wild;
    if (w.found[prop.id]) return;
    w.found[prop.id] = world.S.day;
    w.places[d.site] = (w.places[d.site] || 0) + 1;
    if (world.area === X.ID) world.wildVisit(prop.chunk).site = d.site;
  }
  W.wildHarvest = function (prop, min, focus) {
    var w = this.S.wild, d = prop.d;
    if (taken(w, prop.chunk)[d.key]) { this.toast('You have already collected what was here.', 'ic_moon'); return false; }
    var dist = distance(this), loot = this.wildRoll(dist, min, d.biome, focus), cost = d.art === 'jtree' || d.art === 'jtree2' ? 3 : 2;
    if (!LC.State.canAdd(loot.id)) { this.toast('Make room in your bag first.', 'ic_moon'); return false; }
    if (!this.useEnergy(cost) || !this.wildAward(loot, false)) return false;
    markTaken(w, prop.chunk, d.key);
    this.fx.sparkle.explode(10, prop.x * T + 8, (prop.y + 1) * T - 5);
    LC.Audio.sfx(d.art === 'jtree' || d.art === 'jtree2' ? 'chop' : 'dig');
    if (d.kind === 'gather') this.wildClearProp(prop);
    return true;
  };
  W.wildPickFruit = function (prop) {
    var w = this.S.wild, d = prop.d, fruit = X.fruits[d.fruit], item = LC.ITEMS[fruit.item];
    if (taken(w, prop.chunk)[d.key]) { this.toast('You already picked this fruit.', item.icon); return; }
    var roll = this.wildRoll(distance(this), 0, d.biome);
    var n = Math.min(LC.State.room(fruit.item), fruit.count + Number(roll.tier >= 1));
    if (!n) { this.toast('Make room in your bag for ' + item.name + '.', item.icon); return; }
    if (!this.useEnergy(2) || !LC.State.add(fruit.item, n)) return;
    markTaken(w, prop.chunk, d.key);
    if (prop.spr && this.textures.exists(fruit.empty)) prop.spr.setTexture(fruit.empty);
    this.fx.leaf.explode(9, prop.x * T + 8, (prop.y + 1) * T - 11);
    LC.Audio.sfx('harvest');
    this.toast('Picked ' + n + ' ' + item.name + '.', item.icon);
    if (roll.tier >= 2) this.wildDrop(roll);
  };
  W.wildSite = function (prop) {
    var self = this, w = this.S.wild, d = prop.d, spec = X.finds[d.site];
    if (d.site === 'nest' && !night(this)) { this.toast('The nest is quiet. Come back after dark.', 'ic_moon'); return; }
    arrived(this, prop);
    if (X.encounters[d.site]) { this.ui.say([{ text: spec.text }]); return; }
    switch (d.site) {
      case 'camp': this.wildCamp(false, prop); break;
      case 'trader': this.ui.openWildTrader(); break;
      case 'cave':
        syncPosition(this);
        w.cave = { x: prop.chunk.cx * N + d.x, y: prop.chunk.cy * N + d.y, epoch: prop.chunk.epoch, boss: prop.chunk.boss === 'penunggu' };
        this.goArea(X.CAVE);
        break;
      case 'shrine':
        this.ui.say([{ text: 'A small keramat sits among the stones. Leave a flower or a stick of incense for a day’s blessing.' }], { choices: [
          { label: 'Offer for luck', fn: function () { self.wildBless('luck', prop); } },
          { label: 'Offer for energy', fn: function () { self.wildBless('energy', prop); } },
          { label: 'Offer for swiftness', fn: function () { self.wildBless('speed', prop); } },
          { label: 'Leave' }
        ] }); break;
      case 'nest':
        var spirit = ({ forest: 'Kancil Senja', mangrove: 'Penunggu Bakau', padi: 'Pelita Sawah' })[d.biome] || 'Penunggu Rimba';
        w.spirits[spirit] = 1;
        this.ui.say([{ name: spirit, portrait: 'ghost', text: 'When the trees trade places, remember the ones you came here with. Take this, traveller.' }], {
          onDone: function () { self.wildHarvest(prop, spec.min); }
        }); break;
      case 'candi': this.wildCandi(prop, 0); break;
      case 'falls':
        if (!taken(w, prop.chunk)[d.key + ':rest']) {
          markTaken(w, prop.chunk, d.key + ':rest');
          this.S.energy = Math.min(this.S.maxEnergy, this.S.energy + 18);
        }
        this.wildHarvest(prop, spec.min); break;
      case 'kampung': this.ui.say([{ text: 'The well rope still hangs beside the empty houses. A note under the lid reads, “Take what will grow again.”' }], {
        onDone: function () { self.wildHarvest(prop, spec.min, 'grove'); }
      }); break;
      default:
        if (d.site === 'cache' && !LC.State.count('hoe')) { this.toast('Bring your cangkul to dig up the cache.', 'i_hoe'); return; }
        if (this.wildHarvest(prop, spec.min, d.site) && d.site === 'wreck') {
          var c = prop.chunk;
          if (X.hash(w.trip, c.cx, c.cy, c.epoch) % 3 === 0) for (var y = -1; y <= 1; y++) for (var x = -1; x <= 1; x++) {
            var around = this.areaLayout.chunks.get(X.key(c.cx + x, c.cy + y));
            if (around) this.wildVisit(around);
          }
        }
    }
  };
  W.wildBless = function (kind, prop) {
    var S = this.S, w = S.wild;
    if (w.blessing && w.blessing.day === S.day) { this.toast('The shrine has already given a blessing today.', 'ic_sun'); return; }
    var offer = ['bunga_pelita', 'marigold', 'melati', 'colok'].find(function (id) { return LC.State.count(id); });
    if (!offer) { this.toast('Bring a flower or colok as an offering.', 'ic_moon'); return; }
    LC.State.remove(offer, 1); w.blessing = { kind: kind, day: S.day };
    if (kind === 'energy') S.energy = Math.min(S.maxEnergy, S.energy + 35);
    LC.Audio.sfx('chime');
    this.toast(kind === 'luck' ? 'The shrine blesses your finds for the day.' : kind === 'speed' ? 'The shrine lightens your steps for the day.' : 'The shrine restores your energy.', 'ic_sun');
    if (!taken(w, prop.chunk)[prop.d.key]) this.wildHarvest(prop, 1);
  };
  var compSpeed = W.compSpeed;
  W.compSpeed = function () {
    var speed = compSpeed ? compSpeed.apply(this, arguments) : 1, b = this.wildScene && this.S.wild.blessing;
    return speed * (b && b.kind === 'speed' && b.day === this.S.day ? 1.16 : 1);
  };
  W.wildCandi = function (prop, n) {
    var self = this, w = this.S.wild, k = prop.d.key + ':lit', record = taken(w, prop.chunk);
    if (record[k] || n >= 4) { markTaken(w, prop.chunk, k); this.wildHarvest(prop, 2); return; }
    var order = ['East', 'South', 'West', 'North'], first = X.hash(w.trip, prop.chunk.cx, prop.chunk.cy, prop.chunk.epoch) % 4;
    var answer = order[(first + n) % 4];
    this.ui.say([{ text: n ? 'Lamp ' + n + ' glows. Follow the spiral around the stone.' : 'Four lamps surround the stone. The spiral begins at ' + order[first].toLowerCase() + ' and turns clockwise. Ask Pelita to light them in order.' }], {
      choices: order.map(function (dir) { return { label: dir, fn: function () {
        if (dir === answer) { LC.Audio.sfx('chime'); self.wildCandi(prop, n + 1); }
        else self.toast('The lamps go dark. Read the spiral again.', 'ic_moon');
      } }; }).concat({ label: 'Leave' })
    });
  };
  W.wildCreateCave = function () {
    var w = this.S.wild, cave = w.cave, c = { cx: X.chunkAt(cave.x), cy: X.chunkAt(cave.y), epoch: cave.epoch, biome: 'hills' };
    var self = this;
    [{ x: 5, y: 20, key: 'cave_exit', kind: 'exit', art: 'laluan_pintu' },
      { x: 7, y: 5, key: 'cave_cache', kind: 'site', site: 'cache', art: 'peti_harta' },
      { x: 11, y: 5, key: 'cave_crystal', kind: 'gather', art: 'fg_crystal', biome: 'hills' }].forEach(function (d) { self.wildPutProp(c, d, d.x, d.y); });
    var candidates = [{ x: 9, y: 7, kind: 'kelawar' }, { x: 22, y: 10, kind: 'kelawar' }];
    if (cave.boss) candidates.push(X.caveGuardian);
    candidates.forEach(function (d) {
      var spawn = Object.assign({ key: 'cave_' + d.x }, d);
      if (taken(w, c)[spawn.key]) return;
      var e = self.wildSpawn(d.kind, self.tilePx(d), c, spawn);
      if (e && d.boss) self.time.delayedCall(700, function () { if (!self.leaving) self.wildOmen(e, c); });
    });
  };
  var action = W.objectAction;
  W.objectAction = function (o) {
    var self = this;
    if (o.type === 'wild_tent') return { label: 'Your khemah', fn: function () { self.wildCamp(true); } };
    if (o.type !== 'wild_prop') return action.apply(this, arguments);
    var d = o.d;
    if (d.kind === 'boat') return { label: 'Sail home with Juragan Wira', fn: function () { self.wildHome(false); } };
    if (d.kind === 'exit') return { label: 'Climb out of the cave', fn: function () { self.goArea(X.ID); } };
    if (d.kind === 'lantern') return { label: 'Landing lantern', fn: function () { self.toast('The lantern marks the landing. Juragan Wira waits on the wooden jetty.', 'i_kompas'); } };
    if (d.kind === 'site') return { label: X.finds[d.site].name, fn: function () { self.wildSite(o); } };
    if (d.kind === 'hunter') {
      var hunter = X.hunters[d.hunter];
      return { label: 'Talk to ' + hunter.name, fn: function () { self.ui.say([{ name: hunter.name, portrait: d.art, text: hunter.text }]); } };
    }
    if (d.kind === 'fruit') {
      var fruit = X.fruits[d.fruit];
      return { label: taken(this.S.wild, o.chunk)[d.key] ? 'Look at the plant' : 'Pick ' + LC.ITEMS[fruit.item].name,
        fn: function () { self.wildPickFruit(o); } };
    }
    if (d.kind === 'scenery') return undefined;
    if (d.kind === 'gather') return { label: d.art === 'jtree' || d.art === 'jtree2' ? 'Gather from the wild tree' : 'Gather in the wild',
      fn: function () { self.wildHarvest(o, 0); } };
    return { label: 'Look closer', fn: function () { self.toast('The land has grown around this ruin.', 'ic_moon'); } };
  };

  var pitch = W.pitchTent;
  var spotOk = LC.chestSpotOk, tool = W.toolAction15;
  LC.chestSpotOk = function (area, x, y) {
    var world = X.active(area) && currentWorld();
    if (!world || world.area !== area) return spotOk.apply(this, arguments);
    var ch = world.grid[y] && world.grid[y][x];
    return area === X.ID && ch !== undefined && !world.solid[y][x] && !world.objAt[y][x] && !LC.WATER_TILES[ch] && !['r', 'b', 'j'].includes(ch);
  };
  W.toolAction15 = function (slot, item, ch, tile, tx, ty, hint) {
    if (this.wildScene && item.kind === 'chest') return hint('Pitch a khemah for shelter. Store your goods at home.');
    return tool.apply(this, arguments);
  };
  var toolAction = W.toolAction, doAction = W.doAction;
  W.toolAction = function (slot, item) {
    var self = this;
    if (this.area === X.ID && this.S.riding === 'buaya' && item && item.kind === 'vehicle') {
      return { label: 'Climb off Anak Putih', ride: true, fn: function () { self.buayaRideOff(); } };
    }
    return toolAction.apply(this, arguments);
  };
  W.doAction = function () {
    if (this.area === X.ID && this.S.riding === 'buaya' && this.blockedAt(this.player.x, this.player.y)) {
      var action = this.getAction();
      if (action && !action.ride && (action.tile || action.work)) {
        this.toast('Reach dry ground before getting off Anak Putih.', 'buaya20_face');
        return;
      }
    }
    return doAction.apply(this, arguments);
  };
  W.pitchTent = function (x, y) {
    if (!this.wildScene) return pitch.apply(this, arguments);
    var S = this.S, w = S.wild;
    if (w.tent) { this.toast('Pack your other khemah before pitching another.', 'i_khemah'); return; }
    // A tent may straddle chunks. Both tiles must fit inside the three-by-three held square.
    if (!LC.State.remove('khemah', 1)) return;
    var tx = x + w.origin.cx * N, ty = y + w.origin.cy * N, cx = X.chunkAt(tx), cy = X.chunkAt(ty), held = {};
    var now = X.epoch(S) + w.offset;
    for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) held[X.key(cx + i, cy + j)] = X.chunkEpoch(w, cx + i, cy + j, now);
    w.tent = { x: tx, y: ty, epoch: held[X.key(cx, cy)], held: held };
    this.wildRefreshTent(); LC.Audio.sfx('build');
    this.toast('Your khemah holds the land still. Sleep or save here.', 'i_khemah');
    LC.State.save();
  };
  W.wildRefreshTent = function () {
    if (this.area !== X.ID) return;
    var w = this.S.wild, f = this.wildScene, old = f.tent, pos = w.tent;
    if (old) {
      old.spr.destroy();
      for (var d = 0; d < 2; d++) if (this.objAt[old.y] && this.objAt[old.y][old.x + d] === old) {
        this.objAt[old.y][old.x + d] = null; this.solid[old.y][old.x + d] = false;
      }
      f.tent = null;
    }
    if (!pos) return;
    var x = pos.x - w.origin.cx * N, y = pos.y - w.origin.cy * N;
    if (x < 0 || x + 1 >= this.W || y < 0 || y >= this.H) return;
    var tent = f.tent = { type: 'wild_tent', x: x, y: y, w: 2, spr: this.add.image((x + 1) * T, (y + 1) * T, 'khemah_tent').setOrigin(0.5, 1).setDepth((y + 1) * T) };
    for (var i = 0; i < 2; i++) { this.objAt[y][x + i] = tent; this.solid[y][x + i] = true; }
  };
  W.wildCamp = function (tent, prop, rested) {
    var self = this, S = this.S, w = S.wild;
    var choices = [
      { label: 'Sleep', fn: function () { self.sleep(false); } },
      { label: 'Save', fn: function () { self.ui.openSaves('save'); } },
      { label: 'Home', fn: function () { self.wildHome(false); } }
    ];
    if (tent) choices.push({ label: 'Pack khemah', fn: function () {
      if (!LC.State.add('khemah', 1)) { self.toast('Make room to pack the khemah.', 'i_khemah'); return; }
      w.tent = null; self.wildRefreshTent(); LC.State.save();
    } });
    if (tent && !LC.State.count('kompas') && w.guidance !== S.day) choices.push({ label: 'Ask Pelita to guide you', fn: function () {
      self.ui.say([{ name: 'Pelita Putih', portrait: 'ghost', text: 'I remember the way, slowly. Rest, and I’ll keep the old light in sight.' }], { onDone: function () { self.wildHome(true); } });
    } });
    if (w.owed && Object.keys(w.owed).length) choices.push({ label: 'Collect held rewards', fn: function () {
      Object.keys(w.owed).forEach(function (id) {
        var item = w.owed[id];
        while (item.count > 0 && self.wildAward(item, true)) item.count--;
        if (!item.count) delete w.owed[id];
      });
      self.toast(Object.keys(w.owed).length ? 'Make space to collect your remaining rewards.' : 'You collected your rewards.', 'ic_sun');
    } });
    if (!tent && prop && !rested) choices.push({ label: 'Rest by the fire', fn: function () {
      if (!taken(w, prop.chunk)[prop.d.key]) {
        markTaken(w, prop.chunk, prop.d.key); S.energy = Math.min(S.maxEnergy, S.energy + 20);
        self.toast('The fire warms your hands. +20 energy', 'ic_sun');
      }
      self.wildCamp(false, prop, true);
    } });
    choices.push({ label: 'Leave' });
    this.ui.say([{ text: tent ? 'Inside your khemah, the land keeps its shape.' : 'The old fire ring gives you a place to catch your breath.' }], { choices: choices });
  };
  function toCamp(world) {
    var w = world.S.wild, t = w.tent;
    w.pos = t ? { x: t.x, y: t.y + 1 } : { x: 0, y: 0 };
    w.origin = X.origin(w.pos.x, w.pos.y);
    // A tent and landing have their own held epochs. Discard stale epochs from the place left behind.
    w.held = {}; w.cave = null; w.riding = false; w.dir = 'down';
  }
  var sleep = W.sleep;
  W.sleep = function (fainted) {
    if (!this.wildScene) return sleep.apply(this, arguments);
    if (this.sleeping || this.leaving) return;
    var self = this, S = this.S, w = S.wild;
    syncPosition(this);
    if (fainted || this.area === X.CAVE) toCamp(this);
    w.sleeps++; w.riding = false; S.riding = null;
    this.sleeping = true; this.ui.closeModal(); LC.Audio.sfx('sleep');
    this.cameras.main.fadeOut(650, 8, 6, 18);
    this.cameras.main.once('camerafadeoutcomplete', function () {
      S.area = X.ID;
      // endDay saves. During this transition, the saved position has already been selected.
      self.leaving = true;
      var sum = LC.State.endDay(false);
      if (fainted) {
        S.hp = Math.ceil(S.maxHp * 0.55); S.energy = Math.ceil(S.maxEnergy * 0.6);
        sum.lines.unshift('You ran out of time. Pelita stayed with you at camp.');
        LC.State.save();
      }
      self.scene.restart({ area: X.ID, summary: sum });
    });
  };
  var faint = W.faint;
  W.faint = function () {
    if (!this.wildScene) return faint.apply(this, arguments);
    if (this.leaving || this.sleeping) return;
    toCamp(this);
    this.S.hp = Math.ceil(this.S.maxHp * 0.55);
    this.S.energy = Math.max(this.S.energy, Math.ceil(this.S.maxEnergy * 0.45));
    this.S.riding = null; this.S.area = X.ID;
    this.goArea(X.ID);
    LC.State.save();
    this.toast('Pelita stayed with you. You wake at your last camp with your bag.', 'ic_moon');
  };
  LC.wildDistance = distance;
  LC.wildCoordinates = longitude;
  LC.wildCompassWarning = COMPASS;
})(window.LC);
