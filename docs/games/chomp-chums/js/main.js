/* Moves between screens, passes input on, runs the loop. */
(function () {
'use strict';
const CC = window.CC, K = CC.kit, U = CC.ui, S = window.Story, { $ } = U;

function swap(make) {
  if (CC.screen) { // every change of screen is the turn of a page
    if (CC.screen.flat) CC.turn($('book'), () => CC.screen.draw());
    else CC.turn(K.canvas, () => K.renderer.render(K.scene, K.camera));
    CC.screen.dispose();
  }
  CC.screen = null;
  U.hush(); U.tip(''); U.setTags([]);
  $('caption').classList.remove('on');
  CC.screen = make();
  K.quality.grace = 2; // ignore the hitch of building a screen
}
const go = {
  title: () => swap(() => new CC.Home()),
  map: island => swap(() => new CC.IslandMap(island === undefined ? null : island)),
  scene: (id, done, opt) => swap(() => new CC.StoryBook(id, done, opt)),
  level(n) {
    CC.Save.data.last = n; CC.Save.write();
    swap(() => new CC.Play(n));
  },
  start(n) {
    if (!CC.Save.open(n)) return;
    if (needsWarning()) { warn(() => go.start(n)); return; }
    // a chapter owed from the last win, if the game was closed before it could play
    const owed = n > 0 && CC.Save.level(n - 1).won && S.AFTER[n - 1];
    if (owed && !CC.Save.data.seen.includes(owed)) { go.scene(owed, () => go.start(n)); return; }
    const id = S.BEFORE[n];
    if (id && !CC.Save.data.seen.includes(id)) go.scene(id, () => go.level(n));
    else go.level(n);
  },
  after: n => go.start(n + 1),
  ending(id = 'endPip') { go.scene(id, theEnd); },
};
function theEnd() {
  const open = CC.Save.data.endings.length, wishes = CC.Save.count('wish');
  go.title();
  U.open(`
    <p class="eyebrow">Chomp Chums</p><h2>The end</h2>
    <p class="story">You packed 36 meals, kept ${CC.Save.count('won')} keepsakes and granted ${wishes} last wishes.</p>
    <p class="rule"><b>${open} of 4 endings seen</b>${open < 4 ? 'The last square can be filled another way. Enough last wishes open one more way, and enough spared lives open another.' : 'You have said every goodbye there is.'}</p>
    <div class="row"><button data-do="bag">Keepsakes</button><button class="red grow" data-do="map" autofocus>The islands</button></div>`,
  { bag: () => CC.menus.satchel(), map: () => { U.close(); go.map(); } }, { cancel: () => U.close(), backdrop: true, cls: 'paper' });
}
CC.go = go;
CC.pendingEnding = () => CC.Save.data.endings.find(id => S.SCENES[id] && !CC.Save.data.seen.includes(id));
CC.levelPicture = n => `assets/book/levels/${CC.mild() && n >= 12 ? 'soft/' : ''}${n + 1}.webp`;

/* The landing page is sweet, so the warning has to come before the first dark thing. */
function needsWarning() {
  const d = CC.Save.data;
  return !d.warned && !d.seen.length && !CC.Save.count('won');
}
function warn(then) {
  const choose = gore => () => {
    CC.Save.data.warned = true;
    if (gore) CC.Save.data.set.gore = gore;
    CC.Save.write(); U.close();
    if (then) then();
  };
  U.open(`
    <img class="portrait hero" src="assets/portraits/pip.webp" width="256" height="256" alt="">
    <h2>Before we begin</h2>
    <p class="story">This fairy tale looks innocent, and it gets very dark: blood and gore, mutilation, the deaths of parents and children, betrayal by adults, grief and self-sacrifice. It is meant for players 16 and over.</p>
    <div class="choices">
      <button data-do="full"><b>Tell it as it is</b>All of the gore.</button>
      <button data-do="mild"><b>Tell it gently</b>Petals and softer pictures. The story is just as sad.</button>
    </div>`,
  { full: choose('full'), mild: choose('mild') }, { cancel: () => U.close(), xLabel: 'Not today', cls: 'sweet' });
}

const playing = () => (CC.screen instanceof CC.Play ? CC.screen : null);
const button = (id, f) => {
  $(id).addEventListener('click', e => {
    CC.audio.play.click(); f(e);
    // return the keys to the board after a mouse click
    if (e.detail) e.currentTarget.blur();
  });
};
button('begin', () => {
  const ending = CC.pendingEnding();
  if (ending) go.ending(ending); else go.start(CC.Save.level(35).won ? 0 : CC.Save.next());
});
button('older', () => warn());
button('toMap', () => go.map());
for (const id of ['toBag', 'mapBag']) button(id, () => CC.menus.satchel());
for (const id of ['toSet', 'playSet', 'mapSet']) button(id, () => {
  const p = playing();
  if (p && p.drag) p.up(null, true);
  CC.menus.settings();
});
button('mapBack', () => CC.screen.back && CC.screen.back());
button('quit', () => { const p = playing(); if (p) go.map(p.island); });
button('undo', () => playing() && playing().undo());
button('reset', () => playing() && playing().restart());
button('hint', () => playing() && playing().hint());
button('chop', () => { const p = playing(); if (p && !p.busy) { p.clearGuide(); p.setMode(!p.mode); } });
button('skip', () => { const p = playing(); if (p) p.leave(); });
button('sceneSkip', () => CC.screen.end && CC.screen.end());
$('scenebox').addEventListener('click', () => CC.screen.next && CC.screen.next());
$('book').addEventListener('pointerdown', e => {
  if (U.isOpen) return;
  if (CC.screen.next) CC.screen.next(); else send('down', e);
});
$('scenebox').addEventListener('keyup', e => { if (e.key === ' ') e.preventDefault(); });

const c = K.canvas, send = (name, ...a) => CC.screen && CC.screen[name] && CC.screen[name](...a);
c.addEventListener('pointerdown', e => {
  if (U.isOpen) return;
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  try { c.setPointerCapture(e.pointerId); } catch (err) { /* the pointer has already gone */ }
  send('down', e);
});
c.addEventListener('pointermove', e => send('move', e));
c.addEventListener('pointerup', e => send('up', e, false));
c.addEventListener('pointercancel', e => send('up', e, true));
c.addEventListener('contextmenu', e => e.preventDefault());
// A finger flicking a chum is not a scroll. Left as one, the browser swallows the next tap on a button for most of a second.
c.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
addEventListener('blur', () => send('up', null, true));
document.addEventListener('visibilitychange', () => { if (document.hidden) send('up', null, true); });
addEventListener('keydown', e => {
  if (U.isOpen) return;
  // One press does one thing: it must not also answer a dialog that this press opens.
  if (e.key === 'Escape') e.preventDefault();
  if (e.repeat && ['Enter', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); return; }
  send('keydown', e);
});
let resizing = 0;
addEventListener('resize', () => {
  K.resize();
  clearTimeout(resizing);
  resizing = setTimeout(() => send('resize'), 120);
});
c.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  U.toast('<span>The graphics stopped. Reload the page; your progress is saved.</span>');
});

