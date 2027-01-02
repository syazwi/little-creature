// Lima Pendekar: the rules. Usage: node tools/test-moba.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const LC = {};
for (const file of ['moba-data.js', 'moba-own.js', 'moba-map.js', 'moba-command.js', 'moba-crowd.js', 'moba-night.js', 'moba-rise.js', 'moba-sim.js', 'moba-bots.js', 'moba-murai.js', 'moba-moves.js']) {
  runInNewContext(readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8'), { window: { LC } });
}
const { Moba: S, MobaBots, MobaData: D, MobaMap: M, MobaNight: Night, Murai, MobaOwn: Own } = LC, dt = D.step;
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what || 'value'}: ${a} is not within ${by} of ${b}`);
const plain = (v) => JSON.parse(JSON.stringify(v));
let checks = 0;
// MOBA_PART=1/4: only the first of four parts, so that four can run side by side
const [part, parts] = (process.env.MOBA_PART || '1/1').split('/').map(Number); let asked = 0;
function test(name, run) { if (asked++ % parts !== part - 1) return; try { run(); checks++; } catch (e) { console.error(`FAILED: ${name}`); throw e; } }

// a match with the given heroes. quiet: no laskar, no camps, and towers do not shoot
function match(kinds, { quiet = true, seed = 7, leaders } = {}) {
  const m = S.create({ seed, leaders, heroes: kinds.map(([kind, team, x, y], i) => ({ kind, team, job: 'mid', name: `H${i}` })) });
  kinds.forEach(([, , x, y], i) => { if (x !== undefined) Object.assign(m.heroes[i], { x, y }); });
  if (quiet) { m.nextWave = 1e9; m.towers.forEach((t) => { t.cd = 1e9; }); m.camps.forEach((b) => { b.back = 1e9; }); }
  S.fill(m);
  return m;
}
// brings one camp in now, and returns its monsters
function camp(m, kind, far = false) {
  if (D.camps[kind].boss) S.become(m, kind);
  const first = m.camps.find((b) => b.kind === kind && (far ? b.x > 800 : b.x <= 813)), list = m.camps.filter((b) => b.camp === first.camp && !b.off);
  list.forEach((b) => { b.back = 0; b.warned = true; });
  S.step(m, [], dt);
  return list;
}
function run(m, seconds, inputs = [], each) {
  for (let i = 0; i < Math.round(seconds / dt) && m.phase === 'play'; i++) { S.step(m, inputs, dt); if (each) each(m); }
  return m;
}
const seen = (m, seconds, inputs) => { const list = []; run(m, seconds, inputs, () => list.push(...m.events.filter((e) => e.t === m.t))); return list; };
const once = (m, i, input) => { const inputs = []; inputs[i] = input; S.step(m, inputs, dt); };
const level = (m, h, n) => { while (h.level < n) S.gain(m, h, D.xp[h.level] - h.xp, 0); h.hp = h.max; };
const laskar = (m, team, x, y, more) => { const l = { id: ++m.lastId, type: 'laskar', team, kind: 'spear', lane: 1, x, y, fx: 1, hp: 320, max: 320, power: 14, act: 'walk', actT: 0, cd: 1e9, wind: 0, target: 0, side: 0, effects: [], hurtT: -99, ...more }; m.laskar.push(l); S.fill(m); return l; };

// ------------------------------------------------------------------ the map
test('map: the halves match', () => {
  for (const [x, y, w, h] of M.walls) for (const t of [[1600 - x - w, y, w, h], [x, 960 - y - h, w, h]]) assert.ok(M.walls.some((o) => o.every((v, i) => v === t[i])), `${t} has no twin`);
  M.towerSpots(0).forEach((t, i) => { const o = M.towerSpots(1)[i]; assert.equal(t.x + o.x, 1600); assert.equal(t.y, o.y); });
});
test('map: the way to walk is the same on both sides, so neither team has shorter ways home', () => {
  let n = 0;
  for (let i = 0; i < 400; i++) { const x = 20 + i * 397.3 % 1560, y = 20 + i * 211.7 % 920, tx = 30 + i * 733.1 % 1540, ty = 20 + i * 577.9 % 920; if (M.blocked(x, y, 8) || M.blocked(tx, ty, 8)) continue; const a = M.steer(x, y, tx, ty), b = M.steer(1600 - x, y, 1600 - tx, ty); n++; near(a.x, -b.x, 1e-6, `from ${x}, ${y} to ${tx}, ${ty}`); near(a.y, b.y, 1e-6); }
  assert.ok(n > 200);
});
test('map: everything can be reached', () => {
  const step = 8, cols = 1600 / step, seen = new Set();
  const walk = (x, y) => { const q = [[x / step | 0, y / step | 0]]; seen.add(q[0].join()); while (q.length) { const [c, r] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${c + a},${r + b}`; if (c + a < 0 || c + a > cols || seen.has(k) || M.blocked((c + a) * step, (r + b) * step, 8)) continue; seen.add(k); q.push([c + a, r + b]); } } };
  walk(40, 480);
  const goals = [[1560, 480], ...M.camps.map((c) => [c.x, c.y]), ...M.court.rings.map((c) => [c.x, c.y]), ...[0, 1].flatMap((t) => M.towerSpots(t).map((s) => [s.x, s.y]))];
  for (const [x, y] of goals) assert.ok(seen.has(`${Math.round(x / step)},${Math.round(y / step)}`), `${x}, ${y} cannot be reached`);
  for (let x = 8; x < 1600; x += 8) for (let y = 8; y < 960; y += 8) if (!M.blocked(x, y, 8)) assert.ok(seen.has(`${x / step},${y / step}`), `a pocket at ${x}, ${y}`);
});
test('map: path finding reaches every goal from both fountains', () => {
  for (const from of [40, 1560]) for (const goal of [...M.camps, ...M.court.rings, { x: 1600 - from, y: 480 }, { x: 800, y: 176 }, { x: 800, y: 784 }]) {
    const e = { x: from, y: 480 };
    let n = 0;
    while (Math.hypot(e.x - goal.x, e.y - goal.y) > 4 && n++ < 1500) { const w = M.steer(e.x, e.y, goal.x, goal.y); M.move(e, w.x * 2.5, w.y * 2.5, 8); }
    assert.ok(n < 1500, `no way from ${from} to ${goal.x}, ${goal.y}: stopped at ${e.x.toFixed(0)}, ${e.y.toFixed(0)}`);
  }
});
test('map: lanes are clear, the court is neutral', () => {
  M.lanes.forEach((_, lane) => { for (let d = 0; d <= M.laneLen[lane]; d += 4) { const p = M.lanePoint(lane, d); assert.ok(!M.blocked(p.x, p.y, 8), `lane ${lane} is blocked at ${p.x}, ${p.y}`); } });
  const c = M.court;
  for (const t of [...M.towerSpots(0), ...M.towerSpots(1)]) assert.ok(Math.hypot(Math.max(c.x - t.x, t.x - c.x - c.w, 0), Math.max(c.y - t.y, t.y - c.y - c.h, 0)) > D.towers[t.tier].range, 'a tower reaches the court');
  for (const [x, y, w, h] of M.bushes) assert.ok(x + w <= c.x || x >= c.x + c.w || y + h <= c.y || y >= c.y + c.h, 'a bush in the court');
});
test('nothing reaches further than 120', () => {
  for (const k of D.order) { const h = D.heroes[k]; if (h.hp) for (const r of [h.range, ...h.skills.filter((s) => s.id !== 'dentum').map((s) => s.range || 0)]) assert.ok(r <= 120, `${k} reaches ${r}`); }   // Pak Damit's great cannon is the one exception
  for (const k of D.order) for (const s of D.heroes[k].skills) for (const p of s.parts || []) assert.ok((p.range || 0) <= 120, `${k}: ${s.id} reaches ${p.range}`);
  for (const t of Object.values(D.towers)) assert.ok(t.range <= 120);
  for (const [k, C] of Object.entries(D.camps)) { assert.ok(C.range <= 120, k); for (const q of C.blows || []) { const far = q.shape === 'slam' ? q.r : q.shape === 'line' ? q.range : (q.range || q.leap || q.ahead) + q.r; assert.ok(far <= 120, `${k}: ${q.id} reaches ${far}`); } }
});
test('no boss of the upper ring knocks out a hero from full health in under 3 s', () => {
  for (const kind of D.bosses) for (const hero of D.order) {
    const m = match([[hero, 0, 0, 0]]), h = m.heroes[0], list = camp(m, kind), g = list[0]; level(m, h, 2); let t = 0, first = 0;   // the first boss comes at 1:30
    for (; t < 12 && h.hp > 0; t += dt) { Object.assign(h, { x: g.hx + 24, y: g.hy, vx: 0, vy: 0 }); list.forEach((b) => { if (!b.target) S.hurt(m, b, 1, h, 'attack'); }); S.step(m, [], dt); if (!first && h.hp < h.max) first = t; }
    assert.ok(first > 0, `${kind} never hit ${hero}`); assert.ok(h.hp > 0 || t - first >= 3, `${kind} knocked out ${hero} in ${(t - first).toFixed(1)} s`);
  }
});

test('every moment of every move has a picture, also when the clock starts below zero', () => {
  for (const k of D.order) for (const act of ['stand', 'walk', 'attack', 'cast', 'ult', 'hurt', 'ko']) for (const t of [-3, -0.4, -0.01, 0, 0.2, 0.5, 2, 700]) for (const part of [0, 1, 2]) {
    assert.match(LC.MobaMoves.frame(k, act, t, { part, turn: part, slot: part % 2, id: part }), new RegExp(`^${k}_[a-z]+(\\dm?|_in|_out)$`), `${k} ${act} ${t}`);
  }
});

// ------------------------------------------------------------------ the same match twice
const five = () => [0, 1].flatMap((team) => D.jobOrder.map((job, i) => ({ kind: (team ? ['kesuma', 'lampai', 'belalang', 'badang', 'kancil'] : ['semaun', 'bualang', 'belalang', 'pelita', 'kancil'])[i], team, job, bot: true })));
function bots(seed, seconds, keep) {
  let m = S.create({ seed, heroes: five() }), inputs = [];
  for (let i = 0; i < seconds * 30 && m.phase === 'play'; i++) {
    if (keep && i === 900) { m = plain(m); inputs = plain(inputs); }   // through text and back, half way
    MobaBots.fill(m, inputs, 'normal'); S.step(m, inputs, dt);
  }
  return m;
}
test('the same seed gives the same match', () => {
  const a = JSON.stringify(bots(11, 90));
  assert.equal(JSON.stringify(bots(11, 90)), a);
  assert.equal(JSON.stringify(bots(11, 90, true)), a, 'the state does not survive JSON');
  assert.notEqual(JSON.stringify(bots(12, 90)), a);
});

// ------------------------------------------------------------------ damage
test('the damage formula, Kulit Batu and shields', () => {
  const m = match([['belalang', 0, 800, 480], ['badang', 1, 850, 480]]), [a, b] = m.heroes;
  near(S.hurt(m, b, 100, a, 'attack'), 50 * 100 / 130, 0.01, 'the first hit after 6 s does half');
  near(S.hurt(m, b, 100, a, 'attack'), 100 * 100 / 130, 0.01, 'the next one does it all');
  const hp = b.hp;
  b.shield = 50; b.shieldLeft = 3;
  S.hurt(m, b, 130, a, 'attack');
  near(b.hp, hp - 50, 0.01, 'a shield of 50 takes half of 100');
  assert.equal(b.shield, 0);
  assert.equal(S.hurt(m, b, NaN, a, 'attack'), 0); assert.equal(S.hurt(m, b, -5, a, 'attack'), 0);
  near(b.hp, hp - 50, 0.01);
});
test('attacks: wind-up, moving cancels it, the cooldown is spent', () => {
  const m = match([['badang', 0, 800, 480], ['belalang', 1, 818, 480]]), [a, b] = m.heroes;
  once(m, 0, { attack: true });
  assert.ok(a.wind > 0 && a.atkCd > 1);
  once(m, 0, { x: -1 });
  assert.equal(a.wind, 0); assert.ok(a.atkCd > 1); assert.equal(b.hp, b.max);
  const hits = seen(m, 3, [{ attack: true }]).filter((e) => e.type === 'hit');
  assert.equal(hits.length, 2, 'two blows at 0.8 a second');
  near(hits[0].amount, 48 * 100 / 114, 1);
});
test('attacks: the target order', () => {
  const m = match([['belalang', 0, 800, 480], ['badang', 1, 870, 480], ['lampai', 1, 800, 560]]), [a, b, c] = m.heroes;
  const [monster] = camp(m, 'raptor'), tower = m.towers.find(t => t.team === 1 && t.tier === 'outer');
  Object.assign(monster, { x: 805, y: 480 });
  Object.assign(tower, { x: 810, y: 480 });
  c.hp = c.max * 0.2;
  const weak = laskar(m, 1, 780, 480, { hp: 30 }), full = laskar(m, 1, 790, 480);
  assert.equal(S.pickTarget(m, a), c, 'the hero with the least health');
  a.lock = b.id; assert.equal(S.pickTarget(m, a), b, 'the locked one'); a.lock = 0;
  c.x = 1500; S.fill(m); assert.equal(S.pickTarget(m, a), b, 'even a full hero comes before laskar');
  b.x = 1500; S.fill(m);
  assert.equal(S.pickTarget(m, a), weak, 'the laskar this blow finishes');
  weak.hp = 0; S.fill(m); assert.equal(S.pickTarget(m, a), full);
  full.hp = 0; S.fill(m); assert.equal(S.pickTarget(m, a), monster, 'monster before tower');
  monster.hp = 0; S.fill(m); assert.equal(S.pickTarget(m, a), tower, 'tower last');
});
test('every third dart slows', () => {
  const m = match([['belalang', 0, 800, 480], ['badang', 1, 880, 480]]);
  let slowed = 0;
  run(m, 2.9, [{ attack: true }], () => { if (S.effect(m.heroes[1], 'slow')) slowed = slowed || m.heroes[0].count; });
  assert.equal(slowed, 3);
});

// ------------------------------------------------------------------ towers
test('towers: laskar first, then a hero who hurts a friend', () => {
  const m = match([['belalang', 0, 1040, 400], ['badang', 1, 1060, 440]]), [a, b] = m.heroes;
  const t = m.towers.find((o) => o.team === 1 && o.tier === 'outer' && o.lane === 1); t.cd = 0;
  const l = laskar(m, 0, 980, 480);
  S.step(m, [], dt); assert.equal(t.target, l.id, 'laskar before heroes');
  S.hurt(m, b, 10, a, 'attack'); t.cd = 0;
  S.step(m, [], dt); assert.equal(t.target, a.id, 'the hero who hurt its friend');
});
test('towers: each shot at the same hero hurts more', () => {
  const m = match([['badang', 0, 980, 448]]), a = m.heroes[0], t = m.towers.find((o) => o.team === 1 && o.tier === 'outer' && o.lane === 1);
  t.cd = 0; level(m, a, 1); a.hurtT = 0;
  const hits = seen(m, 5, []).filter((e) => e.type === 'hit').map((e) => e.amount);
  assert.ok(hits.length >= 4); near(hits[1] / hits[0], 1.25, 0.03); near(hits[2] / hits[0], 1.5, 0.03);
});
test('a level 1 hero survives four tower shots', () => {
  for (const k of ['badang', 'belalang', 'lampai']) {
    const m = match([[k, 0, 980, 448]]), t = m.towers.find((o) => o.team === 1 && o.tier === 'outer' && o.lane === 1); t.cd = 0;
    const n = seen(m, 20, []).filter((e) => e.type === 'hit' && e.target === 1).length;
    assert.ok(n >= 4 && n <= 8, `${k} falls after ${n} shots`);
  }
});
// one tower ready to use its power, and shots that do nothing, so that only the power is measured
const armed = (m, tier, lane = 1) => { const t = m.towers.find((o) => o.team === 1 && o.tier === tier && (tier === 'core' || o.lane === lane)); t.cd = 0; t.powerCd = 0; return t; };
test('Manjanik: a marked circle, a second to step out, then the stone lands', () => {
  const P = D.towerPowers.manjanik, seenZone = (still) => {
    const m = match([['belalang', 0, 975, 480]]), h = m.heroes[0], t = armed(m, 'outer'); h.hp = h.max = 1e5;
    S.step(m, [], dt); const z = m.zones[0]; assert.ok(z && z.kind === 'manjanik' && z.team === 1 && z.by === t.id); near(z.wait, P.wait, 0.04, 'warning');
    t.cd = 1e9; m.shots.length = 0; assert.ok(Math.hypot(z.x - h.x, z.y - h.y) <= P.r, 'aimed at the hero');
    const list = seen(m, P.wait + 0.1, still ? [] : [{ x: -1, y: 0 }]); return { lost: 1e5 - h.hp, list, h };
  };
  const hit = seenZone(true), dodged = seenZone(false);
  assert.ok(hit.lost > 60, `only ${hit.lost}`); assert.ok(hit.h.effects.some((e) => e.kind === 'slow')); assert.ok(hit.list.some((e) => e.type === 'burst'));
  assert.equal(dodged.lost, 0, 'walking away is enough');
});
test('Sinar: a marked line from the tower, and stepping aside is enough', () => {
  const P = D.towerPowers.sinar, go = (input) => {
    const m = match([['belalang', 0, 1170, 480]]), h = m.heroes[0]; m.towers.find((o) => o.team === 1 && o.tier === 'outer' && o.lane === 1).hp = 0; const t = armed(m, 'inner'); h.hp = h.max = 1e5;
    S.step(m, [], dt); const z = m.zones[0]; assert.ok(z && z.kind === 'sinar' && z.shape === 'line'); near(z.wait, P.wait, 0.04, 'warning'); near(Math.hypot(z.ax, z.ay), 1, 1e-6, 'direction');
    t.cd = 1e9; m.shots.length = 0; run(m, P.wait + 0.1, input); return 1e5 - h.hp;
  };
  assert.ok(go([]) > 70); assert.equal(go([{ x: 0.3, y: 0.95 }]), 0);
});
test('tower powers: one every 8 s, the core takes turns, nothing beyond the reach of a shot', () => {
  const m = match([['badang', 0, 1410, 480]]), h = m.heroes[0]; m.towers.forEach((o) => { if (o.team === 1 && o.tier !== 'core') o.hp = 0; }); h.hp = h.max = 1e7; const t = armed(m, 'core'), kinds = [];
  run(m, 25, [], () => { h.x = 1410; h.y = 480; h.hp = 1e7; const z = m.zones.find((o) => o.by === t.id); if (z && !z.told) { z.told = true; kinds.push([z.kind, m.t]); if (z.kind === 'manjanik') assert.ok(Math.hypot(z.x - t.x, z.y - t.y) + z.r <= D.towers.core.range + 0.01); } });
  assert.deepEqual(kinds.map((k) => k[0]), ['manjanik', 'sinar', 'manjanik', 'sinar']); for (let i = 1; i < kinds.length; i++) assert.ok(kinds[i][1] - kinds[i - 1][1] >= 8 - 0.05);
  for (const P of [D.towerPowers.manjanik, D.towerPowers.sinar]) assert.ok((P.range || 0) <= D.towers.outer.range);
});
test('tower powers: not at once on arrival, and never at someone hidden', () => {
  const m = match([['belalang', 0, 975, 480]]), t = m.towers.find((o) => o.team === 1 && o.tier === 'outer' && o.lane === 1); m.heroes[0].hp = m.heroes[0].max = 1e6; t.cd = 0;
  run(m, D.towerPowers.first - 0.2); assert.equal(m.zones.length, 0); run(m, 1.3); assert.equal(m.zones.length, 1);
});
test('tower powers: laskar take less, and a falling tower takes its beam with it', () => {
  const m = match([['badang', 0, 60, 60]]), l = laskar(m, 0, 1170, 480, { hp: 1e4, max: 1e4, cd: 1e9 }); m.towers.find((o) => o.team === 1 && o.tier === 'outer' && o.lane === 1).hp = 0;
  const t = armed(m, 'inner'), power = D.towerPowers.sinar.dmg; S.step(m, [], dt); assert.equal(m.zones.length, 1); t.cd = 1e9; m.shots.length = 0; l.x = 1170; run(m, 1, [], () => { l.x = 1170; l.y = 480; });
  near(1e4 - l.hp, power[0] * D.towerPowers.sinar.laskar, power[1], 'to a laskar');
  const n = match([['belalang', 0, 1170, 480]]), h = n.heroes[0]; n.towers.find((o) => o.team === 1 && o.tier === 'outer' && o.lane === 1).hp = 0; const b = armed(n, 'inner'); h.hp = h.max = 1e5;
  S.step(n, [], dt); assert.equal(n.zones.length, 1); n.shots.length = 0; const was = h.hurtT; S.hurt(n, b, 1e6, h, 'attack'); run(n, 1.2); assert.equal(h.hurtT, was, 'burnt by a fallen tower');
});
test('a tower with one of its heroes near takes 35% from heroes without laskar, and all of it when nobody is there', () => {
  const m = match([['badang', 0, 1040, 300], ['badang', 1, 1500, 480]]), [a, b] = m.heroes, t = m.towers.find((o) => o.team === 1 && o.tier === 'outer' && o.lane === 1), full = 100 * 100 / (100 + D.towers.outer.def);
  run(m, 0.3); assert.equal(t.held, false); near(S.hurt(m, t, 100, a, 'attack'), full, 0.01, 'nobody there'); b.x = t.x + D.by - 20; b.y = t.y; run(m, 0.3); near(S.hurt(m, t, 100, a, 'attack'), full * 0.35, 0.01, 'defended');
});
test('inner towers and the core wait their turn, and heroes alone do 35%', () => {
  const m = match([['badang', 0, 1040, 470]]), a = m.heroes[0], get = (tier, lane) => m.towers.find((o) => o.team === 1 && o.tier === tier && (tier === 'core' || o.lane === lane));
  const outer = get('outer', 1), inner = get('inner', 1), core = get('core');
  assert.equal(S.hurt(m, inner, 100, a, 'attack'), 0); assert.equal(S.hurt(m, core, 100, a, 'attack'), 0);
  near(S.hurt(m, outer, 100, a, 'attack'), 35 * 100 / (100 + D.towers.outer.def), 0.01, 'alone');
  outer.escort = true; near(S.hurt(m, outer, 100, a, 'attack'), 100 * 100 / (100 + D.towers.outer.def), 0.01, 'with laskar');
  const before = a.manik;
  S.hurt(m, outer, 1e6, a, 'attack');
  assert.equal(a.manik - before, D.towerPay); assert.equal(a.razed, 1);
  assert.equal(S.hurt(m, core, 100, a, 'attack'), 0);
  assert.ok(S.hurt(m, inner, 1e6, a, 'attack') > 0);
  core.armour = 0; core.hp = 5; S.hurt(m, core, 1e6, a, 'attack');
  assert.equal(m.phase, 'done'); assert.equal(m.winner, 0); assert.equal(m.reason, 'core');
});
test('the armour of the Tiang Seri takes every blow until it comes down, and then its own life counts', () => {
  const m = match([['badang', 0, 1040, 470]]), a = m.heroes[0], K = D.towers.core, core = m.towers.find((o) => o.team === 1 && o.tier === 'core'), inner = m.towers.find((o) => o.team === 1 && o.tier === 'inner');
  assert.equal(core.armour, K.armour.hp); assert.equal(S.life(core), K.hp + K.armour.hp); assert.equal(S.life(inner), inner.hp, 'only the Tiang Seri has it');
  assert.equal(S.hurt(m, core, 100, a, 'attack'), 0); assert.equal(core.armour, core.armourMax, 'its inner towers guard it'); inner.hp = 0; core.escort = true; run(m, 0.2); core.escort = true;
  S.hurt(m, core, 90, a, 'attack'); near(core.armourMax - core.armour, 90 * 100 / (100 + K.def), 0.01, 'the armour has its defence'); assert.equal(core.hp, core.max);
  core.armour = 3; core.room = 1e9; S.hurt(m, core, 100, a, 'attack'); assert.equal(core.armour, 0); assert.equal(core.hp, core.max, 'nothing goes through');
  const e = m.events.filter((q) => q.type === 'armour'); assert.equal(e.length, 1); assert.ok(e[0].on === false && e[0].team === 1 && e[0].tower === core.id && e[0].by === a.id);
  run(m, K.armour.fall - 0.1); core.escort = true; assert.equal(S.hurt(m, core, 100, a, 'attack'), 0, 'while the plates come off nothing hurts it'); run(m, 0.3); core.escort = true; assert.ok(S.hurt(m, core, 100, a, 'attack') > 0); assert.ok(core.hp < core.max); assert.equal(core.armour, 0);
  run(m, K.mend.after + 60); assert.equal(core.hp, core.max, 'its life heals'); assert.equal(core.armour, 0, 'its armour does not');
});
test('however many hit it, the Tiang Seri loses only so much in a second, and more as the match gets old', () => {
  const lost = (t, armour) => { const m = match([['badang', 0]]), core = m.towers.find((o) => o.team === 1 && o.tier === 'core'), was = (m.towers.forEach((o) => { if (o.team === 1 && o.tier !== 'core') o.hp = 0; }), m.t = t, m.dusk = true, core.armour = armour ? core.armourMax : 0, S.life(core)), full = armour ? core.armourMax : core.max; core.room = 0; core.roomT = m.t; for (let i = 0; i < 30; i++) { m.t += dt; S.hurt(m, core, 1e5, null, 'laskar'); } return (was - S.life(core)) / full; }, L = D.towers.core.limit;
  near(lost(L.from - 20, true), L.part[0], 0.01, 'its armour'); near(lost(L.from - 20, false), L.part[0], 0.01, 'its life'); near(lost(L.to + 30, true), Math.min(1, L.part[1]), 0.02, 'late'); assert.ok(L.part[1] > L.part[0]);
  const blow = (t) => { const m = match([['badang', 0]]), core = m.towers.find((o) => o.team === 1 && o.tier === 'core'); m.towers.forEach((o) => { if (o.team === 1 && o.tier !== 'core') o.hp = 0; }); m.t = t; return S.hurt(m, core, 10, null, 'laskar'); }; near(blow(D.times.dusk + 60) / blow(D.times.dusk), 1 + D.towers.core.tire, 0.01, 'after last dusk it tires');
});

