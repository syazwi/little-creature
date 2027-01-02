/* World, fights that play like the 5v5 (v3.123). The owner: "it should be tap to attack and attack who is nearby".
 *  - a fight is on while something hunts you (the same signal as the battle music), and for 3 seconds after
 *  - one press of Attack is one attack on the NEAREST enemy, wherever you face. A bit too far, and you step closer first
 *  - a far weapon shoots from where you stand and skips enemies behind a wall; a close weapon walks up and strikes
 *  - tap an enemy (or right-click it) and your attacks stay on it until it falls or gets away
 *  - on a computer the mouse walks too: right-click the ground, and you find your way round trees and fences
 * Only the controls are new. Damage, reach, speed and every enemy are as before (WorldCombat.js).
 * The buttons are in UIFight.js. Loaded after every file that changes getAction, attack, tapUse or updatePlayer. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var T = 16, W = LC.WorldScene.prototype, U = LC.UIScene.prototype;
  var K = LC.FIGHT = {
    stay: 3,        // seconds the fight controls stay after the last enemy lets go
    near: 110,      // a close weapon walks up to an enemy this near
    step: 56,       // a far weapon steps this much closer when an enemy is just out of range
    lose: 230,      // an enemy you chose has got away
    chase: 3.2,     // seconds one tap follows an enemy you tapped
    walk: 2         // seconds one press walks towards the nearest
  };
  var UP = { isDown: false }, MOVE = ['A', 'D', 'W', 'S'];

  // how a computer player walks in a fight: 'mouse' (as in the 5v5) or 'wasd'. Starts as the 5v5's own setting
  var walk = null;   // (read once: it is asked several times a frame)
  LC.fightWalk = function () {
    if (walk) return walk;
    try { walk = localStorage.getItem('littleCreature.fightWalk'); } catch (e) { /* storage blocked */ }
    if (walk !== 'mouse' && walk !== 'wasd') walk = LC.MobaStore && LC.MobaStore.load().wasd ? 'wasd' : 'mouse';
    return walk;
  };
  LC.setFightWalk = function (v) { walk = v; try { localStorage.setItem('littleCreature.fightWalk', v); } catch (e) { /* storage blocked: this session only */ } };

  function alive(e) { return !!(e && !e.dead && !e.away && e.spr && e.spr.active && e.spr.visible); }
  function weapon(id) { var it = id && LC.ITEMS[id]; return !!it && it.kind === 'weapon'; }

  // ------------------------------------------------------------------ one fight for each visit to a place
  var createEnemies = W.createEnemies;
  W.createEnemies = function () {
    createEnemies.apply(this, arguments);
    this.fight = { on: false, t: 0, go: null, lock: null, order: null, held: null, vec: null, path: null, mark: null, markT: 0, aim: null, act: null, last: -1, presses: 0, grace: false };
    this.fightG = this.add.graphics().setDepth(1.9);
  };

  Object.assign(W, {
    // ships, rides over water, hiding and scenes keep their own controls
    fightPlace: function () {
      var A = this.A, c = this.c20, b = this.c20b;
      return !!(this.player && this.fight && this.ui && this.ui.ready && A && !A.sailing && !A.voyage20 && !(this.storm && this.storm.sea) &&
        !(c && (c.sea || c.hidden)) && !(b && b.ride) && this.S.riding !== 'buaya' && !this.fishing &&
        !this.sleeping && !this.leaving && !this.cutscene && !this.reuniting);
    },
    // the hotbar slot you fight with: the weapon in your hand, or the last one you used, or the first, or the cangkul
    fightSlot: function () {
      var S = this.S, i, sl = S.inv[S.sel];
      if (sl && weapon(sl.id)) return S.sel;
      i = this.fight.last;
      if (i >= 0 && S.inv[i] && weapon(S.inv[i].id)) return i;
      for (i = 0; i < 9; i++) if (S.inv[i] && weapon(S.inv[i].id)) return i;
      for (i = 0; i < 9; i++) if (this.weaponOf(S.inv[i])) return i;
      return -1;
    },
    fightWeapon: function () { var i = this.fightSlot(); return i < 0 ? null : this.weaponOf(this.S.inv[i]); },
    fightDist: function (wp, e) { var p = this.player; return Math.hypot(e.spr.x - p.x, this.enemyHitY(e) - (p.y - (wp.ranged ? 10 : 8))); },
    fightReach: function (wp, e) { return (wp.ranged ? wp.range : wp.reach) + e.def.w + 3; },
    // can you hit it from here?
    fightCan: function (wp, e) { return this.fightDist(wp, e) <= this.fightReach(wp, e) && (!wp.ranged || this.fightClear(e)); },
    // the same walls that stop a shot in advanceWeaponShot (shots cross water)
    fightClear: function (e) {
      var p = this.player, a = Math.atan2(this.enemyHitY(e) - (p.y - 10), e.spr.x - p.x), dx = Math.cos(a), dy = Math.sin(a);
      var x = p.x + dx * 8, y = p.y - 10 + dy * 4, hy = this.enemyHitY(e), r = e.def.w + 6;
      for (var n = 0; n < 90; n++) {
        if (Math.hypot(e.spr.x - x, hy - y) < r) return true;
        x += dx * 4; y += dy * 4;
        var tx = Math.floor(x / T), ty = Math.floor((y + 9) / T);
        if (tx < 0 || ty < 0 || tx >= this.W || ty >= this.H) return false;
        if (this.solid[ty][tx] && (this.objAt[ty][tx] || !LC.WATER_TILES[this.grid[ty][tx]])) return false;
      }
      return false;
    },
    // the nearest enemy an attack can get to (null: nobody)
    fightNearest: function (wp) {
      wp = wp || this.fightWeapon();
      if (!wp) return null;
      var self = this, list = (this.enemies || []).filter(alive).map(function (e) { return { e: e, d: self.fightDist(wp, e), r: self.fightReach(wp, e) }; })
        .sort(function (a, b) { return (a.d - a.e.def.w) - (b.d - b.e.def.w); });
      for (var i = 0; i < list.length; i++) {
        var q = list[i], e = q.e;
        if (q.d > (wp.ranged ? q.r + K.step : Math.max(K.near, q.r))) continue;
        if (wp.ranged ? this.fightClear(e) : q.d <= q.r || this.fightOpen(this.player.x, this.player.y, e.spr.x, e.spr.y, q.r)) return e;
      }
      return null;
    },
    fightAt: function (x, y, pad) {   // the enemy under a finger or the mouse
      var best = null, bd = Infinity;
      (this.enemies || []).forEach(function (e) {
        if (!alive(e)) return;
        var h = e.spr.displayHeight, dx = Math.abs(x - e.spr.x), dy = Math.abs(y - (e.spr.y - h / 2)), d = Math.hypot(dx, dy);
        if (dx <= Math.max(e.def.w + 4, e.spr.displayWidth / 2) + pad && dy <= h / 2 + pad && d < bd) { bd = d; best = e; }
      });
      return best;
    },

    // ---------------------------------------------------------------- the orders
    // one press of Attack (e: an enemy you chose yourself). A press during the last swing waits for it to end
    fightPress: function (e) {
      var F = this.fight, S = this.S, j = this.fightSlot();
      if (j < 0) { this.toast('Put a weapon in your hotbar to fight.', 'i_parang'); LC.Audio.sfx('error'); return false; }
      S.sel = F.last = j;
      var wp = this.weaponOf(S.inv[j]), t = e || null;
      F.presses++;
      F.order = null;
      if (!t && alive(F.lock)) {
        if (this.fightDist(wp, F.lock) <= (wp.ranged ? this.fightReach(wp, F.lock) + K.step : Math.max(K.near, this.fightReach(wp, F.lock)))) t = F.lock;
        else F.lock = null;
      }
      t = t || this.fightNearest(wp);
      F.go = { e: t, t: e ? K.chase : t ? K.walk : 0.5 };
      if (t) F.t = Math.max(F.t, K.stay);
      return true;
    },
    fightChase: function (e) {   // right-click: walk up and keep attacking
      var F = this.fight, j = this.fightSlot();
      if (j < 0) return this.fightPress();
      this.S.sel = F.last = j;
      F.lock = e; F.go = null; F.path = null; F.order = { e: e }; F.t = Math.max(F.t, K.stay); F.presses++;
      return true;
    },
    fightWalkTo: function (x, y) {
      var F = this.fight;
      F.go = null; F.lock = null; F.path = null; F.stuck = 0;
      F.order = { x: x, y: y };
    },
    fightStop: function () { var F = this.fight; F.go = F.order = F.lock = F.path = F.vec = F.held = null; },

    // ---------------------------------------------------------------- walking to it
    // a straight walk with nothing in the way (near: it may stop this far from the end)
    fightOpen: function (x0, y0, x1, y1, near) {
      var d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(Math.max(0, d - (near || 0)) / 4);
      for (var i = 1; i <= n; i++) { var k = Math.min(1, i * 4 / (d || 1)); if (this.blockedAt(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k)) return false; }
      return true;
    },
    // round trees, fences and water: a search over the map's tiles. No way there? As near as it gets
    fightPath: function (gx, gy) {
      var self = this, w = this.W, h = this.H, p = this.player;
      function clampX(v) { return Math.max(0, Math.min(w - 1, v)); }
      function clampY(v) { return Math.max(0, Math.min(h - 1, v)); }
      var sx = clampX(Math.floor(p.x / T)), sy = clampY(Math.floor((p.y - 3) / T)), ex = clampX(Math.floor(gx / T)), ey = clampY(Math.floor((gy - 3) / T));
      var from = new Int32Array(w * h).fill(-1), q = [sy * w + sx], goal = ey * w + ex, best = q[0], bd = Infinity;
      function open(x, y) { return x >= 0 && y >= 0 && x < w && y < h && !self.solid[y][x]; }
      from[q[0]] = q[0];
      for (var i = 0; i < q.length; i++) {
        var c = q[i], x = c % w, y = (c - x) / w, d = Math.hypot(x - ex, y - ey);
        if (d < bd) { bd = d; best = c; }
        if (c === goal) break;
        for (var n = 0; n < 8; n++) {
          var ax = [1, -1, 0, 0, 1, 1, -1, -1][n], ay = [0, 0, 1, -1, 1, -1, 1, -1][n], k = (y + ay) * w + x + ax;
          if (!open(x + ax, y + ay) || from[k] >= 0 || n > 3 && (!open(x + ax, y) || !open(x, y + ay))) continue;
          from[k] = c; q.push(k);
        }
      }
      var list = [];
      for (var at = best; from[at] !== at; at = from[at]) list.unshift({ x: at % w * T + 8, y: Math.floor(at / w) * T + 11 });
      if (best === goal && !this.blockedAt(gx, gy)) { list.pop(); list.push({ x: gx, y: gy }); }
      return list;
    },
    fightGo: function (x, y, dt) {   // sets the direction for this frame. false: you are there, or there is no way
      var F = this.fight, p = this.player, to = null;
      if (this.fightOpen(p.x, p.y, x, y)) { F.path = null; to = { x: x, y: y }; }
      else {
        F.pathT = (F.pathT || 0) - dt;
        if (!F.path || F.pathT <= 0) { F.path = this.fightPath(x, y); F.pathT = 0.4; }
        while (F.path.length && (Math.hypot(F.path[0].x - p.x, F.path[0].y - p.y) < 2 || F.path.length > 1 && this.fightOpen(p.x, p.y, F.path[1].x, F.path[1].y))) F.path.shift();
        to = F.path[0];
      }
      if (!to || Math.hypot(to.x - p.x, to.y - p.y) < 2) return false;
      var d = Math.hypot(to.x - p.x, to.y - p.y);
      F.vec = { x: (to.x - p.x) / d, y: (to.y - p.y) / d };
      // pushing against something and going nowhere: give up
      if (F.wasX !== undefined && Math.hypot(p.x - F.wasX, p.y - F.wasY) < 0.15 && !(this.acting && this.acting.lock) && !(this.hitStop > 0)) F.stuck = (F.stuck || 0) + dt; else F.stuck = 0;
      F.wasX = p.x; F.wasY = p.y;
      return F.stuck < 0.6;
    },

    // ---------------------------------------------------------------- the attack itself
    fightFace: function (x, y) {
      var p = this.player, dx = x - p.x, dy = y - (p.y - 8);
      if (Math.abs(dx) > 2) { this.dir = dx < 0 ? 'left' : 'right'; this.faceDir(); }   // your picture turns to it, even when it is mostly above or below
      this.tapLook(Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'));
    },
    fightHit: function (e) {   // true: the attack left
      if (this.swingCd > 0) return false;
      var F = this.fight, wp = this.fightWeapon(), x, y;
      if (!wp) return true;
      if (F.held || F.order) F.presses++;
      if (e) {
        x = e.spr.x; y = this.enemyHitY(e);
        this.fightFace(x, y);
        if (wp.ranged) {   // a little ahead of a runner, so the shot meets it
          var t = Math.min(0.5, this.fightDist(wp, e) / wp.speed);
          x += (e.fvx || 0) * t; y += (e.fvy || 0) * t;
        }
        this.attack({ x: x, y: y });
      } else this.attack();
      return true;
    },
    // you steer yourself: the joystick or the keys
    fightSteer: function () {
      var k = this.keys, tv = this.ui.stickVec ? this.ui.stickVec() : null, letters = !this.fightLetters();
      if (tv && Math.hypot(tv.x, tv.y) > 0.15) return true;
      return !!(k.LEFT.isDown || k.RIGHT.isDown || k.UP.isDown || k.DOWN.isDown || letters && MOVE.some(function (c) { return k[c].isDown; }));
    },
    // W, A, S and D are fight keys now (not for walking)
    fightLetters: function () { var F = this.fight; return !!(F && F.on && !F.grace && this.ui && !this.ui.touchOn && LC.fightWalk() === 'mouse'); },

    fightThink: function (dt, blocked) {
      var F = this.fight, self = this, was = F.on, A = LC.Audio;
      // a boss that dives or hides leaves the list for a while: its music says the fight goes on
      if (this.battleT >= 4 || A.battleOn && (A.battleBoss || !(this.enemies && this.enemies.length))) F.t = K.stay;
      else if (F.t > 0 && !blocked) F.t = Math.max(0, F.t - dt);
      F.on = F.t > 0 && this.fightPlace() && this.fightSlot() >= 0;
      F.vec = null;
      if (F.on && !was) F.grace = MOVE.some(function (c) { return self.keys[c].isDown; });   // you were walking with WASD: finish that walk first
      if (F.grace && !MOVE.some(function (c) { return self.keys[c].isDown; })) F.grace = false;
      (this.enemies || []).forEach(function (e) {   // how fast each enemy runs (smoothed)
        if (!alive(e)) { e.fx = undefined; return; }
        if (e.fx !== undefined && dt > 0) {
          var b = Math.min(1, dt * 8), vx = (e.spr.x - e.fx) / dt, vy = (e.spr.y - e.fy) / dt;
          if (Math.hypot(vx, vy) > 260) vx = vy = 0;
          e.fvx = (e.fvx || 0) * (1 - b) + vx * b; e.fvy = (e.fvy || 0) * (1 - b) + vy * b;
        }
        e.fx = e.spr.x; e.fy = e.spr.y;
      });
      if (!this.fightPlace()) { this.fightStop(); return; }
      if (!F.on && !F.go && !F.order) { F.lock = null; F.held = null; return; }
      if (blocked) { F.go = F.order = F.path = null; return; }
      if (F.lock && (!alive(F.lock) || Math.hypot(F.lock.spr.x - this.player.x, F.lock.spr.y - this.player.y) > K.lose)) F.lock = null;
      if (F.held && !F.go && !(F.order && F.order.e)) { this.fightPress(); F.presses--; }   // holding Attack keeps attacking (the button jumps when it lands)
      var wp = this.fightWeapon(), steer = this.fightSteer(), go = F.go, o = F.order;
      if (!wp) return;
      if (go) {
        go.t -= dt;
        if (go.e && !alive(go.e)) go.e = this.fightNearest(wp) || (go.t = 0, null);   // it fell before your turn: the next nearest
        if (go.t <= 0) F.go = null;
        else if (!go.e || this.fightCan(wp, go.e)) { if (this.fightHit(go.e)) F.go = null; }
        else if (steer) go.t = Math.min(go.t, 0.35);   // you walk somewhere else
        else if (!this.fightGo(go.e.spr.x, go.e.spr.y, dt)) F.go = null;
      } else if (o) {
        if (steer || o.e && !alive(o.e)) F.order = null;
        else if (o.e) {
          if (this.fightCan(wp, o.e)) this.fightHit(o.e);
          else if (!this.fightGo(o.e.spr.x, o.e.spr.y, dt)) F.order = null;
          else F.t = Math.max(F.t, 1);
        } else if (!this.fightGo(o.x, o.y, dt)) F.order = null;
      }
    },

    // ---------------------------------------------------------------- on the ground: your range, and who is next
    fightDraw: function (time, dt) {
      var F = this.fight, g = this.fightG, p = this.player, wp, e;
      if (!g || !g.scene) return;
      g.clear();
      if (!F.on || this.ui.isBlocking()) return;
      wp = this.fightWeapon();
      if ((F.markT -= dt) <= 0) { F.markT = 0.1; F.next = this.fightNearest(wp); }
      e = F.go && F.go.e || F.order && F.order.e || F.lock || F.next;
      F.mark = alive(e) ? e : null;
      if (wp.ranged) {
        var busy = F.held || F.go;
        g.fillStyle(0xbfe3ff, busy ? 0.08 : 0.04).fillCircle(p.x, p.y - 4, wp.range);
        g.lineStyle(1, 0xd8f0ff, busy ? 0.6 : 0.28).strokeCircle(p.x, p.y - 4, wp.range);
      }
      if (F.mark) {
        var mine = F.mark === F.lock || F.order && F.order.e === F.mark, r = F.mark.def.w + 6 + (mine ? Math.sin(time / 130) : 0), col = mine ? 0xff6259 : 0xffd166;
        g.fillStyle(col, 0.16).fillEllipse(F.mark.spr.x, F.mark.spr.y - 1, r * 2, r);
        g.lineStyle(1.5, col, 0.95).strokeEllipse(F.mark.spr.x, F.mark.spr.y - 1, r * 2, r);
      }
      var m = F.point, t = m ? (time - m.at) / 420 : 1;   // where you right-clicked
      if (t < 1) { g.lineStyle(1.5, 0x50f0c6, 1 - t * 0.7).strokeEllipse(m.x, m.y - 1, 16 - 8 * t, 8 - 4 * t); }
      if (F.aim) {   // the leap you are aiming
        var a = F.aim, L = LC.LANGKAH.dist, x = p.x + a.x * L, y = p.y - 2 + a.y * L, c = a.off ? 0xff6259 : 0xffd166;
        g.lineStyle(5, c, 0.28).lineBetween(p.x + a.x * 8, p.y - 2 + a.y * 8, x, y);
        g.fillStyle(c, 0.9).fillTriangle(x + a.x * 7, y + a.y * 7, x - a.y * 5, y + a.x * 5, x + a.y * 5, y - a.x * 5);
      }
    }
  });

  // ------------------------------------------------------------------ hooks
  var updatePlayer = W.updatePlayer;
  W.updatePlayer = function (dt, blocked) {
    if (!this.fight) return updatePlayer.apply(this, arguments);
    this.fightThink(dt, blocked);
    var keys = this.keys, r;
    if (this.fightLetters()) {   // W, A, S and D belong to the fight: only the arrow keys walk
      this.keys = Object.create(keys);
      MOVE.forEach(function (c) { this.keys[c] = UP; }, this);
    }
    try { r = updatePlayer.apply(this, arguments); } finally { this.keys = keys; }
    return r;
  };
  var updateEnemies = W.updateEnemies;
  W.updateEnemies = function (time, dt) {
    var r = updateEnemies.apply(this, arguments);
    if (this.fight) this.fightDraw(time, dt);
    return r;
  };
  // what USE would do right now (the USE button only shows when that is not "swing")
  var getAction = W.getAction;
  W.getAction = function () {
    var a = getAction.apply(this, arguments);
    if (this.fight && !this.tapFace) this.fight.act = a;
    return a;
  };
  // USE, E, Space: a swing becomes an attack on the nearest enemy
  var doAction = W.doAction;
  W.doAction = function () {
    var a, F = this.fight;
    if (F && !this.sleeping && !this.leaving && this.fightPlace()) {
      a = this.getAction();
      if (a ? a.swing && String(a.label).indexOf('Send ') !== 0 : F.on) {
        if (F.on || this.fightNearest()) { this.fightPress(); return; }
      }
    }
    return doAction.apply(this, arguments);
  };
  // a tap on an enemy: that one, until it falls or gets away
  var tapUse = W.tapUse;
  W.tapUse = function (sx, sy) {
    if (this.tapReady() && this.fightPlace()) {
      var at = this.cameras.main.getWorldPoint(sx, sy), e = this.fightAt(at.x, at.y, this.fight.on ? 9 : 4);
      if (e && this.fightSlot() >= 0) {
        this.fight.lock = e;
        this.fightPress(e);
        this.shockwave(e.spr.x, e.spr.y - 2, 12, 0xff8a72);
        return true;
      }
    }
    return tapUse.apply(this, arguments);
  };
  // the walk to an enemy, or to where you clicked, goes in where the joystick does
  var touchVec = U.touchVec;
  U.stickVec = function () { return touchVec.call(this); };
  U.touchVec = function () {
    var v = touchVec.call(this), F = this.world && this.world.fight;
    return v && Math.hypot(v.x, v.y) > 0.15 || !F || !F.vec ? v : F.vec;
  };
})(window.LC);
