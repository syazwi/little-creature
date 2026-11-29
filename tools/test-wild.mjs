import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const solid = { J: 1, S: 1, M: 1, X: 1, o: 1, h: 1, w: 1, q: 1 };
const LC = {
  SOLID_TILES: solid, WATER_TILES: { o: 'sea', h: 'sea', w: 'river', q: 'lake' },
  ITEMS: {}, ENEMIES: {}, CROPS: {}, MAKES: [], AREAS: {}, AREA_HOWTO: {}, State: { s: null }, warungStock: () => []
};
runInNewContext(readFileSync(new URL('../src/wild.js', import.meta.url), 'utf8'), { window: { LC } });
const X = LC.Wild;

function reachable(grid, startX, startY) {
  const w = grid[0].length;
  const first = startY * w + startX;
  const seen = new Set([first]), queue = [first];
  for (let i = 0; i < queue.length; i++) {
    const at = queue[i], x = at % w, y = Math.floor(at / w);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy, next = yy * w + xx;
      if (xx < 0 || xx >= w || yy < 0 || yy >= grid.length || seen.has(next) || solid[grid[yy][xx]]) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  return seen;
}

const layouts = [];
const biomes = new Set(), terrain = new Set(), animals = new Set(), hunters = new Set();
for (let seed = 0; seed < 20; seed++) {
  const s = { day: 3, minutes: 420, quests: { c20tamat: 2, c20epi: true } };
  const state = X.start(s, seed);
  const layout = X.layout(s);
  assert.equal(state.ver, 2);
  assert.equal(layout.chunks.size, 49);
  const landing = X.chunk(seed, 0, 0, 0);
  layouts.push(JSON.stringify(landing.grid));
  const grid = layout.grid, start = 3 * X.N;
  const seen = reachable(grid, start, start);
  for (let cy = -1; cy <= 1; cy++) for (let cx = -1; cx <= 1; cx++) {
    assert.ok(seen.has((start + cy * X.N + 16) * grid[0].length + start + cx * X.N + 16));
  }
  const cx = 5 + seed % 3, cy = seed - 12;
  const chunk = X.terrain(seed, cx, cy, 0);
  assert.equal(JSON.stringify(chunk), JSON.stringify(X.terrain(seed, cx, cy, 0)));
  assert.notEqual(JSON.stringify(chunk.grid), JSON.stringify(X.terrain(seed, cx, cy, 1).grid));
  const bosses = [];
  const discoveryKinds = new Set();
  for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) {
    const c = X.chunk(seed, x, y, 0);
    if (!seed) {
      biomes.add(c.biome);
      for (let j = 0; j < X.N; j++) {
        for (const tile of c.grid[j]) terrain.add(tile);
        for (const tile of [c.grid[j][15], c.grid[j][16], c.grid[15][j], c.grid[16][j]]) assert.ok(['p', 'j', 'z'].includes(tile));
      }
      c.critters.forEach(d => animals.add(d.kind));
      c.props.filter(d => d.hunter).forEach(d => hunters.add(d.hunter));
    }
    for (const prop of [...c.props, ...c.enemies, ...c.critters]) {
      const tile = c.grid[prop.y][prop.x];
      assert.ok(prop.sea ? ['o', 'h'].includes(tile) : !solid[tile], JSON.stringify({ seed, x, y, prop }));
      if (prop.site) discoveryKinds.add(prop.site);
    }
    if (!c.boss) continue;
    assert.ok(bosses.every(([xx, yy]) => Math.hypot(xx - x, yy - y) > 3));
    bosses.push([x, y]);
    for (const d of c.enemies.filter(e => e.boss)) assert.ok(Math.hypot(x * X.N + d.x, y * X.N + d.y) >= 200);
  }
  assert.ok(discoveryKinds.has('trader') && discoveryKinds.has('camp') && discoveryKinds.has('cave'));
  const prior = state.held['2,0'];
  const tentHeld = {};
  for (let y = -1; y <= 1; y++) for (let x = 1; x <= 3; x++) tentHeld[X.key(x, y)] = state.held[X.key(x, y)];
  state.tent = { x: 2 * X.N + 10, y: 10, epoch: prior, held: tentHeld };
  s.minutes += 240;
  assert.equal(X.epoch(s), 2);
  assert.equal(X.layout(s).chunks.get('2,0').epoch, prior);
  state.origin = X.origin(350, -150);
  X.layout(s);
  state.origin = X.origin(0, 0);
  let back = X.layout(s);
  assert.equal(back.chunks.get('2,0').epoch, prior);
  assert.equal(back.chunks.get('-2,0').epoch, 2);
  assert.equal(back.chunks.get('0,0').epoch, 0);
  state.found.demo = 1;
  state.taken.demo = { item: 1 };
  const earlier = state.trip;
  X.start(s, seed + 1);
  assert.notEqual(state.trip, earlier);
  assert.equal(Object.keys(state.found).length + Object.keys(state.taken).length, 0);
}
assert.equal(new Set(layouts).size, 1);
for (const biome of ['swamp', 'dunes']) assert.ok(biomes.has(biome));
for (const tile of ['h', 'q', 'j', 't', 'd', 'z']) assert.ok(terrain.has(tile));
for (const animal of ['itik', 'kambing', 'tembadau']) assert.ok(animals.has(animal));
for (const hunter of ['dara', 'jali', 'salmah']) assert.ok(hunters.has(hunter));
const landing = X.chunk(0, 0, 0, 0);
const landingGrid = landing.grid.map(row => row.slice());
for (const d of landing.props) if (d.kind !== 'trim' && !d.passable) landingGrid[d.y][d.x] = 'M';
const landingReach = reachable(landingGrid, 0, 0);
for (const d of landing.props.filter(d => ['boat', 'trader', 'landing'].includes(d.key) || d.fruit || d.hunter)) {
  assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => landingReach.has((d.y + dy) * X.N + d.x + dx)), d.key);
}
const oldLanding = X.chunk(0, 0, 0, 0, 1);
assert.equal(oldLanding.grid[2][12], 'o');
assert.ok(oldLanding.props.some(d => d.fruit));
assert.ok(oldLanding.props.filter(d => d.fruit || d.hunter || d.kind === 'scenery').every(d => d.passable));
const landmarkEnemies = { graveyard: ['grave_zombie', 'pontianak19'], siren_shore: ['wild_siren'], giant_bed: ['dune_giant'],
  fossil_valley: ['wild_raptor', 'wild_horn'], stone_watch: ['sang_kelembai'] };
