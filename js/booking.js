/* AviLation: js/booking.js
   booking.html: pick cities from the dropdown, search, choose a direct or connecting
   flight, then continue to seat selection. Needs js/flights.js first. */
(function () {
  'use strict';
  var F = window.AviFlights, form = document.getElementById('bookingForm');
  if (!form || !F) { return; }
  function $(id) { return document.getElementById(id); }
  function read(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  var fromI = $('from'), toI = $('to'), dateI = $('departDate'), paxI = $('passengers'), cabinI = $('cabin'), msg = $('bookingMsg');
  var btn = form.querySelector('button[type="submit"]'), box = document.createElement('div'), opts = [], step = 0;
  function say(t, type) { msg.className = 'msg ' + type; msg.textContent = ''; void msg.offsetWidth; msg.textContent = t; }
  function clear() { msg.className = 'msg'; msg.textContent = ''; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function reset() { step = 0; box.hidden = true; box.innerHTML = ''; btn.textContent = 'Search flights'; btn.disabled = false; }
  box.className = 'flight-options'; box.hidden = true; box.setAttribute('role', 'radiogroup'); box.setAttribute('aria-label', 'Available flights'); form.insertBefore(box, btn);

  dateI.min = today();
  var pre = read('aviliation_prefill', null), src = pre || read('aviliation_booking', null);
  if (pre) { try { localStorage.removeItem('aviliation_prefill'); } catch (e) {} }
  if (src) {
    var a0 = F.find(src.from), b0 = F.find(src.to);
    fromI.value = a0 ? F.label(a0) : (src.from || ''); toI.value = b0 ? F.label(b0) : (src.to || '');
    dateI.value = src.date || ''; paxI.value = src.passengers || 1; if (src.cabin) { cabinI.value = src.cabin; }
  }
  if (!fromI.value) { fromI.value = F.label(F.byCode('MNL')); } /* Manila is the home hub when nothing was chosen */
  btn.textContent = 'Search flights';
  [fromI, toI, dateI, paxI, cabinI].forEach(function (el) { el.addEventListener('input', reset); el.addEventListener('change', reset); });

  function render(a, b) {
    box.innerHTML = opts.map(function (o, i) {
      return '<label class="fopt"><input type="radio" name="fopt" value="' + i + '"' + (i === 0 ? ' checked' : '') + '><span class="fopt-main"><b>' + o.text + '</b><small>' + o.path + (o.lay ? ' · layover ' + F.dur(o.lay) : '') + '</small></span><span class="fopt-time">' + F.dur(o.min) + '</span></label>';
    }).join('');
    box.hidden = false;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault(); clear();
    if (window.AviLation && !window.AviLation.requireLogin('Log in or sign up to search and book a flight.', 'booking.html')) { return; }
    var a = F.find(fromI.value), b = F.find(toI.value), date = dateI.value, n = parseInt(paxI.value, 10);
    if (!a || !b) { return say('Pick both cities from the dropdown list.', 'error'); }
    if (a === b) { return say('Departure and destination are the same. Choose two different places.', 'error'); }
    if (!date) { return say('Pick a departure date.', 'error'); }
    if (date < today()) { return say('That date has passed. Pick today or a later date.', 'error'); }
    if (!(n >= 1 && n <= 9)) { return say('Passengers must be between 1 and 9.', 'error'); }
    if (!step) {
      opts = F.options(a, b); render(a, b); step = 1; btn.textContent = 'Continue to seat selection';
      return say(opts.length > 1 ? opts.length + ' flights found. Choose one, then continue.' : '1 flight found. Check it, then continue.', 'success');
    }
    var o = opts[+(form.querySelector('input[name="fopt"]:checked') || { value: 0 }).value], key = [a.code, b.code, date, cabinI.value].join('|').toLowerCase(), trips = read('aviliation_trips', {});
    trips[key] = { text: o.text, dur: F.dur(o.min), path: o.path };
    write('aviliation_trips', trips);
    if (!write('aviliation_booking', { from: F.label(a), to: F.label(b), fromCode: a.code, toCode: b.code, date: date, passengers: n, cabin: cabinI.value, itinerary: o.text, via: o.via, stops: o.stops, duration: F.dur(o.min) })) {
      return say('Your browser would not save the trip. Check that storage is not blocked.', 'error');
    }
    btn.disabled = true; say('Trip saved. Opening seat selection...', 'success');
    if (window.aviGo) { window.aviGo('seats.html'); } else { window.location.href = 'seats.html'; }
  });
})();
