/* Little Creature: the Friends panel, friend requests and invites (v3.46). An HTML overlay like the co-op lobby (real
 * <input>s, so phone keyboards work). The talking is in friends.js; this file asks the player and does what they
 * pick: it opens a duel in Gelanggang Rimba or a co-op farm for an invite, or joins the one a friend invited them to.
 * Opened from the home screen's Friends tab (K) and the pause menu. */
window.LC = window.LC || {};
LC.FriendsUI = (function (LC) {
  'use strict';
  var F = LC.Friends, el = null, isOpen = false, askEl = null, toastEl = null, toastT = 0, asks = [], current = null;
  function $(id) { return document.getElementById(id); }
  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function scene(key) { var m = LC.game && LC.game.scene; return m ? m.getScene(key) : null; }
  function running(s) { return !!(s && s.sys && s.sys.isActive()); }
  function world() { var w = scene('World'); return running(w) ? w : null; }
  function title() { var t = scene('Title'); return running(t) ? t : null; }
  function arenaOpen() { return !!(LC.ArenaLobby && LC.ArenaLobby.active); }
  function busy() { return !!(LC.Net.role || arenaOpen() || (LC.Lobby && LC.Lobby.isOpen)); }
  function waitFor(test, then, ms) {
    var t0 = Date.now();
    (function poll() {
      var ok = false;
      try { ok = test(); } catch (e) { /* not ready */ }
      if (ok) then(); else if (Date.now() - t0 < (ms || 8000)) setTimeout(poll, 150);
    })();
  }

  // ---------------------------------------------------------------- a short message at the bottom
  function toast(msg) {
    var w = world();
    if (w && w.ui && w.ui.toast) { w.ui.toast(msg, 'ic_joy'); return; }
    if (!toastEl) { toastEl = make('div'); toastEl.id = 'friend-toast'; document.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 3800);
  }

  // ---------------------------------------------------------------- a question at the top (one at a time)
  // q: { text, sub, buttons: [[label, value, alt]], timeout } · done(value) ('timeout' when nobody answered)
  function ask(q, done) { asks.push({ q: q, done: done }); if (!current) nextAsk(); }
  function nextAsk() {
    current = asks.shift() || null;
    if (!askEl) {
      askEl = make('div'); askEl.id = 'friend-ask'; askEl.setAttribute('role', 'alertdialog');
      askEl.addEventListener('keydown', function (e) { e.stopPropagation(); });
      document.body.appendChild(askEl);
    }
    if (!current) { askEl.classList.remove('open'); return; }
    var q = current.q, mine = current;
    askEl.replaceChildren(make('p', '', q.text));
    if (q.sub) askEl.appendChild(make('small', '', q.sub));
    var row = make('div', 'btns');
    q.buttons.forEach(function (b) {
      var btn = make('button', b[2] ? 'alt' : '', b[0]);
      btn.onclick = function () { answer(mine, b[1]); };
      row.appendChild(btn);
    });
    askEl.appendChild(row);
    askEl.classList.add('open');
    if (LC.Audio && LC.Audio.sfx) { try { LC.Audio.sfx('chime'); } catch (e) { /* audio not ready */ } }
    if (q.timeout) mine.timer = setTimeout(function () { answer(mine, 'timeout'); }, q.timeout);
  }
  function answer(item, value) {
    if (current !== item) return;
    clearTimeout(item.timer);
    current = null;
    try { item.done(value); } catch (e) { console.error(e); }
    nextAsk();
  }

  // ---------------------------------------------------------------- someone wants to be friends
  F.hooks.request = function (info, reply) {
    ask({ text: info.from + ' wants to be your friend!', sub: 'Friend code ' + F.pretty(info.code),
      buttons: [['Accept', 'yes'], ['Not now', 'no', true], ['Block', 'block', true]], timeout: 120000 },
    function (r) { reply(r === 'timeout' ? 'later' : r); });
  };
  F.hooks.toast = toast;

  // ---------------------------------------------------------------- a friend invites you
  F.hooks.invite = function (info, reply) {
    if (busy()) { reply(false, 'busy'); return; }
    var duel = info.kind === 'arena', five = info.kind === 'moba', onFarm = !!world();
    ask({ text: five ? info.from + ' invites you to Lima Pendekar, 5v5!' : duel ? info.from + ' invites you to a duel in Gelanggang Rimba!' : info.from + ' invites you to their farm!',
      sub: duel || five ? (onFarm ? 'Your farm is saved first, and waits for you.' : '') : (onFarm ? 'Your farm is saved first. ' : '') + 'You keep your own bag and kepeng.',
      buttons: [['Join', 'yes'], ['Not now', 'no', true]], timeout: 45000 },
    function (r) {
      if (r !== 'yes') { reply(false, r === 'timeout' ? 'away' : 'no'); return; }
      var w = world();
      if (busy() || (w && (w.ui.isBlocking() || w.cutscene || w.sleeping || w.leaving))) {
        reply(false, 'busy');
        toast('Finish what you are doing first, then ask ' + info.from + ' to invite you again.');
        return;
      }
      if (!title() && !w) { reply(false, 'busy'); return; }
      reply(true);
      close();
      if (five) {
        if (!LC.ArenaLobby.joinFive(info.room, w)) toast('The arena could not open.');
      } else if (duel) {
        if (!LC.ArenaLobby.join(info.room, w)) toast('The arena could not open.');
      } else joinFarm(info.room, info.from, w);
    });
  };
  function joinFarm(room, from, w) {
    toast('Going to ' + from + '\'s farm...');
    if (w) { LC.State.save(); w.ui.quitToTitle(); }
    waitFor(function () { var t = title(); return t && t.lobby; }, function () {
      LC.Net.join(room, LC.Net.savedName() || 'Friend', function (wel) {
        var t = title();
        LC.State.makeGuest(wel.world);
        if (t) t.go();
      }, function (err) { toast(err); });
    });
  }

  // ---------------------------------------------------------------- you invite a friend
  function needName() {
    var input = $('fr-name'), n = LC.Net.cleanName(input ? input.value : LC.Net.savedName());
    if (!n) { status('Type your name first, so your friends know who it is.', true); if (input) input.focus(); return null; }
    LC.Net.saveName(n);
    return n;
  }
  function inviteDuel(f) {
    if (!needName()) return;
    if (!F.isOnline(f.code)) { status(f.name + '\'s game is not open right now.', true); return; }
    if (LC.Net.role) { status('Close your co-op farm first: a duel and co-op cannot run together.', true); return; }
    if (arenaOpen()) { status('You are already in the arena.', true); return; }
    var w = world();
    if (w && (w.ui.isBlocking() || w.cutscene || w.sleeping)) { status('Finish what you are doing in the game first.', true); return; }
    close();
    var ok = LC.ArenaLobby.host(w, function (room) {
      if (F.invite(f.code, 'arena', room)) toast('Invite sent! Wait for ' + f.name + ' in the arena.');
      else toast(f.name + ' went offline.');
    });
    if (!ok) toast('The arena could not open.');
  }
  // Lima Pendekar: to the room you already have open, or to a new one
  function inviteFive(f) {
    if (!needName()) return;
    if (!F.isOnline(f.code)) { status(f.name + '\'s game is not open right now.', true); return; }
    if (!F.knows(f.code, 'moba')) { status(f.name + ' needs the latest version of the game to play 5v5.', true); return; }
    var room = LC.MobaNet.current, w = world();
    function sent(code) {
      if (F.invite(f.code, 'moba', code)) toast('Invite sent to ' + f.name + '.');
      else toast(f.name + ' went offline.');
    }
    if (room && room.phase === 'open' && room.code) { sent(room.code); status('Invite sent to ' + f.name + '.'); return; }
    if (LC.Net.role) { status('Close your co-op farm first: the arena and co-op cannot run together.', true); return; }
    if (arenaOpen()) { status('You are already in the arena.', true); return; }
    if (w && (w.ui.isBlocking() || w.cutscene || w.sleeping)) { status('Finish what you are doing in the game first.', true); return; }
    close();
    if (!LC.ArenaLobby.hostFive(w, sent)) toast('The arena could not open.');
  }
  function inviteFarm(f) {
    var n = needName();
    if (!n) return;
    if (!F.isOnline(f.code)) { status(f.name + '\'s game is not open right now.', true); return; }
    if (LC.Net.isGuest()) { status('You are on a friend\'s farm. Only the host can invite.', true); return; }
    if (arenaOpen()) { status('Leave the arena first.', true); return; }
    function sent(room) {
      if (F.invite(f.code, 'farm', room)) toast('Invite sent! ' + f.name + ' can join your farm now.');
      else toast(f.name + ' went offline.');
    }
    if (LC.Net.isHost()) { close(); sent(LC.Net.code); return; }
    var w = world(), t = title();
    if (w && (w.ui.isBlocking() || w.cutscene || w.sleeping)) { status('Finish what you are doing in the game first.', true); return; }
    status('Opening your farm gate...');
    LC.Net.host(n, function (room) {
      close();
      if (w) { w.bindNet(); w.ui.toast('Your farm is open! Code ' + room + '.', 'ic_joy'); }
      else if (t) { var slot = t.farm || LC.State.lastSlot(); if (!LC.State.load(slot)) LC.State.newGame(slot); t.go(); }
      sent(room);
    }, function (err) { status(err, true); });
  }

  // ---------------------------------------------------------------- the panel
  function build() {
    el = make('div'); el.id = 'friends';
    el.innerHTML =
      '<div class="card" role="dialog" aria-label="Friends">' +
      '  <h2>Friends</h2>' +
      '  <p class="sub">Swap friend codes. When a friend\'s game is open, invite them to a duel, to Lima Pendekar 5v5, or to your farm.</p>' +
      '  <div class="mine">' +
      '    <div><label for="fr-name">Your name</label><input id="fr-name" maxlength="12" autocomplete="off" spellcheck="false" placeholder="e.g. Ali"></div>' +
      '    <div><label>Your friend code</label><div class="mycode"><span id="fr-code"></span><button id="fr-copy" class="small">Copy</button></div></div>' +
      '  </div>' +
      '  <button id="fr-badges" class="alt"></button>' +
      '  <label for="fr-add">Add a friend</label>' +
      '  <div class="row"><input id="fr-add" class="code" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="FRIEND CODE"><button id="fr-send" class="small">Send request</button></div>' +
      '  <p id="fr-status" class="status"></p>' +
      '  <h3 id="fr-head">Your friends</h3>' +
      '  <div id="fr-list" class="list"></div>' +
      '  <div id="fr-recent-box"><h3>Played with recently</h3><div id="fr-recent" class="list"></div></div>' +
      '  <label class="check"><input type="checkbox" id="fr-online"><span>Show me online to friends</span></label>' +
      '  <p class="tiny" id="fr-net"></p>' +
      '  <p class="tiny">Friends see when your game is open, your look and your 5v5 badges, and can invite you. There is no chat. Needs internet.</p>' +
      '  <button id="fr-farm-door" style="min-height:48px">Share or join a farm</button>' +
      '  <button id="fr-close" class="alt">Close</button>' +
      '</div>';
    document.body.appendChild(el);
    $('fr-close').onclick = close;
    $('fr-farm-door').onclick = function () { var t = title(); if (t) { close(); t.openLobby(); } };
    $('fr-badges').onclick = function () { var n = LC.Net.cleanName($('fr-name').value); if (n) LC.Net.saveName(n); LC.Profile.open(); };
    $('fr-send').onclick = sendRequest;
    $('fr-add').addEventListener('input', function () {
      var v = F.parse(this.value).slice(0, 8);
      this.value = v.length > 4 ? v.slice(0, 4) + '-' + v.slice(4) : v;
    });
    $('fr-add').addEventListener('keydown', function (e) { if (e.key === 'Enter') sendRequest(); });
    $('fr-name').addEventListener('change', function () { var n = LC.Net.cleanName(this.value); if (n) LC.Net.saveName(n); });
    $('fr-online').onchange = function () { F.setOnline(this.checked); };
    $('fr-copy').onclick = copyCode;
    el.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); e.stopPropagation(); });
    el.addEventListener('pointerdown', function (e) { if (e.target === el) close(); });
  }
  function status(msg, err) { var s = $('fr-status'); if (!s) return; s.textContent = msg || ''; s.className = 'status' + (err ? ' err' : ''); }
  function copyCode() {
    var text = F.pretty(), done = function () { status('Copied ' + text + '. Send it to your friend!'); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(done, fallback); return; }
    } catch (e) { /* fall through */ }
    fallback();
    function fallback() {
      var r = document.createRange(); r.selectNodeContents($('fr-code'));
      var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
      try { if (document.execCommand('copy')) { done(); return; } } catch (e) { /* not allowed */ }
      status('Your code is ' + text + '. Write it down for your friend.');
    }
  }
  function sendRequest() {
    if (!needName()) return;
    var input = $('fr-add'), why = F.add(input.value);
    if (why) { status(why, true); return; }
    status('Request sent to ' + F.pretty(F.parse(input.value)) + '. Your friend says yes on their screen while their game is open.');
    input.value = '';
  }
  function row(dot, name, sub, buttons, see) {   // see: { card, fn } for a friend, whose badges you can look at
    var r = make('div', 'fr'), who = make(see ? 'button' : 'div', 'who' + (see ? ' can' : '')), acts = make('div', 'acts'), line = make('span', 'line'), chips = see && LC.Profile.chips(see.card);
    r.appendChild(make('span', 'dot ' + dot));
    line.appendChild(make('b', '', name)); if (chips) line.appendChild(chips);
    who.appendChild(line);
    if (see) { who.title = 'See the profile of ' + name; who.onclick = see.fn; }
    who.appendChild(make('small', '', sub));
    r.appendChild(who);
    buttons.forEach(function (b) {
      var btn = make('button', b.alt ? 'alt' : '', b.label);
      if (b.off) btn.disabled = true;
      btn.title = b.tip || '';
      btn.onclick = function () { b.fn(btn); };
      acts.appendChild(btn);
    });
    r.appendChild(acts);
    return r;
  }
  function confirmThen(btn, fn) {
    if (btn.dataset.sure) { fn(); return; }
    btn.dataset.sure = '1'; btn.textContent = 'Sure?';
    setTimeout(function () { if (btn.isConnected) { delete btn.dataset.sure; btn.textContent = btn.dataset.label || '✕'; } }, 3000);
  }
  function render() {
    if (!el || !isOpen) return;
    $('fr-code').textContent = F.pretty();
    var mine = LC.MobaBadges.card(); $('fr-badges').replaceChildren(LC.MobaBadgeArt.img('rank' + LC.MobaBadges.rank(mine.n), 1), document.createTextNode(mine.n ? 'My MVP badges' : 'MVP badges: how to get them'));
    var friends = F.friends(), pend = F.pending(), on = F.onlineCount(), list = $('fr-list'), w = world();
    $('fr-head').textContent = 'Your friends' + (friends.length ? ' (' + on + ' of ' + friends.length + ' online)' : '');
    var rows = [], guest = LC.Net.isGuest();
    friends.forEach(function (f) {
      var gone = !f.online;
      rows.push(row(f.online ? 'on' : '', f.name, F.pretty(f.code) + ' · ' + (f.online ? 'Online' : 'Offline'), [
        { label: 'Duel', off: gone, tip: 'Invite to a duel in Gelanggang Rimba', fn: function () { inviteDuel(f); } },
        { label: '5v5', off: gone, tip: 'Invite to Lima Pendekar in Gelanggang Rimba', fn: function () { inviteFive(f); } },
        { label: 'Farm', off: gone || guest, tip: w ? 'Invite to this farm' : 'Invite to the farm picked on the home screen', fn: function () { inviteFarm(f); } },
        { label: '✕', alt: true, tip: 'Remove friend', fn: function (btn) { btn.dataset.label = '✕'; confirmThen(btn, function () { F.remove(f.code); status(f.name + ' is no longer on your list.'); }); } }
      ], { card: f.card, fn: function () { LC.Profile.open({ name: f.name, card: f.card }); } }));
    });
    pend.forEach(function (p) {
      rows.push(row('wait', p.name || F.pretty(p.code), F.pretty(p.code) + ' · Request sent', [
        { label: 'Cancel', alt: true, fn: function () { F.cancel(p.code); } }
      ]));
    });
    list.replaceChildren.apply(list, rows.length ? rows : [make('p', 'empty', 'No friends yet. Share your code, or type a friend\'s code above.')]);
    var recent = F.recent(), rb = $('fr-recent-box');
    rb.hidden = !recent.length;
    rb.style.display = recent.length ? '' : 'none';
    $('fr-recent').replaceChildren.apply($('fr-recent'), recent.map(function (r) {
      return row('', r.name, F.pretty(r.code), [{ label: 'Add', fn: function () {
        if (!needName()) return;
        var why = F.add(r.code, r.name);
        status(why || 'Request sent to ' + r.name + '.', !!why);
      } }]);
    }));
    $('fr-online').checked = F.onlineSetting();
    var st = F.state(), net = !LC.Net.available() ? 'Online play could not load on this device.' :
      !F.onlineSetting() ? 'You are hidden: friends cannot see you or invite you.' :
      st === 'online' ? 'Connected. Friends can see you.' : st === 'connecting' ? 'Connecting...' :
      st === 'busy' ? 'Your code is already online in another window of the game.' :
      st === 'error' ? 'Cannot reach the friends server. Check your internet.' : '';
    if (F.blockedCount()) net += (net ? ' · ' : '') + F.blockedCount() + ' blocked';
    $('fr-net').textContent = net;
    var ub = $('fr-unblock');
    if (F.blockedCount() && !ub) {
      ub = make('button', 'alt small', 'Unblock all'); ub.id = 'fr-unblock';
      ub.onclick = function () { F.unblockAll(); ub.remove(); };
      $('fr-net').after(ub);
    } else if (!F.blockedCount() && ub) ub.remove();
  }
  F.onChange(render);

  function open() {
    if (!el) build();
    isOpen = true;
    $('fr-farm-door').style.display = title() ? '' : 'none';
    $('fr-name').value = LC.Net.savedName();
    $('fr-add').value = '';
    status('');
    el.classList.add('open');
    F.panelOpen(true);
    render();
    if (LC.game && LC.game.input && LC.game.input.keyboard) LC.game.input.keyboard.enabled = false;
    if (LC.Audio && LC.Audio.sfx) { try { LC.Audio.tap(); } catch (e) { /* audio not ready */ } }
  }
  function close() {
    if (!el || !isOpen) return;
    var n = LC.Net.cleanName($('fr-name').value);
    if (n) LC.Net.saveName(n);
    isOpen = false;
    el.classList.remove('open');
    F.panelOpen(false);
    if (LC.game && LC.game.input && LC.game.input.keyboard) LC.game.input.keyboard.enabled = true;
  }

  // the pause menu's Friends tile
  LC.friendsRow = function () {
    var n = F.onlineCount();
    return { icon: 'ic_joy', label: 'Friends' + (n ? ': ' + n + ' online' : ''), sub: 'Your friend code, your friends and their MVP badges, and invites to a duel, to 5v5, or to this farm. Needs internet.',
      action: function () { open(); return 'close'; } };
  };

  return { open: open, close: close, toast: toast, ask: ask, get isOpen() { return isOpen; } };
})(window.LC);
