/* A chum: body, bones, wounds, costume, face, arms and legs. */
(function () {
'use strict';
const CC = window.CC, K = CC.kit, T = K.T, R = window.Rules;
const { GEO, mesh, ball, shape, mat, paint, rounded, slab, rect, lerp, clamp, ease, seeded } = K;
const TOP = .62, SMALL = .76, key = R.key;
const TEX = {};
const once = (name, make) => TEX[name] || (TEX[name] = make());
const seam = () => once('seam', () => K.share(new T.MeshBasicMaterial({ color: '#2a0820', transparent: true, opacity: .16, depthWrite: false })));
const soot = () => once('soot', () => K.share(new T.MeshBasicMaterial({ color: '#15101f', transparent: true, opacity: .5, depthWrite: false })));
const zzz = () => once('zzz', () => K.share(K.texture(128, 128, g => {
  g.fillStyle = '#fff'; g.strokeStyle = '#3b1033'; g.lineJoin = 'round'; g.font = '64px "Lilita One",sans-serif';
  for (const [t, x, y] of [['Z', 18, 108], ['z', 66, 66]]) { g.lineWidth = 11; g.strokeText(t, x, y); g.fillText(t, x, y); }
})));

function outline(cells, inset) {
  const s = new Set(cells.map(p => key(...p))), e = new Map();
  for (const [x, y] of cells) {
    if (!s.has(key(x, y - 1))) e.set(key(x, y), [x + 1, y]);
    if (!s.has(key(x + 1, y))) e.set(key(x + 1, y), [x + 1, y + 1]);
    if (!s.has(key(x, y + 1))) e.set(key(x + 1, y + 1), [x, y + 1]);
    if (!s.has(key(x - 1, y))) e.set(key(x, y + 1), [x, y]);
  }
  const start = e.keys().next().value, loop = [];
  let k = start;
  do { loop.push(k.split(',').map(Number)); k = key(...e.get(k)); } while (k !== start && loop.length <= e.size);
  const n = loop.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = loop[(i + n - 1) % n], b = loop[i], c = loop[(i + 1) % n], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]];
    if (u[0] === v[0] && u[1] === v[1]) continue;
    out.push([b[0] + (-u[1] - v[1]) * inset, b[1] + (u[0] + v[0]) * inset]);
  }
  return out;
}
function faceSpot(c, bones) {
  const s = new Set(c.map(q => key(...q))), has = (x, y) => s.has(key(x, y)), list = [];
  for (const [x, y] of c) {
    list.push([x + .5, y + .5, .98, .98]);
    if (has(x + 1, y)) {
      list.push([x + 1, y + .5, 1.12, 1.15]);
      if (has(x, y + 1) && has(x + 1, y + 1)) list.push([x + 1, y + 1, 1.6, 1.7]);
    }
  }
  for (const q of list)
    for (const [a, b] of bones) if (Math.hypot((a[0] + b[0] + 1) / 2 - q[0], (a[1] + b[1] + 1) / 2 - q[1]) < q[2] * .45) q[3] -= .6;
  return list.sort((a, b) => b[3] - a[3])[0];
}

