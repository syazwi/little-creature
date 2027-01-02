/* Lima Pendekar: the match on screen. Steps the simulation (moba-sim.js) 30 times a second, draws it smoothly at any
 * frame rate, and turns its events into effects and sound, each once. The buttons, bars and menus are in moba-ui.js,
 * a second scene on top of this one. Monsters, bushes and the newer heroes' effects are in MobaWild.js, blows and the
 * towers' powers in MobaFight.js, fast taps and the finishing blow in MobaTap.js, falling towers and the end of a match in MobaFall.js, the Commanders and what they build in MobaCommand.js, the wind in MobaWind.js, water and fireflies in MobaLand.js, and day and night in MobaNight.js. Nothing here changes the match except through the inputs. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, M = LC.MobaMap, S = LC.Moba, B = LC.MobaBots, STEP = D.step, ZOOM = 2.5;
  LC.MobaHaptics = {
    available: function () {
      return !!(window.LCAndroid && typeof window.LCAndroid.impact === 'function') || typeof navigator.vibrate === 'function';
    },
    pulse: function (level) {
      if (document.hidden) return;
      try {
        if (window.LCAndroid && typeof window.LCAndroid.impact === 'function') window.LCAndroid.impact(level);
        else if (navigator.vibrate) navigator.vibrate([0, 14, 30, 55][level]);
      } catch (ignored) { /* some browsers block vibration */ }
    }
  };
  // One impact per landing, independent of the number of targets hit.
  // Peak camera displacement in pixels and duration in milliseconds.
  var LANDINGS = {
    bumi: [8, 420], lesung: [6, 195], hentak: [7, 340],
    batu: [4, 180], belah: [4, 200], terkam: [5, 240], belit: [4, 240],
    pecah: [2, 105]
  };
  // what flies: by the skill's name, or by who is attacking
  var FLY = { lela: 'ball', rentaka: 'pellet', jaring: 'net', batu: 'rock', sumpit: 'bigdart', percik: 'percik', tiupan: 'gust', wail: 'wail', laskar: 'dart' }, THROW = { belalang: 'damak', lampai: 'spell', pelita: 'spark', bualang: 'wind',
    wira_sumpit: 'damak', wira_panah: 'anakpanah', wira_lastik: 'guli', wira_seligi: 'seligi', wira_tongkat: 'cahaya' };   // 'wira_': the weapons of your own hero
  // what a blow sounds like where it lands: by the hero's weapon, by skill, and by everything else that hits
  var BLOW = { badang: 'punch', kesuma: 'punch', semaun: 'slash', kancil: 'kick', belalang: 'stab', lampai: 'zap', pelita: 'zap', bualang: 'puff', rimau: 'slash',
    wira_silat: 'punch', wira_keris: 'stab', wira_parang: 'slash', wira_tombak: 'stab', wira_gada: 'punch', wira_sumpit: 'stab', wira_panah: 'stab', wira_lastik: 'hit', wira_seligi: 'stab', wira_tongkat: 'zap' },
    CLOSE = { badang: 1, kesuma: 1, semaun: 1, kancil: 1, rimau: 1, wira_silat: 1, wira_keris: 1, wira_parang: 1, wira_tombak: 1, wira_gada: 1 }, HEAVY = { badang: 1, wira_gada: 1 },
    TICKS = { hujan: 1, bulatan: 1, ribut: 1, gelap: 1, beradik: 1, kolam: 1, jambatan: 1, pusaran: 1, lesung: 1, tenun: 1 };   // these hurt again and again: fewer pieces each time
  function kindOf(h) { return h.type === 'hero' ? LC.MobaMoves.base(LC.MobaMoves.look(h, h.actT)) : h.kind; }
  var LAND = { malam: 'dingin', batu: 'crash', bumi: 'punch', sumpit: 'stab', undur: 'stab', hujan: 'stab', lada: 'sizzle', bulatan: 'sizzle', kawah: 'sizzle', langkah: 'slash', libas: 'slash', percik: 'zap', sergap: 'slash', lompat: 'kick', bayang: 'puff', buaya: 'bite',
    tumbuk: 'punch', sapu: 'kick', kunci: 'punch', tiupan: 'puff', pusaran: 'puff', ribut: 'puff', tower: 'pijar', damak: 'stab', lela: 'letup', jaring: 'ayun', rentaka: 'pantul', bedil: 'thump', claw: 'bite', wail: 'zap',
    cakar: 'slash', terkam: 'punch', sepit: 'punch', pusing: 'kick', semburan: 'puff', libasan: 'kick', sengat: 'stab', kapit: 'kick' };
  // the heroes and skills of moba-art-cast.js bring their own (their skills: MobaCast.js)
  var CAST = LC.MobaCast;
  Object.keys(CAST.heroes).forEach(function (k) { var o = CAST.heroes[k]; if (o.shot) THROW[k] = o.shot; BLOW[k] = o.blow; if (o.close) CLOSE[k] = 1; if (o.heavy) HEAVY[k] = 1; });
  function castOf(id) { return CAST.skills[id]; }
  var LOUD = [1, 1, 0.85, 0.7, 0.6, 0.5, 0.45, 0.4, 0.4];   // by rank: you first, then the others
  function ease(a, b, k) { return a + (b - a) * k; }

  LC.MobaScene = class extends Phaser.Scene {
    constructor() { super('Moba'); }

    create(data) {
      var self = this;
      this.returnTo = data && data.returnTo || ['Title'];
      this.room = data && data.room || null; this.online = !!this.room; this.mirror = null;   // with friends: moba-net.js
      this.returnTo.forEach(function (key) { self.scene.setVisible(false, key); });   // paused, but Phaser would still draw it behind the match
      LC.MobaArt.ensure(this);
      this.calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
      this.mode = 'pick';                    // pick, play or done
      this.replay = this.tape = this.clips = this.cast = null;   // what is shown after a match: MobaReplay.js
      this.paused = this.leaving = false;
      this.m = null; this.me = 0; this.watch = 0; this.roam = null; this.myId = 1;   // your hero, the one the camera follows, the free camera point and your number in the match
      this.chief = this.stand = this.free = this.picked = null; this.postViews = []; this.chiefViews = []; this.falling = [];   // for a Commander: MobaCommand.js
      this.side = 0;                         // your team
      this.arrow = null;                     // made when it is first needed, new on every visit
      this.look = { x: 800, y: 480 }; this.aiming = null;
      this.stepMs = 0; this.lines = []; this.lastSounds = []; this.lastCheer = -99; this.cheerUntil = 0; this.crowdNext = 0;
      this.ground = this.add.image(0, 0, 'moba_ground').setOrigin(0).setDepth(-10);
      this.under = LC.MobaArt.quick(this.add.graphics(), ZOOM).setDepth(-5);
      this.over = LC.MobaArt.quick(this.add.graphics(), ZOOM).setDepth(2000);
      this.sprites = []; this.shotPool = []; this.shotViews = new Map(); this.parts = []; this.rings = []; this.splats = []; this.motifs = []; this.strokes = []; this.beams = []; this.flags = []; this.view = null;
      this.buildProps();
      this.buildCrowd();
      this.buildBushes();
      this.buildWind();
      this.buildLand();
      this.buildNight();
      this.pingIms = []; this.signs = []; this.beastViews = []; this.copies = []; this.decals = new Map(); this.echoes = []; this.echoPool = []; this.movers = []; this.chains = []; this.glares = [];
      this.heroViews = []; this.towerViews = []; this.laskarViews = new Map(); this.laskarPool = [];
      this.darts = []; this.homeward = null; this.homeT = 0;   // see MobaTap.js
      this.impacts = []; this.combatFocus = null; this.focusOffset = { x: 0, y: 0 }; this.hitShakeAt = -Infinity;
      this.pieces = []; this.puffs = []; this.auraIms = []; this.auraN = 0; this.quakes = []; this.landings = []; this.lights = []; this.lightPool = []; this.scars = []; this.bows = []; this.finale = null; this.zoom = ZOOM; this.bornAt = 0; this.buildSlash();
      var cam = this.cameras.main;
      cam.setBackgroundColor('#14261f').setZoom(ZOOM).setRoundPixels(false);
      cam.fadeIn(260);
      this.onHide = function () { if (document.hidden && self.mode === 'play') { if (self.online) self.ui.letGo(); else self.ui.openMenu(); } };
      document.addEventListener('visibilitychange', this.onHide);
      this.events.once('shutdown', function () {
        document.removeEventListener('visibilitychange', self.onHide);
        self.returnTo.forEach(function (key) { self.scene.setVisible(true, key); });
        LC.Audio.setBattle(false); LC.MobaMusic.close();
        self.scene.stop('MobaUI');
        self.stopHome(); self.darts = [];
        self.shotViews.clear(); self.laskarViews.clear(); self.decals.clear();
        self.bushes = []; self.beastViews = []; self.copies = []; self.echoes = []; self.echoPool = []; self.movers = []; self.chains = []; self.glares = [];
        self.heroViews = []; self.towerViews = []; self.laskarPool = []; self.shotPool = []; self.fans = []; self.fires = []; self.parts = []; self.rings = []; self.splats = []; self.motifs = []; self.strokes = []; self.beams = []; self.flags = []; self.tufts = []; self.crownPool = []; self.pieces = []; self.puffs = []; self.quakes = []; self.finale = null;
        self.hfSparks = self.hfSquash = self.arrow = self.greyFx = null; self.bits = []; self.blooms = []; self.flares = [];
        self.m = null; self.room = self.mirror = null; self.replay = self.tape = self.clips = null;
        LC.ArenaLobby.reset();
      });
      LC.Audio.init();
      this.scene.bringToTop('Moba');
      this.scene.launch('MobaUI');
      this.scene.bringToTop('MobaUI');
      this.ui = this.scene.get('MobaUI');
    }

    // ------------------------------------------------------------------ the still things
    frame(x, y, name) {
      return this.add.image(x, y, 'moba', name).setOrigin(0.5, LC.MobaArt.anchor[name] || 0.5).setDepth(y);
    }
    buildProps() {
      var self = this;
      M.pillars.forEach(function (p) { self.frame(p[0] + p[2] / 2, p[1] + p[3], 'pillar'); });
      LC.MobaArt.banners.forEach(function (b) { self.flags.push(self.frame(b[0], b[1], 'banner' + b[2]).setData('key', 'banner' + b[2])); });
      this.fires = LC.MobaArt.torches.map(function (t, i) {
        self.frame(t[0], t[1], 'torch');
        return self.add.image(t[0], t[1] - 25, 'glow').setScale(0.9).setTint(0xffa94e).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD).setDepth(1500).setData('n', i);
      });
    }
    buildCrowd() {
      var fans = this.fans = [], self = this, n = LC.Art.arenaSpectators, k = 0;
      function seat(x, y, kind, flip) {
        var look = (k * 5 + 3) % (kind === 'back' ? LC.MobaArt.backs : n), back = kind === 'back';
        if (++k % 11 === 0) return;           // an empty seat here and there
        var im = back ? self.add.image(x, y, 'moba', 'back' + look + '_0') : self.add.image(x, y, 'arena_villager_' + look + '_0');
        im.setOrigin(0.5, 1).setScale(0.8).setDepth(y).setFlipX(!!flip);
        fans.push({ im: im, back: back, look: look, y: y, phase: k * 7, pose: 0 });
      }
      M.stands.forEach(function (w) {
        var i, j, flat = w[2] > w[3], low = w[1] > 480, left = w[0] < 800;
        if (flat) for (i = 0; i < 2; i++) for (j = 0; j < 7; j++) seat(w[0] + 8 + j * 12 + i * 3, w[1] + 14 + i * 15, low ? 'back' : 'front', j % 3 === 1);
        else for (i = 0; i < 2; i++) for (j = 0; j < Math.floor((w[3] - 4) / 14); j++) seat(w[0] + 9 + i * 14, w[1] + 15 + j * 14, 'side', !left);
      });
    }
    updateCrowd(time) {
      if (!LC.Display.preset().flicker || time < this.crowdNext) return;   // on Low they sit still
      var v = this.view, C = M.court;
      if (v.x > C.x + C.w + 40 || v.x + v.w < C.x - 40) return;
      this.crowdNext = time + 95;
      var cheering = time < this.cheerUntil;
      this.fans.forEach(function (f) {
        var p = (Math.floor(time / (cheering ? 150 : 235)) + f.phase) % (cheering ? 9 : 19);
        var pose = time < f.calls ? Math.floor(time / 130) % 2 ? 2 : 3 : cheering ? (p < 3 ? 2 : p < 5 ? 3 : p < 8 ? 1 : 0) : (p === 0 || p === 2 ? 1 : p === 8 && f.phase % 3 === 0 ? 3 : 0);
        if (pose === f.pose) return;
        f.pose = pose;
        f.im.setY(f.y - (pose === 2 ? 2 : pose === 3 ? 1 : 0));
        if (f.back) f.im.setFrame('back' + f.look + '_' + (pose >= 2 ? 1 : 0)); else f.im.setTexture('arena_villager_' + f.look + '_' + pose);
      });
    }
    cheer(far) {
      this.cheerUntil = this.time.now + 1700;
      if (!far && this.time.now - this.lastCheer < 4000) return;
      this.lastCheer = this.time.now;
      this.say('cheer', 8, 0, 0, true);
    }

    // ------------------------------------------------------------------ a match
    // online: { me, mirror }. A guest shows the mirror, the host runs the match. leaders: the two Commanders, [River's, Rimba's]. lead: the team whose Commander you are
    startMatch(heroes, seed, level, online, leaders, lead) {
      this.clearViews(); this.replay = null;
      this.mirror = online && online.mirror || null;
      this.cast = JSON.parse(JSON.stringify({ seed: seed, heroes: heroes, leaders: leaders || [] }));   // for the replay: moba-replay.js
      this.m = this.mirror ? this.mirror.m : S.create({ seed: seed, heroes: heroes, leaders: leaders });
      this.clips = null; this.tape = this.mirror ? null : new LC.MobaReplay.Tape(this.m, heroes.map(function (h, i) { return h.bot ? 0 : i + 1; }).filter(Boolean));
      this.me = this.watch = online ? online.me : 0; this.roam = null; this.myId = this.me + 1; this.orders = [null, null];
      if (this.room && !this.mirror) this.room.begin(this.m);
      this.putingReady(this.m); LC.MobaArt.wira.keep(this, 'match', LC.MobaMoves.kinds(this.m.heroes));
      LC.MobaArt.auraClear(this, this.auraIms.concat(this.ui.auraP || []));
      if (lead >= 0) this.takeCommand(lead); else this.side = this.own().team;
      this.ui.setKeys();
      this.level = level || 'normal';
      this.inputs = []; this.acc = 0; this.eventId = 0; this.ui.newMurai(); this.ui.hideShouts(); this.mode = 'play'; this.paused = false; this.aiming = null; this.bornAt = this.time.now;
      this.buildViews();
      var h = this.own();
      if (!this.chief) { this.look.x = h.x; this.look.y = h.y; }
      this.grey(false);
      this.stage = 0; this.beatAt = this.clashAt = 0; this.calls = {}; this.callAt = -99; this.swung = 0;
      LC.Audio.setBattle(true);
      this.playEvents();
    }
    buildViews() {   // everybody and everything in this match. For a replay it is done again
      var self = this;
      this.heroViews = this.m.heroes.map(function (h) {
        var v = { h: h, x: h.x, y: h.y, px: h.x, py: h.y, rx: h.x, ry: h.y, flip: h.team === 1, hurtT: 0, hold: 0, key: '', slot: 0, lift: 0, tag: h.id - 1 };
        var stand = (LC.MobaMoves.mate(h) || h.kind) + '_stand0'; v.spr = self.add.image(h.x, h.y, 'moba', stand).setOrigin(0.5, LC.MobaArt.anchor[stand]);
        v.mark = self.add.image(h.x, h.y, 'moba', 'chain').setVisible(false).setScale(0.8);
        return v;
      });
      this.towerViews = this.m.towers.map(function (t) {
        var k = 'tower' + t.team + '_' + t.tier, v = { t: t, key: k, state: 0, glow0: t.tier === 'core' ? 1.6 : t.tier === 'inner' ? 1.25 : 1.1 };
        v.spr = self.add.image(t.x, t.y + 5, 'moba', k + '0').setOrigin(0.5, LC.MobaArt.anchor[k + '0']).setDepth(t.y + 4);
        v.glow = self.add.image(t.x, t.y - self.lampOf(t), 'glow').setScale(v.glow0).setTint(D.teams[t.team].color).setAlpha(0.45).setBlendMode(Phaser.BlendModes.ADD).setDepth(1500);
        self.armTower(v);
        return v;
      });
      this.buildPosts(); this.buildArmour(); this.buildMenders();
      this.buildBeasts();
    }
    clearViews() {
      this.clearLights(); this.clearFalls(); this.clearPosts(); this.clearFood(); this.clearCrowd(); this.clearArmour(); this.clearMenders(); this.clearDarts(); this.clearCast(); this.clearSlash();
      this.heroViews.forEach(function (v) { v.spr.destroy(); v.mark.destroy(); });
      this.towerViews.forEach(function (v) { v.spr.destroy(); v.glow.destroy(); if (v.arm) { v.arm.destroy(); v.stone.destroy(); } });
      this.beastViews.forEach(function (v) { v.spr.destroy(); if (v.halo) v.halo.destroy(); this.dropClub(v); }, this); this.pingIms.forEach(function (im) { im.setVisible(false); });
      this.decals.forEach(function (d) { d.ims.forEach(function (im) { im.destroy(); }); }); this.decals.clear(); this.copies.length = 0;
      this.echoes.forEach(function (e) { e.im.setVisible(false); this.echoPool.push(e.im); }, this); this.echoes.length = 0;
      this.heroViews = []; this.towerViews = []; this.beastViews = [];
      this.laskarViews.forEach(function (v) { v.spr.setVisible(false); this.dropClub(v); this.laskarPool.push(v); }, this); this.laskarViews.clear();
      this.shotViews.forEach(function (v) { v.spr.setVisible(false); this.shotPool.push(v); }, this); this.shotViews.clear();
      this.parts.length = this.rings.length = this.motifs.length = this.strokes.length = this.beams.length = 0;
      this.impacts.length = 0; this.combatFocus = null; this.focusOffset.x = this.focusOffset.y = 0; this.hitShakeAt = -Infinity;
      this.splats.forEach(function (s) { s.im.destroy(); }); this.splats.length = 0;
      if (this.hfSparks) this.hfSparks.splice(0).forEach(function (k) { k.r.destroy(); });
      this.hfSquash = null;
    }
    toPick() {
      this.endReel(true); this.clearViews(); this.clips = this.tape = null;
      this.m = null; this.mode = 'pick'; this.paused = false; this.aiming = null;
      this.grey(false);
      LC.Audio.setBattle(false);
    }
    leave() {
      if (this.leaving) return;
      this.leaving = true;
      LC.Audio.tap('arenaBack');
      var self = this;
      this.paused = true;
      this.cameras.main.fadeOut(160);
      this.ui.cameras.main.fadeOut(160);
      this.time.delayedCall(180, function () {
        self.returnTo.forEach(function (key) { self.scene.resume(key); });
        self.scene.stop('Moba');
      });
    }

    // ------------------------------------------------------------------ every frame
    update(time, delta) {
      var dt = Math.min(delta, 250) / 1000, m = this.m;
      if (this.mode === 'play' && m && !this.paused) {
        this.acc += dt;
        for (var n = 0; this.acc >= STEP && n < 5 && m.phase === 'play'; n++) {
          var t0 = performance.now();
          if (this.mirror) this.room.step(this.chief ? this.ui.takeOrder() : this.ui.takeInput(), this.roam ? LC.MobaWire.ROAM : this.watch);
          else {
            if (this.chief) this.orders[this.side] = this.ui.takeOrder(); else this.inputs[this.me] = this.ui.takeInput();
            if (this.room) this.room.before(m, this.inputs, this.orders);
            B.fill(m, this.inputs, this.level);
            LC.MobaCommand.fill(m, this.orders, this.level);
            S.step(m, this.inputs, STEP, this.orders);
            if (this.room) this.room.after(m);
            this.tape.after();
          }
          if (this.mode !== 'play') break;   // the room has closed
          this.stepMs = ease(this.stepMs || 0.3, performance.now() - t0, 0.02);
          this.acc -= STEP;
          this.sync();
          this.playEvents();
        }
        if (this.acc >= STEP) this.acc = 0;     // too slow to keep up: let time slip instead of piling up
        if (m.phase === 'done' && this.mode === 'play') { this.mode = 'done'; this.finish(); }
      }
      if (LC.HitFeel) LC.HitFeel.update(this, dt);
      if (this.finale) this.stepFinale(dt);
      if (this.replay) this.stepReel(dt);
      this.moveCamera(dt, time);
      this.render(this.paused || !this.m ? 1 : Math.min(1, this.acc / STEP), dt, time);
      this.wind(time);
      this.stepWater(time);   // last, so that the mirror shows everybody where they are now
      this.updateCrowd(time);
      this.wayHome();
      this.flushSounds(time);
      LC.MobaMusic.tick(this.songStage(), this.paused && !this.online || this.mode === 'done' ? 'hush' : this.mode === 'play' && m && !this.chief && this.own().hp <= 0 ? 'far' : '');
      if (this.ui.sys.isActive()) this.ui.tick(time, delta);
    }
    finish() {
      LC.Audio.setBattle(false);
      this.grey(false);
      if (this.tape) { this.clips = this.tape.clips(); this.tape = null; if (this.room) this.room.showClips(this.clips); }
      var won = this.m.winner === this.side, show = this.startFinale(won);   // first everyone watches the Tiang Seri come down
      if (!show) { this.say(won ? 'win' : 'lose', 0, 0, 0, true); if (won) this.cheer(true); }
      this.ui.cueMurai(show ? 'core_crack' : won ? 'win' : 'lose');
      this.ui.showResult(show);
    }
    sync() {   // after each step: remember where everything was and is
      var m = this.m, self = this;
      this.heroViews.forEach(function (v) {
        v.px = v.x; v.py = v.y; v.x = v.h.x; v.y = v.h.y; v.shWas = v.sh || 0; v.sh = v.h.shield;
        if (Math.abs(v.x - v.px) + Math.abs(v.y - v.py) > 60) { v.px = v.x; v.py = v.y; }
      });
      m.laskar.forEach(function (l) {
        var v = self.laskarViews.get(l.id);
        if (!v) {
          v = self.laskarPool.pop() || { spr: self.add.image(0, 0, 'moba', 'laskar0_spear_walk0') };
          v.l = l; v.x = l.x; v.y = l.y; v.reelT = v.tossT = 0; v.fly = null; v.spr.setRotation(0); v.hurt = -99; v.hp = l.hp; v.key = ''; v.hurtT = 0;
          v.giant = l.kind === 'giant'; v.tank = l.kind === 'tank'; v.fist = 0;
          v.spr.setTexture(v.giant ? 'dune_giant_0' : 'moba', v.giant ? undefined : 'laskar0_spear_walk0').setVisible(true).clearTint().setScale(v.giant ? 0.6 : 1).setAlpha(1);
          if (v.giant) v.spr.setOrigin(0.5, 0.97);
          self.laskarViews.set(l.id, v);
        }
        v.px = v.x; v.py = v.y; v.x = l.x; v.y = l.y; v.seen = m.n;
        if (l.hp < v.hp) { v.hurt = m.t; v.hp = l.hp; }
        if (l.act === 'attack' && l.kind === 'spear' && l.actT > 0.17 && !(v.actWas > 0.17)) self.clash(l);
        v.actWas = l.act === 'attack' ? l.actT : 0;
      });
      if (!this.replay) this.listen(m);
      this.laskarViews.forEach(function (v, id) {
        if (v.seen === m.n) return;
        self.laskarViews.delete(id);
        v.spr.setVisible(false); self.dropClub(v); self.laskarPool.push(v);
        if (self.sees(v.x, v.y, 10)) self.burst(v.x, v.y - (v.giant ? 24 : v.tank ? 15 : 8), v.giant ? 30 : v.tank ? 14 : 6, [0xfff0c8, v.l.team ? 0xff9276 : 0x79e6da], 40);
      });
      m.shots.forEach(function (s) {
        var v = self.shotViews.get(s.id);
        if (!v) {
          v = self.shotPool.pop() || { spr: self.add.image(0, 0, 'moba', 'dart') };
          var by = S.find(m, s.by), art = castOf(s.kind), k = s.kind === 'attack' ? self.throwOf(by, s) : s.kind === 'tower' ? 'bolt' + s.team : art && art.fly || (s.kind === 'laskar' && by && by.kind === 'panah' ? 'laskar_panah' + s.team : FLY[s.kind]) || 'dart', gun = by && by.type === 'hero' && CAST.heroes[by.kind] && CAST.heroes[by.kind].muzzle && (s.kind === 'attack' || art && art.gun);
          if (s.kind === 'attack') self.say(by && by.type === 'hero' && /^(damak|racun|anakpanah|guli|seligi)$/.test(k) ? 'dart' : k === 'peluru' ? 'das' : 'spell', s.by === self.myId ? 1 : 4, s.x, s.y); else if (k.lastIndexOf('laskar_', 0) === 0) { if (self.time.now >= (self.bowAt || 0)) { self.bowAt = self.time.now + 160; self.say('busur', 7, s.x, s.y); } } else if (s.kind === 'wail') self.say('wailing', 4, s.x, s.y);
          v.lift = by && by.type === 'tower' ? self.lampOf(by) : k === 'rock' ? 16 : 14; v.high = gun ? 12 : by && (by.kind === 'belalang' || s.kind === 'attack' && by.type === 'hero' && by.mix) ? self.mouthOf(by, s.kind) : 0; if (v.high) { v.lift = v.high; v.x0 = s.x; v.y0 = s.y; } v.lift0 = v.lift; v.drawn = false; v.tx = undefined; v.flown = 0;
          v.x = s.x; v.y = s.y; v.kind = k; v.spin = k === 'rock' || k === 'net' ? 11 : art && art.spin || 0; v.chain = !!(art && art.chain); v.by = s.by; v.wake = art && art.wake; v.upright = !!(art && art.upright); v.spr.setFlipX(false);
          self.postShot(s, v);
          self.launch(v, s, by, 0);
          v.spr.setFrame(k).setOrigin(0.5).setScale(s.big ? 1.9 : k === 'dart' && s.kind === 'laskar' ? 0.6 : s.kind === 'damak' ? 0.8 : 1).setRotation(0).setVisible(true)
            .setAlpha(s.team === self.side && s.by !== self.myId && s.kind !== 'attack' && s.kind !== 'tower' && !LC.MobaCommand.isPost(s.by) && !LC.MobaCommand.isGuard(s.by) ? 0.55 : 1);
          self.shotViews.set(s.id, v);
          if (s.hits > 1) self.volley(s);
        }
        v.px = v.x; v.py = v.y; v.x = s.x; v.y = s.y; v.seen = m.n;
        var tx = s.line ? s.tx : s.tx - s.x, ty = s.line ? s.ty : s.ty - s.y, left = s.line ? 99 : Math.hypot(tx, ty);
        if (v.kind.slice(0, 4) === 'bolt' || v.kind === 'pellet') v.lift = Math.max(12, Math.min(v.lift, 12 + left * 0.5));
        if (v.high && !s.line) v.lift = 14 + (v.high - 14) * Math.min(1, left / 60);   // from his mouth down to where it hits
        if (v.upright) v.spr.setFlipX(tx < 0).setOrigin(0.5, 0.6); else if (!v.spin) v.spr.setRotation(Math.atan2(ty, tx));   // a wave stands, wherever it goes
        if (v.wake && self.sees(s.x, s.y, 30)) v.wake.call(self, v, s);
      });
      this.shotViews.forEach(function (v, id) { if (v.seen === m.n) return; self.shotViews.delete(id); v.spr.setVisible(false); self.shotPool.push(v); });
      this.syncPosts();
      this.syncBeasts();
      this.syncDecals();
      this.towerViews.forEach(function (v) {
        var state = v.t.hp <= 0 ? 2 : v.t.hp < v.t.max / 2 ? 1 : 0;
        if (state === v.state) return;
        v.state = state;
        if (state === 2 && self.topple(v)) return;
        v.spr.setFrame(v.key + state); v.glow.setVisible(state < 2);
      });
    }

    throwOf(by, s) { var like = LC.MobaMoves.base(LC.MobaMoves.mate(by) || by.kind), k = s.big && /^(belalang|wira_sumpit)$/.test(like) ? 'bigdart' : THROW[like] || 'dart'; return k === 'damak' && this.venom(by) ? 'racun' : k; }

    // ------------------------------------------------------------------ camera
    moveCamera(dt, time) {
      var cam = this.cameras.main, x, y;
      if (this.mode === 'play' && this.m && !this.replay && !this.chief && !this.finale) this.ui.cameraPC(dt);
      if (this.replay) this.lookAtReel(dt);
      else if (this.finale) this.finaleLook();
      else if (this.chief) this.freeLook(dt);
      else if (this.m && this.roam) { x = this.roam.x; y = this.roam.y; }
      else if (this.m) { var v = this.heroViews[this.watch], a = this.paused ? 1 : Math.min(1, this.acc / STEP); x = ease(v.px, v.x, a); y = ease(v.py, v.y, a) - 8; }
      else { x = 800 + Math.sin(time / 9000) * 330; y = 480 + Math.sin(time / 6100) * 170; }
      if (this.m && !this.finale && !this.chief && !this.roam && !this.replay) { this.lookAtFight(x, y, dt, time); x += this.focusOffset.x; y += this.focusOffset.y; }
      if (!this.finale && !this.replay && !(this.m && this.chief)) {
        var far = Math.hypot(x - this.look.x, y - this.look.y), k = far > 320 ? 1 : 1 - Math.exp(-dt * (this.m ? 14 : 3));
        this.look.x = ease(this.look.x, x, k); this.look.y = ease(this.look.y, y, k);
      }
      var Z = this.zoom, w = cam.width / Z, h = cam.height / Z;
      if (cam.zoom !== Z) cam.setZoom(Z);
      var cx = Math.max(w / 2, Math.min(M.w - w / 2, this.look.x)), cy = Math.max(h / 2, Math.min(M.h - h / 2, this.look.y));
      cx = Math.round(cx * Z) / Z; cy = Math.round(cy * Z) / Z;
      cam.setScroll(cx - cam.width / 2, cy - cam.height / 2);
      this.view = { x: cx - w / 2, y: cy - h / 2, w: w, h: h };
    }
    // Free camera for PC heroes and for looking around while knocked out.
    roamTo(x, y) { var v = this.view; this.roam = { x: Math.max(v.w / 2, Math.min(M.w - v.w / 2, x)), y: Math.max(v.h / 2, Math.min(M.h - v.h / 2, y)) }; }
    roamBy(dx, dy) { var v = this.view, f = this.roam || { x: v.x + v.w / 2, y: v.y + v.h / 2 }; this.roamTo(f.x + dx, f.y + dy); }
    // in a fight the camera leans a little toward the one you fight, and comes back when it is over
    lookAtFight(x, y, dt, time) {
      var f = this.combatFocus, u = f && time < f.until ? S.find(this.m, f.target) : null, ox = 0, oy = 0, part;
      if (u && u.hp > 0 && (u.type !== 'hero' || u.seen) && this.watch === this.me && this.own().hp > 0 && !this.calm) {   // never toward someone you cannot see
        part = u.type === 'laskar' ? 0.12 : 0.28;
        ox = Math.max(-36, Math.min(36, (u.x - x) * part)); oy = Math.max(-24, Math.min(24, (u.y - y) * part));
      }
      part = 1 - Math.exp(-dt * (u ? 5 : 3)); this.focusOffset.x = ease(this.focusOffset.x, ox, part); this.focusOffset.y = ease(this.focusOffset.y, oy, part);
    }
    // whom it leans to. A hero comes before a laskar or a monster, and the one you strike before the one who strikes you, so that it does not swing about in a crowd
    focusOn(u, mine) {
      var f = this.combatFocus, now = this.time.now, was = f && now < f.until && f.target !== u.id ? S.find(this.m, f.target) : null, worth = (u.type === 'hero' ? 2 : 0) + (mine ? 1 : 0);
      if (was && was.hp > 0 && f.worth >= worth) return;
      this.combatFocus = { target: u.id, worth: worth, until: now + 1400 };
    }
    sees(x, y, room) { var v = this.view, r = room || 0; return !!v && x > v.x - r && x < v.x + v.w + r && y > v.y - r && y < v.y + v.h + r; }
    toScreen(x, y) { return { x: (x - this.view.x) * this.zoom, y: (y - this.view.y) * this.zoom }; }
    toWorld(x, y) { return { x: this.view.x + x / this.zoom, y: this.view.y + y / this.zoom }; }
    grey(on, soft) {   // the world fades to grey while you are knocked out. soft: only a little, while you look around or watch a teammate
      var cam = this.cameras.main;
      if (!!this.greyFx === !!on) { if (this.greyFx && this.greySoft !== !!soft) { this.greySoft = !!soft; this.greyFx.reset(); this.greyFx.saturate(soft ? -0.35 : -0.75); this.greyFx.brightness(soft ? 0.95 : 0.8, true); } return; }
      this.greySoft = false;
      if (on && cam.postFX && this.game.renderer.type === Phaser.WEBGL) { this.greyFx = cam.postFX.addColorMatrix(); this.greyFx.saturate(-0.75); this.greyFx.brightness(0.8, true); }
      else if (this.greyFx) { cam.postFX.remove(this.greyFx); this.greyFx = null; }
    }

    // ------------------------------------------------------------------ drawing
    render(a, dt, time) {
      var g = this.under, o = this.over, m = this.m, self = this, me = m && this.own(), flick = LC.Display.preset().flicker;
      g.clear(); o.clear(); this.auraN = 0;
      this.stepNight(g, time);
      this.fires.forEach(function (f, i) { if (flick) f.setAlpha(0.42 + self.dark * 0.25 + Math.sin(time / 90 + i * 2.1) * 0.06 + Math.sin(time / 37 + i) * 0.04); });
      if (!m) { this.auraRest(); return; }
      this.towerViews.forEach(function (v, i) { if (flick && v.state < 2) v.glow.setAlpha((v.state ? 0.22 : 0.4) + self.dark * 0.15 + Math.sin(time / 260 + i) * 0.06 + (v.state ? Math.sin(time / 47 + i) * 0.08 : 0)); });
      this.drawLand(g, dt, time);
      this.drawTowers(g, o, dt, time);
      this.drawPosts(g, o, dt, time);
      this.drawFalls(g, o, dt, time);
      this.drawArmour(g, o, dt, time);
      this.drawMenders(g, dt, time);
      // enemy towers whose reach you are near
      m.towers.forEach(function (t) {
        var R = LC.MobaCommand.range(t);
        if (t.team === self.side || t.hp <= 0 || me.hp <= 0 || S.dist(me, t) > R + 34) return;
        var on = t.target === me.id && S.dist(me, t) <= R;
        g.fillStyle(on ? 0xff3b30 : 0xff9276, on ? 0.16 : 0.07).fillCircle(t.x, t.y, R);
        g.lineStyle(on ? 2 : 1.2, on ? 0xff3b30 : 0xffb49c, on ? 0.95 : 0.7).strokeCircle(t.x, t.y, R);
      });
      this.drawLit(g, time);
      this.drawPings(g, time);
      if (!this.finale) this.drawZones(g, m);
      this.drawDecals(g, a, time);
      this.drawQuakes(g, dt);
      if (this.aiming && me.hp > 0) this.drawAim(g, me);
      // shadows and rings on the ground
      this.laskarViews.forEach(function (v) {
        v.rx = ease(v.px, v.x, a); v.ry = ease(v.py, v.y, a);
        var on = self.sees(v.rx, v.ry, v.giant ? 60 : 30), l = v.l, spr = v.spr, key;
        spr.setVisible(on);
        if (!on) { if (v.club) v.club.setVisible(false); return; }
        if (v.giant) {   // the beaten Gergasi, walking for one side: its ring and mark say whose
          var T = D.teams[l.team];
          g.fillStyle(0x1a1520, 0.34).fillEllipse(v.rx, v.ry + 1, 46, 15); g.lineStyle(2.4, T.color, 0.95).strokeEllipse(v.rx, v.ry + 1, 54, 20);
          self.drawGiant(g, o, v, l, 0.6, dt, time, 1); self.fade(v, dt);
          return;
        }
        if (v.tank) { self.drawTank(g, o, v, dt); return; }
        g.fillStyle(0x1a1520, 0.3).fillEllipse(v.rx, v.ry + 1, 13, 5);
        var wind = D.laskar[l.kind].wind || 0.18, n = l.act === 'attack' ? (l.actT < wind - 0.03 ? 0 : l.actT < wind + 0.14 ? 1 : 2) : l.act === 'walk' ? Math.floor(l.actT * 8 + l.id) % 4 : Math.floor(time / 520 + l.id * 0.37) % 2;
        key = 'laskar' + l.team + '_' + l.kind + '_' + (l.act === 'attack' || l.act === 'walk' ? l.act : 'stand') + n;
        if (key !== v.key) { v.key = key; spr.setFrame(key).setOrigin(0.5, LC.MobaArt.anchor[key]); }
        spr.setPosition(v.rx, v.ry + 2 - (self.finale ? self.joy(l) : 0)).setDepth(v.ry).setFlipX(l.fx < 0);
        self.fade(v, dt);
      });
      this.heroViews.forEach(function (v) {
        var h = v.h, spr = v.spr;
        v.rx = ease(v.px, v.x, a); v.ry = ease(v.py, v.y, a);
        var on = self.sees(v.rx, v.ry, 40) && (h.seen || h.team === self.side || h.hp <= 0);   // an enemy in a bush is not there at all
        v.on = on;
        spr.setVisible(on); v.mark.setVisible(on && !v.fly && !!S.effect(h, 'stun'));
        var tiger = !!S.tiger(h);
        if (!tiger) v.tigerAt = undefined; else if (v.tigerAt === undefined) v.tigerAt = self.m.t;   // since when
        if (!on) { v.cat = tiger; return; }
        var T = D.teams[h.team], mine = h.id === me.id, y = v.ry;
        if (h.hp > 0 && !(v.gone > 0.5)) {
          g.fillStyle(0x1a1520, 0.34).fillEllipse(v.rx, y + 1, tiger ? 36 : 22, tiger ? 10 : 8);
          g.lineStyle(mine ? 2.4 : 1.8, mine ? 0xffd694 : T.color, 0.95).strokeEllipse(v.rx, y + 1, tiger ? 42 : 26, tiger ? 15 : 11);
          g.fillStyle(T.color, 1);
          if (h.team) g.fillCircle(v.rx, y + 7, 2.4); else g.fillTriangle(v.rx - 3, y + 7, v.rx, y + 4, v.rx + 3, y + 7).fillTriangle(v.rx - 3, y + 7, v.rx, y + 10, v.rx + 3, y + 7);
          if (S.effect(h, 'slow')) g.lineStyle(1.5, 0x9fc4ff, 0.8).strokeEllipse(v.rx, y + 1, 32, 14);
          if (self.ui.lock === h.id) g.lineStyle(2, 0xffd166, 1).strokeEllipse(v.rx, y + 1, 36, 17);
        }
        if (Math.abs(h.fx) > 0.15) v.flip = h.fx < 0;
        if (h.act === 'attack' || h.act === 'cast' || h.act === 'ult') { if (Math.abs(h.fx) > 0.02) v.flip = h.fx < 0; }
        var balik = !self.finale && h.hp > 0 && h.recall > 0;
        if (balik || v.bridge && v.bridge.gift) self.balikLight(g, o, v, balik);
        else self.auraOf(g, o, v, time);
        self.count(v);
        var was = v.fx0 === undefined ? 0 : Math.hypot(v.rx - v.fx0, v.ry - v.fy0); v.fx0 = v.rx; v.fy0 = v.ry; v.far = ((v.far || 0) + Math.min(12, was)) % 100000;   // the feet turn as fast as the ground goes by
        v.mx = (v.x - v.px) / D.step; v.my = (v.y - v.py) / D.step;
        if (time >= v.hold) { var key = self.frameOf(h, v); if (key !== v.key) { v.key = key; spr.setFrame(key); } }
        var air = h.dash && h.dash.over ? Math.sin(Math.PI * Math.max(0, Math.min(1, 1 - h.dash.left / 0.3))) * 24 + (M.blocked(h.x, h.y, 2) ? 16 : 0) : 0;   // a leap goes up and over, and higher over the trees
        var great = h.act === 'ult' && S.spec(h).skills[2].id === 'bumi';
        if (great) air = self.leapUp(h);
        if (self.finale) air = self.joy(h);
        v.lift = ease(v.lift, air, Math.min(1, dt * (great ? 60 : 28)));
        var lean = h.hp > 0 && !self.finale ? self.blow(o, v) : 0;
        spr.setDepth(y + (mine ? 0.6 : 0.2) + (v.lift > 3 && h.dash ? 80 : 0))   // in the air he is in front of the people in the stands
          .setAlpha(h.hp <= 0 ? h.actT > 2.4 ? Math.max(0, 1 - (h.actT - 2.4) * 2) : 1 : h.team === self.side && !h.seen ? 0.55 : 1);   // see-through while the enemy cannot see you
        self.move(g, o, v, y, v.lift, lean, dt);
        if (v.bridge) self.bridgeBody(v);
        else if (balik && !self.calm) self.balikLift(v);
        self.marks(g, o, v, time, dt); self.castMarks(g, o, v, time); self.moreMarks(g, o, v, time); self.lastMarks(g, o, v, time);
        if (mine && !balik && !self.finale && !self.replay) self.ringAtFeet(o, v, time, dt);
        if (h.hp > 0) v.sat = false;
        else if (h.actT > 0.22) { if (!v.sat) { v.sat = true; if (h.actT < 0.6) self.puffsAt(v.rx, y + 1, 5, 26, 7, 0.5, 0.5); } if (spr.alpha > 0) self.dizzy(o, v, time); }
        if (v.mark.visible) v.mark.setPosition(v.rx + Math.sin(time / 130) * 3, y - LC.MobaMoves.tall(h) - 8 - self.crownRoom(h)).setDepth(1600);
        if (h.shield > 0) o.lineStyle(2, 0xdfe9ff, 0.55 + Math.sin(time / 90) * 0.15).strokeEllipse(v.rx, y - (tiger ? 17 : 14), tiger ? 60 : 30, tiger ? 44 : 38);
        if (S.effect(h, 'burn') && Math.random() < 0.25) self.part(v.rx + (Math.random() - 0.5) * 12, y - 12 - Math.random() * 12, 0, -20, 0, 0.4, 0xff7a3c, 1);
        self.fade(v, dt);
      });
      this.auraRest();
      this.drawBeasts(g, o, a, dt, time);
      this.drawBushes(dt, time);
      this.drawEchoes(dt);
      this.shotViews.forEach(function (v) {
        v.rx = ease(v.px, v.x, a); v.ry = ease(v.py, v.y, a);
        v.spr.setPosition(v.rx, v.ry - v.lift).setDepth(v.ry + 20);
        if (v.spin) v.spr.rotation += dt * v.spin;
        var inside = v.high && Math.hypot(v.rx - v.x0, v.ry - v.y0) < 26;   // still in the blowpipe
        v.spr.setVisible(!inside);
        if (!inside && self.sees(v.rx, v.ry, 40)) self.trail(o, v); else v.drawn = false;
      });
      this.drawDarts(o, dt); this.castFrame(o, dt);
      this.laneArrow(me, time);
      this.drawLandings(g, dt);
      this.drawBridge(g, o, dt);
      this.drawFight(g, o, dt);
      this.slashFrame(g, dt);
      this.drawParts(o, dt);
    }
    fade(v, dt) {   // the white flash of a hit
      if (v.reelT > 0) this.reel(v, dt);
      if (!v.h) this.airborne(v, dt);   // a hero already is: see move
      if (v.hurtT > 0 && (v.hurtT -= dt) <= 0) v.spr.clearTint();
    }
    laneArrow(me, time) {   // for the first half minute, an arrow at your feet shows the way to your lane
      var show = this.m.t < 30 && me.hp > 0 && this.watch === this.me && !this.finale, lane = D.jobs[me.job].lane;
      if (lane < 0) lane = 1;
      if (!this.arrow) this.arrow = this.add.image(0, 0, 'moba', 'arrow').setScale(0.8);
      var goal = M.lanePoint(lane, M.laneLen[lane] * 0.42), v = this.heroViews[this.me], far = Math.hypot(goal.x - me.x, goal.y - me.y) > 110;
      this.arrow.setVisible(show && far);
      if (!show || !far) return;
      var w = M.steer(me.x, me.y, goal.x, goal.y), r = 27 + Math.sin(time / 160) * 3;
      this.arrow.setPosition(v.rx + w.x * r, v.ry + w.y * r * 0.8).setRotation(Math.atan2(w.y, w.x)).setDepth(v.ry - 1);
    }
    drawZones(g, m) {
      var self = this, time = this.time.now;
      m.zones.forEach(function (z) {
        var line = z.shape === 'line', half = z.len / 2;
        if (z.copy || !self.sees(z.x + z.ax * half, z.y + z.ay * half, z.r + half)) return;
        var foe = z.team !== self.side, mine = z.by === self.myId, k = foe || mine ? 1 : 0.5, c = foe ? 0xff4a3c : 0xbff5ec;
        if (z.wait > 0) {   // the exact area, filling up until it lands
          var f = z.full ? 1 - z.wait / z.full : 1;
          if (line) {
            g.fillStyle(c, 0.15 * k).fillPoints(self.band(z.x, z.y, z.ax, z.ay, z.len, z.r), true); g.fillStyle(c, 0.26 * k).fillPoints(self.band(z.x, z.y, z.ax, z.ay, z.len * f, z.r), true);
            g.lineStyle(2, c, 0.95 * k).strokePoints(self.band(z.x, z.y, z.ax, z.ay, z.len, z.r), true);
            return;
          }
          g.fillStyle(c, 0.15 * k).fillCircle(z.x, z.y, z.r); g.fillStyle(c, 0.26 * k).fillCircle(z.x, z.y, z.r * f);
          g.lineStyle(2, c, 0.95 * k).strokeCircle(z.x, z.y, z.r);
          return;
        }
        var art = castOf(z.kind);
        if (art && art.lies && art.lies.call(self, g, z, k, foe, time)) return;
        if (z.trap) {
          g.fillStyle(foe ? 0xff4a3c : 0x5fa04a, 0.16 * k).fillCircle(z.x, z.y, z.r); g.lineStyle(1.4, c, 0.8 * k).strokeCircle(z.x, z.y, z.r);
          for (var i = 0; i < 9; i++) { var a = i * 2.4, q = 5 + i * 2, x = z.x + Math.cos(a) * q, y = z.y + Math.sin(a) * q * 0.8; g.fillStyle(0x2f5f30, k).fillTriangle(x - 3, y + 2, x, y - 7, x + 3, y + 2); g.fillStyle(0xe8d3a0, k).fillRect(x - 0.5, y - 6, 1, 2); }
          return;
        }
        if (self.drawLeft(g, z, k, foe, time)) return;
        var green = z.kind === 'bulatan', col = green ? 0x7be05a : 0xe8d3a0;
        g.fillStyle(col, (green ? 0.24 : 0.14) * k).fillCircle(z.x, z.y, z.r);
        g.lineStyle(2, foe ? 0xff4a3c : col, 0.9 * k).strokeCircle(z.x, z.y, z.r);
        if (green) {
          for (i = 0; i < 3; i++) { var p = (time / 900 + i / 3) % 1; g.lineStyle(1.2, 0xd9ffc4, (1 - p) * 0.8 * k).strokeCircle(z.x, z.y, z.r * p); }
          if (Math.random() < 0.5 * k) { a = Math.random() * 6.28; q = Math.sqrt(Math.random()) * z.r; self.part(z.x + Math.cos(a) * q, z.y + Math.sin(a) * q, 0, -26, 0, 0.6, Math.random() < 0.5 ? 0xb6f08e : 0x6bbf5a, Math.random() < 0.4 ? 2 : 1); }
        } else if (Math.random() < 0.8 * k) self.rain(z);
      });
    }
    rain(z) {
      var a = Math.random() * 6.28, q = Math.sqrt(Math.random()) * z.r, x = z.x + Math.cos(a) * q, y = z.y + Math.sin(a) * q;
      this.parts.push({ x: x, y: y - 70, vx: 0, vy: 420, g: 0, t: 0, life: 0.16, c: 0xf4e2ae, s: 1, tall: 9, end: y, tuft: true });
    }
    // the real shape of a skill, from your hero, at true size: white, or gold when it would hit a hero
    drawAim(g, me) {
      var q = this.aiming, sk = S.skill(me, q.slot), v = this.heroViews[this.me], x = v.rx === undefined ? me.x : v.rx, y = v.ry === undefined ? me.y : v.ry;
      var d = Math.hypot(q.ax, q.ay), ux = d > 0.05 ? q.ax / d : me.fx, uy = d > 0.05 ? q.ay / d : me.fy, f = S.form(sk), hit = S.touches(this.m, me, q.slot, q.ax, q.ay), c = hit ? 0xffd166 : 0xffffff;
      function line() { g.lineStyle(2, c, 0.95); }
      g.fillStyle(c, 0.2);
      if (f.kind === 'line') {
        var pts = this.band(x, y, ux, uy, f.len, f.half, f.half * 0.8);
        if (f.wide) {   // from here it sucks them in
          var draw = this.band(x, y, ux, uy, f.len + f.wide * 0.5, f.wide * 0.8, f.wide * 0.5);
          g.fillStyle(0xffffff, 0.13).fillPoints(draw, true); g.lineStyle(1.4, 0xffffff, 0.55).strokePoints(draw, true); g.fillStyle(c, 0.2);
        }
        g.fillPoints(pts, true); line(); g.strokePoints(pts, true);
        var far = sk.shape === 'step' && sk.over ? S.landing(me, ux, uy, sk.range) : null;
        if (far && far.over) { g.fillStyle(c, 0.3).fillCircle(far.x, far.y, 13); g.strokeCircle(far.x, far.y, 13); }   // over the trees
      } else if (sk.shape === 'cone') {
        var a = Math.atan2(uy, ux);
        g.slice(x, y, sk.range, a - sk.half, a + sk.half).fillPath(); line(); g.slice(x, y, sk.range, a - sk.half, a + sk.half).strokePath();
      } else if (f.kind === 'spot') {
        var tx = x + q.ax * sk.range, ty = y + q.ay * sk.range;
        if (sk.shape === 'leap') { var land = S.landing(me, ux, uy, Math.max(18, Math.min(1, d) * sk.range)); tx = land.x; ty = land.y; }   // over the trees, the open ground behind them
        g.lineStyle(1.2, 0xffffff, 0.4).strokeCircle(x, y, sk.range); g.fillStyle(c, 0.24).fillCircle(tx, ty, sk.r); line(); g.strokeCircle(tx, ty, sk.r);
        g.lineStyle(1.2, c, 0.5).lineBetween(x, y, tx, ty);
      } else if (f.kind === 'ring') {
        g.fillStyle(c, f.blind ? 0.1 : 0.2).fillCircle(x, y, f.r); line(); g.strokeCircle(x, y, f.r);
        if (f.blind) this.heroViews.forEach(function (o) { if (o.h.team === self.side && o.h.hp > 0 && S.dist(o.h, me) <= f.r) g.lineStyle(2, 0x8fe388, 0.95).strokeEllipse(o.rx, o.ry + 1, 32, 14); });   // the friends it would reach
      }
      else if (sk.shape === 'hop') {
        g.fillCircle(x, y, sk.r); line(); g.strokeCircle(x, y, sk.r);
        var back = S.landing(me, -ux, -uy, sk.range), ex = back.over ? back.x : x - ux * sk.range, ey = back.over ? back.y : y - uy * sk.range;
        line(); g.lineBetween(x, y, ex, ey); g.fillStyle(c, 0.9).fillTriangle(ex - ux * 8, ey - uy * 8, ex - uy * 5, ey + ux * 5, ex + uy * 5, ey - ux * 5);
      } else { line(); g.strokeCircle(x, y, 18); }
    }

    // ------------------------------------------------------------------ small effects, all drawn with one Graphics
    part(x, y, vx, vy, g, life, c, s) { if (this.parts.length < 220) this.parts.push({ x: x, y: y, vx: vx, vy: vy, g: g, t: 0, life: life, c: c, s: s }); }
    burst(x, y, n, colors, speed) {
      n = LC.Display.effectCount(n);
      for (var i = 0; i < n; i++) { var a = Math.random() * 6.28, q = speed * (0.4 + Math.random() * 0.8); this.part(x, y, Math.cos(a) * q, Math.sin(a) * q - speed * 0.4, speed * 3, 0.3 + Math.random() * 0.3, colors[i % colors.length], Math.random() < 0.4 ? 2 : 1); }
    }
    ring(x, y, r0, r1, life, c, w, fill) { this.rings.push({ x: x, y: y, r0: r0, r1: r1, t: 0, life: life, c: c, w: w || 2, fill: fill || 0 }); }   // fill: a soft flash inside it
    sweep(x, y, r, from, turn, life, c, flat) { this.rings.push({ x: x, y: y, r1: r, from: from, turn: turn, t: 0, life: life, c: c, flat: flat || 1, seed: 1 + Math.random() * 99 }); }   // the bright trail of a blade or a leg
    drawParts(o, dt) {
      var i, n = 0, p, k;
      for (i = 0; i < this.rings.length; i++) {
        p = this.rings[i]; p.t += dt;
        if (p.t >= p.life) continue;
        k = p.t / p.life; this.rings[n++] = p;
        if (p.turn) {
          var drive = Math.min(1, k * 1.5), fade = Math.min(1, (1 - k) * 3);
          var head = p.from + p.turn * drive, long = p.turn * Math.min(drive, 0.5) * fade;
          LC.CombatArt.swipe(o, head - long, head, p.r1, p.c, fade, k, { seed: p.seed, parts: this.parts8, cx: p.x, cy: p.y, flat: p.flat });
          continue;
        }
        if (p.fill) o.fillStyle(p.c, p.fill * (1 - k)).fillCircle(p.x, p.y, ease(p.r0, p.r1, 1 - (1 - k) * (1 - k)));
        o.lineStyle(p.w * (1 - k) + 0.6, p.c, 1 - k).strokeCircle(p.x, p.y, ease(p.r0, p.r1, 1 - (1 - k) * (1 - k)));
      }
      this.rings.length = n; n = 0;
      for (i = 0; i < this.parts.length; i++) {
        p = this.parts[i]; p.t += dt;
        if (p.t >= p.life) {
          if (!p.end) continue;
          p.x += Math.random() < 0.5 ? 1 : 0; p.y = p.end - 6; p.vy = 0; p.t = 0; p.life = 0.6; p.tall = 6; p.end = 0;   // a dart that stays in the ground for a moment
        }
        this.parts[n++] = p;
        p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.plus) { o.fillStyle(0x1f4a2c, 0.8).fillRect(p.x - 4, p.y - 2, 8, 4).fillRect(p.x - 2, p.y - 4, 4, 8); o.fillStyle(p.c, 1).fillRect(p.x - 3, p.y - 1, 6, 2).fillRect(p.x - 1, p.y - 3, 2, 6); continue; }   // health coming back
        o.fillStyle(p.c, p.t > p.life * 0.6 ? 0.6 : 1).fillRect(Math.round(p.x), Math.round(p.y), p.s, p.tall || p.s);
        if (p.tuft) o.fillStyle(0xffffff, 1).fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 2);
      }
      this.parts.length = n; n = 0;
      for (i = 0; i < this.splats.length; i++) {   // the cauldron that tips over
        p = this.splats[i]; p.t += dt;
        if (p.t >= p.life) { p.im.destroy(); continue; }
        this.splats[n++] = p;
        k = Math.min(1, p.t / 0.7); p.im.setPosition(p.x, p.y - 62 * (1 - k * k) - 8).setRotation(k > 0.75 ? (k - 0.75) * 5 : 0).setAlpha(p.t > 0.7 ? 1 - (p.t - 0.7) / (p.life - 0.7) : Math.min(1, p.t * 6) * p.a);
      }
      this.splats.length = n;
    }

    // ------------------------------------------------------------------ sound: at most six new ones in 100 ms, the most important first
    // rank 0 is you, then hits on you, then teammates, then laskar. Far-off sounds are silent unless `far`.
    // near things come from their own side, and are softer towards the edge of the screen
    say(name, rank, x, y, far, step) {   // step: how far up the scale, for the few that climb
      if (!far && !this.sees(x, y, 20)) return;
      var v = this.view, side = x && v ? Math.max(-1, Math.min(1, (x - v.x - v.w / 2) / (v.w / 2))) : 0;
      this.lines.push({ name: name, rank: rank, vol: far ? 1 : LOUD[rank] * (1 - 0.3 * Math.abs(side)), pan: side * 0.55, mine: rank === 0 && !far || name === 'ouch', step: step || 0 });
    }
    flushSounds(time) {
      var L = this.lines, last = this.lastSounds, said = {};
      if (!L.length) return;
      while (last.length && time - last[0] > 100) last.shift();
      L.sort(function (a, b) { return a.rank - b.rank; });
      for (var i = 0; i < L.length && last.length < 6; i++) { if (said[L[i].name]) continue; said[L[i].name] = 1; LC.MobaSound.play(L[i].name, L[i].vol, L[i].pan, L[i].mine, L[i].step); last.push(time); }
      L.length = 0;
    }
    // the song for this moment. A match never goes back to an earlier one
    songStage() {
      var m = this.m, n = 0;
      if (this.leaving) return '';
      if (this.mode === 'pick' || !m) return 'start';
      if (this.replay) return 'final';
      if (this.mode === 'done') return this.ui.panel === this.ui.drawResult || this.ui.panel === this.ui.drawMvp || this.ui.panel === this.ui.drawRanking ? 'start' : '';   // the Tiang Seri comes down without music, then the results are quiet
      if (m.t >= D.camps.gergasi.first || m.towers.some(function (t) { return t.hp <= 0; })) n = 1;   // the giant is here, or the first tower is down
      if (m.t >= D.times.dusk || m.towers.some(function (t) { return t.tier === 'core' && !S.guarded(m, t); })) n = 2;   // last dusk, or a Tiang Seri can be hit
      this.stage = Math.max(this.stage || 0, n);
      return ['start', 'mid', 'final'][this.stage];
    }
    clash(l) {   // spears of the laskar, a few at a time
      if (this.time.now < this.clashAt || !this.sees(l.x, l.y, 0)) return;
      this.clashAt = this.time.now + 110 + Math.random() * 130;
      this.say('clash', 7, l.x, l.y);
    }
    listen(m) {   // things that have no event of their own: your fist on its way, your heart, and a tower that calls for help
      var self = this, me = this.own(), left = me.hp / me.max;
      if (CLOSE[kindOf(me)]) { if (me.act === 'attack' && (!this.swung || me.actT < this.swung)) this.say('ayun', 1, me.x, me.y); this.swung = me.act === 'attack' ? me.actT + 0.001 : 0; }   // once for each swing
      if (me.hp > 0 && left < 0.25 && m.t > this.beatAt) { this.beatAt = m.t + (left < 0.12 ? 0.62 : 0.92); this.say('degup', 0, 0, 0, true); }
      this.towerViews.forEach(function (v, i) {
        var t = v.t, core = t.tier === 'core', part = core ? S.life(t) / (t.max + t.armourMax) : t.hp / t.max, step = part > 0.75 ? 0 : part > 0.45 ? 1 : part > 0.18 ? 2 : 3;
        if (t.team !== self.side || t.hp <= 0) return;
        if (core && part < 0.995) step++;   // the Tiang Seri calls at the first hit
        if (self.calls[i] === undefined || core && step < self.calls[i]) { self.calls[i] = step; return; }   // it can get well again, and then it calls again
        if (step <= self.calls[i] || m.t - self.callAt < 9) return;
        self.calls[i] = step;
        if (self.sees(t.x, t.y, 0)) return;   // you are there and see it
        self.callAt = m.t; self.say('kentung', 0, 0, 0, true); self.ui.alarm(t.x, t.y);
        var name = ['top', 'middle', 'bottom'][t.lane];
        self.ui.announce(core ? 'Defend your Tiang Seri!' : step > 1 ? 'Save your ' + name + ' tower!' : 'Your ' + name + ' tower is under attack!', null, 1 - self.side);
      });
    }
    shake(px, ms, level) {
      if (!this.calm && this.ui.store.shake && LC.HitFeel) LC.HitFeel.shake(this, px, ms);
      if (!level || !this.ui.store.vibration || this.replay || this.paused || this.leaving) return;
      // A stronger blow may interrupt a tap. Repeated hits cannot keep the motor running.
      var now = this.time.now;
      if (now < this.pulseUntil && level <= this.pulseLevel) return;
      this.pulseLevel = level; this.pulseUntil = now + 150;
      LC.MobaHaptics.pulse(level);
    }
    groundImpact(e, me, px, ms) {
      if (!this.sees(e.x, e.y, e.r || 0)) return;
      var dx = me.x - e.x, dy = me.y - e.y;
      if (e.kind === 'belah' && e.len) { // Measure to the nearest point along a ground fissure.
        var along = Math.max(0, Math.min(e.len, dx * e.ax + dy * e.ay));
        dx -= along * e.ax; dy -= along * e.ay;
      }
      var gap = Math.max(0, Math.hypot(dx, dy) - (e.r || 0) - 24);
      var strength = px * Math.max(0, 1 - gap / 180);
      if (strength >= 1) this.shake(strength, ms, strength >= 6 ? 3 : strength >= 3 ? 2 : 1);
    }
    flash(v, rank) {
      var HF = LC.HitFeel;
      if (!HF) return;
      if (!this.calm) HF.flash(v);
      if (v.h) v.hold = this.time.now + 50;
    }

    // ------------------------------------------------------------------ what happened, each thing once
    playEvents() {
      var m = this.m, list = m.events;
      for (var i = 0; i < list.length; i++) if (list[i].id > this.eventId) { this.eventId = list[i].id; this.play(list[i]); }
    }
    play(e) {
      var m = this.m, ui = this.ui, me = this.own(), who = e.who ? S.find(m, e.who) : null, view = who && who.type === 'hero' ? this.heroViews[who.id - 1] : null, mine = e.who === me.id && !this.replay;
      this.told = !!this.replay || ui.tellMurai(e);   // Sang Murai has just said it
      if (this.playArmour(e) || this.playBridge(e) || this.playCommand(e)) return;
      if (this.playMore(e, who, me, mine)) return;
      if (this.playRise(e, who, mine) || this.playCastEvent(e, who, mine)) return;
      switch (e.type) {
        case 'start': this.say('begin', 0, 0, 0, true); this.cheer(true); break;
        case 'wave': if (!this.told) ui.announce(e.tank ? 'Laskar Perkasa leads this wave!' : 'The laskar are marching!'); break;
        case 'hit': this.playHit(e, me); break;
        case 'cast': this.playCast(e, who, view, mine); break;
        case 'janjiLand':
          if (mine) { ui.resetCameraPC(); this.look.x = e.x; this.look.y = e.y; }
          if (this.sees(e.x, e.y, 60)) {
            this.motif('suria', e.x, e.y, 38, 1, 0xf2802f);
            this.burst(e.x, e.y - 6, 18, [0xf2802f, 0xffd166, 0xfff2c8], 85);
          }
          break;
        case 'burst': this.playBurst(e, me); break;
        case 'ko': this.playKo(e, who, me); break;
        case 'tower': {
          var core = e.tier === 'core', view = this.towerViews.find(function (v) { return v.t.id === e.tower; });
          if (!core && !(view && view.fall)) this.say('fall', 1, 0, 0, true);   // too far away to see: MobaFall.js shows the others
          if (!core && !this.told) ui.announce(e.team === this.side ? 'Your tower has fallen' : 'Enemy tower destroyed!', null, 1 - e.team);
          break;
        }
        case 'level':
          if (view.on || mine) { this.ring(who.x, who.y, 6, 28, 0.5, mine ? 0xffd166 : D.teams[who.team].color, 3); this.burst(who.x, who.y - 10, 10, [0xffe9a8, 0xffffff], 50); }
          if (mine) { this.say('levelup', 0, 0, 0, true); ui.levelUp(e.level); }
          break;
        case 'last': if (mine) { this.say('last', 0, 0, 0, true); ui.number('gold' + e.id, e.x, e.y - 18, e.manik, 'gold'); } break;
        case 'stun': if (mine) this.say('stun', 0, 0, 0, true); else this.say('stun', 3, e.x, e.y); break;
        case 'skin': this.ring(e.x, e.y - 12, 8, 20, 0.3, 0xc9c5cf, 3); break;
        case 'shot': if (e.who === me.id) { this.say('warn', 1, 0, 0, true); this.say('tower', 1, 0, 0, true); } else this.say('tower', 5, e.x, e.y); break;
        case 'finisher': this.finisher(e, who, mine); break;
        case 'whirled': this.whirled(e); break;
        case 'swap': this.swapped(e, who, mine); break;   // MobaSekawan.js
        case 'home':
          if (!view) break;
          view.bridge = { down: e.t, gift: LC.MobaRise.gift(who), x: who.x, y: who.y };
          if (mine) {
            ui.resetCameraPC(); this.homeT = D.times.recall; this.stopHome(); this.say('tiba', 0, 0, 0, true);
            this.look.x = who.x; this.look.y = who.y; ui.crossing = { home: e.t, gift: view.bridge.gift }; ui.did('home');
          }
          break;
        case 'back':
          if (mine) { this.grey(false); this.watch = this.me; this.roam = null; this.look.x = who.x; this.look.y = who.y; if (!this.calm) this.cameras.main.flash(180, 255, 240, 200); }
          this.ring(who.x, who.y, 6, 34, 0.5, D.teams[who.team].color, 3);
          break;
        case 'dusk': ui.announce(e.last ? 'The last night! Broken armour stays broken' : 'Last dusk! Laskar are tougher and hit harder', null, 2); this.say('arenaGong', 0, 0, 0, true); break;
      }
    }
    playHit(e, me) {
      if (e.hits > 1) { this.flurry(e, me); return; }
      var m = this.m, target = S.find(m, e.target), byMe = e.from === me.id, onMe = e.target === me.id, burn = e.what === 'burn';
      if (this.chief && !byMe && target && LC.MobaCommand.isPost(e.from) && S.find(m, e.from).team === this.side && this.sees(e.x, e.y, 0)) this.ui.number('to' + e.target, e.x, e.y - 26, e.amount, 'deal');   // what your towers do
      if (byMe || onMe) this.ui.number((onMe ? 'me' : 'to') + e.target + (e.big ? 'big' : e.part || ''), e.x + (e.of ? (e.part - (e.of - 1) / 2) * 17 : 0), e.y - (e.big ? 36 : 26) - (e.part || 0) * 5, e.amount, onMe ? 'hurt' : e.big ? 'big' : 'deal');
      if (byMe && e.what === 'attack') this.beat(e);
      if (!target || burn) return;
      var v = target.type === 'hero' ? this.heroViews[target.id - 1] : target.type === 'laskar' ? this.laskarViews.get(target.id) : target.type === 'post' ? this.postOf(target.id) : target.type === 'beast' ? this.beastViews.find(function (q) { return q.b === target; }) : null;
      if (v && this.sees(e.x, e.y, 20)) this.flash(v, byMe || onMe ? 0 : 1);
      if (e.what === 'bumi' && v && v.spr && target.hp > 0) this.toss(v, target);
      if (target.type === 'post' && v) v.jolt = 1.4;
      var from = e.from ? S.find(m, e.from) : null, hv = target.type === 'hero' ? v : null;
      // how hard it looks and feels. The small spears of the laskar come all the time: they only spark
      var local = byMe || onMe, now = this.time.now, byHero = !!from && from.type === 'hero', small = !!from && from.type === 'laskar' && from.kind !== 'tank' && from.kind !== 'giant';
      var melee = byHero && !!CLOSE[kindOf(from)], heavy = !!from && (byHero ? HEAVY[kindOf(from)] || e.what === 'bumi' || e.big : from.type === 'tower' || from.kind === 'tank' || from.kind === 'giant' || from.type === 'beast' && D.camps[from.kind].court !== undefined), impact = LC.HitFeel.impact(melee, heavy);
      var dx = from ? e.x - from.x : 0, dy = from ? e.y - from.y : 0, shown = this.sees(e.x, e.y, 20) && (!hv || target.seen || target.team === this.side);
      if (shown && (hv || byMe) && e.what !== 'bumi') {   // his landing breaks the ground instead: a star on each of them would hide them all
        var tick = e.of > 1 || TICKS[e.what], away = Math.hypot(dx, dy) || 1;
        this.impactBurst(e.x - dx / away * 5, e.y - 14, Math.atan2(dy, dx), heavy, local && !small, byHero ? this.lightOf(from)[0] : 0, e.big);   // on the side the blow comes from
        if (byHero && !e.big) this.scatter(this.bitsOf(from), e.x, e.y, (tick ? 2 : e.what === 'attack' ? 4 : 7) * (local ? 1 : 0.5), { ux: dx / away, uy: dy / away, speed: 95, up: 55, dim: local ? 1 : 0.8 });   // MobaSlash.js
        if (local && !small) LC.HitFeel.sparks(this, e.x, e.y - 14, impact.sparks, dx, dy); else this.burst(e.x, e.y - 14, 3, [0xffffff, 0xffd166], 55);
      }
      if (hv && hv.on && target.hp > 0 && !small && now - (hv.flinchAt || -999) > 420) {   // caught in the hurt pose for a moment, but not all the time
        hv.flinchAt = now; hv.hold = 0;
        hv.key = this.frameOf(target, hv); hv.spr.setFrame(hv.key);
      }
      if (!hv && v && v.spr && shown && !small) this.shove(v, dx, dy, target.type === 'laskar' ? target.kind === 'giant' ? 0.3 : target.kind === 'tank' ? 0.7 : 1 : D.camps[target.kind] && D.camps[target.kind].court !== undefined ? 0.35 : 0.8);
      if (shown && e.what === 'attack' && this.venom(from)) { this.burst(e.x, e.y - 14, 8, [0x9be85a, 0xd9ffb0, 0x4f9a49], 70); this.ring(e.x, e.y - 12, 3, 15, 0.26, 0x9be85a, 2); }   // Damak Berbisa
      if (local && !small && (byMe || from)) this.focusOn(byMe ? target : from, byMe);
      var punch = e.what === 'attack' && byHero && heavy;
      if (local && !small && !e.big && !LANDINGS[e.what] && (punch || e.what !== 'attack') && now - this.hitShakeAt >= 220) {
        if (punch) this.shake(2.4, 115, 1);
        else this.shake(impact.pixels * (hv ? 1.15 : 0.55), impact.ms);
        this.hitShakeAt = now;
      }
      if (hv && hv.on) this.jolt(hv, from, Math.min(1, e.amount / target.max * 6));
      if (e.what === 'attack' && from && from.type === 'hero' && from.act === 'attack' && melee) { if (e.part) { if (!e.pal) this.again(this.heroViews[from.id - 1], e.part); } else this.bite(this.heroViews[from.id - 1], e.big ? 130 : e.of ? 60 : byMe ? 75 : 40); }
      if (e.big && from && shown) this.bigLands(e, from, target, v, local);
      if (byHero && shown && target.type === 'hero') this.ultHits(e, from, !local && from.team === this.side);
      var shield = hv && hv.shWas > target.shield + 0.5, rank = byMe || onMe ? 0 : target.type === 'hero' ? 3 : target.team === this.side ? 5 : 6;
      this.say(target.armour > 0 ? 'dentang' : target.type === 'tower' || target.type === 'post' ? 'tebuk' : e.what === 'attack' ? from && BLOW[kindOf(from)] || 'hit' : castOf(e.what) && castOf(e.what).land || LAND[e.what] || 'hit', rank, e.x, e.y);
      if (e.what === 'sauh' && from && target.hp > 0 && target.type === 'hero') { this.chains.push({ from: e.from, to: e.target, t: 0 }); this.say('tarik', byMe || onMe ? 0 : 3, e.x, e.y); }
      if (shield) { this.say(target.shield < 1 ? 'pecah' : 'tangkis', byMe || onMe ? 0 : 3, e.x, e.y); hv.shWas = target.shield; }   // the shield took it
      else if (hv && byMe) this.say('kena', 1, e.x, e.y);
      if (onMe) {
        if (!shield) this.say('ouch', 1, 0, 0, true);
        if (e.amount > me.max * 0.12 && !LANDINGS[e.what] && !e.big && !punch) this.shake(4, 200, 1);
      } else if (byMe) {
        if (target.type === 'laskar') this.ui.did('attack');
      }
      if ((target.type === 'tower' || target.type === 'post') && this.sees(e.x, e.y, 0)) this.burst(target.x + (Math.random() - 0.5) * 16, target.y - 16, 4, [0xb98757, 0x8a5f3f], 40);
    }
    playCast(e, who, view, mine) {
      var sk = S.castOf(who, e), on = this.sees(e.x, e.y, 60), i;
      if (e.on && (sk.stand || sk.id === 'janji')) {
        var target = S.find(this.m, e.on);
        if (mine && sk.id === 'janji') this.ui.clearPC();   // do not walk back to the old destination on landing
        if (sk.stand && target) {
          this.heroViews[target.id - 1].setiaAt = this.m.t;
          if (this.sees(target.x, target.y, 50)) this.motif('suria', target.x, target.y, 36, 1, 0xffd166);
        }
        if (e.on === this.myId && !this.replay && !this.chief) {
          if (sk.stand) this.ui.announce(mine ? 'Sumpah Setia protects you!' : S.spec(who).short + ' protects you!', null, who.team);
          else { this.say('warn', 0, 0, 0, true); this.ui.announce(S.spec(who).short + ' is leaping to you!', null, who.team); }
        }
      }
      this.say(sk.id === 'bumi' ? 'terbang' : sk.id + (e.part ? e.part + 1 : ''), mine ? 0 : who.team !== this.side ? 2 : 3, e.x, e.y);
      if (e.slot === 2) this.say(who.team === this.side ? 'agung' : 'agungFoe', mine ? 0 : who.team !== this.side ? 1 : 2, e.x, e.y);
      if (mine) this.ui.did('skill' + e.slot);
      if (view) { view.slot = e.slot; view.part = e.part || 0; }
      if (!on) return;
      if (view && (who.seen || who.team === this.side)) this.spellGesture(view, sk, e);
      if (e.tx !== undefined && this.sees(e.tx, e.ty, 60) && !M.clear(e.x, e.y, e.tx, e.ty, 8) && /leap|hop|step/.test(sk.shape)) this.overTrees(e, mine);
      if (e.part !== undefined) { this.moveArt(sk.id, e, who, who.team === this.side && !mine); return; }
      this.castArt(sk.id, e, who, who.team === this.side && !mine);
      if (castOf(sk.id) && castOf(sk.id).cast) castOf(sk.id).cast.call(this, e, who, who.team === this.side && !mine, mine);
      if (e.slot === 2) this.ui.number('ult' + e.id, e.x, e.y - (sk.tiger ? 66 : 44), sk.name + '!', who.team !== this.side ? 'foe' : 'ally');
      var quiet = who.team === this.side && !mine;
      this.castMore(sk.id, e, who, quiet);
      if (e.slot === 2) this.ultBegins(sk, e, who, quiet);
      if (sk.id === 'lada') for (i = 0; i < (quiet ? 12 : 26); i++) {
        var a = Math.atan2(e.ay, e.ax) + (Math.random() - 0.5) * sk.half * 2, q = 120 + Math.random() * 170;
        this.part(e.x + e.ax * 8, e.y - 10 + e.ay * 8, Math.cos(a) * q, Math.sin(a) * q, 0, 0.3 + Math.random() * 0.12, [0xff7a3c, 0xffb347, 0xc4372a][i % 3], i % 2 ? 2 : 1);
      }
      if (sk.id === 'lada') this.ring(e.x + e.ax * 42, e.y + e.ay * 42, 8, 34, 0.25, 0xff9a55, 2);
      if (sk.id === 'besi') this.ring(e.x, e.y - 14, 10, 28, 0.35, 0xdfe9ff, 3);
      if (sk.id === 'undur') this.burst(e.x, e.y, 8, [0x8fe388, 0xe8d3a0], 60);
      if (sk.id === 'kawah') this.splats.push({ x: e.tx, y: e.ty, t: 0, life: 1.15, a: quiet ? 0.55 : 1, im: this.add.image(e.tx, e.ty - 70, 'moba', 'cauldron').setDepth(e.ty + 30) });
    }
    playBurst(e, me) {
      var near = Math.hypot(me.x - e.x, me.y - e.y) < e.r + 30;
      var landing = LANDINGS[e.kind];
      if (landing) this.groundImpact(e, me, landing[0], landing[1]);
      if (this.towerBurst(e, near) || this.bossLands(e, near) || this.strikeLands(e, near)) return;
      if (this.sees(e.x, e.y, 60)) this.ultLands(e);
      if (e.kind === 'langkah' || e.kind === 'tumbuk') { if (this.sees(e.x, e.y, 60)) this.moveLands(e, near, near ? 1 : 3); return; }
      if (castOf(e.kind) && castOf(e.kind).burst) {
        if (e.kind === 'patah') { var pv = this.heroViews[e.by - 1]; if (pv) { pv.strikeT = this.time.now + 230; pv.hold = 0; } }
        if (this.sees(e.x, e.y, 60)) castOf(e.kind).burst.call(this, e, near); return;
      }
      if (this.sees(e.x, e.y, 60)) this.landArt(e);
      if (this.burstMore(e, me, near)) return;
      if (e.kind === 'bumi') this.leapLands(e, near);
      else if (e.kind === 'kawah') { this.ring(e.x, e.y, 10, e.r, 0.45, 0x8fe06a, 5); this.burst(e.x, e.y - 6, 30, [0x8fe06a, 0xd9ffc4, 0x3f8a3c], 110); this.say('crash', near ? 1 : 3, e.x, e.y); }
      else if (e.kind === 'batu') { this.say('crash', 2, e.x, e.y); this.burst(e.x, e.y - 14, 12, [0x8d8a94, 0xb9b5bf, 0x686474], 80); }
      else if (e.kind === 'undur') { this.burst(e.x, e.y - 4, 14, [0x5fa04a, 0xe8d3a0], 80); this.say('hit', 2, e.x, e.y); }
      else this.burst(e.x, e.y - 12, 8, [0xffffff, 0xf4e2ae], 60);
    }
    playKo(e, who, me) {
      var by = e.by ? S.find(this.m, e.by) : null, mine = e.who === me.id && !this.replay, near = Math.hypot(me.x - 800, me.y - 480) < 300 + 128;
      this.burst(e.x, e.y - 14, 18, [0xffffff, D.teams[who.team].color, 0xfff0c8], 90); this.ring(e.x, e.y - 8, 6, 30, 0.4, 0xffffff, 3);
      if (by && by.type === 'hero' && (e.what === 'attack' && !CLOSE[kindOf(by)] || /^(sumpit|berantai|dentum|pancut|percik|tiupan|benang|lagu)$/.test(e.what))) {
        this.shotFall(this.heroViews[who.id - 1], e.x - by.x, e.y - by.y);
      }
      if (e.what === D.command.strike.id) this.struckDown(e, who);   // MobaTukang.js
      if (e.court) { if (near) this.cheer(false); else this.cheerUntil = this.time.now + 1700; }
      if (mine) { this.say('down', 0, 0, 0, true); this.grey(true); this.aiming = null; this.ui.knockedOut(e); }
      else if (!e.run || !by) this.say('ko', e.by === me.id ? 0 : 2, 0, 0, true);
      if (e.run && by) this.playRun(e, by, me);
      this.ui.announceKo(e, who, by);
    }
    // Rebah Dua and more: the drum counts them, and light goes out from the one who did it, when you can see them
    playRun(e, by, me) {
      var n = Math.min(5, e.run.length), mine = by.id === me.id, ours = by.team === this.side, v = this.heroViews[by.id - 1], c = LC.MobaRun.names[n][4], i, a;
      this.say(ours ? 'rebah' : 'rebahFoe', mine ? 0 : 2, 0, 0, true, n);
      if (ours && n > 2 || n > 4) this.cheer(true);
      if (mine) this.shake(2 + n, 160 + n * 30);
      if (by.hp <= 0 || !ours && !by.seen || !v || !v.on || !this.sees(by.x, by.y, 0)) return;
      for (i = 0; i < n; i++) this.ring(by.x, by.y, 4, 24 + i * 11, 0.35 + i * 0.1, i % 2 ? 0xffffff : c, 4 - i * 0.4);
      this.burst(by.x, by.y - 14, 8 + n * 5, [c, 0xffffff, D.teams[by.team].color], 70 + n * 12);
      if (!this.calm) for (i = 0; i < n * 4; i++) { a = i * 2.4; this.part(by.x + Math.cos(a) * 14, by.y + Math.sin(a) * 6, 0, -50 - (i % 4) * 14, 0, 0.7, i % 2 ? c : 0xffffff, 2); }
    }
  };
  LC.MobaScene.ZOOM = ZOOM;
})(window.LC);
