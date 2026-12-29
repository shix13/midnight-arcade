/* Nine environments: three islands, each with three acts. */
(function () {
'use strict';
const CC = window.CC, K = CC.kit, T = K.T, { seeded, Batch, GEO, mesh, shape, paint, texture, share } = K;
const TAU = Math.PI * 2;

const LOOK = [
  [ // Butterwick
    { sea: '#43b7cf', foam: '#bfeff2', top: '#9bd45a', side: '#b77a4b', shore: '#f3dda0', sky: '#fff8e2', under: '#7d9b58', sun: '#fff1d0', hi: .85, si: 2.1, fall: ['#ffc2dc', 'drift'] },
    { sea: '#d9795f', foam: '#ffd3a1', top: '#b9b84c', side: '#8e5438', shore: '#eab87a', sky: '#ffe0b3', under: '#8a5a3c', sun: '#ffb066', hi: .8, si: 2.3, fall: ['#ffd36b', 'drift'] },
    { sea: '#101c44', foam: '#46619c', top: '#3f6b58', side: '#3a2c3c', shore: '#5d6078', sky: '#9db6ff', under: '#3b3346', sun: '#c3d2ff', hi: 1, si: 1.5, fall: ['#ffef8a', 'rise'], night: 1 },
  ],
  [ // Mournfrost
    { sea: '#2f6f97', foam: '#c4e9f5', top: '#f6faff', side: '#7fa6bf', shore: '#acd3e6', sky: '#e8f6ff', under: '#6f8fa8', sun: '#fff4e6', hi: .9, si: 2.2, fall: ['#ffffff', 'snow'] },
    { sea: '#7893a6', foam: '#d9e4ec', top: '#d4e0ea', side: '#64788a', shore: '#93a9b8', sky: '#dfe9f2', under: '#5a6672', sun: '#e4efff', hi: .9, si: 1.95, fall: ['#f2f7ff', 'blizzard'] },
    { sea: '#1d0f2e', foam: '#c73b6b', top: '#6f86ad', side: '#3b3558', shore: '#7a4f7e', sky: '#ff9cc0', under: '#24345c', sun: '#ffd0dc', hi: .9, si: 1.6, fall: ['#ffd7e4', 'snow'], night: 1 },
  ],
  [ // The Gullet
    { sea: '#3a0716', foam: '#92283f', top: '#bd5863', side: '#6b1626', shore: '#8c2b3d', sky: '#ffd0c4', under: '#5a1020', sun: '#ffe2d0', hi: .8, si: 1.8, fall: ['#ff9d8a', 'rise'] },
    { sea: '#4f7416', foam: '#c6f04d', top: '#93594b', side: '#4a2a1c', shore: '#6f7a2a', sky: '#e6ffb0', under: '#4a3320', sun: '#f3ffd0', hi: .8, si: 1.75, fall: ['#d4ff5e', 'rise'], night: 1 },
    { sea: '#160207', foam: '#e01b3c', top: '#4f2f45', side: '#33040d', shore: '#9c0f26', sky: '#ffe4dc', under: '#402030', sun: '#fff0e4', hi: 1, si: 2.15, fall: ['#c20a2c', 'rain'], night: 1, pulse: 1 },
  ],
];

const FALL = {};
function dot(kind) {
  if (!FALL[kind]) FALL[kind] = share(texture(64, 64, g => {
    g.fillStyle = '#fff'; g.beginPath();
    if (kind === 'rain') g.ellipse(32, 32, 7, 30, 0, 0, TAU);
    else if (kind === 'drift') g.ellipse(32, 32, 28, 14, .7, 0, TAU);
    else g.arc(32, 32, 22, 0, TAU);
    g.fill();
  }));
  return FALL[kind];
}

function groundTexture(island, r) {
  return texture(512, 512, g => {
    g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, 512, 512);
    if (island === 0) {
      for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#f7f7f7' : '#e2e2e2'; g.fillRect(i * 128, 0, 128, 512); }
      g.lineWidth = 3; g.lineCap = 'round';
      for (let i = 0; i < 420; i++) {
        const x = r(500, 6), y = r(500, 14);
        g.strokeStyle = r() < .5 ? '#cdcdcd' : '#ffffff';
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + r(5, -5), y - r(11, 5)); g.stroke();
      }
    } else if (island === 1) {
      g.fillStyle = '#f8f8f8';
      for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(r(470, 42), r(480, 32), r(42, 16), r(20, 8), 0, 0, TAU); g.fill(); }
      g.strokeStyle = '#cfd4da'; g.lineWidth = 2;
      for (let i = 0; i < 16; i++) {
        let x = r(460, 50), y = r(460, 50);
        g.beginPath(); g.moveTo(x, y);
        for (let j = 0; j < 5; j++) { x += r(26, -26); y += r(26, -26); g.lineTo(x, y); }
        g.stroke();
      }
    } else {
      for (let i = 0; i < 90; i++) { g.fillStyle = r() < .5 ? '#dcd3d3' : '#f4eaea'; g.beginPath(); g.ellipse(r(480, 32), r(480, 32), r(30, 9), r(16, 7), r(3), 0, TAU); g.fill(); }
      g.strokeStyle = '#a66a78'; g.lineCap = 'round';
      const vein = (x, y, a, w) => {
        if (w < 1.2) return;
        const nx = x + Math.cos(a) * 30, ny = y + Math.sin(a) * 30;
        g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + nx) / 2 + r(9, -9), (y + ny) / 2 + r(9, -9), nx, ny); g.stroke();
        vein(nx, ny, a + r(.6, -.6), w * .8);
        if (r() < .3) vein(nx, ny, a + 1.2, w * .6);
      };
      for (let i = 0; i < 12; i++) vein(r(512), r(512), r(TAU), r(7, 4));
    }
  });
}

