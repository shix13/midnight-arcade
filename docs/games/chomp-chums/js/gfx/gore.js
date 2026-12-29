/* Blood, organs, guts, hearts and souls. Mild mode turns all of it into petals. */
(function () {
'use strict';
const CC = window.CC, K = CC.kit, T = K.T;
const { GEO, mesh, ball, shape, mat, paint, share, rnd, pick, lerp, clamp, ease } = K;
const RED = '#b00a26', PETALS = ['#ffb7cf', '#ff8fb3', '#ffe0ea'];
const tint = c => (CC.mild() ? pick(PETALS) : c);

/* stains on the floor */
const SPLATS = [0, 1, 2, 3].map(() => share(K.texture(256, 256, g => {
  g.fillStyle = '#fff';
  const blob = (x, y, r) => {
    g.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * 6.2832, q = r * (1 + .16 * Math.sin(a * 3 + x) + .1 * Math.sin(a * 7 + y));
      g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    g.fill();
  };
  blob(128, 128, 50);
  for (let i = 0; i < 15; i++) { const a = rnd(6.28), d = rnd(112, 52); blob(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, rnd(14, 3)); }
})));
const PER = 110, M = new T.Matrix4(), V = new T.Vector3(), S = new T.Vector3(), Q = new T.Quaternion(), C = new T.Color(), UP = new T.Vector3(0, 1, 0), ZERO = new T.Matrix4().makeScale(0, 0, 0);
const flat = share(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
const stains = SPLATS.map((map, i) => {
  const m = new T.InstancedMesh(flat, new T.MeshStandardMaterial({ map, transparent: true, opacity: .92, depthWrite: false, roughness: .15, polygonOffset: true, polygonOffsetFactor: -2 - i }), PER);
  m.receiveShadow = true; m.frustumCulled = false; m.renderOrder = 1;
  for (let j = 0; j < PER; j++) { m.setMatrixAt(j, ZERO); m.setColorAt(j, C.set(RED)); }
  K.scene.add(m);
  return { m, info: new Array(PER).fill(null) };
});
let sn = 0;
function splat(x, z, size, y = .012, color = RED, rate = 16) {
  if (CC.mild()) size *= .4;
  const i = sn % 4, j = Math.floor(sn / 4) % PER, s = stains[i];
  s.info[j] = { x, y: y + (sn % 160) * .00012, z, to: size, now: size * .3, a: rnd(6.28), rate };
  s.m.setColorAt(j, C.set(tint(color))); s.m.instanceColor.needsUpdate = true;
  sn++;
}
const pool = (x, z, size) => { if (!CC.mild()) splat(x, z, size, .014, '#850718', .5); };

/* droplets */
const NP = 520, drops = new T.InstancedMesh(share(new T.SphereGeometry(1, 8, 6)), mat('#ffffff', { roughness: .15 }), NP);
const dr = Array.from({ length: NP }, () => ({ on: false }));
let dn = 0;
drops.frustumCulled = false;
for (let i = 0; i < NP; i++) { drops.setMatrixAt(i, ZERO); drops.setColorAt(i, C.set(RED)); }
K.scene.add(drops);
function spray(x, y, z, n, speed = 4, color = '#c8102f', up = 5, stain = true) {
  const bleed = color === '#c8102f' || color === RED;
  if (bleed && CC.mild()) n = Math.ceil(n * .35);
  for (let i = 0; i < n; i++) {
    const a = rnd(6.28), q = rnd(speed), c = bleed ? tint(color) : color;
    Object.assign(dr[dn], { on: true, x, y, z, vx: Math.cos(a) * q, vz: Math.sin(a) * q, vy: rnd(up, up * .3), r: rnd(.13, .04), c, stain: stain && bleed });
    drops.setColorAt(dn, C.set(c));
    dn = (dn + 1) % NP;
  }
  drops.instanceColor.needsUpdate = true;
}
const tear = (x, y, z) => spray(x, y, z, 1, 1.4, '#6fd3ff', 3.2, false);

/* pieces that bounce */
const gibs = [];
let dead = null;
const deadFace = () => dead || (dead = share(K.texture(256, 256, g => CC.faces.draw(g, 'dead', { wound: 7 }))));
const FLESH = () => paint('#ff6b7d', { roughness: .25 }), BLOOD = () => paint('#c20a2c', { roughness: .12 }), BONE = () => paint('#fff3d6', { roughness: .35 });
const PART = {
  eye(g, R) {
    ball(g, paint('#fffaf2', { roughness: .1 }), 0, 0, 0, R);
    ball(g, paint(pick(['#2f9be8', '#5bbf3a', '#a8622a'])), 0, R * .5, 0, R * .6, R * .56, R * .6);
    ball(g, paint('#1c0716'), 0, R * .72, 0, R * .34, R * .36, R * .34);
    ball(g, BLOOD(), .03, -R * 1.1, .02, .05, .12, .05);
  },
  tooth(g, R) { ball(g, paint('#fffbef', { roughness: .2 }), 0, 0, 0, R, R * 1.5, R * .9); },
  meat(g, R) { ball(g, FLESH(), 0, 0, 0, R * 1.2, R * .8, R); ball(g, BLOOD(), .06, .05, 0, R * .8, R * .5, R * .8); },
  bone(g) { shape(GEO.cyl, g, BONE(), 0, 0, 0, .05, .5, .05, 0, 0, Math.PI / 2); for (const a of [-1, 1]) for (const b of [-1, 1]) ball(g, BONE(), a * .26, 0, b * .05, .075); },
  heart(g, R) {
    const red = paint('#a5122c', { roughness: .12 });
    ball(g, red, -R * .4, .03, 0, R * .8); ball(g, red, R * .4, .03, 0, R * .74); ball(g, red, 0, -.04, R * .4, R * .8);
    shape(GEO.cyl, g, paint('#5f0b20'), .02, .14, -R * .4, .06, .22, .06);
  },
  brain(g, R) { for (let i = 0; i < 7; i++) ball(g, paint('#f2a9b8', { roughness: .15 }), Math.cos(i) * R * .6, i % 2 ? .05 : 0, Math.sin(i * 1.9) * R * .6, R * .6); },
  lung(g, R) { for (const s of [-1, 1]) ball(g, paint('#b84a68', { roughness: .2 }), s * R * .6, 0, 0, R * .6, R * .7, R * 1.2); shape(GEO.cyl, g, BONE(), 0, .05, -R, .04, .3, .04, Math.PI / 2); },
  liver(g, R) { ball(g, paint('#5f0b20', { roughness: .1 }), 0, 0, 0, R * 1.6, R * .6, R); },
  hand(g, R, col) {
    const skin = paint(col || '#ff8fb3');
    ball(g, skin, 0, 0, 0, R);
    for (let i = 0; i < 3; i++) ball(g, skin, (i - 1) * .12, .02, -R, .06, .06, .13);
    ball(g, skin, R * .9, 0, 0, .07);
    shape(GEO.cyl, g, skin, 0, 0, R + .12, .08, .32, .08, Math.PI / 2); ball(g, BLOOD(), 0, 0, R + .3, .11, .1, .06);
  },
  skull(g, R) {
    ball(g, BONE(), 0, .04, 0, R); shape(GEO.box, g, BONE(), 0, -.06, R * .6, .24, .13, .14);
    for (const s of [-1, 1]) ball(g, paint('#2a0610'), s * .09, .09, R * .82, .075);
  },
  spine(g) { for (let i = 0; i < 6; i++) { const z = (i - 2.5) * .14; ball(g, BONE(), 0, 0, z, .08); shape(GEO.box, g, BONE(), 0, .03, z, .3, .04, .05); } ball(g, BLOOD(), 0, 0, .46, .1); },
  face(g, R, col) {
    mesh(K.slab(K.rounded(K.rect(-.4, -.4, .4, .4), .14), .3, .06), paint(col || '#ff8fb3'), g, 0, -.12, 0);
    const f = mesh(GEO.plane, new T.MeshBasicMaterial({ map: deadFace(), transparent: true, depthWrite: false }), g, 0, .2, 0, false);
    f.rotation.x = -Math.PI / 2; f.scale.setScalar(.85);
    ball(g, BLOOD(), .3, .1, .3, .16, .1, .14);
  },
};
// What each level of gore may throw.
const LOOT = [['eye', 'meat', 'tooth'], ['meat', 'eye', 'bone'], ['meat', 'bone', 'hand', 'eye'], ['heart', 'bone', 'meat', 'hand'], ['heart', 'lung', 'hand', 'liver', 'bone'],
  ['brain', 'heart', 'lung', 'hand', 'skull'], ['spine', 'brain', 'skull', 'heart', 'hand', 'liver'], ['spine', 'skull', 'brain', 'face', 'hand', 'lung'], ['face', 'spine', 'brain', 'skull', 'heart', 'hand', 'lung']];
const loot = tier => pick(LOOT[clamp(tier, 0, 8)]);
const arena = { w: 3, h: 3, x: 0, z: 0 }; // the monster, for bouncing off
function gib(kind, x, y, z, speed = 3.5, col) {
  if (CC.mild() && kind !== 'tooth') { spray(x, y, z, 5, speed, pick(PETALS), 5, false); return null; }
  const g = new T.Group(), a = rnd(6.28), q = rnd(speed, speed * .4);
  const R = { eye: .21, tooth: .14, heart: .22, brain: .22, lung: .22, skull: .25, hand: .17, face: .22 }[kind] || .15;
  PART[kind](g, R, col);
  Object.assign(g.userData, { kind, R, v: new T.Vector3(Math.cos(a) * q, rnd(6.5, 3.5), Math.sin(a) * q), t: rnd(3) });
  g.position.set(x, y, z);
  g.rotation.set(rnd(6), rnd(6), 0);
  K.scene.add(g); gibs.push(g);
  while (gibs.length > (K.quality.level ? 54 : 30)) K.dispose(gibs.shift());
  return g;
}
const AX = new T.Vector3();
function stepGibs(dt) {
  const W = arena.w / 2 + 1.25, H = arena.h / 2 + 1.4, calm = CC.calm();
  for (const g of gibs) {
    const { v, R, kind } = g.userData, p = g.position, t = (g.userData.t += dt);
    if (!calm && kind === 'heart') g.scale.setScalar(1 + Math.max(0, Math.sin(t * 9)) * .22);
    if (v.lengthSq() < .004 && p.y <= R + .01) {
      if (!calm && kind === 'hand' && Math.sin(t * 1.7) > .75) g.rotation.y += Math.sin(t * 38) * .09; // twitch
      continue;
    }
    v.y -= 17 * dt; p.addScaledVector(v, dt);
    if (p.y < R) { if (v.y < -2.2) splat(p.x, p.z, rnd(.7, .35)); p.y = R; v.y = v.y < -1 ? -v.y * .5 : 0; v.x *= .8; v.z *= .8; }
    if (p.y <= R + .02) {
      const d = Math.exp(-dt * 2.2); v.x *= d; v.z *= d;
      if (kind === 'face' || kind === 'skull' || kind === 'hand' || kind === 'spine') { g.rotation.x = lerp(g.rotation.x, 0, ease(8, dt)); g.rotation.z = lerp(g.rotation.z, 0, ease(8, dt)); }
    }
    const dx = p.x - arena.x, dz = p.z - arena.z;
    if (p.y < 1.1 && Math.abs(dx) < W && Math.abs(dz) < H) {
      if (W - Math.abs(dx) < H - Math.abs(dz)) { p.x = arena.x + Math.sign(dx) * W; v.x = Math.sign(dx) * Math.abs(v.x) * .7; }
      else { p.z = arena.z + Math.sign(dz) * H; v.z = Math.sign(dz) * Math.abs(v.z) * .7; }
    }
    const speedNow = Math.hypot(v.x, v.z);
    if (speedNow > .02) g.rotateOnWorldAxis(AX.set(v.z / speedNow, 0, -v.x / speedNow), (speedNow * dt) / R);
  }
}

/* guts: a wobbly rope of sausages */
const ropes = [];
class Gut {
  constructor(a, b, { n = 16, life = 0, seg = .17, r = .115, link = 0 } = {}) {
    Object.assign(this, { a, b, n, life, seg, r, link, t: 0, dead: 0, clock: 0, cutAt: 0, slurp: false });
    this.m = new T.InstancedMesh(GEO.small, paint(CC.mild() ? '#ffd0de' : '#ff8ea0', { roughness: .18 }), n);
    this.m.castShadow = true; this.m.frustumCulled = false;
    K.scene.add(this.m);
    const A = new T.Vector3(...a()), B = b ? new T.Vector3(...b()) : A.clone().add(new T.Vector3(0, 0, .5));
    this.p = Array.from({ length: n }, (_, i) => { const v = A.clone().lerp(B, i / (n - 1)); return { v, o: v.clone() }; });
    this.draw();
    ropes.push(this);
  }
  snap() { this.a = this.b = null; this.dead = .001; }
  sim() {
    const { p, n } = this, A = this.a && this.a(), B = this.b && this.b();
    let seg = this.seg;
    if (A && B) seg = Math.max(this.link ? .05 : .09, (Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) * 1.12) / (n - 1));
    for (const { v, o } of p) {
      const x = v.x, y = v.y, z = v.z, d = v.y <= this.r + .02 ? .72 : .97;
      v.x += (x - o.x) * d; v.y += (y - o.y) * .97 - 15 / 3600; v.z += (z - o.z) * d;
      o.set(x, y, z);
    }
    const overMouth = this.link ? [arena.w / 2 + .8, arena.h / 2 + .8] : null;
    for (let k = 0; k < 9; k++) {
      if (A) p[0].v.set(A[0], A[1], A[2]);
      if (B) p[n - 1].v.set(B[0], B[1], B[2]);
      for (let i = 0; i < n - 1; i++) {
        if (this.cutAt && i + 1 === this.cutAt) continue;
        const a = p[i].v, b = p[i + 1].v, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = Math.hypot(dx, dy, dz) || .001, q = ((l - seg) / l) * .5;
        a.x += dx * q; a.y += dy * q; a.z += dz * q; b.x -= dx * q; b.y -= dy * q; b.z -= dz * q;
      }
      for (const { v } of p) {
        const floor = overMouth && Math.abs(v.x) < overMouth[0] && Math.abs(v.z) < overMouth[1] ? CC.TOP + .2 : this.r;
        if (v.y < floor) v.y = floor;
      }
    }
  }
  draw() {
    const fade = this.dead > 2.2 ? Math.max(0, 1 - (this.dead - 2.2) * 2) : 1;
    this.p.forEach(({ v }, i) => {
      const next = this.p[i + 1] || this.p[i - 1], gap = this.cutAt && i + 1 === this.cutAt ? 0 : next.v.distanceTo(v);
      if (gap) { V.copy(next.v).sub(v).normalize(); Q.setFromUnitVectors(FWD, V); } else Q.identity();
      const w = Math.max(.001, this.r * (1 + .17 * Math.sin(i * 1.9)) * fade);
      M.compose(v, Q, S.set(w, w, Math.max(w, Math.min(gap, .5) * .72 * fade)));
      this.m.setMatrixAt(i, M);
    });
    this.m.instanceMatrix.needsUpdate = true;
  }
  step(dt) {
    this.t += dt;
    if (this.life && this.t > this.life && !this.dead) {
      const m = this.p[this.n >> 1].v;
      spray(m.x, m.y, m.z, 14, 2.5); CC.audio.play.snap();
      this.cutAt = this.n >> 1; this.snap();
    }
    if (this.slurp) { this.seg -= dt * .34; if (this.seg <= .005) return this.kill(); }
    if (this.dead) { this.dead += dt; if (this.dead > 2.7) return this.kill(); }
    // fixed step, so guts behave the same at every refresh rate
    this.clock = Math.min(this.clock + dt, 4 / 60);
    while (this.clock >= 1 / 60) { this.clock -= 1 / 60; this.sim(); }
    this.draw();
  }
  kill() {
    const i = ropes.indexOf(this);
    if (i >= 0) ropes.splice(i, 1);
    K.scene.remove(this.m); this.m.dispose();
  }
}
const FWD = new T.Vector3(0, 0, 1);

/* sprites: hearts, souls, flash */
const sprites = [];
const heartTex = broken => share(K.texture(96, 96, g => {
  g.fillStyle = '#ff4f88'; g.strokeStyle = '#fff'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(48, 82); g.bezierCurveTo(-6, 46, 16, 2, 48, 28); g.bezierCurveTo(80, 2, 102, 46, 48, 82); g.fill(); g.stroke();
  if (broken) { g.strokeStyle = '#3b1033'; g.beginPath(); g.moveTo(50, 24); g.lineTo(40, 42); g.lineTo(56, 54); g.lineTo(44, 80); g.stroke(); }
}));
const HEART = heartTex(false), BROKEN = heartTex(true);
function heart(x, y, z, broken = false) {
  const s = new T.Sprite(new T.SpriteMaterial({ map: broken ? BROKEN : HEART, transparent: true, depthTest: false }));
  s.position.set(x, y, z); s.renderOrder = 11; s.scale.setScalar(.1);
  Object.assign(s.userData, { kind: 'heart', t: 0, size: broken ? .62 : .46, x });
  K.scene.add(s); sprites.push(s);
}
const SOUL_STYLE = { s_white: ['#ffffff', 'halo'], s_candle: ['#fff1c4', 'flame'], s_flower: ['#ffe3f0', 'flowers'], s_gold: ['#ffe48a', 'wings'] };
function soul(x, y, z, color, delay = 0, style = 's_white') {
  const [fill, top] = SOUL_STYLE[style] || SOUL_STYLE.s_white;
  const map = K.texture(128, 150, g => {
    if (top === 'wings') { g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(64 + s * 44, 84, 22, 11, s * -.6, 0, 7); g.fill(); } }
    g.fillStyle = fill; g.beginPath(); g.moveTo(26, 130); g.lineTo(26, 75); g.arc(64, 72, 38, Math.PI, 0); g.lineTo(102, 130);
    g.lineTo(89, 117); g.lineTo(77, 132); g.lineTo(64, 117); g.lineTo(51, 132); g.lineTo(39, 117); g.fill();
    g.lineWidth = 5; g.strokeStyle = color; g.stroke();
    if (top === 'flame') { g.fillStyle = '#ff9a2f'; g.beginPath(); g.ellipse(64, 22, 9, 18, 0, 0, 7); g.fill(); }
    else if (top === 'flowers') { g.fillStyle = '#ff7aa8'; for (let i = -2; i <= 2; i++) { g.beginPath(); g.arc(64 + i * 14, 30 + i * i * 2, 8, 0, 7); g.fill(); } }
    else { g.strokeStyle = '#ffb81f'; g.lineWidth = 7; g.beginPath(); g.ellipse(64, 17, 25, 8, 0, 0, 7); g.stroke(); }
    g.strokeStyle = g.fillStyle = '#2b0b22'; g.lineWidth = 5; g.lineCap = 'round';
    for (const s of [-1, 1]) { g.beginPath(); g.arc(64 + s * 16, 74, 7, .2, 2.9); g.stroke(); }
    g.beginPath(); g.arc(64, 87, 8, .3, 2.8); g.stroke();
  });
  const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthTest: false, opacity: 0 }));
  s.position.set(x, y, z); s.scale.set(.9, 1.05, 1); s.renderOrder = 9;
  Object.assign(s.userData, { kind: 'soul', t: -delay, y });
  K.scene.add(s); sprites.push(s);
}
const FLASH = share(K.texture(256, 256, g => {
  for (const [R, r, c] of [[126, 70, '#ff5a1f'], [98, 56, '#ffb81f'], [66, 40, '#fff6cf']]) {
    g.fillStyle = c; g.beginPath();
    for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283, q = i % 2 ? r : R * (i % 4 ? 1 : .8); g.lineTo(128 + Math.cos(a) * q, 128 + Math.sin(a) * q); }
    g.fill();
  }
}));
function flash(x, y, z, size = 1) {
  const s = new T.Sprite(new T.SpriteMaterial({ map: FLASH, transparent: true, depthTest: false }));
  s.position.set(x, y, z); s.renderOrder = 10; Object.assign(s.userData, { kind: 'flash', t: 0, size });
  K.scene.add(s); sprites.push(s);
}
function stepSprites(dt) {
  for (let i = sprites.length - 1; i >= 0; i--) {
    const s = sprites[i], d = s.userData, m = s.material;
    const t = (d.t += dt);
    let over;
    if (d.kind === 'heart') {
      s.position.y += dt * .8; s.position.x = d.x + Math.sin(t * 4) * .13;
      s.scale.setScalar(d.size * Math.min(1, t * 6)); m.opacity = clamp((1.7 - t) * 2, 0, 1); over = t > 1.7;
    } else if (d.kind === 'soul') {
      m.opacity = clamp(t * 3, 0, 1) * clamp(3.4 - t, 0, 1);
      if (t > 0) s.position.y = d.y + t * 1.9;
      over = t > 3.4;
    } else {
      s.scale.setScalar((2 + t * 11) * d.size); m.opacity = clamp((.4 - t) * 4, 0, 1); over = t > .4;
    }
    if (over) { K.dispose(s); sprites.splice(i, 1); }
  }
}

