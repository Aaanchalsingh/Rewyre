# Publishing Rewyre to Chrome Web Store

## What you need before starting
- A Google account
- $5 one-time developer registration fee (paid once, covers all future extensions)
- The file: `rewyre-v1.0.0.zip` (already created in this folder)
- A 1280×800 or 640×400 screenshot of the extension in use
- (Optional) A 440×280 promotional tile image

---

## Step 1 — Register as a Chrome Web Store developer

1. Go to **https://chrome.google.com/webstore/devconsole**
2. Sign in with your Google account
3. Pay the **$5 one-time registration fee**
4. Accept the developer agreement

---

## Step 2 — Create a new item

1. In the Developer Dashboard, click **"New Item"**
2. Upload `rewyre-v1.0.0.zip`
3. Chrome will validate the ZIP and show a success screen

---

## Step 3 — Fill in the store listing

### Name
```
Rewyre - HTTP Interceptor
```

### Short description (132 chars max)
```
Intercept, redirect, and rewire HTTP requests in Chrome. Free, private, no account needed.
```

### Detailed description (paste this)
```
Rewyre is a free, open developer tool for intercepting and modifying HTTP requests directly in Chrome — no account, no paywall, no data leaving your browser.

FEATURES:

↪ Redirect URLs
Redirect any URL to another using wildcard patterns. Perfect for switching between environments.

⇄ Replace in URL
Swap the base origin of a URL while keeping the full path, query string, and hash intact. Example: https://ext.digio.in → http://localhost:8083 — everything after the origin is preserved automatically.

⊘ Block Requests
Block any request matching a URL pattern. Useful for blocking ads, trackers, or unwanted API calls.

⚙ Modify Headers
Add, set, append, or remove request and response headers on matching URLs.

⟨/⟩ Inject Script / CSS
Inject JavaScript or CSS into pages matching a URL pattern.

◎ Mock API Responses
Return a custom JSON/text/HTML response for fetch and XHR requests — no server needed.

All rules are stored locally in your browser. Nothing is sent to any server.
```

### Category
**Developer Tools**

### Language
English

---

## Step 4 — Upload screenshots

You need at least **1 screenshot** at 1280×800 or 640×400 pixels.

**How to take a good screenshot:**
1. Load the extension in Chrome (see below if not loaded yet)
2. Open the options page (click the extension icon → "Open Editor")
3. Create a sample "Replace in URL" rule
4. Take a screenshot with Cmd+Shift+4 (Mac) or use Chrome's built-in screenshot tool

---

## Step 5 — Privacy practices

Chrome will ask about permissions. Fill in:

| Permission | Justification |
|---|---|
| `declarativeNetRequest` | Required to redirect and block network requests |
| `declarativeNetRequestWithHostAccess` | Required to modify headers on all URLs |
| `storage` | Stores user-created rules locally in the browser |
| `tabs` | Required to inject scripts into the active tab |
| `scripting` | Required to inject JavaScript and CSS into pages |
| `host_permissions: <all_urls>` | Rules can apply to any URL the user configures |

**Does the extension collect user data?** → **No**
**Does the extension use remote code?** → **No**

---

## Step 6 — Submit for review

1. Click **"Submit for Review"**
2. Google typically reviews within **1–3 business days** for new extensions
3. You'll get an email when it's approved or if changes are needed

---

## After publishing — updating the extension

When you make changes:
1. Bump the version in `manifest.json` (e.g. `"version": "1.0.1"`)
2. Recreate the ZIP:
   ```
   zip -r rewyre-v1.0.1.zip manifest.json background.js popup/ options/ icons/
   ```
3. In the Developer Dashboard → your extension → **"Upload new package"**

---

## Testing locally before submitting

1. Open Chrome → go to `chrome://extensions`
2. Enable **Developer mode** (top-right toggle)
3. Click **"Load unpacked"** → select this folder
4. The extension icon appears in the toolbar
5. Test all rule types before submitting
