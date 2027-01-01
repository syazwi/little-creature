// Lima Pendekar with friends, without a browser: a host runs a match, and guests keep their own copy over a pretend
// connection with delay, jitter and loss. Checks that the copies agree with the host and how much the host sends.
// node tools/test-moba-net.mjs [guests] [delay ms] [loss %]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const LC = {};
for (const file of ['moba-data', 'moba-own', 'moba-map', 'moba-command', 'moba-crowd', 'moba-night', 'moba-rise', 'moba-sim', 'moba-bots', 'moba-command-bot', 'moba-wire', 'moba-murai']) runInNewContext(readFileSync(new URL(`../src/${file}.js`, import.meta.url), 'utf8'), { window: { LC }, TextEncoder, TextDecoder, console });
const { Moba: S, MobaBots: B, MobaWire: W, MobaData: D, MobaCommand: C } = LC, STEP = 1 / 30;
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
// one whole match. who: which heroes are guests, and 10 and 11 are the two Commanders. A bot decides for each of them, seeing only the guest's own copy
export function play({ seed = 5, who = [1], delay = 0.075, jitter = 0.02, loss = 0.02, seconds = 800, until = null, watch = null, input = null }) {
  const heroes = B.lineup('badang', 'top', seed).map((h, i) => ({ ...h, bot: !who.includes(i), name: h.name })), leaders = [0, 1].map((t) => ({ name: D.command.names[t], bot: !who.includes(10 + t) })), m = S.create({ seed, heroes, leaders }), feed = new W.Feed(m), random = chance(seed * 77 + who.length);
  const guests = who.map((k) => [k < 10 ? k : -1, k - 10]).map(([i, lead]) => ({ i, lead, feed: feed.join(i, lead), hand: new W.Hand(), mirror: new W.Mirror(JSON.parse(JSON.stringify({ seed, heroes, leaders, you: i, lead }))), down: pipe(random, delay, jitter, loss), news: pipe(random, delay, jitter, loss, true), up: pipe(random, delay, jitter, loss), asks: pipe(random, delay, jitter, loss, true), skew: random() * 0.033, seen: [], far: [], own: [], jumps: 0, packets: 0, news$: 0 }));
  const inputs = [], orders = [null, null], past = []; let now = 100, ended = 0;
  while (now < 100 + seconds) {
    now += STEP;
    for (const g of guests) { for (const p of g.up.take(now)) g.hand.take(W.readInput(p), m.t, g.feed); for (const a of g.asks.take(now)) g.hand.ask(JSON.parse(a)); }
    if (m.phase === 'play') {
      for (const g of guests) if (g.i < 0) orders[g.lead] = g.hand.order(); else inputs[g.i] = g.hand.input(m.heroes[g.i], m.t);
      B.fill(m, inputs, 'normal'); C.fill(m, orders, 'normal'); S.step(m, inputs, STEP, orders); feed.look();
      past.push(m.heroes.map((h) => [h.x, h.y, h.hp > 0])); if (past.length > 60) past.shift();
      for (const g of guests) {
        if ((m.n + g.i + 10) % 2 === 0) g.down.send(now, feed.pack(g.feed));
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
      const me = q.me, was = me && [me.x, me.y, me.hp], out = q.step(input ? input(g, m) : !q.got ? null : me ? B.think(c, g.i, 'normal') : C.think(c, g.lead, 'normal'), now + g.skew);
      if (out && out.packet) { g.up.send(now, out.packet); g.packets++; }
      if (out && out.ask) g.asks.send(now, JSON.stringify(out.ask));
      if (watch) watch(g, m, now);
      if (m.t > 3 && m.phase === 'play') {
        const h = m.heroes[g.i], side = me ? me.team : g.lead;
        if (me && h.hp > 0 && me.hp > 0) { const d = S.dist(h, me); g.own.push(d); const go = Math.hypot(me.x - was[0], me.y - was[1]); if (go > 14 && go < 60 && !h.dash && !me.dash) g.jumps++; }
        const back = Math.round(m.n - q.f), then = past[past.length - 1 - back];
        if (then) c.heroes.forEach((o, i) => { if (i !== g.i && o.hp > 0 && then[i][2] && (o.seen || o.team === side)) g.far.push(Math.hypot(o.x - then[i][0], o.y - then[i][1])); });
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

test('a boss power is confirmed over the reliable channel and stays spent on rejoin', () => {
  const opts = { seed: 4, heroes: B.lineup('badang', 'top', 4), you: 0 };
  const m = S.create(plain(opts)), h = m.heroes[0], feed = new W.Feed(m), g = feed.join(0);
  const guest = new W.Mirror(plain(opts)), hand = new W.Hand();
  S.awardBoss(m, h.team, 'besi', D.cheer.last);
  guest.note({ type: 'cleared', kind: 'besi', team: h.team }, 3);
  assert.equal(guest.m.cheer[h.team], D.cheer.last - 3 * STEP);
  assert.equal(S.bossPower(guest.m, guest.me).name, 'Bulwark');
  const { ask } = guest.send(S.clean({ bossPower: true }));
  hand.ask(plain(ask));
  S.step(m, [hand.input(h, m.t)], STEP);
  feed.look();
  assert.ok(h.bossSpent && h.shield > 0);
  const casts = plain(feed.news(g)).filter(([, e]) => e.type === 'bossCast');
  assert.equal(casts.length, 1);
  guest.news(casts); guest.f = m.n; guest.show(S.clean({}));
  assert.equal(S.bossPower(guest.m, guest.me), null);
  const back = new W.Mirror({ ...plain(opts), resume: W.safeResume(plain(feed.resume())) });
  assert.equal(S.bossPower(back.m, back.me), null);
  assert.ok(S.bossPower(back.m, back.m.heroes.find(u => u.team === h.team && u.id !== h.id)));
});

test('an input survives the trip', () => {
  const q = { n: 65530, x: -0.7, y: 0.71, attack: true, target: 4021, watch: 3, cast: { id: 9, slot: 2, ax: 0.5, ay: -1 }, spell: 7, recall: 0 }, r = W.readInput(W.packInput(q));
  assert.equal(r.n, 65530); assert.ok(Math.abs(r.x + 0.7) < 0.01 && Math.abs(r.y - 0.71) < 0.01 && r.attack && r.target === 4021 && r.watch === 3 && r.cast.id === 9 && r.cast.slot === 2 && Math.abs(r.cast.ax - 0.5) < 0.01 && r.cast.ay === -1 && r.spell === 7 && r.recall === 0);
});
test('rubbish from the other side is dropped, never thrown', () => {
  const random = chance(4), { guests, m } = play({ who: [1], seconds: 40, seed: 3 }), g = guests[0], good = new Uint8Array(new W.Feed(m).pack ? (() => { const f = new W.Feed(m), j = f.join(1); f.look(); return f.pack(j); })() : 0);
  for (let i = 0; i < 4000; i++) {
    const b = i % 2 ? Uint8Array.from({ length: Math.floor(random() * 300) }, () => random() * 256) : good.slice(0, Math.floor(random() * good.length));
    if (!(i % 2)) for (let k = 0; k < 4; k++) b[Math.floor(random() * b.length)] = random() * 256;
    W.readInput(b.buffer); W.readSnapshot(b.buffer, 10, 35, 14);
  }
  const bad = [null, 5, {}, [], [[1]], [[1, null]], [[NaN, { type: 'ko' }]], [[1, { type: 'ko', who: 99 }]], [[1, { type: 'ko', who: 3, recap: 5, back: 9, x: 1, y: 1 }]], [[1, { type: 'ko', who: 3, by: 1, back: 9, x: 1, y: 1, run: [3, 99, null, 'x', {}] }]], [[1, { type: 'ko', who: 3, by: 77, back: 9, x: 1, y: 1, run: 7 }]], [[1, { type: 'cast', who: 2, slot: 9 }]], [[1, { type: 'cast', who: 12, slot: 0 }]], [[1, { type: 'ping', kind: 'x', who: 1 }]], [[1, { type: 'buy', who: 2, item: 'gold' }]], [[1, { type: 'zone', z: null }]], [[1, { type: 'zone', z: { by: 77, x: 1, y: 1 } }]], [[1, { type: 'spell', who: 2, spell: 'zzz' }]]];
  for (const b of bad) { g.mirror.news(b); g.mirror.step({}, 500); }
  for (const b of [null, 5, {}, { heroes: 4 }, { heroes: [] }]) g.mirror.finish(b);
  const hand = new W.Hand(); hand.take(null, 1); hand.ask(null); hand.ask('x'); hand.ask({ buy: 5, sell: {}, ping: 'no' }); S.step(m, [null, hand.input(m.heroes[1], m.t)], STEP);
});
test('a hidden enemy is not in the packet at all', () => {
  const m = S.create({ seed: 1, heroes: [{ kind: 'badang', team: 0 }, { kind: 'kancil', team: 1 }] }), bush = LC.MobaMap.bushes[0]; m.heroes.forEach((h) => { h.bot = false; });
  Object.assign(m.heroes[1], { x: bush[0] + bush[2] / 2, y: bush[1] + bush[3] / 2 }); Object.assign(m.heroes[0], { x: 800, y: 480 }); S.step(m, [], STEP);
  const f = new W.Feed(m), a = f.join(0), b = f.join(1); f.look(); const seen = W.readSnapshot(f.pack(a), 2, m.camps.length, 14), own = W.readSnapshot(f.pack(b), 2, m.camps.length, 14);
  assert.equal(seen.heroes[1].hidden, true); assert.equal(seen.heroes[1].x, undefined); assert.equal(own.heroes[1].hidden, false);
});
test('whoever is knocked out may look round the whole field, but never sees a hidden enemy, and nobody else gets that view', () => {
  const heroes = [{ kind: 'badang', team: 0 }, { kind: 'kancil', team: 1 }], m = S.create({ seed: 3, heroes }), f = new W.Feed(m), g = f.join(0), [a, b] = m.heroes; for (let i = 0; i < 30 * 40; i++) { Object.assign(a, { x: 60, y: 480 }); Object.assign(b, { x: 612, y: 228 }); S.step(m, [{}, {}], STEP); f.look(); }
  const read = () => { g.unitsN = g.dotsN = -99; f.look(); return W.readSnapshot(f.pack(g), 2, m.camps.length, 14); }, hand = new W.Hand(); let n = 0;
  const say = (watch) => hand.take(W.readInput(W.packInput({ n: ++n, x: 0, y: 0, attack: false, target: 0, watch, cast: null, spell: 0, recall: 0 })), 0, g);
  say(W.ROAM); let s = read(); const far = m.laskar.filter((l) => Math.hypot(l.x - a.x, l.y - a.y) >= W.NEAR).length; assert.ok(far > 3); assert.equal(s.laskar.length, m.laskar.length - far, 'not while well'); assert.equal(s.dots.length, far);
  a.hp = 0; a.back = m.t + 9; s = read(); assert.equal(s.laskar.length, m.laskar.length); assert.equal(s.dots.length, 0); assert.ok(s.beasts.length >= m.camps.filter((c) => c.hp > 0).length); assert.equal(s.heroes[1].hidden, true); assert.equal(s.heroes[1].x, undefined);
  say(0); s = read(); assert.equal(s.laskar.length, m.laskar.length - far, 'back to one hero');
});
test('one guest, a good connection: the copy keeps up', () => {
  let hits = 0; const { m, guests: [g] } = play({ who: [1], delay: 0.02, jitter: 0.005, loss: 0, seconds: 120, seed: 8, watch: (q, m) => { hits += m.events.filter((e) => e.t === m.t && e.type === 'hit' && e.from === 2).length; } });
  assert.ok(part(g.far, 0.95) < 3, `others are off by ${part(g.far, 0.95).toFixed(1)}`); assert.ok(part(g.own, 0.5) < 8, `own hero off by ${part(g.own, 0.5).toFixed(1)}`); assert.ok(m.heroes[1].xp > 30 && hits > 3, 'the guest took part');
});
test('a press is one press: skills, spells, items and pings all arrive once', () => {
  const m = S.create({ seed: 1, heroes: [{ kind: 'belalang', team: 0, spell: 'lari' }] }), h = m.heroes[0], hand = new W.Hand(), f = new W.Feed(m), g = f.join(0); Object.assign(h, { x: 800, y: 480, manik: 5000 });
  const p = (o) => W.readInput(W.packInput({ n: 1, x: 0, y: 0, attack: false, target: 0, watch: 0, cast: null, spell: 0, recall: 0, ...o }));
  hand.take(p({ n: 5, cast: { id: 1, slot: 0, ax: 1, ay: 0 }, spell: 1 }), m.t, g); hand.take(p({ n: 6, cast: { id: 1, slot: 0, ax: 1, ay: 0 }, spell: 1 }), m.t, g); hand.ask({ buy: 'keris', tier: 1 }); hand.ask({ buy: 'keris', tier: 1 }); hand.ask({ ping: { kind: 'attack', x: 5, y: 5 } });
  let casts = 0, spells = 0; for (let i = 0; i < 30; i++) { S.step(m, [hand.input(h, m.t)], STEP); casts += m.events.filter((e) => e.type === 'cast' && e.t === m.t).length; spells += m.events.filter((e) => e.type === 'spell' && e.t === m.t).length; }
  assert.equal(casts, 1); assert.equal(spells, 1); assert.equal(h.items.join(), 'keris'); assert.equal(h.tiers.join(), '1', 'the same press twice buys once'); assert.equal(m.pings.length, 1);
  hand.take(p({ n: 4, x: 1 }), m.t, g); assert.equal(hand.x, 0, 'an older packet does not turn you round'); assert.equal(g.ack, 6);
});

test('a guest sees Pelita turn into the tiger and back, for a friend and for their own Pelita', () => {
  const m = S.create({ seed: 4, heroes: [{ kind: 'pelita', team: 0 }, { kind: 'pelita', team: 1 }, { kind: 'badang', team: 1 }] }), f = new W.Feed(m), h = m.heroes; m.nextWave = 1e9; m.towers.forEach((t) => { t.cd = 1e9; }); h.forEach((q, i) => { q.level = 6; Object.assign(q, { x: 780 + i * 25, y: 480 }); }); S.step(m, [], STEP);
  const g = f.join(1), M2 = new W.Mirror({ seed: 4, heroes: [{ kind: 'pelita', team: 0 }, { kind: 'pelita', team: 1 }, { kind: 'badang', team: 1 }], you: 1 }), c = M2.m.heroes, as = [0, 0], casts = [];
  for (let i = 0; i < 360; i++) {
    const cast = i === 30 ? { slot: 2, ax: 0, ay: 0 } : i === 70 ? { slot: 0, ax: 0, ay: 1 } : null; S.step(m, [{ cast }, { cast }], STEP); f.look(); if (i % 2) M2.take(f.pack(g), 100 + i * STEP); M2.step({}, 100 + i * STEP);
    [0, 1].forEach((n) => { if (S.tiger(c[n])) { as[n]++; assert.equal(S.range(c[n]), 24); assert.equal(S.skill(c[n], 0).id, 'sergap'); } }); M2.m.events.forEach((e) => { if (e.type === 'cast' && !casts.includes(e)) casts.push(e); });
  }
  as.forEach((n) => assert.ok(Math.abs(n * STEP - 8) < 0.4, `${(n * STEP).toFixed(1)} s as a tiger`)); assert.ok(!S.tiger(c[0]) && !S.tiger(c[1])); assert.ok(casts.some((e) => e.skill === 'sergap') && casts.some((e) => e.skill === 'cahaya'));
});
test('Pusaran on a guest\'s screen: it goes as far and stands where the host has it, who flies is told, and nobody jumps', () => {
  const heroes = [{ kind: 'bualang', team: 0 }, { kind: 'badang', team: 1 }, { kind: 'kancil', team: 1 }], m = S.create({ seed: 4, heroes }), f = new W.Feed(m), h = m.heroes; m.nextWave = 1e9; m.towers.forEach((t) => { t.cd = 1e9; }); h.forEach((q, i) => { q.level = 6; Object.assign(q, { x: 760 + [0, 45, 70][i], y: 480 + [0, 8, -44][i] }); }); S.step(m, [], STEP);
  const g = f.join(1), M2 = new W.Mirror({ seed: 4, heroes, you: 1 }), c = M2.m, flew = new Set(), late = [], hand = new W.Hand(); let far = 0, step = 0, was = null, stunned = 0, zone = null, there = 0;
  for (let i = 0; i < 150; i++) {
    S.step(m, [{ cast: i === 40 ? { slot: 1, ax: 1, ay: 0 } : null }, hand.input(h[1], m.t), {}], STEP); f.look(); const now = 100 + i * STEP;
    if (i % 2) late.push([i + 3, f.pack(g)]); const news = f.news(g); if (news.length) M2.news(JSON.parse(JSON.stringify(news))); while (late.length && late[0][0] <= i) M2.take(late.shift()[1], now);   // a tenth of a second late
    const out = M2.step({ x: i > 40 && i < 90 ? -1 : 0, y: 0 }, now); if (out && out.packet) hand.take(W.readInput(out.packet), m.t, g);
    c.events.forEach((e) => { if (e.type === 'whirled') flew.add(e.who); }); if (S.effect(c.heroes[1], 'stun')) stunned++;
    const z = c.zones.find((q) => q.kind === 'pusaran'), o = m.zones.find((q) => q.kind === 'pusaran'); if (z) { zone = { x: z.x, y: z.y }; there = 1; } if (o && z) far = Math.max(far, Math.abs(o.x - z.x));
    if (was && i > 20) step = Math.max(step, Math.hypot(c.heroes[1].x - was[0], c.heroes[1].y - was[1])); was = [c.heroes[1].x, c.heroes[1].y];
  }
  assert.ok(there && Math.abs(zone.x - 880) < 6 && Math.abs(zone.y - 480) < 1, `it stood at ${zone && zone.x}`); assert.ok(far < 45, `off by ${far.toFixed(0)}`); assert.deepEqual([...flew].sort(), [2, 3]); assert.ok(stunned > 18 && stunned < 30, `${stunned} steps in the air`);
  assert.ok(step < 12, `a jump of ${step.toFixed(1)}`); assert.ok(Math.hypot(h[1].x - c.heroes[1].x, h[1].y - c.heroes[1].y) < 6); assert.equal(c.zones.length, 0);
});
test('a guest sees the strongman, the stones and the beams where the host has them', () => {
  const kinds = new Set(), host = new Map(); let blows = 0, was = new Map();
  const all = () => kinds.has('tank') && kinds.has('manjanik') && kinds.has('sinar') && blows > 20;
  for (const seed of [21, 22, 23, 24]) { if (all()) break; host.clear(); was.clear(); play({ who: [1], delay: 0.04, seconds: 600, seed, until: all, watch: (g, m) => {   // the next match when this guest never came near an inner tower
    m.zones.forEach((z) => host.set(z.id, plain(z)));
    g.mirror.m.laskar.forEach((l) => { if (l.kind !== 'tank') return; kinds.add('tank'); if (l.act === 'attack' && (was.get(l.id) ?? 9) > l.actT) blows++; was.set(l.id, l.act === 'attack' ? l.actT : 9); });
    g.mirror.m.zones.forEach((z) => { if (z.kind !== 'manjanik' && z.kind !== 'sinar') return; kinds.add(z.kind); const o = host.get(z.id); assert.ok(o, 'a zone the host never had'); for (const k of ['by', 'team', 'shape', 'x', 'y', 'r', 'len', 'ax', 'ay', 'full']) if (o[k] !== undefined && typeof o[k] === 'number') assert.ok(Math.abs(o[k] - z[k]) < 0.02, `${z.kind} ${k}: ${z[k]} and ${o[k]}`); });
  } }); }
  assert.deepEqual([...kinds].sort(), ['manjanik', 'sinar', 'tank']); assert.ok(blows > 20, `${blows} blows`);
});
test('a guest sees every kind of laskar, and the archers\' arrows', () => {
  const kinds = new Set(); let arrows = 0, wrong = 0;
  play({ who: [1], delay: 0.04, seconds: 240, seed: 31, until: () => kinds.size >= 4 && arrows > 20, watch: (g, m) => {
    const real = new Map(m.laskar.map((l) => [l.id, l])); g.mirror.m.laskar.forEach((l) => { kinds.add(l.kind); const o = real.get(l.id); if (o && (o.kind !== l.kind || o.team !== l.team)) wrong++; });
    g.mirror.m.shots.forEach((s) => { const by = S.find(g.mirror.m, s.by); if (s.kind === 'laskar' && by && by.kind === 'panah') { arrows++; assert.equal(s.speed, D.laskar.panah.shot); } });
  } });
  assert.deepEqual([...kinds].filter((k) => k !== 'giant').sort(), ['panah', 'pipe', 'spear', 'tank']); assert.equal(wrong, 0); assert.ok(arrows > 20, `${arrows} arrows`);
});
test('a guest sees the Rentaka fire, its hits, and who is getting well at a Pancur', () => {
  const shots = [new Set(), new Set()], hits = [new Set(), new Set()], what = D.command.guard.id; let same = 0, all = 0, wells = 0;
  play({ who: [10], delay: 0.05, loss: 0.01, seconds: 45, seed: 23, watch: (g, m) => {
    if (m.t > 8 && m.t < 30) { const h = m.heroes.find((q) => !q.team), e = m.heroes.find((q) => q.team), p = C.post(m, 0, D.command.given[0]), G = m.guards[0]; h.x = m.t < 18 ? 60 : p.x; h.y = m.t < 18 ? 500 : p.y + 24; h.hp = h.max * 0.4; e.x = G.x + 50; e.y = G.y - 20; e.hp = e.max; }   // someone heals at the fountain, then at the Pancur, with an enemy close by
    [m, g.mirror.m].forEach((q, k) => { q.shots.forEach((s) => { if (s.kind === what) { assert.ok(C.isGuard(s.by)); assert.equal(s.speed, D.command.guard.speed); shots[k].add(s.id); } }); q.events.forEach((e) => { if (e.type === 'hit' && e.what === what) hits[k].add(e.id); }); });
    m.heroes.forEach((h, i) => { const a = !!C.spring(m, h) && C.healing(m, h), o = g.mirror.m.heroes[i], b = !!C.spring(g.mirror.m, o) && C.healing(g.mirror.m, o); if (h.team && !h.seen) return; if (a || b) { all++; if (a === b) same++; if (a) wells++; } }); } });
  assert.ok(shots[0].size > 30, shots[0].size + ' balls'); assert.ok(Math.abs(shots[0].size - shots[1].size) < shots[0].size * 0.2, `${shots[0].size} and ${shots[1].size} balls`); assert.ok(Math.abs(hits[0].size - hits[1].size) < 4 + hits[0].size * 0.2, `${hits[0].size} and ${hits[1].size} hits`); assert.ok(wells > 200 && same > all * 0.9, `${same} of ${all}`);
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
test('taps over a slow line: every one counts once, and a guest sees the quick hits, the finishing blow and their own ring', () => {
  let made = 0, taken = 0; const seen = { two: 0, three: 0, big: 0, news: 0, heat: 0, charge: 0 }, host = { three: 0, big: 0, news: 0 };
  // Kesuma stands beside an enemy who cannot fall, and taps five times a second for 20 s
  let f = 0, near = null; const set = (m) => { const h = m.heroes[1], e = m.heroes.find((o) => o.team !== h.team); near = e; h.x = 700; h.y = 380; h.hp = h.max; e.x = 720; e.y = 380; e.hp = e.max; e.bot = false; e.effects = []; };
  const old = W.Hand.prototype.input; W.Hand.prototype.input = function (h, t) { const out = old.call(this, h, t); taken += out.taps; return out; };
  try {
    play({ seed: 21, who: [1], delay: 0.09, jitter: 0.04, loss: 0.08, seconds: 24,
      input: (g, m) => { set(m); const q = g.mirror; if (!q.got || m.t > 20) return { x: 0, y: 0, attack: false, taps: 0, target: 0, cast: null }; f += 5 / 30; const n = f > 0.999 ? 1 : 0; f -= n; made += n; return { x: 0, y: 0, attack: false, taps: n, target: near.id, cast: null }; },
      watch: (g, m) => {
        for (const e of m.events) if (e.t === m.t) { if (e.type === 'hit' && e.from === 2 && e.what === 'attack') { if (e.hits === 3) host.three++; if (e.big) host.big++; } if (e.type === 'finisher' && e.who === 2) host.news++; }
        const c = g.mirror.m; for (const e of c.events) if (!e.counted) { e.counted = 1; if (e.type === 'hit' && e.from === 2 && e.what === 'attack') { if (e.hits === 2) seen.two++; if (e.hits === 3) seen.three++; if (e.big) seen.big++; } if (e.type === 'finisher' && e.who === 2) seen.news++; }
        if (m.t < 19) { seen.heat = Math.max(seen.heat, g.mirror.me.heat); seen.charge = Math.max(seen.charge, g.mirror.me.charge); }
      } });
  } finally { W.Hand.prototype.input = old; }
  assert.ok(made > 80); assert.ok(Math.abs(made - taken) <= 1, `${made} made, ${taken} taken`);
  assert.ok(host.three > 8 && host.big > 2, JSON.stringify(host)); assert.equal(seen.three, host.three); assert.equal(seen.big, host.big); assert.equal(seen.news, host.news);
  assert.ok(seen.heat > 0.8 && seen.charge > 2.5, JSON.stringify(seen));
});
test('the count of taps goes round after 16, an old packet adds nothing, and a leap in it is not believed', () => {
  const m = S.create({ seed: 1, heroes: B.lineup('badang', 'top', 1) }), h = m.heroes[0], hand = new W.Hand(), at = (n, taps) => { hand.take(W.readInput(W.packInput({ n, x: 0, y: 0, attack: false, taps, target: 0, watch: 0, cast: null, spell: 0, recall: 0 })), 0); return hand.input(h, 0).taps; };
  assert.deepEqual([at(1, 0), at(2, 1), at(3, 1), at(4, 15), at(5, 16), at(6, 18), at(7, 18)], [0, 1, 0, 0, 1, 2, 0]); assert.equal(at(4, 17), 0, 'an old one'); assert.equal(at(8, 25), 3, 'three at most in one step'); assert.equal(at(9, 25), 0);
});
test('a hero of your own on a guest\'s screen: the same look, weapon, skills, health and aura as at the host, with the tiger, the whirlwind and the great leap', () => {
  const one = { look: 21, weapon: 'silat', skills: ['semaun', 'bualang', 'pelita'], cat: 'speed' }, two = { look: 3, weapon: 'sumpit', skills: ['kancil', 'lampai', 'badang'], cat: 'health' };
  const heroes = [{ mix: one, aura: 'flame', team: 0 }, { mix: two, aura: 'halo', team: 1 }, { kind: 'badang', aura: 'rings', team: 1 }], m = S.create({ seed: 4, heroes: plain(heroes) }), f = new W.Feed(m), h = m.heroes; m.nextWave = 1e9; m.towers.forEach((t) => { t.cd = 1e9; });
  h.forEach((q, i) => { S.gain(m, q, 1500, 0); q.rises = i; Object.assign(q, { x: 760 + i * 30, y: 480 }); }); S.step(m, [], STEP);
  const g = f.join(1), M2 = new W.Mirror({ seed: 4, heroes: plain(heroes), you: 1 }), c = M2.m.heroes; let tiger = 0, zone = 0, leap = 0;
  for (let i = 0; i < 260; i++) {
    const cast = { 30: 1, 100: 2 }[i], cast2 = i === 60 ? 2 : i === 200 ? 0 : undefined, press = (slot) => ({ cast: slot === undefined ? null : { slot, ax: 0.6, ay: 0 } });
    S.step(m, [press(cast), press(cast2)], STEP); f.look(); const now = 100 + i * STEP, news = f.news(g); if (news.length) M2.news(plain(news)); if (i % 2) M2.take(f.pack(g), now); M2.step({}, now);
    if (S.tiger(h[0]) && S.tiger(c[0])) tiger++; if (m.zones.some((z) => z.kind === 'pusaran') && M2.m.zones.some((z) => z.kind === 'pusaran')) zone++; if (S.effect(h[1], 'aloft') || h[1].act === 'ult') leap++;
  }
  h.forEach((q, i) => { assert.equal(c[i].kind, q.kind); assert.equal(c[i].look, q.look); assert.deepEqual(plain(c[i].mix || null), plain(q.mix || null)); assert.ok(Math.abs(c[i].max - q.max) <= 1, q.max + ' and ' + c[i].max); assert.equal(c[i].rises, q.rises); });
  assert.equal(S.spec(c[0]).skills.map((k) => k.id).join(), 'langkah,pusaran,cahaya'); assert.equal(S.spec(c[1]).skills.map((k) => k.id).join(), 'lompat,bulatan,bumi');
  assert.ok(tiger > 100, 'the tiger for ' + tiger + ' steps'); assert.ok(zone > 20, 'the whirlwind for ' + zone); assert.ok(leap > 5, 'the leap'); assert.ok(c[1].cds[2] > 30, 'the guest knows how long the leap still has to wait'); assert.ok(Math.abs(c[1].cds[2] - h[1].cds[2]) < 0.6);
});
test('Sekawan over a slow line: a guest switches between the three, and everybody sees who is on the field, his skills and the three of them together', () => {
  for (const delay of [0.02, 0.09]) {
    const heroes = [{ kind: 'sekawan', team: 0 }, { kind: 'sekawan', team: 1 }, { kind: 'badang', team: 1 }], m = S.create({ seed: 6, heroes: plain(heroes) }), f = new W.Feed(m), hand = new W.Hand(), sides = [0, 1].map((i) => ({ g: f.join(i), q: new W.Mirror(plain({ seed: 6, heroes, you: i })), down: [], news: [] })), up = [], asks = [];
    m.nextWave = 1e9; m.towers.forEach((t) => { t.cd = 1e9; }); m.camps.forEach((b) => { b.back = 1e9; }); m.heroes.forEach((q, i) => { S.gain(m, q, 1500, 0); Object.assign(q, { x: [700, 860, 790][i], y: 480 }); });
    const want = { 30: { swap: 2 }, 40: { swap: 2 }, 50: 0, 230: { swap: 3 }, 245: 0, 440: { swap: 1 }, 455: 0, 500: 2 }, did = [], seen = [0, 1].map(() => ({ who: [], what: new Set(), wrong: 0, all: 0, swaps: 0, last: 0 })); let now = 50, held = null, press = 0;
    for (let i = 0; i < 640; i++) {
      now += STEP; const w = want[i], me = sides[0].q.m.heroes[0]; if (typeof w === 'number') held = { slot: w, ax: 0.8, ay: 0, press: ++press }; const out = sides[0].q.step({ ...(w && w.swap ? w : {}), ...(held ? { cast: held } : {}) }, now); if (held && me.cds[held.slot] <= 0) held = null;
      if (out && out.packet) up.push([now + delay, out.packet]); if (out && out.ask) asks.push([now + delay, JSON.stringify(out.ask)]); sides[1].q.step({}, now);
      while (up.length && up[0][0] <= now) hand.take(W.readInput(up.shift()[1]), m.t, sides[0].g); while (asks.length && asks[0][0] <= now) hand.ask(JSON.parse(asks.shift()[1]));
      S.step(m, [hand.input(m.heroes[0], m.t)], STEP); did.push(...m.events.filter((e) => e.t === m.t && (e.type === 'cast' || e.type === 'swap')).map((e) => e.type === 'swap' ? 'to ' + e.to : e.skill)); f.look();
      sides.forEach((s, k) => { if (i % 2 === k) s.down.push([now + delay, f.pack(s.g)]); const l = f.news(s.g); if (l.length) s.news.push([now + delay, JSON.stringify(l)]); while (s.news.length && s.news[0][0] <= now) s.q.news(JSON.parse(s.news.shift()[1])); while (s.down.length && s.down[0][0] <= now) s.q.take(s.down.shift()[1], now);
        const c = s.q.m, h = c.heroes[0], z = seen[k]; if (z.who.at(-1) !== h.who) z.who.push(h.who); c.shots.forEach((o) => { if (o.line) z.what.add(o.kind); }); c.zones.forEach((o) => z.what.add(o.kind)); c.events.forEach((e) => { if (e.id > z.last) { z.last = e.id; if (e.type === 'swap') z.swaps++; } }); if (i > 10) { z.all++; if (h.who !== m.heroes[0].who) z.wrong++; } });
    }
    assert.deepEqual(did, ['to 1', 'durian', 'to 2', 'nada', 'to 0', 'asap', 'empat'], `${delay * 2000} ms: ${did}`);
    seen.forEach((z, k) => { assert.deepEqual(z.who, [0, 1, 2, 0], 'guest ' + k); assert.equal(z.swaps, 3); for (const id of ['durian', 'nada', 'asap', 'empat']) assert.ok(z.what.has(id), `guest ${k} never saw ${id}: ${[...z.what]}`); assert.ok(z.wrong / z.all < 0.06, `${z.wrong} of ${z.all}`); });
    const h = m.heroes[0], c = sides[0].q.m.heroes[0]; for (const i of [1, 2]) for (const n of [0, 1]) assert.ok(Math.abs(c.bench[i][n] - h.bench[i][n]) < 0.6, 'what the others still have to wait'); assert.ok(sides[1].q.m.zones.every((z) => z.kind !== 'empat' || Math.hypot(z.x - sides[1].q.m.heroes[0].x, z.y - sides[1].q.m.heroes[0].y) < 14), 'the three stay with him');
  }
  const m = S.create({ seed: 1, heroes: [{ kind: 'badang', team: 0 }] }), q = new W.Mirror({ seed: 1, heroes: [{ kind: 'badang', team: 0 }], you: 0 }); for (const e of [{ type: 'swap', who: q.m.heroes[0].id, to: 2, x: 1, y: 1 }, { type: 'swap', who: 99, to: 1 }, { type: 'swap', who: q.m.heroes[0].id, to: 9, x: 1, y: 1 }]) q.news([[1, { id: 1, t: 0, ...e }]]); assert.equal(q.m.heroes[0].who, 0, 'nobody else changes places');
});
test('back after losing the connection: a new copy in the middle of the match', () => {
  const { m, feed } = play({ who: [1], delay: 0.05, seconds: 150, seed: 12 }), start = plain({ seed: 12, heroes: m.heroes.map((h) => ({ kind: h.kind, team: h.team, job: h.job, name: h.name, spell: h.spell })), leaders: m.leaders.map((L) => ({ name: L.name, bot: L.bot })), you: 1, resume: feed.resume() });
  const g = feed.join(1), q = new W.Mirror(start); let now = 900; const inputs = [], orders = [], jumped = {}, grown = {};   // who has just gone home or come back, or grown a level: a guest sees that a step or two later
  for (let i = 0; i < 90; i++) { now += STEP; m.heroes[1].bot = true; const at = m.heroes.map((h) => ({ x: h.x, y: h.y, max: h.max })); B.fill(m, inputs, 'normal'); C.fill(m, orders, 'normal'); S.step(m, inputs, STEP, orders); feed.look(); if (i % 2 === 0) q.take(feed.pack(g), now); q.news(feed.news(g)); q.step({}, now); m.heroes.forEach((h, n) => { if (S.dist(h, at[n]) > 60) jumped[n] = i; if (h.max !== at[n].max) grown[n] = i; }); }
  assert.ok(Math.abs(q.m.t - m.t) < 0.4, 'the same time'); assert.equal(q.m.phase, 'play');
  q.m.heroes.forEach((h, i) => { const o = m.heroes[i]; if (o.hp > 0 && h.hp > 0 && (h.seen || h.team === q.me.team) && !(jumped[i] > 84)) assert.ok(S.dist(h, o) < 45, `hero ${i} off by ${S.dist(h, o)}`); if (!(grown[i] > 84)) assert.equal(h.max, o.max); assert.equal(h.items.join(), o.items.join()); assert.equal(h.tiers.join(), o.tiers.join()); });
  q.m.towers.forEach((t, i) => { const o = m.towers[i], fresh = m.t - o.hurtT < 1.5 || o.fix > 0; assert.ok(Math.abs(Math.ceil(t.hp) - Math.ceil(o.hp)) <= (fresh ? 120 : 0), `tower ${i}: ${t.hp} and ${o.hp}`); });   // one that is being hit or repaired right now may be a moment behind assert.ok(q.m.laskar.length + q.m.far.length > m.laskar.length * 0.7);
  assert.equal(q.m.events.filter((e) => e.type === 'start').length, 0, 'no second beginning');
});
test('a match longer than 36 minutes: the steps no longer fit into a packet, and the guest goes on all the same', () => {
  const { m, feed } = play({ who: [1], delay: 0.05, seconds: 20, seed: 12 }); m.n = 65500; m.t = m.n * STEP; m.nextWave = m.t + 1;
  const start = plain({ seed: 12, heroes: m.heroes.map((h) => ({ kind: h.kind, team: h.team, job: h.job, name: h.name, spell: h.spell })), leaders: m.leaders.map((L) => ({ name: L.name, bot: L.bot })), you: 1, resume: feed.resume() });
  const g = feed.join(1), q = new W.Mirror(start); let now = 900; const inputs = [], orders = [];
  for (let i = 0; i < 150; i++) { now += STEP; m.heroes[1].bot = true; B.fill(m, inputs, 'normal'); C.fill(m, orders, 'normal'); S.step(m, inputs, STEP, orders); feed.look(); if (i % 2 === 0) q.take(feed.pack(g), now); q.news(feed.news(g)); q.step({}, now); }
  assert.ok(m.n > 65536 + 100); assert.ok(Math.abs(q.m.t - m.t) < 0.4, `the guest is at ${q.m.t}, the host at ${m.t}`); assert.ok(q.m.laskar.length > 0, 'a new wave is seen');
});

// ------------------------------------------------------------------ the Commanders
const post = (p) => [p.kind, p.level, Math.ceil(p.hp), p.max, p.paid], small = (o) => { const m = S.create({ seed: 1, heroes: [{ kind: 'badang', team: 0 }, { kind: 'kancil', team: 1 }], leaders: [{ name: 'Idris', bot: false }, { bot: false }] }); m.heroes.forEach((h) => { h.bot = false; }); Object.assign(m.leaders[0], { bekal: 5000 }, o); return m; };
test('an order is one order: every kind arrives, the same press twice does nothing more, and rubbish is dropped', () => {
  const m = small({ strikeCd: 0 }), hand = new W.Hand(), L = m.leaders[0], T = m.towers.find((t) => t.team === 0 && t.tier === 'outer'), done = []; m.nextWave = 1e9; T.hp = 100;
  const send = (o) => { hand.ask(JSON.parse(JSON.stringify({ order: o }))); S.step(m, [], STEP, [hand.order(), null]); done.push(...m.events.filter((e) => e.type === 'order' && e.t === m.t).map((e) => e.do)); };
  for (const o of [{ do: 'build', place: 1, kind: 'lela' }, { do: 'raise', place: 1, level: 2 }, { do: 'better', id: T.id, kind: 'garang', level: 1 }, { do: 'repair', id: T.id }, { do: 'send', lane: 2, kind: 'tank' }, { do: 'strike', x: 700, y: 200 }, { do: 'ping', kind: 'defend', x: 300, y: 300 }]) { send(o); send(o); }
  assert.deepEqual(done, ['build', 'raise', 'better', 'repair', 'send', 'strike']); assert.equal(m.posts[1].level, 2); assert.equal(m.pings.length, 1);
  const was = L.bekal; for (const o of [null, 5, 'build', {}, { do: 'build' }, { do: 'build', place: -1, kind: 'lela' }, { do: 'build', place: 2, kind: 'constructor' }, { do: 'raise', place: 1, level: 9 }, { do: 'strike', x: 'a', y: null }, { do: 'send', lane: 7, kind: 'spear' }, { do: 'win' }]) send(o); assert.ok(L.bekal >= was); assert.equal(done.length, 6);
  for (let i = 0; i < 20; i++) hand.ask({ order: { do: 'sell', place: 1 } }); assert.ok(hand.asks.length <= 8, 'they do not pile up');
});
test('a Commander sees the whole field and their own purse, but no hidden enemy and not the other purse', () => {
  const m = small({ bekal: 321, send: ['', 'spear', 'tank'] }), bush = LC.MobaMap.bushes[0]; m.leaders[1].bekal = 999; Object.assign(m.heroes[1], { x: bush[0] + bush[2] / 2, y: bush[1] + bush[3] / 2 }); Object.assign(m.heroes[0], { x: 800, y: 480 }); C.obey(m, m.leaders[0], { do: 'build', place: 4, kind: 'damak' }); m.leaders[0].bekal = 321;
  S.step(m, [], STEP); m.laskar.push(...[[200, 200], [1500, 900]].map(([x, y], i) => ({ id: 900 + i, type: 'laskar', team: i, kind: 'spear', lane: 0, x, y, fx: 1, act: 'walk', hp: 10, max: 20, effects: [] })));
  const f = new W.Feed(m), g = f.join(-1, 0), h = f.join(1); m.events.push({ id: ++m.lastEvent, t: m.t, type: 'stun', who: 2, x: m.heroes[1].x, y: m.heroes[1].y }); f.look(); const stuns = (x) => x.events.filter((e) => e[1].type === 'stun').length; assert.equal(stuns(g), 0, 'nothing of what the hidden one does'); assert.equal(stuns(h), 1);
  const s = W.readSnapshot(f.pack(g), 2, m.camps.length, 14), o = W.readSnapshot(f.pack(h), 2, m.camps.length, 14);
  assert.equal(s.chief, true); assert.equal(s.me.bekal, 321); assert.deepEqual(plain(s.me.send), ['', 'spear', 'tank']); assert.equal(s.heroes[1].hidden, true); assert.equal(s.heroes[1].x, undefined); assert.equal(s.laskar.length, 2, 'both ends of the field'); assert.equal(s.posts.length, 18); assert.equal(s.posts[4].hp, 700);
  assert.equal(o.chief, false); assert.equal(o.me.bekal, undefined); assert.equal(o.posts[4].hp, 700, 'the heroes see what was built');
  const q = new W.Mirror(plain({ seed: 1, heroes: [{ kind: 'badang', team: 0 }, { kind: 'kancil', team: 1 }], leaders: [{ name: 'Idris', bot: false }, { bot: false }], you: -1, lead: 0 })); q.take(f.pack(h), 50); assert.equal(q.m.leaders[0].bekal, D.command.start, 'a hero\'s packet does not fit a Commander');
});
test('a guest who commands builds, betters, repairs and strikes over a slow line, and every copy shows it', () => {
  let same = 0, seen = 0; const { m, guests } = play({ who: [10, 1, 11], delay: 0.075, loss: 0.02, seconds: 420, seed: 31, until: (m) => m.t > 400, watch: (g, m) => {
    if (m.n === 3000) m.towers.filter((t) => t.tier === 'core').forEach((t) => { if (!t.betterN) { m.leaders[t.team].bekal += 150; C.obey(m, m.leaders[t.team], { do: 'better', id: t.id, kind: 'kukuh', level: 1 }); } });
    if (m.n % 90) return; const a = JSON.stringify(m.posts.map((p) => [p.kind, p.level])), b = JSON.stringify(g.mirror.m.posts.map((p) => [p.kind, p.level])); seen++; if (a === b) same++; } });
  const [a, h, b] = guests, news = (g, d) => m.leaders[g.lead].spent > 0 && d; assert.ok(m.leaders[0].built > 3 && m.leaders[1].built > 3, 'both built'); assert.ok(m.leaders[0].stopped > 5); assert.ok(news(a, 1) && news(b, 1)); assert.ok(same > seen * 0.9, `${same} of ${seen}`);
  for (const g of [a, b]) { const L = m.leaders[g.lead], q = g.mirror.chief; assert.ok(Math.abs(L.bekal - q.bekal) < 25, `${L.bekal} and ${q.bekal}`); assert.ok(Math.abs(L.strikeCd - q.strikeCd) < 0.5); }
  for (const g of guests) m.posts.forEach((p, i) => { const q = g.mirror.m.posts[i]; if (p.hp > 0 && q.hp > 0 && m.t - p.hurtT > 1 && !(p.fix > 0)) assert.deepEqual(post(q), post(p)); });
  assert.ok(h.mirror.m.towers.some((t) => t.betterN > 0), 'old towers made better'); m.towers.forEach((t, i) => assert.equal(h.mirror.m.towers[i].max, t.max));
});
test('what a Commander earns is told to them alone, and every copy knows who the villagers are running to and how many heroes each beat', () => {
  const m = S.create({ seed: 9, heroes: [['badang', 0], ['semaun', 1]].map(([kind, team], i) => ({ kind, team, job: D.jobOrder[i], name: 'H' + i })), leaders: [{ name: 'Idris' }, { name: 'Jelutong' }] }), feed = new W.Feed(m), feeds = [feed.join(-1, 0), feed.join(-1, 1), feed.join(0, -1)]; m.nextWave = 1e9; S.step(m, [], STEP); feed.look();
  const told = (f) => f.events.concat(f.news || []).map((q) => q[1].type), L = m.leaders[0], h = m.heroes[1]; h.hp = h.max * 0.2; S.hurt(m, h, 5, L, D.command.strike.id); const t = m.towers.find((q) => q.team === 0 && q.tier === 'outer' && q.lane === 0); t.hp = 300; L.bekal = 500; S.step(m, [], STEP, [{ do: 'repair', id: t.id }, null]); feed.look();
  assert.ok(told(feeds[0]).includes('earn')); assert.ok(!told(feeds[1]).includes('earn'), 'not the other Commander'); assert.ok(!told(feeds[2]).includes('earn'), 'not a hero'); feeds.forEach((f) => assert.ok(told(f).includes('ko')));
});
test('a guest sees the armour of both Tiang Seri, when it comes down, the orang kampung at work, and when it stands again', () => {
  let shy = 0, act = 0, looks = 0; const { m, guests } = play({ who: [10, 7], delay: 0.075, loss: 0.02, seconds: 75, seed: 41, until: (m) => m.t > 70, watch: (g, m) => {
    const c = C.heart(m, 0), q = m.crews[0]; if (m.n === 600) { c.armour = 5; m.towers.forEach((t) => { if (!t.team && t.tier === 'inner' && t.lane === 1) t.hp = 0; }); } if (m.n === 630 && c.armour > 0) { m.leaders[0].bekal = 600; m.leaders[0].bot = false; S.hurt(m, c, 500, null, 'laskar'); }
    if (m.t < 25 || m.t > 60) return; const o = g.mirror.m.crews[0]; looks++; if (o.act === q.act && o.calls === q.calls && Math.abs(o.done - q.done) < 0.12) act++; if (o.shy === q.shy) shy++; } });
  const c = C.heart(m, 0), q = m.crews[0]; assert.equal(q.calls, 1, 'the guest who commands called them'); assert.ok(c.armour > 0, 'it stands again'); assert.ok(act > looks * 0.9 && shy > looks * 0.9, `${act} and ${shy} of ${looks}`);
  for (const g of guests) { const o = g.mirror.m; [0, 1].forEach((t) => assert.ok(Math.abs(C.heart(o, t).armour - C.heart(m, t).armour) < 1.01)); const heard = g.heard || []; assert.equal(o.crews.length, 2); }
  const f = new W.Feed(m), w = f.join(5), e = { id: ++m.lastEvent, t: m.t, type: 'armour', tower: c.id, team: 0, on: false, x: c.x, y: c.y, by: 0 }; m.events.push(e); f.look(); const news = f.news(w).map((n) => n[1]).filter((n) => n.type === 'armour'); assert.equal(news.length, 1, 'everybody hears of it'); assert.ok(news[0].on === false && news[0].tower === c.id);
  const p = guests[0].mirror, had = p.m.events.length; [{ ...news[0], tower: 999 }, { ...news[0], team: 1 }, { ...news[0], tower: 'x' }].forEach((n) => p.note(plain(n), 0)); assert.equal(p.m.events.length, had, 'rubbish is dropped'); p.note(plain(news[0]), 0); assert.equal(p.m.events.length, had + 1);
  const r = f.result(); assert.equal(r.armour.length, m.towers.length); p.finish(plain(r)); p.end(); assert.equal(C.heart(p.m, 0).armour, Math.ceil(c.armour));
});
test('Titian Pelangi over a slow line: a guest calls, a guest accepts, a guest declines, and every copy ends in the same place', () => {
  const heard = {}, seen = {}; let jump = 0; const { m, guests } = play({ who: [10, 1, 3, 7], delay: 0.12, loss: 0.03, seconds: 60, seed: 23, until: (m) => m.t > 45, watch: (g, m) => {
    m.leaders[0].bot = false; if (m.t > 20 && m.t < 29) m.heroes.forEach((h, i) => { if (i < 5 && !h.bridge && !h.stay && m.t < 20.1) { h.hp = h.max; h.x = 640 + i * 30; h.y = 470; } if (h.hp < h.max) h.hp = h.max; });
    g.mirror.m.events.forEach((e) => { const k = g.i + e.type + e.who; if (/^(offer|reply|lift|landed|order)$/.test(e.type) && (e.type !== 'order' || e.do === 'call') && !heard[k + e.do]) { heard[k + e.do] = 1; (seen[g.i] = seen[g.i] || []).push(e.type + (e.type === 'reply' ? (e.yes ? '+' : '-') : '') + (e.who < 11 ? e.who : '')); } });
  }, input: (g, m) => { const c = g.mirror.m; if (g.i < 0) return m.t > 22 && !g.done ? (g.done = 1, { do: 'call' }) : null; const b = c.heroes[g.i].bridge; if (b && !b.yes && !g.said) { g.wait = (g.wait || 0) + 1; if (g.wait === 20) { g.said = 1; return { x: 0, y: 0, answer: g.i === 1 ? 1 : -1 }; } } return {}; } });
  const [chief, yes, no, foe] = guests; assert.equal(m.leaders[0].called, true); assert.equal(chief.mirror.chief.called, true, 'the button stays used'); assert.ok(seen[1].includes('offer2') && seen[1].includes('reply+2') && seen[1].includes('lift2') && seen[1].includes('landed2'), seen[1].join()); assert.ok(seen[3].includes('offer4') && seen[3].includes('reply-4') && !seen[3].includes('landed4'), seen[3].join());
  for (const id of [2, 4]) assert.ok(seen[-1].some((s) => s.startsWith('reply') && s.endsWith(id)), 'the Commander reads every answer: ' + seen[-1].join()); assert.ok(seen[7].includes('order') && !seen[7].some((s) => /^(offer|reply)/.test(s)), 'the other side hears of the call and no more: ' + seen[7].join());
  assert.equal(yes.mirror.me.bridge, null); assert.ok(S.dist(m.heroes[1], yes.mirror.me) < 25, 'no rubber band after the landing'); assert.ok(m.heroes[1].x < 420 && no.i === 3);
});
test('Ketupat and Serbu over a slow line: a guest gives both orders, and every copy sees the food, who took it, and the spirits that rush', () => {
  const seen = {}; let rushed = 0, wild = 0, lying = 0, same = 0; const { m, guests } = play({ who: [10, 7], delay: 0.1, loss: 0.03, seconds: 145, seed: 29, until: (m) => m.t > 140, watch: (g, m) => {
    m.leaders[0].bot = false; m.leaders[0].bekal = Math.max(m.leaders[0].bekal, 300); if (m.t > 121 && m.t < 128) { const h = m.heroes[6], b = m.camps.filter((c) => c.home === 0 && c.hp > 0)[3]; h.hp = h.max; if (b && m.t < 124) { h.x = b.hx + 120; h.y = b.hy; } }
    const c = g.mirror.m; if (m.t > 30 && m.t < 60) { lying++; if (c.food.length === m.food.length) same++; } if (m.t > 122) { const n = m.camps.filter((b) => b.rush > m.t).length, k = c.camps.filter((b) => b.rush > c.t).length; if (n) rushed++; if (n && k) wild++; }
    c.events.forEach((e) => { if (e.type === 'food' || e.type === 'rush' || e.type === 'eat') { const k = (seen[g.i] = seen[g.i] || {}); k[e.type + (e.food || e.team) + (e.items ? e.items.length : '')] = 1; } });
  }, input: (g, m) => { if (g.i >= 0) return {}; const c = g.mirror.m, L = g.mirror.chief; if (m.t > 32 && !g.fed) { g.fed = 1; return { do: 'feed', x: 420, y: 480 }; } if (c.t > 122 && !g.sent && !C.refuse(c, L, { do: 'rush' })) { g.sent = 1; return { do: 'rush' }; } return null; } });
  const chief = guests.find((g) => g.i < 0); assert.ok(chief.fed && chief.sent, 'both orders were given'); assert.ok(m.leaders[0].spent >= D.command.feed.cost + D.command.rush.cost); for (const g of guests) { const k = Object.keys(seen[g.i] || {}); assert.ok(k.includes('food03'), k.join()); assert.ok(k.includes('rush0'), k.join()); assert.deepEqual(plain(g.mirror.m.food.map((f) => f.id)), plain(m.food.map((f) => f.id))); }
  assert.ok(same > lying * 0.8, same + ' of ' + lying); assert.ok(rushed > 30 && wild > rushed * 0.3, wild + ' of ' + rushed); assert.ok(Math.abs(chief.mirror.chief.rushCd - m.leaders[0].rushCd) < 1);
  const f = new W.Feed(m); m.food.length = 0; C.dish(m, { team: 1, sx: 640, sy: 300, items: [[9, 500, 480, 1], [10, 520, 480, 1.2]] }, m.t); const back = plain(f.resume()), q = new W.Mirror(plain({ seed: 1, heroes: m.heroes.map((h) => ({ kind: h.kind, team: h.team })), leaders: [{}, {}], you: 1, resume: back })); assert.deepEqual(plain(q.m.food.map((v) => [v.id, v.team, v.x])), [[9, 1, 500], [10, 1, 520]]);
  const had = q.m.events.length; [{ type: 'food', who: C.LEADER, team: 1, items: [] }, { type: 'food', who: 1, team: 0, x: 1, y: 1, sx: 1, sy: 1, items: [] }, { type: 'eat', who: 99, food: 1 }, { type: 'rush', who: C.LEADER, team: 0, kind: 'nobody', on: [1] }, { type: 'rush', who: C.LEADER, team: 0, kind: 'mayang' }].forEach((n) => q.note(n, 0)); assert.equal(q.m.events.length, had, 'rubbish is dropped');
  q.note(plain({ type: 'eat', who: 1, food: 9, team: 1, stolen: true, amount: 20, x: 500, y: 480 }), 0); assert.deepEqual(plain(q.m.food.map((v) => v.id)), [10]);
});
test('the crowd calls over a slow line: every copy hears whom, from which stand, sees the Ketupat, and whoever comes back late finds both', () => {
  const heard = {}; let open = 0, same = 0; const { m, guests } = play({ who: [1, 10], delay: 0.1, loss: 0.03, seconds: 172, seed: 31, until: (q) => q.t > 168, watch: (g, q) => {
    if (q.t > 149 && q.t < 150) { const h = q.heroes[1]; h.x = 600; h.y = 300; h.hp = h.max * 0.2; } const c = g.mirror.m, k = heard[g.i] = heard[g.i] || {}; if (q.t > 150.5 && q.t < 166) { open++; if (!c.crowd[0] === !q.crowd[0] && (!q.crowd[0] || c.crowd[0].who === q.crowd[0].who && c.crowd[0].on === q.crowd[0].on)) same++; }
    c.events.forEach((e) => { if (e.type === 'shout' || e.type === 'treat') k[e.type + e.team] = [e.who, e.on, e.n]; }); q.events.forEach((e) => { if (e.type === 'shout' || e.type === 'treat') (heard.host = heard.host || {})[e.type + e.team] = [e.who, e.on, e.n]; });
  } });
  assert.ok(heard.host.shout0 && heard.host.shout1); for (const g of guests) assert.deepEqual(plain(heard[g.i]), plain(heard.host)); assert.ok(same > open * 0.9, same + ' of ' + open);
  const seats = LC.MobaCrowd.SEATS, h = m.heroes[1]; m.food.length = 0; m.crowd = [{ who: 2, on: seats[0][1], t: m.t - 3, until: m.t + 12 }, null]; C.dish(m, { who: 2, team: 0, sx: 640, sy: 300, items: [[9, 500, 480, 1]] }, m.t); const start = { seed: 1, heroes: m.heroes.map((q) => ({ kind: q.kind, team: q.team })), leaders: [{}, {}], you: 1 };
  const back = W.safeResume(plain(new W.Feed(m).resume())), q = new W.Mirror(plain({ ...start, resume: back })); assert.deepEqual(plain(q.m.food.map((v) => [v.id, v.x])), [[9, 500]], 'the food on the ground, also after it was made safe'); assert.equal(q.m.crowd[0].who, 2); assert.equal(q.m.crowd[0].on, seats[0][1]); assert.equal(q.m.crowd[1], null);
  for (const junk of [[[2, 99, 1, 2], 5], [[7, seats[0][0], 1, 2]], 'x', [[2, seats[0][0], 'a', 2]]]) assert.deepEqual(plain(new W.Mirror(plain({ ...start, resume: { ...back, crowd: junk } })).m.crowd), [null, null]);
  const had = q.m.events.length, on = seats[0][0]; [{ type: 'shout', who: 7, team: 0, on, n: 1, help: true }, { type: 'shout', who: 2, team: 0, on: seats[1][0], n: 1 }, { type: 'shout', who: 2, team: 0, on, n: 'x' }, { type: 'treat', who: 2, team: 0, on, n: 1, x: 1 }, { type: 'shrug', who: 99, team: 0, on, n: 1 }].forEach((e) => q.note(e, 0)); assert.equal(q.m.events.length, had, 'rubbish is dropped'); assert.ok(h);
});
test('Balik leaves a mark for everybody in the room, and a hidden hero leaves one only for their own side', () => {
  const m = small({}), bush = LC.MobaMap.bushes[0], [a, b] = m.heroes, f = new W.Feed(m), own = f.join(0), foe = f.join(1), chief = f.join(-1, 1), marks = (g) => f.news(g).map((q) => q[1]).filter((q) => q.type === 'mark');
  Object.assign(b, { x: 1200, y: 480 }); Object.assign(a, { x: 500, y: 480, recall: D.times.recall - STEP / 2 }); S.step(m, [], STEP); f.look(); const all = [own, foe, chief].map(marks);
  all.forEach((n) => { assert.equal(n.length, 1); assert.deepEqual(plain([n[0].who, n[0].x, n[0].y]), [1, 500, 480]); });
  Object.assign(a, { x: bush[0] + bush[2] / 2, y: bush[1] + bush[3] / 2, recall: 0 }); a.loud = -9; S.step(m, [], STEP); assert.equal(a.seen, false); a.recall = D.times.recall - STEP / 2; S.step(m, [], STEP); f.look();
  assert.deepEqual([own, foe, chief].map((g) => marks(g).length), [1, 0, 0]);
  const q = new W.Mirror(plain({ seed: 1, heroes: m.heroes.map((h) => ({ kind: h.kind, team: h.team })), leaders: [{}, {}], you: 1 })), had = q.m.events.length;
  [{ type: 'mark', who: 99, x: 1, y: 1 }, { type: 'mark', who: 1, x: 'a', y: 1 }, { type: 'mark', who: 1 }].forEach((n) => q.note(n, 0)); assert.equal(q.m.events.length, had, 'rubbish is dropped');
  q.note(plain(all[1][0]), 300); assert.equal(q.m.events.length, had + 1, 'a late one is still shown'); assert.ok(Math.abs(q.m.events[had].ago - 300 * STEP) < 1e-6, 'and as old as it is');
  q.note(plain(all[1][0]), 40 / STEP); assert.equal(q.m.events.length, had + 1, 'but not one that has faded');
});
test('Titian Pelangi: a hidden hero who goes up is not given away, and an answer can still be given after coming back', () => {
  const m = small({}), bush = LC.MobaMap.bushes[0], [a, b] = m.heroes, f = new W.Feed(m); Object.assign(a, { x: bush[0] + bush[2] / 2, y: bush[1] + bush[3] / 2 }); Object.assign(b, { x: a.x + 300, y: a.y }); S.step(m, [], STEP); assert.equal(a.seen, false); const near = f.join(1), chief = f.join(-1, 1), own = f.join(-1, 0);
  C.obey(m, m.leaders[0], { do: 'call' }); f.look(); const back = f.resume(); assert.ok(back.asked[0] > 5 && !back.asked[1]); assert.deepEqual(plain(back.called), [true, false]);
  const late = new W.Mirror(plain({ seed: 1, heroes: m.heroes.map((h) => ({ kind: h.kind, team: h.team })), leaders: [{ name: 'Idris' }, {}], you: 0, resume: back })), e = late.m.events.find((q) => q.type === 'offer'); assert.ok(e && e.who === 1 && e.last > 5 && late.me.bridge && late.m.leaders[0].called, 'asked again');
  S.step(m, [{ x: 0, y: 0, answer: 1 }], STEP); f.look(); const got = (g) => g.events.concat(g.news).map((q) => q[1].type); assert.ok(m.events.some((q) => q.type === 'lift')); assert.ok(!got(near).includes('lift') && !got(chief).includes('lift') && !got(near).includes('offer') && !got(chief).includes('reply')); assert.ok(got(own).includes('lift') && got(own).includes('arrive'));
  const s = W.readSnapshot(f.pack(own), 2, m.camps.length, 14); assert.equal(s.me.called, true); assert.equal(W.readSnapshot(f.pack(chief), 2, m.camps.length, 14).me.called, false);
  const q = new W.Mirror(plain({ seed: 1, heroes: m.heroes.map((h) => ({ kind: h.kind, team: h.team })), leaders: [{}, {}], you: 0 })), had = q.m.events.length; [{ type: 'offer', who: 99 }, { type: 'offer', who: 1, team: 1 }, { type: 'lift', who: 1, team: 0, x: 'a', y: 1, tx: 1, ty: 1 }, { type: 'lift', who: 1, team: 0, x: 1, y: 1 }, { type: 'landed', who: 11, team: 0, x: 1, y: 1 }].forEach((n) => q.note(n, 0)); assert.equal(q.m.events.length, had, 'rubbish is dropped');
});
test('a Commander comes back in the middle: the same towers, the same bekal', () => {
  const { m, feed } = play({ who: [10], delay: 0.05, seconds: 200, seed: 12 }), start = plain({ seed: 12, heroes: m.heroes.map((h) => ({ kind: h.kind, team: h.team, job: h.job, name: h.name, spell: h.spell })), leaders: m.leaders.map((L) => ({ name: L.name, bot: L.bot })), you: -1, lead: 0, resume: feed.resume() });
  const g = feed.join(-1, 0), q = new W.Mirror(start), inputs = [], orders = []; let now = 900; m.leaders[0].bot = true;
  for (let i = 0; i < 60; i++) { now += STEP; B.fill(m, inputs, 'normal'); C.fill(m, orders, 'normal'); S.step(m, inputs, STEP, orders); feed.look(); if (i % 2 === 0) q.take(feed.pack(g), now); q.news(feed.news(g)); q.step(null, now); }
  assert.ok(m.posts.some((p) => p.hp > 0)); assert.deepEqual(q.m.posts.map((p) => p.kind + p.level), m.posts.map((p) => p.kind + p.level)); assert.ok(Math.abs(q.chief.bekal - m.leaders[0].bekal) < 5); assert.ok(q.m.laskar.length > m.laskar.length * 0.8, 'all of the field');
});
test('a quick double press at a slow shop buys one level', () => {
  let bought = 0, n = 0; const { m } = play({ who: [1], delay: 0.15, loss: 0, seconds: 12, seed: 6, watch: (g, m) => { if (m.n === 5) m.heroes[1].manik = 5000; }, input: (g) => { const h = g.mirror.me, id = 'keris'; n++; return n === 30 || n === 33 ? (bought++, { buy: id, tier: S.tier(h, id) + 1 }) : {}; } });
  assert.equal(bought, 2); assert.equal(m.heroes[1].tiers.join(), '1');
});

test('Sang Murai tells a guest what he tells the host: the first tower, good strikes, waves stopped and towers saved', () => {
  let told; const ear = (me) => { const t = new LC.Murai.Talk(() => 0), said = [], say = t.say; let last = 0; t.say = function (g) { said.push(g); return say.apply(t, arguments); }; told.push(said); return (m) => { for (const e of m.events) if (e.id > last) { last = e.id; t.hear(e, m, me); } t.watch(m, me, false); t.tick(STEP); }; };
  const chief = { type: 'leader', kind: 'nakhoda', team: 0, id: C.LEADER, hp: 0 }; let a, b;
  for (let seed = 31; seed < 39 && !(a && a[2] > 0 && a[3] > 0); seed++) {   // a match that has all of it
    told = []; const own = ear(chief), copy = ear(chief); play({ who: [10], delay: 0.075, loss: 0.02, seconds: 420, seed, watch: (g, m) => { own(m); copy(g.mirror.m); } });
    [a, b] = told.map((l) => ['built', 'post_own', 'strike', 'held', 'saved'].map((g) => l.filter((s) => s === g).length));
  }
  assert.ok(a[0] === 1 && b[0] === 1, 'the first tower, once'); assert.ok(a[2] > 0 && a[3] > 0, a.join());
  a.forEach((n, i) => assert.ok(Math.abs(n - b[i]) <= 1, `the host ${a}, the guest ${b}`)); console.log(`Sang Murai, built / broken / strikes / stopped / saved: the host ${a.join(' ')}, a guest ${b.join(' ')}`);
});

test('Bangkit over a slow line: a guest plays the small game, everybody sees the aura, and an answer that comes too fast is lost', () => {
  const R = D.rise, Rise = LC.MobaRise, go = (sly) => {
    const heard = { 1: [], 5: [] }; let id = { 1: 0, 5: 0 }, game = null, sent = false, felled = false, full = 0, places = true;
    const { m, guests } = play({ who: [1, 5], delay: 0.1, loss: 0.03, seconds: 236, seed: 9,
      input(g, host) { const c = g.mirror.m, out = { x: 0, y: 0 }; if (g.i !== 1) return out; c.events.forEach((e) => { if (e.type === 'trial' && !game) game = { e, at: c.t }; });
        if (game && !sent) { const kind = R.of[g.mirror.me.kind], marks = Rise.play(Rise.script(kind, game.e.seed, game.e.stage), true); if (sly || c.t - game.at >= R.ready + marks[marks.length - 1][0] + 0.1) { out.rise = { game: game.e.game, marks }; sent = true; } } return out; },
      watch(g, host) { const h = host.heroes[1]; if (host.t > 218 && !felled) { while (h.level < 6) S.gain(host, h, 100, 0); h.spirit = 1; if (g.i === 1 && g.mirror.me.spirit > 0.99) full++; if (h.hp > 0 && full > 3) { felled = true; S.hurt(host, h, 1e6, host.heroes[6], 'attack'); } }
        g.mirror.m.events.forEach((e) => { if (e.id > id[g.i]) { id[g.i] = e.id; if (e.type === 'rose' && e.x !== undefined) places = false; if (e.type === 'trial' || e.type === 'rose' && e.who === h.id) heard[g.i].push(e.type + (e.type === 'rose' ? e.won ? '+' : '-' : '')); } }); } });
    assert.ok(felled, 'the guest saw a full bar'); assert.ok(sent, 'the guest got the small game');
    return { heard, places, host: m.heroes[1].rises, seen: guests.map((g) => g.mirror.m.heroes[1].rises) };
  };
  const good = go(false); assert.ok(good.places, 'the news does not say where'); assert.deepEqual(good.heard, { 1: ['trial', 'rose+'], 5: ['rose+'] }, 'only its own player hears that a game begins'); assert.equal(good.host, 1); assert.deepEqual(good.seen, [1, 1]);
  const sly = go(true); assert.deepEqual(sly.heard, { 1: ['trial', 'rose-'], 5: ['rose-'] }); assert.equal(sly.host, 0); assert.deepEqual(sly.seen, [0, 0]);
});

const count = +(process.argv[2] || 11), delay = +(process.argv[3] || 150) / 2000, loss = +(process.argv[4] || 2) / 100, who = [1, 5, 10, 2, 6, 11, 3, 7, 4, 8, 9].slice(0, count);
test(`a whole match with ${count} guests, ${delay * 2000} ms there and back, ${loss * 100}% lost`, () => {
  const rich = (o) => o.heroes.some((h) => h.items.length > 3 && h.tiers.includes(2)); let r; for (const seed of [12, 14, 21, 33, 47]) { r = play({ who, delay, loss, seed, seconds: 1800 }); if (rich(r.m)) break; }   // a match that is long enough to buy a lot
  const { m, guests } = r; assert.equal(m.phase, 'done'); assert.ok(rich(m), 'more than three items, and better ones');
  let up = 0; const rows = [];
  for (const g of guests) {
    const c = g.mirror.m; assert.equal(c.phase, 'done', `guest ${g.i} saw no end`); assert.equal(c.winner, m.winner); assert.equal(c.reason, m.reason);
    assert.deepEqual(c.heroes.map((h) => [h.kos, h.falls, h.helps, h.level, h.items.join(), h.tiers.join()]), m.heroes.map((h) => [h.kos, h.falls, h.helps, h.level, h.items.join(), h.tiers.join()])); assert.deepEqual(plain(S.honours(c)), plain(S.honours(m))); assert.ok(m.heroes.every((h) => h.earned > 0)); c.heroes.forEach((h, i) => assert.ok(Math.abs(h.earned - m.heroes[i].earned) < 0.006, 'the manik earned')); assert.deepEqual(plain(S.mvp(c)), plain(S.mvp(m)), 'the same best players on every screen'); assert.deepEqual(plain(S.ranking(c)), plain(S.ranking(m)), 'and the same order');
    m.leaders.forEach((L, i) => ['stopped', 'harm', 'fixed', 'healed', 'built', 'kos', 'solo'].forEach((k) => assert.equal(c.leaders[i][k], Math.round(L[k]), k)));
    // bytes: the packets, the news, and about 95 bytes round each packet, plus one small answer for every two inputs
    const wrapped = g.feed.sent * 95 + g.packets / 2 * 95; up += (g.feed.bytes + g.news$ + wrapped) * 8 / m.t / 1000;
    rows.push([g.i < 0 ? 'C' + g.lead : g.i, (g.feed.bytes / g.feed.sent).toFixed(0), ((g.feed.bytes + g.news$ + wrapped) * 8 / m.t / 1000).toFixed(0), part(g.own, 0.5).toFixed(1), part(g.own, 0.95).toFixed(1), part(g.far, 0.5).toFixed(2), part(g.far, 0.95).toFixed(1), part(g.seen, 0.5), g.jumps, g.i < 0 ? m.leaders[g.lead].built + ' built' : m.heroes[g.i].kos + '/' + m.heroes[g.i].falls]);
  }
  console.log(`match ${Math.floor(m.t / 60)}:${String(Math.floor(m.t % 60)).padStart(2, '0')}, ${m.reason}, winner ${m.winner}. The host sends ${up.toFixed(0)} kbps`);
  console.log('guest  bytes  kbps  own px (half, 95%)  others px (half, 95%)  steps behind  jumps  ko'); for (const r of rows) console.log(r.map((v) => String(v).padStart(6)).join(' '));
  assert.ok(up < 600, 'under 0.6 Mbps');
});
test('a run of knockouts over a slow line: every guest hears the same one, and it is on their result page', () => {
  let done = 0, last = 0; const heard = [[], []];
  const { guests, m } = play({ who: [1, 6], seconds: 20, seed: 4, delay: 0.15, loss: 0.05,
    until: (m) => { if (m.t > 5 + done * 1.5 && done < 3) { const by = m.heroes[1], v = m.heroes[5 + done++]; by.hp = by.max; v.hp = v.max; v.root = 0; S.hurt(m, v, 1e6, by, 'attack'); } return m.t > 12; },
    watch: (g) => { const k = g.i === 1 ? 0 : 1; for (const e of g.mirror.m.events) if (e.type === 'ko' && e.run && !e.told) { e.told = 1; heard[k].push([e.by, ...e.run].join()); } } });
  assert.equal(m.heroes[1].most, 3); assert.deepEqual(heard, [['2,6,7', '2,6,7,8'], ['2,6,7', '2,6,7,8']]); guests.forEach((g) => assert.equal(g.mirror.m.heroes[1].most, 3));
});
test('day and night: a guest sees the spirits near them where the host has them, and they are gone at sunrise', () => {
  let near = 0, most = 0, off = 0, late = 0, told = new Set(), sky = 0;
  play({ seed: 12, who: [1, 6], seconds: 260, watch(g, m) {
    const c = g.mirror.m, me = c.heroes[g.i], q = LC.MobaNight.at(m.t);
    c.events.forEach((e) => { if (e.type === 'sky') told.add(g.i + e.is); });
    if (m.t > 5 && LC.MobaNight.at(c.t).on !== q.on) sky++;
    c.camps.forEach((b, i) => {
      if (b.home === undefined || b.hp <= 0) return;
      const o = m.camps[i];
      if (!q.on && q.since > 0.6) late++;
      if (o.hp > 0 && S.dist(b, me) < 220) { near++; const d = Math.hypot(b.x - o.x, b.y - o.y); most = Math.max(most, d); if (d > (o.rush > m.t - 1 ? 85 : 26)) off++; }   // a spirit that rushes runs 165 px a second, and is seen a third of a second later
    });
  } });
  assert.ok(near > 200, `only ${near} looks at a spirit`); assert.ok(off < near * 0.02, `${off} of ${near} were more than 26 px off, the furthest ${most.toFixed(0)}`); assert.equal(late, 0, 'still there by day');
  assert.ok(sky < 40, `the sky differed ${sky} times`); for (const i of [1, 6]) for (const is of ['soon', 'night', 'day']) assert.ok(told.has(i + is), `guest ${i} never heard ${is}`);
});

console.log(`Lima Pendekar with friends: ${checks} checks passed.`);
