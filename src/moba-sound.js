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
    // the five heroes of Phase 2A
    slash: function (t) { A.noise(t, 0.08, 0.2, 'highpass', near(2600), 5200); A.tone(t, 'triangle', near(300), 140, 0.06, 0.1); },
    langkah: function (t) { A.noise(t, 0.2, 0.22, 'bandpass', 900, 3800); A.tone(t + 0.05, 'triangle', 320, 640, 0.1, 0.07); },
    libas: function (t) { A.noise(t, 0.13, 0.2, 'highpass', 1800, 4600); A.noise(t + 0.1, 0.13, 0.18, 'highpass', 2600, 5400); },
    janji: function (t) { A.gong(196, t, 1, 0.14); [0, 2, 4].forEach(function (d, i) { A.bell(A.freq(d + 5), t + 0.06 + i * 0.07, 0.6, 0.09); }); },
    percik: function (t) { A.tone(t, 'sine', near(700), 1500, 0.12, 0.09); for (var i = 0; i < 3; i++) A.bell(near(1900 + i * 300), t + 0.03 + i * 0.04, 0.16, 0.04); },
    suluh: function (t) { [0, 2, 4].forEach(function (d, i) { A.bell(A.freq(d + 7), t + i * 0.08, 0.5, 0.08); }); },
    purnama: function (t) { [0, 2, 4, 7].forEach(function (d, i) { A.bell(A.freq(d + 5), t + i * 0.07, 1.1, 0.09); }); A.tone(t, 'sine', 220, 330, 0.7, 0.07); },
    lompat: function (t) { A.tone(t, 'sine', near(300), 720, 0.16, 0.13); A.noise(t, 0.08, 0.1, 'bandpass', 900, 1800); },
    bayang: function (t) { A.noise(t, 0.26, 0.16, 'bandpass', 2200, 500); A.tone(t, 'sine', 760, 280, 0.2, 0.07); },
    buaya: function (t) { A.noise(t, 0.4, 0.16, 'lowpass', 300, 900); [0, 0.1, 0.2, 0.3].forEach(function (d, i) { A.tone(t + d, 'triangle', 140 + i * 24, 90, 0.08, 0.16); }); },
    tumbuk: function (t) { A.noise(t, 0.09, 0.3, 'lowpass', 1300, 300); A.tone(t, 'triangle', near(210), 70, 0.12, 0.26); },
    sapu: function (t) { A.noise(t, 0.2, 0.2, 'bandpass', 500, 1700); A.tone(t + 0.1, 'triangle', 150, 80, 0.08, 0.14); },
    kunci: function (t) { A.noise(t, 0.07, 0.24, 'lowpass', 900, 300); for (var i = 0; i < 4; i++) A.bell(near(1100 + i % 2 * 260), t + 0.05 + i * 0.06, 0.14, 0.07); },
    tiupan: function (t) { A.noise(t, 0.34, 0.24, 'bandpass', 500, 2200); },
    pusaran: function (t) { A.noise(t, 0.7, 0.14, 'bandpass', 700, 1500); A.tone(t, 'sine', 240, 420, 0.5, 0.05); },
    ribut: function (t) { A.noise(t, 1, 0.2, 'lowpass', 1200, 300); A.tone(t + 0.12, 'sine', 90, 40, 0.6, 0.26); A.noise(t + 0.14, 0.12, 0.2, 'highpass', 2600, 900); },
    // the jungle and the court
    stamp: function (t) { A.tone(t, 'sine', near(110), 50, 0.18, 0.26); A.noise(t, 0.1, 0.16, 'lowpass', 700, 200); },
    poof: function (t) { A.noise(t, 0.22, 0.22, 'lowpass', 1800, 300); },
    splash: function (t) { A.noise(t, 0.32, 0.24, 'bandpass', 900, 2600); A.noise(t + 0.08, 0.26, 0.14, 'highpass', 2400, 4200); },
    wailing: function (t) { A.tone(t, 'sine', near(520), 700, 0.24, 0.07); A.tone(t + 0.14, 'sine', near(690), 470, 0.3, 0.06); },
    roar: function (t) { A.tone(t, 'sawtooth', 92, 58, 0.7, 0.16); A.tone(t, 'sine', 70, 40, 0.8, 0.26); A.noise(t, 0.6, 0.2, 'lowpass', 600, 180); },
    gempa: function (t) { A.noise(t, 1.7, 0.42, 'lowpass', 520, 80); A.tone(t, 'sine', 58, 30, 1.6, 0.36); for (var i = 0; i < 12; i++) A.noise(t + 0.08 + i * 0.11, 0.06, 0.34 - i * 0.02, 'bandpass', near(1300), 600); },
    kecipak: function (t) { A.noise(t, 0.13, 0.085, 'bandpass', near(1100), 2300); A.tone(t + 0.03, 'sine', near(520), 880, 0.07, 0.03); },   // feet in shallow water
    tread: function (t) { A.tone(t, 'sine', near(84), 38, 0.2, 0.26); A.noise(t, 0.12, 0.2, 'lowpass', 800, 160); },
    // the towers' powers, and Laskar Perkasa's fists
    manjanik: function (t) { A.noise(t, 0.12, 0.2, 'bandpass', 700, 300); A.tone(t, 'triangle', near(190), 90, 0.12, 0.2); A.noise(t + 0.1, 0.42, 0.15, 'bandpass', 500, 1500); },
    boulder: function (t) { A.tone(t, 'sine', 110, 36, 0.36, 0.38); A.noise(t, 0.24, 0.34, 'lowpass', 1300, 160); [0.07, 0.13, 0.2].forEach(function (d) { A.noise(t + d, 0.05, 0.12, 'bandpass', near(1100), 500); }); },
    sinar: function (t) { A.tone(t, 'sine', 240, 960, 0.85, 0.09); A.tone(t + 0.1, 'triangle', 480, 1440, 0.75, 0.04); A.noise(t + 0.3, 0.55, 0.06, 'highpass', 2600, 5200); },
    beam: function (t) { A.tone(t, 'sawtooth', 1500, 190, 0.3, 0.08); A.tone(t, 'sine', 760, 95, 0.34, 0.2); A.noise(t, 0.32, 0.12, 'highpass', 3400, 1200); },
    thump: function (t) { A.tone(t, 'sine', near(120), 52, 0.14, 0.2); A.noise(t, 0.08, 0.2, 'bandpass', near(900), 420); },
    stun: function (t) { A.bell(880, t, 0.3, 0.07); A.bell(988, t + 0.09, 0.3, 0.06); A.bell(880, t + 0.18, 0.3, 0.05); },
    tower: function (t) { A.tone(t, 'triangle', 520, 170, 0.14, 0.13); A.noise(t, 0.09, 0.1, 'bandpass', 1000, 400); },
    warn: function (t) { A.tone(t, 'square', 440, 430, 0.09, 0.05); A.tone(t + 0.13, 'square', 440, 430, 0.09, 0.05); },
    crack: function (t) { [0, 0.05, 0.12].forEach(function (d, i) { A.noise(t + d, 0.06, 0.62 - i * 0.12, 'bandpass', near(2300 - i * 420), 800); }); A.tone(t, 'triangle', near(210), 80, 0.12, 0.3); },
    rumble: function (t) { A.noise(t, 1.5, 0.3, 'lowpass', 150, 520); A.tone(t, 'sine', 46, 74, 1.5, 0.24); for (var i = 0; i < 7; i++) A.noise(t + 0.15 + i * 0.18, 0.06, 0.3 + i * 0.04, 'bandpass', near(1500), 700); },
    shatter: function (t) { A.noise(t, 0.22, 0.3, 'highpass', 2600, 6000); for (var i = 0; i < 6; i++) A.bell(near(2300 - i * 190), t + i * 0.045, 0.34, 0.1); },
    collapse: function (t) { A.noise(t, 1.7, 0.42, 'lowpass', 1500, 70); A.tone(t, 'sine', 92, 28, 1.1, 0.42); [0.22, 0.4, 0.55, 0.8, 1.02].forEach(function (d, i) { A.noise(t + d, 0.09, 0.26 - i * 0.03, 'lowpass', near(1100), 260); A.tone(t + d, 'triangle', near(130), 58, 0.1, 0.2 - i * 0.02); }); A.gong(82, t + 0.1, 2.6, 0.2); },
    fall: function (t) { A.noise(t, 0.9, 0.34, 'lowpass', 900, 90); A.tone(t, 'sine', 80, 32, 0.7, 0.34); A.gong(98, t + 0.15, 1.8, 0.16); },
    ko: function (t) { A.gong(196, t, 0.9, 0.2); A.noise(t, 0.1, 0.24, 'lowpass', 900, 300); },
    down: function (t) { [330, 262, 196].forEach(function (f, i) { A.bell(f, t + i * 0.14, 0.6, 0.13); }); },
    // Phase 2B
    buy: function (t) { [0, 2, 4].forEach(function (d, i) { A.bell(A.freq(d + 9), t + i * 0.05, 0.3, 0.08); }); A.noise(t, 0.05, 0.08, 'highpass', 3000, 5000); },
    sell: function (t) { A.bell(near(1100), t, 0.2, 0.07); A.bell(780, t + 0.07, 0.2, 0.06); },
    ping: function (t) { A.bell(988, t, 0.35, 0.12); A.bell(1319, t + 0.1, 0.4, 0.11); },
    sp_langkah: function (t) { A.noise(t, 0.16, 0.2, 'bandpass', 700, 3400); },
    sp_penawar: function (t) { [0, 2, 4, 7].forEach(function (d, i) { A.bell(A.freq(d + 6), t + i * 0.05, 0.5, 0.07); }); },
    sp_lari: function (t) { A.noise(t, 0.3, 0.16, 'bandpass', 600, 2600); A.tone(t, 'sine', 260, 620, 0.24, 0.08); },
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
