/* Lima Pendekar: the rules. Runs with a fixed step, uses only plain data in the match state, and never touches Phaser,
 * the page, sound, Math.random or the clock, so the same seed and inputs always give the same match.
 * State and input shapes: docs/gelanggang-moba.md, section 8. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, M = LC.MobaMap, HR = 8;
  var GC = 64, GW = Math.ceil(D.w / GC), GH = Math.ceil(D.h / GC);

  // ------------------------------------------------------------------ small helpers
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function random(m) {   // mulberry32, kept in the state
    var a = m.rng = m.rng + 0x6D2B79F5 | 0, t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  function emit(m, type, data) {
    var e = data || {};
    e.id = ++m.lastEvent; e.type = type; e.t = m.t;
    m.events.push(e);
    return e;
  }
  function at(pair, level) { return pair[0] + pair[1] * (level - 1); }
  function spec(h) { return D.heroes[h.kind]; }
  function powerOf(e) { return e.type === 'hero' ? at(spec(e).power, e.level) : e.power; }
  function defenceOf(m, e) {
    if (e.type === 'hero') return at(spec(e).def, e.level);
    if (e.type === 'tower') return D.towers[e.tier].def * (m.dusk ? 0.5 : 1);
    return D.laskar[e.kind].def;
  }
  function sizeOf(e) { return e.type === 'hero' ? HR : e.type === 'tower' ? D.towers[e.tier].r : D.laskar[e.kind].r; }
  // how close a middle must be for a blow of this range: big things can be hit from further away
  function reach(range, e) { return range + Math.max(0, sizeOf(e) - HR); }
  function effect(e, kind) {
    if (e.effects) for (var i = 0; i < e.effects.length; i++) if (e.effects[i].kind === kind) return e.effects[i];
    return null;
  }
  function afflict(m, e, kind, left, amount, extra) {
    if (!e.effects || e.hp <= 0) return;
    if (kind === 'slow' && effect(e, 'steady')) return;
    var f = effect(e, kind);
    if (!f) e.effects.push(f = { kind: kind, left: 0, amount: 0 });
    f.left = Math.max(f.left, left);
    f.amount = Math.max(f.amount, amount || 0);
    if (extra) for (var k in extra) f[k] = extra[k];
    if (kind === 'stun') {
      e.wind = 0; e.recall = 0; e.dash = null;
      if (e.type === 'hero') emit(m, 'stun', { who: e.id, x: e.x, y: e.y });
    }
  }
  function skillOf(h, slot) { return spec(h).skills[slot]; }
  function opened(h, slot) { return h.level >= D.unlock[slot]; }
  function damage(h, sk) { return sk.dmg ? sk.dmg[0] + sk.dmg[1] * (h.level - 1) + sk.dmg[2] * powerOf(h) : 0; }

  // ------------------------------------------------------------------ who is near: a grid of 64 px cells, filled each step
  var cells = [], pools = [[], [], [], [], [], []], pool = 0, byId = new Map();
  for (var c = 0; c < GW * GH; c++) cells.push([]);
  function fill(m) {
    var i, u;
    for (i = 0; i < cells.length; i++) cells[i].length = 0;
    byId.clear();
    for (i = 0; i < m.heroes.length; i++) { u = m.heroes[i]; byId.set(u.id, u); if (u.hp > 0) put(u); }
    for (i = 0; i < m.laskar.length; i++) { u = m.laskar[i]; byId.set(u.id, u); if (u.hp > 0) put(u); }
    for (i = 0; i < m.towers.length; i++) { u = m.towers[i]; byId.set(u.id, u); }
  }
  function put(u) { cells[clamp(Math.floor(u.y / GC), 0, GH - 1) * GW + clamp(Math.floor(u.x / GC), 0, GW - 1)].push(u); }
  // living heroes and laskar of `team` (or of both, with -1) whose middle is within r
  function near(x, y, r, team) {
    var out = pools[pool = (pool + 1) % pools.length], q = r + 6;
    out.length = 0;
    var x0 = Math.max(0, Math.floor((x - q) / GC)), x1 = Math.min(GW - 1, Math.floor((x + q) / GC));
    var y0 = Math.max(0, Math.floor((y - q) / GC)), y1 = Math.min(GH - 1, Math.floor((y + q) / GC));
    for (var cy = y0; cy <= y1; cy++) for (var cx = x0; cx <= x1; cx++) {
      var list = cells[cy * GW + cx];
      for (var i = 0; i < list.length; i++) {
        var u = list[i], dx = u.x - x, dy = u.y - y;
        if (u.hp > 0 && (team < 0 || u.team === team) && dx * dx + dy * dy <= r * r) out.push(u);
      }
    }
    return out;
  }
  function find(m, id) {
    if (!id) return null;
    var u = byId.get(id);
    if (u) return u;
    return m.heroes.find(function (h) { return h.id === id; }) || m.towers.find(function (t) { return t.id === id; }) ||
      m.laskar.find(function (l) { return l.id === id; }) || null;
  }
  function standing(m, team, tier, lane) {
    for (var i = 0; i < m.towers.length; i++) {
      var t = m.towers[i];
      if (t.team === team && t.tier === tier && (lane < 0 || t.lane === lane) && t.hp > 0) return t;
    }
    return null;
  }
  // an inner tower waits behind its outer one, and the core behind the first inner tower to fall
  function guarded(m, t) {
    if (t.tier === 'outer') return false;
    if (t.tier === 'inner') return !!standing(m, t.team, 'outer', t.lane);
    var n = 0;
    m.towers.forEach(function (o) { if (o.team === t.team && o.tier === 'inner' && o.hp > 0) n++; });
    return n >= 3;
  }

  // ------------------------------------------------------------------ a new match
  function create(options) {
    var o = options || {}, seed = (o.seed || 1) | 0;
    var m = { v: 1, seed: seed, rng: seed, t: 0, n: 0, phase: 'play', winner: -1, reason: '', dusk: false,
      nextWave: D.times.wave, waves: 0, lastId: 99, lastEvent: 0, firstKo: false,
      heroes: [], laskar: [], towers: [], camps: [], shots: [], zones: [], events: [] };
    var count = [0, 0];
    (o.heroes || []).slice(0, 10).forEach(function (p, i) {
      var kind = D.heroes[p.kind] && D.heroes[p.kind].hp ? p.kind : 'badang', team = p.team ? 1 : 0;
      m.heroes.push({ id: i + 1, type: 'hero', team: team, kind: kind, name: String(p.name || D.heroes[kind].short).slice(0, 12),
        job: D.jobs[p.job] ? p.job : 'mid', bot: !!p.bot, seat: count[team]++, x: 0, y: 0, vx: 0, vy: 0, fx: team ? -1 : 1, fy: 0,
        hp: D.heroes[kind].hp[0], max: D.heroes[kind].hp[0], shield: 0, shieldLeft: 0, level: 1, xp: 0, manik: D.start,
        act: 'stand', actT: 0, aimX: 0, aimY: 0, cds: [0, 0, 0], atkCd: 0, wind: 0, windOn: 0, count: 0, root: 0, dash: null, lock: 0,
        effects: [], recall: 0, back: 0, kos: 0, falls: 0, helps: 0, items: [], streak: 0, best: 0, slump: 0, razed: 0, dealt: 0,
        fightT: -99, hurtT: -99, hitHeroT: -99, hitHero: 0, hurtBy: {}, recap: {} });
      home(m.heroes[i]);
    });
    [0, 1].forEach(function (team) {
      M.towerSpots(team).forEach(function (s) {
        m.towers.push({ id: 11 + m.towers.length, type: 'tower', team: team, lane: s.lane, tier: s.tier, x: s.x, y: s.y,
          hp: D.towers[s.tier].hp, max: D.towers[s.tier].hp, target: 0, cd: 0, ramp: 0, escort: false, warn: 0 });
      });
    });
    emit(m, 'start', {});
    fill(m);
    return m;
  }
  function home(h) {
    var f = M.mirror(M.spots.fountain, h.team);
    h.x = f.x + (h.team ? -1 : 1) * ((h.seat % 2) * 16 - 4);
    h.y = f.y + (h.seat - 2) * 15;
    h.fx = h.team ? -1 : 1; h.fy = 0;
  }

  // ------------------------------------------------------------------ harm, and what follows from it
  // The one place where health goes down. what: attack, a skill's id, laskar, tower or burn
  function hurt(m, e, amount, from, what) {
    if (!(amount > 0) || e.hp <= 0 || m.phase === 'done') return 0;
    var hero = e.type === 'hero', byHero = from && from.type === 'hero';
    if (e.type === 'tower') {
      if (guarded(m, e)) return 0;
      if (byHero && !e.escort) amount *= D.alone;
    }
    if (hero) {
      var skin = spec(e).passive;
      if (skin.after && what !== 'burn' && m.t - e.hurtT >= skin.after) { amount *= skin.part; emit(m, 'skin', { who: e.id, x: e.x, y: e.y }); }
      if (what !== 'burn') e.hurtT = m.t;
      e.fightT = m.t;
      if (e.recall) { e.recall = 0; emit(m, 'recallStop', { who: e.id }); }
    }
    if (what !== 'burn') amount = amount * 100 / (100 + defenceOf(m, e));
    var full = amount;
    if (hero && e.shield > 0) { var soak = Math.min(e.shield, amount); e.shield -= soak; amount -= soak; }
    e.hp = Math.max(0, e.hp - amount);
    if (e.effects && !hero) e.hurtT = m.t;
    if (byHero) {
      from.fightT = m.t;
      if (hero) {
        e.hurtBy[from.id] = m.t;
        from.hitHeroT = m.t; from.hitHero = e.id;
        from.dealt += full;
      }
    }
    if (hero) {
      var key = (from ? from.type === 'hero' ? from.id : from.type : 0) + ':' + what, r = e.recap[key] || (e.recap[key] = { amount: 0, t: 0 });
      if (m.t - r.t > D.times.assist) r.amount = 0;
      r.amount += full; r.t = m.t;
    }
    if (hero || byHero) emit(m, 'hit', { target: e.id, from: from ? from.id : 0, x: Math.round(e.x), y: Math.round(e.y), amount: Math.round(full), what: what });
    if (e.hp <= 0) fall(m, e, from, what);
    return full;
  }
  function gain(m, h, xp, manik) {
    h.manik += manik;
    if (h.level >= 10) return;
    h.xp += xp;
    while (h.level < 10 && h.xp >= D.xp[h.level]) {
      var before = h.max;
      h.level++;
      h.max = at(spec(h).hp, h.level);
      if (h.hp > 0) h.hp += h.max - before;
      emit(m, 'level', { who: h.id, level: h.level });
    }
  }
  function fall(m, e, from, what) {
    var enemy = 1 - e.team;
    if (e.type === 'laskar') {
      var sharers = m.heroes.filter(function (h) { return h.team === enemy && h.hp > 0 && dist(h, e) <= D.share; });
      var part = sharers.length > 1 ? D.sharePart : 1;
      sharers.forEach(function (h) { gain(m, h, D.laskarPay.xp * part, D.laskarPay.manik * part); });
      if (from && from.type === 'hero') {
        from.manik += D.laskarPay.last;
        emit(m, 'last', { who: from.id, x: Math.round(e.x), y: Math.round(e.y), manik: D.laskarPay.last + (sharers.includes(from) ? D.laskarPay.manik * part : 0) });
      }
      return;
    }
    if (e.type === 'tower') {
      m.heroes.forEach(function (h) { if (h.team === enemy) gain(m, h, D.towerXp, D.towerPay); });
      if (from && from.type === 'hero') from.razed++;
      emit(m, 'tower', { tower: e.id, team: e.team, tier: e.tier, lane: e.lane, x: e.x, y: e.y, by: from ? from.id : 0 });
      if (e.tier === 'core') finish(m, enemy, 'core');
      return;
    }
    // a hero is knocked out. The last enemy hero to hurt them in 8 s is the finisher, whoever struck the last blow
    var by = from && from.type === 'hero' ? from : null, last = 0, K = D.ko;
    var helped = m.heroes.filter(function (h) { return h.team === enemy && e.hurtBy[h.id] !== undefined && m.t - e.hurtBy[h.id] <= D.times.assist; });
    if (!by) helped.forEach(function (h) { if (e.hurtBy[h.id] > last) { last = e.hurtBy[h.id]; by = h; } });
    var helpers = helped.filter(function (h) { return h !== by; });
    if (by) {
      var worth = Math.max(0.5, 1 - 0.25 * e.slump), xp = (K.xp + K.xpLevel * e.level) / (helpers.length + 1);
      by.kos++; by.streak++; by.slump = 0; by.best = Math.max(by.best, by.streak);
      gain(m, by, xp, K.finish * worth + (helpers.length ? 0 : K.share * worth) + (e.streak >= K.streak ? K.streakPay : 0));
      helpers.forEach(function (h) { h.helps++; h.slump = 0; gain(m, h, xp, K.share * worth / helpers.length); });
    }
    var recap = Object.keys(e.recap).filter(function (k) { return m.t - e.recap[k].t <= D.times.assist; })
      .map(function (k) { return { from: k.split(':')[0], what: k.split(':')[1], amount: Math.round(e.recap[k].amount) }; })
      .sort(function (a, b) { return b.amount - a.amount; }).slice(0, 3);
    emit(m, 'ko', { who: e.id, by: by ? by.id : 0, what: what, helps: helpers.map(function (h) { return h.id; }), x: Math.round(e.x), y: Math.round(e.y),
      first: !!by && !m.firstKo, streak: by ? by.streak : 0, ended: e.streak >= K.streak, court: M.inCourt(e.x, e.y), recap: recap });
    if (by) m.firstKo = true;
    e.falls++; e.slump++; e.streak = 0;
    e.hp = 0; e.shield = e.shieldLeft = 0; e.effects = []; e.wind = e.root = e.recall = 0; e.dash = null; e.lock = 0;
    e.act = 'ko'; e.actT = 0; e.vx = e.vy = 0; e.hurtBy = {};
    e.back = m.t + K.back + K.backLevel * e.level;
  }
  function finish(m, winner, reason) {
    if (m.phase === 'done') return;
    m.phase = 'done'; m.winner = winner; m.reason = reason;
    emit(m, 'end', { winner: winner, reason: reason });
  }
  function timeUp(m) {
    function count(team, f) { return m.towers.reduce(function (n, t) { return n + (t.team === team ? f(t) : 0); }, 0); }
    var stand = function (t) { return t.tier !== 'core' && t.hp > 0 ? 1 : 0; }, core = function (t) { return t.tier === 'core' ? t.hp : 0; };
    var kos = function (team) { return m.heroes.reduce(function (n, h) { return n + (h.team === team ? h.kos : 0); }, 0); };
    var by = [['towers', count(0, stand) - count(1, stand)], ['knockouts', kos(0) - kos(1)], ['health', Math.round(count(0, core)) - Math.round(count(1, core))]];
    for (var i = 0; i < 3; i++) if (by[i][1]) return finish(m, by[i][1] > 0 ? 0 : 1, by[i][0]);
    finish(m, -1, 'draw');
  }

  // ------------------------------------------------------------------ what a player may ask for
  function num(v) { return Number.isFinite(v) ? clamp(v, -1, 1) : 0; }
  var IDLE = { x: 0, y: 0, attack: false, target: 0, cast: null, recall: false };
  function clean(raw) {
    if (!raw || typeof raw !== 'object') return IDLE;
    var x = num(raw.x), y = num(raw.y), d = Math.hypot(x, y), c = raw.cast, cast = null;
    if (d > 1) { x /= d; y /= d; }
    if (c && typeof c === 'object' && (c.slot === 0 || c.slot === 1 || c.slot === 2)) {
      var ax = num(c.ax), ay = num(c.ay), n = Math.hypot(ax, ay);
      if (n > 1) { ax /= n; ay /= n; }
      cast = { slot: c.slot, ax: ax, ay: ay };
    }
    return { x: d < 0.12 ? 0 : x, y: d < 0.12 ? 0 : y, attack: raw.attack === true, cast: cast, recall: raw.recall === true,
      target: Number.isInteger(raw.target) && raw.target > 0 ? raw.target : 0 };
  }

  // ------------------------------------------------------------------ attacking
  function targetable(m, e, team) { return !!e && e.team !== team && e.hp > 0 && !(e.type === 'tower' && guarded(m, e)); }
  // the order from the plan: locked, weakest hero, a laskar this hit finishes, weakest laskar, tower, core
  function pickTarget(m, h, extra) {
    var range = spec(h).range + (extra || 0), locked = find(m, h.lock), hero = null, dying = null, weak = null, hit = powerOf(h);
    if (targetable(m, locked, h.team) && dist(h, locked) <= reach(range, locked)) return locked;
    var list = near(h.x, h.y, range, 1 - h.team);
    for (var i = 0; i < list.length; i++) {
      var u = list[i];
      if (u.type === 'hero') { if (!hero || u.hp < hero.hp) hero = u; }
      else {
        if (u.hp <= hit && (!dying || u.hp > dying.hp)) dying = u;
        if (!weak || u.hp < weak.hp) weak = u;
      }
    }
    if (hero || dying || weak) return hero || dying || weak;
    for (i = 0; i < m.towers.length; i++) { u = m.towers[i]; if (targetable(m, u, h.team) && dist(h, u) <= reach(range, u)) return u; }
    return null;
  }
  function shoot(m, from, target, kind, speed, amount, extra) {
    var s = { id: ++m.lastId, kind: kind, team: from.team, by: from.id, x: from.x, y: from.y, tx: target.x, ty: target.y,
      target: target.id, speed: speed, amount: amount };
    if (extra) for (var k in extra) s[k] = extra[k];
    m.shots.push(s);
  }
  function strike(m, h, target) {   // the wind-up is over: the blow lands, or the dart leaves
    var H = spec(h), extra = null, p = H.passive;
    h.count++;
    if (p.every && h.count % p.every === 0) extra = { slow: p.slow, slowFor: p.last };
    if (H.shot) shoot(m, h, target, 'attack', H.shot, powerOf(h), extra);
    else if (dist(h, target) <= reach(H.range, target) + 14) hurt(m, target, powerOf(h), h, 'attack');
  }

  // ------------------------------------------------------------------ skills
  function harm(m, h, sk, target) {   // what a landed skill does to one enemy
    hurt(m, target, damage(h, sk), h, sk.id);
    if (sk.stun) afflict(m, target, 'stun', sk.stun);
    if (sk.slow) afflict(m, target, 'slow', sk.slowFor, sk.slow);
    pepper(m, h, target);
  }
  function pepper(m, h, target) {
    var p = spec(h).passive;
    if (p.part && p.last && target.type === 'hero' && target.hp > 0) afflict(m, target, 'burn', p.last, target.max * p.part / p.last, { by: h.id });
  }
  function inCone(h, ax, ay, sk, u) {
    var dx = u.x - h.x, dy = u.y - h.y, d = Math.hypot(dx, dy);
    if (d > sk.range + sizeOf(u) * 0.5) return false;
    return d < 14 || (dx * ax + dy * ay) / d >= Math.cos(sk.half + Math.asin(Math.min(1, 6 / d)));
  }
  function cast(m, h, slot, ax, ay) {
    var sk = skillOf(h, slot), d = Math.hypot(ax, ay);
    var ux = d > 0.05 ? ax / d : h.fx, uy = d > 0.05 ? ay / d : h.fy, k = Math.hypot(ux, uy) || 1;
    ux /= k; uy /= k;
    if (d <= 0.05 && sk.shape === 'lob') { ax = ux * 0.6; ay = uy * 0.6; }
    h.cds[slot] = sk.cd; h.wind = 0; h.recall = 0;
    h.act = slot === 2 ? 'ult' : 'cast'; h.actT = 0; h.aimX = ux; h.aimY = uy;
    if (sk.shape !== 'self' && sk.shape !== 'slam') { h.fx = ux; h.fy = uy; }
    var e = emit(m, 'cast', { who: h.id, skill: sk.id, slot: slot, x: Math.round(h.x), y: Math.round(h.y), ax: ux, ay: uy });
    if (sk.shape === 'bolt') {
      m.shots.push({ id: ++m.lastId, kind: sk.id, team: h.team, by: h.id, slot: slot, x: h.x, y: h.y, tx: ux, ty: uy, line: true, left: sk.range, speed: sk.speed, hit: [] });
    } else if (sk.shape === 'cone') {
      near(h.x, h.y, sk.range + 8, 1 - h.team).slice().forEach(function (u) { if (inCone(h, ux, uy, sk, u)) harm(m, h, sk, u); });
    } else if (sk.shape === 'lob' || sk.shape === 'slam') {
      var x = sk.shape === 'lob' ? h.x + ax * sk.range : h.x, y = sk.shape === 'lob' ? h.y + ay * sk.range : h.y;
      zone(m, h, sk, slot, x, y);
      if (sk.shape === 'slam') h.root = sk.wait;
      e.tx = Math.round(x); e.ty = Math.round(y);
    } else if (sk.shape === 'self') {
      if (sk.shield) { h.shield = Math.max(h.shield, sk.shield[0] + sk.shield[1] * (h.level - 1)); h.shieldLeft = sk.last; }
      if (sk.steady) { h.effects = h.effects.filter(function (f) { return f.kind !== 'slow'; }); afflict(m, h, 'steady', sk.last); }
    } else if (sk.shape === 'hop') {   // away from the way you aim; the trap stays where you stood
      zone(m, h, sk, slot, h.x, h.y).trap = true;
      h.dash = { x: -ux * sk.range / 0.18, y: -uy * sk.range / 0.18, left: 0.18 };
    }
  }
  function zone(m, h, sk, slot, x, y) {
    var z = { id: ++m.lastId, kind: sk.id, team: h.team, by: h.id, slot: slot, shape: 'circle', x: x, y: y, ax: 0, ay: 0, r: sk.r, len: 0,
      wait: sk.wait || 0, full: sk.wait || 0, left: sk.last || 0, ticks: sk.ticks || 0, next: 0, bound: sk.shape === 'slam' };
    m.zones.push(z);
    return z;
  }
  function stepZone(m, z, dt) {   // false when it is over
    var h = find(m, z.by), sk = skillOf(h, z.slot);
    if (z.wait > 0) {
      if (z.bound) { if (h.hp <= 0 || effect(h, 'stun')) return false; z.x = h.x; z.y = h.y; }
      z.wait -= dt;
      if (z.wait > 0) return true;
      z.wait = 0;
      if (!z.left) {
        emit(m, 'burst', { kind: z.kind, by: z.by, x: Math.round(z.x), y: Math.round(z.y), r: z.r });
        near(z.x, z.y, z.r + 4, 1 - z.team).slice().forEach(function (u) { harm(m, h, sk, u); });
        return false;
      }
      return true;
    }
    z.left -= dt;
    if (z.trap) {
      var sprung = near(z.x, z.y, z.r * 0.7, 1 - z.team).some(function (u) { return u.type === 'hero'; });
      if (sprung) {
        emit(m, 'burst', { kind: z.kind, by: z.by, x: Math.round(z.x), y: Math.round(z.y), r: z.r });
        near(z.x, z.y, z.r + 4, 1 - z.team).slice().forEach(function (u) { harm(m, h, sk, u); });
        return false;
      }
      return z.left > 0;
    }
    z.next -= dt;
    if (z.next <= 0 && z.ticks > 0) {
      z.next += sk.last / sk.ticks; z.ticks--;
      var part = damage(h, sk) / sk.ticks;
      near(z.x, z.y, z.r + 4, 1 - z.team).slice().forEach(function (u) { hurt(m, u, part, h, sk.id); pepper(m, h, u); });
    }
    return z.left > 0;
  }
  function stepShot(m, s, dt) {   // false when it is gone
    var go = s.speed * dt;
    if (!s.line) {
      var t = find(m, s.target);
      if (t && t.hp > 0) { s.tx = t.x; s.ty = t.y; }
      var dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy);
      if (d > go + 4) { s.x += dx / d * go; s.y += dy / d * go; return true; }
      if (t && t.hp > 0) {
        var from = find(m, s.by);
        hurt(m, t, s.amount, from, s.kind === 'attack' ? 'attack' : s.kind);
        if (s.slow) afflict(m, t, 'slow', s.slowFor, s.slow);
      }
      return false;
    }
    var h = find(m, s.by), sk = skillOf(h, s.slot), x0 = s.x, y0 = s.y;
    go = Math.min(go, s.left);
    s.x += s.tx * go; s.y += s.ty * go; s.left -= go;
    var list = near((x0 + s.x) / 2, (y0 + s.y) / 2, go / 2 + sk.width + 10, 1 - s.team).slice();
    list.sort(function (a, b) { return (a.x - x0) * s.tx + (a.y - y0) * s.ty - (b.x - x0) * s.tx - (b.y - y0) * s.ty; });
    for (var i = 0; i < list.length; i++) {
      var u = list[i], along = clamp((u.x - x0) * s.tx + (u.y - y0) * s.ty, 0, go);
      if (s.hit.includes(u.id) || Math.hypot(u.x - x0 - s.tx * along, u.y - y0 - s.ty * along) > sk.width + sizeOf(u) * 0.8) continue;
      s.hit.push(u.id);
      harm(m, h, sk, u);
      if (!sk.pierce) { emit(m, 'burst', { kind: s.kind, by: s.by, x: Math.round(u.x), y: Math.round(u.y), r: 14 }); return false; }
    }
    return s.left > 0;
  }

  // ------------------------------------------------------------------ one hero, one step
  function speedOf(h) {
    var slow = effect(h, 'slow'), fast = effect(h, 'haste');
    return spec(h).speed * (1 + (fast ? fast.amount : 0)) * (1 - (slow ? slow.amount : 0));
  }
  function pushOut(m, h) {   // towers and cores are solid
    for (var i = 0; i < m.towers.length; i++) {
      var t = m.towers[i], min = D.towers[t.tier].r + HR - 2;
      if (t.hp <= 0) continue;
      var dx = h.x - t.x, dy = h.y - t.y, d = Math.hypot(dx, dy);
      if (d >= min) continue;
      if (d < 0.5) { dx = 0; dy = h.y < 480 ? 1 : -1; d = 1; }
      var side = h.vx * -dy + h.vy * dx >= 0 ? 1 : -1;   // slip round it, so nobody gets stuck head on
      M.move(h, t.x + dx / d * min - h.x - side * dy / d * 1.2, t.y + dy / d * min - h.y + side * dx / d * 1.2, HR);
    }
  }
  function stepHero(m, h, raw, dt) {
    var i;
    if (h.hp <= 0) {
      h.actT += dt;
      if (m.t >= h.back) {
        h.hp = h.max; h.act = 'stand'; h.actT = 0; h.recap = {}; h.fightT = h.hurtT = -99;
        home(h);
        emit(m, 'back', { who: h.id });
      }
      return;
    }
    var input = clean(raw), stun = effect(h, 'stun'), wasX = h.x, wasY = h.y;
    h.actT += dt;
    h.atkCd = Math.max(0, h.atkCd - dt);
    for (i = 0; i < 3; i++) h.cds[i] = Math.max(0, h.cds[i] - dt);
    if (h.shieldLeft > 0 && (h.shieldLeft -= dt) <= 0) h.shield = h.shieldLeft = 0;
    for (i = h.effects.length - 1; i >= 0; i--) {
      var f = h.effects[i];
      if (f.kind === 'burn') {
        f.wait = (f.wait || 0) + dt;
        if (f.wait >= 0.5) { f.wait -= 0.5; hurt(m, h, f.amount * 0.5, find(m, f.by), 'burn'); if (h.hp <= 0) return; }
      }
      f.left -= dt;
      if (f.left <= 0) h.effects.splice(i, 1);
    }
    var target = input.target ? find(m, input.target) : null;
    h.lock = target && targetable(m, target, h.team) && dist(h, target) < 300 ? target.id : 0;

    // health comes back away from a fight, and quickly at the fountain
    var f0 = M.mirror(M.spots.fountain, h.team), athome = Math.hypot(h.x - f0.x, h.y - f0.y) < 60;
    if (h.hp < h.max) {
      if (athome) h.hp = Math.min(h.max, h.hp + h.max * 0.15 * dt);
      else if (m.t - h.fightT > D.times.fight) h.hp = Math.min(h.max, h.hp + h.max * 0.015 * dt);
    }
    if (m.t >= D.times.income) h.manik += D.income * dt;

    var moving = (input.x || input.y) && !stun && !h.root && !h.dash;
    if (h.root > 0) h.root = Math.max(0, h.root - dt);
    if (h.dash) {
      var part = Math.min(dt, h.dash.left);
      M.move(h, h.dash.x * part, h.dash.y * part, HR);
      if ((h.dash.left -= dt) <= 1e-9) h.dash = null;
    }
    if (input.cast && !stun && !h.root && opened(h, input.cast.slot) && h.cds[input.cast.slot] <= 0) {
      cast(m, h, input.cast.slot, input.cast.ax, input.cast.ay);
      moving = moving && !h.root && !h.dash;
    }
    // Attack: hold it and you stand still only for the wind-up, so moving and attacking together works.
    // Moving without holding it breaks off the blow. The cooldown is spent either way.
    if (h.wind > 0) {
      target = find(m, h.windOn);
      if (moving && !input.attack || !targetable(m, target, h.team)) { h.wind = 0; h.act = 'stand'; h.actT = 0; }
      else {
        moving = false;
        if ((h.wind -= dt) <= 0) { h.wind = 0; strike(m, h, target); }
      }
    } else if (input.attack && !stun && !h.root && !h.dash) {
      target = pickTarget(m, h, 0);
      if (target && h.atkCd <= 0) {
        var d = dist(h, target) || 1, rate = spec(h).rate;
        h.fx = (target.x - h.x) / d; h.fy = (target.y - h.y) / d;
        h.wind = Math.min(0.26, 0.3 / rate); h.windOn = target.id; h.atkCd = 1 / rate;
        h.act = 'attack'; h.actT = 0; h.recall = 0;
        moving = false;
      } else if (!target && !moving) {   // nobody in reach: step up to the nearest one
        target = pickTarget(m, h, 40);
        if (target) { var way = M.steer(h.x, h.y, target.x, target.y); input = { x: way.x, y: way.y }; moving = true; }
      }
    }
    if (moving) {
      var v = speedOf(h) * dt;
      M.move(h, input.x * v, input.y * v, HR);
      var n = Math.hypot(input.x, input.y);
      h.fx = input.x / n; h.fy = input.y / n;
    }
    h.vx = (h.x - wasX) / dt; h.vy = (h.y - wasY) / dt;
    pushOut(m, h);
    // going home: stand still for 4 s
    if (h.recall > 0) {
      if (moving || stun || h.dash) { h.recall = 0; emit(m, 'recallStop', { who: h.id }); }
      else if ((h.recall += dt) >= D.times.recall) { h.recall = 0; home(h); emit(m, 'home', { who: h.id }); }
    } else if (input.recall && !moving && !stun && !athome && !h.wind && !h.root) { h.recall = dt; emit(m, 'recall', { who: h.id }); }
    var busy = h.act === 'attack' && h.actT < 0.42 || h.act === 'cast' && h.actT < 0.32 || h.act === 'ult' && h.actT < 0.7;
    if (stun) { if (h.act !== 'hurt') { h.act = 'hurt'; h.actT = 0; } }
    else if (!busy) { var now = moving && Math.abs(h.vx) + Math.abs(h.vy) > 12 ? 'walk' : 'stand'; if (h.act !== now) { h.act = now; h.actT = 0; } }
  }

  // ------------------------------------------------------------------ laskar
  function wave(m) {
    if (m.t < m.nextWave) return;
    var size = D.wave.length * 6;
    if (m.laskar.length + size > D.maxLaskar) { m.nextWave = m.t + 1; return; }   // too many: hold this wave back
    var minute = m.t / 60, first = m.waves === 0;
    m.waves++;
    m.nextWave = Math.max(m.nextWave, D.times.wave + D.times.waveEvery * (m.waves - 1)) + D.times.waveEvery;
    for (var k = 0; k < D.wave.length; k++) for (var lane = 0; lane < 3; lane++) for (var j = 0; j < 2; j++) {
      var team = m.waves + lane & 1 ? j : 1 - j, S = D.laskar[D.wave[k]], from = 34 + (D.wave.length - 1 - k) * 13;
      var p = M.lanePoint(lane, team ? M.laneLen[lane] - from : from), hp = Math.round(S.hp * (1 + D.laskarGrow.hp * minute));
      m.laskar.push({ id: ++m.lastId, type: 'laskar', team: team, kind: D.wave[k], lane: lane, x: p.x, y: p.y + (k % 2 ? 5 : -5), fx: team ? -1 : 1,
        hp: hp, max: hp, power: S.power * (1 + D.laskarGrow.power * minute), act: 'walk', actT: 0, cd: 0, wind: 0, target: 0, side: (k % 3 - 1) * 7,
        effects: [], hurtT: -99 });
    }
    if (first) emit(m, 'wave', {});
  }
  function lookFor(m, l, sight) {
    var list = near(l.x, l.y, sight, 1 - l.team), foe = null, hero = null, best = 1e9, bestHero = 1e9;
    for (var i = 0; i < list.length; i++) {
      var u = list[i], d = dist(l, u);
      if (u.type === 'hero') {
        var victim = m.t - u.hitHeroT < 1.5 ? find(m, u.hitHero) : null;
        if (victim && victim.team === l.team && dist(victim, l) < 130) return u.id;   // stand by our hero
        if (d < bestHero && d < 62) { hero = u; bestHero = d; }
      } else if (d < best) { foe = u; best = d; }
    }
    if (foe) return foe.id;
    for (i = 0; i < m.towers.length; i++) {
      var t = m.towers[i];
      if (t.team !== l.team && t.hp > 0 && dist(l, t) < 92 && !guarded(m, t)) return t.id;
    }
    return hero ? hero.id : 0;
  }
  function stepLaskar(m, l, dt, turn) {
    var S = D.laskar[l.kind], stun = effect(l, 'stun'), slow = effect(l, 'slow'), i;
    l.actT += dt; l.cd -= dt;
    for (i = l.effects.length - 1; i >= 0; i--) if ((l.effects[i].left -= dt) <= 0) l.effects.splice(i, 1);
    if (stun) { l.wind = 0; l.act = 'stand'; return; }
    if (turn) l.target = lookFor(m, l, l.kind === 'pipe' ? 100 : 78);
    var t = l.target ? find(m, l.target) : null;
    if (t && (t.hp <= 0 || t.type === 'tower' && guarded(m, t))) t = null;
    if (l.wind > 0) {
      if ((l.wind -= dt) > 0) return;
      l.wind = 0;
      if (t) {
        var power = l.power * (m.dusk ? 2 : 1) * (t.type === 'tower' ? D.siege : 1);
        if (S.shot) shoot(m, l, t, 'laskar', S.shot, power);
        else if (dist(l, t) <= reach(S.range, t) + 10) hurt(m, t, power, l, 'laskar');
      }
      return;
    }
    var gx, gy, pace = S.speed * (1 - (slow ? slow.amount : 0)) * dt, d;
    if (t && (d = dist(l, t)) <= reach(S.range, t)) {
      if (Math.abs(t.x - l.x) > 1) l.fx = t.x > l.x ? 1 : -1;
      if (l.cd <= 0) { l.cd = 1 / S.rate; l.wind = 0.18; l.act = 'attack'; l.actT = 0; }
      else if (l.act !== 'attack' || l.actT > 0.4) l.act = 'stand';
      gx = gy = 0;
    } else if (t) { gx = (t.x - l.x) / d; gy = (t.y - l.y) / d; }
    else {
      var a = M.along(l.lane, l.x, l.y), dir = l.team ? -1 : 1, p = M.lanePoint(l.lane, a.d + dir * 26);
      gx = p.x - l.x; gy = p.y + l.side - l.y; d = Math.hypot(gx, gy) || 1; gx /= d; gy /= d;
    }
    // keep a little room between friends
    var list = near(l.x, l.y, 11, l.team), px = 0, py = 0;
    for (i = 0; i < list.length; i++) {
      var o = list[i];
      if (o === l || o.type !== 'laskar') continue;
      var dx = l.x - o.x, dy = l.y - o.y, q = Math.hypot(dx, dy);
      if (q < 0.1) { dx = l.id % 2 ? 1 : -1; dy = l.id % 3 - 1; q = 1; }
      px += dx / q * (11 - q) * 0.09; py += dy / q * (11 - q) * 0.09;
    }
    if (gx || gy) {
      if (l.act !== 'walk') { l.act = 'walk'; l.actT = 0; }
      if (Math.abs(gx) > 0.2) l.fx = gx > 0 ? 1 : -1;
    }
    M.move(l, gx * pace + px, gy * pace + py, S.r);
  }

  // ------------------------------------------------------------------ towers
  function stepTower(m, t, dt) {
    var T = D.towers[t.tier], foe = 1 - t.team, list, i, u;
    if ((m.n + t.id) % 5 === 0) {   // is there anyone with the attackers to draw its fire?
      t.escort = false;
      list = near(t.x, t.y, T.range, foe);
      for (i = 0; i < list.length; i++) if (list[i].type === 'laskar') { t.escort = true; break; }
    }
    t.cd -= dt;
    if (t.cd > 0) return;
    var target = find(m, t.target), pick = null, angry = null, best = 1e9;
    list = near(t.x, t.y, T.range, foe);
    for (i = 0; i < list.length; i++) {
      u = list[i];
      if (u.type === 'hero' && m.t - u.hitHeroT < 1.2) {
        var victim = find(m, u.hitHero);
        if (victim && victim.team === t.team && dist(victim, t) <= T.range + 10) angry = u;
      }
    }
    if (angry) pick = angry;
    else if (target && target.hp > 0 && target.team === foe && dist(target, t) <= T.range) pick = target;
    else {
      for (i = 0; i < list.length; i++) {
        u = list[i];
        var d = dist(u, t) + (u.type === 'hero' ? 1000 : 0);
        if (d < best) { best = d; pick = u; }
      }
    }
    if (!pick) { t.target = 0; t.ramp = 0; t.cd = 0.1; return; }
    if (pick.id !== t.target) { t.ramp = 0; t.target = pick.id; }
    var power = T.power + T.grow * m.t / 60;
    if (pick.type === 'hero') { power *= 1 + Math.min(D.towerRampMax, D.towerRamp * t.ramp); t.ramp++; }
    t.cd = 1;
    shoot(m, t, pick, 'tower', 300, power);
    if (pick.type === 'hero') emit(m, 'shot', { tower: t.id, who: pick.id, x: t.x, y: t.y });
  }

  // ------------------------------------------------------------------ the step
  function keep(list, f) {   // filter in place
    var n = 0;
    for (var i = 0; i < list.length; i++) { var u = list[i]; if (f(u)) list[n++] = u; }
    list.length = n;
  }
  function alive(u) { return u.hp > 0; }
  function step(m, inputs, dt) {
    if (m.phase === 'done') return m;
    dt = dt || D.step;
    m.t += dt; m.n++;
    var i, n, back = m.n & 1;   // teams take turns at going first
    keep(m.events, function (e) { return m.t - e.t < 2; });
    if (!m.dusk && m.t >= D.times.dusk) { m.dusk = true; emit(m, 'dusk', {}); }
    wave(m);
    fill(m);
    n = m.heroes.length;
    for (i = 0; i < n; i++) { var k = back ? n - 1 - i : i; stepHero(m, m.heroes[k], inputs && inputs[k], dt); }
    n = m.laskar.length;
    for (i = 0; i < n; i++) { var l = m.laskar[back ? n - 1 - i : i]; if (l.hp > 0) stepLaskar(m, l, dt, (l.id + m.n) % 3 === 0); }
    n = m.towers.length;
    for (i = 0; i < n; i++) { var t = m.towers[back ? n - 1 - i : i]; if (t.hp > 0) stepTower(m, t, dt); }
    keep(m.shots, function (s) { return stepShot(m, s, dt); });
    keep(m.zones, function (z) { return stepZone(m, z, dt); });
    keep(m.laskar, alive);
    if (m.phase === 'play' && m.t >= D.times.end) timeUp(m);
    return m;
  }

  // ------------------------------------------------------------------ help with aiming (a tap, a bot, or the drawn shape)
  // Where to throw this skill by itself: { ax, ay, hero: it is aimed at a hero, any: it is aimed at anyone }
  function aim(m, h, slot, miss) {
    var sk = skillOf(h, slot), full = sk.shape === 'slam' ? sk.r : sk.shape === 'hop' ? 110 : sk.range || 0, best = null, score = -1;
    var list = sk.shape === 'self' ? [] : near(h.x, h.y, full + (sk.shape === 'lob' ? sk.r * 0.6 : 0), 1 - h.team).slice();
    if (sk.shape === 'self') return { ax: 0, ay: 0, hero: false, any: false };
    list.forEach(function (u) {
      var s;
      if (u.type === 'hero') s = 1000 + (h.lock === u.id ? 5000 : 0) + (1 - u.hp / u.max) * 300 - dist(h, u) * 0.5;
      else if (sk.shape === 'lob' || sk.shape === 'cone') s = 10 + list.filter(function (o) { return dist(o, u) < (sk.r || 30); }).length;
      else s = 20 - dist(h, u) * 0.1;
      if (s > score) { score = s; best = u; }
    });
    if (!best) return { ax: h.fx * 0.7, ay: h.fy * 0.7, hero: false, any: false };
    var d = dist(h, best), t = sk.shape === 'bolt' ? d / sk.speed : sk.shape === 'lob' ? (sk.wait || 0) * 0.8 : 0;
    var x = best.x + (best.vx || 0) * t + (miss ? miss.x : 0) - h.x, y = best.y + (best.vy || 0) * t + (miss ? miss.y : 0) - h.y, n = Math.hypot(x, y) || 1;
    if (sk.shape !== 'lob') return { ax: x / n, ay: y / n, hero: best.type === 'hero', any: true, on: best.id };
    var k = Math.min(1, n / sk.range) / n;
    return { ax: x * k, ay: y * k, hero: best.type === 'hero', any: true, on: best.id };
  }
  // would this throw touch an enemy hero right now? (the drawn shape turns gold)
  function touches(m, h, slot, ax, ay) {
    var sk = skillOf(h, slot), d = Math.hypot(ax, ay) || 1;
    return m.heroes.some(function (u) {
      if (u.team === h.team || u.hp <= 0) return false;
      if (sk.shape === 'cone') return inCone(h, ax / d, ay / d, sk, u);
      if (sk.shape === 'slam') return dist(h, u) <= sk.r + 4;
      if (sk.shape === 'lob') return Math.hypot(u.x - h.x - ax * sk.range, u.y - h.y - ay * sk.range) <= sk.r + 4;
      if (sk.shape !== 'bolt') return false;
      var along = clamp(((u.x - h.x) * ax + (u.y - h.y) * ay) / d, 0, sk.range);
      return Math.hypot(u.x - h.x - ax / d * along, u.y - h.y - ay / d * along) <= sk.width + HR * 0.8;
    });
  }

  LC.Moba = { create: create, step: step, aim: aim, touches: touches, pickTarget: pickTarget, near: near, find: find, fill: fill,
    guarded: guarded, standing: standing, targetable: targetable, power: powerOf, defence: defenceOf, damage: damage, speed: speedOf,
    skill: skillOf, opened: opened, effect: effect, dist: dist, clean: clean, hurt: hurt, gain: gain, random: random,
    xpPart: function (h) { return h.level >= 10 ? 1 : (h.xp - D.xp[h.level - 1]) / (D.xp[h.level] - D.xp[h.level - 1]); } };
})(window.LC);
