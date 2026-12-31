// Desktop 5v5 controls and the handoff to touch. Run with Playwright on NODE_PATH.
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
    const pos = await page.evaluate(() => {
      const game = LC.game, w = game.scene.getScene('Moba'), ui = w.ui;
      const kinds = ['badang', 'sejinjang', 'damit', 'tuah', 'belalang', 'semaun', 'kesuma', 'taruna', 'naga', 'tanggang'];
      ui.prepare(); LC.MobaBadges.begin();
      w.startMatch(kinds.map((kind, i) => ({ kind, bot: false, name: kind, job: 'mid', team: i < 5 ? 0 : 1 })), 231, 'normal');
      ui.layout(); w.sync(); w.moveCamera(0.1, 0);
      if (!ui.clickMode()) throw Error('Missing default PC layout');
      const h = w.own(), p = w.toScreen(h.x + 75, h.y + 14), r = game.canvas.getBoundingClientRect();
      return { x: p.x * r.width / ui.W + r.left, y: p.y * r.height / ui.H + r.top };
    });
    await page.mouse.click(pos.x, pos.y, { button: 'right' });
    await page.waitForFunction(() => LC.game.scene.getScene('Moba').ui.pcOrder, null, { timeout: 5000 });
    await page.keyboard.press('s');
    const checks = await page.evaluate(() => {
      const game = LC.game, w = game.scene.getScene('Moba'), ui = w.ui, h = w.own(), e = w.m.heroes[5];
      game.loop.sleep();
      const S = LC.Moba, M = LC.MobaMap, D = LC.MobaData, Wire = LC.MobaWire;
      let checks = 0;
      function check(ok, msg) { if (!ok) throw Error(msg); checks++; }
      function down(code, shiftKey = false) { ui.keyDown({ code, shiftKey, preventDefault() {} }); }
      function up(code) { ui.keyUp({ code }); }
      function key(code, shift) { down(code, shift); up(code); }
      function click(p, button = 0) { const q = { ...p, button, id: 0 }; ui.press(q); ui.release(q); }
      function advance() { S.step(w.m, [ui.takeInput()], D.step); }
      check(!ui.pcOrder, 'Stop after a real right click');
      ui.letGo(); ui.hideHint();
      h.x = 760; h.y = 480; e.x = 895; e.y = 480; e.seen = true;
      w.look.x = h.x; w.look.y = h.y; w.roam = null; w.sync(); w.moveCamera(0.1, 0);
      const road = w.toScreen(817, 480), foe = w.toScreen(e.x, e.y - 10);
      ui.press({ ...road, button: 2, id: 0 }); ui.pcHold.next = 0;
      ui.drag({ ...w.toScreen(850, 480), id: 0, isDown: true }); ui.takeInput();
      check(ui.pcOrder.x === 850, 'Holding right click follows the pointer');
      ui.release({ id: 0 }); check(!ui.pcHold, 'Release ends mouse tracking');
      const cursors = [ui.pcCursor(road), ui.pcCursor(foe), ui.pcCursor(w.toScreen(h.x, h.y))];
      check(new Set(cursors).size === 3 && cursors.every(x => x.includes('svg')), 'Target cursors');
      click(road, 2); ui.drawPC(ui.time.now);
      for (let i = 0; i < 40; i++) advance();
      check(!ui.pcOrder && Math.abs(h.x - 817) <= 3, 'Walk to destination and stop at ' + h.x);
      click(foe); ui.drawPC(ui.time.now);
      check(ui.pcSelected === e.id && ui.pcReadout.visible && !ui.takeInput().attack, 'Left click selects');
      click(foe, 2);
      check(ui.takeInput().target === e.id && ui.takeInput().x > 0, 'Chase');
      for (let i = 0; i < 60 && !h.wind; i++) advance();
      check(h.wind > 0 && ui.takeInput().attack, 'Auto attack on arrival');
      key('KeyS'); const stop = ui.takeInput();
      S.step(w.m, [stop], D.step);
      check(stop.stop && !stop.attack && !h.wind && !h.tapT && !ui.pcOrder, 'Cancel windup');
      const hand = new Wire.Hand();
      hand.take(Wire.readInput(Wire.packInput({ ...stop, n: 1, watch: 0 })), 1);
      check(hand.input(h, 1).stop && !hand.input(h, 1).stop, 'Network Stop is consumed once');
      key('KeyA'); ui.drawPC(ui.time.now); click(road);
      check(ui.pcOrder.sweep && ui.takeInput().attack, 'Attack move engages');
      e.seen = false;
      check(ui.takeInput().x < 0 && !ui.lock, 'Attack move resumes through fog');
      e.seen = true; click(foe, 2); e.seen = false;
      check(ui.takeInput().stop && !ui.pcOrder && !ui.lock, 'Lose hidden enemy');
      h.level = 5; h.cds.fill(0);
      key('KeyQ'); check(ui.aimKey === 0 && !ui.takeInput().cast, 'Normal cast aims');
      click(road, 2); check(ui.aimKey === -1 && !ui.pcOrder, 'Cancel aim');
      key('KeyQ'); click(road); check(ui.takeInput().cast?.slot === 0, 'Confirm aim');
      key('KeyW'); check(ui.takeInput().cast?.slot === 1, 'Instant self cast');
      key('KeyR', true); check(ui.takeInput().cast?.slot === 2, 'Quick cast ultimate');
      key('KeyD'); check(ui.takeInput().spell, 'Battle spell');
      click(road, 2); key('KeyB'); check(ui.takeInput().recall && !ui.pcOrder, 'Recall replaces move');
      key('KeyP'); check(ui.shopOn, 'Shop'); key('KeyP');
      down('Tab'); check(ui.boardHeld, 'Scoreboard'); up('Tab');
      const map = ui.box.map, pin = { x: map.x + map.w * 0.7, y: map.y + map.h / 2 };
      click(pin, 2); check(Math.abs(ui.pcOrder.x - 1120) < 1, 'Minimap walk'); key('KeyS');
      click(pin); check(w.roam.x > 1000, 'Minimap view'); ui.closePing();
      ui.mouse.x = 1; ui.mouse.y = ui.H / 2;
      let prev = w.roam.x; ui.cameraPC(0.05); check(w.roam.x < prev, 'Edge pan');
      ui.mouse.seen = false; prev = w.roam.x; down('ArrowRight'); ui.cameraPC(0.05); up('ArrowRight');
      check(w.roam.x > prev && !ui.takeInput().x, 'Arrow pan');
      down('Space'); ui.cameraPC(0.05); check(!w.roam && !ui.takeInput().attack, 'Center'); up('Space');
      key('KeyY'); ui.cameraPC(0.05); check(!w.roam && LC.MobaStore.load().cameraLock, 'Camera lock'); key('KeyY');
      const tree = M.destination(650, 390);
      check(!M.blocked(tree.x, tree.y, 8), 'Walkable goal');
      const walker = { x: 616, y: 380 };
      for (let i = 0; i < 150; i++) {
        const way = M.steer(walker.x, walker.y, 700, 380, true);
        M.move(walker, way.x * 3, way.y * 3, 8);
      }
      check(Math.hypot(walker.x - 700, walker.y - 380) <= 3, 'Path around wall');
      const corner = { x: 929, y: 349 };
      for (let i = 0; i < 35; i++) {
        const way = M.steer(corner.x, corner.y, 916, 357, true);
        M.move(corner, way.x * 2.6, way.y * 2.6, 8);
      }
      check(Math.hypot(corner.x - 916, corner.y - 357) <= 3, 'No oscillation near a wall corner');
      const button = ui.button; let swap;
      ui.button = function (...args) { if (/^Movement/.test(args[5])) swap = args[6]; return button.apply(this, args); };
      ui.openMenu(); swap(); ui.resume(); ui.button = button;
      down('KeyW'); check(ui.takeInput().y === -1 && ui.keys.attack === 'Space' && LC.MobaStore.load().wasd, 'Legacy WASD'); up('KeyW');
      ui.store.wasd = false; ui.layout(); ui.setDevice('touch'); ui.cameraPC(0.05);
      const finger = { x: 140, y: ui.H - 150, id: 1, wasTouch: true };
      ui.press(finger); ui.drag({ ...finger, x: 195 });
      check(!ui.clickMode() && !w.roam && ui.takeInput().x === 1, 'Touch stick'); ui.release(finger);
      ui.setDevice('keys'); LC.MOBILE = true; ui.setKeys();
      check(!ui.clickMode() && ui.keys.spell === 'KeyC', 'Mobile browser with keyboard');
      LC.MOBILE = false; w.chief = true; ui.setKeys();
      check(!ui.clickMode() && ui.keys.up === 'KeyW' && ui.keys.attack === 'Space', 'Commander bindings');
      return checks;
    });
    assert.deepEqual(errors, []);
    console.log(checks + ' PC control checks passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
