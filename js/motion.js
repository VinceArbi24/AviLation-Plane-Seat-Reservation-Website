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
   Extras for the original project (same file, second block):
   headline reveal, destination card for the globe, working Explore links,
   password show/hide, slide-away cancel, and a guard against double reserving.
   Nothing here replaces your own scripts; it only listens to them.
   ========================================================================== */
(function () {
  'use strict';
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function ready(fn) { if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', fn); } else { fn(); } }
  function go(u) { if (window.aviGo) { window.aviGo(u); } else { window.location.href = u; } }
  function count() { try { return JSON.parse(localStorage.getItem('aviliation_history') || '[]').length; } catch (e) { return 0; } }

  var CITY = { MNL:['Manila','Philippines',120.98,14.6], CEB:['Cebu','Philippines',123.95,10.31], SIN:['Singapore','',103.82,1.35], NRT:['Tokyo','Japan',139.69,35.68], ICN:['Seoul','South Korea',126.98,37.57], HKG:['Hong Kong','',114.17,22.32], BKK:['Bangkok','Thailand',100.5,13.75], KUL:['Kuala Lumpur','Malaysia',101.69,3.14], TPE:['Taipei','Taiwan',121.56,25.03], SYD:['Sydney','Australia',151.21,-33.87], DXB:['Dubai','UAE',55.3,25.2], CDG:['Paris','France',2.35,48.86], LHR:['London','United Kingdom',-0.12,51.5], JFK:['New York','USA',-74,40.71], LAX:['Los Angeles','USA',-118.24,34.05] };
  function lookup(text) {
    var t = (text || '').toLowerCase().trim(), m = /\(([a-z]{3})\)/.exec(t), k;
    if (m && CITY[m[1].toUpperCase()]) { return [m[1].toUpperCase()].concat(CITY[m[1].toUpperCase()]); }
    if (t.length >= 3) { for (k in CITY) { if (CITY[k][0].toLowerCase().indexOf(t) === 0) { return [k].concat(CITY[k]); } } }
    return null;
  }
  function km(a, b) {
    var r = Math.PI / 180, c = Math.sin(a[4] * r) * Math.sin(b[4] * r) + Math.cos(a[4] * r) * Math.cos(b[4] * r) * Math.cos((b[3] - a[3]) * r);
    return Math.round(Math.acos(Math.max(-1, Math.min(1, c))) * 6371 / 10) * 10;
  }
  var PLACE = { 'Manila':'Manila, Philippines (MNL)', 'Cebu':'Mactan, Cebu, Philippines (CEB)', 'Davao':'Davao, Philippines (DVO)', 'Boracay':'Boracay, Philippines (MPH)', 'Bohol':'Bohol, Philippines (TAG)', 'Iloilo':'Iloilo, Philippines (ILO)', 'Japan':'Tokyo, Japan (NRT)', 'South Korea':'Seoul, South Korea (ICN)', 'Singapore':'Singapore (SIN)', 'Thailand':'Bangkok, Thailand (BKK)', 'Hong Kong':'Hong Kong (HKG)', 'Taiwan':'Taipei, Taiwan (TPE)', 'Malaysia':'Malaysia (KUL)', 'Australia':'Sydney, Australia (SYD)', 'New Zealand':'Auckland, New Zealand (AKL)', 'Papua New Guinea':'Port Moresby, Papua New Guinea (POM)', 'Palau':'Palau (ROR)', 'Saipan':'Saipan (SPN)', 'United States':'New York, USA (JFK)', 'Canada':'Toronto, Canada (YYZ)', 'Qatar':'Doha, Qatar (DOH)', 'Saudi Arabia':'Riyadh, Saudi Arabia (RUH)', 'United Arab Emirates':'Dubai, UAE (DXB)' };

  ready(function () {
    /* headline: each line rises into place */
    var h1 = document.querySelector('.hero-content h1');
    if (h1 && !reduce) {
      h1.innerHTML = h1.innerHTML.split(/<br\s*\/?>/i).map(function (l, i) { return '<span class="mo-ln"><span style="animation-delay:' + (0.15 + i * 0.12).toFixed(2) + 's">' + l.trim() + '</span></span>'; }).join('');
    }

    /* globe: a destination card that follows your chip clicks and the "To" box */
    var host = document.querySelector('.hero-image'), form = document.querySelector('.flight-booking form');
    if (host && form) {
      var to = form.querySelectorAll('input[type="text"]')[1], card = document.createElement('div'), ps;
      card.className = 'mo-card'; card.setAttribute('role', 'status');
      card.innerHTML = '<p></p><h3></h3><p></p><button type="button" class="btn">Book this flight</button>';
      host.appendChild(card); ps = card.querySelectorAll('p');
      var show = function () {
        var c = to && lookup(to.value);
        if (!c || c[0] === 'MNL') { card.classList.remove('show'); return; }
        var d = km(['MNL'].concat(CITY.MNL), c), h = d / 820 + 0.6;
        ps[0].textContent = 'From Manila (MNL)'; card.querySelector('h3').textContent = c[1];
        ps[1].textContent = (c[2] ? c[2] + ' · ' : '') + c[0] + ' · ' + d.toLocaleString('en-US') + ' km · about ' + Math.floor(h) + 'h ' + Math.round((h % 1) * 60) + 'm';
        card.classList.remove('show'); void card.offsetWidth; card.classList.add('show');
      };
      document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.globe-chips button')) { show(); } });
      if (to) { to.addEventListener('input', show); to.addEventListener('change', show); }
      card.querySelector('.btn').addEventListener('click', function () { form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); });
    }

    /* explore page: every city opens booking with that destination filled in */
    Array.prototype.forEach.call(document.querySelectorAll('.destination-column li a'), function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var n = a.textContent.trim();
        try { localStorage.setItem('aviliation_prefill', JSON.stringify({ from: 'Manila, Philippines (MNL)', to: PLACE[n] || n + ' (' + n.slice(0, 3).toUpperCase() + ')', date: '', passengers: 1 })); } catch (x) {}
        go('booking.html');
      });
    });

    /* password show / hide */
    Array.prototype.forEach.call(document.querySelectorAll('input[type="password"]'), function (inp) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pw-toggle'; b.textContent = 'Show'; b.setAttribute('aria-label', 'Show password');
      b.addEventListener('click', function () { var on = inp.type === 'password'; inp.type = on ? 'text' : 'password'; b.textContent = on ? 'Hide' : 'Show'; b.setAttribute('aria-label', (on ? 'Hide' : 'Show') + ' password'); });
      inp.parentNode.appendChild(b);
    });

    /* seats: never reserve twice, even on a double click or Enter */
    var rf = document.getElementById('reserveForm');
    if (rf) {
      rf.addEventListener('submit', function (e) {
        if (rf.dataset.done) { e.preventDefault(); e.stopImmediatePropagation(); return; }
        var n = count(); setTimeout(function () { if (count() > n) { rf.dataset.done = '1'; } }, 0);
      }, true);
    }
  });

  /* history: the pass slides away before it is removed (your own cancel logic still does the removing) */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.booking-cancel');
    if (reduce || !b || b.getAttribute('data-confirm') !== 'yes' || b.__go) { return; }
    e.stopImmediatePropagation();
    var c = b.closest('.booking-card'); if (c) { c.classList.add('mo-gone'); }
    setTimeout(function () { b.__go = true; b.click(); }, 420);
  }, true);
})();
