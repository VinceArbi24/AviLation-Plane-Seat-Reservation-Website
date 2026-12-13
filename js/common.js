/* ==========================================================================
   AviLation: js/common.js
   Shared helpers used by booking.html and seats.html.
   Loaded as a plain script, so everything hangs off window.AviLation.

   All data is saved in the browser (localStorage). This is a demo, so
   nothing is sent to a server and no real flights are booked.
   ========================================================================== */
(function () {
  'use strict';

  var KEYS = {
    users: 'aviliation_users',      // [{ fullname, email, username, password }]
    session: 'aviliation_session',  // { fullname, username }
    draft: 'aviliation_booking',    // trip being booked right now
    history: 'aviliation_history'   // [{ ref, from, to, date, seats, ... }]
  };

  function read(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      return false;
    }
  }

  function remove(key) {
    try { window.localStorage.removeItem(key); } catch (err) { /* ignore */ }
  }

  function getSession() {
    return read(KEYS.session, null);
  }

  /* Show a message in one of the .msg boxes. type: 'error' or 'success'. */
  function showMessage(el, type, text) {
    if (!el) { return; }
    el.className = 'msg ' + type;
    el.textContent = text;
  }

  function clearMessage(el) {
    if (!el) { return; }
    el.className = 'msg';
    el.textContent = '';
  }

  /* "Manila, Philippines (MNL)" -> "MNL" */
  function codeFromPlace(text) {
    var match = /\(([A-Za-z]{3})\)\s*$/.exec(text || '');
    return match ? match[1].toUpperCase() : (text || '').trim().slice(0, 3).toUpperCase();
  }

  /* "Manila, Philippines (MNL)" -> "Manila, Philippines" */
  function nameFromPlace(text) {
    return (text || '').replace(/\s*\([A-Za-z]{3}\)\s*$/, '').trim();
  }

  /* "2026-12-12" -> "12 Dec 2026" */
  function formatDate(iso) {
    if (!iso) { return ''; }
    var parts = iso.split('-');
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (isNaN(d.getTime())) { return iso; }
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function todayISO() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  /* Fills the "Guest" chip in the header with the signed-in name. */
  function refreshUserChip() {
    var chip = document.getElementById('userChip');
    var session = getSession();
    if (chip) {
      chip.textContent = session && session.fullname ? session.fullname : 'Guest';
    }
  }

  /* Returns true when someone is logged in. If not, it shows a popup with
     Log In / Sign Up buttons and returns false, so the caller can stop.
     returnTo = the page to come back to after logging in. */
  function requireLogin(reason, returnTo) {
    if (getSession()) { return true; }
    if (document.getElementById('loginGate')) { return false; }
    try { window.sessionStorage.setItem('aviliation_return', returnTo || 'booking.html'); } catch (err) { /* ignore */ }

    var overlay = document.createElement('div');
    overlay.id = 'loginGate';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.6)';

    var box = document.createElement('div');
    box.style.cssText = 'max-width:420px;width:100%;background:#fff;color:#1a1a1a;border-radius:14px;padding:28px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.4)';

    var title = document.createElement('h2');
    title.textContent = 'Please log in first';
    title.style.cssText = 'margin:0 0 10px';

    var text = document.createElement('p');
    text.textContent = reason || 'You need an account to book a flight or reserve a seat, so we can save your reservation.';
    text.style.cssText = 'margin:0 0 20px;line-height:1.5';

    var row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:10px;justify-content:center;flex-wrap:wrap';

    var loginLink = document.createElement('a');
    loginLink.href = 'login.html';
    loginLink.className = 'btn';
    loginLink.textContent = 'Log In';

    var signupLink = document.createElement('a');
    signupLink.href = 'signup.html';
    signupLink.className = 'btn';
    signupLink.textContent = 'Sign Up';

    var close = document.createElement('button');
    close.type = 'button';
    close.textContent = 'Not now';
    close.style.cssText = 'display:block;margin:16px auto 0;background:none;border:0;color:#666;cursor:pointer;text-decoration:underline';
    close.addEventListener('click', function () { overlay.remove(); });

    row.appendChild(loginLink);
    row.appendChild(signupLink);
    box.appendChild(title);
    box.appendChild(text);
    box.appendChild(row);
    box.appendChild(close);
    overlay.appendChild(box);
    document.body.appendChild(overlay);
    return false;
  }

  document.addEventListener('DOMContentLoaded', refreshUserChip);

  window.AviLation = {
    KEYS: KEYS,
    read: read,
    write: write,
    remove: remove,
    getSession: getSession,
    showMessage: showMessage,
    clearMessage: clearMessage,
    codeFromPlace: codeFromPlace,
    nameFromPlace: nameFromPlace,
    formatDate: formatDate,
    todayISO: todayISO,
    refreshUserChip: refreshUserChip,
    requireLogin: requireLogin
  };
})();
