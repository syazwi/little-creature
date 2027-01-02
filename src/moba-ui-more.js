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
  var KEYS = { up: 'KeyW', left: 'KeyA', down: 'KeyS', right: 'KeyD', attack: 'Space', skill1: 'KeyQ', skill2: 'KeyE', ult: 'KeyR', spell: 'KeyC', recall: 'KeyB', shop: 'KeyP', board: 'Tab', swap1: 'KeyZ', swap2: 'KeyX', bossPower: 'KeyV' }, SPARE = ['KeyZ', 'KeyX', 'KeyV', 'KeyT', 'KeyG', 'KeyU', 'KeyY', 'KeyN'];
  var ACTIONS = [['up', 'Walk up'], ['down', 'Walk down'], ['left', 'Walk left'], ['right', 'Walk right'], ['attack', 'Attack'], ['skill1', 'Skill 1'], ['skill2', 'Skill 2'], ['ult', 'Ultimate'], ['spell', 'Battle spell'], ['recall', 'Balik, go home'], ['shop', 'Shop'], ['board', 'Scoreboard'], ['swap1', 'Sekawan: friend 1'], ['swap2', 'Sekawan: friend 2'], ['bossPower', 'Boss power']];
  var ALSO = { ArrowUp: 'up', ArrowLeft: 'left', ArrowDown: 'down', ArrowRight: 'right', Digit1: 'skill1', Digit2: 'skill2', Digit3: 'ult', Numpad1: 'skill1', Numpad2: 'skill2', Numpad3: 'ult' };   // these work too, unless given to something else
  var CLICK_KEYS = { attack: 'KeyA', stop: 'KeyS', skill1: 'KeyQ', skill2: 'KeyW', ult: 'KeyR', spell: 'KeyD', recall: 'KeyB', shop: 'KeyP', board: 'Tab', center: 'Space', camera: 'KeyY', swap1: 'KeyZ', swap2: 'KeyX', bossPower: 'KeyV' };
  var CLICK_ACTIONS = [['attack', 'Attack move'], ['stop', 'Stop']].concat(ACTIONS.slice(5, 12), [['center', 'Center camera'], ['camera', 'Lock camera']], ACTIONS.slice(12));
  var ALLOWED = /^(Key[A-EG-Z]|Digit\d|Numpad\d|Arrow(Up|Down|Left|Right)|Space|Tab|Shift(Left|Right)|CapsLock|Comma|Period|Slash|Semicolon|Quote|BracketLeft|BracketRight|Backslash|Minus|Equal|Backquote|Backspace)$/;
  var NAMES = { ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', ShiftLeft: 'Shift', ShiftRight: 'R Shift', CapsLock: 'Caps', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: '\'', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=', Backquote: '`', Backspace: 'Back' };
  // the items: keys for the twelve in the shop, the colour of each level, and what each kind of gear is called
  var CHIEF = { up: 'Look up', down: 'Look down', left: 'Look left', right: 'Look right', attack: 'Go to the alarm', skill1: 'Repair', skill2: 'Strike', ult: 'Send help', spell: 'Orang kampung', recall: 'Call home', swap1: 'Throw food', swap2: 'Serbu, at night', board: 'Scoreboard' };   // what the same keys do for a Commander
  var SHOP_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'], TIER = [0, 0xc98f4e, 0xd5e2f0, 0xffd166];
  var GIVES = [['speed', '+# speed'], ['hp', '+# HP'], ['def', '+# DEF'], ['power', '+# Power'], ['rate', 'hits # faster', 1], ['sooner', 'skills # sooner', 1], ['drain', '# life steal on heroes', 1],
    ['mend', 'heals # per second'], ['thorns', 'reflects # of attacks', 1], ['pierce', 'pierces # of hero DEF', 1]];
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function within(b, x, y) { return !!b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; }

  var SHELVES = ['Recommended', 'Counters', 'All items'];
  var USE = { terompah: 'Chase', selendang: 'Mobility', gelang: 'Health', jamu: 'Recovery', keris: 'Power', perisai: 'Defence',
    landak: 'Reflect', busur: 'Hit speed', rantai: 'Life steal', lembing: 'Pierce', kitab: 'Cooldown', loket: 'Shield' };

  // Rank each answer by its strongest matchup, with a bonus for threats shared by several enemies.
  // Only use lasting stats and gear. A hidden hero moving or losing health must never change the shop.
  function counters(m, h) {
    var answers = {};
    m.heroes.forEach(function (enemy) {
      if (enemy.team === h.team) return;
      var f = S.spec(enemy), gear = enemy.gear, rise = LC.MobaRise, level = enemy.level - 1;
      function offer(id, score, reason) {
        var a = answers[id] || (answers[id] = { id: id, reason: reason, matches: [], best: 0, total: 0 });
        a.matches.push({ target: f.short, score: score });
        a.total += score;
        a.best = Math.max(a.best, score);
      }
      var power = (f.power[0] + f.power[1] * level + gear.power) * (1 + rise.up(enemy, 'power'));
      var armour = f.def[0] + f.def[1] * level + gear.def + rise.up(enemy, 'def');
      var rate = f.rate * (1 + gear.rate + rise.up(enemy, 'rate'));
      var reach = f.range + rise.up(enemy, 'range');
      offer('lembing', armour / (30 + level * 4), 'Pierce defence');
      offer('busur', enemy.max / (1000 + level * 120), 'Wear down high HP');
      offer('landak', rate * rate, 'Reflect attacks');
      offer('loket', power / (65 + level * 8) + gear.sooner, 'Shield heavy hits');
      offer('perisai', power * rate / (64 + level * 7) * (1 - gear.pierce), 'Soften repeated hits');
      if (reach > 50) offer('jamu', reach / 95, 'Heal between hits');
      offer('terompah', (f.speed + gear.speed - 65) / 30 + reach / 200, 'Close the gap');
      if (gear.pierce) offer('gelang', 0.5 + 4 * gear.pierce, 'HP against pierce');
    });
    function score(a) { return a.best + a.total * 0.1; }
    var seen = [];
    return Object.values(answers).sort(function (a, b) { return score(b) - score(a); }).slice(0, 6).map(function (a) {
      // For close matchups, show a different opponent instead of naming one fighter on every card.
      a.matches.sort(function (a, b) { return b.score - a.score; });
      var pick = a.matches.find(function (v) { return v.score >= a.best * 0.88 && seen.indexOf(v.target) < 0; }) || a.matches[0];
      seen.push(pick.target);
      return { id: a.id, target: pick.target, reason: a.reason };
    });
  }

  Object.assign(LC.MobaUIScene.prototype, {
    // ------------------------------------------------------------------ keys
    setKeys: function () {
      this.clickLayout = this.clickMode();
      this.keyProfile = this.clickLayout ? 'clickKeys' : 'keys';
      var defaults = this.clickLayout ? CLICK_KEYS : KEYS;
      var kept = this.store[this.keyProfile], keys = this.keys = {}, acts = this.acts = {}, used = {};
      Object.keys(defaults).forEach(function (a) { if (ALLOWED.test(kept[a])) used[keys[a] = kept[a]] = 1; });
      Object.keys(defaults).forEach(function (a) { if (!keys[a]) used[keys[a] = used[defaults[a]] ? SPARE.find(function (c) { return !used[c]; }) : defaults[a]] = 1; });
      if (Object.keys(keys).some(function (a) { if (!keys[a] || acts[keys[a]]) return true; acts[keys[a]] = a; })) {
        this.store[this.keyProfile] = {}; this.setKeys(); return;
      }
      var self = this;
      if (this.btns) this.btns.forEach(function (b) { if (b.d.key) self.put(b.badge, self.keyName(self.keys[b.d.key])); });
      if (this.tShopKey) this.put(this.tShopKey, this.keyName(this.keys.shop));
    },
    actOf: function (code) { return this.acts[code] || (!this.clickLayout || /^Arrow/.test(code) ? ALSO[code] : undefined); },
    held: function (act) { var self = this, on = false; this.down.forEach(function (c) { if (self.actOf(c) === act) on = true; }); return on; },
    keyName: function (code) { return NAMES[code] || String(code).replace(/^Key|^Digit/, '').replace('Numpad', 'Num '); },
    withKeys: function (text) { var self = this; return text.replace(/\{(\w+)\}/g, function (all, act) { return self.keyName(self.keys[act]); }); },
    takeKey: function (code) {   // the answer to "press a key"
      var act = this.asking, old = this.keys[act], other = this.acts[code];
      if (code === 'Escape') { this.asking = null; this.drawKeys(); return; }
      if (!ALLOWED.test(code)) { LC.MobaSound.play('no'); return; }
      this.asking = null;
      var kept = this.store[this.keyProfile] = Object.assign({}, this.keys);
      kept[act] = code;
      if (other && other !== act) kept[other] = old;   // the two change places, so nothing is left without a key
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
      var q = this.box.quick, m = this.box.map, s = this.safe, lead = !!this.world.chief;   // a Commander never calls for help
      this.quickIcon.setPosition(q.x + 36, q.y + q.h / 2); this.tQuick[0].setPosition(q.x + 68, q.y + 24); this.tQuick[1].setPosition(q.x + 68, q.y + 51);
      this.basket.setPosition(q.x + q.w - 37, q.y + q.h / 2); this.tShopKey.setPosition(q.x + q.w - 15, q.y + 14);
      this.quickOwn.forEach(function (im, i) { im.setPosition(q.x + 28 + i * 45, q.y + q.h / 2); });
      this.pingRow = this.pingParts.filter(function (p) { return !lead || p.kind !== 'help'; }).map(function (p, i) { return { kind: p.kind, x: m.x + m.w + 14 + i * 100, y: 62 + s.t, w: 94, h: 76 }; });
      this.quickWas = ''; this.shopWas = '';
      if (this.shopOn) this.drawShop();
    },

    // ------------------------------------------------------------------ fingers and the mouse. Each returns whether it was theirs
    choiceAt: function (x, y) {
      if (!this.playing()) return false;
      return this.shopOn && within(this.box.shop, x, y) || !!this.pinging && this.pingRow.some(function (b) { return within(b, x, y); }) || within(this.box.map, x, y) || (this.dockOn() ? !!this.dockAt(x, y) : within(this.box.quick, x, y));
    },
    pressChoice: function (p) {
      var x = p.x, y = p.y, i, z;
      if (this.clickMode() && !this.dead && p.button === 2 && within(this.box.map, x, y) && !(this.shopOn && within(this.box.shop, x, y))) {
        this.closePing();
        this.movePC((x - this.box.map.x) / this.box.map.w * M.w, (y - this.box.map.y) / this.box.map.h * M.h, false);
        return true;
      }
      var dock = this.dockOn(), cell = dock && this.dockAt(x, y);
      if (cell && !(this.shopOn && within(this.box.shop, x, y))) return this.pressDock(p, cell);
      if (p.button > 0 && !(this.shopOn && within(this.box.shop, x, y))) { if (this.pinging) this.closePing(); return within(this.box.map, x, y) || !dock && within(this.box.quick, x, y); }
      if (this.shopOn && within(this.box.shop, x, y)) {
        for (i = this.shopZones.length - 1; i >= 0; i--) { z = this.shopZones[i]; if (within(z, x, y)) { z.fn(); break; } }
        return true;
      }
      if (this.pinging) {
        var b = this.pingRow.find(function (q) { return within(q, x, y); });
        if (b) { this.sendPing(b.kind); return true; }
        if (!within(this.box.map, x, y)) { this.closePing(); return false; }
      }
      if (within(this.box.map, x, y)) {
        this.pinging = { id: p.id, x: (x - this.box.map.x) / this.box.map.w * M.w, y: (y - this.box.map.y) / this.box.map.h * M.h, until: this.time.now + 3500, held: true };
        LC.Audio.sfx('click'); this.lookAtMap(this.pinging);
        return true;
      }
      if (!dock && within(this.box.quick, x, y)) {
        if (this.world.chief) return true;
        var h = this.hero(), next = S.nextItem(h);
        if (x > this.box.quick.x + 148 || !next) this.openShop(); else this.buy(next);
        return true;
      }
      return false;
    },
    lookAtMap: function (q) {
      if (this.world.chief) this.world.goTo(q.x, q.y);
      else if (this.dead || this.clickMode() && !this.store.cameraLock) this.world.roamTo(q.x, q.y);
    },
    dragChoice: function (p) {   // slide from the map to a ping
      var q = this.pinging;
      if (!q || q.id !== p.id || !q.held) return;
      if (within(this.box.map, p.x, p.y)) { q.x = (p.x - this.box.map.x) / this.box.map.w * M.w; q.y = (p.y - this.box.map.y) / this.box.map.h * M.h; this.lookAtMap(q); }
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
    buy: function (id) {   // or make it better
      var h = this.hero();
      if (this.time.now < (this.boughtT || 0) + 300) return;   // a double tap buys one thing
      if (S.canBuy(h, id)) { this.asked.buy = id; this.asked.tier = S.tier(h, id) + 1; this.boughtT = this.time.now; return; }
      LC.MobaSound.play('no'); this.quickShake = this.time.now;
    },
    sell: function (id) { if (S.tier(this.hero(), id)) this.asked.sell = id; },
    openShop: function () { if (!this.playing() || this.shopOn) return; this.closePing(); this.shopOn = true; this.shopTab = 0; this.shopPick = ''; this.shopWas = ''; LC.Audio.sfx('click'); this.drawShop(); },
    changeShelf: function (tab) {
      this.shopTab = tab; this.shopPick = ''; this.shopWas = ''; LC.Audio.sfx('click'); this.drawShop();
    },
    shopShelf: function (h) {
      if (this.shopTab === 1) return counters(this.world.m, h);
      var ids = D.itemOrder;
      if (!this.shopTab) {
        var hero = S.spec(h), next = S.nextItem(h);
        // Keep the hero's five choices in build order. Include quick buy even after buying off-build.
        ids = hero.build.concat([next, hero.range > 50 ? 'selendang' : 'terompah', 'perisai', 'loket', 'keris'])
          .filter(function (id, i, all) { return id && all.indexOf(id) === i; }).slice(0, 6);
      }
      return ids.map(function (id) { return { id: id }; });
    },
    closeShop: function () { if (!this.shopOn) return; this.shopOn = false; this.shopZones = []; if (this.shopBox) { this.shopBox.destroy(); this.shopBox = null; } },
    pickItem: function (id) {   // look at one. A second tap on it buys it
      if (this.shopPick === id) { this.buy(id); return; }
      this.shopPick = id; this.shopWas = ''; LC.Audio.sfx('click');
    },
    shownItem: function () {
      var h = this.hero(), shelf = this.shopRows;
      if (this.shopPick) return this.shopPick;
      var next = this.shopTab !== 1 && S.nextItem(h);
      if (next) return next;
      return (shelf.find(function (a) { return S.allowed(h, a.id); }) || shelf[0]).id;
    },
    shopKey: function (code, act) {   // keys while the shop is open. Walking still works
      if (act === 'shop') { if (this.shopOn) { LC.Audio.sfx('click'); this.closeShop(); } else this.openShop(); return true; }
      if (!this.shopOn) return false;
      if (code === 'Escape') { this.closeShop(); return true; }
      if (code === 'PageUp' || code === 'PageDown') { this.changeShelf((this.shopTab + (code === 'PageUp' ? 2 : 1)) % 3); return true; }
      var n = SHOP_KEYS.indexOf(code.replace('Numpad', 'Digit')), cols = this.shopTab === 2 ? 3 : 2;
      var dir = { ArrowRight: 1, ArrowDown: cols, ArrowLeft: -1, ArrowUp: -cols }[code];
      if (n >= 0) { this.shopPick = D.itemOrder[n]; this.shopWas = ''; this.buy(this.shopPick); return true; }
      if (dir) {
        var rows = this.shopRows, id = this.shownItem(), i = rows.findIndex(function (a) { return a.id === id; });
        this.pickItem(rows[i < 0 ? 0 : (i + dir + rows.length) % rows.length].id); return true;
      }
      if (code === 'Enter' || code === 'NumpadEnter') { this.buy(this.shownItem()); return true; }
      if (code === 'Delete' || code === 'Backspace') { this.sell(this.shownItem()); return true; }
      return false;
    },
    // Compare the current and next levels, e.g. "+150 to 240 HP".
    itemText: function (id, now, then) {
      var I = D.items[id], out = [];
      function step(list, part) { var k = part ? 100 : 1, a = now ? Math.round(list[now - 1] * k) : 0, b = Math.round(list[then - 1] * k); return (now && now !== then ? a + ' to ' + b : b) + (part ? '%' : ''); }
      GIVES.forEach(function (q) { if (I.gear[q[0]]) out.push(q[1].replace('#', step(I.gear[q[0]], q[2]))); });
      if (I.guard) out.push(step(I.guard.shield) + ' shield at low HP');
      return out.join(', ');
    },
    tierDots: function (g, x, y, tier, r) {   // three beads, one filled for each level
      for (var i = 0; i < D.tiers.length; i++) { g.fillStyle(0x181425, 1).fillCircle(x + (i - 1) * r * 2.9, y, r + 1.6); g.fillStyle(i < tier ? TIER[tier] : 0x8b7280, 1).fillCircle(x + (i - 1) * r * 2.9, y, r); }
    },
    drawShop: function () {
      this.shopFresh = true;   // v3.127: a page that was just opened is not drawn a second time by the next frame
      var self = this, s = this.safe, h = this.hero(), keys = this.device === 'keys', tab = this.shopTab, all = tab === 2;
      // In the middle of the screen. The house and the stall of the PC HUD stay in view beside it, and so do the main fight buttons on touch.
      var dock = this.box.dock, side = dock ? Math.max(this.W - dock.shop, 2 * dock.x + dock.w - dock.shop) : (keys ? 240 : 306) + Math.max(s.l, s.r);
      var w = Math.max(530, Math.min(740, this.W - 2 * (side + 8))), high = Math.min(660, this.H - 24 - 2 * Math.max(s.t, s.b));
      var b = this.box.shop = { x: Math.round((this.W - w) / 2), y: Math.round((this.H - high) / 2), w: w, h: high };
      if (this.shopBox) this.shopBox.destroy();
      var box = this.shopBox = this.add.container(0, 0).setDepth(60), zones = this.shopZones = [], g = LC.MobaArt.quick(this.add.graphics()); box.add(g);
      function label(x, y, t, size, color, max, ox) {
        var q = self.text(Math.round(x), Math.round(y), t, size, color, { ox: ox });
        if (size < 22) q.setFontSize(size);
        if (max && q.width > max) q.setScale(max / q.width, 1);
        box.add(q); return q;
      }
      function pic(x, y, frame, scale) { var q = self.add.image(Math.round(x), Math.round(y), 'moba', frame).setScale(scale); box.add(q); return q; }
      function spot(x, y, sw, sh, fn) { zones.push({ x: x, y: y, w: sw, h: sh, fn: fn }); }
      function tile(x, y, w, h, face, edge) {
        g.fillStyle(edge, 1).fillRoundedRect(x, y, w, h, 7);
        g.fillStyle(face, 1).fillRoundedRect(x + 2, y + 2, w - 4, h - 4, 5);
      }
      var x = b.x + 14, y = b.y + 14, iw = b.w - 28, right = x + iw, open = S.places(h), most = D.tiers.length, next = S.nextItem(h);
      var shelf = this.shopRows = this.shopShelf(h), id = this.shownItem(), tier = S.tier(h, id), can = S.canBuy(h, id), closed = !tier && h.items.length >= open;
      var match = shelf.find(function (a) { return a.id === id; }), mint = '#9eecd2', coral = '#ffb197', pale = '#fff1cf', ink = 0x171729;
      // A striped cloth roof over the same timber stall as the PC basket.
      g.fillStyle(0x100e19, 0.55).fillRoundedRect(b.x + 4, b.y + 6, w, b.h, 10);
      tile(b.x, b.y, w, b.h, ink, 0xc38557);
      g.fillStyle(0x432b33, 1).fillRect(b.x + 3, b.y + 4, w - 6, 59);
      var stripes = 2 * Math.round(w / 58) + 1, span = (w - 4) / stripes;
      for (var k = 0; k < stripes; k++) {
        var left = Math.round(b.x + 2 + k * span), wide = Math.round(b.x + 2 + (k + 1) * span) - left;
        g.fillStyle(k % 2 ? 0xb27045 : 0x175358, 1).fillRect(left, b.y + 2, wide, 12).fillRect(left + 3, b.y + 14, wide - 6, 3);
        g.fillStyle(k % 2 ? 0xffdc97 : 0x4ab6a4, 1).fillRect(left, b.y + 2, wide, 8).fillRect(left + 3, b.y + 10, wide - 6, 3);
      }
      pic(x + 19, y + 26, 'ic_shop', 1.4);
      label(x + 45, y + 26, 'Kedai', 30, pale);
      this.shopNote = label(x + 140, y + 27, S.spec(h).short, 22, GOLD); this.shopNoteW = iw - 350;
      this.shopBar = this.add.graphics(); box.add(this.shopBar); this.tickShopNote();
      this.tShop = label(right - 60, y + 26, Math.floor(h.manik) + ' manik', 24, COIN, 142, 1);
      pic(right - 18, y + 26, 'ic_cancel', 1.2);
      spot(right - 46, y, 56, 48, function () { LC.Audio.sfx('click'); self.closeShop(); });
      var tx = x;
      SHELVES.forEach(function (title, i) {
        var sx = tx, sw = Math.round((iw - 12) * [0.41, 0.3, 0.29][i]), active = i === tab;
        tile(sx, y + 54, sw, 46, active ? 0x185753 : 0x2b263d, active ? 0x75dec4 : 0x544055);
        label(sx + sw / 2, y + 77, title, 23, active ? '#e0fff1' : QUIET, sw - 12, 0.5);
        if (active) g.fillStyle(0x75dec4).fillTriangle(sx + sw / 2 - 6, y + 100, sx + sw / 2 + 6, y + 100, sx + sw / 2, y + 105);
        spot(sx, y + 54, sw, 46, function () { self.changeShelf(i); });
        tx += sw + 6;
      });

      // The selected item and its actual next-tier stats stay in the same place on all three shelves.
      var cy = y + 110, ch = 106, bw = Math.round(iw * 0.24), bx = right - bw - 9, space = bx - x - 88;
      tile(x, cy, iw, ch, 0x302539, 0x91604e);
      pic(x + 39, cy + 44, 'ic_it_' + id, 2.5); this.tierDots(g, x + 39, cy + 87, tier, 4.5);
      label(x + 80, cy + 20, D.items[id].name, 26, pale, space);
      var note = match && match.target ? match.target + '  ·  ' + match.reason : id === next ? 'Next for ' + S.spec(h).short : USE[id];
      label(x + 80, cy + 47, note, 21, match && match.target ? coral : mint, space);
      var stats = cap(this.itemText(id, tier, Math.min(most, tier + 1)));
      var desc = label(x + 80, cy + 81, stats, 21, TXT, space);
      if (desc.scaleX < 0.8) {
        desc.setScale(1).setFontSize(18).setWordWrapWidth(space + 28, true).setLineSpacing(-3);
        desc.setScale(Math.min(1, space / desc.width), Math.min(1, 40 / desc.height));
      }
      tile(bx, cy + 9, bw, ch - 18, can ? 0x196654 : 0x241f32, can ? 0x87e8bc : C.inner);
      var action = closed ? 'No room' : tier === most ? 'Max level' : !can ? 'Need' : tier ? 'Upgrade' : 'Buy';
      var cost = closed ? open < D.places.length ? 'Lv ' + D.places[open] : 'Sell one' : tier < most ? S.price(id, tier + 1) : '';
      label(bx + bw / 2, cy + (cost ? 38 : 53), action, 25, can ? '#e6fff0' : QUIET, bw - 12, 0.5);
      if (cost) label(bx + bw / 2, cy + 68, cost, 24, can ? COIN : coral, bw - 12, 0.5);
      spot(bx, cy + 9, bw, ch - 18, function () { self.buy(id); });

      var gy = cy + ch + 9, oh = 63, sy = b.y + b.h - 12 - oh, cols = all ? 3 : 2, cw = (iw + 7) / cols - 7;
      var pitch = (sy - 7 - gy) / (all ? 4 : 3);
      shelf.forEach(function (entry, i) {
        var it = entry.id, cx = x + i % cols * (cw + 7), ry = Math.round(gy + Math.floor(i / cols) * pitch), rh = Math.round(pitch - 7), mid = ry + rh / 2;
        var t = S.tier(h, it), ok = S.canBuy(h, it), off = !t && h.items.length >= open, selected = id === it;
        var ix = cx + (all ? 25 : 36), tx = cx + (all ? 49 : 71), end = cx + cw - 10;
        tile(cx, ry, cw, rh, selected ? 0x46333d : 0x292438, selected ? C.gold : t ? TIER[t] : 0x49394f);
        pic(ix, mid - (all ? 2 : 4), 'ic_it_' + it, all ? 1.5 : 2).setAlpha(off ? 0.6 : 1);
        if (t) self.tierDots(g, ix, ry + rh - 9, t, 3);
        label(tx, mid - (all ? 13 : 16), D.items[it].name, all ? 20 : 23, off ? QUIET : pale, end - tx);
        var row = mid + (all ? 12 : 16), price = t < most ? S.price(it, t + 1) : 'Max';
        label(end, row, price, 21, t === most ? mint : ok ? COIN : off ? QUIET : coral, 48, 1);
        if (all && keys) label(tx, row, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='][i], 19, QUIET);
        if (it === next && tab !== 1) self.star(g, tx + (all && keys ? 28 : 8), row, 8);
        if (!all) {
          var offset = it === next && tab === 0 ? 21 : 0;
          label(tx + offset, row, entry.target ? 'vs ' + entry.target : USE[it], 20, entry.target ? coral : mint, end - tx - 54 - offset);
        }
        spot(cx, ry, cw, rh, function () { self.pickItem(it); });
      });
      // Inventory stays accessible on every shelf, including items outside the hero's build.
      g.fillStyle(0x805246, 1).fillRect(x, sy - 9, iw, 2);
      var sell = 114, n = D.places.length, sw = (iw - sell - n * 6) / n;
      for (var i = 0; i < n; i++) (function (i) {
        var it = h.items[i], sx = x + i * (sw + 6);
        tile(sx, sy, sw, oh, it && it === id ? C.pick : 0x241e30, it ? it === id ? C.gold : TIER[h.tiers[i]] : 0x49394f);
        if (!it) { label(sx + sw / 2, sy + oh / 2, i < open ? '+' : 'Lv ' + D.places[i], i < open ? 30 : 21, i < open ? QUIET : '#a69091', sw - 4, 0.5); return; }
        pic(sx + sw / 2, sy + oh / 2 - 7, 'ic_it_' + it, 1.7); self.tierDots(g, sx + sw / 2, sy + oh - 11, h.tiers[i], 3.6);
        spot(sx, sy, sw, oh, function () { if (self.shopPick !== it) self.pickItem(it); });
      })(i);
      tile(right - sell, sy, sell, oh, tier ? 0x56313d : 0x241e30, tier ? 0xd18264 : 0x49394f);
      label(right - sell / 2, sy + (tier ? 19 : oh / 2), tier && keys ? 'Sell (Del)' : 'Sell', 21, tier ? pale : '#a69091', sell - 10, 0.5);
      if (tier) {
        label(right - sell / 2, sy + 45, S.worth(h, id), 21, COIN, sell - 10, 0.5);
        spot(right - sell, sy, sell, oh, function () { self.sell(id); });
      }
    },
    // The shop covers your hero, so its header says what you would miss: the way home, or how long until you are back.
    tickShopNote: function () {
      var h = this.hero(), t = this.shopNote, g = this.shopBar.clear(), W = this.world, b = this.box.shop, down = h.hp <= 0, home = !down && h.recall > 0;
      var gift = home && LC.MobaRise.gift(h), part = home && W.balikTime(h), y = b.y + (home ? 32 : 41);
      this.put(t, down ? 'Back in ' + Math.max(0, Math.ceil(h.back - W.m.t)) : home ? this.balikText(part) : S.spec(h).short, 0, gift ? gift.css : down ? '#ffb197' : GOLD);
      t.setY(y).setScale(1); if (t.width > this.shopNoteW) t.setScale(this.shopNoteW / t.width, 1);
      if (!home) return;
      var x = b.x + 155, w = Math.min(190, this.shopNoteW - 4);
      g.fillStyle(0x181425, 1).fillRect(x - 2, b.y + 45, w + 4, 11); g.fillStyle(0x4a3c4a, 1).fillRect(x, b.y + 47, w, 7);
      g.fillStyle(gift.color, 1).fillRect(x, b.y + 47, Math.round(w * part), 7);
    },
    balikText: function (part) { return 'Balik   ' + (Math.ceil((1 - part) * D.times.recall * 10) / 10).toFixed(1) + 's'; },
    shopOver: function (b) {   // a round button that the shop covers, or would cut in half
      var q = this.box.shop, r = b.r;
      return this.shopOn && !!q && b.x + r > q.x && b.x - r < q.x + q.w && b.y + r > q.y && b.y - r < q.y + q.h;
    },
    star: function (g, x, y, r) {
      var pts = []; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; pts.push({ x: x + Math.cos(a) * q, y: y + Math.sin(a) * q }); }
      g.fillStyle(0xffd166, 1).fillPoints(pts, true);
    },
    bought: function () { this.shopPick = ''; this.shopWas = this.quickWas = ''; this.shopFresh = false; },   // on to the next suggestion

    // ------------------------------------------------------------------ every frame
    updateChoices: function (m, time) {
      if (this.world.chief) { this.quickParts.forEach(function (o) { o.setVisible(false); }); this.pingRings(m, time); return; }
      var h = this.hero(), q = this.box.quick, g = this.live, next = S.nextItem(h), can = !!next && S.canBuy(h, next), self = this, show = this.world.mode === 'play';
      var quick = show && (!this.box.dock || !this.panel && !this.dockOn());
      this.quickParts.forEach(function (o) { o.setVisible(quick); });
      if (quick) {
        var sig = next + can + h.items.join() + h.tiers.join() + this.device + q.x;
        if (sig !== this.quickWas) {
          this.quickWas = sig;
          var f = this.quickG.clear();
          f.fillStyle(C.panel, 0.92).fillRoundedRect(q.x, q.y, q.w, q.h, 12); if (can) f.fillStyle(C.pick, 1).fillRoundedRect(q.x + 4, q.y + 4, 142, q.h - 8, 9);
          f.lineStyle(2, can ? C.gold : C.edge, 1).strokeRoundedRect(q.x + 1, q.y + 1, q.w - 2, q.h - 2, 12); f.lineStyle(2, C.inner, 1).lineBetween(q.x + 148, q.y + 8, q.x + 148, q.y + q.h - 8);
          if (next) this.quickIcon.setFrame('ic_it_' + next);
          this.quickOwn.forEach(function (im, i) { if (h.items[i]) im.setFrame('ic_it_' + h.items[i]); });
        }
        this.quickIcon.setVisible(!!next).setAlpha(can ? 1 : 0.7); this.quickOwn.forEach(function (im, i) { im.setVisible(!next && !!h.items[i]); });
        this.tQuick.forEach(function (t) { t.setVisible(!!next); }); this.tShopKey.setVisible(this.device === 'keys');
        if (next) { var lv = S.tier(h, next) + 1, cost = S.price(next, lv); this.put(this.tQuick[0], can ? lv > 1 ? 'Level ' + lv : 'Buy' : Math.floor(h.manik), 0, can ? '#fff2d2' : COIN); this.put(this.tQuick[1], can ? cost : 'of ' + cost, 0, can ? COIN : QUIET); }
        var no = time - (this.quickShake || -999); this.quickIcon.x = q.x + 36 + (no < 220 ? Math.round(Math.sin(no / 14) * 5) : 0);
        if (can) g.lineStyle(3, 0xffd166, 0.45 + Math.sin(time / 260) * 0.35).strokeRoundedRect(q.x - 3, q.y - 3, 154, q.h + 6, 13);
      }
      if (this.shopOn) {
        if (!show || this.panel) this.closeShop();
        else {
          var now = [next, h.who, S.places(h), h.items.join(), h.tiers.join(), D.itemOrder.map(function (id) { return +S.canBuy(h, id); }).join(''), this.device].join('|');
          if (this.shopTab === 1) m.heroes.forEach(function (e) {
            if (e.team !== h.team) now += '|' + [e.who, e.level, e.rises, e.items.join(), e.tiers.join()].join('/');
          });
          if (now !== this.shopWas && !(this.shopFresh && this.shopWas === '')) { this.shopWas = now; this.drawShop(); } else if (this.tShop) { this.put(this.tShop, Math.floor(h.manik) + ' manik'); this.tickShopNote(); }
          this.shopWas = now; this.shopFresh = false;
        }
      }
      if (h.items.length) this.did('buy');
      this.pingRings(m, time);
    },
    pingRings: function (m, time) {   // a ring that spreads on the minimap for as long as it counts
      var self = this, g = this.live, B = this.box.map, k = B.w / M.w, ky = B.h / M.h;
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
      this.pingRow.forEach(function (b) {
        var p = this.pingParts.find(function (v) { return v.kind === b.kind; }), on = q.over === b.kind;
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
        self.letGo(); self.resetCameraPC(); keep();
      }]);
      if (touch) {
        rows.push(['Aim: ' + { both: 'Tap or drag', tap: 'Tap only', drag: 'Drag only' }[s.aim], function () { s.aim = { both: 'tap', tap: 'drag', drag: 'both' }[s.aim]; keep(); }]);
        flip('Left-handed', 'left');
      } else {
        if (!this.world.chief && !LC.MOBILE) {
          rows.push(['Movement: ' + (s.wasd ? 'WASD' : 'Click to move'), function () {
            self.letGo(); self.resetCameraPC(); s.wasd = !s.wasd; keep();
          }]);
        }
        rows.push(['Change the keys', function () { self.focus = 0; self.panel = self.drawKeys; self.drawKeys(); }]);
      }
      flip('Screen shake', 'shake');
      if (LC.MobaHaptics.available()) flip('Vibration', 'vibration', function () {
        if (s.vibration) LC.MobaHaptics.pulse(1);
      });
      flip('Damage numbers', 'numbers');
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
      var self = this, focus = this.focus, w = Math.min(860, this.W - 40), h = this.world.chief ? 580 : 612, x = Math.round(this.W / 2 - w / 2), y = Math.round(this.H / 2 - h / 2), cw = (w - 50) / 2, rh = this.world.chief ? 66 : this.clickLayout ? 60 : 52, bh = rh - 7;
      this.clearScreen(); this.focus = focus;
      var g = LC.MobaArt.quick(this.add.graphics()); this.screen.add(g);
      g.fillStyle(0x0f0b16, 0.6).fillRect(0, 0, this.W, this.H); this.frame(g, { x: x, y: y, w: w, h: h });
      this.label(this.W / 2, y + 34, 'Change the keys', 32, GOLD, { ox: 0.5 });
      this.label(this.W / 2, y + 68, this.asking ? 'Press the new key. Esc: leave it as it is' : 'Choose one, then press the new key', 22, this.asking ? '#ffd166' : QUIET, { ox: 0.5 });
      (this.clickLayout ? CLICK_ACTIONS : ACTIONS).filter(function (a) { return !self.world.chief || CHIEF[a[0]]; }).forEach(function (a, i) {
        var bx = x + 20 + i % 2 * (cw + 10), by = y + 92 + Math.floor(i / 2) * rh, on = self.asking === a[0], name = on ? '...' : self.keyName(self.keys[a[0]]);
        g.fillStyle(on ? C.pick : C.row, 1).fillRoundedRect(bx, by, cw, bh, 12); g.lineStyle(2, on ? C.gold : C.inner, 1).strokeRoundedRect(bx + 1, by + 1, cw - 2, bh - 2, 12);
        self.label(bx + 18, by + bh / 2, self.world.chief ? CHIEF[a[0]] : a[1], 24, TXT); g.fillStyle(0x181425, 1).fillRoundedRect(bx + cw - 118, by + bh / 2 - 20, 104, 40, 9); g.lineStyle(2, C.gold, 1).strokeRoundedRect(bx + cw - 117, by + bh / 2 - 19, 102, 38, 9); self.label(bx + cw - 66, by + bh / 2, name, 24, GOLD, { ox: 0.5 });
        self.zone(bx, by, cw, bh, function () { self.asking = a[0]; self.drawKeys(); });
      });
      this.button(g, x + 20, y + h - 82, cw, 62, 'Put them all back', function () { self.asking = null; self.store[self.keyProfile] = {}; LC.MobaStore.save(self.store); self.setKeys(); self.drawKeys(); });
      this.button(g, x + 30 + cw, y + h - 82, cw, 62, 'Done', function () { back(); }, { main: 1 });
      function back() { self.asking = null; self.focus = 0; self.panel = self.drawMenu; self.drawMenu(); }
      this.panelKeys = function (c) { if (c === 'Escape') { back(); return true; } return false; };
      this.drawFocus();
    }
  });
  LC.MobaUIScene.ROLE = { Tank: 0x6f9cff, Fighter: 0xff9d5c, Mage: 0xc77bff, Marksman: 0x8fe388, Trickster: 0xffd166 };   // what the friends of Sekawan are, as a colour
  LC.MobaUIScene.PING = PING; LC.MobaUIScene.PING_ICON = PING_ICON;
})(window.LC);
