/* Lima Pendekar: how the heroes move. The art files hold the key poses; this one adds more of them (a second and a third
 * blow, the later moves of a skill of three) and works out the pictures in between, so that nobody jumps from one pose to
 * the next. frame() says which picture belongs to a moment. Loaded after the hero art, before the atlas is drawn. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var ST = [[-5, 0], [4, 0]], WIDE = [[-8, 0], [7, 0]], LOW = [[-11, 0], [9, 0]];
  // attackb, attackc: the blows that follow the first. castc, castd: the second and third move of a skill of three.
  // big: the finishing blow of someone who taps fast. Everyone has their own (Belalang's is with his other poses)
  var MORE = {
    badang: { big: [{ b: 8, l: -3, t: -3, f: [[-11, 0], [8, 0]], n: [-14, 9], r: [9, 4] }, { y: 5, l: 5, t: 8, f: [[-9, 2], [8, 6]], n: [15, -15], r: [-8, 7], pow: 1, roar: 1 }, { l: 2, b: 1, t: 4, f: [[-9, 0], [7, 0]], n: [12, -4], r: [-6, 9] }] },   // from deep down, up under the chin
    rimau: { big: [{ b: 6, t: -2, f: [[-19, 0], [-12, 0], [6, 0], [11, 0]], h: [-4, 3], j: 2, tail: [-30, 2] }, { y: 5, b: 0, t: 5, f: [[-26, 3], [-21, 1], [24, 8], [29, 3]], h: [7, 1], j: 5, tail: [-35, -14], claw: 2 }, { b: 3, f: [[-19, 0], [-13, 0], [12, 0], [18, 0]], h: [4, 3], j: 3, tail: [-33, -6] }] },
    lampai: { big: [{ y: 2, l: -3, b: -1, f: [[-4, 0], [4, 0]], n: [4, -14], r: [-6, -13], w: [-0.2, -1] }, { l: 6, b: 3, f: [[-9, 0], [8, 0]], n: [14, -4], r: [11, 3], w: [0.95, -0.3], dust: 1 }, { l: 3, b: 1, f: [[-7, 0], [6, 0]], n: [12, 3], r: [-6, 6], w: [0.7, -0.7] }],   // the staff comes down from over her head
      attackb: [{ l: -2, b: 1, f: ST, n: [-5, 8], r: [7, 3], w: [-0.7, 0.6] }, { l: 4, f: [[-6, 0], [6, 0]], n: [13, -8], r: [-7, 6], w: [0.7, -0.7] }, { l: 1, f: ST, n: [10, -4], r: [-6, 8], w: [0.2, -1] }] },
    semaun: {   // down, up again, and a long thrust
      big: [{ y: 7, l: -3, f: [[-5, 4], [7, 6]], n: [-3, -13], r: [-7, -9], w: [-0.75, -0.66], glow: 1 }, { l: 8, b: 5, f: [[-15, 0], [11, 0]], n: [15, 4], r: [11, 6], w: [0.9, 0.42], arc: [-2.5, 0.5, 26], pow: 4 }, { l: 5, b: 4, f: [[-12, 0], [9, 0]], n: [12, 8], r: [8, 8], w: [0.8, 0.6] }],   // both hands, out of a leap
      attackb: [{ l: 2, b: 3, f: [[-8, 0], [6, 0]], n: [-4, 9], r: [9, 2], w: [-0.75, 0.65] }, { l: 5, f: [[-10, 0], [8, 1]], n: [13, -7], r: [-8, 5], w: [0.62, -0.78], arc: [1.25, -0.95, 22] }, { l: 2, f: [[-8, 0], [6, 0]], n: [9, -9], r: [-7, 7], w: [0.1, -1] }],
      attackc: [{ l: -4, b: 3, f: [[-9, 0], [4, 0]], n: [-8, 1], r: [10, 0], w: [1, -0.05] }, { l: 8, b: 4, f: [[-16, 0], [11, 0]], n: [15, 0], r: [-10, 2], w: [1, 0], pow: 4 }, { l: 5, b: 3, f: [[-12, 0], [9, 0]], n: [11, 3], r: [-8, 6], w: [0.95, -0.3] }],
      castc: [{ l: 2, b: 4, f: [[9, 0], [-8, 0]], n: [-8, 6], r: [8, 3], w: [-0.9, 0.4] }, { l: 7, b: 3, f: [[-14, 1], [9, 0]], n: [13, -6], r: [-10, 4], w: [0.75, -0.66], arc: [1.6, -0.9, 23], dash: 1 }],
      castd: [{ y: 5, b: 1, f: [[-6, 3], [6, 6]], n: [2, -14], r: [-3, -12], w: [-0.55, -0.84], glow: 1 }, { l: 6, b: 6, f: [[-14, 0], [9, 0]], n: [13, 5], r: [9, 5], w: [0.86, 0.5], arc: [-2.3, 0.6, 24], pow: 4 }]
    },
    kesuma: {   // a straight, a cross, and a high side kick
      big: [{ l: 4, b: 7, f: [[-7, 0], [6, 0]], n: [-5, 3], r: [-8, 1] }, { y: 3, l: -8, b: 1, f: [[-6, 0], [22, 20]], n: [-2, -5], r: [-13, 2], arc: [1.5, -0.7, 27], pow: 3 }, { l: -1, b: 5, f: LOW, n: [11, -2], r: [5, 4] }],   // round, and the heel comes through high
      attackb: [{ l: -1, b: 5, f: LOW, n: [8, 2], r: [-7, 1] }, { l: 6, b: 5, f: [[-13, 0], [10, 0]], n: [-2, 4], r: [17, -1], pow: 2 }, { l: 2, b: 5, f: LOW, n: [10, 1], r: [8, 3] }],
      attackc: [{ l: -2, b: 4, f: [[-6, 0], [3, 8]], n: [8, -3], r: [-5, 3] }, { l: -6, b: 2, f: [[-5, 0], [20, 17]], n: [4, -3], r: [-11, -1], pow: 3 }, { l: 0, b: 4, f: [[-8, 0], [10, 5]], n: [10, -2], r: [3, 3] }],
      castc: [{ l: -1, b: 5, f: [[-8, 0], [-2, 6]], n: [9, -2], r: [-6, 2] }, { l: -5, b: 3, f: [[-6, 0], [18, 12]], n: [3, -4], r: [-11, 0], arc: [1.3, -0.35, 24], pow: 3, dash: 1 }],
      castd: [{ y: 6, l: -1, b: 3, f: [[-5, 4], [5, 5]], n: [8, -6], r: [-8, -4] }, { y: 9, l: -6, b: 1, f: [[-8, 6], [20, 7]], n: [3, -5], r: [-12, -5], pow: 3, dash: 1 }]
    },
    kancil: { big: [{ b: 5, t: -2, f: [[-7, 0], [-4, 0], [3, 0], [6, 0]], h: [-3, 4] }, { y: 8, f: [[-16, 5], [-13, 6], [12, 10], [16, 8]], t: 4, h: [5, 1], pow: 3, dash: 1 }, { y: 2, f: [[-11, 1], [-8, 1], [7, 2], [11, 1]], h: [3, 1] }],   // head first
      attackb: [{ f: [[-9, 0], [-6, 0], [0, 6], [4, 8]], t: 4, h: [-4, -5] }, { f: [[-11, 0], [-8, 0], [13, 11], [17, 8]], t: 3, h: [0, -3], pow: 3 }, { f: [[-10, 0], [-7, 0], [6, 3], [10, 2]], t: 1, h: [1, -1] }] },
    pelita: { big: [{ y: 5, l: -4, lamp: [-2, -12], m: 'happy' }, { y: 10, l: 6, t: 5, lamp: [20, -5], spark: 2, halo: 1, m: 'happy' }, { y: 7, l: 3, lamp: [17, 3], m: 'happy' }],
      attackb: [{ y: 5, l: -3, lamp: [8, 12] }, { y: 7, l: 5, t: 4, lamp: [18, -7], spark: 1 }, { y: 6, l: 2, lamp: [17, -1] }] },
    bualang: { big: [{ y: 3, l: -6, f: ST, n: [-8, -8], r: [-12, -6], kite: [-13, -15] }, { y: 5, l: 8, f: [[-10, 1], [6, 2]], n: [16, -2], r: [15, 4], kite: [-23, -5], puff: 2 }, { y: 2, l: 3, f: [[-6, 0], [5, 0]], n: [11, 3], r: [-7, 2], kite: [-19, -9] }],
      attackb: [{ y: 2, l: -2, f: ST, n: [7, 4], r: [-12, -3], kite: [-17, -9] }, { y: 2, l: 4, f: [[-6, 0], [6, 0]], n: [14, 3], r: [-9, -3], kite: [-19, -10], puff: 1 }, { y: 1, l: 2, f: ST, n: [10, 4], r: [-8, 2], kite: [-18, -10] }] }
  };
  var BLOWS = { badang: 3, belalang: 3, semaun: 3, kesuma: 3 }, LETTER = ['', 'b', 'c'];
  // Your own hero is called 'wira_<weapon>_<look>' (moba-art-wira.js). Everything but the pictures goes by 'wira_<weapon>'
  function own(kind) { return kind.lastIndexOf('wira_', 0) === 0; }
  function base(kind) { return own(kind) ? kind.slice(0, kind.lastIndexOf('_')) : kind; }
  // styles: the heroes of moba-art-cast.js. They have three blows and a picture for both skills, as your own hero has
  var STYLES = {};
  function full(kind) { return own(kind) || !!STYLES[kind]; }
  function blows(kind) { return full(kind) ? 3 : BLOWS[kind] || 2; }

  // ------------------------------------------------------------------ the pictures in between
  var SHOW = { arc: 1, pow: 1, dash: 1, puff: 1, glow: 1, spark: 1, dust: 1, smoke: 1, halo: 1, rock: 1, flat: 1, besi: 1, fire: 1, thread: 1, cloth: 1, keg: 1 };   // belongs to one moment, not to the way there
  function mixed(a, b, k) {
    if (typeof a === 'number' && typeof b === 'number') return Math.round(a + (b - a) * k);
    if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) return a.map(function (v, i) { return mixed(v, b[i], k); });
    if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) return between(a, b, k);   // one of three friends
    return k < 0.5 ? a : b;
  }
  function turned(a, b, k) {   // what the hand holds swings round, it does not shrink
    if (!Array.isArray(a) || !Array.isArray(b)) return k < 0.5 ? a : b;
    var p = Math.atan2(a[1], a[0]), d = Math.atan2(b[1], b[0]) - p; d = Math.atan2(Math.sin(d), Math.cos(d));
    return [Math.cos(p + d * k), Math.sin(p + d * k)];
  }
  function between(a, b, k) {
    var q = {}, key, all = Object.assign({}, a, b);
    for (key in all) {
      if (SHOW[key]) continue;
      if (key === 'w') q.w = turned(a.w, b.w, k);
      else if (key === 'nod' || key === 'sit' || key === 'dim' || key === 'm' || key === 'e') { var v = k < 0.5 ? a[key] : b[key]; if (v !== undefined) q[key] = v; }
      else q[key] = mixed(a[key] === undefined ? Array.isArray(b[key]) ? [0, 0] : 0 : a[key], b[key] === undefined ? Array.isArray(a[key]) ? [0, 0] : 0 : b[key], k);
    }
    return q;
  }
  // both arms up, and what the hand holds with them: for the super MVP. Only for who has two hands
  function cheer(kind, stand) {
    if (!(own(kind) || LC.MobaData.heroes[kind]) || !Array.isArray(stand.n) || !Array.isArray(stand.r)) return null;
    return Object.assign({}, stand, { b: 0, l: 0, n: [12, -9], r: [-9, -10], w: stand.w ? [0.3, -0.95] : stand.w, two: 0, m: 'glad' }, stand.f ? { f: [[-8, 1], [8, 3]] } : null);
  }
  // every picture of one hero: [name, pose]. Key poses keep their number; 0m comes between 0 and 1; in and out join an action to standing
  function frames(kind, poses) {
    var all = Object.assign({}, poses, MORE[kind]), out = [], stand = poses.stand[0], glad = cheer(kind, stand);
    if (glad) all.cheer = [glad];
    Object.keys(all).forEach(function (act) {
      var keys = all[act], round = act === 'walk';
      keys.forEach(function (q, i) {
        var next = keys[i + 1] || round && keys[0];
        out.push([kind + '_' + act + i, q]);
        if (!next || act === 'stone') return;   // a statue does not move
        var mid = between(q, next, act.indexOf('attack') ? 0.5 : i ? 0.55 : 0.6);
        out.push([kind + '_' + act + i + 'm', mid]);
      });
      if (!/stand|walk|hurt|ko|stone|cheer/.test(act)) { out.push([kind + '_' + act + '_in', between(stand, keys[0], 0.55)]); out.push([kind + '_' + act + '_out', between(keys[keys.length - 1], stand, 0.55)]); }
    });
    out.forEach(function (o) { var k = knot(kind, o[1]); if (k) KNOTS[o[0]] = k; });
    return out;
  }
  // where cloth is tied in each picture, counted from the feet: at the waist, or at the back of the head
  var KNOTS = {};
  function knot(kind, q) {
    var y = q.y || 0, b = q.b || 0, l = q.l || 0, h = q.h || [0, 0], hip, sy, nod = q.nod || [0, 0];
    if (kind === 'kancil') return [7 + h[0], -20 - y + b + h[1]];
    hip = -9 - y + Math.min(b, 5); sy = hip - 9 + Math.max(0, b - 5);
    return kind === 'semaun' || kind === 'bualang' ? [Math.round(l / 2) - 5, hip - 1] : kind === 'kesuma' ? [l - 8 + nod[0], sy - 10 + nod[1]] : null;
  }

  // ------------------------------------------------------------------ which picture when: [name, until this many seconds]
  var CAST = [['_in', 0.03], ['0', 0.07], ['0m', 0.1], ['1', 0.25], ['_out', 9]], SLOW = [['_in', 0.04], ['0', 0.13], ['0m', 0.17], ['1', 0.38], ['1m', 0.43], ['2', 0.6], ['_out', 9]];
  var LINES = {
    cast: CAST, castb: CAST, castc: CAST, casthi: CAST, castlo: CAST, attackb: CAST, attackc: CAST, ult: SLOW,
    big: [['_in', 0.03], ['0', 0.16], ['0m', 0.21], ['1', 0.4], ['_out', 9]],
    castd: [['_in', 0.03], ['0', 0.22], ['0m', 0.27], ['1', 0.46], ['_out', 9]],
    kesuma_castd: [['_in', 0.02], ['0', 0.05], ['0m', 0.07], ['1', 0.3], ['_out', 9]],
    leman_castb: [['_in', 0.02], ['0', 0.17], ['0m', 0.22], ['1', 0.44], ['_out', 9]],   // in the air until 0.24
    badang_ult: [['_in', 0.03], ['0', 0.07], ['0m', 0.12], ['1', 0.35], ['1m', 0.4], ['2', 0.64], ['_out', 9]],   // he lands at 0.42
    ko: [['0', 0.15], ['0m', 0.23], ['1', 9]]
  };
  function letter(kind, turn) { return LETTER[(turn || 0) % blows(kind)]; }
  function turns(n, of) { n = Math.floor(n) || 0; return (n % of + of) % of; }   // also right for a clock that starts below zero
  function at(line, t) { for (var i = 0; i < line.length - 1; i++) if (t < line[i][1]) return line[i][0]; return line[i][0]; }
  // o: { land: when the blow lands, turn: which blow in a row, big: it is the finishing blow, slot, part: of the skill, far: how far they have walked (px), id }
  function frame(kind, act, t, o) {
    o = o || {};
    if (act === 'walk') { var n = turns((o.far === undefined ? t * 85 : o.far) / stride(kind) * 8, 8); return kind + '_walk' + (n >> 1) + (n % 2 ? 'm' : ''); }
    if (act === 'attack') {
      var L = o.land || 0.26, a = o.big && !o.steep ? 'big' : 'attack' + (o.steep || letter(kind, o.turn));
      return kind + '_' + a + (t < L * 0.2 ? '_in' : t < L * 0.58 ? '0' : t < L - 0.05 ? '0m' : t < L + 0.075 ? '1' : t < L + 0.105 ? '1m' : t < L + 0.145 ? '2' : '_out');
    }
    if (act === 'cast') act = o.part ? THREE[kind] || own(kind) ? o.part === 1 ? 'castc' : 'castd' : o.part === 1 ? 'attackb' : full(kind) ? 'attackc' : 'big' : o.slot === 1 && (TWO[kind] || full(kind)) ? 'castb' : 'cast' + (o.steep || '');
    if (act === 'hurt') return kind + '_hurt0';
    if (LINES[act]) return kind + '_' + act + at(LINES[kind + '_' + act] || LINES[act], t);
    if (LC.HeroArt && LC.HeroArt.has(kind)) { var beat = turns(t * 5.5 + (o.id || 0) * 5, 24); return kind + '_stand' + (beat === 22 ? '1' : beat % 6 > 2 ? '0m' : '0'); }   // they breathe, and blink now and then
    return kind + '_stand' + ['0', '0m', '1', '0m'][turns(t * 5.5 + (o.id || 0), 4)];
  }
  function steep(kind, fy) { return kind === 'belalang' && Math.abs(fy) > 0.62 ? fy < 0 ? 'hi' : 'lo' : ''; }   // the blowpipe points where the dart goes
  var STEP = { badang: 40, belalang: 36, lampai: 36, semaun: 38, pelita: 44, kancil: 46, kesuma: 36, bualang: 44, rimau: 62 };   // rimau: Pelita as the tiger. px on the ground for one round of the walk
  function stride(kind) { return own(kind) ? 37 : STYLES[kind] ? STYLES[kind].stride : STEP[kind] || 37; }
  var THREE = { semaun: 1, kesuma: 1 };   // who has pictures of their own for a skill of three moves. The others use their blows
  var TWO = { badang: 1, belalang: 1, semaun: 1, pelita: 1, kancil: 1, kesuma: 1, bualang: 1, rimau: 1 };   // the first three have one picture for both skills

  // whose pictures a hero has now. at: how long the action has run. Pelita first rises in light, and out of the light comes the tiger
  var RISE = 0.24;
  function look(h, at) { return LC.Moba.tiger(h) && h.act !== 'ko' && !(h.act === 'ult' && at < RISE) ? 'rimau' : mateOf(h) || h.kind; }
  function mateOf(h) { var F = LC.Moba.mates(h); return F && F[h.who | 0].key; }   // Sekawan: whichever friend is on the field
  function kinds(heroes) {   // every kind of picture these heroes will need: all three friends of Sekawan, also for whoever has their ultimate
    var out = [], add = function (k) { if (out.indexOf(k) < 0) out.push(k); };
    heroes.forEach(function (h) { var F = LC.Moba.mates(h); if (F || LC.Moba.spec(h).skills[2].join) LC.MobaData.heroes.sekawan.friends.forEach(function (f) { add(f.key); }); if (!F) add(h.kind); });
    return out;
  }
  function tall(h) { return LC.MobaArt.height[look(h, h.actT)]; }

  // for the screen where you choose: standing, walking, then every blow and every skill, one running into the next
  // spec: the numbers of a mixed hero, whose skills are not those of its body
  function preview(kind, t, spec) {
    spec = spec || LC.MobaData.heroes[kind];
    var three = spec.skills[0].parts, list = [['stand', 1.1], ['walk', 1.1]], i, n = 0, k;
    for (i = 0; i < blows(kind); i++) { list.push(['attack', three ? 0.32 : 0.45, { turn: i }]); if (three) list.push(['cast', i === 2 ? 0.5 : 0.27, { part: i }]); }
    list.push(['attack', 0.5, { big: 1 }]);
    if (!three) list.push(['cast', 0.4, { slot: 0 }]);
    if (TWO[kind] || full(kind)) list.push(['cast', 0.4, { slot: 1 }]);
    list.push(['ult', spec.tiger ? RISE : 0.75]);
    if (spec.tiger) [['ult', 0.75, null, RISE], ['walk', 0.9], ['attack', 0.45, { turn: 0 }], ['attack', 0.45, { turn: 1 }], ['cast', 0.4, { slot: 0 }]].forEach(function (q) { q[4] = 'rimau'; list.push(q); });
    list.forEach(function (q) { n += q[1]; }); k = Math.max(0, t) % n;
    for (i = 0; k >= list[i][1]; i++) k -= list[i][1];
    return frame(list[i][4] || kind, list[i][0], k + (list[i][3] || 0), list[i][2]);
  }

  LC.MobaMoves = { preview: preview, look: look, mate: mateOf, kinds: kinds, tall: tall, frames: frames, frame: frame, blows: blows, letter: letter, steep: steep, turns: turns, stride: stride, base: base, own: own, styles: STYLES, two: function (kind) { return !!TWO[kind] || full(kind); }, knots: KNOTS };
})(window.LC);
