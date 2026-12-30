/* Lima Pendekar, before the match: three tabs (one of the heroes, your own, or a Commander), the page where you
 * build your own hero, the page where you change your look, and the page where you choose how your aura looks. Added to the
 * scene in moba-ui.js. The numbers of an own hero are in moba-own.js, its pictures in moba-art-wira.js, the auras in moba-art-aura.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, O = D.own, R = D.rise;
  var C = { panel: 0x211a2c, row: 0x2d2339, pick: 0x55394b, edge: 0xa47a62, inner: 0x6b4c5a, gold: 0xffd694, dark: 0x181425 };
  var TXT = '#fbecc8', QUIET = '#c9b48e', GOLD = '#ffd694', BRIGHT = '#fff2d2', TABS = [['hero', 'Hero', 112, 84], ['own', 'My Hero', 140, 118], ['lead', 'Commander', 178, 148]], ROWS = 5, ALL = O.near.concat(O.far), GROW = 1900;   // GROW: how long the aura page shows one, two or three wins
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
    setStyle: function (near) {   // the weapon of that kind that you had last
      var W = O.weapons[this.mix.weapon], had = this.hadWeapon || (this.hadWeapon = {});
      if (!!W.near === near) return;
      had[W.near ? 'near' : 'far'] = this.mix.weapon; this.setOwn({ weapon: had[near ? 'near' : 'far'] || (near ? 'keris' : 'panah') });
    },
    setSkill: function (slot, k) { var s = this.mix.skills.slice(); s[slot] = k; this.setOwn({ skills: s }); },
    drawOwn: function (g, x, y, w, h) {
      var self = this, mix = this.mix, spec = LC.MobaOwn.spec(mix), bars = LC.MobaOwn.bars(mix), keys = this.device === 'keys', pad = 14, gap = w < 520 ? 4 : 7, last = 98, step = (h - 20 - last) / 4, ch = Math.min(58, step - 34), row = this.ownRow || 0;
      this.frame(g, { x: x, y: y, w: w, h: h });
      function head(n, top, name, what) {   // what the row is for, and what you have chosen
        if (keys && n === row) g.fillStyle(C.gold, 1).fillTriangle(x + pad, top + 6, x + pad, top + 20, x + pad + 9, top + 13);
        var t = self.label(x + pad + (keys ? 16 : 2), top + 13, name, 22, QUIET); self.label(t.x + t.width + 10, top + 13, what, 22, GOLD);
      }
      // the weapon: melee or ranged, and the five styles of it
      var W = O.weapons[mix.weapon], group = W.near ? O.near : O.far, sw = w < 520 ? [82, 94] : [100, 112], from = pad + sw[0] + sw[1] + gap * 2 + 4, ww = (w - from - pad - gap * 4) / 5;
      head(0, y + 10, 'Weapon', W.name + (w < 520 ? '' : ', ' + W.say.charAt(0).toLowerCase() + W.say.slice(1)));
      [['Melee', true], ['Ranged', false]].forEach(function (q, i) {
        var on = !!W.near === q[1], cx = x + pad + i * (sw[0] + gap), cy = y + 37;
        g.fillStyle(on ? 0x8a5c3e : C.dark, 1).fillRoundedRect(cx, cy, sw[i], ch, 10); g.lineStyle(on ? 3 : 2, on ? C.gold : C.inner, 1).strokeRoundedRect(cx + 1, cy + 1, sw[i] - 2, ch - 2, 10);
        self.label(cx + sw[i] / 2, cy + ch / 2, q[0], 22, on ? BRIGHT : TXT, { ox: 0.5 });
        self.zone(cx, cy, sw[i], ch, function () { self.ownRow = 0; self.setStyle(q[1]); }, { near: q[1], tip: function () { return q[1] ? 'Melee\nClose up. Stronger face to face: more health and defence, harder blows, quicker feet.' : 'Ranged\nFrom afar. Safer, but weaker when they reach you.'; } });
      });
      group.forEach(function (k, i) {
        var q = O.weapons[k], on = k === mix.weapon, cx = x + from + i * (ww + gap), cy = y + 37;
        g.fillStyle(on ? C.pick : C.row, 1).fillRoundedRect(cx, cy, ww, ch, 10); g.lineStyle(on ? 3 : 2, on ? C.gold : C.inner, 1).strokeRoundedRect(cx + 1, cy + 1, ww - 2, ch - 2, 10);
        self.pic(cx + ww / 2, cy + ch / 2, 'ic_w_' + k, 2).setAlpha(on ? 1 : 0.8);
        self.zone(cx, cy, ww, ch, function () { self.ownRow = 0; self.setOwn({ weapon: k }); }, { tip: function () { return q.name + '\n' + q.say + '.\n' + q.passive.text; }, row: 0, weapon: k });
      });
      O.slots.forEach(function (name, slot) {
        var top = y + 10 + step * (slot + 1);
        // one wide button: what you have, whose it is, and the way to all the others
        var sk = spec.skills[slot], who = D.heroes[mix.skills[slot]], cx = x + pad, cy = top + 27, all = w - pad * 2;
        head(slot + 1, top, name, 'from ' + who.short);
        g.fillStyle(C.row, 1).fillRoundedRect(cx, cy, all, ch, 10); g.lineStyle(2, slot === 2 ? 0xffc94a : C.edge, 1).strokeRoundedRect(cx + 1, cy + 1, all - 2, ch - 2, 10);
        self.pic(cx + 30, cy + ch / 2, 'ic_' + sk.id, 2); self.label(cx + 62, cy + ch / 2, sk.name, 24, slot === 2 ? '#ffd166' : TXT);
        self.label(cx + all - 34, cy + ch / 2, 'Change', 22, QUIET, { ox: 1 }); g.fillStyle(C.gold, 1).fillTriangle(cx + all - 24, cy + ch / 2 - 8, cx + all - 24, cy + ch / 2 + 8, cx + all - 13, cy + ch / 2);
        self.zone(cx, cy, all, ch, function () { self.ownRow = slot + 1; self.openSkills(slot); }, { row: slot + 1, skills: slot });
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
    // ------------------------------------------------------------------ every skill there is for one place: tap one, read it, Done
    openSkills: function (slot) { this.skillSlot = slot; this.focus = -1; this.panel = this.drawSkills; this.drawSkills(); this.appear(); },
    closeSkills: function () { this.focus = -1; this.previewAt = this.time.now; this.panel = this.drawPick; this.drawPick(); },
    pickSkill: function (k) {
      var s = this.mix.skills.slice(); s[this.skillSlot] = k;
      this.mix = this.store.own = LC.MobaOwn.clean(Object.assign({}, this.mix, { skills: s })); LC.MobaStore.save(this.store); this.drawSkills();
    },
    drawSkills: function () {
      var self = this, slot = this.skillSlot, w = this.W, h = this.H, s = this.safe, L = 20 + s.l, R1 = w - 20 - s.r, T = 14 + s.t, Bt = h - 16 - s.b, wide = R1 - L, list = D.order.filter(real), now = this.mix.skills[slot], sk = LC.MobaOwn.spec(this.mix).skills[slot], cols = this.gridCols(), rows = Math.ceil(list.length / cols), focus = this.focus;
      function done() { self.closeSkills(); }
      this.clearScreen(); this.panel = this.drawSkills; this.focus = focus;
      var g = LC.MobaArt.quick(this.add.graphics()); this.screen.add(g);
      g.fillStyle(0x0f0b16, 0.66).fillRect(0, 0, w, h);
      this.button(g, L, T, 54, 48, '<', done, { size: 30, back: 1 });
      this.label(L + 72, T + 25, O.slots[slot] + ': choose one', 32, GOLD, { stroke: 4 });
      var top = T + 62, foot = 84, gap = 10, cw = (wide - gap * (cols - 1)) / cols, ch = Math.min(150, (Bt - foot - 12 - top - gap * (rows - 1)) / rows);
      list.forEach(function (k, i) {
        var q = D.heroes[k], one = q.skills[slot], on = k === now, x = L + (i % cols) * (cw + gap), y = top + Math.floor(i / cols) * (ch + gap), at = Math.min(44, ch * 0.42);
        g.fillStyle(on ? C.pick : C.panel, 0.96).fillRoundedRect(x, y, cw, ch, 12); g.lineStyle(on ? 3 : 2, on ? C.gold : C.edge, 1).strokeRoundedRect(x + 1, y + 1, cw - 2, ch - 2, 12);
        g.fillStyle(C.dark, 0.6).fillCircle(x + 38, y + at, 27); g.lineStyle(2, slot === 2 ? 0xffc94a : C.inner, 1).strokeCircle(x + 38, y + at, 27); self.pic(x + 38, y + at, 'ic_' + one.id, 2);
        var t = self.label(x + 74, y + at, one.name, 22, on ? BRIGHT : TXT, { wrap: cw - 82 }); if (t.height > 30) t.setLineSpacing(-3);
        self.pic(x + 38, y + ch - 21, k + '_face', 1.3); self.label(x + 74, y + ch - 19, q.short, 22, on ? GOLD : QUIET);
        self.zone(x, y, cw, ch, function () { self.pickSkill(k); }, { skill: k });
      });
      // what the chosen one does
      var by = Bt - foot, bw = Math.min(260, wide * 0.26), N = this.numbersOf(LC.MobaOwn.spec(this.mix), sk, slot).split('\n').slice(1).join(' ');
      this.frame(g, { x: L, y: by, w: wide - bw - 12, h: foot }); this.pic(L + 40, by + foot / 2, 'ic_' + sk.id, 2);
      var say = this.label(L + 78, by + 10, sk.text + ' ' + N, 22, TXT, { oy: 0, wrap: wide - bw - 104 }); if (say.height > foot - 14) this.put(say, sk.text);
      this.button(g, R1 - bw, by, bw, foot, 'Done', done, { main: 1, size: 30, start: 1 });
      this.panelKeys = function (c) {
        var at = list.indexOf(now), by = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1, ArrowDown: cols, KeyS: cols, ArrowUp: -cols, KeyW: -cols }[c], n = list.length;
        if (by) { LC.Audio.sfx('click'); self.pickSkill(list[(at + by + n) % n]); return true; }
        if (/^(Enter|NumpadEnter|Space|Escape)$/.test(c)) { LC.Audio.sfx('click'); done(); return true; }
        return true;
      };
      this.drawFocus();
    },
    ownKey: function (c) {   // up and down: the row. Left and right: the choice in it
      var row = this.ownRow || 0, mix = this.mix, by = /^(ArrowRight|KeyD)$/.test(c) ? 1 : /^(ArrowLeft|KeyA)$/.test(c) ? -1 : 0, down = /^(ArrowDown|KeyS)$/.test(c) ? 1 : /^(ArrowUp|KeyW)$/.test(c) ? -1 : 0, list = row === 4 ? O.catOrder : row ? D.order.filter(real) : ALL;
      if (!by && !down) return false;
      LC.Audio.sfx('click');
      if (down) { this.ownRow = (row + down + ROWS) % ROWS; this.drawPick(); return true; }
      function next(v) { return list[(list.indexOf(v) + by + list.length) % list.length]; }
      if (row === 4) this.setOwn({ cat: next(mix.cat) }); else if (row) this.setSkill(row - 1, next(mix.skills[row - 1])); else this.setOwn({ weapon: next(mix.weapon) });
      return true;
    },

    // ------------------------------------------------------------------ your look: hair, outfit and skin, as in the story
    // Same as in the story: saving changes it there as well. Only for the 5v5: the story keeps its own
    lookButton: function (g, x, y, w) {
      var self = this, h = 46;
      g.fillStyle(C.row, 1).fillRoundedRect(x, y, w, h, 12); g.lineStyle(2, C.edge, 1).strokeRoundedRect(x + 1, y + 1, w - 2, h - 2, 12);
      this.pic(x + 28, y + h / 2 - 1, LC.MobaOwn.kind(this.mix) + '_face', 1.6);
      if (w < 215) this.label(x + 54, y + h / 2, 'Look', 22, TXT); else { this.label(x + 54, y + 13, 'Your look', 22, QUIET); this.label(x + 54, y + 33, this.store.lookSame ? 'As in the story' : 'Only for the 5v5', 22, TXT); }
      g.fillStyle(C.gold, 1).fillTriangle(x + w - 20, y + h / 2 - 7, x + w - 20, y + h / 2 + 7, x + w - 11, y + h / 2);
      this.zone(x, y, w, h, function () { self.openLook(); }, { look: 1 });
    },
    openLook: function () {
      var s = this.store;
      this.lookD = { same: s.lookSame, story: LC.Avatar.decode(LC.Avatar.saved()), five: LC.Avatar.decode(s.lookSame ? LC.Avatar.saved() : s.look5), own: !s.lookSame, row: 0 };   // own: it has a look of its own already. Without one it starts from the story's
      this.focus = -1; this.looksAt = this.time.now; this.panel = this.drawLook; this.drawLook(); this.appear();
    },
    closeLook: function (save) {
      var d = this.lookD, s = this.store, id = LC.Avatar.encode(d.same ? d.story : d.five);
      if (save) {
        s.lookSame = d.same; if (d.same) { LC.Avatar.save(id); this.world.returnTo.forEach(function (key) { var place = LC.game.scene.getScene(key); if (place && place.wear) place.wear(id); }); } else s.look5 = id;
        this.mix = s.own = LC.MobaOwn.clean(Object.assign({}, this.mix, { look: id })); LC.MobaStore.save(s);
      }
      this.lookD = null; this.focus = -1; this.previewAt = this.time.now; this.panel = this.drawPick; this.drawPick();
    },
    setLook: function (row, v) {
      var d = this.lookD, q; d.row = row;
      if (row === 3) { if (d.same !== !v) { d.same = !v; if (v && !d.own) { d.five = d.story.slice(); d.own = true; } } } else { q = d.same ? d.story : d.five; q[row] = v; }
      this.drawLook();
    },
    drawLook: function () {
      var self = this, d = this.lookD, w = this.W, h = this.H, s = this.safe, L = 20 + s.l, R1 = w - 20 - s.r, T = 14 + s.t, Bt = h - 16 - s.b, wide = R1 - L, now = d.same ? d.story : d.five, id = LC.Avatar.encode(now), A = LC.MobaArt.wira, mix = Object.assign({}, this.mix, { look: id }), kind = LC.MobaOwn.kind(mix), spec = LC.MobaOwn.spec(mix), focus = this.focus;
      this.clearScreen(); this.panel = this.drawLook; this.focus = focus;
      var g = LC.MobaArt.quick(this.add.graphics()); this.screen.add(g);
      g.fillStyle(0x0f0b16, 0.66).fillRect(0, 0, w, h);
      this.button(g, L, T, 54, 48, '<', function () { self.closeLook(false); }, { size: 30, back: 1 });
      this.label(L + 72, T + 25, 'Your look', 32, GOLD, { stroke: 4 });
      // you, as you are in the 5v5, and beside it as you are in the story
      var top = T + 62, foot = 60, ph = Bt - foot - 12 - top, pw = Math.min(400, wide * 0.36), k = ph > 440 ? 6 : 4, floor = top + ph - (ph > 440 ? 120 : 82);
      this.frame(g, { x: L, y: top, w: pw, h: ph });
      g.fillStyle(0x2f4a34, 1).fillRoundedRect(L + 12, top + 12, pw - 24, ph - 66, 10); g.fillStyle(C.dark, 0.4).fillEllipse(L + pw * 0.4, floor, 28 * k, 6 * k); g.fillStyle(C.dark, 0.4).fillEllipse(L + pw - 62, floor, 66, 16);
      var show = this.pic(L + pw * 0.4, floor, kind + '_stand0', k); show.setOrigin(0.5, LC.MobaArt.anchor[kind + '_stand0']);
      var tale = LC.Avatar.encode(d.story); LC.Art.ensurePlayer(this, tale, true);
      this.screen.add(this.add.image(L + pw - 62, floor + 3, LC.Art.plKey(tale) + '_down_0').setOrigin(0.5, 1).setScale(4));
      this.label(L + pw * 0.4, top + ph - 28, '5v5', 22, TXT, { ox: 0.5 }); this.label(L + pw - 62, top + ph - 28, 'Story', 22, d.same ? TXT : QUIET, { ox: 0.5 });
      this.screenTick = function (time) { if (show.active) show.setFrame(LC.MobaMoves.preview(kind, (time - self.looksAt) / 1000, spec)); };
      // a row each for hair, outfit and skin
      var x0 = L + pw + 14, rw = R1 - x0, gap = 8, rh = (ph - 20) / 4, cw = (rw - 28 - gap * 3) / 4, keys = this.device === 'keys', N = LC.Avatar.labels;
      this.frame(g, { x: x0, y: top, w: rw, h: ph });
      function cell(row, i, n, on, fn, extra) {
        var each = (rw - 28 - gap * (n - 1)) / n, cx = x0 + 14 + i * (each + gap), cy = top + 10 + rh * row + 28, ch = rh - 38;
        g.fillStyle(on ? C.pick : C.row, 1).fillRoundedRect(cx, cy, each, ch, 10); g.lineStyle(on ? 3 : 2, on ? C.gold : C.inner, 1).strokeRoundedRect(cx + 1, cy + 1, each - 2, ch - 2, 10);
        self.zone(cx, cy, each, ch, fn, extra); return { x: cx, y: cy, w: each, h: ch };
      }
      ['Hair', 'Outfit', 'Skin'].forEach(function (name, row) {
        var ty = top + 10 + rh * row + 13;
        if (keys && d.row === row) g.fillStyle(C.gold, 1).fillTriangle(x0 + 14, ty - 7, x0 + 14, ty + 7, x0 + 23, ty);
        var t = self.label(x0 + (keys ? 30 : 16), ty, name, 22, QUIET); self.label(t.x + t.width + 10, ty, N[row][now[row]], 22, GOLD);
        N[row].forEach(function (what, i) {
          var b = cell(row, i, 4, now[row] === i, function () { self.setLook(row, i); }, { hair: row === 0 ? i : undefined, outfit: row === 1 ? i : undefined, skin: row === 2 ? i : undefined }), q = now.slice(); q[row] = i;
          var z = Math.min(3, Math.floor(Math.min((b.h - 6) / 25, (b.w - 6) / 25) * 2) / 2), im;
          if (row !== 1) im = self.add.image(b.x + b.w / 2, b.y + b.h / 2, A.small(self, LC.Avatar.encode(q)));
          else { z = Math.min(2.5, Math.floor(b.h / 19 * 2) / 2); im = self.add.image(b.x + b.w / 2, b.y + b.h / 2, A.small(self, LC.Avatar.encode(q), 'silat')).setOrigin(0.5, 0.79); }   // the clothes: from the shoulders down
          im.setScale(z); if (row === 1) { var c = Math.floor((b.h - 6) / z / 2); im.setCrop(20, Math.round(70 * 0.79) - c, 84, c * 2); }
          self.screen.add(im);
        });
      });
      // where it counts
      var ty = top + 10 + rh * 3 + 13;
      if (keys && d.row === 3) g.fillStyle(C.gold, 1).fillTriangle(x0 + 14, ty - 7, x0 + 14, ty + 7, x0 + 23, ty);
      this.label(x0 + (keys ? 30 : 16), ty, rw < 540 ? d.same ? 'It changes in the story too' : 'Your story look stays as it is' : d.same ? 'What you save here also changes in the story' : 'Your look in the story stays as it is', 22, QUIET);
      [['Same as in the story', true], ['Only for the 5v5', false]].forEach(function (q, i) {
        var on = d.same === q[1], b = cell(3, i, 2, on, function () { self.setLook(3, i); }, { same: q[1] });
        self.label(b.x + b.w / 2, b.y + b.h / 2, rw < 540 && !i ? 'Same as story' : q[0], 22, on ? BRIGHT : TXT, { ox: 0.5 });
      });
      var by = Bt - foot, bw = Math.min(200, wide * 0.24);
      this.button(g, L, by, bw, foot, 'Cancel', function () { self.closeLook(false); }, { size: 24 });
      this.button(g, L + bw + 12, by, wide - bw - 12, foot, 'Save look', function () { self.closeLook(true); LC.Audio.sfx('chime'); }, { main: 1, size: 30, start: 1 });
      this.panelKeys = function (c) {
        var by = /^(ArrowRight|KeyD)$/.test(c) ? 1 : /^(ArrowLeft|KeyA)$/.test(c) ? -1 : 0, down = /^(ArrowDown|KeyS)$/.test(c) ? 1 : /^(ArrowUp|KeyW)$/.test(c) ? -1 : 0;
        if (down) { LC.Audio.sfx('click'); d.row = (d.row + down + 4) % 4; self.drawLook(); return true; }
        if (by) { LC.Audio.sfx('click'); self.setLook(d.row, d.row === 3 ? d.same ? 1 : 0 : (now[d.row] + by + 4) % 4); return true; }
        if (/^(Enter|NumpadEnter|Space)$/.test(c)) { self.closeLook(true); LC.Audio.sfx('chime'); return true; }
        if (c === 'Escape') { LC.Audio.sfx('click'); self.closeLook(false); return true; }
        return true;
      };
      this.drawFocus();
    },

    // ------------------------------------------------------------------ the aura: the button beside your hero, and the page
    auraButton: function (g, x, y, w) {
      var self = this, S = R.styles[this.store.aura], kind = LC.MobaRise.cat({ kind: this.kind, mix: this.mix }), G = R.gifts[kind], h = this.mix ? 46 : 50;
      g.fillStyle(C.row, 1).fillRoundedRect(x, y, w, h, 12); g.lineStyle(2, G.color, 1).strokeRoundedRect(x + 1, y + 1, w - 2, h - 2, 12);
      this.pic(x + 28, y + h / 2, 'ic_aura_' + kind + '_' + this.store.aura, 1.6);
      if (w < 215) this.label(x + 54, y + h / 2, 'Aura', 22, TXT); else { this.label(x + 54, y + 14 * h / 50, 'Aura', 22, QUIET); this.label(x + 54, y + 36 * h / 50, S.name, 22, TXT); }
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
      var self = this, w = this.W, h = this.H, s = this.safe, L = 20 + s.l, R1 = w - 20 - s.r, T = 14 + s.t, Bt = h - 16 - s.b, wide = R1 - L, who = { kind: this.mix ? LC.MobaOwn.kind(this.mix) : this.kind, mix: this.mix }, kind = LC.MobaRise.cat(who), G = R.gifts[kind], calm = this.world.calm, views = [], had = 0;
      function done() { self.closeAuras(); }
      this.clearScreen(); this.panel = this.drawAuras; LC.MobaArt.wira.ensure(this, who.kind);
      var g = LC.MobaArt.quick(this.add.graphics()); this.screen.add(g);
      g.fillStyle(0x0f0b16, 0.66).fillRect(0, 0, w, h);
      this.button(g, L, T, 54, 48, '<', done, { size: 30, back: 1 });
      this.label(L + 72, T + 25, 'Choose your aura', 32, GOLD, { stroke: 4 });
      var c = this.label(R1, T + 25, 'Colour: ' + G.name, 22, G.css, { ox: 1, stroke: 3 }); g.fillStyle(C.dark, 1).fillCircle(c.x - c.width - 18, T + 25, 11).fillStyle(G.color, 1).fillCircle(c.x - c.width - 18, T + 25, 9);
      this.label(L + 2, T + 72, w < 1000 ? 'Win a small game in the match to get it' : 'Win a small game after a knockout to get it. Each win makes it bigger, the fourth is the rainbow.', 22, TXT, { stroke: 3 });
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
      var by = Bt - foot, dots = LC.MobaArt.quick(this.add.graphics()), say = this.label(L + 118, by + foot / 2, '', 24, TXT, { stroke: 3 }); this.screen.add(dots);
      this.button(g, Math.max(L + 350, R1 - 420), by, Math.min(420, wide - 350), foot, 'Done', done, { main: 1, size: 30, start: 1 });
      this.screenTick = function (time) {
        if (!live.active) return;
        var age = Math.max(0, time - self.aurasAt), n = calm ? R.most : 1 + Math.floor(age / GROW) % R.most, bow = LC.MobaRise.rainbow(n), since = calm ? 9 : (age % GROW) / 1000, i;
        live.clear(); views.forEach(function (v) { self.auraShow(v.P, v.h, live, v.x, v.floor, 2, n, LC.MobaRise.shade(kind, n), time, since); });
        if (had !== n) { had = n; dots.clear(); for (i = 0; i < R.most; i++) { dots.fillStyle(C.dark, 1).fillCircle(L + 16 + i * 26, by + foot / 2, 12); dots.fillStyle(0x4a3c4a, 1).fillCircle(L + 16 + i * 26, by + foot / 2, 9.5); if (i < n) LC.MobaRise.dot(dots, kind, i + 1, L + 16 + i * 26, by + foot / 2, 9.5, 1); } self.put(say, bow ? 'After ' + n + ' wins: Rainbow!' : 'After ' + n + (n > 1 ? ' wins' : ' win'), 0, bow ? R.rainbow.css : TXT); }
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
