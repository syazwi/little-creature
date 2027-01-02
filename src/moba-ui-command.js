/* Lima Pendekar: the Commander's screen, added to the scene in moba-ui.js. Choosing the place, the bekal box, the ring of
 * towers round a building place, the orders (repair, strike, send help, throw food, and Serbu at night), looking around with a finger, the mouse or
 * the keys, and the alarm that shows the way to trouble. What may be done and what it costs comes from moba-command.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, M = LC.MobaMap, S = LC.Moba, C = LC.MobaCommand, Q = D.command;
  var P = { panel: 0x211a2c, row: 0x2d2339, pick: 0x55394b, edge: 0xa47a62, inner: 0x6b4c5a, gold: 0xffd694, green: 0x8fe388, red: 0xe76f51 };
  var TXT = '#fbecc8', QUIET = '#c9b48e', GOLD = '#ffd694', COIN = '#ffd166', RED = '#ff9a82', LANES = ['Top', 'Middle', 'Bottom'], TIER = { outer: 'Outer tower', inner: 'Inner tower', core: 'Tiang Seri' };
  var ORDERS = [{ id: 'fix', key: 'skill1', icon: 'ic_fix', name: 'Repair' }, { id: 'strike', key: 'skill2', icon: 'ic_strike', name: 'Strike' }, { id: 'send', key: 'ult', icon: 'ic_send', name: 'Send help' },
    { id: 'crew', key: 'spell', icon: 'ic_kampung', name: 'Orang kampung' },    // there only while the armour of your Tiang Seri is down
    { id: 'call', key: 'recall', icon: 'ic_titian', name: 'Call home' },        // once a match, in a corner of its own: moba-ui-bridge.js
    { id: 'feed', key: 'swap1', icon: 'ic_feed', name: 'Food' },                // Ketupat, from the crowd
    { id: 'rush', key: 'swap2', icon: 'ic_rush0', name: 'Serbu' }];             // the spirits of the night, so only then
  var ROUND = [[-84, -62], [84, -62], [-84, 60], [84, 60], [0, 128]], PILL = 128;   // the choices round a place, the fifth under them, and how wide their names are
  var WHO = [{ kind: 'nakhoda', name: 'Nakhoda Idris', of: 'Commander of the River, on the left', text: 'The storm captain of Storm Reef. Bedil Kapal: the ship\'s guns fire. Whoever is under 25% health is out at once.', world: 0 },
    { kind: 'panglima', name: 'Panglima Jelutong', of: 'Commander of the Rimba, on the right', text: 'As steady as the great forest tree of that name. Hujan Durian: it rains durians. Whoever is under 25% health is out at once.', world: 1 }];
  function within(b, x, y) { return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; }
  function towers(n) { return n + (n === 1 ? ' tower' : ' towers'); }
  function pct(n) { return Math.round(n * 1000) / 10 + '%'; }
  function secs(n) { return Math.max(1, Math.ceil(n)) + ' s'; }

  // the help of a Commander's first match
  LC.MobaHints.push(
    { id: 'ketupat', touch: 'Food from the crowd! Walk over it and you heal', keys: 'Food from the crowd! Walk over it and you heal', last: 7, when: function (m, h) { return m.food.some(function (f) { return f.team === h.team && S.dist(f, h) < 300; }) && C.eats(h, { team: h.team }); } },
    { id: 'steal', touch: 'That food is for the enemy. Walk over it, and nobody there gets it', keys: 'That food is for the enemy. Walk over it, and nobody there gets it', last: 7, when: function (m, h) { return h.hp > 0 && m.food.some(function (f) { return f.team !== h.team && S.dist(f, h) < 170; }); } },
    { id: 'ccrew', chief: 1, touch: 'Your armour is down. Tap Orang kampung: they put it up again', keys: 'Your armour is down. Press {spell}: the orang kampung put it up again', when: function (m, h) { return !C.refuse(m, m.leaders[h.team], { do: 'crew' }); } },
    { id: 'ccall', chief: 1, touch: 'Your Tiang Seri is hit! Tap Call home twice: once a match, every hero can come', keys: 'Your Tiang Seri is hit! Press {recall} twice: once a match, every hero can come', when: function (m, h) { var c = C.heart(m, h.team); return !C.refuse(m, m.leaders[h.team], { do: 'call' }) && S.life(c) < (c.max + c.armourMax) * 0.6; } },
    { id: 'cfinish', chief: 1, touch: 'An enemy hero is under 25% health! A strike knocks them out at once and pays 60 bekal', keys: 'An enemy hero is under 25% health! A strike knocks them out at once and pays 60 bekal', last: 8, when: function (m, h) { return m.leaders[h.team].strikeCd <= 0 && m.heroes.some(function (q) { return q.team !== h.team && q.hp > 0 && q.seen && q.hp <= q.max * Q.strike.finish; }); } },
    { id: 'cfeed', chief: 1, touch: 'Friends are hurt. Tap Food, then a spot near them: the crowd throws it. An enemy can steal it!', keys: 'Friends are hurt. Press {swap1}, then click near them: the crowd throws food. An enemy can steal it!', last: 9, when: function (m, h) { var L = m.leaders[h.team]; return m.t > 45 && L.feedCd <= 0 && L.bekal >= Q.feed.cost && m.heroes.some(function (q) { return q.team === h.team && q.hp > 0 && q.hp < q.max * 0.55 && !C.healing(m, q); }); } },
    { id: 'crush', chief: 1, touch: 'Night! Tap Serbu: your spirits rush at the enemy heroes near them', keys: 'Night! Press {swap2}: your spirits rush at the enemy heroes near them', last: 9, when: function (m, h) { return !C.refuse(m, m.leaders[h.team], { do: 'rush' }); } },
    { id: 'cbuild', chief: 1, touch: 'Tap a gold ring by a lane to build a tower there', keys: 'Click a gold ring by a lane to build a tower there', when: function () { return true; } },
    { id: 'clook', chief: 1, touch: 'Drag to look around, pinch to see more, or tap the map', keys: 'Drag or use {up}{left}{down}{right} to look around. The wheel shows more', last: 9, when: function (m) { return m.t > 20; } },
    { id: 'cstrike', chief: 1, touch: 'Your strike is ready. Tap Strike, then the ground. Tap Cancel to stop aiming', keys: 'Your strike is ready. Press {skill2}, then click the ground. Esc cancels', when: function (m, h) { return m.t > 40 && m.leaders[h.team].strikeCd <= 0; } },
    { id: 'cearn', chief: 1, touch: 'Laskar who fall on your side pay bekal. Those your towers and strikes stop pay more', keys: 'Laskar who fall on your side pay bekal. Those your towers and strikes stop pay more', last: 9, when: function (m, h) { return m.leaders[h.team].stopped > 4; } },
    { id: 'craise', chief: 1, touch: 'Tap a tower you built to make it better', keys: 'Click a tower you built to make it better', when: function (m, h) { return m.leaders[h.team].bekal > 130 && m.posts.some(function (p) { return p.team === h.team && p.hp > 0 && p.level === 1; }) && m.t > 60; } },
    { id: 'cwell', chief: 1, touch: 'Your heroes are hurt. A Pancur near the fight heals them', keys: 'Your heroes are hurt. A Pancur near the fight heals them', last: 8, when: function (m, h) { return m.t > 90 && m.leaders[h.team].bekal >= Q.kinds.pancur.cost && m.heroes.filter(function (q) { return q.team === h.team && q.hp > 0 && q.hp < q.max * 0.6; }).length > 1 && m.posts.filter(function (p) { return p.team === h.team && p.kind === 'pancur' && p.hp > 0; }).length < 2; } },
    { id: 'cfix', chief: 1, touch: 'A tower is hurt. Tap Repair, then the tower: two villagers run there', keys: 'A tower is hurt. Press {skill1}, then click the tower: two villagers run there', when: function (m, h) { return !m.dusk && m.leaders[h.team].bekal >= Q.repair.cost && m.towers.some(function (t) { return t.team === h.team && t.hp > 0 && t.hp < t.max * 0.7; }); } },
    { id: 'csend', chief: 1, touch: 'Your heroes are winning a lane? Tap Send help', keys: 'Your heroes are winning a lane? Press {ult} to send help', last: 9, when: function (m, h) { return m.t > 150 && m.leaders[h.team].bekal >= 110; } });

  Object.assign(LC.MobaUIScene.prototype, {
    chief: function () { return this.world.chief; },
    buildChief: function () {   // once, with the rest of the match screen
      var self = this;
      this.cMode = ''; this.cHover = ''; this.cOpts = []; this.cQueue = []; this.cFingers = new Map(); this.cPress = null; this.cAlarm = null; this.cNote = null; this.cShake = {}; this.cHead = null;
      this.cBtns = ORDERS.map(function (d) {
        return { d: d, id: d.id, x: 0, y: 0, r: 30, was: 0, glow: 0, icon: self.add.image(0, 0, 'moba', d.id === 'strike' ? 'ic_strike0' : d.icon).setDepth(32), label: self.text(0, 0, '', 24, '#ffffff', { ox: 0.5, stroke: 4, depth: 35 }),
          name: self.text(0, 0, d.name, 22, TXT, { ox: 0.5, stroke: 4, depth: 35 }), badge: self.text(0, 0, '', 22, GOLD, { ox: 0.5, stroke: 5, depth: 36 }) };
      });
      this.cIcons = []; this.cTexts = [];
      for (var i = 0; i < 6; i++) { this.cIcons.push(this.add.image(0, 0, 'moba', 'ic_send').setDepth(47).setVisible(false)); this.cTexts.push([this.text(0, 0, '', 24, TXT, { ox: 0.5, depth: 47 }).setVisible(false), this.text(0, 0, '', 22, COIN, { ox: 0.5, depth: 47 }).setVisible(false)]); }
      this.cHeads = [this.text(0, 0, '', 24, GOLD, { ox: 0.5, depth: 47 }).setVisible(false), this.text(0, 0, '', 22, QUIET, { ox: 0.5, depth: 47 }).setVisible(false)];
      this.cNums = [1, 2, 3, 4, 5].map(function (n) { return self.text(0, 0, String(n), 22, GOLD, { ox: 0.5, stroke: 5, depth: 47.5 }).setVisible(false); });
      this.cLanes = LANES.map(function (n) { return self.text(0, 0, n, 22, QUIET, { ox: 0.5, depth: 47 }).setVisible(false); });
      this.cBag = this.add.image(0, 0, 'moba', 'ic_bekal').setDepth(25).setScale(2); this.cBekal = this.text(0, 0, '', 30, COIN); this.cGain = this.text(0, 0, '', 22, QUIET);
      this.cSay = this.text(0, 0, '', 22, RED, { ox: 0.5, stroke: 5, depth: 49 }).setVisible(false);
      this.cKo = this.text(0, 0, 'Knockout!', 26, RED, { ox: 0.5, stroke: 5, depth: 36 }).setVisible(false); this.cDoom = null; this.cPop = null;   // over the circle that would finish somebody; and what has just been earned
      this.cWarn = this.text(0, 0, '', 22, GOLD, { ox: 0.5, stroke: 5, depth: 36 }).setVisible(false);   // the key that takes you to the trouble
      this.cG = LC.MobaArt.quick(this.add.graphics()).setDepth(46);
      this.input.on('wheel', function (p, over, dx, dy) { if (self.chief() && self.playing() && dy) { self.world.lensTo(self.world.lens * (dy > 0 ? 0.87 : 1.15), p.x, p.y); self.did('clook'); } });
      this.hideChief();
    },
    resetChief: function () { this.cMode = ''; this.cHover = ''; this.cOpts = []; this.cQueue = []; this.cFingers.clear(); this.cPress = null; this.cAlarm = null; this.cNote = null; this.cDoom = this.cPop = null; this.world.picked = null; this.cBtns.forEach(function (b) { b.was = b.glow = 0; }); this.resetBridge(); },
    hideChief: function () {
      this.cBtns.forEach(function (b) { b.icon.setVisible(false); b.label.setVisible(false); b.name.setVisible(false); b.badge.setVisible(false); });
      this.hideOpts(); [this.cBag, this.cBekal, this.cGain, this.cSay, this.cWarn, this.cKo].forEach(function (o) { o.setVisible(false); }); this.cG.clear(); if (this.callG) this.hideCall();
    },
    hideOpts: function () { this.cIcons.concat(this.cHeads, this.cLanes, this.cNums).forEach(function (o) { o.setVisible(false); }); this.cTexts.forEach(function (t) { t[0].setVisible(false); t[1].setVisible(false); }); },
    placeChief: function () {
      var w = this.W, h = this.H, s = this.safe, touch = this.device === 'touch', left = this.left, q = this.box.quick;
      this.cBtns.forEach(function (b, i) {
        b.r = touch ? 43 : 30;
        var n = b.id === 'crew' ? touch ? -1.25 : -1.4 : b.id === 'feed' ? touch ? 1 : 3 : b.id === 'rush' ? touch ? 2 : 4 : i;   // the orang kampung stand in front of the others
        if (b.id === 'call') { b.x = Math.round(touch ? left ? w - 78 - s.r : 78 + s.l : w / 2 + 3.4 * 124); b.y = Math.round(h - (touch ? 92 : 68) - s.b); }
        else { b.x = Math.round(touch ? left ? 72 + s.l + (2 - n) * 122 : w - 72 - s.r - (2 - n) * 122 : w / 2 + (n - 2) * 124); b.y = Math.round(h - (touch ? b.id === 'feed' || b.id === 'rush' ? 220 : 92 : 68) - s.b); }   // on a phone the two that belong to a moment are above the others
        b.icon.setPosition(b.x, b.y).setScale(touch ? 2.5 : 2); b.label.setPosition(b.x, b.y); b.name.setPosition(b.x, b.y + b.r + 14); b.badge.setPosition(b.x, b.y - b.r - 1);
      });
      this.cBag.setPosition(q.x + 36, q.y + q.h / 2); this.cBekal.setPosition(q.x + 68, q.y + 24); this.cGain.setPosition(q.x + 68, q.y + 53);
    },

    // ------------------------------------------------------------------ orders go out one for each step
    takeOrder: function () {
      var asked = this.asked; this.asked = {};
      if (asked.ping) return { do: 'ping', kind: asked.ping.kind, x: asked.ping.x, y: asked.ping.y };
      return this.cQueue.shift() || null;
    },
    order: function (o, x, y) {   // true when it was sent. When it may not be done, it says why
      var L = this.chief(), m = this.world.m, why = C.refuse(m, L, o);
      if (!why && this.cQueue.length < 3) { this.cQueue.push(o); return true; }
      LC.MobaSound.play('no');
      var p = o.place !== undefined ? C.post(m, L.team, o.place) : null, e = o.id ? C.mine(m, L.team, o.id) : null;
      this.note(why === 'bekal' ? 'Need ' + Math.ceil(C.cost(m, L, o) - L.bekal) + ' more bekal' : why === 'dusk' ? 'No repairs after last dusk' : why === 'late' ? 'Nobody comes on the last night' : why === 'day' ? 'Only at night' : why === 'far' ? 'No enemy hero is near your spirits' : o.do === 'feed' ? 'Ready in ' + secs(L.feedCd) : o.do === 'rush' ? 'Ready in ' + secs(L.rushCd) : o.do === 'crew' ? why === 'wait' ? 'They are already on it' : 'The armour still stands' : why !== 'wait' ? 'Not here' : o.do === 'strike' ? 'Ready in ' + secs(L.strikeCd) : o.do === 'build' ? 'Clear in ' + secs(p.free - m.t) : o.do === 'repair' ? 'Again in ' + secs(e.fixT - m.t) : 'Already sent', x, y);
      return false;
    },
    note: function (s, x, y) { this.cNote = { s: s, x: x === undefined ? this.W / 2 : x, y: y === undefined ? this.H - 150 : y, t: 1.5 }; },
    cDone: function (e) {   // the order has been carried out
      if (e.do === 'build') { this.did('cbuild'); this.unpick(); } else if (e.do === 'raise') this.did('craise'); else if (e.do === 'sell') this.unpick();
      else if (e.do === 'strike') { this.did('cstrike'); if (this.cMode === 'strike') this.cMode = ''; } else if (e.do === 'repair') { this.did('cfix'); if (this.cMode === 'fix') this.cMode = ''; } else if (e.do === 'send') this.did('csend');
      else if (e.do === 'call') { this.did('ccall'); this.cCall = this.cCall || { at: this.time.now, who: {} }; this.world.goTo(e.x, e.y); }   // look home, where they will land
      else if (e.do === 'feed') { this.did('cfeed'); if (this.cMode === 'feed') this.cMode = ''; } else if (e.do === 'rush') this.did('crush');
      else if (e.do === 'crew') { this.did('ccrew'); if (this.cMode === 'fix') this.cMode = ''; }
      this.optsWas = '';
    },
    earned: function (e) {   // bekal for a laskar or a hero: over the place where they fell, and beside the bag
      var W = this.world, hero = e.what === 'hero', p = this.cPop; this.cPop = { sum: (p ? p.sum : 0) + e.amount, t: 1.1 };
      if (W.sees(e.x, e.y - 10, 0)) this.number('earn' + e.what + (e.own ? 1 : 0) + Math.round(e.y / 160), e.x, e.y - (hero ? 30 : 22), hero ? '+' + e.amount + ' bekal' : e.amount, e.own ? 'gold' : 'coin');
      if (e.own) W.say('last', hero ? 0 : 3, 0, 0, true);
    },
    tellOrder: function (e, L, lane) {   // what the heroes read of it. Never in the way of other news
      if (e.do === 'strike') { if (!this.saying && !this.says.length) this.announce(e.team === this.world.side ? L.kind === 'nakhoda' ? 'Bedil Kapal! The ship\'s guns fire' : 'Hujan Durian! Mind your heads' : 'Enemy strike! Off the marked ground', null, e.team); return; }
      if (e.do === 'call') { if (!this.world.chief || e.team !== this.world.side) this.says.push({ text: e.team === this.world.side ? 'Titian Pelangi! Everyone is called home' : 'The enemy calls its heroes home', faces: null, tone: e.team, call: 1 }); return; }
      if (e.team !== this.world.side || this.saying || this.says.length) return;
      var who = L.bot ? L.kind === 'nakhoda' ? 'Nakhoda' : 'Panglima' : L.name;
      if (e.do === 'crew') { this.announce('The orang kampung are coming!', null, e.team); return; }
      if (e.do === 'feed') { this.announce('Ketupat! Walk over one to heal', null, e.team); return; }
      if (e.do === 'build') this.announce(who + ' built a ' + Q.kinds[e.kind].name + ', ' + lane, null, e.team); else if (e.do === 'send') this.announce('Help joins your next wave, ' + lane, null, e.team);
    },
    // the armour of your Tiang Seri is down: may the orang kampung be asked? And what a tap on a tower means while you repair
    callable: function () { var c = this.world.m.crews[this.chief().team]; return this.bare() && (this.world.m.t < D.times.last || c.act === 'go' || c.act === 'work'); },   // the orang kampung: not after the last night, but those who are on their way finish
    bare: function () { var L = this.chief(), c = L && C.heart(this.world.m, L.team); return !!c && c.hp > 0 && c.armour <= 0; },
    fixOf: function (e) { return e.tier === 'core' && this.bare() && C.refuse(this.world.m, this.chief(), { do: 'crew' }) !== 'wait' ? { do: 'crew' } : { do: 'repair', id: e.id }; },
    alarm: function (x, y) { if (this.chief()) this.cAlarm = { x: x, y: y, t: 9 }; },

    // ------------------------------------------------------------------ choosing something on the field
    pickAt: function (x, y) {
      var W = this.world, m = W.m, best = null, far = this.device === 'touch' ? 50 : 40;
      m.posts.concat(m.towers).forEach(function (e) {
        if (e.team !== W.side || e.type === 'tower' && e.hp <= 0) return;
        var up = e.type === 'tower' ? e.tier === 'core' ? 34 : 22 : e.hp > 0 ? 16 : 0, q = W.toScreen(e.x, e.y - up), d = Math.hypot(q.x - x, (q.y - y) * (up ? 0.75 : 1)) - (e.tier === 'core' ? 24 : 0);
        if (d < far) { far = d; best = e; }
      });
      return best;
    },
    pickThis: function (e) { this.world.picked = e; this.cHover = ''; this.cMode = ''; this.optsWas = ''; LC.Audio.sfx('click'); },
    unpick: function () { this.world.picked = null; this.cHover = ''; this.cOpts = []; this.optsWas = ''; },
    tapField: function (x, y) {
      var W = this.world, at = W.toWorld(x, y), e;
      if (this.aims()) {
        if (this.order({ do: this.cMode, x: at.x, y: at.y }, x, y - 50) && this.cMode === 'strike') this.cMode = '';
        return;
      }
      e = this.pickAt(x, y);
      if (this.cMode === 'fix') { if (e && e.hp > 0) this.order(this.fixOf(e), x, y - 50); else this.setMode(''); return; }
      if (this.cMode) this.cMode = '';
      if (e && e !== W.picked) this.pickThis(e); else if (W.picked) this.unpick();
      else if (W.guardAt(at.x, at.y)) { this.note('Rentaka: it guards those who heal. Nobody can hurt it', x, y - 60); LC.Audio.sfx('click'); }
    },
    aims: function () { return this.cMode === 'strike' || this.cMode === 'feed'; },   // the next tap on the field says where
    // The armed Strike or Food control becomes Cancel. Discard the aiming finger too, so its release
    // cannot place an order after a second finger, Esc or a right-click cancels it.
    cancelAim: function () {
      this.cFingers.clear(); this.cPress = null; this.cPinch = 0;
      this.cMode = ''; this.cDoom = null;
      LC.Audio.tap('arenaBack');
    },
    cancelAt: function (x, y) {
      if (!this.aims()) return false;
      var id = this.cMode, b = this.cBtns.find(function (q) { return q.id === id; });
      return Math.abs(x - b.x) <= b.r + 9 && y >= b.y - b.r - 6 && y <= b.y + b.r + 29;
    },
    setMode: function (id) {
      if (this.aims() && this.cMode === id) { this.cancelAim(); return; }
      if (id === 'rush') { if (!this.playing()) return; var rb = this.cBtns[6]; if (!this.order({ do: 'rush' }, rb.x, rb.y - 62)) this.cShake.rush = this.time.now; else LC.Audio.sfx('click'); return; }
      if (id === 'call') { if (this.playing()) this.pressCall(); return; }
      if (id === 'crew') { if (!this.playing()) return; var cb = this.cBtns[3]; if (!this.order({ do: 'crew' }, cb.on ? cb.x : undefined, cb.y - 62)) this.cShake.crew = this.time.now; else LC.Audio.sfx('click'); return; }
      if (id) this.unpick();
      if (id === 'strike' && this.chief().strikeCd > 0) { this.cShake.strike = this.time.now; this.note('Ready in ' + secs(this.chief().strikeCd), this.cBtns[1].x, this.cBtns[1].y - 62); LC.MobaSound.play('no'); return; }
      if (id === 'feed' && C.refuse(this.world.m, this.chief(), { do: 'feed' })) { this.cShake.feed = this.time.now; this.order({ do: 'feed' }, this.cBtns[5].x, this.cBtns[5].y - 62); return; }
      if (id === 'fix' && this.world.m.dusk && !this.bare()) { this.cShake.fix = this.time.now; this.note('No repairs after last dusk', undefined, this.cBtns[0].y - 62); LC.MobaSound.play('no'); return; }
      this.cMode = this.cMode === id ? '' : id; this.optsWas = ''; LC.Audio.sfx('click');
    },
    strikeAt: function () {   // where the circles are shown: under the finger that is down, or under the mouse
      var f = null; if (this.device === 'touch') { this.cFingers.forEach(function (q) { f = f || q; }); if (!f || this.cFingers.size > 1) return null; } else { f = this.mouse; if (!f.seen || this.onHud(f.x, f.y)) return null; }
      return this.cancelAt(f.x, f.y) ? null : this.world.toWorld(f.x, f.y);
    },
    // the choices for what is picked, or for sending help. Each: where from the middle, picture, name, what it costs
    options: function () {
      var self = this, W = this.world, m = W.m, L = W.chief, e = W.picked, out = [], K = Q.kinds;
      function add(id, icon, name, o, sub, x) { var why = C.refuse(m, L, o); out.push(Object.assign({ id: id, icon: icon, name: name, o: o, sub: sub === undefined ? C.cost(m, L, o) : sub, can: !why, why: why }, x)); }
      if (this.cMode === 'send') {
        Q.sendOrder.forEach(function (kind, r) { LANES.forEach(function (lane, k) { add(kind + k, 'ic_send_' + kind, '', { do: 'send', lane: k, kind: kind }, L.send[k] ? L.send[k] === kind ? 'Sent' : '' : undefined, { cell: [k, r] }); }); });
        this.cHead = ['Send help with the next wave', 'Two spears, or one Laskar Perkasa']; return out;
      }
      if (!e) return out;
      if (e.type === 'post' && e.hp <= 0) {
        Q.kindOrder.forEach(function (k) { add(k, 'ic_post_' + k, K[k].name, { do: 'build', place: e.place, kind: k }); });
        this.cHead = m.t < e.free ? ['Rubble', 'Clear in ' + secs(e.free - m.t)] : self.cHover ? [K[self.cHover].name, K[self.cHover].text] : ['Build here', LANES[e.lane] + ' lane, ' + ['near home', 'between the towers', 'in front'][e.place % 3]];
      } else if (e.type === 'post') {
        if (e.level < Q.tiers.length) add('raise', 'ic_raise', 'Level ' + (e.level + 1), { do: 'raise', place: e.place, level: e.level + 1 });
        add('sell', 'ic_sell', 'Sell', { do: 'sell', place: e.place }, '+' + Math.round(e.paid * D.sellBack * (0.5 + 0.5 * e.hp / e.max)));
        if (e.hp < e.max) add('fix', 'ic_fix', 'Repair', { do: 'repair', id: e.id }, e.fix > 0 ? e.come > 0 ? 'On their way' : 'Hammering' : m.dusk ? 'Too late' : m.t < e.fixT ? secs(e.fixT - m.t) : undefined);
        var now = K[e.kind], more = e.level < 3;
        this.cHead = [now.name + (more ? ', level ' + e.level : ', best level'), now.harm ? 'Harm ' + now.harm[e.level - 1] + (more ? ', then ' + now.harm[e.level] : '') : now.heal ? 'Heals ' + pct(now.heal[e.level - 1]) + ' a second' + (more ? ', then ' + pct(now.heal[e.level]) : '') : 'Towers shoot ' + Math.round(now.beat[e.level - 1] * 100) + '% faster' + (more ? ', then ' + Math.round(now.beat[e.level] * 100) + '%' : '')];
      } else {
        var n = e.betterN;
        if (n < Q.betterCost.length) Q.betterOrder.forEach(function (k) { if (e.better && e.better !== k || e.tier === 'core' && Q.better[k].lane) return; add(k, 'ic_better_' + k, Q.better[k].name + (n ? ' 2' : ''), { do: 'better', id: e.id, kind: k, level: n + 1 }); });
        if (e.tier === 'core' && this.callable()) { var c = m.crews[L.team]; add('crew', 'ic_kampung', 'Armour', { do: 'crew' }, c.act === 'go' ? 'On their way' : c.act === 'work' ? c.shy ? 'Taking cover' : Math.floor(c.done * 100) + '%' : undefined); }
        if (e.hp < e.max) add('fix', 'ic_fix', 'Repair', { do: 'repair', id: e.id }, e.fix > 0 ? e.come > 0 ? 'On their way' : 'Hammering' : m.dusk ? 'Too late' : m.t < e.fixT ? secs(e.fixT - m.t) : undefined);
        var q = Q.better[this.cHover] || Q.better[e.better];
        this.cHead = [TIER[e.tier] + (e.tier === 'core' ? '' : ', ' + LANES[e.lane].toLowerCase()), q ? q.name + ': ' + q.text + (this.cHover ? '' : n > 1 ? ', twice' : '') : (e.armour > 0 ? 'Armour ' + Math.ceil(e.armour) + ', health ' : 'Health ') + Math.ceil(e.hp) + ' of ' + Math.round(e.max)];
      }
      return out;
    },
    // where they are on screen. The ring stays whole on the screen, with a line to what it belongs to
    placeOpts: function () {
      var W = this.world, s = this.safe, opts = this.cOpts, e = W.picked, touch = this.device === 'touch', b;
      if (this.cMode === 'send') {
        b = this.cBox = { w: 392, h: 232 }; var btn = this.cBtns[2]; b.x = Math.round(Math.max(12 + s.l, Math.min(this.W - b.w - 12 - s.r, btn.x - b.w / 2))); b.y = btn.y - btn.r - (touch ? 14 : 30) - b.h;
        opts.forEach(function (o) { o.w = 116; o.h = 66; o.x = b.x + 14 + o.cell[0] * 124; o.y = b.y + 84 + o.cell[1] * 72; o.round = false; }); return;
      }
      this.cBox = null; if (!e) return;
      var q = W.toScreen(e.x, e.y - (e.type === 'tower' ? 26 : e.hp > 0 ? 18 : 0)), side = 84 + 40 + PILL, two = opts.length > 2, deep = opts.length > 4 ? 68 : 0;   // deep: the fifth stands below the others
      var low = q.y < 250 + s.t && !(deep && touch), my = Math.round(Math.max((low ? 174 : 192) + s.t, Math.min(this.H - (touch ? 238 : 214) - deep - s.b, q.y))), near = this.box.record, B = this.box, wide = this.W;   // low: what it says stands under it, not over the score
      function room(top) { var e = [6 + s.l, wide - 6 - s.r]; [B.map, B.quick, B.record].forEach(function (z) { if (z.y + z.h < top) return; if (z.x + z.w / 2 < wide / 2) e[0] = Math.max(e[0], z.x + z.w + 8); else e[1] = Math.min(e[1], z.x - 8); }); return e; }
      var l = room(my - 104)[0], r = room(my - 104)[1]; if (r - l < side * 2) { r = wide - 6 - s.r; my = Math.max(my, near.y + near.h + 98); }   // a narrow screen: under your own numbers
      this.cMid = { x: Math.round(Math.max(l + side, Math.min(r - side, q.x))), y: my, tx: q.x, ty: q.y, low: low, deep: deep, says: room(low ? my + 112 + deep : my - 184) };
      var mid = this.cMid; opts.forEach(function (o, i) { var at = ROUND[i]; o.round = true; o.r = 40; o.x = mid.x + at[0]; o.y = mid.y + (two ? at[1] : 0); o.way = at[0] < 0 ? -1 : 1; });
    },
    optAt: function (x, y) {
      var W = this.world; if (W.picked || this.cMode === 'send') for (var i = 0; i < this.cOpts.length; i++) { var o = this.cOpts[i]; if (o.x === undefined) continue; if (o.round ? Math.hypot(x - o.x, y - o.y) <= o.r + 4 || within({ x: o.way < 0 ? o.x - o.r - PILL : o.x, y: o.y - 28, w: o.r + PILL, h: 56 }, x, y) : within(o, x, y)) return o; }
      return null;
    },
    cBtnAt: function (x, y) { return this.cBtns.find(function (b) { return (b.id !== 'crew' || b.on) && Math.hypot(x - b.x, y - b.y) <= b.r + 5; }) || null; },
    alarmAt: function (x, y) { var a = this.cAlarm; return !!a && a.sx !== undefined && Math.hypot(x - a.sx, y - a.sy) < 38; },
    onHud: function (x, y) { return !!(this.cBtnAt(x, y) || this.optAt(x, y) || this.alarmAt(x, y) || this.buttonAt(x, y) || this.choiceAt(x, y) || this.cBox && within(this.cBox, x, y)); },

    // ------------------------------------------------------------------ fingers and the mouse
    chiefPress: function (p) {
      var x = p.x, y = p.y, b, o;
      if (this.cancelAt(x, y) || this.aims() && (p.button === 2 || p.button === 1)) { this.cancelAim(); return; }
      if (p.button === 2 || p.button === 1) { if (this.cMode || this.world.picked) { this.cMode = ''; this.unpick(); } this.cFingers.set(p.id, { x: x, y: y, x0: x, y0: y, moved: false, pan: true }); return; }
      if (this.cFingers.size) { this.cPress = null; this.cHover = ''; }   // a second finger: look around, nothing is pressed
      else if ((b = this.cBtnAt(x, y))) { this.setMode(b.id); return; }
      else if (this.alarmAt(x, y)) { this.toAlarm(); return; }
      else if ((o = this.optAt(x, y))) { this.cPress = { id: p.id, opt: o.id }; if (o.o.do === 'build' || o.o.do === 'better') this.cHover = o.o.kind; this.optsWas = ''; return; }
      else if (this.cBox && within(this.cBox, x, y)) return;
      this.cFingers.set(p.id, { x: x, y: y, x0: x, y0: y, moved: this.cFingers.size > 0, pan: false }); this.cPinch = 0;
    },
    chiefDrag: function (p) {
      var f = this.cFingers.get(p.id), W = this.world, o;
      if (this.cPress && this.cPress.id === p.id) { o = this.optAt(p.x, p.y); var id = o && o.id === this.cPress.opt ? o.o.kind : ''; if (id !== this.cHover) { this.cHover = id; this.optsWas = ''; } return; }
      if (!f) {
        if (!p.wasTouch && !p.isDown && W.picked) { o = this.optAt(p.x, p.y); var k = o && (o.o.do === 'build' || o.o.do === 'better') ? o.o.kind : ''; if (k !== this.cHover) { this.cHover = k; this.optsWas = ''; } }
        return;
      }
      var dx = p.x - f.x, dy = p.y - f.y; f.x = p.x; f.y = p.y;
      if (Math.hypot(p.x - f.x0, p.y - f.y0) > 12) f.moved = true;
      if (this.cFingers.size === 2) {   // a pinch: closer or further, and along with both fingers
        var a = []; this.cFingers.forEach(function (q) { a.push(q); q.moved = true; });
        var d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), mx = (a[0].x + a[1].x) / 2, my = (a[0].y + a[1].y) / 2;
        W.free.x -= dx / 2 / W.lens; W.free.y -= dy / 2 / W.lens; if (this.cPinch > 20) W.lensTo(W.lens * d / this.cPinch, mx, my); this.cPinch = d; this.did('clook'); return;
      }
      if (this.aims() && !f.pan || !f.moved || this.cFingers.size > 1) return;   // one finger aims the strike, or the food
      W.free.x -= dx / W.lens; W.free.y -= dy / W.lens; W.hold(); if (this.calmPan) this.calmPan(); this.dragged = (this.dragged || 0) + Math.abs(dx) + Math.abs(dy); if (this.dragged > 260) this.did('clook');
    },
    chiefRelease: function (p) {
      var f = this.cFingers.get(p.id), q = this.cPress;
      this.cFingers.delete(p.id); this.cPinch = 0;
      if (q && q.id === p.id) { this.cPress = null; var o = this.optAt(p.x, p.y); if (o && o.id === q.opt) this.useOpt(o); if (p.wasTouch) this.cHover = ''; this.optsWas = ''; return; }
      if (!f || f.pan || !this.playing()) return;
      if (this.cancelAt(p.x, p.y)) { this.cancelAim(); return; }
      if (this.aims() && !this.cFingers.size && f.x0 !== undefined && !this.cBtnAt(p.x, p.y)) { if (!f.moved || this.device === 'touch') this.tapField(p.x, p.y); else if (!this.onHud(p.x, p.y)) this.tapField(p.x, p.y); return; }
      if (!f.moved) this.tapField(p.x, p.y);
    },
    useOpt: function (o) { this.order(o.o, o.round ? o.x : o.x + o.w / 2, o.y - 52); if (!o.can) this.cShake[o.id] = this.time.now; this.optsWas = ''; },
    toAlarm: function () { var a = this.cAlarm; if (a) { this.world.goTo(a.x, a.y); this.cAlarm = null; } else { var t = M.mirror([400, 480], this.world.side); this.world.goTo(t.x, t.y); } LC.Audio.sfx('click'); },
    chiefKey: function (c, act) {
      var n = /^(Digit|Numpad)[1-6]$/.test(c) ? +c.slice(-1) : 0;
      if (n && this.cOpts.length) { if (this.cOpts[n - 1]) this.useOpt(this.cOpts[n - 1]); return; }
      if (c === 'Escape') { if (this.pinging) this.closePing(); else if (this.aims()) this.cancelAim(); else if (this.cMode || this.world.picked) { this.cMode = ''; this.unpick(); LC.Audio.sfx('click'); } else this.openMenu(); return; }
      if (c === 'Equal' || c === 'NumpadAdd') { this.world.lensTo(this.world.lens * 1.2); return; } if (c === 'Minus' || c === 'NumpadSubtract') { this.world.lensTo(this.world.lens / 1.2); return; }
      if (act === 'attack') { this.toAlarm(); return; }
      var b = ORDERS.find(function (d) { return d.key === act; }); if (b) { this.setMode(b.id); return; }
      this.down.add(c);
    },

    // ------------------------------------------------------------------ every frame
    chiefTick: function (dt, m, time) {
      var W = this.world, self = this, L = W.chief, g = this.live, q = this.box.quick, on = this.playing();
      function key(a) { return self.held(a) ? 1 : 0; }
      if (on) { var x = key('right') - key('left'), y = key('down') - key('up'); if (x || y) { W.free.x += x * dt * 760 / W.lens; W.free.y += y * dt * 760 / W.lens; W.hold(); this.dragged = (this.dragged || 0) + 6; if (this.dragged > 260) this.did('clook'); } }
      if (W.picked && W.picked.type === 'tower' && W.picked.hp <= 0) this.unpick();
      [this.cBag, this.cBekal, this.cGain].forEach(function (o) { o.setVisible(W.mode === 'play'); });
      if (W.mode === 'play') {
        g.fillStyle(P.panel, 0.92).fillRoundedRect(q.x, q.y, q.w, q.h, 12); g.lineStyle(2, P.edge, 1).strokeRoundedRect(q.x + 1, q.y + 1, q.w - 2, q.h - 2, 12);
        this.put(this.cBekal, Math.floor(L.bekal)); var gain = m.t < Q.from ? 0 : Q.income + Q.behind * m.behind[L.team]; var pop = this.cPop; if (pop && (pop.t -= dt) <= 0) pop = this.cPop = null;
        this.put(this.cGain, pop ? '+' + pop.sum : gain ? '+' + (gain % 1 ? gain.toFixed(1) : gain) + ' a second' : 'Bekal', 0, pop ? COIN : QUIET); this.cBag.setScale(2 + (pop && !W.calm ? 0.5 * Math.max(0, pop.t - 0.8) / 0.3 : 0));
      }
      var doom = this.cDoom && this.cMode === 'strike' ? W.toScreen(this.cDoom.x, this.cDoom.y + Q.strike.r + 9) : null; this.cDoom = null; this.cKo.setVisible(!!doom); if (doom) this.cKo.setPosition(Math.round(doom.x), Math.round(doom.y));
      if (this.cNote) {
        this.cNote.t -= dt; var N = this.cNote, w2 = this.cSay.width / 2 + 10;
        if (N.t <= 0) { this.cNote = null; this.cSay.setVisible(false); } else this.put(this.cSay, N.s).setPosition(Math.round(Math.max(w2, Math.min(this.W - w2, N.x))), Math.round(N.y - Math.max(0, 1.5 - N.t) * 10)).setVisible(true).setAlpha(Math.min(1, N.t * 3));
      }
      this.chiefAlarm(dt, time);
    },
    chiefAlarm: function (dt, time) {   // an arrow at the edge of the screen, for trouble that you cannot see
      var a = this.cAlarm, W = this.world, g = this.live, s = this.safe; this.cWarn.setVisible(false); if (!a) return;
      a.t -= dt; if (a.t <= 0) { this.cAlarm = null; return; }
      if (W.sees(a.x, a.y, -10)) { a.sx = undefined; if (a.t > 1.2) a.t = 1.2; return; }
      var q = W.toScreen(a.x, a.y), cx = this.W / 2, cy = this.H / 2, dx = q.x - cx, dy = q.y - cy, k = Math.min((cx - 44 - Math.max(s.l, s.r)) / Math.max(1, Math.abs(dx)), (cy - 150) / Math.max(1, Math.abs(dy)));
      a.sx = cx + dx * k; a.sy = cy + dy * k; [this.box.map, this.box.quick, this.box.record].forEach(function (z) { if (a.sx > z.x - 34 && a.sx < z.x + z.w + 34 && a.sy > z.y - 34 && a.sy < z.y + z.h + 40) a.sy = z.y + z.h + 46; });
      var n = Math.hypot(dx, dy), ux = dx / n, uy = dy / n, beat = W.calm ? 0 : Math.sin(time / 110) * 3, c = 0xff8a72;
      g.fillStyle(P.panel, 0.95).fillCircle(a.sx, a.sy, 27); g.lineStyle(3, c, 1).strokeCircle(a.sx, a.sy, 26); g.fillStyle(c, 1).fillTriangle(a.sx + ux * (42 + beat), a.sy + uy * (42 + beat), a.sx + ux * (29 + beat) - uy * 11, a.sy + uy * (29 + beat) + ux * 11, a.sx + ux * (29 + beat) + uy * 11, a.sy + uy * (29 + beat) - ux * 11);
      g.fillStyle(0xfff2d2, 1).fillRect(a.sx - 3, a.sy - 14, 6, 17).fillRect(a.sx - 3, a.sy + 7, 6, 6);
      if (this.device === 'keys') this.put(this.cWarn, this.keyName(this.keys.attack)).setPosition(Math.round(Math.max(this.cWarn.width / 2 + 6, Math.min(this.W - this.cWarn.width / 2 - 6, a.sx))), Math.round(a.sy + 40)).setVisible(true);
    },
    // inside drawButtons: R and V are the layers of round shapes
    chiefButtons: function (R, V, dt, time) {
      var self = this, L = this.chief(), m = this.world.m, on = this.playing() && m.phase === 'play', keys = this.device === 'keys';
      var crew = m.crews[L.team], bare = this.callable(), night = LC.MobaNight.at(m.t).on, rush = on && !C.refuse(m, L, { do: 'rush' });
      this.cBtns.forEach(function (b) {
        var here = b.on = on && (b.id !== 'crew' || bare);
        b.icon.setVisible(here); b.name.setVisible(here); b.badge.setVisible(here && keys); b.label.setVisible(false); if (!here) return;
        var no = time - (self.cShake[b.id] || -999), x = b.x + (no < 220 ? Math.round(Math.sin(no / 14) * 5) : 0), wait = b.id === 'strike' ? L.strikeCd : b.id === 'feed' ? L.feedCd : b.id === 'rush' ? L.rushCd : 0, off = b.id === 'fix' && (m.dusk && !bare || L.bekal < Q.repair.cost) || b.id === 'send' && L.bekal < Q.send.spear.cost || b.id === 'feed' && L.bekal < Q.feed.cost || b.id === 'rush' && !rush, act = self.cMode === b.id;
        if (b.id === 'rush') { b.icon.setFrame('ic_rush' + L.team); if (rush && !b.can) { b.glow = 1; LC.MobaSound.play('ready'); } b.can = rush || b.can && LC.MobaNight.at(m.t).on && wait <= 0; }
        if (act && self.aims()) {
          self.live.fillStyle(0x6e2031, 0.98).fillCircle(x, b.y, b.r);
          self.live.lineStyle(5, 0xff8175, 1).strokeCircle(x, b.y, b.r - 2);
          b.icon.setFrame('ic_cancel').setPosition(x, b.y).setAlpha(1);
          self.put(b.name, 'Cancel', 0, '#ffb4a0').setAlpha(1);
          self.put(b.badge, 'Esc');
          return;
        }
        if (b.id === 'feed') { self.put(b.name, b.d.name, 0, TXT); b.icon.setFrame(b.d.icon); if (b.was > 0 && wait <= 0) b.glow = 1; b.was = wait; }
        if (b.id === 'strike') { self.put(b.name, b.d.name, 0, TXT); b.icon.setFrame('ic_strike' + L.team); if (b.was > 0 && wait <= 0) { b.glow = 1; LC.MobaSound.play('ready'); } b.was = wait; }
        self.put(b.badge, self.keyName(self.keys[b.d.key]));
        if (b.id === 'call') { b.icon.setPosition(x, b.y); self.drawCallButton(R, V, b, x, time); return; }
        var lit = wait <= 0 && !off && (b.id === 'strike' || b.id === 'feed' || b.id === 'rush');
        R.disc(x, b.y, b.r, act ? P.pick : P.panel, 0.92); R.ring(x, b.y, b.r - 1, act ? 0xffd166 : lit ? b.id === 'rush' ? L.team ? 0xb6f07a : 0x8ffcff : 0xffc94a : P.edge, 1, act || lit ? 5 : 3);
        b.icon.setPosition(x, b.y).setAlpha(wait > 0 || off ? 0.5 : 1); b.name.setAlpha(wait > 0 || off ? 0.7 : 1);
        if (wait > 0) { V.pie(x, b.y, b.r - 3, Math.min(1, wait / Q[b.id].cd), 0x181425, 0.78); self.put(b.label, Math.ceil(wait)).setPosition(x, b.y).setVisible(true); }
        else if (b.id === 'feed' || b.id === 'rush' && night) self.put(b.label, Q[b.id].cost, 0, L.bekal >= Q[b.id].cost ? COIN : RED).setPosition(x, b.y + b.r - 9).setVisible(true);
        if (b.id === 'rush') self.put(b.name, night ? 'Serbu' : 'Night only');
        if (b.id === 'crew') {   // what it costs, or how far they are
          var busy = crew.act === 'go' || crew.act === 'work', cost = C.cost(m, L, { do: 'crew' }), rich = L.bekal >= cost, beat = self.world.calm ? 0.5 : (time % 900) / 900;
          b.icon.setAlpha(busy || !rich ? 0.6 : 1);
          if (busy) { V.pie(x, b.y, b.r - 3, 1 - (crew.act === 'work' ? crew.done : 0), 0x181425, 0.6); self.put(b.label, crew.act === 'go' ? '' : crew.shy ? '!' : Math.floor(crew.done * 100) + '%', 0, crew.shy ? RED : '#ffffff').setPosition(x, b.y).setVisible(true); }
          else { self.put(b.label, cost, 0, rich ? COIN : RED).setPosition(x, b.y + b.r - 9).setVisible(true); if (rich) { R.ring(x, b.y, b.r - 1, 0xff8a72, 1, 5); R.ring(x, b.y, b.r + 3 + beat * 12, 0xffb08a, 1 - beat, 4); } }
          self.put(b.name, !busy ? 'Orang kampung' : crew.act === 'go' ? 'On their way' : crew.shy ? 'Taking cover' : 'Hammering');
        }
        if (b.glow > 0) { b.glow = Math.max(0, b.glow - dt * 3); R.ring(x, b.y, b.r + 5 + (1 - b.glow) * 9, 0xffe9a8, b.glow, 4); }
      });
      this.chiefOpts(on, time);
    },
    chiefOpts: function (on, time) {
      var g = this.cG.clear(), self = this, W = this.world, open = on && (W.picked || this.cMode === 'send');
      if (!open) { if (this.optsOpen) { this.hideOpts(); this.optsOpen = false; } this.cOpts = []; this.cBox = null; this.cMid = null; return; }
      this.optsOpen = true;
      var old = this.cOpts; this.cOpts = this.options(); this.placeOpts();
      var opts = this.cOpts, H = this.cHeads, head = this.cHead, hx, hy, i; if (opts.length !== old.length) this.hideOpts();
      if (this.cBox) {
        var b = this.cBox; this.frame(g, b, P.panel, P.gold); hx = b.x + b.w / 2; hy = b.y + 22; H[0].setPosition(hx, hy); this.put(H[0], head[0], 24).setVisible(true); H[1].setVisible(false);
        this.cLanes.forEach(function (t, k) { t.setPosition(b.x + 14 + k * 124 + 58, b.y + 60).setVisible(true); });
      } else {
        var c = this.cMid; this.cLanes.forEach(function (t) { t.setVisible(false); });
        g.lineStyle(3, P.gold, 0.45).strokeCircle(c.x, c.y, 102); if (Math.hypot(c.tx - c.x, c.ty - c.y) > 20) g.lineStyle(3, P.gold, 0.85).lineBetween(c.x, c.y, c.tx, c.ty).fillStyle(P.gold, 1).fillCircle(c.x, c.y, 5);
        this.put(H[0], head[0]); this.put(H[1], head[1]); var w = Math.max(H[0].width, H[1].width) + 28; hy = c.low ? c.y + 112 + c.deep : c.y - 180; hx = Math.max(c.says[0] + w / 2, Math.min(c.says[1] - w / 2, c.x)); this.frame(g, { x: Math.round(hx - w / 2), y: hy, w: Math.round(w), h: 60 }, P.panel, P.gold);
        H[0].setPosition(Math.round(hx), hy + 18).setVisible(true); H[1].setPosition(Math.round(hx), hy + 43).setVisible(true);
      }
      opts.forEach(function (o, i) {
        var no = time - (self.cShake[o.id] || -999), x = o.x + (no < 220 ? Math.round(Math.sin(no / 14) * 5) : 0), im = self.cIcons[i], t = self.cTexts[i], held = self.cPress && self.cPress.opt === o.id || self.cHover && self.cHover === o.o.kind, sub = String(o.sub), color = o.can ? /^\+/.test(sub) ? '#8fe388' : COIN : o.why === 'bekal' ? RED : QUIET, y = o.y;
        im.setFrame(o.icon).setVisible(true).setAlpha(o.can ? 1 : 0.55);
        if (!o.round) {
          var sent = o.sub === 'Sent'; g.fillStyle(sent || held ? P.pick : P.row, 1).fillRoundedRect(x, y, o.w, o.h, 11); g.lineStyle(sent ? 3 : 2, sent ? P.green : o.can ? P.gold : P.inner, 1).strokeRoundedRect(x + 1, y + 1, o.w - 2, o.h - 2, 11);
          im.setPosition(x + 32, y + o.h / 2).setScale(2); self.put(t[1], sub, 0, sent ? '#8fe388' : color).setPosition(x + 82, y + o.h / 2).setVisible(true); t[0].setVisible(false); return;
        }
        var px = o.way < 0 ? x - o.r - PILL + 14 : x + 20, mid = o.way < 0 ? px + (PILL - 4) / 2 : x + o.r + (PILL - 14) / 2 + 2;
        g.fillStyle(held ? P.pick : P.panel, 0.94).fillRoundedRect(px, y - 27, PILL + 6, 54, 12); g.lineStyle(2, held ? 0xffd166 : P.edge, 1).strokeRoundedRect(px + 1, y - 26, PILL + 4, 52, 12);
        g.fillStyle(held ? P.pick : P.panel, 1).fillCircle(x, y, o.r); g.lineStyle(o.can ? 4 : 3, held ? 0xffffff : o.can ? 0xffd166 : P.inner, 1).strokeCircle(x, y, o.r - 1);
        im.setPosition(x, y).setScale(2.25); self.put(t[0], o.name, 24, o.can ? TXT : QUIET).setPosition(Math.round(mid), y - 12).setVisible(true); self.put(t[1], sub, 0, color).setPosition(Math.round(mid), y + 13).setVisible(true);
        self.cNums[i].setPosition(x, y - o.r - 1).setVisible(self.device === 'keys');
      });
    },

    // ------------------------------------------------------------------ the bars of what was built, and the marks of old towers that were made better
    // the armour of a Tiang Seri, over its health: steel for the River, bronze for the Rimba. While the orang kampung hammer it shows how far they are
    mailBar: function (g, m, t, x, y, w) {
      var crew = m.crews[t.team], part = t.armour / t.armourMax, mend = part <= 0 && crew && crew.act === 'work', c = t.team ? 0xe6ae72 : 0xc3dcea;
      if (part <= 0 && !mend) return;
      g.fillStyle(0x181425, 1).fillRect(x - 2, y - 2, w + 4, 11); g.fillStyle(0x3a2f42, 1).fillRect(x, y, w, 7);
      if (mend) { g.fillStyle(crew.shy ? 0x8d8a94 : 0xffd166, 0.9).fillRect(x, y, w * crew.done, 7); return; }
      g.fillStyle(S.guarded(m, t) ? 0xa9a6b0 : c, 1).fillRect(x, y, w * part, 7); g.fillStyle(0xffffff, 0.55).fillRect(x, y, w * part, 2);
      g.fillStyle(0x181425, 1); for (var i = 1; i < 5; i++) g.fillRect(Math.round(x + w * i / 5) - 1, y, 2, 7);   // five plates
    },
    chiefBars: function (g, m, bar) {
      var W = this.world, self = this;
      m.posts.forEach(function (p) {
        if (p.hp <= 0 || p.hp >= p.max && W.picked !== p || !W.sees(p.x, p.y - 30, 30)) return;
        var q = W.toScreen(p.x, p.y - 50 - p.level * 3), w = p.level * 14 + 28; bar(Math.round(q.x - w / 2), Math.round(q.y), w, 7, p.hp / p.max, D.teams[p.team].color);
      });
      m.towers.forEach(function (t) {   // small coloured beads: one for each time it was made better
        if (!t.betterN || t.hp <= 0 || !W.sees(t.x, t.y - 30, 30)) return;
        var core = t.tier === 'core', q = W.toScreen(t.x, t.y - (core ? 98 : 68)), c = { kukuh: 0x8fe388, garang: 0xff8a5a, jauh: 0x9cc4ff }[t.better], x = q.x + (core ? 66 : 46) + 12, y = Math.max(q.y, 4) + 4;
        for (var i = 0; i < t.betterN; i++) { g.fillStyle(0x181425, 1).fillCircle(x + i * 13, y, 7); g.fillStyle(c, 1).fillCircle(x + i * 13, y, 4.6); }
      });
    },
    chiefMap: function (d, m, mx, my, k, ky, time) {   // on the minimap: every built tower, and the places that are free for you
      var W = this.world, L = W.chief;
      m.food.forEach(function (f) { if (f.team === W.side) d.fillStyle(0x181425, 1).fillCircle(mx + f.x * k, my + f.y * ky, 4.5).fillStyle(P.green, 1).fillCircle(mx + f.x * k, my + f.y * ky, 3); });   // food for you
      m.posts.forEach(function (p) {
        var x = mx + p.x * k, y = my + p.y * ky;
        if (p.hp > 0) { d.fillStyle(0x181425, 1).fillRect(x - 4, y - 4, 8, 8); d.fillStyle(D.teams[p.team].color, 1).fillRect(x - 2.5, y - 2.5, 5, 5); if (p.kind === 'pancur' && p.team === W.side) d.fillStyle(0x181425, 1).fillRect(x - 6, y - 3, 12, 6).fillRect(x - 3, y - 6, 6, 12).fillStyle(P.green, 1).fillRect(x - 4.5, y - 1.5, 9, 3).fillRect(x - 1.5, y - 4.5, 3, 9); }
        else if (L && p.team === W.side && m.t >= p.free) d.lineStyle(1.5, 0xffd166, 0.9).strokeCircle(x, y, 3.4);
      });
      var a = this.cAlarm; if (a) { var w = time / 500 % 1; d.lineStyle(2.5, 0xff8a72, 1 - w).strokeCircle(mx + a.x * k, my + a.y * ky, 4 + w * 13); }
    },

    // ------------------------------------------------------------------ choosing your place, before the match
    drawLead: function () {
      var self = this, w = this.W, h = this.H, s = this.safe, L = 20 + s.l, R = w - 20 - s.r, T = 14 + s.t, Bt = h - 16 - s.b, wide = R - L, focus = this.focus, st = this.store, room = this.room, mine = room && room.mine(), pickd = room ? mine ? mine.team : 0 : st.lead === 'panglima' ? 1 : 0, by = room && room.chief(pickd), taken = !!by && by !== mine;   // with friends your team decides which of the two
      this.clearScreen(); this.focus = focus;
      var g = LC.MobaArt.quick(this.add.graphics()); this.screen.add(g); g.fillStyle(0x0f0b16, 0.5).fillRect(0, 0, w, h);
      function choose(i) { if (room) { if (i !== pickd) LC.MobaSound.play('no'); return; } st.lead = i ? 'panglima' : 'nakhoda'; LC.MobaStore.save(st); self.drawLead(); }
      function go() { if (!room) self.startMatch(); else if (taken) LC.MobaSound.play('no'); else self.toRoom(true); }
      function back() { if (room) self.toRoom(false); else self.world.leave(); }
      this.button(g, L, T, 54, 48, '<', back, { size: 30, back: 1 }); this.roleTabs(g, L, T, 'lead');   // the tabs are in moba-ui-own.js
      if (!room) this.button(g, R - 158, T, 158, 48, { easy: 'Easy', normal: 'Normal', hard: 'Hard' }[st.bots] + ' bots', function () { st.bots = { easy: 'normal', normal: 'hard', hard: 'easy' }[st.bots]; LC.MobaStore.save(st); self.drawLead(); }, { size: 22, bots: 1 });
      this.label(w / 2, T + 78, 'Build towers beside the lanes and help your five heroes win', 24, TXT, { ox: 0.5, stroke: 4 });
      var top = T + 102, foot = 62, gap = 16, cw = (wide - gap) / 2, ch = Bt - foot - 14 - top, moving = [];
      WHO.forEach(function (q, i) {
        var x = L + i * (cw + gap), on = i === pickd, who = room && room.chief(i), stage = Math.max(118, Math.min(270, ch - 176)), mid = x + cw / 2, floor = top + 14 + stage - 16;
        g.fillStyle(on ? P.pick : P.panel, 0.95).fillRoundedRect(x, top, cw, ch, 14); g.lineStyle(on ? 3 : 2, on ? P.gold : P.edge, 1).strokeRoundedRect(x + 1, top + 1, cw - 2, ch - 2, 14);
        g.fillStyle(i ? 0x2b4a34 : 0x24505c, 1).fillRoundedRect(x + 14, top + 14, cw - 28, stage, 10); g.fillStyle(i ? 0x36603c : 0x2f7080, 1).fillEllipse(mid, floor + 2, cw * 0.62, 34); g.fillStyle(0x181425, 0.35).fillEllipse(mid, floor, 86, 18);
        var seat = i ? 'lookout' : 'ship', fr = LC.game.textures.getFrame('moba', seat), big = Math.max(1, Math.floor(Math.min((stage - 22) / fr.height, cw * 0.5 / fr.width) * 2) / 2);
        self.pic(mid, floor - 4, seat, big).setOrigin(0.5, LC.MobaArt.anchor[seat]).setAlpha(0.55);   // his ship, or his lookout, behind him
        var im = self.pic(mid, floor, q.kind + '0', 4).setOrigin(0.5, 1).setFlipX(i === 1); moving.push({ im: im, kind: q.kind, on: on });
        // two of their towers, one on each side
        [[-0.3, 'lela2'], [0.3, 'damak3']].forEach(function (v) { var f = 'post' + i + '_' + v[1], t = self.pic(mid + v[0] * cw, floor + 6, f, 2); t.setOrigin(0.5, LC.MobaArt.anchor[f]); var n = +v[1].slice(-1), gun = self.pic(mid + v[0] * cw, floor + 6 - (LC.MobaArt.postTop(n) + 8) * 2, 'gun' + i + '_' + v[1], 2); gun.setOrigin(0.36, 0.5); if (i) gun.setFlipX(true).setOrigin(0.64, 0.5); });
        self.label(mid, top + stage + 36, q.name, 30, on ? '#ffd166' : GOLD, { ox: 0.5 }); self.label(mid, top + stage + 66, who ? who === mine ? 'Your place' : who.name + ' has this place' : q.of, 22, who ? '#79e6da' : D.teams[i].css, { ox: 0.5 }); self.label(mid, top + stage + 86, q.text, 22, TXT, { ox: 0.5, oy: 0, wrap: cw - 40, align: 'center' });
        if (room && !on) { var shade = LC.MobaArt.quick(self.add.graphics()); self.screen.add(shade); shade.fillStyle(0x0f0b16, 0.5).fillRoundedRect(x, top, cw, ch, 14); }
        self.zone(x, top, cw, ch, function () { choose(i); }, { lead: i });
      });
      this.button(g, L, Bt - foot, wide, foot, taken ? by.name + ' has this place' : room ? 'Done' : 'START MATCH AS ' + WHO[pickd].name.toUpperCase(), go, { main: taken ? 0 : 1, size: 28, start: 1 });
      this.screenTick = function (time) { moving.forEach(function (v) { if (v.im.active) v.im.setFrame(v.kind + (v.on && time % 3600 > 2500 ? 2 : Math.floor(time / 520) % 2)); }); };
      this.panelKeys = function (c) {
        if (/^(ArrowRight|ArrowLeft|KeyA|KeyD|Digit[12])$/.test(c)) { LC.Audio.tap(); choose(c === 'Digit1' ? 0 : c === 'Digit2' ? 1 : 1 - pickd); return true; }
        if (c === 'Tab') { LC.Audio.tap(); self.nextTab(); return true; }
        if (/^(Enter|NumpadEnter|Space)$/.test(c)) { LC.Audio.tap(); go(); return true; } if (c === 'Escape') { back(); return true; } return true;
      };
      this.drawFocus();
    },
    // ------------------------------------------------------------------ after the match: a line for each Commander under its team
    leadLine: function (g, L, x, y, w) {
      var mine = L === this.chief(), text = 'Built ' + L.built + ', stopped ' + L.stopped + ', beat ' + L.kos;
      g.fillStyle(mine ? P.pick : P.row, 1).fillRoundedRect(x, y, w, 46, 10); if (mine) g.lineStyle(2, P.gold, 1).strokeRoundedRect(x + 1, y + 1, w - 2, 44, 10);
      this.pic(x + 28, y + 22, L.kind + '_face', 1.5); this.label(x + 54, y + 13, L.name, 22, mine ? '#fff2d2' : TXT); this.label(x + 54, y + 33, text, 22, QUIET);
    },
    leadPraise: function () {   // one kind word for the Commander's own work
      var m = this.world.m, L = this.chief(), o = m.leaders[1 - L.team];
      if (L.kos > 2 && L.kos > o.kos) return 'Beat ' + L.kos + ' heroes'; if (L.stopped > o.stopped * 1.15) return 'Stopped ' + L.stopped + ' laskar'; if (L.healed > 2500 && L.healed > L.fixed) return 'Healed ' + Math.round(L.healed); if (L.fixed > 1500) return 'Repaired ' + Math.round(L.fixed); if (L.harm > o.harm) return 'Hardest towers'; return 'Built ' + towers(L.built);
    }
  });
})(window.LC);
