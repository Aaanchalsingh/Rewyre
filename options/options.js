// Rewyre — Options page

const TYPE_LABELS = {
  redirect:      'Redirect',
  block:         'Block',
  modifyHeaders: 'Headers',
  injectScript:  'Inject',
  mockResponse:  'Mock',
  replaceInUrl:  'Replace',
};

const ALL_TYPES = ['redirect', 'replaceInUrl', 'block', 'modifyHeaders', 'injectScript', 'mockResponse'];

const PREVIEW_SAMPLE = 'https://ext.digio.in/#/gateway/login/KID123/token/user@example.com?sdkver=9.0&method=otp';

const HTTP_STATUS = {
  100:'Continue', 101:'Switching Protocols',
  200:'OK', 201:'Created', 202:'Accepted', 204:'No Content',
  301:'Moved Permanently', 302:'Found', 304:'Not Modified',
  400:'Bad Request', 401:'Unauthorized', 403:'Forbidden',
  404:'Not Found', 405:'Method Not Allowed', 409:'Conflict',
  422:'Unprocessable Entity', 429:'Too Many Requests',
  500:'Internal Server Error', 502:'Bad Gateway', 503:'Service Unavailable',
};

let rules = [];
let currentIdx = null;
let currentType = 'redirect';
let searchQuery = '';

// ─── Storage ─────────────────────────────────────────────────────────────────

function loadRules() {
  return new Promise((resolve) => {
    chrome.storage.local.get({ rules: [] }, (d) => { rules = d.rules; resolve(rules); });
  });
}

function saveRules() {
  return new Promise((resolve) => {
    chrome.storage.local.set({ rules }, () => {
      chrome.runtime.sendMessage({ type: 'SYNC_RULES' }, () => resolve());
    });
  });
}

// ─── Toast ────────────────────────────────────────────────────────────────────

