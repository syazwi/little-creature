// Aura concepts for the 5v5 (Bangkit), as looping GIFs. The owner chose B, Lightning Crown: it is in the game since v3.77
// (src/moba-art-aura.js and src/scenes/MobaRise.js). Since v3.84 all six are, drawn anew as pixels. Each one here is a small drawing function below.
// Begun by Codex, finished by Claude Code. The heroes' pictures come from docs/previews/spirit-ribbons-preview.html.
// Run with playwright and gifenc available: NODE_PATH=<folder>/node_modules node tools/make-aura-previews.cjs [A B C ...]
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const out = path.resolve(__dirname, '../docs/previews');
const source = fs.readFileSync(path.join(out, 'spirit-ribbons-preview.html'), 'utf8');
const assets = JSON.parse(source.slice(source.lastIndexOf('})([') + 3, source.lastIndexOf('])') + 1));

// ------------------------------------------------------------------ A to D, after the concept picture. This whole function goes into the page.
// Every aura is drawn in the game's own pixels: tones 1 dark, 2 the colour, 3 light, 4 nearly white. Everything repeats after one period.
function runtime(assets, letter, title, notes, foot) {
  const canvas = document.getElementById('preview'), ctx = canvas.getContext('2d', { willReadFrequently: true });
  const TAU = Math.PI * 2, period = 4000, GW = 100, GH = 116, OX = 50, OY = 100;
  const pictures = assets.map((a) => { const i = new Image(); i.src = a.png; return i; });
  const rgb = (css) => [1, 3, 5].map((i) => parseInt(css.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const ink = assets.map((a) => { const c = rgb(a.css), l = rgb(a.light); return [null, mix(c, [10, 24, 40], 0.45), c, l, mix(l, [255, 255, 255], 0.6)]; });
  const layer = () => { const c = document.createElement('canvas'); c.width = GW; c.height = GH; const x = c.getContext('2d', { willReadFrequently: true }); return { c, x, d: x.createImageData(GW, GH) }; };
  const back = layer(), front = layer();
  let tones, head = null;   // head: the hero's own pixels from the chest up. Whatever passes there goes behind, so no face is hidden
  function shape(a, i) { const c = document.createElement('canvas'); c.width = a.width; c.height = a.height; const x = c.getContext('2d'); x.drawImage(pictures[i], 0, 0); const d = x.getImageData(0, 0, a.width, a.height).data, left = Math.round(-a.width / 2), top = Math.round(-a.height * a.anchor); return (px, py) => { const u = px - left, v = py - top; return py < -a.tall * 0.44 && u >= 0 && v >= 0 && u < a.width && v < a.height && d[(v * a.width + u) * 4 + 3] > 90; }; }
  let heads = [];

  // ---- pixels. x to the right of the hero's feet, y up from them is negative
  function dot(L, x, y, tone, alpha) {
    const px = Math.round(x) + OX, py = Math.round(y) + OY;
    if (px < 0 || py < 0 || px >= GW || py >= GH) return;
    if (L === front && head && head(px - OX, py - OY)) return;
    const i = (py * GW + px) * 4, c = tones[tone], a = Math.round(alpha * 255);
    if (a < L.d.data[i + 3] && tone < 3) return;
    L.d.data[i] = c[0]; L.d.data[i + 1] = c[1]; L.d.data[i + 2] = c[2]; L.d.data[i + 3] = a;
  }
  function line(L, x0, y0, x1, y1, tone, alpha, thick) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5));
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; dot(L, x, y, tone, alpha); if (thick) dot(L, x + 1, y, tone, alpha); }
  }
  function diamond(L, x, y, r, alpha) {
    for (let j = -Math.ceil(r * 1.35); j <= r * 1.35; j++) for (let i = -Math.ceil(r); i <= r; i++) {
      const e = Math.abs(i) / r + Math.abs(j) / (r * 1.35); if (e > 1.02) continue;
      dot(L, x + i, y + j, e > 0.62 ? 3 : i + j < 0 ? 2 : 1, alpha);
    }
  }
  const noise = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

  // ---- A / Flame Surge: jagged tongues that sway, bright at the edge, dark inside, with a smaller fire in the middle
  function fire(H, W, ph, seed) {   // which pixels burn
    const tall = [0.42, 0.7, 0.8, 0.98, 0.9, 1, 0.76, 0.68, 0.4], tongues = tall.map((v, i) => { const s = (i - 4) / 4; return { x: s * W * 0.8, tip: s * W * 1.2, h: H * v * (1 + 0.1 * Math.sin(ph * 6 + i * 2.1 + seed) + 0.07 * Math.sin(ph * 9 + i * 4.3)), w: W * (0.36 - Math.abs(s) * 0.07), i }; });
    const on = (x, y) => tongues.some((q) => { const v = -y / q.h; if (v > 1) return false; const u = Math.max(0, v); return Math.abs(x - q.x - (q.tip - q.x) * u - Math.sin(u * 5.5 - ph * 5 + q.i * 1.3 + seed) * 3.4 * u) <= q.w * Math.pow(1 - u, 0.85) + 0.3; });
    const rows = []; for (let y = -98; y <= 5; y++) { const r = [], reach = W * 1.3; for (let x = -48; x <= 48; x++) r.push(y <= 6 * Math.sqrt(Math.max(0, 1 - x * x / reach / reach)) - 2 && on(x, y) ? 1 : 0); rows.push(r); }   // round at the ground
    return rows;
  }
  const lit = (m, x, y) => { const r = m[y + 98]; return r && r[x + 48] || 0; };
  function flame(a, n, ph) {
    const H = a.tall + 8 + n * 10, W = 15 + n * 3.2, big = fire(H, W, ph, 0), small = fire(H * 0.62, W * 0.72, ph, 3);
    for (let y = -97; y <= 5; y++) for (let x = -46; x <= 46; x++) {
      if (!lit(big, x, y)) continue;
      const edge = !lit(big, x - 1, y) || !lit(big, x + 1, y) || !lit(big, x, y - 1), rim = !lit(big, x - 3, y) || !lit(big, x + 3, y) || !lit(big, x, y - 4), core = lit(small, x, y), brim = core && (!lit(small, x - 1, y) || !lit(small, x + 1, y) || !lit(small, x, y - 1));
      dot(back, x, y, edge ? 3 : rim ? 2 : brim ? 3 : core ? 2 : 1, edge ? 0.95 : rim ? 0.85 : brim ? 0.55 : core ? 0.6 : 0.75);
    }
    for (let i = 0; i < 4 + n * 2; i++) {   // low tongues at the feet, in front
      const s = i / (3 + n * 2) * 2 - 1, h = (3 + n * 1.6) * (1 + 0.5 * Math.sin(ph * 8 + i * 2.6)), x = s * W * 1.05;
      for (let y = 0; y < h; y++) { const half = 2.2 * (1 - y / h); for (let q = -half; q <= half; q++) dot(front, x + q + s * y * 0.5, 4 * Math.sqrt(Math.max(0, 1 - s * s)) + 0.5 - y, half < 1 || Math.abs(q) > half - 1 ? 3 : 2, 0.9); }
    }
    embers(n * 3 + 2, W * 1.25, H * 1.1, ph, 1);
  }
  // ---- B / Lightning Crown: a crown over the head, bolts beside the shoulders, sparks on the ground
  function lightning(a, n, ph, k) {
    const y = -a.tall - 9 - n * 1.5 + 1.6 * Math.sin(ph * 2), w = 5 + n * 1.5, h = 5 + n;
    const spikes = [[-w, 0], [-w - 1.5, -h * 0.8], [-w * 0.5, -h * 0.35], [0, -h * 1.15], [w * 0.5, -h * 0.35], [w + 1.5, -h * 0.8], [w, 0]];
    for (let i = 1; i < spikes.length; i++) line(back, spikes[i - 1][0], y + spikes[i - 1][1], spikes[i][0], y + spikes[i][1], n > 1 ? 4 : 3, 1);
    for (let i = 0; i <= 30; i++) { const q = i / 30 * Math.PI; dot(back, Math.cos(q) * w, y + Math.sin(q) * 2.4, 3, 1); if (n > 1) dot(back, Math.cos(q) * w, y + 1 + Math.sin(q) * 2.4, 2, 0.9); }
    if (n > 2) for (const q of [1, 3, 5]) dot(back, spikes[q][0], y + spikes[q][1] - 1.5, 4, 0.6 + 0.4 * Math.sin(ph * 4 + q));
    // each bolt grows down beside the shoulder and fades. They take turns, so there is no hard flashing
    for (let side = -1; side <= 1; side += 2) for (let b = 0; b < n; b++) {
      const at = k * 6 + b / n + (side > 0 ? 0.5 / n : 0), turn = Math.floor(at) % 6, u = at - Math.floor(at), seed = turn * 31 + b * 7 + side * 3 + 40, grown = Math.min(1, u / 0.2), alpha = u < 0.45 ? 1 : 1 - (u - 0.45) / 0.55;
      const x = side * ([17, 24, 21][b] + n * 1.5), y = -a.tall * [0.98, 0.62, 1.3][b] - 2, size = (b ? 0.8 : 1) * (0.86 + n * 0.09), bend = [[0, 0], [5.5, 9], [-1, 11.5], [4.5, 21], [-4, 14.5], [1.2, 12]].map(([p, q], i) => [x + side * (p + (noise(seed + i) - 0.5) * 2.4) * size, y + (q + (noise(seed + i * 3) - 0.5) * 2) * size]);
      for (let yy = Math.floor(y - 2); yy <= y + 24 * size * grown; yy++) for (let xx = Math.floor(x - 12); xx <= x + 12; xx++) {   // a filled bolt with a bright heart
        let inside = false; for (let i = 0, j = 5; i < 6; j = i++) { const [xi, yi] = bend[i], [xj, yj] = bend[j]; if (yi > yy + 0.5 !== yj > yy + 0.5 && xx + 0.5 < (xj - xi) * (yy + 0.5 - yi) / (yj - yi) + xi) inside = !inside; }
        if (inside) { dot(back, xx, yy, 4, alpha); dot(back, xx + side, yy + 1, 2, alpha * 0.8); }
      }
      for (let i = 1; i < 6; i++) if (bend[i][1] < y + 24 * size * grown) line(back, ...bend[i - 1], ...bend[i], 3, alpha);
    }
    const R = 19 + n * 4;
    for (let i = 0; i < 6 + n * 4; i++) {   // the shockwave: flat spikes that run outward
      const q = i / (6 + n * 4) * TAU + 0.2, len = (5 + n * 1.7) * (0.65 + 0.35 * Math.sin(ph * 6 + i * 2.4)), c = Math.cos(q), s = Math.sin(q) * 0.3, L = s > 0 ? front : back;
      line(L, c * R * 0.72, s * R * 0.72 + 1, c * (R + len), s * (R + len) + 1 - (Math.abs(c) > 0.4 ? 1.5 : 0), 3, 0.95); line(L, c * R * 0.7, s * R * 0.7 + 2, c * R, s * R + 2, 2, 0.8);
    }
    ellipse(R * 0.72, R * 0.2, 1, 2, 0.6, 1);
    embers(n * 2, 28, a.tall + 14, ph, 1);
  }
  // ---- C / Spirit Ribbons: broad bands with pointed ends that wind up round the body
  function ribbons(a, n, ph) {
    const H = a.tall + 13 + n * 5, R = 20 + n * 2.4, bands = n > 1 ? 2 : 1, wide = 5.6 + n * 1.9;
    for (let b = 0; b < bands; b++) for (let i = 0; i <= 900; i++) {
      const u = i / 900, q = u * TAU * (n > 1 ? 1.05 : 1.3) - ph + b * Math.PI, z = Math.sin(q), r = R * (0.86 + 0.2 * Math.sin(u * Math.PI));
      const x = Math.cos(q) * r, y = 1 - u * H + z * 5.5, w = wide * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.02)), 0.75) * (b ? 0.8 : 1) * (0.72 + 0.28 * Math.abs(z)), L = z > 0 ? front : back;
      for (let j = -w / 2; j <= w / 2; j += 0.5) { const e = (j + w / 2) / w; dot(L, x + Math.cos(q) * 1.6 * (1 - (2 * e - 1) ** 2), y + j, z > 0 ? e < 0.3 ? 4 : e < 0.55 ? 3 : 2 : e < 0.25 ? 3 : e < 0.6 ? 2 : 1, z > 0 ? 0.95 : 0.8); }
    }
    ellipse(R * 0.95, 4.5, 1, 2, 0.4, 1);
    embers(n * 3, R * 1.25, H, ph, 1);
  }
  // ---- D / Guardian Halo: a ring behind the head, stones on it, and a ring of signs on the ground
  function halo(a, n, ph) {
    const R = 17 + n * 3, cy = -a.tall * 0.72, sway = ph;
    for (let i = 0; i < 420; i++) {   // the ring, open at the bottom. A bright spot runs along it
      const q = i / 420 * TAU, c = Math.cos(q), s = Math.sin(q); if (s > 0.62) continue;
      const shine = Math.pow(0.5 + 0.5 * Math.cos(q - ph * 2), 6); dot(back, c * R, cy + s * R, shine > 0.4 ? 4 : 3, 0.95); dot(back, c * (R + 1), cy + s * (R + 1), 2, 0.85);
      if (n > 2) dot(back, c * (R - 4), cy + s * (R - 4), 2, i % 14 < 9 ? 0.7 : 0);
    }
    const stones = n === 1 ? [-90] : n === 2 ? [-90, 180, 0] : [-90, 180, 0, -135, -45];
    stones.forEach((d, i) => { const q = d * Math.PI / 180, size = (d % 90 ? 2.6 : 3.4 + n * 0.5) * (1 + 0.1 * Math.sin(ph * 2 - i * 1.3)); diamond(back, Math.cos(q) * R, cy + Math.sin(q) * R, size, 1); });
    const F = 20 + n * 3.2;
    ellipse(F, F * 0.27, 1, 3, 0.95, 0); ellipse(F - 4, F * 0.27 - 1.5, 1, 2, 0.75, 0); if (n > 2) ellipse(F + 4, F * 0.27 + 1.6, 1, 2, 0.6, 0);
    for (let i = 0; i < 6 + n * 2; i++) { const q = i / (6 + n * 2) * TAU + sway, c = Math.cos(q), s = Math.sin(q), L = s > 0 ? front : back; line(L, c * (F - 3), s * (F - 3) * 0.27 + 1, c * (F - 1), s * (F - 1) * 0.27 + 1, 4, 0.95); }
    diamond(front, 0, 1 + F * 0.27, 2.2 + n * 0.3, 1);
    embers(n * 2, F, a.tall + 14, ph, 1);
  }
  function ellipse(rx, ry, y, tone, alpha, gaps) {
    for (let i = 0; i < 360; i++) { const q = i / 360 * TAU; if (gaps && i % 40 > 30) continue; dot(Math.sin(q) > 0 ? front : back, Math.cos(q) * rx, y + Math.sin(q) * ry, tone, alpha); }
  }
  function embers(count, w, h, ph, turns) {   // small motes that rise
    for (let i = 0; i < count; i++) {
      const u = (ph / TAU * turns + i / count + noise(i) * 0.3) % 1, x = (noise(i + 20) * 2 - 1) * w + Math.sin(ph * 2 + i) * 2, alpha = Math.sin(u * Math.PI);
      dot(back, x, -u * h - 2, i % 2 ? 3 : 2, alpha); if (i % 3 === 0) dot(back, x + 1, -u * h - 2, 3, alpha);
    }
  }
  const draw = { A: flame, B: lightning, C: ribbons, D: halo }[letter];

  function label(text, x, y, size, color, align = 'center', bold = false) { ctx.fillStyle = color; ctx.font = (bold ? 'bold ' : '') + size + 'px Arial'; ctx.textAlign = align; ctx.fillText(text, x, y); }
  function put(L, x, y, glow) {
    L.x.putImageData(L.d, 0, 0);
    if (glow) { ctx.save(); ctx.filter = 'blur(7px)'; ctx.globalAlpha = 0.5; ctx.drawImage(L.c, x - OX, y - OY); ctx.restore(); }
    ctx.drawImage(L.c, x - OX, y - OY);
  }
  window.renderAt = function (ms) {
    const k = (ms % period) / period, ph = k * TAU;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.fillStyle = '#142922'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.scale(2, 2); ctx.imageSmoothingEnabled = false;
    label(letter + ' / ' + title.toUpperCase(), 275, 25, 17, '#f0f4df', 'center', true);
    label('Bangkit aura  /  4-second loop  /  5 category colours', 275, 41, 8, '#a4bbb0');
    for (let col = 0; col < 5; col++) {
      const a = assets[col], x = 110 + col * 95;
      label(a.category.toUpperCase(), x, 62, 10, a.css, 'center', true); label(a.kind[0].toUpperCase() + a.kind.slice(1), x, 74, 8, '#a4bbb0');
      for (let row = 0; row < 3; row++) {
        const y = 158 + row * 113, n = row + 1;
        if (col === 0) { label('WIN ' + n, 11, y - 35, 10, '#d6e5dc', 'left', true); label(notes[row], 11, y - 23, 7, '#a4bbb0', 'left'); }
        ctx.fillStyle = '#0c1e19'; ctx.beginPath(); ctx.ellipse(x, y + 2, 22, 5, 0, 0, TAU); ctx.fill();
        back.d.data.fill(0); front.d.data.fill(0); tones = ink[col]; head = heads[col];
        draw(a, n, ph, k);
        put(back, x, y, true); ctx.drawImage(pictures[col], Math.round(x - a.width / 2), Math.round(y - a.height * a.anchor)); put(front, x, y, false);
      }
    }
    label(foot, 275, 405, 8, '#a4bbb0');
  };
  window.ready = Promise.all(pictures.map((i) => i.decode())).then(() => { heads = assets.map(shape); window.renderAt(0); if (!location.search.includes('capture')) { const start = performance.now(); (function tick(t) { window.renderAt(Math.max(0, t - start)); requestAnimationFrame(tick); })(start); } });
}

