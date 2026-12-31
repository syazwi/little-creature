/* Lima Pendekar: the Commanders. Nakhoda (River) and Panglima (Rimba) have no body on the field. They build towers beside the lanes,
 * make them better, repair, strike and send help, and pay for it with bekal. Rules only: plain data, no Phaser, no chance of its own,
 * so the same seed and orders always give the same match. Numbers: D.command in moba-data.js. Why: docs/nakhoda-panglima.md */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, M = LC.MobaMap, C = D.command, K = C.kinds, S = null;   // S: what moba-sim.js lends (see wire)
  var PLACES = C.places.length, POST = 25, LEADER = POST + PLACES * 2, GUARD = LEADER + 2;   // ids: heroes 1 to 10, towers 11 to 24, then these, and the two guns after the Commanders

  // ------------------------------------------------------------------ a match with Commanders
  function place(team, n) { return M.mirror(C.places[n], team); }
  function setup(m, people) {   // people: [River's, Rimba's], each { name, bot }
    m.towers.forEach(function (t) { t.hp = t.max = whole(t); });
    [0, 1].forEach(function (team) {
      var who = people[team] || {}, at = M.mirror(C.seat, team), kind = team ? 'panglima' : 'nakhoda';
      m.leaders.push({ id: LEADER + team, type: 'leader', team: team, kind: kind, name: String(who.name || C.names[team]).slice(0, 18), bot: who.bot !== false, x: at.x, y: at.y, hp: 1, max: 1,
        bekal: C.start, strikeCd: C.strike.first, feedCd: C.feed.first, rushCd: 0, called: false, send: ['', '', ''], pingT: 0, stopped: 0, kos: 0, solo: 0, harm: 0, fixed: 0, healed: 0, built: 0, got: C.start, spent: 0 });   // kos: heroes who took the last blow from their towers or strikes. solo: those of them whom no hero had hurt
      for (var n = 0; n < PLACES; n++) {
        var p = place(team, n);
        m.posts.push({ id: POST + team * PLACES + n, type: 'post', team: team, place: n, lane: Math.floor(n / 3), x: p.x, y: p.y, kind: '', level: 0, hp: 0, max: 0, cd: 0, target: 0, paid: 0, free: 0, ready: 0, beat: 0, hurtT: -99, fix: 0, come: 0, fixT: 0 });
      }
      p = post(m, team, C.given[0]); p.kind = C.given[1]; p.level = 1; p.hp = p.max = health(p.kind, 1); p.paid = price(p.kind, 1);
      p = M.mirror(C.guard.at, team);
      m.crews.push({ team: team, act: '', t: 0, done: 0, shy: false, calls: 0 });   // the orang kampung. act: go, work, home, or '' when they are at home
      m.guards.push({ id: GUARD + team, type: 'guard', team: team, kind: C.guard.id, x: p.x, y: p.y, hp: 1, max: 1, cd: 0, target: 0, weak: 1 });
    });
  }
  function leader(m, team) { return m.leaders[team] || null; }
  function post(m, team, n) { return m.posts[team * PLACES + n] || null; }
  function mine(m, team, id) {   // a tower or a post of this team that still stands
    var e = m.towers.find(function (t) { return t.id === id; }) || m.posts.find(function (p) { return p.id === id; });
    return e && e.team === team && e.hp > 0 ? e : null;
  }
  function heart(m, team) { return m.towers.find(function (t) { return t.team === team && t.tier === 'core'; }); }

  // ------------------------------------------------------------------ what things cost, and what they do now
  function price(kind, level) { return Math.round(K[kind].cost * C.tiers[level - 1] / 5) * 5; }   // of that level alone
  function health(kind, level) { return C.health[level - 1] * (K[kind].tough || 1); }
  function range(t) { return D.towers[t.tier].range + (t.better === 'jauh' ? C.better.jauh.more * t.betterN : 0); }   // of an old tower
  function boost(t, kind) { return t.better === kind ? C.better[kind].more * t.betterN : 0; }
  function whole(t) { return Math.round(D.towers[t.tier].hp * C.old * (1 + boost(t, 'kukuh'))); }

  // ------------------------------------------------------------------ may this be done? '' when it may, or why not: what the screen says and what the rules check are the same
  // do: build{place, kind} raise{place, level} sell{place} better{id, kind, level} repair{id} crew strike{x, y} send{lane, kind} call feed{x, y} rush ping{kind, x, y}
  function refuse(m, L, o) {
    var p, e, cost = costOf(m, L, o);
    if (o.do === 'build') { p = post(m, L.team, o.place); if (!p || p.hp > 0 || !K[o.kind]) return 'no'; if (m.t < p.free) return 'wait'; }
    else if (o.do === 'raise') { p = post(m, L.team, o.place); if (!p || p.hp <= 0 || o.level !== p.level + 1 || o.level > C.tiers.length) return 'no'; }
    else if (o.do === 'sell') { p = post(m, L.team, o.place); return p && p.hp > 0 ? '' : 'no'; }
    else if (o.do === 'better') {
      e = m.towers.find(function (t) { return t.id === o.id; });
      if (!e || e.team !== L.team || e.hp <= 0 || !C.better[o.kind] || e.better && e.better !== o.kind || o.level !== e.betterN + 1 || o.level > C.betterCost.length || e.tier === 'core' && C.better[o.kind].lane) return 'no';
    } else if (o.do === 'repair') { e = mine(m, L.team, o.id); if (!e || e.hp >= e.max) return 'no'; if (m.dusk) return 'dusk'; if (m.t < e.fixT) return 'wait'; }
    else if (o.do === 'crew') { e = heart(m, L.team); if (!e || e.hp <= 0 || e.armour > 0) return 'no'; if (m.t >= D.times.last) return 'late'; if (m.crews[L.team].act && m.crews[L.team].act !== 'home') return 'wait'; }
    else if (o.do === 'strike') return L.strikeCd > 0 ? 'wait' : '';
    else if (o.do === 'call') return L.called ? 'used' : m.heroes.some(function (h) { return h.team === L.team && away(m, h); }) ? '' : 'no';
    else if (o.do === 'send') { if (!C.send[o.kind]) return 'no'; if (L.send[o.lane]) return 'wait'; }
    else if (o.do === 'feed') { if (L.feedCd > 0) return 'wait'; }
    else if (o.do === 'rush') { var sky = LC.MobaNight.at(m.t); if (!sky.on || sky.left < C.rush.dawn) return 'day'; if (L.rushCd > 0) return 'wait'; if (!LC.MobaNight.pack(m, L.team).length) return 'far'; }
    else if (o.do === 'ping') return m.t < L.pingT ? 'wait' : '';
    else return 'no';
    return L.bekal >= cost ? '' : 'bekal';
  }
  function costOf(m, L, o) {
    var p;
    if (o.do === 'build') return K[o.kind] ? price(o.kind, 1) : 0;
    if (o.do === 'raise') { p = post(m, L.team, o.place); return p && p.kind && o.level <= C.tiers.length ? price(p.kind, o.level) : 0; }
    if (o.do === 'better') return C.betterCost[o.level - 1] || 0;
    if (o.do === 'repair') return C.repair.cost;
    if (o.do === 'crew') return C.crew.cost[Math.min(m.crews[L.team].calls, C.crew.cost.length - 1)];
    if (o.do === 'feed' || o.do === 'rush') return C[o.do].cost;
    return o.do === 'send' && C.send[o.kind] ? C.send[o.kind].cost : 0;
  }
  function clean(raw) {   // an order from outside, made safe. null when it is nothing
    if (!raw || typeof raw !== 'object') return null;
    function whole(v, top) { return Number.isInteger(v) && v >= 0 && v <= top ? v : -1; }
    var o = { do: raw.do }, own = Object.prototype.hasOwnProperty;
    if (o.do === 'build' || o.do === 'raise' || o.do === 'sell') { if ((o.place = whole(raw.place, PLACES - 1)) < 0) return null; }
    if (o.do === 'build') { if (!own.call(K, raw.kind)) return null; o.kind = raw.kind; }
    if (o.do === 'raise' || o.do === 'better') { if ((o.level = whole(raw.level, 9)) < 1) return null; }
    if (o.do === 'better' || o.do === 'repair') { if ((o.id = whole(raw.id, 99)) < 0) return null; }
    if (o.do === 'better') { if (!own.call(C.better, raw.kind)) return null; o.kind = raw.kind; }
    if (o.do === 'send') { if ((o.lane = whole(raw.lane, 2)) < 0 || !own.call(C.send, raw.kind)) return null; o.kind = raw.kind; }
    if (o.do === 'strike' || o.do === 'feed' || o.do === 'ping') { if (!Number.isFinite(raw.x) || !Number.isFinite(raw.y)) return null; o.x = Math.max(0, Math.min(D.w, raw.x)); o.y = Math.max(0, Math.min(D.h, raw.y)); }
    if (o.do === 'ping') { if (D.pingOrder.indexOf(raw.kind) < 0 || raw.kind === 'help') return null; o.kind = raw.kind; }
    return ['build', 'raise', 'sell', 'better', 'repair', 'crew', 'strike', 'send', 'call', 'feed', 'rush', 'ping'].indexOf(o.do) >= 0 ? o : null;
  }
  function obey(m, L, raw) {   // carries an order out. Returns '' when it was done
    var o = clean(raw), why = o ? refuse(m, L, o) : 'no', p, e;
    if (why) return why;
    var cost = costOf(m, L, o);
    L.bekal -= cost; L.spent += cost;
    if (o.do === 'build') {
      p = post(m, L.team, o.place);
      p.kind = o.kind; p.level = 1; p.max = p.hp = health(o.kind, 1); p.paid = cost; p.ready = m.t + C.build; p.cd = 0; p.target = 0; p.beat = 0; p.hurtT = -99; p.fix = p.come = p.fixT = 0;
      L.built++;
    } else if (o.do === 'raise') {
      p = post(m, L.team, o.place); e = health(p.kind, o.level);
      p.hp += e - p.max; p.max = e; p.level = o.level; p.paid += cost;
    } else if (o.do === 'sell') {
      p = post(m, L.team, o.place); e = Math.round(p.paid * D.sellBack * (0.5 + 0.5 * p.hp / p.max));   // a tower about to fall is not worth much
      L.bekal += e; p.hp = 0; p.kind = ''; p.level = 0; p.free = m.t; p.target = 0; p.fix = p.come = 0;
    } else if (o.do === 'better') {
      e = mine(m, L.team, o.id); e.better = o.kind; e.betterN = o.level;
      if (o.kind === 'kukuh') { var full = whole(e); e.hp += full - e.max; e.max = full; }
    } else if (o.do === 'repair') { e = mine(m, L.team, o.id); e.fix = C.repair.last; e.come = route(e).time; e.fixT = m.t + C.repair.every; }
    else if (o.do === 'crew') { p = heart(m, L.team); e = m.crews[L.team]; e.act = 'go'; e.t = e.done = 0; e.shy = false; e.calls++; }
    else if (o.do === 'strike') {
      L.strikeCd = C.strike.cd;
      row(o.x, o.y).forEach(function (q) { S.zone(m, L, C.strike, 0, q.x, q.y); });
    } else if (o.do === 'send') L.send[o.lane] = o.kind;
    else if (o.do === 'call') { L.called = true; p = heart(m, L.team); }
    else if (o.do === 'feed') { L.feedCd = C.feed.cd; toss(m, L, o.x, o.y); }
    else if (o.do === 'rush') { L.rushCd = C.rush.cd; LC.MobaNight.rush(m, L); }
    else if (o.do === 'ping') { S.ping(m, L, o); return ''; }
    var at = o.do === 'better' || o.do === 'repair' ? mine(m, L.team, o.id) : p || o;
    S.emit(m, 'order', { team: L.team, who: L.id, do: o.do, kind: o.kind || '', level: o.level || 0, lane: o.lane === undefined ? at.lane === undefined ? -1 : at.lane : o.lane, on: at.id || 0, x: Math.round(at.x || 0), y: Math.round(at.y || 0) });
    if (o.do === 'call') m.heroes.forEach(function (h) { if (h.team === L.team && away(m, h)) { h.bridge = { t: m.t, yes: false, lift: 0 }; S.emit(m, 'offer', { who: h.id, team: h.team, last: C.call.answer }); } });
    return '';
  }
  // ------------------------------------------------------------------ Titian Pelangi. h.bridge: { t: when they were asked, yes: they come, lift: how long they are in the light }, or null
  function away(m, h) { return h.hp > 0 && dist(h, heart(m, h.team)) > C.call.near; }   // only whoever is up, and not home already
  function landing(h) { return M.mirror(C.call.at[h.seat % C.call.at.length], h.team); }
  // one step for a hero who was called. answer: 1 yes, -1 no, 0 nothing yet. True while they are in the light and can do nothing else
  function bridge(m, h, answer, dt) {
    var b = h.bridge, q = C.call, p;
    if (!b.yes) {
      if (answer > 0) { b.yes = true; S.emit(m, 'reply', { who: h.id, team: h.team, yes: true }); }
      else if (answer < 0 || m.t - b.t > q.answer + q.grace) { h.bridge = null; S.emit(m, 'reply', { who: h.id, team: h.team, yes: false, late: !(answer < 0) }); return false; }
      else return false;
    }
    if (!b.lift) {   // a leap or a grip comes to its end first
      if (h.dash || h.root > 0) return false;
      p = landing(h); b.x = p.x; b.y = p.y;
      h.effects = h.effects.filter(function (f) { return !/^(stun|slow|burn)$/.test(f.kind); }); S.afflict(m, h, 'aloft', q.lift + 0.1);
      S.emit(m, 'lift', { who: h.id, team: h.team, x: Math.round(h.x), y: Math.round(h.y), tx: p.x, ty: p.y });
      S.emit(m, 'arrive', { who: h.id, team: h.team, x: p.x, y: p.y });
    }
    h.wind = h.recall = h.tapT = h.vx = h.vy = 0; h.big = h.tapped = false; h.root = 0.1;   // nothing goes on meanwhile. The root also tells a guest's own screen to wait
    if (h.act !== 'stand') { h.act = 'stand'; h.actT = 0; }
    if ((b.lift += dt) < q.lift) return true;
    h.x = b.x; h.y = b.y; h.fx = h.team ? -1 : 1; h.fy = 0; h.root = 0; h.bridge = null; h.stay = m.t + 10;   // stay: a bot looks after the Tiang Seri for a while before it walks off again
    S.emit(m, 'landed', { who: h.id, team: h.team, x: h.x, y: h.y });
    return false;
  }
  // ------------------------------------------------------------------ Ketupat. m.food: { id, team, x, y, sx, sy: from where it was thrown, t, land, gone: when that happens }
  function toss(m, L, x, y) {   // the crowd in the stand that is nearest throws
    var F = C.feed, from = M.stands.map(function (r) { return { x: r[0] + r[2] / 2, y: r[1] + r[3] / 2 }; }).reduce(function (a, b) { return Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a; }), items = [];
    for (var k = 0; k < F.n; k++) {
      var turn = (k / F.n + (L.team ? 0.5 : 0)) * Math.PI * 2, p = M.destination(x + Math.cos(turn) * F.spread, y + Math.sin(turn) * F.spread * 0.8);
      items.push([m.foodN = m.foodN % 60000 + 1, Math.round(p.x), Math.round(p.y), Math.round((F.air[0] + k * 0.12 + dist(from, p) / F.air[1]) * 100) / 100]);
    }
    var e = { who: L.id, team: L.team, sx: Math.round(from.x), sy: Math.round(from.y), x: Math.round(x), y: Math.round(y), items: items };
    dish(m, e, m.t); S.emit(m, 'food', e);
  }
  function dish(m, e, t) {   // also for a guest, who hears of it a little later
    e.items.forEach(function (q) { m.food.push({ id: q[0], team: e.team, x: q[1], y: q[2], sx: e.sx, sy: e.sy, t: t, land: t + q[3], gone: t + q[3] + C.feed.stay, free: LC.MobaCommand.isLeader(e.who) ? undefined : true }); });
  }
  function eats(h, f) { return h.hp > 0 && (h.team !== f.team || h.hp <= h.max * C.feed.hurt); }   // a thief takes it even when he needs nothing
  function meals(m) {
    var F = C.feed, back = m.n & 1, n = m.heroes.length;
    if (!m.food.length) return;
    m.food = m.food.filter(function (f) {
      if (m.t < f.land) return true;
      for (var i = 0, best = null, d = F.r; i < n; i++) { var h = m.heroes[back ? n - 1 - i : i], q = dist(h, f); if (q < d && eats(h, f) && !S.effect(h, 'aloft')) { d = q; best = h; } }
      if (!best) return m.t < f.gone;
      var stolen = best.team !== f.team, got = S.mend(m, best, best.max * (stolen ? F.stolen : F.part), null);
      if (!stolen && !f.free && m.leaders.length) m.leaders[f.team].healed += got;   // free: nobody ordered it (moba-crowd.js)
      S.emit(m, 'eat', { who: best.id, food: f.id, team: f.team, stolen: stolen || undefined, amount: Math.round(got), x: f.x, y: f.y });
      return false;
    });
  }
  // the three circles of a strike lie along the lane where one is near, or side by side
  function row(x, y) {
    var best = null, ux = 1, uy = 0;
    for (var lane = 0; lane < 3; lane++) { var a = M.along(lane, x, y); if (!best || a.off < best.off) best = { off: a.off, d: a.d, lane: lane }; }
    if (best.off < 60) { var p = M.lanePoint(best.lane, best.d - 8), q = M.lanePoint(best.lane, best.d + 8), n = Math.hypot(q.x - p.x, q.y - p.y); if (n > 1) { ux = (q.x - p.x) / n; uy = (q.y - p.y) / n; } }
    return [0, -1, 1].map(function (k) { return { x: x + ux * k * C.strike.gap, y: y + uy * k * C.strike.gap }; });
  }

  // ------------------------------------------------------------------ what follows from the match
  function earn(m, L, n, what, at, own) { L.bekal += n; L.got += n; S.emit(m, 'earn', { who: L.id, team: L.team, amount: n, what: what, own: !!own, x: Math.round(at.x), y: Math.round(at.y) }); }
  function works(m, from, team) { return from && (from.team === team && (from.type === 'post' || from.type === 'leader' || from.type === 'guard') || from.home === team && from.rush > m.t) ? m.leaders[team] || null : null; }   // the Commander whose tower, gun or strike this is, or whose spirits rush
  function pay(m, l, from) {   // a laskar fell: on their own half it feeds the Commander there, and everywhere when it was the Commander's own work
    var L = m.leaders[1 - l.team], own = !!works(m, from, 1 - l.team);
    if (!L || !own && (l.x < D.w / 2) !== !L.team) return;
    L.stopped++; earn(m, L, Math.round((C.pay[l.kind] || C.pay.laskar) * (own ? C.pay.own : 1)), 'laskar', l, own);
  }
  function knocked(m, h, from, by) {   // a hero took the last blow from a Commander's work. by: the hero who gets the knockout for it, or null. Returns the Commander's id
    var L = works(m, from, 1 - h.team);
    if (!L) return 0;
    L.kos++; if (!by) L.solo++;
    earn(m, L, C.pay.hero, 'hero', h, true);
    return L.id;
  }
  function fell(m, p, from) {   // a built tower is broken
    var by = from && from.type === 'hero' ? from : null;
    if (by) { by.manik += C.wreck; by.earned += C.wreck; }
    S.emit(m, 'post', { post: p.id, team: p.team, kind: p.kind, lane: p.lane, x: p.x, y: p.y, by: from ? from.id : 0 });
    p.kind = ''; p.level = 0; p.target = 0; p.fix = p.come = 0; p.free = m.t + C.empty;
  }
  function helpers(m, team, lane) {   // who joins the wave that is leaving now
    var L = m.leaders[team], q = L && L.send[lane];
    if (!q) return [];
    L.send[lane] = '';
    return C.send[q].who;
  }
  function waiting(m) { return m.leaders.reduce(function (n, L) { return n + L.send.reduce(function (k, q) { return k + (q ? C.send[q].who.length : 0); }, 0); }, 0); }

  // ------------------------------------------------------------------ the step
  function stepPost(m, p, dt) {
    var q = K[p.kind], list, i, u, best = 1e9, pick = null, core = M.mirror(M.spots.core, p.team), n = p.level - 1;
    if (!q.harm || m.t < p.ready) return;
    p.cd -= dt * (1 + p.beat);
    if (p.cd > 0) return;
    list = S.near(p.x, p.y, q.range, 1 - p.team);
    for (i = 0; i < list.length; i++) {   // the one who has come furthest, laskar before heroes. A net goes to someone who is still quick
      u = list[i];
      if (u.seen === false) continue;
      var d = Math.hypot(u.x - core.x, u.y - core.y) + (u.type === 'hero' ? 2000 : 0) + (q.slow && S.effect(u, 'slow') ? 4000 : 0) - (u.id === p.target ? 40 : 0);
      if (d < best) { best = d; pick = u; }
    }
    if (!pick) { p.target = 0; p.cd = 0.1; return; }
    p.target = pick.id; p.cd = q.every;
    S.shoot(m, p, pick, p.kind, q.speed, q.harm[n], q.splash ? { splash: q.splash, slow: q.slow ? q.slow[n] : 0, slowFor: q.slowFor || 0 } : null);
  }
  function drums(m) {   // a Kentung makes everything of its side near it shoot faster. Two of them do not add up
    var beat = m.posts.filter(function (p) { return p.hp > 0 && p.kind === 'kentung' && m.t >= p.ready; });
    m.posts.concat(m.towers).forEach(function (e) {
      e.beat = 0;
      if (e.hp > 0) beat.forEach(function (p) { if (p !== e && p.team === e.team && Math.hypot(p.x - e.x, p.y - e.y) <= K.kentung.range) e.beat = Math.max(e.beat, K.kentung.beat[p.level - 1]); });
    });
  }
  // ------------------------------------------------------------------ getting well, and the gun that watches over it
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function spring(m, h) {   // the best Pancur of their own that they stand near, or null. Two of them do not add up
    var best = null;
    for (var i = 0; i < m.posts.length; i++) { var p = m.posts[i]; if (p.team === h.team && p.kind === 'pancur' && p.hp > 0 && m.t >= p.ready && dist(p, h) <= K.pancur.range && (!best || p.level > best.level)) best = p; }
    return best;
  }
  function bathing(h) { var f = M.mirror(M.spots.fountain, h.team); return Math.hypot(h.x - f.x, h.y - f.y) < D.fountain.r; }   // at the fountain
  function healing(m, h) { return h.hp > 0 && h.hp < h.max && (bathing(h) || !!spring(m, h)); }
  function flow(m, every) {   // the springs, a few times a second
    m.heroes.forEach(function (h) {
      var p = h.hp > 0 && h.hp < h.max && spring(m, h); if (!p) return;
      var q = K.pancur, got = Math.min(h.max - h.hp, h.max * q.heal[p.level - 1] * (m.t - h.hurtT < q.rest ? q.sore : 1) * every);
      h.hp += got; m.leaders[h.team].healed += got;
    });
  }
  // whom the gun would fire at now: { on, weak }. on: the one who hurt them, then the nearest hero, then the nearest laskar. weak: the least health among those in danger
  function threat(m, g) {
    var G = C.guard, pick = null, best = 1e9, weak = 1;
    m.heroes.forEach(function (h) {
      if (h.team !== g.team || !healing(m, h)) return;
      var list = S.near(h.x, h.y, G.near, 1 - g.team), share = h.hp / h.max;
      for (var i = 0; i < list.length; i++) {
        var u = list[i]; if (u.seen === false || dist(u, g) > G.range) continue;
        var d = dist(u, h) + (u.type === 'hero' ? 0 : 500) - (m.t - (h.hurtBy[u.id] === undefined ? -99 : h.hurtBy[u.id]) < G.last ? 1000 : 0) + share * 100 - (u.id === g.target ? 30 : 0);
        if (share < weak) weak = share;
        if (d < best) { best = d; pick = u; }
      }
    });
    return pick && { on: pick, weak: weak };
  }
  function pace(weak) { var G = C.guard; return G.rate[0] + (G.rate[1] - G.rate[0]) * Math.max(0, Math.min(1, (1 - weak) / (1 - G.low))); }   // balls a second: the less health they have, the faster
  function stepGuard(m, g, dt) {
    var G = C.guard, q;
    if ((g.cd -= dt) > 0) return;
    q = threat(m, g);
    if (!q) { g.target = 0; g.weak = 1; g.cd = 0.1; return; }
    g.target = q.on.id; g.weak = q.weak; g.cd = Math.max(0, g.cd + 1 / pace(q.weak));
    S.shoot(m, g, q.on, G.id, G.speed, G.dmg[0] + G.dmg[1] * m.t / 60);
  }
  function covered(m, h) {   // is this hero under the protection of its gun right now? For the bots of the other side
    var g = m.guards[h.team]; return !!g && dist(g, h) < C.guard.range + 60 && healing(m, h);
  }
  // The way that two villagers run from their house to a tower: along the lanes, never through trees or water. { pts, len, time }. The screen draws them on it, so rules and picture agree
  var HOUSE = [54, 366], GATE = [[100, 404], [172, 432]], ways = {};
  function route(e) {
    if (ways[e.id]) return ways[e.id];
    var x = e.team ? D.w - e.x : e.x, lane = e.tier === 'core' ? 1 : e.lane, pts = [HOUSE], from = [100, 354], a, b, len = 0;
    if (e.tier === 'core') pts.push(GATE[0], [104, 440]);
    else {
      if (lane) { pts = pts.concat(GATE); from = [190, 480]; if (lane === 2) { pts.push([184, 480]); from = [172, 560]; } }
      a = M.along(lane, from[0], from[1]).d; b = M.along(lane, x, e.y).d;
      [a].concat(M.lanes[lane].map(function (q) { return M.along(lane, q[0], q[1]).d; }).filter(function (d) { return d > a && d < b; }), Math.max(a, b)).forEach(function (d) { var q = M.lanePoint(lane, d); pts.push([q.x, q.y]); });
      pts.push([x + (x - pts[pts.length - 1][0] > 30 ? -26 : 0), e.y + 10]);
    }
    pts = pts.map(function (q) { var p = M.mirror(q, e.team); return [p.x, p.y]; });
    for (a = 1; a < pts.length; a++) len += Math.hypot(pts[a][0] - pts[a - 1][0], pts[a][1] - pts[a - 1][1]);
    return ways[e.id] = { pts: pts, len: len, time: len / C.repair.run };
  }
  // the orang kampung come from their house, hammer while no enemy is about, and go home when the armour stands
  function stepCrew(m, q, dt) {
    var W = C.crew, c = heart(m, q.team);
    if (!q.act) return;
    q.t += dt;
    if (q.act !== 'work') { if (q.t >= W.walk) { q.act = q.act === 'go' ? 'work' : ''; q.t = 0; } return; }
    if (m.n % 6 === 0 || q.t <= dt) q.shy = S.near(c.x, c.y, W.near, 1 - q.team).some(function (u) { return u.seen !== false; });
    if (q.shy || (q.done = Math.min(1, q.done + dt / W.work)) < 1) return;
    c.armour = Math.round(c.armourMax * W.part); m.leaders[q.team].fixed += c.armour;
    q.act = 'home'; q.t = 0;
    S.emit(m, 'armour', { tower: c.id, team: q.team, on: true, x: c.x, y: c.y, by: 0 });
  }
  function heal(m, e, dt) {
    if (!(e.fix > 0) || e.hp <= 0) return;
    if (e.come > 0) { e.come -= dt; return; }   // still on their way
    var got = Math.min(e.max - e.hp, e.max * C.repair.part / C.repair.last * Math.min(dt, e.fix));
    e.fix -= dt; e.hp += got; m.leaders[e.team].fixed += got;
  }
  function step(m, orders, dt) {
    if (!m.leaders.length) { meals(m); return; }   // the crowd throws food there too
    var i;
    for (i = 0; i < 2; i++) {
      var L = m.leaders[m.n & 1 ? 1 - i : i];
      if (m.t >= C.from) { var n = (C.income + C.behind * m.behind[L.team]) * dt; L.bekal += n; L.got += n; }
      L.strikeCd = Math.max(0, L.strikeCd - dt); L.feedCd = Math.max(0, L.feedCd - dt); L.rushCd = Math.max(0, L.rushCd - dt);
      if (orders && orders[L.team]) obey(m, L, orders[L.team]);
    }
    if (m.n % 15 === 0) drums(m);
    if (m.n % 6 === 0) flow(m, 6 * dt);
    meals(m);
    for (i = 0; i < 2; i++) stepCrew(m, m.crews[i], dt);
    for (i = 0; i < 2; i++) stepGuard(m, m.guards[m.n & 1 ? 1 - i : i], dt);
    for (i = 0; i < m.towers.length; i++) heal(m, m.towers[i], dt);
    for (i = 0; i < m.posts.length; i++) { var p = m.posts[m.n & 1 ? m.posts.length - 1 - i : i]; if (p.hp > 0) { heal(m, p, dt); stepPost(m, p, dt); } }
  }

  LC.MobaCommand = { wire: function (lent) { S = lent; }, setup: setup, step: step, pay: pay, knocked: knocked, route: route, fell: fell, helpers: helpers, waiting: waiting, range: range, boost: boost, whole: whole,
    leader: leader, post: post, mine: mine, heart: heart, away: away, bridge: bridge, place: place, price: price, cost: costOf, health: health, refuse: refuse, clean: clean, obey: obey, row: row,
    spring: spring, bathing: bathing, healing: healing, dish: dish, eats: eats, threat: threat, pace: pace, covered: covered,
    POST: POST, LEADER: LEADER, GUARD: GUARD, PLACES: PLACES, isGuard: function (id) { return id === GUARD || id === GUARD + 1; }, isPost: function (id) { return id >= POST && id < LEADER; }, isLeader: function (id) { return id === LEADER || id === LEADER + 1; } };
})(window.LC);
