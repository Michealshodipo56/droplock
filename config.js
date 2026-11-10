(function () {
  'use strict';

  var PRODUCTION_API = 'https://droplock-api.145-241-223-113.nip.io';
  var FALLBACK_API = 'https://droplock-backend-vesm.onrender.com';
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
		return '';
      }
      var fromStorage = (localStorage.getItem('droplock.apiBaseUrl') || '').trim();
		if (fromStorage !== LOCAL_API && fromStorage !== PRODUCTION_API && fromStorage !== FALLBACK_API) return '';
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
	try {
		for (var storageIndex = sessionStorage.length - 1; storageIndex >= 0; storageIndex--) {
			var storageKey = sessionStorage.key(storageIndex) || '';
			if (storageKey.indexOf('droplock.lockerPassword:') === 0) sessionStorage.removeItem(storageKey);
		}
	} catch (_) {}

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function isRetryableStatus(status) {
	return status === 502 || status === 503 || status === 504;
  }

  function mayFailOver(url, options) {
	var method = String((options && options.method) || 'GET').toUpperCase();
	if (method === 'GET' || method === 'HEAD') return true;
	if (options && options.body instanceof FormData) return false;
	try {
	  var pathname = new URL(url).pathname;
	  return [
		'/api/locker/check', '/api/locker/open',
		'/api/presence/register', '/api/presence/heartbeat', '/api/presence/offline'
	  ].includes(pathname);
	} catch (_) {
	  return false;
	}
  }

  async function fetchWithTimeout(url, options, timeoutMs) {
	var controller = new AbortController();
	var sourceSignal = options && options.signal;
	var relayAbort = function () { controller.abort(); };
	if (sourceSignal) {
	  if (sourceSignal.aborted) controller.abort();
	  else sourceSignal.addEventListener('abort', relayAbort, { once: true });
	}
	var timer = setTimeout(function () { controller.abort(); }, timeoutMs);
	try {
	  return await fetch(url, Object.assign({}, options, { signal: controller.signal }));
	} finally {
	  clearTimeout(timer);
	  if (sourceSignal) sourceSignal.removeEventListener('abort', relayAbort);
	}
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
    var next = '';
    if (urlWithAltBase.indexOf(FALLBACK_API) === 0) {
      next = FALLBACK_API;
    } else if (urlWithAltBase.indexOf(PRODUCTION_API) === 0) {
      next = PRODUCTION_API;
    }
    if (!next || next === window.__DROPLOCK_API_BASE_URL) return;
    window.__DROPLOCK_API_BASE_URL = next;
    try { sessionStorage.setItem('droplock.activeApi', next); } catch (_) {}
    try {
      window.dispatchEvent(new CustomEvent('droplock:api-switched', { detail: { base: next } }));
    } catch (_) {}
  }

  function currentApiBase() {
    return window.__DROPLOCK_API_BASE_URL || PRODUCTION_API;
  }

  function storageLimitMessage(message) {
    var text = String(message || '');
    if (/locker storage limit reached/i.test(text)) {
      return 'Your locker has reached its 500 MB storage limit. Delete some files or notes to free up space, then try again.';
    }
    if (/platform storage limit reached/i.test(text)) {
      return 'DropLock storage is currently full. Please try again later.';
    }
    return '';
  }

  async function messageFromResponse(res) {
    var status = res && res.status;
    var text = '';
    try { text = String(await res.text() || '').trim(); } catch (_) {}
    try {
      var json = JSON.parse(text);
      if (json && typeof json === 'object') {
        if (json.message) return String(json.message);
        if (json.error) return String(json.error);
        if (json.reason === 'too_many_attempts') {
		  return 'Too many failed attempts. Wait 15 minutes or use Recover Account.';
        }
      }
    } catch (_) {}
    var limitMessage = storageLimitMessage(text);
    if (limitMessage) return limitMessage;
    if (status === 401 || status === 403) {
      return 'Access denied. Unlock this locker with your password.';
    }
    if (status === 404) {
      return 'Not found. The locker, note, or file may have been removed.';
    }
    if (status === 409) {
      return 'This locker already exists. Try unlocking it instead.';
    }
    if (status === 413) {
      return 'That file is too large to upload.';
    }
    if (status === 429) {
      return 'Too many attempts. Please wait a moment or use account recovery.';
    }
    if (status >= 500) {
      return 'The server is unavailable right now. Please try again in a moment.';
    }
    if (text && text.length < 180 && text.indexOf('<') === -1) return text;
    if (status) return 'Request failed (error ' + status + ').';
    return 'Something went wrong. Please try again.';
  }

  function describeError(err, fallback) {
    var fallbackMsg = fallback || 'Something went wrong. Please try again.';
    if (!err) return fallbackMsg;
    var limitMessage = storageLimitMessage(err.message || err);
    if (limitMessage) return limitMessage;
    if (err.status && err.message && err.message.indexOf('HTTP ') !== 0) {
      return err.message;
    }
    var raw = String(err.message || err || '');
    if (/failed to fetch|networkerror|load failed|network request failed|aborterror/i.test(raw)) {
      return 'Could not reach the server. Check your connection and try again.';
    }
    if (/^HTTP \d+/.test(raw) || /^Request failed: \d+/.test(raw)) {
      return fallbackMsg === 'Something went wrong. Please try again.'
        ? 'The server returned an error. Please try again.'
        : fallbackMsg;
    }
    return raw || fallbackMsg;
  }

  function showToast(message, type) {
    var text = String(message || '').trim();
    if (!text || typeof document === 'undefined') return;
    var host = document.getElementById('droplock-toast-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'droplock-toast-host';
      host.setAttribute('aria-live', 'polite');
      document.body.appendChild(host);
    }
    var toast = document.createElement('div');
    toast.className = 'droplock-toast' + (type === 'error' ? ' droplock-toast-error' : type === 'success' ? ' droplock-toast-success' : '');
    toast.textContent = text;
    host.appendChild(toast);
    setTimeout(function () {
      toast.classList.add('droplock-toast-out');
      setTimeout(function () { toast.remove(); }, 280);
    }, 4200);
  }

  async function readResponseBlob(res, onProgress) {
    if (!res.body || !res.body.getReader) {
      if (typeof onProgress === 'function') onProgress(0, 0, 'Downloading…');
      return res.blob();
    }
    var total = Number(res.headers.get('content-length') || 0);
    var reader = res.body.getReader();
    var chunks = [];
    var received = 0;
    while (true) {
      var step = await reader.read();
      if (step.done) break;
      chunks.push(step.value);
      received += step.value.length;
      if (typeof onProgress === 'function') {
        var pct = total ? Math.min(99, Math.round(received / total * 100)) : 0;
        var label = total
          ? ('Downloading ' + pct + '%…')
          : ('Downloading ' + Math.max(1, Math.round(received / 1024)) + ' KB…');
        onProgress(received, total, label);
      }
    }
    return new Blob(chunks);
  }

  async function saveResponseAsDownload(res, fileName, onProgress) {
    if (!res.ok) {
      var msg = await messageFromResponse(res);
      var err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    if (typeof onProgress === 'function') onProgress(0, 0, 'Preparing download…');
    var blob = await readResponseBlob(res, onProgress);
    if (typeof onProgress === 'function') onProgress(blob.size, blob.size, 'Starting download…');
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = fileName || 'download';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  async function fetchWithRetry(url, options, retries) {
    var maxRetries = typeof retries === 'number' ? retries : 2;
    var lastError;
	var requestUrl = url;
	var alternate = mayFailOver(url, options) ? getAlternativeUrl(url) : '';
	var switched = false;

    for (var attempt = 0; attempt <= maxRetries; attempt++) {
      try {
		var res = await fetchWithTimeout(requestUrl, options, 25000);
		var method = String((options && options.method) || 'GET').toUpperCase();
		if ((method === 'GET' || method === 'HEAD') && isRetryableStatus(res.status)) {
		  if (alternate && !switched) {
			requestUrl = alternate;
			switched = true;
			switchActiveApi(requestUrl);
			continue;
		  }
          if (attempt < maxRetries) {
            await sleep(1200 * (attempt + 1));
            continue;
          }
        }
        return res;
      } catch (err) {
        lastError = err;
		if (alternate && !switched && !(options && options.signal && options.signal.aborted)) {
		  requestUrl = alternate;
		  switched = true;
		  switchActiveApi(requestUrl);
		  continue;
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
	return '';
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
    clearLockerSession(lockerName);
    var params = new URLSearchParams();
    params.set('locker', lockerName);
    if (returnPath) params.set('return', returnPath);
    window.location.replace('index.html?' + params.toString());
  }

  async function ensureAuthenticatedLocker(lockerName, options) {
    var allowPasswordRefresh = options && options.allowPasswordRefresh === true;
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
          !allowPasswordRefresh
        );
        if (res.ok) {
          return { ok: true, token: state.token || token };
        }
        if (res.status === 401 || res.status === 403) {
          clearLockerSession(lockerName);
          return { ok: false, error: await messageFromResponse(res) };
        }
      } catch (err) {
        return { ok: false, error: describeError(err, 'Could not verify locker access.') };
      }
    }

    if (allowPasswordRefresh && password) {
      try {
        var newToken = await refreshLockerToken(lockerName, password);
        if (newToken) return { ok: true, token: newToken };
      } catch (err) {
        return { ok: false, error: describeError(err, 'Could not verify locker access.') };
      }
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
		try { sessionStorage.removeItem(lockerPasswordKey(lockerName)); } catch (_) {}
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
      var err = new Error(await messageFromResponse(res));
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
    currentApiBase: currentApiBase,
    fetchWithRetry: fetchWithRetry,
    messageFromResponse: messageFromResponse,
    describeError: describeError,
    showToast: showToast,
    saveResponseAsDownload: saveResponseAsDownload,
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
