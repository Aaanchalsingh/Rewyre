// Rewyre - Background Service Worker

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getRules() {
  return new Promise((resolve) => {
    chrome.storage.local.get({ rules: [] }, (data) => resolve(data.rules));
  });
}

// Escape a literal string for use inside a RegExp
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Convert a wildcard URL pattern like *://example.com/* to a regex string.
// Only escapes regex special chars, then restores * as .*
function wildcardToRegex(pattern) {
  return pattern
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')  // escape everything except *
    .replace(/\*/g, '.*');                    // * becomes .*
}

// ─── Resource types ───────────────────────────────────────────────────────────

const ALL_RESOURCE_TYPES = [
  'main_frame', 'sub_frame', 'stylesheet', 'script',
  'image', 'font', 'object', 'xmlhttprequest', 'ping',
  'csp_report', 'media', 'websocket', 'other',
];

// ─── Sync declarativeNetRequest rules ────────────────────────────────────────

async function syncDNRRules() {
  const rules = await getRules();
  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  const removeIds = existing.map((r) => r.id);

  const dnrRules = [];
  let id = 1;

  for (const rule of rules) {
    if (!rule.enabled) continue;

    // ── Redirect ──────────────────────────────────────────────────────────
    if (rule.type === 'redirect' && rule.from && rule.to) {
      dnrRules.push({
        id: id++,
        priority: 1,
        action: {
          type: 'redirect',
          redirect: { url: rule.to },
        },
        condition: {
          urlFilter: rule.from,
          resourceTypes: ALL_RESOURCE_TYPES,
        },
      });
    }

    // ── Replace in URL ────────────────────────────────────────────────────
    // Strategy: use regexSubstitution to swap the "from" base with the "to" base.
    // DNR never sees the #fragment — Chrome preserves it automatically on redirect.
    // So we only need to match and replace the part before the fragment.
    //
    // Example:
    //   fromBase = "https://ext.digio.in"
    //   toBase   = "http://localhost:8083"
    //   regexFilter:      ^(https://ext\.digio\.in)(.*)$
    //   regexSubstitution: http://localhost:8083\2
    if (rule.type === 'replaceInUrl' && rule.fromBase && rule.toBase) {
      try {
        const fromEscaped = rule.useRegex
          ? rule.fromBase
          : escapeRegex(rule.fromBase);

        const regexFilter = `^(${fromEscaped})(.*)$`;
        const regexSubstitution = `${rule.toBase}\\2`;

        dnrRules.push({
          id: id++,
          priority: 2,
          action: {
            type: 'redirect',
            redirect: { regexSubstitution },
          },
          condition: {
            regexFilter,
            resourceTypes: ALL_RESOURCE_TYPES,
          },
        });
      } catch (e) {
        console.warn('[Rewyre] Invalid replaceInUrl rule skipped:', rule.name, e.message);
      }
    }

    // ── Block ─────────────────────────────────────────────────────────────
    if (rule.type === 'block' && rule.urlPattern) {
      dnrRules.push({
        id: id++,
        priority: 1,
        action: { type: 'block' },
        condition: {
          urlFilter: rule.urlPattern,
          resourceTypes: ALL_RESOURCE_TYPES,
        },
      });
    }

    // ── Modify Headers ────────────────────────────────────────────────────
    if (rule.type === 'modifyHeaders') {
      const requestHeaders = [];
      const responseHeaders = [];

      for (const h of rule.headers || []) {
        const entry = { header: h.name, operation: h.operation, value: h.value || '' };
        if (h.target === 'request') requestHeaders.push(entry);
        else responseHeaders.push(entry);
      }

      const action = { type: 'modifyHeaders' };
      if (requestHeaders.length) action.requestHeaders = requestHeaders;
      if (responseHeaders.length) action.responseHeaders = responseHeaders;

      if (requestHeaders.length || responseHeaders.length) {
        dnrRules.push({
          id: id++,
          priority: 1,
          action,
          condition: {
            urlFilter: rule.urlPattern || '*',
            resourceTypes: ALL_RESOURCE_TYPES,
          },
        });
      }
    }
  }

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: removeIds,
    addRules: dnrRules,
  });
}

