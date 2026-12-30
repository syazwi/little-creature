// Lima Pendekar: the replay and the highlights after a match, without a browser. The tape writes whole matches of bots
// and staged ones, and the reel has to show what really happened. node tools/test-moba-replay.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const LC = {}, outside = { window: { LC }, TextEncoder, TextDecoder, ArrayBuffer, DataView, Uint8Array, Response, Blob, CompressionStream, DecompressionStream, Promise, btoa, atob };
for (const file of ['moba-data', 'moba-own', 'moba-map', 'moba-command', 'moba-night', 'moba-rise', 'moba-sim', 'moba-bots', 'moba-command-bot', 'moba-wire', 'moba-replay']) runInNewContext(readFileSync(new URL(`../src/${file}.js`, import.meta.url), 'utf8'), outside);
const { Moba: S, MobaBots: B, MobaCommand: C, MobaData: D, MobaWire: W, MobaReplay: R } = LC, dt = D.step, SEC = R.SEC, plain = (v) => JSON.parse(JSON.stringify(v));
let checks = 0;
async function test(name, run) { try { await run(); checks++; } catch (e) { console.error(`FAILED: ${name}`); throw e; } }
const cast = (seed) => ({ seed, heroes: B.lineup('badang', 'top', seed).map((h) => ({ ...h, bot: true })), leaders: [{ bot: true }, { bot: true }] });

// a whole match of bots, and where everybody was at each step
function whole(seed, film = true, first) {
  const start = cast(seed); if (first) start.heroes[0] = { ...start.heroes[0], kind: first }; const m = S.create(plain(start)), tape = film && new R.Tape(m, [1]), inputs = [], orders = [null, null], was = {}, fell = [], who = {};
  while (m.phase === 'play') {
    B.fill(m, inputs, 'normal'); C.fill(m, orders, 'normal'); S.step(m, inputs, dt, orders); if (tape) tape.after();
    was[m.n] = m.heroes.map((h) => [h.x, h.y, Math.ceil(h.hp)]); who[m.n] = m.heroes[0].who; for (const e of m.events) if (e.type === 'ko' && e.t === m.t) fell.push([m.n, e.who, e.by]);
  }
  return { start, m, tape, was, fell, who };
}
// what the reel shows of one piece: who falls, and how far everybody is from where they really were. A picture is taken every third step,
// so whoever jumps across the field (home with the rainbow beam, or back on their feet) may be shown up to three steps late: that is counted apart
function show(start, seg, was) {
  const r = new R.Reel(start, seg), fell = [], off = [], jumped = (n, i) => [0, 1, 2, 3].some((k) => was[n - k] && was[n - k - 1] && Math.hypot(was[n - k][i][0] - was[n - k - 1][i][0], was[n - k][i][1] - was[n - k - 1][i][1]) > 60); let last = r.m.lastEvent;
  while (!r.done) { r.step(); for (const e of r.m.events) if (e.id > last) { last = e.id; if (e.type === 'ko') fell.push(e.who); } if (was) r.m.heroes.forEach((h, i) => { if (!jumped(r.f, i)) off.push(Math.hypot(h.x - was[r.f][i][0], h.y - was[r.f][i][1])); }); }
  return { r, fell, off };
}
let best = null;
await test('whole matches: the last ten seconds with the fall of the Tiang Seri, and every knockout of every clip', () => {
  let falls = 0;
  for (const seed of [702, 705, 41, 7, 11, 23, 31, 58]) {
    if (falls && ![702, 705, 41].includes(seed)) break;   // the first three, and then more until one of them ends with a Tiang Seri
    const q = whole(seed), clips = q.tape.clips(), kinds = plain(clips.map((c) => c.kind)); if (clips.length > 1 && q.m.reason === 'core') best = { ...q, clips };
    assert.deepEqual(kinds, [...kinds].sort((a, b) => R.KINDS.indexOf(a) - R.KINDS.indexOf(b)), 'in order'); assert.equal(new Set(kinds).size, kinds.length, 'one of each'); assert.equal(kinds[0] === 'last', q.m.reason === 'core');
    for (const c of clips) {
      const fell = [];
      for (const s of c.segs) { const v = show(q.start, s, q.was); fell.push(...v.fell); const mean = v.off.reduce((a, b) => a + b, 0) / v.off.length; assert.ok(mean < 3, `${c.kind} ${mean}`);
        if (c.kind === 'last') { falls++; assert.ok((s.to - s.from) / SEC >= R.LAST && (s.to - s.from) / SEC < R.LAST + 1.2); assert.equal(s.to, q.m.n); const core = v.r.m.towers.filter((t) => t.tier === 'core'); assert.equal(core[1 - q.m.winner].hp, 0); assert.ok(core[q.m.winner].hp > 0); assert.ok(new R.Reel(q.start, s).m.towers.find((t) => t.id === core[1 - q.m.winner].id).hp > 0, 'it stood when the clip began'); } }
      for (const k of c.kos) { assert.ok(fell.includes(k.who), `${c.kind}: ${k.who} falls`); assert.ok(q.fell.some((f) => f[0] === k.n && f[1] === k.who && f[2] === c.by)); }
      if (c.kind !== 'last') assert.equal(c.kos.length, Math.max(1, R.KINDS.indexOf(c.kind)));
    }
  }
  assert.ok(falls > 0 && best);
});
await test('a replay shows the friend of Sekawan who was on the field', () => {
  let all = 0, wrong = 0; const seen = new Set(); for (const seed of [702, 705]) { const q = whole(seed, true, 'sekawan'); for (const c of q.tape.clips()) for (const s of c.segs) { const r = new R.Reel(q.start, s); while (!r.done) { r.step(); all++; seen.add(q.who[r.f]); if (r.m.heroes[0].who !== q.who[r.f]) wrong++; } } }
  assert.ok(all > 300 && wrong / all < 0.05, `${wrong} of ${all}`); assert.ok(seen.size > 1, 'more than one of them');
});
await test('the tape changes nothing in the match', () => {
  const a = whole(702), b = whole(702, false); assert.equal(a.m.t, b.m.t); assert.deepEqual(plain(a.m.heroes.map((h) => [h.x, h.y, h.hp, h.kos, h.manik])), plain(b.m.heroes.map((h) => [h.x, h.y, h.hp, h.kos, h.manik])));
});