// ------------------------------------------------------------------ rewards
test('laskar pay: alone, shared, and the last hit', () => {
  let m = match([['belalang', 0, 800, 480], ['badang', 1, 1500, 480]]), [a] = m.heroes, l = laskar(m, 1, 850, 480, { hp: 1 });
  S.hurt(m, l, 50, a, 'attack');
  near(a.xp, D.laskarPay.xp, 0.01); near(a.manik, D.start + 20, 0.01);
  m = match([['belalang', 0, 800, 480], ['badang', 0, 820, 480], ['lampai', 0, 800, 700]]);
  l = laskar(m, 1, 850, 480, { hp: 1 }); S.hurt(m, l, 50, m.heroes[0], 'attack');
  const part = D.sharePart;
  near(m.heroes[0].manik, D.start + 12 * part + 8, 0.01); near(m.heroes[1].manik, D.start + 12 * part, 0.01);
  near(m.heroes[1].xp, D.laskarPay.xp * part, 0.01); assert.equal(m.heroes[2].xp, 0, 'too far away to share');
});
test('knockouts: finisher, helpers, streaks and the lower limit', () => {
  const m = match([['belalang', 0, 800, 480], ['badang', 0, 820, 480], ['lampai', 1, 850, 480]]), [a, b, v] = m.heroes;
  const fell = (by, helper) => { v.hp = v.max; m.t += D.ko.again + 1; const was = [a.manik, b.manik]; if (helper) S.hurt(m, v, 5, helper, 'attack'); S.hurt(m, v, 1e5, by, 'attack'); return [a.manik - was[0], b.manik - was[1]]; };
  const gives = (got, want) => got.forEach((g, i) => near(g, want[i], 0.01, 'manik'));
  gives(fell(a, b), [200, 200]); assert.equal(b.helps, 1); near(a.xp, b.xp, 0.01, 'experience is split evenly');
  v.hurtBy = {}; gives(fell(a), [400 * 0.75, 0]);
  v.hurtBy = {}; gives(fell(a), [400 * 0.5, 0]);
  v.hurtBy = {}; gives(fell(a), [400 * 0.5, 0]);
  assert.equal(a.streak, 4);
  const had = v.manik; a.hp = a.max; S.hurt(m, a, 1e5, v, 'attack');
  near(v.manik - had, 500, 0.01, 'ending a streak pays 100 more'); assert.equal(a.streak, 0); assert.equal(v.slump, 0);
});
test('a run of knockouts: each soon after the last, up to five, and each step pays a little more', () => {
  const heroes = [['belalang', 0, 800, 480], ['badang', 0, 60, 480], ...['lampai', 'kancil', 'kesuma', 'semaun', 'pelita'].map((k, i) => [k, 1, 830 + i * 6, 480])], m = match(heroes), [a, b] = m.heroes, foes = m.heroes.slice(2), K = D.ko;
  const down = (v, by = a, what = 'attack') => { v.hp = v.max; v.slump = 0; v.hurtBy = {}; const n = m.events.length; S.hurt(m, v, 1e5, by, what); const e = m.events.slice(n).find((e) => e.type === 'ko'); assert.equal(e.bonus, e.run ? K.runPay * (e.run.length - 1) : undefined, 'told with the knockout'); return e.run; };
  m.t = 100; let had = a.manik; assert.equal(down(foes[0]), undefined, 'the first is no run'); const one = a.manik - had;
  m.t += K.again; assert.deepEqual([...down(foes[1])], [foes[0].id, foes[1].id], 'just in time'); near(a.manik - had, 2 * one + 50, 0.01, 'Rebah Dua pays 50 more');
  for (const n of [2, 3, 4]) { m.t += K.again - 0.1; had = a.manik; assert.equal(down(foes[n]).length, n + 1, 'the time counts from the last one'); near(a.manik - had, one + 50 * n, 0.01, 'and 50 more for each step'); } assert.equal(a.most, 5);
  m.t += 1; had = a.manik; assert.equal(down(foes[0]), undefined, 'after five it starts again'); near(a.manik - had, one, 0.01, 'without a bonus'); m.t += K.again + 0.1; assert.equal(down(foes[1]), undefined, 'too late'); assert.equal(a.most, 5);
  m.t += 1; assert.equal(down(foes[2], b), undefined, 'each hero has their own'); m.t += 1; foes[3].hp = foes[3].max; S.hurt(m, foes[3], 1, a, 'attack'); const n = m.events.length; S.hurt(m, foes[3], 1e5, m.towers[0], 'tower'); assert.equal(m.events.slice(n).find((e) => e.type === 'ko').run.length, 2, 'a tower that finishes your work counts for you');
});
test('a tower finishing a hero gives the knockout to whoever hurt them last', () => {
  const m = match([['belalang', 0, 800, 480], ['badang', 1, 850, 480]]), [a, b] = m.heroes;
  m.t = 1; S.hurt(m, b, 5, a, 'attack'); S.hurt(m, b, 1e5, m.towers[0], 'tower');
  assert.equal(a.kos, 1);
  const m2 = match([['belalang', 0], ['badang', 1]]); S.hurt(m2, m2.heroes[1], 1e5, m2.towers[0], 'tower');
  assert.equal(m2.heroes[0].kos, 0); assert.equal(m2.events.find((e) => e.type === 'ko').by, 0);
});
test('levels open skills and raise health', () => {
  const m = match([['badang', 0]]), h = m.heroes[0];
  assert.deepEqual([0, 1, 2].map((s) => S.opened(h, s)), [true, false, false]);
  level(m, h, 4); assert.equal(h.max, 900 + 330); assert.ok(S.opened(h, 2));
  S.gain(m, h, 1e6, 0); assert.equal(h.level, 10);
});
test('a team that is behind on towers earns a little more', () => {
  const m = match([['badang', 0], ['badang', 1]]); m.t = 100; m.heroes.forEach((h) => { h.manik = 0; }); m.towers.filter((t) => t.team === 0 && t.tier === 'outer').slice(0, 2).forEach((t) => { t.hp = 0; });
  run(m, 0.6); m.heroes.forEach((h) => { h.manik = 0; }); run(m, 10); near(m.heroes[1].manik, 16, 0.2); near(m.heroes[0].manik, 16 + 2 * D.behind * 10, 0.2);
});
test('coming back after 4 + 1.6 x level seconds, at the fountain', () => {
  const m = match([['badang', 0, 800, 480], ['lampai', 1]]), h = m.heroes[0];
  S.hurt(m, h, 1e5, m.heroes[1], 'attack');
  run(m, 5.5); assert.equal(h.hp, 0); run(m, 0.2); assert.equal(h.hp, h.max); assert.ok(h.x < 70);
});
test('recall: 4 s standing still; moving or being hit ends it', () => {
  const m = match([['badang', 0, 800, 480], ['lampai', 1]]), h = m.heroes[0];
  once(m, 0, { recall: true }); run(m, 2); assert.ok(h.recall > 1.9); once(m, 0, { x: 1 }); assert.equal(h.recall, 0);
  once(m, 0, { recall: true }); run(m, 1); S.hurt(m, h, 5, m.heroes[1], 'attack'); assert.equal(h.recall, 0);
  h.x = 612.4; h.y = 481.7;
  once(m, 0, { recall: true }); run(m, 4.1); assert.ok(h.x < 70, 'home again');
  const marks = m.events.filter((e) => e.type === 'mark'); assert.equal(marks.length, 1, 'only a Balik that succeeds leaves a mark'); assert.deepEqual(plain([marks[0].who, marks[0].team, marks[0].x, marks[0].y, !!marks[0].hid]), [h.id, 0, 612, 482, false], 'where they stood, not where they are');
});
test('recall: nobody on the other side is shown the mark of a hero whom they could not see', () => {
  const m = match([['badang', 0, 800, 480], ['lampai', 1]]), h = m.heroes[0], b = LC.MobaMap.bushes[0]; h.x = b[0] + b[2] / 2; h.y = b[1] + b[3] / 2;
  once(m, 0, { recall: true }); run(m, 4.1); assert.equal(m.events.find((e) => e.type === 'mark').hid, true);
});

// ------------------------------------------------------------------ skills
test('skills: a lob lands within its range, a bolt stops at its range', () => {
  const m = match([['lampai', 0, 800, 480], ['badang', 1, 800 + 100 + 38 + 20, 480]]), [a, b] = m.heroes; level(m, a, 4);
  once(m, 0, { cast: { slot: 1, ax: 50, ay: 0 } });
  near(m.zones[0].x, 900, 0.01, 'the circle is held at 100 px'); run(m, 3.5); assert.equal(b.hp, b.max);
  const n = match([['belalang', 0, 800, 480], ['badang', 1, 940, 480]]);
  once(n, 0, { cast: { slot: 0, ax: 1, ay: 0 } }); run(n, 1); assert.equal(n.heroes[1].hp, n.heroes[1].max, '140 away is out of reach'); assert.equal(n.shots.length, 0);
});
test('skills: cooldown, and locked until the right level', () => {
  const m = match([['badang', 0, 800, 480], ['lampai', 1, 870, 480]]), [a, b] = m.heroes, throwIt = { cast: { slot: 0, ax: 1, ay: 0 } };
  let e = seen(m, 1, [throwIt]);
  assert.equal(e.filter((x) => x.type === 'cast').length, 1, 'only once'); assert.ok(a.cds[0] > 7.9);
  near(e.find((x) => x.type === 'hit').amount, (70 + 0.6 * 48) * 100 / 114, 1); assert.equal(e.filter((x) => x.type === 'stun').length, 1);
  e = seen(m, 1, [{ cast: { slot: 2, ax: 0, ay: 0 } }]); assert.ok(!e.some((x) => x.type === 'cast'), 'the ultimate opens at level 4');
  assert.ok(b.hp < b.max);
});
test('skills: nothing while stunned or knocked out', () => {
  const m = match([['badang', 0, 800, 480], ['lampai', 1, 860, 480]]), [a, b] = m.heroes;
  once(m, 0, { cast: { slot: 0, ax: 1, ay: 0 } }); run(m, 0.35); assert.ok(S.effect(b, 'stun'));
  const x = b.x, act = [null, { x: 1, y: 0, attack: true, cast: { slot: 0, ax: -1, ay: 0 }, recall: true }];
  let e = seen(m, 0.3, act); assert.ok(!e.some((o) => o.type === 'cast')); assert.equal(b.x, x); assert.equal(b.cds[0], 0);
  S.hurt(m, b, 1e5, a, 'attack'); e = seen(m, 2, act); assert.ok(!e.some((o) => o.type === 'cast' || o.type === 'recall')); assert.equal(b.x, x);
});
test('skills: Angkat Bumi leaps on everyone and nothing stops it, and Bahu Besi cannot be slowed', () => {
  const m = match([['badang', 0, 800, 480], ['badang', 1, 860, 480], ['lampai', 1, 915, 480], ['belalang', 1, 1010, 480]]), [a, b, c, far] = m.heroes, sk = D.heroes.badang.skills[2]; level(m, a, 4);
  once(m, 0, { cast: { slot: 2, ax: 90 / sk.range, ay: 0 } }); assert.ok(S.effect(a, 'aloft')); assert.equal(b.hp, b.max, 'not before he lands');
  once(m, 1, { cast: { slot: 0, ax: -1, ay: 0 } }); const hp = a.hp; run(m, sk.time); near(a.x, 890, 1); assert.ok(a.hp >= hp, 'the boulder flew under him'); assert.ok(!S.effect(a, 'aloft'));
  for (const u of [b, c]) { assert.ok(u.hp < u.max); assert.ok(S.effect(u, 'stun'), 'up in the air'); } assert.equal(far.hp, far.max);
  run(m, sk.stun); assert.ok(!S.effect(b, 'stun')); assert.ok(a.cds[2] > 40);
  const n = match([['lampai', 0, 800, 480], ['badang', 1, 840, 480]]); level(n, n.heroes[1], 2);
  once(n, 1, { cast: { slot: 1, ax: 0, ay: 0 } }); near(n.heroes[1].shield, D.heroes.badang.skills[1].shield[0] + D.heroes.badang.skills[1].shield[1], 0.01); once(n, 0, { cast: { slot: 0, ax: 1, ay: 0 } });
  assert.ok(!S.effect(n.heroes[1], 'slow')); assert.ok(S.effect(n.heroes[1], 'burn'), 'pepper still burns');
});
test('skills: Undur hops away and leaves a trap; Hujan Damak does its full damage', () => {
  const m = match([['belalang', 0, 800, 480], ['badang', 1, 840, 480]]), [a, b] = m.heroes; level(m, a, 4); b.hurtT = 0;
  once(m, 0, { cast: { slot: 1, ax: 1, ay: 0 } }); run(m, 0.4); near(a.x, 745, 3); assert.equal(m.zones.length, 1);
  run(m, 1.2, [null, { x: -1 }]); assert.ok(S.effect(b, 'slow')); assert.equal(m.zones.length, 0);
  Object.assign(b, { x: a.x + 80, y: a.y, hp: b.max }); b.effects = []; b.fightT = m.t + 99;
  const e = seen(m, 2.2, [{ cast: { slot: 2, ax: 80 / 120, ay: 0 } }]).filter((x) => x.what === 'hujan');
  assert.equal(e.length, 5); near(e.reduce((n, x) => n + x.amount, 0), (150 + 72 + 0.9 * S.power(a)) * 100 / (100 + S.defence(m, b)), 5);
});
test('help with aiming points at the enemy', () => {
  const m = match([['belalang', 0, 800, 480], ['badang', 1, 860, 540]]), a = m.heroes[0]; level(m, a, 4);
  const aim = S.aim(m, a, 0); near(aim.ax, aim.ay, 0.02); assert.ok(aim.hero); assert.ok(S.touches(m, a, 0, aim.ax, aim.ay)); assert.ok(!S.touches(m, a, 0, -1, 0));
});

// ------------------------------------------------------------------ the five heroes of Phase 2A
test('Semaun: the dash cuts everyone passed, hits come faster, and Janji Pendekar heals', () => {
  const m = match([['semaun', 0, 800, 480], ['badang', 1, 832, 484]]), [a, b] = m.heroes; level(m, a, 4); b.hurtT = 0;
  const l = laskar(m, 1, 820, 474);
  once(m, 0, { cast: { slot: 0, ax: 1, ay: 0 } }); run(m, 0.3);
  near(a.x, 840, 3); assert.ok(b.hp < b.max && l.hp < l.max, 'both were cut'); run(m, 4); assert.ok(a.cds[0] > D.heroes.semaun.skills[0].cd - 5 && a.step === 0);
  Object.assign(a, { x: b.x - 20, y: b.y }); l.hp = 0;
  const slow = S.rate(a); run(m, 5, [{ attack: true }], () => { b.hp = b.max; }); near(S.rate(a) / slow, 1.25, 0.01, '25% at most');
  a.hp = 200; a.fightT = m.t; once(m, 0, { cast: { slot: 2, ax: 0, ay: 0 } }); near(S.rate(a) / slow, 1.25 + D.heroes.semaun.skills[2].fury, 0.01);
  const e = seen(m, 3, [{ attack: true }]), dealt = e.filter((x) => x.type === 'hit' && x.from === 1).reduce((n, x) => n + x.amount, 0);
  near(a.hp - 200, dealt * D.heroes.semaun.skills[2].drain, 3);
});
test('a skill of three moves: three presses, a stun on the last, and one cooldown that counts from the first', () => {
  for (const kind of ['semaun', 'kesuma']) {
    const m = match([[kind, 0, 800, 480], ['badang', 1, 900, 480]]), [a, b] = m.heroes, press = { cast: { slot: 0, ax: 1, ay: 0 } }, casts = [], sk = D.heroes[kind].skills[0]; b.hurtT = 0;
    const go = (s, input) => { for (let i = 0; i < Math.round(s / dt); i++) { S.step(m, [input], dt); casts.push(...m.events.filter((e) => e.t === m.t && e.type === 'cast')); b.hp = b.max; } };
    go(1.2, press); assert.deepEqual(casts.map((e) => e.part), [0, 1, 2], `${kind}: held down, the three come one after the other`); near(casts[1].t - casts[0].t, sk.gap, 0.05); assert.ok(casts[2].x > casts[0].x + 50, 'and carry him forward');
    go(0.05, {}); assert.ok(S.effect(b, 'stun'), `${kind}: the third knocks them off their feet`); near(a.cds[0], sk.cd - 1.25, 0.1, 'the cooldown began with the first'); assert.equal(a.step, 0);
    go(sk.cd, {}); casts.length = 0; go(dt, press); go(1, {}); assert.equal(a.step, 1); assert.equal(a.cds[0], 0, 'the second waits for you'); go(sk.again, {}); assert.equal(a.step, 0); near(a.cds[0], sk.cd - 1 - sk.again, 0.15, 'too late: the rest of the cooldown'); go(1, press); assert.equal(casts.length, 1);
    go(sk.cd, {}); go(dt, press); go(0.5, {}); S.hurt(m, a, 1e5, b, 'attack'); assert.equal(a.step, 0, 'a knockout ends it'); assert.ok(a.cds[0] > 5);
  }
});
test('blows and skills run into each other: a fighter may strike at once after a skill', () => {
  const m = match([['semaun', 0, 800, 480], ['badang', 1, 818, 480]]), [a, b] = m.heroes; level(m, a, 3); const list = [];
  for (let i = 0; i < 48; i++) { S.step(m, [{ attack: true, cast: !a.wind && a.step < 3 && a.cds[0] <= 0 && a.atkCd > 0 ? { slot: 0, ax: b.x > a.x ? 1 : -1, ay: 0 } : null }], dt); b.hp = b.max; list.push(...m.events.filter((e) => e.t === m.t && (e.type === 'cast' || e.type === 'hit' && e.what === 'attack')).map((e) => e.type)); }
  assert.equal(list.slice(0, 6).join(), 'hit,cast,hit,cast,hit,cast', 'blow, move, blow, move, blow, move'); assert.equal(D.order.filter((k) => D.heroes[k].skills.some((s) => s.parts)).length, 3, "Semaun, Kesuma and the three friends");
});
test('Pelita: Percik shows a hidden enemy, Suluh heals who needs it most, the ultimate shields and frees friends', () => {
  const m = match([['pelita', 0, 520, 300], ['badang', 0, 540, 300], ['lampai', 0, 520, 320], ['kancil', 1, 606, 300]]), [p, b, l, k] = m.heroes, [, { heal }, { shield }] = D.heroes.pelita.skills, ward = shield[0] + 3 * shield[1]; level(m, p, 4);
  S.sight(m); assert.equal(k.bush > 0, true); assert.equal(k.seen, false, 'hidden in the bush');
  once(m, 0, { cast: { slot: 0, ax: 1, ay: 0 } }); run(m, 0.5); assert.ok(k.hp < k.max); assert.equal(k.seen, true); run(m, 3); assert.equal(k.seen, false);
  k.x = 1500; b.hp = 500; l.hp = 300; b.fightT = l.fightT = m.t + 99;
  once(m, 0, { cast: { slot: 1, ax: 0, ay: 0 } }); near(l.hp, 300 + heal[0] + 3 * heal[1] + heal[2] * S.power(p), 3); assert.equal(b.hp < 520, true);
  S.hurt(m, b, 1, k, 'attack'); b.effects = [{ kind: 'slow', left: 5, amount: 0.4 }, { kind: 'stun', left: 5, amount: 0 }];
  once(m, 0, { cast: { slot: 2, ax: 0, ay: 0 } }); assert.ok(!S.effect(b, 'slow') && !S.effect(b, 'stun')); near(b.shield, ward, 0.1); near(p.shield, ward, 0.1); assert.equal(k.shield, 0);
  const was = l.hp; run(m, 2); near(l.hp - was, l.max * 2 * D.heroes.pelita.passive.mend, 2, 'Hangat heals a little every second');
});
test('Harimau Cahaya: Pelita is a tiger for 8 seconds, with claws, quick feet and a leap, and then Pelita again', () => {
  const Q = D.heroes.pelita, sk = Q.skills[2], cat = () => { const m = match([['pelita', 0, 800, 480], ['badang', 1, 900, 480]]); level(m, m.heroes[0], 4); m.heroes[1].hurtT = 0; return [m, ...m.heroes]; }, rise = (m) => once(m, 0, { cast: { slot: 2, ax: 0, ay: 0 } });
  let [m, p, b] = cat(); assert.equal(S.tiger(p), null); assert.equal(S.range(p), Q.range); const slow = S.speed(m, p), soft = S.defence(m, p); p.cds[0] = 5; rise(m);
  assert.equal(S.tiger(p), Q.tiger); assert.equal(S.range(p), 24); near(S.speed(m, p) / slow, 1.25, 0.001); assert.equal(S.defence(m, p), soft + Q.tiger.def); assert.equal(S.skill(p, 0).id, 'sergap'); assert.equal(S.skill(p, 1).id, 'suluh', 'the tiger can still heal'); assert.equal(p.cds[0], 0, 'the leap is ready at once'); assert.equal(S.tiger(b), null);
  // the leap goes over what is in the way, hurts and slows where it lands, and is soon ready again
  once(m, 0, { cast: { slot: 0, ax: 1, ay: 0 } }); assert.ok(S.effect(p, 'aloft')); near(p.cds[0], Q.tiger.leap.cd, 0.05); const hp = b.hp; run(m, 0.4); near(p.x, 880, 1); assert.ok(b.hp < hp && S.effect(b, 'slow'));
  // claws: no shots, and harder than a spark
  p.x = b.x - 20; b.hp = b.max; b.hurtT = m.t; let hits = seen(m, 2, [{ attack: true }]).filter((e) => e.type === 'hit' && e.what === 'attack'); assert.equal(m.shots.length, 0); assert.ok(hits.length >= 2, `${hits.length} blows`); near(hits[0].amount, S.power(p) * Q.tiger.blow * 100 / (100 + S.defence(m, b)), 1.5);
  run(m, sk.tiger - 2.7); assert.ok(S.tiger(p), 'still a tiger'); run(m, 0.5); assert.equal(S.tiger(p), null, 'the time is up'); assert.equal(S.skill(p, 0).id, 'percik'); assert.equal(S.range(p), Q.range); assert.ok(p.cds[0] <= Q.tiger.leap.cd);
  // a spark that is already on its way stays a spark, and a leap that has begun ends as one
  [m, p, b] = cat(); b.x = 895; b.hurtT = m.t; once(m, 0, { cast: { slot: 0, ax: 1, ay: 0 } }); rise(m); assert.equal(m.shots[0].kind, 'percik'); const e = seen(m, 0.6, []).filter((q) => q.type === 'hit'); assert.deepEqual(e.map((q) => q.what), ['percik']);
  once(m, 0, { cast: { slot: 0, ax: 1, ay: 0 } }); p.effects = p.effects.filter((f) => f.kind !== 'tiger'); const x = p.x; assert.ok(seen(m, 0.5, []).some((q) => q.type === 'burst' && q.kind === 'sergap')); assert.ok(p.x > x + 50 && !p.dash);
  // knocked out: the light goes out, and Pelita comes back as Pelita
  [m, p, b] = cat(); rise(m); S.hurt(m, p, 1e5, b, 'attack'); assert.equal(S.tiger(p), null); assert.equal(p.act, 'ko');
});
test('Harimau Cahaya: which picture, and what a cast event speaks of', () => {
  const m = match([['pelita', 0, 800, 480]]), [p] = m.heroes, V = LC.MobaMoves; level(m, p, 4); assert.equal(V.look(p, 0), 'pelita'); once(m, 0, { cast: { slot: 2, ax: 0, ay: 0 } });
  assert.equal(V.look(p, 0.1), 'pelita', 'first Pelita rises in light'); assert.equal(V.look(p, 0.3), 'rimau'); p.act = 'walk'; assert.equal(V.look(p, 0), 'rimau');
  assert.equal(S.castOf(p, { slot: 0, skill: 'sergap' }).id, 'sergap'); assert.equal(S.castOf(p, { slot: 0, skill: 'percik' }).id, 'percik'); p.effects = []; assert.equal(S.castOf(p, { slot: 0, skill: 'sergap' }).id, 'sergap');
  for (let t = 0; t < 12; t += 0.02) assert.match(V.preview('pelita', t), /^(pelita|rimau)_/);
});
test('bots: Pelita uses the tiger, and fights close with it', () => {
  let rose = 0, claws = 0, leaps = 0;
  for (const seed of [41, 42, 43, 44]) { const m = S.create({ seed, heroes: MobaBots.lineup('pelita', 'bottom2', seed) }), inputs = []; m.heroes[0].bot = true; let last = 0; while (m.phase === 'play') { MobaBots.fill(m, inputs, 'normal'); S.step(m, inputs, dt); for (const e of m.events) if (e.id > last) { last = e.id; if (e.type === 'cast' && e.skill === 'cahaya') rose++; if (e.type === 'cast' && e.skill === 'sergap') leaps++; if (e.type === 'hit' && e.what === 'attack' && S.tiger(S.find(m, e.from))) claws++; } } }
  assert.ok(rose >= 8 && claws > rose && leaps > 0, `${rose} times, ${claws} claws, ${leaps} leaps`);
});
test('healing the finisher counts as a help', () => {
  const m = match([['badang', 0, 800, 480], ['pelita', 0, 780, 480], ['lampai', 1, 820, 480]]), [a, p, v] = m.heroes; level(m, p, 2); a.hp = 300;
  once(m, 1, { cast: { slot: 1, ax: 0, ay: 0 } }); S.hurt(m, v, 1e5, a, 'attack'); assert.equal(a.kos, 1); assert.equal(p.helps, 1);
});
test('Kancil: over walls and out of reach, unseen behind a copy, and the crocodiles hold a line', () => {
  const m = match([['kancil', 0, 620, 232], ['badang', 1, 700, 330]]), [k, b] = m.heroes; level(m, k, 4);
  assert.ok(M.blocked(645, 232, 8)); once(m, 0, { cast: { slot: 0, ax: 1, ay: 0.6 } });
  run(m, 0.1); assert.equal(S.hurt(m, k, 100, b, 'attack'), 0, 'in the air'); run(m, 0.4);
  assert.ok(!M.blocked(k.x, k.y, 8), 'not inside a wall'); assert.ok(k.x > 660, `over the stand, at ${k.x}`);
  Object.assign(k, { x: 760, y: 480 }); Object.assign(b, { x: 800, y: 480 }); near(S.effect(k, 'haste').amount, 0.15, 0.001);
  once(m, 0, { cast: { slot: 1, ax: 0, ay: 1 } }); run(m, 0.1); assert.equal(k.seen, false); assert.equal(S.pickTarget(m, b), null); assert.ok(m.zones[0].copy);
  run(m, 1); assert.equal(k.seen, true); assert.ok(m.zones[0].y > 540, 'the copy ran'); run(m, 2.2); assert.equal(m.zones.length, 0);
  once(m, 0, { cast: { slot: 2, ax: 1, ay: 0 } }); assert.equal(m.zones[0].shape, 'line'); run(m, 0.5); assert.ok(S.effect(b, 'stun')); assert.ok(S.effect(k, 'haste').amount > 0.3, 'he runs along the backs');
});
test('jumps: a leap, a hop and a flying kick clear the trees, and nothing hits them meanwhile. A dash does not', () => {
  // the thick trees: 232 to 344 across, 248 to 320 down. 8 px is the hero himself
  const J = D.jump, wall = (kind, n, slot, x, y, ax, ay, part) => { const m = match([[kind, 0, x, y], ['badang', 1, 1400, 480]]), a = m.heroes[0]; level(m, a, n); m.camps.length = 0; if (part) { a.step = part; a.stepOn = slot; a.stepT = 3; a.stepCd = 9; } once(m, 0, { cast: { slot, ax, ay } }); return { m, a }; };
  for (const [kind, n, slot, sign, part] of [['kancil', 1, 0, 1], ['semaun', 1, 0, 1, 2], ['badang', 4, 2, 1], ['belalang', 2, 1, -1], ['kesuma', 1, 0, 1, 2]]) {
    const { m, a } = wall(kind, n, slot, 290, 238, 0, sign, part), hp = a.hp; assert.ok(S.effect(a, 'aloft'), kind); S.hurt(m, a, 500, m.heroes[1], 'attack'); assert.equal(a.hp, hp, kind + ' is out of reach'); run(m, 0.5);
    assert.ok(a.y > 327 && a.y < 346 && !M.blocked(a.x, a.y, 8), `${kind} ${a.y}`); near(a.x, 290, 1); assert.ok(!S.effect(a, 'aloft') && !a.dash);
  }
  const p = wall('pelita', 4, 2, 290, 238, 0, 0); run(p.m, 0.1); once(p.m, 0, { cast: { slot: 0, ax: 0, ay: 1 } }); run(p.m, 0.5); assert.ok(p.a.y > 327, 'the tiger too');
  assert.ok(wall('semaun', 1, 0, 290, 238, 0, 1).a.dash.over === undefined, 'a cut is no jump');
  // only just into the trees: he lands in front of them. The edge of the field cannot be crossed
  const near0 = S.landing({ x: 290, y: 200 }, 0, 1, 48); assert.ok(!near0.over && near0.y < 241); assert.ok(!S.landing({ x: 300, y: 80 }, 0, -1, 65).over);
  for (let i = 0, r = { rng: 9 }; i < 600; i++) { const x = 20 + S.random(r) * 1560, y = 70 + S.random(r) * 820, a = S.random(r) * 6.3, far = 40 + S.random(r) * 70; if (M.blocked(x, y, 8)) continue; const to = S.landing({ x, y }, Math.cos(a), Math.sin(a), far); assert.ok(!M.blocked(to.x, to.y, 8)); assert.ok(Math.hypot(to.x - x, to.y - y) <= Math.max(J.reach, far + 30) + 1); }
  // the kick stops at someone who stands before the trees
  const k = match([['kesuma', 0, 290, 200], ['badang', 1, 290, 226]]), [a, b] = k.heroes; level(k, a, 1); a.step = 2; a.stepOn = 0; a.stepT = 3; a.stepCd = 9; const was = b.hp; once(k, 0, { cast: { slot: 0, ax: 0, ay: 1 } }); run(k, 0.4); assert.ok(a.y < 240 && b.hp < was && S.effect(b, 'stun'));
});
test('a leap never ends inside a wall, wherever it starts', () => {
  for (let i = 0, r = { rng: 5 }; i < 400; i++) {
    const x = 20 + S.random(r) * 1560, y = 70 + S.random(r) * 820, a = S.random(r) * 6.3;
    if (M.blocked(x, y, 8)) continue;
    const to = S.landing({ x, y }, Math.cos(a), Math.sin(a), 65); assert.ok(!M.blocked(to.x, to.y, 8), `${x}, ${y}`);
  }
});
test('Kesuma: every third hit is harder, Tumbuk closes in, Kunci holds both, and does nothing without anyone near', () => {
  const m = match([['kesuma', 0, 800, 480], ['badang', 1, 818, 480]]), [a, b] = m.heroes; level(m, a, 4); b.hurtT = 0;
  const hits = seen(m, 3.4, [{ attack: true }]).filter((e) => e.type === 'hit').map((e) => e.amount); near(hits[2] / hits[0], 1 + D.heroes.kesuma.passive.more, 0.03);
  b.x = 850; once(m, 0, { cast: { slot: 0, ax: 1, ay: 0 } }); const e = seen(m, 0.3); assert.ok(e.some((x) => x.what === 'tumbuk')); near(a.x, 833, 3);
  b.x = 1000; once(m, 0, { cast: { slot: 2, ax: 0, ay: 0 } }); assert.equal(a.cds[2], 0, 'the cooldown is kept'); assert.ok(m.events.some((x) => x.type === 'none'));
  b.x = a.x + 24; once(m, 0, { cast: { slot: 2, ax: 0, ay: 0 } }); const held = D.heroes.kesuma.skills[2].stun; assert.ok(S.effect(b, 'stun') && a.root > held - 0.1 && a.hold === 2);
  const at = [a.x, b.x]; run(m, held - 0.2, [{ x: -1 }, { x: 1 }]); assert.deepEqual([a.x, b.x], at); run(m, 0.4, [{ x: -1 }, { x: 1 }]); assert.ok(a.x < at[0] && b.x > at[1]);
});
test('Bualang: Tiupan pushes 25 px but not through walls, friends walk faster', () => {
  const m = match([['bualang', 0, 800, 480], ['badang', 1, 850, 480], ['badang', 0, 780, 500]]), [a, b, c] = m.heroes; level(m, a, 4); level(m, b, 4);
  once(m, 0, { cast: { slot: 0, ax: 1, ay: 0 } }); run(m, 0.6); near(b.x, 875, 2);
  run(m, 0.3); near(S.speed(m, c), 76 * (1 + D.heroes.bualang.passive.breeze), 0.01);
  Object.assign(a, { x: 560, y: 208 }); Object.assign(b, { x: 575, y: 215 }); a.cds = [0, 0, 0]; once(m, 0, { cast: { slot: 0, ax: 0, ay: 1 } }); run(m, 0.5); assert.ok(!M.blocked(b.x, b.y, 8));
});
test('Pusaran rushes 120 px in a second, stands there, sucks enemies in and throws each into the air once', () => {
  const sk = D.heroes.bualang.skills[1], set = (more = []) => { const m = match([['bualang', 0, 800, 480], ['badang', 1, 850, 480], ['kancil', 1, 860, 540], ['badang', 0, 850, 500], ...more]); m.heroes.forEach((h) => level(m, h, 4)); return m; };
  let m = set(), [a, b, c, d] = m.heroes, seen = []; const hp = b.hp, was = { x: c.x, y: c.y }, mine = { x: d.x, y: d.y };
  once(m, 0, { cast: { slot: 1, ax: 1, ay: 0 } }); const z = m.zones[0];
  for (let i = 0; i < 12; i++) { S.step(m, [], dt); seen.push(...m.events.filter((e) => e.type === 'whirled' && !seen.includes(e))); }
  near(z.x, 800 + 120 * 0.43, 6); assert.ok(S.effect(b, 'air') && S.effect(b, 'stun')); assert.ok(b.hp < hp);
  const after = b.hp, x = b.x; run(m, 0.3, [{}, { x: -1, attack: true, cast: { slot: 0, ax: -1, ay: 0 } }]); assert.ok(b.x > x + 5, 'drawn along, whatever he does'); assert.equal(b.cds[0], 0); assert.equal(b.hp, after, 'hurt once');
  assert.ok(c.y < was.y - 12, 'sucked in from the side'); assert.deepEqual([d.x, d.y], [mine.x, mine.y], 'not a friend');
  run(m, 0.35); near(z.x, 920, 6); const at = z.x; run(m, 0.3); assert.equal(z.x, at); assert.equal(m.zones.length, 1); run(m, 0.4); assert.equal(m.zones.length, 0); assert.ok(!S.effect(b, 'air') && !S.effect(b, 'stun'));
  // someone who only stands near walks out of it, if they walk away
  m = match([['bualang', 0, 760, 450], ['badang', 1, 820, 490]]); [a, b] = m.heroes; level(m, a, 4); level(m, b, 4); once(m, 0, { cast: { slot: 1, ax: 1, ay: 0 } }); run(m, 1.7, [{}, { y: 1 }]); assert.ok(b.y > 560 && b.hp === b.max);
  // a leap goes over it, a wall holds you, a tower is hurt once and stays, the giant is not lifted
  m = match([['bualang', 0, 560, 200], ['badang', 1, 575, 215]]); [a, b] = m.heroes; level(m, a, 4); once(m, 0, { cast: { slot: 1, ax: 0, ay: 1 } }); for (let i = 0; i < 50; i++) { S.step(m, [], dt); assert.ok(!M.blocked(b.x, b.y, 8)); }
  m = match([['bualang', 0, 800, 480], ['badang', 1, 850, 480]]); [a, b] = m.heroes; level(m, a, 4); level(m, b, 6); b.effects.push({ kind: 'aloft', left: 9, amount: 0 }); once(m, 0, { cast: { slot: 1, ax: 1, ay: 0 } }); run(m, 0.8); assert.equal(b.hp, b.max); assert.ok(!S.effect(b, 'air')); near(b.x, 850, 0.01);
  assert.ok(sk.draw > sk.r + 30 && sk.range / (sk.last - sk.rest) > 100);
});
test('nobody can remove a hero from full health in under 3 s before level 10', () => {
  const quick = [];
  for (const n of [1, 5, 9]) for (const geared of [0, 1]) for (const k of D.order) for (const v of D.order) {
    const m = match([[k, 0, 800, 480], [v, 1, 822, 480]]), [a, b] = m.heroes; level(m, a, n); level(m, b, n);
    if (geared) for (const h of m.heroes) { h.manik = n > 5 ? 3000 : n > 1 ? 1100 : 0; for (let id; (id = S.nextItem(h)) && S.canBuy(h, id);) S.step(m, m.heroes.map((o) => (o === h ? { buy: id } : {})), dt); }   // what they can have by then: bots reach level 9 with about 2700
    Object.assign(a, { x: 800, y: 480 }); Object.assign(b, { x: 822, y: 480, hurtT: 0 }); const from = m.t;
    let t = 0;
    for (let i = 0; i < 90 && b.hp > 0; i++) { const slot = [2, 1, 0].find((s) => S.opened(a, s) && a.cds[s] <= 0), x = S.aim(m, a, slot ?? 0); S.step(m, [{ attack: true, cast: slot === undefined ? null : { slot, ax: x.ax, ay: x.ay } }], dt); t = m.t - from; }
    if (b.hp <= 0) quick.push(`${k} beats ${v} at level ${n}${geared ? ' with items' : ''} in ${t.toFixed(1)} s`);
  }
  assert.deepEqual(quick, []);
});

