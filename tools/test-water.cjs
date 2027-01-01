// Browser checks for the living water in story mode: every place with a river or sea, the three graphics levels, weather,
// travelling, and a lost graphics context. WATER_PART=1/3 runs a third of the places (run the parts side by side).
// NODE_PATH=<tools>/node_modules node tools/test-water.cjs
const { chromium } = require('playwright');
const fs = require('node:fs'), http = require('node:http'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const output = process.env.WATER_OUTPUT || path.join(require('node:os').tmpdir(), 'lc-water');
const [part, parts] = (process.env.WATER_PART || '1/1').split('/').map(Number);
fs.mkdirSync(output, { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/\/$/, '/index.html'));
  if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  fs.readFile(file, (error, data) => { if (error) res.writeHead(404).end(); else { res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream'); res.end(data); } });
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.stack));
    // (Phaser asks a freed framebuffer for a depth buffer it never had: getFramebufferAttachmentParameter is harmless)
    page.on('console', m => { if (!/getFramebufferAttachmentParameter/.test(m.text()) && /Living water is off|GL_INVALID|WebGL: INVALID|Shader/.test(m.text())) errors.push(m.text().slice(0, 500)); });
    await page.goto('http://127.0.0.1:' + server.address().port);
    await page.waitForFunction(() => window.LC && LC.game && LC.game.scene.isActive('Title'), null, { timeout: 45000 });
    // Areas are entered directly; the view is centred on a piece of shore near the middle of the map.
    const go = async (area, minutes, quality = 'high', rain = false) => {
      await page.evaluate(({ area, minutes, quality }) => {
        const s = LC.State.newGame(); s.flags.introDone = true; s.minutes = minutes; LC.Display.quality = quality;
        LC.game.scene.stop('Title'); LC.game.scene.stop('World'); window.waterSeen = null;
        const home = LC.AREAS[area].home || { x: 5, y: 5 };
        LC.game.scene.start('World', { area, spawn: { x: home.x * 16, y: home.y * 16 } });
      }, { area, minutes, quality });
      await page.waitForFunction(a => { const w = LC.game.scene.getScene('World'); return w.sys.isActive() && w.area === a && w.ui && w.ui.ready && w.livingWater && (!w.livingWater.on || w.livingWater.last > 0); }, area, { timeout: 15000 });
      return page.evaluate(async ({ rain }) => {
        const w = LC.game.scene.getScene('World'), f = w.livingWater, c = w.cameras.main; w.ui.sys.setVisible(false); if (rain) { w.raining = true; w.refreshRainDrops(); }
        if (f.on) { const mid = e => Math.hypot(e.x - w.W / 2, e.y - w.H / 2), e = f.edges.slice().sort((a, b) => mid(a) - mid(b))[0]; if (e) { c.stopFollow(); c.centerOn(e.x * 16, e.y * 16); } }
        await new Promise(r => setTimeout(r, 450));
        return { on: f.on, cave: !!(w.A.cave || w.A.underwater), water: w.animTiles.filter(a => /river|shore|sea|shallow/.test(a.k)).length, drawn: !!(f.img && f.img.visible), zoom: c.zoom };
      }, { rain });
    };
    const shot = name => page.screenshot({ path: path.join(output, name + '.png') });
    const all = await page.evaluate(() => { LC.State.newGame(); return Object.keys(LC.AREAS).filter(k => { const A = LC.AREAS[k]; return typeof A.build === 'function' && A.build().some(r => [...r].some(c => 'wSoh'.includes(c))); }); });
    const mine = all.filter((_, i) => i % parts === part - 1);
    for (const area of mine) {
      const r = await go(area, 720);
      assert.equal(r.on, !r.cave && r.water > 0, area + ' should ' + (r.cave ? 'not ' : '') + 'have living water ' + JSON.stringify(r));
      if (r.on) { assert.ok(r.drawn, area + ' did not draw its water'); await shot('area-' + area); }
      assert.deepEqual(errors, [], area);
    }
    console.log('Places passed: ' + mine.join(', '));
    if (part === 1) {
      for (const [name, minutes, rain] of [['dawn', 370], ['gold', 1040], ['dusk', 1120], ['night', 1290], ['rain', 720, true]]) { await go('kampung', minutes, 'high', rain); await shot('time-' + name); }
      assert.deepEqual(errors, []);
      console.log('Times of day and rain passed.');
    }
    if (part === Math.min(2, parts)) {
      const state = () => page.evaluate(() => { const w = LC.game.scene.getScene('World'), c = w.cameras.main; return { beams: w.livingWater.beamImg.visible, grade: c.postPipelines.length }; });
      await go('kampung', 1040, 'low'); assert.deepEqual(await state(), { beams: false, grade: 0 }); await shot('level-low');
      await page.evaluate(() => { LC.Display.quality = 'medium'; }); await page.waitForTimeout(300);
      assert.deepEqual(await state(), { beams: true, grade: 1 }); await shot('level-medium');
      await page.evaluate(() => { LC.Display.quality = 'low'; }); await page.waitForTimeout(300);
      assert.deepEqual(await state(), { beams: false, grade: 0 });
      console.log('Graphics levels passed.');
      // a new jetty changes the water at once
      const changed = await page.evaluate(async () => {
        const w = LC.game.scene.getScene('World'), a = w.animTiles.find(t => t.k === 'river'), k = a.x + ',' + a.y, before = !!w.livingWater.kinds[k];
        w.animTiles = w.animTiles.filter(t => t !== a); await new Promise(r => setTimeout(r, 150)); return [before, !!w.livingWater.kinds[k]];
      });
      assert.deepEqual(changed, [true, false]);
      // leaving and coming back must not pile up pictures
      const count = () => page.evaluate(() => Object.keys(LC.game.textures.list).filter(k => /^fx_/.test(k)).sort().join());
      await go('island', 720); const one = await count(); await go('kampung', 720); await go('island', 720); assert.equal(await count(), one);
      await go('forest', 720); assert.equal(await page.evaluate(() => LC.game.scene.getScene('World').cameras.main.postPipelines.length), 0);
      assert.deepEqual(errors, []);
      console.log('Map changes and travelling passed.');
      await go('kampung', 720);
      await page.evaluate(async () => { const x = LC.game.renderer.gl.getExtension('WEBGL_lose_context'); x.loseContext(); await new Promise(r => setTimeout(r, 400)); x.restoreContext(); await new Promise(r => setTimeout(r, 900)); });
      errors.length = 0; await page.waitForTimeout(500); await shot('context-restored');
      assert.deepEqual(errors, []); assert.ok(await page.evaluate(() => LC.game.scene.getScene('World').livingWater.on));
      console.log('Lost graphics context passed.');
    }
  } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
