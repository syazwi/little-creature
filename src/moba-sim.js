/* Lima Pendekar: the rules. Runs with a fixed step, uses only plain data in the match state, and never touches Phaser,
 * the page, sound, Math.random or the clock, so the same seed and inputs always give the same match.
 * State and input shapes: docs/gelanggang-moba.md, section 8. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, M = LC.MobaMap, C = LC.MobaCommand, Night = LC.MobaNight, Crowd = LC.MobaCrowd, Rise = LC.MobaRise, HR = 8, TAP = D.tap;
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
  function mates(h) { var H = h.mix ? null : D.heroes[h.kind]; return H && H.friends || null; }   // Sekawan: the three of whom one is on the field, h.who
  function spec(h) { var F; return h.mix ? LC.MobaOwn.spec(h.mix) : (F = D.heroes[h.kind].friends) ? F[h.who | 0] : D.heroes[h.kind]; }   // a hero of your own has numbers of its own
  function powerOf(e) { return e.type === 'hero' ? (at(spec(e).power, e.level) + e.gear.power) * (1 + Rise.up(e, 'power')) * brave(e) * (e.dark ? 1 + e.dark : 1) : e.power; }
  function brave(h) { var p = spec(h).passive.brave; return p && h.max ? 1 + p * (1 - clamp(h.hp / h.max, 0, 1)) : 1; }   // Hang Tuah hits harder the less health he has
  function maxOf(h) { return Math.round((at(spec(h).hp, h.level) + h.gear.hp) * (1 + Rise.up(h, 'hp'))); }   // full health
  function defenceOf(m, e) {
    if (e.type === 'hero') return at(spec(e).def, e.level) + e.gear.def + Rise.up(e, 'def') + (tigerOf(e) ? spec(e).tiger.def : 0) + (e.brace || 0);
    if (e.type === 'tower' || e.type === 'post') return (e.type === 'post' ? D.command : D.towers[e.tier]).def * (m.dusk ? D.dusk.def : 1);
    return e.type === 'beast' ? D.camps[e.kind].def || 0 : D.laskar[e.kind].def;
  }
  function sizeOf(e) { return e.type === 'hero' ? HR : (e.type === 'tower' ? D.towers[e.tier] : e.type === 'post' ? D.command : e.type === 'beast' ? D.camps[e.kind] : D.laskar[e.kind]).r; }
  // how close a middle must be for a blow of this range: big things can be hit from further away
  function reach(range, e) { return range + Math.max(0, sizeOf(e) - HR); }
  function effect(e, kind) {
    if (e.effects) for (var i = 0; i < e.effects.length; i++) if (e.effects[i].kind === kind) return e.effects[i];
    return null;
  }
  function afflict(m, e, kind, left, amount, extra) {
    if (!e.effects || e.hp <= 0) return;
    if (kind === 'slow' && effect(e, 'steady')) return;
    if (/^(tied|fear|charm)$/.test(kind) && e.type !== 'hero') kind = 'stun';   // for a laskar or a monster it is all the same
    if (/^(slow|stun|tied|fear|charm|mute)$/.test(kind) && (heavy(e) || effect(e, 'aloft'))) return;
    var f = effect(e, kind);
    if (!f) e.effects.push(f = { kind: kind, left: 0, amount: 0 });
    f.left = Math.max(f.left, left);
    f.amount = Math.max(f.amount, amount || 0);
    if (extra) for (var k in extra) f[k] = extra[k];
    if (kind === 'stun') {
      if (e.janji) { e.janji = null; e.root = 0; }
      e.wind = 0; e.recall = 0; e.dash = null;
      if (e.type === 'hero') emit(m, 'stun', { who: e.id, x: e.x, y: e.y });
    }
    if (kind === 'fear' || kind === 'charm') { e.wind = 0; e.recall = 0; e.dash = null; if (e.hold) e.hold = e.root = 0; emit(m, 'spooked', { who: e.id, how: kind, x: Math.round(e.x), y: Math.round(e.y) }); }
    if (kind === 'tied') { e.recall = 0; e.dash = null; emit(m, 'tied', { who: e.id, x: Math.round(e.x), y: Math.round(e.y), last: left }); }
  }
  function heavy(e) { return e.type === 'beast' && !!D.camps[e.kind].heavy || e.kind === 'giant'; }   // too big to stop or push
  // Pelita as Harimau Cahaya, the tiger of light: what the hero fights with meanwhile, or null
  function tigerOf(h) { return h.type === 'hero' && spec(h).tiger && effect(h, 'tiger') ? spec(h).tiger : null; }
  // u: at whom. At a tower it is always the plain range, or Belalang could stand where the tower does not reach
  function rangeOf(h, u) { var T = tigerOf(h); return T ? T.range : spec(h).range + (u && (u.type === 'tower' || u.type === 'post') ? 0 : Rise.up(h, 'range')); }
  function blowOf(h) { var T = tigerOf(h); return powerOf(h) * (T ? T.blow : 1); }   // what an attack does
  var FEET = /^(dash|leap|hop|step)$/;   // skills that need free feet
  function bound(h, slot) { return slot < 3 && !!effect(h, 'mute') || !!effect(h, 'tied') && (slot === 3 ? !!D.spells[h.spell].dash : slot >= 0 && FEET.test(skillOf(h, slot).shape)); }   // slot 3: the battle spell
  var FUSE = 5;   // in an input, this slot is no skill: it sets off barrels that lie there
  var LEAP = 4;   // the tiger's leap has a place of its own, so that a spark already on its way stays a spark
  var MATE = 10;   // and so has each skill of each friend, 3 for each: a durian in the air stays a durian, whoever is on the field when it lands
  function placeOf(h, slot) { return slot === 0 && tigerOf(h) ? LEAP : mates(h) ? MATE + h.who * 3 + slot : slot; }
  // the skill a button has now
  function skillOf(h, slot, part) { return keptSkill(h, slot === 0 && tigerOf(h) ? LEAP : slot, part); }
  // the skill of something that has begun: a shot, a zone, a dash
  // part: which move of a skill of three. Without it, the one that comes next
  function keptSkill(h, slot, part) {
    if (h.type === 'beast') return D.camps[h.kind].blows[slot];
    if (h.type === 'tower') return D.towerPowers[D.towers[h.tier].powers[slot]];
    if (h.type === 'leader') return D.command.strike;
    if (slot === LEAP) return spec(h).tiger.leap;
    var F = mates(h), sk = slot >= MATE && F ? F[Math.floor((slot - MATE) / 3)].skills[(slot - MATE) % 3] : spec(h).skills[slot];
    return sk.parts ? sk.parts[part === undefined ? h.stepOn === slot ? h.step : 0 : part] : sk;
  }
  // what the team has from the boss it beat, while it lasts
  var NO_BOON = {};
  function boonOf(m, team) { return m.t < m.cheer[team] && m.boon[team] && D.camps[m.boon[team]].boon || NO_BOON; }
  function castOf(h, e) { var T = h.type === 'hero' && spec(h).tiger; return keptSkill(h, T && e.skill === T.leap.id ? LEAP : e.as !== undefined && mates(h) ? MATE + e.as * 3 + e.slot : e.slot); }   // the skill a cast event speaks of
  // the place of the one skill among those of the friends that flies in a line (moba-wire.js has room for one)
  function songOf(h) { var F = mates(h), at = -1; if (F) F.forEach(function (f, i) { f.skills.forEach(function (sk, n) { if (sk.shape === 'bolt') at = MATE + i * 3 + n; }); }); return at; }
  function opened(h, slot) { return h.level >= D.unlock[slot]; }
  function cooldown(h, slot) { return slot === 3 ? D.spells[h.spell].cd : skillOf(h, slot).cd * (1 - h.gear.sooner); }   // 3 is the battle spell
  function damage(h, sk, m) { return h.type === 'beast' ? h.power * sk.part : h.type === 'tower' ? (sk.dmg[0] + sk.dmg[1] * m.t / 60) * (1 + C.boost(h, 'garang')) : h.type === 'leader' ? sk.dmg[0] + sk.dmg[1] * m.t / 60 : sk.dmg ? sk.dmg[0] + sk.dmg[1] * (h.level - 1) + sk.dmg[2] * powerOf(h) : 0; }

  // ------------------------------------------------------------------ who is near: a grid of 64 px cells, filled each step
  var cells = [], pools = [[], [], [], [], [], []], pool = 0, byId = new Map();
  for (var c = 0; c < GW * GH; c++) cells.push([]);
  function fill(m) {
    var i, u;
    for (i = 0; i < cells.length; i++) cells[i].length = 0;
    byId.clear();
    for (i = 0; i < m.heroes.length; i++) { u = m.heroes[i]; byId.set(u.id, u); if (u.hp > 0) put(u); }
    for (i = 0; i < m.laskar.length; i++) { u = m.laskar[i]; byId.set(u.id, u); if (u.hp > 0) put(u); }
    for (i = 0; i < m.camps.length; i++) { u = m.camps[i]; byId.set(u.id, u); if (u.hp > 0) put(u); }
    for (i = 0; i < m.towers.length; i++) { u = m.towers[i]; byId.set(u.id, u); }
    for (i = 0; i < m.posts.length; i++) { u = m.posts[i]; byId.set(u.id, u); }
    for (i = 0; i < m.leaders.length; i++) { u = m.leaders[i]; byId.set(u.id, u); }
    for (i = 0; i < m.guards.length; i++) { u = m.guards[i]; byId.set(u.id, u); }
  }
  function put(u) { cells[clamp(Math.floor(u.y / GC), 0, GH - 1) * GW + clamp(Math.floor(u.x / GC), 0, GW - 1)].push(u); }
  // living heroes and laskar of `team` whose middle is within r. Monsters are team 2. With `foes`, everyone but `team` and the spirits of its own half
  // Not in it: whoever has made himself stone (Jadi Batu). For everyone who looks for somebody to attack he is not there
  function near(x, y, r, team, foes) {
    var out = pools[pool = (pool + 1) % pools.length], q = r + 6;
    out.length = 0;
    var x0 = Math.max(0, Math.floor((x - q) / GC)), x1 = Math.min(GW - 1, Math.floor((x + q) / GC));
    var y0 = Math.max(0, Math.floor((y - q) / GC)), y1 = Math.min(GH - 1, Math.floor((y + q) / GC));
    for (var cy = y0; cy <= y1; cy++) for (var cx = x0; cx <= x1; cx++) {
      var list = cells[cy * GW + cx];
      for (var i = 0; i < list.length; i++) {
        var u = list[i], dx = u.x - x, dy = u.y - y;
        if (u.hp > 0 && !u.rock && (foes ? u.team !== team && u.home !== team : u.team === team) && dx * dx + dy * dy <= r * r) out.push(u);
      }
    }
    return out;
  }
  function find(m, id) {
    if (!id) return null;
    var u = byId.get(id);
    if (u) return u;
    return m.heroes.find(function (h) { return h.id === id; }) || m.towers.find(function (t) { return t.id === id; }) ||
      m.laskar.find(function (l) { return l.id === id; }) || m.camps.find(function (b) { return b.id === id; }) ||
      m.posts.find(function (p) { return p.id === id; }) || m.leaders.find(function (L) { return L.id === id; }) || m.guards.find(function (g) { return g.id === id; }) || null;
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
      nextWave: D.times.wave, waves: 0, lastId: 99, lastEvent: 0, firstKo: false, cheer: [0, 0], boon: ['', ''], boss: '', met: [], behind: [0, 0], short: [0, 0],
      heroes: [], laskar: [], towers: [], posts: [], leaders: [], guards: [], crews: [], camps: [], shots: [], zones: [], food: [], foodN: 0, crowd: [null, null], calls: 0, pings: [], events: [] };
    var count = [0, 0];
    (o.heroes || []).slice(0, 10).forEach(function (p, i) {
      var mix = LC.MobaOwn.clean(p.mix), kind = mix ? LC.MobaOwn.kind(mix) : D.heroes[p.kind] && D.heroes[p.kind].hp ? p.kind : 'badang', team = p.team ? 1 : 0, H = mix ? LC.MobaOwn.spec(mix) : D.heroes[kind];
      m.heroes.push({ id: i + 1, type: 'hero', team: team, kind: kind, mix: mix, look: LC.MobaOwn.style(p.aura), name: String(p.name || H.short).slice(0, 12),   // look: of the aura
        job: D.jobs[p.job] ? p.job : 'mid', bot: !!p.bot, seat: count[team]++, x: 0, y: 0, vx: 0, vy: 0, fx: team ? -1 : 1, fy: 0,
        hp: Math.round(H.hp[0]), max: Math.round(H.hp[0]), shield: 0, shieldLeft: 0, level: 1, xp: 0, manik: D.start,
        spirit: 0, spiritBy: {}, rises: 0, rise: null, riseOff: false, act: 'stand', actT: 0, aimX: 0, aimY: 0, cds: [0, 0, 0], step: 0, stepOn: 0, stepT: 0, stepCd: 0, atkCd: 0, wind: 0, windOn: 0, count: 0, tapT: 0, tapped: false, heat: 0, charge: 0, big: false, woven: false, root: 0, dash: null, lock: 0,
        effects: [], recall: 0, bridge: null, stay: 0, back: 0, kos: 0, falls: 0, helps: 0, earned: 0, items: [], tiers: [], streak: 0, best: 0, run: null, most: 0, slump: 0, razed: 0, dealt: 0,
        fightT: -99, hurtT: -99, hitHeroT: -99, hitHero: 0, hurtBy: {}, recap: {}, loud: -99, bush: 0, seen: true, aid: {}, mended: 0,
        spell: D.spellOrder.indexOf(p.spell) >= 0 ? p.spell : H.spell, spellCd: 0, gear: gearOf([], []), guardT: 0, pingT: 0, taken: 0, held: 0, lasts: 0, camps: 0,
        who: 0, swapCd: 0, bench: [[0, 0], [0, 0], [0, 0]], trio: 0, join: 0 });   // Sekawan: who is on the field, and how long the skills of the others still need. trio: until when all three fight, and how much the other two add
      home(m.heroes[i]);
    });
    [0, 1].forEach(function (team) {
      M.towerSpots(team).forEach(function (s) {
        m.towers.push({ id: 11 + m.towers.length, type: 'tower', team: team, lane: s.lane, tier: s.tier, x: s.x, y: s.y,
          hp: D.towers[s.tier].hp, max: D.towers[s.tier].hp, target: 0, cd: 0, ramp: 0, escort: false, held: true, warn: 0, powerCd: D.towerPowers.first, turn: 0, better: '', betterN: 0, beat: 0, hurtT: -99, fix: 0, come: 0, fixT: 0,
          armour: s.tier === 'core' ? D.towers.core.armour.hp : 0, armourMax: s.tier === 'core' ? D.towers.core.armour.hp : 0, safe: 0, room: 1e9, roomT: 0 });
      });
    });
    M.camps.concat([{ kind: D.bosses[0] }, { kind: 'gergasi' }]).forEach(function (c, n) {   // which boss it is, is decided when it is on its way
      var C = D.camps[c.kind], p = C.court === undefined ? c : M.court.rings[C.court];
      for (var j = 0; j < C.count; j++) {
        var x = p.x + (C.count > 1 ? (j ? 13 : -13) : 0);
        m.camps.push({ id: ++m.lastId, type: 'beast', team: 2, kind: c.kind, camp: n, x: x, y: p.y, hx: x, hy: p.y, fx: x < 800 ? 1 : -1, hp: 0, max: C.hp, power: C.power,
          act: 'stand', actT: 0, asleep: false, back: C.first, warned: false, target: 0, cd: 0, wind: 0, homeward: false, hurtT: -99, effects: [], turn: 0, off: false, jump: null });
      }
    });
    Night.setup(m);
    if (o.leaders) C.setup(m, o.leaders);   // without them it is the match as it was
    emit(m, 'start', {});
    fill(m);
    return m;
  }
  // ------------------------------------------------------------------ items, battle spells and pings
  // items: which ones a hero has. tiers: the level of each, 1 to 3
  function gearOf(items, tiers) {   // what they add up to
    var g = { hp: 0, power: 0, def: 0, speed: 0, rate: 0, drain: 0, sooner: 0, mend: 0, thorns: 0, pierce: 0 };
    items.forEach(function (id, i) { var q = D.items[id].gear; for (var k in q) g[k] += q[k][tiers[i] - 1]; });
    return g;
  }
  function refit(h) {
    var before = h.max;
    h.gear = gearOf(h.items, h.tiers);
    h.max = maxOf(h);
    if (h.hp > 0) h.hp = Math.min(h.max, h.hp + Math.max(0, h.max - before));
  }
  function places(h) { return D.places.filter(function (level) { return h.level >= level; }).length; }
  function tierOf(h, id) { var n = h.items.indexOf(id); return n < 0 ? 0 : h.tiers[n]; }   // 0: not bought yet
  function price(id, tier) { return Math.round(D.items[id].cost * D.tiers[tier - 1] / 10) * 10; }   // of that level alone
  function paid(id, tier) { for (var n = 0; tier > 0; tier--) n += price(id, tier); return n; }
  // the same button buys an item and makes it better
  function allowed(h, id) { var t = tierOf(h, id); return D.itemOrder.indexOf(id) >= 0 && t < D.tiers.length && (t > 0 || h.items.length < places(h)); }
  function canBuy(h, id) { return allowed(h, id) && h.manik >= price(id, tierOf(h, id) + 1); }
  function nextItem(h) {   // the suggestion: a new item, or a better one of yours
    var list = h.items.concat(spec(h).build.concat(D.itemOrder).filter(function (id, i, all) { return h.items.indexOf(id) < 0 && all.indexOf(id) === i; })).slice(0, places(h));
    var q = D.wishes.find(function (w) { return list[w[0]] && tierOf(h, list[w[0]]) < w[1]; });
    return q ? list[q[0]] : '';
  }
  function worth(h, id) { return Math.round(paid(id, tierOf(h, id)) * D.sellBack); }
  function shop(m, h, input) {   // anywhere, alive or waiting. tier: the level that was meant, so that a double tap over a slow line does not buy twice
    var n = h.items.indexOf(input.sell), t = tierOf(h, input.buy) + 1;
    if (input.sell && n >= 0) { h.manik += worth(h, input.sell); h.items.splice(n, 1); h.tiers.splice(n, 1); refit(h); emit(m, 'sell', { who: h.id, item: input.sell }); }
    if (input.buy && canBuy(h, input.buy) && (!input.tier || input.tier === t)) {
      h.manik -= price(input.buy, t);
      if (t > 1) h.tiers[h.items.indexOf(input.buy)] = t; else { h.items.push(input.buy); h.tiers.push(1); }
      refit(h); emit(m, 'buy', { who: h.id, item: input.buy, tier: t });
    }
  }
  function ping(m, h, p) {
    if (m.t < h.pingT) return;
    var ring = M.court.rings[2], x = p.kind === 'giant' ? ring.x : p.kind === 'help' && h.hp > 0 ? h.x : p.x, y = p.kind === 'giant' ? ring.y : p.kind === 'help' && h.hp > 0 ? h.y : p.y;
    h.pingT = m.t + D.ping.every;
    m.pings = m.pings.filter(function (q) { return q.by !== h.id; });   // a new one takes the place of your last
    m.pings.push({ id: ++m.lastId, kind: p.kind, team: h.team, by: h.id, x: Math.round(x), y: Math.round(y), t: m.t });
    emit(m, 'ping', { who: h.id, team: h.team, kind: p.kind, x: Math.round(x), y: Math.round(y) });
  }
  // The team keeps its passive boon. Each hero also has one cast before the same timer runs out.
  function awardBoss(m, team, kind, until) {
    m.cheer[team] = until;
    m.boon[team] = kind;
    m.heroes.forEach(function (h) { if (h.team === team) h.bossSpent = false; });
  }
  function bossPower(m, h) {
    return h && !h.bossSpent && m.t < m.cheer[h.team] && D.bossPowers[m.boon[h.team]] || null;
  }
  function powerTargets(m, h, p) {
    return m.heroes.filter(function (u) {
      if (u.hp <= 0 || (p.r ? dist(h, u) > p.r : u !== h)) return false;
      if (p.enemy) return targetable(m, u, h.team);
      return u.team === h.team && (!p.heal || u.hp < u.max);
    });
  }
  function useBossPower(m, h) {
    var p = bossPower(m, h);
    if (!p || h.hp <= 0 || h.root || h.dash || effect(h, 'mute') || effect(h, 'aloft')) return;
    var targets = powerTargets(m, h, p);
    if (!targets.length) return;   // no enemy in range, or nobody needs healing
    h.bossSpent = true;
    h.recall = 0;
    emit(m, 'bossCast', { who: h.id, kind: m.boon[h.team], x: Math.round(h.x), y: Math.round(h.y) });
    targets.forEach(function (u) {
      if (p.shield) cover(m, u, p.shield * u.max, p.last, h);
      if (p.heal) mend(m, u, p.heal * u.max, h);
      if (p.fury) fury(m, u, p, p.last);
      if (p.run) {
        u.effects = u.effects.filter(function (f) { return f.kind !== 'slow'; });
        afflict(m, u, 'steady', p.last); afflict(m, u, 'run', p.last, p.run);
      }
      if (p.enemy) {
        afflict(m, u, p.enemy, p.last, (p.part || 0) * u.max, { by: h.id });
        h.fightT = u.fightT = m.t;
        if (p.enemy !== 'burn') h.held += p.last * 0.8;
      }
    });
  }

  function useSpell(m, h, input) {
    var sp = D.spells[h.spell];
    if (sp.heal && h.hp >= h.max) { emit(m, 'none', { who: h.id, slot: 3 }); return; }   // nothing to heal: not spent
    var x = input.x || input.y ? input.x : h.fx, y = input.x || input.y ? input.y : h.fy, d = Math.hypot(x, y) || 1;
    h.spellCd = sp.cd; h.recall = 0;
    var e = emit(m, 'spell', { who: h.id, spell: h.spell, x: Math.round(h.x), y: Math.round(h.y), ax: x / d, ay: y / d });
    if (sp.heal) mend(m, h, at(sp.heal, h.level), null);
    if (sp.fast) afflict(m, h, 'run', sp.last, sp.fast);
    if (sp.dash) {
      h.wind = 0; h.fx = x / d; h.fy = y / d;
      if (vault(m, h, sp, undefined, undefined, h.fx, h.fy)) { e.tx = Math.round(h.dash.tx); e.ty = Math.round(h.dash.ty); }   // trees, a stand or a pillar in the way: over them
      else h.dash = { x: h.fx * sp.dash / sp.time, y: h.fy * sp.dash / sp.time, left: sp.time };
    }
  }

  function home(h) {
    var f = M.mirror(M.spots.fountain, h.team);
    h.x = f.x + (h.team ? -1 : 1) * ((h.seat % 2) * 16 - 4);
    h.y = f.y + (h.seat - 2) * 15;
    h.fx = h.team ? -1 : 1; h.fy = 0;
  }

  // ------------------------------------------------------------------ harm, and what follows from it
  // The Tiang Seri. What is left of a blow: there is only so much that it can lose in a second
  function spare(m, e, amount) {
    var L = D.towers.core.limit, most = (e.armour > 0 ? e.armourMax : e.max) * (L.part[0] + (L.part[1] - L.part[0]) * clamp((m.t - L.from) / (L.to - L.from), 0, 1));
    e.room = Math.min(most / 2, e.room + (m.t - e.roomT) * most); e.roomT = m.t;
    amount = Math.min(amount * (1 + D.towers.core.tire * Math.max(0, m.t - D.times.dusk) / 60), e.room); e.room -= amount;
    return amount;
  }
  function strip(m, e, amount, from) {   // its armour takes the blow. What is too much for it does not go through
    e.armour = Math.max(0, e.armour - amount);
    if (e.armour > 0) return;
    e.safe = m.t + D.towers.core.armour.fall; e.room = 0;
    emit(m, 'armour', { tower: e.id, team: e.team, on: false, x: e.x, y: e.y, by: from ? from.id : 0 });
  }
  function life(t) { return t.hp + (t.armour || 0); }   // all that still has to be broken
  // The one place where health goes down. what: attack, a skill's id, laskar, tower or burn
  function hurt(m, e, amount, from, what, hits, big) {   // hits: shown as so many quick ones. big: a finishing blow
    if (!(amount > 0) || e.hp <= 0 || m.phase === 'done') return 0;
    var hero = e.type === 'hero', byHero = from && from.type === 'hero';
    if (hero && effect(e, 'aloft') || from && e.home === from.team) return 0;   // the spirits of the night are friends of their own half
    if (hero && what !== 'burn' && effect(e, 'parry')) {   // Patah Serangan: he turns the blow away, and it counts for the answer
      e.parried = (e.parried || 0) + 1; e.fightT = m.t;
      if (m.t - (e.parryT || -9) > 0.12) { e.parryT = m.t; emit(m, 'parried', { who: e.id, from: from ? from.id : 0, x: Math.round(e.x), y: Math.round(e.y) }); }
      return 0;
    }
    var doom = hero && from && from.type === 'leader' && e.hp <= e.max * D.command.strike.finish;   // a Commander's strike on someone who is nearly beaten: neither shield nor armour helps
    if (byHero) amount *= 1 + (boonOf(m, from.team).hit || 0);
    if (byHero && what !== 'burn' && spec(from).passive.tide && effect(e, 'slow')) amount *= 1 + spec(from).passive.tide;   // Air Pasang: slowed ones feel more of the little naga
    var curse = hero && effect(e, 'cursed'); if (curse) amount *= 1 + curse.amount;   // and a cursed one more of everybody
    if (hero) amount *= 1 - (boonOf(m, e.team).guard || 0);
    if (e.type === 'beast' && byHero) rouse(m, e, from);
    if (e.type === 'tower') {
      if (guarded(m, e) || m.t < e.safe) return 0;
      if (byHero && !e.escort) amount *= e.held ? D.alone : D.open;
      if (e.tier !== 'core') amount *= 1 + D.times.crumble * Math.max(0, m.t - D.times.last) / 60;   // the last night
    }
    if (byHero && from.rises && (e.type === 'tower' || e.type === 'post')) amount /= edge(from);
    if (e.type === 'laskar' && from && from.type === 'tower') amount *= D.laskar[e.kind].brace || 1;
    if (hero && from && from.type === 'post') amount *= D.command.heroes;
    if (hero) {
      var skin = spec(e).passive;
      if (skin.after && what !== 'burn' && !doom && m.t - e.hurtT >= skin.after) { amount *= skin.part; emit(m, 'skin', { who: e.id, x: e.x, y: e.y }); }
      if (what !== 'burn') e.hurtT = m.t;
      if (from && from.team === 1 - e.team) e.enemyHit = m.t;
      e.fightT = m.t;
      if (e.recall) { e.recall = 0; emit(m, 'recallStop', { who: e.id }); }
    }
    if (what !== 'burn') amount = amount * 100 / (100 + defenceOf(m, e) * (hero && byHero ? 1 - from.gear.pierce : 1));
    if (e.tier === 'core' && !((amount = spare(m, e, amount)) > 0)) { e.hurtT = m.t; return 0; }
    if (doom) { e.shield = 0; amount = e.hp; }
    var full = amount, stands = hero && !!effect(e, 'setia');   // Sumpah Setia: nothing takes the last of his health
    if (hero && e.shield > 0) { var soak = Math.min(e.shield, amount); e.shield -= soak; amount -= soak; }
    if (e.armour > 0) strip(m, e, amount, from); else e.hp = Math.max(stands ? Math.min(1, e.hp) : 0, e.hp - amount);
    if (!hero) e.hurtT = m.t;
    if (from && (from.type === 'post' || from.type === 'leader')) m.leaders[from.team].harm += full;
    if (byHero) {
      from.fightT = m.t;
      if (hero) {
        e.hurtBy[from.id] = m.t;
        from.hitHeroT = m.t; from.hitHero = e.id;
        from.dealt += full;
        if (from !== e) Rise.fought(m, e, from, full);
        if (from.gear.drain) mend(m, from, full * from.gear.drain, null);
      }
      var drain = effect(from, 'drain');
      if (drain) mend(m, from, full * drain.amount, null);
    }
    if (hero) {
      e.taken += full;
      var kin = spec(e).passive.rescue;   // Setia Kawan: the other two pull whoever is down back up
      if (kin && e.hp > 0 && e.hp < e.max * kin.below && m.t >= (e.kinT || 0)) { e.kinT = m.t + kin.every; cover(m, e, kin.shield[0] + kin.shield[1] * (e.level - 1), kin.last, e); afflict(m, e, 'haste', kin.last, kin.haste); emit(m, 'rescued', { who: e.id, x: Math.round(e.x), y: Math.round(e.y) }); }
      var gi = e.items.length && e.hp > 0 && m.t >= e.guardT ? e.items.findIndex(function (id) { return D.items[id].guard; }) : -1, guard = gi >= 0 && D.items[e.items[gi]].guard;
      if (guard && e.hp < e.max * guard.below) {
        e.guardT = m.t + guard.every; e.shield = Math.max(e.shield, guard.shield[e.tiers[gi] - 1]); e.shieldLeft = Math.max(e.shieldLeft, guard.last);
        emit(m, 'guard', { who: e.id, x: Math.round(e.x), y: Math.round(e.y) });
      }
      var key = (from ? from.type === 'hero' ? from.id : from.type === 'beast' || from.kind === 'giant' ? from.kind : from.type : 0) + ':' + what, r = e.recap[key] || (e.recap[key] = { amount: 0, t: 0 });
      if (m.t - r.t > D.times.assist) r.amount = 0;
      r.amount += full; r.t = m.t;
    }
    if (hero || byHero) {
      var seen = emit(m, 'hit', { target: e.id, from: from ? from.id : 0, x: Math.round(e.x), y: Math.round(e.y), amount: Math.round(full), what: what });
      if (hits > 1) seen.hits = hits;
      if (big) seen.big = true;
      if (doom) seen.doom = true;
    }
    var bite = hero && byHero && what === 'attack' && e.hp > 0 && boonOf(m, from.team).venom;
    if (bite) afflict(m, e, 'burn', bite[1], e.max * bite[0], { by: from.id });
    var grip = hero && byHero && what === 'attack' && e.hp > 0 && boonOf(m, from.team).grip;
    if (grip) afflict(m, e, 'slow', grip[1], grip[0]);
    if (e.hp <= 0) fall(m, e, from, what);
    else if (hero && byHero && what === 'attack' && e.gear.thorns) hurt(m, from, full * e.gear.thorns, e, 'duri');   // Baju Landak pricks back
    return full;
  }
  function mend(m, h, amount, by) {   // health goes up, from a friend or from yourself
    var got = Math.min(amount, h.max - h.hp);
    if (h.hp <= 0 || !(got > 0)) return 0;
    h.hp += got;
    if (by) { by.mended += got; if (by !== h) { h.aid[by.id] = m.t; Rise.helped(m, by, h, got); } }
    if (got >= 1) emit(m, 'heal', { who: h.id, by: by ? by.id : h.id, x: Math.round(h.x), y: Math.round(h.y), amount: Math.round(got) });
    return got;
  }
  function cover(m, h, amount, last, by) {   // a shield never replaces a bigger one
    h.shield = Math.max(h.shield, amount); h.shieldLeft = Math.max(h.shieldLeft, last);
    if (by !== h) h.aid[by.id] = m.t;
  }
  function pay(h, manik) { h.manik += manik; h.earned += manik; }   // earned: all of it in this match, spent or not (mvp below). What a sold item gives back is not earned
  function gain(m, h, xp, manik) {
    var more = 1 + m.short[h.team];
    xp *= more; pay(h, manik * more);
    if (h.level >= 10) return;
    h.xp += xp;
    while (h.level < 10 && h.xp >= D.xp[h.level]) {
      var before = h.max;
      h.level++;
      h.max = maxOf(h);
      if (h.hp > 0) h.hp += h.max - before;
      emit(m, 'level', { who: h.id, level: h.level });
    }
  }
  function fall(m, e, from, what) {
    var enemy = 1 - e.team;
    if (e.type === 'post') return C.fell(m, e, from);
    if (e.type === 'laskar') {
      C.pay(m, e, from);
      var sharers = m.heroes.filter(function (h) { return h.team === enemy && h.hp > 0 && dist(h, e) <= D.share; });
      var part = (sharers.length > 1 ? D.sharePart : 1) * (D.laskar[e.kind].worth || 1);
      sharers.forEach(function (h) { gain(m, h, D.laskarPay.xp * part, D.laskarPay.manik * part); });
      if (from && from.type === 'hero') {
        pay(from, D.laskarPay.last); from.lasts++;
        emit(m, 'last', { who: from.id, x: Math.round(e.x), y: Math.round(e.y), manik: D.laskarPay.last + (sharers.includes(from) ? D.laskarPay.manik * part * (1 + m.short[enemy]) : 0) });
      }
      return;
    }
    if (e.type === 'beast') { if (e.home === undefined) cleared(m, e, from); else Night.beaten(m, e, from); return; }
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
    // healing or shielding the finisher counts as helping
    if (by) m.heroes.forEach(function (h) { if (h !== by && by.aid[h.id] !== undefined && m.t - by.aid[h.id] <= D.times.assist && !helped.includes(h)) helped.push(h); });
    var helpers = helped.filter(function (h) { return h !== by; });
    if (by) {
      var worth = Math.max(0.5, 1 - 0.25 * e.slump), xp = (K.xp + K.xpLevel * e.level) / (helpers.length + 1);
      by.kos++; by.streak++; by.slump = 0; by.best = Math.max(by.best, by.streak);
      by.run = { t: m.t, who: by.run && m.t - by.run.t <= K.again && by.run.who.length < K.run ? by.run.who.concat(e.id) : [e.id] }; by.most = Math.max(by.most, by.run.who.length);
      var extra = K.runPay * (by.run.who.length - 1);   // nothing for the first one   // one soon after the other
      gain(m, by, xp, K.finish * worth + (helpers.length ? 0 : K.share * worth) + (e.streak >= K.streak ? K.streakPay : 0) + extra);
      helpers.forEach(function (h) { h.helps++; h.slump = 0; gain(m, h, xp, K.share * worth / helpers.length); });
    }
    var chief = C.knocked(m, e, from, by);
    var recap = Object.keys(e.recap).filter(function (k) { return m.t - e.recap[k].t <= D.times.assist; })
      .map(function (k) { return { from: k.split(':')[0], what: k.split(':')[1], amount: Math.round(e.recap[k].amount) }; })
      .sort(function (a, b) { return b.amount - a.amount; }).slice(0, 3);
    emit(m, 'ko', { who: e.id, by: by ? by.id : 0, chief: chief, what: what, helps: helpers.map(function (h) { return h.id; }), x: Math.round(e.x), y: Math.round(e.y),
      first: !!by && !m.firstKo, streak: by ? by.streak : 0, ended: e.streak >= K.streak, run: by && by.run.who.length > 1 ? by.run.who : undefined, bonus: extra ? Math.round(extra * (1 + m.short[by.team])) : undefined, court: M.inCourt(e.x, e.y), recap: recap });
    if (by) m.firstKo = true;
    e.falls++; e.slump++; e.streak = 0;
    e.hp = 0; e.shield = e.shieldLeft = 0; e.effects = []; e.rock = false; e.wind = e.root = e.recall = e.heat = e.charge = e.tapT = 0; e.big = false; e.dash = e.bridge = e.janji = null; e.lock = 0; e.trio = 0;
    e.act = 'ko'; e.actT = 0; e.vx = e.vy = 0; e.hurtBy = {}; e.aid = {}; endSteps(e);
    e.back = m.t + K.back + K.backLevel * e.level + K.late * Math.max(0, m.t - D.times.group) / 60;
    Rise.down(m, e);
  }
  function finish(m, winner, reason) {
    if (m.phase === 'done') return;
    m.phase = 'done'; m.winner = winner; m.reason = reason;
    emit(m, 'end', { winner: winner, reason: reason });
  }
  function kos(m, team) { return m.heroes.reduce(function (n, h) { return n + (h.team === team ? h.kos : 0); }, m.leaders[team] ? m.leaders[team].solo : 0); }   // of a whole team

  // ------------------------------------------------------------------ what a player may ask for
  function num(v) { return Number.isFinite(v) ? clamp(v, -1, 1) : 0; }
  var IDLE = { x: 0, y: 0, attack: false, taps: 0, target: 0, cast: null, recall: false, spell: false, buy: '', sell: '', ping: null, rise: null, answer: 0, swap: 0 };
  function clean(raw) {
    if (!raw || typeof raw !== 'object') return IDLE;
    var x = num(raw.x), y = num(raw.y), d = Math.hypot(x, y), c = raw.cast, cast = null, p = raw.ping, ping = null;
    if (d > 1) { x /= d; y /= d; }
    if (c && typeof c === 'object' && (c.slot === 0 || c.slot === 1 || c.slot === 2 || c.slot === FUSE)) {
      var ax = num(c.ax), ay = num(c.ay), n = Math.hypot(ax, ay);
      if (n > 1) { ax /= n; ay /= n; }
      var chosen = c.target === undefined ? 0 : Number.isInteger(c.target) && c.target >= 0 ? c.target : -1;
      cast = { slot: c.slot, ax: ax, ay: ay, target: chosen, press: Number.isInteger(c.press) ? c.press : 0 };
    }
    if (p && typeof p === 'object' && D.pingOrder.indexOf(p.kind) >= 0 && Number.isFinite(p.x) && Number.isFinite(p.y)) ping = { kind: p.kind, x: clamp(p.x, 0, D.w), y: clamp(p.y, 0, D.h) };
    return { x: d < 0.12 ? 0 : x, y: d < 0.12 ? 0 : y, attack: raw.attack === true, taps: Number.isInteger(raw.taps) ? clamp(raw.taps, 0, 3) : 0, cast: cast, recall: raw.recall === true, spell: raw.spell === true, bossPower: raw.bossPower === true, ping: ping,
      buy: typeof raw.buy === 'string' ? raw.buy : '', sell: typeof raw.sell === 'string' ? raw.sell : '', tier: Number.isInteger(raw.tier) ? raw.tier : 0, rise: Rise.clean(raw.rise), answer: raw.answer === 1 || raw.answer === -1 ? raw.answer : 0, swap: raw.swap === 1 || raw.swap === 2 || raw.swap === 3 ? raw.swap : 0,
      target: Number.isInteger(raw.target) && raw.target > 0 ? raw.target : 0, stop: raw.stop === true };
  }

  // ------------------------------------------------------------------ attacking
  function targetable(m, e, team) { return !!e && e.type !== 'guard' && e.type !== 'leader' && e.team !== team && e.home !== team && e.hp > 0 && !(e.type === 'tower' && guarded(m, e)) && !(e.type === 'hero' && (!e.seen || e.rock)); }
  // the order from the plan: locked, weakest hero, a laskar this hit finishes, weakest laskar, monster, tower, core
  function pickTarget(m, h, extra) {
    var range = rangeOf(h) + (extra || 0), locked = find(m, h.lock), hero = null, dying = null, weak = null, beast = null, hit = blowOf(h) * lightness(h);
    if (targetable(m, locked, h.team) && dist(h, locked) <= reach(rangeOf(h, locked) + (extra || 0), locked)) return locked;
    var list = near(h.x, h.y, range + 12, h.team, true);
    function first(u, best, by) { return !best || by < 0 || by === 0 && dist(h, u) < dist(h, best); }   // equal: the nearer one. near() goes from left to right, so without this the two sides would choose differently
    for (var i = 0; i < list.length; i++) {
      var u = list[i];
      if (dist(h, u) > (u.type === 'beast' ? reach(range, u) : range)) continue;
      if (u.type === 'hero') { if (u.seen && first(u, hero, hero && u.hp - hero.hp)) hero = u; }
      else if (u.type === 'beast') { if (!(extra && u.asleep) && first(u, beast, beast && u.hp - beast.hp)) beast = u; }   // nobody walks up to the sleeping Gergasi by accident
      else {
        if (u.hp <= hit && first(u, dying, dying && dying.hp - u.hp)) dying = u;
        if (first(u, weak, weak && u.hp - weak.hp)) weak = u;
      }
    }
    if (hero || dying || weak || beast) return hero || dying || weak || beast;
    range = rangeOf(h, m.towers[0]) + (extra || 0);
    for (i = 0; i < m.towers.length; i++) { u = m.towers[i]; if (targetable(m, u, h.team) && dist(h, u) <= reach(range, u)) return u; }
    for (i = 0; i < m.posts.length; i++) { u = m.posts[i]; if (u.team !== h.team && u.hp > 0 && dist(h, u) <= reach(range, u)) return u; }
    return null;
  }
  function shoot(m, from, target, kind, speed, amount, extra) {
    var s = { id: ++m.lastId, kind: kind, team: from.team, by: from.id, x: from.x, y: from.y, tx: target.x, ty: target.y,
      target: target.id, speed: speed, amount: amount };
    if (extra) for (var k in extra) s[k] = extra[k];
    m.shots.push(s);
  }
  // Tapping: the faster the taps, the higher the tempo (0 to 1), and the quicker the blows. Each is a little lighter then, so that
  // the tempo is worth the same to everyone, whatever they bought. After some blows in a row comes a finishing blow
  function tempoOf(h) { return clamp((h.heat - TAP.from) / (1 - TAP.from), 0, 1); }
  // (the blow between two moves of a skill comes as quickly for everyone, so it keeps its full weight)
  function lightness(h) { var T = h.woven ? 0 : tempoOf(h), q = quickness(h); return T ? (1 + TAP.gain * T) * q / (q + TAP.rate * T) : 1; }
  function quickHits(h) { var T = tempoOf(h); return T >= TAP.three ? 3 : T >= TAP.two ? 2 : 1; }
  function tapping(h, taps, dt) {
    h.heat = h.heat > 0.01 ? h.heat * Math.exp(-dt / TAP.fade) : 0;
    h.tapT = Math.max(0, h.tapT - dt);
    if (taps) { h.tapT = TAP.keep; h.heat = Math.min(TAP.most, h.heat + TAP.add * taps); }
    if (h.charge && !tempoOf(h)) h.charge = Math.max(0, h.charge - TAP.drain * dt);
  }
  function strike(m, h, target) {   // the wind-up is over: the blow lands, or the dart leaves
    var H = spec(h), T = tigerOf(h), extra = null, p = H.passive, power = blowOf(h) * lightness(h), big = h.big, hits = big ? 1 : quickHits(h);
    h.woven = false;
    if (big) { power *= TAP.big; h.big = false; h.charge = 0; } else h.charge = Math.min(TAP.need, h.charge + tempoOf(h));
    if (p.more && m.t - h.loud > 4) h.count = 0;
    var lurk = effect(h, 'ambush'); if (lurk) { power *= 1 + lurk.amount; h.effects = h.effects.filter(function (f) { return f.kind !== 'ambush' && f.kind !== 'hidden'; }); }   // Larut: the blow out of the shadow
    h.count++; h.loud = m.t;
    if (p.every && h.count % p.every === 0) { if (p.more) power *= 1 + p.more; else if (p.splash) extra = { splash: p.splash, spread: p.spread }; else if (p.daze) extra = { stun: p.daze }; else if (p.bloom) bloom(m, h, p); else extra = { slow: p.slow, slowFor: p.last }; }
    if (m.t < h.trio) { power *= 1 + h.join; if (!big) hits = 3; }   // Tiga Sekawan: his two friends strike with him
    if (hits > 1 || big) { extra = extra || {}; extra.hits = hits; extra.big = big; }
    if (H.shot && !T) shoot(m, h, target, 'attack', H.shot, power, extra);
    else if (dist(h, target) <= reach(rangeOf(h, target), target) + 14 && hurt(m, target, power, h, 'attack', hits, big)) {
      if (extra && extra.slow) afflict(m, target, 'slow', extra.slowFor, extra.slow);   // a spear hooks: a shot does the same when it lands
      if (extra && extra.stun && target.type !== 'tower' && target.type !== 'post') { afflict(m, target, 'stun', extra.stun); if (target.type === 'hero') h.held += extra.stun; emit(m, 'dazed', { who: target.id, by: h.id, x: Math.round(target.x), y: Math.round(target.y) }); }
      if (!p.zeal || target.type !== 'hero') return;
      var zeal = effect(h, 'zeal');
      afflict(m, h, 'zeal', p.last, Math.min(p.most, (zeal ? zeal.amount : 0) + p.zeal));
    }
  }
  function bloom(m, h, p) {   // Bunga Ledang: a flower for the friend near her who needs it most, or for herself
    var to = h; friends(m, h, p.near).forEach(function (o) { if (o.hp / o.max < to.hp / to.max) to = o; });
    if (to.hp >= to.max) return;
    mend(m, to, p.bloom[0] + p.bloom[1] * (h.level - 1), h); emit(m, 'bloom', { who: to.id, by: h.id, x: Math.round(to.x), y: Math.round(to.y) });
  }
  function quickness(h) { var zeal = effect(h, 'zeal'), fury = effect(h, 'fury'); return 1 + (zeal ? zeal.amount : 0) + (fury ? fury.amount : 0) + h.gear.rate + Rise.up(h, 'rate'); }
  function edge(h) { var q = quickness(h); return (1 + Rise.up(h, 'power')) * q / (q - Rise.up(h, 'rate')); }   // how much more a hero does for having risen: a tower does not feel it
  function calmRate(h) { var T = tigerOf(h); return (T ? T.rate : spec(h).rate) * quickness(h); }   // without tapping
  function rateOf(h) { return calmRate(h) * (1 + TAP.rate * tempoOf(h) / quickness(h)); }   // attacks a second

  // ------------------------------------------------------------------ skills
  function harm(m, h, sk, target, scale) {   // what a landed skill does to one enemy
    if (h.type === 'leader' && target.type === 'beast') return;   // monsters are for the heroes
    if (target.type === 'hero' && effect(target, 'parry')) { hurt(m, target, 1, h, sk.id); return; }   // turned away, with everything that comes with it
    var did = hurt(m, target, damage(h, sk, m) * (scale || 1) * (sk.laskar && target.type === 'laskar' ? sk.laskar : 1) * (sk.heroes && target.type === 'hero' ? sk.heroes : 1), h, sk.id);
    if (sk.stun) { afflict(m, target, 'stun', sk.stun); if (target.type === 'hero' && h.type === 'hero') h.held += sk.stun; }
    if (sk.sip && target.type === 'hero') mend(m, h, did * sk.sip, null);   // Telan Cahaya
    if (sk.fear || sk.charm) { afflict(m, target, sk.fear ? 'fear' : 'charm', sk.fear || sk.charm, 0, { by: h.id }); if (target.type === 'hero' && h.type === 'hero') h.held += (sk.fear || sk.charm) * 0.8; }
    if (sk.bind) { afflict(m, target, 'tied', sk.bind); if (target.type === 'hero' && h.type === 'hero') h.held += sk.bind * 0.6; }
    if (sk.slow) afflict(m, target, 'slow', sk.slowFor, sk.slow);
    if (sk.show) afflict(m, target, 'shown', sk.show);
    if (sk.petrify && target.type === 'hero' && !effect(target, 'aloft')) afflict(m, target, 'stoned', sk.stun);   // how it looks. The stun is what holds them
    if (sk.venom && target.type === 'hero') afflict(m, target, 'burn', sk.venom[1], target.max * sk.venom[0], { by: h.id });
    pepper(m, h, target);
  }
  function shove(m, e, dx, dy, far) {   // pushed off the feet; walls stop it
    if (e.hp <= 0 || e.type === 'tower' || heavy(e) || effect(e, 'aloft') || effect(e, 'parry')) return;
    if (e.type === 'hero') e.dash = { x: dx * far / 0.12, y: dy * far / 0.12, left: 0.12 };
    else M.move(e, dx * far, dy * far, sizeOf(e));
  }
  function reel(m, h, e) {   // Lontar Sauh: drawn to whoever threw it, until they stand before him
    var d = dist(h, e), far = d - 26;
    if (e.hp <= 0 || far < 4 || !e.effects || heavy(e) || effect(e, 'aloft') || effect(e, 'parry')) return;
    if (e.type === 'hero') { if (e.hold) e.hold = e.root = 0; e.dash = { x: (h.x - e.x) / d * far / D.reel, y: (h.y - e.y) / d * far / D.reel, left: D.reel }; }
    else M.move(e, (h.x - e.x) / d * far, (h.y - e.y) / d * far, sizeOf(e));
  }
  function pepper(m, h, target) {
    var p = h.type === 'hero' ? spec(h).passive : {};
    if (p.part && p.last && target.type === 'hero' && target.hp > 0) afflict(m, target, 'burn', p.last, target.max * p.part / p.last, { by: h.id });
    if (p.curse && target.type === 'hero' && target.hp > 0) afflict(m, target, 'cursed', p.curse[1], p.curse[0]);
  }
  function inCone(h, ax, ay, sk, u) {
    var dx = u.x - h.x, dy = u.y - h.y, d = Math.hypot(dx, dy);
    if (d > sk.range + sizeOf(u) * 0.5) return false;
    return d < 14 || (dx * ax + dy * ay) / d >= Math.cos(sk.half + Math.asin(Math.min(1, 6 / d)));
  }
  // what a skill covers, for drawing it, aiming it and judging it: a line, a cone, a spot in reach, a ring round you, or nothing
  function form(sk) {
    switch (sk.shape) {
      case 'bolt': case 'dash': return { kind: 'line', len: sk.range, half: sk.width };
      case 'drift': return { kind: 'line', len: sk.range, half: sk.r, wide: sk.draw };
      case 'line': return { kind: 'line', len: sk.range, half: sk.r };
      case 'step': return { kind: 'line', len: sk.range + sk.reach - 6, half: 14 };
      case 'decoy': return { kind: 'line', len: sk.range, half: 9, blind: true };
      case 'cone': return { kind: 'cone', len: sk.range, half: sk.half };
      case 'lob': case 'leap': return { kind: 'spot', len: sk.range, r: sk.r };
      case 'slam': return { kind: 'ring', r: sk.r };
      case 'grab': return { kind: 'ring', r: sk.range, one: true };
      case 'heal': return { kind: 'ring', r: sk.range, blind: true };
      case 'ward': return { kind: 'ring', r: sk.r, blind: true };
      case 'hop': return { kind: 'hop', len: sk.range, r: sk.r };
      default: return { kind: 'none', blind: true };
    }
  }
  function friends(m, h, r) { return m.heroes.filter(function (o) { return o.team === h.team && o.hp > 0 && dist(o, h) <= r; }); }
  function grabbed(m, h, sk) {   // the hero Kunci would lock: the locked target if it is close, or the nearest
    var best = null;
    m.heroes.forEach(function (u) {
      if (!targetable(m, u, h.team) || dist(h, u) > sk.range + 4 || effect(u, 'aloft')) return;
      if (!best || u.id === h.lock || best.id !== h.lock && dist(h, u) < dist(h, best)) best = u;
    });
    return best;
  }
  // The open ground nearest to where a leap points. Whoever leaps into the trees clears them, if there is ground behind within reach.
  // over: there is something in the way that he flies over
  function landing(h, ux, uy, far) {
    var d, first = 0, J = D.jump, to;
    function open(q) { return !M.blocked(h.x + ux * q, h.y + uy * q, HR); }
    for (d = 4; d <= far && !first; d += 4) if (!open(d)) first = d;
    if (first && !open(far) && far - first > J.edge) for (d = far + 2; d <= J.reach; d += 4) if (open(d)) return { x: h.x + ux * d, y: h.y + uy * d, over: true };
    to = nearest(h, ux, uy, far);
    to.over = first > 0 && Math.hypot(to.x - h.x, to.y - h.y) > first;
    return to;
  }
  function nearest(h, ux, uy, far) {
    for (var k = 0; k <= 8; k++) for (var s = 1; s >= -1; s -= 2) {
      var d = clamp(far + s * k * 5, 0, far + 30), x = h.x + ux * d, y = h.y + uy * d;
      if (!M.blocked(x, y, HR)) return { x: x, y: y };
    }
    for (d = far - 45; d > 0; d -= 5) if (!M.blocked(h.x + ux * d, h.y + uy * d, HR)) return { x: h.x + ux * d, y: h.y + uy * d };
    return { x: h.x, y: h.y };
  }
  // a hop, a flying kick or the spell Langkah that meets trees goes over them, and nothing hits him meanwhile. False: the way is open, or it is not that kind of move
  function vault(m, h, sk, slot, part, ux, uy) {
    if (!sk.over) return false;
    var to = landing(h, ux, uy, sk.range || sk.dash), t = D.jump.time;
    if (!to.over) return false;
    h.dash = { x: (to.x - h.x) / t, y: (to.y - h.y) / t, left: t, slot: slot, part: part, ux: ux, uy: uy, hit: [], over: true, tx: to.x, ty: to.y };
    afflict(m, h, 'aloft', t + 0.02);
    return true;
  }
  // One of Sekawan steps back and another runs in. Which one is said in so many words, so that a press that arrives twice does no harm
  function canSwap(h, to) { return !!mates(h) && to >= 0 && to < 3 && to !== h.who && h.swapCd <= 0 && h.hp > 0 && !h.root && !h.dash && !h.bridge && !effect(h, 'stun') && !effect(h, 'fear') && !effect(h, 'charm'); }
  function swap(m, h, to) {
    if (!canSwap(h, to)) return;
    var was = h.who;
    h.bench[was] = [h.cds[0], h.cds[1]]; h.who = to; h.cds[0] = h.bench[to][0]; h.cds[1] = h.bench[to][1];
    h.swapCd = D.swap.cd; h.wind = 0; h.big = false;
    if (h.act === 'attack') { h.act = 'stand'; h.actT = 0; }
    afflict(m, h, 'haste', D.swap.last, D.swap.run);
    emit(m, 'swap', { who: h.id, to: to, was: was, x: Math.round(h.x), y: Math.round(h.y) });
  }
  // The host always resolves the choice against this step's living heroes. A stale explicit
  // choice is refused, never redirected to the automatic pick.
  function globalTarget(m, h, sk, id) {
    var ally = sk.global === 'ally', best = null;
    for (var i = 0; i < m.heroes.length; i++) {
      var u = m.heroes[i];
      if (u.hp <= 0 || (id && id !== u.id)) continue;
      if (ally) {
        if (u.team !== h.team || !id && !(m.t - u.enemyHit <= 3)) continue;
        if (!best || u.hp / u.max < best.hp / best.max) best = u;
      } else if (targetable(m, u, h.team) && u.hp < u.max * sk.below && (!best || u.hp < best.hp)) best = u;
    }
    return best || (ally && !id ? h : null);
  }
  function fury(m, h, sk, last) {
    afflict(m, h, 'fury', last, sk.fury);
    afflict(m, h, 'drain', last, sk.drain);
  }
  function chargeJanji(m, h, stopped) {
    var j = h.janji, u = find(m, j.on);
    if (stopped || !u || u.hp <= 0) { h.janji = null; h.root = 0; return; }
    if (u.seen) { j.x = u.x; j.y = u.y; }
    if (m.t + 1e-6 < j.until) return;
    h.janji = null;
    var d = dist(j, h) || 1, ux = (j.x - h.x) / d, uy = (j.y - h.y) / d;
    var to = u.seen ? nearest(j, -ux, -uy, 16) : j, time = 0.3;
    h.root = time; h.fx = ux; h.fy = uy; h.act = 'ult'; h.actT = 0;
    h.dash = { x: (to.x - h.x) / time, y: (to.y - h.y) / time, left: time, slot: j.slot, over: true, tx: to.x, ty: to.y };
    afflict(m, h, 'aloft', time + 0.02);
  }
  function cast(m, h, slot, ax, ay, chosen) {
    var sk = skillOf(h, slot), keep = placeOf(h, slot), d = Math.hypot(ax, ay), held = sk.shape === 'grab' ? grabbed(m, h, sk) : null;
    var picked = sk.global && globalTarget(m, h, sk, chosen);
    if (chosen && !picked) { emit(m, 'none', { who: h.id, slot: slot }); return; }
    if (sk.shape === 'grab' && !held) { emit(m, 'none', { who: h.id, slot: slot }); return; }   // nobody to lock: the cooldown is not spent
    var ux = d > 0.05 ? ax / d : h.fx, uy = d > 0.05 ? ay / d : h.fy, k = Math.hypot(ux, uy) || 1;
    ux /= k; uy /= k;
    if (held) { ux = held.x - h.x; uy = held.y - h.y; k = Math.hypot(ux, uy) || 1; ux /= k; uy /= k; }
    if (d <= 0.05 && (sk.shape === 'lob' || sk.shape === 'leap')) { ax = ux * 0.6; ay = uy * 0.6; }
    var whole = spec(h).skills[slot], part = whole.parts ? sk.part : undefined;
    if (whole.parts) {   // three moves, three presses. The cooldown began with the first
      if (!part) h.stepCd = cooldown(h, slot);
      if (part < whole.parts.length - 1) { h.step = part + 1; h.stepOn = slot; h.stepT = whole.again; h.cds[slot] = whole.gap; } else endSteps(h);
    } else h.cds[slot] = cooldown(h, slot);
    h.wind = 0; h.big = false; h.recall = 0;
    if (sk.parry) { h.parried = 0; afflict(m, h, 'parry', sk.wait + 0.02); }
    if (tempoOf(h)) h.heat = Math.min(TAP.most, h.heat + TAP.skill);   // a skill in between does not cool you down
    if (whole.parts && whole.parts[0].id === whole.id) { h.atkCd = part < 2 ? 0.13 : (sk.time || 0.1) + 0.17; h.woven = part < 2; }   // a blow may follow each at once, so that they run into each other. After the last he needs a moment. Three spells in a row (parts with ids of their own) are no blows
    h.act = slot === 2 ? 'ult' : 'cast'; h.actT = 0; h.aimX = ux; h.aimY = uy; h.airy = part === 2 && !!sk.time;
    if (sk.shape !== 'decoy') h.loud = m.t;
    if (!/self|slam|heal|ward/.test(sk.shape)) { h.fx = ux; h.fy = uy; }
    var e = emit(m, 'cast', { who: h.id, skill: sk.id, slot: slot, x: Math.round(h.x), y: Math.round(h.y), ax: ux, ay: uy });
    if (part !== undefined) e.part = part;
    if (mates(h)) e.as = h.who;
    if (sk.shape === 'bolt') {
      m.shots.push({ id: ++m.lastId, kind: sk.id, team: h.team, by: h.id, slot: keep, x: h.x, y: h.y, tx: ux, ty: uy, line: true, left: sk.range, speed: sk.speed, hit: [] });
    } else if (sk.shape === 'cone') {
      near(h.x, h.y, sk.range + 8, h.team, true).slice().forEach(function (u) { if (inCone(h, ux, uy, sk, u)) { harm(m, h, sk, u); if (sk.push) { var far = dist(u, h) || 1; shove(m, u, (u.x - h.x) / far, (u.y - h.y) / far, sk.push); } } });
      if (sk.guard) cover(m, h, sk.guard[0] + sk.guard[1] * (h.level - 1), sk.last, h);   // Tampi: and a shield for herself
    } else if (sk.shape === 'lob' || sk.shape === 'slam') {
      var x = sk.shape === 'lob' ? h.x + ax * sk.range : h.x, y = sk.shape === 'lob' ? h.y + ay * sk.range : h.y;
      if (sk.stack) { var laid = barrels(m, h); if (laid.length >= sk.stack) laid[0].gone = true; }   // one too many: the oldest is taken away
      zone(m, h, sk, keep, x, y).trap = !!sk.trap;
      if (sk.shape === 'slam' && !sk.free) h.root = sk.wait;
      if (sk.guard) cover(m, h, sk.guard[0] + sk.guard[1] * (h.level - 1), sk.keep, h);   // Gelang Asap: nobody hits well in the smoke
      if (sk.stone) { h.effects = h.effects.filter(function (f) { return f.kind !== 'slow' && f.kind !== 'burn' && f.kind !== 'tied'; }); afflict(m, h, 'stoned', sk.wait + 0.02); afflict(m, h, 'aloft', sk.wait + 0.02); h.rock = true; }   // Jadi Batu: nobody can hurt a stone, or choose him to attack
      e.tx = Math.round(x); e.ty = Math.round(y);
    } else if (sk.shape === 'self') {
      if (sk.shield) { h.shield = Math.max(h.shield, sk.shield[0] + sk.shield[1] * (h.level - 1)); h.shieldLeft = sk.last; }
      if (picked) e.on = picked.id;
      if (sk.stand) afflict(m, picked, 'setia', sk.last, 0, { by: h.id });
      if (sk.id === 'janji' && picked) {
        h.janji = { on: picked.id, x: picked.x, y: picked.y, until: m.t + sk.warn, slot: keep };
        h.root = sk.warn; h.dash = null; h.tapT = 0;
      } else if (sk.fury) fury(m, h, sk, sk.fallback || sk.last);
      if (sk.hide) { afflict(m, h, 'hidden', sk.hide); h.lock = 0; h.loud = m.t - 9; }
      if (sk.fast) afflict(m, h, 'haste', sk.last, sk.fast);
      if (sk.ambush) afflict(m, h, 'ambush', sk.last, sk.ambush);
      if (sk.steady) { h.effects = h.effects.filter(function (f) { return f.kind !== 'slow'; }); afflict(m, h, 'steady', sk.last); }
    } else if (sk.shape === 'hop') {   // away from the way you aim; the trap stays where you stood
      zone(m, h, sk, keep, h.x, h.y).trap = true;
      if (!vault(m, h, sk, undefined, undefined, -ux, -uy)) h.dash = { x: -ux * sk.range / 0.18, y: -uy * sk.range / 0.18, left: 0.18 };
      else { e.tx = Math.round(h.dash.tx); e.ty = Math.round(h.dash.ty); }
    } else if (sk.shape === 'step' && !facing(m, h, ux, uy, sk) && vault(m, h, sk, slot, part, ux, uy)) {
      e.tx = Math.round(h.dash.tx); e.ty = Math.round(h.dash.ty);
    } else if (sk.shape === 'dash' || sk.shape === 'step') {
      h.dash = { x: ux * sk.range / sk.time, y: uy * sk.range / sk.time, left: sk.time, slot: keep, part: part, ux: ux, uy: uy, hit: [] };
    } else if (sk.shape === 'leap') {
      var far = Math.max(18, Math.min(1, Math.hypot(ax, ay)) * sk.range), to = landing(h, ux, uy, far);
      h.dash = { x: (to.x - h.x) / sk.time, y: (to.y - h.y) / sk.time, left: sk.time, slot: keep, part: part, over: true, tx: to.x, ty: to.y };
      afflict(m, h, 'aloft', sk.time + 0.02);
      e.tx = Math.round(to.x); e.ty = Math.round(to.y);
    } else if (sk.shape === 'line' || sk.shape === 'drift') {
      var l = zone(m, h, sk, keep, h.x, h.y);
      l.ax = ux; l.ay = uy;
      if (sk.shape === 'line') { l.shape = 'line'; l.len = sk.range; l.left = sk.track || sk.last || 0; }
      else { l.rest = sk.rest; l.vx = ux * sk.range / (sk.last - sk.rest); l.vy = uy * sk.range / (sk.last - sk.rest); l.hit = []; }
    } else if (sk.shape === 'decoy') {
      var copy = zone(m, h, sk, keep, h.x, h.y);
      copy.ax = ux; copy.ay = uy; copy.vx = ux * sk.speed; copy.vy = uy * sk.speed; copy.copy = true; copy.hp = h.hp; copy.level = h.level;
      afflict(m, h, 'hidden', sk.hide);
      h.lock = 0;
    } else if (sk.shape === 'grab') {
      h.root = sk.stun; h.hold = held.id;
      harm(m, h, sk, held);
      e.on = held.id;
    } else if (sk.shape === 'heal') {
      var hurtOne = h;
      friends(m, h, sk.range).forEach(function (o) { if (o.hp / o.max < hurtOne.hp / hurtOne.max) hurtOne = o; });
      if (sk.heal) (sk.all ? friends(m, h, sk.range) : [hurtOne]).forEach(function (o) { mend(m, o, share(h, sk.heal), h); });
      if (sk.all) hurtOne = h;
      if (sk.veil) { cover(m, hurtOne, share(h, sk.veil), sk.last, h); afflict(m, hurtOne, 'haste', sk.hasteFor, sk.haste); }
      e.on = hurtOne.id;
    } else if (sk.shape === 'ward') {
      friends(m, h, sk.r).forEach(function (o) {
        cover(m, o, sk.shield[0] + sk.shield[1] * (h.level - 1), sk.last, h);
        o.effects = o.effects.filter(function (f) { return !/^(slow|stun|air|tied|fear|charm|mute)$/.test(f.kind); });
      });
      if (sk.tiger) { afflict(m, h, 'tiger', sk.tiger); h.cds[0] = 0; }   // the leap is ready at once
    }
    var p = spec(h).passive, near1 = null;
    if (p.haste) afflict(m, h, 'haste', p.last, p.haste);
    if (p.gift) {   // Sulaman: whoever of her friends is nearest
      friends(m, h, p.near).forEach(function (o) { if (o !== h && (!near1 || dist(o, h) < dist(near1, h))) near1 = o; });
      if (near1) { cover(m, near1, p.gift[0] + p.gift[1] * (h.level - 1), p.last, h); emit(m, 'gift', { who: near1.id, by: h.id, x: Math.round(near1.x), y: Math.round(near1.y) }); }
    }
  }
  function share(h, v) { return v[0] + v[1] * (h.level - 1) + v[2] * powerOf(h); }   // [at level 1, more for each level, a share of Power]
  // someone to kick stands on this side of the trees
  function facing(m, h, ux, uy, sk) {
    return near(h.x, h.y, sk.range + sk.reach, h.team, true).some(function (u) { return u.type === 'hero' && u.seen && inCone(h, ux, uy, { range: sk.range + sk.reach, half: sk.half }, u) && M.clear(h.x, h.y, u.x, u.y, 2); });
  }
  function endSteps(h) {   // the last of the three moves, or too late for the next: what is left of the cooldown begins to show
    if (h.stepCd > 0) h.cds[h.stepOn] = Math.max(h.stepCd, 0.5);
    h.step = 0; h.stepT = 0; h.stepCd = 0; h.woven = false;
  }
  function dashed(m, h, D0) {   // a dash is over: what its skill does at the end
    var sk = keptSkill(h, D0.slot, D0.part), more = D0.part ? { part: D0.part } : null;
    if (sk.id === 'janji') {
      h.effects = h.effects.filter(function (f) { return f.kind !== 'aloft'; });
      fury(m, h, sk, sk.last);
      emit(m, 'janjiLand', { who: h.id, x: h.x, y: h.y });
    }
    if (sk.shape === 'step') {
      emit(m, 'burst', Object.assign({ kind: sk.id, by: h.id, x: Math.round(h.x + D0.ux * 18), y: Math.round(h.y + D0.uy * 18), r: 20 }, more));
      near(h.x, h.y, sk.reach + 12, h.team, true).slice().forEach(function (u) { if (inCone(h, D0.ux, D0.uy, { range: sk.reach, half: sk.half }, u)) harm(m, h, sk, u); });
    } else if (sk.shape === 'leap') {
      h.x = D0.tx; h.y = D0.ty;
      h.effects = h.effects.filter(function (f) { return f.kind !== 'aloft'; });
      emit(m, 'burst', Object.assign({ kind: sk.id, by: h.id, x: Math.round(h.x), y: Math.round(h.y), r: sk.r }, more));
      near(h.x, h.y, sk.r + 4, h.team, true).slice().forEach(function (u) { harm(m, h, sk, u); });
    }
  }
  // ---- barrels of powder (Tong Bedil): up to sk.stack of them lie about. An enemy hero sets one off, or its owner does; those that touch it go up with it
  function barrels(m, h, armed) { return m.zones.filter(function (z) { return z.by === h.id && z.trap && !z.gone && !(armed && z.wait > 0) && !!keptSkill(h, z.slot, z.part).stack; }); }
  function mark(z) { return z.id % 250 + 1; }   // a barrel's name in an input: one byte
  function pile(all, z) {   // z, and every barrel that touches it, or touches one that does
    var out = [z];
    for (var i = 0; i < out.length; i++) all.forEach(function (o) { if (out.indexOf(o) < 0 && dist(o, out[i]) <= o.r) out.push(o); });
    return out;
  }
  function blast(m, h, list) {   // each enemy is hit once, as hard as all the barrels that reach him
    var sk = keptSkill(h, list[0].slot, list[0].part), hit = [], times = [];
    list.forEach(function (z) {
      z.gone = true;
      emit(m, 'burst', { kind: z.kind, by: z.by, x: Math.round(z.x), y: Math.round(z.y), r: z.r });
      caught(z).forEach(function (u) { var i = hit.indexOf(u); if (i < 0) { hit.push(u); times.push(1); } else times[i]++; });
    });
    hit.forEach(function (u, i) { harm(m, h, sk, u, times[i]); });
  }
  function ignite(m, h, which) {   // which: the mark of one barrel, or 0 for all of them
    var all = barrels(m, h, true), one = which ? all.find(function (z) { return mark(z) === which; }) : null;
    if (which ? one : all.length) blast(m, h, which ? pile(all, one) : all);
  }
  function zone(m, h, sk, slot, x, y) {
    var z = { id: ++m.lastId, kind: sk.id, team: h.team, by: h.id, slot: slot, shape: 'circle', x: x, y: y, ax: 0, ay: 0, r: sk.r, len: 0,
      wait: sk.wait || 0, full: sk.wait || 0, left: sk.last || 0, ticks: sk.ticks || 0, next: 0, bound: sk.shape === 'slam', part: sk.part };
    m.zones.push(z);
    return z;
  }
  function inZone(z, x, y, pad) {
    if (z.shape !== 'line') return Math.hypot(x - z.x, y - z.y) <= z.r + pad;
    var a = (x - z.x) * z.ax + (y - z.y) * z.ay, b = Math.abs((x - z.x) * -z.ay + (y - z.y) * z.ax);
    return a > -pad && a < z.len + pad && b <= z.r + pad;
  }
  function caught(z) {   // everyone in it who is not on its side
    var x = z.x + z.ax * z.len / 2, y = z.y + z.ay * z.len / 2, r = z.shape === 'line' ? z.len / 2 + z.r : z.r;
    return near(x, y, r + 6, z.team, true).filter(function (u) { return inZone(z, u.x, u.y, 4); });
  }
  // Pusaran sucks in everyone near it, more the nearer they are. Whoever it touches is hurt and thrown up into the air, once each: they
  // cannot act, go along with it, and come down again. Heavy ones and buildings are only hurt
  function whirl(m, h, z, sk, dt) {
    caught(z).forEach(function (u) {
      if (z.hit.includes(u.id) || effect(u, 'aloft')) return;
      z.hit.push(u.id);
      harm(m, h, sk, u);
      if (u.hp <= 0 || !effect(u, 'stun')) return;
      if (u.hold) u.hold = u.root = 0;   // Kesuma has to let go
      afflict(m, u, 'air', sk.stun, 0, { by: z.id });
      emit(m, 'whirled', { who: u.id, by: h.id, x: Math.round(u.x), y: Math.round(u.y), last: sk.stun });
    });
    near(z.x, z.y, sk.draw, z.team, true).slice().forEach(function (u) {
      var air = effect(u, 'air'), d = dist(u, z);
      if (d < 1 || !u.effects || u.dash || u.asleep || heavy(u) || effect(u, 'aloft') || (air ? air.by !== z.id : z.hit.includes(u.id))) return;
      var go = air ? Math.min(Math.max(0, d - 8), sk.carry * dt) : Math.min(d, sk.pull * (1 - d / sk.draw * 0.5) * dt);
      M.move(u, (z.x - u.x) / d * go, (z.y - u.y) / d * go, sizeOf(u));
      if (u.type !== 'hero') return;
      pushOut(m, u);
      if (u.recall > 0) { u.recall = 0; emit(m, 'recallStop', { who: u.id }); }
    });
  }
  function drift(z, dt) {   // until it has come to where it stays
    if (!z.vx && !z.vy) return;
    if (z.left < z.rest) z.vx = z.vy = 0; else { z.x += z.vx * dt; z.y += z.vy * dt; }
  }
  function stepZone(m, z, dt) {   // false when it is over
    if (z.gone) return false;
    var h = find(m, z.by), sk = keptSkill(h, z.slot, z.part);
    if (sk.follow && z.wait <= 0) { if (h.hp <= 0) return false; z.x = h.x; z.y = h.y; }   // the sisters dance round her
    if (h.type === 'tower' && h.hp <= 0 && z.shape === 'line') return false;   // no lantern, no beam. A stone already in the air still lands
    if (z.wait > 0) {
      if (z.held && h.hp <= 0) return false;   // the Gergasi is beaten with his club in the air
      if (z.bound) { if (h.hp <= 0 || effect(h, 'stun')) return false; z.x = h.x; z.y = h.y; }
      z.wait -= dt;
      if (sk.rest) for (var due = Math.min(sk.rest[1], Math.floor((1 - Math.max(0, z.wait) / z.full) * sk.rest[1] + 1e-6)); (z.rested || 0) < due;) { z.rested = (z.rested || 0) + 1; mend(m, h, h.max * sk.rest[0] / sk.rest[1], h); }   // Jadi Batu: he gets well as a stone
      if (z.wait > 0) return true;
      z.wait = 0;
      if (sk.join && h.hp > 0) { h.trio = m.t + sk.last; h.join = sk.join; }   // from now on the other two stand by him
      if (!z.left || sk.track || sk.lay || sk.join) {
        var use = sk.back && h.parried ? Object.assign({}, sk, sk.back) : sk, burst = emit(m, 'burst', { kind: z.kind, by: z.by, x: Math.round(z.x), y: Math.round(z.y), r: z.r, ax: z.ax, ay: z.ay, len: z.len });
        if (use !== sk) burst.back = 1;   // he blocked something, and gives it back
        caught(z).forEach(function (u) {
          harm(m, h, use, u);
          if (h.type === 'beast' && sk.push) { var d = dist(u, z) || 1; shove(m, u, (u.x - z.x) / d, (u.y - z.y) / d, sk.push); }   // off their feet
        });
        return !!z.left;
      }
      return true;
    }
    z.left -= dt;
    if (z.copy) {   // Bayang Kancil runs on, and bursts when it meets an enemy hero or gets tired
      M.move(z, z.vx * dt, z.vy * dt, HR);
      var met = sk.last - z.left > 0.6 && caught({ x: z.x, y: z.y, ax: 0, ay: 0, r: 12, team: z.team }).some(function (u) { return u.type === 'hero'; });
      if (z.left > 0 && !met) return true;
      emit(m, 'burst', { kind: z.kind, by: z.by, x: Math.round(z.x), y: Math.round(z.y), r: z.r });
      caught(z).forEach(function (u) { harm(m, h, sk, u); });
      return false;
    }
    if (sk.track) {   // the crocodile backs stay a little: their caller runs along them
      if (h.hp > 0 && inZone(z, h.x, h.y, 6)) afflict(m, h, 'haste', 0.2, 0.35);
      return z.left > 0;
    }
    drift(z, dt);
    if (z.trap) {
      var sprung = near(z.x, z.y, z.r * 0.7, 1 - z.team).some(function (u) { return u.type === 'hero'; });
      if (sprung && sk.stack) { blast(m, h, pile(barrels(m, h, true), z)); return false; }
      if (sprung) {
        emit(m, 'burst', { kind: z.kind, by: z.by, x: Math.round(z.x), y: Math.round(z.y), r: z.r });
        caught(z).forEach(function (u) { harm(m, h, sk, u); });
        return false;
      }
      return z.left > 0;
    }
    if (sk.draw) { whirl(m, h, z, sk, dt); return z.left > 0; }
    z.next -= dt;
    if (z.next <= 0 && z.ticks > 0) {
      z.next += sk.last / sk.ticks; z.ticks--;
      if (sk.lay) {   // it lies there for friends
        m.heroes.forEach(function (o) {
          if (o.hp <= 0 || !inZone(z, o.x, o.y, 4)) return;
          if (o.team !== z.team) { if (sk.mist) afflict(m, o, 'slow', sk.slowFor, sk.slow); return; }
          mend(m, o, share(h, sk.mend) / sk.ticks, h);
          if (sk.fast) afflict(m, o, 'haste', sk.last / sk.ticks + 0.15, sk.fast);
          if (sk.mist) afflict(m, o, 'mist', sk.last / sk.ticks + 0.1);
        });
        return z.left > 0;
      }
      var part = damage(h, sk) / sk.ticks;
      if (sk.follow) friends(m, h, z.r).forEach(function (o) { mend(m, o, share(h, sk.mend) / sk.ticks, h); });
      if (sk.pound) emit(m, 'burst', { kind: z.kind, by: z.by, x: Math.round(z.x), y: Math.round(z.y), r: z.r });   // the pestle comes down
      caught(z).forEach(function (u) { hurt(m, u, part, h, sk.id); if (sk.slow) afflict(m, u, 'slow', sk.slowFor, sk.slow); if (sk.pound) { afflict(m, u, 'stun', sk.pound); if (u.type === 'hero') h.held += sk.pound; } if (sk.mute && u.type === 'hero') { afflict(m, u, 'mute', sk.last / sk.ticks + 0.15); h.held += 0.1; } pepper(m, h, u); });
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
        if (s.spread) emit(m, 'burst', { kind: 'pecah', by: s.by, x: Math.round(t.x), y: Math.round(t.y), r: s.splash });   // Peluru Pecah
        (s.splash ? near(t.x, t.y, s.splash, 1 - s.team).slice() : [t]).forEach(function (u) {   // a ball or a net from a built tower catches those around as well
          hurt(m, u, u !== t && s.spread ? s.amount * s.spread : s.amount, from, s.kind, s.hits, s.big);
          if (s.slow) afflict(m, u, 'slow', s.slowFor, s.slow);
        });
      }
      return false;
    }
    var h = find(m, s.by), sk = keptSkill(h, s.slot), x0 = s.x, y0 = s.y;
    go = Math.min(go, s.left);
    s.x += s.tx * go; s.y += s.ty * go; s.left -= go;
    var list = near((x0 + s.x) / 2, (y0 + s.y) / 2, go / 2 + sk.width + 18, s.team, true).slice();
    list.sort(function (a, b) { return (a.x - x0) * s.tx + (a.y - y0) * s.ty - (b.x - x0) * s.tx - (b.y - y0) * s.ty; });
    for (var i = 0; i < list.length; i++) {
      var u = list[i], along = clamp((u.x - x0) * s.tx + (u.y - y0) * s.ty, 0, go);
      if (s.hit.includes(u.id) || Math.hypot(u.x - x0 - s.tx * along, u.y - y0 - s.ty * along) > sk.width + sizeOf(u) * 0.8) continue;
      s.hit.push(u.id);
      var factor = 1;
      if (sk.id === 'dentum') {
        // Measure from the muzzle to the target centre along the shot, independent of caster movement.
        var travel = sk.range - s.left + (u.x - s.x) * s.tx + (u.y - s.y) * s.ty;
        if (travel > sk.full && u.type === 'hero' && C.bathing(u)) continue;
        factor = 1 - 0.5 * clamp((travel - sk.full) / (sk.half - sk.full), 0, 1);
      }
      harm(m, h, sk, u, factor);
      if (sk.push) shove(m, u, s.tx, s.ty, sk.push);
      if (sk.reel) reel(m, h, u);
      if (!sk.pierce) { emit(m, 'burst', { kind: s.kind, by: s.by, x: Math.round(u.x), y: Math.round(u.y), r: 14 }); return false; }
    }
    return s.left > 0;
  }

  // ------------------------------------------------------------------ one hero, one step
  function speedOf(m, h) {
    var slow = effect(h, 'slow'), fast = effect(h, 'haste'), wind = effect(h, 'breeze'), run = effect(h, 'run'), T = tigerOf(h);
    var up = Rise.up(h, 'speed') + (T ? T.fast : 0) + (fast ? fast.amount : 0) + (run ? run.amount : 0) + (wind ? wind.amount : 0) + (m.t - h.fightT > D.times.fight ? boonOf(m, h.team).fast || 0 : 0) + (h.dark ? spec(h).passive.swift : 0), dread = effect(h, 'dread');
    return (spec(h).speed + h.gear.speed) * (1 + up) * (1 - (slow ? slow.amount : 0)) * (1 - (dread ? dread.amount : 0));
  }
  // who can be seen by the other team. A bush hides you from anyone outside it who is not very close
  function sight(m) {
    var i, j, n = m.heroes.length;
    for (i = 0; i < n; i++) m.heroes[i].bush = M.bushAt(m.heroes[i].x, m.heroes[i].y);
    for (i = 0; i < n; i++) {
      var h = m.heroes[i], open = h.hp <= 0 || !!effect(h, 'shown');
      if (!open && !effect(h, 'hidden')) {
        open = !h.bush && !effect(h, 'mist') || m.t - h.loud <= 1;
        for (j = 0; j < n && !open; j++) { var o = m.heroes[j]; open = o.team !== h.team && o.hp > 0 && (h.bush && o.bush === h.bush || dist(o, h) <= 40); }
      }
      h.seen = open;
    }
  }
  function aura(m, h) {   // passives that reach friends, looked at five times a second
    var p = spec(h).passive;
    if (p.night) h.dark = m.night ? p.night : 0;   // Anak Malam
    if (!p.aura && !p.crowd && !p.dread || (m.n + h.id) % 6) return;
    if (p.dread) { m.heroes.forEach(function (o) { if (o.team !== h.team && o.hp > 0 && dist(o, h) <= p.near) afflict(m, o, 'dread', 0.3, p.dread); }); return; }   // Gema Tawa
    if (p.crowd) { h.brace = p.crowd * m.heroes.filter(function (o) { return o.team !== h.team && o.hp > 0 && dist(o, h) <= p.near; }).length; return; }   // Benteng Jong
    m.heroes.forEach(function (o) {
      if (o === h || o.team !== h.team || o.hp <= 0 || dist(o, h) > p.aura) return;
      if (p.breeze) afflict(m, o, 'breeze', 0.3, p.breeze);
      if (p.quick) afflict(m, o, 'calm', 0.3, p.quick);   // Arus Tenang
      if (p.mend && o.hp < o.max) { var got = Math.min(o.max - o.hp, o.max * p.mend * 6 * D.step); o.hp += got; h.mended += got; }
    });
  }
  function pushOut(m, h) {   // towers and cores are solid
    for (var i = 0; i < m.towers.length; i++) {
      var t = m.towers[i], min = D.towers[t.tier].r + HR - 2;
      if (t.hp <= 0) continue;
      var dx = h.x - t.x, dy = h.y - t.y, d = Math.hypot(dx, dy);
      if (d >= min) continue;
      if (d < 0.5) { dx = 0; dy = h.y < 480 ? 1 : -1; d = 1; }
      var turn = h.vx * -dy + h.vy * dx, side = Math.abs(turn) < 1e-6 ? (h.team ? -1 : 1) : turn > 0 ? 1 : -1;   // slip round it, so nobody gets stuck head on. Straight at it, each team has its own way round, one the mirror image of the other
      M.move(h, t.x + dx / d * min - h.x - side * dy / d * 1.2, t.y + dy / d * min - h.y + side * dx / d * 1.2, HR);
    }
  }
  function astray(m, h, lost, dt) {   // away from who frightened them, or to who sings. By the way there is, not against a wall
    var by = find(m, lost.by), d = by ? dist(h, by) : 0, to = lost.kind === 'charm', v = speedOf(m, h) * D.astray * dt, x, y, way;
    if (!by || to && d < 24) return;
    x = d > 0.5 ? (by.x - h.x) / d : 1; y = d > 0.5 ? (by.y - h.y) / d : 0; if (!to) { x = -x; y = -y; }
    if (!to && M.blocked(h.x + x * 14, h.y + y * 14, HR)) { way = h.team ? -1 : 1; if (!M.clear(h.x, h.y, h.x - y * 24 * way, h.y + x * 24 * way, HR)) way = -way; d = x; x = -y * way; y = d * way; }
    M.move(h, x * v, y * v, HR); h.fx = x; h.fy = y;
  }
  function stepHero(m, h, raw, dt) {
    var i, input = clean(raw);
    h.spellCd = Math.max(0, h.spellCd - dt); h.swapCd = Math.max(0, h.swapCd - dt);
    if (input.buy || input.sell) shop(m, h, input);
    if (input.ping) ping(m, h, input.ping);
    if (h.hp <= 0) {
      h.actT += dt;
      Rise.step(m, h, input.rise, false);
      if (m.t >= h.back) {
        h.hp = h.max; h.act = 'stand'; h.actT = 0; h.recap = {}; h.fightT = h.hurtT = -99;
        home(h);
        emit(m, 'back', { who: h.id });
      }
      return;
    }
    var hard = effect(h, 'stun'), lost = effect(h, 'fear') || effect(h, 'charm'), stun = hard || lost, wasX = h.x, wasY = h.y;
    h.actT += dt;
    if (input.stop) {
      h.tapT = 0;
      if (h.wind > 0) { h.wind = 0; h.big = false; h.act = 'stand'; h.actT = 0; }
    }
    tapping(h, input.taps, dt);
    h.atkCd = Math.max(0, h.atkCd - dt * rateOf(h) / calmRate(h));   // faster taps, and the next blow is nearer at once
    var calm = effect(h, 'calm'), cool = dt * (1 + (boonOf(m, h.team).quick || 0) + (calm ? calm.amount : 0));
    for (i = 0; i < 3; i++) h.cds[i] = Math.max(0, h.cds[i] - cool);
    if (mates(h)) h.bench.forEach(function (b, n) { if (n !== h.who) { b[0] = Math.max(0, b[0] - cool * D.swap.rest); b[1] = Math.max(0, b[1] - cool * D.swap.rest); } });   // whoever waits gets his breath back, too, but slower
    if (h.stepCd > 0) { h.stepCd = Math.max(0.01, h.stepCd - cool); if ((h.stepT -= dt) <= 0) endSteps(h); }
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
    if (h.rock && !effect(h, 'aloft')) h.rock = false;
    if (h.bridge && C.bridge(m, h, input.answer, dt)) { h.janji = null; return; }
    var target = input.target ? find(m, input.target) : null;
    h.lock = target && targetable(m, target, h.team) && dist(h, target) < 300 ? target.id : 0;

    // health comes back away from a fight, and quickly at the fountain
    var athome = C.bathing(h);
    Rise.step(m, h, input.rise, athome);
    if (h.hp < h.max) {
      if (h.gear.mend) h.hp = Math.min(h.max, h.hp + h.gear.mend * dt);   // Mangkuk Jamu, also in a fight
      if (athome) h.hp = Math.min(h.max, h.hp + h.max * D.fountain.heal * dt);
      else if (m.t - h.fightT > D.times.fight) h.hp = Math.min(h.max, h.hp + h.max * 0.015 * dt);
    }
    if (m.t >= D.times.income) pay(h, (D.income + D.behind * m.behind[h.team]) * dt);   // a little more for each tower your team is behind
    aura(m, h);

    var tied = effect(h, 'tied'), moving = (input.x || input.y) && !stun && !tied && !h.root && !h.dash;
    if (h.root > 0 && (h.root = Math.max(0, h.root - dt)) === 0) h.hold = 0;
    if (h.dash) {
      var run = h.dash, part = Math.min(dt, run.left), dsk = run.slot === undefined ? null : keptSkill(h, run.slot, run.part);
      if (run.over) { h.x += run.x * part; h.y += run.y * part; } else M.move(h, run.x * part, run.y * part, HR);
      if (dsk && dsk.shape === 'dash') near(h.x, h.y, dsk.width + 8, h.team, true).slice().forEach(function (u) { if (run.hit.includes(u.id)) return; run.hit.push(u.id); harm(m, h, dsk, u); if (dsk.push) shove(m, u, run.ux, run.uy, dsk.push); if (dsk.refund && u.type === 'hero' && !run.won) { run.won = true; h.cds[run.slot] *= dsk.refund; } });
      if (dsk && dsk.shape === 'step' && !run.over && near(h.x, h.y, 16, h.team, true).some(function (u) { return u.type === 'hero'; })) run.left = 0;   // close enough
      if ((run.left -= dt) <= 1e-9) {
        h.dash = null;
        if (run.over) { h.x = run.tx; h.y = run.ty; }
        if (dsk) dashed(m, h, run);
      }
    }
    if (lost && !hard && !tied && !h.root && !h.dash) astray(m, h, lost, dt);
    if (h.janji) chargeJanji(m, h, stun || tied);
    if (input.swap) swap(m, h, input.swap - 1);
    if (input.cast && input.cast.slot === FUSE) { if (!stun) ignite(m, h, input.cast.target); }
    else if (input.cast && !stun && !h.root && opened(h, input.cast.slot) && h.cds[input.cast.slot] <= 0 && !bound(h, input.cast.slot)) {
      cast(m, h, input.cast.slot, input.cast.ax, input.cast.ay, input.cast.target);
      moving = moving && !h.root && !h.dash;
    }
    if (input.bossPower && !stun) useBossPower(m, h);
    if (input.spell && !stun && !h.root && !h.dash && h.spellCd <= 0 && !bound(h, 3)) {
      useSpell(m, h, input);
      moving = moving && !h.dash;
    }
    // Attack: hold it and you stand still only for the wind-up, so moving and attacking together works. A tap is one blow,
    // and a tap that comes a little early is remembered.
    // Moving without either breaks off the blow. The cooldown is spent either way.
    if (h.wind > 0) {
      target = find(m, h.windOn);
      if (moving && !input.attack && !h.tapped || !targetable(m, target, h.team)) { h.wind = 0; h.big = false; h.act = 'stand'; h.actT = 0; }
      else {
        moving = false;
        if ((h.wind -= dt) <= 0) { h.wind = 0; strike(m, h, target); }
      }
    } else if ((input.attack || h.tapT > 0) && !stun && !h.root && !h.dash) {
      target = pickTarget(m, h, 0);
      if (target && h.atkCd <= 0) {
        var d = dist(h, target);
        if (d > 0.01) { h.fx = (target.x - h.x) / d; h.fy = (target.y - h.y) / d; }   // right on top of him: he looks where he looked before
        h.wind = Math.min(0.26, 0.3 / rateOf(h)); h.windOn = target.id; h.atkCd = 1 / calmRate(h);
        h.tapped = h.tapT > 0; h.tapT = 0;
        h.big = h.charge >= TAP.need && tempoOf(h) > 0;
        if (h.big) emit(m, 'finisher', { who: h.id, x: Math.round(h.x), y: Math.round(h.y) });
        h.act = 'attack'; h.actT = 0; h.recall = 0;
        moving = false;
      } else if (!target && !moving && !tied) {   // nobody in reach: step up to the nearest one
        target = pickTarget(m, h, 40);
        if (target) { var way = M.steer(h.x, h.y, target.x, target.y); input = { x: way.x, y: way.y }; moving = true; }
      }
    }
    if (moving) {
      var v = speedOf(m, h) * dt;
      M.move(h, input.x * v, input.y * v, HR);
      var n = Math.hypot(input.x, input.y);
      h.fx = input.x / n; h.fy = input.y / n;
    }
    h.vx = (h.x - wasX) / dt; h.vy = (h.y - wasY) / dt;
    pushOut(m, h);
    // going home: stand still for 4 s
    if (h.recall > 0) {
      if (moving || stun || h.dash || input.stop) { h.recall = 0; emit(m, 'recallStop', { who: h.id }); }
      else if ((h.recall += dt) >= D.times.recall) {
        emit(m, 'mark', { who: h.id, team: h.team, x: Math.round(h.x), y: Math.round(h.y), hid: h.seen ? undefined : true });   // what stays on the ground where they stood. hid: no enemy saw them, so none is shown it
        h.recall = 0; home(h); emit(m, 'home', { who: h.id });
      }
    } else if (input.recall && !moving && !stun && !athome && !h.wind && !h.root) { h.recall = dt; emit(m, 'recall', { who: h.id }); }
    var busy = h.act === 'attack' && h.actT < 0.45 || h.act === 'cast' && h.actT < (h.airy ? 0.5 : 0.32) || h.act === 'ult' && h.actT < 0.7;
    if (lost && !hard) { if (h.act !== 'walk') { h.act = 'walk'; h.actT = 0; } }
    else if (stun) { if (h.act !== 'hurt') { h.act = 'hurt'; h.actT = 0; } }
    else if (!busy) { var now = moving && Math.abs(h.vx) + Math.abs(h.vy) > 12 ? 'walk' : 'stand'; if (h.act !== now) { h.act = now; h.actT = 0; } }
  }

  // ------------------------------------------------------------------ laskar
  function wave(m) {
    if (m.t < m.nextWave) return;
    var size = D.wave.length * 6, giants = m.laskar.filter(function (l) { return l.kind === 'giant'; }).length;
    if (m.laskar.length - giants + size + C.waiting(m) > D.maxLaskar) { m.nextWave = m.t + 1; return; }   // too many: hold this wave back
    var minute = m.t / 60, first = m.waves === 0, tanks = (m.waves + 1) % D.tankEvery === 0, W = tanks ? D.tankWave : D.wave;
    m.waves++;
    m.nextWave = Math.max(m.nextWave, D.times.wave + D.times.waveEvery * (m.waves - 1)) + D.times.waveEvery;
    for (var k = 0; k < W.length; k++) for (var lane = 0; lane < 3; lane++) for (var j = 0; j < 2; j++) recruit(m, m.waves + lane & 1 ? j : 1 - j, lane, W[k], k, W.length - 1 - k);
    for (lane = 0; lane < 3; lane++) for (j = 0; j < 2; j++) C.helpers(m, j, lane).forEach(function (kind, n) { recruit(m, j, lane, kind, n, W.length + n); });   // whom a Commander sent: in front
    function recruit(m, team, lane, kind, k, ahead) {
      var S = D.laskar[kind], from = 34 + ahead * 13;
      var p = M.lanePoint(lane, team ? M.laneLen[lane] - from : from), hp = Math.round(S.hp * (1 + D.laskarGrow.hp * minute) * (m.dusk ? D.dusk.tough : 1));
      m.laskar.push({ id: ++m.lastId, type: 'laskar', team: team, kind: kind, lane: lane, x: p.x, y: p.y + (k % 2 ? 5 : -5), fx: team ? -1 : 1,
        hp: hp, max: hp, power: S.power * (1 + D.laskarGrow.power * minute), act: 'walk', actT: 0, cd: 0, wind: 0, target: 0, side: (k % 3 - 1) * 7,
        effects: [], hurtT: -99 });
    }
    if (first || m.waves === D.tankEvery) emit(m, 'wave', first ? {} : { tank: true });
  }
  function lookFor(m, l, sight) {
    var list = near(l.x, l.y, sight, 1 - l.team), foe = null, hero = null, best = 1e9, bestHero = 1e9;
    for (var i = 0; i < list.length; i++) {
      var u = list[i], d = dist(l, u);
      if (u.type === 'hero') {
        if (!u.seen) continue;
        var victim = m.t - u.hitHeroT < 1.5 ? find(m, u.hitHero) : null;
        if (victim && victim.team === l.team && dist(victim, l) < 130) return u.id;   // stand by our hero
        if (d < bestHero && d < 62) { hero = u; bestHero = d; }
      } else if (d < best) { foe = u; best = d; }
    }
    if (foe) return foe.id;
    for (i = 0; i < m.towers.length; i++) {
      var t = m.towers[i];
      if (t.team !== l.team && t.hp > 0 && dist(l, t) < Math.max(92, sight) && !guarded(m, t)) return t.id;
    }
    for (i = 0; i < m.posts.length; i++) { t = m.posts[i]; if (t.team !== l.team && t.hp > 0 && dist(l, t) < 70) return t.id; }
    return hero ? hero.id : 0;
  }
  // is there a hero of `team` near this tower? Without one, its laskar do less to it
  function led(m, team, t) { for (var i = 0; i < m.heroes.length; i++) { var h = m.heroes[i]; if (h.team === team && h.hp > 0 && dist(h, t) < D.by) return true; } return false; }
  // laskar are hitting this tower, and nobody leads them: for the shield beside its health, and for the hint
  function unled(m, t) {
    if (t.hp <= 0 || led(m, 1 - t.team, t)) return false;
    return m.laskar.some(function (l) { return l.team !== t.team && l.hp > 0 && l.kind !== 'giant' && l.act === 'attack' && dist(l, t) < 112; });
  }
  function blow(m, l, t, S) {   // what a laskar's hit does. The giant's club goes round him (attack) or comes down on his target (cast)
    var post = t.type === 'post', tower = t.type === 'tower' || post, power = S.siege ? (tower ? S.siege : l.power) : l.power * (m.dusk ? D.dusk.hit : 1) * (post ? D.command.siege : tower ? S.push || D.siege : 1);
    if (tower && !S.siege && !led(m, l.team, t)) power *= D.unled;
    if (S.shot) return shoot(m, l, t, 'laskar', S.shot, power);
    if (S.sweep && l.act === 'attack') {
      near(l.x, l.y, S.sweep, 1 - l.team).slice().forEach(function (u) {
        var d = dist(u, l) || 1;
        hurt(m, u, power, l, 'laskar'); shove(m, u, (u.x - l.x) / d, (u.y - l.y) / d, 12);
      });
      emit(m, 'stomp', { who: l.id, round: true, x: Math.round(l.x), y: Math.round(l.y) });
      return;
    }
    if (dist(l, t) > reach(S.range, t) + 10) return;
    if (!S.splash || tower) hurt(m, t, power, l, 'laskar');   // Laskar Perkasa has no splash: one man at a time
    else near(t.x, t.y, S.splash, 1 - l.team).slice().forEach(function (u) { hurt(m, u, power, l, 'laskar'); });
    if (S.splash) emit(m, 'stomp', { who: l.id, x: Math.round(t.x), y: Math.round(t.y) });
  }
  function stepLaskar(m, l, dt, turn) {
    var S = D.laskar[l.kind], stun = effect(l, 'stun'), slow = effect(l, 'slow'), i;
    l.actT += dt; l.cd -= dt;
    for (i = l.effects.length - 1; i >= 0; i--) if ((l.effects[i].left -= dt) <= 0) l.effects.splice(i, 1);
    if (stun) { l.wind = 0; l.act = 'stand'; return; }
    if (turn) l.target = lookFor(m, l, S.sight || 78);
    var t = l.target ? find(m, l.target) : null;
    if (t && (t.hp <= 0 || t.rock || t.type === 'tower' && guarded(m, t))) t = null;
    if (l.wind > 0) {
      if ((l.wind -= dt) > 0) return;
      l.wind = 0;
      if (t) blow(m, l, t, S);
      return;
    }
    var gx, gy, pace = S.speed * (1 - (slow ? slow.amount : 0)) * dt, d;
    if (t && (d = dist(l, t)) <= reach(S.range, t)) {
      if (Math.abs(t.x - l.x) > 1) l.fx = t.x > l.x ? 1 : -1;
      if (l.cd <= 0) { l.cd = 1 / S.rate; l.wind = S.wind || 0.18; l.act = S.sweep && (t.type === 'tower' || t.type === 'post' || (l.turn = !l.turn)) ? 'cast' : 'attack'; l.actT = 0; }
      else if (l.act !== 'attack' && l.act !== 'cast' || l.actT > (S.swing || 0.4)) l.act = 'stand';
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
      if (o === l || o.type !== 'laskar' || l.kind === 'giant' || o.kind === 'giant') continue;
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

  // ------------------------------------------------------------------ the camps
  // the upper ring belongs to one boss at a time: who comes next, and how many there are of them
  function become(m, kind) {
    var C = D.camps[kind], ring = M.court.rings[C.court], n = 0;
    m.boss = kind;
    m.camps.forEach(function (o) {
      if (D.camps[o.kind].court !== C.court) return;
      o.kind = kind; o.off = n >= C.count; o.power = C.power; o.max = C.hp; o.turn = 0; o.jump = null;
      o.x = o.hx = ring.x + (C.count > 1 ? n ? 13 : -13 : 0); o.y = o.hy = ring.y; o.fx = 1; n++;
    });
  }
  function another(m) {   // in any order, but each of them has been before one comes again
    function left(k) { return k !== m.boss && m.met.indexOf(k) < 0; }
    var list = D.bosses.filter(left), kind;
    if (!list.length) { m.met = []; list = D.bosses.filter(left); }
    kind = list[Math.floor(random(m) * list.length)]; m.met.push(kind);
    return kind;
  }
  function rouse(m, b, by) {   // hurt one, and the whole camp turns on you
    m.camps.forEach(function (o) {
      if (o.camp !== b.camp || o.hp <= 0) return;
      if (o.homeward) { if (Math.hypot(o.x - o.hx, o.y - o.hy) < 5) o.hurtT = m.t; return; }
      if (o.asleep) { o.asleep = false; o.act = 'stand'; o.actT = 0; o.cd = 1; emit(m, 'wake', { kind: o.kind, who: o.id, by: by.id, x: o.x, y: o.y }); }
      if (!find(m, o.target)) o.target = by.id;
      o.hurtT = m.t;
    });
  }
  function cleared(m, b, by) {
    var C = D.camps[b.kind], team = by ? by.team : -1;
    b.act = 'ko'; b.actT = 0; b.target = 0; b.wind = 0; b.effects = []; b.homeward = false; b.back = 1e9;
    if (by) by.camps++;
    if (C.pay && by) {
      var here = m.heroes.filter(function (h) { return h.team === team && h.hp > 0 && (h === by || dist(h, b) <= D.share); });
      here.forEach(function (h) { gain(m, h, C.pay.xp / C.count / here.length, C.pay.manik / C.count / here.length); });
      emit(m, 'last', { who: by.id, x: Math.round(b.x), y: Math.round(b.y), manik: C.pay.manik / C.count / here.length * (1 + m.short[by.team]) });
    }
    if (m.camps.some(function (o) { return o.camp === b.camp && o.hp > 0; })) return;
    m.camps.forEach(function (o) { if (o.camp === b.camp) { o.back = m.t + C.every; o.warned = false; } });
    if (C.gift) m.heroes.forEach(function (h) { if (h.team === team) pay(h, C.gift); });
    emit(m, 'cleared', { kind: b.kind, team: team, by: by ? by.id : 0, x: Math.round(b.x), y: Math.round(b.y), court: C.court !== undefined });
    if (C.boon && by) awardBoss(m, team, b.kind, m.t + D.cheer.last);
    if (b.kind === 'gergasi') march(m, team);
  }
  function march(m, team) {   // the giant walks with the winners, down the lane where the enemy has fewer towers left
    var left = [0, 1, 2].map(function (lane) { return (standing(m, 1 - team, 'outer', lane) ? 1 : 0) + (standing(m, 1 - team, 'inner', lane) ? 1 : 0); });
    var least = Math.min.apply(null, left), lane = left.filter(function (n) { return n === least; }).length > 1 ? 1 : left.indexOf(least);
    var S = D.laskar.giant, p = M.lanePoint(lane, team ? M.laneLen[lane] - 40 : 40);
    m.laskar.push({ id: ++m.lastId, type: 'laskar', team: team, kind: 'giant', lane: lane, x: p.x, y: p.y, fx: team ? -1 : 1, hp: S.hp, max: S.hp, power: S.power,
      act: 'walk', actT: 0, cd: 0, wind: 0, target: 0, side: 0, effects: [], hurtT: -99 });
    emit(m, 'giant', { team: team, lane: lane, x: Math.round(p.x), y: Math.round(p.y) });
  }
  function stepBeast(m, b, dt) {
    var C = D.camps[b.kind], i, u, d;
    if (b.off && b.hp <= 0) { if (b.actT < 9) b.actT += dt; return; }   // the boss that is here now has no use for a second one
    b.actT += dt; b.cd -= dt;
    if (b.hp <= 0) {
      if (C.court !== undefined && !b.warned && m.t >= b.back - D.warn) {
        if (C.boss) { become(m, another(m)); C = D.camps[b.kind]; }
        m.camps.forEach(function (o) { if (o.camp === b.camp) o.warned = true; });
        emit(m, 'soon', { kind: b.kind });
      }
      if (m.t < b.back) return;
      b.max = b.hp = C.hp; b.x = b.hx; b.y = b.hy; b.act = 'stand'; b.actT = 0; b.cd = 0.5; b.asleep = !!C.grow; b.hurtT = -99;
      if (b.asleep) b.act = 'sleep';
      if (!m.camps.some(function (o) { return o.camp === b.camp && o !== b && o.hp > 0; })) emit(m, 'rise', { kind: b.kind, x: b.x, y: b.y });
      return;
    }
    if (b.asleep) { b.max = b.hp = C.hp + C.grow * Math.max(0, m.t - C.first) / 60; return; }   // stronger the longer it sleeps
    for (i = b.effects.length - 1; i >= 0; i--) if ((b.effects[i].left -= dt) <= 0) b.effects.splice(i, 1);
    if (b.jump) {   // Terkam: the last quarter of a second is in the air
      var j = b.jump, step = Math.min(1, dt / Math.max(dt, j.left));
      if (j.left <= 0.26) M.move(b, (j.x - b.x) * step, (j.y - b.y) * step, HR);
      if ((j.left -= dt) <= 0) b.jump = null;
    }
    if (effect(b, 'stun')) { b.wind = 0; b.act = 'stand'; return; }
    var slow = effect(b, 'slow'), pace = C.speed * (1 - (slow ? slow.amount : 0)) * dt, far = Math.hypot(b.x - b.hx, b.y - b.hy);
    if (b.homeward) {
      b.hp = Math.min(b.max, b.hp + b.max * (C.heavy ? 0.06 : 0.25) * dt);
      if (far > 4) { walk(b, b.hx, b.hy, pace * 1.6); return; }
      if (b.act === 'walk') { b.act = 'stand'; b.actT = 0; }
      if (b.hp < b.max && m.t - b.hurtT > 1) return;   // hit again at home: it turns round and fights
      b.homeward = false; b.target = 0;
      if (C.grow && b.hp >= b.max) { b.asleep = true; b.act = 'sleep'; b.actT = 0; }
      return;
    }
    var t = find(m, b.target);
    if (t && t.rock) {   // he is stone: somebody else, or it waits until he is himself again
      if (!near(b.x, b.y, 120, 2, true).some(function (u) { return u.type === 'hero' && u.seen; })) { b.wind = 0; if (b.act === 'walk') b.act = 'stand'; return; }
      t = null;
    }
    if (!t || t.hp <= 0 || !t.seen || dist(t, b) > 170 || C.blows && b.cd <= 0 && dist(t, b) > C.range) {   // the nearest one who is still about, or home
      t = null;
      var list = m.t - b.hurtT < (C.heavy ? 10 : 6) ? near(b.x, b.y, 120, 2, true) : [];
      // two who lean against it are equally near: then they take turns, or it would always be the one on the left
      for (i = 0, d = 1e9; i < list.length; i++) { u = list[i]; if (u.type !== 'hero' || !u.seen) continue; var way = dist(u, b); if (way < d - 1e-6 || t && way < d + 1e-6 && (u.id * 7 + (b.turn || 0) * 3) % 10 < (t.id * 7 + (b.turn || 0) * 3) % 10) { d = way; t = u; } }
      b.target = t ? t.id : 0;
      if (!t) { b.wind = 0; if (b.act === 'walk') b.act = 'stand'; if (m.t - b.hurtT > (C.heavy ? 10 : 2) && (far > 6 || b.hp < b.max || C.grow)) b.homeward = true; return; }
    }
    if (far > D.leash) { b.homeward = true; b.wind = 0; b.target = 0; return; }
    d = dist(t, b);
    if (b.wind > 0) {
      if ((b.wind -= dt) > 0) return;
      b.wind = 0;
      if (C.shot) shoot(m, b, t, 'wail', C.shot, b.power);
      else if (d <= C.range + 16) hurt(m, t, b.power, b, 'claw');
      return;
    }
    if (Math.abs(t.x - b.x) > 2) b.fx = t.x > b.x ? 1 : -1;
    if (d <= C.range) {
      if (b.cd <= 0) {
        b.cd = 1 / C.rate; b.act = 'attack'; b.actT = 0;
        if (C.blows) strikeOut(m, b, C, t, d);
        else b.wind = 0.28;
      } else if (b.act !== 'attack' && b.act !== 'cast' || b.actT > (C.swing || 0.5)) { if (b.act !== 'stand') { b.act = 'stand'; b.actT = 0; } }
    } else if (C.blows && ((b.act === 'attack' || b.act === 'cast') && b.actT < C.swing || far > C.r * 2 && Math.hypot(t.x - b.hx, t.y - b.hy) > far)) {
      if (b.act === 'walk') { b.act = 'stand'; b.actT = 0; }   // the Gergasi and the bosses do not leave their ring
    } else if (C.speed) walk(b, t.x, t.y, pace);
  }
  function reaches(sk, d) { return d <= (sk.shape === 'slam' ? sk.r : sk.range || sk.leap || sk.ahead + sk.r * 0.6) + 4; }
  // The Gergasi and the bosses: two blows by turns, all round them or at the one in front. The first is drawn as an attack, the second as a cast
  function strikeOut(m, b, C, t, d) {
    var slot = b.turn++ % 2, ux = d > 1 ? (t.x - b.x) / d : (t.fx || (t.team ? -1 : 1)) < 0 ? -1 : 1, uy = d > 1 ? (t.y - b.y) / d : 0, sk, z, far;   // whoever leapt right onto him: the way they look
    if (!reaches(C.blows[slot], d) && reaches(C.blows[1 - slot], d)) slot = 1 - slot;
    sk = C.blows[slot]; b.act = slot ? 'cast' : 'attack';
    if (sk.shape === 'slam') { zone(m, b, sk, slot, b.x, b.y).bound = true; return; }
    if (sk.shape === 'line') { z = zone(m, b, sk, slot, b.x, b.y); z.shape = 'line'; z.len = sk.range; z.ax = ux; z.ay = uy; z.held = true; return; }
    if (sk.many) {   // the Kraken's arms: one under each of the nearest, but never two on the same spot
      var spots = [t], list = near(b.x, b.y, sk.range, 2, true).filter(function (u) { return u.type === 'hero' && u !== t && u.seen; }).sort(function (p, q) { return dist(p, b) - dist(q, b) || p.id - q.id; });
      list.forEach(function (u) { if (spots.length < sk.many && spots.every(function (o) { return dist(o, u) > sk.r; })) spots.push(u); });
      spots.forEach(function (u) { zone(m, b, sk, slot, u.x, u.y).held = true; });
      return;
    }
    far = sk.leap ? Math.max(0, d - 10) : Math.min(sk.ahead, C.boss ? Math.max(d, C.r + 8) : sk.ahead);   // the ground stays marked where he aimed, so you can step aside
    z = zone(m, b, sk, slot, b.x + ux * far, b.y + uy * far);
    z.held = true;
    if (sk.leap) b.jump = { x: z.x, y: z.y, left: sk.wait };
  }
  function walk(b, x, y, pace) {
    var way = M.steer(b.x, b.y, x, y);
    if (b.act !== 'walk') { b.act = 'walk'; b.actT = 0; }
    if (Math.abs(way.x) > 0.2) b.fx = way.x > 0 ? 1 : -1;
    M.move(b, way.x * pace, way.y * pace, HR);
  }

  // ------------------------------------------------------------------ towers
  // Manjanik throws a stone where most of them stand, Sinar burns the line that crosses most of them. A hero counts as three.
  // They stay where they were aimed. Nothing lands further out than the tower's shots reach
  function loose(m, t, T, list) {
    var slot = t.turn % T.powers.length, sk = skillOf(t, slot), line = sk.shape === 'line', best = null, most = 0;
    list = list.filter(function (u) { return u.seen !== false; });
    list.forEach(function (u) {
      var d = dist(u, t) || 1, far = line ? d : Math.min(d, C.range(t) - sk.r), ax = (u.x - t.x) / d, ay = (u.y - t.y) / d;
      var spot = { x: t.x + (line ? 0 : ax * far), y: t.y + (line ? 0 : ay * far), ax: ax, ay: ay, r: sk.r, len: sk.range, shape: sk.shape }, n = -d * 0.001;
      list.forEach(function (o) { if (inZone(spot, o.x, o.y, 2)) n += o.type === 'hero' ? 3 : 1; });
      if (n > most) { most = n; best = spot; }
    });
    if (!best) return;
    var z = zone(m, t, sk, slot, best.x, best.y);
    if (line) { z.shape = 'line'; z.len = sk.range; z.ax = best.ax; z.ay = best.ay; }
    t.powerCd = sk.cd; t.turn++;
  }
  function stepTower(m, t, dt) {
    var T = D.towers[t.tier], range = C.range(t), foe = 1 - t.team, list, i, u;
    if ((m.n + t.id) % 5 === 0) {   // is there anyone with the attackers to draw its fire?
      t.escort = false; t.held = m.heroes.some(function (h) { return h.team === t.team && h.hp > 0 && dist(h, t) < D.by; });
      list = near(t.x, t.y, range, foe);
      for (i = 0; i < list.length; i++) if (list[i].type === 'laskar') { t.escort = true; break; }
    }
    if (T.mend && t.hp < t.max && m.t - t.hurtT > T.mend.after && m.n % 15 === 0) t.hp = Math.min(t.max, t.hp + t.max * T.mend.part * 15 * dt);   // twice a second, so that guests need no more packets
    t.cd -= dt; t.powerCd -= dt;
    var target = t.target ? find(m, t.target) : null;
    if (target && target.rock) { target = null; t.target = 0; t.ramp = 0; }   // it lets go of a stone at once
    if (t.cd > 0) return;
    var pick = null, angry = null, best = 1e9;
    list = near(t.x, t.y, range, foe);
    for (i = 0; i < list.length; i++) {
      u = list[i];
      if (u.type === 'hero' && u.seen && m.t - u.hitHeroT < 1.2) {
        var victim = find(m, u.hitHero);
        if (victim && victim.team === t.team && dist(victim, t) <= range + 10 && (!angry || dist(u, t) < dist(angry, t))) angry = u;
      }
    }
    if (angry) pick = angry;
    else if (target && target.hp > 0 && target.team === foe && target.seen !== false && dist(target, t) <= range) pick = target;
    else {
      for (i = 0; i < list.length; i++) {
        u = list[i];
        if (u.seen === false) continue;
        var d = dist(u, t) + (u.type === 'hero' ? 1000 : 0);
        if (d < best) { best = d; pick = u; }
      }
    }
    if (!pick) { t.target = 0; t.ramp = 0; t.cd = 0.1; t.powerCd = Math.max(t.powerCd, D.towerPowers.first); return; }
    if (t.powerCd <= 0) loose(m, t, T, list);
    if (pick.id !== t.target) { t.ramp = 0; t.target = pick.id; }
    var power = (T.power + T.grow * m.t / 60) * (1 + C.boost(t, 'garang'));
    if (pick.type === 'hero') { power *= 1 + Math.min(D.towerRampMax, D.towerRamp * t.ramp); t.ramp++; }
    t.cd = 1 / (1 + t.beat);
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
  function step(m, inputs, dt, orders) {   // orders: what each Commander asks for, [River's, Rimba's]
    if (m.phase === 'done') return m;
    dt = dt || D.step;
    m.t += dt; m.n++;
    var i, n, back = m.n & 1;   // teams take turns at going first
    keep(m.events, function (e) { return m.t - e.t < 2; });
    if (m.pings.length) keep(m.pings, function (p) { return m.t - p.t < D.ping.answer; });
    if (!m.dusk && m.t >= D.times.dusk) { m.dusk = true; emit(m, 'dusk', {}); }
    if (m.t >= D.times.last && m.t - dt < D.times.last) emit(m, 'dusk', { last: true });   // the last night
    Night.sky(m);
    wave(m);
    fill(m);
    sight(m);
    n = m.heroes.length;
    for (i = 0; i < n; i++) { var k = back ? n - 1 - i : i; stepHero(m, m.heroes[k], inputs && inputs[k], dt); }
    n = m.laskar.length;
    for (i = 0; i < n; i++) { var l = m.laskar[back ? n - 1 - i : i]; if (l.hp > 0) stepLaskar(m, l, dt, (l.id + m.n) % 3 === 0); }
    for (i = 0; i < m.camps.length; i++) (m.camps[i].home === undefined ? stepBeast : Night.step)(m, m.camps[i], dt);
    n = m.towers.length;
    if (m.n % 15 === 0) { var up = [0, 0]; m.towers.forEach(function (o) { if (o.hp > 0) up[o.team]++; }); m.behind = [Math.max(0, up[1] - up[0]), Math.max(0, up[0] - up[1])];
      var xp = [300, 300]; m.heroes.forEach(function (h) { xp[h.team] += h.xp; }); m.short = [0, 1].map(function (t) { return clamp((xp[1 - t] / xp[t] - 1) * D.catch.part, 0, D.catch.max); }); }
    for (i = 0; i < n; i++) { var t = m.towers[back ? n - 1 - i : i]; if (t.hp > 0) stepTower(m, t, dt); }
    Crowd.step(m);
    C.step(m, orders, dt);
    keep(m.shots, function (s) { return stepShot(m, s, dt); });
    keep(m.zones, function (z) { return stepZone(m, z, dt); });
    keep(m.laskar, alive);
    return m;
  }

  // ------------------------------------------------------------------ help with aiming (a tap, a bot, or the drawn shape)
  // Where to throw this skill by itself: { ax, ay, hero: it is aimed at a hero, any: it is aimed at anyone }
  function aim(m, h, slot, miss) {
    var sk = skillOf(h, slot), f = form(sk), spot = f.kind === 'spot', best = null, score = -1;
    var full = sk.shape === 'hop' || sk.shape === 'decoy' ? 110 : f.kind === 'ring' ? f.r : (f.len || 0) + (spot ? f.r * 0.6 : 0);
    if (f.kind === 'none' || f.kind === 'ring' && f.blind) return { ax: 0, ay: 0, hero: false, any: false };
    var list = near(h.x, h.y, full, h.team, true).filter(function (u) { return u.type === 'hero' ? u.seen : !u.asleep && !f.one; });
    list.forEach(function (u) {
      var s;
      if (u.type === 'hero') s = 1000 + (h.lock === u.id ? 5000 : 0) + (1 - u.hp / u.max) * 300 - dist(h, u) * 0.5;
      else if (u.type === 'beast') s = 9 - dist(h, u) * 0.05;
      else if (spot || sk.shape === 'cone') s = 10 + list.filter(function (o) { return dist(o, u) < (sk.r || 30); }).length - dist(h, u) * 0.001;
      else s = 20 - dist(h, u) * 0.1;
      if (s > score) { score = s; best = u; }
    });
    if (!best) { var part = sk.shape === 'leap' ? 1 : 0.7; return { ax: h.fx * part, ay: h.fy * part, hero: false, any: false }; }   // nobody there: a leap goes as far as it can, so that he clears the trees before him
    var d = dist(h, best), t = sk.shape === 'bolt' ? d / sk.speed : sk.draw ? d / sk.range * (sk.last - sk.rest) * 0.5 : (sk.wait || 0) * 0.8 + (sk.shape === 'leap' ? sk.time : 0);
    var x = best.x + (best.vx || 0) * t + (miss ? miss.x : 0) - h.x, y = best.y + (best.vy || 0) * t + (miss ? miss.y : 0) - h.y, n = Math.hypot(x, y) || 1;
    if (!spot) return { ax: x / n, ay: y / n, hero: best.type === 'hero', any: true, on: best.id };
    var k = Math.min(1, n / sk.range) / n;
    return { ax: x * k, ay: y * k, hero: best.type === 'hero', any: true, on: best.id };
  }
  // would this throw touch an enemy hero right now? (the drawn shape turns gold)
  function touches(m, h, slot, ax, ay) {
    var sk = skillOf(h, slot), f = form(sk), d = Math.hypot(ax, ay) || 1;
    if (f.blind) return false;
    return m.heroes.some(function (u) {
      if (u.team === h.team || u.hp <= 0 || !u.seen) return false;   // the shape must not give away someone in a bush
      if (f.kind === 'cone') return inCone(h, ax / d, ay / d, sk, u);
      if (f.kind === 'ring') return dist(h, u) <= f.r + 4;
      if (f.kind === 'spot') return Math.hypot(u.x - h.x - ax * f.len, u.y - h.y - ay * f.len) <= f.r + 4;
      if (f.kind !== 'line') return false;
      var along = clamp(((u.x - h.x) * ax + (u.y - h.y) * ay) / d, 0, f.len);
      return Math.hypot(u.x - h.x - ax / d * along, u.y - h.y - ay / d * along) <= f.half + HR * 0.8;
    });
  }

  // ------------------------------------------------------------------ what each hero did better than anyone: { hero id: [names, best first] }
  var HONOURS = [['Most knockouts', function (h) { return h.kos; }], ['Longest streak', function (h) { return h.best >= 3 ? h.best : 0; }], ['Most towers', function (h) { return h.razed; }],
    ['Best healer', function (h) { return h.mended >= 300 ? h.mended : 0; }], ['Best helper', function (h) { return h.helps; }], ['Hardest hitter', function (h) { return h.dealt; }],
    ['Toughest', function (h) { return h.taken / (1 + h.falls); }], ['Best hunter', function (h) { return h.camps; }], ['Firmest grip', function (h) { return h.held; }],
    ['Laskar sweeper', function (h) { return h.lasts; }], ['Richest', function (h) { return h.manik + h.items.reduce(function (n, id, i) { return n + paid(id, h.tiers[i]); }, 0); }]];
  function honours(m) {
    var out = {};
    m.heroes.forEach(function (h) { out[h.id] = []; });
    HONOURS.forEach(function (q) {
      var top = Math.max.apply(null, m.heroes.map(q[1]));
      if (top > 0) m.heroes.forEach(function (h) { if (q[1](h) === top) out[h.id].push(q[0]); });
    });
    return out;
  }

  // ------------------------------------------------------------------ the best player of each team: [{ id, why }, { id, why }]
  // Knockouts, helps, manik earned and falls count for more than everything else together. Every kind of work counts as a share
  // of what the whole team did, so a healer or a shield can earn it too, and so can the best of the team that lost.
  // [what, points for all of it, how much there must be at least before the share is full]
  var WORK = [['kos', 34, 4], ['helps', 28, 4], ['earned', 22, 4000], ['dealt', 18, 3000], ['taken', 16, 3000], ['mended', 9, 2500], ['razed', 8, 3], ['held', 7, 12], ['camps', 4, 6], ['lasts', 3, 40]], FALLS = 24;
  // some heroes collect more of this than others in every match, so most of that (seven tenths) is expected of them; all of it
  // would name a hero with a poor score too often (420 matches of bots; tools/sim-moba.mjs: mvp)
  var USUAL = { bongsu: 13, maya: 11.3, sekawan: 13, kelam: 7.5, sejinjang: 7.8, ledang: 11.2, naga: 12.2, tanggang: 16.7, tuah: 7, taruna: 4.6, damit: 11.5, santubong: 10.7, badang: 6.3, pelita: 8.8, bualang: 9.2, belalang: 10.4, kancil: 10.1, lampai: 10.6, kesuma: 8.2, semaun: 10.4 };
  // Everyone in order: { teams: [[the best of the team, .. the fifth], [..]], all: [the best of both teams, .. the tenth] }, each { id, sum, why }.
  // Over both teams, the team that did more of the work, and the one that won, lifts all of its heroes by the same. So the two lists never
  // disagree about two heroes of one team, and the best of a losing team can still be first.
  var LIFT = 0.4, WON = 5;
  function ranking(m) {
    function got(h, k) { return Math.round((h[k] || 0) * 100) / 100; }   // as a room sends it, so that every screen names the same one
    function order(a, b) { return Math.abs(b.sum - a.sum) > 1e-9 ? b.sum - a.sum : a.id - b.id; }
    var work = [], teams = [0, 1].map(function (team) {
      var list = m.heroes.filter(function (h) { return h.team === team; });
      var all = work[team] = WORK.map(function (w) { return list.reduce(function (n, h) { return n + got(h, w[0]); }, 0); });
      var falls = Math.max(5, list.reduce(function (n, h) { return n + h.falls; }, 0));
      return list.map(function (h) {
        var parts = WORK.map(function (w, i) { return { what: w[0], share: all[i] ? got(h, w[0]) / all[i] : 0, points: w[1] * got(h, w[0]) / Math.max(w[2], all[i]) }; });
        var sum = parts.reduce(function (n, p) { return n + p.points; }, 0) - FALLS * h.falls / falls - (h.mix ? D.own.weapons[h.mix.weapon].usual : USUAL[h.kind] || 10);
        return { id: h.id, sum: sum, why: parts.filter(function (p) { return p.points > 0; }).sort(function (a, b) { return b.points - a.points; }) };
      }).sort(order);
    });
    var all = [];
    teams.forEach(function (list, team) {
      var lift = WORK.reduce(function (n, w, i) { var mine = work[team][i], both = mine + work[1 - team][i]; return n + w[1] * (mine - both / 2) / Math.max(w[2], both); }, 0) * LIFT + (m.winner === team ? WON : 0);
      list.forEach(function (q) { all.push({ id: q.id, sum: q.sum + lift, why: q.why }); });
    });
    return { teams: teams, all: all.sort(order) };
  }
  function mvp(m) { return ranking(m).teams.map(function (list) { return list[0]; }); }

  Rise.wire({ emit: emit, random: random, refit: refit });
  C.wire({ emit: emit, near: near, mend: mend, effect: effect, afflict: afflict, zone: zone, shoot: shoot, ping: ping });
  Crowd.wire({ emit: emit, effect: effect });
  Night.wire({ emit: emit, near: near, find: find, effect: effect, dist: dist, hurt: hurt, gain: gain, walk: walk });
  LC.Moba = { FUSE: FUSE, barrels: barrels, pile: pile, mark: mark, ranking: ranking, create: create, spec: spec, mates: mates, canSwap: canSwap, songOf: songOf, life: life, kos: kos, gear: gearOf, solid: pushOut, cooldown: cooldown, canBuy: canBuy, allowed: allowed, places: places, tier: tierOf, price: price, nextItem: nextItem, worth: worth, honours: honours, mvp: mvp, step: step, aim: aim, touches: touches, pickTarget: pickTarget, near: near, find: find, fill: fill, drift: drift,
    globalTarget: globalTarget,
    guarded: guarded, led: led, unled: unled, standing: standing, targetable: targetable, maxOf: maxOf, power: powerOf, defence: defenceOf, damage: damage, speed: speedOf,
    skill: skillOf, kept: keptSkill, castOf: castOf, tiger: tigerOf, range: rangeOf, boon: boonOf, become: become, awardBoss: awardBoss, bossPower: bossPower, powerTargets: powerTargets, opened: opened, bound: bound, effect: effect, form: form, inZone: inZone, sight: sight, rate: rateOf, tempo: tempoOf, reach: reach, blow: function (h) { return blowOf(h) * lightness(h); }, mend: mend, heavy: heavy, landing: landing, dist: dist, clean: clean, hurt: hurt, gain: gain, random: random,
    xpPart: function (h) { return h.level >= 10 ? 1 : (h.xp - D.xp[h.level - 1]) / (D.xp[h.level] - D.xp[h.level - 1]); } };
})(window.LC);
