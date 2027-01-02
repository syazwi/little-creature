/* PC hero controls. Mouse orders become normal 5v5 inputs each simulation step.
 * Only the local player sees the cursor, selection and destination. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var M = LC.MobaMap, S = LC.Moba, D = LC.MobaData;
  var GOLD = 0xffda84, RED = 0xff6259, TEAL = 0x50f0c6, BLUE = 0x6ecbff;

  // A keris with a gold guard and an inset stone. The blade tip is the hotspot.
  function svg(body, tip) {
    var pic = '<svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 34 34">' + body + '</svg>';
    return 'url("data:image/svg+xml,' + encodeURIComponent(pic) + '") ' + tip + ', crosshair';
  }
  function blade(stone, badge) {
    return svg('<g stroke="#181425" stroke-linejoin="round" stroke-width="2">' +
      '<path fill="#c48335" d="M16 20L20 16L30 25L31 30L25 29Z"/>' +
      '<path fill="#fff1b0" d="M1 1L16 8L15 11L23 15L15 23L11 15L8 16Z"/>' +
      '<path fill="#efb34b" d="M10 24L16 16L24 10L25 14L20 20L14 25Z"/>' +
      '<path fill="' + stone + '" d="M16 20L20 16L24 20L20 24Z"/></g>' +
      '<path fill="' + stone + '" d="M4 4L13 10L12 12L18 15L15 18L11 13L9 14Z"/>' +
      '<path fill="#fff8d5" d="M11 23L17 16L23 12L18 18Z"/>' + (badge || ''), '1 1');
  }
  function reticle(color) {
    var lines = '<circle cx="17" cy="17" r="10"/><path d="M17 1V11M17 23V33M1 17H11M23 17H33"/>';
    return svg('<g fill="none"><g stroke="#181425" stroke-width="4">' + lines + '</g><g stroke="' + color +
      '" stroke-width="2">' + lines + '</g></g><circle fill="#fff9de" cx="17" cy="17" r="2"/>', '17 17');
  }
  var cursors = {
    move: blade('#16c5b0'),
    ally: blade('#69cfff', '<path fill="#69cfff" stroke="#181425" stroke-width="2" d="M5 21H10V25H14V30H10V33H5V30H1V25H5Z"/>'),
    enemy: blade('#ff443d', '<path fill="#ff5a4e" stroke="#181425" stroke-width="2" d="M1 21L8 24L15 21L8 33Z"/>'),
    aim: reticle('#6afdeb'), attack: reticle('#ff6259')
  };
  LC.PC_CURSORS = cursors;   // story fights use the same pointers (UIFight.js)
  function friendly(u, h) { return u.team === h.team || u.home === h.team; }
  function visible(u, h) {
    return u && u.hp > 0 && (friendly(u, h) || u.type !== 'hero' || u.seen);
  }
  function inReach(h, u) { return S.dist(h, u) <= S.reach(S.range(h, u), u); }
  // A sweep has no manual lock. Check again every input, including during the previous blow.
  function sweepTarget(m, h) {
    var best = null, rank = Infinity, health = Infinity, distance = Infinity, hit = S.blow(h);
    function scan(u) {
      if (!S.targetable(m, u, h.team)) return;
      var d = S.dist(h, u), limit = S.reach(S.range(h, u), u);
      if (d > limit + 30) return;
      if (u.type === 'beast') {
        var foe = S.find(m, u.target);
        if (u.asleep || u.homeward || !(foe && foe.hp > 0 && foe.team === h.team || u.fighting === h.team && m.t < u.fightingUntil)) return;
      }
      // Match pickTarget, including the most valuable last hit. Only step up if nothing is in reach.
      var r = u.type === 'hero' ? 0 : u.type === 'laskar' ? u.hp <= hit ? 1 : 2 : u.type === 'beast' ? 3 : u.type === 'tower' ? 4 : 5;
      var value = r === 1 ? -u.hp : r >= 4 ? 0 : u.hp;
      if (d > limit) r += 6;
      if (r < rank || r === rank && (value < health || value === health && d < distance)) {
        best = u; rank = r; health = value; distance = d;
      }
    }
    m.heroes.forEach(scan); m.laskar.forEach(scan); m.camps.forEach(scan); m.towers.forEach(scan); m.posts.forEach(scan);
    return best;
  }
  Object.assign(LC.MobaUIScene.prototype, {
    pcHints: {
      move: 'Right-click the ground to walk. Hold {center} to follow your hero',
      attack: 'Right-click an enemy to chase and attack. Press {stop} to stop',
      skill0: 'Press {skill1}, aim and left-click to cast. Right-click to cancel',
      tap: 'Right-click your target quickly to build up a finishing blow'
    },
    clickMode: function () {
      return this.device === 'keys' && !LC.MOBILE && !this.world.chief && !this.store.wasd;
    },
    initPC: function () {
      this.pcG = this.add.graphics().setDepth(6);
      this.pcReadout = this.text(0, 0, '', 19, '#fff2d2', { ox: 0.5, depth: 7, stroke: 4 }).setVisible(false);
      this.pcFree = false; this.clearPC();
    },
    clearPC: function () {
      if (this.pcOrder) this.lock = 0;
      this.pcEdge = null;
      this.pcOrder = this.pcMark = this.pcSelected = this.pcHold = null;
      this.attackMove = this.pcHalt = false;
    },
    cancelAimPC: function () {
      if (this.aimKey < 0 && !this.attackMove) return false;
      this.aimKey = -1; this.attackMove = false; this.world.aiming = null;
      return true;
    },
    stopPC: function () {
      this.cancelAimPC(); this.clearPC();
      this.pcHalt = true; this.cast = null; this.taps = this.wantSpell = this.lock = 0;
      this.wantRecall = false;
    },
    armAttackMove: function () {
      this.cancelAimPC(); this.attackMove = true;
    },
    armPC: function (slot, quick) {
      this.cancelAimPC();
      var h = this.hero(), sk = S.skill(h, slot), form = S.form(sk);
      if (sk.global || sk.id === 'dentum') {
        if (quick) this.castAt(slot, S.aim(this.world.m, h, slot));
        else this.aimKey = slot;
        return;
      }
      if (quick || form.kind === 'none' || form.kind === 'ring') this.castAt(slot, this.mouseAim(slot));
      else this.aimKey = slot;
    },
    keyPC: function (action, slot, quick) {
      if (slot !== undefined) { if (this.canCast(slot)) this.armPC(slot, quick); }
      else if (action === 'attack') this.armAttackMove();
      else if (action === 'stop') this.stopPC();
      else if (action === 'camera') {
        this.store.cameraLock = !this.store.cameraLock;
        LC.MobaStore.save(this.store); this.resetCameraPC();
        this.announce(this.store.cameraLock ? 'Camera locked' : 'Free camera');
      } else if (action !== 'center') return false;
      return true;
    },
    // Compare against the visible bodies, including the upper part of towers.
    unitPC: function (p) {
      var w = this.world, m = w.m, h = this.hero(), best = null, distance = Infinity;
      if (!m || !w.view || !h) return null;
      var x = w.view.x + p.x / w.zoom, y = w.view.y + p.y / w.zoom;
      function check(u) {
        if (!visible(u, h)) return;
        var tower = u.type === 'tower', big = u.kind === 'giant' || u.type === 'beast' && D.camps[u.kind].blows;
        var tall = tower ? u.tier === 'core' ? 86 : 60 : big ? 52 : u.kind === 'tank' ? 36 : 26;
        var wide = tower || big ? 21 : u.type === 'laskar' ? 9 : 12;
        var dx = x - u.x, dy = y - u.y + tall / 2;
        if (Math.abs(dx) > wide || Math.abs(dy) > tall / 2 + 4) return;
        var d = Math.hypot(dx, dy * 0.55) + (friendly(u, h) ? 8 : 0);
        if (d < distance) { best = u; distance = d; }
      }
      m.heroes.forEach(check); m.camps.forEach(check); m.laskar.forEach(check);
      m.towers.forEach(check); m.posts.forEach(check);
      return best;
    },
    pcCursor: function (p) {
      if (this.attackMove) return cursors.attack;
      if (this.aimKey >= 0) return cursors.aim;
      if (this.barrelAt(p.x, p.y, 28)) return cursors.attack;   // a click sets it off
      var u = this.unitPC(p);
      return !u ? cursors.move : friendly(u, this.hero()) ? cursors.ally : cursors.enemy;
    },
    pressPC: function (p) {
      if (p.button !== 0 && p.button !== 2) return;
      var h = this.hero(), w = this.world, u = this.unitPC(p), point = w.toWorld(p.x, p.y);
      if (p.button === 0 && this.aimKey >= 0) {
        var slot = this.aimKey; this.cancelAimPC();
        if (this.canCast(slot)) this.castAt(slot, this.mouseAim(slot));
        return;
      }
      if (p.button === 0 && !this.attackMove) { this.pcSelected = u && u.id; return; }
      var sweep = this.attackMove || !!(p.event && p.event.shiftKey);
      this.cancelAimPC();
      if (u && !friendly(u, h)) {
        if (!S.targetable(w.m, u, h.team)) { this.announce('Target protected'); return; }
        if (h.recall > 0) this.pcHalt = true;
        this.pcOrder = { id: u.id }; this.pcMark = null;
        this.lock = u.id; this.wantRecall = false;
        if (inReach(h, u)) this.tapped();
      } else {
        this.movePC(point.x, point.y, sweep);
        if (p.button === 2) this.pcHold = { id: p.id, next: this.time.now + 220, x: point.x, y: point.y, sweep: sweep };
      }
    },
    followMousePC: function () {
      var hold = this.pcHold, p = this.mouse;
      if (!hold || !p.seen || this.time.now < hold.next || this.aimKey >= 0 || this.attackMove) return;
      hold.next = this.time.now + 90;
      if (this.choiceAt(p.x, p.y) || this.buttonAt(p.x, p.y)) return;
      var point = this.world.toWorld(p.x, p.y);
      if (S.dist(hold, point) < 4) return;
      hold.x = point.x; hold.y = point.y;
      this.movePC(point.x, point.y, hold.sweep);
    },
    movePC: function (x, y, sweep) {
      var goal = M.destination(x, y), h = this.hero();
      // A click on an allied tower or just by its foot stops outside its solid base.
      this.world.m.towers.forEach(function (t) {
        var r = D.towers[t.tier].r + M.heroR;
        if (t.hp <= 0 || S.dist(goal, t) >= r) return;
        var d = S.dist(h, t) || 1;
        goal.x = t.x + (h.x - t.x) * r / d; goal.y = t.y + (h.y - t.y) * r / d;
      });
      this.lock = this.taps = 0; this.wantRecall = false; this.pcHalt = true;
      this.pcOrder = { x: goal.x, y: goal.y, sweep: sweep };
      this.pcMark = { x: goal.x, y: goal.y, at: this.time.now, color: sweep ? RED : TEAL };
    },
    inputPC: function (out, h) {
      if (this.pcHold) this.followMousePC();
      var order = this.pcOrder, w = this.world, m = w.m;
      out.x = out.y = out.target = 0; out.attack = false;
      if (this.pcHalt) { out.stop = true; this.pcHalt = false; }
      if (order) {
        var u = order.id ? S.find(m, order.id) : order.sweep ? sweepTarget(m, h) : null;
        if (order.id && !S.targetable(m, u, h.team)) {
          this.pcOrder = null; this.lock = out.taps = 0; out.stop = true; return;
        }
        this.lock = out.target = u ? u.id : 0;
        var goal = u || order;
        if (u && inReach(h, u)) out.attack = true;
        else if (!u && S.dist(h, goal) <= Math.max(3, S.speed(m, h) * D.step / 2)) { this.pcOrder = null; this.pcMark = null; }
        else {
          var way = M.steer(h.x, h.y, goal.x, goal.y, true);
          out.x = way.x; out.y = way.y; out.taps = 0;
        }
      }
      // The dash spell takes its direction from the movement vector.
      if (out.spell && D.spells[h.spell].dash) {
        var q = w.toWorld(this.mouse.x, this.mouse.y), len = Math.hypot(q.x - h.x, q.y - h.y) || 1;
        out.x = (q.x - h.x) / len; out.y = (q.y - h.y) / len;
        this.pcOrder = this.pcMark = null; this.lock = out.target = out.taps = 0; out.attack = false;
      }
    },
    resetCameraPC: function () {
      if (this.pcFree) this.world.roam = null;
      this.pcFree = false;
    },
    leavePC: function (e) {
      // A fast move into the browser toolbar or taskbar can skip the last pointermove.
      // Give the camera a short nudge, then stop even if the window keeps focus.
      var p = this.mouse;
      if (p.seen && this.clickMode() && this.playing()) {
        var r = this.game.canvas.getBoundingClientRect();
        var dx = e.clientX <= r.left ? -1 : e.clientX >= r.right - 1 ? 1 : 0;
        var dy = e.clientY <= r.top ? -1 : e.clientY >= r.bottom - 1 ? 1 : 0;
        this.pcEdge = { x: dx, y: dy, until: this.time.now + 240 };
      }
      p.seen = false; this.pcHold = null;
    },
    cameraPC: function (dt) {
      var w = this.world, h = this.hero(), p = this.mouse;
      if (!h || h.hp <= 0 || this.dead || !w.view) { this.pcFree = false; return; }
      if (!this.clickMode() || this.store.cameraLock || this.held('center')) {
        this.resetCameraPC();
        return;
      }
      if (!this.pcFree || !w.roam) { w.roamTo(h.x, h.y - 8); this.pcFree = true; }
      if (!this.playing() || this.shopOn || this.trialOn() || this.offer || this.boardOn) return;
      var dx = this.held('right') - this.held('left'), dy = this.held('down') - this.held('up');
      // Read the edge strips independently of HUD hit testing, including above the
      // scoreboard and below the skill bar. Neither strip consumes clicks.
      if (p.seen) {
        this.pcEdge = null;
        dx = dx || (p.x <= 12 ? -1 : p.x >= this.W - 12 ? 1 : 0);
        dy = dy || (p.y <= 18 ? -1 : p.y >= this.H - 18 ? 1 : 0);
      } else if (this.pcEdge && this.pcEdge.until > this.time.now) {
        dx = dx || this.pcEdge.x; dy = dy || this.pcEdge.y;
      }
      if (dx || dy) {
        var step = Math.min(dt, 0.08) * 780 / w.zoom / Math.hypot(dx, dy);
        w.roamBy(dx * step, dy * step);
      }
    },
    drawPC: function (time) {
      var g = this.pcG.clear(), w = this.world;
      this.pcReadout.setVisible(false);
      if (!this.clickMode() || !this.playing() || this.dead || w.replay || w.finale || !w.view || !w.m) return;
      var h = this.hero(), mark = this.pcMark, u, p;
      if (mark) {
        p = w.toScreen(mark.x, mark.y);
        var t = Math.min(1, Math.max(0, (time - mark.at) / 450)), r = 9 + 12 * (1 - t);
        g.lineStyle(3, mark.color, 1 - t * 0.57).strokeEllipse(p.x, p.y, r * 2, r);
        g.fillStyle(mark.color, 0.95).fillTriangle(p.x - 6, p.y - r - 4, p.x + 6, p.y - r - 4, p.x, p.y - r + 3);
      }
      if (this.attackMove) {
        p = w.toScreen(h.x, h.y);
        g.lineStyle(2, RED, 0.75).strokeCircle(p.x, p.y, S.range(h) * w.zoom);
      }
      if (this.lock && (u = S.find(w.m, this.lock)) && u.type !== 'hero' && S.targetable(w.m, u, h.team)) {
        p = w.toScreen(u.x, u.y);
        g.lineStyle(3, RED, 0.9).strokeEllipse(p.x, p.y, 27 * w.zoom, 12 * w.zoom);
      }
      if (!this.pcSelected) return;
      u = S.find(w.m, this.pcSelected);
      if (!visible(u, h)) { this.pcSelected = null; return; }
      p = w.toScreen(u.x, u.y);
      g.lineStyle(2, friendly(u, h) ? BLUE : GOLD, 1).strokeEllipse(p.x, p.y, 32 * w.zoom, 15 * w.zoom);
      var name = u.name || (D.camps[u.kind] || {}).name || u.type;
      this.put(this.pcReadout, name + '   ' + Math.ceil(u.hp) + ' / ' + Math.ceil(u.max) + ' HP')
        .setPosition(Math.round(p.x), Math.round(p.y + 11 * w.zoom)).setVisible(true);
    }
  });
})(window.LC);