// staged: nobody acts by themselves. list: [second, who falls, by whom]
function staged(list, seconds, people = [1], end = 'core') {
  const heroes = ['badang', 'belalang', 'bualang', 'pelita', 'kancil', 'semaun', 'kesuma', 'lampai', 'badang', 'belalang'].map((kind, i) => ({ kind, team: i < 5 ? 0 : 1, job: 'mid', bot: !people.includes(i + 1), name: 'H' + (i + 1) })), start = { seed: 9, heroes, leaders: [{ bot: true }, { bot: true }] };
  const m = S.create(plain(start)), tape = new R.Tape(m, people); m.nextWave = 1e9; m.camps.forEach((b) => { b.back = 1e9; b.hp = 0; });
  for (let i = 0; i < seconds * SEC; i++) {
    for (const [t, who, by] of list) if (Math.round(t * SEC) === i) { const h = m.heroes[who - 1], f = m.heroes[by - 1]; h.hp = 1; h.shield = 0; Object.assign(h, { x: 800 + who * 6, y: 480 }); Object.assign(f, { x: 800, y: 480 }); S.hurt(m, h, 50, f, 'attack'); }
    m.heroes.forEach((h) => { if (h.hp <= 0 && h.back > 3) h.back = 2; });
    S.step(m, [], dt); tape.after();
  }
  if (end === 'core') { const c = m.towers.find((t) => t.tier === 'core' && t.team === 1); m.towers.forEach((t) => { if (t.team && t !== c) t.hp = 0; }); c.armour = 0; c.hp = 1; m.n++; S.hurt(m, c, 50, m.heroes[0], 'attack'); tape.after(); } else m.t = D.times.end;
  while (m.phase === 'play') { S.step(m, [], dt); tape.after(); }
  return { start, m, clips: tape.clips() };
}
const names = (q) => q.clips.map((c) => c.kind + ' ' + c.by).join(', ');
await test('highlights: only what there was', () => {
  assert.equal(names(staged([], 6)), 'last 0', 'nobody fell'); assert.equal(names(staged([], 6, [1], 'time')), '', 'nothing at all'); assert.equal(names(staged([[3, 6, 2]], 8)), 'last 0, first 2');
  assert.equal(names(staged([[3, 6, 2], [20, 7, 1], [23, 8, 1]], 26)), 'last 0, first 2, two 1');
  assert.equal(names(staged([[3, 6, 1], [5, 7, 1], [9, 8, 1]], 12)), 'last 0, three 1', 'the first one is a part of it, and is not shown twice'); assert.ok(staged([[3, 6, 1], [5, 7, 1]], 8).clips[1].first);
  assert.equal(names(staged([[3, 6, 2], [20, 6, 1], [22, 7, 1], [24, 8, 1], [27, 9, 1], [30, 10, 1]], 34)), 'last 0, first 2, five 1');
  assert.equal(names(staged([[3, 6, 2], [16, 7, 1], [30, 8, 1]], 33)), 'last 0, first 2', 'too far apart');
  assert.equal(names(staged([[3, 6, 2], [6, 7, 2]], 6.2)), 'last 0, two 2', 'at the very end of the match');
});
await test('highlights: a person\'s before their team\'s, and theirs before anyone\'s. Then the later one', () => {
  const mine = [[10, 6, 1], [12, 7, 1]], mates = [[30, 6, 2], [32, 7, 2]], later = [[50, 8, 3], [52, 9, 3]], theirs = [[70, 1, 7], [72, 2, 7]];
  assert.equal(names(staged([...mine, ...mates, ...theirs], 76)).split(', ')[1], 'two 1'); assert.equal(names(staged([[3, 10, 4], ...mates, ...later, ...theirs], 76)), 'last 0, first 4, two 3'); assert.equal(names(staged([[3, 10, 4], ...mates, ...theirs], 76, [6])), 'last 0, first 4, two 7');
});
await test('a run with long waits is shown in pieces, a quick one in one', () => {
  const far = staged([[3, 6, 1], [11, 7, 1], [20, 8, 1]], 23).clips[1], near = staged([[3, 6, 1], [4.5, 7, 1], [6, 8, 1]], 9).clips[1]; assert.equal(far.kind + near.kind, 'threethree'); assert.equal(far.segs.length, 3); assert.equal(near.segs.length, 1);
  for (const c of [far, near]) { for (const s of c.segs) { assert.ok(s.frames[0].key && s.frames[0].n === s.from); s.frames.forEach((f, i) => { if (i) assert.ok(f.n > s.frames[i - 1].n); }); } for (const k of c.kos) assert.ok(c.segs.some((s) => s.from <= k.n - 2 * SEC && s.to >= k.n + SEC), 'a moment before and after'); }
});
await test('shown twice, it is the same', () => { const s = best.clips[0].segs[0], a = show(best.start, s), b = show(best.start, s), at = (v) => plain([v.r.m.heroes.map((h) => [h.x, h.y, h.hp]), v.r.m.zones.length, v.r.m.laskar.length]); assert.deepEqual(at(a), at(b)); });
await test('nobody is hidden from the camera, and the match keeps its secrets from the guests', () => {
  const m = S.create(plain(cast(5))), feed = new W.Feed(m), eye = feed.film(), guest = feed.join(0), foe = m.heroes[6]; foe.seen = false; Object.assign(foe, { x: 1200, y: 480 }); feed.look();
  const see = (g) => W.readSnapshot(feed.pack(g), 10, m.camps.length, m.towers.length).heroes[6]; assert.equal(see(eye).hidden, false); assert.equal(see(eye).seen, true); assert.equal(see(guest).hidden, true); assert.equal(see(guest).x, undefined);
});
await test('over the line to the friends and back: the same clips, and small', async () => {
  const data = R.pack(best.clips), small = await R.squeeze(data), text = R.toText(small, 9000), back = await R.open(R.fromText(plain(text)));
  assert.ok(small.length < 90e3, 'bytes: ' + small.length); assert.ok(text.every((s) => s.length <= 12000)); assert.equal(back.length, best.clips.length);
  back.forEach((c, i) => { const o = best.clips[i]; assert.deepEqual(plain([c.kind, c.by, c.kos]), plain([o.kind, o.by, o.kos])); c.segs.forEach((s, k) => { const a = show(best.start, s), b = show(best.start, o.segs[k]); assert.deepEqual(a.fell, b.fell); assert.deepEqual(plain(a.r.m.heroes.map((h) => [h.x, h.y, h.hp])), plain(b.r.m.heroes.map((h) => [h.x, h.y, h.hp]))); }); });
});
await test('rubbish from the line shows nothing, and never throws', async () => {
  const good = await R.squeeze(R.pack(best.clips.slice(0, 1))), bytes = (s) => new TextEncoder().encode(s), list = (o) => { const h = bytes(JSON.stringify(o)), out = new Uint8Array(5 + h.length); new DataView(out.buffer).setUint32(1, h.length); out.set(h, 5); return out; };
  assert.equal(R.fromText(['%%%']), null); assert.equal((await R.open(good)).length, 1);
  for (const junk of [new Uint8Array(0), new Uint8Array([1]), new Uint8Array([0]), new Uint8Array([1, 2, 3, 4]), good.slice(0, 900), bytes('0hello there'), list(5), list([5]), list([{ kind: 'last' }]), list([{ kind: '__proto__', segs: [], kos: [] }]), list([{ kind: 'last', by: 1, kos: [], segs: [{ from: 0, to: 9e9, key: {}, frames: [[1, 1, []]] }] }]), list([{ kind: 'last', by: 1, kos: [], segs: [{ from: 1, to: 9, key: plain(best.clips[0].segs[0].frames[0].key), frames: [[1, 5000, []]] }] }])]) assert.equal(await R.open(junk), null);
  const bomb = await R.squeeze(new Uint8Array(2e7)); assert.ok(bomb.length < 1e5); assert.equal(await R.open(bomb), null, 'it does not grow without end');
  const seg = (await R.open(good))[0].segs[0]; seg.frames.slice(1).forEach((f, i) => { if (i % 3 === 0) new Uint8Array(f.b).fill(255); else if (i % 3 === 1) f.b = new ArrayBuffer(3); f.e = [[f.n, { type: 'ko', who: 77 }], 'x', [f.n, null], [f.n, { type: 'cast', who: 1, slot: 9 }], [f.n, { type: 'zone', z: { x: 'a' } }]]; }); show(best.start, seg);
});
await test('whoever comes back in the middle still knows about the call home', () => {
  const m = S.create(plain(cast(5))); m.leaders[0].called = true; m.heroes[1].bridge = { t: m.t, yes: false, lift: 0 }; const q = W.safeResume(plain(new W.Feed(m).resume())); assert.ok(q.called[0] && !q.called[1]); assert.ok(q.asked[1] > 0 && !q.asked[0]);
  const g = new W.Mirror({ ...plain(cast(5)), you: 1, lead: -1, resume: q }); assert.ok(g.m.leaders[0].called && g.me.bridge); for (const junk of [null, 5, {}, { n: 1, back: [], camps: [], zones: [], cheer: [] }]) assert.equal(W.safeResume(junk), undefined);
});
console.log(`Lima Pendekar, the replay: ${checks} checks passed`);