/* Things worn, modelled around (0,0,0) on top of a chum. */
const HATS = {
  bow(g) { for (const s of [-1, 1]) shape(GEO.cone, g, paint('#ff4f88'), s * .13, .07, 0, .12, .26, .1, 0, 0, s * Math.PI / 2); ball(g, paint('#d92a66'), 0, .08, 0, .08); },
  flower(g) { for (let i = 0; i < 5; i++) ball(g, paint('#fff3a8'), Math.cos(i * 1.257) * .13, .05, Math.sin(i * 1.257) * .13, .09, .05, .09); ball(g, paint('#f0883a'), 0, .08, 0, .07); },
  cap(g) { ball(g, paint('#31557a'), 0, .02, -.03, .26, .12, .24); shape(GEO.box, g, paint('#f2c14e'), 0, .03, .15, .36, .07, .08); shape(GEO.box, g, paint('#1f3850'), 0, .03, .28, .44, .04, .22); },
  tophat(g) { shape(GEO.cyl, g, paint('#2a2438'), 0, .03, 0, .27, .05, .27); shape(GEO.cyl, g, paint('#2a2438'), 0, .19, 0, .17, .3, .17); shape(GEO.cyl, g, paint('#d9133a'), 0, .09, 0, .175, .07, .175); },
  bun(g) { // headscarf
    const red = paint('#e0484d', { roughness: .8 }), dot = paint('#fff3e0');
    ball(g, red, 0, .02, 0, .33, .15, .2);
    for (const s of [-1, 1]) ball(g, red, s * .32, .03, .12, .11, .06, .15);
    for (const [x, z] of [[-.16, .04], [0, -.06], [.15, .05], [.02, .12]]) ball(g, dot, x, .14, z, .04);
  },
  veil(g) { ball(g, paint('#ffffff', { roughness: .8 }), 0, .05, -.08, .27, .14, .3); for (let i = -1; i <= 1; i++) ball(g, paint('#ffb3cf'), i * .14, .15, .05, .07); },
  beanie(g) { ball(g, paint('#c9485b', { roughness: .8 }), 0, .02, 0, .25, .22, .25); ball(g, paint('#fff3e0'), 0, .25, 0, .09); },
  bandage(g) { shape(GEO.box, g, paint('#efe2cf', { roughness: .9 }), 0, .03, 0, .56, .06, .2, 0, .5); ball(g, paint('#b0203c'), .02, .07, 0, .09, .025, .07); },
  halo(g) { shape(GEO.ring, g, paint('#ffd84f', { emissive: '#a87c10' }), 0, .34, 0, .22, .22, .22, Math.PI / 2); },
  crown(g) { shape(GEO.cyl, g, paint('#ffd23a'), 0, .07, 0, .2, .14, .2); for (let i = 0; i < 5; i++) shape(GEO.cone, g, paint('#ffd23a'), Math.cos(i * 1.257) * .17, .19, Math.sin(i * 1.257) * .17, .06, .16, .06); },
  helm(g) { ball(g, paint('#8795a5', { metalness: .6 }), 0, .04, 0, .27, .24, .27); for (const s of [-1, 1]) shape(GEO.cone, g, paint('#f1e3c2'), s * .28, .16, 0, .07, .26, .07, 0, 0, -s * .8); },
  bones(g) { for (let i = 0; i < 6; i++) shape(GEO.cone, g, paint('#ecdcb8'), Math.cos(i * 1.047) * .2, .14, Math.sin(i * 1.047) * .2, .06, .3, .06); ball(g, paint('#a5122c'), 0, .1, .18, .06); },
  alderman(g) {
    const felt = paint('#211a1e', { roughness: .9 }), slip = paint('#f0e2bc', { roughness: .9 });
    shape(GEO.cyl, g, felt, 0, .03, 0, .3, .05, .3); shape(GEO.cyl, g, felt, 0, .24, 0, .19, .4, .19); shape(GEO.cyl, g, paint('#8c1f30'), 0, .1, 0, .195, .09, .195);
    for (let i = -1; i <= 1; i++) shape(GEO.box, g, slip, i * .12, .2, .18, .09, .2, .025, 0, 0, -i * .3);
  },
  cowl(g) {
    const wool = paint('#2d2829', { roughness: .95 }), brass = paint('#b58a3c', { metalness: .7, roughness: .3 });
    ball(g, wool, 0, .04, -.06, .34, .2, .26); shape(GEO.cone, g, wool, 0, .2, -.12, .2, .3, .2, -.5);
    shape(GEO.cone, g, brass, 0, .12, .24, .13, .2, .13); ball(g, brass, 0, .03, .26, .05);
  },
  lull(g) { const faded = paint('#ded6c8', { roughness: .8 }); for (const s of [-1, 1]) shape(GEO.cone, g, faded, s * .13, .07, 0, .12, .26, .1, 0, 0, s * Math.PI / 2); ball(g, paint('#a070d8'), 0, .08, 0, .07); },
  chef(g) { // the butcher's hat on an ordinary day
    const cloth = paint('#fff8ea', { roughness: .9 });
    shape(GEO.cyl, g, cloth, 0, .05, -.06, .27, .13, .22);
    ball(g, cloth, 0, .14, -.06, .31, .1, .25);
    shape(GEO.box, g, paint('#4c8fb8'), 0, .03, .15, .4, .07, .05);
  },
  eye(g) { ball(g, paint('#fff7ec'), 0, .16, 0, .17); ball(g, paint('#1c0716'), 0, .2, .14, .07); },
  hood(g) {
    const cloth = paint('#fff8ea', { roughness: .9 }); // a butcher's hat
    shape(GEO.cyl, g, cloth, 0, .05, -.06, .27, .13, .22);
    ball(g, cloth, 0, .14, -.06, .31, .1, .25);
    shape(GEO.box, g, paint('#b0203c'), 0, .03, .15, .4, .07, .05);
    shape(GEO.box, g, paint('#eadfce', { roughness: .9 }), 0, -.13, .68, .5, .3, .05);
    ball(g, paint('#b0203c'), .1, -.1, .71, .09, .07, .02);
  },
};

