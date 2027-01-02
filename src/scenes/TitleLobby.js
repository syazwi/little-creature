/* Home controls and chapter cards over HomeSky. The release notes below are read last. */
(function (LC) {
  'use strict';
  var GOLD = 0xffd694, EDGE = 0xa47a62, INNER = 0x6b4c5a, PANEL = 0x211a2c, ROW = 0x2d2339, ROW_ON = 0x55394b;
  var MODE_KEY = 'littleCreature.homeMode', MODES = ['story','moba','duel'];
  function saveMode(mode) { try { localStorage.setItem(MODE_KEY,mode); } catch (e) { /* session only */ } }
  function readMode() {
    try {
      var saved=localStorage.getItem(MODE_KEY);
      if (MODES.includes(saved)) return saved;
      var mode=localStorage.getItem('littleCreature.menuMode')==='1' ?
        (localStorage.getItem('littleCreature.arenaMode')==='moba' ? 'moba' : 'duel') : 'story';
      saveMode(mode); return mode;
    } catch (e) { return 'story'; }
  }
  function clamp01(v) { return Math.max(0, Math.min(1, v || 0)); }
  function comma(n) { return Math.floor(n || 0).toLocaleString('en-US'); }
  function newsSeen() { try { return localStorage.getItem('littleCreature.newsSeen') === LC.NEWS.id; } catch (e) { return true; } }
  function readNews() { try { localStorage.setItem('littleCreature.newsSeen', LC.NEWS.id); } catch (e) { /* storage blocked */ } }

  // Where a farm is in the story, read from its save (chapters 1-20 are Season 1: docs/story-seasons.md)
  function storyOf(d) {
    var q = d.quests || {}, list = LC.CHAPTER_LIST || [], total = list.length + 1;
    if ((q.ch2 || 0) < 1) {
      var need = LC.LEVELS[LC.LEGEND_LEVEL - 1] || 1;
      return { n: 1, name: 'Little Creature', pct: Math.min(99, Math.floor(Math.max(0, d.ghost.bond || 0) / need * 100)), done: 0, total: total };
    }
    for (var i = 0; i < list.length; i++) {
      var ch = list[i], st = q[ch.key] || 0;
      if (st < ch.end) return { n: ch.n, name: ch.name, pct: Math.floor(st / ch.end * 100), done: i + 1, total: total };
    }
    return { n: 0, name: '', pct: 100, done: total, total: total };
  }
  // what the menu shows about a save slot, straight from storage (the farm is not loaded)
  LC.slotCard = function (n) {
    try {
      var d = LC.State.readSlot(n);
      if (!d || !d.ghost) return null;
      var q = d.quests || {}, bond = Math.max(0, d.ghost.bond || 0), lv = LC.levelFor(bond), stage = 0;
      LC.STAGES.forEach(function (s, i) { if (bond >= s.bond) stage = i; });
      var lo = LC.LEVELS[lv - 1] || 0, hi = LC.LEVELS[lv], PL = LC.PL;
      var info = LC.State.slotInfo(n);   // (the developer build shows its endless kepeng here)
      var xp = typeof q.xp === 'number' && isFinite(q.xp) ? q.xp : 0, plv = PL ? PL.levelFor(xp) : 1;
      return { n: n, day: d.day || 1, kepeng: info && info.kepeng !== undefined ? info.kepeng : d.kepeng || 0, places: Object.keys(d.visited || {}).length, savedAt: d.savedAt || 0,
        pelita: { level: lv, stage: stage, part: hi ? clamp01((bond - lo) / (hi - lo)) : 1 },
        me: { level: plv, part: PL && plv < PL.max ? clamp01((xp - PL.total(plv)) / PL.need(plv)) : 1, title: PL ? PL.title(plv) : '' },
        story: storyOf(d) };
    } catch (e) { return null; }
  };

  Object.assign(LC.TitleScene.prototype, {
    // ------------------------------------------------------------------ small pieces
    lobText: function (x, y, s, size, color, ox, oy) {
      if (this.touch) size = Math.max(22,size);
      return this.add.text(x, y, s, { fontFamily: LC.FONT, fontSize: size + 'px', color: color || '#f9e7d0', stroke: '#1a1220', strokeThickness: 3 })
        .setOrigin(ox === undefined ? 0.5 : ox, oy === undefined ? 0.5 : oy);
    },
    lobPanel: function (g, x, y, w, h, r) {   // dark plum with a copper edge, like the rest of the menus
      r = r || 12;
      g.fillStyle(0x120c1a, 0.35).fillRoundedRect(x + 3, y + 6, w, h, r);
      g.fillStyle(PANEL, 0.94).fillRoundedRect(x, y, w, h, r);
      g.lineStyle(2, EDGE, 0.9).strokeRoundedRect(x, y, w, h, r);
      g.lineStyle(1, INNER, 0.7).strokeRoundedRect(x + 4, y + 4, w - 8, h - 8, Math.max(2, r - 4));
      return g;
    },
    lobBar: function (g, x, y, w, h, part, color) {
      g.fillStyle(0x120c1a, 1).fillRoundedRect(x, y, w, h, h / 2);
      if (part > 0) g.fillStyle(color, 1).fillRoundedRect(x, y, Math.max(h, w * clamp01(part)), h, h / 2);
      return g;
    },
    lobIcon: function (x, y, key, px) {   // whole-number zoom, so the pixels stay square
      var im = this.add.image(x, y, this.textures.exists(key) ? key : 'ic_glow');
      return im.setScale(Math.max(1, Math.round(px / Math.max(im.width, im.height))));
    },
    lobFit: function (t, maxW) {   // a line too long for its place: smaller, then cut short
      if (t.width > maxW && !this.touch) t.setFontSize(16);
      var s = t.text;
      while (t.width > maxW && s.length > 4) { s = s.slice(0, -1); t.setText(s.replace(/[s·]+$/, '') + '…'); }
      return t;
    },
    lobZone: function (box, x, y, w, h, fn, over) {
      var self = this, z = this.add.zone(x, y, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
      z.on('pointerdown', function () { if (!self.starting) { LC.Audio.init(); fn(); } });
      if (over) { z.on('pointerover', function () { over(true); }); z.on('pointerout', function () { over(false); }); }
      box.add(z);
      return z;
    },

    // ------------------------------------------------------------------ the layout
    lobbyGeo: function () {
      var W = this.scale.width, H = this.scale.height, sa = LC.safeArea(), canvas = this.game.canvas.getBoundingClientRect();
      var k = Math.min(canvas.width/W, canvas.height/H) || 1;
      var G = this.geo = { W: W, H: H, L: sa.l+14, R: W-sa.r-14, T: sa.t+10, B: H-sa.b-10 };
      G.hit = this.touch ? Math.ceil(48/k)+1 : 44;
      G.head = Math.max(60,G.hit); G.top = G.T+G.head+10;
      G.tabY = G.B-Math.max(G.hit,52); G.cardH = Math.max(this.touch ? 100 : 86,G.hit);
      G.cards = G.tabY-10-G.cardH;
      G.lw = this.touch ? 0 : Math.min(242,Math.round(W*0.198));
      G.rw = Math.min(248,Math.max(196,Math.round(W*0.205)));
      G.cx = Math.round((G.L+G.lw+G.R-G.rw)/2);
      return G;
    },
    buildLobby: function (o) {
      this.menuMode = o && MODES.includes(o.mode) ? o.mode : readMode();
      this.farm = o && o.farm || LC.State.lastSlot();
      this.lobby = this.add.container(0,0).setDepth(5);
      this.lobInfo = null; this.panels = null; this.buttons = null;
      this.modeZones = {};
      // Phaser registers a new zone on its next input pass. Keep these alive across rapid choices.
      this.modeZone('withFriends', 0, 0, 1, 1, () => this.playMode(true));
    },
    refreshLobby: function () {
      if (!this.lobby || !this.lobby.active) return;
      if (this.lobInfo) this.lobInfo.destroy();
      var box = this.lobInfo = this.add.container(0,0);
      this.lobby.add(box);
      this.card = LC.slotCard(this.farm);
      var p = this.sky?.places?.story;
      if (p?.pelita?.active) p.pelita.setTexture(this.pelitaTex(this.card ? this.card.pelita.stage : 2));
      this.header(box);
      this.panels = []; this.storyPanels(box);
      this.buildTabs(box);
      this.buttons = null;
      this.renderMode(false);
    },
    pelitaTex: function (stage) {
      var k = LC.ghostTex ? LC.ghostTex(stage, 'happy') : 'ghost_' + stage + '_happy';
      return this.textures.exists(k) ? k : 'ghost_2_happy';
    },
    header: function (box) {
      var G = this.geo, c = this.card, touch = this.touch, g = this.add.graphics(), x = G.L, y = G.T, h = G.head;
      box.add(g);
      var w = touch ? 280 : Math.min(228,Math.round(G.W*0.20)), badge = Math.max(60,G.hit);
      this.lobPanel(g,x,y,w,h);
      var face = this.avatar = this.add.image(x+h/2,y+h-6,'pl_down_0').setOrigin(0.5,1).setScale(Math.floor((h-8)/25));
      this.showAvatar(face, LC.Avatar.saved());
      var text = c ? c.me.title : 'New farmer';
      var name = this.lobText(x+h,y+h*0.29,text,19,'#ffe5a7',0);
      var sub = this.lobText(x+h,y+h*0.65,c ? 'Lv '+c.me.level+'   ·   Day '+c.day : 'Level 1',15,'#e6ced0',0);
      box.add([face,this.lobFit(name,w-h-6),this.lobFit(sub,w-h-6)]);
      this.lobBar(g,x+h,y+h-9,w-h-14,4,c ? c.me.part : 0,0xb997fc);
      this.lobZone(box,x,y,w,h,() => this.openCharacter()).name = 'profile';
      x += w+8;
      var my = LC.MobaBadges.card();
      this.lobPanel(g,x,y,badge,h);
      box.add([this.add.image(x+badge/2,y+h*0.34,LC.MobaBadgeArt.tex(this,'rank'+LC.MobaBadges.rank(my.n))),
        this.lobText(x+badge/2,y+h*0.78,my.n ? String(my.n) : 'MVP',14,'#ffe6a2')]);
      this.lobZone(box,x,y,badge,h,() => this.openBadges()).name = 'badges';
      var left = x + badge + 10, self = this, cy = y+h/2;
      x = G.R;
      function round(id,key,fn,on) {
        var r = G.hit/2, cx = x-r; x -= 2*r;
        g.fillStyle(PANEL,0.96).fillCircle(cx,cy,r-1);
        g.lineStyle(2,EDGE,1).strokeCircle(cx,cy,r-1);
        box.add(self.lobIcon(cx,cy,key,2*r*0.54).setAlpha(on === false ? 0.5 : 1));
        if (on === false) g.lineStyle(3,0xff7758,1).lineBetween(cx-r/2,cy+r/2,cx+r/2,cy-r/2);
        self.lobZone(box,x,cy-r,2*r,2*r,fn).name = id;
        x -= 8;
      }
      if (LC.Update.newer()) round('update','ic_update',() => this.getUpdate());
      if (LC.canFullscreen()) round('fullscreen','ic_fullscr',() => LC.toggleFullscreen());
      round('sound','ic_sound',() => this.toggleMusic(),LC.Audio.musicOn !== false);
      var count = (key,value) => {
        var t = this.lobText(0,cy,value,18,'#fce6c0',0), w = t.width + 46;
        x -= w;
        g.fillStyle(PANEL,0.93).fillRoundedRect(x,cy-19,w,38,14);
        g.lineStyle(1,EDGE).strokeRoundedRect(x,cy-19,w,38,14);
        box.add([this.lobIcon(x+18,cy,key,23),t.setX(x+34)]); x -= 6;
      };
      count('ic_map',c ? String(c.places) : '0'); count('ic_coin',c ? comma(c.kepeng) : '0');
      var title = this.add.text(0,cy,'Little Creature',{fontFamily:LC.FONT,fontSize:'37px',fontStyle:'700',color:'#ffdb91',stroke:'#231929',strokeThickness:6}).setOrigin(0.5);
      title.setShadow(0,3,'#281526',0,true,true);
      if (title.width > x-left-16) title.setFontSize(24);
      if (title.width > x-left-12) title.setVisible(false);
      title.setX(Math.min(x-title.width/2-6, Math.max(left+title.width/2+6, G.W/2)));
      box.add(title);
    },
    openBadges: function () { if (!this.starting && !this.editor) LC.Profile.open(); },
    toggleMusic: function () {
      LC.Audio.init(); LC.Audio.toggleMusic(); LC.Audio.tap(); this.refreshLobby();
    },
    storyPanels: function (box) {
      var G=this.geo, card=this.card, s=card?.story, w=G.lw, x=G.L, y=G.top+(this.touch ? 2 : 9);
      var side = (x, direction) => {
        var panel = this.add.container(x,y);
        this.panels.push({panel:panel,x:x,dir:direction}); box.add(panel);
        return panel;
      };
      if (!this.touch) {
        var left = side(x,-1), g=this.add.graphics(), pad=15, inside=w-2*pad;
        left.add(g);
        var chapter = s && !s.n ? 'Season 1 complete' : 'Chapter '+(s ? s.n : 1);
        var name = this.lobText(pad,65,s ? s.name : 'Little Creature',16,'#fbead6',0,0).setWordWrapWidth(inside);
        var base=73+name.height;
        this.lobPanel(g,0,0,w,base+107);
        left.add([this.lobText(pad,19,'SEASON 1',14,'#eab582',0),this.lobFit(this.lobText(pad,45,chapter,23,'#ffe3a0',0),inside), name]);
        this.lobBar(g,pad,base,inside,6,s ? s.pct/100 : 0,0xffc261);
        left.add(this.lobText(pad,base+21,s ? s.pct+'% complete' : 'Start a farm to begin',14,'#dbc6ce',0));
        g.lineStyle(1,INNER).lineBetween(pad,base+38,w-pad,base+38);
        var pel=card ? card.pelita : {stage:0,level:1,part:0};
        left.add([this.add.image(35,base+71,this.pelitaTex(pel.stage)).setScale(1.65),
          this.lobText(61,base+62,'Pelita   Lv '+pel.level,16,'#ffe5a7',0)]);
        this.lobBar(g,61,base+77,w-76,6,pel.part,0xad8fe2);
        left.add(this.lobText(6,base+125,'v'+LC.Update.current().name,14,'#ddd2c2',0));
      }
      w=G.rw;
      var right=side(G.R-w,1), bg=this.add.graphics(), h=Math.max(58,G.hit), gap=this.touch ? 3 : 5;
      var show=Math.min(LC.SAVE_SLOTS,Math.floor((G.cards-y-49)/(h+gap)));
      this.lobPanel(bg,0,0,w,49+show*(h+gap));
      right.add([bg,this.lobText(15,21,'Your farms',20,'#ffe3a0',0)]);
      for (let n=1; n<=show; n++) {
        var slot=LC.slotCard(n), on=n===this.farm, ty=41+(n-1)*(gap+h), col=on ? GOLD : 0x664c59;
        bg.fillStyle(on?ROW_ON:ROW).fillRoundedRect(9,ty,w-18,h,7);
        bg.lineStyle(on ? 2 : 1,col).strokeRoundedRect(9,ty,w-18,h,7);
        var st=slot ? slot.pelita.stage : 0;
        var im=this.add.image(35,ty+h/2,slot ? this.pelitaTex(st) : 'ghost_0_sleepy').setScale(slot ? 1.5 : 2).setAlpha(slot ? 1 : 0.6);
        var day=slot ? '  ·  Day '+slot.day : '';
        var line=slot ? (slot.story.n ? 'Chapter '+slot.story.n : 'Complete') : 'Empty';
        right.add([im,this.lobFit(this.lobText(59,ty+h*0.32,'Slot '+n+day,17,on?'#ffdf93':'#fce9cd',0),w-73),
          this.lobText(59,ty+h*0.68,line,15,'#d2bdcf',0)]);
        this.lobZone(right,9,ty,w-18,h,() => this.pickFarm(n)).name = 'farm'+n;
      }
    },
    pickFarm: function (n) {
      if (this.menuMode !== 'story') return;
      if (n === this.farm) { this.playMode(); return; }
      this.farm = n; LC.Audio.tap(); this.refreshLobby();
    },
    modeZone: function (id, x, y, w, h, fn, base) {
      var z = this.modeZones[id];
      if (!z) {
        z = this.modeZones[id] = this.lobZone(this.lobby, x, y, w, h, fn, over => {
          if (z.base?.active) z.base.setAlpha(over ? 0.86 : 1);
        });
        z.name = id;
      }
      z.setPosition(x,y).setSize(w,h);
      z.base = base;
      return z;
    },
    renderMode: function (animate) {
      var G=this.geo, W=G.R-G.L, mode=this.menuMode, touch=this.touch, friend=mode==='moba';
      var box=this.buttons;
      if (box) box.destroy();
      box=this.buttons=this.add.container(0,0); this.lobInfo.add(box);
      var calm=LC.HitFeel.reducedMotion();
      this.panels.forEach(({panel,x,dir}) => {
        var visible=mode==='story', end=visible?x:x+dir*290;
        this.tweens.killTweensOf(panel);
        if (!animate || calm) panel.x=end;
        else this.tweens.add({targets:panel,x:end,duration:280,ease:'Sine.easeInOut'});
      });
      var w = Math.floor(Math.min(touch ? 275 : 235, W*(touch ? 0.202 : 0.196))), y=G.cards, h=G.cardH;
      MODES.forEach((key,i) => {
        var x=G.L+i*(w+9), on=key===mode, g=this.add.graphics(), cy=y+h/2;
        g.fillStyle(0x130f21,0.65).fillRoundedRect(x,y+4,w,h,10);
        g.fillStyle(on?0x583840:0x241c33,0.97).fillRoundedRect(x,y,w,h,10);
        g.lineStyle(on?3:1.5,on?0xffd172:0xa17b71).strokeRoundedRect(x,y,w,h,10);
        g.lineStyle(1,on?0xd49754:0x554259).strokeRoundedRect(x+5,y+5,w-10,h-10,7);
        if (on) g.fillStyle(0xffd172).fillTriangle(x+w/2-8,y,x+w/2+8,y,x+w/2,y-7);
        var tex='sky_card_'+key;
        if (!this.textures.exists(tex)) this.textures.addCanvas(tex,LC.HomeLand.card(this,key));
        var size = w>=204 ? 2 : 1.5, ic=this.add.image(x+10,cy,tex).setOrigin(0,0.5).setScale(size);
        var tx=ic.x+38*size+9, room=x+w-tx-9;
        var label=['Story','5v5','Duel'][i], line=['Nenek’s farm','Lima Pendekar','Gelanggang Rimba'][i];
        var head=this.lobText(tx,cy-12,label,27,on?'#ffdc8d':'#fff1d0',0);
        var desc=this.lobText(tx,cy+14,line,15,on?'#ffe6ce':'#d6c3c9',0);
        if (desc.width>room) {
          desc.setText(line.replace(' ','\n')).setY(cy+15).setLineSpacing(-4); head.setY(cy-21);
        }
        box.add([g,ic,head,desc]);
        this.modeZone(key,x,y,w,h,() => this.chooseMode(key),g);
      });
      var edge=G.L+3*(w+9), remain=G.R-edge, playW=Math.floor(Math.min(470,friend ? remain*0.58 : remain)), x=G.R-playW;
      this.modeZones.withFriends.setVisible(friend);
      if (friend) {
        var fw=Math.min(226,remain-playW-8), fx=x-8-fw;
        box.add(this.lobPanel(this.add.graphics(),fx,y,fw,h));
        var f=this.lobText(fx+fw/2,y+h/2,'With friends',22,'#94ecde');
        if (f.width>fw-12) f.setText('With\nfriends').setAlign('center');
        box.add(f);
        this.modeZone('withFriends',fx,y,fw,h,() => this.playMode(true));
      }
      var g=this.add.graphics(), c=this.card, s=c?.story;
      var title=mode==='story' ? (c?'CONTINUE':'START') : friend?'PLAY 5v5':'DUEL';
      var desc=mode==='story' ? (!s?'A new farm in Slot '+this.farm:s.n?'Chapter '+s.n+': '+s.name:'Season 1 complete') :
        friend ? 'Pick a hero vs bots' : 'Against a friend or AI';
      g.fillStyle(0x2c1829).fillRoundedRect(x-2,y-2,playW+4,h+8,12);
      g.fillStyle(0xb55c32).fillRoundedRect(x,y+4,playW,h,10);
      g.fillStyle(0xffb447).fillRoundedRect(x,y,playW,h,10);
      g.fillStyle(0xffcf6f).fillRoundedRect(x+3,y+2,playW-6,h/2,8);
      g.lineStyle(2,0xffe6a0).strokeRoundedRect(x+1,y+1,playW-2,h-2,9);
      var tx=x+playW/2, line=this.lobText(tx,y+h-21,desc,16,'#482a29').setStroke('#402035',0).setAlign('center').setWordWrapWidth(playW-15).setLineSpacing(-3);
      line.setY(y+h-9-line.height/2);
      var label=this.lobText(tx+9,y+(h-line.height-7)/2,title,playW<245?25:31,'#391c25').setStroke('#481f1c',0);
      var ax=label.x-label.width/2-20, ay=label.y;
      g.fillStyle(0x582828).fillTriangle(ax-5,ay-9,ax+8,ay,ax-5,ay+9);
      this.beam=this.add.graphics(); this.flash=this.add.graphics();
      box.add([g,this.beam,label,line,this.flash]);
      this.playZone=this.modeZone('play',x,y,playW,h,() => this.playMode(),g);
    },
    playLight: function (time) {
      if (!this.lobby.visible || !this.beam?.active) return;
      var z=this.playZone, g=this.beam.clear(), sparks=this.flash.clear();
      if (LC.HitFeel.reducedMotion()) return;
      var t=time%4700/850;
      if (t<1 && !this.starting) {
        var x=z.x+11+t*(z.width-22);
        for (var i=-2;i<=2;i++) {
          var a=x+6*i;
          if (a>z.x+20 && a<z.x+z.width-20)
            g.lineStyle(6,0xfff9d0,0.1*(3-Math.abs(i))).lineBetween(a+10,z.y+4,a-10,z.y+z.height-4);
        }
      }
      var k=(time-this.burstAt)/430;
      if (k>=0 && k<1) for (var j=0;j<LC.Display.effectCount(22);j++) {
        var r=j*2.4;
        sparks.fillStyle(0xffefa5,1-k).fillCircle(z.x+z.width*(0.5+Math.cos(r)*(0.35+k*0.23)),z.y+z.height/2+Math.sin(r)*(z.height/2+55*k),2+j%3);
      }
    },
    sparkPlay: function () { this.burstAt=this.time.now; },
    chooseMode: function (mode) {
      if (this.starting || this.editor || this.newsBox || this.inSlots || mode===this.menuMode) return;
      var slide=this.menuMode==='story' || mode==='story';
      this.menuMode=mode; saveMode(mode); LC.Audio.tap(); this.sky.flyTo(mode);
      this.renderMode(slide);
    },
    turnMode: function (dir) { this.chooseMode(MODES[(MODES.indexOf(this.menuMode)+dir+3)%3]); },
    playMode: function (friends) {
      if (this.starting || this.editor || this.newsBox || this.inSlots || LC.Loading.isOpen) return;
      var mode=this.menuMode;
      if (mode==='story') { this.begin(this.farm,!this.card); return; }
      if (LC.Net.role || LC.ArenaLobby.active) { LC.Audio.tap('error'); return; }
      this.starting=true; this.sparkPlay(); LC.Audio.tap('go');
      // Full screen needs the original user gesture. Painting the match waits for the dive.
      if (LC.canFullscreen()) LC.setFullscreen(true);
      this.sky.dive(mode,() => {
        if (!LC.ArenaLobby.fromHome(this,mode,friends)) {
          this.starting=false; this.sky.climb(mode);
        }
      });
    },
    landInput: function () {
      var free=() => this.lobby.visible && !this.editor && !this.newsBox && !this.starting && !this.inSlots &&
        !LC.Lobby.isOpen && !LC.FriendsUI.isOpen && !LC.ArenaLobby.active;
      this.input.on('pointerdown',(p,hits) => {
        this.swipe=null;
        if (!free() || hits.length || p.y<this.geo.top || p.y>=this.geo.cards) return;
        this.swipe={x:p.x,y:p.y,id:p.id};
      });
      this.input.on('pointerup',p => {
        var a=this.swipe; this.swipe=null;
        if (!a || a.id!==p.id || !free()) return;
        var x=p.x-a.x, y=p.y-a.y;
        if (Math.abs(x)>65 && Math.abs(x)>Math.abs(y)*1.5) this.turnMode(x<0?1:-1);
        else if (Math.hypot(x,y)<18) this.sky.tap(p);
      });
    },
    buildTabs: function (box) {
      var G=this.geo, w=(G.R-G.L)/5, y=G.tabY, h=G.B-y, cy=y+h/2;
      box.add(this.lobPanel(this.add.graphics(),G.L,y,w*5,h,10));
      this.friendShown=-1;
      ['Character','New Farm','Load Farm','Friends',"What's New"].forEach((label,i) => {
        var x=G.L+i*w, cx=x+w/2, off=i===2&&!LC.State.hasSave(), g=this.add.graphics();
        if (i) g.lineStyle(1,INNER).lineBetween(x,y+9,x,y+h-9);
        var high=this.add.graphics().fillStyle(0x896547,0.32).fillRoundedRect(x+5,y+4,w-10,h-8,6).setVisible(false);
        var t=this.lobText(cx,cy,label,19,off?'#99888e':'#fce5c7');
        var icon=this.lobIcon(cx,cy,['ic_comp','ic_sun','ic_load','ic_joy','ic_note'][i],this.touch?36:25).setAlpha(off?0.55:1);
        t.x+=icon.displayWidth/2+4; icon.x=cx-t.width/2-4;
        box.add([g,high,icon,t]);
        var right=x+w-16;
        if (i===3) {
          this.friendDot=this.add.circle(right,cy-10,12,0x36755f);
          this.friendNum=this.lobText(right,cy-10,'',14);
          box.add([this.friendDot,this.friendNum]); this.updateFriendBadge();
        }
        if (i===4 && !newsSeen()) box.add(this.add.circle(right,cy-10,5,0xff7052));
        this.lobZone(box,x,y,w,h,() => {
          if (i===4) this.openNews();
          else this.lobbyKey({code:['KeyC','KeyN','KeyL','KeyK'][i]});
        },on => high.setVisible(on&&!off)).name=['character','new','load','friends','news'][i];
      });
    },
    openFriends: function () {
      if (this.starting || this.editor || this.newsBox || this.inSlots || !LC.FriendsUI) return;
      LC.FriendsUI.open();
    },
    updateFriendBadge: function () {
      if (!this.friendDot || !this.friendDot.active || !LC.Friends) return;
      var n = LC.Friends.onlineCount();
      if (n === this.friendShown) return;
      this.friendShown = n;
      this.friendDot.setVisible(n > 0);
      this.friendNum.setVisible(n > 0).setText(n > 9 ? '9+' : String(n));
    },

    // ------------------------------------------------------------------ keys
    lobbyKey: function (ev) {
      var c = ev.code;
      if (c === 'KeyK') { this.openFriends(); return; }
      if (c === 'ArrowLeft' || c === 'KeyA') this.turnMode(-1);
      else if (c === 'ArrowRight' || c === 'KeyD') this.turnMode(1);
      else if (c === 'ArrowUp' || c === 'KeyW') { this.farm = ((this.farm - 2 + LC.SAVE_SLOTS) % LC.SAVE_SLOTS) + 1; LC.Audio.tap(); this.refreshLobby(); }
      else if (c === 'ArrowDown' || c === 'KeyS') { this.farm = (this.farm % LC.SAVE_SLOTS) + 1; LC.Audio.tap(); this.refreshLobby(); }
      else if (c === 'Enter' || c === 'Space' || c === 'KeyE') this.playMode();
      else if (c === 'Escape') this.skipNotices();
      else if (c === 'KeyC') this.openCharacter();
      else if (c === 'KeyN') { LC.Audio.tap(); this.slotMenu('new'); }
      else if (c === 'KeyL') { if (LC.State.hasSave()) { LC.Audio.tap(); this.slotMenu('load'); } else LC.Audio.tap('error'); }
      else if (c === 'KeyM') this.toggleMusic();
      else if (c === 'KeyF' && LC.canFullscreen()) LC.toggleFullscreen();
      else if (c === 'KeyU' && LC.Update.newer()) this.getUpdate();
    },

    // ------------------------------------------------------------------ What's New
    // v3.84: away with every notice, read or not: the note, its red dot, and the news of a newer version
    skipNotices: function () {
      if (this.newsBox || newsSeen() && !this.updBox) return;
      LC.Audio.tap();
      readNews();
      if (this.updBox) this.closeUpdate();
      this.refreshLobby();
    },
    openNews: function () {
      if (this.newsBox || this.editor || this.starting) return;
      LC.Audio.tap();
      var many = !newsSeen() && LC.NEWS.lines.length > LC.NEWS.newest;   // more than one update that they have not seen
      readNews();   // opened counts as read, so nobody has to scroll to the end
      this.refreshLobby();
      var self = this, W = this.scale.width, H = this.scale.height, bw = Math.min(680, W - 48), bh = Math.min(480, H - 40);
      var m = this.newsBox = this.add.container(W / 2, H / 2).setDepth(80);
      m.add(this.add.rectangle(0, 0, W, H, 0x151025, 0.76).setInteractive().on('pointerdown', function () { self.closeNews(); }));
      var g = this.add.graphics();
      this.menuFrame(g, -bw / 2, -bh / 2, bw, bh);
      m.add([g, this.add.zone(0, 0, bw, bh).setInteractive(), this.menuText(0, -bh / 2 + 38, "What's New", 30, '#ffdb91')]);
      var vx = -bw / 2 + 34, vy = -bh / 2 + 70, vw = bw - 68, vh = bh - (this.touch ? 100+this.geo.hit : 140), list = this.add.container(0, 0), y = 0;
      (LC.NEWS.lines || []).forEach(function (l, i) {
        var t = self.lobText(vx + 18, vy + y, l.text || String(l), 15, i ? '#e6d2dc' : '#fbecc8', 0, 0).setWordWrapWidth(vw - 24).setLineSpacing(3);
        list.add([self.add.circle(vx + 6, vy + y + 9, 3, i ? 0xa47a62 : 0xffd694), t]);
        y += t.height + 12;
      });
      m.add(list);
      var shape = this.make.graphics({ add: false });
      shape.fillStyle(0xffffff).fillRect(W / 2 + vx, H / 2 + vy, vw, vh);
      list.setMask(shape.createGeometryMask());
      this.newsScroll = { list: list, max: Math.max(0, y - vh), shape: shape };
      this.editorButton(m, 0, bh / 2 - (this.touch ? this.geo.hit/2+10 : 38), 170, many ? 'Close all' : 'Close', function () { self.closeNews(); }, true);
      this.cross(g, bw / 2 - 40, -bh / 2 + 40, 8, 0xfbecc8);
      m.add(this.add.zone(bw / 2 - 40, -bh / 2 + 40, Math.max(56,this.geo.hit), Math.max(56,this.geo.hit)).setInteractive({ useHandCursor: true }).on('pointerdown', function () { self.closeNews(); }));
      var drag = null;
      this.input.on('wheel', this.newsWheel = function (p, o, dx, dy) { self.scrollNews(dy * 0.6); });
      this.input.on('pointermove', this.newsMove = function (p) {
        if (!p.isDown) { drag = null; return; }
        if (drag !== null) self.scrollNews(drag - p.y);
        drag = p.y;
      });
    },
    scrollNews: function (by) {
      var s = this.newsScroll;
      if (!s) return;
      s.list.y = Math.max(-s.max, Math.min(0, s.list.y - by));
    },
    closeNews: function () {
      if (!this.newsBox) return;
      this.input.off('wheel', this.newsWheel); this.input.off('pointermove', this.newsMove);
      this.newsScroll.shape.destroy();
      this.newsBox.destroy();
      this.newsBox = null; this.newsScroll = null;
      LC.Audio.tap();
    },

  });

  // What's new (this file loads after hit-feel.js, so its note comes first)
  var old = LC.NEWS, prev = 'v3.45-home-screen', NOTES = ['v3.46-friends', 'v3.51-meal', 'v3.53-lima-pendekar', 'v3.54-combat-feel', 'v3.55-tower-powers', 'v3.56-towers-fall', 'v3.57-two-worlds', 'v3.58-songs', 'v3.59-mvp', 'v3.60-sang-murai', 'v3.61-item-levels', 'v3.62-flowing-fighters', 'v3.63-stand-together', 'v3.64-commanders', 'v3.65-commanders-friends', 'v3.66-murai-commanders', 'v3.67-harimau-cahaya', 'v3.68-kraken', 'v3.69-day-and-night', 'v3.69.1-harder-hits', 'v3.70-budak-kampung', 'v3.71-badang-leaps', 'v3.72-over-the-trees', 'v3.73-healing-tower', 'v3.74-tower-heals-itself', 'v3.75-tap-attack', 'v3.76-bangkit', 'v3.77-lightning-crown', 'v3.78-armour', 'v3.78.1-stronger-armour', 'v3.79-aura-guide', 'v3.80-rebah-dua', 'v3.81-titian-pelangi', 'v3.82-story-art', 'v3.83-pusaran', 'v3.84-own-hero', 'v3.85-this-is-you', 'v3.86-mvp-badges', 'v3.87-replay', 'v3.88-commander-strikes', 'v3.91-painted-heroes', 'v3.91.1-pixel-heroes', 'v3.92-balance', 'v3.93-deadly-blows', 'v3.94-rainbow-sekawan', 'v3.95-loading', 'v3.98-tanggang', 'v3.99-story-people', 'v3.100-laskar', 'v3.102-no-time-limit', 'v3.105-run-bonus', 'v3.109-kedai', 'v3.110-fair-mvp', 'v3.111-attack-order', 'v3.112-across-the-map', 'v3.113-ketupat-serbu', 'v3.114-crowd-calls', 'v3.114.1-semaun', 'v3.115-eagle', 'v3.116-arena-gate', 'v3.116.1-hero-pick', 'v3.117-boss-powers', 'v3.117.1-hero-turns', 'v3.117.3-fireflies', 'v3.123-story-fights', 'v3.125-langkah', 'v3.127-smooth'], seen;   // oldest first
  try { seen = localStorage.getItem('littleCreature.newsSeen'); } catch (e) { /* storage blocked */ }
  var at = NOTES.indexOf(seen), caughtUp = at >= 0;
  function read(id) { return at >= NOTES.indexOf(id); }   // this note, or a later one, has been read
  LC.NEWS = { id: NOTES[NOTES.length - 1], newest: 1, lines: [
    { text: '✦ Smoother, and no more frozen screens ✦  The whole game was checked, and what could stop the picture is fixed. The home screen and the farm are much lighter for your device.' },
    { text: 'In 5v5, the bosses and the lights are ready before the match begins, so the fight no longer pauses for them. Everyone in your room needs this version to get the fixes.' }
  ].concat(read('v3.125-langkah') ? [] : [
    { text: 'In 5v5, the battle spell Langkah now carries you over trees and even over the crowd! Nothing can hit you until you land.' }
  ]).concat(read('v3.123-story-fights') ? [] : [
    { text: '✦ Story fights now play like the 5v5 ✦  When an enemy comes near, the 5v5 buttons come out. Tap Attack and you hit whoever is nearest: no need to face them. Hold it to keep attacking, or tap an enemy to choose them. On a computer, right-click walks and attacks, and A, Q, W and R are your keys.' },
    { text: 'Choose your three main abilities, or walk with WASD instead of the mouse, in Pause > Fight controls. Commanders: the Food order now has a Cancel button too.' }
  ]).concat(read('v3.117.3-fireflies') ? [] : [
    { text: 'Pelita has a new little house! Release fireflies from the Offer menu and watch them flutter around the roof. You’ll find Fireflies in place of Colok in your bag.' },
    { text: 'Look for Iron Panglima in his new armour in 5v5 and the Bunian warrior trial.' }
  ]).concat(read('v3.117.1-hero-turns') ? [] : [
    { text: '5v5 heroes now turn instantly without narrowing. Their stride and lean stay the same.' }
  ]).concat(read('v3.117-boss-powers') ? [] : [
    { text: 'Three story bosses join 5v5! Beat any upper-ring boss for 50 manik each. Tap your new power or press V to use it once within 45 seconds.' },
    { text: 'Aiming a Commander strike? Tap Cancel or press Esc to put it away. Everyone in your 5v5 room needs this update.' }
  ]).concat(read('v3.116.1-hero-pick') ? [] : [
    { text: 'Play 5v5 now opens hero selection. Choose your hero, then press Start Match when you’re ready.' }
  ]).concat(read('v3.116-arena-gate') ? [] : [
    { text: 'Enter Gelanggang Rimba from Home. Pick Duel or 5v5, play solo or share a private room code with friends.' },
    { text: 'Listen for the bells when your room opens or your rival is ready. Adjust them with the sound effects volume.' }
  ]).concat(read('v3.115-eagle') ? [] : [
    { text: 'Fly over Nenek’s farm, the 5v5 battlefield and Gelanggang Rimba. Pick a card, swipe across the land or use the arrow keys.' },
    { text: 'Choose With friends for a 5v5 room. To share or join a farm, open Friends.' }
  ]).concat(read('v3.114.1-semaun') ? [] : [
    { text: 'Awang Semaun is tougher in Lima Pendekar: about 5% more health, so all twenty heroes are closer in strength again.' },
    { text: 'Playing with friends? Everyone in the room needs this update.' }
  ]).concat(read('v3.114-crowd-calls') ? [] : [   // newest: how many lines are about this version
    { text: '✦ The crowd knows your name! ✦  In Lima Pendekar the people in the stands call a hurt hero every 2 and a half minutes: "Hang Tuah, come closer!" Follow the arrows to their stand, and they throw you a Ketupat that heals.' },
    { text: 'Playing with friends? Everyone in the room needs this update.' }
  ]).concat(read('v3.113-ketupat-serbu') ? [] : [
    { text: '✦ Food from the crowd! ✦  In Lima Pendekar the Commander can ask the crowd to throw Ketupat. Walk over one and you heal. An enemy can steal it, but it does them very little good.' },
    { text: 'SERBU! At night the Commander sends the spirits rushing at the enemy heroes near them: sea spirits for the River, zombies for the Rimba. Run, fight, or hide in a bush!' },
    { text: 'Playing with friends? Everyone in the room needs this update.' }
  ]).concat(read('v3.112-across-the-map') ? [] : [
    { text: '✦ Across the whole 5v5 map! ✦  Hang Tuah can save a teammate. Semaun can leap to a weak enemy. Pak Damit can fire across the field.' },
    { text: 'Hold the ultimate and choose on the small map. On PC press R and click. Tap or use Shift + R for an automatic choice.' },
    { text: 'Playing with friends? Everyone in the room needs this update.' }
  ]).concat(read('v3.111-attack-order') ? [] : [
    { text: '✦ Pick your fights in Lima Pendekar! ✦  Attack move now goes for the enemy hero with the least health first. On touch, tap a monster again to stay on it when a hero comes close.' }
  ]).concat(read('v3.110-fair-mvp') ? [] : [
    { text: '✦ A fairer MVP in Lima Pendekar! ✦  Knockouts, helps, falls and the manik you earn now decide most of it, and the MVP page shows all four. Healing, holding and taking blows still help.' }
  ]).concat(read('v3.109-kedai') ? [] : [
    { text: '✦ The new KEDAI of Lima Pendekar! ✦  The shop opens in the middle of the screen with what suits your hero. Counters shows what helps against the enemy team, and why.' },
    { text: 'BALIK now shows its four seconds in a bar, and carries you home in a column of light in the colour of your aura. The ground where you stood keeps the burnt mark for 30 seconds.' },
    { text: 'On a computer, RIGHT-CLICK to walk and to attack, and press Q, W and R for your skills. Your hero lives in a house, your skills ride on a boat, and the market stall sells your items. Press Esc and choose Movement if you like WASD better.' },
    { text: 'On a phone that can vibrate, you feel the heavy blows of the 5v5. Switch it on or off in the menu of the match.' }
  ]).concat(read('v3.105-run-bonus') ? [] : [
    { text: '✦ Knock out more than one! ✦  In Lima Pendekar, Rebah Dua now pays 50 manik extra, Rebah Tiga 100, Rebah Empat 150, and Sapu Gelanggang 200.' }
  ]).concat(read('v3.102-no-time-limit') ? [] : [
    { text: '✦ No more time limit in Lima Pendekar! ✦  A Tiang Seri falls only when somebody brings it down. Before, the match stopped at 13:00 and one of them collapsed by itself.' },
    { text: 'At 12:00 comes the LAST NIGHT: broken armour stays broken, and the towers crumble a little more every minute. Finish it, or hold on and turn it around!' },
    { text: 'And every match now ends with the replay of its last 10 seconds. Friends all need this new version to play together.' }
  ]).concat(read('v3.100-laskar') ? [] : [
    { text: '✦ New laskar march in Lima Pendekar! ✦  Lances, blowpipes and the strong Laskar Perkasa are drawn anew, like the heroes. River wears teal, Rimba wears red.' },
    { text: 'Meet the ARCHER, the new laskar in every wave. Their arrows fly further than any blowpipe, but they fall quickly.' },
    { text: 'Walk with your laskar! When no hero of their team is near a tower, they do only HALF the harm to it. A small shield beside the health of the tower tells you.' },
    { text: 'Awang Semaun, Sang Kancil and Pelita are a little tougher, and Puteri Bongsu heals a little less.' },
    { text: 'Playing with friends? Everyone needs this new version. And in the story, the rowers, the boat sellers and the last few faces are drawn anew too.' }
  ]).concat(read('v3.99-story-people') ? [] : [
    { text: '✦ The story looks like Lima Pendekar now! ✦  You, Nenek, every villager and everybody you meet in Chapters 1 to 20 are drawn anew, in the same style as the twenty heroes.' },
    { text: 'Everybody has something of their own: Pak Mat his rod, Abang Zul his wrench, Cik Siti her basket. And you have new moves for digging, watering, mining, fishing, silat and riding.' },
    { text: 'The two Commanders of Lima Pendekar, Nakhoda Idris and Panglima Jelutong, are drawn anew too.' }
  ]).concat(read('v3.98-tanggang') ? [] : [
    { text: '✦ Si Tanggang has come home, a Malay nakhoda of the year 1800! ✦  A folded tengkolok with a branch of coral, a velvet baju sikap, a songket samping with a keris, and a brass teropong that shoots coral.' },
    { text: 'Jadi Batu is new: he turns to stone, heals, and nobody can attack him. Watch the cracks glow: then the stone EXPLODES and hurts every enemy around him!' },
    { text: 'The ghost of Si Tanggang in the story wears the same clothes.' },
    { text: 'In Lima Pendekar, sword cuts now leave an arc that follows the blade, spells trace a bright crescent, and shots kick back and whistle past.' },
    { text: 'Playing with friends? Everyone needs this new version.' }
  ]).concat(read('v3.95-loading') ? [] : [
    { text: '✦ See how far it is! ✦  Gelanggang Rimba and Lima Pendekar now open with a loading page: Pelita flies along the bar, the percentage climbs, and every ten percent rings a higher note.' },
    { text: 'Buttons on the home screen and before a match have a new, clearer sound.' }
  ]).concat(read('v3.94-rainbow-sekawan') ? [] : [
    { text: '✦ A fourth aura: the RAINBOW! ✦  In Lima Pendekar, win your small game a fourth time. Seven colours, and every attribute grows!' },
    { text: 'Kudin, Leman & Sani now take turns: Kudin is the Tank, Leman the Fighter and Sani the Mage. Switch in the middle of a fight with Z and X, or tap their faces.' },
    { text: 'Their ultimate: all three strike at the same moment, and then fight beside you for five seconds.' },
    { text: 'Playing with friends? Everyone needs this new version.' }
  ]).concat(read('v3.93-deadly-blows') ? [] : [
    { text: '✦ Every blow now looks stronger! ✦  Swings tear apart, and each hero throws pieces of their own: petals, stones, feathers, sea spray.' },
    { text: 'Tap to the finishing blow and it bursts, lights up the ground and breaks it. Every ultimate opens its own great shape: look at them at night!' },
    { text: 'In the story, your parang, keris, spear and axe tear the air the same way.' }
  ]).concat(read('v3.92-balance') ? [] : [
    { text: '✦ Lima Pendekar: all twenty heroes are balanced again! ✦  Stronger now: Hang Tuah, Awang Semaun, Kesuma, Si Tanggang, Maya, Si Kelam, Sang Kancil and Pelita. The strongest ones wait a little longer between skills.' },
    { text: 'Playing with friends? Everyone needs this new version.' }
  ]).concat(read('v3.91.1-pixel-heroes') ? [] : [
    { text: '✦ The heroes are back in pixel art! \u2726  Look for Badang\'s raised fist, Sejinjang\'s two-handed grip and Maya\'s laugh in the story and Lima Pendekar.' },
    { text: '✦ Twelve heroes from the story join Lima Pendekar! ✦  Now there are twenty to choose from, and you need not unlock anybody.' },
    { text: 'To the front: Hang Tuah, Laksamana Kebo Taruna and Puteri Sejinjang. From afar: Pak Damit, the little Naga, Si Tanggang and Maya, whose laugh makes them run.' },
    { text: 'For your friends: Puteri Santubong, Puteri Gunung Ledang and Puteri Bongsu. Full of tricks: Si Kelam, and Kudin, Leman and Sani, three friends who fight as one hero.' },
    { text: 'When the clock runs out, the main tower of the losing side now comes down before your eyes, for heroes and Commanders.' },
    { text: 'All the new skills work in My Hero too: press Change beside a skill.' }
  ]).concat(read('v3.88-commander-strikes') ? [] : [
    { text: '✦ New in Lima Pendekar: Commanders hit harder! ✦  Drop the ship\'s guns or durians on an enemy hero under 25% health and they are knocked out at once. It pays 60 bekal!' },
    { text: 'Your own towers and strikes now earn more bekal for every laskar they stop. And when you order a repair, Pak Mat and Jah run to that tower with their hammers.' },
    { text: 'Playing a hero? Under 25% health, stay off the marked ground! Playing with friends? Everyone needs this new version.' }
  ]).concat(read('v3.87-replay') ? [] : [
    { text: '✦ New in Lima Pendekar: the replay! ✦  After a match, watch the last 10 seconds before the Tiang Seri falls once more, in slow motion at the end.' },
    { text: 'Then the highlights: the first knockout, and the best Rebah Dua, Rebah Tiga, Rebah Empat and Sapu Gelanggang of the match. Skip them, or press Replay to see them again.' }
  ]).concat(read('v3.86-mvp-badges') ? [] : [
    { text: '✦ New in Lima Pendekar: MVP badges! ✦  Be the best of your team and your medal grows: Bronze, Silver, Gold, Ruby, Diamond. There are six special badges too. Tap the medal beside your name to see them.' },
    { text: 'Show them off! Friends see your medal beside your name in the room and in the Friends list. Tap a name there to open their profile.' },
    { text: 'Bot Commanders now call you home sooner, when the enemy comes to the door of your Tiang Seri. Press Accept and ride the rainbow!' }
  ]).concat(read('v3.85-this-is-you') ? [] : [
    { text: '✦ New in Lima Pendekar: My Hero is YOU! ✦  Your own hero now looks like you do in the story. Press Your look to change hair, outfit and skin, in both or only in Lima Pendekar.' },
    { text: 'Choose your weapon! Melee: silat, keris, parang, tombak or gada. Ranged: sumpit, panah, lastik, seligi or a staff of light. Melee is stronger face to face, ranged is safer.' },
    { text: 'Playing with friends? Everyone needs this new version.' }
  ]).concat(read('v3.84-own-hero') ? [] : [
    { text: '✦ New in Lima Pendekar: build your own hero! ✦  Open the My Hero tab, mix three skills from all eight heroes, and pick Health, Defence, Power, Speed or Range.' },
    { text: 'Choose your aura too! Press Aura beside your hero: a crown, fire, ribbons, a halo, stars or rings. Win the small game in a match to wear it.' },
    { text: 'No time to read? Press Skip all, or Esc, and every notice is closed.' }
  ]).concat(read('v3.83-pusaran') ? [] : [
    { text: 'A real whirlwind in Lima Pendekar!  Sang Bualang\'s Pusaran now rushes off more than twice as fast. It sucks in everyone near it like a vacuum, and whoever it touches flies round and round in the air.' },
    { text: 'Is it coming at you? Run out of its big circle, to the side. A leap goes over it.' }
  ]).concat(read('v3.82-story-art') ? [] : [
    { text: 'The story heroes now share their newer Lima Pendekar look. Badang walks and punches, and Nek Lampai steps and throws her pepper with new poses.' },
    { text: 'Hutan Rimba has richer foliage and giant tualang trees with buttress roots, hanging honeycombs and bees. The canopy fades when you walk behind it. Timber walkways and water have more detail too.' }
  ]).concat(read('v3.81-titian-pelangi') ? [] : [
    { text: '✦ New in Lima Pendekar: Titian Pelangi, the rainbow bridge! ✦  Is your Tiang Seri about to fall? Once a match the Commander can press Call home. A rainbow comes down from the sky and carries the heroes home to save it.' },
    { text: 'Every hero chooses: Accept or Decline. You have six seconds, and in the light nothing can hurt you.' },
    { text: 'Playing with friends? Everyone needs this new version.' }
  ]).concat(read('v3.80-rebah-dua') ? [] : [
    { text: '✦ New in Lima Pendekar: Rebah Dua, Rebah Tiga! ✦  Knock out enemy heroes one soon after another and everyone hears it: Rebah Dua for two, Rebah Tiga for three, Rebah Empat for four. All five? SAPU GELANGGANG, a clean sweep!' },
    { text: 'The drum beats once for each hero who falls, and a ribbon shows their faces. You have ten seconds for the next one.' }
  ]).concat(read('v3.79-aura-guide') ? [] : [
    { text: '✦ New in Lima Pendekar: how to get your aura ✦  Knocked out? The box now shows how full your fighting bar is, and what to do. Is it full? Watch the example first, then press Start and win your crown.' },
    { text: 'You also see what you get: the number that grows, and your hero under the new crown.' },
    { text: 'Playing with friends? Everyone needs this new version.' }
  ]).concat(read('v3.78.1-stronger-armour') ? [] : [
    { text: '✦ New in Lima Pendekar: a stronger main tower ✦  The armour of the Tiang Seri now has 2400 health, three times as much as before, and the tower behind it has 1500.' }
  ]).concat(read('v3.78-armour') ? [] : [
    { text: '✦ New in Lima Pendekar: armour for the Tiang Seri ✦  Your main tower now wears a ring of five plates, with a life of its own. Break it, and it comes crashing down. Only then can the tower itself be hurt!' },
    { text: 'Meet the orang kampung: Pak Long, Mak Teh and Bujang. A Commander can call them to put the armour up again. Keep enemies away, or they take cover.' }
  ]).concat(read('v3.77-lightning-crown') ? [] : [
    { text: '✦ New in Lima Pendekar: the Lightning Crown ✦  Win a Bangkit small game, and lightning strikes and sets a CROWN on your head, in the colour of your hero. It stays until the match ends.' },
    { text: 'Every win makes it bigger, with more bolts at your sides and sparks round your feet. Three wins: a full crown!' }
  ]).concat(read('v3.76-bangkit') ? [] : [
    { text: '✦ New in Lima Pendekar: Bangkit, rise stronger! ✦  Fight enemy heroes and your fighting bar fills. Then, when you are knocked out, or get home almost knocked out, a small game of five seconds opens. Win it, and you come back STRONGER, with a coloured aura until the match ends!' },
    { text: 'Five colours: green Health, blue Defence, purple Power, white Speed and pink Range. Up to three wins in a match, and each one makes your aura grow.' },
    { text: 'Playing with friends? Everyone needs this new version.' }
  ]).concat(read('v3.75-tap-attack') ? [] : [
    { text: '✦ New in Lima Pendekar: tap faster, hit harder ✦  Tap the attack button, or right on an enemy (on a computer click, or press Space). One hit becomes two, then three. Keep it up, the ring turns gold, and your hero lands a FINISHING BLOW!' },
    { text: 'Rather hold the button? That works as before.' },
    { text: 'Going home has its own sound now: it rises while you stand still, and breaks off when you are hit.' }
  ]).concat(read('v3.74-tower-heals-itself') ? [] : [
    { text: '✦ New in Lima Pendekar: the Tiang Seri heals ✦  When nobody has hit your main tower for a few seconds, its health comes back by itself. Theirs does too, so finish what you start!' },
    { text: 'The Rentaka now stands right beside the healing pool, to guard everyone who heals there.' }
  ]).concat(read('v3.73-healing-tower') ? [] : [
    { text: '✦ New in Lima Pendekar: towers that heal ✦  Hurt? Stand by a Pancur, the jar with running water, and your health comes back. One stands by your Tiang Seri from the start, and Commanders can build more.' },
    { text: 'While you heal at home, the Rentaka watches over you. The less health you have, the faster this gun fires at enemies who come near, and nobody can break it.' },
    { text: 'Your teammates now hurry home as soon as enemies come near your Tiang Seri, not only after it is hit.' },
    { text: 'The last dusk comes a minute sooner, at 7:30, and it is fiercer: finish the match while their heroes are down!' }
  ]).concat(read('v3.72-over-the-trees') ? [] : [
    { text: '✦ New in Lima Pendekar: jump over the trees ✦  Heroes who leap can now fly right over trees, stands and pillars: Badang, Kancil, Semaun, Belalang, Kesuma and Pelita as the tiger. Aim straight at the trees and jump! The eight heroes are closer in strength now too.' },
    { text: 'Knocked out? You can look around the whole field now: drag, or tap the small map. And the box that shows who hurt you can be folded away.' }
  ]).concat(read('v3.71-badang-leaps') ? [] : [
    { text: '✦ New in Lima Pendekar: Badang leaps ✦  His ultimate is now a great leap! He comes down on your enemies, the ground cracks open and everyone near flies up into the air. Is he on the other team? Run out of the red circle before he lands. Badang himself is drawn anew too.' }
  ]).concat(read('v3.70-budak-kampung') ? [] : [
    { text: '✦ New in Lima Pendekar: Belalang, the budak kampung ✦  Belalang is drawn anew: messy hair, bare feet, a kain pelikat round the waist and a long bamboo sumpit. Three different shots follow each other: standing, down on one knee, then a green poisoned dart that slows. The pipe now points up and down too.' }
  ]).concat(read('v3.69.1-harder-hits') ? [] : [
    { text: '✦ New in Lima Pendekar: hits you can feel ✦  Every blow now lands with a bright flash and sparks, and whoever is hit staggers back. Swings and shots leave a bolder trail, and in a fight the view leans toward your enemy.' }
  ]).concat(read('v3.69-day-and-night') ? [] : [
    { text: '✦ New in Lima Pendekar: day and night ✦  When night falls, the sea princesses of Ulek Mayang drift over the River, and more zombies walk the Rimba. They guard their home: yours never hurt you, but take care on the enemy\'s side! They are gone at sunrise.' },
    { text: 'Playing with friends? Everyone needs this new version.' }
  ]).concat(read('v3.68-kraken') ? [] : [
    { text: '✦ New in Lima Pendekar: the Kraken rises ✦  The giant octopus of Storm Reef comes to the upper ring! Its arms burst out of the ground under up to three of you, and it squirts ink all round. Spread out, step off the red marks, and beat it: then your hits slow the enemy.' }
  ]).concat(read('v3.67-harimau-cahaya') ? [] : [
    { text: '✦ New in Lima Pendekar: Pelita becomes the tiger of light ✦  Just like in Chapter 20! Pelita\'s ultimate is now Harimau Cahaya. For 8 seconds you claw, run faster and leap on your enemies, and friends near you get a shield.' }
  ]).concat(read('v3.66-murai-commanders') ? [] : [
    { text: '✦ New in Lima Pendekar: Sang Murai watches the towers ✦  He now greets the Commanders, and calls the first tower, a good strike, a wave stopped in time and a tower saved at the last moment. Command well, and he will say so!' }
  ]).concat(read('v3.65-commanders-friends') ? [] : [
    { text: '✦ New in Lima Pendekar: Commanders with friends ✦  Each team in a room now has a Commander\'s place. Press Take it, build towers while your friends fight, or command against a friend. A room holds up to 12 people, and bots take the empty places.' },
  ]).concat(read('v3.64-commanders') ? [] : [
    { text: '✦ New in Lima Pendekar: play as the Commander ✦  Nakhoda Idris commands the River from his ship, Panglima Jelutong the Rimba from his lookout. Build towers beside the lanes, make them better, repair them, call a strike and send help, while your five heroes fight.' },
    { text: 'Choose Commander or Hero before the match. Play as a hero and a Commander builds for you too.' }
  ]).concat(read('v3.63-stand-together') ? [] : [
    { text: '✦ New in Lima Pendekar: stand together ✦  Your teammates now run to a tower that is under attack, and to anyone on the team who is in trouble. That means you too! So do the enemy\'s, so win the fight before you push.' },
    { text: 'Stay by your tower: alone it falls much faster. A team that is behind now learns faster to catch up, and the beaten Gergasi hits towers much harder. Playing with friends? Everyone needs this new version.' },
    { text: 'Each piece of a hero\'s health bar is now 100 health, with a stronger line at every 1,000. Your own bar is green, and your health stands in numbers right above it.' }
  ]).concat(read('v3.62-flowing-fighters') ? [] : [
    { text: '✦ New in Lima Pendekar: fighters that flow ✦  Awang Semaun and Kesuma now have a skill of three moves. Press it three times: strike, strike, then leap and knock them down. Hit between the moves for the most harm. All eight heroes move more lively too.' },
    { text: 'And who comes to the upper ring? Sea ghosts, a shadow tiger, a crab king, a lake dragon or a giant scorpion: you never know! Each leaves a different power with the team that beats it.' }
  ]).concat(read('v3.61-item-levels') ? [] : [
    { text: '✦ New in Lima Pendekar: better and better items ✦  Four new items, and every item can now be upgraded twice. Carry a fourth from level 6 and a fifth from level 9.' },
    { text: 'And the Gergasi has found his club, a whole tree trunk! He swings it all the way round, or smashes the ground. Watch for the red mark and step aside.' }
  ]).concat(read('v3.60-sang-murai') ? [] : [
    { text: '✦ New in Lima Pendekar: Sang Murai tells the match ✦  A chatty little bird now sits beside the score and calls the big moments, in Malay with English under it. If you like it quieter, choose Commentator in the match menu.' }
  ]).concat(read('v3.59-mvp') ? [] : [
    { text: '✦ New in Lima Pendekar: an MVP for each team ✦  After every match, the best player of both teams steps onto the stage. Healing, shielding and helping count as well as knockouts, so anyone can earn it.' },
    { text: 'Hit a Tiang Seri, and all of its bots now drop everything and come home to defend it. The same goes for yours. Win a fight first, then strike!' }
  ]).concat(read('v3.58-songs') ? [] : [
    { text: '✦ New in Lima Pendekar: music and stronger sounds ✦  Three songs follow the match: calm gamelan at the start, big drums when the first tower falls or the giant comes, and a fast one when a Tiang Seri can be hit. Turn them off with Music in the match menu.' },
    { text: 'Every weapon, skill and tower now has a clear sound of its own. Listen for a shield that blocks or breaks, your heart when little health is left, and the kentung that calls when your tower is under attack.' }
  ]).concat(read('v3.57-two-worlds') ? [] : [
    { text: '✦ New in Lima Pendekar: two worlds ✦  The left side is now a world of water, with boardwalks, mangroves and houses on stilts. The right side is a world of rimba, with giant trees, ferns and fireflies. And when the Gergasi wakes, the ground shakes!' }
  ]).concat(read('v3.56-towers-fall') ? [] : [
    { text: '✦ New in Lima Pendekar: towers come crashing down ✦  A beaten tower shudders, leans and breaks apart. When a Tiang Seri falls, the camera takes you there to watch it. And a hero who is knocked out now sits down and sees stars.' }
  ]).concat(read('v3.55-tower-powers') ? [] : [
    { text: '✦ New in Lima Pendekar: towers fight back ✦  Outer towers hurl stones, inner towers burn a line of light, and the Tiang Seri does both. The ground is marked first, so step off it. Every second wave is led by Laskar Perkasa, a strongman who shrugs off half of what towers do. Walk behind him!' },
    { text: 'Blows in Lima Pendekar now sweep through the air as they do on the farm, every skill has its own pattern, and the wind moves the trees, the grass and the banners.' }
  ]).concat(read('v3.54-combat-feel') ? [] : [
    { text: '✦ New: heavier fights ✦  An axe, a club or the cangkul lands with a hard shake and a spray of sparks, and a quick blade with a light tap. The arrow under a charging boar now shows how far it will run.' },
    { text: 'Small marks show who is turned to stone, lulled by a song or guarded. On a phone, a fight swaps the farm panel for your health. Outside, grass bends as you walk through it, and you can hear your steps on wood.' }
  ]).concat(read('v3.53-lima-pendekar') ? [] : [
    { text: '✦ New: Lima Pendekar ✦  Five heroes against five, three lanes, and the gelanggang in the middle. Open Gelanggang Rimba and choose Lima Pendekar. Play against bots offline, or with friends on phones and computers. It is a Beta, and still growing.' }
  ]).concat(read('v3.51-meal') ? [] : [
    { text: '✦ New: a meal with Pelita ✦  Feed it raw durian, watch its face and listen to it munch. Then bring the dish it is craving: the picture beside its name on its card shows today\'s dish, and the card says where to find it.' },
    { text: 'On the farm, a watered plant keeps a dark patch at its stem, the path holds puddles in the monsoon, and you and Pelita are easier to see at night.' }
  ]).concat(caughtUp ? [] : [
    { text: '✦ New: Friends ✦  Share your friend code (Friends on the home screen, or in the pause menu), add friends and see who is online. Invite them to a duel in Gelanggang Rimba, or to your farm, with one tap.' },
    { text: 'Played co-op or a duel with someone? They appear under "Played with recently", so you can add them as a friend.' }
  ]).concat(caughtUp || seen === prev ? [] : [
    { text: 'A new home screen: Nenek\'s farm floats over the river at dusk, your farms are listed on the right, and the big button picks Story, Gelanggang Rimba or Play with Friends.' },
    { text: 'The witch of Pulau Kelam has a new name: Mak Lampai (Nek Lampai, once you make peace). The thieves\' mantera at Bukit Kapur is now "Niat ensun matakaki semut ngiring!"' }
  ]).concat(!old || caughtUp || seen === prev || seen === old.id ? [] : old.lines) };
})(window.LC);
