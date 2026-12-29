/* Lima Pendekar, before the match: three tabs (one of the eight heroes, your own, or a Commander), the page where you
 * build your own hero, and the page where you choose how your aura looks. Added to the scene in moba-ui.js.
 * The numbers of an own hero are in moba-own.js, the auras in moba-art-aura.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, O = D.own, R = D.rise;
  var C = { panel: 0x211a2c, row: 0x2d2339, pick: 0x55394b, edge: 0xa47a62, inner: 0x6b4c5a, gold: 0xffd694, dark: 0x181425 };
  var TXT = '#fbecc8', QUIET = '#c9b48e', GOLD = '#ffd694', BRIGHT = '#fff2d2', TABS = [['hero', 'Hero', 112, 84], ['own', 'My Hero', 140, 118], ['lead', 'Commander', 178, 148]], ROWS = 5, GROW = 1900;   // GROW: how long the aura page shows one, two or three wins
  function real(k) { return !!D.heroes[k].hp; }

  Object.assign(LC.MobaUIScene.prototype, {
    // ------------------------------------------------------------------ the tabs
    roleTabs: function (g, L, T, now) {
      var self = this, narrow = this.W < 1000, x = L + (narrow ? 62 : 66);
      TABS.forEach(function (t) { var w = t[narrow ? 3 : 2]; self.button(g, x, T, w, 48, t[1], function () { self.toTab(t[0]); }, { size: narrow ? 22 : 24, on: t[0] === now, tab: t[0] }); x += w + (narrow ? 5 : 8); });
    },
    tabNow: function () { return this.panel === this.drawLead ? 'lead' : this.mix ? 'own' : 'hero'; },
    toTab: function (to) {
      if (to === this.tabNow()) return;
      if (to !== 'lead') {   // the job and the spell that suit what stands there now
        this.mix = to === 'own' ? this.store.own : null;
        var H = this.mix ? LC.MobaOwn.spec(this.mix) : D.heroes[this.kind]; this.job = H.job; this.spell = H.spell;
      }
      this.previewAt = this.time.now;
      if (this.room) { this.focus = -1; this.panel = to === 'lead' ? this.drawLead : this.drawPick; this.panel(); return; }   // with friends it counts when you press Done
      this.store.role = to; LC.MobaStore.save(this.store); this.showPick();
    },
    nextTab: function () { var at = this.tabNow(); this.toTab(TABS[(TABS.findIndex(function (t) { return t[0] === at; }) + 1) % TABS.length][0]); },

    // ------------------------------------------------------------------ your own hero: a row for each choice, and the category
    setOwn: function (change) {
      var mix = LC.MobaOwn.clean(Object.assign({}, this.mix, change));
      if (!mix) return;
      if (change.cat && change.cat !== this.mix.cat) this.job = O.cats[change.cat].job;
      this.mix = this.store.own = mix; LC.MobaStore.save(this.store); this.previewAt = this.time.now; this.drawPick();
    },
    setSkill: function (slot, k) { var s = this.mix.skills.slice(); s[slot] = k; this.setOwn({ skills: s }); },
    drawOwn: function (g, x, y, w, h) {
      var self = this, mix = this.mix, spec = LC.MobaOwn.spec(mix), bars = LC.MobaOwn.bars(mix), keys = this.device === 'keys', pad = 14, gap = w < 520 ? 4 : 7, cw = (w - pad * 2 - gap * 7) / 8, last = 98, step = (h - 20 - last) / 4, ch = Math.min(58, step - 34), row = this.ownRow || 0;
      this.frame(g, { x: x, y: y, w: w, h: h });
      function head(n, top, name, what) {   // what the row is for, and what you have chosen
        if (keys && n === row) g.fillStyle(C.gold, 1).fillTriangle(x + pad, top + 6, x + pad, top + 20, x + pad + 9, top + 13);
        var t = self.label(x + pad + (keys ? 16 : 2), top + 13, name, 22, QUIET); self.label(t.x + t.width + 10, top + 13, what, 22, GOLD);
      }
      function cell(n, top, i, on, frame, scale, ring, fn, tip) {
        var cx = x + pad + i * (cw + gap), cy = top + 27;
        g.fillStyle(on ? C.pick : C.row, 1).fillRoundedRect(cx, cy, cw, ch, 10); g.lineStyle(on ? 3 : 2, on ? C.gold : C.inner, 1).strokeRoundedRect(cx + 1, cy + 1, cw - 2, ch - 2, 10);
        self.pic(cx + cw / 2, cy + ch / 2, frame, scale).setAlpha(on ? 1 : 0.72);
        self.zone(cx, cy, cw, ch, function () { self.ownRow = n; fn(); }, { tip: tip, row: n, own: i });
      }
      head(0, y + 10, 'Look and attack', D.heroes[mix.body].short + (spec.near ? ', close up' : ', from afar'));
      D.order.filter(real).forEach(function (k, i) {
        cell(0, y + 10, i, k === mix.body, k + '_face', Math.min(1.75, (ch - 6) / 28, (cw - 4) / 28), false, function () { self.setOwn({ body: k }); }, function () { return D.heroes[k].short + '\n' + D.heroes[k].passive.text; });
      });
      O.slots.forEach(function (name, slot) {
        var top = y + 10 + step * (slot + 1);
        head(slot + 1, top, name, spec.skills[slot].name);
        D.order.filter(real).forEach(function (k, i) {
          var sk = D.heroes[k].skills[slot];
          cell(slot + 1, top, i, k === mix.skills[slot], 'ic_' + sk.id, 2, true, function () { self.setSkill(slot, k); }, function () { return sk.name + ', from ' + D.heroes[k].short + '\n' + sk.text; });
        });
      });
      // the five categories. The bar shows how much of it your hero has now
      var top = y + 10 + step * 4, bw = (w - pad * 2 - gap * 4) / 5, bh = last - 34;
      head(4, top, 'Category', w < 520 ? '' : O.cats[mix.cat].text);
      O.catOrder.forEach(function (c, i) {
        var G = R.gifts[c], on = c === mix.cat, cx = x + pad + i * (bw + gap), cy = top + 27, all = bw - 24;
        g.fillStyle(on ? C.pick : C.row, 1).fillRoundedRect(cx, cy, bw, bh, 10); g.lineStyle(on ? 3 : 2, on ? C.gold : C.inner, 1).strokeRoundedRect(cx + 1, cy + 1, bw - 2, bh - 2, 10);
        self.label(cx + bw / 2, cy + 23, G.name, 22, on ? BRIGHT : TXT, { ox: 0.5 });
        g.fillStyle(C.dark, 1).fillRoundedRect(cx + 11, cy + bh - 23, all + 2, 12, 6); g.fillStyle(G.color, 1).fillRoundedRect(cx + 12, cy + bh - 22, Math.max(10, all * bars[c]), 10, 5);
        self.zone(cx, cy, bw, bh, function () { self.ownRow = 4; self.setOwn({ cat: c }); }, { tip: function () { return G.name + '\n' + O.cats[c].text + '\nEach Bangkit win: ' + G.text + '.'; }, row: 4, own: i });
      });
    },
    ownKey: function (c) {   // up and down: the row. Left and right: the choice in it
      var row = this.ownRow || 0, mix = this.mix, by = /^(ArrowRight|KeyD)$/.test(c) ? 1 : /^(ArrowLeft|KeyA)$/.test(c) ? -1 : 0, down = /^(ArrowDown|KeyS)$/.test(c) ? 1 : /^(ArrowUp|KeyW)$/.test(c) ? -1 : 0, list = row === 4 ? O.catOrder : D.order.filter(real);
      if (!by && !down) return false;
      LC.Audio.sfx('click');
      if (down) { this.ownRow = (row + down + ROWS) % ROWS; this.drawPick(); return true; }
      function next(v) { return list[(list.indexOf(v) + by + list.length) % list.length]; }
      if (row === 4) this.setOwn({ cat: next(mix.cat) }); else if (row) this.setSkill(row - 1, next(mix.skills[row - 1])); else this.setOwn({ body: next(mix.body) });
      return true;
    },

    // ------------------------------------------------------------------ the aura: the button beside your hero, and the page
    auraButton: function (g, x, y, w) {
      var self = this, S = R.styles[this.store.aura], kind = LC.MobaRise.cat({ kind: this.kind, mix: this.mix }), G = R.gifts[kind], h = 50;
      g.fillStyle(C.row, 1).fillRoundedRect(x, y, w, h, 12); g.lineStyle(2, G.color, 1).strokeRoundedRect(x + 1, y + 1, w - 2, h - 2, 12);
      this.pic(x + 28, y + h / 2, 'ic_aura_' + kind + '_' + this.store.aura, 1.6);
      if (w < 215) this.label(x + 54, y + h / 2, 'Aura', 22, TXT); else { this.label(x + 54, y + 14, 'Aura', 22, QUIET); this.label(x + 54, y + 35, S.name, 22, TXT); }
      g.fillStyle(C.gold, 1).fillTriangle(x + w - 20, y + h / 2 - 7, x + w - 20, y + h / 2 + 7, x + w - 11, y + h / 2);
      this.zone(x, y, w, h, function () { self.openAuras(); }, { aura: 1 });
    },
    openAuras: function () {
      LC.MobaArt.auraClear(this, (this.auraP || []).concat(this.world.auraIms));   // the pictures of the hero before
      this.focus = -1; this.aurasAt = this.time.now; this.panel = this.drawAuras; this.drawAuras(); this.appear();
    },
    closeAuras: function () { this.focus = -1; this.previewAt = this.time.now; this.panel = this.drawPick; this.drawPick(); },
    pickAura: function (style) {
      var my = this.room && this.room.mine();
      this.store.aura = style; LC.MobaStore.save(this.store);
      if (my) this.room.pick(Object.assign({}, my, { aura: style }));   // friends see it at once
      this.drawAuras();
    },
    drawAuras: function () {
      var self = this, w = this.W, h = this.H, s = this.safe, L = 20 + s.l, R1 = w - 20 - s.r, T = 14 + s.t, Bt = h - 16 - s.b, wide = R1 - L, who = { kind: this.mix ? this.mix.body : this.kind, mix: this.mix }, kind = LC.MobaRise.cat(who), G = R.gifts[kind], calm = this.world.calm, views = [], had = 0;
      function done() { self.closeAuras(); }
      this.clearScreen(); this.panel = this.drawAuras;
      var g = LC.MobaArt.quick(this.add.graphics()); this.screen.add(g);
      g.fillStyle(0x0f0b16, 0.66).fillRect(0, 0, w, h);
      this.button(g, L, T, 54, 48, '<', done, { size: 30, back: 1 });
      this.label(L + 72, T + 25, 'Choose your aura', 32, GOLD, { stroke: 4 });
      var c = this.label(R1, T + 25, 'Colour: ' + G.name, 22, G.css, { ox: 1, stroke: 3 }); g.fillStyle(C.dark, 1).fillCircle(c.x - c.width - 18, T + 25, 11).fillStyle(G.color, 1).fillCircle(c.x - c.width - 18, T + 25, 9);
      this.label(L + 2, T + 72, w < 1000 ? 'Win a small game in the match to get it' : 'Win a small game after a knockout to get it. Every win makes it bigger. All looks are equally strong.', 22, TXT, { stroke: 3 });
      var top = T + 92, foot = 60, gap = 12, cw = (wide - gap * 2) / 3, ch = (Bt - foot - 12 - top - gap) / 2, live;
      R.styleOrder.forEach(function (id, i) {
        var S = R.styles[id], on = self.store.aura === id, x = L + (i % 3) * (cw + gap), y = top + Math.floor(i / 3) * (ch + gap), small = cw < 340, stage = ch - (small ? 44 : 66);
        g.fillStyle(on ? C.pick : C.panel, 0.96).fillRoundedRect(x, y, cw, ch, 12); g.lineStyle(on ? 3 : 2, on ? C.gold : C.edge, 1).strokeRoundedRect(x + 1, y + 1, cw - 2, ch - 2, 12);
        g.fillStyle(0x2f4a34, 1).fillRoundedRect(x + 10, y + 10, cw - 20, stage, 9); g.fillStyle(C.dark, 0.3).fillEllipse(x + cw / 2, y + stage - 13, 62, 16);
        self.label(x + cw / 2, y + stage + 26, S.name, 24, on ? BRIGHT : TXT, { ox: 0.5 }); if (!small) self.label(x + cw / 2, y + stage + 49, S.text, 22, QUIET, { ox: 0.5 });
        if (on) { self.label(x + 20, y + 26, 'Yours', 22, '#ffd166', { stroke: 3 }); }
        self.zone(x, y, cw, ch, function () { self.pickAura(id); }, { style: id });
        views.push({ look: id, x: x + cw / 2, floor: y + stage - 13 });
      });
      live = LC.MobaArt.quick(this.add.graphics()); this.screen.add(live);
      views.forEach(function (v) { v.h = { kind: who.kind, mix: who.mix, look: v.look }; v.P = [0, 1, 2, 3].map(function () { return self.pic(0, 0, 'badang_face', 1).setVisible(false); }); });
      // how many wins it shows just now
      var by = Bt - foot, dots = LC.MobaArt.quick(this.add.graphics()), say = this.label(L + 92, by + foot / 2, '', 24, TXT, { stroke: 3 }); this.screen.add(dots);
      this.button(g, Math.max(L + 300, R1 - 420), by, Math.min(420, wide - 300), foot, 'Done', done, { main: 1, size: 30, start: 1 });
      this.screenTick = function (time) {
        if (!live.active) return;
        var age = Math.max(0, time - self.aurasAt), n = calm ? 3 : 1 + Math.floor(age / GROW) % 3, since = calm ? 9 : (age % GROW) / 1000, i;
        live.clear(); views.forEach(function (v) { self.auraShow(v.P, v.h, live, v.x, v.floor, 2, n, G, time, since); });
        if (had !== n) { had = n; dots.clear(); for (i = 0; i < 3; i++) { dots.fillStyle(C.dark, 1).fillCircle(L + 16 + i * 26, by + foot / 2, 12); dots.fillStyle(i < n ? G.color : 0x4a3c4a, 1).fillCircle(L + 16 + i * 26, by + foot / 2, 9.5); } self.put(say, 'After ' + n + (n > 1 ? ' wins' : ' win')); }
      };
      this.screenTick(this.time.now);
      this.panelKeys = function (c) {
        var at = R.styleOrder.indexOf(self.store.aura), by = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1, ArrowDown: 3, KeyS: 3, ArrowUp: -3, KeyW: -3 }[c], n = /^(Digit|Numpad)[1-6]$/.test(c) ? +c.slice(-1) : 0;
        if (by || n) { LC.Audio.sfx('click'); self.pickAura(R.styleOrder[n ? n - 1 : (at + by + 6) % 6]); return true; }
        if (/^(Enter|NumpadEnter|Space|Escape)$/.test(c)) { LC.Audio.sfx('click'); done(); return true; }
        return true;
      };
      this.drawFocus();
    }
  });
})(window.LC);
