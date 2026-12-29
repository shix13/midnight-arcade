/* Badges: a rendered medal for the metal, an engraving on top for the deed. */
(function () {
'use strict';
const CC = window.CC;
// drawn in a 32 box, in whatever colour the engraving is
const hand = 'M9 17V9a2 2 0 0 1 4 0v5V6a2 2 0 0 1 4 0v8V8a2 2 0 0 1 4 0v8v-4a2 2 0 0 1 4 0v10a7 7 0 0 1-7 7h-3a7 7 0 0 1-5-3L4 18a2 2 0 0 1 4-2z';
const heart = 'M16 28C-2 16 5 1 16 10 27 1 34 16 16 28z';
const walker = 'M16 2a4 4 0 1 0 .1 0zM13 11h6l4 7-2 1-3-4v6l4 9h-3l-4-7-3 7H7l4-10v-4l-3 3-2-2z';
const bell = 'M5 24q5-3 5-12a6 6 0 0 1 12 0q0 9 5 12zM12 26h8a4 4 0 0 1-8 0z';
const ART = {
  first: 'M4 5h24v8l-3-5-3 5-3-5-3 5-3-5-3 5-3-5-3 5zM4 27h24v-8l-3 5-3-5-3 5-3-5-3 5-3-5-3 5-3-5z',
  hands: `${hand}`,
  listen: heart,
  butter: 'M16 3L3 14h3v14h7v-9h6v9h7V14h3z',
  butcher: 'M2 6h19v15H9a7 7 0 0 1-7-7zM23 8h8v5h-8z',
  alone: 'M16 4a5 5 0 1 0 .1 0zM9 15h14l3 14H6z',
  frost: 'M14 2h4v8l6-4 2 4-6 3 6 4-2 4-6-5v14h-4V16l-6 5-2-4 6-4-6-3 2-4 6 4z',
  regret: 'M13 4v6h6a9 9 0 0 1 0 19h-8v-5h8a4.5 4.5 0 0 0 0-9h-6v6L3 12z',
  promise: 'M11 3a9 9 0 1 0 10 0l-2 4a5 5 0 1 1-6 0zM12 2h8l2 3-6 5-6-5z',
  names: 'M6 3h17l3 4v22H6zM10 10v2h11v-2zM10 15v2h11v-2zM10 20v2h7v-2z',
  ways: 'M14 12L6 4l3-1H2v7l1-3 8 8v14h10V15l8-8 1 3V3h-7l3 1-8 8z',
  perfect: 'M3 26V8l7 7 6-11 6 11 7-7v18z',
  walk: walker,
  hat: 'M9 4h14v18H9zM2 23h28v5H2zM9 15v3h14v-3z',
  walks: 'M5 4h22v4H5zM14 8h4v17h-4zM8 25h16v4H8zM1 18l5-9 5 9a5 5 0 0 1-10 0zM21 18l5-9 5 9a5 5 0 0 1-10 0z',
  justice: bell,
  crowd: 'M8 5a4 4 0 1 0 .1 0zM24 5a4 4 0 1 0 .1 0zM16 9a4 4 0 1 0 .1 0zM1 25l2-11h10l-3 11zM31 25l-2-11H19l3 11zM9 30l2-11h10l2 11z',
  meadow: 'M16 3a4 4 0 0 1 4 6 4 4 0 1 1 1 7 4 4 0 1 1-10 0 4 4 0 1 1 1-7 4 4 0 0 1 4-6zM15 20h3v10h-3z',
  warm: 'M16 2c9 9 11 15 9 21a10 8 0 0 1-18 0c-1-5 1-8 3-10 0 4 2 5 3 5-2-7 0-12 3-16z',
  inside: `${heart}M14 13v4h-3v3h3v4h4v-4h3v-3h-3v-4z`,
  reader: 'M2 6q8-3 13 2v20q-5-4-13-2zM30 6q-8-3-13 2v20q5-4 13-2z',
  whisper: 'M4 4h24v17H15l-7 7v-7H4zM9 11v3h3v-3zM15 11v3h3v-3zM21 11v3h3v-3z',
  witness: 'M1 16q15-19 30 0-15 19-30 0zM16 9a7 7 0 1 0 .1 0zM16 13a3 3 0 1 1-.1 0z',
  straight: 'M16 16L3 7v18zM16 16l13-9v18zM16 11a5 5 0 1 0 .1 0z',
};
function art(d, got) {
  return `<span class="medal ${got ? d.metal : 'locked'}" aria-hidden="true"><svg viewBox="0 0 32 32"><path class="lip" d="${ART[d.id]}"/><path d="${ART[d.id]}"/></svg></span>`;
}
function next() {
  const n = CC.rewards.nearest();
  if (!n) return '';
  return `<p class="next-badge">${art(n.d, false)}<span><small>Next badge: ${CC.ui.esc(n.d.name)}</small>${CC.ui.esc(n.d.what)}<em><i style="width:${n.share * 100}%"></i></em></span><b>${n.v}/${n.d.goal}</b></p>`;
}
function toast(d) {
  CC.ui.toast(`${art(d, true)}<span><b>${CC.ui.esc(d.name)}</b>Badge earned, +${d.tears} tears</span>`);
}
CC.badges = { art, next, toast };
})();
