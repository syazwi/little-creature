/* Private arena invitations use the same PeerJS service as farm co-op. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var prefix = 'littlecreature-arena-', alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', protocol = 5;

  LC.openArenaRoom = function (role, code, profile, hooks) {
    var hosting = role === 'host', peer, conn, candidates = new Set(), timer, closed = false;
    var room = { role: role, started: false, lastHeard: 0, input: null, state: null, onLost: null,
      get connected() { return !closed && !!conn?.open; } };
    function send(channel, message) {
      try { if (channel?.open) channel.send(message); } catch (error) { /* closing sockets reject sends */ }
    }
    room.send = function (message) { if (!closed) send(conn, message); };
    room.prepare = function (choice) {
      if (closed || room.state?.phase !== 'prepare') return;
      if (hosting) LC.Arena.prepare(room.state, 0, choice, profile);
      else room.send({ t: 'kit', match: room.state.match, choice: choice });
    };
    room.startNow = function (choice) {
      if (!room.connected || room.state?.phase !== 'prepare') return;
      if (hosting) readyFighter(0, choice, profile);
      else room.send({ t: 'ready', match: room.state.match, choice: choice });
    };
    function readyFighter(i, choice, available) {
      if (!LC.Arena.prepare(room.state, i, choice, available)) return;
      LC.Arena.ready(room.state, i);
      room.send({ t: 'state', state: room.state });
    }
    room.tryAgain = function () {
      if (!room.connected || room.state?.reason !== 'knockout') return;
      if (hosting) voteRetry(0, room.state.match);
      else room.send({ t: 'retry', match: room.state.match });
    };
    function voteRetry(i, match) {
      var state = room.state;
      if (state.reason !== 'knockout' || state.match !== match) return;
      state.retry[i] = true;
      if (state.retry.every(Boolean)) {
        room.state = LC.Arena.rematch(state, profile, room.guest);
        room.input = null;
      }
      room.send({ t: 'state', state: room.state });
    }
    room.close = function (grace) {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      candidates.forEach(function (c) { c.close(); });
      if (grace) setTimeout(function () { peer?.destroy(); }, grace);
      else peer?.destroy();
    };
    function failure(message) {
      if (closed) return;
      room.close();
      if (room.started) room.onLost?.(message);
      else hooks.error(message);
    }
    function start(host, guest) {
      clearTimeout(timer);
      room.lastHeard = Date.now();
      room.started = true;
      room.guest = guest;
      room.state = LC.Arena.create(host, guest);
      hooks.start(room);
    }
    function listen(channel) {
      candidates.add(channel);
      var wait = setTimeout(function () { if (channel !== conn && candidates.has(channel)) channel.close(); }, 7000);
      function disconnected() {
        clearTimeout(wait);
        candidates.delete(channel);
        if (channel === conn) failure('The duel connection closed.');
      }
      channel.on('close', disconnected);
      channel.on('error', disconnected);
      channel.on('data', function (data) {
        if (closed || !data || typeof data !== 'object') return;
        if (hosting && data.t === 'hello' && channel !== conn) {
          if (room.started || data.v !== protocol) {
            send(channel, { t: 'reject', why: room.started ? 'That arena already has two fighters.' : 'Both fighters need the latest game version.' });
            setTimeout(function () { channel.close(); }, 200);
            return;
          }
          conn = channel;
          candidates.delete(channel);
          clearTimeout(wait);
          if (LC.Friends && data.profile) LC.Friends.met(data.profile.fc, data.profile.name);   // v3.46: played with recently
          var guest = LC.Arena.profile(data.profile);
          send(conn, { t: 'start', v: protocol, host: profile, guest: guest });
          start(profile, guest);
          return;
        }
        if (channel !== conn) return;
        if (!hosting && !room.started) {
          if (data.t === 'reject') failure(data.why);
          if (data.t === 'start' && data.v === protocol) {
            clearTimeout(wait);
            candidates.delete(channel);
            if (LC.Friends && data.host) LC.Friends.met(data.host.fc, data.host.name);
            start(data.host, data.guest);
          }
          return;
        }
        if (!room.started) return;
        if (hosting && data.t === 'input') {
          room.lastHeard = Date.now();
          room.input = { x: data.x, y: data.y, target: data.target, attack: data.attack, summon: data.summon,
            heal: data.heal, ability1: data.ability1, ability2: data.ability2 };
        } else if (hosting && data.t === 'kit' && data.match === room.state.match) {
          LC.Arena.prepare(room.state, 1, data.choice, room.guest);
        } else if (hosting && data.t === 'ready' && data.match === room.state.match) {
          readyFighter(1, data.choice, room.guest);
        } else if (hosting && data.t === 'retry') {
          voteRetry(1, data.match);
        } else if (hosting && data.t === 'forfeit') {
          LC.Arena.finish(room.state, 0, 'forfeit');
          room.send({ t: 'state', state: room.state });
        } else if (!hosting && data.t === 'state' && data.state?.players?.length === 2) {
          room.lastHeard = Date.now();
          room.state = data.state;
        }
      });
    }
    if (!LC.Net.available()) {
      setTimeout(function () { failure('The multiplayer library could not load.'); }, 0);
      return room;
    }
    if (hosting) {
      code = Array.from({ length: 5 }, function () { return alphabet[Math.floor(Math.random() * alphabet.length)]; }).join('');
    }
    try {
      peer = hosting ? new Peer(prefix + code, { debug: 0 }) : new Peer({ debug: 0 });
    } catch (error) {
      setTimeout(function () { failure('This device could not start multiplayer.'); }, 0);
      return room;
    }
    timer = setTimeout(function () {
      failure(hosting ? 'The invite server did not respond. Try again.' : 'No duel answered that code. Ask your friend for a fresh code.');
    }, 18000);
    peer.on('open', function () {
      if (closed) return;
      if (hosting) { clearTimeout(timer); hooks.ready(code); return; }
      conn = peer.connect(prefix + code, { reliable: true, serialization: 'json' });
      listen(conn);
      conn.on('open', function () { room.send({ t: 'hello', v: protocol, profile: profile }); });
    });
    peer.on('connection', function (channel) {
      if (hosting && !closed) listen(channel);
      else channel.close();
    });
    peer.on('error', function (err) {
      if (room.started) return; // The established data channel can outlive its signaling connection.
      failure(err.type === 'peer-unavailable' ? 'That duel code was not found.' :
        err.type === 'unavailable-id' ? 'That code is busy. Host again for another code.' : 'Could not connect to the invite server.');
    });
    peer.on('disconnected', function () { if (!room.started) failure('The invite server disconnected. Try again.'); });
    return room;
  };
})(window.LC);
