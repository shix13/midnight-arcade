/* A level: layout, input, reactions, rewards. The rules themselves are in rules.js. */
(function () {
'use strict';
const CC = window.CC, K = CC.kit, T = K.T, R = window.Rules, S = window.Story, U = CC.ui, G = CC.gore, A = CC.audio.play, LORE = window.Lore;
const { $ } = U, { rnd, pick, lerp, clamp } = K, { TOP, SMALL } = CC;

const RULE = {
  0: ['How it works', 'Drag every chum into the mouth until no square is left empty. Tap a chum, without dragging, to comfort it.'],
  1: ['Last wishes', 'The two named chums want to end up touching. Grant it for a star. Enough last wishes change how the story ends.'],
  2: ['The cleaver', 'Too big to fit? Press Chop, aim along the dashed line and slice. You only get so many chops.'],
  3: ['Molars', 'Giant teeth are in the way. Pack around them.'],
  4: ['Bones', 'The cleaver cannot go through bone.'],
  5: ['Joined by guts', 'Chums joined by guts must sit side by side, and the cleaver will not part them.'],
  7: ['Sleepers', 'A sleeper is lying in the wrong spot. Only a chop or a blast will wake it.'],
  12: ['Body heat', 'A frozen square melts once two of the squares next to it are full.'],
  15: ['Powder', 'Set the bomb chum down beside a cracked molar. It can be used until every cracked molar is gone.'],
  24: ['Blood squares', 'The red squares only take a chum that has been chopped.'],
  35: ['The last square', 'Pip will not go in until everyone else has.'],
};
const WHY = {
  outside: 'Part of them is hanging out.', taken: 'Someone is lying there already.', molar: 'A molar is in the way.',
  cracked: 'Cracked molar. A bomb chum could shift it.', ice: 'Frozen. Fill two squares next to it and it will melt.',
  blood: 'The red squares only take someone who has been chopped.', kid: 'Pip goes last. Everyone else first.',
  shun: 'The Bellwether will not lie beside either of the two in the last wish.',
};
const NO_CHOP = {
  asleep: 'Let it sleep. Chop somebody else and the noise will wake it.', inside: 'Take it out of the mouth first.',
  bomb: 'Chop a bomb? Absolutely not.', kid: 'No. Not Pip.', guts: 'They share those guts. The cleaver will not part them.',
  bone: 'Clang! That line hits a bone.', empty: 'No chops left.', villain: 'The cleaver will not take him. He has to go in whole.',
};
const GRIEF = [
  ['Not {}! Take me instead!', '{}, wait! I didn’t say goodbye!', 'Be gentle with {}. Please.'],
  ['{}’s so cold. Let me hold them a bit longer.', 'You can’t have {}. You can’t!', '{}! Look at me, not at the teeth!'],
  ['Don’t take {}. It’s all I have left with a face.', '{}, I’m right behind you. I promise.', 'Gently! {} comes apart if you lift like that.'],
];
const SEVERED = ['{}! Oh no. Oh no, no, no.', 'I’ll hold the pieces, {}. I’ll hold them together.', 'I felt that. {}, I felt all of it.'];
const fill = (line, name) => line.split('{}').join(name);
const HAND_REACH = 3.4, VIEW = { wide: .62, tall: .43, low: .47 };
// The moves so far, played through the rules again, so a damaged or out-of-date save can only be ignored.
function replay(L, log) {
  if (!Array.isArray(log) || !log.length || log.length > 500) return null;
  let s = R.create(L);
  const hist = [];
  try {
    for (const op of log) {
      const [what, id, a, b] = op;
      let next = null;
      if (what === 'r') next = R.create(L);
      else if (what === 'c') { const got = R.chop(L, s, id, a, b); next = got && got.state; }
      else if (what === 'p') {
        const from = R.byId(s, id).at, up = from ? R.lift(s, id).state : s;
        if (!a) next = up; else { const got = R.place(L, up, id, a); next = got && got.state; }
      }
      if (!next) return null;
      hist.push(s); s = next;
    }
  } catch (err) { return null; }
  log = log.slice();
  while (hist.length && R.won(L, s)) { s = hist.pop(); log.pop(); }
  return log.length ? { state: s, hist, log } : null;
}

class Play {
  constructor(n) {
    const L = window.LEVELS[n];
    Object.assign(this, {
      n, L, island: Math.floor(n / 12), act: Math.floor((n % 12) / 4), tier: Math.floor(n / 4), text: S.LEVELS[n], cast: CC.cast.forLevel(n),
      state: R.create(L), hist: [], chums: new Map(), arms: new Map(), busy: false, mode: false, drag: null, pend: null, armed: null, victim: null, safe: false,
      guide: null, timers: [], time: 0, blink: 2, beat: 0, pipClock: 9, skip: false, hinted: false, closing: false, clip: null, key: null,
      said: new Set(), comforted: new Set(), held: null, side: null, wished: false, hotState: '',
      ptr: new T.Vector3(0, 0, 9), log: [], villain: L.villain ? LORE.VILLAINS[L.villain.who] : null, glows: [], goBell: false,
    });
    const kept = CC.Save.data.table, back = kept.n === n ? replay(L, kept.log) : null;
    if (back) { Object.assign(this, back); this.hinted = !!kept.hinted; this.resumed = true; }
    G.clear();
    Object.assign(G.arena, { w: L.w, h: L.h, x: 0, z: 0 });
    CC.audio.music(n === 35 ? 'farewell' : n % 12 === 11 || n === 34 ? 'boss' : ['butter', 'frost', 'gullet'][this.island]);
    CC.audio.ambience(['meadow', 'evening', 'night', 'snow', 'gale', 'snow', 'throat', 'acid', 'pulse'][this.tier]);
    CC.audio.mood(0);
    this.monster = new CC.Monster(L, { island: this.island, boss: n % 12 === 11, meals: n, seed: n + 1 });
    this.pip = L.p.some(p => p.kid) ? null : CC.cast.actor('pip', this.tier);
    this.packer = CC.cast.actor('packer', this.tier);
    this.witnesses = [this.packer, this.pip].filter(Boolean);
    this.witnesses.forEach(p => p.set(this.tier >= 3 ? 'cry' : 'sad'));
    this.blade = makeBlade();
    this.dashes = makeDashes();
    this.ring = new T.Mesh(new T.TorusGeometry(1, .06, 8, 44), new T.MeshBasicMaterial({ color: '#ffffff', depthTest: false, transparent: true, opacity: .85 }));
    this.ring.material.color.set('#ffd23a');
    this.ring.rotation.x = -Math.PI / 2; this.ring.renderOrder = 6; this.ring.visible = false;
    K.scene.add(this.ring);

    U.hud('play');
    $('title').innerHTML = `<b>${U.esc(this.text.t)}</b><span>${U.esc(S.ISLANDS[this.island].name)} · ${(n % 12) + 1} of 12</span>`;
    this.sync(true);
    this.layout(true);
    for (const p of this.everyone()) { if (p.placed) p.pos.copy(p.spot); else p.pos.copy(p.home); }
    this.syncGuts();
    if (!CC.mild()) for (let i = 0; i < this.tier * 2; i++) G.splat(rnd(L.w / 2 + 3, -L.w / 2 - 3), L.h / 2 + rnd(3, 1.6), rnd(1.5, .6));
    this.refresh();
    this.intro();
  }

  /* ---------- timers that stop with the level ---------- */
  after(sec, f) { this.timers.push({ t: this.skip ? 0 : sec, f }); }
  wait(sec) { return new Promise(done => this.after(sec, done)); }
  piece(id) { return R.byId(this.state, id); }
  everyone() { return [...this.chums.values(), ...this.witnesses]; }
  find(root) { return [...this.chums.values()].filter(p => p.who.root === root); }
  mateOf(p) { return p.who.mate === null || p.who.mate === undefined ? null : this.find(p.who.mate)[0] || null; }

  intro() {
    const { n, text: X, villain: V } = this, rule = RULE[n], out = () => { U.close(); CC.go.map(this.island); };
    U.open(`
      <img class="plate" src="${CC.levelPicture(n)}" width="880" height="470" alt="${U.esc(X.a[0])} and ${U.esc(X.b[0])}">
      <p class="eyebrow">${U.esc(S.ISLANDS[this.island].name)} · ${U.esc(S.ISLANDS[this.island].acts[this.act])} · Meal ${n + 1}</p>
      <h2>${U.esc(X.t)}</h2>
      <div class="couple"><figure><figcaption><b>${U.esc(X.a[0])}</b>${U.esc(X.a[1])}</figcaption></figure>
        <span class="joined">${U.icon('heart')}</span>
        <figure><figcaption><b>${U.esc(X.b[0])}</b>${U.esc(X.b[1])}</figcaption></figure></div>
      <p class="story">${U.esc(X.intro)}</p>
      ${V ? `<div class="foe"><img src="assets/portraits/${this.L.villain.who}.webp" width="256" height="256" alt=""><div><b>${U.esc(V.title)}</b><p>${U.esc(V.rule)}</p></div></div>` : ''}
      <p class="wishline">${U.icon('heart')}<span>Last wish: ${U.esc(X.a[0])} and ${U.esc(X.b[0])}, touching, at the end.</span></p>
      ${rule ? `<p class="rule"><b>${rule[0]}</b>${rule[1]}</p>` : ''}
      <div class="row">${this.resumed ? '<button data-do="fresh">Start over</button>' : ''}<button class="red grow" data-do="go" autofocus>${this.resumed ? 'Carry on' : 'Begin'}</button></div>`,
    { go: () => this.begin(), fresh: () => { this.begin(); this.restart(); } }, { cancel: out, xLabel: 'Back to the map', cls: 'paper tale arrive' });
  }
  begin() {
    if (this.started) return;
    this.started = true;
    U.close();
    this.brief(RULE[this.n] ? RULE[this.n][1] : this.villain ? this.villain.spares + ' Pack him and somebody lives.' : '');
    if (this.hist.some(s => s.chops > this.state.chops)) this.checkLost();
    this.after(1, () => { if (!this.busy && this.pip) U.say(this.pip, pick(S.PIP[this.island]), 3); });
  }

  /* ---------- making the scene match the state ---------- */
  sync(first) {
    const old = this.chums, next = new Map();
    for (const d of this.state.pieces) {
      const sig = JSON.stringify([d.c, d.cut, d.f, d.sooty]);
      let p = old.get(d.id);
      if (!p || p.sig !== sig) {
        const who = this.cast[d.root];
        const q = new CC.Chum({
          c: d.c, b: d.b, cut: d.cut, f: d.f, sooty: d.sooty, zz: d.zz, tier: this.tier, seed: who.seed + d.id.length,
          col: shade(d.id, who.col), hat: d.v || /^\d+(\.0)*$/.test(d.id) ? who.hat : null, moustache: who.moustache, lashes: who.lashes, lostEye: who.lostEye,
        });
        q.who = who; q.id = d.id; q.sig = sig;
        if (p) { q.pos.copy(p.pos); q.g.scale.copy(p.g.scale); q.home.copy(p.home); p.dispose(); old.delete(d.id); }
        else if (!first) q.born = true;
        p = q;
      } else old.delete(d.id);
      p.zz = d.zz; p.placed = !!d.at; p.spot = d.at ? this.spotOf(p, d.at) : null;
      next.set(d.id, p);
    }
    for (const p of old.values()) { U.hush(p); p.dispose(); }
    this.chums = next;
    this.monster.sync(this.state);
    const tagged = [];
    for (const root of this.L.wish) { const f = this.find(root)[0]; if (f) tagged.push(f); }
    for (const p of next.values()) if (p.who.kid || p.who.villain) tagged.push(p);
    this.markSpareable();
    if (this.pip && !this.compact) tagged.push(this.pip);
    U.setTags(tagged);
  }
  /* Once the villain is in, a ring of light under everybody who could walk away. */
  markSpareable() {
    for (const o of this.glows) K.dispose(o);
    this.glows = [];
    const v = R.villainOf(this.state);
    if (!v || !v.at) return;
    for (const d of this.state.pieces) {
      if (d.at || !R.canSpare(this.L, d)) continue;
      const p = this.chums.get(d.id), o = new T.Mesh(K.GEO.ring, glowMat());
      o.rotation.x = -Math.PI / 2; o.userData.chum = p;
      o.scale.set(p.w * .47, p.h * .47, .12);
      K.scene.add(o); this.glows.push(o);
    }
  }
  spotOf(p, at) { return new T.Vector3(at[0] + p.w / 2 - this.L.w / 2, .13, at[1] + p.h / 2 - this.L.h / 2); }
  syncGuts() {
    for (const g of G.ropes.slice()) if (g.link) g.kill();
    const done = new Set();
    for (const d of this.state.pieces) {
      const m = R.partner(this.state, d);
      if (!m || done.has(d.l)) continue;
      done.add(d.l);
      const end = (a, b) => () => this.gutEnd(a, b);
      new G.Gut(end(d.id, m.id), end(m.id, d.id), { link: d.l, n: 18, seg: .16, r: .12 });
    }
  }
  gutEnd(a, b) {
    const p = this.chums.get(a);
    if (!p) return [0, .2, 0];
    const A0 = this.piece(a), B0 = this.piece(b);
    if (A0.at && B0.at) {
      const them = R.cellsAt(B0);
      for (const [x, y] of A0.c) for (const [u, v] of them) {
        const dx = u - x - A0.at[0], dy = v - y - A0.at[1];
        if (Math.abs(dx) + Math.abs(dy) === 1) return p.pt(x + .5 + dx * .2, y + .5 + dy * .2, TOP + .12);
      }
    }
    return p.pt(...p.far, TOP + .02);
  }

  /* ---------- layout ---------- */
  items(state) {
    const list = [], used = new Set(), byRoot = r => state.pieces.filter(p => p.root === r);
    const add = r => {
      if (used.has(r) || r === null) return;
      used.add(r);
      for (const p of byRoot(r)) { const [w, h] = R.extent(p.c); list.push({ id: p.id, w: w * SMALL, h: h * SMALL }); }
    };
    const [a, b] = this.L.wish;
    add(a); add(b);
    this.cast.forEach(c => { add(c.root); add(c.mate); });
    return list;
  }
  arrange(list, land, width) {
    const small = this.compact, { w, h } = this.L, gap = small ? .5 : .95, rows = [];
    const all = land ? list.slice() : [...list, small ? { id: 'witness', w: 2.1, h: .85 } : { id: 'witness', w: 2.7, h: 1.1 }];
    if (small) all.sort((a, b) => b.h - a.h); // little screens cannot afford the empty corners
    let row = null;
    for (const it of all) {
      if (small) row = rows.find(r => r.w + it.w + gap <= width) || null;
      if (!row || (row.w + it.w + gap > width && row.list.length)) rows.push((row = { w: 0, h: 0, list: [] }));
      row.list.push(it); row.w += it.w + gap; row.h = Math.max(row.h, it.h);
    }
    const H = rows.reduce((n, r) => n + r.h + gap, 0), W = Math.max(...rows.map(r => r.w)), bx = w / 2 + (small ? .95 : 1.3);
    const cx = land ? bx + .6 + W / 2 : 0, z0 = land ? Math.min(-H / 2 + .4, h / 2 + 1.6 - H) : h / 2 + (small ? 1.45 : 2.1), homes = {};
    let z = z0;
    for (const r of rows) {
      let x = cx - r.w / 2;
      for (const it of r.list) { homes[it.id] = [x + (it.w + gap) / 2, z + r.h / 2]; x += it.w + gap; }
      z += r.h + gap;
    }
    const box = {
      x0: land ? -bx - 2.1 : Math.min(-bx, cx - W / 2 - .1), x1: Math.max(bx, cx + W / 2 + .1),
      z0: Math.min(-h / 2 - 1.3, z0 - .4), z1: Math.max(h / 2 + 1.8, z - .2),
    };
    if (small && land) box.x0 = -bx - 1.5;
    if (land) Object.assign(homes, { packer: [-bx - (small ? .55 : 1.15), h / 2 - .5], pip: [-bx - (small ? .6 : .8), h / 2 + .8] });
    else { const [x, y] = homes.witness, d = small ? .6 : .85; Object.assign(homes, { packer: [x - d, y], pip: [x + d, y] }); }
    if (small) { box.z0 = Math.min(-h / 2 - 1, z0 - .2); box.z1 = Math.max(h / 2 + 1.2, z - gap * .4); }
    const points = [[box.x0, 0, box.z0], [box.x1, 0, box.z0], [box.x0, 0, box.z1], [box.x1, 0, box.z1]];
    const brow = small ? (this.low ? 2.8 : 3.5) : h + 2.8;
    points.push([-1.8, brow, -h / 2 - 1], [1.8, brow, -h / 2 - 1]);
    const wide = innerWidth / innerHeight > 1.05;
    const fit = small ? K.view.fit(points, ...this.margins) : K.view.fit(points, wide ? 120 : 150, 100);
    return { land, homes, box, ...fit };
  }
  /* What the buttons leave free: top, bottom, left, right. */
  measure() {
    const low = innerHeight < 520 && innerWidth > innerHeight;
    const head = document.querySelector('.on-play header').getBoundingClientRect();
    const edge = px => Math.max(0, px || 0), css = getComputedStyle(document.querySelector('.on-play'));
    this.compact = U.small() || innerWidth / innerHeight < .85; this.low = low; // tablets held upright as well
    this.margins = low
      ? [Math.max(46, edge(head.bottom) - 4), 10, 8 + edge(parseFloat(css.paddingLeft)), 86 + edge(parseFloat(css.paddingRight))]
      : [edge(head.bottom) + 34, innerHeight - document.querySelector('.on-play nav').getBoundingClientRect().top + 4, 0, 0];
    const a = VIEW[!this.compact ? 'wide' : low ? 'low' : 'tall'];
    K.view.dir.set(0, Math.cos(a), Math.sin(a));
    this.monster.setCompact(this.compact);
  }
  best(list) {
    let best = null;
    for (const land of this.compact ? [this.low] : [true, false]) {
      if (this.side !== null && this.side !== land) continue;
      for (let w = 3; w <= 14; w++) { const q = this.arrange(list, land, w); if (!best || q.d < best.d - .05) best = q; }
    }
    return best;
  }
  layout(fresh) {
    if (fresh) this.measure();
    const plan = this.best(this.items(this.state));
    this.side = plan.land; this.plan = plan;
    for (const [id, p] of this.chums) { const [x, z] = plan.homes[id]; p.home.set(x, 0, z); }
    this.packer.home.set(plan.homes.packer[0], 0, plan.homes.packer[1]);
    if (this.pip) this.pip.home.set(plan.homes.pip[0], 0, plan.homes.pip[1]);

    let box = { ...plan.box };
    const old = this.box, outgrown = !old || box.x0 < old.x0 - 1.5 || box.x1 > old.x1 + 1.5 || box.z0 < old.z0 - 1.5 || box.z1 > old.z1 + 1.5;
    if (fresh || outgrown) {
      // leave room for the halves that will exist after the chops
      const after = R.intended(this.L, R.create(this.L));
      if (after) {
        const b = this.best(this.items(after.state)).box;
        box = { x0: Math.min(box.x0, b.x0), x1: Math.max(box.x1, b.x1), z0: Math.min(box.z0, b.z0), z1: Math.max(box.z1, b.z1) };
      }
      if (this.world) this.world.dispose();
      this.world = CC.worlds.build({ island: this.island, act: this.act, box, meals: (this.n % 12) * 2, seed: this.n + 1 });
      this.world.apply();
      this.box = box;
    }
    if (this.busy) return;
    K.view.look(plan.t, plan.d, fresh);
    K.light(plan.t, Math.max(9, plan.d * .44));
  }
  resize() {
    this.side = null;
    this.layout(true);
    if (this.drag && !this.drag.keys) this.up(null, true);
  }

  /* ---------- hud ---------- */
  refresh() {
    const { state: s, L, text: X } = this, off = this.busy;
    $('chopn').textContent = L.k ? `Chop (${s.chops})` : 'No chops';
    $('chop').disabled = off || !s.chops;
    $('chop').setAttribute('aria-pressed', this.mode);
    $('undo').disabled = off || !this.hist.length;
    $('reset').disabled = $('hint').disabled = off;
    const met = R.wishMet(L, s);
    $('wish').innerHTML = `${U.icon('heart')}<span>${U.esc(X.a[0])} beside ${U.esc(X.b[0])}</span>`;
    $('wish').setAttribute('aria-label', `Last wish: ${X.a[0]} beside ${X.b[0]}${met ? ', granted' : ''}`);
    $('wish').classList.toggle('met', met);
    if (met && !this.wished) {
      A.love();
      for (const root of L.wish) for (const p of this.find(root)) if (p.placed) { const [x, , z] = p.headPt(); G.heart(p.spot.x + (x - p.pos.x), 1.2, p.spot.z + (z - p.pos.z)); }
    }
    this.wished = met;
    $('spare').hidden = !L.villain;
    if (L.villain) {
      const free = R.spared(L, s), inside = !!R.villainOf(s).at, full = free && R.complete(L, s);
      $('spare').innerHTML = `${U.icon('walk')}<span>${full ? 'A life spared' : inside ? 'Leave one out' : 'Spare a life'}</span>`;
      $('spare').classList.toggle('met', inside);
    }
    $('tears').innerHTML = `${U.icon('tear')}<b>${CC.Save.data.tears}</b>`;
    K.canvas.style.cursor = this.mode ? 'crosshair' : 'grab';
  }

  /* ---------- feelings ---------- */
  rest(p) {
    const d = p.id && R.byId(this.state, p.id);
    if (!d) return this.victim || this.held ? 'horror' : this.tier >= 3 ? 'cry' : 'sad';
    if (d.zz) return 'sleep';
    if (this.busy) return p.mood;
    if (d.v) return d.at ? 'horror' : this.held === p ? 'scared' : 'smug';
    const other = p.who.mate;
    if (this.mode) {
      if (p === this.victim) return this.safe ? 'smug' : 'plead';
      if (this.victim && !this.safe && other === this.victim.who.root) return 'wail';
      return 'scared';
    }
    if (this.held) {
      if (p === this.held) return p.who.named ? 'plead' : 'scared';
      if (other === this.held.who.root) return 'wail';
    }
    if (d.at) {
      if (!R.linkOK(this.state, d)) return 'hurt';
      if (other !== null) {
        const mine = R.cellsAt(d);
        if (this.state.pieces.some(q => q.root === other && q.at && R.touches(mine, R.cellsAt(q)))) return 'love';
      }
      return 'brave';
    }
    if (d.cut.length) return this.tier >= 6 ? 'wail' : 'hurt';
    if (other !== null && this.state.pieces.some(q => q.root === other && q.at)) return 'plead';
    if (this.tier >= 3 && p.seed % 3 === 0) return 'cry';
    return p.who.named && p.who.side === 0 ? 'brave' : 'sad';
  }
  settle() {
    for (const p of this.chums.values()) if (!(p.feel > 0)) p.set(this.rest(p));
    for (const p of this.witnesses) if (!(p.feel > 0)) p.set(this.rest(p));
  }
  grabbed(p) {
    this.held = p;
    for (const q of this.chums.values()) q.feel = 0;
    const who = p.who, X = this.text, mate = this.mateOf(p), first = !this.said.has(p.id);
    this.said.add(p.id);
    U.tip('');
    if (who.villain) {
      U.hush();
      U.say(p, pick(who.villain.grab), 3.2);
      if (first && this.pip) this.after(1.2, () => { if (!this.busy) U.say(this.pip, pick(['Do it. I want to watch this one.', 'Put him right on the teeth.', 'He wrote my name, Packer.']), 2.6); });
    } else if (first) {
      U.hush();
      if (who.named) U.say(p, who.side ? X.lb : X.la, 3.4);
      if (mate) {
        const line = who.named ? (who.side ? X.ga : X.gb) : fill(pick(GRIEF[this.island]), who.name);
        this.after(who.named ? .9 : .05, () => { if (!this.busy && mate.g.parent) { U.say(mate, line, 3.2); A.whimper(CC.cast.pitch(mate.who.name)); } });
      }
    }
    this.settle();
    A.grab(); U.buzz(8);
  }
  released() { this.held = null; this.settle(); }
  comfort(p) {
    const d = this.piece(p.id), who = p.who, X = this.text;
    if (d.zz) { p.sq = 1; A.snore(); U.tip('Zzz. Only a chop or a blast will wake this one.'); return; }
    U.hush();
    if (who.villain) { U.say(p, pick(d.at ? who.villain.inside : who.villain.grab), 3.2); p.hop = .3; A.no(); return; }
    U.say(p, who.named ? (d.at ? (who.side ? X.fb : X.fa) : who.side ? X.lb : X.la) : pick((d.at ? S.IN_MOUTH : S.BEG)[this.island]), 3.2);
    const [x, y, z] = p.headPt();
    G.heart(x, y + .5, z);
    p.hop = .6; p.set('love', 1.5); A.love();
    if (this.comforted.has(p.id)) return;
    this.comforted.add(p.id);
    CC.Save.data.stats.comfort++; CC.Save.write();
    this.deeds();
  }
  deeds(list = CC.rewards.deeds()) {
    for (const d of list) CC.badges.toast(d);
    if (list.length) this.refresh();
  }

  /* ---------- cleaver ---------- */
  setMode(on) {
    if (this.drag) return;
    this.mode = !!on && this.state.chops > 0 && !this.busy;
    this.armed = null; this.pend = null; this.key = null; this.ring.visible = false;
    this.setVictim(null);
    if (!this.mode) { this.dashes.visible = this.blade.visible = false; }
    else U.tip('Point at a chum and slice along the dashed line.');
    CC.audio.mood(this.mode ? 1 : 0);
    this.settle(); this.refresh();
  }
  setVictim(p, ax, k) {
    const why = p ? R.whyNoChop(this.state, this.piece(p.id), ax, k) : '', safe = !!why;
    if (p === this.victim && safe === this.safe) return;
    const fresh = p !== this.victim;
    this.victim = p || null; this.safe = safe;
    this.settle();
    const threat = !!p && !safe;
    $('dim').classList.toggle('on', threat);
    for (const q of this.chums.values()) q.fear = !this.mode || q.zz ? 0 : q === p ? (safe ? 0 : 1) : .3;
    if (!p) { U.hush(); return; }
    const X = this.text, who = p.who;
    U.hush();
    if (safe) U.say(p, why === 'villain' ? who.villain.cut : why === 'bone' ? 'Bone. You’ll only blunt it.' : why === 'bomb' ? 'Go on. I dare you.' : why === 'kid' ? 'Packer… that’s me.' : 'Don’t cut us apart!', 99);
    else {
      U.say(p, who.named && fresh ? (who.side ? X.lb : X.la) : pick(S.BEG[this.island]), 99);
      if (fresh) {
        A.whimper(CC.cast.pitch(who.name));
        const m = this.mateOf(p);
        if (m) U.say(m, who.named ? (who.side ? X.ga : X.gb) : fill(pick(GRIEF[this.island]), who.name), 99);
      }
    }
    this.beat = 0;
  }
  aim(p, ax, k, lift = 1.5) {
    const n = (ax ? p.w : p.h) + .5, d = this.dashes, b = this.blade, scale = SMALL;
    d.visible = true;
    d.material.color.set(R.whyNoChop(this.state, this.piece(p.id), ax, k) ? '#2b0b22' : '#ffffff');
    d.position.set(p.pos.x + (ax ? 0 : (k - p.w / 2) * scale), TOP * scale + .07, p.pos.z + (ax ? (k - p.h / 2) * scale : 0));
    d.rotation.y = ax ? 0 : Math.PI / 2;
    const m = Math.min(20, Math.ceil((n * scale) / .3));
    d.children.forEach((q, i) => { q.visible = i < m; q.position.x = (i - (m - 1) / 2) * .3; });
    if (!lift) return;
    b.visible = true;
    b.position.copy(d.position).setY(TOP + lift * .55);
    b.rotation.set(0, ax ? 0 : Math.PI / 2, -.25);
    const u = p.face[ax ? 0 : 1] - (ax ? p.w : p.h) / 2, o = (u > 0 ? -1 : 1) * ((ax ? p.w : p.h) / 2 + .35) * scale;
    if (ax) b.position.x += o; else b.position.z += o;
  }
  swing(p, ax, k) {
    this.aim(p, ax, k);
    this.blade.position.x = this.dashes.position.x; this.blade.position.z = this.dashes.position.z;
    this.dashes.visible = false;
    this.swingT = .55;
  }
  nearest(p, hit) {
    const x = (hit.x - p.pos.x) / SMALL + p.w / 2, y = (hit.z - p.pos.z) / SMALL + p.h / 2;
    let best = null;
    for (const ax of [0, 1]) for (let k = 1; k < (ax ? p.h : p.w); k++) {
      if (!p.c.some(q => q[ax] < k) || !p.c.some(q => q[ax] >= k)) continue;
      const d = Math.abs((ax ? y : x) - k);
      if (!best || d < best.d) best = { ax, k, d };
    }
    return best;
  }
  chop(p, ax, k) {
    const why = R.whyNoChop(this.state, this.piece(p.id), ax, k);
    if (why) {
      A.clang(); this.swing(p, ax, k); p.set('scared', .9);
      U.tip(NO_CHOP[why] || ''); return;
    }
    const got = R.chop(this.L, this.state, p.id, ax, k), tier = this.tier, X = this.text;
    this.hist.push(this.state); this.log.push(['c', p.id, ax, k]);
    U.buzz([18, 40, 45]);
    this.swing(p, ax, k);
    A.chop(tier); A.scream(CC.cast.pitch(p.who.name), .06);
    K.view.bump(.3 + tier * .03);

    const at = p.pos.clone(), size = p.g.scale.x, { w, h } = p, col = p.col, who = p.who;
    this.victim = null; this.mode = false;
    U.hush();
    $('dim').classList.remove('on');
    for (const q of this.chums.values()) q.fear = 0;
    this.state = got.state;
    this.sync();
    const halves = got.ev.parts.map(id => this.chums.get(id));
    for (const half of halves) {
      const [mx, my] = this.piece(half.id).from;
      half.pos.set(at.x + (mx + half.w / 2 - w / 2) * size, 0, at.z + (my + half.h / 2 - h / 2) * size);
      half.g.scale.setScalar(size);
      half.wait = .4; half.hop = 1; half.born = false; half.set(tier >= 3 ? 'wail' : 'hurt', 1.8);
    }
    for (let i = 0; i < 4 + Math.ceil(tier / 2); i++) {
      const u = rnd(.5, -.5) * (ax ? w : h) * size;
      const x = at.x + (ax ? u : (k - w / 2) * size), z = at.z + (ax ? (k - h / 2) * size : u);
      G.spray(x, .5, z, 16 + tier * 3, 3.6 + tier * .2, '#c8102f', 7);
      G.splat(x, z, rnd(2.2, 1.2) + tier * .15);
      if (i < 2 + tier) G.gib(G.loot(tier), x, .8, z, 3.5, col);
    }
    if (tier >= 2) G.pool(at.x, at.z, 1.6 + tier * .35);
    if (tier >= 1) G.lens(Math.min(5, tier));
    const stump = q => {
      const c = this.piece(q.id).cut.slice(-1)[0] || [0, 0, 0, 0];
      return () => q.pt(c[0] + .5 + c[2] * .48, c[1] + .5 + c[3] * .48, .34);
    };
    for (let i = 1; i < halves.length; i++)
      for (let j = 0; j < 1 + Math.min(3, tier >> 1); j++) new G.Gut(stump(halves[0]), stump(halves[i]), { n: 14, life: 1.2 + j * .3, r: .08 + Math.min(.05, tier * .008) });

    this.woke(got.ev.woke);
    this.layout(); this.syncGuts();
    this.setMode(false);
    U.say(pick(halves), pick(S.AFTER_CUT[this.island]), 2.8);
    const mate = this.mateOf(halves[0]);
    if (mate && !mate.zz) {
      mate.set('wail', 2.6); mate.hop = .7;
      A.scream(CC.cast.pitch(mate.who.name) * 1.2, .25);
      this.after(.5, () => { if (mate.g.parent && !this.busy) U.say(mate, who.named ? (who.side ? X.ga : X.gb) : fill(pick(SEVERED), who.name), 2.8); });
    }
    for (const w of this.witnesses) w.set('horror', 2.2);
    if (this.pip) this.after(1.7, () => { if (!this.busy) U.say(this.pip, pick(S.PIP_CUT[this.island]), 2.6); });
    U.tip(got.ev.woke.length ? 'That woke somebody up.' : '');
    CC.Save.data.stats.chops++; CC.Save.write(); this.deeds(); this.keep();
    // Every chop is checked, so nobody keeps playing a board that can no longer be won.
    this.after(.7, () => this.checkLost());
  }
  checkLost() {
    if (this.busy) return;
    this.checking = { state: this.state, steps: R.deadSteps(this.L, this.state) };
  }
  /* A few milliseconds of that question each frame. */
  think() {
    const job = this.checking;
    if (!job) return;
    // moving a chum cannot change the answer; chopping, undoing and restarting can
    if (this.busy || job.state.chops !== this.state.chops || job.state.pieces.length !== this.state.pieces.length) { this.checking = null; return; }
    const until = performance.now() + 5;
    let step;
    do step = job.steps.next(); while (!step.done && performance.now() < until);
    if (!step.done) return;
    this.checking = null;
    if (step.value) this.lost();
  }
  lost() { U.tip('They will never fit now. That chop was wrong.', ['Undo the chop', () => this.unchop()]); }
  unchop() {
    for (let i = this.hist.length - 1; i >= 0; i--)
      if (this.hist[i].chops > this.state.chops) { this.hist.length = this.log.length = i + 1; this.undo(); return; }
  }
  woke(ids) {
    for (const id of ids || []) { const p = this.chums.get(id); if (p) { p.hop = 1; p.set('horror', 1.6); } }
  }

  /* ---------- picking up and putting down ---------- */
  put(p, at, from) {
    const lifted = from ? R.lift(this.state, p.id).state : this.state;
    const got = at ? R.place(this.L, lifted, p.id, at) : { state: lifted, ev: {} };
    if (!got) return;
    const same = String(from) === String(at), ev = got.ev;
    if (!same) { this.hist.push(this.state); this.log.push(['p', p.id, at ? at.slice() : null]); }
    this.state = got.state;
    this.sync();
    p = this.chums.get(p.id); // a blast rebuilds it
    if (at) {
      p.sq = 1; A.drop(); U.buzz(14);
      G.splat(p.spot.x + rnd(.6, -.6), p.spot.z + rnd(.6, -.6), rnd(.7, .35), .16);
    } else if (from) A.no();
    if (ev.broken && ev.broken.length) {
      const tier = this.tier;
      for (const k of ev.broken) {
        const [x, y, z] = this.monster.pos(k);
        for (let i = 0; i < 4; i++) G.gib('tooth', x, y + .2, z, 5);
        G.spray(x, y, z, 18, 5, '#fff1c4', 8, false); G.spray(x, y, z, 24, 5, '#c8102f', 8); G.splat(x, z, 1.1, .16);
      }
      G.spray(p.spot.x, 1, p.spot.z, 30, 6, '#ff9a1f', 9, false);
      G.flash(p.spot.x, 1.6, p.spot.z); G.gib(G.loot(tier), p.spot.x, 1, p.spot.z);
      A.boom(); K.view.bump(1);
      for (const q of this.chums.values()) if (!q.zz) q.set('horror', 1);
      p.set('hurt', 1.3);
      this.woke(ev.woke);
      if (ev.woke.length) this.layout();
      U.tip(ev.woke.length ? 'Boom. Everybody is awake now.' : this.piece(p.id).f ? 'Boom. There is powder left for the next molar.' : 'Boom. The way is open.');
    }
    if (ev.melted && ev.melted.length) {
      for (const k of ev.melted) G.spray(...this.monster.pos(k), 16, 2.5, '#9fe6ff', 4, false);
      A.melt(); U.tip('Body heat. The ice gives way.');
    }
    this.syncGuts();
    const d = this.piece(p.id), linked = R.partner(this.state, d);
    if (d.at && linked && linked.at) {
      if (R.linkOK(this.state, d)) A.squish();
      else U.tip('These two share their guts. Seat them side by side.');
    }
    if (d.at && p.who.named) {
      const other = this.state.pieces.find(q => q.root === p.who.mate && q.at);
      if (other && R.touches(R.cellsAt(d), R.cellsAt(other))) { U.hush(); U.say(this.chums.get(other.id), pick(['There you are.', 'I’ve got you. I’ve got you now.', 'Don’t let go of me.', 'This is all I wanted.']), 2.4); }
    }
    this.released();
    this.refresh();
    if (R.won(this.L, this.state)) { if (this.L.p.some(q => q.kid)) this.choose(); else this.win(); }
    else if (R.complete(this.L, this.state)) U.tip('Full, but those who share guts must sit side by side.');
    else if (this.L.villain && this.isFull()) U.tip('Full, but only one who is glowing, whole and the villain’s size can walk away.');
    else if (d.v && d.at && !from) this.brief('Now fill the mouth. One glowing neighbour can stay out, and live.');
    if (!this.busy) this.keep();
  }
  isFull() {
    const L = this.L;
    return this.state.pieces.reduce((n, p) => n + (p.at ? p.c.length : 0), 0) === L.w * L.h - L.m.length;
  }
  /* A message that gets out of the way again. */
  brief(text) {
    U.tip(text);
    if (text) this.after(7, () => { if ($('tip').textContent === text) U.tip(''); });
  }
  /* The table as it stands, so a closed tab or a phone call loses nothing. */
  keep() {
    const now = CC.Save.data.table;
    if (!this.log.length && now.n !== this.n) return;
    CC.Save.data.table = this.log.length ? { n: this.n, log: this.log, hinted: this.hinted } : {};
    CC.Save.write();
  }
  undo() {
    if (this.busy || this.drag || !this.hist.length) return;
    this.clearGuide(); U.hush(); U.tip('');
    this.state = this.hist.pop(); this.log.pop();
    this.restore();
    this.keep();
    CC.Save.data.stats.undos++; CC.Save.write(); this.deeds();
    this.checkLost();
  }
  restore() {
    const was = new Map([...this.chums].map(([id, p]) => [id, [p.pos.clone(), p.who.root]]));
    this.held = null; this.mode = false;
    this.sync();
    this.layout();
    for (const [id, p] of this.chums) {
      p.held = false; p.feel = 0;
      if (!was.has(id)) {
        const sib = [...was.values()].find(q => q[1] === p.who.root);
        p.pos.copy(sib ? sib[0] : p.home);
      }
    }
    this.syncGuts();
    this.setMode(false);
  }
  restart() {
    if (this.busy || this.drag) return;
    this.clearGuide(); U.hush(); U.tip('');
    G.clear();
    this.timers.length = 0;
    if (this.log.length && this.log[this.log.length - 1][0] !== 'r') { this.hist.push(this.state); this.log.push(['r']); }
    this.state = R.create(this.L); this.said.clear(); this.wished = false;
    this.restore();
    if (this.hist.length) this.brief('Started over. Undo brings it all back.');
    this.keep();
  }
  hint() {
    if (this.busy || this.drag) return;
    this.clearGuide(); this.setMode(false); U.hush();
    const h = R.hint(this.L, this.state);
    if (h.type === 'dead') { this.lost(); return; }
    if (h.type === 'unsure') { U.tip('Hard to tell from here. Undo a chop, or restart.'); return; }
    this.hinted = true; this.keep();
    const p = this.chums.get(h.id);
    p.hop = 1;
    this.guide = { ...h, until: this.time + 4.5 };
    U.tip({ chop: 'Chop this one along the dashed line.', remove: `Take ${p.who.name} out. They are in the wrong spot.`, place: p.who.villain ? `${p.who.name} goes here, so somebody else can live.` : `${p.who.name} goes here.` }[h.type]);
  }
  clearGuide() {
    if (this.guide) { this.guide = null; this.dashes.visible = false; this.ring.visible = false; }
  }

  /* ---------- pointer ---------- */
  cast3d(x, y, height) {
    MP.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2);
    RAY.setFromCamera(MP, K.camera);
    PL.constant = -height;
    RAY.ray.intersectPlane(PL, HIT);
    return HIT;
  }
  under(x, y) {
    this.cast3d(x, y, TOP);
    const hit = RAY.intersectObjects([...this.chums.values()].map(p => p.body), false)[0];
    if (hit) return hit.object.userData.chum;
    let best = null, near = clamp(26 / this.pxPerUnit(), .7, 1.15); // a little slack for fingers
    for (const p of this.chums.values()) {
      if (p.placed) continue;
      for (const [cx, cy] of p.c) {
        const [px, , pz] = p.pt(cx + .5, cy + .5), d = Math.hypot(px - HIT.x, pz - HIT.z);
        if (d < near) { near = d; best = p; }
      }
    }
    return best;
  }
  pxPerUnit() { return Math.abs(K.screen(1, 0, 0)[0] - K.screen(0, 0, 0)[0]) || 40; }
  down(e) {
    if (this.busy || this.pend || (e.button || 0) > 0) return;
    if (this.drag && this.drag.keys) { const held = this.drag; this.drag = null; this.drop(held, true); } // the mouse takes over
    if (this.drag) return;
    this.clearGuide();
    this.key = null; this.ring.visible = false;
    const p = this.under(e.clientX, e.clientY);
    if (this.mode) {
      if (!p) { this.setMode(false); return; }
      if (p.zz) { A.snore(); U.tip(NO_CHOP.asleep); return; }
      if (p.placed) { U.tip(NO_CHOP.inside); return; }
      this.pend = { p, id: e.pointerId, when: performance.now() };
      const n = this.nearest(p, this.cast3d(e.clientX, e.clientY, TOP * SMALL));
      if (n) { this.aim(p, n.ax, n.k); this.setVictim(p, n.ax, n.k); }
      return;
    }
    if (!p) return;
    if (p.zz) { this.comfort(p); return; }
    const h = this.cast3d(e.clientX, e.clientY, 1), s = p.placed ? 1 : SMALL;
    this.drag = {
      p, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, to: null,
      dx: clamp((p.pos.x - h.x) / s, -p.w / 2, p.w / 2), dz: clamp((p.pos.z - h.z) / s, -p.h / 2, p.h / 2),
      up: .15, touch: e.pointerType === 'touch',
    };
    // a finger hides what is under it, so the whole chum rides just above the fingertip
    if (this.drag.touch) this.drag.up = clamp(this.drag.dz + p.h / 2 + .4, .8, 2.6);
    // while carrying, its own squares count as free
    this.drag.from = this.piece(p.id).at;
  }
  move(e) {
    this.ptr.copy(this.cast3d(e.clientX, e.clientY, TOP));
    if (this.busy) return;
    if (this.mode) {
      if (this.pend && e.pointerId !== this.pend.id) return;
      const p = this.pend ? this.pend.p : this.under(e.clientX, e.clientY);
      const n = p && !p.placed && !p.zz && this.nearest(p, this.cast3d(e.clientX, e.clientY, TOP * SMALL));
      if (n) { this.aim(p, n.ax, n.k); this.setVictim(p, n.ax, n.k); }
      else if (!this.pend && e.pointerType === 'mouse') { this.dashes.visible = this.blade.visible = false; this.setVictim(null); }
      return;
    }
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < (e.pointerType === 'touch' ? 9 : 5)) return;
      d.moved = true;
      this.carry(d.p);
    }
    const h = this.cast3d(e.clientX, e.clientY, 1);
    this.hover(d, h.x + d.dx, h.z + d.dz - d.up);
  }
  carry(p) {
    p.held = true; p.placed = false;
    p.goal = new T.Vector3(p.pos.x, 1, p.pos.z);
    this.grabbed(p);
    K.canvas.style.cursor = 'grabbing';
  }
  hover(d, x, z) {
    const { L } = this, p = d.p;
    p.goal.set(x, 1, z);
    const ax = Math.round(x - p.w / 2 + L.w / 2), ay = Math.round(z - p.h / 2 + L.h / 2);
    d.over = x > -L.w / 2 && x < L.w / 2 && z > -L.h / 2 && z < L.h / 2;
    let at = [ax, ay];
    d.why = R.whyNot(L, this.state, p.id, at);
    if (d.why && d.touch) { // the nearest square that would take it
      const fx = x - p.w / 2 + L.w / 2, fy = z - p.h / 2 + L.h / 2;
      let near = .82;
      for (let u = ax - 1; u <= ax + 1; u++) for (let v = ay - 1; v <= ay + 1; v++) {
        const far = Math.hypot(u - fx, v - fy);
        if (far < near && !R.whyNot(L, this.state, p.id, [u, v])) { near = far; at = [u, v]; }
      }
      if (near < .82) { d.why = ''; d.over = true; }
    }
    d.to = d.why ? null : at;
    d.cells = d.over || d.to ? R.cellsAt(p, at).map(q => R.key(...q)) : null;
  }
  up(e, cancelled) {
    if (this.pend) {
      if (e && e.pointerId !== this.pend.id) return;
      const { p, when } = this.pend;
      this.pend = null;
      if (cancelled || !this.mode) return;
      const n = this.nearest(p, this.cast3d(e.clientX, e.clientY, TOP * SMALL));
      if (!n) { U.tip('There is nowhere to cut one that small.'); return; }
      const same = this.armed && this.armed.p === p && this.armed.ax === n.ax && this.armed.k === n.k;
      if (e.pointerType === 'touch' && !same && performance.now() - when < 400) {
        this.armed = { p, ...n };
        this.aim(p, n.ax, n.k); this.setVictim(p, n.ax, n.k);
        U.tip('Really? Tap again, or', ['Slice', () => { const a = this.armed; if (a && this.mode && this.chums.get(a.p.id) === a.p) this.chop(a.p, a.ax, a.k); }]);
      } else this.chop(p, n.ax, n.k);
      return;
    }
    const d = this.drag;
    if (!d || (e && e.pointerId !== d.id)) return;
    this.drag = null;
    if (!d.moved) { if (!cancelled) this.comfort(d.p); return; }
    this.drop(d, cancelled);
  }
  drop(d, cancelled) {
    const p = d.p;
    p.held = false; p.goal = null;
    K.canvas.style.cursor = 'grab';
    if (cancelled) { p.placed = !!d.from; this.released(); return; }
    if (!d.to && d.over && d.why) { U.tip(WHY[d.why]); A.no(); U.buzz([10, 50, 10]); }
    this.put(p, d.to, d.from);
  }

  /* ---------- keyboard ---------- */
  keydown(e) {
    if (e.metaKey || e.ctrlKey) {
      if (e.key.toLowerCase() === 'z') { e.preventDefault(); this.undo(); }
      return;
    }
    if (e.altKey || this.busy) return;
    const k = e.key.toLowerCase(), arrows = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
    const go = (k === 'enter' || k === ' ') && !(e.target.closest && e.target.closest('button'));
    if (this.drag && !this.drag.keys) return; // a pointer is holding someone
    if (this.drag) { // the keyboard is holding someone
      const d = this.drag, p = d.p;
      if (arrows) {
        e.preventDefault();
        d.at = [clamp(d.at[0] + arrows[0], 0, Math.max(0, this.L.w - p.w)), clamp(d.at[1] + arrows[1], 0, Math.max(0, this.L.h - p.h))];
        this.hover(d, d.at[0] + p.w / 2 - this.L.w / 2, d.at[1] + p.h / 2 - this.L.h / 2);
      } else if (go) {
        e.preventDefault();
        if (d.why) { U.tip(WHY[d.why]); A.no(); } else { this.drag = null; this.drop(d); }
      } else if (k === 'escape' || k === 'backspace') { this.drag = null; d.to = null; d.over = false; this.drop(d); }
      return;
    }
    if (k === 'z') return this.undo();
    if (k === 'r') return this.restart();
    if (k === 'h') return this.hint();
    if (k === 'c') { this.clearGuide(); return this.setMode(!this.mode); }
    if (k === 'escape') return this.setMode(false);
    if (!arrows && !go) return;
    const list = [...this.chums.values()].filter(p => !p.zz && !(this.mode && p.placed));
    if (!list.length) return;
    e.preventDefault();
    this.clearGuide();
    let i = this.key ? list.findIndex(p => p.id === this.key.id) : -1;
    if (i < 0) { i = 0; this.key = { id: list[0].id, line: 0 }; }
    else if (arrows) {
      if (!this.mode || arrows[0]) { i = (i + (arrows[0] || arrows[1]) + list.length) % list.length; this.key = { id: list[i].id, line: 0 }; }
      else this.key.line += arrows[1];
    }
    const p = list[i];
    if (this.mode) {
      const lines = [];
      for (const ax of [0, 1]) for (let n = 1; n < (ax ? p.h : p.w); n++) if (p.c.some(q => q[ax] < n) && p.c.some(q => q[ax] >= n)) lines.push([ax, n]);
      if (!lines.length) return;
      const [ax, n] = lines[((this.key.line % lines.length) + lines.length) % lines.length];
      this.aim(p, ax, n); this.setVictim(p, ax, n);
      if (go) { this.key = null; this.ring.visible = false; this.chop(p, ax, n); }
    } else if (go) {
      const from = this.piece(p.id).at, at = from || this.firstFit(p) || [0, 0];
      this.drag = { p, keys: true, moved: true, from, at: at.slice() };
      this.carry(p);
      this.hover(this.drag, at[0] + p.w / 2 - this.L.w / 2, at[1] + p.h / 2 - this.L.h / 2);
    }
  }
  firstFit(p) {
    for (let y = 0; y < this.L.h; y++) for (let x = 0; x < this.L.w; x++) if (!R.whyNot(this.L, this.state, p.id, [x, y])) return [x, y];
    return null;
  }

  /* ---------- the end of a level ---------- */
  choose() {
    this.busy = true; this.refresh(); U.hush();
    const have = CC.Save.count('wish') + (!CC.Save.level(35).wish && R.wishMet(this.L, this.state) ? 1 : 0), need = CC.rewards.WISHES_FOR_ALL;
    const lives = CC.Save.count('spare'), bell = CC.rewards.SPARED_FOR_BELL;
    const back = () => { U.close(); this.busy = false; this.undo(); };
    const end = id => () => { U.close(); this.ending = id; this.win(); };
    U.open(`
      <p class="eyebrow">It is exactly one square</p>
      <h2>Who goes in last?</h2>
      <p class="story">Pip is sitting very straight, waiting for you to take your hand away.</p>
      <div class="choices">
        <button data-do="pip"><b>Let Pip go</b>She fits. It is what she asked.</button>
        <button data-do="packer"><b>Take her place</b>Take off the apron. You were one square all along.</button>
        <button data-do="bell" ${lives >= bell ? '' : 'disabled'}><b>${lives >= bell ? 'Make the old man fit' : U.icon('lock') + ' ???'}</b>${lives >= bell ? 'The living have hold of the Bellwether. He says he will need cutting.' : `Spare ${bell} lives from the villains’ meals. You have spared ${lives}.`}</button>
        <button data-do="all" ${have >= need ? '' : 'disabled'}><b>${have >= need ? 'Nobody goes alone' : U.icon('lock') + ' ???'}</b>${have >= need ? 'There is a hand under the floor.' : `Grant ${need} last wishes. You have granted ${have}.`}</button>
      </div>
      <button data-do="back">I can’t. Not yet.</button>`,
    { back, pip: end('endPip'), packer: end('endPacker'), all: end('endAll'), bell: end('endBell') }, { cancel: back, x: null, cls: 'paper choose' });
  }
  win() {
    this.busy = true; this.clearGuide();
    const wish = R.wishMet(this.L, this.state);
    this.free = R.spared(this.L, this.state);
    if (CC.Save.data.table.n === this.n) CC.Save.data.table = {};
    this.result = CC.rewards.award(this.n, !this.hinted, wish, !!this.free);
    if (this.ending && !CC.Save.data.endings.includes(this.ending)) {
      CC.Save.data.endings.push(this.ending);
      this.result.deeds.push(...CC.rewards.deeds());
      CC.Save.write();
    }
    this.refresh();
    CC.meal(this).catch(err => { console.error(err); CC.results(this); });
  }
  leave() { this.skip = true; for (const t of this.timers) t.t = 0; }

  /* ---------- every frame ---------- */
  update(dt) {
    this.time += dt;
    for (const t of this.timers) t.t -= dt;
    const due = this.timers.filter(t => t.t <= 0);
    if (due.length) { this.timers = this.timers.filter(t => t.t > 0); for (const t of due) t.f(); }

    this.blink -= dt;
    const blink = this.blink < 0;
    if (this.blink < -.12) this.blink = rnd(4, 1.5);
    const held = this.held, ctx = { look: held ? held.pos : this.ptr, blink, rest: p => this.rest(p) };
    const calm = CC.calm();
    for (const p of this.everyone()) {
      const related = held && p.who && p.who.mate === held.who.root && p !== held && !p.placed && !p.zz;
      const threatened = this.victim && !this.safe && p.who && p.who.mate === this.victim.who.root && !p.placed;
      const toward = related ? held : threatened ? this.victim : null;
      p.reach = !!toward;
      p.gaze = toward ? toward.pos : null;
      p.lean = toward ? clamp((p.pos.x - toward.pos.x) * .06, -.13, .13) : p === this.victim && !this.safe ? clamp((this.blade.position.x - p.pos.x) * .12, -.12, .12) : 0;
      if (toward) { // follows a few steps
        SHIFT.copy(p.home);
        const dx = toward.pos.x - p.home.x, dz = toward.pos.z - p.home.z, n = Math.hypot(dx, dz) || 1, step = Math.min(.45, n);
        p.home.x += (dx / n) * step; p.home.z += (dz / n) * step;
        p.update(dt, ctx);
        p.home.copy(SHIFT);
      } else p.update(dt, ctx);
      if (!p.g.visible) continue;
      if (!calm && CC.faces.animated(p.mood) && p.mood !== 'horror' && Math.random() < dt * (p.mood === 'wail' ? 8 : 2.5))
        G.tear(...p.pt(p.face[0] + pick([-.3, .3]) * p.face[2], p.face[1] + .1, TOP + .1));
      if (!p.id || p.held || this.busy) continue;
      if (p.spark && !calm && Math.random() < dt * 7) G.spray(...p.pt(p.far[0] + .27, p.far[1] + .05, TOP + .4), 1, 1, '#ffc02e', 2.5, false);
      if (!p.placed && (p.cut.length || this.tier >= 6) && Math.random() < dt * (.05 + this.tier * .012)) G.splat(p.pos.x + rnd(.6, -.6), p.pos.z + rnd(.6, -.6), rnd(.45, .2) + this.tier * .03);
    }
    this.handHolding();
    for (const o of this.glows) {
      const p = o.userData.chum;
      o.visible = !this.busy && !p.placed && p.g.visible;
      o.position.set(p.pos.x, .07, p.pos.z);
      o.material.opacity = calm ? .8 : .6 + Math.sin(this.time * 4) * .3;
    }

    let hot = null, col = '#ffe9a8';
    const d = this.drag, g = this.guide;
    if (g && this.time > g.until) this.clearGuide();
    if (d && d.moved && d.cells) { hot = new Set(d.cells); if (!d.to) col = '#ff5a4a'; }
    else if (this.guide && g.type === 'place') hot = new Set(R.cellsAt(this.piece(g.id), g.at).map(q => R.key(...q)));
    this.monster.highlight(hot, col);
    this.monster.update(dt, held ? held.pos : this.ptr, blink);

    let mark = null;
    if (this.guide) {
      mark = this.chums.get(g.id);
      if (g.type === 'chop' && mark) this.aim(mark, g.ax, g.k, 0);
    } else if (this.key && !this.drag) mark = this.chums.get(this.key.id);
    this.ring.visible = !!mark;
    if (mark) { this.ring.position.set(mark.pos.x, .1, mark.pos.z); this.ring.scale.setScalar(Math.max(mark.w, mark.h) * .55 + Math.sin(this.time * 6) * .06); }

    if (this.swingT > 0) {
      this.swingT -= dt;
      const u = .55 - this.swingT, b = this.blade;
      b.visible = true;
      b.position.y = u < .09 ? lerp(1.7, .05, u / .09) : .05;
      b.rotation.z = u < .09 ? -.25 * (1 - u / .09) : 0;
      if (this.swingT <= 0) b.visible = false;
    }
    if (this.victim && !this.safe) {
      this.beat -= dt;
      if (this.beat <= 0) { this.beat = .82; A.heart(); }
      const [x, y] = K.screen(...this.victim.headPt());
      $('dim').style.setProperty('--x', x + 'px'); $('dim').style.setProperty('--y', y + 'px');
    }
    if (this.pip && this.started && !this.busy && !this.mode && !this.drag) {
      this.pipClock -= dt;
      if (this.pipClock <= 0) { this.pipClock = rnd(28, 18); U.say(this.pip, pick(S.PIP[this.island]), 3); }
    }
    this.world.update(dt);
    this.think();
  }
  // People who love each other hold hands until you pull them apart.
  handHolding() {
    const seen = new Set();
    for (const a of this.chums.values()) {
      const root = a.who.root, m = a.who.mate;
      if (m === null || m === undefined || seen.has(root)) continue;
      const b = this.mateOf(a), key = Math.min(root, m);
      seen.add(root); seen.add(m);
      let link = this.arms.get(key);
      let show = !!b && !a.placed && !b.placed && !a.zz && !b.zz && !this.piece(a.id).l && !(this.busy);
      let A0, B0;
      if (show) {
        A0 = V1.set(...a.hand(b.pos.x)); B0 = V2.set(...b.hand(a.pos.x));
        const dist = A0.distanceTo(B0);
        show = dist < (link && link.visible ? HAND_REACH + 1 : HAND_REACH) && Math.abs(a.pos.z - b.pos.z) < 2.6;
      }
      if (!show) {
        if (link && link.visible) {
          link.visible = false;
          if (this.held && (this.held === a || this.held === b)) {
            const p = link.userData.mid;
            G.heart(p.x, 1.2, p.z, true); G.spray(p.x, .8, p.z, 6, 1.5, '#6fd3ff', 3, false);
            A.sob(CC.cast.pitch((this.held === a ? b : a).who.name));
          }
        }
        continue;
      }
      if (!link) {
        link = new T.Group();
        for (const col of [a.dark, b.dark]) { K.mesh(K.GEO.cyl, K.paint(col), link); K.ball(link, K.paint(col), 0, 0, 0, .14, .12, .14); }
        link.userData.mid = new T.Vector3();
        K.scene.add(link); this.arms.set(key, link);
      }
      link.visible = true;
      const mid = link.userData.mid.copy(A0).lerp(B0, .5), len = A0.distanceTo(B0);
      mid.y -= Math.max(0, 1 - len / HAND_REACH) * .1;
      [A0, B0].forEach((end, i) => {
        const arm = link.children[i * 2], dir = V3.copy(mid).sub(end), l = Math.max(.01, dir.length());
        arm.position.copy(end).addScaledVector(dir, .5);
        arm.quaternion.setFromUnitVectors(UP, dir.normalize());
        arm.scale.set(.058, l, .058);
        link.children[i * 2 + 1].position.copy(mid).addScaledVector(dir, -.06);
      });
    }
  }
  dispose() {
    this.timers.length = 0; this.drag = null;
    U.hush(); U.setTags([]); U.tip('');
    $('dim').classList.remove('on'); $('skip').hidden = true;
    G.clear();
    for (const p of this.everyone()) p.dispose();
    for (const o of this.arms.values()) K.dispose(o);
    this.monster.dispose(); this.world.dispose();
    K.dispose(this.blade); K.dispose(this.dashes); K.dispose(this.ring);
    for (const o of this.glows) K.dispose(o);
    K.view.dir.set(0, Math.cos(VIEW.wide), Math.sin(VIEW.wide));
    CC.audio.mood(0); CC.audio.ambience(null);
  }
}

