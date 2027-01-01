/* World: living water for the story's rivers and seas. One small shader paints ripples, wet shine, the sky, foam and the
 * mirror image of whatever stands on the bank, at the game's own pixel size and only for what the camera sees. Places
 * with such water also get soft shadows, light through leaves, sunbeams, spray and a colour grade for the time of day.
 * Only pictures: the tile map still decides where you can walk or fish. Without WebGL the old water tiles simply show.
 * Lakes share the river reflections with a slower current. Flooded padi stays muddy. Cave pools have no sunlight.
 * Mixed into LC.WorldScene; LC.HomeWater lends the same water to the river of the home screen, and LC.ArenaWater to 5v5. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var W = LC.WorldScene.prototype, T = LC.TILE, MARGIN = 12, CELL = 4;   // CELL: game pixels per step of the shore map
  var KINDS = { river: 1, shore: 1, sea: 1, shallow: 1, paddy: 1, pond: 1 };
  var HARD = { j: 1, W: 1, H: 1, l: 1, n: 1, a: 1, A: 1 }, SAND = { s: 1, d: 1 };   // built edges stay straight; beaches are rounded
  var LEAFY = /tree|palm|beringin|tualang|bush|banana|mango|durian|rambutan|fern|nipa|bakau|akar|hibiscus|bougain|kelapa|pokok|pinang/;
  var NOT_STANDING = /^(px|cursor|mask|plot|shadow|fxs_|fxl_)|glow|emote/;
  var SHADE_X = 0.62, SHADE_Y = 0.38;   // how far a shadow falls for each pixel of height
  // the rates are seconds between redraws of the water and of the mirror
  var LEVELS = {
    low: { water: 0.049, mirror: 0.099, beams: false, grade: false, glow: 0, leaves: false },
    medium: { water: 0.032, mirror: 0.065, beams: true, grade: true, glow: 0, leaves: true },
    high: { water: 0.032, mirror: 0.065, beams: true, grade: true, glow: 1, leaves: true }
  };

  // ---------------------------------------------------------------- the sky through the day (minutes since midnight)
  var SKY = [
    { at: 360, sun: [-0.62, -0.70, 0.36], light: [0.90, 0.62, 0.50], zen: [0.42, 0.46, 0.70], hor: [0.98, 0.72, 0.60], day: 0.80, beam: 0.5, lift: [0, 0.004, 0.02], gain: [1.05, 0.99, 0.95] },
    { at: 510, sun: [-0.50, -0.66, 0.56], light: [1, 0.86, 0.60], zen: [0.28, 0.50, 0.78], hor: [0.88, 0.88, 0.86], day: 0.95, beam: 0.8, lift: [0, 0.008, 0.02], gain: [1.05, 1.02, 0.94] },
    { at: 660, sun: [-0.34, -0.59, 0.73], light: [1, 0.96, 0.84], zen: [0.22, 0.50, 0.82], hor: [0.74, 0.90, 0.97], day: 1, beam: 0.5, lift: [-0.005, 0.008, 0.02], gain: [1.04, 1.02, 0.97] },
    { at: 900, sun: [-0.34, -0.59, 0.73], light: [1, 0.96, 0.84], zen: [0.22, 0.50, 0.82], hor: [0.74, 0.90, 0.97], day: 1, beam: 0.5, lift: [-0.005, 0.008, 0.02], gain: [1.04, 1.02, 0.97] },
    { at: 1030, sun: [-0.50, -0.71, 0.49], light: [1, 0.74, 0.40], zen: [0.36, 0.46, 0.66], hor: [1, 0.74, 0.48], day: 0.92, beam: 1, lift: [0, 0.008, 0.03], gain: [1.09, 1, 0.88] },
    { at: 1110, sun: [-0.60, -0.72, 0.34], light: [1, 0.50, 0.30], zen: [0.36, 0.32, 0.56], hor: [1, 0.56, 0.42], day: 0.85, beam: 0.4, lift: [0.01, 0, 0.03], gain: [1.07, 0.97, 0.95] },
    { at: 1200, sun: [-0.36, -0.60, 0.71], light: [0.50, 0.60, 0.82], zen: [0.42, 0.50, 0.58], hor: [0.74, 0.80, 0.84], day: 0.80, beam: 0, lift: [0, 0.004, 0.015], gain: [1, 1, 1] }
  ];
  function mix(a, b, t) { return Array.isArray(a) ? a.map(function (v, i) { return v + (b[i] - v) * t; }) : a + (b - a) * t; }
  function skyAt(m, dull) {   // dull: rain or mist hides the sun
    var i = 1, out = {};
    while (i < SKY.length - 1 && m > SKY[i].at) i++;
    var a = SKY[i - 1], b = SKY[i], t = Phaser.Math.Clamp((m - a.at) / (b.at - a.at), 0, 1);
    Object.keys(a).forEach(function (k) { out[k] = mix(a[k], b[k], t); });
    if (dull) {
      out.light = out.light.map(function (v) { return v * (1 - 0.75 * dull); });
      out.zen = mix(out.zen, [0.42, 0.50, 0.56], dull * 0.8); out.hor = mix(out.hor, [0.66, 0.72, 0.75], dull * 0.8);
      out.beam *= 1 - dull; out.gain = mix(out.gain, [0.98, 1, 1.02], dull);
    }
    return out;
  }

  // ---------------------------------------------------------------- shaders
  var HEAD = [
    'precision highp float;',
    'varying vec2 fragCoord; uniform vec2 resolution;',
    'uniform float uT, uPx, uDay, uRain, uBeam, uBare; uniform vec2 uCam, uOrg, uWorld, uFlow; uniform vec3 uSun, uSunC, uZen, uHor;',
    'uniform sampler2D iChannel0, iChannel1, iChannel2, iChannel3;',   // shore map, mirror, noise, tile kinds
    'float fbm(vec2 p){ return texture2D(iChannel2, p / 32.).r; }',
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 437.5); }',
    'vec2 at(){ return (floor(vec2(fragCoord.x, resolution.y - fragCoord.y)) + .5) * uPx + uOrg; }', ''].join('\n');
  var WATER = HEAD + [
    'vec3 waves(vec2 p, float still){',   // height, and its slope to the right and down
    '  vec2 flow = mix(uFlow, vec2(.9, -.5), still) * uT;',
    '  vec2 q = (p + flow) * vec2(1. / 30., 1. / 11.);',
    '  vec2 w = texture2D(iChannel2, (q * .8 + uT * .11) / 32.).rg;',
    '  vec3 a = texture2D(iChannel2, (q + w * 1.3) / 32.).rgb, b = texture2D(iChannel2, ((p - flow * .6) * vec2(1. / 13., 1. / 5.) + w * 2.) / 32.).rgb;',
    '  a.yz = (a.yz - .5) * 8. * vec2(1. / 30., 1. / 11.); b.yz = (b.yz - .5) * 8. * vec2(1. / 13., 1. / 5.);',
    '  return a * .68 + b * .32;',
    '}',
    'vec3 sky(vec3 r){',
    '  vec3 c = mix(uHor, uZen, pow(clamp(r.z, 0., 1.), .65));',
    '  float cl = smoothstep(.5, .78, fbm(r.xy / (r.z + .25) * 2.7 + vec2(uT * .03, 3.)));',
    '  c = mix(c, mix(uHor, vec3(1.), .45) * (.55 + .6 * uDay), cl * .65);',
    '  return c + uSunC * pow(max(dot(r, uSun), 0.), 18.) * .3;',
    '}',
    'void main(){',
    '  vec2 p = at(), uv = p / uWorld;',
    '  if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) discard;',
    '  vec2 tile = texture2D(iChannel3, uv).rg; float kind = tile.r, still = tile.g;',   // still: a flooded field; 0 other ground, .33 sand, .67 built, 1 water
    '  if (kind < .2 || (kind > .5 && kind < .8)) discard;',
    '  vec4 f = texture2D(iChannel0, uv); f.rgb /= f.a;',
    '  float sea = f.b, sd = (f.r - .5) * 128.;',
    '  float d = sd + (fbm(p * .11) - .5) * 5. + sin(uT * 1.3 + fbm(p * .02) * 9.) * 1.3 * mix(.5, 1.6, sea) * (1. - still);',
    '  if (still > .5) d = max(sd, .5);',
    '  if (uBare > 1.5) { if (kind < .9) discard; d = max(d, .6); }',   // (5v5: every pixel of open water is known)
    '  if (d < 0. && uBare > .5) discard;',   // (the home screen has painted its own banks)
    '  if (d < 0.) {',   // wet sand, drying out away from the water
    '    float wet = smoothstep(-7., -.5, d);',
    '    if (kind < .5) { gl_FragColor = vec4(mix(vec3(.30, .20, .12), uHor * .5, .25) * wet * .42, wet * .42); return; }',
    '    gl_FragColor = vec4(mix(vec3(.87, .75, .54), vec3(.62, .49, .33), wet) * (.96 + .08 * hash(p)), 1.); return;',
    '  }',
    '  vec3 hh = waves(p, still); float h = hh.x;',
    '  float rough = mix(.14, .5, smoothstep(.38, .66, fbm(p * vec2(.012, .03) + vec2(uT * .05, 0.))));',   // calm lanes and gusts
    '  rough = mix(rough, .5, uRain * .6);',
    '  float k = mix(3.4, 6.4, rough * 1.4) * mix(.5, 1.15, sea) * 1.2 * (1. - still * .6);',
    '  vec2 slope = -hh.yz * k;',
    '  if (uRain > .01) {',   // rings where drops land
    '    vec2 cell = floor(p / 13.); float r0 = hash(cell), age = fract(uT * .9 + r0 * 7.); cell = (fract(p / 13.) - .5 - (vec2(r0, hash(cell + 3.)) - .5) * .5) * 13.;',
    '    float ring = length(cell * vec2(1., 1.5)); slope += cell / max(ring, 1.) * smoothstep(1.3, 0., abs(ring - age * 6.)) * (1. - age) * uRain * .9;',
    '  }',
    '  vec3 n = normalize(vec3(slope, 1.));',
    '  vec3 V = normalize(vec3((uCam.x - p.x) / 260., .80 + (p.y - uCam.y) / 700., .62));',
    '  vec3 r = reflect(-V, n); r.z = abs(r.z);',
    '  float deep = clamp(smoothstep(0., 34., d) * .55 + f.g * .75, 0., 1.);',
    '  vec3 shal = mix(vec3(.36, .55, .44), vec3(.34, .78, .72), sea), dp = mix(vec3(.10, .30, .31), vec3(.02, .20, .34), sea);',
    '  vec3 body = mix(shal * (.72 + .5 * fbm(p * .16 + n.xy * 3.)), dp, pow(deep, .7));',
    '  if (still > .85) { body = mix(vec3(.43, .42, .24), vec3(.30, .41, .29), smoothstep(.3, .65, fbm(p * .09 + n.xy * 2.))); deep = .55; }',   // mud under a hand of water
    '  else if (still > .5) { body = mix(vec3(.47, .58, .47), vec3(.36, .60, .57), smoothstep(.3, .65, fbm(p * .09 + n.xy * 2.))); deep = .3; }',   // clear, over sand
    '  float c1 = abs(fbm(p * vec2(.07, .11) + n.xy * 2. + uT * .11) - .5), c2 = abs(fbm(p * vec2(.08, .12) - n.xy * 2. - uT * .09 + 4.) - .5);',
    '  body += uSunC * pow(1. - min(c1 + c2, .25) * 4., 5.) * .34 * (1. - deep) * uDay;',   // light dancing on the bed
    '  body *= .35 + .65 * uDay;',
    '  body += mix(vec3(.05, .16, .10), vec3(.03, .24, .22), sea) * smoothstep(.5, .72, h) * (.4 + uDay * .6);',   // and through the crests
    '  float clear = uBare > 1.5 ? step(.5, still) : 0.;',   // (the pools of 5v5 are sheltered: a clearer mirror)
    '  vec2 off = n.xy * vec2(7., 11.) * smoothstep(0., 14., d) * (1. - clear * .45);',
    '  vec4 m = vec4(0.); float bl = 1. + rough * 5. * (1. - clear * .8);',
    '  for (int i = -1; i <= 1; i++) m += texture2D(iChannel1, (floor((p + off + vec2(0., float(i) * bl) - uOrg) / uPx) + .5) / resolution);',
    '  m /= 3.;',
    '  float fr = .24 + .76 * pow(1. - max(dot(n, V), 0.), 3.);',
    '  vec3 refl = mix(mix(sky(r), sky(r) * vec3(.95, .92, .72), still), m.rgb / max(m.a, .01) * (.5 + .45 * uDay), m.a * .92);',
    '  vec3 col = mix(body, refl, clamp(fr * (1.15 - rough * .5) - still * .10 + m.a * mix(.5, .34, sea) + (1. - sea) * .1 + m.a * clear * .18, 0., .84) * smoothstep(0., 7., d));',
    '  vec3 hv = normalize(V + uSun); float nh = max(dot(n, hv), 0.), a2 = pow(rough * .62, 4.) + .00002, den = nh * nh * (a2 - 1.) + 1.;',
    '  col += uSunC * min(a2 / (3.14 * den * den) * mix(.05, .075, sea), mix(.6, 1.5, sea)) * (1. - m.a * .85) * smoothstep(1., 8., d) * (1. - still * .65) * (uBare > 1.5 ? .7 - still * .7 : 1.);',   // (less glare in a fight)
    '  col *= f.a * (.72 + .28 * smoothstep(0., 9., d + 2.));',   // shade under jetties and banks
    '  float lace = fbm(p * .24 + vec2(uT * .35, -uT * .2));',
    '  float fo = smoothstep(3.2, .4, d) * smoothstep(.3, .5, lace);',
    '  fo += sea * smoothstep(.86, .97, fract(d / 20. + uT * .16 + fbm(p * .03) * .8)) * smoothstep(46., 6., d) * smoothstep(.42, .6, lace);',
    '  col = mix(col, mix(vec3(.9, .97, .95), uSunC, .25) * (.35 + .65 * uDay), clamp(fo, 0., 1.) * .88 * (1. - still));',
    '  gl_FragColor = vec4(col, 1.);',
    '}'].join('\n');
  var BEAMS = HEAD + [
    'void main(){',
    '  vec2 p = at(); float u = p.x + p.y * uSun.x / max(-uSun.y, .2) * .9;',
    '  float b = smoothstep(.19, .42, fbm(vec2(u * .045 + uT * .05, 1.)) * fbm(vec2(u * .11 - uT * .07, 5.)));',
    '  float fade = smoothstep(uCam.y + 95., uCam.y - 110., p.y), dust = .75 + .5 * fbm(p * .03 + vec2(uT * .2, -uT * .12));',
    '  gl_FragColor = vec4(uSunC * b * fade * dust * .34 * uBeam * uDay, 0.);',   // no alpha: it only adds light
    '}'].join('\n');
  var GRADE = [
    'precision mediump float; uniform sampler2D uMainSampler; varying vec2 outTexCoord; uniform vec2 uR; uniform float uGlow, uDepth; uniform vec3 uLift, uGain;',
    'vec3 hot(vec2 o){ return max(texture2D(uMainSampler, outTexCoord + o).rgb - .74, 0.); }',
    'void main(){',
    '  vec3 c = texture2D(uMainSampler, outTexCoord).rgb;',
    '  if (uGlow > .5) { vec2 o = 6. / uR; c += (hot(o) + hot(-o) + hot(vec2(o.x, -o.y)) + hot(vec2(-o.x, o.y))) * .22; }',
    '  float l = dot(c, vec3(.3, .59, .11));',
    '  c = mix(c, c * c * (3. - 2. * c), .38 * uDepth); c = mix(vec3(l), c, 1.1);',
    '  c = c * mix(vec3(1.), uGain, smoothstep(.2, .9, l)) + uLift * (1. - smoothstep(0., .5, l));',
    '  vec2 v = outTexCoord - .5; gl_FragColor = vec4(c * (1. - dot(v, v) * .5 * uDepth), 1.);',
    '}'].join('\n');

  // ---------------------------------------------------------------- things that are made once and kept between places
  var broken = false, gpu = null, lands = {}, look = { lift: [0, 0, 0], gain: [1, 1, 1], glow: 0, depth: 1 };   // depth: contrast and dark corners, eased off at night so you can still see
  function able(game) {
    if (broken || game.renderer.type !== Phaser.WEBGL) return false;
    var gl = game.renderer.gl, hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    return !!(hp && hp.precision > 0);
  }
  function noiseTexture(tex) {   // R: height, G and B: its slopes. It tiles, so it never shows an edge
    if (tex.exists('fx_noise')) return;
    var N = 256, ct = tex.createCanvas('fx_noise', N, N), im = ct.context.createImageData(N, N), h = new Float32Array(N * N), seed = 7;
    function rnd() { return (seed = seed * 16807 % 2147483647) / 2147483647; }
    [[32, 0.5], [64, 0.25], [128, 0.125], [256, 0.0625]].forEach(function (o) {
      var n = o[0], t = new Float32Array(n * n), c = N / n;
      for (var i = 0; i < t.length; i++) t[i] = rnd();
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
        var X = x / c, Y = y / c, a = X | 0, b = Y | 0, u = X - a, v = Y - b, a1 = (a + 1) % n, b1 = (b + 1) % n;
        u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
        h[y * N + x] += o[1] * ((t[b * n + a] * (1 - u) + t[b * n + a1] * u) * (1 - v) + (t[b1 * n + a] * (1 - u) + t[b1 * n + a1] * u) * v);
      }
    });
    function at(x, y) { return h[((y + N) % N) * N + (x + N) % N]; }
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      var i = (y * N + x) * 4;
      im.data[i] = at(x, y) * 255; im.data[i + 3] = 255;
      im.data[i + 1] = ((at(x + 1, y) - at(x - 1, y)) * 0.5 + 0.5) * 255; im.data[i + 2] = ((at(x, y + 1) - at(x, y - 1)) * 0.5 + 0.5) * 255;
    }
    ct.context.putImageData(im, 0, 0); ct.refresh();
  }
  function makeShader(scene, name, code, w, h) {
    var U = {};
    ['uT', 'uPx', 'uDay', 'uRain', 'uBeam', 'uBare'].forEach(function (k) { U[k] = { type: '1f', value: 0 }; });
    ['uCam', 'uOrg', 'uWorld', 'uFlow'].forEach(function (k) { U[k] = { type: '2f', value: { x: 0, y: 0 } }; });
    ['uSun', 'uSunC', 'uZen', 'uHor'].forEach(function (k) { U[k] = { type: '3f', value: { x: 0, y: 0, z: 0 } }; });
    var s = scene.add.shader(new Phaser.Display.BaseShader('fx_' + name, code, undefined, U), 0, 0, w, h);
    scene.children.remove(s);   // it is drawn by hand into its own picture (see redraw)
    var P = scene.game.renderer.pipelines;
    P.clear();
    s.flush = function () {};   // (Phaser would draw it at once, into the very picture it is reading)
    s.setRenderToTexture('fx_' + name);
    delete s.flush;
    P.rebind();
    return s;
  }
  // Switches off every vertex slot (Phaser's rebind switches its own on again). One may still point at the buffer of a grade that was just removed
  function closeSlots(gl) { for (var i = gl.getParameter(gl.MAX_VERTEX_ATTRIBS) - 1; i >= 0; i--) gl.disableVertexAttribArray(i); }
  function redraw(game, s) {
    var P = game.renderer.pipelines, gl = game.renderer.gl;
    P.clear(); closeSlots(gl); s.load(); s.flush();
    // Let go of the mirror and the maps. A picture that is still bound here cannot be drawn into next time
    for (var i = 3; i >= 0; i--) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null); }
    P.rebind();
  }
  function letGo(scene, shaders) {
    var gl = scene.game.renderer.gl, P = scene.game.renderer.pipelines;
    P.clear();
    closeSlots(gl);   // (let go of their buffers first)
    shaders.forEach(function (s) { s.destroy(); });
    P.rebind();
  }
  function freeGpu(scene) {
    if (!gpu) return;
    letGo(scene, [gpu.water, gpu.beams]);
    ['fx_water', 'fx_beams', 'fx_mirror'].forEach(function (k) { if (scene.textures.exists(k)) scene.textures.remove(k); });
    gpu = null;
  }
  function bind(s, n, key, linear, repeat) {
    var f = linear ? 'linear' : 'nearest', wrap = repeat ? 'repeat' : 'clamp_to_edge';
    s.setSampler2D('iChannel' + n, key, n, { wrapS: wrap, wrapT: wrap, magFilter: f, minFilter: f });
  }
  function needGpu(scene, w, h) {
    if (gpu && gpu.w === w && gpu.h === h) return false;
    freeGpu(scene);
    noiseTexture(scene.textures);
    var mirror = scene.textures.addDynamicTexture('fx_mirror', w, h);
    gpu = { w: w, h: h, mirror: mirror, water: makeShader(scene, 'water', WATER, w, h), beams: makeShader(scene, 'beams', BEAMS, w, h) };
    scene.textures.get('fx_beams').setFilter(Phaser.Textures.FilterMode.LINEAR);
    bind(gpu.water, 1, 'fx_mirror'); bind(gpu.water, 2, 'fx_noise', true, true); bind(gpu.beams, 2, 'fx_noise', true, true);
    return true;
  }
  var GradePipeline = null;
  function needGrade(game) {
    if (GradePipeline) return;
    GradePipeline = class extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
      constructor(g) { super({ game: g, renderTarget: true, fragShader: GRADE }); }
      onPreRender() {
        this.set2f('uR', this.renderer.width, this.renderer.height); this.set1f('uGlow', look.glow); this.set1f('uDepth', look.depth);
        this.set3f('uLift', look.lift[0], look.lift[1], look.lift[2]); this.set3f('uGain', look.gain[0], look.gain[1], look.gain[2]);
      }
    };
    game.renderer.pipelines.addPostPipeline('StoryGrade', GradePipeline);
  }

  // ---------------------------------------------------------------- where the water is
  function blur(a, w, h, r) {
    var o = new Float32Array(a.length), q = new Float32Array(a.length), n = 2 * r + 1, x, y, k, s;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { s = 0; for (k = -r; k <= r; k++) s += a[y * w + Math.max(0, Math.min(w - 1, x + k))]; o[y * w + x] = s / n; }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { s = 0; for (k = -r; k <= r; k++) s += o[Math.max(0, Math.min(h - 1, y + k)) * w + x]; q[y * w + x] = s / n; }
    return q;
  }
  function distance(inside, w, h) {   // steps to the nearest cell that is not inside
    var d = new Float32Array(w * h), x, y, i;
    for (i = 0; i < d.length; i++) d[i] = inside[i] ? 1e4 : 0;
    function near(x2, y2, c) { if (x2 >= 0 && y2 >= 0 && x2 < w && y2 < h) d[i] = Math.min(d[i], d[y2 * w + x2] + c); }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { i = y * w + x; near(x - 1, y, 1); near(x, y - 1, 1); near(x - 1, y - 1, 1.41); near(x + 1, y - 1, 1.41); }
    for (y = h - 1; y >= 0; y--) for (x = w - 1; x >= 0; x--) { i = y * w + x; near(x + 1, y, 1); near(x, y + 1, 1); near(x + 1, y + 1, 1.41); near(x - 1, y + 1, 1.41); }
    return d;
  }
  function canvasOf(tex, key, w, h) {
    if (tex.exists(key)) tex.remove(key);
    return tex.createCanvas(key, w, h);
  }
  // Paints the shore map: R how far from the bank, G how deep, B how much of it is sea, A the shade under boards
  function shoreMap(tex, key, w, h, cell, isWater, extra) {
    var N = w * h, isLand = new Uint8Array(N), i;
    for (i = 0; i < N; i++) isLand[i] = 1 - isWater[i];
    var din = distance(isWater, w, h), dout = distance(isLand, w, h), ft = canvasOf(tex, key, w, h), fi = ft.context.createImageData(w, h);
    for (i = 0; i < N; i++) {
      var e = extra(i);
      fi.data.set([Math.max(0, Math.min(255, 128 + (isWater[i] ? din[i] - 0.5 : 0.5 - dout[i]) * cell * 2)), e[0] * 255, e[1] * 255, e[2] * 255], i * 4);
    }
    ft.context.putImageData(fi, 0, 0); ft.refresh();
  }
  // Reads the water from animTiles, which every part of the game keeps up to date (new jetties, cut canals, a friend's town)
  function mapWater(scene, fx) {
    var gw = scene.W, gh = scene.H, n = T / CELL, w = gw * n, h = gh * n, N = w * h, grid = scene.grid, tex = scene.textures;
    var kinds = fx.kinds = {}, edges = fx.edges = [], x, y, i, across = 0, down = 0, seaN = 0, riverN = 0;
    scene.animTiles.forEach(function (a) {
      if (KINDS[a.k]) kinds[a.x + ',' + a.y] = a.k === 'pond' && scene.A.pond === 'sea' ? 'sea' : a.k;
    });
    fx.tiles = scene.animTiles; fx.count = scene.animTiles.length;
    function K(x, y) { return kinds[x + ',' + y]; }
    var land = new Float32Array(N), hard = new Float32Array(N), sand = new Float32Array(N), deep = new Float32Array(N), sea = new Float32Array(N), wet = new Float32Array(N);
    var kt = canvasOf(tex, 'fx_kinds', gw, gh), ki = kt.context.createImageData(gw, gh);
    for (y = 0; y < gh; y++) for (x = 0; x < gw; x++) {
      var k = K(x, y), ch = grid[y][x], isHard = !k && !!HARD[ch], isSand = !k && !!SAND[ch], bank = k === 'shore' && !K(x, y - 1);   // (a southern bank is water to its top)
      var calm = k === 'pond' && scene.A.pond !== 'stream' && scene.A.pond !== 'river';
      ki.data.set([k ? 255 : isHard ? 170 : isSand ? 85 : 0, k === 'paddy' ? 255 : calm ? 120 : 0, 0, 255], (y * gw + x) * 4);
      if (k) {
        if (k === 'sea' || k === 'shallow') seaN++; else riverN++;
        if (k !== 'paddy' && K(x + 1, y)) across++;
        if (k !== 'paddy' && K(x, y + 1)) down++;
        if (k !== 'paddy' && (!K(x - 1, y) || !K(x + 1, y) || !K(x, y - 1) || !K(x, y + 1))) edges.push({ x: x, y: y, sea: k === 'sea' || k === 'shallow', l: !K(x - 1, y), r: !K(x + 1, y), u: !K(x, y - 1) });
      }
      for (var b = 0; b < n; b++) for (var a = 0; a < n; a++) {
        i = (y * n + b) * w + x * n + a;
        land[i] = (k && !(bank && b === 0)) || isHard ? 0 : 1; hard[i] = isHard ? 1 : 0; sand[i] = isSand ? 1 : 0;
        wet[i] = k ? 1 : 0; sea[i] = k === 'sea' || k === 'shallow' ? 1 : 0; deep[i] = k === 'sea' ? 1 : k === 'shallow' ? 0 : k ? 0.55 : 0;
      }
    }
    kt.context.putImageData(ki, 0, 0); kt.refresh();
    var round = blur(blur(land, w, h, 2), w, h, 2), beach = blur(sand, w, h, 3), jet = blur(hard, w, h, 1), wetB = blur(wet, w, h, 4);
    deep = blur(deep, w, h, 4); sea = blur(sea, w, h, 4);
    var isWater = new Uint8Array(N);
    for (i = 0; i < N; i++) {
      var r = Math.min(1, beach[i] * 5); isWater[i] = land[i] * (1 - r) + round[i] * r < 0.5 ? 1 : 0;
    }
    shoreMap(tex, 'fx_shore', w, h, CELL, isWater, function (i) {
      var wb = Math.max(0.05, wetB[i]);
      return [Math.min(1, deep[i] / wb), Math.min(1, sea[i] / wb), 1 - Math.min(0.5, jet[i] * 0.9)];
    });
    fx.sea = seaN > riverN;
    fx.flow = fx.sea ? [2.2, -3.4] : across >= down ? [-9, 0.8] : [0.8, -7];
    fx.bound = false;
    return seaN + riverN;
  }

  // ---------------------------------------------------------------- soft shadows and sunlit leaves, painted once for each picture
  function silhouette(frame) {
    var w = Math.max(1, Math.round(frame.realWidth)), h = Math.max(1, Math.round(frame.realHeight)), c = document.createElement('canvas'), im = frame.source.image;
    c.width = w; c.height = h;
    var x = c.getContext('2d', { willReadFrequently: true });
    // (a painted picture has more pixels than the size the game gives it)
    if (frame.name === '__BASE' && im.width > frame.cutWidth + 1) x.drawImage(im, frame.x, frame.y, frame.cutWidth, frame.cutHeight);
    else x.drawImage(im, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight, frame.x, frame.y, frame.cutWidth, frame.cutHeight);
    return c;
  }
  var shades = {}, leaves = {};
  function shadeFor(tex, o) {
    var key = 'fxs_' + o.texture.key + '_' + o.frame.name;
    if (shades[key] !== undefined) return shades[key];
    if (!o.frame.source.image || !o.frame.source.image.width) return shades[key] = null;
    var c = silhouette(o.frame), w = c.width, h = c.height, s = c.getContext('2d'), pad = 10, x0 = w, x1 = 0, rows = Math.min(4, h), foot = s.getImageData(0, h - rows, w, rows).data;
    for (var i = 3; i < foot.length; i += 4) if (foot[i] > 60) { var x = (i >> 2) % w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    if (x0 >= x1) { x0 = w * 0.25; x1 = w * 0.75; }
    s.globalCompositeOperation = 'source-in'; s.fillStyle = '#14202c'; s.fillRect(0, 0, w, h);
    var cw = Math.ceil(w + h * SHADE_X + pad * 2), ch = Math.ceil(h * SHADE_Y + pad * 2 + 4), ct = tex.createCanvas(key, cw, ch), g = ct.context;
    var soft = typeof g.filter === 'string';   // (Safari has no canvas blur: a few faint copies do instead)
    g.setTransform(1, 0, -SHADE_X, -SHADE_Y, pad + h * SHADE_X, pad + h * SHADE_Y);
    if (soft) { g.filter = 'blur(' + Math.min(2.4, 0.8 + h / 50) + 'px)'; g.globalAlpha = 0.44; g.drawImage(c, 0, 0); }
    else { g.globalAlpha = 0.1; [[0, 0], [1.5, 0], [-1.5, 0], [0, 2], [0, -2]].forEach(function (q) { g.drawImage(c, q[0], q[1]); }); }
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (soft) g.filter = 'blur(2px)';
    g.globalAlpha = soft ? 0.4 : 0.22; g.fillStyle = '#101a20';   // where it touches the ground
    g.beginPath(); g.ellipse(pad + (x0 + x1) / 2, pad + 1, Math.max(4, (x1 - x0) * 0.62), Math.max(2, (x1 - x0) * 0.16), 0, 0, Math.PI * 2); g.fill();
    ct.refresh();
    return shades[key] = { key: key, ox: (pad + w / 2) / cw, oy: pad / ch };
  }
  function leafFor(tex, o) {
    var key = 'fxl_' + o.texture.key + '_' + o.frame.name;
    if (leaves[key] !== undefined) return leaves[key];
    if (!o.frame.source.image || !o.frame.source.image.width) return leaves[key] = null;
    var c = silhouette(o.frame), w = c.width, h = c.height, g = c.getContext('2d'), im = g.getImageData(0, 0, w, h), a = im.data, src = a.slice(), n = 0;
    function solid(x, y) { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= w || y >= h ? 0 : src[(y * w + x) * 4 + 3] / 255; }
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var i = (y * w + x) * 4, G = src[i + 1], thick = 0;
      if (src[i + 3] < 40 || G <= src[i] || G <= src[i + 2] * 1.12) { a[i + 3] = 0; continue; }
      for (var s = 1; s <= 9; s++) thick += solid(x - s * 0.9, y - s * 1.1);   // less leaf between here and the sun: more light
      a[i] = 225; a[i + 1] = 215; a[i + 2] = 60; a[i + 3] = 255 * (Math.pow(1 - thick / 9, 1.3) * 0.8 + 0.1) * (0.25 + G / 255 * 0.75) * 0.62; n++;
    }
    if (n < 30) return leaves[key] = null;
    var ct = tex.createCanvas(key, w, h); ct.context.putImageData(im, 0, 0); ct.refresh();
    return leaves[key] = key;
  }
  function family(o) { return o.texture.key.replace(/_?[a-z]?\d+$/, '') + o.frame.realWidth + 'x' + o.frame.realHeight; }   // one shadow does for a whole walk
  function standing(o) {
    return (o.type === 'Image' || o.type === 'Sprite') && o.visible && o.alpha > 0.3 && o.originY > 0.9 && o.blendMode === 0 && o.depth > 0 && o.depth < 8900 &&
      o.displayHeight > 7 && !NOT_STANDING.test(o.texture.key);
  }

  // ---------------------------------------------------------------- the scene
  function startWater(scene) {
    var A = scene.A, fx = { on: false };
    if (A.underwater || !able(scene.game) || !scene.animTiles.some(function (a) { return KINDS[a.k]; })) return fx;
    mapWater(scene, fx);
    fx.on = true; fx.last = fx.lastMirror = -9; fx.ox = fx.oy = 0; fx.list = []; fx.shown = new Map(); fx.graded = false;
    fx.img = scene.add.image(0, 0, 'px').setOrigin(0).setFlipY(true).setDepth(-9.5).setVisible(false);
    fx.beamImg = scene.add.image(0, 0, 'px').setOrigin(0).setFlipY(true).setDepth(8998).setVisible(false);
    fx.pen = scene.make.image({ key: 'px', add: false });
    fx.spray = scene.add.particles(0, 0, 'px', { emitting: false, speedY: { min: -24, max: -8 }, speedX: { min: -12, max: 14 }, gravityY: 75, lifespan: { min: 350, max: 750 },
      scale: { start: 0.38, end: 0.16 }, alpha: { start: 0.95, end: 0 }, tint: [0xffffff, 0xd8f4f4, 0xfff0d0] }).setDepth(-8.9);
    return fx;
  }
  function mirrorGap(scene, fx, o) {   // how far below its feet the water begins (-1: too far, or boards are in the way)
    var x = Math.floor(o.x / T);
    for (var k = 0; k < 64; k += 2) {
      var y = Math.floor((o.y + k - 1) / T);
      if (fx.kinds[x + ',' + y]) return k > 2 ? k : 0;
      if (!scene.grid[y] || HARD[scene.grid[y][x]]) return -1;
    }
    return -1;
  }
  function drawMirror(scene, fx, px) {
    var rt = gpu.mirror, pen = fx.pen;
    rt.clear(); rt.beginDraw();
    fx.list.forEach(function (o) {
      var gap = mirrorGap(scene, fx, o);
      if (gap < 0) return;
      pen.setTexture(o.texture.key, o.frame.name).setOrigin(o.originX, 1 - o.originY).setFlip(o.flipX, true).setScale(o.scaleX / px, o.scaleY / px).setAlpha(o.alpha);
      rt.batchDraw(pen, (o.x - fx.ox) / px, (o.y - fx.oy + gap * 0.92 - (/sampan/.test(o.texture.key) ? 5 : 1)) / px);
    });
    rt.endDraw();
  }
  function splash(scene, fx, v, density) {
    for (var tries = 0, left = density; tries < 8 && left > 0; tries++) {
      var e = fx.edges[Math.floor(Math.random() * fx.edges.length)], x = e.x * T, y = e.y * T;
      if (x < v.x - T || x > v.right || y < v.y - T || y > v.bottom) continue;
      if (Math.random() > (e.sea ? 0.5 : 0.15)) { left -= 0.5; continue; }
      if (e.l) fx.spray.emitParticleAt(x + 1, y + Math.random() * T, 1); else if (e.r) fx.spray.emitParticleAt(x + T - 1, y + Math.random() * T, 1);
      else fx.spray.emitParticleAt(x + Math.random() * T, e.u ? y + 5 : y + T - 2, 1);
      left--;
    }
    (scene.boats || []).forEach(function (b) { if (b.spr.active && b.spr.visible && Math.random() < 0.3 * density) fx.spray.emitParticleAt(b.spr.x + (Math.random() - 0.5) * 30, b.spr.y, 1); });
  }
  function dress(scene, fx, Q, sky, now, fresh) {   // shadows and leaf light follow whoever casts them
    var day = Phaser.Math.Clamp(1 - (scene.nightF || 0), 0, 1), sun = Math.min(1, sky.light[0]);
    if (fresh) {
      var here = new Set(fx.list);
      fx.list.forEach(function (o) {
        var e = fx.shown.get(o), fam = family(o);
        if (!e) { e = { shade: scene.add.image(0, 0, 'px').setDepth(-9), leaf: null, fam: '' }; fx.shown.set(o, e); }
        if (e.fam !== fam) {
          e.fam = fam; e.look = shadeFor(scene.textures, o);
          if (e.look) e.shade.setTexture(e.look.key).setOrigin(e.look.ox, e.look.oy);
        }
        var key = Q.leaves && LEAFY.test(o.texture.key) ? leafFor(scene.textures, o) : null;
        if (key && !e.leaf) e.leaf = scene.add.image(0, 0, key).setBlendMode(Phaser.BlendModes.ADD);
        if (e.leaf) { if (key) e.leaf.setTexture(key); e.lit = !!key; }
        e.dry = !fx.kinds[Math.floor(o.x / T) + ',' + Math.floor((o.y - 1) / T)];
      });
      fx.shown.forEach(function (e, o) {
        if (here.has(o)) return;
        if (!o.scene) { e.shade.destroy(); if (e.leaf) e.leaf.destroy(); fx.shown.delete(o); } else { e.shade.setVisible(false); if (e.leaf) e.leaf.setVisible(false); e.away = true; }
      });
      fx.list.forEach(function (o) { fx.shown.get(o).away = false; });
    }
    fx.shown.forEach(function (e, o) {
      if (e.away) return;
      var there = !!o.scene && o.visible;
      e.shade.setVisible(there && e.dry && !!e.look);
      if (there) e.shade.setPosition(o.x, o.y - 1).setScale(Math.abs(o.scaleX), Math.abs(o.scaleY)).setAlpha(o.alpha * (0.35 + 0.65 * day * (0.4 + 0.6 * sun)));
      if (!e.leaf) return;
      e.leaf.setVisible(there && e.lit && day > 0.05);
      if (there) e.leaf.setOrigin(o.originX, o.originY).setPosition(o.x, o.y).setRotation(o.rotation).setScale(o.scaleX, o.scaleY).setFlipX(o.flipX).setDepth(o.depth + 0.01)
        .setAlpha(o.alpha * day * sun * (0.72 + 0.22 * Math.sin(now * 1.5 + o.x * 0.1)));
    });
  }
  function setVec(s, k, v) { var u = s.uniforms[k].value; u.x = v[0]; u.y = v[1]; if (v.length > 2) u.z = v[2]; }
  function runWater(scene, fx) {
    var cam = scene.cameras.main, v = cam.worldView, now = scene.time.now / 1000, Q = LEVELS[LC.Display.quality] || LEVELS.medium;
    if (!v.width) return;   // (the camera has not drawn yet)
    if (scene.animTiles !== fx.tiles || scene.animTiles.length !== fx.count) mapWater(scene, fx);
    var px = cam.zoom < 2.5 ? 2 : 1;   // the wide views of a voyage
    var w = Math.ceil((v.width + MARGIN * 2) / px / 32) * 32, h = Math.ceil((v.height + MARGIN * 2) / px / 32) * 32;
    if (needGpu(scene, w, h) || !fx.bound) {
      bind(gpu.water, 0, 'fx_shore', true); bind(gpu.water, 3, 'fx_kinds');
      fx.img.setTexture('fx_water'); fx.beamImg.setTexture('fx_beams'); fx.bound = true; fx.last = -9;
    }
    var sky = skyAt(scene.S.minutes, Math.max(scene.raining ? 1 : 0, scene.A.fog ? 0.6 : 0));
    if (scene.A.cave) {
      Q = LEVELS.low;
      sky = { sun: [0, 0, 1], light: [0, 0, 0], zen: [0.05, 0.08, 0.14], hor: [0.13, 0.2, 0.24], day: 0.22, beam: 0, lift: [0, 0, 0], gain: [1, 1, 1] };
    }
    look.lift = sky.lift; look.gain = sky.gain; look.glow = Q.glow; look.depth = Phaser.Math.Clamp(1 - (scene.nightF || 0) * 1.1, 0, 1);
    if (Q.grade !== fx.graded) {
      if (Q.grade) { needGrade(scene.game); cam.setPostPipeline('StoryGrade'); } else cam.removePostPipeline('StoryGrade');
      fx.graded = Q.grade;
    }
    var strayed = v.x < fx.ox + 4 || v.y < fx.oy + 4 || v.right > fx.ox + w * px - 4 || v.bottom > fx.oy + h * px - 4;
    var fresh = now - fx.last >= Q.water || now < fx.last || strayed;
    if (fresh) {
      fx.last = now;
      var ox = Math.floor((v.x - MARGIN) / px) * px, oy = Math.floor((v.y - MARGIN) / px) * px, moved = ox !== fx.ox || oy !== fx.oy;
      fx.ox = ox; fx.oy = oy;
      fx.list = scene.children.list.filter(function (o) { return standing(o) && o.x > v.x - 90 && o.x < v.right + 90 && o.y > v.y - 64 && o.y < v.bottom + 90; })
        .sort(function (a, b) { return a.depth - b.depth; });
      if (moved || now - fx.lastMirror >= Q.mirror || now < fx.lastMirror) { fx.lastMirror = now; drawMirror(scene, fx, px); }
      var beams = Q.beams && sky.beam > 0.02;
      (beams ? [gpu.water, gpu.beams] : [gpu.water]).forEach(function (s) {
        var U = s.uniforms;
        U.uT.value = now % 7200; U.uPx.value = px; U.uDay.value = sky.day; U.uRain.value = scene.raining ? 1 : 0; U.uBeam.value = sky.beam;
        setVec(s, 'uCam', [v.centerX, v.centerY]); setVec(s, 'uOrg', [ox, oy]); setVec(s, 'uWorld', [scene.W * T, scene.H * T]); setVec(s, 'uFlow', fx.flow);
        setVec(s, 'uSun', sky.sun); setVec(s, 'uSunC', sky.light); setVec(s, 'uZen', sky.zen); setVec(s, 'uHor', sky.hor);
        redraw(scene.game, s);
      });
      fx.img.setPosition(ox, oy).setScale(px).setVisible(true);
      fx.beamImg.setPosition(ox, oy).setScale(px).setVisible(beams);
      splash(scene, fx, v, LC.Display.preset().density);
    }
    if (!scene.A.cave) dress(scene, fx, Q, sky, now, fresh);
  }

  var create = W.create;
  W.create = function () {
    this.livingWater = null;
    this.events.once('shutdown', function () { this.livingWater = null; }, this);
    return create.apply(this, arguments);
  };
  var update = W.update;
  W.update = function () {
    update.apply(this, arguments);
    if (!this.animTiles || !this.cameras.main) return;
    try {
      if (!this.livingWater) this.livingWater = startWater(this);
      if (this.livingWater.on) runWater(this, this.livingWater);
    } catch (e) {   // a graphics card that cannot do it: put the old water back and carry on
      broken = true;
      var fx = this.livingWater; this.livingWater = { on: false };
      if (fx && fx.img) { fx.img.setVisible(false); fx.beamImg.setVisible(false); if (fx.graded) this.cameras.main.removePostPipeline('StoryGrade'); }
      if (fx && fx.shown) fx.shown.forEach(function (s) { s.shade.setVisible(false); if (s.leaf) s.leaf.setVisible(false); });
      console.warn('Living water is off: ' + e.message);
    }
  };

  // ---------------------------------------------------------------- the home screen: one wide river at dusk
  // One step of this water is two units of that land, like the forest around it. rows(y) lists the wet stretches [left, right] at a height.
  var DUSK = { sun: [-0.52, -0.66, 0.54], light: [1.15, 0.66, 0.34], zen: [0.07, 0.25, 0.50], hor: [0.30, 0.44, 0.70], day: 0.62 };
  LC.HomeWater = {
    able: able,
    start: function (scene, W2, H2, rows) {
      var tex = scene.textures, w = W2 / 2, h = H2 / 2, n = 2, mw = Math.ceil(w / n), mh = Math.ceil(h / n);
      if (!able(scene.game)) return null;
      try {
        if (!tex.exists('fx_home_shore')) {
          var wet = new Uint8Array(mw * mh);
          for (var y = 0; y < mh; y++) rows((y + 0.5) * n * 2).forEach(function (r) {
            for (var x = Math.max(0, Math.round(r[0] / 2 / n)); x < Math.min(mw, Math.round(r[1] / 2 / n)); x++) wet[y * mw + x] = 1;
          });
          shoreMap(tex, 'fx_home_shore', mw, mh, n, wet, function () { return [0.5, 0, 1]; });
          var one = tex.createCanvas('fx_home_kind', 2, 2); one.context.fillStyle = '#ff0000'; one.context.fillRect(0, 0, 2, 2); one.refresh();
          tex.createCanvas('fx_home_mirror', 2, 2).refresh();   // (clear: nothing tall stands close enough to this bank)
        }
        noiseTexture(tex);
        return { w: w, h: h, last: -9, img: scene.add.image(0, 0, 'px').setOrigin(0).setFlipY(true).setScale(2).setDepth(0.5).setVisible(false) };
      } catch (e) { broken = true; console.warn('Living water is off: ' + e.message); return null; }
    },
    run: function (scene, fx, seconds, still) {   // still: reduced motion, so only the camera redraws it
      var cam = scene.cameras.main;
      flowOver(scene, fx, seconds, still, { name: 'home', unit: 2, zoom: 1, bare: 1, look: DUSK, flow: [0.5, -6], aside: 320,   // (the low sun glitters on the river, to the right of the farm)
        cx: cam.scrollX + cam.width / 2, cy: cam.scrollY + cam.height / 2 });
    }
  };
  // Draws one of these lands. o: unit, how much land one step of water covers; zoom, the furthest the camera usually stands back; aside, where the sun glitters
  function flowOver(scene, fx, seconds, still, o) {
    var cam = scene.cameras.main, n = o.unit, vw = cam.width / cam.zoom / n, vh = cam.height / cam.zoom / n, cx = o.cx / n, cy = o.cy / n, x = cx - vw / 2, y = cy - vh / 2;
    function size(v, full) { return Math.ceil((Math.max(v, full / o.zoom / n) + MARGIN * 2) / 32) * 32; }
    var w = size(vw, cam.width), h = size(vh, cam.height), L = lands[o.name];
    try {
      if (!L || L.full !== cam.width + ',' + cam.height || L.w < w || L.h < h) {   // (it keeps the largest it has needed on this screen)
        if (L) { letGo(scene, [L.water]); scene.textures.remove('fx_' + o.name); if (L.glass) scene.textures.remove('fx_' + o.name + '_glass'); }
        L = lands[o.name] = { w: w, h: h, full: cam.width + ',' + cam.height, water: makeShader(scene, o.name, WATER, w, h), glass: o.reflect ? scene.textures.addDynamicTexture('fx_' + o.name + '_glass', w, h) : null };
        bind(L.water, 0, 'fx_' + o.name + '_shore', true); bind(L.water, 1, 'fx_' + o.name + (o.reflect ? '_glass' : '_mirror')); bind(L.water, 2, 'fx_noise', true, true); bind(L.water, 3, 'fx_' + o.name + '_kind');
        fx.ready = false;
      }
      if (!fx.ready) { fx.img.setTexture('fx_' + o.name); fx.ready = true; fx.last = -9; }
      w = L.w; h = L.h;
      var Q = LEVELS[LC.Display.quality] || LEVELS.medium, strayed = x < fx.x + 1 || y < fx.y + 1 || x + vw > fx.x + w - 1 || y + vh > fx.y + h - 1;
      if (fx.last >= 0 && !strayed && (still || Math.abs(seconds - fx.last) < Q.water)) return;
      fx.last = seconds; fx.x = Math.floor(x - (w - vw) / 2); fx.y = Math.floor(y - (h - vh) / 2);
      var s = L.water, U = s.uniforms, K = o.look;
      U.uT.value = (still ? 4 : seconds) % 7200; U.uPx.value = 1; U.uDay.value = K.day; U.uRain.value = U.uBeam.value = 0; U.uBare.value = o.bare;
      setVec(s, 'uCam', [cx + (o.aside || 0), cy]); setVec(s, 'uOrg', [fx.x, fx.y]); setVec(s, 'uWorld', [fx.w, fx.h]); setVec(s, 'uFlow', o.flow);
      setVec(s, 'uSun', K.sun); setVec(s, 'uSunC', K.light); setVec(s, 'uZen', K.zen); setVec(s, 'uHor', K.hor);
      if (o.reflect) o.reflect(L.glass, fx.x, fx.y, w, h);
      redraw(scene.game, s);
      fx.img.setPosition(fx.x * n, fx.y * n).setVisible(true);
    } catch (e) { broken = true; fx.img.setVisible(false); fx.off = true; console.warn('Living water is off: ' + e.message); }
  }

  // ---------------------------------------------------------------- 5v5: the river, the ponds and the pools on the left of the arena
  // moba-art-land.js says which pixels of the painted ground are open water, and paints what stands in it upside down for the mirror.
  var ARENA = { sun: [-0.45, -0.62, 0.64], light: [1, 0.84, 0.6], zen: [0.16, 0.38, 0.52], hor: [0.56, 0.66, 0.66], day: 0.78 };
  LC.ArenaWater = {
    able: able,
    // open: 1 where water can be seen; all: the same with what stands in it; pool: 1 in the shallow pools. One value for every pixel
    map: function (tex, w, h, open, all, pool, mirror) {
      var n = 2, mw = w / n, mh = h / n, wet = new Uint8Array(mw * mh), i, kt = canvasOf(tex, 'fx_moba_kind', w, h), ki = kt.context.createImageData(w, h);
      function at(i) { return (Math.floor(i / mw) * w + i % mw) * n; }
      for (i = 0; i < wet.length; i++) wet[i] = all[at(i)];
      shoreMap(tex, 'fx_moba_shore', mw, mh, n, wet, function (i) { return [pool[at(i)] ? 0.1 : 0.6, 0, 1]; });
      for (i = 0; i < w * h; i++) { ki.data[i * 4] = open[i] * 255; ki.data[i * 4 + 1] = pool[i] * 178; ki.data[i * 4 + 3] = 255; }
      kt.context.putImageData(ki, 0, 0); kt.refresh();
      if (tex.exists('fx_moba_mirror')) tex.remove('fx_moba_mirror');
      tex.addCanvas('fx_moba_mirror', mirror);
    },
    start: function (scene) {
      if (!able(scene.game) || !scene.textures.exists('fx_moba_kind')) return null;
      noiseTexture(scene.textures);
      var src = scene.textures.get('fx_moba_kind').getSourceImage();
      return { w: src.width, h: src.height, last: -9, img: scene.add.image(0, 0, 'px').setOrigin(0).setFlipY(true).setDepth(-9.5).setVisible(false) };
    },
    // What stands still is painted in the land's own mirror. Everybody on screen is added upside down at their feet, just as they are
    // drawn: a sprite this player cannot see has no reflection either. Each one's depth is where it stands; airborne: the shots, drawn 20 in front
    reflect: function (scene, fx, glass, x0, y0, w, h, airborne) {
      var pen = fx.pen || (fx.pen = scene.make.image({ key: 'px', add: false })), list = scene.children.list, n = 0;
      glass.clear(); glass.beginDraw();
      pen.setTexture('fx_moba_mirror').setOrigin(0).setFlip(false, false).setScale(1).setRotation(0).setAlpha(1).clearTint(); glass.batchDraw(pen, -x0, -y0);
      for (var i = 0; i < list.length; i++) {
        var o = list[i];
        if (o.type !== 'Image' && o.type !== 'Sprite' || !o.visible || o.alpha < 0.05 || o.blendMode > 0 || o.depth <= 0 || o.depth > 1400 || o.frame.name === 'arrow') continue;
        var foot = airborne.has(o) ? o.depth - 20 : o.depth, y = foot * 2 - o.y, r = Math.max(o.displayWidth, o.displayHeight);
        if (o.x + r < x0 || o.x - r > Math.min(x0 + w, fx.w) || foot > y0 + h || y + r < y0) continue;
        pen.setTexture(o.texture.key, o.frame.name).setOrigin(o.originX, 1 - o.originY).setFlip(o.flipX, !o.flipY).setScale(o.scaleX, o.scaleY).setRotation(-o.rotation).setAlpha(o.alpha);
        if (o.isTinted) { pen.setTint(o.tintTopLeft); pen.tintFill = o.tintFill; } else pen.clearTint();
        glass.batchDraw(pen, o.x - x0, y - y0); n++;
      }
      glass.endDraw(); fx.mirrored = n;
    },
    run: function (scene, fx, seconds, view, airborne) {
      if (view.x > fx.w - 90) { fx.img.setVisible(false); fx.last = -9; return; }   // only forest in view
      flowOver(scene, fx, seconds, false, { reflect: function (glass, x, y, w, h) { LC.ArenaWater.reflect(scene, fx, glass, x, y, w, h, airborne); }, name: 'moba', unit: 1, zoom: 2.5, bare: 2, look: ARENA, flow: [7, 0.6], cx: view.x + view.w / 2, cy: view.y + view.h / 2 });
    },
    release: function (scene) {
      if (lands.moba) { letGo(scene, [lands.moba.water]); delete lands.moba; }
      ['fx_moba', 'fx_moba_glass', 'fx_moba_kind', 'fx_moba_shore', 'fx_moba_mirror'].forEach(function (k) { if (scene.textures.exists(k)) scene.textures.remove(k); });
    }
  };
})(window.LC);
