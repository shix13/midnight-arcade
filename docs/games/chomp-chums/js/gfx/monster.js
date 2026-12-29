/* The Maw: one body per island, a crowned one for each island's last level. */
(function () {
'use strict';
const CC = window.CC, K = CC.kit, T = K.T, R = window.Rules;
const { GEO, mesh, ball, shape, mat, paint, rounded, slab, rect, lerp, clamp, ease, seeded } = K;
const OPEN = -1.38, SQUASH = .36;
const SKINS = [
  { skin: '#7a3fd0', spot: '#9a63ea', gum: '#ff7f9c', tile: ['#8f1f45', '#7f1539'], deep: '#4d0a26', tooth: '#fffbef', iris: '#2b0b22' },
  { skin: '#3f6f9c', spot: '#8fc6e0', gum: '#c98aa8', tile: ['#6b2a55', '#5b2148'], deep: '#2a1030', tooth: '#e8f6ff', iris: '#163a5c' },
  { skin: '#5c2a5e', spot: '#9a4a80', gum: '#e8848f', tile: ['#5f1028', '#500b20'], deep: '#22030c', tooth: '#e8d3a6', iris: '#6b0a18' },
];
let dropTex = null;
const bloodMark = () => dropTex || (dropTex = K.share(K.texture(128, 128, g => {
  g.fillStyle = '#ffd0d8'; g.beginPath(); g.moveTo(64, 22);
  g.bezierCurveTo(92, 62, 98, 76, 94, 88); g.arc(64, 86, 30, 0, Math.PI); g.bezierCurveTo(30, 72, 40, 58, 64, 22); g.fill();
  g.fillStyle = '#b00a26'; g.beginPath(); g.ellipse(54, 84, 7, 11, .5, 0, 7); g.fill();
})));

class Monster {
  constructor(L, { island = 0, boss = false, meals = 0, seed = 1 } = {}) {
    this.L = L; this.island = island; this.boss = boss; this.meals = CC.mild() ? 0 : meals;
    this.r = seeded(seed); this.g = new T.Group(); K.scene.add(this.g);
    this.cells = new Map(); this.cover = new Map();
    this.lidA = this.lidT = OPEN; this.shut = false; this.t = 0; this.dead = false; this.squash = 1; this.squashTo = 1;
    this.jaw(); this.board(); this.head();
    // the sculpture is baked; tiles, lid, eyes and whatever can break or melt are not
    K.bake(this.g, [this.lid, ...this.floors, ...this.cover.values()]);
    for (const t of this.cover.values()) K.bake(t);
    K.bake(this.lid, this.eyes.map(e => e.g));
    for (const e of this.eyes) { K.bake(e.q); K.bake(e.g, [e.q]); }
  }
  jaw() {
    const { w, h } = this.L, W = w / 2, H = h / 2, S = SKINS[this.island], g = this.g, r = this.r;
    const skin = paint(S.skin), spot = paint(S.spot), tooth = paint(S.tooth, { roughness: .2 });
    const ring = (a, b, rad) => {
      const s = rounded(rect(-W - a, -H - a, W + a, H + a), rad);
      s.holes.push(rounded(rect(-W - b, -H - b, W + b, H + b), Math.min(rad * .6, .3), new T.Path()));
      return s;
    };
    mesh(slab(ring(1, .34, 1.1), .95, .16), skin, g);
    mesh(slab(ring(.85, .06, .6), .42, .06), paint(S.gum, { roughness: .25 }), g);
    mesh(slab(rounded(rect(-W - .3, -H - .3, W + .3, H + .3), .2), .06, .01), paint(S.deep), g, 0, .01, 0, false);
    const fang = (x, z, s, i) => {
      if (this.island === 2 && r() < .18) return; // rotted out
      const o = ball(g, tooth, x, .42, z, .17 * s, .3 * s * (this.island === 1 && i % 2 ? 1.3 : 1), .15 * s);
      if (this.island === 2) o.rotation.z = r(.35, -.35);
    };
    for (let x = 0; x < w; x++) { fang(x + .5 - W, -H - .22, x % 2 ? .9 : 1.15, x); fang(x + .5 - W, H + .24, x % 2 ? .75 : .95, x); }
    for (let y = 0; y < h; y++) for (const s of [-1, 1]) fang(s * (W + .23), y + .5 - H, y % 2 ? .8 : 1, y);
    for (const s of [-1, 1]) {
      ball(g, spot, s * (W + .55), .35, H + 1, .55, .42, .5);
      for (const k of [-1, 0, 1]) ball(g, tooth, s * (W + .55) + k * .27, .25, H + 1.42, .1, .1, .16);
    }
    for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1; ball(g, spot, s * (W + .68 + r(.08)), .92, -H + r(h), r(.16, .07), .05, r(.16, .07)); }
    if (this.island === 1) for (let i = 0; i < w + 2; i++) { // icicles
      shape(GEO.cone, g, paint('#c4eeff', { roughness: .05 }), i - .5 - W, .5, H + 1.06, r(.12, .06), r(.6, .25), .09, Math.PI);
    }
    // Whatever it has eaten so far is still round its mouth.
    const stain = paint('#a30a24', { roughness: .12 });
    for (let i = 0; i < Math.min(24, this.meals); i++) {
      if (r() < .6) {
        const x = r(W + .6, -W - .6);
        ball(g, stain, x, r(.93, .78), H + r(.86, .55), r(.22, .1), .05, r(.17, .08));
        if (r() < .4) ball(g, stain, x, r(.6, .4), H + 1.02, .05, r(.25, .1), .04);
      } else ball(g, stain, (r() < .5 ? -1 : 1) * (W + r(.75, .5)), .93, r(H, -H), r(.17, .08), .05, r(.24, .1));
    }
  }
  board() {
    const L = this.L, { w, h } = L, W = w / 2, H = h / 2, S = SKINS[this.island];
    const has = (list, x, y) => (list || []).some(q => q[0] === x && q[1] === y);
    // one draw for the dry squares, one for the bloody ones, each square with its own colour
    const geo = slab(rounded(rect(-.47, -.47, .47, .47), .1), .08, .02), wet = (L.blood || []).length, at = new T.Matrix4(), count = [0, 0];
    this.floors = [[w * h - wet, .3], [wet, .12]].map(([n, roughness]) => {
      if (!n) return null;
      const f = new T.InstancedMesh(geo, mat('#ffffff', { roughness }), n);
      f.receiveShadow = true; this.g.add(f);
      return f;
    });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const blood = has(L.blood, x, y), k = +blood, color = new T.Color(blood ? '#c4123a' : S.tile[(x + y) % 2]);
      const tile = { floor: this.floors[k], i: count[k]++, position: new T.Vector3(x + .5 - W, .05, y + .5 - H), color, base: color.clone(), mark: null };
      tile.floor.setMatrixAt(tile.i, at.makeTranslation(tile.position.x, tile.position.y, tile.position.z));
      tile.floor.setColorAt(tile.i, color);
      this.cells.set(R.key(x, y), tile);
      if (blood) {
        const mark = mesh(GEO.plane, new T.MeshBasicMaterial({ map: bloodMark(), transparent: true, depthWrite: false }), this.g, tile.position.x, tile.position.y + .095, tile.position.z, false);
        mark.rotation.x = -Math.PI / 2; mark.scale.setScalar(.7);
        tile.mark = mark;
      }
      const t = new T.Group(); t.position.copy(tile.position);
      if (has(L.m, x, y)) {
        const tooth = paint(S.tooth, { roughness: .2 });
        mesh(slab(rounded(rect(-.33, -.33, .33, .33), .16), .6, .1), tooth, t);
        for (const a of [-1, 1]) for (const b of [-1, 1]) ball(t, tooth, a * .18, .56, b * .18, .21, .15, .21);
        ball(t, paint('#5a3a10'), .17, .69, .1, .07, .03, .05);
      } else if (has(L.ck, x, y)) {
        const old = paint('#e2c76a', { roughness: .35 }), crack = paint('#4a2a10');
        mesh(slab(rounded(rect(-.36, -.36, .36, .36), .16), .6, .1), old, t);
        for (const [a, b] of [[-1, -1], [1, -1], [-1, 1]]) ball(t, old, a * .18, .56, b * .18, .22, .15, .22);
        for (const [a, b, c] of [[-.24, .2, .7], [-.08, .04, -.7], [.08, .1, .8], [.22, -.06, -.6]]) shape(GEO.box, t, crack, a, .7, b, .24, .06, .06, 0, c);
        this.cover.set(R.key(x, y), t);
      } else if (has(L.ice, x, y)) {
        const ice = paint('#a6e6ff', { roughness: .04, transparent: true, opacity: .72 }), line = paint('#f4fcff', { roughness: .1 }), blue = paint('#3f6f9c');
        const cube = mesh(slab(rounded(rect(-.36, -.36, .36, .36), .1), .56, .09), ice, t);
        cube.castShadow = false;
        for (const [a, b, c] of [[-.12, -.16, .6], [.14, .12, -.5]]) shape(GEO.box, t, line, a, .58, b, .3, .03, .04, 0, c);
        for (const s of [-1, 1]) ball(t, blue, s * .12, .57, -.02, .055, .03, .07); // a face, still in there
        shape(GEO.box, t, blue, 0, .57, .18, .14, .03, .04);
        this.cover.set(R.key(x, y), t);
      } else continue;
      this.g.add(t);
    }
  }
  head() {
    const { w, h } = this.L, W = w / 2, H = h / 2, D = h + 1.7, S = SKINS[this.island], r = this.r;
    const skin = paint(S.skin), spot = paint(S.spot), tooth = paint(S.tooth, { roughness: .2 }), bone = paint('#efdcb4', { roughness: .4 });
    const lid = (this.lid = new T.Group()); lid.position.set(0, .8, -H - .7);
    mesh(slab(rounded(rect(-W - 1.05, -.35, W + 1.05, D), 1.1), 1.5, .4), skin, lid, 0, .1, 0);
    mesh(slab(rounded(rect(-W - .5, .2, W + .5, D - .6), .5), .16, .05), paint(S.gum, { roughness: .25 }), lid);
    mesh(slab(rounded(rect(-W - .1, .55, W + .1, D - 1), .4), .1, .03), paint(S.tile[1]), lid, 0, -.06, 0);
    const fang = (x, z, s) => { ball(lid, tooth, x, -.02, z, .17 * s, .3 * s, .15 * s); };
    for (let x = 0; x < w; x++) fang(x + .5 - W, D - .8, x % 2 ? 1 : 1.35);
    for (let y = 0; y < h; y++) for (const s of [-1, 1]) fang(s * (W + .28), y + .8, y % 2 ? .8 : 1.05);
    for (let i = 0; i < 7; i++) ball(lid, spot, r(W + .4, -W - .4), 1.58, r(D - 2, .4), r(.3, .12), .05, r(.3, .12));

    const ex = Math.min(1.25, W * .62), white = paint(this.boss ? '#ffe27a' : this.island === 2 ? '#f6e3c8' : '#fffdf5', { roughness: .12 });
    const places = [[-ex, 1.15, D - .05, .78], [ex, 1.15, D - .05, .78]];
    if (this.island === 2) places.push([0, 1.68, D - .25, .4]);
    if (this.island === 2 && w > 4) places.push([-ex - 1, 1.35, D - .25, .34], [ex + 1, 1.35, D - .25, .3]);
    this.eyes = places.map(([x, y, z, s]) => {
      const e = new T.Group(); e.position.set(x, y, z); e.scale.setScalar(s / .78);
      ball(e, spot, 0, -.12, -.3, .84);
      const globe = ball(e, white, 0, 0, 0, .78), q = new T.Group();
      e.add(q);
      ball(q, paint(S.iris, { roughness: .08 }), 0, 0, .45, .4);
      if (this.island === 2) ball(q, paint('#120008'), 0, 0, .74, .12, .26, .1);
      ball(q, paint('#ffffff', { emissive: '#ffffff' }), -.13, .17, .81, .1);
      lid.add(e);
      return { g: e, q, globe };
    });
    if (this.island >= 1 || this.boss) { // angry brows
      for (const s of [-1, 1]) shape(GEO.box, lid, paint(this.island === 1 ? '#e8f4fb' : '#3b0a1c'), s * ex, 1.98, D + .05, 1.05, .2, .3, 0, 0, s * .32);
    }
    if (this.island === 1) for (const s of [-1, 1]) {
      shape(GEO.cone, lid, bone, s * (W + .8), 1.75, D - .7, .3, 1.2, .3, .5, 0, -s * .7);
      ball(lid, paint('#eef8ff', { roughness: .9 }), s * (W + .45), 1.45, D - .3, .5, .3, .45);
    }
    if (this.island === 2) {
      const stitch = paint('#3b0a1c');
      for (let i = 0; i < 6; i++) shape(GEO.box, lid, stitch, -W + i * .42, 1.6, D - 1.3 + Math.sin(i) * .1, .06, .07, .5, 0, r(.3, -.3));
      for (let i = 0; i < 4; i++) shape(GEO.cone, lid, bone, r(W, -W), 1.8, r(D - 1, .6), .12, r(.7, .35), .12, .4, 0, r(.5, -.5));
    }
    if (this.boss) {
      const gold = paint('#f2c14e', { metalness: .5, roughness: .25 }), gem = paint('#d9133a', { roughness: .05 });
      const crown = new T.Group(); crown.position.set(0, 1.7, D - .95); crown.rotation.x = .8; lid.add(crown);
      shape(GEO.box, crown, gold, 0, 0, 0, 2.3, .3, .3);
      for (let i = -2; i <= 2; i++) {
        shape(GEO.cone, crown, gold, i * .52, .45, 0, .2, i ? .6 : .95, .2);
        ball(crown, gem, i * .52, .02, .18, .1);
      }
    }
    this.g.add(lid);
    lid.rotation.x = this.lidA;
  }

  sync(state) {
    for (const [k, t] of this.cover) t.visible = !state.broken.includes(k) && !state.melted.includes(k);
  }
  pos(key) {
    const [x, y] = key.split(',').map(Number);
    return [x + .5 - this.L.w / 2, .8, y + .5 - this.L.h / 2];
  }
  highlight(cells, color) { this.hot = cells; this.hotColor = color; }
  /* On a small screen the raised lid is folded down, so the board can be big. */
  setCompact(on) {
    this.squashTo = this.squash = on ? SQUASH : 1;
    this.fold();
  }
  fold() {
    this.lid.scale.z = this.squash;
    for (const e of this.eyes) e.g.scale.z = e.g.scale.x / this.squash;
  }
  slam() { this.lidT = 0; this.shut = true; }
  lift(a) { this.lidT = a; this.shut = false; }
  open() { this.lidT = OPEN; this.shut = false; }

  update(dt, look, blink) {
    this.t += dt;
    const calm = CC.calm(), e = ease(11, dt);
    this.lidA = lerp(this.lidA, this.lidT, ease(this.lidT === 0 ? 26 : 9, dt));
    this.lid.rotation.x = this.lidA + (calm || this.lidT !== OPEN ? 0 : Math.sin(this.t * 1.6) * .02);
    if (this.squashTo !== 1) {
      const to = this.lidT === OPEN ? this.squashTo : 1;
      if (Math.abs(to - this.squash) > .001) { this.squash = lerp(this.squash, to, ease(to === 1 ? 30 : 9, dt)); this.fold(); }
    }
    this.g.updateMatrixWorld();
    const v = V1, t = V2;
    for (const eye of this.eyes) {
      eye.g.getWorldPosition(v);
      t.copy(v).lerp(K.camera.position, .12);
      if (look) { t.x += clamp((look.x - v.x) * .25, -1.5, 1.5); t.z += clamp((look.z - v.z) * .12, -.6, 1.2); }
      eye.q.lookAt(t);
      eye.q.scale.y = lerp(eye.q.scale.y, this.shut || this.dead ? .1 : blink ? .1 : 1, Math.min(1, e * 2));
    }
    const pulse = calm ? 0 : Math.max(0, Math.sin(this.t * 3.4));
    for (const [k, tile] of this.cells) {
      const c = tile.color, to = this.hot && this.hot.has(k) ? C1.set(this.hotColor || '#ffe9a8') : tile.base;
      if (Math.abs(c.r - to.r) + Math.abs(c.g - to.g) + Math.abs(c.b - to.b) > .002) {
        c.lerp(to, Math.min(1, e * 1.5));
        tile.floor.setColorAt(tile.i, c); tile.floor.instanceColor.needsUpdate = true;
      }
      if (tile.mark) tile.mark.material.opacity = .6 + pulse * .4;
    }
  }
  dispose() { K.dispose(this.g); }
}
const V1 = new T.Vector3(), V2 = new T.Vector3(), C1 = new T.Color();
CC.Monster = Monster;
})();
