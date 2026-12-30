/* The loading screen (v3.95): a page over everything that says what is being made ready, with a bar and a percentage.
 * It is for work that used to freeze the picture: painting Lima Pendekar (2 seconds on a computer, 10 and more on a small
 * phone), opening Gelanggang Rimba, and starting a match. The percentage is real: long work is done a slice at a time,
 * and between two slices the page shows how far it has come. Each ten percent rings one note higher.
 *
 *   LC.Loading.run({ title, sub, tips, least, steps: [{ say, share, work }], fail })
 *
 * work(): does it at once, or is a generator that yields how much of it is done (0 to 1), or nothing to wait for the next
 * frame. share: how much of the whole it is. least: milliseconds the page stays at the least, so that it never only flashes.
 * late: the step waits until the bar has caught up, for what should not go on unseen behind the page.
 * run() while the page is already open: the new steps come after the others, on the same page. */
window.LC = window.LC || {};
LC.Loading = (function (LC) {
  'use strict';
  var SLICE = 60, HOLD = 190, FADE = 200;   // milliseconds: one slice of work, how long 100% stays, and how long the page fades
  var el = null, parts = {}, job = null, closing = 0;

  function make(tag, name, parent) { var e = document.createElement(tag); e.className = name; parent.appendChild(e); return e; }
  function build() {
    el = document.createElement('div'); el.id = 'loading';
    var box = make('div', 'box', el);
    parts.title = make('h2', 'title', box); parts.sub = make('p', 'sub', box);
    parts.n = make('div', 'n', box);
    var rail = parts.rail = make('div', 'rail', box);
    rail.setAttribute('role', 'progressbar'); rail.setAttribute('aria-valuemin', '0'); rail.setAttribute('aria-valuemax', '100'); rail.setAttribute('aria-label', 'Loading');
    parts.fill = make('i', '', make('div', 'bar', rail)); parts.run = make('div', 'run', rail); parts.ghost = make('canvas', '', parts.run);
    parts.say = make('p', 'say', box); parts.tip = make('p', 'tip', box);
    document.body.appendChild(el);
  }
  function ghost() {   // Pelita flies along the bar
    var T = LC.game.textures, k = LC.ghostTex ? LC.ghostTex(2, 'happy') : '', c = parts.ghost, f;
    f = T.getFrame(T.exists(k) ? k : 'ghost_2_happy'); if (!f) return;
    c.width = f.cutWidth; c.height = f.cutHeight; c.style.width = f.cutWidth * 2 + 'px';
    c.getContext('2d').drawImage(f.source.image, f.cutX, f.cutY, f.cutWidth, f.cutHeight, 0, 0, f.cutWidth, f.cutHeight);
  }
  // nothing under the page may hear a key: Enter would press the button that is still there. Shortcuts of the browser work
  function block(e) { e.stopImmediatePropagation(); if (!e.ctrlKey && !e.metaKey && !e.altKey && !/^F\d+$/.test(e.key)) e.preventDefault(); }

  function pause(ms) { return new Promise(function (f) { setTimeout(f, ms); }); }
  function frame() { return new Promise(function (f) { var t = setTimeout(f, 100); requestAnimationFrame(function () { clearTimeout(t); setTimeout(f, 0); }); }); }   // a hidden page has no frames

  // while something is being painted the game sleeps: drawing the hidden scene between the slices took longer than the painting itself
  function sleep(on) { var L = LC.game.loop; if (on && L.running) L.sleep(); else if (!on && !L.running) L.wake(); }

  function draw(j) {
    if (job !== j) return;   // the page belongs to a newer run
    var t = performance.now(), n, ten;
    j.shown = Math.max(j.shown, Math.min(j.at, (t - j.from) / j.least * 100)); n = Math.floor(j.shown);
    if (n === j.n) return;
    j.n = n; parts.n.textContent = n + '%'; parts.rail.setAttribute('aria-valuenow', n);
    parts.fill.style.transform = 'scaleX(' + n / 100 + ')'; parts.run.style.transform = 'translateX(' + n + '%)';
    ten = Math.floor(n / 10);
    if (ten > j.ten && ten < 10 && t - j.rang > 40) { j.ten = ten; j.rang = t; LC.Audio.loadStep(ten); }
  }
  function add(o) {
    parts.title.textContent = o.title; parts.sub.textContent = o.sub || '';
    parts.tip.textContent = o.tips && o.tips.length ? o.tips[Math.floor(Math.random() * o.tips.length)] : '';
    o.steps.forEach(function (s) { job.total += s.share; job.steps.push({ say: s.say, share: s.share, work: s.work, late: s.late, fail: o.fail }); });
  }
  async function step(j, s) {
    var it = s.work(), from = performance.now(), q, wait;
    if (!it || !it.next) return;
    while (!(q = it.next()).done) {
      wait = q.value === undefined;
      if (!wait) j.at = Math.max(j.at, Math.min(99, (j.did + s.share * q.value) / j.total * 100));
      if (!wait && performance.now() - from < (document.hidden ? 400 : SLICE)) continue;   // a hidden page gets its turn only once a second
      sleep(!wait); draw(j); await (wait ? frame() : pause(0)); from = performance.now();
    }
    sleep(false);
  }
  async function work(j) {
    var i = 0, s, bad = null;
    window.addEventListener('keydown', block, true);
    await frame(); await frame();   // the page has to be there before the work begins
    try {
      do {
        for (; i < j.steps.length; i++) {
          s = j.steps[i]; parts.say.textContent = s.say; draw(j); await pause(0);
          while (s.late && j.shown < j.at) { await frame(); draw(j); }
          await step(j, s);
          j.did += s.share; j.at = Math.max(j.at, Math.min(99, j.did / j.total * 100)); draw(j);
        }
        await frame();   // the first picture of what comes next is drawn under the page
      } while (i < j.steps.length);
      j.over = true; j.at = 100;
      while (draw(j), job === j && j.shown < 100) await frame();
      if (job === j) { parts.say.textContent = 'Ready!'; LC.Audio.sfx('loadDone'); await pause(HOLD); }
    } catch (e) { bad = e; sleep(false); }
    if (job === j) {   // nobody has opened it again since
      job = null; window.removeEventListener('keydown', block, true);
      el.classList.add('gone'); closing = setTimeout(function () { el.classList.remove('open', 'gone'); }, FADE);
    }
    if (bad) { console.error(bad); if (s && s.fail) s.fail(bad); }
  }
  function run(o) {
    if (!el) build();
    if (job && !job.over) { add(o); return; }
    clearTimeout(closing); el.classList.remove('gone');
    job = { steps: [], total: 0, did: 0, at: 0, shown: 0, n: -1, ten: 0, rang: 0, from: performance.now(), least: o.least || 650, over: false };
    add(o); ghost(); parts.say.textContent = o.steps[0].say; draw(job);
    el.classList.add('open');
    work(job);
  }
  return { run: run, get isOpen() { return !!job; } };
})(window.LC);