class Chum {
  /* d: c, b, cut, col, f, sooty, zz, tier, seed, hat, who */
  constructor(d) {
    Object.assign(this, { b: [], cut: [], tier: 0, seed: 1, f: 0, sooty: 0, zz: false }, d);
    [this.w, this.h] = R.extent(this.c);
    this.g = new T.Group(); K.scene.add(this.g);
    this.pos = this.g.position;
    this.home = new T.Vector3(); this.spot = null; this.goal = null;
    Object.assign(this, { held: false, placed: false, mood: this.zz ? 'sleep' : 'sad', t: (this.seed * 1.7) % 9, look: [0, 0], sq: 0, hop: 0, fear: 0, wait: 0, lean: 0, held2: null, scale: SMALL, paintClock: 0, oq: 0 });
    this.build();
    this.g.scale.setScalar(SMALL);
  }
  build() {
    const { c, w, h } = this, r = seeded(this.seed), mild = CC.mild(), wound = mild ? 0 : this.tier;
    const o = (this.inner = new T.Group()); o.position.set(-w / 2, 0, -h / 2); this.g.add(o);
    let col = new T.Color(this.col);
    if (wound >= 3) col = col.lerp(new T.Color(wound >= 6 ? '#8a4a58' : '#7f93a8'), wound >= 6 ? .22 : .12);
    this.skin = '#' + col.getHexString();
    this.dark = '#' + col.clone().multiplyScalar(.72).getHexString();
    const body = mat(this.skin);
    this.body = mesh(slab(rounded(outline(c, .105), .13), TOP), body, o);
    this.body.userData.chum = this;

    const set = new Set(c.map(q => key(...q))), lines = [];
    for (const [x, y] of c) for (const [dx, dy] of [[1, 0], [0, 1]]) {
      if (!set.has(key(x + dx, y + dy))) continue;
      const u = dx ? .0225 : .42, v = dx ? .42 : .0225, a = x + .5 + dx / 2, b = y + .5 + dy / 2, t = TOP + .004;
      lines.push(a - u, t, b - v, a - u, t, b + v, a + u, t, b + v, a - u, t, b - v, a + u, t, b + v, a + u, t, b - v);
    }
    if (lines.length) {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(lines, 3));
      o.add(new T.Mesh(geo, seam()));
    }
    const bone = paint('#fff3d6', { roughness: .35 });
    for (const [a, b] of this.b) {
      const q = new T.Group(); q.position.set((a[0] + b[0] + 1) / 2, TOP + .02, (a[1] + b[1] + 1) / 2);
      if (a[0] === b[0]) q.rotation.y = Math.PI / 2;
      shape(GEO.cyl, q, bone, 0, 0, 0, .075, .46, .075, 0, 0, Math.PI / 2);
      for (const i of [-1, 1]) for (const j of [-1, 1]) ball(q, bone, i * .25, 0, j * .075, .105);
      o.add(q);
    }
    for (const cut of this.cut) this.wound(o, cut, r, mild, wound);

