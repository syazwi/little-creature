/* Little Creature - the main menu (v3.45)
 * The title screen is now a home screen laid out like a mobile game's lobby, drawn with the game's own art:
 *   top:     your profile (look, level and XP), kepeng and places, and round buttons for music, fullscreen and updates
 *   left:    the story so far (the Season 1 chapter you are on) and Pelita (stage, level and bond)
 *   centre:  Nenek's farm on a floating island at dusk, Pelita over it, and the big mode button under it:
 *            ‹ STORY · GELANGGANG RIMBA · PLAY WITH FRIENDS ›
 *   right:   your farms (the save slots): pick the one Story plays
 *   bottom:  tabs for Character, New Farm, Load Farm and What's New
 * Keys: ← → mode · ↑ ↓ farm · Enter play · C character · N new farm · L load · M music · F fullscreen · U update
 * Loaded after every other file with a note of its own, so it also holds the What's New note (LC.NEWS).
 */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var GOLD = 0xffd694, EDGE = 0xa47a62, INNER = 0x6b4c5a, PANEL = 0x211a2c, ROW = 0x2d2339, ROW_ON = 0x55394b;
  var MODE_KEY = 'littleCreature.menuMode';
  var MODES = [
    { key: 'story', label: 'STORY', icon: 'ic_chap' },
    { key: 'arena', label: 'GELANGGANG RIMBA', icon: 'i_parang' },
    { key: 'friends', label: 'PLAY WITH FRIENDS', icon: 'ic_joy' }
  ];

  function clamp01(v) { return Math.max(0, Math.min(1, v || 0)); }
  function comma(n) { return typeof n !== 'number' ? String(n) : String(Math.floor(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function hash(x, y) { var n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return n - Math.floor(n); }
  function readMode() { try { var m = parseInt(localStorage.getItem(MODE_KEY), 10); return m >= 0 && m < MODES.length ? m : 0; } catch (e) { return 0; } }
  function newsSeen() { try { return localStorage.getItem('littleCreature.newsSeen') === LC.NEWS.id; } catch (e) { return true; } }
  function readNews() { try { localStorage.setItem('littleCreature.newsSeen', LC.NEWS.id); } catch (e) { /* storage blocked */ } }

  // Where a farm is in the story, read from its save (chapters 1-20 are Season 1: docs/story-seasons.md)
  function storyOf(d) {
    var q = d.quests || {}, list = LC.CHAPTER_LIST || [], total = list.length + 1;
    if ((q.ch2 || 0) < 1) {
      var need = LC.LEVELS[LC.LEGEND_LEVEL - 1] || 1;
      return { n: 1, name: 'Little Creature', pct: Math.min(99, Math.floor(Math.max(0, d.ghost.bond || 0) / need * 100)), done: 0, total: total };
    }
    for (var i = 0; i < list.length; i++) {
      var ch = list[i], st = q[ch.key] || 0;
      if (st < ch.end) return { n: ch.n, name: ch.name, pct: Math.floor(st / ch.end * 100), done: i + 1, total: total };
    }
    return { n: 0, name: '', pct: 100, done: total, total: total };
  }
  // what the menu shows about a save slot, straight from storage (the farm is not loaded)
  LC.slotCard = function (n) {
    try {
      var d = LC.State.readSlot(n);
      if (!d || !d.ghost) return null;
      var q = d.quests || {}, bond = Math.max(0, d.ghost.bond || 0), lv = LC.levelFor(bond), stage = 0;
      LC.STAGES.forEach(function (s, i) { if (bond >= s.bond) stage = i; });
      var lo = LC.LEVELS[lv - 1] || 0, hi = LC.LEVELS[lv], PL = LC.PL;
      var info = LC.State.slotInfo(n);   // (the developer build shows its endless kepeng here)
      var xp = typeof q.xp === 'number' && isFinite(q.xp) ? q.xp : 0, plv = PL ? PL.levelFor(xp) : 1;
      return { n: n, day: d.day || 1, kepeng: info && info.kepeng !== undefined ? info.kepeng : d.kepeng || 0, places: Object.keys(d.visited || {}).length, savedAt: d.savedAt || 0,
        pelita: { level: lv, stage: stage, part: hi ? clamp01((bond - lo) / (hi - lo)) : 1 },
        me: { level: plv, part: PL && plv < PL.max ? clamp01((xp - PL.total(plv)) / PL.need(plv)) : 1, title: PL ? PL.title(plv) : '' },
        story: storyOf(d) };
    } catch (e) { return null; }
  };

  Object.assign(LC.TitleScene.prototype, {
    // ------------------------------------------------------------------ small pieces
    lobText: function (x, y, s, size, color, ox, oy) {
      return this.add.text(x, y, s, { fontFamily: LC.FONT, fontSize: size + 'px', color: color || '#f9e7d0', stroke: '#1a1220', strokeThickness: 3 })
        .setOrigin(ox === undefined ? 0.5 : ox, oy === undefined ? 0.5 : oy);
    },
    lobPanel: function (g, x, y, w, h, r) {   // dark plum with a copper edge, like the rest of the menus
      r = r || 12;
      g.fillStyle(0x120c1a, 0.35).fillRoundedRect(x + 3, y + 6, w, h, r);
      g.fillStyle(PANEL, 0.94).fillRoundedRect(x, y, w, h, r);
      g.lineStyle(2, EDGE, 0.9).strokeRoundedRect(x, y, w, h, r);
      g.lineStyle(1, INNER, 0.7).strokeRoundedRect(x + 4, y + 4, w - 8, h - 8, Math.max(2, r - 4));
      return g;
    },
    lobBar: function (g, x, y, w, h, part, color) {
      g.fillStyle(0x120c1a, 1).fillRoundedRect(x, y, w, h, h / 2);
      if (part > 0) g.fillStyle(color, 1).fillRoundedRect(x, y, Math.max(h, w * clamp01(part)), h, h / 2);
      return g;
    },
    lobIcon: function (x, y, key, px) {   // whole-number zoom, so the pixels stay square
      var im = this.add.image(x, y, this.textures.exists(key) ? key : 'ic_glow');
      return im.setScale(Math.max(1, Math.round(px / Math.max(im.width, im.height))));
    },
    lobFit: function (t, maxW) {   // a line too long for its place: smaller, then cut short
      if (t.width > maxW) t.setFontSize(11);
      var s = t.text;
      while (t.width > maxW && s.length > 4) { s = s.slice(0, -1); t.setText(s.replace(/[s·]+$/, '') + '…'); }
      return t;
    },
    lobZone: function (box, x, y, w, h, fn, over) {
      var z = this.add.zone(x, y, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
      z.on('pointerdown', function () { LC.Audio.init(); fn(); });
      if (over) { z.on('pointerover', function () { over(true); }); z.on('pointerout', function () { over(false); }); }
      box.add(z);
      return z;
    },

    // ------------------------------------------------------------------ the layout
    lobbyGeo: function () {
      var W = this.scale.width, H = this.scale.height, sa = LC.safeArea();
      var G = this.geo = { W: W, H: H, L: 12 + sa.l, R: W - 12 - sa.r, T: 10 + sa.t, B: H - 8 - sa.b };
      G.lw = Math.round(Math.min(260, Math.max(196, W * 0.2)));
      G.rw = Math.round(Math.min(280, Math.max(208, W * 0.215)));
      G.top = G.T + 64; G.tabY = G.B - 48; G.bot = G.tabY - 10;
      G.c0 = G.L + G.lw + 14; G.c1 = G.R - G.rw - 14; G.cx = Math.round((G.c0 + G.c1) / 2);
      G.btnY = G.bot - 31; G.capY = G.btnY - 45;
      return G;
    },

    buildLobby: function (o) {
      o = o || {};
      var G = this.lobbyGeo();
      this.touch = this.sys.game.device.input.touch || LC.PLATFORM === 'android';
      this.menuMode = o.mode >= 0 && o.mode < MODES.length ? o.mode : readMode();
      this.farm = o.farm >= 1 && o.farm <= LC.SAVE_SLOTS ? o.farm : LC.State.lastSlot();
      var lob = this.lobby = this.add.container(0, 0).setDepth(5);
      this.buildIsland(lob);
      var frames = this.add.graphics();
      this.lobPanel(frames, G.L, G.top, G.lw, G.bot - G.top);
      this.lobPanel(frames, G.R - G.rw, G.top, G.rw, G.bot - G.top);
      lob.add(frames);
      this.buildCarousel(lob);
      this.buildTabs(lob);
      this.lobInfo = null;
      this.refreshLobby();
    },

    // everything that depends on the farm picked: rebuilt when you pick another one
    refreshLobby: function () {
      if (!this.lobby) return;
      if (this.lobInfo) this.lobInfo.destroy();
      var box = this.lobInfo = this.add.container(0, 0);
      this.lobby.add(box);
      this.card = LC.slotCard(this.farm);
      var left = this.lobbyProfile(box, this.card), right = this.lobbyTopRight(box, this.card);
      this.lobbyLogo(box, left, right);
      this.lobbyLeft(box, this.card);
      this.lobbyRight(box);
      this.renderMode();
      if (this.islandPelita) this.islandPelita.setTexture(this.pelitaTex(this.card ? this.card.pelita.stage : 2));
      if (this.newsDot) this.newsDot.setVisible(!newsSeen());
    },
    pelitaTex: function (stage) {
      var k = LC.ghostTex ? LC.ghostTex(stage, 'happy') : 'ghost_' + stage + '_happy';
      return this.textures.exists(k) ? k : 'ghost_2_happy';
    },

    // top left: you
    lobbyProfile: function (box, card) {
      var G = this.geo, x = G.L, y = G.T, self = this, g = this.add.graphics();
      g.fillStyle(0x120c1a, 0.35).fillRoundedRect(x + 2, y + 4, 56, 56, 9);
      g.fillStyle(PANEL, 0.96).fillRoundedRect(x, y, 56, 56, 9);
      g.fillStyle(0x3a2b48, 1).fillRoundedRect(x + 4, y + 4, 48, 48, 6);
      g.lineStyle(2, GOLD, 1).strokeRoundedRect(x, y, 56, 56, 9);
      var me = this.avatar = this.add.image(x + 28, y + 48, 'pl_down_0').setOrigin(0.5, 1).setScale(1.5);   // on the level's badge, feet and all
      this.showAvatar(me, LC.Avatar.saved());
      var lv = this.lobText(x + 28, y + 56, 'Lv ' + (card ? card.me.level : 1), 12, '#2a1a12', 0.5, 0.5).setStroke('#ffd694', 0);
      g.fillStyle(GOLD, 1).fillRoundedRect(x + 28 - lv.width / 2 - 6, y + 48, lv.width + 12, 16, 8);
      var name = this.lobText(x + 66, y + 13, card ? card.me.title : 'New farmer', 18, '#ffe6a2', 0, 0.5);
      var sub = this.lobText(x + 66, y + 33, card ? 'Slot ' + card.n + '  ·  Day ' + card.day : 'Start your first farm', 14, '#dcc6d2', 0, 0.5);
      var bw = Math.max(140, Math.min(190, name.width, sub.width));
      this.lobBar(g, x + 66, y + 46, bw, 6, card ? card.me.part : 0, 0xb48cff);
      box.add([g, me, lv, name, sub]);
      var w = 66 + Math.max(bw, name.width, sub.width);
      this.lobZone(box, x, y, w, 64, function () { self.openCharacter(); });
      // v3.86: your MVP medal from the 5v5, beside your name. Tap it for your badges
      var my = LC.MobaBadges.card(), mx = x + w + 12, n;
      box.add(this.add.image(mx + 19, y + 25, LC.MobaBadgeArt.tex(this, 'rank' + LC.MobaBadges.rank(my.n))));
      box.add(n = this.lobText(mx + 19, y + 54, my.n ? 'MVP ' + my.n : 'MVP', 12, my.n ? '#ffe6a2' : '#a891a6'));
      this.lobZone(box, mx - 5, y - 4, 48, 70, function () { self.openBadges(); });
      return mx + 40;
    },

    // top right: kepeng and places, then the round buttons (right to left)
    lobbyTopRight: function (box, card) {
      var G = this.geo, self = this, x = G.R, y = G.T + 24;
      function round(key, on, fn, dot) {
        var cx = x - 19, g = self.add.graphics();
        g.fillStyle(0x120c1a, 0.35).fillCircle(cx + 1, y + 3, 19);
        g.fillStyle(PANEL, 0.96).fillCircle(cx, y, 19);
        g.lineStyle(2, EDGE, 1).strokeCircle(cx, y, 19);
        var ic = self.lobIcon(cx, y, key, 24).setAlpha(on ? 1 : 0.45);
        box.add([g, ic]);
        if (!on) box.add(self.add.graphics().lineStyle(3, 0xe0483e, 1).lineBetween(cx - 11, y + 11, cx + 11, y - 11));
        if (dot) box.add(self.add.circle(cx + 13, y - 13, 5, 0xe0483e).setStrokeStyle(1, 0x1a1220));
        self.lobZone(box, cx - 20, y - 20, 40, 40, fn);
        x -= 46;
      }
      function pill(key, text) {
        var t = self.lobText(0, y, text, 16, '#fbecc8', 0, 0.5), w = t.width + 46, g = self.add.graphics();
        x -= w;
        g.fillStyle(0x120c1a, 0.85).fillRoundedRect(x, y - 15, w, 30, 15);
        g.lineStyle(1, EDGE, 1).strokeRoundedRect(x, y - 15, w, 30, 15);
        t.setX(x + 34);
        box.add([g, self.lobIcon(x + 17, y, key, 24), t]);
        x -= 8;
      }
      if (LC.Update.newer()) round('ic_update', true, function () { self.getUpdate(); }, true);
      if (LC.canFullscreen()) round('ic_fullscr', true, function () { LC.toggleFullscreen(); });
      round('ic_sound', LC.Audio.musicOn !== false, function () { self.toggleMusic(); });
      if (card) { x -= 4; pill('ic_map', String(card.places)); pill('ic_coin', comma(card.kepeng)); }
      return x;
    },
    openBadges: function () { if (!this.starting && !this.editor) LC.Profile.open(); },
    toggleMusic: function () {
      LC.Audio.init();
      if (LC.Audio.toggleMusic) LC.Audio.toggleMusic();
      LC.Audio.tap();
      this.refreshLobby();
    },

    // the name of the game, between you and the buttons (smaller, or left out, when there is no room)
    lobbyLogo: function (box, left, right) {
      var G = this.geo, room = Math.min(G.cx - left, right - G.cx) * 2 - 24;
      var logo = this.add.text(G.cx, G.T + 26, 'Little Creature', { fontFamily: LC.FONT, fontSize: '32px', fontStyle: '700',
        color: '#ffdb91', stroke: '#231929', strokeThickness: 6 }).setOrigin(0.5);
      logo.setShadow(0, 3, '#281526', 0, true, true);
      if (logo.width > room) logo.setFontSize(24);
      if (logo.width > room) logo.setVisible(false);
      box.add(logo);
    },

    // left: the story so far, Pelita, and the version
    lobbyLeft: function (box, card) {
      var G = this.geo, self = this, x = G.L + 14, w = G.lw - 28, y = G.top + 16, g = this.add.graphics(), s = card && card.story;
      box.add(g);
      var head = this.lobText(x + w / 2, y, 'SEASON 1  ·  STORY', 13, '#e9b98a');
      g.lineStyle(1, EDGE, 0.8).lineBetween(x, y, x + w / 2 - head.width / 2 - 8, y).lineBetween(x + w / 2 + head.width / 2 + 8, y, x + w, y);
      y += 20;
      var big, small;
      if (!s) { big = 'Chapter 1'; small = 'Little Creature'; }
      else if (s.n) { big = 'Chapter ' + s.n; small = s.name; }
      else { big = 'Season 1 complete'; small = 'Tamat. The farm is yours.'; }
      box.add([head, this.lobIcon(x + 16, y + 18, 'ic_chap', 32)]);
      var t1 = this.lobText(x + 40, y + 8, big, s && !s.n ? 16 : 20, '#ffe6a2', 0, 0.5);
      var t2 = this.lobText(x + 40, y + 21, small, 14, '#f2dcc8', 0, 0);
      if (t2.width > w - 40) t2.setFontSize(12).setWordWrapWidth(w - 40).setLineSpacing(1).setMaxLines(2);
      box.add([t1, t2]);
      y += Math.max(48, 27 + t2.height);
      this.lobBar(g, x, y, w, 8, s ? s.pct / 100 : 0, s && !s.n ? GOLD : 0xf0b85a);
      y += 18;
      box.add([this.lobFit(this.lobText(x, y, s ? (s.n ? s.done + ' of ' + s.total + ' chapters done' : 'All ' + s.total + ' chapters done') : 'Start a farm to begin', 13, '#cdb7c3', 0, 0.5), w - 42),
        this.lobText(x + w, y, s ? s.pct + '%' : '', 13, '#ffd694', 1, 0.5)]);
      y += 18;
      g.lineStyle(1, INNER, 0.9).lineBetween(x, y, x + w, y);
      y += 14;

      // Pelita
      var p = card ? card.pelita : { level: 1, stage: 0, part: 0 };
      box.add(this.add.image(x + 22, y + 24, 'glow').setScale(0.9).setTint(0xb8a8ff).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD));
      var ghost = this.add.image(x + 22, y + 24, this.pelitaTex(p.stage)).setScale(2);
      this.tweens.add({ targets: ghost, y: ghost.y - 3, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      box.add([ghost, this.lobText(x + 50, y + 12, 'Pelita', 18, '#ffe6a2', 0, 0.5),
        this.lobText(x + 50, y + 32, LC.STAGES[p.stage] ? LC.STAGES[p.stage].short : '', 13, '#dcc6d2', 0, 0.5)]);
      y += 54;
      box.add(this.lobText(x, y, 'Lv ' + p.level, 14, '#fbecc8', 0, 0.5));
      this.lobBar(g, x + 44, y - 4, w - 44, 8, p.part, 0xb48cff);
      y += 22;

      // what's new, when the panel has room for it
      var foot = G.bot - 38;
      if (foot - y > 86 && LC.NEWS && LC.NEWS.lines.length && !newsSeen()) {   // read or skipped: it goes, and the tab below still opens it
        g.lineStyle(1, INNER, 0.9).lineBetween(x, y, x + w, y);
        y += 16;
        box.add(this.lobText(x, y, "What's new", 15, '#ffe6a2', 0, 0.5));
        var lines = Math.max(1, Math.floor((foot - y - 18) / 16));
        var body = this.lobText(x, y + 14, LC.NEWS.lines[0].text || String(LC.NEWS.lines[0]), 12, '#dcc6d2', 0, 0)
          .setWordWrapWidth(w).setLineSpacing(2).setMaxLines(Math.min(lines, 6));
        box.add(body);
        this.lobZone(box, x, y - 10, w, body.height + 26, function () { self.openNews(); });
        // v3.84: close every notice at once, without reading. The key for it is Esc
        var sw = 76, skip = this.lobText(x + w - sw / 2, y - 1, 'Skip all', 13, '#fbecc8', 0.5, 0.5), pill = this.add.graphics();
        function paint(on) { pill.clear().fillStyle(on ? 0x7a553f : 0x4a3340, 1).fillRoundedRect(x + w - sw, y - 13, sw, 24, 7).lineStyle(1, on ? 0xffd694 : EDGE, 1).strokeRoundedRect(x + w - sw, y - 13, sw, 24, 7); }
        paint(false);
        box.add([pill, skip]);
        this.lobZone(box, x + w - sw - 10, y - 26, sw + 22, 48, function () { self.skipNotices(); }, paint);
      }
      box.add(this.lobText(x, G.bot - 12, LC.Update.versionLine(), 11, '#9d8aa8', 0, 1).setWordWrapWidth(w));
    },

    // right: your farms
    lobbyRight: function (box) {
      var G = this.geo, self = this, x = G.R - G.rw + 12, w = G.rw - 24, y = G.top + 16, n = LC.SAVE_SLOTS, last = LC.State.lastSlot();
      box.add([this.lobText(x + 2, y, 'Your farms', 18, '#ffdb91', 0, 0.5), this.lobText(x + w - 2, y, n + ' slots', 13, '#b9a3b3', 1, 0.5)]);
      y += 20;
      var rowH = 62, gap = 7, room = G.bot - 34 - y, fit = Math.max(1, Math.floor((room + gap) / (rowH + gap)));
      var show = n <= fit ? n : fit - 1, start = Math.max(0, Math.min(this.farm - show, n - show));
      for (var k = 1; k <= show; k++) (function (slot) {
        var c = LC.slotCard(slot), on = slot === self.farm, g = self.add.graphics(), top = y;
        g.fillStyle(on ? ROW_ON : ROW, 1).fillRoundedRect(x, top, w, rowH, 8);
        g.lineStyle(on ? 2 : 1, on ? GOLD : 0x584458, 1).strokeRoundedRect(x, top, w, rowH, 8);
        box.add(g);
        var ghost = self.add.image(x + 24, top + rowH / 2 + 1, c ? self.pelitaTex(c.pelita.stage) : 'ghost_0_sleepy').setScale(2);
        if (!c) ghost.setAlpha(0.35);
        box.add(ghost);
        box.add(self.lobText(x + 50, top + 14, 'Slot ' + slot, 17, on ? '#ffe6a2' : '#f4ddc4', 0, 0.5));
        if (c) {
          box.add(self.lobText(x + w - 10, top + 14, 'Day ' + c.day, 13, '#e9b98a', 1, 0.5));
          var ch = c.story.n ? 'Chapter ' + c.story.n : 'Season 1 done';
          box.add(self.lobFit(self.lobText(x + 50, top + 32, ch + '  ·  Lv ' + c.me.level, 13, '#e6d2dc', 0, 0.5), w - 58));
          box.add(self.lobFit(self.lobText(x + 50, top + 48, comma(c.kepeng) + ' kepeng' + (slot === last ? '  ·  last played' : ''), 12, '#a891a6', 0, 0.5), w - 58));
        } else {
          box.add(self.lobText(x + 50, top + 32, 'Empty', 13, '#a891a6', 0, 0.5));
          box.add(self.lobFit(self.lobText(x + 50, top + 48, 'Start a farm here', 12, '#8c7790', 0, 0.5), w - 58));
        }
        self.lobZone(box, x, top, w, rowH, function () { self.pickFarm(slot); });
        y += rowH + gap;
      })(start + k);
      if (show < n) {
        var g = this.add.graphics();
        g.fillStyle(ROW, 1).fillRoundedRect(x, y, w, 34, 8).lineStyle(1, 0x584458, 1).strokeRoundedRect(x, y, w, 34, 8);
        box.add([g, this.lobText(x + w / 2, y + 17, 'All ' + n + ' farms…', 15, '#f4ddc4')]);
        this.lobZone(box, x, y, w, 34, function () { self.slotMenu('load'); });
      }
      box.add(this.lobText(x + w / 2, G.bot - 18, this.touch ? 'Tap a farm, then Story' : '↑ ↓ pick a farm  ·  Enter play', 12, '#a891a6'));
    },
    pickFarm: function (n) {
      n = ((n - 1 + LC.SAVE_SLOTS) % LC.SAVE_SLOTS) + 1;
      if (n === this.farm) { if (this.menuMode === 0) this.playMode(); return; }   // a second tap plays it
      this.farm = n;
      LC.Audio.tap();
      this.refreshLobby();
    },

    // ------------------------------------------------------------------ the big mode button
    buildCarousel: function (lob) {
      var G = this.geo, self = this, w = Math.min(330, G.c1 - G.c0 - 110), h = 56, y = G.btnY, cx = G.cx;
      var glow = this.add.image(cx, y, 'glow').setScale(w / 40, 1.5).setTint(0xffc46b).setAlpha(0.3).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: glow, alpha: 0.12, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      var g = this.add.graphics(), bx = cx - w / 2, by = y - h / 2;
      g.fillStyle(0x120c1a, 0.5).fillRoundedRect(bx + 3, by + 6, w, h, 12);
      g.fillStyle(0x6a4632, 1).fillRoundedRect(bx, by, w, h, 12);
      g.fillStyle(0x8a5c3e, 1).fillRoundedRect(bx + 3, by + 3, w - 6, h / 2 - 3, { tl: 9, tr: 9, bl: 2, br: 2 });
      g.lineStyle(3, GOLD, 1).strokeRoundedRect(bx, by, w, h, 12);
      g.lineStyle(1, 0xffefc4, 0.55).strokeRoundedRect(bx + 6, by + 6, w - 12, h - 12, 8);
      this.modeIcon = this.add.image(bx + 32, y, 'ic_chap');
      this.modeLabel = this.add.text(cx + 14, y, '', { fontFamily: LC.FONT, fontSize: '26px', fontStyle: '700', color: '#ffe6a2', stroke: '#2a1a12', strokeThickness: 5 }).setOrigin(0.5);
      this.modeCap = this.lobText(cx, G.capY, '', 15, '#f2dcc8');
      this.modeW = w;
      lob.add([glow, g, this.modeIcon, this.modeLabel, this.modeCap]);
      this.lobZone(lob, bx, by, w, h, function () { self.playMode(); }, function (on) { g.setAlpha(on ? 0.88 : 1); });
      [-1, 1].forEach(function (dir) {
        var ax = cx + dir * (w / 2 + 30), a = self.add.graphics();
        a.fillStyle(0x120c1a, 0.35).fillCircle(ax + 1, y + 3, 21);
        a.fillStyle(PANEL, 0.96).fillCircle(ax, y, 21);
        a.lineStyle(2, GOLD, 1).strokeCircle(ax, y, 21);
        a.fillStyle(GOLD, 1).fillTriangle(ax + dir * 8, y, ax - dir * 5, y - 10, ax - dir * 5, y + 10);
        lob.add(a);
        self.lobZone(lob, ax - 22, y - 22, 44, 44, function () { self.turnMode(dir); });
      });
    },
    renderMode: function () {
      if (!this.modeLabel) return;
      var m = MODES[this.menuMode], c = this.card, cap;
      this.modeIcon.setTexture(m.icon).setScale(Math.max(1, Math.round(28 / Math.max(this.modeIcon.width, this.modeIcon.height))));
      this.modeLabel.setText(m.label).setFontSize(26);
      if (this.modeLabel.width > this.modeW - 84) this.modeLabel.setFontSize(21);
      if (m.key === 'story') cap = c ? 'Continue Slot ' + c.n + (c.story.n ? '  ·  Chapter ' + c.story.n : '  ·  Season 1 complete') : 'Start a new farm in Slot ' + this.farm;
      else if (m.key === 'arena') cap = 'Duel 1v1, or play 5v5 with bots';
      else cap = 'Share your farm with friends, or join theirs';
      this.modeCap.setText(cap);
    },
    turnMode: function (dir) {
      this.menuMode = (this.menuMode + dir + MODES.length) % MODES.length;
      try { localStorage.setItem(MODE_KEY, String(this.menuMode)); } catch (e) { /* storage blocked */ }
      LC.Audio.tap();
      this.renderMode();
      this.modeLabel.setScale(1, 0.6);
      this.tweens.add({ targets: this.modeLabel, scaleY: 1, duration: 160, ease: 'Back.Out' });
    },
    playMode: function () {
      if (this.starting || this.editor || this.newsBox || this.inSlots) return;
      var m = MODES[this.menuMode].key;
      if (m === 'story') { if (this.card) this.begin(this.farm); else this.begin(this.farm, true); }
      else if (m === 'arena') { LC.Audio.tap('go'); LC.ArenaLobby.open(); }
      else { LC.Audio.tap('go'); this.openLobby(); }
    },

    // ------------------------------------------------------------------ the tabs along the bottom
    buildTabs: function (lob) {
      var G = this.geo, self = this, x = G.L, w = G.R - G.L, y = G.tabY, h = G.B - G.tabY, g = this.add.graphics();
      g.fillStyle(0x120c1a, 0.35).fillRoundedRect(x + 3, y + 5, w, h, 12);
      g.fillStyle(PANEL, 0.95).fillRoundedRect(x, y, w, h, 12);
      g.lineStyle(2, EDGE, 0.9).strokeRoundedRect(x, y, w, h, 12);
      var hl = this.add.graphics();
      lob.add([g, hl]);
      var has = LC.State.hasSave();
      var tabs = [
        { icon: 'ic_comp', label: 'Character', key: 'C', fn: function () { self.openCharacter(); } },
        { icon: 'ic_sun', label: 'New Farm', key: 'N', fn: function () { LC.Audio.tap(); self.slotMenu('new'); } },
        { icon: 'ic_load', label: 'Load Farm', key: 'L', off: !has, fn: function () { if (has) { LC.Audio.tap(); self.slotMenu('load'); } else LC.Audio.tap('error'); } },
        { icon: 'ic_joy', label: 'Friends', key: 'K', friends: true, fn: function () { self.openFriends(); } },   // v3.46 (K: kawan)
        { icon: 'ic_note', label: "What's New", key: '', news: true, fn: function () { self.openNews(); } }
      ];
      var tw = w / tabs.length;
      tabs.forEach(function (t, i) {
        var tx = x + tw * i, mid = tx + tw / 2, cy = y + h / 2;
        if (i) g.lineStyle(1, 0x4a3a50, 1).lineBetween(tx, y + 10, tx, y + h - 10);
        var ic = self.lobIcon(0, cy, t.icon, 24), lb = self.lobText(0, cy, t.label, 17, t.off ? '#8c7790' : '#f4ddc4', 0, 0.5);
        var key = !self.touch && t.key ? self.lobText(0, cy, t.key, 12, '#a891a6', 0, 0.5) : null;
        var total = 30 + lb.width + (key ? 10 + key.width + 8 : 0), sx = mid - total / 2;
        ic.setX(sx + 12).setAlpha(t.off ? 0.5 : 1); lb.setX(sx + 30);
        lob.add([ic, lb]);
        if (key) {
          key.setX(sx + 30 + lb.width + 14);
          g.lineStyle(1, 0x6b5470, 1).strokeRoundedRect(key.x - 5, cy - 9, key.width + 10, 18, 4);
          lob.add(key);
        }
        if (t.news) { self.newsDot = self.add.circle(sx + 22, cy - 11, 5, 0xe0483e).setStrokeStyle(1, 0x1a1220).setVisible(!newsSeen()); lob.add(self.newsDot); }
        if (t.friends) {   // how many friends are online
          self.friendDot = self.add.circle(sx + 22, cy - 11, 8, 0x4cc46a).setStrokeStyle(1, 0x1a1220).setVisible(false);
          self.friendNum = self.lobText(sx + 22, cy - 11, '', 11, '#ffffff').setStroke('#1a1220', 2).setVisible(false);
          self.friendShown = -1;
          lob.add([self.friendDot, self.friendNum]);
        }
        self.lobZone(lob, tx, y, tw, h, t.fn, function (on) {
          hl.clear();
          if (on && !t.off) hl.fillStyle(0x3a2b48, 1).fillRoundedRect(tx + 4, y + 4, tw - 8, h - 8, 8);
        });
      });
    },

    openFriends: function () {
      if (this.starting || this.editor || this.newsBox || this.inSlots || !LC.FriendsUI) return;
      LC.FriendsUI.open();
    },
    updateFriendBadge: function () {
      if (!this.friendDot || !this.friendDot.active || !LC.Friends) return;
      var n = LC.Friends.onlineCount();
      if (n === this.friendShown) return;
      this.friendShown = n;
      this.friendDot.setVisible(n > 0);
      this.friendNum.setVisible(n > 0).setText(n > 9 ? '9+' : String(n));
    },

    // ------------------------------------------------------------------ keys
    lobbyKey: function (ev) {
      var c = ev.code;
      if (c === 'KeyK') { this.openFriends(); return; }
      if (c === 'ArrowLeft' || c === 'KeyA') this.turnMode(-1);
      else if (c === 'ArrowRight' || c === 'KeyD') this.turnMode(1);
      else if (c === 'ArrowUp' || c === 'KeyW') { this.farm = ((this.farm - 2 + LC.SAVE_SLOTS) % LC.SAVE_SLOTS) + 1; LC.Audio.tap(); this.refreshLobby(); }
      else if (c === 'ArrowDown' || c === 'KeyS') { this.farm = (this.farm % LC.SAVE_SLOTS) + 1; LC.Audio.tap(); this.refreshLobby(); }
      else if (c === 'Enter' || c === 'Space' || c === 'KeyE') this.playMode();
      else if (c === 'Escape') this.skipNotices();
      else if (c === 'KeyC') this.openCharacter();
      else if (c === 'KeyN') { LC.Audio.tap(); this.slotMenu('new'); }
      else if (c === 'KeyL') { if (LC.State.hasSave()) { LC.Audio.tap(); this.slotMenu('load'); } else LC.Audio.tap('error'); }
      else if (c === 'KeyM') this.toggleMusic();
      else if (c === 'KeyF' && LC.canFullscreen()) LC.toggleFullscreen();
      else if (c === 'KeyU' && LC.Update.newer()) this.getUpdate();
    },

    // ------------------------------------------------------------------ What's New
    // v3.84: away with every notice, read or not: the note, its red dot, and the news of a newer version
    skipNotices: function () {
      if (this.newsBox || newsSeen() && !this.updBox) return;
      LC.Audio.tap();
      readNews();
      if (this.updBox) this.closeUpdate();
      this.refreshLobby();
    },
    openNews: function () {
      if (this.newsBox || this.editor || this.starting) return;
      LC.Audio.tap();
      var many = !newsSeen() && LC.NEWS.lines.length > LC.NEWS.newest;   // more than one update that they have not seen
      readNews();   // opened counts as read, so nobody has to scroll to the end
      this.refreshLobby();
      var self = this, W = this.scale.width, H = this.scale.height, bw = Math.min(680, W - 48), bh = Math.min(480, H - 40);
      var m = this.newsBox = this.add.container(W / 2, H / 2).setDepth(80);
      m.add(this.add.rectangle(0, 0, W, H, 0x151025, 0.76).setInteractive().on('pointerdown', function () { self.closeNews(); }));
      var g = this.add.graphics();
      this.menuFrame(g, -bw / 2, -bh / 2, bw, bh);
      m.add([g, this.add.zone(0, 0, bw, bh).setInteractive(), this.menuText(0, -bh / 2 + 38, "What's New", 30, '#ffdb91')]);
      var vx = -bw / 2 + 34, vy = -bh / 2 + 70, vw = bw - 68, vh = bh - 140, list = this.add.container(0, 0), y = 0;
      (LC.NEWS.lines || []).forEach(function (l, i) {
        var t = self.lobText(vx + 18, vy + y, l.text || String(l), 15, i ? '#e6d2dc' : '#fbecc8', 0, 0).setWordWrapWidth(vw - 24).setLineSpacing(3);
        list.add([self.add.circle(vx + 6, vy + y + 9, 3, i ? 0xa47a62 : 0xffd694), t]);
        y += t.height + 12;
      });
      m.add(list);
      var shape = this.make.graphics({ add: false });
      shape.fillStyle(0xffffff).fillRect(W / 2 + vx, H / 2 + vy, vw, vh);
      list.setMask(shape.createGeometryMask());
      this.newsScroll = { list: list, max: Math.max(0, y - vh), shape: shape };
      this.editorButton(m, 0, bh / 2 - 38, 170, many ? 'Close all' : 'Close', function () { self.closeNews(); }, true);
      this.cross(g, bw / 2 - 40, -bh / 2 + 40, 8, 0xfbecc8);
      m.add(this.add.zone(bw / 2 - 40, -bh / 2 + 40, 56, 56).setInteractive({ useHandCursor: true }).on('pointerdown', function () { self.closeNews(); }));
      var drag = null;
      this.input.on('wheel', this.newsWheel = function (p, o, dx, dy) { self.scrollNews(dy * 0.6); });
      this.input.on('pointermove', this.newsMove = function (p) {
        if (!p.isDown) { drag = null; return; }
        if (drag !== null) self.scrollNews(drag - p.y);
        drag = p.y;
      });
    },
    scrollNews: function (by) {
      var s = this.newsScroll;
      if (!s) return;
      s.list.y = Math.max(-s.max, Math.min(0, s.list.y - by));
    },
    closeNews: function () {
      if (!this.newsBox) return;
      this.input.off('wheel', this.newsWheel); this.input.off('pointermove', this.newsMove);
      this.newsScroll.shape.destroy();
      this.newsBox.destroy();
      this.newsBox = null; this.newsScroll = null;
      LC.Audio.tap();
    },

    // ------------------------------------------------------------------ Nenek's farm on a floating island
    // Drawn at 1:1 (16 px tiles) and zoomed as a whole, so it keeps the game's pixel look.
    buildIsland: function (lob) {
      var G = this.geo, self = this, top = G.top - 6, bottom = G.capY - 20;
      var k = Math.min((G.c1 - G.c0) / 270, (bottom - top) / 272);
      k = Math.max(1, Math.min(3.5, Math.floor(k * 4) / 4));
      var isl = this.island = this.add.container(G.cx, Math.round((top + bottom) / 2 - 14 * k)).setScale(k);
      lob.add(isl);
      this.tweens.add({ targets: isl, y: isl.y - 4, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.islandTexture();
      var things = [];
      function put(key, x, y, o) {
        if (!self.textures.exists(key)) return null;
        var im = (o && o.sprite ? self.add.sprite(x, y, key) : self.add.image(x, y, key)).setOrigin(0.5, 1);
        if (o && o.flip) im.setFlipX(true);
        things.push(im);
        return im;
      }
      // floating rocks beside it
      [[-140, 62, 0], [138, 104, 900], [-118, 132, 400]].forEach(function (r) {
        var rock = self.add.image(r[0], r[1], 'rock');
        self.tweens.add({ targets: rock, y: r[1] - 5, duration: 1900, yoyo: true, repeat: -1, delay: r[2], ease: 'Sine.easeInOut' });
        isl.add(rock);
      });
      isl.add(this.add.image(-124, -80, 'lobby_island').setOrigin(0));
      // the waterfall off the east edge
      var fall = this.add.graphics();
      fall.fillStyle(0x6fb2e0, 0.75).fillRect(112, -25, 5, 50);
      fall.fillStyle(0x9fd8ff, 0.5).fillRect(113, 25, 3, 90);
      fall.fillStyle(0xd9f2ff, 0.8).fillRect(113, -25, 1, 44);
      isl.add(fall);
      for (var i = 0; i < 7; i++) {
        var drop = this.add.rectangle(113 + (i % 3), -22, 1 + (i % 2), 4 + (i % 3) * 2, i % 2 ? 0xd9f2ff : 0x9fd8ff, 0.9);
        this.tweens.add({ targets: drop, y: 150, alpha: 0, duration: 1100 + i * 90, repeat: -1, delay: i * 160, ease: 'Quad.easeIn' });
        isl.add(drop);
      }
      // the farm
      put('palm_f', -100, -6, { flip: true });
      put('house', -48, -26);
      put('well', -94, 22);
      put('spirit_house', 20, -22);
      put('torch_on', 36, -18);
      put('palm', 92, 32);
      put('banana', -70, 52);
      put('bush', 64, 50); put('bush', -10, 66); put('bush', 96, 8);
      put('rock', -30, 62); put('rock', 76, 44);
      var crops = ['crop_padi_3', 'crop_jagung_3', 'crop_cili_3', 'crop_tembikai_3'];
      for (var c = 0; c < 4; c++) for (var r = 0; r < 2; r++) put(crops[c], 16 * c, 25 + 16 * r);
      var me = this.islandMe = put('pl_down_0', -24, 34);
      this.showAvatar(me, LC.Avatar.saved());
      this.lobChicks = [];
      [[14, 56], [40, 50]].forEach(function (p) {
        var ch = put('chicken_0', p[0], p[1], { sprite: true });
        if (!ch) return;
        if (self.anims.exists('chicken_peck')) ch.play({ key: 'chicken_peck', startFrame: Math.floor(Math.random() * 3) });
        self.lobChicks.push({ img: ch, tx: p[0], ty: p[1], wait: Math.random() * 2 });
      });
      things.sort(function (a, b) { return a.y - b.y; });
      isl.add(things);
      // Pelita over the farm
      var shadow = this.add.ellipse(6, -2, 16, 5, 0x120c1a, 0.25);
      var glow = this.add.image(6, -96, 'glow').setScale(1.6).setTint(0xb8a8ff).setAlpha(0.55).setBlendMode(Phaser.BlendModes.ADD);
      var pel = this.islandPelita = this.add.image(6, -88, this.pelitaTex(2)).setOrigin(0.5, 1);
      isl.add([shadow, glow, pel]);
      this.tweens.add({ targets: [pel, glow], y: '-=6', duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: shadow, scaleX: 0.8, alpha: 0.15, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      var hop = this.add.zone(-6, -116, 24, 30).setOrigin(0).setInteractive({ useHandCursor: true });
      hop.on('pointerdown', function () {
        LC.Audio.init(); LC.Audio.sfx('chime');
        self.tweens.add({ targets: pel, angle: 360, duration: 500, ease: 'Back.Out', onComplete: function () { pel.setAngle(0); } });
      });
      isl.add(hop);
    },
    // the lawn (tiles cut to an oval), the cliff and the rock under it, the pond and the stream: one canvas
    islandTexture: function () {
      var key = 'lobby_island', W = 248, H = 250, CX = 124, CY = 80, A = 120, BV = 70, TI = LC.Art.TI;
      if (this.textures.exists(key)) this.textures.remove(key);
      var tex = this.textures.createCanvas(key, W, H), ctx = tex.getContext(), src = this.textures.get('tiles').getSourceImage();
      var MAP = ['ggggggggggggggg', 'ggggggggggggggg', 'ggggggggggggggg', 'ggggpgggggggggg', 'ggggpgggggggggg',
        'ggggpggttttgggg', 'ggggpggttttgggg', 'ggggpgggggggggg', 'ggggpgggggggggg'];
      for (var r = 0; r < MAP.length; r++) for (var c = 0; c < 15; c++) {
        var ch = MAP[r][c], idx = ch === 'p' ? TI.PATH : ch === 't' ? TI.TILLED : TI['G' + Math.floor(hash(c, r) * 4)];
        ctx.drawImage(src, idx * 16, 0, 16, 16, 4 + c * 16, 10 + r * 16, 16, 16);
      }
      var img = ctx.getImageData(0, 0, W, H), d = img.data;
      function set(x, y, hex, a) {
        if (x < 0 || y < 0 || x >= W || y >= H) return;
        var i = (y * W + x) * 4, n = parseInt(hex.slice(1), 16);
        d[i] = n >> 16; d[i + 1] = (n >> 8) & 255; d[i + 2] = n & 255; d[i + 3] = a === undefined ? 255 : a;
      }
      function inside(x, y) { var dx = (x + 0.5 - CX) / A, dy = (y + 0.5 - CY) / BV; return dx * dx + dy * dy <= 1; }
      var x, y;
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
        if (!inside(x, y)) { d[(y * W + x) * 4 + 3] = 0; continue; }
        if (!inside(x, y - 1) || !inside(x, y - 2)) set(x, y, '#9bd567');   // a bright rim along the top
      }
      // the pond and the stream that runs off the east edge
      for (y = 16; y < 58; y++) for (x = 150; x < 216; x++) {
        var px = (x - 184) / 26, py = (y - 36) / 14, e = px * px + py * py;
        if (e <= 1) set(x, y, e > 0.72 ? '#2c5b85' : (y + (x >> 2)) % 7 === 0 ? '#7cc0ea' : '#3f7fb5');
        else if (e <= 1.22) set(x, y, '#b8a27a');
      }
      for (x = 206; x < 248; x++) {
        var sy = Math.round(40 + (x - 206) * 0.4);
        for (y = sy - 2; y <= sy + 2; y++) if (inside(x, y)) set(x, y, y === sy - 2 ? '#7cc0ea' : '#3f7fb5');
        if (inside(x, sy + 3)) set(x, sy + 3, '#b8a27a');
      }
      // the cliff and the rock, one column of pixels at a time (lit from the left)
      for (x = 0; x < W; x++) {
        var dx = (x + 0.5 - CX) / A;
        if (Math.abs(dx) >= 1) continue;
        var y0 = Math.floor(CY + BV * Math.sqrt(1 - dx * dx));
        var depth = Math.round(14 + 66 * Math.pow(1 - Math.pow(Math.abs(dx), 1.5), 1.3) + Math.sin(x * 0.9) * 1.5 + Math.sin(x * 0.31) * 3 + (hash(x, 3) < 0.12 ? 5 : 0));
        var shade = dx > 0.45 ? 2 : dx > -0.25 ? 1 : 0;
        for (y = y0; y < y0 + depth && y < H; y++) {
          var t = y - y0, col;
          if (t < 2) col = hash(x, y) < 0.5 ? '#4f8a38' : '#35602a';
          else if (t < 12) col = (t + (x >> 3)) % 5 === 0 ? ['#7a4c32', '#6c432c', '#5c3826'][shade] : ['#9a6844', '#8a5a3a', '#74492f'][shade];
          else if (y >= y0 + depth - 2) col = '#241a28';
          else if (hash(x, y) < 0.06) col = '#6d5868';
          else if (hash(y, x) < 0.05) col = '#2c2032';
          else col = t > depth * 0.62 ? ['#45334a', '#3a2b3f', '#2f2335'][shade] : ['#5a4458', '#4c394c', '#3f2f41'][shade];
          set(x, y, col);
        }
        if (hash(x, 9) < 0.05 && Math.abs(dx) < 0.8) for (var k = 0; k < 3 + Math.floor(hash(x, 7) * 8); k++) set(x, y0 + depth + k, '#5e4630');
        if (hash(x, 11) < 0.25) set(x, y0 + 2 + Math.floor(hash(x, 13) * 3), '#4f8a38');   // grass hanging over the edge
      }
      ctx.putImageData(img, 0, 0);
      tex.refresh();
    },
    // the hens on the island wander about and peck
    updateChicks: function (dt) {
      (this.lobChicks || []).forEach(function (c) {
        var im = c.img;
        if (!im.active) return;
        var dx = c.tx - im.x, dy = c.ty - im.y, dist = Math.hypot(dx, dy);
        if (dist < 0.5) {
          c.wait -= dt;
          if (c.wait > 0) return;
          c.tx = Math.random() * 50; c.ty = 48 + Math.random() * 12; c.wait = 1 + Math.random() * 3;
          im.setFlipX(c.tx < im.x);
          if (im.play && im.scene.anims.exists('chicken_walk')) im.play('chicken_walk');
          return;
        }
        var step = Math.min(dist, 14 * dt);
        im.x += dx / dist * step; im.y += dy / dist * step;
        if (Math.hypot(c.tx - im.x, c.ty - im.y) < 0.5 && im.play && im.scene.anims.exists('chicken_peck')) im.play('chicken_peck');
      });
    }
  });

  // What's new (this file loads after hit-feel.js, so its note comes first)
  var old = LC.NEWS, prev = 'v3.45-home-screen', NOTES = ['v3.46-friends', 'v3.51-meal', 'v3.53-lima-pendekar', 'v3.54-combat-feel', 'v3.55-tower-powers', 'v3.56-towers-fall', 'v3.57-two-worlds', 'v3.58-songs', 'v3.59-mvp', 'v3.60-sang-murai', 'v3.61-item-levels', 'v3.62-flowing-fighters', 'v3.63-stand-together', 'v3.64-commanders', 'v3.65-commanders-friends', 'v3.66-murai-commanders', 'v3.67-harimau-cahaya', 'v3.68-kraken', 'v3.69-day-and-night', 'v3.69.1-harder-hits', 'v3.70-budak-kampung', 'v3.71-badang-leaps', 'v3.72-over-the-trees', 'v3.73-healing-tower', 'v3.74-tower-heals-itself', 'v3.75-tap-attack', 'v3.76-bangkit', 'v3.77-lightning-crown', 'v3.78-armour', 'v3.78.1-stronger-armour', 'v3.79-aura-guide', 'v3.80-rebah-dua', 'v3.81-titian-pelangi', 'v3.82-story-art', 'v3.83-pusaran', 'v3.84-own-hero', 'v3.85-this-is-you', 'v3.86-mvp-badges', 'v3.87-replay', 'v3.88-commander-strikes', 'v3.91-painted-heroes', 'v3.91.1-pixel-heroes', 'v3.92-balance', 'v3.93-deadly-blows', 'v3.94-rainbow-sekawan', 'v3.95-loading', 'v3.98-tanggang', 'v3.99-story-people', 'v3.100-laskar', 'v3.102-no-time-limit', 'v3.105-run-bonus', 'v3.109-kedai', 'v3.110-fair-mvp', 'v3.111-attack-order', 'v3.112-across-the-map', 'v3.113-ketupat-serbu', 'v3.114-crowd-calls', 'v3.114.1-semaun'], seen;   // oldest first
  try { seen = localStorage.getItem('littleCreature.newsSeen'); } catch (e) { /* storage blocked */ }
  var at = NOTES.indexOf(seen), caughtUp = at >= 0;
  function read(id) { return at >= NOTES.indexOf(id); }   // this note, or a later one, has been read
  LC.NEWS = { id: NOTES[NOTES.length - 1], newest: 2, lines: [
    { text: 'Awang Semaun is tougher in Lima Pendekar: about 5% more health, so all twenty heroes are closer in strength again.' },
    { text: 'Playing with friends? Everyone in the room needs this update.' }
  ].concat(read('v3.114-crowd-calls') ? [] : [   // newest: how many lines are about this version
    { text: '✦ The crowd knows your name! ✦  In Lima Pendekar the people in the stands call a hurt hero every 2 and a half minutes: "Hang Tuah, come closer!" Follow the arrows to their stand, and they throw you a Ketupat that heals.' },
    { text: 'Playing with friends? Everyone in the room needs this update.' }
  ]).concat(read('v3.113-ketupat-serbu') ? [] : [
    { text: '✦ Food from the crowd! ✦  In Lima Pendekar the Commander can ask the crowd to throw Ketupat. Walk over one and you heal. An enemy can steal it, but it does them very little good.' },
    { text: 'SERBU! At night the Commander sends the spirits rushing at the enemy heroes near them: sea spirits for the River, zombies for the Rimba. Run, fight, or hide in a bush!' },
    { text: 'Playing with friends? Everyone in the room needs this update.' }
  ]).concat(read('v3.112-across-the-map') ? [] : [
    { text: '✦ Across the whole 5v5 map! ✦  Hang Tuah can save a teammate. Semaun can leap to a weak enemy. Pak Damit can fire across the field.' },
    { text: 'Hold the ultimate and choose on the small map. On PC press R and click. Tap or use Shift + R for an automatic choice.' },
    { text: 'Playing with friends? Everyone in the room needs this update.' }
  ]).concat(read('v3.111-attack-order') ? [] : [
    { text: '✦ Pick your fights in Lima Pendekar! ✦  Attack move now goes for the enemy hero with the least health first. On touch, tap a monster again to stay on it when a hero comes close.' }
  ]).concat(read('v3.110-fair-mvp') ? [] : [
    { text: '✦ A fairer MVP in Lima Pendekar! ✦  Knockouts, helps, falls and the manik you earn now decide most of it, and the MVP page shows all four. Healing, holding and taking blows still help.' }
  ]).concat(read('v3.109-kedai') ? [] : [
    { text: '✦ The new KEDAI of Lima Pendekar! ✦  The shop opens in the middle of the screen with what suits your hero. Counters shows what helps against the enemy team, and why.' },
    { text: 'BALIK now shows its four seconds in a bar, and carries you home in a column of light in the colour of your aura. The ground where you stood keeps the burnt mark for 30 seconds.' },
    { text: 'On a computer, RIGHT-CLICK to walk and to attack, and press Q, W and R for your skills. Your hero lives in a house, your skills ride on a boat, and the market stall sells your items. Press Esc and choose Movement if you like WASD better.' },
    { text: 'On a phone that can vibrate, you feel the heavy blows of the 5v5. Switch it on or off in the menu of the match.' }
  ]).concat(read('v3.105-run-bonus') ? [] : [
    { text: '✦ Knock out more than one! ✦  In Lima Pendekar, Rebah Dua now pays 50 manik extra, Rebah Tiga 100, Rebah Empat 150, and Sapu Gelanggang 200.' }
  ]).concat(read('v3.102-no-time-limit') ? [] : [
    { text: '✦ No more time limit in Lima Pendekar! ✦  A Tiang Seri falls only when somebody brings it down. Before, the match stopped at 13:00 and one of them collapsed by itself.' },
    { text: 'At 12:00 comes the LAST NIGHT: broken armour stays broken, and the towers crumble a little more every minute. Finish it, or hold on and turn it around!' },
    { text: 'And every match now ends with the replay of its last 10 seconds. Friends all need this new version to play together.' }
  ]).concat(read('v3.100-laskar') ? [] : [
    { text: '✦ New laskar march in Lima Pendekar! ✦  Lances, blowpipes and the strong Laskar Perkasa are drawn anew, like the heroes. River wears teal, Rimba wears red.' },
    { text: 'Meet the ARCHER, the new laskar in every wave. Their arrows fly further than any blowpipe, but they fall quickly.' },
    { text: 'Walk with your laskar! When no hero of their team is near a tower, they do only HALF the harm to it. A small shield beside the health of the tower tells you.' },
    { text: 'Awang Semaun, Sang Kancil and Pelita are a little tougher, and Puteri Bongsu heals a little less.' },
    { text: 'Playing with friends? Everyone needs this new version. And in the story, the rowers, the boat sellers and the last few faces are drawn anew too.' }
  ]).concat(read('v3.99-story-people') ? [] : [
    { text: '✦ The story looks like Lima Pendekar now! ✦  You, Nenek, every villager and everybody you meet in Chapters 1 to 20 are drawn anew, in the same style as the twenty heroes.' },
    { text: 'Everybody has something of their own: Pak Mat his rod, Abang Zul his wrench, Cik Siti her basket. And you have new moves for digging, watering, mining, fishing, silat and riding.' },
    { text: 'The two Commanders of Lima Pendekar, Nakhoda Idris and Panglima Jelutong, are drawn anew too.' }
  ]).concat(read('v3.98-tanggang') ? [] : [
    { text: '✦ Si Tanggang has come home, a Malay nakhoda of the year 1800! ✦  A folded tengkolok with a branch of coral, a velvet baju sikap, a songket samping with a keris, and a brass teropong that shoots coral.' },
    { text: 'Jadi Batu is new: he turns to stone, heals, and nobody can attack him. Watch the cracks glow: then the stone EXPLODES and hurts every enemy around him!' },
    { text: 'The ghost of Si Tanggang in the story wears the same clothes.' },
    { text: 'In Lima Pendekar, sword cuts now leave an arc that follows the blade, spells trace a bright crescent, and shots kick back and whistle past.' },
    { text: 'Playing with friends? Everyone needs this new version.' }
  ]).concat(read('v3.95-loading') ? [] : [
    { text: '✦ See how far it is! ✦  Gelanggang Rimba and Lima Pendekar now open with a loading page: Pelita flies along the bar, the percentage climbs, and every ten percent rings a higher note.' },
    { text: 'Buttons on the home screen and before a match have a new, clearer sound.' }
  ]).concat(read('v3.94-rainbow-sekawan') ? [] : [
    { text: '✦ A fourth aura: the RAINBOW! ✦  In Lima Pendekar, win your small game a fourth time. Seven colours, and every attribute grows!' },
    { text: 'Kudin, Leman & Sani now take turns: Kudin is the Tank, Leman the Fighter and Sani the Mage. Switch in the middle of a fight with Z and X, or tap their faces.' },
    { text: 'Their ultimate: all three strike at the same moment, and then fight beside you for five seconds.' },
    { text: 'Playing with friends? Everyone needs this new version.' }
  ]).concat(read('v3.93-deadly-blows') ? [] : [
    { text: '✦ Every blow now looks stronger! ✦  Swings tear apart, and each hero throws pieces of their own: petals, stones, feathers, sea spray.' },
    { text: 'Tap to the finishing blow and it bursts, lights up the ground and breaks it. Every ultimate opens its own great shape: look at them at night!' },
    { text: 'In the story, your parang, keris, spear and axe tear the air the same way.' }
  ]).concat(read('v3.92-balance') ? [] : [
    { text: '✦ Lima Pendekar: all twenty heroes are balanced again! ✦  Stronger now: Hang Tuah, Awang Semaun, Kesuma, Si Tanggang, Maya, Si Kelam, Sang Kancil and Pelita. The strongest ones wait a little longer between skills.' },
    { text: 'Playing with friends? Everyone needs this new version.' }
  ]).concat(read('v3.91.1-pixel-heroes') ? [] : [
    { text: '✦ The heroes are back in pixel art! \u2726  Look for Badang\'s raised fist, Sejinjang\'s two-handed grip and Maya\'s laugh in the story and Lima Pendekar.' },
    { text: '✦ Twelve heroes from the story join Lima Pendekar! ✦  Now there are twenty to choose from, and you need not unlock anybody.' },
    { text: 'To the front: Hang Tuah, Laksamana Kebo Taruna and Puteri Sejinjang. From afar: Pak Damit, the little Naga, Si Tanggang and Maya, whose laugh makes them run.' },
    { text: 'For your friends: Puteri Santubong, Puteri Gunung Ledang and Puteri Bongsu. Full of tricks: Si Kelam, and Kudin, Leman and Sani, three friends who fight as one hero.' },
    { text: 'When the clock runs out, the main tower of the losing side now comes down before your eyes, for heroes and Commanders.' },
    { text: 'All the new skills work in My Hero too: press Change beside a skill.' }
  ]).concat(read('v3.88-commander-strikes') ? [] : [
    { text: '✦ New in Lima Pendekar: Commanders hit harder! ✦  Drop the ship\'s guns or durians on an enemy hero under 25% health and they are knocked out at once. It pays 60 bekal!' },
    { text: 'Your own towers and strikes now earn more bekal for every laskar they stop. And when you order a repair, Pak Mat and Jah run to that tower with their hammers.' },
    { text: 'Playing a hero? Under 25% health, stay off the marked ground! Playing with friends? Everyone needs this new version.' }
  ]).concat(read('v3.87-replay') ? [] : [
    { text: '✦ New in Lima Pendekar: the replay! ✦  After a match, watch the last 10 seconds before the Tiang Seri falls once more, in slow motion at the end.' },
    { text: 'Then the highlights: the first knockout, and the best Rebah Dua, Rebah Tiga, Rebah Empat and Sapu Gelanggang of the match. Skip them, or press Replay to see them again.' }
  ]).concat(read('v3.86-mvp-badges') ? [] : [
    { text: '✦ New in Lima Pendekar: MVP badges! ✦  Be the best of your team and your medal grows: Bronze, Silver, Gold, Ruby, Diamond. There are six special badges too. Tap the medal beside your name to see them.' },
    { text: 'Show them off! Friends see your medal beside your name in the room and in the Friends list. Tap a name there to open their profile.' },
    { text: 'Bot Commanders now call you home sooner, when the enemy comes to the door of your Tiang Seri. Press Accept and ride the rainbow!' }
  ]).concat(read('v3.85-this-is-you') ? [] : [
    { text: '✦ New in Lima Pendekar: My Hero is YOU! ✦  Your own hero now looks like you do in the story. Press Your look to change hair, outfit and skin, in both or only in Lima Pendekar.' },
    { text: 'Choose your weapon! Melee: silat, keris, parang, tombak or gada. Ranged: sumpit, panah, lastik, seligi or a staff of light. Melee is stronger face to face, ranged is safer.' },
    { text: 'Playing with friends? Everyone needs this new version.' }
  ]).concat(read('v3.84-own-hero') ? [] : [
    { text: '✦ New in Lima Pendekar: build your own hero! ✦  Open the My Hero tab, mix three skills from all eight heroes, and pick Health, Defence, Power, Speed or Range.' },
    { text: 'Choose your aura too! Press Aura beside your hero: a crown, fire, ribbons, a halo, stars or rings. Win the small game in a match to wear it.' },
    { text: 'No time to read? Press Skip all, or Esc, and every notice is closed.' }
  ]).concat(read('v3.83-pusaran') ? [] : [
    { text: 'A real whirlwind in Lima Pendekar!  Sang Bualang\'s Pusaran now rushes off more than twice as fast. It sucks in everyone near it like a vacuum, and whoever it touches flies round and round in the air.' },
    { text: 'Is it coming at you? Run out of its big circle, to the side. A leap goes over it.' }
  ]).concat(read('v3.82-story-art') ? [] : [
    { text: 'The story heroes now share their newer Lima Pendekar look. Badang walks and punches, and Nek Lampai steps and throws her pepper with new poses.' },
    { text: 'Hutan Rimba has richer foliage and giant tualang trees with buttress roots, hanging honeycombs and bees. The canopy fades when you walk behind it. Timber walkways and water have more detail too.' }
  ]).concat(read('v3.81-titian-pelangi') ? [] : [
    { text: '✦ New in Lima Pendekar: Titian Pelangi, the rainbow bridge! ✦  Is your Tiang Seri about to fall? Once a match the Commander can press Call home. A rainbow comes down from the sky and carries the heroes home to save it.' },
    { text: 'Every hero chooses: Accept or Decline. You have six seconds, and in the light nothing can hurt you.' },
    { text: 'Playing with friends? Everyone needs this new version.' }
  ]).concat(read('v3.80-rebah-dua') ? [] : [
    { text: '✦ New in Lima Pendekar: Rebah Dua, Rebah Tiga! ✦  Knock out enemy heroes one soon after another and everyone hears it: Rebah Dua for two, Rebah Tiga for three, Rebah Empat for four. All five? SAPU GELANGGANG, a clean sweep!' },
    { text: 'The drum beats once for each hero who falls, and a ribbon shows their faces. You have ten seconds for the next one.' }
  ]).concat(read('v3.79-aura-guide') ? [] : [
    { text: '✦ New in Lima Pendekar: how to get your aura ✦  Knocked out? The box now shows how full your fighting bar is, and what to do. Is it full? Watch the example first, then press Start and win your crown.' },
    { text: 'You also see what you get: the number that grows, and your hero under the new crown.' },
    { text: 'Playing with friends? Everyone needs this new version.' }
  ]).concat(read('v3.78.1-stronger-armour') ? [] : [
    { text: '✦ New in Lima Pendekar: a stronger main tower ✦  The armour of the Tiang Seri now has 2400 health, three times as much as before, and the tower behind it has 1500.' }
  ]).concat(read('v3.78-armour') ? [] : [
    { text: '✦ New in Lima Pendekar: armour for the Tiang Seri ✦  Your main tower now wears a ring of five plates, with a life of its own. Break it, and it comes crashing down. Only then can the tower itself be hurt!' },
    { text: 'Meet the orang kampung: Pak Long, Mak Teh and Bujang. A Commander can call them to put the armour up again. Keep enemies away, or they take cover.' }
  ]).concat(read('v3.77-lightning-crown') ? [] : [
    { text: '✦ New in Lima Pendekar: the Lightning Crown ✦  Win a Bangkit small game, and lightning strikes and sets a CROWN on your head, in the colour of your hero. It stays until the match ends.' },
    { text: 'Every win makes it bigger, with more bolts at your sides and sparks round your feet. Three wins: a full crown!' }
  ]).concat(read('v3.76-bangkit') ? [] : [
    { text: '✦ New in Lima Pendekar: Bangkit, rise stronger! ✦  Fight enemy heroes and your fighting bar fills. Then, when you are knocked out, or get home almost knocked out, a small game of five seconds opens. Win it, and you come back STRONGER, with a coloured aura until the match ends!' },
    { text: 'Five colours: green Health, blue Defence, purple Power, white Speed and pink Range. Up to three wins in a match, and each one makes your aura grow.' },
    { text: 'Playing with friends? Everyone needs this new version.' }
  ]).concat(read('v3.75-tap-attack') ? [] : [
    { text: '✦ New in Lima Pendekar: tap faster, hit harder ✦  Tap the attack button, or right on an enemy (on a computer click, or press Space). One hit becomes two, then three. Keep it up, the ring turns gold, and your hero lands a FINISHING BLOW!' },
    { text: 'Rather hold the button? That works as before.' },
    { text: 'Going home has its own sound now: it rises while you stand still, and breaks off when you are hit.' }
  ]).concat(read('v3.74-tower-heals-itself') ? [] : [
    { text: '✦ New in Lima Pendekar: the Tiang Seri heals ✦  When nobody has hit your main tower for a few seconds, its health comes back by itself. Theirs does too, so finish what you start!' },
    { text: 'The Rentaka now stands right beside the healing pool, to guard everyone who heals there.' }
  ]).concat(read('v3.73-healing-tower') ? [] : [
    { text: '✦ New in Lima Pendekar: towers that heal ✦  Hurt? Stand by a Pancur, the jar with running water, and your health comes back. One stands by your Tiang Seri from the start, and Commanders can build more.' },
    { text: 'While you heal at home, the Rentaka watches over you. The less health you have, the faster this gun fires at enemies who come near, and nobody can break it.' },
    { text: 'Your teammates now hurry home as soon as enemies come near your Tiang Seri, not only after it is hit.' },
    { text: 'The last dusk comes a minute sooner, at 7:30, and it is fiercer: finish the match while their heroes are down!' }
  ]).concat(read('v3.72-over-the-trees') ? [] : [
    { text: '✦ New in Lima Pendekar: jump over the trees ✦  Heroes who leap can now fly right over trees, stands and pillars: Badang, Kancil, Semaun, Belalang, Kesuma and Pelita as the tiger. Aim straight at the trees and jump! The eight heroes are closer in strength now too.' },
    { text: 'Knocked out? You can look around the whole field now: drag, or tap the small map. And the box that shows who hurt you can be folded away.' }
  ]).concat(read('v3.71-badang-leaps') ? [] : [
    { text: '✦ New in Lima Pendekar: Badang leaps ✦  His ultimate is now a great leap! He comes down on your enemies, the ground cracks open and everyone near flies up into the air. Is he on the other team? Run out of the red circle before he lands. Badang himself is drawn anew too.' }
  ]).concat(read('v3.70-budak-kampung') ? [] : [
    { text: '✦ New in Lima Pendekar: Belalang, the budak kampung ✦  Belalang is drawn anew: messy hair, bare feet, a kain pelikat round the waist and a long bamboo sumpit. Three different shots follow each other: standing, down on one knee, then a green poisoned dart that slows. The pipe now points up and down too.' }
  ]).concat(read('v3.69.1-harder-hits') ? [] : [
    { text: '✦ New in Lima Pendekar: hits you can feel ✦  Every blow now lands with a bright flash and sparks, and whoever is hit staggers back. Swings and shots leave a bolder trail, and in a fight the view leans toward your enemy.' }
  ]).concat(read('v3.69-day-and-night') ? [] : [
    { text: '✦ New in Lima Pendekar: day and night ✦  When night falls, the sea princesses of Ulek Mayang drift over the River, and more zombies walk the Rimba. They guard their home: yours never hurt you, but take care on the enemy\'s side! They are gone at sunrise.' },
    { text: 'Playing with friends? Everyone needs this new version.' }
  ]).concat(read('v3.68-kraken') ? [] : [
    { text: '✦ New in Lima Pendekar: the Kraken rises ✦  The giant octopus of Storm Reef comes to the upper ring! Its arms burst out of the ground under up to three of you, and it squirts ink all round. Spread out, step off the red marks, and beat it: then your hits slow the enemy.' }
  ]).concat(read('v3.67-harimau-cahaya') ? [] : [
    { text: '✦ New in Lima Pendekar: Pelita becomes the tiger of light ✦  Just like in Chapter 20! Pelita\'s ultimate is now Harimau Cahaya. For 8 seconds you claw, run faster and leap on your enemies, and friends near you get a shield.' }
  ]).concat(read('v3.66-murai-commanders') ? [] : [
    { text: '✦ New in Lima Pendekar: Sang Murai watches the towers ✦  He now greets the Commanders, and calls the first tower, a good strike, a wave stopped in time and a tower saved at the last moment. Command well, and he will say so!' }
  ]).concat(read('v3.65-commanders-friends') ? [] : [
    { text: '✦ New in Lima Pendekar: Commanders with friends ✦  Each team in a room now has a Commander\'s place. Press Take it, build towers while your friends fight, or command against a friend. A room holds up to 12 people, and bots take the empty places.' },
  ]).concat(read('v3.64-commanders') ? [] : [
    { text: '✦ New in Lima Pendekar: play as the Commander ✦  Nakhoda Idris commands the River from his ship, Panglima Jelutong the Rimba from his lookout. Build towers beside the lanes, make them better, repair them, call a strike and send help, while your five heroes fight.' },
    { text: 'Choose Commander or Hero before the match. Play as a hero and a Commander builds for you too.' }
  ]).concat(read('v3.63-stand-together') ? [] : [
    { text: '✦ New in Lima Pendekar: stand together ✦  Your teammates now run to a tower that is under attack, and to anyone on the team who is in trouble. That means you too! So do the enemy\'s, so win the fight before you push.' },
    { text: 'Stay by your tower: alone it falls much faster. A team that is behind now learns faster to catch up, and the beaten Gergasi hits towers much harder. Playing with friends? Everyone needs this new version.' },
    { text: 'Each piece of a hero\'s health bar is now 100 health, with a stronger line at every 1,000. Your own bar is green, and your health stands in numbers right above it.' }
  ]).concat(read('v3.62-flowing-fighters') ? [] : [
    { text: '✦ New in Lima Pendekar: fighters that flow ✦  Awang Semaun and Kesuma now have a skill of three moves. Press it three times: strike, strike, then leap and knock them down. Hit between the moves for the most harm. All eight heroes move more lively too.' },
    { text: 'And who comes to the upper ring? Sea ghosts, a shadow tiger, a crab king, a lake dragon or a giant scorpion: you never know! Each leaves a different power with the team that beats it.' }
  ]).concat(read('v3.61-item-levels') ? [] : [
    { text: '✦ New in Lima Pendekar: better and better items ✦  Four new items, and every item can now be upgraded twice. Carry a fourth from level 6 and a fifth from level 9.' },
    { text: 'And the Gergasi has found his club, a whole tree trunk! He swings it all the way round, or smashes the ground. Watch for the red mark and step aside.' }
  ]).concat(read('v3.60-sang-murai') ? [] : [
    { text: '✦ New in Lima Pendekar: Sang Murai tells the match ✦  A chatty little bird now sits beside the score and calls the big moments, in Malay with English under it. If you like it quieter, choose Commentator in the match menu.' }
  ]).concat(read('v3.59-mvp') ? [] : [
    { text: '✦ New in Lima Pendekar: an MVP for each team ✦  After every match, the best player of both teams steps onto the stage. Healing, shielding and helping count as well as knockouts, so anyone can earn it.' },
    { text: 'Hit a Tiang Seri, and all of its bots now drop everything and come home to defend it. The same goes for yours. Win a fight first, then strike!' }
  ]).concat(read('v3.58-songs') ? [] : [
    { text: '✦ New in Lima Pendekar: music and stronger sounds ✦  Three songs follow the match: calm gamelan at the start, big drums when the first tower falls or the giant comes, and a fast one when a Tiang Seri can be hit. Turn them off with Music in the match menu.' },
    { text: 'Every weapon, skill and tower now has a clear sound of its own. Listen for a shield that blocks or breaks, your heart when little health is left, and the kentung that calls when your tower is under attack.' }
  ]).concat(read('v3.57-two-worlds') ? [] : [
    { text: '✦ New in Lima Pendekar: two worlds ✦  The left side is now a world of water, with boardwalks, mangroves and houses on stilts. The right side is a world of rimba, with giant trees, ferns and fireflies. And when the Gergasi wakes, the ground shakes!' }
  ]).concat(read('v3.56-towers-fall') ? [] : [
    { text: '✦ New in Lima Pendekar: towers come crashing down ✦  A beaten tower shudders, leans and breaks apart. When a Tiang Seri falls, the camera takes you there to watch it. And a hero who is knocked out now sits down and sees stars.' }
  ]).concat(read('v3.55-tower-powers') ? [] : [
    { text: '✦ New in Lima Pendekar: towers fight back ✦  Outer towers hurl stones, inner towers burn a line of light, and the Tiang Seri does both. The ground is marked first, so step off it. Every second wave is led by Laskar Perkasa, a strongman who shrugs off half of what towers do. Walk behind him!' },
    { text: 'Blows in Lima Pendekar now sweep through the air as they do on the farm, every skill has its own pattern, and the wind moves the trees, the grass and the banners.' }
  ]).concat(read('v3.54-combat-feel') ? [] : [
    { text: '✦ New: heavier fights ✦  An axe, a club or the cangkul lands with a hard shake and a spray of sparks, and a quick blade with a light tap. The arrow under a charging boar now shows how far it will run.' },
    { text: 'Small marks show who is turned to stone, lulled by a song or guarded. On a phone, a fight swaps the farm panel for your health. Outside, grass bends as you walk through it, and you can hear your steps on wood.' }
  ]).concat(read('v3.53-lima-pendekar') ? [] : [
    { text: '✦ New: Lima Pendekar ✦  Five heroes against five, three lanes, and the gelanggang in the middle. Open Gelanggang Rimba and choose Lima Pendekar. Play against bots offline, or with friends on phones and computers. It is a Beta, and still growing.' }
  ]).concat(read('v3.51-meal') ? [] : [
    { text: '✦ New: a meal with Pelita ✦  Feed it raw durian, watch its face and listen to it munch. Then bring the dish it is craving: the picture beside its name on its card shows today\'s dish, and the card says where to find it.' },
    { text: 'On the farm, a watered plant keeps a dark patch at its stem, the path holds puddles in the monsoon, and you and Pelita are easier to see at night.' }
  ]).concat(caughtUp ? [] : [
    { text: '✦ New: Friends ✦  Share your friend code (Friends on the home screen, or in the pause menu), add friends and see who is online. Invite them to a duel in Gelanggang Rimba, or to your farm, with one tap.' },
    { text: 'Played co-op or a duel with someone? They appear under "Played with recently", so you can add them as a friend.' }
  ]).concat(caughtUp || seen === prev ? [] : [
    { text: 'A new home screen: Nenek\'s farm floats over the river at dusk, your farms are listed on the right, and the big button picks Story, Gelanggang Rimba or Play with Friends.' },
    { text: 'The witch of Pulau Kelam has a new name: Mak Lampai (Nek Lampai, once you make peace). The thieves\' mantera at Bukit Kapur is now "Niat ensun matakaki semut ngiring!"' }
  ]).concat(!old || caughtUp || seen === prev || seen === old.id ? [] : old.lines) };
})(window.LC);
