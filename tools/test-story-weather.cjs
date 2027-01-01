// Run with Playwright on NODE_PATH. WEATHER_CANVAS=1 checks the fallback renderer.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { resolve, join } = require('node:path');
const { tmpdir } = require('node:os');
const { writeFileSync } = require('node:fs');

(async () => {
  const canvas = !!process.env.WEATHER_CANVAS;
  const browser = await chromium.launch({ channel: 'msedge', args: ['--allow-file-access-from-files',
    canvas ? '--disable-webgl' : '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1000, height: 650 } });
    const errors = [];
    page.on('pageerror', e => { if (!errors.length) console.error(e.stack); errors.push(e.message); });
    await page.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
    await page.waitForFunction(() => window.LC?.game?.scene.isActive('Title'), null, { timeout: 90000 });
    await page.evaluate(() => {
      const s = LC.State.newGame();
      s.flags.introDone = true; s.minutes = 720; s.day = 3 * LC.SEASON_DAYS + 1;
      s.house = 2; s.helpers = { ladang: true };
      window.world = () => LC.game.scene.getScene('World');
      LC.game.scene.stop('Title');
      LC.game.scene.start('World', { area: 'farm', spawn: { x: 80, y: 144 } });
    });
    await page.waitForFunction(() => world().helperSpr?.ladang && world().rainFx?.roofs.length);
    await page.waitForFunction(() => world().rainFx.hits.some(h => h.roof));
    const sheet = await page.evaluate(() => {
      const w = world(), h = w.helperSpr.ladang, c = document.createElement('canvas');
      c.width = 1080; c.height = 480;
      const ctx = c.getContext('2d'); ctx.fillStyle = '#aac58c'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.scale(6, 6); ctx.imageSmoothingEnabled = false;
      const draw = (s, x, y) => {
        ctx.save(); ctx.translate(x, y); ctx.scale(s.flipX ? -1 : 1, 1);
        ctx.drawImage(s.texture.getSourceImage(), -s.width / 2, -Math.round(s.originY * s.height)); ctx.restore();
      };
      ['left','up','down','right'].forEach((dir, i) => {
        w.dir = dir; w.player.setFlipX(w.faceDir() === 'left');
        w.drawRider(w.player, 'bike', dir, false, w.veh, w.pc);
        if (dir === 'up' || dir === 'down') {
          if (!w.player.texture.key.endsWith('_bike_' + dir + '_0')) throw Error(w.player.texture.key);
          if (w.player.flipX) throw Error('vertical flip');
        } else if (!w.player.texture.key.endsWith('_m_ride_0')) throw Error(w.player.texture.key);
        const x = 24 + 44 * i;
        if (dir === 'up') draw(w.veh, x, 36);
        draw(w.player, x, 34);
        if (dir !== 'up') draw(w.veh, x, 36);
      });
      w.drawRider(w.player, null, 'down', false, w.veh, w.pc);
      for (let i = 0; i < 5; i++) {
        const frame = w.textures.get('npc_h_ladang_dig_' + i).getSourceImage();
        ctx.drawImage(frame, 16 + 36 * i - frame.width / 2, 77 - frame.height);
      }
      h.wait = 0;
      for (let n = 0; n < 1000 && !h.spr.anims.currentAnim?.key.endsWith('_dig'); n++) w.moveHelper(h, w.time.now, 0.05);
      if (h.prop.visible || h.spr.anims.currentAnim?.key !== 'npc_h_ladang_dig') throw Error('No hoe swing at field stop');
      return c.toDataURL().split(',')[1];
    });
    writeFileSync(join(tmpdir(), 'story-weather.png'), Buffer.from(sheet, 'base64'));
    await page.waitForFunction(() => world().helperSpr.ladang.spr.texture.key.endsWith('_dig_3'));
    console.log('Roof impacts, both bike axes and Pak Hamid at work passed.');
    for (const area of ['farm','forest','mountain','bunian','desert','island','lombong']) {
      if (area !== 'farm') await page.evaluate(area => world().scene.restart({ area }), area);
      await page.waitForFunction(a => world().area === a && world().livingWater, area);
      const info = await page.evaluate(area => {
        const w = world(), fx = w.livingWater;
        const tiles = w.animTiles.filter(a => area === 'farm' ? a.k === 'paddy' : area === 'island' ? a.k === 'sea' : a.k === 'pond');
        const target = tiles[Math.floor(tiles.length / 2)];
        if (target) {
          w.cameras.main.stopFollow().centerOn(target.x * 16 + 8, target.y * 16 + 8);
          if (w.raining) {
            const drop = { img: { x: target.x * 16 + 8, y: target.y * 16 + 8 }, land: 0 };
            if (!w.rainContact(drop, drop.img.y - 2, w.time.now)) throw Error('No rain contact');
          }
        }
        return { renderer: w.game.renderer.type, on: fx.on, count: tiles.length,
          mapped: tiles.every(a => !!fx.kinds?.[a.x + ',' + a.y]), raining: w.raining };
      }, area);
      console.log(area, info);
      assert.ok(info.count, area);
      if (!canvas) assert.ok(info.on && info.mapped, area);
      if (info.raining) await page.waitForFunction(() => world().rainFx.hits.some(h => !h.roof));
      await page.waitForTimeout(450);
      if (area === 'island') {
        await page.evaluate(() => {
          const w = world();
          w.S.day = 1; w.refreshSeason(); w.stormFx(true);
        });
        await page.waitForFunction(() => !world().raining && world().rainFx?.hits.some(h => h.tile === 'o' || h.tile === 'h'));
        await page.evaluate(() => world().stormFx(false));
        console.log('Storm impacts outside monsoon season passed.');
      }
      if (area === 'desert') {
        const marks = await page.evaluate(() => {
          const w = world(), y = w.grid.findIndex(row => row.join('').includes('dddd'));
          const x = w.grid[y].join('').indexOf('dddd') * 16 + 6;
          w.cameras.main.centerOn(x, y * 16 + 8).preRender();
          w.player.setPosition(x, y * 16 + 10);
          w.wetFeet.delete(w.player); w.updateWetFeet();
          w.player.x += 24; w.updateWetFeet();
          w.S.riding = 'bike'; w.player.x += 24; w.updateWetFeet(); w.S.riding = null;
          return [w.tracks.some(p => p.bike), w.tracks.some(p => !p.bike), w.time.now];
        });
        assert.ok(marks[0] && marks[1], 'footprints and bicycle tracks');
        await page.waitForFunction(at => world().time.now > at + 3300 && world().tracks.every(p => p.start > at), marks[2]);
      }
    }
    assert.deepEqual(errors, []);
    console.log('Water, rain, sand prints and fading passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
