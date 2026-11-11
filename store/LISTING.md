# Chrome Web Store listing draft

Prepared for version **1.0.0**. These are draft dashboard entries, not a claim that the extension has been submitted or approved.

## Store details

**Name:** Copy URL Shortcut

**Language:** English

**Suggested category:** Tools (choose the closest available category in the dashboard).

**Short description:** Copy the complete current URL with one shortcut and a quiet confirmation. No accounts, tracking, or link rewriting.

### Detailed description

Copy the complete link in one action.

Press Command + Shift + C on Mac, Ctrl + Shift + C on Windows or Linux, or click the toolbar icon. Copy URL Shortcut copies your current tab's full URL and shows a small “Copied Current URL” confirmation.

YOUR LINK, UNCHANGED
Query strings, tracking parameters, percent encoding, and fragments stay intact. Nothing is removed, shortened, or rewritten.

QUIET FEEDBACK
A monochromatic confirmation appears briefly at the top center of regular webpages, with a white checkmark on a black circle. It fades in and out gently, with shorter fades for reduced-motion preferences. It does not move your cursor, change your text selection, or interrupt your typing. On protected pages, the toolbar indicates the result when Chrome allows the URL to be copied.

SET UP THE SHORTCUT
Chrome also uses this key combination for Inspect. After installation, open chrome://extensions/shortcuts, find Copy URL Shortcut, and assign your preferred shortcut to “Activate the extension.”

PRIVATE BY DESIGN
No accounts, analytics, advertisements, saved URLs, or network requests. The extension processes the current URL locally only when you invoke it. It writes to the clipboard without reading your existing clipboard. Your operating system's own clipboard settings still apply.

Requires Chrome 116 or later. Some protected browser pages do not expose their URL. Local-file and Incognito access must be enabled separately in Chrome if desired.

Inspired by Arc's copy-link interaction. Original code and artwork; not affiliated with Arc or The Browser Company.

## Privacy practices

### Single purpose

Copy the complete current tab URL to the device's clipboard when the user invokes a shortcut or clicks the toolbar icon, and display the result.

### Permission justifications

| Permission | Dashboard explanation |
| --- | --- |
| `activeTab` | Temporarily reads the active tab's URL only after a toolbar or shortcut action; avoids persistent site access. |
| `scripting` | Displays brief success or failure feedback on the invoked tab, without reading its page text. |
| `clipboardWrite` | Writes the requested full URL to the clipboard. No existing clipboard content is read. |
| `offscreen` | Uses a local hidden extension document for clipboard writes, including Chrome versions without service-worker clipboard writes. |

**Remote code:** No. All executable code is bundled with the extension.

**Data handling:** The active URL and tab identifier are processed transiently on the device. The extension does not transmit, retain, sell, or share user data. Review the dashboard's current collection definitions and certify only statements consistent with [the privacy policy](../PRIVACY.md) and this implementation; do not describe local URL access as “no access to browsing data.”

## URLs to fill after the public repository exists

- **Homepage:** the public repository's actual URL.
- **Support:** its Issues page.
- **Privacy policy:** the public, readable URL for `PRIVACY.md` on the default branch. Check that it works while signed out. A dedicated hosted policy page may also be used.

Repository-specific URLs and the publisher's contact email are intentionally not invented. Set them before submission.

## Images

- **Store icon:** `extension/icons/icon-128.png`, 128 × 128 PNG with transparent padding around the 96 × 96 artwork.
- **Screenshot:** `store/assets/screenshot-copy.png`, 1280 × 800 PNG, captured from the actual extension on a local demo page.
- **Optional promotional art:** not supplied. It is not needed for the first submission.

Regenerate the screenshot with `npm run screenshots:store` after installing Playwright's Chromium. Do not upload the testing screenshot in `work/` at an arbitrary size or present mock controls as real product UI.

## Reviewer testing instructions

1. Install the extension and pin its toolbar icon.
2. Open `https://example.com/?utm_source=test&value=%2Fdemo#fragment`.
3. Click the icon, then paste into a text field. The entire address should be preserved.
4. Open `chrome://extensions/shortcuts` and explicitly assign Command + Shift + C on Mac, or Ctrl + Shift + C on Windows/Linux, to “Activate the extension.”
5. Return to the webpage and test the shortcut. A “Copied Current URL” pill should appear briefly without changing focus or selection.
6. A protected page may withhold its URL or block page confirmations. The toolbar shows a checkmark for successful copies or an exclamation mark for failures.

No login, payment, test account, server, or remote code is required.

## Official references

- [Prepare and package an extension](https://developer.chrome.com/docs/webstore/prepare)
- [Privacy fields and permission explanations](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy)
- [Store image requirements](https://developer.chrome.com/docs/webstore/images)
- [Submission steps](https://developer.chrome.com/docs/webstore/publish)
