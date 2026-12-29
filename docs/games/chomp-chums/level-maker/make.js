// Builds js/levels.js. Every level is proven winnable, with its chops and its last wish, before it is kept.
//   node make.js            all 36 levels
//   node make.js 7 12       only levels 7 and 12
'use strict';
const fs = require('fs'), path = require('path');
const R = require('../js/rules.js'), SPEC = require('./spec.js');
const { key, DIRS, components, touches, extent } = R;
const out = path.join(__dirname, '../js/levels.js');

let seed = 1;
const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32), ri = n => Math.floor(rnd() * n);
const shuffle = a => { for (let i = a.length; i > 1;) { const j = ri(i--); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mins = c => [Math.min(...c.map(q => q[0])), Math.min(...c.map(q => q[1]))];
const norm = c => { const [x, y] = mins(c); return c.map(([a, b]) => [a - x, b - y]).sort((a, b) => a[1] - b[1] || a[0] - b[0]); };
const connected = c => components(c).length === 1;

// One simple outline: no holes, no squares meeting only at a corner.
function clean(c) {
  const s = new Set(c.map(q => key(...q))), has = (x, y) => s.has(key(x, y)), [w, h] = extent(c), empty = [];
  for (let x = 0; x <= w; x++) for (let y = 0; y <= h; y++) {
    const a = has(x - 1, y - 1), b = has(x, y - 1), d = has(x - 1, y), e = has(x, y);
    if ((a && e && !b && !d) || (b && d && !a && !e)) return false;
  }
  for (let x = -1; x <= w; x++) for (let y = -1; y <= h; y++) if (!has(x, y)) empty.push([x, y]);
  return connected(empty);
}
function tile(S, shut) {
  const free = new Set(), parts = [];
  for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) if (!shut.has(key(x, y))) free.add(key(x, y));
  while (free.size) {
    let start, fewest = 9;
    for (const k of free) {
      const [x, y] = k.split(',').map(Number), n = DIRS.filter(([a, b]) => free.has(key(x + a, y + b))).length + rnd() * .5;
      if (n < fewest) { fewest = n; start = [x, y]; }
    }
    const size = S.p[0] + ri(S.p[1] - S.p[0] + 1), part = [start];
    free.delete(key(...start));
    while (part.length < size) {
      const next = part.flatMap(([x, y]) => DIRS.map(([a, b]) => [x + a, y + b]).filter(q => free.has(key(...q))));
      if (!next.length) break;
      const q = next[ri(next.length)];
      free.delete(key(...q)); part.push(q);
    }
    if (part.length < S.p[0] || !clean(norm(part))) return null;
    const [x, y] = mins(part);
    parts.push({ c: norm(part), x, y, abs: part });
  }
  return shuffle(parts);
}
function glue(A, B) {
  const all = [];
  for (const ax of [0, 1]) for (const [P, Q] of [[A, B], [B, A]]) {
    const m = Math.max(...P.map(q => q[ax])) + 1;
    for (let s = -5; s <= 5; s++) {
      const u = [...P, ...Q.map(([x, y]) => (ax ? [x + s, y + m] : [x + m, y + s]))];
      if (!connected(u)) continue;
      const c = norm(u), [w, h] = extent(c);
      if (w <= 5 && h <= 4 && clean(c)) all.push({ c, ax, k: m - mins(u)[ax] });
    }
  }
  return all.length ? all[ri(all.length)] : null;
}

function candidate(S) {
  const shut = new Set();
  while (shut.size < S.m) shut.add(key(ri(S.w), ri(S.h)));
  const molars = [...shut].map(k => k.split(',').map(Number)), open = [];
  let kidAt = null;
  if (S.kid) {
    kidAt = [1 + ri(S.w - 2), 1 + ri(S.h - 2)];
    if (shut.has(key(...kidAt))) return null;
    shut.add(key(...kidAt));
  }
  for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) if (!shut.has(key(x, y))) open.push([x, y]);
  if (!connected(open)) return null;
  const parts = tile(S, shut);
  if (!parts || parts.length < 2 * S.k + S.z + S.f + 2 * S.l) return null;

  const ps = [], cut = [];
  for (let i = 0; i < S.k; i++) {
    const A = parts[2 * i], B = parts[2 * i + 1], g = glue(A.c, B.c);
    if (!g) return null;
    const s = new Set(g.c.map(q => key(...q))), seams = [];
    for (const [x, y] of g.c) for (const [dx, dy] of [[1, 0], [0, 1]]) {
      if (!s.has(key(x + dx, y + dy))) continue;
      if (dx ? !g.ax && x + 1 === g.k : g.ax && y + 1 === g.k) continue;
      seams.push([[x, y], [x + dx, y + dy]]);
    }
    ps.push({ c: g.c, b: shuffle(seams).slice(0, S.b), h: [g.ax, g.k], sol: [A, B], cut: 1 });
    cut.push(A, B);
  }
  const whole = parts.slice(2 * S.k).map(part => ({ c: part.c, sol: [part] }));
  ps.push(...whole);
  const free = () => whole.filter(q => !q.f && !q.l && !q.z), bombs = [];
  for (let i = 0; i < S.f; i++) { const q = free()[0]; q.f = 1; bombs.push(q); }
  for (let i = 0; i < S.l; i++) {
    let pair = null; const f = free();
    for (const a of f) for (const b of f) if (!pair && a !== b && touches(a.sol[0].abs, b.sol[0].abs)) pair = [a, b];
    if (!pair) return null;
    pair.forEach(q => (q.l = i + 1));
  }

  const special = new Set(), pickCells = (from, n) => {
    const got = shuffle(from.filter(q => !special.has(key(...q)))).slice(0, n);
    got.forEach(q => special.add(key(...q)));
    return got.length === n ? got : null;
  };
  const bombCells = new Set(bombs.flatMap(q => q.sol[0].abs).map(q => key(...q)));
  const others = parts.flatMap(p => p.abs).filter(q => !bombCells.has(key(...q)));
  const nearBomb = others.filter(q => bombs.some(b => touches([q], b.sol[0].abs)));
  const ck = pickCells(nearBomb, S.ck); if (!ck) return null;
  const ice = pickCells(others.filter(([x, y]) => DIRS.filter(([a, b]) => {
    const u = x + a, v = y + b;
    return u >= 0 && v >= 0 && u < S.w && v < S.h && !shut.has(key(u, v));
  }).length >= 2), S.ice); if (!ice) return null;
  const blood = pickCells(cut.flatMap(p => p.abs), S.bl); if (!blood) return null;

  for (let i = 0; i < S.z; i++) {
    const q = free()[0]; if (!q) return null;
    const spots = [];
    for (let x = 0; x < S.w; x++) for (let y = 0; y < S.h; y++) {
      if (x === q.sol[0].x && y === q.sol[0].y) continue;
      const cells = q.c.map(([a, b]) => [a + x, b + y]);
      if (cells.every(([a, b]) => a < S.w && b < S.h && !shut.has(key(a, b)) && !special.has(key(a, b)) &&
        !ps.some(o => o.z && o.c.some(([u, v]) => u + o.z[0] === a && v + o.z[1] === b)))) spots.push([x, y]);
    }
    if (!spots.length) return null;
    q.z = spots[ri(spots.length)];
  }

  const fits = (q, need) => (need ? !!q[need] : !q.f);
  const pairs = [];
  for (const a of ps) for (const b of ps) {
    if (a === b || !fits(a, S.A) || !fits(b, S.B)) continue;
    const joined = a.l && a.l === b.l;
    if ((S.A === 'l') !== !!joined) continue;
    if (touches(a.sol.flatMap(s => s.abs), b.sol.flatMap(s => s.abs))) pairs.push([a, b]);
  }
  if (!pairs.length) return null;
  const named = pairs[ri(pairs.length)];
  if (S.kid) ps.push({ c: [[0, 0]], kid: 1, sol: [] });
  shuffle(ps);

  const L = { w: S.w, h: S.h, m: molars, k: S.k, wish: named.map(q => ps.indexOf(q)), p: ps.map(q => {
    const o = { c: q.c };
    for (const f of ['b', 'h', 'z', 'f', 'l', 'kid']) if (q[f] && (f !== 'b' || q.b.length)) o[f] = q[f];
    return o;
  }) };
  if (ck.length) L.ck = ck;
  if (ice.length) L.ice = ice;
  if (blood.length) L.blood = blood;
  return L;
}

