// Story fights with the 5v5's controls, on a phone and on a computer. Run with Playwright on NODE_PATH.
// node tools/test-story-fight.cjs [page]
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
let checks = 0;
function check(ok, msg) { if (!ok) throw Error(msg); checks++; }

async function open(browser, size, touch) {
  const ctx = await browser.newContext({ viewport: size, hasTouch: touch, isMobile: touch });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.error(e.stack); });
  await page.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
  await page.waitForFunction(() => window.LC?.game?.scene.isActive('Title'), null, { timeout: 120000 });
  await page.evaluate(() => {
    try { localStorage.setItem('littleCreature.newsSeen', LC.NEWS.id); } catch (e) { /* storage blocked */ }
    LC.State.slot = 1;
    const s = LC.State.s = LC.StoryCheckpoints.build(20), q = s.quests;
    q.ch20 = LC.C20.end; q.c20tamat = q.c20epi = q.c20putih = 1; s.day = 21; LC.State.recalc();
    ['parang', 'sumpit', 'gada_tambatan', 'nasi'].forEach((id, i) => { s.inv[i] = { id, n: id === 'nasi' ? 5 : 1 }; });
    for (let i = 4; i < 9; i++) s.inv[i] = null;
    s.sel = 1; s.minutes = 600; s.weather = 'clear';
    LC.game.scene.stop('Title'); LC.game.scene.start('World', { area: 'forest' });
  });
  await page.waitForFunction(() => { const W = LC.game.scene.getScene('World'); return W.ui?.ready && W.player && W.fight && !W.leaving; }, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const game = LC.game, W = window.W = game.scene.getScene('World'), U = window.U = W.ui;
    for (let i = 0; i < 6 && U.modal; i++) U.closeModal();
    game.loop.sleep();   // from here the test turns the clock
    let t = game.loop.time + 20;
    window.step = n => { for (let i = 0; i < n; i++) { t += 16.67; game.loop.time = t; game.step(t, 16.67); } };
    // an open meadow with one clear row of ground: no trees, no companions in the way
    W.solid.forEach(r => r.fill(false)); W.objAt.forEach(r => r.fill(null));
    W.checkExits = W.checkGroups = () => {};
    W.updateBadang = W.updateBarunai = W.updateStormJack = () => {};   // friends would help
    window.shots = 0; const attack = W.attack;
    W.attack = function () { const before = this.swingCd, r = attack.apply(this, arguments); if (before <= 0 && this.swingCd > 0) window.shots++; return r; };
    window.foes = (...at) => {   // the enemies of this test, standing still
      const S = LC.State.s; S.hp = S.maxHp; S.energy = S.maxEnergy;
      W.fightStop(); W.weaponShots.forEach(s => s.img.destroy()); W.weaponShots.length = 0; W.swingCd = 0; W.acting = null; W.hitStop = 0; W.invuln = 0;
      W.solid.forEach(r => r.fill(false)); W.objAt.forEach(r => r.fill(null));
      W.player.x = 25 * 16 + 8; W.player.y = 20 * 16 + 11; W.dir = 'down';
      W.enemies.forEach(e => { e.dead = false; e.away = true; e.spr.setVisible(false); });
      return at.map(([dx, dy, hp], i) => {
        const e = W.enemies[i]; if (!e) throw Error('Not enough enemies here');
        e.g = { ...e.g, fixed: [0, 0], night: false, escort: false }; e.away = e.dead = false; e.hp = hp || 999; e.kx = e.ky = 0; e.stoneT = e.tranceT = 0;
        e.spr.setVisible(true).setAlpha(1).setScale(1).setPosition(W.player.x + dx, W.player.y + dy); e.fx = undefined; e.fvx = e.fvy = 0;
        return e;
      });
    };
    while (W.enemies.length < 3) W.spawnEnemy(W.enemies[0].g, true);
    window.hold = (i) => { LC.State.s.sel = i; };
  });
  const shape = await page.evaluate(() => ({ w: U.scale.width, h: U.scale.height }));
  const real = (x, y) => ({ x: x * size.width / shape.w, y: y * size.height / shape.h });
  return { page, ctx, errors, real, ev: (f, a) => page.evaluate(f, a) };
}

