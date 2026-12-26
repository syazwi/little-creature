// Lima Pendekar with friends, without a browser: a host runs a match, and guests keep their own copy over a pretend
// connection with delay, jitter and loss. Checks that the copies agree with the host and how much the host sends.
// node tools/test-moba-net.mjs [guests] [delay ms] [loss %]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const LC = {};
for (const file of ['moba-data', 'moba-map', 'moba-command', 'moba-sim', 'moba-bots', 'moba-wire']) runInNewContext(readFileSync(new URL(`../src/${file}.js`, import.meta.url), 'utf8'), { window: { LC }, TextEncoder, TextDecoder, console });
const { Moba: S, MobaBots: B, MobaWire: W, MobaData: D } = LC, STEP = 1 / 30;
let checks = 0;
function test(name, run) { try { run(); checks++; } catch (e) { console.error(`FAILED: ${name}`); throw e; } }

// a repeatable chance, so a failure can be looked at again
function chance(seed) { let a = seed; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// WebRTC sends lost packets again, so loss shows as a packet that is late by a round trip or more. An ordered channel makes the rest wait for it
function pipe(random, delay, jitter, loss, ordered) {
  const line = []; let last = 0;
  return { send(at, data) { let t = at + delay + random() * jitter; if (random() < loss) t += delay * 2 + 0.05; if (ordered) t = last = Math.max(t, last); line.push([t, data]); },
    take(now) { const out = line.filter((q) => q[0] <= now).sort((a, b) => a[0] - b[0]); for (const q of out) line.splice(line.indexOf(q), 1); return out.map((q) => q[1]); } };
}
// one whole match. who: which heroes are guests. A bot decides for each of them, seeing only the guest's own copy
export function play({ seed = 5, who = [1], delay = 0.075, jitter = 0.02, loss = 0.02, seconds = 800, until = null, watch = null }) {
  const heroes = B.lineup('badang', 'top', seed).map((h, i) => ({ ...h, bot: !who.includes(i), name: h.name })), m = S.create({ seed, heroes }), feed = new W.Feed(m), random = chance(seed * 77 + who.length);
  const guests = who.map((i) => ({ i, feed: feed.join(i), hand: new W.Hand(), mirror: new W.Mirror(JSON.parse(JSON.stringify({ seed, heroes, you: i }))), down: pipe(random, delay, jitter, loss), news: pipe(random, delay, jitter, loss, true), up: pipe(random, delay, jitter, loss), asks: pipe(random, delay, jitter, loss, true), skew: random() * 0.033, seen: [], far: [], own: [], jumps: 0, packets: 0, news$: 0 }));
  const inputs = [], past = []; let now = 100, ended = 0;
  while (now < 100 + seconds) {
    now += STEP;
    for (const g of guests) { for (const p of g.up.take(now)) g.hand.take(W.readInput(p), m.t, g.feed); for (const a of g.asks.take(now)) g.hand.ask(JSON.parse(a)); }
    if (m.phase === 'play') {
      for (const g of guests) inputs[g.i] = g.hand.input(m.heroes[g.i], m.t);
      B.fill(m, inputs, 'normal'); S.step(m, inputs, STEP); feed.look();
      past.push(m.heroes.map((h) => [h.x, h.y, h.hp > 0])); if (past.length > 60) past.shift();
      for (const g of guests) {
        if ((m.n + g.i) % 2 === 0) g.down.send(now, feed.pack(g.feed));
        const list = feed.news(g.feed); if (list.length) { const s = JSON.stringify({ t: 'e', l: list }); g.news$ += s.length; g.news.send(now, s); }
      }
      if (m.phase === 'done') for (const g of guests) { g.down.send(now, feed.pack(g.feed)); g.news.send(now, JSON.stringify({ t: 'end', r: feed.result() })); }
    }
    for (const g of guests) {
      const q = g.mirror, c = q.m;
      for (const p of g.down.take(now + g.skew)) q.take(p, now + g.skew);
      for (const s of g.news.take(now + g.skew)) { const j = JSON.parse(s); if (j.t === 'end') q.finish(j.r); else q.news(j.l); }
      if (c.phase !== 'play') continue;
      S.fill(c);   // one page has one match, but here they all share the table of who is near
      const was = [q.me.x, q.me.y, q.me.hp], out = q.step(q.got ? B.think(c, g.i, 'normal') : {}, now + g.skew);
      if (out && out.packet) { g.up.send(now, out.packet); g.packets++; }
      if (out && out.ask) g.asks.send(now, JSON.stringify(out.ask));
      if (watch) watch(g, m, now);
      if (m.t > 3 && m.phase === 'play') {
        const h = m.heroes[g.i];
        if (h.hp > 0 && q.me.hp > 0) { const d = S.dist(h, q.me); g.own.push(d); const go = Math.hypot(q.me.x - was[0], q.me.y - was[1]); if (go > 14 && go < 60 && !h.dash && !q.me.dash) g.jumps++; }
        const back = Math.round(m.n - q.f), then = past[past.length - 1 - back];
        if (then) c.heroes.forEach((o, i) => { if (i !== g.i && o.hp > 0 && then[i][2] && (o.seen || o.team === q.me.team)) g.far.push(Math.hypot(o.x - then[i][0], o.y - then[i][1])); });
        g.seen.push(back);
      }
    }
    if (until && until(m, guests)) break;
    if (guests.every((g) => g.mirror.m.phase === 'done') && !ended) ended = now;
    if (ended || m.phase === 'done' && now > 100 + seconds - 1) break;
  }
  return { m, guests, feed, now };
}
const part = (list, p) => list.slice().sort((a, b) => a - b)[Math.floor(list.length * p)] ?? 0;
const plain = (v) => JSON.parse(JSON.stringify(v));

test('an input survives the trip', () => {
  const q = { n: 65530, x: -0.7, y: 0.71, attack: true, target: 4021, watch: 3, cast: { id: 9, slot: 2, ax: 0.5, ay: -1 }, spell: 7, recall: 0 }, r = W.readInput(W.packInput(q));
  assert.equal(r.n, 65530); assert.ok(Math.abs(r.x + 0.7) < 0.01 && Math.abs(r.y - 0.71) < 0.01 && r.attack && r.target === 4021 && r.watch === 3 && r.cast.id === 9 && r.cast.slot === 2 && Math.abs(r.cast.ax - 0.5) < 0.01 && r.cast.ay === -1 && r.spell === 7 && r.recall === 0);
});
test('rubbish from the other side is dropped, never thrown', () => {
  const random = chance(4), { guests, m } = play({ who: [1], seconds: 40, seed: 3 }), g = guests[0], good = new Uint8Array(new W.Feed(m).pack ? (() => { const f = new W.Feed(m), j = f.join(1); f.look(); return f.pack(j); })() : 0);
  for (let i = 0; i < 4000; i++) {
    const b = i % 2 ? Uint8Array.from({ length: Math.floor(random() * 300) }, () => random() * 256) : good.slice(0, Math.floor(random() * good.length));
    if (!(i % 2)) for (let k = 0; k < 4; k++) b[Math.floor(random() * b.length)] = random() * 256;
    W.readInput(b.buffer); W.readSnapshot(b.buffer, 10, 15, 14);
  }
  const bad = [null, 5, {}, [], [[1]], [[1, null]], [[NaN, { type: 'ko' }]], [[1, { type: 'ko', who: 99 }]], [[1, { type: 'ko', who: 3, recap: 5, back: 9, x: 1, y: 1 }]], [[1, { type: 'cast', who: 2, slot: 9 }]], [[1, { type: 'cast', who: 12, slot: 0 }]], [[1, { type: 'ping', kind: 'x', who: 1 }]], [[1, { type: 'buy', who: 2, item: 'gold' }]], [[1, { type: 'zone', z: null }]], [[1, { type: 'zone', z: { by: 77, x: 1, y: 1 } }]], [[1, { type: 'spell', who: 2, spell: 'zzz' }]]];
  for (const b of bad) { g.mirror.news(b); g.mirror.step({}, 500); }
  for (const b of [null, 5, {}, { heroes: 4 }, { heroes: [] }]) g.mirror.finish(b);
  const hand = new W.Hand(); hand.take(null, 1); hand.ask(null); hand.ask('x'); hand.ask({ buy: 5, sell: {}, ping: 'no' }); S.step(m, [null, hand.input(m.heroes[1], m.t)], STEP);
});
test('a hidden enemy is not in the packet at all', () => {
  const m = S.create({ seed: 1, heroes: [{ kind: 'badang', team: 0 }, { kind: 'kancil', team: 1 }] }), bush = LC.MobaMap.bushes[0]; m.heroes.forEach((h) => { h.bot = false; });
  Object.assign(m.heroes[1], { x: bush[0] + bush[2] / 2, y: bush[1] + bush[3] / 2 }); Object.assign(m.heroes[0], { x: 800, y: 480 }); S.step(m, [], STEP);
  const f = new W.Feed(m), a = f.join(0), b = f.join(1); f.look(); const seen = W.readSnapshot(f.pack(a), 2, 15, 14), own = W.readSnapshot(f.pack(b), 2, 15, 14);
  assert.equal(seen.heroes[1].hidden, true); assert.equal(seen.heroes[1].x, undefined); assert.equal(own.heroes[1].hidden, false);
});
test('one guest, a good connection: the copy keeps up', () => {
  const { m, guests: [g] } = play({ who: [1], delay: 0.02, jitter: 0.005, loss: 0, seconds: 120, seed: 8 });
  assert.ok(part(g.far, 0.95) < 3, `others are off by ${part(g.far, 0.95).toFixed(1)}`); assert.ok(part(g.own, 0.5) < 8, `own hero off by ${part(g.own, 0.5).toFixed(1)}`); assert.ok(m.heroes[1].level > 1);
});
test('a press is one press: skills, spells, items and pings all arrive once', () => {
  const m = S.create({ seed: 1, heroes: [{ kind: 'belalang', team: 0, spell: 'lari' }] }), h = m.heroes[0], hand = new W.Hand(), f = new W.Feed(m), g = f.join(0); Object.assign(h, { x: 800, y: 480, manik: 5000 });
  const p = (o) => W.readInput(W.packInput({ n: 1, x: 0, y: 0, attack: false, target: 0, watch: 0, cast: null, spell: 0, recall: 0, ...o }));
  hand.take(p({ n: 5, cast: { id: 1, slot: 0, ax: 1, ay: 0 }, spell: 1 }), m.t, g); hand.take(p({ n: 6, cast: { id: 1, slot: 0, ax: 1, ay: 0 }, spell: 1 }), m.t, g); hand.ask({ buy: 'keris', tier: 1 }); hand.ask({ buy: 'keris', tier: 1 }); hand.ask({ ping: { kind: 'attack', x: 5, y: 5 } });
  let casts = 0, spells = 0; for (let i = 0; i < 30; i++) { S.step(m, [hand.input(h, m.t)], STEP); casts += m.events.filter((e) => e.type === 'cast' && e.t === m.t).length; spells += m.events.filter((e) => e.type === 'spell' && e.t === m.t).length; }
  assert.equal(casts, 1); assert.equal(spells, 1); assert.equal(h.items.join(), 'keris'); assert.equal(h.tiers.join(), '1', 'the same press twice buys once'); assert.equal(m.pings.length, 1);
  hand.take(p({ n: 4, x: 1 }), m.t, g); assert.equal(hand.x, 0, 'an older packet does not turn you round'); assert.equal(g.ack, 6);
});

test('a guest sees the strongman, the stones and the beams where the host has them', () => {
  const kinds = new Set(), host = new Map(); let blows = 0, was = new Map();
  play({ who: [1], delay: 0.04, seconds: 600, seed: 21, until: () => kinds.has('tank') && kinds.has('manjanik') && kinds.has('sinar') && blows > 20, watch: (g, m) => {
    m.zones.forEach((z) => host.set(z.id, plain(z)));
    g.mirror.m.laskar.forEach((l) => { if (l.kind !== 'tank') return; kinds.add('tank'); if (l.act === 'attack' && (was.get(l.id) ?? 9) > l.actT) blows++; was.set(l.id, l.act === 'attack' ? l.actT : 9); });
    g.mirror.m.zones.forEach((z) => { if (z.kind !== 'manjanik' && z.kind !== 'sinar') return; kinds.add(z.kind); const o = host.get(z.id); assert.ok(o, 'a zone the host never had'); for (const k of ['by', 'team', 'shape', 'x', 'y', 'r', 'len', 'ax', 'ay', 'full']) if (o[k] !== undefined && typeof o[k] === 'number') assert.ok(Math.abs(o[k] - z[k]) < 0.02, `${z.kind} ${k}: ${z[k]} and ${o[k]}`); });
  } });
  assert.deepEqual([...kinds].sort(), ['manjanik', 'sinar', 'tank']); assert.ok(blows > 20, `${blows} blows`);
});
test('a guest sees both blows of the Gergasi, and his club at the same moment', () => {
  const acts = new Set(), zones = new Set(); play({ who: [1], delay: 0.04, seconds: 780, seed: 33, until: () => acts.size > 3 && zones.size > 1, watch: (g, m) => {
    const o = m.camps.find((c) => c.kind === 'gergasi'), q = g.mirror.m.camps.find((c) => c.kind === 'gergasi'); if (q && q.hp > 0 && (q.act === 'attack' || q.act === 'cast')) acts.add('wild ' + q.act);
    const near = q && g.mirror.beasts[g.mirror.m.camps.indexOf(q)].length;   // further away he is not on the screen, and nothing is sent about him
    if (near && q.hp > 0 && o.hp > 0 && q.act === o.act && (q.act === 'attack' || q.act === 'cast') && o.actT > 0.6 && o.actT < 6) assert.ok(o.actT - q.actT > -0.1 && o.actT - q.actT < 0.5, `${q.actT} and ${o.actT}`);
    g.mirror.m.laskar.forEach((l) => { if (l.kind === 'giant' && (l.act === 'attack' || l.act === 'cast')) acts.add('march ' + l.act); }); g.mirror.m.zones.forEach((z) => { if (z.kind === 'ayunan' || z.kind === 'hentak') zones.add(z.kind); }); } });
  assert.deepEqual([...acts].sort(), ['march attack', 'march cast', 'wild attack', 'wild cast']); assert.equal(zones.size, 2);
});
test('a guest sees the same boss as the host, however many times it changes', () => {
  const kinds = new Set(); let seen = 0, wrong = 0, up = 0;
  play({ who: [1], delay: 0.05, loss: 0.02, seconds: 330, seed: 17, until: () => kinds.size > 3, watch: (g, m) => {   // each is beaten after 8 seconds, and the next comes soon after
    const live = m.camps.filter((c) => D.camps[c.kind].boss && c.hp > 0); if (live.length && ++up > 240) { live.forEach((c) => S.hurt(m, c, 1e5, m.heroes[0], 'attack')); m.camps.forEach((c) => { if (D.camps[c.kind].boss) c.back = m.t + 12; }); up = 0; }
    const a = m.camps.filter((c) => D.camps[c.kind].boss && c.hp > 0).map((c) => c.kind + ':' + c.id).join(), b = g.mirror.m.camps.filter((c) => D.camps[c.kind].boss && c.hp > 0).map((c) => c.kind + ':' + c.id).join();
    if (a) { seen++; kinds.add(m.boss); if (a !== b) wrong++; } } });
  assert.ok(kinds.size > 3, [...kinds].join()); assert.ok(wrong < seen * 0.06, `${wrong} of ${seen} steps`);
});
test('a guest presses a skill of three moves quickly: all three happen, over a slow line too', () => {
  for (const delay of [0.02, 0.09]) {
    const heroes = [{ kind: 'belalang', team: 0 }, { kind: 'semaun', team: 0 }], m = S.create({ seed: 3, heroes }), feed = new W.Feed(m), g = feed.join(1), q = new W.Mirror(plain({ seed: 3, heroes, you: 1 })), hand = new W.Hand(), up = [], down = [], casts = []; Object.assign(m.heroes[1], { x: 700, y: 480 }); m.nextWave = 1e9; let now = 50, press = 0, asked = null;
    for (let i = 0; i < 90; i++) { now += STEP;
      if (i === 30 || i === 41 || i === 53) asked = { slot: 0, ax: 1, ay: 0, press: ++press };
      const h = q.m.heroes[1], input = asked ? { cast: asked } : {}; if (asked && h.cds[0] <= 0) asked = null;
      const out = q.step(input, now); if (out && out.packet) up.push([now + delay, out.packet]);
      while (up.length && up[0][0] <= now) hand.take(W.readInput(up.shift()[1]), m.t, g);
      S.step(m, [{}, hand.input(m.heroes[1], m.t)], STEP); casts.push(...m.events.filter((e) => e.type === 'cast' && e.t === m.t).map((e) => e.part)); feed.look(); if (i % 2 === 0) down.push([now + delay, feed.pack(g)]);
      while (down.length && down[0][0] <= now) q.take(down.shift()[1], now); }
    assert.deepEqual(casts, [0, 1, 2], `${delay * 2000} ms: ${casts}`);
  }
});
test('back after losing the connection: a new copy in the middle of the match', () => {
  const { m, feed } = play({ who: [1], delay: 0.05, seconds: 150, seed: 12 }), start = plain({ seed: 12, heroes: m.heroes.map((h) => ({ kind: h.kind, team: h.team, job: h.job, name: h.name, spell: h.spell })), you: 1, resume: feed.resume() });
  const g = feed.join(1), q = new W.Mirror(start); let now = 900; const inputs = [];
  for (let i = 0; i < 90; i++) { now += STEP; m.heroes[1].bot = true; B.fill(m, inputs, 'normal'); S.step(m, inputs, STEP); feed.look(); if (i % 2 === 0) q.take(feed.pack(g), now); q.news(feed.news(g)); q.step({}, now); }
  assert.ok(Math.abs(q.m.t - m.t) < 0.4, 'the same time'); assert.equal(q.m.phase, 'play');
  q.m.heroes.forEach((h, i) => { const o = m.heroes[i]; if (o.hp > 0 && h.hp > 0 && (h.seen || h.team === q.me.team)) assert.ok(S.dist(h, o) < 45, `hero ${i} off by ${S.dist(h, o)}`); assert.equal(h.max, o.max); assert.equal(h.items.join(), o.items.join()); assert.equal(h.tiers.join(), o.tiers.join()); });
  assert.deepEqual(q.m.towers.map((t) => Math.ceil(t.hp)), m.towers.map((t) => Math.ceil(t.hp))); assert.ok(q.m.laskar.length + q.m.far.length > m.laskar.length * 0.7);
  assert.equal(q.m.events.filter((e) => e.type === 'start').length, 0, 'no second beginning');
});

const count = +(process.argv[2] || 9), delay = +(process.argv[3] || 150) / 2000, loss = +(process.argv[4] || 2) / 100, who = [1, 5, 2, 6, 3, 7, 4, 8, 9].slice(0, count);
test(`a whole match with ${count} guests, ${delay * 2000} ms there and back, ${loss * 100}% lost`, () => {
  const { m, guests } = play({ who, delay, loss, seed: 11 });
  assert.equal(m.phase, 'done');
  let up = 0; const rows = [];
  for (const g of guests) {
    const c = g.mirror.m; assert.equal(c.phase, 'done', `guest ${g.i} saw no end`); assert.equal(c.winner, m.winner); assert.equal(c.reason, m.reason);
    assert.deepEqual(c.heroes.map((h) => [h.kos, h.falls, h.helps, h.level, h.items.join(), h.tiers.join()]), m.heroes.map((h) => [h.kos, h.falls, h.helps, h.level, h.items.join(), h.tiers.join()])); assert.ok(m.heroes.some((h) => h.items.length > 3 && h.tiers.includes(2)), 'more than three items, and better ones'); assert.deepEqual(plain(S.honours(c)), plain(S.honours(m))); assert.deepEqual(plain(S.mvp(c)), plain(S.mvp(m)), 'the same best players on every screen');
    // bytes: the packets, the news, and about 95 bytes round each packet, plus one small answer for every two inputs
    const wrapped = g.feed.sent * 95 + g.packets / 2 * 95; up += (g.feed.bytes + g.news$ + wrapped) * 8 / m.t / 1000;
    rows.push([g.i, (g.feed.bytes / g.feed.sent).toFixed(0), ((g.feed.bytes + g.news$ + wrapped) * 8 / m.t / 1000).toFixed(0), part(g.own, 0.5).toFixed(1), part(g.own, 0.95).toFixed(1), part(g.far, 0.5).toFixed(2), part(g.far, 0.95).toFixed(1), part(g.seen, 0.5), g.jumps, m.heroes[g.i].kos + '/' + m.heroes[g.i].falls]);
  }
  console.log(`match ${Math.floor(m.t / 60)}:${String(Math.floor(m.t % 60)).padStart(2, '0')}, ${m.reason}, winner ${m.winner}. The host sends ${up.toFixed(0)} kbps`);
  console.log('guest  bytes  kbps  own px (half, 95%)  others px (half, 95%)  steps behind  jumps  ko'); for (const r of rows) console.log(r.map((v) => String(v).padStart(6)).join(' '));
  assert.ok(up < 600, 'under 0.6 Mbps');
});
console.log(`Lima Pendekar with friends: ${checks} checks passed.`);
