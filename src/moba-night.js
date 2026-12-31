/* Lima Pendekar: day and night. The time of the match says which it is, so every screen agrees without being told. At night
 * each side has its own spirits about: the sea princesses of Ulek Mayang on the River's side, zombies in the Rimba. They walk
 * their rounds, go for enemy heroes who come into their half, and never touch the team that lives there, a tower or a laskar.
 * At sunrise they are gone. A Commander can make them rush at the enemy heroes near them (Serbu: D.command.rush). Both kinds have the same numbers. Rules only, like moba-sim.js: the same seed gives the same
 * match. Numbers: D.night, and mayang and hutan in D.camps. The look is in scenes/MobaNight.js */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, M = LC.MobaMap, N = D.night, R = D.command.rush, S = null;   // S: what moba-sim.js lends (see wire)

  // on: it is night. left: seconds until that changes. since: seconds since it last did
  function at(t) {
    var k = t - N.first;
    if (k < 0) return { on: false, left: -k, since: t, first: true };
    k %= N.every;
    return k < N.last ? { on: true, left: N.last - k, since: k } : { on: false, left: N.every - k, since: k - N.last };
  }
  function post(b, leg) { return M.mirror(N.ways[b.way][leg], b.home); }
  function setup(m) {
    var camp = m.camps.reduce(function (n, b) { return Math.max(n, b.camp + 1); }, 0);
    m.night = false; m.eve = false;
    [0, 1].forEach(function (team) {
      N.ways.forEach(function (way, i) {
        var kind = N.kinds[team], C = D.camps[kind], p = M.mirror(way[0], team);
        m.camps.push({ id: ++m.lastId, type: 'beast', team: 2, home: team, kind: kind, camp: camp++, x: p.x, y: p.y, hx: p.x, hy: p.y, fx: team ? -1 : 1, hp: 0, max: C.hp, power: C.power,
          act: 'stand', actT: 0, asleep: false, back: N.first + i * N.gap, warned: false, target: 0, cd: 0, wind: 0, homeward: false, hurtT: -99, effects: [], turn: 0, off: false, jump: null, way: i, leg: 0, rest: 0, born: -99, rush: 0 });
      });
    });
  }
  function sky(m) {   // what the sky does now, and ten seconds of warning
    var q = at(m.t);
    if (q.on !== m.night) { m.night = q.on; m.eve = false; S.emit(m, 'sky', { is: q.on ? 'night' : 'day' }); }
    else if (!q.on && !m.eve && q.left <= N.warn) { m.eve = true; S.emit(m, 'sky', { is: 'soon' }); }
  }

  // ------------------------------------------------------------------ one spirit, one step
  function rise(m, b, C) {
    var late = m.t / 60, p = post(b, b.leg = 0);
    b.max = b.hp = Math.round(C.hp + C.more * late); b.power = C.power + C.fiercer * late;
    b.x = b.hx = p.x; b.y = b.hy = p.y; b.act = 'stand'; b.actT = 0; b.cd = 0.4; b.target = 0; b.wind = 0; b.rest = 1; b.hurtT = -99; b.effects = []; b.born = m.t; b.rush = 0;
    while (b.back <= m.t) b.back += N.every;   // once a night
    S.emit(m, 'rise', { kind: b.kind, x: b.x, y: b.y });
  }
  function rest(b) { b.act = 'ko'; b.actT = 0; b.hp = 0; b.target = 0; b.wind = 0; b.rush = 0; b.effects = []; }
  // an enemy hero in its own half, whom it can see, and not too far from its round
  function fits(b, t, far) {
    return !!t && t.type === 'hero' && t.hp > 0 && t.seen && !t.rock && t.team !== b.home && S.dist(t, b) <= far && (b.home ? D.w - t.x : t.x) <= N.edge &&
      N.ways[b.way].some(function (q, leg) { var p = post(b, leg); return Math.hypot(t.x - p.x, t.y - p.y) <= N.leave; });
  }
  // ------------------------------------------------------------------ Serbu
  function chases(b, t) { return !!t && t.type === 'hero' && t.hp > 0 && t.seen && !t.rock && t.team !== b.home && (b.home ? D.w - t.x : t.x) <= R.edge; }   // out of sight in a bush, or gone home: they lose them
  function nearest(m, b, far) {
    var best = null, d = far;
    m.heroes.forEach(function (h) { var q = S.dist(h, b); if (q < d && chases(b, h)) { d = q; best = h; } });
    return best;
  }
  // which of this side's spirits would rush now, and at whom: [{ b, at, d }], the nearest first
  function pack(m, team) {
    var out = [], load = {};
    m.camps.forEach(function (b) {
      if (b.home !== team || b.hp <= 0 || m.t - b.born < N.up) return;
      m.heroes.forEach(function (h) { var d = S.dist(h, b); if (d <= R.reach && chases(b, h)) out.push({ b: b, at: h, d: d }); });
    });
    out.sort(function (p, q) { return p.d - q.d || p.b.id - q.b.id || p.at.id - q.at.id; });
    return out.filter(function (p) { if (load['b' + p.b.id] || load[p.at.id] >= R.most) return false; load['b' + p.b.id] = 1; load[p.at.id] = (load[p.at.id] || 0) + 1; return true; });
  }
  function rush(m, L) {
    var list = pack(m, L.team), on = [];
    list.forEach(function (p) { p.b.rush = m.t + R.last; p.b.target = p.at.id; p.b.rest = 0; p.b.cd = Math.min(p.b.cd, 0.15); if (on.indexOf(p.at.id) < 0) on.push(p.at.id); });
    S.emit(m, 'rush', { who: L.id, team: L.team, kind: N.kinds[L.team], on: on, n: list.length, x: Math.round(list[0].at.x), y: Math.round(list[0].at.y) });
  }
  function prey(m, b) {
    var t = b.target ? S.find(m, b.target) : null, list, i, best = 1e9;
    if (b.rush > m.t) {
      if (chases(b, t)) return t;
      if ((t = nearest(m, b, R.again))) { b.target = t.id; return t; }
      b.rush = 0; b.target = 0;
    }
    if (fits(b, t, N.see + 45)) return t;
    b.target = 0; t = null;
    if ((m.n + b.id) % 4) return null;
    list = S.near(b.x, b.y, N.see, 1 - b.home);
    for (i = 0; i < list.length; i++) {
      var u = list[i], d = S.dist(u, b);
      if (d >= best || !fits(b, u, N.see) || m.camps.filter(function (o) { return o.home === b.home && o.hp > 0 && o.target === u.id; }).length >= N.crowd) continue;   // never all of them on one
      best = d; t = u;
    }
    if (t) b.target = t.id;
    return t;
  }
  function stepSpirit(m, b, dt) {
    var C = D.camps[b.kind], i, t, d, slow, pace, list;
    b.actT += dt; b.cd -= dt;
    if (b.hp <= 0) { if (m.night && m.t >= b.back) rise(m, b, C); return; }
    if (!m.night) return rest(b);   // the sun
    for (i = b.effects.length - 1; i >= 0; i--) if ((b.effects[i].left -= dt) <= 0) b.effects.splice(i, 1);
    if (S.effect(b, 'stun')) { b.wind = 0; b.act = 'stand'; return; }
    if (m.t - b.born < N.up) return;
    var wild = b.rush > m.t;
    slow = S.effect(b, 'slow'); pace = (wild ? R.speed : C.speed) * (1 - (slow ? slow.amount : 0)) * dt; t = prey(m, b);
    if (b.wind > 0) {
      if ((b.wind -= dt) > 0) return;
      b.wind = 0;
      if (t && S.dist(t, b) <= C.range + 14) S.hurt(m, t, b.power * (wild ? R.harm : 1), b, 'malam');
      return;
    }
    list = S.near(b.x, b.y, 13, 2);   // they do not stand in one another
    for (i = 0; i < list.length; i++) if (list[i] !== b && list[i].home === b.home) { d = S.dist(list[i], b) || 1; M.move(b, ((b.x - list[i].x) / d || (b.id % 2 ? 1 : -1)) * (wild ? 1.8 : 0.5), (b.y - list[i].y) / d * (wild ? 1.8 : 0.5), M.heroR); }
    if (t) {
      d = S.dist(t, b); b.rest = 0;
      if (Math.abs(t.x - b.x) > 2) b.fx = t.x > b.x ? 1 : -1;
      if (d > C.range) {
        var a = b.way * 2.4, off = wild ? Math.min(17, d - C.range) : 0;   // those who rush come from every side, not all to one spot
        if (b.act !== 'attack' || b.actT > 0.4) S.walk(b, t.x + Math.cos(a) * off * (b.home ? -1 : 1), t.y + Math.sin(a) * off, pace);
        return;
      }
      if (b.cd <= 0) { b.cd = 1 / (C.rate * (wild ? R.rate : 1)); b.act = 'attack'; b.actT = 0; b.wind = wild ? R.wind : 0.3; }
      else if (b.act !== 'attack' || b.actT > 0.5) stand(b);
      return;
    }
    if (b.rest > 0) { b.rest -= dt; stand(b); return; }
    if (Math.hypot(b.x - b.hx, b.y - b.hy) < 7) {
      var p = post(b, b.leg = (b.leg + 1) % N.ways[b.way].length);
      b.hx = p.x; b.hy = p.y; b.rest = 1.2 + b.id % 4 * 0.5;
      return;
    }
    S.walk(b, b.hx, b.hy, pace * N.calm);
  }
  function stand(b) { if (b.act !== 'stand') { b.act = 'stand'; b.actT = 0; } }
  function beaten(m, b, by) {   // a little manik, shared by the heroes who were near
    var C = D.camps[b.kind];
    rest(b);
    if (!by || by.type !== 'hero') return;
    var here = m.heroes.filter(function (h) { return h.team === by.team && h.hp > 0 && (h === by || S.dist(h, b) <= D.share); });
    here.forEach(function (h) { S.gain(m, h, C.pay.xp / here.length, C.pay.manik / here.length); });
    S.emit(m, 'last', { who: by.id, x: Math.round(b.x), y: Math.round(b.y), manik: C.pay.manik / here.length * (1 + m.short[by.team]) });
  }
  // the spirit nearest to this hero that would go for them, or null
  function haunts(m, h, far) {
    var best = null, d = far;
    if (!m.night) return null;
    m.camps.forEach(function (b) { if (b.home !== 1 - h.team || b.hp <= 0) return; var q = S.dist(b, h); if (q < d) { d = q; best = b; } });
    return best;
  }
  LC.MobaNight = { wire: function (lent) { S = lent; }, at: at, setup: setup, sky: sky, step: stepSpirit, beaten: beaten, haunts: haunts, pack: pack, rush: rush };
})(window.LC);
