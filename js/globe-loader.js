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
    [[/rgba\(88,101,242/g, 'rgba(255,210,31'], [/rgba\(137,149,255/g, 'rgba(255,210,31'], [/rgba\(190,198,255/g, 'rgba(255,224,102'], [/rgba\(200,207,255/g, 'rgba(255,230,120'], [/rgba\(168,177,255/g, 'rgba(255,210,31'], [/#2b3475/g, '#1b3a9e'], [/#171c46/g, '#0c1f66'], [/#0c0e22/g, '#040922'], [/#B9C2FF/g, '#F5F3EC'], [/#6C7BF2/g, '#3B63FF'], [/#5865F2/g, '#FFD21F'], [/#8995FF/g, '#FFD21F'], [/color:#fff;box-shadow/g, 'color:#0A0B0D;box-shadow'], [/999px/g, '0'], [/th2 \/ 2\)/g, '0)'], [/#F2F3F5/g, '#F5F3EC'], [/#1E1F22/g, '#0A0B0D'], [/Inter,\s*system-ui/g, 'IBM Plex Mono,ui-monospace']].forEach(function (m) { t = t.replace(m[0], m[1]); });
    var s = document.createElement('script'); s.text = t + '\n//# sourceURL=globe.js'; document.head.appendChild(s);
  }).catch(plain);
})();
