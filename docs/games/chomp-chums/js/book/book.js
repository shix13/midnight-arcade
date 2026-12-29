/* The storybook: painted pages that act themselves out. The direction is in shots.js. */
(function () {
'use strict';
const CC = window.CC, U = CC.ui, Au = CC.audio, { $ } = U;
const canvas = $('book'), g = canvas.getContext('2d');
const TAU = Math.PI * 2, rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = u => u * u * (3 - 2 * u);
const ART = window.BOOK_ART;

/* ---------- pictures ---------- */
const cache = new Map();
function picture(kind, id) {
  const key = `${kind}/${id}`;
  let p = cache.get(key);
  if (p) { cache.delete(key); cache.set(key, p); return p; }
  const info = ART[kind][id];
  if (!info) return null;
  p = { img: new Image(), ax: info[0], ay: info[1], w: info[2], h: info[3], ok: false };
  p.done = new Promise(res => { p.img.onload = () => { p.ok = true; picturesDecoded(p).then(res); }; p.img.onerror = () => res(); });
  p.img.src = `assets/book/${key}.webp`;
  cache.set(key, p);
  while (cache.size > 130) cache.delete(cache.keys().next().value);
  return p;
}
// Petals mode leaves out what is left of people.
function softened(id) {
  if (!CC.mild()) return id;
  if (/^(remains|headless|rope)$/.test(id)) return null;
  if (id.startsWith('hand.') || id.startsWith('clasp.')) return 'love';
  const plain = id.replace(/\.[1-3]$/, '').replace(/^packer\./, 'tidy.');
  return ART.cast[plain] ? plain : id;
}
function picturesOf(page) {
  const out = [0, 1, 2].map(i => ['places', `${page.bg}.${i}`]);
  const walk = list => {
    for (const c of list) {
      if (c.maw !== undefined) { for (const part of ['back', 'up', 'low']) out.push(['cast', `maw${c.maw}.${part}`]); walk(c.inside); continue; }
      for (const id of [c.id, c.swap && c.swap[1]]) { const s = id && softened(id); if (s) out.push(['cast', s]); }
    }
  };
  walk(page.cast);
  return out;
}

/* ---------- motion ---------- */
function posed(c, t) {
  const v = { x: c.x, y: c.y, s: c.s, r: c.r || 0, o: c.o === undefined ? 1 : c.o, gap: c.gap || 0 };
  for (const [at, dur, to] of c.k || []) {
    if (t < at) continue;
    const u = dur ? Math.min(1, (t - at) / dur) : 1;
    // teeth speed up as they close; everything else eases
    const e = to.gap === 0 ? u * u : smooth(u);
    for (const key of Object.keys(to)) v[key] = lerp(v[key], to[key], e);
  }
  return v;
}
function idle(kind, t, seed) {
  const p = t + seed, out = { x: 0, y: 0, r: 0, sx: 1, sy: 1, o: 1 };
  if (CC.calm()) return out;
  if (kind === 'breathe') { const b = Math.sin(p * 2.1); out.sy = 1 + b * .014; out.sx = 1 - b * .009; out.r = Math.sin(p * .8) * .008; }
  else if (kind === 'sob') { const b = Math.max(0, Math.sin(p * 9)) * (Math.sin(p * 1.3) > -.4 ? 1 : .2); out.y = -b * 5; out.sy = 1 - b * .03; out.sx = 1 + b * .015; out.r = Math.sin(p * 2) * .015; }
  else if (kind === 'shake') { out.x = Math.sin(p * 47) * 2.6; out.r = Math.sin(p * 39) * .009; }
  else if (kind === 'hop') { const u = (p * 1.5) % 1, h = Math.sin(Math.PI * u); out.y = -h * 34; out.sy = .95 + h * .09; out.sx = 1.03 - h * .06; }
  else if (kind === 'bob') { out.y = Math.sin(t * 1.5) * 11; out.r = Math.sin(t * 1.1) * .025; }
  else if (kind === 'swing') out.r = Math.sin(t * 3.3) * .3;
  else if (kind === 'sway') out.r = Math.sin(p * 1.8) * .07;
  else if (kind === 'float') { out.y = Math.sin(p * 1.4) * 14; out.r = Math.sin(p * .9) * .06; }
  else if (kind === 'beat') { out.sx = out.sy = 1 + Math.pow(Math.max(0, Math.sin(p * 4.2)), 6) * .16; }
  else if (kind === 'flicker') { out.sx = out.sy = 1 + Math.sin(p * 17) * .012; out.o = .93 + Math.sin(p * 23) * .07; }
  return out;
}
const PEOPLE = /^(packer|tidy|pip|mama|papa|bo|bare|grist|bell|hesper|wisp|lull|folk\d)\.|^child$/;

/* ---------- weather ---------- */
const AIR = {
  petals: { n: 34, c: ['#ffc2dc', '#fff0f6', '#ff9fc0'], vx: 38, vy: 48, r: [5, 10], shape: 'petal' },
  leaves: { n: 22, c: ['#d8803a', '#a84a2a', '#f0b050'], vx: 70, vy: 55, r: [6, 11], shape: 'petal' },
  fireflies: { n: 36, c: ['#fff6a0', '#d8ff90'], vx: 6, vy: -9, r: [2, 4], shape: 'glow' },
  rain: { n: 170, c: ['#b8c0e8'], vx: -170, vy: 1100, r: [1, 2], shape: 'streak' },
  dust: { n: 40, c: ['#ffe0b0'], vx: 5, vy: -7, r: [1.2, 2.6], shape: 'glow' },
  stars: { n: 26, c: ['#dfe8ff'], vx: 3, vy: 0, r: [1.5, 3], shape: 'glow' },
  snow: { n: 110, c: ['#ffffff', '#dcecf8'], vx: 22, vy: 90, r: [2, 5], shape: 'dot' },
  blizzard: { n: 260, c: ['#ffffff'], vx: 420, vy: 170, r: [2, 5], shape: 'dot' },
  bubbles: { n: 40, c: ['#dfffb0', '#c8f0ff'], vx: 4, vy: -55, r: [3, 9], shape: 'ring' },
  spores: { n: 46, c: ['#ff9a8a', '#ffd0b0'], vx: 10, vy: -26, r: [1.5, 3.5], shape: 'glow' },
};
const PLACE_SOUND = { village: 'meadow', dusk: 'evening', night: 'night', storm: 'storm', supper: 'fire', sea: 'sea', snow: 'snow', whiteout: 'gale', ice: 'acid', cellar: 'fire', aurora: 'snow', throat: 'throat', stomach: 'acid', heart: 'pulse', dawn: 'meadow', nursery: 'night' };
const SOFT_SOUND = { scream: 'whimper', crunch: 'cloth', squelch: 'cloth', bite: 'slam', snap: 'cloth' };
const CUE_SOUND = { heartbeat: 'heart' };
const picturesDecoded = p => (p.img.decode ? p.img.decode().catch(() => {}) : Promise.resolve());
const ALL_PAGES_BG = id => window.Book.SHOTS[id][0].bg;

class StoryBook {
  constructor(id, done, { preview = false } = {}) {
    Object.assign(this, { id, done, preview, flat: true, def: window.Story.SCENES[id], pages: window.Book.SHOTS[id], i: -1, t: 0, cover: 0, typed: 0, full: '', finished: false, loaded: false });
    this.bits = []; this.air = []; this.flashes = 0; this.flashColor = '#fff'; this.shake = 0; this.eaten = new Set(); this.via = null;
    this.before = document.createElement('canvas');
    CC.gore.clear();
    U.hud('story');
    $('scenetitle').textContent = this.def.title;
    $('scenebox').className = 'cover';
    $('speaker').textContent = ''; $('words').textContent = '';
    this.resize();
    // the first two pages hold the cover open; the rest load behind it
    const load = list => Promise.all(list.flatMap(picturesOf).map(([k, n]) => picture(k, n)).filter(Boolean).map(p => p.done));
    load(this.pages.slice(0, 2)).then(() => { this.loaded = true; if (!this.finished) load(this.pages.slice(2)); });
    Au.music(this.pages[0].music || 'title');
    Au.ambience(PLACE_SOUND[ALL_PAGES_BG(id)]);
    Au.mood(0);
    Au.sfx(id === 'prologue' ? 'cover' : 'chime');
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, CC.kit.quality.level ? 1.6 : 1);
    const W = innerWidth, H = innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    this.dpr = dpr; this.W = W; this.H = H;
    const tall = W / H < .9, short = H < 520, pad = tall ? 10 : short ? 8 : 18;
    const head = short ? 8 : 58, caption = tall ? Math.max(176, H * .3) : short ? 92 : clamp(H * .2, 128, 190);
    const roomH = Math.max(120, H - head - caption - pad * 2);
    let pw, ph;
    if (tall) { pw = W - pad * 2; ph = Math.min(roomH, pw * 1.12); }
    else { ph = roomH; pw = Math.min(W - pad * 2, ph * 1.86); }
    this.pic = { x: (W - pw) / 2, y: head + pad + (tall ? (roomH - ph) * .35 : 0), w: pw, h: ph };
    const asp = pw / ph;
    this.base = asp >= 1.6 ? pw / 1600 : ph / 1000;
    this.squeeze = Math.min(1, pw / this.base / 1420);      // pull the actors together on narrow screens
    this.midY = asp > 1.7 ? 572 : asp > 1.5 ? 540 : 500;
    this.mawFit = asp > 1.6 ? .86 : asp < 1.2 ? .92 : 1;
    const P = this.pic, top = P.y + ph + (tall ? 16 : short ? 4 : 8), box = $('scenebox').style;
    box.top = top + 'px'; box.bottom = (short ? 6 : 12) + 'px'; box.width = Math.min(W - 20, Math.max(pw, Math.min(640, W - 20))) + 'px';
    this.deckle = deckle(P);
    this.paper = null;
  }

  /* ---------- turning pages ---------- */
  next() {
    if (this.finished) return;
    if (this.i < 0) { if (this.loaded) this.show(0); return; }
    if (this.typed < this.full.length) { this.typed = this.full.length; this.reveal(); return; }
    if (this.i + 1 >= this.pages.length) { this.end(); return; }
    this.show(this.i + 1);
  }
  show(i) {
    const page = this.pages[i], prev = this.i < 0 ? null : this.pages[this.i];
    let via = !prev ? 'turn' : page.via || (prev.bg === page.bg ? 'fade' : 'turn');
    if (CC.calm() && via !== 'cut') via = 'fade';
    if (via !== 'cut') {
      this.draw();
      this.before.width = canvas.width; this.before.height = canvas.height;
      this.before.getContext('2d').drawImage(canvas, 0, 0);
      this.via = { kind: via, t: 0, dur: via === 'turn' ? .95 : via === 'white' ? 1.5 : .7 };
      if (via === 'turn') Au.play.page();
    } else this.via = null;
    this.i = i; this.t = 0; this.fired = new Set(); this.eaten.clear(); this.bits.length = 0; this.shake = 0;
    if (via !== 'cut' && via !== 'white') $('lens').textContent = '';
    this.air = [];
    const A = AIR[page.air];
    if (A) for (let k = 0; k < A.n; k++) this.air.push({ x: rnd(1680, -80), y: rnd(1050, -50), r: rnd(A.r[1], A.r[0]), c: A.c[k % A.c.length], p: rnd(TAU), v: rnd(1.3, .7) });
    for (let k = i; k >= 0; k--) if (this.pages[k].music) { Au.music(this.pages[k].music); break; }
    Au.ambience(PLACE_SOUND[page.bg]);

    const [who, text] = this.def.beats[i] || ['', ''];
    this.full = text; this.typed = 0; this.who = who;
    $('scenebox').className = (who ? 'spoken' : 'narrator') + (i === 0 ? ' first' : '') + (who === 'The Maw' ? ' maw' : '');
    $('speaker').textContent = who;
    const box = $('words');
    box.textContent = '';
    let at = 0;
    this.wordEls = text.split(' ').map((word, k, all) => {
      const el = document.createElement('span');
      if (i === 0 && !who && k === 0) { // illuminated first letter
        const cap = document.createElement('em');
        cap.textContent = word[0];
        el.append(cap, word.slice(1));
      } else el.textContent = word;
      box.append(el, k < all.length - 1 ? ' ' : '');
      const start = at; at += word.length + 1;
      return { el, start };
    });
    this.reveal();
  }
  reveal() { for (const w of this.wordEls || []) w.el.classList.toggle('on', w.start < this.typed); }
  end() {
    if (this.finished) return;
    this.finished = true;
    if (!this.preview) CC.Save.see(this.id);
    this.done();
  }
  down() { this.next(); }
  keydown(e) {
    const b = e.target.closest && e.target.closest('button');
    if (b && b.id !== 'scenebox' && (e.key === 'Enter' || e.key === ' ')) return; // that button's own press
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); this.next(); }
    else if (e.key === 'Escape') this.end();
  }

  /* ---------- cues ---------- */
  cues(page) {
    const t = this.t;
    (page.snd || []).forEach(([at, name, vol], k) => {
      if (t < at || this.fired.has('s' + k)) return;
      this.fired.add('s' + k);
      let n = CUE_SOUND[name] || name;
      if (CC.mild() && SOFT_SOUND[n]) n = SOFT_SOUND[n];
      Au.sfx(n, vol || 1);
    });
    (page.cue || []).forEach((c, k) => {
      if (t < c[0] || this.fired.has('c' + k)) return;
      this.fired.add('c' + k);
      this.effect(...c.slice(1));
    });
  }
  effect(name, a, b, n) {
    const calm = CC.calm(), mild = CC.mild();
    const add = (kind, x, y, speed, r, c, up = 0) => {
      const ang = rnd(TAU), v = rnd(speed, speed * .2);
      this.bits.push({ kind, x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - up, r, c, life: rnd(2.6, 1.5), a: rnd(TAU) });
    };
    const red = () => (mild ? ['#ffb7cf', '#ff8fb3', '#ffe0ea'] : ['#c8102f', '#8d0c26', '#e8304a'])[Math.floor(rnd(3))];
    if (name === 'shake') { if (!calm) this.shake = Math.max(this.shake, a); }
    else if (name === 'lightning') { if (!calm) { this.flashes = .45; this.flashColor = '#d8d0ff'; } }
    else if (name === 'lens') CC.gore.lens(7);
    else if (name === 'blood') { for (let i = 0; i < (mild ? n / 2 : n); i++) add(mild ? 'petal' : 'drop', a + rnd(160, -160), b + rnd(20, -20), 620, rnd(15, 4), red(), 300); }
    else if (name === 'water') { for (let i = 0; i < 70; i++) add('drop', a + rnd(260, -260), b, 420, rnd(12, 4), Math.random() < .5 ? '#a8c8f0' : '#e8f4ff', 420); }
    else if (name === 'drip') add(mild ? 'petal' : 'drop', a, b, 5, 8, red());
    else if (name === 'burst') {
      if (!calm) { this.flashes = .8; this.flashColor = '#fff0e0'; }
      for (let i = 0; i < 200; i++) add(mild ? 'petal' : i % 9 === 0 ? 'bone' : i % 11 === 0 ? 'eye' : 'drop', a + rnd(90, -90), b + rnd(90, -90), 1050, rnd(26, 6), red(), 280);
    }
  }

  update(dt) {
    this.t += dt;
    if (this.i < 0) {
      this.cover += dt;
      if (this.loaded && this.cover > (this.id === 'prologue' ? 4.4 : 3.4)) this.show(0);
      this.draw(); return;
    }
    const page = this.pages[this.i];
    if (this.via) { this.via.t += dt; if (this.via.t >= this.via.dur) this.via = null; }
    if (this.typed < this.full.length) {
      const was = Math.floor(this.typed / 5);
      this.typed = Math.min(this.full.length, this.typed + dt * (CC.calm() ? 999 : this.who ? 30 : 36));
      this.reveal();
      if (this.who && this.who !== 'The Maw' && Math.floor(this.typed / 5) !== was) Au.play.talk(CC.cast.pitch(this.who));
    }
    this.cues(page);
    this.shake = Math.max(0, this.shake - dt * 1.8);
    this.flashes = Math.max(0, this.flashes - dt * 1.5);
    for (const b of this.bits) {
      b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += dt * 4;
      b.vy += dt * (b.kind === 'petal' ? 160 : 950);
      if (b.kind === 'petal') { b.vx *= .98; b.vy *= .98; }
    }
    this.bits = this.bits.filter(b => b.life > 0 && b.y < 1300);
    const A = AIR[page.air];
    if (A && !CC.calm()) for (const p of this.air) {
      p.p += dt; p.x += (A.vx * p.v + Math.sin(p.p * 1.7) * 22) * dt; p.y += A.vy * p.v * dt;
      if (p.y > 1060) p.y -= 1120; else if (p.y < -60) p.y += 1120;
      if (p.x > 1700) p.x -= 1800; else if (p.x < -100) p.x += 1800;
    }
    this.draw();
  }

  /* ---------- drawing ---------- */
  draw() {
    const { W, H, dpr } = this;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!this.paper) this.paper = paper(W, H);
    g.drawImage(this.paper, 0, 0, W, H);
    if (this.i < 0) this.drawCover(); else this.drawPage(this.pages[this.i]);
    if (this.via && this.before.width) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      const u = this.via.t / this.via.dur, w = canvas.width, h = canvas.height;
      if (this.via.kind === 'turn') CC.curl(g, this.before, u, w, h);
      else if (this.via.kind === 'white') {
        if (u < .12) g.drawImage(this.before, 0, 0, w, h);
        g.globalAlpha = clamp(u < .12 ? u / .12 : 1 - (u - .12) / .88, 0, 1) * (CC.calm() ? .3 : 1);
        g.fillStyle = '#fff4e8'; g.fillRect(0, 0, w, h);
      } else { g.globalAlpha = clamp(1 - smooth(u), 0, 1); g.drawImage(this.before, 0, 0, w, h); }
      g.globalAlpha = 1;
    }
  }
  camera(page) {
    const [from, to, dur, fx = 800, fy = 500] = page.cam || [1, 1, 1];
    const z = CC.calm() ? 1 : lerp(from, to, smooth(clamp(this.t / dur, 0, 1)));
    const j = this.shake * 22;
    // zoom from the ground up, so nobody's feet leave the page
    return { z, fx: 800 + (fx - 800) * this.squeeze, fy: fy < 500 ? fy : Math.max(fy, 800), sx: j ? rnd(j, -j) : 0, sy: j ? rnd(j, -j) : 0 };
  }
  world(cam, depth) {
    const P = this.pic, k = this.dpr, b = this.base, z = 1 + (cam.z - 1) * depth + (cam.sx || cam.sy ? .02 : 0);
    g.setTransform(k, 0, 0, k, 0, 0);
    g.translate(P.x + P.w / 2 + cam.sx * depth * b, P.y + P.h / 2 + cam.sy * depth * b);
    g.scale(b, b);
    g.translate(cam.fx - 800, cam.fy - this.midY);
    g.scale(z, z);
    g.translate(-cam.fx, -cam.fy);
  }
  place(page, layer) {
    const p = picture('places', `${page.bg}.${layer}`);
    if (p && p.ok) g.drawImage(p.img, -80 - p.ax, -50 - p.ay);
  }
  drawPage(page) {
    const P = this.pic, cam = this.camera(page);
    g.save();
    g.clip(this.deckle);
    g.fillStyle = '#241028'; g.fillRect(P.x - 10, P.y - 10, P.w + 20, P.h + 20);
    this.world(cam, .45); this.place(page, 0);
    this.world(cam, .8); this.place(page, 1);
    this.world(cam, 1);
    page.cast.forEach((c, k) => this.actor(c, k));
    this.drawBits();
    this.world(cam, 1.3); this.place(page, 2);
    this.world(cam, 1.1); this.drawAir(page);
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (page.tint) { g.fillStyle = page.tint; g.globalAlpha = .3; g.fillRect(P.x, P.y, P.w, P.h); g.globalAlpha = 1; }
    const v = g.createRadialGradient(P.x + P.w / 2, P.y + P.h / 2, Math.min(P.w, P.h) * .35, P.x + P.w / 2, P.y + P.h / 2, Math.hypot(P.w, P.h) * .58);
    v.addColorStop(0, 'rgba(30,8,30,0)'); v.addColorStop(1, 'rgba(30,8,30,.5)');
    g.fillStyle = v; g.fillRect(P.x - 4, P.y - 4, P.w + 8, P.h + 8);
    if (this.flashes) { g.globalAlpha = Math.min(.7, this.flashes); g.fillStyle = this.flashColor; g.fillRect(P.x - 4, P.y - 4, P.w + 8, P.h + 8); g.globalAlpha = 1; }
    g.restore();
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.strokeStyle = 'rgba(70,32,30,.6)'; g.lineWidth = 2; g.stroke(this.deckle);
    flourishes(P);
  }
  blit(p, x, y, s, r, sx, sy, o, flip) {
    if (!p || !p.ok || o <= .005) return;
    g.save();
    g.globalAlpha = Math.min(1, o);
    g.translate(x, y); g.rotate(r); g.scale((flip ? -s : s) * sx, s * sy);
    g.drawImage(p.img, -p.ax, -p.ay);
    g.restore();
  }
  victim(q, k, dx, x) { this.actor(q, k, x, dx); }
  actor(c, k, mawX = null, dx = 0) {
    if (c.maw !== undefined) { this.maw(c, k); return; }
    const t = this.t, v = posed(c, t), swapped = c.swap && t >= c.swap[0];
    const id = softened(swapped ? c.swap[1] : c.id);
    if (!id || this.eaten.has(c)) return;
    const m = idle(c.do || (PEOPLE.test(id) ? 'breathe' : 'none'), t, k * 1.7);
    let pop = 1;
    if (swapped && !CC.calm()) { const u = (t - c.swap[0]) / .35; if (u < 1) pop = 1 + Math.sin(u * Math.PI) * .08; }
    const x = mawX === null ? 800 + (v.x - 800) * this.squeeze : mawX + (v.x + dx - mawX) * this.squeeze;
    this.blit(picture('cast', id), x + m.x, v.y + m.y, v.s, v.r + m.r, m.sx, m.sy * pop, v.o * m.o, c.flip);
  }
  maw(c, k) {
    const v = posed(c, this.t), s = v.s * this.mawFit, gap = Math.max(0, v.gap), x = 800 + (v.x - 800) * this.squeeze;
    const m = idle(c.do || 'breathe', this.t * .7, k), part = name => picture('cast', `maw${c.maw}.${name}`);
    if (gap > 6) this.blit(part('back'), x, v.y - gap * .2 * s, s, v.r, 1, (gap + 120) / 500, 1);
    c.inside.forEach((q, j) => {
      if (q.eat && gap < 40 && this.t > .1) this.eaten.add(q);
      if (!this.eaten.has(q)) this.victim(q, k * 10 + j, x - c.x, x);
    });
    this.blit(part('low'), x, v.y + gap * .3 * s, s, v.r * .4, 1, 1, 1);
    this.blit(part('up'), x, v.y - gap * .7 * s + (gap ? m.r * 300 : 0), s, v.r + m.r * .5, 1, 1, 1);
  }
  drawBits() {
    for (const b of this.bits) {
      g.globalAlpha = Math.min(1, b.life * 2); g.fillStyle = b.c;
      g.beginPath();
      if (b.kind === 'petal') g.ellipse(b.x, b.y, b.r * 1.2, b.r * .55, b.a, 0, TAU);
      else if (b.kind === 'bone') { g.fillStyle = '#efdcb4'; g.ellipse(b.x, b.y, b.r * 2, b.r * .4, b.a, 0, TAU); }
      else if (b.kind === 'eye') { g.fillStyle = '#fffaf2'; g.arc(b.x, b.y, b.r, 0, TAU); }
      else g.ellipse(b.x, b.y, b.r * (1 + Math.min(1.4, Math.hypot(b.vx, b.vy) / 700)), b.r * .8, Math.atan2(b.vy, b.vx), 0, TAU);
      g.fill();
      if (b.kind === 'eye') { g.fillStyle = '#2b0b22'; g.beginPath(); g.arc(b.x + 2, b.y, b.r * .4, 0, TAU); g.fill(); }
    }
    g.globalAlpha = 1;
  }
  drawAir(page) {
    const A = AIR[page.air];
    if (!A) return;
    for (const p of this.air) {
      g.fillStyle = g.strokeStyle = p.c;
      g.beginPath();
      if (A.shape === 'streak') { g.globalAlpha = .4; g.lineWidth = p.r; g.moveTo(p.x, p.y); g.lineTo(p.x + A.vx * .022, p.y + A.vy * .022); g.stroke(); }
      else if (A.shape === 'ring') { g.globalAlpha = .6; g.lineWidth = 2; g.arc(p.x, p.y, p.r, 0, TAU); g.stroke(); }
      else if (A.shape === 'petal') { g.globalAlpha = .9; g.ellipse(p.x, p.y, p.r, p.r * .5, p.p * 2, 0, TAU); g.fill(); }
      else if (A.shape === 'glow') {
        const a = .5 + Math.sin(p.p * 2.4) * .5;
        g.globalAlpha = a * .2; g.arc(p.x, p.y, p.r * 3.4, 0, TAU); g.fill();
        g.globalAlpha = a; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill();
      } else { g.globalAlpha = .85; g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); }
    }
    g.globalAlpha = 1;
  }

  drawCover() {
    const { W, H } = this, first = this.id === 'prologue', t = this.cover;
    // the title page
    const cx = W / 2, u = Math.min(W, H * 1.15), line = (text, y, size, font, col) => {
      g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `${size}px ${font}`;
      const w = g.measureText(text).width;
      if (w > W - 40) g.font = `${(size * (W - 40)) / w}px ${font}`;
      g.fillText(text, cx, y);
    };
    const r = Math.min(W * .3, H * .215), cy = H * .36, p = picture('places', `${this.pages[0].bg}.0`), mid = picture('places', `${this.pages[0].bg}.1`);
    g.save();
    g.beginPath(); g.ellipse(cx, cy, r * 1.35, r, 0, 0, TAU); g.clip();
    g.fillStyle = '#cdb48c'; g.fillRect(cx - r * 1.4, cy - r, r * 2.8, r * 2);
    g.translate(cx, cy); g.scale((r * 2.7) / 1760 * 1.12, (r * 2.7) / 1760 * 1.12); g.translate(-880, -590);
    for (const q of [p, mid]) if (q && q.ok) g.drawImage(q.img, -q.ax, -q.ay);
    g.restore();
    g.strokeStyle = '#8a5a3a'; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy, r * 1.35, r, 0, 0, TAU); g.stroke();
    g.lineWidth = 1; g.beginPath(); g.ellipse(cx, cy, r * 1.35 + 8, r + 8, 0, 0, TAU); g.stroke();
    line(this.def.chapter, cy + r + H * .09, Math.max(19, u * .036), 'Almendra, serif', '#8a5a3a');
    line(this.def.title, cy + r + H * .18, Math.max(38, u * .1), '"Grenze Gotisch", serif', '#4a1430');
    if (!first) return;
    // the front cover swings open on the prologue
    const open = smooth(clamp((t - 1.7) / 1.4, 0, 1)), sx = Math.cos(open * Math.PI / 2);
    if (sx <= .002 || CC.calm()) return;
    g.save();
    g.transform(sx, open * -.06, 0, 1, 0, 0);
    const c = g.createLinearGradient(0, 0, W, H);
    c.addColorStop(0, '#4a1428'); c.addColorStop(.5, '#6a2036'); c.addColorStop(1, '#2c0a1c');
    g.fillStyle = c; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#d8a850'; g.lineWidth = 3;
    const m = Math.min(W, H) * .05;
    g.strokeRect(m, m, W - m * 2, H - m * 2); g.lineWidth = 1; g.strokeRect(m + 9, m + 9, W - m * 2 - 18, H - m * 2 - 18);
    flourishes({ x: m + 22, y: m + 22, w: W - m * 2 - 44, h: H - m * 2 - 44 }, '#d8a850', 1.5);
    line('The Tale of the', H * .34, Math.max(22, u * .05), 'Almendra, serif', '#e8c278');
    line('Chomp Chums', H * .47, Math.max(46, u * .13), '"Grenze Gotisch", serif', '#f2cf80');
    line('to be read aloud, holding someone’s hand', H * .6, Math.max(14, u * .025), 'Almendra, serif', '#c89858');
    g.fillStyle = `rgba(0,0,0,${open * .4})`; g.fillRect(0, 0, W, H);
    g.restore();
  }
  dispose() {
    this.finished = true;
    CC.gore.clear();
    cache.clear(); // a chapter's paintings are large; gameplay needs none of them
    Au.ambience(null); Au.mood(0);
  }
}