    const f = (this.face = faceSpot(c, this.b));
    this.canvas = document.createElement('canvas'); this.canvas.width = this.canvas.height = this.sharp || K.quality.level === 2 ? 256 : 128;
    this.fg = this.canvas.getContext('2d');
    this.ft = new T.CanvasTexture(this.canvas); this.ft.colorSpace = T.SRGBColorSpace; this.ft.anisotropy = 8;
    this.lostEye = wound >= 7 && r() < .5 ? (r() < .5 ? -1 : 1) : this.lostEye && !mild ? this.lostEye : 0;
    const fm = new T.Mesh(GEO.plane, new T.MeshBasicMaterial({ map: this.ft, transparent: true, depthWrite: false }));
    fm.rotation.x = -Math.PI / 2; fm.scale.setScalar(f[2]); fm.position.set(f[0], TOP + .035, f[1]); fm.renderOrder = 3;
    o.add(fm); this.fm = fm;

    const away = c.map(([x, y]) => [x + .5, y + .5]).sort((a, b) => Math.hypot(b[0] - f[0], b[1] - f[1]) - Math.hypot(a[0] - f[0], a[1] - f[1]));
    this.far = away[0];
    const clear = away.filter(([x, y]) => Math.hypot(x - f[0], y - f[1]) > .6 && !this.b.some(([a, b]) => Math.hypot((a[0] + b[0] + 1) / 2 - x, (a[1] + b[1] + 1) / 2 - y) < .55));

    if (this.f) {
      const q = new T.Group(); q.position.set(this.far[0], TOP, this.far[1]); o.add(q); clear.shift();
      shape(GEO.cyl, q, paint('#2a2438'), 0, .05, 0, .2, .14, .2);
      const curve = new T.CatmullRomCurve3([[0, .1, 0], [.04, .32, 0], [.16, .44, .02], [.26, .38, .05]].map(a => new T.Vector3(...a)));
      mesh(new T.TubeGeometry(curve, 12, .045, 8), paint('#e8c98a'), q);
      this.spark = mesh(GEO.small, new T.MeshBasicMaterial({ color: '#ffd23a' }), q, .27, .38, .05, false);
      this.spark.scale.setScalar(.08);
    }
    if (this.sooty) for (const [x, y] of c) {
      const q = new T.Mesh(GEO.plane, soot());
      q.rotation.set(-Math.PI / 2, 0, r(3)); q.position.set(x + .5 + r(.12, -.12), TOP + .008, y + .5 + r(.12, -.12)); q.scale.setScalar(r(.55, .3));
      o.add(q);
    }
    if (this.hat && HATS[this.hat]) {
      const q = new T.Group(); o.add(q);
      if (this.hatOnTop && w > 1 && h > 1) { q.position.set(w / 2, TOP, .17); q.scale.setScalar(1.25); } // clear of the face
      else if (clear.length && c.length > 1) { const [x, y] = clear.shift(); q.position.set(x, TOP, y); }
      else { q.position.set(f[0], TOP, f[1] - f[2] * .44); q.scale.setScalar(.85); }
      HATS[this.hat](q);
    }
    this.organ = null;
    if (wound >= 4 && clear.length && c.length > 1) { // torn open on top
      const [x, y] = clear.shift(), q = new T.Group();
      q.position.set(x, TOP + .01, y); q.rotation.y = r(3); o.add(q);
      ball(q, paint('#7d0620', { roughness: .15 }), 0, 0, 0, .31, .05, .24);
      ball(q, paint('#e0566e', { roughness: .2 }), .02, .02, 0, .22, .05, .17);
      if (wound >= 6) for (let i = -1; i <= 1; i++) shape(GEO.cyl, q, bone, i * .14, .07, 0, .035, .4, .035, Math.PI / 2, 0, i * .3);
      if (wound >= 8) this.organ = ball(q, paint('#c8102f', { roughness: .12 }), .03, .11, 0, .14, .12, .14);
    }
    if (wound >= 2) {
      const [x, y] = c[Math.floor(r(c.length))];
      for (let i = 0; i < Math.min(4, wound - 1); i++) ball(o, paint('#b00a26', { roughness: .12 }), x + .25 + i * .16, TOP - r(.02), y + .9, .06, r(.16, .05), .03);
    }

