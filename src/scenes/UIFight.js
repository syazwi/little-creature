/* UI, fights that play like the 5v5 (v3.123). When a fight starts the farm buttons step aside for the 5v5's layout, and
 * they come back 3 seconds after it ends. The rules (who you attack, walking up to them) are in WorldFight.js.
 *  Touch: a big Attack button with your weapon on it, your three main abilities close round it, the others in a ring
 *    outside, then Eat, the weapon swap, and USE only when there is something to use. Langkah Semaun can be dragged to aim.
 *  Computer: right-click walks and attacks, A attacks the nearest, S stops, and Q, W and R are the three main abilities.
 *    Whoever walks with WASD can keep it (Pause > Fight controls): then Space attacks and every ability keeps its letter.
 * New abilities go in UIBattlePad.js (LC.PAD_ABILITIES) and get their name in NAMES below.
 * Mixed into LC.UIScene. Loaded after WorldFight.js and every file that adds a button or a key. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var U = LC.UIScene.prototype, STICK = LC.TouchHUD.stick, FARM_STICK = { r: STICK.r, knob: STICK.knob };
  var C = { panel: 0x211a2c, pick: 0x55394b, edge: 0xa47a62, gold: 0xffc94a, red: 0xe76f51, dark: 0x181425 };   // the 5v5's colours
  var KEYS = ['Q', 'W', 'R'], ACT = { KeyE: 1, Space: 1, Enter: 1 }, WALK = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1 };
  var NAMES = { stone: 'Sumpahan Batu', dash: 'Langkah Semaun', nek: 'Nek Lampai', wau: 'Bualang', angin: 'Angin Bualang', lagu: 'Lagu Mayang',
    pantul: 'Mantera Pantul', sekawan: 'Empat Sekawan', hilai: 'Hilai Maya', tiger: 'Harimau Cahaya', suria: 'Mantera Suria' };
  // until you choose: an attack, a way out and a way to stop them come first
  var FIRST = ['suria', 'dash', 'stone', 'hilai', 'sekawan', 'lagu', 'angin', 'nek', 'wau', 'tiger', 'pantul'];

  // ------------------------------------------------------------------ the three main abilities, kept on this device
  var main = null;
  LC.fightMain = function () {
    if (main) return main;
    try { main = JSON.parse(localStorage.getItem('littleCreature.fightMain')); } catch (e) { /* unreadable: the usual three */ }
    return (main = Array.isArray(main) ? main.slice(0, 3) : []);
  };
  LC.setFightMain = function (list) { main = list; try { localStorage.setItem('littleCreature.fightMain', JSON.stringify(list)); } catch (e) { /* storage blocked: this session only */ } };
  // [main, main, main, the others...]: a main place may be empty while you have fewer than three
  function abilities(W) {
    var have = LC.PAD_ABILITIES.filter(function (a) { return a.has(W); }), saved = LC.fightMain(), out = [null, null, null], i;
    function take(id) { for (var k = 0; k < have.length; k++) if (have[k].id === id) return have.splice(k, 1)[0]; return null; }
    for (i = 0; i < 3; i++) if (saved[i]) out[i] = take(saved[i]);
    for (i = 0; i < 3; i++) for (var n = 0; n < FIRST.length && !out[i]; n++) out[i] = take(FIRST[n]);
    return out.concat(have);
  }
  LC.fightAbilities = abilities;

  // ------------------------------------------------------------------ where the buttons go
  // Touch: from the bottom-right corner, the same places as BUTTONS in moba-ui.js. [x, y, radius]
  var PHONE = { attack: [-104, -104, 62], m0: [-262, -93, 44], m1: [-221, -210, 44], m2: [-101, -266, 48], use: [-368, -62, 40], eat: [-176, -36, 31], swap: [-39, -187, 32], cancel: [-104, -440, 40],
    o: [[-349, -160, 33], [-309, -262, 33], [-212, -308, 33], [-122, -360, 33], [-41, -333, 33], [-428, -134, 33], [-395, -236, 33], [-286, -354, 33]] };
  function places(ui) {
    var P = {}, W = ui.scale.width, touch = ui.touchOn, o = ui.anchorOff(touch ? 'br' : 'bc'), i;
    if (touch) {
      // a tablet is nearly square: everything a little smaller, and the left side lifted over the hotbar
      var small = W < 1130, q = small ? 0.8 : 1, hot = ui.anchorOff('bc').x + 736, x0 = 960 + o.x, y0 = 640 + o.y;
      var put = function (id, v) {
        var x = x0 + v[0] * q, y = y0 + v[1] * q - (small && id !== 'eat' ? 26 : 0), r = Math.round(v[2] * q);
        if (small && x - r < hot) y = Math.min(y, y0 - 76 - r);
        P[id] = [Math.round(x), Math.round(y), r];
      };
      Object.keys(PHONE).forEach(function (id) { if (id !== 'o') put(id, PHONE[id]); });
      PHONE.o.forEach(function (v, i) { put('o' + i, v); });
      return P;
    }
    // computer: Attack and the three main abilities left of the hotbar, the others right of it in two rows
    var left = 232 + o.x, right = 728 + o.x, y = 640 + o.y - 37, wide = left >= 290, r = wide ? 30 : 25, gap = wide ? 68 : 54;
    ['attack', 'm0', 'm1', 'm2'].forEach(function (id, k) { P[id] = [Math.round(left - 14 - r - (3 - k) * gap), y, r]; });
    for (i = 0; i < 8; i++) P['o' + i] = [Math.round(right + 38 + (i % 4) * 54), y + 4 - (i > 3 ? 58 : 0), 24];
    P.walk = [Math.round(left - 14 - r - 1.5 * gap), y - r - 24, 0];
    return P;
  }

  Object.assign(U, {
    fightMode: function () {
      var W = this.world, F = W && W.fight;
      return !!(F && F.on && !this.modal && !W.sleeping && !W.leaving && !W.cutscene);
    },
    buildFight: function () {
      var self = this, B = this.fb = { list: [], by: {}, on: false };
      this.fDash = this.fWalk = this.fTap = null; this.fCursor = '';
      B.L = this.circLayer(74); B.top = this.circLayer(76);
      B.g = this.add.graphics().setDepth(74);
      var ids = ['attack', 'm0', 'm1', 'm2', 'o0', 'o1', 'o2', 'o3', 'o4', 'o5', 'o6', 'o7', 'use', 'eat', 'swap', 'cancel'];
      ids.forEach(function (id) {
        var b = { id: id, x: 0, y: 0, r: 0, ab: null, downT: -1e9, was: 0, glow: 0 };
        b.icon = self.add.image(0, 0, 'i_hoe').setDepth(75).setVisible(false);
        b.num = self.txt(0, 0, '', 24, '#ffffff', { ox: 0.5, oy: 0.5, stroke: 5 }).setDepth(77).setVisible(false);
        b.num.setFontFamily(LC.digits(LC.FONT));
        b.key = self.txt(0, 0, '', 18, '#ffd694', { ox: 0.5, oy: 0.5, stroke: 5 }).setDepth(77).setVisible(false);
        b.hit = self.add.zone(0, 0, 80, 80).setDepth(id === 'attack' ? 79 : id[0] === 'm' ? 78.5 : 78).setVisible(false).setInteractive(new Phaser.Geom.Circle(40, 40, 40), Phaser.Geom.Circle.Contains);
        b.hit.isTouchBtn = true;
        b.hit.on('pointerdown', function (p) { if (self.fightMode() && !(p.button > 0)) self.fightPressed(b, p); });
        B.list.push(b); B.by[id] = b;
      });
      B.by.cancel.icon.setTexture('moba', 'ic_cancel');
      B.restu = this.add.image(0, 0, 'ic_restu').setDepth(77).setVisible(false);
      // computer: what walks, and a click to change it
      B.walk = this.txt(0, 0, '', 16, '#fbecc8', { ox: 0.5, oy: 0.5 }).setDepth(77).setVisible(false);
      B.walkHit = this.add.zone(0, 0, 210, 30).setDepth(78).setVisible(false).setInteractive({ useHandCursor: true });
      B.walkHit.isTouchBtn = true;
      B.walkHit.on('pointerdown', function () { if (!self.modal) { self.fightSwitchWalk(); } });

      this.input.on('pointerdown', function (p, over) { if (!(over && over.length)) self.fightClick(p); });
      this.input.on('pointermove', function (p) { self.fightDrag(p); });
      this.input.on('pointerup', function (p) { self.fightUp(p); });
      this.input.on('pointerupoutside', function (p) { self.fightUp(p); });
      this.input.keyboard.on('keyup', function (ev) {
        var F = self.world && self.world.fight;
        if (F && F.held === 'key' && (ev.code === 'KeyA' || ACT[ev.code])) F.held = null;
      });
      // right-click belongs to the game
      var canvas = this.game.canvas, menu = function (e) { e.preventDefault(); };
      canvas.addEventListener('contextmenu', menu);
      this.events.once('shutdown', function () {
        canvas.removeEventListener('contextmenu', menu);
        STICK.r = FARM_STICK.r; STICK.knob = FARM_STICK.knob;
        self.fightCursor('');
      });
    },

    // ---------------------------------------------------------------- pressing them
    fightPressed: function (b, p) {
      var W = this.world, F = W.fight;
      b.downT = this.time.now;
      LC.Audio.init();
      if (b.id === 'attack') { F.held = 'p' + p.id; W.fightPress(); }
      else if (b.ab) {
        if (b.ab.id === 'dash' && this.touchOn) this.fDash = { id: p.id, x: p.x, y: p.y, drag: false };   // leaps when you let go
        else this.fightCast(b.ab);
      }
      else if (b.id === 'use') this.pressKey('KeyE');
      else if (b.id === 'eat') this.fightEat();
      else if (b.id === 'swap') {
        var j = this.fightNextWeapon();
        if (j >= 0) { this.selectSlot(j); F.last = j; this.floatText(W.player.x, W.player.y - 26, LC.ITEMS[this.S.inv[j].id].name, '#ffd166'); }
      }
    },
    fightCast: function (ab) {
      if (!ab) return;
      if (ab.id === 'dash') this.fightDash(); else if (ab.act) ab.act(this); else this.pressKey(ab.key);
    },
    // Langkah Semaun goes where you aim: the way you drag, the way you walk, or towards the mouse
    fightDash: function (v) {
      var W = this.world, p = W.player, m = this.input.activePointer, q;
      if (W.dashLeft() > 0) { LC.Audio.sfx('error'); return; }
      if (!v && this.touchOn) { v = this.stickVec(); if (v && Math.hypot(v.x, v.y) < 0.15) v = null; }
      else if (!v && W.fightLetters()) { q = W.cameras.main.getWorldPoint(m.x, m.y); v = { x: q.x - p.x, y: q.y - p.y }; }
      var d = v ? Math.hypot(v.x, v.y) : 0;
      if (d > 0.01) {
        W.dir = Math.abs(v.x) >= Math.abs(v.y) ? (v.x < 0 ? 'left' : 'right') : (v.y < 0 ? 'up' : 'down');
        W.dashTo = [v.x / d, v.y / d];
      }
      W.fight.go = W.fight.order = null;
      try { W.dash(); } finally { W.dashTo = null; }
    },
    // the first food in your hotbar (or the one you hold), without putting your weapon away
    fightFood: function () {
      var S = this.S, sl = S.inv[S.sel];
      if (sl && LC.ITEMS[sl.id].food) return S.sel;
      for (var i = 0; i < 9; i++) if (S.inv[i] && LC.ITEMS[S.inv[i].id].food) return i;
      return -1;
    },
    fightEat: function () {
      var S = this.S, j = this.fightFood(), was = S.sel;
      if (j < 0) { this.toast('Put some food in your hotbar to eat in a fight.', 'i_nasi'); LC.Audio.sfx('error'); return; }
      S.sel = j;
      try { this.world.eat(); } finally { S.sel = was; }
    },
    fightNextWeapon: function () {
      var S = this.S, at = this.world.fightSlot();
      for (var k = 1; k <= 9; k++) { var j = (Math.max(0, at) + k) % 9, sl = S.inv[j]; if (j !== at && sl && LC.ITEMS[sl.id].kind === 'weapon') return j; }
      return -1;
    },
    fightSwitchWalk: function () {
      var mouse = LC.fightWalk() === 'mouse';
      LC.setFightWalk(mouse ? 'wasd' : 'mouse');
      if (this.world.fight) { this.world.fightStop(); this.world.fight.grace = false; }
      LC.Audio.sfx('click');
      this.toast(mouse ? 'WASD walks. Space attacks the nearest enemy.' : 'The mouse walks. Right-click the ground, or an enemy.', 'i_parang');
    },

    // the mouse on the field: right-click walks or attacks, a left click on an enemy attacks it too
    fightClick: function (p) {
      var W = this.world, F = W && W.fight;
      if (!F || this.modal || !W.fightPlace()) return;
      if (this.touchOn) { if (!LC.tapOn()) this.fTap = { id: p.id, x: p.x, y: p.y, t: this.time.now }; return; }   // (with Tap to use on, UITap.js sends it)
      if (p.button !== 0 && p.button !== 2) return;
      var q = W.cameras.main.getWorldPoint(p.x, p.y), e = W.fightAt(q.x, q.y, 3);
      if (e) { W.fightChase(e); W.shockwave(e.spr.x, e.spr.y - 2, 12, 0xff8a72); }
      else if (p.button === 2 && F.on) { this.fightMoveTo(q); this.fWalk = { next: this.time.now + 200 }; }
    },
    fightMoveTo: function (q) {
      var W = this.world;
      W.fightWalkTo(q.x, q.y);
      W.fight.point = { x: q.x, y: q.y, at: W.time.now };
    },
    fightDrag: function (p) {
      var D = this.fDash, F = this.world && this.world.fight;
      if (!D || D.id !== p.id || !F) return;
      var dx = p.x - D.x, dy = p.y - D.y, d = Math.hypot(dx, dy), c = this.fb.by.cancel;
      if (d > 14) D.drag = true;
      if (D.drag) { D.off = Math.hypot(p.x - c.x, p.y - c.y) < c.r + 16; F.aim = { x: dx / (d || 1), y: dy / (d || 1), off: D.off }; }
    },
    fightUp: function (p) {
      var W = this.world, F = W && W.fight, D = this.fDash, t = this.fTap;
      if (!F) return;
      if (F.held === 'p' + p.id) F.held = null;
      if (p.button === 2 || !p.isDown) this.fWalk = null;
      if (D && D.id === p.id) {
        var a = F.aim;
        this.fDash = null; F.aim = null;
        if (!this.fightMode()) return;
        if (!D.drag) this.fightDash(); else if (!D.off && a) this.fightDash(a);
      }
      if (t && t.id === p.id) {
        this.fTap = null;
        if (this.time.now - t.t < 320 && Math.hypot(p.x - t.x, p.y - t.y) < 16) {
          var q = W.cameras.main.getWorldPoint(p.x, p.y);
          if (W.fightAt(q.x, q.y, 9)) W.tapUse(p.x, p.y);
        }
      }
    },
    fightCursor: function (css) {
      if (css === this.fCursor) return;
      this.fCursor = css;
      this.input.setDefaultCursor(css || 'default');
    },

    // ---------------------------------------------------------------- drawing them
    drawFight: function (on) {
      var B = this.fb, W = this.world, F = W && W.fight, S = this.S, self = this, now = this.time.now, touch = this.touchOn;
      if (!B) return;
      STICK.r = on && touch ? 80 : FARM_STICK.r; STICK.knob = on && touch ? 33 : FARM_STICK.knob;   // the 5v5's larger joystick
      if (!on) {
        if (!B.on) return;
        B.on = false; this.fDash = this.fWalk = null;
        if (F) { F.aim = null; if (F.held) F.held = null; }
        B.L.begin(); B.L.end(); B.top.begin(); B.top.end(); B.g.clear();
        B.list.forEach(function (b) { b.icon.setVisible(false); b.num.setVisible(false); b.key.setVisible(false); b.hit.setVisible(false); });
        B.restu.setVisible(false); B.walk.setVisible(false); B.walkHit.setVisible(false);
        this.fightCursor('');
        return;
      }
      if (!B.on) { B.on = true; this.fightTip(); }
      if (this.fWalk && now > this.fWalk.next && W.fightPlace()) {   // the right button held down: you follow the mouse
        var m = this.input.activePointer;
        if (!m.rightButtonDown()) this.fWalk = null;
        else {
          this.fWalk.next = now + 100;
          var q = W.cameras.main.getWorldPoint(m.x, m.y);
          if (!F.order || Math.hypot(q.x - F.order.x, q.y - F.order.y) > 4) W.fightWalkTo(q.x, q.y);
        }
      }
      var P = places(this), L = B.L, top = B.top, list = abilities(W), letters = LC.fightWalk() === 'mouse';
      L.begin(); top.begin(); B.g.clear();
      B.list.forEach(function (b) {
        var at = P[b.id], show = !!at, st = null, key = '', num = '', size = 0;
        b.ab = null;
        if (show && /^[mo]\d/.test(b.id)) {
          b.ab = list[b.id[0] === 'm' ? +b.id[1] : 3 + +b.id[1]] || null;
          st = b.ab && (b.ab.state(W) || {});
          if (!st || st.hidden) { b.ab = null; show = false; }
        } else if (b.id === 'use') show = show && !!(F.act && F.act.label && !F.act.swing);
        else if (b.id === 'cancel') show = show && !!(self.fDash && self.fDash.drag);
        var food = b.id === 'eat' && show ? self.fightFood() : -1, next = b.id === 'swap' && show ? self.fightNextWeapon() : -1;
        if (b.id === 'eat' && food < 0 || b.id === 'swap' && next < 0) show = false;
        b.icon.setVisible(show && b.id !== 'use'); b.hit.setVisible(show && b.id !== 'cancel');
        if (!show) { b.num.setVisible(false); b.key.setVisible(false); b.was = 0; return; }
        var x = b.x = at[0], y = b.y = at[1], r = b.r = at[2], big = b.id === 'attack', age = now - b.downT, press = Math.max(0, 1 - age / 150), ring = C.edge, wide = 3, fill = press > 0 ? C.pick : C.panel, alpha = 1;
        var hr = r + (touch ? 8 : 3);
        if (b.hr !== hr) { b.hr = hr; b.hit.setSize(hr * 2, hr * 2); b.hit.input.hitArea.setTo(hr, hr, hr); }
        b.hit.setPosition(x, y);
        if (big) {
          var slot = W.fightSlot(), wp = W.fightWeapon() || { cd: 1 }, wait = Math.min(1, W.swingCd / wp.cd);
          key = S.inv[slot] ? LC.ITEMS[S.inv[slot].id].icon : 'i_hoe';
          if (F.presses !== B.presses) { B.presses = F.presses; B.pop = 1; B.wave = 0; }
          B.pop = Math.max(0, (B.pop || 0) - 0.12); B.wave = Math.min(1, (B.wave === undefined ? 1 : B.wave) + 0.05);
          if (B.wave < 1) L.ring(x, y, r + 4 + Math.round(B.wave * (touch ? 24 : 12)), 0xe0a06a, (1 - B.wave) * 0.7, 3);
          if (F.held) fill = C.pick;
          if (wait > 0) { L.disc(x, y, r + (touch ? 9 : 5), C.dark, 0.6); L.pie(x, y, r + (touch ? 8 : 4), 1 - wait, 0xe0a06a, 0.95); }   // round it: when the next one can leave
          ring = 0xe0a06a; size = r * (1.24 + 0.16 * B.pop);
        } else if (st) {
          var cd = st.left > 0 && st.full ? st.left : 0;
          key = self.textures.exists(st.icon || b.ab.icon) ? st.icon || b.ab.icon : b.ab.icon;
          if (b.wasId === b.ab.id && b.was > 0 && !cd) b.glow = 1;
          b.was = cd; b.wasId = b.ab.id;
          if (st.ready) { ring = st.color || b.ab.color; wide = b.id[0] === 'm' ? 4 : 3; }
          if (st.glow) fill = 0x2a3442;
          alpha = st.spent ? 0.45 : cd ? 0.6 : st.dim ? 0.6 : 1;
          if (cd) { top.pie(x, y, r - 3, cd / st.full, C.dark, 0.72); num = String(Math.ceil(cd)); }
          size = r * 1.34;
        } else if (b.id === 'eat') { key = LC.ITEMS[S.inv[food].id].icon; num = touch && S.inv[food].n > 1 ? String(S.inv[food].n) : ''; size = r * 1.2; ring = S.hp < S.maxHp * 0.5 ? 0x9be15d : C.edge; }
        else if (b.id === 'swap') { key = LC.ITEMS[S.inv[next].id].icon; size = r * 1.1; }
        else if (b.id === 'use') { ring = 0xffd166; num = 'USE'; }
        else if (b.id === 'cancel') { fill = 0x5a2430; ring = C.red; if (self.fDash.off) ring = 0xffb4a0; }
        L.disc(x, y, press > 0 && !big ? r - 1 : r, fill, 0.9); L.ring(x, y, r - 1, ring, 1, wide);
        if (b.id === 'swap') L.tex(self.circTex('swap', r + 5), x, y, 0xffd166, 0.95);
        if (b.glow > 0) { b.glow = Math.max(0, b.glow - 0.05); L.ring(x, y, r + 5 + Math.round((1 - b.glow) * 9), 0xffe9a8, b.glow, 4); }
        if (key && b.icon.texture.key !== key) b.icon.setTexture(key);
        b.icon.setPosition(x, y).setAlpha(alpha);
        if (size) b.icon.setScale(size / Math.max(b.icon.frame.width, b.icon.frame.height, 1)); else b.icon.setScale(1);
        var ns = b.id === 'use' ? 22 : b.id === 'eat' ? 16 : r > 40 ? 28 : touch ? 24 : 20;
        if (b.ns !== ns) { b.ns = ns; b.num.setFontSize(ns + 'px'); }
        if (b.num.text !== num) b.num.setText(num);
        b.num.setVisible(!!num).setPosition(b.id === 'eat' ? x + Math.round(r * 0.6) : x, b.id === 'eat' ? y + Math.round(r * 0.62) : y);
        var tag = touch || b.id === 'use' ? '' : big ? (letters ? 'A' : 'Space') : b.ab ? (letters && b.id[0] === 'm' ? KEYS[+b.id[1]] : b.ab.id === 'dash' ? 'Shift' : b.ab.key.slice(3)) : '';
        if (b.key.text !== tag) b.key.setText(tag);
        b.key.setVisible(!!tag).setPosition(x, y - r + 1);
      });
      // Restu Ibu: a small badge on Attack's rim (dim once it has saved you today)
      var A = P.attack, restu = LC.hasRestu && LC.hasRestu();
      B.restu.setVisible(!!restu);
      if (restu) {
        var used = S.restuDay === S.day, br = touch ? 15 : 10, bx = Math.round(A[0] + A[2] * 0.74), by = Math.round(A[1] - A[2] * 0.74);
        L.disc(bx, by, br, C.panel, 0.95); L.ring(bx, by, br, used ? 0x6a5034 : 0xffd166, 1, 2);
        B.restu.setPosition(bx, by).setScale(br * 1.3 / Math.max(B.restu.width, B.restu.height)).setAlpha(used ? 0.35 : 1);
      }
      if (P.walk) {
        var text = letters ? 'Walk: mouse' : 'Walk: WASD';
        if (B.walk.text !== text) B.walk.setText(text);
        B.g.fillStyle(C.panel, 0.85).fillRoundedRect(P.walk[0] - 68, P.walk[1] - 14, 136, 28, 8);
        B.g.lineStyle(2, C.edge, 0.9).strokeRoundedRect(P.walk[0] - 68, P.walk[1] - 14, 136, 28, 8);
        B.walkHit.setVisible(true).setPosition(P.walk[0], P.walk[1]);
        var mp = this.input.activePointer, wq = W.cameras.main.getWorldPoint(mp.x, mp.y), K = LC.PC_CURSORS;
        if (K) this.fightCursor(W.fightAt(wq.x, wq.y, 3) ? K.enemy : letters ? K.move : '');
      } else B.walkHit.setVisible(false);
      B.walk.setVisible(!!P.walk);
      if (P.walk) B.walk.setPosition(P.walk[0], P.walk[1]);
      L.end(); top.end();
    },
    fightTip: function () {   // once on this device
      try { if (localStorage.getItem('littleCreature.fightTip')) return; localStorage.setItem('littleCreature.fightTip', '1'); } catch (e) { return; }
      this.toast(this.touchOn ? 'A fight! Tap the big button: you attack whoever is nearest. Hold it to keep attacking.'
        : LC.fightWalk() === 'mouse' ? 'A fight! Right-click to walk, or to attack an enemy. A attacks the nearest. Q, W and R are your main abilities.'
          : 'A fight! Space attacks whoever is nearest. Right-click an enemy to walk up and attack it.', 'i_parang');
    },

    // ---------------------------------------------------------------- Pause > Fight controls
    openFightControls: function (sel) {
      var self = this, W = this.world;
      this.openMenu({
        title: 'Fight controls', selected: sel || 0,
        footer: 'These buttons come out when a fight starts, and go away when it ends.',
        tabs: [{ label: 'Fight', rows: function () {
          var list = abilities(W), mouse = LC.fightWalk() === 'mouse', rows = [], off = self.touchOn ? 0 : 1;
          if (!self.touchOn) rows.push({ icon: 'i_parang', label: 'Walk in a fight', right: mouse ? 'Mouse' : 'WASD',
            sub: mouse ? 'Right-click to walk or attack. A attacks the nearest, S stops, and Q, W and R are your main abilities.' : 'WASD walks, as on the farm. Space attacks the nearest, and every ability keeps its own key.',
            action: function () { LC.setFightWalk(mouse ? 'wasd' : 'mouse'); LC.Audio.sfx('click'); } });
          for (var i = 0; i < 3; i++) (function (i) {
            var a = list[i], name = 'Main ability ' + (i + 1) + (self.touchOn || !mouse ? '' : ' (' + KEYS[i] + ')');
            rows.push({ icon: a ? a.icon : 'ic_batu', label: name, right: a ? NAMES[a.id] || a.id : 'None yet', enabled: !!a,
              sub: a ? (self.touchOn ? 'Close round the Attack button. Tap to choose another.' : 'Beside Attack. Select to choose another.') : 'Your first abilities come from the story.',
              action: function () { if (a) self.openFightPick(i, off + i); } });
          })(i);
          return rows;
        } }]
      });
    },
    openFightPick: function (place, back) {
      var self = this, W = this.world;
      this.openMenu({
        title: 'Main ability ' + (place + 1), footer: 'The one you choose changes places with the one that is there now.',
        tabs: [{ label: 'Abilities', rows: function () {
          var list = abilities(W);
          return list.filter(Boolean).map(function (a) {
            var at = list.indexOf(a);
            return { icon: a.icon, label: NAMES[a.id] || a.id, right: at === place ? 'Here now' : at < 3 ? 'Main ' + (at + 1) : '',
              sub: at < 3 ? 'One of your three main abilities.' : 'In the outer ring.',
              action: function () {
                var ids = [0, 1, 2].map(function (i) { return list[i] ? list[i].id : null; });
                if (at < 3) ids[at] = ids[place];
                ids[place] = a.id;
                LC.setFightMain(ids); LC.Audio.sfx('click');
                self.openFightControls(back);
              } };
          });
        } }]
      });
    }
  });

  LC.pauseExtraRow6 = function () {
    var self = this;
    return { icon: 'i_parang', label: 'Fight controls', sub: this.touchOn ? 'Choose the three abilities closest to the Attack button.' : 'Walk with the mouse or with WASD in a fight, and choose your abilities for Q, W and R.',
      action: function () { self.openFightControls(); } };
  };

  // ------------------------------------------------------------------ hooks
  var buildSkills = U.buildSkills;
  U.buildSkills = function () { buildSkills.apply(this, arguments); this.buildFight(); };
  var drawSkills = U.drawSkills;
  U.drawSkills = function () {
    var on = this.fightMode(), P = this.pad;
    drawSkills.apply(this, arguments);
    if (on) {   // the farm buttons step aside
      P.old.forEach(function (o) { o.setVisible(false); });
      P.slots.forEach(function (s) { s.ab = null; s.icon.setVisible(false); s.num.setVisible(false); s.hit.setVisible(false); });
      P.L.begin(); P.L.end();
      [P.swapIcon, P.swapHit, P.restuIcon].forEach(function (o) { o.setVisible(false); });
      [this.btnUse, this.btnEat].forEach(function (b) { b.t.setVisible(false); b.hit.setVisible(false); b.down = false; if (b.L) { b.L.begin(); b.L.end(); } });
      P.hid = true;   // (on a computer drawPad brings the old drawings back once the fight is over)
    }
    this.drawFight(on);
  };
  // "Swing the Parang" says nothing new in a fight
  var setPrompt = U.setPrompt;
  U.setPrompt = function (label) {
    var F = this.world && this.world.fight;
    return setPrompt.call(this, F && F.on && F.act && F.act.swing ? '' : label);
  };
  var onKey = U.onKey;
  U.onKey = function (ev) {
    var W = this.world, F = W && W.fight, c = ev.code;
    if (!this.fightMode() || this.touchOn && !ACT[c] && c !== 'KeyX') return onKey.apply(this, arguments);
    if (c === 'KeyX') { this.fightEat(); return; }
    if (c === 'Space') { if (!ev.repeat) { LC.Audio.init(); F.held = 'key'; W.fightPress(); } return; }   // always an attack. E is for using things (or an attack, with nothing to use)
    if (!this.touchOn && LC.fightWalk() === 'mouse') {
      if (WALK[c] && F.grace) return;   // still walking from before the fight
      var i = { KeyQ: 0, KeyW: 1, KeyR: 2 }[c];
      if (i !== undefined) { if (!ev.repeat) { LC.Audio.init(); this.fb.by['m' + i].downT = this.time.now; this.fightCast(abilities(W)[i]); } return; }
      if (c === 'KeyA') { if (!ev.repeat) { LC.Audio.init(); F.held = 'key'; W.fightPress(); } return; }
      if (c === 'KeyS') { W.fightStop(); return; }
      if (c === 'KeyD') return;
      if (c === 'ShiftLeft' || c === 'ShiftRight') { if (!ev.repeat && LC.hasLangkah()) this.fightDash(); return; }
    }
    if (ACT[c] && ev.repeat) return;   // held: F.held keeps it going
    if (ACT[c] && ev.type === 'keydown' && F.act && F.act.swing) F.held = 'key';
    return onKey.apply(this, arguments);
  };
})(window.LC);
