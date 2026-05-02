// Rewyre Popup

const TYPE_LABELS = {
  redirect:      'Redirect',
  block:         'Block',
  modifyHeaders: 'Headers',
  injectScript:  'Inject',
  mockResponse:  'Mock',
  replaceInUrl:  'Replace',
};

const ICONS = {
  edit: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  del:  `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`,
};

function getRules() {
  return new Promise((r) => chrome.storage.local.get({ rules: [] }, (d) => r(d.rules)));
}

function saveRules(rules) {
  return new Promise((r) => chrome.storage.local.set({ rules }, () => {
    chrome.runtime.sendMessage({ type: 'SYNC_RULES' }, () => r());
  }));
}

function getRuleSummary(rule) {
  switch (rule.type) {
    case 'redirect':      return `${rule.from || '?'} → ${rule.to || '?'}`;
    case 'block':         return rule.urlPattern || '';
    case 'modifyHeaders': return `${(rule.headers || []).length} header(s) · ${rule.urlPattern || '*'}`;
    case 'injectScript':  return rule.urlPattern || '';
    case 'mockResponse':  return `${rule.statusCode || 200} · ${rule.urlPattern || ''}`;
    case 'replaceInUrl':  return `${rule.fromBase || '?'} → ${rule.toBase || '?'}`;
    default:              return '';
  }
}

async function render() {
  const rules = await getRules();
  const list  = document.getElementById('ruleList');
  const pill  = document.getElementById('statusPill');
  const count = document.getElementById('activeCount');

  const active = rules.filter((r) => r.enabled).length;
  count.textContent = `${active} active`;
  pill.classList.toggle('has-active', active > 0);

  if (!rules.length) {
    document.getElementById('emptyState').style.display = 'flex';
    list.style.display = 'none';
    return;
  }

  document.getElementById('emptyState').style.display = 'none';
  list.style.display = 'block';
  list.innerHTML = '';

  rules.forEach((rule, idx) => {
    const item = document.createElement('div');
    item.className = 'rule-item';

    const label   = TYPE_LABELS[rule.type] || rule.type;
    const summary = getRuleSummary(rule);
    const name    = rule.name || summary;

    item.innerHTML = `
      <label class="rule-toggle" title="${rule.enabled ? 'Disable' : 'Enable'}">
        <input type="checkbox" ${rule.enabled ? 'checked' : ''} data-idx="${idx}" />
        <span class="toggle-track"></span>
      </label>
      <div class="rule-info">
        <div class="rule-name" title="${name}">${name}</div>
        <div class="rule-meta">
          <span class="rule-badge badge-${rule.type}">${label}</span>
          ${rule.name ? `<span class="rule-summary">${summary}</span>` : ''}
        </div>
      </div>
      <div class="rule-actions">
        <button class="action-btn edit" data-idx="${idx}" title="Edit">${ICONS.edit}</button>
        <button class="action-btn del"  data-idx="${idx}" title="Delete">${ICONS.del}</button>
      </div>
    `;

    list.appendChild(item);
  });

  list.querySelectorAll('.rule-toggle input').forEach((cb) => {
    cb.addEventListener('change', async (e) => {
      const idx = parseInt(e.target.dataset.idx);
      const r = await getRules();
      r[idx].enabled = e.target.checked;
      await saveRules(r);
      render();
    });
  });

  list.querySelectorAll('.action-btn.del').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const idx = parseInt(e.currentTarget.dataset.idx);
      const r = await getRules();
      r.splice(idx, 1);
      await saveRules(r);
      render();
    });
  });

  list.querySelectorAll('.action-btn.edit').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(e.currentTarget.dataset.idx);
      chrome.storage.local.set({ _editRuleIdx: idx });
      chrome.runtime.openOptionsPage();
    });
  });
}

document.getElementById('openOptions').addEventListener('click', () => chrome.runtime.openOptionsPage());
document.getElementById('openOptionsFooter').addEventListener('click', () => chrome.runtime.openOptionsPage());

document.getElementById('addRuleBtn').addEventListener('click', () => {
  chrome.storage.local.set({ _editRuleIdx: null, _openNewRule: true });
  chrome.runtime.openOptionsPage();
});

document.getElementById('createFirstRule').addEventListener('click', () => {
  chrome.storage.local.set({ _editRuleIdx: null, _openNewRule: true });
  chrome.runtime.openOptionsPage();
});

render();
