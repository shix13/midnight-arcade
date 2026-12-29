/*
  The landing page: the game's own world and its own chums, on a day when nothing is wrong.
  It can be played. The family is a perfect fit for the picnic blanket: drag them on, or tap them.
*/
(function () {
'use strict';
const CC = window.CC, K = CC.kit, T = K.T, U = CC.ui, G = CC.gore, Au = CC.audio, { $ } = U;
const { clamp, rnd, pick, paint, shape, ball, GEO } = K;
const W = 4, H = 3, TRAY = .9;
// `seat` is where a tap sends them. wide and tall say where each waits on either shape of screen.
const FAMILY = [
  { id: 'mama', col: '#ff6fa5', hat: 'bun', lashes: true, c: [[0, 0], [1, 0], [0, 1], [1, 1]], seat: [0, 0], note: 'chime' },
  { id: 'papa', col: '#4a6cf7', hat: 'cap', moustache: true, c: [[0, 0], [1, 0], [0, 1], [1, 1]], seat: [2, 0], note: 'chime', wide: [3.75, -.35], tall: [-1.4, 3.35] },
  { id: 'bo', col: '#2fc46e', c: [[0, 0], [1, 0]], seat: [0, 2], note: 'giggle', wide: [-1.15, 2.75], tall: [1.3, 2.75] },
  { id: 'packer', col: '#e9b58c', hat: 'chef', c: [[0, 0]], seat: [2, 2], note: 'love', wide: [.85, 2.75], tall: [.65, 4.05] },
  { id: 'pip', col: '#ffe066', hat: 'bow', lashes: true, c: [[0, 0]], seat: [3, 2], note: 'giggle', wide: [2.45, 2.75], tall: [2.05, 4.05] },
];
const PETALS = ['#ffffff', '#fff27a', '#bfe3ff', '#ffd0a8'];

let cloth = null;
function gingham() {
  if (cloth) return cloth;
  const tex = K.texture(128, 128, g => {
    g.fillStyle = '#fff6e2'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(74,128,184,.30)';
    g.fillRect(0, 0, 64, 128); g.fillRect(0, 0, 128, 64);
  });
  tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(1.6, 1.6);
  cloth = K.share(K.mat('#ffffff', { map: tex, roughness: .9 }));
  K.share(tex);
  return cloth;
}

class Home {
  constructor() {
    this.home = true; this.t = 0; this.blink = 2; this.drag = null; this.idle = 0; this.waved = 0; this.together = false;
    this.ptr = new T.Vector3(0, 0, 9);
    G.clear();
    this.props = this.picnic();
    this.kin = FAMILY.map((f, i) => {
      const p = new CC.Chum({ c: f.c, col: f.col, hat: f.hat, lashes: f.lashes, moustache: f.moustache, tier: 0, seed: i * 5 + 2, sharp: true, hatOnTop: true });
      p.who = { name: f.id }; p.def = f; p.at = null; p.scale = TRAY;
      p.g.scale.setScalar(TRAY);
      p.set('glad');
      return p;
    });
    this.seat(this.kin[0], FAMILY[0].seat); // one is already sitting, to show how
    // once you know how it ends, it is a lullaby
    Au.music(CC.Save.data.endings.length ? 'title' : 'picnic');
    Au.ambience('meadow');
    Au.mood(0);
    const n = CC.Save.next(), pending = CC.pendingEnding(), done = CC.Save.level(35).won;
    $('begin').textContent = pending ? 'Continue' : !CC.Save.count('won') ? 'Play' : done ? 'Play again' : `Continue: level ${n + 1}`;
    $('rank').hidden = !CC.Save.count('won');
    $('rank').innerHTML = `${U.icon('star')} ${CC.Save.totalStars()} of 108`;
    $('begin').classList.remove('ready');
    $('homehint').textContent = 'Drag or tap the family onto the blanket';
    U.hud('title'); U.tip('');
    this.resize();
    for (const p of this.kin) p.pos.copy(p.placed ? p.spot : p.home);
  }

  picnic() {
    const g = new T.Group(), line = paint('#f3ead6', { roughness: .95 }), patch = paint('#d5e4ee', { roughness: .95 });
    K.mesh(K.slab(K.rounded(K.rect(-W / 2 - .38, -H / 2 - .38, W / 2 + .38, H / 2 + .38), .22), .09, .03), gingham(), g, 0, 0, 0, false);
    this.tiles = new Map();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { // the squares to fill
      const m = K.mat((x + y) % 2 ? '#d5e4ee' : '#f3ead6', { roughness: .95, transparent: true, opacity: .78 });
      const tile = K.mesh(K.slab(K.rounded(K.rect(-.45, -.45, .45, .45), .12), .05, .015), m, g, x + .5 - W / 2, .075, y + .5 - H / 2, false);
      tile.userData.base = m.color.clone();
      this.tiles.set(x + ',' + y, tile);
    }
    const b = new T.Group(); b.position.set(-W / 2 + .1, 0, -H / 2 - 1.05); b.rotation.y = .25; g.add(b);
    const wicker = paint('#b98050', { roughness: .9 }), rim = paint('#9a6238', { roughness: .9 }), bread = paint('#e3a95c', { roughness: .8 });
    shape(GEO.box, b, wicker, 0, .3, 0, 1, .55, .62);
    shape(GEO.box, b, rim, 0, .58, 0, 1.1, .1, .7);
    shape(GEO.ring, b, rim, 0, .64, 0, .36, .4, .36);
    ball(b, bread, .2, .68, .06, .3, .17, .18);
    ball(b, paint('#e8584a'), -.24, .69, .12, .16);
    ball(b, line, -.7, .1, .3, .22, .05, .22); ball(b, patch, -.7, .16, .3, .12, .06, .12); // a plate and a cup
    K.scene.add(g);
    return g;
  }

  /* ---------- layout ---------- */
  resize() {
    const side = innerWidth / innerHeight >= 1.1;
    for (const p of this.kin) {
      const [x, z] = side ? p.def.wide || [-3.75, -.35] : p.def.tall || [-1.4, 5.4];
      p.home.set(x, 0, z);
    }
    const box = side ? { x0: -3, x1: 5, z0: -2.2, z1: 3.5 } : { x0: -3, x1: 3.3, z0: -2.75, z1: 4.7 };
    // ground enough that a tall or a wide screen never runs off the island into empty sea
    const ground = side ? { x0: -6.5, x1: 5.6, z0: -2.6, z1: 4.2 } : { x0: -3.2, x1: 3.4, z0: -3, z1: 5.4 };
    if (this.world) this.world.dispose();
    this.world = CC.worlds.build({ island: 0, act: 0, box: ground, meals: 0, seed: 7, gentle: true, mark: side ? [3.2, -4.1] : [4.1, -3.1] });
    this.world.apply();
    K.hemi.intensity = .98;
    const a = side ? .68 : .6;
    K.view.dir.set(0, Math.cos(a), Math.sin(a));
    const logo = $('logo').getBoundingClientRect(), menu = $('menu').getBoundingClientRect();
    const points = [[box.x0, 0, box.z0], [box.x1, 0, box.z0], [box.x0, 0, box.z1], [box.x1, 0, box.z1]];
    if (side) points.push([3.2, 3, -4.1]);        // room for the windmill
    else points.push([-1.9, .85, -2.85]);         // and for the basket, under the words
    const fit = side
      ? K.view.fit(points, 12, 12, Math.max(logo.right, menu.right) + 8, 8)
      : K.view.fit(points, logo.bottom + 6, innerHeight - menu.top + 6);
    K.view.look(fit.t, fit.d, true);
    K.light(fit.t, Math.max(9, fit.d * .44));
    if (this.drag) this.up(null, true);
  }

  /* ---------- fitting in ---------- */
  cells(p, at) { return p.c.map(([x, y]) => [x + at[0], y + at[1]]); }
  inside(p, at) { return this.cells(p, at).every(([x, y]) => x >= 0 && y >= 0 && x < W && y < H); }
  // Whoever is underneath hops out, so there is no way to get stuck.
  seat(p, at) {
    const want = this.cells(p, at).map(String);
    for (const q of this.kin) if (q !== p && q.at && this.cells(q, q.at).some(c => want.includes(String(c)))) this.stand(q);
    p.at = at.slice(); p.placed = true;
    p.spot = new T.Vector3(at[0] + p.w / 2 - W / 2, .14, at[1] + p.h / 2 - H / 2);
  }
  stand(p) { p.at = null; p.placed = false; p.spot = null; p.hop = .7; }
  settled(p) {
    p.sq = 1;
    Au.play.drop(); Au.sfx(p.def.note); U.buzz(12);
    G.spray(p.spot.x, .8, p.spot.z, 10, 2.2, pick(PETALS), 3.5, false);
    $('homehint').textContent = '';
    this.check();
  }
  check() {
    const all = this.kin.every(p => p.at);
    if (all === this.together) return;
    this.together = all;
    $('begin').classList.toggle('ready', all);
    $('homehint').textContent = all ? 'Everybody fits.' : '';
    for (const p of this.kin) p.set(all ? 'happy' : 'glad');
    if (!all) return;
    Au.sfx('chime');
    for (const p of this.kin) {
      G.heart(p.spot.x, 1.2, p.spot.z);
      for (let i = 0; i < 3; i++) G.spray(p.spot.x, 1, p.spot.z, 9, 3.2, pick(PETALS), 6, false);
    }
    this.cheer = 1.2;
  }

  /* ---------- fingers ---------- */
  cast3d(x, y, height) {
    MP.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2);
    RAY.setFromCamera(MP, K.camera);
    PL.constant = -height;
    RAY.ray.intersectPlane(PL, HIT);
    return HIT;
  }
  under(x, y) {
    this.cast3d(x, y, CC.TOP);
    const hit = RAY.intersectObjects(this.kin.map(p => p.body), false)[0];
    if (hit) return hit.object.userData.chum;
    let best = null, near = .85;
    for (const p of this.kin) if (!p.placed) for (const [cx, cy] of p.c) {
      const [px, , pz] = p.pt(cx + .5, cy + .5), d = Math.hypot(px - HIT.x, pz - HIT.z);
      if (d < near) { near = d; best = p; }
    }
    return best;
  }
  down(e) {
    if (this.drag || (e.button || 0) > 0) return;
    const p = this.under(e.clientX, e.clientY);
    if (!p) return;
    const h = this.cast3d(e.clientX, e.clientY, 1);
    this.drag = {
      p, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, to: null, touch: e.pointerType === 'touch',
      dx: clamp(p.pos.x - h.x, -p.w / 2, p.w / 2), dz: clamp(p.pos.z - h.z, -p.h / 2, p.h / 2),
    };
  }
  move(e) {
    this.ptr.copy(this.cast3d(e.clientX, e.clientY, CC.TOP));
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    const p = d.p;
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < (d.touch ? 9 : 5)) return;
      d.moved = true;
      if (p.at) this.stand(p);
      this.check();
      p.hop = 0; p.held = true; p.goal = new T.Vector3();
      p.set('happy');
      Au.play.grab();
    }
    const h = this.cast3d(e.clientX, e.clientY, 1), x = h.x + d.dx, z = h.z + d.dz - (d.touch ? .55 : .1);
    p.goal.set(x, 1, z);
    const fx = x - p.w / 2 + W / 2, fy = z - p.h / 2 + H / 2, at = [clamp(Math.round(fx), 0, W - p.w), clamp(Math.round(fy), 0, H - p.h)];
    d.to = Math.hypot(at[0] - fx, at[1] - fy) < 1.05 && this.inside(p, at) ? at : null;
  }
  up(e, cancelled) {
    const d = this.drag;
    if (!d || (e && e.pointerId !== d.id)) return;
    this.drag = null;
    const p = d.p;
    if (d.moved) {
      p.held = false; p.goal = null;
      p.set('glad');
      if (!cancelled && d.to) { this.seat(p, d.to); this.settled(p); }
      return;
    }
    if (cancelled) return;
    p.hop = .8;
    if (!p.at) { this.seat(p, p.def.seat); this.settled(p); }
    else { p.set('happy', 1); Au.sfx(p.def.note); const [x, y, z] = p.headPt(); G.heart(x, y + .4, z); }
  }

  /* ---------- every frame ---------- */
  update(dt) {
    const calm = CC.calm(), d = this.drag;
    this.t += dt;
    this.blink -= dt;
    const blink = this.blink < 0;
    if (this.blink < -.12) this.blink = rnd(4, 1.8);
    this.idle = d ? 0 : this.idle + dt;
    if (this.idle > 3.2) { // whoever is still standing takes turns to ask
      this.idle = 0;
      const out = this.kin.filter(p => !p.at);
      if (out.length && !calm) { const p = out[this.waved++ % out.length]; p.hop = .8; p.set('happy', .8); }
    }
    if (this.cheer > 0) {
      this.cheer -= dt;
      if (!calm) this.kin.forEach((p, i) => { if (p.sq <= 0 && this.cheer < 1.1 - i * .16 && this.cheer > 1 - i * .16) p.sq = 1; });
    }
    const ctx = { look: d && d.moved ? d.p.pos : this.ptr, blink, rest: () => (this.together ? 'happy' : 'glad') };
    for (const p of this.kin) p.update(dt, ctx);
    const lit = d && d.moved && d.to ? this.cells(d.p, d.to).map(String) : [];
    for (const [k, tile] of this.tiles) {
      const on = lit.includes(k), m = tile.material;
      m.color.lerp(on ? LIT : tile.userData.base, Math.min(1, dt * 16));
      m.opacity = on ? 1 : .78;
    }
    this.world.update(dt);
  }
  dispose() {
    this.drag = null;
    for (const p of this.kin) p.dispose();
    K.dispose(this.props); this.world.dispose();
    G.clear();
    K.view.dir.set(0, Math.cos(.62), Math.sin(.62));
    Au.ambience(null);
  }
}
const RAY = new T.Raycaster(), MP = new T.Vector2(), HIT = new T.Vector3(), PL = new T.Plane(new T.Vector3(0, 1, 0), 0), LIT = new T.Color('#ffd84f');

CC.Home = Home;
})();