// ------------------------------------------------------------------ bushes
test('bushes: hidden until close, inside, or attacking', () => {
  const m = match([['badang', 0, 606, 300], ['belalang', 1, 700, 300], ['lampai', 1, 1500, 480]]), [h, e] = m.heroes;
  assert.ok(h.bush === 0); S.sight(m); assert.ok(h.bush > 0 && !h.seen); assert.equal(S.pickTarget(m, e), null, 'cannot be targeted'); assert.equal(S.aim(m, e, 0).hero, false, 'nor aimed at');
  assert.equal(S.touches(m, e, 0, -1, 0), false, 'and the drawn shape does not give it away');
  e.x = 640; S.sight(m); assert.ok(h.seen, 'within 40 px'); e.x = 700; S.sight(m); assert.ok(!h.seen);
  e.x = 610; e.y = 340; S.sight(m); assert.ok(h.seen, 'in the same bush'); assert.ok(e.seen); Object.assign(e, { x: 700, y: 300 });
  const l = laskar(m, 1, 620, 300); once(m, 0, { attack: true }); run(m, 0.5, [{ attack: true }]); assert.ok(l.hp < l.max && h.seen, 'it attacked'); l.hp = 0; run(m, 1.5); assert.ok(!h.seen);
  once(m, 1, { cast: { slot: 0, ax: -1, ay: 0 } }); run(m, 0.5); assert.ok(h.hp < h.max, 'a skill thrown into the bush still hits');
});
test('bushes: towers and laskar lose sight too', () => {
  const m = match([['badang', 0, 1000, 400]]), h = m.heroes[0], t = m.towers.find((o) => o.team === 1 && o.tier === 'outer' && o.lane === 1);
  Object.assign(h, { x: 988, y: 404 }); S.sight(m); assert.ok(h.bush && S.dist(h, t) < 110); t.cd = 0; run(m, 1); assert.equal(t.target, 0); assert.equal(h.hp, h.max);
  h.x = 975; h.y = 430; run(m, 0.5); assert.equal(t.target, 1);
});

// ------------------------------------------------------------------ the camps
test('camps: they come on time, with a warning for the court', () => {
  const m = match([]); m.camps.forEach((b) => { b.back = D.camps[b.kind].first; });
  const e = seen(m, 241, []), t = (type, kind) => { const x = e.find((o) => o.type === type && o.kind === kind); return x ? Math.round(x.t) : -1; };
  assert.equal(t('rise', 'raptor'), 45); assert.equal(t('rise', 'zombie'), 45); assert.equal(t('soon', m.boss), 80); assert.equal(t('rise', m.boss), 90); assert.equal(t('soon', 'gergasi'), 230); assert.equal(t('rise', 'gergasi'), 240);
  assert.equal(e.filter((o) => o.type === 'soon').length, 2); assert.equal(m.camps.filter((b) => b.hp > 0).length, m.boss === 'siren' ? 15 : 14);
});
test('the upper ring: a boss picked at random, never the same twice running, and the same from the same seed', () => {
  const firsts = {}, pairs = new Set();
  const list = (seed) => { const m = match([['badang', 0, 60, 480]], { seed }), out = []; m.camps.forEach((b) => { if (D.camps[b.kind].boss) b.back = 11; }); m.t = 0;
    for (let i = 0; i < D.bosses.length; i++) { run(m, 12); const up = m.camps.filter((b) => D.camps[b.kind].boss && b.hp > 0); assert.equal(up.length, D.camps[m.boss].count); up.forEach((b) => assert.ok(b.kind === m.boss && Math.abs(b.x - 800) <= 13 && b.max === D.camps[m.boss].hp)); out.push(m.boss); up.forEach((b) => S.hurt(m, b, 1e5, m.heroes[0], 'attack')); m.camps.forEach((b) => { if (D.camps[b.kind].boss) b.back = m.t + 11; }); }
    return out; };
  for (let seed = 1; seed <= 90; seed++) { const q = list(seed); firsts[q[0]] = (firsts[q[0]] || 0) + 1; q.forEach((k, i) => { if (i) { assert.notEqual(k, q[i - 1]); pairs.add(k + q[i - 1]); } }); }
  assert.deepEqual(Object.keys(firsts).sort(), [...D.bosses].sort()); assert.ok(Math.min(...Object.values(firsts)) >= 4, JSON.stringify(firsts)); assert.equal(pairs.size, D.bosses.length * (D.bosses.length - 1), 'any of them can follow any other'); for (let s = 1; s < 9; s++) assert.equal(new Set(list(s)).size, D.bosses.length, 'all bosses come before one comes again'); assert.deepEqual(list(5), list(5));
});
test('every boss warns before each blow, uses both, stays in its ring, and can be stepped away from', () => {
  for (const kind of D.bosses.slice(1)) {
    const C = D.camps[kind], m = match([['semaun', 0, 0, 0], ['badang', 0, 0, 0]]), [a, b] = m.heroes, [g] = camp(m, kind), used = new Set(), hits = {}; let far = 0;
    const at = (h, x, y) => Object.assign(h, { x: g.hx + x, y: g.hy + y, vx: 0, vy: 0, dash: null, hp: h.max, effects: [] }); at(a, 30, 0); at(b, 0, 400); S.fill(m); S.hurt(m, g, 5, a, 'attack');
    for (let i = 0; i < 700; i++) { at(a, i % 200 < 100 ? 30 : -36, i % 300 < 150 ? 0 : 22); S.step(m, [], dt); far = Math.max(far, Math.hypot(g.x - g.hx, g.y - g.hy)); m.zones.forEach((z) => { assert.ok(z.full >= 0.5, 'time to see it'); used.add(z.kind); }); m.events.forEach((e) => { if (e.t === m.t && e.type === 'hit' && e.target === a.id) hits[e.what] = (hits[e.what] || 0) + 1; }); }
    assert.deepEqual([...used].sort(), Array.from(C.blows, (q) => q.id).sort(), kind); C.blows.forEach((q) => assert.ok(hits[q.id] > 0, `${kind}: ${q.id} never landed`)); assert.ok(far < 80, `${kind} went ${far}`);
    // walk out of each mark as soon as it shows: nothing hits
    const hurt = []; for (let i = 0; i < 400; i++) { const z = m.zones.find((q) => S.inZone(q, a.x, a.y, 8)); if (z) { const dx = a.x - z.x, dy = a.y - z.y, line = z.shape === 'line', side = -dx * z.ay + dy * z.ax < 0 ? -1 : 1, x = line ? -z.ay * side : dx || 1, y = line ? z.ax * side : dy, d = Math.hypot(x, y) || 1; S.step(m, [{ x: x / d, y: y / d }], dt); } else S.step(m, [{ target: g.id }], dt); m.events.forEach((e) => { if (e.t === m.t && e.type === 'hit' && e.target === a.id && e.what !== 'burn') hurt.push(e.what); }); a.hp = a.max; }
    assert.ok(hurt.length <= 2, `${kind}: hit ${hurt} although it was avoided`);
  }
});
test('each cleared ring pays the team once and grants one temporary cast per hero', () => {
  for (const kind of D.bosses) {
    const m = match([['badang', 0, 800, 480], ['tuah', 0, 818, 480], ['semaun', 1, 836, 480], ['damit', 1, 1200, 480]]);
    const [h, ally, enemy, far] = m.heroes, list = camp(m, kind), p = D.bossPowers[kind], before = m.heroes.map(u => u.manik);
    assert.ok(p, kind);
    for (const b of list) {
      assert.equal(S.bossPower(m, ally), null);
      S.hurt(m, b, 1e5, h, 'attack');
    }
    assert.deepEqual(plain(m.heroes.map((u, i) => u.manik - before[i])), [50, 50, 0, 0]);
    assert.equal(S.bossPower(m, ally), p);
    assert.equal(S.bossPower(m, enemy), null);
    h.hp = h.max / 2; ally.hp = ally.max / 2;
    const was = ally.hp;
    S.step(m, [{ bossPower: true }, {}, { bossPower: true }], dt);
    assert.equal(S.bossPower(m, h), null, kind);
    assert.equal(S.bossPower(m, ally), p);
    if (p.enemy) { assert.ok(S.effect(enemy, p.enemy), kind); assert.ok(!S.effect(far, p.enemy)); }
    if (p.run) assert.ok(S.effect(h, 'run') && S.effect(h, 'steady'));
    if (p.fury) assert.ok(S.effect(h, 'drain') && S.effect(h, 'fury'));
    if (p.shield) { assert.ok(h.shield > 0); assert.equal(ally.shield > 0, !!p.r); }
    if (p.heal) assert.ok(ally.hp >= was + p.heal * ally.max - 0.1);
    run(m, 0.5, [{ bossPower: true }]);
    assert.equal(m.events.filter(e => e.type === 'bossCast').length, 1);
    m.t = m.cheer[0];
    assert.equal(S.bossPower(m, ally), null);
    S.awardBoss(m, 0, kind, m.t + 45);
    assert.equal(S.bossPower(m, h), p);
  }
});
test('a failed boss cast keeps the charge', () => {
  const m = match([['badang', 0, 800, 480], ['semaun', 1, 1200, 480]]), h = m.heroes[0];
  for (const kind of ['puaka', 'kraken', 'naga']) {
    S.awardBoss(m, 0, kind, 45); S.step(m, [{ bossPower: true }], dt);
    assert.equal(S.bossPower(m, h), D.bossPowers[kind]);
  }
});
test('each boss leaves its own gift with the team for 45 s', () => {
  const win = (kind) => { const m = match([['badang', 0, 780, 340], ['semaun', 0, 40, 480], ['kancil', 1, 1500, 480]]), was = m.heroes[1].manik; camp(m, kind).forEach((g) => S.hurt(m, g, 1e5, m.heroes[0], 'attack')); near(m.heroes[1].manik - was, 50, 0.1); near(m.cheer[0] - m.t, 45, 0.1); assert.equal(m.boon[0], kind); assert.equal(m.cheer[1], 0); m.heroes.forEach((h) => { h.hurtT = m.t; }); return m; };
  const blow = (m, from, to) => { const h = m.heroes[to]; h.hp = h.max; h.hurtT = m.t; return S.hurt(m, h, 100, m.heroes[from], 'attack'); };
  let m = win('harimau'), none = match([['badang', 0], ['semaun', 0], ['kancil', 1]]); none.heroes.forEach((h) => { h.hurtT = 0; }); const plainHit = blow(none, 1, 2), plainTaken = blow(none, 2, 1);
  near(blow(m, 1, 2) / plainHit, 1.1, 0.001, 'Fangs'); near(blow(m, 2, 1) / plainTaken, 1, 0.001); run(m, 46); near(blow(m, 1, 2) / plainHit, 1, 0.001, 'and then it is over');
  m = win('ketam'); near(blow(m, 2, 1) / plainTaken, 0.9, 0.001, 'Shell'); near(blow(m, 1, 2) / plainHit, 1, 0.001);
  m = win('naga'); m.heroes[1].cds[1] = m.heroes[2].cds[1] = 5; run(m, 2); near(m.heroes[1].cds[1], 2.5, 0.05, 'Flow'); near(m.heroes[2].cds[1], 3, 0.05);
  m = win('kala'); blow(m, 1, 2); assert.ok(S.effect(m.heroes[2], 'burn'), 'Venom'); const hp = m.heroes[2].hp; run(m, 2.2); near(hp - m.heroes[2].hp, m.heroes[2].max * 0.016, 1.5); m = win('kala'); blow(m, 2, 1); assert.ok(!S.effect(m.heroes[1], 'burn'));
  m = win('kraken'); blow(m, 1, 2); near(S.effect(m.heroes[2], 'slow').amount, 0.15, 0.001, 'Grip'); near(S.effect(m.heroes[2], 'slow').left, 1, 0.05); blow(m, 2, 1); assert.ok(!S.effect(m.heroes[1], 'slow')); run(m, 1.1); assert.ok(!S.effect(m.heroes[2], 'slow'));
});
test('the Kraken: one arm under each of the nearest three, one for those who stand together, and none that lands once it is beaten', () => {
  const C = D.camps.kraken, B = C.blows[0], place = (spots) => { const m = match(spots.map((q, i) => ['semaun', i % 2, 0, 0])), [g] = camp(m, 'kraken'); m.heroes.forEach((h, i) => Object.assign(h, { x: g.hx + spots[i][0], y: g.hy + spots[i][1] })); S.fill(m); S.hurt(m, g, 5, m.heroes[0], 'attack'); g.turn = 0; g.cd = 0; for (let i = 0; i < 60 && !m.zones.length; i++) S.step(m, [], dt); return [m, g]; };
  let [m, g] = place([[70, 0], [-50, 10], [0, 60], [90, 40], [0, -300]]); assert.equal(m.zones.length, 3); m.zones.forEach((z) => { assert.equal(z.kind, 'belit'); assert.equal(z.team, 2); assert.ok(m.heroes.slice(0, 4).some((h) => Math.hypot(h.x - z.x, h.y - z.y) < 1)); });
  assert.ok(m.zones.some((z) => Math.hypot(m.heroes[0].x - z.x, m.heroes[0].y - z.y) < 1), 'the one it is angry with is always among them'); assert.ok(!m.zones.some((z) => Math.hypot(m.heroes[3].x - z.x, m.heroes[3].y - z.y) < 1), 'not the furthest');
  const was = m.heroes.map((h) => h.hp); m.events.length = 0; run(m, B.wait + 0.05); assert.equal(m.events.filter((e) => e.type === 'burst' && e.kind === 'belit').length, 3); [0, 1, 2].forEach((i) => { assert.ok(m.heroes[i].hp < was[i]); assert.ok(S.effect(m.heroes[i], 'stun')); });
  [m, g] = place([[70, 0], [74, 6], [66, -6]]); assert.equal(m.zones.length, 1, 'together: one arm');
  [m, g] = place([[70, 0], [-50, 10]]); assert.equal(m.zones.length, 2); S.hurt(m, g, 1e5, m.heroes[0], 'attack'); const hp = m.heroes[1].hp; run(m, 1.2); assert.ok(m.heroes[1].hp >= hp, 'beaten: the arms fall back'); assert.equal(m.zones.length, 0);
});
test('a jungle camp fights back, pays, and returns after 75 s', () => {
  const m = match([['badang', 0, 480, 324], ['lampai', 1, 1500, 480]]), h = m.heroes[0], [r] = camp(m, 'raptor');
  run(m, 2); assert.equal(h.hp, h.max, 'it leaves people alone'); const had = [h.manik, h.xp];
  const e = seen(m, 30, [{ attack: true }], 0), gone = e.find((x) => x.type === 'cleared'); assert.ok(gone, 'beaten'); assert.equal(gone.team, 0); assert.ok(e.some((x) => x.what === 'claw'));
  near(h.xp - had[1], 60, 0.1); near(h.manik - had[0] - D.income * Math.max(0, m.t - 20), 60, 1); near(r.back - gone.t, 75, 0.1);
});
test('zombies pay 60 for the pair, shared by those near', () => {
  const m = match([['badang', 0, 288, 380], ['lampai', 0, 300, 400], ['kancil', 0, 800, 480]]), z = camp(m, 'zombie'); assert.equal(z.length, 2);
  z.forEach((b) => S.hurt(m, b, 1e4, m.heroes[0], 'attack')); assert.deepEqual(plain(m.heroes.map((h) => h.xp)), [30, 30, 0]);
});
test('a camp dragged too far walks home and heals', () => {
  const m = match([['belalang', 0, 504, 300]]), h = m.heroes[0], [r] = camp(m, 'raptor'); S.hurt(m, r, 300, h, 'attack');
  let far = 0, home = false; run(m, 8, [{ x: -0.45, y: 0.35 }], () => { far = Math.max(far, Math.hypot(r.x - r.hx, r.y - r.hy)); home = home || r.homeward; h.hp = h.max; });
  assert.ok(far > 60 && far < 135, `it went ${far}`); assert.ok(home); near(r.x, r.hx, 5); assert.equal(r.hp, r.max);
});
test('the sea ghosts give Sorakan: 20% faster out of combat for 45 s', () => {
  const m = match([['badang', 0, 780, 340], ['lampai', 0, 40, 480], ['kancil', 1, 1500, 480]]), [a, b, c] = m.heroes, s = camp(m, 'siren'), was = b.manik; assert.equal(s.length, 2);
  s.forEach((g) => S.hurt(m, g, 1e4, a, 'attack')); near(b.manik - was, 50, 0.1, 'everyone on the team'); near(m.cheer[0] - m.t, 45, 0.1); assert.equal(m.cheer[1], 0);
  near(S.speed(m, b), 76 * 1.2, 0.01); near(S.speed(m, a), 76, 0.01, 'not in a fight'); near(S.speed(m, c), 90, 0.01); run(m, 46); near(S.speed(m, b), 76, 0.01);
});
test('the Gergasi sleeps until hit, warns before each blow, and does not leave its ring', () => {
  const m = match([['belalang', 0, 800, 560], ['badang', 1, 800, 640]]), [a, b] = m.heroes; m.t = 360; const [g] = camp(m, 'gergasi');
  run(m, 1); assert.ok(g.asleep); near(g.max, 6500 + 800, 20); assert.equal(b.hp, b.max); b.hp = 0; a.y = 500; S.fill(m); assert.equal(S.pickTarget(m, a, 40), null, 'nobody walks up to it by accident'); a.y = 560; b.hp = b.max; S.fill(m);
  S.hurt(m, g, 50, a, 'attack'); assert.ok(!g.asleep && m.events.some((e) => e.type === 'wake'));
  let warned = 0; const e = seen(m, 5, [], 0), z = e.find((x) => x.type === 'burst' && x.kind === 'ayunan'); assert.ok(z, 'it struck'); near(e.find((x) => x.what === 'ayunan' && x.target === 2).amount, 140 * 0.8 * 100 / 130 / 2, 1, 'Kulit Batu halves the first');
  b.hp = 0; b.back = 1e9; a.y = 520; run(m, 6, [], () => { a.hp = a.max; warned = Math.max(warned, Math.hypot(g.x - g.hx, g.y - g.hy)); }); assert.ok(warned < 50, `it went ${warned}`);
  const c = match([['badang', 0, 760, 632]]), [q] = camp(c, 'gergasi'); once(c, 0, { cast: { slot: 0, ax: 1, ay: 0 } }); run(c, 0.4); assert.ok(q.hp < q.max && !S.effect(q, 'stun'), 'too big to stun');
});
test('the Gergasi and his club: all the way round, then down on the ground, by turns', () => {
  const m = match([['semaun', 0, 0, 0], ['lampai', 0, 0, 0]]), [a, b] = m.heroes, [g] = camp(m, 'gergasi'), hold = () => { a.hp = a.max; b.hp = b.max; };
  const stand = (h, x, y) => Object.assign(h, { x: g.x + x, y: g.y + y, vx: 0, vy: 0, dash: null }); stand(a, 40, 0); stand(b, -64, 0); S.hurt(m, g, 10, a, 'attack');
  const until = (act) => { for (let i = 0; i < 300 && !(g.act === act && g.actT < 0.05); i++) { S.step(m, [], dt); hold(); stand(a, 40, 0); stand(b, -64, 0); } assert.equal(g.act, act); };
  until('attack'); let z = m.zones.find((o) => o.kind === 'ayunan'); assert.ok(z && z.r === 74 && Math.hypot(z.x - g.x, z.y - g.y) < 1, 'the whole circle is marked first'); let e = seen(m, 1.1, []);
  for (const h of [a, b]) assert.ok(e.some((x) => x.what === 'ayunan' && x.target === h.id), 'in front of him and behind him'); assert.ok(a.x > g.x + 50 && b.x < g.x - 74, `both are thrown back: ${a.x - g.x}, ${b.x - g.x}`); assert.ok(!S.effect(a, 'stun')); hold();
  until('cast'); z = m.zones.find((o) => o.kind === 'hentak'); near(z.x, g.x + 38, 1); near(z.y, g.y, 1); e = seen(m, 1.15, []); const hit = e.filter((x) => x.what === 'hentak'); assert.equal(hit.length, 1, 'only those in front'); assert.equal(hit[0].target, a.id); assert.ok(S.effect(a, 'stun')); hold();
  until('attack'); until('cast'); const at = m.zones.find((o) => o.kind === 'hentak').x; stand(a, 0, 100); stand(b, -100, 0); e = []; for (let i = 0; i < 34; i++) { S.step(m, [], dt); const q = m.zones.find((o) => o.kind === 'hentak'); if (q) assert.equal(q.x, at, 'the mark does not follow you'); e.push(...m.events.filter((x) => x.t === m.t)); } assert.ok(!e.some((x) => x.type === 'hit' && x.what === 'hentak'), 'you can step aside');
  until('attack'); until('cast'); S.hurt(m, g, 1e6, a, 'attack'); run(m, 1.2); assert.ok(!m.zones.some((o) => o.kind === 'hentak') && a.hp === a.max, 'a beaten giant does not finish his blow');
});
test('beating the Gergasi: 150 manik each and a giant in the weakest lane, or the middle on a tie', () => {
  const m = match([['badang', 0, 800, 610], ['lampai', 0, 40, 480]]), [a, b] = m.heroes, [g] = camp(m, 'gergasi'), was = b.manik; S.hurt(m, g, 1e5, a, 'attack');
  near(b.manik - was, 150, 0.1); let s = m.laskar.find((l) => l.kind === 'giant'); assert.ok(s && s.team === 0 && s.lane === 1); near(g.back - m.t, 150, 0.1); assert.equal(s.hp, D.laskar.giant.hp);
  const n = match([['badang', 1, 800, 610]]); n.towers.find((t) => t.team === 0 && t.lane === 2 && t.tier === 'outer').hp = 0; S.hurt(n, camp(n, 'gergasi')[0], 1e5, n.heroes[0], 'attack'); s = n.laskar[0]; assert.ok(s.lane === 2 && s.team === 1 && s.x > 1400);
});
test('the friendly giant breaks towers and brings the escort with it', () => {
  const m = match([['badang', 0, 800, 610]]); S.hurt(m, camp(m, 'gergasi')[0], 1e5, m.heroes[0], 'attack'); const g = m.laskar[0], t = m.towers.find((o) => o.team === 1 && o.tier === 'outer' && o.lane === 1);
  g.x = 960; g.y = 480; const e = seen(m, 6.5, []); assert.ok(e.filter((x) => x.type === 'stomp').length >= 3); near(t.max - t.hp, 3 * D.laskar.giant.siege * 100 / (100 + D.towers.outer.def), 60); assert.ok(t.escort);
  S.fill(m); const l = laskar(m, 1, g.x + 12, g.y), k = laskar(m, 1, g.x + 20, g.y + 8), j = laskar(m, 1, g.x - 40, g.y), blows = seen(m, 5, []).filter((x) => x.type === 'stomp'); assert.ok(l.hp < l.max && k.hp < k.max, 'it lands on more than one');
  assert.ok(blows.some((x) => x.round) && j.hp < j.max, 'and his club goes round behind him too');
});

