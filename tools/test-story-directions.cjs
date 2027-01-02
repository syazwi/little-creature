// Browser regression test. Set WALK_PREVIEW to a folder to export the actual walk frames with gifenc.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { resolve, join } = require('node:path');
const assert = require('node:assert/strict');
const fs = require('node:fs');

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', args: ['--allow-file-access-from-files',
    process.env.WEBGL ? '--enable-unsafe-swiftshader' : '--disable-webgl'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 700 } });
    const errors = [];
    page.on('pageerror', e => { if (!errors.length) console.error(e.stack); errors.push(e.message); });
    await page.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
    await page.waitForFunction(() => window.LC?.game?.scene.isActive('Title'), null, { timeout: 90000 });
    await page.evaluate(() => {
      const s = LC.State.newGame();
      s.flags.introDone = true; s.minutes = 720; s.wear.glasses = true;
      s.sel = s.inv.findIndex(item => item?.id === 'hoe');
      LC.game.scene.stop('Title');
      LC.game.scene.start('World', { area: 'farm', spawn: { x: 320, y: 175 } });
      window.world = () => LC.game.scene.getScene('World');
    });
    await page.waitForFunction(() => world().ui?.ready);
    for (const [key, dir] of [['ArrowLeft','left'], ['ArrowUp','up'], ['ArrowDown','down'], ['ArrowRight','right']]) {
      const suffix = ['up','down'].includes(dir) ? '_' + dir : '';
      await page.keyboard.down(key);
      await page.waitForFunction(s => world().player.anims.currentAnim?.key.endsWith('_m_walk' + s), suffix);
      const state = await page.evaluate(() => [world().dir, world().player.flipX, world().specs.visible]);
      await page.keyboard.up(key);
      assert.deepEqual(state, [dir, dir === 'left', dir !== 'up']);
      await page.waitForFunction(s => world().player.anims.currentAnim?.key.endsWith('_m_idle' + s), suffix);
    }
    const preview = await page.evaluate(exportFrames => {
      const w = world(), p = w.player, s = w.S;
      const look = LC.Avatar.encode([1, 2, 2]);
      LC.Art.ensurePlayer(w, look);
      const friend = w.add.sprite(0, 0, p.texture.key), remote = { look };
      s.inv[s.sel] = { id: 'nasi', n: 1 };
      for (const dir of ['up', 'down']) for (const moving of [true, false]) {
        w.dir = dir; w.moving = moving; w.animPlayer(p);
        const name = (moving ? 'carry_' : 'hold_') + dir;
        if (p.anims.currentAnim.key !== w.plKey + '_m_' + name || !w.heldSpr.visible || w.heldSpr.x !== Math.round(p.x)) throw Error(name);
        w.animRemote(friend, { dir, mv: moving }, remote);
        if (friend.flipX || !friend.anims.currentAnim.key.endsWith((moving ? '_walk_' : '_idle_') + dir)) throw Error('guest ' + dir);
      }
      w.moving = true; w.animPlayer(p);
      const positions = new Set();
      for (const frame of p.anims.currentAnim.frames) {
        p.anims.setCurrentFrame(frame);
        w.placeGlasses(p);
        const eye = p.texture.getSourceImage().mirrorEyes[0];
        if (w.specs.y !== Math.round(p.y - p.height + eye[1] + 1)) throw Error('glasses out of step');
        positions.add(w.specs.y);
      }
      if (positions.size < 2) throw Error('missing step motion');
      friend.destroy();
      const frames = [], c = document.createElement('canvas');
      c.width = 112; c.height = 48;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      const keys = [w.plKey, w.plKey, LC.Art.plKey(look), LC.Art.plKey(look)];
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = '#96bb78'; ctx.fillRect(0, 0, 112, 48);
        ctx.fillStyle = '#dcb679'; ctx.fillRect(0, 4, 112, 40);
        ctx.fillStyle = '#bf925e';
        for (let j = 0; j < 36; j++) ctx.fillRect(j * 73 % 112, 5 + (j * 13) % 38, 2, 1);
        keys.forEach((key, j) => {
          const dir = j % 2 ? 'down' : 'up', move = j < 2 ? 'walk' : 'carry';
          const im = w.textures.get(key + '_m_' + move + '_' + dir + '_' + i).getSourceImage();
          if (!!im.mirrorEyes.length !== (dir === 'down')) throw Error('eyes ' + dir);
          const x = j * 28 + 14;
          ctx.fillStyle = '#b28a5d'; ctx.beginPath(); ctx.ellipse(x, 39, 8, 2, 0, 0, Math.PI * 2); ctx.fill();
          ctx.drawImage(im, x - im.width / 2, 40 - im.height);
          if (j >= 2) {
            const icon = w.heldSpr.texture.getSourceImage();
            ctx.drawImage(icon, x - icon.width / 2, 39 + LC.Art.MOVES['carry_' + dir].hold[i][1] - icon.height);
          }
        });
        if (exportFrames) frames.push(btoa(String.fromCharCode(...ctx.getImageData(0, 0, 112, 48).data)));
      }
      return frames;
    }, !!process.env.WALK_PREVIEW);
    assert.deepEqual(errors, []);
    console.log('Four directions, idle, glasses, carrying, custom look and co-op sprites passed.');
    if (preview.length) {
      const { GIFEncoder, quantize, applyPalette } = require('gifenc'), gif = GIFEncoder();
      preview.forEach((data, i) => {
        const pixels = new Uint8Array(Buffer.from(data, 'base64')), palette = quantize(pixels, 128);
        const small = applyPalette(pixels, palette), big = new Uint8Array(672 * 288);
        for (let y = 0; y < 288; y++) for (let x = 0; x < 672; x++) big[y * 672 + x] = small[Math.floor(y / 6) * 112 + Math.floor(x / 6)];
        gif.writeFrame(big, 672, 288, { palette, delay: i % 2 ? 80 : 70 });
      });
      gif.finish();
      fs.mkdirSync(process.env.WALK_PREVIEW, { recursive: true });
      fs.writeFileSync(join(process.env.WALK_PREVIEW, 'story-vertical-walk.gif'), gif.bytes());
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
