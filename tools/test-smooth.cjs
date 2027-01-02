// The lighter drawing (src/light.js) gives the same picture as the old way, to the last pixel, and really keeps shapes.
//   set NODE_PATH to a folder with playwright, then: node tools/test-smooth.cjs [only,these,places]
const { chromium } = require('playwright'), path = require('path');
const root = process.env.LC_ROOT || path.join(__dirname, '..'), only = process.argv[2] ? process.argv[2].split(',') : null;
let failed = 0;
const check = (ok, text) => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + text); };
(async () => {
  const b = await chromium.launch({ channel: 'msedge', args: ['--allow-file-access-from-files', '--enable-unsafe-swiftshader'] });
  for (const size of [{ width: 844, height: 390, touch: true }, { width: 1366, height: 768, touch: false }]) {
    const c = await b.newContext({ viewport: { width: size.width, height: size.height }, hasTouch: size.touch, isMobile: size.touch }), p = await c.newPage(), errs = [];
    p.setDefaultTimeout(120000); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file:///' + root.replace(/\\/g, '/') + '/index.html', { waitUntil: 'commit' });
    await p.waitForFunction(() => window.LC && LC.game && LC.game.scene.isActive('Title'));
    await p.evaluate(() => {
      const r = LC.game.renderer, gl = r.gl;
      const draw = () => { r.preRender(); LC.game.scene.render(r); r.postRender(); const a = new Uint8Array(r.width * r.height * 4); gl.readPixels(0, 0, r.width, r.height, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; };
      const off = (a, b) => { let n = 0, most = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (d) { n++; most = Math.max(most, d); } } return { n, most }; };
      window.same = function () {   // called inside one frame's gap: nothing moves between the drawings
        const L = LC.Light, cams = LC.game.scene.getScenes(true).map(s => s.cameras && s.cameras.main).filter(Boolean), out = {};
        L.on = false; const old = draw(); out.steady = off(old, draw()).n;
        L.on = true; draw(); draw(); draw(); L.kept = 0; out.still = off(old, draw()); out.kept = L.kept;
        // the camera moves: kept shapes move with it
        const at = cams.map(c => c.scrollX), follow = cams.map(c => c._follow); cams.forEach(c => { c._follow = null; }); cams.forEach(c => { c.scrollX += 7; }); L.kept = 0; const moved = draw(); out.movedKept = L.kept; L.on = false; out.moved = off(moved, draw()); L.on = true; cams.forEach((c, i) => { c.scrollX = at[i]; c._follow = follow[i]; });
        return out;
      };
    });
    const look = async name => {
      const r = await p.evaluate(() => new Promise(done => requestAnimationFrame(() => setTimeout(() => done(same()), 0))));
      check(r.steady === 0 && r.still.n === 0 && r.kept > 0 && r.moved.n === 0, size.width + ' ' + name.padEnd(22) + 'kept ' + r.kept + ', moving ' + r.movedKept + ', pixels that differ: ' + r.still.n + ' still (' + r.still.most + '), ' + r.moved.n + ' moving (' + r.moved.most + '), ' + r.steady + ' by itself');
    };
    const want = n => !only || only.includes(n);
    if (want('title')) await look('title');
    for (const area of ['farm', 'kampung', 'forest', 'merbau', 'laut'].filter(want)) {
      const ok = await p.evaluate(a => { if (!LC.AREAS || !LC.AREAS[a]) return false; LC.game.scene.getScenes(true).forEach(s => LC.game.scene.stop(s.scene.key)); const s = LC.StoryCheckpoints.build(21); LC.StoryCheckpoints.entry(s, 20); s.minutes = 1200; s.area = a; LC.State.s = s; LC.game.scene.start('World', { area: a }); return true; }, area);
      if (!ok) { console.log('no place', area); continue; }
      await p.waitForFunction(() => { const U = LC.game.scene.getScene('UI'), W = LC.game.scene.getScene('World'); return U && U.ready && LC.game.scene.isActive('UI') && LC.game.scene.isActive('World') && !W.leaving; }); await p.waitForTimeout(1200);
      await look(area);
      if (area === 'farm') for (const page of ['openJournal', 'openMap', 'openInventory', 'openShop', 'openPause']) {
        if (!await p.evaluate(n => { const U = LC.game.scene.getScene('UI'); if (!U[n]) return false; U[n](); return true; }, page)) { console.log('no page', page); continue; }
        await p.waitForTimeout(700); await look('farm, ' + page); await p.evaluate(() => { const U = LC.game.scene.getScene('UI'); if (U.modal && U.closeModal) U.closeModal(); });
      }
    }
    if (want('5v5')) {
      await p.evaluate(() => { LC.game.scene.getScenes(true).forEach(s => LC.game.scene.stop(s.scene.key)); LC.game.scene.start('Moba', { returnTo: ['Title'] }); });
      await p.waitForFunction(() => LC.game.scene.isActive('MobaUI') && !(LC.Loading && LC.Loading.isOpen)); await p.waitForTimeout(800); await look('5v5, heroes');
      await p.evaluate(() => { const w = LC.game.scene.getScene('Moba'); w.ui.prepare(); LC.MobaBadges.begin(); w.startMatch(['tuah', 'badang', 'damit', 'bongsu', 'belalang', 'semaun', 'kesuma', 'lampai', 'naga', 'tanggang'].map((kind, i) => ({ kind, bot: i > 0, name: kind, job: ['top', 'mid', 'bot', 'mid', 'top'][i % 5], spell: 'langkah', team: i < 5 ? 0 : 1 })), 231, 'normal', null, [{ bot: true }, { bot: true }]); w.ui.layout(); });
      await p.waitForTimeout(9000); await look('5v5, match');
    }
    check(errs.length === 0, size.width + ' no errors ' + errs.slice(0, 3).join(' | '));
    await c.close();
  }
  await b.close(); console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
