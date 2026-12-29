/* Lima Pendekar: the pictures of the two villagers who run to a hurt tower and mend it (v3.88). Pak Mat with a towel round
 * his neck and a mallet on his shoulder, Jah with a ponytail and a box of tools. They really run: six frames with knees,
 * elbows and both feet off the ground. Added to the atlas in moba-art.js; who runs where is in scenes/MobaTukang.js. */
window.LC = window.LC || {};
(function (LC) {
  'use strict';
  var T = LC.MobaArt.tools, W = 54, H = 48, G = 43, CX = 23, RUN = 6;
  var WHO = {
    mat: { skin: '#a2683f', dark: '#77472b', top: '#e3a544', low: '#b27529', legs: '#4b5c7c', legs2: '#35435d', hair: '#2a2026' },
    jah: { skin: '#d29c6e', dark: '#a8744a', top: '#8e60b6', low: '#69438c', legs: '#d98d4c', legs2: '#a8642f', hair: '#2c1d28' }
  };
  function swing(at, angle, len) { return [at[0] + Math.sin(angle) * len, at[1] + Math.cos(angle) * len]; }   // 0 hangs down, more goes forward

  // pose: run (6), work (2: the mallet up, and down), glad (2), hide (1)
  function tukang(team, kind, pose, f) {
    var s = T.sheet(W, H), L = WHO[kind], mat = kind === 'mat', band = team ? '#ff9276' : '#79e6da', bandLow = team ? '#b8503e' : '#2f8f8a', E = '#2a1a22';
    var run = pose === 'run', work = pose === 'work', down = work && f === 1, glad = pose === 'glad', hide = pose === 'hide', turn = run ? f / RUN * Math.PI * 2 : 0, wave = Math.sin(turn);
    var hip, feet, knees, lean = run ? 5 : down ? 4 : hide ? 3 : work ? -1 : 0;
    if (run) {   // each leg: thigh and shin. The knee bends while the leg comes forward, and is nearly straight on the ground
      var legs = [0, Math.PI].map(function (o) { var a = turn + o, thigh = 0.18 + 0.95 * Math.sin(a), bend = 0.25 + 1.35 * Math.max(0, Math.cos(a)); return { k: swing([0, 0], thigh, 6), f: swing(swing([0, 0], thigh, 6), thigh - bend, 6) }; });
      var air = Math.max(0, Math.abs(wave) - 0.55) * 5; hip = [CX - 1, G - 2 - Math.max(legs[0].f[1], legs[1].f[1]) - air];
      feet = legs.map(function (q) { return [hip[0] + q.f[0], hip[1] + q.f[1]]; }); knees = legs.map(function (q) { return [hip[0] + q.k[0], hip[1] + q.k[1]]; });
    } else {
      var hop = glad && f ? 4 : 0, y = G - 2 - hop; hip = [CX, y - (hide ? 5 : down ? 8 : 10)];
      feet = [[CX - 4, y], [CX + 4, y]]; knees = [[CX - 4, (y + hip[1]) / 2], [CX + 5 + (hide || down ? 2 : 0), (y + hip[1]) / 2]];
    }
    var top = hip[1] - (hide ? 8 : 11), x = hip[0] + lean, sh = [x, top + 3], hx = x + 1 + (run || down ? 1 : 0), hy = top - 5 + (hide ? 2 : down ? 1 : 0), far, near, elbow;
    function limb(p, a, b, c, w) { p.line(a[0], a[1], b[0], b[1], c, w); }
    function hand(p, at) { p.rect(at[0] - 1, at[1] - 1, 3, 3, L.skin); }
    function mallet(p, at, dx, dy, long) {
      var ex = at[0] + dx * (long || 10), ey = at[1] + dy * (long || 10); p.line(at[0] - dx * 2, at[1] - dy * 2, ex, ey, '#c08a55', 2);
      p.line(ex - dy * 4, ey + dx * 4, ex + dy * 4, ey - dx * 4, '#7a4a30', 6); p.line(ex - dy * 3 - dx, ey + dx * 3 - dy, ex + dy * 3 - dx, ey - dx * 3 - dy, '#b3764c', 2);
    }
    function leg(p, k) {
      var near0 = k === 1, c = near0 ? L.legs : L.legs2, at = [hip[0] + (run ? 0 : near0 ? 2 : -2), hip[1]];
      limb(p, at, knees[k], c, 4); limb(p, knees[k], feet[k], c, 3); p.rect(feet[k][0] - 2, feet[k][1] - 1, 3, 2, near0 ? L.skin : L.dark); p.rect(feet[k][0] - 1, feet[k][1], 5, 2, near0 ? L.skin : L.dark);   // trousers to the shin, bare feet
    }
    if (hide) { far = [hx - 4, hy - 6]; near = [hx + 5, hy - 5]; }
    else if (work) { near = down ? [x + 10, top + 7] : [x - 3, top - 7]; far = down ? [x + 8, top + 9] : [x + 7, top + 3]; }
    else if (glad) { near = [x + 11, top - 6]; far = [x - 10, top - 7]; }
    s.layer(function (p) {   // what is behind: the far leg, the far arm, Jah's hair
      leg(p, 0);
      if (run && mat) mallet(p, [x + 5, top + 4], -0.8, -0.6, 19);   // over his shoulder
      if (run && !mat) { far = [x + 9, top + 6 + wave * 0.6]; limb(p, [sh[0] - 1, sh[1]], far, L.low, 3); }
      else if (run) { elbow = swing(sh, 0.05 - wave * 0.95, 5); far = swing(elbow, 1.45 - wave * 0.5, 5); limb(p, [sh[0] - 1, sh[1]], elbow, L.low, 3); limb(p, elbow, far, L.dark, 3); } else limb(p, [sh[0] - 3, sh[1]], far, L.low, 3);
      hand(p, far);
      if (!mat) { var lift = run ? 2 + wave * 1.5 : glad && f ? 3 : 0; p.poly([[hx - 5, hy - 4], [hx - 9, hy - 5 - lift], [hx - 13, hy - 1 - lift], [hx - 12, hy + 4 - lift * 0.6], [hx - 9, hy + 1 - lift * 0.4], [hx - 5, hy]], L.hair); p.rect(hx - 8, hy - 5 - lift * 0.5, 2, 5, band); }
    });
    s.layer(function (p) { leg(p, 1); });
    s.layer(function (p) {   // the shirt, a sash in their side's colour, and Pak Mat's towel
      p.poly([[x - 6, top], [x + 6, top], [hip[0] + 5, hip[1] + 1], [hip[0] - 5, hip[1] + 1]], L.top); p.poly([[x - 6, top], [x - 3, top], [hip[0] - 2, hip[1] + 1], [hip[0] - 5, hip[1] + 1]], L.low);
      p.rect(hip[0] - 5, hip[1] - 2, 11, 3, band); p.rect(hip[0] - 5, hip[1], 11, 1, bandLow);
      if (mat) { p.poly([[x - 6, top - 1], [x + 6, top - 1], [x + 5, top + 2], [x - 5, top + 2]], '#f5f0e4'); p.rect(x + 2, top + 1, 4, 6, '#f5f0e4'); p.rect(x + 2, top + 5, 4, 1, '#d9534a'); p.rect(x - 5, top + 1, 10, 1, '#d8cfbd'); }
      else { p.rect(x + 1, top, 2, 7, '#c9a5e6'); [2, 5].forEach(function (q) { p.px(x - 2, top + q, '#ffd98a'); p.px(x + 4, top + q + 1, '#ffd98a'); }); }
    });
    s.layer(function (p) {   // the head
      p.rect(hx - 2, hy + 4, 5, 3, L.dark); p.ell(hx, hy, 6, 5.6, L.skin); p.ell(hx - 3, hy + 1, 2.4, 3.6, L.dark); p.rect(hx - 3, hy, 2, 2, L.skin);
      [hx + 1, hx + 4].forEach(function (ex) { if (glad || hide) p.rect(ex - 1, hy + 1, 3, 1, E); else { p.rect(ex, hy - 1, 2, 3, E); p.px(ex, hy - 1, '#fff6e0'); } });
      if (glad) p.rect(hx + 1, hy + 3, 4, 2, '#7a3038'); else if (run || hide) p.ell(hx + 3, hy + 4, 1.5, 1.1, '#5a2830');   // out of breath
      if (mat) {   // short hair that is thin on top, and a black moustache
        p.poly([[hx - 6, hy + 2], [hx - 6, hy - 3], [hx - 4, hy - 6], [hx, hy - 7], [hx + 4, hy - 6], [hx + 5, hy - 4], [hx, hy - 4], [hx - 3, hy - 2], [hx - 4, hy + 2]], L.hair); p.rect(hx - 2, hy - 6, 4, 1, '#6a5560'); if (!glad) p.rect(hx + 2, hy + 2, 4, 1, L.hair);
      } else {
        p.poly([[hx - 6, hy + 3], [hx - 7, hy - 3], [hx - 4, hy - 7], [hx + 2, hy - 7], [hx + 6, hy - 4], [hx + 6, hy - 2], [hx + 1, hy - 4], [hx - 3, hy - 2], [hx - 4, hy + 2]], L.hair); p.line(hx - 3, hy - 6, hx + 2, hy - 6, '#5d4256', 1); p.rect(hx + 4, hy + 2, 2, 1, '#e8917a');
      }
    });
    s.layer(function (p) {   // the near arm, and what it carries
      if (run && mat) { near = [x + 5, top + 4]; limb(p, [sh[0] + 2, sh[1]], [x + 3, top + 8], L.top, 3); limb(p, [x + 3, top + 8], near, L.skin, 3); hand(p, near); return; }
      if (run) {   // her box of tools, held before her with both arms
        var bx = x + 6, by = top + 1 + wave * 0.8; p.line(bx + 3, by, bx + 2, by - 5, '#cfd8e4', 2); p.line(bx + 8, by, bx + 10, by - 5, '#c08a55', 2); p.rect(bx + 8, by - 7, 5, 3, '#8d98a8');
        p.rect(bx, by, 12, 7, '#a8743f'); p.rect(bx, by, 12, 2, '#d09a5c'); p.rect(bx, by + 6, 12, 1, '#6f4726'); p.rect(bx + 5, by + 3, 3, 2, '#ffd98a');
        near = [bx + 3, by + 7]; elbow = [x + 3, top + 8]; limb(p, [sh[0] + 1, sh[1]], elbow, L.top, 3); limb(p, elbow, near, L.skin, 3); hand(p, near); return;
      }
      if (work) mallet(p, near, down ? 0.93 : -0.62, down ? 0.36 : -0.78);
      limb(p, [sh[0] + 3, sh[1]], near, L.top, 3); p.line(near[0], near[1], near[0] + (sh[0] + 3 - near[0]) * 0.55, near[1] + (sh[1] - near[1]) * 0.55, L.skin, 3); hand(p, near);
    });
    return s.c;
  }

  LC.MobaArt.add({ poses: {}, draw: null, portrait: null, props: {}, height: {}, icons: {}, paint: function (add) {
    [0, 1].forEach(function (team) { Object.keys(WHO).forEach(function (kind) { [['run', RUN], ['work', 2], ['glad', 2], ['hide', 1]].forEach(function (q) { for (var n = 0; n < q[1]; n++) add(kind + team + '_' + q[0] + n, tukang(team, kind, q[0], n), G); }); }); });
  } });
  LC.MobaArt.tukang = { kinds: Object.keys(WHO), frames: RUN, foot: CX / W };
})(window.LC);
