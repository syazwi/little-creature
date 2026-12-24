// Lima Pendekar: the rules. Usage: node tools/test-moba.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const LC = {};
for (const file of ['moba-data.js', 'moba-map.js', 'moba-sim.js', 'moba-bots.js']) {
  runInNewContext(readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8'), { window: { LC } });
}
const { Moba: S, MobaBots, MobaData: D, MobaMap: M } = LC, dt = D.step;
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what || 'value'}: ${a} is not within ${by} of ${b}`);
const plain = (v) => JSON.parse(JSON.stringify(v));
let checks = 0;
function test(name, run) { try { run(); checks++; } catch (e) { e.message = `${name}: ${e.message}`; throw e; } }

// a match with the given heroes. quiet: no laskar, and towers do not shoot
function match(kinds, { quiet = true, seed = 7 } = {}) {
  const m = S.create({ seed, heroes: kinds.map(([kind, team, x, y], i) => ({ kind, team, job: 'mid', name: `H${i}` })) });
  kinds.forEach(([, , x, y], i) => { if (x !== undefined) Object.assign(m.heroes[i], { x, y }); });
  if (quiet) { m.nextWave = 1e9; m.towers.forEach((t) => { t.cd = 1e9; }); }
  S.fill(m);
  return m;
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
  for (const k of D.order) { const h = D.heroes[k]; if (h.hp) for (const r of [h.range, ...h.skills.map((s) => s.range || 0)]) assert.ok(r <= 120, `${k} reaches ${r}`); }
  for (const t of Object.values(D.towers)) assert.ok(t.range <= 120);
});

// ------------------------------------------------------------------ the same match twice
const five = () => [0, 1].flatMap((team) => D.jobOrder.map((job, i) => ({ kind: ['badang', 'lampai', 'belalang', 'badang', 'lampai'][i], team, job, bot: true })));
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
  const weak = laskar(m, 1, 780, 480, { hp: 30 }), full = laskar(m, 1, 790, 480);
  assert.equal(S.pickTarget(m, a), c, 'the hero with the least health');
  a.lock = b.id; assert.equal(S.pickTarget(m, a), b, 'the locked one'); a.lock = 0;
  b.x = c.x = 1500; S.fill(m);
  assert.equal(S.pickTarget(m, a), weak, 'the laskar this blow finishes');
  weak.hp = 0; S.fill(m); assert.equal(S.pickTarget(m, a), full);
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
test('inner towers and the core wait their turn, and heroes alone do 35%', () => {
  const m = match([['badang', 0, 1040, 470]]), a = m.heroes[0], get = (tier, lane) => m.towers.find((o) => o.team === 1 && o.tier === tier && (tier === 'core' || o.lane === lane));
  const outer = get('outer', 1), inner = get('inner', 1), core = get('core');
  assert.equal(S.hurt(m, inner, 100, a, 'attack'), 0); assert.equal(S.hurt(m, core, 100, a, 'attack'), 0);
  near(S.hurt(m, outer, 100, a, 'attack'), 35 * 100 / 140, 0.01, 'alone');
  outer.escort = true; near(S.hurt(m, outer, 100, a, 'attack'), 100 * 100 / 140, 0.01, 'with laskar');
  const before = a.manik;
  S.hurt(m, outer, 1e6, a, 'attack');
  assert.equal(a.manik - before, D.towerPay); assert.equal(a.razed, 1);
  assert.equal(S.hurt(m, core, 100, a, 'attack'), 0);
  assert.ok(S.hurt(m, inner, 1e6, a, 'attack') > 0);
  S.hurt(m, core, 1e6, a, 'attack');
  assert.equal(m.phase, 'done'); assert.equal(m.winner, 0); assert.equal(m.reason, 'core');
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
  const fell = (by, helper) => { v.hp = v.max; const was = [a.manik, b.manik]; if (helper) S.hurt(m, v, 5, helper, 'attack'); S.hurt(m, v, 1e5, by, 'attack'); return [a.manik - was[0], b.manik - was[1]]; };
  const gives = (got, want) => got.forEach((g, i) => near(g, want[i], 0.01, 'manik'));
  gives(fell(a, b), [200, 200]); assert.equal(b.helps, 1); near(a.xp, b.xp, 0.01, 'experience is split evenly');
  v.hurtBy = {}; gives(fell(a), [400 * 0.75, 0]);
  v.hurtBy = {}; gives(fell(a), [400 * 0.5, 0]);
  v.hurtBy = {}; gives(fell(a), [400 * 0.5, 0]);
  assert.equal(a.streak, 4);
  const had = v.manik; a.hp = a.max; S.hurt(m, a, 1e5, v, 'attack');
  near(v.manik - had, 500, 0.01, 'ending a streak pays 100 more'); assert.equal(a.streak, 0); assert.equal(v.slump, 0);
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
test('coming back after 4 + 1.6 x level seconds, at the fountain', () => {
  const m = match([['badang', 0, 800, 480], ['lampai', 1]]), h = m.heroes[0];
  S.hurt(m, h, 1e5, m.heroes[1], 'attack');
  run(m, 5.5); assert.equal(h.hp, 0); run(m, 0.2); assert.equal(h.hp, h.max); assert.ok(h.x < 70);
});
test('recall: 4 s standing still; moving or being hit ends it', () => {
  const m = match([['badang', 0, 800, 480], ['lampai', 1]]), h = m.heroes[0];
  once(m, 0, { recall: true }); run(m, 2); assert.ok(h.recall > 1.9); once(m, 0, { x: 1 }); assert.equal(h.recall, 0);
  once(m, 0, { recall: true }); run(m, 1); S.hurt(m, h, 5, m.heroes[1], 'attack'); assert.equal(h.recall, 0);
  once(m, 0, { recall: true }); run(m, 4.1); assert.ok(h.x < 70, 'home again');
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
test('skills: a stun breaks Angkat Bumi, and Bahu Besi cannot be slowed', () => {
  const m = match([['badang', 0, 800, 480], ['badang', 1, 840, 480]]), [a, b] = m.heroes; level(m, a, 4);
  once(m, 0, { cast: { slot: 2, ax: 0, ay: 0 } }); assert.ok(a.root > 0);
  once(m, 1, { cast: { slot: 0, ax: -1, ay: 0 } }); run(m, 0.8); assert.equal(b.hp, b.max, 'the slam never landed');
  const n = match([['lampai', 0, 800, 480], ['badang', 1, 840, 480]]); level(n, n.heroes[1], 2);
  once(n, 1, { cast: { slot: 1, ax: 0, ay: 0 } }); near(n.heroes[1].shield, 145, 0.01); once(n, 0, { cast: { slot: 0, ax: 1, ay: 0 } });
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

// ------------------------------------------------------------------ rubbish from outside
test('bad input changes nothing and throws nothing', () => {
  const rubbish = [null, undefined, 5, 'go', [], {}, { x: NaN, y: Infinity }, { x: '1', y: {} }, { x: NaN, cast: { slot: NaN, ax: NaN } }, { cast: { slot: 9 } }, { cast: { slot: '0' } }, { cast: 'x' },
    { cast: { slot: -1 } }, { attack: 'yes' }, { target: 1e99 }, { target: -4 }, { target: 'a' }, { recall: 1 }, { buy: 'crown' }, { spell: true }];
  const clean = run(match([['badang', 0, 800, 480], ['lampai', 1, 860, 480]]), 1), want = JSON.stringify(clean);
  for (const r of rubbish) assert.ok(JSON.stringify(run(match([['badang', 0, 800, 480], ['lampai', 1, 860, 480]]), 1, [r, r])) === want, `changed by ${JSON.stringify(r)}`);
  const m = match([['badang', 0, 800, 480], ['lampai', 1]]); run(m, 1, [{ x: 1e9, y: 0 }]); near(m.heroes[0].x - 800, 76, 3, 'nobody runs faster');
  const n = match([['belalang', 0, 800, 480]]); once(n, 0, { cast: { slot: 0, ax: NaN, ay: 1e9 } }); assert.ok(n.shots.every((s) => Number.isFinite(s.tx + s.ty)));
  assert.ok(S.create().heroes.length === 0); assert.equal(S.create({ heroes: [{ kind: 'dragon', team: 7, job: 'king', name: 12 }] }).heroes[0].kind, 'badang');
});

// ------------------------------------------------------------------ laskar, dusk and the endings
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
test('last dusk at 10:00', () => {
  const m = match([]); m.t = 599.98; const t = m.towers[0], was = S.defence(m, t); run(m, 0.1);
  assert.ok(m.dusk); assert.equal(S.defence(m, t), was / 2); assert.ok(m.events.some((e) => e.type === 'dusk'));
});
test('time up: towers, then knockouts, then core health, then a draw', () => {
  const end = (change) => { const m = match([['badang', 0], ['badang', 1]]); change(m); m.t = 779.98; run(m, 0.1); assert.equal(m.phase, 'done'); return [m.winner, m.reason]; };
  const core = (m, team) => m.towers.find((t) => t.team === team && t.tier === 'core');
  assert.deepEqual(end((m) => { m.towers[0].hp = 0; m.heroes[0].kos = 9; }), [1, 'towers']);
  assert.deepEqual(end((m) => { m.heroes[0].kos = 2; m.heroes[1].kos = 1; core(m, 0).hp = 5; }), [0, 'knockouts']);
  assert.deepEqual(end((m) => { core(m, 0).hp = 900; }), [1, 'health']);
  assert.deepEqual(end(() => {}), [-1, 'draw']);
});
test('no more than 5 s of events are kept, and ids only rise', () => {
  const m = bots(3, 120); assert.ok(m.events.length < 200); m.events.forEach((e, i) => { if (i) assert.ok(e.id > m.events[i - 1].id); });
});
test('three whole matches end properly', () => {
  for (const seed of [21, 22, 23]) { const m = bots(seed, 800); assert.equal(m.phase, 'done'); assert.ok(m.reason); assert.ok(m.t >= 300, `over at ${m.t}`); assert.ok(m.heroes.every((h) => Number.isFinite(h.x + h.y + h.hp + h.xp + h.manik) && !M.blocked(h.x, h.y, 7.9))); }
});

console.log(`Lima Pendekar: ${checks} checks passed (map, damage, towers, rewards, skills, bad input, endings, same seed same match).`);
