// Lima Pendekar: bots against bots, for balance. Usage: node tools/sim-moba.mjs [matches] [seed]
// Two levels against each other, sides swapped every match: MOBA_LEVELS=hard,easy node tools/sim-moba.mjs 100
// Matches have a bot Commander on each side. MOBA_COMMAND=off: as it was before them. MOBA_LEADERS=hard,easy: two kinds of Commander (or none, who does nothing), the same heroes, sides swapped
// To try numbers without editing moba-data.js: MOBA_TRY='{"towers.outer.hp":1400}' node tools/sim-moba.mjs 60
import { readFileSync } from 'node:fs';
import { compileFunction } from 'node:vm';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const LC = {};
for (const file of ['moba-data.js', 'moba-own.js', 'moba-map.js', 'moba-command.js', 'moba-crowd.js', 'moba-night.js', 'moba-rise.js', 'moba-sim.js', 'moba-bots.js', 'moba-command-bot.js']) {
  // Each worker already owns its JS environment. Keep the game modules together as in a browser.
  compileFunction(readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8'), ['window'], { filename: file })({ LC });
}
const { Moba, MobaBots, MobaCommand, MobaData: D } = LC, STEP = D.step, commanders = process.env.MOBA_COMMAND !== 'off', heads = (process.env.MOBA_LEADERS || '').split(',').filter(Boolean);
for (const [path, value] of Object.entries(JSON.parse(process.env.MOBA_TRY || '{}'))) {
  const keys = path.split('.'), last = keys.pop();
  keys.reduce((o, k) => o[k], D)[last] = value;
}
const levels = (process.env.MOBA_LEVELS || 'normal').split(','), duel = levels.length > 1;
const matches = +(process.argv[2] || 200), first = +(process.argv[3] || 1);
const ready = D.order.filter((k) => D.heroes[k].hp), jobs = D.jobOrder;
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const pc = (a, b) => (b ? `${(a / b * 100).toFixed(0)}%` : '-'), mean = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1);