// ------------------------------------------------------------------ items
const rich = (kinds) => { const m = match(kinds); m.heroes.forEach((h) => { h.manik = 1e5; }); return m; };
test('items: bought anywhere, one of each, sold for 60% of all you paid', () => {
  const m = rich([['badang', 0, 800, 480]]), h = m.heroes[0]; m.t = 5;   // before income starts
  once(m, 0, { buy: 'gelang' }); assert.equal(h.items.join(), 'gelang'); near(h.manik, 1e5 - 550, 0.01); assert.equal(h.max, 1150); assert.equal(h.hp, 1150); assert.equal(S.defence(m, h), 40);
  once(m, 0, { buy: 'keris' }); once(m, 0, { buy: 'perisai' }); once(m, 0, { buy: 'loket' }); assert.equal(h.items.join(), 'gelang,keris,perisai', 'three places at first'); assert.equal(S.power(h), 48 + 35);
  const had = h.manik; once(m, 0, { sell: 'gelang' }); near(h.manik, had + 330, 0.01); assert.equal(h.max, 1050); assert.equal(h.hp, 1050); assert.equal(h.tiers.length, h.items.length);
  h.manik = 100; once(m, 0, { buy: 'selendang' }); assert.equal(h.items.length, 2, 'not without the manik'); assert.ok(h.manik >= 0);
});
test('items: buy one again to make it better, up to level 3', () => {
  const m = rich([['badang', 0, 800, 480]]), h = m.heroes[0]; m.t = 5; const e = seen(m, 0.1, [{ buy: 'gelang', tier: 1 }]); near(h.manik, 1e5 - 550, 0.01, 'a double tap buys once'); assert.equal(e.find((x) => x.type === 'buy').tier, 1);
  assert.equal(S.price('gelang', 2), 330); assert.equal(S.price('gelang', 3), 440); once(m, 0, { buy: 'gelang', tier: 2 }); assert.equal(h.items.join(), 'gelang'); assert.equal(h.tiers.join(), '2'); assert.equal(h.max, 900 + 400); assert.equal(S.defence(m, h), 30 + 16);
  once(m, 0, { buy: 'gelang', tier: 3 }); assert.equal(h.max, 900 + 600); near(h.manik, 1e5 - 550 - 330 - 440, 0.01); assert.ok(!S.allowed(h, 'gelang')); once(m, 0, { buy: 'gelang' }); near(h.manik, 1e5 - 1320, 0.01, 'three is the best there is');
  once(m, 0, { sell: 'gelang' }); near(h.manik, 1e5 - 1320 * 0.4, 0.01); assert.equal(h.items.length + h.tiers.length, 0); assert.equal(h.max, 900);
  once(m, 0, { buy: 'keris' }); once(m, 0, { buy: 'busur' }); once(m, 0, { buy: 'perisai' }); once(m, 0, { buy: 'busur' }); assert.equal(h.tiers.join(), '1,2,1', 'a full bag can still be made better'); once(m, 0, { sell: 'keris' }); assert.equal(h.items.join() + ' ' + h.tiers.join(), 'busur,perisai 2,1', 'each keeps its own level');
});
test('items: a fourth place at level 6 and a fifth at level 9', () => {
  const m = rich([['badang', 0, 800, 480]]), h = m.heroes[0], all = D.itemOrder, fill = () => { for (const id of all) once(m, 0, h.items.includes(id) ? {} : { buy: id }); return h.items.length; };
  assert.equal(fill(), 3); level(m, h, 5); assert.equal(fill(), 3); level(m, h, 6); assert.equal(fill(), 4); level(m, h, 8); assert.equal(fill(), 4); level(m, h, 9); assert.equal(fill(), 5); level(m, h, D.maxLevel || 10); assert.equal(fill(), 5);
});
test('items: twelve, each one better at every level, and each with a picture', () => {
  assert.equal(D.itemOrder.length, 12); assert.deepEqual([...D.itemOrder].sort(), Object.keys(D.items).sort()); const art = readFileSync(new URL('../src/moba-art-items.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/moba-art.js', import.meta.url), 'utf8');
  for (const id of D.itemOrder) { const q = D.items[id]; assert.ok(new RegExp(`it_${id}\\b`).test(art), id); for (const k in q.gear) { assert.equal(q.gear[k].length, 3, id); assert.ok(q.gear[k][0] < q.gear[k][1] && q.gear[k][1] < q.gear[k][2], `${id} ${k}`); } }
  for (const k of D.order) { const b = D.heroes[k].build; assert.equal(new Set(b).size, 5, k); assert.ok(b.every((id) => D.items[id]), k); }
});
test('Baju Landak pricks an attacker, Lembing Buluh goes through defence, Mangkuk Jamu heals slowly', () => {
  const m = rich([['lampai', 0, 700, 480], ['badang', 1, 780, 480]]), [a, b] = m.heroes; m.t = 5; b.hurtT = m.t; const plainHit = S.hurt(m, b, 200, a, 'attack'); assert.equal(a.hp, a.max, 'nothing yet');
  once(m, 1, { buy: 'landak' }); b.hurtT = m.t; const did = S.hurt(m, b, 200, a, 'attack'); near(a.max - a.hp, did * 0.15 * 100 / (100 + S.defence(m, a)), 0.5); const now = a.hp; b.hurtT = m.t; S.hurt(m, b, 200, a, 'kawah'); S.hurt(m, b, 50, null, 'tower'); assert.equal(a.hp, now, 'only for attacks');
  once(m, 1, { sell: 'landak' }); once(m, 0, { buy: 'lembing' }); b.hp = b.max; b.hurtT = m.t; const through = S.hurt(m, b, 200, a, 'attack'); near(plainHit, 200 * 100 / 130, 0.5); near(through, 200 * 100 / (100 + 30 * 0.8), 0.5);
  once(m, 1, { buy: 'jamu' }); b.hp = 300; b.fightT = b.hurtT = m.t; const was = b.hp; for (let i = 0; i < 30; i++) { b.fightT = m.t; S.step(m, [], dt); } near(b.hp - was, 4, 0.6, 'also in a fight'); b.hp = 0; b.back = 1e9; run(m, 1); assert.equal(b.hp, 0, 'never brings you back');
});
test('items: also while waiting to come back, with full health on return', () => {
  const m = rich([['lampai', 0, 800, 480], ['badang', 1]]), h = m.heroes[0]; S.hurt(m, h, 1e5, m.heroes[1], 'attack');
  once(m, 0, { buy: 'gelang' }); assert.equal(h.items.length, 1); assert.equal(h.hp, 0); run(m, 6); assert.equal(h.hp, h.max); assert.equal(h.max, D.heroes[h.kind].hp[0] + 250);
});
test('items: speed, attack speed, cooldowns, healing from hits, and what a level adds', () => {
  const m = rich([['belalang', 0, 700, 480], ['badang', 1, 780, 480]]), [a, b] = m.heroes, was = S.rate(a);
  once(m, 0, { buy: 'busur' }); near(S.rate(a), was * 1.25, 0.001); once(m, 0, { buy: 'selendang' }); near(S.rate(a), was * 1.4, 0.001); near(S.speed(m, a), 88, 0.01);
  once(m, 0, { sell: 'busur' }); once(m, 0, { buy: 'kitab' }); near(S.cooldown(a, 0), D.heroes.belalang.skills[0].cd * 0.85, 0.001); once(m, 0, { cast: { slot: 0, ax: 1, ay: 0 } }); near(a.cds[0], D.heroes.belalang.skills[0].cd * 0.85, 0.05);
  once(m, 0, { buy: 'rantai' }); a.hp = 100; b.hurtT = m.t; const did = S.hurt(m, b, 200, a, 'attack'); near(a.hp, 100 + did * 0.12, 0.01);
  const n = rich([['badang', 0]]), h = n.heroes[0]; once(n, 0, { buy: 'gelang' }); level(n, h, 3); assert.equal(h.max, 900 + 220 + 250);
});
test('Loket Fajar shields once in 60 s, below 30% health, and more at each level', () => {
  const m = rich([['kesuma', 0, 800, 480], ['badang', 1]]), [a, b] = m.heroes; once(m, 0, { buy: 'loket' }); a.hurtT = m.t;
  S.hurt(m, a, 100, b, 'attack'); assert.equal(a.shield, 0); a.hp = a.max * 0.31; S.hurt(m, a, 60, b, 'attack'); assert.equal(a.shield, 200); a.shield = 0;
  S.hurt(m, a, 10, b, 'attack'); assert.equal(a.shield, 0, 'not twice'); m.t += 61; S.hurt(m, a, 10, b, 'attack'); assert.equal(a.shield, 200); a.shield = 0;
  once(m, 0, { buy: 'loket' }); once(m, 0, { buy: 'loket' }); m.t += 61; a.hp = a.max * 0.2; S.hurt(m, a, 10, b, 'attack'); assert.equal(a.shield, 420);
});
test('bots follow the suggestion: items, then better ones, until there is nothing left to buy', () => {
  for (const k of D.order) {
    const m = rich([[k, 0, 200, 480]]), h = m.heroes[0], shopping = () => { const inputs = []; for (let i = 0; i < 160; i++) { MobaBots.fill(m, inputs, 'normal'); S.step(m, inputs, dt); } }; h.bot = true;
    shopping(); assert.equal(h.items.join(), D.heroes[k].build.slice(0, 3).join(), 'three places'); assert.equal(h.tiers.join(), '3,3,3'); assert.equal(S.nextItem(h), '');
    level(m, h, 9); shopping(); assert.equal(h.items.join(), D.heroes[k].build.join()); assert.equal(h.tiers.join(), '3,3,3,3,3'); assert.equal(S.nextItem(h), '');
  }
  const m = match([['badang', 0]]), h = m.heroes[0], b = D.heroes.badang.build, order = []; for (let id; (id = S.nextItem(h));) { h.manik = 1e4; once(m, 0, { buy: id }); order.push(id); } assert.equal(order.slice(0, 5).join(), [b[0], b[1], b[0], b[2], b[1]].join(), 'two items, a better one, the third, ...');
});

// ------------------------------------------------------------------ battle spells and pings
test('Langkah: 60 px, 90 s, and over trees, the stands and pillars', () => {
  const m = match([['badang', 0, 800, 480]]), h = m.heroes[0]; h.spell = 'langkah'; once(m, 0, { x: 1, spell: true }); run(m, 0.3); near(h.x, 860, 3); near(h.spellCd, 90 - 0.3, 0.1);
  once(m, 0, { x: 1, spell: true }); run(m, 0.3); assert.ok(h.x < 865, 'not again so soon');
  const n = match([['badang', 0, 640 - 12, 232]]), w = n.heroes[0]; w.spell = 'langkah'; n.camps.length = 0; once(n, 0, { x: 0, y: 1, spell: true }); run(n, 0.3); near(w.x, 628, 1, 'along the stand it is a plain dash');
  // [from x, y, which way, what]: he lands on open ground behind it, and nothing hits him on the way
  for (const [x, y, dx, dy, what] of [[290, 238, 0, 1, 'the thick trees'], [290, 330, 0, -1, 'and back'], [500, 214, 0, 1, 'thin trees'], [628, 272, 1, 0, 'a stand'], [684, 206, 0, 1, 'the upper stand'], [730, 386, 0, 1, 'a pillar'], [1310, 238, 0, 1, 'the other half']]) {
    const q = match([['badang', 0, x, y], ['badang', 1, 1400, 480]]), a = q.heroes[0]; q.camps.length = 0; a.spell = 'langkah'; assert.ok(!M.blocked(x, y, 8), what + ': a start on open ground');
    once(q, 0, { x: dx, y: dy, spell: true }); const e = q.events.find((v) => v.type === 'spell'), hp = a.hp; assert.ok(a.dash.over && S.effect(a, 'aloft'), what); S.hurt(q, a, 500, q.heroes[1], 'attack'); assert.equal(a.hp, hp, what + ': out of reach');
    run(q, 0.4); assert.ok(!a.dash && !S.effect(a, 'aloft') && !M.blocked(a.x, a.y, 8), what); near(a.x, e.tx, 1); near(a.y, e.ty, 1);
    const far = (a.x - x) * dx + (a.y - y) * dy; assert.ok(far >= 59 && far <= D.jump.reach && !M.clear(x, y, a.x, a.y, 8), what + ' ' + far);
  }
  // the edge of the field stops him, and so do trees that go on for too long
  for (const [x, y, dx, dy] of [[800, 74, 0, -1], [414, 240, 1, 0]]) { const q = match([['badang', 0, x, y]]), a = q.heroes[0]; q.camps.length = 0; a.spell = 'langkah'; once(q, 0, { x: dx, y: dy, spell: true }); assert.ok(!a.dash || !a.dash.over); run(q, 0.4); assert.ok(!M.blocked(a.x, a.y, 8) && Math.hypot(a.x - x, a.y - y) < 62); }
  // a hurt bot who is chased beside the trees goes over them, on both sides of the field
  for (const team of [0, 1]) {
    let used = 0, over = 0; const X = (v) => team ? 1600 - v : v;
    for (let seed = 1; seed <= 12; seed++) {
      const c = match([['badang', team, X(290), 238], ['kesuma', 1 - team, X(310), 204], ['tuah', 1 - team, X(280), 200]], { seed }), b = c.heroes[0], inputs = []; b.spell = 'langkah'; b.bot = true; b.hp = b.max * 0.2;
      for (let i = 0; i < 45 && b.spellCd <= 0; i++) { b.cds = [9, 9, 9]; MobaBots.fill(c, inputs, 'hard'); S.step(c, inputs, dt); }
      if (b.spellCd > 0) { used++; if (b.dash && b.dash.over && b.dash.ty > 326) over++; }
    }
    assert.ok(used >= 8 && over >= used * 0.75, `team ${team}: ${over} of ${used} over the trees`);
  }
});
test('Penawar heals 90 + 25 a level and is not spent on a healthy hero; Lari is 35% for 6 s', () => {
  const m = match([['badang', 0, 800, 480]]), h = m.heroes[0]; h.spell = 'penawar'; once(m, 0, { spell: true }); assert.equal(h.spellCd, 0);
  level(m, h, 3); h.hp = 100; h.fightT = m.t; once(m, 0, { spell: true }); near(h.hp, 240, 0.01); assert.ok(h.spellCd > 74);
  const n = match([['badang', 0, 800, 480]]), r = n.heroes[0]; r.spell = 'lari'; once(n, 0, { spell: true }); near(S.speed(n, r), 76 * 1.35, 0.01); run(n, 5.8); near(S.speed(n, r), 76 * 1.35, 0.01); run(n, 0.3); near(S.speed(n, r), 76, 0.01);
});
test('battle spells: nothing while stunned or knocked out', () => {
  const m = match([['badang', 0, 800, 480]]), h = m.heroes[0]; h.spell = 'lari'; h.effects.push({ kind: 'stun', left: 1, amount: 0 }); once(m, 0, { spell: true }); assert.equal(h.spellCd, 0);
  h.effects = []; S.hurt(m, h, 1e5, null, 'tower'); once(m, 0, { spell: true }); assert.equal(h.spellCd, 0);
});
test('pings: only your team gets them, one in 1.5 s, and they fade', () => {
  const m = match([['badang', 0, 800, 480], ['lampai', 1, 900, 480]]);
  once(m, 0, { ping: { kind: 'attack', x: 1e9, y: -5 } }); assert.deepEqual([m.pings[0].x, m.pings[0].y, m.pings[0].team], [1600, 0, 0]);
  once(m, 0, { ping: { kind: 'defend', x: 10, y: 10 } }); assert.equal(m.pings[0].kind, 'attack'); run(m, 1.6);
  once(m, 0, { ping: { kind: 'help', x: 10, y: 10 } }); assert.equal(m.pings.length, 1, 'the last one counts'); near(m.pings[0].x, 800, 1); run(m, D.ping.answer + 0.1); assert.equal(m.pings.length, 0);
});
test('bots answer a ping: they come to help, and go to the Gergasi together', () => {
  const kinds = [['badang', 0, 700, 784], ['semaun', 0, 500, 176], ['bualang', 0, 500, 480], ['pelita', 0, 400, 784], ['kancil', 0, 300, 400]], m = match(kinds), inputs = [{}]; m.heroes.forEach((h, i) => { h.bot = i > 0; h.job = ['bottom', 'top', 'mid', 'bottom2', 'roam'][i]; });
  const go = (s) => { for (let i = 0; i < s * 30; i++) { MobaBots.fill(m, inputs, 'normal'); S.step(m, inputs, dt); inputs[0] = {}; } };
  inputs[0] = { ping: { kind: 'help', x: 0, y: 0 } }; go(8); assert.ok(m.heroes.filter((h) => h.bot && S.dist(h, m.heroes[0]) < 160).length >= 3, 'three come to help');
  m.t = 300; const g = m.camps.find((b) => b.kind === 'gergasi'); g.back = 0; inputs[0] = { ping: { kind: 'giant', x: 0, y: 0 } }; go(10); assert.ok(m.heroes.filter((h) => h.bot && S.dist(h, g) < 200).length >= 3, 'three go to the giant');
});
// five bots of the River team far from home, with their Tiang Seri open. foes: who stands beside it
function siege(level, foes) {
  const at = [['badang', 700, 784], ['semaun', 760, 176], ['bualang', 800, 480], ['pelita', 640, 784], ['kancil', 700, 300]], m = match(at.map(([k, x, y]) => [k, 0, x, y]).concat([['kesuma', 1, 1500, 480]])), inputs = [];
  m.heroes.forEach((h, i) => { h.bot = i < 5; h.job = [...D.jobOrder, 'mid'][i]; }); m.towers.filter((t) => t.lane === 1 && t.team === 0 && t.tier !== 'core').forEach((t) => { t.hp = 0; });
  const core = m.towers.find((t) => t.team === 0 && t.tier === 'core'), units = foes(m, core);
  const go = (s, hit) => { for (let i = 0; i < s * 30; i++) { MobaBots.fill(m, inputs, level); S.step(m, inputs, dt); if (hit && i % 15 === 0) S.hurt(m, core, 10, units[0], 'laskar'); units.forEach((u) => { u.hp = u.max; }); } };
  return { m, core, go, home: () => m.heroes.filter((h) => h.bot && S.dist(h, core) < 200).length };
}
test('bots: they come home as soon as enemies are near their Tiang Seri, and all of them when it is hit', () => {
  const hero = (m, c) => { const h = m.heroes[5]; h.x = c.x + 80; h.y = c.y; h.max = h.hp = 1e5; return [h]; };
  for (const [level, seconds] of [['easy', 13], ['normal', 11], ['hard', 11]]) { const q = siege(level, hero); q.go(seconds, true); assert.equal(q.home(), 5, `${level}: everyone comes`); }
  for (const [level, seconds] of [['easy', 13], ['normal', 11], ['hard', 11]]) { const calm = siege(level, hero); calm.go(0.2, false); assert.ok(calm.m.alarm[0].on, 'nothing was hit yet, and they know'); assert.equal(calm.m.alarm[0].crew.length, 3, 'three for one hero'); calm.go(seconds, false); assert.ok(calm.home() >= 3, `${level}: they are there before it is hit`); }
  const gone = siege('normal', hero); gone.go(3, false); gone.m.heroes[5].x = 1400; gone.go(2, false); assert.equal(gone.m.alarm[0].on, false, 'over once the enemy has left');
  const far = siege('normal', (m, c) => [Object.assign(m.heroes[5], { x: c.x + 380, y: c.y, max: 1e5, hp: 1e5 })]); far.go(0.2, false); assert.equal(far.m.alarm[0].on, false, 'not yet: they are still far from it');
  const few = siege('normal', (m, c) => [laskar(m, 1, c.x + 70, c.y)]); few.go(4, true); assert.ok(few.m.alarm[0].on); assert.equal(few.m.alarm[0].crew.length, 2, 'one laskar is work for two');
  const shut = siege('normal', hero); shut.m.towers.forEach((t) => { if (!t.team && t.tier !== 'core') t.hp = t.max; }); shut.go(3, true); assert.ok(shut.m.alarm[0].crew.length <= 2 && !shut.m.alarm[0].big, 'behind its towers it is safe: two will do');
});
// five bots of the River team in the middle of the map, everything of the Forest team open. out: how many of theirs are knocked out, for 30 s
function chance(out, seconds, t = 480) {
  const kinds = [['badang', 0, 1090, 470], ['semaun', 0, 1060, 500], ['bualang', 0, 1040, 450], ['pelita', 0, 1050, 520], ['kancil', 0, 1080, 440], ['kesuma', 1], ['jentayu', 1], ['belalang', 1], ['helang', 1], ['duyung', 1]].filter(([k]) => D.heroes[k]);
  const m = match(kinds), inputs = []; m.t = t;
  m.heroes.forEach((h, i) => { h.bot = !h.team; h.job = D.jobOrder[i % 5]; if (h.team && i - 5 < out) { h.hp = 0; h.back = t + 30; } else if (h.team) Object.assign(h, { x: 1300, y: 780 }); });
  m.towers.forEach((q) => { if (q.team && q.tier !== 'core') q.hp = 0; });
  const core = m.towers.find((q) => q.team === 1 && q.tier === 'core');
  for (let i = 0; i < seconds * 30; i++) { MobaBots.fill(m, inputs, 'normal'); S.step(m, inputs, dt); m.heroes.forEach((h, j) => { if (h.team && j - 5 >= out) { h.x = 1300; h.y = 780; } }); }
  return { m, core, near: () => m.heroes.filter((h) => !h.team && S.dist(h, core) < 200).length };
}
test('bots: with three of theirs knocked out and the Tiang Seri open, they end the match', () => {
  const q = chance(3, 9); assert.ok(q.m.survey.end[0], 'they know it is the moment'); assert.ok(q.near() >= 4, 'they go there together: ' + q.near()); assert.ok(S.life(q.core) < q.core.max + q.core.armourMax, 'and hit it');
  assert.equal(chance(1, 2).m.survey.end[0], false, 'not when only one is missing');
  assert.equal(chance(3, 2, 200).m.survey.end[0], false, 'and not this early');
});
// Five of the River team, bots but for `me`, and some of the Forest team, who are held where they stand and never tire
function trouble(level, at, foes, me = -1) {
  const m = match(at.map(([k, x, y]) => [k, 0, x, y]).concat(foes.map(([k, x, y]) => [k, 1, x, y]))), inputs = []; m.t = 200;
  m.heroes.forEach((h, i) => { h.bot = i < 5 && i !== me; h.job = i < 5 ? D.jobOrder[i] : 'mid'; });
  const go = (s, each) => { for (let i = 0; i < s * 30; i++) { MobaBots.fill(m, inputs, level); if (each) each(i); S.step(m, inputs, dt); m.heroes.slice(5).forEach((h, k) => { h.x = foes[k][1]; h.y = foes[k][2]; h.hp = h.max; }); } };
  return { m, go, close: (p, r) => m.heroes.filter((h) => h.team === 0 && h.hp > 0 && S.dist(h, p) < r) };
}
test('bots: a tower that is hit is defended, by as many as it takes', () => {
  // the hero of the top lane is knocked out, and two enemies are at that tower. The others are busy in the other lanes
  const at = [['badang', 40, 480], ['bualang', 560, 480], ['lampai', 520, 784], ['pelita', 500, 760], ['kancil', 520, 640]], t = S.standing(match([]), 0, 'outer', 0);
  for (const level of ['easy', 'normal', 'hard']) for (const [part, least] of [[0.9, 1], [0.45, 2]]) {
    const q = trouble(level, at, [['kesuma', t.x + 60, t.y], ['semaun', t.x + 60, t.y + 20]]), tower = q.m.towers.find((o) => o.id === t.id), top = q.m.heroes[0]; let most = 0;
    top.hp = 0; top.back = 1e9; tower.hp = tower.max * part;
    q.go(10, (i) => { if (i % 15 === 0) S.hurt(q.m, tower, 20, q.m.heroes[5], 'attack'); tower.hp = tower.max * part - 1 - i / 100; most = Math.max(most, q.close(t, 230).length); });
    assert.ok(most >= least && most < 4, `${level}, ${part}: ${most} came for two attackers`);
  }
});
test('bots: a friend in trouble gets help, a person as well as a bot', () => {
  const at = [['badang', 560, 480], ['bualang', 300, 480], ['lampai', 330, 300], ['pelita', 330, 660], ['kancil', 60, 480]], foes = [['kesuma', 600, 480], ['semaun', 600, 500]];
  for (const me of [-1, 0]) {
    const q = trouble('normal', at, foes, me), h = q.m.heroes[0]; q.go(4, (i) => { h.x = 560; h.y = 480; h.hp = Math.max(h.hp, h.max * 0.5); if (i % 10 === 0) S.hurt(q.m, h, 40, q.m.heroes[5], 'attack'); });
    assert.ok(q.close(h, 175).length >= 3, `${q.close(h, 175).length - 1} came to ${me ? 'a bot' : 'you'}`);
  }
  const calm = trouble('normal', at, foes.slice(0, 1).map(([k]) => [k, 720, 480]), 0), c = calm.m.heroes[0]; S.hurt(calm.m, c, 20, calm.m.heroes[5], 'attack'); c.x = 560;
  calm.go(1, () => { c.x = 560; c.y = 480; }); assert.ok(calm.m.cries[0].list.every((o) => !o.crew.length), 'one stray shot calls nobody');
});
test('the best player of each team', () => {
  const m = match([['badang', 0], ['lampai', 0], ['pelita', 0], ['belalang', 1], ['semaun', 1], ['kancil', 1]]), [a, b, c, d, e, f] = m.heroes, ids = () => S.mvp(m).map((q) => q.id);
  Object.assign(b, { kos: 9, helps: 3, earned: 5000, dealt: 12000, taken: 6000, falls: 2 }); Object.assign(a, { kos: 1, helps: 4, earned: 3500, dealt: 3000, taken: 9000 }); Object.assign(c, { helps: 5, mended: 2000, earned: 3500, dealt: 1500, taken: 5000 });
  Object.assign(e, { kos: 4, helps: 4, dealt: 6000, taken: 8000 }); Object.assign(d, { kos: 3, helps: 1, dealt: 7000, taken: 6000, falls: 6 }); Object.assign(f, { helps: 2, taken: 7000, falls: 3 });
  assert.deepEqual(plain(ids()), [b.id, e.id]); assert.equal(S.mvp(m)[0].why[0].what, 'kos'); assert.ok(S.mvp(m).every((q) => q.why.every((p) => p.points > 0 && p.share <= 1)));
  Object.assign(b, { kos: 2, helps: 1, dealt: 5000, falls: 7 }); Object.assign(c, { helps: 9, mended: 7000, taken: 7000, falls: 1 }); assert.equal(ids()[0], c.id, 'a healer can be the best');
  const clean = () => m.heroes.forEach((h) => { h.kos = h.helps = h.earned = h.dealt = h.taken = h.mended = h.falls = 0; });
  clean(); a.kos = 3; const one = S.mvp(m)[0]; assert.equal(one.id, a.id); assert.equal(one.why[0].share, 1, 'three of three is all of them');
  clean(); assert.equal(new Set(ids()).size, 2, 'there is always one in each team');
});
test('the best player: knockouts, helps, falls and manik earned decide it', () => {
  const m = match([['badang', 0], ['badang', 0], ['kancil', 1]]), [a, b] = m.heroes, best = () => S.mvp(m)[0].id, even = { kos: 5, helps: 5, falls: 4, earned: 4000, dealt: 9000, taken: 9000 };
  for (const [what, good] of [['kos', 7], ['helps', 7], ['earned', 5200], ['falls', 1]]) for (const [h, other] of [[a, b], [b, a]]) { Object.assign(h, even, { [what]: good }); Object.assign(other, even); assert.equal(best(), h.id, `more by ${what}`); }
  Object.assign(a, even, { kos: 9, helps: 8, falls: 2, earned: 5500, dealt: 7000, taken: 6000 }); Object.assign(b, even, { kos: 3, helps: 4, falls: 6, earned: 4000, dealt: 14000, taken: 14000 }); assert.equal(best(), a.id, 'twice the damage does not make up for a poor score');
});
test('everyone in order: five in each team, and all ten', () => {
  const m = match(D.order.filter((k) => D.heroes[k].hp).slice(0, 10).map((k, i) => [k, i < 5 ? 0 : 1])), ids = (l) => Array.from(l, (q) => q.id);
  for (let n = 0; n < 300; n++) {
    m.heroes.forEach((h, i) => { ['kos', 'helps', 'falls', 'razed', 'camps'].forEach((k, j) => { h[k] = (n * 7 + i * 13 + j * 5 + n * i) % 11; }); h.earned = 1500 + (n * 977 + i * 1733) % 4000; h.dealt = (n * 3571 + i * 2113) % 15000; h.taken = (n * 1201 + i * 4177) % 15000; });
    m.winner = n % 3 - 1;
    const r = S.ranking(m); assert.deepEqual(ids(r.teams[0]).sort(), ids(m.heroes.slice(0, 5)).sort()); assert.equal(new Set(ids(r.all)).size, 10);
    for (const t of [0, 1]) assert.deepEqual(ids(r.all).filter((id) => S.find(m, id).team === t), ids(r.teams[t]), 'both lists agree');
    assert.deepEqual(ids(S.mvp(m)), [r.teams[0][0].id, r.teams[1][0].id]); for (const l of [...r.teams, r.all]) l.forEach((q, i) => assert.ok(!i || l[i - 1].sum >= q.sum - 1e-6));
  }
  const clean = () => m.heroes.forEach((h) => { h.kos = h.helps = h.falls = h.razed = h.camps = h.earned = h.dealt = h.taken = 0; });
  clean(); m.winner = 0; Object.assign(m.heroes[7], { kos: 15, helps: 6, earned: 7000, dealt: 20000, taken: 9000 }); m.heroes.slice(0, 5).forEach((h) => Object.assign(h, { kos: 4, helps: 4, falls: 3, earned: 4000, dealt: 6000, taken: 6000 }));
  assert.equal(S.ranking(m).all[0].id, m.heroes[7].id, 'the best of a losing team can be the best of all');
  clean(); assert.equal(S.ranking(m).all.length, 10, 'nothing happened, and still everyone has a place');
});
test('manik earned: all of it, spent or not, and a sale gives none', () => {
  const m = match([['badang', 0], ['lampai', 1]]), h = m.heroes[0], had = h.manik; assert.equal(h.earned, 0); S.gain(m, h, 0, 500); assert.equal(h.earned, 500); assert.equal(h.manik, had + 500);
  h.manik -= 400; assert.equal(h.earned, 500, 'spending takes nothing away'); m.t = D.times.income + 1; const was = h.earned, left = h.manik; S.step(m, [], dt); assert.ok(h.earned > was && Math.abs((h.earned - was) - (h.manik - left)) < 1e-9, 'the income of every second counts');
});
test('highlights: the best at each thing, and nobody for nothing', () => {
  const m = match([['badang', 0], ['lampai', 1], ['pelita', 0]]); m.heroes.forEach((h) => { h.manik = 0; }); assert.deepEqual(Object.values(plain(S.honours(m))), [[], [], []]);
  m.heroes[1].kos = 3; m.heroes[2].mended = 900; m.heroes[2].helps = 3; const got = S.honours(m); assert.equal(got[2][0], 'Most knockouts'); assert.equal(got[3][0], 'Best healer'); assert.equal(got[1].length, 0);
});

