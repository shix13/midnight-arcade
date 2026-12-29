/* Who is who in each level: names, colours, costumes and who loves whom. */
(function () {
'use strict';
const CC = window.CC, K = CC.kit, S = window.Story, LEVELS = window.LEVELS;
const PALETTE = ['#ff6a3d', '#2fb4f5', '#7bd32f', '#c27bff', '#1fc9b0', '#4a6cf7', '#ff9a1f', '#ff5fa8', '#f2d024', '#e0484d'];
const FAMILY = {
  packer: { name: 'Packer', col: '#e9b58c', hat: 'hood', size: 1.12 },
  pip: { name: 'Pip', col: '#ffe066', hat: 'bow', size: 1, lashes: true },
  mama: { name: 'Mama', col: '#ff6fa5', hat: 'bun', size: 1, lashes: true, c: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  papa: { name: 'Papa', col: '#4a6cf7', hat: 'cap', size: 1, moustache: true, c: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  bo: { name: 'Bo', col: '#2fc46e', hat: 'bandage', size: 1, lostEye: 1, c: [[0, 0], [1, 0]] },
};
// Costumes that are part of someone's story.
const DRESS = { Juniper: 'veil', Hollis: 'tophat', Liss: 'veil', Mama: 'bun', Papa: 'cap', Bo: 'bandage', Bram: 'cap', 'Miss Fig': 'bun', Wren: 'cap', Nan: 'bun', Grump: 'cap', Cinder: 'helm', 'Doctor Sall': 'bandage', 'Sister Vow': 'halo', Marn: 'beanie', Sleet: 'beanie' };
const EVERYDAY = [['flower', 'cap', 'beanie', 'tophat', 'bow'], ['beanie', 'beanie', 'cap', 'bandage'], ['bandage', 'bandage', 'flower', 'cap']];

function forLevel(n) {
  const L = LEVELS[n], text = S.LEVELS[n], island = Math.floor(n / 12), r = K.seeded(n * 31 + 5);
  const names = S.FOLK.map(name => [r(), name]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
  const taken = new Set([text.a[0], text.b[0]]);
  const family = name => FAMILY[name.toLowerCase()];
  const cast = L.p.map((p, i) => {
    const side = L.wish.indexOf(i), named = side >= 0;
    let name = named ? (side ? text.b : text.a)[0] : names.shift();
    while (!named && taken.has(name)) name = names.shift();
    taken.add(name);
    let col = PALETTE[(i + n * 3) % PALETTE.length];
    let hat = DRESS[name] || (r() < (named ? .8 : .4) ? r.pick(EVERYDAY[island]) : null);
    const who = { root: i, name, named, side, role: named ? (side ? text.b : text.a)[1] : '' };
    const f = named ? family(name) : null;
    if (f) { col = f.col; hat = f.hat; Object.assign(who, { moustache: f.moustache, lashes: f.lashes, lostEye: f.lostEye }); }
    if (p.f) col = '#585276';
    if (p.kid) {
      Object.assign(who, { name: 'Pip', kid: true, lashes: true });
      col = FAMILY.pip.col; hat = pipHat();
    }
    return Object.assign(who, { col, hat, seed: n * 100 + i + 1, mate: null });
  });
  const [a, b] = L.wish;
  cast[a].mate = b; cast[b].mate = a;
  // gut twins first, then everyone else pairs off with a friend
  L.p.forEach((p, i) => { if (p.l && cast[i].mate === null) { const j = L.p.findIndex((q, k) => k !== i && q.l === p.l); if (cast[j].mate === null) { cast[i].mate = j; cast[j].mate = i; } } });
  if (L.villain) {
    const V = window.Lore.VILLAINS[L.villain.who];
    cast.push({ root: L.p.length, name: V.name, named: false, villain: V, col: V.col, hat: V.hat, seed: n * 100 + 99, mate: null, moustache: L.villain.who === 'grist' });
  }
  let single = null;
  cast.forEach(c => {
    if (c.mate !== null || c.kid || c.villain) return;
    if (single) { c.mate = single.root; single.mate = c.root; single = null; } else single = c;
  });
  return cast;
}
function pipHat() { const it = CC.rewards && CC.rewards.item(CC.Save.data.wear.h); return it ? it.hat : 'bow'; }

function actor(id, tier = 0, scale = CC.SMALL) {
  const f = { ...FAMILY[id] };
  if (id === 'bo' && tier < 6) { f.hat = null; f.lostEye = 0; } // the boy he was
  const c = new CC.Chum({ c: f.c || [[0, 0]], col: f.col, hat: id === 'pip' ? pipHat() : f.hat, tier, seed: id.length * 7 + 3, moustache: f.moustache, lashes: f.lashes, lostEye: f.lostEye });
  c.who = { name: f.name, id };
  c.scale = scale * f.size;
  c.g.scale.setScalar(c.scale);
  if (id === 'packer') { // always carrying it
    const h = new K.T.Group();
    h.position.set(1.32, .36, .6); h.rotation.z = -.3;
    K.shape(K.GEO.box, h, K.paint('#dfe7ee', { metalness: .8, roughness: .25 }), .05, .32, 0, .36, .3, .05);
    K.shape(K.GEO.cyl, h, K.paint('#8a4418'), 0, .05, 0, .05, .4, .05);
    if (!CC.mild()) K.ball(h, K.paint('#b00a26'), .12, .22, .03, .09, .07, .02);
    c.inner.add(h);
  }
  return c;
}
const VOICE = { Grist: .62, 'Alderman Grist': .62, Bellwether: .45, 'The Bellwether': .45, Lull: 1.6, Wisp: 1.45 };
const pitch = name => {
  if (VOICE[name]) return VOICE[name];
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 97;
  return name === 'Pip' ? 1.7 : name === 'The Maw' ? .35 : .75 + (h / 97) * .6;
};
CC.cast = { forLevel, actor, pitch, pipHat, FAMILY };
})();
