/* Lima Pendekar: Bangkit, rising stronger. Whoever fights enemy heroes fills a fighting bar. With a full bar, being knocked out,
 * or getting home almost knocked out, opens a small game of a few seconds. Win it, and one attribute grows and the aura
 * shows, until the match is over. The numbers are D.rise in moba-data.js, the picture is in moba-ui-rise.js and
 * scenes/MobaRise.js.
 *
 * A small game is a list of what will come (script), made from a seed, so the host and a guest have the same one. The player
 * sends back what they pressed and when, [seconds, button], and the host works out the result again from that (judge).
 * Plain data and no Phaser, so tools/test-moba.mjs can play it in Node. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, R = D.rise, api = null;

  function cat(h) { return h.mix ? h.mix.cat : R.of[h.kind]; }   // the category of a hero in a match
  function giftOf(h) { return R.gifts[cat(h)]; }
  // what the wins of this hero add to one thing: hp, def, power, speed, rate or range. The last win is the Rainbow aura: some of each
  function up(h, what) { return h.rises ? (giftOf(h).gives[what] || 0) * Math.min(h.rises, R.most - 1) + (h.rises >= R.most ? R.rainbow.gives[what] || 0 : 0) : 0; }
  function rainbow(n) { return n >= R.most; }   // is the win with this number the Rainbow aura?
  function shade(kind, n) { return rainbow(n) ? R.rainbow : R.gifts[kind]; }   // what win number n is called, and its colour
  function dot(g, kind, n, x, y, r, alpha) {   // the mark for win number n: a disc, or seven rings inside each other
    if (!rainbow(n)) { g.fillStyle(R.gifts[kind].color, alpha).fillCircle(x, y, r); return; }
    R.rainbow.colors.forEach(function (c, i) { g.fillStyle(c, alpha).fillCircle(x, y, r * (1 - i / 7)); });
  }
  function open(m, h) { return m.t >= R.from && h.rises < R.most; }   // may the bar fill, and a game come?
  function full(h) { return h.spirit >= 1; }
  // for the screen. sum: what n wins give together, in words. short: only the first thing. worth: the attribute itself, as it is with n wins
  function sum(kind, n, short) { if (rainbow(n) && !short) return R.rainbow.text; var s = R.gifts[kind].text.replace(/\d+/g, function (d) { return d * Math.min(n, R.most - 1); }); return short ? s.split(/,| and/)[0] : s; }
  function worth(m, h, n) {
    var kind = cat(h), S = LC.Moba, was = h.rises, v;
    h.rises = n;
    v = kind === 'health' ? S.maxOf(h) : kind === 'defence' ? S.defence(m, h) : kind === 'power' ? S.power(h) : kind === 'range' ? S.range(h) : (S.spec(h).speed + h.gear.speed) * (1 + up(h, 'speed'));
    h.rises = was; return Math.round(v);
  }

  // ------------------------------------------------------------------ the fighting bar
  // Points from the same one count less and less, so two friends on opposite teams cannot fill it for each other
  function feed(m, h, from, points) {
    if (h.rises >= R.most || h.spirit >= 1 || h.rise || !(points > 0)) return;
    var part = points / R.need * (1 + R.before * h.rises) / (h.mix ? LC.MobaOwn.pace(h.mix) : R.pace[h.kind]), had = h.spiritBy[from] || 0, room = Math.max(0, R.fair - had), fresh = Math.min(part, room);
    part = fresh + (part - fresh) * R.stale;
    h.spiritBy[from] = had + part;
    h.spirit = Math.min(1, h.spirit + part);
  }
  function fought(m, h, by, amount) {   // a hero hurt a hero: both were in the fight
    var part = Math.min(amount, h.max) / h.max;
    feed(m, by, h.id, part); feed(m, h, by.id, part * R.taken);
  }
  function helped(m, by, h, amount) {   // healing a friend counts while enemy heroes are after them
    for (var id in h.hurtBy) if (m.t - h.hurtBy[id] <= D.times.assist) { feed(m, by, h.id, amount / h.max * R.aid); return; }
  }

  // ------------------------------------------------------------------ a small game begins, and ends
  function begin(m, h, home) {
    var r = h.rise = { id: ++m.lastId, seed: 1 + Math.floor(api.random(m) * 1e6), stage: h.rises, t: m.t, home: home, until: m.t + R.read + R.ready + R.last + R.grace };   // read: the page that explains it comes first
    api.emit(m, 'trial', { who: h.id, game: r.id, seed: r.seed, stage: r.stage, home: home });
  }
  function down(m, h) {   // knocked out: is there time for it?
    if (open(m, h) && full(h) && !h.rise && h.back - m.t >= R.ready + R.last + 0.3) begin(m, h, false);
  }
  function step(m, h, answer, athome) {
    if (!athome) h.riseOff = false;
    if (h.rise) {
      if (answer && answer.game === h.rise.id) settle(m, h, answer.marks); else if (m.t > h.rise.until) settle(m, h, []);
    } else if (athome && h.hp > 0 && !h.riseOff && h.hp < h.max * R.low && open(m, h) && full(h)) begin(m, h, true);
  }
  function settle(m, h, marks) {
    var r = h.rise, n = marks.length, won = false;
    h.rise = null;
    if (!n) { h.riseOff = true; api.emit(m, 'rose', { who: h.id, kept: true }); return; }   // skipped: the bar stays full for the next time
    h.spirit = 0; h.spiritBy = {}; h.riseOff = true;
    // it cannot have been played faster than time goes by
    if (m.t - r.t > marks[n - 1][0] + R.ready - 0.5) won = judge(script(cat(h), r.seed, r.stage), marks, 99).won;
    if (won) { h.rises++; api.refit(h); }
    api.emit(m, 'rose', { who: h.id, won: won, rises: h.rises });   // no place: everybody hears this, also about somebody they cannot see
  }
  function clean(a) {   // an answer as it came in, made safe
    if (!a || typeof a !== 'object' || !Number.isInteger(a.game) || !Array.isArray(a.marks)) return null;
    var last = 0, marks = [];
    for (var i = 0; i < a.marks.length && i < 40; i++) {
      var q = a.marks[i];
      if (!Array.isArray(q) || !Number.isFinite(q[0]) || q[0] < last || q[0] > R.last + 0.1 || !(q[1] === 0 || q[1] === 1 || q[1] === 2)) return null;
      marks.push([last = q[0], q[1]]);
    }
    return { game: a.game, marks: marks };
  }

  // ------------------------------------------------------------------ the five small games
  function dice(seed) { var a = seed | 0; return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function pick(list, stage) { return list[Math.min(stage, list.length - 1)]; }
  // kind: which category. stage: how many times it was won before, so it gets harder. The pattern is new every time
  function script(kind, seed, stage) {
    var r = dice(seed * 31 + stage), G = R.games[kind], s = { kind: kind, stage: stage, items: [] }, i, t, b, was = -1, row = 0;
    for (var k in G) s[k] = Array.isArray(G[k]) ? pick(G[k], stage) : G[k];
    if (kind === 'health') {   // tap on every beat of the heart. The heart does not beat evenly: it slows down or hurries a little
      t = 0.75; b = s.gap * (0.96 + r() * 0.08);
      for (i = 0; i < s.count; i++) { s.items.push({ t: t }); t += b * (1 + (r() - 0.5) * s.sway); }
    } else if (kind === 'defence') {   // stones from the left (0) and the right (1): t is when they are here
      for (i = 0, t = s.fly + 0.15; i < s.count; i++, t += s.gap * (0.92 + r() * 0.16)) {
        b = r() < 0.5 ? 0 : 1;
        if (b === was && ++row > 1) { b = 1 - b; row = 0; } else if (b !== was) row = 0;
        was = b; s.items.push({ t: t, b: b });
      }
    } else if (kind === 'power') for (i = 0; i < s.count; i++) s.items.push({ at: 0.56 + r() * 0.3, fill: 0.85 + r() * 0.3 });   // hold until the mark. fill: seconds until it is full
    else if (kind === 'speed') for (i = 0; i < s.count; i++) { b = Math.floor(r() * (was < 0 ? 3 : 2)); if (was >= 0 && b >= was) b++; was = b; s.items.push({ b: b }); }   // the next back is never the same one
    else {   // the aim goes to and fro. Each dart has its own mark
      s.from = r(); for (i = 0; i < s.count; i++) { do b = 0.16 + r() * 0.68; while (was >= 0 && Math.abs(b - was) < 0.2); was = b; s.items.push({ at: b }); }
    }
    return s;
  }
  function aimAt(s, t) { var u = (t / s.turn + s.from) % 1; return u < 0.5 ? u * 2 : 2 - u * 2; }   // where the aim is, 0 to 1
  // how it stands at `now`, from what was pressed so far: got and what is lost, one word for each item ('hit', 'miss' or ''), over, won
  function judge(s, marks, now) {
    var n = s.items.length, is = s.items.map(function () { return ''; }), got = 0, slips = 0, next = 0, held = -1, i, j, q, best;
    function mark(k, v) { is[k] = v; if (v === 'hit') got++; }
    for (j = 0; j < marks.length; j++) {
      var t = marks[j][0], b = marks[j][1];
      if (s.time && t > s.time) break;
      if (s.kind === 'health') {
        best = -1;
        for (i = 0; i < n; i++) if (!is[i] && Math.abs(t - s.items[i].t) <= s.near && (best < 0 || Math.abs(t - s.items[i].t) < Math.abs(t - s.items[best].t))) best = i;
        if (best < 0) slips++; else mark(best, 'hit');
      } else if (s.kind === 'defence') {   // the first press while a stone flies decides
        for (i = 0; i < n; i++) if (!is[i] && t >= s.items[i].t - s.fly && t <= s.items[i].t + 0.05) { mark(i, s.items[i].b === b ? 'hit' : 'miss'); break; }
      } else if (s.kind === 'power') {
        if (b === 1) held = t; else if (held >= 0 && next < n) { q = s.items[next]; mark(next++, Math.abs((t - held) / q.fill - q.at) <= s.near ? 'hit' : 'miss'); held = -1; }
      } else if (s.kind === 'speed') { if (next < n) { if (s.items[next].b === b) mark(next++, 'hit'); else slips++; } }
      else if (next < n) mark(next, Math.abs(aimAt(s, t) - s.items[next++].at) <= s.near ? 'hit' : 'miss');
    }
    if (s.kind === 'power' && held >= 0 && next < n && now - held > s.items[next].fill) { mark(next++, 'miss'); held = -1; }   // held too long: it runs over
    if (s.kind === 'health' || s.kind === 'defence') for (i = 0; i < n; i++) if (!is[i] && now > s.items[i].t + (s.kind === 'health' ? s.near : 0.05)) mark(i, 'miss');
    var lost = is.filter(function (v) { return v === 'miss'; }).length, won = got >= s.need && slips <= s.slips, all = is.every(Boolean);
    return { is: is, got: got, slips: slips, next: next, held: held, won: won, over: now >= (s.time || R.last) || lost > n - s.need || slips > s.slips || all || won && s.kind !== 'health' };   // the heart is heard to the end, because one tap too many can still lose it
  }
  // what a bot sends: a game played well, or one that is lost
  function play(s, well) {
    var t = 0.3;
    if (!well) return [[0.1, 2]];
    return s.items.reduce(function (list, q, i) {
      if (s.kind === 'health') list.push([q.t, 0]);
      else if (s.kind === 'defence') list.push([q.t - 0.1, q.b]);
      else if (s.kind === 'power') { list.push([t, 1], [t + q.at * q.fill, 0]); t += q.at * q.fill + 0.3; }
      else if (s.kind === 'speed') list.push([t + i * 0.4, q.b]);
      else { t += 0.12; while (Math.abs(aimAt(s, t) - q.at) > s.near * 0.5) t += 0.01; list.push([t, 0]); }
      return list;
    }, []);
  }

  LC.MobaRise = { cat: cat, gift: giftOf, sum: sum, worth: worth, up: up, rainbow: rainbow, shade: shade, dot: dot, full: full, open: open, fought: fought, helped: helped, down: down, step: step, clean: clean, script: script, judge: judge, aimAt: aimAt, play: play, wire: function (a) { api = a; } };
})(window.LC);
