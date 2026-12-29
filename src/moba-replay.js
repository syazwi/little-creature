/* Lima Pendekar: the tape. It remembers the last seconds of a match and cuts the clips that are shown after it: the ten
 * seconds before the Tiang Seri falls, the first knockout, and the best run of two, three, four and five knockouts.
 * No Phaser, no page, so tools/test-moba.mjs can run it all in Node.
 *
 * A clip is made of the same small packets that a friend's game gets (moba-wire.js), written for a camera that sees the
 * whole field. LC.MobaReplay.Tape stands beside the match and writes. LC.MobaReplay.Reel shows one piece of a clip: its
 * `m` looks like any match, so the scene draws it as it draws any other. pack() and unpack() are for the friends in the
 * room: only the host has the whole match, so only the host has the tape. How it looks is in scenes/MobaReplay.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var D = LC.MobaData, W = LC.MobaWire, STEP = D.step, SEC = Math.round(1 / STEP);
  var EVERY = 3, KEY = SEC;                       // steps between two pictures, and between two from which a clip can begin
  var LAST = 10, BEFORE = 2.2, AFTER = 1.1;       // seconds: before the Tiang Seri falls. Before and after each knockout
  var KEEP = (LAST + 3) * SEC, AHEAD = 7;         // how much is remembered. AHEAD: how many steps early a picture is handed to the reel
  var MOST = 3e6, TOP = 12;                       // bytes and pieces that a guest accepts
  var KINDS = ['last', 'first', 'two', 'three', 'four', 'five'];   // the order in which they are shown

  // ------------------------------------------------------------------ writing
  // people: which heroes belong to a person, by number. Their moments come before those of the bots
  function Tape(m, people) {
    this.m = m; this.people = people || []; this.feed = new W.Feed(m); this.eye = this.feed.film();
    this.frames = []; this.keyN = 0; this.seen = 0; this.cuts = []; this.runs = {}; this.list = []; this.first = this.last = null;
  }
  Tape.prototype = {
    // after each step of the match
    after: function () {
      var m = this.m, self = this, done = m.phase === 'done';
      if (this.over) return;
      this.feed.look();
      m.events.forEach(function (e) { if (e.id > self.seen) { self.seen = e.id; if (e.type === 'ko' && e.by) self.mark(e); } });
      if (m.n % EVERY === 0 || done) this.write(done);
      this.cuts = this.cuts.filter(function (c) { if (m.n < c.at && !done) return true; self.cut(c); return false; });
      if (done) { this.over = true; if (m.reason === 'core') this.last = { kind: 'last', by: 0, segs: [this.piece(m.n - LAST * SEC)], kos: [] }; this.frames = []; }
    },
    write: function (whole) {
      var m = this.m, g = this.eye, L = this.frames, key = whole || m.n >= this.keyN, q;
      if (key) { g.towersT = g.statsT = g.postsT = g.unitsN = -99; g.shape = ''; this.keyN = m.n + KEY; }   // everything goes along
      q = { n: m.n, b: null, e: null, key: null };
      if (key) q.key = this.feed.resume();
      q.b = this.feed.pack(g); q.e = this.feed.news(g); L.push(q);
      while (L.length && L[0].n < m.n - KEEP) L.shift();
    },
    // everything from this step until now, from the last whole picture before it
    piece: function (from) {
      var L = this.frames, i, at = 0;
      for (i = 0; i < L.length; i++) if (L[i].key && (L[i].n <= from || i === 0)) at = i;
      return { from: L[at].n, to: L[L.length - 1].n, frames: L.slice(at) };
    },
    mark: function (e) {
      var m = this.m, h = m.heroes[e.by - 1], r = this.runs[e.by], k = { n: m.n, who: e.who, by: e.by, x: e.x, y: e.y };
      if (!h) return;
      if (!r || !(e.run && e.run.length > 1)) { r = this.runs[e.by] = { by: e.by, kos: [], segs: [], first: false }; }
      if (r.kos.length >= D.ko.run) return;
      r.kos.push(k); if (e.first) r.first = true;
      if (r.kos.length === 2) this.list.push(r);
      this.cuts.push({ at: m.n + Math.round(AFTER * SEC), n: k.n, run: r, ko: k });
    },
    cut: function (c) {
      var r = c.run, was = r.segs[r.segs.length - 1], q = this.piece(c.n - BEFORE * SEC);
      if (was && q.from <= was.to) { was.frames = was.frames.concat(q.frames.filter(function (f) { return f.n > was.to; })); was.to = q.to; } else r.segs.push(q);   // so soon after the last one that it is still the same piece
      if (r.first && c.ko === r.kos[0]) this.first = { kind: 'first', by: r.by, segs: [q], kos: [c.ko], run: r };
      this.tidy();
    },
    // one of each kind is enough: a person's before their team's, and theirs before anyone's. Then the later one
    worth: function (r) { var m = this.m, h = m.heroes[r.by - 1], own = this.people, near = own.some(function (id) { return m.heroes[id - 1] && m.heroes[id - 1].team === h.team; }); return (own.indexOf(r.by) >= 0 ? 4 : near ? 1 : 0) + r.kos[r.kos.length - 1].n / 1e6; },
    tidy: function () {
      var self = this, m = this.m, best = {}, wait = (D.ko.again + AFTER) * SEC;
      function open(r) { return m.phase !== 'done' && m.n - r.kos[r.kos.length - 1].n <= wait; }   // it may still grow
      this.list.forEach(function (r) { var k = r.kos.length; if (!open(r) && (!best[k] || self.worth(r) > self.worth(best[k]))) best[k] = r; });
      this.list = this.list.filter(function (r) { return open(r) || best[r.kos.length] === r; });
    },
    // all there is to show, in order. Empty when there was nothing
    clips: function () {
      var out = [], self = this, runs;
      this.tidy(); runs = this.list.slice().sort(function (a, b) { return a.kos.length - b.kos.length; });
      if (this.last) out.push(this.last);
      if (this.first && !runs.some(function (r) { return r === self.first.run; })) out.push({ kind: 'first', by: this.first.by, segs: this.first.segs, kos: this.first.kos });   // when it was the beginning of a run, the run shows it
      runs.forEach(function (r) { out.push({ kind: KINDS[r.kos.length], by: r.by, segs: r.segs, kos: r.kos, first: r.first }); });
      return out;
    }
  };

  // ------------------------------------------------------------------ showing
  // cast: { seed, heroes, leaders }, as the match was made
  function Reel(cast, seg) {
    var first = seg.frames[0], w = this.mirror = new W.Mirror({ seed: cast.seed, heroes: cast.heroes, leaders: cast.leaders, film: true, resume: first.key });
    this.seg = seg; this.m = w.m; this.i = 1; this.f = first.n; this.done = false;
    w.take(first.b, 0); w.due.length = 0;   // what happened until then has been seen
    w.f = this.f; this.load(); w.show(); this.m.events.length = 0; this.m.phase = 'done';
  }
  Reel.prototype = {
    load: function () { var L = this.seg.frames, q; while ((q = L[this.i]) && q.n <= this.f + AHEAD) { this.mirror.take(q.b, 0); this.mirror.news(q.e); this.i++; } },
    step: function () {   // one step of the match. At the end it stands still
      if (this.f < this.seg.to) this.f++; else this.done = true;
      this.load(); this.mirror.f = this.f; this.mirror.show();
    }
  };

  // ------------------------------------------------------------------ over the line, to the friends. One block of bytes: [length of the list][the list as JSON][all packets]
  function pack(clips) {
    var bytes = [], total = 0, list = clips.map(function (c) {
      return { kind: c.kind, by: c.by, first: !!c.first, kos: c.kos, segs: c.segs.map(function (s) { return { from: s.from, to: s.to, key: s.frames[0].key, frames: s.frames.map(function (f) { bytes.push(new Uint8Array(f.b)); total += f.b.byteLength; return [f.n, f.b.byteLength, f.e]; }) }; }) };
    });
    var head = new TextEncoder().encode(JSON.stringify(list)), out = new Uint8Array(4 + head.length + total), at = 4 + head.length;
    new DataView(out.buffer).setUint32(0, head.length); out.set(head, 4);
    bytes.forEach(function (b) { out.set(b, at); at += b.length; });
    return out;
  }
  function whole(v) { return Number.isInteger(v) && v >= 0 && v < 1e6; }
  function unpack(data) {   // null when it is not what it should be. What is inside the packets is checked by moba-wire.js, as in a match
    try {
      var n = new DataView(data.buffer, data.byteOffset, data.byteLength).getUint32(0), at = 4 + n, out = [];
      if (data.length > MOST) return null;
      JSON.parse(new TextDecoder().decode(data.subarray(4, 4 + n))).slice(0, KINDS.length).forEach(function (c) {
        if (KINDS.indexOf(c.kind) < 0 || !Array.isArray(c.segs) || !Array.isArray(c.kos) || !c.segs.length || c.segs.length > TOP) throw 0;
        out.push({ kind: c.kind, by: c.by | 0, first: !!c.first, kos: c.kos.slice(0, D.ko.run).filter(function (k) { return whole(k.n) && whole(k.who) && whole(k.by) && Number.isFinite(k.x + k.y); }), segs: c.segs.map(function (s) {
          var key = W.safeResume(s.key), was = -1;
          if (!key || !s.frames.length || !whole(s.from) || !whole(s.to) || s.to < s.from || s.to - s.from > 120 * SEC) throw 0;
          return { from: s.from, to: s.to, frames: s.frames.map(function (f, i) {
            if (!whole(f[0]) || !whole(f[1]) || f[0] <= was || at + f[1] > data.length) throw 0;
            was = f[0]; at += f[1];
            return { n: f[0], b: data.slice(at - f[1], at).buffer, e: Array.isArray(f[2]) ? f[2] : [], key: i ? null : key };
          }) };
        }) });
      });
      return out;
    } catch (e) { return null; }
  }
  // made smaller where the browser can do that. 1 in front: it is, 0: it is as it was
  function through(data, stream) { return new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function mark(first, b) { var out = new Uint8Array(b.length + 1); out[0] = first; out.set(b, 1); return out; }
  function squeeze(data) {
    if (typeof CompressionStream === 'undefined') return Promise.resolve(mark(0, data));
    return through(data, new CompressionStream('deflate')).then(function (b) { return mark(1, b); }, function () { return mark(0, data); });
  }
  function open(data) {
    if (!data.length || data.length > MOST) return Promise.resolve(null);
    if (!data[0]) return Promise.resolve(unpack(data.slice(1)));
    if (typeof DecompressionStream === 'undefined') return Promise.resolve(null);
    var got = [], size = 0, reader = new Blob([data.slice(1)]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
    return (function more() {   // piece by piece, so that a small packet cannot grow without end
      return reader.read().then(function (r) {
        if (r.done) { var all = new Uint8Array(size), at = 0; got.forEach(function (b) { all.set(b, at); at += b.length; }); return unpack(all); }
        size += r.value.length; got.push(r.value);
        if (size > MOST) { reader.cancel(); return null; }
        return more();
      });
    })().catch(function () { return null; });
  }
  // as text, in pieces that fit in one message
  function toText(data, size) {
    var out = [], s, i, k;
    for (i = 0; i < data.length; i += size) { s = ''; for (k = i; k < Math.min(data.length, i + size); k += 4096) s += String.fromCharCode.apply(null, data.subarray(k, Math.min(data.length, i + size, k + 4096))); out.push(btoa(s)); }
    return out;
  }
  function fromText(list) {
    try {
      var parts = list.map(function (s) { return atob(s); }), n = parts.reduce(function (a, s) { return a + s.length; }, 0), out = new Uint8Array(n), at = 0;
      if (n > MOST) return null;
      parts.forEach(function (s) { for (var i = 0; i < s.length; i++) out[at++] = s.charCodeAt(i); });
      return out;
    } catch (e) { return null; }
  }

  LC.MobaReplay = { Tape: Tape, Reel: Reel, pack: pack, unpack: unpack, squeeze: squeeze, open: open, toText: toText, fromText: fromText, KINDS: KINDS, LAST: LAST, SEC: SEC };
})(window.LC);