let last = performance.now();
let behind = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) { last = now; return; }
  const raw = (now - last) / 1000, dt = Math.min(.1, Math.max(0, raw));
  last = now;
  // under a card the scene only needs to tick over, and must not be judged on it
  const covered = U.isOpen && !!CC.screen && !CC.screen.flat;
  if (covered) K.quality.grace = Math.max(K.quality.grace, .5); else { behind = 0; K.quality.sample(Math.min(.5, raw)); }
  if (CC.screen) CC.screen.update(dt);
  CC.gore.update(dt);
  K.view.step(dt);
  U.update(dt);
  if ((!CC.screen || !CC.screen.flat) && (!covered || ++behind < 8 || behind % 5 === 0)) K.renderer.render(K.scene, K.camera);
}

// Canvas text needs the font loaded first.
const faces = ['64px "Lilita One"', '32px Almendra', '32px "Grenze Gotisch"'];
const fonts = document.fonts ? Promise.race([Promise.all(faces.map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 700))]).catch(() => {}) : Promise.resolve();
fonts.then(() => {
  K.quality.choose();
  go.title();
  requestAnimationFrame(frame);
  previewBook();
});
// index.html#storybook lists every chapter without changing the player's progress.
function previewBook() {
  if (location.hash !== '#storybook') return;
  if (!(CC.screen instanceof CC.Home)) go.title();
  const open = () => CC.menus.satchel('story');
  if (needsWarning()) warn(open); else open();
}
addEventListener('hashchange', previewBook);
})();
