/* Loadout selection and private invitations for Gelanggang Rimba. */
window.LC = window.LC || {};
LC.ArenaLobby = (function (LC) {
  'use strict';
  var el, world, source, room, busy = false, loadout;
  function node(key) { return el.querySelector('[data-field="' + key + '"]'); }
  function build() {
    el = document.createElement('div');
    el.id = 'arena-lobby';
    el.innerHTML = '<div class="card" role="dialog" aria-modal="true" aria-label="Gelanggang Rimba">' +
      '<h2>Gelanggang Rimba</h2><p class="sub">1v1 duel with roaming monsters. Last player standing wins.</p>' +
      '<div class="kit"><label>Fighter name<input data-field="name" maxlength="12" autocomplete="off"></label>' +
      '<label data-field="slot-label">Save slot<select data-field="slot"></select></label>' +
      '<label>Weapon<select data-field="weapon"></select></label>' +
      '<label>Companion<select data-field="ally"></select></label></div>' +
      '<div class="cols"><div class="col"><button data-field="host">Host duel</button>' +
      '<label data-field="invite-label" hidden>Share this code<input data-field="invite" class="code" readonly></label></div>' +
      '<div class="col"><input class="code" data-field="code" maxlength="5" autocomplete="off" placeholder="CODE" aria-label="Friend’s duel code">' +
      '<button data-field="join">Join duel</button></div></div>' +
      '<p class="status" data-field="status" aria-live="polite"></p><button data-field="back" class="alt">Back</button></div>';
    document.body.appendChild(el);
    node('host').onclick = function () { connect('host'); };
    node('join').onclick = function () { connect('guest'); };
    node('back').onclick = close;
    node('slot').onchange = fillKit;
    node('invite').onclick = function () { this.select(); };
    node('code').oninput = function () { this.value = this.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); };
    node('code').onkeydown = function (e) { if (e.key === 'Enter') connect('guest'); };
    el.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Escape') close();
    });
  }
  function status(text, error) {
    var s = node('status');
    s.textContent = text;
    s.classList.toggle('err', !!error);
  }
  function setBusy(value) {
    busy = value;
    ['name', 'slot', 'weapon', 'ally', 'host', 'code', 'join'].forEach(function (id) { node(id).disabled = value; });
    node('back').textContent = value ? 'Cancel' : 'Back';
  }
  function fillKit() {
    var slot = +node('slot').value;
    var state = world ? world.S : slot ? LC.State.readSlot(slot) : null;
    loadout = LC.Arena.loadout(state);
    var weapons = loadout.weapons.map(function (w) {
      return new Option(w.name + ' · ' + (w.ability || (w.ranged ? 'Ranged' : 'Melee')), w.id);
    });
    var companions = [new Option(loadout.companions.length ? 'Fight solo' : 'No companion unlocked', '')];
    loadout.companions.forEach(function (id) {
      var info = LC.Arena.allies[id];
      companions.push(new Option(info.name + ' · ' + info.tip, id));
    });
    node('weapon').replaceChildren(...weapons);
    node('ally').replaceChildren(...companions);
    if (state?.companion && loadout.companions.includes(state.companion)) node('ally').value = state.companion;
  }
  function open(fromWorld) {
    if (LC.Net.role) { fromWorld?.toast('Leave the farm co-op session before opening the arena.', 'ic_comp'); return; }
    if (!el) build();
    if (el.classList.contains('open')) return;
    world = fromWorld || null;
    source = world ? ['World', 'UI'] : ['Title'];
    if (world) {
      world.ui.closeModal();
      LC.State.save();
    }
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
    node('invite-label').hidden = true;
    setBusy(false);
    fillKit();
    status('Choose one companion to summon during the duel.');
    source.forEach(function (key) { LC.game.scene.pause(key); });
    el.classList.add('open');
    if (!LC.MOBILE) node('name').focus();
  }
  function close() {
    if (!el?.classList.contains('open')) return;
    if (room) { room.close(); room = null; }
    el.classList.remove('open');
    source.forEach(function (key) { LC.game.scene.resume(key); });
    world = null;
  }
  function connect(role) {
    if (busy) return;
    var name = LC.Net.cleanName(node('name').value);
    var code = node('code').value.trim().toUpperCase();
    if (!name) { status('Enter your fighter name.', true); node('name').focus(); return; }
    if (role === 'guest' && !/^[A-Z0-9]{5}$/.test(code)) { status('Enter your friend’s five-character code.', true); node('code').focus(); return; }
    LC.Net.saveName(name);
    var profile = LC.Arena.kit({ name: name, weapon: node('weapon').value, ally: node('ally').value });
    setBusy(true);
    status(role === 'host' ? 'Opening the arena…' : 'Joining the arena…');
    room = LC.openArenaRoom(role, code, profile, {
      ready: function (invite) {
        node('invite-label').hidden = false;
        node('invite').value = invite;
        status('Waiting for your opponent.');
      },
      error: function (message) {
        room = null;
        node('invite-label').hidden = true;
        setBusy(false);
        status(message, true);
      },
      start: function (active) {
        el.classList.remove('open');
        room = null;
        world = null;
        LC.game.scene.start('Arena', { room: active, returnTo: source });
        LC.game.scene.bringToTop('Arena');
      }
    });
  }
  return { open: open, close: close, get isOpen() { return !!el?.classList.contains('open'); } };
})(window.LC);

(function (LC) {
  'use strict';
  var old = LC.NEWS, id = 'v3.42-arena', seen;
  try { seen = localStorage.getItem('littleCreature.newsSeen'); } catch (error) { /* storage unavailable */ }
  LC.NEWS = { id: id, lines: [
    { text: 'Gelanggang Rimba replaces Tanah Luas. Host or join a 1v1 duel from the title screen, or use Nenek’s jetty after the Season 1 epilogue.' },
    { text: 'Watch the monster gates and choose when to summon your companion. The last fighter standing wins.' }
  ].concat(seen === id || seen === 'v3.39-tanah-luas' || seen === old.id ? [] : old.lines) };
})(window.LC);