let toastTimer;
function showToast(msg, type = 'success') {
  const el = document.getElementById('toast');
  document.getElementById('toastMsg').textContent = msg;
  el.className = `toast show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = 'toast'; }, 2500);
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────

function getRuleSummary(rule) {
  switch (rule.type) {
    case 'redirect':      return `${rule.from || '?'} → ${rule.to || '?'}`;
    case 'block':         return rule.urlPattern || 'Block rule';
    case 'modifyHeaders': return `Headers · ${rule.urlPattern || '*'}`;
    case 'injectScript':  return `Inject · ${rule.urlPattern || '*'}`;
    case 'mockResponse':  return `Mock ${rule.statusCode || 200} · ${rule.urlPattern || '*'}`;
    case 'replaceInUrl':  return `${rule.fromBase || '?'} → ${rule.toBase || '?'}`;
    default:              return 'Rule';
  }
}

function renderSidebar() {
  const list = document.getElementById('sidebarRuleList');
  const countEl = document.getElementById('ruleCount');

  const filtered = rules.filter((r, i) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    const name = (r.name || getRuleSummary(r)).toLowerCase();
    return name.includes(q) || (r.type || '').includes(q);
  });

  countEl.textContent = `${rules.length} rule${rules.length !== 1 ? 's' : ''}`;
  list.innerHTML = '';

  if (!filtered.length) {
    list.innerHTML = `<div class="sidebar-empty">${searchQuery ? 'No rules match your search.' : 'No rules yet.\nClick "New Rule" to start.'}</div>`;
    return;
  }

  filtered.forEach((rule) => {
    const idx = rules.indexOf(rule);
    const item = document.createElement('div');
    item.className = `s-rule${currentIdx === idx ? ' active' : ''}`;

    const label = TYPE_LABELS[rule.type] || rule.type;
    const name  = rule.name || getRuleSummary(rule);

    item.innerHTML = `
      <span class="s-dot ${rule.enabled ? 'on' : ''}"></span>
      <div class="s-info">
        <div class="s-name" title="${name}">${name}</div>
        <span class="s-badge badge-${rule.type}">${label}</span>
      </div>
    `;

    item.addEventListener('click', () => openRule(idx));
    list.appendChild(item);
  });
}

// ─── Editor ───────────────────────────────────────────────────────────────────

function showEditor() {
  document.getElementById('welcomeScreen').style.display = 'none';
  document.getElementById('editorPanel').style.display = 'flex';
}

function showWelcome() {
  document.getElementById('welcomeScreen').style.display = 'flex';
  document.getElementById('editorPanel').style.display = 'none';
}

function setActiveType(type) {
  currentType = type;

  document.querySelectorAll('.type-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.type === type);
  });

  ALL_TYPES.forEach((t) => {
    const el = document.getElementById(`form-${t}`);
    if (el) el.style.display = t === type ? 'flex' : 'none';
  });
}

function openRule(idx) {
  currentIdx = idx;
  const rule = rules[idx];

  showEditor();
  document.getElementById('ruleName').value = rule.name || '';
  document.getElementById('ruleEnabled').checked = rule.enabled !== false;
  updateEnabledLabel();
  document.getElementById('deleteBtn').style.display = 'flex';

  setActiveType(rule.type || 'redirect');
  populateForm(rule);
  renderSidebar();
}

function openNewRule() {
  currentIdx = null;
  showEditor();
  document.getElementById('ruleName').value = '';
  document.getElementById('ruleEnabled').checked = true;
  updateEnabledLabel();
  document.getElementById('deleteBtn').style.display = 'none';
  setActiveType('redirect');
  clearForm();
  renderSidebar();
}

function updateEnabledLabel() {
  const checked = document.getElementById('ruleEnabled').checked;
  document.getElementById('enabledLabel').textContent = checked ? 'Enabled' : 'Disabled';
}

function clearForm() {
  const ids = [
    'redirect-from', 'redirect-to',
    'replace-from-base', 'replace-to-base',
    'block-pattern',
    'headers-pattern',
    'inject-pattern', 'inject-js', 'inject-css',
    'mock-pattern', 'mock-body',
  ];
  ids.forEach((id) => { const el = document.getElementById(id); if (el) el.value = ''; });

  const mockStatus = document.getElementById('mock-status');
  if (mockStatus) mockStatus.value = '200';

  const replaceRegex = document.getElementById('replace-regex');
  if (replaceRegex) replaceRegex.checked = false;

  const headersList = document.getElementById('headersList');
  if (headersList) headersList.innerHTML = '<div class="headers-empty">No headers yet. Click "Add header" to start.</div>';

  updateStatusLabel();
  updateReplacePreview();
}

function populateForm(rule) {
  clearForm();
  switch (rule.type) {
    case 'redirect':
      document.getElementById('redirect-from').value = rule.from || '';
      document.getElementById('redirect-to').value = rule.to || '';
      break;
    case 'replaceInUrl':
      document.getElementById('replace-from-base').value = rule.fromBase || '';
      document.getElementById('replace-to-base').value = rule.toBase || '';
      document.getElementById('replace-regex').checked = !!rule.useRegex;
      updateReplacePreview();
      break;
    case 'block':
      document.getElementById('block-pattern').value = rule.urlPattern || '';
      break;
    case 'modifyHeaders':
      document.getElementById('headers-pattern').value = rule.urlPattern || '';
      if (rule.headers && rule.headers.length) {
        document.getElementById('headersList').innerHTML = '';
        rule.headers.forEach((h) => addHeaderRow(h));
      }
      break;
    case 'injectScript':
      document.getElementById('inject-pattern').value = rule.urlPattern || '';
      document.getElementById('inject-js').value = rule.js || '';
      document.getElementById('inject-css').value = rule.css || '';
      break;
    case 'mockResponse':
      document.getElementById('mock-pattern').value = rule.urlPattern || '';
      document.getElementById('mock-status').value = rule.statusCode || 200;
      document.getElementById('mock-body').value = rule.body || '';
      document.getElementById('mock-content-type').value = rule.contentType || 'application/json';
      updateStatusLabel();
      break;
  }
}

function collectForm() {
  const name    = document.getElementById('ruleName').value.trim();
  const enabled = document.getElementById('ruleEnabled').checked;
  const base    = { name, enabled, type: currentType };

  switch (currentType) {
    case 'redirect':
      return { ...base,
        from: document.getElementById('redirect-from').value.trim(),
        to:   document.getElementById('redirect-to').value.trim(),
      };
    case 'replaceInUrl':
      return { ...base,
        fromBase: document.getElementById('replace-from-base').value.trim(),
        toBase:   document.getElementById('replace-to-base').value.trim(),
        useRegex: document.getElementById('replace-regex').checked,
      };
    case 'block':
      return { ...base, urlPattern: document.getElementById('block-pattern').value.trim() };
    case 'modifyHeaders': {
      const headers = [];
      document.querySelectorAll('#headersList .header-row').forEach((row) => {
        headers.push({
          target:    row.querySelector('.sel-target').value,
          operation: row.querySelector('.sel-op').value,
          name:      row.querySelector('.inp-name').value.trim(),
          value:     row.querySelector('.inp-value').value.trim(),
        });
      });
      return { ...base, urlPattern: document.getElementById('headers-pattern').value.trim(), headers };
    }
    case 'injectScript':
      return { ...base,
        urlPattern: document.getElementById('inject-pattern').value.trim(),
        js:  document.getElementById('inject-js').value,
        css: document.getElementById('inject-css').value,
      };
    case 'mockResponse':
      return { ...base,
        urlPattern:  document.getElementById('mock-pattern').value.trim(),
        statusCode:  parseInt(document.getElementById('mock-status').value) || 200,
        contentType: document.getElementById('mock-content-type').value,
        body:        document.getElementById('mock-body').value,
      };
    default:
      return base;
  }
}

function validateRule(rule) {
  switch (rule.type) {
    case 'redirect':
      if (!rule.from) return 'Source URL is required.';
      if (!rule.to)   return 'Destination URL is required.';
      break;
    case 'replaceInUrl':
      if (!rule.fromBase) return '"From" base URL is required.';
      if (!rule.toBase)   return '"To" base URL is required.';
      break;
    case 'block':
      if (!rule.urlPattern) return 'URL pattern is required.';
      break;
    case 'modifyHeaders':
      if (!rule.urlPattern)    return 'URL pattern is required.';
      if (!rule.headers.length) return 'Add at least one header.';
      for (const h of rule.headers) {
        if (!h.name) return 'All headers must have a name.';
      }
      break;
    case 'injectScript':
      if (!rule.urlPattern)    return 'URL pattern is required.';
      if (!rule.js && !rule.css) return 'Add JavaScript or CSS to inject.';
      break;
    case 'mockResponse':
      if (!rule.urlPattern) return 'URL pattern is required.';
      break;
  }
  return null;
}

// ─── Header rows ──────────────────────────────────────────────────────────────

function addHeaderRow(data = {}) {
  const list = document.getElementById('headersList');
  // Remove empty placeholder
  const empty = list.querySelector('.headers-empty');
  if (empty) empty.remove();

  const row = document.createElement('div');
  row.className = 'header-row';
  row.innerHTML = `
    <select class="sel-target">
      <option value="request"  ${data.target === 'request'  ? 'selected' : ''}>Request</option>
      <option value="response" ${data.target === 'response' ? 'selected' : ''}>Response</option>
    </select>
    <select class="sel-op">
      <option value="set"    ${data.operation === 'set'    ? 'selected' : ''}>Set</option>
      <option value="append" ${data.operation === 'append' ? 'selected' : ''}>Append</option>
      <option value="remove" ${data.operation === 'remove' ? 'selected' : ''}>Remove</option>
    </select>
    <input class="inp-name"  type="text" placeholder="Header-Name"  value="${data.name  || ''}" />
    <input class="inp-value" type="text" placeholder="value"        value="${data.value || ''}" />
    <button class="btn-rm" title="Remove">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
    </button>
  `;
  row.querySelector('.btn-rm').addEventListener('click', () => {
    row.remove();
    if (!document.querySelectorAll('#headersList .header-row').length) {
      document.getElementById('headersList').innerHTML = '<div class="headers-empty">No headers yet. Click "Add header" to start.</div>';
    }
  });
  list.appendChild(row);
}

// ─── Replace in URL live preview ─────────────────────────────────────────────

function updateReplacePreview() {
  const fromBase = (document.getElementById('replace-from-base')?.value || '').trim();
  const toBase   = (document.getElementById('replace-to-base')?.value   || '').trim();
  const box      = document.getElementById('replacePreview');
  if (!box) return;

  if (!fromBase || !toBase) {
    box.style.display = 'none';
    return;
  }

  // Build a sample URL using the fromBase + a realistic suffix
  let sampleUrl;
  try {
    const origin = new URL(fromBase).origin;
    sampleUrl = origin + '/#/gateway/login/KID123?sdkver=9.0&method=otp';
  } catch {
    sampleUrl = fromBase + '/#/gateway/login/KID123?sdkver=9.0&method=otp';
  }

  // Compute the "after" URL
  let afterUrl;
  try {
    afterUrl = sampleUrl.replace(fromBase, toBase);
  } catch {
    afterUrl = sampleUrl;
  }

  // Highlight the replaced part
  function highlight(str, part, cls) {
    const escaped = part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return str.replace(new RegExp(escaped), `<span class="highlight">${part}</span>`);
  }

  document.getElementById('previewBefore').innerHTML = highlight(sampleUrl, fromBase, 'from');
  document.getElementById('previewAfter').innerHTML  = highlight(afterUrl,  toBase,   'to');
  box.style.display = 'flex';
}

// ─── Status label ─────────────────────────────────────────────────────────────

function updateStatusLabel() {
  const el  = document.getElementById('statusLabel');
  const inp = document.getElementById('mock-status');
  if (!el || !inp) return;
  const code = parseInt(inp.value) || 200;
  el.textContent = HTTP_STATUS[code] || 'Unknown';
  el.className = 'status-label';
  if (code >= 500) el.classList.add('err');
  else if (code >= 400) el.classList.add('warn');
}

// ─── Save / Delete ────────────────────────────────────────────────────────────

async function saveRule() {
  const rule = collectForm();
  const err  = validateRule(rule);
  if (err) { showToast(err, 'error'); return; }

  if (currentIdx === null) {
    rules.push(rule);
    currentIdx = rules.length - 1;
  } else {
    rules[currentIdx] = rule;
  }

  await saveRules();
  document.getElementById('deleteBtn').style.display = 'flex';
  renderSidebar();
  showToast('Rule saved');
}

async function deleteRule() {
  if (currentIdx === null) return;
  rules.splice(currentIdx, 1);
  await saveRules();
  currentIdx = null;
  renderSidebar();
  if (rules.length) openRule(0);
  else showWelcome();
  showToast('Rule deleted');
}

// ─── Format JSON ──────────────────────────────────────────────────────────────

function formatJson() {
  const ta = document.getElementById('mock-body');
  try {
    ta.value = JSON.stringify(JSON.parse(ta.value), null, 2);
  } catch {
    showToast('Invalid JSON', 'error');
  }
}

// ─── Init ─────────────────────────────────────────────────────────────────────

async function init() {
  await loadRules();
  renderSidebar();

  chrome.storage.local.get(['_editRuleIdx', '_openNewRule'], (data) => {
    chrome.storage.local.remove(['_editRuleIdx', '_openNewRule']);
    if (data._openNewRule) {
      openNewRule();
    } else if (data._editRuleIdx !== null && data._editRuleIdx !== undefined) {
      const idx = parseInt(data._editRuleIdx);
      if (rules[idx]) openRule(idx);
    } else if (rules.length) {
      openRule(0);
    } else {
      showWelcome();
    }
  });
}

// ─── Event listeners ──────────────────────────────────────────────────────────

document.getElementById('newRuleBtn').addEventListener('click', openNewRule);
document.getElementById('welcomeNewRule').addEventListener('click', openNewRule);
document.getElementById('saveBtn').addEventListener('click', saveRule);
document.getElementById('deleteBtn').addEventListener('click', deleteRule);
document.getElementById('addHeaderBtn').addEventListener('click', () => addHeaderRow());
document.getElementById('formatJsonBtn').addEventListener('click', formatJson);
document.getElementById('mock-status').addEventListener('input', updateStatusLabel);

document.getElementById('ruleEnabled').addEventListener('change', updateEnabledLabel);

// Live preview for Replace in URL
['replace-from-base', 'replace-to-base', 'replace-regex'].forEach((id) => {
  document.getElementById(id)?.addEventListener('input', updateReplacePreview);
  document.getElementById(id)?.addEventListener('change', updateReplacePreview);
});

document.getElementById('searchInput').addEventListener('input', (e) => {
  searchQuery = e.target.value.trim();
  renderSidebar();
});

document.querySelectorAll('.type-tab').forEach((btn) => {
  btn.addEventListener('click', () => setActiveType(btn.dataset.type));
});

// Code sub-tabs (JS / CSS)
document.querySelectorAll('.code-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.code-tab').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('code-js').style.display  = btn.dataset.tab === 'js'  ? 'block' : 'none';
    document.getElementById('code-css').style.display = btn.dataset.tab === 'css' ? 'block' : 'none';
  });
});

// Cmd/Ctrl+S to save
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 's') {
    e.preventDefault();
    saveRule();
  }
});

init();
