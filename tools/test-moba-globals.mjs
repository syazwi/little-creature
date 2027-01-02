// Map-wide abilities through the real simulation, guest input, host validation and guest snapshots.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const LC = {};
for (const file of ['moba-data', 'moba-own', 'moba-map', 'moba-command', 'moba-crowd', 'moba-night', 'moba-rise', 'moba-sim', 'moba-bots', 'moba-command-bot', 'moba-wire']) {
  runInNewContext(readFileSync(new URL(`../src/${file}.js`, import.meta.url), 'utf8'), { window: { LC }, TextEncoder, TextDecoder });
}
const { Moba: S, MobaWire: W, MobaData: D } = LC;
const dt = D.step;
function setup(kind) {
  const heroes = [kind, 'belalang', 'lampai', 'kesuma'].map((kind, i) => ({ kind, team: i >> 1, name: kind, job: 'mid', bot: false }));
  const options = { seed: 79, heroes }, m = S.create(options);
  m.nextWave = 1e6;
  for (const t of m.towers) t.cd = 1e6;
  for (const [i, h] of m.heroes.entries()) Object.assign(h, { x: [170, 1410, 1390, 780][i], y: 480, level: 5, fightT: 0 });
  const [h, ally, target, near] = m.heroes;
  target.hp = 128; near.hp = 59;
  S.fill(m);
  return { options, m, h, ally, target, near };
}
const cast = (target = 0) => ({ cast: { slot: 2, ax: 1, ay: 0, target } });
function run(m, steps) { while (steps-- > 0) S.step(m, [], dt); }

for (const kind of ['tuah', 'semaun', 'damit']) {
  const { m, h, target, ally } = setup('badang');
  h.mix = LC.MobaOwn.clean({ ...LC.MobaOwn.first, skills: ['badang', 'belalang', kind] });
  assert.ok(h.mix);
  const sk = S.skill(h, 2);
  assert.equal(sk.id, D.heroes[kind].skills[2].id);
  S.step(m, [cast(sk.stand ? ally.id : sk.global ? target.id : 0)], dt);
  assert.equal(h.cds[2], D.heroes[kind].skills[2].cd);
  if (kind === 'tuah') assert.ok(S.effect(ally, 'setia'));
  if (kind === 'semaun') assert.equal(h.janji.on, target.id);
  if (kind === 'damit') assert.ok(m.shots.some(s => s.kind === 'dentum' && s.left > 1800));
}

{
  const { m, h, ally, target } = setup('tuah');
  const sk = S.skill(h, 2);
  assert.equal(S.globalTarget(m, h, sk, 0), h);
  ally.hp = 40; S.hurt(m, ally, 10, target, 'attack');
  h.hp = 55; S.hurt(m, h, 5, target, 'attack');
  assert.equal(S.globalTarget(m, h, sk, 0), h, 'Quick protection compares shares of health');
  h.hp = h.max;
  ally.enemyHit = m.t - 3.01;
  assert.equal(S.globalTarget(m, h, sk, 0), h, 'Older damage drops out of the automatic rescue');
  ally.enemyHit = m.t;
  S.step(m, [cast()], dt);
  assert.ok(S.effect(ally, 'setia') && S.effect(h, 'drain') && !S.effect(h, 'setia'));
  S.hurt(m, ally, 1e6, target, 'attack'); assert.equal(ally.hp, 1);
  run(m, 91); S.hurt(m, ally, 1e6, target, 'attack'); assert.equal(ally.hp, 0);
}
{
  const { m, h, target, near } = setup('semaun');
  assert.equal(S.globalTarget(m, h, S.skill(h, 2), 0), near);
  const before = near.hp; near.hp = near.max * 0.35;
  assert.equal(S.globalTarget(m, h, S.skill(h, 2), near.id), null, 'Exactly 35% is ineligible');
  near.hp = before;
  S.step(m, [cast(target.id)], dt);
  for (let i = 0; i < 43; i++) S.step(m, [{ x: 1, attack: true }], dt);
  assert.equal(h.x, 170); assert.equal(h.janji.on, target.id); assert.ok(!S.effect(h, 'fury'));
  const last = h.janji.x;
  target.effects.push({ kind: 'hidden', left: 4 }); target.x = 900;
  run(m, 14); assert.ok(Math.abs(h.x - last) < 3 && S.effect(h, 'fury'));
  run(m, 122); assert.ok(!S.effect(h, 'fury'));
}
{
  const { m, h, target, near } = setup('semaun');
  S.step(m, [cast()], dt); h.effects.push({ kind: 'stun', left: 0.8 });
  run(m, 60); assert.ok(h.x === 170 && !h.janji && !S.effect(h, 'fury'));
  h.cds[2] = 0; target.hp = target.max; near.hp = near.max;
  S.step(m, [cast()], dt); assert.equal(S.effect(h, 'fury').left, 7);
}
for (const [distance, ratio] of [[210, 1], [240, 1], [720, 0.75], [1200, 0.5], [1300, 0.5]]) {
  const { m, h, target, near } = setup('damit');
  target.hp = target.max; target.x = h.x + distance; near.y = 680;
  m.towers.forEach(t => { t.y = 600; });
  const first = m.towers.find(t => t.team && t.tier === 'outer'), core = m.towers.find(t => t.team && t.tier === 'core');
  first.x = 270; core.x = 350; first.y = core.y = 480;
  const life = [first.hp, core.hp], initial = target.hp;
  const damage = S.damage(h, S.skill(h, 2)) * 100 / (100 + S.defence(m, target));
  S.step(m, [cast()], dt); run(m, Math.ceil(distance / 470 / dt) + 2);
  assert.ok(Math.abs((initial - target.hp) / damage - ratio) < 0.002, 'Falloff at ' + distance);
  assert.deepEqual([first.hp, core.hp], life);
}
{
  const { m, target } = setup('damit');
  target.x = 1560; target.hp = target.max;
  S.step(m, [cast()], dt); run(m, 100);
  assert.ok(!m.events.some(e => e.type === 'hit' && e.target === target.id) && target.x === 1560);
}

