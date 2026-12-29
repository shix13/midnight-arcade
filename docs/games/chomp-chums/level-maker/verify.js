// Proves every level in js/levels.js:  node verify.js
'use strict';
const R = require('../js/rules.js'), LEVELS = require('../js/levels.js'), S = require('../js/story.js');
require('../js/twists.js');
let bad = 0;
const problem = (n, what) => { bad++; console.log(`level ${n + 1}: ${what}`); };
if (LEVELS.length !== S.LEVELS.length) problem(-1, 'levels and story differ in length');
LEVELS.forEach((L, n) => {
  const start = R.create(L), route = R.intended(L, start);
  if (!route || !R.solve(L, route.state).found) return problem(n, 'cannot be won');
  if (!R.solve(L, route.state, { wish: true }).found) problem(n, 'last wish cannot be granted');
  if (L.k) {
    const less = R.search(L, start, L.k - 1, { total: 5000000, spare: false });
    if (less.found) problem(n, 'winnable with fewer chops');
    else if (less.capped) problem(n, 'could not prove the chops are all needed');
  }
  if (L.villain) {
    if (!R.solve(L, route.state, { spare: false, wish: true }).found) problem(n, 'cannot be won without the villain');
    if (!R.solve(L, route.state, { spare: true, wish: true }).found) problem(n, 'nobody can be spared with the wish granted');
  }
  // follow the hint from the start to the end
  let s = start, moves = 0, detours = 0;
  while (!R.won(L, s) && moves < 50) {
    const h = R.hint(L, s);
    if (h.type === 'remove') detours++;
    const r = h.type === 'chop' ? R.chop(L, s, h.id, h.ax, h.k)
      : h.type === 'place' ? R.place(L, s, h.id, h.at)
      : h.type === 'remove' ? R.lift(s, h.id) : null;
    if (!r) return problem(n, `hint gave up (${h.type})`);
    s = r.state; moves++;
  }
  if (!R.won(L, s)) return problem(n, 'hint never finishes');
  if (!R.wishMet(L, s)) problem(n, 'hint misses the last wish');
  if (L.villain && !R.spared(L, s)) problem(n, 'hint spares nobody');
  // each bomb blast may cost one lift, nothing else should
  if (detours > (L.ck || []).length) problem(n, `hint takes back ${detours} moves`);
  console.log(`${String(n + 1).padStart(2)}  ${L.w}x${L.h}  ${L.p.length} chums  ${L.k} chops  ${moves} moves  ${detours} lifts  ${S.LEVELS[n].t}`);
});
console.log(bad ? `${bad} problems` : `All ${LEVELS.length} levels check out.`);
process.exitCode = bad ? 1 : 0;
