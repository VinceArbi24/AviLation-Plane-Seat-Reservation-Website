/* ==========================================================================
   AviLation: js/motion.js
   Plane sweep between pages, ripple + takeoff on buttons, seat wave, header.

   Load it in <head>, plain (no defer), so the arrival curtain can paint
   before the page does:
     <script src="js/motion.js"></script>

   Links to your own pages play the full sweep (leave, then arrive).
   Pages that navigate from code (window.location.href = ...) still play the
   arrival sweep. To get the leaving sweep there too, call aviGo('seats.html')
   instead of setting window.location.href.
   ========================================================================== */
(function () {
  'use strict';

  var KEY = 'aviliation_motion';
  var root = document.documentElement;
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var EASE = 'cubic-bezier(.65,0,.35,1)';
  var PLANE = '<svg viewBox="0 0 26 20" aria-hidden="true"><path fill="currentColor" d="M25 10 17 6.5 12 0H9.5l2.6 6.5H5.8L3.6 3.6H1.5L2.8 10 1.5 16.4h2.1l2.2-2.9h6.3L9.5 20H12l5-6.5 8-3.5z"/></svg>';
  var leaving = false;

  function mark() { try { sessionStorage.setItem(KEY, String(Date.now())); } catch (e) {} }
  function consume() {
    try {
      var t = +sessionStorage.getItem(KEY);
      sessionStorage.removeItem(KEY);
      return t > 0 && Date.now() - t < 6000;
    } catch (e) { return false; }
  }
  function ready(fn) {
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', fn); } else { fn(); }
  }

  /* If we got here from another AviLation page, cover the screen right away */
  var arriving = !reduce && consume();
  if (arriving) {
    root.classList.add('mo-arriving');
    setTimeout(function () { root.classList.remove('mo-arriving'); }, 2500);   // safety net
  }
  window.addEventListener('pagehide', mark);
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) { return; }                       // back/forward cache restore
    leaving = false;
    consume();
    root.classList.remove('mo-arriving');
    Array.prototype.forEach.call(document.querySelectorAll('.mo-curtain,.mo-fly'), function (n) { n.remove(); });
  });

  /* dir 'in': curtain closes behind the plane. dir 'out': plane opens the curtain. */
  function sweep(dir, done) {
    var W = window.innerWidth;
    var cover = document.createElement('div');
    var plane = document.createElement('div');
    cover.className = 'mo-curtain';
    plane.className = 'mo-fly';
    plane.innerHTML = PLANE;
    if (dir === 'in') { cover.style.pointerEvents = 'auto'; }
    document.body.appendChild(cover);
    document.body.appendChild(plane);
    root.classList.remove('mo-arriving');               // the real curtain takes over, no flash

    var ms = dir === 'in' ? 520 : 780;
    var opt = { duration: ms, easing: EASE, fill: 'forwards' };
    cover.animate(dir === 'in'
      ? [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }]
      : [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 100%)' }], opt);
    var fly = plane.animate([
      { transform: 'translate(-60px,-50%) translateY(9vh) rotate(9deg)' },
      { transform: 'translate(' + (W / 2) + 'px,-50%) translateY(-5vh) rotate(-5deg)', offset: 0.5 },
      { transform: 'translate(' + (W + 80) + 'px,-50%) translateY(3vh) rotate(2deg)' }
    ], opt);

    var finished = false;
    function end() {
      if (finished) { return; }
      finished = true;
      if (dir === 'out') { cover.remove(); plane.remove(); }
      if (done) { done(); }
    }
    fly.onfinish = end;
    setTimeout(end, ms + 250);                          // never get stuck on a hidden tab
  }

  function go(url) {
    if (leaving) { return; }
    leaving = true;
    mark();
    sweep('in', function () { window.location.href = url; });
  }
  window.aviGo = function (url) {
    if (reduce) { window.location.href = url; } else { go(url); }
  };

  /* ---------- clicks: ripple, takeoff, page links ---------- */
  function ripple(el, e) {
    var r = el.getBoundingClientRect();
    var s = Math.max(r.width, r.height) * 2;
    var x = e.clientX || r.left + r.width / 2;
    var y = e.clientY || r.top + r.height / 2;
    var d = document.createElement('span');
    d.className = 'mo-ripple';
    d.style.cssText = 'width:' + s + 'px;height:' + s + 'px;left:' + (x - r.left - s / 2) + 'px;top:' + (y - r.top - s / 2) + 'px';
    el.appendChild(d);
    setTimeout(function () { d.remove(); }, 700);
  }

  function takeoff(el) {
    var r = el.getBoundingClientRect();
    var p = document.createElement('div');
    p.className = 'mo-jet';
    p.innerHTML = PLANE;
    p.style.left = (r.left + r.width / 2) + 'px';
    p.style.top = (r.top + r.height / 2) + 'px';
    document.body.appendChild(p);
    var a = p.animate([
      { transform: 'translate(0,0) scale(.6) rotate(-8deg)', opacity: 0 },
      { transform: 'translate(40px,-30px) scale(1) rotate(-18deg)', opacity: 1, offset: 0.25 },
      { transform: 'translate(260px,-170px) scale(1.5) rotate(-24deg)', opacity: 0 }
    ], { duration: 900, easing: 'cubic-bezier(.3,.6,.4,1)' });
    a.onfinish = function () { p.remove(); };
    setTimeout(function () { p.remove(); }, 1200);
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest || reduce) { return; }

    var b = t.closest('.btn,button,.seat,.hero-buttons a,.account-links a,.login a');
    if (b && !b.disabled) {
      ripple(b, e);
      var launch = b.matches('.btn,.hero-buttons a:first-child,button[type="submit"]');
      var invalid = b.form && b.form.checkValidity && !b.form.checkValidity();
      if (launch && !invalid) { takeoff(b); }
    }

    var a = t.closest('a[href]');
    if (a && !e.defaultPrevented && e.button === 0 &&
        !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) &&
        !a.target && !a.hasAttribute('download') &&
        a.protocol === location.protocol && a.host === location.host &&
        a.getAttribute('href').charAt(0) !== '#' &&
        !(a.pathname === location.pathname && a.hash)) {
      e.preventDefault();
      go(a.href);
    }
  });

  /* ---------- page setup ---------- */
  ready(function () {
    var header = document.querySelector('.site-header,.header');
    function onScroll() { if (header) { header.classList.toggle('mo-scrolled', window.pageYOffset > 8); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (arriving) { sweep('out'); }

    // The cabin fills in once, front to back, the first time seats exist
    var body = document.getElementById('planeBody');
    if (body && !reduce) {
      var wave = function () {
        var seats = body.querySelectorAll('.seat');
        if (!seats.length) { return false; }
        Array.prototype.forEach.call(seats, function (s, i) { s.style.setProperty('--i', i); });
        body.classList.add('mo-seats-in');
        setTimeout(function () { body.classList.remove('mo-seats-in'); }, 2600);
        return true;
      };
      if (!wave() && 'MutationObserver' in window) {
        var mo = new MutationObserver(function () { if (wave()) { mo.disconnect(); } });
        mo.observe(body, { childList: true, subtree: true });
      }
    }
  });
})();

