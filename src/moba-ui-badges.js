/* Lima Pendekar: MVP badges on the screen. A profile card over any page of the game (yours, a friend's, or somebody's in a room), the medal
 * beside a name, and the news on the MVP page. The rules are in moba-badges.js, the pictures in moba-badge-art.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var B = LC.MobaBadges, A = LC.MobaBadgeArt, S = LC.Moba, el = null, shown = null, sent = '', before = null;
  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function sfx(id) { if (LC.Audio && LC.Audio.sfx) { try { LC.Audio.sfx(id); } catch (e) { /* audio not ready */ } } }
  function times(n) { return n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times'; }
  function rankName(n) { var r = B.rank(n); return r ? B.ranks[r - 1].name + ' MVP' : 'No medal yet'; }

  // ------------------------------------------------------------------ the profile card
  function me() {   // somebody's look from the story, on a canvas
    var s = LC.game.scene.getScene('Title'), id = shown.card ? shown.card.l : 0, c = document.createElement('canvas'), f, k = LC.Art.plKey(id) + '_down_0';
    LC.Art.ensurePlayer(s, id, true); f = s.textures.get(k).get();
    c.width = f.cutWidth; c.height = f.cutHeight; c.getContext('2d').drawImage(f.source.image, f.cutX, f.cutY, f.cutWidth, f.cutHeight, 0, 0, f.cutWidth, f.cutHeight);
    c.className = 'mvp-pic'; c.style.height = '104px'; return c;
  }
  function fact(label, value) { var d = make('div', 'fact'); d.appendChild(make('b', '', value)); d.appendChild(make('small', '', label)); return d; }
  function draw() {
    var q = shown.card, mine = shown.mine, card = make('div', 'card'), top = make('div', 'top'), who = make('div', 'who'), say = make('p', 'say');
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', mine ? 'Your badges' : shown.name + '\'s badges');
    var r = q ? B.rank(q.n) : 0, next = q && B.next(q.n), stage = make('div', 'stage rank' + r + (q ? '' : ' unknown'));
    stage.appendChild(me()); top.appendChild(stage);
    var medal = make('div', 'medal' + (r > 3 ? ' shine' : '')); medal.appendChild(A.img('rank' + r, 3)); top.appendChild(medal);
    who.appendChild(make('h2', '', shown.name + (mine ? ', you' : '')));
    var title = make('p', 'rank', q ? rankName(q.n) : 'Lima Pendekar'); if (r) title.style.color = B.ranks[r - 1].css; who.appendChild(title);
    if (!q) who.appendChild(make('p', '', 'Their badges show here once they play with the newest version.'));
    else {
      who.appendChild(make('p', '', q.n ? 'Best of the team ' + times(q.n) + (q.f ? ', ' + (q.f === q.n ? 'all' : times(q.f)) + ' with friends' : '') : mine ? 'Be the MVP, the best of your team, in Lima Pendekar 5v5.' : 'Not the MVP yet. Play together!'));
      if (next) {
        var bar = make('div', 'bar'), fill = make('i'); fill.style.width = Math.round((q.n - next.from) / (next.at - next.from) * 100) + '%'; bar.appendChild(fill); who.appendChild(bar);
        who.appendChild(make('small', '', next.need + ' more for ' + next.name));
      } else who.appendChild(make('small', '', 'The highest medal there is'));
    }
    top.appendChild(who); card.appendChild(top);
    if (q) {
      var facts = make('div', 'facts');
      facts.appendChild(fact('matches', q.p)); facts.appendChild(fact('won', q.w)); facts.appendChild(fact('MVP in a row', q.r));
      if (q.h) facts.appendChild(fact('best hero, MVP ' + times(q.k), q.h === 'own' ? 'My Hero' : LC.MobaData.heroes[q.h].short));
      card.appendChild(facts);
      var row = make('div', 'coins');
      B.order.forEach(function (id) {
        var S = B.special[id], got = q.b.indexOf(id) >= 0, b = make('button', 'coin' + (got ? '' : ' no') + (got && q.s === id ? ' on' : ''));
        b.type = 'button'; b.dataset.id = id; b.appendChild(A.img(id + (got ? '' : '-'), 2)); b.appendChild(make('span', '', S.name));
        b.onclick = function () {
          var worn = mine && got && B.wear(id);
          sfx('click'); if (worn) { shown.card = B.card(); draw(); el.querySelector('.coin.on').focus(); }
          el.querySelector('.say').textContent = S.name + ': ' + S.how.charAt(0).toLowerCase() + S.how.slice(1) + '.' + (worn ? ' Now it shows beside your name.' : got ? '' : ' Not earned yet.');
        };
        row.appendChild(b);
      });
      card.appendChild(row);
      say.textContent = mine ? q.b.length ? 'Tap a badge you have to wear it beside your name.' : 'Tap a badge to see how to get it.' : 'Tap a badge to see what it is for.'; card.appendChild(say);
    }
    var shut = make('button', 'shut', 'Close'); shut.type = 'button'; shut.onclick = close; card.appendChild(shut);
    el.replaceChildren(card);
  }
  // who: { name, card, mine }. Without anybody: you
  function open(who) {
    shown = who || { name: LC.Net.savedName() || 'Friend', card: B.card(), mine: true };
    if (!el) {
      el = make('div'); el.id = 'profile'; document.body.appendChild(el);
      el.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); e.stopPropagation(); });
      el.addEventListener('pointerdown', function (e) { if (e.target === el) close(); });
    }
    draw(); el.classList.add('open'); sfx('click');
    var keys = LC.game.input.keyboard; before = keys ? keys.enabled : null; if (keys) keys.enabled = false;
    el.querySelector('.shut').focus({ preventScroll: true });
  }
  function close() {
    if (!shown) return;
    shown = null; el.classList.remove('open'); sfx('click');
    if (before !== null) LC.game.input.keyboard.enabled = before;
  }
  // the medal and the badge worn beside it, for a line of a page. null: nothing to show
  function chips(card) {
    if (!card || !card.n) return null;
    var s = make('span', 'mvp-chips'); s.appendChild(A.img('rank' + B.rank(card.n), 1)); s.appendChild(make('b', '', card.n)); if (card.s) s.appendChild(A.img(card.s, 1));
    s.title = rankName(card.n) + ', ' + times(card.n) + (card.s ? '. ' + B.special[card.s].name : ''); return s;
  }
  LC.Profile = { open: open, close: close, chips: chips, get isOpen() { return !!shown; } };

  // whoever is online with you sees what is new at once
  B.onChange(function () {
    var c = B.card(), now = JSON.stringify(c);
    if (now === sent) return;
    sent = now;
    if (LC.Friends) LC.Friends.share();
    if (LC.MobaNet.current) LC.MobaNet.current.show(c);
    var t = LC.game && LC.game.scene.getScene('Title');
    if (t && t.lobInfo && (t.sys.isActive() || t.sys.isPaused())) t.refreshLobby();   // the medal on the home screen
  });

  // ------------------------------------------------------------------ inside the 5v5
  Object.assign(LC.MobaUIScene.prototype, {
    badge: function (x, y, id, zoom) { var im = this.add.image(Math.round(x), Math.round(y), A.tex(this, id)).setScale(zoom || 1); this.screen.add(im); return im; },
    // the medal, how many times, and the badge worn: from x to the right, in at most `room` px. How wide it became
    badgeLine: function (x, y, card, room) {
      if (!card || !card.n) return 0;
      var w = 38, n;
      if (room < w) return 0;
      this.badge(x + 19, y, 'rank' + B.rank(card.n));
      n = this.label(x + w + 3, y, String(card.n), 22, B.ranks[B.rank(card.n) - 1].css); if (w + 3 + n.width > room) { n.destroy(); return w; }
      w += 3 + n.width;
      if (card.s && w + 36 <= room) { this.badge(x + w + 21, y, card.s); w += 36; }
      return w;
    },
    openBadges: function (who) { this.letGo(); LC.Profile.open(who); },
    // a match is over: is there something new? Once for each match
    countMvp: function () {
      var W = this.world, h = this.hero();
      this.mvpNews = null; this.mvpRang = false;
      if (W.chief || !h) return;
      this.mvpNews = B.end({ mvp: S.mvp(W.m)[h.team].id === h.id, kind: h.kind, falls: h.falls, most: h.most, level: W.level, friends: !!this.room && this.room.people.length > 1 });
    },
    mvpSay: function () {   // the line under Victory
      var q = this.mvpNews, list = (q.up ? [B.ranks[q.rank - 1].name + ' MVP'] : []).concat(q.fresh.map(function (id) { return B.special[id].name; }));
      return list.length ? (list.length > 1 ? 'New badges: ' : 'New badge: ') + list.join(', ') + '!' : 'You are the best of your team! MVP number ' + q.n;
    },
    friendMedal: function (h) {   // a friend in the room is the MVP: everyone sees their medal. null for a bot, and for an older version
      var p = this.room && !h.bot && this.room.people.find(function (o) { return !o.lead && o.name === h.name && o.hero === h.kind; }), c = p && p.mvp;
      return c && c.n ? { n: c.n, rank: B.rank(c.n), fresh: [] } : null;
    },
    // beside the hero on the stage: the medal on the right with its number, and what else is new on the left
    mvpBadges: function (mid, y, half, q) {
      var self = this, calm = this.world.calm, x = mid + half - 48, list = [];
      list.push(this.badge(x, y + 66, 'rank' + q.rank, 2)); this.label(x, y + 126, 'x ' + q.n, 26, B.ranks[q.rank - 1].css, { ox: 0.5, stroke: 4 });
      q.fresh.slice(0, 3).forEach(function (id, i) { list.push(self.badge(mid - half + 42, y + 40 + i * 62, id, 2)); });
      if (calm || this.time.now - this.mvpAt > 1500) return;
      list.forEach(function (im, i) { var s = im.scaleX; im.setScale(0.01); self.tweens.add({ targets: im, scaleX: s, scaleY: s, delay: 500 + i * 260, duration: 420, ease: 'Back.easeOut' }); });
      if (!this.mvpRang) { this.mvpRang = true; this.time.delayedCall(560, function () { if (self.panel === self.drawMvp) LC.MobaSound.play('cahaya', 0.8, 0, false); }); }
    }
  });
})(window.LC);