/* ---------- paper ---------- */
function paper(W, H) {
  const c = document.createElement('canvas');
  c.width = Math.round(W); c.height = Math.round(H);
  const p = c.getContext('2d');
  const base = p.createRadialGradient(W / 2, H * .45, 10, W / 2, H * .45, Math.hypot(W, H) * .62);
  base.addColorStop(0, '#f8eacb'); base.addColorStop(.75, '#e9d2a8'); base.addColorStop(1, '#b99570');
  p.fillStyle = base; p.fillRect(0, 0, W, H);
  for (let i = 0; i < (W * H) / 420; i++) {
    p.fillStyle = i % 2 ? 'rgba(120,80,50,.09)' : 'rgba(255,250,230,.14)';
    p.fillRect(rnd(W), rnd(H), rnd(3, 1), rnd(2, 1));
  }
  for (let i = 0; i < 7; i++) {
    p.fillStyle = 'rgba(140,90,50,.035)';
    p.beginPath(); p.ellipse(rnd(W), rnd(H), rnd(120, 30), rnd(80, 20), rnd(3), 0, TAU); p.fill();
  }
  return c;
}
function deckle({ x, y, w, h }) {
  const path = new Path2D(), pts = [], wob = () => rnd(2.2, -2.2), step = 22;
  for (let i = 0; i < w; i += step) pts.push([x + i, y + wob()]);
  for (let i = 0; i < h; i += step) pts.push([x + w + wob(), y + i]);
  for (let i = w; i > 0; i -= step) pts.push([x + i, y + h + wob()]);
  for (let i = h; i > 0; i -= step) pts.push([x + wob(), y + i]);
  pts.forEach(([a, b], i) => (i ? path.lineTo(a, b) : path.moveTo(a, b)));
  path.closePath();
  return path;
}
function flourishes({ x, y, w, h }, col = 'rgba(255,226,160,.8)', k = 1) {
  g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 1.6 * k; g.lineCap = 'round';
  const s = clamp(Math.min(w, h) * .07, 18, 46) * k;
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    g.save(); g.translate(cx + dx * 10, cy + dy * 10); g.scale(dx, dy);
    g.beginPath();
    g.moveTo(0, s * 1.5); g.bezierCurveTo(0, s * .4, s * .4, 0, s * 1.5, 0);
    g.moveTo(s * .12, s * .8); g.bezierCurveTo(s * .7, s * .9, s * .75, s * .35, s * .42, s * .42);
    g.moveTo(s * .8, s * .12); g.bezierCurveTo(s * .9, s * .7, s * .35, s * .75, s * .42, s * .42);
    g.stroke();
    g.beginPath(); g.arc(s * .16, s * .16, 2.6 * k, 0, TAU); g.fill();
    g.restore();
  }
}

StoryBook.cached = () => cache.size;
CC.StoryBook = StoryBook;
})();
