/* Developer-only panel for chapter jumping and gameplay autoplay. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var State = LC.State, story = LC.DevStory, chapters = story.chapters, autoplay = LC.DevAutoplay, run = false;
  var playing = false, chapterSelected = false, activeState = null;
  var total = chapters.reduce(function (n, chapter) { return n + chapter.steps.length; }, 0);
  var dock = document.createElement('div');
  dock.id = 'lc-dev-dock';
  var panel = document.createElement('details');
  panel.id = 'lc-dev-tools'; panel.open = true;
  panel.innerHTML = '<summary>Developer Tools</summary>' +
    '<div class="lc-dev-fields"><label>Chapter <select id="lc-dev-chapter"></select></label>' +
    '<label>Movement speed <select id="lc-dev-speed"><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select></label></div>' +
    '<div class="lc-dev-actions"><button type="button" id="lc-dev-jump" disabled>Jump to chapter</button>' +
    '<button type="button" id="lc-dev-auto" disabled>Start autoplay</button></div>' +
    '<progress id="lc-dev-progress" aria-label="Story progress" hidden></progress>' +
    '<output id="lc-dev-status" role="status">Loading game…</output>' +
    '<p>Chapter jumps use Slot ' + story.slot + '. Speed applies to manual play and autoplay. Move to take control, then resume autoplay from where you left off.</p>';
  var quick = document.createElement('button');
  quick.id = 'lc-dev-quick'; quick.type = 'button'; quick.hidden = true;
  dock.append(panel, quick);
  var style = document.createElement('style');
  style.textContent = '#lc-dev-dock{position:fixed;z-index:15;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);' +
    'display:flex;align-items:flex-start;gap:6px;max-width:calc(100vw - 22px);pointer-events:none}' +
    '#lc-dev-dock.compact{left:max(11px,env(safe-area-inset-left));transform:none}' +
    '#lc-dev-tools{width:min(390px,calc(100vw - 22px));max-height:calc(100vh - 20px);max-height:calc(100dvh - 20px);overflow:auto;box-sizing:border-box;color:#fff0d5;background:#241c34;pointer-events:auto;' +
    'border:1px solid #b49055;border-radius:9px;padding:9px 12px;font:14px/1.35 system-ui,sans-serif;box-shadow:0 5px 18px #0008}' +
    '#lc-dev-tools:not([open]){width:max-content;max-width:calc(100vw - 22px)}#lc-dev-tools summary{cursor:pointer;color:#ffd98e;font-weight:650}' +
    '#lc-dev-tools .lc-dev-fields{display:grid;grid-template-columns:minmax(0,1fr) 118px;gap:9px;margin-top:9px}' +
    '#lc-dev-tools select,#lc-dev-dock button{box-sizing:border-box;min-height:34px;border:1px solid #807099;border-radius:5px;' +
    'background:#35284c;color:inherit;padding:4px 8px;font:inherit}#lc-dev-tools select{display:block;width:100%}' +
    '#lc-dev-dock :focus-visible{outline:2px solid #f9d489;outline-offset:2px}#lc-dev-dock button:not(:disabled){cursor:pointer}' +
    '#lc-dev-dock button:disabled{opacity:.5}#lc-dev-auto:not(:disabled),#lc-dev-dock #lc-dev-quick{background:#654a2d;border-color:#b49055}' +
    '#lc-dev-dock #lc-dev-quick{min-height:39px;color:#fff0d5;font:650 13px system-ui,sans-serif;white-space:nowrap;pointer-events:auto;touch-action:manipulation}' +
    '#lc-dev-tools .lc-dev-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:9px}' +
    '#lc-dev-status{display:block;margin-top:8px;min-height:1.35em}#lc-dev-tools progress{width:100%;margin:7px 0 0;accent-color:#efc17a}' +
    '#lc-dev-tools p{font-size:12px;color:#d6c5db;margin:7px 0 0}';
  document.head.appendChild(style);
  document.body.appendChild(dock);
  var chapterSelect = panel.querySelector('#lc-dev-chapter'), speed = panel.querySelector('#lc-dev-speed');
  var progress = panel.querySelector('#lc-dev-progress'), status = panel.querySelector('#lc-dev-status');
  var jumpButton = panel.querySelector('#lc-dev-jump'), autoButton = panel.querySelector('#lc-dev-auto');
  progress.max = total;
  chapters.forEach(function (chapter, i) { chapterSelect.add(new Option(chapter.n + ' · ' + chapter.name, i)); });
  chapterSelect.value = chapters.findIndex(function (chapter) { return autoplay.supports(chapter.n); });
  ['keydown', 'keyup', 'keypress'].forEach(function (type) {
    dock.addEventListener(type, function (event) { event.stopPropagation(); });
  });
  function syncControls() {
    dock.classList.toggle('compact', !panel.open);
    autoButton.textContent = run ? 'Stop and play' : playing && !chapterSelected ? 'Resume autoplay' : 'Start autoplay';
    quick.textContent = run ? 'Take control' : 'Autoplay';
    quick.hidden = panel.open || !playing || !run && !chapterSelected && !story.current(State.s);
  }
  function collapseTools() {
    if (dock.contains(document.activeElement)) document.activeElement.blur();
    panel.open = false;
    syncControls();
  }
  panel.addEventListener('toggle', syncControls);
  chapterSelect.addEventListener('change', function () { chapterSelected = true; syncControls(); });
  speed.addEventListener('change', function () { autoplay.setSpeed(Number(speed.value)); });

  var title = LC.TitleScene.prototype, titleCreate = title.create;
  title.create = function () {
    titleCreate.apply(this, arguments);
    playing = false; chapterSelected = false;
    if (run) autoplay.stop('Autoplay stopped at the title screen.');
    jumpButton.disabled = autoButton.disabled = false;
    if (status.textContent === 'Loading game…') status.textContent = 'Choose a chapter to test.';
    syncControls();
  };
  var createUI = LC.UIScene.prototype.create;
  LC.UIScene.prototype.create = function () {
    createUI.apply(this, arguments);
    playing = true;
    if (activeState !== State.s) { activeState = State.s; chapterSelected = false; }
    jumpButton.disabled = run; autoButton.disabled = false;
    syncControls();
  };

  function available() {
    var scenes = LC.game && LC.game.scene;
    if (!scenes || !scenes.isActive('Title') && !scenes.isActive('World')) return false;
    if (LC.Net.active() || LC.Lobby.isOpen) { status.textContent = 'Leave co-op to use a developer checkpoint.'; return false; }
    if (scenes.isActive('Title') && scenes.getScene('Title').starting) return false;
    var world = scenes.getScene('World');
    return !scenes.isActive('World') || !world.leaving && !world.sleeping;
  }
  function stopWorld() {
    var scenes = LC.game.scene;
    if (scenes.isActive('UI')) { scenes.getScene('UI').closeModal(); scenes.stop('UI'); }
    scenes.stop('World');
  }
  function play(chapter) {
    var scenes = LC.game.scene, data = story.entry(State.s, chapter ? chapter.n : 0);
    scenes.stop('Title');
    LC.Audio.init();
    scenes.start('World', data);
  }
  function fresh(index) {
    if (LC.game.scene.isActive('World')) State.save();
    stopWorld();
    var chapter = chapters[index], s = story.checkpoint(chapter.n);
    story.entry(s, chapter.n);
    State.save();
    return s;
  }
  function jump() {
    if (!available()) return;
    try {
      var index = +chapterSelect.value, chapter = chapters[index];
      fresh(index);
      chapterSelected = false;
      progress.hidden = true;
      status.textContent = 'Playing Chapter ' + chapter.n + ' · ' + chapter.name;
      play(chapter); collapseTools();
    } catch (error) { handleFailure(error); }
  }
  function start() {
    if (!available()) return;
    var i = +chapterSelect.value, selected = chapters[i];
    var inWorld = LC.game.scene.isActive('World'), current = inWorld && story.current(State.s);
    var active = inWorld && (!chapterSelected || selected === current);
    var chapter = active ? current : selected;
    if (!chapter) { status.textContent = 'Story complete.'; return; }
    if (!autoplay.supports(chapter.n)) { status.textContent = 'Chapter ' + chapter.n + ' is available for manual play.'; return; }
    try {
      if (!active) { fresh(i); play(chapter); }
      chapterSelected = false;
      run = jumpButton.disabled = chapterSelect.disabled = true;
      progress.hidden = false;
      status.textContent = 'Starting Chapter ' + chapter.n + '…';
      autoplay.setSpeed(Number(speed.value));
      autoplay.start(showProgress, finish);
      collapseTools();
    } catch (error) { handleFailure(error); }
  }
  function showProgress(n, step, action) {
    var label = 'Chapter ' + n + ' · ' + action;
    if (status.textContent !== label) status.textContent = label;
    var chapter = String(chapters.findIndex(function (ch) { return ch.n === n; }));
    if (chapterSelect.value !== chapter) chapterSelect.value = chapter;
    var passed = chapters.slice(0, +chapter).reduce(function (count, ch) { return count + ch.steps.length; }, step);
    if (progress.value !== passed) progress.value = passed;
  }
  function finish(message) {
    run = false;
    jumpButton.disabled = chapterSelect.disabled = false;
    status.textContent = message;
    if (message === 'Story complete.') progress.value = total;
    State.save();
    collapseTools();
  }
  function handleFailure(error) {
    if (run) autoplay.stop('Autoplay stopped.');
    var scenes = LC.game.scene;
    if (!scenes.isActive('Title') && !scenes.isActive('World')) scenes.start('Title');
    status.textContent = 'Developer checkpoint failed. ' + error.message;
    console.error(error);
  }
  jumpButton.addEventListener('click', jump);
  function toggleAutoplay() { if (run) autoplay.stop('Autoplay stopped. You have control.'); else start(); }
  autoButton.addEventListener('click', toggleAutoplay);
  quick.addEventListener('click', toggleAutoplay);

  var wildFields = document.createElement('details');
  wildFields.innerHTML = '<summary>Tanah Luas</summary>' +
    '<div class="lc-dev-fields"><label>Trip seed <input type="number" min="0" max="4294967295" id="lc-wild-seed" placeholder="Random"></label>' +
    '<button type="button" id="lc-wild-jump">Jump to landing</button>' +
    '<label>World X <input type="number" id="lc-wild-x" value="850"></label>' +
    '<label>World Y <input type="number" id="lc-wild-y" value="0"></label>' +
    '<button type="button" id="lc-wild-teleport">Teleport</button><button type="button" id="lc-wild-epoch">Advance epoch</button>' +
    '<label>Landmark <select id="lc-wild-landmark"></select></label><button type="button" id="lc-wild-visit">Visit landmark</button>' +
    '<label>Boss <select id="lc-wild-boss"></select></label><button type="button" id="lc-wild-summon">Summon boss</button></div>';
  panel.insertBefore(wildFields, status);
  style.textContent += '#lc-dev-tools input{box-sizing:border-box;width:100%;min-height:32px;border:1px solid #807099;border-radius:5px;background:#35284c;color:inherit;padding:4px;font:inherit}';
  var X = LC.Wild;
  function field(name) { return wildFields.querySelector('#lc-wild-' + name); }
  var boss = field('boss'), landmark = field('landmark');
  Object.keys(X.encounters).forEach(function (id) { landmark.add(new Option(X.finds[id].name, id)); });
  Object.keys(X.trophies).forEach(function (kind) { boss.add(new Option(LC.ENEMIES[kind].name, kind)); });
  field('jump').onclick = function () {
    if (!available()) return;
    try {
      if (run) autoplay.stop('Opening Tanah Luas.');
      if (LC.game.scene.isActive('World')) State.save();
      stopWorld();
      var s = story.checkpoint(20);
      LC.StoryCheckpoints.complete(s, chapters.find(function (ch) { return ch.n === 20; }));
      Object.assign(s.quests, { c20tamat: s.day - 1, c20epi: true, c20hatch: s.day - LC.C20.anak.grown - 2 });
      s.flags.introDone = true; s.minutes = 9 * 60;
      State.add('kompas', 1); State.add('khemah', 1);
      var seed = field('seed').value;
      X.start(s, seed === '' ? undefined : Number(seed));
      s.wild.note = true; s.area = X.ID;
      State.save();
      LC.game.scene.stop('Title');
      LC.Audio.init();
      LC.game.scene.start('World', { area: X.ID });
      status.textContent = 'Tanah Luas · seed ' + s.wild.trip;
      collapseTools();
    } catch (error) { handleFailure(error); }
  };
  function wildWorld() {
    var w = LC.game.scene.getScene('World');
    if (!LC.game.scene.isActive('World') || w.area !== X.ID || w.leaving || w.sleeping) {
      status.textContent = 'Jump to the Tanah Luas landing first.';
      return null;
    }
    return w;
  }
  field('epoch').onclick = function () {
    var w = wildWorld();
    if (!w) return;
    w.S.wild.offset++;
    status.textContent = 'Epoch ' + (X.epoch(w.S) + w.S.wild.offset) + '. Leave the area to see it shift.';
  };
  field('teleport').onclick = function () {
    var w = wildWorld();
    if (!w) return;
    var x = Math.trunc(Number(field('x').value)), y = Math.trunc(Number(field('y').value));
    if (!Number.isSafeInteger(x) || !Number.isSafeInteger(y) || Math.abs(x) > 1e8 || Math.abs(y) > 1e8) return;
    wildTeleport(w, x, y);
  };
  field('visit').onclick = function () {
    var w = wildWorld(), site = X.encounters[landmark.value];
    if (!w || !site) return;
    if (site.time) w.S.minutes = 20 * 60;
    wildTeleport(w, site.cx * X.N + site.x, site.cy * X.N + site.y);
  };
  function wildTeleport(w, x, y) {
    var o = X.origin(x, y);
    w.ui.closeModal();
    w.enemies.slice().forEach(function (e) { w.wildRemoveEnemy(e); });
    w.wildShift(o.cx, o.cy);
    var p = w.tilePx({ x: x - o.cx * X.N, y: y - o.cy * X.N });
    if (w.blockedAt(p.x, p.y)) p = w.tilePx({ x: X.N * 3 + 15, y: y - o.cy * X.N });
    w.player.setPosition(p.x, p.y);
    w.cameras.main.centerOn(p.x, p.y);
    w.wildScene.shadowReady = 0;
    w.wildScene.check = 0;
    State.save();
    status.textContent = 'Teleported to ' + Math.round(w.S.wild.pos.x) + ', ' + Math.round(w.S.wild.pos.y);
    collapseTools();
  }
  field('summon').onclick = function () {
    var w = wildWorld();
    if (!w) return;
    if (LC.wildDistance(w) < 200) { status.textContent = 'Teleport more than 200 m from the landing first.'; return; }
    var p = LC.wildCoordinates(w), cx = X.chunkAt(p.x), cy = X.chunkAt(p.y), c = w.areaLayout.chunks.get(X.key(cx, cy));
    var at = w.randomFree(w.wildZone(w.player, 6));
    if (w.blockedAt(at.x, at.y) || w.enemies.length >= 12) return;
    var e = w.wildSpawn(boss.value, at, c, { key: 'devBoss', boss: true, sea: boss.value === 'wild_siren' });
    if (!e) { status.textContent = 'That boss is already nearby.'; return; }
    w.wildOmen(e, c);
    status.textContent = boss.options[boss.selectedIndex].text + ' is nearby.';
    collapseTools();
  };
})(window.LC);
