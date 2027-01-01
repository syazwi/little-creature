// Run with Playwright on NODE_PATH. Pass a standalone HTML download to test the release.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', args: ['--allow-file-access-from-files',
    process.env.RAIN_WEBGL ? '--enable-unsafe-swiftshader' : '--disable-webgl'] });
  try {
    const p = await browser.newPage({ viewport: { width: 1100, height: 700 } });
    const errors = [];
    p.on('pageerror', e => { if (!errors.length) console.error(e.stack); errors.push(e.message); });
    await p.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
    await p.waitForFunction(() => window.LC?.game?.scene.isActive('Title'), null, { timeout: 90000 });
    await p.evaluate(() => {
      LC.Audio.init();
      const s = LC.State.newGame();
      s.flags.introDone = true;
      s.minutes = 720;
      s.day = 3 * LC.SEASON_DAYS + 1;
      window.world = () => LC.game.scene.getScene('World');
      LC.game.scene.stop('Title');
      LC.game.scene.start('World', { area: 'farm', spawn: { x: 325, y: 172 } });
    });
    const area = place => p.waitForFunction(a => world().area === a && world().ui?.ready && !world().leaving, place);
    await area('farm');
    await p.waitForFunction(() => LC.Audio.rain && world().puddles.length === 5 && world().drops.length);
    await p.evaluate(() => {
      window.stopped = 0;
      LC.Audio.rain.source.addEventListener('ended', () => stopped++);
    });
    await p.keyboard.down('ArrowRight');
    await p.waitForFunction(() => world().wetRings.some(r => r.water === world().puddles[2].img));
    await p.keyboard.up('ArrowRight');
    await p.waitForTimeout(650);
    assert.ok(await p.evaluate(() => !world().wetRings.some(r => r.water === world().puddles[2].img)));
    const contacts = await p.evaluate(() => {
      const w = world(), pool = w.puddles[2].img;
      const actor = w.add.sprite(pool.x - 20, pool.y + 2, 'npc_ani_0').setOrigin(0.5, 1);
      w.updateWetFeet();
      actor.x += 40;
      w.updateWetFeet();
      actor.destroy();
      const steps = w.wetRings.filter(r => r.water === pool).length;
      w.player.setPosition(pool.x - 18, pool.y + 2);
      w.dir = 'right';
      w.S.sel = w.S.inv.findIndex(item => item?.id === 'hoe');
      if (w.getAction()?.label !== 'Splash water') throw new Error('No water action with the hoe');
      w.doAction();
      const hit = w.wetRings.some(r => r.water === pool && r.size === 11);
      const guest = w.add.sprite(pool.x, pool.y - 10, w.player.texture.key);
      w.remote.test = { spr: guest };
      w.updateWetFeet();
      const before = w.wetRings.length;
      guest.y += 12;
      w.updateWetFeet();
      delete w.remote.test;
      guest.destroy();
      return { steps, hit, guest: w.wetRings.length > before, spray: w.fx.spray.getAliveParticleCount() };
    });
    assert.ok(contacts.steps && contacts.hit && contacts.guest && contacts.spray, JSON.stringify(contacts));
    console.log('Walking, stopping, a quick NPC crossing, a guest sprite, spray and a melee strike passed.');
    await p.evaluate(() => world().enterFarmhouse());
    await area('farmhouse');
    await p.waitForFunction(() => stopped === 1);
    assert.ok(await p.evaluate(() => {
      const w = world();
      w.refreshSeason();
      return !w.raining && !w.drops.length && !w.puddles.length && !LC.Audio.rainOn &&
        !LC.Audio.rain && !LC.Audio.areaSound.g && !w.children.list.some(o => o.texture?.key === 'rain');
    }));
    await p.evaluate(() => world().objectAction({ type: 'farmhouse_exit' }).fn());
    await area('farm');
    await p.waitForFunction(() => LC.Audio.rain && world().raining && world().drops.length);
    console.log('Farmhouse stays dry and quiet. Rain resumes outside.');
    await p.evaluate(() => {
      const w = world();
      w.S.day = 1;
      w.refreshSeason();
      w.player.setPosition(377, 250);
    });
    await p.waitForFunction(() => !world().puddles.length && world().cameras.main.worldView.contains(410, 250));
    await p.keyboard.down('ArrowRight');
    await p.waitForFunction(() => world().wetRings.some(r => r.water === 'padi'));
    await p.keyboard.up('ArrowRight');
    assert.ok(await p.evaluate(() => {
      const w = world();
      w.remoteFx('plant', { x: 25, y: 15 });
      const n = w.wetRings.length;
      w.hitShallowWater(408, 280); // dry bund through the middle of the field
      return w.wetRings.length === n && w.wetRings.some(r => r.x === 408 && r.y === 248);
    }));
    console.log('Dry-season padi, planting and the dry bund passed.');
    await p.evaluate(() => {
      const w = world();
      w.S.day = 3 * LC.SEASON_DAYS + 1;
      w.refreshSeason();
      LC.Audio.rain.source.addEventListener('ended', () => stopped++);
      w.ui.quitToTitle();
    });
    await p.waitForFunction(() => LC.game.scene.isActive('Title') && stopped === 2);
    assert.ok(await p.evaluate(() => !LC.Audio.rainOn && !LC.Audio.rain));
    assert.deepEqual(errors, []);
    console.log('Rain source stopped on Home. No browser errors.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
