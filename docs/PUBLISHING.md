# Publishing

There are two separate steps: publish the source repository, then submit the extension to the Chrome Web Store when ready. Nothing here automatically publishes either one.

## 1. Prepare and publish the source repository

Run locally:

```sh
npm ci
npm test
npm run check
npx playwright install chromium
npm run test:browser
npm run package
git status --short
```

Review the files to be committed. `work/`, `dist/`, internal planning notes, development dependencies, environment files, private keys, and packed CRX files are ignored. All release inputs are in `extension/`, `scripts/`, the public documentation, and `LICENSE`.

For a new, empty local repository, the initial publication can be done with GitHub CLI once the maintainer has chosen to publish:

```sh
git add .
git diff --cached --check
git diff --cached --stat
git commit -m "Prepare initial public release"
gh repo create copy-url-shortcut --public --source . --remote origin --push
```

Do not run `gh repo create` if a remote already exists; use that repository's normal push workflow instead.

On GitHub, add a short description and relevant topics, keep Issues enabled, enable private vulnerability reporting, and let the CI workflow finish. Consider protecting the default branch once CI reports its checks. The workflow has read-only repository permissions and never publishes a store release.

Set `repository`, `homepage`, and `bugs` metadata in `package.json` to real repository URLs after the destination is confirmed. Refresh `package-lock.json` if needed. The package remains `private: true` because this is a Chrome extension, not a package intended for npm publication; this does not prevent a public GitHub repository or Chrome Web Store release.

## 2. Prepare the first Chrome Web Store submission

1. Register a Chrome Web Store developer account, complete the dashboard's current account-verification steps, and enable two-step verification. Provide the actual publisher contact information.
2. Confirm the product name and review [store/LISTING.md](../store/LISTING.md), [PRIVACY.md](../PRIVACY.md), and [CHANGELOG.md](../CHANGELOG.md).
3. Publish a publicly readable privacy-policy URL and fill the homepage, support, and policy fields with real URLs. Verify them while signed out.
4. Test the physical keyboard shortcut in Chrome on the supported operating systems. Automated browser tests exercise the real toolbar action but do not simulate Chrome's native shortcut routing. Also check local-file/Incognito behavior if you intend to advertise it. Chrome 116 is the declared API floor, not a claim that every version since 116 was manually tested.
5. Run `npm run screenshots:store` to capture the actual confirmation at 1280 × 800, and review `store/assets/screenshot-copy.png`. The 128 px icon is in `extension/icons/`.
6. Run `npm test`, `npm run check`, `npm run test:browser`, and `npm run package` from the exact revision being submitted.
7. In the developer dashboard, create a new item and upload **`dist/copy-url-shortcut-1.0.0.zip`**. Use the generated ZIP, not GitHub's source download and not a ZIP containing the outer `extension/` folder.
8. Fill the listing, privacy practices, permission justifications, images, and distribution fields using the reviewed draft. Select no remote code. Make data-use declarations consistent with local-only URL processing.
9. Review the draft in the dashboard. Submit for review only after the maintainer chooses to publish.

The generated ZIP contains the runtime allowlist plus the MIT license. `manifest.json` is at the root; tests, docs, screenshots, dependencies, caches, private files, and source-control metadata are excluded. A SHA-256 file is written alongside it for release verification.

## Release maintenance

- Update `extension/manifest.json` and `package.json` to the same new version, then run `npm install --package-lock-only` and update the changelog. Each uploaded store version must increase.
- Update the privacy policy and listing before releasing any change to permissions or data handling.
- `npm run package` derives its filename from the manifest version. Packaging uses Info-ZIP with normalized timestamps and permissions; repeated builds using the same toolchain produce the same archive from the same files.
- Attach the generated ZIP and checksum to a GitHub release if desired. Store submission remains a manual step; no store credentials are required by CI.

## Current status

The repository files, CI configuration, privacy policy, listing draft, store screenshot, and upload package are prepared locally. Public repository creation, publisher-account setup, public URLs, manual platform testing, and Chrome Web Store submission still belong to the publication steps above.

References: [extension preparation](https://developer.chrome.com/docs/webstore/prepare), [privacy fields](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy), [store images](https://developer.chrome.com/docs/webstore/images), and [publishing](https://developer.chrome.com/docs/webstore/publish).
