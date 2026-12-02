/* AviLation: js/globe-loader.js
   Loads your own js/globe.js unchanged, except that its city list becomes the full
   destination list from flights.js. If anything about that fails, the original
   globe.js is loaded exactly as it is. */
(function () {
  'use strict';
  var F = window.AviFlights;
  function plain() { var s = document.createElement('script'); s.src = 'js/globe.js'; document.head.appendChild(s); }
  if (!F || !window.fetch) { plain(); return; }
  fetch('js/globe.js').then(function (r) { if (!r.ok) { throw new Error('globe.js'); } return r.text(); }).then(function (t) {
    var re = /var CITIES = \[[\s\S]*?\];\s*var CHIPS = \[[^\]]*\];/;
    if (!re.test(t)) { throw new Error('format'); }
    t = t.replace(re, function () { return F.globeSource(); }).replace(/\.setAttribute\('list', 'globe-cities'\)/g, ".removeAttribute('list')");
    var s = document.createElement('script'); s.text = t + '\n//# sourceURL=globe.js'; document.head.appendChild(s);
  }).catch(plain);
})();
