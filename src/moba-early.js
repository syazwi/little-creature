/* Painted before it is needed (v3.127). The bosses, the blast of a powder barrel, the rainbow of Balik and the auras used to be
 * painted the moment they first appeared, in the middle of a fight: on a small phone the match stood still for a second or two.
 * Now they are painted piece by piece
 *   - while you choose a hero (idle: one piece now and then, never while you touch the screen),
 *   - behind the loading page of a match (rest: what is left, but it does not keep you waiting for long),
 *   - and the aura a hero may win next, one picture of its loop at a time, during the match (auras).
 * Whatever is still missing when it is needed is painted then, as before. */
window.LC = window.LC || {};
LC.MobaEarly = (function (LC) {
  'use strict';
  var LONGEST = 2500;   // milliseconds the loading page spends on it at the most
  var run = null, over = false, did = 0, turn = 0, next = 0;

  function* pieces(scene) {
    var A = LC.MobaArt, B = LC.MobaBossArt;
    A.titian(scene); yield;
    A.rainbow(scene); yield;
    yield* LC.MobaCast.powderSteps(scene);
    for (var i = 0; i < B.painted.length; i++) yield* B.steps(scene, B.painted[i]);
  }
  function count() { return 2 + 16 + LC.MobaBossArt.painted.reduce(function (n, k) { return n + LC.MobaBossArt.size(k); }, 0); }
  function piece(scene) {   // false when there is nothing left
    if (over) return false;
    if (!run) run = pieces(scene);
    did++; over = run.next().done;
    if (over) run = null;
    return !over;
  }
  return {
    done: function () { return over; },
    idle: function (scene, touching) { if (!over && !touching && ++turn % 4 === 0) piece(scene); },
    rest: function* (scene) {
      var from = performance.now(), all = count();
      while (performance.now() - from < LONGEST && piece(scene)) yield Math.min(1, Math.max(did / all, (performance.now() - from) / LONGEST));
    },
    auras: function (scene) {   // every third frame: a picture of a sheet that is being painted, or a look at the next hero
      if (++turn % 3 || LC.MobaArt.auraMore(scene)) return;
      var h = scene.m.heroes[next++ % scene.m.heroes.length];
      if (h && h.look && h.look !== 'crown' && h.rises < LC.MobaData.rise.most) LC.MobaRise.soon(scene, h);
    }
  };
})(window.LC);