// ------------------------------------------------------------------ Codex's two extra ideas, on Codex's own page
function orbit(a, rise, phase, front) {
  const count = rise + 1;
  for (let ring = 0; ring < count; ring++) {
    const radius = 24 + rise * 2, tilt = (ring - (count - 1) / 2) * .65;
    function at(angle) {
      const x = Math.cos(angle) * radius, y = Math.sin(angle) * 7;
      return { x: x * Math.cos(tilt) - y * Math.sin(tilt),
        y: -a.tall * .47 + x * Math.sin(tilt) + y * Math.cos(tilt), z: Math.sin(angle) };
    }
    for (let k = 0; k < 100; k++) {
      const angle = k / 100 * TAU, p = at(angle), q = at(angle + TAU / 100);
      if ((p.z > 0) !== front) continue;
      ctx.globalAlpha = front ? .2 : .12; ctx.strokeStyle = a.css; ctx.lineWidth = .65;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
    }
    for (let spark = 0; spark < 2; spark++) {
      const angle = phase * (ring % 2 ? -1 : 1) + ring * 2.1 + spark * Math.PI;
      for (let trail = 12; trail >= 0; trail--) {
        const p = at(angle - trail * .045 * (ring % 2 ? -1 : 1));
        if ((p.z > 0) !== front) continue;
        const face = front && Math.abs(p.x) < 11 && p.y < -a.tall * .5;
        ctx.globalAlpha = (1 - trail / 13) * (front ? 1 : .55) * (face ? .2 : 1);
        ctx.fillStyle = trail < 2 ? a.light : a.css;
        const s = trail === 0 ? 2 : 1;
        ctx.fillRect(Math.round(p.x) - s / 2, Math.round(p.y) - s / 2, s, s);
        if (!trail) { ctx.globalAlpha *= .18; ctx.fillStyle = a.css; ctx.fillRect(p.x - 3, p.y - 3, 6, 6); }
      }
    }
  }
  ctx.globalAlpha = 1;
}