let glow = null;
const glowMat = () => glow || (glow = K.share(new T.MeshBasicMaterial({ color: '#ffe27a', transparent: true, depthWrite: false })));
// Each half gets a slightly different shade of the chum it came from.
function shade(id, col) {
  if (!id.includes('.')) return col;
  const i = id.split('.').slice(1).reduce((n, v) => n + Number(v), 0), h = new T.Color(col).getHSL({});
  return '#' + new T.Color().setHSL((h.h + i * .03) % 1, h.s, clamp(h.l + (i % 2 ? .05 : -.02), .3, .95)).getHexString();
}
function makeBlade() {
  const it = CC.rewards.item(CC.Save.data.wear.c) || CC.rewards.item('c_steel');
  const g = new T.Group(), steel = K.paint(it.steel, { metalness: .6, roughness: .22 });
  const geo = new T.ExtrudeGeometry(K.rounded(K.rect(-.95, -1.05, .55, 0), .12), { depth: .05, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 });
  K.mesh(geo, steel, g);
  K.shape(K.GEO.cyl, g, K.paint(it.wood), 1, .8, .02, .12, .9, .1, 0, 0, Math.PI / 2);
  for (const x of [.8, 1.15]) K.ball(g, steel, x, .8, .13, .045);
  if (!CC.mild()) { K.ball(g, K.paint('#b00a26', { roughness: .12 }), -.5, .12, .07, .16, .2, .02); K.ball(g, K.paint('#b00a26', { roughness: .12 }), .05, .08, .07, .1, .14, .02); }
  g.visible = false; K.scene.add(g);
  return g;
}
function makeDashes() {
  const g = new T.Group(), m = new T.MeshBasicMaterial({ color: '#fff', depthTest: false, transparent: true });
  g.material = m;
  for (let i = 0; i < 20; i++) {
    const q = new T.Mesh(K.GEO.plane, m);
    q.rotation.x = -Math.PI / 2; q.scale.set(.18, .075, 1); q.renderOrder = 5;
    g.add(q);
  }
  g.visible = false; K.scene.add(g);
  return g;
}
const RAY = new T.Raycaster(), MP = new T.Vector2(), HIT = new T.Vector3(), PL = new T.Plane(new T.Vector3(0, 1, 0), 0);
const V1 = new T.Vector3(), V2 = new T.Vector3(), V3 = new T.Vector3(), SHIFT = new T.Vector3(), UP = new T.Vector3(0, 1, 0);

CC.Play = Play;
})();