// ─── Script / CSS injection ───────────────────────────────────────────────────

function matchesPattern(url, pattern) {
  try {
    const regex = new RegExp('^' + wildcardToRegex(pattern) + '$', 'i');
    return regex.test(url);
  } catch {
    return false;
  }
}

async function handleScriptInjection(tabId, url) {
  const rules = await getRules();
  for (const rule of rules) {
    if (!rule.enabled || rule.type !== 'injectScript') continue;
    if (!matchesPattern(url, rule.urlPattern)) continue;

    if (rule.js) {
      chrome.scripting.executeScript({
        target: { tabId },
        func: (code) => {
          const s = document.createElement('script');
          s.textContent = code;
          document.documentElement.appendChild(s);
          s.remove();
        },
        args: [rule.js],
        world: 'MAIN',
      }).catch(() => {});
    }

    if (rule.css) {
      chrome.scripting.insertCSS({
        target: { tabId },
        css: rule.css,
      }).catch(() => {});
    }
  }
}

// ─── Mock API responses ───────────────────────────────────────────────────────

async function handleMockInjection(tabId, url) {
  const rules = await getRules();
  const mocks = rules.filter(
    (r) => r.enabled && r.type === 'mockResponse' && matchesPattern(url, r.urlPattern)
  );
  if (!mocks.length) return;

  chrome.scripting.executeScript({
    target: { tabId },
    func: (mockRules) => {
      function toRegex(pattern) {
        const escaped = pattern
          .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
          .replace(/\*/g, '.*');
        return new RegExp('^' + escaped + '$', 'i');
      }

      // Intercept fetch
      const origFetch = window.fetch;
      window.fetch = async function (input, init) {
        const reqUrl = typeof input === 'string' ? input : input.url;
        for (const mock of mockRules) {
          if (toRegex(mock.urlPattern).test(reqUrl)) {
            return new Response(mock.body, {
              status: mock.statusCode || 200,
              headers: { 'Content-Type': mock.contentType || 'application/json' },
            });
          }
        }
        return origFetch.apply(this, arguments);
      };

      // Intercept XHR
      const OrigXHR = window.XMLHttpRequest;
      window.XMLHttpRequest = function () {
        const xhr = new OrigXHR();
        let _url = '';
        const origOpen = xhr.open.bind(xhr);
        xhr.open = function (method, url, ...rest) {
          _url = url;
          return origOpen(method, url, ...rest);
        };
        const origSend = xhr.send.bind(xhr);
        xhr.send = function (body) {
          for (const mock of mockRules) {
            if (toRegex(mock.urlPattern).test(_url)) {
              Object.defineProperty(xhr, 'readyState', { get: () => 4 });
              Object.defineProperty(xhr, 'status', { get: () => mock.statusCode || 200 });
              Object.defineProperty(xhr, 'responseText', { get: () => mock.body || '' });
              Object.defineProperty(xhr, 'response', { get: () => mock.body || '' });
              setTimeout(() => {
                if (typeof xhr.onreadystatechange === 'function') xhr.onreadystatechange();
                if (typeof xhr.onload === 'function') xhr.onload();
              }, 0);
              return;
            }
          }
          return origSend(body);
        };
        return xhr;
      };
    },
    args: [mocks],
    world: 'MAIN',
  }).catch(() => {});
}

// ─── Tab listeners ────────────────────────────────────────────────────────────

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    handleScriptInjection(tabId, tab.url);
    handleMockInjection(tabId, tab.url);
  }
});

// ─── Message handling ─────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === 'SYNC_RULES') {
    syncDNRRules()
      .then(() => sendResponse({ ok: true }))
      .catch((e) => sendResponse({ ok: false, error: e.message }));
    return true;
  }
});

// ─── Init ─────────────────────────────────────────────────────────────────────

chrome.runtime.onInstalled.addListener(() => syncDNRRules());
syncDNRRules();
