/* HTML on top of the canvas: dialogs, speech, icons, toasts. */
(function () {
'use strict';
const CC = window.CC, K = CC.kit, $ = id => document.getElementById(id);
const PATHS = {
  ring: '<circle cx="16" cy="20" r="8" fill="none" stroke="#f2b530" stroke-width="4"/><path d="M11 6h10l3 3-8 6-8-6z" fill="#8fdcff"/>',
  scarf: '<path d="M5 7q11 7 22 0v6q-11 7-22 0z" fill="#d9485b"/><path d="M18 15h7l2 13h-8z" fill="#b8324a"/><path d="M19 23h8" stroke="#ffe0a0" stroke-width="2"/>',
  spoon: '<ellipse cx="11" cy="10" rx="7" ry="8" fill="#b98050"/><path d="M14 15l4-3 10 13-4 4z" fill="#9a6238"/>',
  book: '<path d="M5 5h17a5 5 0 0 1 5 5v18H10a5 5 0 0 1-5-5z" fill="#7a4a8c"/><path d="M9 22h18v4H10z" fill="#fff3d6"/><path d="M11 10h11M11 14h8" stroke="#ffd66b" stroke-width="2"/>',
  button: '<circle cx="16" cy="16" r="12" fill="#4c9fc0"/><g fill="#1f4f66"><circle cx="12" cy="12" r="2.2"/><circle cx="20" cy="12" r="2.2"/><circle cx="12" cy="20" r="2.2"/><circle cx="20" cy="20" r="2.2"/></g>',
  bear: '<g fill="#b9804e"><circle cx="8" cy="8" r="5"/><circle cx="24" cy="8" r="5"/><circle cx="16" cy="17" r="12"/></g><ellipse cx="16" cy="22" rx="6" ry="4" fill="#f0d0a8"/><g fill="#3b1033"><circle cx="11" cy="15" r="2"/><circle cx="21" cy="15" r="2"/><circle cx="16" cy="20" r="2"/></g>',
  flower: '<path d="M16 17v12" stroke="#4a9b46" stroke-width="3"/><g fill="#ff8fb8"><circle cx="16" cy="6" r="5"/><circle cx="9" cy="11" r="5"/><circle cx="23" cy="11" r="5"/><circle cx="11" cy="18" r="5"/><circle cx="21" cy="18" r="5"/></g><circle cx="16" cy="13" r="4" fill="#ffd84f"/>',
  star: '<path d="M16 2l4.2 8.8 9.6 1.2-7 6.7 1.8 9.6L16 23.6l-8.6 4.7 1.8-9.6-7-6.7 9.6-1.2z" fill="currentColor"/>',
  letter: '<rect x="3" y="7" width="26" height="19" rx="2" fill="#fff0d0" stroke="#b98a5a" stroke-width="2"/><path d="M4 9l12 10L28 9" fill="none" stroke="#b98a5a" stroke-width="2"/><circle cx="16" cy="19" r="3.4" fill="#d9133a"/>',
  bell: '<path d="M6 23q4-3 4-11a6 6 0 0 1 12 0q0 8 4 11z" fill="#f2b530"/><circle cx="16" cy="26" r="3.5" fill="#b97a12"/>',
  cup: '<path d="M6 9h17v14a5 5 0 0 1-5 5h-7a5 5 0 0 1-5-5z" fill="#5f8fa8"/><path d="M23 13h3a4 4 0 0 1 0 8h-3" fill="none" stroke="#5f8fa8" stroke-width="3"/><path d="M12 6q3-2 0-5M18 6q3-2 0-5" fill="none" stroke="#d8a0b0" stroke-width="2"/>',
  comb: '<path d="M3 7h26v8H3z" fill="#d06a92"/><path d="M5 15v11M9 15v11M13 15v11M17 15v11M21 15v11M25 15v11" stroke="#d06a92" stroke-width="2.6"/>',
  key: '<circle cx="10" cy="10" r="6" fill="none" stroke="#8a7a5a" stroke-width="4"/><path d="M14 14l13 13M23 23l4-4M19 19l3-3" stroke="#8a7a5a" stroke-width="4"/>',
  photo: '<rect x="3" y="4" width="26" height="25" fill="#fff8ea" stroke="#c9a88a" stroke-width="2"/><rect x="6" y="7" width="20" height="15" fill="#8fc6e0"/><g fill="#ff6fa5"><rect x="8" y="14" width="5" height="8" rx="2"/><rect x="19" y="14" width="5" height="8" rx="2" fill="#4a6cf7"/><rect x="14" y="17" width="4" height="5" rx="2" fill="#ffe066"/></g>',
  bottle: '<path d="M12 2h8v7l4 6v13a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V15l4-6z" fill="#6fb59a"/><path d="M10 17h12v8H10z" fill="#f4f0e0"/>',
  shoe: '<path d="M4 9h10q1 9 11 10 5 1 5 7H4z" fill="#9a5a3a"/><path d="M4 25h26v3H4z" fill="#4a2a22"/><path d="M13 13l5 3M14 17l4-2" stroke="#f0d0a8" stroke-width="2"/>',
  tear: '<path d="M16 2q11 14 11 19a11 10 0 0 1-22 0Q5 16 16 2z" fill="#55c3f5"/><ellipse cx="12" cy="19" rx="2.5" ry="4" fill="#ffffffaa"/>',
  heart: '<path d="M16 28C-2 16 5 1 16 10 27 1 34 16 16 28z" fill="currentColor"/>',
  lock: '<rect x="6" y="14" width="20" height="15" rx="3" fill="currentColor"/><path d="M10 14v-4a6 6 0 0 1 12 0v4" fill="none" stroke="currentColor" stroke-width="3.5"/>',
  chest: '<path d="M4 13a12 9 0 0 1 24 0v15H4z" fill="#9a5a3a"/><path d="M4 14h24v3H4zM14 7h4v21h-4z" fill="#f2b530"/><rect x="12" y="14" width="8" height="7" rx="1" fill="#ffd96b"/>',
  bag: '<path d="M6 11h20l3 18H3z" fill="currentColor"/><path d="M11 12V9a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="3"/>',
  gear: '<circle cx="16" cy="16" r="7.5" fill="none" stroke="currentColor" stroke-width="5"/><path d="M16 2v5M16 25v5M2 16h5M25 16h5M6 6l4 4M22 22l4 4M26 6l-4 4M10 22l-4 4" stroke="currentColor" stroke-width="4"/>',
  map: '<path d="M2 7l9-3 10 3 9-3v21l-9 3-10-3-9 3z" fill="currentColor"/><path d="M11 5v20M21 8v19" stroke="#fff8ea" stroke-width="2"/>',
  back: '<path d="M19 5L8 16l11 11" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
  undo: '<path d="M13 5L5 12l8 7" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><path d="M6 12h13a8 8 0 0 1 0 16h-7" fill="none" stroke="currentColor" stroke-width="4"/>',
  again: '<path d="M25 11a11 11 0 1 0 2 8" fill="none" stroke="currentColor" stroke-width="4"/><path d="M28 3v11H17z" fill="currentColor"/>',
  bulb: '<path d="M16 3a9 9 0 0 1 5 16v4H11v-4a9 9 0 0 1 5-16z" fill="currentColor"/><path d="M12 27h8" stroke="currentColor" stroke-width="3"/>',
  close: '<path d="M7 7l18 18M25 7L7 25" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>',
  next: '<path d="M12 5l11 11-11 11" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  walk: '<circle cx="16" cy="6" r="4" fill="currentColor"/><path d="M15 11l-2 9-5 8M14 19l6 4 1 6M8 17l4-6h5l4 6h5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>',
  h_alderman: '<path d="M9 3h14v20H9zM2 23h28v5H2z" fill="#211a1e"/><path d="M9 17h14v6H9z" fill="#8c1f30"/><path d="M12 19l-1-7h4v7zM18 19l1-7h4l-1 7z" fill="#f0e2bc"/>',
  h_lull: '<path d="M16 16L3 7v18zM16 16l13-9v18z" fill="#ded6c8"/><circle cx="16" cy="16" r="5" fill="#a070d8"/>',
  h_bow: '<path d="M16 16L3 7v18zM16 16l13-9v18z" fill="#ff4f88"/><circle cx="16" cy="16" r="5" fill="#d92a66"/>',
  h_flower: '<g fill="#ffe27a"><circle cx="16" cy="7" r="6"/><circle cx="7" cy="14" r="6"/><circle cx="25" cy="14" r="6"/><circle cx="11" cy="24" r="6"/><circle cx="21" cy="24" r="6"/></g><circle cx="16" cy="16" r="5" fill="#f0883a"/>',
  h_beanie: '<path d="M4 25a12 14 0 0 1 24 0z" fill="#c9485b"/><path d="M3 23h26v6H3z" fill="#9c3044"/><circle cx="16" cy="8" r="4" fill="#e8c9a8"/>',
  h_tophat: '<path d="M9 4h14v20H9zM2 23h28v5H2z" fill="#2a2438"/><path d="M9 17h14v5H9z" fill="#d9133a"/>',
  h_halo: '<ellipse cx="16" cy="16" rx="12" ry="6" fill="none" stroke="#f2b530" stroke-width="4"/>',
  h_cap: '<path d="M4 19a12 11 0 0 1 24 0z" fill="#31557a"/><path d="M4 19h24v4H4z" fill="#f2b530"/><path d="M8 23h22v4H12z" fill="#1f3850"/>',
  h_helm: '<path d="M7 26a9 14 0 0 1 18 0z" fill="#8795a5"/><path d="M8 19Q0 16 1 5q4 8 10 9zM24 19q8-3 7-14-4 8-10 9z" fill="#cdb98f"/>',
  h_crown: '<path d="M3 27V8l7 7 6-11 6 11 7-7v19z" fill="#f2b530"/>',
  h_bones: '<path d="M3 27L6 6l5 15 5-19 5 19 5-15 3 21z" fill="#cdb98f"/><circle cx="16" cy="23" r="3" fill="#a5122c"/>',
  cleaver: '<path fill="#fff" d="M2 6h18a2 2 0 0 1 2 2v12H8a6 6 0 0 1-6-6z"/><path fill="#ffb84a" d="M22 8h8a2.5 2.5 0 0 1 0 5h-8z"/><circle cx="7" cy="11" r="1.8" fill="#d9133a"/>',
};
const icon = (name, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 32 32" aria-hidden="true">${PATHS[name] || ''}</svg>`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
for (const el of document.querySelectorAll('[data-ico]')) el.insertAdjacentHTML('afterbegin', icon(el.dataset.ico));

/* One dialog at a time. A button with data-do calls the handler of that name. */
const modal = $('modal');
let handlers = {}, canCancel = null, easyOut = null, pressedOutside = false;
function open(html, on = {}, { cancel = null, cls = '', x = cancel, xLabel = 'Close', backdrop = false } = {}) {
  easyOut = backdrop ? x : null;
  if (x) {
    on = { ...on, x: () => x() };
    html = `<div class="xbar"><button type="button" class="x" data-do="x" aria-label="${esc(xLabel)}">${icon('close')}</button></div>${html}`;
  }
  handlers = on; canCancel = cancel;
  modal.className = cls;
  modal.innerHTML = html;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  const first = modal.querySelector('[autofocus]');
  if (first) first.focus({ preventScroll: true }); else { modal.tabIndex = -1; modal.focus({ preventScroll: true }); }
}
function close() {
  handlers = {}; canCancel = null; easyOut = null;
  if (modal.open) modal.close();
}
modal.addEventListener('click', e => {
  const b = e.target.closest('[data-do]');
  if (!b || b.disabled || !handlers[b.dataset.do]) return;
  CC.audio.play.click();
  handlers[b.dataset.do](b);
});
const outside = e => {
  const r = modal.getBoundingClientRect();
  return e.target === modal && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
};
modal.addEventListener('pointerdown', e => { pressedOutside = outside(e); });
modal.addEventListener('click', e => { if (easyOut && pressedOutside && outside(e)) { pressedOutside = false; easyOut(); } });
modal.addEventListener('cancel', e => { e.preventDefault(); if (canCancel) canCancel(); });
// A second Esc can close a dialog without asking, so put required ones straight back.
modal.addEventListener('close', () => {
  if (canCancel && !modal.open) { const f = canCancel; canCancel = null; f(); }
  else if (Object.keys(handlers).length && !modal.open) modal.showModal();
});

let toastTimer = 0; const toasts = [];
function toast(html) {
  toasts.push(html);
  if (toastTimer) return;
  (function next() {
    const el = $('toast'), t = toasts.shift();
    el.classList.toggle('on', !!t);
    if (!t) { toastTimer = 0; return; }
    el.innerHTML = t;
    toastTimer = setTimeout(next, 2600);
  })();
}

function tip(text, action) {
  const el = $('tip');
  el.textContent = text || '';
  el.classList.toggle('warn', !!action);
  if (action) {
    const b = document.createElement('button');
    b.textContent = action[0]; b.onclick = action[1];
    el.append(b);
  }
}

/* A short buzz, where the device has a motor for it. */
function buzz(pattern) {
  if (!navigator.vibrate || !CC.Save.data.set.sfx || CC.calm()) return;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  navigator.vibrate(pattern);
}

/* Speech bubbles follow whoever is talking; on a phone they become a subtitle, clear of the pieces. */
const small = () => matchMedia('(max-width:700px) and (orientation:portrait), (max-height:520px)').matches;
const bubbles = [];
let time = 0, tags = [];
function say(who, text, seconds = 2.8) {
  if (!text) return;
  let b = bubbles.find(q => q.who === who);
  if (!b) {
    while (bubbles.length && bubbles.length >= (small() ? 1 : 3)) bubbles.shift().el.remove();
    b = { who, el: document.createElement('div') };
    b.el.className = 'say';
    $('says').append(b.el);
    bubbles.push(b);
  }
  b.el.textContent = text;
  b.el.dataset.name = who.who ? who.who.name : '';
  b.w = b.el.offsetWidth; b.h = b.el.offsetHeight;
  b.end = time + seconds;
  b.speak = { n: Math.min(5, Math.ceil(text.length / 9)), at: 0 };
}
function hush(who) {
  for (let i = bubbles.length - 1; i >= 0; i--) if (!who || bubbles[i].who === who) { bubbles[i].el.remove(); bubbles.splice(i, 1); }
}
function setTags(list) {
  $('tags').textContent = '';
  tags = list.map(who => {
    const el = document.createElement('div');
    el.className = 'tag' + (who.who && who.who.named ? ' named' : '');
    el.textContent = who.who.name;
    $('tags').append(el);
    return { who, el };
  });
}
function update(dt) {
  time += dt;
  for (let i = bubbles.length - 1; i >= 0; i--) if (time > bubbles[i].end || !bubbles[i].who.g.parent) { bubbles[i].el.remove(); bubbles.splice(i, 1); }
  const placed = [];
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i], [x, y] = K.screen(...b.who.headPt());
    const px = K.clamp(x - b.w / 2, 8, innerWidth - b.w - 8);
    let py = y - b.h - 34;
    for (const q of placed) if (px < q.x + q.w && px + b.w > q.x && py < q.y + q.h + 8 && py + b.h + 8 > q.y) py = q.y - b.h - 12;
    py = Math.max(py, 8);
    placed.push({ x: px, y: py, w: b.w, h: b.h });
    b.el.style.transform = `translate(${px}px,${py}px)`;
    b.el.style.setProperty('--tail', K.clamp(x - px, 16, b.w - 16) + 'px');
    if (b.speak.n > 0 && (b.speak.at -= dt) <= 0) {
      b.speak.n--; b.speak.at = .1;
      CC.audio.play.talk(CC.cast.pitch(b.who.who ? b.who.who.name : ''));
    }
  }
  for (const { who, el } of tags) {
    const show = who.g.parent && who.g.visible && !who.held && !who.placed;
    el.hidden = !show;
    if (!show) continue;
    const [x, y] = K.screen(...who.pt(who.w / 2, who.h + .22, 0));
    el.style.transform = `translate(${x}px,${y}px) translate(-50%,0)`;
  }
}

function hud(mode) { document.body.dataset.screen = mode; }

CC.ui = { $, icon, esc, open, close, get isOpen() { return modal.open; }, buzz, small, toast, tip, say, hush, setTags, update, hud };
})();