/* Props: [draw, footprint radius, height]. */
const face = (b, x, y, z, s, eye = '#24121f') => {
  for (const i of [-1, 1]) b.add('box', eye, x + i * .13 * s, y, z, .07 * s, .1 * s, .03);
  b.add('box', eye, x, y - .17 * s, z, .16 * s, .05 * s, .03);
};
const PROPS = [
  {
    big: [
      [(b, r, L) => { // cottage
        const wall = r.pick(['#f6e2c0', '#f4c7b8', '#cfe0ea', '#f3d68a']), glow = L.night ? '#ffd66b' : '#6d93a6';
        b.add('box', wall, 0, .6, 0, 1.7, 1.2, 1.4).add('roof', r.pick(['#b9463c', '#7a4a8c', '#4c6f8f']), 0, 1.68, 0, 1.4, 1, 1.22);
        b.add('box', '#6b3e28', 0, .36, .72, .4, .72, .06).add('box', glow, -.52, .72, .72, .32, .3, .05).add('box', glow, .52, .72, .72, .32, .3, .05);
        b.add('box', '#8d6a5a', .48, 1.85, -.25, .26, .6, .26);
      }, 1.35, 2.2],
      [(b, r) => { // tree
        const green = r.pick(['#3f9b4f', '#58ad4c', '#2f8560']);
        b.add('cyl', '#7a4b2a', 0, .6, 0, .17, 1.2, .17).add('ico', green, 0, 1.6, 0, .85, .8, .85).add('ico', green, .5, 1.3, .2, .5).add('ico', green, -.5, 1.35, .1, .5);
        for (let i = 0; i < 4; i++) b.add('ico', '#e84a4a', r(.7, -.7), r(1.9, 1.4), .66, .1);
      }, .9, 2.3],
      [(b, r, L) => { // street lamp
        b.add('cyl', '#3b3040', 0, .85, 0, .07, 1.7, .07).add('box', L.night ? '#ffe38a' : '#e7d9b0', 0, 1.8, 0, .32, .36, .32).add('roof', '#3b3040', 0, 2.08, 0, .3, .2, .3);
      }, .35, 2.2],
    ],
    small: [
      [(b, r) => { // flowers
        for (let i = 0; i < 5; i++) {
          const x = r(.4, -.4), z = r(.4, -.4);
          b.add('box', '#4a9b46', x, .12, z, .04, .24, .04).add('rock', r.pick(['#ff7aa8', '#fff27a', '#ffffff', '#a98bff']), x, .27, z, .11, .08, .11);
        }
      }, .5, .35],
      [b => { for (const x of [-.5, 0, .5]) b.add('box', '#f3e6cf', x, .28, 0, .11, .56, .11); b.add('box', '#f3e6cf', 0, .36, 0, 1.2, .1, .06); }, .6, .6],
      [(b, r) => b.add('ico', r.pick(['#3f9b4f', '#5aa845']), 0, .22, 0, .42, .34, .4).add('ico', '#2f8560', .34, .14, .12, .25), .5, .5],
    ],
  },
  {
    big: [
      [(b, r) => { // pine
        const g = r.pick(['#2f5f66', '#3b6f6a', '#274f5e']);
        b.add('cyl', '#5b4436', 0, .3, 0, .16, .6, .16);
        for (const [y, s] of [[.9, .82], [1.4, .63], [1.85, .44]]) b.add('cone', g, 0, y, 0, s, .85, s).add('cone', '#eef6fb', 0, y + .27, 0, s * .45, .32, s * .45);
      }, .85, 2.3],
      [b => { // frozen chums
        b.add('box', '#9fd8ec', 0, .7, 0, 1.15, 1.4, .9, 0, 0, .08).add('box', '#6f8fb8', 0, .66, .44, .62, .6, .06);
        face(b, 0, .74, .5, 1.3); b.add('box', '#6f8fb8', .4, .92, .44, .26, .1, .06, 0, 0, .6);
      }, .85, 1.5],
      [(b, r, L) => { // hut
        b.add('box', '#8a5a3e', 0, .5, 0, 1.6, 1, 1.3).add('roof', '#f1f7fb', 0, 1.38, 0, 1.32, .8, 1.15);
        b.add('box', L.night ? '#ff9a5a' : '#39495a', 0, .45, .67, .36, .5, .05);
      }, 1.25, 1.8],
    ],
    small: [
      [(b, r) => { for (let i = 0; i < 3; i++) b.add('gem', i % 2 ? '#7cc4e0' : '#bfe8f6', r(.35, -.35), .3, r(.35, -.35), .18, r(.6, .35), .18, 0, 0, r(.4, -.4)); }, .5, .7],
      [b => { b.add('ico', '#f4f9fd', 0, .3, 0, .36).add('ico', '#f4f9fd', 0, .78, 0, .26).add('cone', '#e9853b', 0, .78, .3, .06, .22, .06, Math.PI / 2); face(b, 0, .86, .24, .7); }, .4, 1],
      [b => b.add('rock', '#8099ab', 0, .2, 0, .42, .36, .4).add('rock', '#eef6fb', 0, .4, 0, .3, .16, .28), .45, .5],
    ],
  },
  {
    big: [
      [(b, r) => { for (const [z, s] of [[-.6, .9], [0, 1.15], [.6, .85]]) b.add('arch', '#ead9b8', 0, 0, z, s, s * r(1.7, 1.3), 2.2); }, 1.2, 1.8],
      [(b, r) => { // pile of the eaten
        for (let i = 0; i < 7; i++) b.add('rock', r.pick(['#8c1830', '#b5324a', '#d4707c']), r(.6, -.6), r(.7, .2), r(.5, -.5), r(.5, .3));
        b.add('box', '#c98a9c', .1, .85, .4, .6, .55, .3, -.3, 0, .25); face(b, .1, .93, .58, 1.3);
        b.add('cyl', '#ead9b8', -.5, .9, .1, .07, .8, .07, 0, 0, .7).add('ico', '#f4e9d2', -.82, 1.2, .1, .13);
      }, .95, 1.3],
      [(b, r) => { // tooth
        b.add('ico', '#7e1c30', 0, .1, 0, .7, .3, .7).add('cone', r.pick(['#f1e3c2', '#d8c49a']), 0, .85, 0, .42, 1.6, .42, r(.2, -.2), 0, r(.3, -.3));
      }, .7, 1.7],
    ],
    small: [
      [b => { b.add('ico', '#e8dcc0', 0, .26, 0, .3, .27, .28).add('box', '#e8dcc0', 0, .07, .14, .3, .14, .18); for (const i of [-1, 1]) b.add('box', '#2a0610', i * .12, .28, .26, .12, .12, .08); }, .4, .5],
      [(b, r) => { for (let i = 0; i < 4; i++) { const s = r(.26, .12), x = r(.35, -.35), z = r(.35, -.35); b.add('ico', '#d98a6a', x, .05, z, s).add('ico', '#f3e37a', x, .05 + s * .8, z, s * .35); } }, .5, .4],
      [b => { for (let i = 0; i < 7; i++) b.add('ico', i % 2 ? '#e28496' : '#c85f78', -.5 + i * .17, .1, Math.sin(i * 1.3) * .17, .15); }, .6, .3],
    ],
  },
];

