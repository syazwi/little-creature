/* Lima Pendekar, on screen: the heroes are never stiff. Three different blows in turn, a body that draws back, lunges,
 * stretches in a dash, gives when it lands and when it is hit, leans into a run and turns on its heel, and cloth that
 * follows behind. moba-moves.js holds the pictures; this file moves them. All of it is worked out from the match as it is
 * shown, so a guest sees the same as the host. With reduced motion only the pictures and small steps stay. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, S = LC.Moba, MV = LC.MobaMoves, STEP = D.step, TURN = 0.1, MOST = 0.33, REEL = 0.28;
  function part01(v) { return Math.max(0, Math.min(1, v)); }
  function kindOf(h) { return MV.look(h, h.actT); }   // whose pictures: Pelita may be a tiger just now
  function likeOf(h) { return MV.base(kindOf(h)); }   // the same without the look of your own hero: for the lists below
  function limit(v, m) { return Math.max(-m, Math.min(m, v)); }
  // for each blow in turn: the kind of ribbon, how far it reaches, which way it sweeps (0: takes turns), how far the body goes with it
  var GOLD = 0xffb52e, STROKES = {
    badang: [['heavy', 28, 1, 7], ['heavy', 28, -1, 7], ['heavy', 34, 1, 9]], semaun: [['cut', 32, 1, 6], ['cut', 33, -1, 6], ['thrust', 40, 1, 11]],
    kesuma: [['thrust', 30, 1, 7], ['thrust', 32, 1, 8], ['cut', 32, -1, 5]], kancil: [['cut', 25, 1, 8], ['heavy', 22, 1, 5]], rimau: [['cut', 33, 1, 9], ['cut', 34, -1, 9]],
    // the weapons of your own hero
    wira_silat: [['thrust', 30, 1, 7], ['thrust', 32, 1, 8], ['heavy', 30, 1, 4]], wira_keris: [['thrust', 32, 1, 9], ['cut', 27, -1, 6], ['cut', 30, 1, 8]], wira_parang: [['cut', 32, 1, 6], ['cut', 33, -1, 6], ['cut', 36, 1, 9]],
    wira_tombak: [['thrust', 46, 1, 9], ['cut', 41, 1, 6], ['cut', 41, -1, 6]], wira_gada: [['heavy', 32, 1, 7], ['heavy', 34, -1, 8], ['heavy', 32, -1, 5]]
  }, SHOOTS = ['release', 16, 1, -2.4], SUMPIT = [['release', 16, 1, -2.6], ['release', 16, 1, -1.8], ['release', 24, 1, -5]],   // Belalang's three shots: standing, on one knee, and the poisoned one out of a hop
    RISES = /^belalang_ult(0m|1|1m|2)$/,   // pictures in which he is far off the ground
    COLOR = { badang: 0xff9a3c, semaun: GOLD, kesuma: 0xff7a5c, kancil: 0xffd23f, belalang: 0xeafff2, lampai: 0x9ae06c, pelita: 0xffa53d, bualang: 0x9ccfff, rimau: 0xffc94a,
      wira_silat: 0xffe0b0, wira_keris: 0xbfe0ff, wira_parang: GOLD, wira_tombak: 0xff8a5c, wira_gada: 0xff9a3c, wira_sumpit: 0xeafff2, wira_panah: 0xfff0c8, wira_lastik: 0xff9a8a, wira_seligi: 0xffe0a0, wira_tongkat: 0xffd24a };
  Object.keys(LC.MobaCast.heroes).forEach(function (k) { var q = LC.MobaCast.heroes[k]; if (q.strokes) STROKES[k] = q.strokes; COLOR[k] = q.color; });
  // cloth: where it is tied (see knots in moba-moves.js), its two colours, how long, how wide
  var CLOTH = {
    kesuma: { c: 0xd2443a, d: 0x7a1e1a, long: 16, wide: 3.2, two: true },
    bualang: { c: 0x7fa8ea, d: 0x3c66b0, long: 22, wide: 4 }, kancil: { c: 0xc33a32, d: 0x7e2020, long: 11, wide: 3.4 }
  }, LINKS = 5;

  function fresh() { return { l: 0, vl: 0, kx: 0, vkx: 0, ky: 0, vky: 0, r: 0, vr: 0, sx: 1, vsx: 0, sy: 1, vsy: 0, turn: 0, way: 0, air: false }; }
  function pull(b, k, v, to, hard, soft, dt) { b[v] += ((to - b[k]) * hard - b[v] * soft) * dt; b[k] += b[v] * dt; }

  Object.assign(LC.MobaScene.prototype, {
    // Which blow of the row this is. A new one begins when the time of the action starts again
    count: function (v) {
      var h = v.h, now = this.m.t;
      if (h.act === 'attack' && (v.was !== 'attack' || h.actT < v.wasT - 0.02)) { v.turn = v.blowT !== undefined && now - v.blowT < 2.6 ? (v.turn || 0) + 1 : 0; v.blowT = now; v.struck = false; v.big = !!v.nextBig && this.time.now - v.nextBig < 500; v.nextBig = 0; if (h.count && S.spec(h).passive.every === MV.blows(h.kind)) v.turn = h.count % MV.blows(h.kind); }
      if (h.act !== v.was && h.act === 'cast') v.landed = false;
      v.was = h.act; v.wasT = h.actT;
    },
    // Belalang's third shot is the poisoned dart. The host knows which one is next, a guest follows the row of shots
    venom: function (h) { return !!h && /^(belalang|wira_sumpit)/.test(h.kind) && ((this.heroViews[h.id - 1] || {}).turn || 0) % 3 === 2; },
    mouthOf: function (h, kind) { if (h.kind === 'belalang' && LC.HeroArt && LC.HeroArt.has('belalang')) return 23; if (MV.own(h.kind)) return [19, 14, 24][((this.heroViews[h.id - 1] || {}).turn || 0) % 3]; return kind === 'attack' ? [20, 16, 25][((this.heroViews[h.id - 1] || {}).turn || 0) % 3] : 17; },   // how high the blowpipe is, or the bow
    landing: function (h) { return Math.min(0.26, 0.3 / S.rate(h)); },   // when the blow lands, counted from its beginning
    frameOf: function (h, v) {
      var k = h.act;
      if (this.finale && h.hp > 0) return MV.frame(kindOf(h), 'stand', this.time.now / 1000, { id: h.id });   // the match is over
      if (h.hp > 0 && MV.two(kindOf(h)) && !(k === 'ult' && h.actT < 0.5)) {   // Patah Serangan: the blade is held across until he strikes back
        if (S.effect(h, 'parry')) return kindOf(h) + '_castb0'; if (this.time.now < (v.strikeT || 0)) return kindOf(h) + '_castb1';
      }
      if (h.rock && h.hp > 0 && this.carved(h)) return h.kind + '_stone' + this.stoneStep(v);   // Jadi Batu: a statue, and it cracks (MobaCast2.js)
      if (h.hold && h.root > 0) return h.kind + (h.kind === 'kesuma' || MV.own(h.kind) ? '_ult2' : '_ult1');   // Kunci: he does not let go
      if (h.hp > 0 && this.time.now - v.flinchAt < 160 && (k === 'stand' || k === 'walk')) return MV.frame(kindOf(h), 'hurt', 0);   // just hit. A blow or a skill of their own goes on
      return MV.frame(kindOf(h), k, k === 'stand' ? this.m.t : this.since(h.actT), { land: k === 'attack' ? this.landing(h) : 0, turn: v.turn, big: v.big, steep: MV.steep(kindOf(h), h.fy), slot: v.slot, part: v.part, far: v.far, id: h.id });
    },

    bite: function (v, ms) {   // a blow that lands holds its strike for a moment
      var kind = kindOf(v.h), hi = MV.steep(kind, v.h.fy), key = kind + (v.big && !hi ? '_big1' : '_attack' + (hi || MV.letter(kind, v.turn)) + '1');
      if (v.h.hp <= 0) return;
      if (v.key !== key) { v.key = key; v.spr.setFrame(key); }
      v.hold = this.time.now + ms;
    },

    again: function (v, n) {   // the second and the third of quick hits: another fist or another cut, and its ribbon
      var h = v.h, kind = kindOf(h), hi = MV.steep(kind, h.fy), like = MV.base(kind), list = STROKES[like], face = Math.atan2(h.fy, h.fx), B, key;
      if (h.hp <= 0 || h.act !== 'attack' && h.act !== 'stand') return;
      key = kind + '_attack' + (hi || MV.letter(kind, (v.turn || 0) + n)) + '1';
      v.key = key; v.spr.setFrame(key); v.hold = this.time.now + 62;
      if (!list) return;   // extra projectiles already recoil in launch()
      if (v.body && !this.calm) { v.body.vkx += h.fx * 60; v.body.vky += h.fy * 36; v.body.vsx += 1.6; }
      B = list[((v.turn || 0) + n) % list.length];
      this.stroke(Math.cos(face) * 2, Math.sin(face) * 2 - (kind === 'kancil' ? 12 : 15), face, B[0], B[1] * 0.92, COLOR[like], 0.22, h.team === this.side && h.id !== this.myId ? 0.6 : 0.9, v, n % 2 ? -B[2] : B[2]);
    },

    // A caster draws a crescent with the hand or staff. A custom hero may carry a
    // sword and still know a spell, so recognise the borrowed skill separately.
    spellGesture: function (v, sk, e) {
      var h = v.h, kind = h.mix ? h.mix.skills[e.slot] : likeOf(h), role = h.mix ? D.heroes[kind].role : S.spec(h).role;
      if (role !== 'Mage' && role !== 'Support' || kind === 'rimau' || sk.id === 'sergap') return;
      var face = Math.atan2(e.ay, e.ax), ult = e.slot === 2;
      this.stroke(0, -16, face, 'magic', ult ? 35 : 26, COLOR[kind], ult ? 0.42 : 0.32, h.team === this.side && h.id !== this.myId ? 0.55 : 1, v, e.slot === 1 ? -1 : 1);
    },

    // ------------------------------------------------------------------ the body
    // how a hero's blow looks, and how far the body goes with it
    blow: function (o, v) {
      var h = v.h, kind = likeOf(h), at = this.since(h.actT), dim = h.team === this.side && h.id !== this.myId ? 0.75 : 1, list, B, land;
      if (h.act === 'cast') { if (S.skill(h, v.slot || 0, v.part).shape === 'dash') return 0; return at < 0.09 ? -2.5 : 5 * part01(1 - (at - 0.09) / 0.2); }
      if (h.act !== 'attack') return 0;
      list = STROKES[kind]; B = list ? list[(v.turn || 0) % list.length] : kind === 'belalang' ? SUMPIT[(v.turn || 0) % 3] : SHOOTS; land = this.landing(h);
      if (!v.struck && at > land - 0.1) {   // the ribbon starts just before the blow lands
        var far = B[0] === 'release' ? 12 : 2, face = Math.atan2(h.fy, h.fx), role = S.spec(h).role;
        v.struck = true;
        if (B[0] === 'release' && (h.mix ? kind === 'wira_tongkat' : role === 'Mage' || role === 'Support')) {
          this.stroke(0, -16, face, 'magic', v.big ? 31 : 23, COLOR[kind], 0.32, dim, v, v.turn % 2 ? -1 : 1);
        } else if (kind === 'belalang') {   // out of the end of a long blowpipe
          var hi = MV.steep(kind, h.fy), side = v.flip ? -1 : 1;
          this.stroke(side * (hi === 'hi' ? 16 : hi ? 23 : 30), hi === 'hi' ? -44 : hi ? -8 : h.fy * 14 - this.mouthOf(h, 'attack'), face, B[0], B[1], this.venom(h) ? 0x9be85a : COLOR[kind], 0.26, dim, v, 1);
          if (this.venom(h)) this.puffsAt(v.rx, v.ry + 2, 4, 26, 6, 0.4, 0.45);
        } else this.stroke(Math.cos(face) * far, Math.sin(face) * far - (kind === 'kancil' ? 12 : 15), face, v.big && B[0] !== 'release' && B[0] !== 'cut' ? 'heavy' : B[0], B[1] * (v.big ? 1.45 : 1), COLOR[kind], (B[0] === 'heavy' ? 0.38 : B[0] === 'release' ? 0.26 : 0.34) + (v.big ? 0.1 : 0), dim, v, B[2]);
      }
      if (at < land) return -3 * Math.sin(Math.PI / 2 * at / land);   // draw back, then in
      return B[3] * (v.big ? 1.7 : 1) * part01(1 - (at - land) / 0.2);
    },
    // Where the body wants to be now: turned by r, as wide as sx, as tall as sy
    stance: function (v, w) {
      var h = v.h, kind = likeOf(h), at = this.since(h.actT), way = v.flip ? -1 : 1, speed = part01(Math.hypot(v.mx, v.my) / 90), side = v.mx > 0 ? 1 : -1, land, k, sk;
      w.r = 0; w.sx = 1; w.sy = 1; w.up = 0;
      if (h.hp <= 0) return w;
      if (S.effect(h, 'parry')) { w.sx = 1.04; w.sy = 0.95; return w; }
      if (S.effect(h, 'stun')) { w.r = Math.sin(this.time.now / 70 + h.id) * 0.06; return w; }
      if (h.dash && h.dash.slot === undefined) { w.r = 0.2 * side; w.sx = 1.12; w.sy = 0.9; return w; }   // a battle spell, or hopping away
      if (h.act === 'attack') {
        land = this.landing(h);
        if (at < land - 0.03) { w.r = -0.13 * way; w.sx = 0.93; w.sy = 1.06; } else if (at < land + 0.1) { w.r = (STROKES[kind] ? 0.15 : -0.07) * way; w.sx = STROKES[kind] ? 1.13 : 0.96; w.sy = STROKES[kind] ? 0.92 : 1.02; }
        if (kind === 'belalang' && !MV.steep(kind, h.fy)) w.r += h.fy * 0.3 * way;   // he turns the blowpipe a little up or down with his whole body
        return w;
      }
      if (h.act === 'cast') {
        sk = S.skill(h, v.slot || 0, v.part);
        if (sk.shape === 'leap') { k = at / sk.time; if (k < 1) { w.r = (k < 0.45 ? -0.12 : 0.2) * way; w.sx = 0.92; w.sy = 1.12; } return w; }
        if (sk.shape === 'dash' || sk.shape === 'step') { if (at < sk.time + 0.05) { w.r = 0.17 * way; w.sx = 1.18; w.sy = 0.87; } return w; }
        if (at < 0.09) { w.r = -0.1 * way; w.sx = 0.94; w.sy = 1.07; } else if (at < 0.2) { w.r = 0.1 * way; w.sx = 1.08; w.sy = 0.95; }
        return w;
      }
      if (h.act === 'ult' && S.spec(h).skills[2].id === 'bumi') {   // drawn together, stretched on the way, and flat for a moment when he lands
        k = D.heroes.badang.skills[2].time;
        if (at < 0.06) { w.sx = 1.12; w.sy = 0.84; } else if (at < k) { w.r = (at < k * 0.55 ? -0.1 : 0.2) * way; w.sx = 0.93; w.sy = 1.12; } else if (at < k + 0.12) { w.sx = 1.2; w.sy = 0.8; }
        return w;
      }
      if (h.act === 'ult') { k = 0.15; if (at < k) { w.sx = 1.08; w.sy = 0.88; } else if (at < k + 0.2) { w.sx = 0.92; w.sy = 1.12; } return w; }
      if (speed > 0.15) {   // running: leaning in, up and down with every step
        k = Math.sin((v.far || 0) / MV.stride(kindOf(h)) * Math.PI * 4);
        w.r = 0.13 * speed * side * part01(Math.abs(v.mx) / 50); w.sy = 1 + 0.035 * k * speed; w.sx = 1 - 0.025 * k * speed; w.up = Math.max(0, k) * 1.6 * speed;
        return w;
      }
      k = Math.sin(this.time.now / 330 + h.id * 1.7); w.sy = 1 + 0.018 * k; w.sx = 1 - 0.012 * k;   // breathing
      return w;
    },
    // Everything together, once for each picture on the screen
    move: function (g, o, v, y, lift, lean, dt) {
      var h = v.h, b = v.body || (v.body = fresh()), w = this.want || (this.want = {}), spr = v.spr, n, i, q, still = this.calm || this.finale || h.hp <= 0;
      if (b.way === 0) b.way = v.flip ? -1 : 1;
      if ((v.flip ? -1 : 1) !== b.way && b.turn <= 0) b.turn = still ? 0.01 : TURN;   // turning on the heel: thin, then wide again, the other way round
      if (b.turn > 0) { b.turn -= dt; if (b.turn < TURN / 2) b.way = v.flip ? -1 : 1; }
      if (still) { b.r = b.vr = b.kx = b.ky = b.vkx = b.vky = b.vsx = b.vsy = 0; b.sx = b.sy = 1; b.up = 0; }
      else {
        this.stance(v, w); q = Math.min(0.05, dt); n = q > 0.018 ? 3 : 2;   // small steps, or the springs run wild on a slow phone
        for (i = 0; i < n; i++) {
          pull(b, 'r', 'vr', w.r, 620, 34, q / n); pull(b, 'sx', 'vsx', w.sx, 760, 30, q / n); pull(b, 'sy', 'vsy', w.sy, 760, 30, q / n);
          pull(b, 'kx', 'vkx', 0, 380, 26, q / n); pull(b, 'ky', 'vky', 0, 380, 26, q / n);
        }
        b.r = limit(b.r, MOST); b.sx = Math.max(0.72, Math.min(1.34, b.sx)); b.sy = Math.max(0.66, Math.min(1.26, b.sy)); b.up = w.up;
        if (b.air && lift < 1.5) { b.vsy -= 9; b.vsx += 8; this.puffsAt(v.rx, y + 2, 4, 24, 6, 0.4, 0.45); }   // back on the ground
        b.air = lift > 6;
      }
      q = b.turn > 0 ? Math.max(0.5, Math.abs(1 - 2 * (1 - b.turn / TURN))) : 1;
      spr.setPosition(v.rx + h.fx * lean + b.kx, y + 2 - lift - (b.up || 0) + h.fy * lean * 0.6 + b.ky).setScale(b.sx * q, b.sy).setRotation(b.r).setFlipX(b.way < 0);
      v.over = (v.over || 0) + ((h.hp <= 0 ? 0 : RISES.test(v.key) ? 14 : lift > 4 ? lift + 7 : 0) - (v.over || 0)) * Math.min(1, dt * (lift > 4 ? 40 : 16));   // the health bar goes up with him
      this.airborne(v, dt);
      if (v.knockout) {
        var fall = v.knockout, t = part01((this.since(h.actT) - 0.055) / 0.32);
        if (h.hp > 0 || t >= 1 || this.calm) v.knockout = null;
        else {
          var arc = 4 * t * (1 - t);
          spr.x += fall.dx * arc * 10; spr.y += (fall.dy * 6 - 12) * arc;
          spr.rotation += fall.dx * arc * 0.46;
        }
      }
      this.cloth(g, v, dt);
    },
    // Hold the contact frame, then let the KO pose tumble back to its real position.
    shotFall: function (v, dx, dy) {
      if (this.calm || !v || !v.on || v.fly || v.tossT > 0) return;
      var d = Math.hypot(dx, dy) || 1;
      v.hold = this.time.now + 55;
      v.knockout = { dx: dx / d, dy: dy / d };
    },
    // a hit pushes the body away from where it came from. hard: 0 to 1
    jolt: function (v, from, hard) {
      var b = v.body, h = v.h; if (!b || this.calm || h.hp <= 0) return;
      var x = from ? h.x - from.x : 0, y = from ? h.y - from.y : 0, d = Math.hypot(x, y) || 1, k = 0.75 + hard;
      b.vkx += x / d * 95 * k; b.vky += y / d * 60 * k; b.vr += (x < 0 ? -1 : 1) * Math.min(1, Math.abs(x) / d + 0.2) * 3.4 * k; b.vsy -= 3.6 * k; b.vsx += 3.2 * k;
    },
    // the laskar and the monsters have no springs: pushed back, squashed, and up again. (x, y): the way the blow goes, hard: 0 to 1
    shove: function (v, x, y, hard) {
      var d = Math.hypot(x, y) || 1;
      if (this.calm) return;
      v.reelT = REEL; v.reelX = x / d * hard; v.reelY = y / d * hard; v.reelK = hard;
    },
    reel: function (v, dt) {   // after it has been drawn at its place
      var s = v.spr, k, w;
      if (v.l && !v.giant) s.setScale(1);   // the others are given their size anew each time
      if ((v.reelT -= dt) <= 0) { s.setRotation(0); return; }
      k = v.reelT / REEL; k *= k; w = Math.cos((1 - v.reelT / REEL) * 7) * k * v.reelK;
      s.setPosition(s.x + v.reelX * 7 * k, s.y + v.reelY * 4 * k).setScale(s.scaleX * (1 + 0.26 * w), s.scaleY * (1 - 0.24 * w)).setRotation(v.reelX * 0.26 * k);
    },

    // ------------------------------------------------------------------ cloth that follows
    cloth: function (g, v, dt) {
      var C = CLOTH[v.h.kind], h = v.h, spr = v.spr, k = C && MV.knots[v.key], a = spr.alpha, i, p, q, t, dx, dy, d;
      if (!C || !k || a <= 0.02) { v.rope = null; return; }
      var way = spr.flipX ? -1 : 1, c = Math.cos(spr.rotation), s = Math.sin(spr.rotation), lx = k[0] * way * spr.scaleX, ly = k[1] * spr.scaleY, x = spr.x + lx * c - ly * s, y = spr.y + lx * s + ly * c, seg = C.long / (LINKS - 1), time = this.time.now;
      var r = v.rope;
      if (!r || Math.hypot(r[0].x - x, r[0].y - y) > 60) { r = v.rope = []; for (i = 0; i < LINKS; i++) r.push({ x: x - way * i * seg * 0.6, y: y + i * seg * 0.7, ox: x - way * i * seg * 0.6, oy: y + i * seg * 0.7 }); }
      t = Math.min(0.034, dt); r[0].x = x; r[0].y = y;
      var hold = Math.pow(0.02, t), wind = -way * 26 + Math.sin(time / 260 + h.id) * 16, floor = v.ry + 1;
      for (i = 1; i < LINKS; i++) {
        p = r[i]; dx = (p.x - p.ox) * hold; dy = (p.y - p.oy) * hold; p.ox = p.x; p.oy = p.y;
        p.x += limit(dx, 9) + wind * t * t * 6; p.y += limit(dy, 9) + (120 + Math.sin(time / 150 + i * 1.3 + h.id) * 90) * t * t;
      }
      for (var n = 0; n < 3; n++) for (i = 1; i < LINKS; i++) {
        p = r[i - 1]; q = r[i]; dx = q.x - p.x; dy = q.y - p.y; d = Math.hypot(dx, dy) || 1; d = (d - seg) / d;
        if (i === 1) { q.x -= dx * d; q.y -= dy * d; } else { p.x += dx * d * 0.5; p.y += dy * d * 0.5; q.x -= dx * d * 0.5; q.y -= dy * d * 0.5; }
        if (h.hp > 0 && q.y > floor) q.y = floor;
      }
      for (n = C.two ? 1 : 0; n >= 0; n--) for (i = 1; i < LINKS; i++) {   // a second tail, a little lower
        p = r[i - 1]; q = r[i]; dx = q.x - p.x; dy = q.y - p.y; d = Math.hypot(dx, dy) || 1; var w0 = C.wide / 2 * (1 - (i - 1) / LINKS * 0.6), w1 = C.wide / 2 * (1 - i / LINKS * 0.6), nx = -dy / d, ny = dx / d, off = n * i * 1.1;
        g.fillStyle(0x181425, 0.85 * a).fillTriangle(p.x + nx * (w0 + 1), p.y + ny * (w0 + 1) + off, p.x - nx * (w0 + 1), p.y - ny * (w0 + 1) + off, q.x + dx / d, q.y + dy / d + off + ny * (w1 + 1)).fillTriangle(p.x - nx * (w0 + 1), p.y - ny * (w0 + 1) + off, q.x + nx * (w1 + 1), q.y + ny * (w1 + 1) + off, q.x - nx * (w1 + 1), q.y - ny * (w1 + 1) + off);
        g.fillStyle(n ? C.d : i % 2 ? C.c : C.c, a).fillTriangle(p.x + nx * w0, p.y + ny * w0 + off, p.x - nx * w0, p.y - ny * w0 + off, q.x + nx * w1, q.y + ny * w1 + off).fillTriangle(p.x - nx * w0, p.y - ny * w0 + off, q.x + nx * w1, q.y + ny * w1 + off, q.x - nx * w1, q.y - ny * w1 + off);
        if (!n) g.lineStyle(0.9, C.d, 0.9 * a).lineBetween(p.x - nx * w0 * 0.5, p.y - ny * w0 * 0.5 + off, q.x - nx * w1 * 0.5, q.y - ny * w1 * 0.5 + off);
      }
    },

    // ------------------------------------------------------------------ the skill of three moves
    // each move is bigger than the one before. id: langkah (Semaun's blade) or tumbuk (Kesuma's fists and feet)
    moveArt: function (id, e, who, quiet) {
      var part = e.part || 0, face = Math.atan2(e.ay, e.ax), dim = quiet ? 0.65 : 1, v = this.heroViews[who.id - 1], n = quiet ? 0.5 : 1, blade = id === 'langkah';
      this.puffsAt(e.x, e.y + 1, 3 + part, 18, 6, 0.35, 0.45);
      if (blade) {
        if (part < 2) { this.stroke(e.ax * 6, e.ay * 6 - 14, face, 'cut', 40 + part * 5, part ? 0xffa03c : 0xffd27a, 0.36, dim, v, part ? -1 : 1); this.streaks(e.x, e.y - 12, e.ax, e.ay, (12 + part * 6) * n, [0xffffff, 0xffe9a8], 280, 22); }
        else { this.ring(e.x, e.y, 4, 24, 0.3, 0xffe9a8, 3); this.streaks(e.x, e.y - 6, e.ax * 0.5, -0.9, 14 * n, [0xffd166, 0xffffff], 190, 26); }
      } else {
        this.streaks(e.x, e.y - 12, e.ax, e.ay, (8 + part * 5) * n, [0xffffff, 0xffb38a], 230 + part * 40, 14 + part * 4);
        if (part === 1) this.stroke(e.ax * 4, e.ay * 4 - 12, face, 'cut', 34, 0xff8a5c, 0.34, dim, v, -1);
        if (part === 2) this.stroke(e.ax * 8, e.ay * 8 - 12, face, 'thrust', 46, 0xff6a3c, 0.36, dim, v, 1);
      }
    },
    moveLands: function (e, near, r) {   // where one of the moves lands. Only the third shakes the ground
      var x = e.x, y = e.y, part = e.part || 0, by = S.find(this.m, e.by), dim = by && by.team === this.side && by.id !== this.myId ? 0.65 : 1;
      if (e.kind === 'langkah') {
        this.motif('batu', x, y, e.r, dim, 0xe6b45c); this.motif('langkah', x, y - 2, e.r, dim, 0xffc65c); this.crack(x, y, e.r * 0.8);
        this.ring(x, y, 6, e.r + 5, 0.36, 0xffe0a0, 6, 0.45); this.ring(x, y, 3, e.r * 0.65, 0.28, 0xffffff, 3); this.burst(x, y - 3, 24, [0xffd166, 0xffffff, 0xb98757, 0xe6c583], 130); this.puffsAt(x, y + 2, 7, e.r * 1.5, 9, 0.6, 0.5);
        this.say('hempas', r, x, y); if (near) this.shake(4.5, 200);
      } else {
        this.ring(x, y - 12, 3, 18 + part * 6, 0.26, part === 2 ? 0xff7a3c : 0xffa05c, 3 + part, 0.22); this.burst(x, y - 12, 10 + part * 7, [0xffffff, 0xffd166, 0xff9a5c], 80 + part * 30);
        if (part === 2) { this.motif('batu', x, y - 4, 22, dim, 0xffb38a); this.puffsAt(x, y + 2, 5, 30, 7, 0.5, 0.45); this.say('tendang', r, x, y); if (near) this.shake(3.5, 170); }
      }
    }
  });
})(window.LC);
