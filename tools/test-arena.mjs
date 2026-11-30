import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const LC = {
  ITEMS: { sampan: { kind: 'tool' }, bow: { name: 'Bow', kind: 'weapon', ranged: true, range: 170, hits: 2 } },
  SPIRITS: { naga: { name: 'Naga Kecil' } },
  C12: { step: s => s.quests.ch12 || 0, end: 5 },
  C18: { step: s => s.quests.ch18 || 0, end: 8 },
  Net: { cleanName: value => String(value || '').trim() }
};
runInNewContext(readFileSync(new URL('../src/arena.js', import.meta.url), 'utf8'), { window: { LC } });
const A = LC.Arena, frame = 1 / 30;
const pair = [
  { name: 'Awan', weapon: 'arena_sword', ally: 'badang' },
  { name: 'Suria', weapon: 'arena_sword', ally: 'lampir' }
];
function advance(match, sec, inputs = []) {
  for (let i = 0; i < Math.round(sec / frame); i++) A.step(match, inputs, frame);
}
function start(...profiles) {
  const match = A.create(...(profiles.length ? profiles : pair));
  advance(match, 3.1);
  return match;
}

const owned = A.loadout({
  inv: [{ id: 'bow', n: 1 }, { id: 'sampan', n: 1 }],
  quests: { ch12: 5, nekLampir: 1, c13NekGone: true },
  spirits: { naga: { friend: true }, pelita: { friend: true } }
});
assert.deepEqual([...owned.companions], ['naga', 'jack']);
assert.deepEqual(Array.from(owned.weapons, w => w.id), ['arena_sword', 'arena_bow', 'bow']);
assert.equal(A.kit({ weapon: 'sampan', ally: 'pelita' }).ally, '');
assert.equal(A.kit({ weapon: 'constructor' }).weapon, 'arena_sword');

const summons = A.create(...pair);
advance(summons, 2, [{ x: 1, attack: true, summon: true }, { summon: true }]);
assert.equal(summons.players[0].x, 103);
assert.ok(summons.summons.every(x => x === null));
advance(summons, 1.2, [{ summon: true }, { summon: true }]);
assert.ok(summons.summons.every(x => x && x.hp === 30));
assert.equal(summons.events.filter(e => e.type === 'summon').length, 2);
summons.summons[0].hp = 0;
advance(summons, 0.5, [{ summon: true }]);
assert.equal(summons.summons[0], null);
assert.equal(summons.players[0].used, true);

const gate = start();
advance(gate, 9);
assert.equal(gate.gates[0].mob, null);
assert.ok(gate.events.some(e => e.type === 'gong' && e.gate === 0));
advance(gate, 2.2);
const first = gate.gates[0].mob;
assert.equal(first.kind, 'zombie');
first.hp = 0;
advance(gate, 17.3);
assert.equal(gate.gates[0].mob.kind, 'raptor');
assert.notEqual(first.id, gate.gates[0].mob.id);

const neutral = start();
advance(neutral, 11.2);
const zombie = neutral.gates[0].mob;
Object.assign(zombie, { x: 240, y: 139, age: 2, wind: frame / 2 });
Object.assign(neutral.players[0], { x: 233, y: 139 });
Object.assign(neutral.players[1], { x: 247, y: 139, hp: 5 });
advance(neutral, frame);
assert.equal(neutral.players[0].hp, 90);
assert.equal(neutral.players[1].hp, 0);
assert.equal(neutral.winner, 0);

const draw = start();
Object.assign(draw.players[0], { x: 210, y: 148, hp: 8 });
Object.assign(draw.players[1], { x: 230, y: 148, hp: 8 });
advance(draw, frame, [{ attack: true }, { attack: true }]);
assert.equal(draw.phase, 'done');
assert.equal(draw.winner, null);
assert.ok(draw.players.every(p => p.hp === 0));

const shot = start({ weapon: 'bow' }, pair[1]);
Object.assign(shot.players[0], { x: 118, y: 122 });
Object.assign(shot.players[1], { x: 180, y: 122 });
advance(shot, 0.4, [{ attack: true }]);
assert.equal(shot.players[1].hp, 100, 'An arrow should hit a pillar before reaching the opponent');
Object.assign(shot.players[0], { x: 118, y: 148 });
Object.assign(shot.players[1], { x: 220, y: 148 });
advance(shot, 0.75, [{ attack: true }]);
assert.ok(shot.players[1].hp < 100, 'A ranged hit should register on a clear lane');

console.log('Arena countdown, loadouts, summons, neutral monsters, respawn, draws, and ranged collisions passed.');
