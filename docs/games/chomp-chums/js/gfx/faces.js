/* Expressions are drawn on a 256px canvas that sits on top of each chum. */
(function () {
'use strict';
const CC = window.CC, TAU = Math.PI * 2;
const INK = '#2b0b22', WATER = '#7fdcff';
const ANIMATED = new Set(['plead', 'cry', 'wail', 'horror']);

/* o: ink, lid, blink, look [x,y], t, wound (0-8), lostEye (-1|1), moustache, lashes */
function draw(g, mood, o = {}) {
  const ink = o.ink || INK, t = o.t || 0, [lx, ly] = o.look || [0, 0], wound = CC.mild() ? 0 : o.wound || 0;
  const stroke = (w = 9, c = ink) => { g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = c; };
  const curve = (a, b, c, d, e, f, w, col) => { stroke(w, col); g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(c, d, e, f); g.stroke(); };
  const oval = (x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fill(); };
  const line = pts => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); };
  const drop = (x, y, s = 1) => { oval(x, y, 9 * s, 14 * s, WATER); stroke(3, '#ffffff'); g.stroke(); };
  const stream = (x, y, n, wide) => {
    g.fillStyle = '#8fe0ffcc'; g.beginPath(); g.moveTo(x - wide, y);
    for (let i = 1; i <= 6; i++) g.lineTo(x - wide + Math.sin(t * 12 + i) * 3, y + (n * i) / 6);
    for (let i = 6; i >= 0; i--) g.lineTo(x + wide + Math.sin(t * 12 + i) * 3, y + (n * i) / 6);
    g.fill();
  };
  g.clearRect(0, 0, 256, 256);

  for (const s of [-1, 1]) {
    const x = 128 + s * 50, y = 112, brow = (inner, outer, w = 8) => curve(x + s * 26, y + outer, x, y + (inner + outer) / 2 - 5, x - s * 24, y + inner, w);
    if (o.lostEye === s && wound) {
      oval(x, y, 28, 24, '#7d0620'); oval(x + 3, y + 2, 15, 12, '#3a0312');
      stroke(5, '#e9c9b8');
      for (let i = -1; i <= 1; i++) line([[x + i * 17 - 4, y - 22], [x + i * 17 + 4, y + 22]]);
      curve(x - 2, y + 20, x + 5, y + 48, x - 1, y + 72, 9, '#b00a26');
      continue;
    }
    switch (mood) {
      case 'sleep': curve(x - 24, y - 4, x, y + 22, x + 24, y - 4, 10); break;
      case 'happy': curve(x - 22, y + 6, x, y - 26, x + 22, y + 6, 10); brow(-46, -42); break;
      case 'smug':
        curve(x - 24, y, x, y - 6, x + 24, y, 9); oval(x + 8, y + 6, 9, 9, ink); brow(-30, -38);
        break;
      case 'hurt':
        stroke(10); line([[x + s * 18, y - 18], [x - s * 14, y], [x + s * 18, y + 18]]);
        drop(x + s * 30, y + 34); break;
      case 'dead':
        stroke(11); line([[x - 19, y - 19], [x + 19, y + 19]]); line([[x + 19, y - 19], [x - 19, y + 19]]); break;
      case 'wail':
        stream(x, y + 6, 112, 12);
        stroke(11); line([[x + s * 22, y - 12], [x - s * 8, y + 4], [x + s * 22, y + 14]]);
        brow(-50, -24, 9); break;
      case 'plead': case 'love': {
        const w = Math.sin(t * 9 + s) * 1.5;
        oval(x, y, 42, 45, '#fff'); stroke(6); g.stroke();
        g.save(); g.beginPath(); g.ellipse(x, y, 39, 42, 0, 0, TAU); g.clip();
        oval(x + lx * 5, y - 3 + ly * 6, 31, 34, INK);
        g.fillStyle = '#8fe0ff'; g.beginPath(); g.moveTo(x - 50, y + 24 + w);
        g.quadraticCurveTo(x - 20, y + 16 - w, x, y + 24 + w); g.quadraticCurveTo(x + 20, y + 32 + w, x + 50, y + 22 - w);
        g.lineTo(x + 50, y + 60); g.lineTo(x - 50, y + 60); g.fill();
        for (const [a, b, q] of [[-10, -16, 12], [12, 2, 6.5], [-13, 8, 4]]) oval(x + lx * 5 + a + w * .5, y + ly * 6 + b, q, q, '#fff');
        if (mood === 'love') {
          g.fillStyle = '#ff4f88'; g.beginPath(); g.moveTo(x, y + 9);
          g.bezierCurveTo(x - 26, y - 9, x - 10, y - 27, x, y - 12); g.bezierCurveTo(x + 10, y - 27, x + 26, y - 9, x, y + 9); g.fill();
        }
        g.restore();
        brow(mood === 'love' ? -66 : -80, -54, 9);
        if (mood === 'plead') { const f = (t * .9 + (s > 0 ? .45 : 0)) % 1; drop(x + s * 22, y + 44 + f * 70, 1 - f * .35); }
        break;
      }
      default: { // sad, cry, brave, scared, horror, calm
        const wide = mood === 'scared' || mood === 'horror', R = mood === 'horror' ? 38 : wide ? 33 : mood === 'cry' ? 31 : 28;
        oval(x, y, R, o.blink ? 4 : R * (wide ? 1.12 : 1), '#fff');
        stroke(6, mood === 'cry' ? '#b0304a' : ink); g.stroke();
        if (!o.blink) {
          const r = mood === 'horror' ? 6 : wide ? 9 : mood === 'glad' ? 16 : 14, shiver = mood === 'horror' ? Math.sin(t * 40 + s) * 3 : 0;
          const px = x + lx * (R - r - 5) + shiver, py = y + ly * (R - r - 5) + (wide ? 0 : 4);
          oval(px, py, r, r, INK); oval(px - r * .35, py - r * .4, r * .34, r * .34, '#fff');
          if (!wide && mood !== 'calm' && mood !== 'glad') {
            g.save(); g.beginPath(); g.ellipse(x, y, R + 3, R + 3, 0, 0, TAU); g.clip();
            g.fillStyle = o.lid || '#8884';
            g.beginPath(); g.moveTo(x - 40, y - 40); g.lineTo(x + 40, y - 40); g.lineTo(x + 40, y - (s > 0 ? 2 : 14)); g.lineTo(x - 40, y - (s > 0 ? 14 : 2)); g.fill();
            if (mood !== 'sad') { g.fillStyle = '#8fe0ff'; g.fillRect(x - 40, y + R - (mood === 'cry' ? 14 : 8), 80, 40); }
            g.restore();
            curve(x - R, y - (s > 0 ? 13 : 3), x, y - 9, x + R, y - (s > 0 ? 3 : 13), 6);
          }
        }
        if (mood === 'brave') {
          brow(-58, -40, 9);
          if (s > 0) drop(x + 24, y + 40, .7);
        } else if (mood === 'calm' || mood === 'glad') brow(-48, -43);
        else brow(-R - 24, -R - 6);
        if (mood === 'cry') {
          stream(x + s * 14, y + R - 6, 64, 5);
          const f = (t * 1.1 + (s > 0 ? .5 : 0)) % 1; drop(x + s * 22, y + 40 + f * 80, 1 - f * .4);
        }
        if (mood === 'horror') { stroke(3, '#c0304a'); line([[x - R + 3, y + 4], [x - R + 14, y + 9]]); line([[x + R - 3, y - 6], [x + R - 13, y - 2]]); }
      }
    }
    if (o.lashes && mood !== 'wail') {
      stroke(5);
      for (let i = 0; i < 3; i++) line([[x + s * (25 + i * 3), y - 14 + i * 9], [x + s * (38 + i * 3), y - 24 + i * 11]]);
    }
  }

  const q = Math.sin(t * 22) * 3;
  switch (mood) {
    case 'plead':
      stroke(9); g.beginPath(); g.moveTo(104, 192);
      g.bezierCurveTo(112, 172 + q, 122, 178 - q, 128, 176 + q); g.bezierCurveTo(134, 178 + q, 144, 172 - q, 152, 192); g.stroke();
      break;
    case 'smug': curve(104, 166, 134, 186, 158, 156, 9); break;
    case 'glad':
      for (const s of [-1, 1]) oval(128 + s * 88, 152, 18, 11, '#ff3d6e38');
      curve(100, 160, 128, 196, 156, 160, 9);
      break;
    case 'happy': case 'love':
      for (const s of [-1, 1]) oval(128 + s * 88, 150, 19, 12, '#ff3d6e66');
      if (mood === 'love') { stroke(9); g.beginPath(); g.moveTo(104, 172); g.bezierCurveTo(114, 190 + q * .4, 142, 190 - q * .4, 152, 168); g.stroke(); }
      else curve(102, 152, 128, 184, 154, 152, 9);
      break;
    case 'sleep': oval(128, 170, 12, 9, ink); oval(146, 188, 7, 15, WATER); break;
    case 'scared': oval(128, 178, 17, 22, ink); oval(128, 190, 11, 8, '#ff5f7a'); break;
    case 'horror':
      oval(128, 186, 23 + q * .4, 34 + q, ink); oval(128, 202, 14, 10, '#ff5f7a'); g.fillStyle = '#fff'; g.fillRect(112, 154, 32, 7);
      break;
    case 'wail':
      oval(128, 192, 36, 29 + q * 1.5, ink); oval(128, 204, 20, 11, '#ff5f7a'); oval(128, 176 - q, 5, 8, '#ff5f7a');
      break;
    case 'hurt':
      stroke(9); line(Array.from({ length: 7 }, (_, i) => [96 + i * 11, i ? 174 + (i % 2 ? -11 : 4) : 174])); break;
    case 'cry':
      stroke(9); line(Array.from({ length: 7 }, (_, i) => [98 + i * 10, 180 - Math.sin((i / 6) * Math.PI) * 13 + (i % 2 ? q : -q)])); break;
    case 'brave': curve(104, 170, 128, 186 + q * .3, 152, 167, 9); break;
    case 'dead': curve(106, 182, 128, 166, 150, 182, 9); oval(144, 188, 11, 16, '#ff5f7a'); break;
    case 'calm': curve(110, 170, 128, 182, 146, 170, 9); break;
    default: curve(108, 180, 128, 160, 148, 180, 9);
  }

  if (o.moustache) {
    g.fillStyle = '#4a2a22';
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(128 + s * 21, 152, 25, 11, s * .28, 0, TAU); g.fill(); }
  }
  if (wound >= 1) { stroke(5, '#a5122c'); line([[44, 160], [62, 174]]); line([[40, 172], [56, 184]]); }
  if (wound >= 3) {
    g.save(); g.translate(196, 58); g.rotate(.5); g.fillStyle = '#f4dcc0'; g.fillRect(-26, -10, 52, 20); g.fillStyle = '#c93a50';
    g.beginPath(); g.ellipse(0, 0, 8, 6, 0, 0, TAU); g.fill(); g.restore();
  }
  if (wound >= 4) curve(120, 130, 114, 140, 118, 152, 7, '#b00a26');
  if (wound >= 5) {
    stroke(4, '#4a1020'); line([[64, 44], [112, 36]]);
    for (let i = 0; i < 5; i++) line([[70 + i * 10, 35 - i * 1.6], [70 + i * 10, 51 - i * 1.6]]);
  }
  if (wound >= 7) { curve(140, 196, 147, 216, 142, 240, 10, '#b00a26'); oval(142, 240, 8, 9, '#b00a26'); }
}

CC.faces = { draw, animated: m => ANIMATED.has(m) };
})();
