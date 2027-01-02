/* Lima Pendekar with friends: what travels between the host and the guests, and the guests' own copy of the match.
 * No Phaser, no page, no connection here, so tools/test-moba-net.mjs can run it all in Node. moba-net.js does the sending.
 *
 * The host runs the match (moba-sim.js). LC.MobaWire.Feed looks at it after each step and packs, for each guest, only
 * what that guest needs: every hero 15 times a second, laskar and monsters near them 5 times, the far ones as dots
 * twice. A Commander looks over the whole field, so they get all of it. LC.MobaWire.Mirror is the guest's copy. It has the same shape as a real match, so the scene and the buttons
 * draw it as they draw any other. It shows everyone about 120 ms in the past, smoothly, and its own hero now: it moves
 * them at once and slides gently to where the host says they are. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, M = LC.MobaMap, S = LC.Moba, C = LC.MobaCommand, Q = D.command, STEP = D.step;
  var NEAR = 400, HEAR = 440, ROAM = 200, POSTS = 1, UNITS = 2, DOTS = 4, TOWERS = 8, STATS = 16, SHOTS = 32, HITS = 64, EVENTS = 128;
  var ACTS = ['stand', 'walk', 'attack', 'cast', 'ult', 'hurt', 'ko', 'sleep'], LASKAR = ['spear', 'pipe', 'giant', 'tank', 'panah'];   // up to 8 of them: two bits here, one there
  var MARKS = ['stun', 'slow', 'burn', 'fury', 'shown', 'run', 'haste', 'tiger', 'tied', 'parry', 'setia', 'cursed', 'stoned', 'fear', 'charm', 'mute'];   // effects that can be seen, one bit each, 16 at the most
  var WHAT = ['attack', 'laskar', 'tower', 'burn', 'claw', 'wail', 'hentak', 'ayunan', 'duri'];
  D.order.forEach(function (k) { (D.heroes[k].friends || []).forEach(function (f) { f.skills.slice(0, 2).forEach(function (sk) { WHAT.push(sk.id); }); }); (D.heroes[k].skills || []).forEach(function (sk) { WHAT.push(sk.id); (sk.parts || []).forEach(function (p) { if (p.id !== sk.id) WHAT.push(p.id); }); }); if (D.heroes[k].tiger) WHAT.push(D.heroes[k].tiger.leap.id); });
  WHAT.push('manjanik', 'sinar');
  D.bosses.forEach(function (k) { (D.camps[k].blows || []).forEach(function (b) { WHAT.push(b.id); }); });
  WHAT = WHAT.concat(Q.kindOrder, Q.strike.id, 'malam', Q.guard.id).filter(function (id, i, all) { return all.indexOf(id) === i; });
  var SHOTS_OF = ['attack', 'laskar', 'tower', 'wail', '', '', '', '', 'damak', 'lela', 'jaring', Q.guard.id];   // 4 to 7: a hero's skill that flies in a line
  var BUILT = Q.kindOrder.length * 3, RUBBLE = BUILT + 1;   // how a building place is written: 0 free, 1 to BUILT its kind and level, RUBBLE
  // news everyone must hear, and in order: sent apart, on the other connection
  var NEWS = { rose: 1, ko: 1, tower: 1, wave: 1, dusk: 1, cleared: 1, giant: 1, soon: 1, wake: 1, post: 1, sky: 1, armour: 1, food: 1, eat: 1, rush: 1, shout: 1, treat: 1, shrug: 1 };
  var FOOD = ['id', 'team', 'x', 'y', 'sx', 'sy', 't', 'land', 'gone'];   // one thrown Ketupat, for whoever comes late
  var CREW = ['', 'go', 'work', 'home'];   // what the orang kampung are doing
  var UNSEEN = { ping: 1, offer: 1, reply: 1, buy: 1, sell: 1, trial: 1, last: 1, none: 1, recall: 1, earn: 1 };   // what one player alone was told, and so not for a replay
  var LEAD = ['stopped', 'harm', 'fixed', 'healed', 'built', 'got', 'spent', 'kos', 'solo'];
  var STATE = ['kos', 'falls', 'helps', 'streak', 'best', 'razed', 'dealt', 'mended', 'taken', 'held', 'lasts', 'camps', 'level', 'manik', 'rises', 'max'];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function newer(a, b) { return (a - b & 0xffff) < 0x8000 && a !== b; }   // 16-bit counters that start again at 0
  function short(v) { return typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v; }
  function trim(e) { var o = {}; for (var k in e) if (k !== 'id' && k !== 't') o[k] = short(e[k]); return o; }

  // ------------------------------------------------------------------ writing and reading bytes
  var room = new ArrayBuffer(20000), view = new DataView(room), at = 0, text = new TextEncoder(), read = new TextDecoder();
  function u8(v) { view.setUint8(at, clamp(Math.round(v) || 0, 0, 255)); at++; }
  function i8(v) { view.setInt8(at, clamp(Math.round(v) || 0, -127, 127)); at++; }
  function u16(v) { view.setUint16(at, clamp(Math.round(v) || 0, 0, 65535)); at += 2; }
  function n16(v) { view.setUint16(at, v & 0xffff); at += 2; }
  function done() { return room.slice(0, at); }
  function Reader(buffer) { this.v = new DataView(buffer); this.at = 0; }   // reading past the end throws, and the packet is dropped
  Reader.prototype = {
    u8: function () { return this.v.getUint8(this.at++); }, i8: function () { return this.v.getInt8(this.at++); },
    u16: function () { this.at += 2; return this.v.getUint16(this.at - 2); }
  };

  // ------------------------------------------------------------------ a guest's input, about ten bytes, 20 times a second
  // cast, spell and recall carry a number of their own, so each happens once however the packets arrive. The taps are counted from 0 to 15 and round again: the host sees how many are new, also after a lost packet
  function packInput(q) {
    at = 0; u8(2); n16(q.n); i8(q.x * 100); i8(q.y * 100); u8((q.attack ? 1 : 0) | (q.cast ? 2 : 0) | (q.spell ? 4 : 0) | (q.recall ? 8 : 0) | (q.taps & 15) << 4); u16(q.target); u8(q.watch);
    if (q.cast) {
      u8(q.cast.id); u8(q.cast.slot); i8(q.cast.ax * 120); i8(q.cast.ay * 120);
      // Zero means automatic. Keep a malformed explicit choice invalid through byte conversion.
      var choice = q.cast.target;
      u8(choice === undefined ? 0 : Number.isInteger(choice) && choice >= 0 ? choice : 255);
    }
    if (q.spell) u8(q.spell);
    if (q.recall) u8(q.recall);
    if (q.stop) u8(1);   // optional trailing byte, older packets end above
    return done();
  }
  function readInput(buffer) {
    try {
      var r = new Reader(buffer);
      if (r.u8() !== 2) return null;
      var q = { n: r.u16(), x: r.i8() / 100, y: r.i8() / 100 }, f = r.u8();
      q.attack = !!(f & 1); q.taps = f >> 4; q.target = r.u16(); q.watch = r.u8(); q.cast = null; q.spell = q.recall = 0;
      if (f & 2) q.cast = { id: r.u8(), slot: r.u8(), ax: r.i8() / 120, ay: r.i8() / 120, target: r.u8() };
      if (f & 4) q.spell = r.u8();
      if (f & 8) q.recall = r.u8();
      if (r.at < r.v.byteLength && r.u8() === 1) q.stop = true;
      return q;
    } catch (e) { return null; }
  }

  // ------------------------------------------------------------------ the host's side: one Feed for the match, one place in it for each guest
  function Feed(m) {
    this.m = m; this.lastEvent = 0; this.lastShot = 0; this.zones = {}; this.guests = [];
  }
  Feed.prototype = {
    join: function (i, side) {   // i: which hero is theirs, or -1 for the Commander of this side
      var L = i < 0 ? this.m.leaders[side] : null, g = { i: i, id: L ? L.id : i + 1, side: L ? side : this.m.heroes[i].team, chief: L, posts: '', shape: '', postsT: -9, watch: i, seq: 0, ack: 0, age: 0, heard: false, shots: [], hits: [], events: [], news: [], stats: '', statsT: -9, towers: '', towersT: -9, unitsN: -9, dotsN: -9, sent: 0, bytes: 0 };
      this.guests.push(g);
      return g;
    },
    film: function () {   // nobody's: a camera over the whole field for the replay (moba-replay.js). It sees whoever hides, too
      var g = this.join(0); g.film = true; g.i = -1; g.id = -5; g.chief = { bekal: 0, strikeCd: 0, feedCd: 0, rushCd: 0, send: [], called: false, pingT: 0 };
      return g;
    },
    leave: function (g) { this.guests = this.guests.filter(function (q) { return q !== g; }); },
    // everything new since the last step, put in line for those it concerns
    look: function () {
      var m = this.m, self = this, live = {};
      this.guests.forEach(function (g) { g.age = Math.min(255, g.age + 1); });
      m.events.forEach(function (e) { if (e.id > self.lastEvent) { self.lastEvent = e.id; self.route(e); } });
      m.shots.forEach(function (s) {
        if (s.id <= self.lastShot) return;
        self.lastShot = s.id;
        self.guests.forEach(function (g) { if (s.kind === 'dentum' || s.by === g.id || s.target === g.id || self.hears(g, s.x, s.y, s.by)) g.shots.push({ n: m.n, s: s, x: s.x, y: s.y }); });
      });
      m.zones.forEach(function (z) { live[z.id] = 1; if (!self.zones[z.id]) { self.zones[z.id] = 1; self.all('events', { type: 'zone', z: plain(z) }); } });
      for (var id in this.zones) if (!live[id]) { delete this.zones[id]; this.all('events', { type: 'zoneEnd', id: +id }); }
      this.guests.forEach(function (g) {   // someone who gets nothing for a while must not fill the memory
        if (g.shots.length > 60) g.shots.splice(0, g.shots.length - 60);
        if (g.hits.length > 90) g.hits.splice(0, g.hits.length - 90);
        if (g.events.length > 120) g.events.splice(0, g.events.length - 120);
      });
    },
    // who gets the whole field: a Commander, and whoever looks around while knocked out. Hidden enemies stay with the host all the same
    wide: function (g) { return !!g.chief || !!g.roam && this.m.heroes[g.i].hp <= 0; },
    close: function (g, x, y, r) { var h = this.m.heroes[g.watch] || this.m.heroes[g.i]; return Math.hypot(h.x - x, h.y - y) < (r || HEAR); },
    // may they hear of this? A hero hears what is near. A Commander hears it all, but not of an enemy whom nobody on their side can see
    hears: function (g, x, y, who, r) {
      if (g.film) return true;
      if (!this.wide(g)) return this.close(g, x, y, r);
      var h = this.m.heroes[who - 1];
      return !h || h.team === g.side || h.seen || h.hp <= 0;
    },
    all: function (list, e) { var n = this.m.n; this.guests.forEach(function (g) { g[list].push([n, e]); }); },
    route: function (e) {
      var m = this.m, self = this, type = e.type;
      if (type === 'start' || type === 'end' || type === 'recallStop') return;
      var small = type === 'hit' ? null : trim(e);
      this.guests.forEach(function (g) {
        var id = g.id, h = m.heroes[g.i], own = e.who === id;
        if (g.film) {
          if (type === 'hit') g.hits.push({ n: m.n, e: e });
          else if (type === 'ko') { var k = Object.assign({}, small); delete k.recap; k.back = short(m.heroes[e.who - 1].back); g.news.push([m.n, k]); }
          else if (!UNSEEN[type]) g.news.push([m.n, small]);
          return;
        }
        if (NEWS[type] || type === 'cast' && e.on && (e.skill === 'janji' || e.skill === 'setia')) {
          var q = small;
          if (type === 'ko') { q = Object.assign({}, small); if (own) q.back = short(h.back); else { delete q.recap; q.back = short(m.heroes[e.who - 1].back); } }
          g.news.push([m.n, q]);
        } else if (type === 'ping') { if (e.team === g.side) g.news.push([m.n, small]); }
        else if (type === 'bossCast' && own) g.news.push([m.n, small]);   // confirm the one-use charge reliably
        else if (type === 'order' && (e.team === g.side || e.do === 'strike' || e.do === 'call')) g.news.push([m.n, small]);   // what the other Commander builds is seen only by those near it
        else if (type === 'offer' || type === 'reply') { if (m.heroes[e.who - 1].team === g.side) g.news.push([m.n, small]); }   // Titian Pelangi: the other side is not told who comes
        else if (type === 'lift' || type === 'arrive' || type === 'landed') { if (e.team === g.side) g.news.push([m.n, small]); else if ((type !== 'lift' || m.heroes[e.who - 1].seen) && self.hears(g, e.x, e.y, e.who)) g.events.push([m.n, small]); }
        else if (type === 'mark') { if (e.team === g.side || !e.hid) g.news.push([m.n, small]); }   // everybody, for they may walk by later
        else if (type === 'buy' || type === 'sell' || type === 'trial') { if (own) g.news.push([m.n, small]); }
        else if (type === 'last' || type === 'none' || type === 'recall' || type === 'earn') { if (own) g.events.push([m.n, small]); }
        else if (type === 'hit') { if (e.from === id || e.target === id || self.hears(g, e.x, e.y, e.target, NEAR) && self.hears(g, e.x, e.y, e.from, NEAR)) g.hits.push({ n: m.n, e: e }); }
        else {
          var who = e.who ? S.find(m, e.who) : null, x = e.x === undefined ? who && who.x : e.x, y = e.y === undefined ? who && who.y : e.y;
          if (own || e.by === id || self.hears(g, x, y, e.who || e.by)) g.events.push([m.n, small]);
        }
      });
    },
    // one packet for one guest. The parts that change slowly go along only now and then
    pack: function (g) {
      var m = this.m, L = g.chief, h = L ? null : m.heroes[g.i], w = m.heroes[g.watch] || h, all = this.wide(g), parts = 0, i, u, list, count, k;
      var near = m.n - g.unitsN >= 6, dots = !L && m.n - g.dotsN >= 15, stats = this.statsKey(), shape = this.shapeKey(), posts = m.posts.map(function (p) { return Math.ceil(p.hp) + (p.beat > 0 ? 'b' : '') + (p.fix > 0 ? p.come > 0 ? 'c' : 'f' : ''); }).join();
      var towers = m.towers.map(function (t) { return Math.ceil(t.hp) + '.' + t.target + '.' + t.betterN + (t.beat > 0 ? 'b' : '') + (t.fix > 0 ? t.come > 0 ? 'c' : 'f' : '') + (t.armourMax ? 'a' + Math.ceil(t.armour) : ''); }).join() + m.crews.map(function (q) { return q.act + (q.shy ? 's' : '') + Math.round(q.done * 60); }).join();
      if (near) { parts |= UNITS; g.unitsN = m.n; }
      if (dots) { parts |= DOTS; g.dotsN = m.n; }
      if (towers !== g.towers && m.n - g.towersT >= 6 || m.n - g.towersT >= 45) { parts |= TOWERS; g.towers = towers; g.towersT = m.n; }
      if (stats !== g.stats && m.n - g.statsT >= 3 || m.n - g.statsT >= 45) { parts |= STATS; g.stats = stats; g.statsT = m.n; }
      if (m.posts.length && (shape !== g.shape || posts !== g.posts && m.n - g.postsT >= 6 || m.n - g.postsT >= 45)) { parts |= POSTS; g.shape = shape; g.posts = posts; g.postsT = m.n; }   // a new tower shows at once
      if (g.shots.length) parts |= SHOTS;
      if (g.hits.length) parts |= HITS;
      if (g.events.length) parts |= EVENTS;
      at = 0; u8(L ? 3 : 1); n16(++g.seq); n16(m.n); n16(g.ack); u8(g.age); u8(parts);
      for (i = 0; i < m.heroes.length; i++) {
        u = m.heroes[i];
        var hide = !g.film && u.team !== g.side && !u.seen && u.hp > 0, run = u.dash, marks = 0;
        u8((hide ? 1 : 0) | (u.seen || g.film ? 2 : 0) | (u.recall > 0 ? 4 : 0) | (u.shield >= 1 ? 8 : 0) | (run ? 16 : 0) | (run && run.slot !== undefined ? 32 : 0) | (run && run.over ? 64 : 0) | (u.hold && u.root > 0 ? 128 : 0));
        if (hide) continue;   // where a hidden enemy is stays with the host
        for (k = 0; k < u.effects.length; k++) { var b = MARKS.indexOf(u.effects[k].kind); if (b >= 0) marks |= 1 << b; }
        u16(marks); u8(ACTS.indexOf(u.act) | u.level << 3); u8(u.actT * 40); u16(u.x * 32); u16(u.y * 32); u16(Math.ceil(u.hp)); u8((Math.atan2(u.fy, u.fx) / Math.PI + 1) * 127.5);
        if (u.shield >= 1) u16(u.shield);
        if (u.hold && u.root > 0) u8(u.hold);
      }
      // A warning survives dropped events and joining late. Only send the last point seen by the caster.
      var marksOn = m.heroes.filter(function (v) { return v.janji; });
      u8(marksOn.length);
      marksOn.forEach(function (v) {
        var j = v.janji;
        u8(v.id); u8(j.on); u16(j.x * 32); u16(j.y * 32); u8((j.until - m.t) / STEP);
      });
      if (L) { u16(Math.floor(L.bekal)); u16(L.strikeCd * 400); u8(L.send.reduce(function (n, q, k) { return n | Q.sendOrder.indexOf(q) + 1 << 2 * k; }, L.called ? 64 : 0)); u8((L.pingT - m.t) * 20); u8(m.behind[g.side]); u8(L.feedCd * 4); u8(L.rushCd * 4); }
      else for (i = 0; i < 3; i++) u16(h.cds[i] * 400);
      if (h) { u16(h.spellCd * 400); u16(S.speed(m, h) * 64); u8((S.effect(h, 'stun') || S.effect(h, 'fear') || S.effect(h, 'charm') ? 1 : 0) | (h.root > 0 ? 2 : 0) | (h.dash ? 4 : 0) | (h.wind > 0 ? 8 : 0) | (S.effect(h, 'tied') ? 16 : 0) | (S.mates(h) ? 32 | h.who << 6 : 0)); u16(Math.floor(h.manik)); u16(h.xp); u8(h.stepCd > 0 ? h.step | h.stepOn << 2 : 0); u8(h.stepCd > 0 ? h.stepT * 50 : 0); u8(h.heat * 200); u8(h.charge * 50); u8(h.spirit * 250); if (S.mates(h)) { u8(Math.ceil(h.swapCd * 25)); h.bench.forEach(function (b, n) { u8(Math.ceil((n === h.who ? h.cds[0] : b[0]) * 8)); u8(Math.ceil((n === h.who ? h.cds[1] : b[1]) * 8)); }); } }
      if (parts & UNITS) {
        list = m.laskar.filter(function (l) { return all || Math.hypot(l.x - w.x, l.y - w.y) < NEAR || l.kind === 'giant'; });
        u8(list.length);
        list.forEach(function (l) { n16(l.id); u8(l.team | (LASKAR.indexOf(l.kind) & 3) << 1 | (LASKAR.indexOf(l.kind) & 4) << 4 | (l.act === 'cast' ? 3 : l.act === 'attack' ? 2 : l.act === 'walk' ? 1 : 0) << 3 | (l.fx < 0 ? 0 : 32)); u16(l.x * 32); u16(l.y * 32); u8(Math.max(1, l.hp / l.max * 255)); });
        count = at; u8(0); k = 0;
        m.camps.forEach(function (c, n) {
          if (c.hp <= 0 || !all && Math.hypot(c.x - w.x, c.y - w.y) >= NEAR) return;
          k++; u8(n); u8(ACTS.indexOf(c.act) | (c.fx < 0 ? 0 : 8) | (c.asleep ? 16 : 0) | (c.homeward ? 32 : 0) | (c.rush > m.t ? 64 : 0)); u8(c.actT * 40); u16(c.x * 32); u16(c.y * 32); u16(Math.ceil(c.hp)); u16(c.max);
        });
        view.setUint8(count, k); this.alive();
      }
      if (parts & DOTS) {
        list = all ? [] : m.laskar.filter(function (l) { return l.kind !== 'giant' && Math.hypot(l.x - w.x, l.y - w.y) >= NEAR; });
        u8(list.length); list.forEach(function (l) { u8(l.x / 8 | 0); u8((l.y / 8 | 0) | (l.team ? 128 : 0)); });
        this.alive();
      }
      if (parts & TOWERS) m.towers.forEach(function (t) { u16(Math.ceil(t.hp)); u8(t.target && t.target <= 10 ? t.target : 0); u8(Q.betterOrder.indexOf(t.better) + 1 | t.betterN << 2 | (t.beat > 0 ? 16 : 0) | (t.fix > 0 ? 32 : 0) | (t.come > 0 ? 64 : 0)); u8(Math.ceil((t.fixT - m.t) * 5)); if (t.come > 0) u8(t.come * 25); });
      if (parts & TOWERS) { m.towers.forEach(function (t) { if (t.tier === 'core') u16(Math.ceil(t.armour)); }); u8(m.crews.length); m.crews.forEach(function (q) { u8(CREW.indexOf(q.act) | (q.shy ? 4 : 0) | Math.min(31, q.calls) << 3); u8(q.done * 250); }); }
      if (parts & POSTS) {
        u8(m.posts.length);
        m.posts.forEach(function (p) {
          var up = p.hp > 0, wait = p.free - m.t;
          u8((up ? Q.kindOrder.indexOf(p.kind) * 3 + p.level : wait > 0 ? RUBBLE : 0) | (p.beat > 0 ? 32 : 0) | (p.fix > 0 ? 64 : 0) | (up && p.come > 0 ? 128 : 0));
          if (up) { u16(Math.ceil(p.hp)); u8(Math.ceil((p.fixT - m.t) * 5)); if (p.come > 0) u8(p.come * 25); } else if (wait > 0) u8(Math.ceil(wait * 8));
        });
      }
      if (parts & STATS) m.heroes.forEach(function (q) { u16(q.max); u8(q.kos); u8(q.falls); u8(q.helps); u8(q.rises); u16(Math.floor(q.manik)); u8((q.bot ? 128 : 0) | q.who << 4 | q.items.length); q.items.forEach(function (id, n) { u8(D.itemOrder.indexOf(id) | q.tiers[n] << 5); }); });
      if (parts & STATS) { u8(m.leaders.length); m.leaders.forEach(function (q) { u16(q.stopped); u8((q.bot ? 128 : 0) | Math.min(127, q.built)); u8(q.kos); u8(q.solo); }); }
      if (parts & SHOTS) {
        u8(g.shots.length);
        g.shots.forEach(function (q) { var s = q.s; u8(m.n - q.n); u8((s.line ? 4 + Math.min(3, s.slot) : SHOTS_OF.indexOf(s.kind)) | howOf(s) << 6); n16(s.by); u16(q.x * 32); u16(q.y * 32); if (s.line) u16((Math.atan2(s.ty, s.tx) / Math.PI + 1) * 32000); else n16(s.target); });
      }
      if (parts & HITS) { u8(g.hits.length); g.hits.forEach(function (q) { var e = q.e; u8(m.n - q.n); n16(e.target); n16(e.from); u16(e.amount); u8(WHAT.indexOf(e.what)); if (e.what === 'attack') u8(howOf(e)); }); }
      if (parts & EVENTS) {
        var json = text.encode(JSON.stringify(g.events.map(function (q) { return [Math.min(250, m.n - q[0]), q[1]]; })));
        if (at + json.length + 2 > room.byteLength) json = text.encode('[]');
        u16(json.length); new Uint8Array(room).set(json, at); at += json.length;
      }
      g.shots.length = g.hits.length = g.events.length = 0;
      g.sent++; g.bytes += at;
      return done();
    },
    alive: function () { for (var list = this.m.camps, n = 0, k, bits; n < list.length; n += 8) { for (bits = k = 0; k < 8 && n + k < list.length; k++) if (list[n + k].hp > 0) bits |= 1 << k; u8(bits); } },   // which monsters are up, one bit each
    statsKey: function () { return this.m.heroes.map(function (q) { return [q.max, q.kos, q.falls, q.helps, q.rises, q.items.join('+'), q.tiers.join('+'), q.bot].join('.'); }).join() + this.m.leaders.map(function (q) { return q.built + '.' + q.bot + '.' + q.kos; }).join(); },
    shapeKey: function () { var t = this.m.t; return this.m.posts.map(function (p) { return p.hp > 0 ? p.kind + p.level : p.free > t ? 'x' : ''; }).join() + this.m.towers.map(function (q) { return q.betterN; }).join(''); },
    news: function (g) { var out = g.news; g.news = []; return out; },
    // all a guest needs to begin in the middle, after losing the connection
    resume: function () {
      var m = this.m;
      return { n: m.n, cheer: m.cheer.map(short), boon: m.boon.slice(), spent: m.heroes.map(function (h) { return !!h.bossSpent; }), boss: m.boss, dusk: m.dusk, zones: m.zones.map(plain), back: m.heroes.map(function (h) { return short(h.back); }), camps: m.camps.map(function (c) { return [short(c.back), c.warned]; }),
        asked: m.heroes.map(function (h) { return h.bridge && !h.bridge.yes ? short(Math.max(0, Q.call.answer - (m.t - h.bridge.t))) : 0; }), called: m.leaders.map(function (L) { return L.called; }), food: m.food.map(function (f) { return FOOD.map(function (k) { return short(f[k]); }); }),
        crowd: m.crowd.map(function (c) { return c ? [c.who, c.on, short(c.t), short(c.until)] : 0; }) };
    },
    result: function () {   // the end, the same numbers on every screen
      var m = this.m;
      return { n: m.n, winner: m.winner, reason: m.reason, towers: m.towers.map(function (t) { return Math.ceil(t.hp); }), armour: m.towers.map(function (t) { return Math.ceil(t.armour); }), heroes: m.heroes.map(function (h) { return STATE.map(function (k) { return short(h[k]); }).concat([h.items.slice(), h.tiers.slice(), Math.round(h.earned * 100) / 100]); }), leaders: m.leaders.map(function (L) { return LEAD.map(function (k) { return Math.round(L[k]); }); }) };
    }
  };
  function howOf(e) { return e.big ? 3 : e.hits > 1 ? e.hits - 1 : 0; }   // a blow of someone who taps: two or three quick hits, or the finishing blow
  function how(e, k) { if (k === 3) e.big = true; else if (k) e.hits = k + 1; return e; }
  function plain(z) { var o = {}; ['id', 'kind', 'team', 'by', 'slot', 'shape', 'x', 'y', 'ax', 'ay', 'r', 'len', 'wait', 'full', 'left', 'bound', 'trap', 'copy', 'vx', 'vy', 'rest', 'hp', 'level', 'part'].forEach(function (k) { if (z[k] !== undefined && z[k] !== false) o[k] = short(z[k]); }); return o; }

  function upOf(r, camps) { for (var out = [], n = 0, bits; n < camps; n++) { if (n % 8 === 0) bits = r.u8(); out.push(!!(bits & 1 << n % 8)); } return out; }
  function readSnapshot(buffer, heroes, camps, towers, about) {   // about: the step we were at. The packet has only 16 bits of it, which is 36 minutes
    try {
      var r = new Reader(buffer), i, k, n, q, type = r.u8();
      if (type !== 1 && type !== 3) return null;
      var s = { chief: type === 3, seq: r.u16(), n: r.u16(), ack: r.u16(), age: r.u8(), parts: r.u8(), heroes: [] };
      if (about > 0) s.n += Math.round((about - s.n) / 65536) * 65536;
      for (i = 0; i < heroes; i++) {
        var f = r.u8(), h = { hidden: !!(f & 1), seen: !!(f & 2), recall: !!(f & 4), dash: f & 16 ? { slot: !!(f & 32), over: !!(f & 64) } : null, shield: 0, hold: 0 };
        s.heroes.push(h);
        if (h.hidden) continue;
        h.marks = r.u16(); k = r.u8(); h.act = ACTS[k & 7]; h.level = clamp(k >> 3, 1, 10); h.actT = r.u8() / 40; h.x = r.u16() / 32; h.y = r.u16() / 32; h.hp = r.u16(); h.face = (r.u8() / 127.5 - 1) * Math.PI;
        if (f & 8) h.shield = r.u16();
        if (f & 128) h.hold = r.u8();
      }
      for (n = r.u8(); n > 0; n--) {
        var caster = r.u8(), target = r.u8();
        if (!s.heroes[caster - 1] || !s.heroes[target - 1]) return null;
        s.heroes[caster - 1].janji = { on: target, x: r.u16() / 32, y: r.u16() / 32, until: (s.n + r.u8()) * STEP };
      }
      if (s.chief) { s.me = { bekal: r.u16(), strikeCd: r.u16() / 400 }; k = r.u8(); s.me.send = [0, 2, 4].map(function (b) { return Q.sendOrder[(k >> b & 3) - 1] || ''; }); s.me.called = !!(k & 64); s.me.ping = r.u8() / 20; s.me.behind = r.u8(); s.me.feedCd = r.u8() / 4; s.me.rushCd = r.u8() / 4; }
      else s.me = { cds: [r.u16() / 400, r.u16() / 400, r.u16() / 400], spellCd: r.u16() / 400, speed: r.u16() / 64, stuck: r.u8(), manik: r.u16(), xp: r.u16(), step: r.u8(), stepT: r.u8() / 50, heat: r.u8() / 200, charge: r.u8() / 50, spirit: r.u8() / 250 };
      if (!s.chief && s.me.stuck & 32) { s.me.who = Math.min(2, s.me.stuck >> 6); s.me.swapCd = r.u8() / 25; s.me.bench = [0, 1, 2].map(function () { return [r.u8() / 8, r.u8() / 8]; }); }
      if (s.parts & UNITS) {
        s.laskar = []; s.beasts = [];
        for (n = r.u8(); n > 0; n--) { q = { id: r.u16() }; k = r.u8(); q.team = k & 1; q.kind = LASKAR[k >> 1 & 3 | k >> 4 & 4] || 'spear'; q.act = ['stand', 'walk', 'attack', 'cast'][k >> 3 & 3]; q.fx = k & 32 ? 1 : -1; q.x = r.u16() / 32; q.y = r.u16() / 32; q.hp = r.u8(); s.laskar.push(q); }
        for (n = r.u8(); n > 0; n--) { q = { i: r.u8() }; k = r.u8(); q.act = ACTS[k & 7]; q.fx = k & 8 ? 1 : -1; q.asleep = !!(k & 16); q.homeward = !!(k & 32); q.rush = !!(k & 64); q.actT = r.u8() / 40; q.x = r.u16() / 32; q.y = r.u16() / 32; q.hp = r.u16(); q.max = r.u16(); if (q.i < camps) s.beasts.push(q); }
        s.alive = upOf(r, camps);
      }
      if (s.parts & DOTS) { s.dots = []; for (n = r.u8(); n > 0; n--) { q = { x: r.u8() * 8 + 4 }; k = r.u8(); q.y = (k & 127) * 8 + 4; q.team = k >> 7; q.kind = 'spear'; s.dots.push(q); } s.alive = upOf(r, camps); }
      if (s.parts & TOWERS) { s.towers = []; for (i = 0; i < towers; i++) { q = { hp: r.u16(), target: r.u8() }; k = r.u8(); q.better = Q.betterOrder[(k & 3) - 1] || ''; q.betterN = q.better ? k >> 2 & 3 : 0; q.beat = k >> 4 & 1; q.fix = k >> 5 & 1; q.fixT = r.u8() / 5; q.come = k & 64 ? r.u8() / 25 : 0; s.towers.push(q); }
        s.armour = [r.u16(), r.u16()]; s.crews = []; for (n = r.u8(); n > 0; n--) { k = r.u8(); s.crews.push({ act: CREW[k & 3], shy: !!(k & 4), calls: k >> 3, done: r.u8() / 250 }); } }
      if (s.parts & POSTS) {
        s.posts = [];
        for (n = r.u8(); n > 0; n--) { k = r.u8(); q = { code: k & 31, beat: k >> 5 & 1, fix: k >> 6 & 1, hp: 0, fixT: 0, free: 0, come: 0 }; if (q.code > 0 && q.code <= BUILT) { q.hp = r.u16(); q.fixT = r.u8() / 5; if (k & 128) q.come = r.u8() / 25; } else if (q.code === RUBBLE) q.free = r.u8() / 8; s.posts.push(q); }
      }
      if (s.parts & STATS) {
        s.stats = [];
        for (i = 0; i < heroes; i++) { q = { max: r.u16(), kos: r.u8(), falls: r.u8(), helps: r.u8(), rises: Math.min(D.rise.most, r.u8()), manik: r.u16(), items: [], tiers: [] }; k = r.u8(); q.bot = !!(k & 128); q.who = Math.min(2, k >> 4 & 3); for (k &= 15; k > 0; k--) { n = r.u8(); var id = D.itemOrder[n & 31]; if (id) { q.items.push(id); q.tiers.push(clamp(n >> 5, 1, D.tiers.length)); } } s.stats.push(q); }
        s.leaders = []; for (n = r.u8(); n > 0; n--) { q = { stopped: r.u16() }; k = r.u8(); q.bot = !!(k & 128); q.built = k & 127; q.kos = r.u8(); q.solo = r.u8(); s.leaders.push(q); }
      }
      s.shots = []; s.hits = []; s.events = [];
      if (s.parts & SHOTS) for (n = r.u8(); n > 0; n--) { q = { n: s.n - r.u8(), code: r.u8(), how: 0, by: r.u16(), x: r.u16() / 32, y: r.u16() / 32 }; q.how = q.code >> 6; q.code &= 63; k = r.u16(); if (q.code >= 4 && q.code < 8) q.face = (k / 32000 - 1) * Math.PI; else q.target = k; s.shots.push(q); }
      if (s.parts & HITS) for (n = r.u8(); n > 0; n--) { q = { n: s.n - r.u8(), target: r.u16(), from: r.u16(), amount: r.u16(), what: WHAT[r.u8()] || 'attack' }; if (q.what === 'attack') how(q, r.u8()); s.hits.push(q); }
      if (s.parts & EVENTS) {
        n = r.u16();
        if (r.at + n > buffer.byteLength) return null;
        q = JSON.parse(read.decode(new Uint8Array(buffer, r.at, n)));
        if (Array.isArray(q)) q.forEach(function (e) { if (Array.isArray(e) && Number.isFinite(e[0]) && e[1] && typeof e[1].type === 'string') s.events.push([s.n - e[0], e[1]]); });
      }
      return s;
    } catch (e) { return null; }
  }

  // ------------------------------------------------------------------ the guest's side
  // start: { seed, heroes, leaders, you, lead, resume, film }. lead: whose Commander you are, and then you have no hero. film: a replay, and you are nobody. now is in seconds, from any clock that only goes forward
  function Mirror(start) {
    var m = this.m = S.create({ seed: start.seed, heroes: start.heroes, leaders: start.leaders }), back = start.resume;
    this.chief = start.film ? { id: -5, team: 0, send: [] } : start.lead === 0 || start.lead === 1 ? m.leaders[start.lead] || null : null;
    this.you = this.chief ? -1 : clamp(start.you | 0, 0, m.heroes.length - 1); this.me = this.chief ? null : m.heroes[this.you]; this.id = this.chief ? this.chief.id : this.you + 1;
    m.mirror = true; m.far = [];
    this.snaps = []; this.due = []; this.f = 0; this.lead = [1e9, 1e9]; this.leadT = 0; this.late = 1.4; this.seq = -1; this.got = 0; this.heard = 0;
    this.n = 0; this.moves = []; this.off = { x: 0, y: 0 }; this.pred = null; this.units = new Map(); this.unitsN = -1; this.beasts = m.camps.map(function () { return []; });
    this.part = { units: -1, dots: -1, towers: -1, stats: -1, alive: -1, posts: -1 }; this.downN = -1; this.over = null; this.shotId = 60000;
    this.castId = this.spellId = this.recallId = 0; this.castHeld = null; this.tapN = 0; this.sendIn = 0; this.stuck = 0; this.speed = this.me ? S.speed(m, this.me) : 0; this.serverMe = null;
    m.heroes.forEach(function (h) { h.mask = 0; });
    if (back) {
      m.events.length = 0; m.cheer = back.cheer; if (D.bosses.indexOf(back.boss) >= 0) S.become(m, back.boss); if (Array.isArray(back.boon)) m.boon = back.boon.map(function (k) { return D.bosses.indexOf(k) >= 0 ? k : ''; }); m.dusk = back.dusk; m.n = back.n; this.f = back.n; m.t = back.n * STEP; m.waves = 1;
      m.heroes.forEach(function (h, i) { h.back = back.back[i]; h.bossSpent = !!(back.spent && back.spent[i]); });
      m.camps.forEach(function (c, i) { if (back.camps[i]) { c.back = back.camps[i][0] === null ? 1e9 : back.camps[i][0]; c.warned = back.camps[i][1]; } });
      back.zones.forEach(function (z) { m.zones.push(z); });
      if (Array.isArray(back.food)) back.food.slice(0, 20).forEach(function (v) { if (Array.isArray(v) && FOOD.every(function (k, i) { return Number.isFinite(v[i]); })) { var f = {}; FOOD.forEach(function (k, i) { f[k] = v[i]; }); m.food.push(f); } });
      if (Array.isArray(back.crowd)) m.crowd = [0, 1].map(function (team) { var v = back.crowd[team]; return Array.isArray(v) && v.length === 4 && v.every(Number.isFinite) && caught(m, team, v[0], v[1]) ? { who: v[0], on: v[1], t: v[2], until: v[3] } : null; });
      if (Array.isArray(back.called)) m.leaders.forEach(function (L, i) { L.called = !!back.called[i]; });
      if (this.me && Array.isArray(back.asked) && back.asked[this.you] > 0.5) { this.me.bridge = { t: m.t, yes: false, lift: 0 }; this.emit({ type: 'offer', who: this.id, team: this.me.team, last: Math.min(Q.call.answer, back.asked[this.you]) }); }
    }
  }
  Mirror.prototype = {
    // a packet from the host
    take: function (buffer, now) {
      var m = this.m, s = readSnapshot(buffer, m.heroes.length, m.camps.length, m.towers.length, this.snaps.length ? this.snaps[this.snaps.length - 1].n : m.n), self = this;
      if (!s) return false;
      this.heard = now; this.got++;
      var gap = now / STEP - s.n;
      if (now - this.leadT > 4) { this.leadT = now; this.lead = [this.lead[1], 1e9]; }
      this.lead[1] = Math.min(this.lead[1], gap);
      this.late = Math.max(this.late * 0.985, Math.min(20, gap - Math.min(this.lead[0], this.lead[1])));
      // what happened counts however late it comes. Where things are counts only when it is newer
      s.shots.forEach(function (q) { self.due.push({ n: q.n, shot: q }); }); s.hits.forEach(function (q) { self.due.push({ n: q.n, hit: q }); }); s.events.forEach(function (q) { self.due.push({ n: q[0], e: q[1] }); });
      if (s.towers && s.n > this.part.towers) { this.part.towers = s.n; s.towers.forEach(function (q, i) { self.tower(m.towers[i], q, s.n * STEP); }); m.towers.forEach(function (t) { if (t.tier === 'core') t.armour = Math.min(t.armourMax, s.armour[t.team]); }); s.crews.forEach(function (q, i) { var c = m.crews[i]; if (!c) return; if (q.act !== c.act) c.t = 0; Object.assign(c, q); }); }
      if (s.posts && s.n > this.part.posts) { this.part.posts = s.n; s.posts.forEach(function (q, i) { if (m.posts[i]) self.post(m.posts[i], q, s.n * STEP); }); }
      if (s.stats && s.n > this.part.stats) { this.part.stats = s.n; s.stats.forEach(function (q, i) { self.score(m.heroes[i], q, s.n); }); s.leaders.forEach(function (q, i) { if (m.leaders[i]) Object.assign(m.leaders[i], q); }); }
      if (s.dots && s.n > this.part.dots) { this.part.dots = s.n; m.far = s.dots; }
      if (s.laskar && s.n > this.part.units) { this.part.units = s.n; this.takeUnits(s); }
      if (s.alive !== undefined && s.n > this.part.alive) { this.part.alive = s.n; this.takeAlive(s); }
      if (this.seq >= 0 && !newer(s.seq, this.seq)) return true;
      this.seq = s.seq;
      if (this.snaps.length && s.n <= this.snaps[this.snaps.length - 1].n) return true;
      this.snaps.push(s);
      if (this.snaps.length > 14) this.snaps.shift();
      this.takeOwn(s);
      return true;
    },
    news: function (list) {   // from the other connection: [[step, event], ...]
      var self = this;
      if (Array.isArray(list)) list.forEach(function (q) { if (Array.isArray(q) && Number.isFinite(q[0]) && q[1] && typeof q[1].type === 'string') self.due.push({ n: q[0], e: q[1] }); });
    },
    finish: function (r) { if (r && Array.isArray(r.heroes) && r.heroes.length === this.m.heroes.length) this.over = Object.assign({ wait: 0 }, r); },
    tower: function (t, q, at) {   // at: the moment the host wrote it
      t.better = q.better; t.betterN = q.betterN; t.beat = q.beat; t.fix = q.fix; t.come = q.come; t.fixT = at + q.fixT; t.target = q.target;
      if (this.m.leaders.length) t.max = C.whole(t);
      t.hp = Math.min(t.max, q.hp);
    },
    post: function (p, q, at) {
      p.beat = q.beat; p.fix = q.fix; p.come = q.come;
      if (q.hp > 0) {
        p.kind = Q.kindOrder[Math.floor((q.code - 1) / 3)]; p.level = (q.code - 1) % 3 + 1; p.max = C.health(p.kind, p.level); p.hp = Math.min(p.max, q.hp); p.fixT = at + q.fixT; p.free = p.paid = 0;
        for (var n = p.level; n > 0; n--) p.paid += C.price(p.kind, n);
      } else { p.hp = 0; p.kind = ''; p.level = 0; p.free = q.code === RUBBLE ? at + q.free : 0; }
    },
    score: function (h, q, n) {
      if (h !== this.me && S.mates(h) && !(n < h.whoN)) h.who = q.who;   // the word that they changed places may have come first
      h.max = q.max || h.max; h.kos = q.kos; h.falls = q.falls; h.helps = q.helps; h.rises = q.rises; h.bot = q.bot;
      if (h !== this.me) h.manik = q.manik;
      if (q.items.join() !== h.items.join() || q.tiers.join() !== h.tiers.join()) { h.items = q.items; h.tiers = q.tiers; h.gear = S.gear(q.items, q.tiers); }
    },
    takeUnits: function (s) {
      var here = {}, units = this.units, beasts = this.beasts;
      s.laskar.forEach(function (q) {
        here[q.id] = 1;
        var u = units.get(q.id);
        if (!u) units.set(q.id, u = { list: [], gone: 0, l: null });
        u.gone = 0; u.list.push({ n: s.n, x: q.x, y: q.y, q: q });
        if (u.list.length > 5) u.list.shift();
      });
      units.forEach(function (u, id) { if (!here[id] && !u.gone) u.gone = s.n; });
      s.beasts.forEach(function (q) { var L = beasts[q.i]; L.push({ n: s.n, x: q.x, y: q.y, q: q }); if (L.length > 5) L.shift(); });
      beasts.forEach(function (L, i) { if (L.length && L[L.length - 1].n !== s.n) L.length = 0; });
    },
    takeAlive: function (s) { var self = this; this.m.camps.forEach(function (c, i) { c.up = s.alive[i]; if (!c.up) self.beasts[i].length = 0; }); },
    takeOwn: function (s) {   // cooldowns and such at once, and where the host has you
      var h = this.me, q = s.heroes[this.you], v = s.me, L = this.chief;
      if (s.chief !== !!L) return;
      if (L) { L.bekal = v.bekal; L.strikeCd = v.strikeCd; L.feedCd = v.feedCd; L.rushCd = v.rushCd; L.send = v.send; L.called = L.called || v.called; L.pingT = this.m.t + v.ping; this.m.behind[L.team] = v.behind; return; }
      if (q.hidden) return;
      h.cds = v.cds; h.spellCd = v.spellCd; h.manik = v.manik; h.xp = v.xp; h.level = q.level; h.step = Math.min(2, v.step & 3); h.stepOn = Math.min(2, v.step >> 2); h.stepT = v.stepT; h.heat = v.heat; h.charge = v.charge; h.spirit = v.spirit; this.speed = v.speed; this.stuck = v.stuck; this.serverMe = q;
      if (v.bench && S.mates(h)) { h.who = v.who; h.swapCd = v.swapCd; h.bench = v.bench; }
      if (s.n < this.downN) q.hp = 0;   // the news that you fell came first
      this.snapN = s.n;
      // from there, walk again every step the host has not seen yet
      var from = s.ack + s.age & 0xffff, p = { x: q.x, y: q.y }, self = this, before = this.pred ? { x: this.pred.x + this.off.x, y: this.pred.y + this.off.y } : null;
      this.moves = this.moves.filter(function (v) { return newer(v.n, from); });
      if (this.free(q)) this.moves.forEach(function (v) { self.walk(p, v); });
      this.pred = p;
      if (before) { this.off.x = before.x - p.x; this.off.y = before.y - p.y; if (Math.hypot(this.off.x, this.off.y) > 70) this.off.x = this.off.y = 0; }   // far off: a dash home, or a return. No slide
    },
    free: function (q) { return q.hp > 0 && !(this.stuck & 31) && q.act !== 'ko'; },
    walk: function (p, v) {
      if (!v.x && !v.y) return;
      p.vx = v.x; p.vy = v.y;
      M.move(p, v.x * this.speed * STEP, v.y * this.speed * STEP, 8);
      S.solid(this.m, p);
    },
    // one step of the guest's screen. raw is what the buttons say, or a Commander's order. Returns { packet, ask } to send, or null
    step: function (raw, now) {
      var m = this.m, me = this.me, input = S.clean(raw), self = this, want;
      this.n = this.n + 1 & 0xffff;
      if (this.snaps.length) {
        want = now / STEP - Math.min(this.lead[0], this.lead[1]) - clamp(this.late + 2.2, 3.6, 12);
        var err = want - this.f;
        if (Math.abs(err) > 18) this.f = want; else this.f += clamp(1 + err * 0.1, 0.5, 1.6);
        this.f = Math.max(0, Math.min(this.f, this.snaps[this.snaps.length - 1].n + 4));   // nothing new for a while: stand still rather than guess
      }
      if (me) this.moves.push({ n: this.n, x: input.x, y: input.y });
      if (this.moves.length > 90) this.moves.shift();
      this.show(input);
      if (me) me.lock = input.target;
      if (this.over && (this.f >= this.over.n || ++this.over.wait > 45)) this.end();
      return me ? this.send(input) : this.command(raw);
    },
    show: function (input) {   // everything where it was at step f
      var m = this.m;
      m.n++; m.t = this.f * STEP; m.crews.forEach(function (c) { c.t += STEP; }); m.towers.concat(m.posts).forEach(function (e) { if (e.come > 0) e.come = Math.max(0.001, e.come - STEP); });
      this.placeHeroes(input);
      this.placeUnits();
      S.fill(m);   // so that everyone can be found and aimed at
      this.stepZones();
      this.happen();
      this.stepShots();
      m.heroes.forEach(function (h) { h.bush = M.bushAt(h.x, h.y); });
      m.events = m.events.filter(function (e) { return m.t - e.t < 2 && m.t >= e.t - 1; });
      m.pings = m.pings.filter(function (p) { return m.t - p.t < D.ping.last; });
      if (m.food.length) m.food = m.food.filter(function (f) { return m.t < f.gone; });
      for (var i = 0; i < 2; i++) { var c = m.crowd[i]; if (c && (m.t > c.until + 1 || m.heroes[c.who - 1].hp <= 0)) m.crowd[i] = null; }
    },
    command: function (order) {   // orders go with the words: every one arrives, once and in turn. The small packet only says that you are still here
      var out = null;
      this.sendIn = (this.sendIn + 1) % 6;
      if (!this.sendIn) out = { packet: packInput({ n: this.n, x: 0, y: 0, attack: false, target: 0, watch: 255, cast: null, spell: 0, recall: 0 }), ask: null };
      if (order) { out = out || { packet: null }; out.ask = { order: order }; }
      return out;
    },
    send: function (input) {
      var h = this.me, out = null, cast = null, spell = 0, recall = 0;
      if (input.cast) {   // the same press, asked again while its cooldown runs out, keeps its number
        var c = this.castHeld, press = input.cast.press;   // a skill of three moves is pressed again before the first press has been heard
        if (!c || c.slot !== input.cast.slot || this.n - c.n > 12 || this.n < c.n || press && press !== c.press) this.castId = this.castId % 250 + 1;
        this.castHeld = { slot: input.cast.slot, n: this.n, press: press };
        cast = { id: this.castId, slot: input.cast.slot, ax: input.cast.ax, ay: input.cast.ay, target: input.cast.target };
      }
      if (input.spell) { if (!this.spellN || this.n - this.spellN > 12 || this.n < this.spellN) this.spellId = this.spellId % 250 + 1; this.spellN = this.n; spell = this.spellId; }
      if (input.recall) { this.recallId = this.recallId % 250 + 1; recall = this.recallId; }
      this.sendIn = (this.sendIn + 1) % 3; this.tapN += input.taps;
      if (this.sendIn || cast || spell || recall || input.taps || input.stop) out = { packet: packInput({ n: this.n, x: input.x, y: input.y, attack: input.attack, taps: this.tapN, target: input.target, watch: this.watch === undefined ? this.you : this.watch, cast: cast, spell: spell, recall: recall, stop: input.stop }), ask: null };
      if (input.buy || input.sell || input.ping || input.rise || input.answer || input.swap || input.bossPower) { out = out || { packet: null }; out.ask = { buy: input.buy, tier: input.tier, sell: input.sell, ping: input.ping, rise: input.rise, answer: input.answer, swap: input.swap, bossPower: input.bossPower }; }
      if (h.hp <= 0) this.castHeld = null;
      return out;
    },
    placeHeroes: function (input) {
      var m = this.m, L = this.snaps, f = this.f, a = null, b = null, self = this, i, last = L[L.length - 1];
      if (!L.length) return;
      for (i = L.length - 1; i >= 0; i--) if (L[i].n <= f) { a = L[i]; b = L[i + 1] || null; break; }
      if (!a) a = L[0];
      var k = b ? (f - a.n) / (b.n - a.n) : 0;
      m.heroes.forEach(function (h, j) {
        var x0 = h.x, y0 = h.y, mine = j === self.you, p = mine ? last.heroes[j] : a.heroes[j], q = !mine && b ? b.heroes[j] : null, base = mine ? last.n : a.n;
        h.janji = p.janji && p.janji.until > m.t ? p.janji : null;
        if (p.hidden) {
          h.seen = false; h.vx = h.vy = 0;
          if (q && !q.hidden && k > 0.5) { h.x = q.x; h.y = q.y; }
          return;
        }
        var ago = Math.max(0, (mine ? Math.max(f, base) : f) - base) * STEP;
        if (mine) self.placeMe(h, p, input);
        else if (q && !q.hidden && Math.hypot(q.x - p.x, q.y - p.y) < 60) { h.x = p.x + (q.x - p.x) * k; h.y = p.y + (q.y - p.y) * k; }
        else { h.x = p.x; h.y = p.y; }
        h.seen = p.seen; h.hp = p.hp; h.shield = p.shield; h.level = p.level;
        if (h.hp > 0 && h.max < h.hp) h.max = h.hp;
        if (p.marks !== h.mask) { h.mask = p.marks; h.effects = MARKS.filter(function (n, bit) { return p.marks & 1 << bit; }).map(function (n) { return { kind: n, left: 1, amount: 0 }; }); h.rock = !!(p.marks & 1 << 12) && !(p.marks & 1); }   // stoned, and not stunned: his own doing
        h.hold = p.hold; h.root = p.hold ? 0.1 : mine && self.stuck & 2 ? 0.1 : 0;
        h.recall = p.recall ? Math.min(D.times.recall, (h.recall || 0) + STEP) : 0;
        if (!p.dash) h.dash = null;
        else if (!h.dash) h.dash = { left: p.dash.over ? 0.3 : 0.2, slot: p.dash.slot ? 0 : undefined, over: p.dash.over };
        else h.dash.left = Math.max(0.01, h.dash.left - STEP);
        if (!(mine && h.act === 'walk')) { h.fx = Math.cos(p.face); h.fy = Math.sin(p.face); }
        if (mine && (p.act === 'stand' || p.act === 'walk') && h.hp > 0) return;   // placeMe has done it
        h.act = p.act; h.actT = p.actT + ago;
        if (Math.hypot(h.x - x0, h.y - y0) < 60) { h.vx = (h.x - x0) / STEP; h.vy = (h.y - y0) / STEP; } else h.vx = h.vy = 0;
      });
    },
    placeMe: function (h, q, input) {   // your own hero answers at once
      var move = this.moves[this.moves.length - 1], x0 = h.x, y0 = h.y, free = this.free(q);
      if (!this.pred) this.pred = { x: q.x, y: q.y };
      if (free) this.walk(this.pred, move);
      var fade = Math.hypot(this.off.x, this.off.y) > 26 ? 0.74 : 0.86;
      this.off.x *= fade; this.off.y *= fade;
      h.x = this.pred.x + this.off.x; h.y = this.pred.y + this.off.y;
      if (q.act !== 'stand' && q.act !== 'walk' || h.hp <= 0) return;
      var now = free && (input.x || input.y) ? 'walk' : q.act === 'walk' && Math.hypot(h.x - x0, h.y - y0) > 0.5 ? 'walk' : 'stand';
      if (now === 'walk' && (input.x || input.y)) { var d = Math.hypot(input.x, input.y); h.fx = input.x / d; h.fy = input.y / d; }
      if (h.act !== now) { h.act = now; h.actT = 0; } else h.actT += STEP;
    },
    between: function (list, g) {   // where something was at step g, from its last few places
      for (var i = list.length - 1; i >= 0; i--) if (list[i].n <= g) {
        var a = list[i], b = list[i + 1];
        if (!b) return a;
        var k = (g - a.n) / (b.n - a.n);
        return Math.hypot(b.x - a.x, b.y - a.y) > 60 ? a : { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, q: a.q, n: a.n };
      }
      return list[0];
    },
    placeUnits: function () {   // these come five times a second, so they are shown a little later still
      var m = this.m, g = this.f - 4.5, self = this, n = 0;
      this.units.forEach(function (u, id) {
        if (u.gone && u.gone <= self.f) { self.units.delete(id); return; }
        var p = self.between(u.list, g), q = p.q, l = u.l, hp = u.list.filter(function (o) { return o.n <= self.f; }).pop() || u.list[0];
        if (!l) l = u.l = { id: id, type: 'laskar', team: q.team, kind: q.kind, lane: 1, max: 255, act: q.act, actT: 0, effects: [] };
        l.x = p.x; l.y = p.y; l.fx = q.fx; l.hp = hp.q.hp;
        if (l.act !== q.act) { l.act = q.act; l.actT = 0; } else l.actT += STEP;
        if ((l.act === 'attack' || l.act === 'cast') && l.actT > (l.kind === 'giant' ? 2 : 1)) l.actT = 0;
        m.laskar[n++] = l;
      });
      m.laskar.length = n;
      m.camps.forEach(function (c, i) {
        var L = self.beasts[i];
        c.actT += STEP;
        if (c.up === false) { if (c.hp > 0) { c.hp = 0; c.act = 'ko'; c.actT = 0; } return; }
        if (!c.up) return;
        if (!L.length && c.home !== undefined) { c.hp = 0; c.act = 'stand'; return; }   // the night's spirits walk about: where nobody tells of one, there is none to see
        if (!L.length) { if (c.hp <= 0) { c.hp = c.max; c.x = c.hx; c.y = c.hy; c.act = D.camps[c.kind].grow ? 'sleep' : 'stand'; c.asleep = !!D.camps[c.kind].grow; c.actT = 0; } return; }
        var p = self.between(L, g), q = p.q, ran = q.actT + Math.max(0, g - p.n) * STEP;   // ran: how long he is at it by now. What we know of him is a little old
        c.x = p.x; c.y = p.y; c.fx = q.fx; c.hp = L[L.length - 1].q.hp; c.max = q.max || c.max; c.asleep = q.asleep; c.homeward = q.homeward; if (c.home !== undefined) c.rush = q.rush ? m.t + 0.4 : 0;
        if (c.act !== q.act || ran < c.actT - 0.4) { c.act = q.act; c.actT = ran; }
      });
    },
    stepZones: function () {
      var m = this.m;
      m.zones = m.zones.filter(function (z) {
        if (z.wait > 0) {
          z.wait -= STEP;
          if (z.bound) { var by = S.find(m, z.by); if (by) { z.x = by.x; z.y = by.y; } }
          if (z.wait <= 0) z.wait = z.left ? 0 : 0.001;   // it lands when the host says so
          return (z.stay = (z.stay || 0) + STEP) < 4;
        }
        z.left -= STEP;
        var home = S.find(m, z.by), its = home && home.type === 'hero' && S.kept(home, z.slot, z.part); if (its && its.follow) { z.x = home.x; z.y = home.y; if (home.hp <= 0) return false; }
        if (z.copy) M.move(z, z.vx * STEP, z.vy * STEP, 8); else S.drift(z, STEP);
        return z.left > -0.4;
      });
    },
    shoot: function (q, late) {
      var m = this.m, by = S.find(m, q.by), s;
      if (!by) return;
      if (q.code < 4 || q.code > 7) {
        var place, kind = SHOTS_OF[q.code], speed = by.type === 'guard' ? Q.guard.speed : q.code > 7 ? (Q.kinds[kind] || {}).speed : by.type === 'hero' ? S.spec(by).shot : by.type === 'tower' ? 300 : by.type === 'beast' ? D.camps[by.kind].shot : by.type === 'laskar' ? D.laskar[by.kind].shot : 0;
        if (!kind) return;
        s = { kind: kind, team: by.team, by: q.by, x: q.x, y: q.y, tx: q.x, ty: q.y, target: q.target, speed: speed || 230 };
        var t = S.find(m, q.target); if (t) { s.tx = t.x; s.ty = t.y; }
        how(s, q.how);
      } else {
        place = by.type !== 'hero' ? -1 : q.code === 7 ? S.songOf(by) : q.code - 4;   // 7: the one flying skill among those of Sekawan's friends
        var sk = place >= 0 && S.kept(by, place);
        if (!sk || sk.shape !== 'bolt') return;
        s = { kind: sk.id, team: by.team, by: q.by, slot: place, x: q.x, y: q.y, tx: Math.cos(q.face), ty: Math.sin(q.face), line: true, left: sk.range, speed: sk.speed, pierce: sk.pierce };
      }
      s.id = ++this.shotId; s.age = 0;
      m.shots.push(s);
      if (late > 0) this.fly(s, Math.min(late, 6) * STEP);
    },
    fly: function (s, dt) {
      var go = s.speed * dt, m = this.m;
      s.age += dt;
      if (s.line) { go = Math.min(go, s.left); s.x += s.tx * go; s.y += s.ty * go; s.left -= go; return s.left > 0 && !s.stop; }
      var t = S.find(m, s.target);
      if (t && t.hp > 0) { s.tx = t.x; s.ty = t.y; }
      var dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy);
      if (d <= go + 4 || s.age > 2) return false;
      s.x += dx / d * go; s.y += dy / d * go;
      return true;
    },
    stepShots: function () { var self = this; this.m.shots = this.m.shots.filter(function (s) { return self.fly(s, STEP); }); },
    // what is due now. Things you did or felt come at once, the rest when the screen gets there
    happen: function () {
      var id = this.id, f = this.f, now = [], later = [], self = this;
      this.due.forEach(function (d) {
        var e = d.e || d.hit || d.shot, own = e.by === id || e.who === id || e.from === id || e.target === id;
        (own || d.n <= f ? now : later).push(d);
      });
      this.due = later;
      now.sort(function (a, b) { return a.n - b.n; });
      now.forEach(function (d) {
        var late = f - d.n;
        if (d.shot) { if (late < 20) self.shoot(d.shot, late); return; }
        if (d.hit) {
          var t = S.find(self.m, d.hit.target);
          // Guests see hits but do not receive the camp's target. Remember only an observed fight.
          var from = S.find(self.m, d.hit.from), beast = t && t.type === 'beast' ? t : from && from.type === 'beast' ? from : null;
          var hero = beast === t ? from : t;
          if (beast && hero && hero.type === 'hero' && late < 45) {
            beast.fighting = hero.team;
            beast.fightingUntil = self.m.t + 2;
          }
          if (t && late < 45) self.emit(Object.assign({ type: 'hit' }, d.hit, { x: Math.round(t.x), y: Math.round(t.y) }));
          return;
        }
        self.note(d.e, late);
      });
    },
    emit: function (e) { var m = this.m, q = Object.assign({}, e); q.id = ++m.lastEvent; q.t = m.t; m.events.push(q); },
    note: function (e, late) {   // one event: first what it changes here, then for the scene to show
      var m = this.m, who = e.who ? S.find(m, e.who) : null, known = !e.who || !!who, stale = late > 60;
      switch (e.type) {
        case 'zone': if (e.z && D.heroes && Number.isFinite(e.z.x + e.z.y) && S.find(m, e.z.by)) { m.zones.push(e.z); } return;
        case 'zoneEnd': m.zones = m.zones.filter(function (z) { return z.id !== e.id; }); return;
        case 'burst': m.shots.forEach(function (s) { if (s.line && s.by === e.by && s.kind === e.kind && !s.pierce) s.stop = true; }); break;
        case 'ko':
          if (!who || who.type !== 'hero') return;
          who.back = e.back; who.hp = 0; e.recap = Array.isArray(e.recap) ? e.recap : []; stale = false;
          var by = m.heroes[e.by - 1], run = Array.isArray(e.run) && by ? e.run.filter(function (id) { return m.heroes[id - 1]; }).slice(0, D.ko.run) : [];
          if (run.length > 1) { e.run = run; by.most = Math.max(by.most, run.length); } else delete e.run;
          if (!e.run || !(e.bonus > 0 && e.bonus < 1000)) delete e.bonus;   // an older host pays none
          who.bridge = null;
          if (who === this.me) { this.downN = Math.max(this.downN, (this.snapN || 0) + 1); if (this.serverMe) this.serverMe.hp = 0; }
          break;
        case 'back': if (who === this.me) { this.pred = this.serverMe ? { x: this.serverMe.x, y: this.serverMe.y } : null; this.off = { x: 0, y: 0 }; } stale = false; break;
        case 'janjiLand': case 'home': if (who === this.me) this.off = { x: 0, y: 0 }; break;
        case 'mark': if (!who || who.type !== 'hero' || !Number.isFinite(e.x + e.y)) return; e.ago = Math.max(0, late) * STEP; stale = e.ago > D.times.mark + D.times.cool; break;
        case 'offer': if (!who || who.type !== 'hero' || who.team !== e.team) return; e.last = (e.last || Q.call.answer) - Math.max(0, late) * STEP; stale = e.last < 0.5; if (who === this.me && !stale) who.bridge = { t: m.t, yes: false, lift: 0 }; break;
        case 'reply': if (!who || who.type !== 'hero' || who.team !== e.team) return; if (who === this.me) { if (e.yes && who.bridge) who.bridge.yes = true; else who.bridge = null; } stale = false; break;
        case 'lift': case 'arrive': case 'landed': if (!who || who.type !== 'hero' || who.team !== e.team || !Number.isFinite(e.x + e.y) || e.type === 'lift' && !Number.isFinite(e.tx + e.ty)) return; if (e.type === 'landed' && who === this.me) { who.bridge = null; this.off = { x: 0, y: 0 }; } break;
        case 'dusk': m.dusk = true; break;
        case 'soon': if (!D.camps[e.kind]) return; if (D.camps[e.kind].boss) S.become(m, e.kind); m.camps.forEach(function (c) { if (c.kind === e.kind) { c.warned = true; c.back = m.t + D.warn; } }); break;
        case 'bossCast':
          if (!who || who.type !== 'hero' || !Number.isFinite(e.x + e.y) || D.bosses.indexOf(e.kind) < 0) return;
          if (m.boon[who.team] === e.kind) who.bossSpent = true;
          break;
        case 'cleared': if (!D.camps[e.kind]) return; if (D.camps[e.kind].boon && (e.team === 0 || e.team === 1)) S.awardBoss(m, e.team, e.kind, m.t + D.cheer.last - Math.max(0, late) * STEP); m.camps.forEach(function (c) { if (c.kind === e.kind && D.camps[c.kind].court !== undefined) c.warned = false; }); break;
        case 'ping': if (!D.pings[e.kind] || !who) return; m.pings = m.pings.filter(function (p) { return p.by !== e.who; }); m.pings.push({ id: 0, kind: e.kind, team: e.team, by: e.who, x: e.x, y: e.y, t: m.t }); break;
        case 'cast': if (!who || who.type !== 'hero' || !(e.slot >= 0 && e.slot <= 2) || e.as !== undefined && !(S.mates(who) && [0, 1, 2].indexOf(e.as) >= 0)) return; break;
        case 'swap': if (!who || who.type !== 'hero' || !S.mates(who) || [0, 1, 2].indexOf(e.to) < 0 || !Number.isFinite(e.x + e.y)) return; who.who = e.to; who.whoN = this.f - late; break;
        case 'wave': m.waves = 1; break;
        case 'spell': if (!D.spells[e.spell] || e.tx !== undefined && !Number.isFinite(e.tx + e.ty)) return; break;
        case 'whirled': if (!who || !who.effects || !(e.last > 0 && e.last < 3) || !Number.isFinite(e.x + e.y)) return; break;
        case 'tied': case 'parried': case 'gift': case 'bloom': case 'dazed': case 'spooked': case 'rescued': if (!who || who.type !== 'hero' || !Number.isFinite(e.x + e.y)) return; break;
        case 'finisher': case 'rose': if (!who || who.type !== 'hero') return; break;
        case 'trial': if (!who || who !== this.me || !Number.isInteger(e.game) || !Number.isFinite(e.seed) || !(e.stage >= 0 && e.stage < D.rise.most)) return; break;
        case 'buy': case 'sell': if (!D.items[e.item]) return; break;
        case 'order': if (!who || who.type !== 'leader' || e.team !== who.team || e.do === 'build' && !Q.kinds[e.kind] || e.do === 'send' && !Q.send[e.kind]) return; break;
        case 'food':
          if (!who || who.type !== 'leader' || e.team !== who.team || !Number.isFinite(e.x + e.y + e.sx + e.sy) || !Array.isArray(e.items)) return;
          e.items = e.items.filter(function (q) { return Array.isArray(q) && q.length === 4 && q.every(Number.isFinite) && q[3] > 0 && q[3] < 5; }).slice(0, Q.feed.n);
          C.dish(m, e, m.t - Math.max(0, late) * STEP); break;
        case 'shout': case 'treat': case 'shrug':   // the crowd and the hero whom they call
          if (!who || !caught(m, e.team, e.who, e.on) || !Number.isInteger(e.n)) return;
          var since = m.t - Math.max(0, late) * STEP; m.crowd[e.team] = e.type === 'shout' && e.help ? { who: e.who, on: e.on, t: since, until: since + D.crowd.wait } : null;
          if (e.type !== 'treat') break;
          if (!Number.isFinite(e.x + e.y + e.sx + e.sy) || !Array.isArray(e.items)) return;
          e.items = e.items.filter(function (q) { return Array.isArray(q) && q.length === 4 && q.every(Number.isFinite) && q[3] > 0 && q[3] < 5; }).slice(0, 1);
          C.dish(m, e, since); break;
        case 'eat': m.food = m.food.filter(function (q) { return q.id !== e.food; }); if (!who || who.type !== 'hero' || !Number.isFinite(e.x + e.y + e.amount)) return; break;
        case 'rush': if (!who || who.type !== 'leader' || e.team !== who.team || !Array.isArray(e.on) || !D.camps[e.kind]) return; e.on = e.on.filter(function (id) { return !!m.heroes[id - 1]; }); break;
        case 'earn': if (!who || who.type !== 'leader' || !Number.isFinite(e.amount + e.x + e.y)) return; break;
        case 'armour': if (!m.towers.some(function (t) { return t.id === e.tower && t.armourMax && t.team === e.team; })) return; break;
        case 'post': if (!m.leaders[e.team] || !Q.kinds[e.kind] || !(e.lane >= 0 && e.lane <= 2)) return; break;
      }
      if (known && !stale) this.emit(e);
    },
    end: function () {
      var m = this.m, r = this.over;
      this.over = null;
      r.heroes.forEach(function (v, i) { var h = m.heroes[i]; STATE.forEach(function (k, n) { if (Number.isFinite(v[n])) h[k] = v[n]; }); var got = v[STATE.length], level = v[STATE.length + 1], earned = v[STATE.length + 2]; h.earned = Number.isFinite(earned) ? earned : 0; if (Array.isArray(got) && Array.isArray(level)) { h.items = got.filter(function (id) { return D.items[id]; }); h.tiers = h.items.map(function (id, n) { return clamp(level[n] | 0, 1, D.tiers.length); }); } });
      if (Array.isArray(r.towers)) r.towers.forEach(function (hp, i) { if (m.towers[i]) m.towers[i].hp = hp; }); if (Array.isArray(r.armour)) r.armour.forEach(function (v, i) { if (m.towers[i] && Number.isFinite(v)) m.towers[i].armour = v; });
      if (Array.isArray(r.leaders)) r.leaders.forEach(function (v, i) { var L = m.leaders[i]; if (L && Array.isArray(v)) LEAD.forEach(function (k, n) { if (Number.isFinite(v[n])) L[k] = v[n]; }); });
      m.t = r.n * STEP; m.winner = r.winner === 0 || r.winner === 1 ? r.winner : -1; m.reason = String(r.reason); m.phase = 'done';
      this.emit({ type: 'end', winner: m.winner, reason: m.reason });
    }
  };

  // ------------------------------------------------------------------ the host's note of one guest: their last input, and what they still want
  function Hand() { this.n = -1; this.x = this.y = 0; this.attack = false; this.taps = this.tapsSeen = 0; this.target = 0; this.cast = this.spell = this.recall = null; this.castId = this.spellId = this.recallId = -1; this.asks = []; }
  Hand.prototype = {
    take: function (q, t, feed) {
      if (!q) return false;
      if (q.cast && q.cast.id !== this.castId) { this.castId = q.cast.id; this.cast = { slot: q.cast.slot, ax: q.cast.ax, ay: q.cast.ay, target: q.cast.target, until: t + 0.45 }; }
      else if (q.cast && this.cast) { this.cast.ax = q.cast.ax; this.cast.ay = q.cast.ay; this.cast.until = t + 0.35; }
      if (q.spell && q.spell !== this.spellId) { this.spellId = q.spell; this.spell = { until: t + 0.35 }; }
      if (q.recall && q.recall !== this.recallId) { this.recallId = q.recall; this.recall = true; }
      if (this.n >= 0 && !newer(q.n, this.n)) return true;   // an old packet: its presses count, its walking does not
      this.n = q.n; this.x = q.x; this.y = q.y; this.attack = q.attack; this.target = q.target;
      if (q.stop) { this.stop = true; this.taps = 0; }
      var fresh = q.taps - this.tapsSeen & 15; this.tapsSeen = q.taps;
      if (fresh < 9 && (!q.stop || q.attack)) this.taps = Math.min(3, this.taps + fresh);
      if (feed) { feed.ack = q.n; feed.age = 0; feed.roam = q.watch === ROAM; if (q.watch < 10 && feed.team && feed.team(q.watch)) feed.watch = q.watch; }
      return true;
    },
    ask: function (a) { if (a && typeof a === 'object' && this.asks.length < 8) this.asks.push({ buy: a.buy, tier: a.tier, sell: a.sell, ping: a.ping, rise: a.rise, answer: a.answer, swap: a.swap, bossPower: a.bossPower === true, order: a.order }); },
    order: function () { var a = this.asks.shift(); return a && a.order || null; },   // a Commander's next one. The rules make it safe
    input: function (h, t) {   // what to give the match this step
      var a = this.asks.shift() || {}, out = { x: this.x, y: this.y, attack: this.attack, taps: this.taps, target: this.target, cast: null, spell: false, recall: !!this.recall, buy: a.buy, tier: a.tier, sell: a.sell, ping: a.ping, rise: a.rise, answer: a.answer, swap: a.swap, bossPower: a.bossPower }, busy = h.hp <= 0 || h.root > 0 || S.effect(h, 'stun');
      if (this.stop) { out.stop = true; this.stop = false; }
      this.recall = null; this.taps = 0;
      if (this.cast) {
        out.cast = this.cast;
        if (this.cast.slot === S.FUSE || t > this.cast.until || h.hp <= 0 || !busy && h.cds[this.cast.slot] <= STEP) this.cast = null;
      }
      if (this.spell) { out.spell = true; if (t > this.spell.until || h.hp <= 0 || !busy && !h.dash && h.spellCd <= STEP) this.spell = null; }
      return out;
    },
    rest: function () { this.x = this.y = this.taps = 0; this.attack = this.stop = false; this.cast = this.spell = this.recall = null; this.asks.length = 0; }
  };

  function caught(m, team, who, on) { var h = m.heroes[who - 1]; return (team === 0 || team === 1) && !!h && h.team === team && LC.MobaCrowd.SEATS[team].indexOf(on) >= 0; }   // one of their own, from one of their own stands

  // the beginning in the middle of a match, as it came over the line, made safe. undefined: it is not one
  function safeResume(q) {
    function text(v) { return typeof v === 'string' ? v.slice(0, 12) : ''; }
    if (!q || typeof q !== 'object' || !Number.isFinite(q.n) || !Array.isArray(q.back) || q.back.length !== 10 || !Array.isArray(q.camps) || !Array.isArray(q.zones) || !Array.isArray(q.cheer)) return undefined;
    return { n: q.n, dusk: !!q.dusk, cheer: [+q.cheer[0] || 0, +q.cheer[1] || 0], spent: Array.isArray(q.spent) ? q.spent.slice(0, 10).map(Boolean) : [], boon: Array.isArray(q.boon) ? [text(q.boon[0]), text(q.boon[1])] : ['', ''], boss: text(q.boss), back: q.back.map(function (v) { return +v || 0; }), camps: q.camps.map(function (c) { return Array.isArray(c) ? c : [null, false]; }), zones: q.zones.filter(function (z) { return z && Number.isFinite(z.x + z.y) && z.by; }), asked: Array.isArray(q.asked) ? q.asked.slice(0, 10).map(function (v) { return Math.max(0, Math.min(D.command.call.answer, +v || 0)); }) : undefined, called: Array.isArray(q.called) ? q.called.slice(0, 2) : undefined, food: Array.isArray(q.food) ? q.food.slice(0, 20) : undefined, crowd: Array.isArray(q.crowd) ? q.crowd.slice(0, 2) : undefined };
  }

  LC.MobaWire = { safeResume: safeResume, Feed: Feed, Mirror: Mirror, Hand: Hand, packInput: packInput, readInput: readInput, readSnapshot: readSnapshot, NEAR: NEAR, ROAM: ROAM };
})(window.LC);
