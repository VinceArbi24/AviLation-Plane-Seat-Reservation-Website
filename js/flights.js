/* AviLation: js/flights.js
   Destinations, direct and connecting routes, and the city dropdown.
   Demo data: schedules are illustrative, not live. Manila (MNL) is the hub.
   Type: 'D' = flies direct from Manila, otherwise the connecting hub code(s). */
(function () {
  'use strict';
  var RAW = [
    ['MNL','Manila','Philippines','Philippines',120.98,14.6,'O'],['CEB','Cebu','Philippines','Philippines',123.95,10.31,'D'],['DVO','Davao','Philippines','Philippines',125.65,7.13,'D'],['ILO','Iloilo','Philippines','Philippines',122.54,10.72,'D'],['MPH','Boracay','Philippines','Philippines',121.95,11.92,'D'],['TAG','Bohol','Philippines','Philippines',123.85,9.65,'D'],
    ['NRT','Tokyo','Japan','Asia',139.69,35.68,'D'],['KIX','Osaka','Japan','Asia',135.5,34.69,'D'],['ICN','Seoul','South Korea','Asia',126.98,37.57,'D'],['HKG','Hong Kong','Hong Kong','Asia',114.17,22.32,'D'],['TPE','Taipei','Taiwan','Asia',121.56,25.03,'D'],['BKK','Bangkok','Thailand','Asia',100.5,13.75,'D'],['SIN','Singapore','Singapore','Asia',103.82,1.35,'D'],['KUL','Kuala Lumpur','Malaysia','Asia',101.69,3.14,'D'],['CGK','Jakarta','Indonesia','Asia',106.85,-6.2,'D'],['SGN','Ho Chi Minh City','Vietnam','Asia',106.63,10.82,'D'],['HAN','Hanoi','Vietnam','Asia',105.85,21.03,'D'],['PVG','Shanghai','China','Asia',121.47,31.23,'D'],['PEK','Beijing','China','Asia',116.4,39.9,'D'],['DEL','Delhi','India','Asia',77.1,28.56,'SIN,HKG'],['BOM','Mumbai','India','Asia',72.87,19.08,'SIN,HKG'],
    ['SYD','Sydney','Australia','Oceania',151.21,-33.87,'D'],['MEL','Melbourne','Australia','Oceania',144.96,-37.81,'D'],['BNE','Brisbane','Australia','Oceania',153.03,-27.47,'D'],['GUM','Guam','Guam','Oceania',144.8,13.48,'D'],['AKL','Auckland','New Zealand','Oceania',174.76,-36.85,'SYD,MEL'],['POM','Port Moresby','Papua New Guinea','Oceania',147.18,-9.44,'BNE,SIN'],['ROR','Palau','Palau','Oceania',134.48,7.5,'GUM'],['SPN','Saipan','Northern Mariana Islands','Oceania',145.72,15.12,'GUM,ICN'],
    ['DXB','Dubai','UAE','Middle East',55.3,25.2,'D'],['DOH','Doha','Qatar','Middle East',51.53,25.29,'D'],['AUH','Abu Dhabi','UAE','Middle East',54.37,24.45,'D'],['RUH','Riyadh','Saudi Arabia','Middle East',46.68,24.71,'D'],['IST','Istanbul','Turkey','Middle East',28.98,41.01,'D'],
    ['LAX','Los Angeles','USA','Americas',-118.24,34.05,'D'],['SFO','San Francisco','USA','Americas',-122.42,37.77,'D'],['HNL','Honolulu','USA','Americas',-157.86,21.31,'D'],['JFK','New York','USA','Americas',-74,40.71,'D'],['YVR','Vancouver','Canada','Americas',-123.12,49.28,'D'],['YYZ','Toronto','Canada','Americas',-79.38,43.65,'D'],['ORD','Chicago','USA','Americas',-87.63,41.88,'LAX,SFO'],['MEX','Mexico City','Mexico','Americas',-99.13,19.43,'LAX'],['GRU','Sao Paulo','Brazil','Americas',-46.63,-23.55,'DXB'],
    ['LHR','London','United Kingdom','Europe',-0.12,51.5,'DXB,DOH'],['CDG','Paris','France','Europe',2.35,48.86,'DOH,DXB'],['FRA','Frankfurt','Germany','Europe',8.68,50.11,'DXB,DOH'],['AMS','Amsterdam','Netherlands','Europe',4.9,52.37,'DOH,DXB'],['FCO','Rome','Italy','Europe',12.5,41.9,'DXB,DOH'],['MAD','Madrid','Spain','Europe',-3.7,40.42,'DOH'],
    ['CAI','Cairo','Egypt','Africa',31.24,30.04,'DXB,DOH'],['JNB','Johannesburg','South Africa','Africa',28.05,-26.2,'DXB,DOH']
  ];
  var CITIES = RAW.map(function (r) { return { code: r[0], name: r[1], country: r[2], region: r[3], lon: r[4], lat: r[5], t: r[6] }; });
  var LAYOVER = 120, uid = 0;
  function byCode(k) { return CITIES.filter(function (c) { return c.code === k; })[0]; }
  function label(c) { return c.name + (c.country && c.country !== c.name ? ', ' + c.country : '') + ' (' + c.code + ')'; }
  function find(text) {
    var t = (text || '').toLowerCase().trim(), m = /\(([a-z]{3})\)\s*$/.exec(t), i;
    if (m) { return byCode(m[1].toUpperCase()) || null; }
    for (i = 0; i < CITIES.length; i++) { if (CITIES[i].name.toLowerCase() === t) { return CITIES[i]; } }
    if (t.length >= 3) { for (i = 0; i < CITIES.length; i++) { if (CITIES[i].name.toLowerCase().indexOf(t) === 0) { return CITIES[i]; } } }
    return null;
  }
  function km(a, b) {
    var r = Math.PI / 180, c = Math.sin(a.lat * r) * Math.sin(b.lat * r) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.cos((b.lon - a.lon) * r);
    return Math.round(Math.acos(Math.max(-1, Math.min(1, c))) * 6371 / 10) * 10;
  }
  function leg(a, b) { return Math.round(km(a, b) / 830 * 60 + 30); }
  function dur(min) { return Math.floor(min / 60) + 'h ' + ('0' + (min % 60)).slice(-2) + 'm'; }
  function options(a, b) {
    var M = byCode('MNL'), out = [], o;
    if (!a || !b || a === b) { return out; }
    if (a === M || b === M) {
      o = a === M ? b : a;
      if (o.t === 'D') { out.push({ stops: 0, via: '', min: leg(a, b), text: 'Direct', path: a.code + ' → ' + b.code }); }
      else { o.t.split(',').forEach(function (h) { var H = byCode(h); out.push({ stops: 1, via: h, min: leg(a, H) + LAYOVER + leg(H, b), text: '1 stop via ' + H.name, path: a.code + ' → ' + h + ' → ' + b.code, lay: LAYOVER }); }); }
    } else {
      out.push({ stops: 1, via: 'MNL', min: leg(a, M) + LAYOVER + leg(M, b), text: '1 stop via Manila', path: a.code + ' → MNL → ' + b.code, lay: LAYOVER });
    }
    return out.sort(function (x, y) { return x.min - y.min; });
  }
  function globeSource() {
    return 'var CITIES = [\n' + CITIES.map(function (c) { return "    { name: '" + c.name + "', code: '" + c.code + "', lon: " + c.lon + ', lat: ' + c.lat + ', alias: [] }'; }).join(',\n') +
      "\n  ];\n  var CHIPS = ['SIN', 'NRT', 'SYD', 'DXB', 'LHR', 'JFK', 'LAX'];";
  }

  /* ---------- the dropdown ---------- */
  function combo(input) {
    if (!input || input.dataset.combo) { return; }
    input.dataset.combo = '1';
    var wrap = document.createElement('div'), ul = document.createElement('ul'), shown = [], idx = -1, picking = false;
    wrap.className = 'combo'; input.parentNode.insertBefore(wrap, input); wrap.appendChild(input);
    ul.className = 'combo-list'; ul.id = 'combo' + (++uid); ul.setAttribute('role', 'listbox'); ul.hidden = true; wrap.appendChild(ul);
    input.removeAttribute('list'); input.setAttribute('autocomplete', 'off'); input.setAttribute('role', 'combobox'); input.setAttribute('aria-expanded', 'false'); input.setAttribute('aria-controls', ul.id); input.setAttribute('aria-autocomplete', 'list');
    function render() {
      var q = input.value.trim().toLowerCase(), cur = find(input.value), reg = '', h = '';
      if (cur && label(cur).toLowerCase() === q) { q = ''; }
      shown = CITIES.filter(function (c) { return !q || (c.name + ' ' + c.country + ' ' + c.code).toLowerCase().indexOf(q) > -1; }); idx = -1;
      shown.forEach(function (c, i) {
        if (c.region !== reg) { reg = c.region; h += '<li role="presentation" class="combo-h">' + reg + '</li>'; }
        h += '<li role="option" id="' + ul.id + 'o' + i + '" data-i="' + i + '"><span><b>' + c.name + '</b> <small>' + c.country + '</small></span><span class="combo-r"><small>' + c.code + '</small><em class="' + (c.t === 'D' || c.t === 'O' ? '' : 'stop') + '">' + (c.t === 'O' ? 'Hub' : c.t === 'D' ? 'Direct' : 'Connecting') + '</em></span></li>';
      });
      ul.innerHTML = h || '<li class="combo-empty" role="presentation">No matching city</li>';
    }
    function open() { render(); ul.hidden = false; input.setAttribute('aria-expanded', 'true'); }
    function close() { ul.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); idx = -1; }
    function pick(c) { picking = true; input.value = label(c); ['input', 'change'].forEach(function (n) { input.dispatchEvent(new Event(n, { bubbles: true })); }); picking = false; close(); }
    function mark() {
      Array.prototype.forEach.call(ul.querySelectorAll('[role=option]'), function (li) { li.classList.toggle('on', +li.dataset.i === idx); });
      var on = ul.querySelector('.on'); if (on) { on.scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', on.id); }
    }
    input.addEventListener('focus', open);
    input.addEventListener('click', function () { if (ul.hidden) { open(); } });
    input.addEventListener('input', function () { if (!picking) { open(); } });
    input.addEventListener('blur', close);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (ul.hidden) { open(); } if (!shown.length) { return; } idx = (idx + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length; mark(); }
      else if (e.key === 'Enter' && !ul.hidden && idx > -1) { e.preventDefault(); pick(shown[idx]); }
      else if (e.key === 'Escape') { close(); }
    });
    ul.addEventListener('mousedown', function (e) { e.preventDefault(); var li = e.target.closest('[role=option]'); if (li) { pick(shown[+li.dataset.i]); } });
  }

  window.AviFlights = { cities: CITIES, byCode: byCode, find: find, label: label, options: options, dur: dur, km: km, combo: combo, globeSource: globeSource };
  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('.flight-booking form input[type="text"], #bookingForm #from, #bookingForm #to'), combo);
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
