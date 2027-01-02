// The picture never stands still, whatever goes wrong (src/guard.js), nothing big is painted in the middle of a fight
// (src/moba-early.js), and the graphics go to Low by themselves on a slow device (keepPace in src/main.js).
//   set NODE_PATH to a folder with playwright, then: node tools/test-never-freeze.cjs
const { chromium } = require('playwright'), path = require('path');
const root = process.env.LC_ROOT || path.join(__dirname, '..');
let failed = 0;
const check = (ok, text, more) => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + text + (ok || more === undefined ? '' : '   ' + JSON.stringify(more))); };
(async () => {
  const b = await chromium.launch({ channel: 'msedge', args: ['--allow-file-access-from-files', '--enable-unsafe-swiftshader'] });
  const open = async touch => {
    const c = await b.newContext({ viewport: touch ? { width: 844, height: 390 } : { width: 1366, height: 768 }, hasTouch: touch, isMobile: touch }), p = await c.newPage(); p.errs = [];
    p.setDefaultTimeout(60000); p.on('pageerror', e => p.errs.push(e.message));
    await p.goto('file:///' + root.replace(/\\/g, '/') + '/index.html', { waitUntil: 'commit' }); await p.waitForFunction(() => window.LC && LC.game && LC.game.scene.isActive('Title'));
    return p;
  };
  const world = async (p, area, chapter) => {
    await p.evaluate(([area, chapter]) => {
      LC.game.scene.getScenes(true).forEach(s => LC.game.scene.stop(s.scene.key));
      if (chapter) { const s = LC.StoryCheckpoints.build(chapter + 1); LC.StoryCheckpoints.entry(s, chapter); s.area = area; } else if (!LC.State.s) { const s = LC.State.newGame(); s.flags.introDone = true; }
      LC.State.s.minutes = 600; LC.game.scene.start('World', { area });
    }, [area, chapter || 0]);
    await ready(p); await p.waitForTimeout(700);
  };
  const ready = p => p.waitForFunction(() => { const U = LC.game.scene.getScene('UI'), W = LC.game.scene.getScene('World'); return U && U.ready && LC.game.scene.isActive('UI') && LC.game.scene.isActive('World') && !W.leaving && !W.sleeping; });
  const moving = async p => { const a = await p.evaluate(() => LC.game.loop.frame); await p.waitForTimeout(900); return await p.evaluate(() => LC.game.loop.frame) - a; };
  const known = async (p, word) => p.evaluate(w => LC.Guard.report().filter(r => r.text.includes(w)).length, word);

  // ---- one error, in every place where one can happen
  let p = await open(false);
  await world(p, 'farm');
  await p.evaluate(() => { const W = LC.game.scene.getScene('World'); W.updateGhost = function () { delete W.updateGhost; throw new Error('planted: a part of the step'); }; });
  check(await moving(p) > 3, 'an error in one part of the step: the game goes on'); check(await known(p, 'a part of the step') === 1, 'and it is written down once');
  await p.evaluate(() => { const S = LC.game.scene.getScene('UI').sys, u = S.sceneUpdate; S.sceneUpdate = function () { S.sceneUpdate = u; throw new Error('planted: a whole step'); }; });
  check(await moving(p) > 3, 'an error in a whole scene: the game goes on');
  await p.evaluate(() => { const W = LC.game.scene.getScene('World'); window.bad = W.add.image(W.player.x, W.player.y, 'px'); bad.renderWebGL = function () { throw new Error('planted: drawing'); }; });
  const n = await moving(p); check(n > 3 && await p.evaluate(() => !bad.visible && LC.game.scene.getScene('World').player.visible), 'a picture that can not be drawn is taken away, and the rest is drawn', n);
  await p.evaluate(() => { const W = LC.game.scene.getScene('World'); window.bad2 = W.add.sprite(W.player.x, W.player.y, 'px'); bad2.preUpdate = function () { throw new Error('planted: moving'); }; });
  check(await moving(p) > 3 && await p.evaluate(() => !bad2.active), 'a figure that can not move is taken away');

  // ---- a place that can not be opened
  await p.evaluate(() => { const C = LC.WorldScene.prototype, build = C.create; C.create = function (to) { if (to && to.area === 'forest') { C.create = build; throw new Error('planted: opening'); } return build.apply(this, arguments); }; LC.game.scene.getScene('World').scene.restart({ area: 'forest' }); });
  await p.waitForTimeout(500); await ready(p);
  check(await p.evaluate(() => LC.game.scene.getScene('World').area) === 'farm' && await moving(p) > 3, 'a place that can not be opened: you are home, and can play on');

  // ---- fades and locks
  check(await p.evaluate(() => new Promise(done => { const cam = LC.game.scene.getScene('World').cameras.main; let black = false; cam.once('camerafadeoutcomplete', () => { black = true; }); cam.fadeOut(600); setTimeout(() => cam.fadeIn(100), 120); setTimeout(() => done(black), 1500); })), 'a fade to black that is cut short still tells whoever waits for it');
  await p.evaluate(() => { const W = LC.game.scene.getScene('World'); W.leaving = true; });
  await p.waitForFunction(() => { const U = LC.game.scene.getScene('UI'); if (U.modal) U.closeModal(); return !LC.game.scene.getScene('World').leaving && LC.game.scene.isActive('World'); }, null, { timeout: 20000, polling: 100 }).then(() => check(true, 'nobody stays locked while leaving a place'), () => check(false, 'nobody stays locked while leaving a place'));
  await ready(p); check(await moving(p) > 3, 'and the game goes on');
  const odd = p.errs.filter(e => !/planted|took too long/.test(e)); check(!odd.length, 'no other errors', odd); await p.context().close();

  // ---- home and back: the screen starts as new
  p = await open(true);
  const look = () => p.evaluate(() => { const U = LC.game.scene.getScene('UI'), h = U.stickHome, on = U.children.list.filter(o => o.visible), texts = on.filter(o => o.type === 'Text').map(o => o.text); return { stick: on.filter(o => o.texture && /^circ_/.test(o.texture.key) && Math.hypot(o.x - h.x, o.y - h.y) < 30).length, day: texts.filter(t => /Day \d|Spring|Summer|Autumn|Winter|Monsoon|Season/i.test(t)).sort(), all: on.length }; });
  await world(p, 'farm', 14); const first = await look();
  for (let i = 0; i < 2; i++) { await p.evaluate(() => LC.game.scene.getScene('UI').quitToTitle()); await p.waitForFunction(() => LC.game.scene.isActive('Title')); await p.waitForTimeout(600); await world(p, 'farm'); }
  const again = await look();
  check(first.stick >= 3 && again.stick === first.stick, 'home and back: the joystick is there', [first.stick, again.stick]); check(first.day.length > 0 && again.day.join() === first.day.join(), 'the day and the season too', [first.day, again.day]);
  check(Math.abs(first.all - again.all) <= 4, 'and nothing is there twice', [first.all, again.all]); check(await moving(p) > 3 && !p.errs.length, 'no errors', p.errs); await p.context().close();

  // ---- 5v5: the news that stopped the match, and what is painted before it
  p = await open(false);
  await p.evaluate(() => { LC.game.scene.stop('Title'); LC.game.scene.start('Moba', { returnTo: ['Title'] }); }); await p.waitForFunction(() => LC.game.scene.isActive('MobaUI') && !(LC.Loading && LC.Loading.isOpen)); await p.waitForTimeout(500);
  await p.evaluate(() => { const w = window.A = LC.game.scene.getScene('Moba'); for (let i = 0; i < 9; i++) for (const q of LC.MobaEarly.rest(w)); });
  const there = await p.evaluate(() => ['moba_titian', 'moba_rainbow', 'tong_bedil_blast'].concat(LC.MobaBossArt.painted.map(k => 'moba_boss_' + k)).filter(k => !LC.game.textures.exists(k)));
  check(!there.length, 'the bosses, the blast and the rainbow are painted before the match', there);
  await p.evaluate(() => { A.ui.prepare(); LC.MobaBadges.begin(); A.startMatch(['badang', 'tuah', 'damit', 'bongsu', 'belalang', 'semaun', 'kesuma', 'lampai', 'naga', 'tanggang'].map((kind, i) => ({ kind, bot: i > 0, name: kind, job: ['top', 'mid', 'bot', 'mid', 'top'][i % 5], spell: 'langkah', look: 'flame', team: i < 5 ? 0 : 1 })), 231, 'normal', null, [{ bot: true }, { bot: true }]); A.ui.layout(); });
  await p.waitForTimeout(2500);
  const says = await p.evaluate(async () => { const out = [], u = A.ui, me = A.own(); for (const kind of ['tuah', 'semaun']) { const who = A.m.heroes.find(h => h.kind === kind); u.says = []; u.saying = null; A.playCast({ type: 'cast', who: who.id, slot: 2, on: A.myId, x: me.x, y: me.y, tx: me.x, ty: me.y, ax: 1, ay: 0 }, who, A.heroViews[who.id - 1], false); for (let i = 0; i < 60 && !u.saying; i++) await new Promise(f => setTimeout(f, 50)); out.push(u.saying ? u.saying.text : ''); } return out; });
  check(/protects you/.test(says[0]) && /leaping to you/.test(says[1]), '5v5: "protects you" and "leaping to you" are shown', says);
  check(await p.evaluate(() => LC.Moba.mates({ kind: 'nakhoda' }) === null), 'a Commander has no Sekawan, and that is no error');
  const draws = await p.evaluate(async () => { const u = A.ui, f = u.drawShop; let n = 0; u.drawShop = function () { n++; return f.apply(this, arguments); }; u.openShop(); await new Promise(f => setTimeout(f, 500)); const open = !!u.shopOn; u.closeShop(); delete u.drawShop; return [open, n]; });
  check(draws[0] && draws[1] === 1, 'the shop is drawn once when it opens', draws); check(await moving(p) > 3 && !p.errs.length, 'no errors', p.errs);

  // ---- graphics on Automatic
  const auto = await p.evaluate(() => { const D = LC.Display, run = (fps, secs) => { for (let i = 0; i < fps * secs; i++) D.keepPace(1000 / fps); }, out = {}; LC.game.loop.sleep(); D.watch = true;
    D.setAuto(); run(58, 60); out.fast = D.quality; D.setAuto(); run(30, 11); out.soon = D.quality; run(30, 3); out.slow = D.quality; run(48, 9); out.helped = D.quality; out.kept = JSON.parse(localStorage.getItem('littleCreature.display'));
    D.setAuto(); run(30, 13); out.trial = D.quality; run(30, 9); out.useless = D.quality; run(30, 40); out.stays = D.quality;
    D.setQuality('high'); run(20, 60); out.own = D.quality; D.setAuto(); D.watch = false; LC.game.loop.wake(); return out; });
  check(auto.fast === 'medium' && auto.soon === 'medium', 'graphics stay on a fast device', auto); check(auto.slow === 'low' && auto.helped === 'low' && auto.kept.quality === 'low' && auto.kept.auto === true, 'a slow device goes to Low, and remembers it', auto);
  check(auto.trial === 'low' && auto.useless === 'medium' && auto.stays === 'medium', 'they come back when Low does not help', auto); check(auto.own === 'high', 'your own choice is never changed', auto);
  await b.close(); console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
