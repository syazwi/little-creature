/* Joining a duel and preparing gear in the arena. */
window.LC = window.LC || {};
LC.ArenaLobby = (function (LC) {
  'use strict';
  var el, world, pending, arena;
  function node(key) { return el.querySelector('[data-field="' + key + '"]'); }
  function build() {
    el = document.createElement('div');
    el.id = 'arena-lobby';
    el.innerHTML = '<div class="card" data-field="join-card" role="dialog" aria-label="Enter Gelanggang Rimba">' +
      '<h2>Enter Gelanggang Rimba</h2><p class="sub">Host or join a private duel, or fight AI offline.</p>' +
      '<div class="kit"><label>Fighter name<input data-field="name" maxlength="12" autocomplete="off"></label>' +
      '<label data-field="slot-label">Save slot<select data-field="slot"></select></label></div>' +
      '<div class="cols"><div class="col"><button data-field="host">Host duel</button></div>' +
      '<div class="col"><input class="code" data-field="code" maxlength="5" autocomplete="off" placeholder="CODE" aria-label="Duel code">' +
      '<button data-field="join">Join duel</button></div></div>' +
      '<button data-field="ai">Fight AI</button><p class="status" data-field="status" aria-live="polite"></p>' +
      '<button data-field="back" class="alt">Leave arena</button></div>' +
      '<div class="card" data-field="prep-card" role="dialog" aria-label="Prepare for the duel" hidden>' +
      '<div class="prep-head"><h2 data-field="prep-title">Prepare for the duel</h2><span data-field="countdown" role="timer"></span></div>' +
      '<div class="kit">' +
      '<label>Weapon<select data-field="weapon"></select></label><label>Healing item<select data-field="item"></select></label>' +
      '<label>Companion<select data-field="ally"></select></label><p class="kit-note">Summon and healing items can each be used once.</p>' +
      '<label>Ability 1<select data-field="ability1"></select></label><label>Ability 2<select data-field="ability2"></select></label>' +
      '</div><p data-field="skills-hint" class="sub"></p><button data-field="leave" class="alt">Leave arena</button></div>';
    document.body.appendChild(el);
    node('host').onclick = function () { connect('host'); };
    node('join').onclick = function () { connect('guest'); };
    node('ai').onclick = practice;
    node('back').onclick = node('leave').onclick = function () { arena?.requestExit(); };
    node('code').oninput = function () { this.value = this.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); };
    node('code').onkeydown = function (e) { if (e.key === 'Enter') connect('guest'); };
    ['weapon', 'item', 'ally', 'ability1', 'ability2'].forEach(function (key) {
      node(key).onchange = function () {
        var twin = key === 'ability1' ? 'ability2' : key === 'ability2' ? 'ability1' : '';
        if (twin && this.value && this.value === node(twin).value) node(twin).value = '';
        submit();
      };
    });
    el.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Escape') arena?.requestExit();
    });
  }

  function status(text, error) {
    var s = node('status');
    s.textContent = text;
    s.classList.toggle('err', !!error);
  }
  function setBusy(value) {
    ['name', 'slot', 'host', 'code', 'join'].forEach(function (id) { node(id).disabled = value; });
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
    options('item', profile.items, function (id) {
      var it = A.supply(id);
      return it.name + ' · +' + it.heal + ' HP';
    }, profile.items.length ? 'None' : 'No healing item in bag', choice.item);
    options('ally', profile.companions, function (id) {
      return A.allies[id].name + ' · ' + A.allies[id].tip;
    }, profile.companions.length ? 'Fight solo' : 'No companion unlocked', choice.ally);
    function abilityLabel(id) { return A.abilities[id].name + ' · ' + A.abilities[id].tip; }
    var empty = profile.abilities.length ? 'None' : 'No ability learned';
    options('ability1', profile.abilities, abilityLabel, empty, choice.abilities[0]);
    options('ability2', profile.abilities, abilityLabel, empty, choice.abilities[1]);
    node('skills-hint').textContent = 'Your loadout locks when the countdown ends.';
  }
  function submit() {
    arena?.room?.prepare({ weapon: node('weapon').value, item: node('item').value, ally: node('ally').value,
      abilities: [node('ability1').value, node('ability2').value] });
  }
  function open(fromWorld) {
    if (LC.Net.role) { fromWorld?.toast('Leave the farm co-op session before opening the arena.', 'ic_comp'); return; }
    if (arena) return;
    if (!el) build();
    if (LC.canFullscreen()) LC.setFullscreen(true);
    world = fromWorld || null;
    var source = world ? ['World', 'UI'] : ['Title'], manager = LC.game.scene;
    if (world) {
      world.ui.closeModal();
      LC.State.save();
    }
    source.forEach(function (key) { manager.pause(key); });
    arena = manager.getScene('Arena');
    manager.start('Arena', { returnTo: source });
    manager.bringToTop('Arena');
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
    node('join-card').hidden = false;
    node('prep-card').hidden = true;
    setBusy(false);
    status('');
    el.classList.add('open');
    if (!LC.MOBILE) node('name').focus();
  }
  function reset() {
    pending?.close();
    pending = arena = world = null;
    if (el) el.classList.remove('open');
  }
  function showPrep(m, visible) {
    if (!el || !arena?.room) return;
    var preparing = m.phase === 'prepare' && visible;
    if (el.classList.contains('open') && !preparing && el.contains(document.activeElement)) document.activeElement.blur();
    el.classList.toggle('open', preparing);
    if (preparing) {
      var label = Math.ceil(m.left) + ' s';
      if (node('countdown').textContent !== label) node('countdown').textContent = label;
    }
  }
  function fighterProfile(name) {
    var slot = +node('slot').value;
    var save = world ? world.S : slot ? LC.State.readSlot(slot) : null;
    var gear = LC.Arena.loadout(save), selected = save?.inv?.[save.sel]?.id;
    return LC.Arena.profile(Object.assign(gear, { name: name,
      choice: { weapon: selected, ally: save?.companion, abilities: gear.abilities.slice(0, 2) } }));
  }
  function startDuel(room, profile) {
    pending = null;
    arena.enterDuel(room);
    if (el.contains(document.activeElement)) document.activeElement.blur();
    fillPrep(profile);
    node('prep-title').textContent = room.solo ? 'Prepare to fight AI' : 'Prepare for the duel';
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
    if (role === 'host') {
      if (el.contains(document.activeElement)) document.activeElement.blur();
      el.classList.remove('open');
      arena.showHostWait('');
    } else status('Joining the arena…');
    pending = LC.openArenaRoom(role, code, profile, {
      ready: function (invite) {
        arena.showHostWait(invite);
      },
      error: function (message) {
        pending = null;
        arena.showHostWait(null);
        el.classList.add('open');
        setBusy(false);
        status(message, true);
      },
      start: function (room) { startDuel(room, profile); }
    });
  }
  return { open: open, reset: reset, practice: practice, showPrep: showPrep, get isOpen() { return !!el?.classList.contains('open'); } };
})(window.LC);

(function (LC) {
  'use strict';
  var old = LC.NEWS, id = 'v3.42-arena-ai', seen;
  try { seen = localStorage.getItem('littleCreature.newsSeen'); } catch (error) { /* storage unavailable */ }
  LC.NEWS = { id: id, lines: [
    { text: 'Choose Fight AI at the Gelanggang Rimba gate or while waiting for a friend. You have 30 seconds to pick your weapon, healing item, companion and story abilities.' }
  ].concat([id, 'v3.42-arena-preparation', 'v3.42-arena', 'v3.39-tanah-luas', old.id].includes(seen) ? [] : old.lines) };
})(window.LC);