function judge(L, S) {
  const route = R.intended(L, R.create(L));
  if (!route || R.won(L, route.state)) return null;
  const wish = R.solve(L, route.state, { wish: true, cap: 100000 });
  if (!wish.found) return null;
  let ways = 0;
  const all = R.solve(L, route.state, { cap: 150000, each: () => ++ways >= 40 });
  if (S.A !== 'l' && !R.solve(L, route.state, { wish: false, cap: 100000 }).found) return null;
  return { L, score: Math.log(all.nodes + 1) - Math.log(ways) * .7 };
}

function build(n) {
  const S = SPEC[n], pool = [];
  seed = 7919 * (n + 3);
  for (let tries = 0; tries < 250000 && pool.length < 40; tries++) {
    const L = candidate(S);
    if (!L) continue;
    const got = judge(L, S);
    if (got) pool.push(got);
  }
  for (const { L, score } of pool.sort((a, b) => b.score - a.score)) {
    if (L.k) {
      const less = R.search(L, R.create(L), L.k - 1, { total: 2000000 });
      if (less.found || less.capped) continue;
    }
    console.error(`level ${n + 1}: ${L.w}x${L.h}, ${L.p.length} chums, ${L.k} chops, difficulty ${score.toFixed(1)}, from ${pool.length}`);
    return L;
  }
  throw new Error('No valid level for ' + (n + 1));
}

if (require.main === module) {
  const only = process.argv.slice(2).map(Number);
  const levels = only.length ? require(out).slice() : [];
  for (let n = 0; n < SPEC.length; n++) if (!only.length || only.includes(n + 1)) levels[n] = build(n);
  fs.writeFileSync(out, `// Generated by level-maker/make.js. Edit level-maker/spec.js rather than this file.
(function (root) {
const LEVELS = [
${levels.map(l => JSON.stringify(l)).join(',\n')}
];
if (typeof module !== 'undefined' && module.exports) module.exports = LEVELS; else root.LEVELS = LEVELS;
})(this);
`);
  for (const k of Object.keys(require.cache)) if (k === out) delete require.cache[k];
  require('./twist.js').build(); // villains are fitted to the boards, so they follow any change to them
}
