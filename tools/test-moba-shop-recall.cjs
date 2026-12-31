// Kedai and Balik in the real 5v5 scene. Run with Playwright on NODE_PATH.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', args: ['--allow-file-access-from-files', '--disable-webgl'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    const errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
    await page.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
    await page.waitForFunction(() => window.LC?.game?.scene.isActive('Title'), null, { timeout: 120000 });
    await page.evaluate(() => { LC.game.scene.start('Moba'); });
    await page.waitForFunction(() => LC.game.scene.isActive('MobaUI'), null, { timeout: 120000 });
    const checks = await page.evaluate(() => {
      const game = LC.game, w = game.scene.getScene('Moba'), ui = w.ui;
      const kinds = ['badang', 'sejinjang', 'damit', 'tuah', 'belalang', 'semaun', 'kesuma', 'taruna', 'naga', 'tanggang'];
      ui.prepare(); LC.MobaBadges.begin();
      w.startMatch(kinds.map((kind, i) => ({ kind, bot: false, name: kind, job: 'mid', team: i < 5 ? 0 : 1 })), 231, 'normal');
      ui.layout(); w.sync(); w.moveCamera(0.1, 0);
      game.loop.sleep();
      const S = LC.Moba, D = LC.MobaData, m = w.m, h = w.own(), foe = m.heroes[5], v = w.heroViews[0];
      let checks = 0;
      function check(ok, msg) { if (!ok) throw Error(msg); checks++; }
      function key(code) { ui.keyDown({ code, preventDefault() {} }); ui.keyUp({ code }); }
      function click(title, touch = false) {
        const label = ui.shopBox.list.find(q => q.text === title);
        if (!label) throw Error('Missing ' + title);
        const p = { x: label.x + (0.5 - label.originX) * label.displayWidth, y: label.y, button: 0, id: 0, wasTouch: touch };
        ui.press(p); ui.release(p);
      }
      function refresh() { ui.updateChoices(m, ui.time.now); }
      function step(input = ui.takeInput()) { S.step(m, [input], D.step); w.sync(); w.playEvents(); }
      function render() { w.moveCamera(D.step, ui.time.now); w.render(1, D.step, ui.time.now); ui.drawBars(m); ui.drawRush(); }
      function equip(enemy, id) {
        enemy.items = [id]; enemy.tiers = [3]; enemy.gear = S.gear(enemy.items, enemy.tiers);
        refresh();
      }

      const middle = () => Math.abs(ui.box.shop.x + ui.box.shop.w / 2 - ui.W / 2) <= 1 && Math.abs(ui.box.shop.y + ui.box.shop.h / 2 - ui.H / 2) <= 1;
      ui.skipHints(); h.manik = 5000;
      key('KeyP'); refresh();
      check(ui.shopTab === 0 && ui.shownItem() === S.nextItem(h), 'Default matches quick buy');
      check(middle(), 'In the middle of the screen');
      check(ui.box.shop.x >= ui.box.dock.x + ui.box.dock.w - ui.box.dock.shop && ui.box.shop.x + ui.box.shop.w <= ui.box.dock.shop, 'House and stall stay in view');
      check(S.spec(h).build.every(id => ui.shopRows.some(a => a.id === id)), 'Hero build');
      click('Counters'); refresh();
      check(ui.shopTab === 1 && ui.shopRows.every(a => a.target && a.reason), 'Counter matchups');
      equip(foe, 'perisai');
      check(ui.shopRows[0].id === 'lembing' && ui.shopRows[0].target === S.spec(foe).short, 'Pierce armour');
      equip(foe, 'busur');
      check(ui.shopRows.slice(0, 2).some(a => a.id === 'landak' && a.target === S.spec(foe).short), 'Reflect fast attacks');
      key('ArrowDown'); refresh();
      check(ui.shownItem() === ui.shopRows[2].id, 'Two-column arrows');
      click('Baju Landak'); refresh();
      check(ui.shownItem() === 'landak', 'Select a counter');
      ui.boughtT = -1000; click('Buy'); step(); refresh();
      check(S.tier(h, 'landak') === 1 && ui.shopTab === 1, 'Buy in Counters');
      click('All items'); refresh();
      check(ui.shopRows.map(a => a.id).join() === D.itemOrder.join(), 'Complete catalogue');
      ui.boughtT = -1000; key('Digit7'); step(); refresh();
      check(S.tier(h, 'landak') === 2, 'Stable number shortcut upgrades');
      click('Baju Landak'); refresh(); key('Delete'); step(); refresh();
      check(!h.items.length, 'Sell from catalogue');
      key('KeyP'); key('KeyP');
      check(ui.shopTab === 0 && ui.shownItem() === S.nextItem(h), 'Reopen resets tab and selection');
      ui.store.left = true; ui.setDevice('touch'); ui.layout(); click('Counters', true);
      check(ui.shopTab === 1 && middle(), 'Left-handed counter tab, in the middle too');
      ui.drawButtons(m, D.step, ui.time.now);
      const covered = ui.btns.filter(b => b.on && ui.shopOver(b)), attack = ui.btns.find(b => b.id === 'attack');
      check(covered.length > 0 && covered.every(b => !b.showing && !ui.buttonAt(b.x, b.y)) && attack.showing, 'Covered buttons wait, Attack stays');
      ui.closeShop(); ui.openShop();
      check(ui.shopTab === 0, 'Touch also reopens on Recommended');
      ui.closeShop(); ui.setDevice('keys');

      h.x = 720; h.y = 480; w.sync(); ui.resetCameraPC(); w.moveCamera(0.1, 0);
      key('KeyB'); step();
      check(h.recall > 0, 'B starts Balik');
      for (let i = 1; i < 60; i++) step({});
      w.acc = D.step; render();
      check(ui.tBalik.visible && Math.abs(w.balikTime(h) - 0.5) < 0.001, 'Halfway through 4 seconds');
      ui.openShop(); render(); ui.tickShopNote();
      check(!ui.tBalik.visible && ui.shopNote.text === ui.balikText(w.balikTime(h)), 'The open shop shows the way home');
      ui.closeShop();
      step({ x: 1 }); render();
      check(!h.recall && !ui.tBalik.visible && !ui.crossing, 'Walk to cancel');
      step({ recall: true });
      for (let i = 1; i < 118; i++) step({});
      render();
      check(v.spr.alpha < 0.5 && v.spr.y < h.y - 30, 'Rising into the light');
      S.hurt(m, h, 30, foe, 'attack'); w.playEvents(); render();
      check(!h.recall && !v.bridge && !ui.tBalik.visible && !ui.crossing, 'Late hit cancels without landing');
      check(v.spr.alpha >= 0.5 && v.spr.y > h.y - 15, 'Pose restored');
      h.rises = D.rise.most;
      step({ recall: true });
      w.calm = true;
      for (let i = 1; i < 118; i++) step({});
      render();
      check(ui.tBalik.visible && v.spr.y > h.y - 15, 'Reduced motion keeps the bar without lifting');
      w.calm = false;
      for (let i = 0; i < 5 && h.recall; i++) step({});
      render();
      check(h.x < 100 && !ui.tBalik.visible, 'Arrive at the fountain');
      const s = w.scars[w.scars.length - 1], age = (t) => { s.at = m.t - t; render(); return s; };
      check(w.scars.length === 1 && Math.abs(s.x - 720) < 60 && s.hot.tintTopLeft === s.hot.tintBottomRight, 'One mark on the ground, where they stood');
      w.view = Object.assign({}, w.view, { x: s.x - 200, y: s.y - 120, w: 400, h: 240 });
      const young = age(1).im.alpha, glow = s.hot.alpha, old = age(29.9).im.alpha, cold = s.hot.alpha, fading = age(33).im.alpha;
      check(young === old && young > 0.8 && glow > cold && cold > 0.3, 'It stays for 30 seconds and only its light cools');
      age(0.6); check(s.core.alpha > 0.7 && s.core.tintTopLeft !== s.hot.tintTopLeft, 'Hottest at first');
      check(fading > 0.3 && fading < 0.5 && age(35.5).im.alpha < 0.1, 'Then it fades slowly');
      age(36.1); check(!w.scars.length && !s.im.scene && !s.hot.scene && !s.core.scene, 'And is gone');
      check(v.bridge.gift === D.rise.gifts.defence && ui.crossing.gift === v.bridge.gift, 'Single personal colour even at Rainbow rank');
      check(!ui.rushI || !ui.rushI.visible, 'No rainbow glow for Balik');
      for (let i = 0; i < 15; i++) step({});
      render();
      check(!ui.crossing && !v.bridge, 'Arrival clears');
      ui.openShop(); h.hp = 0; h.back = m.t + 7.5; ui.tickShopNote();
      check(ui.shopNote.text === 'Back in 8', 'The open shop shows how long until you are back');
      h.hp = h.max; ui.closeShop();
      ui.crossBridge(m.t - D.command.call.lift); ui.drawRush();
      check(ui.rushI.visible && !ui.crossing.gift, 'Commander still uses rainbow light');
      return checks;
    });
    assert.deepEqual(errors, []);
    console.log(checks + ' shop and recall checks passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
