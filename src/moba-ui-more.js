/* Lima Pendekar: the choices of Phase 2B, added to the scene in moba-ui.js. The quick buy box and the shop, pings on the
 * minimap, the battle spell, the menu with every setting, and changing the keys. The match never stops for the shop. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, M = LC.MobaMap, S = LC.Moba;
  var C = { panel: 0x211a2c, row: 0x2d2339, pick: 0x55394b, edge: 0xa47a62, inner: 0x6b4c5a, gold: 0xffd694 };
  var TXT = '#fbecc8', QUIET = '#c9b48e', GOLD = '#ffd694', COIN = '#ffd166';
  var PING = { attack: 0xff8a72, defend: 0x9cc4ff, help: 0x8fe388, giant: 0xffd166 }, PING_ICON = { attack: 'ic_ping_attack', defend: 'ic_ping_defend', help: 'ic_ping_help', giant: 'ic_gergasi' };
  // the keys, by position on the keyboard. F stays full screen and Esc the menu, as in the rest of the game
  var KEYS = { up: 'KeyW', left: 'KeyA', down: 'KeyS', right: 'KeyD', attack: 'Space', skill1: 'KeyQ', skill2: 'KeyE', ult: 'KeyR', spell: 'KeyC', recall: 'KeyB', shop: 'KeyP', board: 'Tab' };
  var ACTIONS = [['up', 'Walk up'], ['down', 'Walk down'], ['left', 'Walk left'], ['right', 'Walk right'], ['attack', 'Attack'], ['skill1', 'Skill 1'], ['skill2', 'Skill 2'], ['ult', 'Ultimate'], ['spell', 'Battle spell'], ['recall', 'Balik, go home'], ['shop', 'Shop'], ['board', 'Scoreboard']];
  var ALSO = { ArrowUp: 'up', ArrowLeft: 'left', ArrowDown: 'down', ArrowRight: 'right', Digit1: 'skill1', Digit2: 'skill2', Digit3: 'ult', Numpad1: 'skill1', Numpad2: 'skill2', Numpad3: 'ult' };   // these work too, unless given to something else
  var ALLOWED = /^(Key[A-EG-Z]|Digit\d|Numpad\d|Arrow(Up|Down|Left|Right)|Space|Tab|Shift(Left|Right)|CapsLock|Comma|Period|Slash|Semicolon|Quote|BracketLeft|BracketRight|Backslash|Minus|Equal|Backquote|Backspace)$/;
  var NAMES = { ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', ShiftLeft: 'Shift', ShiftRight: 'R Shift', CapsLock: 'Caps', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: '\'', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=', Backquote: '`', Backspace: 'Back' };
  function within(b, x, y) { return !!b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; }

  Object.assign(LC.MobaUIScene.prototype, {
    // ------------------------------------------------------------------ keys
    setKeys: function () {
      var kept = this.store.keys, keys = this.keys = {}, acts = this.acts = {};
      Object.keys(KEYS).forEach(function (a) { keys[a] = ALLOWED.test(kept[a]) ? kept[a] : KEYS[a]; });
      Object.keys(keys).forEach(function (a) { if (acts[keys[a]]) { keys = null; } else if (keys) acts[keys[a]] = a; });
      if (!keys) { this.store.keys = {}; this.setKeys(); return; }   // two actions on one key: something is wrong, so start again
      var self = this;
      if (this.btns) this.btns.forEach(function (b) { if (b.d.key) self.put(b.badge, self.keyName(self.keys[b.d.key])); });
      if (this.tShopKey) this.put(this.tShopKey, this.keyName(this.keys.shop));
    },
    actOf: function (code) { return this.acts[code] || ALSO[code]; },
    held: function (act) { var self = this, on = false; this.down.forEach(function (c) { if (self.actOf(c) === act) on = true; }); return on; },
    keyName: function (code) { return NAMES[code] || String(code).replace(/^Key|^Digit/, '').replace('Numpad', 'Num '); },
    withKeys: function (text) { var self = this; return text.replace(/\{(\w+)\}/g, function (all, act) { return self.keyName(self.keys[act]); }); },
    takeKey: function (code) {   // the answer to "press a key"
      var act = this.asking, old = this.keys[act], other = this.acts[code];
      if (code === 'Escape') { this.asking = null; this.drawKeys(); return; }
      if (!ALLOWED.test(code)) { LC.MobaSound.play('no'); return; }
      this.asking = null;
      this.store.keys = Object.assign({}, this.keys);
      this.store.keys[act] = code;
      if (other && other !== act) this.store.keys[other] = old;   // the two change places, so nothing is left without a key
      LC.MobaStore.save(this.store); this.setKeys(); LC.Audio.sfx('click'); this.drawKeys();
    },

    // ------------------------------------------------------------------ made once
    buildChoices: function () {
      var self = this;
      this.asked = {}; this.shopOn = false; this.shopZones = []; this.pinging = null; this.wantSpell = 0;
      this.quickG = LC.MobaArt.quick(this.add.graphics()).setDepth(21); this.pingG = LC.MobaArt.quick(this.add.graphics()).setDepth(57);
      this.quickIcon = this.add.image(0, 0, 'moba', 'ic_it_keris').setDepth(25).setScale(2); this.basket = this.add.image(0, 0, 'moba', 'ic_shop').setDepth(25).setScale(1.5);
      this.tQuick = [this.text(0, 0, '', 22, COIN), this.text(0, 0, '', 22, QUIET)]; this.tShopKey = this.text(0, 0, this.keyName(this.keys.shop), 22, GOLD, { ox: 0.5, stroke: 4 });
      this.quickOwn = [0, 1, 2].map(function () { return self.add.image(0, 0, 'moba', 'ic_it_keris').setDepth(25).setScale(1.5); });
      this.quickParts = [this.quickG, this.quickIcon, this.basket, this.tShopKey].concat(this.tQuick, this.quickOwn);
      this.pingParts = D.pingOrder.map(function (k) { return { kind: k, im: self.add.image(0, 0, 'moba', PING_ICON[k]).setDepth(58).setScale(1.5).setVisible(false), t: self.text(0, 0, D.pings[k].name, 22, TXT, { ox: 0.5, depth: 58 }).setVisible(false) }; });
    },
    placeChoices: function () {
      var q = this.box.quick, m = this.box.map, s = this.safe;
      this.quickIcon.setPosition(q.x + 36, q.y + q.h / 2); this.tQuick[0].setPosition(q.x + 68, q.y + 24); this.tQuick[1].setPosition(q.x + 68, q.y + 51);
      this.basket.setPosition(q.x + q.w - 37, q.y + q.h / 2); this.tShopKey.setPosition(q.x + q.w - 15, q.y + 14);
      this.quickOwn.forEach(function (im, i) { im.setPosition(q.x + 28 + i * 45, q.y + q.h / 2); });
      this.pingRow = this.pingParts.map(function (p, i) { return { kind: p.kind, x: m.x + m.w + 14 + i * 100, y: 62 + s.t, w: 94, h: 76 }; });
      this.quickWas = ''; this.shopWas = '';
      if (this.shopOn) this.drawShop();
    },

    // ------------------------------------------------------------------ fingers and the mouse. Each returns whether it was theirs
    choiceAt: function (x, y) {
      if (!this.playing()) return false;
      return this.shopOn && within(this.box.shop, x, y) || !!this.pinging && this.pingRow.some(function (b) { return within(b, x, y); }) || within(this.box.map, x, y) || within(this.box.quick, x, y);
    },
    pressChoice: function (p) {
      var x = p.x, y = p.y, i, z;
      if (p.button > 0 && !(this.shopOn && within(this.box.shop, x, y))) { if (this.pinging) this.closePing(); return within(this.box.map, x, y) || within(this.box.quick, x, y); }
      if (this.shopOn && within(this.box.shop, x, y)) {
        for (i = this.shopZones.length - 1; i >= 0; i--) { z = this.shopZones[i]; if (within(z, x, y)) { this.shopFocus = -1; z.fn(); break; } }
        return true;
      }
      if (this.pinging) {
        var b = this.pingRow.find(function (q) { return within(q, x, y); });
        if (b) { this.sendPing(b.kind); return true; }
        if (!within(this.box.map, x, y)) { this.closePing(); return false; }
      }
      if (within(this.box.map, x, y)) {
        this.pinging = { id: p.id, x: (x - this.box.map.x) / this.box.map.w * M.w, y: (y - this.box.map.y) / this.box.map.h * M.h, until: this.time.now + 3500, held: true };
        LC.Audio.sfx('click');
        return true;
      }
      if (within(this.box.quick, x, y)) {
        var h = this.hero(), next = S.nextItem(h);
        if (x > this.box.quick.x + 148 || !next) this.openShop(); else this.buy(next);
        return true;
      }
      return false;
    },
    dragChoice: function (p) {   // slide from the map to a ping
      var q = this.pinging;
      if (!q || q.id !== p.id || !q.held) return;
      if (within(this.box.map, p.x, p.y)) { q.x = (p.x - this.box.map.x) / this.box.map.w * M.w; q.y = (p.y - this.box.map.y) / this.box.map.h * M.h; }
      var on = this.pingRow.find(function (b) { return within(b, p.x, p.y); });
      q.over = on ? on.kind : '';
    },
    releaseChoice: function (p) {
      var q = this.pinging;
      if (!q || q.id !== p.id || !q.held) return;
      q.held = false; q.until = this.time.now + 3500;
      if (q.over) this.sendPing(q.over); else if (!within(this.box.map, p.x, p.y)) this.closePing();
    },
    sendPing: function (kind) { this.asked.ping = { kind: kind, x: this.pinging.x, y: this.pinging.y }; this.closePing(); },
    closePing: function () { this.pinging = null; if (this.pingG) { this.pingG.clear(); this.pingParts.forEach(function (p) { p.im.setVisible(false); p.t.setVisible(false); }); } },
    trySpell: function (b) {
      if (this.hero().spellCd > 0.25) { this.refuse(3); return; }
      this.wantSpell = this.time.now + 300;
      if (b) b.glow = 1;
    },

    // ------------------------------------------------------------------ the shop
    buy: function (id) {
      if (S.canBuy(this.hero(), id)) { this.asked.buy = id; return; }
      LC.MobaSound.play('no'); this.quickShake = this.time.now;
    },
    openShop: function () { if (!this.playing() || this.shopOn) return; this.closePing(); this.shopOn = true; this.shopFocus = -1; this.shopWas = ''; LC.Audio.sfx('click'); this.drawShop(); },
    closeShop: function () { if (!this.shopOn) return; this.shopOn = false; this.shopZones = []; if (this.shopBox) { this.shopBox.destroy(); this.shopBox = null; } },
    shopKey: function (code, act) {   // keys while the shop is open. Walking still works
      if (act === 'shop') { if (this.shopOn) { LC.Audio.sfx('click'); this.closeShop(); } else this.openShop(); return true; }
      if (!this.shopOn) return false;
      if (code === 'Escape') { this.closeShop(); return true; }
      var n = /^(Digit|Numpad)[1-8]$/.test(code) ? +code.slice(-1) : 0, dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[code], list = this.shopZones;
      if (n) { this.buy(D.itemOrder[n - 1]); return true; }
      if (dir) { this.shopFocus = (this.shopFocus + dir + list.length + (this.shopFocus < 0 && dir < 0 ? 1 : 0)) % list.length; this.shopWas = ''; LC.Audio.sfx('click'); return true; }
      if ((code === 'Enter' || code === 'NumpadEnter') && list[this.shopFocus]) { list[this.shopFocus].fn(); return true; }
      return false;
    },
    drawShop: function () {
      var self = this, s = this.safe, h = this.hero(), w = Math.max(530, Math.min(Math.round(this.W * 0.6), this.W - 430 - s.l - s.r)), b = this.box.shop = { x: this.device === 'touch' && this.store.left ? this.W - 12 - s.r - w : 12 + s.l, y: 12 + s.t, w: w, h: Math.min(660, this.H - 24 - s.t - s.b) }, keys = this.device === 'keys';
      if (this.shopBox) this.shopBox.destroy();
      var box = this.shopBox = this.add.container(0, 0).setDepth(60), zones = this.shopZones = [], g = LC.MobaArt.quick(this.add.graphics()); box.add(g);
      function label(x, y, t, size, color, o) { var q = self.text(x, y, t, size, color, o); box.add(q); return q; }
      function pic(x, y, frame, scale) { var q = self.add.image(x, y, 'moba', frame).setScale(scale); box.add(q); return q; }
      function spot(x, y, sw, sh, fn) { zones.push({ x: x, y: y, w: sw, h: sh, fn: fn }); }
      g.fillStyle(C.panel, 0.96).fillRoundedRect(b.x, b.y, b.w, b.h, 12); g.lineStyle(2, C.edge, 1).strokeRoundedRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2, 12);
      var x = b.x + 14, y = b.y + 10, iw = b.w - 28, next = S.nextItem(h), full = h.items.length >= D.slots;
      label(x, y + 24, 'Shop', 30, GOLD); this.tShop = label(x + 96, y + 25, Math.floor(h.manik) + ' manik', 24, COIN);
      // what the hero should have next, with one large button
      var cy = y + 56, ch = 88;
      g.fillStyle(C.pick, 1).fillRoundedRect(x, cy, iw, ch, 12); g.lineStyle(2, C.gold, 1).strokeRoundedRect(x + 1, cy + 1, iw - 2, ch - 2, 12);
      if (next) {
        var I = D.items[next], can = S.canBuy(h, next);
        pic(x + 42, cy + ch / 2, 'ic_it_' + next, 2.5); label(x + 82, cy + 26, I.name, 26, TXT); label(x + 82, cy + 42, I.text, 22, QUIET, { oy: 0, wrap: iw - 82 - 166 });
        g.fillStyle(can ? 0x8a5c3e : C.row, 1).fillRoundedRect(x + iw - 156, cy + 10, 144, ch - 20, 12); g.lineStyle(2, can ? C.gold : C.inner, 1).strokeRoundedRect(x + iw - 155, cy + 11, 142, ch - 22, 12);
        label(x + iw - 84, cy + 30, can ? 'Buy' : 'Need', 26, can ? '#fff2d2' : QUIET, { ox: 0.5 }); label(x + iw - 84, cy + 58, I.cost, 24, can ? COIN : '#ff9a82', { ox: 0.5 });
        spot(x + iw - 156, cy + 10, 144, ch - 20, function () { self.buy(next); });
      } else { label(x + 20, cy + ch / 2, 'All three places are full. Sell one to change it', 22, TXT, { wrap: iw - 40 }); }
      // all eight, one line each
      var gy = cy + ch + 8, oh = 62, rows = (b.y + b.h - 12 - oh - 8 - gy) / 4, cw = (iw - 8) / 2;
      D.itemOrder.forEach(function (id, i) {
        var q = D.items[id], cx = x + (i % 2) * (cw + 8), ry = Math.round(gy + Math.floor(i / 2) * rows), rh = Math.round(rows - 6), own = h.items.indexOf(id) >= 0, can = S.canBuy(h, id), dim = own || full;
        g.fillStyle(C.row, dim ? 0.6 : 1).fillRoundedRect(cx, ry, cw, rh, 10); g.lineStyle(2, own ? 0x8fe388 : can ? C.gold : C.inner, dim && !own ? 0.5 : 1).strokeRoundedRect(cx + 1, ry + 1, cw - 2, rh - 2, 10);
        pic(cx + 32, ry + rh / 2 - 13, 'ic_it_' + id, 1.75).setAlpha(dim ? 0.55 : 1);
        if (own) g.lineStyle(4, 0x8fe388, 1).beginPath().moveTo(cx + 23, ry + rh - 15).lineTo(cx + 30, ry + rh - 8).lineTo(cx + 43, ry + rh - 22).strokePath();   // a tick: yours
        else label(cx + 32, ry + rh - 15, q.cost, 22, can ? COIN : full ? QUIET : '#ff9a82', { ox: 0.5 });
        label(cx + 66, ry + 16, q.name, 22, dim ? QUIET : TXT); label(cx + 66, ry + 29, q.text, 22, QUIET, { oy: 0, wrap: cw - 72 });
        if (keys) label(cx + cw - 12, ry + 16, i + 1, 22, GOLD, { ox: 0.5 });
        spot(cx, ry, cw, rh, function () { self.buy(id); });
      });
      // the three places. Press one to sell it
      var sy = b.y + b.h - 12 - oh, sw = (iw - 16) / 3;
      for (var i = 0; i < D.slots; i++) (function (i) {
        var id = h.items[i], sx = x + i * (sw + 8);
        g.fillStyle(C.row, id ? 1 : 0.5).fillRoundedRect(sx, sy, sw, oh, 10); g.lineStyle(2, id ? C.edge : C.inner, 1).strokeRoundedRect(sx + 1, sy + 1, sw - 2, oh - 2, 10);
        if (!id) { label(sx + sw / 2, sy + oh / 2, 'Empty', 22, '#8a7a72', { ox: 0.5 }); return; }
        pic(sx + 30, sy + oh / 2, 'ic_it_' + id, 2); label(sx + 58, sy + 18, 'Sell for', 22, TXT); label(sx + 58, sy + 43, S.worth(id), 22, COIN);
        spot(sx, sy, sw, oh, function () { self.asked.sell = id; });
      })(i);
      g.fillStyle(C.row, 1).fillRoundedRect(b.x + b.w - 66, y - 2, 56, 50, 12); g.lineStyle(2, C.inner, 1).strokeRoundedRect(b.x + b.w - 65, y - 1, 54, 48, 12); pic(b.x + b.w - 38, y + 23, 'ic_cancel', 1);
      spot(b.x + b.w - 70, b.y, 70, 60, function () { LC.Audio.sfx('click'); self.closeShop(); });
      var f = zones[this.shopFocus];
      if (f) g.lineStyle(3, 0xffffff, 0.95).strokeRoundedRect(f.x - 2, f.y - 2, f.w + 4, f.h + 4, 12);
    },
    bought: function () { this.shopWas = this.quickWas = ''; },

    // ------------------------------------------------------------------ every frame
    updateChoices: function (m, time) {
      var h = this.hero(), q = this.box.quick, g = this.live, next = S.nextItem(h), can = !!next && S.canBuy(h, next), self = this, show = this.world.mode === 'play';
      this.quickParts.forEach(function (o) { o.setVisible(show); });
      if (show) {
        var sig = next + can + h.items.join() + this.device + q.x;
        if (sig !== this.quickWas) {
          this.quickWas = sig;
          var f = this.quickG.clear();
          f.fillStyle(C.panel, 0.92).fillRoundedRect(q.x, q.y, q.w, q.h, 12); if (can) f.fillStyle(C.pick, 1).fillRoundedRect(q.x + 4, q.y + 4, 142, q.h - 8, 9);
          f.lineStyle(2, can ? C.gold : C.edge, 1).strokeRoundedRect(q.x + 1, q.y + 1, q.w - 2, q.h - 2, 12); f.lineStyle(2, C.inner, 1).lineBetween(q.x + 148, q.y + 8, q.x + 148, q.y + q.h - 8);
          if (next) this.quickIcon.setFrame('ic_it_' + next);
          this.quickOwn.forEach(function (im, i) { if (h.items[i]) im.setFrame('ic_it_' + h.items[i]); });
        }
        this.quickIcon.setVisible(!!next).setAlpha(can ? 1 : 0.7); this.quickOwn.forEach(function (im) { im.setVisible(!next); });
        this.tQuick.forEach(function (t) { t.setVisible(!!next); }); this.tShopKey.setVisible(this.device === 'keys');
        if (next) { this.put(this.tQuick[0], can ? 'Buy' : Math.floor(h.manik), 0, can ? '#fff2d2' : COIN); this.put(this.tQuick[1], can ? D.items[next].cost : 'of ' + D.items[next].cost, 0, can ? COIN : QUIET); }
        var no = time - (this.quickShake || -999); this.quickIcon.x = q.x + 36 + (no < 220 ? Math.round(Math.sin(no / 14) * 5) : 0);
        if (can) g.lineStyle(3, 0xffd166, 0.45 + Math.sin(time / 260) * 0.35).strokeRoundedRect(q.x - 3, q.y - 3, 154, q.h + 6, 13);
      }
      if (this.shopOn) {
        if (!show || this.panel) this.closeShop();
        else {
          var now = [next, h.items.join(), D.itemOrder.map(function (id) { return +S.canBuy(h, id); }).join(''), this.device].join('|');
          if (now !== this.shopWas) { this.shopWas = now; this.drawShop(); } else if (this.tShop) this.put(this.tShop, Math.floor(h.manik) + ' manik');
        }
      }
      if (h.items.length) this.did('buy');
      // pings: a ring that spreads on the minimap for as long as it counts
      var B = this.box.map, k = B.w / M.w, ky = B.h / M.h;
      m.pings.forEach(function (p) {
        var age = m.t - p.t;
        if (p.team !== self.world.side || age > D.ping.last) return;
        var x = B.x + p.x * k, y = B.y + p.y * ky, w = (time / 700) % 1, c = PING[p.kind];
        g.lineStyle(2.5, c, 1 - w).strokeCircle(x, y, 5 + w * 15); g.lineStyle(2.5, 0x181425, 1).strokeCircle(x, y, 8); g.lineStyle(2.5, c, 1).strokeCircle(x, y, 6);
      });
      this.drawPinging(time);
    },
    drawPinging: function (time) {
      var q = this.pinging, g = this.pingG;
      if (!q) return;
      if (!this.playing() || !q.held && time > q.until) { this.closePing(); return; }
      var B = this.box.map, x = B.x + q.x / M.w * B.w, y = B.y + q.y / M.h * B.h;
      g.clear().lineStyle(5, 0x181425, 1).lineBetween(x - 9, y, x + 9, y).lineBetween(x, y - 9, x, y + 9); g.lineStyle(2.5, 0xffffff, 1).lineBetween(x - 8, y, x + 8, y).lineBetween(x, y - 8, x, y + 8);
      this.pingRow.forEach(function (b, i) {
        var p = this.pingParts[i], on = q.over === b.kind;
        g.fillStyle(on ? C.pick : C.panel, 0.95).fillRoundedRect(b.x, b.y, b.w, b.h, 12); g.lineStyle(on ? 3 : 2, on ? C.gold : PING[b.kind], 1).strokeRoundedRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2, 12);
        p.im.setPosition(b.x + b.w / 2, b.y + 27).setVisible(true); p.t.setPosition(b.x + b.w / 2, b.y + 58).setVisible(true);
      }, this);
    },

    // ------------------------------------------------------------------ the menu, with every setting. Offline the match waits
    drawMenu: function () {
      var self = this, s = this.store, touch = this.device === 'touch', rows = [];
      function keep() { LC.MobaStore.save(s); self.layout(); }
      function flip(name, key, then) { rows.push([name + ': ' + (s[key] ? 'On' : 'Off'), function () { s[key] = !s[key]; if (then) then(); keep(); }]); }
      rows.push(['Resume', function () { self.resume(); }, 1]);
      flip('Sound', 'sound', function () { self.setMute(!s.sound); });
      rows.push(['Music: ' + (LC.Audio.musicOn ? 'On' : 'Off'), function () { LC.Audio.toggleMusic(); keep(); }]);
      rows.push(['Controls: ' + { auto: 'Automatic', touch: 'Touch', keys: 'Keys and mouse' }[s.controls], function () {
        s.controls = { auto: 'touch', touch: 'keys', keys: 'auto' }[s.controls];
        self.device = s.controls === 'auto' ? LC.TouchHUD.enabled(self) ? 'touch' : 'keys' : s.controls;
        keep();
      }]);
      if (touch) {
        rows.push(['Aim: ' + { both: 'Tap or drag', tap: 'Tap only', drag: 'Drag only' }[s.aim], function () { s.aim = { both: 'tap', tap: 'drag', drag: 'both' }[s.aim]; keep(); }]);
        flip('Left-handed', 'left');
      } else rows.push(['Change the keys', function () { self.focus = 0; self.panel = self.drawKeys; self.drawKeys(); }]);
      flip('Screen shake', 'shake'); flip('Damage numbers', 'numbers');
      rows.push(['Commentator: ' + { on: 'On', words: 'Words only', off: 'Off' }[s.talk], function () { self.talkMode(); keep(); }]);
      if (LC.canFullscreen()) rows.push(['Full screen: ' + (LC.isFullscreen() ? 'On' : 'Off'), function () { LC.toggleFullscreen(); self.time.delayedCall(250, function () { if (self.panel === self.drawMenu) self.drawMenu(); }); }]);
      rows.push([this.room && this.room.hosting ? 'Leave, and end the match for everyone' : 'Leave match', function () { self.world.leave(); }]);
      var focus = this.focus, w = Math.min(760, this.W - 40), lines = Math.ceil((rows.length - 2) / 2), bh = Math.min(62, Math.floor((this.H - 16 - 142) / (lines + 2)) - 10), h = 78 + (lines + 2) * (bh + 10) + 64, x = Math.round(this.W / 2 - w / 2), y = Math.round(this.H / 2 - h / 2), cw = (w - 50) / 2;
      this.clearScreen(); this.focus = focus;
      var g = LC.MobaArt.quick(this.add.graphics()); this.screen.add(g);
      g.fillStyle(0x0f0b16, 0.6).fillRect(0, 0, this.W, this.H); this.frame(g, { x: x, y: y, w: w, h: h });
      this.label(this.W / 2, y + 38, this.world.online ? 'Menu' : 'Paused', 32, GOLD, { ox: 0.5 });
      rows.forEach(function (r, i) {   // the first and the last take the whole width
        var end = i === 0 || i === rows.length - 1, row = i === 0 ? 0 : end ? lines + 1 : 1 + Math.floor((i - 1) / 2);
        self.button(g, x + 20 + (end ? 0 : (i - 1) % 2 * (cw + 10)), y + 72 + row * (bh + 10), end ? w - 40 : cw, bh, r[0], r[1], { main: r[2] });
      });
      // the songs may be used because their maker is named here (CC BY 4.0, see moba-songs.js): do not remove
      this.label(this.W / 2, y + h - 48, 'Music: Mystic Force, Mountain Emperor, Firebrand', 22, '#c9b48e', { ox: 0.5 });
      this.label(this.W / 2, y + h - 22, 'by Kevin MacLeod (incompetech.com), CC BY 4.0', 22, '#c9b48e', { ox: 0.5 });
      this.panelKeys = function (c) { if (c === 'Escape') { self.resume(); return true; } return false; };
      this.drawFocus();
    },
    drawKeys: function () {
      var self = this, focus = this.focus, w = Math.min(860, this.W - 40), h = 580, x = Math.round(this.W / 2 - w / 2), y = Math.round(this.H / 2 - h / 2), cw = (w - 50) / 2;
      this.clearScreen(); this.focus = focus;
      var g = LC.MobaArt.quick(this.add.graphics()); this.screen.add(g);
      g.fillStyle(0x0f0b16, 0.6).fillRect(0, 0, this.W, this.H); this.frame(g, { x: x, y: y, w: w, h: h });
      this.label(this.W / 2, y + 34, 'Change the keys', 32, GOLD, { ox: 0.5 });
      this.label(this.W / 2, y + 68, this.asking ? 'Press the new key. Esc: leave it as it is' : 'Choose one, then press the new key', 22, this.asking ? '#ffd166' : QUIET, { ox: 0.5 });
      ACTIONS.forEach(function (a, i) {
        var bx = x + 20 + i % 2 * (cw + 10), by = y + 92 + Math.floor(i / 2) * 66, on = self.asking === a[0], name = on ? '...' : self.keyName(self.keys[a[0]]);
        g.fillStyle(on ? C.pick : C.row, 1).fillRoundedRect(bx, by, cw, 58, 12); g.lineStyle(2, on ? C.gold : C.inner, 1).strokeRoundedRect(bx + 1, by + 1, cw - 2, 56, 12);
        self.label(bx + 18, by + 29, a[1], 24, TXT); g.fillStyle(0x181425, 1).fillRoundedRect(bx + cw - 118, by + 9, 104, 40, 9); g.lineStyle(2, C.gold, 1).strokeRoundedRect(bx + cw - 117, by + 10, 102, 38, 9); self.label(bx + cw - 66, by + 29, name, 24, GOLD, { ox: 0.5 });
        self.zone(bx, by, cw, 58, function () { self.asking = a[0]; self.drawKeys(); });
      });
      this.button(g, x + 20, y + h - 82, cw, 62, 'Put them all back', function () { self.asking = null; self.store.keys = {}; LC.MobaStore.save(self.store); self.setKeys(); self.drawKeys(); });
      this.button(g, x + 30 + cw, y + h - 82, cw, 62, 'Done', function () { back(); }, { main: 1 });
      function back() { self.asking = null; self.focus = 0; self.panel = self.drawMenu; self.drawMenu(); }
      this.panelKeys = function (c) { if (c === 'Escape') { back(); return true; } return false; };
      this.drawFocus();
    }
  });
  LC.MobaUIScene.PING = PING; LC.MobaUIScene.PING_ICON = PING_ICON;
})(window.LC);