function pulse(a, rise, phase, front) {
  const count = rise + 1;
  for (let ring = 0; ring < count; ring++) {
    const u = (phase / TAU + ring / count) % 1;
    const y = -u * (a.tall + 15), radius = 19 + rise * 2 + 5 * Math.sin(u * Math.PI);
    const alpha = Math.pow(Math.sin(u * Math.PI), .7) * (front ? .75 : .4);
    for (let k = 0; k < 60; k++) {
      const angle = k / 60 * TAU, next = (k + 1) / 60 * TAU;
      if ((Math.sin(angle) > 0) !== front) continue;
      const x = Math.cos(angle) * radius;
      const face = front && Math.abs(x) < 12 && y < -a.tall * .48 && y > -a.tall * .94;
      ctx.globalAlpha = alpha * (face ? .12 : 1); ctx.strokeStyle = a.css; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(x, y + Math.sin(angle) * 5);
      ctx.lineTo(Math.cos(next) * radius, y + Math.sin(next) * 5); ctx.stroke();
      ctx.globalAlpha *= .65; ctx.strokeStyle = a.light; ctx.lineWidth = .5; ctx.stroke();
    }
  }
  if (!front) {
    const beat = .5 + .5 * Math.sin(phase * 2);
    ctx.globalAlpha = .15 + beat * .3; ctx.strokeStyle = a.css; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(0, 1, 22 + beat * 7, 5 + beat * 2, 0, 0, TAU); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------------ the list, the pages and the GIFs
const concepts = [
  { id: 'A', title: 'Flame Surge', name: 'a-flame-surge', notes: ['Small fire', 'Taller', 'Full fire'], text: 'Fierce fire that grows taller with every win.' },
  { id: 'B', title: 'Lightning Crown', name: 'b-lightning-crown', since: 'v3.77', notes: ['Small crown', 'More bolts', 'Full crown'], text: 'A crown over the head, bolts beside the shoulders, sparks on the ground.' },
  { id: 'C', title: 'Spirit Ribbons', name: 'c-spirit-ribbons', notes: ['One ribbon', 'Two ribbons', 'Wide ribbons'], text: 'Broad bands of light wind up round the hero, in front and behind.' },
  { id: 'D', title: 'Guardian Halo', name: 'd-guardian-halo', notes: ['One stone', 'Three stones', 'Five stones'], text: 'A calm ring behind the head with shining stones, and a ring on the ground.' },
  { id: 'E', title: 'Orbiting Sparks', name: 'e-orbiting-sparks', codex: orbit, text: 'Small sparks circle the hero. Very light.' },
  { id: 'F', title: 'Pulsing Rings', name: 'f-pulsing-rings', codex: pulse, text: 'Rings rise from the feet to the head, again and again.' },
];
function page(c) {
  if (c.codex) {
    const body = c.codex.toString();
    return source.replace(/function ribbon\(a,rise,phase,front\)\{[\s\S]*?\n function label/, () => 'function ribbon(a,rise,phase,front)' + body.slice(body.indexOf('{')) + '\n function label')
      .replaceAll('Spirit Ribbons', c.title).replace('C / SPIRIT RIBBONS', c.id + ' / ' + c.title.toUpperCase()).replace("['Light','Flowing','Full aura']", "['Light','Medium','Full aura']")
      .replace('Preview only - awaiting your approval', 'Preview only, not in the game yet').replaceAll("'RISE '", "'WIN '").replace('Animated concept preview  /  4-second seamless loop', 'Bangkit aura  /  4-second loop  /  5 category colours');
  }
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${c.title}</title><style>html,body{margin:0;background:#142922;display:grid;place-items:center;min-height:100%}canvas{display:block;max-width:100vw;height:auto;image-rendering:pixelated}</style><canvas id="preview" width="1100" height="820" aria-label="${c.title} in five category colours, after one, two and three wins"></canvas><script>(${runtime.toString()})(${JSON.stringify(assets)}, ${JSON.stringify(c.id)}, ${JSON.stringify(c.title)}, ${JSON.stringify(c.notes)}, ${JSON.stringify(c.since ? 'In the game since ' + c.since : 'Preview only, not in the game yet')});</script></html>`;
}
const card = (c) => `<article${c.since ? ' class="used"' : ''}><h2>${c.id} / ${c.title}</h2><p>${c.text} ${c.since ? '<b>In the game since ' + c.since + '.</b>' : ''}</p><a href="${c.name}.gif"><img src="${c.name}.gif" width="1100" height="820" alt="${c.title}: five categories, after one, two and three wins"></a></article>`;
const index = () => `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Bangkit auras</title><style>
*{box-sizing:border-box}body{margin:0;padding:28px;background:#10251e;color:#eff4df;font:16px/1.5 system-ui,sans-serif}
header,main{max-width:1500px;margin:0 auto}header{margin-bottom:24px}h1{margin:0 0 4px;font-size:28px}h3{max-width:1500px;margin:36px auto 14px;font-size:20px}p{color:#b5c8bd;margin:0}
main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}
article{background:#142922;border:1px solid #375448;border-radius:12px;overflow:hidden}.used{border-color:#c4e9ad}b{color:#c4e9ad}h2{margin:16px 20px 0;font-size:20px}article p{margin:0 20px 12px}
img{display:block;width:100%;height:auto}a:focus-visible{outline:3px solid #c4e9ad}
@media(max-width:850px){main{grid-template-columns:1fr}body{padding:16px}}
</style><header><h1>Bangkit auras</h1><p>Six styles in the five category colours, after one, two and three wins. All six are in the game since v3.84: every player chooses one. Click a picture to see it large.</p></header>
<main>${concepts.filter((c) => !c.codex).map(card).join('\n')}</main>
<h3>Two more ideas</h3><main>${concepts.filter((c) => c.codex).map(card).join('\n')}</main></html>`;

module.exports = { concepts, page, index, out };
if (require.main === module) (async () => {
  const { chromium } = require('playwright'), { GIFEncoder, quantize, applyPalette } = require('gifenc');
  const only = process.argv.slice(2), W = 1100, H = 820, FRAMES = 80, DELAY = 50, errors = [];
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const tab = await browser.newPage({ viewport: { width: W, height: H } });
    tab.on('pageerror', (error) => errors.push(error.message));
    for (const c of concepts) {
      if (only.length && !only.includes(c.id)) continue;
      const file = path.join(out, c.name); fs.writeFileSync(file + '.html', page(c));
      await tab.goto(pathToFileURL(file + '.html').href + '?capture'); await tab.evaluate(() => window.ready);
      const pixels = async (ms) => Buffer.from(await tab.evaluate((ms) => {
        window.renderAt(ms); const v = document.getElementById('preview'), bytes = v.getContext('2d').getImageData(0, 0, v.width, v.height).data; let s = '';
        for (let i = 0; i < bytes.length; i += 16384) s += String.fromCharCode(...bytes.subarray(i, i + 16384));
        return btoa(s);
      }, ms), 'base64');
      const samples = []; for (const t of [0, 700, 1550, 2650]) samples.push(await pixels(t));
      const palette = quantize(Buffer.concat(samples), 255), gif = GIFEncoder(), blank = palette.length; palette.push([0, 0, 0]);   // the last colour means: as in the frame before
      let was = null;
      for (let i = 0; i < FRAMES; i++) {
        const now = applyPalette(await pixels(i * DELAY), palette.slice(0, blank)), show = was ? now.map((v, k) => v === was[k] ? blank : v) : now;
        gif.writeFrame(show, W, H, { palette: i ? undefined : palette, delay: DELAY, repeat: 0, transparent: !!was, transparentIndex: blank, dispose: 1 }); was = now;
      }
      gif.finish(); fs.writeFileSync(file + '.gif', gif.bytes());
      console.log(`${c.id} / ${c.title}: ${FRAMES} frames, ${FRAMES * DELAY / 1000} s, ${(gif.bytes().length / 1e6).toFixed(1)} MB`);
    }
  } finally { await browser.close(); }
  if (errors.length) throw new Error(errors.join('\n'));
  fs.writeFileSync(path.join(out, 'aura-options.html'), index()); console.log('Compare them: docs/previews/aura-options.html');
})().catch((error) => { console.error(error); process.exitCode = 1; });
