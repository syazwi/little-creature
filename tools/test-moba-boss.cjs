// Real Phaser input, with a short path to each upper-ring boss. Run with Playwright on NODE_PATH.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { resolve, join } = require('node:path');
const { pathToFileURL } = require('node:url');
const file = pathToFileURL(resolve(process.argv[2] || 'index.html')).href;
async function test(browser, touch) {
  const p = await browser.newPage({ viewport: touch ? { width: 740, height: 360 } : { width: 1366, height: 768 }, hasTouch: touch, isMobile: touch });
  const errors = [];
  p.on('pageerror', e => { if (!errors.length) console.error(e.stack); errors.push(e.message); });
  p.on('console', msg => { if (/frame.*missing|no frame|texture.*not found/i.test(msg.text())) errors.push(msg.text()); });
  async function shot(name) {
    if (process.env.LC_SHOTS) await p.screenshot({ path: join(process.env.LC_SHOTS, 'sky-' + name + (touch ? '-touch' : '') + '.png') });
  }
  await p.goto(file);
  await p.waitForFunction(() => window.LC?.game?.scene.isActive('Title'), null, { timeout: 45000 });
  await p.evaluate(() => LC.game.scene.start('Moba'));
  await p.waitForFunction(() => LC.game.scene.isActive('MobaUI'), null, { timeout: 45000 });
  await p.evaluate(() => {
    window.w = LC.game.scene.getScene('Moba'); window.ui = w.ui; window.S = LC.Moba;
    ui.prepare(); LC.MobaBadges.begin();
    const roster = ['badang','tuah','damit','sejinjang','belalang','semaun','kesuma','taruna','naga','tanggang'];
    w.startMatch(roster.map((kind, i) => ({ kind, bot: false, name: kind, job: 'mid', team: i < 5 ? 0 : 1 })),
      231, 'normal', null, [{bot:false}, {bot:false}], -1);
    ui.layout(); w.sync(); w.moveCamera(0.1, 0);
    window.m = w.m; window.h = w.own();
    const land = w.bossLands; window.hits = new Set();
    w.bossLands = function (e, near) { if (land.call(this, e, near)) { hits.add(e.kind); return true; } return false; };
    window.point = (x, y) => {
      const r = LC.game.canvas.getBoundingClientRect();
      return [r.left + x * r.width / ui.W, r.top + y * r.height / ui.H];
    };
  });
  async function press(at) {
    if (touch) await p.touchscreen.tap(...at); else await p.mouse.click(...at);
    await p.waitForTimeout(150);
  }
  p.setDefaultTimeout(5000);
  for (const kind of ['weaver','puaka','besi']) {
    await p.evaluate(kind => {
      S.become(m, kind);
      window.boss = m.camps.find(c => c.kind === kind && !c.off);
      Object.assign(boss, { hp: 0, back: 0, warned: true, homeward: false, target: 0 });
      Object.assign(h, { x: boss.hx - 70, y: boss.hy + 15, hp: h.max });
      Object.assign(m.heroes[5], { x: boss.hx - 80, y: boss.hy - 39, hp: m.heroes[5].max });
      ui.resetCameraPC(); w.look.x = h.x; w.look.y = h.y; w.sync(); w.moveCamera(0.1, 0);
    }, kind);
    await p.waitForFunction(() => boss.hp > 0);
    await p.waitForTimeout(1050);
    assert.ok(await p.evaluate(() => {
      const v = w.beastViews.find(v => v.b === boss);
      return v.spr.visible && v.spr.texture.key.startsWith(w.beastLook[boss.kind].story) &&
        ui.courtIcons.siren.frame.name === 'ic_' + boss.kind;
    }), kind + ' shown on the field and map');
    await shot(kind);
    if (!touch) {
      await p.evaluate(() => {
        h.x = boss.hx - 34; h.y = boss.hy;
        S.hurt(m, boss, 5, h, 'attack');
      });
      await p.waitForFunction(() => LC.MobaData.camps[boss.kind].blows.every(sk => hits.has(sk.id)) &&
        !S.effect(h, 'stun') && !h.dash, null, { timeout: 20000 });
    }
    await p.evaluate(() => {
      const before = h.manik;
      S.hurt(m, boss, 1e5, h, 'attack');
      if (Math.abs(h.manik - before - 50) > 0.01) throw Error('Missing gold');
    });
    await p.waitForFunction(() => ui.powerIcon.visible);
    await p.waitForTimeout(220);
    if (touch) assert.ok(await p.evaluate(() => !ui.hint || ui.box.hint.y + ui.box.hint.h <= ui.box.power.y), 'hint leaves the power free');
    await shot(kind + '-power');
    if (touch || kind === 'besi') {
      await press(await p.evaluate(() => { const a = ui.box.power; return point(a.x + a.w / 2, a.y + a.h / 2); }));
    } else await p.keyboard.press('v');
    await p.waitForFunction(() => h.bossSpent && !ui.powerIcon.visible);
    assert.ok(await p.evaluate(() => ui.tCheer.visible && S.bossPower(m, h) === null));
  }
  await p.evaluate(() => {
    w.takeCommand(0); ui.setKeys(); ui.layout(); w.chief.strikeCd = 0; w.sync(); w.moveCamera(0.1, 0);
  });
  const strike = await p.evaluate(() => point(ui.cBtns[1].x, ui.cBtns[1].y));
  await press(strike);
  await p.waitForFunction(() => ui.cMode === 'strike' && ui.cBtns[1].name.text === 'Cancel');
  await shot('strike');
  await press(strike);
  const canceled = () => p.evaluate(() => !ui.cMode && !ui.cFingers.size && !ui.cQueue.length && !w.chief.strikeCd &&
    !m.zones.some(z => z.kind === LC.MobaData.command.strike.id) && ui.cBtns[1].name.text === 'Strike');
  assert.ok(await canceled(), 'cancel without firing');
  if (!touch) {
    await press(strike); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    assert.ok(await canceled(), 'Escape cancels Strike');
  }
  await press(strike);
  const center = await p.evaluate(() => point(ui.W / 2, ui.H / 2));
  if (touch) {
    const cdp = await p.context().newCDPSession(p);
    for (const [type, pos] of [['touchStart', center], ['touchMove', strike], ['touchEnd', null]]) {
      await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pos ? [{ x: pos[0], y: pos[1] }] : [] });
    }
  } else {
    await p.mouse.move(...center); await p.mouse.down(); await p.mouse.move(...strike); await p.mouse.up();
  }
  await p.waitForTimeout(250);
  assert.ok(await canceled(), 'drag to cancel');
  await press(strike); await press(center);
  await p.waitForFunction(() => w.chief.strikeCd > 0 && !ui.cMode);
  assert.deepEqual(errors, []);
  console.log((touch ? 'Touch' : 'Desktop') + ' bosses, powers, cancel and strike passed.');
  await p.close();
}
(async () => {
  const b = await chromium.launch({ channel: 'msedge', args: ['--allow-file-access-from-files', '--disable-webgl'] });
  try { await test(b, false); await test(b, true); } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
