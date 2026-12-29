/* Little Creature: friends (v3.46). A friend code for this device, a friends list, who is online, and invites to a
 * duel in Gelanggang Rimba or to your farm. There is no server and no account: like co-op, it uses the public PeerJS
 * server only to find each other, and then talks peer-to-peer (WebRTC, encrypted end to end).
 *
 * While the game is open, it listens on its own address, littlecreature-f-<code>, if "Show me online" is on and you
 * have friends (or a request on the way, or the Friends panel open, or you are playing co-op or a duel). Friends'
 * games connect to it every so often to see who is online, and send requests and invites over that link. Nothing else
 * goes over it: there is no chat.
 *
 * Each friendship has its own secret, made when the request was accepted. Every time two friends connect, each one
 * proves it knows the secret (a SHA-256 of the secret and the other side's random nonce), so a stranger who takes a
 * friend's address while they are away cannot pretend to be them.
 *
 * Messages: hi{v,code,name,nonce} · proof{p} · add{name} · added{name,secret} · no · remove · invite{kind,room,name} ·
 * answer{ok,why} · card{c}: MVP badges to show (v3.86, moba-badges.js; an older version ignores it). hi also says which newer kinds of invite the game knows (can), so nobody sends one that the other
 * version would silently drop. The core only talks; friends-ui.js asks the player, shows toasts and starts the duel or the farm. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var KEY = 'littleCreature.friends', PREFIX = 'littlecreature-f-', V = 1, MAX = 50, RECENT = 8;
  var ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var RETRY = 30000, PENDING_DAYS = 7;

  function rnd(n) {
    var a = new Uint32Array(n), s = '';
    try { crypto.getRandomValues(a); } catch (e) { for (var i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 4294967296); }
    for (var j = 0; j < n; j++) s += ALPHABET[a[j] % ALPHABET.length];
    return s;
  }
  // SHA-256 of an ASCII string, as hex (small and synchronous, so it works on every device and origin)
  function sha256(ascii) {
    function rr(v, n) { return (v >>> n) | (v << (32 - n)); }
    var maxWord = Math.pow(2, 32), words = [], bits = ascii.length * 8, hash = [], k = [], primes = 0, comp = {}, i, j, out = '';
    for (var c = 2; primes < 64; c++) {
      if (!comp[c]) {
        for (i = 0; i < 313; i += c) comp[i] = c;
        hash[primes] = (Math.pow(c, 0.5) * maxWord) | 0;
        k[primes++] = (Math.pow(c, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += '\x80';
    while (ascii.length % 64 - 56) ascii += '\x00';
    for (i = 0; i < ascii.length; i++) {
      j = ascii.charCodeAt(i);
      if (j >> 8) return '';
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words.length] = (bits / maxWord) | 0;
    words[words.length] = bits;
    for (j = 0; j < words.length;) {
      var w = words.slice(j, j += 16), old = hash;
      hash = hash.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2], a = hash[0], e = hash[4];
        var t1 = hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ (~e & hash[6])) + k[i] +
          (w[i] = i < 16 ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        var t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(t1 + t2) | 0].concat(hash);
        hash[4] = (hash[4] + t1) | 0;
      }
      for (i = 0; i < 8; i++) hash[i] = (hash[i] + old[i]) | 0;
    }
    for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { var b = (hash[i] >> (j * 8)) & 255; out += (b < 16 ? '0' : '') + b.toString(16); }
    return out;
  }
  function validCode(c) { return typeof c === 'string' && c.length === 8 && c.split('').every(function (ch) { return ALPHABET.indexOf(ch) >= 0; }); }
  function cleanName(n) { return LC.Net && LC.Net.cleanName ? LC.Net.cleanName(n) : String(n || '').slice(0, 12); }

  // ---------------------------------------------------------------- what is kept on this device
  var data = (function load() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* storage blocked or broken */ }
    if (!d || typeof d !== 'object') d = {};
    if (!validCode(d.code)) d.code = rnd(8);
    d.list = (Array.isArray(d.list) ? d.list : []).filter(function (f) { return f && validCode(f.code) && typeof f.secret === 'string' && f.secret.length >= 16; }).slice(0, MAX);
    d.pending = (Array.isArray(d.pending) ? d.pending : []).filter(function (p) { return p && validCode(p.code) && Date.now() - (p.at || 0) < PENDING_DAYS * 864e5; });
    d.blocked = (Array.isArray(d.blocked) ? d.blocked : []).filter(validCode);
    d.recent = (Array.isArray(d.recent) ? d.recent : []).filter(function (r) { return r && validCode(r.code); }).slice(0, RECENT);
    d.online = d.online !== false;
    return d;
  })();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* storage blocked */ } }
  save();
  function friend(code) { for (var i = 0; i < data.list.length; i++) if (data.list[i].code === code) return data.list[i]; return null; }
  function pendingTo(code) { for (var i = 0; i < data.pending.length; i++) if (data.pending[i].code === code) return data.pending[i]; return null; }
  function blocked(code) { return data.blocked.indexOf(code) >= 0; }
  function myName() { return (LC.Net && LC.Net.savedName && LC.Net.savedName()) || 'Friend'; }

  // ---------------------------------------------------------------- the link to the PeerJS server
  var peer = null, peerOk = false, state = 'off', panel = false, retryAt = 0, retryWait = 5000;
  var live = {};          // code -> { conn, since } once a friend has proved who they are
  var tried = {};         // code -> when we last tried to reach them
  var wasOffline = {};    // code -> true once we found them away (so their arrival is news)
  var listeners = [];
  function changed() { listeners.slice().forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); }
  function hook(name) { var h = F.hooks[name]; return typeof h === 'function' ? h : null; }
  function toast(msg) { var h = hook('toast'); if (h) h(msg); }
  // online for friends: with friends (or a request on the way), with the panel open, or while already playing online
  // with someone (co-op or a duel), so the people you play with can add you
  function wanted() {
    return data.online && !!(LC.Net && LC.Net.available && LC.Net.available()) &&
      (panel || data.list.length > 0 || data.pending.length > 0 || !!LC.Net.role || !!(LC.ArenaLobby && LC.ArenaLobby.active));
  }
  function setState(s) { if (state !== s) { state = s; changed(); } }

  function start() {
    if (peer || Date.now() < retryAt) return;
    var p;
    try { p = peer = new Peer(PREFIX + data.code, { debug: 0 }); } catch (e) { fail(60000); return; }
    peerOk = false;
    setState('connecting');
    p.on('open', function () {
      if (peer !== p) return;
      peerOk = true; retryWait = 5000;
      setState('online');
      check(true);
    });
    p.on('connection', function (c) { if (peer === p) attach(c, false, null); else try { c.close(); } catch (e) { /* ignore */ } });
    p.on('error', function (e) {
      if (peer !== p) return;
      var type = e && e.type;
      if (type === 'peer-unavailable') {   // a friend whose game is closed
        var m = /littlecreature-f-([A-Z0-9]{8})/.exec(String(e.message || ''));
        if (m) away(m[1]);
        return;
      }
      if (type === 'unavailable-id') { stop(); fail(retryWait); retryWait = Math.min(retryWait * 2, 120000); setState('busy'); return; }
      if (type === 'network' || type === 'server-error' || type === 'socket-error' || type === 'socket-closed' || type === 'browser-incompatible') {
        stop(); fail(retryWait); retryWait = Math.min(retryWait * 2, 120000); setState('error');
      }
    });
    p.on('disconnected', function () {
      if (peer !== p) return;
      peerOk = false;
      setTimeout(function () { if (peer === p && !p.destroyed) { try { p.reconnect(); } catch (e) { /* ignore */ } } }, 3000);
    });
  }
  function fail(wait) { retryAt = Date.now() + wait; }
  function stop() {
    var p = peer;
    peer = null; peerOk = false;
    Object.keys(live).forEach(function (code) { try { live[code].conn.close(); } catch (e) { /* ignore */ } });
    live = {}; tried = {};
    if (p) { try { p.destroy(); } catch (e) { /* ignore */ } }
    setState('off');
  }
  function sync() {
    if (wanted()) { if (!peer) start(); }
    else if (peer) stop();
  }

  // look for friends (and the people we asked) every so often; their game might have opened since
  function check(now) {
    if (!peerOk) return;
    var t = Date.now(), n = 0;
    data.list.concat(data.pending).forEach(function (f) {
      if (live[f.code] || blocked(f.code) || n >= 6) return;
      if (!now && t - (tried[f.code] || 0) < RETRY) return;
      n++;
      reach(f.code);
    });
  }
  function reach(code) {
    if (!peerOk || live[code]) return;
    tried[code] = Date.now();
    var c;
    try { c = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' }); } catch (e) { return; }
    attach(c, true, code);
    setTimeout(function () { if (!c.open) { try { c.close(); } catch (e) { /* ignore */ } } }, 12000);
  }
  function away(code) {
    tried[code] = Date.now();
    if (!wasOffline[code]) { wasOffline[code] = true; changed(); }
  }

  // ---------------------------------------------------------------- one connection to another player's game
  function send(c, m) { try { if (c && c.open) c.send(m); } catch (e) { /* closing */ } }
  function attach(c, out, code) {
    c._out = out; c._code = code; c._nonce = rnd(16); c._ok = false;
    var idle = setTimeout(function () { if (!c._ok && !c._asking) { try { c.close(); } catch (e) { /* ignore */ } } }, 60000);
    c.on('open', function () { send(c, { t: 'hi', v: V, code: data.code, name: myName(), nonce: c._nonce, can: ['moba'] }); });
    c.on('data', function (m) { try { onData(c, m); } catch (e) { console.error(e); } });
    function gone() {
      clearTimeout(idle);
      var who = c._code;
      if (who && live[who] && live[who].conn === c) {
        delete live[who];
        wasOffline[who] = true;
        changed();
      }
    }
    c.on('close', gone);
    c.on('error', gone);
  }
  function onData(c, m) {
    if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
    if (m.t === 'hi') {
      if (m.v !== V || !validCode(m.code) || m.code === data.code) { c.close(); return; }
      // the address it came from must be the code it claims
      if (c._out ? m.code !== c._code : c.peer !== PREFIX + m.code) { c.close(); return; }
      if (blocked(m.code)) { c.close(); return; }
      c._can = Array.isArray(m.can) ? m.can.slice(0, 20) : [];
      c._code = m.code; c._name = cleanName(m.name) || 'Friend'; c._theirNonce = String(m.nonce || '').slice(0, 32);
      var f = friend(m.code);
      if (f) send(c, { t: 'proof', p: sha256(f.secret + ':' + c._theirNonce + ':' + data.code) });
      else if (pendingTo(m.code)) send(c, { t: 'add', name: myName() });   // our request finally gets there
      return;
    }
    var code = c._code;
    if (!code) return;
    var f2 = friend(code);
    switch (m.t) {
      case 'proof':
        if (!f2 || c._ok || m.p !== sha256(f2.secret + ':' + c._nonce + ':' + code)) return;
        verified(c, f2);
        return;
      case 'add':
        if (f2 || blocked(code)) return;
        // we both asked: no question needed, and only the smaller code answers, so there is one secret
        if (pendingTo(code)) { if (data.code < code) accept(c); return; }
        request(c);
        return;
      case 'added':
        var p = pendingTo(code);
        if (!p || f2 || typeof m.secret !== 'string' || m.secret.length < 16) return;
        data.pending = data.pending.filter(function (x) { return x.code !== code; });
        var nf = { code: code, name: cleanName(m.name) || c._name || 'Friend', secret: m.secret.slice(0, 64), since: Date.now() };
        data.list.unshift(nf); data.list = data.list.slice(0, MAX);
        forget(code); save();
        verified(c, nf);
        toast(nf.name + ' is now your friend!');
        return;
      case 'no':
        if (!pendingTo(code)) return;
        data.pending = data.pending.filter(function (x) { return x.code !== code; });
        save(); changed(); sync();
        toast((c._name || 'They') + ' said not now.');
        return;
    }
    if (!c._ok || !f2) return;   // everything below is for proven friends only
    switch (m.t) {
      case 'remove':
        data.list = data.list.filter(function (x) { return x.code !== code; });
        save(); delete live[code]; c.close(); changed(); sync();
        return;
      case 'invite':
        var kind = m.kind === 'arena' || m.kind === 'farm' || m.kind === 'moba' ? m.kind : null, room = String(m.room || '').toUpperCase();
        if (!kind) { send(c, { t: 'answer', ok: false, why: 'version' }); return; }
        if (!/^[A-Z0-9]{5}$/.test(room)) return;
        var h = hook('invite');
        if (!h) { send(c, { t: 'answer', ok: false, why: 'busy' }); return; }
        h({ from: f2.name, code: code, kind: kind, room: room }, function (ok, why) { send(c, { t: 'answer', ok: !!ok, why: why || '' }); });
        return;
      case 'card':   // their MVP badges. Kept, so that you can look at them while they are away
        var card = LC.MobaBadges ? LC.MobaBadges.clean(m.c) : null;
        if (!card || JSON.stringify(card) === JSON.stringify(f2.card)) return;
        f2.card = card; save(); changed();
        return;
      case 'answer':
        toast(m.ok ? f2.name + ' is on the way!' : m.why === 'busy' ? f2.name + ' is busy right now.' : m.why === 'version' ? f2.name + ' needs the latest version of the game first.' : f2.name + ' can\'t come right now.');
        return;
    }
  }
  function verified(c, f) {
    c._ok = true;
    var code = f.code, had = live[code];
    if (had && had.conn !== c && had.conn.open) {
      // both games called each other: keep the call made by the smaller code, on both sides
      var keepNew = (c._out ? data.code : code) === (data.code < code ? data.code : code);
      if (!keepNew) { c._code = null; c.close(); return; }
      had.conn._code = null;
      try { had.conn.close(); } catch (e) { /* ignore */ }
    }
    if (c._name && c._name !== f.name) { f.name = c._name; save(); }
    var news = !had && wasOffline[code];
    live[code] = { conn: c, since: Date.now() };
    delete wasOffline[code];
    if (LC.MobaBadges) send(c, { t: 'card', c: LC.MobaBadges.card() });
    changed();
    if (news) toast(f.name + ' is online.');
  }
  function forget(code) { data.recent = data.recent.filter(function (r) { return r.code !== code; }); }

  // someone asked to be friends: the player decides (one question at a time, at most a few waiting)
  var asking = [];
  function request(c) {
    if (c._asking || asking.length >= 3) return;
    var h = hook('request');
    if (!h) return;
    c._asking = true;
    asking.push(c);
    h({ from: c._name || 'Someone', code: c._code }, function (answer) {
      asking = asking.filter(function (x) { return x !== c; });
      c._asking = false;
      var code = c._code;
      if (!code) return;
      if (answer === 'yes') accept(c);
      else if (answer === 'later') return;   // nobody answered: they can ask again next time
      else {
        if (answer === 'block' && !blocked(code)) { data.blocked.push(code); save(); }
        send(c, { t: 'no' });
        setTimeout(function () { try { c.close(); } catch (e) { /* ignore */ } }, 500);
      }
    });
  }
  function accept(c) {
    var code = c._code;
    if (!code || friend(code) || data.list.length >= MAX || !c.open) return;
    var f = { code: code, name: c._name || 'Friend', secret: rnd(24), since: Date.now() };
    data.list.unshift(f);
    data.pending = data.pending.filter(function (x) { return x.code !== code; });
    forget(code); save();
    send(c, { t: 'added', name: myName(), secret: f.secret });
    verified(c, f);
    sync();
    toast(f.name + ' is now your friend!');
  }

  // ---------------------------------------------------------------- what the rest of the game uses
  var F = LC.Friends = {
    hooks: {},   // friends-ui.js: toast(msg), request(info, answer), invite(info, answer)
    code: function () { return data.code; },
    pretty: function (c) { c = c || data.code; return c.slice(0, 4) + '-' + c.slice(4); },
    parse: function (s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); },
    validCode: validCode,
    state: function () { return state; },
    onlineSetting: function () { return data.online; },
    setOnline: function (on) { data.online = !!on; save(); sync(); changed(); },
    panelOpen: function (open) { panel = !!open; sync(); if (open && peerOk) check(true); },
    friends: function () {
      return data.list.map(function (f) { return { code: f.code, name: f.name, online: !!live[f.code], since: f.since, card: LC.MobaBadges ? LC.MobaBadges.clean(f.card) : null }; })
        .sort(function (a, b) { return (b.online - a.online) || a.name.localeCompare(b.name); });
    },
    pending: function () { return data.pending.map(function (p) { return { code: p.code, name: p.name || '', at: p.at }; }); },
    recent: function () { return data.recent.filter(function (r) { return !friend(r.code) && !pendingTo(r.code) && !blocked(r.code); }).map(function (r) { return { code: r.code, name: r.name }; }); },
    blockedCount: function () { return data.blocked.length; },
    unblockAll: function () { data.blocked = []; save(); changed(); },
    onlineCount: function () { return Object.keys(live).length; },
    isOnline: function (code) { return !!live[code]; },
    knows: function (code, kind) { return kind === 'arena' || kind === 'farm' || !!(live[code] && (live[code].conn._can || []).indexOf(kind) >= 0); },   // can their version take this kind of invite?
    onChange: function (f) { listeners.push(f); return function () { listeners = listeners.filter(function (x) { return x !== f; }); }; },
    // ask someone to be friends; null, or why not
    add: function (raw, name) {
      var code = F.parse(raw);
      if (!code) return 'Type your friend\'s code first.';
      if (!validCode(code)) return 'Friend codes have 8 letters and numbers (no 0, 1, I or O).';
      if (code === data.code) return 'That is your own code! Share it with a friend instead.';
      if (friend(code)) return 'You are already friends.';
      if (data.list.length >= MAX) return 'Your friends list is full (' + MAX + ').';
      data.blocked = data.blocked.filter(function (b) { return b !== code; });
      if (!pendingTo(code)) data.pending.unshift({ code: code, name: cleanName(name) || '', at: Date.now() });
      data.pending = data.pending.slice(0, 20);
      save(); sync(); changed();
      if (peerOk) reach(code);
      return null;
    },
    cancel: function (code) { data.pending = data.pending.filter(function (p) { return p.code !== code; }); save(); sync(); changed(); },
    remove: function (code) {
      var l = live[code];
      if (l) { send(l.conn, { t: 'remove' }); setTimeout(function () { try { l.conn.close(); } catch (e) { /* ignore */ } }, 400); }
      delete live[code];
      data.list = data.list.filter(function (f) { return f.code !== code; });
      save(); sync(); changed();
    },
    invite: function (code, kind, room) {
      var l = live[code];
      if (!l) return false;
      send(l.conn, { t: 'invite', kind: kind, room: room, name: myName() });
      return true;
    },
    share: function () { var c = LC.MobaBadges.card(); Object.keys(live).forEach(function (code) { send(live[code].conn, { t: 'card', c: c }); }); },   // my badges changed
    // co-op and duels tell us who you played with, so you can add them afterwards
    met: function (code, name) {
      code = F.parse(code);
      if (!validCode(code) || code === data.code || friend(code) || blocked(code)) return;
      name = cleanName(name) || 'Friend';
      var r = data.recent.filter(function (x) { return x.code === code; })[0];
      if (r && r.name === name) return;
      forget(code);
      data.recent.unshift({ code: code, name: name, at: Date.now() });
      data.recent = data.recent.slice(0, RECENT);
      save(); changed();
    },
    _sha256: sha256
  };

  setInterval(function () { sync(); check(false); }, 5000);
  setTimeout(sync, 2500);   // after the game has started
  window.addEventListener('pagehide', function () { if (peer) stop(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { sync(); check(true); } });
})(window.LC);