    this.zs = new T.Sprite(new T.SpriteMaterial({ map: zzz(), transparent: true, depthTest: false }));
    this.zs.renderOrder = 9; this.zs.visible = false; o.add(this.zs);

    this.limbs = new T.Group(); o.add(this.limbs);
    const lm = paint(this.dark), row = Math.floor(f[1] - .01), xs = c.filter(q => q[1] === row).map(q => q[0]);
    let lo = Math.floor(f[0] - .01), hi = lo;
    while (xs.includes(lo - 1)) lo--;
    while (xs.includes(hi + 1)) hi++;
    this.arms = [[lo + .08, -1], [hi + .92, 1]].map(([x, q]) => {
      const a = new T.Group(); a.position.set(x, .34, row + .62);
      shape(GEO.cyl, a, lm, q * .17, 0, 0, .06, .36, .06, 0, 0, Math.PI / 2);
      ball(a, lm, q * .38, 0, 0, .115);
      this.limbs.add(a); return a;
    });
    const by = h - 1, bx = c.filter(q => q[1] === by).map(q => q[0]);
    this.legs = [Math.min(...bx) + .25, Math.max(...bx) + .75].map(x => {
      const a = new T.Group(); a.position.set(x, .2, by + .95);
      shape(GEO.cyl, a, lm, 0, 0, .09, .07, .24, .07, Math.PI / 2);
      ball(a, lm, 0, -.04, .24, .12, .09, .13);
      this.limbs.add(a); return a;
    });
    K.bake(o, [this.body, fm, this.zs, this.limbs, this.organ, this.spark]);
    for (const a of [...this.arms, ...this.legs]) { for (const q of a.children) q.castShadow = false; K.bake(a); }
    this.paint();
  }
  wound(o, [x, y, dx, dy], r, mild, tier) {
    const q = new T.Group();
    q.position.set(x + .5 + dx * .47, 0, y + .5 + dy * .47); q.rotation.y = Math.atan2(dx, dy); o.add(q);
    const meat = paint(mild ? '#ffb7c9' : '#ff6b7d', { roughness: .3 });
    mesh(slab(rounded(rect(-.33, -.03, .33, .03), .02), TOP * .78, .03), meat, q, 0, .05, 0);
    if (mild) { for (const u of [-.18, 0, .18]) shape(GEO.box, q, paint('#8a5a6a'), u, TOP - .02, -.02, .04, .04, .16); return; }
    const red = paint('#b00a26', { roughness: .12 }), white = paint('#fff3d6', { roughness: .35 });
    shape(GEO.cyl, q, white, 0, .32, .05, .11, .05, .11, Math.PI / 2);
    shape(GEO.cyl, q, paint('#8d1030'), 0, .32, .065, .05, .05, .05, Math.PI / 2);
    [-.27, -.1, .08, .26].forEach((u, i) => ball(q, red, u, TOP - .02, -.05, .115, .045, [.13, .2, .1, .17][i]));
    ball(q, red, -.2, .3, .05, .04, .14, .03); ball(q, red, .24, .36, .05, .035, .1, .03);
    if (tier >= 2) for (let i = 0; i < 4; i++) ball(q, paint('#f08a9c', { roughness: .15 }), -.22 + r(.04), .2 - i * .06, .1 + i * .1, .1);
    if (tier >= 4) for (const u of [-.22, .22]) shape(GEO.cyl, q, white, u, .46, .1, .035, .24, .035, Math.PI / 2 - .3);
    if (tier >= 6) {
      ball(q, paint('#6b1030', { roughness: .15 }), .17, .16, .13, .13, .11, .12);
      shape(GEO.cyl, q, red, .12, .03, .24, .2, .02, .14);
    }
  }
  paint(blink) {
    const s = this.canvas.width / 256;
    this.fg.setTransform(s, 0, 0, s, 0, 0);
    CC.faces.draw(this.fg, this.mood, {
      ink: this.f || this.sooty ? '#ffe9d0' : undefined, lid: this.dark, blink, look: this.look, t: CC.calm() ? .3 : this.t,
      wound: this.tier, lostEye: this.lostEye, moustache: this.moustache, lashes: this.lashes,
    });
    this.ft.needsUpdate = true;
  }
  set(mood, seconds = 0) {
    this.feel = seconds;
    if (this.mood !== mood) { this.mood = mood; this.paint(); }
  }
  /* point in the chum's own grid, converted to the world */
  pt(x, y, h = TOP) {
    const k = this.g.scale.x;
    return [this.pos.x + (x - this.w / 2) * k, this.pos.y + h * k, this.pos.z + (y - this.h / 2) * k];
  }
  headPt() { return this.pt(this.face[0], this.face[1]); }
  hand(toX) {
    const i = toX < this.pos.x ? 0 : 1, a = this.arms[i].position;
    return this.pt(a.x + (i ? .38 : -.38), a.z, .34);
  }

  update(dt, ctx) {
    this.t += dt;
    this.wait = Math.max(0, this.wait - dt);
    if (this.feel > 0) { this.feel -= dt; if (this.feel <= 0 && ctx.rest) this.set(ctx.rest(this)); }
    const calm = CC.calm(), e = ease(11, dt), g = this.g, p = this.pos;
    const size = this.held || this.placed ? 1 : this.scale;
    let run = false;
    if (this.held && this.goal) {
      const G = this.goal;
      g.rotation.z = lerp(g.rotation.z, calm ? 0 : clamp((p.x - G.x) * .35, -.35, .35), e);
      g.rotation.x = lerp(g.rotation.x, calm ? 0 : clamp((G.z - p.z) * .35, -.35, .35), e);
      p.lerp(G, ease(24, dt));
    } else {
      const to = this.placed && this.spot ? this.spot : this.home;
      run = !this.placed && Math.hypot(to.x - p.x, to.z - p.z) > .12 && !this.wait;
      if (!this.wait) { const q = this.placed ? Math.min(1, e * 1.3) : e * .55; p.x = lerp(p.x, to.x, q); p.z = lerp(p.z, to.z, q); }
      this.hop = Math.max(0, this.hop - dt * 1.6);
      const y = to.y + (run && !calm ? Math.abs(Math.sin(this.t * 16)) * .22 : 0) + (calm ? 0 : Math.sin(this.hop * Math.PI) * .8);
      p.y = lerp(p.y, y, Math.min(1, e * 1.6));
      g.rotation.x = lerp(g.rotation.x, 0, e);
      g.rotation.z = lerp(g.rotation.z, calm || this.placed ? 0 : run ? Math.sin(this.t * 16) * .12 : this.lean, e);
    }
    this.sq = Math.max(0, this.sq - dt * 2.6);
    const q = Math.sin(this.sq * 9) * this.sq * .12, k = lerp(g.scale.x / (1 + this.oq), size, e);
    this.oq = q;
    const sob = this.mood === 'wail' ? Math.abs(Math.sin(this.t * 11)) * .07 : this.mood === 'cry' ? Math.abs(Math.sin(this.t * 7)) * .035 : 0;
    const idle = calm || this.held ? 0 : sob || (this.placed ? 0 : Math.sin(this.t * 2.3) * .025);
    g.scale.set(k * (1 + q), k * (1 - q * 2 + idle) * (this.fear >= 1 ? .9 : 1), k * (1 + q));
    const f = calm || this.held ? 0 : this.fear;
    this.inner.position.x = -this.w / 2 + Math.sin(this.t * 61) * .035 * f;
    this.inner.position.z = -this.h / 2 + Math.cos(this.t * 53) * .02 * f;

    const big = (this.mood === 'plead' || this.mood === 'love' || this.mood === 'wail') && this.c.length > 1;
    this.fm.scale.setScalar(lerp(this.fm.scale.x, this.face[2] * (big ? (this.face[2] > 1.5 ? 1.15 : 1.42) : 1), e));
    this.fm.position.y = TOP + (big ? .075 : .035);

    this.zs.visible = this.zz;
    if (this.zz) {
      const u = calm ? .4 : (this.t * .45) % 1;
      this.zs.position.set(this.face[0] + .35 + u * .35, 1 + u * 1.1, this.face[1] - .3);
      this.zs.scale.setScalar(.65 + u * .5); this.zs.material.opacity = Math.sin(u * Math.PI);
    }
    if (this.spark) this.spark.scale.setScalar(.07 + Math.random() * .06);
    if (this.organ) this.organ.scale.setScalar(.13 + (calm ? 0 : Math.max(0, Math.sin(this.t * 8)) * .03));

    this.limbs.visible = !this.placed;
    const beat = this.held ? 22 : run ? 16 : 2.2, amp = calm ? 0 : this.held ? .8 : run ? .6 : .16;
    this.arms.forEach((a, i) => {
      const w = i ? 1 : -1;
      let yaw = w * (this.held ? .5 : -.35) + Math.sin(this.t * beat + i * 2) * amp * w;
      let up = this.held ? w * .4 : 0;
      if (this.reach) { yaw = w * .7 + (calm ? 0 : Math.sin(this.t * 15 + i) * .2 * w); up = w * .65; }
      if (f) { up = w * (.5 + f * .5); if (f >= 1) yaw = w * (.75 + Math.sin(this.t * 19 + i) * .22); }
      a.rotation.y = yaw; a.rotation.z = up;
    });
    this.legs.forEach((a, i) => (a.rotation.y = calm ? 0 : Math.sin(this.t * beat + i * Math.PI) * (run || this.held ? .6 : .07)));

    const focus = this.gaze || ctx.look;
    let lx = 0, ly = this.fear >= 1 ? -.7 : 0;
    if (focus && this.fear < 1 && !this.zz) {
      const dx = focus.x - p.x, dz = focus.z - p.z, n = Math.hypot(dx, dz) || 1;
      lx = Math.round((dx / n) * 4) / 4; ly = Math.round((dz / n) * 4) / 4;
    }
    const changed = lx !== this.look[0] || ly !== this.look[1] || ctx.blink !== this.wasBlink;
    this.look = [lx, ly]; this.wasBlink = ctx.blink;
    this.paintClock += dt;
    if ((changed && this.mood !== 'dead' && this.mood !== 'sleep') || (!calm && CC.faces.animated(this.mood) && this.paintClock > [.22, .14, .09][K.quality.level])) {
      this.paintClock = 0; this.paint(ctx.blink);
    }
  }
  dispose() { K.dispose(this.g); }
}

CC.Chum = Chum;
CC.TOP = TOP; CC.SMALL = SMALL; CC.HATS = HATS;
})();
