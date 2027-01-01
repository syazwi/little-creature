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
    // Real CSS coordinates, including the scoreboard and the bottom center of the HUD.
    for (const [y, direction] of [[16, -1], [752, 1]]) {
      const from = await page.evaluate(() => LC.game.scene.getScene('Moba').view.y);
      await page.mouse.move(683, y);
      await page.waitForFunction(({ from, direction }) => {
        const w = LC.game.scene.getScene('Moba');
        return (w.view.y - from) * direction > 10;
      }, { from, direction }, { timeout: 4000 });
    }
    await page.mouse.move(683, 384);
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
      const bar = ui.box.dock;
      const [house, boat, stall] = ui.dockPanels;
      check(ui.dockPanels.every(p => p.visible) && !ui.quickIcon.visible && !ui.tManik.visible, 'Three PC panels replace the old quick buy');
      check(house.x + house.displayWidth < boat.x && boat.x + boat.displayWidth < stall.x, 'Independent panels with playable gaps');
      check(ui.box.hint.low < bar.y && bar.y + bar.h <= ui.H, 'Bottom panels and first match hint fit');
      const Q = ui.btns.find(b => b.id === 's0');
      ui.drag({ x: Q.x, y: Q.y, id: 0 }); ui.drawDock(w.m, 0.033, ui.time.now);
      check(ui.dockTip.visible && ui.dockTip.text.includes(S.skill(h, 0).name), 'Skill tooltip');
      check(!ui.hint || ui.dockTip.y < ui.box.hint.y, 'Tooltip clears the hint');
      click({ x: Q.x, y: Q.y }); check(ui.aimKey === 0, 'Clicking a skill aims'); key('Escape');
      click({ x: Q.x, y: Q.y + Q.r + 6 }); check(ui.aimKey === 0, 'The key label also aims'); key('Escape');
      const point = (x, y) => ({ x: bar.shop + x, y: bar.y + y });
      click({ x: bar.x + 161, y: bar.y + 54 }, 2); check(!ui.pcOrder, 'Health bar blocks ground orders');
      check(ui.dockAt(bar.x + 161, bar.y + 76) === 'xp', 'Experience tooltip');
      check(ui.dockAt(bar.x + 22, bar.y + 98) === 'stat0' && ui.dockAt(bar.x + 213, bar.y + 118) === 'stat7', 'Stat rows');
      click({ x: (house.x + house.displayWidth + boat.x) / 2, y: bar.y + 86 }, 2);
      check(!!ui.pcOrder, 'Movement passes through the gap'); key('KeyS');
      check(!ui.dockAt(boat.x + 4, bar.y + 23), 'Empty space above the prow');
      click(point(79, 67)); check(ui.shopOn, 'Manik opens shop'); key('KeyP');
      const gold = h.manik, first = S.nextItem(h);
      h.manik = 1000; click(point(210, 67));
      check(ui.takeInput().buy === first, 'Quick buy suggests the first item');
      h.manik = gold;
      h.items.push(first); h.tiers.push(1); ui.drawDock(w.m, 0.033, ui.time.now);
      click(point(36, 102)); check(ui.shopOn && ui.shopPick === first, 'Owned item opens its shop entry'); key('KeyP');
      check(D.places.every((_, i) => ui.dockAt(stall.x + 36 + 49 * i, bar.y + 102) === 'item' + i), 'Five item pockets');
      h.items.pop(); h.tiers.pop();
      const target = w.toWorld(stall.x + 78, stall.y + 65);
      e.x = target.x; e.y = target.y + 12; e.seen = true; ui.mouse.seen = false;
      ui.drawDock(w.m, 0.033, ui.time.now);
      check(stall.alpha < 0.5 && boat.alpha === 1 && house.alpha === 1, 'Only the panel over the enemy fades');
      ui.drag({ ...point(79, 67), id: 0 }); ui.drawDock(w.m, 0.033, ui.time.now);
      check(stall.alpha === 1 && ui.dockTip.visible, 'Hover restores the market stall');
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
      const other = w.m.heroes[6], camp = w.m.camps.find(b => b.kind === 'raptor');
      const old = { x: other.x, y: other.y, seen: other.seen, hp: other.hp };
      const minion = { type: 'laskar', kind: 'spear', team: 1, id: ++w.m.lastId, hp: 1, x: h.x + 3, y: h.y };
      w.m.laskar.push(minion); S.fill(w.m);
      check(ui.takeInput().target === e.id, 'Attack move prefers the hero to a closer last hit');
      Object.assign(other, { x: h.x + 12, y: h.y, seen: true, hp: 20 });
      h.lock = e.id;
      check(ui.takeInput().target === other.id, 'Attack move switches to a weaker hero without a new order');
      Object.assign(other, old); h.lock = 0;
      e.seen = false;
      check(ui.takeInput().target === minion.id, 'Laskar after visible heroes');
      w.m.laskar.pop(); Object.assign(camp, { x: h.x - 14, y: h.y, hp: 500, target: 0 });
      S.fill(w.m);
      check(!ui.takeInput().target, 'Leave resting camps alone');
      camp.target = other.id; check(!ui.takeInput().target, 'Ignore a monster attacking the other side');
      camp.target = h.id; check(ui.takeInput().target === camp.id, 'Defend the team against an active monster');
      camp.hp = 0; camp.target = 0; S.fill(w.m);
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
      ui.mouse.x = ui.W - 2; prev = w.roam.x; ui.cameraPC(0.05); check(w.roam.x > prev, 'Right edge');
      ui.mouse.x = ui.W / 2; ui.mouse.y = 12; prev = w.roam.y; ui.cameraPC(0.05);
      check(w.roam.y < prev, 'Top edge');
      ui.mouse.y = ui.H - 12; prev = w.roam.y; ui.cameraPC(0.05);
      check(ui.choiceAt(ui.mouse.x, ui.mouse.y) && w.roam.y > prev, 'Bottom edge over HUD');
      ui.leavePC({ clientX: window.innerWidth / 2, clientY: -1 }); prev = w.roam.y; ui.cameraPC(0.05);
      check(w.roam.y < prev, 'Rapid exit at top edge');
      ui.pcEdge.until = ui.time.now; prev = w.roam.y; ui.cameraPC(0.05); check(w.roam.y === prev, 'Exit cannot drift');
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
      ui.drawButtons(w.m, 0.03, ui.time.now);
      check(ui.dockImage.visible && ui.dockSig.includes('Space'), 'Alternate desktop bindings in the HUD');
      ui.store.wasd = false; ui.layout(); ui.setDevice('touch'); ui.cameraPC(0.05);
      ui.drawButtons(w.m, 0.03, ui.time.now);
      check(!ui.box.dock && ui.dockPanels.every(p => !p.visible) && Q.icon.visible, 'Touch shows original buttons');
      const finger = { x: 140, y: ui.H - 150, id: 1, wasTouch: true };
      ui.press(finger); ui.drag({ ...finger, x: 195 });
      check(!ui.clickMode() && !w.roam && ui.takeInput().x === 1, 'Touch stick'); ui.release(finger);
      Object.assign(e, { x: h.x + 18, y: h.y, seen: true }); Object.assign(camp, { x: h.x - 18, y: h.y, hp: 500 });
      const tap = u => { const p = w.toScreen(u.x, u.y - 16); ui.tapFoe(p.x, p.y); };
      tap(camp); check(ui.takeInput().target === camp.id, 'Recent touch keeps a monster selected');
      ui.poke.at -= 701; e.seen = false;
      check(ui.takeInput().target === camp.id, 'Hidden hero cannot break a monster lock');
      e.seen = true; ui.attackBy = { id: 1 };
      const auto = ui.takeInput(); S.step(w.m, [auto], D.step);
      check(!ui.lock && !auto.target && S.pickTarget(w.m, h) === e, 'Hold Attack changes from monster to visible hero');
      tap(e); ui.poke.at -= 701;
      check(ui.takeInput().target === e.id, 'Explicit hero lock remains');
      ui.letGo(); ui.lock = 0; camp.hp = 0;
      ui.setDevice('keys'); LC.MOBILE = true; ui.layout();
      check(!ui.box.dock && !ui.clickMode() && ui.keys.spell === 'KeyC', 'Mobile browser with keyboard');
      LC.MOBILE = false;
      ui.store.left = false; ui.layout();
      const friend = w.m.heroes[1], mini = u => ({ x: map.x + u.x * map.w / M.w, y: map.y + u.y * map.h / M.h });
      Object.assign(h, { kind: 'tuah', level: 6, x: 800, y: 480, root: 0, dash: null, effects: [] }); h.cds.fill(0);
      Object.assign(friend, { x: 1250, y: 300, hp: 100 });
      Object.assign(e, { x: 870, y: 480, hp: 30, seen: true });
      S.fill(w.m); w.sync(); ui.resetCameraPC(); w.moveCamera(1, 0);
      key('KeyR'); ui.updateAim(); ui.drawGlobals(w.m);
      check(ui.aimKey === 2 && ui.globalFaces.every(f => f.visible), 'R offers five portraits');
      click(mini(friend));
      check(ui.takeInput().cast?.target === friend.id && !ui.pinging, 'Minimap selects an ally instead of pinging');
      key('KeyR', true); check(ui.takeInput().cast?.target === 0, 'Shift + R leaves the choice to the host');
      h.kind = 'semaun';
      key('KeyR'); click(w.toScreen(e.x, e.y - 16));
      check(ui.takeInput().cast?.target === e.id, 'Field click selects a wounded enemy');
      ui.store.wasd = true; ui.layout(); key('KeyR'); click(mini(e));
      check(ui.takeInput().cast?.target === e.id, 'Map selection works with WASD');
      ui.store.wasd = false; ui.layout(); h.kind = 'damit';
      key('KeyR'); click(mini({ x: h.x, y: 100 }));
      const ball = ui.takeInput().cast;
      check(ball?.ay < -0.99 && !ball.target, 'Cannon aims north by minimap direction');
      h.kind = 'tuah'; ui.setDevice('touch'); ui.drawButtons(w.m, D.step, ui.time.now);
      const ult = ui.btns.find(b => b.slot === 2), hold = { x: ult.x, y: ult.y, id: 2, wasTouch: true, button: 0 };
      ui.press(hold); ui.release(hold);
      check(ui.takeInput().cast?.target === 0, 'Tap for automatic protection');
      const dragTo = p => { ui.press(hold); ui.drag({ ...hold, x: p.x, y: p.y }); ui.release({ ...hold, x: p.x, y: p.y }); return ui.takeInput().cast; };
      check(dragTo(ui.globalSlots(S.skill(h, 2))[1])?.target === friend.id, 'Slide to an ally portrait');
      h.kind = 'semaun';
      check(dragTo(mini(e))?.target === e.id, 'Slide to a minimap enemy');
      h.kind = 'damit';
      check(dragTo(mini({ x: 100, y: 480 }))?.ax < -0.99, 'Slide to fire west');
      ui.setDevice('keys');
      for (const kind of D.order) {
        w.m.heroes[0] = S.create({ seed: 1, heroes: [{ kind, team: 0 }, { kind: 'tuah', team: 1 }] }).heroes[0];
        ui.layout(); ui.drawButtons(w.m, 0.03, ui.time.now);
        check(ui.dockKeys.every(b => ui.textures.get('moba').has(b.art) && ui.dockAt(b.x, b.y) === b.id), kind + ' frames and hit areas');
        // Reverse on consecutive frames at the same speed. Only the usual stride should affect width.
        const v = { h: w.m.heroes[0], spr: w.heroViews[0].spr, rx: 0, ry: 0, my: 0, far: 0 };
        for (const dir of [1, -1, 1, -1]) {
          v.flip = dir < 0; v.mx = dir * 90; v.far += 1.5;
          w.move(null, null, v, 0, 0, 0, 1 / 60);
          check(v.spr.flipX === v.flip && Math.abs(v.spr.scaleX - 1) < 0.05, kind + ' turns immediately at walking width');
        }
        if (kind === 'sekawan') {
          const mate = ui.dockKeys.find(b => b.id === 'mate0');
          click({ x: mate.x, y: mate.y }); check(ui.wantSwap, 'Sekawan friend switch');
        }
      }
      w.m.heroes[0] = h; w.chief = true; ui.setKeys(); ui.placeDock();
      check(!ui.dockImage.visible && !ui.clickMode() && ui.keys.up === 'KeyW' && ui.keys.attack === 'Space', 'Commander bindings');
      return checks;
    });
    assert.deepEqual(errors, []);
    console.log(checks + ' PC control checks passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
