/* Little Creature - hit feel (v3.44)
 * Every blow that lands gets six things at once:
 *   1. screen shake scaled to the blow, strongest for heavy weapons and stone
 *   2. hit stop: both fighters hold still for 0.12s (your swing holds on its strike frame)
 *   3. white flash: the monster turns pure white for 3 frames (50ms)
 *   4. damage number: pops over the monster, rises and fades (UISettings.floatText)
 *   5. a short spray of sparks, with more on a heavy impact
 *   6. squash and stretch: the monster squashes to 138% wide, 62% tall, then springs back
 * Your sword, spear and other close blows get all of it. Arrows, darts and Suria's orbs land far from you,
 * so only the monster stops, and the shake is half as big. Hits from other powers get the sparks and the squash.
 * v3.54: impact() holds the numbers. Heavy means a heavy weapon (LC.CombatArt.style) or a target turned to stone.
 */
(function () {
  'use strict';
  var LC = window.LC, W = LC.WorldScene.prototype;
  var SPARK_COLORS = [0xffffff, 0xfff4b8, 0xffc23d, 0xff7a1c, 0xd8381c];   // white hot, cooling to red

  var H = LC.HitFeel = {
    STOP: 0.12, STOP_FAR: 0.06,
    FLASH: 0.05,            // 3 frames at 60fps
    SQUASH_W: 1.38, SQUASH_H: 0.62,
    impact: function (melee, heavy) {
      if (heavy) return { pixels: 7, ms: 190, sparks: 12 };
      return melee ? { pixels: 3.5, ms: 130, sparks: 7 } : { pixels: 1.75, ms: 95, sparks: 4 };
    },
    reducedMotion: function () {   // asked many times a frame: the question is put to the browser once, and the answer stays up to date by itself
      if (!H.still && window.matchMedia) H.still = window.matchMedia('(prefers-reduced-motion: reduce)');
      return !!(H.still && H.still.matches);
    },

    // A blow from you lands on monster e at (x, y). o: { dx, dy: which way the blow travels, melee: a close blow }
    hit: function (scene, e, x, y, o) {
      o = o || {};
      var melee = !!o.melee, impact = H.impact(melee, o.heavy || e.stoneT > 0);
      H.flash(e);
      H.sparks(scene, x, y, impact.sparks, o.dx, o.dy);
      H.squash(scene, e, e.stoneT > 0 ? 0.5 : 1, o.dx);
      LC.CombatArt.impact(scene, x, y, Math.atan2(o.dy || 0, o.dx || 0), !!o.heavy || e.stoneT > 0);
      scene.hfFocus = { enemy: e, until: scene.time.now + 1800 };
      H.stop(scene, melee ? H.STOP : H.STOP_FAR, e, melee);
      H.shake(scene, impact.pixels, impact.ms);
      e.hfHp = e.hp;   // so the catch-all below does not count this blow twice
    },

    // 1. A shake of px screen pixels that dies away fast. Phaser moves the picture by intensity x width x zoom x zoom.
    shake: function (scene, px, ms) {
      var cam = scene.cameras && scene.cameras.main;
      if (!cam || !cam.shakeEffect || H.reducedMotion()) return;
      var z = cam.zoom || 1, base = px / (cam.width * z * z), fx = cam.shakeEffect;
      if (fx.isRunning && fx.intensity.x > base) return;
      cam.shake(ms, base, true);
      scene.hfShake = { base: base, t: 0, dur: ms / 1000 };
    },

    // 2. Monsters stop (World.hitStop). A close blow also holds you on your strike frame.
    stop: function (scene, secs, e, both) {
      var hs = scene.hfStop || (scene.hfStop = { held: [], player: false, want: 0 });
      scene.hitStop = Math.max(scene.hitStop || 0, secs);
      var a = e && e.spr && e.spr.anims;
      if (a && a.isPlaying && !a.isPaused && !(e.stoneT > 0)) { a.pause(); hs.held.push(e); }
      if (both) hs.want = Math.max(hs.want, secs);
    },
    holdPlayer: function (scene) {
      var hs = scene.hfStop, p = scene.player;
      if (!hs || !hs.want || !p || !p.anims) return;
      var secs = hs.want, a = p.anims, cur = a.currentAnim;
      hs.want = 0;
      if (!(scene.hitStop > 0)) return;
      if (!hs.player) {
        if (cur && cur.key.includes('_fight_')) a.pause(cur.frames[2]);   // hold the extended strike
        else if (a.isPlaying) a.pause();
        hs.player = true;
      }
      if (scene.acting) scene.acting.until += secs * 1000;
    },
    release: function (scene) {
      var hs = scene.hfStop;
      if (!hs) return;
      hs.held.forEach(function (e) {
        var a = e.spr && e.spr.active && e.spr.anims;
        if (a && a.isPaused && !(e.stoneT > 0)) a.resume();
      });
      hs.held = [];
      if (hs.player) {
        var p = scene.player;
        if (p && p.active && p.anims.isPaused) p.anims.resume();
        hs.player = false;
      }
    },

    // 3. Pure white for 3 frames (WorldCombat.updateEnemies puts the old colour back when hurtT runs out)
    flash: function (e) {
      e.hurtT = H.FLASH;
      e.spr.setTintFill(0xffffff);
    },

    // 5. Hot pixel sparks that burst from (x, y), mostly the way the blow travels, then fall
    sparks: function (scene, x, y, n, dx, dy) {
      n = H.sparkCount(n);
      var list = H.list(scene, 'hfSparks'), aim = dx || dy ? Math.atan2(dy, dx) : null;
      for (var i = 0; i < n; i++) {
        var a = aim === null ? Math.random() * Math.PI * 2 : aim + (Math.random() - 0.5) * 2.4;
        var sp = 60 + Math.random() * 120, big = Math.random() < 0.4;
        var r = scene.add.rectangle(x, y, 1, 1, SPARK_COLORS[0]).setDepth(9601).setScale(big ? 2 : 1);
        list.push({ r: r, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70, t: 0, life: 0.3 + Math.random() * 0.25, big: big });
      }
    },

    // a dozen tiny squares cost next to nothing: all of them, except on Low effects (half)
    sparkCount: function (n) {
      var D = LC.Display;
      return D && D.preset && D.preset().density < 0.5 ? Math.ceil(n / 2) : n;
    },

    // 6. Squash flat and wide, then a springy bounce back. A killing blow just squashes: the death puff takes over.
    squash: function (scene, e, amt, dx) {
      var s = e.spr;
      if (!s || !s.active || H.scaleTween(scene, s)) return;
      var list = H.list(scene, 'hfSquash'), q = null;
      for (var i = 0; i < list.length; i++) if (list[i].e === e) q = list[i];
      if (!q) list.push(q = { e: e, bx: s.scaleX, by: s.scaleY, rotation: s.rotation });
      q.t = 0; q.amt = amt;
      q.tilt = e.stoneT > 0 || H.reducedMotion() ? 0 : (dx || 0) * 0.24;
      s.setRotation(q.rotation + q.tilt);
      s.setScale(q.bx * (1 + (H.SQUASH_W - 1) * amt), q.by * (1 - (1 - H.SQUASH_H) * amt));
    },
    scaleTween: function (scene, s) {
      return scene.tweens.getTweensOf(s).some(function (tw) {
        return (tw.data || []).some(function (d) { return d.key === 'scaleX' || d.key === 'scaleY' || d.key === 'scale'; });
      });
    },

    list: function (scene, key) {
      if (!scene[key]) {
        scene[key] = [];
        if (!scene.hfClean) {
          scene.hfClean = true;
          scene.events.once('shutdown', function () {
            scene.hfSparks = scene.hfSquash = scene.hfStop = scene.hfShake = scene.hfFocus = null;
            scene.hfClean = false;
          });
        }
      }
      return scene[key];
    },

    // every frame (from updateEnemies): sparks fly, squashes spring back, the shake fades
    update: function (scene, dt) {
      var i, sk = scene.hfSparks, sq = scene.hfSquash, sh = scene.hfShake;
      if (sk) for (i = sk.length - 1; i >= 0; i--) {
        var k = sk[i];
        k.t += dt;
        if (k.t >= k.life || !k.r.active) { k.r.destroy(); sk.splice(i, 1); continue; }
        k.vy += 520 * dt; k.vx *= 1 - 2.5 * dt;
        k.r.x += k.vx * dt; k.r.y += k.vy * dt;
        var f = k.t / k.life;
        k.r.setFillStyle(SPARK_COLORS[Math.min(4, Math.floor(f * 5))]);
        if (k.big && f > 0.5) { k.big = false; k.r.setScale(1); }
      }
      if (sq) for (i = sq.length - 1; i >= 0; i--) {
        var q = sq[i], s = q.e.spr;
        if (q.e.dead || !s.active) { if (s.active) s.setRotation(q.rotation); sq.splice(i, 1); continue; }
        if (H.scaleTween(scene, s)) { s.setScale(q.bx, q.by).setRotation(q.rotation); sq.splice(i, 1); continue; }
        if (scene.hitStop > 0 && q.t === 0) continue;   // hold the squash while everything is stopped
        q.t += dt;
        if (q.t >= 0.42) { s.setScale(q.bx, q.by).setRotation(q.rotation); sq.splice(i, 1); continue; }
        var w = Math.exp(-q.t * 9) * Math.cos(q.t * 30) * q.amt;
        s.setScale(q.bx * (1 + (H.SQUASH_W - 1) * w), q.by * (1 - (1 - H.SQUASH_H) * w));
        s.setRotation(q.rotation + q.tilt * Math.exp(-q.t * 10) * Math.cos(q.t * 20));
      }
      if (sh) {
        var fx = scene.cameras.main.shakeEffect;
        sh.t += dt;
        if (!fx.isRunning || sh.t >= sh.dur) scene.hfShake = null;
        else fx.intensity.set(sh.base * Math.pow(1 - sh.t / sh.dur, 3));
      }
      if (scene.player) H.focusCamera(scene, dt);
    },
    focusCamera: function (scene, dt) {
      var cam = scene.cameras.main, focus = scene.hfFocus, p = scene.player;
      if (cam._follow !== p) {
        if (focus) { cam.setFollowOffset(0, 0); scene.hfFocus = null; }
        return;
      }
      var target = focus && focus.enemy, dx = 0, dy = 0;
      var active = focus && scene.time.now < focus.until && target.spr.active && !target.dead && !target.away &&
        !scene.cutscene && !scene.sleeping && !scene.leaving && !H.reducedMotion();
      if (active) {
        dx = Phaser.Math.Clamp((p.x - target.spr.x) * 0.28, -22, 22);
        dy = Phaser.Math.Clamp((p.y - target.spr.y) * 0.28, -16, 16);
      }
      var blend = 1 - Math.exp(-dt * (active ? 5 : 3));
      cam.setFollowOffset(Phaser.Math.Linear(cam.followOffset.x, dx, blend), Phaser.Math.Linear(cam.followOffset.y, dy, blend));
    }
  };

  // The monsters' turn: hits from anything else (powers, friends) still spark and squash
  var updateEnemies = W.updateEnemies;
  W.updateEnemies = function (time, dt, blocked) {
    var stopped = this.hitStop > 0, self = this;
    if (stopped && (!this.enemies || !this.enemies.length)) { this.hitStop = 0; stopped = false; }
    if (stopped) this.enemies.forEach(function (e) {   // the white flash keeps time while monsters are stopped
      if (e.dead || !(e.hurtT > 0)) return;
      e.hurtT -= dt;
      if (e.hurtT <= 0) { if (e.stoneT > 0) e.spr.setTint(0x9a96a0); else e.spr.clearTint(); }
    });
    var r = updateEnemies.apply(this, arguments);
    if (this.hfStop && !(this.hitStop > 0)) H.release(this);
    if (this.enemies) this.enemies.forEach(function (e) {
      if (e.dead || e.away) { e.hfHp = null; return; }
      if (e.hfHp != null && e.hp < e.hfHp) {
        var y = self.enemyHitY(e);
        H.sparks(self, e.spr.x, y, 8);
        H.squash(self, e, e.stoneT > 0 ? 0.5 : 0.8);
      }
      e.hfHp = e.hp;
    });
    H.update(this, dt);
    return r;
  };

  // You hold still too while a close blow lands
  var updatePlayer = W.updatePlayer;
  W.updatePlayer = function (dt, blocked) {
    if (this.hfStop && this.hfStop.player && this.hitStop > 0) return;
    return updatePlayer.apply(this, arguments);
  };
  var attack = W.attack;
  W.attack = function () {
    var r = attack.apply(this, arguments);
    H.holdPlayer(this);   // after WorldMoves has started the swing
    return r;
  };

  // What's new (this file loads after the arena's own note, so it comes first)
  var old = LC.NEWS, id = 'v3.44-hit-feel', seen;
  try { seen = localStorage.getItem('littleCreature.newsSeen'); } catch (e) { /* storage blocked */ }
  LC.NEWS = { id: id, lines: [
    { text: 'Every blow now lands with weight: the screen shakes, both fighters freeze for a split second, the monster flashes white and squashes flat, and hot sparks fly. Gelanggang Rimba duels too.' }
  ].concat(!old || seen === id || seen === old.id ? [] : old.lines) };
})();
