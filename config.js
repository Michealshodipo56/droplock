(function () {
  'use strict';

  var PRODUCTION_API = 'https://droplock-backend-vesm.onrender.com';
  var LOCAL_API = 'http://localhost:8080';

  function isLocalBackendServer() {
    var host = window.location.hostname;
    var port = window.location.port;
    return (host === 'localhost' || host === '127.0.0.1') && port === '8080';
  }

  function readOverride() {
    try {
      var params = new URLSearchParams(window.location.search);
      var fromQuery = (params.get('api') || '').trim();
      if (fromQuery === 'local') {
        try { localStorage.setItem('droplock.apiBaseUrl', LOCAL_API); } catch (_) {}
        return LOCAL_API;
      }
      if (fromQuery) {
        try { localStorage.setItem('droplock.apiBaseUrl', fromQuery); } catch (_) {}
        return fromQuery;
      }
      var fromStorage = (localStorage.getItem('droplock.apiBaseUrl') || '').trim();
      if (fromStorage === LOCAL_API && !isLocalBackendServer()) {
        return '';
      }
      return fromStorage;
    } catch (_) {
      return '';
    }
  }

  function resolveDefaultApi() {
    var host = window.location.hostname;
    var port = window.location.port;

    // Go backend serves static + API on the same host (Render or local :8080).
    if (host.endsWith('.onrender.com')) {
      return window.location.origin;
    }
    if ((host === 'localhost' || host === '127.0.0.1') && port === '8080') {
      return window.location.origin;
    }

    // Live Server / other local static hosts — use deployed backend.
    return PRODUCTION_API;
  }

  var override = readOverride();
  window.__DROPLOCK_API_BASE_URL = override || resolveDefaultApi();
})();
