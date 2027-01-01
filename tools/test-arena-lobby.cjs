// Run with Playwright on NODE_PATH. The real game runs in Edge. Only the PeerJS transport is local.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const file = pathToFileURL(resolve(process.argv[2] || 'index.html')).href;

function localPeers() {
  const peers = new Map();
  class Wire {
    on(key, fn) { (this.listeners ??= {})[key] = fn; }
    emit(key, data) { this.listeners?.[key]?.(data); }
    send(data) { const copy = structuredClone(data); queueMicrotask(() => this.other.emit('data', copy)); }
    close() {
      if (!this.open) return;
      this.open = this.other.open = false;
      this.emit('close'); this.other.emit('close');
    }
  }
  window.Peer = class extends Wire {
    constructor(id) {
      super();
      this.id = id;
      peers.set(id, this);
      setTimeout(() => this.emit('open', id), 30);
    }
    connect(id) {
      const host = peers.get(id), guestEnd = new Wire(), hostEnd = new Wire();
      if (!host) {
        setTimeout(() => this.emit('error', { type: 'peer-unavailable' }), 50);
        return guestEnd;
      }
      hostEnd.other = this.channel = guestEnd;
      guestEnd.other = host.channel = hostEnd;
      hostEnd.open = guestEnd.open = true;
      queueMicrotask(() => { host.emit('connection', hostEnd); guestEnd.emit('open'); });
      return guestEnd;
    }
    destroy() { peers.delete(this.id); this.channel?.close(); }
  };
}

