# Copy URL Shortcut

A small Chrome extension inspired by Arc's **Command + Shift + C** interaction. One action copies the complete current URL and shows a quiet **Copied Current URL** confirmation.

[Privacy](PRIVACY.md) · [Contributing](CONTRIBUTING.md) · [Publishing](docs/PUBLISHING.md) · [MIT license](LICENSE)

- **Mac:** Command + Shift + C
- **Windows / Linux:** Ctrl + Shift + C
- **Mouse:** click the extension's toolbar icon

The URL is copied exactly as Chrome exposes it: query strings, duplicate parameters, tracking parameters, percent encoding, and fragments are preserved. The extension never cleans, shortens, or rewrites links.

![The actual Copied Current URL confirmation on a local demo page](store/assets/screenshot-copy.png)

The first release is being prepared. There is no published Chrome Web Store listing linked here yet.

## Install in Chrome

Download or clone this repository first, then:

1. Open `chrome://extensions`.
2. Turn on **Developer mode** in the upper-right corner.
3. Click **Load unpacked**.
4. Select the **`extension` folder inside this project**, not the project root.
5. Open `chrome://extensions/shortcuts`.
6. Find **Copy URL Shortcut**, click the shortcut field for **Activate the extension**, and press **Command + Shift + C** (or **Ctrl + Shift + C**).
7. Open a webpage, press the shortcut, then paste into a text field to try it.

Chrome already uses this combination for **Inspect**. If the shortcut is blank or still opens the inspector, explicitly assign it on the extension shortcuts page. You can choose another combination there as well.

To keep the mouse action visible, open Chrome's puzzle-piece **Extensions** menu and pin **Copy URL Shortcut**. Clicking the icon copies immediately; it does not open a popup.

Chrome 116 or later is required. You do not need Node.js, npm, or a build step to install the extension.

## Feedback

On regular webpages, a monochromatic charcoal **Copied Current URL** pill appears at the top center for 1.8 seconds before fading out, with a white checkmark on a black circle. The icon, pill, and toolbar feedback use a monochromatic palette. It does not steal keyboard focus, change the page's selection, or intercept clicks. The pill fades in over 140 ms and out over 120 ms, with shorter 60 ms fades for reduced motion. Repeated copies reuse the pill and refresh its timer. A checkmark also appears on the toolbar icon briefly.

Protected pages (including some `chrome://` pages and the Chrome Web Store) block injected confirmations. When Chrome exposes the URL, the copy still works and the toolbar checkmark provides feedback. If Chrome withholds the URL or copying fails, the toolbar shows **!** with an explanatory tooltip. Enable **Allow access to file URLs** in the extension's details if you want confirmations on local files; enable **Allow in Incognito** separately to use the extension in private windows.

## Privacy and permissions

There are no accounts, analytics, network requests, saved URLs, or browsing-history storage. The extension runs when you invoke it. A hidden extension document performs the clipboard write and remains available for later copies; its text field is cleared immediately after each copy.

| Permission | Purpose |
| --- | --- |
| `activeTab` | Read the current tab's URL after your explicit action, without ongoing access to all sites. |
| `scripting` | Show a brief confirmation on the current page, only when invoked. |
| `clipboardWrite` | Copy the URL. The extension does not request clipboard read access. |
| `offscreen` | Perform clipboard writes in a hidden extension document, independently of the website's clipboard rules. |

The background worker serializes actions so rapid copies do not race to create multiple offscreen documents or reorder clipboard writes. It uses Chrome's supported offscreen `document.execCommand('copy')` approach for compatibility with Chrome versions before direct service-worker clipboard writes were available.

## Development

Plain JavaScript and HTML. No runtime dependencies, bundler, or generated application code.

Use Node.js 24 (Node.js 22+ is supported). The packaging checks require `zip` and `unzip` on your PATH; they are included on macOS and the Ubuntu CI runner. On Windows, use WSL or install Info-ZIP.

```sh
npm ci           # Install the pinned development-only browser test tool
npm test         # Copy behavior and error handling (Node.js 22+)
npm run check   # Manifest paths, PNG sizes, and JavaScript syntax
npm run icons   # Regenerate the original icons with Node.js only
```

After making changes, click **Reload** on the extension's card at `chrome://extensions`.

### Browser integration checks

The optional browser suite uses Playwright with an isolated, disposable Chromium profile. It does not use or modify your everyday Chrome profile. The fixture runs only on localhost and temporarily grants clipboard read access to that fixture to verify the result; the extension itself never gets clipboard read permission.

```sh
npm ci
npx playwright install chromium
npm run test:browser
```

The suite loads the real unpacked extension, triggers its toolbar action through Chromium's DevTools protocol, verifies the actual clipboard, checks focus and selection preservation, and verifies interruptible fades, reduced-motion feedback, automatic dismissal, invalid-message rejection, and protected-page feedback. It saves screenshots in `work/`.

If using an existing Playwright installation or Chromium binary, set `PLAYWRIGHT_MODULE` (a package name or absolute path to its `index.mjs`) and/or `CHROMIUM_EXECUTABLE`.

## Build an upload package

```sh
npm run package
```

This writes `dist/copy-url-shortcut-1.0.0.zip` and its SHA-256 checksum. The ZIP contains only the extension's runtime files and license, with `manifest.json` at its root. No dependencies, tests, screenshots, or repository metadata are included.

See [the publishing guide](docs/PUBLISHING.md) for public repository setup and the later Chrome Web Store submission. The [listing draft](store/LISTING.md) includes descriptions, permission explanations, reviewer instructions, and the remaining publisher-specific fields. Nothing is uploaded automatically.

## Automated checks

The GitHub Actions workflow runs tests and packaging checks on Node.js 22 and 24, verifies generated icons, and runs the real browser integration suite on Chromium. It uploads the generated package as a workflow artifact. It uses read-only repository permissions and does not contain publishing credentials.

## Project layout

```text
extension/           Load this folder into Chrome
  manifest.json      Permissions, shortcut, and action
  background.js      Toolbar and keyboard action entry point
  clipboard.js       Serialized copy pipeline and toolbar feedback
  feedback.js        Isolated, accessible page confirmation
  offscreen.html     Hidden clipboard document
  offscreen.js       Validated clipboard message handler
  icons/             Original PNG icons
scripts/             Dependency-free icon generation and checks
tests/               Node tests and optional Chromium integration suite
store/               Store listing draft and actual product screenshot
docs/PUBLISHING.md   Public repository and store release steps
```

Inspired by Arc's interaction, with original code and artwork. Not affiliated with Arc or The Browser Company.

Released under the [MIT license](LICENSE). See [the changelog](CHANGELOG.md) for release notes and [the security policy](SECURITY.md) for vulnerability reporting.
