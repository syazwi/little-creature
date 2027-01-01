/* The camera and its land live underneath Title. All coordinates inside a place are village pixels. */
(function (LC) {
  'use strict';
  var land = LC.HomeLand, art = LC.MobaArt, S = 4 / 3;
  var points = { story: [650, 900], moba: [1300, 480], duel: [1950, 900] };
  function blend(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return (1 - Math.cos(Math.PI * t)) * 0.5; }
  function reduced() { return LC.HitFeel.reducedMotion(); }
  function low() { return LC.Display.quality === 'low'; }
  function cache(scene, key, paint) {
    key = 'sky_' + key;
    if (!scene.textures.exists(key)) scene.textures.addCanvas(key, paint());
    return key;
  }
  function put(p, key, x, y, scale) {
    var im = p.root.scene.add.image(x, y, key).setOrigin(0.5, 1).setScale(scale || 1);
    p.root.add(im); return im;
  }
  function lamp(p, x, y, size, color, opacity) {
    var im = put(p, 'glow', x, y, size).setOrigin(0.5).setAlpha(opacity).setTint(color).setBlendMode(Phaser.BlendModes.ADD);
    p.lights.push({ im: im, a: opacity }); return im;
  }
  function tree(p, key, x, y, flip) {
    var im = put(p, key, x, y).setFlipX(!!flip); p.plants.push(im);
  }
  function path(lane, t) {
    var u = Math.max(0, Math.min(0.9999, t)) * (lane.length - 1), i = Math.floor(u);
    return [blend(lane[i][0], lane[i+1][0], u-i), blend(lane[i][1], lane[i+1][1], u-i)];
  }
  LC.HomeSkyScene = class extends Phaser.Scene {
    constructor() { super('HomeSky'); }
    create(data) {
      var t = data.title;
      this.title = t; this.elapsed = 0; this.lastWind = -2000;
      this.places = {}; this.clouds = []; this.jobs = []; this.move = null;
      this.cameras.main.setRoundPixels(false).setBackgroundColor('#172736');
      var tile = cache(this, 'forest', land.forest);
      for (var x = 0; x < 2600; x += 512) for (var y = 0; y < 1400; y += 512)
        this.add.image(x, y, tile).setOrigin(0).setScale(2);
      for (let j = 0; j < 4; j++) {
        var water = cache(this, 'water' + j, () => land.water(j * 350));
        for (var cx of [808, 1610]) this.add.image(cx, j * 350, water).setOrigin(0.5, 0).setScale(2);
      }
      this.river = LC.HomeWater ? LC.HomeWater.start(this, 2600, 1400, land.wet) : null;   // over the painted river, under the places
      for (var i = 0; i < 68; i++) {
        x = (113 + i * 347) % 2600; y = (31 + i * 287) % 1400;
        if (Math.abs(land.bank(y,0)-x)<96 || Math.abs(land.bank(y,1)-x)<96) continue;
        this.add.image(x, y, i % 4 ? 'palm' : 'banana').setScale(1.2 + i % 5 * 0.15).setTint(0x64767c).setFlipX(i % 2);
      }
      var key = cache(this, 'cloud', land.cloud);
      for (i = 0; i < 9; i++) {
        this.clouds.push({ im: this.add.image(0,0,key).setDepth(4), shadow: this.add.image(0,0,key).setTint(0x172039).setDepth(2) });
      }
      this.bird = this.add.graphics().setDepth(3);
      this.fade = this.add.rectangle(0, 0, 3000, 2000, 0x161e31).setDepth(6).setAlpha(0);
      this.show(t.menuMode);
      for (var name of Object.keys(points)) if (name !== this.mode) this.jobs.push({ name: name, work: this.paint(name) });
      this.events.once('shutdown', () => { this.releaseFighter(); this.title = null; this.jobs = []; });
    }
    // Paint the first place before the first render. The other two get short turns between renders.
    *paint(name) {
      var pos = points[name], root = this.add.container(pos[0], pos[1]).setDepth(1).setScale(S).setVisible(false);
      var p = this.places[name] = { name: name, root: root, lights: [], plants: [], ready: false, time: 0 };
      root.add(this.add.image(0, 0, cache(this, 'floor_' + name + (this.river ? '_open' : ''), () => land.floor(this, name, !!this.river))));
      yield;
      if (name === 'story') this.farm(p);
      if (name === 'moba') yield* this.field(p);
      if (name === 'duel') this.court(p);
      if (name !== 'moba') {
        root.add(this.add.ellipse(p.x, p.y, 17, 5, 0x1b182d, 0.52));
        p.hero = put(p, 'pl_down_0', p.x, p.y, 1.25);
        this.title.showAvatar(p.hero, LC.Avatar.saved());
      }
      p.dust = this.add.graphics(); root.add(p.dust);
      p.ready = true; root.setVisible(true);
    }
    buildNext() {
      var from = performance.now(), jobs = this.jobs;
      while (jobs.length && performance.now() - from < 7) {
        if (jobs[0].work.next().done) jobs.shift();
      }
    }
    farm(p) {
      p.x = -18; p.y = 32;
      tree(p, 'palm_f', -103, -9, true);
      tree(p, 'palm', 73, -35);
      put(p, 'house', -41, 1);
      put(p, 'spirit_house', 23, -9);
      put(p, 'torch_on', 51, -5);
      put(p, 'well', -87, 20);
      lamp(p, -42, -20, 0.76, 0xffad51, 0.42); lamp(p, 51, -30, 0.74, 0xff9a35, 0.6);
      for (var wx of [-63, -19]) lamp(p, wx, -45, 0.44, 0xffb837, 0.72);
      tree(p, 'banana', -88, 61);
      tree(p, 'palm', 93, 63);
      for (var i = 0; i < 4; i++) for (var r = 0; r < 2; r++)
        tree(p, 'crop_' + ['padi','jagung','cili','tembikai'][i] + '_3', 24 + 16 * i, 26 + 16 * r);
      for (var q of [[-106,32],[70,-13],[91,61],[-38,64],[51,72],[-109,-36]]) put(p,'bush',q[0],q[1]);
      put(p,'rock',-22,62); put(p,'rock',-66,46);
      p.chicks = [put(p,'chicken_0',-51,36), put(p,'chicken_0',-29,51)];
      p.halo = lamp(p, 23, -26, 0.62, 0xffd697, 0.46);
      p.pelita = put(p, this.title.pelitaTex(this.title.card ? this.title.card.pelita.stage : 2), 23, -15);
      p.fireflies = LC.Art.houseFireflies(this, p.root, 23, -9);
    }
    *field(p) {
      p.x = 0; p.y = 18; p.units = []; p.shots = this.add.graphics(); p.root.add(p.shots);
      var walk = LC.MobaLaskar.moves('spear').walk;
      for (let team = 0; team < 2; team++) {
        var sign = team ? 1 : -1, ink = team ? 0xff7951 : 0x54f3ec;
        for (var tier of ['core','outer']) {
          var key = cache(this, tier + team, () => art.drawTower(team, tier, 0));
          if (tier === 'core') {
            put(p,key,sign*152,13,0.71);
            lamp(p,sign*152,-29,1.5,ink,0.6);
          } else {
            for (var lane of land.lanes) put(p,key,sign*93,lane[2][1]+4,0.49);
          }
          yield;
        }
        var frames = [];
        for (let i = 0; i < walk.length; i++) {
          frames.push(cache(this, 'spear' + team + i, () => LC.MobaLaskar.picture('spear', team, walk[i])));
          yield;
        }
        for (var n = 0; n < 3; n++) for (var j = 0; j < 2; j++) {
          var im = put(p, frames[0], sign * (48 + j*14), land.lanes[n][2][1], 0.82).setFlipX(!!team);
          p.units.push({ im: im, path: land.lanes[n], team: team, offset: n * 0.26 + j * 0.105, frames: frames });
        }
      }
      tree(p,'palm',-178,63); tree(p,'palm_f',172,61);
      this.fighter(p);
    }
    releaseFighter() {
      var p = this.places && this.places.moba;
      if (!p || !p.actor) return;
      p.actor.destroy(); p.actor = null; p.attack = null; p.hero = null;
      // The battle discards its aura sheets. Drop our references before it can do so.
      for (var key of p.frames) if (this.textures.exists(key)) this.textures.remove(key);
      if (p.aura && this.textures.exists(p.aura.key)) this.textures.remove(p.aura.key);
      p.aura = null; p.action = null;
    }
    fighter(p) {
      this.releaseFighter();
      var store = LC.MobaStore.load(), mix = store.role === 'own' && store.own, kind = store.hero;
      var cat = LC.MobaRise.cat({ kind: kind, mix: mix }), style = store.aura, lightning = art.lightning;
      p.actor = this.add.container(p.x, p.y); p.root.add(p.actor);
      p.style = style; p.actor.add(this.add.ellipse(0,0,39,12,0x261831,0.54).setStrokeStyle(1,0xffe1a6));
      p.pictures = (act) => {
        var w = art.wira;
        var frames = mix ? w.poses[mix.weapon][act].map(pose => w.paint(mix.weapon, mix.look, pose)) : art.actorFrames(kind, act);
        return frames.map((c,i) => cache(this, 'champ_' + act + i, () => c));
      };
      p.frames = p.pictures('stand'); p.stand = p.frames.slice();
      var look = mix ? 'wira' : kind, head = LC.MobaRise.head(look);
      if (style !== 'crown') {
        p.sheet = t => LC.MobaRise.sheet(this,style,cat,2,look,t,reduced());
        var a = p.aura = p.sheet(0);
        p.back = this.add.image(0,0,a.key,'back0').setOrigin(0.5,a.foot);
        p.front = this.add.image(0,0,a.key,'front0').setOrigin(0.5,a.foot);
        p.actor.add(p.back);
      }
      p.hero = this.add.image(0,0,p.frames[0]).setOrigin(0.5, mix ? art.wira.foot : art.tools.floor / art.tools.h);
      p.actor.add(p.hero);
      if (style === 'crown') {
        var inks = lightning.inks(cat);
        p.crown = this.add.image(head[0],-head[1],cache(this,'crown_' + cat, () => lightning.crown(2,inks))).setOrigin(0.5,1);
        p.actor.add(p.crown); p.bolts = [];
        for (let i = 0; i < 2; i++) {
          var bolt = this.add.image(i ? 19 : -19,-14,cache(this,'bolt_' + cat + i, () => lightning.bolt(i,inks))).setFlipX(i === 1);
          p.bolts.push(bolt); p.actor.add(bolt);
        }
      } else p.actor.add(p.front);
    }
    court(p) {
      p.x = 0; p.y = 24; p.crowd = [];
      for (var j = 0; j < 3; j++) for (var i = 0; i < 19; i++) {
        var x = (i - 9) * 14 + j % 2 * 5;
        if (Math.abs(Math.abs(x)-99) < 8) continue;
        var key = 'arena_villager_' + (i * 3 + j * 5) % LC.Art.arenaSpectators + '_';
        var y = -56 + j * 13;
        p.crowd.push({ im: put(p, key+'0', x,y,0.89 + j * 0.07).setFlipX(i%3===0), key: key, y: y });
      }
      for (var dir of [-1,1]) {
        tree(p,'palm',dir*171,-19,dir<0);
        for (var loc of [[134,-16],[157,37],[101,69]]) {
          put(p,'torch_on',dir*loc[0],loc[1],1.25);
          lamp(p,dir*loc[0],loc[1]-32,1.65,0xff8b3f,0.88);
        }
      }
    }
    wear(id) {
      for (var name of ['story','duel']) {
        var p = this.places[name];
        if (p && p.hero) { p.action = null; this.title.showAvatar(p.hero, id); }
      }
    }
    tap(pointer) {
      var p = this.places[this.mode];
      if (!p || !p.ready || !p.hero || p.action) return;
      var pos = this.cameras.main.getWorldPoint(pointer.x,pointer.y);
      if (Math.abs(pos.x-p.root.x-p.x*S) > 36 || Math.abs(pos.y-p.root.y-(p.y-15)*S) > 40) return;
      if (p.name === 'moba') {
        if (!p.attack) { p.attack = p.pictures('attack'); p.frames.push(...p.attack); }
        p.action = p.attack;
      } else {
        var look = LC.Avatar.saved();
        LC.silatArt(this,look);
        p.action = ['kuda','tepis','tumbuk','tendang','tendang','kuda'].map(id => 'silat_' + LC.Art.plKey(look) + '_' + id);
      }
      p.begin = p.time; LC.Audio.tap();
    }
    place(mode) {
      var G = this.title.geo, q = points[mode];
      return { x: q[0], y: q[1], offset: mode === 'story' ? 1 : 0, z: Math.min(1.5, Math.max(1, (G.cards - G.top - 6) / (S * 179))) };
    }
    show(mode) {
      this.mode = mode;
      if (!this.places[mode]?.ready) {
        var at = this.jobs.findIndex(j => j.name === mode);
        var work = at < 0 ? this.paint(mode) : this.jobs.splice(at,1)[0].work;
        while (!work.next().done) { /* the initial view needs to be complete before the first render */ }
      }
      this.move = null; this.view = this.place(mode); this.orbit = 0;
      this.position(0);
    }
    flyTo(mode) {
      if (this.mode === mode) return;
      if (!reduced() && this.elapsed - this.lastWind >= 920) { LC.Audio.sfx('wind',0.42); this.lastWind = this.elapsed; }
      this.travel(mode,'fly',1000);
    }
    dive(mode, then) { this.travel(mode,'dive',450,then); }
    climb(mode) {
      this.wear(LC.Avatar.saved());
      var p = this.places.moba;
      if (p && p.ready && !p.actor) this.fighter(p);
      this.view = this.place(mode); if (!reduced()) this.view.z = 4;
      this.travel(mode,'climb',600);
    }
    travel(mode, kind, ms, then) {
      this.mode = mode;
      var idx = this.jobs.findIndex(j => j.name === mode);
      if (idx > 0) this.jobs.unshift(this.jobs.splice(idx,1)[0]);
      this.move = { kind: kind, from: this.view, time: 0, ms: reduced() ? 200 : ms, then: then, fade: reduced() };
    }
    position(flight) {
      var cam = this.cameras.main, v = this.view, G = this.title.geo, z = v.z;
      var focusX = blend((G.L+G.R)/2, G.cx, v.offset), focusY = (G.top + G.cards)/2;
      var cx = v.x + (cam.width/2-focusX)/z, cy = v.y + (cam.height/2-focusY)/z;
      var hw = cam.width/2/z, hh = cam.height/2/z;
      cx = Math.max(hw, Math.min(2600-hw,cx)); cy = Math.max(hh, Math.min(1400-hh,cy));
      cam.setZoom(z).centerOn(Math.round(cx*z)/z, Math.round(cy*z)/z);
      this.fade.setPosition(cx,cy);
      var clock = reduced() ? 0 : this.elapsed / 1000;
      for (var i = 0; i < this.clouds.length; i++) {
        var c = this.clouds[i], f = (clock * 0.021 + i * 0.283 + cx * 0.00065) % 1;
        var x = cx + (0.5 - f) * (hw*2 + 630), y = cy + (i%2 ? 1 : -1) * (hh * (1 - flight) + 20 + (i % 4)*32);
        var k = Math.max(0,flight) * 0.83 + 0.17, sc = 1.8 + i%3 * 0.78;
        var visible = Math.abs(x-cx) < hw + 94*sc && Math.abs(y-cy) < hh + 42*sc;
        c.im.setVisible(visible); c.shadow.setVisible(visible && !low());
        if (visible) {
          c.im.setPosition(x,y).setScale(sc).setAlpha(k*0.89);
          if (!low()) c.shadow.setPosition(x+38,y+45).setScale(sc).setAlpha(k*0.4);
        }
      }
      var g = this.bird.clear();
      if (flight > 0) {
        var bx = v.x + (this.move.time/this.move.ms-0.5)*450, by = v.y - 44*flight;
        g.fillStyle(0x111328,0.52*flight).fillTriangle(bx-36,by-7,bx-12,by-11,bx+6,by+3)
          .fillTriangle(bx+36,by-7,bx+12,by-11,bx-6,by+3).fillEllipse(bx,by,8,16);
      }
    }
    cameraStep(dt) {
      // Story fades for another 150 ms after the dive. Keep the camera down until the scene ends.
      if (!this.move && this.title.starting) return;
      var m = this.move, dest = this.place(this.mode), flight = 0, alpha = 0;
      if (m) {
        m.time = Math.min(m.ms, m.time + dt);
        var t = m.time / m.ms, u = ease(t);
        if (m.fade) {
          if (t >= 0.5) this.view = dest;
          alpha = m.kind === 'dive' ? u : m.kind === 'climb' ? 1-u : Math.sin(Math.PI*t);
        } else {
          if (m.kind === 'fly') flight = Math.sin(Math.PI*t);
          this.view = { x: blend(m.from.x,dest.x,u), y: blend(m.from.y,dest.y,u), offset: blend(m.from.offset,dest.offset,u),
            z: blend(blend(m.from.z,m.kind === 'dive' ? 4 : dest.z,u),1,flight*flight) };
        }
        if (!this.places[this.mode]?.ready) alpha = Math.max(alpha, Math.min(1,t*3));
        if (t === 1 && this.places[this.mode]?.ready) {
          this.move = null; this.orbit = 0;
          if (m.then) m.then();
        }
      } else {
        if (!reduced()) {
          this.orbit += dt * Math.PI / 12000;
          dest.x += 14*Math.sin(this.orbit); dest.y += 8*Math.cos(this.orbit)*Math.min(1,this.orbit);
        }
        this.view = dest;
      }
      this.fade.setAlpha(alpha);
      this.position(flight < 1e-5 ? 0 : flight);
    }
    animate(p, dt) {
      var t = p.time += dt, s = t / 1000, calm = reduced(), g = p.dust.clear(), i;
      if (p.action) {
        var frame = Math.floor((t-p.begin) * p.action.length / 650);
        if (frame < p.action.length) p.hero.setTexture(p.action[frame]);
        else { p.action = null; if (!p.stand) this.title.showAvatar(p.hero,LC.Avatar.saved()); }
      }
      if (t >= (p.nextWind || 0)) {
        p.nextWind = t + 80;
        p.plants.forEach(im => im.setAngle(calm ? 0 : LC.Wind.wave(im.x,im.y,s) * (im.height > 40 ? 0.8 : 2)));
      }
      p.lights.forEach((l,i) => l.im.setAlpha(low() || calm ? l.a : l.a*(0.86+0.12*Math.sin(s*(p.name === 'moba' ? 2 : 8)+i)+0.05*Math.sin(13*s))));
      if (p.name === 'story') {
        p.chicks.forEach((im,i) => {
          var f = s * 0.75 + 3.8*i, dx = Math.sin(f);
          im.setTexture('chicken_' + (Math.abs(dx)>0.85 ? 1 : Math.floor(s*6)%2*2)).setFlipX(Math.cos(f)<0);
          if (!calm) im.setPosition((i ? -29 : -51)+dx*12, (i ? 52 : 36)+3*Math.cos(f)+Math.abs(Math.sin(7*s)));
        });
        p.fireflies(t, 0);
        p.pelita.y = calm ? -15 : -15 + 1.5*Math.sin(s*2); p.halo.y = p.pelita.y-11;
        for (i = 0; i < LC.Display.effectCount(10); i++) {
          var a = (s*0.31 + i*0.27)%1;
          g.fillStyle(0xffeddb,0.24*(1-a)).fillCircle(-62 + a*14,-65-a*34,2+a*5);
          g.fillStyle(0xffdd92,0.47).fillRect(112+5*Math.sin(s+i*23), -45+i*9%98, 3,1);
        }
      } else if (p.name === 'moba') {
        if (!p.action) p.hero.setTexture(p.stand[calm ? 0 : Math.floor(s*5)%p.stand.length]);
        if (p.aura) {
          var f = p.sheet(t).f;
          p.back.setFrame('back'+f); p.front.setFrame('front'+f);
        } else {
          p.bolts.forEach((b,i) => b.setAlpha(calm || low() ? 0.65 : 0.56+0.43*Math.sin(i*3+s*6)));
        }
        for (var u of p.units) {
          var r = ((calm ? 0 : s)*0.075 + u.offset) % 1, a = 0.04 + r*0.385, q = path(u.path,u.team ? 1-a : a);
          u.im.setPosition(q[0],q[1]+3).setAlpha(Math.min(1,r*13,(1-r)*13));
          u.im.setTexture(u.frames[calm ? 0 : Math.floor(s*9+u.offset*10)%u.frames.length]);
        }
        p.shots.clear();
        if (!calm && s%3.3<0.68) {
          var side = Math.floor(s/3.3)%2 ? 1 : -1, frac = s%3.3/0.68, y = land.lanes[Math.floor(s/3.3)%3][2][1];
          var sx = side*(93-frac*58), sy = y-26+frac*26-14*Math.sin(frac*Math.PI);
          p.shots.lineStyle(2,side>0?0xff7b4e:0x66fce6,0.7).lineBetween(sx+side*7,sy-4,sx,sy).fillStyle(0xffedb8).fillCircle(sx,sy,2);
        }
      } else if (!calm && t >= (p.nextCheer || 0)) {
        p.nextCheer = t+160;
        p.crowd.forEach((fan,n) => {
          var pose = (n*7+Math.floor(t/320))%17;
          pose = pose<4 ? pose : 0;
          if (fan.pose !== pose) { fan.im.setTexture(fan.key+pose).setY(fan.y-(pose===2?2:0)); fan.pose=pose; }
        });
      }
      if (calm) return;
      for (i=0; i<LC.Display.effectCount(30); i++) {
        var ph = i*21.137, x = ((s*8+ph*9)%400)-200, y = Math.sin(ph)*87 + Math.cos(s+i)*5;
        if (i%4===0) g.fillStyle(i%8 ? 0x92ba65:0xdfac61,0.84).fillRect(x,y,3,1.5);
        else if (p.name==='story') {
          if (i%3) g.fillStyle(0xffcfaa,0.84).fillRect(x,((s*13+ph)%180)-90,2,1);
          else {
            var bright = 0.53+0.45*Math.sin(2*s+i);
            g.fillStyle(0xffdd69,bright*0.19).fillCircle(x,y,3.5).fillStyle(0xfff39b,bright).fillRect(x,y,1.5,1.5);
          }
        } else if (p.name==='duel') g.fillStyle(0xffcb8a,0.53).fillRect(x*0.68,15+y*0.46,1.7,0.8);
        else g.fillStyle(i%2?0xffac59:0xffdb82,0.73).fillRect(x,80-((s*15+ph)%160),1,2);
      }
    }
    update(time, delta) {
      var dt = Math.min(delta,80);
      this.elapsed += dt;
      if (this.jobs.length) this.buildNext();
      this.cameraStep(dt);
      if (this.river && !this.river.off) LC.HomeWater.run(this, this.river, this.elapsed / 1000, reduced());
      for (var p of Object.values(this.places)) {
        if (!p.ready) continue;
        var on = Math.abs(p.root.x-this.view.x) < 312 + this.scale.width/2/this.view.z && Math.abs(p.root.y-this.view.y) < 190 + this.scale.height/2/this.view.z;
        p.root.setVisible(on);
        if (on && p.name === this.mode && p.hero) this.animate(p,dt);
      }
    }
  };
})(window.LC);
