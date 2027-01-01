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
        return { on: f.on, cave: !!(w.A.cave || w.A.underwater), water: w.animTiles.filter(a => /river|shore|sea|shallow|paddy/.test(a.k)).length, drawn: !!(f.img && f.img.visible), zoom: c.zoom };
      }, { rain });
    };
    const homeState = () => page.evaluate(() => { const h = LC.game.scene.getScene('HomeSky'), f = h.river; return { on: !!f && !f.off, drawn: !!f && f.img.visible, last: f && f.last, open: LC.game.textures.exists('sky_floor_story_open') }; });
    const shot = name => page.screenshot({ path: path.join(output, name + '.png') });
    if (part === parts) {   // the river of the home screen, in all three places and after a resize
      for (const mode of ['story', 'moba', 'duel']) {
        await page.evaluate(m => LC.game.scene.getScene('HomeSky').show(m), mode); await page.waitForTimeout(400); await shot('home-' + mode);
        const a = await homeState(); assert.ok(a.on && a.drawn && a.open, 'home ' + mode + ' ' + JSON.stringify(a));
        await page.waitForTimeout(200); assert.ok((await homeState()).last > a.last, 'the home river stands still');
      }
      await page.setViewportSize({ width: 1280, height: 600 }); await page.waitForTimeout(600); await page.evaluate(() => LC.game.scene.getScene('HomeSky').flyTo('story')); await page.waitForTimeout(1300);
      assert.ok((await homeState()).drawn); await shot('home-wide'); await page.setViewportSize({ width: 960, height: 640 }); await page.waitForTimeout(400);
      assert.deepEqual(errors, []);
      console.log('Home river passed.');
    }
    if (part === Math.min(2, parts)) {   // 5v5: the left of the arena, graphics levels, and nothing left behind
      const arrive = () => page.evaluate(() => { LC.game.scene.pause('Title'); LC.game.scene.start('Moba', { returnTo: ['Title'] }); });
      const leave = async () => { await page.evaluate(() => arena.leave()); await page.waitForFunction(() => !LC.game.scene.isActive('Moba') && LC.game.scene.isActive('HomeSky'), null, { timeout: 8000 }); await page.waitForTimeout(300); };
      await arrive(); await page.waitForFunction(() => LC.game.scene.isActive('MobaUI'), null, { timeout: 45000 });
      await page.evaluate(() => {
        const w = window.arena = LC.game.scene.getScene('Moba'); w.ui.prepare();
        w.startMatch(['badang', 'tuah', 'damit', 'sejinjang', 'belalang', 'semaun', 'kesuma', 'taruna', 'naga', 'tanggang'].map((kind, i) => ({ kind, bot: false, name: kind, job: 'mid', team: i < 5 ? 0 : 1 })), 231, 'normal', null, [{ bot: false }, { bot: false }], -1);
        w.ui.layout();
      });
      const look = async (x, y, q) => { await page.evaluate(([x, y, q]) => { LC.Display.quality = q; arena.roam = { x, y }; }, [x, y, q]); await page.waitForTimeout(500); return page.evaluate(() => ({ seen: arena.water.img.visible, off: !!arena.water.off, last: arena.water.last })); };
      const a = await look(240, 100, 'high'); await shot('arena-river'); assert.ok(a.seen && !a.off, 'the arena river');
      assert.ok((await look(240, 100, 'medium')).last > a.last, 'the arena river stands still');
      await look(300, 480, 'high'); await shot('arena-pools');
      // everybody in sight is mirrored, and an enemy in a bush is not
      const mirror = await page.evaluate(async () => {
        const q = LC.MobaLand.pools.slice().sort((a, b) => b[2] - a[2])[0], own = arena.own(), foe = arena.m.heroes.find(h => h.team !== arena.side), wait = ms => new Promise(r => setTimeout(r, ms));
        const red = () => { const P = [], real = arena.water.pen.setTexture; arena.water.pen.setTexture = function (k, f) { P.push(f); return real.call(this, k, f); }; return [P, () => { delete arena.water.pen.setTexture; }]; };
        arena.roam = { x: q[0], y: q[1] }; own.x = q[0] - 12; own.y = q[1] - 4;
        const b = LC.MobaMap.bushes.filter(b => b[0] < 740).sort((m, n) => Math.hypot(n[0] - q[0], n[1] - q[1]) - Math.hypot(m[0] - q[0], m[1] - q[1]))[0], out = {};
        foe.x = q[0] + 14; foe.y = q[1] - 4; await wait(350); let r = red(); await wait(250); r[1](); out.near = r[0].filter(f => String(f).includes(foe.kind)).length; out.own = r[0].filter(f => String(f).includes(own.kind)).length; out.tower = r[0].some(f => /^tower/.test(f));
        arena.roam = { x: b[0], y: b[1] }; foe.x = b[0] + b[2] / 2; foe.y = b[1] + b[3] / 2; await wait(600); r = red(); await wait(250); r[1](); out.seen = foe.seen; out.hidden = r[0].filter(f => String(f).includes(foe.kind)).length; out.drawn = r[0].length;
        return out;
      });
      assert.ok(mirror.near && mirror.own, 'heroes are mirrored ' + JSON.stringify(mirror)); assert.ok(!mirror.seen && !mirror.hidden && mirror.drawn, 'who hides has no reflection ' + JSON.stringify(mirror));
      assert.ok(!(await look(240, 100, 'low')).seen, 'Low keeps the painted water'); assert.ok(!(await look(1400, 480, 'high')).seen, 'no river in the forest');
      await page.evaluate(() => { arena.roam = { x: 240, y: 860 }; arena.zoom = 1.6; }); await page.waitForTimeout(400); assert.ok(await page.evaluate(() => arena.water.img.visible && !arena.water.off), 'further back');
      const open = await page.evaluate(() => { const c = LC.game.textures.get('fx_moba_kind').getSourceImage(), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i]) n++; return n; });
      assert.ok(open > 80000 && open < 130000, 'open water in the arena: ' + open);
      await leave(); assert.ok((await homeState()).drawn, 'home again after a match');
      await page.evaluate(() => { LC.Display.quality = 'high'; LC.MobaArt.release(LC.game.scene.getScene('Title')); }); await page.waitForTimeout(200);
      assert.ok(await page.evaluate(() => !LC.game.textures.getTextureKeys().some(k => /^fx_moba/.test(k))), 'the arena water is let go');
      await arrive(); await page.waitForFunction(() => LC.game.scene.isActive('MobaUI') && arena.water, null, { timeout: 45000 }); await page.waitForTimeout(300);
      assert.ok(await page.evaluate(() => !arena.water.off), 'a second visit');
      await leave();
      assert.deepEqual(errors, []);
      console.log('5v5 water passed.');
    }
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
      await go('farm', 720);
      assert.ok(await page.evaluate(() => { const w = LC.game.scene.getScene('World'), f = w.livingWater, p = w.animTiles.filter(a => a.k === 'paddy'); return p.length === 70 && p.every(a => f.kinds[a.x + ',' + a.y] === 'paddy') && !f.edges.some(e => f.kinds[e.x + ',' + e.y] === 'paddy'); }), 'the padi field');
      await page.evaluate(() => LC.game.scene.getScene('World').cameras.main.centerOn(30 * 16, 18 * 16)); await page.waitForTimeout(300); await shot('padi');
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
