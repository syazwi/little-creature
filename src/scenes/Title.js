/* Title screen: dusk over the river, Pelita bobbing, fireflies. */
window.LC = window.LC || {};
LC.TitleScene = class extends Phaser.Scene {
  constructor() { super('Title'); }

  create(data) {
    // Keep the title and menu together while the river fills the available space.
    var W = this.scale.width, H = this.scale.height, self = this;
    var cx = W / 2, dy = Math.round((H - 640) / 2), sx = W / 960, hz = 430 + dy, k = Math.min(sx, 1.3);
    function X(x) { return Math.round(cx + (x - 480) * k); }   // spread the skyline a little on wide screens
    LC.Audio.setNight(true);   // dusk on the title screen: slow music, crickets and frogs
    var g = this.add.graphics();
    g.fillGradientStyle(0x1f1840, 0x1f1840, 0xd9805a, 0xd9805a, 1); g.fillRect(0, 0, W, hz);
    for (var i = 0, stars = LC.Display.effectCount(Math.round(70 * sx)); i < stars; i++) {
      var s = this.add.image(Math.random() * W, Math.random() * (250 + dy), 'px').setScale(0.25 + Math.random() * 0.35).setAlpha(0.3 + Math.random() * 0.7);
      this.tweens.add({ targets: s, alpha: 0.1, duration: 900 + Math.random() * 1800, yoyo: true, repeat: -1, delay: Math.random() * 1500 });
    }
    this.add.image(X(790), 120 + dy, 'glow').setScale(4).setTint(0xffe8b0).setAlpha(0.45).setBlendMode(Phaser.BlendModes.ADD);
    this.add.circle(X(790), 120 + dy, 34, 0xfff1d0);
    // distant hills
    function hills(pts) { return [{ x: 0, y: hz }].concat(pts.map(function (p) { return { x: p[0] * sx, y: p[1] + dy }; }), [{ x: W, y: hz }]); }
    var h = this.add.graphics();
    h.fillStyle(0x3a2a55, 1); h.fillPoints(hills([[0, 330], [140, 290], [300, 350], [470, 300], [640, 360], [820, 310], [960, 350]]), true);
    h.fillStyle(0x2a1f42, 1); h.fillPoints(hills([[0, 380], [200, 360], [380, 395], [560, 370], [760, 400], [960, 375]]), true);
    // river
    var r = this.add.graphics();
    r.fillGradientStyle(0x3b3266, 0x3b3266, 0x16122a, 0x16122a, 1); r.fillRect(0, hz, W, H - hz);
    for (i = 0; i < LC.Display.effectCount(Math.round(26 * sx)); i++) {
      var ln = this.add.rectangle(Math.random() * W, hz + 10 + Math.random() * (H - hz - 20), 20 + Math.random() * 60, 2, 0xffc890, 0.25 + Math.random() * 0.25);
      this.tweens.add({ targets: ln, x: ln.x + 30, alpha: 0.05, duration: 2000 + Math.random() * 2000, yoyo: true, repeat: -1 });
    }
    // silhouettes
    var SIL = 0x170f2a;
    this.add.image(X(120), hz + 10, 'palm').setOrigin(0.5, 1).setScale(4.5).setTint(SIL);
    this.add.image(X(230), hz + 15, 'palm_f').setOrigin(0.5, 1).setScale(3.6).setFlipX(true).setTint(SIL);
    this.add.image(X(330), hz + 10, 'house').setOrigin(0.5, 1).setScale(2.6).setTint(SIL);
    this.add.image(X(468), hz + 10, 'spirit_house').setOrigin(0.5, 1).setScale(2.6).setTint(SIL);
    this.add.image(X(840), hz + 15, 'palm').setOrigin(0.5, 1).setScale(4.2).setFlipX(true).setTint(SIL);
    this.add.image(X(720), hz + 10, 'banana_f').setOrigin(0.5, 1).setScale(3).setTint(SIL);
    if (W > 1150) {   // more of the riverbank on wide screens
      this.add.image(X(-90), hz + 12, 'banana_f').setOrigin(0.5, 1).setScale(3.2).setFlipX(true).setTint(SIL);
      this.add.image(X(1040), hz + 10, 'palm_f').setOrigin(0.5, 1).setScale(3.8).setTint(SIL);
    }
    // fireflies
    this.flies = [];
    for (i = 0; i < LC.Display.effectCount(Math.round(30 * sx)); i++) {
      var f = this.add.image(Math.random() * W, 330 + dy + Math.random() * 200, 'firefly').setScale(2).setBlendMode(Phaser.BlendModes.ADD);
      this.flies.push({ img: f, bx: f.x, by: f.y, ph: Math.random() * 10, sp: 0.5 + Math.random() });
    }
    var heroX = cx - 222, menuX = cx + 222;
    this.hero = this.add.container(heroX, dy);
    var glow = this.add.image(0, 375, 'glow').setScale(3.8).setTint(0xb8a8ff).setAlpha(0.55).setBlendMode(Phaser.BlendModes.ADD);
    this.ghost = this.add.image(0, 365, 'ghost_2_happy').setScale(6.5);
    this.tweens.add({ targets: this.ghost, y: 348, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    var title = this.add.text(0, 159, 'Little\nCreature', { fontFamily: LC.FONT, fontSize: '90px', fontStyle: '700', lineSpacing: -20,
      align: 'center', color: '#ffdb91', stroke: '#231929', strokeThickness: 10 }).setOrigin(0.5);
    title.setShadow(0, 5, '#281526', 0, true, true);
    var tag = this.menuText(0, 258, 'A spirit-keeping farm tale\nfrom the kampung', 23, '#f9e4cb').setAlign('center');
    var portraitBar = this.add.graphics();
    portraitBar.fillStyle(0x271d35, 0.94).fillRoundedRect(-86, 462, 172, 69, 11);
    portraitBar.lineStyle(1, 0xa1846e, 0.8).strokeRoundedRect(-86, 462, 172, 69, 11);
    this.avatar = this.add.image(-54, 497, 'pl_down_0').setScale(2.8);
    this.hero.add([glow, this.ghost, title, tag, portraitBar, this.avatar, this.menuText(22, 497, 'Your\ncharacter', 21, '#f4deaf').setAlign('center')]);
    this.showAvatar(this.avatar, LC.Avatar.saved());
    this.hero.add(this.add.zone(0, 496, 172, 69).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.openCharacter()));

    this.cx = cx; this.menuX = menuX; this.dy = dy; this.optButtons = []; this.editor = null;
    this.noticeY = 12 + LC.safeArea().t;
    this.menuPanel = this.add.graphics();
    this.heading = this.menuText(cx, 186 + dy, '', 29, '#ffe0a0');
    var touch = this.sys.game.device.input.touch || LC.PLATFORM === 'android';
    this.hint = this.menuText(menuX, 592 + dy, touch ? '' : '↑ ↓ Select   ·   Enter Confirm', 18, '#dbc6bd');
    if (data && data.menu === 'slots') this.slotMenu(data.mode, data.sel, data.page); else this.mainMenu(data && data.sel);
    if (data?.wardrobe) this.openCharacter(data.wardrobe);
    // v1.7.1: this version and when it was built, and a button when a newer one is on GitHub
    this.add.text(10, H - 8, LC.Update.versionLine(), { fontFamily: LC.FONT, fontSize: '13px', color: '#b8a8c8', stroke: '#1a120c', strokeThickness: 3 }).setOrigin(0, 1);
    this.updBox = null; this.updHint = null; this.iosBox = null;
    if (LC.installHint && LC.installHint()) this.showInstall();   // v2.4.2: iPhone Safari, before Add to Home Screen
    if (LC.Update.newer()) this.showUpdate();
    else LC.Update.check(function () { if (self.sys && self.sys.isActive()) self.showUpdate(); });

    this.input.keyboard.on('keydown', function (ev) {
      if (LC.Lobby.isOpen) return;
      if (self.editor) { self.characterKey(ev); return; }
      LC.Audio.init();
      if (ev.code === 'ArrowUp' || ev.code === 'KeyW') { self.sel = (self.sel + self.options.length - 1) % self.options.length; self.renderOpts(); LC.Audio.sfx('click'); }
      else if (ev.code === 'ArrowDown' || ev.code === 'KeyS') { self.sel = (self.sel + 1) % self.options.length; self.renderOpts(); LC.Audio.sfx('click'); }
      else if (ev.code === 'Enter' || ev.code === 'KeyE' || ev.code === 'Space') self.choose();
      else if (ev.code === 'Escape' && self.inSlots) { LC.Audio.sfx('click'); self.mainMenu(); }
      else if (ev.code === 'KeyF' && LC.canFullscreen()) LC.toggleFullscreen();
      else if (ev.code === 'KeyU' && LC.Update.newer()) self.getUpdate();
    });
    this.input.on('pointerdown', function () { LC.Audio.init(); });
    if (!(data && data.quiet)) this.cameras.main.fadeIn(500);
    this.starting = false;

    // Redraw for the new shape when the window is resized, rotated or goes fullscreen.
    var w0 = W, h0 = H;
    function onResize() {
      if (self.starting || self.scene.isPaused() || (self.scale.width === w0 && self.scale.height === h0)) return;
      self.scene.restart({ quiet: true, sel: self.sel, menu: self.inSlots ? 'slots' : 'main', mode: self.slotMode, page: self.slotPage,
        wardrobe: self.editor ? self.editor.draft : null });
    }
    this.scale.on('resize', onResize);
    this.events.on('resume', onResize);
    this.events.once('shutdown', function () { self.scale.off('resize', onResize); self.events.off('resume', onResize); });
  }

  menuText(x, y, text, size, color) {
    return this.add.text(x, y, text, { fontFamily: LC.FONT, fontSize: size + 'px', color: color || '#f9e7d0' }).setOrigin(0.5);
  }

  menuFrame(g, x, y, w, h) {
    g.fillStyle(0x1b1527, 0.38).fillRoundedRect(x + 5, y + 9, w, h, 16);
    g.fillStyle(0x211a2c, 0.97).fillRoundedRect(x, y, w, h, 16);
    g.lineStyle(2, 0xa47a62, 0.9).strokeRoundedRect(x, y, w, h, 16);
    g.lineStyle(1, 0x6b4c5a, 0.75).strokeRoundedRect(x + 6, y + 6, w - 12, h - 12, 11);
    [x + 13, x + w - 13].forEach(function (px) {
      [y + 13, y + h - 13].forEach(function (py) {
        g.fillStyle(0xecc187).fillPoints([{ x: px - 4, y: py }, { x: px, y: py - 4 }, { x: px + 4, y: py }, { x: px, y: py + 4 }], true);
      });
    });
  }

  setOptions(options, sel, size, gap, y0) {
    var self = this, w = this.inSlots ? 548 : 336, h = gap - 7, center = this.inSlots ? this.cx : this.menuX;
    var padTop = this.inSlots ? 82 : 24, frameY = y0 + this.dy - h / 2 - padTop;
    this.menuPanel.clear();
    this.menuFrame(this.menuPanel, center - w / 2 - 28, frameY, w + 56, h + gap * (options.length - 1) + padTop + 24);
    this.optButtons.forEach(function (b) { b.tap.destroy(); });
    this.options = options;
    this.sel = sel >= 0 && sel < options.length ? sel : 0;
    this.optButtons = options.map(function (o, k) {
      var bg = self.add.graphics(), text = self.add.text(0, 0, o.label, {
        fontFamily: LC.FONT, fontSize: size + 'px', color: '#fbecc8', stroke: '#2a1d18', strokeThickness: 3
      }).setOrigin(0.5);
      var tap = self.add.container(center, y0 + self.dy + k * gap, [bg, text]);
      if (o.icon) {
        var icon = self.add.image(-w / 2 + 25, 0, o.icon);
        icon.setScale(22 / Math.max(icon.width, icon.height));
        tap.add(icon);
        text.setOrigin(0, 0.5).setX(-w / 2 + 49);
      }
      tap.setSize(w, h).setInteractive({ useHandCursor: true });
      tap.on('pointerover', function () { if (self.sel !== k) { self.sel = k; self.renderOpts(); } });
      tap.on('pointerdown', function () { self.sel = k; self.renderOpts(); self.choose(); });
      return { tap: tap, bg: bg, text: text };
    });
    this.renderOpts();
  }
  mainMenu(sel) {
    var self = this, has = LC.State.hasSave(), opts = [];
    this.inSlots = false; this.slotMode = null; this.armed = 0;
    this.hero.setVisible(true);
    this.heading.setText('');
    if (this.hint) this.hint.setVisible(true);
    if (has) opts.push({ label: 'Continue', icon: 'ic_glow', primary: true, fn: function () { self.begin(LC.State.lastSlot()); } });
    if (has) opts.push({ label: 'Load Game', icon: 'ic_bond', fn: function () { self.slotMenu('load'); } });
    opts.push({ label: 'New Game', icon: 'ic_sun', primary: !has, fn: function () { self.slotMenu('new'); } });
    opts.push({ label: 'Customize Character', icon: 'ic_comp', fn: function () { self.openCharacter(); } });
    opts.push({ label: 'Play with Friends', icon: 'ic_joy', fn: function () { self.openLobby(); } });
    opts.push({ label: 'Gelanggang Rimba', icon: 'i_parang', arena: true, fn: function () { LC.ArenaLobby.open(); } });
    this.setOptions(opts, sel || 0, 24, 53, has ? 257 : 310);
  }
  // pick a save slot to load, or to start a new farm in (a used slot asks twice before it is overwritten)
  slotMenu(mode, sel, page) {
    var self = this, opts = [];
    var size = LC.SAVE_SLOTS > 4 ? 3 : LC.SAVE_SLOTS, pages = Math.ceil(LC.SAVE_SLOTS / size);
    var last = mode === 'load' ? LC.State.lastSlot() - 1 : 0;
    if (page === undefined) page = Math.floor(last / size);
    this.inSlots = true; this.slotMode = mode; this.slotPage = page;
    this.hero.setVisible(false);
    this.heading.setPosition(this.cx, 216 + this.dy).setText(mode === 'load' ? 'Load which farm?' : 'Start a new farm in which slot?');
    if (this.hint) this.hint.setVisible(false);
    for (var n = page * size + 1; n <= Math.min(LC.SAVE_SLOTS, (page + 1) * size); n++) (function (n) {
      var info = LC.State.slotInfo(n);
      var label = 'Slot ' + n + ':  ' + (info ? 'Day ' + info.day + '  ·  Pelita Lv ' + info.level + '  ·  ' + info.kepeng + ' kepeng' : 'empty');
      opts.push({ label: label, slot: n, used: !!info, fn: function () {
        if (mode === 'load') { if (info) self.begin(n); else LC.Audio.sfx('error'); return; }
        if (info && self.armed !== n) { self.armed = n; LC.Audio.sfx('click'); self.renderOpts(); return; }
        self.begin(n, true);
      } });
    })(n);
    if (pages > 1) opts.push({ label: 'Next slots (' + (page + 1) + ' / ' + pages + ')', fn: function () { self.slotMenu(mode, 0, (page + 1) % pages); } });
    opts.push({ label: 'Back', fn: function () { LC.Audio.sfx('click'); self.mainMenu(); } });
    this.armed = 0;
    this.setOptions(opts, sel === undefined ? last % size : sel, 23, 50, 276);
  }

  renderOpts() {
    var self = this;
    this.optButtons.forEach(function (b, k) {
      var on = k === self.sel, o = self.options[k], armed = o.slot && self.armed === o.slot;
      var w = b.tap.width, h = b.tap.height, g = b.bg.clear();
      g.fillStyle(on ? 0x55394b : o.primary ? 0x47303b : o.arena ? 0x213a36 : 0x302638, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 7);
      g.lineStyle(on ? 2 : 1, on ? 0xffd694 : o.primary ? 0xb58d67 : o.arena ? 0x77ac98 : 0x584458).strokeRoundedRect(-w / 2, -h / 2, w, h, 7);
      if (on) {
        g.fillStyle(0xffd694).fillRoundedRect(w / 2 - 14, -7, 4, 14, 2);
      }
      b.text.setText(armed ? 'Slot ' + o.slot + ': overwrite this farm? Press again' : o.label);
      b.text.setColor(armed ? '#ffab8f' : on ? '#ffe6a2' : o.slot && !o.used && self.slotMode === 'load' ? '#a28c80' : o.arena ? '#d5edcf' : '#f4ddc4');
    });
  }

  choose() { if (!this.starting) this.options[this.sel].fn(); }

  showAvatar(image, id) {
    LC.Art.ensurePlayer(this, id, true);
    image.setTexture(LC.Art.plKey(id) + '_down_0');
  }

  openCharacter(draft) {
    if (this.editor || this.starting) return;
    var modal = this.add.container(this.cx, this.scale.height / 2).setDepth(80);
    modal.add(this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0x151025, 0.76).setInteractive());
    var panel = this.add.graphics();
    this.menuFrame(panel, -322, -214, 644, 428);
    var art = this.add.graphics();
    art.fillStyle(0x322740).fillRoundedRect(-276, -116, 158, 232, 9);
    art.lineStyle(1, 0x8c696c).strokeRoundedRect(-276, -116, 158, 232, 9);
    art.fillStyle(0x211b2e).fillEllipse(-197, 66, 101, 28);
    var preview = this.add.image(-197, 54, 'pl_down_0').setOrigin(0.5, 1).setScale(6.2);
    modal.add([panel, art, this.menuText(0, -161, 'Customize Character', 37, '#ffdb91'), preview]);
    var e = this.editor = { modal: modal, draft: draft || LC.Avatar.decode(LC.Avatar.saved()), row: 0, values: [], cursor: this.add.graphics(), preview: preview };
    modal.add(e.cursor);
    ['Hairstyle', 'Outfit', 'Skin tone'].forEach((label, i) => {
      var y = -82 + i * 72;
      var name = this.menuText(-76, y - 18, label, 18, '#d3b4b6').setOrigin(0, 0.5);
      var value = this.menuText(92, y + 11, '', 23, '#fff0d2');
      e.values.push(value); modal.add([name, value]);
      this.editorButton(modal, -51, y + 11, 47, '‹', () => this.changeLook(i, -1));
      this.editorButton(modal, 235, y + 11, 47, '›', () => this.changeLook(i, 1));
    });
    this.editorButton(modal, -88, 164, 144, 'Cancel', () => this.closeCharacter(false));
    this.editorButton(modal, 93, 164, 168, 'Save Look', () => this.closeCharacter(true), true);
    this.updateLook();
  }

  editorButton(parent, x, y, w, caption, press, primary) {
    var g = this.add.graphics().setPosition(x, y);
    g.fillStyle(primary ? 0x654534 : 0x3d2a3a).fillRoundedRect(-w / 2, -22, w, 44, 6);
    g.lineStyle(1, primary ? 0xffd091 : 0x87616b).strokeRoundedRect(-w / 2, -22, w, 44, 6);
    var zone = this.add.zone(x, y, w, 44).setInteractive({ useHandCursor: true }).on('pointerdown', press);
    parent.add([g, this.menuText(x, y, caption, caption.length === 1 ? 28 : 23), zone]);
  }

  updateLook() {
    var e = this.editor;
    e.values.forEach(function (text, i) { text.setText(LC.Avatar.labels[i][e.draft[i]]); });
    e.cursor.clear().fillStyle(0x56384a, 0.72).fillRoundedRect(-94, -117 + e.row * 72, 365, 67, 8);
    this.showAvatar(e.preview, LC.Avatar.encode(e.draft));
  }

  changeLook(row, by) {
    var e = this.editor, length = LC.Avatar.labels[row].length;
    e.row = row;
    e.draft[row] = (e.draft[row] + by + length) % length;
    this.updateLook(); LC.Audio.sfx('click');
  }

  closeCharacter(save) {
    if (save) {
      var id = LC.Avatar.encode(this.editor.draft);
      LC.Avatar.save(id);
      this.showAvatar(this.avatar, id);
    }
    this.editor.modal.destroy();
    this.editor = null;
    LC.Audio.sfx(save ? 'chime' : 'click');
  }

  characterKey(ev) {
    var e = this.editor;
    if (ev.code === 'Escape') this.closeCharacter(false);
    else if (ev.code === 'Enter') this.closeCharacter(true);
    else if (ev.code === 'ArrowLeft' || ev.code === 'ArrowRight') this.changeLook(e.row, ev.code === 'ArrowLeft' ? -1 : 1);
    else if (ev.code === 'ArrowUp' || ev.code === 'ArrowDown') {
      e.row = (e.row + (ev.code === 'ArrowUp' ? 2 : 1)) % 3;
      this.updateLook();
    }
  }

  // v1.7.1: "a new version is ready", with its date and time, between the title and Pelita
  // v2.4.2: on an iPhone or iPad in Safari, how to put the game on the Home Screen (where it plays like an app)
  showInstall() {
    var st = function (size, color) { return { fontFamily: LC.FONT, fontSize: size + 'px', color: color, stroke: '#1a120c', strokeThickness: 3 }; };
    var t1 = this.add.text(0, 6, 'Play it like an app: put it on your Home Screen', st(19, '#ffd166')).setOrigin(0.5, 0);
    var t2 = this.add.text(0, 31, 'In Safari, tap Share (or the ... button first), then Add to Home Screen, and open it from there', st(16, '#9be15d')).setOrigin(0.5, 0);
    var w = Math.max(t1.width, t2.width) + 32, h = 56, bg = this.add.graphics();
    bg.fillStyle(0x1e1510, 0.88); bg.fillRoundedRect(-w / 2, 0, w, h, 8);
    bg.lineStyle(2, 0x9be15d, 1); bg.strokeRoundedRect(-w / 2, 0, w, h, 8);
    this.iosBox = this.add.container(this.cx, this.noticeY, [bg, t1, t2]).setDepth(49).setAlpha(0);
    this.tweens.add({ targets: this.iosBox, alpha: 1, duration: 500 });
  }
  showUpdate() {
    if (this.updBox || !LC.Update.newer()) return;
    if (this.iosBox) { this.iosBox.destroy(); this.iosBox = null; }   // (the update news takes its place)
    var self = this, v = LC.Update.info, cx = this.cx, y = this.noticeY, touch = this.sys.game.device.input.touch || LC.PLATFORM === 'android';
    var st = function (size, color) { return { fontFamily: LC.FONT, fontSize: size + 'px', color: color, stroke: '#1a120c', strokeThickness: 3 }; };
    var t1 = this.add.text(0, 6, 'New version ' + v.name + ' is ready!  (updated ' + LC.Update.when(v.built) + ')', st(17, '#ffd166')).setOrigin(0.5, 0);
    var t2 = this.add.text(0, 28, (touch ? 'Tap here' : 'Click here or press U') + ' to ' + LC.Update.verb() + ' it  ·  you have ' + LC.Update.current().name, st(14, '#9be15d')).setOrigin(0.5, 0);
    var w = Math.max(t1.width, t2.width) + 32, h = 50;
    var bg = this.add.graphics();
    bg.fillStyle(0x1e1510, 0.88); bg.fillRoundedRect(-w / 2, 0, w, h, 8);
    bg.lineStyle(2, 0xffd166, 1); bg.strokeRoundedRect(-w / 2, 0, w, h, 8);
    var box = this.updBox = this.add.container(cx, y, [bg, t1, t2]).setDepth(50).setAlpha(0);
    this.add.zone(cx - w / 2, y, w, h).setOrigin(0).setDepth(51).setInteractive({ useHandCursor: true }).on('pointerdown', function () { self.getUpdate(); });
    this.tweens.add({ targets: box, alpha: 1, duration: 500 });
    this.tweens.add({ targets: t2, alpha: 0.5, duration: 800, yoyo: true, repeat: -1 });
    LC.Audio.sfx('chime');
  }
  getUpdate() {
    LC.Audio.init(); LC.Audio.sfx('click');
    if (!LC.Update.download()) return;
    if (this.updHint) this.updHint.destroy();
    var t = this.updHint = this.add.text(this.cx, 384 + this.dy, LC.Update.howTo(), { fontFamily: LC.FONT, fontSize: '15px', color: '#fbecc8', stroke: '#1a120c', strokeThickness: 4, align: 'center', wordWrap: { width: 720 } }).setOrigin(0.5).setDepth(50);
    this.tweens.add({ targets: t, alpha: 0, delay: 9000, duration: 800, onComplete: function () { t.destroy(); } });
  }

  // slot: which save slot · fresh: start a new farm there
  begin(slot, fresh) {
    if (LC.Net.role) LC.Net.leave();
    if (fresh || !LC.State.load(slot)) LC.State.newGame(slot);
    this.go();
  }
  go() {
    var self = this;
    this.starting = true;
    LC.Audio.init(); LC.Audio.sfx('chime');
    this.cameras.main.fadeOut(600, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', function () { self.scene.start('World'); });
  }

  // co-op: the host plays one of their saved farms (picked in the lobby); a guest plays on the host's farm with their own bag
  openLobby() {
    var self = this;
    LC.Audio.init();
    LC.Lobby.open({
      onHosted: function (code, slot) { slot = slot || LC.State.lastSlot(); if (!LC.State.load(slot)) LC.State.newGame(slot); self.go(); },
      onJoined: function (w) { LC.State.makeGuest(w.world); self.go(); }
    });
  }

  update(time) {
    this.flies.forEach(function (f) {
      f.img.x = f.bx + Math.sin(time / 1000 * f.sp + f.ph) * 22;
      f.img.y = f.by + Math.cos(time / 1300 * f.sp + f.ph * 1.3) * 14;
      f.img.setAlpha(0.35 + 0.65 * Math.abs(Math.sin(time / 500 * f.sp + f.ph)));
    });
  }
};