function guestCast(kind, choice, change) {
  const setupMatch = setup(kind), { options, m, h } = setupMatch;
  if (change) change(setupMatch);
  const feed = new W.Feed(m), seat = feed.join(0), hand = new W.Hand(), mirror = new W.Mirror({ ...options, you: 0 });
  let warning = false, ball = false, protectedAlly = false, sent = false;
  for (let i = 0; i < 105; i++) {
    S.fill(m); S.step(m, [hand.input(h, m.t)], dt); feed.look();
    const now = 100 + m.t;
    mirror.take(feed.pack(seat), now);
    mirror.news(JSON.parse(JSON.stringify(feed.news(seat))));
    S.fill(mirror.m);
    const out = mirror.step(i === 12 ? cast(choice) : {}, now);
    if (out?.packet) {
      const p = W.readInput(out.packet);
      if (p.cast) { assert.equal(p.cast.target, choice < 0 ? 255 : choice); sent = true; }
      hand.take(p, m.t, seat);
    }
    warning ||= mirror.me.janji?.on === choice;
    ball ||= mirror.m.shots.some(q => q.kind === 'dentum' && q.x > 900);
    protectedAlly ||= !!S.effect(mirror.m.heroes[1], 'setia');
  }
  assert.ok(sent);
  return { ...setupMatch, warning, ball, protectedAlly };
}
// a guest lays two barrels apart, sees them, and sets off one by its mark, then the rest
{
  const { options, m, h } = setup('damit'), feed = new W.Feed(m), seat = feed.join(0), hand = new W.Hand(), mirror = new W.Mirror({ ...options, you: 0 }), seen = [], real = [];
  m.heroes.forEach(o => { if (o !== h) o.x = 1500; });
  for (let i = 0; i < 150; i++) {
    S.fill(m); S.step(m, [hand.input(h, m.t)], dt); feed.look();
    if (i === 45) h.cds[1] = 0;
    mirror.take(feed.pack(seat), 100 + m.t); mirror.news(JSON.parse(JSON.stringify(feed.news(seat)))); S.fill(mirror.m);
    const mine = S.barrels(mirror.m, mirror.me, true); if (i === 89 || i === 119 || i === 149) { seen.push(mine.length); real.push(S.barrels(m, h).length); }
    const input = i === 12 || i === 60 ? { cast: { slot: 1, ax: i === 12 ? 1 : -1, ay: 0, target: 0 } } : i === 90 ? { cast: { slot: S.FUSE, ax: 0, ay: 0, target: S.mark(mine[0]), press: 7 } } : i === 120 ? { cast: { slot: S.FUSE, ax: 0, ay: 0, target: 0, press: 8 } } : {};
    const out = mirror.step(input, 100 + m.t); if (out?.packet) hand.take(W.readInput(out.packet), m.t, seat);
  }
  assert.equal(seen.join(), '2,1,0'); assert.equal(real.join(), '2,1,0');
}
assert.ok(guestCast('tuah', 2).protectedAlly);
const leap = guestCast('semaun', 3);
assert.ok(leap.warning && S.dist(leap.h, leap.target) < 25 && S.effect(leap.h, 'fury'));
const cannon = guestCast('damit', 0);
assert.ok(cannon.ball && cannon.target.hp < 128);
// The recipient can be outside the normal sound and event radius. Exercise their view too.
for (const kind of ['tuah', 'semaun', 'damit']) {
  const { options, m, h, ally, target } = setup(kind);
  const recipient = kind === 'tuah' ? ally : target, you = recipient.id - 1;
  const feed = new W.Feed(m), seat = feed.join(you), observer = new W.Mirror({ ...options, you });
  let notified = false, marked = false, sawBall = false;
  for (let i = 0; i < 50; i++) {
    S.fill(m);
    S.step(m, i === 12 ? [cast(kind === 'damit' ? 0 : recipient.id)] : [], dt);
    feed.look();
    observer.take(feed.pack(seat), 100 + m.t);
    observer.news(JSON.parse(JSON.stringify(feed.news(seat))));
    observer.step({}, 100 + m.t);
    notified ||= observer.m.events.some(e => e.type === 'cast' && e.who === h.id && e.on === recipient.id);
    marked ||= observer.m.heroes[0].janji?.on === recipient.id;
    sawBall ||= observer.m.shots.some(q => q.kind === 'dentum' && q.x < 600);
  }
  if (kind === 'damit') assert.ok(sawBall, 'The distant enemy sees the incoming cannonball');
  else assert.ok(notified, 'The recipient hears about ' + kind);
  if (kind === 'semaun') assert.ok(marked, 'The enemy team sees the minimap warning');
}
for (const [kind, choice, change] of [
  ['tuah', 3], ['semaun', 2], ['semaun', 99], ['semaun', -1], ['damit', 3],
  ['semaun', 3, ({ target }) => { target.effects.push({ kind: 'hidden', left: 10 }); }],
  ['semaun', 3, ({ target }) => { target.hp = target.max; }],
  ['tuah', 2, ({ ally }) => { ally.hp = 0; ally.back = 10; }]
]) assert.equal(guestCast(kind, choice, change).h.cds[2], 0, 'Refuse invalid choice for ' + kind);
console.log('Global targeting, interruptions, damage falloff, guest casts and refusals passed.');
