import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const LC = {
  ITEMS: { sampan: { kind: 'tool' }, bow: { name: 'Bow', kind: 'weapon', ranged: true, range: 170, hits: 2 },
    nasi: { name: 'Nasi', kind: 'dish', food: { full: 20 } } },
  SPIRITS: { naga: { name: 'Naga Kecil' } },
  C12: { step: s => s.quests.ch12 || 0, end: 5 },
  C18: { step: s => s.quests.ch18 || 0, end: 8 },
  C19: { step: s => s.quests.ch19 || 0, end: 8 },
  Net: { cleanName: value => String(value || '').trim() }
};
for (const file of ['art.js', 'arena.js']) {
  runInNewContext(readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8'), { window: { LC } });
}
const A = LC.Arena, frame = 1 / 30;
const pair = [
  { name: 'Awan', companions: ['badang'], choice: { ally: 'badang' } },
  { name: 'Suria', companions: ['lampir'], choice: { ally: 'lampir' } }
];
function advance(match, sec, inputs = []) {
  for (let i = 0; i < Math.round(sec / frame); i++) A.step(match, inputs, frame);
}
function advanceSolo(room, sec) {
  for (let i = 0; i < Math.round(sec / frame); i++) A.step(room.state, [{}, room.opponentInput()], frame);
}
function start(...profiles) {
  const match = A.create(...(profiles.length ? profiles : pair));
  A.ready(match, 0);
  A.ready(match, 1);
  return match;
}

const owned = A.loadout({
  inv: [{ id: 'bow', n: 1 }, { id: 'sampan', n: 1 }, { id: 'nasi', n: 1 }],
  quests: { ch12: 5, c13Learned: true, nekLampir: 1, c13NekGone: true, suria: true, ch10: 8, ch2: 8 },
  spirits: { naga: { friend: true }, pelita: { friend: true } }
});
assert.deepEqual([...owned.companions], ['naga', 'lampir', 'jack', 'belalang', 'semaun']);
assert.deepEqual([...owned.weapons], ['arena_sword', 'arena_bow', 'bow']);
assert.deepEqual([...owned.abilities], ['langkah', 'pantul', 'suria', 'bulatan', 'lada']);
assert.equal(owned.items, undefined, 'Story food stays out of the arena');

const look = LC.Avatar.encode([2, 0, 3]);
assert.deepEqual([...LC.Avatar.decode(look)], [2, 0, 3]);
assert.equal(A.profile({ look: 999 }).look, 0);
const gear = A.profile({ ...owned, name: 'Awan', look });
const preparation = A.create(gear, pair[1]);
assert.equal(preparation.left, undefined);
assert.ok(A.prepare(preparation, 0, { weapon: 'constructor', ally: 'pelita', abilities: ['restu', 'suria'] }, gear));
assert.equal(preparation.players[0].weapon, 'arena_sword');
assert.equal(preparation.players[0].ally, '');
assert.deepEqual([...preparation.players[0].abilities], ['', 'suria']);
assert.equal(preparation.players[0].hp, 2 * A.barHP);
advance(preparation, 45, [{ x: 1, heal: true, attack: true, ability2: true }]);
assert.equal(preparation.phase, 'prepare');
assert.equal(preparation.players[0].x, 103);
assert.equal(preparation.shots.length, 0);
assert.ok(A.prepare(preparation, 0, { weapon: 'bow', ally: 'jack', abilities: ['suria', 'suria'] }, gear));
assert.ok(A.ready(preparation, 0));
assert.equal(preparation.phase, 'prepare', 'One online fighter cannot start another player’s duel');
assert.equal(A.prepare(preparation, 0, { weapon: 'arena_bow' }, gear), false);
assert.ok(A.ready(preparation, 1));
assert.equal(preparation.phase, 'fight');
assert.equal(preparation.players[0].weapon, 'bow');
assert.deepEqual([...preparation.players[0].abilities], ['suria', '']);
assert.equal(A.prepare(preparation, 0, { weapon: 'arena_bow' }, gear), false);

const solo = A.practice({ name: 'Awan' });
advanceSolo(solo, 45);
assert.equal(solo.state.phase, 'prepare');
assert.equal(solo.opponentInput(), null);
solo.startNow();
assert.equal(solo.state.phase, 'fight');
Object.assign(solo.state.players[0], { x: 104, y: 122 });
Object.assign(solo.state.players[1], { x: 365, y: 122 });
solo.state.gates.forEach(g => { g.left = 60; });
advanceSolo(solo, 7);
assert.ok(solo.state.players[0].hp < A.hp, 'The AI navigates around a pillar and hits the player');
advanceSolo(solo, 16);
assert.equal(solo.state.phase, 'done');
assert.equal(solo.state.winner, 1);

const equippedSolo = A.practice(gear);
equippedSolo.prepare({ weapon: 'bow', ally: 'jack', abilities: ['suria', 'pantul'] });
const rival = equippedSolo.state.players[1];
assert.equal(rival.weapon, 'bow');
assert.equal(rival.ally, 'jack');
assert.deepEqual([...rival.abilities], ['suria', 'pantul']);
equippedSolo.startNow();
equippedSolo.prepare({ weapon: 'arena_sword' });
assert.equal(rival.weapon, 'bow', 'The AI loadout locks when the countdown ends');
Object.assign(equippedSolo.state.players[0], { x: 177, y: 148 });
Object.assign(rival, { x: 241, y: 148, hp: 62 });
advanceSolo(equippedSolo, 2);
assert.ok(rival.healed);
assert.ok(equippedSolo.state.summons[1]);
assert.ok(equippedSolo.state.events.some(e => e.type === 'ability' && e.kind === 'suria'));
A.finish(equippedSolo.state, 0, 'knockout');
equippedSolo.tryAgain();
assert.equal(equippedSolo.state.match, 2);
assert.equal(equippedSolo.state.players[0].look, look);
assert.notEqual(LC.Avatar.decode(equippedSolo.state.players[1].look)[0], 2);
assert.notEqual(LC.Avatar.decode(equippedSolo.state.players[1].look)[1], 0);
assert.equal(equippedSolo.state.phase, 'prepare');
assert.deepEqual([...equippedSolo.state.ready], [false, false]);
assert.ok(equippedSolo.state.players.every(p => p.weapon === 'bow' && p.ally === 'jack' && p.hp === A.hp && !p.healed && !p.used));
assert.equal(equippedSolo.state.events.length, 0);

const health = start();
advance(health, frame, [{ heal: true }, { heal: true }]);
assert.ok(health.players.every(p => !p.healed), 'Heal stays available at full health');
Object.assign(health.players[0], { x: 210, y: 148, hp: A.barHP + 4 });
Object.assign(health.players[1], { x: 230, y: 148, hp: A.hp - 5 });
advance(health, frame, [{}, { attack: true, heal: true }]);
assert.equal(health.phase, 'fight', 'The duel continues when the first bar runs out');
assert.equal(health.players[0].hp, A.barHP + 4 - A.weapon('arena_sword').damage);
assert.equal(health.players[1].hp, A.hp);
assert.equal(health.events.find(e => e.type === 'heal').amount, 5);
advance(health, frame, [{ heal: true }, {}]);
assert.equal(health.events.filter(e => e.type === 'heal').at(-1).amount, A.healHP);
health.players[0].hp = 3;
advance(health, frame, [{ heal: true }, {}]);
assert.equal(health.players[0].hp, 3, 'A fighter can heal once per match');

const summons = A.create(...pair);
advance(summons, 29, [{ x: 1, attack: true, summon: true }, { summon: true }]);
assert.equal(summons.players[0].x, 103);
assert.ok(summons.summons.every(x => x === null));
A.ready(summons, 0);
A.ready(summons, 1);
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
Object.assign(neutral, { healDrop: null, nextHeal: 99 });   // healing drops at random, and could land on them
advance(neutral, frame);
assert.equal(neutral.players[0].hp, A.hp - 10);
assert.equal(neutral.players[1].hp, 0);
assert.equal(neutral.winner, 0);

const draw = start();
Object.assign(draw.players[0], { x: 210, y: 148, hp: 8 });
Object.assign(draw.players[1], { x: 230, y: 148, hp: 8 });
advance(draw, frame, [{ attack: true }, { attack: true }]);
assert.equal(draw.phase, 'done');
assert.equal(draw.winner, null);
assert.ok(draw.players.every(p => p.hp === 0));
assert.deepEqual(Array.from(draw.events.filter(e => e.type === 'hit'), e => e.amount), [8, 8]);

const shot = start({ weapons: ['bow'], choice: { weapon: 'bow' } }, pair[1]);
Object.assign(shot.players[0], { x: 118, y: 122 });
Object.assign(shot.players[1], { x: 180, y: 122 });
advance(shot, 0.4, [{ attack: true }]);
assert.equal(shot.players[1].hp, A.hp, 'An arrow should hit a pillar before reaching the opponent');
Object.assign(shot.players[0], { x: 118, y: 148 });
Object.assign(shot.players[1], { x: 220, y: 148 });
advance(shot, 0.75, [{ attack: true }]);
assert.ok(shot.players[1].hp < A.hp, 'A ranged hit should register on a clear lane');

const autoAim = start();
Object.assign(autoAim.players[0], { x: 220, y: 148, face: 0 });
Object.assign(autoAim.players[1], { x: 205, y: 148 });
advance(autoAim, frame, [{ attack: true }]);
assert.equal(autoAim.players[0].face, Math.PI, 'Melee automatically turns toward a foe behind the fighter');
assert.ok(autoAim.players[1].hp < A.hp);

const lock = start({ choice: { weapon: 'arena_bow' } }, pair[1]);
Object.assign(lock.players[0], { x: 221, y: 148, face: Math.PI });
Object.assign(lock.players[1], { x: 285, y: 148 });
const closeMob = { id: 'm-test', kind: 'zombie', x: 197, y: 148, hp: 33, age: 0, cd: 1 };
lock.gates[0].mob = closeMob;
assert.equal(A.aimTarget(lock, 0, 'p0'), closeMob, 'Self-targeting falls back to the nearest enemy');
advance(lock, 0.35, [{ attack: true, target: 'p1' }]);
assert.ok(lock.players[1].hp < A.hp, 'The bow hits the selected enemy instead of the nearer foe');
assert.equal(closeMob.hp, 33);
closeMob.hp = 0;
assert.equal(A.aimTarget(lock, 0, 'm-test').id, 'p1', 'A defeated target loses the lock');

const drops = start();
drops.nextHeal = 0;
advance(drops, frame);
const { x, y } = drops.healDrop;
assert.ok(drops.players.every(p => Math.hypot(p.x - x, p.y - y) > 34));
assert.ok(A.pillars.every(([l, t, w, h]) => x < l || x > l + w || y < t || y > t + h));
Object.assign(drops.players[0], { x, y, hp: A.hp - 50 });
advance(drops, 0.2);
assert.equal(drops.players[0].hp, A.hp - 50, 'A drop cannot be collected until it lands');
advance(drops, 0.25);
assert.equal(drops.players[0].hp, A.hp - 50 + A.dropHP);
assert.equal(drops.healDrop, null);
assert.equal(drops.players[0].healed, false);
assert.equal(drops.events.filter(e => e.type === 'healDrop').length, 1);
assert.ok(drops.nextHeal > 0);
drops.healDrop = { x, y, left: frame / 2 };
advance(drops, frame);
assert.equal(drops.healDrop, null);
assert.equal(drops.players[0].hp, A.hp - 50 + A.dropHP, 'Expired drops give no healing');

const spells = start({ ...gear, choice: { abilities: ['suria'] } },
  { abilities: ['pantul', 'restu'], choice: { abilities: ['pantul', 'restu'] } });
Object.assign(spells.players[0], { x: 177, y: 148, hp: 75 });
Object.assign(spells.players[1], { x: 241, y: 148 });
advance(spells, 0.6, [{ ability1: true, heal: true }, { ability1: true }]);
assert.equal(spells.players[0].hp, 87, 'The fighter heals once and then takes their reflected spell');
assert.equal(spells.players[1].hp, A.hp);
assert.ok(spells.players[0].healed);
assert.equal(spells.events.filter(e => e.type === 'ability' && e.kind === 'pantul' && e.reflected === true).length, 1);
assert.ok(spells.players[0].cool[0] > 6);
Object.assign(spells.players[0], { x: 221, cd: 0 });
Object.assign(spells.players[1], { hp: 4 });
advance(spells, frame, [{ attack: true, heal: true }]);
assert.ok(spells.players[1].revived);
assert.equal(spells.players[1].hp, 16);
assert.equal(spells.players[0].hp, 87);
assert.equal(spells.phase, 'fight');

const status = start({ abilities: ['batu', 'angin'], choice: { abilities: ['batu', 'angin'] } }, pair[1]);
Object.assign(status.players[0], { x: 215, y: 148 });
Object.assign(status.players[1], { x: 238, y: 148 });
advance(status, frame, [{ ability1: true }]);
assert.equal(status.players[1].stone, A.abilities.batu.stun);
assert.equal(status.events.find(e => e.type === 'stone').target, 'p1');
advance(status, 0.4, [{}, { x: 1 }]);
assert.equal(status.players[1].x, 238, 'Petrified actors stay in place');
advance(status, 0.6);
assert.equal(status.players[1].stone, 0);
advance(status, frame, [{ ability2: true }]);
const shove = status.events.find(e => e.type === 'shove');
assert.equal(shove.x, 238);
assert.ok(shove.toX > shove.x && shove.toX === status.players[1].x);

const giant = start();
giant.gates[0].mob = { ...A.gates[0], id: 'test-giant', kind: 'giant', age: 2, hp: A.monsters.giant.hp, asleep: true, wind: 0, cd: 0 };
advance(giant, 0.2);
assert.ok(giant.gates[0].mob.asleep);
Object.assign(giant.players[0], { x: 240, y: 100 });
advance(giant, 0.4);
assert.equal(giant.events.filter(e => e.type === 'monsterWake').length, 1);
assert.equal(giant.events.filter(e => e.type === 'monsterWind').length, 1);
assert.ok(!giant.events.some(e => e.type === 'monsterHit'));
advance(giant, 0.7);
assert.equal(giant.events.filter(e => e.type === 'monsterHit' && e.kind === 'giant').length, 1);

console.log('Arena ready-up, combat, avatar persistence, status and sound events, and AI rematches passed.');
