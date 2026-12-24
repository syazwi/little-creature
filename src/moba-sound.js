/* Lima Pendekar: its own sounds, made in code with the helpers of audio.js. play(name) is short and soft; the scene
 * decides which few sounds are worth hearing (see soundLine in scenes/Moba.js). */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var A = LC.Audio;
  function near(f) { return f * (0.94 + Math.random() * 0.12); }   // a little different every time
  var S = {
    punch: function (t) { A.noise(t, 0.07, 0.26, 'lowpass', 900, 260); A.tone(t, 'triangle', near(170), 70, 0.09, 0.22); },
    dart: function (t) { A.noise(t, 0.06, 0.16, 'bandpass', near(2400), 1200); A.tone(t, 'sine', near(620), 300, 0.05, 0.07); },
    spell: function (t) { A.tone(t, 'sine', near(420), 640, 0.1, 0.08); A.noise(t, 0.07, 0.07, 'bandpass', 1700, 900); },
    hit: function (t) { A.noise(t, 0.05, 0.2, 'bandpass', near(1500), 600); A.tone(t, 'triangle', near(240), 120, 0.06, 0.12); },
    ouch: function (t) { A.noise(t, 0.08, 0.24, 'lowpass', 1200, 400); A.tone(t, 'sawtooth', near(210), 110, 0.11, 0.08); },
    last: function (t) { A.bell(near(1320), t, 0.22, 0.09); A.bell(1760, t + 0.05, 0.2, 0.06); },
    batu: function (t) { A.noise(t, 0.16, 0.16, 'lowpass', 500, 180); A.tone(t, 'triangle', 130, 210, 0.16, 0.16); },
    crash: function (t) { A.noise(t, 0.16, 0.3, 'lowpass', 1400, 240); A.tone(t, 'triangle', 120, 48, 0.2, 0.28); },
    besi: function (t) { A.bell(330, t, 0.5, 0.12); A.bell(495, t + 0.04, 0.4, 0.08); },
    bumi: function (t) { A.tone(t, 'sine', 95, 34, 0.5, 0.42); A.noise(t, 0.4, 0.3, 'lowpass', 700, 90); },
    sumpit: function (t) { A.noise(t, 0.16, 0.24, 'bandpass', 3200, 900); A.tone(t, 'sine', 900, 320, 0.13, 0.1); },
    undur: function (t) { A.noise(t, 0.14, 0.14, 'bandpass', 700, 2000); },
    hujan: function (t) { for (var i = 0; i < 6; i++) A.noise(t + i * 0.1, 0.05, 0.12, 'bandpass', near(2300), 1100); },
    lada: function (t) { A.noise(t, 0.26, 0.2, 'highpass', 1800, 3600); },
    bulatan: function (t) { A.tone(t, 'sine', 190, 340, 0.3, 0.12); A.noise(t, 0.34, 0.08, 'bandpass', 500, 1200); },
    kawah: function (t) { A.noise(t, 0.5, 0.26, 'lowpass', 900, 260); for (var i = 0; i < 4; i++) A.tone(t + i * 0.08, 'sine', near(180 + i * 50), 320, 0.09, 0.1); },
    stun: function (t) { A.bell(880, t, 0.3, 0.07); A.bell(988, t + 0.09, 0.3, 0.06); A.bell(880, t + 0.18, 0.3, 0.05); },
    tower: function (t) { A.tone(t, 'triangle', 520, 170, 0.14, 0.13); A.noise(t, 0.09, 0.1, 'bandpass', 1000, 400); },
    warn: function (t) { A.tone(t, 'square', 440, 430, 0.09, 0.05); A.tone(t + 0.13, 'square', 440, 430, 0.09, 0.05); },
    fall: function (t) { A.noise(t, 0.9, 0.34, 'lowpass', 900, 90); A.tone(t, 'sine', 80, 32, 0.7, 0.34); A.gong(98, t + 0.15, 1.8, 0.16); },
    ko: function (t) { A.gong(196, t, 0.9, 0.2); A.noise(t, 0.1, 0.24, 'lowpass', 900, 300); },
    down: function (t) { [330, 262, 196].forEach(function (f, i) { A.bell(f, t + i * 0.14, 0.6, 0.13); }); },
    ready: function (t) { A.bell(1175, t, 0.3, 0.05); },
    no: function (t) { A.tone(t, 'triangle', 180, 150, 0.06, 0.12); },
    recall: function (t) { for (var i = 0; i < 4; i++) A.bell(A.freq(i * 2 + 3), t + i * 0.12, 0.6, 0.06); },
    begin: function (t) { A.gong(116, t, 1.6, 0.2); [0, 2, 4].forEach(function (d, i) { A.bell(A.freq(d + 5), t + 0.2 + i * 0.1, 0.8, 0.09); }); },
    win: function (t) { [0, 2, 4, 5, 7].forEach(function (d, i) { A.bell(A.freq(d + 3), t + i * 0.13, 1.2, 0.13); }); A.gong(147, t + 0.6, 2.4, 0.2); },
    lose: function (t) { [4, 2, 1, -1].forEach(function (d, i) { A.bell(A.freq(d), t + i * 0.22, 1.2, 0.12); }); A.gong(87, t + 0.8, 2.2, 0.16); }
  };
  LC.MobaSound = { names: Object.keys(S), play: function (name) {
    if (!A || !A.ctx || A.ctx.state !== 'running' || !A.vol.sfx) return false;
    if (!S[name]) { A.sfx(name); return true; }
    S[name](A.ctx.currentTime + 0.01);
    return true;
  } };
})(window.LC);
