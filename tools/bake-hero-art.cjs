// Turns the painted hero sheets (4 poses in a row, 16 or more, transparent, one file for each hero: docs/art-source/heroes) into src/hero-sheets.js, small enough to ship.
// NODE_PATH=<tools>/node_modules node tools/bake-hero-art.cjs docs/art-source/heroes
// src/hero-art.js says what the poses are for. The last three are only for the story, where each friend stands by himself.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const from = process.argv[2], K = 3;   // K: how many pixels for one pixel of the game
// how tall each one stands, in pixels of the game. Bualang: with his kite
const TALL = { badang: 44, belalang: 34, lampai: 37, semaun: 42, pelita: 33, kancil: 28, kesuma: 35, bualang: 46, sejinjang: 41, ledang: 40, naga: 39, tanggang: 39, bongsu: 39, maya: 39, sekawan: 38, kelam: 40, kudin: 36, leman: 35, sani: 35 };
// the head by itself: its middle from the point between the feet, and how much of the picture, in pixels of the game
const FACE = { badang: [2, -34, 23], belalang: [2, -25, 21], lampai: [3, -28, 22], semaun: [2, -32, 23], pelita: [0, -17, 30], kancil: [10, -21, 19], kesuma: [1, -27, 21], bualang: [7, -24, 20], sejinjang: [0, -32, 22], ledang: [1, -31, 22], naga: [7, -30, 24], tanggang: [2, -30, 23], bongsu: [1, -31, 22], maya: [9, -32, 20], sekawan: [0, -28, 23], kelam: [3, -30, 23], kudin: [0, -26, 22], leman: [2, -28, 21], sani: [0, -28, 21] };
// who floats, with a hem that trails behind: the body goes over the ring on the ground
const SHIFT = { maya: -7, kelam: -3 };
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true }), page = await browser.newPage(), out = {};
  try {
    for (const id of Object.keys(TALL)) {
      const file = ['.webp', '.png'].map((e) => path.join(from, id + e)).find((f) => fs.existsSync(f)); if (!file) { console.log(id.padEnd(10), 'no sheet'); continue; }
      const q = await page.evaluate(async ([src, tall, K, shift, F]) => {
        const im = new Image(); im.src = src; await im.decode();
        const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), c = canvas(im.width, im.height), x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(im, 0, 0); const all = x.getImageData(0, 0, c.width, c.height), d = all.data, cells = [], rows = Math.round(im.height / (im.width / 4)), many = rows * 4;
        for (let i = 3; i < d.length; i += 4) d[i] = d[i] < 70 ? 0 : d[i] > 215 ? 255 : Math.round((d[i] - 70) * 255 / 145);   // the haze round the figures goes, soft edges stay
        x.putImageData(all, 0, 0);
        for (let i = 0; i < many; i++) {
          const x0 = Math.round(i % 4 * c.width / 4), y0 = Math.round((i >> 2) * c.height / rows), x1 = Math.round((i % 4 + 1) * c.width / 4), y1 = Math.round(((i >> 2) + 1) * c.height / rows), w = x1 - x0, h = y1 - y0, at = (u, v) => d[((y0 + v) * c.width + x0 + u) * 4 + 3];
          // groups of pixels that hang together: a crumb of the pose next door touches the edge and is small
          const mark = new Int32Array(w * h), groups = [0]; let l = w, t = h, r = -1, b = -1;
          for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) if (at(u, v) > 0 && !mark[v * w + u]) {
            const n = groups.length, stack = [v * w + u]; let size = 0, edge = false; mark[v * w + u] = n;
            while (stack.length) { const p = stack.pop(), pu = p % w, pv = (p / w) | 0; size++; if (!pu || !pv || pu === w - 1 || pv === h - 1) edge = true; [[pu + 1, pv], [pu - 1, pv], [pu, pv + 1], [pu, pv - 1]].forEach(([a, e]) => { if (a >= 0 && e >= 0 && a < w && e < h && at(a, e) > 0 && !mark[e * w + a]) { mark[e * w + a] = n; stack.push(e * w + a); } }); }
            groups.push({ size, gone: size < 6 || edge && size < 500 });
          }
          for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) { const m = mark[v * w + u]; if (!m) continue; if (groups[m].gone) { d[((y0 + v) * c.width + x0 + u) * 4 + 3] = 0; continue; } if (at(u, v) < 110) continue; l = Math.min(l, u); r = Math.max(r, u); t = Math.min(t, v); b = Math.max(b, v); }
          // where the feet are: the middle of the lowest part of the biggest group
          const big = groups.reduce((m, o, n) => n && o.size > (m ? groups[m].size : 0) ? n : m, 0); let low = -1, a = w, z = -1, sum = 0, num = 0;
          for (let v = h - 1; v >= 0; v--) for (let u = 0; u < w; u++) if (mark[v * w + u] === big && at(u, v) > 110) { if (low < 0) low = v; sum += u; num++; if (v > low - 26) { a = Math.min(a, u); z = Math.max(z, u); } }
          cells.push({ x0, y0, w, h, l, t, r, b, low, feet: (a + z) / 2, mass: sum / num });
        }
        x.putImageData(all, 0, 0);
        const scale = tall * K / (cells[0].low + 1 - cells[0].t), floors = Array.from({ length: rows }, (_, r) => { const s = cells.slice(r * 4, r * 4 + (r === 3 ? 3 : 4)).map((q) => q.low).sort((p, q) => p - q); return s[s.length >> 1]; });
        const spots = []; let X = 1, Y = 1, row = 0; const wide = 1024;
        cells.forEach((q, i) => {
          const w = Math.ceil((q.r - q.l + 1) * scale) + 2, h = Math.ceil((q.b - q.t + 1) * scale) + 2; if (X + w + 1 > wide) { X = 1; Y += row + 1; row = 0; }
          const middle = i === 15 ? q.mass * 0.5 + q.feet * 0.5 : q.feet; spots.push([X, Y, w, h, Math.round((q.l - middle) * scale + shift * K) - 1, Math.round((q.t - floors[i >> 2] - 1) * scale) - 1]); X += w + 1; row = Math.max(row, h);
        });
        const P = 96; if (X + P + 1 > wide) { X = 1; Y += row + 1; row = 0; } const face = [X, Y, P, P]; row = Math.max(row, P);
        const o = canvas(wide, Y + row + 1), g = o.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
        spots.forEach((s, i) => { const q = cells[i]; g.drawImage(c, q.x0 + q.l, q.y0 + q.t, q.r - q.l + 1, q.b - q.t + 1, s[0] + 1, s[1] + 1, (q.r - q.l + 1) * scale, (q.b - q.t + 1) * scale); });
        const q0 = cells[0], unit = K / scale, side = F[2] * unit; g.save(); g.beginPath(); g.rect(...face); g.clip(); g.drawImage(c, q0.x0 + q0.feet + F[0] * unit - side / 2, q0.y0 + floors[0] + 1 + F[1] * unit - side / 2, side, side, ...face); g.restore();
        return { img: o.toDataURL('image/webp', 0.9), w: o.width, h: o.height, cells: spots, face };
      }, ['data:image/' + path.extname(file).slice(1) + ';base64,' + fs.readFileSync(file).toString('base64'), TALL[id], K, SHIFT[id] || 0, FACE[id]]);
      out[id] = q; console.log(id.padEnd(10), q.w + 'x' + q.h, Math.round(q.img.length / 1024) + ' KB');
    }
    if (!Object.keys(out).length) throw new Error('No sheets in ' + from);
    fs.writeFileSync(path.join(__dirname, '../src/hero-sheets.js'), '/* Made by tools/bake-hero-art.cjs: do not change it by hand. The painted heroes, for src/hero-art.js.\n * cells: x, y, width and height on the picture, then where that is from the point between the feet, all in 1/' + K + ' of a pixel of the game. */\n(function (LC) {\n  LC.HeroSheets = { k: ' + K + ', heroes: {\n' +
      Object.keys(out).map((id) => `    ${id}: { tall: ${TALL[id]}, w: ${out[id].w}, h: ${out[id].h}, cells: ${JSON.stringify(out[id].cells)}, face: ${JSON.stringify(out[id].face)},\n      img: '${out[id].img}' }`).join(',\n') + '\n  } };\n})(window.LC);\n');
    console.log('src/hero-sheets.js', Math.round(fs.statSync(path.join(__dirname, '../src/hero-sheets.js')).size / 1024) + ' KB');
  } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
