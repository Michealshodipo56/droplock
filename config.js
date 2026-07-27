(function () {
  'use strict';

  var PRODUCTION_API = 'https://droplock-backend-vesm.onrender.com';
  var FALLBACK_API = 'https://droplock-backend-26ez.onrender.com';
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
      if (fromQuery === 'fallback') {
        try { localStorage.setItem('droplock.apiBaseUrl', FALLBACK_API); } catch (_) {}
        return FALLBACK_API;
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

    if (host.endsWith('.onrender.com')) {
      return window.location.origin;
    }
    if ((host === 'localhost' || host === '127.0.0.1') && port === '8080') {
      return window.location.origin;
    }

    try {
      var savedActive = (sessionStorage.getItem('droplock.activeApi') || '').trim();
      if (savedActive) return savedActive;
    } catch (_) {}

    return PRODUCTION_API;
  }

  var override = readOverride();
  window.__DROPLOCK_API_BASE_URL = override || resolveDefaultApi();
  window.__DROPLOCK_FALLBACK_API_BASE_URL = FALLBACK_API;

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function isRetryableStatus(status) {
    return status === 502 || status === 503 || status === 504 || status === 429;
  }

  function getAlternativeUrl(url) {
    if (!url || typeof url !== 'string') return '';
    var currentBase = window.__DROPLOCK_API_BASE_URL || PRODUCTION_API;

    if (url.indexOf(PRODUCTION_API) === 0) {
      return url.replace(PRODUCTION_API, FALLBACK_API);
    }
    if (url.indexOf(FALLBACK_API) === 0) {
      return url.replace(FALLBACK_API, PRODUCTION_API);
    }
    if (currentBase && url.indexOf(currentBase) === 0) {
      var altBase = (currentBase === PRODUCTION_API) ? FALLBACK_API : PRODUCTION_API;
      return url.replace(currentBase, altBase);
    }
    return '';
  }

  function switchActiveApi(urlWithAltBase) {
    if (urlWithAltBase.indexOf(FALLBACK_API) === 0) {
      window.__DROPLOCK_API_BASE_URL = FALLBACK_API;
      try { sessionStorage.setItem('droplock.activeApi', FALLBACK_API); } catch (_) {}
    } else if (urlWithAltBase.indexOf(PRODUCTION_API) === 0) {
      window.__DROPLOCK_API_BASE_URL = PRODUCTION_API;
      try { sessionStorage.setItem('droplock.activeApi', PRODUCTION_API); } catch (_) {}
    }
  }

  async function fetchWithRetry(url, options, retries) {
    var maxRetries = typeof retries === 'number' ? retries : 2;
    var lastError;

    for (var attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        var res = await fetch(url, options);
        if (isRetryableStatus(res.status)) {
          var altUrl = getAlternativeUrl(url);
          if (altUrl && altUrl !== url) {
            try {
              var altRes = await fetch(altUrl, options);
              if (altRes.ok || !isRetryableStatus(altRes.status)) {
                switchActiveApi(altUrl);
                return altRes;
              }
            } catch (_) {}
          }
          if (attempt < maxRetries) {
            await sleep(1200 * (attempt + 1));
            continue;
          }
        }
        return res;
      } catch (err) {
        lastError = err;
        var altUrl = getAlternativeUrl(url);
        if (altUrl && altUrl !== url) {
          try {
            var altRes = await fetch(altUrl, options);
            if (altRes.ok || !isRetryableStatus(altRes.status)) {
              switchActiveApi(altUrl);
              return altRes;
            }
          } catch (_) {}
        }
        if (attempt < maxRetries) {
          await sleep(1200 * (attempt + 1));
          continue;
        }
        throw err;
      }
    }

    throw lastError || new Error('Request failed');
  }

  function lockerTokenKey(lockerName) {
    return 'droplock.lockerToken:' + lockerName;
  }

  function lockerPasswordKey(lockerName) {
    return 'droplock.lockerPassword:' + lockerName;
  }

  function getLockerPassword(lockerName) {
    try {
      return (sessionStorage.getItem(lockerPasswordKey(lockerName)) || '').trim();
    } catch (_) {
      return '';
    }
  }

  function getLockerToken(lockerName) {
    try {
      return (sessionStorage.getItem(lockerTokenKey(lockerName)) || '').trim();
    } catch (_) {
      return '';
    }
  }

  function setLockerToken(lockerName, token) {
    try {
      if (token) sessionStorage.setItem(lockerTokenKey(lockerName), token);
      else sessionStorage.removeItem(lockerTokenKey(lockerName));
    } catch (_) {}
  }

  function clearLockerSession(lockerName) {
    try {
      sessionStorage.removeItem(lockerTokenKey(lockerName));
      sessionStorage.removeItem(lockerPasswordKey(lockerName));
    } catch (_) {}
  }

  function redirectToLockerAuth(lockerName, returnPath) {
    var params = new URLSearchParams();
    params.set('locker', lockerName);
    if (returnPath) params.set('return', returnPath);
    window.location.replace('index.html?' + params.toString());
  }

  async function ensureAuthenticatedLocker(lockerName) {
    var token = getLockerToken(lockerName);
    var password = getLockerPassword(lockerName);
    var state = { token: token };

    if (token) {
      try {
        var res = await lockerFetch(
          lockerName,
          '/api/locker/notes?name=' + encodeURIComponent(lockerName),
          {},
          state,
          false
        );
        if (res.ok) {
          return { ok: true, token: state.token || token };
        }
      } catch (_) {}
    }

    if (password) {
      var newToken = await refreshLockerToken(lockerName, password);
      if (newToken) return { ok: true, token: newToken };
    }

    return { ok: false };
  }

  async function refreshLockerToken(lockerName, password) {
    var pw = (password || getLockerPassword(lockerName) || '').trim();
    if (!pw) return '';

    var base = window.__DROPLOCK_API_BASE_URL || PRODUCTION_API;
    var res = await fetchWithRetry(base + '/api/locker/open', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: lockerName, password: pw })
    });

    if (!res.ok) return '';

    var data = await res.json().catch(function () { return {}; });
    var token = (data.lockerToken || '').trim();
    if (token) {
      setLockerToken(lockerName, token);
      try { sessionStorage.setItem(lockerPasswordKey(lockerName), pw); } catch (_) {}
    }
    return token;
  }

  async function lockerFetch(lockerName, path, options, state, isRetry) {
    var base = window.__DROPLOCK_API_BASE_URL || PRODUCTION_API;
    var token = (state && state.token) || getLockerToken(lockerName);
    var headers = Object.assign({}, (options && options.headers) || {});
    if (token) headers['X-Locker-Token'] = token;

    var res = await fetchWithRetry(base + path, Object.assign({}, options, { headers: headers }));

    if ((res.status === 401 || res.status === 403) && state && !isRetry) {
      var newToken = await refreshLockerToken(lockerName);
      if (newToken) {
        state.token = newToken;
        return lockerFetch(lockerName, path, options, state, true);
      }
    }

    return res;
  }

  async function lockerFetchJSON(lockerName, path, options, state) {
    var res = await lockerFetch(lockerName, path, options, state, false);
    if (!res.ok) {
      var err = new Error('HTTP ' + res.status);
      err.status = res.status;
      throw err;
    }
    return res.json();
  }

  function plainTextFromHtml(html) {
    if (!html) return '';
    try {
      var div = document.createElement('div');
      div.innerHTML = html;
      return (div.textContent || div.innerText || '').trim();
    } catch (_) {
      return String(html).replace(/<[^>]*>/g, ' ').trim();
    }
  }

  function firstWordFromText(text) {
    var match = (text || '').match(/\S+/);
    return match ? match[0] : '';
  }

  function isDefaultNoteTitle(title) {
    var t = (title || '').trim().toLowerCase();
    return !t || t === 'new note' || t === 'untitled';
  }

  function displayNoteTitle(title, content) {
    if (!isDefaultNoteTitle(title)) return (title || '').trim();
    var word = firstWordFromText(plainTextFromHtml(content));
    return word || 'New Note';
  }

  function resolveNoteTitle(title, content) {
    var trimmed = (title || '').trim();
    if (!isDefaultNoteTitle(trimmed)) return trimmed;
    var word = firstWordFromText(plainTextFromHtml(content));
    return word || 'New Note';
  }

  window.DropLockAPI = {
    PRODUCTION_API: PRODUCTION_API,
    FALLBACK_API: FALLBACK_API,
    LOCAL_API: LOCAL_API,
    fetchWithRetry: fetchWithRetry,
    getLockerPassword: getLockerPassword,
    getLockerToken: getLockerToken,
    setLockerToken: setLockerToken,
    clearLockerSession: clearLockerSession,
    redirectToLockerAuth: redirectToLockerAuth,
    ensureAuthenticatedLocker: ensureAuthenticatedLocker,
    refreshLockerToken: refreshLockerToken,
    lockerFetch: lockerFetch,
    lockerFetchJSON: lockerFetchJSON,
    isDefaultNoteTitle: isDefaultNoteTitle,
    displayNoteTitle: displayNoteTitle,
    resolveNoteTitle: resolveNoteTitle
  };
})();