// ------------------------------------------------------------------ Sang Murai, the commentator
test('Sang Murai: his words are those of the script, and every rule has a line', () => {
  const rows = readFileSync(new URL('../docs/sang-murai-script.md', import.meta.url), 'utf8').split(/\r?\n/).filter((l) => /^\| `\w+`/.test(l) && !/_\*/.test(l)).map((l) => l.split('|').slice(1, -1).map((s) => s.trim())), said = {};
  for (const r of rows) { const id = r[0].match(/`(\w+)`/)[1]; if (r.length > 3) said[id] = r.slice(-3, -1); }
  assert.deepEqual(Object.keys(said).sort(), Object.keys(Murai.LINES).sort());
  for (const [id, [ms, en, mood]] of Object.entries(Murai.LINES)) {
    assert.deepEqual([ms, en].map((s) => s.replaceAll('|', ' ')), said[id], id); assert.equal(ms.split('|').length, en.split('|').length, `${id}: as many parts in both`); assert.ok(['shout', 'glad', 'low', 'soft'].includes(mood));
    assert.ok(!/\b(mati|bunuh|maut|bodoh|dead|die[sd]?|kill\w*|stupid|hodoh|ugly)\b/i.test(ms + ' ' + en), `${id}: kind words only`);
  }
  for (const g of Object.keys(Murai.RULES)) assert.ok(Murai.GROUPS[g], `${g} has no line`);
  for (const k of D.order) assert.ok(Murai.GROUPS[`hero_${k}`], `${k} is not greeted`);
  for (const k of ['nakhoda', 'panglima']) assert.ok(Murai.GROUPS[`chief_${k}`], `${k} is not greeted`);
});
test('Sang Murai: one line at a time, with rests, and never the same version twice in a row', () => {
  const m = S.create({ seed: 5, heroes: MobaBots.lineup('badang', 'top', 5).map((h) => ({ ...h, bot: true })) }), inputs = [], ears = [0, 5].map((i) => ({ me: m.heroes[i], talk: new Murai.Talk(), said: [] })); let last = 0;
  while (m.phase === 'play') {
    MobaBots.fill(m, inputs, 'normal'); S.step(m, inputs, dt); const fresh = m.events.filter((e) => e.id > last); if (fresh.length) last = fresh.at(-1).id;
    for (const q of ears) { fresh.forEach((e) => q.talk.hear(e, m, q.me)); q.talk.watch(m, q.me, false); const l = q.talk.tick(dt); if (l) q.said.push(l); }
  }
  for (const { said } of ears) {
    assert.ok(said.length > m.t / 60 * 1.5 && said.length < m.t / 60 * 6, `${said.length} lines in ${m.t.toFixed()} s`); const before = {}, times = {};
    said.forEach((l, i) => {
      const b = said[i - 1], r = Murai.RULES[l.group] || [6]; if (b && l.rank >= 4 && l.group.slice(0, 5) !== 'hero_') assert.ok(/^run\d/.test(l.group) && b.rank > 2 && l.from - b.from > 0.6 ||   // (the next of a run may break in)
        l.from - b.end >= (/^run\d/.test(l.group) ? 0.7 : l.rank < 6 ? 1.9 : 3.9), `${l.id} came ${(l.from - b.end).toFixed(1)} s after ${b.id}`);
      if (Murai.GROUPS[l.group].length > 1 && l.group !== 'quiet') assert.notEqual(l.id, before[l.group]); before[l.group] = l.id; times[l.group] = (times[l.group] || 0) + 1; if (r[2]) assert.ok(times[l.group] <= r[2], `${l.group} ${times[l.group]} times`);
    });
    assert.ok(said[0].group === 'start' && /^hero_/.test(said[1].group), 'a welcome, then your hero');
  }
});
test('Sang Murai: each side hears its own story, and what matters most comes first', () => {
  const m = match([['badang', 0], ['kesuma', 0], ['lampai', 1], ['kancil', 1]]), [a, b, c, d] = m.heroes;
  const hear = (me, ...events) => { const t = new Murai.Talk(() => 0); t.t = 50; t.free = 0; events.forEach((e) => t.hear(e, m, me)); const l = t.tick(dt); return l && l.id; };
  const ko = (who, by, more) => ({ type: 'ko', who: who.id, by: by ? by.id : 0, streak: 1, ...more });
  assert.deepEqual([a, b, c, d].map((h) => hear(h, ko(c, a))), ['you_ko_1', 'mate_ko_1', 'you_down_1', 'mate_down_1']);
  assert.equal(hear(a, ko(c, a, { first: true })), 'first_1'); assert.equal(hear(a, ko(c, a, { streak: 3 })), 'streak3_1'); assert.equal(hear(a, ko(c, a, { streak: 6 })), 'streak5_1'); assert.equal(hear(a, ko(c, a, { ended: true })), 'ended_1');
  const run = (n, more) => ({ streak: n, run: Array(n).fill(c.id), ...more });   // Rebah Dua and more: a teammate's from three on, and theirs is a warning
  assert.deepEqual([2, 3, 4, 5].map((n) => hear(a, ko(c, a, run(n)))), ['run2_1', 'run3_1', 'run4_1', 'run5_1']); assert.deepEqual([2, 3, 5].map((n) => hear(b, ko(c, a, run(n)))), ['mate_ko_1', 'run3_1', 'run5_1']); assert.deepEqual([2, 3, 5].map((n) => hear(d, ko(c, a, run(n)))), ['mate_down_1', 'run_foe_1', 'run_foe_1']); assert.equal(hear(c, ko(c, a, run(4))), 'you_down_1');
  { const t = new Murai.Talk(() => 0), says = (e, s) => { if (e) t.hear(e, m, a); const l = []; for (let i = 0; i < s / dt; i++) { const q = t.tick(dt); if (q) l.push(q.id); } return l; }; assert.deepEqual(says(ko(c, a), 0.3), ['you_ko_1']); assert.deepEqual(says(ko(d, a, run(2)), 0.2), [], 'let him begin first'); assert.deepEqual(says(ko(c, a, run(3)), 0.5), ['run3_1'], 'the double is old news by now'); }
  for (const [e, own, foe] of [[{ type: 'tower', team: 1, tier: 'outer' }, 'tower_foe_1', 'tower_own_1'], [{ type: 'giant', team: 0 }, 'gergasi_own_1', 'gergasi_foe_1'], [{ type: 'cleared', kind: 'siren', team: 0, court: true }, 'cheer_own_1', 'cheer_foe_1'], [{ type: 'cleared', kind: 'naga', team: 0, court: true }, 'boon_own_1', 'boon_foe_1']]) assert.deepEqual([hear(a, e), hear(c, e)], [own, foe]);
  assert.equal(hear(a, { type: 'tower', team: 1, tier: 'outer' }, ko(a, c), ko(c, a)), 'you_down_1'); assert.equal(hear(a, { type: 'cleared', kind: 'siren', team: -1, court: true }), null); assert.equal(hear(a, { type: 'cleared', kind: 'raptor', team: 0, court: false }), null);
  for (const k of [...D.bosses, 'gergasi']) assert.equal(hear(a, { type: 'soon', kind: k }), `${k}_soon_1`);
});
test('Sang Murai: the Tiang Seri and the end cut him off, and old news is dropped', () => {
  const m = match([['badang', 0], ['lampai', 1]]), me = m.heroes[0], core = m.towers.find((t) => t.team === 0 && t.tier === 'core'), t = new Murai.Talk(() => 0), go = (s, whole) => { const list = []; for (let i = 0; i < Math.round(s / dt); i++) { const l = t.tick(dt, whole); if (l) list.push(l.id); } return list; };
  t.say('start'); assert.deepEqual(go(0.5), ['start_1']); t.watch(m, me); t.say('dusk'); assert.deepEqual(go(0.2), [], 'he finishes his line first'); core.hp -= 50; t.watch(m, me); assert.deepEqual(go(0.1), ['core_own_low_1'].map((s) => s.slice(0, -2)), 'but not for the Tiang Seri');
  core.hp -= 50; t.watch(m, me); assert.deepEqual(go(20), [], 'the dusk is old news, and he does not call twice'); go(25); core.hp -= 50; t.watch(m, me); assert.deepEqual(go(0.1), ['core_own_low'], 'after 40 s he calls again');
  t.say('core_crack'); t.say('you_ko'); assert.deepEqual(go(0.1, true), ['core_crack']); t.say('core_fall'); t.say('win'); assert.deepEqual(go(0.1, true), ['core_fall'], 'the shout lands on the crash'); assert.deepEqual(go(4, true), ['win_1']); assert.equal(Murai.pieces('win_1', true).length, 1); assert.equal(Murai.pieces('win_1').length, 2);
  const q = new Murai.Talk(() => 0), quiet = []; for (let i = 0; i < 200 / dt; i++) { q.watch(m, me, false); const l = q.tick(dt); if (l) quiet.push([l.group, Math.round(l.from)]); } assert.equal(quiet.filter((l) => l[0] === 'quiet').length, 2, 'two quiet lines a match at most'); assert.ok(quiet[0][1] >= 40);
});

test('Sang Murai: what the Commanders do', () => {
  const m = match([['badang', 0], ['lampai', 1]], { leaders: [{ name: 'Ana', bot: false }, { bot: true }] }), hero = m.heroes[0], chief = { type: 'leader', kind: 'nakhoda', id: m.leaders[0].id, team: 0, hp: 0 }, foe = m.heroes[1];
  const ear = (me) => { const t = new Murai.Talk(() => 0); t.t = 50; t.free = 40; return { t, me, go: (s) => { const said = []; for (let i = 0; i < Math.round(s / dt); i++) { t.watch(m, me, false); const l = t.tick(dt); if (l) said.push(l.id); } return said; } }; };
  const hear = (me, e) => { const q = ear(me); q.t.hear(e, m, me); const l = q.t.tick(dt); return l && l.id; };
  assert.deepEqual([hear(chief, { type: 'post', team: 0 }), hear(hero, { type: 'post', team: 0 }), hear(chief, { type: 'post', team: 1 })], ['post_own_1', null, null]);
  const s = ear(chief); s.t.hear({ type: 'start' }, m, chief); assert.deepEqual(s.go(9), ['start_1', 'chief_nakhoda'], 'a welcome, then the Commander');
  // the first tower, once, for the whole team, and never about theirs
  const build = { type: 'order', do: 'build', team: 0 }; m.posts[0].hp = m.posts[0].max = 500; assert.deepEqual([hero, chief, foe].map((h) => hear(h, build)), ['built_1', 'built_1', null]);
  m.posts[1].hp = m.posts[1].max = 500; assert.equal(hear(hero, build), null, 'the second is no news, not even to someone who has just come back');
  // a tower nearly lost: only once it is safe
  const t = m.towers.find((q) => q.team === 0 && q.tier === 'outer'), a = ear(hero), b = ear(foe); a.go(1); b.go(1); t.hp = t.max * 0.2; assert.deepEqual(a.go(4), []); t.hp -= 50; assert.deepEqual(a.go(4.5), [], 'hit again: not safe yet'); assert.deepEqual(a.go(1.5), ['saved_1']); assert.deepEqual(b.go(6), [], 'not the enemy');
  const c = ear(hero); c.go(1); t.hp -= 50; c.go(1); t.hp = 0; assert.deepEqual(c.go(8), [], 'it fell');
  // a strike counts what stands in its circles when it lands
  const strike = (n, me) => { const q = ear(me); for (let i = 0; i < n; i++) laskar(m, 1, 1000 + i * 4, 480); m.zones.push({ id: 900, kind: D.command.strike.id, team: 0, x: 1006, y: 480, r: 28, wait: 1 }); q.go(0.6); m.zones.length = 0; m.laskar.length = 0; return q.go(1)[0]; };
  assert.deepEqual([strike(4, chief), strike(3, chief), strike(5, foe)], ['strike_1', undefined, undefined]); { const q = ear(hero); for (let i = 0; i < 4; i++) laskar(m, 1, 1000, 480); m.zones.push({ id: 901, kind: D.command.strike.id, team: 0, x: 1000, y: 480, r: 28, wait: 1 }); q.go(0.6); m.zones.length = 0; m.laskar.length = 0; assert.equal(q.go(5)[0], 'strike_1', 'heroes hear it too'); }
  // a wave on our half that comes to nothing
  const wave = (n, x, hurt, me = chief) => { const q = ear(me), post = m.posts[3]; post.hp = post.max = 500; q.go(1); for (let i = 0; i < n; i++) laskar(m, 1, x + i * 5, 480); q.go(1); if (hurt) post.hp -= 40; q.go(1); m.laskar.length = 0; return q.go(5)[0]; };
  assert.equal(m.posts[3].lane, 1); assert.deepEqual([wave(4, 600), wave(3, 600), wave(4, 1000), wave(4, 600, true), wave(4, 600, false, hero)], ['held_1', undefined, undefined, undefined, undefined]);
});

// ------------------------------------------------------------------ Bangkit: rising stronger
const RISE = D.rise, Rise = LC.MobaRise, KINDS = Object.keys(RISE.games);
// a hero with a full bar and an enemy beside them, after the first minutes
function ready(kind = 'badang', { rises = 0, at = 300, foe = 'lampai' } = {}) {
  const m = match([[kind, 0, 700, 480], [foe, 1, 720, 480]]), h = m.heroes[0]; m.t = at; level(m, h, 6); h.rises = rises; h.hp = h.max = S.fill(m) || h.max; h.spirit = 1; return m;
}
const drop = (m, i = 0) => { const from = m.t; S.hurt(m, m.heroes[i], 1e6, m.heroes[1 - i], 'attack'); run(m, dt * 2); return m.events.filter((e) => e.t >= from); };
const said = (list, type) => list.find((e) => e.type === type);
// the small game of hero 0, played to the end. well: how
function answer(m, well, wait = 5.8) {
  const h = m.heroes[0], r = h.rise, marks = Rise.play(Rise.script(RISE.of[h.kind], r.seed, r.stage), well); run(m, wait);
  const input = []; input[0] = { rise: { game: r.id, marks } }; const list = []; S.step(m, input, dt); list.push(...m.events.filter((e) => e.t === m.t)); return said(list, 'rose');
}
test('Bangkit: everybody has a category, a colour and a small game', () => {
  for (const kind of D.order) { assert.ok(RISE.gifts[RISE.of[kind]], kind); assert.ok(RISE.pace[kind] > 0.5 && RISE.pace[kind] < 1.6); }
  assert.deepEqual([...new Set(Object.values(RISE.of))].sort(), KINDS.slice().sort()); assert.equal(new Set(Object.values(RISE.gifts).map((g) => g.color)).size, 5);
  for (const g of Object.values(RISE.gifts)) for (const k in g.gives) if (k !== 'def' && k !== 'range') assert.ok(g.gives[k] > 0 && g.gives[k] <= 0.05, `${g.name} ${k}`);
});
test('Bangkit: the bar fills when you hurt enemy heroes, get hit by them or help a friend, not from laskar or towers', () => {
  const m = match([['badang', 0, 700, 480], ['lampai', 1, 720, 480], ['pelita', 0, 690, 480]]), [h, e, p] = m.heroes; m.t = 200;
  S.hurt(m, e, 80, h, 'attack'); assert.ok(h.spirit > 0); assert.ok(e.spirit > 0, 'getting hit counts too');
  const was = p.spirit; S.mend(m, h, 1, p); h.hp -= 100; S.hurt(m, h, 60, e, 'attack'); S.mend(m, h, 50, p); assert.ok(p.spirit > was, 'healing a friend in a fight');
  const q = match([['badang', 0, 700, 480]]), a = q.heroes[0], l = laskar(q, 1, 720, 480); q.t = 200; S.hurt(q, l, 50, a, 'attack'); S.hurt(q, a, 50, l, 'attack'); S.hurt(q, a, 50, q.towers.find((t) => t.team === 1), 'tower'); assert.equal(a.spirit, 0);
});
test('Bangkit: hits on the same one count less and less, so two friends cannot fill it for each other', () => {
  const m = match([['badang', 0, 700, 480], ['lampai', 1, 720, 480], ['kesuma', 1, 730, 480], ['kancil', 1, 740, 480]]), [h, a, b, c] = m.heroes; m.t = 200;
  const beat = (e, n) => { for (let i = 0; i < n; i++) { e.hp = e.max = 1000; h.hp = h.max; S.hurt(m, e, 200, h, 'attack'); } return h.spirit; };
  const one = beat(a, 10); assert.ok(one > 0.33 && one < 0.75, `ten hard hits on one: ${one}`); const two = beat(a, 1) - one; assert.ok(beat(b, 1) - one - two > two * 2.5, 'somebody new counts in full'); beat(b, 10); beat(c, 10); assert.equal(h.spirit, 1);
});
test('Bangkit: knocked out with a full bar opens the game, never early, never with half a bar, never after the fourth', () => {
  const m = ready(), e = said(drop(m), 'trial'), h = m.heroes[0]; assert.ok(e); assert.deepEqual([e.who, e.stage, e.home], [h.id, 0, false]); assert.ok(h.back - m.t >= RISE.ready + RISE.last, 'there is time to play');
  assert.equal(said(drop(ready('badang', { at: RISE.from - 5 })), 'trial'), undefined, 'too early'); const half = ready(); half.heroes[0].spirit = 0.9; half.heroes[0].spiritBy = { 2: 9 }; assert.equal(said(drop(half), 'trial'), undefined, 'half a bar');
  assert.equal(said(drop(ready('badang', { rises: RISE.most })), 'trial'), undefined, 'four is the most'); assert.equal(said(drop(ready('badang', { rises: 3 })), 'trial').stage, 3);
});
test('Bangkit: the wait is not a moment longer for it', () => {
  const a = ready(), b = ready(); b.heroes[0].spirit = 0; drop(a); drop(b); assert.ok(a.heroes[0].rise); assert.equal(b.heroes[0].rise, null); near(a.heroes[0].back, b.heroes[0].back, 1e-9);
  const back = a.heroes[0].back; run(a, back - a.t + dt * 2); assert.ok(a.heroes[0].hp > 0); assert.equal(a.heroes[0].spirit, 1, 'nobody answered: the bar stays full');
});
test('Bangkit: there is time to read the page before it, also when the hero is back meanwhile, but not for ever', () => {
  const m = ready(), h = m.heroes[0]; drop(m); const e = answer(m, true, RISE.read + RISE.ready + RISE.last); assert.ok(h.hp > 0, 'back in the pool meanwhile'); assert.equal(e.won, true); assert.equal(h.rises, 1);
  const late = ready(), q = late.heroes[0]; drop(late); run(late, RISE.read + RISE.ready + RISE.last + RISE.grace + 0.5); assert.equal(q.rise, null, 'over'); assert.equal(q.spirit, 1); assert.equal(q.rises, 0);
});
test('Bangkit: what the page promises is what a win gives', () => {
  for (const kind of D.order.filter((k) => D.heroes[k].hp)) { const m = ready(kind), h = m.heroes[0], G = Rise.gift(h); drop(m); const was = Rise.worth(m, h, 0), then = Rise.worth(m, h, 1), rises = h.rises; assert.equal(rises, 0, 'asking changes nothing'); assert.ok(then > was, kind);
    answer(m, true); assert.equal(h.rises, 1); assert.ok(Math.abs(Rise.worth(m, h, 1) - then) <= 1, kind + ': ' + then); if (G.gives.hp) assert.equal(h.max, then); }
  assert.equal(Rise.sum('defence', 3), '+24 defence'); assert.equal(Rise.sum('range', 2), '+8 range, +4% hit speed'); assert.equal(Rise.sum('range', 1, true), '+4 range'); assert.equal(Rise.sum('speed', 1, true), '+4% speed');
});
test('Bangkit: home with little health opens it too, once for each visit', () => {
  const m = ready(), h = m.heroes[0], [x, y] = M.spots.fountain, home = (part) => { h.x = x; h.y = y; h.hp = h.max * part; return said(seen(m, dt * 2), 'trial'); };
  assert.equal(home(0.5), undefined, 'half your health is not almost knocked out'); const e = home(0.2); assert.ok(e); assert.equal(e.home, true);
  const input = []; input[0] = { rise: { game: h.rise.id, marks: [] } }; S.step(m, input, dt); assert.equal(h.rise, null); assert.equal(h.spirit, 1); assert.equal(home(0.2), undefined, 'not again and again'); h.x = 700; h.y = 480; run(m, 0.2); assert.ok(home(0.2), 'the next time you come home');
});
test('Bangkit: a win makes you stronger until the end, a miss empties the bar and nothing more', () => {
  const m = ready(), h = m.heroes[0], was = S.defence(m, h); drop(m); let e = answer(m, true); assert.equal(e.won, true); assert.equal(h.rises, 1); assert.equal(h.spirit, 0); assert.equal(h.rise, null); run(m, 40); assert.ok(h.hp > 0); assert.equal(h.rises, 1); near(S.defence(m, h) - was, RISE.gifts.defence.gives.def, 1e-6);
  h.spirit = 1; h.x = 700; h.y = 480; drop(m); e = answer(m, false); assert.equal(e.won, false); assert.equal(h.rises, 1, 'a miss does not use up a win'); assert.equal(h.spirit, 0);
});
test('Bangkit: what each category gives', () => {
  const of = (kind, rises, f) => { const m = ready(kind); m.heroes[0].rises = rises; S.gain(m, m.heroes[0], 9999, 0); return f(m, m.heroes[0]); }, part = (kind, f) => of(kind, 3, f) / of(kind, 0, f);
  near(part('semaun', (m, h) => h.max), 1.15, 0.002); near(part('pelita', (m, h) => h.max), 1.15, 0.002); near(part('kesuma', (m, h) => h.max), 1.15, 0.002); near(part('lampai', (m, h) => S.power(h)), 1.15, 1e-6); near(part('bualang', (m, h) => S.power(h)), 1.15, 1e-6);
  near(part('kancil', (m, h) => S.speed(m, h)), 1.12, 1e-6); near(part('kancil', (m, h) => S.rate(h)), 1.12, 1e-6); near(of('belalang', 3, (m, h) => S.range(h)) - of('belalang', 0, (m, h) => S.range(h)), 12, 1e-6); near(of('badang', 3, (m, h) => S.defence(m, h)) - of('badang', 0, (m, h) => S.defence(m, h)), 24, 1e-6);
});
test('Bangkit: the fourth win is the Rainbow aura: some of every attribute, on top of the three before it, and no more after that', () => {
  assert.equal(RISE.most, 4); const all = (m, h) => ({ hp: h.max, def: S.defence(m, h), power: S.power(h), speed: S.speed(m, h), rate: S.rate(h), range: S.range(h) }), at = (kind, rises) => { const m = ready(kind); m.heroes[0].rises = rises; S.gain(m, m.heroes[0], 9999, 0); m.heroes[0].cat = 0; return all(m, m.heroes[0]); };
  for (const kind of ['semaun', 'badang', 'lampai', 'kancil', 'belalang', 'sekawan']) { const three = at(kind, 3), four = at(kind, 4), zero = at(kind, 0); for (const k of Object.keys(four)) assert.ok(four[k] > three[k] + 1e-9, `${kind}: ${k} ${three[k]} and ${four[k]}`); near((four.hp - three.hp) / zero.hp, RISE.rainbow.gives.hp, 0.006, kind); near(four.def - three.def, RISE.rainbow.gives.def, 1e-6); near(four.range - three.range, RISE.rainbow.gives.range, 1e-6); }
  assert.deepEqual(plain(Object.keys(RISE.rainbow.gives)).sort(), ['def', 'hp', 'power', 'range', 'rate', 'speed']); assert.equal(RISE.rainbow.colors.length, 7); assert.equal(RISE.rainbow.list.length, 6); assert.ok(Rise.rainbow(4) && !Rise.rainbow(3)); assert.equal(Rise.shade('power', 4), RISE.rainbow); assert.equal(Rise.shade('power', 3), RISE.gifts.power); assert.equal(Rise.sum('defence', 4), RISE.rainbow.text);
  const said = { hp: 'Health +4%', def: 'Defence +6', power: 'Power +4%', speed: 'Speed +3%', rate: 'Hit speed +3%', range: 'Range +3' }; for (const [k, t] of Object.entries(said)) { assert.ok(RISE.rainbow.list.includes(t)); const v = RISE.rainbow.gives[k]; assert.ok(t.endsWith('+' + (v < 1 ? Math.round(v * 100) + '%' : v)), t); }
  const m = ready('badang', { rises: 3 }), h = m.heroes[0]; drop(m); const e = answer(m, true); assert.equal(e.won, true); assert.equal(h.rises, 4); h.spirit = 0; for (let i = 0; i < 20; i++) S.hurt(m, m.heroes[1], m.heroes[1].max * 0.3, h, 'attack'); assert.equal(h.spirit, 0, 'the bar rests');
});
test('Bangkit: towers do not feel it, and Belalang does not outrange them', () => {
  for (const kind of ['lampai', 'kancil', 'belalang']) {
    const hit = (rises) => { const m = ready(kind), h = m.heroes[0], t = m.towers.find((q) => q.team === 1 && q.tier === 'outer' && q.lane === 1); h.rises = rises; const hp = t.hp; h.x = t.x - 24; h.y = t.y; run(m, 20, [{ attack: true, target: t.id }], () => { h.hp = h.max; h.x = t.x - 24; h.y = t.y; }); return hp - t.hp; };
    const a = hit(0), b = hit(RISE.most); assert.ok(a > 0, `${kind} hits a tower`); assert.ok(b / a > 0.93 && b / a < 1.07, `${kind}: ${b / a} of the damage on a tower`);
  }
  const m = ready('belalang', { rises: RISE.most }), h = m.heroes[0]; for (const t of m.towers) assert.ok(S.range(h, t) < LC.MobaCommand.range(t)); assert.ok(S.range(h, m.heroes[1]) > S.range(h, m.towers[0]));
});
test('Bangkit: small games are new every time, harder after each win, and always fit into five seconds', () => {
  for (const kind of KINDS) {
    const print = new Set();
    for (let stage = 0; stage < 3; stage++) for (let seed = 1; seed < 400; seed++) {
      const s = Rise.script(kind, seed, stage), good = Rise.play(s, true), all = Rise.judge(s, good, 99); assert.ok(all.won, `${kind} ${stage} ${seed} can be won`); assert.ok(good[good.length - 1][0] <= RISE.last, `${kind} is over in time`); assert.ok(!Rise.judge(s, Rise.play(s, false), 99).won); assert.ok(!Rise.judge(s, [], 99).won);
      assert.deepEqual(plain(Rise.script(kind, seed, stage)), plain(s), 'the host and a guest have the same one'); print.add(JSON.stringify(s.items)); assert.ok(good.every((q, i) => !i || q[0] >= good[i - 1][0]));
    }
    assert.ok(print.size > (kind === 'defence' ? 300 : 700), `${kind}: ${print.size} different ones`);
  }
  const G = RISE.games; for (const [k, what] of [['health', 'near'], ['defence', 'fly'], ['power', 'near'], ['speed', 'time'], ['range', 'near']]) { const v = G[k][what]; assert.ok(v[0] > v[1] && v[1] > v[2], `${k} gets harder`); }
});
test('Bangkit: tapping like mad does not win', () => {   // left or right by luck is right five times out of six in 11 of 100
  for (const kind of KINDS) for (const gap of [0.06, 0.1, 0.17]) { let won = 0; for (let seed = 1; seed <= 300; seed++) { const s = Rise.script(kind, seed, 0), marks = []; for (let i = 0; i < 40 && 0.05 + i * gap <= RISE.last; i++) marks.push([0.05 + i * gap, kind === 'speed' ? i % 3 : kind === 'power' ? 1 - i % 2 : i % 2]); if (Rise.judge(s, marks, 99).won) won++; } assert.ok(won < (kind === 'defence' ? 45 : 32), `${kind}, a tap every ${gap} s wins ${won} of 300`); }
});
test('Bangkit: the host checks every press, and nobody can be faster than time', () => {
  const m = ready(), h = m.heroes[0]; drop(m); assert.equal(answer(m, true, 0.5).won, false, 'a whole game after half a second'); assert.equal(h.rises, 0);
  const q = ready(); drop(q); const other = []; other[0] = { rise: { game: q.heroes[0].rise.id + 1, marks: [[1, 0]] } }; S.step(q, other, dt); assert.ok(q.heroes[0].rise, 'an answer to another game counts for nothing');
  const bad = [null, 7, {}, { game: 1 }, { game: 1, marks: 'x' }, { game: 1, marks: [[NaN, 0]] }, { game: 1, marks: [[1, 9]] }, { game: 1, marks: [[2, 0], [1, 0]] }, { game: 1, marks: [[99, 0]] }, { game: 1.5, marks: [] }]; for (const a of bad) assert.equal(Rise.clean(a), null, JSON.stringify(a));
  assert.equal(Rise.clean({ game: 1, marks: Array.from({ length: 500 }, (_, i) => [i / 1000, 0]) }).marks.length, 40); for (const a of bad) { const input = []; input[0] = { rise: a }; S.step(q, input, dt); } assert.ok(q.heroes[0].rise);
  const n = match([['badang', 0], ['lampai', 1]]), sly = []; sly[0] = { rise: { game: 1, marks: [[1, 0]] } }; S.step(n, sly, dt); assert.equal(n.heroes[0].rises, 0, 'no game, no win');
});
test('Bangkit: bots play it too', () => {
  let trials = 0, won = 0; const most = []; for (const seed of [31, 32, 33, 34]) {   // four: a match that goes to 13:00 has more wins than most
     const m = bots(seed, 800); most.push(Math.max(...m.heroes.map((h) => h.rises))); m.heroes.forEach((h) => { won += h.rises; assert.ok(h.rises <= RISE.most && h.spirit >= 0 && h.spirit <= 1); }); trials++; } assert.ok(won / trials > 5 && won / trials < 22, `${won / trials} wins a match`);
});

