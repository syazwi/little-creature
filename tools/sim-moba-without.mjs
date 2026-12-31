// How much is one ability worth? The same five heroes play on both sides, bots against bots, and one side's hero cannot use it.
//   node tools/sim-moba-without.mjs 90 tuah.setia semaun.janji      (matches for each, then hero.skill as in src/moba-data.js)
// "with -> without" is the average for that hero in a match. With 90 matches the wins are good to about 10 points either way, so
// look at falls and knockouts too: a difference under twice its +- may be chance. About 2 s a match on a PC with 6 cores.
import { readFileSync } from 'node:fs';
import { compileFunction } from 'node:vm';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';

const KEYS = ['falls', 'kos', 'helps', 'dealt', 'earned', 'teamFalls', 'teamKos'], THREADS = 6;
if (isMainThread) {
  const count = Number(process.argv[2]), names = process.argv.slice(3);
  if (!(count > 0) || !names.length) { console.log('node tools/sim-moba-without.mjs <matches> <hero.skill> ...'); process.exit(1); }
  const jobs = names.flatMap((name, q) => Array.from({ length: count }, (_, i) => ({ name, i, q }))), rows = [];
  await Promise.all(Array.from({ length: THREADS }, () => new Promise((done, fail) => {
    const w = new Worker(new URL(import.meta.url)), next = () => { const job = jobs.shift(); if (job) w.postMessage(job); else { w.terminate(); done(); } };
    w.on('message', (row) => { rows.push(row); next(); }); w.on('error', fail); next();
  })));
  for (const name of names) {
    const L = rows.filter((r) => r.name === name), mean = (f) => L.reduce((s, r) => s + f(r), 0) / L.length;
    const parts = KEYS.map((k) => { const d = (r) => r.without[k] - r.with[k], m = mean(d), error = Math.sqrt(mean((r) => (d(r) - m) ** 2) / L.length), n = k === 'dealt' || k === 'earned' ? 0 : 2; return `${k} ${mean((r) => r.with[k]).toFixed(n)} -> ${mean((r) => r.without[k]).toFixed(n)} (${m < 0 ? '' : '+'}${m.toFixed(n)} +-${error.toFixed(n)})`; });
    console.log(`${name}: ${L.length} matches, the side without it wins ${(mean((r) => (r.won ? 1 : 0)) * 100).toFixed(0)}%\n  ${parts.join('\n  ')}`);
  }
} else {
  const LC = {};
  for (const file of ['moba-data', 'moba-own', 'moba-map', 'moba-command', 'moba-crowd', 'moba-night', 'moba-rise', 'moba-sim', 'moba-bots', 'moba-command-bot']) {
    compileFunction(readFileSync(new URL(`../src/${file}.js`, import.meta.url), 'utf8'), ['window'], { filename: file + '.js' })({ LC });
  }
  const { Moba: S, MobaBots: B, MobaCommand: C, MobaData: D } = LC;
  parentPort.on('message', ({ name, i, q }) => {
    const [kind, id] = name.split('.'), slot = D.heroes[kind] ? D.heroes[kind].skills.findIndex((s) => s.id === id) : -1;
    if (slot < 0) throw new Error(`There is no ${name}`);
    const seed = (i * 13 + q) * 977 + 77, five = B.lineup(kind, D.heroes[kind].job, seed).slice(0, 5), side = i % 2, a = [], orders = [];
    const m = S.create({ seed, heroes: [...five, ...five].map((h, n) => ({ ...h, team: n < 5 ? 0 : 1, bot: true })), leaders: [{ bot: true }, { bot: true }] });
    const [without, other] = [side, 1 - side].map((t) => m.heroes.find((h) => h.team === t && h.kind === kind)), pick = (h) => Object.fromEntries(KEYS.map((k) => [k, h[k]]));
    while (m.phase !== 'done' && m.n < 60000) { without.cds[slot] = 99; B.fill(m, a, 'normal'); C.fill(m, orders, 'normal'); S.step(m, a, D.step, orders); }
    // A rescue can change a teammate's falls without changing the caster's own count.
    function result(h) {
      const team = m.heroes.filter(u => u.team === h.team);
      return { ...pick(h), teamFalls: team.reduce((n, u) => n + u.falls, 0), teamKos: team.reduce((n, u) => n + u.kos, 0) };
    }
    parentPort.postMessage({ name, won: m.winner === side, with: result(other), without: result(without) });
  });
}
