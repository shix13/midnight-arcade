/* Progress, rewards and settings. Full saves stay in browser storage. A site cookie backs up level results. */
(function () {
'use strict';
const CC = (window.CC = window.CC || {});
// The arcade loads the account save before starting the game. Standalone stays local.
let profile;
try { if (parent !== window) profile = parent.arcadeProfile; } catch { /* cross-origin embed */ }
const KEY = 'chomp-chums-2';
const fresh = () => ({
  v: 2, levels: {}, table: {}, tears: 0, owned: ['c_steel', 'h_bow', 's_white'], wear: { c: 'c_steel', h: 'h_bow', s: 's_white' },
  chests: [], deeds: [], seen: [], endings: [], warned: false, stats: { chops: 0, undos: 0, comfort: 0 }, read: [], last: 0,
  set: { sfx: true, music: true, gore: 'full', motion: 'auto', gfx: 'auto' },
});
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);

// Anything damaged or from the wrong type falls back to the default.
function sane(raw) {
  const d = fresh();
  if (!isObj(raw)) return d;
  for (const k of Object.keys(d)) {
    const v = raw[k];
    if (Array.isArray(d[k])) { if (Array.isArray(v)) d[k] = k === 'owned' ? [...new Set([...d[k], ...v])] : v; }
    else if (isObj(d[k])) {
      if (!isObj(v)) continue;
      if (k === 'levels') {
        for (let n = 0; n < 36; n++) if (isObj(v[n])) d.levels[n] = { won: !!v[n].won, clean: !!v[n].clean, wish: !!v[n].wish, spare: !!v[n].spare };
      } else if (k === 'table') d.table = v; // checked against the rules when it is picked up again
      else for (const f of Object.keys(d[k])) if (typeof v[f] === typeof d[k][f]) d[k][f] = v[f];
    } else if (typeof v === typeof d[k] && (typeof v !== 'number' || Number.isFinite(v))) d[k] = v;
  }
  d.last = Math.min(35, Math.max(0, d.last | 0));
  d.tears = Math.max(0, d.tears | 0);
  return d;
}

// Only level flags go into the cookie. A move history can exceed the cookie size limit.
const cookiePath = new URL('../../../', document.currentScript.src).pathname;
function restore() {
  const d = fresh();
  try {
    const flags = document.cookie.match(/(?:^|; *)ccLevels=([0-9a-f]{36})(?:;|$)/);
    if (flags) [...flags[1]].forEach((digit, n) => {
      const bits = parseInt(digit, 16);
      if (bits & 1) d.levels[n] = { won: true, clean: !!(bits & 2), wish: !!(bits & 4), spare: !!(bits & 8) };
    });
  } catch { /* Cookies are optional. */ }
  return d;
}
function backup() {
  if (location.protocol === 'file:') return;
  const flags = Array.from({length: 36}, (_, n) => {
    const l = Save.level(n);
    return (+l.won | l.clean << 1 | l.wish << 2 | l.spare << 3).toString(16);
  }).join('');
  try {
    const age = /[1-9a-f]/.test(flags) ? 31536000 : 0;
    document.cookie = `ccLevels=${flags}; Path=${cookiePath}; Max-Age=${age}; SameSite=Lax` +
      (location.protocol === 'https:' ? '; Secure' : '');
  } catch { /* Local storage still works without cookies. */ }
}
let blocked = false;
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return sane(JSON.parse(raw));
    const d = restore();
    const old = JSON.parse(localStorage.getItem('chomp-won') || '[]');
    if (Array.isArray(old)) d.tears = Math.min(30, old.length) * 2;
    return d;
  } catch (e) {
    blocked = e.name !== 'SyntaxError';
    return restore();
  }
}
const Save = {
  data: profile ? sane(profile.data) : load(),
  sane,
  write() {
    if (profile) { profile.save(JSON.stringify(Save.data)); return; }
    try { localStorage.setItem(KEY, JSON.stringify(Save.data)); blocked = false; }
    catch { blocked = true; }
    backup();
  },
  get blocked() { return blocked; },
  reset() { const set = Save.data.set; Save.data = fresh(); Save.data.set = set; Save.write(); },
  level: n => Save.data.levels[n] || { won: false, clean: false, wish: false, spare: false },
  open: n => n === 0 || Save.level(n - 1).won || Save.level(n).won,
  next() { for (let n = 0; n < 36; n++) if (!Save.level(n).won) return n; return 35; },
  stars: n => { const l = Save.level(n); return +l.won + +l.clean + +l.wish; },
  count: f => Object.values(Save.data.levels).filter(l => l[f]).length,
  totalStars() { return Save.count('won') + Save.count('clean') + Save.count('wish'); },
  see(id) { if (!Save.data.seen.includes(id)) { Save.data.seen.push(id); Save.write(); } },
};
// Another open tab may have played on since this one loaded: never write over it with old progress.
function adopt() {
  if (!blocked && !profile) Save.data = load();
}
addEventListener('storage', e => { if (e.key === KEY || e.key === null) adopt(); });
addEventListener('focus', adopt);
addEventListener('pageshow', adopt);
const still = matchMedia('(prefers-reduced-motion:reduce)');
CC.Save = Save;
CC.calm = () => Save.data.set.motion === 'low' || (Save.data.set.motion === 'auto' && still.matches);
CC.mild = () => Save.data.set.gore === 'mild';
})();
