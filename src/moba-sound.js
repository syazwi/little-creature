/* Lima Pendekar: its own sounds, made in code with the helpers of audio.js. play(name) is short and soft; the scene
 * decides which few sounds are worth hearing (see soundLine in scenes/Moba.js). */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var A = LC.Audio;
  function near(f) { return f * (0.94 + Math.random() * 0.12); }   // a little different every time
  function whiz(t, metal) {
    A.noise(t + 0.035, 0.11, 0.19, 'bandpass', near(3500), 780);
    A.tone(t + 0.04, 'sine', near(metal ? 1620 : 1240), 480, 0.1, 0.07);
    if (metal) A.bell(near(2350), t + 0.17, 0.13, 0.09);
  }
  var S = {
    punch: function (t) { A.noise(t, 0.02, 0.4, 'highpass', 2600, 3800); A.tone(t, 'triangle', near(330), 95, 0.11, 0.5); A.noise(t, 0.09, 0.5, 'bandpass', near(950), 380); A.tone(t, 'sine', 150, 58, 0.13, 0.4); },
    dart: function (t) { A.noise(t, 0.07, 0.4, 'bandpass', near(2600), 1100); A.tone(t, 'triangle', near(760), 330, 0.06, 0.2); A.tone(t, 'sine', near(190), 120, 0.05, 0.14); whiz(t, false); },
    spell: function (t) { A.tone(t, 'triangle', near(440), 900, 0.12, 0.2); A.bell(near(1250), t + 0.03, 0.2, 0.08); A.noise(t, 0.09, 0.2, 'bandpass', 1900, 900); },
    hit: function (t) { A.noise(t, 0.05, 0.45, 'bandpass', near(1600), 600); A.tone(t, 'triangle', near(360), 140, 0.08, 0.32); },
    ouch: function (t) { A.noise(t, 0.1, 0.5, 'lowpass', 1700, 420); A.tone(t, 'triangle', near(470), 190, 0.11, 0.34); A.tone(t, 'sawtooth', near(230), 105, 0.14, 0.14); },
    last: function (t) { A.bell(near(1320), t, 0.22, 0.09); A.bell(1760, t + 0.05, 0.2, 0.06); },
    batu: function (t) { A.tone(t, 'triangle', near(210), 400, 0.16, 0.34); A.noise(t, 0.22, 0.4, 'bandpass', 620, 1900); A.noise(t, 0.05, 0.3, 'bandpass', 1200, 700); },
    crash: function (t) { A.noise(t, 0.04, 0.4, 'highpass', 2000, 3200); A.noise(t, 0.18, 0.55, 'bandpass', near(1300), 300); A.tone(t, 'triangle', near(260), 60, 0.2, 0.4); [0.08, 0.14].forEach(function (d) { A.noise(t + d, 0.04, 0.2, 'bandpass', near(1700), 800); }); },
    besi: function (t) { A.bell(near(660), t, 0.6, 0.24); A.bell(990, t + 0.03, 0.45, 0.16); A.bell(1485, t + 0.05, 0.3, 0.09); A.noise(t, 0.05, 0.24, 'highpass', 2800, 5200); A.tone(t, 'triangle', 220, 330, 0.18, 0.2); },
    bumi: function (t) { A.tone(t, 'sine', 95, 34, 0.5, 0.42); A.tone(t, 'triangle', 330, 70, 0.26, 0.42); A.noise(t, 0.34, 0.6, 'bandpass', 1100, 260); A.noise(t, 0.03, 0.4, 'highpass', 2200, 3000); for (var i = 0; i < 5; i++) A.noise(t + 0.12 + i * 0.07, 0.05, 0.24 - i * 0.03, 'bandpass', near(1500), 700); },
    daun: function (t) { A.noise(t, 0.09, 0.3, 'highpass', 2600, 5200); A.noise(t + 0.06, 0.12, 0.34, 'bandpass', 3400, 1900); A.noise(t + 0.15, 0.14, 0.22, 'highpass', 4200, 2400); },   // leaping through the crowns
    terbang: function (t) { A.noise(t, 0.34, 0.44, 'bandpass', 380, 2600); A.tone(t, 'triangle', near(140), 540, 0.3, 0.32); A.tone(t, 'sine', 70, 150, 0.22, 0.3); A.noise(t, 0.05, 0.4, 'lowpass', 900, 300); },   // Badang takes off
    sumpit: function (t) { A.noise(t, 0.18, 0.4, 'bandpass', 3000, 900); A.tone(t, 'triangle', 980, 340, 0.13, 0.2); A.tone(t, 'sine', 240, 130, 0.08, 0.2); },
    undur: function (t) { A.noise(t, 0.16, 0.45, 'bandpass', 700, 2700); A.tone(t, 'triangle', 300, 660, 0.11, 0.24); A.noise(t + 0.1, 0.12, 0.2, 'highpass', 2600, 4400); },
    hujan: function (t) { for (var i = 0; i < 7; i++) { A.noise(t + i * 0.09, 0.06, 0.4, 'bandpass', near(2500), 1100); A.tone(t + i * 0.09, 'triangle', near(880), 380, 0.05, 0.16); } },
    lada: function (t) { A.noise(t, 0.28, 0.32, 'highpass', 1800, 3800); A.noise(t, 0.16, 0.34, 'bandpass', 900, 2200); A.tone(t, 'triangle', 340, 200, 0.1, 0.16); },
    bulatan: function (t) { A.tone(t, 'triangle', 260, 620, 0.3, 0.22); A.noise(t, 0.34, 0.3, 'bandpass', 600, 1700); for (var i = 0; i < 4; i++) A.tone(t + 0.05 + i * 0.07, 'sine', near(520 + i * 120), 900 + i * 120, 0.06, 0.12); },
    kawah: function (t) { A.noise(t, 0.5, 0.4, 'bandpass', 800, 320); A.tone(t, 'triangle', 420, 170, 0.4, 0.18); for (var i = 0; i < 6; i++) A.tone(t + i * 0.08, 'sine', near(300 + i * 70), 620, 0.08, 0.16); },
    // the five heroes of Phase 2A
    slash: function (t) { A.noise(t, 0.12, 0.34, 'highpass', near(3000), 6400); A.noise(t + 0.015, 0.09, 0.36, 'bandpass', near(2100), 900); A.bell(near(2500), t + 0.02, 0.14, 0.06); A.tone(t + 0.02, 'triangle', near(330), 140, 0.08, 0.26); },
    langkah: function (t) { A.noise(t, 0.2, 0.42, 'bandpass', 900, 4200); A.tone(t + 0.03, 'triangle', 320, 940, 0.12, 0.2); A.bell(2350, t + 0.1, 0.2, 0.07); },
    libas: function (t) { [0, 0.1].forEach(function (d) { A.noise(t + d, 0.13, 0.3, 'highpass', 1900, 5200); A.noise(t + d, 0.11, 0.32, 'bandpass', 700, 2400); A.tone(t + d, 'triangle', 380, 200, 0.08, 0.16); }); },
    janji: function (t) { A.gong(196, t, 1, 0.14); [0, 2, 4].forEach(function (d, i) { A.bell(A.freq(d + 5), t + 0.06 + i * 0.07, 0.6, 0.09); }); },
    percik: function (t) { A.tone(t, 'sine', near(700), 1500, 0.12, 0.09); for (var i = 0; i < 3; i++) A.bell(near(1900 + i * 300), t + 0.03 + i * 0.04, 0.16, 0.04); },
    suluh: function (t) { [0, 2, 4].forEach(function (d, i) { A.bell(A.freq(d + 7), t + i * 0.08, 0.5, 0.08); }); },
    sergap: function (t) { A.tone(t, 'sawtooth', near(130), 260, 0.14, 0.12); A.tone(t, 'triangle', near(280), 820, 0.18, 0.28); A.noise(t, 0.2, 0.34, 'bandpass', 700, 2600); },   // the tiger's leap
    padam: function (t) { [7, 4, 2, 0].forEach(function (d, i) { A.bell(A.freq(d + 5), t + i * 0.06, 0.5, 0.08); }); A.noise(t, 0.2, 0.14, 'bandpass', 1900, 700); },   // the light goes back into the lantern
    cahaya: function (t) { [0, 2, 4, 7].forEach(function (d, i) { A.bell(A.freq(d + 5), t + i * 0.07, 1.1, 0.09); }); A.tone(t, 'sine', 220, 330, 0.7, 0.07); },
    lompat: function (t) { A.tone(t, 'triangle', near(300), 860, 0.17, 0.3); A.noise(t, 0.14, 0.3, 'bandpass', 800, 2200); },
    bayang: function (t) { A.noise(t, 0.26, 0.16, 'bandpass', 2200, 500); A.tone(t, 'sine', 760, 280, 0.2, 0.07); },
    buaya: function (t) { A.noise(t, 0.4, 0.3, 'bandpass', 420, 1300); [0, 0.1, 0.2, 0.3].forEach(function (d, i) { A.tone(t + d, 'triangle', 380 + i * 40, 150, 0.08, 0.34); A.noise(t + d, 0.03, 0.4, 'bandpass', near(1700), 900); }); },
    tumbuk: function (t) { A.noise(t, 0.02, 0.4, 'highpass', 2400, 3600); A.noise(t, 0.1, 0.55, 'bandpass', 1300, 360); A.tone(t, 'triangle', near(360), 80, 0.14, 0.5); A.tone(t, 'sine', 170, 60, 0.14, 0.3); },
    langkah2: function (t) { A.noise(t, 0.17, 0.44, 'bandpass', 4200, 1100); A.noise(t + 0.02, 0.1, 0.3, 'highpass', near(3400), 6800); A.tone(t + 0.02, 'triangle', 860, 300, 0.12, 0.22); A.bell(2800, t + 0.07, 0.2, 0.08); },   // the blade comes back
    langkah3: function (t) { A.noise(t, 0.26, 0.4, 'bandpass', 600, 3600); A.tone(t, 'triangle', 240, 980, 0.24, 0.26); A.bell(1175, t + 0.05, 0.3, 0.1); },   // up into the air
    hempas: function (t) { A.tone(t, 'sine', 120, 38, 0.32, 0.44); A.tone(t, 'triangle', near(380), 70, 0.2, 0.48); A.noise(t, 0.03, 0.5, 'highpass', 2600, 5200); A.noise(t, 0.24, 0.5, 'bandpass', near(1300), 320); A.bell(near(1760), t, 0.3, 0.1); },   // and down
    tumbuk2: function (t) { A.noise(t, 0.12, 0.44, 'bandpass', near(700), 2600); A.tone(t + 0.03, 'triangle', near(420), 110, 0.12, 0.44); A.noise(t + 0.03, 0.07, 0.44, 'bandpass', 1500, 520); },
    tumbuk3: function (t) { A.noise(t, 0.2, 0.46, 'bandpass', 500, 3000); A.tone(t, 'triangle', 280, 760, 0.16, 0.26); },
    tendang: function (t) { A.tone(t, 'sine', 130, 42, 0.26, 0.42); A.tone(t, 'triangle', near(440), 80, 0.16, 0.5); A.noise(t, 0.03, 0.46, 'highpass', 2400, 4200); A.noise(t, 0.16, 0.5, 'bandpass', near(1500), 400); },
    sapu: function (t) { A.noise(t, 0.22, 0.45, 'bandpass', 500, 2200); A.tone(t + 0.09, 'triangle', 300, 110, 0.1, 0.34); A.noise(t + 0.1, 0.08, 0.3, 'lowpass', 900, 300); },
    kunci: function (t) { A.noise(t, 0.07, 0.4, 'bandpass', 1100, 400); for (var i = 0; i < 4; i++) A.bell(near(1100 + i % 2 * 260), t + 0.05 + i * 0.06, 0.18, 0.16); A.tone(t, 'triangle', 260, 120, 0.12, 0.3); },
    tiupan: function (t) { A.noise(t, 0.36, 0.5, 'bandpass', 500, 2700); A.noise(t + 0.04, 0.26, 0.16, 'highpass', 2400, 5000); A.tone(t, 'sine', 300, 720, 0.24, 0.1); },
    pusaran: function (t) {   // it rushes off, howls round and round as it sucks, and dies away
      A.noise(t, 0.3, 0.4, 'bandpass', 420, 2600); A.tone(t, 'triangle', 240, 620, 0.36, 0.14);
      for (var i = 0; i < 6; i++) { A.noise(t + 0.16 + i * 0.22, 0.26, 0.34 - i * 0.03, 'bandpass', i % 2 ? 1900 : 900, i % 2 ? 900 : 2100); A.tone(t + 0.16 + i * 0.22, 'sine', i % 2 ? 620 : 430, i % 2 ? 430 : 620, 0.24, 0.09); }
      A.noise(t + 0.1, 1.3, 0.2, 'lowpass', 520, 260); A.noise(t + 1.4, 0.3, 0.24, 'bandpass', 1500, 380);
    },
    angkat: function (t) { A.noise(t, 0.26, 0.4, 'bandpass', near(600), 3200); A.tone(t, 'triangle', near(260), 980, 0.24, 0.3); A.tone(t + 0.02, 'sine', near(520), 1500, 0.2, 0.1); },   // up into the air
    jatuh: function (t) { A.tone(t, 'sine', near(140), 46, 0.2, 0.42); A.tone(t, 'triangle', near(320), 84, 0.13, 0.42); A.noise(t, 0.13, 0.46, 'bandpass', near(900), 280); A.noise(t, 0.04, 0.5, 'bandpass', near(2100), 1100); },   // and down again
    ribut: function (t) { A.noise(t, 1, 0.36, 'lowpass', 1500, 380); A.tone(t + 0.12, 'sine', 90, 40, 0.6, 0.26); A.noise(t + 0.13, 0.14, 0.5, 'bandpass', 2400, 800); A.noise(t + 0.22, 0.4, 0.34, 'bandpass', 900, 300); },
    // v3.58: every weapon lands with its own sound
    kick: function (t) { A.noise(t, 0.015, 0.3, 'highpass', 2800, 4200); A.tone(t, 'triangle', near(430), 150, 0.08, 0.4); A.noise(t, 0.07, 0.42, 'bandpass', near(1300), 560); },
    stab: function (t) { A.noise(t, 0.03, 0.34, 'highpass', 3000, 4600); A.tone(t, 'triangle', near(720), 230, 0.07, 0.32); A.noise(t, 0.06, 0.4, 'bandpass', near(1700), 700); },
    zap: function (t) { A.tone(t, 'triangle', near(1150), 400, 0.11, 0.26); A.bell(near(1560), t, 0.18, 0.12); A.noise(t, 0.09, 0.32, 'bandpass', 2600, 1100); },
    puff: function (t) { A.noise(t, 0.15, 0.46, 'bandpass', near(700), 2100); A.tone(t, 'triangle', near(380), 180, 0.1, 0.18); },
    bite: function (t) { [0, 0.055].forEach(function (d) { A.noise(t + d, 0.03, 0.5, 'bandpass', near(1900), 1000); A.tone(t + d, 'triangle', near(340), 130, 0.07, 0.32); }); },
    sizzle: function (t) { A.noise(t, 0.2, 0.24, 'highpass', 2300, 5200); A.noise(t, 0.12, 0.34, 'bandpass', 1300, 800); A.tone(t, 'triangle', near(330), 170, 0.09, 0.18); },
    kena: function (t) { A.tone(t, 'triangle', near(250), 82, 0.15, 0.42); A.noise(t, 0.11, 0.42, 'bandpass', near(700), 280); A.noise(t, 0.02, 0.3, 'highpass', 3000, 4500); },   // a blow that reached a hero
    tebuk: function (t) { A.noise(t, 0.05, 0.5, 'bandpass', near(2100), 1100); A.tone(t, 'triangle', near(560), 300, 0.06, 0.3); [0.05, 0.1].forEach(function (d) { A.noise(t + d, 0.03, 0.2, 'bandpass', near(2600), 1500); }); },   // on the stone of a tower
    ayun: function (t) { A.noise(t, 0.14, 0.4, 'bandpass', near(600), near(2300)); },   // a fist or a blade on its way
    clash: function (t) { A.noise(t, 0.025, 0.4, 'bandpass', near(1900), 1200); A.tone(t, 'triangle', near(640), near(430), 0.05, 0.3); },   // the laskar's wooden spears
    busur: function (t) { A.tone(t, 'triangle', near(330), 170, 0.07, 0.26); A.noise(t, 0.09, 0.3, 'bandpass', near(1500), 3000); },   // an archer lets go of the string
    // v3.91: Puteri Bongsu, Maya, Kudin with Leman and Sani, and Si Kelam
    kolam: function (t) { A.noise(t, 0.2, 0.38, 'bandpass', 800, 2800); A.tone(t, 'triangle', near(340), 640, 0.16, 0.26); [4, 7].forEach(function (d, i) { A.bell(A.freq(d + 5), t + i * 0.06, 0.4, 0.11); }); },
    mayangjatuh: function (t) { A.noise(t, 0.22, 0.48, 'bandpass', near(620), 2400); A.tone(t, 'triangle', near(260), 560, 0.12, 0.32); for (var i = 0; i < 5; i++) A.tone(t + 0.08 + i * 0.05, 'sine', near(700 + i * 140), 1300, 0.05, 0.13); A.bell(A.freq(9), t + 0.05, 0.4, 0.1); },
    lagu: function (t) { [4, 7, 9, 7].forEach(function (d, i) { A.tone(t + i * 0.1, 'triangle', A.freq(d + 5), A.freq(d + 5), 0.17, 0.24); A.tone(t + i * 0.1, 'sine', A.freq(d + 12), A.freq(d + 12), 0.15, 0.1); }); A.noise(t, 0.4, 0.12, 'bandpass', 600, 1500); },   // four notes of her song
    terpikat: function (t) { [9, 11, 14].forEach(function (d, i) { A.bell(A.freq(d), t + i * 0.055, 0.5, 0.14); A.tone(t + i * 0.055, 'triangle', A.freq(d), A.freq(d), 0.1, 0.16); }); },
    beradik: function (t) { A.noise(t, 0.6, 0.4, 'bandpass', 420, 2200); [0, 2, 4, 7, 9, 12, 14].forEach(function (d, i) { A.bell(A.freq(d + 3), t + i * 0.06, 0.8, 0.12); A.tone(t + i * 0.06, 'triangle', A.freq(d + 3), A.freq(d + 3), 0.14, 0.16); }); },   // seven sisters, seven notes
    hilai: function (t) { for (var i = 0; i < 6; i++) { A.tone(t + i * 0.068, 'triangle', near(820 - i * 46), 560 - i * 34, 0.055, 0.4 - i * 0.03); A.tone(t + i * 0.068, 'sawtooth', near(410 - i * 22), 300 - i * 18, 0.05, 0.1); } A.noise(t, 0.3, 0.2, 'bandpass', 1400, 3000); },   // ha ha ha ha
    takut: function (t) { for (var i = 0; i < 4; i++) A.tone(t + i * 0.05, 'triangle', near(820 + (i % 2) * 170), 620, 0.05, 0.44); A.noise(t, 0.16, 0.36, 'bandpass', 1700, 800); },
    hilang: function (t) { A.noise(t, 0.16, 0.54, 'bandpass', 3000, 700); A.tone(t, 'triangle', near(1100), 300, 0.15, 0.4); A.bell(1760, t, 0.3, 0.1); },
    muncul: function (t) { A.noise(t, 0.14, 0.42, 'bandpass', 700, 3000); A.tone(t, 'triangle', near(280), 980, 0.12, 0.32); A.bell(1320, t + 0.06, 0.34, 0.12); },
    jerit: function (t) { A.tone(t + 0.3, 'triangle', near(700), 1500, 0.16, 0.36); A.tone(t + 0.44, 'triangle', 1500, 900, 0.34, 0.34); A.tone(t + 0.3, 'sawtooth', 352, 740, 0.2, 0.1); A.noise(t, 0.34, 0.24, 'bandpass', 500, 1800); A.noise(t + 0.36, 0.42, 0.34, 'bandpass', 2600, 900); },   // a breath, and then
    asap: function (t) { A.noise(t, 0.26, 0.48, 'bandpass', near(520), 1500); A.noise(t + 0.05, 0.2, 0.2, 'highpass', 2200, 3600); A.tone(t, 'triangle', near(240), 130, 0.14, 0.3); },
    durian2: function (t) { A.noise(t, 0.18, 0.56, 'bandpass', 900, 3000); A.tone(t, 'triangle', near(340), 760, 0.16, 0.46); },
    sorak3: function (t) { [0, 0.13, 0.26].forEach(function (d, i) { A.tone(t + d, 'triangle', A.freq([4, 7, 9][i] + 5), A.freq([4, 7, 9][i] + 5), 0.11, 0.26); A.tone(t + d, 'sawtooth', A.freq([4, 7, 9][i]), A.freq([4, 7, 9][i]), 0.09, 0.07); A.noise(t + d, 0.03, 0.26, 'bandpass', near(1900), 1100); }); },   // Sani's rebab, and they clap
    rempuh: function (t) { [0, 0.07, 0.14].forEach(function (d) { A.noise(t + d, 0.05, 0.44, 'bandpass', near(900), 420); A.tone(t + d, 'triangle', near(260), 130, 0.05, 0.36); }); A.noise(t, 0.26, 0.34, 'bandpass', 600, 2600); [330, 392, 494].forEach(function (f, i) { A.tone(t + 0.02 * i, 'triangle', near(f), f * 1.2, 0.18, 0.14); }); },   // six feet, and "heave!"
    empat: function (t) { [0, 4, 7, 12].forEach(function (d, i) { A.tone(t + i * 0.1, 'triangle', A.freq(d + 5), A.freq(d + 5), 0.42 - i * 0.08, 0.2); A.bell(A.freq(d + 5), t + i * 0.1, 0.6, 0.12); }); A.noise(t, 0.42, 0.24, 'bandpass', 500, 2600); },
    // Sekawan one by one: a hand-over (three quick steps and two notes), a high note, a durian that comes down, and three blows that are one
    tukar: function (t) { [0, 0.055, 0.11].forEach(function (d) { A.noise(t + d, 0.035, 0.3, 'bandpass', near(1100), 520); }); [0, 7].forEach(function (d, i) { A.tone(t + 0.06 + i * 0.07, 'triangle', A.freq(d + 5), A.freq(d + 5), 0.12, 0.24); }); A.noise(t, 0.14, 0.26, 'bandpass', 700, 2200); },
    nada: function (t) { [12, 16].forEach(function (d, i) { A.tone(t + i * 0.03, 'triangle', A.freq(d + 5) * 0.94, A.freq(d + 5), 0.26, 0.24); A.tone(t + i * 0.03, 'sawtooth', A.freq(d), A.freq(d) * 1.01, 0.2, 0.05); }); A.noise(t, 0.2, 0.34, 'bandpass', 1800, 4200); A.bell(A.freq(17), t + 0.05, 0.4, 0.1); },
    luruh: function (t) { A.noise(t, 0.22, 0.5, 'bandpass', 500, 2400); A.tone(t, 'triangle', near(190), 460, 0.18, 0.36); },
    luruhjatuh: function (t) { A.noise(t, 0.04, 0.5, 'highpass', 1700, 3000); A.noise(t, 0.2, 0.5, 'bandpass', near(900), 220); A.tone(t, 'sine', near(170), 44, 0.24, 0.6); [0.07, 0.12].forEach(function (d) { A.noise(t + d, 0.04, 0.24, 'bandpass', near(1500), 700); }); },
    tigasama: function (t) { [150, 205, 270].forEach(function (f) { A.tone(t, 'triangle', near(f), f * 0.32, 0.2, 0.34); }); A.noise(t, 0.05, 0.55, 'highpass', 1800, 3600); A.noise(t, 0.32, 0.5, 'bandpass', 1500, 240); A.tone(t, 'sine', 120, 38, 0.42, 0.5); [0, 4, 7].forEach(function (d) { A.bell(A.freq(d + 5), t + 0.03, 0.8, 0.11); }); },
    telan: function (t) { A.noise(t, 0.18, 0.44, 'bandpass', 2400, 500); A.tone(t, 'triangle', near(620), 150, 0.16, 0.36); A.noise(t + 0.17, 0.04, 0.5, 'bandpass', near(1600), 800); A.tone(t + 0.18, 'sine', near(260), 90, 0.12, 0.36); },   // in, and gulp
    gigit: function (t) { A.noise(t, 0.035, 0.6, 'highpass', 2200, 4200); A.noise(t, 0.1, 0.62, 'bandpass', near(1700), 620); A.tone(t, 'triangle', near(520), 160, 0.11, 0.54); },
    larut: function (t) { A.noise(t, 0.34, 0.38, 'bandpass', 1500, 320); A.tone(t, 'triangle', near(440), 110, 0.3, 0.32); A.tone(t + 0.04, 'sine', 660, 165, 0.3, 0.12); },
    gelap: function (t) { A.gong(82, t, 1.1, 0.18); A.tone(t, 'triangle', 233, 110, 0.6, 0.32); A.tone(t, 'triangle', 247, 117, 0.6, 0.2); A.noise(t, 0.6, 0.5, 'bandpass', 2000, 420); A.tone(t, 'triangle', 740, 280, 0.4, 0.14); },
    kawan: function (t) { [0, 0.07, 0.14].forEach(function (d, i) { A.tone(t + d, 'triangle', A.freq([4, 7, 11][i] + 5), A.freq([4, 7, 11][i] + 5), 0.14, 0.3); A.bell(A.freq([4, 7, 11][i] + 5), t + d, 0.5, 0.12); }); },
    // v3.90: Puteri Sejinjang, Puteri Gunung Ledang, the little Naga and Si Tanggang
    antan: function (t) { A.tone(t, 'sine', near(170), 52, 0.2, 0.46); A.tone(t, 'triangle', near(430), 120, 0.1, 0.46); A.noise(t, 0.05, 0.44, 'bandpass', near(1100), 420); A.tone(t + 0.01, 'triangle', near(760), 540, 0.06, 0.2); A.noise(t + 0.05, 0.12, 0.2, 'highpass', 2600, 5200); },   // wood on wood, and the rice in it
    belah: function (t) { A.noise(t, 0.16, 0.48, 'bandpass', 520, 2600); A.tone(t, 'triangle', near(270), 560, 0.14, 0.42); A.tone(t + 0.1, 'triangle', near(860), 560, 0.08, 0.28); },
    retak: function (t) { A.tone(t, 'sine', 118, 36, 0.36, 0.46); A.tone(t, 'triangle', near(340), 66, 0.2, 0.46); A.noise(t, 0.035, 0.6, 'highpass', 2000, 4200); for (var i = 0; i < 6; i++) { A.noise(t + i * 0.035, 0.05, 0.6 - i * 0.06, 'bandpass', near(1800 - i * 110), 640); A.tone(t + i * 0.035, 'triangle', near(300 + i * 40), 110, 0.05, 0.2); } },   // the crack runs along
    tampi: function (t) { [0, 0.11].forEach(function (d, i) { A.noise(t + d, 0.13, 0.42 - i * 0.1, 'highpass', near(2100), 5200); A.noise(t + d, 0.1, 0.34, 'bandpass', near(800), 2600); }); for (var i = 0; i < 7; i++) A.noise(t + 0.08 + i * 0.03, 0.02, 0.24, 'bandpass', near(4200), 2600); A.tone(t + 0.02, 'triangle', near(360), 620, 0.12, 0.2); },
    lesung: function (t) { A.tone(t, 'triangle', 420, 150, 0.4, 0.34); A.noise(t, 0.42, 0.4, 'bandpass', 2200, 420); [0, 5, 7].forEach(function (d, i) { A.bell(A.freq(d + 2), t + i * 0.07, 0.6, 0.12); }); },   // the mortar falls out of the sky
    jambatan: function (t) { for (var i = 0; i < 7; i++) { A.bell(A.freq(i + 5), t + i * 0.036, 0.5, 0.12); A.tone(t + i * 0.036, 'triangle', near(620 + i * 90), 420, 0.05, 0.2); } A.noise(t, 0.24, 0.24, 'bandpass', 700, 3000); },   // plank by plank
    emas: function (t) { [0, 4, 7, 11].forEach(function (d, i) { A.bell(A.freq(d + 7), t + i * 0.022, 0.55, 0.14); }); A.noise(t, 0.09, 0.3, 'highpass', 2800, 5400); A.tone(t, 'triangle', 330, 494, 0.14, 0.26); },
    embun: function (t) { [9, 7, 11, 4, 9].forEach(function (d, i) { A.tone(t + i * 0.075, 'sine', A.freq(d + 7), A.freq(d + 7) * 0.72, 0.09, 0.2); A.bell(A.freq(d + 7), t + i * 0.075, 0.42, 0.1); }); A.noise(t, 0.3, 0.13, 'highpass', 3000, 5600); },   // drops of dew
    kabus: function (t) { A.noise(t, 0.9, 0.36, 'bandpass', 380, 1500); A.noise(t + 0.1, 0.8, 0.2, 'highpass', 1700, 3600); [0, 4, 7, 9].forEach(function (d, i) { A.tone(t + 0.08 + i * 0.1, 'triangle', A.freq(d), A.freq(d), 0.5, 0.1); }); A.gong(196, t, 1.1, 0.1); },
    pancut: function (t) { A.noise(t, 0.26, 0.5, 'bandpass', 700, 3000); A.noise(t + 0.02, 0.2, 0.22, 'highpass', 2600, 5000); A.tone(t, 'triangle', near(300), 820, 0.16, 0.24); for (var i = 0; i < 3; i++) A.tone(t + 0.08 + i * 0.05, 'sine', near(900 + i * 160), 1500, 0.05, 0.1); },
    selam: function (t) { A.noise(t, 0.16, 0.5, 'bandpass', 2200, 420); A.tone(t, 'triangle', near(520), 130, 0.18, 0.36); for (var i = 0; i < 5; i++) A.tone(t + 0.12 + i * 0.05, 'sine', near(340 + i * 60), 760 + i * 70, 0.05, 0.16); },   // down, and bubbles
    percikair: function (t) { A.noise(t, 0.24, 0.52, 'bandpass', near(520), 2700); A.noise(t + 0.06, 0.26, 0.26, 'highpass', 4200, 2000); A.tone(t, 'triangle', near(240), 620, 0.12, 0.34); for (var i = 0; i < 4; i++) A.tone(t + 0.12 + i * 0.045, 'sine', near(1000 + i * 210), 1600, 0.04, 0.1); },   // and up again
    ombak: function (t) { A.noise(t, 0.9, 0.5, 'bandpass', 320, 1700); A.noise(t + 0.12, 0.8, 0.3, 'highpass', 1500, 3400); A.tone(t, 'sine', 70, 118, 0.5, 0.36); A.noise(t + 0.55, 0.5, 0.36, 'bandpass', 2300, 500); A.tone(t, 'triangle', near(190), 330, 0.4, 0.22); },
    karang: function (t) { A.noise(t, 0.13, 0.46, 'bandpass', 600, 2600); A.tone(t, 'triangle', near(330), 640, 0.13, 0.38); A.bell(near(1180), t + 0.04, 0.26, 0.1); },
    batukarang: function (t) { A.noise(t, 0.03, 0.5, 'highpass', 2400, 4600); A.noise(t, 0.14, 0.5, 'bandpass', near(1700), 480); A.tone(t, 'triangle', near(420), 90, 0.14, 0.46); [0.05, 0.1, 0.14].forEach(function (d, i) { A.bell(near(1500 + i * 320), t + d, 0.14, 0.13); }); },
    jadibatu: function (t) { [0, 0.07, 0.13, 0.18].forEach(function (d, i) { A.noise(t + d, 0.05, 0.62, 'bandpass', near(1900 - i * 230), 700); A.tone(t + d, 'triangle', near(330 - i * 40), 110, 0.06, 0.36); }); A.tone(t + 0.2, 'sine', 120, 62, 0.4, 0.36); A.bell(330, t + 0.2, 0.7, 0.12); },   // layer by layer
    retakbatu: function (t, n) { var up = n > 1 ? 1.35 : 1; A.noise(t, 0.03, 0.6, 'highpass', 2200, 4400); [0, 0.05, 0.09].forEach(function (d, i) { A.noise(t + d, 0.05, 0.56 - i * 0.1, 'bandpass', near(1700 - i * 200) * up, 680 * up); A.tone(t + d, 'triangle', near(360 - i * 40) * up, 130 * up, 0.05, 0.3); }); },   // a crack in him, and a higher one
    pecahbatu: function (t) {   // it blows apart: the bang, the boom under it, and stones that come down
      A.noise(t, 0.05, 0.7, 'highpass', 1800, 4200); A.noise(t, 0.34, 0.7, 'bandpass', near(1900), 320); A.noise(t + 0.02, 0.5, 0.4, 'bandpass', 700, 180); A.tone(t, 'sine', 150, 36, 0.42, 0.56); A.tone(t, 'triangle', near(400), 62, 0.26, 0.5); A.tone(t, 'sawtooth', near(210), 48, 0.2, 0.16);
      for (var i = 0; i < 8; i++) { A.noise(t + 0.16 + i * 0.055, 0.035, 0.4 - i * 0.04, 'bandpass', near(1900), 800); A.tone(t + 0.16 + i * 0.055, 'triangle', near(300), 140, 0.03, 0.18 - i * 0.018); }
    },
    sumpah: function (t) { A.gong(98, t, 1.2, 0.2); A.tone(t, 'sawtooth', 196, 185, 0.44, 0.1); A.tone(t, 'triangle', 392, 370, 0.44, 0.24); A.tone(t, 'triangle', 466, 440, 0.44, 0.16); A.noise(t, 0.4, 0.22, 'bandpass', 500, 2200); },   // the old curse
    sihir: function (t) { A.noise(t, 0.34, 0.46, 'bandpass', 2800, 520); A.tone(t, 'triangle', 880, 208, 0.34, 0.32); A.tone(t, 'sine', 110, 44, 0.5, 0.4); [0, 3, 6].forEach(function (d, i) { A.bell(A.freq(d + 9), t + 0.03 + i * 0.05, 0.5, 0.12); }); },
    bunga: function (t) { [4, 9].forEach(function (d, i) { A.bell(A.freq(d + 7), t + i * 0.06, 0.4, 0.13); A.tone(t + i * 0.06, 'triangle', A.freq(d + 7), A.freq(d + 7), 0.08, 0.14); }); },
    // v3.89: Hang Tuah, Kebo Taruna, Pak Damit and Puteri Santubong
    tikam: function (t) { A.noise(t, 0.14, 0.42, 'bandpass', 1000, 4600); A.tone(t + 0.02, 'triangle', near(420), 1180, 0.1, 0.26); A.bell(near(2500), t + 0.08, 0.26, 0.1); },
    patah: function (t) { A.bell(near(990), t, 0.42, 0.18); A.bell(1980, t + 0.02, 0.3, 0.09); A.noise(t, 0.05, 0.32, 'highpass', 3000, 5600); A.tone(t, 'triangle', 260, 390, 0.16, 0.22); },   // the blade comes up
    balas: function (t) { A.noise(t, 0.2, 0.44, 'bandpass', 700, 4600); A.tone(t, 'sine', 150, 44, 0.26, 0.42); A.tone(t, 'triangle', near(480), 90, 0.18, 0.46); [0, 0.06, 0.12].forEach(function (d, i) { A.bell(near(1320 + i * 440), t + d, 0.32, 0.15); }); },   // and gives it all back
    setia: function (t) { A.gong(147, t, 1.1, 0.16); [0, 4, 7, 9].forEach(function (d, i) { A.bell(A.freq(d + 5), t + 0.05 + i * 0.08, 0.8, 0.1); }); A.noise(t, 0.3, 0.2, 'bandpass', 500, 2400); },
    sauh: function (t) { A.noise(t, 0.2, 0.42, 'bandpass', 420, 2200); A.tone(t, 'triangle', near(190), 420, 0.16, 0.34); for (var i = 0; i < 6; i++) { A.bell(near(1500 + i % 2 * 420), t + 0.03 + i * 0.045, 0.1, 0.13); A.noise(t + 0.03 + i * 0.045, 0.02, 0.24, 'bandpass', near(3000), 1800); } },
    tarik: function (t) { for (var i = 0; i < 7; i++) { A.bell(near(1900 - i * 90), t + i * 0.028, 0.09, 0.15); A.noise(t + i * 0.028, 0.02, 0.28, 'bandpass', near(2700), 1500); } A.tone(t, 'triangle', near(330), 150, 0.2, 0.34); A.noise(t + 0.18, 0.08, 0.4, 'bandpass', 900, 300); },   // the chain runs back
    layar: function (t) { [0, 0.09, 0.17].forEach(function (d, i) { A.noise(t + d, 0.08, 0.44 - i * 0.08, 'bandpass', near(520), 1500); }); [0, 4, 7].forEach(function (d, i) { A.bell(A.freq(d + 4), t + 0.05 + i * 0.07, 0.6, 0.1); }); A.tone(t, 'triangle', 200, 330, 0.24, 0.2); },
    jong: function (t) { A.tone(t, 'sawtooth', 98, 104, 0.46, 0.16); A.tone(t, 'triangle', 196, 208, 0.46, 0.26); A.tone(t + 0.02, 'triangle', 588, 622, 0.42, 0.16); A.tone(t + 0.02, 'sawtooth', 392, 415, 0.4, 0.07); A.noise(t, 0.4, 0.26, 'bandpass', 300, 1500); },   // the horn of the ship
    gelora: function (t) { A.noise(t, 0.5, 0.5, 'bandpass', 420, 2600); A.noise(t + 0.1, 0.5, 0.36, 'lowpass', 1600, 300); A.tone(t, 'sine', 96, 36, 0.5, 0.44); A.tone(t + 0.05, 'triangle', near(300), 80, 0.24, 0.4); for (var i = 0; i < 6; i++) A.tone(t + 0.14 + i * 0.06, 'sine', near(500 + i * 90), 900 + i * 60, 0.06, 0.1); },   // and the ship
    das: function (t) { A.noise(t, 0.02, 0.44, 'highpass', 2400, 3800); A.tone(t, 'sine', near(190), 60, 0.12, 0.44); A.tone(t, 'triangle', near(420), 120, 0.07, 0.34); A.noise(t, 0.12, 0.44, 'bandpass', near(1100), 320); whiz(t, true); },   // his little cannon
    berantai: function (t) { A.noise(t, 0.03, 0.46, 'highpass', 2200, 3800); A.tone(t, 'sine', 160, 48, 0.2, 0.46); A.noise(t, 0.2, 0.48, 'bandpass', 1200, 300); [0.05, 0.11, 0.17].forEach(function (d) { A.bell(near(1700), t + d, 0.12, 0.12); }); },
    tong: function (t) { A.noise(t, 0.2, 0.34, 'bandpass', 500, 1700); A.tone(t, 'triangle', near(260), 420, 0.16, 0.26); [0.38, 0.45].forEach(function (d, i) { A.tone(t + d, 'triangle', near(230), 120, 0.08, 0.4 - i * 0.16); A.noise(t + d, 0.04, 0.34, 'bandpass', 800, 360); }); },   // it lands on the ground
    ledak: function (t) { A.noise(t, 0.03, 0.5, 'highpass', 2000, 4200); A.tone(t, 'sine', 130, 32, 0.46, 0.48); A.tone(t, 'triangle', near(300), 56, 0.26, 0.46); A.noise(t, 0.46, 0.54, 'bandpass', 1300, 180); for (var i = 0; i < 6; i++) A.noise(t + 0.12 + i * 0.05, 0.03, 0.3 - i * 0.03, 'bandpass', near(1900), 900); },
    cebis: function (t) { A.noise(t, 0.12, 0.44, 'bandpass', near(1500), 420); A.tone(t, 'triangle', near(300), 90, 0.1, 0.36); A.noise(t + 0.05, 0.05, 0.24, 'highpass', 2600, 4600); },
    dentum: function (t) { A.noise(t, 0.04, 0.54, 'highpass', 1800, 4200); A.tone(t, 'sine', 118, 28, 0.6, 0.5); A.tone(t, 'triangle', 340, 48, 0.32, 0.48); A.noise(t, 0.6, 0.54, 'bandpass', 1500, 140); A.noise(t + 0.24, 0.5, 0.2, 'lowpass', 900, 160); },   // you hear it all over the water village
    benang: function (t) { [0, 2, 4, 6].forEach(function (d, i) { A.tone(t + i * 0.035, 'triangle', A.freq(d + 9), A.freq(d + 9), 0.12, 0.2); A.bell(A.freq(d + 9), t + i * 0.035, 0.22, 0.09); }); A.noise(t, 0.14, 0.18, 'highpass', 3000, 6200); },
    jerat: function (t) { A.tone(t, 'triangle', near(520), 1150, 0.1, 0.32); A.tone(t + 0.08, 'triangle', near(1150), 700, 0.08, 0.26); A.noise(t, 0.1, 0.34, 'bandpass', 1900, 3600); A.bell(near(1750), t + 0.09, 0.26, 0.14); },   // the thread pulls tight
    kain: function (t) { [0, 0.08].forEach(function (d) { A.noise(t + d, 0.1, 0.36, 'bandpass', near(700), 2000); }); [2, 5, 7].forEach(function (d, i) { A.bell(A.freq(d + 5), t + 0.06 + i * 0.07, 0.55, 0.11); }); },
    tenun: function (t) { for (var i = 0; i < 9; i++) { A.tone(t + i * 0.05, 'triangle', A.freq(4 + i), A.freq(4 + i), 0.16, 0.18); A.bell(A.freq(4 + i), t + i * 0.05, 0.4, 0.08); } A.noise(t, 0.44, 0.16, 'highpass', 2600, 5600); },
    // defending
    tangkis: function (t) { A.bell(near(1180), t, 0.32, 0.22); A.bell(near(1770), t, 0.24, 0.13); A.bell(2650, t, 0.13, 0.08); A.noise(t, 0.04, 0.4, 'highpass', 2800, 5600); A.tone(t, 'triangle', near(420), 250, 0.07, 0.3); },
    pecah: function (t) { A.noise(t, 0.2, 0.34, 'highpass', 2300, 6400); A.tone(t, 'triangle', 560, 120, 0.18, 0.34); for (var i = 0; i < 6; i++) A.bell(near(2100 - i * 230), t + i * 0.035, 0.24, 0.14); },
    pulih: function (t) { [0, 2, 4].forEach(function (d, i) { A.bell(A.freq(d + 7), t + i * 0.06, 0.45, 0.13); }); A.tone(t, 'triangle', 420, 760, 0.24, 0.1); },
    degup: function (t) { [0, 0.17].forEach(function (d, i) { A.tone(t + d, 'sine', 120, 52, 0.13, 0.5 - i * 0.14); A.tone(t + d, 'triangle', 330, 110, 0.07, 0.3 - i * 0.1); A.noise(t + d, 0.05, 0.3 - i * 0.1, 'bandpass', 620, 300); }); },   // your heart, when little health is left
    kentung: function (t) { [0, 0.17, 0.34, 0.43, 0.52].forEach(function (d, i) { A.tone(t + d, 'triangle', near(530), 430, 0.1, i ? 0.36 : 0.46); A.tone(t + d, 'sine', 262, 215, 0.13, 0.26); A.noise(t + d, 0.02, 0.36, 'bandpass', 1700, 1000); }); },   // the village's slit drum calls: a tower of yours is in trouble
    // under every ultimate: gold for you and your friends, dark for the enemy
    agung: function (t) { A.gong(147, t, 1.5, 0.3); A.gong(294, t, 1, 0.16); [0, 2, 4].forEach(function (d, i) { A.bell(A.freq(d + 6), t + i * 0.045, 0.8, 0.12); }); A.noise(t, 0.3, 0.2, 'bandpass', 500, 2600); },
    agungFoe: function (t) { A.gong(110, t, 1.6, 0.34); A.gong(156, t, 1.3, 0.24); A.bell(311, t, 0.9, 0.16); A.bell(440, t + 0.05, 0.8, 0.12); A.noise(t, 0.36, 0.26, 'bandpass', 1600, 340); },
    pijar: function (t) { A.tone(t, 'triangle', near(980), 170, 0.16, 0.36); A.noise(t, 0.12, 0.42, 'bandpass', 2200, 600); A.bell(near(1480), t, 0.18, 0.1); A.tone(t, 'sine', 180, 60, 0.14, 0.3); },   // a tower's shot lands
    // the jungle and the court
    stamp: function (t) { A.tone(t, 'sine', near(110), 50, 0.18, 0.26); A.tone(t, 'triangle', near(300), 90, 0.12, 0.34); A.noise(t, 0.12, 0.4, 'bandpass', 900, 280); },
    poof: function (t) { A.noise(t, 0.22, 0.22, 'lowpass', 1800, 300); },
    splash: function (t) { A.noise(t, 0.32, 0.3, 'bandpass', 800, 2600); A.noise(t + 0.06, 0.26, 0.16, 'highpass', 2400, 4200); A.tone(t, 'triangle', 340, 130, 0.1, 0.2); },
    // the night. A frog, a low gong and the first crickets; the rooster at sunrise; a voice from the water; the earth that opens; and a cold hand
    senja: function (t) { [0, 0.34].forEach(function (d) { A.tone(t + d, 'square', near(190), 150, 0.13, 0.13); A.tone(t + d + 0.02, 'triangle', near(420), 330, 0.1, 0.16); }); A.bell(660, t + 0.1, 0.9, 0.05); A.bell(523, t + 0.45, 1.2, 0.05); },
    malam: function (t) { A.tone(t, 'sine', 98, 92, 1.7, 0.3); A.tone(t, 'triangle', 196, 185, 1.2, 0.12); A.noise(t, 1.5, 0.1, 'bandpass', 500, 1500); [392, 466, 440, 349].forEach(function (f, i) { A.tone(t + 0.3 + i * 0.3, 'sine', f, f * 1.03, 0.42, 0.14); A.tone(t + 0.3 + i * 0.3, 'triangle', f * 2.01, f * 2, 0.34, 0.08); }); S.jengkerik(t + 1); },
    jengkerik: function (t) { for (var n = 0; n < 3; n++) for (var i = 0; i < 5; i++) A.tone(t + n * 0.24 + i * 0.026, 'sine', 4300, 4150, 0.018, 0.05); },
    fajar: function (t) { [[0, 520, 760, 0.13], [0.15, 700, 800, 0.11], [0.28, 760, 1010, 0.2], [0.49, 1010, 560, 0.44]].forEach(function (q) { A.tone(t + q[0], 'sawtooth', q[1], q[2], q[3], 0.09); A.tone(t + q[0], 'triangle', q[1], q[2], q[3], 0.2); }); [523, 659, 784].forEach(function (f, i) { A.bell(f, t + 0.75 + i * 0.12, 0.9, 0.07); }); },
    puteri: function (t) { var f = near(560); A.tone(t, 'sine', f, f * 1.19, 0.32, 0.14); A.tone(t + 0.28, 'sine', f * 1.19, f * 0.94, 0.42, 0.13); A.tone(t + 0.02, 'sine', f * 2, f * 2.38, 0.3, 0.03); A.noise(t, 0.4, 0.09, 'bandpass', 1500, 2600); },
    mayat: function (t) { A.noise(t, 0.28, 0.4, 'bandpass', near(700), 260); A.tone(t + 0.05, 'sawtooth', near(118), 82, 0.5, 0.13); A.tone(t + 0.08, 'triangle', near(340), 230, 0.42, 0.16); },
    dingin: function (t) { A.noise(t, 0.12, 0.36, 'bandpass', near(1900), 700); A.tone(t, 'triangle', near(620), 260, 0.16, 0.26); A.bell(near(1850), t + 0.01, 0.2, 0.05); },
    wailing: function (t) { A.tone(t, 'sine', near(520), 700, 0.24, 0.07); A.tone(t + 0.14, 'sine', near(690), 470, 0.3, 0.06); },
    roar: function (t) { A.tone(t, 'sawtooth', 92, 58, 0.7, 0.16); A.tone(t, 'sawtooth', 230, 140, 0.6, 0.09); A.tone(t, 'sine', 70, 40, 0.8, 0.26); A.noise(t, 0.6, 0.34, 'bandpass', 700, 300); },
    belantan: function (t) { A.noise(t, 0.42, 0.5, 'bandpass', 260, near(1500)); A.noise(t + 0.1, 0.3, 0.3, 'bandpass', near(700), 300); A.tone(t, 'triangle', near(120), 210, 0.34, 0.3); },   // a whole tree on its way round
    hentam: function (t) { A.tone(t, 'sine', 88, 30, 0.55, 0.44); A.tone(t, 'triangle', near(300), 62, 0.28, 0.5); A.noise(t, 0.04, 0.5, 'highpass', 1800, 2800); A.noise(t, 0.4, 0.6, 'bandpass', near(900), 220); A.tone(t + 0.01, 'square', near(190), 90, 0.07, 0.16); for (var i = 0; i < 6; i++) A.noise(t + 0.14 + i * 0.08, 0.05, 0.24 - i * 0.03, 'bandpass', near(1400), 650); },   // and down on the ground
    gempa: function (t) { A.noise(t, 1.7, 0.42, 'lowpass', 520, 80); A.tone(t, 'sine', 58, 30, 1.6, 0.36); for (var i = 0; i < 12; i++) A.noise(t + 0.08 + i * 0.11, 0.06, 0.34 - i * 0.02, 'bandpass', near(1300), 600); },
    kecipak: function (t) { A.noise(t, 0.13, 0.085, 'bandpass', near(1100), 2300); A.tone(t + 0.03, 'sine', near(520), 880, 0.07, 0.03); },   // feet in shallow water
    tread: function (t) { A.tone(t, 'sine', near(84), 38, 0.2, 0.26); A.tone(t, 'triangle', near(240), 80, 0.1, 0.2); A.noise(t, 0.12, 0.26, 'bandpass', 800, 260); },
    // the bosses of the upper ring: how each comes, how it draws back, and its two blows
    auman: function (t) { A.tone(t, 'sawtooth', near(150), 240, 0.16, 0.14); A.tone(t + 0.14, 'sawtooth', near(250), 96, 0.62, 0.2); A.tone(t + 0.14, 'square', near(126), 60, 0.6, 0.07); A.noise(t, 0.2, 0.3, 'bandpass', 500, 1300); A.noise(t + 0.16, 0.6, 0.44, 'bandpass', 1300, 380); },   // a tiger's roar
    bongkar: function (t) { A.noise(t, 0.8, 0.44, 'lowpass', 420, 1300); A.tone(t, 'sine', 62, 110, 0.6, 0.3); for (var i = 0; i < 9; i++) A.noise(t + 0.1 + i * 0.075, 0.05, 0.4, 'bandpass', near(1500), 700); for (i = 0; i < 4; i++) A.tone(t + 0.45 + i * 0.09, 'triangle', near(760), 420, 0.04, 0.24); },   // something digs itself out of the sand
    deru: function (t) { A.noise(t, 0.9, 0.42, 'bandpass', 380, 1900); A.noise(t + 0.3, 0.7, 0.24, 'highpass', 2200, 4600); A.tone(t + 0.1, 'sawtooth', 84, 176, 0.5, 0.13); A.tone(t + 0.5, 'sawtooth', 190, 88, 0.6, 0.15); A.tone(t, 'sine', 60, 120, 0.7, 0.24); },   // the water rises
    geram: function (t) { for (var i = 0; i < 6; i++) A.tone(t + i * 0.05, 'sawtooth', near(118 + i * 6), 88, 0.055, 0.2); A.noise(t, 0.32, 0.26, 'bandpass', 520, 900); },
    desis: function (t) { A.noise(t, 0.42, 0.24, 'highpass', 2600, 5200); A.noise(t, 0.4, 0.3, 'bandpass', 420, 1500); },
    ketik: function (t) { [0, 0.07, 0.17, 0.24].forEach(function (d, i) { A.tone(t + d, 'triangle', near(i % 2 ? 900 : 700), 430, 0.035, 0.36); A.noise(t + d, 0.02, 0.4, 'bandpass', near(2300), 1300); }); },
    cakar: function (t) { [0, 0.04, 0.08].forEach(function (d) { A.noise(t + d, 0.1, 0.36, 'highpass', near(2600), 6000); A.noise(t + d, 0.09, 0.34, 'bandpass', near(1700), 700); }); A.tone(t, 'sawtooth', near(240), 110, 0.16, 0.12); A.tone(t + 0.04, 'triangle', near(360), 100, 0.12, 0.34); },
    terkam: function (t) { A.tone(t, 'sine', 118, 40, 0.34, 0.42); A.tone(t, 'triangle', near(330), 70, 0.2, 0.46); A.noise(t, 0.26, 0.55, 'bandpass', near(1200), 300); A.noise(t, 0.03, 0.4, 'highpass', 2400, 4200); A.tone(t, 'sawtooth', near(220), 92, 0.34, 0.14); },
    sepit: function (t) { A.noise(t, 0.025, 0.6, 'bandpass', 2600, 1500); A.tone(t, 'triangle', near(980), 420, 0.06, 0.46); A.tone(t + 0.02, 'triangle', near(300), 74, 0.18, 0.46); A.tone(t, 'sine', 120, 44, 0.26, 0.36); A.noise(t + 0.02, 0.2, 0.44, 'bandpass', 1200, 340); },   // the big claw snaps shut
    pusing: function (t) { A.noise(t, 0.34, 0.5, 'bandpass', near(600), 2300); [0, 0.07, 0.14].forEach(function (d) { A.tone(t + d, 'triangle', near(620), 260, 0.06, 0.3); A.noise(t + d, 0.05, 0.3, 'bandpass', near(1800), 800); }); },
    semburan: function (t) { A.noise(t, 0.5, 0.5, 'bandpass', 900, 2700); A.noise(t, 0.44, 0.28, 'highpass', 2300, 4800); A.tone(t, 'triangle', 420, 160, 0.2, 0.26); for (var i = 0; i < 5; i++) A.tone(t + 0.12 + i * 0.07, 'sine', near(560 + i * 60), 960, 0.05, 0.12); },   // a jet of water
    libasan: function (t) { A.noise(t, 0.3, 0.5, 'bandpass', 420, near(2500)); A.noise(t + 0.12, 0.3, 0.3, 'highpass', 2200, 4600); A.tone(t + 0.1, 'triangle', near(320), 90, 0.18, 0.4); A.tone(t + 0.1, 'sine', 130, 50, 0.22, 0.28); },
    sengat: function (t) { A.noise(t, 0.03, 0.44, 'highpass', 3000, 5200); A.tone(t, 'triangle', near(1250), 260, 0.1, 0.42); A.noise(t + 0.05, 0.34, 0.24, 'highpass', 2400, 5200); A.noise(t + 0.03, 0.16, 0.34, 'bandpass', 1300, 700); },   // and the venom sizzles
    bangkit: function (t) { A.noise(t, 1, 0.4, 'bandpass', 300, 1500); A.noise(t + 0.35, 0.7, 0.24, 'highpass', 2000, 4400); A.tone(t, 'sawtooth', 58, 92, 0.6, 0.16); A.tone(t + 0.5, 'sawtooth', 104, 52, 0.8, 0.18); A.tone(t + 0.1, 'triangle', 176, 118, 1, 0.26); for (var i = 0; i < 6; i++) A.tone(t + i * 0.09, 'sine', near(300 + i * 70), 620 + i * 60, 0.06, 0.12); },   // the Kraken comes up
    gelegak: function (t) { [0, 0.07, 0.13, 0.22, 0.28, 0.37].forEach(function (d, i) { A.tone(t + d, 'sine', near(360 + i * 90), near(760 + i * 110), 0.06, 0.3); }); A.noise(t, 0.4, 0.22, 'bandpass', 500, 1100); },   // bubbles where the arms will be
    belit: function (t) { A.noise(t, 0.04, 0.5, 'highpass', 2200, 4200); A.noise(t, 0.26, 0.5, 'bandpass', near(1300), 380); A.tone(t, 'triangle', near(360), 84, 0.16, 0.46); A.tone(t, 'sine', 120, 44, 0.22, 0.36); A.tone(t + 0.1, 'triangle', near(520), 880, 0.07, 0.18); },   // a wet arm comes down
    dakwat: function (t) { A.noise(t, 0.42, 0.5, 'bandpass', 1700, 420); A.noise(t, 0.12, 0.3, 'highpass', 2600, 4600); A.tone(t, 'sawtooth', near(210), 70, 0.26, 0.14); A.tone(t, 'triangle', near(640), 150, 0.22, 0.32); for (var i = 0; i < 5; i++) A.noise(t + 0.22 + i * 0.07, 0.03, 0.3, 'bandpass', near(1500 - i * 150), 600); },   // a great squirt, and then the drops
    kapit: function (t) { [0, 0.07].forEach(function (d) { A.noise(t + d, 0.025, 0.56, 'bandpass', near(2300), 1300); A.tone(t + d, 'triangle', near(760), 330, 0.06, 0.44); }); A.tone(t + 0.07, 'triangle', near(260), 90, 0.12, 0.36); },
    // the towers' powers, and Laskar Perkasa's fists
    manjanik: function (t) { A.tone(t, 'sawtooth', near(175), 250, 0.14, 0.1); A.noise(t, 0.12, 0.3, 'bandpass', 900, 420); A.tone(t + 0.12, 'triangle', near(420), 130, 0.11, 0.42); A.noise(t + 0.12, 0.04, 0.4, 'bandpass', 1500, 800); A.noise(t + 0.15, 0.42, 0.34, 'bandpass', 500, 1700); },
    boulder: function (t) { A.tone(t, 'sine', 110, 36, 0.36, 0.38); A.tone(t, 'triangle', 340, 70, 0.22, 0.44); A.noise(t, 0.03, 0.4, 'highpass', 2000, 3000); A.noise(t, 0.2, 0.6, 'bandpass', 1400, 320); [0.07, 0.13, 0.2, 0.29].forEach(function (d) { A.noise(t + d, 0.05, 0.28, 'bandpass', near(1400), 600); }); },
    sinar: function (t) { A.tone(t, 'triangle', 320, 1250, 0.85, 0.12); A.tone(t + 0.1, 'sine', 640, 1900, 0.75, 0.06); A.noise(t + 0.3, 0.55, 0.1, 'highpass', 2600, 5200); for (var i = 0; i < 6; i++) A.bell(900 + i * 170, t + 0.1 + i * 0.12, 0.12, 0.05); },
    beam: function (t) { A.tone(t, 'sawtooth', 1500, 190, 0.3, 0.1); A.tone(t, 'triangle', 760, 110, 0.34, 0.28); A.noise(t, 0.32, 0.16, 'highpass', 3400, 1200); A.noise(t, 0.2, 0.3, 'bandpass', 1500, 500); },
    thump: function (t) { A.tone(t, 'sine', near(120), 52, 0.14, 0.2); A.tone(t, 'triangle', near(290), 110, 0.08, 0.22); A.noise(t, 0.08, 0.3, 'bandpass', near(1000), 420); },
    stun: function (t) { A.bell(880, t, 0.3, 0.07); A.bell(988, t + 0.09, 0.3, 0.06); A.bell(880, t + 0.18, 0.3, 0.05); },
    tower: function (t) { A.tone(t, 'triangle', near(900), 260, 0.17, 0.34); A.noise(t, 0.1, 0.34, 'bandpass', 1900, 600); A.bell(1320, t, 0.16, 0.08); A.tone(t, 'sine', 210, 85, 0.13, 0.3); },
    warn: function (t) { [0, 0.13].forEach(function (d) { A.tone(t + d, 'square', 660, 650, 0.09, 0.09); A.bell(1320, t + d, 0.12, 0.06); }); },
    crack: function (t) { [0, 0.05, 0.12].forEach(function (d, i) { A.noise(t + d, 0.06, 0.62 - i * 0.12, 'bandpass', near(2300 - i * 420), 800); }); A.tone(t, 'triangle', near(210), 80, 0.12, 0.3); },
    rumble: function (t) { A.noise(t, 1.5, 0.3, 'lowpass', 150, 520); A.tone(t, 'sine', 46, 74, 1.5, 0.24); for (var i = 0; i < 7; i++) A.noise(t + 0.15 + i * 0.18, 0.06, 0.3 + i * 0.04, 'bandpass', near(1500), 700); },
    shatter: function (t) { A.noise(t, 0.22, 0.3, 'highpass', 2600, 6000); for (var i = 0; i < 6; i++) A.bell(near(2300 - i * 190), t + i * 0.045, 0.34, 0.1); },
    collapse: function (t) { A.noise(t, 1.7, 0.42, 'lowpass', 1500, 70); A.tone(t, 'sine', 92, 28, 1.1, 0.42); [0.22, 0.4, 0.55, 0.8, 1.02].forEach(function (d, i) { A.noise(t + d, 0.09, 0.26 - i * 0.03, 'lowpass', near(1100), 260); A.tone(t + d, 'triangle', near(130), 58, 0.1, 0.2 - i * 0.02); }); A.gong(82, t + 0.1, 2.6, 0.2); },
    fall: function (t) { A.noise(t, 0.9, 0.34, 'lowpass', 900, 90); A.tone(t, 'sine', 80, 32, 0.7, 0.34); A.gong(98, t + 0.15, 1.8, 0.16); },
    ko: function (t) { A.gong(196, t, 0.9, 0.2); A.noise(t, 0.1, 0.24, 'lowpass', 900, 300); },
    // a run of knockouts: as many beats on the drum as heroes who fell, then a gong and bells, more and higher each time
    rebah: function (t, step) {
      var n = Math.max(2, step || 2), i, at = t + n * 0.115;
      for (i = 0; i < n; i++) { A.tone(t + i * 0.115, 'sine', near(150 + i * 14), 62, 0.15, 0.5); A.tone(t + i * 0.115, 'triangle', near(380 + i * 46), 170, 0.08, 0.5); A.noise(t + i * 0.115, 0.035, 0.42, 'bandpass', near(1500 + i * 180), 800); }
      A.gong(A.freq(n - 7), at, 1 + n * 0.22, 0.24); [0, 2, 5, 7, 10].slice(0, n).forEach(function (d, k) { A.bell(A.freq(d + 5), at + k * 0.055, 0.9, 0.15); A.bell(A.freq(d + 10), at + k * 0.055, 0.5, 0.05); });
      if (n > 3) A.noise(at, 0.5, 0.2, 'bandpass', 800, 4800);
    },
    rebahFoe: function (t, step) {   // the other side does it: the same beats, and then it goes down instead of up
      var n = Math.max(2, step || 2), i, at = t + n * 0.115;
      for (i = 0; i < n; i++) { A.tone(t + i * 0.115, 'sine', near(120), 48, 0.17, 0.5); A.tone(t + i * 0.115, 'triangle', near(300), 120, 0.09, 0.46); A.noise(t + i * 0.115, 0.04, 0.34, 'bandpass', near(1000), 500); }
      A.gong(A.freq(-9), at, 1.3, 0.26); [4, 2, 0].forEach(function (d, k) { A.tone(at + k * 0.11, 'triangle', A.freq(d), A.freq(d) * 0.98, 0.2, 0.2); A.bell(A.freq(d), at + k * 0.11, 0.6, 0.08); });
    },
    down: function (t) { [330, 262, 196].forEach(function (f, i) { A.bell(f, t + i * 0.14, 0.6, 0.13); }); },
    // the Commanders
    bina: function (t) { [0, 0.13, 0.26, 0.42].forEach(function (d, i) { A.noise(t + d, 0.04, 0.42, 'bandpass', near(1500), 800); A.tone(t + d, 'triangle', near(i % 2 ? 520 : 430), 240, 0.07, 0.34); }); A.noise(t, 0.5, 0.14, 'lowpass', 900, 300); },   // hammers on wood
    naik: function (t) { [0, 2, 4, 7].forEach(function (d, i) { A.bell(A.freq(d + 7), t + i * 0.07, 0.4, 0.13); }); A.noise(t, 0.05, 0.36, 'bandpass', 1500, 800); A.tone(t, 'triangle', near(480), 260, 0.08, 0.3); },
    tukul: function (t) { [0, 0.16, 0.32].forEach(function (d) { A.noise(t + d, 0.03, 0.4, 'bandpass', near(2300), 1400); A.bell(near(1250), t + d, 0.14, 0.09); A.tone(t + d, 'triangle', near(600), 330, 0.05, 0.26); }); },
    hantar: function (t) { [0, 0.16].forEach(function (d, i) { A.tone(t + d, 'sawtooth', i ? 392 : 294, i ? 398 : 300, i ? 0.34 : 0.13, 0.11); A.tone(t + d, 'triangle', i ? 784 : 588, i ? 790 : 594, i ? 0.32 : 0.12, 0.12); }); A.noise(t + 0.3, 0.3, 0.16, 'bandpass', 700, 1200); },   // a horn, and feet
    rentaka: function (t) { A.noise(t, 0.012, 0.5, 'highpass', 2400, 4200); A.tone(t, 'triangle', near(520), 120, 0.05, 0.46); A.noise(t, 0.06, 0.5, 'bandpass', near(1500), 480); A.tone(t, 'sine', near(170), 70, 0.06, 0.24); },   // the swivel gun: ten of these in a second must not become one roar
    pantul: function (t) { A.noise(t, 0.03, 0.4, 'bandpass', near(1900), 900); A.tone(t, 'triangle', near(420), 190, 0.04, 0.3); },
    segar: function (t) { [0, 2, 4, 7].forEach(function (d, i) { A.bell(A.freq(d + 9), t + 0.05 + i * 0.09, 0.5, 0.07); }); for (var i = 0; i < 6; i++) A.tone(t + i * 0.07, 'sine', near(520 + i * 70), near(900 + i * 90), 0.06, 0.12); A.noise(t, 0.5, 0.12, 'bandpass', 900, 2200); },   // cool water
    damak: function (t) { A.noise(t, 0.07, 0.3, 'bandpass', near(1500), 3200); A.tone(t, 'triangle', near(700), 1100, 0.04, 0.12); },
    lela: function (t) { A.tone(t, 'sine', near(150), 50, 0.2, 0.36); A.tone(t, 'triangle', near(420), 90, 0.12, 0.42); A.noise(t, 0.16, 0.5, 'bandpass', near(1200), 320); A.noise(t, 0.02, 0.3, 'highpass', 2600, 4200); },
    jaring: function (t) { A.noise(t, 0.2, 0.36, 'bandpass', near(700), 2500); A.tone(t, 'triangle', near(300), 520, 0.1, 0.14); },
    gendang: function (t) { A.tone(t, 'triangle', near(330), 240, 0.12, 0.24); A.tone(t, 'sine', 180, 130, 0.14, 0.2); A.noise(t, 0.02, 0.2, 'bandpass', 1300, 800); },
    bedil: function (t) { [0, 0.16, 0.34].forEach(function (d) { A.tone(t + d, 'sine', near(98), 34, 0.36, 0.36); A.tone(t + d, 'triangle', near(320), 60, 0.18, 0.4); A.noise(t + d, 0.3, 0.44, 'bandpass', near(800), 200); }); A.tone(t + 0.8, 'sine', 1500, 620, 0.6, 0.06); },   // the ship's guns, far away, and what comes down
    gugur: function (t) { for (var i = 0; i < 7; i++) A.noise(t + i * 0.06, 0.08, 0.3, 'bandpass', near(1900), 900); A.noise(t, 0.6, 0.26, 'highpass', 2400, 4400); A.tone(t + 0.8, 'sine', 1300, 540, 0.6, 0.06); },   // leaves torn open high up
    letup: function (t) { A.tone(t, 'sine', near(120), 38, 0.3, 0.4); A.tone(t, 'triangle', near(380), 70, 0.18, 0.44); A.noise(t, 0.03, 0.4, 'highpass', 2000, 3400); A.noise(t, 0.26, 0.54, 'bandpass', near(1100), 260); },
    buah: function (t) { A.tone(t, 'triangle', near(360), 90, 0.14, 0.5); A.tone(t, 'sine', near(130), 46, 0.2, 0.36); A.noise(t, 0.05, 0.5, 'bandpass', near(1700), 700); [0.05, 0.1].forEach(function (d) { A.noise(t + d, 0.04, 0.26, 'bandpass', near(2300), 1300); }); },
    // the armour of the Tiang Seri: a blow on it, when it comes down, a plate that hits the ground, the orang kampung who come, their mallets, and when it stands again
    dentang: function (t) { A.bell(near(1420), t, 0.26, 0.2); A.bell(near(2130), t, 0.16, 0.12); A.tone(t, 'triangle', near(520), 300, 0.09, 0.34); A.noise(t, 0.03, 0.4, 'highpass', 2600, 5200); },
    runtuh: function (t) { A.gong(131, t, 1.7, 0.3); A.gong(185, t + 0.02, 1.2, 0.2); A.noise(t, 0.06, 0.8, 'highpass', 1500, 4200); A.noise(t, 0.6, 0.8, 'bandpass', near(1900), 520); A.tone(t, 'sine', 110, 36, 0.5, 0.4); for (var i = 0; i < 9; i++) { A.bell(near(2300 - i * 170), t + 0.1 + i * 0.08, 0.34, 0.16); A.noise(t + 0.1 + i * 0.08, 0.05, 0.4, 'bandpass', near(2500), 1200); } },
    keping: function (t) { A.bell(near(880), t, 0.32, 0.2); A.bell(near(1310), t + 0.015, 0.22, 0.13); A.tone(t, 'triangle', near(300), 130, 0.1, 0.36); A.noise(t, 0.06, 0.4, 'bandpass', near(1500), 700); },
    tumpas: function (t) { A.tone(t, 'sine', near(104), 30, 0.5, 0.5); A.tone(t, 'triangle', near(300), 48, 0.26, 0.5); A.noise(t, 0.04, 0.5, 'highpass', 2300, 3900); A.noise(t + 0.01, 0.34, 0.55, 'bandpass', near(820), 160); [0.1, 0.17, 0.25].forEach(function (d, i) { A.bell(A.freq([7, 12, 16][i]), t + d, 0.4, 0.1); }); },   // a strike that finishes somebody
    gotong: function (t) { [0, 0.13, 0.26, 0.52, 0.65].forEach(function (d, i) { A.tone(t + d, 'triangle', near(i > 2 ? 620 : 500), 400, 0.09, 0.44); A.noise(t + d, 0.02, 0.36, 'bandpass', 1700, 1000); }); [0, 2, 4].forEach(function (d, i) { A.bell(A.freq(d + 7), t + 0.3 + i * 0.09, 0.5, 0.12); }); },
    palu: function (t) { A.noise(t, 0.03, 0.42, 'bandpass', near(1900), 1100); A.tone(t, 'triangle', near(560), 300, 0.07, 0.36); A.bell(near(1900), t, 0.12, 0.08); },
    perisai: function (t) { A.gong(196, t, 1.2, 0.16); [0, 2, 4, 7, 9].forEach(function (d, i) { A.bell(A.freq(d + 6), t + i * 0.06, 0.7, 0.14); }); A.noise(t, 0.3, 0.2, 'bandpass', 900, 4200); A.tone(t, 'triangle', 260, 780, 0.26, 0.16); },
    // Phase 2B
    buy: function (t) { [0, 2, 4].forEach(function (d, i) { A.bell(A.freq(d + 9), t + i * 0.05, 0.3, 0.08); }); A.noise(t, 0.05, 0.08, 'highpass', 3000, 5000); },
    sell: function (t) { A.bell(near(1100), t, 0.2, 0.07); A.bell(780, t + 0.07, 0.2, 0.06); },
    ping: function (t) { A.bell(988, t, 0.35, 0.12); A.bell(1319, t + 0.1, 0.4, 0.11); },
    sp_langkah: function (t) { A.noise(t, 0.16, 0.2, 'bandpass', 700, 3400); },
    sp_penawar: function (t) { [0, 2, 4, 7].forEach(function (d, i) { A.bell(A.freq(d + 6), t + i * 0.05, 0.5, 0.07); }); },
    sp_lari: function (t) { A.noise(t, 0.3, 0.16, 'bandpass', 600, 2600); A.tone(t, 'sine', 260, 620, 0.24, 0.08); },
    ready: function (t) { A.bell(1175, t, 0.3, 0.05); },
    no: function (t) { A.tone(t, 'triangle', 180, 150, 0.06, 0.12); },
    // tapping: your finger, the hits that climb up the scale, the breath before the finishing blow, and the blow
    ketuk: function (t, step) { var f = 640 * Math.pow(2, (step || 0) / 5); A.noise(t, 0.014, 0.3, 'bandpass', 2600, 1700); A.tone(t, 'triangle', f, f * 0.72, 0.035, 0.3); },
    rentak: function (t, step) { var f = A.freq(5 + (step || 0)); A.tone(t, 'triangle', f, f * 0.985, 0.1, 0.3); A.bell(f * 2, t, 0.16, 0.1); },
    himpun: function (t) { A.noise(t, 0.24, 0.4, 'bandpass', 500, 3400); A.tone(t, 'triangle', 240, 900, 0.22, 0.24); A.bell(A.freq(14), t + 0.1, 0.24, 0.07); },
    pemutus: function (t) { A.tone(t, 'sine', 128, 32, 0.5, 0.27); A.tone(t, 'triangle', near(440), 62, 0.24, 0.52); A.noise(t, 0.03, 0.5, 'highpass', 2400, 4400); A.noise(t, 0.3, 0.55, 'bandpass', near(1200), 240); A.gong(110, t, 0.9, 0.09); A.bell(near(1320), t, 0.36, 0.1); },
    // going home: broken off, and there
    putus: function (t) { [7, 4, 1].forEach(function (d, i) { A.bell(A.freq(d), t + i * 0.055, 0.24, 0.1); }); A.noise(t, 0.16, 0.2, 'bandpass', 1500, 500); },
    // Bangkit: the small game. bersedia: it opens. denyut: a heart. tepat, silap: right and wrong. gemilang, belum: won, and not this time. semangat: the fighting bar is full. bangkitlah: somebody rises
    bersedia: function (t) { A.tone(t, 'triangle', A.freq(0), A.freq(0), 0.12, 0.2); A.bell(A.freq(7), t + 0.1, 0.5, 0.13); A.bell(A.freq(12), t + 0.22, 0.6, 0.12); A.noise(t, 0.25, 0.16, 'bandpass', 600, 2600); },
    denyut: function (t) { A.tone(t, 'sine', 120, 62, 0.13, 0.55); A.tone(t, 'triangle', 760, 430, 0.07, 0.42); A.noise(t, 0.03, 0.2, 'bandpass', 1500, 700); A.tone(t + 0.15, 'sine', 96, 54, 0.12, 0.35); A.tone(t + 0.15, 'triangle', 620, 360, 0.06, 0.26); },   // the higher part is for the small speaker of a phone
    tepat: function (t, step) { var f = A.freq(5 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][Math.min(9, step || 0)]); A.bell(f, t, 0.4, 0.2); A.tone(t, 'triangle', f / 2, f / 2, 0.06, 0.18); },
    silap: function (t) { A.tone(t, 'triangle', 420, 250, 0.16, 0.24); A.tone(t + 0.02, 'triangle', 446, 236, 0.15, 0.16); A.noise(t, 0.05, 0.18, 'bandpass', 900, 400); },
    gemilang: function (t) { A.gong(A.freq(0), t, 1.4, 0.2); [0, 4, 7, 12, 16, 19, 24].forEach(function (d, i) { A.bell(A.freq(d), t + i * 0.07, 1.2, 0.15); }); A.noise(t, 0.5, 0.2, 'bandpass', 700, 4600); },
    belum: function (t) { [7, 4, 0].forEach(function (d, i) { A.tone(t + i * 0.13, 'triangle', A.freq(d), A.freq(d) * 0.99, 0.16, 0.2); }); },
    semangat: function (t) { A.noise(t, 0.22, 0.24, 'bandpass', 500, 3000); [0, 7, 12].forEach(function (d, i) { A.bell(A.freq(d + 5), t + i * 0.08, 0.6, 0.16); }); },
    bangkitlah: function (t) { A.noise(t, 0.4, 0.34, 'bandpass', 400, 4200); A.tone(t, 'triangle', 220, 880, 0.34, 0.2); [12, 16, 19, 24].forEach(function (d, i) { A.bell(A.freq(d), t + 0.16 + i * 0.05, 0.9, 0.12); }); },
    tiba: function (t) { A.noise(t, 0.3, 0.3, 'bandpass', 900, 3800); A.gong(A.freq(-5), t, 1.5, 0.2); [5, 7, 9, 10, 12, 15].forEach(function (d, i) { A.bell(A.freq(d), t + i * 0.05, 1.1, 0.12); }); },
    // Titian Pelangi: the Commander's call, the light that strikes and carries you up, and the landing at home
    panggil: function (t) { A.gong(A.freq(-5), t, 1.4, 0.2); [0, 0.2, 0.4].forEach(function (d, i) { A.tone(t + d, 'triangle', A.freq(5 + i * 2), A.freq(5 + i * 2), 0.24, 0.2); A.tone(t + d, 'sawtooth', A.freq(i * 2), A.freq(i * 2), 0.22, 0.05); }); for (var i = 0; i < 7; i++) A.bell(A.freq(9 + i), t + 0.6 + i * 0.05, 0.8, 0.1); },
    panggilFoe: function (t) { A.gong(98, t, 1.4, 0.24); [4, 2, 0].forEach(function (d, i) { A.tone(t + i * 0.18, 'triangle', A.freq(d), A.freq(d), 0.22, 0.18); A.bell(A.freq(d + 5), t + i * 0.18, 0.7, 0.08); }); },
    titian: function (t) {
      A.noise(t, 0.05, 0.6, 'highpass', 2600, 6000); A.tone(t, 'triangle', 460, 90, 0.26, 0.4); A.tone(t, 'sine', 150, 44, 0.4, 0.34); A.noise(t + 0.02, 0.24, 0.5, 'bandpass', 1500, 400);
      A.noise(t + 0.08, 0.95, 0.34, 'bandpass', 500, 5200); A.tone(t + 0.1, 'triangle', 220, 880, 0.88, 0.13); A.tone(t + 0.1, 'sine', 331, 1324, 0.88, 0.09);
      for (var i = 0; i < 12; i++) A.bell(A.freq(3 + i), t + 0.16 + i * 0.068, 0.6, 0.06 + i * 0.006);
    },
    turun: function (t) {
      A.tone(t, 'sine', 140, 40, 0.4, 0.42); A.tone(t, 'triangle', 420, 76, 0.24, 0.46); A.noise(t, 0.03, 0.5, 'highpass', 2600, 4600); A.noise(t, 0.3, 0.5, 'bandpass', 1500, 320);
      A.gong(A.freq(0), t + 0.02, 1.4, 0.16); [14, 12, 10, 9, 7, 5].forEach(function (d, i) { A.bell(A.freq(d), t + 0.03 + i * 0.045, 0.8, 0.1); });
    },
    // Ketupat: the crowd throws it, somebody eats it, a thief eats it. Serbu: the sea spirits, and the dead of the forest, rush
    lontar: function (t) { [0, 0.09, 0.2].forEach(function (d, i) { A.noise(t + d, 0.2, 0.34, 'bandpass', near(700 + i * 120), 2600); A.tone(t + d, 'triangle', near(300 + i * 50), near(760), 0.16, 0.16); }); [0, 4, 7].forEach(function (d, i) { A.tone(t + i * 0.03, 'triangle', A.freq(d), A.freq(d) * 1.12, 0.2, 0.14); }); },
    kunyah: function (t) { [0, 0.11, 0.21].forEach(function (d, i) { A.noise(t + d, 0.05, 0.5, 'bandpass', near(1500 - i * 200), 620); A.tone(t + d, 'triangle', near(300), 170, 0.05, 0.26); }); [4, 7, 12].forEach(function (d, i) { A.bell(A.freq(d + 5), t + 0.16 + i * 0.07, 0.5, 0.12); }); },
    curi: function (t) { [0, 0.1].forEach(function (d) { A.noise(t + d, 0.05, 0.5, 'bandpass', near(1400), 560); A.tone(t + d, 'triangle', near(290), 160, 0.05, 0.26); }); A.tone(t + 0.18, 'triangle', 620, 400, 0.11, 0.24); A.tone(t + 0.31, 'triangle', 500, 270, 0.17, 0.24); },
    serbu0: function (t) { A.noise(t, 0.7, 0.34, 'bandpass', 420, 3000); [0, 0.13, 0.26].forEach(function (d, i) { var f = near(520 + i * 130); A.tone(t + d, 'sine', f, f * 1.7, 0.42, 0.2); A.tone(t + d, 'triangle', f * 1.5, f * 2.3, 0.36, 0.09); }); [0, 0.16, 0.32, 0.44, 0.54].forEach(function (d) { A.tone(t + d, 'triangle', 330, 120, 0.09, 0.34); }); },
    serbu1: function (t) { [0, 0.12, 0.26].forEach(function (d, i) { A.tone(t + d, 'sawtooth', near(130 + i * 26), 74, 0.42, 0.12); A.tone(t + d, 'triangle', near(390 + i * 40), 210, 0.34, 0.2); A.noise(t + d, 0.26, 0.4, 'bandpass', near(800), 320); }); [0, 0.16, 0.32, 0.44, 0.54].forEach(function (d) { A.tone(t + d, 'triangle', 300, 100, 0.1, 0.4); A.noise(t + d, 0.04, 0.3, 'bandpass', 900, 400); }); },
    terima: function (t) { [5, 7, 10].forEach(function (d, i) { A.bell(A.freq(d), t + i * 0.06, 0.6, 0.18); }); A.tone(t, 'triangle', 440, 880, 0.14, 0.16); },
    tolak: function (t) { A.tone(t, 'triangle', 392, 330, 0.1, 0.3); A.tone(t + 0.12, 'triangle', 330, 247, 0.16, 0.3); },
    begin: function (t) { A.gong(116, t, 1.6, 0.2); [0, 2, 4].forEach(function (d, i) { A.bell(A.freq(d + 5), t + 0.2 + i * 0.1, 0.8, 0.09); }); },
    win: function (t) { [0, 2, 4, 5, 7].forEach(function (d, i) { A.bell(A.freq(d + 3), t + i * 0.13, 1.2, 0.13); }); A.gong(147, t + 0.6, 2.4, 0.2); },
    lose: function (t) { [4, 2, 1, -1].forEach(function (d, i) { A.bell(A.freq(d), t + i * 0.22, 1.2, 0.12); }); A.gong(87, t + 0.8, 2.2, 0.16); }
  };
  // the ones that go on for a while, see hold(). from: how much of it has already gone by
  var LONG = {
    pulang: function (t, from) {   // a hum that rises with you, wind that gathers, and bells that come faster and higher
      var c = A.ctx, left = LC.MobaData.times.recall - from, i, d;
      if (left < 0.1) return;
      function part(q) { return Math.max(0, Math.min(1, q / LC.MobaData.times.recall)); }
      [[0, 1, 0.1], [3, 1.004, 0.06], [5, 1, 0.045]].forEach(function (q) {
        var o = c.createOscillator(), g = c.createGain(), f = A.freq(q[0]) * q[1];
        o.type = 'triangle'; o.frequency.setValueAtTime(f * (1 + part(from)), t); o.frequency.linearRampToValueAtTime(f * 2, t + left);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(q[2] * (0.5 + part(from)), t + 0.12); g.gain.linearRampToValueAtTime(q[2] * 1.9, t + left); g.gain.linearRampToValueAtTime(0.0001, t + left + 0.12);
        o.connect(g); g.connect(A.sfxBus); o.start(t); o.stop(t + left + 0.2);
      });
      for (i = Math.ceil(from / 0.5); i < 8; i++) A.noise(t + i * 0.5 - from, 0.6, 0.05 + i * 0.022, 'bandpass', 420 + i * 170, 900 + i * 330);
      for (i = 0, d = 0; d < LC.MobaData.times.recall - 0.05; i++) { if (d >= from) A.bell(A.freq(3 + i * 0.75 | 0), t + d - from, 0.5, 0.07 + 0.012 * i); d += 0.5 * Math.pow(0.91, i); if (i > 24) break; }
    }
  };
  // How much each one is turned up, so that all of them sit above the music and none hurts (measured, see docs/gelanggang-moba-progress.md)
  var TRIM = {
    punch: 4.57, dart: 5.5, spell: 2.37, hit: 8.81, ouch: 6.99, last: 2.09, batu: 8.04, crash: 7.66, besi: 1.2, 
    bumi: 3.13, terbang: 3.2, daun: 4.2, sumpit: 5.56, undur: 3.09, hujan: 6.92, lada: 2.6, bulatan: 5.56, kawah: 6.03, slash: 3.63, 
    langkah: 4.12, libas: 1.8, janji: 2.29, percik: 5.62, suluh: 2.51, cahaya: 2, sergap: 6.2, padam: 2.3, lompat: 6.92, bayang: 8.9, 
    buaya: 7.41, tumbuk: 5.44, sapu: 7.95, kunci: 2.63, tiupan: 2.51, pusaran: 3.5, angkat: 2.9, jatuh: 2.5, ribut: 3.2, kick: 7.16, 
    stab: 6.38, zap: 3.79, puff: 9, bite: 5.89, sizzle: 3.3, kena: 5.31, tebuk: 6.38, ayun: 5.56, clash: 2.66, 
    tangkis: 2.14, pecah: 1.84, pulih: 1.14, degup: 4.57, kentung: 3.43, agung: 1.17, agungFoe: 1.05, pijar: 3.35, 
    stamp: 6.38, poof: 9, splash: 2.23, wailing: 3.8, roar: 4.43, gempa: 2.33, kecipak: 5.01, tread: 2.4, belantan: 5, hentam: 2.8, 
    manjanik: 1.97, boulder: 4.94, sinar: 1.82, beam: 3.71, thump: 4.17, stun: 3.35, tower: 2.69, warn: 3.02, 
    crack: 6.77, rumble: 2.29, shatter: 2.02, collapse: 1.41, fall: 2.04, ko: 1.99, rebah: 1.5, rebahFoe: 1.5, down: 5.25, buy: 1.24, 
    sell: 2.51, ping: 1.28, sp_langkah: 9, sp_penawar: 1.95, sp_lari: 9, ready: 3.85, no: 9, 
    begin: 1.6, win: 1.36, lose: 1.52, cheer: 4.56, levelup: 6.44, arenaGong: 1.61,
    langkah2: 2.72, langkah3: 3, hempas: 3.63, tumbuk2: 3.77, tumbuk3: 8.19, tendang: 4.92, auman: 2.11, bongkar: 3.18, deru: 1.16, geram: 3.71, desis: 1.1, ketik: 1.82,
    cakar: 1.3, terkam: 3.72, sepit: 3.63, pusing: 4.09, semburan: 2.26, libasan: 1.6, sengat: 1.86, kapit: 3.47, bangkit: 1.2, gelegak: 1.35, belit: 4.2, dakwat: 2.6,
    senja: 3, malam: 1.7, jengkerik: 3.6, fajar: 1.45, puteri: 1.6, mayat: 2.5, dingin: 3.4,
    bina: 2.6, naik: 1.3, tukul: 1.97, hantar: 2.54, damak: 7.5, lela: 3.5, jaring: 6.46, gendang: 1.93, bedil: 2.49, gugur: 2.04, letup: 3.47, buah: 3.63, rentaka: 3.85, pantul: 5.3, segar: 1.88,
    ketuk: 2.4, rentak: 2, himpun: 2.4, pemutus: 2.6, putus: 2, tiba: 0.8, pulang: 0.5,
    bersedia: 1.2, denyut: 1.3, tepat: 1.7, silap: 2, gemilang: 1, belum: 2, semangat: 1.1, bangkitlah: 1.1,
    panggil: 1.5, panggilFoe: 1.2, titian: 2.6, turun: 1.9, terima: 1.9, tolak: 2.3, lontar: 2.4, kunyah: 2.2, curi: 2.4, serbu0: 1.9, serbu1: 1.9,
    tumpas: 2.2, dentang: 1.45, runtuh: 1.2, keping: 1.4, gotong: 1.05, palu: 2.7, perisai: 1,
    kolam: 2.4, mayangjatuh: 2.1, lagu: 2.1, terpikat: 1.7, beradik: 1.6, hilai: 2.1, takut: 2.3, hilang: 2.4, muncul: 2.3, jerit: 1.8, asap: 2.4, durian2: 2.6, sorak3: 2.1, rempuh: 2, empat: 1.8, durian: 2.6, sorak: 2.1, tukar: 2.2, nada: 2.1, luruh: 2.2, luruhjatuh: 2, tigasama: 1.7, telan: 2.2, gigit: 2.4, larut: 2.4, gelap: 1.8, kawan: 1.8,
    antan: 2.2, belah: 2.6, retak: 1.8, tampi: 2.6, lesung: 1.9, jambatan: 1.8, emas: 1.6, embun: 1.9, kabus: 1.9, pancut: 2.5, selam: 2.4, percikair: 2.2, ombak: 1.9, karang: 2.6, batukarang: 2, jadibatu: 2, retakbatu: 2, pecahbatu: 1.8, sumpah: 1.8, sihir: 1.7, bunga: 1.8,
    tikam: 2.8, patah: 2, balas: 1.8, setia: 1.4, sauh: 2.7, tarik: 2, layar: 2.2, jong: 2, gelora: 1.7, das: 3, berantai: 2.5, tong: 2.3, ledak: 1.8, cebis: 2.8, dentum: 1.7, benang: 1.6, jerat: 1.7, kain: 2, tenun: 1.6
  };
  S.durian = S.durian2; S.sorak = S.sorak3;   // Leman and Sani do these by themselves, too
  // the music makes room for these. [how much of it stays, for how long]
  var ROOM = { lagu: [0.55, 0.6], beradik: [0.55, 0.6], hilai: [0.6, 0.7], jerit: [0.5, 0.9], empat: [0.6, 0.5], tigasama: [0.6, 0.4], gelap: [0.5, 0.8], larut: [0.6, 0.4], lesung: [0.6, 0.4], kabus: [0.5, 0.6], ombak: [0.6, 0.4], sumpah: [0.5, 0.7], sihir: [0.6, 0.5], retak: [0.6, 0.3], pecahbatu: [0.65, 0.3], embun: [0.7, 0.4], dentum: [0.5, 0.6], ledak: [0.6, 0.35], jong: [0.6, 0.5], gelora: [0.6, 0.4], balas: [0.7, 0.25], setia: [0.6, 0.6], pusaran: [0.7, 0.5], panggil: [0.5, 1], panggilFoe: [0.6, 0.6], titian: [0.4, 1], turun: [0.5, 0.6], rebah: [0.4, 1.1], rebahFoe: [0.45, 1], runtuh: [0.45, 0.8], gotong: [0.7, 0.4], perisai: [0.6, 0.5], pemutus: [0.6, 0.3], tiba: [0.6, 0.8], bedil: [0.6, 0.6], gugur: [0.6, 0.6], letup: [0.7, 0.3], tumpas: [0.45, 0.6], buah: [0.7, 0.3], ouch: [0.75, 0.1], tower: [0.8, 0.12], pijar: [0.7, 0.14], manjanik: [0.75, 0.3], boulder: [0.5, 0.35], sinar: [0.7, 0.8], beam: [0.5, 0.4], tangkis: [0.75, 0.14], pecah: [0.6, 0.3], kentung: [0.45, 0.7],
    agung: [0.4, 0.7], agungFoe: [0.4, 0.7], roar: [0.4, 0.8], auman: [0.45, 0.7], bongkar: [0.5, 0.7], deru: [0.45, 0.9], bangkit: [0.45, 1], belit: [0.75, 0.25], terkam: [0.7, 0.3], sepit: [0.7, 0.3], hempas: [0.75, 0.25], gempa: [0.35, 1.4], hentam: [0.6, 0.35], ko: [0.5, 0.5], down: [0.35, 0.9], fall: [0.4, 0.9], crack: [0.6, 0.3], rumble: [0.3, 1.4], collapse: [0.25, 1.6], begin: [0.5, 1], arenaGong: [0.5, 0.9], malam: [0.5, 1], fajar: [0.6, 0.8], levelup: [0.7, 0.4], gemilang: [0.5, 0.9], semangat: [0.7, 0.4], bangkitlah: [0.7, 0.4] };
  var desk = null;
  function out() {   // everything meets here: a soft limit keeps a team fight from becoming one loud crash
    if (desk && desk.context === A.ctx) return desk;
    desk = A.ctx.createDynamicsCompressor();
    desk.threshold.value = -10; desk.knee.value = 8; desk.ratio.value = 6; desk.attack.value = 0.002; desk.release.value = 0.14;
    desk.connect(A.sfxBus);
    return desk;
  }
  var HAIL = 0.9;   // how loud the people in the stands are
  // ------------------------------------------------------------------ Sang Murai: one chirp for each syllable of what he says
  var VOWEL = { a: 2250, e: 2020, i: 2850, o: 1780, u: 1600 }, MOOD = { shout: [1.1, 0.92, 1], glad: [1, 1, 0.8], low: [0.84, 1.1, 0.8], soft: [0.9, 1.16, 0.6] };   // pitch, pace, loudness
  function chirp(t, f0, f1, dur, v) { A.tone(t, 'sine', f0, f1, dur, v); A.tone(t, 'triangle', f0 * 2, f1 * 2, dur * 0.7, v * 0.16); }
  function chatter(text, mood, first) {   // [[when, from, to, how long, how loud], ...] and the whole length
    var q = MOOD[mood] || MOOD.glad, out = [], t = 0, words = text.toLowerCase().split(/\s+/), step = 0.082 * q[1];
    if (first) { out.push([0, 1900 * q[0], 3100 * q[0], 0.09, 0.8], [0.1, 2900 * q[0], 2300 * q[0], 0.07, 0.7]); t = 0.21; }   // a whistle: listen!
    words.forEach(function (w, i) {
      var list = w.match(/ai|au|[aeiou]/g) || [], end = /[!?.…]$/.test(w) ? w.slice(-1) : '';
      list.forEach(function (v, k) {
        var f = VOWEL[v.charAt(0)] * q[0] * near(1) * (1.05 - 0.1 * i / words.length), last = end && k === list.length - 1;
        if (!last) out.push([t, f * 0.86, f * 1.1, 0.062, k ? 0.75 : 1]);
        else if (end === '!') { [1, 1.24, 1.06].forEach(function (u, n) { out.push([t + n * 0.055, f * u * 0.94, f * u * 1.12, 0.06, 1]); }); t += 0.12; }
        else if (end === '?') { out.push([t, f * 0.9, f * 1.5, 0.17, 0.95]); t += 0.1; }
        else { out.push([t, f * 1.05, f * 0.7, 0.18, 0.8]); t += 0.1; }
        t += step;
      });
      t += /,$/.test(w) ? 0.1 : 0.028;
    });
    return { notes: out, last: t, loud: q[2] };
  }
  // vol: 0 to 1, pan: -1 (left) to 1 (right), mine: it is about you, so the music steps back a little. step: for those that climb
  LC.MobaSound = { names: Object.keys(S), trim: TRIM, play: function (name, vol, pan, mine, step) {
    if (!A || !A.ctx || A.ctx.state !== 'running' || !A.vol.sfx) return false;
    var c = A.ctx, bus = A.sfxBus, g = c.createGain(), room = ROOM[name];
    g.gain.value = (TRIM[name] || 1) * (vol === undefined ? 1 : vol);
    if (pan && c.createStereoPanner) { var p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); p.connect(out()); } else g.connect(out());
    A.sfxBus = g;   // the helpers of audio.js send what they make here
    try { if (S[name]) S[name](c.currentTime + 0.01, step); else A.sfx(name); } finally { A.sfxBus = bus; }
    if (LC.MobaMusic) { if (room) LC.MobaMusic.duck(room[0], room[1]); else if (mine) LC.MobaMusic.duck(0.8, 0.09); }
    return true;
  },
  // one that goes on until it ends or is stopped. null when there is no sound just now
  hold: function (name, vol, from) {
    if (!A || !A.ctx || A.ctx.state !== 'running' || !A.vol.sfx) return null;
    var c = A.ctx, bus = A.sfxBus, g = c.createGain();
    g.gain.value = (TRIM[name] || 1) * (vol === undefined ? 1 : vol); g.connect(out()); A.sfxBus = g;
    try { LONG[name](c.currentTime + 0.01, from || 0); } finally { A.sfxBus = bus; }
    return { stop: function () { g.gain.setTargetAtTime(0, c.currentTime, 0.04); setTimeout(function () { g.disconnect(); }, 400); } };
  },
  // somebody in the stands calls out: the same syllables, in the voice of a person. pitch: whose
  hail: function (text, pitch, vol, pan) {
    var q = chatter(text, 'glad'), c, g, bus, end;
    if (!A || !A.ctx || A.ctx.state !== 'running' || !A.vol.sfx) return false;
    c = A.ctx; g = c.createGain(); g.gain.value = HAIL * vol; end = out();
    if (pan && c.createStereoPanner) { var p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(end); } else g.connect(end);
    bus = A.sfxBus; A.sfxBus = g;
    try { q.notes.forEach(function (n) { var t = c.currentTime + 0.02 + n[0] * 1.3, a = n[1] * 0.12 * pitch, b = n[2] * 0.12 * pitch, d = n[3] * 1.5 + 0.02; A.tone(t, 'triangle', a, b, d, n[4] * 0.5); A.tone(t, 'sine', a * 3, b * 3, d * 0.8, n[4] * 0.2); A.tone(t, 'sine', a * 5.2, b * 5, d * 0.5, n[4] * 0.07); }); } finally { A.sfxBus = bus; }
    return true;
  },
  // says it in bird. Returns how many seconds that takes, also when there is no sound
  talk: function (text, mood, first) {
    var q = chatter(text, mood, first), c, g, bus;
    if (!A || !A.ctx || A.ctx.state !== 'running' || !A.vol.sfx) return q.last;
    c = A.ctx; g = c.createGain(); g.gain.value = 0.42 * q.loud; g.connect(out()); bus = A.sfxBus; A.sfxBus = g;
    try { q.notes.forEach(function (n) { chirp(c.currentTime + 0.02 + n[0], n[1], n[2], n[3], n[4]); }); } finally { A.sfxBus = bus; }
    if (LC.MobaMusic) LC.MobaMusic.duck(0.6, q.last);
    return q.last;
  } };
})(window.LC);
