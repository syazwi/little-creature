/* Lima Pendekar: everything that is not the battlefield. Hero pick, the fight controls for both layouts (Touch, and
 * Keyboard and mouse), health bars, minimap, announcements, first match help, the knocked-out screen, menu and result.
 * There is one list of buttons, with a place and size for each layout (BUTTONS). Drawn at the game's own size (640
 * high or more), on top of scenes/Moba.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, M = LC.MobaMap, S = LC.Moba;
  var TAP = D.tap;
  var C = { panel: 0x211a2c, row: 0x2d2339, pick: 0x55394b, edge: 0xa47a62, inner: 0x6b4c5a, gold: 0xffd694, red: 0xe76f51, green: 0x8fe388 };
  var TXT = '#fbecc8', QUIET = '#c9b48e', GOLD = '#ffd694', SMALL = 22;
  var KIND = { gold: ['#ffd166', 24], coin: ['#dcc08c', 22], deal: ['#fff6dd', 26], hurt: ['#ff8a72', 28], heal: ['#8fe388', 26], big: ['#ffe27a', 40], ult: ['#ffd694', 24], ally: ['#9bf0e6', 24], foe: ['#ffb09c', 24] };
  Object.keys(D.rise.gifts).forEach(function (k) { KIND['up_' + k] = [D.rise.gifts[k].css, 28]; }); KIND.up_rainbow = [D.rise.rainbow.css, 30];
  var JOBS = [['top', 'Top'], ['mid', 'Middle'], ['bottom', 'Bottom'], ['roam', 'Roam']];
  var CURSOR = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="25" height="25"><path d="M12.5 1v8M12.5 16v8M1 12.5h8M16 12.5h8" stroke="#181425" stroke-width="5"/><path d="M12.5 2v6M12.5 17v6M2 12.5h6M17 12.5h6" stroke="#ffd166" stroke-width="2"/></svg>') + '") 12 12, crosshair';

  // ------------------------------------------------------------------ kept on this device. Never the farm save
  var KEY = 'littleCreature.moba';
  LC.MobaStore = {
    load: function () {
      var s = null;
      try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* unreadable: start again */ }
      s = s && s.v === 1 ? s : {};
      var same = s.lookSame !== false, look5 = LC.Avatar.valid(s.look5, LC.Avatar.saved()), own = LC.MobaOwn.clean(s.own) || LC.MobaOwn.clean(LC.MobaOwn.first); own.look = same ? LC.Avatar.saved() : look5;
      return { v: 1, hero: D.heroes[s.hero] && D.heroes[s.hero].hp ? s.hero : 'badang', job: D.jobs[s.job] ? s.job : 'top', controls: ['auto', 'touch', 'keys'].includes(s.controls) ? s.controls : 'auto',
        vibration: s.vibration === undefined ? s.shake !== false : s.vibration === true,
        wasd: s.wasd === true, cameraLock: s.cameraLock === true,
        clickKeys: s.clickKeys && typeof s.clickKeys === 'object' ? s.clickKeys : {},
        spell: D.spells[s.spell] ? s.spell : '', bots: ['easy', 'normal', 'hard'].includes(s.bots) ? s.bots : 'normal', aim: ['both', 'tap', 'drag'].includes(s.aim) ? s.aim : 'both', left: s.left === true, deadFold: s.deadFold === true, numbers: s.numbers !== false, talk: ['on', 'words', 'off'].includes(s.talk) ? s.talk : 'on',
        keys: s.keys && typeof s.keys === 'object' ? s.keys : {}, sound: s.sound !== false, shake: s.shake !== false, role: ['lead', 'own'].includes(s.role) ? s.role : 'hero', own: own, lookSame: same, look5: look5, aura: LC.MobaOwn.style(s.aura), lead: s.lead === 'panglima' ? 'panglima' : 'nakhoda', hints: s.hints && typeof s.hints === 'object' ? s.hints : {}, played: s.played | 0, won: s.won | 0 };
    },
    save: function (s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* this session only */ } }
  };

  // Every fight button: where it is on each layout. A layout without the button has no entry.
  var BUTTONS = [
    { id: 'attack', key: 'attack', touch: function (w, h) { return [w - 104, h - 104, 62]; }, keys: function (w, h) { return [w / 2 - 204, h - 34, 28]; } },
    { id: 's0', slot: 0, key: 'skill1', touch: function (w, h) { return [w - 262, h - 93, 44]; }, keys: function (w, h) { return [w / 2 - 130, h - 34, 26]; } },
    { id: 's1', slot: 1, key: 'skill2', touch: function (w, h) { return [w - 221, h - 210, 44]; }, keys: function (w, h) { return [w / 2 - 66, h - 34, 26]; } },
    { id: 's2', slot: 2, key: 'ult', touch: function (w, h) { return [w - 101, h - 266, 48]; }, keys: function (w, h) { return [w / 2, h - 34, 28]; } },
    { id: 'spell', key: 'spell', touch: function (w, h) { return [w - 349, h - 184, 43]; }, keys: function (w, h) { return [w / 2 + 68, h - 34, 26]; } },
    { id: 'recall', key: 'recall', touch: function (w, h) { return [w - 367, h - 62, 43]; }, keys: function (w, h) { return [w / 2 + 130, h - 34, 24]; } },
    // Sekawan only: the two friends who are waiting. A press, and one of them runs in
    { id: 'mate0', mate: 0, key: 'swap1', touch: function (w, h) { return [w - 198, h - 316, 36]; }, left: function (w, h) { return [318, h - 279, 36]; }, keys: function (w, h) { return [w / 2 + 194, h - 34, 24]; } },
    { id: 'mate1', mate: 1, key: 'swap2', touch: function (w, h) { return [w - 305, h - 283, 36]; }, left: function (w, h) { return [400, h - 252, 36]; }, keys: function (w, h) { return [w / 2 + 252, h - 34, 24]; } },
    { id: 'cancel', aim: true, touch: function (w, h) { return [w - 104, h - 418, 40]; }, left: function (w, h) { return [250, h - 330, 40]; } },   // left-handed, the corner belongs to the quick buy box
    { id: 'board', key: 'board', top: true, touch: function (w) { return [w - 146, 48, 26, 43]; }, keys: function (w) { return [w - 146, 48, 26]; } },
    { id: 'menu', top: true, touch: function (w) { return [w - 52, 48, 26, 43]; }, keys: function (w) { return [w - 52, 48, 26]; } }
  ];
  // who knocked you out, when it was not a hero
  var BLAME = { tower: ['A tower', 'fell to a tower'], manjanik: ['A tower\'s stone', 'fell to a tower\'s stone'], sinar: ['A tower\'s beam', 'fell to a tower\'s beam'], laskar: ['The laskar', 'fell to the laskar'], claw: ['A jungle beast', 'fell in the jungle'], wail: ['A sea ghost', 'fell to a sea ghost'], malam: ['A spirit of the night', 'fell to a spirit of the night'], hentak: ['The Gergasi', 'fell to the Gergasi'], ayunan: ['The Gergasi', 'fell to the Gergasi\'s club'],
    cakar: ['Harimau Bayang', 'fell to Harimau Bayang'], terkam: ['Harimau Bayang', 'fell to Harimau Bayang'], sepit: ['Raja Ketam', 'fell to Raja Ketam'], pusing: ['Raja Ketam', 'fell to Raja Ketam'],
    semburan: ['Naga Tasik', 'fell to Naga Tasik'], libasan: ['Naga Tasik', 'fell to Naga Tasik'], sengat: ['Kala Jengking', 'fell to Kala Jengking'], kapit: ['Kala Jengking', 'fell to Kala Jengking'],
    belit: ['The Kraken', 'fell to the Kraken\'s arms'], dakwat: ['The Kraken', 'fell to the Kraken\'s ink'] };
  var SOURCE = { tower: 'Tower', raptor: 'Pemburu Purba', zombie: 'Zombie', siren: 'Sea ghost', mayang: 'Puteri Mayang', hutan: 'Night zombie', gergasi: 'Gergasi', giant: 'Gergasi', harimau: 'Harimau Bayang', ketam: 'Raja Ketam', naga: 'Naga Tasik', kala: 'Kala Jengking', kraken: 'Kraken' }, POWER = { manjanik: 'Tower stone', sinar: 'Tower beam', hentak: 'Gergasi, ground smash', ayunan: 'Gergasi, club swing' };
  D.bosses.forEach(function (k) {
    if (!SOURCE[k]) SOURCE[k] = D.camps[k].name;
    (D.camps[k].blows || []).forEach(function (b) {
      POWER[b.id] = SOURCE[k] + ', ' + b.name;
      if (!BLAME[b.id]) BLAME[b.id] = [SOURCE[k], 'fell to ' + SOURCE[k]];
    });
  });
  D.command.kindOrder.forEach(function (k) { POWER[k] = D.command.kinds[k].name + ' tower'; }); POWER[D.command.strike.id] = 'Commander\'s strike'; POWER[D.command.guard.id] = 'Rentaka, the guard gun';
  BLAME[D.command.strike.id] = ['A Commander\'s strike', 'fell to a Commander\'s strike']; BLAME[D.command.guard.id] = ['The Rentaka', 'fell to the Rentaka'];
  // the help of a first match: shown when it matters, gone once done
  var HINTS = [
    { id: 'move', touch: 'Slide your left thumb to walk. Follow the gold arrow', keys: 'Walk with {up} {left} {down} {right}. Follow the gold arrow', when: function () { return true; } },
    { id: 'attack', touch: 'Tap or hold the big button to attack the enemy laskar', keys: 'Click or hold the left mouse button to attack the laskar', when: function (m, h) { return S.near(h.x, h.y, 150, 1 - h.team).length > 0; } },
    { id: 'skill0', touch: 'Tap a skill to use it, or drag from it to aim', keys: 'Press {skill1} to use a skill. It goes toward the mouse', when: function (m, h, s) { return s.attack && h.cds[0] <= 0 && S.near(h.x, h.y, 110, 1 - h.team).length > 0; } },
    { id: 'swap', touch: 'Tap a face to change places: Kudin is the Tank, Leman the Fighter, Sani the Mage', keys: 'Press {swap1} or {swap2} to change places: Kudin is the Tank, Leman the Fighter, Sani the Mage', last: 10, when: function (m, h) { return !!S.mates(h) && m.t > 4; } },
    { id: 'tap', touch: 'Tap the big button fast! The gold ring fills for a big finishing blow', keys: 'Click fast, or tap {attack}! The gold ring fills for a finishing blow', last: 9,
      when: function (m, h, s) { return s.attack && m.t > 20 && S.near(h.x, h.y, S.range(h) + 10, 1 - h.team).length > 0; } },
    { id: 'tower', touch: 'Towers shoot laskar first. Let yours walk in before you', keys: 'Towers shoot laskar first. Let yours walk in before you', last: 7,
      when: function (m, h) { return m.towers.some(function (t) { return t.team !== h.team && t.hp > 0 && S.dist(t, h) < 165; }); } },
    { id: 'lead', touch: 'Go with your laskar! With no hero near, they do only half the harm to a tower', keys: 'Go with your laskar! With no hero near, they do only half the harm to a tower', last: 8,
      when: function (m, h) { return h.hp > 0 && m.t > 60 && m.towers.some(function (t) { return t.team !== h.team && S.dist(t, h) < 700 && S.unled(m, t); }); } },
    { id: 'guard', touch: 'Stay by your tower! Alone it falls much faster', keys: 'Stay by your tower! Alone it falls much faster', last: 6,
      when: function (m, h) { return m.towers.some(function (t) { return t.team === h.team && t.tier !== 'core' && t.hp > 0 && t.hp < t.max * 0.85 && S.dist(t, h) < 260 && S.near(t.x, t.y, 160, 1 - h.team).some(function (u) { return u.type === 'hero' && u.seen; }); }); } },
    { id: 'power', touch: 'Towers throw stones and burn lines. Step off the marked ground', keys: 'Towers throw stones and burn lines. Step off the marked ground', last: 6,
      when: function (m, h) { return m.zones.some(function (z) { return z.team !== h.team && z.wait > 0 && (z.kind === 'manjanik' || z.kind === 'sinar') && Math.hypot(z.x - h.x, z.y - h.y) < 130; }); } },
    { id: 'jump', touch: 'Your leap can cross trees! Aim it straight at them', keys: 'Your leap can cross trees! Aim it straight at them', last: 7,
      when: function (m, h, s) { return s.skill0 && [0, 1, 2].some(function (n) { var sk = S.skill(h, n); return S.opened(h, n) && h.cds[n] <= 0 && (sk.shape === 'leap' || sk.over) && S.landing(h, h.fx * (sk.shape === 'hop' ? -1 : 1), h.fy * (sk.shape === 'hop' ? -1 : 1), sk.range).over; }); } },
    { id: 'over', touch: 'Langkah clears trees and the crowd! Walk at them and tap it', keys: 'Langkah clears trees and the crowd! Aim at them and press {spell}', last: 7,
      when: function (m, h, s) { var sp = D.spells[h.spell]; return s.skill0 && !!sp && sp.over && h.spellCd <= 0 && S.landing(h, h.fx, h.fy, sp.dash).over; } },
    { id: 'night', touch: 'At night, spirits guard the enemy\'s side. Yours are friendly', keys: 'At night, spirits guard the enemy\'s side. Yours are friendly', last: 7, when: function (m) { return LC.MobaNight.at(m.t).on; } },
    { id: 'gun', touch: 'Their Rentaka fires while someone heals there. Step away!', keys: 'Their Rentaka fires while someone heals there. Step away!', last: 6,
      when: function (m, h) { return m.shots.some(function (s) { return s.target === h.id && s.kind === D.command.guard.id; }); } },
    { id: 'well', touch: 'Hurt? Stand by a Pancur, the jar with running water. It heals you', keys: 'Hurt? Stand by a Pancur, the jar with running water. It heals you', last: 8,
      when: function (m, h) { return h.hp > 0 && h.hp < h.max * 0.7 && m.posts.some(function (p) { return p.team === h.team && p.kind === 'pancur' && p.hp > 0 && S.dist(p, h) < 420; }); } },
    { id: 'spirit', touch: 'Fighting bar full! Next time you are almost beaten, win a small game and rise stronger', keys: 'Fighting bar full! Next time you are almost beaten, win a small game and rise stronger', last: 9,
      when: function (m, h) { return LC.MobaRise.open(m, h) && LC.MobaRise.full(h); } },
    { id: 'doom', touch: 'Under 25% health, a Commander\'s strike knocks you out at once. Off the marked ground!', keys: 'Under 25% health, a Commander\'s strike knocks you out at once. Off the marked ground!', last: 7,
      when: function (m, h) { return h.hp > 0 && h.hp <= h.max * D.command.strike.finish && m.zones.some(function (z) { return z.team !== h.team && z.wait > 0 && z.kind === D.command.strike.id && Math.hypot(z.x - h.x, z.y - h.y) < 190; }); } },
    { id: 'home', touch: 'Hurt? Step back, tap the house and stand still to go home', keys: 'Hurt? Step back, press {recall} and stand still to go home',
      when: function (m, h) { return h.hp > 0 && h.hp < h.max * 0.42; } },
    { id: 'buy', touch: 'You can afford an item. Tap it under the map', keys: 'You can afford an item. Click it under the map, or press {shop}',
      when: function (m, h) { return !h.items.length && !!S.nextItem(h) && S.canBuy(h, S.nextItem(h)); } }
  ];

  LC.MobaTips = ['Tap the attack button fast, and your hero lands a finishing blow.', 'Towers shoot laskar first. Let yours walk in before you.', 'Knock out two or more heroes within 10 seconds of each other, and you earn extra manik.', 'A hero who has knocked out three in a row is worth 100 manik more.', 'Go with your laskar! With no hero near, they do only half the harm to a tower.', 'Stay by your tower! Alone it falls much faster.', 'Hurt? Stand by a Pancur, the jar with running water. It heals you.', 'Your leap can cross trees! Aim it straight at them.', 'At night, spirits guard the enemy\'s side. Yours are friendly.'];   // one of them on the loading screen (loading.js)
  LC.MobaHints = HINTS;   // moba-ui-command.js adds a Commander's

  LC.MobaUIScene = class extends Phaser.Scene {
    constructor() { super('MobaUI'); }

    create() {
      var self = this, canvas = this.game.canvas;
      this.world = this.scene.get('Moba');
      this.store = LC.MobaStore.load();
      this.device = LC.TouchHUD.enabled(this) ? 'touch' : 'keys';
      if (!LC.MOBILE && this.store.controls !== 'auto') this.device = this.store.controls;
      this.kind = this.store.hero; this.mix = this.store.role === 'own' ? this.store.own : null; this.job = this.store.job; this.spell = this.store.spell || D.heroes[this.kind].spell;   // mix: your own hero, when you play it (moba-ui-own.js)
      this.safe = LC.safeArea();
      this.down = new Set(); this.zones = []; this.focus = -1; this.hover = -1; this.lock = 0;
      this.stick = this.attackBy = this.aimBy = this.tipBy = null; this.cast = null; this.wantRecall = false; this.aimKey = -1;
      this.mouse = { x: this.scale.width / 2, y: this.scale.height / 2, seen: false };
      this.initPC();
      this.waves = []; this.taps = this.heat = this.pop = this.fill = 0; this.poke = null;   // see tapped()
      this.trial = this.trialAnswer = this.trialG = this.auraP = null;   // the small game's pictures went with the last visit to this mode
      this.says = []; this.saying = null; this.hint = null; this.panel = null; this.dead = null; this.slip = this.drop = 0; this.shakeBtn = {}; this.boardPin = this.boardHeld = this.boardOn = false;
      // drawing layers, from the ground up
      this.edge = LC.MobaArt.quick(this.add.graphics()).setDepth(1);
      this.bars = LC.MobaArt.quick(this.add.graphics()).setDepth(5);
      this.hud = LC.MobaArt.quick(this.add.graphics()).setDepth(20);
      this.map = this.add.image(0, 0, 'moba_map').setOrigin(0).setDepth(21);
      this.dots = LC.MobaArt.quick(this.add.graphics()).setDepth(22);
      this.round = this.circLayer(30); this.pies = this.circLayer(33);
      this.live = LC.MobaArt.quick(this.add.graphics()).setDepth(24);
      this.setKeys();
      this.build();
      this.layout();
      var room = 6 - this.input.manager.pointersTotal;   // the mouse and five fingers: stick, Attack and a skill together
      if (room > 0) this.input.addPointer(room);
      this.scale.on('resize', this.layout, this);
      this.game.events.on('lc-safearea', this.layout, this);
      this.input.on('pointerdown', this.press, this).on('pointermove', this.drag, this).on('pointerup', this.release, this).on('pointerupoutside', this.release, this);
      this.onKeyDown = function (e) { self.keyDown(e); }; this.onKeyUp = function (e) { self.keyUp(e); };
      this.onMenu = function (e) { e.preventDefault(); }; this.onBlur = function () { self.mouse.seen = false; self.letGo(); };
      this.onExit = function (e) { self.leavePC(e); };
      canvas.addEventListener('pointerleave', this.onExit);
      window.addEventListener('keydown', this.onKeyDown); window.addEventListener('keyup', this.onKeyUp); window.addEventListener('blur', this.onBlur);
      canvas.addEventListener('contextmenu', this.onMenu);
      this.events.once('shutdown', function () {
        self.scale.off('resize', self.layout, self); self.game.events.off('lc-safearea', self.layout, self);
        self.input.off('pointerdown', self.press, self).off('pointermove', self.drag, self).off('pointerup', self.release, self).off('pointerupoutside', self.release, self);
        window.removeEventListener('keydown', self.onKeyDown); window.removeEventListener('keyup', self.onKeyUp); window.removeEventListener('blur', self.onBlur);
        canvas.removeEventListener('contextmenu', self.onMenu);
        canvas.removeEventListener('pointerleave', self.onExit);
        canvas.style.cursor = '';
        self.setMute(false);
      });
      this.setMute(!this.store.sound);
      this.room = null; this.noticeG = null;
      if (this.world.room) this.enterRoom(this.world.room); else this.showPick();
    }
    setMute(on) { var A = LC.Audio; if (A.master && A.ctx) A.master.gain.setTargetAtTime(on ? 0 : 0.75, A.ctx.currentTime, 0.03); }
    text(x, y, s, size, color, o) {
      o = o || {};
      var t = this.add.text(x, y, s, { fontFamily: this.plain ? LC.FONTS.modern : LC.digits(LC.FONT), fontStyle: this.plain ? '600' : '', fontSize: Math.max(SMALL, size || SMALL) + 'px', color: color || TXT, stroke: '#181425', strokeThickness: o.stroke === undefined ? 0 : o.stroke, align: o.align || 'left',
        wordWrap: o.wrap ? { width: o.wrap, useAdvancedWrap: true } : undefined, lineSpacing: -2 }).setOrigin(o.ox === undefined ? 0 : o.ox, o.oy === undefined ? 0.5 : o.oy);
      return t.setDepth(o.depth || 40);
    }
    // a text is drawn and sent to the graphics card again on every change, so only change what is different
    put(t, s, size, color) {
      if (size && t.style.fontSize !== size + 'px') t.setFontSize(size);
      if (color && t.style.color !== color) t.setColor(color);
      if (t.text !== String(s)) t.setText(String(s));
      return t;
    }

    // everything of the match screen that is made once and reused
    build() {
      var self = this, i;
      this.btns = BUTTONS.map(function (b) {
        var q = { d: b, id: b.id, slot: b.slot, x: 0, y: 0, r: 0, hit: 0, on: false, glow: 0, was: 0 };
        q.icon = self.add.image(0, 0, 'moba', b.id === 'menu' ? 'ic_menu' : b.id === 'board' ? 'ic_board' : b.id === 'cancel' ? 'ic_cancel' : 'ic_recall').setDepth(32);
        q.label = self.text(0, 0, '', 26, '#ffffff', { ox: 0.5, stroke: 4, depth: 35 });
        q.badge = self.text(0, 0, b.key ? self.keyName(self.keys[b.key]) : '', 22, GOLD, { ox: 0.5, stroke: 5, depth: 36 });
        return q;
      });
      this.tScore = [0, 1].map(function (t) { return self.text(0, 0, '0', 30, D.teams[t].css, { ox: 0.5, stroke: 3 }); });
      this.tTime = this.text(0, 0, '0:00', 26, TXT, { ox: 0.5, stroke: 3 });
      this.skyIcon = this.add.image(0, 0, 'moba', 'ic_sun').setDepth(this.tTime.depth);
      this.tRecord = this.text(0, 0, '', 22, TXT, { ox: 0.5 }); this.tManik = this.text(0, 0, '', 22, '#ffd166', { ox: 0.5 });
      this.tHealth = this.text(0, 0, '', 22, '#ffffff', { ox: 0.5, stroke: 4, depth: 6 }).setVisible(false);   // your health in numbers, over your own bar
      this.tBalik = this.text(0, 0, '', 22, '#ffffff', { ox: 0.5, depth: 6 }).setVisible(false);
      this.buildGlobals();
      this.faces = []; this.tags = []; this.dooms = [0, 1, 2, 3, 4, 5].map(function () { return self.add.image(0, 0, 'moba', 'shell').setDepth(6).setVisible(false); });   // over whoever a strike would finish
      for (i = 0; i < 11; i++) {   // ten heroes, and Kancil's running copy
        this.faces.push(this.add.image(0, 0, 'moba', 'badang_face').setDepth(23).setScale(0.75));
        this.tags.push({ lv: this.text(0, 0, '1', 22, '#ffffff', { ox: 0.5, stroke: 4, depth: 6 }), name: this.text(0, 0, '', 22, '#c9fff7', { ox: 0.5, stroke: 4, depth: 6 }) });
      }
      this.numbers = [];
      for (i = 0; i < 12; i++) this.numbers.push({ t: this.text(0, 0, '', 26, '#fff', { ox: 0.5, stroke: 5, depth: 12 }).setVisible(false), life: 0, key: '' });
      this.courtIcons = { siren: this.add.image(0, 0, 'moba', 'ic_siren').setDepth(22.5).setScale(0.75), gergasi: this.add.image(0, 0, 'moba', 'ic_gergasi').setDepth(22.5).setScale(0.75) };   // the first is for the upper ring, whoever is there
      this.tBoss = this.text(0, 0, '', 22, '#ffe9b8', { ox: 0.5, stroke: 4, depth: 6 }).setVisible(false);
      this.powerIcon = this.add.image(0, 0, 'moba', 'ic_siren').setScale(2).setDepth(32);
      this.powerTitle = this.text(0, 0, '', 23, GOLD);
      this.powerTip = this.text(0, 0, '', 21, '#fff2d2');
      this.tCheer = this.text(0, 0, '', 22, '#ffd166', { ox: 0.5, stroke: 3 });
      this.buildBoard();
      this.buildChoices();
      this.buildChief();
      this.sayT = this.text(0, 0, '', 26, TXT, { ox: 0.5, depth: 52 }); this.sayFaces = [0, 1].map(function () { return self.add.image(0, 0, 'moba', 'badang_face').setDepth(52); });
      this.sayG = LC.MobaArt.quick(this.add.graphics()).setDepth(51);
      this.buildMurai(); this.buildShouts();
      this.buildRun();   // moba-ui-run.js
      this.buildBridge();   // moba-ui-bridge.js
      this.hintT = this.text(0, 0, '', 22, TXT, { ox: 0, depth: 46 }); this.hintSkip = this.text(0, 0, 'Skip hints', 22, QUIET, { ox: 0.5, depth: 46 }); this.hintG = LC.MobaArt.quick(this.add.graphics()).setDepth(45);
      this.matchParts = [this.map, this.tTime, this.skyIcon, this.tRecord, this.tManik, this.tCheer, this.powerIcon, this.powerTitle, this.powerTip, this.tBoss, this.courtIcons.siren, this.courtIcons.gergasi].concat(this.tScore, this.faces, this.quickParts);
      this.screen = null; this.focusG = LC.MobaArt.quick(this.add.graphics()).setDepth(95); this.tipBox = this.add.container(0, 0).setDepth(97).setVisible(false);
    }
    playing() { return this.world.mode === 'play' && !this.panel; }

    // ------------------------------------------------------------------ places
    layout() {
      if (this.clickLayout !== this.clickMode()) this.setKeys();
      this.safe = LC.safeArea();
      var w = this.scale.width, h = this.scale.height, s = this.safe, self = this, touch = this.device === 'touch', left = this.left = touch && this.store.left;
      this.W = w; this.H = h;
      this.btns.forEach(function (b) {
        var at = b.d[self.device] ? b.d[self.device](w, h) : null, flip = left && !b.d.top;
        if (flip) { at = b.d.left ? b.d.left(w, h) : at; if (!b.d.left) at = [w - at[0], at[1], at[2], at[3]]; }
        b.on = !!at;
        if (!at) return;
        var right = touch || b.d.top;
        b.scale = at[2] >= 60 ? 4 : at[2] >= 40 ? 3 : b.d.top ? 1.5 : 2;
        b.x = Math.round(at[0] + (flip ? s.l : right ? -s.r : 0)); b.y = Math.round(at[1] - (b.d.top ? -s.t : s.b)); b.r = at[2]; b.hit = at[3] || at[2];
        b.icon.setPosition(b.x, b.y).setScale(b.scale);
        b.label.setPosition(b.x, b.y); b.badge.setPosition(b.x, b.y - b.r - 1);
      });
      this.box = { map: { x: 16 + s.l, y: 16 + s.t, w: 224, h: 134 }, score: { x: Math.round(w / 2 - 150), y: 8 + s.t, w: 300, h: 48 }, say: { x: Math.round(w / 2 - 210), y: 116 + s.t, w: 420, h: 48 } };   // under Sang Murai's bubble
      this.box.record = w < 1150 ? { x: w - 166 - s.r, y: 96 + s.t, w: 150, h: 56 } : { x: w - 350 - s.r, y: 16 + s.t, w: 150, h: 56 };
      this.box.quick = { x: 16 + s.l, y: 158 + s.t, w: 224, h: 76 };
      this.placeDock();
      if (this.box.dock) { this.box.record.h = 36; this.box.record.y = (w < 1150 ? 88 : 16) + s.t; }
      var L = left ? 418 + s.l : 268 + s.l, R = left ? w - 268 - s.r : w - 418 - s.r;   // between the stick and the fight buttons
      this.box.cheer = { x: Math.round(touch ? Math.max(L, Math.min(R - 124, w / 2 - 62)) : w / 2 - 376), y: h - 50 - s.b, w: 124, h: 32 };
      if (this.box.dock) { this.box.cheer.x = 16 + s.l; this.box.cheer.y = this.box.dock.y - 40; }
      var pw = Math.min(268, R - L);
      this.box.power = touch ? { x: Math.round((L + R - pw) / 2), y: h - 99 - s.b, w: pw, h: 86 } :
        { x: 16 + s.l, y: this.box.quick.y + this.box.quick.h + 9, w: 252, h: 68 };
      // the first match help never covers the health over your hero: it stands at the bottom, above the Cheer mark or the row of buttons, and at the right side where the bottom is too narrow
      var hw = Math.min(520, touch ? R - L : 520), low = h - (touch ? 58 : this.world.chief ? 114 : 84) - s.b;
      if (this.box.dock) low = this.box.dock.y - 6;
      this.box.hint = hw < 440 ? { x: Math.round(w / 2) + 92 - s.r, y: this.box.say.y + 52, w: Math.round(w / 2) - 108, h: 62 } : { x: Math.round(touch ? Math.max(L, Math.min(R - hw, w / 2 - hw / 2)) : w / 2 - hw / 2), y: low - 62, w: hw, h: 62, low: low };
      this.hintW = -1;   // draw it again in its new place
      var bw = 780, bx = Math.round(w / 2 - bw / 2);
      this.box.board = { x: left ? Math.max(bx, 160 + s.l) : touch ? Math.min(bx, w - 160 - s.r - bw) : bx, y: 64 + s.t, w: bw, h: 326 };   // on a phone it leaves the ultimate free
      this.placeBoard();
      this.stickHome = { x: left ? w - 176 - s.r : 176 + s.l, y: h - 150 - s.b };
      this.placeChoices(); this.placeChief();
      this.map.setPosition(this.box.map.x, this.box.map.y);
      this.drawFrames();
      this.showMatchParts();
      if (this.panel) this.panel();
      if (this.room) this.placeNotice();
      this.cursor();
    }
    frame(g, b, fill, edge) { g.fillStyle(fill === undefined ? C.panel : fill, 0.92).fillRoundedRect(b.x, b.y, b.w, b.h, 12); g.lineStyle(2, edge || C.edge, 1).strokeRoundedRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2, 12); }
    drawFrames() {
      var g = this.hud, B = this.box, under = this.boardOn && this.W < 1150;   // on a narrow screen the scoreboard lies over your own numbers
      g.clear();
      if (this.world.mode === 'pick' || !this.world.m || this.world.finale || this.world.replay) return;
      g.fillStyle(0x181425, 1).fillRoundedRect(B.map.x - 5, B.map.y - 5, B.map.w + 10, B.map.h + 10, 8); g.lineStyle(2, C.edge, 1).strokeRoundedRect(B.map.x - 4, B.map.y - 4, B.map.w + 8, B.map.h + 8, 8);
      this.frame(g, B.score); if (!under) this.frame(g, B.record); this.tRecord.setAlpha(under ? 0 : 1); this.tManik.setAlpha(under ? 0 : 1);
      var y = B.score.y + 20, x = B.score.x;
      this.mark(g, 0, x + 26, y, 9); this.mark(g, 1, x + B.score.w - 26, y, 9);
      this.tScore[0].setPosition(x + 66, y); this.tScore[1].setPosition(x + B.score.w - 66, y); this.tTime.setPosition(x + 154, y); this.skyIcon.setPosition(x + 102, y);
      this.tRecord.setPosition(B.record.x + 75, B.record.y + 17); this.tManik.setPosition(B.record.x + 75, B.record.y + 39);
    }
    mark(g, team, x, y, r, rim) {   // the team's own shape, never colour alone
      if (rim) { g.fillStyle(0x181425, 1); if (team) g.fillCircle(x, y, r + 1.5); else g.fillTriangle(x - r - 3, y, x, y - r - 3, x + r + 3, y).fillTriangle(x - r - 3, y, x, y + r + 3, x + r + 3, y); }
      g.fillStyle(D.teams[team].color, 1);
      if (team) g.fillCircle(x, y, r * 0.86); else g.fillTriangle(x - r, y, x, y - r, x + r, y).fillTriangle(x - r, y, x, y + r, x + r, y);
      g.fillStyle(0x181425, 1);
      if (team) g.fillCircle(x, y, r * 0.36); else g.fillTriangle(x - r * 0.4, y, x, y - r * 0.4, x + r * 0.4, y).fillTriangle(x - r * 0.4, y, x, y + r * 0.4, x + r * 0.4, y);
    }
    showMatchParts() {
      this.hideGlobals();
      var on = this.world.mode !== 'pick' && !!this.world.m && !this.world.finale && !this.world.replay, self = this;
      this.hideDock();
      this.matchParts.forEach(function (o) { o.setVisible(on); }); this.tHealth.setVisible(false); this.tBalik.setVisible(false); this.dooms.forEach(function (im) { im.setVisible(false); });
      if (this.box.dock) this.tManik.setVisible(false);
      this.tags.forEach(function (t) { t.lv.setVisible(false); t.name.setVisible(false); });
      this.btns.forEach(function (b) { b.icon.setVisible(false); b.label.setVisible(false); b.badge.setVisible(false); });
      if (!on) { this.hideChief(); this.hideMurai(); this.hideShouts(); this.closeRun(); this.showBoard(false); this.closeShop(); this.closePing(); this.bars.clear(); this.dots.clear(); this.live.clear(); this.edge.clear(); this.round.begin(); this.round.end(); this.pies.begin(); this.pies.end(); this.hud.clear(); this.numbers.forEach(function (n) { n.t.setVisible(false); n.life = 0; }); self.hideSay(); self.hideHint(); }
    }
    setDevice(d) {   // follow what the player uses, never while a finger is down
      if (this.store.controls !== 'auto') d = this.store.controls;
      if (d === this.device || this.stick || this.attackBy || this.aimBy) return;
      this.letGo();
      this.device = d;
      this.layout();
    }
    cursor() {
      var p = this.mouse, over = this.panel || this.world.mode !== 'play' || this.buttonAt(p.x, p.y) || this.hintHit(p.x, p.y) || this.choiceAt(p.x, p.y);
      if (this.world.chief && this.playing() && !over) over = this.cancelAt(p.x, p.y) || !this.aims() && this.onHud(p.x, p.y);
      if (!over && this.powerAt(p.x, p.y)) over = true;
      var want = this.device === 'keys' && !over ? this.world.chief && this.cMode !== 'strike' ? '' : CURSOR : this.panel && this.hover >= 0 || over && !this.panel ? 'pointer' : '';
      if (!over && this.clickMode() && this.playing() && !this.dead) want = this.pcCursor(p);
      if (this.dead && this.device === 'keys' && this.playing()) want = over || this.trialOn() || this.zoneAt(p.x, p.y) >= 0 ? 'pointer' : this.panBy ? 'grabbing' : 'grab';
      if (want !== this.cursorIs) { this.cursorIs = want; this.game.canvas.style.cursor = want; }
    }

    // ------------------------------------------------------------------ inputs
    letGo() {   // nothing stays held: another window, the menu, being knocked out
      this.clearPC();
      this.boardHeld = false; this.down.clear(); this.taps = this.heat = 0; this.poke = null; this.stick = this.attackBy = this.aimBy = this.panBy = null; this.aimKey = -1; this.cast = null; this.wantRecall = false; this.wantSpell = 0; this.wantSwap = null; this.closePing();
      this.world.aiming = null;
    }
    buttonAt(x, y) {
      if (!this.playing()) return null;
      var best = null, d = 1e9, self = this;
      this.btns.forEach(function (b) {
        if (!b.on || (b.d.aim || b.d.mate !== undefined) && !b.showing || self.world.chief && !b.d.top || self.shopOver(b)) return;
        var q = self.box.dock && !b.d.top ? self.dockKeyHit(b, x, y) : Math.hypot(x - b.x, y - b.y);
        if (q <= b.hit + 3 && q - b.hit < d) { d = q - b.hit; best = b; }
      });
      return best;
    }
    hero() { return this.world.m ? this.world.own() : null; }
    press(p) {
      this.mouse.x = p.x; this.mouse.y = p.y;
      if (this.world.skipFinale()) return;
      this.setDevice(p.wasTouch ? 'touch' : 'keys');
      if (!p.wasTouch) this.mouse.seen = true;
      if (this.clickMode() && this.playing() && !this.dead && p.button === 2 && this.cancelAimPC()) return;
      if (!this.panel && this.offerPress(p)) return;   // moba-ui-bridge.js
      if (this.pressGlobal(p)) return;
      if (!this.panel && this.world.mode === 'play' && this.pressChoice(p)) return;
      if (!this.panel && this.trialPress(p)) return;   // moba-ui-rise.js
      if (this.panel || this.dead) {
        var i = this.zoneAt(p.x, p.y);
        if (i >= 0 && !(p.button > 0)) { var z = this.zones[i]; if (z.tip && p.wasTouch) { this.tipBy = p.id; this.showTip(z); } if (z.fn) { LC.Audio.tap(); z.fn(); } }
        if (this.panel || i >= 0) return;
      }
      if (!this.playing()) return;
      if (this.powerAt(p.x, p.y)) { if (!(p.button > 0)) this.tryPower(); return; }
      if (this.hintHit(p.x, p.y)) { this.skipHints(); return; }
      var b = this.buttonAt(p.x, p.y), h = this.hero(), touch = this.device === 'touch';
      if (b) {
        if (p.button > 0) return;
        if (b.id === 'menu') { LC.Audio.sfx('click'); this.openMenu(); }
        else if (b.id === 'board') { LC.Audio.sfx('click'); this.boardPin = !this.boardPin; }
        else if (h.hp <= 0) return;
        else if (b.id === 'attack' && this.clickMode()) this.armAttackMove();
        else if (b.id === 'attack') { this.attackBy = { id: p.id }; this.tapped(); }
        else if (b.id === 'recall') this.tryRecall(b);
        else if (b.id === 'spell') this.trySpell(b);
        else if (b.d.mate !== undefined) this.trySwap(b.d.mate);
        else if (b.slot !== undefined) {
          if (!this.canCast(b.slot, b)) return;
          if (touch) this.aimBy = { id: p.id, slot: b.slot, x0: b.x, y0: b.y, x: p.x, y: p.y, drag: false };
          else if (this.clickMode()) this.armPC(b.slot, false);
          else this.castAt(b.slot, S.aim(this.world.m, h, b.slot));
        }
        return;
      }
      if (this.world.chief) { this.chiefPress(p); return; }
      if (h.hp <= 0) { if (this.dead && !this.panBy) this.panBy = { id: p.id, x: p.x, y: p.y }; return; }   // take hold of the field and look around
      if (this.aimKey < 0 && !this.attackMove && !(p.button > 0) && this.tapBarrel(p.x, p.y, touch ? 42 : 28)) return;
      if (touch) {
        if (!this.stick && (this.left ? p.x > this.W * 0.6 : p.x < this.W * 0.4) && p.y > 240) { this.stick = { id: p.id, bx: p.x, by: p.y, x: p.x, y: p.y }; return; }
        this.tapFoe(p.x, p.y);
      } else if (this.clickMode()) this.pressPC(p);
      else if (p.button === 2 || p.rightButtonDown && p.rightButtonDown() && !p.leftButtonDown()) {
        if (this.aimKey >= 0) { this.aimKey = -1; this.world.aiming = null; } else this.tapLock(p.x, p.y, 58);
      } else if (p.button === 0) { this.attackBy = { id: p.id }; this.tapped(); }
    }
    // one tap to attack: it answers at once, whatever your hero is doing
    tapped() {
      this.taps = Math.min(3, (this.taps || 0) + 1);
      this.heat = Math.min(TAP.most, (this.heat || 0) + TAP.add); this.pop = 1;
      if (this.waves.length > 4) this.waves.shift();
      this.waves.push(0);
      LC.MobaSound.play('ketuk', 0.55 + 0.45 * this.tempo(), 0, false, Math.round(this.tempo() * 5));
    }
    tempo() { return Math.max(0, Math.min(1, ((this.heat || 0) - TAP.from) / (1 - TAP.from))); }   // as in moba-sim.js, but from your own finger: a guest does not wait for the host
    // a finger right on an enemy: every tap is a blow at that one. A hero or a monster stays your target until you tap the open field
    tapFoe(x, y) {
      var now = this.time.now, m = this.world.m, h = this.hero(), big = this.foeAt(x, y, 58), id = big, again = this.poke && now - this.poke.at < 700;
      if (!id) id = this.smallAt(x, y, 44);
      if (!id && again) id = this.poke.id;   // it moved on under your finger
      var foe = id ? S.find(m, id) : null;
      if (!foe || foe.hp <= 0) { this.poke = null; if (this.lock) { this.lock = 0; LC.Audio.sfx('click'); } return; }
      if (big && this.lock !== big) { this.lock = big; LC.Audio.sfx('click'); } else if (!big && !again) this.lock = 0;
      this.poke = { id: id, at: now };
      if (S.dist(foe, h) <= S.range(h) + 60) this.tapped();
    }
    shieldAt(g, x, y) {   // a small shield, half of it bright
      function part(c, k, from, to) { g.fillStyle(c, 1).fillPoints([[from, -8 * k], [to, -8 * k], [to, to ? 1 * k : 9 * k], [0, 9 * k], [from, from ? 1 * k : 9 * k]].map(function (u) { return new Phaser.Geom.Point(x + u[0], y + u[1]); }), true); }
      part(0x181425, 1.3, -10, 10); part(0x7d8a9c, 1, -7, 7); part(0xeaf2fb, 1, -7, 0);
    }
    smallAt(x, y, r) {   // a laskar, a tower or a Commander's tower
      var best = 0, d = r, self = this, m = this.world.m;
      m.laskar.concat(m.towers, m.posts).forEach(function (u) {
        if (u.team === self.world.side || u.hp <= 0) return;
        var tall = u.type === 'tower' ? 24 : u.type === 'post' ? 16 : 8, q = self.world.toScreen(u.x, u.y - tall), n = Math.hypot(q.x - x, q.y - y) - (tall > 8 ? 22 : 0);
        if (n < d) { d = n; best = u.id; }
      });
      return best;
    }
    foeAt(x, y, r) {   // an enemy hero or a monster
      var best = 0, d = r, self = this, m = this.world.m;
      m.heroes.concat(m.camps).forEach(function (u) {
        if (u.team === self.world.side || u.home === self.world.side || u.hp <= 0 || u.seen === false || u.rock) return;   // the spirits of your own side cannot be hurt, nor can a stone
        var big = u.type === 'beast' && !!D.camps[u.kind].blows, q = self.world.toScreen(u.x, u.y - (big ? 28 : 16)), n = Math.hypot(q.x - x, q.y - y) - (big ? 50 : 0) + (u.type === 'beast' ? 12 : 0);   // a hero first, when both are close
        if (n < d) { d = n; best = u.id; }
      });
      return best;
    }
    tapLock(x, y, r) {   // the right mouse button: keep attacking this one. Again, or on the ground, to stop
      var best = this.foeAt(x, y, r);
      this.lock = best && this.lock !== best ? best : 0;
      if (best) LC.Audio.sfx('click');
    }
    drag(p) {
      this.mouse.x = p.x; this.mouse.y = p.y; if (!p.wasTouch) this.mouse.seen = true;
      if (this.stick && this.stick.id === p.id) {
        var s = this.stick, dx = p.x - s.bx, dy = p.y - s.by, d = Math.hypot(dx, dy), R = 70;
        s.x = p.x; s.y = p.y;
        if (d > R) { s.bx = p.x - dx / d * R; s.by = p.y - dy / d * R; }
      }
      this.dragChoice(p); if (this.world.chief && this.playing()) this.chiefDrag(p);
      var hold = this.panBy;
      if (hold && hold.id === p.id && this.dead && this.playing()) { this.world.roamBy((hold.x - p.x) / this.world.zoom, (hold.y - p.y) / this.world.zoom); hold.x = p.x; hold.y = p.y; }
      if (this.aimBy && this.aimBy.id === p.id) {
        var skill = S.skill(this.hero(), this.aimBy.slot);
        this.aimBy.x = p.x; this.aimBy.y = p.y;
        if ((this.store.aim !== 'tap' || skill.global || skill.id === 'dentum') && Math.hypot(p.x - this.aimBy.x0, p.y - this.aimBy.y0) > 26) this.aimBy.drag = true;
      }
      if (this.panel || this.dead) { var i = this.zoneAt(p.x, p.y); if (!p.wasTouch && i !== this.hover) { this.hover = i; this.drawFocus(); if (i >= 0 && this.zones[i].tip) this.showTip(this.zones[i]); else this.hideTip(); } }
      if (!p.wasTouch && !p.isDown) this.cursor();
    }
    release(p) {
      if (this.pcHold && this.pcHold.id === p.id) this.pcHold = null;
      if (this.stick && this.stick.id === p.id) this.stick = null;
      if (this.attackBy && this.attackBy.id === p.id) this.attackBy = null;
      if (this.panBy && this.panBy.id === p.id) this.panBy = null;
      if (this.trial) this.trialRelease(p);
      if (this.tipBy === p.id) { this.tipBy = null; this.hideTip(); }
      this.releaseChoice(p); if (this.world.chief) this.chiefRelease(p);
      var a = this.aimBy;
      if (!a || a.id !== p.id) return;
      this.aimBy = null; this.world.aiming = null;
      if (!this.playing() || this.hero().hp <= 0) return;
      var c = this.btns.find(function (b) { return b.id === 'cancel'; });
      if (a.drag && (Math.hypot(p.x - c.x, p.y - c.y) < c.r + 8 || Math.hypot(p.x - a.x0, p.y - a.y0) < 26)) return;   // cancelled, no cooldown used
      var sk = S.skill(this.hero(), a.slot);
      if (a.drag && (sk.global || sk.id === 'dentum' && this.onMini(p))) { this.pickGlobal(a.slot, p); return; }
      if (!a.drag && this.store.aim === 'drag' && sk.id !== 'dentum' && !/none|ring/.test(S.form(sk).kind)) return;   // this player always aims by hand
      this.castAt(a.slot, a.drag ? this.dragAim(a) : S.aim(this.world.m, this.hero(), a.slot));
    }
    dragAim(a) {
      var sk = S.skill(this.hero(), a.slot);
      if (sk.id === 'dentum' && this.onMini(a)) return this.globalAim(sk, a);
      var dx = a.x - a.x0, dy = a.y - a.y0, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 110) / d;
      return { ax: dx * k, ay: dy * k };
    }
    mouseAim(slot) {
      var h = this.hero(), sk = S.skill(h, slot), v = this.world.heroViews[this.world.me], q = this.world.toWorld(this.mouse.x, this.mouse.y), R = sk.range || 60;
      if (sk.id === 'dentum') return this.globalAim(sk, this.mouse);
      var dx = (q.x - v.rx) / R, dy = (q.y - v.ry) / R, d = Math.hypot(dx, dy);
      if (d > 1) { dx /= d; dy /= d; }
      return { ax: dx, ay: dy };
    }
    refuse(slot) { var b = this.btns.find(function (q) { return slot === 3 ? q.id === 'spell' : q.slot === slot; }); this.shakeBtn[b.id] = this.time.now; LC.MobaSound.play('no'); }
    // ---- barrels (Tong Bedil): one under your finger, or all of them with the button while the next is not ready yet
    barrelAt(x, y, r) {
      var h = this.hero(), best = null, d = r, self = this;
      if (!h || h.hp <= 0) return null;
      S.barrels(this.world.m, h, true).forEach(function (z) { var q = self.world.toScreen(z.x, z.y - 7), n = Math.hypot(q.x - x, q.y - y); if (n < d) { d = n; best = z; } });
      return best;
    }
    light(z) { this.pressN = (this.pressN || 0) % 1e6 + 1; this.fuse = { target: z ? S.mark(z) : 0, press: this.pressN, until: this.time.now + 250 }; LC.Audio.sfx('click'); }
    tapBarrel(x, y, r) { var z = this.barrelAt(x, y, r); if (z) this.light(z); return !!z; }
    canLight(h, slot) { return !!S.skill(h, slot).stack && h.cds[slot] > 0 && S.cooldown(h, slot) - h.cds[slot] > 0.6 && S.barrels(this.world.m, h, true).length > 0; }   // not in the first moment, so that a double tap does no harm
    canCast(slot, b) {   // every press answers at once, even when the answer is no
      var h = this.hero();
      if (h.hp > 0 && S.opened(h, slot) && h.cds[slot] > 0.25 && this.canLight(h, slot)) { this.light(null); return false; }
      if (S.opened(h, slot) && h.cds[slot] <= (this.next(h, slot) ? 0.5 : 0.25) && h.hp > 0) return true;
      b = b || this.btns.find(function (q) { return q.slot === slot; });
      this.shakeBtn[b.id] = this.time.now; LC.MobaSound.play('no');
      return false;
    }
    next(h, slot) { return h.step > 0 && h.stepOn === slot; }   // the next of three moves waits for its press
    castAt(slot, a) { if (this.tempo()) this.heat = Math.min(TAP.most, this.heat + TAP.skill); this.pressN = (this.pressN || 0) % 1e6 + 1; this.cast = { slot: slot, ax: a.ax, ay: a.ay, target: a.target || 0, press: this.pressN, until: this.time.now + (this.next(this.hero(), slot) ? 550 : 300) }; }
    tryRecall(b) {
      var h = this.hero();
      if (h.recall > 0) return;
      if (this.clickMode()) this.stopPC();
      this.wantRecall = true;
      if (b) b.glow = 1;
    }
    // ---- Sekawan: which friend each of the two small buttons calls. Whoever steps back takes the place of the one who runs in
    mateOn(n) {
      var h = this.hero(), at = this.mateAt || (this.mateAt = [1, 2]);
      if (!h || !S.mates(h)) return -1;
      if (at[0] === h.who || at[1] === h.who) at[at[0] === h.who ? 0 : 1] = 3 - at[0] - at[1];
      return at[n];
    }
    trySwap(n) {
      var h = this.hero(), to = this.mateOn(n);
      if (to < 0 || h.hp <= 0) return;
      if (h.swapCd > 0.35) { this.shakeBtn['mate' + n] = this.time.now; LC.MobaSound.play('no'); return; }
      this.wantSwap = { to: to, until: this.time.now + 450 };
    }
    swapped() {   // it was you: what you were aiming belonged to the other friend
      this.aimBy = null; this.aimKey = -1; this.cast = null; this.world.aiming = null; this.did('swap');
    }
    pressable(code) { return { skill1: 0, skill2: 1, ult: 2 }[this.actOf(code)]; }
    keyDown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || LC.FriendsUI && LC.FriendsUI.isOpen || LC.Profile.isOpen) return;
      var c = e.code;
      if (/^(Tab|Space|Arrow|Backspace|Quote|Slash)/.test(c)) e.preventDefault();
      if (e.repeat) return;
      if (this.asking) { this.takeKey(c); return; }   // changing the keys: this press is the answer
      if (c === 'KeyF') { if (LC.canFullscreen()) LC.toggleFullscreen(); return; }
      if (this.panel) { if (!/^(Shift|Control|Alt|Meta)/.test(c)) { if (this.world.mode === 'pick') this.setDevice('keys'); this.panelKey(c); } return; }
      if (this.world.mode !== 'play') { this.world.skipFinale(); return; }
      this.setDevice('keys');
      var act = this.actOf(c);
      if (act === 'board') { this.boardHeld = true; return; }
      if (this.world.chief) { this.chiefKey(c, act); return; }
      if (this.offerKey(c)) return;
      if (this.trialKey(c, act, true)) return;
      if (this.shopKey(c, act)) return;
      if (c === 'Escape') { if (this.pinging) this.closePing(); else if (this.clickMode() && this.cancelAimPC()) return; else if (this.aimKey >= 0) { this.aimKey = -1; this.world.aiming = null; } else this.openMenu(); return; }
      if (this.dead) { if (/^(Digit|Numpad)[1-9]$/.test(c)) this.watchMate(+c.slice(-1)); else if (c === 'KeyH') { LC.Audio.sfx('click'); this.foldDead(); } this.down.add(c); return; }
      if (act === 'bossPower') { this.tryPower(); return; }
      this.down.add(c);
      var slot = this.pressable(c);
      if (slot === 2 && !LC.MOBILE && !this.clickMode()) {
        var ultimate = S.skill(this.hero(), slot);
        if (ultimate.global || ultimate.id === 'dentum') { if (this.canCast(slot)) this.armPC(slot, e.shiftKey); return; }
      }
      if (this.clickMode() && this.keyPC(act, slot, e.shiftKey)) return;
      if (slot !== undefined) { if (this.canCast(slot)) this.aimKey = slot; }
      else if (act === 'attack') { if (this.hero().hp > 0) this.tapped(); }
      else if (act === 'recall') this.tryRecall();
      else if (act === 'spell') this.trySpell();
      else if (act === 'swap1' || act === 'swap2') this.trySwap(act === 'swap1' ? 0 : 1);
    }
    keyUp(e) {
      this.down.delete(e.code);
      if (this.actOf(e.code) === 'board') this.boardHeld = false;
      if (this.trialKey(e.code, this.actOf(e.code), false)) return;
      if (this.clickMode()) return;
      var slot = this.pressable(e.code);
      if (slot === undefined || slot !== this.aimKey) return;
      if (slot === 2 && !LC.MOBILE && (S.skill(this.hero(), slot).global || S.skill(this.hero(), slot).id === 'dentum')) return;
      this.aimKey = -1; this.world.aiming = null;
      if (this.playing() && this.hero().hp > 0) this.castAt(slot, this.mouse.seen ? this.mouseAim(slot) : S.aim(this.world.m, this.hero(), slot));
    }
    // asked for once before each step of the match
    takeInput() {
      var out = { x: 0, y: 0, attack: false, taps: 0, target: 0, cast: null, recall: false, spell: false, buy: '', tier: 0, sell: '', ping: null, rise: this.trialAnswer || null, answer: this.answered || 0, swap: 0 }, h = this.hero(), self = this, asked = this.asked;
      this.trialAnswer = null; this.answered = 0;
      this.asked = {}; out.buy = asked.buy || ''; out.tier = asked.tier || 0; out.sell = asked.sell || ''; out.ping = asked.ping || null;   // these work while waiting to come back, too
      if (this.panel || !h || h.hp <= 0 || this.trialOn()) { this.cast = this.fuse = null; this.wantRecall = false; this.wantSpell = this.taps = 0; this.wantSwap = null; return out; }
      out.bossPower = !!asked.bossPower;
      if (this.wantSwap) { if (this.time.now > this.wantSwap.until) this.wantSwap = null; else if (S.canSwap(h, this.wantSwap.to)) { out.swap = this.wantSwap.to + 1; this.wantSwap = null; } }
      function on(act) { return self.held(act) ? 1 : 0; }
      out.x = on('right') - on('left'); out.y = on('down') - on('up');
      if (this.stick) { var s = this.stick, dx = s.x - s.bx, dy = s.y - s.by, d = Math.hypot(dx, dy); if (d >= 10) { var q = Math.min(1, d / 48) / d; out.x = dx * q; out.y = dy * q; } else out.x = out.y = 0; }
      out.attack = !!this.attackBy || !!on('attack'); out.taps = this.taps || 0; this.taps = 0;
      var foe = this.lock ? S.find(this.world.m, this.lock) : null;
      if (foe && (foe.hp <= 0 || S.dist(foe, h) > 320)) { this.lock = 0; foe = null; }
      var recent = this.poke && this.time.now - this.poke.at < 700 ? this.poke.id : 0, m = this.world.m;
      if (foe && foe.type === 'beast' && this.device === 'touch' && recent !== foe.id && m.heroes.some(function (u) {
        return S.targetable(m, u, h.team) && S.dist(h, u) <= S.reach(S.range(h, u), u);
      })) { this.lock = 0; foe = null; }
      out.target = recent || (foe ? foe.id : 0);
      var aim = recent && !out.x && !out.y && !out.attack ? S.find(m, recent) : null;
      if (aim && S.targetable(this.world.m, aim, h.team) && S.dist(aim, h) > S.reach(S.range(h, aim), aim) - 1) {   // a finger on an enemy just out of reach: step up to that one first, do not hit somebody else
        var way = M.steer(h.x, h.y, aim.x, aim.y); out.x = way.x; out.y = way.y; this.taps = out.taps; out.taps = 0;
      }
      if (this.fuse) {
        if (this.time.now > this.fuse.until) this.fuse = null;
        else if (!S.effect(h, 'stun')) { out.cast = { slot: S.FUSE, ax: 0, ay: 0, target: this.fuse.target, press: this.fuse.press }; this.fuse = null; }
      } else if (this.cast) {   // kept for a moment, so a press just before it is ready still counts
        if (h.cds[this.cast.slot] > 1 || this.time.now > this.cast.until) this.cast = null;
        else if (S.bound(h, this.cast.slot)) { if (h.cds[this.cast.slot] <= 0) this.refuse(this.cast.slot); this.cast = null; }   // tied: no leaping away
        else { out.cast = { slot: this.cast.slot, ax: this.cast.ax, ay: this.cast.ay, target: this.cast.target, press: this.cast.press }; if (h.cds[this.cast.slot] <= 0 && !h.root && !S.effect(h, 'stun')) this.cast = null; }
      }
      if (this.wantSpell) { if (h.spellCd > 1 || this.time.now > this.wantSpell) this.wantSpell = 0; else { out.spell = true; if (h.spellCd <= 0 && !h.root && !h.dash && !S.effect(h, 'stun')) this.wantSpell = 0; } }
      if (this.clickMode()) this.inputPC(out, h);
      out.recall = this.wantRecall; this.wantRecall = false;
      if (out.recall) { out.x = out.y = out.taps = 0; out.attack = false; }
      if (out.x || out.y) { this.walked = (this.walked || 0) + 1; if (this.walked > 25) this.did('move'); }
      return out;
    }

    // ------------------------------------------------------------------ every frame
    // Called by Moba.js after it has moved everything. Phaser updates the top scene first, which would leave the bars
    // and numbers one frame behind the heroes.
    tick(time, delta) {
      var dt = Math.min(0.1, delta / 1000), W = this.world, m = W.m;
      this.drawPC(time);
      if (this.screenTick) this.screenTick(time);
      if (!m || W.mode === 'pick') { LC.MobaEarly.idle(W, this.input.activePointer.isDown); return; }
      if (W.mode === 'play' && !W.replay) LC.MobaEarly.auras(W);
      if (W.replay) { this.tickReel(dt, time); return; }   // moba-ui-replay.js
      if (W.finale) { if (this.shouts[0] || this.shouts[1]) this.hideShouts(); this.tickFinale(dt); this.updateMurai(dt, time); return; }
      if (!W.chief) this.updateAim();
      this.drawBars(m);
      this.drawTop(m, time);
      this.drawGlobals(m);
      if (W.chief) this.chiefTick(dt, m, time);
      this.drawButtons(m, dt, time);
      this.drawNumbers(dt);
      this.updateSay(dt);
      this.updateMurai(dt, time); this.updateShouts(dt);
      this.updateHint(dt, m);
      this.updateDead(m, dt);
      this.tickTrial(dt, time);
      this.drawOffer(time); this.drawRush(); if (W.chief) this.drawCall(time);
      this.updateBoard(m, time);
      this.updateChoices(m, time, dt);
      if (this.device === 'keys') this.cursor();
    }
    updateAim() {
      var W = this.world, a = this.aimBy;
      if (a) W.aiming = a.drag ? Object.assign({ slot: a.slot }, this.dragAim(a)) : Object.assign({ slot: a.slot }, S.aim(W.m, this.hero(), a.slot));
      else if (this.aimKey >= 0) W.aiming = Object.assign({ slot: this.aimKey }, this.mouse.seen ? this.mouseAim(this.aimKey) : S.aim(W.m, this.hero(), this.aimKey));
      else W.aiming = null;
    }
    // one piece of a health bar is 100 health, and a stronger line stands at every 1000. full: what the whole width stands for
    notches(g, x, y, w, h, full, thin, thick) {
      for (var n = 100; n < full; n += 100) {
        var big = n % 1000 === 0, at = Math.round(x + w * n / full), wide = big ? thick : thin;
        g.fillStyle(0x181425, big ? 1 : 0.62).fillRect(at - Math.floor(wide / 2) + 0.25, y, wide, big ? h : h * 0.72);   // the quarter: on a canvas with an odd width everything sits half a pixel to the left, and a thin line on the edge of a pixel can vanish
      }
    }
    drawBars(m) {   // health above everyone on screen. When hero bars would overlap, they stack upward
      var g = this.bars, W = this.world, self = this, me = this.hero(), placed = [], far = W.chief ? Math.max(0.6, Math.min(1, W.zoom / 1.6)) : 1;   // far: a Commander who sees the whole land gets shorter bars
      g.clear();
      function bar(x, y, w, h, part, color, back) { g.fillStyle(0x181425, 0.95).fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle(back || 0x4a3c4a, 1).fillRect(x, y, w, h); g.fillStyle(color, 1).fillRect(x, y, Math.max(0, w * part), h); g.fillStyle(0xffffff, 0.22).fillRect(x, y, Math.max(0, w * part), Math.max(1, h * 0.35)); }
      var bossOn = false;
      W.beastViews.forEach(function (v) {   // monsters once they are hurt, the bosses and the Gergasi whenever they are awake
        var b = v.b, boss = !!D.camps[b.kind].blows, giant = b.kind === 'gergasi', big = boss, w = giant ? 150 : boss ? 124 : 54;
        if (!v.on || b.hp <= 0 || b.asleep || !big && b.hp >= b.max && m.t - v.hurt > 4) return;
        var q = W.toScreen(v.rx, v.ry - W.beastLook[b.kind].tall - 6); bar(Math.round(q.x - w / 2), Math.round(Math.max(q.y, 6)), w, big ? 10 : 6, b.hp / b.max, 0xe9b84a);
        if (boss && !giant && q.y > 30) { bossOn = true; self.put(self.tBoss, D.camps[b.kind].name).setPosition(Math.round(q.x), Math.round(q.y) - 15); }
      });
      this.tBoss.setVisible(bossOn);
      W.laskarViews.forEach(function (v) {
        if (v.giant) {
          if (!W.sees(v.rx, v.ry, 40)) return;
          var at = W.toScreen(v.rx, v.ry - 68); bar(Math.round(at.x - 50), Math.round(Math.max(at.y, 6)), 100, 9, v.l.hp / v.l.max, D.teams[v.l.team].color); self.mark(g, v.l.team, at.x - 64, Math.max(at.y, 6) + 4, 8, true);
          return;
        }
        if (m.t - v.hurt > 4 || !W.sees(v.rx, v.ry, 0)) return;
        var q = W.toScreen(v.rx, v.ry - (v.tank ? 49 : 34)), wide = v.tank ? 46 : 30; bar(Math.round(q.x - wide / 2), Math.round(q.y), wide, v.tank ? 6 : 4, v.l.hp / v.l.max, D.teams[v.l.team].color);
      });
      m.towers.forEach(function (t) {
        var core = t.tier === 'core', up = core ? 98 : 68;
        if (t.hp <= 0 || !W.sees(t.x, t.y - 30, 30)) return;
        var q = W.toScreen(t.x, t.y - up), w = Math.round((core ? 132 : 92) * far); q.y = Math.max(q.y, core ? 15 : 4); bar(Math.round(q.x - w / 2), Math.round(q.y), w, 9, t.hp / t.max, S.guarded(m, t) ? 0x8d8a94 : D.teams[t.team].color); if (core) self.mailBar(g, m, t, Math.round(q.x - w / 2), Math.round(q.y) - 11, w);
        self.mark(g, t.team, q.x - w / 2 - 15, q.y + 4, 8, true);
        if (S.unled(m, t)) self.shieldAt(g, q.x + w / 2 + 14, q.y + 4);   // laskar alone at it: they do half the harm
      });
      this.chiefBars(g, m, bar);
      var order = W.heroViews.concat(W.copies).sort(function (a, b) { return (a.h.id === me.id) - (b.h.id === me.id) || b.ry - a.ry; });
      this.tags.forEach(function (t) { t.lv.setVisible(false); t.name.setVisible(false); }); this.tHealth.setVisible(false); this.dooms.forEach(function (im) { im.setVisible(false); }); var marks = 0;
      order.reverse().forEach(function (v) {
        var h = v.h, tag = self.tags[v.tag];
        if (!v.on || h.hp <= 0 || v.gone > 0.5) return;   // gone: up in the light
        var mine = h.id === me.id, w = Math.round(Math.min(126, Math.max(mine ? 98 : 72, Math.ceil(h.max / 100) * 3)) * far), bh = mine ? 11 : 9, q = W.toScreen(v.rx, v.ry - LC.MobaMoves.tall(h) - 9 - (v.over || 0) - W.crownRoom(h)), x = Math.round(q.x - w / 2 + 11), y = Math.round(mine ? Math.max(36, q.y - 14) : Math.max(20, q.y)), named = h.team === W.side && !mine && far > 0.8, tall = mine ? 49 : named ? 46 : 26, low = mine && h.hp < h.max * 0.3;
        if (mine) {   // at home it would go under the quick buy box: there it slides to the side of your head
          var Q = self.box.quick, under = x - 30 < Q.x + Q.w && y - 30 < Q.y + Q.h;
          self.slip += ((under ? 1 : 0) - self.slip) * 0.25; if (Math.abs((under ? 1 : 0) - self.slip) < 0.02) self.slip = under ? 1 : 0;
          x = Math.round(x + (q.x + 52 - x) * self.slip); y = Math.round(y + (Math.max(y, Q.y + Q.h + 40) - y) * self.slip); q.x = x + w / 2 - 11;
          var news = self.newsBox(), lower = news && q.x + w / 2 > news.x && q.x - w / 2 - 28 < news.x + news.w && y > news.y - 12 ? Math.max(0, news.y + news.h + 33 - y) : 0;   // under a crown it would go behind the news: there it comes down a little
          self.drop += (lower - self.drop) * 0.3; if (Math.abs(lower - self.drop) < 0.6) self.drop = lower;
          y += Math.round(self.drop);
        }
        for (var tries = 0; tries < 9; tries++) { var hitBox = placed.find(function (p) { return Math.abs(p.x - q.x) < (p.w + w) / 2 + 22 && y - tall + 12 < p.y + 14 && y + 14 > p.y - p.tall + 12; }); if (!hitBox) break; y = hitBox.y - hitBox.tall - 2; }
        placed.push({ x: q.x, y: y, w: w, tall: tall });
        var c = D.teams[h.team].color, full = Math.max(h.max, h.hp + h.shield);
        if (mine) g.fillStyle(C.gold, 1).fillRect(x - 5, y - 5, w + 10, bh + 25);
        bar(x, y, w, bh, h.hp / full, low ? C.red : mine ? 0x5fc46a : c, 0x3a2f42);   // yours is green, and red when little is left
        if (mine) {   // your experience as a thin line under it, your health in numbers over it
          g.fillStyle(0x181425, 1).fillRect(x - 2, y + bh + 2, w + 4, 15); g.fillStyle(0xb99ae0, 1).fillRect(x, y + bh + 3, w * Math.max(0, Math.min(1, S.xpPart(h))), 3);
          self.drawSpirit(g, m, h, x, y + bh + 8, w);
          self.put(self.tHealth, Math.ceil(h.hp) + ' / ' + h.max, 0, low ? '#ffb09c' : '#ffffff').setPosition(x + w / 2, y - 18).setVisible(true);
        }
        if (h.shield > 0) g.fillStyle(0xffffff, 0.95).fillRect(x + w * h.hp / full, y, w * h.shield / full, bh);
        if (far > 0.8) self.notches(g, x, y, w, bh, full, 1, 2);
        g.fillStyle(0x181425, 1).fillCircle(x - 13, y + bh / 2, 14); g.lineStyle(2, mine ? C.gold : c, 1).strokeCircle(x - 13, y + bh / 2, 13);
        self.mark(g, h.team, x + w + 11, y + bh / 2, 7, true);
        self.put(tag.lv, h.level).setPosition(x - 13, y + bh / 2).setVisible(true);
        if (named) self.put(tag.name, h.name, 0, D.teams[h.team].css).setPosition(q.x, y - 16).setVisible(true);
        if (h.recall > 0 && (!mine || W.chief || W.replay)) bar(x, y + bh + (mine ? 21 : 4), w, 5, W.balikTime(h), LC.MobaRise.gift(h).color);
        if (m.leaders.length && !W.replay && h.hp <= h.max * D.command.strike.finish && (mine || W.chief && h.team !== W.side)) self.doomMark(g, self.dooms[marks++], h, mine, mine ? x + w + 36 : q.x + 5, mine ? y + 6 : y - 27);
      });
      // Your progress stays in view even if you pan away. While the shop is open it stands in its header.
      var loading = !W.chief && !W.replay && !this.shopOn && me.hp > 0 && me.recall > 0;
      this.tBalik.setVisible(loading);
      if (loading) {
        var gift = LC.MobaRise.gift(me), progress = W.balikTime(me), cx = Math.round(this.W / 2), cy = Math.round(this.H - this.safe.b - 173);
        g.fillStyle(0x171729, 0.94).fillRoundedRect(cx - 136, cy - 26, 272, 54, 8);
        g.lineStyle(2, gift.light, 0.9).strokeRoundedRect(cx - 136, cy - 26, 272, 54, 8);
        this.put(this.tBalik, this.balikText(progress), 0, gift.css).setPosition(cx, cy - 10);
        bar(cx - 122, cy + 6, 244, 11, progress, gift.color);
        g.fillStyle(gift.light, 1).fillRect(cx - 123 + Math.round(244 * progress), cy + 4, 3, 15);
      }
    }
    // under 25% of their health: the strike that would finish them. For a Commander over enemies, bright when it is ready; for yourself beside your bar, and it beats while you stand on marked ground
    doomMark(g, im, h, mine, x, y) {
      if (!im) return;
      var W = this.world, m = W.m, calm = W.calm, time = this.time.now, on = mine ? m.zones.find(function (z) { return z.team !== h.team && z.wait > 0 && z.kind === D.command.strike.id && Math.hypot(z.x - h.x, z.y - h.y) < z.r + 12; }) : W.chief.strikeCd <= 0, beat = on && !calm ? Math.sin(time / 90) : 0;
      if (mine && on && this.ranFrom !== on.id) { this.ranFrom = on.id; this.number('run' + on.id, h.x, h.y - 66, 'Get out!', 'foe'); }
      g.fillStyle(0x181425, on ? 0.95 : 0.6).fillCircle(x, y, 17 + beat); g.lineStyle(3, on ? 0xff6a4a : 0x8a6f62, 1).strokeCircle(x, y, 17 + beat);
      im.setFrame(h.team ? 'shell' : 'durian').setPosition(x, y).setScale((h.team ? 1.5 : 1.25) * (1 + beat * 0.06)).setAlpha(on ? 1 : 0.6).setVisible(true);
    }
    powerAt(x, y) {
      var b = this.box.power;
      return this.powerIcon.visible && this.playing() && !this.world.chief && !this.shopOn &&
        x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
    }
    tryPower() {
      var m = this.world.m, h = this.hero(), power = S.bossPower(m, h);
      if (!power || !this.playing() || this.world.chief || this.shopOn || this.trialOn() || h.hp <= 0) return;
      if (h.root || h.dash || ['stun', 'fear', 'charm', 'mute', 'aloft'].some(function (f) { return S.effect(h, f); })) {
        LC.MobaSound.play('no'); return;
      }
      if (!S.powerTargets(m, h, power).length) {
        this.number('noPower', h.x, h.y - 46, power.heal ? 'Full health' : 'No enemy in range', 'gold');
        LC.MobaSound.play('no'); return;
      }
      this.asked.bossPower = true;
    }
    drawPower(g, m, h, seconds) {
      var b = this.box.power, p = seconds > 0 && !this.world.chief && !this.world.replay && !this.shopOn &&
        !this.trialOn() && this.playing() && S.bossPower(m, h);
      this.powerIcon.setVisible(!!p); this.powerTitle.setVisible(!!p); this.powerTip.setVisible(!!p);
      if (!p) return false;
      var hot = seconds <= 8, accent = hot ? 0xff9273 : 0xffd166;
      this.frame(g, b, 0x38243d, accent);
      g.fillStyle(0x151126).fillRoundedRect(b.x + 7, b.y + 7, 48, b.h - 14, 8);
      g.fillStyle(accent).fillRect(b.x + 9, b.y + b.h - 6, (b.w - 18) * Math.min(1, seconds / D.cheer.last), 4);
      this.powerIcon.setFrame('ic_' + m.boon[h.team]).setPosition(b.x + 31, b.y + b.h / 2 - 1);
      var prefix = this.device === 'touch' ? 'Tap ' : '[' + this.keyName(this.keys.bossPower) + '] ';
      this.put(this.powerTitle, prefix + p.name + ' ' + seconds + 's', 0, hot ? '#ffad8e' : '#ffe199').setPosition(b.x + 62, b.y + b.h * 0.3);
      this.put(this.powerTip, p.tip).setPosition(b.x + 62, b.y + b.h * 0.68);
      [this.powerTitle, this.powerTip].forEach(function (t) { t.setScale(Math.min(1, (b.w - 70) / t.width)); });
      return true;
    }
    drawTop(m, time) {
      var B = this.box, W = this.world, me = this.hero(), g = this.live, d = this.dots, self = this, kos = [0, 0], up = [0, 0], left = Math.max(0, m.t);
      kos = [S.kos(m, 0), S.kos(m, 1)]; m.towers.forEach(function (t) { if (t.tier !== 'core' && t.hp > 0) up[t.team]++; });
      this.put(this.tScore[0], kos[0]); this.put(this.tScore[1], kos[1]);
      this.put(this.tTime, Math.floor(left / 60) + ':' + ('0' + Math.floor(left % 60)).slice(-2), 0, m.dusk ? '#ffb09c' : TXT);
      if (W.chief) { this.put(this.tRecord, W.chief.kos + ' beaten'); this.put(this.tManik, W.chief.stopped + ' stopped'); } else { this.put(this.tRecord, me.kos + ' / ' + me.falls + ' / ' + me.helps); this.put(this.tManik, Math.floor(me.manik)); }
      g.clear(); d.clear();
      var sky = LC.MobaNight.at(m.t), N = D.night, whole = sky.on ? N.last : sky.first ? N.first : N.every - N.last;   // sun or moon, and round it how long it will be there
      this.skyIcon.setFrame(sky.on ? 'ic_moon' : 'ic_sun');
      g.lineStyle(3, 0x4a3c4a, 1).strokeCircle(this.skyIcon.x, this.skyIcon.y, 15); g.lineStyle(3, sky.on ? 0xa9c4ff : 0xffc45a, !sky.on && sky.left < N.warn && Math.floor(time / 260) % 2 ? 0.35 : 1).beginPath(); g.arc(this.skyIcon.x, this.skyIcon.y, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * sky.left / whole); g.strokePath();
      for (var t = 0; t < 2; t++) for (var i = 0; i < 6; i++) { g.fillStyle(i < up[t] ? D.teams[t].color : 0x4a3c4a, 1).fillRect(t ? B.score.x + B.score.w - 30 - i * 15 : B.score.x + 18 + i * 15, B.score.y + 37, 11, 5); }   // towers left
      // the minimap
      var k = B.map.w / M.w, ky = B.map.h / M.h, mx = B.map.x, my = B.map.y, v = W.view;
      var lit = W.lit();
      Object.keys(this.courtIcons).forEach(function (slot) {   // who stands in the court, and a ring that lights up before they come
        var kind = slot === 'siren' && m.boss || slot, ring = M.court.rings[D.camps[kind].court], x = mx + ring.x * k, y = my + ring.y * ky, up = m.camps.some(function (b) { return b.kind === kind && b.hp > 0; });
        if (up) d.fillStyle(0x181425, 0.85).fillCircle(x, y, 9);
        self.courtIcons[slot].setFrame('ic_' + kind).setPosition(Math.round(x), Math.round(y)).setVisible(up || lit.some(function (q) { return q.kind === kind; }));
      });
      lit.forEach(function (q) { var p = Math.sin(time / 150); d.fillStyle(0xffd166, 0.45 + p * 0.2).fillCircle(mx + q.x * k, my + q.y * ky, 9); d.lineStyle(2.5, 0xffd166, 1).strokeCircle(mx + q.x * k, my + q.y * ky, 11 + p * 2); });
      var last = -1;
      m.camps.forEach(function (b) {   // jungle camps that are waiting: one small pale mark each
        if (b.hp <= 0 || b.camp === last || b.home !== undefined || D.camps[b.kind].court !== undefined) return;
        last = b.camp;
        var x = mx + b.hx * k, y = my + b.hy * ky; d.fillStyle(0x181425, 0.9).fillTriangle(x - 6, y + 5, x, y - 6, x + 6, y + 5); d.fillStyle(0xf0dfa0, 1).fillTriangle(x - 3.4, y + 3.4, x, y - 3, x + 3.4, y + 3.4);
      });
      if (m.far) m.far.forEach(function (l) { d.fillStyle(D.teams[l.team].color, 0.95).fillRect(Math.round(mx + l.x * k) - 1, Math.round(my + l.y * ky) - 1, 3, 3); });   // a guest knows the far ones only as dots
      m.laskar.forEach(function (l) { if (l.kind === 'giant') { d.fillStyle(0x181425, 1).fillRect(mx + l.x * k - 5, my + l.y * ky - 5, 10, 10); d.fillStyle(D.teams[l.team].color, 1).fillRect(mx + l.x * k - 3.5, my + l.y * ky - 3.5, 7, 7); return; } d.fillStyle(D.teams[l.team].color, 0.95).fillRect(Math.round(mx + l.x * k) - 1, Math.round(my + l.y * ky) - 1, 3, 3); });
      m.towers.forEach(function (q) {
        var x = mx + q.x * k, y = my + q.y * ky, r = q.tier === 'core' ? 8 : 5;
        if (q.hp <= 0) { d.fillStyle(0x181425, 0.8).fillRect(x - 3, y - 2, 6, 4); return; }
        d.fillStyle(0x181425, 1).fillCircle(x, y, r + 2); self.mark(d, q.team, x, y, r);
      });
      this.chiefMap(d, m, mx, my, k, ky, time); this.shoutMap(d, m, mx, my, k, ky, time);
      if (m.t < 30 && !W.chief && Math.floor(time / 350) % 3) {   // your lane, for the first half minute
        var lane = D.jobs[me.job].lane < 0 ? 1 : D.jobs[me.job].lane, L = M.laneLen[lane]; d.lineStyle(4, 0xffd166, 0.95).beginPath();
        for (i = 0; i <= 12; i++) { var q = M.lanePoint(lane, 60 + (L * 0.44 - 60) * i / 12); if (i) d.lineTo(mx + q.x * k, my + q.y * ky); else d.moveTo(mx + q.x * k, my + q.y * ky); }
        d.strokePath(); d.fillStyle(0xffd166, 1).fillTriangle(mx + q.x * k + 9, my + q.y * ky, mx + q.x * k - 3, my + q.y * ky - 7, mx + q.x * k - 3, my + q.y * ky + 7);
      }
      this.faces[10].setVisible(false);
      var people = m.heroes.slice().reverse(), fake = m.zones.find(function (z) { return z.copy && z.team !== W.side; });
      if (fake) people.unshift({ id: 11, team: fake.team, kind: (S.find(m, fake.by) || { kind: 'kancil' }).kind, hp: 1, seen: true, x: fake.x, y: fake.y });   // on the map he looks real too
      people.forEach(function (h) {
        var f = self.faces[h.id - 1], x = Math.round(Math.max(mx + 9, Math.min(mx + B.map.w - 9, mx + h.x * k))), y = Math.round(Math.max(my + 9, Math.min(my + B.map.h - 9, my + h.y * ky))), mine = h.id === me.id;
        var here = h.hp > 0 && (h.team === W.side || h.seen);
        f.setVisible(here);
        if (!here) return;
        var face = (h.act ? LC.MobaMoves.look(h, h.actT) : h.kind) + '_face';
        if (f.frame.name !== face) f.setFrame(face);
        d.fillStyle(0x181425, 1).fillCircle(x, y, 11); d.fillStyle(D.teams[h.team].color, 1).fillCircle(x, y, 9.5); if (mine) d.lineStyle(2.5, 0xffd166, 1).strokeCircle(x, y, 11);
        f.setPosition(x, y - 1).setScale(0.67).setDepth(mine ? 23.5 : 23);
      });
      d.lineStyle(1.5, 0xffffff, 0.75).strokeRect(mx + Math.max(0, v.x) * k, my + Math.max(0, v.y) * ky, Math.min(M.w, v.w) * k, Math.min(M.h, v.h) * ky);
      // what the last boss left with your team, while it lasts
      var b = B.cheer, low = me.hp > 0 && me.hp < me.max * 0.3, cheer = me.hp > 0 && !this.panel ? Math.ceil(m.cheer[W.side] - m.t) : 0;
      if (this.drawPower(g, m, me, cheer)) cheer = 0;
      this.tCheer.setVisible(cheer > 0);
      if (cheer > 0) { g.fillStyle(C.panel, 0.9).fillRoundedRect(b.x, b.y, b.w, b.h, 10); g.lineStyle(2, C.gold, 1).strokeRoundedRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2, 10); this.put(this.tCheer, (D.camps[m.boon[W.side]] || D.camps.siren).boon.name + ' ' + cheer).setPosition(b.x + 62, b.y + 16); }
      // low health: a soft red edge, once a second
      var e = this.edge; e.clear();
      if (low && !this.panel) { var a = W.calm ? 0.22 : 0.16 + 0.16 * Math.sin(time / 1000 * Math.PI * 2); for (i = 0; i < 5; i++) e.lineStyle(12, 0xe0342c, a * (1 - i / 5)).strokeRect(6 + i * 11, 6 + i * 11, this.W - 12 - i * 22, this.H - 12 - i * 22); }
    }
    drawButtons(m, dt, time) {
      var L = this.round, P = this.pies, h = this.hero(), self = this, show = this.playing() && h.hp > 0 && !this.trialOn(), all = !!S.effect(h, 'stun'), fadeRow = 1;
      if (this.device === 'keys' && !this.box.dock) {   // an enemy behind the row? let them be seen
        m.heroes.forEach(function (u) { if (u.team !== self.world.side && u.hp > 0) { var q = self.world.toScreen(u.x, u.y - 12); if (q.y > self.H - 96 && q.x > self.W / 2 - 268 && q.x < self.W / 2 + (S.mates(h) ? 290 : 200)) fadeRow = 0.4; } });
      }
      L.begin(); P.begin();
      this.btns.forEach(function (b) {
        var vis = b.on && (b.d.top ? !self.panel && m.phase === 'play' || b.id === 'menu' && !self.panel : show) && (!b.d.aim || !!self.aimBy && self.aimBy.drag) && (b.d.mate === undefined || !!S.mates(h)) && !self.shopOver(b);
        var stun = all || S.bound(h, b.slot !== undefined ? b.slot : b.id === 'spell' ? 3 : -1);   // tied: only the skills that need free feet
        b.showing = vis;
        if (self.box.dock && !b.d.top) {
          b.icon.setVisible(false); b.label.setVisible(false); b.badge.setVisible(false); return;
        }
        b.icon.setVisible(vis); b.label.setVisible(false); b.badge.setVisible(vis && self.device === 'keys' && !!b.d.key);
        if (!vis) return;
        var shake = time - (self.shakeBtn[b.id] || -999), x = b.x + (shake < 220 ? Math.round(Math.sin(shake / 14) * 5) : 0), y = b.y, f = b.d.top ? 1 : fadeRow;
        var held = b.id === 'attack' && (self.attackBy || self.attackMove) || b.id === 'board' && self.boardOn || self.aimBy && self.aimBy.slot === b.slot && b.slot !== undefined || self.aimKey === b.slot && b.slot !== undefined;
        var ring = b.id === 'cancel' ? C.red : C.edge, fill = b.id === 'cancel' ? 0x5a2430 : held ? C.pick : C.panel, ringW = 3;
        if (b.id === 'recall' && h.recall > 0) { ring = C.gold; }
        if (b.slot !== undefined) {
          var sk = S.skill(h, b.slot), open = S.opened(h, b.slot), cd = h.cds[b.slot], chain = open && S.spec(h).skills[b.slot].parts, more = self.next(h, b.slot);
          b.icon.setFrame('ic_' + sk.id);
          if (open && b.was > 0 && cd <= 0) { b.glow = 1; if (!more) LC.MobaSound.play('ready'); }
          b.was = open ? cd : 0;
          if (more) { ring = 0xffd166; ringW = 5 + Math.round(Math.sin(time / 70) * 1.4); }   // whole steps: every width is a picture that is kept
          if (b.slot === 2 && open && cd <= 0) { ring = 0xffc94a; ringW = 5; }
          var laid = open && sk.stack ? S.barrels(self.world.m, h).length : 0;
          if (laid && self.canLight(h, b.slot)) { ring = 0xff8a2e; ringW = 5; }   // press now and they go up
          L.disc(x, y, b.r, fill, 0.9 * f); L.ring(x, y, b.r - 1, ring, f, ringW);
          if (!open) { P.disc(x, y, b.r - 3, 0x181425, 0.72 * f); self.put(b.label, 'Lv ' + D.unlock[b.slot], b.r > 40 ? 26 : 22, QUIET).setVisible(true); }
          else if (cd > 0 && !more) { P.pie(x, y, b.r - 3, Math.min(1, cd / S.cooldown(h, b.slot)), 0x181425, 0.78 * f); self.put(b.label, cd > 1 ? Math.ceil(cd) : cd.toFixed(1), 26, '#ffffff').setVisible(true); }
          else if (stun) P.disc(x, y, b.r - 3, 0x181425, 0.6 * f);
          if (stun) b.label.setVisible(false);
          b.icon.setAlpha((open ? cd > 0 && !more || stun ? 0.55 : 1 : 0.35) * f).setPosition(x, y);
          if (open && sk.stack) for (var s5 = 0; s5 < sk.stack; s5++) {   // how many barrels lie out there
            var bx = x + (s5 - (sk.stack - 1) / 2) * (b.r > 40 ? 12 : 9), by = y - b.r + (b.r > 40 ? 12 : 8), br = b.r > 40 ? 4.4 : 3.2;
            P.disc(bx, by, br + 1.6, 0x181425, f); P.disc(bx, by, br, s5 < laid ? 0xff8a2e : 0x6b4c5a, f);
          }
          if (chain && (more || cd <= 0) && !stun) for (var n = 0; n < 3; n++) {   // three moves: the ones that are still to come shine
            var px = x + (n - 1) * (b.r > 40 ? 15 : 10), py = y - b.r + (b.r > 40 ? 12 : 8), pr = b.r > 40 ? 5 : 3.4, lit = n >= (more ? h.step : 0);
            P.disc(px, py, pr + 1.8, 0x181425, f); P.disc(px, py, pr, lit ? 0xffd166 : 0x6b4c5a, f);
          }
        } else if (b.id === 'spell') {
          var wait = h.spellCd;
          b.icon.setFrame('ic_sp_' + h.spell).setPosition(x, y).setAlpha((wait > 0 || stun ? 0.55 : 1) * f);
          if (b.was > 0 && wait <= 0) { b.glow = 1; LC.MobaSound.play('ready'); }
          b.was = wait;
          L.disc(x, y, b.r, fill, 0.9 * f); L.ring(x, y, b.r - 1, wait > 0 ? C.edge : 0x79c8e6, f, ringW);
          if (wait > 0) { P.pie(x, y, b.r - 3, Math.min(1, wait / S.cooldown(h, 3)), 0x181425, 0.78 * f); if (!stun) self.put(b.label, Math.ceil(wait), 26, '#ffffff').setVisible(true); }
        } else if (b.d.mate !== undefined) self.drawMate(b, h, x, y, f, fill, stun, L, P);
        else if (b.id === 'attack') self.drawAttack(b, h, x, y, f, fill, stun, dt, time);
        else { L.disc(x, y, b.r, fill, 0.9 * f); L.ring(x, y, b.r - 1, ring, f, ringW); b.icon.setPosition(x, y).setAlpha(f * (stun && !b.d.top && b.id !== 'cancel' ? 0.45 : 1)); }
        if (b.glow > 0) { b.glow = Math.max(0, b.glow - dt * 3); L.ring(x, y, b.r + 5 + (1 - b.glow) * 9, 0xffe9a8, b.glow * f, 4); }
        b.label.setPosition(x, b.id === 'attack' ? y + Math.round(b.r * 0.62) : y).setAlpha(f); b.badge.setAlpha(f);
      });
      this.drawDock(m, dt, time);
      if (show && !this.box.dock) { this.btns.forEach(function (b) { if ((b.slot !== undefined || b.id === 'spell') && b.on && b.showing && (all || S.bound(h, b.slot !== undefined ? b.slot : 3))) P.tex(self.chainTex(), b.x, b.y, 0xffffff, 1); }); }
      if (this.device === 'touch' && show) {
        var s = this.stick, q = s || this.stickHome, kx = s ? s.x : q.x, ky = s ? s.y : q.y;
        if (s) { q = { x: s.bx, y: s.by }; }
        L.disc(q.x, q.y, 84, 0x211a2c, s ? 0.42 : 0.3); L.ring(q.x, q.y, 83, C.edge, s ? 0.85 : 0.5, 3); L.disc(kx, ky, 34, 0xe8cfa6, s ? 0.9 : 0.55); L.ring(kx, ky, 33, 0x6b4c5a, 0.8, 3);
      }
      if (this.world.chief) this.chiefButtons(L, P, dt, time);
      L.end(); P.end();
    }
    // a friend who waits: his face, a ring in the colour of his role, and one light for each of his two skills that is ready
    drawMate(b, h, x, y, f, fill, stun, L, P) {
      var n = this.mateOn(b.d.mate), F = S.mates(h)[n], wait = h.swapCd, big = this.device === 'touch', i, px, pr = big ? 4.4 : 3.4;
      if (b.was > 0 && wait <= 0) b.glow = 1;
      b.was = wait;
      L.disc(x, y, b.r, LC.MobaUIScene.ROLE[F.role], f); L.ring(x, y, b.r - 1, wait > 0 ? C.edge : 0xfff2d2, f, big ? 4 : 3);
      b.icon.setFrame(F.key + '_face').setPosition(x, y + 1).setScale(big ? 2.25 : 1.5).setAlpha((wait > 0 || stun ? 0.6 : 1) * f);
      if (wait > 0) P.pie(x, y, b.r - 3, Math.min(1, wait / D.swap.cd), 0x181425, 0.7 * f); else if (stun) P.disc(x, y, b.r - 3, 0x181425, 0.6 * f);
      for (i = 0; i < 2; i++) { px = x + (i ? 1 : -1) * (big ? 9 : 7); P.disc(px, y + b.r - 1, pr + 1.8, 0x181425, f); P.disc(px, y + b.r - 1, pr, S.opened(h, i) && h.bench[n][i] <= 0 ? 0xffd166 : 0x6b4c5a, f); }
      if (big) { this.put(b.badge, F.role, 22, '#fbecc8').setPosition(x, y - b.r - 3).setVisible(true); } else this.put(b.badge, this.keyName(this.keys[b.d.key]), 22, GOLD).setPosition(x, y - b.r - 1);
    }
    tickTempo(dt, h) {
      this.heat = (this.heat || 0) * Math.exp(-dt / TAP.fade); this.pop = Math.max(0, (this.pop || 0) - dt * 8);
      this.waves = this.waves.map(function (t) { return t + dt * 3.4; }).filter(function (t) { return t < 1; });
      var full = Math.min(1, h.charge / TAP.need);
      this.fill = (this.fill || 0) + (full - (this.fill || 0)) * (1 - Math.exp(-dt * 16));
    }
    // the button that is tapped: it jumps at every tap, a wave runs off it, and round it fills the ring of the finishing blow. The faster the taps, the more gold
    drawAttack(b, h, x, y, f, fill, stun, dt, time) {
      var L = this.round, T = this.tempo(), full = Math.min(1, h.charge / TAP.need), big = b.r > 40, wide = big ? 10 : 6, self = this, r, hits, gold = T >= 0.95 ? 0xffe27a : T > 0.45 ? 0xffc94a : 0xe0a06a;
      this.tickTempo(dt, h);
      this.waves.forEach(function (t) { L.ring(x, y, b.r + 4 + t * (big ? 26 : 14), gold, (1 - t) * 0.75 * f, big ? 4 : 3); });
      r = b.r + Math.round((big ? 5 : 3) * this.pop);
      if (this.fill > 0.02 || T > 0) {
        L.disc(x, y, r + wide, 0x181425, 0.62 * f); L.pie(x, y, r + wide - 1, this.fill, full >= 1 ? (Math.floor(time / 90) % 2 ? 0xfff6cf : 0xffd166) : gold, f);
      }
      L.disc(x, y, r, this.pop > 0.4 ? 0x7a4c3c : fill, (this.fill > 0.02 || T > 0 ? 1 : 0.9) * f); L.ring(x, y, r - 1, full >= 1 ? 0xffe27a : gold, f, T > 0.45 ? 5 : 3);
      b.icon.setFrame('ic_hit_' + LC.MobaMoves.base(LC.MobaMoves.look(h, 1))).setPosition(x, y).setScale(b.scale * (1 + 0.14 * this.pop)).setAlpha(f * (stun ? 0.45 : 1));
      hits = T >= TAP.three ? 3 : T >= TAP.two ? 2 : 0;
      if (hits && !stun) self.put(b.label, '\u00d7' + hits, big ? 32 : 22, hits > 2 ? '#ffe27a' : '#ffd694').setVisible(true);
    }
    chainTex() {   // the chain mark, as its own small texture because the circle layer draws whole textures
      if (!this.textures.exists('moba_chain')) { var f = this.textures.getFrame('moba', 'chain'), c = this.textures.createCanvas('moba_chain', f.cutWidth * 2, f.cutHeight * 2), x = c.getContext(); x.imageSmoothingEnabled = false; x.drawImage(f.source.image, f.cutX, f.cutY, f.cutWidth, f.cutHeight, 0, 0, f.cutWidth * 2, f.cutHeight * 2); c.refresh(); }
      return 'moba_chain';
    }

    // ------------------------------------------------------------------ damage numbers: at most twelve, near ones added together
    number(key, x, y, amount, kind) {
      if (!this.store.numbers && typeof amount === 'number' && kind !== 'gold') return;
      var now = this.time.now, K = KIND[kind] || KIND.deal, n = this.numbers.find(function (q) { return q.life > 0 && q.key === key && now - q.at < 200 && typeof amount === 'number'; });
      if (n) { n.sum += amount; this.put(n.t, (kind === 'gold' || kind === 'heal' ? '+' : '') + Math.round(n.sum)); n.at = now; return; }
      n = this.numbers.reduce(function (a, b) { return a.life <= b.life ? a : b; });
      if (typeof amount !== 'number') this.numbers.forEach(function (q) { if (q !== n && q.life > 0 && typeof q.sum !== 'number' && Math.abs(q.x - x) < 80 && Math.abs(q.y - y) < 11) y = q.y - 11; });   // two names called out together
      n.key = key; n.at = now; n.sum = amount; n.life = n.full = typeof amount === 'number' ? 0.75 : 1.1; n.x = x + (typeof amount === 'number' ? (Math.random() - 0.5) * 12 : 0); n.y = y; n.kind = kind;
      this.put(n.t, typeof amount === 'number' ? (kind === 'gold' || kind === 'heal' ? '+' : '') + Math.round(amount) + (kind === 'big' ? '!' : '') : amount, K[1], K[0]).setVisible(true).setAlpha(1);
    }
    drawNumbers(dt) {
      var W = this.world;
      this.numbers.forEach(function (n) {
        if (n.life <= 0) return;
        if ((n.life -= dt) <= 0) { n.t.setVisible(false); return; }
        var p = 1 - n.life / n.full, q = W.toScreen(n.x, n.y - p * 16);
        n.t.setPosition(Math.round(q.x), Math.round(q.y)).setAlpha(p > 0.65 ? (1 - p) / 0.35 : 1).setScale(n.kind === 'big' ? p < 0.2 ? 1.7 - p * 3.5 : 1 : p < 0.12 ? 1.25 - p * 2 : 1);
      });
    }

    // ------------------------------------------------------------------ announcements wait in line
    announce(text, faces, tone) { if (this.says.length < 4 && !this.world.replay) this.says.push({ text: text, faces: Array.isArray(faces) ? faces : null, tone: tone === undefined ? 2 : tone }); }
    announceKo(e, who, by) {
      if (this.world.replay) return;
      var me = this.hero(), s, other = BLAME[e.what] || BLAME.tower;
      if (this.world.chief && e.chief === this.world.myId) { this.says.unshift({ text: 'You knocked out ' + who.name + '!', faces: [this.world.chief, who], tone: 1 - who.team, by: e.chief }); return; }   // by your own towers or your strike
      if (e.run && by && this.openRun(e, by)) return;   // Rebah Dua and more, moba-ui-run.js
      var chief = e.chief ? this.world.m.leaders.find(function (L) { return L.id === e.chief; }) : null;   // struck down by the other Commander: say so, whoever hurt you before
      if (chief && e.who === me.id) { this.says.unshift({ text: e.what === D.command.strike.id ? (chief.team ? 'Durians' : 'The cannons') + ' knocked you out' : chief.name + '\'s tower beat you', faces: [chief, who], tone: 1 - who.team, by: e.chief }); return; }
      if (e.first && by) s = 'First knockout!';
      else if (e.who === me.id) s = by ? by.name + ' knocked you out' : other[0] + ' knocked you out';
      else if (by && by.id === me.id) s = e.streak >= 3 ? e.streak + ' in a row!' : 'You knocked out ' + who.name;
      else if (!by) s = who.name + ' ' + other[1];
      else s = by.name + ' beat ' + who.name;
      // your own news first, and never a long queue of other people's
      var item = { text: s, faces: by ? [by, who] : null, tone: 1 - who.team, by: by ? by.id : 0 };
      if (e.who === me.id || by && by.id === me.id) this.says.unshift(item); else if (this.says.length < 2) this.says.push(item);
    }
    updateSay(dt) {
      if (this.tickRun(dt)) return;
      if (this.saying) { this.saying.left -= dt; if (this.saying.left <= 0) this.hideSay(); return; }
      var n = this.says.shift();
      if (!n) return;
      n.left = this.says.length > 1 ? 1.1 : 1.6; this.saying = n;
      var b = this.box.say, g = this.sayG.clear().setVisible(true), color = D.teams[n.tone] ? D.teams[n.tone].color : C.gold;
      this.put(this.sayT, n.text).setPosition(b.x + b.w / 2, b.y + b.h / 2).setVisible(true).setFontSize(26);
      if (this.sayT.width > b.w - (n.faces ? 100 : 24)) this.sayT.setFontSize(22);
      var wide = Math.min(this.W - 12, Math.ceil(this.sayT.width) + (n.faces ? 104 : 36)); if (wide > b.w) b = { x: Math.round(b.x + b.w / 2 - wide / 2), y: b.y, w: wide, h: b.h };   // long words get a wider box
      n.box = b; this.frame(g, b, C.panel, color);
      this.sayFaces.forEach(function (f, i) { f.setVisible(!!n.faces); if (n.faces) { f.setFrame(n.faces[i].kind + '_face').setScale(1.5).setFlipX(i === 1).setPosition(i ? b.x + b.w - 26 : b.x + 26, b.y + b.h / 2 - 2); g.lineStyle(2, D.teams[n.faces[i].team].color, 1).strokeCircle(i ? b.x + b.w - 26 : b.x + 26, b.y + b.h / 2, 20); } });
    }
    newsBox() { return this.run ? this.runAt : this.saying ? this.saying.box : null; }   // what stands over the field right now
    hideSay() { this.saying = null; this.sayG.setVisible(false); this.sayT.setVisible(false); this.sayFaces.forEach(function (f) { f.setVisible(false); }); }
    levelUp(level) {
      var h = this.hero(), slot = D.unlock.indexOf(level);
      this.number('lv', h.x, h.y - 48, slot > 0 ? 'Level ' + level + ': ' + S.skill(h, slot).name : 'Level ' + level, 'gold');
      this.btns.forEach(function (b) { if (b.slot === slot && slot >= 0) b.glow = 1; });
    }

    // ------------------------------------------------------------------ first match help
    did(id) {
      if (this.store.hints[id]) return;
      if (!HINTS.some(function (q) { return q.id === id; })) return;
      this.store.hints[id] = 1; LC.MobaStore.save(this.store);
      if (this.hint && this.hint.id === id) this.hideHint();
    }
    skipHints() { var s = this.store, lead = !!this.world.chief; HINTS.forEach(function (q) { if (!!q.chief === lead) s.hints[q.id] = 1; }); LC.MobaStore.save(s); LC.Audio.sfx('click'); this.hideHint(); }
    updateHint(dt, m) {
      var h = this.hero(), s = this.store.hints, self = this, lead = !!this.world.chief;
      if (this.panel || this.shopOn || this.trial || this.offer || h.recall > 0 || h.hp <= 0 && !lead || lead && (this.world.picked || this.cMode) || m.phase !== 'play') { if (this.hint) this.hideHint(); return; }
      var bare = lead && this.bare();   // the armour of your Tiang Seri is down: that help comes before any other
      if (bare && this.hint && this.hint.id !== 'ccrew' && !s.ccrew && !LC.MobaCommand.refuse(m, this.world.chief, { do: 'crew' })) this.hideHint();
      if (this.hint) {
        this.hint.t += dt;
        if (this.hint.last && this.hint.t > this.hint.last) this.did(this.hint.id);
        else if (this.hint.t > 1.5 && this.hint.id !== 'move' && !this.hint.when(m, h, s)) this.hideHint();
        else if (this.hintDevice !== this.device || this.hintW !== this.W || this.hintBare !== bare || this.hintPower !== this.powerIcon.visible) this.showHint(this.hint);
        if (this.hint && !this.box.hint.low) { var clear = !(this.aimBy && this.aimBy.drag); this.hintG.setVisible(clear); this.hintT.setVisible(clear); this.hintSkip.setVisible(clear); }   // it leaves Cancel free while a skill is aimed
        return;
      }
      if (m.n % 10) return;
      var next = HINTS.find(function (q) { return !!q.chief === lead && !s[q.id] && q.when(m, h, s); });
      if (next) { next.t = 0; self.showHint(next); }
    }
    showHint(q) {
      this.hint = q; this.hintDevice = this.device; this.hintW = this.W; this.hintBare = !!this.world.chief && this.bare(); this.hintPower = this.powerIcon.visible;
      var b = this.box.hint, low = b.low && this.hintBare ? Math.min(b.low, this.cBtns[3].y - this.cBtns[3].r - 26) : b.low, g = this.hintG.clear().setVisible(true);
      if (low && this.device === 'touch' && this.hintPower) low = Math.min(low, this.box.power.y - 8);
      var hint = this.clickMode() && this.pcHints[q.id] || q[this.device];
      this.hintT.setWordWrapWidth(b.w - 154); this.put(this.hintT, this.withKeys(hint).replace('left thumb', this.left ? 'right thumb' : 'left thumb')); b.h = Math.max(62, Math.ceil(this.hintT.height) + 14); if (b.low) b.y = low - b.h;
      this.frame(g, b, C.panel, C.gold); g.fillStyle(C.row, 1).fillRoundedRect(b.x + b.w - 128, b.y + b.h / 2 - 23, 120, 46, 10); g.lineStyle(2, C.inner, 1).strokeRoundedRect(b.x + b.w - 128, b.y + b.h / 2 - 23, 120, 46, 10);
      this.hintT.setPosition(b.x + 16, b.y + b.h / 2).setVisible(true); this.hintSkip.setPosition(b.x + b.w - 68, b.y + b.h / 2).setVisible(true);
    }
    hideHint() { this.hint = null; this.hintG.setVisible(false); this.hintT.setVisible(false); this.hintSkip.setVisible(false); }
    hintHit(x, y) { var b = this.box.hint; return !!this.hint && x > b.x + b.w - 130 && x < b.x + b.w && y > b.y && y < b.y + b.h; }

    // ------------------------------------------------------------------ panels: a container of drawings, and zones to press
    clearScreen() {
      if (this.screen) this.screen.destroy();
      this.screen = this.add.container(0, 0).setDepth(80); this.zones = []; this.hover = -1; this.screenTick = null; this.focusG.clear(); this.hideTip();
      return this.screen;
    }
    appear() { this.screen.setAlpha(0); this.tweens.add({ targets: this.screen, alpha: 1, duration: 160 }); }   // a panel opens in 160 ms, and closes in 100
    closePanel() { this.panel = null; if (this.screen) { var old = this.screen; this.tweens.add({ targets: old, alpha: 0, duration: 100, onComplete: function () { old.destroy(); } }); this.screen = null; } this.zones = []; this.hover = this.focus = -1; this.screenTick = null; this.focusG.clear(); this.hideTip(); }
    label(x, y, s, size, color, o) { var t = this.text(x, y, s, size, color, o); this.screen.add(t); return t; }
    pic(x, y, frame, scale) { var page = LC.MobaArt.wira.whose(frame); if (page) LC.MobaArt.wira.ensure(this, page); var i = this.add.image(x, y, 'moba', frame).setScale(scale); this.screen.add(i); return i; }
    zone(x, y, w, h, fn, o) { this.zones.push(Object.assign({ x: x, y: y, w: w, h: h, fn: fn }, o || {})); }
    zoneAt(x, y) { for (var i = this.zones.length - 1; i >= 0; i--) { var z = this.zones[i]; if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return i; } return -1; }
    drawFocus() {
      var g = this.focusG.clear(), i = this.hover >= 0 ? this.hover : this.focus, z = this.zones[i];
      if (z && z.fn) g.lineStyle(3, 0xffffff, 0.95).strokeRoundedRect(z.x - 3, z.y - 3, z.w + 6, z.h + 6, 14);
      if (this.panel) this.cursor();
    }
    button(g, x, y, w, h, text, fn, o) {
      o = o || {};
      g.fillStyle(o.main ? 0x8a5c3e : o.on ? C.pick : C.row, 1).fillRoundedRect(x, y, w, h, 12); g.lineStyle(2, o.main || o.on ? C.gold : C.inner, 1).strokeRoundedRect(x + 1, y + 1, w - 2, h - 2, 12);
      this.label(x + w / 2, y + h / 2, text, o.size || 24, o.main || o.on ? '#fff2d2' : TXT, { ox: 0.5 });
      this.zone(x, y, w, h, fn, o);
    }
    showTip(z) {
      var b = this.tipBox; b.removeAll(true);
      var t = this.text(14, 12, z.tip(), 22, TXT, { oy: 0, wrap: 330 }), w = t.width + 28, h = t.height + 24, g = LC.MobaArt.quick(this.add.graphics()); this.frame(g, { x: 0, y: 0, w: w, h: h }, C.panel, C.gold); g.fillStyle(C.panel, 1).fillRoundedRect(4, 4, w - 8, h - 8, 9);
      b.add([g, t]); b.setPosition(Math.round(Math.max(8, Math.min(this.W - w - 8, z.x - w - 12))), Math.round(Math.max(8, Math.min(this.H - h - 8, z.y + z.h / 2 - h / 2)))).setVisible(true);
    }
    hideTip() { this.tipBox.setVisible(false); }
    panelKey(c) {
      if (this.panelKeys && this.panelKeys(c)) return;
      var list = this.zones, dir = { ArrowRight: 1, ArrowDown: 1, Tab: 1, KeyD: 1, KeyS: 1, ArrowLeft: -1, ArrowUp: -1, KeyA: -1, KeyW: -1 }[c];
      if (dir) { this.hover = -1; var n = this.focus; for (var i = 0; i < list.length; i++) { n = (n + dir + list.length) % list.length; if (list[n].fn) break; } this.focus = n; LC.Audio.tap(); this.drawFocus(); }
      else if ((c === 'Enter' || c === 'Space' || c === 'NumpadEnter') && list[this.focus] && list[this.focus].fn) { LC.Audio.tap(); list[this.focus].fn(); }
    }

    // ------------------------------------------------------------------ hero pick
    showPick() {
      this.letGo(); this.dead = null; this.says = []; this.lock = 0;
      if (!this.seed) this.seed = 1 + Math.floor(Math.random() * 1e6);
      this.panel = this.store.role === 'lead' && !this.room ? this.drawLead : this.drawPick; this.previewAt = this.time.now;
      this.layout();
    }
    choose(kind) {
      if (!D.heroes[kind].hp) { LC.MobaSound.play('no'); return; }
      this.kind = kind; this.job = D.heroes[kind].job; this.spell = D.heroes[kind].spell; this.previewAt = this.time.now; this.drawPick();
    }
    drawPick() {
      var self = this, w = this.W, h = this.H, s = this.safe, L = 20 + s.l, R = w - 20 - s.r, T = 14 + s.t, Bt = h - 16 - s.b, wide = R - L, focus = this.focus;
      this.clearScreen(); this.focus = focus;
      var g = LC.MobaArt.quick(this.add.graphics()), mix = this.mix, body = mix ? LC.MobaOwn.kind(mix) : this.kind, H = mix ? LC.MobaOwn.spec(mix) : D.heroes[body], narrow = w < 1000; this.screen.add(g);
      g.fillStyle(0x0f0b16, 0.5).fillRect(0, 0, w, h);
      var room = this.room, back = function () { if (room) self.toRoom(false); else self.world.leave(); }, go = function () { if (!room) self.startMatch(); else if (!mix && room.takenBy(self.kind)) LC.MobaSound.play('no'); else self.toRoom(true); };
      this.button(g, L, T, 54, 48, '<', back, { size: 30, back: 1 });
      this.roleTabs(g, L, T, mix ? 'own' : 'hero');
      // the team that comes with this choice
      this.team = room ? room.people.filter(function (p) { return room.mine() && p.team === room.mine().team && (!p.lead || p.id === room.me); }).map(function (p) { return { kind: p.id === room.me ? body : p.hero, team: 0, bot: p.id !== room.me }; }) : LC.MobaBots.lineup(this.kind, this.job, this.seed, mix);
      var x = R - 8;
      var bots = this.store.bots, bw = narrow ? 106 : 158;
      if (!room) this.button(g, x - bw + 8, T, bw, 48, { easy: 'Easy', normal: 'Normal', hard: 'Hard' }[bots] + (narrow ? '' : ' bots'), function () { self.store.bots = { easy: 'normal', normal: 'hard', hard: 'easy' }[bots]; LC.MobaStore.save(self.store); self.drawPick(); }, { size: 22, bots: 1 });
      if (!room) x -= bw + 4;
      this.team.filter(function (p) { return p.team === 0; }).reverse().forEach(function (p) {
        x -= 48; g.fillStyle(p.bot ? C.row : C.pick, 0.95).fillRoundedRect(x, T + 2, 44, 44, 10); g.lineStyle(2, p.bot ? D.teams[0].color : C.gold, 1).strokeRoundedRect(x + 1, T + 3, 42, 42, 10); self.pic(x + 22, T + 24, p.kind + '_face', 1.5);
      });
      // a card for each hero, role by role: three rows, and one more when there are many
      var top = T + 62, foot = 62, cols = this.gridCols(), snug = cols > 4 && wide < 1200, cw = wide * (snug ? 0.57 : wide < 1000 ? 0.565 : 0.54), gap = snug ? 5 : wide < 1000 ? 7 : 10, rows = Math.ceil(D.order.length / cols), cardW = (cw - gap * (cols - 1)) / cols, cardH = Math.min(210, (Bt - foot - 12 - top - gap * (rows - 1)) / rows), colX = L, says = cardH >= 140, big = cardH >= 172 && cardW >= 146 ? 3 : 2;   // says: there is room for the role under the name
      if (mix) this.drawOwn(g, L, top, cw, Bt - foot - 12 - top);
      else D.order.forEach(function (k, i) {
        var q = D.heroes[k], open = !!q.hp, by = room && room.takenBy(k), cx = colX + (i % cols) * (cardW + gap), cy = top + Math.floor(i / cols) * (cardH + gap), on = k === self.kind, floor = cy + cardH - (says ? 54 : 32), G = D.rise.gifts[LC.MobaRise.cat({ kind: k })];
        g.fillStyle(on ? C.pick : C.panel, open ? 0.95 : 0.72).fillRoundedRect(cx, cy, cardW, cardH, 12); g.lineStyle(on ? 3 : 2, on ? C.gold : open ? C.edge : C.inner, 1).strokeRoundedRect(cx + 1, cy + 1, cardW - 2, cardH - 2, 12);
        if (open) {
          g.fillStyle(0x181425, 0.35).fillEllipse(cx + cardW / 2, floor - 1, 23 * big, 5 * big);
          var im = self.figure(cx + cardW / 2 - (big > 2 ? 4 : 2), floor, k, big, floor - cy - 4), name = by && !says ? by.name : q.short;
          self.label(cx + cardW / 2, cy + cardH - (says ? 37 : 15), name, says && cardW > 134 ? 24 : 22, by && !says ? '#79e6da' : on ? '#fff2d2' : TXT, { ox: 0.5 }); if (says) self.label(cx + cardW / 2, cy + cardH - 14, by ? by.name : q.friends ? 'Three in one' : q.role, 22, by ? '#79e6da' : QUIET, { ox: 0.5 });
          g.fillStyle(0x181425, 1).fillCircle(cx + 14, cy + 14, 7.5).fillStyle(G.color, 1).fillCircle(cx + 14, cy + 14, 5.5);   // the colour of the aura this hero can win
          if (by) im.setAlpha(0.35);   // a teammate has this one
          self.zone(cx, cy, cardW, cardH, function () { if (by) LC.MobaSound.play('no'); else self.choose(k); }, { card: k });
        } else { self.pic(cx + cardW / 2, cy + cardH * 0.34, 'ic_lock', 2).setAlpha(0.6); self.label(cx + cardW / 2, cy + cardH - 52, q.short, 24, QUIET, { ox: 0.5 }); self.label(cx + cardW / 2, cy + cardH - 24, cardW < 135 ? 'Soon' : 'Coming soon', 22, '#9a8a7c', { ox: 0.5 }); }
      });
      var cardsEnd = top + (cardH + gap) * rows - gap;
      // the chosen one
      var dx = L + wide * 0.58, dw = R - dx, dh = Bt - foot - 12 - top;
      this.frame(g, { x: dx, y: top, w: dw, h: dh });
      var tall = mix ? Math.max(144, dh - (narrow ? 330 : 280)) : Math.max(96, dh - (narrow ? 330 : 300)), roomy = dw > 400 || tall > 200, px = dx + (body === 'belalang' || body === 'tanggang' ? 62 : body === 'sekawan' ? 92 : body === 'bualang' ? 94 : 76), py = top + tall - 12;   // a long blowpipe needs room
      g.fillStyle(0x2f4a34, 1).fillRoundedRect(dx + 12, top + 12, 150, tall - 8, 10); g.fillStyle(0x181425, 0.4).fillEllipse(px, py, 84, 18);
      var F = H.friends, name = H.name; if (F) { H = F[this.pal = this.pal || 0]; body = H.key; }   // Sekawan: one of the three at a time, each with his own numbers and skills
      var show = this.pic(px, py, body + '_stand0', 3); show.setOrigin(0.5, LC.MobaArt.anchor[body + '_stand0']);
      this.screenTick = function (time) {   // the hero stands, walks, and then shows the blows and the skills
        if (!show.active) return;
        var f = LC.MobaMoves.preview(body, (time - self.previewAt) / 1000, H), cat = f.indexOf('rimau') === 0;
        show.setFrame(f).setScale(cat ? 2 : 3).setX(cat ? dx + 87 : px);   // the tiger is long: smaller, to fit its box
        var k = show.scaleX, w = show.width, from = Math.max(0, Math.ceil(w / 2 - (show.x - dx - 12) / k)), to = Math.min(w, Math.floor(w / 2 + (dx + 162 - show.x) / k)); show.setCrop(from, 0, to - from, show.height);   // the picture is a window: a long blow does not cover the words beside it
      };
      this.label(dx + 176, top + (mix ? 27 : 32), F ? 'Sekawan' : H.name, 30, GOLD);
      if (mix) { var comes = this.label(dx + 176, top + 43, H.title, 22, QUIET, { oy: 0, wrap: dw - 186 }); if (43 + comes.height > tall - 93) comes.destroy(); }   // what comes with the weapon, if there is room
      else if (F) this.friendTabs(g, F, dx + 176, top + 48, dw - 186, tall - 102);
      else { this.label(dx + 176, top + 62, H.role + ', ' + H.level.toLowerCase(), 22, TXT); if (roomy) this.label(dx + 176, top + 76, H.title.charAt(0).toUpperCase() + H.title.slice(1), 22, QUIET, { oy: 0, wrap: dw - 186 }); }
      this.auraButton(g, dx + 176, top + tall - (mix ? 42 : 46), dw - 188); if (mix) this.lookButton(g, dx + 176, top + tall - 93, dw - 188);
      H.skills.forEach(function (sk, i) {
        var y = top + tall + 10 + i * ((dh - tall - 20) / 3), rh = (dh - tall - 20) / 3 - 6;
        g.fillStyle(C.row, 1).fillRoundedRect(dx + 12, y, dw - 24, rh, 10); g.lineStyle(i === 2 ? 3 : 2, i === 2 ? 0xffc94a : C.edge, 1).strokeCircle(dx + 48, y + rh / 2, 28); self.pic(dx + 48, y + rh / 2, 'ic_' + sk.id, 2);
        self.label(dx + 88, y + 18, sk.name, 24, i === 2 ? '#ffd166' : TXT); self.label(dx + 88, y + 31, sk.text, 22, QUIET, { oy: 0, wrap: dw - 112 });
        self.zone(dx + 12, y, dw - 24, rh, null, { tip: function () { return self.numbersOf(H, sk, i); } });
      });
      // job and start
      var y = Bt - foot, jw = (cw - 62 - gap * 3) / 4;
      this.label(L, y + 30, 'Job', 24, TXT, { stroke: 3 });
      JOBS.forEach(function (j, i) { self.button(g, L + 62 + i * (jw + gap), y, jw, 60, j[1], function () { self.job = j[0]; self.drawPick(); }, { on: self.job === j[0] || self.job === 'bottom2' && j[0] === 'bottom', job: j[0] }); });
      D.spellOrder.forEach(function (id, i) {   // the battle spell: hold one, or point at it, to read what it does
        var sx = dx + i * 66, on = self.spell === id, q = D.spells[id];
        g.fillStyle(on ? C.pick : C.row, 1).fillRoundedRect(sx, y, 60, 60, 12); g.lineStyle(on ? 3 : 2, on ? C.gold : C.inner, 1).strokeRoundedRect(sx + 1, y + 1, 58, 58, 12);
        self.pic(sx + 30, y + 30, 'ic_sp_' + id, 2).setAlpha(on ? 1 : 0.6);
        self.zone(sx, y, 60, 60, function () { self.spell = id; self.drawPick(); self.showTip(self.zones.find(function (z) { return z.spell === id; })); }, { spell: id, tip: function () { return 'Battle spell: ' + q.name + '\n' + q.text + '\nReady again after ' + q.cd + ' s.'; } });
      });
      this.button(g, dx + 202, y, dw - 202, 60, room ? 'Done' : dw > 440 ? 'START MATCH' : 'START', go, { main: 1, size: 30, start: 1 });
      this.cardsEnd = cardsEnd;
      this.panelKeys = function (c) {
        if (c === 'Tab') { LC.Audio.tap(); self.nextTab(); return true; }
        if (c === 'KeyR') { LC.Audio.tap(); self.openAuras(); return true; }
        if (mix && c === 'KeyL') { LC.Audio.tap(); self.openLook(); return true; }
        if (F && c === 'KeyZ') { LC.Audio.tap(); self.pal = (self.pal + 1) % 3; self.previewAt = self.time.now; self.drawPick(); return true; }
        if (mix && self.ownKey(c)) return true;
        function go2(by) { for (var N = D.order.length, i = D.order.indexOf(self.kind), t = 0; t < N; t++) { i = (i + by + N) % N; if (D.heroes[D.order[i]].hp && !(room && room.takenBy(D.order[i]))) { self.choose(D.order[i]); return; } } }   // past those a friend has
        var n = /^(Digit|Numpad)[1-7]$/.test(c) ? +c.slice(-1) : 0;
        if (n > 4) { self.spell = D.spellOrder[n - 5]; LC.Audio.tap(); self.drawPick(); return true; }
        if (n) { self.job = JOBS[n - 1][0]; LC.Audio.tap(); self.drawPick(); return true; }
        var step = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1, ArrowDown: cols, KeyS: cols, ArrowUp: -cols, KeyW: -cols }[c];
        if (step) { LC.Audio.tap(); go2(step); return true; }
        if (/^(Enter|NumpadEnter|Space)$/.test(c)) { LC.Audio.tap(); go(); return true; }
        if (c === 'Escape') { back(); return true; }
        return true;
      };
      this.drawFocus();
    }
    gridCols() { return D.order.length > 12 && this.W >= 1000 ? 5 : 4; }
    figure(x, y, k, scale, room) {   // a hero who stands there, for a card. room: px over the feet. The later ones have a picture for it, so that nobody has to paint their whole page
      var f = k + (LC.MobaCast.heroes[k] ? '_card' : '_stand0'), im = this.pic(x, y, f, Math.min(scale, room / (LC.MobaArt.height[k] + 2))); return im.setOrigin(0.5, LC.MobaArt.anchor[f]);
    }
    // Kudin, Leman and Sani on the hero page: a face each, with his role under it. h: how much room there is
    friendTabs(g, F, x, y, w, h) {
      var self = this, cw = w / 3, now = F[this.pal], tall = h > 118;
      F.forEach(function (f, i) {
        var cx = Math.round(x + cw * (i + 0.5)), on = i === self.pal, r = 25;
        g.fillStyle(LC.MobaUIScene.ROLE[f.role], on ? 1 : 0.55).fillCircle(cx, y + 28, r); g.lineStyle(on ? 4 : 2, on ? C.gold : C.edge, 1).strokeCircle(cx, y + 28, r); self.pic(cx, y + 28, f.key + '_face', 1.5).setAlpha(on ? 1 : 0.75);
        self.label(cx, y + 66, w < 230 ? { Tank: 'Tank', Fighter: 'Fight', Mage: 'Mage' }[f.role] : f.role, 22, on ? '#fff2d2' : QUIET, { ox: 0.5 });
        self.zone(cx - cw / 2, y, cw, 78, function () { self.pal = i; self.previewAt = self.time.now; self.drawPick(); }, { pal: i });
      });
      if (tall) this.label(x + 2, y + 82, now.name + ': ' + now.says.charAt(0).toLowerCase() + now.says.slice(1), 22, TXT, { oy: 0, wrap: w });
    }
    numbersOf(H, sk, i) {
      var t = sk.name + '\n', dmg = sk.dmg ? 'Damage ' + sk.dmg[0] + ', +' + sk.dmg[1] + ' a level, +' + Math.round(sk.dmg[2] * 100) + '% of Power.\n' : '';
      if (sk.shield) dmg = 'Shield ' + sk.shield[0] + ', +' + sk.shield[1] + ' a level, for ' + sk.last + ' s.\n';
      if (sk.tiger) dmg += 'A tiger for ' + sk.tiger + ' s: claws hit ' + Math.round((H.tiger.blow - 1) * 100) + '% harder, you run ' + Math.round(H.tiger.fast * 100) + '% faster, and ' + H.skills[0].name + ' becomes a leap.\nSlows and stuns on friends end.\n';
      if (sk.fear) dmg += 'They run from you for ' + sk.fear + ' s and can do nothing else.\n';
      if (sk.charm) dmg += 'They walk to you for ' + sk.charm + ' s and can do nothing else.\n';
      if (sk.sip) dmg += 'Heals you by ' + Math.round(sk.sip * 100) + '% of the harm to heroes.\n';
      if (sk.hide) dmg += 'Unseen for ' + sk.hide + ' s' + (sk.ambush ? ', ' + Math.round(sk.fast * 100) + '% faster, and your next blow does ' + Math.round(sk.ambush * 100) + '% more' : '') + '.\n';
      if (sk.guard) dmg += 'A shield for you: ' + sk.guard[0] + ', +' + sk.guard[1] + ' a level, for ' + (sk.keep || sk.last) + ' s.\n';
      if (sk.join) dmg += 'Then the other two fight beside you for ' + sk.last + ' s: your blows hit ' + Math.round(sk.join * 100) + '% harder.\n';
      if (sk.pound) dmg += 'All that in ' + sk.ticks + ' blows. Each stuns for ' + sk.pound + ' s.\n';
      if (sk.stone) dmg += 'Stone for ' + sk.wait + ' s: nobody can attack you, you heal ' + Math.round(sk.rest[0] * 100) + '% of your full health, and you cannot move.\n';
      if (sk.heal) dmg = 'Heals ' + (sk.all ? 'each of you ' : '') + sk.heal[0] + ', +' + sk.heal[1] + ' a level, +' + Math.round(sk.heal[2] * 100) + '% of Power.\n';
      if (sk.veil) dmg = 'Shield ' + sk.veil[0] + ', +' + sk.veil[1] + ' a level, +' + Math.round(sk.veil[2] * 100) + '% of Power, for ' + sk.last + ' s. ' + Math.round(sk.haste * 100) + '% faster for ' + sk.hasteFor + ' s.\n';
      if (sk.parry) dmg = 'Blocks for ' + sk.wait + ' s. After a block: damage ' + sk.back.dmg[0] + ', +' + sk.back.dmg[1] + ' a level, +' + Math.round(sk.back.dmg[2] * 100) + '% of Power, and a stun of ' + sk.back.stun + ' s.\n';
      if (sk.mist) dmg += 'Hidden until you strike, or an enemy comes very near.\n';
      if (sk.fast) dmg += 'Friends run ' + Math.round(sk.fast * 100) + '% faster on it.\n';
      if (sk.mend) dmg += 'Friends in it heal ' + sk.mend[0] + ', +' + sk.mend[1] + ' a level, in ' + sk.last + ' s.\n';
      if (sk.bind) dmg += 'Tied for ' + sk.bind + ' s: no walking, no leaping.\n';
      if (sk.refund) dmg += 'If it hits a hero, ready again after ' + (sk.cd * sk.refund).toFixed(0) + ' s.\n';
      if (sk.fury) dmg = 'Attacks ' + Math.round(sk.fury * 100) + '% faster and heals ' + Math.round(sk.drain * 100) + '% of the damage done, for ' + sk.last + ' s.\n';
      return t + dmg + (sk.stun ? (sk.draw ? 'In the air for ' : 'Stuns for ') + sk.stun + ' s.\n' : '') + (sk.slow ? 'Slows by ' + Math.round(sk.slow * 100) + '% for ' + sk.slowFor + ' s.\n' : '') + (sk.stack ? 'Each lies there for ' + sk.last + ' s. Press the skill while it recharges to set them all off.\n' : '') + 'Ready again after ' + sk.cd + ' s.' + (D.unlock[i] > 1 ? '\nOpens at level ' + D.unlock[i] + '.' : '');
    }
    prepare() {   // a clean slate for the next match
      this.resetChief(); this.reelSeen = false; this.reelWait = 0;
      this.closePanel(); this.panelKeys = null; this.letGo(); this.closeRun(); this.closeTrial(); this.trialAnswer = null; this.wasFull = false; this.dead = null; this.says = []; this.lock = 0; this.walked = 0; this.shakeBtn = {}; this.asked = {}; this.wantSpell = 0; this.closeShop(); this.boardPin = this.boardHeld = false;
      this.btns.forEach(function (b) { b.was = b.glow = 0; });
      this.numbers.forEach(function (n) { n.life = 0; n.t.setVisible(false); }); this.hideSay(); this.hideHint();
    }
    // v3.95: the pictures of everybody in the match, one hero at a time behind the loading screen. Then go() starts it
    raise(sub, heroes, least, go) {
      var W = this.world, A = LC.MobaArt.wira;
      LC.Loading.run({ title: 'Lima Pendekar 5v5', sub: sub, tips: LC.MobaTips, least: least, steps: [
        { say: 'Calling the ten heroes…', share: 65, work: function () { return A.keeping(W, 'next', LC.MobaMoves.kinds(heroes)); } },
        { say: 'Waking the spirits of the field…', share: LC.MobaEarly.done() ? 1 : 60, work: function () { return LC.MobaEarly.rest(W); } },   // v3.127: what the match would otherwise stop for
        { say: 'Raising the towers…', share: 35, late: true, work: function* () { go(); A.keep(W, 'next', []); yield; } }
      ] });
    }
    startMatch() {
      if (LC.Loading.isOpen) return;
      var self = this;
      this.store.hero = this.kind; this.store.job = this.job; this.store.spell = this.spell; LC.MobaStore.save(this.store);
      var lead = this.store.role === 'lead' ? this.store.lead === 'panglima' ? 1 : 0 : -1, mix = this.mix, heroes = lead < 0 ? LC.MobaBots.lineup(this.kind, this.job, this.seed, mix) : LC.MobaBots.roster([], this.seed), seed = this.seed;   // a Commander has five bots, and so have the others
      this.seed = 1 + Math.floor(Math.random() * 1e6);
      if (lead < 0) { heroes[0].spell = this.spell; heroes[0].aura = this.store.aura; }
      LC.Audio.tap('go');
      this.raise('Five against five', heroes, 800, function () {
        self.prepare(); if (lead < 0) LC.MobaBadges.begin();
        self.world.startMatch(heroes, seed, self.store.bots, null, [0, 1].map(function (t) { return { bot: t !== lead }; }), lead);
        self.layout();
      });
    }

    // ------------------------------------------------------------------ the scoreboard. The match goes on behind it
    buildBoard() {
      var self = this;
      this.boardG = LC.MobaArt.quick(this.add.graphics()).setDepth(54).setVisible(false); this.boardDots = LC.MobaArt.quick(this.add.graphics()).setDepth(54.5).setVisible(false);
      function t(size, color, ox) { return self.text(0, 0, '', size, color, { ox: ox, depth: 55 }).setVisible(false); }
      this.boardHead = [0, 1].map(function (n) { return self.put(t(22, D.teams[n].css, 0), D.teams[n].name); });
      this.boardFoot = this.put(t(22, QUIET, 0.5), 'Knockouts / falls / helps, items, manik. Dots: comebacks');
      this.boardRows = []; this.boardLeads = ['nakhoda', 'panglima'].map(function (k) { return { face: self.add.image(0, 0, 'moba', k + '_face').setDepth(55).setScale(1.25).setVisible(false), name: t(22, TXT, 0), work: t(22, QUIET, 0), bag: t(22, '#ffd166', 1) }; });
      for (var i = 0; i < 10; i++) this.boardRows.push({ face: this.add.image(0, 0, 'moba', 'badang_face').setDepth(55).setScale(1.25).setVisible(false), level: t(22, QUIET, 0.5), name: t(22, TXT, 0), score: t(22, TXT, 1), manik: t(22, '#ffd166', 1),
        items: D.places.map(function () { return self.add.image(0, 0, 'moba', 'ic_it_keris').setDepth(55).setVisible(false); }) });
    }
    placeBoard() {
      var b = this.box.board, g = this.boardG.clear(), half = (b.w - 36) / 2, m = this.world.m, lead = !!(m && m.leaders && m.leaders.length), step = lead ? 46 : 51, tall = this.boardTall = step - 4, l1 = lead ? 12 : 14, l2 = lead ? 31 : 34; b.h = lead ? 348 : 326;   // six rows are a little lower than five
      this.frame(g, b, C.panel, C.gold); this.boardFoot.setPosition(b.x + b.w / 2, b.y + b.h - 17);
      for (var i = 0; i < 10; i++) {
        var t = i < 5 ? 0 : 1, x = b.x + 12 + t * (half + 12), y = b.y + 38 + i % 5 * step, r = this.boardRows[i];
        if (i % 5 === 0) { this.mark(g, t, x + 14, b.y + 20, 8); this.boardHead[t].setPosition(x + 32, b.y + 20); }
        g.fillStyle(C.row, 1).fillRoundedRect(x, y, half, tall, 8);
        r.x = x; r.y = y; r.w = half;
        r.face.setPosition(x + 24, y + tall / 2); r.level.setPosition(x + 62, y + tall / 2); r.name.setPosition(x + 86, y + l1); r.score.setPosition(x + half - 12, y + l1); r.manik.setPosition(x + half - 12, y + l2);
        r.items.forEach(function (im, n) { im.setPosition(r.x + 97 + n * 27, r.y + l2); });
      }
      this.boardLeads.forEach(function (r, t) {   // the Commanders, under their five
        var x = b.x + 12 + t * (half + 12), y = b.y + 38 + 5 * step; r.on = lead; r.x = x; r.y = y; r.w = half; if (!lead) return;
        g.fillStyle(C.row, 1).fillRoundedRect(x, y, half, tall, 8);
        r.face.setPosition(x + 24, y + tall / 2); r.name.setPosition(x + 86, y + l1); r.work.setPosition(x + 86, y + l2); r.bag.setPosition(x + half - 12, y + l1);
      });
      this.boardNext = 0;
    }
    showBoard(on) {
      if (on === this.boardOn) return;
      this.boardOn = on; this.boardNext = 0; this.drawFrames(); if (on) this.placeBoard();
      this.boardLeads.forEach(function (r) { [r.face, r.name, r.work, r.bag].forEach(function (o) { o.setVisible(on && r.on); }); });
      [this.boardG, this.boardDots, this.boardFoot].concat(this.boardHead).forEach(function (o) { o.setVisible(on); });
      this.boardRows.forEach(function (r) { [r.face, r.level, r.name, r.score, r.manik].forEach(function (o) { o.setVisible(on); }); if (!on) r.items.forEach(function (o) { o.setVisible(false); }); });
    }
    updateBoard(m, time) {
      this.showBoard((this.boardPin || this.boardHeld) && !this.panel && this.world.mode === 'play');
      if (!this.boardOn || time < this.boardNext) return;
      this.boardNext = time + 200;
      var self = this, g = this.boardDots.clear(), n = [0, 0];
      this.boardLeads.forEach(function (r, t) {
        var L = r.on && m.leaders[t]; if (!L) return;
        if (L === self.world.chief) g.lineStyle(2, C.gold, 1).strokeRoundedRect(r.x + 1, r.y + 1, r.w - 2, self.boardTall - 2, 8);
        self.put(r.name, L.name); self.put(r.work, 'Stopped ' + L.stopped + ', beat ' + L.kos + (L.kos === 1 ? ' hero' : ' heroes'));
        self.put(r.bag, t === self.world.side ? Math.floor(L.bekal) : '');
      });
      m.heroes.forEach(function (h) {
        var r = self.boardRows[h.team * 5 + n[h.team]++], out = h.hp <= 0;
        if (h.id === self.hero().id) g.lineStyle(2, C.gold, 1).strokeRoundedRect(r.x + 1, r.y + 1, r.w - 2, self.boardTall - 2, 8);
        r.face.setFrame(h.kind + '_face').setAlpha(out ? 0.4 : 1);
        self.put(r.level, out ? Math.max(1, Math.ceil(h.back - m.t)) + ' s' : h.level, 0, out ? '#ff8a72' : QUIET);   // out: the seconds until they are back
        for (var u = 0; u < h.rises; u++) { g.fillStyle(0x181425, 1).fillCircle(r.x + 50 - u * 11, r.y + self.boardTall - 7, 6); LC.MobaRise.dot(g, LC.MobaRise.cat(h), u + 1, r.x + 50 - u * 11, r.y + self.boardTall - 7, 4, out ? 0.5 : 1); }   // how often they rose. The last one is the rainbow
        self.put(r.name, h.name).setAlpha(out ? 0.55 : 1); self.put(r.score, h.kos + ' / ' + h.falls + ' / ' + h.helps); self.put(r.manik, Math.floor(h.manik));
        r.items.forEach(function (im, i) { var id = h.items[i]; im.setVisible(!!id); if (!id) return; im.setFrame('ic_it_' + id).setAlpha(out ? 0.5 : 1); if (h.tiers[i] > 1) g.lineStyle(2, h.tiers[i] > 2 ? 0xffd166 : 0xd5e2f0, out ? 0.5 : 1).strokeRoundedRect(im.x - 12, im.y - 11, 24, 22, 5); });   // silver: level 2, gold: level 3
      });
    }

    // ------------------------------------------------------------------ knocked out
    knockedOut(e) { this.letGo(); this.lock = 0; this.hideHint(); this.world.roam = null; this.dead = { recap: e.recap, by: e.by, roam: false }; this.drawDead(); this.appear(); }
    drawDead() {
      var self = this, m = this.world.m, d = this.dead, w = this.W, h = this.H, fold = !!this.store.deadFold, bw = fold ? 236 : 420, b = { x: Math.round(w / 2 - bw / 2), y: this.box.say.y + 58, w: bw, h: fold ? 52 : 88 + Math.max(1, d.recap.length) * 32 + LC.MobaAura.strip }, focus = this.focus, ax = b.x + b.w - 32, ay = b.y + 27, keys = this.device === 'keys';
      this.clearScreen(); this.focus = focus;
      if (this.trial) { d.t = null; return; }   // the small game has the place
      var g = LC.MobaArt.quick(this.add.graphics()); this.screen.add(g); this.screen.setDepth(44);
      this.frame(g, b); d.t = this.label(fold ? b.x + 20 : w / 2, b.y + (fold ? 26 : 28), '', fold ? 26 : 30, GOLD, { ox: fold ? 0 : 0.5 });
      // fold it away to see the field, or open it again
      g.lineStyle(4, 0xffe6b0, 1).beginPath(); g.moveTo(ax - 9, ay + (fold ? -5 : 5)); g.lineTo(ax, ay + (fold ? 5 : -5)); g.lineTo(ax + 9, ay + (fold ? -5 : 5)); g.strokePath();
      if (keys) this.label(ax - 26, ay, 'H', 22, QUIET, { ox: 0.5 });
      if (fold) this.zone(b.x, b.y, b.w, b.h, function () { self.foldDead(); }); else { this.zone(b.x + b.w - 72, b.y + 4, 68, 48, function () { self.foldDead(); }); this.label(w / 2, b.y + 60, d.recap.length ? 'What hurt you' : 'Back at the fountain soon', 22, QUIET, { ox: 0.5 }); }
      if (!fold) d.recap.forEach(function (r, i) {
        var by = S.find(m, +r.from), y = b.y + 92 + i * 32, hero = by && by.type === 'hero', H = hero && S.spec(by), sk = hero && H.skills.concat(H.tiger ? H.tiger.leap : []).find(function (q) { return q.id === r.what; });
        if (hero) self.pic(b.x + 30, y - 1, by.kind + '_face', 1.1);
        self.label(b.x + 54, y, hero ? by.name + ': ' + (sk ? sk.name : r.what === 'burn' ? 'Pepper' : r.what === 'duri' ? 'Baju Landak' : 'Attacks') : POWER[r.what] || SOURCE[r.from] || 'Laskar', 22, TXT); self.label(b.x + b.w - 20, y, r.amount, 22, '#ff8a72', { ox: 1 });
      });
      if (!fold) this.auraStrip(g, b.x, b.y + b.h - LC.MobaAura.strip, b.w);   // how to get your aura, moba-ui-aura.js
      // watch a teammate
      var mates = m.heroes.filter(function (q) { return q.team === self.world.side && q.id !== self.hero().id; }), x0 = w / 2 - mates.length * 42, y0 = Math.max(h - 168 - this.safe.b, Math.min(h - 80 - this.safe.b, b.y + b.h + 44));
      var say = this.label(w / 2, y0 - 22, 'Drag to look around, or watch a teammate', 22, TXT, { ox: 0.5 });
      g.fillStyle(C.panel, 0.88).fillRoundedRect(w / 2 - say.width / 2 - 14, y0 - 38, say.width + 28, 32, 10);
      mates.forEach(function (q, i) {
        var x = x0 + i * 84 + 6, on = !self.world.roam && self.world.watch === q.id - 1;
        g.fillStyle(on ? C.pick : C.panel, 0.95).fillRoundedRect(x, y0, 72, 72, 12); g.lineStyle(on ? 3 : 2, on ? C.gold : C.edge, 1).strokeRoundedRect(x + 1, y0 + 1, 70, 70, 12);
        self.pic(x + 36, y0 + 36, q.kind + '_face', 2); if (self.device === 'keys') self.label(x + 12, y0 + 12, i + 1, 22, GOLD, { ox: 0.5, stroke: 4 }); self.zone(x, y0, 72, 72, function () { self.watchMate(i + 1); });
      });
    }
    watchMate(n) {
      var self = this, q = this.world.m.heroes.filter(function (u) { return u.team === self.world.side && u.id !== self.hero().id; })[n - 1];
      if (!q) return;
      this.world.watch = this.world.watch === q.id - 1 && !this.world.roam ? this.world.me : q.id - 1; this.world.roam = null;   // from a look around, back to them
      this.drawDead();
    }
    foldDead() { this.store.deadFold = !this.store.deadFold; LC.MobaStore.save(this.store); this.drawDead(); }
    updateDead(m, dt) {
      if (!this.dead) return;
      var h = this.hero(), W = this.world, x, y;
      if (h.hp > 0 || m.phase !== 'play') { this.dead = this.panBy = W.roam = null; if (!this.panel) this.closePanel(); return; }
      if (this.panel) return;
      if (this.playing() && !this.trialOn()) { x = this.held('right') - this.held('left'); y = this.held('down') - this.held('up'); if (x || y) W.roamBy(x * dt * 760 / W.zoom, y * dt * 760 / W.zoom); }
      if (W.greyFx) W.grey(true, !!W.roam || W.watch !== W.me);
      if (this.deadW !== this.W + this.device || this.dead.roam !== !!W.roam) { this.deadW = this.W + this.device; this.dead.roam = !!W.roam; this.drawDead(); }
      if (this.dead.t) this.put(this.dead.t, 'Back in ' + Math.ceil(h.back - m.t));
    }

    // ------------------------------------------------------------------ menu
    openMenu() {
      if (this.world.mode !== 'play' || this.panel) return;
      this.letGo(); this.closeShop(); this.world.paused = !this.world.online; this.focus = 0; this.hideHint();
      this.panel = this.drawMenu; this.drawMenu(); this.appear();
    }
    back() {   // Esc on a phone: the Android back button
      if (this.world.skipFinale()) return;
      if (this.world.replay) { this.skipReel(); return; }
      if (this.panel === this.drawMvp) { this.toRanking(); return; }
      if (this.panel === this.drawRanking) { this.toTable(); return; }
      if (this.panel === this.drawAuras) { this.closeAuras(); return; }
      if (this.panel === this.drawSkills) { this.closeSkills(); return; }
      if (this.panel === this.drawLook) { this.closeLook(false); return; }
      if (this.world.mode === 'play') { if (this.panel) this.resume(); else this.openMenu(); } else if (this.room && (this.panel === this.drawPick || this.panel === this.drawLead)) this.toRoom(false); else this.world.leave();
    }
    resume() { this.closePanel(); this.panelKeys = null; this.world.paused = false; this.deadW = ''; this.cursorIs = null; }

    // ------------------------------------------------------------------ result
    showResult(show) {   // show: the Tiang Seri is coming down, and the scene opens the result when it has
      var s = this.store, self = this;
      if (show) { this.closePanel(); this.panelKeys = null; }
      this.letGo(); this.closeTrial(); this.closeShop(); this.hideHint(); this.dead = null; this.says = []; this.closeRun(); this.hideSay();
      s.played++; if (this.world.m.winner === this.world.side) s.won++;
      LC.MobaStore.save(s); this.countMvp();   // moba-ui-badges.js
      if (!show) { this.time.delayedCall(s.talk === 'off' ? 500 : 3400, function () { self.openResult(); }); return; }   // Sang Murai has the last word
      this.bands = 0; this.showMatchParts();
      this.says = [{ text: this.world.m.winner === this.world.side ? 'The enemy Tiang Seri falls!' : 'Your Tiang Seri falls!', tone: this.world.m.winner }];
    }
    openResult() {
      if (this.world.mode !== 'done' || this.world.replay || this.panel === this.drawResult || this.panel === this.drawMvp || this.panel === this.drawRanking || this.openReel(true)) return;   // the replay first: moba-ui-replay.js
      this.hideSay(); this.showMvp();   // moba-ui-mvp.js: the best of each team first, then all ten in order, then the whole table
    }
    toTable() { this.focus = 0; this.panel = this.drawResult; this.drawResult(); this.appear(); }
    tickFinale(dt) {   // only the news and two dark bands, so that nothing hides the tower
      var F = this.world.finale, g = this.hud, q = F.shown ? 0 : 1, b;
      this.bands += (q - this.bands) * Math.min(1, dt * 7); b = Math.round(54 * this.bands);
      g.clear(); if (b > 0) g.fillStyle(0x0f0b16, 0.92).fillRect(0, 0, this.W, b).fillRect(0, this.H - b, this.W, b);
      if (this.saying && !F.shown) this.saying.left = 9;
      this.updateSay(dt); this.cursor();
    }
    highlight() {   // one thing you did better than anyone, or at least a kind word
      if (this.world.chief) return this.leadPraise();
      var m = this.world.m, me = this.hero(), won = S.honours(m)[me.id];
      if (me.most >= 3) return LC.MobaRun.names[me.most][2];
      if (won.length) return won[0];
      if (me.best >= 3) return 'Streak of ' + me.best;
      if (me.falls <= 1) return 'Hard to catch';
      return me.level >= 10 ? 'Reached level 10' : 'Never gave up';
    }
    drawResult() {
      var self = this, m = this.world.m, w = Math.min(920, this.W - 24), lead = m.leaders.length ? 54 : 0, h = 520 + lead, x = Math.round(this.W / 2 - w / 2), y = Math.round(this.H / 2 - h / 2), focus = this.focus, won = m.winner === this.world.side, kos = [0, 0], prizes = S.honours(m), order = S.ranking(m).teams;
      kos = [S.kos(m, 0), S.kos(m, 1)];
      this.clearScreen(); this.focus = focus;
      var g = LC.MobaArt.quick(this.add.graphics()); this.screen.add(g);
      g.fillStyle(0x0f0b16, 0.55).fillRect(0, 0, this.W, this.H); this.frame(g, { x: x, y: y, w: w, h: h }, C.panel, won ? C.gold : C.edge);
      this.label(this.W / 2, y + 40, won ? 'Victory' : 'Defeat', 46, won ? '#ffd166' : '#ff9276', { ox: 0.5 });
      this.label(this.W / 2, y + 78, won ? 'The enemy Tiang Seri has fallen' : 'Your Tiang Seri has fallen', 22, QUIET, { ox: 0.5 });
      this.label(x + 30, y + 40, kos[0] + ' : ' + kos[1], 34, TXT); this.label(x + 30, y + 78, Math.floor(m.t / 60) + ':' + ('0' + Math.floor(m.t % 60)).slice(-2), 22, QUIET);
      var word = this.label(x + w - 24, y + 58, this.highlight(), 22, GOLD, { ox: 1 }); this.pic(word.x - word.width - 28, y + 57, 'ic_star', 2);
      var half = (w - 60) / 2;
      [0, 1].forEach(function (t) {
        var tx = x + 20 + t * (half + 20), ty = y + 104;
        self.mark(g, t, tx + 14, ty + 16, 9); self.label(tx + 32, ty + 16, D.teams[t].name, 22, D.teams[t].css); self.label(tx + half - 8, ty + 16, 'Manik earned', 22, QUIET, { ox: 1 });
        order[t].map(function (b) { return S.find(m, b.id); }).forEach(function (q, i) {   // the best first
          var ry = ty + 36 + i * 54, mine = q.id === self.hero().id;
          g.fillStyle(mine ? C.pick : C.row, 1).fillRoundedRect(tx, ry, half, 48, 10); if (mine) g.lineStyle(2, C.gold, 1).strokeRoundedRect(tx + 1, ry + 1, half - 2, 46, 10);
          self.pic(tx + 28, ry + 17, q.kind + '_face', 1.5); var over = LC.MobaArt.quick(self.add.graphics()); self.screen.add(over); self.plate(over, tx + 28, ry + 38, 44, 16, i); var nm = self.shorten(self.label(tx + 54, ry + 24, q.name, 22, mine ? '#fff2d2' : TXT), half * 0.44 - 84); self.label(tx + half * 0.44, ry + 24, 'Lv ' + q.level, 22, QUIET);
          if (prizes[q.id].length) self.pic(tx + 66 + nm.width, ry + 22, 'ic_star', 1);   // best at something
          self.label(tx + half * 0.695, ry + 24, q.kos + ' / ' + q.falls + ' / ' + q.helps, 22, TXT, { ox: 0.5 }); self.label(tx + half - 10, ry + 24, Math.round(q.earned || q.manik), 22, '#ffd166', { ox: 1 });   // earned in the whole match (an older host does not say, then what is left)
        });
      });
      if (lead) m.leaders.forEach(function (L) { self.leadLine(g, L, x + 20 + L.team * (half + 20), y + 410, half); });
      this.label(this.W / 2, y + h - 96, 'Knockouts / falls / helps. A star: the best at something', 22, QUIET, { ox: 0.5 });
      if (this.room && !this.room.hosting) this.label(this.W / 2 - 150, y + h - 43, this.roomGone ? 'The room has closed' : 'Waiting for ' + (this.room.host() ? this.room.host().name : 'the host'), 24, QUIET, { ox: 0.5 });
      else this.button(g, this.W / 2 - 290, y + h - 72, 280, 58, 'Play again', function () { if (self.room) self.room.again(); else self.startMatch(); }, { main: 1, size: 28 });
      this.button(g, this.W / 2 + 10, y + h - 72, 280, 58, 'Leave', function () { self.world.leave(); }, { size: 28 });
      if (this.reelList()) this.button(g, x + 20, y + h - 72, w / 2 - 320, 58, 'Replay', function () { self.openReel(); }, { size: 22, reel: 1 });
      this.panelKeys = function (c) { if (c === 'Escape') { self.world.leave(); return true; } return false; };
      this.drawFocus();
    }
  };
  var ui = LC.UIScene.prototype;
  Object.assign(LC.MobaUIScene.prototype, { circTex: ui.circTex, circLayer: ui.circLayer });
})(window.LC);
