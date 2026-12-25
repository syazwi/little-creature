/* Lima Pendekar: its three songs, and when each one plays (v3.58). The recordings are in moba-songs.js, which is fetched
 * when the 5v5 opens. Until they are ready, or if they cannot be played, the battle song of audio.js plays as before.
 * A song takes over on the next bar line of the one before it, so the beat never stumbles. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var A = LC.Audio, FILE = 'src/moba-songs.js', ORDER = ['start', 'mid', 'final'];
  var LEVEL = { start: 0.42, mid: 0.38, final: 0.42 };   // of the "battle music" volume
  var MOOD = { '': [1, 20000], hush: [0.5, 1500], far: [0.6, 700] };   // hush: paused or at the results. far: you are knocked out
  var bufs = {}, busy = {}, dead = {}, asked = false, now = null, want = '', mood = '', g = null;
  var M = LC.MobaMusic = { stage: function () { return now ? now.id : ''; }, wants: function () { return want; }, held: function () { return Object.keys(bufs); } };

  function songs() { return LC.MOBA_SONGS || null; }
  function fetchSongs() {   // the one-file game has them inside already
    if (asked || songs()) return;
    asked = true;
    var s = document.createElement('script');
    s.src = FILE; s.onload = function () { ready(want); }; s.onerror = function () { asked = false; s.remove(); };
    document.head.appendChild(s);
  }
  function ready(id) {   // decodes one song. At 32 kHz, so that it takes little memory on a phone
    if (!id || bufs[id] || busy[id] || dead[id] || !songs() || !A.ctx) return;
    busy[id] = true;
    var bin = atob(songs()[id].mp3), u = new Uint8Array(bin.length), i, OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, c;
    for (i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    try { c = new OC(2, 1, 32000); } catch (e) { c = A.ctx; }
    function done(b) { delete busy[id]; bufs[id] = b; }
    function fail() { delete busy[id]; dead[id] = true; }
    try { var p = c.decodeAudioData(u.buffer, done, fail); if (p && p.catch) p.catch(function () {}); } catch (e) { fail(); }
  }
  function graph() {   // song -> level -> duck -> mood -> tone -> out
    var c = A.ctx;
    if (g && g.ctx === c) return g;
    g = { ctx: c, bus: c.createGain(), duck: c.createGain(), mood: c.createGain(), lp: c.createBiquadFilter(), low: c.createBiquadFilter() };
    g.bus.gain.value = 0;
    g.lp.type = 'lowpass'; g.lp.frequency.value = 20000;
    g.low.type = 'lowshelf'; g.low.frequency.value = 210; g.low.gain.value = LC.MOBILE ? -9 : -3;   // a phone cannot play deep drums, only waste its strength on them
    g.bus.connect(g.duck); g.duck.connect(g.mood); g.mood.connect(g.lp); g.lp.connect(g.low); g.low.connect(A.master);
    mood = '';
    return g;
  }
  function start(id) {
    var s = songs()[id], c = A.ctx, t = c.currentTime, q = graph(), at = t + 0.06, src = c.createBufferSource(), v = c.createGain(), old = now;
    if (old) { old.old = null; var bar = 240 / old.bpm; at = old.t0 + Math.ceil((t + 0.12 - old.t0) / bar) * bar; }
    src.buffer = bufs[id]; src.loop = true; src.loopStart = s.from; src.loopEnd = s.from + s.dur;
    src.connect(v); v.connect(q.bus);
    v.gain.setValueAtTime(old ? LEVEL[id] : 0.0001, at);
    if (old) { old.v.gain.setValueAtTime(LEVEL[old.id], at); old.v.gain.exponentialRampToValueAtTime(0.0001, at + 1.4); old.src.stop(at + 1.5); }
    else v.gain.exponentialRampToValueAtTime(LEVEL[id], at + 1.6);
    src.start(at, s.from);
    now = { id: id, bpm: s.bpm, t0: at, src: src, v: v, at: at, old: old };
    if (old && ORDER.indexOf(id) > ORDER.indexOf(old.id)) { A.gong(98, at, 4, 0.5, q.bus); A.gong(196, at, 2.6, 0.3, q.bus); }   // the match has moved on
    if (!A.songOn) { A.songOn = true; A.applyVolumes(); }
  }
  // the volume of the songs: audio.js calls this whenever a volume or a switch changes
  M.level = function () {
    if (!g || g.ctx !== A.ctx) return;
    g.bus.gain.setTargetAtTime(A.songOn && A.musicOn && !A.preview ? A.vol.battle * (LC.MOBILE ? 2.2 : 1) : 0, A.ctx.currentTime, 0.12);
  };
  A.songs = M;

  // every frame. stage: start, mid, final or '' for silence. how: '', hush or far
  M.tick = function (stage, how) {
    if (!A.ctx || A.ctx.state !== 'running') return;
    if (stage !== want) want = stage;
    if (!A.musicOn || !A.vol.battle) { if (now) M.stop(0.3); return; }
    if (!want) { if (now) M.stop(0.7); return; }
    fetchSongs();
    if (!songs()) return;
    var n = ORDER.indexOf(want), age = now ? A.ctx.currentTime - now.at : 0;
    if (!bufs[want]) ready(want);
    else if (!now || now.id !== want) { if (!now || age > 0.1) start(want); }
    else if (age > 4) {   // the next one waits in memory, and the one before is let go
      if (ORDER[n + 1] && want !== 'start' || want === 'start' && age > 12) ready(ORDER[n + 1]);
      ORDER.forEach(function (k, i) { if (i !== n && i !== n + 1) delete bufs[k]; });
    }
    if (g && how !== mood) {
      mood = how; var m = MOOD[how] || MOOD[''], t = A.ctx.currentTime;
      g.mood.gain.setTargetAtTime(m[0], t, 0.25); g.lp.frequency.setTargetAtTime(m[1], t, 0.2);
    }
  };
  // the music steps back for a moment, so that a blow is heard. k: how much of it stays
  M.duck = function (k, hold) {
    if (!now || !g) return;
    var p = g.duck.gain, t = A.ctx.currentTime;
    if (g.until > t && g.k <= k) return;   // it is already lower than this
    g.until = t + hold; g.k = k;
    p.cancelScheduledValues(t); p.setTargetAtTime(k, t, 0.015); p.setTargetAtTime(1, t + hold, 0.16);
  };
  M.stop = function (fade) {
    want = '';
    if (now) {
      var t = A.ctx.currentTime;
      [now, now.old].forEach(function (q) {   // and the one before it, which may still be waiting for the bar line
        if (!q || q !== now && t > now.at + 1.5) return;
        q.v.gain.cancelScheduledValues(t); q.v.gain.setTargetAtTime(0.0001, t, (fade || 0.5) / 3);
        try { q.src.stop(t + (fade || 0.5) * 2.5); } catch (e) { /* it has already ended */ }
      });
      now = null;
    }
    if (A.songOn) { A.songOn = false; A.applyVolumes(); }
  };
  M.close = function () { M.stop(0.5); bufs = {}; dead = {}; };   // leaving the 5v5: nothing stays in memory
})(window.LC);