for (const version of [1, 2]) {
  const s = { day: 3, minutes: 420 };
  const w = X.start(s, 9);
  w.ver = version;
  const { grid, chunks } = X.layout(s);
  const seen = reachable(grid, X.N * 3, X.N * 3);
  for (const [id, p] of Object.entries(X.encounters)) {
    const c = chunks.get(X.key(p.cx, p.cy));
    const post = c.props.find(d => d.site === id);
    assert.ok(post.passable && post.x === p.x && post.y === p.y);
    assert.equal(c.props.filter(d => d.x === p.x && d.y === p.y && d.kind !== 'trim').length, 1);
    assert.ok(seen.has(((p.cy + 3) * X.N + p.y) * grid[0].length + (p.cx + 3) * X.N + p.x));
    const enemies = c.enemies.filter(d => d.landmark === id);
    assert.equal(enemies.filter(d => d.boss).length, 1);
    assert.deepEqual(Array.from(new Set(enemies.map(d => d.kind))), landmarkEnemies[id]);
    if (id === 'graveyard') assert.equal(enemies.filter(d => d.rise && d.night).length, 8);
    if (id === 'siren_shore') assert.ok(enemies.length === 3 && enemies.every(d => ['o', 'h'].includes(c.grid[d.y][d.x])));
    else assert.ok(enemies.every(d => !solid[c.grid[d.y][d.x]] && !c.props.some(p => !p.passable && p.kind !== 'trim' && p.x === d.x && p.y === d.y)));
    assert.equal(JSON.stringify(enemies), JSON.stringify(X.chunk(99, p.cx, p.cy, 0, version).enemies.filter(d => d.landmark === id)));
  }
}
for (const version of [1, 2]) {
  const s = { day: 3, minutes: 420 }, w = X.start(s, 8721), p = { x: 0, y: 0 };
  w.ver = version;
  const held = JSON.stringify(w.held), bosses = X.bossMarkers(s, p);
  assert.equal(bosses.length, 9);
  assert.equal(new Set(bosses.map(b => b.kind)).size, bosses.length);
  assert.equal(JSON.stringify(w.held), held);
  for (const [i, b] of bosses.entries()) {
    if (i) assert.ok(bosses[i - 1].distance <= b.distance);
    const cx = X.chunkAt(b.x), cy = X.chunkAt(b.y), c = X.chunk(w.trip, cx, cy, b.epoch, version);
    assert.equal(c.boss, b.kind);
    const spawn = b.cave ? c.props.find(d => d.site === 'cave') : c.enemies.find(d => 'e' + d.key === b.defeatKey);
    assert.equal(b.x, cx * X.N + spawn.x);
    assert.equal(b.y, cy * X.N + spawn.y);
    if (b.cave) assert.equal(b.defeatKey, X.caveGuardian.key);
    else assert.equal(b.night, !!spawn.night);
  }
  for (const b of [bosses[0], bosses.find(b => b.cave)]) {
    w.taken[X.key(X.chunkAt(b.x), X.chunkAt(b.y)) + ',' + b.epoch] = { [b.defeatKey]: 1 };
    assert.ok(!X.bossMarkers(s, p).some(a => a.kind === b.kind && a.x === b.x && a.y === b.y));
  }
  const target = w.bossTarget = bosses.find(b => b.kind === 'nagaibu8');
  s.minutes += 240;
  const cx = X.chunkAt(target.x), cy = X.chunkAt(target.y), id = X.key(cx, cy);
  w.origin = X.origin(target.x, target.y);
  const arrive = X.layout(s).chunks.get(id);
  assert.equal(arrive.epoch, target.epoch);
  assert.equal(arrive.boss, target.kind);
  assert.ok(X.bossMarkers(s, p).some(b => b.x === target.x && b.y === target.y && b.kind === target.kind));
  X.start(s, 23);
  assert.equal(w.bossTarget, null);
}
assert.equal(X.shadowCap(799.9), 0);
assert.equal(X.shadowCap(800), 1);
assert.equal(X.shadowCap(1200), 2);
assert.equal(X.shadowCap(2400), 5);
assert.equal(X.shadowCap(4000), 6);
assert.equal(X.shadowWait(800), 90);
assert.equal(X.shadowWait(2500), 25);