function landmark(island, g, L, anim) {
  if (island === 0) { // windmill
    shape(GEO.cyl, g, paint('#f0d9b5'), 0, 1.2, 0, .62, 2.4, .62);
    shape(GEO.cone, g, paint('#9c3f3a'), 0, 2.8, 0, .8, .8, .8);
    const hub = new T.Group(); hub.position.set(0, 2.15, .78); g.add(hub);
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4;
      shape(GEO.box, hub, paint('#fff6e2'), Math.cos(a) * .72, Math.sin(a) * .72, 0, 1.25, .26, .05, 0, 0, a);
    }
    K.ball(hub, paint('#5a3a2a'), 0, 0, .06, .15);
    anim.push(t => (hub.rotation.z = t * .7));
  } else if (island === 1) { // lighthouse
    for (let i = 0; i < 4; i++) { const s = .64 - i * .08; shape(GEO.cyl, g, paint(i % 2 ? '#f4f7fa' : '#b8384a'), 0, .38 + i * .72, 0, s, .74, s); }
    shape(GEO.cyl, g, paint('#ffe9a0', { emissive: '#caa23a' }), 0, 3.2, 0, .28, .4, .28);
    shape(GEO.cone, g, paint('#34445a'), 0, 3.62, 0, .44, .5, .44);
    const arm = new T.Group(); arm.position.y = 3.2; g.add(arm);
    const cone = new T.ConeGeometry(.55, 5, 16, 1, true); cone.rotateZ(Math.PI / 2); cone.translate(2.6, 0, 0);
    arm.add(new T.Mesh(cone, new T.MeshBasicMaterial({ color: '#fff2b8', transparent: true, opacity: L.night ? .2 : .1, depthWrite: false })));
    anim.push(t => (arm.rotation.y = t * .8));
  } else { // beating heart
    const h = new T.Group(); h.position.y = 1.1; g.add(h);
    const red = paint('#a5122c', { roughness: .15 }), dark = paint('#5f0b20', { roughness: .2 });
    K.ball(h, red, -.34, .3, 0, .7, .72, .66); K.ball(h, red, .4, .26, 0, .62, .66, .6); K.ball(h, red, .04, -.32, 0, .74, .8, .64);
    for (const [x, r] of [[-.4, .2], [.15, .16], [.55, .12]]) shape(GEO.cyl, h, dark, x, 1.05, 0, r, .7, r, 0, 0, -x * .6);
    anim.push(t => { const p = (t * 1.25) % 1; h.scale.setScalar(1 + Math.max(0, Math.sin(p * 14)) * Math.exp(-p * 5) * .22); });
  }
}

