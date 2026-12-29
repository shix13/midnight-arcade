/* Island map, satchel and settings. */
(function () {
'use strict';
const CC = window.CC, K = CC.kit, T = K.T, U = CC.ui, S = window.Story, { $, icon, esc } = U;

/* All three islands in one sea. */
class IslandMap {
  constructor(focus = null) {
    CC.gore.clear();
    this.worlds = []; this.t = 0; this.focus = focus;
    this.sea = new T.Group();
    const geo = new T.PlaneGeometry(700, 700); geo.rotateX(-Math.PI / 2);
    this.seaMat = new T.MeshLambertMaterial({ color: '#2b7fa0' });
    K.mesh(geo, this.seaMat, this.sea, 0, -1.12, 0, false);
    K.scene.add(this.sea);
    for (let i = 0; i < 3; i++) {
      if (!CC.Save.open(i * 12)) { this.worlds.push(mist(i)); continue; }
      let act = 0;
      for (let k = 0; k < 12; k++) if (CC.Save.level(i * 12 + k).won) act = Math.floor(k / 4);
      this.worlds.push(CC.worlds.build({ island: i, act, mini: true, box: { x0: -5.4, x1: 5.4, z0: -3.8, z1: 4.2 }, seed: 20 + i, meals: 0 }));
    }
    U.hud('map'); U.tip('');
    this.cards();
    this.resize(true);
  }
  cards() {
    const el = $('cards');
    el.textContent = '';
    this.cardEls = S.ISLANDS.map((I, i) => {
      const open = CC.Save.open(i * 12), b = document.createElement('button');
      let stars = 0, won = 0;
      for (let k = 0; k < 12; k++) { stars += CC.Save.stars(i * 12 + k); won += +CC.Save.level(i * 12 + k).won; }
      b.className = 'card' + (open ? '' : ' shut');
      b.innerHTML = `<b>${open ? esc(I.name) : icon('lock') + '???'}</b><span>${open ? esc(I.sub) : 'Somewhere beyond the clouds'}</span><small>${open ? `${won} of 12 meals · ${icon('star')} ${stars} of 36` : `Finish ${esc(S.ISLANDS[i - 1].name)}`}</small>`;
      b.onclick = () => { CC.audio.play.click(); if (open) this.select(i); else U.toast(`<span>Finish ${esc(S.ISLANDS[i - 1].name)} to sail here.</span>`); };
      el.append(b);
      return b;
    });
  }
  select(i) { this.focus = i; this.resize(false); }
  back() { if (this.focus === null) CC.go.title(); else { this.focus = null; this.resize(false); } }
  keydown(e) { if (e.key === 'Escape') this.back(); }
  resize(fresh) {
    const tall = innerWidth / innerHeight < 1, low = !tall && innerHeight < 520;
    this.low = low;
    this.at = [0, 1, 2].map(i => (tall ? new T.Vector3(0, 0, (i - 1) * 20) : new T.Vector3((i - 1) * 21, 0, i === 1 ? -2.5 : 1.5)));
    this.worlds.forEach((w, i) => w.group.position.copy(this.at[i]));
    const f = this.focus;
    let pts;
    if (f === null) {
      pts = this.at.flatMap(p => [[p.x - 8.2, 0, p.z - 6.6], [p.x + 8.2, 0, p.z - 6.6], [p.x - 8.2, 0, p.z + 7.5], [p.x + 8.2, 0, p.z + 7.5]]);
    } else {
      const p = this.at[f], rx = tall ? 5.7 : low ? 9.2 : 8.4;
      pts = [[p.x - rx, 0, p.z - 5.8], [p.x + rx, 0, p.z - 5.8], [p.x - rx, 0, p.z + 6], [p.x + rx, 0, p.z + 6], [p.x, 3, p.z - 5]];
    }
    const fit = K.view.fit(pts, f === null ? (low ? 56 : 84) : tall ? 170 : low ? 44 : 120, f === null ? (tall ? 50 : low ? 24 : 96) : tall ? 110 : low ? 6 : 60);
    K.view.look(fit.t, fit.d, fresh === true);
    K.light(fit.t, f === null ? 34 : 12);
    const L = CC.worlds.LOOK[f === null ? 0 : f][0];
    this.seaMat.color.set(f === null ? '#2b7fa0' : L.sea);
    K.scene.background.set(f === null ? '#2b7fa0' : L.sea);
    K.hemi.color.set('#fff6e8'); K.hemi.groundColor.set('#5a6a70'); K.hemi.intensity = .85;
    K.sun.color.set('#fff1dc'); K.sun.intensity = 2;
    CC.audio.music('voyage'); CC.audio.mood(0);
    $('cards').hidden = f !== null;
    $('nodes').hidden = $('about').hidden = f === null;
    $('maptitle').textContent = f === null ? 'The three islands' : S.ISLANDS[f].name;
    $('maptears').innerHTML = `${icon('tear')}<b>${CC.Save.data.tears}</b>`;
    if (f !== null) this.nodes(f);
  }
  nodes(i) {
    const el = $('nodes'), next = CC.Save.next();
    el.innerHTML = '<svg class="route" aria-hidden="true"><polyline></polyline></svg>';
    this.route = el.querySelector('polyline');
    $('about').textContent = CC.Save.open(i * 12) ? S.ISLANDS[i].about : `Finish ${S.ISLANDS[i - 1].name} to sail here.`;
    this.nodeEls = [];
    for (let k = 0; k < 12; k++) {
      const across = this.low ? 6 : 4, n = i * 12 + k, open = CC.Save.open(n), L = CC.Save.level(n), row = Math.floor(k / across);
      const col = row % 2 ? across - 1 - (k % across) : k % across, b = document.createElement('button');
      const foe = window.LEVELS[n].villain;
      b.className = `node${L.won ? ' won' : ''}${foe && open ? ' villainous' : ''}${L.spare ? ' freed' : ''}${k === 11 ? ' boss' : ''}${n === next && open ? ' now' : ''}`;
      b.disabled = !open;
      b.setAttribute('aria-label', `Meal ${n + 1}: ${open ? S.LEVELS[n].t + (foe ? `, with ${window.Lore.VILLAINS[foe.who].role}${L.spare ? ', a life spared' : ''}` : '') : 'locked'}`);
      b.innerHTML = `${foe && open ? `<span class="who">${icon(L.spare ? 'walk' : foe.who === 'grist' ? 'h_alderman' : 'bell')}</span>` : ''}<b>${open ? k + 1 : icon('lock')}</b><span class="pips">${[L.won, L.clean, L.wish].map(v => `<i class="${v ? 'on' : ''}"></i>`).join('')}</span>`;
      if (open) { b.title = S.LEVELS[n].t; b.onclick = () => { CC.audio.play.click(); CC.go.start(n); }; }
      el.append(b);
      this.nodeEls.push({ el: b, p: this.low ? [(col - 2.5) * 2.9, .3, (row - .5) * 4.4 + (col % 2) * .5] : [(col - 1.5) * 2.9, .3, (row - 1) * 3.1 + .3 + (col % 2) * .35] });
    }
  }
  update(dt) {
    this.t += dt;
    this.worlds.forEach(w => w.update(dt));
    const f = this.focus;
    if (f === null) this.cardEls.forEach((el, i) => {
      const p = this.at[i], [x, y] = K.screen(p.x, .5, p.z + 1.2);
      el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
    });
    else {
      const points = [];
      for (const { el, p } of this.nodeEls) {
        const [x, y] = K.screen(this.at[f].x + p[0], p[1], this.at[f].z + p[2]);
        el.style.left = x + 'px'; el.style.top = y + 'px';
        points.push(`${Math.round(x)},${Math.round(y)}`);
      }
      this.route.setAttribute('points', points.join(' '));
    }
  }
  dispose() { this.worlds.forEach(w => w.dispose()); K.dispose(this.sea); }
}

// An island nobody has reached yet is only weather.
function mist(seed) {
  const group = new T.Group(), r = K.seeded(seed + 40), puff = new T.MeshLambertMaterial({ color: '#eef4fb', emissive: '#8fa6bc' }), puffs = [];
  for (let i = 0; i < 34; i++) {
    const a = r(6.283), d = Math.sqrt(r()) * .9, size = r(2.5, 1.3);
    const o = K.ball(group, puff, Math.cos(a) * 7.4 * d, r(.9, .1), Math.sin(a) * 5 * d, size, size * .55, size * .8);
    o.castShadow = false;
    puffs.push([o, o.position.y]);
  }
  K.scene.add(group);
  let t = 0;
  return { group, update(dt) { t += dt; if (!CC.calm()) puffs.forEach(([o, y], i) => (o.position.y = y + Math.sin(t * .9 + i) * .14)); }, dispose() { K.dispose(group); } };
}

/* ---------- satchel ---------- */
const previewing = () => location.hash === '#storybook';
const TABS = [['keep', 'Keepsakes'], ['wear', 'Wardrobe'], ['badges', 'Badges'], ['story', 'Story']];
const partOpen = ([at]) => (at === 'end' ? !!CC.Save.data.endings.length : !at || CC.Save.level(at - 1).won);
// A chapter added after someone had already passed that point still counts as lived.
const lived = id => CC.Save.data.seen.includes(id) || Object.keys(S.BEFORE).some(n => S.BEFORE[n] === id && CC.Save.level(+n).won);
function markRead(...keys) {
  const read = CC.Save.data.read, fresh = keys.filter(k => !read.includes(k));
  if (!fresh.length) return;
  read.push(...fresh);
  CC.Save.write();
  for (const d of CC.rewards.deeds()) CC.badges.toast(d);
}

function originCards(kind) {
  return `<h3>${kind === 'hero' ? 'The heroes' : 'The villains'}</h3><div class="faces">${window.Lore.ORIGINS.filter(o => o.kind === kind).map(o => {
    const open = o.parts.filter(partOpen).length;
    if (!open) return `<div class="face none"><span class="dark">${icon('lock')}</span><b>???</b><small>After meal ${o.parts[0][0]}</small></div>`;
    const unread = !CC.Save.data.read.includes(`${o.id}:${open}`);
    return `<button class="face ${kind}" data-do="origin" data-id="${o.id}"><img src="assets/portraits/${o.id}.webp" width="256" height="256" alt=""><b>${esc(o.name)}</b><small>${open} of ${o.parts.length} parts</small>${unread ? '<i class="unread">New</i>' : ''}</button>`;
  }).join('')}</div>`;
}
function keepCards() {
  const read = CC.Save.data.read;
  return S.ISLANDS.map((I, i) => `<h3>${CC.Save.open(i * 12) ? esc(I.name) : '???'}</h3><div class="shelf">${S.LEVELS.slice(i * 12, i * 12 + 12).map((L, k) => {
    const n = i * 12 + k, l = CC.Save.level(n);
    if (!l.won) return `<div class="thing none">${icon('lock')}<b>Meal ${n + 1}</b></div>`;
    const unread = !read.includes('k' + n) || (l.wish && !read.includes('w' + n));
    return `<button class="thing" data-do="read" data-n="${n}">${icon(L.keep[0])}<b>${esc(L.keep[1])}</b>${l.wish ? icon('heart', 'kept') : ''}${unread ? '<i class="unread">New</i>' : ''}</button>`;
  }).join('')}</div>`).join('');
}

function satchel(tab = 'keep', scroll = 0) {
  const D = CC.Save.data;
  let body;
  if (tab === 'keep') {
    body = `<p class="sub">${CC.Save.count('won')} of 36 keepsakes · ${CC.Save.count('wish')} last wishes · ${CC.Save.count('spare')} of 13 lives spared</p>${originCards('hero')}${originCards('villain')}${keepCards()}`;
  } else if (tab === 'wear') {
    body = [['c', 'Cleavers'], ['h', 'For Pip'], ['s', 'Souls']].map(([type, title]) => `<h3>${title}</h3><div class="shop">${CC.rewards.ITEMS.filter(i => i.type === type).map(it => {
      const own = D.owned.includes(it.id), on = D.wear[type] === it.id, found = !own && !it.price;
      const art = type === 'c' ? `<span class="swatch" style="--a:${it.steel};--b:${it.wood}"></span>` : (type === 'h' ? icon(it.id) : icon('heart', it.id));
      const where = it.badge ? `Badge: ${CC.rewards.DEEDS.find(d => d.id === it.badge).name}` : 'Hidden in a chest';
      return `<button class="ware${on ? ' on' : ''}" data-do="buy" data-id="${it.id}" ${found || (!own && D.tears < it.price) ? 'disabled' : ''}>${art}<b>${esc(found ? where : it.name)}</b><small>${on ? 'In use' : own ? 'Use' : found ? '' : `${icon('tear')} ${it.price}`}</small></button>`;
    }).join('')}</div>`).join('');
  } else if (tab === 'badges') {
    const all = CC.rewards.DEEDS;
    body = `<p class="sub">${esc(CC.rewards.rank())} · ${all.filter(d => D.deeds.includes(d.id)).length} of ${all.length} badges · ${icon('star')} ${CC.Save.totalStars()} of 108</p>${CC.badges.next()}<ul class="badges">${all.map(d => {
      const v = Math.min(d.goal, d.value()), got = D.deeds.includes(d.id);
      return `<li class="${got ? 'got' : ''}">${CC.badges.art(d, got)}<b>${esc(d.name)}</b><span>${esc(d.what)}</span>${got ? '<small class="earned-mark">Earned</small>' : `<em><i style="width:${(v / d.goal) * 100}%"></i></em><small>${v}/${d.goal}</small>`}<small class="prize">${icon('tear')} ${d.tears}${d.item ? ` + ${esc(d.item.name)}` : ''}</small></li>`;
    }).join('')}</ul>`;
  } else {
    body = `<div class="scenes">${Object.entries(S.SCENES).map(([id, s]) => (previewing() || lived(id)
      ? `<button data-do="watch" data-id="${id}"><img src="assets/book/places/${window.Book.SHOTS[id][0].bg}.0.webp" loading="lazy" alt=""><b>${esc(s.title)}</b><span>${id.startsWith('end') ? 'Ending' : esc(S.ISLANDS[s.island].name)}</span></button>`
      : '<button disabled><b>Not yet lived</b><span>Keep going</span></button>')).join('')}</div>`;
  }
  const back = () => satchel('keep', at);
  let at = 0;
  U.open(`
    <div class="head"><h2>Satchel</h2><span class="chip">${icon('tear')}<b>${D.tears}</b></span></div>
    <div class="tabs">${TABS.map(([id, name]) => `<button data-do="tab" data-tab="${id}" aria-pressed="${id === tab}">${name}</button>`).join('')}</div>
    ${body}`,
  {
    tab: b => satchel(b.dataset.tab),
    read: b => { at = $('modal').scrollTop; keepsake(+b.dataset.n, back); },
    origin: b => { at = $('modal').scrollTop; origin(b.dataset.id, back); },
    buy: b => {
      if (!CC.rewards.buy(b.dataset.id)) return;
      CC.audio.play.coin();
      satchel('wear', $('modal').scrollTop);
    },
    watch: b => {
      const preview = previewing();
      U.close();
      CC.go.scene(b.dataset.id, () => { CC.go.title(); satchel('story'); }, { preview });
    },
  }, { cancel: leave, backdrop: true, cls: 'paper wide' });
  $('modal').scrollTop = scroll;
}

/* One keepsake and what it remembers. `done` is where its X goes. */
function keepsake(n, done) {
  const L = S.LEVELS[n], won = CC.Save.level(n), [story, hidden] = window.Lore.KEPT[n];
  U.open(`
    <img class="memory full" src="${CC.levelPicture(n)}" width="880" height="470" alt="">
    <p class="eyebrow">${esc(L.a[0])}, ${esc(L.a[1])} · ${esc(L.b[0])}, ${esc(L.b[1])}</p>
    <h2 class="kept-name">${icon(L.keep[0])}<span>${esc(L.keep[1])}</span></h2>
    <p class="line">${esc(L.keep[2])}</p>
    <p class="story lore">${esc(story)}</p>
    ${won.wish
      ? `<p class="hidden-line">${icon('heart')}<span>${esc(hidden)}</span></p>`
      : `<p class="hidden-line shut">${icon('lock')}<span>There is one more line. Grant their last wish to read it.</span></p>`}`,
  {}, { cancel: done, backdrop: true, cls: 'paper tale reading' });
  markRead(...['k' + n, won.wish && 'w' + n].filter(Boolean));
}

/* Where a hero or a villain came from, as far as it is known yet. */
function origin(id, done) {
  const o = window.Lore.ORIGINS.find(q => q.id === id), open = o.parts.filter(partOpen).length;
  U.open(`
    <img class="portrait ${o.kind}" src="assets/portraits/${o.id}.webp" width="256" height="256" alt="">
    <p class="eyebrow">${o.kind === 'hero' ? 'Hero' : 'Villain'} · ${esc(o.role)}</p>
    <h2>${esc(o.name)}</h2>
    ${o.parts.map(p => (partOpen(p)
      ? `<h3>${esc(p[1])}</h3><p class="story lore">${esc(p[2])}</p>`
      : `<p class="hidden-line shut">${icon('lock')}<span>${p[0] === 'end' ? 'Opens after an ending.' : `Opens after meal ${p[0]}.`}</span></p>`)).join('')}`,
  {}, { cancel: done, backdrop: true, cls: 'paper tale reading' });
  // `id` alone: read to the very end. `id:n`: read as far as part n.
  markRead(...[`${id}:${open}`, open === o.parts.length && id].filter(Boolean));
}

// Rebuild menus so new clothes show straight away.
function leave() {
  U.close();
  if (CC.screen instanceof CC.Home) CC.go.title();
  else if (CC.screen instanceof IslandMap) $('maptears').innerHTML = `${icon('tear')}<b>${CC.Save.data.tears}</b>`;
}

/* ---------- settings ---------- */
function settings(confirmErase = false) {
  const set = CC.Save.data.set, playing = CC.screen instanceof CC.Play;
  const choice = (key, label, opts) => `<div class="setting"><span>${label}</span><div class="seg">${opts.map(([v, name]) => `<button data-do="set" data-k="${key}" data-v="${v}" aria-pressed="${String(set[key]) === v}">${name}</button>`).join('')}</div></div>`;
  U.open(`
    <h2>Settings</h2>
    ${choice('sfx', 'Sounds', [['true', 'On'], ['false', 'Off']])}
    ${choice('music', 'Music', [['true', 'On'], ['false', 'Off']])}
    ${choice('gore', 'Gore', [['full', 'Full'], ['mild', 'Petals']])}
    ${choice('motion', 'Shake and motion', [['auto', 'Auto'], ['low', 'Low'], ['full', 'Full']])}
    ${choice('gfx', 'Graphics', [['auto', 'Auto'], ['high', 'High'], ['low', 'Fast']])}
    ${playing ? '<p class="sub">A gore change shows fully from the next level.</p>' : ''}
    <p class="keys">Keys: arrows pick, Enter lifts and drops, C chop, Z undo, R restart, H hint.</p>
    ${CC.Save.blocked ? '<p class="regret">This browser is blocking storage, so progress will be lost when the page closes.</p>' : ''}
    <div class="row">
      ${confirmErase ? '<button class="grow" data-do="keep">Keep it</button><button class="red grow" data-do="wipe">Erase everything</button>' : '<button class="grow" data-do="erase">Erase progress</button>'}
    </div>`,
  {
    set: b => {
      const { k, v } = b.dataset, at = $('modal').scrollTop;
      CC.Save.data.set[k] = v === 'true' ? true : v === 'false' ? false : v;
      CC.Save.write(); CC.audio.settings();
      if (k === 'gfx') { K.quality.choose(); }
      settings();
      $('modal').scrollTop = at;
    },
    erase: () => settings(true),
    keep: () => settings(),
    wipe: () => { CC.Save.reset(); U.close(); CC.go.title(); },
  }, { cancel: leave, backdrop: true, cls: 'paper settings' });
}

CC.IslandMap = IslandMap; CC.menus = { satchel, settings, keepsake, origin };
})();