async function phone(browser, size) {
  const g = await open(browser, size, true), { page, ev } = g, name = size.width + 'x' + size.height + ': ';
  const button = id => ev(id => { const b = U.fb.by[id]; return { x: b.x, y: b.y, r: b.r, hr: b.hr, on: b.hit.visible, ab: b.ab && b.ab.id }; }, id);
  const at = async id => { const b = await button(id); return g.real(b.x, b.y); };
  const tap = async id => { const p = await at(id); await page.touchscreen.tap(p.x, p.y); };

  // ---- the two layouts
  await ev(() => { foes(); step(400); });
  check(await ev(() => !W.fight.on && U.btnUse.hit.visible && !U.fb.by.attack.hit.visible), name + 'farm buttons while nobody is near');
  await ev(() => { foes([70, 0]); step(3); });
  check(await ev(() => W.fight.on && !U.btnUse.hit.visible && !U.btnEat.hit.visible && U.fb.by.attack.hit.visible && U.combatHud), name + 'the fight buttons come out');
  const shown = await ev(() => U.fb.list.filter(b => b.hit.visible).map(b => ({ id: b.id, x: b.x, y: b.y, r: b.r, hr: b.hr })));
  const k = size.width / await ev(() => U.scale.width);
  check(shown.filter(b => /^m/.test(b.id)).length === 3 && shown.some(b => b.id === 'eat') && shown.some(b => b.id === 'swap'), name + 'three main abilities, food and the swap');
  const hot = await ev(() => { const o = U.anchorOff('bc'); return { l: 232 + o.x, r: 728 + o.x, t: 572 + o.y, bag: { x: U.btnBag.x, y: U.btnBag.y, r: U.btnBag.r }, w: U.scale.width, h: U.scale.height }; });
  shown.forEach((a, i) => {
    check(a.x - a.r >= 0 && a.x + a.r <= hot.w && a.y - a.r >= 0 && a.y + a.r <= hot.h + 1, name + a.id + ' is on the screen');
    check(!(a.y + a.r > hot.t && a.x - a.r < hot.r && a.x + a.r > hot.l), name + a.id + ' is clear of the hotbar');
    check(Math.hypot(a.x - hot.bag.x, a.y - hot.bag.y) >= a.r + hot.bag.r, name + a.id + ' is clear of BAG');
    check(a.hr * 2 * k >= (a.id === 'attack' ? 70 : /^m/.test(a.id) ? 48 : 40), name + a.id + ' is big enough for a thumb: ' + (a.hr * 2 * k).toFixed(0));
    shown.slice(i + 1).forEach(b => check(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r - 1, name + a.id + ' and ' + b.id + ' do not touch'));
  });

  // ---- a far weapon
  let r = await ev(() => { const [a, b] = foes([-90, -70], [130, 20, 1]); hold(1); step(2); window.a = a; window.b = b; shots = 0; return 0; });
  await tap('attack');
  r = await ev(() => { const x = W.player.x; step(50); return { shots, a: a.hp, b: b.hp, moved: W.player.x - x }; });
  check(r.shots === 1 && r.a < 999 && r.b === 1 && r.moved === 0, name + 'one tap, one shot, at the nearest (not the weakest), from where you stand ' + JSON.stringify(r));
  await ev(() => { const [a] = foes([205, 0]); hold(1); window.a = a; W.fight.t = 3; step(1); shots = 0; });
  await tap('attack');
  r = await ev(() => { const x = W.player.x; step(130); return { shots, hp: a.hp, walked: W.player.x - x, left: a.spr.x - W.player.x }; });
  check(r.shots === 1 && r.hp < 999 && r.walked > 8 && r.left > 150, name + 'a little too far: a few steps, then the shot ' + JSON.stringify(r));
  r = await ev(() => { const [a, b] = foes([0, 70], [-110, 0]); hold(1); const tx = Math.floor(W.player.x / 16), ty = Math.floor(W.player.y / 16); for (let i = -2; i < 3; i++) { W.solid[ty + 2][tx + i] = true; W.objAt[ty + 2][tx + i] = { type: 'rock', x: tx + i, y: ty + 2 }; }
    step(1); shots = 0; W.fightPress(); step(60); return { shots, a: a.hp, b: b.hp }; });
  check(r.shots === 1 && r.a === 999 && r.b < 999, name + 'an enemy behind a wall is skipped ' + JSON.stringify(r));
  r = await ev(() => { const [a] = foes([100, 0]); hold(1); step(1); shots = 0; W.fightPress(); U.stick.id = 9; U.stick.bx = 110; U.stick.by = 520; U.stick.x = 60; U.stick.y = 520; const x = W.player.x; step(60); U.stick.id = -1; return { shots, hp: a.hp, back: x - W.player.x }; });
  check(r.shots === 1 && r.hp < 999 && r.back > 20, name + 'stepping back does not stop the shot ' + JSON.stringify(r));

  // ---- a close weapon
  r = await ev(() => { const [a, b] = foes([-75, 10], [95, 0, 1]); hold(0); W.dir = 'right'; step(1); shots = 0; W.fightPress(); const x = W.player.x; step(110); return { shots, a: a.hp, b: b.hp, walked: x - W.player.x, dir: W.dir }; });
  check(r.shots === 1 && r.a < 999 && r.b === 1 && r.walked > 25 && r.dir === 'left', name + 'a close weapon turns, walks up and strikes once ' + JSON.stringify(r));
  r = await ev(() => { const [a] = foes([16, 14]); hold(0); step(1); shots = 0; for (let i = 0; i < 60; i++) { W.fightPress(); step(3); } return { shots, cd: LC.ITEMS.parang.cd }; });
  check(r.shots >= 5 && r.shots <= Math.ceil(3.1 / r.cd) + 1, name + 'fast taps go no faster than the weapon: ' + r.shots + ' in 3 s');
  await ev(() => { const [a] = foes([20, 0]); hold(0); step(1); shots = 0; window.a = a; });
  const p = await at('attack'), cdp = await g.ctx.newCDPSession(page), finger = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(q => ({ x: q.x, y: q.y, id: 1 })) });
  await finger('touchStart', [p]);
  const held = await ev(() => { step(120); return shots; });
  await finger('touchEnd', []);
  const after = await ev(() => { step(40); const n = shots; step(90); return [n, shots]; });
  check(held >= 3 && after[0] === after[1], name + 'holding keeps attacking, letting go stops: ' + held + ', ' + after);

  // ---- your own choice
  const where = await ev(() => { const [a, b] = foes([50, 0], [-100, -30]); hold(1); window.a = a; window.b = b; step(2); const c = W.cameras.main; return { x: (b.spr.x - c.worldView.x) * c.zoom, y: (b.spr.y - 8 - c.worldView.y) * c.zoom, w: c.width, h: c.height }; });

  await page.touchscreen.tap(where.x * size.width / where.w, where.y * size.height / where.h);
  r = await ev(() => { step(50); const first = [a.hp, b.hp]; W.fightPress(); step(50); W.fightPress(); step(50); const mid = [a.hp, b.hp]; b.hp = 1; W.fightPress(); step(60); W.fightPress(); step(60); return { first, mid, dead: b.dead, a: a.hp }; });
  check(r.first[0] === 999 && r.first[1] < 999 && r.mid[0] === 999 && r.mid[1] < r.first[1] && r.dead && r.a < 999, name + 'attacks stay on the enemy you tapped until it falls, then the nearest ' + JSON.stringify(r));

  // ---- abilities, food, USE
  r = await ev(() => { foes([40, 0]); step(2); LC.setFightMain(['dash', 'stone', 'lagu']); step(1); return U.fb.list.filter(b => b.ab).map(b => b.id + b.ab.id).slice(0, 3).join(); });
  check(r === 'm0dash,m1stone,m2lagu', name + 'your own three: ' + r);
  const d = await at('m0');
  await ev(() => { LC.dashReadyAt = 0; window.from = { x: W.player.x, y: W.player.y }; });
  await finger('touchStart', [d]); await finger('touchMove', [{ x: d.x - 30, y: d.y - 30 }]);
  check(await ev(() => { step(1); return !!W.fight.aim && U.fb.by.cancel.icon.visible; }), name + 'dragging aims the leap, with a cancel button');
  await finger('touchEnd', []);
  r = await ev(async () => { for (let i = 0; i < 20; i++) { step(1); await new Promise(f => setTimeout(f, 17)); } return [W.player.x - from.x, W.player.y - from.y]; });   // (a leap runs by the real clock, and since v3.127 twenty steps are over long before it)
  check(r[0] < -25 && r[1] < -25, name + 'the leap goes where you dragged: ' + r);
  await ev(() => { LC.dashReadyAt = 0; window.from = { x: W.player.x, y: W.player.y }; });
  const c = await at('cancel');
  await finger('touchStart', [d]); await finger('touchMove', [{ x: d.x + 20, y: d.y - 40 }]); await finger('touchMove', [c]); await finger('touchEnd', []);
  check(await ev(() => { step(20); return Math.hypot(W.player.x - from.x, W.player.y - from.y) < 1 && !(W.dashLeft() > 0); }), name + 'dropped on cancel: no leap, no cooldown');
  await ev(() => { LC.stoneReadyAt = 0; foes([40, 0]); step(2); });
  await tap('m1');
  check(await ev(() => { step(20); return W.stoneLeft() > 0; }), name + 'a main ability works from its place');
  await ev(() => { foes([60, 0]); hold(0); LC.State.s.hp = 20; step(2); });
  await tap('eat');
  check(await ev(() => { step(2); return LC.State.s.hp > 20 && LC.State.s.sel === 0 && LC.State.s.inv[3].n === 4; }), name + 'eat without putting the weapon away');
  await ev(() => { LC.State.s.sel = 3; step(2); });
  await ev(() => { shots = 0; foes([20, 0]); LC.State.s.sel = 3; step(2); });
  await tap('attack');
  check(await ev(() => { step(10); return shots === 1 && LC.State.s.sel !== 3; }), name + 'Attack takes your weapon back into your hand');
  r = await ev(() => { foes([60, 0]); hold(0); step(2); const off = U.fb.by.use.hit.visible; const f = W.facing(); W.objAt[f.ty][f.tx] = { type: 'well', x: f.tx, y: f.ty, w: 1, h: 1 }; step(3); const on = U.fb.by.use.hit.visible; W.objAt[f.ty][f.tx] = null; step(3); return [off, on, U.fb.by.use.hit.visible]; });
  check(String(r) === 'false,true,false', name + 'USE only when there is something to use: ' + r);

  // ---- and back to the farm
  r = await ev(() => { foes([60, 0]); step(3); W.enemies.forEach(e => { e.away = true; }); let n = 0; while (W.fight.on && n < 600) { step(1); n++; } step(2); return { s: n / 60, farm: U.btnUse.hit.visible && !U.fb.by.attack.hit.visible && LC.TouchHUD.stick.r === 58 }; });
  check(r.farm && r.s > 2.5 && r.s < 3.6, name + 'the farm buttons come back after about 3 seconds: ' + r.s.toFixed(1));
  r = await ev(() => { foes([60, 0]); step(3); U.openPause(); step(2); const hidden = !U.fb.by.attack.hit.visible; U.closeModal(); step(2); return hidden && U.fb.by.attack.hit.visible; });
  check(r, name + 'menus hide the fight buttons');
  check(await ev(() => { U.openFightControls(); step(1); U.openFightPick(0, 0); step(1); U.closeModal(); step(1); return true; }), name + 'the settings open');
  assert.deepEqual(g.errors, []);
  await g.ctx.close();
}

