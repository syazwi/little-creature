/* Lima Pendekar: MVP badges (asked by the owner: something to show off to friends). Whoever is the best of their team when a match ends
 * (mvp() in moba-sim.js) gets one more on their medal. The medal has five ranks, and six special badges can be earned beside it.
 * Counted on this device, under a key of its own. What friends see is a card(): a few numbers and names, sent to friends
 * (friends.js) and to a room (moba-net.js), and made safe by clean() on the other side. The pictures: moba-badge-art.js.
 * What they look like on the screen: moba-ui-badges.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var KEY = 'littleCreature.mvp', MOST = 99999;
  var RANKS = [{ at: 1, name: 'Bronze', css: '#f0b07c' }, { at: 5, name: 'Silver', css: '#d5e1ec' }, { at: 15, name: 'Gold', css: '#ffd86a' }, { at: 35, name: 'Ruby', css: '#ff8a98' }, { at: 75, name: 'Diamond', css: '#a5f0ff' }];
  var SPECIAL = {   // how: what to do for it, always as an MVP. test: did this match do it? s: what is kept, this match included
    friends: { name: 'Among friends', how: 'Be the MVP in a match with friends', test: function (q) { return q.friends; } },
    hard: { name: 'Hard won', how: 'Be the MVP with Hard bots', test: function (q) { return q.level === 'hard'; } },
    safe: { name: 'Untouched', how: 'Be the MVP and never be knocked out', test: function (q) { return q.falls === 0; } },
    run: { name: 'Three in a row', how: 'Be the MVP in three matches in a row', test: function (q, s) { return s.run >= 3; } },
    sweep: { name: 'Sapu Gelanggang', how: 'Knock out all five in one go, and be the MVP', test: function (q) { return q.most >= 5; } },
    eight: { name: 'Eight heroes', how: 'Be the MVP with eight different heroes', test: function (q, s) { return heroes().filter(function (k) { return s.by[k] > 0; }).length >= 8; } }
  }, ORDER = Object.keys(SPECIAL), listeners = [];

  function heroes() { return LC.MobaData.order.filter(function (k) { return LC.MobaData.heroes[k].hp; }); }
  function whole(v) { v = Math.floor(Number(v)); return v > 0 ? Math.min(MOST, v) : 0; }   // anything that is not a number is 0
  function known(list) { return Array.isArray(list) ? ORDER.filter(function (id) { return list.indexOf(id) >= 0; }) : []; }
  function hero(k) { return k === 'own' || heroes().indexOf(k) >= 0 ? k : ''; }

  // ------------------------------------------------------------------ what is kept. open: a match is on, so that leaving one breaks a run
  function read() {
    var s = null, by = {};
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* unreadable: start again */ }
    s = s && typeof s === 'object' && s.v === 1 ? s : {};
    if (s.by && typeof s.by === 'object') heroes().concat('own').forEach(function (k) { if (whole(s.by[k])) by[k] = whole(s.by[k]); });
    var got = known(s.got);
    return { v: 1, n: whole(s.n), friends: Math.min(whole(s.n), whole(s.friends)), run: whole(s.run), best: whole(s.best), by: by, got: got, wear: got.indexOf(s.wear) >= 0 ? s.wear : got[0] || '', open: s.open === true };
  }
  function write(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* this session only */ } listeners.forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); }

  function rank(n) { return RANKS.filter(function (r) { return n >= r.at; }).length; }   // 0: none yet, 5: Diamond
  function next(n) { var r = RANKS[rank(n)]; return r ? { name: r.name, need: r.at - n, at: r.at, from: rank(n) ? RANKS[rank(n) - 1].at : 0 } : null; }

  // ------------------------------------------------------------------ a match. A Commander is no hero, so their matches count for nothing here, and break nothing
  function begin() { var s = read(); if (s.open) s.run = 0; s.open = true; write(s); }
  function drop() { var s = read(); if (s.open) { s.open = false; write(s); } }   // it ended without a result, and nobody is to blame
  // q: { mvp, kind, falls, most, level, friends }. What is new: { n, rank, up: a new rank, fresh: [special badges] }, or null for whoever is not the MVP
  function end(q) {
    var s = read(), was = rank(s.n), k = hero(String(q.kind).lastIndexOf('wira_', 0) === 0 ? 'own' : q.kind);
    s.open = false;
    if (!q.mvp) { s.run = 0; write(s); return null; }
    s.n = Math.min(MOST, s.n + 1); s.run++; s.best = Math.max(s.best, s.run);
    if (q.friends) s.friends++;
    if (k) s.by[k] = (s.by[k] || 0) + 1;
    var fresh = ORDER.filter(function (id) { return s.got.indexOf(id) < 0 && SPECIAL[id].test(q, s); });
    s.got = known(s.got.concat(fresh)); if (!s.wear && fresh.length) s.wear = fresh[0];
    write(s);
    return { n: s.n, rank: rank(s.n), up: rank(s.n) > was, fresh: fresh };
  }
  function wear(id) { var s = read(); if (s.got.indexOf(id) < 0) return false; s.wear = id; write(s); return true; }

  // ------------------------------------------------------------------ what others see
  // n: times MVP, f: of those with friends, p and w: matches played and won, r: the longest run, b: special badges, s: the one worn beside the medal, h and k: the best hero and how often, l: the look
  function card() {
    var s = read(), t = LC.MobaStore ? LC.MobaStore.load() : { played: 0, won: 0 }, top = Object.keys(s.by).sort(function (a, b) { return s.by[b] - s.by[a]; })[0] || '';
    return clean({ n: s.n, f: s.friends, p: t.played, w: t.won, r: s.best, b: s.got, s: s.wear, h: top, k: s.by[top], l: LC.Avatar ? LC.Avatar.saved() : 0 });
  }
  function clean(q) {   // made safe, whoever sent it. null: they have an older version
    if (!q || typeof q !== 'object') return null;
    var n = whole(q.n), p = Math.max(n, whole(q.p)), b = known(q.b), h = hero(q.h);
    if (!n) b = [];
    return { n: n, f: Math.min(n, whole(q.f)), p: p, w: Math.min(p, whole(q.w)), r: Math.min(n, whole(q.r)), b: b, s: b.indexOf(q.s) >= 0 ? q.s : '', h: n ? h : '', k: n && h ? Math.min(n, whole(q.k)) : 0, l: LC.Avatar ? LC.Avatar.valid(q.l) : 0 };
  }

  LC.MobaBadges = { ranks: RANKS, special: SPECIAL, order: ORDER, rank: rank, next: next, read: read, begin: begin, drop: drop, end: end, wear: wear, card: card, clean: clean, onChange: function (f) { listeners.push(f); } };
})(window.LC);
