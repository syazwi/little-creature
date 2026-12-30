/* Lima Pendekar: day and night. The time of the match says which it is, so every screen agrees without being told. At night
 * each side has its own spirits about: the sea princesses of Ulek Mayang on the River's side, zombies in the Rimba. They walk
 * their rounds, go for enemy heroes who come into their half, and never touch the team that lives there, a tower or a laskar.
 * At sunrise they are gone. Both kinds have the same numbers. Rules only, like moba-sim.js: the same seed gives the same
 * match. Numbers: D.night, and mayang and hutan in D.camps. The look is in scenes/MobaNight.js */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, M = LC.MobaMap, N = D.night, S = null;   // S: what moba-sim.js lends (see wire)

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
          act: 'stand', actT: 0, asleep: false, back: N.first + i * N.gap, warned: false, target: 0, cd: 0, wind: 0, homeward: false, hurtT: -99, effects: [], turn: 0, off: false, jump: null, way: i, leg: 0, rest: 0, born: -99 });
      });
    });
  }
  function sky(m) {   // what the sky does now, and ten seconds of warning
    var q = at(m.t);
    if (q.on !== m.night) { m.night = q.on; m.eve = false; S.emit(m, 'sky', { is: q.on ? 'night' : 'day' }); }
    else if (!q.on && !m.eve && q.left <= N.warn && m.t + q.left < D.times.end - 1) { m.eve = true; S.emit(m, 'sky', { is: 'soon' }); }
  }

  // ------------------------------------------------------------------ one spirit, one step
  function rise(m, b, C) {
    var late = m.t / 60, p = post(b, b.leg = 0);
    b.max = b.hp = Math.round(C.hp + C.more * late); b.power = C.power + C.fiercer * late;
    b.x = b.hx = p.x; b.y = b.hy = p.y; b.act = 'stand'; b.actT = 0; b.cd = 0.4; b.target = 0; b.wind = 0; b.rest = 1; b.hurtT = -99; b.effects = []; b.born = m.t;
    while (b.back <= m.t) b.back += N.every;   // once a night
    S.emit(m, 'rise', { kind: b.kind, x: b.x, y: b.y });
  }
  function rest(b) { b.act = 'ko'; b.actT = 0; b.hp = 0; b.target = 0; b.wind = 0; b.effects = []; }
  // an enemy hero in its own half, whom it can see, and not too far from its round
  function fits(b, t, far) {
    return !!t && t.type === 'hero' && t.hp > 0 && t.seen && !t.rock && t.team !== b.home && S.dist(t, b) <= far && (b.home ? D.w - t.x : t.x) <= N.edge &&
      N.ways[b.way].some(function (q, leg) { var p = post(b, leg); return Math.hypot(t.x - p.x, t.y - p.y) <= N.leave; });
  }
  function prey(m, b) {
    var t = b.target ? S.find(m, b.target) : null, list, i, best = 1e9;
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
    slow = S.effect(b, 'slow'); pace = C.speed * (1 - (slow ? slow.amount : 0)) * dt; t = prey(m, b);
    if (b.wind > 0) {
      if ((b.wind -= dt) > 0) return;
      b.wind = 0;
      if (t && S.dist(t, b) <= C.range + 14) S.hurt(m, t, b.power, b, 'malam');
      return;
    }
    list = S.near(b.x, b.y, 13, 2);   // they do not stand in one another
    for (i = 0; i < list.length; i++) if (list[i] !== b && list[i].home === b.home) { d = S.dist(list[i], b) || 1; M.move(b, ((b.x - list[i].x) / d || (b.id % 2 ? 1 : -1)) * 0.5, (b.y - list[i].y) / d * 0.5, M.heroR); }
    if (t) {
      d = S.dist(t, b); b.rest = 0;
      if (Math.abs(t.x - b.x) > 2) b.fx = t.x > b.x ? 1 : -1;
      if (d > C.range) { if (b.act !== 'attack' || b.actT > 0.4) S.walk(b, t.x, t.y, pace); return; }
      if (b.cd <= 0) { b.cd = 1 / C.rate; b.act = 'attack'; b.actT = 0; b.wind = 0.3; }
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
  LC.MobaNight = { wire: function (lent) { S = lent; }, at: at, setup: setup, sky: sky, step: stepSpirit, beaten: beaten, haunts: haunts };
})(window.LC);
