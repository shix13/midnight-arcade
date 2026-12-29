/* Goodbyes, the chomp, what is left, and the reward card. */
(function () {
'use strict';
const CC = window.CC, K = CC.kit, T = K.T, U = CC.ui, G = CC.gore, A = CC.audio.play, { rnd, pick } = K;

async function meal(P) {
  const { L, tier, text: X, monster: M } = P, inside = p => !!P.piece(p.id).at, all = [...P.chums.values()].filter(inside);
  const out = [...P.chums.values()].filter(p => !inside(p)), foe = all.find(p => p.who.villain), Lore = window.Lore;
  const alive = () => CC.screen === P;
  const wish = P.result.wish, [a, b] = L.wish.map(r => P.find(r)[0]);
  U.hud('meal'); U.tip(''); U.hush(); CC.audio.mood(0); CC.audio.music('farewell');
  U.$('skip').hidden = false;

  for (const p of out) if (p.who.villain) p.g.visible = false; // he slips away
  if (P.free) {                                                 // and somebody else walks
    const p = P.chums.get(P.free.id);
    p.feel = 0; p.set('cry');
    await P.wait(.3); if (!alive()) return;
    p.set('happy');
    if (!P.skip) { p.hop = 1; U.say(p, pick(Lore.WALKED), 2.2); G.heart(p.pos.x, 1.2, p.pos.z); A.souls(); }
    await P.wait(1.5); if (!alive()) return;
    p.home.set(p.pos.x * .4 + (p.pos.x < 0 ? -15 : 15), 0, p.pos.z + 3);
    await P.wait(1);
    if (!alive()) return;
    p.g.visible = false; U.hush();
  }
  // last words
  await P.wait(.45);
  if (!alive()) return;
  if (!P.skip) K.view.look(new T.Vector3(0, 0, .15), (Math.max(L.w, L.h) * 2.5 * Math.max(1, .78 / (innerWidth / innerHeight)) + 4) * (P.compact ? 1.16 : 1));
  for (const p of all) { p.feel = 0; p.set(p.who.villain ? 'horror' : p.who.named ? (wish ? 'love' : 'plead') : p.seed % 2 ? 'cry' : 'brave'); }
  for (const p of P.witnesses) { p.feel = 0; p.set('cry'); }
  await P.wait(1);
  if (!P.skip) { U.say(a, X.fa, 3.3); if (wish) G.heart(a.pos.x, 1.3, a.pos.z); }
  await P.wait(3.3);
  if (!alive()) return;
  if (!P.skip) { U.hush(); U.say(b, X.fb, 3.3); A.sob(CC.cast.pitch(b.who.name)); if (wish) G.heart(b.pos.x, 1.3, b.pos.z); }
  await P.wait(3.3);
  if (!alive()) return;
  if (foe) {
    if (!P.skip) { U.hush(); U.say(foe, foe.who.villain.last, 2.8); }
    await P.wait(2.8);
    if (!alive()) return;
  }

  // the chomp
  U.hush();
  for (const p of all) p.set(p.who.named && wish ? 'love' : 'horror');
  for (const p of P.witnesses) p.set('wail');
  if (!P.skip) A.whimper(1.7);
  CC.audio.music('none'); // the score is gone before the teeth move
  await P.wait(.8);
  if (!alive()) return;
  const cols = all.map(p => p.col), W = L.w / 2 + 1.1, H = L.h / 2 + 1.1;
  const edge = () => (Math.random() < .5 ? [rnd(W, -W), H] : [(Math.random() < .5 ? -1 : 1) * W, rnd(H, -H)]);
  const gush = n => {
    for (let i = 0; i < n; i++) {
      const [x, z] = edge();
      G.spray(x, .8, z, 8 + tier, 5 + tier * .2, Math.random() < .85 ? '#c8102f' : pick(cols), 6);
      G.splat(x * rnd(1.35, 1.08), z * rnd(1.35, 1.08), rnd(2.6, 1.1) + tier * .2);
    }
  };
  const bite = i => {
    if (P.skip) return;
    A.chew(tier); gush(3 + (tier >> 1));
    K.view.bump(.4);
    if (i < 2 || tier >= 4) A.scream(rnd(1.4, .7), .05, rnd(.5, .3));
    for (let j = 0; j < Math.min(4, tier >> 1); j++) { const [x, z] = edge(); G.gib(G.loot(tier), x * 1.1, 1, z * 1.1, 4.5, pick(cols)); }
  };

  M.slam();
  await P.wait(.14);
  if (!alive()) return;
  U.setTags([]);
  for (const p of all) p.g.visible = false;
  for (const r of G.ropes.slice()) r.kill();
  if (!P.skip) {
    A.slam(); U.buzz([70, 40, 110]);
    CC.audio.sfx(CC.mild() ? 'cloth' : 'bite');
    all.slice(0, 4).forEach((p, i) => A.scream(CC.cast.pitch(p.who.name), i * .09));
    gush(12 + tier * 2);
    for (let i = 0; i < 6 + tier * 2; i++) { const [x, z] = edge(); G.gib(G.loot(tier), x * 1.1, 1, z * 1.1, 5, pick(cols)); }
    G.lens(3 + tier); K.view.bump(1);
    if (tier >= 3) for (const s of [-1, 1]) G.pool(s * W, H + .4, 2 + tier * .35);
  }
  const strands = P.skip || CC.mild() ? 0 : Math.min(7, 3 + (tier >> 1));
  const spaghetti = Array.from({ length: strands }, (_, i) => {
    const x = ((i + .5) / strands - .5) * L.w;
    return new G.Gut(() => [x, .98, L.h / 2 + 1.02], null, { n: 11 + (i % 2) * 4, seg: .17, r: .13 });
  });
  for (let i = 0; i < 2 + Math.ceil(tier / 3); i++) {
    await P.wait(.32); if (!alive()) return;
    M.lift(-.22);
    await P.wait(.17); if (!alive()) return;
    M.slam(); bite(i);
  }

  // a villain is not chewed quickly
  if (foe && !P.skip) {
    const V = foe.who.villain, caption = U.$('caption'), mild = CC.mild();
    await P.wait(.5); if (!alive()) return;
    caption.textContent = mild ? 'It took its time over him.' : V.end;
    caption.classList.add('on');
    for (let i = 0; i < 4 && !P.skip; i++) {
      await P.wait(.5); if (!alive()) return;
      M.lift(-.5);
      A.scream(CC.cast.pitch(V.name) * (1 + i * .12), 0, .45);
      await P.wait(.3); if (!alive()) return;
      M.slam(); bite(i); U.buzz(30);
      const [x, z] = edge();
      for (const part of ['hand', 'eye', 'spine', 'tooth', 'liver', 'skull'].slice(i, i + 3)) G.gib(part, x * 1.05, 1.2, z * 1.05, 4, foe.col);
      G.pool(x * 1.15, z * 1.15, 2.2 + i * .4); G.lens(2);
    }
    await P.wait(.7);
    caption.classList.remove('on');
    if (!alive()) return;
  }
  // from the second act on, it opens up to show you
  if (tier >= 1 && !P.skip && !CC.mild()) {
    await P.wait(.5); if (!alive()) return;
    const mess = remains(P, wish, a, b, all);
    M.lift(-1.2); A.squish();
    await P.wait(wish ? .7 : .45); if (!alive()) return;
    if (wish && !P.skip) {
      G.heart(0, 1.4, 0);
      U.$('caption').textContent = 'They are still holding hands.';
      U.$('caption').classList.add('on');
      A.love();
    }
    await P.wait(wish ? 2.4 : 1.3);
    U.$('caption').classList.remove('on');
    if (!alive()) { K.dispose(mess); return; }
    M.slam(); bite(9);
    await P.wait(.15);
    K.dispose(mess);
    if (!alive()) return;
  }

  await P.wait(.4); if (!alive()) return;
  for (const g of spaghetti) g.slurp = true;
  if (!P.skip) A.slurp();
  await P.wait(.6); if (!alive()) return;
  if (!P.skip) A.gulp();
  await P.wait(.5); if (!alive()) return;
  M.lift(-.55);
  if (!P.skip) {
    A.burp();
    const style = CC.Save.data.wear.s, pair = [a, b], rest = all.filter(p => p !== a && p !== b && !p.who.villain), n = rest.length + 2; // villains get no souls
    [...pair, ...rest].forEach((p, i) => {
      const close = wish && i < 2;
      G.soul(close ? (i - .5) * .75 : (i - (n - 1) / 2) * Math.min(.95, (L.w + 1) / n), .6, L.h / 2 + (close ? .1 : .5), p.col, close ? 0 : .35 + i * .12, style);
    });
    A.souls();
    if (P.pip) U.say(P.pip, `Bye, ${X.a[0]}. Bye, ${X.b[0]}.`, 2.6);
  }
  await P.wait(2.7); if (!alive()) return;
  U.$('skip').hidden = true;
  CC.results(P);
}

/* What is left in the mouth after chewing. */
function remains(P, wish, a, b, all) {
  const { L, tier } = P, g = new T.Group(), r = K.seeded(P.n + 99), { ball, shape, paint, GEO } = K;
  const meat = ['#7d0620', '#a5122c', '#c8415c', '#5f0b20'].map(c => paint(c, { roughness: .15 })), bone = paint('#efdcb4', { roughness: .35 });
  const dead = K.texture(256, 256, x => CC.faces.draw(x, 'dead', { wound: 8 }));
  const deadMat = new T.MeshBasicMaterial({ map: dead, transparent: true, depthWrite: false });
  for (const [k] of P.monster.cells) {
    const [cx, , cz] = P.monster.pos(k);
    ball(g, meat[Math.floor(r(4))], cx + r(.12, -.12), .22, cz + r(.12, -.12), r(.62, .4), r(.3, .15), r(.58, .4));
    const roll = r();
    if (roll < .28) shape(GEO.cyl, g, bone, cx, .47, cz, .05, r(.7, .4), .05, Math.PI / 2, 0, r(3));
    else if (roll < .45) ball(g, paint(r.pick(all).skin), cx, .4, cz, r(.3, .2), .14, r(.25, .15));
    else if (roll < .55) { ball(g, paint('#fffaf2'), cx, .52, cz, .17); ball(g, paint('#1c0716'), cx, .67, cz + .02, .07, .04, .07); }
    else if (roll < .55 + tier * .03) for (let i = -1; i <= 1; i++) shape(GEO.cyl, g, bone, cx + i * .16, .45, cz, .035, .5, .035, Math.PI / 2, 0, i * .25);
    else if (tier >= 5 && roll > .92) for (let i = 0; i < 6; i++) ball(g, paint('#e28496'), cx - .3 + i * .12, .5, cz + Math.sin(i * 1.4) * .12, .1);
  }
  if (tier >= 3) [a, b].forEach((p, i) => { // their faces
    const s = i ? 1 : -1, x = s * L.w * .27, z = -L.h * .24;
    const bit = K.mesh(K.slab(K.rounded(K.rect(-.45, -.45, .45, .45), .15), .3, .06), paint(p.skin), g, x, .38, z);
    bit.rotation.y = s * .4;
    const f = K.mesh(GEO.plane, deadMat, g, x, .71, z, false);
    f.rotation.set(-Math.PI / 2, 0, s * .4);
    ball(g, meat[0], x, .4, z + .45, .4, .16, .2);
  });
  if (wish) [a, b].forEach((p, i) => { // two hands
    const s = i ? 1 : -1, skin = paint(p.skin);
    shape(GEO.cyl, g, skin, s * .48, .66, .3, .12, .6, .12, 0, 0, Math.PI / 2);
    ball(g, skin, s * .1, .7, .3, .22, .19, .22);
    for (let k = 0; k < 3; k++) ball(g, skin, -s * .1, .8, .16 + k * .14, .12, .08, .07);
    ball(g, meat[1], s * .8, .62, .3, .16, .17, .17);
    shape(GEO.cyl, g, bone, s * .92, .64, .3, .05, .22, .05, 0, 0, Math.PI / 2);
  });
  K.scene.add(g);
  // the texture goes with the group
  return g;
}

function results(P, back = false) {
  if (CC.screen !== P) return;
  const { n, text: X, L: L0 } = P, r = P.result, [icon, name, note] = X.keep, again = () => results(P, true);
  const opened = r.first ? window.Lore.ORIGINS.filter(o => o.parts.some(([at]) => at === n + 1)) : [];
  U.$('skip').hidden = true; U.hud('meal'); U.hush();
  CC.audio.music('lullaby'); CC.audio.mood(0);
  const star = (on, label) => `<li class="${on ? 'on' : ''}">${U.icon('star')}<span>${label}</span></li>`;
  const upto = Math.ceil((n + 1) / 4) * 4, left = upto - (n + 1), last = n === 35;
  U.open(`
    <p class="eyebrow">Meal ${n + 1} of 36</p>
    <h2>${['It is full.', 'Swallowed.', 'Gone.', 'No gaps.', 'It fits.', 'All of them.'][n % 6]}</h2>
    <ul class="stars">${star(true, 'Fed')}${star(r.clean, 'No hint')}${star(r.wish, 'Last wish')}</ul>
    ${r.chest ? `<button class="chest" data-do="chest">${U.icon('chest')}<b>A chest is waiting. Open it.</b></button>` : ''}
    <img class="memory" src="${CC.levelPicture(n)}" width="880" height="470" alt="">
    <button class="keep" data-do="tale">${U.icon(icon)}<span><small>${r.first ? 'Keepsake found' : 'Keepsake'}</small><b>${U.esc(name)}</b><span>${U.esc(note)}</span><em>Read its story</em></span>${U.icon('next', 'go')}</button>
    ${r.spare ? `<p class="saved">${U.icon('walk')}<span><b>${U.esc(P.cast[P.free.root].name)} lives.</b> ${CC.Save.count('spare')} of 13 spared.</span></p>` : L0.villain ? `<p class="regret">${U.esc(P.villain.name)} watched, and nobody was spared.</p>` : ''}
    ${opened.map(o => `<button class="keep origin" data-do="origin" data-id="${o.id}"><img src="assets/portraits/${o.id}.webp" width="256" height="256" alt=""><span><small>${o.kind === 'hero' ? 'A hero’s origin' : 'A villain’s origin'}</small><b>${U.esc(o.name)}</b><em>A new page has opened</em></span>${U.icon('next', 'go')}</button>`).join('')}
    ${r.wish ? '' : `<p class="regret">${U.esc(X.a[0])} and ${U.esc(X.b[0])} died apart.</p>`}
    ${r.chest ? '' : `<div class="progress">${U.icon('chest')}<div><i style="width:${((n % 4) + 1) * 25}%"></i></div><span>${left ? `${left} to a chest` : 'Chest claimed'}</span></div>`}
    ${r.deeds.map(d => `<p class="new-deed">${CC.badges.art(d, true)}<span><small>Badge earned</small><b>${U.esc(d.name)}</b>+${d.tears} tears${d.item ? `, and ${U.esc(d.item.name)}` : ''}</span></p>`).join('')}
    ${r.deeds.length ? '' : CC.badges.next()}
    <p class="earned">${U.icon('tear')} ${r.tears ? `+${r.tears} tears` : 'No new tears'}</p>
    <div class="row">${r.wish && r.clean && (r.spare || !L0.villain) ? '' : '<button data-do="again">Retry</button>'}
      <button class="red grow" data-do="next" autofocus>${last ? 'How it ends' : 'Next meal'}</button></div>`,
  {
    next: () => { U.close(); if (last) CC.go.ending(P.ending); else CC.go.after(n); },
    again: () => { U.close(); CC.go.level(n); },
    tale: () => CC.menus.keepsake(n, again),
    origin: b => CC.menus.origin(b.dataset.id, again),
    chest: b => {
      const c = r.chest;
      r.chest = null; // opened
      b.outerHTML = `<div class="keep prize">${U.icon('chest')}<div><small>From the chest</small><b>${c.item ? U.esc(c.item.name) : 'A river of tears'}</b><p>${c.item ? 'Yours to wear in the Satchel. ' : ''}+${c.tears} tears</p></div></div>`;
      A.chest();
    },
  }, { x: () => { U.close(); CC.go.map(P.island); }, xLabel: 'Back to the map', cls: 'paper tale results' + (back ? ' back' : '') });
  if (!back) [true, r.clean, r.wish].forEach((on, i) => { if (on) setTimeout(() => A.star(i), 180 + i * 230); });
}

CC.meal = meal; CC.results = P => results(P);
})();
