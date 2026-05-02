# Rewyre — HTTP Interceptor

> Intercept, redirect, and rewire HTTP requests in Chrome.

Rewyre is a free, open-source Chrome extension for developers. Redirect URLs, swap base origins, block requests, modify headers, inject scripts, and mock API responses — all without leaving your browser. No account. No paywall. No data leaves your machine.

---

## ✨ Features

| Rule Type | What it does |
|---|---|
| **↪ Redirect** | Redirect any URL to another using `*` wildcard patterns |
| **⇄ Replace in URL** | Swap the base origin of a URL — path, query, and `#hash` are preserved automatically |
| **⊘ Block** | Block requests matching a URL pattern |
| **⚙ Modify Headers** | Add, set, append, or remove request / response headers |
| **⟨/⟩ Inject Script** | Inject JavaScript or CSS into pages matching a URL pattern |
| **◎ Mock Response** | Return a custom JSON/text/HTML response for fetch and XHR requests |

---

## 📸 Screenshots

> _Add screenshots here after loading the extension_

---

## 🚀 Install locally (free, no store needed)

1. Clone or download this repo
   ```bash
   git clone https://github.com/YOUR_USERNAME/rewyre.git
   ```
2. Open Chrome and go to `chrome://extensions`
3. Enable **Developer mode** (toggle in the top-right)
4. Click **Load unpacked** → select the `rewyre` folder
5. The Rewyre icon appears in your toolbar — you're live ✓

---

## 🔧 Usage

### Replace in URL (most popular use case)

Swap `https://ext.digio.in` → `http://localhost:8083` while keeping the full path, query string, and hash intact.

1. Click the Rewyre icon → **Open Editor**
2. Click **New Rule** → select **Replace in URL**
3. Set **From**: `https://ext.digio.in`
4. Set **To**: `http://localhost:8083`
5. Hit **Save** — done

Every request to `https://ext.digio.in/...` now goes to `http://localhost:8083/...` automatically.

### Redirect with wildcards

```
FROM: *://staging.api.example.com/*
TO:   https://prod.api.example.com/
```

### Block requests

```
Pattern: *://ads.doubleclick.net/*
```

### Modify headers

Add `Authorization: Bearer <token>` to every request on `*://api.example.com/*`.

### Mock API response

Return a custom JSON body for `*://api.example.com/users*` with status `200`.

---

## 🗂 Project structure

```
rewyre/
├── manifest.json          # Chrome MV3 manifest
├── background.js          # Service worker — DNR rules, script injection, mock responses
├── popup/
│   ├── popup.html         # Extension toolbar popup
│   ├── popup.css
│   └── popup.js
├── options/
│   ├── options.html       # Full rule editor (opens in a tab)
│   ├── options.css
│   └── options.js
└── icons/
    ├── icon16.png
    ├── icon48.png
    ├── icon128.png
    └── logo.svg
```

---

## 🛠 How it works

- **Redirect / Block / Modify Headers / Replace in URL** — handled by Chrome's [`declarativeNetRequest`](https://developer.chrome.com/docs/extensions/reference/declarativeNetRequest/) API at the network level. Fast, efficient, no page script needed.
- **Replace in URL** uses `regexSubstitution` to rewrite the origin before the request is sent. The `#fragment` is never part of the network request — Chrome carries it over to the redirected URL automatically.
- **Inject Script / CSS** — injected via [`chrome.scripting`](https://developer.chrome.com/docs/extensions/reference/scripting/) on `tabs.onUpdated`.
- **Mock Response** — intercepts `fetch` and `XMLHttpRequest` at the page level by injecting a script into the `MAIN` world before any page code runs.
- All rules are stored in `chrome.storage.local` — nothing ever leaves your browser.

---

## 🔒 Permissions

| Permission | Why |
|---|---|
| `declarativeNetRequest` | Redirect, block, and modify headers at the network level |
| `declarativeNetRequestWithHostAccess` | Apply header modifications to all configured URLs |
| `storage` | Save rules locally in the browser |
| `tabs` | Detect page loads to trigger script injection |
| `scripting` | Inject JS/CSS and mock response interceptors into pages |
| `host_permissions: <all_urls>` | Rules can target any URL the user configures |

No data is collected or transmitted anywhere.

---

## 📦 Build a ZIP for Chrome Web Store

```bash
zip -r rewyre-v1.0.0.zip manifest.json background.js popup/ options/ icons/
```

See [`PUBLISHING.md`](./PUBLISHING.md) for the full submission guide.

---

## 🤝 Contributing

PRs welcome. To contribute:

1. Fork the repo
2. Create a branch: `git checkout -b feature/my-feature`
3. Make your changes and test by loading unpacked in Chrome
4. Open a pull request

---

## 📄 License

MIT — free to use, modify, and distribute.

---

## 🙏 Inspired by

[Requestly](https://requestly.com) — the OG HTTP interceptor. Rewyre is a lightweight, fully free alternative you can self-host and modify.
