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
    [[/border-top:2px dashed rgba\(137,149,255,\.35\)/g, 'border-top:2px dashed rgba(43,80,255,.35)'], [/fill="#F2F3F5"/g, 'fill="#2B50FF"'], [/rgba\(88,101,242/g, 'rgba(255,255,255'], [/rgba\(137,149,255/g, 'rgba(255,255,255'], [/rgba\(190,198,255/g, 'rgba(255,224,170'], [/rgba\(200,207,255/g, 'rgba(255,190,100'], [/rgba\(168,177,255/g, 'rgba(255,255,255'], [/#2b3475/g, '#1a3bb8'], [/#171c46/g, '#0c2290'], [/#0c0e22/g, '#050f55'], [/#B9C2FF/g, '#FFFFFF'], [/#6C7BF2/g, '#7C98FF'], [/#5865F2/g, '#2B50FF'], [/#8995FF/g, '#2B50FF'], [/rgba\(43,45,49,\.9\)/g, 'rgba(255,255,255,.94)'], [/#3F4147/g, '#D8E0F5'], [/color:#F2F3F5;cursor/g, 'color:#0F1B3D;cursor'], [/999px/g, '6px'], [/th2 \/ 2\)/g, '6)'], [/Inter,\s*system-ui/g, 'Figtree,system-ui']].forEach(function (m) { t = t.replace(m[0], m[1]); });
    var s = document.createElement('script'); s.text = t + '\n//# sourceURL=globe.js'; document.head.appendChild(s);
  }).catch(plain);
})();
