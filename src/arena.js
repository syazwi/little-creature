/* Gelanggang Rimba. The host simulates the duel from both players' inputs. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var bounds = { left: 44, right: 436, top: 79, bottom: 218 };
  var pillars = [[144, 111, 18, 21], [318, 111, 18, 21], [144, 170, 18, 21], [318, 170, 18, 21]];
  var gates = [{ x: 240, y: bounds.top + 8 }, { x: 240, y: bounds.bottom - 8 }];
  var barHP = 100, hp = 2 * barHP, healHP = 30, speed = 91, radius = 6, announcement = 2.5;
  var dropHP = 25, dropLife = 14, dropFall = 0.4;
  var loans = {
    arena_sword: { name: 'Practice Sword', icon: 'i_parang', dmg: 3, reach: 24, cd: 0.45 },
    arena_bow: { name: 'Practice Bow', icon: 'i_busur_tenggiri', dmg: 2, ranged: true, range: 170, speed: 300, cd: 0.62, shot: 'arrow_ayer' }
  };
  var allies = {
    badang: { name: 'Badang', tex: 'npc_badangK_0', power: 10, cd: 1.4, speed: 47, range: 19, tip: 'Heavy strikes' },
    lampir: { name: 'Nek Lampai', tex: 'npc_lampir_0', power: 6, cd: 1.65, speed: 46, range: 72, slow: 0.75, tip: 'Pepper slows foes' },
    bualang: { name: 'Sang Bualang', tex: 'npc_bualang_0', power: 7, cd: 1.25, speed: 69, range: 24, tip: 'Quick wind strikes' },
    jack: { name: 'Nakhoda Idris', tex: 'npc_jack12_0', power: 8, cd: 1.15, speed: 55, range: 20, tip: 'Quick blade' },
    kancil: { name: 'Sang Kancil', tex: 'kancil20_0', power: 5, cd: 0.9, speed: 79, range: 17, tip: 'Fast distraction' },
    tanggang: { name: 'Si Tanggang', tex: 'npc_tanggang_0', power: 6, cd: 1.1, speed: 66, range: 37, tip: 'Spirit strikes' },
    belalang: { name: 'Belalang', tex: 'npc_belalang_0', power: 6, cd: 1.3, speed: 58, range: 79, tip: 'Blowpipe darts' },
    semaun: { name: 'Awang Semaun', tex: 'npc_semaun_0', power: 9, cd: 1.4, speed: 76, range: 22, tip: 'Fast charges' },
    anak: { name: 'Anak Putih', tex: 'anak20_muda', power: 8, cd: 1.25, speed: 57, range: 22, tip: 'Tail strikes' },
    kudin: { name: 'Kudin', tex: 'npc18_kudin_0', power: 5, cd: 1.4, speed: 58, range: 39, slow: 0.65, tip: 'Smoke slows foes' },
    sekawan: { name: 'Leman', tex: 'npc18_leman_0', power: 7, cd: 1.45, speed: 46, range: 67, slow: 0.65, tip: 'Thrown fruit slows foes' },
    sani: { name: 'Sani', tex: 'npc18_sani_0', power: 6, cd: 1.2, speed: 53, range: 48, slow: 0.55, tip: 'Song slows foes' }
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
  var abilities = {
    batu: { name: 'Sumpahan Batu', icon: 'ic_batu', cd: 10, range: 47, power: 5, stun: 0.9, color: 0xb0d7f2, tip: 'Petrify nearby foes' },
    langkah: { name: 'Langkah Semaun', icon: 'ic_langkah', cd: 7, dash: 62, color: 0xffd166, tip: 'Leap in the direction you face' },
    angin: { name: 'Angin Bualang', icon: 'ic_angin', cd: 8, range: 52, power: 5, shove: 26, color: 0xc8edff, tip: 'Push foes back and clear shots' },
    lagu: { name: 'Lagu Mayang', icon: 'ic_mayang', cd: 10, range: 65, power: 3, stun: 0.75, color: 0x9ae8e0, tip: 'Trance nearby foes' },
    pantul: { name: 'Mantera Pantul', icon: 'mantera_pantul', cd: 6, reflect: 0.95, color: 0xb6f7e6, tip: 'Reflect incoming shots' },
    hilai: { name: 'Hilai Maya', icon: 'ic_hilai', cd: 11, range: 61, stun: 0.7, shove: 19, color: 0xe8e0ff, tip: 'Frighten and scatter nearby foes' },
    suria: { name: 'Mantera Suria', icon: 'ic_suria', cd: 7, shot: 'suria_orb', color: 0xffd166, tip: 'Fire a sun spell ahead' },
    bulatan: { name: 'Bulatan Hijau', icon: 'ic_nek', cd: 11, guard: 3.2, color: 0xa9df82, tip: 'Reduce incoming damage briefly' },
    lada: { name: 'Serbuk Lada', icon: 'ic_nek', cd: 8, shot: 'serbuk_lada', color: 0xffa76f, tip: 'Throw pepper that slows on impact' },
    restu: { name: 'Restu Ibu', icon: 'ic_batu', passive: true, color: 0xffe0a1, tip: 'Survive one knockout automatically' }
  };
  var spells = {
    suria: { damage: 18, speed: 255, reach: 178, shot: 'suria_orb' },
    lada: { damage: 10, speed: 204, reach: 122, shot: 'serbuk_lada', slow: 1.7 }
  };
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
      if (!sl || sl.n <= 0) return;
      if (weapon(sl.id) && !ids.includes(sl.id)) ids.push(sl.id);
    });
    var selected = Object.keys(LC.SPIRITS).filter(function (id) { return spirits[id]?.friend || id === 'naga' && q.nagaRide; });
    if (Number(q.badang) >= 3) selected.push('badang');
    if (q.nekLampir) selected.push('lampir');
    if (q.bualang) selected.push('bualang');
    if (LC.C12.step({ quests: q }) >= LC.C12.end) selected.push('jack');
    if (q.c20kancil) selected.push('kancil');
    if (LC.C18.step({ quests: q }) >= LC.C18.end) selected.push('kudin', 'sekawan', 'sani');
    if (q.tanggang >= 3 || s?.escort === 'tanggang') selected.push('tanggang');
    if (q.c10with || q.c10won || q.ch10 >= 5) selected.push('belalang');
    if (q.ch2 >= 8) selected.push('semaun');
    if (q.c20hatch != null) selected.push('anak');
    var skills = {
      batu: q.tanggang >= 2 || s?.folk?.tanggang?.pts >= 12,
      langkah: q.ch2 >= 8, angin: q.bualang, lagu: q.laguMayang, pantul: q.c13Learned,
      hilai: LC.C19.step({ quests: q }) >= LC.C19.end,
      suria: q.suria, bulatan: q.nekLampir, lada: q.nekLampir, restu: q.tanggang >= 4
    };
    return { weapons: ids, companions: selected, abilities: Object.keys(skills).filter(function (id) { return skills[id]; }) };
  }
  function profile(data) {
    function known(list, lookup) {
      return Array.isArray(list) ? Array.from(new Set(list.slice(0, 100).filter(lookup))) : [];
    }
    var out = {
      name: LC.Net.cleanName(data?.name) || 'Fighter',
      look: LC.Avatar.valid(data?.look),
      weapons: Array.from(new Set(Object.keys(loans).concat(known(data?.weapons, weapon)))),
      companions: known(data?.companions, function (id) { return own(allies, id); }),
      abilities: known(data?.abilities, function (id) { return own(abilities, id); })
    };
    out.choice = kit(data?.choice, out);
    return out;
  }
  function kit(choice, available) {
    return {
      name: available.name,
      look: available.look,
      weapon: available.weapons.includes(choice?.weapon) ? choice.weapon : 'arena_sword',
      ally: available.companions.includes(choice?.ally) ? choice.ally : '',
      abilities: [0, 1].map(function (i) {
        var id = choice?.abilities?.[i];
        return available.abilities.includes(id) && (i === 0 || id !== choice.abilities[0]) ? id : '';
      })
    };
  }
  function prepare(m, i, choice, available) {
    if (m.phase !== 'prepare' || m.ready[i]) return false;
    Object.assign(m.players[i], kit(choice, available));
    return true;
  }
  function ready(m, i) {
    if (m.phase !== 'prepare' || m.ready[i]) return false;
    m.ready[i] = true;
    if (m.ready.every(Boolean)) {
      m.phase = 'fight';
      event(m, 'start');
    }
    return true;
  }
  function blocked(x, y, r) {
    return x < bounds.left + r || x > bounds.right - r || y < bounds.top + r || y > bounds.bottom - r ||
      pillars.some(function (p) { return x > p[0] - r && x < p[0] + p[2] + r && y > p[1] - r && y < p[1] + p[3] + r; });
  }
  function move(e, dx, dy, r) {
    if (!blocked(e.x + dx, e.y, r)) e.x += dx;
    if (!blocked(e.x, e.y + dy, r)) e.y += dy;
  }
  function clear(a, b, padding) {
    var d = distance(a, b), steps = Math.ceil(d / 5);
    for (var i = 1; i < steps; i++) {
      if (blocked(a.x + (b.x - a.x) * i / steps, a.y + (b.y - a.y) * i / steps, padding || 0)) return false;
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
    var m = { match: 1, retry: [false, false], ready: [false, false], phase: 'prepare', age: 0, winner: null, reason: '', uid: 0,
      healDrop: null, nextHeal: healDelay(),
      gates: gates.map(function (_, i) { return { left: 11 + i * 10, next: 0, warned: false, mob: null }; }),
      players: [profile(host), profile(guest)].map(function (p) { return kit(p.choice, p); }), summons: [null, null], shots: [], events: [] };
    m.players.forEach(function (p, i) {
      Object.assign(p, { id: 'p' + i, x: i ? 377 : 103, y: 148, face: i ? Math.PI : 0,
        hp: hp, cd: 0, slow: 0, stun: 0, guard: 0, reflect: 0, revived: false, cool: [0, 0], moving: false, used: false, healed: false });
    });
    return m;
  }
  function rematch(previous, host, guest) {
    var match = create(Object.assign({}, host, { choice: previous.players[0] }),
      Object.assign({}, guest, { choice: previous.players[1] }));
    match.match = previous.match + 1;
    return match;
  }
  function event(m, type, data) {
    m.events.push(Object.assign({ id: ++m.uid, type: type }, data));
    if (m.events.length > 28) m.events.shift();
  }
  function hit(m, target, amount, slow, from, melee) {
    if (target.guard > 0) {
      amount = Math.ceil(amount / 2);
      event(m, 'guard', { x: target.x, y: target.y });
    }
    var damage = Math.min(target.hp, amount);
    target.hp -= damage;
    if (!target.hp && target.abilities?.includes('restu') && !target.revived) {
      target.revived = true;
      target.hp = 16;
      target.guard = 1.2;
      event(m, 'ability', { kind: 'restu', x: target.x, y: target.y });
    }
    target.slow = Math.max(target.slow || 0, slow || 0);
    if (damage > 0) event(m, 'hit', { target: target.id, x: target.x, y: target.y, amount: damage, from: from ? from.id : null, melee: melee ? 1 : 0,
      weapon: melee && from ? from.weapon : undefined, heavy: (target.stone || 0) > 0 || from?.kind === 'giant' });
  }
  function opponents(m, i) {
    return [m.players[1 - i], m.summons[1 - i]].concat(m.gates.map(function (g) { return g.mob; }))
      .filter(function (e) { return e && e.hp > 0; });
  }
  function aimTarget(m, i, locked) {
    var p = m.players[i], enemies = opponents(m, i);
    var chosen = enemies.find(function (e) { return e.id === locked; });
    if (chosen) return chosen;
    var awake = enemies.filter(function (e) { return !e.asleep; });
    return nearest(p, awake.filter(function (e) { return clear(p, e); })) || nearest(p, awake);
  }
  function faceTarget(p, target) {
    if (target && distance(p, target) > 0.01) p.face = Math.atan2(target.y - p.y, target.x - p.x);
  }
  function projectile(kind) { return spells[kind] || weapon(kind); }
  function shoot(m, p, i, kind) {
    var w = projectile(kind);
    m.shots.push({ id: 'bolt' + (++m.uid), owner: i, weapon: kind, x: p.x + Math.cos(p.face) * 7,
      y: p.y + Math.sin(p.face) * 7, face: p.face, left: w.reach, hits: w.hits || 1, touched: [] });
  }
  function strike(m, p, i) {
    var w = weapon(p.weapon), fx = Math.cos(p.face), fy = Math.sin(p.face);
    p.cd = w.cd;
    event(m, 'attack', { actor: p.id, x: p.x, y: p.y, face: p.face, weapon: p.weapon });
    if (w.ranged) {
      shoot(m, p, i, w.id);
      return;
    }
    opponents(m, i).forEach(function (e) {
      var d = distance(p, e);
      if (d <= w.reach && (d < 8 || ((e.x - p.x) * fx + (e.y - p.y) * fy) / d >= w.arc) && clear(p, e)) hit(m, e, w.damage, w.slow, p, true);
    });
  }
  function cast(m, p, i, slot, target) {
    var id = p.abilities[slot], a = abilities[id];
    if (!a || a.passive || p.cool[slot] > 0) return;
    p.cool[slot] = a.cd;
    if (!a.dash) event(m, 'ability', { kind: id, actor: p.id, x: p.x, y: p.y });
    if (a.reflect) p.reflect = a.reflect;
    if (a.guard) p.guard = a.guard;
    if (a.shot) {
      faceTarget(p, target);
      shoot(m, p, i, id);
    }
    if (a.dash) {
      var x = p.x, y = p.y;
      var dx = Math.cos(p.face) * 4, dy = Math.sin(p.face) * 4;
      for (var j = 0; j < a.dash; j += 4) move(p, dx, dy, radius);
      event(m, 'dash', { kind: id, x: x, y: y, toX: p.x, toY: p.y, face: p.face });
    }
    if (!a.range) return;
    if (id === 'angin') m.shots = m.shots.filter(function (s) { return s.owner === i || distance(s, p) > a.range; });
    opponents(m, i).forEach(function (e) {
      var d = distance(p, e);
      if (d > a.range || !clear(p, e)) return;
      if (a.power) hit(m, e, a.power, 0, p);
      if (a.stun && e.hp > 0) {
        if (a.stun >= (e.stun || 0)) e.stunKind = id;
        e.stun = Math.max(e.stun || 0, a.stun); e.wind = 0;
        if (id === 'batu') {
          e.stone = a.stun;
          event(m, 'stone', { target: e.id, x: e.x, y: e.y });
        }
      }
      if (a.shove && d > 0) {
        var x = e.x, y = e.y;
        var dx = (e.x - p.x) / d * 3, dy = (e.y - p.y) / d * 3;
        for (var j = 0; j < a.shove; j += 3) move(e, dx, dy, radius);
        event(m, 'shove', { kind: id, target: e.id, x: x, y: y, toX: e.x, toY: e.y, face: Math.atan2(dy, dx) });
      }
    });
  }
  function walk(p, a, dt) {
    var x = Number.isFinite(a.x) ? clamp(a.x, -1, 1) : 0, y = Number.isFinite(a.y) ? clamp(a.y, -1, 1) : 0;
    var d = Math.hypot(x, y);
    p.moving = d > 0.09;
    if (p.moving) {
      p.face = Math.atan2(y, x);
      var stride = speed * dt * (p.slow ? 0.62 : 1) / Math.max(1, d);
      move(p, x * stride, y * stride, radius);
    }
  }
  function fighter(m, p, i, raw, dt) {
    var a = raw || {};
    p.cd = Math.max(0, p.cd - dt); p.slow = Math.max(0, p.slow - dt);
    p.stun = Math.max(0, p.stun - dt);
    if (p.stone > 0) p.stone = Math.max(0, p.stone - dt);
    p.guard = Math.max(0, p.guard - dt); p.reflect = Math.max(0, p.reflect - dt);
    p.cool = p.cool.map(function (left) { return Math.max(0, left - dt); });
    if (p.stun > 0) { p.moving = false; return; }
    walk(p, a, dt);
    if (a.summon === true && p.ally && !p.used) {
      p.used = true;
      m.summons[i] = { id: 'a' + i, kind: p.ally, x: p.x, y: p.y, hp: 30, left: 16, cd: 0.45, face: p.face, slow: 0 };
      event(m, 'summon', { x: p.x, y: p.y, ally: p.ally });
    }
    if (a.heal === true && !p.healed && p.hp < hp) {
      p.healed = true;
      healFighter(m, p, healHP);
    }
  }
  function healFighter(m, p, amount) {
    var heal = Math.min(amount, hp - p.hp);
    p.hp += heal;
    event(m, 'heal', { x: p.x, y: p.y, amount: heal });
  }
  function healDelay() { return 7 + Math.random() * 7; }
  var dropSpots = [];
  for (var y = bounds.top + 18; y <= bounds.bottom - 18; y += 19) {
    for (var x = bounds.left + 20; x <= bounds.right - 20; x += 29) {
      if (!blocked(x, y, 12) && gates.every(function (g) { return distance(g, { x: x, y: y }) > 26; })) dropSpots.push({ x: x, y: y });
    }
  }
  function updateHealing(m, dt) {
    var drop = m.healDrop;
    if (!drop) {
      m.nextHeal -= dt;
      if (m.nextHeal > 0) return;
      var spots = dropSpots.filter(function (spot) {
        return m.players.every(function (p) { return distance(p, spot) > 34; });
      });
      m.healDrop = Object.assign({ left: dropLife }, spots[Math.floor(Math.random() * spots.length)]);
      return;
    }
    var landing = drop.left > dropLife - dropFall;
    drop.left -= dt;
    if (drop.left > dropLife - dropFall) return;
    if (landing) event(m, 'healDrop', { x: drop.x, y: drop.y });
    var fighter = nearest(drop, m.players.filter(function (p) { return p.hp > 0 && p.hp < hp && distance(p, drop) <= 13; }));
    if (drop.left > 0 && !fighter) return;
    if (drop.left > 0) healFighter(m, fighter, dropHP);
    m.healDrop = null;
    m.nextHeal = healDelay();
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
    e.stun = Math.max(0, (e.stun || 0) - dt);
    if (e.stone > 0) e.stone = Math.max(0, e.stone - dt);
    if (!enemy || e.stun > 0) return;
    if (distance(e, enemy) > info.range || !clear(e, enemy)) { toward(e, enemy, info.speed, dt, radius); return; }
    if (e.cd <= 0) {
      e.cd = info.cd; e.face = Math.atan2(enemy.y - e.y, enemy.x - e.x);
      event(m, 'assist', { x: e.x, y: e.y, toX: enemy.x, toY: enemy.y });
      hit(m, enemy, info.power, info.slow, e);
    }
  }
  function updateGate(m, g, i, dt) {
    var mob = g.mob;
    if (!mob) {
      var kind = rotation[i][g.next];
      g.left -= dt;
      if (g.left <= announcement && !g.warned) { g.warned = true; event(m, 'gong', { gate: i, kind: kind }); }
      if (g.left > 0) return;
      g.mob = Object.assign({ id: 'm' + (++m.uid), kind: kind, variant: (g.wave || i * 4) % 8, face: i ? -Math.PI / 2 : Math.PI / 2,
        hp: monsters[kind].hp, age: 0, cd: 0.35, wind: 0, slow: 0, asleep: kind === 'giant' }, gates[i]);
      g.wave = g.mob.variant + 1;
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
    e.stun = Math.max(0, (e.stun || 0) - dt);
    if (e.stone > 0) e.stone = Math.max(0, e.stone - dt);
    if (e.swing > 0) e.swing = Math.max(0, e.swing - dt);
    var foes = m.players.concat(m.summons).filter(function (p) { return p && p.hp > 0; });
    if (e.age < 1.0 || e.stun > 0 || !foes.length) return;
    if (e.wind > 0) {
      e.wind -= dt;
      if (e.wind <= 0) {
        e.swing = 0.32;
        foes.forEach(function (p) {
          if (distance(e, p) <= spec.range && clear(e, p)) hit(m, p, spec.power, 0, e, true);
        });
        event(m, 'monsterHit', { x: e.x, y: e.y, kind: e.kind, face: e.face });
        e.cd = 0.85;
      }
      return;
    }
    var victim = nearest(e, foes), d = distance(e, victim);
    if (e.asleep && d > 39 && e.hp === spec.hp) return;
    if (e.asleep) event(m, 'monsterWake', { kind: e.kind, x: e.x, y: e.y });
    e.asleep = false;
    if (d > spec.range - 3 || !clear(e, victim)) toward(e, victim, spec.speed, dt, radius);
    else if (e.cd <= 0) {
      faceTarget(e, victim);
      e.wind = spec.wind;
      event(m, 'monsterWind', { kind: e.kind, x: e.x, y: e.y });
    }
  }
  function updateShots(m, dt) {
    m.shots = m.shots.filter(function (s) {
      var w = projectile(s.weapon), travel = Math.min(w.speed * dt, s.left), steps = Math.max(1, Math.ceil(travel / 4));
      for (var i = 0; i < steps; i++) {
        s.x += Math.cos(s.face) * travel / steps; s.y += Math.sin(s.face) * travel / steps;
        if (blocked(s.x, s.y, 0)) return false;
        var target = opponents(m, s.owner).find(function (e) { return !s.touched.includes(e.id) && distance(s, e) <= radius + 3; });
        if (target) {
          if (target.reflect > 0) {
            target.reflect = 0;
            s.owner = 1 - s.owner; s.face += Math.PI; s.touched = [];
            s.left = Math.max(s.left, w.reach * 0.6);
            event(m, 'ability', { kind: 'pantul', reflected: true, x: target.x, y: target.y });
            return true;
          }
          s.touched.push(target.id); hit(m, target, w.damage, w.slow, m.players[s.owner]);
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
    if (m.phase !== 'fight') return;
    m.age += dt;
    m.players.forEach(function (p, i) { fighter(m, p, i, inputs[i], dt); });
    updateHealing(m, dt);
    var canCast = m.players.map(function (p) { return p.stun <= 0 && p.hp > 0; });
    var targets = m.players.map(function (_, i) { return aimTarget(m, i, inputs[i]?.target); });
    m.players.forEach(function (p, i) {
      if (!canCast[i]) return;
      if (!p.moving) faceTarget(p, targets[i]);
      if (inputs[i]?.ability1 === true) cast(m, p, i, 0, targets[i]);
      if (inputs[i]?.ability2 === true) cast(m, p, i, 1, targets[i]);
    });
    // Both fighters who pressed attack this step get their swing, including a simultaneous knockout.
    m.players.forEach(function (p, i) {
      if (p.cd > 0 || p.stun > 0 || inputs[i]?.attack !== true) return;
      faceTarget(p, targets[i]);
      strike(m, p, i);
    });
    updateShots(m, dt);
    var alive = m.players.map(function (p) { return p.hp > 0; });
    if (alive[0] && alive[1]) {
      m.summons.forEach(function (e, i) { companion(m, e, i, dt); });
      m.gates.forEach(function (g, i) { updateGate(m, g, i, dt); });
      alive = m.players.map(function (p) { return p.hp > 0; });
    }
    if (!alive[0] || !alive[1]) finish(m, alive[0] === alive[1] ? null : alive[0] ? 0 : 1, 'knockout');
  }

  var corners = pillars.flatMap(function (p) {
    var gap = radius + 4, x0 = p[0] - gap, x1 = p[0] + p[2] + gap, y0 = p[1] - gap, y1 = p[1] + p[3] + gap;
    return [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x0, y: y1 }, { x: x1, y: y1 }];
  });

  function nextCorner(from, target) {
    if (clear(from, target, radius)) return target;
    var points = [from, target].concat(corners);
    var costs = points.map(function () { return Infinity; }), seen = new Set(), first = [];
    costs[0] = 0;
    for (;;) {
      var closest = -1;
      costs.forEach(function (cost, i) {
        if (!seen.has(i) && cost < (closest < 0 ? Infinity : costs[closest])) closest = i;
      });
      if (closest < 0) return target;
      if (closest === 1) return points[first[1]];
      seen.add(closest);
      points.forEach(function (point, i) {
        if (seen.has(i)) return;
        var cost = costs[closest] + distance(points[closest], point);
        if (cost < costs[i] && clear(points[closest], point, radius)) {
          costs[i] = cost;
          first[i] = closest ? first[closest] : i;
        }
      });
    }
  }

  function safePoint(x, y) {
    return { x: clamp(x, bounds.left + radius + 1, bounds.right - radius - 1),
      y: clamp(y, bounds.top + radius + 1, bounds.bottom - radius - 1) };
  }
  function steer(from, point, pace) {
    var dx = point.x - from.x, dy = point.y - from.y, d = Math.hypot(dx, dy) || 1;
    return { x: dx * pace / d, y: dy * pace / d };
  }
  function incomingShot(m, p) {
    return m.shots.find(function (s) {
      if (s.owner === 1) return false;
      var dx = p.x - s.x, dy = p.y - s.y, fx = Math.cos(s.face), fy = Math.sin(s.face);
      var along = dx * fx + dy * fy;
      return along > 0 && along < Math.min(s.left, 68) && Math.abs(dx * fy - dy * fx) < 13 && clear(s, p);
    });
  }

  function think(m) {
    var p = m.players[1], human = m.players[0], w = weapon(p.weapon);
    var nearby = m.gates.map(function (g) { return g.mob; }).filter(function (mob) { return mob && mob.hp > 0 && !mob.asleep; });
    var danger = nearby.find(function (mob) { return mob.wind > 0 && distance(p, mob) <= monsters[mob.kind].range + 6 && clear(p, mob); });
    var target = distance(p, human) <= (w.ranged ? 125 : 60) ? human : nearest(p, nearby.concat(human));
    var d = distance(p, target), visible = clear(p, target), shot = incomingShot(m, p), drop = m.healDrop;
    var reflecting = p.reflect > 0 || p.abilities.some(function (id, i) { return id === 'pantul' && p.cool[i] <= 0; });
    var input;
    if (danger) {
      var away = steer(danger, p, 40);
      input = steer(p, nextCorner(p, safePoint(p.x + away.x, p.y + away.y)), 0.94);
    } else if (shot && !reflecting) {
      var x = -Math.sin(shot.face) * 23, y = Math.cos(shot.face) * 23;
      if (blocked(p.x + x, p.y + y, radius)) { x = -x; y = -y; }
      input = steer(p, safePoint(p.x + x, p.y + y), 0.9);
    } else if (drop && p.hp <= hp - dropHP && distance(p, drop) < (p.hp < 0.6 * hp ? 130 : 65)) {
      input = steer(p, nextCorner(p, drop), 0.88);
    } else if (w.ranged && d < 48 && p.cd > 0.12) {
      var back = steer(target, p, 25);
      input = steer(p, safePoint(p.x + back.x, p.y + back.y), 0.72);
    } else {
      var approaching = d > (w.ranged ? 115 : w.reach - 5) || !visible;
      input = steer(p, approaching ? nextCorner(p, target) : target, approaching ? 0.88 : 0.15);
      input.attack = visible && d < w.reach - (w.ranged ? 12 : 1) && (!w.ranged || !target.reflect);
    }
    input.target = target.id;
    var ability = p.abilities.findIndex(function (id, i) {
      var a = abilities[id];
      if (!a || a.passive || p.cool[i] > 0) return false;
      if (a.reflect) return !!shot && !p.reflect;
      if (a.guard) return p.hp < 0.72 * hp && (!!danger || d < 46);
      if (a.dash) return !!danger || !w.ranged && visible && d > 60 && d < 105;
      if (danger || !visible) return false;
      if (a.shot) return d < projectile(id).reach * 0.78 && !target.reflect;
      return d < a.range - 6;
    });
    if (ability >= 0) input['ability' + (ability + 1)] = true;
    input.summon = !p.used && m.age >= 1.2 && (d < 76 || !!m.summons[0] || p.hp <= 0.64 * hp);
    input.heal = !p.healed && p.hp <= 0.66 * hp;
    return input;
  }

  function practice(player) {
    player = profile(player);
    var parts = LC.Avatar.decode(player.look);
    var look = [1, 2, 3, 0].find(function (id) { return id !== parts[0] && id !== parts[1]; });
    var rival = Object.assign({}, player, { name: 'Pendekar', look: look });
    var match = create(player, rival), next = 0, input = null;
    return {
      role: 'host', solo: true, state: match,
      prepare: function (choice) {
        if (prepare(match, 0, choice, player)) prepare(match, 1, match.players[0], rival);
      },
      startNow: function (choice) {
        if (choice) this.prepare(choice);
        ready(match, 1);
        ready(match, 0);
      },
      tryAgain: function () {
        if (match.phase !== 'done') return;
        this.state = match = rematch(match, player, rival);
        next = 0; input = null;
      },
      opponentInput: function () {
        if (match.phase !== 'fight' || match.age < 0.45) return null;
        if (match.age >= next) { next = match.age + 0.18; input = think(match); }
        return input;
      }
    };
  }

  LC.Arena = { width: 480, height: 264, bounds: bounds, pillars: pillars, gates: gates,
    hp: hp, barHP: barHP, healHP: healHP, dropHP: dropHP, dropLife: dropLife, dropFall: dropFall,
    allies: allies, abilities: abilities, monsters: monsters, rotation: rotation,
    weapon: weapon, projectile: projectile, loadout: loadout, profile: profile,
    create: create, walk: walk, prepare: prepare, ready: ready, step: step, finish: finish, practice: practice, rematch: rematch,
    opponents: opponents, aimTarget: aimTarget };
})(window.LC);
