/* Lima Pendekar: the bots. think() returns the same kind of input a player sends, five times a second, and keeps its
 * notes in hero.ai as plain data. It has its own seeded chance, so a match with bots can be repeated exactly. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, M = LC.MobaMap, S = LC.Moba, EVERY = 6;   // steps between thoughts: 0.2 s
  // react: seconds before using a skill. miss: aim error in pixels. low: go home below this health.
  // nerve: how good a fight must look. dodge: chance to step out of a marked area. ult: how freely the ultimate is used
  var LEVELS = {
    easy: { react: 0.45, miss: 26, low: 0.2, nerve: 0.7, dodge: 0.2, wave: 0.25, ult: 0.4 },
    normal: { react: 0.30, miss: 13, low: 0.3, nerve: 0.88, dodge: 0.55, wave: 0.6, ult: 1 },
    hard: { react: 0.18, miss: 5, low: 0.33, nerve: 0.95, dodge: 0.85, wave: 0.8, ult: 1 }
  };

  function chance(ai) {
    var a = ai.rng = ai.rng + 0x6D2B79F5 | 0, t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  function still() { return { x: 0, y: 0, attack: false, target: 0, cast: null, recall: false }; }
  function notes(m, i) {
    return { rng: (m.seed * 31 + (i + 1) * 7919) | 0, home: false, lane: 1, laneT: -99, input: still(), want: -1, wantT: 0, castT: 0,
      zone: 0, dodge: false, x: 0, y: 0, stuck: 0, nudge: 0, nx: 0, ny: 0 };
  }
  function toward(h, x, y, near) {
    if (Math.hypot(x - h.x, y - h.y) < (near || 6)) return { x: 0, y: 0 };
    return M.steer(h.x, h.y, x, y);
  }
  // how far along a lane, from this team's own core
  function progress(team, lane, x, y) { var d = M.along(lane, x, y).d; return team ? M.laneLen[lane] - d : d; }
  function point(team, lane, d) { return M.lanePoint(lane, team ? M.laneLen[lane] - d : d); }

  // ------------------------------------------------------------------ what a whole team is doing, looked at every second
  function survey(m) {
    if (m.survey && m.t - m.survey.t < 1 && m.t >= m.survey.t) return m.survey;
    var old = m.survey, s = m.survey = { t: m.t, front: [[0, 0, 0], [0, 0, 0]], count: [[0, 0, 0], [0, 0, 0]], heroes: [[0, 0, 0], [0, 0, 0]],
      goal: old ? old.goal : [-1, -1], goalT: old ? old.goalT : [-99, -99], group: old ? old.group : [false, false] };
    m.laskar.forEach(function (l) {
      var d = progress(l.team, l.lane, l.x, l.y);
      s.count[l.team][l.lane]++;
      if (d > s.front[l.team][l.lane]) s.front[l.team][l.lane] = d;
    });
    m.heroes.forEach(function (h) {
      if (h.hp <= 0) return;
      for (var lane = 0; lane < 3; lane++) if (M.along(lane, h.x, h.y).off < 90) { s.heroes[h.team][lane]++; break; }
    });
    var outerDown = 0;
    m.towers.forEach(function (t) { if (t.tier === 'outer' && t.hp <= 0) outerDown++; });
    for (var team = 0; team < 2; team++) {
      s.group[team] = m.t >= D.times.group || outerDown >= 2;
      if (!s.group[team] || m.t - s.goalT[team] < 14 && s.goal[team] >= 0) continue;
      var best = -1e9, foe = 1 - team;
      for (var lane = 0; lane < 3; lane++) {
        var len = M.laneLen[lane], push = s.front[team][lane] / len, threat = s.front[foe][lane] / len;
        var score = push * 3 + (S.standing(m, foe, 'outer', lane) ? 0 : 1.2) + (S.standing(m, foe, 'inner', lane) ? 0 : 2.2);
        if (threat > 0.62) score += (threat - 0.62) * 14;           // they are at our door
        if (s.goal[team] === lane) score += 0.9;                    // finish what was started
        if (score > best) { best = score; s.goal[team] = lane; }
      }
      s.goalT[team] = m.t;
    }
    return s;
  }
  // the lane this hero should be in now
  function assign(m, h, ai, view) {
    var team = h.team, foe = 1 - team, lane = D.jobs[h.job].lane;
    if (view.group[team]) {
      var goal = view.goal[team], keeper = goal === 0 ? 'bottom2' : 'top';
      if (h.job !== keeper || m.dusk) return goal;
      return goal === 0 ? 2 : 0;
    }
    if (lane >= 0) return lane;
    if (m.t - ai.laneT < 12) return ai.lane;
    // roaming: go where help is needed, or where the enemy has walked too far
    var best = -1e9, pick = 1;
    for (var k = 0; k < 3; k++) {
      var len = M.laneLen[k], score = (view.heroes[foe][k] - view.heroes[team][k] + (ai.lane === k ? 1 : 0)) * 1.1 +
        Math.max(0, view.front[foe][k] / len - 0.5) * 6 + (k === 1 ? 0.3 : 0) + chance(ai) * 0.9;
      if (score > best) { best = score; pick = k; }
    }
    ai.laneT = m.t;
    return pick;
  }

  // ------------------------------------------------------------------ judging a fight
  function force(m, list, level) {   // everyone's staying power times everyone's bite
    var hp = 0, bite = 0;
    list.forEach(function (u) {
      hp += (u.hp + u.shield) * (1 + S.defence(m, u) / 100);
      bite += S.power(u) * D.heroes[u.kind].rate * (1 + 0.16 * u.cds.filter(function (c, s) { return c <= 0 && S.opened(u, s); }).length);
    });
    return hp * bite;
  }
  function enemyTower(m, h, pad) {   // the enemy tower whose reach this hero is in, or nearly in
    for (var i = 0; i < m.towers.length; i++) {
      var t = m.towers[i];
      if (t.team !== h.team && t.hp > 0 && S.dist(h, t) < D.towers[t.tier].range + pad) return t;
    }
    return null;
  }
  // do not walk into a tower's reach alone
  function careful(m, h, go, brave) {
    if (brave || !(go.x || go.y)) return go;
    var t = enemyTower(m, { team: h.team, x: h.x + go.x * 20, y: h.y + go.y * 20 }, 8);
    if (!t || t.escort && t.target !== h.id) return go;
    var dx = h.x - t.x, dy = h.y - t.y, d = Math.hypot(dx, dy) || 1, into = -(go.x * dx + go.y * dy) / d;
    if (d < D.towers[t.tier].range + 4) return { x: dx / d, y: dy / d };   // already inside: out
    if (into <= 0) return go;
    go = { x: go.x + dx / d * into, y: go.y + dy / d * into };
    // wait at the edge, also when a wall is in the way round
    return Math.hypot(go.x, go.y) < 0.4 || M.blocked(h.x + go.x * 5, h.y + go.y * 5, 8) ? { x: 0, y: 0 } : go;
  }

  // ------------------------------------------------------------------ skills
  // Which skill to use now: { slot, ax, ay } or null. mode: fight, flee or wave
  function choose(m, h, ai, L, mode, foes, target) {
    for (var slot = 2; slot >= 0; slot--) {
      if (!S.opened(h, slot) || h.cds[slot] > 0) continue;
      var sk = S.skill(h, slot), hp = h.hp / h.max, hit;
      if (sk.shape === 'self') {
        if (mode !== 'wave' && foes.some(function (f) { return S.dist(f, h) < 110; }) && hp < 0.9) return { slot: slot, ax: 0, ay: 0 };
        continue;
      }
      if (sk.shape === 'hop') {
        var close = foes.find(function (f) { return S.dist(f, h) < (mode === 'flee' ? 95 : 44); });
        if (close && mode !== 'wave') return { slot: slot, ax: (close.x - h.x) / 100, ay: (close.y - h.y) / 100 };
        continue;
      }
      if (mode === 'flee' && slot === 2 && hp > 0.15) continue;
      var a = S.aim(m, h, slot, { x: (chance(ai) - 0.5) * 2 * L.miss, y: (chance(ai) - 0.5) * 2 * L.miss });
      if (mode === 'wave') {
        if (slot === 2 || a.hero || !a.any || h.level < 2) continue;
        var u = S.find(m, a.on);
        if (u && S.near(u.x, u.y, sk.r || 32, 1 - h.team).length >= 3 && chance(ai) < L.wave * 0.35) return { slot: slot, ax: a.ax, ay: a.ay };
        continue;
      }
      if (sk.shape === 'slam') {
        hit = foes.filter(function (f) { return S.dist(f, h) < sk.r * 0.85; });
        if (hit.length >= 2 || hit.length && hit[0].hp / hit[0].max < 0.65) return { slot: slot, ax: 0, ay: 0 };
        continue;
      }
      if (!a.hero) continue;
      if (slot === 2) {
        var on = S.find(m, a.on), around = foes.filter(function (f) { return S.dist(f, on) < sk.r; }).length;
        if (around < 2 && on.hp > S.damage(h, sk) * 1.5 && !(hp < 0.45) || chance(ai) > L.ult) continue;
      }
      return { slot: slot, ax: a.ax, ay: a.ay };
    }
    return null;
  }

  // ------------------------------------------------------------------ one thought
  function decide(m, h, ai, L) {
    var out = still(), hp = h.hp / h.max, foe = 1 - h.team, view = survey(m);
    var foes = m.heroes.filter(function (u) { return u.team === foe && u.hp > 0 && S.dist(u, h) < 185; });
    var friends = m.heroes.filter(function (u) { return u.team === h.team && u.hp > 0 && u !== h && S.dist(u, h) < 170; });
    var base = M.mirror(M.spots.fountain, h.team), atBase = Math.hypot(h.x - base.x, h.y - base.y) < 58;
    var tower = enemyTower(m, h, 4), chased = foes.some(function (f) { return S.dist(f, h) < 130; });
    var ratio = foes.length ? force(m, friends.concat(h)) / Math.max(1, force(m, foes)) : 9;
    var safe = m.towers.some(function (t) { return t.team === h.team && t.hp > 0 && S.dist(t, h) < 105; });
    if (safe) ratio *= 1.35;
    if (tower && !tower.escort) ratio *= 0.55;

    // a marked area is about to land here
    var zone = m.zones.find(function (z) { return z.team === foe && !z.trap && Math.hypot(z.x - h.x, z.y - h.y) < z.r + 7; });
    if (zone && zone.id !== ai.zone) { ai.zone = zone.id; ai.dodge = chance(ai) < L.dodge; }

    // go home, and stay until healed
    if (hp < L.low || hp < 0.42 && !foes.length && m.t - h.fightT > 2) ai.home = true;
    if (ai.home && hp > 0.93) ai.home = false;
    if (ai.home) {
      if (atBase) return out;
      var quiet = !chased && !tower && !S.near(h.x, h.y, 105, foe).length;
      if (h.recall > 0 && !tower && !foes.some(function (f) { return S.dist(f, h) < 115; })) return out;   // do not give up at the first shadow
      if (quiet && Math.hypot(h.x - base.x, h.y - base.y) > 260) { out.recall = true; return out; }
      var flee = toward(h, base.x, base.y);
      out.x = flee.x; out.y = flee.y;
      if (chased) out.cast = choose(m, h, ai, L, 'flee', foes, null);
      return out;
    }
    if (zone && ai.dodge) {
      var zx = h.x - zone.x, zy = h.y - zone.y, zd = Math.hypot(zx, zy);
      if (zd < 1) { zx = h.team ? 1 : -1; zy = 0; zd = 1; }
      out.x = zx / zd; out.y = zy / zd;
      return out;
    }
    // a tower is shooting at me: leave, unless the fight is nearly won
    if (tower && tower.target === h.id && !(foes.length && foes[0].hp < S.power(h) * 2 && hp > 0.5)) {
      var ox = h.x - tower.x, oy = h.y - tower.y, od = Math.hypot(ox, oy) || 1, away = toward(h, h.x + ox / od * 60, h.y + oy / od * 60);
      out.x = away.x; out.y = away.y;
      return out;
    }

    var range = D.heroes[h.kind].range, ranged = range > 50, lane = assign(m, h, ai, view), go = { x: 0, y: 0 }, brave = false;
    ai.lane = lane;
    // someone to fight?
    if (foes.length) {
      var target = null, best = -1e9;
      foes.forEach(function (f) {
        var score = -(f.hp + f.shield) / S.power(h) * 6 - S.dist(f, h) + (h.lock === f.id ? 25 : 0) - (enemyTower(m, { team: h.team, x: f.x, y: f.y }, 0) && !safe ? 45 : 0);
        if (score > best) { best = score; target = f; }
      });
      var d = S.dist(target, h), weak = target.hp < S.power(h) * 3.2 && hp > 0.4, cover = enemyTower(m, { team: h.team, x: target.x, y: target.y }, 6);
      var reachable = !cover || cover.escort && cover.target !== h.id || weak && L.nerve > 0.8 && target.hp < S.power(h) * 1.6;
      // early on, only commit to a fight that looks clearly good; later, groups fight more freely
      var nerve = L.nerve * (view.group[h.team] ? 1 : target.hp / target.max < 0.5 ? 0.95 : 1.3), crowd = S.near(target.x, target.y, 70, foe).length;
      if (!view.group[h.team] && crowd > 3) nerve *= 1.15;
      if ((ratio >= nerve || weak) && reachable) {
        out.target = target.id; out.attack = true;
        out.cast = choose(m, h, ai, L, 'fight', foes, target);
        if (ranged) {
          if (d > range * 0.94) go = toward(h, target.x, target.y);
          else if (d < range * 0.55) { go = toward(h, h.x * 2 - target.x, h.y * 2 - target.y); }
        } else if (d > range - 3) go = toward(h, target.x, target.y, range - 4);
        brave = weak && !!cover;
        go = careful(m, h, go, brave);
        out.x = go.x; out.y = go.y;
        return out;
      }
      if (ratio < L.nerve && d < 150) {   // not now: fall back toward cover, still throwing what reaches
        var backTo = shelter(m, h, lane), fall = toward(h, backTo.x, backTo.y);
        out.x = fall.x; out.y = fall.y;
        if (d < range && ratio > 0.55) { out.attack = true; out.target = target.id; }
        if (d < 120) out.cast = choose(m, h, ai, L, ratio < 0.55 ? 'flee' : 'fight', foes, target);
        return out;
      }
    }

    // the lane: stand behind the front laskar, hit what is there, take the tower
    var front = view.front[h.team][lane], theirs = M.laneLen[lane] - view.front[foe][lane], me = progress(h.team, lane, h.x, h.y);
    var hold = progressOf(m, h.team, lane), want;
    if (view.count[h.team][lane] && front > hold - 80) want = front - (ranged ? 46 : 6);
    else want = Math.min(hold + 30, theirs - (ranged ? 80 : 40));
    if (view.count[foe][lane] && theirs < want + 20) want = Math.max(60, theirs - (ranged ? range * 0.9 : 12));
    if (view.group[h.team] && lane === view.goal[h.team] && friends.length < 2 && want > M.laneLen[lane] * 0.52) want = Math.max(hold + 20, M.laneLen[lane] * 0.46);
    var spot = point(h.team, lane, want), side = (h.seat - 2) * 11, off = Math.abs(me - want);
    var here = S.pickTarget(m, h, 0), close = here || S.pickTarget(m, h, ranged ? 12 : 60);
    go = toward(h, spot.x, spot.y + side, 14);
    if (close && off < 130) {
      out.attack = true;
      // take the laskar this blow would finish before anything else: that is where the money is
      if (!view.group[h.team] || !foes.length) {
        var hit = S.power(h) * 0.98, last = null;
        S.near(h.x, h.y, range, foe).forEach(function (u) { if (u.type === 'laskar' && u.hp <= hit && (!last || u.hp > last.hp)) last = u; });
        if (last) out.target = last.id;
      }
      if (foes.length && hp > 0.5 && close.type !== 'tower') out.cast = choose(m, h, ai, L, 'fight', foes.filter(function (f) { return S.dist(f, h) < 125; }), null);
      if (here) go = ranged && close.type === 'laskar' && S.dist(close, h) < 52 ? toward(h, h.x * 2 - close.x, h.y * 2 - close.y) : { x: 0, y: 0 };
      else go = toward(h, close.x, close.y, 8);
      if (close.type === 'laskar' && !out.cast) out.cast = choose(m, h, ai, L, 'wave', foes, close);
    }
    go = careful(m, h, go, false);
    out.x = go.x; out.y = go.y;
    return out;
  }
  // how far out this team's furthest standing tower is on a lane (or its core)
  function progressOf(m, team, lane) {
    var t = S.standing(m, team, 'outer', lane) || S.standing(m, team, 'inner', lane);
    return t ? progress(team, lane, t.x, t.y) : 60;
  }
  function shelter(m, h, lane) {
    var best = null, d = 1e9;
    m.towers.forEach(function (t) {
      if (t.team !== h.team || t.hp <= 0) return;
      var q = S.dist(t, h) + (h.team ? h.x - t.x : t.x - h.x > 0 ? 60 : 0) * 0.2;
      if (q < d) { d = q; best = t; }
    });
    var side = h.team ? 34 : -34;
    return best ? { x: best.x + side, y: best.y + (best.y < 480 ? 24 : -24) } : M.mirror(M.spots.fountain, h.team);
  }

  function think(m, i, level) {
    var h = m.heroes[i], ai = h.ai || (h.ai = notes(m, i)), L = LEVELS[level] || LEVELS.normal, last = ai.input;
    if (h.hp <= 0) { ai.home = false; ai.want = -1; ai.stuck = 0; return ai.input = still(); }
    if ((m.n + i * 3) % EVERY) { last.cast = null; last.recall = false; return last; }
    var out = decide(m, h, ai, L), want = out.cast;
    // people need a moment to react
    if (want) {
      if (ai.want !== want.slot) { ai.want = want.slot; ai.wantT = m.t; }
      if (m.t - ai.wantT < L.react || m.t < ai.castT) out.cast = null;
      else { ai.want = -1; ai.castT = m.t + 0.45; }
    } else ai.want = -1;
    // walking but not getting anywhere: try another way round
    var moving = out.x || out.y;
    if (moving && !h.wind && !h.root && !S.effect(h, 'stun') && Math.hypot(h.x - ai.x, h.y - ai.y) < 2.5) ai.stuck++; else ai.stuck = 0;
    ai.x = h.x; ai.y = h.y;
    if (ai.stuck >= 4) {
      var a = chance(ai) * Math.PI * 2;
      ai.nudge = m.t + 0.5; ai.nx = Math.cos(a); ai.ny = Math.sin(a); ai.stuck = 0;
    }
    if (m.t < ai.nudge) { out.x = ai.nx; out.y = ai.ny; }
    return ai.input = out;
  }
  // Ten heroes: the player with the hero and job they chose, and nine bots. Nobody appears more than twice in a team
  // while there are only three heroes. The same seed always gives the same teams.
  var NAMES = ['Awan', 'Melur', 'Jati', 'Suri', 'Damar', 'Kenanga', 'Rimau', 'Seroja', 'Tuah'];
  function lineup(kind, job, seed) {
    var pick = { rng: seed | 0 }, ready = D.order.filter(function (k) { return D.heroes[k].hp; }), names = NAMES.slice(), list = [];
    function random() { return S.random(pick); }
    [0, 1].forEach(function (team) {
      var pool = ready.length < 5 ? ready.concat(ready) : ready.slice();
      if (!team) pool.splice(pool.indexOf(kind), 1);
      D.jobOrder.forEach(function (j) {
        if (!team && j === job) { list.unshift({ kind: kind, team: 0, job: job, name: 'You' }); return; }
        var like = pool.filter(function (k) { return D.heroes[k].job === j; }), from = like.length && random() < 0.7 ? like : pool;
        var k = from[Math.floor(random() * from.length)];
        pool.splice(pool.indexOf(k), 1);
        list.push({ kind: k, team: team, job: j, bot: true, name: names.splice(Math.floor(random() * names.length), 1)[0] });
      });
    });
    return list;
  }
  LC.MobaBots = { think: think, lineup: lineup, levels: Object.keys(LEVELS),
    // fills in for every bot: inputs[i] stays as it is for the people
    fill: function (m, inputs, level) {
      for (var i = 0; i < m.heroes.length; i++) if (m.heroes[i].bot) inputs[i] = think(m, i, level);
      return inputs;
    } };
})(window.LC);
