/* Renderer, camera, lights, shared materials and small geometry helpers. */
(function () {
'use strict';
const CC = window.CC, T = window.THREE;
const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (rate, dt) => 1 - Math.exp(-dt * rate);
const pick = a => a[Math.floor(Math.random() * a.length)];
function seeded(seed) {
  let s = (seed + 11) * 2654435761 >>> 0;
  const r = (a = 1, b = 0) => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return b + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (a - b);
  };
  r.pick = a => a[Math.floor(r() * a.length)];
  return r;
}

const canvas = document.getElementById('c');
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 1, 400);
scene.background = new T.Color('#79c7df');
{
  const env = new T.Scene();
  env.add(new T.Mesh(new T.SphereGeometry(20, 16, 8), new T.MeshBasicMaterial({ color: '#a08478', side: T.BackSide })));
  for (const [x, y, z, s, c] of [[-6, 9, 3, 5, 4], [8, 7, -4, 3, 2.5]]) {
    const m = new T.Mesh(new T.BoxGeometry(s, .2, s), new T.MeshBasicMaterial());
    m.material.color.setScalar(c); m.position.set(x, y, z); m.lookAt(0, 0, 0); m.rotateX(Math.PI / 2); env.add(m);
  }
  scene.environment = new T.PMREMGenerator(renderer).fromScene(env, .03).texture;
}
const hemi = new T.HemisphereLight('#fff6e0', '#8a6a5a', .85), sun = new T.DirectionalLight('#fff3dc', 2.3);
sun.castShadow = true;
Object.assign(sun.shadow, { radius: 4, bias: -.0006, normalBias: .03 });
sun.shadow.camera.far = 80;
scene.add(hemi, sun, sun.target);

const shared = new Set();
const share = o => (shared.add(o), o);
const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .36, envMapIntensity: .5, ...o });
const cache = new Map();
function paint(color, o) {
  const k = color + JSON.stringify(o || '');
  if (!cache.has(k)) cache.set(k, share(mat(color, o)));
  return cache.get(k);
}
const GEO = {
  ball: share(new T.SphereGeometry(1, 22, 14)), small: share(new T.SphereGeometry(1, 12, 8)),
  cyl: share(new T.CylinderGeometry(1, 1, 1, 14)), cone: share(new T.ConeGeometry(1, 1, 12)),
  box: share(new T.BoxGeometry(1, 1, 1)), plane: share(new T.PlaneGeometry(1, 1)),
  ring: share(new T.TorusGeometry(1, .24, 8, 22)),
};
function mesh(geo, m, parent, x = 0, y = 0, z = 0, cast = true) {
  const o = new T.Mesh(geo, m);
  o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true;
  if (parent) parent.add(o);
  return o;
}
function ball(parent, m, x, y, z, a, b = a, c = a) {
  const o = mesh(a < .32 ? GEO.small : GEO.ball, m, parent, x, y, z);
  o.scale.set(a, b, c);
  return o;
}
function shape(geo, parent, m, x, y, z, a, b, c, rx = 0, ry = 0, rz = 0) {
  const o = mesh(geo, m, parent, x, y, z);
  o.scale.set(a, b, c); o.rotation.set(rx, ry, rz);
  return o;
}
function texture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h; draw(c.getContext('2d'));
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function rounded(pts, r, path = new T.Shape()) {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n];
    const u = Math.hypot(a[0] - b[0], a[1] - b[1]), v = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const p = [b[0] + ((a[0] - b[0]) / u) * r, b[1] + ((a[1] - b[1]) / u) * r], q = [b[0] + ((c[0] - b[0]) / v) * r, b[1] + ((c[1] - b[1]) / v) * r];
    if (i) path.lineTo(p[0], -p[1]); else path.moveTo(p[0], -p[1]);
    path.quadraticCurveTo(b[0], -b[1], q[0], -q[1]);
  }
  path.closePath();
  return path;
}
function slab(s, h, b = .07, seg = 3) {
  const g = new T.ExtrudeGeometry(s, { depth: h - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: seg, curveSegments: 8 });
  g.rotateX(-Math.PI / 2); g.translate(0, b, 0);
  return g;
}
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/* Scenery is baked into one mesh, so a whole island costs one draw call. */
const PROTO = {
  box: new T.BoxGeometry(1, 1, 1), cone: new T.ConeGeometry(1, 1, 7), roof: new T.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4),
  cyl: new T.CylinderGeometry(1, 1, 1, 7), taper: new T.CylinderGeometry(.68, 1, 1, 9), ico: new T.IcosahedronGeometry(1, 1),
  rock: new T.DodecahedronGeometry(1, 0), arch: new T.TorusGeometry(1, .09, 5, 14, Math.PI), gem: new T.OctahedronGeometry(1, 0),
};
for (const k of Object.keys(PROTO)) if (PROTO[k].index) PROTO[k] = PROTO[k].toNonIndexed();
class Batch {
  constructor() { this.p = []; this.c = []; this.base = new T.Matrix4(); }
  at(x, y, z, turn = 0, s = 1) {
    this.base.compose(new T.Vector3(x, y, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), turn), new T.Vector3(s, s, s));
    return this;
  }
  add(kind, color, x, y, z, a = 1, b = a, c = a, rx = 0, ry = 0, rz = 0) {
    const M = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(a, b, c)).premultiply(this.base);
    const src = PROTO[kind].attributes.position, v = new T.Vector3(), col = new T.Color(color);
    for (let i = 0; i < src.count; i++) {
      v.fromBufferAttribute(src, i).applyMatrix4(M);
      this.p.push(v.x, v.y, v.z); this.c.push(col.r, col.g, col.b);
    }
    return this;
  }
  build(parent, o = {}) {
    if (!this.p.length) return null;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals();
    return mesh(g, new T.MeshLambertMaterial({ vertexColors: true, ...o }), parent);
  }
}

