/* Lima Pendekar: the bots. think() returns the same kind of input a player sends, five times a second, and keeps its
 * notes in hero.ai as plain data. It has its own seeded chance, so a match with bots can be repeated exactly. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, M = LC.MobaMap, S = LC.Moba, EVERY = 6;   // steps between thoughts: 0.2 s
  // react: seconds before using a skill. miss: aim error in pixels. low: go home below this health.
  // nerve: how good a fight must look. dodge: chance to step out of a marked area. ult: how freely the ultimate is used.
  // rise: how often they win the small game of Bangkit. tap: how many times a second they tap to attack. last: chance to pick out the laskar a blow would finish. spell: how freely the battle spell is used
  // turn: how often in a second of need Sekawan's friends change places
  // hear: seconds before running to a tower that is being hit, half of that for a friend, and a third for the Tiang Seri.
  // ear: from how far away they come to a friend in trouble
  var LEVELS = {
    easy: { react: 0.45, miss: 36, low: 0.13, nerve: 0.6, dodge: 0.06, wave: 0.15, ult: 0.2, last: 0.2, spell: 0.06, hear: 2.5, ear: 260, tap: 0, rise: 0.35, turn: 0.12 },
    normal: { react: 0.30, miss: 13, low: 0.3, nerve: 0.88, dodge: 0.55, wave: 0.6, ult: 1, last: 1, spell: 0.4, hear: 1.2, ear: 420, tap: 3, rise: 0.55, turn: 0.5 },
    hard: { react: 0.18, miss: 5, low: 0.33, nerve: 0.95, dodge: 0.85, wave: 0.8, ult: 1, last: 1, spell: 0.7, hear: 0.6, ear: 460, tap: 5, rise: 0.75, turn: 0.9 }
  };

  function chance(ai) {
    var a = ai.rng = ai.rng + 0x6D2B79F5 | 0, t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  function still() { return { x: 0, y: 0, attack: false, target: 0, cast: null, recall: false, spell: false, buy: '' }; }
  function notes(m, i) {
    return { rng: (m.seed * 31 + (i + 1) * 7919) | 0, home: false, lane: 1, laneT: -99, input: still(), want: -1, wantT: 0, castT: 0,
      zone: 0, dodge: false, x: 0, y: 0, stuck: 0, nudge: 0, nx: 0, ny: 0, finger: 0 };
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
      goal: old ? old.goal : [-1, -1], goalT: old ? old.goalT : [-99, -99], group: old ? old.group : [false, false], prey: old ? old.prey : ['', ''], preyT: old ? old.preyT : [0, 0], rest: old ? old.rest : [0, 0], ghostT: old ? old.ghostT : [-99, -99], free: [false, false], end: [false, false], push: [-1, -1] };
    m.laskar.forEach(function (l) {
      var d = progress(l.team, l.lane, l.x, l.y);
      s.count[l.team][l.lane]++;
      if (d > s.front[l.team][l.lane]) s.front[l.team][l.lane] = d;
    });
    m.heroes.forEach(function (h) {
      if (h.hp <= 0 || !h.seen) return;
      for (var lane = 0; lane < 3; lane++) if (M.along(lane, h.x, h.y).off < 90) { s.heroes[h.team][lane]++; break; }
    });
    hunt(m, s);
    var outerDown = 0;
    m.towers.forEach(function (t) { if (t.tier === 'outer' && t.hp <= 0) outerDown++; });
    for (var team = 0; team < 2; team++) {
      var giant = m.laskar.find(function (l) { return l.kind === 'giant' && l.team === team; });
      s.group[team] = m.t >= D.times.group || outerDown >= 2 || !!giant;
      if (giant) { s.goal[team] = giant.lane; s.goalT[team] = m.t; continue; }   // everyone walks with our giant
      if (s.push[team] >= 0) { s.goal[team] = s.push[team]; s.goalT[team] = m.t; continue; }
      if (!s.group[team] || m.t - s.goalT[team] < 14 && s.goal[team] >= 0) continue;
      var best = -1e9, foe = 1 - team;
      for (var lane = 0; lane < 3; lane++) {
        var len = M.laneLen[lane], push = s.front[team][lane] / len, threat = s.front[foe][lane] / len;
        var score = push * 3 + (S.standing(m, foe, 'outer', lane) ? 0 : 1.2) + (S.standing(m, foe, 'inner', lane) ? 0 : 2.2);
        if (threat > 0.62) score += (threat - 0.62) * 14;           // they are at our door
        score -= s.heroes[foe][lane] * 0.7;                         // better where they are not
        if (s.goal[team] === lane) score += 0.9;                    // finish what was started
        if (score > best) { best = score; s.goal[team] = lane; }
      }
      s.goalT[team] = m.t;
    }
    return s;
  }
  // The monsters of the court: does a team go for one? Everyone comes for the Gergasi, two or three for the boss of the upper ring.
  function up(m, kind, early) { return m.camps.some(function (b) { return is(b, kind) && !b.off && (b.hp > 0 || b.back - m.t < early); }); }
  function is(b, kind) { return kind === 'boss' ? !!D.camps[b.kind].boss : b.kind === kind; }   // whichever boss has the upper ring now
  function hunt(m, s) {
    var alive = [0, 0], able = [0, 0], fit = [0, 0], crew = [0, 0], there = [0, 0];
    m.heroes.forEach(function (h) {
      if (h.hp <= 0) return;
      alive[h.team]++; if (h.hp > h.max * 0.3) fit[h.team]++;
      if (h.seen && h.hp > h.max * 0.3 && Math.hypot(h.x - 800, h.y - 632) < 220) there[h.team]++;
      if (h.hp > h.max * 0.5 && !(h.ai && h.ai.home)) { able[h.team]++; if (h.job === 'roam' || h.job === 'mid') crew[h.team]++; }
    });
    var giant = up(m, 'gergasi', 8), boss = up(m, 'boss', 5), g = m.camps.find(function (b) { return b.kind === 'gergasi'; });
    for (var team = 0; team < 2; team++) {
      var foe = 1 - team, was = s.prey[team], threat = 0;
      for (var lane = 0; lane < 3; lane++) threat = Math.max(threat, s.front[foe][lane] / M.laneLen[lane]);
      // They try for the giant for a while, then go back to the lanes, unless the others are winning it or are mostly down
      var free = there[team] >= 3 && there[foe] <= there[team] - 2 || able[team] >= 3 && alive[foe] <= alive[team] - 2, dying = g.hp > 0 && g.hp < g.max * 0.5, go;
      if (was === 'gergasi') go = able[team] >= 2 && able[team] + 2 > alive[foe] && (m.t - s.preyT[team] < 30 || dying || free);
      else go = able[team] >= 3 && able[team] + 1 >= alive[foe] && (m.t >= s.rest[team] || dying || free);
      // two or more of them are knocked out. When their Tiang Seri can be hit, that is the moment to end the match, also for those who are hurt
      // On the last night they go for it together as soon as they are as many as the others
      s.end[team] = m.t >= D.times.group && !S.guarded(m, heart(m, foe)) && fit[team] >= 2 && alive[foe] <= fit[team] - (m.t >= D.times.last && fit[team] > 2 ? 0 : 2);
      s.free[team] = s.end[team] || able[team] >= 3 && alive[foe] <= alive[team] - 2;
      s.push[team] = s.free[team] && s.group[team] && !(was === 'gergasi' && dying) ? opening(m, s, team) : -1;
      go = go && giant && s.push[team] < 0 && threat < 0.85 && (!m.dusk || free);   // after last dusk the towers matter more
      if (was === 'gergasi' && !go) s.rest[team] = m.t + 75;
      if (was !== 'gergasi' && go) s.preyT[team] = m.t;
      if (go) s.prey[team] = 'gergasi';
      else if (boss && s.push[team] < 0 && threat < 0.95 && (!s.group[team] || free) && (was === 'boss' ? crew[team] >= 1 && m.t - s.ghostT[team] < 32 : crew[team] >= 2 && m.t - s.ghostT[team] > 60)) {
        if (was !== 'boss') s.ghostT[team] = m.t;
        s.prey[team] = 'boss';
      } else s.prey[team] = '';
    }
  }
  // A fight is won and they are two or more short: the lane with the tower that this team can be hitting soonest, laskar first, or -1
  function opening(m, s, team) {
    var foe = 1 - team, pick = -1, soon = 13, us = m.heroes.filter(function (h) { return h.team === team && h.hp > h.max * 0.3 && (s.end[team] || !(h.ai && h.ai.home)); });
    if (s.end[team]) {   // is there time to walk there and bring it down before two of them are back?
      var back = m.heroes.filter(function (h) { return h.team === foe && h.hp <= 0; }).map(function (h) { return h.back - m.t; }).sort(function (a, b) { return a - b; })[1] || 0, c = heart(m, foe), go = us.map(function (h) { return S.dist(h, c); }).sort(function (a, b) { return a - b; });
      if (go[1] / 80 < back - 2) for (var k = 0, off = 1e9; k < 3; k++) if (!S.standing(m, foe, 'outer', k) && !S.standing(m, foe, 'inner', k)) { var way = us.reduce(function (n, h) { return n + M.along(k, h.x, h.y).off; }, 0); if (way < off) { off = way; pick = k; } }
      if (pick >= 0) return pick;
      s.end[team] = false; if (us.length < 3) return -1;
    }
    for (var lane = 0; lane < 3; lane++) {
      var t = S.standing(m, foe, 'outer', lane) || S.standing(m, foe, 'inner', lane) || S.standing(m, foe, 'core', -1);
      if (!t || S.guarded(m, t)) continue;
      var there = progress(team, lane, t.x, t.y) - LC.MobaCommand.range(t), walk = us.map(function (h) { return S.dist(h, t); }).sort(function (a, b) { return a - b; })[2] / 80;
      var wait = s.count[team][lane] ? Math.max(0, there - s.front[team][lane]) / D.laskar.spear.speed : 20, time = Math.max(walk, Math.min(wait, 7)) + t.hp / t.max * 4 + (t.armour > 0 ? t.armour / t.armourMax * 3 : 0) - (t.tier === 'core' ? 5 : t.tier === 'inner' ? 1 : 0);
      if (time < soon) { soon = time; pick = lane; }
    }
    return pick;
  }
  // the camp this hero should take now, as a list of its monsters, or null
  function quarry(m, h, ai, view) {
    var prey = view.prey[h.team], crew = h.job === 'roam' || h.job === 'mid' || h.job === 'top' && view.group[h.team], kind = prey === 'gergasi' || prey === 'boss' && crew ? prey : '';
    if (kind) return m.camps.filter(function (b) { return is(b, kind) && !b.off; });
    if (h.job !== 'roam' || view.group[h.team] || h.hp < h.max * 0.45) { ai.camp = -1; return null; }
    // a lane is in trouble: help first
    for (var lane = 0; lane < 3; lane++) if (view.heroes[1 - h.team][lane] > view.heroes[h.team][lane] && view.front[1 - h.team][lane] > M.laneLen[lane] * 0.6) { ai.camp = -1; return null; }
    var best = null, score = 1e9;
    m.camps.forEach(function (b) {
      if (b.home !== undefined || D.camps[b.kind].court !== undefined || (b.hx < 800) !== !h.team || b.hp <= 0 && b.back - m.t > 6) return;
      var d = Math.hypot(b.hx - h.x, b.hy - h.y) + (b.hp > 0 ? 0 : 90) - (ai.camp === b.camp ? 80 : 0);
      if (d < score) { score = d; best = b; }
    });
    ai.camp = best ? best.camp : -1;
    return best && m.camps.filter(function (b) { return b.camp === best.camp; });
  }
  // the lane this hero should be in now
  function assign(m, h, ai, view) {
    var team = h.team, foe = 1 - team, lane = D.jobs[h.job].lane;
    if (view.group[team]) {
      var goal = view.goal[team], keeper = goal === 0 ? 'bottom2' : 'top';
      return h.job !== keeper || m.dusk ? goal : goal === 0 ? 2 : 0;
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
      var T = S.tiger(u); bite += S.power(u) * (T ? T.rate * T.blow : S.spec(u).rate) * (1 + 0.16 * u.cds.filter(function (c, s) { return c <= 0 && S.opened(u, s); }).length);
    });
    return hp * bite;
  }
  function enemyTower(m, h, pad) {   // the enemy tower whose reach this hero is in, or nearly in
    for (var i = 0; i < m.towers.length; i++) {
      var t = m.towers[i];
      if (t.team !== h.team && t.hp > 0 && S.dist(h, t) < LC.MobaCommand.range(t) + pad) return t;
    }
    return null;
  }
  // do not walk into a tower's reach alone
  function careful(m, h, go, brave) {
    if (brave || !(go.x || go.y)) return go;
    var t = enemyTower(m, { team: h.team, x: h.x + go.x * 20, y: h.y + go.y * 20 }, 8);
    if (!t || t.escort && t.target !== h.id) return go;
    var dx = h.x - t.x, dy = h.y - t.y, d = Math.hypot(dx, dy) || 1, into = -(go.x * dx + go.y * dy) / d;
    if (d < LC.MobaCommand.range(t) + 4) return { x: dx / d, y: dy / d };   // already inside: out
    if (into <= 0) return go;
    go = { x: go.x + dx / d * into, y: go.y + dy / d * into };
    // wait at the edge, also when a wall is in the way round
    return Math.hypot(go.x, go.y) < 0.4 || M.blocked(h.x + go.x * 5, h.y + go.y * 5, 8) ? { x: 0, y: 0 } : go;
  }

  function nearing(z, h) {   // a whirlwind on its way here
    if (!z.vx && !z.vy) return false;
    var a = (h.x - z.x) * z.ax + (h.y - z.y) * z.ay, b = Math.abs((h.y - z.y) * z.ax - (h.x - z.x) * z.ay);
    return a > 0 && a < 85 && b < z.r + 18;
  }

  // ------------------------------------------------------------------ skills
  // Running away, a jump over trees leaves the others to walk round. The best way to jump, or null: it must take the hero nearer home, and
  // away from everyone. back: a hop, which goes the other way from where it points
  function overTrees(m, h, sk, foes, back) {
    var base = M.mirror(M.spots.fountain, h.team), best = null, score = 25;
    if (!foes.length || M.clear(h.x - 60, h.y - 60, h.x + 60, h.y + 60, 8) && M.clear(h.x - 60, h.y + 60, h.x + 60, h.y - 60, 8) && M.clear(h.x - 60, h.y, h.x + 60, h.y, 8) && M.clear(h.x, h.y - 60, h.x, h.y + 60, 8)) return null;
    for (var i = 0; i < 16; i++) {
      var a = i * Math.PI / 8, ux = Math.cos(a) * (h.team ? -1 : 1), uy = Math.sin(a), to = S.landing(h, ux, uy, sk.range || sk.dash), near = 999;
      if (!to.over || Math.hypot(to.x - base.x, to.y - base.y) > S.dist(h, base) + 30 || enemyTower(m, { team: h.team, x: to.x, y: to.y }, 6)) continue;
      foes.forEach(function (f) { near = Math.min(near, Math.hypot(to.x - f.x, to.y - f.y) - S.dist(h, f)); });
      near += (S.dist(h, base) - Math.hypot(to.x - base.x, to.y - base.y)) * 0.5;
      if (near > score) { score = near; best = { x: back ? -ux : ux, y: back ? -uy : uy }; }
    }
    return best;
  }
  // Which skill to use now: { slot, ax, ay } or null. mode: fight, flee or wave
  // way: where it is running, when it flees. target: who it is after, a hero or a monster
  function choose(m, h, ai, L, mode, foes, target, way) {
    for (var slot = 2; slot >= 0; slot--) {
      if (!S.opened(h, slot) || h.cds[slot] > 0) continue;
      if (h.step && h.stepOn === slot && h.wind > 0) continue;   // between two moves of a skill of three, the blow that has begun comes first
      var sk = S.skill(h, slot), hp = h.hp / h.max, hit, d = target ? S.dist(target, h) : 999, tx = target ? (target.x - h.x) / (d || 1) : 0, ty = target ? (target.y - h.y) / (d || 1) : 0;
      if (sk.tiger) { if (mode === 'fight' && d < 95 && hp > 0.45 && target.hp < target.max * 0.6) return { slot: slot, ax: 0, ay: 0 }; continue; }   // as a tiger it can finish this
      if (sk.shape === 'heal' || sk.shape === 'ward') continue;   // see support
      if (mode === 'camp' && (slot === 2 || sk.shape === 'hop' || sk.shape === 'decoy')) continue;
      if (sk.global || sk.id === 'dentum') continue;   // global ultimates are considered even outside a local fight
      if (sk.parry) {   // Patah Serangan: someone is striking, and near enough to get it back
        if (mode !== 'wave' && m.t - h.hurtT < 0.7 && (foes.some(function (f) { return S.dist(f, h) < sk.r + 12; }) || mode === 'camp' && hp < 0.85)) return { slot: slot, ax: 0, ay: 0 };
        continue;
      }
      if (sk.follow) {   // Tujuh Beradik: when it is worth it, for friends or against two
        if (mode === 'fight' && (foes.filter(function (f) { return S.dist(f, h) < 95; }).length > 1 || foes.some(function (f) { return S.dist(f, h) < 80; }) && m.heroes.some(function (o) { return o.team === h.team && o.hp > 0 && o.hp < o.max * 0.5 && S.dist(o, h) < sk.r; }))) return { slot: slot, ax: 0, ay: 0 };
        continue;
      }
      if (sk.ambush) {   // Larut: to come close, or to get away
        if (mode === 'flee' && foes.some(function (f) { return S.dist(f, h) < 110; }) || mode === 'fight' && target && target.type === 'hero' && d > 30 && d < 105 && hp > 0.35) return { slot: slot, ax: 0, ay: 0 };
        continue;
      }
      if (sk.mute) {   // Gelap Gelita: on two of them, or on one who is half beaten
        hit = foes.filter(function (f) { return S.dist(f, h) < sk.r * 0.85; });
        if (mode === 'fight' && (hit.length > 1 || hit.length && (hit[0].hp < hit[0].max * 0.65 || hp < 0.5))) return { slot: slot, ax: 0, ay: 0 };
        continue;
      }
      if (sk.stone) {   // Jadi Batu: to get well when it gets too hot, with one of them close by who is not well either, or with two round him
        hit = foes.filter(function (f) { return S.dist(f, h) < sk.r * 0.85; });
        if ((mode === 'fight' || mode === 'flee') && (hp < 0.55 && m.t - h.hurtT < 0.8 && foes.length || hit.length > 1 || hit.length && hp < 0.85 && hit[0].hp < hit[0].max * 0.6)) return { slot: slot, ax: 0, ay: 0 };
        continue;
      }
      if (sk.mist) {   // Kabus Gunung: for two who fight together, or to get away
        hit = foes.filter(function (f) { return S.dist(f, h) < 115; }).length;
        if (hit && mode === 'flee' && hp < 0.4 || mode === 'fight' && hit > 1 && m.heroes.some(function (o) { return o !== h && o.team === h.team && o.hp > 0 && S.dist(o, h) < sk.r && (o.hp < o.max * 0.7 || hp < 0.6); })) return { slot: slot, ax: 0, ay: 0 };
        continue;
      }
      if (sk.away) {   // Selam: away from whoever is too close, or after someone who is nearly beaten
        if (mode === 'flee') { hit = overTrees(m, h, sk, foes) || way; if (hit && (hit.x || hit.y)) return { slot: slot, ax: hit.x, ay: hit.y }; }
        else if (mode === 'fight') {
          hit = foes.find(function (f) { return S.dist(f, h) < 42; });
          if (hit && hp < 0.75) return { slot: slot, ax: (h.x - hit.x) / S.dist(hit, h), ay: (h.y - hit.y) / S.dist(hit, h) };
          if (target && target.type === 'hero' && target.hp < target.max * 0.25 && d > S.range(h) && d < S.range(h) + sk.range && hp > 0.4) return { slot: slot, ax: tx, ay: ty };
        }
        continue;
      }
      if (sk.trap) {   // a barrel where the enemy must pass: before them in a fight, behind when running
        hit = foes.find(function (f) { return S.dist(f, h) < (mode === 'flee' ? 130 : sk.range + 10); });
        if (hit && mode !== 'wave' && mode !== 'camp') { var part = mode === 'flee' ? 0.25 : Math.min(1, S.dist(hit, h) / sk.range), q = S.dist(hit, h) || 1; return { slot: slot, ax: (hit.x - h.x) / q * part, ay: (hit.y - h.y) / q * part }; }
        continue;
      }
      if (sk.shape === 'grab') {
        if (mode === 'fight' && target && d <= sk.range && (target.hp < target.max * 0.7 || foes.length < 2)) return { slot: slot, ax: tx, ay: ty };
        continue;
      }
      if (sk.shape === 'dash' || sk.shape === 'leap' && slot !== 2) {   // Badang's great leap is thought about below, like any ultimate
        if (mode === 'flee') { hit = sk.shape === 'leap' && overTrees(m, h, sk, foes) || way; if (hit && (hit.x || hit.y)) return { slot: slot, ax: hit.x, ay: hit.y }; continue; }
        if (mode === 'fight' && sk.shape === 'leap' && target && d > sk.range + 8 && d < D.jump.reach && hp > 0.45 && !M.clear(h.x, h.y, target.x, target.y, 8)) {   // someone behind the trees: over them
          hit = S.landing(h, tx, ty, sk.range);
          if (hit.over && Math.hypot(hit.x - target.x, hit.y - target.y) < sk.r + S.range(h)) return { slot: slot, ax: tx, ay: ty };
        }
        if (mode !== 'wave') {
          var full = S.form(sk).len + 12;
          if (target && d < full && (d > 24 || mode === 'camp' || hp > 0.5)) return { slot: slot, ax: tx * (sk.shape === 'leap' ? Math.min(1, d / sk.range) : 1), ay: ty * (sk.shape === 'leap' ? Math.min(1, d / sk.range) : 1) };
          continue;
        }
      }
      if (sk.shape === 'step') {
        if ((mode === 'fight' || mode === 'camp') && target && d < S.form(sk).len) return { slot: slot, ax: tx, ay: ty };
        if (mode !== 'wave') continue;
      }
      if (sk.shape === 'decoy') {
        if (mode === 'flee' && way) return { slot: slot, ax: -way.x, ay: -way.y };
        if (mode === 'fight' && d < 85 && (hp < 0.75 || d < 40)) return { slot: slot, ax: tx, ay: ty };
        continue;
      }
      if (sk.shape === 'slam' && sk.free) {
        if (mode === 'camp' ? d < sk.r + 6 : mode === 'wave' ? S.near(h.x, h.y, sk.r, 1 - h.team).length >= 3 && chance(ai) < L.wave * 0.5 : foes.some(function (f) { return S.dist(f, h) < sk.r * 0.95; })) return { slot: slot, ax: 0, ay: 0 };
        continue;
      }
      if (sk.shape === 'self') {
        if (mode === 'camp' && hp < 0.75) return { slot: slot, ax: 0, ay: 0 };
        if (mode !== 'wave' && foes.some(function (f) { return S.dist(f, h) < 110; }) && hp < 0.9) return { slot: slot, ax: 0, ay: 0 };
        continue;
      }
      if (sk.shape === 'hop') {
        var close = foes.find(function (f) { return S.dist(f, h) < (mode === 'flee' ? 95 : 44); });
        if (close && mode === 'flee' && (hit = overTrees(m, h, sk, foes, true))) return { slot: slot, ax: hit.x, ay: hit.y };
        if (close && mode !== 'wave') return { slot: slot, ax: (close.x - h.x) / 100, ay: (close.y - h.y) / 100 };
        continue;
      }
      if (mode === 'flee' && slot === 2 && (hp > 0.15 || sk.shape === 'leap')) continue;
      var a = S.aim(m, h, slot, { x: (chance(ai) - 0.5) * 2 * L.miss * (h.team ? -1 : 1), y: (chance(ai) - 0.5) * 2 * L.miss });
      if (mode === 'camp') { if (a.any && !a.hero && d < (S.form(sk).len || 100)) return { slot: slot, ax: a.ax, ay: a.ay }; continue; }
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
        var on = S.find(m, a.on), wide = sk.r || (sk.width > 20 ? 60 : 0), around = wide ? foes.filter(function (f) { return S.dist(f, on) < Math.max(40, wide); }).length : 0;
        if (around < 2 && on.hp > S.damage(h, sk) * 1.5 && !(hp < 0.45) || chance(ai) > L.ult) continue;
      }
      return { slot: slot, ax: a.ax, ay: a.ay };
    }
    return null;
  }

  // healing and shielding friends, whatever else is going on
  function support(m, h) {
    for (var slot = 2; slot >= 0; slot--) {
      var sk = S.skill(h, slot);
      if (sk.shape !== 'heal' && sk.shape !== 'ward' || !S.opened(h, slot) || h.cds[slot] > 0) continue;
      var r = S.form(sk).r, list = m.heroes.filter(function (o) { return o.team === h.team && o.hp > 0 && S.dist(o, h) <= r; });
      if (sk.veil) { if (list.some(function (o) { return o.hp < o.max * 0.85 && m.t - o.hurtT < 1.2 && m.t - (o.hitHeroT || -9) < 4 || o.hp < o.max * 0.45 && m.t - o.hurtT < 2; })) return { slot: slot, ax: 0, ay: 0 }; continue; }
      if (sk.shape === 'heal') { if (list.some(function (o) { return o.hp < o.max * (sk.all ? 0.6 : 0.7); }) || sk.all && list.filter(function (o) { return o.hp < o.max * 0.8; }).length > 1) return { slot: slot, ax: 0, ay: 0 }; continue; }
      var busy = list.filter(function (o) { return m.t - o.hurtT < 1.5 && m.t - o.fightT < 1.5; });
      if (!sk.tiger && sk.cd < 30 && (busy.length > 1 || busy.some(function (o) { return o.hp < o.max * 0.7; })) && m.heroes.some(function (o) { return o.team !== h.team && o.hp > 0 && o.seen && S.dist(o, h) < 170; })) return { slot: slot, ax: 0, ay: 0 };   // a small shield that is soon ready again
      if (busy.length >= 2 && busy.some(function (o) { return o.hp < o.max * 0.65; }) || busy.some(function (o) { return o.hp < o.max * 0.35 || S.effect(o, 'stun') && busy.length > 1; })) return { slot: slot, ax: 0, ay: 0 };
    }
    return null;
  }

  // Sekawan: who should be on the field now, 1 to 3, or 0: stay. Kudin when it gets rough, Leman for whoever is close, Sani from
  // far away and to heal. And always whoever has his breath back
  function turn(m, h, ai, L) {
    var F = S.mates(h);
    if (!F || h.swapCd > 0 || chance(ai) > L.turn) return 0;
    var hp = h.hp / h.max, hit = m.t - h.hurtT < 1.5, foes = m.heroes.filter(function (u) { return u.team !== h.team && u.hp > 0 && u.seen && S.dist(u, h) < 170; }), near = foes.filter(function (u) { return S.dist(u, h) < 66; });
    var weak = near.some(function (u) { return u.hp < u.max * 0.5; }), hurt = m.heroes.filter(function (o) { return o.team === h.team && o.hp > 0 && o.hp < o.max * 0.7 && S.dist(o, h) < 90; }).length;
    function ready(i, n) { return S.opened(h, n) && (i === h.who ? h.cds[n] : h.bench[i][n]) <= 0 ? 1 : 0; }
    var worth = F.map(function (f, i) { return (i === h.who ? 0.35 : 0) + (foes.length ? 0.45 * (ready(i, 0) + ready(i, 1)) : 0); });
    worth[0] += near.length ? (hit ? 0.4 + 1.6 * (1 - hp) : 0) + 0.45 * (near.length - 1) : 0;
    worth[1] += near.length ? hp > 0.4 ? 0.7 + (weak ? 0.5 : 0) : 0 : foes.length ? 0 : 0.6;
    worth[2] += (near.length ? 0 : foes.length ? 0.8 : 0.4) + (hurt && ready(2, 1) ? 0.5 + 0.4 * hurt : 0);
    var best = worth.indexOf(Math.max.apply(null, worth));
    return best === h.who ? 0 : best + 1;
  }

  // the battle spell, when running away or chasing. go: where it is walking. Or the way to dash: over the trees, where nobody follows
  function trick(m, h, ai, L, flee, foes, target, go) {
    if (h.spellCd > 0 || chance(ai) > L.spell) return false;
    var hp = h.hp / h.max, sp = D.spells[h.spell], d = target ? S.dist(target, h) : 999, range = S.range(h), walks = !!(go && (go.x || go.y));
    if (sp.heal) return hp < (flee ? 0.4 : 0.45) && m.t - h.hurtT < 2;
    if (flee) return walks && foes.some(function (f) { return S.dist(f, h) < (sp.dash ? 95 : 130); }) && (sp.dash && overTrees(m, h, sp, foes) || true);
    return walks && range < 50 && hp > 0.35 && d > range + 14 && d < range + (sp.dash ? 62 : 110) && target.hp < target.max * (sp.dash ? 0.4 : 0.6);
  }
  function useTrick(out, way) { out.spell = !!way; if (way && way !== true) { out.x = way.x; out.y = way.y; } }
  // A teammate's ping this bot should answer. Who comes is decided once, by whoever sees it first: the nearest who are well enough
  function called(m, h, view) {
    for (var i = m.pings.length - 1; i >= 0; i--) {
      var p = m.pings[i];
      if (p.team !== h.team) continue;
      if (!p.crew) p.crew = m.heroes.filter(function (o) { return o.team === p.team && o.bot && o.id !== p.by && o.hp > o.max * 0.4 && !(o.ai && o.ai.home); })
        .sort(function (a, b) { return S.dist(a, p) - S.dist(b, p) || a.id - b.id; }).slice(0, p.kind === 'giant' || view.group[p.team] ? 9 : D.ping.crew).map(function (o) { return o.id; });
      if (p.crew.indexOf(h.id) >= 0) return p;
    }
    return null;
  }

  // ------------------------------------------------------------------ the Tiang Seri is in danger: nothing is more urgent
  var DOOR = 260, STAND = 90;   // enemies this near to it are at the door (sooner, and the teams would never get past each other: see plan.md, v3.73). Those who defend it stand no further out than this
  function heart(m, team) { return m.towers.find(function (t) { return t.team === team && t.tier === 'core'; }); }
  function atDoor(m, u, c, shut) {
    var d = S.dist(u, c);
    if (u.type === 'hero' && !u.seen) return false;   // nobody on our side knows
    if (shut) return u.type === 'hero' && d < DOOR - 30;   // it cannot be hurt yet, but those who heal behind it can
    if (u.type !== 'hero' && u.kind !== 'giant') return d < D.towers.core.range + 70;
    return d < DOOR;
  }
  // on: since `from`, until the last of them has gone. They need not have hit it yet. hit: when it last lost health. x, y: where to stand against the nearest of them.
  // crew: who comes. Everyone when it is being hit, or when three heroes or the giant are at the door. Three for one hero, four for two, two for a laskar or two
  function alarm(m, team) {
    var a = (m.alarm || (m.alarm = [0, 1].map(function () { return { n: -1, hp: 0, hit: -99, until: -99, on: false, from: 0, big: false, crew: [], x: 0, y: 0 }; })))[team];
    if (a.n === m.n) return a;
    var c = heart(m, team), was = a.on, shut = S.guarded(m, c), foes = m.heroes.concat(m.laskar).filter(function (u) { return u.team !== team && u.hp > 0 && atDoor(m, u, c, shut); });
    var men = foes.filter(function (u) { return u.type === 'hero'; }).length, giant = foes.some(function (u) { return u.kind === 'giant'; }), need;
    if (S.life(c) < a.hp) a.hit = m.t;
    a.hp = S.life(c); a.n = m.n;
    if (foes.length) a.until = m.t + 1.5;
    a.on = m.t < a.until && c.hp > 0;
    if (!a.on) { a.big = false; a.crew = []; return a; }
    if (!was) a.from = m.t;
    if (foes.length) {
      foes.sort(function (p, q) { return S.dist(p, c) - S.dist(q, c) || p.id - q.id; });
      var d = S.dist(foes[0], c) || 1, k = m.t - a.hit < 3 ? 1 : Math.min(1, STAND / d);   // not hit yet: wait for them beside it, do not run into them one by one
      a.x = Math.round(c.x + (foes[0].x - c.x) * k); a.y = Math.round(c.y + (foes[0].y - c.y) * k);
    }
    if (!shut && (men > 2 || giant || m.t - a.hit < 1 && (men || foes.length > 2))) a.big = true;
    if (a.big) { a.crew = m.heroes.filter(function (h) { return h.team === team; }).map(function (h) { return h.id; }); return a; }
    // whoever is on the way stays, and the quickest others join until there are enough
    need = shut ? men + 1 : men ? men + 2 : foes.length ? 2 : 0;
    a.crew = a.crew.filter(function (id) { return m.heroes[id - 1].hp > 0; });
    if (a.crew.length < need) m.heroes.filter(function (h) { return h.team === team && h.bot && h.hp > 0 && a.crew.indexOf(h.id) < 0; })
      .map(function (h) { return { id: h.id, t: Math.min(S.dist(h, c) / S.speed(m, h), byHome(m, h, c)) + (h.ai && h.ai.home ? 4 : 0) }; }).sort(function (p, q) { return p.t - q.t || p.id - q.id; }).slice(0, need - a.crew.length).forEach(function (q) { a.crew.push(q.id); });
    return a;
  }
  function answers(m, h, L, a) {
    if (!a.on || m.t - a.from < L.hear / 3 || a.crew.indexOf(h.id) < 0) return false;
    var c = heart(m, 1 - h.team);   // the one thing that is better: theirs is about to fall, and this hero is there
    return !(!S.guarded(m, c) && S.dist(h, c) < 200 && S.life(c) < c.max * 0.3 && S.life(c) < a.hp * 0.7);
  }

  // The Commander calls everyone home over the rainbow bridge: 1 yes, -1 no, 0 still thinking. They come, unless what they do here is worth more:
  // the enemy's Tiang Seri is about to fall, or a tower while ours is in no danger
  function heed(m, h, ai) {
    var c = heart(m, h.team), foe = heart(m, 1 - h.team), a = alarm(m, h.team), b = h.bridge;
    if (ai.asked !== b.t) { ai.asked = b.t; ai.reply = m.t + 0.4 + chance(ai) * 0.8; }
    if (m.t < ai.reply) return 0;
    if (!S.guarded(m, foe) && S.dist(h, foe) < 300 && S.life(foe) < S.life(c) * 0.8) return -1;
    if (!a.on && m.towers.some(function (t) { return t.team !== h.team && t.hp > 0 && t.hp < t.max * 0.35 && !S.guarded(m, t) && S.dist(t, h) < 160; })) return -1;
    return 1;
  }

  // ------------------------------------------------------------------ a tower is being hit, or a friend: who comes?
  // What a team hears, worked out once a step: { kind: tower or hero, id, x, y, from, hit, need, crew, foes }. crew: the bots that come, the
  // quickest first and only as many as it takes. Nobody comes to what is already lost, and nobody is asked twice.
  function cries(m, team, L) {
    var w = (m.cries || (m.cries = [0, 1].map(function () { return { n: -1, hp: {}, list: [] }; })))[team];
    if (w.n !== m.n) { w.n = m.n; w.list = listen(m, w, team, L); }
    return w.list;
  }
  function byHome(m, h, p) {   // seconds to get there by the way home
    var b = M.mirror(M.spots.fountain, h.team);
    return D.times.recall + 0.7 + Math.hypot(b.x - p.x, b.y - p.y) / S.speed(m, h);
  }
  // nothing more important to do: well enough, not asked by someone else, not in a fight, not about to take a tower or the Gergasi
  function able(m, h, c) {
    var frail = S.spec(h).role === 'Trickster' || !!h.mix && S.spec(h).hp[0] < 700;   // quick, but no wall: well rested only, and towers are for the others
    if (!h.bot || h.hp < h.max * (frail ? 0.65 : 0.42) || frail && c.kind === 'tower' && c.foes.length > 1 || h.ai && h.ai.home || m.pings.some(function (p) { return p.crew && p.crew.indexOf(h.id) >= 0; })) return false;
    if (S.dist(h, c) < 170) return true;
    if (c.kind === 'hero' && m.survey && m.survey.free[h.team] && m.survey.group[h.team]) return false;   // we have just won a fight: a tower is worth more
    if (m.t - h.hurtT < 1.5 && m.t - h.hitHeroT < 2) return false;
    if (m.towers.some(function (t) { return t.team !== h.team && t.hp > 0 && (t.escort || t.hp < t.max * 0.4) && (c.kind === 'hero' || t.hp < c.hp) && S.dist(t, h) < 170 && !S.guarded(m, t); })) return false;
    return !m.camps.some(function (b) { return b.hp > 0 && b.home === undefined && b.hp < b.max * (b.kind === 'gergasi' ? 0.45 : 0.6) && S.dist(b, h) < (b.kind === 'gergasi' ? 170 : 90); });
  }
  function listen(m, w, team, L) {
    var foe = 1 - team, list = [], asked = [];
    function man(id) { return m.heroes[id - 1]; }   // the hero of this match as it is now, so that nobody is counted twice
    function old(u) { return w.list.find(function (c) { return c.id === u.id; }); }
    function known(kind, u) { return old(u) || { kind: kind, id: u.id, x: u.x, y: u.y, from: m.t, hit: m.t, hp: u.hp, was: u.hp, need: 0, crew: [], foes: [], look: -9, hot: false, lost: -9 }; }
    // whoever is on the way stays, and the quickest others join until there are enough. far: too far to be of use
    function gather(c, far, enough) {
      c.crew = c.crew.filter(function (id) { var h = man(id); return h.hp > h.max * 0.3 && asked.indexOf(id) < 0 && !(h.ai && h.ai.home); });
      if (m.t - c.look >= 0.5 && !enough()) {
        c.look = m.t;
        m.heroes.filter(function (h) { return h.team === team && h.hp > 0 && h.id !== c.id && c.crew.indexOf(h.id) < 0 && asked.indexOf(h.id) < 0 && able(m, h, c); })
          .map(function (h) { var d = S.dist(h, c); return { id: h.id, d: d, t: Math.min(d / S.speed(m, h), byHome(m, h, c)) }; })
          .filter(function (q) { return !far(q); }).sort(function (a, b) { return a.t - b.t || a.id - b.id; }).forEach(function (q) { if (!enough()) c.crew.push(q.id); });
      }
      asked = asked.concat(c.crew);
    }
    m.towers.forEach(function (t) {
      if (t.team !== team || t.tier === 'core' || t.hp <= 0) return;   // the Tiang Seri has its own alarm
      var lost = t.hp < (w.hp[t.id] === undefined ? t.max : w.hp[t.id]);
      w.hp[t.id] = t.hp;
      if (S.guarded(m, t)) return;
      // a group on its way here counts as well: when it hits, a tower without defenders stands for only a few seconds
      var close = S.near(t.x, t.y, LC.MobaCommand.range(t) + 130, foe).filter(function (u) { return u.type === 'hero' ? u.seen : u.kind === 'giant' || S.dist(u, t) < D.towers[t.tier].range + 50; }), men = close.filter(function (u) { return u.type === 'hero'; });
      var coming = men.length > 2 || close.some(function (u) { return u.kind === 'giant'; });
      if (!lost && !coming && !old(t)) return;
      var c = known('tower', t);
      if (lost || coming) c.hit = m.t;
      if (lost) c.lost = m.t;
      if (!close.length || m.t - c.hit > 3.5) return;
      c.x = t.x + (team ? 30 : -30); c.y = t.y; c.hp = t.hp;   // its back is the place to stand
      c.foes = men.map(function (u) { return u.id; });
      var giant = close.some(function (u) { return u.kind === 'giant'; }), people = m.heroes.filter(function (h) { return h.team === team && !h.bot && h.hp > h.max * 0.3 && S.dist(h, t) < 190; }).length;
      // the tower fights too, so one fewer than they are will do, until it is half down
      c.need = Math.min(5, giant ? Math.max(3, men.length) : men.length ? Math.max(1, men.length - (t.hp < t.max * 0.5 ? 0 : 1)) : close.length > 2 ? 1 : 0) - people;
      var left = m.t - c.from > 1.5 && c.was > t.hp ? t.hp * (m.t - c.from) / (c.was - t.hp) : 99;   // seconds until it falls, at this pace
      gather(c, function (q) { return q.t > 14 || q.t > left + 2; }, function () { return c.crew.length >= c.need; });
      list.push(c);
    });
    m.heroes.forEach(function (h) {
      if (h.team !== team || h.hp <= 0) return;
      var hit = m.heroes.some(function (o) { return o.team === foe && o.hp > 0 && m.t - h.hurtBy[o.id] < 1.5; });
      if (!hit && !old(h)) return;
      var c = known('hero', h);
      if (hit) c.hit = m.t;
      if (m.t - c.hit > 1.5) return;
      var foes = m.heroes.filter(function (o) { return o.team === foe && o.hp > 0 && o.seen && S.dist(o, h) < 190; }), mates = m.heroes.filter(function (o) { return o.team === team && o.hp > 0 && S.dist(o, h) < 170; });
      c.x = h.x; c.y = h.y; c.hp = h.hp; c.was = Math.max(c.was, h.hp); c.foes = foes.map(function (o) { return o.id; });
      if (foes.length > mates.length || c.was - h.hp > h.max * 0.14 || h.hp < h.max * 0.55) c.hot = true;   // one stray shot is no trouble
      if (!foes.length || !c.hot) c.crew = [];
      else {
        var theirs = force(m, foes), ours = function () { return force(m, mates.concat(c.crew.map(man).filter(function (o) { return mates.indexOf(o) < 0; }))); };
        gather(c, function (q) { return q.d > L.ear; }, function () { return ours() > theirs * 1.15 || mates.length + c.crew.filter(function (id) { return mates.indexOf(man(id)) < 0; }).length > foes.length; });
        if (ours() < theirs * 0.45) c.crew = [];   // far too many of them: do not walk into it one by one
      }
      list.push(c);
    });
    return list;
  }
  function plea(m, h, L) {
    var c = cries(m, h.team, L).find(function (c) { return c.crew.indexOf(h.id) >= 0 && m.t - c.from >= L.hear * (c.kind === 'tower' ? 1 : 0.5); });
    // they are only on their way, and this hero is in that lane already: go on as usual
    return !c || c.kind === 'tower' && m.t - c.lost > 3 && S.dist(h, c) < 260 ? null : c;
  }

  // ------------------------------------------------------------------ one thought
  // Where to get well: a Pancur of ours, when that is quicker than the fountain and nobody is about it. { x, y } or null for the fountain
  function haven(m, h, base) {
    var v = S.speed(m, h), lack = Math.max(0, 0.93 - h.hp / h.max), walk = S.dist(h, base) / v, q = D.command.kinds.pancur, best = null, soon = Math.min(walk, D.times.recall + 0.7) + lack / D.fountain.heal + walk;
    m.posts.forEach(function (p) {
      if (p.team !== h.team || p.kind !== 'pancur' || p.hp <= 0 || m.t < p.ready) return;
      var there = S.dist(p, h), t = Math.max(0, there - q.range * 0.6) / v * 1.4 + lack / q.heal[p.level - 1];
      if (t < soon && !m.heroes.some(function (o) { return o.team !== h.team && o.hp > 0 && o.seen && S.dist(o, p) < 210; }) && !S.near(p.x, p.y, 130, 1 - h.team).length) { soon = t; best = p; }
    });
    return best;
  }
  // from where it stands: strike whoever is in reach, and help its friends
  // food that the crowd threw (Ketupat) and that is worth a few steps: their own when they are hurt, or the other side's, so that nobody there gets it
  function morsel(m, h, hp, foes, ratio) {
    var best = null, near = 1e9;
    m.food.forEach(function (f) {
      var d = S.dist(f, h), own = f.team === h.team, close = foes.some(function (u) { return S.dist(u, h) < 115; });
      if (f.land - m.t > 1 || d > (own ? close ? 60 : 90 + (1 - hp) * 180 : 80) || d >= near) return;
      if (own ? hp > 0.85 || !LC.MobaCommand.eats(h, f) : hp < 0.35 || ratio < 0.9 || close && d > 45) return;
      near = d; best = f;
    });
    return best;
  }
  // the crowd calls him by name (moba-crowd.js): where to go, when it is worth the walk and nobody is about to fight him there. The more he is hurt, the further he goes
  function invited(m, h, hp, foes, ratio) {
    var c = m.crowd[h.team], Crowd = LC.MobaCrowd, far;
    if (!c || c.who !== h.id || foes.length && (ratio < 1 || foes.some(function (u) { return S.dist(u, h) < 100; }))) return null;
    far = Crowd.gap(h, c.on) / S.speed(m, h) * 1.25;
    return far > c.until - m.t || far > (1 - hp) * 14 ? null : Crowd.before(h, c.on);
  }
  function parry(m, h, out) { out.cast = support(m, h); if (S.pickTarget(m, h, 0)) out.attack = true; return out; }
  function globalCast(m, h, ai, L) {
    if (!S.opened(h, 2) || h.cds[2] > 0 || h.dash || h.root || h.bridge || h.recall) return null;
    var sk = S.skill(h, 2), pick, best, foe, range, i;
    if (!sk.global && sk.id !== 'dentum') return null;
    if (sk.stand) {
      // Protect a teammate in immediate danger. In a melee, keep the oath for Tuah's own last stand.
      var danger = m.t - h.enemyHit < 1 && m.heroes.some(function (u) { return S.targetable(m, u, h.team) && S.dist(h, u) < 125; });
      if (danger && h.hp < h.max * (0.25 + L.low * 0.32)) pick = h;
      else if (!danger || h.hp > h.max * 0.65) {
        pick = S.globalTarget(m, h, sk, 0);
        if (pick.hp > pick.max * 0.23 || !(m.t - pick.enemyHit < 0.8)) return null;
      }
      if (!pick || S.effect(pick, 'setia')) return null;
    } else if (sk.id === 'janji') {
      if (h.hp < h.max * 0.45 || enemyTower(m, h, 0)) return null;
      var weak = false, fighting = false;
      for (i = 0; i < m.heroes.length; i++) {
        foe = m.heroes[i];
        if (!S.targetable(m, foe, h.team)) continue;
        if (S.dist(foe, h) < 65) fighting = true;
        if (foe.hp >= foe.max * sk.below) continue;
        weak = true;
        var dest = { x: foe.x, y: foe.y, team: h.team };
        if (S.dist(foe, h) < 50 || S.effect(foe, 'setia') || enemyTower(m, dest, 24) || LC.MobaCommand.bathing(foe)) continue;
        if (m.posts.some(function (p) {
          var type = D.command.kinds[p.kind];
          return p.hp > 0 && p.team !== h.team && type.harm && S.dist(foe, p) < type.range + 16;
        })) continue;
        if (alarm(m, h.team).on && S.dist(foe, heart(m, h.team)) > 280) continue;
        if (foe.hp + foe.shield > S.power(h) * 4 || foe.hp > h.hp * 0.55) continue;
        if (!pick || foe.hp < pick.hp) pick = foe;
      }
      if (!pick && (weak || !fighting)) return null;   // no mark available: use the original fighting boost
    } else {
      for (i = 0; i < m.heroes.length; i++) {
        foe = m.heroes[i];
        if (!S.targetable(m, foe, h.team) || S.effect(foe, 'setia')) continue;
        range = S.dist(h, foe);
        if (range > sk.full && LC.MobaCommand.bathing(foe)) continue;
        var weight = (foe.hp + foe.shield) / S.damage(h, sk) + range / 1800;
        if (weight > 1.6 || pick && weight >= best) continue;
        pick = foe; best = weight;
      }
      if (!pick) return null;
    }
    if (ai.want !== 2 && chance(ai) > L.ult) return null;
    if (sk.global) return { slot: 2, target: pick ? pick.id : 0, ax: 0, ay: 0 };
    var lead = S.dist(h, pick) / sk.speed;
    var x = pick.x - h.x + pick.vx * lead + (chance(ai) * 2 - 1) * L.miss;
    var y = pick.y - h.y + pick.vy * lead + (chance(ai) * 2 - 1) * L.miss;
    var d = Math.hypot(x, y) || 1;
    return { slot: 2, ax: x / d, ay: y / d };
  }
  function decide(m, h, ai, L) {
    var out = still(), hp = h.hp / h.max, foe = 1 - h.team, view = survey(m);
    var sos = alarm(m, h.team), urgent = answers(m, h, L, sos), core = urgent && heart(m, h.team), cry = urgent || view.end[h.team] ? null : plea(m, h, L);
    var foes = m.heroes.filter(function (u) { return u.team === foe && u.hp > 0 && u.seen && S.dist(u, h) < 185; });
    var friends = m.heroes.filter(function (u) { return u.team === h.team && u.hp > 0 && u !== h && (S.dist(u, h) < 170 || cry && S.dist(u, cry) < 150); });
    var met = !!cry && foes.some(function (f) { return cry.foes.indexOf(f.id) >= 0; });   // whoever does it is in sight
    var base = M.mirror(M.spots.fountain, h.team), atBase = Math.hypot(h.x - base.x, h.y - base.y) < 58;
    var ghost = LC.MobaNight.haunts(m, h, 125), hunted = !!ghost && ghost.target === h.id;   // a spirit of the night, on the enemy's side
    var tower = enemyTower(m, h, 4), chased = foes.some(function (f) { return S.dist(f, h) < 130; });
    var ratio = foes.length ? force(m, friends.concat(h)) / Math.max(1, force(m, foes)) : 9;
    var safe = m.towers.some(function (t) { return t.team === h.team && t.hp > 0 && S.dist(t, h) < 105; });
    if (safe) ratio *= 1.35;
    if (tower && !tower.escort) ratio *= 0.55;

    // a marked area is about to land here. Not where Sekawan's three stand after they landed: whoever fights them fights on
    var zone = m.zones.find(function (z) { return z.team !== h.team && !z.trap && !z.copy && !((z.shape === 'line' || z.kind === 'empat') && z.wait <= 0) && (S.inZone(z, h.x, h.y, 7) || nearing(z, h)); });
    if (zone && zone.id !== ai.zone) { ai.zone = zone.id; ai.dodge = chance(ai) < L.dodge; }

    // go home, and stay until healed
    if (hp < L.low * (urgent ? 0.7 : 1) || !urgent && !cry && hp < (view.end[h.team] ? 0.22 : view.push[h.team] >= 0 ? 0.3 : 0.42) && !foes.length && m.t - h.fightT > 2) ai.home = true;
    if (hunted && !urgent && !foes.length && hp < 0.5) ai.home = true;
    if (ai.home && hp > (urgent ? 0.5 : view.end[h.team] ? atBase ? 0.7 : 0.3 : 0.93)) ai.home = false;
    if (ai.home && atBase) return parry(m, h, out);
    var meal = m.food.length && !atBase && !(zone && ai.dodge) && !(tower && tower.target === h.id) ? morsel(m, h, hp, foes, ratio) : null;
    if (meal) { go = careful(m, h, toward(h, meal.x, meal.y, 3), false); out.x = go.x; out.y = go.y; return parry(m, h, out); }
    var stand = !meal && !urgent && !atBase && !(zone && ai.dodge) && !(tower && tower.target === h.id) ? invited(m, h, hp, foes, ratio) : null;
    if (stand) { go = careful(m, h, toward(h, stand.x, stand.y, 8), false); out.x = go.x; out.y = go.y; return parry(m, h, out); }
    if (ai.home) {
      var well = !urgent && !foes.length && !ghost && h.recall <= 0 ? haven(m, h, base) : null;
      if (!well) return homeward(base, 260);
      if (S.dist(h, well) < D.command.kinds.pancur.range * 0.6) return parry(m, h, out);
      go = careful(m, h, toward(h, well.x, well.y + 18, 8), false); out.x = go.x; out.y = go.y;
      return out;
    }
    // called home, and nobody at the door yet: get well at the pool first, then stand before the Tiang Seri for a moment
    if (m.t < h.stay && !urgent && !foes.length && S.dist(h, base) < 240) {
      if (hp < 0.93) { if (atBase) return parry(m, h, out); go = toward(h, base.x, base.y, 10); }
      else go = toward(h, heart(m, h.team).x + (h.team ? -34 : 34), 480 + (h.seat - 2) * 22, 10);
      out.x = go.x; out.y = go.y; return parry(m, h, out);
    }
    function homeward(to, limit) {   // by the way home when that is quicker than walking, and nobody is near
      var quiet = !chased && !tower && !ghost && !S.near(h.x, h.y, 105, foe).length;
      if (h.recall > 0 && !tower && !foes.some(function (f) { return S.dist(f, h) < 115; })) return out;   // do not give up at the first shadow
      if (quiet && S.dist(h, to) > limit) { out.recall = true; return out; }
      var flee = toward(h, to.x, to.y);
      out.x = flee.x; out.y = flee.y;
      if (chased) { out.cast = support(m, h) || choose(m, h, ai, L, 'flee', foes, null, flee); useTrick(out, !out.cast && trick(m, h, ai, L, true, foes, null, flee)); }
      return out;
    }
    if (zone && ai.dodge) {
      var zx = h.x - zone.x, zy = h.y - zone.y, zd;
      if (zone.shape === 'line' || zone.vx || zone.vy) { zd = zy * zone.ax - zx * zone.ay; if (Math.abs(zd) < 1) zd = (zone.ax < 0 ? -1 : 1) * (h.seat % 2 ? 1 : -1); zd = zd < 0 ? -1 : 1; zx = -zone.ay * zd; zy = zone.ax * zd; }   // out by the side; aimed right at the middle, the same way from left and right
      zd = Math.hypot(zx, zy);
      if (zd < 0.5) { zx = h.team ? 1 : -1; zy = 0; zd = 1; }   // (a way out by the side has the length 1, give or take a hair)
      out.x = zx / zd; out.y = zy / zd;
      return out;
    }
    // a tower is shooting at me: leave, unless the fight is nearly won
    var press = !urgent && !cry && view.group[h.team] && view.free[h.team] && hp > 0.4;   // two or more ahead: take the tower now, laskar or not
    if (tower && tower.target === h.id && !press && !(foes.length && foes[0].hp < S.power(h) * 2 && hp > 0.5)) {
      var ox = h.x - tower.x, oy = h.y - tower.y, od = Math.hypot(ox, oy) || 1, away = toward(h, h.x + ox / od * 60, h.y + oy / od * 60);
      out.x = away.x; out.y = away.y;
      return out;
    }

    // drop everything and defend the Tiang Seri
    if (urgent && S.dist(h, core) > 240) {
      var back = homeward(core, S.speed(m, h) * (D.times.recall + 1.2) + 90);
      if ((back.x || back.y) && D.spells[h.spell].fast && !back.spell && !back.cast && h.spellCd <= 0 && chance(ai) < L.spell) back.spell = true;
      return back;
    }
    // run to a tower or a friend that is being hit
    if (cry && !met && S.dist(h, cry) > 120) {
      var run = cry.kind === 'tower' ? homeward(cry, S.speed(m, h) * byHome(m, h, cry)) : out;
      if (run.recall || h.recall > 0 && cry.kind === 'tower') return run;
      go = careful(m, h, toward(h, cry.x, cry.y, 10), false);
      run.x = go.x; run.y = go.y;
      if (D.spells[h.spell].fast && !run.spell && h.spellCd <= 0 && S.dist(h, cry) > 220 && chance(ai) < L.spell) run.spell = true;
      return run;
    }

    // They are short of heroes and their Tiang Seri can be hit. Bringing it down ends the match, so it comes before whoever still stands beside it
    var prize = !urgent && view.end[h.team] ? heart(m, foe) : null, togo = prize ? S.dist(h, prize) : 0;
    if (prize && togo < 420 && m.heroes.filter(function (u) { return u.team === h.team && u.hp > 0 && S.dist(u, prize) < 330; }).length > 1) {
      var beside = foes.filter(function (f) { return S.dist(f, h) < 125; });
      out.cast = support(m, h) || beside.length && choose(m, h, ai, L, 'fight', beside, S.range(h) > 50 ? beside[0] : null) || null;
      if (togo <= S.range(h, prize) + D.towers.core.r - 9) { out.attack = true; out.target = prize.id; }
      else { var into = toward(h, prize.x, prize.y, 10); out.x = into.x; out.y = into.y; if (beside.length && S.range(h) > 50) out.attack = true; }
      return out;
    }

    var range = S.range(h), ranged = range > 50, lane = assign(m, h, ai, view), go = { x: 0, y: 0 }, brave = false;
    ai.lane = lane;
    // someone to fight? Not a stone (Jadi Batu): nobody can attack that
    if (foes.some(function (f) { return !f.rock; })) {
      var target = null, best = -1e9;
      foes.forEach(function (f) {
        if (f.rock) return;
        var score = -(f.hp + f.shield) / S.power(h) * 6 - S.dist(f, h) + (h.lock === f.id ? 25 : 0) - (enemyTower(m, { team: h.team, x: f.x, y: f.y }, 0) && !safe ? 45 : 0) - (urgent ? S.dist(f, core) * 0.6 : 0) - (LC.MobaCommand.covered(m, f) ? 60 : 0) + (met && cry.foes.indexOf(f.id) >= 0 ? 60 : 0);
        if (score > best) { best = score; target = f; }
      });
      var d = S.dist(target, h), weak = target.hp < S.power(h) * 3.2 && hp > 0.4, cover = enemyTower(m, { team: h.team, x: target.x, y: target.y }, 6);
      if (LC.MobaCommand.covered(m, target) && !(weak && target.hp < S.power(h) * 1.6)) cover = cover || heart(m, foe);   // their gun protects whoever heals at home
      var reachable = !cover || cover.escort && cover.target !== h.id || weak && L.nerve > 0.8 && target.hp < S.power(h) * 1.6;
      // early on, only commit to a fight that looks clearly good; later, groups fight more freely
      var nerve = L.nerve * (view.group[h.team] ? 1 : target.hp / target.max < 0.5 ? 0.95 : 1.3), crowd = S.near(target.x, target.y, 70, foe).length;
      if (!view.group[h.team] && crowd > 3) nerve *= 1.15;
      if (urgent) nerve *= 0.55;   // the last place to stand
      else if (met) nerve *= 0.72;   // not alone, and not for nothing
      if ((ratio >= nerve || weak) && reachable) {
        out.target = target.id; out.attack = true;
        out.cast = support(m, h) || choose(m, h, ai, L, 'fight', foes, target);
        if (ranged) {
          if (d > range * 0.94) go = toward(h, target.x, target.y);
          else if (d < range * 0.55) { go = toward(h, h.x * 2 - target.x, h.y * 2 - target.y); }
        } else if (d > range - 3) go = toward(h, target.x, target.y, range - 4);
        brave = weak && !!cover;
        go = careful(m, h, go, brave);
        out.x = go.x; out.y = go.y;
        useTrick(out, !out.cast && trick(m, h, ai, L, false, foes, target, go));
        return out;
      }
      if (ratio < L.nerve * (urgent ? 0.55 : met ? 0.72 : 1) && d < 150) {   // not now: fall back toward cover, still throwing what reaches
        var backTo = shelter(m, h, lane), fall = toward(h, backTo.x, backTo.y);
        out.x = fall.x; out.y = fall.y;
        if (d < range && (ratio > 0.55 || urgent)) { out.attack = true; out.target = target.id; }
        if (d < 120) out.cast = support(m, h) || choose(m, h, ai, L, ratio < 0.55 ? 'flee' : 'fight', foes, target, fall);
        useTrick(out, !out.cast && ratio < 0.7 && trick(m, h, ai, L, true, foes, target, fall));
        return out;
      }
    }

    var call = urgent ? { kind: 'defend', x: sos.x, y: sos.y } : cry ? { kind: 'defend', x: cry.x, y: cry.y } : called(m, h, view), post = call && (call.kind === 'defend' || call.kind === 'help') ? call : null;
    if (call && call.kind !== 'giant') {   // go there first; then an attack pushes that lane, and a defence stays by the spot
      var near = [0, 1, 2].map(function (k) { return M.along(k, call.x, call.y).off; });
      lane = ai.lane = near.indexOf(Math.min.apply(null, near));
      if (S.dist(call, h) > 120) {
        go = careful(m, h, toward(h, call.x, call.y, 10), false);
        out.x = go.x; out.y = go.y;
        if (S.pickTarget(m, h, 0)) { out.cast = support(m, h); out.attack = ranged; }
        return out;
      }
    }
    var camp = call ? call.kind === 'giant' && up(m, 'gergasi', 15) ? m.camps.filter(function (b) { return b.kind === 'gergasi'; }) : null : quarry(m, h, ai, view);
    if (camp) return take(m, h, ai, L, out, camp, foes, friends, ranged);

    // the lane: stand behind the front laskar, hit what is there, take the tower
    var front = view.front[h.team][lane], theirs = M.laneLen[lane] - view.front[foe][lane], me = progress(h.team, lane, h.x, h.y);
    var hold = progressOf(m, h.team, lane), want;
    if (view.count[h.team][lane] && front > hold - 80) want = front - (ranged ? 46 : 6);
    else want = Math.min(hold + 30, theirs - (ranged ? 80 : 40));
    if (view.count[foe][lane] && theirs < want + 20) want = Math.max(60, theirs - (ranged ? range * 0.9 : 12));
    if (view.group[h.team] && lane === view.goal[h.team] && friends.length < 2 && !m.laskar.some(function (l) { return l.kind === 'giant' && l.team === h.team; }) && want > M.laneLen[lane] * 0.52) want = Math.max(hold + 20, M.laneLen[lane] * 0.46);
    var next = press && lane === view.goal[h.team] && (S.standing(m, foe, 'outer', lane) || S.standing(m, foe, 'inner', lane) || S.standing(m, foe, 'core', -1));
    if (next && !S.guarded(m, next)) {   // three together go in. Until then, meet at the edge of its reach
      press = friends.length > (view.end[h.team] ? 0 : 1);
      want = Math.max(want, progress(h.team, lane, next.x, next.y) - (!press ? LC.MobaCommand.range(next) + 30 : ranged ? range * 0.9 : 20));
    } else press = false;
    var spot = post ? { x: post.x, y: post.y } : point(h.team, lane, want), side = (h.seat - 2) * 11, off = post ? S.dist(post, h) : Math.abs(me - want);
    var here = S.pickTarget(m, h, 0), close = here || S.pickTarget(m, h, ranged ? 12 : 60);
    if (hunted && !foes.length && S.dist(ghost, h) < range + (ranged ? 12 : 40)) { close = ghost; here = S.dist(ghost, h) <= range ? ghost : null; out.target = ghost.id; }
    else if (close && close.type === 'beast') here = close = null;   // not our business now
    out.cast = support(m, h);
    go = toward(h, spot.x, spot.y + side, 14);
    if (close && off < 130) {
      out.attack = true;
      // take the laskar this blow would finish before anything else: that is where the money is
      if ((!view.group[h.team] || !foes.length) && (L.last >= 1 || chance(ai) < L.last)) {
        var hit = S.blow(h) * 0.98, last = null;
        S.near(h.x, h.y, range, foe).forEach(function (u) { if (u.type === 'laskar' && u.hp <= hit && (!last || u.hp > last.hp || u.hp === last.hp && S.dist(u, h) < S.dist(last, h))) last = u; });
        if (last) out.target = last.id;
      }
      if (!out.cast && foes.length && hp > 0.5 && close.type !== 'tower') out.cast = choose(m, h, ai, L, 'fight', foes.filter(function (f) { return S.dist(f, h) < 125; }), S.dist(foes[0], h) < 125 && range > 50 ? foes[0] : null);
      if (here) go = ranged && close.type === 'laskar' && S.dist(close, h) < 52 ? toward(h, h.x * 2 - close.x, h.y * 2 - close.y) : { x: 0, y: 0 };
      else go = toward(h, close.x, close.y, 8);
      if (close.type === 'laskar' && !out.cast) out.cast = choose(m, h, ai, L, 'wave', foes, close);
      if (close === ghost && !out.cast) out.cast = choose(m, h, ai, L, 'camp', foes, ghost);
    }
    go = careful(m, h, go, press);
    out.x = go.x; out.y = go.y;
    return out;
  }
  // clear a camp, or wait for it at the edge of its ring
  function take(m, h, ai, L, out, camp, foes, friends, ranged) {
    var home = camp[0], big = D.camps[home.kind], court = big.court !== undefined, go, beast = null, side = h.team ? 1 : -1;
    camp.forEach(function (b) { if (b.hp > 0 && !b.homeward && (!beast || b.hp < beast.hp || b.hp === beast.hp && (b.x - beast.x) * side > 0)) beast = b; });   // of two alike, the one on our side: neither team has a shorter way
    var cx = court ? 800 : home.hx, need = home.kind === 'gergasi' ? 3 : court ? 2 : 1;
    var here = 1 + friends.filter(function (f) { return Math.hypot(f.x - cx, f.y - home.hy) < 170; }).length;
    out.cast = support(m, h);
    if (!beast || here < need && beast.hp > beast.max * 0.25) {   // not here yet, or too few of us
      go = toward(h, cx + (court ? side * 84 : 0), home.hy + (court ? (h.seat - 2) * 13 : 0), 10);
      go = careful(m, h, go, false);
      out.x = go.x; out.y = go.y;
      return out;
    }
    var d = S.dist(beast, h), range = S.range(h) + Math.max(0, big.r - 8), keep = ranged ? Math.max(range * 0.9, 66) : range - 3;
    out.target = beast.id;
    if (d <= range) out.attack = true;
    if (!out.cast && d < 125) out.cast = choose(m, h, ai, L, 'camp', foes, beast);
    if (d > keep) go = toward(h, beast.x, beast.y);
    else if (ranged && d < keep * 0.6) go = toward(h, h.x * 2 - beast.x, h.y * 2 - beast.y);
    else go = { x: 0, y: 0 };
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
      var q = S.dist(t, h) + (h.team ? h.x - t.x : t.x - h.x) * 0.2;   // rather one behind you than one on the enemy's side
      if (q < d) { d = q; best = t; }
    });
    var side = h.team ? 34 : -34;
    return best ? { x: best.x + side, y: best.y + (best.y < 480 ? 24 : -24) } : M.mirror(M.spots.fountain, h.team);
  }

  function think(m, i, level) {
    var out = plan(m, i, level), ai = m.heroes[i].ai, tap = (LEVELS[level] || LEVELS.normal).tap;
    ai.finger = out.attack && tap ? ai.finger + tap * D.step : 0;   // the finger that taps
    out.taps = ai.finger > 0.999 ? 1 : 0; ai.finger -= out.taps;
    var h = m.heroes[i], r = h.rise, R = D.rise;
    out.rise = null; out.answer = h.bridge && !h.bridge.yes ? heed(m, h, ai) : 0;
    if (r && m.t - r.t > R.ready + R.last) out.rise = { game: r.id, marks: LC.MobaRise.play(LC.MobaRise.script(LC.MobaRise.cat(h), r.seed, r.stage), chance(ai) < (LEVELS[level] || LEVELS.normal).rise) };
    return out;
  }
  // barrels: an enemy hero stands at the edge of one, and would walk past it
  function fuse(m, h) {
    var all = S.barrels(m, h, true), z = all.length && all.find(function (q) { return m.heroes.some(function (f) { return S.targetable(m, f, h.team) && S.dist(f, q) < q.r; }); });
    return z ? { slot: S.FUSE, ax: 0, ay: 0, target: S.mark(z) } : null;
  }
  function plan(m, i, level) {
    var h = m.heroes[i], ai = h.ai || (h.ai = notes(m, i)), L = LEVELS[level] || LEVELS.normal, last = ai.input;
    var item = S.nextItem(h), buy = item && S.canBuy(h, item) ? item : '';
    if (h.hp <= 0) { ai.home = false; ai.want = -1; ai.stuck = 0; ai.input = still(); ai.input.buy = buy; return ai.input; }
    if ((m.n + i * 3) % EVERY) { last.cast = null; last.recall = last.spell = last.bossPower = false; last.buy = ''; last.swap = 0; return last; }
    var out = decide(m, h, ai, L), want = out.cast = globalCast(m, h, ai, L) || fuse(m, h) || out.cast;
    out.buy = buy; out.swap = turn(m, h, ai, L);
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
      ai.nudge = m.t + 0.5; ai.nx = Math.cos(a) * (h.team ? -1 : 1); ai.ny = Math.sin(a); ai.stuck = 0;
    }
    if (m.t < ai.nudge) { out.x = ai.nx; out.y = ai.ny; }
    var power = S.bossPower(m, h);
    if (power && !out.recall && !h.recall) {
      var targets = S.powerTargets(m, h, power);
      out.bossPower = power.enemy ? targets.length > 0 : power.heal ? targets.some(function (u) { return u.hp < 0.8 * u.max; }) :
        m.t - h.fightT < 2 && (power.shield ? h.hp < 0.75 * h.max : !!out.attack || !!out.cast);
    }
    return ai.input = out;
  }
  // Ten heroes: the people, with the heroes and jobs they chose, and a bot in every empty place. Nobody appears twice in
  // a team. The River team comes first, people before bots. The same seed always gives the same teams.
  var NAMES = ['Awan', 'Melur', 'Jati', 'Suri', 'Damar', 'Kenanga', 'Rimau', 'Seroja', 'Setia'], MORE = ['Sekar', 'Kasturi', 'Indera', 'Bayu', 'Cempaka', 'Lela', 'Wira', 'Puteri', 'Teja'];
  function roster(people, seed, others) {   // others: more people whose names are taken
    var pick = { rng: seed | 0 }, ready = D.order.filter(function (k) { return D.heroes[k].hp; }), list = [], styles = D.rise.styleOrder;   // styles: every bot has an aura of its own
    var taken = people.concat(others || []).map(function (p) { return String(p.name).toLowerCase(); }), names = NAMES.filter(function (n) { return taken.indexOf(n.toLowerCase()) < 0; });
    MORE.forEach(function (n) { if (names.length < 10 - people.length && taken.indexOf(n.toLowerCase()) < 0) names.push(n); });
    function random() { return S.random(pick); }
    [0, 1].forEach(function (team) {
      var pool = ready.slice(), open = D.jobOrder.slice(), mine = people.filter(function (p) { return p.team === team; }).slice(0, 5);
      var given = mine.map(function (p) { return p.mix ? LC.MobaOwn.kind(p.mix) : pool.splice(Math.max(0, pool.indexOf(p.kind)), 1)[0]; });   // nobody else has the look of their own hero, so all eight stay free for the bots
      mine.forEach(function (p, i) {
        var kind = given[i], j = open.indexOf(p.job) < 0 && p.job === 'bottom' && open.indexOf('bottom2') >= 0 ? 'bottom2' : p.job;
        if (open.indexOf(j) >= 0) open.splice(open.indexOf(j), 1);
        list.push(Object.assign({}, p, { kind: kind, team: team, job: j, bot: false }));
      });
      ['bottom2', 'roam', 'top', 'bottom', 'mid'].forEach(function (j) { if (open.length > 5 - mine.length && open.indexOf(j) >= 0) open.splice(open.indexOf(j), 1); });   // two people chose the same lane: a bot fewer elsewhere
      function fits(j) { return pool.filter(function (k) { return D.jobs[j].suits.indexOf(k) >= 0; }); }
      while (open.length) {   // the job with the fewest heroes left for it chooses first
        open.sort(function (a, b) { return fits(a).length - fits(b).length || D.jobOrder.indexOf(a) - D.jobOrder.indexOf(b); });
        var j = open.shift(), like = fits(j), from = like.length ? like : pool, best = from.filter(function (k) { return D.heroes[k].job === j; });
        if (best.length && random() < 0.4) from = best;
        var k = from[Math.floor(random() * from.length)];
        pool.splice(pool.indexOf(k), 1);
        list.push({ kind: k, team: team, job: j, bot: true, name: names.splice(Math.floor(random() * names.length), 1)[0], aura: styles[(Math.abs(seed | 0) + list.length * 7) % styles.length] });
      }
    });
    return list;
  }
  function lineup(kind, job, seed, mix) { return roster([{ kind: kind, mix: mix || null, team: 0, job: job, name: 'You' }], seed); }   // one player and nine bots
  LC.MobaBots = { think: think, alarm: alarm, lineup: lineup, roster: roster, levels: Object.keys(LEVELS),
    // fills in for every bot: inputs[i] stays as it is for the people. level: one for all, or [River's, Forest's]
    fill: function (m, inputs, level) {
      for (var i = 0; i < m.heroes.length; i++) if (m.heroes[i].bot) inputs[i] = think(m, i, Array.isArray(level) ? level[m.heroes[i].team] : level);
      return inputs;
    } };
})(window.LC);
