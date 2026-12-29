/*
  The rules of the puzzle, with no DOM and no Three.js.
  The game, the hint button, the level maker and the verifier all use this one file.

  Level: w, h       board size
         m          molars: never usable
         ck         cracked molars: open once a bomb chum lands beside them
         ice        frozen squares: melt once two neighbouring squares hold chums
         blood      squares that only accept a chum that has been chopped
         k          number of chops
         p          chums: {c: cells, b: bones, h: intended chop, z: asleep at, f: bomb, l: gut link, kid: goes last}
         wish       two chum indexes who want to end up touching
         villain    {who, c, shun}: may be fed in place of one neighbour of the same size, who then walks free.
                    shun: will not lie beside either of the two in the wish. Added by js/twists.js.
*/
(function (root) {
'use strict';
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const key = (x, y) => x + ',' + y;
const clone = s => JSON.parse(JSON.stringify(s));
const byId = (s, id) => s.pieces.find(p => p.id === id);
const extent = c => [Math.max(...c.map(q => q[0])) + 1, Math.max(...c.map(q => q[1])) + 1];
const cellsAt = (p, at = p.at) => p.c.map(([x, y]) => [x + at[0], y + at[1]]);
const touches = (A, B) => A.some(([a, b]) => B.some(([c, d]) => Math.abs(a - c) + Math.abs(b - d) === 1));

function components(cells) {
  const left = new Map(cells.map(q => [key(...q), q])), out = [];
  while (left.size) {
    const first = left.values().next().value, group = [first];
    left.delete(key(...first));
    for (const [x, y] of group)
      for (const [a, b] of DIRS) {
        const n = left.get(key(x + a, y + b));
        if (n) { left.delete(key(...n)); group.push(n); }
      }
    out.push(group);
  }
  return out;
}

function create(level) {
  const s = { chops: level.k, broken: [], melted: [], pieces: level.p.map((p, i) => ({
    id: String(i), root: i, c: p.c, b: p.b || [], h: p.h || null, cut: [], at: p.z || null,
    zz: !!p.z, f: p.f ? 1 : 0, sooty: 0, l: p.l || 0, kid: p.kid ? 1 : 0 })) };
  if (level.villain) s.pieces.push({ id: 'v', root: level.p.length, c: level.villain.c, b: [], h: null, cut: [], at: null,
    zz: false, f: 0, sooty: 0, l: 0, kid: 0, v: 1 });
  settle(level, s);
  return s;
}
const villainOf = s => s.pieces.find(p => p.v) || null;
/* Who could walk free: nobody cut, named, joined, carrying powder or found asleep, and the same size as the villain. */
function canSpare(level, p) {
  const V = level.villain;
  if (!V || p.v || p.kid || p.cut.length || p.c.length !== V.c.length || level.wish.includes(p.root)) return false;
  const first = level.p[p.root];
  return !first.f && !first.l && !first.z;
}
function spared(level, s) {
  const v = villainOf(s);
  if (!v || !v.at) return null;
  const out = s.pieces.filter(p => !p.at);
  return out.length === 1 && canSpare(level, out[0]) ? out[0] : null;
}

function occupied(s, except) {
  const m = new Map();
  for (const p of s.pieces) if (p.at && p.id !== except) for (const q of cellsAt(p)) m.set(key(...q), p.id);
  return m;
}
function blocked(level, s) {
  const m = new Map();
  for (const q of level.m || []) m.set(key(...q), 'molar');
  for (const q of level.ck || []) if (!s.broken.includes(key(...q))) m.set(key(...q), 'cracked');
  for (const q of level.ice || []) if (!s.melted.includes(key(...q))) m.set(key(...q), 'ice');
  return m;
}
function partner(s, p) { return p.l ? s.pieces.find(q => q.id !== p.id && q.l === p.l) || null : null; }
function linkOK(s, p) {
  const q = partner(s, p);
  return !q || !p.at || !q.at || touches(cellsAt(p), cellsAt(q));
}

/* '' when it fits, otherwise the reason it does not. */
function whyNot(level, s, id, at) {
  const p = byId(s, id), shut = blocked(level, s), taken = occupied(s, id);
  const cells = cellsAt(p, at);
  if (cells.some(([x, y]) => x < 0 || y < 0 || x >= level.w || y >= level.h)) return 'outside';
  for (const q of cells) {
    const k = key(...q);
    if (shut.has(k)) return shut.get(k);
    if (taken.has(k)) return 'taken';
  }
  if (!p.cut.length && (level.blood || []).some(b => cells.some(q => q[0] === b[0] && q[1] === b[1]))) return 'blood';
  if (level.villain && level.villain.shun) {
    const named = q => level.wish.includes(q.root);
    const foes = p.v ? s.pieces.filter(q => q.at && named(q)) : named(p) ? s.pieces.filter(q => q.at && q.v) : [];
    if (foes.some(q => touches(cells, cellsAt(q)))) return 'shun';
  }
  if (p.kid && s.pieces.some(q => q.id !== id && (!q.at || q.zz || !linkOK(s, q)))) return 'kid';
  return '';
}

function settle(level, s) {
  const fresh = [], taken = occupied(s);
  for (const [x, y] of level.ice || []) {
    const k = key(x, y);
    if (s.melted.includes(k)) continue;
    if (DIRS.filter(([a, b]) => taken.has(key(x + a, y + b))).length >= 2) { s.melted.push(k); fresh.push(k); }
  }
  return fresh;
}
function wake(s) {
  const woke = [];
  for (const p of s.pieces) if (p.zz) { p.zz = false; p.at = null; woke.push(p.id); }
  return woke;
}

function place(level, state, id, at) {
  if (byId(state, id).zz || whyNot(level, state, id, at)) return null;
  const s = clone(state), p = byId(s, id), ev = { broken: [], woke: [], melted: [] };
  p.at = at.slice();
  if (p.f) {
    const mine = cellsAt(p);
    for (const q of level.ck || [])
      if (!s.broken.includes(key(...q)) && touches([q], mine)) { s.broken.push(key(...q)); ev.broken.push(key(...q)); }
    if (ev.broken.length) {
      p.sooty = 1; ev.woke = wake(s);
      // The powder lasts until the last cracked molar is gone.
      if ((level.ck || []).every(q => s.broken.includes(key(...q)))) p.f = 0;
    }
  }
  ev.melted = settle(level, s);
  return { state: s, ev };
}
function lift(state, id) {
  const s = clone(state), p = byId(s, id);
  if (p.zz) return null;
  p.at = null;
  return { state: s, ev: {} };
}

const hitsBone = (p, ax, k) => p.b.some(([a, b]) => a[ax] !== b[ax] && Math.max(a[ax], b[ax]) === k);
function whyNoChop(s, p, ax, k) {
  if (s.chops < 1) return 'empty';
  if (p.v) return 'villain';
  if (p.zz) return 'asleep';
  if (p.at) return 'inside';
  if (p.f) return 'bomb';
  if (p.kid) return 'kid';
  if (p.l) return 'guts';
  if (hitsBone(p, ax, k)) return 'bone';
  if (!p.c.some(q => q[ax] < k) || !p.c.some(q => q[ax] >= k)) return 'miss';
  return '';
}
function chop(level, state, id, ax, k) {
  if (whyNoChop(state, byId(state, id), ax, k)) return null;
  const s = clone(state), p = byId(s, id), all = new Set(p.c.map(q => key(...q)));
  const groups = [...components(p.c.filter(q => q[ax] < k)), ...components(p.c.filter(q => q[ax] >= k))];
  const parts = groups.map((c, i) => {
    const mx = Math.min(...c.map(q => q[0])), my = Math.min(...c.map(q => q[1]));
    const mine = new Set(c.map(q => key(...q))), move = ([x, y]) => [x - mx, y - my];
    const cut = p.cut.filter(q => mine.has(key(q[0], q[1]))).map(q => [...move(q), q[2], q[3]]);
    for (const [x, y] of c)
      for (const d of [-1, 1]) {
        const n = key(ax ? x : x + d, ax ? y + d : y);
        if (all.has(n) && !mine.has(n)) cut.push([...move([x, y]), ax ? 0 : d, ax ? d : 0]);
      }
    return { id: p.id + '.' + i, root: p.root, c: c.map(move), cut, h: null, at: null, zz: false, f: 0, sooty: p.sooty, l: 0, kid: 0,
      b: p.b.filter(([a, b]) => mine.has(key(...a)) && mine.has(key(...b))).map(e => e.map(move)), from: [mx, my] };
  });
  s.chops--;
  s.pieces.splice(s.pieces.indexOf(p), 1, ...parts);
  return { state: s, ev: { parts: parts.map(q => q.id), woke: wake(s) } };
}

function complete(level, s) {
  if (s.pieces.some(p => p.zz) || occupied(s).size !== level.w * level.h - (level.m || []).length) return false;
  const out = s.pieces.filter(p => !p.at);
  return !out.length || (out.length === 1 && (!!out[0].v || !!spared(level, s)));
}
const won = (level, s) => complete(level, s) && s.pieces.every(p => linkOK(s, p));
function wishMet(level, s, at) {
  if (!level.wish) return true;
  const get = r => s.pieces.filter(p => p.root === r).flatMap(p => {
    const a = at ? at[p.id] : p.at;
    return a ? cellsAt(p, a) : [];
  });
  return touches(get(level.wish[0]), get(level.wish[1]));
}

/* A square where a loose bomb would break something right now. */
function detonation(level, s, final) {
  const left = (level.ck || []).filter(q => !s.broken.includes(key(...q)));
  if (!left.length) return null;
  let best = null, most = 0;
  for (const p of s.pieces) {
    if (!p.f || p.at || p.zz) continue;
    for (let y = 0; y < level.h; y++) for (let x = 0; x < level.w; x++) {
      const cells = cellsAt(p, [x, y]), hits = left.filter(q => touches([q], cells)).length;
      if (!hits) continue;
      // as many molars as possible, and where it is going to end up anyway
      const score = hits * 2 + (final && String(final[p.id]) === String([x, y]) ? 1 : 0);
      if (score > most && !whyNot(level, s, p.id, [x, y])) { most = score; best = { id: p.id, at: [x, y] }; }
    }
  }
  return best;
}

/* ---------- solver ---------- */
function board(level) {
  const molar = new Set((level.m || []).map(q => key(...q))), index = new Map();
  for (let y = 0; y < level.h; y++) for (let x = 0; x < level.w; x++) if (!molar.has(key(x, y))) index.set(key(x, y), index.size);
  return index;
}
function options(level, s, p, index) {
  const out = [], [w, h] = extent(p.c);
  const blood = new Set(p.cut.length ? [] : (level.blood || []).map(q => key(...q)));
  for (let y = 0; y <= level.h - h; y++)
    next: for (let x = 0; x <= level.w - w; x++) {
      const idx = []; let lo = 0, hi = 0;
      for (const [a, b] of p.c) {
        const k = key(a + x, b + y), i = index.get(k);
        if (i === undefined || blood.has(k)) continue next;
        idx.push(i);
        if (i < 32) lo |= 1 << i; else hi |= 1 << (i - 32);
      }
      out.push({ p, at: [x, y], idx, lo, hi, first: p.at && p.at[0] === x && p.at[1] === y ? 0 : 1 });
    }
  return out;
}

/* Order in which a finished board can really be built, or null if it cannot. */
function buildOrder(level, state, at) {
  let s = clone(state);
  for (const p of s.pieces) if (!p.zz) p.at = null;
  const order = [], placed = new Set(), rank = p => (p.f ? 0 : p.kid ? 2 : 1);
  while (!won(level, s)) {
    let bang;
    while ((bang = detonation(level, s, at))) s = lift(place(level, s, bang.id, bang.at).state, bang.id).state;
    let moved = false;
    for (const p of s.pieces.slice().sort((a, b) => rank(a) - rank(b))) {
      if (p.zz || placed.has(p.id)) continue;
      const r = place(level, s, p.id, at[p.id]);
      if (r) { s = r.state; order.push(p.id); placed.add(p.id); moved = true; break; }
    }
    if (!moved) return null;
  }
  return order;
}

/* opt: wish and spare (true/false/undefined), each(solution) => stop, keep, cap, relaxed. */
function solve(level, s, opt = {}) {
  const v = villainOf(s);
  if (!v) return opt.spare ? { found: null, nodes: 0, capped: false, count: 0 } : fit(level, s, opt);
  const goes = [];  // who stays out of the mouth, the kinder answer first
  if (opt.spare !== false) goes.push(...s.pieces.filter(p => canSpare(level, p) && !(opt.keep && p.at)));
  if (!opt.spare && !(opt.keep && v.at)) goes.push(v);
  const res = { found: null, nodes: 0, capped: false, count: 0 };
  for (const out of goes) {
    let stop = false;
    const each = opt.each && (found => (stop = !!opt.each(found)));
    const r = fit(level, { ...s, pieces: s.pieces.filter(p => p !== out) }, { ...opt, each });
    res.nodes += r.nodes; res.count += r.count; res.capped = res.capped || r.capped;
    if (r.found && !res.found) res.found = r.found;
    if (stop || (res.found && !opt.each)) break;
  }
  return res;
}
/* Exact cover of the board by exactly these pieces. */
function fit(level, s, opt) {
  const index = board(level), N = index.size, res = { found: null, nodes: 0, capped: false, count: 0 };
  if (s.pieces.reduce((n, p) => n + p.c.length, 0) !== N) return res;
  const cover = Array.from({ length: N }, () => []);
  for (const p of s.pieces) {
    let list = options(level, s, p, index);
    if (opt.keep && p.at && !p.zz) list = list.filter(o => !o.first);
    if (!list.length) return res;
    for (const o of list) for (const i of o.idx) cover[i].push(o);
  }
  for (const c of cover) c.sort((a, b) => a.first - b.first);
  const used = new Set(), at = {}, cap = opt.cap || 200000;
  let lo = 0, hi = 0, stop = false;
  (function search() {
    if (++res.nodes > cap) { res.capped = stop = true; return; }
    let best = null;
    for (let i = 0; i < N; i++) {
      if (i < 32 ? lo & (1 << i) : hi & (1 << (i - 32))) continue;
      const live = [];
      for (const o of cover[i]) {
        if (!used.has(o.p) && !(o.lo & lo) && !(o.hi & hi)) { live.push(o); if (best && live.length >= best.length) break; }
      }
      if (!live.length) return;
      if (!best || live.length < best.length) { best = live; if (live.length === 1) break; }
    }
    if (!best) {
      if (used.size !== s.pieces.length) return;
      let order = null;
      if (!opt.relaxed) {
        if (opt.wish !== undefined && wishMet(level, s, at) !== opt.wish) return;
        order = buildOrder(level, s, at);
        if (!order) return;
      }
      res.count++;
      const found = { at: { ...at }, order };
      res.found = res.found || found;
      stop = opt.each ? !!opt.each(found) : true;
      return;
    }
    for (const o of best) {
      if (o.p.l && !opt.relaxed) {
        const q = partner(s, o.p);
        if (q && used.has(q) && !touches(cellsAt(o.p, o.at), cellsAt(q, at[q.id]))) continue;
      }
      used.add(o.p); at[o.p.id] = o.at; lo |= o.lo; hi |= o.hi;
      search();
      used.delete(o.p); delete at[o.p.id]; lo ^= o.lo; hi ^= o.hi;
      if (stop) return;
    }
  })();
  return res;
}

function chopChoices(s, p) {
  const out = [], e = extent(p.c);
  for (const ax of [0, 1]) for (let k = 1; k < e[ax]; k++) if (!whyNoChop(s, p, ax, k)) out.push([ax, k]);
  return out;
}
const unplaced = s => ({ ...s, pieces: s.pieces.map(p => (p.zz ? p : { ...p, at: null })) });

/* Can it be solved with at most `budget` more chops? */
function search(level, state, budget, opt = {}) {
  const steps = searchSteps(level, state, budget, opt);
  for (;;) { const step = steps.next(); if (step.done) return step.value; }
}
/* The same search, handing back control between boards, so a game can spread it over several frames. */
function* searchSteps(level, state, budget, opt = {}) {
  const index = board(level), meter = { left: opt.total || 200000 };
  let capped = false;
  function* go(s, left, chops) {
    yield;
    if (meter.left <= 0) { capped = true; return null; }
    meter.left -= 20;
    // one breath for each way of leaving somebody out
    const ways = villainOf(s) && opt.spare === undefined ? [true, false] : [opt.spare];
    for (const spare of ways) {
      const r = solve(level, s, { ...opt, spare, cap: Math.min(meter.left, opt.cap || 50000) });
      meter.left -= r.nodes;
      capped = capped || r.capped;
      if (r.found) return { chops, state: s, ...r.found };
      if (ways.length > 1) yield;
    }
    if (!left) return null;
    const loose = unplaced(s);
    // A chum with nowhere to go has to be cut, so there is no need to try the others first.
    const stuck = loose.pieces.find(p => !p.v && !canSpare(level, p) && !options(level, s, p, index).length);
    for (const p of stuck ? [stuck] : loose.pieces)
      for (const [ax, k] of chopChoices(loose, p)) {
        const got = yield* go(chop(level, loose, p.id, ax, k).state, left - 1, [...chops, [p.id, ax, k]]);
        if (got) return got;
      }
    return null;
  }
  const found = yield* go(state, budget, []);
  return { found, capped };
}

function intended(level, state) {
  let s = state; const chops = [];
  for (const p of state.pieces) {
    if (!p.h || !s.chops) continue;
    const r = chop(level, unplaced(s), p.id, ...p.h);
    if (!r) return null;
    s = r.state; chops.push([p.id, ...p.h]);
  }
  return { state: s, chops };
}

/* Can this still be won? Returns true when it certainly cannot. */
function* deadSteps(level, s) {
  const route = intended(level, s);
  if (route) {
    const v = villainOf(route.state), tries = v ? [{ spare: false }, { spare: true }] : [{}];
    for (const opt of tries) {
      yield;
      if (solve(level, route.state, { ...opt, cap: 30000 }).found) return false;
    }
  }
  const r = yield* searchSteps(level, s, s.chops, { total: 120000, cap: 15000 });
  return !r.found && !r.capped;
}

/* What should the player do next? */
function hint(level, s) {
  let plan = null, capped = false;
  const route = intended(level, s);
  // Keep what is already in the mouth where possible, but never at the cost of the last wish.
  const tries = [{ wish: true, keep: true }, { wish: true, spare: true }, { wish: true }, { keep: true }, {}];
  // when the board has no answer at all, there is no point asking for a kinder one
  const any = route && solve(level, route.state, { cap: 60000 });
  if (route && (any.found || any.capped)) for (const opt of tries) {
    if (opt.keep && route.chops.length) continue;
    const r = solve(level, route.state, { ...opt, cap: 60000 });
    if (r.found) { plan = { chops: route.chops, state: route.state, ...r.found }; break; }
  }
  if (!plan) { const r = search(level, s, s.chops, { total: 120000 }); plan = r.found; capped = r.capped; }
  if (!plan) return { type: capped ? 'unsure' : 'dead' };
  if (plan.chops.length) {
    const [id, ax, k] = plan.chops[0];
    return byId(s, id).at ? { type: 'remove', id } : { type: 'chop', id, ax, k };
  }
  const bomb = s.pieces.find(p => p.f && !p.zz);
  if (bomb && (level.ck || []).some(q => !s.broken.includes(key(...q)))) {
    // Molars first: free the bomb, or whoever lies where it needs to go.
    const bang = detonation(level, bomb.at ? lift(s, bomb.id).state : s, plan.at);
    if (bang) return bomb.at ? { type: 'remove', id: bomb.id } : { type: 'place', id: bang.id, at: bang.at };
    const clear = detonation(level, unplaced(s), plan.at);
    if (clear) {
      const want = cellsAt(byId(s, clear.id), clear.at).map(q => key(...q));
      const inWay = s.pieces.find(p => p.at && !p.zz && p.id !== clear.id && cellsAt(p).some(q => want.includes(key(...q))));
      if (inWay) return { type: 'remove', id: inWay.id };
    }
  }
  const wrong = s.pieces.find(p => p.at && !p.zz && String(p.at) !== String(plan.at[p.id]));
  if (wrong) return { type: 'remove', id: wrong.id };
  for (const id of plan.order) {
    if (!byId(s, id).at && !whyNot(level, s, id, plan.at[id])) return { type: 'place', id, at: plan.at[id] };
  }
  const inside = s.pieces.find(p => p.at && p.f) || s.pieces.find(p => p.at && !p.zz);
  return inside ? { type: 'remove', id: inside.id } : { type: 'unsure' };
}

const Rules = { DIRS, villainOf, canSpare, spared, key, clone, byId, extent, cellsAt, touches, components, create, occupied, blocked, whyNot, place, lift,
  partner, linkOK, hitsBone, whyNoChop, chop, complete, won, wishMet, solve, search, deadSteps, intended, detonation, hint };
if (typeof module !== 'undefined' && module.exports) module.exports = Rules; else root.Rules = Rules;
})(this);
