/* The game never stands still (v3.127). Phaser asks for the next picture only when this one went well, so one small error
 * anywhere, a villager without a place, a picture that is gone, froze the game for good. Here:
 *   - every scene takes its step and is drawn on its own: what fails is left out, the rest goes on, and the picture too;
 *   - something that fails again and again is looked for, one object at a time, and taken away;
 *   - a place that cannot be opened sends you home to the farm, and a place that stays broken is opened again once;
 *   - the screen of the farm starts as new each time. It kept labels and pictures that were gone: after a visit to the home
 *     screen the joystick, the day and the season were missing, and writing on such a label froze the game;
 *   - a fade to black that something waits for always ends, also when another fade cuts it short, and nobody stays locked.
 * Errors still reach the browser (console, tests), each kind once, and the last ten are kept on this device only
 * (localStorage `littleCreature.problems`): LC.Guard.report(). Loaded before main.js, which calls LC.Guard.arm(). */
window.LC = window.LC || {};
LC.Guard = (function (LC) {
  'use strict';
  var KEY = 'littleCreature.problems', KEEP = 10, TRY = 90, WAIT = 30000;   // TRY: failures in a row before a place is opened again. WAIT: and not again within this time (ms)
  var seen = {}, rows = {}, healedAt = -WAIT, armed = false;

  function active(key) { var g = LC.game; return !!(g && g.scene && g.scene.isActive(key)); }
  function place() {
    var W = active('World') && LC.game.scene.getScene('World');
    return W ? W.area + ' ' + Math.floor((LC.State.s && LC.State.s.minutes || 0) / 60) + 'h' : active('Moba') ? '5v5' : active('Arena') ? 'arena' : active('Title') ? 'home' : 'start';
  }
  function report() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function keep(text, where) {
    var list = report(), v = LC.VERSION && LC.VERSION.name;
    list = list.filter(function (p) { return p.text !== text || p.v !== v; });
    list.push({ v: v, at: new Date().toISOString(), where: where + ', ' + place(), text: text });
    try { localStorage.setItem(KEY, JSON.stringify(list.slice(-KEEP))); } catch (e) { /* storage is full or blocked */ }
  }
  function note(e, where, told) {
    var text = String(e && e.stack || e).split('\n').slice(0, 4).map(function (s) { return s.trim().replace(/(?:https?|file):\/\/\S*?\/(?=[^\/\s]+(?:\/[^\/\s]+){0,2}:\d)/, ''); }).join(' < ').slice(0, 400);
    if (seen[text]) { seen[text]++; return; }
    seen[text] = 1; keep(text, where);
    if (!told) setTimeout(function () { throw e; });   // for the console, and for the tests: nothing is hidden
  }

  // ---- what fails again and again. id: what it is. True: it has been failing for TRY frames
  function failed(id) { rows[id] = (rows[id] || 0) + 1; return rows[id] === TRY; }
  function soft(proto, name, key) {   // one part of a scene's step
    var f = proto[name], id = key + '.' + name;
    proto[name] = function () {
      try { var out = f.apply(this, arguments); if (rows[id]) rows[id] = 0; return out; }
      catch (e) { note(e, id); if (failed(id) && this.sys.settings.status === Phaser.Scenes.RUNNING) again(this); }
    };
  }
  function again(scene) {   // the place is opened again, where you stand
    var t = performance.now();
    if (scene.scene.key !== 'World' || t - healedAt < WAIT) return;
    healedAt = t; rows = {};
    scene.scene.restart({ area: scene.area, spawn: scene.player ? { x: scene.player.x, y: scene.player.y } : undefined });
  }

  // ---- one object that cannot be moved or drawn stops everything after it. For one frame each of them is on its own
  function everything(scene) {
    var out = new Set();
    (function walk(list) { (list || []).forEach(function (o) { if (!o || out.has(o)) return; out.add(o); if (o.list) walk(o.list); }); })(scene.sys.displayList && scene.sys.displayList.list);
    (scene.sys.updateList && scene.sys.updateList._active || []).forEach(function (o) { out.add(o); });
    return out;
  }
  function single(scene) {
    if (scene.guardSingle) return;
    var all = scene.guardSingle = [];
    everything(scene).forEach(function (o) {
      ['preUpdate', 'renderWebGL', 'renderCanvas'].forEach(function (name) {
        var f = o[name], own = Object.prototype.hasOwnProperty.call(o, name);
        if (typeof f !== 'function') return;
        o[name] = function () {
          try { return f.apply(o, arguments); }
          catch (e) { note(e, name); if (o.setVisible) o.setVisible(false); if (o.setActive) o.setActive(false); }
        };
        all.push([o, name, own ? f : null]);
      });
    });
  }
  function together(scene) { scene.guardSingle.forEach(function (p) { if (p[2]) p[0][p[1]] = p[2]; else delete p[0][p[1]]; }); scene.guardSingle = null; scene.guardFull = false; }

  function steps() {
    var S = Phaser.Scenes.Systems.prototype, E = Phaser.Scenes.Events;
    function part(sys, what, run) {
      var id = sys.settings.key + ' ' + what;
      try { run(); if (rows[id]) rows[id] = 0; return true; }
      catch (e) { note(e, id); if (failed(id)) again(sys.scene); else if (rows[id] > 1) single(sys.scene); return false; }
    }
    S.step = function (time, delta) {
      var ev = this.events, self = this;
      if (this.scene.guardSingle) this.scene.guardFull = true;   // from here on it is a whole frame: step and picture
      part(this, 'before', function () { ev.emit(E.PRE_UPDATE, time, delta); });
      part(this, 'objects', function () { ev.emit(E.UPDATE, time, delta); });
      part(this, 'update', function () { self.sceneUpdate.call(self.scene, time, delta); });
      part(this, 'after', function () { ev.emit(E.POST_UPDATE, time, delta); });
    };
    var render = S.render;
    S.render = function (renderer) {
      var self = this, alone = this.scene.guardSingle;
      if (!part(this, 'draw', function () { render.call(self, renderer); })) single(this.scene);
      else if (alone && this.scene.guardFull) together(this.scene);
    };
  }

  // ---- a scene comes back with everything it kept. What was destroyed meanwhile must be built anew: "if (!this.label) build" believes it is still there
  function gone(v) { return v instanceof Phaser.GameObjects.GameObject && !v.scene; }
  var born = null, KEPT = ['bagFilter'];   // what the UI has before its first start, and what it may remember
  function fresh(scene) {
    var key = scene.sys.settings.key;
    if (key === 'UI') {
      if (!born) born = Object.keys(scene);
      else Object.keys(scene).forEach(function (k) { if (born.indexOf(k) < 0 && KEPT.indexOf(k) < 0) delete scene[k]; });
    } else if (key === 'MobaUI') Object.keys(scene).forEach(function (k) {
      var v = scene[k];
      if (gone(v) || Array.isArray(v) && v.length && v.every(gone)) delete scene[k];
    });
  }

  // ---- a scene that cannot be opened
  var lost = 0;
  function opening() {
    var M = Phaser.Scenes.SceneManager.prototype, queue = M.processQueue;
    // the list of scenes to open and close. Were it still "busy" from a frame that was cut short, bringToTop would put itself back on the list for ever
    M.processQueue = function () { this.isProcessing = false; return queue.apply(this, arguments); };
    ['bootScene', 'create'].forEach(function (name) {
      var f = M[name];
      M[name] = function (scene) {
        if (name === 'bootScene') fresh(scene);
        try { return f.apply(this, arguments); }
        catch (e) { note(e, 'opening ' + scene.sys.settings.key); rescue(scene); }
      };
    });
  }
  function rescue(scene) {
    var key = scene.sys.settings.key, M = LC.game.scene;
    lost++;
    setTimeout(function () { lost = 0; }, 20000);
    if (key === 'World' && lost < 3) scene.scene.start('World', { area: 'farm' });   // home
    else if ((key === 'Arena' || key === 'Moba' || key === 'MobaUI') && lost < 3) { ['MobaUI', 'Moba', 'Arena'].forEach(function (k) { M.stop(k); }); M.start('Title'); }
    else sorry();
  }
  function sorry() {   // nothing helps: say so, with one big button
    if (document.getElementById('sorry')) return;
    var d = document.createElement('div'), b = document.createElement('button');
    d.id = 'sorry'; d.style.cssText = 'position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:#1f1840;color:#fbecc8;font:22px "Pixelify Sans",system-ui,sans-serif;text-align:center;padding:20px';
    d.textContent = 'Something went wrong here. Your saved farm is safe.';
    b.textContent = 'Start again'; b.style.cssText = 'font:inherit;padding:12px 28px;border:3px solid #ffde86;border-radius:10px;background:#5a4024;color:#fffdf2;cursor:pointer';
    b.onclick = function () { location.reload(); };
    d.appendChild(b); document.body.appendChild(d);
  }

  // ---- fades. Whoever waits for the black must hear of it, also when a fade in comes in between
  function fades() {
    var F = Phaser.Cameras.Scene2D.Effects.Fade.prototype, start = F.start;
    F.start = function (out, ms, r, g, b, force) {
      if (out === false && force && this.isRunning && this.direction) this.effectComplete();
      return start.apply(this, arguments);
    };
  }
  // the World waits for a black screen when you go somewhere or sleep. Nothing is running any more and it still waits: help it on
  function locks() {
    var W = LC.WorldScene.prototype, go = W.goArea, update = W.update;
    W.goArea = function (to, spawn, dir, extra) {
      if (!this.leaving) this.guardGo = Object.assign({ area: to, spawn: spawn, dir: dir }, extra || {});
      return go.apply(this, arguments);
    };
    W.update = function (time, delta) {
      update.apply(this, arguments);
      var cam = this.cameras.main, waits = (this.leaving || this.sleeping) && this.ui && !this.ui.modal && !(cam && cam.fadeEffect.isRunning) && !LC.Net.isGuest();
      this.guardT = waits ? (this.guardT || 0) + Math.min(delta, 100) : 0;
      if (this.guardT < (this.leaving ? 3000 : 8000)) return;
      this.guardT = 0;
      note(new Error(this.leaving ? 'Leaving took too long' : 'Waking up took too long'), 'World lock');
      var to = this.leaving && this.guardGo || { area: this.area, spawn: { x: this.player.x, y: this.player.y } };
      this.leaving = this.sleeping = false; this.guardGo = null;
      if (this.scene.isActive('UI')) this.scene.stop('UI');   // and a fresh one comes with the place: nothing of the old page stays on the screen
      this.scene.restart(to);
    };
  }

  function arm() {
    if (armed) return;
    armed = true;
    window.addEventListener('error', function (ev) { if (ev.error) note(ev.error, 'page', true); });
    window.addEventListener('unhandledrejection', function (ev) { note(ev.reason, 'promise', true); });
    steps(); opening(); fades(); locks();
    [[LC.WorldScene, 'World'], [LC.UIScene, 'UI'], [LC.MobaScene, 'Moba'], [LC.MobaUIScene, 'MobaUI'], [LC.ArenaScene, 'Arena'], [LC.TitleScene, 'Title']].forEach(function (s) {
      Object.getOwnPropertyNames(s[0].prototype).forEach(function (name) { if (/^update[A-Z]/.test(name) && typeof s[0].prototype[name] === 'function') soft(s[0].prototype, name, s[1]); });
    });
  }
  return { arm: arm, note: note, report: report, seen: seen, gone: gone };
})(window.LC);