async function computer(browser, size) {
  const g = await open(browser, size, false), { page, ev } = g, name = 'PC ' + size.width + ': ';
  const spot = (dx, dy) => ev(([dx, dy]) => { const c = W.cameras.main; c.preRender(); return { x: (W.player.x + dx - c.worldView.x) * c.zoom, y: (W.player.y + dy - c.worldView.y) * c.zoom, w: c.width, h: c.height }; }, [dx, dy]).then(p => ({ x: p.x * size.width / p.w, y: p.y * size.height / p.h }));
  await ev(() => { foes([70, 0]); step(3); });
  const shown = await ev(() => U.fb.list.filter(b => b.hit.visible).map(b => ({ id: b.id, x: b.x, y: b.y, r: b.r, tag: b.key.text })));
  check(shown.slice(0, 4).map(b => b.tag).join('') === 'AQWR' && !shown.some(b => ['use', 'eat', 'swap'].includes(b.id)), name + 'A, Q, W and R: ' + shown.map(b => b.id + b.tag));
  const hot = await ev(() => { const o = U.anchorOff('bc'); return [232 + o.x, 728 + o.x, U.scale.width, U.scale.height]; });
  shown.forEach((a, i) => {
    check(a.x - a.r >= 0 && a.x + a.r <= hot[2] && a.y + a.r <= hot[3] && (a.x + a.r < hot[0] || a.x - a.r > hot[1]), name + a.id + ' fits beside the hotbar');
    shown.slice(i + 1).forEach(b => check(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r - 1, name + a.id + ' and ' + b.id + ' do not touch'));
  });
  // right-click the ground: round a wall
  await ev(() => { foes([-120, 60]); hold(0); W.fight.t = 99; const tx = Math.floor(W.player.x / 16), ty = Math.floor(W.player.y / 16); for (let i = -3; i < 3; i++) { W.solid[ty + i][tx + 2] = true; W.objAt[ty + i][tx + 2] = { type: 'rock', x: tx + 2, y: ty + i }; } step(3); });
  let q = await spot(80, 0);
  await page.mouse.move(q.x, q.y); await page.mouse.down({ button: 'right' }); await page.mouse.up({ button: 'right' });
  let r = await ev(() => { const x = W.player.x, y = W.player.y; let wide = 0; for (let i = 0; i < 300 && W.fight.order; i++) { step(1); wide = Math.max(wide, Math.abs(W.player.y - y)); } return { dx: W.player.x - x, dy: W.player.y - y, wide }; });
  check(Math.abs(r.dx - 80) < 4 && Math.abs(r.dy) < 4 && r.wide > 30, name + 'right-click walks there, round the wall ' + JSON.stringify(r));
  // right-click an enemy: walk up, and keep attacking until it falls
  await ev(() => { const [a] = foes([150, 30, 9]); hold(0); window.a = a; W.fight.t = 99; step(3); shots = 0; });
  q = await spot(150, 24);
  await page.mouse.move(q.x, q.y); await page.mouse.down({ button: 'right' }); await page.mouse.up({ button: 'right' });
  r = await ev(() => { const had = !!(W.fight.order && W.fight.order.e === a); let n = 0; while (!a.dead && n < 600) { step(1); n++; } step(3); return { had, dead: a.dead, shots, order: W.fight.order }; });
  check(r.had && r.dead && r.shots > 1 && !r.order, name + 'right-click an enemy: chase and attack until it falls ' + JSON.stringify(r));
  // the keys
  await ev(() => { const [a, b] = foes([60, 0], [-40, 0]); hold(1); window.a = a; window.b = b; step(2); shots = 0; });
  await page.keyboard.press('a');
  r = await ev(() => { const x = W.player.x; step(40); return { shots, a: a.hp, b: b.hp, moved: W.player.x - x }; });
  check(r.shots === 1 && r.a === 999 && r.b < 999 && r.moved === 0, name + 'A attacks the nearest and does not walk ' + JSON.stringify(r));
  await ev(() => { LC.setFightMain(['stone', 'dash', 'lagu']); LC.stoneReadyAt = 0; LC.dashReadyAt = 0; LC.laguAt = 0; foes([40, 0]); step(2); });
  await page.keyboard.press('q');
  check(await ev(() => { step(5); return W.stoneLeft() > 0; }), name + 'Q');
  q = await spot(-60, -60); await page.mouse.move(q.x, q.y);
  await ev(() => { window.from = { x: W.player.x, y: W.player.y }; });
  await page.keyboard.press('w');
  r = await ev(async () => { for (let i = 0; i < 20; i++) { step(1); await new Promise(f => setTimeout(f, 17)); } return [W.player.x - from.x, W.player.y - from.y]; });   // (a leap runs by the real clock, and since v3.127 twenty steps are over long before it)
  check(r[0] < -25 && r[1] < -25, name + 'W leaps towards the mouse: ' + r);
  await page.keyboard.press('r');
  check(await ev(() => { step(5); return W.laguLeft() > 0 && !LC.State.s.riding; }), name + 'R');
  // you were walking with D when the fight began: that walk goes on until you let go
  await ev(() => { foes(); step(450); });
  await page.keyboard.down('d');
  r = await ev(() => { step(5); const x = W.player.x, e = W.enemies[0]; e.g = { ...e.g, fixed: [0, 0] }; e.away = false; e.hp = 999; e.spr.setVisible(true).setPosition(W.player.x - 70, W.player.y); step(20); return { on: W.fight.on, walked: W.player.x - x }; });
  await page.keyboard.up('d');
  check(r.on && r.walked > 15, name + 'a walk with D goes on into the fight ' + JSON.stringify(r));
  await ev(() => step(2));
  await page.keyboard.down('d');
  r = await ev(() => { const x = W.player.x; step(20); return W.player.x - x; });
  await page.keyboard.up('d');
  check(r === 0, name + 'after that the letters belong to the fight');
  await page.keyboard.down('ArrowRight');
  r = await ev(() => { const x = W.player.x; step(20); return W.player.x - x; });
  await page.keyboard.up('ArrowRight');
  check(r > 15, name + 'the arrow keys always walk');
  // Space attacks even when there is something to use in front of you (that is E's)
  await ev(() => { foes([60, 0]); hold(1); step(2); shots = 0; W.getAction = () => ({ label: 'Talk', act: () => { window.used = (window.used || 0) + 1; } }); });
  await page.keyboard.press(' ');
  r = await ev(() => { step(30); delete W.getAction; return { shots, used: window.used || 0 }; });
  check(r.shots === 1 && !r.used, name + 'Space is always an attack ' + JSON.stringify(r));
  // but never while a scene plays
  await ev(() => { shots = 0; window.pressed0 = W.fight.presses; W.cutscene = true; });
  await page.keyboard.press(' '); await page.keyboard.press('a');
  r = await ev(() => { const n = W.fight.presses - pressed0, held = W.fight.held; W.cutscene = false; step(2); return { n, held }; });
  check(r.n === 0 && !r.held, name + 'no attack from a key during a scene ' + JSON.stringify(r));
  // WASD, for who prefers it
  const walk = await ev(() => ({ x: U.fb.walkHit.x, y: U.fb.walkHit.y })), wp = g.real(walk.x, walk.y);
  await page.mouse.click(wp.x, wp.y);
  await ev(() => { foes([60, 0]); hold(1); step(2); shots = 0; });
  await page.keyboard.down('w');
  r = await ev(() => { const y = W.player.y; step(20); return { up: y - W.player.y, tags: U.fb.list.filter(b => b.key.visible).map(b => b.key.text).slice(0, 4).join() }; });
  await page.keyboard.up('w');
  await page.keyboard.press(' ');
  r.shots = await ev(() => { step(30); return shots; });
  check(r.up > 15 && r.shots === 1 && r.tags === 'Space,V,Shift,L', name + 'WASD walks, Space attacks ' + JSON.stringify(r));
  check(await ev(() => LC.fightWalk() === 'wasd'), name + 'and it is remembered');
  assert.deepEqual(g.errors, []);
  await g.ctx.close();
}

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', args: ['--allow-file-access-from-files'] });
  try {
    await phone(browser, { width: 844, height: 390 });
    await phone(browser, { width: 740, height: 360 });
    await phone(browser, { width: 1024, height: 768 });
    await computer(browser, { width: 1366, height: 768 });
    await computer(browser, { width: 1024, height: 700 });
    console.log(checks + ' story fight checks passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
