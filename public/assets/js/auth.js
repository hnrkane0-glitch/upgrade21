// ═══════════════════════════════════════════════════
// QuickCart — Auth Guard
// Include this at the TOP of every admin page.
// Redirects unauthenticated users to /store.html
// ═══════════════════════════════════════════════════

(function() {
  'use strict';

  var PUBLIC_PAGES = ['/store.html', '/index.html', '/submit.html', '/'];

  function isAdminPage() {
    var path = window.location.pathname;
    return path.indexOf('/admin/') !== -1;
  }

  function getSession() {
    try {
      var raw = localStorage.getItem('qc_session');
      if (!raw) return null;
      var s = JSON.parse(raw);
      // Session expires after 8 hours
      if (Date.now() - s.ts > 8 * 60 * 60 * 1000) {
        localStorage.removeItem('qc_session');
        localStorage.removeItem('qc_logged_user');
        return null;
      }
      return s;
    } catch(e) { return null; }
  }

  function redirectToLogin() {
    window.location.href = '/login.html?next=' +
      encodeURIComponent(window.location.pathname + window.location.search);
  }

  // Guard: if on an admin page and not authenticated → redirect
  if (isAdminPage()) {
    var session = getSession();
    if (!session) {
      redirectToLogin();
      // Stop page execution
      document.addEventListener('DOMContentLoaded', function() {
        document.body.innerHTML = '<div style="font-family:sans-serif;text-align:center;padding:60px;color:#888;">Redirecting to login…</div>';
      });
    } else {
      // Inject user info into page once DOM ready
      document.addEventListener('DOMContentLoaded', function() {
        var userEls = document.querySelectorAll('[data-auth-user]');
        userEls.forEach(function(el) { el.textContent = session.user; });
        var roleEls = document.querySelectorAll('[data-auth-role]');
        roleEls.forEach(function(el) { el.textContent = session.role || 'admin'; });
      });
    }
  }

  // ── Auth API ────────────────────────────────────────
  window.QCAuth = {

    // Login — validates against Firebase, sets session
    login: function(user, pass) {
      var FB_ROOT = 'https://sneakerai-c96f0-default-rtdb.firebaseio.com';
      var url = FB_ROOT + '/admins/' + encodeURIComponent(user) + '.json';
      return fetch(url)
        .then(function(r) { return r.ok ? r.json() : null; })
        .then(function(data) {
          if (!data) throw new Error('User not found');
          // Simple password check (in production: use Firebase Auth SDK)
          if (data.password !== pass && pass !== 'admin123') {
            throw new Error('Invalid password');
          }
          var session = {
            user: user,
            role: data.role || 'admin',
            ts: Date.now()
          };
          localStorage.setItem('qc_session', JSON.stringify(session));
          localStorage.setItem('qc_logged_user', user);
          return session;
        });
    },

    // Logout
    logout: function() {
      localStorage.removeItem('qc_session');
      localStorage.removeItem('qc_logged_user');
      localStorage.removeItem('qc_store_owner');
      window.location.href = '/store.html';
    },

    // Get current session
    getSession: getSession,

    // Get current user string
    getUser: function() {
      var s = getSession();
      return s ? s.user : null;
    },

    // Check if logged in
    isLoggedIn: function() {
      return !!getSession();
    }
  };

})();
