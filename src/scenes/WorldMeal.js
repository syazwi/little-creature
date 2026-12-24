/* World (v3.51): a meal with Pelita, told in about a second.
 *   craving  it watches the dish, leans in for the bite, then floats up with its eyes shut while gold motes lift off
 *   dislike  one sniff, a nibble, a pinched face, and it drifts backwards (raw durian!)
 *   meal     just the bite
 * Everyone in the same place sees and hears the meal once (showMeal runs for the feeder and, through remoteFx, for
 * friends). It is only a picture: the food, the bond and the thank-you gift are settled in World.feedGhost.
 * Mixed into LC.WorldScene; loaded after the chapters, so its updateGhost is outside theirs. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var W = LC.WorldScene.prototype, T = LC.TILE;
  // milliseconds: teeth meet dish, swallowed, back in place, and how long the face stays
  var BEATS = {
    craving: { bite: 380, gone: 540, end: 1250, face: 1900 },
    dislike: { bite: 430, gone: 570, end: 1250, face: 1700 },
    meal: { bite: 300, gone: 440, end: 720, face: 720 }
  };
  var REWARD = 650;   // the thank-you beat in feedGhost: the chime and the motes leave on it
  var MOUTH_X = 10, MOUTH_Y = 4;
  // how each food sounds in Pelita's mouth: by kind, and these few that differ
  var KIND = { drink: 'slurp', fruit: 'juicy', crop: 'crisp', forage: 'crisp' }, SOUND = {
    slurp: ['sup_cendawan', 'asam_pedas', 'tiyula_itum', 'bubur_ubi', 'pengat_durian', 'jamu_bangun', 'madu_tualang'],
    crisp: ['pisang_goreng', 'cempedak_goreng', 'ayam_goreng', 'sotong_goreng', 'kerabu_rumpai', 'kuih_bijan', 'panyalam', 'ais_kacang', 'jagung_rebus'],
    juicy: ['tembikai', 'nanas', 'rojak', 'agar_agar'],
    soft: ['pisang', 'durian', 'cempedak', 'padi', 'cendawan']
  };
  LC.munchSound = function (id) {
    var own = Object.keys(SOUND).filter(function (k) { return SOUND[k].indexOf(id) >= 0; })[0];
    return 'munch_' + (own || KIND[(LC.ITEMS[id] || {}).kind] || 'soft');
  };

  function ease(t, a, b) { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); }

  // where Pelita's picture is, t ms into the meal. toward: 1 is right up to the dish. Angles lean the same way.
  function poseAt(taste, t) {
    var B = BEATS[taste], lean = ease(t, B.bite - 190, B.bite - 20), p = { toward: 0, y: 0, lean: 0, squash: 0, face: 'look' };
    p.squash = t >= B.bite && t < B.gone ? Math.sin(Math.PI * (t - B.bite) / (B.gone - B.bite)) : 0;
    if (t >= B.bite - 90) p.face = 'bite';
    if (taste === 'craving') {
      var up = ease(t, B.gone, 860), down = ease(t, 960, B.end);
      p.toward = 4 * lean * (1 - up); p.lean = 13 * lean * (1 - up);
      p.y = 3 * lean * (1 - up) - 9 * up * (1 - down);
      if (t >= B.gone) p.face = 'bliss';
    } else if (taste === 'dislike') {
      var back = ease(t, B.gone, 760), home = ease(t, 980, B.end), sniff = t < 240 ? Math.sin(t / 240 * Math.PI * 4) : 0;
      p.toward = (2 * ease(t, 0, 120) + 2 * lean) * (1 - back) - 9 * back * (1 - home);
      p.lean = 8 * lean * (1 - back) - 15 * back * (1 - home);
      p.y = lean * (1 - back) + (sniff > 0 ? -1 : 0);
      if (t >= B.gone && t < 980) p.toward += Math.sin(t / 17) > 0 ? 1 : 0;   // a shudder
      if (t >= B.gone) p.face = 'yuck';
    } else {
      var rest = ease(t, B.gone, B.end);
      p.toward = 3 * lean * (1 - rest); p.lean = 9 * lean * (1 - rest); p.y = 2 * lean * (1 - rest);
      if (t >= B.gone) p.face = null;
    }
    return p;
  }

  // from: whose hand the dish leaves ({ x, y } at their feet), or null when it is served from the pantry
  W.showMeal = function (item, taste, from) {
    this.endMeal();
    var it = LC.ITEMS[item], B = BEATS[taste], g = this.ghost, self = this;
    if (!it || !B || !this.ghostHere || !g || !g.visible) return false;
    var near = from || this.player;
    var meal = this.mealPose = { taste: taste, start: this.time.now, side: near.x < g.x ? -1 : 1, mine: from === this.player, hand: from ? { x: from.x, y: from.y - 11 } : null };
    var held = this.heldSpr;   // the dish over your head is the one that goes
    if (meal.mine && held && held.scene && held.visible && held.texture.key === it.icon) meal.hand = { x: held.x, y: held.y - 8 };
    var loved = taste === 'meal' && LC.LOVES.indexOf(item) >= 0;
    this.setEmote(taste === 'dislike' ? 'sad' : taste === 'craving' || loved ? 'happy' : 'normal', taste === 'meal' && !loved ? B.end : 1900);
    meal.food = this.add.image(g.x, g.y, it.icon).setDepth(9003).setVisible(false);
    function at(ms, fn) { self.time.delayedCall(ms, function () { if (self.mealPose === meal && g.visible) fn(g.x + meal.side * 6, g.y + MOUTH_Y); }); }
    if (taste === 'dislike') LC.Audio.sfx('sniff');
    at(B.bite, function (x, y) { LC.Audio.sfx(taste === 'dislike' ? 'nibble' : LC.munchSound(item)); self.crumbs(x, y, it.icon); });
    at(B.gone, function (x, y) {
      if (taste !== 'dislike') { self.fx.heart.explode(taste === 'craving' ? 2 : 1, g.x, g.y - (taste === 'craving' ? 24 : 14)); return; }   // (clear of its eyes, even as it rises)
      LC.Audio.sfx('mealPuff');
      self.puffAway(x, y, meal.side);
    });
    if (taste === 'craving') {
      this.time.delayedCall(REWARD, function () { LC.Audio.sfx('craving'); });
      this.goldMotes(meal);
    }
    return true;
  };
  W.endMeal = function () {
    var m = this.mealPose;
    if (!m) return;
    this.mealPose = null; this.mealFace = null;
    if (m.food && m.food.scene) m.food.destroy();
    if (this.ghost && this.ghost.scene) { this.ghost.setAngle(0).setScale(1); this.ghostShadow.setScale(1); }
  };

  var updateGhost = W.updateGhost;
  W.updateGhost = function (time) {
    updateGhost.apply(this, arguments);
    var m = this.mealPose, g = this.ghost;
    if (!m) return;
    var t = this.time.now - m.start, B = BEATS[m.taste];
    if (!g.visible || t >= B.face) { this.endMeal(); return; }
    var p = poseAt(m.taste, t), moving = t < B.end;
    this.mealFace = p.face;
    this.bubble.setVisible(false);
    if (m.mine && !this.moving && !this.acting) this.player.setFlipX(g.x < this.player.x);   // you look round at it
    g.setAlpha(1).setFlipX(m.side < 0);
    if (p.face) g.setTexture(LC.ghostTex(this.S.ghost.stage, p.face));
    // the lowest graphics setting holds the face and skips the acrobatics
    if (!moving || LC.Display.preset().density < 0.5) { g.setAngle(0).setScale(1); this.ghostShadow.setScale(1); }
    else {
      var dx = Math.round(m.side * p.toward), dy = Math.round(p.y);
      g.setPosition(g.x + dx, g.y + dy).setAngle(m.side * p.lean).setScale(1 + 0.12 * p.squash, 1 - 0.12 * p.squash);
      this.ghostGlow.setPosition(this.ghostGlow.x + dx, this.ghostGlow.y + dy);
      this.ghostShadow.x += dx; this.ghostShadow.setScale(1 - 0.05 * p.y);   // tight as it dips, wide as it floats up
    }
    this.carryDish(m, t, B);
  };
  // the dish leaves your hand, waits at Pelita's mouth, and goes in two bites
  W.carryDish = function (m, t, B) {
    var f = m.food, g = this.ghost;
    if (!f || !f.scene) return;
    if (t >= B.gone) { f.setVisible(false); return; }
    var k = ease(t, 0, B.bite - 170), mx = g.x + m.side * MOUTH_X, my = g.y + MOUTH_Y, x = mx, y = my, size = 0.75;
    if (m.hand) { x = m.hand.x + (mx - m.hand.x) * k; y = m.hand.y + (my - m.hand.y) * k - 5 * Math.sin(Math.PI * k); }
    else { size *= Math.max(0.1, k); y = my - 6 * (1 - k); }
    f.setPosition(Math.round(x), Math.round(y)).setScale(size).setVisible(true);
    if (t >= B.bite && !m.bitten) {   // the half nearest Pelita is gone
      m.bitten = true;
      f.setCrop(m.side > 0 ? f.width / 2 : 0, 0, f.width / 2, f.height);
    }
  };
  W.crumbs = function (x, y, icon) {
    for (var i = 0, n = LC.Display.effectCount(4); i < n; i++) {
      var c = this.add.image(x, y, icon).setDepth(9003).setScale(1).setCrop(5 + i, 6 + (i % 3), 2, 2);
      this.tweens.add({ targets: c, x: x + (i - (n - 1) / 2) * 4, y: { from: y, to: y + 11 }, alpha: { from: 1, to: 0 }, duration: 380, ease: 'Quad.easeIn', onComplete: function (tw, all) { all[0].destroy(); } });
    }
  };
  // "that smell!": it blows the stink back over the dish
  W.puffAway = function (x, y, side) {
    for (var i = 0, n = LC.Display.effectCount(4); i < n; i++) {
      var s = this.add.image(x + side * 2, y - 1, 'smoke').setDepth(9003).setTint(0xc3d67c).setScale(0.4).setAlpha(0.9);
      this.tweens.add({ targets: s, x: x + side * (11 + i * 4), y: y - 3 + (i % 3 - 1) * 4, scale: 0.9 + i * 0.1, alpha: 0, delay: i * 45, duration: 520, ease: 'Quad.easeOut', onComplete: function (tw, all) { all[0].destroy(); } });
    }
  };
  // a few gold motes gather round the flame, then rise on the reward beat
  W.goldMotes = function (meal) {
    var n = LC.Display.preset().density < 0.5 ? 0 : LC.Display.effectCount(7), g = this.ghost, self = this;
    for (var i = 0; i < n; i++) (function (i) {
      var a = i / n * Math.PI * 2 + 0.4, m = self.add.image(g.x, g.y, 'sparkle').setDepth(9001.5).setTint(0xffd257).setAlpha(0), st = { r: 24, up: 0 };
      function place() {
        if (!g.scene || !m.scene) return;
        m.setPosition(Math.round(g.x + Math.cos(a + st.r / 14) * st.r), Math.round(g.y - 1 + Math.sin(a + st.r / 14) * st.r * 0.8 - st.up));
      }
      self.tweens.add({ targets: m, alpha: 1, delay: 180 + i * 25, duration: 160 });
      self.tweens.add({ targets: st, r: 13, duration: REWARD - 60, ease: 'Sine.easeOut', onUpdate: place });
      self.tweens.add({ targets: st, up: 22 + (i % 3) * 5, delay: REWARD, duration: 850, ease: 'Sine.easeIn', onUpdate: place });
      self.tweens.add({ targets: m, alpha: 0, delay: REWARD + 450, duration: 420, onComplete: function () { m.destroy(); } });
    })(i);
  };

  // ---------------------------------------------------------------- what Pelita is craving, and where to find it
  // true when you can serve the craving right now (from your bag, or from the pantry through Kak Aini)
  LC.cravingReady = function () {
    var S = LC.State.s, g = S.ghost;
    return g.stage >= 1 && !g.cravingDone && !!(LC.State.count(g.craving) || LC.Home.canServeCraving(g.craving));
  };
  LC.cravingSource = function (id) {
    if (LC.RECIPES.some(function (r) { return r.out === id; })) return 'Cook it at Nenek’s dapur';
    var tree = Object.keys(LC.TREES).filter(function (k) { return LC.TREES[k].fruit === id; })[0];
    if (tree) return 'Pick it from a ' + LC.TREES[tree].name.toLowerCase();
    if (LC.SHOP.indexOf(id) >= 0) return 'Buy it at the warung';
    return 'Look for it around the kampung';
  };

  var create = W.create;
  W.create = function () { this.mealPose = null; this.mealFace = null; return create.apply(this, arguments); };
})(window.LC);
