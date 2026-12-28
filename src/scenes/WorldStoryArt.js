/* Presentation only: companion poses, canopy visibility and bees at the tualang nests. */
(function (LC) {
  'use strict';
  var W = LC.WorldScene.prototype, create = W.create;
  W.create = function (data) {
    create.call(this, data);
    var self = this;
    this.storyTrees = this.objects.filter(function (o) { return o.tex === 'tualang'; }).map(function (o) {
      return { image: self.objImgs[o.id], bees: self.add.graphics().setDepth((o.y + (o.h || 1)) * 16 + 1), phase: o.x * .7 };
    }).filter(function (t) { return !!t.image; });
    this.storyArtAt = 0;
  };
  function locomotion(scene, spr, prefix) {
    if (!spr || !spr.active) return;
    var last = spr.storyPosition, now = scene.time.now;
    spr.storyPosition = [spr.x, spr.y];
    if (now < (spr.storyActionUntil || 0)) return;
    var moving = last && Math.hypot(spr.x - last[0], spr.y - last[1]) > .4;
    if (moving) spr.storyWalkUntil = now + 150;
    var key = now < (spr.storyWalkUntil || 0) ? 'story_' + prefix + '_walk' : prefix + '_idle';
    if (scene.anims.exists(key) && (!spr.anims.currentAnim || spr.anims.currentAnim.key !== key)) spr.play(key);
  }
  function action(scene, spr, prefix, move) {
    if (!spr || !spr.active) return;
    var key = 'story_' + prefix + '_' + move;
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
    if (!this.sleeping && !this.leaving) {
      locomotion(this, this.buddy && this.buddy.spr, 'npc_badangK');
      locomotion(this, this.nek && this.nek.spr, 'npc_lampir');
    }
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
