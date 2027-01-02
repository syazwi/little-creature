// Run with Playwright on NODE_PATH. BALAI_PREVIEW exports the actual game textures.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { resolve, join } = require('node:path');
const { tmpdir } = require('node:os');
const fs = require('node:fs');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', args: ['--allow-file-access-from-files',
    process.env.WEBGL ? '--enable-unsafe-swiftshader' : '--disable-webgl'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1060, height: 700 } });
    const errors = [];
    page.on('pageerror', e => { if (!errors.length) console.error(e.stack); errors.push(e.message); });
    await page.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
    await page.waitForFunction(() => window.LC?.game?.scene.isActive('Title'), null, { timeout: 90000 });
    await page.evaluate(() => {
      localStorage.setItem('littleCreature.newsSeen', LC.NEWS.id);
      const s = LC.State.newGame();
      s.flags.introDone = true; s.ghost.level = 20; s.minutes = 720; s.day = 3 * LC.SEASON_DAYS + 1;
      s.quests.ch2 = 4;
      LC.game.scene.stop('Title');
      LC.game.scene.start('World', { area: 'barunai', spawn: { x: 360, y: 109 }, dir: 'up' });
      window.world = () => LC.game.scene.getScene('World');
      window.stand = (x, y, dir) => {
        const w = world(), p = w.tilePx({ x, y });
        if (w.solid[y][x]) throw Error('Blocked ' + x + ',' + y);
        w.player.setPosition(p.x, p.y); w.dir = dir;
      };
    });
    async function ready(area) {
      await page.waitForFunction(a => world().area === a && world().ui?.ready && !world().leaving, area);
      await page.waitForTimeout(650);
    }
    await ready('barunai');
    await page.evaluate(() => {
      const w = world();
      if (w.objImgs.b_balai || w.objImgs.b_weapon_shop) throw Error('Premature building');
      w.S.quests.ch2 = 5; w.refreshWhen();
      if (!w.objImgs.b_balai || w.objImgs.b_weapon_shop) throw Error('Founding');
      w.S.quests.kaStage = 1; LC.syncBarunai();
      w.scene.restart({ area: 'barunai', spawn: { x: 360, y: 109 }, dir: 'up' });
    });
    await page.waitForFunction(() => world().objImgs.b_weapon_shop);
    await ready('barunai');
    const preview = process.env.BALAI_PREVIEW;
    async function capture(id) {
      if (preview) await page.screenshot({ path: join(tmpdir(), 'balai-' + id + '.png') });
    }
    await page.waitForFunction(() => world().raining && world().rainFx?.roofs.some(r => r.left === world().objImgs.b_balai.getBounds().x));
    await capture('outside');
    await page.evaluate(() => {
      const w = world(), action = w.getAction();
      if (action?.label !== 'Enter Balai Barunai') throw Error(action?.label || 'Entrance');
      action.fn();
    });
    await ready('balai');
    await capture('room');
    if (preview) {
      const picture = await page.evaluate(() => {
        const w = world(), c = document.createElement('canvas'), g = c.getContext('2d');
        c.width = 1008; c.height = 936; g.scale(3, 3); g.imageSmoothingEnabled = false;
        g.fillStyle = '#211729'; g.fillRect(0, 0, 336, 312);
        function draw(key, x, y) {
          if (!w.textures.exists(key)) throw Error(key);
          const im = w.textures.get(key).getSourceImage();
          g.drawImage(im, Math.round(x - im.width / 2), y - im.height);
        }
        draw('balai_barunai', 64, 72); draw('ayer_weapon_shop', 173, 68); draw('kedai_emas', 264, 68);
        draw('hall_room', 168, 312);
        for (const o of w.objects) draw(o.tex, (o.x + (o.w || 1) / 2) * 16, 72 + (o.y + 1) * 16);
        draw('npc_tokjali_0', 168, 168);
        return c.toDataURL().split(',')[1];
      });
      fs.writeFileSync(preview, Buffer.from(picture, 'base64'));
    }
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction(() => world().facing().ty === 5);
    await page.keyboard.up('ArrowUp');
    await page.evaluate(() => { world().S.minutes = 1320; });
    await page.waitForTimeout(200);
    await page.evaluate(() => {
      const w = world();
      if (!w.A.indoors || w.raining || w.drops.length || !w.npcs.tokjali.here) throw Error('Hall at night');
      if (!LC.State.folk('tokjali').task || LC.chestSpotOk('balai', 10, 11)) throw Error('Villager or door');
      for (let k = 0; k < 4; k++) {
        const act = w.getAction();
        if (act?.label !== 'Talk to Tok Jali') throw Error('Missing storyteller');
        act.fn();
        const ui = w.ui;
        ui.modal.key('Enter'); ui.modal.key('Digit' + (k + 1));
        if (k < 3) for (const line of LC.VILLAGERS.tokjali.tales[k].lines) {
          ui.modal.key('Enter');
          if (!ui.modal.c.list.some(o => o.text === line)) throw Error('Story ' + k);
          ui.modal.key('Enter');
        }
        if (ui.modal) throw Error('Stuck in dialogue');
      }
    });
    await page.keyboard.down('ArrowDown');
    await page.waitForFunction(() => world().facing().ty === 12);
    await page.keyboard.up('ArrowDown');
    await page.evaluate(() => {
      const w = world();
      if (w.getAction()?.label !== 'Return to Barunai') throw Error('Exit');
      w.getAction().fn();
    });
    await ready('barunai');
    await page.evaluate(() => {
      const w = world();
      if (w.S.quests.ch2 !== 5 || !w.raining || w.dir !== 'down' || w.player.x !== 360 || w.solid[6][22]) throw Error('Return');
      w.S.minutes = 720;
      stand(24, 27, 'up'); w.cameras.main.centerOn(392, 430);
    });
    await page.waitForTimeout(500);
    await capture('shop');
    assert.equal(await page.evaluate(() => {
      const w = world(), a = w.getAction();
      if (a?.label !== 'Kedai Senjata') throw Error('Shop');
      a.fn(); return w.ui.modal?.type;
    }), 'menu');
    assert.deepEqual(errors, []);
    console.log('Founding, shop unlock, entry, night visit, all tales, goodbye, return and weapons menu passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
