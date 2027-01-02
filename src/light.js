/* Less work for the same picture (v3.127). Phaser works a shape out anew for every frame: a circle has a hundred corners and a
 * panel with round ones four hundred, cut into triangles sixty times a second though nothing about it has changed. That was
 * most of the work of the home screen and half of the farm's. Here:
 *   - shapes: a Graphics whose orders, place and colours are as they were sends the triangles it had. When it, or the camera,
 *     only moved, they move with it. What changes every frame is drawn as before;
 *   - words: a Text is painted again, and sent to the graphics card, only when its words or its colour really change.
 * The picture is the same to the last pixel: tools/test-smooth.cjs compares them. LC.Light.on = false draws the old way. */
window.LC = window.LC || {};
LC.Light = (function (LC) {
  'use strict';
  var Light = { on: true, kept: 0, made: 0 }, SIZE = 7, MOST = 60000;   // SIZE: numbers in one corner of a triangle: x, y, u, v, texture, kind of colour, colour. MOST: corners worth keeping

  function same(a, b) {
    var n = a.length, i;
    if (b.length !== n) return false;
    for (i = 0; i < n; i++) if (a[i] !== b[i]) return false;
    return true;
  }
  function shapes() {
    var P = Phaser.GameObjects.Graphics.prototype, draw = P.renderWebGL, calcMatrix = Phaser.GameObjects.GetCalcMatrix, taking = null;
    if (typeof draw !== 'function' || !calcMatrix) return;
    P.renderWebGL = function (renderer, src, camera, parent) {
      var orders = src.commandBuffer, k = src.lightKept, m, alpha, i;
      if (!orders.length) return;
      if (!Light.on || taking || src.hasPostPipeline || src.hasPreFX) { draw.call(this, renderer, src, camera, parent); return; }
      if (k && k.skip > 0) { k.skip--; draw.call(this, renderer, src, camera, parent); return; }
      m = calcMatrix(src, camera, parent).calc.matrix; alpha = camera.alpha * src.alpha;
      if (!k) k = src.lightKept = { busy: 0, skip: 0, orders: [], m: new Float64Array(6), alpha: -1, seen: 0, data: null, floats: null, count: 0, free: -1 };
      if (k.alpha === alpha && k.m[0] === m[0] && k.m[1] === m[1] && k.m[2] === m[2] && k.m[3] === m[3] && same(orders, k.orders)) {
        k.busy = 0;
        if (k.data) { Light.kept++; replay(renderer, src, camera, k, m[4] - k.m[4], m[5] - k.m[5]); return; }
        if (k.seen++ === 1) { capture(this, renderer, src, camera, parent, k, m); return; }   // as it was for the third time: worth keeping
      } else if (++k.busy > 6) { k.busy = 5; k.skip = 24; k.orders.length = 0; k.data = k.floats = null; }   // it changes all the time (a fight): look again later, and do not copy it for nothing
      else {
        k.seen = 0; k.data = k.floats = null; k.alpha = alpha; k.orders.length = orders.length;
        for (i = 0; i < orders.length; i++) k.orders[i] = orders[i];
        for (i = 0; i < 4; i++) k.m[i] = m[i];
      }
      draw.call(this, renderer, src, camera, parent);
    };
    function take() {   // what stands in the buffer since the last time
      var p = taking.pipe, n = p.vertexCount - taking.from;
      if (n > 0) { taking.parts.push(p.vertexViewU32.slice(taking.from * SIZE, p.vertexCount * SIZE)); taking.count += n; }
      taking.from = 0;
    }
    // drawn the old way once more, and its triangles are kept
    function capture(self, renderer, src, camera, parent, k, m) {
      var pipe = renderer.pipelines.set(src.pipeline, src), shader = pipe.currentShader, set, at = 0, i;
      if (!pipe.vertexViewU32 || !shader || shader.vertexComponentCount !== SIZE) { draw.call(self, renderer, src, camera, parent); return; }
      if (!pipe.lightWatch) { pipe.lightWatch = true; pipe.on('pipelinebeforeflush', function () { if (taking && taking.pipe === pipe) take(); }); }
      k.m[4] = m[4]; k.m[5] = m[5]; k.free = -1; set = shader.set1i;
      taking = { pipe: pipe, from: pipe.vertexCount, parts: [], count: 0 };
      shader.set1i = function (name) { if (name === 'uRoundPixels' && k.free < 0) k.free = taking.count + pipe.vertexCount - taking.from; return set.apply(shader, arguments); };
      try { draw.call(self, renderer, src, camera, parent); take(); } finally { delete shader.set1i; var got = taking; taking = null; }
      if (got.count > MOST) return;
      k.count = got.count; k.data = new Uint32Array(got.count * SIZE);
      for (i = 0; i < got.parts.length; i++) { k.data.set(got.parts[i], at); at += got.parts[i].length; }
      k.floats = new Float32Array(k.data.buffer);
      Light.made++;
    }
    function replay(renderer, src, camera, k, dx, dy) {
      camera.addToRenderList(src);
      var pipe = renderer.pipelines.set(src.pipeline, src), from = 0, at, f, d = k.floats, n, i;
      renderer.pipelines.preBatch(src);
      while (from < k.count) {   // the buffer is sent when it is full, as Phaser does it: where that happens can be seen in the picture
        if (from === k.free) pipe.currentShader.set1i('uRoundPixels', false);   // from this corner on, as it was taken
        n = pipe.vertexCapacity - pipe.vertexCount; n = Math.min((k.free > from ? k.free : k.count) - from, n - n % 3);
        if (n <= 0) { pipe.flush(); continue; }
        if (!pipe.currentBatch) pipe.setTexture2D();   // (which texture stands in the corners does not matter: a shape has only its colour)
        at = pipe.vertexCount * SIZE; f = pipe.vertexViewF32;
        pipe.vertexViewU32.set(n === k.count ? k.data : k.data.subarray(from * SIZE, (from + n) * SIZE), at);
        if (dx || dy) for (i = 0; i < n * SIZE; i += SIZE) { f[at + i] = d[from * SIZE + i] + dx; f[at + i + 1] = d[from * SIZE + i + 1] + dy; }
        pipe.vertexCount += n; from += n;
        pipe.currentBatch.count = pipe.vertexCount - pipe.currentBatch.start;
      }
      renderer.pipelines.postBatch(src);
    }
  }
  function words() {
    var S = Phaser.GameObjects.TextStyle.prototype, T = Phaser.GameObjects.Text.prototype, text = T.setText;
    ['setColor', 'setFill'].forEach(function (name) { var f = S[name]; S[name] = function (c) { return Light.on && c === this.color ? this.parent : f.apply(this, arguments); }; });
    [['setAlign', 'align'], ['setMaxLines', 'maxLines'], ['setBackgroundColor', 'backgroundColor'], ['setResolution', 'resolution']].forEach(function (p) {
      var f = S[p[0]];
      S[p[0]] = function (v) { return Light.on && v !== undefined && v === this[p[1]] ? this.parent : f.apply(this, arguments); };
    });
    T.setText = function (v) { return Light.on && typeof v === 'number' && String(v) === this._text ? this : text.apply(this, arguments); };   // 5 is not "5" for Phaser
  }
  // Phaser reads every new picture back from the graphics card, in case somebody asks for its dots one by one. Nobody here
  // does, and there are two thousand of them when the game starts: they are read when they are asked for
  function pictures() {
    var M = Phaser.Textures.TextureManager.prototype, C = Phaser.Textures.CanvasTexture.prototype, add = M.addCanvas, making = false;
    function read(t) { var d = t.context.getImageData(0, 0, t.width, t.height); t.lightDots = { imageData: d, data: d.data, buffer: d.data.buffer, pixels: new Uint32Array(d.data.buffer) }; }
    ['imageData', 'data', 'buffer', 'pixels'].forEach(function (name) {
      Object.defineProperty(C, name, { configurable: true,
        get: function () { if (making) return undefined; if (!this.lightDots) read(this); return this.lightDots[name]; },
        set: function (v) { if (making) return; (this.lightDots = this.lightDots || {})[name] = v; } });
    });
    M.addCanvas = function (key, source) {
      var x = source && source.getContext && source.getContext('2d', { willReadFrequently: true });
      if (!Light.on || !x) return add.apply(this, arguments);
      making = true; x.getImageData = function () { return null; };
      try { return add.apply(this, arguments); } finally { making = false; delete x.getImageData; }
    };
  }
  var armed = false;
  Light.arm = function () { if (armed) return; armed = true; shapes(); words(); pictures(); };
  return Light;
})(window.LC);