for (const d of [100, 500, 1000, 2000, 4000]) {
  const count = [0, 0, 0, 0, 0], number = 75000;
  for (let i = 0; i < number; i++) count[X.rollTier(d, X.hash(1771, i, d, 4) / 4294967296)]++;
  X.odds(d).forEach((rate, i) => assert.ok(Math.abs(count[i] / number * 100 - rate) <= 0.75, JSON.stringify({ d, i, rate, count })));
  assert.ok(X.rollTier(d, 0, 2, false, false, 0) >= 2);
  if (d >= 1500) assert.ok(X.rollTier(d, 0, 3, false, false, 0) >= 3);
}
assert.equal(X.rollTier(199, 0.999999, 4, true, true, 40), 2);
assert.equal(X.rollTier(799, 0.999999, 4, true, true, 40), 3);
assert.equal(X.rollTier(800, 0, 0, false, false, 14), 0);
assert.equal(X.rollTier(800, 0, 0, false, false, 15), 2);
assert.equal(LC.wildUnlocked({ quests: { c20tamat: 1 } }), false);
assert.equal(LC.wildUnlocked({ quests: { c20tamat: 1, c20epi: true } }), true);

// Exercise the world scene's rebase directly. Tile generation checks alone missed this coordinate jump.
LC.WorldScene = function () {};
runInNewContext(readFileSync(new URL('../src/scenes/WorldWild.js', import.meta.url), 'utf8'), { window: { LC } });
const world = new LC.WorldScene();
const player = { x: 2351, y: 1762, depth: 1762, setPosition(x, y) { this.x = x; this.y = y; }, setDepth(depth) { this.depth = depth; } };
const camera = { scrollX: 1880, scrollY: 1440, worldView: { x: 2100, y: 1580 }, setScroll(x, y) { this.scrollX = x; this.scrollY = y; } };
const flight = { x0: 2320, y0: 1770, tx: 2380, ty: 1788 };
const label = { wx: 2351, wy: 1742 };
Object.assign(world, {
  area: X.ID, S: { wild: { origin: { cx: 24, cy: -11 } } }, player,
  cameras: { main: camera }, children: { list: [player] }, tweens: { getTweens: () => [] },
  flies: [], rays: [], enemies: [], critters: [{ tx: flight.tx, ty: flight.ty, fly: flight }], ui: { floats: [label] }
});
for (const [dx, dy] of [[1, 0], [0, -1], [-1, 1], [0, 1], [0, -1]]) {
  const old = world.S.wild.origin, before = LC.wildCoordinates(world);
  const viewX = player.x - camera.worldView.x, viewY = player.y - camera.worldView.y;
  const flightX = flight.x0 - player.x, flightY = flight.y0 - player.y;
  const labelX = label.wx - player.x, labelY = label.wy - player.y;
  world.S.wild.origin = { cx: old.cx + dx, cy: old.cy + dy };
  world.wildRebase(old.cx, old.cy);
  const after = LC.wildCoordinates(world);
  assert.ok(Math.abs(after.x - before.x) < 1e-9 && Math.abs(after.y - before.y) < 1e-9);
  assert.deepEqual([player.x - camera.worldView.x, player.y - camera.worldView.y], [viewX, viewY]);
  assert.deepEqual([flight.x0 - player.x, flight.y0 - player.y], [flightX, flightY]);
  assert.deepEqual([label.wx - player.x, label.wy - player.y], [labelX, labelY]);
}
console.log('Tanah Luas terrain, wildlife, landing, legacy, boss map, shadow, loot and world rebase checks passed.');