// ------------------------------------------------------------------ tapping to attack
// one hero against somebody who cannot fall, for so many seconds. rate: taps a second, 0 = holds. items: with 3 levels each
function taps(kind, rate, { seconds = 12, items = [], team = 0, who = 0 } = {}) {
  const m = match([[kind, team, 700, 480], ['badang', 1 - team, 720, 480]]), [h, e] = m.heroes; level(m, h, 6); h.who = who; h.items = items.slice(); h.tiers = items.map(() => 3); h.gear = S.gear(h.items, h.tiers);
  const hits = [], news = []; let finger = 0, sum = 0;
  while (m.t < seconds) {
    e.x = h.x + Math.min(20, S.range(h) - 3); e.y = h.y; e.hp = e.max = 1e6; e.effects = []; h.hp = h.max;
    let n = 0; if (rate && (finger += rate * dt) > 0.999) { finger--; n = 1; }
    S.step(m, [{ attack: !rate, taps: n }], dt);
    for (const q of m.events) if (q.t === m.t) { if (q.type === 'hit' && q.from === h.id && q.what === 'attack') { hits.push(q); sum += q.amount; } else if (q.type === 'finisher') news.push(q); }
  }
  return { m, h, hits, news, sum };
}
const beside = (kind = 'badang') => { const m = match([[kind, 0, 800, 480], ['lampai', 1, 822, 480]]); m.heroes[1].hp = m.heroes[1].max = 1e6; return m; };
test('one tap is one blow, whether you walk or stand, and a tap a little early is remembered', () => {
  for (const walk of [0, 0.4]) {
    const m = beside(), hit = (s, input) => seen(m, s, [input]).filter((e) => e.type === 'hit' && e.what === 'attack').length;
    once(m, 0, { taps: 1, x: -walk }); assert.ok(m.heroes[0].wind > 0, 'it answers at once'); assert.equal(hit(0.3, { x: -walk }), 1, 'and lands, on the move too'); assert.equal(hit(2, {}), 0, 'one tap, no more');
    once(m, 0, { taps: 1 }); hit(0.4, {}); const wait = 0.4; hit(m.heroes[0].atkCd - wait, {}); once(m, 0, { taps: 1 }); assert.equal(m.heroes[0].wind, 0, 'not ready yet'); assert.equal(hit(wait + 0.4, {}), 1, 'remembered'); assert.equal(hit(2, {}), 0);
    once(m, 0, { taps: 1 }); hit(0.3, {}); m.heroes[0].atkCd = 3; once(m, 0, { taps: 1 }); assert.equal(hit(3.5, {}), 0, 'but not for ever');
  }
  const far = match([['badang', 0, 800, 480], ['lampai', 1, 1100, 480]]); once(far, 0, { taps: 1 }); run(far, 2); assert.equal(far.heroes[0].count, 0, 'nobody there, nothing happens');
});
test('holding is what it was: single hits, the same speed, and no finishing blow', () => {
  for (const kind of D.order) {
    const q = taps(kind, 0), H = D.heroes[kind]; assert.equal(q.news.length, 0); assert.ok(q.hits.every((e) => !e.hits && !e.big), kind); assert.equal(q.h.heat + q.h.charge + S.tempo(q.h), 0);
    if (kind !== 'semaun') near(q.hits.length, 12 * H.rate, 1.6, `${kind} hits so many times`);
  }
});
test('the faster the taps, the more it does: 15 to 26% at five a second for every hero, and no more above that', () => {
  for (const [kind, who] of [...D.order.map((k) => [k, 0]), ['sekawan', 1], ['sekawan', 2]]) {
    const s = { seconds: 40, who }, hold = taps(kind, 0, s).sum, more = (r) => taps(kind, r, s).sum / hold - 1, [slow, some, full, wild] = [1, 3, 5, 15].map(more);
    assert.ok(slow < 0.03, `${kind}: slow taps ${slow}`); assert.ok(some > 0.06 && some < full, `${kind}: 3 a second ${some}`); assert.ok(full > 0.15 && full < 0.26, `${kind}: 5 a second ${full}`); assert.ok(wild < full + 0.07, `${kind}: 15 a second ${wild} against ${full}`);
  }
  // it is worth as much to somebody who bought attack speed
  const fast = D.itemOrder.filter((id) => S.gear([id], [3]).rate > 0); assert.ok(fast.length);
  for (const kind of ['kesuma', 'belalang']) { const s = { seconds: 40, items: fast }, more = taps(kind, 5, s).sum / taps(kind, 0, s).sum - 1; assert.ok(more > 0.15 && more < 0.27, `${kind} with ${fast}: ${more}`); }
  // a machine that sends three with every step gets no more than a quick finger
  const m = beside('kesuma'); run(m, 3, [{ taps: 3 }]); assert.ok(m.heroes[0].heat <= D.tap.most); assert.equal(S.tempo(m.heroes[0]), 1);
});
test('quick taps turn a blow into two and then three quick hits, which share its damage', () => {
  const q = taps('kesuma', 5, { seconds: 4 }), kinds = q.hits.filter((e) => !e.big).map((e) => e.hits || 1);
  assert.ok(kinds.includes(2) && kinds.includes(3), kinds.join()); assert.deepEqual(kinds, kinds.slice().sort(), 'it climbs');
  const three = q.hits.filter((e) => e.hits === 3), one = taps('kesuma', 0).hits[1].amount; for (const e of three) assert.ok(e.amount < one && e.amount > one * 0.6, `${e.amount} of ${one}`);
  assert.equal(q.h.count, q.hits.length, 'three quick hits are one blow for "every third"');
  const shots = match([['belalang', 0, 700, 480], ['badang', 1, 760, 480]]), list = []; shots.heroes[1].hp = shots.heroes[1].max = 1e6; let f = 0;
  run(shots, 3, [null], () => { f += 5 * dt; if (f > 0.999) { f--; S.step(shots, [{ taps: 1 }], dt); } shots.shots.forEach((s) => { if (!list.includes(s)) list.push(s); }); });
  assert.ok(list.some((s) => s.hits === 3), 'three darts');
});
test('the finishing blow: after 4 to 5 s of quick tapping, twice as hard, then from the beginning', () => {
  for (const kind of D.order) {
    const q = taps(kind, 5, { seconds: 20 }), big = q.hits.filter((e) => e.big); assert.ok(big.length >= 3 && q.news.length - big.length <= 1, `${kind}: ${big.length} of ${q.news.length}`);
    near(q.news[0].t, 4.3, 1.2, `${kind}: the first`); near(q.news[2].t - q.news[1].t, 4, 1.2, `${kind}: the next`); assert.equal(q.news[0].who, q.h.id);
    const calm = q.hits.filter((e) => e.hits === 3).map((e) => e.amount).sort((a, b) => a - b), mid = calm[calm.length >> 1]; assert.ok(big[0].amount / mid > 1.6 && big[0].amount / mid < 2.6, `${kind}: ${big[0].amount} against ${mid}`);
  }
  assert.ok(!taps('kesuma', 1.5, { seconds: 30 }).news.length || taps('kesuma', 1.5, { seconds: 30 }).news.length < taps('kesuma', 5, { seconds: 30 }).news.length, 'slow fingers earn fewer');
});
test('whoever stops loses the charge in a second or two, a knockout takes all of it, and a skill keeps you warm', () => {
  const m = beside('kesuma'), h = m.heroes[0]; let f = 0; const tap = (s) => { for (let i = 0; i < s * 30; i++) { f += 5 * dt; const n = f > 0.999 ? 1 : 0; f -= n; S.step(m, [{ taps: n }], dt); m.heroes[0].hp = m.heroes[0].max; } };
  tap(3); assert.ok(h.charge > 1.5 && S.tempo(h) > 0.8, `${h.charge}, ${S.tempo(h)}`); run(m, 1.6); assert.equal(h.charge, 0); assert.equal(S.tempo(h), 0);
  tap(3); const heat = h.heat; once(m, 0, { cast: { slot: 0, ax: 1, ay: 0 } }); assert.ok(h.heat > heat, 'a skill in between');
  tap(2); S.hurt(m, h, 1e6, m.heroes[1], 'attack'); assert.equal(h.hp, 0); assert.equal(h.heat + h.charge + h.tapT, 0); assert.equal(h.big, false);
});
test('a blow between two moves of a skill keeps its full weight, but only one for each move', () => {
  const m = beside('semaun'), h = m.heroes[0], hit = () => { const e = seen(m, 0.4, []).filter((q) => q.type === 'hit' && q.what === 'attack' && q.from === h.id); assert.equal(e.length, 1); return e[0].amount; };
  once(m, 0, { taps: 1 }); hit(); run(m, 2); once(m, 0, { taps: 1 }); const full = hit(); run(m, 2);   // (Nek Lampai has no stone skin, but Semaun hits faster and faster)
  h.heat = 1.2; h.atkCd = 0; once(m, 0, { taps: 1 }); const light = hit(); assert.ok(light < full * 0.9, `${light} against ${full}`); run(m, 3);
  once(m, 0, { cast: { slot: 0, ax: 1, ay: 0 } }); assert.equal(h.woven, true); h.heat = 1.2; run(m, 0.2); once(m, 0, { taps: 1 }); near(hit(), full, 1.5, 'between the moves'); assert.equal(h.woven, false);
});
test('bots tap as well: an easy one does not, a hard one is quicker', () => {
  const count = (lv) => { const m = S.create({ seed: 4, heroes: five() }), inputs = []; let n = 0; for (let i = 0; i < 100 * 30; i++) { MobaBots.fill(m, inputs, lv); inputs.forEach((q) => { assert.ok(q.taps === 0 || q.taps === 1 && q.attack); n += q.taps; }); S.step(m, inputs, dt); } return n; };
  const [easy, normal, hard] = ['easy', 'normal', 'hard'].map(count); assert.equal(easy, 0); assert.ok(normal > 100 && hard > normal, `${normal}, ${hard}`);
});

