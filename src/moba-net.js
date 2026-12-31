/* Lima Pendekar with friends: private rooms by code, for 1 to 12 people: ten heroes and the two Commanders. It uses the same PeerJS service as the duel and
 * the farm, with its own prefix and version, so none of the three can be mistaken for another.
 *
 * Every guest has two connections to the host: one for words (JSON, in order: the room, news, purchases) and one for
 * the match itself (bytes, in any order: see moba-wire.js). The host's game runs the match for everyone.
 *
 *   guest -> host : hello{v,name,hero,mix,aura,job,spell,lead,phone,fc,token,mvp} · pick{hero,mix,aura,job,spell,lead} · mvp{c} · do{a} · bye         and input packets
 *   host -> guest : no{why} · room{you,token,code,mode,level,phase,people} · start{seed,heroes,leaders,you,lead,level,resume} · e{l} · end{r}
 *                   say{text} · wait{on} · stop{why} · bye{why} · clip{i,of,d}: a part of the replay                                             and snapshots  */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, W = LC.MobaWire;
  var PREFIX = 'littlecreature-moba-', ALPHABET = 'ACDEFHJKLMNPRTUVWXY3469', VERSION = 34, MAX = 12, FIVE = 5, SEAT = 'littleCreature.mobaSeat';
  var SILENT = 5, AWAY = 90, WAIT = 60, FULL = 16384;   // seconds until a bot helps, until a place is given up, until everyone stops waiting for the host; bytes waiting before a snapshot is skipped
  function now() { return performance.now() / 1000; }
  // no pairs that look alike in the game's letters: 2 and Z, 5 and S, 8 and B, 6 and G, O and Q and 0, 7 and I and 1
  function letters(n) { var s = ''; for (var i = 0; i < n; i++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]; return s; }
  function text(v, n) { return typeof v === 'string' ? v.slice(0, n) : ''; }
  function send(c, message) { try { if (c && c.open) c.send(message); } catch (e) { /* closing */ } }
  function shut(c) { try { if (c) c.close(); } catch (e) { /* closed already */ } }
  function lastSeat() { try { var s = JSON.parse(sessionStorage.getItem(SEAT)); return s && Date.now() - s.at < 15 * 60e3 && typeof s.code === 'string' && typeof s.token === 'string' ? s : null; } catch (e) { return null; } }   // for coming back after the page was closed by accident
  function forget() { try { sessionStorage.removeItem(SEAT); } catch (e) { /* nothing kept */ } }
  function badges(q) { return LC.MobaBadges ? LC.MobaBadges.clean(q) : null; }   // the MVP badges that somebody shows, made safe. null: an older version
  function myBadges() { return LC.MobaBadges ? LC.MobaBadges.card() : null; }
  // what one person chose, made safe
  function choice(q) {
    q = q && typeof q === 'object' ? q : {};
    var mix = LC.MobaOwn.clean(q.mix), hero = mix ? LC.MobaOwn.kind(mix) : Object.prototype.hasOwnProperty.call(D.heroes, q.hero) && D.heroes[q.hero].hp ? q.hero : 'badang', H = mix ? LC.MobaOwn.spec(mix) : D.heroes[hero];
    return { hero: hero, mix: mix, aura: LC.MobaOwn.style(q.aura), job: D.jobOrder.indexOf(q.job) >= 0 ? q.job : H.job, spell: D.spellOrder.indexOf(q.spell) >= 0 ? q.spell : H.spell, lead: q.lead === true };   // mix: a hero of their own, and hero is then the one it looks like. aura: its look. lead: the team's Commander. The hero is kept, for when they change back
  }

  // me: { name, hero, job, spell, lead, phone }. hooks: ready(code) or joined(), and error(message) until the room is open.
  // Afterwards the screen sets room.ui: changed(), start(info), notice(text), say(text), over(why)
  function openRoom(role, code, me, hooks) {
    var hosting = role === 'host', peer = null, conn = null, raw = null, guests = [], waiting = new Set(), timers = new Set(), nextId = 2, seed = 0, closed = false, opened = false;
    var feed = null, match = null, mirror = null, info = null, lastHeard = 0, lastStep = 0, lostAt = 0, tryAt = 0, hostAway = 0, hiddenAt = 0, token = '', told = '', failed = false, reelN = 0, parts = [];
    var room = { role: role, code: code || '', phase: 'open', mode: 'together', level: ['easy', 'normal', 'hard'].indexOf(me.level) >= 0 ? me.level : 'normal', people: [], me: 1, ui: null, hosting: hosting, running: null, ended: '', clips: null, reelComing: false };   // running and ended: for a screen that opens after the news came
    function ui(what, a) { if (room.ui && room.ui[what]) room.ui[what](a); }
    function later(f, ms) { var t = setTimeout(function () { timers.delete(t); if (!closed) f(); }, ms); timers.add(t); return t; }
    function person(id) { return room.people.find(function (p) { return p.id === id; }) || null; }
    room.mine = function () { return person(room.me); };
    room.host = function () { return person(1); };
    room.takenBy = function (hero) {   // the teammate who already has this hero. Mixed heroes are never taken, and take nobody
      var my = room.mine();
      return my && room.people.find(function (p) { return p.id !== my.id && p.team === my.team && !p.lead && !p.mix && p.hero === hero; }) || null;
    };
    room.heroes = function (team) { return room.people.filter(function (p) { return p.team === team && !p.lead; }); };
    room.chief = function (team) { return room.people.find(function (p) { return p.team === team && p.lead; }) || null; };   // the friend who is this team's Commander
    function trouble(p, c) {   // why this person cannot have what they chose, or ''
      var L = room.chief(p.team), mates = room.heroes(p.team).filter(function (o) { return o !== p; });
      if (c.lead) return L && L !== p ? L.name + ' is your Commander already' : '';
      if (mates.length >= FIVE) return 'Your team has five heroes already';
      return !c.mix && mates.some(function (o) { return !o.mix && o.hero === c.hero; }) ? 'A teammate already has ' + D.heroes[c.hero].short : '';
    }

    // ------------------------------------------------------------------ the host's list of people
    function settle() {   // at most five heroes and one Commander in a team, and no hero twice in a team
      room.people.forEach(function (p) { if (!p.asked) p.lead = false; });   // who commands only because there was no room for a sixth hero: perhaps there is now
      if (room.people.length > FIVE + 1 && room.mode === 'together') { room.mode = 'split'; room.people.forEach(function (p, i) { p.team = i % 2; }); }
      if (room.mode === 'together') room.people.forEach(function (p) { p.team = 0; });
      [0, 1].forEach(function (team) { room.people.filter(function (p) { return p.team === team && p.lead; }).slice(1).forEach(function (p) { p.lead = p.asked = false; }); });
      [0, 1].forEach(function (team) {   // one hero too many: to the other team, or to a Commander's place that is free
        room.heroes(team).slice(FIVE).forEach(function (p) {
          var two = room.mode === 'split';
          if (two && room.heroes(1 - team).length < FIVE) p.team = 1 - team;
          else if (!room.chief(team)) p.lead = true;
          else if (two && !room.chief(1 - team)) { p.team = 1 - team; p.lead = true; }
        });
      });
      [0, 1].forEach(function (team) {
        var used = {};
        room.heroes(team).forEach(function (p) {
          if (p.mix) return;
          if (used[p.hero]) {
            var free = D.order.filter(function (k) { return D.heroes[k].hp && !used[k] && !room.heroes(team).some(function (o) { return o !== p && !o.mix && o.hero === k; }); });
            p.hero = free.find(function (k) { return D.heroes[k].job === p.job; }) || free[0]; p.spell = D.heroes[p.hero].spell;
          }
          used[p.hero] = 1;
        });
      });
      room.people.forEach(function (p) {
        if (p.lead && !p.asked && !p.moved) later(function () { if (p.lead && !p.asked && room.phase === 'open') announce('Five heroes already, so ' + p.name + ' is the Commander'); }, 1500);
        p.moved = p.lead && !p.asked;
      });
    }
    function take(p, c) { Object.assign(p, c); p.asked = c.lead; }
    function card(p) { return { id: p.id, name: p.name, hero: p.hero, mix: p.mix, aura: p.aura, job: p.job, spell: p.spell, lead: p.lead, team: p.team, phone: p.phone, ready: p.ready, mvp: p.mvp }; }
    function tell() {   // everyone sees the same room
      settle();
      var people = room.people.map(card);
      guests.forEach(function (g) { send(g.conn, { t: 'room', you: g.id, token: g.token, code: room.code, mode: room.mode, level: room.level, phase: room.phase, people: people, fc: LC.Friends ? LC.Friends.code() : '' }); });
      ui('changed');
    }
    function all(message) { guests.forEach(function (g) { send(g.conn, message); }); }
    room.pick = function (q) {
      var c = choice(q), my = room.mine(), why = my ? trouble(my, c) : '';
      if (why) ui('say', why); else if (my) take(my, c);
      if (hosting) tell(); else { if (!why) send(conn, { t: 'pick', hero: c.hero, mix: c.mix, aura: c.aura, job: c.job, spell: c.spell, lead: c.lead }); ui('changed'); }
    };
    room.show = function (c) {   // my badges changed: everyone in the room sees it
      var my = room.mine(); if (closed || !my) return;
      my.mvp = badges(c);
      if (hosting) tell(); else { send(conn, { t: 'mvp', c: c }); ui('changed'); }
    };
    room.setMode = function (mode) {
      if (!hosting || room.phase !== 'open' || room.mode === mode) return;
      room.mode = mode;
      if (mode === 'split') room.people.forEach(function (p, i) { p.team = i % 2; });
      tell();
    };
    room.setLevel = function (level) { if (hosting) { room.level = level; tell(); } };
    room.move = function (id) {   // to the other team
      var p = person(id);
      if (!hosting || room.phase !== 'open' || !p) return false;
      var other = room.chief(1 - p.team);
      if (!p.lead && room.heroes(1 - p.team).length >= FIVE) return false;
      if (p.lead && other) other.team = p.team;   // the two Commanders change places
      room.mode = 'split'; p.team = 1 - p.team; tell();
      return true;
    };
    room.waitingFor = function () { return room.people.filter(function (p) { return !p.ready; }); };
    room.start = function () {
      if (!hosting || room.phase === 'play' || room.waitingFor().length) return false;
      settle();
      seed = 1 + Math.floor(Math.random() * 1e6);
      var leaders = [0, 1].map(function (team) { var p = room.chief(team); return p ? { name: p.name, bot: false, p: p.id } : { name: D.command.names[team], bot: true }; });
      var heroes = LC.MobaBots.roster(room.people.filter(function (p) { return !p.lead; }).map(function (p) { return { kind: p.hero, mix: p.mix, aura: p.aura, team: p.team, job: p.job, name: p.name, spell: p.spell, p: p.id }; }), seed, leaders);
      function place(list, id) { return list.findIndex(function (h) { return h.p === id; }); }   // -1: not one of these
      room.phase = 'play'; info = { seed: seed, heroes: heroes, leaders: leaders, level: room.level };
      guests.forEach(function (g) { g.i = place(heroes, g.id); g.lead = place(leaders, g.id); g.heard = now(); g.away = g.gone = false; g.hand = new W.Hand(); send(g.conn, Object.assign({ t: 'start', you: g.i, lead: g.lead }, info)); });
      ui('start', Object.assign({ you: place(heroes, 1), lead: place(leaders, 1) }, info));
      return true;
    };

    // ------------------------------------------------------------------ the host's match
    room.begin = function (m) { match = m; feed = new W.Feed(m); guests.forEach(seat); };
    function seat(g) {
      g.feed = feed.join(g.i, g.lead);
      if (g.i >= 0) g.feed.team = function (i) { return !!match && !!match.heroes[i] && match.heroes[i].team === match.heroes[g.i].team; };
    }
    function name(g) { var p = person(g.id); return p ? p.name : 'A friend'; }
    function announce(text) { all({ t: 'say', text: text }); ui('say', text); }
    room.before = function (m, inputs, orders) {
      var t = now();
      guests.forEach(function (g) {
        var lead = g.lead >= 0, h = lead ? m.leaders[g.lead] : m.heroes[g.i], quiet = g.left || t - g.heard > SILENT;
        if (!h) return;
        if (quiet && !h.bot) { h.bot = true; g.away = true; g.hand.rest(); if (!g.left) announce(name(g) + ' is away. A bot takes over'); }
        else if (!quiet && h.bot) { h.bot = false; g.away = false; announce(name(g) + ' is back'); }
        if (g.gone && t - g.gone > AWAY) g.left = true;
        if (h.bot) return;
        if (lead) orders[g.lead] = g.hand.order(); else inputs[g.i] = g.hand.input(h, m.t);
      });
    };
    room.after = function (m) {
      feed.look();
      guests.forEach(function (g, k) {
        if (g.left || g.gone || !g.feed || (m.n + k & 1) && m.phase === 'play') return;
        var news = feed.news(g.feed);
        if (news.length) send(g.conn, { t: 'e', l: news });
        if (!g.raw || !g.raw.open || g.raw.dataChannel && g.raw.dataChannel.bufferedAmount > FULL) return;   // a slow line: skip this one rather than fall behind
        send(g.raw, feed.pack(g.feed));
      });
      if (m.phase === 'done') { room.phase = 'done'; all({ t: 'end', r: feed.result(), reel: 1 }); }
    };
    // the replay for everyone else, right after the end. Nobody is playing now, but a slow line still gets it a piece at a time
    room.showClips = function (clips) {
      var R = LC.MobaReplay, turn = ++reelN;
      if (!hosting || !guests.length) return;
      (clips.length ? R.squeeze(R.pack(clips)) : Promise.resolve(null)).then(function (data) {
        var parts = data ? R.toText(data, 9000) : [];
        guests.forEach(function (g) {
          (function next(i) {
            if (closed || turn !== reelN || g.left || g.gone || i >= Math.max(1, parts.length)) return;
            var line = g.conn && g.conn.dataChannel;
            if (line && line.bufferedAmount > 6e4) { later(function () { next(i); }, 60); return; }
            send(g.conn, { t: 'clip', i: i, of: parts.length, d: parts[i] || '' }); next(i + 1);
          })(0);
        });
      });
    };
    room.again = function () {   // back to the room, with everyone who is still here
      if (!hosting) return;
      guests.filter(function (g) { return g.left || g.gone; }).forEach(drop);
      room.phase = 'open'; match = feed = null; info = null; reelN++;
      tell();
    };
    function drop(g) { guests = guests.filter(function (q) { return q !== g; }); room.people = room.people.filter(function (p) { return p.id !== g.id; }); shut(g.conn); shut(g.raw); }
    function stop(why) { if (room.phase !== 'play') return; room.phase = 'done'; all({ t: 'stop', why: why }); ui('over', why); }

    // someone knocks
    function knock(c) {
      if (c.metadata && typeof c.metadata === 'object' && c.metadata.raw) { linkRaw(c); return; }
      waiting.add(c);
      var out = setTimeout(function () { if (waiting.delete(c)) shut(c); }, 7000), g = null;
      function gone() {
        clearTimeout(out); waiting.delete(c);
        if (!g || g.conn !== c || closed) return;
        if (room.phase === 'play') { g.gone = now(); g.heard = Math.min(g.heard, now() - SILENT); return; }
        var who = name(g); drop(g); tell(); ui('say', who + ' left');
      }
      c.on('close', gone); c.on('error', gone);
      c.on('data', function (q) {
        if (closed || !q || typeof q !== 'object') return;
        if (!g) {
          if (q.t !== 'hello') return;
          clearTimeout(out); waiting.delete(c);
          var old = q.token && guests.find(function (o) { return o.token === q.token && !o.left; });
          var why = q.v !== VERSION ? 'Everyone needs the latest version of the game.' : old ? '' : room.phase !== 'open' ? 'They are playing right now. Try again after the match.' : room.people.length >= MAX ? 'That room is full.' : '';
          if (why) { send(c, { t: 'no', why: why }); setTimeout(function () { shut(c); }, 400); return; }
          if (old) {   // back again, to the same place
            g = old; var was = g.conn; g.conn = c; g.gone = 0; g.heard = now(); shut(was);
            tell();
            if (room.phase === 'play' && match) { if (g.feed) feed.leave(g.feed); g.hand = new W.Hand(); seat(g); send(c, Object.assign({ t: 'start', you: g.i, lead: g.lead, resume: feed.resume() }, info)); }
            return;
          }
          g = { id: nextId++, token: letters(16), conn: c, raw: null, heard: now(), hand: new W.Hand(), gone: 0, left: false };
          guests.push(g);
          var p = Object.assign({ id: g.id, name: LC.Net.cleanName(q.name) || 'Friend', team: 0, phone: q.phone === true, ready: false, mvp: badges(q.mvp) }, choice(q));
          if (p.lead) p.lead = p.asked = !room.chief(0) || room.mode === 'split' && !room.chief(1);   // a Commander the last time, and now too, if that place is free
          if (room.mode === 'split') {
            var few = room.people.filter(function (o) { return o.team === 0; }).length <= room.people.filter(function (o) { return o.team === 1; }).length ? 0 : 1;
            p.team = p.lead && room.chief(few) ? 1 - few : few;
          }
          room.people.push(p);
          if (LC.Friends && q.fc) LC.Friends.met(q.fc, p.name);
          tell(); ui('say', p.name + ' is here');
          return;
        }
        if (g.conn !== c) return;
        if (q.t === 'pick' && room.phase !== 'play') {
          var me = person(g.id), w = choice(q);
          var no = me ? trouble(me, w) : '';
          if (no) send(c, { t: 'say', text: no }); else if (me) take(me, w);
          tell();
        } else if (q.t === 'mvp') { var it = person(g.id), c0 = badges(q.c); if (it && c0 && JSON.stringify(c0) !== JSON.stringify(it.mvp)) { it.mvp = c0; tell(); } }
        else if (q.t === 'do' && room.phase === 'play') g.hand.ask(q.a);
        else if (q.t === 'bye') {
          var who = name(g);
          if (room.phase === 'play') { g.left = true; g.gone = now(); announce(who + ' left. A bot takes over'); shut(c); } else { drop(g); tell(); ui('say', who + ' left'); }
        }
      });
    }
    function linkRaw(c) {
      var g = guests.find(function (o) { return o.token === c.metadata.token && !o.left; });
      if (!g) { shut(c); return; }
      function ready() { if (g.raw && g.raw !== c) shut(g.raw); g.raw = c; var p = person(g.id); if (p && !p.ready) { p.ready = true; tell(); } }
      if (c.open) ready(); else c.on('open', ready);
      c.on('data', function (b) {
        if (closed || g.raw !== c || !(b instanceof ArrayBuffer) || b.byteLength > 64) return;
        if (g.hand.take(W.readInput(b), match ? match.t : 0, g.feed)) g.heard = now();
      });
      c.on('error', function () { /* the other connection decides */ });
    }

    // ------------------------------------------------------------------ the guest
    function hello(c) { send(c, { t: 'hello', v: VERSION, name: me.name, hero: me.hero, mix: me.mix, aura: me.aura, job: me.job, spell: me.spell, lead: !!me.lead, phone: !!me.phone, fc: LC.Friends ? LC.Friends.code() : '', token: token, mvp: myBadges() }); }
    function reach() {   // to the host, for the first time or again
      var c;
      try { c = peer.connect(PREFIX + room.code, { reliable: true, serialization: 'json' }); } catch (e) { return; }
      if (!c) return;
      var mineNow = conn = c;
      c.on('open', function () { if (conn === mineNow && !closed) hello(c); else shut(c); });
      c.on('data', function (q) { if (!closed && conn === mineNow && q && typeof q === 'object') hear(q); });
      c.on('close', function () { if (conn === mineNow) lost(); }); c.on('error', function () { if (conn === mineNow) lost(); });
    }
    function openRaw() {
      var c;
      try { c = peer.connect(PREFIX + room.code, { reliable: false, serialization: 'raw', metadata: { raw: 1, token: token } }); } catch (e) { return; }
      if (!c) return;
      shut(raw); raw = c;
      later(function () { if (raw === c && !c.open) openRaw(); }, 7000);   // it did not get through: again
      c.on('data', function (b) { if (closed || raw !== c || !mirror || !(b instanceof ArrayBuffer)) return; if (mirror.take(b, now())) { lastHeard = now(); lostAt = 0; } });
      c.on('error', function () { /* the other connection decides */ });
    }
    function hear(q) {
      lastHeard = now(); lostAt = 0;
      switch (q.t) {
        case 'no': if (!opened) fail(text(q.why, 120) || 'The room said no.'); else over('Your place in the match went to a bot.'); return;
        case 'room': {
          if (!Array.isArray(q.people)) return;
          room.people = q.people.slice(0, MAX).filter(function (p) { return p && typeof p === 'object'; }).map(function (p) { return Object.assign({ id: p.id | 0, name: LC.Net.cleanName(p.name) || 'Friend', team: p.team ? 1 : 0, phone: !!p.phone, ready: !!p.ready, mvp: badges(p.mvp) }, choice(p)); });
          room.me = q.you | 0; room.mode = q.mode === 'split' ? 'split' : 'together'; room.level = LC.MobaBots.levels.indexOf(q.level) >= 0 ? q.level : 'normal';
          if (typeof q.token === 'string' && q.token !== token) { token = q.token.slice(0, 32); keep(); }
          if (!opened) stopTimers();
          if (!raw) openRaw();
          var back = room.phase !== 'open' && q.phase === 'open';
          if (q.phase === 'open' || !mirror) room.phase = q.phase === 'play' || q.phase === 'done' ? q.phase : 'open';
          if (back) { mirror = room.running = null; hostAway = 0; notice(''); }
          if (!opened) { opened = true; var host = room.host(); if (hooks.joined) hooks.joined(room); if (LC.Friends && host && q.fc) LC.Friends.met(q.fc, host.name); }
          ui('changed');
          return;
        }
        case 'start': {
          var ok = [[q.heroes, 10], [q.leaders, 2]].every(function (v) { return Array.isArray(v[0]) && v[0].length === v[1] && v[0].every(function (h) { return h && typeof h === 'object'; }); }) && Number.isFinite(q.seed);
          if (!ok) return;
          if (q.resume) openRaw();   // the bytes need a new line as well
          var start = { seed: q.seed, you: q.you | 0, lead: q.lead === 0 || q.lead === 1 ? q.lead : -1, leaders: q.leaders.map(function (v, i) { return { name: !v.bot && LC.Net.cleanName(v.name) || D.command.names[i], bot: !!v.bot }; }), level: LC.MobaBots.levels.indexOf(q.level) >= 0 ? q.level : 'normal', resume: W.safeResume(q.resume), heroes: q.heroes.map(function (h) { return { kind: Object.prototype.hasOwnProperty.call(D.heroes, h.kind) ? h.kind : 'badang', mix: LC.MobaOwn.clean(h.mix), aura: LC.MobaOwn.style(h.aura), team: h.team ? 1 : 0, job: D.jobs[h.job] ? h.job : 'mid', bot: !!h.bot, name: LC.Net.cleanName(h.name) || 'Friend', spell: text(h.spell, 12) }; }) };
          room.clips = null; room.reelComing = false; parts = []; reelN++;
          mirror = new W.Mirror(start); room.phase = 'play'; hostAway = lastStep = 0; notice(''); keep();
          start.mirror = mirror; room.running = start;
          ui('start', start);
          return;
        }
        case 'e': if (mirror) mirror.news(q.l); return;
        case 'end': if (mirror) { mirror.finish(q.r); room.phase = 'done'; room.reelComing = q.reel === 1; notice(''); } return;
        case 'clip': {
          if (!room.reelComing || typeof q.d !== 'string' || q.d.length > 16000 || q.i !== parts.length || !(q.of >= 0 && q.of <= 400)) return;   // they come in order
          parts.push(q.d);
          if (parts.length < q.of) return;
          var all0 = q.of ? LC.MobaReplay.fromText(parts) : null, turn = reelN; parts = [];
          if (!all0) { room.reelComing = false; return; }
          LC.MobaReplay.open(all0).then(function (list) { if (closed || turn !== reelN) return; room.clips = list && list.length ? list : null; room.reelComing = false; ui('clips'); });
          return;
        }
        case 'say': ui('say', text(q.text, 60)); return;
        case 'wait': hostAway = q.on ? now() : 0; if (!q.on) notice(''); return;
        case 'stop': room.phase = 'done'; mirror = room.running = null; notice(''); ui('over', text(q.why, 160)); return;
        case 'bye': over(text(q.why, 160) || 'The host left.'); return;
      }
    }
    function keep() { try { sessionStorage.setItem(SEAT, JSON.stringify({ code: room.code, token: token, at: Date.now() })); } catch (e) { /* this page only */ } }
    function notice(s) { if (s !== told) { told = s; ui('notice', s); } }
    function lost() {
      if (closed) return;
      if (!opened) { fail('Could not reach that room.'); return; }
      if (room.phase !== 'play') { over('The room has closed.'); return; }
      if (!lostAt) { lostAt = now(); tryAt = now() + 1; }
      conn = null;
    }
    function retry() {   // the same place, from a new connection if the old one is dead
      tryAt = now() + 5;
      if (peer && !peer.destroyed && !peer.disconnected) { reach(); return; }
      try { if (peer) peer.destroy(); } catch (e) { /* gone */ }
      try { peer = new Peer({ debug: 0 }); } catch (e) { return; }
      peer.on('open', function () { if (!closed) reach(); }); peer.on('error', function () { /* tried again in a moment */ });
    }
    // the guest's step: what the buttons say goes out, and the copy moves on
    room.step = function (input, watch) {
      if (!mirror) return;
      mirror.watch = watch;
      var t = now(), slept = t - lastStep;
      if (lastStep && slept > 1) { lastHeard += slept; if (lostAt) lostAt += slept; }   // this page was asleep: do not blame the host
      lastStep = t;
      var out = mirror.step(input, t), quiet = t - lastHeard;
      if (out && out.packet && raw && raw.open && !(raw.dataChannel && raw.dataChannel.bufferedAmount > FULL)) send(raw, out.packet);
      if (out && out.ask) send(conn, { t: 'do', a: out.ask });
      if (room.phase !== 'play') return;
      var since = hostAway || (quiet > 2.5 ? lastHeard : 0);
      if (!hostAway && quiet > 9 && !lostAt) { lostAt = t; tryAt = t; }
      if (lostAt && t > tryAt) retry();
      if (since) { var left = Math.ceil(WAIT - (t - since)); if (left <= 0) { over(hostAway ? 'The host was away for too long. This match does not count.' : 'The connection to the host was lost. This match does not count.'); return; } notice((lostAt && !hostAway ? 'Connection lost. Trying again' : 'Waiting for the host') + '  ' + left); }
      else notice('');
    };
    function over(why) { if (closed) return; room.phase = 'done'; mirror = room.running = null; room.ended = why; notice(''); ui('over', why); room.close(); }

    // ------------------------------------------------------------------ opening and closing
    function stopTimers() { timers.forEach(clearTimeout); timers.clear(); }
    function fail(message) { if (closed || failed) return; failed = true; room.close(); hooks.error(message); }
    function onHide() {
      if (!hosting || room.phase !== 'play') return;
      if (document.hidden) { hiddenAt = now(); all({ t: 'wait', on: true }); return; }
      if (!hiddenAt) return;
      var away = now() - hiddenAt; hiddenAt = 0;
      if (away > WAIT) { stop('The host was away for more than a minute. This match does not count.'); return; }
      all({ t: 'wait', on: false }); guests.forEach(function (g) { if (!g.gone && !g.left) g.heard = now(); });
    }
    function onLeave() {   // the page is going. A guest who only reloads can come back to the same place, so no goodbye
      if (hosting) room.close('The host left. This match does not count.'); else { closed = true; stopTimers(); try { if (peer) peer.destroy(); } catch (e) { /* gone */ } }
    }
    room.close = function (why) {
      if (closed) return;
      if (hosting) all({ t: 'bye', why: why || 'The host closed the room.' }); else { send(conn, { t: 'bye' }); forget(); }
      if (LC.MobaNet.current === room) LC.MobaNet.current = null;
      closed = true; stopTimers();
      document.removeEventListener('visibilitychange', onHide); window.removeEventListener('pagehide', onLeave);
      waiting.forEach(shut); waiting.clear();
      var p = peer;
      setTimeout(function () { try { if (p) p.destroy(); } catch (e) { /* gone */ } }, 400);   // time for the goodbye to go out
    };
    room.stats = function () { return { sent: guests.map(function (g) { return g.feed ? { bytes: g.feed.bytes, packets: g.feed.sent, away: !!g.away } : null; }), mirror: mirror ? { got: mirror.got, behind: mirror.late } : null }; };

    LC.MobaNet.current = room;
    document.addEventListener('visibilitychange', onHide); window.addEventListener('pagehide', onLeave);
    if (!LC.Net.available()) { setTimeout(function () { fail('The multiplayer library could not load.'); }, 0); return room; }
    if (hosting) {
      room.people = [{ id: 1, name: me.name, team: 0, phone: !!me.phone, ready: true, mvp: myBadges() }]; take(room.people[0], choice(me));
      listen(0);
    } else {
      var last = lastSeat(); token = last && last.code === room.code ? last.token : '';
      try { peer = new Peer({ debug: 0 }); } catch (e) { setTimeout(function () { fail('This device could not start multiplayer.'); }, 0); return room; }
      peer.on('open', function () { if (!closed && !conn) reach(); });
      peer.on('error', function (e) { if (!opened) fail(e.type === 'peer-unavailable' ? 'That room code was not found.' : 'Could not connect to the invite server.'); });
      later(function () { if (!opened) fail('No room answered that code. Ask your friend for the code again.'); }, 18000);
    }
    function listen(tries) {
      room.code = letters(5);
      try { peer = new Peer(PREFIX + room.code, { debug: 0 }); } catch (e) { setTimeout(function () { fail('This device could not start multiplayer.'); }, 0); return; }
      var mine = peer;
      later(function () { if (!opened) fail('The invite server did not respond. Try again.'); }, 18000);
      peer.on('open', function () { if (closed || peer !== mine || opened) return; opened = true; stopTimers(); if (hooks.ready) hooks.ready(room.code, room); ui('changed'); });
      peer.on('connection', function (c) { if (closed) shut(c); else knock(c); });
      peer.on('error', function (e) { if (opened || closed) return; if (e.type === 'unavailable-id' && tries < 3) { stopTimers(); listen(tries + 1); } else fail('Could not connect to the invite server.'); });
      peer.on('disconnected', function () { if (opened) later(function again() { if (peer === mine && mine.disconnected && !mine.destroyed) { try { mine.reconnect(); } catch (e) { /* try later */ } later(again, 8000); } }, 2000); });   // keep the code working for late friends
    }
    return room;
  }

  LC.MobaNet = { VERSION: VERSION, MAX: MAX, current: null, lastSeat: lastSeat, host: function (me, hooks) { return openRoom('host', '', me, hooks); }, join: function (code, me, hooks) { return openRoom('guest', code, me, hooks); } };
})(window.LC);
