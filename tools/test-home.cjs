// Home in a real Chromium page. Set NODE_PATH to Playwright. HOME_WEBGL=1 also checks texture lifetimes in WebGL.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const file = pathToFileURL(resolve(process.argv[2] || 'index.html')).href;
let count = 0;
function check(ok, name) { assert.ok(ok, name); count++; }
(async () => {
  const b = await chromium.launch({ channel: 'msedge', args: ['--allow-file-access-from-files',
    process.env.HOME_WEBGL ? '--enable-unsafe-swiftshader' : '--disable-webgl'] });
  const errors = [];
  try {
    let p;
    async function page(width, height, touch = false) {
      if (p) await p.close();
      p = await b.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
      p.on('pageerror', e => { if (errors.length < 3) { errors.push(e); console.error(e.stack); } });
      await p.addInitScript(() => {
        window.scene = k => LC.game.scene.getScene(k);
        window.boxes = () => {
          const t = scene('Title'), result = [], r = LC.game.canvas.getBoundingClientRect(), k = r.height / t.scale.height;
          function walk(box) {
            for (const child of box.list) {
              if (!child.visible) continue;
              if (child.list) walk(child);
              if (!child.input || !child.input.enabled || !child.name) continue;
              const m = child.getWorldTransformMatrix();
              const x = m.tx - child.width * child.originX, y = m.ty - child.height * child.originY;
              if (x + child.width < 0 || x > t.scale.width) continue;
              result.push({ id: child.name, x: r.left + x*k, y: r.top + y*k, w: child.width*k, h: child.height*k });
            }
          }
          walk(t.lobby); return result;
        };
      });
      await p.goto(file);
      await ready();
    }
    async function ready() {
      await p.waitForFunction(() => window.LC?.game?.scene.isActive('HomeSky') && scene('HomeSky').jobs?.length === 0 && scene('Title').playZone?.active, null, { timeout: 35000 });
      await p.evaluate(() => document.fonts.ready);
    }
    async function click(id) {
      const z = await p.evaluate(id => boxes().find(z => z.id === id), id);
      assert.ok(z, 'Missing button ' + id);
      const x=z.x+z.w/2, y=z.y+z.h/2;
      if (await p.evaluate(() => scene('Title').touch)) await p.touchscreen.tap(x,y);
      else await p.mouse.click(x,y);
    }
    async function at(mode) {
      await p.waitForFunction(() => !scene('HomeSky').move && !scene('Title').starting && scene('Title').sys.isActive(), null, {timeout: 5000});
      const [m,x,y,z] = await p.evaluate(() => {
        const s = scene('HomeSky'), c = s.cameras.main;
        return [s.mode,c.midPoint.x,c.midPoint.y,c.zoom];
      });
      const [a,b] = { story:[650,900], moba:[1300,480], duel:[1950,900] }[mode];
      check(m === mode && Math.abs(x-a)<141 && Math.abs(y-b)<160 && z>=1 && z<=1.51, 'Camera for '+mode+' got '+[m,x,y,z]);
    }
    async function tapHero() {
      const { x, y, touch } = await p.evaluate(() => {
        const t = scene('Title'), s = t.sky, place = s.places[s.mode];
        const cam = s.cameras.main, rect = LC.game.canvas.getBoundingClientRect();
        const k = rect.height / t.geo.H;
        const px = place.root.x + place.x * place.root.scaleX, py = place.root.y + (place.y-14) * place.root.scaleY;
        return { x: rect.left+(px-cam.worldView.x)*cam.zoom*k, y: rect.top+(py-cam.worldView.y)*cam.zoom*k, touch: t.touch };
      });
      if (touch) await p.touchscreen.tap(x,y); else await p.mouse.click(x,y);
      await p.waitForFunction(() => {
        const s = scene('HomeSky');
        return s.places[s.mode].action?.length>0;
      }, null, { timeout: 2200 });
      check(await p.evaluate(()=>!scene('Title').starting),'Tap plays a move without starting a game');
    }
    async function layout(mobile) {
      const list = await p.evaluate(() => boxes());
      const {width,height} = p.viewportSize();
      for (const [i,z] of list.entries()) {
        if (mobile) check(Math.min(z.w,z.h)>=48, z.id+' too small '+z.w+' x '+z.h);
        check(z.x>=-1 && z.y>=-1 && z.x+z.w<=width+1 && z.y+z.h<=height+1, 'off screen '+JSON.stringify(z));
        for (const a of list.slice(0,i)) {
          const overlap = Math.min(z.x+z.w,a.x+a.w)-Math.max(z.x,a.x)>0.5 && Math.min(z.y+z.h,a.y+a.h)-Math.max(z.y,a.y)>0.5;
          assert.ok(!overlap, 'Overlapping buttons '+z.id+' / '+a.id);
        }
      }
      if (await p.evaluate(() => scene('Title').menuMode==='story')) check(list.filter(z=>z.id.startsWith('farm')).length===3,'All slots visible');
      if (mobile) check(await p.evaluate(() => {
        const walk = box => box.list.every(c=>!c.visible || (c.list ? walk(c) : !c.style?.fontSize || parseFloat(c.style.fontSize)>=22));
        return walk(scene('Title').lobby);
      }), '22 px phone labels');
    }
    async function resize(width,height) {
      await p.setViewportSize({width,height});
      await p.waitForFunction(() => {
        const t=scene('Title'), v=LC.viewSize();
        return t.geo.W===v.w && t.geo.H===v.h && t.sys.isActive() && t.lobby.active;
      });
      await p.waitForTimeout(160);
    }
    async function reload() { await p.reload(); await ready(); }
    async function picker() {
      await p.waitForFunction(() => LC.game.scene.isActive('MobaUI') && !LC.Loading.isOpen, null, { timeout: 60000 });
      check(await p.evaluate(() => {
        const w = scene('Moba'), ui = scene('MobaUI');
        return w.mode === 'pick' && !w.m && ui.panel === ui.drawPick && !ui.room &&
          ui.zones.filter(z => z.card).length === LC.MobaData.order.length && LC.game.scene.isSleeping('HomeSky');
      }), 'Play 5v5 waits on the hero roster before starting a bot match');
    }
    async function pickButton(key, value) {
      const point = await p.evaluate(([key, value]) => {
        const ui = scene('MobaUI'), z = ui.zones.find(z => z[key] === value);
        if (!z) return null;
        const r = LC.game.canvas.getBoundingClientRect();
        return [r.left + (z.x + z.w / 2) * r.width / ui.W, r.top + (z.y + z.h / 2) * r.height / ui.H];
      }, [key, value]);
      assert.ok(point, 'Missing picker control ' + key + ' ' + value);
      if (await p.evaluate(() => scene('Title').touch)) await p.touchscreen.tap(...point);
      else await p.mouse.click(...point);
    }
    async function chooseAndPlay(kind) {
      await pickButton('card', kind);
      await p.waitForFunction(k => scene('MobaUI').kind === k && !scene('Moba').m, kind, { timeout: 3000 });
      await pickButton('start', 1);
      await p.waitForFunction(() => scene('Moba').mode === 'play' && !LC.Loading.isOpen, null, { timeout: 30000 });
      check(await p.evaluate(k => scene('Moba').own().kind === k && LC.MobaStore.load().hero === k &&
        scene('Moba').m.heroes.filter(h => h.bot).length === 9, kind), 'Start Match uses and saves ' + kind);
      await p.evaluate(() => scene('Moba').leave());
      await at('moba');
    }
    async function launched() {
      await p.waitForFunction(() => LC.game.scene.isActive('World') && !LC.game.scene.isActive('HomeSky'));
      check(!await p.evaluate(()=>LC.game.scene.isSleeping('HomeSky')), 'Sky shut down with Title');
    }
    await page(1366,768);
    await at('story'); await layout(false); await tapHero();
    check(!await p.evaluate(()=>LC.game.textures.exists('moba')), 'No full 5v5 atlas on the home screen');
    await p.evaluate(() => {
      window.starts=0;
      scene('Moba').events.on('create',()=>starts++);
      const sky=scene('HomeSky'), dive=sky.dive.bind(sky);
      window.dives=0;
      sky.dive=(...args)=>{dives++;dive(...args);};
    });
    await click('moba'); await click('play'); await p.keyboard.press('Enter');
    await picker();
    check(await p.evaluate(()=>starts===1 && dives===1), 'Play during flight opens one picker');
    await chooseAndPlay('tuah');
    await layout(false); await tapHero();
    await p.keyboard.press('Enter'); await picker();
    check(await p.evaluate(()=>scene('MobaUI').kind === 'tuah'), 'Last hero highlighted on return');
    await p.keyboard.press('ArrowRight');
    check(await p.evaluate(()=>scene('MobaUI').kind !== 'tuah' && !scene('Moba').m), 'Keyboard can change heroes');
    await p.keyboard.press('Escape'); await at('moba');
    check(await p.evaluate(()=>LC.MobaStore.load().hero === 'tuah'), 'Back keeps the last confirmed hero');
    await click('withFriends');
    await p.waitForFunction(()=>LC.ArenaLobby.isOpen && !LC.Loading.isOpen);
    check(await p.isVisible('[data-field="five"]'),'With friends starts on the 5v5 room page');
    await p.evaluate(()=>scene('Arena').leaveMatch()); await at('moba');
    await click('duel'); await at('duel'); await tapHero(); await click('play');
    await p.waitForFunction(()=>LC.ArenaLobby.isOpen && !LC.Loading.isOpen);
    check(await p.isVisible('[data-field="duel"]'),'Duel page selected');
    await p.evaluate(()=>LC.ArenaLobby.practice());
    check(await p.evaluate(()=>!!scene('Arena').room?.solo), 'Duel practice works');
    await p.evaluate(()=>scene('Arena').leaveMatch()); await at('duel');
    await click('story'); await at('story');
    await p.keyboard.press('ArrowRight'); await at('moba');
    await p.keyboard.press('ArrowLeft'); await at('story');
    await p.evaluate(()=>{for(let n=0;n<10;n++)scene('Title').turnMode(1);});
    await at('moba'); await reload(); await at('moba');
    await click('story'); await at('story'); await click('farm2');
    await p.evaluate(()=>{window.land=scene('HomeSky').places.story.root});
    for (const [w,h] of [[1920,1080],[960,720],[960,960],[1366,768]]) {
      await resize(w,h); await at('story'); await layout(false);
      check(await p.evaluate(()=>scene('Title').farm===2 && scene('HomeSky').places.story.root===land),'Keep land and farm on resize');
    }
    if (await p.evaluate(()=>LC.canFullscreen())) {
      await click('fullscreen'); await p.waitForTimeout(300);
      check(await p.evaluate(()=>LC.isFullscreen() && scene('Title').farm===2 && scene('HomeSky').places.story.root===land),'Fullscreen keeps home');
      await click('fullscreen'); await p.waitForTimeout(250);
    }
    await p.keyboard.press('ArrowDown'); await p.waitForFunction(()=>scene('Title').farm===3);
    await p.keyboard.press('ArrowUp'); await p.waitForFunction(()=>scene('Title').farm===2);
    await click('play'); await launched();
    check(await p.evaluate(()=>LC.State.slot===2 && LC.State.s.day===1),'Empty Slot 2 starts fresh');
    await p.evaluate(()=>{LC.State.s.day=13;LC.State.save()});
    await reload(); await click('play'); await launched();
    check(await p.evaluate(()=>LC.State.slot===2 && LC.State.s.day===13),'Continue uses the saved farm');
    console.log('Hero selection, bot match, rooms, duel, camera, saves and resizing passed.');

    // Keep network boundaries local. The game handles the buttons, slots, snapshot, invite and transitions.
    for (const way of ['host','join','invite']) {
      await reload();
      await p.evaluate(()=>{
        const N=LC.Net,F=LC.Friends;
        F.panelOpen=()=>{}; F.friends=()=>[{name:'Mira',code:'ABCDEF',online:true}]; F.isOnline=()=>true;
        F.invite=(...args)=>{window.invited=args;return true};
        N.host=(name,done)=>{window.hosted=name;done('TESTA')};
        N.join=(code,name,done)=>{window.joined=code;LC.State.newGame();LC.State.s.day=9;done({world:LC.State.snapshot()})};
      });
      await click('friends'); await p.locator('#fr-name').fill('Ira');
      if (way==='invite') {
        await p.getByRole('button',{name:'Farm',exact:true}).click();
      } else {
        await p.locator('#fr-farm-door').click();
        await p.locator('#lb-name').fill('Ira');
        if (way==='join') await p.locator('#lb-code').fill('testa');
        else await p.locator('#lb-slot').selectOption('2');
        await p.locator('#lb-'+way).click();
      }
      await launched();
      if (way==='join') check(await p.evaluate(()=>joined==='TESTA' && LC.State.s.guest && LC.State.s.day===9),'Join by farm code');
      else check(await p.evaluate(()=>hosted==='Ira' && LC.State.slot===2),'Host chosen farm');
      if (way==='invite') check(await p.evaluate(()=>invited.join(',')==='ABCDEF,farm,TESTA'),'Invite friend to the selected farm');
      await p.evaluate(()=>LC.FriendsUI.open());
      check(!await p.isVisible('#fr-farm-door'),'Share button only appears on Title');
    }
    console.log('Farm host, join and invitation flows passed.');
    for (const [old,arena,expected] of [[1,'moba','moba'],[1,'duel','duel'],[2,'moba','story'],[0,'duel','story']]) {
      await p.evaluate(([mode,arena])=>{
        localStorage.removeItem('littleCreature.homeMode');
        localStorage.setItem('littleCreature.menuMode',mode); localStorage.setItem('littleCreature.arenaMode',arena);
      },[old,arena]);
      await reload(); await at(expected);
      check(await p.evaluate(()=>localStorage.getItem('littleCreature.homeMode'))===expected,'Migrate '+old+' '+arena);
    }
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.evaluate(()=>{LC.Display.setQuality('low');scene('Title').chooseMode('duel')});
    await p.waitForTimeout(320); await at('duel');
    check(await p.evaluate(()=>{
      const s=scene('HomeSky');
      return s.view.x===1950 && s.view.y===900 && s.clouds.every(c=>!c.shadow.visible) &&
        s.places.duel.lights.every(l=>l.im.alpha===l.a);
    }), 'Low and reduced motion');
    await p.evaluate(()=>{
      const s=scene('HomeSky'), p=s.places.moba, store=LC.MobaStore.load();
      for (const [i,key] of [...LC.MobaData.order,'own','lead'].entries()) {
        store.role=['own','lead'].includes(key)?key:'hero';
        if (store.role==='hero') store.hero=key;
        store.aura=LC.MobaData.rise.styleOrder[i%6]; LC.MobaStore.save(store);
        s.fighter(p); const frames=p.pictures('attack'); p.frames.push(...frames);
        if (!frames.length || !p.hero.active || p.style!==store.aura) throw Error('Hero preview '+key);
      }
      if (s.textures.exists('moba')) throw Error('Home built the match atlas');
      const textures=Object.entries(s.textures.list).filter(([k])=>/^(sky_|moba_aura_)/.test(k));
      let bytes=0;
      for (const [,tex] of textures) for(const src of tex.source) {
        bytes+=src.width*src.height*4;
        if(src.width>2048) throw Error('Texture too wide');
      }
      if(bytes>8*1024*1024) throw Error('Texture budget exceeded');
    });
    check(await p.evaluate(()=>{
      const t=scene('Title'),s=t.sky, store=LC.MobaStore.load();
      store.role='own';store.lookSame=true;store.aura='ribbon';LC.MobaStore.save(store);
      const before=s.places.moba.actor;
      t.wear(LC.Avatar.saved());
      return s.places.moba.actor!==before && s.places.moba.aura.key.includes('ribbon') && s.places.moba.hero.active;
    }), 'A saved look refreshes My Hero and its aura on the land');
    await p.evaluate(()=>{LC.game.scene.pause('Title');LC.game.scene.resume('Title')});
    await at('duel');
    await p.evaluate(()=>{LC.MobaArt.painting.heroes=()=>{throw Error('Simulated paint failure')};scene('Title').chooseMode('moba')});
    await click('play');
    await p.waitForFunction(()=>!LC.Loading.isOpen && LC.game.scene.isActive('Title') && !scene('Title').starting);
    await at('moba');
    console.log('Migration, hero previews, Low, reduced motion and recovery passed.');
    await page(844,390,true);
    const cdp=await p.context().newCDPSession(p);
    async function swipe(x,y,dx) {
      for (let i=0; i<=6; i++) {
        await cdp.send('Input.dispatchTouchEvent',{type:i===0?'touchStart':i===6?'touchEnd':'touchMove',touchPoints:i===6?[]:[{x:x+dx*i/5,y}]});
      }
    }
    for (const [width,height] of [[844,390],[740,360]]) {
      await resize(width,height); await at('story'); await layout(true); await tapHero();
      await swipe(width/2,height*0.42,-160); await at('moba'); await layout(true);
      await swipe(width/2,height*0.42,-160); await at('duel'); await layout(true);
      await swipe(width/2,height*0.42,160); await at('moba');
      await click('story'); await at('story');
      await click('news'); await swipe(width/2,height*0.5,-160); await at('story');
      await p.keyboard.press('Escape');
      await swipe(64,height-25,170);
      check(await p.evaluate(()=>scene('Title').menuMode==='story' && !!scene('Title').editor),'Swiping from a button cannot change mode');
      await p.keyboard.press('Escape');
      await click('farm3');
      check(await p.evaluate(()=>scene('Title').farm===3),'Third farm reachable by touch');
      await click('farm1');
    }
    await click('moba'); await at('moba'); await click('play'); await picker();
    await chooseAndPlay('tanggang');
    check(errors.length===0,'No browser errors');
    console.log(count+' home checks passed.');
  } finally { await b.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
