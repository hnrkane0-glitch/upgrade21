// ═══════════════════════════════════════════════════
// QuickCart — Shared Firebase Config
// ═══════════════════════════════════════════════════

var QC = window.QC || {};

// ── Firebase root URL ───────────────────────────────
QC.FB_ROOT = 'https://sneakerai-c96f0-default-rtdb.firebaseio.com';

// ── Helper: ensure .json is added ──────────────────
QC._url = function(path) {
  if (path.endsWith('.json')) return path;
  return path + '.json';
};

// ── Get the current store namespace ────────────────
QC.getStoreNS = function() {
  var params = new URLSearchParams(window.location.search);
  var storeParam = params.get('store');

  if (storeParam) {
    localStorage.setItem('qc_store_owner', storeParam);
    return QC.FB_ROOT + '/users/' + encodeURIComponent(storeParam);
  }

  var owner = localStorage.getItem('qc_store_owner');
  if (owner && owner !== 'admin') {
    return QC.FB_ROOT + '/users/' + encodeURIComponent(owner);
  }

  var user = localStorage.getItem('qc_logged_user');
  if (user && user !== 'admin') {
    return QC.FB_ROOT + '/users/' + encodeURIComponent(user);
  }

  return QC.FB_ROOT;
};

// ── Current logged-in user ──────────────────────────
QC.getUser = function() {
  return localStorage.getItem('qc_logged_user') || null;
};

// ── Admin namespace ────────────────────────────────
QC.getAdminNS = function() {
  var user = QC.getUser();
  if (!user || user === 'admin') return QC.FB_ROOT;
  return QC.FB_ROOT + '/users/' + encodeURIComponent(user);
};

// ── Config URL ─────────────────────────────────────
QC.getCfgUrl = function() {
  return QC.getAdminNS() + '/settings/page_config';
};

// ── Generic fetch helpers (FIXED) ──────────────────
QC.get = function(url) {
  return fetch(QC._url(url))
    .then(function(r) { return r.ok ? r.json() : null; });
};

QC.put = function(url, data) {
  return fetch(QC._url(url), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
};

QC.patch = function(url, data) {
  return fetch(QC._url(url), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
};

QC.del = function(url) {
  return fetch(QC._url(url), { method: 'DELETE' });
};

// ── Toast utility ──────────────────────────────────
QC.toast = function(msg, duration) {
  var el = document.getElementById('qc-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'qc-toast';
    el.style.cssText =
      'position:fixed;bottom:24px;left:50%;transform:translateX(-50%) translateY(20px);background:#0a0a0a;color:#fff;font-size:12px;font-weight:500;padding:11px 22px;border:1px solid #333;z-index:9999;opacity:0;transition:.3s;pointer-events:none;letter-spacing:.04em;font-family:"DM Sans",sans-serif;';
    document.body.appendChild(el);
  }

  el.textContent = msg;
  el.style.opacity = '1';
  el.style.transform = 'translateX(-50%) translateY(0)';

  clearTimeout(QC._toastTimer);
  QC._toastTimer = setTimeout(function() {
    el.style.opacity = '0';
    el.style.transform = 'translateX(-50%) translateY(20px)';
  }, duration || 3000);
};

// ── Format Nigerian Naira ──────────────────────────
QC.fmt = function(n) {
  return '₦' + Math.round(n).toLocaleString('en-NG');
};

// ── Date helpers ───────────────────────────────────
QC.timeAgo = function(iso) {
  var diff = (Date.now() - new Date(iso)) / 1000;

  if (diff < 60) return 'just now';
  if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
  if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';

  return Math.floor(diff / 86400) + 'd ago';
};