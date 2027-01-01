/* The land underneath the home menu. Small, reusable pixel paintings at the scale of the village tiles. */
(function (LC) {
  'use strict';
  var B = LC.MobaArt.brush;
  function noise(x, y) { var n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return n - Math.floor(n); }
  function rect(g, x, y, w, h, color) {
    g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), w, h);
  }
  // Stepped edges, like the sprites in the village.
  function oval(g, x, y, w, h, color) {
    for (var j = -h; j <= h; j++) {
      var r = Math.round(w * Math.sqrt(1 - j * j / ((h + 0.2) * (h + 0.2))));
      rect(g, x - r, y + j, r * 2 + 1, 1, color);
    }
  }
  function crown(g, x, y, i) {
    var colors = [['#132537', '#164445', '#28604c', '#47754c'], ['#151f35', '#243551', '#324763', '#48586b'],
      ['#152139', '#1b3a44', '#1d5052', '#3c6961'], ['#162532', '#244644', '#436046', '#69784f']][i % 4];
    oval(g, x, y + 4, 13, 9, '#141a2b');
    for (var k = 0; k < 5; k++) {
      var px = x + [0, -7, 7, -2, 1][k], py = y + [3, 0, 0, -5, 2][k];
      oval(g, px, py, 7, 5, colors[0]);
      oval(g, px, py - 2, 7, 5, colors[1]);
      oval(g, px - 1, py - 4, 5, 3, colors[2]);
      rect(g, px - 3, py - 6, 3, 1, colors[3]); rect(g, px + 2, py - 4, 2, 1, colors[3]);
      rect(g, px - 4, py, 1, 2, colors[0]);
    }
  }
  function forest() {
    var c = B.tile(256, '#192f3b', [['#284850', 1800, 2], ['#142538', 1700, 3]], 132);
    var g = c.getContext('2d');
    for (var j = -1; j <= 14; j++) for (var i = -1; i <= 13; i++) {
      var a = (i + 12) % 12, b = (j + 13) % 13;
      if (noise(a, b) < 0.16) continue;
      crown(g, Math.round(i * 256 / 12 + noise(a, b + 11) * 11), Math.round(j * 256 / 13 + noise(b, a) * 7), Math.floor(noise(a, b + 5) * 6));
    }
    return c;
  }
  // A winding river, painted one short reach at a time. The second tributary runs past the court.
  function bank(y, branch) {
    var bend = 102 * Math.sin(y * 0.0056 + 2.2) + 48 * Math.sin(y * 0.009 - 1);
    return (branch ? 1610 : 808) + Math.round(bend - 102 * Math.exp(-Math.pow((y - 900)/133,2)));
  }
  function halfWidth(row) { return 29 + Math.round(6 * Math.sin(row * 0.034) + 4 * noise(row, 2)); }
  function water(start) {
    var c = B.canvas(232, 175), g = c.getContext('2d');
    for (var y = 0; y < c.height; y++) {
      var row = start + y * 2, x = 116 + bank(row, 0) / 2 - 404;
      var w = halfWidth(row);
      ['#162839', '#416055', '#7e8465', '#423e48', '#255463', '#398591', '#397080', '#295679', '#27466b'].forEach(function (color, i) {
        var r = w + [10, 8, 5, 4, 2, 1, 0, -3, -8][i];
        rect(g, x - r, y, 2 * r, 1, color);
      });
      for (var n = 0; n < 4; n++) rect(g, x + (noise(row, n) - 0.5) * (w * 2 - 12), y, 2 + n, 1, ['#386188', '#63889a', '#2f577a', '#203c63'][n]);
      if (!(row % 12)) rect(g, x + 9 * Math.sin(row / 12), y, 5, 1, '#cf9b83');
    }
    return c;
  }
  function clearing(mode) {
    var w = 456, h = 222, c = B.canvas(w, h), g = c.getContext('2d'), farm = mode === 'story';
    g.translate(w / 2, h / 2); g.imageSmoothingEnabled = false;
    var rx = farm ? 136 : 202, ry = farm ? 89 : 90;
    for (var i = 0; i < 185; i++) {
      var a = i * 2.4, x = rx * Math.cos(a), y = ry * Math.sin(a), s = noise(i, 6);
      if (farm && x > 103) continue;
      oval(g, x, y, 17 + Math.floor(s * 10), 12, '#223b3c');
      if (i % 3) crown(g, x + 3, y, Math.floor(s * 7));
    }
    var colors = farm ? ['#29443e', '#395743', '#577348', '#79944e'] : ['#263842', '#354943', '#466049', '#526e50'];
    for (var j = -ry; j <= ry; j++) {
      var half = Math.round(rx * Math.sqrt(1 - j * j / ry / ry) + noise(j, 6) * 5 + Math.cos(j * 0.38) * 4);
      colors.forEach(function (color, k) {
        var s = half - k * 4;
        if (s > 0) rect(g, -s, j, 2 * s, 1, color);
      });
      for (var n = 0; n < half / 4; n++) {
        var px = Math.round((noise(j, n) - 0.5) * (2 * half - 8));
        rect(g, px, j, 1 + n % 3, 1, n % 4 ? colors[2] : farm ? '#9aa95a' : '#738051');
        if (n % 13 === 0) rect(g, px, j - 1, 1, 1, colors[1]);
      }
    }
    return g;
  }
  function fence(g, x, y, n) {
    rect(g, x, y - 5, n * 8, 6, '#51353a'); rect(g, x, y - 4, n * 8, 2, '#bc7c51');
    for (var i = 0; i <= n; i++) {
      rect(g, x + i * 8, y - 7, 3, 9, '#463039'); rect(g, x + i * 8, y - 7, 2, 7, '#9d6444');
      rect(g, x + i * 8, y - 7, 2, 2, '#f5c582');
    }
  }
  // Where Nenek's bank meets the river: [the edge, how far the near water reaches], in village pixels
  function shore(j) {
    var centre = Math.round((bank(900 + j * 4/3, 0)-650)*0.75);
    var edge = Math.max(0, (Math.abs(j)-44)/35);
    var x = Math.round((99 + 6*Math.cos(j*0.08))*(1-edge) + (centre-44)*edge + 2*noise(1,j));
    return [x, Math.max(7,centre-x-9+Math.floor(3*noise(j,4)))];
  }
  function streamAt(row) { return Math.round(row * 0.426 + 4*Math.sin(row*0.11)); }
  // The wet stretches of the whole land at a height, for the living water (a little wider than the openings above it)
  function wet(y) {
    var out = [0, 1].map(function (b) { var c = bank(y, b), r = 2 * halfWidth(2 * Math.floor(y / 2)) - 2; return [c - r, c + r]; });
    var j = Math.round((y - 900) * 0.75), row = Math.round((y - 480) * 0.75);
    if (Math.abs(j) <= 79) { var s = shore(j); out.push([650 + (s[0] - 2) * 4/3, 650 + (s[0] + s[1] + 6) * 4/3]); }
    if (row >= -79 && row <= 86) { var bx = streamAt(row); out.push([1300 + (bx - 19) * 4/3, 1300 + (bx + 19) * 4/3]); }
    return out;
  }
  function farm(g, scene, living) {
    var TI = LC.Art.TI, src = scene.textures.get('tiles').getSourceImage();
    var map = ['gggpgggggggg', 'gggpgggggggg', 'gggppppppppp', 'gggggggttttg', 'gggggggttttg', 'gggggggggggg'];
    g.save();
    for (var r = 0; r < map.length; r++) for (var c = 0; c < map[r].length; c++) {
      var ch = map[r][c], idx = ch === 'p' ? TI.PATH : ch === 't' ? TI.TILLED : TI['G' + Math.floor(noise(c, r) * 4)];
      g.globalAlpha = ch === 'g' ? 0.14 : 0.92;
      g.drawImage(src, idx * 16, 0, 16, 16, -96 + c * 16, -37 + r * 16, 16, 16);
    }
    g.restore();
    // Stream and a timber landing at the end of the lane.
    for (var j = -79; j <= 79; j++) {
      var near = shore(j), x = near[0], len = near[1];
      // Clip the garden to the main river, leaving only the near bank and its ripples.
      g.clearRect(x,j,220,1);
      if (living) { rect(g,x,j,1,1,'#c4ab70'); rect(g,x+1,j,1,1,'#634f4a'); continue; }
      rect(g,x,j,len,1,'#27466b');
      ['#c4ab70','#634f4a','#66b2af','#34798d','#315a82'].forEach(function (color,n) {
        rect(g,x+n,j,n===4 ? 3 : 1,1,color);
      });
      rect(g,x+6+noise(j,1)*12,j,3,1,j%7 ? '#386188' : '#a4caca');
    }
    for (var i = 0; i < 8; i++) {
      rect(g, 90 + i * 4, -3, 4, 17, '#553637'); rect(g, 90 + i * 4, -3, 3, 14, i % 3 ? '#b97c51' : '#cd9260');
    }
    // Paths worn into the turf, beyond the edge of the tiled garden.
    for (i=0; i<150; i++) {
      var dx = noise(i,7)*100-83, dy = 4+noise(i,12)*12;
      rect(g,dx,dy,1+i%3,1,i%2 ? '#b49a5b' : '#d3ad70');
    }
    fence(g, -94, 47, 4); fence(g, -14, 52, 12); fence(g, 16, 5, 7);
    for (i = 0; i < 47; i++) {
      var fx = Math.round(noise(6, i) * 140 - 66), fy = Math.round(noise(9, i) * 11 + 56);
      rect(g, fx, fy, 1, 3, '#416243'); rect(g, fx, fy, 2, 1, i % 3 ? '#ffcc74' : '#ed8984');
    }
    for (i=0; i<6; i++) {
      crown(g,-119 + i*4,-42-i*7,i);
      crown(g,-96 + i*14,58+Math.round(i*4),i+2);
    }
    B.light(g, -40, -3, 59, '255,176,80', 0.38); B.light(g, 29, -16, 34, '245,140,53', 0.32);
  }
  var lanes = [-1, 0, 1].map(function (dir) {
    var h = dir * 58;
    return [[-153, 6], [-123, 6 + h * 0.64], [-89, 6 + h], [0, 6 + h], [89, 6 + h], [123, 6 + h * 0.64], [153, 6]];
  });
  function field(g, living) {
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function (p) {
      var x = p[0] * 66, y = p[1] * 29 + 6;
      oval(g, x, y, 44, 16, '#303b37'); oval(g, x, y - 3, 44, 14, '#2b534c');
      for (var i = 0; i < 4; i++) crown(g, x + (i - 1.5) * 17, y + (i % 2 ? 4 : -2), i);
    });
    B.polyline(g, [[-36,-86],[-16,-38],[16,36],[36,91]], 25, '#2f484d');
    if (living) g.globalCompositeOperation = 'destination-out';   // cut the stream out of the land
    B.polyline(g, [[-36,-86],[-16,-38],[16,36],[36,91]], 19, '#37768b');
    for (var row=-79; row<=86; row++) {
      var bx = streamAt(row);
      rect(g,bx-9,row,18,1,'#34738a');
      rect(g,bx-9,row,2,1,'#529598');
      rect(g,bx-5+noise(row,9)*9,row,3,1,row%5?'#3f8493':'#85b8b4');
    }
    g.globalCompositeOperation = 'source-over';
    for (var side of [-1,1]) {
      for (var k=0; k<5; k++) crown(g,side*(9+14*k),side*(87+Math.round(Math.cos(k)*4)),k);
      for (k=0; k<8; k++) {
        var px = 34 + k*13;
        oval(g,side*px,side*38,4,3,'#293338');
        oval(g,side*px,side*38-2,4,2,'#7b8067');
      }
    }
    lanes.forEach(function (lane, k) {
      B.polyline(g, lane, 23, '#554742'); B.polyline(g, lane, 20, '#c69a64'); B.polyline(g, lane, 17, '#ac7a55');
      for (var i = 0; i < 110; i++) rect(g, (noise(i, 7) - 0.5) * 179, lane[2][1] + noise(i, k) * 12 - 6, 2, 1, i % 2 ? '#91644d' : '#c78c58');
      var mid = (k - 1) * 25;
      for (var n = -4; n <= 4; n++) {
        rect(g, mid + n * 4, lane[2][1] - 9, 4, 19, '#5c3e3c'); rect(g, mid + n * 4, lane[2][1] - 8, 3, 16, '#cb905c');
      }
    });
    [-1, 1].forEach(function (dir) {
      var color = dir < 0 ? '#65ead6' : '#ff825c';
      oval(g, dir * 152, 7, 28, 19, '#27333b'); oval(g, dir * 152, 4, 27, 18, color);
      oval(g, dir * 152, 4, 25, 16, '#645461'); oval(g, dir * 152, 4, 19, 12, '#423845');
      B.light(g, dir * 152, -12, 56, dir < 0 ? '61,246,238' : '255,75,42', 0.48);
    });
  }
  function court(g) {
    // Tiered bamboo seats and a stitched border around the clay, as in Gelanggang Rimba.
    for (var row = 0; row < 3; row++) {
      var w = 144 + row * 7, y = -68 + row * 13;
      rect(g, -w, y, w * 2, 16, '#40273a');
      rect(g, -w, y, w * 2, 2, '#d99b61'); rect(g, -w, y + 3, w * 2, 7, '#865041');
      for (var x = -w; x < w; x += 6) rect(g, x, y + 2, 1, 8, '#5d3932');
    }
    for (var j = 0; j < 6; j++) oval(g, 0, 20 - Math.min(3, j), 163 - 3 * j, 57 - 2 * j, ['#39273a', '#805044', '#edb469', '#784441', '#f4b46d', '#ac5943'][j]);
    oval(g, 0, 17, 142, 44, '#bc6e4d'); oval(g, 0, 17, 137, 42, '#ce8253');
    for (var i = 0; i < 800; i++) {
      var a = i * 2.4, r = Math.sqrt(noise(i, 2));
      rect(g, Math.cos(a) * r * 137, 17 + Math.sin(a) * r * 42, 1 + i % 3, 1, i % 3 ? '#c1734c' : '#df9661');
    }
    for (i = 0; i < 110; i++) {
      var b = i * Math.PI / 55;
      rect(g, Math.cos(b) * 154, Math.sin(b) * 51 + 17, 3, 2, '#ffd587');
    }
    for (i = 0; i < 2; i++) {
      var d = i ? 40 : 45;
      B.polyline(g, [[-d,17],[0,17-d/2],[d,17],[0,17+d/2],[-d,17]], 2, '#f3b868');
    }
    [-146,-99,99,146].forEach(function (x) {
      rect(g, x - 1, -86, 4, 57, '#48283b'); rect(g, x, -86, 2, 56, '#bd7f55');
      oval(g, x, -87, 3, 3, '#ffde86'); rect(g, x - 10, -83, 22, 2, '#eca257');
      for (var j = -8; j <= 8; j++) {
        rect(g, x + j, -81, 24 + Math.abs(j), '#ffce70');
        rect(g, x + j, -79, 20 + Math.abs(j), x < 0 ? '#218285' : '#ad3c47');
      }
      B.polyline(g, [[x,-75],[x-5,-69],[x,-63],[x+5,-69],[x,-75]], 2, '#ffd874');
    });
  }
  function cloud() {
    var c = B.canvas(186, 83), g = c.getContext('2d');
    [[42,48,29],[78,32,32],[118,40,31],[143,50,24],[95,57,25]].forEach(function (p) {
      B.light(g, p[0], p[1], p[2] * 1.36, '218,216,232', 0.7);
      oval(g, p[0], p[1], p[2], Math.round(0.7 * p[2]), 'rgba(229,221,230,0.72)');
      oval(g, p[0]-4, p[1]-8, p[2]-5, Math.round(0.46 * p[2]), 'rgba(255,243,226,0.72)');
    });
    return c;
  }
  // A hand-sized view of each destination for the mode cards.
  function card(scene, mode) {
    var c = B.canvas(38, 32), g = c.getContext('2d'), farm = mode === 'story', lane = mode === 'moba';
    g.imageSmoothingEnabled = false;
    var sky = g.createLinearGradient(0,0,0,32);
    sky.addColorStop(0, farm ? '#486779' : lane ? '#282944' : '#78354d');
    sky.addColorStop(0.6, farm ? '#ffc079' : lane ? '#b56158' : '#ffa756');
    sky.addColorStop(1, '#292034');
    rect(g, 0, 0, 38, 32, sky); oval(g, 27, 10, 6, 6, '#ffe196');
    for (var i = 0; i < 38; i++) rect(g, i, 15 + Math.sin(i * 0.27) * 3, 1, 19, farm ? '#38644e' : '#453247');
    function icon(key, x, y, w, h) { g.drawImage(scene.textures.get(key).getSourceImage(), x,y,w,h); }
    if (farm) {
      rect(g, 0,24,38,8,'#7a964c'); icon('palm', -3, 0, 18, 27); icon('house', 7,-1,25,30); icon('bush', 28,22,11,9);
    } else if (lane) {
      for (var j = -1; j <= 1; j++) B.polyline(g, [[2,28],[12,20+j*6],[25,18+j*6],[35,10]], 2, '#ddb576');
      [0,1].forEach(function (team) {
        var x = team ? 27 : 3, y = team ? 7 : 14;
        rect(g,x,y,8,12,'#392436'); rect(g,x+1,y,6,10,team ? '#ed7157' : '#43ceca');
        rect(g,x-1,y-2,10,4,team ? '#ffa678' : '#a2f9ed'); rect(g,x+3,y-5,2,6,'#fff3b2');
      });
    } else {
      oval(g,19,24,18,6,'#ffce71'); oval(g,19,24,15,4,'#b86043');
      icon('torch_on', 2,2,8,23); icon('torch_on', 28,2,8,23);
      for (var d of [-1,1]) {
        B.polyline(g, [[19-d*6,24],[19+d*7,8]], 4,'#412334');
        B.polyline(g, [[19-d*3,20],[19+d*7,8]], 2,'#fff0cf');
        rect(g,19-d*5-3,19,7,2,'#ffcf6c');
      }
    }
    return c;
  }
  LC.HomeLand = { bank: bank, wet: wet, forest: forest, water: water, cloud: cloud, card: card, lanes: lanes,
    floor: function (scene, mode, living) {
      var g = clearing(mode);
      if (mode === 'story') farm(g, scene, living);
      else if (mode === 'moba') field(g, living);
      else court(g);
      return g.canvas;
    } };
})(window.LC);
