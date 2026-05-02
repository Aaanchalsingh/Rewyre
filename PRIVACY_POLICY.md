# Privacy Policy — Rewyre

**Last updated: May 2026**

## Summary
Rewyre does not collect, transmit, or store any personal data on any server. Everything stays in your browser.

## Data storage
All rules you create are stored locally using Chrome's `chrome.storage.local` API. This data never leaves your device and is not accessible to any third party, including the extension developer.

## Network requests
Rewyre does not make any outbound network requests of its own. It only intercepts and modifies requests that your browser already makes, based on rules you configure.

## Permissions
The extension requests the following permissions solely to provide its core functionality:

- **declarativeNetRequest / declarativeNetRequestWithHostAccess** — to redirect, block, and modify headers on network requests
- **storage** — to save your rules locally in the browser
- **tabs** — to detect page loads and inject scripts on matching pages
- **scripting** — to inject JavaScript and CSS into pages per your rules
- **host_permissions (`<all_urls>`)** — rules can apply to any URL you configure; no data from those pages is collected

## Contact
If you have questions, open an issue on the project repository.