/* ==========================================================================
   Site-wide extras: signed-in header, logo link, headline reveal, destination card,
   Explore links, password show/hide, double-reserve guard, route info on seats and
   history, slide-away cancel. It listens to your scripts and does not replace them.
   ========================================================================== */
(function () {
  'use strict';
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var F; /* set when the page is ready, because flights.js loads after this file */
  function ready(fn) { if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', fn); } else { fn(); } }
  function go(u) { if (window.aviGo) { window.aviGo(u); } else { window.location.href = u; } }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function rd(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function scramble(el, text, delay) {
    if (reduce) { el.textContent = text; return; }
    var G = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghkmnpqrstuvwxyz23456789', t0 = performance.now() + (delay || 0), dur = 650 + text.length * 25;
    (function tick(now) {
      var p = Math.max(0, Math.min(1, (now - t0) / dur)), n = Math.floor(p * text.length), out = '', i;
      for (i = 0; i < text.length; i++) { out += (i < n || text.charAt(i) === ' ') ? text.charAt(i) : (p === 0 ? '\u00a0' : G.charAt(Math.floor(Math.random() * G.length))); }
      el.textContent = out; if (p < 1) { requestAnimationFrame(tick); } else { el.textContent = text; }
    })(performance.now());
  }
  function count() { return rd('aviliation_history', []).length; }
  var me = rd('aviliation_session', null), page = window.location.pathname.split('/').pop() || 'index.html';
  if (me && (page === 'login.html' || page === 'signup.html')) { window.location.replace('index.html'); return; }

  ready(function () {
    F = window.AviFlights;
    /* logo always goes home; signed-in header shows your name and Log out instead of Log in / Sign up */
    $$('a.brand').forEach(function (a) { a.setAttribute('href', 'index.html'); });
    var hdr = document.querySelector('.site-header .header-inner') || document.querySelector('header.header');
    if (me && hdr) {
      $$('a[href="login.html"], a[href="signup.html"], #userChip, .user-chip, .account-links, .login', hdr).forEach(function (n) { n.remove(); });
      var acct = document.createElement('div'); acct.className = 'account-links';
      acct.innerHTML = '<span class="user-chip"></span><a href="index.html" id="moLogout">Log out</a>';
      acct.firstChild.textContent = (me.fullname || me.username || 'Account').split(' ')[0]; hdr.appendChild(acct);
      document.getElementById('moLogout').addEventListener('click', function () { try { localStorage.removeItem('aviliation_session'); } catch (x) {} });
    }

    var h1 = document.querySelector('.hero-content h1');
    if (h1 && !reduce) {
      h1.innerHTML = h1.innerHTML.split(/<br\s*\/?>/i).map(function (l, i) {
        var t = l.trim().toLowerCase(); t = t.charAt(0).toUpperCase() + t.slice(1).replace('avilation', 'AviLation');
        return '<span class="mo-ln"><span style="animation-delay:' + (0.15 + i * 0.12).toFixed(2) + 's">' + t + '</span></span>';
      }).join('');
      $$('.mo-ln > span', h1).forEach(function (sp, i) { scramble(sp, sp.textContent, 150 + i * 160); });
    }
    var form0 = document.querySelector('.flight-booking form'), hd = document.querySelector('header.header');
    if (hd && F && page === 'index.html') {
      var M0 = F.byCode('MNL'), row = F.cities.filter(function (c) { return c !== M0; }).map(function (c) { var o = F.options(M0, c)[0]; return '<span>MNL <b>→</b> ' + c.code + ' <b>' + c.name + '</b> ' + (o.stops ? 'via ' + o.via : 'direct') + ' <b>' + F.dur(o.min) + '</b></span>'; }).join('');
      var bar = document.createElement('div'); bar.className = 'mo-ticker'; bar.setAttribute('aria-hidden', 'true'); bar.innerHTML = '<div class="mo-ticker-track">' + row + row + '</div>'; hd.insertAdjacentElement('afterend', bar);
      var sk = document.createElement('div'); sk.className = 'mo-sky'; sk.setAttribute('aria-hidden', 'true');
      sk.innerHTML = '<svg viewBox="0 0 26 20" width="34" height="26"><path fill="#fff" d="M25 10 17 6.5 12 0H9.5l2.6 6.5H5.8L3.6 3.6H1.5L2.8 10 1.5 16.4h2.1l2.2-2.9h6.3L9.5 20H12l5-6.5 8-3.5z"/></svg>'; document.body.appendChild(sk);
    }
    /* swap button between From and To (runs after flights.js has built the dropdowns) */
    setTimeout(function () {
      var pair = document.querySelector('#bookingForm') ? [document.getElementById('from'), document.getElementById('to')] : (form0 ? form0.querySelectorAll('input[type="text"]') : []);
      var a = pair[0], b = pair[1]; if (!a || !b) { return; }
      var host = a.closest('.combo') || a.parentNode, sw = document.createElement('button');
      sw.type = 'button'; sw.className = 'mo-swap'; sw.setAttribute('aria-label', 'Swap departure and destination');
      sw.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/></svg>';
      sw.addEventListener('click', function () { var v = a.value; a.value = b.value; b.value = v; [a, b].forEach(function (i) { i.dispatchEvent(new Event('change', { bubbles: true })); }); });
      host.appendChild(sw);
    }, 0);

    /* globe: destination card that follows the chips and the To box */
    var host = document.querySelector('.hero-image'), form = document.querySelector('.flight-booking form');
    if (host && form && F) {
      var to = form.querySelectorAll('input[type="text"]')[1], card = document.createElement('div'), ps, M = F.byCode('MNL');
      card.className = 'mo-card'; card.setAttribute('role', 'status');
      card.innerHTML = '<p></p><h3></h3><p></p><button type="button" class="btn">Book this flight</button>';
      host.appendChild(card); ps = card.querySelectorAll('p');
      var show = function () {
        var c = to && F.find(to.value);
        if (!c || c === M) { card.classList.remove('show'); return; }
        var o = F.options(M, c)[0];
        ps[0].textContent = 'From Manila (MNL)'; scramble(card.querySelector('h3'), c.name, 0);
        ps[1].textContent = c.country + ' · ' + c.code + ' · ' + F.km(M, c).toLocaleString('en-US') + ' km · ' + o.text + ' · ' + F.dur(o.min);
        card.classList.remove('show'); void card.offsetWidth; card.classList.add('show');
      };
      document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.globe-chips button')) { show(); } });
      if (to) { to.addEventListener('input', show); to.addEventListener('change', show); }
      card.querySelector('.btn').addEventListener('click', function () { form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); });
    }

    /* Explore: every city opens booking with the destination filled in */
    var PL = { Manila: 'MNL', Cebu: 'CEB', Davao: 'DVO', Boracay: 'MPH', Bohol: 'TAG', Iloilo: 'ILO', Japan: 'NRT', 'South Korea': 'ICN', Singapore: 'SIN', Thailand: 'BKK', 'Hong Kong': 'HKG', Taiwan: 'TPE', Malaysia: 'KUL', Australia: 'SYD', 'New Zealand': 'AKL', 'Papua New Guinea': 'POM', Palau: 'ROR', Saipan: 'SPN', 'United States': 'JFK', Canada: 'YYZ', Qatar: 'DOH', 'Saudi Arabia': 'RUH', 'United Arab Emirates': 'DXB' };
    $$('.destination-column li a').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var c = F && F.byCode(PL[a.textContent.trim()]); if (!c) { return; }
        var from = F.byCode(c.code === 'MNL' ? 'CEB' : 'MNL');
        try { localStorage.setItem('aviliation_prefill', JSON.stringify({ from: F.label(from), to: F.label(c), date: '', passengers: 1 })); } catch (x) {}
        go('booking.html');
      });
    });

    $$('input[type="password"]').forEach(function (inp) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pw-toggle'; b.textContent = 'Show'; b.setAttribute('aria-label', 'Show password');
      b.addEventListener('click', function () { var on = inp.type === 'password'; inp.type = on ? 'text' : 'password'; b.textContent = on ? 'Hide' : 'Show'; b.setAttribute('aria-label', (on ? 'Hide' : 'Show') + ' password'); });
      inp.parentNode.appendChild(b);
    });

    var rf = document.getElementById('reserveForm');
    if (rf) {
      var before = 0;
      rf.addEventListener('submit', function (e) {
        if (rf.dataset.done) { e.preventDefault(); e.stopImmediatePropagation(); return; }
        before = count();
      }, true);
      rf.addEventListener('submit', function () { if (count() > before) { rf.dataset.done = '1'; } });
    }
    var sum = document.getElementById('flightSummary'), d = rd('aviliation_booking', null);
    if (sum && d && d.itinerary) { var sp = document.createElement('span'); sp.textContent = d.itinerary + ' · ' + d.duration; sum.appendChild(sp); }

    /* history: show whether the flight is direct or connecting (also after a card is removed and the list redraws) */
    var box = document.getElementById('bookingHistory');
    if (box) {
      var decorate = function () {
        var list = rd('aviliation_history', []), trips = rd('aviliation_trips', {});
        $$('.booking-card', box).forEach(function (card) {
          var cb = card.querySelector('.booking-cancel'), meta = card.querySelector('.booking-meta');
          if (!cb || !meta || card.querySelector('.mo-route')) { return; }
          var b = list.filter(function (x) { return x.ref === cb.getAttribute('data-ref'); })[0]; if (!b) { return; }
          var t = trips[[b.fromCode, b.toCode, b.date, b.cabin].join('|').toLowerCase()]; if (!t) { return; }
          var w = document.createElement('div'); w.className = 'booking-detail mo-route';
          w.innerHTML = '<span class="booking-label">Flight</span><span class="booking-value"></span>'; w.lastChild.textContent = t.text + ' · ' + t.dur; meta.appendChild(w);
        });
      };
      decorate(); new MutationObserver(decorate).observe(box, { childList: true });
    }
  });

  /* the pass slides away before your own cancel code removes it */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.booking-cancel');
    if (reduce || !b || b.getAttribute('data-confirm') !== 'yes' || b.__go) { return; }
    e.stopImmediatePropagation();
    var c = b.closest('.booking-card'); if (c) { c.classList.add('mo-gone'); }
    setTimeout(function () { b.__go = true; b.click(); }, 420);
  }, true);
})();
