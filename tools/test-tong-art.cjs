// Playwright integration check. Set TONG_PREVIEW to export the sheet and a GIF (requires gifenc).
const { chromium } = require('playwright');
const { resolve, join } = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const fs = require('node:fs');

(async () => {
  const b = await chromium.launch({ channel: 'msedge', args: ['--allow-file-access-from-files',
    process.env.WEBGL ? '--enable-unsafe-swiftshader' : '--disable-webgl'] });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    p.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
    await p.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
    await p.waitForFunction(() => window.LC?.game?.scene.isActive('Title'), null, { timeout: 90000 });
    await p.evaluate(() => LC.game.scene.start('Moba'));
    await p.waitForFunction(() => LC.game.scene.isActive('MobaUI'), null, { timeout: 60000 });
    const data = await p.evaluate(preview => {
      const w = LC.game.scene.getScene('Moba');
      w.ui.prepare(); LC.MobaBadges.begin();
      const roster = ['damit','tuah','badang','sejinjang','belalang','semaun','kesuma','taruna','naga','tanggang'];
      w.startMatch(roster.map((kind, i) => ({ kind, bot: false, name: kind, job: 'mid', team: i < 5 ? 0 : 1 })),
        231, 'normal', null, [{bot:false}, {bot:false}], -1);
      w.ui.layout(); w.sync(); w.moveCamera(0.1, 0);
      const h = w.own(), event = { kind: 'tong', x: h.x, y: h.y, by: h.id, r: 36 };
      const reduced = LC.HitFeel.reducedMotion;
      LC.HitFeel.reducedMotion = () => false;
      w.playBurst(event, h);
      const fire = w.movers.find(m => m.im.texture.key === 'tong_bedil_blast');
      if (!fire) throw Error('No Tong Bedil explosion');
      const sheet = fire.im.texture.getSourceImage(), names = [], frames = [];
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 96;
      const g = canvas.getContext('2d', { willReadFrequently: true });
      function frame(f, y, alpha, spark) {
        if (!preview) return;
        g.fillStyle = '#192030'; g.fillRect(0, 0, 96, 96);
        g.fillStyle = '#252937'; g.fillRect(0, 63, 96, 33);
        g.fillStyle = '#101320'; g.beginPath(); g.ellipse(48, 69, 15, 3, 0, 0, Math.PI * 2); g.fill();
        g.globalAlpha = alpha;
        g.drawImage(f.source.image, f.cutX, f.cutY, f.cutWidth, f.cutHeight, 48 - f.cutWidth / 2, y, f.cutWidth, f.cutHeight);
        g.globalAlpha = 1;
        if (spark) { g.fillStyle = '#ff8326'; g.fillRect(47, 50, 3, 3); g.fillStyle = '#fff4a2'; g.fillRect(48, 49, 1, 4); }
        const bytes = g.getImageData(0, 0, 96, 96).data;
        frames.push(btoa(String.fromCharCode(...bytes)));
      }
      for (let i = 0; i < 4; i++) frame(w.textures.getFrame('moba', 'tong'), 49, 1, i % 2);
      for (let i = 0; i < 16; i++) {
        fire.step(i / 16);
        names.push(fire.im.frame.name);
        frame(fire.im.frame, 0, fire.im.alpha);
      }
      for (let i = 0; i < 4; i++) w.playBurst(event, h);
      const blasts = w.movers.filter(m => m.im.texture === fire.im.texture);
      w.castFrame(null, 0.8);
      const cleaned = blasts.every(m => !m.im.active);
      LC.HitFeel.reducedMotion = () => true;
      w.playBurst(event, h);
      const calm = w.movers.at(-1);
      calm.step(0.75);
      const still = calm.im.frame.name === 'blast4' && calm.im.alpha < 0.3;
      w.clearCast(); LC.HitFeel.reducedMotion = reduced;
      return { names, cleaned, count: blasts.length, still, frames, sheet: preview && sheet.toDataURL() };
    }, !!process.env.TONG_PREVIEW);
    assert.equal(new Set(data.names).size, 16);
    assert.equal(data.count, 5);
    assert.ok(data.cleaned && data.still);
    assert.deepEqual(errors, []);
    if (data.sheet) {
      const { GIFEncoder, quantize, applyPalette } = require('gifenc');
      const out = process.env.TONG_PREVIEW, gif = GIFEncoder();
      fs.mkdirSync(out, { recursive: true });
      fs.writeFileSync(join(out, 'tong-bedil.png'), Buffer.from(data.sheet.split(',')[1], 'base64'));
      data.frames.forEach((f, i) => {
        const pixels = new Uint8Array(Buffer.from(f, 'base64'));
        const palette = quantize(pixels, 128), small = applyPalette(pixels, palette);
        const big = new Uint8Array(384 * 384);
        for (let y = 0; y < 384; y++) for (let x = 0; x < 384; x++) big[y * 384 + x] = small[(y >> 2) * 96 + (x >> 2)];
        gif.writeFrame(big, 384, 384, { palette, delay: i < 4 ? 160 : i === 19 ? 350 : i % 2 ? 40 : 50 });
      });
      gif.finish();
      fs.writeFileSync(join(out, 'tong-bedil.gif'), gif.bytes());
    }
    console.log('16 frames, five simultaneous explosions, cleanup and reduced motion passed.');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
