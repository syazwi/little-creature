// Browser smoke test for the 5v5 impact cues. Run with Playwright on NODE_PATH.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', args: ['--allow-file-access-from-files', '--disable-webgl'] });
  try {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
    await page.waitForFunction(() => window.LC?.game?.scene.isActive('Title'), null, { timeout: 120000 });
    await page.evaluate(() => { LC.game.scene.start('Moba'); });
    await page.waitForFunction(() => LC.game.scene.isActive('MobaUI'), null, { timeout: 120000 });
    const result = await page.evaluate(() => {
      const game = LC.game, w = game.scene.getScene('Moba'), ui = w.ui;
      game.loop.sleep();
      const kinds = ['badang', 'sejinjang', 'damit', 'tuah', 'belalang', 'semaun', 'kesuma', 'taruna', 'naga', 'tanggang'];
      ui.prepare(); LC.MobaBadges.begin();
      w.startMatch(kinds.map((kind, i) => ({ kind, bot: false, name: kind, job: 'mid', team: i < 5 ? 0 : 1 })), 231, 'normal');
      ui.layout(); w.sync();
      const me = w.own(), pulses = [], shakes = [], native = [], settings = {};
      Object.defineProperty(navigator, 'vibrate', { value: ms => pulses.push(ms), configurable: true });
      LC.HitFeel.shake = (_, px) => shakes.push(px);
      w.calm = false; w.paused = false;
      w.view = { x: me.x - 300, y: me.y - 200, w: 600, h: 400 };
      function land(kind, dx = 0, dt = 450) {
        w.time.now += dt;
        w.playBurst({ kind, x: me.x + dx, y: me.y, r: 32, ax: 1, ay: 0, len: 80, by: me.id }, me);
      }
      for (const k of ['bumi', 'lesung', 'lesung', 'lesung', 'hentak', 'batu', 'belah', 'terkam', 'belit', 'pecah']) land(k);
      land('pecah', 0, 20); // overlapping particles must not buzz twice
      land('bumi', 156); land('bumi', 250); land('bumi', 900);
      const combat = { pulses: pulses.splice(0), shakes: shakes.splice(0) };
      const enemy = w.m.heroes[5];
      enemy.x = me.x + 10; enemy.y = me.y; enemy.seen = true;
      for (const [from, target, big] of [[enemy, me, false], [me, enemy, false], [enemy, me, true]]) {
        w.time.now += 500;
        w.playHit({ from: from.id, target: target.id, what: 'attack', amount: 10, big, x: target.x, y: target.y }, me);
      }
      const hits = pulses.splice(0);
      const origin = [me.x, me.y];
      for (const core of [false, true]) {
        const v = w.towerViews.find(v => (v.t.tier === 'core') === core);
        w.time.now += 500;
        me.x = v.t.x; me.y = v.t.y;
        w.view.x = me.x - 300; w.view.y = me.y - 200;
        w.topple(v); w.breakUp(v);
      }
      const falls = pulses.splice(0);
      [me.x, me.y] = origin; w.view.x = me.x - 300; w.view.y = me.y - 200;
      window.LCAndroid = { impact: level => native.push(level) };
      w.replay = true; land('bumi'); w.replay = null;
      w.paused = true; land('bumi'); w.paused = false;
      shakes.length = 0;
      const button = ui.button;
      ui.button = function (...args) { settings[args[5]] = args[6]; return button.apply(this, args); };
      ui.drawMenu(); settings['Vibration: On']();
      const savedOff = LC.MobaStore.load().vibration;
      land('bumi');
      ui.drawMenu(); settings['Vibration: Off']();
      ui.drawMenu(); settings['Screen shake: On']();
      land('batu'); land('bumi');
      const saved = LC.MobaStore.load();
      delete window.LCAndroid; delete navigator.vibrate;
      land('bumi');
      return { combat, hits, falls, savedOff, enabled: saved.vibration, shake: saved.shake, native, pulses, shakes };
    });
    assert.deepEqual(result.combat.pulses, [55, 55, 55, 55, 55, 30, 30, 30, 30, 14, 30]);
    assert.deepEqual(result.combat.shakes.slice(0, 10), [8, 6, 6, 6, 7, 4, 4, 5, 4, 2]);
    assert.equal(result.combat.shakes.length, 12);
    assert.deepEqual(result.hits, [14, 14]);
    assert.deepEqual(result.falls, [55, 55]);
    assert.deepEqual([result.savedOff, result.enabled, result.shake], [false, true, false]);
    assert.deepEqual(result.native, [1, 2, 3]);
    assert.deepEqual(result.pulses, []); assert.deepEqual(result.shakes, [8]);
    assert.deepEqual(errors, []);
    console.log('5v5 impacts, distance, cooldown, browser and Android routing, replay, pause and saved menu controls passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
