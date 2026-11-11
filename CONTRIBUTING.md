# Contributing

Thanks for helping improve Copy URL Shortcut. Keep changes small and focused on copying the complete current URL in one action.

## Local setup

Use Node.js 24 (or Node.js 22+) and npm. Packaging tests also need the `zip` and `unzip` commands, included on macOS and the Ubuntu CI runner. On Windows, use WSL or another environment with Info-ZIP installed.

```sh
npm ci
npm test
npm run check
npx playwright install chromium
npm run test:browser
```

Load `extension/` as an unpacked extension in Chrome for manual testing. After editing files, click **Reload** at `chrome://extensions`.

## Project conventions

- English in code, documentation, and UI text.
- Plain JavaScript and HTML, with two-space indentation and LF line endings.
- No runtime dependencies or build step for the extension itself.
- Preserve URLs verbatim. Do not remove, normalize, decode, or reorder their parts.
- Keep access temporary and user-initiated. Changes to permissions or data handling must also update [PRIVACY.md](PRIVACY.md) and [store/LISTING.md](store/LISTING.md).
- Use the existing monochromatic palette. Feedback must not take focus, intercept clicks, or change selections.

## Before opening a pull request

1. Describe the problem, resulting behavior, and how you verified it.
2. Add behavior tests for meaningful logic changes; avoid tests that only repeat styling or documentation.
3. Run `npm test`, `npm run check`, and the browser suite when changing extension behavior.
4. If changing icon generation, run `npm run icons` and include the regenerated PNG files.
5. If adding runtime files, add them to `scripts/extension-files.mjs` and verify `npm run package`.
6. Keep both version numbers unchanged unless the change is specifically preparing a release.

Use sanitized example URLs in issues and screenshots. Never submit credentials, private clipboard contents, or browser profile files.

By contributing, you agree that your contributions are licensed under this project's [MIT license](LICENSE).