// the game's own teams, for a player who picks any hero for any job. A bot plays for them here
const picks = Object.keys(D.jobs).filter((j) => jobs.includes(j) && j !== 'bottom2');
function lineup(n) {
  // half the players take the job their hero suggests, half take any
  const kind = ready[n % ready.length], round = Math.floor(n / ready.length);
  return MobaBots.lineup(kind, round % 2 ? D.heroes[kind].job : picks[(round >> 1) % picks.length], first + n * 977).map((h) => ({ ...h, bot: true }));
}
// Do the bots stand by each other? Looked at ten times a second.
// siege: heroes hit an outer or inner tower. cry: a hero loses a fifth of its health to enemy heroes in 4 s. Who comes, and how soon?
function watcher(m, log) {
  const sieges = new Map(), cries = new Map(), hp = new Map(m.towers.map((t) => [t.id, t.hp])), gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const by = (t, team, r) => m.heroes.filter((h) => h.team === team && h.hp > 0 && gap(h, t) < r).length;
  return () => {
    for (const t of m.towers) {
      if (t.tier === 'core') continue;
      const lost = hp.get(t.id) - t.hp, foes = by(t, 1 - t.team, 155); hp.set(t.id, t.hp);
      let s = sieges.get(t.id);
      if (lost > 0 && foes && !s) sieges.set(t.id, s = { t: m.t, hit: m.t, hp: t.hp + lost, foes: 0, mates: 0, came: -1, up: m.heroes.filter((h) => h.team === t.team && h.hp > h.max * 0.42).length });
      if (!s) continue;
      if (lost > 0 && foes) s.hit = m.t;
      const mates = by(t, t.team, 190);
      s.foes = Math.max(s.foes, foes); s.mates = Math.max(s.mates, mates); if (mates && s.came < 0) s.came = m.t - s.t;
      if (t.hp > 0 && m.t - s.hit < 5) continue;
      sieges.delete(t.id);
      if ((s.hp - t.hp) / t.max >= 0.05) log.sieges.push([s.came, s.foes, s.mates, t.hp <= 0 ? 1 : 0, s.up, m.t - s.t]);
    }
    for (const h of m.heroes) {
      let c = cries.get(h.id);
      if (!c && h.hp > 0) {
        const foes = m.heroes.filter((o) => m.t - (h.hurtBy[o.id] ?? -99) < 0.15);
        if (foes.length) cries.set(h.id, c = { t: m.t, foes, done: false, hp: h.hp, mates: m.heroes.filter((o) => o !== h && o.team === h.team && o.hp > o.max * 0.45 && gap(o, h) < 420).map((o) => ({ o, d: gap(o, h), helped: false })) });
      }
      if (!c) continue;
      if (!c.done) {
        for (const q of c.mates) if (gap(q.o, h) < 120 && q.o.hp > 0 || c.foes.some((f) => (f.hurtBy[q.o.id] ?? -99) > c.t)) q.helped = true;
        if (h.hp <= 0 || m.t - c.t > 4) { c.done = true; if (h.hp <= 0 || c.hp - h.hp > h.max * 0.2) { if (c.mates.length) log.came[c.mates.some((q) => q.helped) ? 0 : 1]++; } if (h.hp <= 0 || c.hp - h.hp > h.max * 0.2) for (const q of c.mates) log.cries.push([q.d < 185 ? 0 : 1, q.helped ? 1 : 0]); }
      }
      if (c.done && m.t - h.hurtT > 5) cries.delete(h.id);
    }
  };
}
const level0 = (n) => duel ? n % 2 ? [levels[1], levels[0]] : levels : levels[0];
function play(from, to) {
  const log = { length: [], reasons: {}, wins: [0, 0, 0], hero: {}, spread: [], firstTower: [0, 0], kos: [], lv4: [], lv10: [], stuck: 0, worst: 0, ms: 0, steps: 0,
    first: 0, bought: [[], [], []], bags: [], left: [], prizes: {}, prizeKinds: [], spells: 0, mvp: {},
    bosses: Object.fromEntries(Array.from(D.bosses, (k) => [k, [0, 0]])), five: 0, contested: 0, giants: [], giantWin: [0, 0], ghosts: 0, jungle: 0, times: [[], [], [], []], fallen: [], sieges: [], cries: [], came: [0, 0], orders: {}, kinds: {}, where: {}, food: { thrown: 0, own: 0, stolen: 0, health: 0 }, crowd: { calls: 0, help: 0, came: 0 }, rush: { n: 0, spirits: 0, blows: 0, harm: 0, kos: 0 }, wrecked: 0, stopped: [], built: [], got: [], spare: [], fixed: [], harm: [], headWins: 0, early: [], ups: [0, 0, 0], struck: [0, 0], leadKo: 0, waits: [] };
  for (const k of ready) { log.hero[k] = { n: 0, w: 0, dealt: 0, kos: 0, falls: 0, prizes: 0 }; }
  for (let n = from; n < to; n++) {
    const m = Moba.create({ seed: first + n, heroes: lineup(n), leaders: commanders ? [{ bot: true }, { bot: true }] : null }), inputs = [], orders = [null, null], chief = heads.length > 1 ? n % 2 ? [heads[1], heads[0]] : heads : heads[0] || level0(n), last = [0, 0], level = duel ? n % 2 ? [levels[1], levels[0]] : levels : levels[0], count = Array(10).fill(0);
    if (commanders) m.leaders.forEach((L, t) => { if ((Array.isArray(chief) ? chief[t] : chief) === 'none') L.bot = false; });   // none: a Commander who never does anything
    let tower = -1, spread = 0, contest = false, giant = -1, giants = 0, near = [-99, -99], fallen = 0; const bossed = [];
    const lv4 = Array(10).fill(0), lv10 = Array(10).fill(0), still = Array(10).fill(0), was = m.heroes.map((h) => [h.x, h.y]);
    const start = performance.now(), look = watcher(m, log);
    while (m.phase === 'play') {
      MobaBots.fill(m, inputs, level);
      if (commanders) MobaCommand.fill(m, orders, chief);
      Moba.step(m, inputs, STEP, orders);
      log.steps++; if (m.n % 3 === 0) look();
      for (const e of m.events) if (e.t === m.t) {
        if (e.type === 'tower' && tower < 0) tower = 1 - e.team;
        if (e.type === 'order') { log.orders[e.do] = (log.orders[e.do] || 0) + 1; log.waits.push(m.t - last[e.team]); last[e.team] = m.t; if (e.do === 'build') { log.kinds[e.kind] = (log.kinds[e.kind] || 0) + 1; const w = ['home', 'between', 'front'][m.posts.find((p) => p.id === e.on).place % 3]; log.where[w] = (log.where[w] || 0) + 1; } if (e.do === 'raise') log.ups[e.level - 1]++; }
        if (e.type === 'post') log.wrecked++;
        if (e.type === 'food') log.food.thrown += e.items.length;
        if (e.type === 'shout') { log.crowd.calls++; if (e.help) log.crowd.help++; }
        if (e.type === 'treat') { log.crowd.came++; log.food.thrown++; }
        if (e.type === 'eat') { log.food[e.stolen ? 'stolen' : 'own']++; if (!e.stolen) log.food.health += e.amount; }
        if (e.type === 'rush') { log.rush.n++; log.rush.spirits += e.n; }
        if (e.type === 'hit' && e.what === 'malam') { const b = m.camps.find((c) => c.id === e.from); if (b && b.rush > m.t) { log.rush.blows++; log.rush.harm += e.amount; } }
        if (e.type === 'ko' && e.what === 'malam' && e.chief) log.rush.kos++;
        if (e.type === 'ko' && e.recap[0] && /^(post|leader)$/.test(e.recap[0].from)) log.leadKo++;
        if (e.type === 'buy' && count[e.who - 1] < 3) log.bought[count[e.who - 1]++].push(m.t);
        if (e.type === 'spell') log.spells++;
        if (e.type === 'level' && e.level === 4) lv4[e.who - 1] = m.t;
        if (e.type === 'level' && e.level === 10) lv10[e.who - 1] = m.t;
        if (e.type === 'cleared') { if (e.kind === 'gergasi') { giants++; if (giant < 0) giant = e.team; } else if (D.camps[e.kind].boss) { log.ghosts++; log.bosses[e.kind][0]++; bossed.push([e.kind, e.team]); } else log.jungle++; }
        if (e.type === 'tower' && fallen < 4) log.times[fallen++].push(m.t);
      }
      // both teams contest the giant: two or more heroes of each within 200 px of its ring, in the same ten seconds of its life
      if (!contest && m.n % 15 === 0 && m.camps.some((b) => b.kind === 'gergasi' && b.hp > 0)) {
        for (const t of [0, 1]) if (m.heroes.filter((h) => h.team === t && h.hp > 0 && Math.hypot(h.x - 800, h.y - 632) < 200).length >= 2) near[t] = m.t;
        contest = Math.abs(near[0] - near[1]) < 10 && near[0] > 0;
      }
      if (m.n % 15 === 0) m.heroes.forEach((h, i) => {   // wants to walk, but does not
        const go = inputs[i].x || inputs[i].y, moved = Math.hypot(h.x - was[i][0], h.y - was[i][1]);
        still[i] = h.hp > 0 && go && !h.effects.length && !h.wind && moved < 3 ? still[i] + 0.5 : 0;
        log.worst = Math.max(log.worst, still[i]);
        if (still[i] === 2.5) log.stuck++;
        was[i] = [h.x, h.y];
      });
      if (!spread && m.t >= 360) spread = mean([0, 1].map((t) => { const x = m.heroes.filter((h) => h.team === t).map((h) => h.xp); return Math.min(...x) / Math.max(...x); }));
    }
    log.ms += performance.now() - start; for (const h of m.heroes) { log.bags.push([h.items.length, h.tiers.reduce((n, t) => n + t - 1, 0)]); log.left.push(h.manik); }
    if (m.t >= 300) { log.five++; if (contest) log.contested++; log.giants.push(giants); }
    if (giant >= 0 && m.winner >= 0) log.giantWin[giant === m.winner ? 0 : 1]++;
    log.fallen.push(m.towers.filter((t) => t.hp <= 0).length);
    log.length.push(m.t); log.reasons[m.reason] = (log.reasons[m.reason] || 0) + 1; log.wins[m.winner < 0 ? 2 : m.winner]++;
    for (const [k, team] of bossed) if (team === m.winner) log.bosses[k][1]++;
    if (duel && m.winner === n % 2) log.first++;
    if (heads.length > 1 && m.winner === n % 2) log.headWins++;
    for (const L of m.leaders) { log.stopped.push(L.stopped); log.built.push(L.built); log.got.push(L.got); log.spare.push(L.bekal); log.fixed.push(L.fixed); log.harm.push(L.harm); }
    const prizes = Moba.honours(m), kinds = new Set();
    for (const h of m.heroes) { if (prizes[h.id].length) { log.hero[h.kind].prizes++; kinds.add(h.kind); } for (const p of prizes[h.id]) (log.prizes[p] ||= {})[h.kind] = (log.prizes[p]?.[h.kind] || 0) + 1; }
    log.prizeKinds.push(kinds.size);
    for (const b of Moba.mvp(m)) { const h = m.heroes[b.id - 1]; log.mvp[h.kind] = (log.mvp[h.kind] || 0) + 1; }
    if (spread) log.spread.push(spread);
    if (tower >= 0 && m.winner >= 0) log.firstTower[tower === m.winner ? 0 : 1]++;
    log.kos.push(m.heroes.reduce((a, h) => a + h.kos, 0));
    log.lv4.push(...lv4.filter(Boolean)); log.lv10.push(...lv10.filter(Boolean));
    for (const h of m.heroes) { const r = log.hero[h.kind]; r.n++; r.w += h.team === m.winner; r.dealt += h.dealt; r.kos += h.kos; r.falls += h.falls; }
  }
  return log;
}
function merge(a, b) {
  for (const k in b) {
    if (Array.isArray(b[k]) && (k === 'wins' || k === 'came' || k === 'firstTower' || k === 'giantWin' || k === 'ups')) b[k].forEach((v, i) => { a[k][i] += v; });
    else if (k === 'bought') b[k].forEach((v, i) => a[k][i].push(...v)); else if (k === 'bags' || k === 'left') a[k].push(...b[k]);
    else if (k === 'prizes' && !Object.keys(a[k]).length) a[k] = b[k];
    else if (k === 'prizes' && typeof b[k] === 'object') { for (const p in b[k]) { a[k][p] ||= {}; for (const j in b[k][p]) a[k][p][j] = (a[k][p][j] || 0) + b[k][p][j]; } }
    else if (k === 'times') b[k].forEach((v, i) => a[k][i].push(...v));
    else if (Array.isArray(b[k])) a[k].push(...b[k]);
    else if (typeof b[k] === 'object') { for (const j in b[k]) { if (typeof b[k][j] === 'object') merge(a[k][j], b[k][j]); else a[k][j] = (a[k][j] || 0) + b[k][j]; } }
    else a[k] = k === 'worst' ? Math.max(a[k], b[k]) : a[k] + b[k];
  }
  return a;
}

