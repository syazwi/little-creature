/* Tanah Luas: generation and progression shared by the world, UI and developer checks. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var ID = 'tanahluas', CAVE = 'tanahluas_cave', N = 32, WIDTH = 7, VERSION = 2;
  var range = [100, 500, 1000, 2000, 4000];
  var weights = [[75, 22, 3, 0, 0], [55, 33, 10, 2, 0], [35, 35, 22, 7, 1], [20, 30, 30, 16, 4], [10, 25, 33, 24, 8]];
  var tiers = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
  var colors = ['#e7e0bc', '#9de289', '#8bcdf4', '#d9a3ff', '#ffd777'];
  var goods = [
    ['kayu', 'batu', 'rotan', 'herba', 'kelapa', 'seed_padi'],
    ['madu_tualang', 'tanah_liat', 'bijih_emas', 'durian', 'jamu_kuat'],
    ['kristal', 'emas', 'mutiara', 'serpihan_bayang', 'seed_tembikai'],
    ['akar_tualang_purba', 'sisik_naga', 'batu_bulan', 'seed_bunga_pelita'],
    ['mutiara_hitam', 'cermin_purba', 'benih_bintang']
  ];
  var finds = {
    kampung: { name: 'Abandoned kampung', art: 'rumah_air', min: 1 },
    shrine: { name: 'Keramat shrine', art: 'shrine', min: 1 },
    nest: { name: 'Spirit nest', art: 'wild_nest', min: 1 },
    candi: { name: 'Ruined candi', art: 'wild_candi', min: 2 },
    cache: { name: 'Buried cache', art: 'wild_spark', min: 0 },
    grove: { name: 'Hidden grove', art: 'jtree2', min: 1 },
    falls: { name: 'Waterfall pool', art: 'wild_falls', min: 1 },
    wreck: { name: 'Wrecked boat', art: 'wild_wreck', min: 0 },
    trader: { name: 'Travelling trader', art: 'gema_merchant' },
    camp: { name: 'Camp clearing', art: 'wild_camp' },
    cave: { name: 'Cave entrance', art: 'laluan_pintu' },
    bandit: { name: 'Bandit camp', art: 'khemah_tent', min: 1 },
    giant_bed: { name: 'Sleeping Giant Dunes', art: 'dune_giant_sleep_0', text: 'A tree trunk lies across the giant’s hands. Get close enough to wake him, and watch the sand for the arc of his swing.' },
    graveyard: { name: 'Forgotten Graveyard', art: 'wild_tomb', text: 'Eight graves lie beneath the reeds. At night the earth moves, and a pale woman calls for a name no one remembers.' },
    siren_shore: { name: 'Singing Shoal', art: 'siren20_face', text: 'Three voices sing from the shallows. Fight from the bank or ride Anak Putih out. The Ulek Mayang melody can break their song.' },
    fossil_valley: { name: 'Lembah Purba', art: 'wild_fossil', text: 'Fresh tracks circle a bed of old bones. The little hunters rush in first. Watch for the horned one’s charge.' },
    stone_watch: { name: 'Batu Penunggu', art: 'wild_watch', text: 'The villagers left a stone here when the forest began to petrify. Sang Kelembai still watches from the other side.' }
  };
  var encounters = {
    graveyard: { cx: -1, cy: 0, x: 19, y: 17, color: 0xc9a7f4, time: 'After 7 PM' },
    siren_shore: { cx: 0, cy: 0, x: 23, y: 11, color: 0x87e3e7 },
    giant_bed: { cx: 0, cy: 1, x: 13, y: 18, color: 0xf4b269 },
    fossil_valley: { cx: 1, cy: 1, x: 13, y: 17, color: 0x9ddd88 },
    stone_watch: { cx: -1, cy: -1, x: 17, y: 14, color: 0xd4d0b3 }
  };
  var biomes = {
    coast: { forage: 'wild_wreck', critter: 'ketam', foe: 'ketam_batu', sites: ['wreck', 'camp'], bosses: ['nagaibu8', 'laksamana'], animals: ['ketam', 'penyu'], fruit: ['palm'], cover: ['palm', 'dunegrass', 'rock'] },
    mangrove: { forage: 'fg_herbs', critter: 'biawak', foe: 'lipan', sites: ['nest', 'trader'], bosses: ['pontianak19', 'nagaibu8'], animals: ['biawak', 'itik', 'ketam'], fruit: ['palm', 'banana'], cover: ['wild_bakau', 'wild_reeds', 'fern'] },
    padi: { forage: 'crop_padi_3', critter: 'kerbau', foe: 'babi', sites: ['kampung', 'trader'], bosses: ['sang_kelembai', 'garong17'], animals: ['kerbau', 'chicken', 'itik'], fruit: ['mango', 'banana'], cover: ['jtree2', 'lalang', 'hibiscus'] },
    forest: { forage: 'jtree', critter: 'kancil', foe: 'babi', sites: ['shrine', 'nest', 'grove'], bosses: ['sikelam', 'garong17'], animals: ['kancil', 'tembadau', 'chicken'], fruit: ['durian', 'rambutan', 'banana'], cover: ['jtree', 'jtree2', 'bush', 'fern'] },
    hills: { forage: 'fg_crystal', critter: 'chicken', foe: 'kala', sites: ['candi', 'cave', 'falls'], bosses: ['dune_giant', 'puaka_emas', 'penunggu'], animals: ['kambing', 'kancil', 'chicken'], fruit: ['mango', 'durian'], cover: ['pine', 'jtree2', 'rock', 'lalang'] },
    dunes: { forage: 'fg_dragon', critter: 'kambing', foe: 'kala', sites: ['camp', 'candi', 'falls'], bosses: ['dune_giant', 'puaka_emas'], animals: ['kambing', 'biawak'], fruit: ['dragon', 'palm'], cover: ['dunegrass', 'rock', 'wild_cactus'] },
    swamp: { forage: 'fg_herbs', critter: 'itik', foe: 'lipan', sites: ['nest', 'falls', 'shrine'], bosses: ['pontianak19', 'nagaibu8'], animals: ['itik', 'biawak', 'kerbau'], fruit: ['banana', 'rambutan'], cover: ['wild_bakau', 'wild_reeds', 'fern', 'lalang'] }
  };
  var fruits = {
    mango: { item: 'mangga', count: 2, art: 'mango_f', empty: 'mango' },
    banana: { item: 'pisang', count: 2, art: 'banana_f', empty: 'banana' },
    palm: { item: 'kelapa', count: 2, art: 'palm_f', empty: 'palm' },
    durian: { item: 'durian', count: 1, art: 'durian_f', empty: 'durian' },
    rambutan: { item: 'rambutan', count: 3, art: 'rambutan_f', empty: 'rambutan' },
    dragon: { item: 'buah_naga', count: 2, art: 'fg_dragon', empty: 'fg_dragon_e' }
  };
  var hunters = {
    dara: { name: 'Dara the Tracker', text: 'Walk softly near the fruit trees. I saw tembadau tracks beside the durian grove this morning.' },
    jali: { name: 'Pak Jali', text: 'Follow the wooden crossings through the swamp. If the water gets deep, call Anak Putih from the bank.' },
    salmah: { name: 'Salmah the Scout', text: 'The pale tracks cross the dunes. The giant walks far off those trails, where the sand starts to shake.' }
  };
  var trophies = {
    dune_giant: 'akar_tualang_purba', nagaibu8: 'sisik_naga', puaka_emas: 'emas', sang_kelembai: 'batu_bulan',
    penunggu: 'kristal', sikelam: 'serpihan_bayang', pontianak19: 'seed_bunga_pelita', garong17: 'bijih_emas', laksamana: 'mutiara',
    wild_siren: 'mutiara', wild_horn: 'kristal'
  };
  Object.assign(LC.ENEMIES, {
    wild_siren: { name: 'Puteri Arus', texture: 'siren20_0', hp: 46, dmg: 17, speed: 0, sight: 121, hitHeight: 12, w: 13, level: 30 },
    wild_raptor: { name: 'Pemburu Purba', hp: 39, dmg: 18, speed: 38, sight: 126, hitHeight: 10, w: 8, level: 28, charge: true },
    wild_horn: { name: 'Raja Tanduk', hp: 140, dmg: 23, speed: 30, sight: 133, hitHeight: 13, w: 15, level: 32, charge: true }
  });
  var requiredSite = { puaka_emas: 'candi', sang_kelembai: 'kampung', penunggu: 'cave', garong17: 'bandit', laksamana: 'wreck' };
  var caveGuardian = { kind: 'penunggu', x: 18, y: 4, key: 'cave_18', boss: true };
  var roamingKinds = new Set(Object.values(biomes).flatMap(function (b) { return b.bosses; }));
  function item(id, name, kind, sell, desc, extra) {
    LC.ITEMS[id] = Object.assign({ id: id, name: name, kind: kind, sell: sell, icon: 'i_' + id, desc: desc }, extra);
  }
  item('kompas', 'Kompas', 'tool', 300, 'Points to the next Tembadau or Si Pinggai clue in Barunai and guides you back to the landing in Tanah Luas.', { price: 600, one: true });
  item('akar_tualang_purba', 'Akar Tualang Purba', 'material', 700, 'A root with rings older than the kampung. Use it to craft a wild lantern.');
  item('sisik_naga', 'Sisik Naga', 'material', 950, 'An iridescent scale from the wild Naga Ibu. Use it to craft a wild lantern.');
  item('batu_bulan', 'Batu Bulan', 'material', 800, 'A stone with a pale light inside. Use it to craft a wild lantern.');
  item('bunga_pelita', 'Bunga Pelita', 'flower', 520, 'A wild flower that holds a little evening light. An offering for Pelita.', { cat: 'flower', glow: 24, bond: 6 });
  item('seed_bunga_pelita', 'Bunga Pelita Seeds', 'seed', 500, 'Plant in tilled soil at home. Ready in six days.', { crop: 'bunga_pelita' });
  item('mutiara_hitam', 'Mutiara Hitam', 'treasure', 2400, 'A perfectly dark pearl from the deepest reaches of Tanah Luas.');
  item('cermin_purba', 'Cermin Purba', 'material', 2700, 'Ancient mirror glass that reflects the stars at noon.');
  item('benih_bintang', 'Benih Bintang', 'seed', 3000, 'Plant this legendary seed in tilled soil at home to grow a small star tree.', { crop: 'pokok_bintang' });
  item('buah_bintang', 'Buah Bintang', 'fruit', 420, 'A fruit from the star tree. It ripens with a pale gold shine.', { food: { full: 28, joy: 14 } });
  item('pelita_hutan', 'Pelita Hutan', 'offering', 1400, 'A forest lantern that gives Pelita 55 glow.', { glow: 55, bond: 8 });
  LC.CROPS.bunga_pelita = { name: 'Bunga Pelita', days: 6, item: 'bunga_pelita', count: 1 };
  LC.CROPS.pokok_bintang = { name: 'Pokok Bintang', days: 10, item: 'buah_bintang', count: 1, regrow: 5 };
  LC.MAKES.push({ out: 'pelita_hutan', inp: { batu_bulan: 1, akar_tualang_purba: 1, sisik_naga: 1 }, when: function (s) { return LC.wildUnlocked(s); } });

  function hash(seed, x, y, z) {
    var h = seed ^ Math.imul(x, 0x9e3779b1) ^ Math.imul(y, 0x85ebca6b) ^ Math.imul(z, 0xc2b2ae35);
    h = Math.imul(h ^ h >>> 16, 0x7feb352d);
    h = Math.imul(h ^ h >>> 15, 0x846ca68b);
    return (h ^ h >>> 16) >>> 0;
  }
  function frac(seed, x, y, z) { return hash(seed, x, y, z) / 4294967296; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function noise(seed, x, y, period, channel) {
    var ix = Math.floor(x / period), iy = Math.floor(y / period);
    var dx = smooth(x / period - ix), dy = smooth(y / period - iy);
    return lerp(lerp(frac(seed, ix, iy, channel), frac(seed, ix + 1, iy, channel), dx),
      lerp(frac(seed, ix, iy + 1, channel), frac(seed, ix + 1, iy + 1, channel), dx), dy);
  }
  function sampled(seed, wx, wy, period, channel) {
    var lattice = [];
    for (var y = 0; y <= 8; y++) {
      var row = [];
      for (var x = 0; x <= 8; x++) row.push(noise(seed, wx + x * 4, wy + y * 4, period, channel));
      lattice.push(row);
    }
    return lattice;
  }
  function sample(lattice, x, y) {
    var ix = x >> 2, iy = y >> 2, fx = (x & 3) / 4, fy = (y & 3) / 4;
    var a = lattice[iy], b = lattice[iy + 1];
    return lerp(lerp(a[ix], a[ix + 1], fx), lerp(b[ix], b[ix + 1], fx), fy);
  }
  function chunkAt(tile) { return Math.floor(tile / N); }
  function key(x, y) { return x + ',' + y; }
  function pin(cx, cy) { return Math.abs(cx) <= 1 && Math.abs(cy) <= 1; }
  function around(cx, cy, at) { return Math.abs(cx - chunkAt(at.x)) <= 1 && Math.abs(cy - chunkAt(at.y)) <= 1; }
  function time(s) { return (s.day - 1) * 1440 + s.minutes; }
  function epoch(s) { return Math.max(0, Math.floor((time(s) - s.wild.tripStart) / 120)) + s.wild.sleeps; }
  function chunkEpoch(w, cx, cy, now) {
    var id = key(cx, cy), target = w.bossTarget;
    if (pin(cx, cy)) return 0;
    if (w.tent && around(cx, cy, w.tent)) return w.tent.held[id] ?? now;
    if (target && chunkAt(target.x) === cx && chunkAt(target.y) === cy) return target.epoch;
    return w.held[id] ?? now;
  }
  function origin(x, y) { return { cx: chunkAt(x) - 3, cy: chunkAt(y) - 3 }; }
  function night(s) { return s.minutes < 360 || s.minutes >= 1140; }
  function maxTier(dist) { return dist < 200 ? 2 : dist < 800 ? 3 : 4; }
  function odds(dist) {
    if (dist <= range[0]) return weights[0].slice();
    if (dist >= range[4]) return weights[4].slice();
    var i = range.findIndex(function (n) { return n > dist; }) - 1;
    var ratio = (dist - range[i]) / (range[i + 1] - range[i]), cap = maxTier(dist);
    var out = weights[i].map(function (v, j) { return lerp(v, weights[i + 1][j], ratio); });
    for (var k = out.length - 1; k > cap; k--) { out[cap] += out[k]; out[k] = 0; }
    return out;
  }
  function rollTier(dist, r, min, lucky, dark, dry) {
    var cap = maxTier(dist), w = odds(dist), n = r * 100, tier = 0;
    while (tier < cap && n >= w[tier]) n -= w[tier++];
    var boost = lucky && n < w[tier] * 0.24 || dark && n < w[tier] * 0.09;
    return Math.min(cap, Math.max(tier + (boost ? 1 : 0), min || 0, dist >= 800 && dry >= 15 ? 2 : 0));
  }
  function shadowCap(dist) { return dist < 800 ? 0 : Math.min(6, 1 + Math.floor((dist - 800) / 400)); }
  function shadowWait(dist) { return lerp(90, 25, Math.min(1, Math.max(0, (dist - 800) / 1700))); }
  function band(dist) { return dist < 200 ? 0 : dist < 800 ? 1 : dist < 1500 ? 2 : dist < 3000 ? 3 : 4; }

  LC.wildUnlocked = function (s) {
    s = s || LC.State.s;
    return !!(s && s.quests && s.quests.c20tamat && s.quests.c20epi);
  };
  function progress(s) {
    return s.wild || (s.wild = { ver: 1, base: hash(Date.now() | 0, s.day, s.minutes | 0, Math.random() * 4294967296 | 0),
      trips: 0, farthest: 0, places: {}, spirits: {}, bosses: {}, shadows: { defeated: 0, most: 0 }, best: {} });
  }
  function start(s, seed) {
    var w = progress(s);
    w.trips++;
    Object.assign(w, { ver: VERSION, trip: seed === undefined ? hash(w.base, w.trips, 0, 1) : seed >>> 0, tripStart: time(s), sleeps: 0, offset: 0,
      pos: { x: 0, y: 0 }, origin: origin(0, 0), held: {}, tent: null, cave: null, bossTarget: null, found: {}, taken: {}, map: {}, dry: 0, guidance: 0, blessing: null, brief: false, riding: false });
    return w;
  }

  function biomeAt(seed, x, y, version) {
    var h = 0.72 * noise(seed, x, y, 115, 1) + 0.28 * noise(seed, x, y, 39, 2);
    var m = 0.78 * noise(seed, x, y, 88, 3) + 0.22 * noise(seed, x, y, 22, 4);
    if (h < 0.32) return 'coast';
    if (version >= 2 && h > 0.48 && m < 0.34) return 'dunes';
    if (version >= 2 && h < 0.59 && m > 0.69) return h < 0.39 ? 'mangrove' : 'swamp';
    if (h > 0.68 || h > 0.57 && m < 0.28) return 'hills';
    if (m > 0.7 && h < 0.48) return 'mangrove';
    return m > 0.53 ? 'forest' : 'padi';
  }
  function trail(x, y) { return x === 15 || x === 16 || y === 15 || y === 16; }
  function landscape(h, m, valley, pool, x, y, fixed) {
    var bay = ((x - 23) / 20) ** 2 + ((y - 3) / 8) ** 2;
    if (fixed && x >= 4 && bay < 1.28) return bay < 0.64 ? 'o' : bay < 0.95 ? 'h' : 's';
    if (!fixed && h < 0.22) return 'o';
    if (!fixed && h < 0.275) return 'h';
    if (h < 0.32) return 's';
    if (!fixed && h < 0.62 && Math.abs(valley - 0.5) < 0.018 + m * 0.02) return 'w';
    if ((!fixed || Math.abs(x) > 18 || Math.abs(y) > 18) && m > 0.63 && h < 0.66 && pool > 0.69) return 'q';
    if (h > 0.48 && m < 0.34) return 'd';
    if (h > 0.68) return !fixed && h > 0.81 && valley > 0.58 ? 'M' : 'm';
    if (h < 0.59 && m > 0.69) return 't';
    if (m > 0.54) return 'g';
    return '.';
  }
  function bossChunk(seed, rx, ry) {
    // Two chunks of margin give at least five chunks between candidates in adjacent regions.
    return { cx: rx * 8 + 2 + Math.floor(frac(seed, rx, ry, 17) * 4), cy: ry * 8 + 2 + Math.floor(frac(seed, rx, ry, 18) * 4) };
  }
  function bossRoll(seed, rx, ry, cx, cy, e) {
    var dist = Math.hypot(cx * N + 16, cy * N + 16);
    return dist >= 220 && frac(seed, rx, ry, 19 + e * 7) < Math.min(0.93, 0.15 + (dist - 220) / 2100);
  }
  function bossSite(seed, cx, cy, e) {
    var rx = Math.floor(cx / 8), ry = Math.floor(cy / 8), c = bossChunk(seed, rx, ry);
    return cx === c.cx && cy === c.cy && bossRoll(seed, rx, ry, cx, cy, e);
  }
  function regionalBoss(info, salt, cx, cy) { return info.bosses[hash(salt, cx, cy, 216) % info.bosses.length]; }
  function terrain(seed, cx, cy, e, version) {
    version = version ?? VERSION;
    var fixed = pin(cx, cy), land = cx === 0 && cy === 0, salt = fixed ? 72361783 : hash(seed, e, 39, 961);
    var wx = cx * N, wy = cy * N, biome = biomeAt(salt, wx + 16, wy + 16, version), info = biomes[biome];
    var wildness = noise(salt, wx, wy, 180, 40) + Math.min(1, Math.hypot(wx, wy) / 2100);
    var high = sampled(salt, wx, wy, 115, 1), low = sampled(salt, wx, wy, 39, 2);
    var moist = sampled(salt, wx, wy, 88, 3), wet = sampled(salt, wx, wy, 22, 4);
    var valleys = sampled(salt, wx, wy, 54, 11), pools = version >= 2 && sampled(salt, wx, wy, 27, 23);
    var grid = [], art = [];
    // Sampling in world coordinates keeps the terrain continuous between chunks of the same epoch.
    for (var y = 0; y < N; y++) {
      var row = [], variants = [];
      for (var x = 0; x < N; x++) {
        var gx = wx + x, gy = wy + y, tile = '.', r = frac(salt, gx, gy, 8);
        var path = trail(x, y);
        if (version >= 2) {
          var h = 0.72 * sample(high, x, y) + 0.28 * sample(low, x, y);
          var m = 0.78 * sample(moist, x, y) + 0.22 * sample(wet, x, y);
          tile = landscape(h, m, sample(valleys, x, y), sample(pools, x, y), gx, gy, fixed);
          if (land && x >= 4 && x <= 10 && y >= 3 && y <= 5) tile = 'j';
          else if (land && x < 2 && y < 15) tile = 'p';
          else if (path) tile = LC.WATER_TILES[tile] || tile === 't' ? 'j' : tile === 'd' || tile === 's' ? 'z' : 'p';
          else if (tile === '.' && h < 0.54 && m > 0.38 && y > 18 && y < 24 && x > 18 && x < 27) tile = y === 19 || x === 19 ? 'b' : 'r';
          else if (tile === '.' && r < 0.1) tile = 'g';
        } else if (land && y < 8) {
          tile = x < 2 ? 'p' : x < 8 ? 's' : 'o';
          if (x >= 5 && x <= 10 && y >= 3 && y <= 5) tile = 'j';
        } else if (path) tile = 'p';
        else {
          var h = 0.72 * sample(high, x, y) + 0.28 * sample(low, x, y);
          var m = 0.78 * sample(moist, x, y) + 0.22 * sample(wet, x, y);
          var river = sample(valleys, x, y), riverBed = Math.abs(river - 0.5);
          if (!fixed && h < 0.23) tile = 'o';
          else if (!fixed && h < 0.275) tile = 'h';
          else if (h < 0.32) tile = 's';
          else if (!fixed && h < 0.57 && riverBed < 0.025) tile = h < 0.39 ? 'h' : 'w';
          else if (!fixed && h > 0.45 && m > 0.72 && river > 0.75) tile = 'q';
          else if (h > 0.68) tile = !fixed && h > 0.78 && r < 0.4 ? 'M' : m < 0.37 ? 'd' : 'm';
          else if (m > 0.59) tile = !fixed && m > 0.74 && r < wildness * 0.16 ? 'J' : 'g';
          else if (h < 0.54 && m > 0.38 && y > 18 && y < 24 && x > 18 && x < 27) tile = y === 19 || x === 19 ? 'b' : 'r';
          else if (r < 0.1) tile = 'g';
        }
        if (version < 2 && land && x >= 14 && x <= 17 && y === 7) tile = 's';
        row.push(tile); variants.push(r);
      }
      grid.push(row); art.push(variants);
    }
    var props = [], enemies = [], used = new Set(), critters = [];
    function spot(saltIndex, shore, fits) {
      for (var i = 0; i < 36; i++) {
        var x = 2 + hash(salt, wx, wy, saltIndex + i * 2) % 28;
        var y = 2 + hash(salt, wx, wy, saltIndex + i * 2 + 1) % 28;
        if (trail(x, y) || land && x < 12 && y < 10) continue;
        var tile = grid[y][x], k = key(x, y);
        if (LC.SOLID_TILES[tile] || LC.WATER_TILES[tile] || used.has(k) || shore && tile !== 's') continue;
        if (fits && !fits(tile, x, y)) continue;
        if ([[1, 0], [-1, 0], [0, 1], [0, -1]].every(function (d) { return LC.SOLID_TILES[grid[y + d[1]][x + d[0]]]; })) continue;
        used.add(k); return { x: x, y: y, key: k };
      }
      return null;
    }
    function prop(kind, texture, i, site) {
      var p = spot(i, site === 'wreck');
      if (!p) return null;
      props.push(Object.assign(p, { kind: kind, art: texture, site: site, biome: biome }));
      return p;
    }
    if (land) {
      props.push({ x: 7, y: 4, key: 'boat', kind: 'boat', art: 'sampan' },
        { x: 1, y: 2, key: 'lantern', kind: 'lantern', art: 'torch_on' },
        { x: 3, y: 8, key: 'landing', kind: 'site', art: 'wild_camp', site: 'camp' },
        { x: 5, y: 10, key: 'trader', kind: 'site', art: 'gema_merchant', site: 'trader' });
      if (version >= 2) props.forEach(function (p) { used.add(key(p.x, p.y)); });
    }
    var boss = !fixed && bossSite(seed, cx, cy, e) ? regionalBoss(info, salt, cx, cy) : null;
    var site = boss && requiredSite[boss];
    if (!site && frac(salt, cx, cy, 12) < 0.35) {
      var sites = ['camp', 'cache'].concat(info.sites);
      site = sites[hash(salt, cx, cy, 13) % sites.length];
      if (site === 'grove' && Math.hypot(wx, wy) < 200) site = 'shrine';
    }
    var landmark = site && prop('site', finds[site].art, 72, site);
    if (landmark && site === 'kampung') prop('decor', 'rumah_air2', 106);
    if (landmark && site === 'candi') prop('decor', 'tiang_rahsia', 118);
    if (landmark && site === 'falls') {
      var lx = landmark.x, ly = landmark.y;
      var path = version >= 2 ? trail(lx + 1, ly) : lx + 1 === 15 || lx + 1 === 16;
      if (!path) grid[ly][lx + 1] = 'q';
    }
    if (boss && boss !== 'penunggu') {
      var b = spot(320, boss === 'laksamana');
      if (b && Math.hypot(wx + b.x, wy + b.y) >= 200) enemies.push(Object.assign(b, { kind: boss, boss: true, night: boss === 'sikelam' || boss === 'pontianak19' }));
      if (b && boss === 'garong17') [350, 370].forEach(function (i) { var a = spot(i); if (a) enemies.push(Object.assign(a, { kind: 'raider12' })); });
    }
    for (var i = 0; i < 2 + (biome === 'forest' ? 1 : 0); i++) prop('gather', i % 2 ? info.forage : biome === 'forest' ? 'jtree2' : info.forage, 422 + i * 43);
    prop('trim', 'gd_leaf' + hash(seed, cx, cy, 39) % 16, 565);
    if (biome === 'forest' || biome === 'padi') prop('trim', 'gd_flower' + hash(seed, cx, cy, 49) % 5, 583);
    var beast = spot(614);
    if (beast) critters.push(Object.assign(beast, { kind: biome === 'coast' && frac(salt, cx, cy, 81) < 0.5 ? 'penyu' : info.critter }));
    if (!fixed && frac(salt, cx, cy, 24) < Math.min(0.93, 0.6 + wildness * 0.14)) {
      var foe = spot(712);
      if (foe) enemies.push(Object.assign(foe, { kind: info.foe, night: Math.hypot(wx + foe.x, wy + foe.y) < 200 }));
      var shade = spot(743);
      if (shade) enemies.push(Object.assign(shade, { kind: 'bayang', night: true }));
    }
    // Older expeditions keep their terrain and saved discovery keys. Extra scenery uses its own keys.
    function green(t) { return t === '.' || t === 'g' || t === 'b' || t === 't'; }
    function addPlant(kind, artKey, at, extra) {
      if (at) props.push(Object.assign(at, { kind: kind, art: artKey, biome: biome }, extra));
    }
    function atTile(x, y) {
      var k = key(x, y), tile = grid[y][x];
      if (used.has(k) || LC.SOLID_TILES[tile] || LC.WATER_TILES[tile]) return null;
      used.add(k);
      return { x: x, y: y, key: k };
    }
    if (land) {
      props.forEach(function (p) { used.add(key(p.x, p.y)); });
      addPlant('hunter', 'wild_hunter_dara_0', atTile(8, 12) || spot(4377), { hunter: 'dara', passable: version < 2 });
      addPlant('fruit', fruits.mango.art, atTile(3, 5), { fruit: 'mango', passable: version < 2 });
      addPlant('fruit', fruits.banana.art, atTile(3, 11), { fruit: 'banana', passable: version < 2 });
      [[2, 1, 'lalang'], [2, 4, 'gd_flower1'], [4, 6, 'gd_leaf0'], [2, 9, 'fern'], [4, 12, 'gd_leaf3'], [6, 11, 'hibiscus'], [8, 10, 'dunegrass']].forEach(function (p) {
        addPlant('trim', p[2], atTile(p[0], p[1]), { passable: true });
      });
      var duck = atTile(11, 11);
      if (duck) critters.push(Object.assign(duck, { kind: 'itik' }));
    } else if (cx === -1 && cy === 0) {
      addPlant('scenery', 'jtree2', atTile(29, 4), { passable: version < 2 });
      addPlant('fruit', fruits.rambutan.art, atTile(27, 10), { fruit: 'rambutan', passable: version < 2 });
      [[30, 2, 'gd_leaf0'], [28, 6, 'fern'], [26, 8, 'hibiscus'], [29, 11, 'lalang']].forEach(function (p) {
        addPlant('trim', p[2], atTile(p[0], p[1]), { passable: true });
      });
    }
    var groundCover = biome === 'dunes' || biome === 'coast' ? ['dunegrass', 'rock'] : ['gd_leaf0', 'gd_leaf3', 'gd_flower1', 'lalang', 'fern'];
    var groveCount = biome === 'forest' || biome === 'swamp' ? 8 : 5;
    for (var f = 0; f < 4; f++) {
      var fruit = info.fruit[hash(salt, cx, cy, 910 + f) % info.fruit.length], def = fruits[fruit];
      addPlant('fruit', def.art, spot(1000 + f * 81, false, function (tile) {
        return fruit === 'dragon' ? tile === 'd' || tile === 's' : green(tile) || fruit === 'palm' && tile === 's';
      }), { fruit: fruit, passable: version < 2 });
    }
    for (var t = 0; t < groveCount + 13; t++) {
      var cover = info.cover[hash(salt, cx, cy, 1800 + t) % info.cover.length];
      var small = t >= groveCount || ['rock', 'dunegrass', 'lalang', 'hibiscus', 'bush', 'fern', 'wild_reeds'].includes(cover);
      var texture = t < groveCount ? cover : groundCover[hash(salt, cx, cy, 2024 + t) % groundCover.length];
      addPlant(small ? 'trim' : 'scenery', texture, spot(2150 + t * 81), { passable: small || version < 2 });
    }
    if (!land && frac(salt, cx, cy, 4077) < 0.18) {
      var hunter = biome === 'dunes' || biome === 'hills' ? 'salmah' : biome === 'swamp' ? 'jali' : 'dara';
      addPlant('hunter', 'wild_hunter_' + hunter + '_0', spot(4377), { hunter: hunter, passable: version < 2 });
    }
    if (beast && version >= 2) beast.kind = info.animals[hash(salt, cx, cy, 4430) % info.animals.length];
    for (var a = 0; a < 2; a++) {
      var wildlife = spot(4510 + a * 80);
      if (wildlife) critters.push(Object.assign(wildlife, { kind: info.animals[(hash(salt, cx, cy, 4500) + a) % info.animals.length] }));
    }
    if (fixed) addLandmarks(cx, cy, version, grid, props, enemies);
    return { cx: cx, cy: cy, epoch: e, biome: biome, grid: grid, art: art, props: props, enemies: enemies, critters: critters, boss: boss };
  }

  function addLandmarks(cx, cy, version, grid, props, enemies) {
    var id = Object.keys(encounters).find(function (k) { var p = encounters[k]; return p.cx === cx && p.cy === cy; });
    if (!id) return;
    var p = encounters[id];
    function scenery(x, y, art, key, site) {
      props.push({ x: x, y: y, key: key, site: site, kind: site ? 'site' : 'scenery', art: art, passable: true });
    }
    function foe(kind, x, y, options) {
      enemies.push(Object.assign({ kind: kind, x: x, y: y, key: id + '_' + x + '_' + y, landmark: id }, options));
    }
    scenery(p.x, p.y, 'wild_trailpost', id, id);
    switch (id) {
      case 'giant_bed':
        for (var y = 17; y <= 28; y++) for (var x = 3; x < 15; x++) {
          if (['.', 'g'].includes(grid[y][x]) && Math.hypot((x - 10) / 7, (y - 22) / 6) < 1) grid[y][x] = 'd';
        }
        scenery(6, 21, 'dunegrass', 'giant_grass');
        foe('dune_giant', 11, 22, { boss: true });
        break;
      case 'graveyard':
        [[5, 19], [8, 22], [7, 25], [12, 24], [18, 19], [22, 18], [21, 22], [24, 26]].forEach(function (at, i) {
          scenery(at[0], at[1] - 1, 'wild_tomb', 'tomb_' + i);
          foe('grave_zombie', at[0], at[1], { night: true, rise: true, texture: 'grave_zombie_' + i });
        });
        foe('pontianak19', 20, 24, { night: true, boss: true });
        break;
      case 'siren_shore':
        [19, 24, 29].forEach(function (x, i) {
          foe('wild_siren', x, version >= 2 ? 10 : 7, { boss: i === 1, sea: true, texture: 'siren20_' + i, voice: i });
        });
        break;
      case 'fossil_valley':
        scenery(7, 22, 'wild_fossil', 'purba_bones');
        scenery(13, 24, 'wild_fossil', 'purba_skull');
        foe('wild_raptor', 10, 18);
        foe('wild_raptor', 11, 25);
        foe('wild_horn', 10, 21, { boss: true });
        break;
      case 'stone_watch':
        scenery(22, 13, 'wild_watch', 'watch_stone');
        foe('sang_kelembai', 22, 12, { boss: true });
        break;
    }
  }

  var cacheSeed, cache = new Map();
  function chunk(seed, cx, cy, e, version) {
    if (cacheSeed !== seed) { cache.clear(); cacheSeed = seed; }
    var id = key(cx, cy) + ',' + e + ',' + (version ?? VERSION), c = cache.get(id);
    if (c) cache.delete(id); else c = terrain(seed, cx, cy, e, version);
    cache.set(id, c);
    if (cache.size > 64) cache.delete(cache.keys().next().value);
    return c;
  }
  function bossMarkers(s, p) {
    var w = s.wild, seed = w.trip, version = w.ver || 1, now = epoch(s) + w.offset, target = w.bossTarget;
    var rx = Math.floor(chunkAt(p.x) / 8), ry = Math.floor(chunkAt(p.y) / 8), candidates = [], closest = new Map(), limit = Infinity;
    if (target) closest.set(target.kind, Object.assign({}, target, { distance: Math.hypot(target.x - p.x, target.y - p.y) }));
    // Survey the regional rolls first. Generate terrain only to confirm a candidate's actual spawn.
    for (var y = ry - 16; y <= ry + 16; y++) for (var x = rx - 16; x <= rx + 16; x++) {
      var c = bossChunk(seed, x, y), cx = c.cx, cy = c.cy, e = chunkEpoch(w, cx, cy, now);
      if (!bossRoll(seed, x, y, cx, cy, e)) continue;
      var wx = cx * N, wy = cy * N;
      c.min = Math.hypot(Math.max(wx - p.x, p.x - (wx + N - 1), 0), Math.max(wy - p.y, p.y - (wy + N - 1), 0));
      c.epoch = e; candidates.push(c);
    }
    candidates.sort(function (a, b) { return a.min - b.min; });
    for (var i = 0; i < candidates.length; i++) {
      var r = candidates[i], wx = r.cx * N, wy = r.cy * N;
      if (r.min >= limit) break;
      var salt = hash(seed, r.epoch, 39, 961), info = biomes[biomeAt(salt, wx + 16, wy + 16, version)];
      var kind = regionalBoss(info, salt, r.cx, r.cy), best = closest.get(kind);
      if (target && target.kind === kind) continue;
      if (best && best.distance <= r.min) continue;
      var c = chunk(seed, r.cx, r.cy, r.epoch, version), cave = kind === caveGuardian.kind;
      var spawn = cave ? c.props.find(function (d) { return d.site === 'cave'; }) : c.enemies.find(function (d) { return d.boss && d.kind === kind; });
      if (!spawn || c.boss !== kind) continue;
      var defeatKey = cave ? caveGuardian.key : 'e' + spawn.key;
      var record = w.taken[key(c.cx, c.cy) + ',' + c.epoch];
      if (record && record[defeatKey]) continue;
      var bx = wx + spawn.x, by = wy + spawn.y, distance = Math.hypot(bx - p.x, by - p.y);
      if (best && distance >= best.distance) continue;
      closest.set(kind, { kind: kind, x: bx, y: by, distance: distance, cave: cave, night: !!spawn.night, epoch: c.epoch, defeatKey: defeatKey });
      if (closest.size === roamingKinds.size) limit = Math.max.apply(null, Array.from(closest.values(), function (b) { return b.distance; }));
    }
    return Array.from(closest.values()).sort(function (a, b) { return a.distance - b.distance; });
  }
  function layout(s) {
    var w = s.wild, now = epoch(s) + w.offset, chunks = new Map(), held = {};
    var grid = Array.from({ length: N * WIDTH }, function () { return new Array(N * WIDTH); });
    for (var j = 0; j < WIDTH; j++) for (var i = 0; i < WIDTH; i++) {
      var cx = w.origin.cx + i, cy = w.origin.cy + j, id = key(cx, cy), e = chunkEpoch(w, cx, cy, now);
      var c = chunk(w.trip, cx, cy, e, w.ver || 1);
      chunks.set(id, c); held[id] = e;
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) grid[j * N + y][i * N + x] = c.grid[y][x];
    }
    w.held = held;
    return { grid: grid, objects: [], enemies: [], chunks: chunks };
  }
  function caveLayout(s) {
    var w = s.wild, cave = w.cave, seed = hash(w.trip, cave.x, cave.y, cave.epoch), grid = [];
    var bend = 5 + seed % 15;
    for (var y = 0; y < 23; y++) {
      var row = [];
      for (var x = 0; x < 32; x++) row.push(
        y > 1 && y < 12 && x > 2 && x < 29 || y > 8 && y < 17 && Math.abs(x - bend) < 2 ||
        y > 14 && y < 21 && x > 2 && x < 29 ? (y < 7 && x > 20 && x < 26 ? 'q' : 'c') : 'X');
      grid.push(row);
    }
    return { grid: grid, objects: [], enemies: [], chunks: new Map() };
  }
  var area = { lvl: 1, exits: [], ride: {}, objects: [], pond: 'lake', amb: 'forest', decor: { n: 0 }, home: { x: 5, y: 19 }, chunked: true };
  LC.AREAS[ID] = Object.assign({}, area, { name: 'Tanah Luas', sub: 'beyond the last familiar shore', layout: layout, ride: { bike: 1 } });
  LC.AREAS[CAVE] = Object.assign({}, area, { name: 'Gua Tanah Luas', sub: 'a hollow beneath the shifting land', layout: caveLayout, cave: true, amb: 'cave', pond: 'cave' });
  LC.AREA_HOWTO[ID] = 'Finish Janji Buaya Putih and its epilogue, then buy a Kompas from Mak Ani.';
  LC.AREA_HOWTO[CAVE] = 'Find a cave entrance in the hills of Tanah Luas.';
  var warungStock = LC.warungStock;
  LC.warungStock = function () {
    var stock = warungStock.apply(this, arguments);
    return LC.wildUnlocked() && !stock.includes('kompas') ? stock.concat('kompas') : stock;
  };
  LC.Wild = {
    ID: ID, CAVE: CAVE, N: N, WIDTH: WIDTH, hash: hash, key: key, chunkAt: chunkAt, pin: pin, around: around, origin: origin,
    epoch: epoch, chunkEpoch: chunkEpoch, progress: progress, start: start, night: night, band: band, odds: odds, maxTier: maxTier,
    rollTier: rollTier, shadowCap: shadowCap, shadowWait: shadowWait, chunk: chunk, terrain: terrain, layout: layout, bossSite: bossSite,
    bossMarkers: bossMarkers, caveGuardian: caveGuardian,
    biomes: biomes, finds: finds, goods: goods, tiers: tiers, colors: colors, trophies: trophies, fruits: fruits, hunters: hunters, encounters: encounters,
    active: function (areaId) { return areaId === ID || areaId === CAVE; }
  };
})(window.LC);
