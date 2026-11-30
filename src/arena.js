/* Gelanggang Rimba. The host simulates the duel from both players' inputs. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var bounds = { left: 44, right: 436, top: 79, bottom: 218 };
  var pillars = [[144, 111, 18, 21], [318, 111, 18, 21], [144, 170, 18, 21], [318, 170, 18, 21]];
  var gates = [{ x: 240, y: bounds.top + 8 }, { x: 240, y: bounds.bottom - 8 }];
  var hp = 100, speed = 91, radius = 6, announcement = 2.5;
  var loans = {
    arena_sword: { name: 'Practice Sword', icon: 'i_parang', dmg: 3, reach: 24, cd: 0.45 },
    arena_bow: { name: 'Practice Bow', icon: 'i_busur_tenggiri', dmg: 2, ranged: true, range: 170, speed: 300, cd: 0.62, shot: 'arrow_ayer' }
  };
  var allies = {
    badang: { name: 'Badang', tex: 'npc_badangK_0', power: 10, cd: 1.4, speed: 47, range: 19, tip: 'Heavy strikes' },
    lampir: { name: 'Nek Lampir', tex: 'npc_lampir_0', power: 6, cd: 1.65, speed: 46, range: 72, slow: 0.75, tip: 'Pepper slows foes' },
    bualang: { name: 'Sang Bualang', tex: 'npc_bualang_0', power: 7, cd: 1.25, speed: 69, range: 24, tip: 'Quick wind strikes' },
    jack: { name: 'Nakhoda Idris', tex: 'npc_jack12_0', power: 8, cd: 1.15, speed: 55, range: 20, tip: 'Quick blade' },
    kancil: { name: 'Sang Kancil', tex: 'kancil20_0', power: 5, cd: 0.9, speed: 79, range: 17, tip: 'Fast distraction' },
    sekawan: { name: 'Leman (Empat Sekawan)', tex: 'npc18_leman_0', power: 7, cd: 1.45, speed: 46, range: 67, slow: 0.65, tip: 'Thrown fruit slows foes' }
  };
  Object.keys(LC.SPIRITS).forEach(function (id) {
    var sp = LC.SPIRITS[id];
    var skill = {
      naga: { power: 7, range: 82, cd: 1.35, tip: 'Ranged water jet' },
      bunian: { power: 6, range: 53, slow: 0.6, tip: 'Slowing hex' },
      kenyalang: { power: 5, speed: 81, cd: 0.8, tip: 'Quick swoops' },
      nuno: { power: 9, speed: 43, cd: 1.5, tip: 'Heavy stone strikes' },
      semangat: { power: 6, range: 55, tip: 'Ranged spirit sparks' }
    }[id];
    allies[id] = Object.assign({ name: sp.name, tex: 'sp_' + id, power: 6, range: 22, speed: 56, cd: 1.15, tip: 'Spirit strikes' }, skill);
  });
  var monsters = {
    zombie: { name: 'Graveyard Zombie', tex: 'grave_zombie_0_0', anim: 'grave_zombie_0_walk', hp: 33, power: 10, speed: 36, range: 17, wind: 0.44 },
    siren: { name: 'Sea Ghost', tex: 'siren20_0_0', anim: 'siren20_0_swim', hp: 30, power: 10, speed: 42, range: 46, wind: 0.8 },
    raptor: { name: 'Pemburu Purba', tex: 'wild_raptor_0', anim: 'wild_raptor_walk', hp: 37, power: 12, speed: 63, range: 20, wind: 0.4 },
    giant: { name: 'Gergasi Bukit Pasir', tex: 'dune_giant_0', asleep: 'dune_giant_sleep_0', hp: 80, power: 24, speed: 34, range: 49, wind: 1.0 }
  };
  var rotation = [['zombie', 'raptor', 'giant'], ['siren', 'zombie', 'raptor']];
  var clamp = function (n, min, max) { return Math.max(min, Math.min(max, n)); };
  var distance = function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y); };
  var own = function (set, id) { return typeof id === 'string' && Object.prototype.hasOwnProperty.call(set, id); };

  function weapon(id) {
    var item = own(loans, id) ? loans[id] : own(LC.ITEMS, id) ? LC.ITEMS[id] : null;
    if (!item || !own(loans, id) && item.kind !== 'weapon') return null;
    var ranged = !!item.ranged, cd = clamp(item.cd || 0.45, 0.33, 0.9);
    return {
      id: id, name: item.name, tex: item.icon || 'i_' + id, ranged: ranged, cd: cd,
      damage: Math.round((ranged ? 19 : 26) * cd) + (item.stagger ? 2 : 0),
      reach: ranged ? Math.min(196, item.range || 150) : (item.reach || 20) + 6,
      shot: item.shot || 'arrow_ayer', sound: item.shotSound || (ranged ? 'toss' : 'swing'),
      speed: item.speed || 300, hits: item.hits || 1, arc: item.arc ?? 0.16,
      slow: item.slow ? 0.8 : item.stagger ? 0.45 : 0, ability: item.ability || ''
    };
  }
  function loadout(s) {
    var q = s?.quests || {}, ids = Object.keys(loans), spirits = s?.spirits || {};
    (Array.isArray(s?.inv) ? s.inv : []).forEach(function (sl) {
      if (sl && sl.n > 0 && weapon(sl.id) && !ids.includes(sl.id)) ids.push(sl.id);
    });
    var selected = Object.keys(LC.SPIRITS).filter(function (id) { return spirits[id]?.friend; });
    if (Number(q.badang) >= 3) selected.push('badang');
    if (q.nekLampir && !q.c13NekGone) selected.push('lampir');
    if (q.bualang) selected.push('bualang');
    if (LC.C12.step({ quests: q }) >= LC.C12.end) selected.push('jack');
    if (q.c20kancil) selected.push('kancil');
    if (LC.C18.step(s || {}) >= LC.C18.end) selected.push('sekawan');
    return { weapons: ids.map(weapon), companions: selected };
  }
  function kit(data) {
    return {
      name: LC.Net.cleanName(data?.name) || 'Fighter',
      weapon: (weapon(data?.weapon) || weapon('arena_sword')).id,
      ally: own(allies, data?.ally) ? data.ally : ''
    };
  }
  function blocked(x, y, r) {
    return x < bounds.left + r || x > bounds.right - r || y < bounds.top + r || y > bounds.bottom - r ||
      pillars.some(function (p) { return x > p[0] - r && x < p[0] + p[2] + r && y > p[1] - r && y < p[1] + p[3] + r; });
  }
  function move(e, dx, dy, r) {
    if (!blocked(e.x + dx, e.y, r)) e.x += dx;
    if (!blocked(e.x, e.y + dy, r)) e.y += dy;
  }
  function clear(a, b) {
    var d = distance(a, b), steps = Math.ceil(d / 5);
    for (var i = 1; i < steps; i++) {
      if (blocked(a.x + (b.x - a.x) * i / steps, a.y + (b.y - a.y) * i / steps, 0)) return false;
    }
    return true;
  }
  function toward(e, target, max, dt, r) {
    var d = Math.max(1, distance(e, target)), dx = (target.x - e.x) / d, dy = (target.y - e.y) / d;
    e.face = Math.atan2(dy, dx);
    var before = { x: e.x, y: e.y }, step = Math.min(d, max * dt * (e.slow > 0 ? 0.62 : 1));
    move(e, dx * step, dy * step, r);
    if (distance(e, before) < step * 0.4) {
      var side = e.y < (bounds.top + bounds.bottom) / 2 ? -1 : 1;
      if (Math.abs(dx) > Math.abs(dy)) move(e, 0, step * side, r);
      else move(e, e.x < 240 ? -step : step, 0, r);
    }
    e.moving = distance(e, before) > 0.01;
  }
  function create(host, guest) {
    var m = { phase: 'ready', left: 3, age: 0, winner: null, reason: '', uid: 0,
      gates: gates.map(function (_, i) { return { left: 11 + i * 10, next: 0, warned: false, mob: null }; }),
      players: [kit(host), kit(guest)], summons: [null, null], shots: [], events: [] };
    m.players.forEach(function (p, i) {
      Object.assign(p, { id: 'p' + i, x: i ? 377 : 103, y: 148, face: i ? Math.PI : 0,
        hp: hp, cd: 0, slow: 0, moving: false, used: false });
    });
    return m;
  }
  function event(m, type, data) {
    m.events.push(Object.assign({ id: ++m.uid, type: type }, data));
    if (m.events.length > 28) m.events.shift();
  }
  function hit(m, target, amount, slow) {
    target.hp = Math.max(0, target.hp - amount);
    target.slow = Math.max(target.slow || 0, slow || 0);
    event(m, 'hit', { target: target.id, x: target.x, y: target.y, amount: amount });
  }
  function opponents(m, i) {
    return [m.players[1 - i], m.summons[1 - i]].concat(m.gates.map(function (g) { return g.mob; }))
      .filter(function (e) { return e && e.hp > 0; });
  }
  function strike(m, p, i) {
    var w = weapon(p.weapon), fx = Math.cos(p.face), fy = Math.sin(p.face);
    p.cd = w.cd;
    event(m, 'attack', { actor: p.id, x: p.x, y: p.y, face: p.face, weapon: p.weapon });
    if (w.ranged) {
      m.shots.push({ id: 'bolt' + m.uid, owner: i, weapon: w.id, x: p.x + fx * 7, y: p.y + fy * 7,
        face: p.face, left: w.reach, hits: w.hits, touched: [] });
      return;
    }
    opponents(m, i).forEach(function (e) {
      var d = distance(p, e);
      if (d <= w.reach && (d < 8 || ((e.x - p.x) * fx + (e.y - p.y) * fy) / d >= w.arc) && clear(p, e)) hit(m, e, w.damage, w.slow);
    });
  }
  function fighter(m, p, i, raw, dt) {
    var a = raw || {}, x = Number.isFinite(a.x) ? clamp(a.x, -1, 1) : 0, y = Number.isFinite(a.y) ? clamp(a.y, -1, 1) : 0;
    var d = Math.hypot(x, y);
    p.cd = Math.max(0, p.cd - dt); p.slow = Math.max(0, p.slow - dt);
    p.moving = d > 0.09;
    if (p.moving) {
      p.face = Math.atan2(y, x);
      var step = speed * dt * (p.slow ? 0.62 : 1) / Math.max(1, d);
      move(p, x * step, y * step, radius);
    }
    if (a.summon === true && p.ally && !p.used) {
      p.used = true;
      m.summons[i] = { id: 'a' + i, kind: p.ally, x: p.x, y: p.y, hp: 30, left: 16, cd: 0.45, face: p.face, slow: 0 };
      event(m, 'summon', { x: p.x, y: p.y, ally: p.ally });
    }
  }
  function nearest(from, list) {
    return list.reduce(function (best, e) { return !best || distance(from, e) < distance(from, best) ? e : best; }, null);
  }
  function companion(m, e, i, dt) {
    if (!e) return;
    e.left -= dt;
    if (e.left <= 0 || e.hp <= 0) { m.summons[i] = null; return; }
    var info = allies[e.kind], enemy = nearest(e, opponents(m, i));
    e.cd -= dt; e.slow = Math.max(0, e.slow - dt); e.moving = false;
    if (!enemy) return;
    if (distance(e, enemy) > info.range || !clear(e, enemy)) { toward(e, enemy, info.speed, dt, radius); return; }
    if (e.cd <= 0) {
      e.cd = info.cd; e.face = Math.atan2(enemy.y - e.y, enemy.x - e.x);
      event(m, 'assist', { x: e.x, y: e.y, toX: enemy.x, toY: enemy.y });
      hit(m, enemy, info.power, info.slow);
    }
  }
  function updateGate(m, g, i, dt) {
    var mob = g.mob;
    if (!mob) {
      var kind = rotation[i][g.next];
      g.left -= dt;
      if (g.left <= announcement && !g.warned) { g.warned = true; event(m, 'gong', { gate: i, kind: kind }); }
      if (g.left > 0) return;
      g.mob = Object.assign({ id: 'm' + (++m.uid), kind: kind, face: i ? -Math.PI / 2 : Math.PI / 2,
        hp: monsters[kind].hp, age: 0, cd: 0.35, wind: 0, slow: 0, asleep: kind === 'giant' }, gates[i]);
      g.next = (g.next + 1) % rotation[i].length;
      event(m, 'spawn', { gate: i, kind: kind });
      return;
    }
    if (mob.hp <= 0) { g.mob = null; g.left = 17; g.warned = false; return; }
    updateMonster(m, mob, dt);
  }
  function updateMonster(m, e, dt) {
    var spec = monsters[e.kind];
    e.age += dt; e.cd -= dt; e.slow = Math.max(0, e.slow - dt); e.moving = false;
    var foes = m.players.concat(m.summons).filter(function (p) { return p && p.hp > 0; });
    if (e.age < 1.0 || !foes.length) return;
    if (e.wind > 0) {
      e.wind -= dt;
      if (e.wind <= 0) {
        foes.forEach(function (p) {
          if (distance(e, p) <= spec.range && clear(e, p)) hit(m, p, spec.power);
        });
        event(m, 'monsterHit', { x: e.x, y: e.y, kind: e.kind });
        e.cd = 0.85;
      }
      return;
    }
    var victim = nearest(e, foes), d = distance(e, victim);
    if (e.asleep && d > 39 && e.hp === spec.hp) return;
    e.asleep = false;
    if (d > spec.range - 3 || !clear(e, victim)) toward(e, victim, spec.speed, dt, radius);
    else if (e.cd <= 0) e.wind = spec.wind;
  }
  function updateShots(m, dt) {
    m.shots = m.shots.filter(function (s) {
      var w = weapon(s.weapon), travel = Math.min(w.speed * dt, s.left), steps = Math.max(1, Math.ceil(travel / 4));
      for (var i = 0; i < steps; i++) {
        s.x += Math.cos(s.face) * travel / steps; s.y += Math.sin(s.face) * travel / steps;
        if (blocked(s.x, s.y, 0)) return false;
        var target = opponents(m, s.owner).find(function (e) { return !s.touched.includes(e.id) && distance(s, e) <= radius + 3; });
        if (target) {
          s.touched.push(target.id); hit(m, target, w.damage, w.slow);
          if (!--s.hits) return false;
        }
      }
      s.left -= travel;
      return s.left > 0;
    });
  }
  function finish(m, winner, reason) {
    if (m.phase === 'done') return;
    m.phase = 'done'; m.winner = winner; m.reason = reason;
    m.players.forEach(function (p) { p.moving = false; });
  }
  function step(m, inputs, dt) {
    if (m.phase === 'done') return;
    if (m.phase === 'ready') {
      m.left -= dt;
      if (m.left <= 0) { m.phase = 'fight'; event(m, 'start'); }
      return;
    }
    m.age += dt;
    m.players.forEach(function (p, i) { fighter(m, p, i, inputs[i], dt); });
    // Both fighters who pressed attack this step get their swing, including a simultaneous knockout.
    m.players.forEach(function (p, i) { if (p.cd <= 0 && inputs[i]?.attack === true) strike(m, p, i); });
    updateShots(m, dt);
    var alive = m.players.map(function (p) { return p.hp > 0; });
    if (alive[0] && alive[1]) {
      m.summons.forEach(function (e, i) { companion(m, e, i, dt); });
      m.gates.forEach(function (g, i) { updateGate(m, g, i, dt); });
      alive = m.players.map(function (p) { return p.hp > 0; });
    }
    if (!alive[0] || !alive[1]) finish(m, alive[0] === alive[1] ? null : alive[0] ? 0 : 1, 'knockout');
  }

  LC.Arena = { width: 480, height: 264, bounds: bounds, pillars: pillars, gates: gates,
    hp: hp, announcement: announcement, allies: allies, monsters: monsters, rotation: rotation,
    weapon: weapon, loadout: loadout, kit: kit, create: create, step: step, finish: finish };
})(window.LC);