/* blood on the glass */
let lensURL = null;
function lens(n = 6) {
  if (CC.calm() || CC.mild()) return;
  if (!lensURL) lensURL = SPLATS.map(t => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.drawImage(t.image, 0, 0);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = '#b8092a'; g.fillRect(0, 0, 256, 256);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#ffffff55'; g.beginPath(); g.ellipse(108, 104, 16, 8, -.6, 0, 7); g.fill();
    return c.toDataURL();
  });
  const box = document.getElementById('lens');
  for (let i = 0; i < n; i++) {
    const m = new Image();
    m.alt = ''; m.src = lensURL[i % 4];
    m.style.cssText = `width:${rnd(34, 18)}vmin;left:${i % 2 ? rnd(92, 68) : rnd(18, -8)}%;top:${rnd(70, -5)}%;animation-delay:${rnd(.12)}s`;
    m.onanimationend = () => m.remove();
    box.append(m);
  }
}

function clear() {
  for (const s of stains) { s.info.fill(null); for (let j = 0; j < PER; j++) s.m.setMatrixAt(j, ZERO); s.m.instanceMatrix.needsUpdate = true; }
  for (let i = 0; i < NP; i++) { dr[i].on = false; drops.setMatrixAt(i, ZERO); }
  drops.instanceMatrix.needsUpdate = true;
  gibs.splice(0).forEach(K.dispose);
  ropes.slice().forEach(g => g.kill());
  sprites.splice(0).forEach(K.dispose);
  document.getElementById('lens').textContent = '';
}
function update(dt) {
  stepGibs(dt);
  for (const g of ropes.slice()) g.step(dt);
  stepSprites(dt);
  for (const s of stains) {
    let dirty = false;
    for (let j = 0; j < PER; j++) {
      const d = s.info[j];
      if (!d || d.done) continue;
      d.now = lerp(d.now, d.to, ease(d.rate, dt));
      if (d.to - d.now < .01) { d.now = d.to; d.done = true; }
      M.compose(V.set(d.x, d.y, d.z), Q.setFromAxisAngle(UP, d.a), S.set(d.now, 1, d.now));
      s.m.setMatrixAt(j, M); dirty = true;
    }
    if (dirty) s.m.instanceMatrix.needsUpdate = true;
  }
  let flying = false;
  for (let i = 0; i < NP; i++) {
    const d = dr[i];
    if (!d.on) continue;
    flying = true;
    d.vy -= 16 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
    if (d.y < .03) { d.on = false; if (d.stain && Math.random() < .3) splat(d.x, d.z, d.r * 5, .012, d.c); drops.setMatrixAt(i, ZERO); }
    else drops.setMatrixAt(i, M.makeScale(d.r, d.r, d.r).setPosition(d.x, d.y, d.z));
    drops.instanceMatrix.needsUpdate = true;
  }
  drops.visible = flying;
  for (const s of stains) s.m.visible = s.info.some(Boolean);
}

CC.gore = { splat, pool, spray, tear, gib, loot, Gut, ropes, arena, heart, soul, flash, lens, clear, update };
})();
