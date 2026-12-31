// Lima Pendekar: the rules of the Commanders. Usage: node tools/test-moba-command.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const LC = {};
for (const file of ['moba-data.js', 'moba-own.js', 'moba-map.js', 'moba-command.js', 'moba-crowd.js', 'moba-night.js', 'moba-rise.js', 'moba-sim.js', 'moba-bots.js', 'moba-command-bot.js']) runInNewContext(readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8'), { window: { LC } });
const { Moba: S, MobaBots, MobaCommand: C, MobaData: D, MobaMap: M } = LC, Q = D.command, dt = D.step;
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what || 'value'}: ${a} is not within ${by} of ${b}`);
const plain = (v) => JSON.parse(JSON.stringify(v));
let checks = 0;
function test(name, run) { try { run(); checks++; } catch (e) { console.error(`FAILED: ${name}`); throw e; } }

// a quiet match with two Commanders who are people: no laskar, no monsters, and the old towers do not shoot
function match(kinds = [], { quiet = true, seed = 7, bekal = 5000 } = {}) {
  const m = S.create({ seed, heroes: kinds.map(([kind, team], i) => ({ kind, team, job: 'mid', name: `H${i}` })), leaders: [{ name: 'Ana', bot: false }, { name: 'Budi', bot: false }] });
  kinds.forEach(([, , x, y], i) => { if (x !== undefined) Object.assign(m.heroes[i], { x, y }); });
  if (quiet) { m.nextWave = 1e9; m.towers.forEach((t) => { t.cd = 1e9; }); m.camps.forEach((b) => { b.back = 1e9; }); }
  m.leaders.forEach((l) => { l.bekal = bekal; }); S.fill(m);
  return m;
}
const run = (m, seconds, each) => { for (let i = 0; i < Math.round(seconds / dt) && m.phase === 'play'; i++) { S.step(m, [], dt); m.laskar.forEach((l) => { if (l.at) [l.x, l.y] = l.at; }); if (each) each(m); } return m; };
const give = (m, o, team = 0) => { const orders = [null, null]; orders[team] = o; S.step(m, [], dt, orders); };   // one order, one step
// at: it stays on its spot. Without it (more: { at: null }) it walks and fights
const laskar = (m, team, x, y, more) => { const l = { at: [x, y], id: ++m.lastId, type: 'laskar', team, kind: 'spear', lane: 1, x, y, fx: 1, hp: 320, max: 320, power: 14, act: 'walk', actT: 0, cd: 1e9, wind: 0, target: 0, side: 0, effects: [], hurtT: -99, ...more }; m.laskar.push(l); S.fill(m); return l; };
const said = (m, type) => m.events.filter((e) => e.type === type);
const tower = (m, team, tier, lane) => m.towers.find((t) => t.team === team && t.tier === tier && (tier === 'core' || t.lane === lane));

test('the places: nine a team, mirrored, on open ground, beside a lane and not in it', () => {
  const m = match(); assert.equal(m.posts.length, 18); assert.equal(m.leaders.length, 2);
  m.posts.forEach((p, i) => {
    assert.equal(p.id, C.POST + i); assert.equal(p.lane, Math.floor(p.place / 3)); assert.ok(!M.blocked(p.x, p.y, 9), `place ${p.place} is in a wall`);
    const off = M.along(p.lane, p.x, p.y).off; assert.ok(off > 20 && off < 60, `place ${p.place} is ${off.toFixed(0)} from its lane`);
    m.towers.forEach((t) => assert.ok(Math.hypot(t.x - p.x, t.y - p.y) > 40, 'on a tower')); m.camps.forEach((c) => assert.ok(Math.hypot(c.x - p.x, c.y - p.y) > 40, 'on a camp'));
  });
  for (let n = 0; n < 9; n++) { const a = C.post(m, 0, n), b = C.post(m, 1, n); assert.equal(a.x + b.x, 1600); assert.equal(a.y, b.y); }
  const ids = [...m.heroes, ...m.towers, ...m.posts, ...m.leaders].map((e) => e.id); assert.equal(new Set(ids).size, ids.length); assert.ok(m.lastId >= Math.max(...ids));
});
test('without Commanders there are none, and the towers keep their health', () => {
  const m = S.create({ seed: 1, heroes: [] }); assert.equal(m.leaders.length, 0); assert.equal(m.posts.length, 0); assert.equal(m.towers[0].max, D.towers[m.towers[0].tier].hp);
  const n = match(); n.towers.forEach((t) => assert.equal(t.max, Math.round(D.towers[t.tier].hp * Q.old)));
});
test('building: it costs, takes a moment, and shoots', () => {
  const m = match([], { bekal: 100 }), L = m.leaders[0], p = C.post(m, 0, 4); m.t = 0;
  give(m, { do: 'build', place: 4, kind: 'lela' }); assert.equal(p.hp, 0, 'too dear'); assert.equal(L.bekal, 100);
  give(m, { do: 'build', place: 4, kind: 'damak' }); assert.equal(p.kind, 'damak'); assert.equal(p.hp, Q.health[0]); assert.equal(L.bekal, 0); assert.equal(L.built, 1);
  const e = said(m, 'order')[0]; assert.deepEqual([e.team, e.do, e.kind, e.lane, e.on], [0, 'build', 'damak', 1, p.id]);
  const foe = laskar(m, 1, p.x + 40, p.y - 30); run(m, Q.build - 0.2); assert.equal(foe.hp, 320, 'not ready yet'); run(m, 1.5); assert.ok(foe.hp < 320);
  give(m, { do: 'build', place: 4, kind: 'damak' }); assert.equal(p.level, 1, 'taken');
});
test('income: from 0:15 on, more for a team that is behind, and for laskar on your own half', () => {
  const m = match([], { bekal: 0 }), L = m.leaders[0]; run(m, Q.from - 0.1); assert.equal(L.bekal, 0); const was = m.t; run(m, 10); near(L.bekal, (m.t - Math.max(Q.from, was)) * Q.income, 0.3);
  const b = match([], { bekal: 0 }); b.t = 60; tower(b, 0, 'outer', 0).hp = 0; tower(b, 0, 'outer', 1).hp = 0; run(b, 1); const from = b.leaders[0].bekal, other = b.leaders[1].bekal; run(b, 10); assert.ok(b.leaders[0].bekal - from > (b.leaders[1].bekal - other) + 5, 'behind gets more');
  const c = match([['badang', 0, 300, 480]], { bekal: 0 }); c.t = 0;
  for (const [x, pays] of [[340, 1], [1200, 0]]) { const l = laskar(c, 1, x, 480), before = c.leaders[0].bekal; S.hurt(c, l, 9999, c.heroes[0], 'attack'); assert.equal(c.leaders[0].bekal - before, pays * Q.pay.laskar); }
  assert.equal(c.leaders[0].stopped, 1);
});
test('levels: one at a time, and each is better', () => {
  const m = match(), p = C.post(m, 0, 1), L = m.leaders[0]; give(m, { do: 'build', place: 1, kind: 'lela' });
  give(m, { do: 'raise', place: 1, level: 3 }); assert.equal(p.level, 1, 'not two at once'); p.hp -= 200;
  const was = L.bekal; give(m, { do: 'raise', place: 1, level: 2 }); assert.equal(p.level, 2); assert.equal(p.max, Q.health[1]); assert.equal(p.hp, Q.health[1] - 200, 'what was lost stays lost'); near(was - L.bekal, C.price('lela', 2), 0.2);
  give(m, { do: 'raise', place: 1, level: 2 }); assert.equal(p.level, 2, 'the same order twice does it once');
  give(m, { do: 'raise', place: 1, level: 3 }); give(m, { do: 'raise', place: 1, level: 4 }); assert.equal(p.level, 3);
  for (const k of Q.kindOrder) { const a = Q.kinds[k].harm || Q.kinds[k].beat || Q.kinds[k].heal; assert.ok(a[0] < a[1] && a[1] < a[2]); assert.ok(C.price(k, 1) + C.price(k, 2) + C.price(k, 3) <= 500); }
});
test('selling gives part of it back, and the place is free at once', () => {
  const m = match(), p = C.post(m, 0, 0), L = m.leaders[0]; give(m, { do: 'build', place: 0, kind: 'damak' }); const was = L.bekal; give(m, { do: 'sell', place: 0 }); assert.equal(p.hp, 0); near(L.bekal - was, 100 * D.sellBack, 0.2); assert.equal(C.refuse(m, L, { do: 'build', place: 0, kind: 'lela' }), '');
  give(m, { do: 'build', place: 0, kind: 'damak' }); p.hp = 1; const low = L.bekal; give(m, { do: 'sell', place: 0 }); assert.ok(L.bekal - low < 100 * D.sellBack * 0.6, 'a wreck is worth less');
});
test('the four kinds: quick darts, a crowd, a net, a drum', () => {
  const shots = (kind) => { const m = match(), p = C.post(m, 0, 4), list = [0, 10, 20].map((d) => laskar(m, 1, p.x + 40 + d, p.y - 34, { hp: 9999, max: 9999 })); give(m, { do: 'build', place: 4, kind }); run(m, 6); return [m, list]; };
  const [, one] = shots('damak'); assert.equal(one.filter((l) => l.hp < 9999).length, 1);
  const [, all] = shots('lela'); assert.equal(all.filter((l) => l.hp < 9999).length, 3);
  const [, net] = shots('jaring'); assert.ok(net.some((l) => l.effects.some((e) => e.kind === 'slow')));
  const m = match(), p = C.post(m, 0, 4), t = tower(m, 0, 'outer', 1), inn = tower(m, 0, 'inner', 1); give(m, { do: 'sell', place: 3 }); give(m, { do: 'build', place: 4, kind: 'kentung' }); run(m, 3); near(t.beat, Q.kinds.kentung.beat[0], 1e-9); near(inn.beat, Q.kinds.kentung.beat[0], 1e-9); assert.equal(tower(m, 1, 'outer', 1).beat, 0);
  give(m, { do: 'build', place: 3, kind: 'kentung' }); run(m, 3); near(t.beat, Q.kinds.kentung.beat[0], 1e-9, 'two drums do not add up'); assert.equal(p.beat, 0, 'a drum does not help itself');
});
test('a built tower goes for the one who came furthest, laskar before heroes, and never for someone hidden', () => {
  const m = match([['badang', 1]]), p = C.post(m, 0, 4), h = m.heroes[0]; Object.assign(h, { x: p.x - 30, y: p.y - 40 }); give(m, { do: 'build', place: 4, kind: 'damak' });
  const a = laskar(m, 1, p.x + 50, p.y - 30, { hp: 9999, max: 9999 }), b = laskar(m, 1, p.x - 10, p.y - 30, { hp: 9999, max: 9999 }); run(m, 3); assert.ok(b.hp < 9999); assert.equal(a.hp, 9999); assert.equal(h.hp, h.max);
});
test('heroes feel less of it than laskar', () => {
  const m = match([['badang', 1]]), p = C.post(m, 0, 4), h = m.heroes[0]; give(m, { do: 'build', place: 4, kind: 'lela' }); run(m, 2); Object.assign(h, { x: p.x + 40, y: p.y - 30 }); S.fill(m); h.hp = h.max; let least = h.hp; run(m, 3, () => { Object.assign(h, { x: p.x + 40, y: p.y - 30 }); least = Math.min(least, h.hp); });
  assert.ok(h.max - least > 0 && h.max - least < Q.kinds.lela.harm[0] * Q.heroes * 2 + 1, `${h.max - least}`);
});
test('built towers can be broken: manik for the hero, rubble for 30 s, and laskar hit them hard', () => {
  const m = match([['badang', 0, 1100, 480]]), p = C.post(m, 1, 5), h = m.heroes[0]; m.t = 30; give(m, { do: 'build', place: 5, kind: 'damak' }, 1); assert.equal(p.hp, Q.health[0]); const was = h.manik; S.hurt(m, p, 99999, h, 'attack');
  assert.equal(p.hp, 0); assert.equal(p.kind, ''); near(h.manik - was, Q.wreck, 0.01); const e = said(m, 'post')[0]; assert.deepEqual([e.post, e.team, e.kind, e.by], [p.id, 1, 'damak', h.id]);
  assert.equal(C.refuse(m, m.leaders[1], { do: 'build', place: 5, kind: 'damak' }), 'wait'); m.t = p.free; assert.equal(C.refuse(m, m.leaders[1], { do: 'build', place: 5, kind: 'damak' }), '');
});
test('laskar stop to break a built tower in their way', () => {
  const m = match(), p = C.post(m, 0, 5); give(m, { do: 'build', place: 5, kind: 'kentung' }); const l = laskar(m, 1, p.x + 60, p.y - 30, { at: null, cd: 0, hp: 9999, max: 9999, lane: p.lane }); run(m, 12); assert.ok(p.hp < p.max, 'nobody touched it'); assert.ok(l.hp > 0);
});
test('better old towers: one way each, twice, and not Jauh for the Tiang Seri', () => {
  const m = match(), L = m.leaders[0], t = tower(m, 0, 'outer', 1), core = tower(m, 0, 'core'), max = t.max, reach = C.range(t);
  give(m, { do: 'better', id: t.id, kind: 'kukuh', level: 1 }); near(t.max, max * 1.25, 1); near(t.hp, t.max, 1); assert.equal(C.refuse(m, L, { do: 'better', id: t.id, kind: 'garang', level: 2 }), 'no');
  give(m, { do: 'better', id: t.id, kind: 'kukuh', level: 2 }); near(t.max, max * 1.5, 1); assert.equal(C.refuse(m, L, { do: 'better', id: t.id, kind: 'kukuh', level: 3 }), 'no');
  const o = tower(m, 0, 'outer', 0); give(m, { do: 'better', id: o.id, kind: 'jauh', level: 1 }); assert.equal(C.range(o), reach + 15); assert.equal(C.refuse(m, L, { do: 'better', id: core.id, kind: 'jauh', level: 1 }), 'no'); assert.equal(C.refuse(m, L, { do: 'better', id: core.id, kind: 'garang', level: 1 }), '');
  assert.equal(C.refuse(m, L, { do: 'better', id: tower(m, 1, 'outer', 0).id, kind: 'kukuh', level: 1 }), 'no', 'not the enemy\'s');
});
test('repair: the villagers run there first, then 30% in 5 s, again after 45 s, and never after last dusk', () => {
  const m = match(), L = m.leaders[0], t = tower(m, 0, 'outer', 2); assert.equal(C.refuse(m, L, { do: 'repair', id: t.id }), 'no', 'nothing to repair'); t.hp = 200; give(m, { do: 'repair', id: t.id }); const way = C.route(t).time; assert.ok(way > 1 && way < 8, `${way} s on the road`); run(m, way - 0.2); assert.equal(t.hp, 200, 'nothing before they are there'); run(m, 0.2 + Q.repair.last / 2); assert.ok(t.hp > 200 + t.max * 0.1 && t.hp < 200 + t.max * 0.2, 'half done'); run(m, Q.repair.last / 2 + 0.2); near(t.hp, 200 + t.max * Q.repair.part, 2); near(L.fixed, t.max * Q.repair.part, 2);
  assert.equal(C.refuse(m, L, { do: 'repair', id: t.id }), 'wait'); m.t += 45; assert.equal(C.refuse(m, L, { do: 'repair', id: t.id }), ''); m.dusk = true; assert.equal(C.refuse(m, L, { do: 'repair', id: t.id }), 'dusk');
});
test('the villagers\' way: to every tower and every place, never through a tree, water or a wall, and the same for both sides', () => {
  const m = match(), all = m.towers.concat(m.posts); let most = 0;
  all.forEach((e) => { const r = C.route(e), end = r.pts[r.pts.length - 1]; most = Math.max(most, r.time); assert.ok(Math.hypot(end[0] - e.x, end[1] - e.y) < (e.tier === 'core' ? 60 : 45), `${e.id} ends ${Math.hypot(end[0] - e.x, end[1] - e.y).toFixed(0)} away`); near(r.time, r.len / Q.repair.run, 0.001);
    r.pts.slice(1).forEach((b, i) => { const a = r.pts[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6) || 1; for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; assert.ok(!M.blocked(x, y, 4) || m.towers.some((t) => Math.hypot(t.x - x, t.y - y) < 60), `to ${e.id}: something stands at ${x.toFixed(0)}, ${y.toFixed(0)}`); } }); });
  for (let n = 0; n < 9; n++) near(C.route(C.post(m, 0, n)).time, C.route(C.post(m, 1, n)).time, 0.05, 'place ' + n); ['outer', 'inner'].forEach((t) => [0, 1, 2].forEach((l) => near(C.route(tower(m, 0, t, l)).time, C.route(tower(m, 1, t, l)).time, 0.05, t + l))); assert.ok(most < 9, 'the longest way ' + most);
});
test('a tower that falls or is sold while they run is not mended, and the next one built there starts whole', () => {
  const m = match(), L = m.leaders[0]; give(m, { do: 'build', place: 4, kind: 'damak' }); run(m, 3); const p = C.post(m, 0, 4); p.hp = p.max * 0.5; give(m, { do: 'repair', id: p.id }); assert.ok(p.come > 0 && p.fix > 0); give(m, { do: 'sell', place: 4 }); assert.equal(p.fix + p.come, 0); const fixed = L.fixed; run(m, 8); assert.equal(p.hp, 0); assert.equal(L.fixed, fixed);
  const t = tower(m, 0, 'outer', 0); t.hp = 50; give(m, { do: 'repair', id: t.id }); run(m, 0.5); S.hurt(m, t, 9999, tower(m, 1, 'outer', 0), 'attack'); assert.ok(t.hp <= 0); run(m, 12); assert.ok(t.hp <= 0, 'it stays down');
});
test('a strike finishes whoever has a quarter of their health or less, through shield and armour. Not above it, and not in the air', () => {
  const strike = (part, more = {}, team = 0) => { const m = match([['badang', 1 - team, 560, 480]]), h = m.heroes[0], L = m.leaders[team], hold = () => { if (h.hp > 0) Object.assign(h, { x: 560, y: 480, hp: h.max * part }, more); }; L.strikeCd = 0; hold(); give(m, { do: 'strike', x: 560, y: 480 }, team); const had = L.bekal; run(m, 2.4, hold); return { m, h, L, got: L.bekal - had }; };
  for (const team of [0, 1]) { const { m, h, L, got } = strike(0.245, { shield: 900 }, team), e = said(m, 'ko')[0]; assert.ok(h.hp <= 0, 'a shield does not help'); assert.equal(e.chief, L.id); assert.equal(e.what, Q.strike.id); assert.equal(e.by, 0); assert.equal(L.kos, 1); assert.equal(L.solo, 1); assert.equal(S.kos(m, team), 1); assert.ok(got >= Q.pay.hero, 'bekal for it'); assert.ok(said(m, 'hit').some((q) => q.doom)); }
  { const m = match([['badang', 1, 560, 480]]), h = m.heroes[0]; h.hp = h.max * 0.2; h.effects.push({ kind: 'aloft', left: 3, amount: 0 }); S.hurt(m, h, 50, m.leaders[0], Q.strike.id); assert.ok(h.hp > 0, 'nothing reaches them in the air'); }
  const over = strike(0.27); assert.ok(over.h.hp > 0, 'over a quarter it is a blow like before'); assert.equal(over.L.kos, 0); assert.ok(over.got < Q.pay.hero);
});
test('the knockout goes to the hero who hurt them last, and the Commander is paid as well', () => {
  const m = match([['badang', 1, 560, 480], ['semaun', 0, 200, 200]]), h = m.heroes[0], a = m.heroes[1], L = m.leaders[0]; m.t = 20; S.hurt(m, h, 40, a, 'attack'); h.hp = h.max * 0.2; const had = L.bekal; S.hurt(m, h, 5, L, Q.strike.id); assert.ok(h.hp <= 0); const e = said(m, 'ko')[0]; assert.equal(e.by, a.id); assert.equal(e.chief, L.id); assert.equal(a.kos, 1); assert.equal(L.kos, 1); assert.equal(L.solo, 0); assert.equal(S.kos(m, 0), 1, 'counted once'); assert.equal(L.bekal - had, Q.pay.hero);
  const n = match([['badang', 1, 560, 480], ['semaun', 0, 200, 200]]); S.hurt(n, n.heroes[0], 99999, n.heroes[1], 'attack'); assert.equal(n.leaders[0].kos, 0); assert.equal(n.leaders[0].bekal, 5000, 'nothing for what a hero did alone'); assert.equal(said(n, 'ko')[0].chief, 0);
  const old = match([['badang', 1, 560, 480]]); S.hurt(old, old.heroes[0], 99999, tower(old, 0, 'outer', 1), 'attack'); assert.equal(old.leaders[0].kos, 0, 'the old towers are not the Commander\'s work');
});
test('laskar: 1.5 times the bekal for what the Commander\'s own towers and strikes bring down, anywhere, and it is told to them', () => {
  const m = match([['badang', 0, 300, 480]], { bekal: 0 }), L = m.leaders[0]; m.t = 0; give(m, { do: 'ping' }); const p = C.post(m, 0, 4), own = Math.round(Q.pay.laskar * Q.pay.own);
  for (const [x, from, pays, kind] of [[340, L, own], [1200, L, own], [1200, p, own], [340, m.heroes[0], Q.pay.laskar], [1200, m.heroes[0], 0], [1200, L, Math.round(Q.pay.tank * Q.pay.own), 'tank']]) { const had = L.bekal, e = said(m, 'earn').length; S.hurt(m, laskar(m, 1, x, 480, kind ? { kind } : {}), 9999, from, 'attack'); assert.equal(L.bekal - had, pays, `${x} from ${from.type}`); assert.equal(said(m, 'earn').length - e, pays ? 1 : 0); if (pays) { const q = said(m, 'earn').pop(); assert.equal(q.amount, pays); assert.equal(q.who, L.id); assert.equal(q.own, from !== m.heroes[0]); } }
  assert.equal(m.leaders[1].bekal, 0);
});
test('the strike: marked first, three circles along the lane, less to heroes, nothing to towers, then 75 s', () => {
  const m = match([['badang', 1, 800, 480]]), L = m.leaders[0], h = m.heroes[0], a = laskar(m, 1, 400, 480, { hp: 9999, max: 9999 }), b = laskar(m, 1, 446, 480, { hp: 9999, max: 9999 }), far = laskar(m, 1, 400, 540, { hp: 9999, max: 9999 }), t = tower(m, 1, 'outer', 1), was = t.hp;
  assert.equal(C.refuse(m, L, { do: 'strike', x: 400, y: 480 }), 'wait'); L.strikeCd = 0; give(m, { do: 'strike', x: 400, y: 480 }); near(L.strikeCd, Q.strike.cd, 0.1); assert.equal(m.zones.length, 3); run(m, 1); assert.equal(a.hp, 9999, 'time to walk out of it'); run(m, 1);
  assert.ok(a.hp < 9999 && b.hp < 9999); assert.equal(far.hp, 9999); const full = 9999 - a.hp; L.strikeCd = 0; Object.assign(h, { x: 400, y: 480 }); h.hp = h.max; let least = h.max; give(m, { do: 'strike', x: 400, y: 480 }); run(m, 2, () => { Object.assign(h, { x: 400, y: 480 }); least = Math.min(least, h.hp); }); assert.ok(h.max > least && h.max - least < full * 0.75, 'less to a hero');
  L.strikeCd = 0; give(m, { do: 'strike', x: t.x, y: t.y }); run(m, 2); assert.equal(t.hp, was);
});
test('sending help: with the next wave, once a lane, in front', () => {
  const m = match([], { quiet: false }), L = m.leaders[0]; run(m, 1); give(m, { do: 'send', lane: 0, kind: 'tank' }); give(m, { do: 'send', lane: 1, kind: 'spear' }); assert.equal(C.refuse(m, L, { do: 'send', lane: 0, kind: 'spear' }), 'wait'); assert.equal(C.refuse(m, L, { do: 'send', lane: 2, kind: 'spear' }), '');
  while (!m.laskar.length) S.step(m, [], dt); const n = (team, lane) => m.laskar.filter((l) => l.team === team && l.lane === lane).length; assert.equal(n(0, 0), n(1, 0) + 1); assert.equal(n(0, 1), n(1, 1) + 2); assert.equal(n(0, 2), n(1, 2)); assert.equal(m.laskar.filter((l) => l.kind === 'tank').length, 1); assert.equal(L.send[0], '');
});
test('nonsense from outside changes nothing', () => {
  const bad = [undefined, 5, 'build', {}, { do: 'build' }, { do: 'build', place: -1, kind: 'damak' }, { do: 'build', place: 9, kind: 'damak' }, { do: 'build', place: 1.5, kind: 'damak' }, { do: 'build', place: 1, kind: 'toString' }, { do: 'build', place: 1, kind: '__proto__' }, { do: 'raise', place: 0, level: 2 }, { do: 'sell', place: 4 }, { do: 'repair', id: C.GUARD }, { do: 'sell', id: C.GUARD }, { do: 'better', id: C.GUARD, kind: 'kukuh', level: 1 },
    { do: 'better', id: 11, kind: 'constructor', level: 1 }, { do: 'better', id: 'x', kind: 'kukuh', level: 1 }, { do: 'repair', id: 999 }, { do: 'strike', x: NaN, y: 3 }, { do: 'strike', x: Infinity, y: 3 }, { do: 'send', lane: 3, kind: 'tank' }, { do: 'send', lane: 0, kind: 'giant' }, { do: 'ping', kind: 'help', x: 1, y: 1 }, { do: 'win' }, []];
  const m = match(); m.leaders[0].strikeCd = 0; for (const o of bad) { give(m, o); give(m, o, 1); } assert.equal(said(m, 'order').length, 0); assert.ok(m.posts.every((p) => p.place === Q.given[0] ? p.kind === Q.given[1] && p.level === 1 : p.hp === 0)); assert.equal(m.zones.length, 0); m.leaders.forEach((l) => assert.ok(l.bekal >= 5000));
});
test('a Commander can ping', () => { const m = match(); give(m, { do: 'ping', kind: D.pingOrder.find((k) => k !== 'help'), x: 500, y: 480 }); assert.equal(m.pings.length, 1); assert.equal(m.pings[0].by, C.LEADER); });
// whole matches with bots in every place
function bots(seed, seconds, level = 'normal') { const m = S.create({ seed, heroes: MobaBots.lineup('badang', 'top', seed), leaders: [{}, {}] }), inputs = [], orders = [null, null]; for (let i = 0; i < seconds / dt && m.phase === 'play'; i++) { MobaBots.fill(m, inputs, 'normal'); C.fill(m, orders, level); S.step(m, inputs, dt, orders); } return m; }
test('the same seed gives the same match', () => { const sum = (m) => JSON.stringify([m.t, m.heroes.map((h) => [h.x, h.y, h.hp, h.manik]), m.posts.map((p) => [p.kind, p.level, p.hp]), plain(m.leaders).map((l) => l.bekal)]); assert.equal(sum(bots(5, 240)), sum(bots(5, 240))); assert.notEqual(sum(bots(5, 240)), sum(bots(6, 240))); });
test('bot Commanders do all of their work, and whole matches end properly', () => {
  const did = {}, kinds = {};
  for (const seed of [31, 32, 33]) { const m = S.create({ seed, heroes: MobaBots.lineup('semaun', 'top', seed), leaders: [{}, {}] }), inputs = [], orders = [null, null]; let last = 0; while (m.phase === 'play') { MobaBots.fill(m, inputs, 'normal'); C.fill(m, orders, 'hard'); S.step(m, inputs, dt, orders); m.events.forEach((e) => { if (e.id > last) { last = e.id; if (e.type === 'order') { did[e.do] = (did[e.do] || 0) + 1; if (e.do === 'build') kinds[e.kind] = 1; } } }); }
    assert.ok(m.reason); assert.ok([...m.leaders, ...m.posts].every((q) => Number.isFinite(q.bekal === undefined ? q.hp : q.bekal))); assert.ok(m.leaders.every((l) => l.bekal > -0.01 && l.stopped > 10)); }
  ['build', 'raise', 'repair', 'strike', 'send'].forEach((k) => assert.ok(did[k] > 0, `never: ${k}`)); assert.equal(Object.keys(kinds).length, Q.kindOrder.length);
});
// ------------------------------------------------------------------ getting well, and the gun that watches over it
const hurt = (h, share) => { h.hp = h.max * share; h.hurtT = -99; };
const still = (m, seconds, each) => { const at = m.heroes.map((h) => [h.x, h.y]); run(m, seconds, () => { m.heroes.forEach((h, i) => { [h.x, h.y] = at[i]; }); if (each) each(m); }); };
test('each side starts with a Pancur by its Tiang Seri, and a Rentaka', () => {
  const m = match(); for (const t of [0, 1]) { const p = C.post(m, t, Q.given[0]), g = m.guards[t]; assert.equal(p.kind, 'pancur'); assert.equal(p.hp, p.max); assert.ok(S.dist(p, M.mirror(M.spots.core, t)) < 160); assert.ok(S.dist(g, M.mirror(M.spots.fountain, t)) < D.fountain.r, 'right beside the pool at home'); assert.ok(!M.blocked(g.x, g.y, 8)); assert.equal(S.find(m, C.GUARD + t), g); }
  assert.ok(new Set([...m.heroes, ...m.towers, ...m.posts, ...m.leaders, ...m.guards].map((q) => q.id)).size === m.heroes.length + m.towers.length + m.posts.length + 4); assert.equal(S.create({ seed: 1, heroes: [{ kind: 'badang', team: 0, job: 'mid' }] }).guards.length, 0, 'only with Commanders');
});
test('a Pancur heals its own heroes near it: more with each level, less in a fight, and two do not add up', () => {
  const heals = (level, { team = 0, off = 30, hit = false, twice = false } = {}) => { const m = match([['badang', team]]), p = C.post(m, 0, 4), h = m.heroes[0]; give(m, { do: 'build', place: 4, kind: 'pancur' }); if (twice) give(m, { do: 'build', place: 5, kind: 'pancur' }); run(m, 2); p.level = level; if (twice) { const q = C.post(m, 0, 5); q.x = p.x; q.y = p.y; }
    Object.assign(h, { x: p.x + off, y: p.y }); hurt(h, 0.3); const was = h.hp; still(m, 4, () => { if (hit) h.hurtT = m.t; }); return (h.hp - was) / h.max / 4; };
  const K = Q.kinds.pancur, idle = heals(1, { off: K.range + 30 }); [1, 2, 3].forEach((n) => near(heals(n) - idle, K.heal[n - 1], 0.004, 'level ' + n)); near(heals(1, { twice: true }), heals(1), 0.002); near(heals(1, { hit: true }) - heals(1, { hit: true, off: K.range + 30 }), K.heal[0] * K.sore, 0.004); near(heals(1, { team: 1 }), idle, 0.004, 'not the enemy');
  const m = match([['badang', 0]]), h = m.heroes[0], p = C.post(m, 0, 3); Object.assign(h, { x: p.x, y: p.y + 20 }); hurt(h, 0.5); still(m, 3); assert.ok(m.leaders[0].healed > 0); p.hp = 0; assert.equal(C.healing(m, h), false, 'a broken one heals nobody');
});
// someone heals at the fountain, and an enemy stands `far` from them
const guarded = (share, { far = 100, enemy = true, fountain = true } = {}) => { const m = match([['badang', 0], ...(enemy ? [['semaun', 1]] : [])]), [h, e] = m.heroes, g = m.guards[0], f = M.spots.fountain; Object.assign(h, fountain ? { x: f[0] + 30, y: f[1] + 20 } : { x: 560, y: 480 }); if (e) { Object.assign(e, { x: h.x + far, y: h.y, max: 1e6, hp: 1e6 }); } let shots = 0, last = 0; still(m, 4, () => { h.hp = h.max * share; m.events.forEach((q) => { if (q.id > last) { last = q.id; if (q.type === 'hit' && q.what === Q.guard.id) shots++; } }); }); return { m, h, e, g, shots }; };
test('the Rentaka fires only at whoever threatens a hero who is healing, and faster the less health that hero has', () => {
  assert.equal(guarded(1).shots, 0, 'nobody needs healing'); assert.equal(guarded(0.5, { fountain: false }).shots, 0, 'nobody heals here'); assert.equal(guarded(0.5, { far: Q.guard.near + 25 }).shots, 0, 'too far away from them');
  const [well, half, low] = [0.9, 0.5, 0.15].map((s) => guarded(s).shots / 4); assert.ok(well < half && half < low, `${well} ${half} ${low}`); near(low, Q.guard.rate[1], 1.2, 'like a machine gun'); near(well, C.pace(0.9), 0.8); assert.ok(C.pace(1) === Q.guard.rate[0] && C.pace(0) === Q.guard.rate[1]);
});
test('the Rentaka protects those at a Pancur beside it too, goes for the attacker first, and its knockouts are its own', () => {
  const m = match([['badang', 0], ['semaun', 1], ['kancil', 1]]), [h, a, b] = m.heroes, p = C.post(m, 0, 3); Object.assign(h, { x: p.x + 10, y: p.y + 20 }); [a, b].forEach((e, i) => { Object.assign(e, { x: p.x + 40 + i * 30, y: p.y + 40, max: 1e6, hp: 1e6 }); });
  let first = 0; still(m, 1.5, () => { h.hp = h.max * 0.4; h.hurtBy[b.id] = m.t; if (!first && m.shots.some((s) => s.kind === Q.guard.id)) first = m.shots.find((s) => s.kind === Q.guard.id).target; }); assert.equal(first, b.id, 'the one who hurts them, not the nearest'); assert.ok(b.hp < 1e6);
  b.hp = 1; still(m, 1, () => { h.hp = h.max * 0.4; h.hurtBy[b.id] = m.t; }); assert.ok(b.hp <= 0); const ko = said(m, 'ko').find((e) => e.who === b.id); assert.ok(ko && !ko.by && ko.what === Q.guard.id);
});
test('the Tiang Seri heals by itself, once nobody has hit it for a while. Other towers do not', () => {
  const m = match(), q = D.towers.core.mend, c = m.towers.find((t) => t.team === 0 && t.tier === 'core'), o = m.towers.find((t) => t.team === 0 && t.tier === 'outer'); m.towers.forEach((t) => { if (!t.team && t.tier !== 'core' && t !== o) t.hp = 0; });
  c.armour = 0; c.hp = c.max / 2; o.hp = o.max / 2; const open = m.towers.filter((t) => !t.team && t.tier === 'inner'); assert.ok(open.every((t) => t.hp <= 0));
  S.hurt(m, c, 50, null, 'laskar'); const hit = c.hp; assert.ok(hit < c.max / 2); still(m, q.after - 0.6); assert.equal(c.hp, hit, 'not yet');
  still(m, 10.6); near(c.hp - hit, c.max * q.part * 10, c.max * q.part * 0.6, 'then a share of its health each second'); assert.equal(o.hp, o.max / 2);
  S.hurt(m, c, 1, null, 'laskar'); const again = c.hp; still(m, 3); assert.equal(c.hp, again, 'a new hit stops it'); c.hp = c.max - 5; c.hurtT = -99; still(m, 2); assert.equal(c.hp, c.max);
});
test('the orang kampung: called when the armour is down, they walk, hammer, take cover from an enemy, and go home', () => {
  const m = match([['badang', 1, 800, 300]], { bekal: 1000 }), W = Q.crew, L = m.leaders[0], q = m.crews[0], c = C.heart(m, 0), foe = m.heroes[0]; assert.equal(m.crews.length, 2); assert.ok(c.tier === 'core' && c.team === 0);
  give(m, { do: 'crew' }); assert.equal(q.act, '', 'the armour still stands'); assert.equal(C.refuse(m, L, { do: 'crew' }), 'no'); assert.equal(L.bekal, 1000);
  c.armour = 0; c.hp = c.max * 0.5; c.hurtT = m.t; m.dusk = true; assert.equal(C.refuse(m, L, { do: 'repair', id: c.id }), 'dusk'); assert.equal(C.refuse(m, L, { do: 'crew' }), '', 'also after last dusk'); L.bekal = W.cost[0] - 1; assert.equal(C.refuse(m, L, { do: 'crew' }), 'bekal'); L.bekal = 1000;
  give(m, { do: 'crew', rubbish: 1 }); assert.equal(q.act, 'go'); assert.equal(L.bekal, 1000 - W.cost[0]); assert.equal(said(m, 'order').filter((e) => e.do === 'crew').length, 1); assert.equal(C.refuse(m, L, { do: 'crew' }), 'wait'); assert.equal(m.crews[1].act, '');
  run(m, W.walk + 0.1); assert.equal(q.act, 'work'); run(m, W.work / 2); near(q.done, 0.5, 0.05); assert.equal(c.armour, 0, 'not before it is finished');
  Object.assign(foe, { x: c.x + W.near - 20, y: c.y }); run(m, 0.5, () => { Object.assign(foe, { x: c.x + W.near - 20, y: c.y, hp: foe.max }); }); const done = q.done; assert.equal(q.shy, true); run(m, 2, () => { Object.assign(foe, { x: c.x + W.near - 20, y: c.y, hp: foe.max }); }); assert.equal(q.done, done, 'an enemy is near: they wait');
  Object.assign(foe, { x: 800, y: 300 }); run(m, W.work / 2 + 0.6); assert.equal(c.armour, Math.round(c.armourMax * W.part)); assert.equal(q.act, 'home'); const up = said(m, 'armour'); assert.ok(up.length === 1 && up[0].on === true && up[0].team === 0 && up[0].tower === c.id); assert.ok(L.fixed >= c.armour);
  c.armour = 0; assert.equal(C.refuse(m, L, { do: 'crew' }), '', 'on their way home they can be asked again'); assert.equal(C.cost(m, L, { do: 'crew' }), W.cost[1], 'the next time costs more'); q.calls = 9; assert.equal(C.cost(m, L, { do: 'crew' }), W.cost.at(-1));
  L.bekal = 1000; m.t = D.times.last - 0.1; assert.equal(C.refuse(m, L, { do: 'crew' }), ''); m.t = D.times.last; assert.equal(C.refuse(m, L, { do: 'crew' }), 'late', 'nobody comes on the last night');
  c.hp = 0; m.t = 100; assert.equal(C.refuse(m, L, { do: 'crew' }), 'no'); assert.equal(m.crews[1].calls, 0);
});
test('a Commander who is a bot calls the orang kampung before anything else, and keeps bekal for them after last dusk', () => {
  const m = match([], { bekal: Q.crew.cost[0] }), orders = [null, null]; m.leaders[0].bot = true; C.heart(m, 0).armour = 0; m.towers.forEach((t) => { if (!t.team && t.tier === 'inner') t.hp = 0; }); let called = 0;
  for (let i = 0; i < 6 / dt && !called; i++) { C.fill(m, orders, 'normal'); if (orders[0] && orders[0].do !== 'ping') { assert.equal(orders[0].do, 'crew'); called = 1; } S.step(m, [], dt, orders); } assert.ok(called && m.crews[0].act === 'go');
});
// Titian Pelangi, the call home. all: a step with these answers, by hero
const ask = (m, answers, seconds = dt) => { for (let i = 0; i < Math.max(1, Math.round(seconds / dt)); i++) S.step(m, m.heroes.map((h, n) => ({ x: 0, y: 0, answer: i ? 0 : answers[n] || 0 })), dt); };
const team5 = (more) => match([['badang', 0, 800, 300], ['pelita', 0, 900, 480], ['kancil', 0, 700, 800], ['lampai', 0, 60, 480], ['semaun', 0, 1000, 300], ['bualang', 1, 1150, 480]], more);
test('the call home: once a match, it asks whoever is up and away, and only those who say yes are taken', () => {
  const m = team5({ bekal: 0 }), L = m.leaders[0], [yes, no, silent, home, down, foe] = m.heroes, call = { do: 'call' }; down.hp = 0; down.back = 1e9; assert.equal(C.refuse(m, L, call), '');
  give(m, call); assert.equal(L.called, true); assert.equal(L.bekal, 0, 'it costs nothing'); assert.equal(said(m, 'order').filter((e) => e.do === 'call').length, 1); assert.deepEqual(plain(said(m, 'offer').map((e) => e.who)), [yes.id, no.id, silent.id]); assert.ok(!home.bridge && !down.bridge && !foe.bridge);
  give(m, call); assert.equal(C.refuse(m, L, call), 'used'); assert.equal(said(m, 'order').filter((e) => e.do === 'call').length, 1, 'only once'); assert.equal(C.refuse(m, m.leaders[1], call), '', 'the other side has its own');
  yes.hp = yes.max * 0.4; ask(m, [1, -1]); assert.ok(yes.bridge.yes && !no.bridge && silent.bridge); assert.deepEqual(plain(said(m, 'reply').map((e) => [e.who, e.yes]).sort((a, b) => a[0] - b[0])), [[yes.id, true], [no.id, false]]); assert.equal(said(m, 'lift').length, 1); assert.equal(yes.x, 800, 'still in the light');
  ask(m, [], Q.call.lift + dt); assert.ok(S.dist(yes, C.heart(m, 0)) < 90, 'home'); assert.ok(S.dist(yes, M.spots.fountain.length ? { x: M.spots.fountain[0], y: M.spots.fountain[1] } : M.spots.fountain) <= D.fountain.r, 'where they get well'); assert.equal(yes.bridge, null); assert.deepEqual(plain(said(m, 'landed').map((e) => e.who)), [yes.id]); assert.equal(no.x, 900);
  ask(m, [], Q.call.answer + 1); const last = said(m, 'reply').at(-1); assert.ok(last.who === silent.id && last.yes === false && last.late === true, 'no answer is a no'); assert.equal(silent.x, 700); ask(m, [0, 1, 1], 2); assert.ok(silent.x === 700 && no.x === 900, 'too late');
});
test('the call home: refused while everybody is home or knocked out, and rubbish answers count for nothing', () => {
  const m = team5(), L = m.leaders[0]; m.heroes.forEach((h) => { if (!h.team) Object.assign(h, { x: 70, y: 430 + h.id * 10 }); }); assert.equal(C.refuse(m, L, { do: 'call' }), 'no'); give(m, { do: 'call' }); assert.equal(L.called, false); m.heroes[0].x = 128 + Q.call.near + 5; assert.equal(C.refuse(m, L, { do: 'call' }), '');
  give(m, { do: 'call' }); for (const answer of [2, '1', true, NaN, null, {}]) { S.step(m, [{ x: 0, y: 0, answer }], dt); assert.equal(m.heroes[0].bridge.yes, false); } S.step(m, [{ x: 0, y: 0 }, { x: 0, y: 0, answer: 1 }], dt); assert.equal(m.heroes[1].bridge, null, 'nobody asked them');
});
test('in the light nothing can hurt or hold them, a grip ends first, and whoever falls stays', () => {
  const m = team5(), [a, b, c] = m.heroes; give(m, { do: 'call' }); a.effects.push({ kind: 'stun', left: 3, amount: 0 }, { kind: 'slow', left: 3, amount: 0.4 }); b.root = 0.5; ask(m, [1, 1]); assert.ok(a.bridge.lift > 0 && !S.effect(a, 'stun') && !S.effect(a, 'slow')); assert.equal(b.bridge.lift, 0, 'the grip has to end first');
  const was = a.hp; S.hurt(m, a, 500, m.heroes[5], 'attack'); assert.equal(a.hp, was); assert.equal(S.pickTarget(m, m.heroes[5], 0) === a, false); S.step(m, [{ x: 1, y: 0, attack: true, cast: { slot: 0, ax: 1, ay: 0 }, recall: true }], dt); assert.equal(a.x, 800); assert.equal(a.recall, 0);
  ask(m, [0, 0, 1]); S.hurt(m, c, 1e6, m.heroes[5], 'attack'); if (c.hp > 0) { c.bridge.lift = 0; c.effects = []; S.hurt(m, c, 1e6, m.heroes[5], 'attack'); } assert.ok(c.hp <= 0 && c.bridge === null); ask(m, [], 2.2); assert.ok(a.x < 200 && b.x < 200, 'both are home'); assert.equal(new Set(said(m, 'landed').map((e) => e.who)).size, 2);
  const at = Q.call.at.map(([x, y]) => ({ x, y })); assert.equal(at.length, 5); at.forEach((p, i) => { assert.ok(!M.blocked(p.x, p.y, 8)); at.slice(i + 1).forEach((q) => assert.ok(S.dist(p, q) > 20, 'nobody lands on somebody')); });
});
test('bots: they say yes to save the Tiang Seri, and no when they are about to win the match', () => {
  const start = () => { const m = team5(); m.heroes.forEach((h) => { h.bot = !h.team; }); m.t = 300; return m; }, answers = (m) => { const inputs = []; give(m, { do: 'call' }); const got = {}; for (let i = 0; i < 3 / dt; i++) { MobaBots.fill(m, inputs, 'normal'); S.step(m, inputs, dt); said(m, 'reply').forEach((e) => { got[e.who] = e.yes; }); } return Object.values(got); };
  const m = start(); S.hurt(m, C.heart(m, 0), 200, m.heroes[5], 'attack'); const all = answers(m); assert.ok(all.length === 4 && all.every(Boolean), String(all));
  const w = start(); w.towers.forEach((t) => { if (t.team) t.hp = t.tier === 'core' ? 60 : 0; if (t.team && t.tier === 'core') t.armour = 0; }); Object.assign(w.heroes[0], { x: 1380, y: 480 }); w.heroes[5].hp = 0; w.heroes[5].back = 1e9; give(w, { do: 'call' }); const inputs = []; let said0 = 0; for (let i = 0; i < 1.6 / dt && !said0 && w.phase === 'play'; i++) { C.heart(w, 1).hp = 60; MobaBots.fill(w, inputs, 'normal'); if (inputs[0].answer) said0 = inputs[0].answer; S.step(w, inputs, dt); } assert.equal(said0, -1);
});
test('a Commander who is a bot calls once, when the Tiang Seri is nearly lost and its heroes are far away', () => {
  const go = (life, far) => { const m = team5({ bekal: 0 }), L = m.leaders[0], c = C.heart(m, 0), orders = [null, null]; L.bot = true; m.towers.forEach((t) => { if (!t.team && t.tier !== 'core') t.hp = 0; }); m.heroes.forEach((h) => { if (!h.team && !far) Object.assign(h, { x: 170, y: 440 + h.id * 14 }); }); Object.assign(m.heroes[5], { x: c.x + 60, y: c.y }); if (life <= 0.4) c.armour = 0; c.hp = life <= 0.4 ? (c.max + c.armourMax) * life : c.max; let n = 0;
    for (let i = 0; i < 3 / dt; i++) { if (i % 20 === 0) S.hurt(m, c, 1, m.heroes[5], 'attack'); Object.assign(m.heroes[5], { x: c.x + 60, y: c.y, hp: m.heroes[5].max }); C.fill(m, orders, 'normal'); if (orders[0] && orders[0].do === 'call') n++; S.step(m, [], dt, orders); } return n; };
  assert.equal(go(0.3, true), 1); assert.equal(go(1, true), 0, 'it still stands well'); assert.equal(go(0.3, false), 0, 'everybody is here');
});
test('a Commander who is a bot calls for one person who is away, before the first blow, but not for one bot', () => {
  const go = (bot) => { const m = team5({ bekal: 0 }), L = m.leaders[0], c = C.heart(m, 0), orders = [null, null]; L.bot = true; m.towers.forEach((t) => { if (!t.team && t.tier !== 'core') t.hp = 0; }); c.armour = c.armourMax * 0.6; m.heroes.forEach((h) => { h.bot = h.id !== 1 || bot; if (!h.team && h.id !== 1) { h.hp = 0; h.back = 1e9; } }); let n = 0, blows = 0;
    for (let i = 0; i < 2 / dt; i++) { [5, 6].forEach((k) => m.heroes[k] && Object.assign(m.heroes[k], { x: c.x + 120, y: c.y + (k - 5) * 30, hp: m.heroes[k].max })); C.fill(m, orders, 'normal'); if (orders[0] && orders[0].do === 'call') { n++; blows = said(m, 'hit').filter((e) => e.target === c.id).length; } S.step(m, [], dt, orders); } return [n, blows]; };
  assert.deepEqual(go(false), [1, 0]); assert.deepEqual(go(true), [0, 0], 'a bot walks home by itself');
});
test('nobody can hurt or aim at the Rentaka, or at a Commander', () => {
  const m = match([['badang', 1], ['belalang', 1]], { bekal: 0 }), g = m.guards[0]; m.heroes.forEach((h, i) => { h.x = g.x + 14 + i * 20; h.y = g.y; h.level = 12; }); assert.equal(S.pickTarget(m, m.heroes[0], 0), null); assert.ok(!S.near(g.x, g.y, 40, 0).includes(g));
  S.step(m, m.heroes.map((h) => ({ x: 0, y: 0, attack: true, target: g.id, cast: { slot: 0, ax: -1, ay: 0 } })), dt); run(m, 3); assert.equal(m.heroes[0].lock, 0); S.step(m, [{ x: 0, y: 0, attack: true, target: C.LEADER }], dt); assert.equal(m.heroes[0].lock, 0); assert.equal(g.hp, g.max); assert.equal(said(m, 'hit').filter((e) => e.target === g.id).length, 0);
});
test('hurt bots heal at a Pancur when that is quicker, and go on when they are well', () => {
  const m = S.create({ seed: 4, heroes: [['badang', 0], ['semaun', 0], ['bualang', 0], ['pelita', 0], ['kancil', 0]].map(([kind, team], i) => ({ kind, team, job: D.jobOrder[i], bot: true })), leaders: [{ bot: false }, { bot: false }] }), inputs = [], p = C.post(m, 0, 4), h = m.heroes[2]; m.nextWave = 1e9; m.camps.forEach((b) => { b.back = 1e9; }); m.leaders[0].bekal = 900; give(m, { do: 'build', place: 4, kind: 'pancur' }); give(m, { do: 'raise', place: 4, level: 2 }); give(m, { do: 'raise', place: 4, level: 3 });
  run(m, 2); Object.assign(h, { x: p.x + 90, y: p.y - 20 }); hurt(h, 0.28); let there = 0; for (let i = 0; i < 20 / dt; i++) { MobaBots.fill(m, inputs, 'normal'); S.step(m, inputs, dt); if (S.dist(h, p) < Q.kinds.pancur.range) there += dt; } assert.ok(there > 6, 'it stood by the spring ' + there); assert.ok(h.hp > h.max * 0.85); assert.ok(!h.ai.home);
});
// ------------------------------------------------------------------ Ketupat: food from the crowd
const FEED = Q.feed, RUSH = Q.rush;
const meal = (kinds, more) => { const m = match(kinds, more); m.leaders.forEach((l) => { l.feedCd = 0; }); return m; };
test('food: the crowd throws it where the Commander points, onto open ground, and both sides get the same', () => {
  const m = meal(), L = m.leaders[0]; give(m, { do: 'feed', x: 500, y: 480 }); assert.equal(m.food.length, FEED.n); assert.equal(L.spent, FEED.cost); near(L.feedCd, FEED.cd, 0.1);
  m.food.forEach((f) => { assert.ok(!M.blocked(f.x, f.y, 8)); assert.ok(Math.hypot(f.x - 500, f.y - 480) < 60); assert.ok(f.land > m.t + 0.5 && f.land < m.t + 3); assert.ok(M.stands.some((r) => M.inRect ? f.sx > r[0] && f.sx < r[0] + r[2] && f.sy > r[1] && f.sy < r[1] + r[3] : true), 'it comes from a stand'); });
  assert.deepEqual(plain(said(m, 'food')[0].items), plain(m.food.map((f) => [f.id, f.x, f.y, Math.round((f.land - f.t) * 100) / 100])));
  assert.equal(C.refuse(m, L, { do: 'feed', x: 1, y: 1 }), 'wait'); run(m, FEED.stay + 3); assert.equal(m.food.length, 0, 'it does not lie there for ever');
  const a = meal(), b = meal(); give(a, { do: 'feed', x: 420, y: 300 }, 0); give(b, { do: 'feed', x: 1180, y: 300 }, 1); const flip = b.food.map((f) => [1600 - f.x, f.y].join()).sort(); assert.deepEqual(plain(a.food.map((f) => [f.x, f.y].join()).sort()), plain(flip));
  for (const [x, y] of [[0, 0], [1600, 960], [660, 230], [800, 480]]) { const c = meal(); give(c, { do: 'feed', x, y }); c.food.forEach((f) => assert.ok(!M.blocked(f.x, f.y, 8), `${x}, ${y}`)); }
});
test('food: an own hero who is hurt gets well from it, one who is well leaves it for a friend', () => {
  const m = meal([['badang', 0, 100, 480], ['badang', 0, 100, 500]]), [h, well] = m.heroes; h.hp = h.max * 0.4; give(m, { do: 'feed', x: 500, y: 480 }); const [f] = m.food; Object.assign(well, { x: f.x, y: f.y });
  run(m, f.land - m.t + 0.5); assert.ok(m.food.includes(f), 'the one who is well leaves it'); Object.assign(well, { x: 100, y: 500 }); const was = h.hp; Object.assign(h, { x: f.x, y: f.y }); S.step(m, [], dt);
  near(h.hp - was, h.max * FEED.part, h.max * 0.01); assert.ok(!m.food.includes(f)); assert.equal(m.food.length, FEED.n - 1); near(m.leaders[0].healed, h.max * FEED.part, 1);
  const e = said(m, 'eat')[0]; assert.deepEqual([e.who, e.team, !!e.stolen, e.food], [h.id, 0, false, f.id]); assert.equal(h.mended, 0, 'he did not heal himself');
});
test('food: an enemy can steal it, also when he is well, and it does him very little good', () => {
  const m = meal([['badang', 1, 1500, 480], ['badang', 1, 1500, 500]]), [h, full] = m.heroes; h.hp = h.max * 0.4; give(m, { do: 'feed', x: 500, y: 480 }); const [f, g] = m.food; run(m, 3); const was = h.hp; Object.assign(h, { x: f.x, y: f.y }); S.step(m, [], dt);
  near(h.hp - was, h.max * FEED.stolen, h.max * 0.01); assert.ok(FEED.stolen <= FEED.part / 4); assert.equal(m.leaders[0].healed, 0); assert.equal(m.leaders[1].healed, 0); Object.assign(full, { x: g.x, y: g.y }); S.step(m, [], dt); assert.ok(!m.food.includes(g)); assert.equal(said(m, 'eat').filter((e) => e.stolen).length, 2);
});
test('food: nobody eats it while it is in the air, nor someone who is knocked out', () => {
  const m = meal([['badang', 0, 100, 480]]), h = m.heroes[0]; h.hp = h.max * 0.4; give(m, { do: 'feed', x: 500, y: 480 }); const f = m.food[0]; Object.assign(h, { x: f.x, y: f.y }); run(m, f.land - m.t - 0.1); assert.equal(m.food.length, FEED.n); assert.equal(said(m, 'eat').length, 0);
  h.hp = 0; h.act = 'ko'; h.back = 1e9; run(m, 1); assert.equal(said(m, 'eat').length, 0);
});
test('food and rush: orders from outside are made safe', () => {
  assert.equal(C.clean({ do: 'feed', x: 'a', y: 1 }), null); assert.equal(C.clean({ do: 'feed' }), null); assert.deepEqual(plain(C.clean({ do: 'feed', x: -50, y: 1e9, more: 1 })), { do: 'feed', x: 0, y: 960 }); assert.deepEqual(plain(C.clean({ do: 'rush', x: 3 })), { do: 'rush' });
  const m = meal([], { bekal: FEED.cost - 1 }), L = m.leaders[0]; assert.equal(C.refuse(m, L, { do: 'feed', x: 1, y: 1 }), 'bekal'); L.feedCd = 5; assert.equal(C.refuse(m, L, { do: 'feed', x: 1, y: 1 }), 'wait');
});
// ------------------------------------------------------------------ Serbu: the spirits of the night rush
const dark = (kinds, more) => { const m = match(kinds, more); m.t = D.night.first - 0.01; m.camps.forEach((b) => { if (b.home !== undefined) b.back = 0; }); run(m, D.night.up + 0.1); m.heroes.forEach((h) => { h.hp = h.max = 1e5; }); return m; };
const ghosts = (m, team) => m.camps.filter((b) => b.home === team && b.hp > 0);
test('rush: only at night, only when an enemy hero is near them, and it costs', () => {
  const day = match([['badang', 1, 400, 480]]); assert.equal(C.refuse(day, day.leaders[0], { do: 'rush' }), 'day');
  const none = dark([['badang', 1, 1540, 480]]); assert.equal(C.refuse(none, none.leaders[0], { do: 'rush' }), 'far');
  const m = dark([['badang', 1, 1540, 480]]), L = m.leaders[0], b = ghosts(m, 0)[3]; Object.assign(m.heroes[0], { x: b.x + 200, y: b.y }); S.fill(m); m.heroes[0].seen = true; assert.equal(C.refuse(m, L, { do: 'rush' }), ''); assert.equal(C.refuse(m, m.leaders[1], { do: 'rush' }), 'far', 'their own spirits do not go for them');
  give(m, { do: 'rush' }); assert.equal(L.spent, RUSH.cost); near(L.rushCd, RUSH.cd, 0.1); assert.equal(C.refuse(m, L, { do: 'rush' }), 'wait'); const e = said(m, 'rush')[0]; assert.deepEqual([e.team, e.kind, plain(e.on)], [0, 'mayang', [m.heroes[0].id]]); assert.ok(e.n >= 1 && e.n <= RUSH.most);
});
test('rush: they come much faster than they walk, for whoever is nearest, and never too many at one hero', () => {
  for (const team of [0, 1]) {
    const m = dark([['badang', 1 - team, 60, 480]]), h = m.heroes[0], b = ghosts(m, team)[3], side = team ? 1 : -1; Object.assign(h, M.destination(b.x - side * 190, b.y)); S.step(m, [], dt); give(m, { do: 'rush' }, team);
    const on = ghosts(m, team).filter((q) => q.rush > m.t); assert.ok(on.length >= 1 && on.length <= RUSH.most, on.length + ' rush'); assert.ok(on.every((q) => q.target === h.id)); const q = on[0], from = S.dist(q, h); const at = { x: q.x, y: q.y }; run(m, 0.5); const went = Math.hypot(q.x - at.x, q.y - at.y);
    assert.ok(went > D.camps[q.kind].speed * 0.5 * 1.7 || from < 60, 'it went ' + went); const was = h.hp; run(m, 3); assert.ok(h.hp < was, 'they reach them'); run(m, RUSH.last); assert.ok(ghosts(m, team).every((s) => !(s.rush > m.t)), 'it ends');
  }
});
test('rush: whoever hides in a bush, or gets home, is let go', () => {
  const m = dark([['badang', 1, 1540, 480]]), h = m.heroes[0], b = ghosts(m, 0)[3]; Object.assign(h, { x: b.x + 150, y: b.y }); S.step(m, [], dt); give(m, { do: 'rush' }); assert.ok(ghosts(m, 0).some((q) => q.rush > m.t)); Object.assign(h, { x: 1540, y: 480 }); run(m, 0.3); assert.ok(ghosts(m, 0).every((q) => !(q.rush > m.t)));
});
test('rush: a hero whom they knock out counts for the Commander who sent them', () => {
  const m = dark([['badang', 1, 1540, 480]], { bekal: 1000 }), L = m.leaders[0], h = m.heroes[0], b = ghosts(m, 0)[3]; Object.assign(h, { x: b.x + 60, y: b.y }); S.step(m, [], dt); give(m, { do: 'rush' }); h.max = 1000; h.hp = 1; run(m, 2); assert.equal(h.hp, 0); assert.equal(L.kos, 1); assert.equal(S.kos(m, 0), 1); assert.equal(said(m, 'ko')[0].chief, L.id);
  const n = dark([['badang', 1, 1540, 480]]), g = n.heroes[0], c = ghosts(n, 0)[3]; Object.assign(g, { x: c.x + 20, y: c.y }); S.step(n, [], dt); g.max = 1000; g.hp = 1; run(n, 4); assert.equal(g.hp, 0); assert.equal(n.leaders[0].kos, 0, 'nobody sent them');
});
test('bots: a Commander feeds friends who are hurt, sends the spirits, and hurt heroes walk to the food', () => {
  const m = meal([['badang', 0, 420, 480], ['semaun', 0, 440, 500]]), orders = [null, null], inputs = [], L = m.leaders[0]; L.bot = true; m.heroes.forEach((h) => { h.bot = true; h.hp = h.max * 0.33; }); let fed = 0, ate = 0;
  for (let i = 0; i < 12 / dt; i++) { MobaBots.fill(m, inputs, 'normal'); C.fill(m, orders, 'normal'); if (orders[0] && orders[0].do === 'feed') fed++; S.step(m, inputs, dt, orders); ate += said(m, 'eat').filter((e) => e.t === m.t).length; } assert.ok(fed >= 1, 'no food'); assert.ok(ate >= 1, 'nobody ate');
  const alone = (bot) => { const q = meal([['badang', 0, 420, 480]]), o = [null, null]; q.leaders[0].bot = true; q.heroes[0].bot = bot; q.heroes[0].hp = q.heroes[0].max * 0.25; C.fill(q, o, 'normal'); return !!o[0] && o[0].do === 'feed'; }; assert.deepEqual([alone(true), alone(false)], [false, true], 'a person who is alone gets some, too');
  const n = dark([['badang', 1, 1540, 480], ['badang', 0, 60, 480]]), b = ghosts(n, 0)[3], h = n.heroes[0]; n.leaders[0].bot = true; n.leaders[0].ai = undefined; h.hp = h.max = 1000; let sent = 0; for (let i = 0; i < 3 / dt; i++) { Object.assign(h, { x: b.hx + 60, y: b.hy, hp: 450 }); Object.assign(n.heroes[1], { x: b.hx + 20, y: b.hy + 30, hp: 1e5 }); const o = [null, null]; C.fill(n, o, 'normal'); if (o[0] && o[0].do === 'rush') sent++; S.step(n, [], dt, o); } assert.equal(sent, 1);
});
// ------------------------------------------------------------------ the crowd calls a hero by name, every two and a half minutes
const V = D.crowd, Crowd = LC.MobaCrowd, soon = (kinds, n = 1, more) => { const m = match(kinds, more); m.t = V.every * n - 0.01; m.calls = n - 1; return m; };
test('crowd: every 2:30, both sides at once, they call the one who is hurt most, from the nearest stand of their own', () => {
  assert.equal(V.every, 150); const m = soon([['badang', 0, 560, 480], ['semaun', 0, 520, 200], ['badang', 1, 1040, 480], ['semaun', 1, 1080, 200]]), [a, b, c, d] = m.heroes; a.hp = a.max * 0.6; b.hp = b.max * 0.3; c.hp = c.max * 0.3; d.hp = d.max * 0.6;
  S.step(m, [], dt); const e = said(m, 'shout'); assert.deepEqual(plain(e.map((q) => [q.team, q.who, q.help, q.n]).sort()), [[0, b.id, true, 1], [1, c.id, true, 1]]);
  e.forEach((q) => { const r = M.stands[q.on], h = m.heroes[q.who - 1]; assert.equal(r[0] < 800, q.team === 0, 'their own stand'); assert.ok(M.stands.every((s, i) => s[0] < 800 !== r[0] < 800 || Crowd.gap(h, i) >= Crowd.gap(h, q.on)), 'the nearest'); assert.deepEqual([m.crowd[q.team].who, m.crowd[q.team].on], [q.who, q.on]); });
  let n = 0; const at = [], q = match([['badang', 0, 560, 480]]); run(q, 460, () => { q.heroes[0].hp = q.heroes[0].max * 0.5; q.heroes[0].x = 560; const s = said(q, 'shout').filter((v) => v.t === q.t); if (s.length) { n++; at.push(Math.round(q.t)); } }); assert.deepEqual(at, [150, 300, 450]); assert.equal(n, 3);
});
test('crowd: whoever comes to the stand is thrown one Ketupat, after their words, and it heals like any other. Nobody pays, and no Commander gets the credit', () => {
  for (const team of [0, 1]) {
    const m = soon([['badang', team, team ? 1040 : 560, 480]]), h = m.heroes[0], paid = m.leaders[team].spent; h.hp = h.max * 0.4; S.step(m, [], dt); const { on } = m.crowd[team]; run(m, 3); assert.equal(m.food.length, 0, 'not before he comes'); assert.ok(m.crowd[team]);
    Object.assign(h, Crowd.before(h, on)); assert.ok(Crowd.gap(h, on) <= V.reach && !M.blocked(h.x, h.y, 8)); S.step(m, [], dt); assert.equal(m.food.length, 1); assert.equal(m.crowd[team], null); const e = said(m, 'treat')[0]; assert.deepEqual([e.who, e.team, e.on, e.items.length], [h.id, team, on, 1]);
    run(m, V.air + 0.2); near(said(m, 'eat')[0].amount, h.max * FEED.part, 1); assert.equal(m.food.length, 0); assert.equal(m.leaders[team].spent, paid); assert.equal(m.leaders[team].healed, 0); run(m, 20); assert.equal(said(m, 'treat').length, 0); assert.equal(m.food.length, 0, 'only one');
  }
  const m = soon([['badang', 0, 600, 390]]), h = m.heroes[0]; h.hp = h.max * 0.4; S.step(m, [], dt); assert.ok(Crowd.gap(h, m.crowd[0].on) <= V.reach); run(m, V.speak - 0.2); assert.equal(m.food.length, 0, 'they finish their words'); run(m, 0.3); assert.equal(m.food.length + said(m, 'eat').length, 1);
});
test('crowd: they wait fifteen seconds, not longer, and not for somebody who is knocked out', () => {
  const m = soon([['badang', 0, 400, 480]]), h = m.heroes[0]; h.hp = h.max * 0.4; S.step(m, [], dt); run(m, V.wait - 0.2); assert.ok(m.crowd[0]); run(m, 0.4); assert.equal(m.crowd[0], null); assert.equal(said(m, 'shrug').length, 1); Object.assign(h, { x: 600, y: 390 }); run(m, 3); assert.equal(m.food.length, 0);
  const n = soon([['badang', 0, 400, 480]]), g = n.heroes[0]; g.hp = g.max * 0.4; S.step(n, [], dt); g.hp = 0; g.act = 'ko'; g.back = 1e9; S.step(n, [], dt); assert.equal(n.crowd[0], null); assert.equal(said(n, 'shrug').length, 0);
});
test('crowd: nobody hurt, they only cheer. Whoever is home, on the way home or knocked out is not called', () => {
  const m = soon([['badang', 0, 560, 480], ['semaun', 0, 300, 480]]); S.step(m, [], dt); const e = said(m, 'shout')[0]; assert.deepEqual([e.who, e.help], [1, false]); assert.equal(m.crowd[0], null); run(m, 5); assert.equal(m.food.length, 0);
  const n = soon([['badang', 0, 60, 480], ['semaun', 0, 500, 480], ['kancil', 0, 500, 500], ['pelita', 0, 420, 480]]), [home, going, out, ok] = n.heroes; [home, going, ok].forEach((h, i) => { h.hp = h.max * (0.1 + i * 0.2); }); going.recall = 1; out.hp = 0; out.act = 'ko'; out.back = 1e9; S.step(n, [], dt); assert.equal(said(n, 'shout')[0].who, ok.id);
  const none = soon([['badang', 0, 60, 480]]); S.step(none, [], dt); assert.equal(said(none, 'shout').length, 0);
});
test('crowd: an enemy can steal that one as well, and it works in a match without Commanders', () => {
  const m = S.create({ seed: 3, heroes: [{ kind: 'badang', team: 0 }, { kind: 'badang', team: 1 }] }), [h, foe] = m.heroes; m.nextWave = 1e9; m.towers.forEach((t) => { t.cd = 1e9; }); m.camps.forEach((b) => { b.back = 1e9; }); m.t = V.every - 0.01; Object.assign(h, { x: 600, y: 390, hp: h.max * 0.4 }); Object.assign(foe, { x: 1500, y: 480, hp: foe.max * 0.5 });
  run(m, V.speak + 0.2); assert.equal(m.food.length, 1); const f = m.food[0]; Object.assign(h, { x: 300, y: 480 }); run(m, 1); assert.equal(m.food.length, 1); const was = foe.hp; Object.assign(foe, { x: f.x, y: f.y }); S.step(m, [], dt); assert.equal(m.food.length, 0); near(foe.hp - was, foe.max * FEED.stolen, foe.max * 0.01); assert.ok(said(m, 'eat')[0].stolen);
});
test('bots: a hurt one walks to the crowd that calls him and eats, one who is in a losing fight does not', () => {
  const go = (part, foe) => { const m = soon([['badang', 0, 520, 480], ...(foe ? [['semaun', 1, 560, 480], ['kesuma', 1, 560, 500]] : [])]), h = m.heroes[0], inputs = []; h.bot = true; h.hp = h.max * part; let best = 1e9; for (let i = 0; i < 9 / dt; i++) { inputs.length = 0; MobaBots.fill(m, inputs, 'normal'); if (foe) m.heroes.slice(1).forEach((q, k) => { q.hp = q.max; q.x = h.x + 34; q.y = h.y + k * 20; q.cd = 1e9; }); S.step(m, [inputs[0]], dt); if (m.crowd[0]) best = Math.min(best, Crowd.gap(h, m.crowd[0].on)); if (said(m, 'treat').length) return true; } return false; };
  assert.equal(go(0.45), true, 'hurt'); assert.equal(go(0.45, true), false, 'in a fight');
});

console.log(`Lima Pendekar, the Commanders: ${checks} checks passed`);
