/* Arena presentation and controls. Only the host advances the simulation. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var A = LC.Arena, T = LC.TouchHUD, STEP = 1 / 30, TIMEOUT = 12000;
  var colors = [0x79e6da, 0xff9276], cloth = [0x38746a, 0x964936];
  var spellSounds = { batu: 'arenaStoneCast', angin: 'wind', lagu: 'arenaTrance', pantul: 'bell',
    hilai: 'giggle', suria: 'arenaSuria', bulatan: 'herbs', lada: 'toss', restu: 'restu' };
  var monsterSounds = {
    zombie: { spawn: 'graveGroan', monsterHit: 'arenaZombieSwipe' },
    siren: { spawn: 'sirenDive', monsterWind: 'arenaSirenCall', monsterHit: 'arenaSirenPulse' },
    raptor: { spawn: 'arenaRaptorCall', monsterWind: 'arenaRaptorCall', monsterHit: 'arenaRaptorBite' },
    giant: { spawn: 'duneSnore', monsterWake: 'duneWake', monsterWind: 'duneSwing', monsterHit: 'duneThud' }
  };

  LC.ArenaScene = class extends Phaser.Scene {
    constructor() { super('Arena'); }

    create(data) {
      LC.Art.ensureSuria(this);
      this.room = null;
      this.waitCode = null;
      this.copiedUntil = 0;
      this.arrival = A.create({ name: 'You', look: LC.Avatar.saved() }, {});
      LC.Art.ensurePlayer(this, this.arrival.players[0].look);
      this.returnTo = data.returnTo;
      this.me = 0;
      this.actors = new Map();
      this.bolts = new Map();
      this.spectators = [];
      this.cueTimes = new Map();
      this.crowdNext = this.cheerUntil = 0;
      this.cheeredResult = false;
      this.eventId = this.resultAt = 0;
      this.acc = this.nextSend = this.attackTap = this.summonTap = 0;
      this.taps = { heal: 0, ability1: 0, ability2: 0 };
      this.attackFinger = null;
      this.stick = null;
      this.targetId = null;
      this.exitPrompt = this.leaving = false;
      this.overlayCue = '';
      this.interrupted = '';
      this.cameras.main.setBackgroundColor('#201715');
      this.cameras.main.fadeIn(360);
      this.surround = this.add.graphics().setDepth(-1);
      this.field = this.add.container();
      this.paintField();
      this.pieces = this.add.container();
      this.marks = this.add.graphics();
      this.statusMarks = this.add.graphics();
      this.field.add([this.marks, this.pieces, this.statusMarks]);
      this.hud = this.add.container().setDepth(20);
      this.buildHud();
      this.layout();
      this.scale.on('resize', this.layout, this);
      this.game.events.on('lc-safearea', this.layout, this);
      this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,SPACE,Q');
      this.input.keyboard.on('keydown', this.keyboard, this);
      this.input.on('pointerdown', this.pressField, this);
      this.input.on('pointermove', this.dragStick, this);
      this.input.on('pointerup', this.releaseTouch, this);
      this.input.on('pointerupoutside', this.releaseTouch, this);
      this.onHide = () => {
        this.stick = this.attackFinger = null; this.attackTap = this.summonTap = 0;
        this.taps.heal = this.taps.ability1 = this.taps.ability2 = 0;
      };
      this.game.events.on('blur', this.onHide);
      this.events.once('shutdown', () => {
        this.scale.off('resize', this.layout, this);
        this.game.events.off('lc-safearea', this.layout, this);
        this.input.keyboard.off('keydown', this.keyboard, this);
        this.input.off('pointerdown', this.pressField, this).off('pointermove', this.dragStick, this)
          .off('pointerup', this.releaseTouch, this).off('pointerupoutside', this.releaseTouch, this);
        this.game.events.off('blur', this.onHide);
        LC.ArenaLobby.reset();
        if (this.room) {
          this.room.onLost = null;
          this.room.close?.(this.leaving ? 250 : 0);
        }
        LC.Audio.setBattle(false);
      });
      LC.Audio.init();
      this.drawMatch(this.arrival, 1, 0);
    }

    showHostWait(code) {
      this.waitCode = code;
      if (code === null) {
        this.stick = null;
        this.arrival.players[0].moving = false;
      }
      this.drawMatch(this.arrival, 1, this.time.now);
    }

    enterDuel(room) {
      this.waitCode = this.stick = null;
      this.room = room;
      this.hosting = room.role === 'host';
      this.me = this.hosting ? 0 : 1;
      room.state.players.forEach((p) => LC.Art.ensurePlayer(this, p.look));
      this.resetMatch(room.state);
      this.layout();
      room.onLost = (why) => { if (room.state.phase !== 'done' && !this.leaving) this.interrupted = why; };
    }

    resetMatch(m) {
      this.match = m.match;
      this.eventId = this.acc = this.nextSend = this.cheerUntil = this.resultAt = 0;
      this.cueTimes.clear();
      this.exitPrompt = this.cheeredResult = false;
      this.overlayCue = '';
      this.offeredRematch = false;
      this.targetId = null;
      this.onHide();
      this.pieces.list.forEach((piece) => this.tweens.killTweensOf(piece));
      this.pieces.removeAll(true);
      this.sparks = []; this.freeze = null; this.quake = null;
      this.combatFocus = null; this.focusBlend = 0;
      this.actors.clear();
      this.bolts.clear();
    }

    label(x, y, value, size, color) {
      return this.add.text(x, y, value, { fontFamily: LC.FONT, fontSize: size + 'px', color: color || '#fcebd0',
        stroke: '#211817', strokeThickness: 2, align: 'center' }).setOrigin(0.5);
    }

    paintField() {
      var g = this.add.graphics(), B = A.bounds;
      this.field.add(g);
      g.fillStyle(0x2b1d21).fillRoundedRect(3, 3, 474, 254, 10);
      g.fillStyle(0x513b3a).fillRoundedRect(9, 9, 462, 242, 9);
      g.lineStyle(2, 0x936351).strokeRoundedRect(13, 13, 454, 234, 8);
      g.fillStyle(0x765242).fillRoundedRect(31, 62, 418, 175, 8);
      g.fillStyle(0xbf8d57).fillRoundedRect(36, 69, 408, 161, 8);
      g.fillStyle(0xd0a468).fillRoundedRect(40, 76, 400, 148, 6);
      // Woven bamboo edging and repeated diamond stitches around the clay court.
      [65, 229].forEach(function (y) {
        for (var x = 44; x < 434; x += 12) {
          g.fillStyle(0xc19156).fillRect(x, y, 10, 3);
          g.fillStyle(0x725341).fillRect(x + 4, y + 1, 3, 1);
          g.fillStyle(0xe0bc79).fillRect(x, y, 2, 2);
        }
      });
      for (var y = 83; y < 224; y += 5) {
        for (var x = 44; x < 435; x += 7) {
          var n = (x * 19 + y * 7) % 31;
          if (n < 9) g.fillStyle(n < 4 ? 0xb88e58 : 0xe6bb7d, 0.58).fillRect(x + n % 3, y, n % 3 + 1, 1);
        }
      }
      g.lineStyle(1, 0xf2c580, 0.85).strokeRoundedRect(B.left + 2, B.top + 3, B.right - B.left - 4, B.bottom - B.top - 3, 3);
      g.lineStyle(2, 0xb88c55, 0.9).strokeCircle(240, 148, 30);
      g.lineStyle(1, 0xe7bf7e).strokeCircle(240, 148, 24);
      g.fillStyle(0xb58256, 0.65).fillPoints([{ x: 240, y: 133 }, { x: 252, y: 148 }, { x: 240, y: 163 }, { x: 228, y: 148 }], true);
      [103, 377].forEach(function (x, i) {
        g.lineStyle(1, cloth[i], 0.6).strokeCircle(x, 148, 15);
        g.fillStyle(cloth[i], 0.55).fillCircle(x, 148, 3);
      });
      this.fillStands(g);
      for (var bx of [54, 100, 380, 426]) {
        var i = bx < 240 ? 0 : 1;
        g.fillStyle(0xdbad73).fillRect(bx - 9, 36, 18, 2);
        g.fillStyle(cloth[i]).fillPoints([{ x: bx - 6, y: 38 }, { x: bx + 6, y: 38 }, { x: bx + 6, y: 55 },
          { x: bx, y: 60 }, { x: bx - 6, y: 55 }], true);
        g.fillStyle(colors[i], 0.9).fillRect(bx - 1, 44, 2, 8);
        g.lineStyle(1, 0xebca86).strokePoints([{ x: bx, y: 41 }, { x: bx + 4, y: 47 },
          { x: bx, y: 53 }, { x: bx - 4, y: 47 }], true);
      }
      this.gateBars = A.gates.map((p, i) => {
        var y = i ? 218 : 53;
        g.fillStyle(0x4c322c).fillRoundedRect(p.x - 22, y, 44, 30, 5);
        g.fillStyle(0x261c21).fillRoundedRect(p.x - 15, y + 3, 30, 23, 4);
        g.fillStyle(0xa17856).fillRect(p.x - 22, y + 5, 6, 24).fillRect(p.x + 16, y + 5, 6, 24);
        var bars = this.add.graphics();
        for (var x = -12; x <= 12; x += 6) bars.fillStyle(0x866847).fillRect(x, 0, 2, 20);
        bars.fillStyle(0xc49359).fillRect(-14, 4, 29, 2).fillRect(-14, 14, 29, 2);
        this.field.add(bars.setPosition(p.x, y + 5));
        for (var dx of [-27, 27]) {
          this.field.add(this.add.image(p.x + dx, y + 10, 'glow').setScale(0.66).setTint(0xffa94e)
            .setAlpha(0.55).setBlendMode(Phaser.BlendModes.ADD));
          g.fillStyle(0xf0a351).fillRect(p.x + dx - 1, y + 8, 3, 5);
        }
        return bars;
      });
      A.pillars.forEach(function (p) {
        var x = p[0], y = p[1], w = p[2], h = p[3];
        g.fillStyle(0x6a4d42, 0.3).fillEllipse(x + w / 2 + 3, y + h - 2, w + 14, 13);
        g.fillStyle(0x654e4c).fillRoundedRect(x, y - 11, w, h + 10, 3);
        g.fillStyle(0xa78c73).fillRect(x + 2, y - 10, w - 5, h + 6);
        g.fillStyle(0xd1b08b).fillRect(x - 1, y - 12, w + 2, 4);
        g.fillStyle(0x765853).fillRect(x, y + h - 6, w, 3);
      });
    }

    fillStands(g) {
      for (var row = 0; row < 3; row++) {
        var seat = 25 + row * 14;
        g.fillStyle(row % 2 ? 0x69493f : 0x5c4037).fillRect(26, seat - 5, 428, 7);
        g.fillStyle(0x815a46).fillRect(26, seat - 1, 428, 1);
        for (var col = 0; col < 29; col++) {
          if ((col + row * 3) % 13 === 0 || row >= 1 && col >= 13 && col <= 15) continue;
          var sx = 31 + col * 14.7 + row % 2 * 4, sy = seat - (col * 5 % 3) * 0.65;
          if (row === 2 && [54, 100, 380, 426].some(function (flag) { return Math.abs(sx - flag) < 8; })) continue;
          var look = (col * 3 + row * 5) % LC.Art.arenaSpectators, sheet = 'arena_villager_' + look + '_';
          var sprite = this.add.image(sx, sy, sheet + '0').setOrigin(0.5, 1).setScale(0.69 + row * 0.085)
            .setFlipX(col % 4 === 1);
          g.fillStyle(0x31232a, 0.5).fillEllipse(sx, sy - 1, 9, 3);
          this.field.add(sprite);
          this.spectators.push({ sprite: sprite, sheet: sheet, seat: sy, phase: row * 11 + col * 7, pose: 0 });
        }
      }
    }

    updateStands(time) {
      if (time < this.crowdNext) return;
      this.crowdNext = time + 95;
      var cheering = time < this.cheerUntil;
      this.spectators.forEach(function (fan) {
        var phase = (Math.floor(time / (cheering ? 150 : 235)) + fan.phase) % (cheering ? 9 : 19);
        var pose = cheering ? (phase < 3 ? 2 : phase < 5 ? 3 : phase < 8 ? 1 : 0) :
          (phase === 0 || phase === 2 ? 1 : phase === 8 && fan.phase % 3 === 0 ? 3 : 0);
        if (pose === fan.pose) return;
        fan.pose = pose;
        fan.sprite.setTexture(fan.sheet + pose).setY(fan.seat - (pose === 2 ? 2 : pose === 3 ? 1 : 0));
      });
    }

    button(text, width, height, color, press) {
      var c = this.add.container(), g = this.add.graphics();
      g.fillStyle(0x2c211d).fillRoundedRect(-width / 2, -height / 2, width, height, 6);
      g.lineStyle(2, color).strokeRoundedRect(-width / 2, -height / 2, width, height, 6);
      c.add([g, this.label(0, 1, text, 17)]);
      c.caption = c.list[1];
      c.setSize(width, height).setInteractive({ useHandCursor: true }).on('pointerdown', press);
      return c;
    }

    roundButton(point, text, press) {
      var r = point.r, size = (r + 6) * 2, c = this.add.container();
      c.r = r;
      c.caption = this.label(0, 0, text, r > 30 ? 18 : 13);
      c.icon = this.add.image(0, 0, 'px').setVisible(false);
      c.add([c.icon, c.caption]);
      c.setSize(size, size).setInteractive(new Phaser.Geom.Circle(size / 2, size / 2, size / 2), Phaser.Geom.Circle.Contains)
        .on('pointerdown', (p) => { c.pressedAt = this.time.now; press(p); });
      return c;
    }

    buildHud() {
      this.title = this.label(0, 0, 'Gelanggang Rimba', 25, '#ffd990');
      this.health = this.add.graphics();
      this.names = [this.label(0, 0, '', 18), this.label(0, 0, '', 18)];
      this.status = this.label(0, 0, '', 21, '#ffe097');
      this.help = this.label(0, 0, '', 15, '#e5bc91');
      this.touch = T.enabled(this);
      this.touchArt = this.circLayer(10);
      this.exit = this.touch ? this.roundButton(T.menu, 'II', () => this.requestExit()) : this.button('Leave', 74, 34, 0xae8058, () => this.requestExit());
      this.invite = this.button('', 228, 35, 0xd9a566, () => this.copyInvite());
      this.ai = this.button('Fight AI', 126, 35, 0xd9a566, () => LC.ArenaLobby.practice());
      var attack = (p) => { this.attackFinger = p.id; this.attackTap = this.time.now + 140; };
      var summon = () => { this.summonTap = this.time.now + 160; };
      this.attack = this.touch ? this.roundButton(T.use, 'USE', attack) : this.button('Attack', 104, 45, 0xd99259, attack);
      this.summon = this.touch ? this.roundButton(T.skills[0], '', summon) : this.button('Summon', 108, 45, 0x9cbd7d, summon);
      if (!this.touch) {
        this.summon.icon = this.add.image(-36, 0, 'px');
        this.summon.caption.setX(12).setFontSize(14);
        this.summon.add(this.summon.icon);
      }
      this.heal = this.touch ? this.roundButton(T.eat, 'HEAL', () => this.tap('heal')) : this.button('Heal [X]', 100, 45, 0xa9bf81, () => this.tap('heal'));
      this.skills = [0, 1].map((i) => {
        var press = () => this.tap('ability' + (i + 1));
        if (this.touch) return this.roundButton(T.skills[i + 1], '', press);
        var button = this.button('', 156, 39, 0x9c97c3, press);
        button.icon = this.add.image(-62, 0, 'px').setDisplaySize(16, 16);
        button.caption.setX(8).setFontSize(14);
        button.add(button.icon);
        return button;
      });
      this.gear = this.add.container();
      this.gearArt = this.add.graphics();
      this.gearIcon = this.add.image(0, 0, 'px');
      this.gear.add([this.gearArt, this.gearIcon]);
      this.hud.add([this.title, this.health, ...this.names, this.status, this.help, this.exit, this.invite, this.ai,
        this.gear, this.attack, this.summon, this.heal, ...this.skills]);
      this.overlay = this.add.container().setVisible(false);
      this.hud.add(this.overlay);
      var bg = this.add.graphics();
      this.panel(bg, -202, -65, 404, 145);
      this.result = this.label(0, -39, '', 24, '#ffe2a0');
      this.resultHint = this.label(0, -7, '', 17);
      this.cancel = this.button('Stay', 100, 38, 0x9a815f, () => this.requestExit());
      this.retry = this.button('Try Again', 132, 38, 0x9cbd7d, () => this.room.tryAgain());
      this.leave = this.button('Return', 116, 38, 0xd9a566, () => this.leaveMatch());
      this.overlay.add([bg, this.result, this.resultHint, this.cancel.setPosition(-78, 40), this.retry.setPosition(-78, 40), this.leave.setPosition(78, 40)]);
    }

    layout() {
      var w = this.scale.width, h = this.scale.height, safe = LC.safeArea();
      var center = Math.round(w / 2);
      var zoom = Math.min(w / (A.width - 16), h / (A.height - 22));
      this.fieldZoom = zoom;
      this.fieldAt = { x: Math.round((w - A.width * zoom) / 2), y: Math.round((h - A.height * zoom) / 2) };
      this.field.setPosition(this.fieldAt.x, this.fieldAt.y).setScale(zoom);
      this.paintSurround(w, h, zoom);
      this.title.setPosition(center, 60 + safe.t);
      this.names[this.me].setPosition(130 + safe.l, 33 + safe.t);
      this.names[1 - this.me].setPosition(w - 130 - safe.r, 33 + safe.t);
      this.status.setPosition(center, h - 82 - safe.b);
      this.help.setPosition(center, h - 28 - safe.b);
      this.invite.setPosition(center - 67, 102 + safe.t);
      this.ai.setPosition(center, this.invite.y);
      this.gear.setPosition(center, h - 36 - safe.b);
      this.overlay.setPosition(w / 2, h / 2);
      this.exit.setPosition(center, T.menu.y + safe.t);
      var bottom = h - 640 - safe.b, right = w - 960 - safe.r;
      this.joyX = T.stick.x + safe.l; this.joyY = T.stick.y + bottom;
      if (this.touch) {
        this.attack.setPosition(T.use.x + right, T.use.y + bottom);
        this.heal.setPosition(T.eat.x + right, T.eat.y + bottom);
        this.summon.setPosition(T.skills[0].x + right, T.skills[0].y + bottom);
        this.skills.forEach((b, i) => b.setPosition(T.skills[i + 1].x + right, T.skills[i + 1].y + bottom));
      } else {
        this.attack.setPosition(w - 65 - safe.r, h - 53 - safe.b);
        this.summon.setPosition(w - 182 - safe.r, h - 53 - safe.b);
        this.heal.setPosition(w - 292 - safe.r, h - 53 - safe.b);
        this.skills.forEach((b, i) => b.setPosition(w - (i ? 88 : 252) - safe.r, h - 100 - safe.b));
      }
    }

    paintSurround(w, h, zoom) {
      var g = this.surround.clear(), brick = Math.round(14 * zoom);
      g.fillStyle(0x553b36).fillRect(0, 0, w, h);
      for (var y = 0, row = 0; y < h; y += brick, row++) {
        for (var x = row % 2 ? -brick : 0, col = 0; x < w; x += brick * 2, col++) {
          var n = (col * 7 + row * 11) % 4;
          g.fillStyle([0x60443a, 0x68493f, 0x5a403b, 0x62473d][n]).fillRect(x + 1, y + 1, brick * 2 - 2, brick - 2);
        }
      }
    }

    keyboard(evt) {
      if (evt.code === 'Escape' && !evt.repeat) this.requestExit();
      if (evt.code === 'KeyF' && !evt.repeat && LC.canFullscreen()) LC.toggleFullscreen();
      if (this.room?.state.phase !== 'fight') return;
      if (evt.code === 'KeyE' || evt.code === 'Space') this.attackTap = this.time.now + 140;
      if (evt.code === 'KeyQ') this.summonTap = this.time.now + 160;
      if (evt.code === 'KeyX') this.tap('heal');
      if (evt.code === 'Digit1' || evt.code === 'Numpad1') this.tap('ability1');
      if (evt.code === 'Digit2' || evt.code === 'Numpad2') this.tap('ability2');
    }
    tap(key) { this.taps[key] = this.time.now + 160; }
    async copyInvite() {
      var code = this.waitCode;
      if (!code) return;
      try {
        await navigator.clipboard.writeText(code);
      } catch (error) {
        var input = document.createElement('textarea');
        input.value = code;
        input.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
        document.body.append(input);
        input.setAttribute('readonly', '');
        input.select();
        var copied;
        try { copied = document.execCommand?.('copy'); }
        catch (error) { copied = false; }
        finally { input.remove(); }
        if (!copied) { LC.Audio.sfx('arenaWarn'); return; }
      }
      if (this.waitCode === code) {
        this.copiedUntil = this.time.now + 1600;
        LC.Audio.sfx('arenaEquip');
      }
    }
    canMove() { return !this.exitPrompt && (this.waitCode !== null || this.room?.state.phase === 'fight'); }
    pressField(p, over) {
      if (!this.canMove() || this.overlay.visible || over?.length) return;
      if (this.room && this.selectTarget(p)) return;
      if (!this.touch || this.stick || !T.startsStick(p.x, p.y, this.scale.width)) return;
      this.stick = { id: p.id, bx: p.x, by: p.y, x: p.x, y: p.y };
    }
    selectTarget(pointer) {
      var x = (pointer.x - this.field.x) / this.field.scaleX, y = (pointer.y - this.field.y) / this.field.scaleY;
      var target = null, closest = Infinity;
      A.opponents(this.room.state, this.me).forEach((e) => {
        var sprite = this.actors.get(e.id);
        if (!sprite || Math.abs(x - sprite.x) > Math.max(11, sprite.displayWidth / 2 + 5) ||
          y < sprite.y - sprite.displayHeight - 5 || y > sprite.y + 7) return;
        var d = Math.hypot(x - sprite.x, y - (sprite.y - sprite.displayHeight / 2));
        if (d < closest) { closest = d; target = e; }
      });
      if (!target) return false;
      this.targetId = this.targetId === target.id ? null : target.id;
      return true;
    }
    dragStick(p) {
      if (this.stick?.id === p.id) T.drag(this.stick, p.x, p.y);
    }
    releaseTouch(p) {
      if (this.stick?.id === p.id) this.stick = null;
      if (this.attackFinger === p.id) this.attackFinger = null;
    }
    requestExit() {
      if (!this.room || this.room.state.phase === 'done' || this.interrupted) this.leaveMatch();
      else {
        this.exitPrompt = !this.exitPrompt;
        LC.Audio.tap(this.exitPrompt ? 'arenaBack' : 'arenaReady');
      }
    }
    leaveMatch() {
      if (this.leaving) return;
      var room = this.room;
      if (room && !room.solo && !this.interrupted && room.state.phase !== 'done') {
        if (this.hosting) {
          A.finish(room.state, 1, 'forfeit');
          room.send({ t: 'state', state: room.state });
        } else room.send({ t: 'forfeit' });
      }
      this.leaving = true;
      LC.Audio.tap('arenaBack');
      this.returnTo.forEach((key) => this.scene.resume(key));
      this.scene.stop();
    }

    controls(time) {
      if (!this.canMove()) return {};
      var k = this.keys, s = this.stick;
      var x = +(k.D.isDown || k.RIGHT.isDown) - +(k.A.isDown || k.LEFT.isDown);
      var y = +(k.S.isDown || k.DOWN.isDown) - +(k.W.isDown || k.UP.isDown);
      if (s) {
        var vec = T.vector(s);
        x = vec.x; y = vec.y;
      }
      if (!this.room) return { x: x, y: y };
      return { x: x, y: y, target: this.targetId, attack: k.E.isDown || k.SPACE.isDown || this.attackFinger !== null || time < this.attackTap,
        summon: k.Q.isDown || time < this.summonTap, heal: time < this.taps.heal,
        ability1: time < this.taps.ability1, ability2: time < this.taps.ability2 };
    }
    update(time, delta) {
      this.updateStands(time);
      this.updateHitFeel(Math.min(delta, 50) / 1000);
      var room = this.room;
      if (!room) {
        if (this.waitCode !== null) {
          A.walk(this.arrival.players[0], this.controls(time), Math.min(0.05, delta / 1000));
          this.drawMatch(this.arrival, 1, time);
        }
        return;
      }
      var m = room.state;
      if (m.match !== this.match) {
        this.resetMatch(m);
        LC.ArenaLobby.syncKit(m.players[this.me]);
      }
      var input = this.controls(time);
      if (!room.solo && room.connected && Date.now() - room.lastHeard > TIMEOUT) {
        if (m.phase !== 'done') this.interrupted = 'The connection timed out.';
        room.close();
      }
      if (!this.interrupted) {
        if (this.hosting && (room.solo || room.input)) {
          this.acc = Math.min(this.acc + delta / 1000, 0.15);
          var remote = !room.solo && Date.now() - room.lastHeard < 320 ? room.input : null;
          while (this.acc >= STEP) {
            A.step(m, [input, room.solo ? room.opponentInput() : remote], STEP);
            this.acc -= STEP;
          }
        }
        if (!room.solo && time >= this.nextSend) {
          this.nextSend = time + 55;
          if (this.hosting) room.send({ t: 'state', state: m });
          else room.send(Object.assign({ t: 'input' }, input));
        }
      }
      this.drawMatch(m, Math.min(1, delta / (this.hosting ? 28 : 59)), time);
    }

    drawMatch(m, lerp, time) {
      var live = new Set(), g = this.marks.clear();
      this.statusMarks.clear();
      if (m.phase === 'fight' && m.healDrop) this.drawHealDrop(g, m.healDrop, time);
      m.gates.forEach((gate, i) => {
        var at = A.gates[i], mob = gate.mob, warning = !mob && gate.warned;
        this.gateBars[i].setAlpha(warning || mob && mob.age < 1 ? 0.22 : 1);
        if (warning) {
          var opacity = 0.6 + Math.sin(time / 82) * 0.32;
          g.fillStyle(0xf2a457, opacity * 0.23).fillCircle(at.x, at.y, 17);
          g.lineStyle(1, 0xffce83, opacity).strokeCircle(at.x, at.y, 17);
        }
        if (!mob) return;
        this.drawMonster(mob, g, live, lerp, time);
      });
      (this.room ? m.players : [m.players[0]]).forEach((p, i) => {
        var x = Math.cos(p.face), y = Math.sin(p.face), dir = Math.abs(x) > Math.abs(y) ? 'side' : y < 0 ? 'up' : 'down';
        var sprite = this.renderActor(p, LC.Art.plKey(p.look) + '_' + dir + '_0', p.moving && LC.Art.walkKey(p.look) + '_' + dir, colors[i], A.hp, lerp, live);
        sprite.look = p.look;
        sprite.setFlipX((sprite.strikeUntil > this.time.now || dir === 'side') && x < 0);
        var summon = m.summons[i];
        if (summon) this.renderActor(summon, A.allies[summon.kind].tex, null, colors[i], 30, lerp, live);
      });
      this.removeMissing(this.actors, live);
      if (m.phase === 'fight') this.drawTarget(m, g);
      var shots = new Set();
      m.shots.forEach((bolt) => {
        var w = A.projectile(bolt.weapon), s = this.bolts.get(bolt.id);
        if (!s) {
          s = this.add.image(bolt.x, bolt.y - 8, w.shot);
          this.bolts.set(bolt.id, s); this.pieces.add(s);
        }
        shots.add(bolt.id);
        LC.CombatArt.shotTrail(g, bolt.x, bolt.y - 8, bolt.face, w.shot);
        s.setPosition(bolt.x, bolt.y - 8).setRotation(bolt.face).setDepth(bolt.y + 1);
      });
      this.removeMissing(this.bolts, shots);
      this.pieces.sort('depth');
      m.events.forEach((event) => { if (event.id > this.eventId) { this.eventId = event.id; this.effect(event); } });
      if (m.phase === 'done' && m.reason === 'knockout' && !this.cheeredResult) {
        this.cheeredResult = true;
        this.resultAt = time + 500;
        this.cheerUntil = this.time.now + 2400;
        LC.Audio.sfx('cheer');
      }
      this.drawHud(m, time);
    }

    drawMonster(mob, g, live, lerp, time) {
      var spec = A.monsters[mob.kind], variant = mob.variant || 0, swing = mob.swing > 0;
      var tex = spec.tex, anim = mob.moving && spec.anim, scale = 1, color = 0xefd6a4;
      if (mob.kind === 'zombie') {
        var key = 'grave_zombie_' + variant;
        var rising = mob.age < 1;
        tex = key + (rising ? '_rise_' + Math.min(4, Math.floor(mob.age * 5)) : swing ? '_2' : '_0');
        anim = !rising && !swing && mob.moving && key + '_walk';
        color = 0xc4d591; scale = 1.12;
        if (rising) g.fillStyle(0x614430, 0.48).fillEllipse(mob.x, mob.y, 29 - mob.age * 9, 10);
      } else if (mob.kind === 'siren') {
        var key = 'siren20_' + variant % 3;
        tex = key + (swing ? '_2' : '_0'); anim = !swing && key + '_swim';
        color = 0xa3f1ed; scale = 0.82;
        var wave = (time / 740) % 1;
        g.fillStyle(0x509aab, 0.22).fillEllipse(mob.x, mob.y, 31, 13);
        g.lineStyle(1, color, 0.22 + 0.45 * (1 - wave)).strokeEllipse(mob.x, mob.y, 25 + wave * 19, 9 + wave * 7);
        g.fillStyle(color, 0.86).fillCircle(mob.x - 11 - wave * 4, mob.y - 4 - wave * 13, 1.25);
      } else if (mob.kind === 'raptor') {
        if (swing || mob.wind > 0) { tex = 'wild_raptor_3'; anim = false; }
        color = 0xe8ad71;
      } else {
        tex = mob.asleep ? 'dune_giant_sleep_' + Math.floor(time / 670) % 2 :
          'dune_giant_' + (swing || mob.wind > 0 ? 2 : mob.moving ? Math.floor(time / 145) % 2 : 0);
        color = 0xe2bb85; scale = 0.61;
      }
      var sprite = this.renderActor(mob, tex, anim, color, spec.hp, lerp, live, scale);
      if (mob.kind === 'giant') this.drawGiantClub(mob, sprite, live);
      if (mob.wind > 0) {
        var charge = 1 - mob.wind / spec.wind;
        g.fillStyle(color, 0.11 + 0.21 * charge).fillCircle(mob.x, mob.y, spec.range);
        g.lineStyle(1 + charge * 2, color, 0.9).strokeCircle(mob.x, mob.y, spec.range);
      }
    }

    drawGiantClub(mob, sprite, live) {
      var key = mob.id + '_club', club = this.actors.get(key);
      if (!club) {
        club = this.add.image(sprite.x, sprite.y, 'dune_tree_club').setOrigin(0.22, 0.5).setScale(0.54);
        this.actors.set(key, club); this.pieces.add(club);
      }
      live.add(key);
      var curled = mob.asleep, flipped = sprite.flipX, hand = flipped ? -1 : 1;
      var angle = curled ? 0.12 : mob.swing > 0 ? 1.35 - 6.1 * mob.swing : mob.wind > 0 ? -1.05 : 0.26;
      var frame = this.textures.getFrame('dune_tree_club');
      club.setTexture(mob.stone > 0 ? LC.Art.arenaStatue(this, frame) : frame.texture.key);
      club.setPosition(sprite.x + hand * (curled ? 4 : 11), sprite.y - (curled ? 8 : 22))
        .setRotation(flipped ? Math.PI - angle : angle).setDepth(sprite.depth + 1).setAlpha(sprite.alpha);
    }

    drawTarget(m, g) {
      var enemy = A.aimTarget(m, this.me, this.targetId);
      if (this.targetId && enemy?.id !== this.targetId) this.targetId = null;
      var sprite = this.actors.get(enemy?.id);
      if (!sprite) return;
      var locked = !!this.targetId;
      g.lineStyle(locked ? 2 : 1, 0xffdf91, locked ? 1 : 0.58).strokeEllipse(sprite.x, sprite.y, 25, 9);
      if (locked) {
        var x = sprite.x, y = sprite.y - sprite.displayHeight - 7;
        g.fillStyle(0xffdf91).fillTriangle(x - 4, y - 4, x + 4, y - 4, x, y + 1);
      }
    }

    drawHealDrop(g, drop, time) {
      var x = drop.x, y = drop.y, fall = Math.max(0, (drop.left - A.dropLife + A.dropFall) / A.dropFall);
      var lift = fall * fall * 26, glow = 0.6 + 0.22 * Math.sin(time / 150);
      if (drop.left < 3 && Math.floor(time / 140) % 2) glow *= 0.4;
      g.fillStyle(0x254d39, 0.45).fillEllipse(x, y + 2, 20, 8);
      g.lineStyle(1, 0xb2fac3, glow).strokeEllipse(x, y + 1, 21, 9);
      y -= 7 + lift;
      g.fillStyle(0x79e6a6, glow * 0.32).fillCircle(x, y, 11);
      g.fillStyle(0x264638, 0.97).fillRoundedRect(x - 7, y - 7, 14, 14, 3);
      g.lineStyle(1, 0x9df7b2, 1).strokeRoundedRect(x - 7, y - 7, 14, 14, 3);
      g.fillStyle(0xd8ffd8).fillRect(x - 4, y - 1, 8, 2).fillRect(x - 1, y - 4, 2, 8);
    }

    removeMissing(map, present) {
      map.forEach(function (s, key) { if (!present.has(key)) { s.destroy(); map.delete(key); } });
    }
    renderActor(e, tex, anim, color, max, lerp, live, scale) {
      var s = this.actors.get(e.id), g = this.marks;
      if (!s) {
        s = this.add.sprite(e.x, e.y, this.textures.exists(tex) ? tex : 'ic_comp').setOrigin(0.5, 1);
        this.actors.set(e.id, s); this.pieces.add(s);
      }
      live.add(e.id);
      var now = this.time.now, held = !!(this.freeze && now < this.freeze.until && this.freeze.ids.has(e.id));
      var x = held ? s.x : Phaser.Math.Linear(s.x, e.x, lerp), y = held ? s.y : Phaser.Math.Linear(s.y, e.y, lerp);
      var squash = this.squashOf(s, now), size = scale || 1;
      if ((!(now < s.flashUntil) || e.stone > 0) && s.isTinted) s.clearTint();
      var shove = Math.max(0, (s.shoveUntil - now) / 230) || 0;
      s.setPosition(x, y).setDepth(y).setAlpha(e.hp > 0 ? 1 : 0.38)
        .setScale(size * (1 + squash * 0.38), size * (1 - squash * 0.38)).setRotation(shove * (s.shoveTilt || 0)).setFlipX(Math.cos(e.face) < 0);
      if (held) {   // the hit stop: hold the pose
        if (s.anims.isPlaying && !s.anims.isPaused) s.anims.pause();
      } else if (s.anims.isPaused) s.anims.resume();
      if (held) {
        // (the picture does not change until the hit stop ends)
      } else if (e.stone > 0) {
        if (s.anims.isPlaying) s.stop();
        if (!s.statue) {
          s.statue = LC.Art.arenaStatue(this, s.frame);
          s.setTexture(s.statue);
        }
      } else {
        if (s.statue) {
          s.statue = null;
          this.scatter(x, y - 7, 0xa9b9c5, 4);
          this.playCue('arenaStoneBreak');
        }
        if (s.strikeUntil > now) anim = s.strikeAnim;
        if (anim && this.anims.exists(anim)) s.play(anim, true);
        else {
          if (s.anims.isPlaying) s.stop();
          if (this.textures.exists(tex) && s.texture.key !== tex) s.setTexture(tex);
        }
      }
      g.fillStyle(0x433126, 0.37).fillEllipse(x, y, Math.max(20, s.displayWidth * 0.58), 8);
      g.lineStyle(1, color, 0.9).strokeEllipse(x, y, 19, 7);
      if (e.reflect > 0 || e.guard > 0) g.lineStyle(1, e.reflect > 0 ? 0xc9f8ff : 0xa9df82, 0.87).strokeCircle(x, y - 8, 12);
      var badgeY = y - s.displayHeight - 10;
      if (e.guard > 0 && e.hp > 0) LC.CombatArt.statusMark(this.statusMarks, 'guard', x - 9, badgeY, now);
      if (e.stone > 0 && e.hp > 0) LC.CombatArt.statusMark(this.statusMarks, 'stone', x + 9, badgeY, now);
      else if (e.stun > 0 && e.stunKind === 'lagu' && e.hp > 0) LC.CombatArt.statusMark(this.statusMarks, 'trance', x + 9, badgeY, now);
      else if (e.stun > 0) {
        var phase = this.time.now / 150;
        for (var i = 0; i < 3; i++) {
          var angle = phase + i * Math.PI * 2 / 3;
          g.fillStyle(0xffe3a0, 0.8).fillRect(x + Math.cos(angle) * 9 - 1, y - s.displayHeight - 7 + Math.sin(angle) * 3, 3, 3);
        }
      }
      if (e.slow > 0) g.lineStyle(1, 0xffa468, 0.9).strokeEllipse(x, y + 2, 15, 5);
      if (e.hp < max && e.hp > 0) {
        var h = s.displayHeight + 3;
        g.fillStyle(0x291c20).fillRect(x - 10, y - h, 20, 2);
        g.fillStyle(color).fillRect(x - 10, y - h, 20 * e.hp / max, 2);
      }
      return s;
    }

    playCue(name) {
      // One cue can cover several simultaneous targets of the same cast.
      var now = this.time.now;
      if (!name || now - (this.cueTimes.get(name) ?? -Infinity) < 85) return;
      this.cueTimes.set(name, now);
      LC.Audio.sfx(name);
    }

    scatter(x, y, color, count) {
      var shards = this.add.graphics().setPosition(x, y).setDepth(498);
      for (var i = 0; i < count; i++) {
        var angle = i * 2.4, reach = 5 + i % 4 * 3, px = Math.cos(angle) * reach, py = Math.sin(angle) * reach * 0.7;
        shards.fillStyle(color, 0.72 + i % 2 * 0.21).fillRect(px, py, 2 + i % 3, 2 + i % 2);
      }
      this.pieces.add(shards);
      this.tweens.add({ targets: shards, scale: 2.05, alpha: 0, duration: 340, onComplete: () => shards.destroy() });
    }

    playFighterPose(actor, kind) {
      actor.strikeAnim = LC.CombatArt.pose(this, actor.look, kind);
      actor.strikeUntil = this.time.now + 278;
      actor.play(actor.strikeAnim);
    }

    motionEffect(e) {
      var dash = e.type === 'dash', color = A.abilities[e.kind].color;
      var g = this.add.graphics().setDepth(497), sideX = -Math.sin(e.face), sideY = Math.cos(e.face);
      for (var i = -2; i <= 2; i++) {
        var x = sideX * i * 3, y = sideY * i * 3, lead = (i % 2 ? 8 : 4);
        g.lineStyle(i === 0 ? 2 : 1, color, i === 0 ? 0.95 : 0.55)
          .lineBetween(e.x + x - Math.cos(e.face) * lead, e.y + y - Math.sin(e.face) * lead - 6, e.toX + x, e.toY + y - 6);
      }
      this.pieces.add(g);
      this.tweens.add({ targets: g, alpha: 0, duration: 270, ease: 'Quad.Out', onComplete: () => g.destroy() });
      if (dash) LC.CombatArt.cast(this, 'langkah', e.toX, e.toY - 3, 18, this.pieces);
      else this.scatter(e.toX, e.toY - 3, 0xdac19c, 7);
      if (!dash) {
        var sprite = this.actors.get(e.target);
        if (sprite) { sprite.shoveUntil = this.time.now + 230; sprite.shoveTilt = Math.cos(e.face) * 0.34; }
      }
      this.playCue(dash ? 'dash' : 'arenaKnockback');
    }

    monsterAttackEffect(e) {
      var spec = A.monsters[e.kind], dir = e.face, g = this.add.graphics().setDepth(e.y + 9);
      var x = e.x, y = e.y - 6, spectral = e.kind === 'siren';
      var color = spectral ? 0xaefff2 : e.kind === 'giant' ? 0xf9d191 : 0xffa778;
      if (spectral) {
        [0.4, 0.63, 0.88].forEach(function (size) { g.lineStyle(1.4, color, 0.84).strokeEllipse(x, y, 2 * spec.range * size, spec.range * size); });
      } else {
        var turns = e.kind === 'giant' ? 2.3 : 0.92;
        for (var i = 0; i < 3; i++) {
          g.lineStyle(1 + (i === 1 ? 1 : 0), color, 0.93 - i * 0.18).beginPath()
            .arc(x, y, spec.range - i * 4, dir - turns * 0.7 + i * 0.12, dir + turns * 0.42 + i * 0.12).strokePath();
        }
      }
      this.pieces.add(g);
      this.tweens.add({ targets: g, alpha: 0, duration: 360, onComplete: () => g.destroy() });
      this.scatter(x + Math.cos(dir) * spec.range * 0.55, y + Math.sin(dir) * spec.range * 0.55, color, 6);
      this.playCue(monsterSounds[e.kind].monsterHit);
    }

    effect(e) {
      if (e.type === 'start' || e.type === 'spawn') this.cheerUntil = this.time.now + 1700;
      else if (e.type === 'hit' || e.type === 'summon' || e.type === 'ability') this.cheerUntil = Math.max(this.cheerUntil, this.time.now + 620);
      if (e.type === 'attack') {
        var w = A.weapon(e.weapon), actor = this.actors.get(e.actor);
        var swing = LC.CombatArt.strike(this, e.x, e.y - 7, e.face, e.weapon, w, this.pieces);
        if (actor) {
          actor.swing = swing;
          this.playFighterPose(actor, LC.CombatArt.style(e.weapon, w.ranged));
        }
        LC.Audio.sfx(w.sound);
      } else if (e.type === 'heal') {
        this.floatNumber(e.x, e.y - 21, '+' + e.amount, '#c1f6a3');
        this.scatter(e.x, e.y - 12, 0xc3f5a0, 7);
        this.playCue('arenaHeal');
      } else if (e.type === 'healDrop') {
        this.playCue('arenaDrop');
      } else if (e.type === 'stone') {
        this.scatter(e.x, e.y - 8, 0xaac6d8, 9);
        this.playCue('arenaStoneSet');
      } else if (e.type === 'shove' || e.type === 'dash') {
        this.motionEffect(e);
      } else if (e.type === 'guard') {
        this.scatter(e.x, e.y - 8, 0xc2f3a5, 6);
        this.playCue('arenaShieldHit');
      } else if (e.type === 'ability') {
        var a = A.abilities[e.kind], caster = this.actors.get(e.actor);
        if (caster) this.playFighterPose(caster, 'cast');
        LC.CombatArt.cast(this, e.kind, e.x, e.y - 7, a.range || 19, this.pieces);
        this.playCue(e.reflected ? 'arenaReflect' : spellSounds[e.kind]);
      } else if (e.type === 'hit') {
        this.hitEffect(e);
        LC.Audio.sfx('hurt');
      } else if (e.type === 'monsterHit') {
        this.monsterAttackEffect(e);
      } else if (e.type === 'monsterWind' || e.type === 'monsterWake') {
        this.playCue(monsterSounds[e.kind][e.type]);
      } else if (e.type === 'summon' || e.type === 'assist') {
        var ring = this.add.graphics().setDepth(e.y + 8);
        if (e.type === 'assist') ring.lineStyle(2, 0xd1ffa3, 0.83).lineBetween(e.x, e.y - 7, e.toX, e.toY - 7);
        else ring.lineStyle(2, 0xa9f7a6, 0.82).strokeCircle(e.x, e.y, 20);
        this.pieces.add(ring);
        this.tweens.add({ targets: ring, alpha: 0, duration: 330, onComplete: () => ring.destroy() });
        LC.Audio.sfx(e.type === 'summon' ? 'cast' : 'toss');
      } else if (e.type === 'gong' || e.type === 'start') {
        this.playCue('arenaGong');
        if (e.type === 'start') { LC.Audio.setBattle(true); LC.Audio.sfx('cheer'); }
      } else if (e.type === 'spawn') {
        var gate = A.gates[e.gate];
        this.scatter(gate.x, gate.y, e.kind === 'siren' ? 0xadf2eb : 0xd3a174, 11);
        this.playCue(monsterSounds[e.kind].spawn);
      }
    }

    // the six-part hit feel (as in src/hit-feel.js): shake, hit stop, white flash, damage number, sparks, squash.
    // The fight itself never stops (it is shared over the network): only the pictures hold still.
    hitEffect(e) {
      var H = LC.HitFeel, now = this.time.now, sprite = this.actors.get(e.target), height = sprite?.displayHeight || 20;
      var from = e.from != null ? this.actors.get(e.from) : null, melee = !!e.melee;
      if (melee && from?.swing?.active) {
        from.swing.contact = true;
        if (from.anims.currentAnim?.key === from.strikeAnim) from.anims.pause(from.anims.currentAnim.frames[2]);
      }
      var stop = (melee ? H.STOP : H.STOP_FAR) * 1000, going = this.freeze && now < this.freeze.until;
      if (sprite) {
        if (!sprite.statue) { sprite.flashUntil = now + H.FLASH * 1000; sprite.setTintFill(0xffffff); }
        sprite.squashAt = now; sprite.squashEnd = now + stop; sprite.squashAmt = sprite.statue ? 0.5 : 1;
      }
      var ids = going ? this.freeze.ids : new Set();
      ids.add(e.target);
      if (melee && e.from != null) ids.add(e.from);
      this.freeze = { until: Math.max(now + stop, going ? this.freeze.until : 0), ids: ids };
      var mine = this.myId();
      var impact = H.impact(melee, e.heavy || (e.weapon && LC.CombatArt.style(e.weapon, false) === 'heavy'));
      if (mine != null && (e.target === mine || e.from === mine)) {
        this.shakeField(impact.pixels, impact.ms);
        this.combatFocus = { from: e.from, target: e.target, until: now + 1800 };
      }
      var dx = from ? e.x - from.x : 0, dy = from ? e.y - from.y : 0, d = Math.hypot(dx, dy);
      if (sprite && !sprite.statue) {
        sprite.shoveUntil = now + stop + 230;
        sprite.shoveTilt = H.reducedMotion() ? 0 : (d ? dx / d : 1) * 0.26;
      }
      LC.CombatArt.impact(this, e.x, e.y - height * 0.45, Math.atan2(dy, dx), impact.sparks >= 10, this.pieces);
      this.burstSparks(e.x - (d ? dx / d * 5 : 0), e.y - height * 0.45, d ? dx / d : 0, d ? dy / d : 0, impact.sparks);
      this.floatNumber(e.x + (e.id % 3 - 1) * 7, e.y - height - 5, '-' + e.amount, '#ffd38e');
    }
    myId() {
      var m = this.room && this.room.state, p = m && m.players[this.me];
      return p ? p.id : null;
    }
    // 1 = squashed flat and wide: held through the hit stop, then a springy bounce back (below 0: stretched tall)
    squashOf(s, now) {
      if (!s.squashAt) return 0;
      if (now < s.squashEnd) return s.squashAmt;
      var t = (now - s.squashEnd) / 1000;
      if (t >= 0.42) { s.squashAt = 0; return 0; }
      return Math.exp(-t * 9) * Math.cos(t * 30) * s.squashAmt;
    }
    shakeField(px, ms) {
      if (LC.HitFeel.reducedMotion()) return;
      var now = this.time.now;
      if (this.quake && now < this.quake.end && this.quake.px > px) return;
      this.quake = { px: px, start: now, end: now + ms };
    }
    burstSparks(x, y, dx, dy, count) {
      var n = LC.HitFeel.sparkCount(count), aim = dx || dy ? Math.atan2(dy, dx) : null;
      for (var i = 0; i < n; i++) {
        var a = aim === null ? Math.random() * Math.PI * 2 : aim + (Math.random() - 0.5) * 2.4, sp = 60 + Math.random() * 120;
        var big = Math.random() < 0.4, r = this.add.rectangle(x, y, 1, 1, 0xffffff).setDepth(500).setScale(big ? 2 : 1);
        this.pieces.add(r);
        this.sparks.push({ r: r, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70, t: 0, life: 0.3 + Math.random() * 0.25, big: big });
      }
    }
    // every frame: the sparks fly and fall, cooling from white to red, and the shake dies away fast
    updateHitFeel(dt) {
      var list = this.sparks || (this.sparks = []), colors = [0xffffff, 0xfff4b8, 0xffc23d, 0xff7a1c, 0xd8381c];
      for (var i = list.length - 1; i >= 0; i--) {
        var k = list[i];
        k.t += dt;
        if (k.t >= k.life || !k.r.active) { k.r.destroy(); list.splice(i, 1); continue; }
        k.vy += 520 * dt; k.vx *= 1 - 2.5 * dt;
        k.r.x += k.vx * dt; k.r.y += k.vy * dt;
        var f = k.t / k.life;
        k.r.setFillStyle(colors[Math.min(4, Math.floor(f * 5))]);
        if (k.big && f > 0.5) { k.big = false; k.r.setScale(1); }
      }
      var q = this.quake, at = this.fieldAt, now = this.time.now;
      if (!at) return;
      var focus = this.combatFocus, from = focus && this.actors.get(focus.from), target = focus && this.actors.get(focus.target);
      var active = focus && now < focus.until && from && target && this.room?.state.phase === 'fight' &&
        !this.exitPrompt && !LC.HitFeel.reducedMotion();
      this.focusBlend = Phaser.Math.Linear(this.focusBlend || 0, active ? 1 : 0, 1 - Math.exp(-dt * (active ? 4 : 3)));
      var zoom = this.fieldZoom * (1 + this.focusBlend * 0.055);
      var fx = active ? (from.x + target.x) / 2 : A.width / 2, fy = active ? (from.y + target.y) / 2 : A.height / 2;
      this.focusX = Phaser.Math.Linear(this.focusX ?? A.width / 2, fx, 1 - Math.exp(-dt * 4));
      this.focusY = Phaser.Math.Linear(this.focusY ?? A.height / 2, fy, 1 - Math.exp(-dt * 4));
      var x = at.x - (zoom - this.fieldZoom) * this.focusX;
      var y = at.y - (zoom - this.fieldZoom) * this.focusY;
      this.field.setScale(zoom);
      if (q && now < q.end) {
        var amp = q.px * Math.pow(1 - (now - q.start) / (q.end - q.start), 3);
        this.field.setPosition(Math.round(x + (Math.random() * 2 - 1) * amp), Math.round(y + (Math.random() * 2 - 1) * amp));
      } else {
        this.quake = null;
        this.field.setPosition(x, y);
      }
    }

    floatNumber(x, y, text, color) {
      var number = this.label(x, y, text, 15, color).setStroke('#35211c', 3).setDepth(501).setScale(1.7);
      this.pieces.add(number);
      this.tweens.add({ targets: number, scale: 1, duration: 160, ease: 'Back.Out' });
      this.tweens.add({ targets: number, y: y - 19, duration: 660, ease: 'Quad.Out' });
      this.tweens.add({ targets: number, alpha: 0, delay: 270, duration: 390, onComplete: () => number.destroy() });
    }

    drawGear(p, visible) {
      this.gear.setVisible(visible);
      if (!visible) return;
      var g = this.gearArt.clear();
      g.fillStyle(0x5a4024, 0.9).fillRoundedRect(-24, -24, 48, 48, 6);
      g.lineStyle(2, 0xffd166).strokeRoundedRect(-24, -24, 48, 48, 6);
      this.fitIcon(this.gearIcon, A.weapon(p.weapon).tex, 34);
    }

    fitIcon(image, key, size, fallback = 'ic_comp') {
      if (!this.textures.exists(key)) key = fallback;
      if (image.texture.key !== key) image.setTexture(key);
      return image.setScale(size / Math.max(image.width, image.height));
    }

    drawTouchButton(button, color, time, state) {
      if (!button.visible) return;
      var L = this.touchArt, cd = state?.cool || 0, ready = state?.ready, spent = state?.spent;
      var r = button.r, pressed = time - (button.pressedAt ?? -Infinity) < 140;
      L.disc(button.x, button.y, r, pressed ? 0x5a4024 : 0x1e1510, pressed ? 0.95 : 0.78);
      if (cd) L.pie(button.x, button.y, r - 2, cd, 0x000000, 0.58);
      if (spent) L.disc(button.x, button.y, r - 2, 0x000000, 0.55);
      L.ring(button.x, button.y, r, ready ? color : 0xd9a94e, 0.9, ready ? 3 : 2);
      if (ready) L.ring(button.x, button.y, r + 4, color, 0.25 + 0.16 * Math.sin(time / 200), 2);
    }

    drawTouch(p, walking, time) {
      var L = this.touchArt, cfg = T.stick;
      L.begin();
      if (walking) {
        var s = this.stick, bx = s ? s.bx : this.joyX, by = s ? s.by : this.joyY;
        L.disc(bx, by, cfg.r, 0x1e1510, s ? 0.45 : 0.25);
        L.ring(bx, by, cfg.r, 0xd9a94e, s ? 0.8 : 0.35, 2);
        L.disc(s ? s.x : bx, s ? s.y : by, cfg.knob, 0xf2d06b, s ? 0.85 : 0.3);
      }
      this.drawTouchButton(this.exit, 0xffd166, time);
      this.drawTouchButton(this.attack, 0xffd166, time);
      this.drawTouchButton(this.heal, 0x9cbd7d, time, { ready: p.hp < A.hp && !p.healed, spent: p.healed });
      this.drawTouchButton(this.summon, 0x9cbd7d, time, { ready: !p.used, spent: p.used });
      this.skills.forEach((b, i) => {
        var ability = A.abilities[p.abilities[i]];
        if (!ability || !b.visible) return;
        this.drawTouchButton(b, ability.color, time, {
          ready: !p.cool[i] && (!ability.passive || !p.revived),
          spent: ability.passive && p.revived, cool: p.cool[i] / (ability.cd || 1)
        });
      });
      L.end();
    }

    drawHud(m, time) {
      var g = this.health.clear(), result = m.phase === 'done', self = m.players[this.me], prompt = this.exitPrompt && !result && !this.interrupted;
      var active = !!this.room && m.phase === 'fight' && !prompt && !this.interrupted;
      var waiting = !this.room;
      var hosting = waiting && this.waitCode !== null;
      LC.ArenaLobby.showPrep(m, !prompt && !this.interrupted);
      this.hud.setVisible(hosting || !waiting && !LC.ArenaLobby.isOpen);
      m.players.forEach((p, i) => {
        var n = this.names[i], y = n.y + 14;
        n.setVisible(!waiting);
        if (waiting) return;
        var tag = i === this.me ? ' (You)' : this.room.solo ? ' (AI)' : '';
        n.setText(p.name + tag + '   ' + p.hp + ' HP');
        this.panel(g, n.x - 118, n.y - 21, 236, 64);
        this.bar(g, n.x - 102, y, 204, 9, Phaser.Math.Clamp((p.hp - A.barHP) / A.barHP, 0, 1), colors[i]);
        this.bar(g, n.x - 102, y + 13, 204, 9, Math.min(1, p.hp / A.barHP), 0xf2c268);
      });
      var warnings = m.gates.filter((gate) => gate.warned && !gate.mob).map((gate) => A.monsters[A.rotation[m.gates.indexOf(gate)][gate.next]].name);
      var status = result ? '' : m.phase === 'prepare' ? 'Preparing' :
        warnings.length ? 'Gate opening · ' + warnings.join(' and ') : m.age < 2 ? 'Fight!' : '';
      if (waiting) status = this.waitCode ? 'Waiting for your opponent' : hosting ? 'Opening the arena…' : 'At the arena gate';
      this.status.setText(status);
      this.invite.setVisible(hosting && !!this.waitCode);
      this.invite.input.enabled = this.invite.visible;
      if (this.invite.visible) this.invite.caption.setText((time < this.copiedUntil ? 'Copied · ' : 'Invite code · ') + this.waitCode);
      this.ai.setVisible(hosting).setX(this.title.x + (this.invite.visible ? 120 : 0));
      this.ai.input.enabled = hosting;
      var hasAlly = !!self.ally;
      var movement = this.touch ? 'Drag left to move' : 'WASD / Arrows to move';
      this.help.setText(hosting ? movement : active && !this.touch ? movement + '   ·   E / Space to attack' + (hasAlly ? '   ·   Q summon' : '') : '');
      this.summon.setVisible(active && hasAlly).setAlpha(self.used ? 0.38 : 1);
      this.summon.input.enabled = active && hasAlly && !self.used;
      if (hasAlly) {
        this.fitIcon(this.summon.icon, A.allies[self.ally].tex, this.touch ? 34 : 22).setVisible(true);
        if (this.touch) this.summon.caption.setText('SUMMON').setY(this.summon.r + 13);
      }
      this.attack.setVisible(active);
      this.attack.input.enabled = active;
      this.heal.setVisible(active).setAlpha(self.healed ? 0.38 : 1);
      this.heal.input.enabled = active && !self.healed && self.hp < A.hp;
      this.skills.forEach((button, i) => {
        var ability = A.abilities[self.abilities[i]], cooldown = Math.ceil(self.cool[i]);
        button.setVisible(active && !!ability);
        button.input.enabled = active && !!ability && !ability.passive && !cooldown;
        button.setAlpha(cooldown || ability?.passive && self.revived ? 0.5 : 1);
        if (ability) {
          this.fitIcon(button.icon, ability.icon, this.touch ? 35 : 16, 'ic_batu').setVisible(true);
          var remaining = cooldown ? String(cooldown) : '';
          button.caption.setText(this.touch ? remaining : ability.name + (cooldown ? ' · ' + remaining + 's' : ability.passive ? ' · Auto' : ' [' + (i + 1) + ']'));
          if (this.touch) {
            button.setAlpha(1);
            button.icon.setAlpha(cooldown || ability.passive && self.revived ? 0.5 : 1);
          }
        }
      });
      this.drawGear(self, this.touch && active);
      if (this.touch) this.drawTouch(self, active || hosting, time);
      this.overlay.setVisible(!!(result && time >= this.resultAt || prompt || this.interrupted));
      if (!this.overlay.visible) return;
      var retry = result && m.reason === 'knockout' && (this.room.solo || this.room.connected);
      var voted = retry && m.retry[this.me];
      // The result opens after the knockout cheer. A vote can arrive later from either player.
      if (!prompt) {
        if (retry) this.offeredRematch = true;
        var lostRematch = this.offeredRematch && !retry;
        var cue = this.interrupted || lostRematch ? 'arenaWarn' : voted ? 'arenaWait' : retry && m.retry[1 - this.me] ? 'arenaReady' :
          m.winner === null ? 'arenaDraw' : m.winner === this.me ? 'arenaWin' : 'arenaLoss';
        if (cue !== this.overlayCue) LC.Audio.sfx(cue);
        this.overlayCue = cue;
      }
      this.cancel.setVisible(prompt);
      this.cancel.input.enabled = prompt;
      this.retry.setVisible(!!retry).setAlpha(voted ? 0.45 : 1);
      this.retry.input.enabled = !!retry && !voted;
      this.leave.x = prompt || retry ? 78 : 0;
      this.result.setText(prompt ? 'Leave the duel?' : this.interrupted ? 'Duel interrupted' :
        m.winner === null ? 'Draw' : m.winner === this.me ? 'You win!' : 'You were defeated');
      var retryHint = voted ? 'Waiting for your opponent to accept.' : retry && m.retry[1 - this.me] ? 'Your opponent wants a rematch.' : '';
      var leaveHint = this.room.solo ? 'Return to the previous screen.' : 'Leaving gives your opponent the win.';
      var summary = m.reason === 'forfeit' ? 'Your opponent left the arena.' :
        m.winner === null ? 'Both fighters fell.' : m.players[m.winner].name + ' is the last one standing.';
      this.resultHint.setText(prompt ? leaveHint : this.interrupted || retryHint || summary);
      if (result || this.interrupted) LC.Audio.setBattle(false);
    }
  };
  var ui = LC.UIScene.prototype;
  Object.assign(LC.ArenaScene.prototype, { circTex: ui.circTex, circLayer: ui.circLayer, panel: ui.panel, bar: ui.bar });
})(window.LC);
