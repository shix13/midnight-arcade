/* Page turns: inside the storybook, and between one screen and the next. */
(function () {
'use strict';
const CC = window.CC;
const ease = u => (u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

/* Draw `old` being turned away to the left, u from 0 to 1, over whatever is already on g. */
function curl(g, old, u, w, h) {
  const e = ease(Math.min(1, Math.max(0, u))), lean = Math.sin(e * Math.PI) * w * .16;
  const top = w * (1 - e * 1.1) + lean * .5, foot = top - lean;
  if (top <= 0) return;
  g.save();
  g.beginPath(); g.moveTo(0, 0); g.lineTo(top, 0); g.lineTo(foot, h); g.lineTo(0, h); g.closePath(); g.clip();
  g.drawImage(old, 0, 0, w, h);
  g.restore();
  // the lifted part of the sheet, seen from behind
  const flapTop = Math.min(w * .24, (w - top) * .5), flapFoot = Math.min(w * .3, (w - foot) * .5);
  if (flapTop < 1) return;
  let s = g.createLinearGradient(top, 0, top + flapTop * .7, 0);
  s.addColorStop(0, 'rgba(30,8,20,.42)'); s.addColorStop(1, 'rgba(30,8,20,0)');
  g.fillStyle = s;
  g.beginPath(); g.moveTo(top, 0); g.lineTo(top + flapTop * .7, 0); g.lineTo(foot + flapFoot * .7, h); g.lineTo(foot, h); g.fill();
  s = g.createLinearGradient(top - flapTop, h * .4, top, h * .5);
  s.addColorStop(0, '#fff8e4'); s.addColorStop(.45, '#eed8b0'); s.addColorStop(.8, '#f8e8c8'); s.addColorStop(1, '#b08d68');
  g.fillStyle = s;
  g.beginPath();
  g.moveTo(top, 0);
  g.quadraticCurveTo(top - flapTop * .5, h * .02, top - flapTop, h * .035);
  g.quadraticCurveTo(top - (flapTop + flapFoot) * .56, h * .5, foot - flapFoot, h * .975);
  g.quadraticCurveTo(foot - flapFoot * .5, h * .99, foot, h);
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(90,50,40,.35)'; g.lineWidth = 1.5; g.stroke();
}

const layer = document.getElementById('turn'), g = layer.getContext('2d'), old = document.createElement('canvas');
let start = 0, raf = 0;
function frame(now) {
  const u = (now - start) / (CC.calm() ? 380 : 820);
  g.clearRect(0, 0, layer.width, layer.height);
  if (u >= 1) { layer.hidden = true; raf = 0; return; }
  if (CC.calm()) { g.globalAlpha = 1 - Math.max(0, u); g.drawImage(old, 0, 0); g.globalAlpha = 1; }
  else curl(g, old, u, layer.width, layer.height);
  raf = requestAnimationFrame(frame);
}
// Call while the outgoing screen is still drawn. `paint` must redraw it synchronously.
function turn(source, paint, sound = true) {
  if (!source.width || !source.height) return;
  paint();
  const k = Math.min(1, 1400 / source.width);
  old.width = layer.width = Math.round(source.width * k);
  old.height = layer.height = Math.round(source.height * k);
  old.getContext('2d').drawImage(source, 0, 0, old.width, old.height);
  g.drawImage(old, 0, 0);
  layer.hidden = false;
  start = performance.now();
  if (!raf) raf = requestAnimationFrame(frame);
  if (sound) CC.audio.play.page();
}
CC.turn = turn; CC.curl = curl;
})();
