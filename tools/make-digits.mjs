// Clearer 2, 5 and 7 for the game's font. In Pixelify Sans the 5 reads as S and the 7 as 1, which matters where health,
// prices and seconds are read at a glance. Writes src/moba-font.js. Usage: node tools/make-digits.mjs
import { writeFileSync } from 'node:fs';
const DIGITS = {
  2: ['.###.', '#...#', '....#', '..##.', '.#...', '#....', '#####'],
  5: ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  7: ['#####', '....#', '...#.', '...#.', '..#..', '..#..', '..#..']
};
// the measurements of a digit in Pixelify Sans, in thousandths of the size
const LEFT = 47, TOP = 641, CELL_W = 96.8, CELL_H = 93.86, WIDE = 586, ASC = 920, DESC = -280;
const u8 = (...v) => v, u16 = (...v) => v.flatMap((n) => [n >> 8 & 255, n & 255]), u32 = (...v) => v.flatMap((n) => [n >>> 24, n >> 16 & 255, n >> 8 & 255, n & 255]);
function glyph(rows) {   // every run of filled cells is one rectangle, a little taller than its row so the rows join
  const boxes = [];
  rows.forEach((row, r) => { for (const m of row.matchAll(/#+/g)) boxes.push([m.index, r, m[0].length]); });
  const pts = boxes.map(([c, r, n]) => { const x0 = Math.round(LEFT + c * CELL_W), x1 = Math.round(LEFT + (c + n) * CELL_W), y1 = Math.round(TOP - r * CELL_H), y0 = Math.round(TOP - (r + 1) * CELL_H); return [[x0, y0], [x0, y1], [x1, y1], [x1, y0]]; });
  const all = pts.flat(), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const out = [...u16(pts.length, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)), ...pts.flatMap((_, i) => u16(i * 4 + 3)), ...u16(0), ...all.map(() => 1)];
  for (const k of [0, 1]) { let at = 0; for (const p of all) { out.push(...u16(p[k] - at)); at = p[k]; } }
  while (out.length % 4) out.push(0);
  return out;
}
const chars = Object.keys(DIGITS).map(Number), glyphs = [[], ...chars.map((d) => glyph(DIGITS[d]))], n = glyphs.length;
const offsets = [0]; glyphs.forEach((g) => offsets.push(offsets.at(-1) + g.length));
const segs = [...chars.map((d, i) => [48 + d, 48 + d, i + 1 - 48 - d]), [0xffff, 0xffff, 1]], sc = segs.length, pow = 2 ** Math.floor(Math.log2(sc));
const cmap4 = [...u16(4, 16 + sc * 8, 0, sc * 2, pow * 2, Math.log2(pow), sc * 2 - pow * 2), ...segs.flatMap((s) => u16(s[1])), ...u16(0), ...segs.flatMap((s) => u16(s[0])), ...segs.flatMap((s) => u16(s[2] & 0xffff)), ...segs.flatMap(() => u16(0))];
const names = [[1, 'LC Digits'], [2, 'Regular'], [4, 'LC Digits'], [6, 'LCDigits']], str = names.flatMap(([, s]) => [...s].flatMap((c) => u16(c.charCodeAt(0))));
let at = 0;
const records = names.flatMap(([id, s]) => { const r = u16(3, 1, 0x409, id, s.length * 2, at); at += s.length * 2; return r; });
const T = {
  'OS/2': [...u16(4, WIDE, 400, 5, 0), ...u16(650, 600, 0, 75, 650, 600, 0, 350, 50, 260, 0), ...Array(10).fill(0), ...u32(1, 0, 0, 0), ...[...'LC  '].map((c) => c.charCodeAt(0)), ...u16(0x40, 48 + chars[0], 48 + chars.at(-1), ASC, DESC & 0xffff, 0, ASC, -DESC), ...u32(1, 0), ...u16(453, 641, 0, 32, 0)],
  cmap: [...u16(0, 1, 3, 1), ...u32(12), ...cmap4],
  glyf: glyphs.flat(),
  head: [...u32(0x10000, 0x10000, 0, 0x5F0F3CF5), ...u16(3, 1000), ...u32(0, 0, 0, 0), ...u16(0, -16 & 0xffff, WIDE, TOP, 0, 8, 2, 1, 0)],
  hhea: [...u32(0x10000), ...u16(ASC, DESC & 0xffff, 0, WIDE, 0, 0, WIDE, 1, 0, 0, 0, 0, 0, 0, 0, n)],
  hmtx: glyphs.flatMap((_, i) => u16(WIDE, i ? LEFT : 0)),
  loca: offsets.flatMap((o) => u32(o)),
  maxp: [...u32(0x10000), ...u16(n, 64, 16, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0)],
  name: [...u16(0, names.length, 6 + names.length * 12), ...records, ...str],
  post: [...u32(0x30000, 0), ...u16(-100 & 0xffff, 50), ...u32(0, 0, 0, 0, 0)]
};
const sum = (b) => { let s = 0; for (let i = 0; i < b.length; i += 4) s = (s + ((b[i] || 0) * 16777216 + ((b[i + 1] || 0) << 16) + ((b[i + 2] || 0) << 8) + (b[i + 3] || 0))) >>> 0; return s; };
const tags = Object.keys(T).sort(), big = 2 ** Math.floor(Math.log2(tags.length));
let head = [...u32(0x10000), ...u16(tags.length, big * 16, Math.log2(big), tags.length * 16 - big * 16)], body = [], pos = 12 + tags.length * 16, headAt = 0;
for (const t of tags) { const b = T[t], len = b.length; if (t === 'head') headAt = pos; head.push(...[...t].map((c) => c.charCodeAt(0)), ...u32(sum(b), pos, len)); body.push(...b); while (body.length % 4) body.push(0); pos = 12 + tags.length * 16 + body.length; }
const font = [...head, ...body], fix = (0xB1B0AFBA - sum(font)) >>> 0;
font.splice(headAt + 8, 4, ...u32(fix));
const b64 = Buffer.from(font).toString('base64');
writeFileSync(new URL('../src/moba-font.js', import.meta.url), `/* Lima Pendekar: a clearer 2, 5 and 7 for its numbers, as a font of three letters. Made by tools/make-digits.mjs: change it there.
 * Everything else falls through to the game's own font. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var data = '${b64.match(/.{1,180}/g).join("' +\n    '")}';
  LC.digits = function (family) { return LC.digits.ready && /^["']?Pixelify/.test(family) ? '"LC Digits", ' + family : family; };
  LC.digits.ready = false;
  try {
    var raw = atob(data), bytes = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    new FontFace('LC Digits', bytes.buffer).load().then(function (f) { document.fonts.add(f); LC.digits.ready = true; }, function () { /* the game's own digits will do */ });
  } catch (e) { /* an old browser: the same */ }
})(window.LC);
`);
console.log(`src/moba-font.js: ${font.length} bytes of font`);