if (!isMainThread) parentPort.postMessage(play(workerData.from, workerData.to));
else {
  // the matches are shared out over the processor's cores
  const cores = Math.max(1, Math.min(matches, availableParallelism() - 1)), jobsOut = [];
  for (let i = 0; i < cores; i++) jobsOut.push(new Promise((done, fail) => new Worker(new URL(import.meta.url), { argv: process.argv.slice(2),
    workerData: { from: Math.floor(matches * i / cores), to: Math.floor(matches * (i + 1) / cores) } }).on('message', done).on('error', fail)));
  report((await Promise.all(jobsOut)).reduce(merge));
}

function report(log) {
  log.length.sort((a, b) => a - b);
  const decided = log.wins[0] + log.wins[1];
  console.log(`${matches} matches, ${duel ? `${levels[0]} bots against ${levels[1]} bots` : `ten ${levels[0]} bots`}`);
  if (duel) console.log(`levels      ${levels[0]} beats ${levels[1]} ${pc(log.first, decided)}   (hard against easy: want 85%)`);
  console.log(`length      average ${clock(mean(log.length))}, shortest ${clock(log.length[0])}, longest ${clock(log.length.at(-1))}, over 13:00 ${pc(log.length.filter((t) => t > 780).length, matches)}, over 16:00 ${pc(log.length.filter((t) => t > 960).length, matches)}   (nothing ends a match but a fallen Tiang Seri)`);
  console.log(`endings     ${Object.entries(log.reasons).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  console.log(`sides       River ${pc(log.wins[0], decided)}, Forest ${pc(log.wins[1], decided)}, draws ${log.wins[2]}   (want 45% to 55%)`);
  console.log(`first tower its team wins ${pc(log.firstTower[0], log.firstTower[0] + log.firstTower[1])}   (want 55% to 70%)`);
  console.log(`experience  lowest hero has ${pc(mean(log.spread), 1)} of the highest at 6:00   (want 65%)`);
  console.log(`levels      4 at ${clock(mean(log.lv4))}, 10 at ${clock(mean(log.lv10))}; knockouts a match ${mean(log.kos).toFixed(1)}`);
  console.log(`giant       both teams contest it in ${pc(log.contested, log.five)} of matches that reach 5:00   (want 60%); beaten ${mean(log.giants).toFixed(1)} times a match, and its first winners win ${pc(log.giantWin[0], log.giantWin[0] + log.giantWin[1])}`);
  console.log(`camps       ${(log.jungle / matches).toFixed(1)} jungle camps and ${(log.ghosts / matches).toFixed(1)} bosses of the upper ring cleared a match`);
  console.log(`bosses      ${Object.entries(log.bosses).map(([k, q]) => `${k} ${q[0]} (${pc(q[1], q[0])})`).join(', ')}   (times beaten, and how often that team then won)`);
  console.log(`towers      ${mean(log.fallen).toFixed(1)} fall a match; the first four at ${log.times.map((t) => clock(mean(t))).join(', ')}`);
  const met = log.sieges.filter((q) => q[0] >= 0 && q[0] <= 6), fell = log.sieges.filter((q) => q[3]), cry = [0, 1].map((n) => log.cries.filter((q) => q[0] === n));
  console.log(`defending   heroes hit a lane tower ${(log.sieges.length / matches).toFixed(1)} times a match: a defender is there within 6 s ${pc(met.length, log.sieges.length)}, as many defenders as attackers ${pc(log.sieges.filter((q) => q[2] >= q[1]).length, log.sieges.length)}. It falls ${pc(fell.length, log.sieges.length)}; ${pc(fell.filter((q) => !q[2]).length, fell.length)} of those with nobody there (then ${mean(fell.filter((q) => !q[2]).map((q) => q[4])).toFixed(1)} of the five were well, and it took ${mean(fell.filter((q) => !q[2]).map((q) => q[5])).toFixed(0)} s)`);
  console.log(`helping     when a hero is in trouble, someone comes ${pc(log.came[0], log.came[0] + log.came[1])}. A well teammate joins in within 4 s: ${pc(cry[0].filter((q) => q[1]).length, cry[0].length)} of those under 185 px away, ${pc(cry[1].filter((q) => q[1]).length, cry[1].length)} of those 185 to 420 px away`);
  if (commanders) {
    const all = Object.values(log.kinds).reduce((a, b) => a + b, 0), kos = log.kos.reduce((a, b) => a + b, 0);
    if (heads.length > 1) console.log(`commanders  a ${heads[0]} one beats a ${heads[1]} one with the same heroes ${pc(log.headWins, decided)}   (want 60% to 70%)`);
    console.log(`commanders  each builds ${mean(log.built).toFixed(1)} towers (${Object.entries(log.kinds).map(([k, v]) => `${k} ${pc(v, all)}`).join(', ')}; want 15% each; ${Object.entries(log.where).map(([k, v]) => `${k} ${pc(v, all)}`).join(', ')}), to level 2 ${(log.ups[1] / matches / 2).toFixed(1)}, to level 3 ${(log.ups[2] / matches / 2).toFixed(1)}; ${(log.wrecked / matches / 2).toFixed(1)} are broken`);
    console.log(`bekal       comes in ${mean(log.got).toFixed(0)}, left at the end ${pc(mean(log.spare), mean(log.got))}   (want under 15%); an order every ${mean(log.waits).toFixed(0)} s: ${Object.entries(log.orders).map(([k, v]) => `${k} ${(v / matches / 2).toFixed(1)}`).join(', ')}`);
    console.log(`ketupat     ${(log.food.thrown / matches / 2).toFixed(1)} thrown by each: ${pc(log.food.own, log.food.thrown)} eaten by their own, ${pc(log.food.stolen, log.food.thrown)} stolen; ${(log.food.health / matches / 2).toFixed(0)} health given`);
    console.log(`crowd       calls ${(log.crowd.calls / matches / 2).toFixed(1)} times for each side, ${pc(log.crowd.help, log.crowd.calls)} of them somebody who is hurt; ${pc(log.crowd.came, log.crowd.help)} of those come and get their Ketupat`);
    console.log(`serbu       ${(log.rush.n / matches / 2).toFixed(1)} by each, ${(log.rush.spirits / Math.max(1, log.rush.n)).toFixed(1)} spirits at a time, ${(log.rush.blows / Math.max(1, log.rush.n)).toFixed(1)} blows and ${(log.rush.harm / Math.max(1, log.rush.n)).toFixed(0)} harm each time; ${(log.rush.kos / matches / 2).toFixed(2)} knocked out by them`);
    console.log(`their work  ${mean(log.stopped).toFixed(0)} laskar stopped at home, ${mean(log.harm).toFixed(0)} harm, ${mean(log.fixed).toFixed(0)} repaired; most of a knockout came from them in ${pc(log.leadKo, kos)}   (want under 10%)`);
  }
  for (const [k, r] of Object.entries(log.hero)) console.log(`${D.heroes[k].short.padEnd(11)} wins ${pc(r.w, r.n)}, in ${pc(r.n, matches * 10)} of places, knocks out ${(r.kos / r.n).toFixed(1)}, falls ${(r.falls / r.n).toFixed(1)}, damage ${(r.dealt / r.n).toFixed(0)}`);
  console.log(`items       bought something at ${clock(mean(log.bought[0]))}, ${clock(mean(log.bought[1]))} and ${clock(mean(log.bought[2]))}; at the end ${mean(log.bags.map((q) => q[0])).toFixed(1)} items, made better ${mean(log.bags.map((q) => q[1])).toFixed(1)} times, and ${Math.round(log.left.sort((x, y) => x - y)[log.left.length >> 1])} manik not used; battle spells used ${(log.spells / matches).toFixed(1)} a match`);
  console.log(`highlights  ${mean(log.prizeKinds).toFixed(1)} kinds of hero earn one in a match, fewest ${Math.min(...log.prizeKinds)}`);
  console.log(`mvp         ${ready.map((k) => `${D.heroes[k].short} ${pc(log.mvp[k] || 0, log.hero[k].n)}`).join(', ')}   (how often a hero is the best of the team when it plays; even would be 20%)`);
  for (const [p, r] of Object.entries(log.prizes)) console.log(`  ${p.padEnd(16)} ${Object.entries(r).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${D.heroes[k].short} ${v}`).join(', ')}`);
  console.log(`stuck       ${log.stuck} times over 2 s, longest ${log.worst} s`);
  console.log(`speed       ${(log.ms / log.steps).toFixed(3)} ms a step with ten bots thinking   (want under 2 ms)`);
}