/*
  Everything under `root` that never moves on its own becomes one mesh for each kind of material.
  `loose` lists what does move; it, and whatever hangs from it, is left alone.
*/
const colourless = new Map();
function standIn(m) { // paints that differ only in colour share one material, and the colour goes on the corners
  const k = `${m.type}|${m.roughness}|${m.metalness}|${m.envMapIntensity}`;
  if (!colourless.has(k)) colourless.set(k, share(new T.MeshStandardMaterial({ vertexColors: true, roughness: m.roughness, metalness: m.metalness, envMapIntensity: m.envMapIntensity })));
  return colourless.get(k);
}
function bake(root, loose = []) {
  const keep = new Set(loose.filter(Boolean)), sets = new Map();
  root.updateMatrixWorld(true);
  const back = new T.Matrix4().copy(root.matrixWorld).invert();
  (function walk(o) {
    for (const q of o.children) {
      if (keep.has(q) || !q.visible) continue;
      walk(q);
      if (!q.isMesh || q.isInstancedMesh || q.children.length) continue;
      const m = q.material;
      if (!m.isMeshStandardMaterial || m.map || m.transparent || m.emissive.getHex()) continue;
      // too small for its shadow to be seen
      const tiny = Math.max(q.scale.x, q.scale.y, q.scale.z) < .125 && q.geometry !== GEO.box;
      const to = standIn(m), k = to.uuid + (q.castShadow && !tiny);
      if (!sets.has(k)) sets.set(k, { to, cast: q.castShadow && !tiny, list: [] });
      sets.get(k).list.push(q);
    }
  })(root);
  for (const { to, cast, list } of sets.values()) {
    let nv = 0, ni = 0;
    for (const q of list) { const n = q.geometry.attributes.position.count; nv += n; ni += q.geometry.index ? q.geometry.index.count : n; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let v = 0, i = 0;
    for (const q of list) {
      const g = q.geometry, p = g.attributes.position, n = g.attributes.normal, c = q.material.color;
      const M = new T.Matrix4().multiplyMatrices(back, q.matrixWorld), e = M.elements, r = new T.Matrix3().getNormalMatrix(M).elements;
      for (let j = 0; j < p.count; j++) {
        const x = p.getX(j), y = p.getY(j), z = p.getZ(j), a = n.getX(j), b = n.getY(j), d = n.getZ(j), o = (v + j) * 3;
        P[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        const nx = r[0] * a + r[3] * b + r[6] * d, ny = r[1] * a + r[4] * b + r[7] * d, nz = r[2] * a + r[5] * b + r[8] * d, len = Math.hypot(nx, ny, nz) || 1;
        N[o] = nx / len; N[o + 1] = ny / len; N[o + 2] = nz / len;
        C[o] = c.r; C[o + 1] = c.g; C[o + 2] = c.b;
      }
      if (g.index) for (let j = 0; j < g.index.count; j++) I[i++] = v + g.index.getX(j);
      else for (let j = 0; j < p.count; j++) I[i++] = v + j;
      v += p.count;
      q.parent.remove(q);
      if (!shared.has(g)) g.dispose();
      if (!shared.has(q.material)) q.material.dispose();
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3));
    g.setIndex(new T.BufferAttribute(I, 1));
    mesh(g, to, root, 0, 0, 0, cast);
  }
}
function dispose(obj) {
  if (!obj) return;
  if (obj.parent) obj.parent.remove(obj);
  obj.traverse(o => {
    if (o.isInstancedMesh) o.dispose();
    if (o.geometry && !o.isSprite && !shared.has(o.geometry)) o.geometry.dispose();
    for (const m of [].concat(o.material || [])) {
      if (shared.has(m)) continue;
      if (m.map && !shared.has(m.map)) m.map.dispose();
      m.dispose();
    }
  });
}

/* Camera: eases toward a target, with shake. */
const view = {
  dir: new T.Vector3(0, Math.cos(.62), Math.sin(.62)), target: new T.Vector3(), want: new T.Vector3(), dist: 30, wantDist: 30, shake: 0,
  look(t, d, now) {
    this.want.copy(t); this.wantDist = d;
    if (now) { this.target.copy(t); this.dist = d; this.apply(); }
  },
  apply() {
    camera.position.copy(this.target).addScaledVector(this.dir, this.dist);
    camera.lookAt(this.target);
    if (this.shake) { const s = this.shake * .26; camera.position.x += rnd(s, -s); camera.position.y += rnd(s, -s); camera.position.z += rnd(s, -s); }
    camera.updateMatrixWorld();
  },
  step(dt) {
    this.target.lerp(this.want, ease(4, dt)); this.dist = lerp(this.dist, this.wantDist, ease(4, dt));
    this.shake = Math.max(0, this.shake - dt * 2.2);
    this.apply();
  },
  bump(v) { if (!CC.calm()) this.shake = Math.max(this.shake, v); },
  /* Target and distance that keep every point on screen between the top and bottom margins. */
  fit(points, top = 80, bottom = 90, left = 0, right = 0) {
    const c = camera.clone(), v = new T.Vector3(), t = new T.Vector3();
    c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix();
    const hi = 1 - (2 * top) / innerHeight, lo = -1 + (2 * bottom) / innerHeight;
    const mid = (left - right) / innerWidth, room = 1.92 * Math.max(.3, 1 - (left + right) / innerWidth);
    let d = 30;
    for (let i = 0; i < 28; i++) {
      c.position.copy(t).addScaledVector(this.dir, d); c.lookAt(t); c.updateMatrixWorld();
      let a = 9, b = -9, f = 9, e = -9;
      for (const p of points) { v.set(p[0], p[1], p[2]).project(c); a = Math.min(a, v.x); b = Math.max(b, v.x); f = Math.min(f, v.y); e = Math.max(e, v.y); }
      const u = d * Math.tan((c.fov * Math.PI) / 360);
      t.x += ((a + b) / 2 - mid) * u * c.aspect * .8;
      t.z -= ((f + e) / 2 - (hi + lo) / 2) * u * .9;
      d = clamp(d * lerp(1, Math.max((b - a) / room, (e - f) / (hi - lo)), .7), 5, 260);
    }
    return { t, d };
  },
};

/* Graphics step down automatically on slow devices. */
const quality = {
  level: 2, frames: 0, time: 0, grace: 2,
  set(n) {
    this.level = n;
    const phone = matchMedia('(pointer:coarse)').matches;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, (phone ? [.85, 1.5, 2] : [.75, 1, 2])[n]));
    sun.castShadow = n > 0;
    const size = n > 1 ? 2048 : phone ? 768 : 1024;
    if (sun.shadow.mapSize.x !== size) {
      sun.shadow.mapSize.set(size, size);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
    resize();
  },
  choose() {
    const g = CC.Save.data.set.gfx;
    this.grace = 2; this.frames = this.time = 0;
    this.set(g === 'high' ? 2 : g === 'low' ? 0 : matchMedia('(pointer:coarse)').matches ? 1 : 2);
  },
  sample(dt) {
    if (CC.Save.data.set.gfx !== 'auto' || !this.level || document.hidden) return;
    if (this.grace > 0) { this.grace -= dt; return; }
    this.frames++; this.time += dt;
    if (this.time < 2.5) return;
    const fps = this.frames / this.time;
    this.frames = this.time = 0;
    if (fps < 34) { this.grace = 1; this.set(fps < 14 ? 0 : this.level - 1); }
  },
};
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
function light(t, radius) {
  Object.assign(sun.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius });
  sun.shadow.camera.updateProjectionMatrix();
  sun.target.position.copy(t);
  sun.position.set(t.x - 9, t.y + 24, t.z + 7);
}
const SV = new T.Vector3();
function screen(x, y, z) {
  SV.set(x, y, z).project(camera);
  return [((SV.x + 1) / 2) * innerWidth, ((1 - SV.y) / 2) * innerHeight];
}

CC.kit = { T, rnd, lerp, clamp, ease, pick, seeded, canvas, renderer, scene, camera, hemi, sun, share, mat, paint, GEO, mesh, ball, shape, texture, rounded, slab, rect, Batch, bake, dispose, view, quality, resize, light, screen };
})();
