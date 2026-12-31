/* Lima Pendekar. Targeting a hero across the field, and warnings that reach both teams. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var S = LC.Moba, D = LC.MobaData, M = LC.MobaMap;
  function inside(b, p) { return p.x >= b.x && p.y >= b.y && p.x <= b.x + b.w && p.y <= b.y + b.h; }
  function mapPoint(b, u) {
    return { x: b.x + Math.max(9, Math.min(b.w - 9, u.x * b.w / M.w)), y: b.y + Math.max(9, Math.min(b.h - 9, u.y * b.h / M.h)) };
  }
  function cannon(h, x, y) {
    var dx = x - h.x, dy = y - h.y, len = Math.hypot(dx, dy);
    return len ? { ax: dx / len, ay: dy / len } : { ax: h.fx, ay: h.fy };
  }
  Object.assign(LC.MobaUIScene.prototype, {
    buildGlobals: function () {
      this.globalG = LC.MobaArt.quick(this.add.graphics()).setDepth(26);
      this.globalLabel = this.text(0, 0, '', 22, '#fff2d2', { ox: 0.5, stroke: 4, depth: 28 }).setVisible(false);
      this.globalFaces = [];
      for (var i = 0; i < 5; i++) this.globalFaces.push(this.add.image(0, 0, 'moba', 'badang_face').setDepth(27).setScale(1.65).setVisible(false));
    },
    hideGlobals: function () {
      this.globalG.clear(); this.globalLabel.setVisible(false);
      this.globalFaces.forEach(function (f) { f.setVisible(false); });
    },
    onMini: function (p) { return inside(this.box.map, p); },
    globalSlots: function (sk) {
      var h = this.hero(), m = this.world.m, team = sk.stand ? h.team : 1 - h.team;
      var row = m.heroes.filter(function (u) { return u.team === team; });
      // Keep the row between the joystick and the battle spell on narrower phones.
      var touch = this.device === 'touch', pitch = touch && this.W < 1100 ? 64 : 72;
      var cx = this.W / 2 + (touch ? (this.left ? 1 : -1) * Math.min(78, Math.max(0, 575 - this.W / 2)) : 0);
      var y = this.H - this.safe.b - 177;
      return row.map(function (u, i) {
        return { u: u, x: Math.round(cx + (i - (row.length - 1) / 2) * pitch), y: y, ok: !!S.globalTarget(m, h, sk, u.id) };
      });
    },
    // The same portrait order, map coordinates and eligibility rules drive hit tests and highlights.
    globalAim: function (sk, p, slots) {
      var W = this.world, h = this.hero(), b = this.box.map, map = inside(b, p);
      if (sk.id === 'dentum') {
        var point = map ? { x: (p.x - b.x) * M.w / b.w, y: (p.y - b.y) * M.h / b.h } : W.toWorld(p.x, p.y);
        return cannon(h, point.x, point.y);
      }
      var best = null, distance = map ? 22 : 54;
      for (var i = 0; i < slots.length; i++) {
        var s = slots[i], u = s.u;
        if (Math.abs(p.x - s.x) < 34 && Math.abs(p.y - s.y) < 34) { best = s.ok ? u : null; break; }
        if (!s.ok) continue;
        var q = map ? mapPoint(b, u) : W.toScreen(u.x, u.y - 16), d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < distance) { best = u; distance = d; }
      }
      if (best) return { ax: 0, ay: 0, target: best.id };
      if (!sk.stand && !slots.some(function (s) { return s.ok; })) return { ax: 0, ay: 0 };
      return null;
    },
    pickGlobal: function (slot, p) {
      var sk = S.skill(this.hero(), slot), aim = this.globalAim(sk, p, sk.global && this.globalSlots(sk));
      if (aim && this.canCast(slot)) this.castAt(slot, aim);
      else if (!aim) this.refuse(slot);
      this.aimKey = -1; this.aimBy = null; this.world.aiming = null;
    },
    pressGlobal: function (p) {
      var slot = this.aimBy ? this.aimBy.slot : this.aimKey;
      if (slot < 0 || this.world.chief || !this.playing() || this.dead || this.shopOn) return false;
      var sk = S.skill(this.hero(), slot);
      if (!(sk.global || sk.id === 'dentum')) return false;
      if (p.button === 2 && !this.aimBy) { this.cancelAimPC(); return true; }
      if (p.button > 0) return false;
      var onMap = inside(this.box.map, p), onRow = sk.global && this.globalSlots(sk).some(function (s) { return Math.abs(s.x - p.x) < 34 && Math.abs(s.y - p.y) < 34; });
      if (!onMap && !onRow && (this.aimBy || this.buttonAt(p.x, p.y) || this.choiceAt(p.x, p.y))) return false;
      this.pickGlobal(slot, p); return true;
    },
    drawGlobals: function (m) {
      this.hideGlobals();
      var g = this.globalG, W = this.world, b = this.box.map, h = this.hero(), a = this.aimBy, slot = a ? a.slot : this.aimKey;
      var sk = slot >= 0 && !W.chief && !this.panel && !this.shopOn && h.hp > 0 && S.skill(h, slot);
      if (sk && sk.global) {
        var slots = this.globalSlots(sk), aim = this.globalAim(sk, a || this.mouse, slots);
        var hint = sk.stand ? 'Protect a teammate' : 'Leap to a foe below 35% HP';
        if (aim) hint = aim.target ? sk.name + '  ·  ' + S.spec(m.heroes[aim.target - 1]).short : 'No target  ·  Boost yourself';
        this.put(this.globalLabel, hint).setVisible(true).setPosition((slots[0].x + slots[slots.length - 1].x) / 2, slots[0].y - 51);
        var faces = this.globalFaces;
        slots.forEach(function (s, i) {
          var chosen = aim && aim.target === s.u.id, color = sk.stand ? 0xffd166 : 0xff7c59;
          g.fillStyle(0x191526, 0.94).fillRoundedRect(s.x - 32, s.y - 33, 64, 66, 8);
          g.lineStyle(chosen ? 4 : 2, chosen ? 0xffffff : s.ok ? color : 0x695775, 1).strokeRoundedRect(s.x - 31, s.y - 32, 62, 64, 8);
          var look = s.u.team === h.team || s.u.seen ? LC.MobaMoves.look(s.u, s.u.actT) : s.u.kind;
          faces[i].setFrame(look + '_face').setPosition(s.x, s.y - 4).setAlpha(s.ok ? 1 : 0.32).setVisible(true);
          if (!s.ok) return;
          g.fillStyle(0x574054, 1).fillRect(s.x - 23, s.y + 21, 46, 5);
          g.fillStyle(color, 1).fillRect(s.x - 23, s.y + 21, 46 * s.u.hp / s.u.max, 5);
          var q = mapPoint(b, s.u);
          g.lineStyle(chosen ? 3 : 2, chosen ? 0xffffff : color, 1).strokeCircle(q.x, q.y, chosen ? 15 : 12);
        });
      }
      if (sk && sk.id === 'dentum' && W.aiming) {
        var dir = W.aiming, dx = dir.ax, dy = dir.ay;
        var len = Math.min(dx ? ((dx > 0 ? M.w : 0) - h.x) / dx : Infinity, dy ? ((dy > 0 ? M.h : 0) - h.y) / dy : Infinity);
        if (Number.isFinite(len)) {
          var start = mapPoint(b, h), x = b.x + (h.x + dx * len) * b.w / M.w, y = b.y + (h.y + dy * len) * b.h / M.h;
          g.lineStyle(5, 0x211a2c, 1).lineBetween(start.x, start.y, x, y);
          g.lineStyle(2, 0xffdf84, 1).lineBetween(start.x, start.y, x, y);
        }
      }
      m.shots.forEach(function (ball) {
        if (ball.kind !== 'dentum' || ball.x < 0 || ball.y < 0 || ball.x > M.w || ball.y > M.h) return;
        var p = mapPoint(b, ball);
        g.lineStyle(4, 0xff994f, 1).lineBetween(p.x - ball.tx * 16, p.y - ball.ty * 16, p.x, p.y);
        g.fillStyle(0x271933, 1).fillCircle(p.x, p.y, 6); g.fillStyle(0xffecaa, 1).fillCircle(p.x, p.y, 4);
      });
      m.heroes.forEach(function (caster) {
        var j = caster.janji;
        if (!j) return;
        var q = mapPoint(b, j), p = W.toScreen(j.x, j.y - 12), left = Math.max(0, j.until - m.t);
        g.lineStyle(5, 0x401529, 1).strokeCircle(q.x, q.y, 14);
        g.lineStyle(3, 0xff744c, 1).strokeCircle(q.x, q.y, 14);
        g.fillStyle(0xffe699, 1).fillTriangle(q.x - 6, q.y - 22, q.x + 6, q.y - 22, q.x, q.y - 13);
        if (!W.sees(j.x, j.y, 30)) return;
        var radius = 36 + (W.calm ? 0 : left * 14);
        for (var i = 0; i < 4; i++) {
          var dx = [1, 0, -1, 0][i], dy = [0, 1, 0, -1][i], x = p.x + radius * dx, y = p.y + radius * dy;
          g.fillStyle(0xf75432, 1).fillTriangle(x + dy * 10, y - dx * 10, x - dy * 10, y + dx * 10, x - dx * 15, y - dy * 15);
          g.lineStyle(3, 0xffe595, 1).lineBetween(x + dy * 9, y - dx * 9, x - dy * 9, y + dx * 9);
        }
      });
    }
  });
})(window.LC);