async function check(browser, phone) {
  const page = await browser.newPage({ viewport: phone ? { width: 740, height: 360 } : { width: 1366, height: 768 },
    hasTouch: phone, isMobile: phone, reducedMotion: phone ? 'reduce' : 'no-preference' });
  const errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.error(e.stack); });
  page.setDefaultTimeout(9000);
  const field = id => page.locator('#arena-lobby [data-field="' + id + '"]');
  const press = id => phone ? field(id).tap() : field(id).click();
  async function expect(...sounds) {
    if (sounds.length) await page.waitForFunction(n => heard.length >= n, sounds.length);
    await page.waitForTimeout(135);
    assert.deepEqual(await page.evaluate(() => heard.splice(0)), sounds);
  }
  async function fits() {
    const issues = await page.evaluate(() => {
      const c = document.querySelector('#arena-lobby .card:not([hidden])');
      const buttons = [...c.querySelectorAll('button,input,select')].filter(n => n.offsetHeight);
      const bad = buttons.filter(n => n.offsetHeight < 44 || n.scrollWidth > n.clientWidth + 1 && n.tagName === 'BUTTON');
      if (c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1) bad.push(c);
      return bad.map(n => [innerWidth, innerHeight, n.dataset.field, n.clientHeight, n.scrollHeight]);
    });
    assert.deepEqual(issues, []);
  }
  async function enter() {
    await page.waitForFunction(() => LC.game.scene.isActive('Title') && !scene('Title').starting);
    await page.evaluate(() => { scene('Title').chooseMode('duel'); scene('Title').playMode(); });
    await page.waitForFunction(() => LC.ArenaLobby.isOpen && !LC.Loading.isOpen);
    await expect('arenaGate', 'loadDone');
  }
  await page.goto(file, { timeout: 60000 });
  await page.waitForFunction(() => window.LC?.game?.scene.isActive('Title'), null, { timeout: 30000 });
  await page.evaluate(localPeers);
  await page.evaluate(() => {
    window.scene = id => LC.game.scene.getScene(id);
    window.heard = [];
    window.silent = [];
    const A = LC.Audio, play = A.sfx;
    let starts = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) { starts++; return start.apply(this, args); };
    A.sfx = (id, gain) => {
      const prev = starts;
      play(id, gain);
      if (!/^(arena(Gate|Five|Duel|Wait|Equip|Prepare|Ready|Gong|Win|Loss|Draw|Warn|Back)|loadDone)$/.test(id)) return;
      if (prev !== starts) heard.push(id);
      else silent.push(id);
    };
  });
  await page.keyboard.press('Shift');
  await enter();
  await fits();
  await field('name').fill('Padi');
  await press('mode-moba'); await expect('arenaFive');
  assert.equal(await field('five-name').inputValue(), 'Padi');
  await fits();
  await press('mode-moba'); await expect();
  if (phone) {
    for (const [width, height] of [[640, 320], [568, 320], [844, 390], [740, 360]]) {
      await page.setViewportSize({ width, height }); await fits();
    }
    await page.evaluate(() => LC.Audio.setVolume('sfx', 0));
    await press('mode-duel'); await expect();
    assert.deepEqual(await page.evaluate(() => silent.splice(0)), ['arenaDuel']);
    await page.evaluate(() => LC.Audio.setVolume('sfx', 1));
    await press('ai'); await expect('arenaPrepare'); await fits();
    await press('start-now'); await expect('arenaGong');
    assert.equal(await page.evaluate(() => scene('Arena').hud.visible), true);
    await page.evaluate(() => scene('Arena').leaveMatch()); await expect('arenaBack');
  } else {
    await field('five-code').press('Enter'); await expect('arenaWarn');
    await field('mode-duel').press('Space'); await expect('arenaDuel');
    assert.equal(await field('status').innerText(), '');
    await field('code').fill('abcde');
    await field('code').press('Enter'); await expect('arenaWait', 'arenaWarn');
    assert.equal(await field('ai').isEnabled(), true);
    await press('ai'); await expect('arenaPrepare'); await fits();
    await field('weapon').selectOption('arena_bow'); await expect('arenaEquip');
    await press('leave'); await expect('arenaBack');
    assert.equal(await page.evaluate(() => scene('Arena').overlay.visible && scene('Arena').hud.visible), true);
    await page.keyboard.press('Escape'); await expect('arenaReady');
    assert.equal(await field('weapon').inputValue(), 'arena_bow');
    await press('leave'); await expect('arenaBack');
    await page.evaluate(() => scene('Arena').cancel.emit('pointerdown')); await expect('arenaReady');
    for (const [winner, result] of [[0, 'arenaWin'], [1, 'arenaLoss'], [null, 'arenaDraw']]) {
      await press('start-now'); await expect('arenaGong');
      await page.evaluate(w => LC.Arena.finish(scene('Arena').room.state, w, 'knockout'), winner);
      await expect(result);
      await page.evaluate(() => scene('Arena').retry.emit('pointerdown')); await expect('arenaPrepare');
    }
    await page.evaluate(() => scene('Arena').leaveMatch()); await expect('arenaBack');
    await enter();
    await press('host'); await expect('arenaWait', 'arenaReady');
    await page.evaluate(() => {
      window.guest = LC.openArenaRoom('guest', scene('Arena').waitCode, LC.Arena.profile({ name: 'Rice' }),
        { start() {}, error(msg) { throw Error(msg); } });
    });
    await expect('arenaPrepare');
    await page.evaluate(() => guest.startNow(guest.state.players[1])); await expect('arenaReady');
    await press('start-now'); await expect('arenaGong');
    await page.evaluate(() => LC.Arena.finish(scene('Arena').room.state, 0, 'knockout'));
    await expect('arenaWin');
    await page.evaluate(() => guest.tryAgain()); await expect('arenaReady');
    await page.evaluate(() => scene('Arena').retry.emit('pointerdown')); await expect('arenaPrepare');
    await press('start-now'); await expect('arenaWait');
    await page.evaluate(() => guest.close()); await expect('arenaWarn');
    await page.keyboard.press('Escape'); await expect('arenaBack');
    await enter();
    await press('mode-moba'); await expect('arenaFive');
    await press('five-bots');
    await page.waitForFunction(() => LC.game.scene.isActive('MobaUI') && !LC.Loading.isOpen, null, { timeout: 60000 });
    await expect('arenaGate', 'loadDone');
    await page.evaluate(() => scene('Moba').leave()); await expect('arenaBack');
    await enter();
    await press('mode-moba'); await expect('arenaFive');
    await press('five-host');
    await page.waitForFunction(() => LC.game.scene.isActive('MobaUI') && !LC.Loading.isOpen, null, { timeout: 60000 });
    await expect('arenaWait', 'arenaReady', 'loadDone');
    await page.evaluate(() => scene('Moba').leave()); await expect('arenaBack');
  }
  assert.deepEqual(await page.evaluate(() => silent), []);
  assert.deepEqual(errors, []);
  await page.close();
  console.log((phone ? 'Touch' : 'PC') + ' arena layout, transitions and sound passed');
}

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', args: ['--allow-file-access-from-files', '--disable-webgl'] });
  try { await check(browser, false); await check(browser, true); }
  finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
