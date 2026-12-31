/* Lima Pendekar: the crowd in the stands calls a hero by name. Every two and a half minutes (the owner's wish) each side's people call the one of
 * their five who is hurt most. Whoever comes to the stand in time is thrown one Ketupat. Nobody hurt: they only cheer. Rules only: plain data,
 * no Phaser, no chance. Numbers: D.crowd in moba-data.js. The words: moba-ui-crowd.js. The food itself: Ketupat in moba-command.js.
 * m.calls: how often they have called. m.crowd: [River's, Rimba's], each { who: hero, on: which of M.stands, t, until } or null */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, M = LC.MobaMap, C = LC.MobaCommand, Q = D.crowd, S = null;   // S: what moba-sim.js lends (see wire)
  var SEATS = [0, 1].map(function (team) { return M.stands.map(function (r, i) { return i; }).filter(function (i) { return M.stands[i][0] < M.w / 2 === !team; }); });   // each side has the stands on its own half

  function gap(p, on) { var r = M.stands[on]; return Math.hypot(Math.max(r[0] - p.x, 0, p.x - r[0] - r[2]), Math.max(r[1] - p.y, 0, p.y - r[1] - r[3])); }   // from somebody to the edge of a stand
  function near(p, team) { return SEATS[team].reduce(function (a, b) { return gap(p, b) < gap(p, a) ? b : a; }); }
  function before(h, on) {   // the open ground by that stand which is nearest to him
    var r = M.stands[on], far = Q.reach * 0.5;
    return M.destination(Math.max(r[0] - far, Math.min(r[0] + r[2] + far, h.x)), Math.max(r[1] - far, Math.min(r[1] + r[3] + far, h.y)));
  }
  function free(m, h) {   // up, and not on the way home or there already
    var f = M.mirror(M.spots.fountain, h.team);
    return h.hp > 0 && !(h.recall > 0) && !(h.bridge && h.bridge.yes) && !S.effect(h, 'aloft') && Math.hypot(h.x - f.x, h.y - f.y) > Q.home;
  }
  function call(m, team) {
    var up = m.heroes.filter(function (h) { return h.team === team && free(m, h); });
    var sore = up.filter(function (h) { return h.hp < h.max * Q.hurt; }).sort(function (a, b) { return a.hp / a.max - b.hp / b.max || a.id - b.id; });
    var h = sore[0] || up.sort(function (a, b) { return gap(a, near(a, team)) - gap(b, near(b, team)) || a.id - b.id; })[0], on;
    if (!h) return;
    on = near(h, team);
    if (sore.length) m.crowd[team] = { who: h.id, on: on, t: m.t, until: m.t + Q.wait };
    S.emit(m, 'shout', { who: h.id, team: team, on: on, n: m.calls, help: sore.length > 0 });
  }
  function treat(m, h, on) {   // one Ketupat, to where he will be when it comes down
    var r = M.stands[on], sx = Math.round(r[0] + r[2] / 2), sy = Math.round(r[1] + r[3] / 2), air = Q.air, p = M.destination(h.x + (h.vx || 0) * air, h.y + (h.vy || 0) * air);
    m.foodN = m.foodN % 60000 + 1;
    var e = { who: h.id, team: h.team, on: on, n: m.calls, sx: sx, sy: sy, x: Math.round(p.x), y: Math.round(p.y), items: [[m.foodN, Math.round(p.x), Math.round(p.y), air]] };
    C.dish(m, e, m.t); S.emit(m, 'treat', e);
  }
  function step(m) {
    var n = Math.floor(m.t / Q.every), i, team, c, h;
    if (n > m.calls) { m.calls = n; if (m.t - n * Q.every < 1) for (i = 0; i < 2; i++) call(m, m.n & 1 ? 1 - i : i); }
    for (i = 0; i < 2; i++) {
      team = m.n & 1 ? 1 - i : i; c = m.crowd[team];
      if (!c) continue;
      h = m.heroes[c.who - 1];
      if (h.hp <= 0) m.crowd[team] = null;
      else if (m.t >= c.t + Q.speak && gap(h, c.on) <= Q.reach && C.eats(h, h)) { m.crowd[team] = null; treat(m, h, c.on); }   // they finish their words first
      else if (m.t > c.until) { m.crowd[team] = null; if (C.eats(h, h)) S.emit(m, 'shrug', { who: h.id, team: team, on: c.on, n: m.calls }); }
    }
  }
  LC.MobaCrowd = { wire: function (lent) { S = lent; }, step: step, gap: gap, near: near, before: before, SEATS: SEATS };
})(window.LC);
