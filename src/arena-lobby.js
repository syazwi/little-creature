/* Joining a duel and preparing gear in the arena. */
window.LC = window.LC || {};
LC.ArenaLobby = (function (LC) {
  'use strict';
  var el, world, pending, arena, readyMatch, readyHook = null;
  function node(key) { return el.querySelector('[data-field="' + key + '"]'); }
  function build() {
    function pick(key, label) {
      return '<label>' + label + '<span class="pick"><canvas width="26" height="26" hidden data-field="' + key + '-icon"></canvas>' +
        '<select data-field="' + key + '"></select></span></label>';
    }
    function heading(title, key) {
      return '<h2><canvas width="16" height="38" aria-hidden="true"></canvas><span data-field="' + key + '">' +
        title + '</span><canvas width="16" height="38" aria-hidden="true"></canvas></h2>';
    }
    function mode(id, title, sub) {
      return '<button data-field="mode-' + id + '"><canvas width="38" height="32" aria-hidden="true"></canvas>' +
        '<span>' + title + '<small>' + sub + '</small></span></button>';
    }
    function room(prefix, what) {
      return '<div class="divider">With friends</div><div class="rooms">' +
        '<button data-field="' + prefix + 'host">Host ' + what + '</button><span>or</span>' +
        '<input class="code" data-field="' + prefix + 'code" maxlength="5" autocomplete="off" spellcheck="false" placeholder="CODE" aria-label="' + what + ' code">' +
        '<button data-field="' + prefix + 'join">Join ' + what + '</button></div>';
    }
    el = document.createElement('div');
    el.id = 'arena-lobby';
    el.innerHTML = '<div class="card" data-field="join-card" role="dialog" aria-label="Enter Gelanggang Rimba">' +
      heading('Enter Gelanggang Rimba', 'title') +
      '<div class="modes" role="group" aria-label="Game mode">' +
      mode('duel', 'Duel 1v1', 'One rival in the ring') +
      mode('moba', 'Lima Pendekar 5v5', 'Three lanes · Beta') + '</div>' +
      '<div class="path" data-field="duel"><div class="kit">' +
      '<label>Fighter name<input data-field="name" maxlength="12" autocomplete="off" placeholder="Your name"></label>' +
      '<label data-field="slot-label">Save slot<select data-field="slot"></select></label></div>' + room('', 'duel') + '</div>' +
      '<div class="path" data-field="five"><div class="kit">' +
      '<label>Your name<input data-field="five-name" maxlength="12" autocomplete="off" placeholder="Your name"></label>' +
      '<p class="capacity">1–12 players on phone or PC. Ten heroes, two Commanders. Bots fill empty spots.</p></div>' +
      room('five-', 'room') + '</div>' +
      '<p class="status" data-field="status" aria-live="polite"></p>' +
      '<div class="actions"><button data-field="back" class="alt">Leave arena</button>' +
      '<button data-field="ai" class="play">Fight AI</button><button data-field="five-bots" class="play">Play with bots</button></div></div>' +
      '<div class="card" data-field="prep-card" role="dialog" aria-labelledby="prep-heading" hidden>' +
      heading('Prepare for the duel', 'prep-title') +
      '<div class="kit">' + pick('weapon', 'Weapon') + pick('ally', 'Companion') +
      pick('ability1', 'Ability 1') + pick('ability2', 'Ability 2') +
      '</div><p class="kit-note">Each fighter can summon once and heal ' + LC.Arena.healHP + ' HP once.</p>' +
      '<p class="status" data-field="prep-status" aria-live="polite"></p>' +
      '<div class="actions"><button data-field="leave" class="alt">Leave arena</button>' +
      '<button class="play" data-field="start-now">Start Now</button></div></div>';
    node('prep-title').id = 'prep-heading';
    document.body.appendChild(el);
    ['duel', 'moba'].forEach(function (id) {
      var canvas = node('mode-' + id).querySelector('canvas');
      canvas.getContext('2d').drawImage(LC.HomeLand.card(LC.game, id), 0, 0);
    });
    el.querySelectorAll('h2 canvas').forEach(function (canvas) {
      var ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(LC.game.textures.get('torch_on').getSourceImage(), 0, 0, 16, 38);
    });
    node('host').onclick = function () { connect('host'); };
    node('join').onclick = function () { connect('guest'); };
    node('ai').onclick = practice;
    node('mode-duel').onclick = function () { selectMode('duel'); };
    node('mode-moba').onclick = function () { selectMode('moba'); };
    node('slot').onchange = function () { LC.Audio.tap('arenaEquip'); };
    node('five-bots').onclick = function () { fiveVsFive(); };
    node('five-host').onclick = function () { fiveRoom('host'); };
    node('five-join').onclick = function () { fiveRoom('guest'); };
    node('five-code').oninput = function () { this.value = this.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); };
    node('five-code').onkeydown = function (e) { if (e.key === 'Enter') fiveRoom('guest'); };
    node('start-now').onclick = function () {
      var room = arena?.room;
      if (!room || room.state.phase !== 'prepare' || readyMatch === room.state.match) return;
      readyMatch = room.state.match;
      room.startNow(choice());
      showPrep(room.state, true);
    };
    node('back').onclick = node('leave').onclick = function () { arena?.requestExit(); };
    node('code').oninput = function () { this.value = this.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); };
    node('code').onkeydown = function (e) { if (e.key === 'Enter') connect('guest'); };
    ['weapon', 'ally', 'ability1', 'ability2'].forEach(function (key) {
      node(key).onchange = function () {
        var twin = key === 'ability1' ? 'ability2' : key === 'ability2' ? 'ability1' : '';
        if (twin && this.value && this.value === node(twin).value) node(twin).value = '';
        updateIcons();
        LC.Audio.tap('arenaEquip');
        submit();
      };
    });
    // Phaser captures Space on keyup for attacks. Let a focused button complete its native click.
    el.addEventListener('keyup', function (e) {
      if (e.code === 'Space' && e.target.tagName === 'BUTTON') e.stopPropagation();
    });
    el.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Escape' && !e.repeat) arena?.requestExit();
    });
  }

  // Two ways to play here. The last one chosen is lit, and the duel's own choices show only under the duel
  var MODE_KEY = 'littleCreature.arenaMode';
  function remember(mode) {
    try { localStorage.setItem(MODE_KEY, mode); } catch (e) { /* storage blocked */ }
    showMode(mode);
  }
  function selectMode(mode) {
    if (node('mode-' + mode).classList.contains('on')) return;
    var five = mode === 'moba';
    node(five ? 'five-name' : 'name').value = node(five ? 'name' : 'five-name').value;
    remember(mode);
    status('');
    LC.Audio.tap(five ? 'arenaFive' : 'arenaDuel');
  }
  function showMode(mode) {
    ['duel', 'moba'].forEach(function (id) {
      var tab = node('mode-' + id);
      tab.classList.toggle('on', mode === id);
      tab.setAttribute('aria-pressed', String(mode === id));
    });
    node('duel').hidden = node('ai').hidden = mode === 'moba';
    node('five').hidden = node('five-bots').hidden = mode !== 'moba';
  }
  function lastMode() {
    try { return localStorage.getItem(MODE_KEY) === 'moba' ? 'moba' : 'duel'; } catch (e) { return 'duel'; }
  }
  // Lima Pendekar (scenes/Moba.js) takes the arena's place and goes back to where the arena was opened from
  // room: with friends (moba-net.js), already open. Without one it is you and nine bots
  function fiveVsFive(room, home) {
    if (!home && (!arena || arena.room || arena.leaving || pending && !room)) return;
    var manager = LC.game.scene, from = home || arena, back = home ? ['Title'] : arena.returnTo, paint = LC.MobaArt.painting;
    function failed() {
      if (room) room.close();
      if (home) {
        LC.Audio.sfx('arenaWarn');
        manager.stop('MobaUI'); manager.stop('Moba');
        home.scene.setVisible(true); manager.resume('Title');
      } else if (arena === from) {
        from.leaving = false; setBusy(false); status('Lima Pendekar could not open. Please try again.', true);
      }
    }
    LC.Audio.tap(room ? 'arenaReady' : 'arenaGate');
    if (!home) {
      remember('moba');
      arena.leaving = true;
      pending = null;   // the room travels with the players
      if (el.contains(document.activeElement)) document.activeElement.blur();
    }
    // v3.95: all its pictures are painted now, the first time this takes seconds. The shares are the time each step takes
    LC.Loading.run({ title: 'Lima Pendekar 5v5', sub: room ? 'Room ' + room.code : 'You and nine bots', tips: LC.MobaTips, steps: [
      { say: 'Painting twenty heroes…', share: 78, work: function () { return paint.heroes(from); } },
      { say: 'Growing the forest and the river…', share: 9, work: function () { return paint.ground(from); } },
      { say: 'Sharpening the blades…', share: 3, work: function () { LC.MobaSlashArt.ensure(from); } },
      { say: 'Opening the gates…', share: 10, work: function* () {
        if (!home) manager.stop('Arena');   // its shutdown calls reset() below, which closes this card
        manager.start('Moba', { returnTo: back, room: room || null });
        for (var n = 0; n < 60 && !manager.isActive('MobaUI'); n++) yield;   // the buttons are a scene of their own, which starts a frame later
        if (home) {
          if (!manager.isActive('MobaUI')) throw Error('5v5 controls did not start');
          manager.getScene('MobaUI').startMatch(failed);   // add the match to this same loading page
        }
      } }
    ], fail: failed });
  }
  function fromHome(title, mode, friends) {
    if (LC.Net.role || arena || mobaOn() || LC.Loading.isOpen) return false;
    if (mode === 'moba' && !friends) {
      LC.game.scene.pause('Title');
      fiveVsFive(null, title);
    } else open(null, null, mode);
    return true;
  }
  function fiveRoom(role, onReady) {
    if (!arena || arena.room || arena.leaving || pending) return;
    var name = LC.Net.cleanName(node('five-name').value), code = node('five-code').value.trim().toUpperCase(), s = LC.MobaStore.load();
    if (!name) { status('Type your name first, so your friends know who it is.', true); node('five-name').focus(); return; }
    if (role === 'guest' && !/^[A-Z0-9]{5}$/.test(code)) { status('Type your friend’s five-character code.', true); node('five-code').focus(); return; }
    LC.Net.saveName(name);
    setBusy(true);
    LC.Audio.tap('arenaWait');
    status(role === 'host' ? 'Opening a room…' : 'Joining the room…');
    var me = { name: name, hero: s.hero, mix: s.role === 'own' ? s.own : null, aura: s.aura, job: s.job, spell: s.spell, lead: s.role === 'lead', level: s.bots, phone: !!LC.TouchHUD.enabled(arena) }, hooks = {
      ready: function (invite, room) { fiveVsFive(room); if (onReady) onReady(invite); },
      joined: function (room) { fiveVsFive(room); },
      error: function (message) { pending = null; setBusy(false); status(message, true); }
    };
    pending = role === 'host' ? LC.MobaNet.host(me, hooks) : LC.MobaNet.join(code, me, hooks);
  }
  function mobaOn() { return !!LC.game && LC.game.scene.isActive('Moba'); }

  function status(text, error) {
    if (error) LC.Audio.tap('arenaWarn');
    var s = node('status');
    s.textContent = text;
    s.classList.toggle('err', !!error);
  }
  function setBusy(value) {
    ['name', 'slot', 'ai', 'host', 'code', 'join', 'mode-duel', 'mode-moba', 'five-bots', 'five-name', 'five-host', 'five-code', 'five-join'].forEach(function (id) { node(id).disabled = value; });
    node('back').textContent = value ? 'Cancel and leave' : 'Leave arena';
  }
  function options(key, ids, label, empty, value) {
    var list = ids.map(function (id) { return new Option(label(id), id); });
    if (empty) list.unshift(new Option(empty, ''));
    var sel = node(key);
    sel.replaceChildren(...list);
    sel.value = ids.includes(value) ? value : list[0].value;
  }
  function fillPrep(profile) {
    var A = LC.Arena, choice = profile.choice;
    options('weapon', profile.weapons, function (id) {
      var w = A.weapon(id);
      return w.name + ' · ' + (w.ability || (w.ranged ? 'Ranged' : 'Melee'));
    }, '', choice.weapon);
    options('ally', profile.companions, function (id) {
      return A.allies[id].name + ' · ' + A.allies[id].tip;
    }, profile.companions.length ? 'Fight solo' : 'No companion unlocked', choice.ally);
    function abilityLabel(id) { return A.abilities[id].name + ' · ' + A.abilities[id].tip; }
    var empty = profile.abilities.length ? 'None' : 'No ability learned';
    options('ability1', profile.abilities, abilityLabel, empty, choice.abilities[0]);
    options('ability2', profile.abilities, abilityLabel, empty, choice.abilities[1]);
    updateIcons();
  }
  function updateIcons() {
    var A = LC.Arena, textures = arena.textures;
    ['weapon', 'ally', 'ability1', 'ability2'].forEach(function (key) {
      var canvas = node(key + '-icon'), choice = node(key).value, ally = key === 'ally';
      var icon = key === 'weapon' ? A.weapon(choice)?.tex : ally ? A.allies[choice]?.tex : A.abilities[choice]?.icon;
      canvas.hidden = !icon;
      if (!icon) return;
      var frame = textures.getFrame(textures.exists(icon) ? icon : key === 'weapon' ? 'i_parang' : ally ? 'ic_comp' : 'ic_batu');
      var ctx = canvas.getContext('2d'), size = canvas.width, scale = size / Math.max(frame.cutWidth, frame.cutHeight);
      var w = Math.round(frame.cutWidth * scale), h = Math.round(frame.cutHeight * scale);
      ctx.clearRect(0, 0, size, size);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(frame.source.image, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight,
        Math.floor((size - w) / 2), Math.floor((size - h) / 2), w, h);
    });
  }
  function syncKit(choice) {
    node('weapon').value = choice.weapon;
    node('ally').value = choice.ally;
    node('ability1').value = choice.abilities[0];
    node('ability2').value = choice.abilities[1];
    updateIcons();
  }
  function submit() {
    arena?.room?.prepare(choice());
  }
  function choice() {
    return { weapon: node('weapon').value, ally: node('ally').value,
      abilities: [node('ability1').value, node('ability2').value] };
  }
  // then: what to do once the card is there (it comes a moment later, behind the loading screen)
  function open(fromWorld, then, mode) {
    if (LC.Net.role) { fromWorld?.toast('Leave the farm co-op session before opening the arena.', 'ic_comp'); return; }
    if (arena || mobaOn()) return;
    LC.Audio.tap('arenaGate');
    if (!el) build();
    if (mode) remember(mode);
    if (!mode && LC.canFullscreen()) LC.setFullscreen(true);
    world = fromWorld || null;
    var source = world ? ['World', 'UI'] : ['Title'], manager = LC.game.scene;
    if (world) {
      world.ui.closeModal();
      LC.State.save();
    }
    source.forEach(function (key) { manager.pause(key); });
    arena = manager.getScene('Arena');
    var from = manager.getScene(source[0]);
    LC.Loading.run({ title: 'Gelanggang Rimba', sub: 'Duel 1v1, or Lima Pendekar 5v5', steps: [
      { say: 'Lighting the torches…', share: 30, work: function () { LC.Art.ensureSuria(from); LC.Art.ensurePlayer(from, LC.Avatar.saved()); } },
      { say: 'Calling the crowd to their seats…', share: 70, work: function* () {
        manager.start('Arena', { returnTo: source });
        manager.bringToTop('Arena');
        yield;
        fillCard();
        if (then) then();
      } }
    ], fail: function () {
      LC.Audio.sfx('arenaWarn');
      manager.stop('Arena'); reset();
      source.forEach(function (key) { manager.resume(key); });
    } });
  }
  function fillCard() {
    var slots = [new Option('Practice loadout', 0)];
    for (var i = 1; i <= LC.SAVE_SLOTS; i++) {
      var info = LC.State.slotInfo(i);
      if (info) slots.push(new Option('Slot ' + i + ' · Day ' + info.day, i));
    }
    node('slot').replaceChildren(...slots);
    if (slots.length > 1) node('slot').value = LC.State.lastSlot();
    node('slot-label').hidden = !!world;
    node('name').value = LC.Net.savedName();
    node('code').value = '';
    node('five-name').value = node('name').value;
    var seat = LC.MobaNet.lastSeat();   // the page closed in the middle of a match with friends
    node('five-code').value = seat ? seat.code : '';
    node('join-card').hidden = false;
    node('prep-card').hidden = true;
    showMode(lastMode());
    setBusy(false);
    status(seat && lastMode() === 'moba' ? 'Your room may still be open. Press Join room to go back.' : '');
    el.classList.add('open');
    if (!LC.MOBILE) node(lastMode() !== 'moba' ? 'name' : seat ? 'five-join' : 'five-bots').focus();
  }
  function reset() {
    pending?.close();
    pending = arena = world = readyHook = null;
    if (el) el.classList.remove('open');
  }
  // drawHud also runs for each network snapshot. Ring only when the visible state changes.
  var prepState = '';
  function showPrep(m, visible) {
    if (!el || !arena?.room) return;
    var preparing = m.phase === 'prepare' && visible;
    if (el.classList.contains('open') && !preparing && el.contains(document.activeElement)) document.activeElement.blur();
    el.classList.toggle('open', preparing);
    if (preparing) {
      var ready = readyMatch === m.match || m.ready[arena.me];
      var next = ready ? 'arenaWait' : m.ready[1 - arena.me] ? 'arenaReady' : 'arenaPrepare';
      if (prepState === next) return;
      prepState = next;
      LC.Audio.tap(next);
      var message = ready ? 'Waiting for your opponent to start.' : m.ready[1 - arena.me] ? 'Your opponent is ready.' : '';
      ['start-now', 'weapon', 'ally', 'ability1', 'ability2'].forEach(function (key) { node(key).disabled = ready; });
      var status = node('prep-status');
      if (status.textContent !== message) status.textContent = message;
    } else if (m.phase !== 'prepare') prepState = '';
  }
  function fighterProfile(name) {
    var slot = +node('slot').value;
    var save = world ? world.S : slot ? LC.State.readSlot(slot) : null;
    var gear = LC.Arena.loadout(save), selected = save?.inv?.[save.sel]?.id;
    var profile = LC.Arena.profile(Object.assign(gear, { name: name, look: LC.Avatar.saved(),
      choice: { weapon: selected, ally: save?.companion, abilities: gear.abilities.slice(0, 2) } }));
    if (LC.Friends) profile.fc = LC.Friends.code();   // v3.46: so you can add each other as friends afterwards
    return profile;
  }
  function startDuel(room, profile) {
    pending = null;
    readyMatch = null;
    prepState = '';
    arena.enterDuel(room);
    if (el.contains(document.activeElement)) document.activeElement.blur();
    fillPrep(profile);
    node('prep-title').textContent = room.solo ? 'Prepare to fight AI' : 'Duel with ' + room.state.players[1 - arena.me].name;
    node('join-card').hidden = true;
    node('prep-card').hidden = false;
    showPrep(room.state, true);
  }
  function practice() {
    if (!arena || arena.room || arena.leaving) return;
    var name = LC.Net.cleanName(node('name').value);
    if (name) LC.Net.saveName(name);
    var profile = fighterProfile(name);
    pending?.close();
    startDuel(LC.Arena.practice(profile), profile);
  }
  function connect(role) {
    if (!arena || arena.room || pending) return;
    var name = LC.Net.cleanName(node('name').value), code = node('code').value.trim().toUpperCase();
    if (!name) { status('Enter your fighter name.', true); node('name').focus(); return; }
    if (role === 'guest' && !/^[A-Z0-9]{5}$/.test(code)) { status('Enter your friend’s five-character code.', true); node('code').focus(); return; }
    LC.Net.saveName(name);
    var profile = fighterProfile(name);
    setBusy(true);
    LC.Audio.tap('arenaWait');
    if (role === 'host') {
      if (el.contains(document.activeElement)) document.activeElement.blur();
      el.classList.remove('open');
      arena.showHostWait('');
    } else status('Joining the arena…');
    pending = LC.openArenaRoom(role, code, profile, {
      ready: function (invite) {
        arena.showHostWait(invite);
        LC.Audio.sfx('arenaReady');
        var f = readyHook;
        readyHook = null;
        if (f) f(invite);
      },
      error: function (message) {
        pending = null;
        readyHook = null;
        arena.showHostWait(null);
        el.classList.add('open');
        setBusy(false);
        status(message, true);
      },
      start: function (room) { startDuel(room, profile); }
    });
  }
  // v3.46, friends: open the arena and host a duel at once (onReady gets the duel's code, to send as an invite),
  // or open it and join the duel a friend invited you to. False when the arena could not open (co-op, or already open).
  function quick(role, code, fromWorld, onReady) {
    if (arena || mobaOn()) return false;
    open(fromWorld || null, function () {
      showMode('duel');
      node('code').value = code || '';
      readyHook = onReady || null;
      connect(role);
    });
    return !!arena;
  }
  // the same for Lima Pendekar
  function quickFive(role, code, fromWorld, onReady) {
    if (arena || mobaOn()) return false;
    open(fromWorld || null, function () {
      remember('moba');
      node('five-code').value = code || '';
      fiveRoom(role, onReady);
    });
    return !!arena;
  }
  return { open: open, fromHome: fromHome, reset: reset, practice: practice, showPrep: showPrep, syncKit: syncKit,
    host: function (fromWorld, onReady) { return quick('host', '', fromWorld, onReady); },
    join: function (code, fromWorld) { return quick('guest', code, fromWorld); },
    hostFive: function (fromWorld, onReady) { return quickFive('host', '', fromWorld, onReady); },
    joinFive: function (code, fromWorld) { return quickFive('guest', code, fromWorld); },
    get active() { return !!arena || mobaOn(); },
    get isOpen() { return !!el?.classList.contains('open'); } };
})(window.LC);

(function (LC) {
  'use strict';
  var old = LC.NEWS, id = 'v3.43-arena-sound', seen;
  try { seen = localStorage.getItem('littleCreature.newsSeen'); } catch (error) { /* storage unavailable */ }
  LC.NEWS = { id: id, lines: [
    { text: 'Gelanggang Rimba has new sounds for petrification, knockback, healing, spells, and monster attacks.' }
  ].concat(seen === 'v3.43-character-arena-art' || seen === id ? [] : [
    { text: 'Choose Customize Character from the title screen to change your hairstyle, outfit, and skin tone. Gelanggang Rimba has refreshed monsters and clearer effects for stone, knockback, and spells.' }
  ]).concat([id, 'v3.43-character-arena-art', 'v3.42-arena-targeting', 'v3.42-arena-combat', 'v3.42-arena-ai', 'v3.42-arena-preparation', 'v3.42-arena', 'v3.39-tanah-luas', old.id].includes(seen) ? [] : old.lines) };
})(window.LC);
