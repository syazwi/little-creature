// Pelita's house, offering and the Bunian trial boss. Run with Playwright on NODE_PATH.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { resolve, join } = require('node:path');
const { pathToFileURL } = require('node:url');
(async () => {
  const b = await chromium.launch({ channel: 'msedge', args: ['--allow-file-access-from-files', '--disable-webgl'] });
  try {
    const p = await b.newPage({ viewport: { width: 1136, height: 640 } }), errors = [];
    p.on('pageerror', e => { errors.push(e.message); console.error(e.stack); });
    p.setDefaultTimeout(90000);
    await p.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
    await p.waitForFunction(() => window.LC?.game?.scene.isActive('Title'));
    await p.evaluate(() => {
      localStorage.setItem('littleCreature.newsSeen', LC.NEWS.id);
      const s = LC.State.newGame();
      s.flags.introDone = true; s.minutes = 1090; s.ghost.glow = 10;
      LC.game.scene.stop('Title'); LC.game.scene.start('World', { area: 'farm', spawn: { x: 168, y: 128 } });
    });
    await p.waitForFunction(() => LC.game.scene.getScene('World').ui?.ready);
    await p.evaluate(() => {
      window.w = LC.game.scene.getScene('World');
      window.flies = () => w.children.list.filter(im => im.texture?.key === 'pet_firefly' && im.visible)
        .map(im => [im.x, im.y, im.alpha]);
    });
    await p.waitForFunction(() => flies().length >= 2);
    const before = await p.evaluate(() => flies());
    for (const name of ['open', 'fold']) {
      await p.waitForFunction(key => w.children.list.some(im => im.texture?.key === 'pet_firefly' && im.visible && im.frame.name === key), name);
    }
    await p.waitForTimeout(850);
    const after = await p.evaluate(() => flies());
    assert.ok(after.some(([x,y,a], i) => (x !== before[i][0] || y !== before[i][1]) && a !== before[i][2]));
    const state = await p.evaluate(() => {
      const count = LC.State.count('colok'), glow = w.S.ghost.glow;
      w.offer('colok');
      return [LC.ITEMS.colok.name, count - LC.State.count('colok'), w.S.ghost.glow - glow, w.S.flags.incense];
    });
    assert.deepEqual(state, ['Firefly', 1, 20, true]);
    await p.waitForFunction(n => flies().length === n + 1, before.length);
    await p.evaluate(() => { w.refreshOfferings(); w.refreshOfferings(); });
    await p.waitForTimeout(1500);
    assert.equal(await p.evaluate(() => flies().length), before.length + 1);
    if (process.env.LC_SHOTS) await p.screenshot({ path: join(process.env.LC_SHOTS, 'lc118-den.png') });
    await p.evaluate(() => { w.S.ghost.stage = 1; w.S.ghost.joy = 0; w.setEmote('happy', 4000); });
    await p.waitForTimeout(400);
    if (process.env.LC_SHOTS) await p.screenshot({ path: join(process.env.LC_SHOTS, 'lc118-rest.png') });
    const boss = await p.evaluate(() => {
      w.S.offerings.length = 0; w.refreshOfferings();
      const B = LC.BunianTrials, d = B.doors.find(d => d.id === 'warrior');
      const e = w.spawnBunianTrialFoe(d.bossKind, { x: 13, y: 10 }, d, { hp: 48 });
      return [w.releasedFlies, e.spr.texture.key, e.spr.anims.currentAnim?.key, LC.game.textures.exists('kapten11_0')];
    });
    assert.deepEqual(boss, [0, 'iron_panglima_0', 'iron_panglima_walk', true]);
    assert.deepEqual(errors, []);
    console.log('Firefly movement, release, refresh, saved item key and Iron Panglima passed.');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
