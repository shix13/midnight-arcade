/*
  One row per level. Change a row, then run:  node make.js 7   (just level 7)  or  node make.js  (all).
  Fields: w,h board | p [min,max] squares per chum | k chops | m molars | b bones per big chum | z sleepers
          f bombs | ck cracked molars | ice frozen squares | bl blood squares | l gut-linked pairs | kid Pip's square
  A, B: what the two story characters must be: cut, z, f or l (linked to each other).
*/
const e = (w, h, o = {}) => ({ w, h, p: [3, 5], k: 0, m: 0, b: 0, z: 0, f: 0, ck: 0, ice: 0, bl: 0, l: 0, kid: 0, ...o });
module.exports = [
  // Butterwick: packing, chopping, molars, bones, guts, sleepers
  e(3, 3, { p: [3, 3] }),
  e(4, 4, { p: [3, 4] }),
  e(4, 3, { p: [3, 4], k: 1, A: 'cut' }),
  e(4, 4, { p: [3, 4], k: 1, m: 2 }),
  e(5, 4, { k: 1, b: 1, A: 'cut' }),
  e(5, 4, { p: [3, 4], l: 1, A: 'l', B: 'l' }),
  e(5, 5, { k: 2, m: 1, b: 1 }),
  e(5, 4, { k: 1, z: 1, A: 'cut', B: 'z' }),
  e(5, 5, { k: 1, m: 2, b: 2, l: 1 }),
  e(5, 5, { p: [3, 4], k: 2, m: 3, b: 2 }),
  e(6, 5, { k: 1, b: 2, l: 1, z: 1 }),
  e(6, 6, { k: 2, m: 3, b: 2, l: 1, z: 1, A: 'cut' }),
  // Mournfrost: ice, then bombs
  e(4, 4, { p: [3, 4], ice: 2 }),
  e(5, 4, { k: 1, ice: 2, b: 1, A: 'cut' }),
  e(5, 5, { k: 1, ice: 3, l: 1, A: 'l', B: 'l' }),
  e(4, 4, { p: [3, 4], f: 1, ck: 2, A: 'f' }),
  e(5, 5, { k: 1, f: 1, ck: 2, ice: 2, m: 1 }),
  e(5, 5, { k: 2, ice: 4, b: 2 }),
  e(6, 5, { k: 1, f: 1, ck: 3, ice: 2, l: 1 }),
  e(6, 5, { k: 1, z: 1, ice: 3, b: 2, m: 1, B: 'z' }),
  e(6, 5, { k: 2, ice: 3, l: 1, b: 2 }),
  e(6, 5, { k: 3, p: [3, 4], b: 1, m: 2, ice: 2, A: 'cut' }),
  e(6, 6, { k: 2, f: 1, ck: 3, z: 1, ice: 3, b: 2, m: 1 }),
  e(6, 6, { k: 2, f: 1, ck: 2, l: 1, ice: 4, b: 2, m: 2, A: 'cut' }),
  // The Gullet: blood squares, everything at once, and Pip
  e(4, 4, { p: [3, 4], k: 1, bl: 2, A: 'cut' }),
  e(5, 4, { k: 1, bl: 3, b: 2, A: 'cut' }),
  e(5, 5, { k: 2, bl: 4, m: 1, b: 1, A: 'cut' }),
  e(5, 5, { k: 1, bl: 2, l: 1, A: 'l', B: 'l' }),
  e(6, 5, { k: 2, bl: 4, m: 2, b: 2 }),
  e(6, 5, { k: 2, bl: 3, z: 1, b: 2, B: 'z' }),
  e(6, 5, { k: 2, bl: 3, f: 1, ck: 2, b: 2 }),
  e(6, 5, { k: 1, bl: 2, f: 1, ck: 3, ice: 2, A: 'f' }),
  e(6, 6, { k: 3, bl: 5, m: 2, b: 2, A: 'cut' }),
  e(6, 6, { k: 2, bl: 3, f: 1, ck: 2, l: 1, m: 1, b: 2 }),
  e(6, 6, { k: 3, p: [3, 4], bl: 4, z: 1, f: 1, ck: 2, m: 2, b: 2, A: 'cut' }),
  e(7, 6, { k: 2, p: [4, 5], bl: 4, l: 1, ice: 2, b: 2, m: 2, kid: 1 }),
];
