/* Lima Pendekar: what a blow breaks into (v3.93), painted once into one small picture ('moba_slash').
 *   bits:   little pixel pieces that fly out of a blow. Every hero has their own: gold for Awang Semaun, leaves for Sang Kancil,
 *           stones for Badang, red petals for Kesuma (the name means flower), sea spray for Laksamana Kebo Taruna
 *   blooms: the big petals that open where an ultimate lands. Each ultimate has its own shape and colours, in four pictures:
 *           whole, and then torn more and more, from the edges inward
 * scenes/MobaSlash.js moves them. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var KEY = 'moba_slash', W = 26, H = 44, CELL = 9, STAGES = 4;
  function rough(n) { var v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }

  // 1 light, 2 its colour, 3 dark, 4 white
  var SHAPES = {
    petal: ['.12..', '1122.', '12223', '.2233', '..33.'], leaf: ['.11...', '11222.', '122332', '.33222', '...33.'], blade: ['1.....', '122...', '.1223.', '..1223', '....33'], shard: ['4....', '412..', '.4123', '..123', '...3.'],
    glint: ['..1..', '..4..', '14441', '..4..', '..1..'], drop: ['.4.', '412', '122', '.23'], flame: ['..1..', '.11..', '.142.', '14421', '14422', '.222.'], husk: ['.1.', '112', '122', '123', '.3.'],
    feather: ['....11', '..1142', '.11422', '1142..', '322...'], wisp: ['.111..', '1...1.', '....2.', '1222..'], stone: ['.112.', '11223', '12233', '.333.'], chip: ['112', '123', '.33'], splinter: ['1.....', '122...', '.1223.', '...123'],
    scrap: ['12.2.', '22223', '.2233', '2.33.', '..3..'], thread: ['11....', '..1...', '..12..', '....22'], silk: ['1122', '1223', '2233'], grain: ['.44.', '4412', '1122', '.22.'], coral: ['2.1.2', '22122', '.212.', '..2..', '..3..'],
    square: ['112', '122', '223'], moth: ['1...1', '12.21', '12321', '.2.2.'], foam: ['.44.', '4..1', '4..1', '.11.'], scale: ['.44.', '4122', '1223', '.33.']
  };
  // the pieces of a hero: [shape, light, colour, dark, how it moves, how often]. How it moves: soft (sails down and lies there),
  // hard (falls, bounces, lies there), glow (hangs in the air and goes out), wet (falls, and is gone)
  var BITS = {
    badang: [['stone', '#f0d6a4', '#b98757', '#6a4632', 'hard', 3], ['chip', '#e6c583', '#a87848', '#5b3c30', 'hard', 2], ['glint', '#ffe0a0', '#ff9a3c', '#ff9a3c', 'glow', 1]],
    belalang: [['blade', '#d8ff9a', '#6bbf5a', '#2f6f3a', 'soft', 4], ['glint', '#c8ff8a', '#9be85a', '#9be85a', 'glow', 1]],
    lampai: [['flame', '#d9ffb0', '#7ed957', '#3f8a3c', 'glow', 2], ['leaf', '#a8d060', '#5a8a3a', '#2c4a28', 'soft', 3]],
    semaun: [['shard', '#fff3c0', '#ffb52e', '#a8641a', 'hard', 3], ['glint', '#ffe27a', '#ffb52e', '#ffb52e', 'glow', 2]],
    pelita: [['flame', '#fff6c8', '#ffc94a', '#f2802f', 'glow', 3], ['glint', '#ffe9a8', '#ffd166', '#ffd166', 'glow', 1]],
    kancil: [['leaf', '#ffe27a', '#d99a3c', '#7a4a28', 'soft', 3], ['leaf', '#c8e88a', '#6faa4a', '#35602c', 'soft', 2]],
    kesuma: [['petal', '#ffb0a0', '#e0443a', '#8a1e28', 'soft', 5], ['glint', '#ffd0b0', '#ff6a3c', '#ff6a3c', 'glow', 1]],
    bualang: [['feather', '#ffffff', '#cfe4ff', '#7fa8ea', 'soft', 3], ['wisp', '#ffffff', '#a8ccf0', '#7fa8ea', 'glow', 2]],
    tuah: [['shard', '#e8f6ff', '#8fc4f4', '#3f689c', 'hard', 3], ['glint', '#ffe9a8', '#ffd166', '#ffd166', 'glow', 2]],
    taruna: [['drop', '#d8fbff', '#6fcfdc', '#2f7f9c', 'wet', 4], ['foam', '#c8f4fa', '#8fdbe0', '#8fdbe0', 'glow', 2]],
    damit: [['splinter', '#e0b070', '#9a6238', '#4a2f22', 'hard', 3], ['flame', '#fff0b0', '#ff9a3c', '#d8403a', 'glow', 3]],
    santubong: [['silk', '#8fc8f4', '#3478c0', '#1f4a80', 'soft', 2], ['thread', '#fff0b0', '#ffd24a', '#b8841e', 'soft', 3], ['glint', '#fff0b0', '#ffd24a', '#ffd24a', 'glow', 1]],
    sejinjang: [['husk', '#fff4c0', '#e6c06a', '#9a6a2c', 'soft', 5], ['chip', '#e6c583', '#a87848', '#5b3c30', 'hard', 1]],
    ledang: [['petal', '#ffffff', '#ffb8dc', '#e070a8', 'soft', 5], ['glint', '#fff3b4', '#ffd957', '#ffd957', 'glow', 1]],
    naga: [['drop', '#d8f6ff', '#5abfe8', '#2470a8', 'wet', 4], ['scale', '#c8f4e8', '#4ab0b8', '#1f6a80', 'hard', 2]],
    tanggang: [['coral', '#ffd6dc', '#e8788e', '#a84860', 'hard', 2], ['drop', '#e2f6ff', '#7fc4f0', '#3f7ab8', 'wet', 3]],
    bongsu: [['grain', '#fff8dc', '#f4dc94', '#b8943c', 'soft', 4], ['foam', '#d8f4fa', '#a8dcec', '#a8dcec', 'glow', 2]],
    maya: [['moth', '#e4d4ff', '#a98af0', '#5a3a98', 'soft', 3], ['wisp', '#f0e6ff', '#c9a8ff', '#8f6ad0', 'glow', 2]],
    sekawan: [['square', '#e8d8ff', '#b088f8', '#6f4ac0', 'soft', 1], ['leaf', '#c8e07a', '#8aa83e', '#4a6420', 'soft', 1], ['square', '#d4f6ff', '#6fd0f8', '#2f88b8', 'soft', 1], ['square', '#fff0b8', '#ffd166', '#b8882a', 'soft', 1]],
    kudin: [['chip', '#fff0b8', '#d99a32', '#8a5a1c', 'hard', 3], ['wisp', '#ffffff', '#d4c8ea', '#9a8cc0', 'glow', 2]],
    leman: [['husk', '#d8ec90', '#8aa83e', '#4a6420', 'hard', 3], ['chip', '#fff0b0', '#ffc94a', '#a8741e', 'hard', 2]],
    sani: [['square', '#ffffff', '#6fd0f8', '#2f78a8', 'soft', 2], ['wisp', '#ffffff', '#8fe4ff', '#4fa8e0', 'glow', 3]],
    kelam: [['scrap', '#7a62b8', '#3c2c62', '#171026', 'soft', 4], ['glint', '#dcd4ff', '#a58ae8', '#a58ae8', 'glow', 1]],
    panah: [['feather', '#ffffff', '#e8d3a0', '#8a5f3f', 'soft', 3], ['splinter', '#e0b070', '#9a6238', '#4a2f22', 'hard', 1]],
    lastik: [['chip', '#ffd0c4', '#c8786a', '#7a3a34', 'hard', 3], ['leaf', '#c8e88a', '#6faa4a', '#35602c', 'soft', 1]],
    seligi: [['splinter', '#ffe0a0', '#c8904a', '#6a4028', 'hard', 3], ['glint', '#fff3c0', '#ffc46a', '#ffc46a', 'glow', 1]],
    tombak: [['flame', '#ffe0a0', '#ff8a5c', '#c4372a', 'glow', 2], ['splinter', '#e8b078', '#a05a38', '#542a20', 'hard', 2]]
  };
  var LIKE = { rimau: 'pelita', wira_silat: 'kesuma', wira_keris: 'tuah', wira_parang: 'semaun', wira_tombak: 'tombak', wira_gada: 'badang', wira_sumpit: 'belalang', wira_panah: 'panah', wira_lastik: 'lastik', wira_seligi: 'seligi', wira_tongkat: 'pelita' };

  // the big petals of an ultimate: their shape, and [edge, colour, light, heart]
  var BLOOMS = {
    bumi: ['crystal', ['#3d281c', '#8a5f3f', '#d0a570', '#f7e6c0']], hujan: ['lalang', ['#4f6a2c', '#93a848', '#efe6c4', '#ffffff']], kawah: ['splash', ['#2f6a34', '#58b844', '#b8f08a', '#f8ffe4']], janji: ['blade', ['#8a4a14', '#f0a02e', '#ffd870', '#ffffff']],
    cahaya: ['flame', ['#c8741e', '#ffb83c', '#ffe48a', '#ffffff']], buaya: ['wave', ['#22604e', '#4a9e86', '#a8e4cc', '#f4fff8']], kunci: ['petal', ['#7a1622', '#d8382e', '#ff8a70', '#fff2e4']], setia: ['keris', ['#2f4a80', '#7fb0e8', '#d8ecff', '#fff6d0']],
    jong: ['sail', ['#23647c', '#5ac0d0', '#c0f0f4', '#ffffff']], dentum: ['flame', ['#8a2a1a', '#f0682a', '#ffc24a', '#fffbe0']], tenun: ['silk', ['#1f4a80', '#3f88d0', '#ffd24a', '#fffbe0']], lesung: ['husk', ['#8a5a24', '#dca24a', '#ffe49a', '#ffffff']],
    kabus: ['petal', ['#b04a80', '#ff9ac8', '#ffd6ea', '#ffffff']], ombak: ['wave', ['#1f5a98', '#3fa8e0', '#a8e8ff', '#ffffff']], sumpah: ['crystal', ['#3a4a68', '#7f9ac0', '#c8e4f4', '#ffffff']], beradik: ['mayang', ['#2f7f98', '#7fd4e8', '#fff3c4', '#ffffff']],
    jerit: ['thorn', ['#4a2a80', '#9a6ae0', '#d8bcff', '#ffffff']], gelap: ['thorn', ['#9a7cf0', '#241840', '#4a3480', '#cdb4ff']], ribut: ['cloud', ['#5f86c8', '#a8ccf0', '#e4f2ff', '#ffffff']],
    empat0: ['ray', ['#5a3aa0', '#a880f0', '#dcc8ff', '#ffffff']], empat1: ['ray', ['#4a6420', '#8aa83e', '#d0e88a', '#ffffff']], empat2: ['ray', ['#2f78a8', '#6fd0f8', '#c8f2ff', '#ffffff']], empat3: ['ray', ['#a8741e', '#ffc94a', '#ffeeb0', '#ffffff']]
  };
  // how broad a petal is at v (0 at its foot, 1 at its tip), and how far it leans to one side
  function leafy(v) { return Math.max(0.3 * (1 - v * 4), Math.pow(Math.sin(Math.PI * Math.pow(v, 0.85)), 0.8)); }
  var FORM = {
    petal: [function (v) { return 0.98 * leafy(v); }], silk: [function (v) { return 0.9 * leafy(v); }], leaf: [function (v) { return 0.66 * leafy(v); }, function (v) { return v * v * 2.5; }], husk: [function (v) { return 0.6 * leafy(v); }], mayang: [function (v) { return 0.62 * leafy(v); }, function (v) { return v * v * 5; }],
    // no fans of green leaves here: they look like a plant that has no place in this game. Lalang has white tufts, and the brew splashes up in drops
    lalang: [function (v) { return v < 0.46 ? 0.15 : 0.12 + 0.3 * Math.pow(Math.sin(Math.PI * (v - 0.46) / 0.54), 0.7); }, function (v) { return v * v * 4; }],
    splash: [function (v) { var k = (v - 0.82) / 0.17; return Math.max(v < 0.72 ? 0.7 * Math.pow(1 - v / 0.72, 1.2) + 0.12 : 0, Math.abs(k) < 1 ? 0.56 * Math.sqrt(1 - k * k) : 0); }],
    ray: [function (v) { return 0.16 + 0.42 * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.1)) * (1 - v * 0.7); }],
    blade: [function (v) { return v < 0.8 ? 0.26 + v * 0.12 : 0.36 * (1 - v) / 0.2; }], keris: [function (v) { return v < 0.14 ? 0.52 : 0.36 * (1 - v * 0.75); }, function (v) { return Math.sin(v * 17) * 1.7 * (1 - v * 0.4); }],
    flame: [function (v) { return 0.82 * Math.pow(1 - v, 0.75) * (0.72 + 0.5 * Math.sin(Math.min(1, v * 2.4) * Math.PI / 2)); }, function (v) { return Math.sin(v * 8) * 3 * v; }], wave: [function (v) { return 0.86 * Math.pow(1 - v, 0.6); }, function (v) { return v * v * 9 - 2; }],
    sail: [function (v) { return v < 0.06 ? 0.1 : 0.9 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.22 + v * 0.78)), 0.7); }, function (v) { return Math.sin(v * Math.PI) * 2.5; }], crystal: [function (v) { return v < 0.62 ? 0.42 + v * 0.2 : 0.55 * (1 - v) / 0.38; }],
    thorn: [function (v) { return 0.62 * Math.pow(1 - v, 0.9) + 0.02; }, function (v) { return v * v * 6 * (v > 0.5 ? 1 : 0.7); }],
    cloud: [function (v) { return 0.5 + 0.38 * Math.abs(Math.sin(v * 8.2)) * (1 - v * 0.5) - (v > 0.86 ? (v - 0.86) * 4 : 0); }, function (v) { return Math.sin(v * 5) * 2; }]
  };
  function petal(shape, c, stage, seed) {   // one picture
    var cv = document.createElement('canvas'), x = cv.getContext('2d'), F = FORM[shape], i, j, on = [], tone, v, half, mid, d, q, worn = stage / (STAGES - 0.35);
    cv.width = W; cv.height = H;
    function inside(px, py) {
      if (py < 0 || py >= H || px < 0 || px >= W) return false;
      v = (H - 0.5 - py) / H; half = F[0](v) * W * 0.46; mid = W / 2 + (F[1] ? F[1](v) : 0); if (Math.abs(px + 0.5 - mid) >= half) return false;
      // tatters: long and upright, more of them at the tip and along the edge
      return !stage || rough(seed + px * 3.7 + Math.floor((py + rough(px) * 5) / 6) * 11.3) * 0.72 + rough(px * 7.1 + py * 13.9) * 0.28 > worn * (0.3 + 0.85 * v + 0.3 * Math.abs(px + 0.5 - mid) / half);
    }
    for (j = 0; j < H; j++) for (i = 0; i < W; i++) on.push(inside(i, j));
    function has(px, py) { return px >= 0 && px < W && py >= 0 && py < H && on[py * W + px]; }
    for (j = 0; j < H; j++) for (i = 0; i < W; i++) {
      if (!has(i, j)) continue;
      v = (H - 0.5 - j) / H; half = Math.max(0.5, F[0](v) * W * 0.46); mid = W / 2 + (F[1] ? F[1](v) : 0); d = (i + 0.5 - mid) / half;
      q = (1 - Math.abs(d)) * 0.42 + Math.pow(1 - v, 1.3) * 0.72 - (d > 0.1 ? 0.1 : 0) + stage * 0.13;
      tone = q > 0.84 ? 3 : q > 0.5 ? 2 : 1;
      if (shape === 'crystal') tone = d < -0.15 ? v < 0.25 ? 3 : 2 : d < 0.3 ? v < 0.35 ? 3 : 1 : 1;
      if (shape === 'leaf' || shape === 'husk') { if (Math.abs(i + 0.5 - mid) < 0.7) tone = shape === 'leaf' ? 0 : 2; else if (shape === 'leaf' && (j + Math.round(Math.abs(i + 0.5 - mid))) % 6 === 0) tone = 1; }
      if (shape === 'silk') { tone = v < 0.16 ? 3 : (i + j) % 7 === 0 || (i - j + 70) % 7 === 0 ? 2 : 1; } if (shape === 'mayang') tone = v < 0.12 ? 3 : (i * 2 + j) % 5 < 2 ? 2 : j % 3 ? 1 : 3;
      if (shape === 'lalang') tone = v < 0.46 ? 1 : (i + j * 2) % 5 ? 3 : 2; if (shape === 'splash' && v > 0.66) tone = d < -0.1 && v > 0.8 ? 3 : 2;
      if (shape === 'sail' && j % 7 === 0) tone = 0; if (shape === 'blade' && Math.abs(d) < 0.2) tone = 3; if (shape === 'keris' && Math.abs(d) < 0.22) tone = v < 0.14 ? 3 : 2;
      if (!has(i - 1, j) || !has(i + 1, j) || !has(i, j - 1) || j < H - 1 && !has(i, j + 1)) tone = stage > 1 ? Math.max(1, tone - 1) : 0;
      if (shape === 'wave' && (v > 0.72 || !has(i - 1, j)) && tone < 3 && rough(i * 3.3 + j * 1.9) > 0.35) tone = 3;   // foam
      x.fillStyle = c[tone]; x.fillRect(i, j, 1, 1);
    }
    return cv;
  }

  function ensure(scene) {   // the whole sheet, once for each start of the game
    if (scene.textures.exists(KEY)) return KEY;
    var names = Object.keys(BLOOMS), wide = 512, cols = Math.floor(wide / (W + 2)), rows = Math.ceil(names.length * STAGES / cols), top = rows * (H + 2), list = [], tex, x, n = 0;
    Object.keys(BITS).forEach(function (k) { BITS[k].forEach(function (b, i) { list.push(['bit_' + k + i, b]); }); });
    tex = scene.textures.createCanvas(KEY, wide, top + Math.ceil(list.length / Math.floor(wide / CELL)) * CELL + 2); x = tex.getContext();
    names.forEach(function (name, k) {
      for (var s = 0; s < STAGES; s++, n++) { var px = n % cols * (W + 2) + 1, py = Math.floor(n / cols) * (H + 2) + 1; x.drawImage(petal(BLOOMS[name][0], BLOOMS[name][1], s, k * 17 + 3), px, py); tex.add(name + '_' + s, 0, px, py, W, H); }
    });
    list.forEach(function (q, k) {
      var art = SHAPES[q[1][0]], px = k % Math.floor(wide / CELL) * CELL + 1, py = top + Math.floor(k / Math.floor(wide / CELL)) * CELL + 1, w = 0;
      art.forEach(function (row, j) { w = Math.max(w, row.length); for (var i = 0; i < row.length; i++) if (row[i] !== '.') { x.fillStyle = row[i] === '4' ? '#ffffff' : q[1][+row[i]]; x.fillRect(px + i, py + j, 1, 1); } });
      tex.add(q[0], 0, px, py, w, art.length);
    });
    tex.refresh();
    return KEY;
  }
  // which piece it is this time: [the name of its picture, how it moves]
  function pick(kind) {
    var name = BITS[kind] ? kind : LIKE[kind] || 'semaun', B = BITS[name], sum = 0, i, r;
    for (i = 0; i < B.length; i++) sum += B[i][5];
    for (i = 0, r = Math.random() * sum; i < B.length - 1 && (r -= B[i][5]) > 0; i++);
    return ['bit_' + name + i, B[i][4]];
  }

  LC.MobaSlashArt = { key: KEY, ensure: ensure, pick: pick, bits: BITS, like: LIKE, blooms: BLOOMS, stages: STAGES, h: H };
})(window.LC);
