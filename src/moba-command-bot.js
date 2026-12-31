/* Lima Pendekar: the bots that command. think() returns one order or null, the same kind of order a person gives, and goes
 * through the same checks. It knows only what its team can see. Its own seeded chance keeps a match repeatable. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, M = LC.MobaMap, S = LC.Moba, C = LC.MobaCommand, Q = D.command;
  // every: seconds between looks. wild: chance to buy anything at all instead of the best. strike: how many must stand together.
  // mend: repair below this share of health. save: how much bekal it may still lack for what it wants and wait for it.
  // feed: how much good thrown food must do before it is worth it. rush: how much of a fight the spirits must find
  // call: everyone home over the rainbow bridge when attackers are at the door and the Tiang Seri with its armour has less than this share left
  var LEVELS = {
    easy: { every: 28, wild: 0.6, strike: 8, mend: 0.25, save: 0, send: 0.1, call: 0.6, feed: 2.8, rush: 3.2 },
    normal: { every: 1, wild: 0.12, strike: 4.5, mend: 0.6, save: 130, send: 0.5, call: 0.85, feed: 2.1, rush: 2.3 },
    hard: { every: 0.5, wild: 0, strike: 4, mend: 0.7, save: 170, send: 0.7, call: 0.95, feed: 1.8, rush: 1.9 }
  };
  var FINISH = 2.2;   // so much more worth is a hero whom a strike would knock out at once
  function chance(ai) {
    var a = ai.rng = ai.rng + 0x6D2B79F5 | 0, t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  function pick(ai, list) { return list[Math.floor(chance(ai) * list.length)]; }
  function value(u) { return u.type === 'hero' ? 2.2 : u.kind === 'giant' ? 5 : u.kind === 'tank' ? 1.8 : 1; }

  // how hard each lane is pressed: what comes, how far it has come, and who is there to meet it
  function look(m, L, ai) {
    var team = L.team, foe = 1 - team, heat = [0, 0, 0], push = [0, 0, 0], men = [0, 0, 0], tough = [0, 0, 0], sore = [0, 0, 0];
    m.laskar.concat(m.heroes).forEach(function (u) {
      if (u.hp <= 0 || u.type === 'hero' && !u.seen) return;
      for (var k = 0, best = null; k < 3; k++) { var a = M.along(k, u.x, u.y); if (!best || a.off < best.off) best = { lane: k, off: a.off, d: a.d }; }
      if (best.off > 95) return;
      var len = M.laneLen[best.lane], far = (u.team ? len - best.d : best.d) / len;   // how far it has walked from its own core
      if (u.team === foe) { heat[best.lane] += value(u) * Math.max(0, far - 0.3) * 2; if (u.type === 'laskar') { men[best.lane]++; if (u.kind === 'tank' || u.kind === 'giant') tough[best.lane]++; } }
      else { push[best.lane] += value(u) * Math.max(0, far - 0.4) * 2; if (u.type === 'hero') sore[best.lane] += 1 - u.hp / u.max; }
    });
    ai.heat = ai.heat.map(function (h, k) { return h * 0.9 + heat[k] * 0.1; });   // what lasts counts more than one moment
    ai.sore = ai.sore.map(function (h, k) { return h * 0.95 + sore[k] * 0.05; });   // who fights there and is not well
    return { heat: heat, push: push, men: men, tough: tough };
  }
  // where a strike catches most of them, away from what cannot be hurt
  function target(m, L, need) {
    var foes = m.laskar.concat(m.heroes).filter(function (u) { return u.team !== L.team && u.hp > 0 && u.seen !== false && !u.rock; }), best = null, most = need;
    foes.forEach(function (u) {
      var row = C.row(u.x, u.y), n = 0;
      foes.forEach(function (o) {
        var walks = o.type === 'hero' ? Math.hypot(o.vx, o.vy) > 30 : o.act === 'walk', on = row.some(function (q) { return Math.hypot(q.x - o.x, q.y - o.y) < Q.strike.r; });
        if (on) n += (value(o) + (o.type === 'hero' && o.hp <= o.max * Q.strike.finish ? FINISH : 0)) * (walks ? 0.35 : 1) * (o.hp < o.max * 0.5 ? 1.15 : 1);   // those who fight stay where they are
      });
      if ((u.x < D.w / 2) === !L.team) n *= 1.2;   // at home first
      if (n > most) { most = n; best = u; }
    });
    return best && { do: 'strike', x: best.x, y: best.y };
  }
  // food for the friends who are hurt: near enough for them to reach it, a little on the way home, and not at the feet of their enemies
  function meal(m, L, need) {   // a person who is hurt and alone gets some too; for bots it takes two of them
    if (C.refuse(m, L, { do: 'feed', x: 0, y: 0 })) return null;
    var team = L.team, base = M.mirror(M.spots.fountain, team), best = null, most = need;
    var sore = m.heroes.filter(function (h) { return h.team === team && h.hp > 0 && h.hp < h.max * 0.7 && h.recall <= 0 && !C.healing(m, h) && S.dist(h, base) > 240; });
    sore.forEach(function (h) {
      var foes = m.heroes.filter(function (u) { return u.team !== team && u.hp > 0 && u.seen && S.dist(u, h) < 130; }).length, friends = m.heroes.filter(function (u) { return u.team === team && u.hp > 0 && S.dist(u, h) < 130; }).length;
      var good = sore.reduce(function (n, o) { return S.dist(o, h) < 110 ? n + Math.min(1.2, (1 - o.hp / o.max) * 1.7) * (o.bot ? 1 : 1.8) : n; }, 0) * (foes > friends ? 0.4 : 1);
      if (good > most) { most = good; best = h; }
    });
    if (!best) return null;
    var d = S.dist(best, base) || 1, back = 34;
    return { do: 'feed', x: best.x + (base.x - best.x) / d * back, y: best.y + (base.y - best.y) / d * back };
  }
  // the spirits, when they find someone who is hurt or already in a fight
  function hunt(m, L, need) {
    if (C.refuse(m, L, { do: 'rush' })) return null;
    var good = LC.MobaNight.pack(m, L.team).reduce(function (n, p) {
      var h = p.at, fight = m.heroes.some(function (u) { return u.team === L.team && u.hp > 0 && S.dist(u, h) < 150; });
      return n + (p.d < 240 ? 0.5 : 0.3) * (1 + (1 - h.hp / h.max) * 1.4) * (fight ? 1.5 : 1);
    }, 0);
    return good >= need ? { do: 'rush' } : null;
  }
  // everything that could be bought now or soon, with how much good it would do
  function wishes(m, L, ai, now) {
    var out = [], team = L.team, i, lane, springs = m.posts.filter(function (p) { return p.team === team && p.hp > 0 && p.kind === 'pancur'; }).length;
    for (lane = 0; lane < 3; lane++) {
      var outer = S.standing(m, team, 'outer', lane), inner = S.standing(m, team, 'inner', lane), row = [0, 1, 2].map(function (k) { return C.post(m, team, lane * 3 + k); });
      var here = row.filter(function (p) { return p.hp > 0; }), has = function (k) { return here.some(function (p) { return p.kind === k; }); }, guns = here.filter(function (p) { return p.kind !== 'pancur'; }), sum = guns.reduce(function (n, p) { return n + p.level; }, 0);
      var want = (0.6 + ai.heat[lane] * 0.5 + now.heat[lane] * 0.12) / (1 + sum * 0.28);   // a lane that has much needs less
      // the front place is the first to be broken: only when the outer tower stands and nothing else is free
      var free = (outer ? [1, 0, 2] : inner ? [0, 1] : [0]).filter(function (k) { return row[k].hp <= 0 && m.t >= row[k].free; }), tank = now.tough[lane] > 0 || m.waves % 2 === 1;
      if (free.length) {
        var where = row[free[0]].place, first = !guns.length;
        out.push({ do: 'build', place: where, kind: 'damak', lane: lane, good: want * (has('damak') ? 0.6 : first && tank ? 1.35 : 1.1) });
        out.push({ do: 'build', place: where, kind: 'lela', lane: lane, good: want * (has('lela') ? 0.65 : first && !tank ? 1.4 : 1.25) });
        if (!first && !has('jaring')) out.push({ do: 'build', place: where, kind: 'jaring', lane: lane, good: want * (has('lela') ? 1.4 : 1.05) });
        // a spring where our heroes come back hurt, beside a gun, and never more than three
        if (guns.length && !has('pancur') && springs < 3 && free[0] < 2) out.push({ do: 'build', place: where, kind: 'pancur', lane: lane, good: want * (0.95 + ai.sore[lane] * 1.1) });
        if (!first && !has('kentung')) {   // only where it reaches two others
          var at = C.place(team, where), near = here.concat(m.towers.filter(function (t) { return t.team === team && t.hp > 0; })).filter(function (e) { return Math.hypot(e.x - at.x, e.y - at.y) <= Q.kinds.kentung.range; }).length;
          if (near) out.push({ do: 'build', place: where, kind: 'kentung', lane: lane, good: want * (0.75 + near * 0.3) });
        }
      }
      here.forEach(function (p) { if (p.level < 3 && p.hp > p.max * 0.5) out.push({ do: 'raise', place: p.place, level: p.level + 1, lane: lane, good: want * (p.kind === 'kentung' ? 0.8 : p.kind === 'jaring' ? 0.85 : p.kind === 'pancur' ? guns.length ? 0.55 + ai.sore[lane] * 0.8 : 0 : 1.05) * (p.level === 2 ? 0.85 : 1) }); });
      var old = outer || inner;
      if (old && old.betterN < 2 && guns.length) out.push({ do: 'better', id: old.id, kind: old.better || (ai.taste + lane) % 3 && 'garang' || 'kukuh', level: old.betterN + 1, lane: lane, good: want * 0.95 });
      // help where our heroes are winning, or where a tower is nearly down
      var foeTower = S.standing(m, 1 - team, 'outer', lane) || S.standing(m, 1 - team, 'inner', lane) || S.standing(m, 1 - team, 'core', -1);
      if (!L.send[lane] && foeTower && !S.guarded(m, foeTower) && now.push[lane] > 1.5 && now.push[lane] > now.heat[lane]) {
        var ripe = (foeTower.hp < foeTower.max * 0.6 ? 0.5 : 0) + now.push[lane] * 0.12 + (m.t > D.times.group ? 0.3 : 0);
        out.push({ do: 'send', lane: lane, kind: m.t > 300 && chance(ai) < 0.6 ? 'tank' : 'spear', good: ripe * ai.L.send * 2.6 });
      }
    }
    var core = m.towers.find(function (t) { return t.team === team && t.tier === 'core'; });
    if (core && !S.guarded(m, core) && core.betterN < 2) out.push({ do: 'better', id: core.id, kind: core.better || 'kukuh', level: core.betterN + 1, lane: 1, good: 1.6 });
    return out;
  }
  // Once a match, so only when it counts: attackers come to the door of the Tiang Seri, those at home cannot hold them, and two or more are too far away
  // to walk. A person who is away counts for two: bots walk home by themselves when they hear the alarm, and a person may not have seen it (v3.86)
  function rescue(m, L, T, sos) {
    var c = C.heart(m, L.team), far = 0, home = 0, men = 0;
    if (L.called || !sos.on || S.life(c) > (c.max + c.armourMax) * T.call) return null;
    m.heroes.forEach(function (h) {
      if (h.hp <= 0) return;
      var d = S.dist(h, c);
      if (h.team !== L.team) { if (h.seen && d < 270) men++; } else if (d < 270) home++; else if (d > S.speed(m, h) * 4) far += h.bot ? 1 : 2;
    });
    if (m.laskar.some(function (l) { return l.team !== L.team && l.kind === 'giant' && l.hp > 0 && S.dist(l, c) < 270; })) men += 2;
    return far > 1 && men && home <= men && !C.refuse(m, L, { do: 'call' }) ? { do: 'call' } : null;
  }
  function think(m, team, level) {
    var L = m.leaders[team], ai = L.ai || (L.ai = { rng: (m.seed * 17 + (team + 1) * 104729) | 0, next: 0, heat: [0, 0, 0], sore: [0, 0, 0], goal: null, goalT: 0, taste: (m.seed + team) % 3 }), T = ai.L = LEVELS[level] || LEVELS.normal;
    var sos = LC.MobaBots.alarm(m, team);   // the Tiang Seri is in danger. Looked at here too: with five people as heroes nobody else does
    if ((m.n + team * 7) % 15 === 0) { var call0 = rescue(m, L, T, sos); if (call0) return call0; }   // this cannot wait for its next look
    if (m.t < ai.next) return null;
    ai.next = m.t + T.every * (0.8 + chance(ai) * 0.4);
    var now = look(m, L, ai), ok = function (o) { return !!o && !C.refuse(m, L, o); };
    // a tower that is hurt and has a moment's peace. When a friend pings a place, that comes first
    var call = m.pings.filter(function (p) { return p.team === team && p.by !== L.id && p.kind !== 'giant' && m.t - p.t < 8; })[0];
    var hurt = m.towers.concat(m.posts).filter(function (e) { return e.team === team && e.hp > 0 && e.hp < e.max * T.mend && m.t - e.hurtT > 2.5 && !(e.type === 'tower' && S.guarded(m, e)) && (e.type === 'tower' || e.level > 1); })
      .sort(function (a, b) { return (a.type === 'tower' ? 0 : 1) - (b.type === 'tower' ? 0 : 1) || a.hp / a.max - b.hp / b.max || a.id - b.id; })[0], fix = hurt && { do: 'repair', id: hurt.id };
    var mast = C.heart(m, team), bare = !S.guarded(m, mast), crew = { do: 'crew' };   // the armour of the Tiang Seri comes before everything else that costs bekal
    if (ok(crew)) return crew;
    if (ok(fix) && !(bare && C.refuse(m, L, crew) === 'bekal')) return fix;
    if (L.strikeCd <= 0) { var hit = target(m, L, sos.on && sos.big ? T.strike * 0.55 : T.strike); if (hit) return hit; }   // in danger it is worth it for fewer of them
    if (!bare || C.refuse(m, L, crew) !== 'bekal') { var gift = meal(m, L, T.feed) || hunt(m, L, T.rush); if (gift) return gift; }
    // what to buy. It keeps to its choice for a while, so that it can save for it
    if (ai.goal && (m.t - ai.goalT > 45 || !ok(ai.goal) && C.refuse(m, L, ai.goal) !== 'bekal')) ai.goal = null;
    if (!ai.goal) {
      var list = wishes(m, L, ai, now).filter(function (o) { var why = C.refuse(m, L, o); return !why || why === 'bekal' && C.cost(m, L, o) <= L.bekal + T.save; });
      if (!list.length) return null;
      if (call) { var k = [0, 1, 2].map(function (n) { return M.along(n, call.x, call.y).off; }), near = k.indexOf(Math.min.apply(null, k)); list.forEach(function (o) { if (o.lane === near) o.good += 0.8; }); }
      list.forEach(function (o) { o.good += chance(ai) * 0.15; });
      ai.goal = chance(ai) < T.wild ? pick(ai, list) : list.reduce(function (a, b) { return b.good > a.good ? b : a; });
      ai.goalT = m.t;
    }
    if (!ok(ai.goal) || level !== 'easy' && bare && m.dusk && m.t < D.times.last && L.bekal - C.cost(m, L, ai.goal) < C.cost(m, L, crew)) return null;   // it can be hit now: keep enough for the orang kampung
    var out = ai.goal; ai.goal = null;
    return out;
  }
  LC.MobaCommand.think = think;
  // fills in for the Commanders that are bots: orders stays as it is for the people
  LC.MobaCommand.fill = function (m, orders, level) {
    for (var t = 0; t < m.leaders.length; t++) if (m.leaders[t].bot) orders[t] = think(m, t, Array.isArray(level) ? level[t] : level);
    return orders;
  };
})(window.LC);