/*
  o.island, o.act, o.seed
  o.box    {x0,x1,z0,z1}: the part that must stay clear for play
  o.meals  gravestones to plant
  o.mini   small island for the map (no sea, no weather)
*/
function build(o) {
  const L = LOOK[o.island][o.act], r = seeded(o.seed || 1 + o.island * 9 + o.act), g = new T.Group(), anim = [];
  const { x0, x1, z0, z1 } = o.box, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hw = (x1 - x0) / 2, hd = (z1 - z0) / 2;
  const rx = hw + 3.3, rz = hd + 3;
  const bend = [r(TAU), r(TAU), r(TAU)];
  const edge = (a, grow = 0) => {
    const c = Math.cos(a), s = Math.sin(a), e = 2 / 3.2;
    const wob = 1 + .035 * Math.sin(a * 3 + bend[0]) + .025 * Math.sin(a * 7 + bend[1]) + .012 * Math.sin(a * 13 + bend[2]);
    return [cx + Math.sign(c) * Math.abs(c) ** e * (rx * wob + grow), cz + Math.sign(s) * Math.abs(s) ** e * (rz * wob + grow)];
  };
  const outline = grow => new T.Shape(Array.from({ length: 80 }, (_, i) => { const [x, z] = edge((i / 80) * TAU, grow); return new T.Vector2(x, -z); }).reverse());

  const under = new T.ExtrudeGeometry(outline(0), { depth: 1.5, bevelEnabled: false }); under.rotateX(-Math.PI / 2); under.translate(0, -1.5, 0);
  const tex = groundTexture(o.island, r); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(.13, .13);
  mesh(under, [new T.MeshLambertMaterial({ map: tex, color: L.top }), new T.MeshLambertMaterial({ color: L.side })], g).castShadow = false;
  const beach = new T.ExtrudeGeometry(outline(.75), { depth: .3, bevelEnabled: false }); beach.rotateX(-Math.PI / 2); beach.translate(0, -1.2, 0);
  mesh(beach, new T.MeshLambertMaterial({ color: L.shore }), g, 0, 0, 0, false);
  [1.2, 2].forEach((grow, i) => {
    const s = outline(grow); s.holes.push(new T.Path(outline(grow - .14).getPoints().reverse()));
    const fg = new T.ShapeGeometry(s); fg.rotateX(-Math.PI / 2);
    const foam = mesh(fg, new T.MeshBasicMaterial({ color: L.foam, transparent: true, depthWrite: false }), g, 0, -1.06 + i * .01, 0, false);
    anim.push(t => (foam.material.opacity = (.5 - i * .2) * (.7 + .3 * Math.sin(t * 1.4 - i * 1.8))));
  });
  if (!o.mini) {
    const sea = new T.PlaneGeometry(500, 500); sea.rotateX(-Math.PI / 2);
    mesh(sea, new T.MeshLambertMaterial({ color: L.sea }), g, cx, -1.1, cz, false);
  }

  const batch = new Batch(), used = [], P = PROPS[o.island];
  const free = (x, z, rad) => used.every(([a, b, c]) => Math.hypot(a - x, b - z) > c + rad);
  const inBox = (x, z, pad) => x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad;
  function spot(rad, height) {
    for (let i = 0; i < 90; i++) {
      const a = r(TAU), [ex, ez] = edge(a, -rad * .7), k = r(1, .62);
      const x = cx + (ex - cx) * k, z = cz + (ez - cz) * k;
      if (inBox(x, z, rad + .3) || !free(x, z, rad * .8)) continue;
      if (height > .8 && z > z1 - .5 && x > x0 - 1 && x < x1 + 1) continue; // nothing tall in front of the puzzle
      used.push([x, z, rad * .8]);
      return [x, z];
    }
    return null;
  }
  {
    const at = (o.mark ? [o.mark] : o.mini ? [[0, z0 - 1.2]] : [[x1 + 1.4, z0 + .2], [x0 - 1.4, z0 + .2]]).find(([x, z]) => free(x, z, 1));
    const mark = new T.Group(); mark.position.set(at[0], 0, at[1]); g.add(mark);
    landmark(o.island, mark, L, anim); used.push([at[0], at[1], 1.1]);
  }
  const area = rx + rz, count = (list, n) => {
    for (let i = 0; i < n; i++) {
      const [draw, rad, h] = list[i % list.length], at = spot(rad, h);
      if (at) draw(batch.at(at[0], 0, at[1], r(.35, -.35), r(1.15, .85)), r, L);
    }
  };
  // gentle: no black lamp posts, and plenty of flowers
  count(o.island ? P.big : [P.big[0], P.big[1], P.big[1], P.big[o.gentle ? 1 : 2], P.big[1]], Math.round(area * .85));
  // Every meal so far leaves a marker behind.
  for (let i = 0; i < (o.meals || 0); i++) {
    const at = spot(.3, .5); if (!at) break;
    batch.at(at[0], 0, at[1], r(.3, -.3));
    if (o.island === 2) batch.add('cyl', '#ead9b8', 0, .34, 0, .05, .68, .05).add('cyl', '#ead9b8', 0, .46, 0, .05, .4, .05, 0, 0, Math.PI / 2);
    else batch.add('box', '#8e8a99', 0, .28, 0, .4, .56, .12, 0, 0, r(.15, -.15)).add('box', '#5f5b6b', 0, .34, .07, .2, .05, .04);
  }
  count(o.gentle ? [P.small[0], P.small[0], P.small[2], P.small[0], P.small[1]] : P.small, Math.round(area * (o.gentle ? 3.2 : 2)));

  if (!o.mini) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + r(.2), [x, z] = edge(a, r(7, 2.8)), s = r(1.1, .55);
      batch.at(x, -1.1, z, r(TAU));
      batch.add('rock', L.side, 0, .05, 0, 1.2 * s, .5 * s, s).add('rock', L.shore, .1, .35 * s, 0, .8 * s, .25 * s, .7 * s);
      if (i % 3 === 0) P.small[i % P.small.length][0](batch.at(x, -1.1 + .5 * s, z, 0, s), r, L);
    }
  }
  batch.build(g);

  if (o.island === 2) {
    const flesh = paint('#a83a52', { roughness: .2 }), white = paint('#fff4e8', { roughness: .1 }), pupil = paint('#1c0716');
    for (let i = 0; i < (o.mini ? 5 : 9); i++) {
      const at = spot(.45, 1.2); if (!at) break;
      const stalk = new T.Group(); stalk.position.set(at[0], 0, at[1]); g.add(stalk);
      let joint = stalk; const joints = [];
      for (let j = 0; j < 4; j++) {
        const next = new T.Group(); next.position.y = j ? .3 : 0; joint.add(next);
        K.ball(next, flesh, 0, .15, 0, .2 - j * .03, .23, .2 - j * .03);
        joints.push(next); joint = next;
      }
      K.ball(joint, white, 0, .45, .04, .22); K.ball(joint, pupil, 0, .5, .23, .09);
      stalk.traverse(q => { q.castShadow = false; });
      K.bake(joints[2]); K.bake(stalk, [joints[2]]); // two moving parts are enough for a sway
      const bends = [[stalk, 0], [joints[2], 2]];
      anim.push(t => { for (const [q, j] of bends) { q.rotation.z = Math.sin(t * 1.3 + i + j * .7) * .24; q.rotation.x = Math.cos(t + i + j) * .14; } });
    }
  }

  if (!o.mini) {
    const [color, kind] = L.fall, N = kind === 'blizzard' ? 420 : kind === 'snow' ? 200 : kind === 'rain' ? 120 : 70;
    const geo = new T.BufferGeometry(), pos = new Float32Array(N * 3), phase = new Float32Array(N), W = rx + 5, D = rz + 5;
    for (let i = 0; i < N; i++) { pos.set([cx + r(W, -W), r(8), cz + r(D, -D)], i * 3); phase[i] = r(TAU); }
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    const pts = new T.Points(geo, new T.PointsMaterial({ color, map: dot(kind), size: kind === 'rain' ? .3 : kind === 'drift' ? .19 : .14, transparent: true, depthWrite: false, opacity: .8 }));
    pts.frustumCulled = false; g.add(pts);
    const vx = { drift: .5, rise: 0, snow: .2, blizzard: 2.2, rain: 0 }[kind], vy = { drift: -.45, rise: .4, snow: -.8, blizzard: -1.3, rain: -4.5 }[kind];
    anim.push((t, dt) => {
      if (CC.calm()) return;
      for (let i = 0; i < N; i++) {
        const j = i * 3;
        pos[j] += (vx + Math.sin(t * 1.2 + phase[i]) * .3) * dt; pos[j + 1] += vy * dt;
        if (pos[j + 1] < 0) pos[j + 1] += 8; else if (pos[j + 1] > 8) pos[j + 1] -= 8;
        if (pos[j] > cx + W) pos[j] -= 2 * W;
      }
      geo.attributes.position.needsUpdate = true;
    });
  }

  K.scene.add(g);
  let t = 0;
  return {
    group: g, look: L, edge,
    apply() {
      K.scene.background.set(L.sea);
      K.hemi.color.set(L.sky); K.hemi.groundColor.set(L.under); K.hemi.intensity = L.hi;
      K.sun.color.set(L.sun); K.sun.intensity = L.si;
    },
    update(dt) {
      t += dt;
      for (const f of anim) f(t, dt);
      if (L.pulse && !CC.calm()) K.hemi.intensity = L.hi + Math.max(0, Math.sin(t * 7.5)) * Math.exp(-((t * 1.2) % 1) * 4) * .18;
    },
    dispose() { K.dispose(g); },
  };
}

CC.worlds = { build, LOOK };
})();
