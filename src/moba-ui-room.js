/* Lima Pendekar with friends, on screen: the room with its code and the two teams, what the connection has to say, and a
 * match that ended without a result. Added to the scene in moba-ui.js; the room itself is in moba-net.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData;
  var C = { panel: 0x211a2c, row: 0x2d2339, pick: 0x55394b, edge: 0xa47a62, inner: 0x6b4c5a, gold: 0xffd694 };
  var TXT = '#fbecc8', QUIET = '#c9b48e', GOLD = '#ffd694', JOB = { top: 'Top', mid: 'Middle', bottom: 'Bottom', bottom2: 'Bottom', roam: 'Roam' }, LEVEL = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };

  Object.assign(LC.MobaUIScene.prototype, {
    // once, when the scene opens with a room
    enterRoom: function (room) {
      var self = this;
      this.room = room; this.noticeS = ''; this.roomGone = false; this.roomSay = '';
      this.noticeG = LC.MobaArt.quick(this.add.graphics()).setDepth(90); this.noticeT = this.text(0, 0, '', 26, TXT, { ox: 0.5, depth: 91 }).setVisible(false);
      room.ui = {
        changed: function () { self.roomChanged(); },
        start: function (info) { self.startOnline(info); },
        notice: function (s) { self.setNotice(s); },
        say: function (s) { if (self.world.mode === 'play' && !self.panel) self.announce(s, null, 2); else { self.roomSay = s; self.roomSayT = self.time.now + 4000; if (self.panel === self.drawRoom) self.drawRoom(); } },
        over: function (why) { self.showOver(why); },
        clips: function () { if (self.panel === self.drawMvp || self.panel === self.drawResult) self.panel(); }   // the replay has come: its button
      };
      if (room.ended) { this.layout(); this.showOver(room.ended); } else if (room.running) this.startOnline(room.running); else this.showRoom();
      this.events.once('shutdown', function () { room.ui = null; room.close(room.hosting ? 'The host left the match. It does not count.' : ''); });
    },
    showRoom: function () {
      this.letGo(); this.dead = null; this.says = []; this.lock = 0; this.boardPin = this.boardHeld = false; this.focus = -1;
      this.panel = this.drawRoom; this.layout();
    },
    roomChanged: function () {
      var r = this.room, W = this.world;
      if (W.leaving) return;
      if (r.phase === 'open' && W.mode !== 'pick') {   // the host opened the room again
        if (W.replay && !r.hosting) { this.setNotice(''); this.drawReel(); return; }   // whoever is still watching may see the end of it, and comes after that: reelDone
        this.backToRoom(); return;
      }
      if (this.panel === this.drawRoom) this.drawRoom();
      else if ((this.panel === this.drawPick || this.panel === this.drawLead) && W.mode === 'pick') this.panel();
    },
    backToRoom: function () { this.world.toPick(); this.setNotice(''); this.showRoom(); },
    setNotice: function (s) {   // over everything, for as long as it is true
      this.noticeS = s; this.placeNotice();
    },
    placeNotice: function () {
      if (!this.noticeG) return;
      var g = this.noticeG.clear(), t = this.noticeT, on = !!this.noticeS;
      t.setVisible(on);
      if (!on) return;
      this.put(t, this.noticeS);
      var w = Math.ceil((t.width + 60) / 20) * 20, x = Math.round(this.W / 2 - w / 2), y = Math.round(this.H * 0.36);
      this.frame(g, { x: x, y: y, w: w, h: 60 }, C.panel, C.gold); t.setPosition(this.W / 2, y + 30);
    },
    startOnline: function (info) {
      var self = this, room = this.room;
      if (LC.FriendsUI && LC.FriendsUI.isOpen) LC.FriendsUI.close();
      this.raise('Room ' + room.code, info.heroes, 300, function () {
        if (room.hosting ? room.phase !== 'play' : room.running !== info) { if (!self.panel) self.showRoom(); return; }   // it was over before it began: the host has gone, or opened the room again
        self.prepare(); if (!info.resume && !(info.lead >= 0)) LC.MobaBadges.begin();
        self.world.startMatch(info.heroes, info.seed, info.level, { me: info.you, mirror: info.mirror }, info.leaders, info.lead);
        self.layout();
      });
    },

    // ------------------------------------------------------------------ the room
    drawRoom: function () {
      var self = this, r = this.room, w = this.W, h = this.H, s = this.safe, L = 20 + s.l, R = w - 20 - s.r, T = 14 + s.t, Bt = h - 16 - s.b, wide = R - L, focus = this.focus === this.zones.length - 1 ? -1 : this.focus, host = r.host(), mine = r.mine();   // START keeps the focus however many people come
      this.clearScreen(); this.focus = focus;
      var g = LC.MobaArt.quick(this.add.graphics()); this.screen.add(g);
      g.fillStyle(0x0f0b16, 0.5).fillRect(0, 0, w, h);
      this.button(g, L, T, 54, 54, '<', function () { self.world.leave(); }, { size: 30, back: 1 });
      this.label(L + 72, T + 28, 'Room', 32, GOLD, { stroke: 4 });
      g.fillStyle(C.pick, 0.96).fillRoundedRect(L + 168, T, 210, 54, 12); g.lineStyle(2, C.gold, 1).strokeRoundedRect(L + 169, T + 1, 208, 52, 12);
      this.label(L + 273, T + 28, r.code.split('').join(' '), 34, '#fff2d2', { ox: 0.5 });
      if (LC.FriendsUI && r.phase === 'open' && r.people.length < LC.MobaNet.MAX) this.button(g, L + 390, T, 120, 54, 'Invite', function () { LC.FriendsUI.open(); }, { size: 22 });
      if (r.hosting) this.button(g, R - 170, T, 170, 54, LEVEL[r.level] + ' bots', function () { r.setLevel({ easy: 'normal', normal: 'hard', hard: 'easy' }[r.level]); self.store.bots = r.level; LC.MobaStore.save(self.store); }, { size: 22 });
      else this.label(R, T + 28, LEVEL[r.level] + ' bots', 22, QUIET, { ox: 1, stroke: 3 });
      // one line of help under the title: the most useful thing just now
      var phones = r.people.filter(function (p) { return p.phone; }).length, tip = 'Friends open Gelanggang Rimba, choose Lima Pendekar, and type this code', loud = false;
      if (this.roomSay && this.time.now < this.roomSayT) { tip = this.roomSay; loud = true; }
      else if (r.hosting && mine && mine.phone && phones < r.people.length) { tip = 'Playing with someone on a computer? Let them host.'; loud = true; }
      else if (r.people.length > 5) { tip = 'Use Wi-Fi for the smoothest match.'; loud = true; }
      else if (!r.hosting) tip = r.phase === 'play' ? 'The match is on' : 'Waiting for ' + (host ? host.name : 'the host') + ' to start';
      var ty = T + 78;
      this.label(L + 2, ty, tip, 22, loud ? '#ffd166' : TXT, { stroke: 3 });
      LC.MobaArt.wira.keep(this, 'room', r.people.filter(function (p) { return p.mix && !p.lead; }).map(function (p) { return p.hero; }));
      // the two teams
      var top = ty + 20, foot = 66, gap = 14, cw = (wide - gap) / 2, ch = Bt - foot - 10 - top, rh = Math.min(74, (ch - 46) / 6), open = r.phase === 'open';
      [0, 1].forEach(function (team) {
        var x = L + team * (cw + gap), people = r.heroes(team), chief = r.chief(team), boss = team ? 'panglima' : 'nakhoda', ours = !!mine && mine.team === team;
        self.frame(g, { x: x, y: top, w: cw, h: 46 + rh * 6 }, C.panel, team === (mine ? mine.team : 0) ? C.gold : C.edge);
        self.mark(g, team, x + 26, top + 22, 10); self.label(x + 46, top + 22, D.teams[team].name, 24, D.teams[team].css);
        for (var i = 0; i < 6; i++) (function (p, i) {   // five heroes, and the Commander
          var y = top + 42 + i * rh, bh = rh - 6, lead = i === 5, face = Math.min(1.75, (bh - 4) / 28);
          g.fillStyle(p ? p.id === r.me ? C.pick : C.row : C.row, p ? 1 : 0.45).fillRoundedRect(x + 10, y, cw - 20, bh, 10);
          if (p && p.id === r.me) g.lineStyle(2, C.gold, 1).strokeRoundedRect(x + 11, y + 1, cw - 22, bh - 2, 10);
          if (!p && lead) {   // free: whoever wants it takes it here
            var may = ours && open && !mine.lead;
            self.pic(x + 40, y + bh / 2, boss + '_face', face).setAlpha(may ? 1 : 0.6); self.label(x + 66, y + bh / 2, may ? 'Commander' : 'Commander, a bot', 22, may ? TXT : '#8a7a72');
            if (may) { g.lineStyle(2, C.edge, 1).strokeRoundedRect(x + 11, y + 1, cw - 22, bh - 2, 10); self.label(x + cw - 24, y + bh / 2, 'Take it', 22, GOLD, { ox: 1 }); self.zone(x + 10, y, cw - 20, bh, function () { self.store.role = 'lead'; LC.MobaStore.save(self.store); r.pick(Object.assign({}, mine, { lead: true })); }, { take: 1 }); }
            return;
          }
          if (!p) { self.label(x + 66, y + bh / 2, 'Bot', 22, '#8a7a72'); return; }
          self.pic(x + 40, y + bh / 2, lead ? boss + '_face' : p.hero + '_face', face);
          var nm = self.label(x + 66, y + bh * 0.29, p.name + (p.id === r.me ? ', you' : ''), 24, p.id === r.me ? '#fff2d2' : TXT), end = x + cw - 24, move = r.hosting && r.mode === 'split';
          var what = self.label(x + 66, y + bh * 0.73, lead ? 'Commander' : (p.mix ? D.own.short : D.heroes[p.hero].short) + ', ' + JOB[p.job], 22, QUIET);
          if (p.mix && !lead) ['w_' + p.mix.weapon].concat(LC.MobaOwn.spec(p.mix).skills.map(function (sk) { return sk.id; })).forEach(function (id, n) { self.pic(what.x + what.width + 22 + n * 26, y + bh * 0.71, 'ic_' + id, 1); });   // the weapon and the skills of their own hero
          end -= self.label(end, y + bh * 0.29, p.ready ? p.id === 1 ? 'Host' : p.phone ? 'Phone' : 'Computer' : 'Joining', 22, p.ready ? QUIET : '#ffd166', { ox: 1 }).width;
          self.badgeLine(nm.x + nm.width + 10, y + bh * 0.29 + 2, p.mvp, end - nm.x - nm.width - 20);   // the MVP medal: moba-ui-badges.js. Tap somebody to see their profile
          var part = move ? Math.round((cw - 20) * 0.68) : cw - 20;
          self.zone(x + 10, y, part, bh, function () { self.openBadges(p.id === r.me ? null : { name: p.name, card: p.mvp }); }, { who: p.id });
          if (move) { self.label(x + cw - 24, y + bh * 0.73, team ? '< Move' : 'Move >', 22, GOLD, { ox: 1 }); self.zone(x + 10 + part, y, cw - 20 - part, bh, function () { if (!r.move(p.id)) LC.MobaSound.play('no'); }, { move: p.id }); }
        })(i < 5 ? people[i] : chief, i);
      });
      // along the bottom
      var by = Bt - foot, bw = Math.min(250, wide * 0.26);
      this.button(g, L, by, bw, foot, mine && mine.lead ? 'Change place' : 'Change hero', function () { self.focus = -1; self.fromRoom(); }, { size: 24 });
      if (r.hosting) {
        var two = r.mode === 'split', only = r.people.length > 6, tw = Math.min(260, wide * 0.27), wait = r.waitingFor().length;
        [['Together', 'together'], ['Two teams', 'split']].forEach(function (m, i) { self.button(g, L + bw + 10 + i * (tw / 2 + 32), by, tw / 2 + 26, foot, m[0], function () { if (only) LC.MobaSound.play('no'); else r.setMode(m[1]); }, { size: 22, on: (two ? 1 : 0) === i }); });
        var sx = L + bw + 20 + tw + 58;
        this.button(g, sx, by, R - sx, foot, wait ? 'Joining' : R - sx > 330 ? 'START MATCH' : 'START', function () { if (!r.start()) LC.MobaSound.play('no'); }, { main: wait ? 0 : 1, size: 30, start: 1 });
        if (this.focus < 0) this.focus = this.zones.length - 1;
      } else {
        g.fillStyle(C.panel, 0.9).fillRoundedRect(L + bw + 10, by, wide - bw - 10, foot, 12);
        this.label(L + bw + 10 + (wide - bw - 10) / 2, by + foot / 2, r.phase === 'play' ? 'The match is on' : (host ? host.name : 'The host') + ' starts the match', 24, QUIET, { ox: 0.5 });
      }
      this.panelKeys = function (c) { if (c === 'Escape') { self.world.leave(); return true; } return false; };
      this.screenTick = function (time) { if (self.roomSay && time > self.roomSayT) { self.roomSay = ''; self.drawRoom(); } };
      this.drawFocus(); this.placeNotice();
    },
    fromRoom: function () { var my = this.room.mine(); if (my) { this.mix = my.mix; if (!my.mix) this.kind = my.hero; this.job = my.job; this.spell = my.spell; } this.previewAt = this.time.now; this.panel = my && my.lead ? this.drawLead : this.drawPick; this.panel(); },
    toRoom: function (keep) {
      var lead = this.panel === this.drawLead;
      if (keep) { this.store.hero = this.kind; this.store.job = this.job; this.store.spell = this.spell; this.store.role = lead ? 'lead' : this.mix ? 'own' : 'hero'; LC.MobaStore.save(this.store); this.room.pick({ hero: this.kind, mix: this.mix, aura: this.store.aura, job: this.job, spell: this.spell, lead: lead }); }
      this.focus = -1; this.panel = this.drawRoom; this.drawRoom();
    },

    // ------------------------------------------------------------------ it ended, but nobody won
    showOver: function (why) {
      var W = this.world, self = this, m = W.replay ? W.replay.real.m : W.m;
      if (W.leaving) return;
      LC.MobaBadges.drop();
      if (m && m.phase === 'done' && W.mode === 'done') { this.setNotice(''); this.roomGone = true; if (this.panel === this.drawResult) this.drawResult(); return; }   // the result stays on screen
      this.letGo(); this.closeShop(); this.hideHint(); this.dead = null; this.says = []; this.closeRun(); this.hideSay(); this.setNotice('');
      if (W.mode === 'play') { W.mode = 'done'; W.grey(false); LC.Audio.setBattle(false); }
      this.overWhy = why; this.focus = 0; this.panel = this.drawOver; this.drawOver();
      this.panelKeys = function (c) { if (c === 'Escape') { self.world.leave(); return true; } return false; };
    },
    drawOver: function () {
      var self = this, w = Math.min(680, this.W - 40), h = 270, x = Math.round(this.W / 2 - w / 2), y = Math.round(this.H / 2 - h / 2), focus = this.focus, again = this.room && this.room.hosting;
      this.clearScreen(); this.focus = focus;
      var g = LC.MobaArt.quick(this.add.graphics()); this.screen.add(g);
      g.fillStyle(0x0f0b16, 0.6).fillRect(0, 0, this.W, this.H); this.frame(g, { x: x, y: y, w: w, h: h });
      this.label(this.W / 2, y + 44, this.world.m ? 'The match has ended' : 'The room has closed', 34, GOLD, { ox: 0.5 });
      this.label(this.W / 2, y + 84, this.overWhy, 24, TXT, { ox: 0.5, oy: 0, wrap: w - 60, align: 'center' });
      if (again) { this.button(g, x + 30, y + h - 84, w / 2 - 40, 60, 'Back to the room', function () { self.room.again(); }, { main: 1 }); this.button(g, x + w / 2 + 10, y + h - 84, w / 2 - 40, 60, 'Leave', function () { self.world.leave(); }); }
      else this.button(g, this.W / 2 - 140, y + h - 84, 280, 60, 'Leave', function () { self.world.leave(); }, { main: 1 });
      this.drawFocus();
    }
  });
})(window.LC);