test('two laskar with as much health: the nearer one, from both sides', () => {
  for (const team of [0, 1]) { const m = match([['kesuma', team, 800, 480], ['badang', 1 - team, 100, 700]]), dir = team ? -1 : 1, far = laskar(m, 1 - team, 800 + dir * 20, 480), close = laskar(m, 1 - team, 800 + dir * 12, 480), behind = laskar(m, 1 - team, 800 - dir * 17, 480); assert.ok(far.hp === close.hp && close.hp === behind.hp); assert.equal(S.pickTarget(m, m.heroes[0], 0), close); }
});
test('neither side has an advantage: a fight at an open Tiang Seri and its mirror image go the same way', () => {
  // each has rules of its own, because they keep the table of who is near in between
  const world = () => { const w = {}; for (const file of ['moba-data.js', 'moba-own.js', 'moba-map.js', 'moba-command.js', 'moba-crowd.js', 'moba-night.js', 'moba-rise.js', 'moba-sim.js', 'moba-bots.js']) runInNewContext(readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8'), { window: { LC: w } }); return w; };
  const worlds = [world(), world()]; let blows = 0;
  for (const seed of [1, 2, 3, 4]) {
    const both = worlds.map(({ Moba: R, MobaBots: B, MobaData: N }, side) => {
      const m = R.create({ seed, heroes: B.lineup(N.order[seed], 'mid', seed).map((h) => ({ ...h, bot: true, team: h.team ? 1 - side : side })) }); m.t = 540; m.nextWave = 1e9;
      m.heroes.forEach((h, i) => { while (h.level < 9) R.gain(m, h, N.xp[h.level] - h.xp, 0); const k = i % 5, x = h.team === side ? 1119.7 - k * 14 : 1399.7 - k * 9; h.x = side ? 1600 - x : x; h.y = 468.3 + k * 6; h.hp = h.max; });
      m.towers.forEach((t) => { if (t.tier === 'outer' || t.team !== side && t.tier === 'inner') t.hp = 0; }); return { m, R, B, inputs: [] };
    }), [a, b] = both;
    for (let i = 0; i < 25 * 30 && a.m.phase === 'play'; i++) {
      for (const w of both) { w.B.fill(w.m, w.inputs, 'normal'); w.R.step(w.m, w.inputs, dt); }
      a.m.heroes.forEach((h, k) => { const o = b.m.heroes[k]; near(h.x, 1600 - o.x, 0.01, `${h.kind} at ${a.m.t.toFixed(2)}`); near(h.y, o.y, 0.01); near(h.hp, o.hp, 0.01, `${h.kind}'s health at ${a.m.t.toFixed(2)}`); });
      blows += a.m.events.filter((e) => e.t === a.m.t && e.type === 'hit').length;
    }
  }
  assert.ok(blows > 100, `${blows} hits`);
});

// ------------------------------------------------------------------ rubbish from outside
test('bad input changes nothing and throws nothing', () => {
  const rubbish = [null, undefined, 5, 'go', [], {}, { x: NaN, y: Infinity }, { x: '1', y: {} }, { x: NaN, cast: { slot: NaN, ax: NaN } }, { cast: { slot: 9 } }, { cast: { slot: '0' } }, { cast: 'x' },
    { cast: { slot: -1 } }, { attack: 'yes' }, { taps: 'many' }, { taps: -3 }, { taps: 0.5 }, { taps: NaN }, { target: 1e99 }, { target: -4 }, { target: 'a' }, { recall: 1 }, { buy: 'crown' }, { buy: 'toString' }, { buy: 7 }, { buy: 'loket' }, { sell: 'keris' }, { sell: {} }, { spell: 1 }, { ping: 'help' }, { ping: { kind: 'attack' } }, { ping: { kind: 'insult', x: 5, y: 5 } }, { ping: { kind: 'help', x: NaN, y: 1 } }];
  const clean = run(match([['badang', 0, 800, 480], ['lampai', 1, 860, 480]]), 1), want = JSON.stringify(clean);
  for (const r of rubbish) assert.ok(JSON.stringify(run(match([['badang', 0, 800, 480], ['lampai', 1, 860, 480]]), 1, [r, r])) === want, `changed by ${JSON.stringify(r)}`);
  const m = match([['badang', 0, 800, 480], ['lampai', 1]]); run(m, 1, [{ x: 1e9, y: 0 }]); near(m.heroes[0].x - 800, 76, 3, 'nobody runs faster');
  const n = match([['belalang', 0, 800, 480]]); once(n, 0, { cast: { slot: 0, ax: NaN, ay: 1e9 } }); assert.ok(n.shots.every((s) => Number.isFinite(s.tx + s.ty)));
  assert.ok(S.create().heroes.length === 0); assert.equal(S.create({ heroes: [{ kind: 'dragon', team: 7, job: 'king', name: 12 }] }).heroes[0].kind, 'badang');
});

// ------------------------------------------------------------------ laskar, dusk and the endings
test('Laskar Perkasa leads every second wave, in place of one spear', () => {
  const m = match([], { quiet: false }); m.towers.forEach((t) => { t.cd = 1e9; }); const told = [], waves = [];
  run(m, D.times.wave + 30 * 3 + 1, [], () => { m.events.forEach((e) => { if (e.type === 'wave' && e.t === m.t) told.push(!!e.tank); }); if (m.waves > waves.length) waves.push(m.laskar.filter((l) => l.act === 'walk' && l.actT < 0.05 || l.actT === 0).map((l) => l.kind)); });
  assert.deepEqual(told, [false, true]); assert.ok(waves.length >= 3);
  assert.equal(D.tankWave.length, D.wave.length); assert.equal(D.tankWave.filter((k) => k === 'tank').length, 1); assert.equal(D.tankWave[0], 'tank');
  const n = match([], { quiet: false }); n.towers.forEach((t) => { t.cd = 1e9; }); const count = []; let was = 0, ids = new Set();
  run(n, D.times.wave + 95, [], () => { if (n.waves !== was) { was = n.waves; count.push(n.laskar.filter((l) => !ids.has(l.id) && l.kind === 'tank').length); n.laskar.forEach((l) => ids.add(l.id)); } });
  assert.deepEqual(count.slice(0, 4), [0, 6, 0, 6]);
});
test('laskar: every wave has an archer, who reaches further than a blowpipe but not as far as a tower', () => {
  const L = D.laskar, m = match([['badang', 0, 60, 60]], { quiet: false }); run(m, D.times.wave + 0.2);
  for (const team of [0, 1]) for (const lane of [0, 1, 2]) assert.equal(m.laskar.filter((l) => l.kind === 'panah' && l.team === team && l.lane === lane).length, 1);
  for (const list of [D.wave, D.tankWave]) { assert.equal(list.length, 4); assert.equal(list.filter((k) => k === 'panah').length, 1); }
  assert.ok(L.panah.range > L.pipe.range && L.panah.range + D.towers.outer.r < D.towers.outer.range && L.panah.hp < L.pipe.hp);
});
test('the archer draws the bow first, and the arrow does its harm when it gets there', () => {
  const m = match([['badang', 0, 60, 60]]), a = laskar(m, 0, 700, 480, { kind: 'panah', hp: 185, max: 185, power: D.laskar.panah.power, cd: 0 }), b = laskar(m, 1, 790, 480, { hp: 5000, max: 5000 }); let flew = 0;
  const w = D.laskar.panah.wind; run(m, w - 0.1); assert.equal(a.act, 'attack'); assert.equal(m.shots.length, 0, 'still drawing'); run(m, 1.1, [], () => { if (m.shots.some((s) => s.by === a.id && s.kind === 'laskar')) flew++; });
  assert.ok(flew > 2, 'an arrow in the air'); near(5000 - b.hp, D.laskar.panah.power, 0.01); assert.ok(Math.abs(a.x - 700) < 12, 'it stays back');
});
test('laskar do half the harm to a tower while none of their own heroes is near it', () => {
  const lost = (kind, hero, more = {}) => {
    const m = match([['badang', 0, ...(hero || [60, 60])], ['badang', 1, 1500, 60]]), t = m.towers.find((o) => o.team === 1 && o.tier === 'outer' && o.lane === 1), S0 = D.laskar[kind], was = t.hp, h = m.heroes[0]; if (more.down) { h.hp = 0; h.back = 99; }
    laskar(m, 0, t.x - S0.range + 2, t.y, { kind, hp: 1e5, max: 1e5, power: S0.power, cd: 0 }); let alone = false; run(m, 1.25, [], () => { alone = alone || S.unled(m, t); }); return [was - t.hp, alone];
  };
  const t = match([['badang', 0]]).towers.find((o) => o.team === 1 && o.tier === 'outer' && o.lane === 1), by = [t.x - D.by + 20, t.y], far = [t.x - D.by - 30, t.y];
  for (const kind of ['spear', 'pipe', 'panah', 'tank']) {
    const [full, one] = lost(kind, by), [half, two] = lost(kind, far); assert.ok(full > 0, kind); near(half, full * D.unled, 0.01, kind); assert.equal(one, false); assert.equal(two, true, `the shield shows for ${kind}`);
  }
  near(lost('spear', by, { down: true })[0], lost('spear', far)[0], 0.01, 'a hero who is knocked out leads nobody'); near(lost('giant', far)[0], lost('giant', by)[0], 0.01, 'the giant needs nobody');
});
test('Laskar Perkasa: towers do half to him, heroes do not, and everyone near earns double', () => {
  const m = match([['badang', 0, 100, 100], ['badang', 1, 700, 480]]), C = D.laskar.tank, a = m.heroes[0], tower = m.towers.find((t) => t.team === 0), get = () => laskar(m, 1, 720, 480, { kind: 'tank', hp: C.hp, max: C.hp });
  const l = get(), byTower = S.hurt(m, l, 100, tower, 'tower'), byHero = S.hurt(m, l, 100, a, 'attack'); near(byTower, byHero * C.brace, 0.01, 'from a tower');
  const pay = (kind) => { const h = m.heroes[0]; Object.assign(h, { x: 700, y: 480 }); m.heroes[1].x = 1500; const o = laskar(m, 1, 720, 480, { kind, hp: 10, max: 10 }), was = h.manik; S.hurt(m, o, 1e5, h, 'attack'); return h.manik - was - D.laskarPay.last; };
  near(pay('tank'), pay('spear') * C.worth, 0.01, 'pay'); near(pay('spear'), D.laskarPay.manik, 0.01, 'a spear');
});
test('laskar: waves of twelve a side, held back at 72', () => {
  const m = match([], { quiet: false }); m.towers.forEach((t) => { t.cd = 1e9; });
  let most = 0; run(m, 15.1); assert.equal(m.laskar.length, 24);
  m.laskar.forEach((l) => { l.hp = l.max = 1e9; }); run(m, 200, [], () => { m.laskar.forEach((l) => { l.hp = l.max = 1e9; }); most = Math.max(most, m.laskar.length); }); assert.equal(most, 72);
});
test('laskar meet in the middle lane after about 16 s and turn on a hero who hits their hero', () => {
  const m = match([], { quiet: false }); let t = 0; run(m, 45, [], () => { if (!t && m.laskar.some((l) => l.lane === 1 && l.act === 'attack')) t = m.t - 15; }); near(t, 15, 3);
  const n = match([['belalang', 0, 800, 480], ['badang', 1, 830, 480]]), l = laskar(n, 1, 860, 500); S.hurt(n, n.heroes[1], 5, n.heroes[0], 'attack');
  run(n, 0.2); assert.equal(l.target, 1);
});
test('the later the match, the longer the wait after a knockout', () => {
  const wait = (t) => { const m = match([['badang', 0, 300, 480]]), h = m.heroes[0]; m.t = t; S.hurt(m, h, 1e5, null, 'tower'); return h.back - m.t; };
  near(wait(100), 4 + 1.6, 0.01); near(wait(360), 4 + 1.6, 0.01); near(wait(600), 4 + 1.6 + 16, 0.01);
});
test('the team with less experience catches up', () => {
  const m = match([['badang', 0, 60, 480], ['badang', 1, 1540, 480]]), [a, b] = m.heroes; m.nextWave = 1e9; b.xp = 300; b.level = 3; run(m, 0.6); near(m.short[0], D.catch.max, 1e-9); assert.equal(m.short[1], 0);
  const xp = a.xp, manik = a.manik; S.gain(m, a, 10, 10); near(a.xp - xp, 10 * (1 + D.catch.max), 1e-6); near(a.manik - manik, 10 * (1 + D.catch.max), 1e-6); S.gain(m, b, 10, 0); near(b.xp, 310, 1e-6);
  a.xp = 300; a.level = 3; run(m, 0.6); near(m.short[0], 0, 0.05, 'level again');
});
// ------------------------------------------------------------------ day and night
const NIGHT = D.night, spirits = (m, team) => m.camps.filter((b) => b.home === team);
function night(kinds, more) {   // a match at the first nightfall, with the spirits of both sides about
  const m = match(kinds, more); m.t = NIGHT.first - 0.01; m.camps.forEach((b) => { if (b.home !== undefined) b.back = NIGHT.first; }); run(m, 1.2); return m;
}
test('night: the clock', () => {
  const at = (t) => { const q = Night.at(t); return [q.on, Math.round(q.left), Math.round(q.since)]; };
  assert.deepEqual(at(0), [false, 120, 0]); assert.deepEqual(at(119), [false, 1, 119]); assert.deepEqual(at(120), [true, 60, 0]); assert.deepEqual(at(179), [true, 1, 59]); assert.deepEqual(at(180), [false, 90, 0]); assert.deepEqual(at(270), [true, 60, 0]);
  assert.ok(Night.at(D.times.dusk).on && !Night.at(D.times.dusk - 0.1).on, 'the third night falls with the last dusk');
  const m = match([]), told = []; run(m, 779, [], () => m.events.forEach((e) => { if (e.type === 'sky' && e.t === m.t) told.push([e.is, Math.round(m.t)]); }));
  assert.deepEqual(told.map((q) => q.join(' ')), ['soon 110', 'night 120', 'day 180', 'soon 260', 'night 270', 'day 330', 'soon 410', 'night 420', 'day 480', 'soon 560', 'night 570', 'day 630', 'soon 710', 'night 720']);
});
test('night: both sides have as many spirits, as strong, on mirrored rounds', () => {
  const a = plain(D.camps.mayang), b = plain(D.camps.hutan); delete a.name; delete b.name; assert.deepEqual(a, b);
  const m = night([]), [sea, land] = [spirits(m, 0), spirits(m, 1)]; assert.equal(sea.length, NIGHT.ways.length); assert.equal(land.length, sea.length);
  sea.forEach((q, i) => { const o = land[i]; assert.equal(q.kind, 'mayang'); assert.equal(o.kind, 'hutan'); assert.ok(q.hp > 0 && q.x < 800 && o.x > 800); assert.equal(q.hp, o.hp); assert.equal(q.power, o.power); near(q.hx + o.hx, 1600, 1e-9); near(q.hy, o.hy, 1e-9); });
  NIGHT.ways.flat().forEach(([x, y]) => assert.ok(!M.blocked(x, y, 8), `${x}, ${y} is not free`));
});
test('night: none by day, all gone at sunrise, and nobody is paid for that', () => {
  const m = night([['badang', 0, 60, 480]]), h = m.heroes[0]; run(m, 57); assert.ok(m.camps.some((b) => b.home !== undefined && b.hp > 0)); const had = h.manik, xp = h.xp;
  run(m, 3); assert.ok(m.camps.every((b) => b.home === undefined || b.hp <= 0)); assert.ok(h.manik - had < 10 && h.xp - xp < 10); assert.ok(!m.night);
  run(m, 85); assert.ok(m.camps.every((b) => b.home === undefined || b.hp <= 0)); m.t = NIGHT.first + NIGHT.every - 0.01; run(m, 6); assert.equal(m.camps.filter((b) => b.home !== undefined && b.hp > 0).length, 2 * NIGHT.ways.length);
});
test('night: they go for an enemy hero, and never for the team that lives there', () => {
  for (const team of [0, 1]) for (const home of [0, 1]) {
    const m = night([['badang', team, 60, 480]]), h = m.heroes[0], b = spirits(m, home)[3]; Object.assign(h, { x: b.x + 20, y: b.y }); h.hp = h.max = 1e5; const was = h.hp, list = seen(m, 6).filter((e) => e.type === 'hit' && e.target === h.id);
    if (team === home) { assert.equal(list.length, 0); assert.ok(h.hp >= was); assert.ok(spirits(m, home).every((q) => !q.target)); }
    else { assert.ok(list.length >= 3, `${list.length} hits`); assert.ok(list.every((e) => e.what === 'malam')); }
  }
});
test('night: a team cannot hurt its own spirits, or aim at them', () => {
  const m = night([['belalang', 0, 60, 480], ['belalang', 1, 1540, 480]]), [a, z] = m.heroes, b = spirits(m, 0)[0], full = b.hp;
  assert.equal(S.hurt(m, b, 50, a, 'attack'), 0); assert.equal(b.hp, full);
  Object.assign(a, { x: b.x - 30, y: b.y }); once(m, 0, { attack: true }); run(m, 1.5, [{ attack: true }]); assert.equal(b.hp, full);
  assert.ok(S.hurt(m, b, 50, z, 'attack') > 0); assert.ok(b.hp < full);
});
test('night: they leave towers and laskar alone, stay in their own half, and let go of a hero who runs', () => {
  const m = night([['badang', 1, 1540, 480]]), h = m.heroes[0], b = spirits(m, 0)[0], l = laskar(m, 1, b.x + 15, b.y, { act: 'stand', lane: 0 }), hp = m.towers.map((t) => t.hp);
  run(m, 5, [], () => { l.x = b.x + 15; l.y = b.y; }); assert.equal(l.hp, 320); assert.deepEqual(plain(m.towers.map((t) => t.hp)), plain(hp));
  Object.assign(h, { x: b.x + 25, y: b.y }); h.hp = h.max = 1e5; run(m, 1); assert.equal(b.target, h.id); Object.assign(h, { x: 1540, y: 480 }); run(m, 1); assert.equal(b.target, 0);
  const n = night([['badang', 1, NIGHT.edge + 15, 480]]); let far = 0; run(n, 40, [], () => { n.heroes[0].hp = n.heroes[0].max; spirits(n, 0).forEach((q) => { far = Math.max(far, q.x); }); }); assert.ok(far < 800, `one got to ${far}`);
});
test('night: never more than three on one hero', () => {
  const m = night([['badang', 1, 1540, 480]]), h = m.heroes[0], list = spirits(m, 0); h.hp = h.max = 1e6; let most = 0;
  list.forEach((b, i) => { b.x = b.hx = 300 + i * 6; b.y = b.hy = 330; b.rest = 99; }); Object.assign(h, { x: 330, y: 345 });
  run(m, 5, [], () => { most = Math.max(most, list.filter((b) => b.target === h.id).length); }); assert.equal(most, NIGHT.crowd);
});
test('night: beating one pays a little, once a night', () => {
  const m = night([['badang', 1, 1540, 480], ['kesuma', 1, 1540, 500]]), [h, o] = m.heroes, b = spirits(m, 0)[0], had = h.manik, his = o.manik; m.short = [0, 0]; Object.assign(h, { x: b.x + 20, y: b.y });
  S.hurt(m, b, 1e5, h, 'attack'); near(h.manik - had, D.camps.mayang.pay.manik, 0.01); near(o.manik, his, 0.01, 'too far to share'); assert.ok(b.hp <= 0); assert.ok(m.events.some((e) => e.type === 'last' && e.who === h.id)); assert.equal(h.camps, 0, 'not a camp');
  Object.assign(h, { x: 1540, y: 480 }); run(m, 50); assert.ok(b.hp <= 0, 'it stays away until the next night'); m.t = NIGHT.first + NIGHT.every - 0.01; run(m, 6); assert.ok(b.hp > 0);
});
test('night: Sang Murai speaks of it, but the last dusk comes first', () => {
  const hear = (list) => { const t = new Murai.Talk(() => 0), m = { heroes: [], towers: [], posts: [], laskar: [], zones: [], t: 0 }; t.tick(5); list.forEach((e) => t.hear(e, m, { team: 0, id: 1 })); return (t.tick(0.1) || {}).group; };
  assert.equal(hear([{ type: 'sky', is: 'soon' }]), 'night_soon'); assert.equal(hear([{ type: 'sky', is: 'night' }]), 'night'); assert.equal(hear([{ type: 'sky', is: 'day' }]), 'day'); assert.equal(hear([{ type: 'sky', is: 'night' }, { type: 'dusk' }]), 'dusk');
});
test('last dusk at 7:00: towers lose their defence, and laskar who set out from then on are tougher', () => {
  const spear = (m) => { m.nextWave = m.t; run(m, 0.1); return m.laskar.find((l) => l.kind === 'spear').max; }, m = match([]); m.t = D.times.dusk - 0.2; const day = spear(m); m.t = D.times.dusk - 0.02; const t = m.towers[0], was = S.defence(m, t); run(m, 0.1);
  m.laskar.length = 0; near(spear(m), day * D.dusk.tough, 1);
  assert.ok(m.dusk); near(S.defence(m, t), was * D.dusk.def, 1e-9); assert.ok(m.events.some((e) => e.type === 'dusk'));
});
test('no time limit: a Tiang Seri falls only when somebody hits it, however long the match lasts', () => {
  const core = (m, team) => m.towers.find((t) => t.team === team && t.tier === 'core');
  for (const minutes of [13, 20, 45]) {
    const m = match([['badang', 0], ['badang', 1]]); m.towers[0].hp = 0; m.heroes[0].kos = 9; m.t = minutes * 60 - 0.1; run(m, 3); assert.equal(m.phase, 'play', `still playing after ${minutes} minutes`);
    for (const t of [0, 1]) assert.equal(S.life(core(m, t)), core(m, t).max + core(m, t).armourMax, 'nobody touched it');
    m.towers.forEach((t) => { if (t.team && t.tier !== 'core') t.hp = 0; }); const c = core(m, 1); c.armour = 0; c.hp = 1; c.safe = 0; run(m, 1); assert.equal(m.phase, 'play', 'nearly down is not down'); S.hurt(m, c, 500, m.heroes[0], 'attack');
    assert.equal(m.phase, 'done'); assert.deepEqual([m.winner, m.reason, c.hp], [0, 'core', 0]);
  }
});
test('the last night at 12:00: it is said once, and falls with the fifth night', () => {
  const m = match([['badang', 0]]); m.t = D.times.last - 0.2; assert.ok(Night.at(D.times.last).on && !Night.at(D.times.last - 0.1).on);
  const said = seen(m, 3, []).filter((e) => e.type === 'dusk' && e.last); assert.equal(said.length, 1);
});
test('the last night: outer and inner towers crumble, the Tiang Seri has its own rule', () => {
  const blow = (tier, t) => { const m = match([['badang', 0]]), o = m.towers.find((q) => q.team === 1 && q.tier === tier && q.lane === 1); m.towers.forEach((q) => { if (q.team && q.tier === 'outer' && tier === 'inner') q.hp = 0; }); m.t = t; m.dusk = true; return S.hurt(m, o, 20, m.heroes[0], 'attack'); };
  for (const tier of ['outer', 'inner']) { near(blow(tier, D.times.last + 60), blow(tier, D.times.last) * (1 + D.times.crumble), 0.01, tier); near(blow(tier, D.times.last - 60), blow(tier, D.times.last), 0.01, 'not before'); }
});
test('teams: five different heroes on each side, whatever the player picks', () => {
  for (let seed = 1; seed < 300; seed++) for (const kind of D.order) {
    const l = MobaBots.lineup(kind, D.jobOrder[seed % 5], seed); assert.equal(l.length, 10); assert.equal(l[0].kind, kind);
    for (const t of [0, 1]) { const k = l.filter((h) => h.team === t); assert.equal(new Set(k.map((h) => h.kind)).size, 5); assert.equal(new Set(k.map((h) => h.job)).size, 5); }
  }
});
// ------------------------------------------------------------------ v3.89: Hang Tuah, Kebo Taruna, Pak Damit, Puteri Santubong
const cast = (slot, ax = 1, ay = 0) => ({ x: 0, y: 0, cast: { slot, ax, ay } }), ups = (m, n) => m.heroes.forEach((h) => level(m, h, n));
test('every hero has all that the game asks of one', () => {
  const ids = [];
  for (const k of D.order) {
    const h = D.heroes[k]; assert.ok(D.roles.includes(h.role), k); assert.ok(D.jobs[h.job], k); assert.equal(h.skills.length, 3); assert.ok(D.spells[h.spell], k); ids.push(...h.skills.map((q) => q.id));
    assert.ok(Object.values(D.jobs).some((j) => j.suits.includes(k)), k + ' suits a job'); for (const t of [h.passive.text, ...h.skills.map((q) => q.text)]) assert.ok(t.length < 78, t);
  }
  assert.equal(new Set(ids).size, ids.length, 'no two skills share a name'); for (const j of Object.values(D.jobs)) for (const k of j.suits) assert.ok(D.heroes[k], k);
  const at = D.order.map((k) => D.roles.indexOf(D.heroes[k].role)); assert.deepEqual(at, at.slice().sort((a, b) => a - b), 'the cards go role by role');
});
test('Hang Tuah: harder the less health he has; Tikam is ready sooner when it hits a hero', () => {
  const m = match([['tuah', 0, 760, 480], ['badang', 1, 805, 480]]), [h, foe] = m.heroes; ups(m, 4);
  const full = S.power(h); h.hp = h.max / 2; near(S.power(h), full * (1 + D.heroes.tuah.passive.brave / 2), 0.1); h.hp = h.max;
  once(m, 0, cast(0)); const cd = h.cds[0]; run(m, 0.3); assert.ok(foe.hp < foe.max); assert.ok(h.x > 800, 'through them'); near(h.cds[0], (cd * D.heroes.tuah.skills[0].refund) - 0.2, 0.2);
  const m2 = match([['tuah', 0, 760, 480], ['badang', 1, 1200, 480]]); laskar(m2, 1, 790, 480); once(m2, 0, cast(0)); run(m2, 0.3); assert.ok(m2.heroes[0].cds[0] > cd - 0.5, 'a laskar does not count');
});
test('Patah Serangan: blows, shots and stuns are turned away, and come back with a stun. With nothing blocked it is a small blow', () => {
  const m = match([['tuah', 0, 780, 480], ['badang', 1, 805, 480]]), [h, foe] = m.heroes; ups(m, 4);
  once(m, 0, cast(1)); const events = seen(m, 0.6, [undefined, { x: 0, y: 0, attack: true }]); assert.equal(h.hp, h.max); assert.ok(events.some((e) => e.type === 'parried' && e.who === 1 && e.from === 2)); assert.ok(S.effect(h, 'parry'));
  const later = seen(m, 0.4, []); assert.ok(later.some((e) => e.type === 'burst' && e.kind === 'patah' && e.back)); assert.ok(S.effect(foe, 'stun')); const hard = foe.max - foe.hp; assert.ok(!S.effect(h, 'parry'));
  const n = match([['tuah', 0, 780, 480], ['badang', 1, 805, 480]]), [a, b] = n.heroes; ups(n, 4); once(n, 0, cast(1)); run(n, 1); assert.ok(b.hp < b.max && b.max - b.hp < hard); assert.ok(!S.effect(b, 'stun'));
  const q = match([['tuah', 0, 780, 480], ['santubong', 1, 860, 480]]), t = q.heroes[0]; ups(q, 4); once(q, 0, cast(1)); once(q, 1, cast(0, -1, 0)); run(q, 0.4); assert.ok(!S.effect(t, 'tied')); assert.equal(t.hp, t.max, 'the thread is cut');
});
test('Sumpah Setia: nobody can take the last of his health for three seconds, not even the strike of a Commander', () => {
  const m = match([['tuah', 0, 780, 480], ['badang', 1, 805, 480]]), [h] = m.heroes; ups(m, 4); h.hp = 40; once(m, 0, cast(2));
  run(m, 2.7, [undefined, { x: 0, y: 0, attack: true }], () => { S.hurt(m, h, 60, m.heroes[1], 'attack'); assert.ok(h.hp >= 1); }); S.hurt(m, h, 9e9, m.heroes[1], 'x'); assert.ok(h.hp >= 1); run(m, 0.5); S.hurt(m, h, 9e9, m.heroes[1], 'x'); assert.equal(h.hp, 0);
});
test('Kebo Taruna: more defence among enemies, an anchor that pulls, a shield for friends, and the ship along a line', () => {
  const m = match([['taruna', 0, 700, 480], ['badang', 1, 795, 480], ['pelita', 0, 680, 500], ['kesuma', 1, 1300, 480]]), [h, foe, mate] = m.heroes; ups(m, 4); run(m, 0.3); const one = S.defence(m, h); foe.x = 1200; run(m, 0.3); near(one - S.defence(m, h), D.heroes.taruna.passive.crowd, 1e-6); foe.x = 795; foe.y = 480;
  once(m, 0, cast(0)); run(m, 0.9); assert.ok(S.dist(h, foe) < 40, 'drawn in to ' + S.dist(h, foe)); assert.ok(foe.hp < foe.max);
  once(m, 0, cast(1)); assert.ok(h.shield > 90 && mate.shield === h.shield); run(m, 3.2); assert.equal(h.shield, 0);
  Object.assign(foe, { x: 800, y: 480 }); foe.hp = foe.max; once(m, 0, cast(2)); assert.equal(foe.hp, foe.max, 'there is time to step aside'); run(m, 0.6); assert.ok(foe.hp < foe.max && S.effect(foe, 'stun'));
  const b = match([['taruna', 0, 0, 0], ['badang', 1, 1200, 200]]); const [t] = b.heroes, giant = camp(b, 'gergasi')[0]; Object.assign(t, { x: giant.x - 70, y: giant.y }); const x = giant.x; once(b, 0, cast(0)); run(b, 0.6); assert.ok(giant.hp < giant.max); assert.ok(Math.abs(giant.x - x) < 20, 'nobody pulls the Gergasi: he walks');
});
test('Pak Damit: every fourth shot bursts, the barrel waits for a hero, and the great cannon reaches far', () => {
  const m = match([['damit', 0, 700, 480], ['badang', 1, 790, 480], ['semaun', 1, 806, 492]]), [h, foe, by] = m.heroes; ups(m, 4); run(m, 6, [{ x: 0, y: 0, attack: true, target: foe.id }], () => { foe.hp = foe.max; foe.x = 790; by.x = 806; }); const shots = h.count, hurt = by.max - by.hp; assert.ok(shots >= 4); assert.ok(hurt > 0, 'the one beside is hit too');
  assert.ok(m.events.some((e) => e.type === 'burst' && e.kind === 'pecah'));
  by.x = 1300; foe.x = 1300; foe.hp = foe.max; run(m, 0.5); h.cds = [0, 0, 0]; once(m, 0, cast(1, 0.9, 0)); run(m, 1); let z = m.zones.find((q) => q.kind === 'tong'); assert.ok(z && z.trap && z.wait <= 0, 'it lies there'); laskar(m, 1, z.x, z.y); run(m, 0.3); assert.ok(m.zones.includes(z), 'a laskar does not set it off');
  Object.assign(foe, { x: z.x + 10, y: z.y }); run(m, 0.1); assert.ok(!m.zones.includes(z)); assert.ok(foe.hp < foe.max && S.effect(foe, 'stun'));
  h.cds = [0, 0, 0]; once(m, 0, cast(1, 0.9, 0)); run(m, D.heroes.damit.skills[1].last + 0.6); assert.ok(!m.zones.some((q) => q.kind === 'tong'), 'and in the end it is gone');
  Object.assign(foe, { x: h.x + 210, y: h.y }); foe.hp = foe.max; foe.effects = []; Object.assign(by, { x: h.x + 150, y: h.y }); by.hp = by.max; h.cds = [0, 0, 0]; once(m, 0, cast(2)); run(m, 0.6); assert.ok(foe.hp < foe.max && by.hp < by.max, 'through both');
});
test('Tong Bedil: up to five barrels, those that touch go up together and add up, by a hero or by a click', () => {
  const sk = D.heroes.damit.skills[1], lay = (m, h, k) => { h.cds = [0, 0, 0]; once(m, 0, cast(1, k, 0)); run(m, 0.5); }, light = (target) => ({ x: 0, y: 0, cast: { slot: S.FUSE, ax: 0, ay: 0, target } });
  const fresh = () => { const m = match([['damit', 0, 700, 480], ['badang', 1, 1300, 480], ['kesuma', 1, 1300, 500]]); ups(m, 4); return m; };
  const harmOf = (n, how) => { const m = fresh(), [h, foe] = m.heroes; for (let i = 0; i < n; i++) lay(m, h, 0.9); const z = S.barrels(m, h, true); assert.equal(z.length, Math.min(n, sk.stack)); foe.hp = foe.max = 9000; Object.assign(foe, { x: z[0].x + (how ? 30 : 10), y: z[0].y }); run(m, 0.1); if (how) { assert.equal(foe.hp, 9000, 'at the edge it waits'); once(m, 0, light(how === 'one' ? S.mark(z[0]) : 0)); } run(m, 0.1); assert.equal(S.barrels(m, h).length, 0); assert.ok(S.effect(foe, 'stun').left <= sk.stun); return 9000 - foe.hp; };
  const one = harmOf(1); assert.ok(one > 0); near(harmOf(3), one * 3, 6); near(harmOf(5), one * 5, 10); near(harmOf(7), one * 5, 10); near(harmOf(5, 'one'), one * 5, 10); near(harmOf(2, 'all'), one * 2, 6);
  const m = fresh(), [h, foe, other] = m.heroes; lay(m, h, 0.9); lay(m, h, -0.9); let z = S.barrels(m, h, true); once(m, 0, light(S.mark(z[0]))); run(m, 0.1); { const left = S.barrels(m, h); assert.ok(left.length === 1 && left[0].id === z[1].id, 'the far one stays'); }
  once(m, 1, light(0)); run(m, 0.1); assert.equal(S.barrels(m, h).length, 1, 'nobody else can set it off'); once(m, 0, light(99999)); run(m, 0.1); assert.equal(S.barrels(m, h).length, 1, 'nor a wrong name');
  h.cds = [0, 0, 0]; once(m, 0, cast(1, 0.9, 0)); once(m, 0, light(0)); assert.equal(S.barrels(m, h).length, 1, 'one still in the air does not go up'); run(m, 0.5); foe.hp = other.hp = 0; assert.equal(S.barrels(m, h, true).length, 1);
});
test('tied: no walking, no leaping and no battle step, but blows and other skills go on', () => {
  const m = match([['santubong', 0, 700, 480], ['kancil', 1, 790, 480], ['pelita', 1, 800, 540]]), [h, foe] = m.heroes; ups(m, 4); foe.spell = 'langkah'; once(m, 0, cast(0)); run(m, 0.35); assert.ok(S.effect(foe, 'tied')); assert.ok(!S.effect(foe, 'stun'));
  const x = foe.x; run(m, 0.2, [undefined, { x: 1, y: 0 }]); near(foe.x, x, 0.5, 'no walking'); once(m, 1, cast(0, 1, 0)); assert.equal(foe.cds[0], 0, 'no leaping'); assert.ok(S.bound(foe, 0) && S.bound(foe, 3) && !S.bound(foe, 1)); once(m, 1, { x: 1, y: 0, spell: true }); assert.equal(foe.spellCd, 0);
  once(m, 1, cast(1, 1, 0)); assert.ok(foe.cds[1] > 0, 'another skill is fine'); run(m, 0.8); assert.ok(!S.effect(foe, 'tied'), 'a second, no more'); const free = foe.x; run(m, 0.3, [undefined, { x: 1, y: 0 }]); assert.ok(foe.x > free + 5);
  const l = match([['santubong', 0, 700, 480], ['badang', 1, 1300, 480]]), foot = laskar(l, 1, 760, 480); once(l, 0, cast(0)); run(l, 0.4); assert.ok(S.effect(foot, 'stun') && !S.effect(foot, 'tied'), 'a laskar just stands still');
});
test('Puteri Santubong: a small shield for the nearest friend, a cloth for the one who needs it, and a web that ties and heals', () => {
  const m = match([['santubong', 0, 700, 480], ['badang', 0, 670, 500], ['kesuma', 0, 640, 440], ['semaun', 1, 780, 480]]), [h, near1, weak, foe] = m.heroes; ups(m, 4);
  weak.hp = weak.max * 0.3; once(m, 0, cast(1)); assert.ok(weak.shield > 90, 'the cloth: ' + weak.shield); assert.ok(S.effect(weak, 'haste')); assert.ok(near1.shield > 15 && near1.shield < 60, 'the gift: ' + near1.shield); assert.ok(m.events.some((e) => e.type === 'gift' && e.who === near1.id)); assert.equal(h.shield, 0);
  Object.assign(weak, { x: 760, y: 470 }); weak.shield = 0; const was = weak.hp; once(m, 0, cast(2, 0.7, 0)); run(m, 0.6); assert.ok(foe.hp < foe.max && S.effect(foe, 'tied')); const hit = foe.hp; run(m, 3.2); near(foe.hp, hit, 12, 'it hurts only once'); assert.ok(weak.hp - was > 110, 'and heals friends: ' + (weak.hp - was));
  assert.ok(!m.zones.length);
});
// ------------------------------------------------------------------ v3.90: Puteri Sejinjang, Puteri Gunung Ledang, the little Naga, Si Tanggang
test('Puteri Sejinjang: every fourth hit stuns, the tray blows them away and shields her, the pestle comes down three times', () => {
  const m = match([['sejinjang', 0, 780, 480], ['badang', 1, 803, 480]]), [h, foe] = m.heroes; ups(m, 4); let blows = 0, was = foe.hp = foe.max; const stuns = [];
  for (let i = 0; i < 400 && blows < 8; i++) { S.step(m, [{ x: 0, y: 0, attack: true, target: foe.id }], dt); if (foe.hp < was) { blows++; if (S.effect(foe, 'stun') && m.events.some((e) => e.t === m.t && e.type === 'dazed')) stuns.push(blows); foe.hp = foe.max; } was = foe.hp; }
  assert.deepEqual(stuns, [4, 8]);
  const n = match([['sejinjang', 0, 780, 480], ['badang', 1, 815, 480], ['kesuma', 1, 745, 480]]), [a, front, behind] = n.heroes; ups(n, 4); once(n, 0, cast(1)); assert.ok(a.shield > 100, 'shield ' + a.shield); run(n, 0.3); assert.ok(front.x > 840 && front.hp < front.max, 'blown away: ' + front.x); near(behind.x, 745, 0.5, 'nobody behind her'); assert.equal(behind.hp, behind.max);
  const q = match([['sejinjang', 0, 700, 480], ['kesuma', 1, 780, 480]]), [b, t] = q.heroes; ups(q, 4); once(q, 0, cast(2, 0.8)); const list = seen(q, 2, []).filter((e) => e.type === 'burst' && e.kind === 'lesung'); assert.equal(list.length, 3); near(t.max - t.hp, S.damage(b, S.skill(b, 2)) * 100 / (100 + S.defence(q, t)), 12, 'all of it in three blows'); assert.ok(!q.zones.length);
  const r = match([['sejinjang', 0, 700, 480], ['badang', 1, 770, 480]]); once(r, 0, cast(0)); run(r, 0.4); assert.ok(S.effect(r.heroes[1], 'stun'), 'the crack in the ground');
});
test('Puteri Gunung Ledang: every third flower heals, dew heals all, the bridge carries friends and slows enemies', () => {
  const m = match([['ledang', 0, 700, 480], ['kesuma', 0, 680, 520], ['semaun', 0, 650, 450], ['badang', 1, 770, 480]]), [h, weak, other, foe] = m.heroes; ups(m, 4); weak.hp = weak.max * 0.5;
  const got = []; for (let i = 0; i < 400 && got.length < 1; i++) { const n = h.count; S.step(m, [{ x: 0, y: 0, attack: true, target: foe.id }], dt); if (m.events.some((e) => e.t === m.t && e.type === 'bloom' && e.who === weak.id)) got.push(h.count); foe.hp = foe.max; weak.hurtT = m.t; } assert.deepEqual(got, [3]);
  weak.hp = weak.max * 0.5; other.hp = other.max * 0.8; h.hp = h.max * 0.9; const was = [h, weak, other].map((o) => o.hp); once(m, 0, cast(1, 0)); [h, weak, other].forEach((o, i) => assert.ok(o.hp > was[i] + 50, 'dew for ' + o.kind));
  Object.assign(weak, { x: 740, y: 480 }); weak.hp = weak.max * 0.5; const low = weak.hp; once(m, 0, cast(0)); run(m, 0.4); assert.ok(foe.hp < foe.max && S.effect(foe, 'slow')); near(S.effect(weak, 'haste').amount, 0.3, 1e-6); const once1 = foe.hp; run(m, 2); assert.ok(weak.hp > low + 30, 'and heals ' + (weak.hp - low)); near(foe.hp, once1, 15, 'it hurts once'); run(m, 0.6); assert.ok(!m.zones.length);
});
test('Kabus Gunung: friends in it cannot be seen until they strike or somebody comes near; enemies in it are slow', () => {
  const m = match([['ledang', 0, 700, 480], ['kesuma', 0, 720, 500], ['badang', 1, 770, 480], ['kancil', 1, 900, 480]]), [h, friend, foe, far] = m.heroes; ups(m, 4); assert.ok(friend.seen); friend.hp = friend.max * 0.5; const low = friend.hp; once(m, 0, cast(2, 0)); run(m, 1.6);
  assert.ok(!friend.seen && !h.seen, 'hidden'); assert.ok(friend.hp > low + 25, 'healed'); assert.ok(S.effect(foe, 'slow') && !S.effect(far, 'slow')); assert.ok(foe.seen);
  Object.assign(foe, { x: 740, y: 510 }); run(m, 0.1); assert.ok(friend.seen, 'very near'); Object.assign(foe, { x: 860, y: 480 }); run(m, 0.2); assert.ok(!friend.seen); friend.loud = m.t; run(m, 0.1); assert.ok(friend.seen, 'whoever strikes'); run(m, 4); assert.ok(friend.seen && h.seen && !m.zones.length, 'and it lifts');
});
test('the little Naga: more harm to slowed ones, a dive that nothing hits, a wave that carries everyone along', () => {
  const m = match([['naga', 0, 700, 480], ['badang', 1, 780, 480]]), [h, foe] = m.heroes; ups(m, 4); foe.hurtT = m.t; const plainHit = S.hurt(m, foe, 100, h, 'attack'); foe.effects.push({ kind: 'slow', left: 1, amount: 0.2 }); foe.hurtT = m.t; near(S.hurt(m, foe, 100, h, 'attack') / plainHit, 1.15, 1e-6);
  foe.effects = []; foe.hp = foe.max; h.hp = h.max; once(m, 0, cast(1, 0, 1)); run(m, 0.15); assert.equal(S.hurt(m, h, 100, foe, 'attack'), 0, 'under water'); run(m, 0.4); assert.ok(h.y > 540, 'and up again at ' + h.y); assert.ok(S.hurt(m, h, 100, foe, 'attack') > 0);
  const n = match([['naga', 0, 700, 480], ['badang', 1, 760, 470], ['kesuma', 1, 770, 505]]), [a, one, two] = n.heroes; ups(n, 4); once(n, 0, cast(2)); run(n, 0.9); assert.ok(one.x > 795 && two.x > 805, 'carried to ' + one.x + ' and ' + two.x); assert.ok(one.hp < one.max && two.hp < two.max);
});
test('Si Tanggang: whoever he hits takes more from everyone; as stone nothing hurts him, and then it bursts', () => {
  const m = match([['tanggang', 0, 700, 480], ['kesuma', 0, 690, 500], ['badang', 1, 770, 480]]), [h, friend, foe] = m.heroes; ups(m, 4); foe.hurtT = m.t; const before = S.hurt(m, foe, 100, friend, 'attack'); once(m, 0, cast(0, 0.67)); run(m, 0.5); assert.ok(S.effect(foe, 'stun') && S.effect(foe, 'cursed')); near(S.hurt(m, foe, 100, friend, 'attack') / before, 1.1, 1e-6); run(m, 3.2); assert.ok(!S.effect(foe, 'cursed'));
  Object.assign(foe, { x: 725, y: 480 }); foe.hp = foe.max; h.hp = h.max; once(m, 0, cast(1, 0)); assert.ok(S.effect(h, 'stoned')); const x = h.x; run(m, 1.1, [{ x: 1, y: 0 }, undefined, { x: 0, y: 0, attack: true }]); assert.equal(h.hp, h.max, 'a stone'); near(h.x, x, 0.5, 'he cannot move'); assert.equal(foe.hp, foe.max); run(m, 0.25); assert.ok(foe.hp < foe.max && S.effect(foe, 'slow'), 'it bursts'); assert.ok(!S.effect(h, 'stoned')); assert.ok(S.hurt(m, h, 50, foe, 'attack') > 0);
  const n = match([['tanggang', 0, 700, 480], ['badang', 1, 770, 480]]), t = n.heroes[1]; ups(n, 4); once(n, 0, cast(2)); run(n, 0.5); assert.ok(S.effect(t, 'stun') && S.effect(t, 'stoned')); run(n, 1.1); assert.ok(!S.effect(t, 'stun') && !S.effect(t, 'stoned'));
});
test('Jadi Batu: as stone he gets well, nobody can choose him, and the blast takes everyone round him', () => {
  const sk = D.heroes.tanggang.skills[1], m = match([['tanggang', 0, 700, 480], ['kesuma', 0, 640, 480], ['badang', 1, 718, 480], ['semaun', 1, 700, 520], ['lampai', 1, 700, 480 - sk.r - 14]]), [h, friend, near1, near2, far] = m.heroes; ups(m, 4); m.heroes.forEach((o) => { o.hp = o.max; });
  h.hp = h.max * 0.4; const low = h.hp, mob = laskar(m, 1, 690, 480, { cd: 0 }); assert.equal(S.pickTarget(m, near1)?.id, h.id, 'before'); once(m, 0, cast(1, 0)); const from = m.t, heals = [];
  assert.ok(h.rock); assert.ok(!S.targetable(m, h, 1)); assert.ok(!S.pickTarget(m, near1), 'nobody to hit'); near(S.near(700, 480, 40, 0, false).filter((o) => o === h).length, 0, 0); assert.equal(S.hurt(m, h, 500, near1, 'attack'), 0);
  run(m, sk.wait - 0.1, [undefined, undefined, { x: 0, y: 0, attack: true, target: h.id }, { x: 0, y: 0, attack: true }], () => { heals.push(...m.events.filter((e) => e.t === m.t && e.type === 'heal' && e.who === h.id)); assert.ok(h.rock && h.hp >= low); assert.notEqual(mob.target, h.id); assert.ok([near1, near2, far].every((o) => o.hp === o.max), 'not yet'); });
  assert.equal(heals.length, sk.rest[1] - 1); run(m, 0.2, [], () => heals.push(...m.events.filter((e) => e.t === m.t && e.type === 'heal' && e.who === h.id))); assert.equal(heals.length, sk.rest[1]); near(h.hp - low, h.max * sk.rest[0], h.max * 0.02, 'what he got back');
  assert.ok(near1.hp < near1.max && near2.hp < near2.max, 'the blast'); assert.equal(far.hp, far.max, 'not beyond the circle'); assert.ok(!h.rock && S.targetable(m, h, 1)); assert.ok(m.t - from < sk.wait + 0.2); assert.equal(S.pickTarget(m, near1)?.id, h.id, 'and again after');
  // a tower and a monster that had him for a target
  const q = match([['tanggang', 0, 0, 0], ['kesuma', 0, 40, 480]]), [t] = q.heroes, tower = q.towers.find((o) => o.team === 1 && o.tier === 'outer' && o.lane === 1); Object.assign(t, { x: tower.x - 60, y: tower.y }); ups(q, 4); t.hp = t.max; tower.cd = 0; run(q, 0.4); assert.equal(tower.target, t.id); once(q, 0, cast(1, 0)); const hp = t.hp; run(q, 1, [], () => assert.equal(tower.target, 0)); assert.ok(t.hp >= hp); run(q, 1.2); assert.equal(tower.target, t.id);
  const w = match([['tanggang', 0, 0, 0]]), [a] = w.heroes, list = camp(w, 'siren'), b = list[0]; Object.assign(a, { x: b.x - 24, y: b.y }); ups(w, 4); a.hp = a.max; S.hurt(w, b, 5, a, 'attack'); run(w, 1.4); assert.equal(b.target, a.id); once(w, 0, cast(1, 0)); const was = a.hp; run(w, 1.1); assert.ok(a.hp >= was); assert.equal(b.target, a.id, 'it waits for him'); assert.ok(!b.homeward);
  // beaten while he is no stone, he comes back as himself
  a.rock = false; a.effects = []; w.zones.length = 0; a.root = 0; S.hurt(w, a, 1e5, b, 'claw'); assert.ok(a.hp <= 0 && !a.rock);
});
// ------------------------------------------------------------------ v3.91: Puteri Bongsu, Maya, the three friends, Si Kelam
test('Puteri Bongsu: skills of friends come back sooner, a pool for friends, a song they walk to, and sisters who go with her', () => {
  const m = match([['bongsu', 0, 700, 480], ['kesuma', 0, 680, 520], ['badang', 1, 780, 480]]), [h, friend, foe] = m.heroes; ups(m, 4); friend.cds[0] = 10; h.cds[0] = 10; run(m, 5); near(10 - friend.cds[0], 5.4, 0.15, 'a friend'); near(10 - h.cds[0], 5, 0.05, 'not she herself'); h.cds = [0, 0, 0];
  Object.assign(foe, { x: 780, y: 480 }); once(m, 0, cast(1)); run(m, 0.35); assert.ok(S.effect(foe, 'charm')); const x = foe.x, by = foe.hp; run(m, 0.5, [undefined, undefined, { x: 1, y: 0, attack: true, cast: { slot: 0, ax: -1, ay: 0 } }]); assert.ok(foe.x < x - 10, 'walks to her: ' + (x - foe.x)); assert.equal(foe.cds[0], 0, 'and does nothing else'); assert.ok(by > 0); run(m, 1); assert.ok(!S.effect(foe, 'charm'));
  Object.assign(friend, { x: 770, y: 470 }); Object.assign(foe, { x: 780, y: 490 }); friend.hp = friend.max * 0.5; const low = friend.hp; once(m, 0, cast(0, 0.75)); run(m, 3.2); assert.ok(friend.hp > low + 50, 'the pool: ' + (friend.hp - low)); assert.ok(foe.hp < foe.max);
  const n = match([['bongsu', 0, 700, 480], ['kesuma', 0, 720, 500], ['badang', 1, 1000, 480]]), [a, f, far] = n.heroes; ups(n, 4); f.hp = f.max * 0.4; const was = f.hp; once(n, 0, cast(2, 0)); run(n, 1.2); assert.ok(f.hp > was + 20); run(n, 2.4, [{ x: 1, y: 0 }]); near(n.zones[0].x, a.x, 3, 'they go with her'); Object.assign(far, { x: a.x + 30, y: a.y }); run(n, 0.7); assert.ok(far.hp < far.max && S.effect(far, 'slow')); run(n, 2); assert.ok(!n.zones.length);
});
test('Maya: enemies near her are slower; her laugh makes them run and nothing else; she is gone in a moment', () => {
  const m = match([['maya', 0, 700, 480], ['badang', 1, 750, 480]]), [h, foe] = m.heroes; ups(m, 4); const v = S.speed(m, foe); run(m, 0.4); near(S.speed(m, foe) / v, 0.92, 1e-6); once(m, 0, cast(0)); assert.ok(S.effect(foe, 'fear')); const x = foe.x; run(m, 0.6, [undefined, { x: -1, y: 0, attack: true }]); assert.ok(foe.x > x + 14, 'away from her: ' + (foe.x - x)); assert.equal(h.hp, h.max); run(m, D.heroes.maya.skills[0].fear - 0.55); assert.ok(!S.effect(foe, 'fear'));
  const y = h.y; once(m, 0, cast(1, 0, 1)); run(m, 0.25); near(h.y, y + 80, 12, 'gone'); const n = match([['maya', 0, 700, 480], ['badang', 1, 740, 480], ['kesuma', 1, 660, 480]]), [a, l, r] = n.heroes; ups(n, 4); once(n, 0, cast(2, 0)); run(n, 1); assert.ok(l.x > 748 && r.x < 652, 'to both sides'); assert.ok(l.hp < l.max && r.hp < r.max && a.x === 700);
  const w = match([['maya', 0, 700, 480], ['santubong', 1, 760, 480]]); once(w, 0, cast(0)); assert.ok(S.effect(w.heroes[1], 'fear') && w.heroes[1].held === 0); S.fill(w); const l2 = laskar(w, 1, 740, 470); w.heroes[0].cds = [0, 0, 0]; once(w, 0, cast(0)); assert.ok(S.effect(l2, 'stun') && !S.effect(l2, 'fear'), 'a laskar only stands still');
});
test('Kudin, Leman and Sani: one is on the field at a time, a Tank, a Fighter and a Mage, and the player says who', () => {
  const m = match([['sekawan', 0, 700, 480], ['badang', 1, 1000, 480]]), h = m.heroes[0], F = S.mates(h); ups(m, 4); h.hp = h.max * 0.7; const hp = h.hp, max = h.max, at = {};
  assert.deepEqual(plain(F.map((f) => [f.key, f.role])), [['kudin', 'Tank'], ['leman', 'Fighter'], ['sani', 'Mage']]);
  for (const i of [0, 1, 2]) { if (i) { h.swapCd = 0; once(m, 0, { swap: i + 1 }); } assert.equal(h.who, i); assert.equal(S.spec(h).key, F[i].key); near(h.hp, hp, 3, 'they share their health'); assert.equal(h.max, max); at[i] = { def: S.defence(m, h), power: S.power(h), range: S.range(h) }; }
  assert.ok(at[0].def > at[1].def && at[1].def > at[2].def, 'Kudin stands in front'); assert.ok(at[1].power > at[0].power, 'Leman hits hard'); assert.ok(at[2].range > 70 && at[0].range < 40 && at[1].range < 40, 'Sani is far away');
  assert.equal(new Set(F.flatMap((f) => f.skills.map((k) => k.id))).size, 7, 'six skills and one ultimate'); assert.equal(m.events.filter((e) => e.type === 'swap').length, 2); assert.ok(S.effect(h, 'haste'), 'he runs in');
});
test('Sekawan: a switch has its own wait, is refused while stunned or to whoever is there, and the others get their breath back meanwhile', () => {
  const m = match([['sekawan', 0, 700, 480], ['badang', 1, 770, 480]]), [h, foe] = m.heroes; ups(m, 4); once(m, 0, { swap: 1 }); assert.equal(h.swapCd, 0, 'he is there already'); once(m, 0, cast(0)); run(m, 0.6); const cd = h.cds[0]; assert.ok(cd > 5);
  once(m, 0, { swap: 2 }); assert.equal(h.who, 1); near(h.swapCd, D.swap.cd, 0.05); assert.equal(h.cds[0], 0, 'his own skill is ready'); once(m, 0, { swap: 3 }); assert.equal(h.who, 1, 'not so soon'); run(m, 3); near(h.bench[0][0], cd - 3 * D.swap.rest, 0.15, 'Kudin rests, but not as fast as on the field'); run(m, D.swap.cd - 2.9);
  h.effects.push({ kind: 'stun', until: m.t + 1, left: 1, power: 1 }); if (S.effect(h, 'stun')) { once(m, 0, { swap: 3 }); assert.equal(h.who, 1, 'stunned'); } h.effects = []; once(m, 0, { swap: 1 }); assert.equal(h.who, 0); near(h.cds[0], cd - (D.swap.cd + 0.1) * D.swap.rest, 0.3, 'and he comes back with what is left');
  for (const bad of [0, 4, -1, 1.5, '2', null, {}]) { const was = h.who; h.swapCd = 0; once(m, 0, { swap: bad }); assert.equal(h.who, was); } const n = match([['badang', 0, 700, 480]]); once(n, 0, { swap: 2 }); assert.equal(n.heroes[0].who, 0, 'nobody else can'); assert.ok(!S.canSwap(n.heroes[0], 1));
});
test('Sekawan: every skill does what it says, and what flies stays what it was when another friend runs in', () => {
  const as = (who, x, foe = 'badang') => { const m = match([['sekawan', 0, 700, 480], [foe, 1, x, 480], ['kesuma', 0, 690, 510]]); ups(m, 4); m.heroes[0].who = who; return m; };
  let m = as(0, 735), h = m.heroes[0]; once(m, 0, cast(0)); run(m, 0.4); assert.ok(h.shield > 60 && S.effect(m.heroes[1], 'slow'), 'Gelang Asap'); m = as(0, 740); once(m, 0, cast(1)); run(m, 0.5); assert.ok(m.heroes[1].x > 764, 'Rempuh pushes: ' + m.heroes[1].x);
  m = as(1, 770); once(m, 0, cast(0, 0.73)); once(m, 0, { swap: 3 }); assert.equal(m.heroes[0].who, 2); run(m, 0.45); assert.ok(m.heroes[1].hp < m.heroes[1].max && (S.effect(m.heroes[1], 'stun') || m.heroes[1].held > 0), 'the durian of Leman still lands');
  m = as(1, 775); once(m, 0, cast(1, 1)); run(m, 0.5); assert.ok(m.heroes[0].x > 760 && m.heroes[1].hp < m.heroes[1].max, 'Durian Luruh'); m = as(2, 790); once(m, 0, cast(0)); once(m, 0, { swap: 1 }); run(m, 0.6); assert.ok(m.heroes[1].hp < m.heroes[1].max, 'the note of Sani still flies');
  m = as(2, 1100); m.heroes[0].hp *= 0.5; m.heroes[2].hp *= 0.5; const was = [m.heroes[0].hp, m.heroes[2].hp]; once(m, 0, cast(1, 0)); run(m, 0.2); assert.ok(m.heroes[0].hp > was[0] + 40 && m.heroes[2].hp > was[1] + 40, 'the song');
});
test('Tiga Sekawan: all three strike at once, then every blow is three for a while; and they pull each other up once in 40 s', () => {
  const m = match([['sekawan', 0, 700, 480], ['badang', 1, 790, 480]]), [h, foe] = m.heroes, U = D.heroes.sekawan.skills[2]; ups(m, 4); h.who = 1; once(m, 0, cast(2, 0.86)); const hits = []; run(m, U.wait + 0.1, [], () => hits.push(...m.events.filter((e) => e.t === m.t && e.type === 'hit' && e.target === foe.id)));
  assert.equal(hits.length, 1, 'one blow of three'); assert.ok(S.effect(foe, 'stun')); assert.ok(h.trio > m.t + 4, 'they stay');
  const blow = (trio) => { const q = match([['sekawan', 0, 700, 480], ['badang', 1, 718, 480]]), [a, b] = q.heroes; a.who = 1; if (trio) { a.trio = 1e9; a.join = U.join; } const l = seen(q, 1, [{ attack: true, target: b.id }]).filter((e) => e.type === 'hit' && e.from === a.id); return l[0]; };
  const one = blow(false), three = blow(true); near(three.amount / one.amount, 1 + U.join, 0.12); assert.equal(three.hits, 3); run(m, U.last + 0.5); assert.ok(m.t > h.trio); assert.ok(!m.zones.length);
  const n = match([['sekawan', 0, 700, 480], ['badang', 1, 900, 480]]), [a, b] = n.heroes; ups(n, 4); a.hp = a.max * 0.4; S.hurt(n, a, a.max * 0.1, b, 'attack'); assert.ok(a.shield > 90 && S.effect(a, 'haste')); assert.ok(n.events.some((e) => e.type === 'rescued')); a.shield = 0; a.hp = a.max * 0.36; S.hurt(n, a, a.max * 0.1, b, 'attack'); assert.equal(a.shield, 0, 'not again so soon'); n.t += 41; a.hp = a.max * 0.36; S.hurt(n, a, a.max * 0.1, b, 'attack'); assert.ok(a.shield > 0);
});
test('Sekawan with a bot: all three get their turn, and never one after the other without a pause', () => {
  const time = [0, 0, 0]; let swaps = 0; for (const seed of [3, 4]) { const m = S.create({ seed, heroes: MobaBots.roster([{ kind: 'sekawan', team: 0, job: 'top', name: 'S' }], seed).map((h) => ({ ...h, bot: true })) }), inputs = []; let last = -9; const h = m.heroes.find((q) => q.kind === 'sekawan');
    while (m.phase === 'play' && m.t < 420) { MobaBots.fill(m, inputs, 'normal'); S.step(m, inputs, dt); if (h.hp > 0) time[h.who] += dt; for (const e of m.events) if (e.t === m.t && e.type === 'swap' && e.who === h.id) { assert.ok(m.t - last > D.swap.cd - 0.1); last = m.t; swaps++; } } }
  const all = time[0] + time[1] + time[2]; for (const i of [0, 1, 2]) assert.ok(time[i] / all > 0.06, `${S.mates({ kind: 'sekawan' })[i].name}: ${(time[i] / all * 100).toFixed(1)}%`); assert.ok(swaps > 8, swaps + ' switches');
});
test('Si Kelam: stronger at night, drinks light, melts away and strikes hard, and nobody uses a skill in his dark', () => {
  const m = match([['kelam', 0, 700, 480], ['badang', 1, 735, 480]]), [h, foe] = m.heroes; ups(m, 4); m.night = false; run(m, 0.05); const day = S.power(h), v = S.speed(m, h); m.night = true; h.dark = D.heroes.kelam.passive.night; near(S.power(h) / day, 1.08, 1e-6); assert.ok(S.speed(m, h) > v); h.dark = 0; m.night = false;
  foe.hurtT = m.t; h.hp = h.max * 0.5; const low = h.hp; once(m, 0, cast(0)); assert.ok(h.hp > low + 15, 'light: ' + (h.hp - low)); assert.ok(foe.hp < foe.max);
  Object.assign(foe, { x: 900, y: 480 }); once(m, 0, cast(1, 0)); run(m, 0.3); assert.ok(!h.seen, 'melted away'); assert.ok(S.effect(h, 'haste')); Object.assign(foe, { x: 722, y: 480 }); foe.hp = foe.max; foe.hurtT = m.t; const seenAt = []; run(m, 0.7, [{ x: 0, y: 0, attack: true, target: 2 }], () => { if (foe.hp < foe.max && !seenAt.length) seenAt.push(foe.max - foe.hp); }); assert.ok(seenAt[0] > S.power(h) * (1 + D.heroes.kelam.skills[1].ambush) * 100 / (100 + S.defence(m, foe)) - 2, 'out of the shadow: ' + seenAt[0]); assert.ok(!S.effect(h, 'hidden') && !S.effect(h, 'ambush'));
  const n = match([['kelam', 0, 700, 480], ['lampai', 1, 740, 480]]), [a, b] = n.heroes; ups(n, 4); once(n, 0, cast(2, 0)); run(n, 0.6); assert.ok(S.effect(b, 'mute') && S.bound(b, 0) && S.bound(b, 2) && !S.bound(b, 3)); once(n, 1, cast(0, -1)); assert.equal(b.cds[0], 0, 'no skill'); a.hp = a.max; run(n, 1.2, [undefined, { x: 0, y: 0, attack: true, target: 1 }]); assert.ok(a.hp < a.max, 'but blows'); Object.assign(b, { x: 900, y: 480 }); run(n, 0.8); once(n, 1, cast(0, -1)); assert.ok(b.cds[0] > 0, 'outside it is over');
});
test('bots use every skill of every hero', () => {
  const used = {};
  for (let n = 0; n < 14; n++) {
    const kind = D.order[n % D.order.length], m = S.create({ seed: 50 + n, heroes: MobaBots.lineup(kind, D.heroes[kind].job, 50 + n).map((h) => ({ ...h, bot: true })) }), a = []; let last = 0;
    while (m.phase === 'play' && m.t < 420) { MobaBots.fill(m, a, 'normal'); S.step(m, a, dt); for (const e of m.events) if (e.id > last && e.type === 'cast') { const k = m.heroes[e.who - 1].kind + e.slot; used[k] = (used[k] || 0) + 1; } last = m.lastEvent; }
  }
  for (const k of D.order) for (const i of [0, 1, 2]) assert.ok(used[k + i] > 0, k + ' never uses ' + D.heroes[k].skills[i].name);
});
// ------------------------------------------------------------------ your own hero, and the look of the aura
const MIX = { look: 7, weapon: 'panah', skills: ['kesuma', 'bualang', 'badang'], cat: 'defence' }, WEAPONS = [...D.own.near, ...D.own.far];
// every weapon with every category and every skill: the numbers of a mix do not depend on which skills go together, so not all of the many thousands are asked
const everyMix = (each) => { const N = D.order.length; for (const weapon of WEAPONS) for (const cat of D.own.catOrder) D.order.forEach((k, i) => each({ look: 0, weapon, skills: [k, D.order[(i + 1) % N], D.order[(i + 5) % N]], cat })); }, FIRST = ['badang', 'belalang', 'lampai', 'semaun', 'pelita', 'kancil', 'kesuma', 'bualang'];   // FIRST: the heroes there were when a mix still had a body
test('own hero: only the ten weapons, the skills of the heroes and the five categories are taken', () => {
  assert.deepEqual(plain(Own.clean(MIX)), MIX); assert.notEqual(Own.clean(MIX).skills, MIX.skills, 'a copy'); assert.ok(Own.clean(Own.first));
  for (const bad of [null, 7, 'badang', {}, { ...MIX, weapon: 'meriam' }, { ...MIX, weapon: '__proto__' }, { ...MIX, weapon: ['panah'] }, { ...MIX, skills: ['kesuma', 'bualang'] }, { ...MIX, skills: 'abc' }, { ...MIX, skills: ['kesuma', 'constructor', 'badang'] }, { ...MIX, skills: ['kesuma', null, 'badang'] }, { ...MIX, cat: 'toString' }, { ...MIX, cat: undefined }]) assert.equal(Own.clean(bad), null, JSON.stringify(bad));
  assert.deepEqual(Object.keys(Own.clean({ ...MIX, hp: 9999, spec: {} })), ['look', 'weapon', 'skills', 'cat'], 'nothing else comes along');
  for (const look of [-1, 68, 1.5, '3', null, undefined, NaN]) assert.equal(Own.clean({ ...MIX, look }).look, 0, 'a look that does not exist'); assert.equal(Own.clean({ ...MIX, look: 67 }).look, 67);
  for (const v of [undefined, null, 'x', 'toString', 5]) assert.equal(Own.style(v), 'crown'); for (const v of D.rise.styleOrder) assert.equal(Own.style(v), v);
});
test('own hero: a mix saved before v3.85 had the body of a hero, and gets a weapon that fights like it', () => {
  const now = FIRST.map((body) => Own.clean({ body, skills: MIX.skills, cat: 'power' })); now.forEach((mix, i) => { const H = D.heroes[FIRST[i]]; assert.ok(mix, FIRST[i]); assert.equal(!!D.own.weapons[mix.weapon].near, H.range < 40, FIRST[i]); assert.equal(D.own.weapons[mix.weapon].passive.name === H.passive.name || H.range < 40, true); });
  assert.equal(new Set(now.map((m) => m.weapon)).size, 8); assert.equal(Own.clean({ body: 'gergasi', skills: MIX.skills, cat: 'power' }), null);
});
test('own hero: attack and passive come from the weapon, skills from their owners, health and speed from the category. The look changes nothing', () => {
  const s = Own.spec(MIX), H = D.heroes, W = D.own.weapons;
  assert.equal(s.range, W.panah.range); assert.equal(s.passive, W.panah.passive); assert.equal(s.shot, W.panah.shot); assert.deepEqual(s.skills.map((k) => k.id), ['kesuma', 'bualang', 'badang'].map((k, i) => H[k].skills[i].id));
  assert.equal(s.speed, D.own.cats.defence.speed); assert.ok(!s.tiger); assert.ok(Own.spec({ ...MIX, skills: ['kesuma', 'bualang', 'pelita'] }).tiger); assert.equal(Own.spec({ ...MIX, look: 30 }), s);
  assert.ok(Own.spec({ ...MIX, cat: 'health' }).hp[0] > Own.spec({ ...MIX, cat: 'range' }).hp[0]); assert.ok(Own.spec({ ...MIX, cat: 'power' }).power[0] > s.power[0]);
  assert.equal(WEAPONS.length, 10); assert.equal(Object.keys(W).length, 10); for (const list of [D.own.near, D.own.far]) { assert.equal(new Set(list.map((k) => JSON.stringify({ ...W[k].passive, name: 0, text: 0 }))).size, 5, 'five different ones'); list.forEach((k) => { assert.equal(!!W[k].near, list === D.own.near); assert.equal(!!W[k].shot, !W[k].near); }); }
});
test('own hero: what a weapon promises for every third hit happens, near or far', () => {
  for (const weapon of WEAPONS.filter((k) => D.own.weapons[k].passive.every)) {
    const m = S.create({ seed: 3, heroes: [{ mix: { ...MIX, weapon }, team: 0, job: 'top', name: 'A' }, { kind: 'badang', team: 1, job: 'top', name: 'B' }] }), [a, b] = m.heroes, P = D.own.weapons[weapon].passive, blows = []; m.nextWave = 1e9; m.towers.forEach((t) => { t.cd = 1e9; });
    Object.assign(a, { x: 760, y: 480 }); Object.assign(b, { x: 780, y: 480 }); S.fill(m); b.max = b.hp = 1e6; b.hurtT = 0;
    for (let i = 0; i < 400 && blows.length < 6; i++) { b.hp = 1e6; b.effects = b.effects.filter((f) => f.kind !== 'slow'); S.step(m, [{ x: 0, y: 0, attack: true, target: b.id }], dt); if (b.hp < 1e6) blows.push({ harm: 1e6 - b.hp, slow: !!S.effect(b, 'slow') }); }
    assert.equal(blows.length, 6, weapon); if (P.slow) assert.deepEqual(blows.map((q) => q.slow), [false, false, true, false, false, true], weapon); else assert.ok(blows[2].harm > blows[0].harm * 1.2 && blows[5].harm > blows[4].harm * 1.2, weapon);
  }
});
test('own hero: melee is stronger face to face, whatever the two weapons, and whoever shoots reaches much further', () => {
  for (const lv of [1, 7]) for (const near of D.own.near) for (const far of D.own.far) {
    const mix = (weapon) => ({ ...MIX, weapon, cat: 'power' }), m = S.create({ seed: 3, heroes: [{ mix: mix(near), team: 0, job: 'top', name: 'A' }, { mix: mix(far), team: 1, job: 'top', name: 'B' }] }), [a, b] = m.heroes; m.nextWave = 1e9; m.towers.forEach((t) => { t.cd = 1e9; });
    [a, b].forEach((h, i) => { level(m, h, lv); Object.assign(h, { x: 760 + i * 20, y: 480, hp: h.max }); }); S.fill(m); assert.ok(S.range(b) > S.range(a) + 40);
    for (let i = 0; i < 40 / dt && a.hp > 0 && b.hp > 0; i++) S.step(m, [{ x: 0, y: 0, attack: true, target: b.id }, { x: 0, y: 0, attack: true, target: a.id }], dt);
    assert.ok(b.hp <= 0 && a.hp > a.max * 0.15, `${near} against ${far}, level ${lv}: ${Math.round(a.hp)} and ${Math.round(b.hp)}`);
  }
});
test('own hero: no mix reaches further than a tower, and none is far stronger or weaker on paper', () => {
  let n = 0, low = 9e9, high = 0;
  everyMix((mix) => { const s = Own.spec(mix); n++; assert.ok(s.range <= 105, Own.id(mix)); assert.ok([...s.hp, ...s.power, ...s.def, s.speed, s.rate].every((v) => Number.isFinite(v) && v > 0)); low = Math.min(low, s.hp[0]); high = Math.max(high, s.hp[0]); Object.values(Own.bars(mix)).forEach((v) => assert.ok(v > 0 && v <= 1)); });
  assert.equal(n, 50 * D.order.length); assert.ok(low > 420, 'least health ' + low); assert.ok(high < 1180, 'most health ' + high);
});
test('own hero: in a match it has its own skills, and Bangkit makes its category grow', () => {
  const m = S.create({ seed: 5, heroes: [{ kind: 'pelita', mix: MIX, team: 0, job: 'top', name: 'A', aura: 'flame' }, { kind: 'badang', team: 1, job: 'top', name: 'B', aura: 'nonsense' }] }), h = m.heroes[0]; m.nextWave = 1e9; m.towers.forEach((t) => { t.cd = 1e9; });
  assert.equal(h.kind, 'wira_panah_7', 'its own pictures, whatever else was said'); assert.equal(h.look, 'flame'); assert.equal(m.heroes[1].look, 'crown'); assert.ok(!m.heroes[1].mix);
  assert.equal(LC.MobaRise.cat(h), 'defence'); const was = S.defence(m, h), hp = h.max; h.rises = 2; near(S.defence(m, h) - was, D.rise.gifts.defence.gives.def * 2, 1e-6); assert.equal(h.max, hp); h.rises = 0;
  level(m, h, 6); Object.assign(h, { x: 700, y: 480, fx: 1, fy: 0 }); Object.assign(m.heroes[1], { x: 740, y: 480 }); S.fill(m);
  const used = seen(m, 0.4, [{ x: 0, y: 0, cast: { slot: 2, ax: 0.3, ay: 0 } }]); assert.ok(h.cds[2] > 0, 'Badang\'s ultimate'); near(h.cds[2], S.spec(h).skills[2].cd, 1.5); assert.ok(used.length);
});
test('own hero: every team still has five people, nobody else looks like it, and every bot has an aura', () => {
  const looks = new Set();
  for (let seed = 1; seed < 200; seed++) {
    const mix = { ...MIX, weapon: WEAPONS[seed % 10], look: seed % 68 }, l = MobaBots.lineup('badang', D.jobOrder[seed % 5], seed, mix), mine = l.filter((h) => h.team === 0);
    assert.equal(l.length, 10); assert.deepEqual(plain(l[0].mix), mix); assert.equal(new Set(mine.map((h) => h.kind)).size, 5); assert.equal(l[0].kind, Own.kind(mix)); assert.ok(l.slice(1).every((h) => !h.mix && D.rise.styleOrder.includes(h.aura))); l.slice(1).forEach((h) => looks.add(h.aura));
  }
  assert.equal(looks.size, 6);
  const five = MobaBots.roster([0, 1, 2, 3, 4].map((i) => ({ kind: 'badang', mix: MIX, team: 0, job: D.jobOrder[i], name: 'P' + i })), 9); assert.equal(five.filter((h) => h.team === 0 && h.mix).length, 5, 'five of the same are allowed');
});
test('own hero: fights with sixty random mixes break nothing', () => {
  let kos = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const q = { rng: seed * 991 }, any = () => D.order[Math.floor(S.random(q) * D.order.length)], mixes = Array.from({ length: 10 }, (_, i) => ({ look: i, weapon: WEAPONS[(seed + i) % 10], skills: [any(), any(), any()], cat: D.own.catOrder[Math.floor(S.random(q) * 5)] }));
    const m = S.create({ seed, heroes: mixes.map((mix, i) => ({ mix, team: i % 2, job: D.jobOrder[i >> 1], name: 'P' + i, bot: true })) }), inputs = []; m.heroes.forEach((h) => level(m, h, 6));
    for (let i = 0; i < 150 / dt && m.phase === 'play'; i++) { MobaBots.fill(m, inputs, 'hard'); S.step(m, inputs, dt); }
    assert.ok(m.heroes.every((h) => Number.isFinite(h.x + h.y + h.hp + h.manik + h.xp) && h.hp <= h.max + 1), 'seed ' + seed); kos += m.heroes.reduce((n, h) => n + (h.kos || 0), 0);
  }
  assert.ok(kos >= 6, 'they knock each other out: ' + kos);   // in all six together: in 150 s of one match it can be nobody
});
test('no more than 5 s of events are kept, and ids only rise', () => {
  const m = bots(3, 120); assert.ok(m.events.length < 200); m.events.forEach((e, i) => { if (i) assert.ok(e.id > m.events[i - 1].id); });
});
test('three whole matches end properly', () => {
  for (const seed of [21, 22, 23]) { const m = bots(seed, 2400); assert.equal(m.phase, 'done'); assert.equal(m.reason, 'core'); assert.deepEqual(plain(m.towers.filter((t) => t.tier === 'core').map((t) => t.hp > 0)), [m.winner === 0, m.winner === 1], 'only a fallen Tiang Seri ends a match'); assert.ok(m.t >= 300, `over at ${m.t}`); assert.ok(m.heroes.every((h) => Number.isFinite(h.x + h.y + h.hp + h.xp + h.manik) && !M.blocked(h.x, h.y, 7.9))); }
});

// ------------------------------------------------------------------ MVP badges (moba-badges.js), with a storage of their own
function badges(kept) {
  const box = { 'littleCreature.mvp': kept }, L = { MobaData: D, MobaStore: { load: () => ({ played: 9, won: 4 }) } };
  runInNewContext(readFileSync(new URL('../src/moba-badges.js', import.meta.url), 'utf8'), { window: { LC: L }, console, localStorage: { getItem: (k) => box[k] ?? null, setItem: (k, v) => { box[k] = String(v); } } });
  return Object.assign(L.MobaBadges, { play: (q) => { L.MobaBadges.begin(); return L.MobaBadges.end({ mvp: true, kind: 'badang', falls: 2, most: 0, level: 'normal', friends: false, ...q }); } });
}
test('MVP badges: the medal goes up at 1, 5, 15, 35 and 75, and says how many more', () => {
  const B = badges(); assert.deepEqual([0, 1, 4, 5, 14, 15, 34, 35, 74, 75, 9000].map(B.rank), [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  assert.equal(B.next(0).need, 1); assert.equal(B.next(5).name, 'Gold'); assert.equal(B.next(17).need, 18); assert.equal(B.next(75), null);
  const ups = []; for (let i = 1; i <= 16; i++) { const q = B.play({ kind: 'pelita' }); assert.equal(q.n, i); if (q.up) ups.push(i); } assert.deepEqual(ups, [1, 5, 15]);
});
test('MVP badges: each special one for what it says, and only once', () => {
  const only = (q) => plain(badges().play(q).fresh); assert.deepEqual(only({}), []); assert.deepEqual(only({ friends: true }), ['friends']); assert.deepEqual(only({ level: 'hard' }), ['hard']); assert.deepEqual(only({ falls: 0 }), ['safe']); assert.deepEqual(only({ most: 4 }), []); assert.deepEqual(only({ most: 5 }), ['sweep']);
  const B = badges(); assert.deepEqual(plain(B.play({ falls: 0 }).fresh), ['safe']); assert.deepEqual(plain(B.play({ falls: 0 }).fresh), []); assert.deepEqual(plain(B.play({}).fresh), ['run']); assert.equal(B.read().wear, 'safe', 'the first one is worn');
  const E = badges(); D.order.forEach((k, i) => { const f = plain(E.play({ kind: k }).fresh); assert.equal(f.includes('eight'), i === 7, k); }); assert.equal(badges().play({ kind: 'wira_keris_3' }).n, 1); const O = badges(); O.play({ kind: 'wira_keris_3' }); assert.equal(O.card().h, 'own');
});
test('MVP badges: nothing for whoever is not the best, and a run ends there or by leaving', () => {
  const B = badges(); assert.equal(B.play({ mvp: false, level: 'hard', falls: 0, most: 5, friends: true }), null); assert.equal(B.card().n, 0); assert.equal(B.card().b.length, 0);
  B.play({}); B.play({}); B.play({ mvp: false }); assert.deepEqual(plain(B.play({}).fresh), []); assert.equal(B.read().run, 1);
  B.play({}); B.begin(); assert.deepEqual(plain(B.play({}).fresh), [], 'left one: from the start again'); B.play({}); B.begin(); B.drop(); assert.deepEqual(plain(B.play({}).fresh), ['run'], 'a match that nobody can finish breaks nothing');
});
test('MVP badges: you wear only what you have, and what others send is made safe', () => {
  const B = badges(); B.play({ falls: 0, level: 'hard' }); assert.equal(B.wear('eight'), false); assert.equal(B.wear('safe'), true); assert.equal(B.card().s, 'safe');
  assert.equal(B.clean(null), null); assert.equal(B.clean('x'), null); assert.deepEqual(plain(B.clean({ n: 'abc', b: ['safe'], s: 'safe' })), { n: 0, f: 0, p: 0, w: 0, r: 0, b: [], s: '', h: '', k: 0, l: 0 });
  const q = B.clean({ n: 3, f: 99, p: 1, w: 77, r: 50, b: ['safe', '__proto__', 'safe', '<b>'], s: 'constructor', h: '__proto__', k: 9, l: 5, x: 'more' }); assert.deepEqual(plain(q), { n: 3, f: 3, p: 3, w: 3, r: 3, b: ['safe'], s: '', h: '', k: 0, l: 0 });
  for (const junk of ['x', '[]', '5', '{"v":2,"n":9}', '{"v":1,"n":-4,"by":{"__proto__":3,"badang":"9e99"},"got":"safe","wear":"toString"}']) { const J = badges(junk); assert.equal(J.card().n, 0, junk); assert.equal(J.play({}).n, 1, junk); }
  assert.equal(B.clean({ n: 1e12 }).n, 99999); assert.deepEqual(plain(B.clean(plain(B.card()))), plain(B.card()), 'the same after the way over the line');
});

// ------------------------------------------------------------------ what a blow breaks into
test('blows: every hero, weapon and ultimate has its own pieces and petals, and no two heroes share them', () => {
  const L = { MobaUltra: {}, MobaScene: function () {} }, box = { window: { LC: L }, console };
  for (const f of ['moba-art-slash.js', 'scenes/MobaSlash.js']) runInNewContext(readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), box);
  const A = L.MobaSlashArt, ults = L.MobaSlash.ults, looks = new Set();
  for (const k of D.order) { assert.ok(A.bits[k], `${k} has no pieces`); looks.add(JSON.stringify(A.bits[k])); const id = D.heroes[k].skills[2].id; for (const b of id === 'empat' ? [0, 1, 2, 3].map((i) => id + i) : [id]) assert.ok(A.blooms[b], `${b} has no petals`); assert.ok(ults[id], `${id} never opens`); }
  assert.equal(looks.size, D.order.length);
  for (const f of D.heroes.sekawan.friends) { assert.ok(A.bits[f.key], `${f.key} has no pieces`); looks.add(JSON.stringify(A.bits[f.key])); } assert.equal(looks.size, D.order.length + 3, 'each of the three friends too');
  for (const w of Object.keys(D.own.weapons)) assert.ok(A.bits[A.like['wira_' + w]], `${w} has no pieces`);
  assert.ok(A.bits[A.like.rimau]); for (const [k, v] of Object.entries(A.like)) assert.ok(A.bits[v], `${k} is like ${v}, which has no pieces`);
});

console.log(`Lima Pendekar: ${checks} checks passed (map, damage, towers and their powers, Laskar Perkasa, rewards, skills, bushes, camps, items, battle spells, pings, defending the Tiang Seri, best players, MVP badges, highlights, day and night, own heroes, Sang Murai, bad input, endings, same seed same match).`);
