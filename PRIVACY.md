# Privacy policy

**Copy URL Shortcut** · Last updated: November 11, 2026

Copy URL Shortcut copies the complete URL of your current Chrome tab to your device's clipboard when you invoke its keyboard shortcut or click its toolbar icon.

## Data processed on your device

To carry out that action, the extension temporarily reads the active tab's URL and tab identifier. The URL can contain query parameters, tracking parameters, and fragments. These are copied unchanged. The extension does not inspect the contents of the webpage or read your existing clipboard.

A hidden extension document holds the URL briefly while writing it to the clipboard. Its temporary text field is then cleared. The copied URL remains on your operating system's clipboard until you replace or clear it. Your operating system, clipboard manager, or clipboard-sync settings may retain or synchronize clipboard contents independently of this extension.

The extension temporarily keeps tab identifiers and timers in memory to coordinate copies and dismiss feedback. It does not save URLs, clipboard history, browsing history, or preferences to browser storage.

## No collection or transmission

The extension does not send any data to its developers or third parties. It has no servers, accounts, analytics, advertisements, telemetry, network requests, or remotely loaded code. It does not sell, share, or use data for advertising, profiling, or credit decisions.

Information is used only to perform the copy action you request and display its result. This use complies with the Chrome Web Store User Data Policy, including its Limited Use requirements.

## Permissions

| Permission | Why it is needed |
| --- | --- |
| `activeTab` | Temporarily read the active tab's URL after you invoke the extension. |
| `scripting` | Insert a short confirmation into that page after the action. |
| `clipboardWrite` | Write the complete URL to your clipboard. No clipboard-read permission is requested. |
| `offscreen` | Write to the clipboard using a hidden extension document, independently of the website's clipboard rules. |

No permanent access to all sites, tab lists, browser history, or your filesystem is requested. Chrome may withhold URLs or prevent confirmations on protected pages. Incognito and local-file access require you to enable the relevant Chrome settings.

## Deletion and removal

There is no server-side data or extension storage to delete. Remove the extension at `chrome://extensions` to stop its operation. Clear your system clipboard separately if needed.

## Questions and changes

Use the **Issues** tab of the public repository hosting this policy for privacy questions. Do not include private URLs or clipboard contents in a report. Security concerns should follow [SECURITY.md](SECURITY.md).

Any change to these practices will be documented in this policy and the release notes before the updated extension is released.
