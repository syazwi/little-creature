/* Story footwork, companion actions, canopy visibility and bees at the tualang nests. */
(function (LC) {
  'use strict';
  var W = LC.WorldScene.prototype, create = W.create;
  W.create = function (data) {
    // Chapters also spawn people mid-scene. Watch only their sprites, including
    // cutscene actors, and sample after both movement scripts and tweens run.
    var events = this.events, walkers = this.storyWalkers = new Map();
    function watch(spr) {
      if (!spr.anims || !spr.texture) return;
      var key = spr.texture.key;
      if (/^(?:npc\d*_|mirror18_|pendekar_hangtuah_)/.test(key) || LC.StoryFolk.looks[key]) {
        walkers.set(spr, { x: spr.x, y: spr.y, distance: 0, until: 0 });
      }
    }
    function forget(spr) { walkers.delete(spr); }
    events.on('addedtoscene', watch);
    events.on('removedfromscene', forget);
    events.on('postupdate', this.updateStoryWalks, this);
    events.once('shutdown', function () {
      events.off('addedtoscene', watch);
      events.off('removedfromscene', forget);
      events.off('postupdate', this.updateStoryWalks, this);
      walkers.clear();
    }, this);
    create.call(this, data);
    var self = this;
    this.storyTrees = this.objects.filter(function (o) { return o.tex === 'tualang'; }).map(function (o) {
      return { image: self.objImgs[o.id], bees: self.add.graphics().setDepth((o.y + (o.h || 1)) * 16 + 1), phase: o.x * .7 };
    }).filter(function (t) { return !!t.image; });
    this.storyArtAt = 0;
  };
  W.updateStoryWalks = function (time) {
    this.storyWalkers.forEach(function (state, spr) {
      var dx = spr.x - state.x, dy = spr.y - state.y, moved = Math.hypot(dx, dy);
      if (!spr.active || !spr.visible || spr.storyFloating || spr.anims.isPaused || time < spr.storyActionUntil) {
        state.x = spr.x; state.y = spr.y; state.distance = state.until = 0; return;
      }
      if (spr.storyActionUntil) {
        spr.storyActionUntil = 0;
        spr.play(spr.storyActionIdle);
      }
      // A tremble or an idle bob is only a pixel or two. Keep the original
      // position until the actor leaves it, even for very slow sleepwalkers.
      if (!state.until && !state.frame && moved <= 2) return;
      state.x = spr.x; state.y = spr.y;
      var key = spr.texture.key, anim = spr.anims.currentAnim;
      if (spr.anims.isPlaying && anim && !/_(idle|walk|run)$/.test(anim.key)) return;
      if (key !== state.frame && state.source !== key) {
        // A sleeper waking up, a disguise or a transformation can change the
        // person on the same sprite. Leave special poses (e.g. Maya crying) alone.
        var base = key.replace(/_(?:[01]|w[1-4]|step[12]|r[01])$/, '');
        if (base === key && !/_asleep$/.test(key)) return;
        state.source = key;
        if (base !== state.base) {
          state.base = base; state.walk = undefined; state.distance = state.until = 0;
          state.rest = /_asleep$/.test(base) ? base : base + '_0';
        }
      }
      // Count subpixel steps, allow a short gap between rounded positions,
      // and never play a stride for a teleport.
      if (moved > 32) state.until = 0;
      else if (moved > .001) {
        state.distance += moved / (Math.abs(spr.scaleX) || 1);
        state.until = time + 110;
      }
      if (time >= state.until) {
        if (key === state.frame) spr.setTexture(state.rest);
        state.frame = null; state.distance = state.until = 0;
        return;
      }
      if (state.walk === undefined || state.fright !== spr.storyFright) {
        state.fright = spr.storyFright;
        state.walk = LC.StoryArt.walk(this, state.base, state.fright);
      }
      var walk = state.walk;
      if (!walk) return;
      if (Math.abs(dx) > .1) spr.setFlipX(dx < 0);
      // Keep the chapter's animation running underneath so dialogue, stops
      // and attacks remain in control of the sprite.
      state.frame = walk.keys[Math.floor(state.distance / walk.stride * walk.keys.length) % walk.keys.length];
      if (key !== state.frame) spr.setTexture(state.frame);
    }, this);
  };
  function action(scene, spr, prefix, move) {
    if (!spr || !spr.active) return;
    var key = 'story_' + prefix + '_' + move;
    spr.storyActionIdle = prefix + '_idle';
    spr.storyActionUntil = scene.time.now + 360;
    spr.play(key);
  }
  var punch = W.badangPunch;
  W.badangPunch = function (e) { action(this, this.buddy && this.buddy.spr, 'npc_badangK', 'attack'); return punch.call(this, e); };
  var pepper = W.nekThrow;
  W.nekThrow = function (e) { action(this, this.nek && this.nek.spr, 'npc_lampir', 'cast'); return pepper.call(this, e); };
  var update = W.update;
  W.update = function (time, delta) {
    update.call(this, time, delta);
    if (!this.player || !this.storyTrees || this.time.now < this.storyArtAt) return;
    this.storyArtAt = this.time.now + 80;
    var p = this.player, preset = LC.Display.preset(), secs = this.time.now / 1000, view = this.cameras.main.worldView, calm = this.windCalm;
    this.storyTrees.forEach(function (tree) {
      var im = tree.image, g = tree.bees;
      if (!im.active) return;
      var behind = Math.abs(p.x - im.x) < 37 && p.y < im.y - 10 && p.y > im.y - 125;
      im.setAlpha(behind ? .42 : 1); g.clear();
      if (!preset.flicker || calm || !im.visible || im.x < view.left - 80 || im.x > view.right + 80 || im.y < view.top || im.y > view.bottom + 128) return;
      for (var i = 0; i < (preset.density > .6 ? 5 : 2); i++) {
        var t = secs * 2 + tree.phase + i * 1.8, nest = i % 2 ? [-17, -77] : [17, -67];
        var x = Math.round(im.x + nest[0] + Math.cos(t) * (7 + i)), y = Math.round(im.y + nest[1] + Math.sin(t * 2) * 4);
        g.fillStyle(0x201d1c, im.alpha).fillRect(x - 1, y, 3, 2);
        g.fillStyle(0xf4d582, im.alpha).fillRect(x, y, 1, 2);
        g.fillStyle(0xe9edd2, im.alpha * .7).fillRect(x - 1, y - 1, 1, 1);
      }
    });
  };
})(window.LC);
