/* Says what went wrong if the game cannot start. */
(function () {
'use strict';
window.CC = window.CC || {};
// installable when hosted; browsers refuse a manifest from a double-clicked file
if (location.protocol === 'http:' || location.protocol === 'https:') {
  const link = document.createElement('link');
  link.rel = 'manifest'; link.href = 'icons/app.webmanifest';
  document.head.append(link);
}
function fail(text) {
  if (document.querySelector('.fail')) return;
  const p = document.createElement('p');
  p.className = 'fail'; p.textContent = text;
  document.body.append(p);
}
if (!window.THREE) fail('The 3D library did not load. Keep the lib, js and css folders next to index.html.');
addEventListener('error', e => {
  if (document.body.dataset.screen !== 'boot') return;
  fail(/webgl/i.test(e.message || '') ? 'This browser could not start 3D graphics. Turn on hardware acceleration or try another browser.' : 'The game could not start. Unzip the whole folder first, then open index.html.');
});
})();
