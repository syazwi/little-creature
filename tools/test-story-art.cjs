// Browser integration checks for the shared story cast and honey trees.
// NODE_PATH=<tools>/node_modules node tools/test-story-art.cjs
const { chromium } = require('playwright');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const output = process.env.ART_OUTPUT || path.join(require('node:os').tmpdir(), 'lc-story-art');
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
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('pageerror', error => { errors.push(error.stack); console.error(error.message); });
    await page.goto('http://127.0.0.1:' + server.address().port);
    await page.waitForFunction(() => window.LC && LC.game && LC.game.scene.isActive('Title'), null, { timeout: 120000 });
    const art = await page.evaluate(() => {
      const textures = LC.game.textures, missing = [];
      Object.keys(LC.StoryArt.cast).forEach(prefix => {
        if (!textures.exists(prefix + '_0')) missing.push(prefix);
        ['walk', 'attack', 'cast'].forEach(move => {
          if (!LC.game.anims.exists('story_' + prefix + '_' + move)) missing.push(prefix + move);
        });
      });
      for (const [key, kind] of Object.entries(LC.StoryArt.keys)) {
        if (!textures.exists(key) || textures.get(key).getSourceImage().width !== LC.StoryArt.pack(kind).w) missing.push(key);
      }
      for (const who of ['kudin', 'leman', 'sani']) for (const suffix of ['_0', '_w1', '_w2', '_w3', '_w4']) {
        const key = who + suffix, eyes = textures.get('npc18_' + key).getSourceImage().mirrorEyes;
        const mirror = textures.get('mirror18_' + key).getSourceImage().getContext('2d');
        if (!eyes || eyes.some(([x, y]) => mirror.getImageData(x, y, 1, 1).data[0] !== 255)) missing.push('mirror18_' + key);
      }
      return { missing, tree: [textures.get('tualang').getSourceImage().width, textures.get('tualang').getSourceImage().height], arenaAllocated: textures.exists('moba') };
    });
    assert.deepEqual(art.missing, []); assert.deepEqual(art.tree, [80, 128]); assert.equal(art.arenaAllocated, false);
    console.log('Boot and shared story textures passed.');
    // A contact sheet uses the actual generated story textures, with the farmer for scale.
    const sheet = await page.evaluate(() => {
      const c = document.createElement('canvas'); c.width = 1000; c.height = 440;
      const x = c.getContext('2d'); x.fillStyle = '#192f25'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingEnabled = false;
      x.fillStyle = '#eff0d9'; x.font = 'bold 26px sans-serif'; x.fillText('STORY / SHARED CAST & RAINFOREST', 24, 38);
      ['npc_badangK_0', 'npc_belalang_0', 'npc_lampir_0', 'npc_semaun_0', 'npc_kesuma_0', 'npc_bualang_0', 'kancil20_0'].forEach((key, i) => {
        // a painted picture has more pixels than the size the game gives it, and may stand out of its box
        const f = LC.game.textures.getFrame(key), im = f.source.image, cx = 65 + i * 140;
        x.imageSmoothingEnabled = im.width > f.cutWidth + 1;
        x.drawImage(im, cx - f.realWidth * 1.5 + f.x * 3, 175 - f.realHeight * 3 + f.y * 3, f.cutWidth * 3, f.cutHeight * 3);
        x.imageSmoothingEnabled = false;
        x.font = '15px sans-serif'; x.textAlign = 'center'; x.fillText(key.replace('npc_', '').replace('_0', ''), cx, 200);
      });
      ['jtree', 'jtree2', 'beringin', 'tualang', 'fg_honey', 'fg_honey_e'].forEach((key, i) => {
        const im = LC.game.textures.get(key).getSourceImage(), cx = 80 + i * 160, s = key === 'tualang' ? 1.5 : 2;
        x.drawImage(im, cx - im.width * s / 2, 410 - im.height * s, im.width * s, im.height * s);
        x.fillText(key, cx, 430);
      });
      return c.toDataURL('image/png').split(',')[1];
    });
    fs.writeFileSync(path.join(output, 'story-art-sheet.png'), Buffer.from(sheet, 'base64'));
    await page.evaluate(() => {
      const s = LC.State.newGame(); s.flags.introDone = true; s.minutes = 720;
      LC.game.scene.stop('Title'); LC.game.scene.start('World', { area: 'forest', spawn: { x: 112, y: 345 } });
    });
    await page.waitForFunction(() => LC.game.scene.isActive('World') && LC.game.scene.getScene('World').storyTrees?.length === 4);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(output, 'forest-day.png') });
    const honey = await page.evaluate(() => {
      const w = LC.game.scene.getScene('World'), o = w.objects.find(o => o.id === 'f_honey2');
      return { nest: w.trees[o.id].spr.texture.key, solid: w.solid[o.y][o.x], registered: w.objAt[o.y][o.x]?.id,
        treePosition: [w.objImgs.f_tualang2.x, w.objImgs.f_tualang2.y] };
    });
    assert.equal(honey.nest, 'fg_honey'); assert.equal(honey.registered, 'f_honey2');
    await page.evaluate(() => { const w = LC.game.scene.getScene('World'); w.forage(w.objects.find(o => o.id === 'f_honey2')); });
    await page.waitForFunction(() => LC.State.s.trees.f_honey2 === 3);
    assert.equal(await page.evaluate(() => LC.State.s.inv.filter(o => o && o.id === 'madu_tualang').reduce((n, o) => n + o.n, 0)), 1);
    assert.equal(await page.evaluate(() => LC.game.scene.getScene('World').trees.f_honey2.spr.texture.key), 'fg_honey_e');
    await page.evaluate(() => { const w = LC.game.scene.getScene('World'), t = w.objImgs.f_tualang2; w.player.setPosition(t.x, t.y - 45); });
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => LC.game.scene.getScene('World').objImgs.f_tualang2.alpha), .42);
    await page.screenshot({ path: path.join(output, 'forest-behind-tree.png') });
    await page.evaluate(() => { LC.Display.quality = 'low'; const w = LC.game.scene.getScene('World'); w.player.setPosition(112, 345); });
    await page.waitForTimeout(350);
    assert.equal(await page.evaluate(() => LC.game.scene.getScene('World').objImgs.f_tualang2.frame.name), '__BASE');
    assert.equal(await page.evaluate(() => LC.game.scene.getScene('World').objImgs.f_tualang2.alpha), 1);
    await page.evaluate(() => { LC.Display.quality = 'high'; LC.State.s.minutes = 1300; });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(output, 'forest-night.png') });
    console.log('Honey collection, canopy visibility, low graphics and night passed.');
    for (const area of ['farm', 'kampung', 'barunai', 'bunian', 'island', 'mountain']) {
      if (area === 'barunai') await page.evaluate(() => {
        const s = LC.State.s;
        s.minutes = 720; s.quests.ch2 = 4;
        s.quests.ch2found = Object.fromEntries(LC.BROTHERS.map(id => [id, true]));
      });
      await page.evaluate(area => LC.game.scene.getScene('World').scene.restart({ area }), area);
      await page.waitForFunction(area => LC.game.scene.getScene('World').area === area && LC.game.scene.getScene('World').storyTrees, area);
      await page.waitForTimeout(250);
      if (area === 'barunai') {
        const parade = await page.evaluate(() => new Promise(resolve => {
          const w = LC.game.scene.getScene('World'), people = ['alak', 'semaun', ...LC.BROTHERS];
          const walking = new Set();
          function sample() {
            for (const id of people) if (/(stride|walk)\d$/.test(w.npcs[id]?.spr.texture.key)) walking.add(id);
          }
          w.events.on('postupdate', sample);
          w.foundBarunai();
          w.time.delayedCall(1350, () => {
            w.events.off('postupdate', sample);
            resolve([...walking]);
          });
        }));
        assert.equal(parade.length, 14, JSON.stringify(parade));
        console.log('Barunai villagers walking to the river:', parade.length);
      }
    }
    await page.evaluate(() => { LC.State.s.minutes = 720; LC.State.s.quests.badang = 3; LC.game.scene.getScene('World').scene.restart({ area: 'farm' }); });
    await page.waitForFunction(() => LC.game.scene.getScene('World').area === 'farm');
    const follower = await page.evaluate(() => new Promise(resolve => {
      const w = LC.game.scene.getScene('World'), seen = new Set();
      w.followBelalang10();
      const { spr, sh } = w.c10.fol;
      spr.x -= 75;
      const observe = () => { if (spr.texture.key.startsWith('story_npc_belalang_walk')) seen.add(spr.texture.key); };
      w.events.on('postupdate', observe);
      w.time.delayedCall(2000, () => {
        w.events.off('postupdate', observe);
        resolve({ steps: seen.size, stopped: /^npc_belalang_[01]$/.test(spr.texture.key) });
        spr.destroy(); sh.destroy(); w.c10.fol = null;
      });
    }));
    assert.ok(follower.steps >= 3 && follower.stopped, JSON.stringify(follower));
    const walks = await page.evaluate(() => {
      const w = LC.game.scene.getScene('World'), before = w.storyWalkers.size, failed = [];
      const sleeper = LC.StoryFolk.asleep(w, 'npc14_jusoh_0');
      const cast = ['npc_belalang_0', 'npc_badangK_0', 'npc_lampir_0', 'npc_jack12_0', 'npc_h_masak_0',
        'npc_mat_0', 'npc_nenek_0', 'npc14_jusoh_0', sleeper, 'npc17_alibaba_0', 'npc18_kudin_0',
        'mirror18_kudin_0', 'npc19_maya_0', 'npc20_esah_0'];
      const sheet = document.createElement('canvas'), g = sheet.getContext('2d');
      sheet.width = 5 * 160; sheet.height = cast.length * 110;
      g.imageSmoothingEnabled = false; g.fillStyle = '#557245'; g.fillRect(0, 0, sheet.width, sheet.height);
      for (const [row, key] of cast.entries()) {
        const s = w.add.sprite(100, 100, key).setOrigin(.5, 1), seen = new Set([key]);
        const idle = key.replace(/_0$/, '_idle');
        if (w.anims.exists(idle)) s.play(idle);
        for (let i = 1; i <= 80; i++) {
          s.x -= .5; w.updateStoryWalks(w.time.now + i * 16);
          seen.add(s.texture.key);
        }
        const poses = [...seen].map(k => w.textures.get(k).getSourceImage());
        if (new Set(poses.slice(1).map(c => c.toDataURL())).size < 4 || !s.flipX) failed.push([key, ...seen]);
        poses.forEach((im, col) => g.drawImage(im, 80 + col * 160 - im.width * 1.5, row * 110 + 105 - im.height * 3, im.width * 3, im.height * 3));
        w.updateStoryWalks(w.time.now + 1600);
        if (s.texture.key !== key) failed.push([key, 'rest', s.texture.key]);
        s.y += 90; w.updateStoryWalks(w.time.now + 1616);
        if (s.texture.key !== key) failed.push([key, 'teleport', s.texture.key]);
        s.destroy();
      }
      for (const key of ['npc_tanggang_0', 'npc_bualang_0', 'npc19_maya_sad']) {
        const s = w.add.sprite(100, 100, key);
        s.y += 6; w.updateStoryWalks(w.time.now);
        if (s.texture.key !== key) failed.push([key, 'unexpected step', s.texture.key]);
        s.destroy();
      }
      return { failed, leaked: w.storyWalkers.size - before, sheet: sheet.toDataURL().split(',')[1] };
    });
    fs.writeFileSync(path.join(output, 'story-walks.png'), Buffer.from(walks.sheet, 'base64'));
    assert.deepEqual(walks.failed, []); assert.equal(walks.leaked, 0);
    console.log('Story walking, facing, stopping, floating and sprite cleanup passed.');
    const punch = await page.evaluate(() => {
      const w = LC.game.scene.getScene('World'); w.startBuddy();
      const enemy = { spr: w.add.sprite(w.player.x + 12, w.player.y, 'bayang_0'), hp: 1000, def: { w: 8 }, stoneT: 0 };
      w.badangPunch(enemy);
      const result = { animation: w.buddy.spr.anims.currentAnim.key, damage: 1000 - enemy.hp, expected: LC.BADANG_FIGHT.dmg };
      enemy.spr.destroy(); return result;
    });
    assert.equal(punch.animation, 'story_npc_badangK_attack'); assert.equal(punch.damage, punch.expected);
    await page.waitForTimeout(550);
    const pepper = await page.evaluate(() => {
      const w = LC.game.scene.getScene('World'); w.sendBuddyHome(); LC.State.s.quests.nekLampir = true; w.nekArrive();
      const target = w.add.sprite(w.player.x + 25, w.player.y, 'bayang_0'); w.nekThrow({ spr: target });
      const animation = w.nek.spr.anims.currentAnim.key; target.destroy(); return animation;
    });
    assert.equal(pepper, 'story_npc_lampir_cast');
    await page.waitForTimeout(650);
    console.log('Companion attack poses and original damage passed.');
    // The arena still builds from the same painters after story boot and area changes.
    const atlas = await page.evaluate(() => {
      const scene = LC.game.scene.getScene('World'); LC.MobaArt.atlas(scene);
      return ['badang_stand0', 'belalang_stand0', 'lampai_stand0'].map(key => scene.textures.get('moba').has(key));
    });
    assert.deepEqual(atlas, [true, true, true]);
    // every move of every hero in the 5v5 has a picture
    const bare = await page.evaluate(() => {
      const D = LC.MobaData, M = LC.MobaMoves, tex = LC.game.scene.getScene('World').textures.get('moba'), out = new Set();
      D.order.forEach(kind => {
        LC.MobaArt.wira.ensure(LC.game.scene.getScene('World'), kind);
        const has = id => {
          if (!tex.has(id)) return false;
          const f = tex.get(id);
          return f.cutY + f.cutHeight <= f.source.image.height && f.cutX + f.cutWidth <= f.source.image.width;
        };
        const see = (act, o) => { for (let t = 0; t < 1.2; t += 0.01) { const f = M.frame(kind, act, t, o); if (!has(f)) out.add(f); } };
        ['stand', 'walk', 'hurt', 'ko', 'ult'].forEach(act => see(act, {}));
        for (let turn = 0; turn < M.blows(kind); turn++) see('attack', { turn }); see('attack', { big: 1 });
        D.heroes[kind].skills.forEach((s, slot) => { if (slot < 2) (s.parts || [0]).forEach((q, part) => see('cast', { slot, part })); });
      });
      return [...out];
    });
    assert.deepEqual(bare, [], 'moves without a picture');
    await page.setViewportSize({ width: 844, height: 390 });
    await page.evaluate(() => { LC.State.s.minutes = 720; LC.game.scene.getScene('World').scene.restart({ area: 'forest', spawn: { x: 112, y: 345 } }); });
    await page.waitForTimeout(1100);
    await page.screenshot({ path: path.join(output, 'forest-phone.png') });
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ passed: true, art, honey, screenshots: output, areas: 7, browserErrors: errors.length }));
  } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
